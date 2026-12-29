// Helpers of walk.js (issue report docs/issues/pkp-lib-9493-untranslated-email-blank-submit-fails.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses. The wizard's
// helpers find their controls by structure, not by words, because the journal's screens are in
// Italian (OPS: Catalan) once English is off.
const path = require('path');
const {idle, sql} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const EMAIL = {key: 'SUBMISSION_NEEDS_EDITOR', name: 'Submission Needs Editor'};
/** Who gets it: every user with a manager-level role of the dataset's context, in the order the app writes to them. */
const MANAGERS = ['admin', 'rvaca', 'dbarnes'];
/**
 * Per app, on PKP's default test dataset: a language in which that email has no text (OPS has no
 * Italian of its own), the author who submits, the section, its editors as its window names them.
 */
const CASES = {
    ojs: {lang: 'it', language: 'Italian', author: 'ccorino', section: 'Reviews', sectionId: '2', editors: ['Assign Daniel Barnes as Journal editor', 'Assign Minoti Inoue as Section editor']},
    omp: {lang: 'it', language: 'Italian', author: 'aclark', editors: null}, // a book submitted to no series has no editor
    ops: {lang: 'ca', language: 'Catalan', author: 'ccorino', section: 'Preprints', sectionId: '1', editors: ['Assign David Buskins as Moderator', 'Assign Stephanie Berardo as Moderator']},
};
const mailbox = (username) => (username === 'admin' ? 'pkpadmin@mailinator.com' : `${username}@mailinator.com`);

/** Settings › Journal › "Sections" › the section › "Edit": untick its editors, "Save" (OJS, OPS). */
async function unassignSectionEditors(page, app) {
    const {SectionsTab} = require('../../../pages/SectionsPages.js');
    const c = CASES[app.name];
    const tab = new SectionsTab(page, app.contextPath, {tab: 'Sections', addLabel: 'Create Section', locale: 'en'});
    await tab.goto();
    const win = await tab.openEdit(c.section);
    const ticked = [];
    for (const label of c.editors) {
        if (await win.checkbox(label).isChecked()) ticked.push(label);
        await win.checkbox(label).uncheck();
    }
    const r = await win.saveAndClose();
    await idle(page).catch(() => {});
    return {ticked, save: r.status(), left: sql(app, 'select assoc_id, user_id from subeditor_submission_group order by 1, 2').split('\n')};
}

/** Administration › "Site Settings" › "Languages" › "Install Locale": tick the language, "Save". */
async function installLanguage(page, code) {
    const {SiteLanguagesList} = require('../../../pages/LanguagesPages.js');
    const list = new SiteLanguagesList(page);
    const r = await list.install([code]);
    await list.reload();
    return {status: r && r.status(), rows: await list.codes()};
}

/** Settings › Website › "Setup" › "Languages": `lang` made primary, then "UI" left to `ui` alone (English last to go). */
async function setLanguages(page, app, lang, ui) {
    const {JournalLanguagesTab} = require('../../../pages/LanguagesPages.js');
    const tab = new JournalLanguagesTab(page, app.contextPath, {locale: 'en'});
    await tab.goto();
    const out = {};
    if (!(await tab.website.cell(lang, 'contextPrimary').isChecked())) {
        const primary = await tab.pressWebsite(lang, 'contextPrimary');
        out.primary = {status: primary.response.status(), alerts: primary.alerts};
        await idle(page);
    }
    for (const code of ['fr_CA', 'en']) {
        if (ui.includes(code) || code === lang) continue;
        const r = await tab.pressWebsite(code, 'uiLocale');
        out[`"UI" off ${code}`] = {status: r.response.status(), alerts: r.alerts};
        await idle(page);
    }
    const table = {ojs: 'journal_settings', omp: 'press_settings', ops: 'server_settings'}[app.name];
    out.stored = sql(app, `select setting_value from ${table} where setting_name = 'supportedLocales'`);
    return out;
}

/** Settings › Workflow › "Emails" › "Manage Emails" › the email › its "Edit Template": the language's boxes read, then `write` typed and saved. */
async function editTemplate(page, app, {write} = {}) {
    const {lang, language} = CASES[app.name];
    const {WorkflowEmailsSettingsPage} = require('../../../pages/EmailsPages.js');
    const settings = new WorkflowEmailsSettingsPage(page, app.contextPath);
    await settings.goto();
    const manage = await settings.openManageEmails();
    const {kind, window: win} = await manage.openEmail(EMAIL.name);
    if (kind === 'several') {
        await manage.pastSideModalCloseWindow();
        await win.locator('.listPanel__item').filter({hasText: 'Default'}).first().getByRole('button', {name: 'Edit', exact: true}).click();
    }
    await manage.templateWindow().locator('input[name^="subject"]').first().waitFor({timeout: T});
    await idle(page);
    const button = manage.templateWindow().locator('.pkpFormLocales button').filter({hasText: language}).first();
    if (await button.count()) await button.click();
    await manage.subjectBox(lang).waitFor({timeout: T});
    const out = {name: await manage.nameBox(lang).inputValue(), subject: await manage.subjectBox(lang).inputValue(), body: flat(await manage.bodyHtml(lang))};
    if (write) {
        if (!out.name) await manage.nameBox(lang).fill(write.subject);
        await manage.subjectBox(lang).fill(write.subject);
        await manage.typeBody(write.body, {locale: lang});
        await manage.saveTemplate();
        out.saved = true;
    }
    return out;
}

const footer = (page) => page.locator('.submissionWizard__footer');
const forward = (page) => footer(page).getByRole('button').last(); // "Continue", "Submit" on the last step
const current = (page) => page.locator('.pkpSteps__step__label--current');
const stepName = async (page) => flat(await current(page).innerText().catch(() => ''), 80);

async function typeRich(page, id, text) {
    await page.locator(`[id="${id}_ifr"]`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click();
    await page.keyboard.type(text);
}

/** "Make a Submission" in whatever language the page is: English as the submission's language, the title, the section, every box, the form's button. */
async function beginSubmission(page, app, {title, locale}) {
    const c = CASES[app.name];
    await page.goto(app.url(`/index.php/${app.contextPath}${locale ? `/${locale}` : ''}/submission`));
    await page.locator('[id="startSubmission-title-control_ifr"]').waitFor({timeout: T});
    await idle(page);
    const heading = flat(await page.locator('h1').last().innerText().catch(() => null), 100);
    const language = page.locator('input[type="radio"][name="locale"][value="en"]');
    if (await language.count()) await language.check();
    await typeRich(page, 'startSubmission-title-control', title);
    if (c.sectionId) {
        const section = page.locator(`input[type="radio"][name="sectionId"][value="${c.sectionId}"]`);
        if (await section.count()) await section.check();
    }
    const type = page.locator('input[type="radio"][name="workType"]');
    if ((await type.count()) && !(await page.locator('input[type="radio"][name="workType"]:checked').count())) await type.last().check();
    for (const b of await page.locator('main form input[type="checkbox"]:visible, .app__page form input[type="checkbox"]:visible').all()) if (!(await b.isChecked())) await b.check();
    await page.locator('.pkpFormPage__footer button, .pkpFormPage__buttons button').last().click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000});
    await current(page).waitFor({timeout: T});
    await idle(page);
    return {id: Number(new URL(page.url()).searchParams.get('id')), heading};
}

/** The step with the files: the manuscript with the first file kind offered (OPS: a galley "PDF" through its three windows). */
async function addFile(page, app) {
    if (app.name !== 'ops') {
        await page.locator('.submissionFilesListPanel input[type="file"]').setInputFiles({name: 'lt29j.txt', mimeType: 'text/plain', buffer: Buffer.from('lt29j manuscript')});
        const kind = page.locator('.listPanel--submissionFiles__setGenre button').first();
        await kind.waitFor({timeout: T});
        const saved = page.waitForResponse((r) => r.url().includes('/files/') && r.ok(), {timeout: T});
        await kind.click();
        await saved;
        await idle(page);
        return;
    }
    const label = page.getByRole('dialog').filter({has: page.locator('#preprintGalleyForm')});
    for (let i = 0; i < 3; i++) {
        await page.locator('a[id*="addGalley"]:visible, a.pkp_linkaction_addGalley:visible').first().click();
        if (await label.first().waitFor({timeout: 6000}).then(() => true, () => false)) break;
    }
    await label.locator('input[name="label"]').fill('PDF');
    await label.locator('#preprintGalleyForm button[type="submit"], #preprintGalleyForm .submitFormButton').first().click();
    const upload = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')});
    const kind = upload.locator('select[name="genreId"]').first();
    await kind.waitFor({timeout: T});
    await kind.selectOption({index: 1});
    const {FIXTURE_PDF} = require(path.join(app.suiteDir, 'pages', 'SubmissionWizardPages.js'));
    await upload.locator('input[type="file"]').setInputFiles(FIXTURE_PDF);
    const next = upload.locator('[id="continueButton"], button[id*="continueButton"]').first();
    for (let i = 0; i < 3; i++) {
        for (let k = 0; k < 40 && !(await next.isEnabled().catch(() => false)); k++) await sleep(500);
        await sleep(1500);
        await next.click();
        await sleep(2500);
        await idle(page).catch(() => {});
        if (!(await upload.count())) break;
    }
    await upload.waitFor({state: 'detached', timeout: T});
    await idle(page);
}

/** Every step up to the last: the file, an abstract, a comment for the editors, OPS's relation status. */
async function toReview(page, app, {comment}) {
    const steps = [];
    const done = {};
    const once = async (k, there, act) => { if (!done[k] && (await there.count()) && (await there.first().isVisible())) { done[k] = true; await act(); } };
    const total = await page.locator('.pkpSteps__step__label').count();
    for (let i = 0; i < 12; i++) {
        const name = await stepName(page);
        steps.push(name);
        if (await page.locator('.submissionWizard__reviewPanel:visible').count()) break;
        await once('file', app.name === 'ops' ? page.locator('a[id*="addGalley"]:visible') : page.locator('.submissionFilesListPanel:visible'), () => addFile(page, app));
        await once('abstract', page.locator('[id="titleAbstract-abstract-control-en_ifr"]'), () => typeRich(page, 'titleAbstract-abstract-control-en', 'How dry regions use water.'));
        await once('comment', page.locator('[id="commentsForTheEditors-commentsForTheEditors-control_ifr"]'), () => typeRich(page, 'commentsForTheEditors-commentsForTheEditors-control', comment));
        await once('relation', page.locator('input[type="radio"][name="relationStatus"][value="1"]'), () => page.locator('input[type="radio"][name="relationStatus"][value="1"]').check());
        await sleep(400);
        for (let k = 0; k < 3; k++) {
            await forward(page).click();
            for (let j = 0; j < 16 && (await stepName(page)) === name; j++) await sleep(500);
            if ((await stepName(page)) !== name) break;
        }
        await idle(page);
        await sleep(600);
    }
    await page.locator('.submissionWizard__loadingReview').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    return {total, steps, done, problems: flat(await page.locator('.submissionWizard__review_errors').innerText({timeout: 1500}).catch(() => null))};
}

/** The footer's "Submit", then "Submit" in its question: the request's answer and what the page shows 6 s later. */
async function submit(page, snap) {
    for (const b of await page.locator('.submissionWizard__stepForm input[type="checkbox"]:visible').all()) await b.check();
    const pressed = flat(await forward(page).innerText());
    if (!(await forward(page).isEnabled())) return {pressed, disabled: true};
    await forward(page).click();
    const dialog = page.getByRole('dialog').last();
    await dialog.waitFor({timeout: T});
    await sleep(600);
    const question = flat(await dialog.innerText());
    const answered = page.waitForResponse((r) => /\/submissions\/\d+\/submit(\?|$)/.test(r.url()), {timeout: 60_000});
    await dialog.getByRole('button', {name: pressed, exact: true}).last().click();
    const r = await answered;
    const status = r.status();
    const answer = status >= 400 ? flat(await r.text().catch(() => null), 500) : null;
    await sleep(6000);
    await idle(page).catch(() => {});
    if (snap) await snap('6-after-submit');
    const out = {pressed, question, status, answer, ...(await readPage(page))};
    const ok = page.getByRole('dialog').last().getByRole('button').last();
    if (out.dialog && (await ok.count())) await ok.click().catch(() => {});
    return out;
}

/** What the page says: its headings, its last window, its notices, the wizard's banner and buttons. */
async function readPage(page) {
    return {
        url: page.url().replace(/^https?:\/\/[^/]+/, ''),
        headings: (await page.locator('h1:visible, h2:visible').allInnerTexts()).map((t) => flat(t, 120)),
        dialog: flat(await page.getByRole('dialog').last().innerText({timeout: 1500}).catch(() => null), 500),
        notices: (await page.locator('.pkpNotification:visible').allInnerTexts()).map((t) => flat(t, 300)),
        banner: flat(await page.locator('.submissionWizard__review_errors').innerText({timeout: 1000}).catch(() => null), 300),
        footer: (await footer(page).getByRole('button').allInnerTexts().catch(() => [])).map((t) => flat(t, 60)),
    };
}

/** The mails `usernames` got since `since`; `title` marks those that name this submission, `blank` those with no text at all. */
async function mails(app, usernames, since, title) {
    const out = {};
    for (const u of usernames) {
        const found = (await app.mail._search({to: mailbox(u), since})).messages || [];
        out[u] = [];
        for (const m of found) {
            const full = await app.mail.fullMessage(m.ID);
            const text = flat(full.Text, 700) || '';
            const named = `${full.HTML || ''}${full.Subject}${text}`.includes(title);
            const blank = !text && !flat(String(full.HTML || '').replace(/<[^>]+>/g, ' '));
            if (named || blank) out[u].push({subject: full.Subject, from: full.From && full.From.Address, blank, text: text.slice(0, 300), created: m.Created});
        }
    }
    return out;
}

/** What the database holds of the submission: its state, the log of its emails, its discussions with a message. */
function stored(app, id) {
    const one = (q) => { try { return sql(app, q); } catch (e) { return `(${flat(e.message, 120)})`; } };
    return {
        submission: one(`select submission_progress, date_submitted is not null as submitted from submissions where submission_id = ${id}`),
        emailLog: one(`select event_type, subject from email_log where assoc_id = ${id} order by log_id`),
        discussions: app.line === 'stable-3_5_0' ? one(`select q.query_id, n.title from queries q left join notes n on n.assoc_type = 1048586 and n.assoc_id = q.query_id where q.assoc_type = 1048585 and q.assoc_id = ${id}`) : one(`select edit_task_id, title from edit_tasks where assoc_type = 1048585 and assoc_id = ${id}`),
        eventLog: one(`select message from event_log where assoc_type = 1048585 and assoc_id = ${id} order by log_id`).split('\n').slice(-6),
        assigned: one(`select u.username from stage_assignments s join users u using (user_id) where s.submission_id = ${id} order by 1`).split('\n'),
        defaultText: one(`select locale, length(subject), length(body) from email_templates_default_data where email_key = '${EMAIL.key}' order by 1`).split('\n'),
    };
}

const submittedAt = (app, id) => sql(app, `select date_submitted from submissions where submission_id = ${id}`);
const storedComments = (app, id) => sql(app, `select setting_value from submission_settings where setting_name = 'commentsForTheEditors' and submission_id = ${id}`);

/** The "Editor Assigned" texts per language, and the stages of the roles that the submission's editors hold. */
const editorAssigned = (app, id) => ({
    texts: sql(app, `select locale, length(subject), length(body) from email_templates_default_data where email_key = 'EDITOR_ASSIGN' order by 1`).split('\n'),
    stages: sql(app, `select u.username, string_agg(distinct g.stage_id::text, ',') from stage_assignments s join users u using (user_id) left join user_group_stage g on g.user_group_id = s.user_group_id where s.submission_id = ${id} group by 1 order by 1`).split('\n'),
});

/** A dashboard's lists: the side menu's entries, then for each its heading and the row that holds `title`. */
async function lists(page, app, dashboard, title) {
    await page.goto(app.url(`/index.php/${app.contextPath}/dashboard/${dashboard}`));
    await idle(page).catch(() => {});
    await sleep(2500);
    const links = await page.locator(`a[href*="currentViewId="]`).evaluateAll((as) => [...new Set(as.map((a) => a.href))]);
    const out = {address: page.url().replace(/^https?:\/\/[^/]+/, ''), menu: flat(await page.locator('nav').allInnerTexts().then((t) => t.join(' | ')), 900), lists: []};
    for (const href of links.length ? links : [page.url()]) {
        await page.goto(href);
        await idle(page).catch(() => {});
        await sleep(1500);
        const row = page.locator('table tbody tr').filter({hasText: title});
        const n = await row.count();
        out.lists.push({view: new URL(href).searchParams.get('currentViewId'), heading: flat(await page.locator('h1').last().innerText().catch(() => null), 80), rows: await page.locator('table tbody tr').count(), row: n ? flat(await row.first().innerText(), 250) : null, position: n ? await row.first().evaluate((tr) => [...tr.parentNode.children].indexOf(tr) + 1) : null});
    }
    const there = out.lists.find((l) => l.row);
    if (there && links.length) {
        await page.goto(links.find((h) => h.includes(`currentViewId=${there.view}`)));
        await idle(page).catch(() => {});
        await sleep(1500);
    }
    return out;
}

module.exports = {editorAssigned, submittedAt, storedComments, lists, T, MANAGERS, CASES, flat, sleep, unassignSectionEditors, installLanguage, setLanguages, editTemplate, beginSubmission, toReview, submit, readPage, mails, stored};
