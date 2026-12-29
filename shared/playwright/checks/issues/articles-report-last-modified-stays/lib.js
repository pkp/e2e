// Helpers of walk.js (issue report docs/issues/pkp-lib-10421-articles-report-last-modified-stays.md, pkp/pkp-lib#10421).
// Requiring this file runs nothing. Self-contained: only the probe kit and the suites' page objects.
// downloadReport/parseCsv/rowById come from the U65 OJS1 walk's lib, pressDecision/throughWizard/upload
// from the U71 OMP2 walk's, copied here.
const fs = require('fs');
const path = require('path');
const {idle, launch, signIn, screen, shot, record} = require('../../../probe');
const {readOai} = require('../../../pages/OaiPages.js');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const now = () => new Date().toISOString().slice(0, 19).replace('T', ' ');

/** Per app, on PKP's default test dataset. `control`: a reviewer who has not answered, unassigned. `nb`: a published item. */
const CASES = {
    ojs: {report: 'Articles Report', id: 12, reviewer: 'jjanssen', recommendation: 'Accept Submission', component: 'Article Text',
        declined: 4, control: {id: 20, reviewer: 'Julie Janssen'}, nb: {id: 17, oai: 'oai:ojs2.localhost:article/17'}},
    omp: {report: 'Monograph Report', id: 2, reviewer: 'alzacharia', recommendation: null, component: 'Book Manuscript',
        declined: 3, control: {id: 16, reviewer: 'Al Zacharia'}, nb: {id: 14, oai: 'oai:omp.localhost:publicationFormat/3'}},
    ops: {report: null, id: 1},
};

/** A CSV text (RFC 4180 quoting) as rows of cells. */
function parseCsv(text) {
    const rows = [];
    let row = [], cell = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (quoted) {
            if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') quoted = false; else cell += c;
        } else if (c === '"') quoted = true;
        else if (c === ',') { row.push(cell); cell = ''; } else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; } else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows;
}

/** One line of a parsed report as {column: value}, found by its first column. */
function rowById(rows, id) {
    const line = rows.find((r) => r[0] === String(id));
    return line ? Object.fromEntries((rows[0] || []).map((h, i) => [h, line[i]])) : null;
}

/** In a fresh browser, dbarnes: Statistics › "Reports", the report's link; the parsed file. */
async function downloadReport(app, linkName, snapName, keep) {
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        await page.goto(app.url(`/index.php/${app.contextPath}/en/stats/reports`));
        await idle(page);
        record(snapName, await screen(page));
        await shot(page, snapName);
        const dl = page.waitForEvent('download', {timeout: 90_000});
        await page.locator('main').getByRole('link', {name: linkName, exact: true}).click();
        const buf = fs.readFileSync(await (await dl).path());
        if (keep) fs.writeFileSync(keep, buf);
        return parseCsv(buf.toString('utf8').replace(/^\uFEFF/, ''));
    } finally {
        await close();
    }
}

/** The report's dates for some submissions: {id: {'Date submitted', 'Last modified'}}. */
function dates(rows, ids) {
    return Object.fromEntries(ids.map((id) => {
        const r = rowById(rows, id) || {};
        return [id, Object.fromEntries(Object.entries(r).filter(([k]) => /^(date submitted|last modified|status)$/i.test(k)))];
    }));
}

/** The submission's address under /api/v1 in the signed-in browser: its two dates, stage and status. */
async function apiDates(page, app, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/api/v1/submissions/${id}`));
    const body = await page.locator('body').innerText().catch(() => '');
    try {
        const j = JSON.parse(body);
        return {lastModified: j.lastModified, dateLastActivity: j.dateLastActivity, stageId: j.stageId, status: j.status, readAt: now()};
    } catch (e) {
        return {error: flat(body, 200)};
    }
}

/** Step 2: the signed-in reviewer accepts, writes a comment and submits. */
async function completeReview(page, app, c) {
    // the driven version's own shared page object (lines/<branch>/shared/… on a stable line)
    const {ReviewWizardPage} = require(path.join(app.suiteDir, 'pages', 'ReviewerPages.js').replace(/apps\/\w+\/playwright/, 'shared/playwright'));
    const w = new ReviewWizardPage(page, app.contextPath);
    await page.goto(app.url(`/index.php/${app.contextPath}/en/reviewer/submission/${c.id}`));
    await w.expectOpen();
    await w.accept();
    const accepted = now();
    await w.continueToStep3();
    await w.typeComments('lt29a review: sound method, small corrections.');
    const list = page.locator('#reviewStep3Form select[name="reviewerRecommendationId"], #reviewStep3Form select[name="recommendation"]');
    if (c.recommendation && (await list.count())) await list.selectOption({label: c.recommendation});
    const dialog = await w.pressSubmitReview();
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    const completed = await w.completedHeading.waitFor({timeout: T}).then(() => true, () => false);
    await idle(page);
    return {accepted, completed, at: now()};
}

/** Open a submission's workflow by the dashboard's address. */
async function openWorkflow(page, app, id, menuKey = null) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}${menuKey ? `&workflowMenuKey=${menuKey}` : ''}`));
    await idle(page);
    await page.locator('[role="dialog"]:visible').first().waitFor({timeout: T}).catch(() => {});
    await page.waitForFunction(() => !document.body.innerText.includes('Loading'), null, {timeout: 15_000}).catch(() => {});
    await idle(page);
    await sleep(800);
}

/** Step 3: the first "Upload" of the open stage, the component, the PDF, "Continue" twice, "Complete". */
async function uploadFile(page, component, fileName) {
    const btn = page.locator('[role="dialog"]:visible').first().getByRole('button', {name: /^Upload( File)?$/}).first();
    await btn.waitFor({state: 'visible', timeout: 10_000}).catch(() => {});
    if (!(await btn.count())) return {offered: false};
    const label = flat(await btn.innerText());
    await btn.click();
    const w = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last();
    await w.locator('input[type="file"]').waitFor({state: 'attached', timeout: T});
    await idle(page);
    const g = w.locator('select[id^="genreId"]');
    if (await g.count()) await g.selectOption({label: component});
    const buffer = fs.readFileSync(path.join(__dirname, '../../../../../apps/ojs/playwright/fixtures/files/article.pdf'));
    await w.locator('input[type="file"]').setInputFiles({name: fileName, mimeType: 'application/pdf', buffer});
    const cont = w.getByRole('button', {name: 'Continue', exact: true});
    for (let i = 0; i < 100 && !(await cont.isEnabled().catch(() => false)); i++) await sleep(200);
    const uploaded = now();
    await cont.click();
    await idle(page);
    await w.getByRole('tab', {name: /^2\./}).and(page.locator('[aria-selected="true"]')).waitFor({timeout: T}).catch(() => {});
    await sleep(500);
    await cont.click();
    await idle(page);
    const complete = w.getByRole('button', {name: 'Complete', exact: true});
    await complete.waitFor({timeout: T});
    await complete.click();
    await w.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    await sleep(600);
    const listed = await page.locator('[role="dialog"]:visible').first().getByText(fileName).first().waitFor({timeout: 10_000}).then(() => true, () => false);
    return {offered: label, uploaded, listed};
}

/** Step 4: press the decision, "Continue" through its pages, "Record Decision". */
async function decide(page, name) {
    const btn = page.locator('[role="dialog"]:visible').first().getByRole('button', {name, exact: true}).first();
    await btn.waitFor({state: 'visible', timeout: 10_000}).catch(() => {});
    if (!(await btn.count())) return {offered: false};
    await btn.click();
    await page.waitForURL(/decision\/record/, {timeout: 20_000});
    await idle(page);
    const rec = page.getByRole('button', {name: 'Record Decision', exact: true}).first();
    const pages = [];
    for (let n = 1; n < 8; n++) {
        await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await idle(page);
        await sleep(400);
        pages.push(flat(await page.locator('main h1').first().innerText().catch(() => null), 120));
        if (await rec.isVisible().catch(() => false)) break;
        await page.getByRole('button', {name: 'Continue', exact: true}).first().click();
        await idle(page);
    }
    const answer = page.waitForResponse((r) => /\/submissions\/\d+\/decisions/.test(r.url()) && r.request().method() !== 'GET', {timeout: 60_000});
    await rec.click();
    const status = (await answer).status();
    await idle(page);
    await page.waitForFunction(() => [...document.querySelectorAll('[role=dialog]')].some((e) => e.getClientRects().length), null, {timeout: T}).catch(() => {});
    await sleep(600);
    return {pages, status, at: now(), done: flat(await page.locator('[role="dialog"]:visible').last().innerText().catch(() => null), 200)};
}

/** Control: "More Actions" › "Unassign Reviewer" on the reviewer's row, confirmed as it comes. */
async function unassign(page, name) {
    const row = page.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name}).first();
    await row.waitFor({timeout: T});
    await row.getByRole('button', {name: 'More Actions'}).click();
    await page.getByRole('menuitem', {name: 'Unassign Reviewer', exact: true}).click();
    const win = page.getByRole('dialog').filter({has: page.locator('form[id="unassignReviewerForm"]')}).last();
    await win.waitFor({timeout: T});
    await idle(page);
    await sleep(1000);
    await win.getByRole('button', {name: 'Unassign Reviewer', exact: true}).click();
    await win.waitFor({state: 'hidden', timeout: T});
    await idle(page);
    return {at: now()};
}

/** A published item's OAI-PMH datestamp, read signed out as a harvester does. */
async function oaiDatestamp(app, identifier) {
    const a = await readOai(app.baseURL, app.contextPath, `verb=GetRecord&metadataPrefix=oai_dc&identifier=${identifier}`);
    return a.error ? `${a.error.code}: ${a.error.message}` : ((a.headers || [])[0] || {}).datestamp || null;
}

module.exports = {T, sleep, flat, now, CASES, parseCsv, rowById, downloadReport, dates, apiDates, completeReview, openWorkflow, uploadFile, decide, unassign, oaiDatestamp};
