// Helpers of walk.js (pkp/pkp-lib#2974: closing the upload wizard with its header "Close" keeps the
// uploaded file, where "Cancel" takes it back; docs/issues/pkp-lib-2974-upload-wizard-close-keeps-file.md).
// Requiring this file runs nothing. The wizard's readers, the reviewer's steps and stored() are copied
// from ../change-file-keeps-first-upload/lib.js, so this folder stays self-contained.
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const {idle, sql} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sha = (buffer) => crypto.createHash('sha256').update(buffer).digest('hex').slice(0, 16);

/** A one-page PDF that reads `text`, saved as `name` in a temp folder: {path, name, sha}; `padding` bytes make it larger. */
function pdf(name, text, padding = 0) {
    const stream = `BT /F1 24 Tf 72 700 Td (${text}) Tj ET`;
    const objects = [
        '<< /Type /Catalog /Pages 2 0 R >>',
        '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
        '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
        `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`,
        '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
        ...(padding ? [`<< /Length ${padding} >>\nstream\n${'x'.repeat(padding)}\nendstream`] : []),
    ];
    let body = '%PDF-1.4\n';
    const offsets = objects.map((o, i) => { const at = body.length; body += `${i + 1} 0 obj\n${o}\nendobj\n`; return at; });
    const xref = body.length;
    body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
    body += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'lt31d-')), name);
    fs.writeFileSync(file, body, 'latin1');
    return {path: file, name, sha: sha(Buffer.from(body, 'latin1'))};
}

/** Open a submission's workflow by address (the dashboard's "View"), optionally on a side-menu page. */
async function openWorkflow(page, app, id, menuKey) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}${menuKey ? `&workflowMenuKey=${menuKey}` : ''}`));
    await idle(page);
}

const listTable = (page, title) => page.getByRole('table', {name: title, exact: true});

/** The rows of the list `title`, each as its flat text. */
async function listRows(page, title = 'Submission Files') {
    const table = listTable(page, title);
    await table.first().waitFor({state: 'visible', timeout: T});
    await idle(page);
    return (await table.first().locator('tbody tr').filter({has: page.getByRole('rowheader')}).allInnerTexts()).map((t) => flat(t, 200));
}

/** "Upload" above the list `title`: the window on "1. Upload File". */
async function openUpload(page, title = 'Submission Files') {
    await page.locator('div')
        .filter({has: page.getByRole('heading', {name: title, exact: true, level: 3})})
        .filter({has: listTable(page, title)})
        .last().getByRole('button', {name: /^Upload( File)?$/}).click();
    await wizardReady(page);
}

const wizard = (page) => page.getByRole('dialog').filter({has: page.locator('.pkp_controller_fileUpload')}).last();
const uploadBox = (page) => wizard(page).locator('.pkp_controller_fileUpload').first();
async function wizardReady(page) {
    await uploadBox(page).waitFor({state: 'attached', timeout: T});
    await idle(page);
}

/** The wizard's current step, or null when no wizard is open. */
async function wizardStep(page) {
    const w = wizard(page);
    if (!(await w.count()) || !(await w.isVisible().catch(() => false))) return null;
    return flat(await w.locator('[role="tab"][aria-selected="true"]').first().innerText().catch(() => null), 40);
}

const choose = (page, component) => wizard(page).locator('select[id^="genreId"]').selectOption({label: component});
/** Choose, under "If you are uploading a revision of an existing file…", the option that starts with `name`. */
async function chooseRevised(page, name) {
    const select = wizard(page).locator('select[id^="revisedFileId"]');
    const options = (await select.locator('option').allInnerTexts()).map((t) => flat(t, 200));
    const index = options.findIndex((t) => t.startsWith(name));
    await select.selectOption({index});
    return options[index];
}

/** Hand `file` to the upload box and wait until the upload is answered and the box names it. */
async function pick(page, file) {
    const answered = page.waitForResponse((r) => /upload-file/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000});
    await wizard(page).locator('input[type="file"]').first().setInputFiles(file.path);
    const body = await (await answered).json().catch(() => null);
    await uploadBox(page).getByText(file.name).first().waitFor({state: 'visible', timeout: T}).catch(() => {});
    await idle(page);
    return body && body.uploadedFile ? body.uploadedFile : body;
}

/**
 * Hand `file` to the upload box over a slow line and return while it is still uploading: {answered, restore}.
 * `answered` resolves to the upload's answer (or to how the request failed); `restore()` ends the slow line.
 */
async function pickSlowly(page, file, bytesPerSecond) {
    const cdp = await page.context().newCDPSession(page);
    const line = (up) => cdp.send('Network.emulateNetworkConditions', {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: up});
    await cdp.send('Network.enable');
    await line(bytesPerSecond);
    const isUpload = (r) => /upload-file/.test(r.url()) && r.method() === 'POST';
    const answered = Promise.race([
        page.waitForResponse((r) => isUpload(r.request()), {timeout: 90_000}).then(async (r) => ({status: r.status(), body: flat(await r.text().catch(() => null), 200)})),
        page.waitForEvent('requestfailed', {predicate: isUpload, timeout: 90_000}).then((r) => ({failed: r.failure().errorText})),
    ]).catch((e) => ({none: flat(e.message, 100)}));
    await wizard(page).locator('input[type="file"]').first().setInputFiles(file.path);
    await wizard(page).locator('.pkp_uploader.uploading, .uploading').first().waitFor({state: 'attached', timeout: T});
    await sleep(500);
    return {answered, restore: () => line(-1)};
}

/** The menu of the row `row`, opened: its items; then `item` pressed. */
async function rowAction(page, row, item) {
    await row.locator('button[aria-haspopup="menu"]').last().click();
    const entry = page.getByRole('menuitem', {name: item, exact: true});
    await page.getByRole('menuitem').first().waitFor({timeout: T});
    const items = (await page.getByRole('menuitem').allInnerTexts()).map((t) => flat(t, 40)).filter(Boolean);
    if (await entry.count()) await entry.first().click();
    else await page.keyboard.press('Escape');
    return items;
}
const listRow = (page, text, title = 'Submission Files') => listTable(page, title).first().locator('tbody tr').filter({hasText: text}).first();

/** The log lines in the window on top; each line's "Download", fetched: {date, user, event, download}. Then "Close". */
async function readLog(page) {
    const win = page.getByRole('dialog').filter({has: page.locator('tr.gridRow')}).last();
    await win.locator('tr.gridRow').first().waitFor({timeout: T});
    await idle(page);
    const lines = [];
    for (const row of await win.locator('tr.gridRow').all()) {
        const cells = (await row.locator('td').allInnerTexts()).map((t) => flat(t, 160));
        const line = {cells};
        const arrow = row.locator('a.show_extras');
        if (await arrow.count()) {
            await arrow.first().click();
            const controls = row.locator('xpath=following-sibling::tr[contains(@class, "row_controls")][1]');
            const link = controls.getByRole('link', {name: 'Download', exact: true});
            if (await link.waitFor({timeout: 5000}).then(() => true, () => false)) {
                const [got] = await Promise.all([page.waitForEvent('download', {timeout: T}).catch((e) => ({error: flat(e.message, 100)})), link.click()]);
                line.download = got.error ? got : {name: got.suggestedFilename(), sha: sha(fs.readFileSync(await got.path()))};
            }
        }
        lines.push(line);
    }
    const title = flat(await win.locator('h1, h2').first().innerText().catch(() => null), 200);
    await win.getByRole('button', {name: 'Close', exact: true}).first().click();
    await win.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    return {title, lines};
}

/** What a list row's file name downloads: {name, sha}. */
async function listDownload(page, text) {
    const [got] = await Promise.all([page.waitForEvent('download', {timeout: T}), listRow(page, text).getByRole('link').first().click()]);
    return {name: got.suggestedFilename(), sha: sha(fs.readFileSync(await got.path()))};
}

/** The workflow's "Activity Log" button; the window's lines are read by readLog(). */
async function openActivityLog(page) {
    await page.getByRole('button', {name: /Activity Log/}).first().click();
}

/** "Continue" to the step whose tab reads `next`. */
async function next(page, name) {
    await wizard(page).getByRole('button', {name: 'Continue', exact: true}).click();
    await wizard(page).getByRole('tab', {name, exact: true}).and(page.locator('[aria-selected="true"]')).waitFor({timeout: T});
    await idle(page);
    return wizardStep(page);
}

/**
 * The browser questions of `page` from now on, each answered by `answers.next` ('accept' or 'dismiss').
 * `answers.asked` lists their texts; a leave-page question is accepted and listed too.
 */
function questions(page) {
    const answers = {next: 'accept', asked: []};
    page.on('dialog', (d) => {
        answers.asked.push(`${d.type()}: ${d.message()}`);
        (d.type() === 'beforeunload' || answers.next === 'accept' ? d.accept() : d.dismiss()).catch(() => {});
    });
    return answers;
}

/**
 * Leave the wizard: `how` is 'Close' (the header's button), 'Escape', 'Cancel' (the link under the steps)
 * or 'Complete'. Returns the questions asked, the requests sent for the upload and whether the window went.
 */
async function leave(page, how, answers, requests, answer = 'accept') {
    const w = wizard(page);
    const from = {asked: answers.asked.length, requests: requests.length, step: await wizardStep(page)};
    answers.next = answer;
    if (how === 'Escape') await page.keyboard.press('Escape');
    else if (how === 'Cancel') await w.locator('#cancelButton').click();
    else await w.getByRole('button', {name: how, exact: true}).click();
    await w.waitFor({state: 'hidden', timeout: answer === 'accept' ? 8000 : 1500}).catch(() => {});
    await idle(page);
    await sleep(600); // the closed window's slot is emptied after its animation
    answers.next = 'accept';
    return {how, fromStep: from.step, asked: answers.asked.slice(from.asked), requests: requests.slice(from.requests), closed: (await wizardStep(page)) === null, step: await wizardStep(page)};
}

/** Every answer to the wizard's cancel and delete requests from now on. */
function watchWizard(page) {
    const list = [];
    page.on('response', async (r) => {
        const op = (r.url().match(/delete-file|cancel-file-upload/) || [])[0];
        if (!op) return;
        const entry = {op, status: r.status()};
        list.push(entry);
        entry.body = flat(await r.text().catch(() => null), 200);
    });
    return list;
}

const galleyManager = (page) => page.locator('[data-cy="galley-manager"]').first();
const galleyRow = (page, label) => galleyManager(page).locator('tbody tr').filter({hasText: label}).first();

/** The galley's "More Actions" › `item`; returns the menu's items. */
async function galleyAction(page, label, item) {
    await galleyRow(page, label).getByRole('button', {name: /more actions/i}).click();
    const entry = page.getByRole('menuitem', {name: item, exact: true});
    await entry.waitFor({timeout: T});
    const items = (await page.getByRole('menuitem').allInnerTexts()).map((t) => flat(t, 40)).filter(Boolean);
    await entry.click();
    return items;
}

/** What a visitor gets from the item's page: the galley link pressed, then the reader's "Download". */
async function visitorDownload(page, app, itemPath, label) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/${itemPath}`));
    const title = flat(await page.getByRole('heading', {level: 1}).first().innerText(), 200);
    const link = page.locator('a.obj_galley_link').filter({hasText: label}).first();
    await link.click();
    await page.waitForLoadState('load');
    const href = await page.locator('a.download').first().getAttribute('href');
    const answer = await page.request.get(href);
    const body = await answer.body();
    return {title, status: answer.status(), disposition: answer.headers()['content-disposition'], bytes: body.length, sha: sha(body), text: (body.toString('latin1').match(/\((lt31d[^)]*)\) Tj/) || [])[1] || null};
}

/** The submission's stored files: id, stage, name, uploader, current file id, the file ids of its uploads. */
function stored(app, submissionId) {
    const rows = sql(app, `select sf.submission_file_id, sf.file_stage,
        (select setting_value from submission_file_settings s where s.submission_file_id = sf.submission_file_id and s.setting_name = 'name' and s.locale = 'en'),
        (select username from users u where u.user_id = sf.uploader_user_id), sf.file_id,
        (select string_agg(r.file_id::text, ',' order by r.revision_id) from submission_file_revisions r where r.submission_file_id = sf.submission_file_id)
        from submission_files sf where sf.submission_id = ${Number(submissionId)} order by 1`);
    return rows ? rows.split('\n') : [];
}

// The reviewer's steps. The page object is required inside the call: base-test reads the app's env.
function review(page, app) {
    const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
    return new ReviewWizardPage(page, app.contextPath);
}

/** Open the review by address, accept it, "Continue to Step #3". */
async function reviewerToStep3(page, app, id) {
    const w = review(page, app);
    await page.goto(app.url(`/index.php/${app.contextPath}/en/reviewer/submission/${id}`));
    await w.expectOpen();
    await w.accept();
    await w.continueToStep3();
    await w.reviewerFilesGrid.waitFor({timeout: T});
    await idle(page);
}

/** "Reviewer Files" on the review's step 3, as it reads (its rows, or "No Files"). */
async function reviewerFiles(page) {
    const grid = page.locator('#reviewAttachmentsGridContainer');
    await grid.waitFor({timeout: T});
    await page.waitForFunction(() => { const e = document.querySelector('#reviewAttachmentsGridContainer'); return e && !/Loading/.test(e.innerText); }, null, {timeout: T}).catch(() => {});
    await idle(page);
    return flat(await grid.locator('tbody:visible').allInnerTexts().then((t) => t.join(' ')), 300);
}

/** Step 3's comment, (journal) the recommendation, "Submit Review", "OK". */
async function submitReview(page, app, recommendation) {
    const w = review(page, app);
    await w.typeComments('lt31d review');
    if (recommendation) await page.locator('#reviewStep3Form select[name="reviewerRecommendationId"], #reviewStep3Form select[name="recommendation"]').selectOption({label: recommendation});
    await (await w.pressSubmitReview()).getByRole('button', {name: 'OK', exact: true}).click();
    const completed = await w.completedHeading.waitFor({timeout: T}).then(() => true, () => false);
    await idle(page);
    return completed;
}

/** The editor's "Read Review" on the reviewer's row: the window's "Reviewer Files". */
async function editorReadsReview(page, app, id, name) {
    await openWorkflow(page, app, id);
    const row = page.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name}).first();
    await row.waitFor({timeout: T});
    await row.getByRole('button', {name: 'Read Review', exact: true}).click();
    const dialog = page.getByRole('dialog').last();
    await dialog.getByText('Reviewer Files').first().waitFor({timeout: T}).catch(() => {});
    await idle(page);
    await sleep(1000);
    return flat((flat(await dialog.innerText(), 4000).match(/Reviewer Files.{0,300}/) || [''])[0], 300);
}

module.exports = {T, flat, sleep, pdf, openWorkflow, listRows, openUpload, wizard, wizardReady, wizardStep, choose, chooseRevised, pick, pickSlowly, rowAction, listRow, readLog, listDownload, openActivityLog, next, questions, leave, watchWizard,
    galleyManager, galleyRow, galleyAction, visitorDownload, stored, review, reviewerToStep3, reviewerFiles, submitReview, editorReadsReview};
