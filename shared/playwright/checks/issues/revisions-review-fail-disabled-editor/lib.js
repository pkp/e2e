// Helpers of walk.js (docs/issues/U26-A16-revisions-and-review-fail-disabled-editor.md; U26 A16, U28 A25).
// Requiring this file runs nothing. Every helper drives the screens a person uses, or reads a mailbox.
// Copied, with small changes: Users & Roles, "Assign", "Participants", "Tasks" and the mailbox read from
// ../submit-fails-disabled-editor-on-draft/lib.js; the author's workflow and the upload window from
// ../author-revisions-upload-offered-then-refused/lib.js; the reviewer's steps from
// ../emptied-review-text-kept-after-save/lib.js; "Request Revisions" from
// ../internal-revisions-request-gives-author-no-task/lib.js; "History" from
// ../activity-log-names-participant-not-editor/lib.js.
const {idle, screen, settled} = require('../../../probe');

const T = 45_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const base = (app) => `/index.php/${app.contextPath}/en`;
const topWindow = (page) => page.locator('[role="dialog"]:visible').last();

/** The workflow by its address, as an editor or (author: true) from "My Submissions". */
async function openWorkflow(page, app, id, {author = false} = {}) {
    await page.goto('about:blank');
    await page.goto(app.url(`${base(app)}/dashboard/${author ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}`));
    await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 60_000});
    await idle(page);
    await sleep(800);
}

// ---- Settings › Users & Roles
async function toggleUser(page, app, name, enable) {
    const {UsersListPage, DisableUserWindow, afterWindowClose} = require('../../../pages/UsersManagementPages.js');
    const list = new UsersListPage(page, app.contextPath);
    await list.goto();
    await list.search(name);
    const row = list.row(name).first();
    await row.waitFor({timeout: T});
    await list.chooseAction(row, enable ? 'Enable User' : 'Disable User');
    if (enable) {
        const win = page.getByRole('dialog', {name: /^Enable/}).last();
        await win.getByRole('button', {name: 'OK', exact: true}).click();
        await win.waitFor({state: 'detached', timeout: T}).catch(() => {});
    } else {
        const win = new DisableUserWindow(page, `Disable ${name}`);
        await win.expectForm();
        await win.ok();
    }
    await afterWindowClose(page);
    await idle(page).catch(() => {});
    return {disabledIcon: await list.disabledIcon(list.row(name).first()).count()};
}
const disableUser = (page, app, name) => toggleUser(page, app, name, false);
const enableUser = (page, app, name) => toggleUser(page, app, name, true);

// ---- the workflow's Participants, "Assign", decisions, "Activity Log"
const column = (page) => page.locator('[data-cy="workflow-secondary-items"]');

/** The "Participants" rows as text. */
const participants = (page) => column(page).locator('li').filter({has: page.locator('button')})
    .evaluateAll((items) => items.map((li) => li.innerText.split('\n').map((s) => s.trim()).filter((s) => s && !/More Actions$/.test(s)).join(' | ')));

/** On the open workflow, "Assign": the role, "Search", the person, "OK". */
async function assign(page, role, person) {
    await column(page).getByRole('button', {name: 'Assign', exact: true}).click();
    const win = page.getByRole('dialog').filter({has: page.locator('select[name="filterUserGroupId"]')}).last();
    await win.locator('select[name="filterUserGroupId"]').waitFor({timeout: 30_000});
    await idle(page);
    await win.locator('input[name="userId"]').first().waitFor({timeout: 20_000}).catch(() => {});
    await win.locator('select[name="filterUserGroupId"]').selectOption({label: role});
    await idle(page);
    const listed = page.waitForResponse((r) => /fetchGrid|fetch-grid/i.test(r.url()), {timeout: 15_000}).catch(() => null);
    await win.getByRole('button', {name: 'Search', exact: true}).click();
    await listed;
    await idle(page);
    await sleep(400);
    await win.getByRole('row').filter({hasText: person}).locator('input[name="userId"]').first().check();
    await idle(page);
    await sleep(400);
    const saved = page.waitForResponse((r) => /save-?participant/i.test(r.url()), {timeout: 30_000}).catch(() => null);
    await win.locator('form').getByRole('button', {name: 'OK', exact: true}).last().click();
    const r = await saved;
    await win.waitFor({state: 'detached', timeout: 8000}).catch(() => {});
    await idle(page);
    return {status: r && r.status(), participants: await participants(page)};
}

/** On the open workflow's "Participants", the person's menu, "Remove", "OK". */
async function removeParticipant(page, name) {
    const row = column(page).locator('li').filter({has: page.getByText(name, {exact: true})}).first();
    await row.locator('button[aria-haspopup="menu"]').click();
    await page.getByRole('menuitem', {name: 'Remove', exact: true}).click();
    const dialog = page.getByRole('dialog', {name: 'Remove Participant', exact: true});
    await dialog.getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: 30_000});
    const answered = page.waitForResponse((r) => r.url().includes('delete-participant'), {timeout: 30_000});
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    const r = await answered;
    await dialog.waitFor({state: 'detached', timeout: 30_000}).catch(() => {});
    await idle(page);
    await sleep(1000);
    return {status: r.status(), participants: await participants(page)};
}

/** On the open workflow, "Request Revisions" to "Record Decision". */
async function requestRevisions(page) {
    const label = 'Request Revisions', out = {steps: [], status: null};
    const on = (r) => { if (/\/decisions(\?|$)/.test(r.url()) && r.request().method() === 'POST') out.status = r.status(); };
    page.on('response', on);
    await page.getByRole('button', {name: label, exact: true}).first().click();
    const entry = page.getByRole('dialog').filter({hasText: 'Require New Review Round'});
    const heading = page.locator('h1').filter({hasText: label});
    await entry.or(heading).first().waitFor({timeout: T});
    if (await entry.count()) await entry.getByRole('button', {name: 'Next'}).click();
    await heading.first().waitFor({timeout: T});
    const done = page.getByText('View Submission Summary');
    for (let i = 0; i < 8 && !(await done.count()); i++) {
        await idle(page);
        if (await page.getByText('Email Templates').count()) {
            await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: 30_000}).catch(() => {});
            await settled(page, page.frameLocator('iframe.tox-edit-area__iframe').last().locator('body'));
        }
        out.steps.push(flat(await page.locator('h1').first().innerText().catch(() => null), 120));
        const rec = page.getByRole('button', {name: /^Record (Editorial )?Decision$/});
        if (await rec.count()) { await rec.first().click(); await done.first().waitFor({timeout: T}); break; }
        await page.getByRole('button', {name: 'Continue', exact: true}).click();
        await sleep(400);
    }
    page.off('response', on);
    return out;
}

/** The open workflow's "Activity Log": "History" as [date | user | event], newest first. */
async function history(page) {
    const fetched = page.waitForResponse((r) => r.url().includes('submission-event-log-grid/fetch-grid'), {timeout: T});
    await page.locator('[role="dialog"]:visible').first().getByRole('button', {name: /Activity Log/}).first().click();
    await fetched;
    const win = page.getByRole('dialog', {name: 'Activity Log & Notes', exact: true});
    await win.locator('tbody tr.gridRow').first().waitFor({timeout: T});
    await idle(page);
    return win.locator('tbody tr.gridRow').evaluateAll((rows) => rows.map((tr) => [...tr.querySelectorAll('td')].map((td) => {
        const c = td.cloneNode(true);
        c.querySelectorAll('script, a.show_extras').forEach((x) => x.remove());
        return c.textContent.replace(/\s+/g, ' ').trim();
    }).slice(0, 3).join(' | ')));
}

/** The reviewer's row in the open workflow. */
const reviewerRow = async (page, name) => flat(await page.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name}).first().innerText({timeout: 15_000}).catch(() => null), 200);

/** The header's "Tasks": the rows, as text. */
async function tasks(page) {
    const {TasksPanel} = require('../../../pages/NotificationsPages.js');
    const p = new TasksPanel(page);
    await p.open();
    await sleep(800);
    return (await p.rowTexts()).map((x) => flat(x, 300));
}

// ---- the reviewer
function wizardPage(page, app) {
    const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
    return new ReviewWizardPage(page, app.contextPath);
}
const reviewTab = async (page) => flat(await page.locator('li.ui-tabs-active').first().innerText().catch(() => null), 60);

/** "Accept Review, Continue to Step #2": what the request answered, and the step reached. */
async function accept(page, app, id) {
    const w = wizardPage(page, app);
    await w.goto(id);
    await w.accept();
    return {tab: await reviewTab(page)};
}

/** Step 3: a comment, the recommendation (OJS), "Submit Review", "OK"; the answer, and the page `wait` ms later. */
async function submitReview(page, app, {text, recommendation, wait = 8000}) {
    const w = wizardPage(page, app);
    await w.continueToStep3();
    await w.typeComments(text);
    // the list is `reviewerRecommendationId` on main, `recommendation` on 3.5
    if (recommendation) await page.locator('#reviewStep3Form select[name="reviewerRecommendationId"], #reviewStep3Form select[name="recommendation"]').selectOption({label: recommendation});
    const dialog = await w.pressSubmitReview();
    const answered = page.waitForResponse((r) => /save-?step/i.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    const r = await answered;
    await sleep(wait);
    return {
        request: r && `${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`, status: r && r.status(), body: r && r.status() >= 400 ? flat(await r.text().catch(() => null), 300) : undefined,
        ...(await reviewState(page)),
    };
}

/** The review page as it stands: the tab, "Review Submitted", the two buttons, the spinner. */
async function reviewState(page) {
    const button = async (name) => { const b = page.getByRole('button', {name, exact: true}); return (await b.count()) ? ((await b.first().isEnabled()) ? 'enabled' : 'disabled') : 'absent'; };
    return {
        tab: await reviewTab(page), reviewSubmitted: await page.getByRole('heading', {name: 'Review Submitted'}).isVisible().catch(() => false),
        submitReview: await button('Submit Review'), saveForLater: await button('Save for Later'),
        spinner: await page.locator('#reviewStep3Form .pkp_spinner:visible, #reviewStep3Form .is_visible.pkp_spinner').count(),
    };
}

// ---- the author's upload
const revisionRows = async (page) => {
    const table = page.getByRole('table', {name: 'Revisions Uploaded', exact: true}).first();
    await table.waitFor({state: 'visible', timeout: T});
    await idle(page);
    return (await table.locator('tbody tr').filter({has: page.getByRole('rowheader')}).allInnerTexts()).map((t) => flat(t, 200));
};
/** The round's status box. */
const roundBox = async (page) => { const t = flat((await screen(page)).text.dialog, 4000) || ''; const m = t.match(/(Revisions have been[^.]*\.)/); return m && m[1]; };

/** "Upload revisions", the component, the file; the answer and the window; then "Continue", "Continue", "Complete" when it can. */
async function uploadRevision(page, component, name) {
    const out = {button: true};
    await page.getByRole('button', {name: /^Upload revisions$/i}).first().click();
    const win = page.getByRole('dialog').filter({has: page.locator('.pkp_controller_fileUpload')}).last();
    await win.locator('select[id^="genreId"]').waitFor({timeout: T});
    await idle(page);
    out.title = flat(await win.locator('h1, h2').first().innerText().catch(() => null), 80);
    out.chooses = await win.locator('select').evaluateAll((s) => s.map((x) => x.options[x.selectedIndex] && x.options[x.selectedIndex].text));
    await win.locator('select[id^="genreId"]').selectOption({label: component});
    const answered = page.waitForResponse((r) => /upload-file/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000});
    await win.locator('input[type="file"]').first().setInputFiles({name, mimeType: 'text/plain', buffer: Buffer.from(`hk30b ${name}\n`)});
    const r = await answered;
    out.request = `${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`;
    out.status = r.status();
    if (r.status() >= 400) out.body = flat(await r.text().catch(() => null), 300);
    await sleep(3000);
    out.window = flat(await win.innerText().catch(() => null), 500);
    const go = win.getByRole('button', {name: 'Continue', exact: true});
    out.continueEnabled = await go.isEnabled({timeout: 1000}).catch(() => null);
    return out;
}

/** "Continue", "Continue", "Complete" in the open upload window. */
async function finishUpload(page) {
    for (const next of ['2. Review Details', '3. Confirm']) {
        const dlg = page.getByRole('dialog').filter({has: page.getByRole('tab', {name: next, exact: true})}).last();
        await dlg.getByRole('button', {name: 'Continue', exact: true}).click();
        await dlg.getByRole('tab', {name: next, exact: true}).and(page.locator('[aria-selected="true"]')).waitFor({timeout: T});
        await idle(page);
    }
    const dlg = page.getByRole('dialog').filter({has: page.getByRole('tab', {name: '3. Confirm', exact: true})}).last();
    await dlg.getByRole('button', {name: 'Complete', exact: true}).click();
    await dlg.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    await sleep(600);
    return {closed: !(await dlg.isVisible().catch(() => false))};
}

/** Every email since `since` to each dataset user that names the submission's title: "subject [this install|other]". */
async function mails(app, users, since, title) {
    await sleep(2500);
    const out = {}, host = new URL(app.baseURL).host;
    for (const u of users) {
        const res = await app.mail._search({to: `${u}@mailinator.com`, since}).catch(() => ({messages: []}));
        out[u] = [];
        for (const m of (res.messages || []).slice().reverse()) {
            const full = await app.mail.fullMessage(m.ID);
            const body = `${full.Text || ''} ${full.HTML || ''}`, here = body.includes(host);
            if (here || body.includes(title) || (m.Subject || '').includes(title)) out[u].push(`${m.Subject}${here ? '' : ' [no address of this install]'}`);
        }
    }
    return out;
}

module.exports = {T, sleep, flat, topWindow, openWorkflow, disableUser, enableUser, participants, assign, removeParticipant, requestRevisions, history, reviewerRow, tasks, accept, submitReview, reviewState, wizardPage, revisionRows, roundBox, uploadRevision, finishUpload, mails};
