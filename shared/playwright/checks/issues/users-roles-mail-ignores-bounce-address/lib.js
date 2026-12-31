// Helpers of walk.js beside this file (issue report on pkp/pkp-lib#13753). Requiring this file runs nothing.
// Some are copied from other issue walks (setConfigValue, the workflow's "Notify" window) so the
// folder stays self-contained.
const fs = require('fs');
const path = require('path');
const {idle} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../..');
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per-app words and submissions of the default dataset. */
const WORDS = {
    ojs: {context: 'Journal of Public Knowledge', editors: 'Section editor', control: {id: 4, template: 'Discussion (Submission)'}, rec: {id: 2}},
    omp: {context: 'Public Knowledge Press', editors: 'Series editor', control: {id: 9, stage: 'Submission', template: 'Discussion (Submission)'}, rec: {id: 6}},
    ops: {context: 'Public Knowledge Preprint Server', editors: 'Moderator', control: {id: 1, template: 'Discussion (Production)'}},
};

/** The driven line's own page object where it has one, else main's. */
function pageObject(app, file) {
    const own = path.join(REPO, 'lines', app.line || 'main', 'shared/playwright/pages', file);
    return require(fs.existsSync(own) ? own : path.join(REPO, 'shared/playwright/pages', file));
}

/** What an administrator does in config.inc.php: `key = value` in `[section]`; value null takes the key out. */
function setConfigValue(app, section, key, value) {
    const file = path.resolve(REPO, app.configFile);
    const original = fs.readFileSync(file, 'utf8');
    const sec = new RegExp(`^\\[${section}\\]\\s*$`, 'm').exec(original);
    if (!sec) throw new Error(`no [${section}] section in ${app.configFile}`);
    const start = sec.index + sec[0].length;
    const next = original.slice(start).search(/^\[/m);
    const end = next < 0 ? original.length : start + next;
    let body = original.slice(start, end).replace(new RegExp(`^${key}\\s*=.*\\n`, 'm'), '');
    if (value !== null) body = `\n${key} = ${value}${body}`;
    fs.writeFileSync(file, original.slice(0, start) + body + original.slice(end));
}

/** `admin`: Administration › "Site Settings" › "Site Setup" › "Bulk Emails": tick the context, "Save". */
async function allowBulkEmail(page, app) {
    const {SiteBulkEmailsTab} = require('../../../pages/NotifyUsersPages.js');
    const tab = new SiteBulkEmailsTab(page);
    await tab.goto();
    await tab.box(WORDS[app.name].context).check();
    const r = await tab.save();
    return {status: r.status()};
}

/** Settings › Workflow › "Emails" › "Advanced": the "Bounce Address" field; `address` null only reads it. */
async function bounceAddress(page, app, address) {
    const {WorkflowEmailsSettingsPage} = pageObject(app, 'EmailsPages.js');
    const tab = new WorkflowEmailsSettingsPage(page, app.contextPath);
    await tab.goto();
    const box = tab.panel.locator('input[name="envelopeSender"]');
    const out = {boxes: await box.count(), field: flat(await tab.field('envelopeSender').innerText().catch(() => null))};
    if (address && out.boxes) {
        await box.fill(address);
        out.status = await tab.pressSave();
        await tab.reload();
    }
    out.value = out.boxes ? await box.inputValue() : null;
    return out;
}

/** Settings › Users & Roles › "Notify": the editors' role, subject and text, "Save", "Send Email". */
async function bulkNotify(page, app, {subject, body}) {
    const {NotifyTab} = require('../../../pages/NotifyUsersPages.js');
    const tab = new NotifyTab(page, app.contextPath);
    await tab.goto();
    await idle(page);
    await tab.fill({roles: [WORDS[app.name].editors], subject, body});
    const win = await tab.pressSubmit();
    const message = flat(await win.dialog.innerText());
    const r = await win.sendAndWait();
    return {message, status: r.status(), queued: flat(await tab.queuedLine.innerText({timeout: 5000}).catch(() => null))};
}

/** Settings › Users & Roles › "Users": a person's row menu › "Email", subject and text, "Send Email". */
async function emailUser(page, app, {address, subject, body}) {
    const {UsersListPage, EmailUserWindow} = pageObject(app, 'UsersManagementPages.js');
    const list = new UsersListPage(page, app.contextPath);
    await list.goto();
    await list.search(address);
    await idle(page);
    await list.chooseAction(list.row(address), 'Email');
    const win = new EmailUserWindow(page);
    await win.compose({subject, body});
    const r = await win.sendAndWait();
    return {status: r.status(), answer: flat(await r.text().catch(() => null), 200)};
}

/** Open a submission's workflow on its current stage; `stage` then presses that stage in the left menu. */
async function openWorkflow(page, app, id, stage) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await idle(page);
    const dialog = page.locator('[role="dialog"]:visible').first();
    await dialog.waitFor({timeout: 30000});
    if (stage) {
        await dialog.getByRole('navigation').getByRole('link', {name: stage, exact: true}).first().click();
        await dialog.getByRole('heading', {name: new RegExp(`Workflow: ${stage}`, 'i')}).first().waitFor({timeout: 30000});
        await idle(page);
    }
    return dialog;
}

/** The control: a submission's "Participants" › the person's "Notify", a predefined message, `text`, "Notify". */
async function notifyParticipant(page, app, {person, text}) {
    const w = WORDS[app.name].control;
    await openWorkflow(page, app, w.id, w.stage);
    const button = page.getByRole('button', {name: `${person} More Actions`, exact: true}).first();
    await button.waitFor({timeout: 30000});
    await button.click();
    await page.getByRole('menuitem', {name: 'Notify', exact: true}).click();
    const win = page.getByRole('dialog').filter({has: page.locator('form select[name="template"]')}).last();
    await win.getByRole('button', {name: 'Notify', exact: true}).waitFor({timeout: 30000});
    await idle(page);
    const id = await win.locator('textarea[name="message"]').getAttribute('id');
    const ready = () => page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: 30000});
    await ready();
    const fetched = page.waitForResponse((r) => /fetch-?template-?body/i.test(r.url()), {timeout: 15000});
    await win.locator('select[name="template"]').selectOption({label: w.template});
    await fetched;
    await page.waitForFunction((i) => window.tinymce.get(i).getContent({format: 'text'}).trim() !== '', id, {timeout: 15000}).catch(() => {});
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text);
    const sent = page.waitForResponse((r) => /send-?notification/i.test(r.url()), {timeout: 30000});
    await win.locator('form').getByRole('button', {name: 'Notify', exact: true}).last().click();
    return {status: (await sent).status()};
}

/** `minoue`, "Only allowed to recommend": "Change decision", "Recommend Accept", then "Record Decision" with the email as offered. */
async function recommend(page, app, subject) {
    const {DecisionWizardPage} = require(path.join(app.suiteDir, 'pages', 'DecisionWizardPages.js'));
    const dialog = await openWorkflow(page, app, WORDS[app.name].rec.id);
    await dialog.getByText('Change decision', {exact: true}).click();
    await dialog.getByRole('button', {name: 'Recommend Accept', exact: true}).click();
    const wizard = new DecisionWizardPage(page);
    await wizard.heading().waitFor({timeout: 30000});
    await wizard.awaitComposerLoaded();
    await idle(page);
    const out = {heading: flat(await wizard.heading().innerText().catch(() => null))};
    await page.locator('.pkpStep:not([hidden]) .composer input[id*="subject"]').first().fill(subject);
    const posted = page.waitForResponse((r) => r.url().includes('/decisions') && r.request().method() === 'POST', {timeout: 60000});
    await wizard.recordButton.click();
    const r = await posted;
    return {...out, status: r.status()};
}

/**
 * The messages with this subject (and `contains` in the text) Mailpit received since `since`: address, Return-Path, From, Sender, text.
 * The dataset runs its jobs on page requests, so the page is loaded again between reads until `want`
 * messages are there or the time is up.
 */
async function mails(app, page, {subject, contains, since, want = 1, timeoutMs = 90000}) {
    const read = async () => (await app.mail._search({to: 'mailinator.com', subject, contains, since})).messages || [];
    const end = Date.now() + timeoutMs;
    let found = await read();
    while (found.length < want && Date.now() < end) {
        await page.goto(app.url(`/index.php/${app.contextPath}/en`)).catch(() => {});
        await idle(page).catch(() => {});
        await page.waitForTimeout(1000);
        found = await read();
    }
    const out = [];
    for (const m of found) {
        const full = await app.mail.fullMessage(m.ID);
        const headers = await app.mail._get(`/api/v1/message/${m.ID}/headers`);
        out.push({
            to: (full.To || []).map((t) => t.Address).join(', '),
            returnPath: (headers['Return-Path'] || []).join(' ') || full.ReturnPath,
            from: full.From && `${full.From.Name} <${full.From.Address}>`,
            sender: (headers.Sender || []).join(' ') || null,
            subject: full.Subject,
            text: flat(full.Text, 300),
        });
    }
    return out.sort((a, b) => a.to.localeCompare(b.to));
}

module.exports = {flat, WORDS, setConfigValue, allowBulkEmail, bounceAddress, bulkNotify, emailUser, notifyParticipant, recommend, mails};
