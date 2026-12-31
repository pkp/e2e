// Helpers of walk.js (issue report docs/issues/pkp-lib-5904-paid-fee-fails-without-assigned-author.md).
// Requiring this file runs nothing. Every helper presses what a person presses. setUpPayments, setApc and
// paymentsList are copied from ../fee-task-stays-after-fee-recorded and ../apc-payment-recorded-as-editors,
// the wizard from ../section-editors-not-assigned-second-journal and ../wizard-refused-save-hangs-saving,
// so this folder stays self-contained.
const path = require('path');
const {idle, screen, record, shot, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u == null ? u : String(u).replace(/^https?:\/\/[^/]+/, ''));
const oneAtATime = (page) => page.waitForTimeout(700); // a closed window counts as open for 450 ms (patterns.md 4f)

/** Settings › Distribution › "Payments": "Enable", the currency, "Manual Fee Payment", instructions, "Save". */
async function setUpPayments(page, app, {currency, instructions}) {
    const {PaymentSettingsTab} = require('../../../pages/PaymentsPages.js');
    const tab = new PaymentSettingsTab(page, app.contextPath);
    await tab.goto();
    await tab.enableBox().check();
    await tab.currencySelect().waitFor({state: 'visible', timeout: T});
    await tab.currencySelect().selectOption(currency);
    await tab.pluginSelect().selectOption({label: 'Manual Fee Payment'});
    await tab.instructionsBox().fill(instructions);
    const response = await tab.save();
    return {saveStatus: response.status()};
}

/** The "Payments" page › "Payment Types": "Article Processing Charge" `amount`, "Save". */
async function setApc(page, app, amount) {
    const {JournalPaymentsPage} = require('../../../pages/PaymentsPages.js');
    const payments = new JournalPaymentsPage(page, app.contextPath);
    await payments.goto();
    const tab = await payments.showPaymentTypes();
    await tab.type('Article Processing Charge', String(amount));
    const response = await tab.save();
    await idle(page);
    return {saveStatus: response.status(), box: await tab.box('Article Processing Charge').inputValue()};
}

function panelOf(page, app) {
    const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
    return new ParticipantsPanel(page, app.contextPath);
}

/** The submission's workflow opened by its address: the "Participants" rows as lines. */
async function participants(page, app, id) {
    const panel = panelOf(page, app);
    await panel.goto(id);
    await panel.rows().first().waitFor({state: 'visible', timeout: T});
    await idle(page);
    return (await panel.rowLines()).map((l) => l.join(' | '));
}

/** "Participants": the person's "More Actions" › "Remove" › "OK". Rows before and after. */
async function removeParticipant(page, app, id, name) {
    const before = await participants(page, app, id);
    const panel = panelOf(page, app);
    const dialog = await panel.openRemove(name);
    const question = flat(await dialog.root.innerText(), 200);
    await dialog.ok();
    await oneAtATime(page);
    return {before, question, after: await participants(page, app, id)};
}

/** "Participants" › "Assign": the role, a search, the person, "OK". */
async function assignParticipant(page, app, id, {role, search, name}) {
    await participants(page, app, id);
    const win = await panelOf(page, app).openAssign();
    await win.chooseRole(role);
    await win.search(search);
    await win.choosePerson(name);
    await win.ok();
    await oneAtATime(page);
    return {after: await participants(page, app, id)};
}

function menuOf(page) {
    const {WorkflowPaymentsMenu} = require('../../../pages/PaymentsPages.js');
    return new WorkflowPaymentsMenu(page);
}

async function chosen(menu) {
    for (const o of ['Waived', 'Paid', 'Unpaid']) if (await menu.radio(o).isChecked()) return o;
    return null;
}

/** The workflow opened afresh: the option its "Payments" menu arrives on. */
async function feeStatus(page, app, id) {
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    await new WorkflowPage(page, app.contextPath).gotoEditorial(id);
    await idle(page);
    const menu = menuOf(page);
    await menu.open();
    return chosen(menu);
}

/**
 * The workflow's "Payments" menu: `option`, "Save". A refused or failed save is recorded, not thrown:
 * the answer, "Saved" or not, the page's notices and windows, and what the menu reads after a reload.
 */
async function saveFee(page, app, id, option, name) {
    const out = {arrivedOn: await feeStatus(page, app, id)};
    const menu = menuOf(page);
    await menu.radio(option).check();
    const answered = page.waitForResponse((r) => /\/_submissions\/\d+\/payment(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await menu.saveButton().click();
    const r = await answered;
    out.answer = `${r.status()} ${r.request().headers()['x-http-method-override'] || r.request().method()} ${rel(r.url())}`;
    if (r.status() >= 400) out.body = flat(await r.text().catch(() => null), 1200);
    out.saved = await menu.savedStatus().waitFor({state: 'visible', timeout: 5000}).then(() => true).catch(() => false);
    const s = await screen(page);
    out.notices = s.notices;
    out.windows = await page.locator('[role="dialog"]:visible').evaluateAll((els) => els.map((d) => d.innerText.replace(/\s+/g, ' ').trim()).filter((t) => /error|OK$/i.test(t.slice(0, 200))).map((t) => t.slice(0, 300)));
    out.menuText = flat(await menu.content().innerText().catch(() => null), 200);
    record(`${name}-after-save`, s);
    await shot(page, `${name}-after-save`).catch(() => {});
    out.afterReload = await feeStatus(page, app, id);
    return out;
}

/** The side menu's "Payments" › tab "Payments": the list's rows as cells. */
async function paymentsList(page, app, name) {
    const {JournalPaymentsPage} = require('../../../pages/PaymentsPages.js');
    const payments = new JournalPaymentsPage(page, app.contextPath);
    await payments.gotoTab('Payments');
    await idle(page);
    record(`${name}-payments-list`, await screen(page));
    await shot(page, `${name}-payments-list`).catch(() => {});
    return payments.listRows().evaluateAll((rows) => rows.map((tr) => [...tr.querySelectorAll(':scope > td')].map((td) => td.textContent.replace(/\s+/g, ' ').trim()).join(' | ')));
}

/**
 * The submission's "Publication" › "Title & Abstract" › "Schedule For Publication" (or "Publish"), up to the
 * window that lists what publishing waits for. Nothing is published.
 */
async function publishWindow(page, app, id, name) {
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const frame = new WorkflowPage(page, app.contextPath, {labels: {publicationGroup: 'Publication'}});
    await frame.gotoEditorial(id);
    await idle(page);
    const entry = await frame.revealPublicationEntry('Title & Abstract');
    await entry.click();
    await idle(page);
    const button = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: /^(Schedule For Publication|Publish)$/}).first();
    await button.waitFor({state: 'visible', timeout: T});
    const out = {button: flat(await button.innerText())};
    await button.click();
    await idle(page);
    // main: "Review Publishing Details" first ("Version of Record", an issue, "Confirm")
    const details = page.locator('[data-cy="active-modal"]').filter({hasText: 'Review Publishing Details'}).last();
    // 3.5: "Select an issue to schedule for publication" first (an issue, "Save")
    const chooser = page.getByRole('dialog').filter({hasText: 'Select an issue to schedule for publication'}).last();
    const waits = page.getByText('Publication Fee not paid', {exact: false}).first();
    await details.or(chooser).or(waits).first().waitFor({state: 'visible', timeout: T}).catch(() => {});
    await sleep(1500);
    const pickIssue = async (root) => {
        const issue = root.locator('select[name="issueId"]').or(root.locator('select').last()).first();
        const first = await issue.locator('option').evaluateAll((os) => (os.find((o) => o.value && !o.disabled) || {}).value).catch(() => null);
        if (first) await issue.selectOption(first).catch(() => {});
        return flat(await issue.locator('option:checked').innerText().catch(() => null), 80);
    };
    if (await details.count()) {
        await details.locator('select[name="versionStage"]').selectOption('VoR').catch(() => {});
        await details.locator('select[name="versionIsMinor"]').selectOption('false').catch(() => {});
        if (await details.locator('select[name="issueId"]').count()) out.issue = await pickIssue(details);
        await details.getByRole('button', {name: 'Confirm', exact: true}).click();
    } else if (await chooser.count()) {
        out.issue = await pickIssue(chooser);
        await chooser.getByRole('button', {name: 'Save', exact: true}).click();
    }
    await idle(page);
    await waits.waitFor({state: 'visible', timeout: 10_000}).catch(() => {});
    out.feeNotPaid = flat(await waits.innerText().catch(() => null), 200);
    out.window = flat(await page.locator('[role="dialog"]:visible').last().innerText().catch(() => null), 500);
    record(`${name}-publish-window`, await screen(page));
    await shot(page, `${name}-publish-window`).catch(() => {});
    return out;
}

async function typeRich(page, id, text) {
    const {waitForEditorReady} = require('../../../support/richtext.js');
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text);
}

/**
 * "Make a Submission": the title, "Articles", "English", the boxes, "Begin Submission"; then the wizard, a
 * file and an abstract, "Continue" up to "Review", "Submit" and its confirmation. Returns the number.
 */
async function submitArticle(page, app, title) {
    const {SubmissionWizardPage} = require(path.join(app.suiteDir, 'pages', 'SubmissionWizardPage.js'));
    await page.goto(app.url(`/index.php/${app.contextPath}/en/submission`));
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await typeRich(page, 'startSubmission-title-control', title);
    const submitAs = await page.getByText('Submit As', {exact: true}).count();
    for (const r of ['Articles', 'English']) {
        const radio = page.getByRole('radio', {name: r, exact: true});
        if (await radio.count()) await radio.check();
    }
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const box = page.getByRole('checkbox', {name});
        if (await box.count()) await box.check();
    }
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000});
    const current = page.locator('.pkpSteps__step__label--current');
    await current.waitFor({timeout: T});
    await idle(page);
    const id = Number(new URL(page.url()).searchParams.get('id'));
    const wizard = new SubmissionWizardPage(page, app.contextPath);
    const steps = [];
    for (let i = 0; i < 10; i++) {
        const label = flat(await current.innerText(), 80);
        const step = label.replace(/^\d+\s*/, '');
        steps.push(step);
        if (/(^|\s)Review$/.test(step)) break;
        if (step === 'Upload Files') await wizard.uploadFile();
        if (step === 'Details') await typeRich(page, 'titleAbstract-abstract-control-en', 'An abstract.');
        await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click();
        await page.waitForFunction((l) => {
            const e = document.querySelector('.pkpSteps__step__label--current');
            return e && e.innerText.replace(/\s+/g, ' ').trim() !== l;
        }, label, {timeout: T});
        await idle(page);
    }
    await page.locator('.submissionWizard__loadingReview').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    await wizard.submitAndConfirm();
    return {id, submitAs, steps};
}

/** What is stored, read only: the fee records and the requests left in the queue. */
function stored(app) {
    return {
        completed: sql(app, 'SELECT c.assoc_id, u.username, c.amount, c.currency_code_alpha, c.payment_method_plugin_name FROM completed_payments c LEFT JOIN users u ON u.user_id = c.user_id ORDER BY c.completed_payment_id'),
        queued: sql(app, 'SELECT queued_payment_id, payment_data FROM queued_payments ORDER BY 1'),
    };
}

module.exports = {setUpPayments, setApc, participants, removeParticipant, assignParticipant, feeStatus, saveFee, paymentsList, publishWindow, submitArticle, stored};
