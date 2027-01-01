// Helpers of walk.js (docs/issues/U34-A16-decision-error-though-recorded-disabled-author.md; U34 A16).
// Requiring this file runs nothing. Every helper drives the screens a person uses, or reads a mailbox.
// Copied, with small changes: the workflow, Users & Roles, "Assign", "Participants", "History" and the mailbox
// read from ../revisions-review-fail-disabled-editor/lib.js; the fee's set-up from
// ../fee-task-stays-after-fee-recorded/lib.js; "Upload/Select Files" from
// ../select-files-other-stage-row-actions-refused/lib.js.
const {idle, screen, settled} = require('../../../probe');

const T = 45_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const base = (app) => `/index.php/${app.contextPath}/en`;

/** The workflow by its address, loaded afresh, and `menu` pressed in its side menu; what its window reads. */
async function openWorkflow(page, app, id, menu) {
    await page.goto('about:blank');
    await page.goto(app.url(`${base(app)}/dashboard/editorial?workflowSubmissionId=${id}`));
    await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 60_000});
    await idle(page);
    if (menu) { await page.locator('[role="dialog"]:visible').first().getByRole('treeitem', {name: menu, exact: true}).first().click(); await idle(page); }
    await sleep(800);
    return flat((await screen(page)).text.dialog, 900);
}

// ---- Settings › Users & Roles
async function disableUser(page, app, name) {
    const {UsersListPage, DisableUserWindow, afterWindowClose} = require('../../../pages/UsersManagementPages.js');
    const list = new UsersListPage(page, app.contextPath);
    await list.goto();
    await list.search(name);
    const row = list.row(name).first();
    await row.waitFor({timeout: T});
    await list.chooseAction(row, 'Disable User');
    const win = new DisableUserWindow(page, `Disable ${name}`);
    await win.expectForm();
    await win.ok();
    await afterWindowClose(page);
    await idle(page).catch(() => {});
    return {disabledIcon: await list.disabledIcon(list.row(name).first()).count()};
}

// ---- the workflow's Participants, "Assign", "Activity Log"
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

// ---- the decision page
const main = (page) => page.locator('main');
const button = (page, name) => main(page).getByRole('button', {name, exact: true});

/** The step in view: its heading, "To", the alerts at the top, the message under "To". */
async function stepState(page) {
    await idle(page);
    if (await page.locator('.composer:visible').count()) {
        await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: 30_000}).catch(() => {});
        await settled(page, page.frameLocator('iframe.tox-edit-area__iframe').last().locator('body'));
    }
    const to = page.locator('.composer__recipients:visible').first();
    return {
        step: flat(await page.locator('.decision__stepHeader h2:visible').first().innerText().catch(() => null), 80),
        to: (await to.count()) ? flat(await to.innerText(), 300) : null,
        alerts: (await page.locator('.decision__error:visible').allInnerTexts()).map((x) => flat(x, 200)),
        fieldErrors: (await page.locator('.pkpFormField__error:visible, .pkpFieldError:visible').allInnerTexts()).map((x) => flat(x, 300)),
        skipped: await page.getByText('This step has been skipped and no email will be sent.').isVisible().catch(() => false),
    };
}

/** On the open workflow, the decision's button; then the decision page. */
async function openDecision(page, label) {
    await page.locator('[role="dialog"]:visible').first().getByRole('button', {name: label, exact: true}).first().click();
    await page.waitForURL(/decision\/record/, {timeout: T});
    await page.locator('h1').filter({hasText: label}).first().waitFor({timeout: T});
    await sleep(500);
    return stepState(page);
}

async function press(page, name) {
    await button(page, name).first().click();
    await sleep(500);
    return stepState(page);
}

/** "Record Decision": the answer, then the window that opens or the page as it stands. */
async function recordDecision(page) {
    const answered = page.waitForResponse((r) => /\/decisions(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: 60_000});
    await button(page, 'Record Decision').first().click();
    const r = await answered;
    const out = {request: `${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`, status: r.status()};
    if (r.status() >= 400) out.body = flat(await r.text().catch(() => null), 400);
    const dialog = page.getByRole('dialog').last();
    await dialog.waitFor({state: 'visible', timeout: r.status() === 400 ? 3000 : 20_000}).catch(() => {});
    out.window = (await dialog.isVisible().catch(() => false)) ? flat(await dialog.innerText(), 400) : null;
    if (!out.window) out.page = await stepState(page);
    return out;
}

/** "OK" in the "Error" window; the page behind it. */
async function okError(page) {
    const dialog = page.getByRole('dialog').last();
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    await dialog.waitFor({state: 'hidden', timeout: 10_000}).catch(() => {});
    return stepState(page);
}

/** On the open review round, "Upload/Select Files" above "Files for Review": every file ticked, "OK"; the round's list. */
async function selectFiles(page) {
    await page.locator('[role="dialog"]:visible').first().getByRole('button', {name: 'Upload/Select Files', exact: true}).first().click();
    const win = page.getByRole('dialog').filter({has: page.locator('input[name="allStages"]')}).last();
    await win.locator('input[name="allStages"]').waitFor({timeout: T});
    await idle(page);
    await sleep(600);
    const fetched = page.waitForResponse((r) => r.url().includes('fetch-grid'), {timeout: 15_000}).catch(() => null);
    await win.locator('input[name="allStages"]').check();
    await fetched;
    await idle(page);
    await sleep(600);
    const boxes = win.locator('input[name="selectedFiles[]"]');
    const offered = await boxes.count();
    for (let i = 0; i < offered; i++) await boxes.nth(i).check();
    await win.getByRole('button', {name: 'OK', exact: true}).last().click();
    await win.waitFor({state: 'detached', timeout: 15_000}).catch(() => {});
    await idle(page);
    await sleep(800);
    return {offered, screen: ((await screen(page)).text.dialog || '').replace(/\s+/g, ' ').match(/Files for Review.{0,400}/)?.[0]};
}

/** OJS: Settings › Distribution › "Payments" on with "Manual Fee Payment", and the "Article Processing Charge". */
async function setUpFee(page, app, amount) {
    const {PaymentSettingsTab, JournalPaymentsPage} = require('../../../pages/PaymentsPages.js');
    const tab = new PaymentSettingsTab(page, app.contextPath);
    await tab.goto();
    await tab.enableBox().check();
    await tab.currencySelect().waitFor({state: 'visible', timeout: T});
    await tab.currencySelect().selectOption('USD');
    await tab.pluginSelect().selectOption({label: 'Manual Fee Payment'});
    await tab.instructionsBox().fill('Pay by bank transfer.');
    const settings = (await tab.save()).status();
    const payments = new JournalPaymentsPage(page, app.contextPath);
    await payments.goto();
    const types = await payments.showPaymentTypes();
    await types.type('Article Processing Charge', String(amount));
    const fee = (await types.save()).status();
    await idle(page);
    return {settings, fee, box: await types.box('Article Processing Charge').inputValue()};
}

/** Every email since `since` to each address that names the submission's title: "subject [this install|other]". */
async function mails(app, addresses, since, title) {
    await sleep(2500);
    const out = {}, host = new URL(app.baseURL).host;
    for (const u of addresses) {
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

module.exports = {T, sleep, flat, button, openWorkflow, disableUser, participants, assign, removeParticipant, history, stepState, openDecision, press, recordDecision, okError, selectFiles, setUpFee, mails};
