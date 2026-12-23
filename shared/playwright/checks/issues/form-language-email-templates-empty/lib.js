// Helpers of walk.js here (docs/issues/pkp-lib-10498-form-language-email-templates-empty.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses.
const {idle, screen, record, shot} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n));

/** Per app, on PKP's default test dataset: the email, a submission to decline, a reader. */
const CASES = {
    ojs: {email: 'Submission Confirmation', submission: 4, reader: 'ccorino'},
    omp: {email: 'Submission Confirmation', submission: 3, reader: 'aclark'},
    ops: {email: 'Submission Acknowledgement (Pending Moderation)', submission: 1, reader: 'ccorino'},
};

const snap = async (page, name) => {
    record(name, await screen(page));
    await shot(page, name).catch(() => {});
};

/** Settings › Website › "Setup" › "Languages": press one box of the French row. */
async function pressFrench(page, app, column) {
    const {JournalLanguagesTab} = require('../../../pages/LanguagesPages.js');
    const tab = new JournalLanguagesTab(page, app.contextPath, {locale: 'en'});
    await tab.goto();
    const {response, alerts} = await tab.pressWebsite('fr_CA', column);
    await idle(page);
    const boxes = {};
    for (const c of ['uiLocale', 'formLocale']) boxes[c] = await tab.website.cell('fr_CA', c).isChecked().catch(() => null);
    return {status: response && response.status(), alerts, frenchRow: boxes};
}

/** Settings › Workflow › "Emails" › "Add and edit templates" › the email › its default template's "Edit Template". */
async function openTemplate(page, app) {
    const {WorkflowEmailsSettingsPage} = require('../../../pages/EmailsPages.js');
    const settings = new WorkflowEmailsSettingsPage(page, app.contextPath);
    await settings.goto();
    const manage = await settings.openManageEmails();
    const answers = [];
    const on = async (r) => {
        if (r.request().method() === 'GET' && /\/api\/v1\/(mailables|emailTemplates)\/[^/?]+/.test(r.url())) answers.push(await r.json().catch(() => null));
    };
    page.on('response', on);
    const {kind, window: win} = await manage.openEmail(CASES[app.name].email);
    if (kind === 'several') {
        await manage.pastSideModalCloseWindow();
        await win.locator('.listPanel__item').filter({hasText: 'Default'}).first().getByRole('button', {name: 'Edit', exact: true}).click();
        await manage.templateWindow().locator('input[name^="subject"]').first().waitFor({timeout: T});
        await manage.bodyHtml('en');
    }
    await idle(page);
    page.off('response', on);
    // Per language, the texts of the default template that the page's own request brought
    const a = answers.filter(Boolean).pop() || {};
    const template = a.emailTemplates ? a.emailTemplates[0] : a;
    const loaded = {};
    for (const field of ['name', 'subject', 'body']) {
        for (const [locale, v] of Object.entries(template[field] || {})) (loaded[locale] = loaded[locale] || {})[field] = flat(v, 60);
    }
    return {manage, loaded};
}

/** The open "Edit Template": the language buttons, and with "French" pressed its three boxes. */
async function readFrench(manage) {
    const win = manage.templateWindow();
    const languages = (await win.locator('.pkpFormLocales button').allInnerTexts()).map((t) => flat(t));
    const out = {languages, english: {name: await manage.nameBox('en').inputValue(), subject: await manage.subjectBox('en').inputValue()}};
    out.count = flat(await manage.languageCount('subject').innerText({timeout: 3000}).catch(() => null));
    if (!(await manage.languageButton('French').count())) return {...out, french: 'no French button'};
    await manage.languageButton('French').click();
    await manage.subjectBox('fr_CA').waitFor({timeout: T});
    out.french = {
        name: await manage.nameBox('fr_CA').inputValue(),
        subject: await manage.subjectBox('fr_CA').inputValue(),
        body: flat(await manage.bodyHtml('fr_CA')),
    };
    return out;
}

/** The letter on screen: the subject box and the message, given 8 s to fill. */
async function readLetter(page) {
    const root = page.locator('.pkpStep:not([hidden]) .composer');
    const subject = root.locator('input[name="subject"]');
    for (let i = 0; i < 16 && !(await subject.inputValue()); i++) await page.waitForTimeout(500);
    await page.waitForTimeout(500);
    return {
        subject: await subject.inputValue(),
        message: flat(await root.frameLocator('iframe').first().locator('body').innerText()),
    };
}

/** The workflow's "Decline Submission": the page with the email to the author. */
async function openDecline(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${CASES[app.name].submission}`));
    const button = page.getByRole('button', {name: 'Decline Submission', exact: true}).first();
    await button.waitFor({timeout: T});
    await idle(page);
    await button.click();
    await page.locator('.pkpStep:not([hidden]) .composer').waitFor({timeout: T});
    await idle(page);
}

/** "Switch to:" › "French" › "Switch to French". */
async function switchToFrench(page) {
    const root = page.locator('.pkpStep:not([hidden]) .composer');
    const links = root.locator('.composer__locales button');
    const offered = (await links.allInnerTexts()).map((t) => flat(t));
    await links.filter({hasText: 'French'}).first().click();
    const dialog = page.getByRole('dialog', {name: 'Switch to French', exact: true});
    await dialog.waitFor({timeout: T});
    const asked = flat(await dialog.innerText());
    await dialog.getByRole('button', {name: 'Switch to French', exact: true}).click();
    await dialog.waitFor({state: 'hidden', timeout: T});
    await page.waitForTimeout(1500);
    await idle(page);
    return {offered, asked};
}

/** "Record Decision": the server's answer and what the page then shows. */
async function recordDecision(page) {
    const answered = page.waitForResponse((r) => /\/decisions/.test(r.url()) && r.request().method() === 'POST', {timeout: 15_000}).catch(() => null);
    await page.getByRole('button', {name: 'Record Decision', exact: true}).click();
    const r = await answered;
    await page.waitForTimeout(1500);
    return {
        status: r ? r.status() : 'no request',
        answer: r && r.status() >= 400 ? flat(await r.text()) : null,
        errors: (await page.locator('.pkpFieldError:visible, .decision__error:visible').allInnerTexts()).map((t) => flat(t)),
        dialog: flat(await page.getByRole('dialog').last().innerText({timeout: 2000}).catch(() => null)),
    };
}

/** A visitor on the page "Reset Password" in French asks for the email; the email as it arrives. */
async function frenchPasswordEmail(page, app) {
    const to = `${CASES[app.name].reader}@mailinator.com`;
    const since = new Date();
    await page.goto(app.url(`/index.php/${app.contextPath}/fr_CA/login/lostPassword`));
    const heading = flat(await page.locator('h1').last().innerText({timeout: 5000}).catch(() => null));
    await page.locator('input[name="email"]').first().fill(to);
    await page.locator('form#lostPasswordForm button[type="submit"], form.lost_password button').first().click();
    const m = await app.fleetMail.find({to, since, timeoutMs: T});
    const full = await app.mail.fullMessage(m.ID);
    return {page: heading, subject: full.Subject, text: flat(full.Text, 200)};
}

module.exports = {T, flat, CASES, snap, pressFrench, openTemplate, readFrench, readLetter, openDecline, switchToFrench, recordDecision, frenchPasswordEmail};
