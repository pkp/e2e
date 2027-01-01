// Helpers of the pkp/pkp-lib#12989 walk (issue report
// docs/issues/pkp-lib-12989-shared-reviewer-file-not-on-author-page.md). Requiring this file runs nothing.
// Every helper drives the screens a person uses: the reviewer's review page, the editor's "Request
// Revisions" pages, the author's own view of the submission. None throws on a panel the fix adds.
const path = require('path');
const {idle} = require('../../../probe');

const T = 30_000;
const REPO = path.resolve(__dirname, '../../../../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const IS34 = process.env.PKP_E2E_LINE === 'stable-3_4_0';

/** Per app, on PKP's default test dataset (docs/process/dataset.md); every review here is anonymous. */
const CASES = {
    ojs: {
        main: {id: 12, stage: 3, reviewer: 'phudson', reviewerName: 'Paul Hudson', author: 'lchristopher'},
        second: {reviewer: 'jjanssen', reviewerName: 'Julie Janssen'},
    },
    omp: {
        main: {id: 2, stage: 3, reviewer: 'gfavio', reviewerName: 'Gonzalo Favio', author: 'afinkel'},
        second: {reviewer: 'alzacharia', reviewerName: 'Al Zacharia'},
        internal: {id: 17, stage: 2, reviewer: 'phudson', reviewerName: 'Paul Hudson', author: 'msmith'},
    },
};

/** The reviewer: accept, step 3, "Reviewer Files" › "Upload File", a comment, "Submit Review" › "OK". */
async function review(page, app, id, file) {
    // required here: base-test reads the app's env (patterns.md "Probe kit")
    const {ReviewWizardPage} = require(path.join(REPO, 'shared/playwright/pages/ReviewerPages.js'));
    const w = new ReviewWizardPage(page, app.contextPath);
    await page.goto(app.url(`/index.php/${app.contextPath}${IS34 ? '' : '/en'}/reviewer/submission/${id}`));
    await w.expectOpen();
    await w.accept();
    await w.continueToStep3();
    await w.expectReviewerFilesSettled();
    await w.uploadReviewerFile(file);
    await w.typeComments('The tables need a second look; see my notes.');
    // OJS only; the box's id differs by version
    const recommendation = page.locator('select').filter({has: page.locator('option', {hasText: 'Revisions Required'})}).first();
    if (await recommendation.count()) await recommendation.selectOption({label: 'Revisions Required'});
    const listed = flat(await w.reviewerFileRow(file).first().innerText(), 200);
    await w.submitReview();
    await w.completedHeading.waitFor({timeout: T});
    await idle(page);
    return {reviewerFiles: listed, completed: flat(await w.completedHeading.innerText(), 80)};
}

const editorUrl = (app, id, stage) => app.url(IS34
    ? `/index.php/${app.contextPath}/workflow/index/${id}/${stage}`
    : `/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`);
const authorUrl = (app, id) => app.url(IS34
    ? `/index.php/${app.contextPath}/authorDashboard/submission/${id}`
    : `/index.php/${app.contextPath}/en/dashboard/mySubmissions?workflowSubmissionId=${id}`);

/** Open the submission's workflow; the current stage is the Review stage. */
async function openWorkflow(page, url) {
    await page.goto('about:blank');
    await page.goto(url);
    if (!IS34) await page.getByRole('heading', {name: /^Workflow:/}).first().waitFor({timeout: T});
    await idle(page);
    await sleep(1000);
    await idle(page);
}

/** "Request Revisions" › "Next", "Attach Files" › "Attach Review Files" › tick › "Attach Selected", "Record Decision". */
async function requestRevisions(page, app, id, stage, file) {
    const DW = require(path.join(REPO, 'apps', app.name, 'playwright/pages/DecisionWizardPages.js'));
    await openWorkflow(page, editorUrl(app, id, stage));
    const ask = page.locator('a, button').filter({hasText: /^\s*Request Revisions\s*$/}).filter({visible: true}).first();
    await ask.waitFor({timeout: T});
    await ask.click();
    const next = page.getByRole('button', {name: 'Next', exact: true}).last();
    const wizardPage = page.locator('h1').filter({hasText: 'Request Revisions'}).first();
    // an Internal Review round goes straight to "Notify Authors"; an external one asks first
    await next.or(wizardPage).first().waitFor({timeout: T});
    if (await next.isVisible().catch(() => false)) await next.click();
    await page.locator('h1').filter({hasText: 'Request Revisions'}).first().waitFor({timeout: T});
    const wiz = new DW.DecisionWizardPage(page);
    const composer = new DW.ComposerPage(page);
    await wiz.awaitComposerLoaded();
    await idle(page);
    const out = {page: flat(await page.locator('h1').first().innerText(), 120)};
    if (IS34) { // the same presses; 3.4's windows carry no accessible names
        await composer.attachFilesButton().click();
        await page.getByRole('button', {name: 'Attach Review Files', exact: true}).click();
        const offer = page.locator('label').filter({hasText: file}).last();
        await offer.waitFor({timeout: T});
        out.offered = flat(await offer.innerText(), 200);
        await offer.locator('input[type="checkbox"]').check({force: true});
        await page.getByRole('button', {name: 'Attach Selected', exact: true}).click();
        await sleep(1500);
    } else {
        await composer.openAttachWindow();
        const win = await composer.openAttachSource('Attach Review Files', 'Review Files');
        out.offered = flat(await win.innerText(), 400);
        await composer.attachSelected(win, file, file);
    }
    out.chips = (await composer.attachmentChips().allInnerTexts()).map((x) => flat(x, 100));
    for (let i = 0; i < 4 && !(await wiz.recordButton.isVisible().catch(() => false)); i++) {
        await wiz.continueButton.click();
        await idle(page);
        await wiz.awaitComposerLoaded();
    }
    const posted = page.waitForResponse((r) => /\/decisions(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000});
    await wiz.recordButton.click();
    out.status = (await posted).status();
    await wiz.viewSubmissionLink.waitFor({timeout: T}).catch(() => {});
    out.done = flat(await page.getByRole('dialog').last().innerText().catch(() => null), 300);
    return out;
}

/** The editor: the reviewer's row › "More Actions" › "Edit", "Review Type" set to "Open", "OK". */
async function makeReviewOpen(page, app, id, stage, name) {
    const RS = require(path.join(REPO, 'apps', app.name, 'playwright/pages/ReviewStagePages.js'));
    await openWorkflow(page, editorUrl(app, id, stage));
    const row = page.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name}).first();
    const modal = await RS.openEditReview(page, row);
    await RS.reviewTypeRadio(modal, 'Open').check();
    await RS.saveEditReview(page, modal);
    return true;
}

/** What is on the author's Review stage: each list with its rows, and where the file's name stands. */
async function readAuthorPage(page, app, id, files) {
    const answers = [];
    const keep = async (r) => {
        if (!/\/submissions\/\d+\/files(\?|$)/.test(r.url())) return;
        const body = await r.json().catch(() => null);
        answers.push({
            query: decodeURIComponent(r.url().split('?')[1] || ''), status: r.status(), error: body?.error,
            files: (body?.items || []).map((f) => ({name: f.name?.en, stage: f.fileStage, viewable: f.viewable, url: f.url})),
        });
    };
    page.on('response', keep);
    await openWorkflow(page, authorUrl(app, id));
    if (IS34) await page.getByText("Reviewer's Attachments").first().waitFor({timeout: T}).catch(() => {});
    await idle(page);
    page.off('response', keep);
    const view = await page.evaluate(() => {
        const vis = (e) => e.getClientRects().length > 0;
        const tx = (e) => e.innerText.trim().replace(/\s+/g, ' ').slice(0, 240);
        const root = [...document.querySelectorAll('[role=dialog]')].filter(vis)[0] || document.body;
        return {
            text: root.innerText.replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').slice(0, 4000),
            headings: [...root.querySelectorAll('h1,h2,h3,h4')].filter(vis).map(tx),
            tables: [...root.querySelectorAll('table')].filter(vis).map((t) => ({
                name: (t.getAttribute('aria-labelledby') && document.getElementById(t.getAttribute('aria-labelledby'))?.innerText.trim())
                    || t.closest('.pkp_controllers_grid')?.querySelector('h4')?.innerText.trim() || null,
                columns: [...t.querySelectorAll('thead th')].map(tx),
                rows: [...t.querySelectorAll('tbody tr')].filter(vis).map(tx),
            })),
        };
    });
    const out = {...view, answers, files: {}};
    for (const f of files) {
        const link = page.getByRole('link', {name: f}).first();
        const shown = view.text.includes(f);
        out.files[f] = {onPage: shown};
        if (shown && await link.count()) {
            // the request the link sends
            const r = await page.request.get(await link.getAttribute('href'));
            out.files[f].download = {status: r.status(), disposition: r.headers()['content-disposition'] || null, body: flat(await r.text(), 120)};
        }
    }
    return out;
}

/** The letter under "Notifications" (3.4: the same list), opened and read. */
async function readLetter(page) {
    const opener = page.locator('a, button').filter({hasText: /submission has been reviewed|revisions/i}).filter({visible: true});
    const labels = (await opener.allInnerTexts()).map((x) => flat(x, 160));
    const pick = page.locator('a, button').filter({hasText: /submission has been reviewed/i}).filter({visible: true}).first();
    if (!(await pick.count())) return {labels, opened: false};
    await pick.click();
    await idle(page);
    await sleep(1500);
    const win = page.getByRole('dialog').last();
    return {labels, opened: true, text: flat(await win.innerText().catch(() => null), 1500), links: (await win.getByRole('link').allInnerTexts()).map((x) => flat(x, 100))};
}

/** The author's "Read Review" window of a completed open review. */
async function readOpenReview(page) {
    const b = page.getByRole('button', {name: 'Read Review'}).filter({visible: true}).first();
    if (!(await b.count())) return {offered: false};
    await b.click();
    await idle(page);
    await sleep(2000);
    await idle(page);
    return {offered: true, text: flat(await page.getByRole('dialog').last().innerText(), 1200)};
}

/** The decision email in the author's mailbox and its attachments. */
async function readMail(app, user, since) {
    try {
        const m = await app.fleetMail.find({to: `${user}@mailinator.com`, subject: 'reviewed', since, timeoutMs: 30_000});
        const full = await app.mail.fullMessage(m.ID);
        return {subject: full.Subject, attachments: (full.Attachments || []).map((a) => a.FileName)};
    } catch (e) {
        return {error: flat(e.message, 300)};
    }
}

module.exports = {T, sleep, flat, IS34, CASES, review, requestRevisions, makeReviewOpen, readAuthorPage, readLetter, readOpenReview, readMail};
