// Helpers of walk.js here (issue report docs/issues/pkp-lib-11419-edit-discussion-upload-refused.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses, on PKP's default test
// dataset: on stable-3_5_0 the stage's "Discussions" list through that version's page objects
// (lines/stable-3_5_0/shared/playwright/pages/), on main the "Tasks & Discussions" panel through main's.
const path = require('path');
const {idle, screen, record} = require('../../../probe');

const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/**
 * Per app: the submission, the stage's menu key and the two versions' headings; `subject` is the
 * discussion somebody else (`writer`) wrote. The dataset holds it on OJS and OMP ("Editor
 * Recommendation", by minoue); on OPS the walk adds it on screen as dbuskins.
 */
const WORDS = {
    ojs: {id: 2, key: 'workflow_3_2', heading: 'Review Discussions', panel: 'Review Tasks & Discussions', subject: 'Editor Recommendation', writer: 'minoue'},
    omp: {id: 6, key: 'workflow_2_7', heading: 'Review Discussions', panel: 'Review Tasks & Discussions', subject: 'Editor Recommendation', writer: 'minoue'},
    ops: {id: 1, key: 'workflow_5', heading: 'Discussions', panel: 'Production Tasks & Discussions', subject: 'lr1228f discussion', writer: 'dbuskins', add: true, tick: 'Stephanie Berardo', tickUsername: 'sberardo'},
};

/** Switch the app's row to a discussion dbuskins adds on screen; returns the row. */
function useOwn(name) {
    if (!WORDS[name].add) Object.assign(WORDS[name], {subject: 'lr1228f discussion', writer: 'dbuskins', add: true, tick: 'Daniel Barnes', tickUsername: 'dbarnes'});
    return WORDS[name];
}

const FILE = 'replacement.pdf';
const fixture = (app, f = FILE) => path.resolve(__dirname, `../../../../../apps/${app.name}/playwright/fixtures/files/${f}`);
const REFUSED = 'You do not have access to this discussion message.';

const pages35 = () => require('../../../../../lines/stable-3_5_0/shared/playwright/pages/TasksDiscussionsPages.js');

// ------------------------------------------------------------------------------- stable-3_5_0

/** The stage's list of discussions, as the person signed in sees it. */
async function list35(page, app) {
    const w = WORDS[app.name];
    const list = new (pages35().DiscussionList)(page, app.contextPath, {heading: w.heading});
    await list.gotoEditorial(w.id, w.key);
    return list;
}

/** "Add discussion" with one participant ticked beside the writer. */
async function add35(page, app) {
    const w = WORDS[app.name];
    const list = await list35(page, app);
    await list.addDiscussion({subject: w.subject, message: 'Please look at the attached figures.', tick: [w.tick]});
    return flat(await list.row(w.subject).innerText());
}

/** Open the discussion, "Edit" beside "Participants": `{form, offers, messages}`. */
async function edit35(page, app) {
    const w = WORDS[app.name];
    const list = await list35(page, app);
    const row = flat(await list.row(w.subject).innerText());
    const win = await list.openDiscussion(w.subject);
    const form = await win.edit();
    const offers = (await form.files.root().locator('.header a:visible').allInnerTexts()).map((t) => flat(t));
    return {row, win, form, offers};
}

/**
 * "Upload File" in a form's "Attached Files": what the window that opens reads. When it holds the
 * wizard, the file goes through its three steps, "Complete".
 */
async function upload35(page, app, files, label) {
    const answered = page.waitForResponse((r) => /start-wizard/.test(r.url()), {timeout: 30_000});
    await files.offer('Upload File').click();
    const answer = await answered;
    const body = await answer.json().catch(() => null);
    const wizard = page.locator('[role="dialog"] div[id^="fileUploadWizard"]');
    const refused = page.getByText(REFUSED, {exact: true});
    await wizard.or(refused).first().waitFor({timeout: 30_000});
    await idle(page);
    record(`${label}-upload-window`, await screen(page));
    const out = {
        status: answer.status(),
        answerStatus: body && body.status,
        answerText: body && !body.status ? body.content : undefined,
        window: flat(await page.locator('[role="dialog"]:visible').last().innerText().catch(() => null), 300),
        wizard: (await wizard.count()) > 0,
    };
    if (!out.wizard) return out;
    // Found by CSS: with this many windows open one over another, role reads miss the one on top.
    const win = page.locator('[role="dialog"]').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last();
    const press = async (label) => {
        const button = win.locator('button:visible').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).last();
        await page.waitForFunction((el) => !el.disabled, await button.elementHandle(), {timeout: 30_000});
        await button.click();
        await idle(page);
    };
    const component = win.locator('select[name="genreId"]');
    await component.waitFor({timeout: 30_000});
    await component.selectOption({index: 1});
    await win.locator('input[type="file"]').setInputFiles(fixture(app));
    await win.getByText('replacement.pdf').first().waitFor({timeout: 30_000});
    await press('Continue');
    await win.locator('input[name^="name"]').first().waitFor({timeout: 30_000});
    record(`${label}-upload-step2`, await screen(page));
    await press('Continue');
    await press('Complete');
    await files.row(FILE).first().waitFor({timeout: 30_000});
    out.attached = (await files.rows().allInnerTexts()).map((t) => flat(t, 120));
    return out;
}

/** The discussion opened afresh: each message with its files. */
async function read35(page, app, label) {
    const list = await list35(page, app);
    const win = await list.openDiscussion(WORDS[app.name].subject);
    record(`${label}-discussion`, await screen(page));
    const rows = await win.messages().all();
    const out = [];
    for (const row of rows) {
        out.push({from: flat(await win.from(row).innerText(), 60), text: flat(await win.note(row).innerText(), 60), files: (await win.fileLinks(row).allInnerTexts()).map((t) => flat(t))});
    }
    return out;
}

/** The edit window's "Select Files": all stages shown, the first file ticked, "OK". */
async function select35(page, files, label) {
    await files.offer('Select Files').click();
    const form = page.locator('form#manageQueryNoteFilesForm').last();
    await form.waitFor({timeout: 30_000});
    await idle(page);
    await page.locator('label:visible', {hasText: 'Show files from all accessible workflow stages.'}).last().locator('input[type="checkbox"]').check();
    await idle(page);
    const rows = form.locator('tr.gridRow').filter({has: page.locator('input[type="checkbox"]')});
    const offered = (await rows.allInnerTexts()).map((t) => flat(t, 100));
    record(`${label}-select-window`, await screen(page));
    if (!offered.length) return {offered, window: flat(await form.innerText(), 200)};
    await rows.first().locator('input[type="checkbox"]').first().check();
    await form.locator('button:visible').filter({hasText: /^\s*OK\s*$/}).last().click();
    await idle(page);
    return {offered, attached: (await files.rows().allInnerTexts()).map((t) => flat(t, 120))};
}

/** The edit window's "OK". */
async function ok35(page) {
    const form = page.locator('form#queryForm:visible').last();
    const answered = page.waitForResponse((r) => /update-query(\?|$)/.test(r.url()), {timeout: 30_000});
    await form.locator('button:visible').filter({hasText: /^\s*OK\s*$/}).last().click();
    const answer = await answered;
    await idle(page);
    return {status: answer.status(), answerStatus: (await answer.json().catch(() => ({}))).status, windowLeft: await page.locator('form#queryForm:visible').count()};
}

/** "Add Message" with an upload, "OK". */
async function reply35(page, app, text, label) {
    const list = await list35(page, app);
    const win = await list.openDiscussion(WORDS[app.name].subject);
    const reply = await win.addMessage();
    await reply.message.type(text);
    const upload = await upload35(page, app, reply.files, label);
    await reply.okExpectSaved();
    return upload;
}

// --------------------------------------------------------------------------------------- main

async function panelMain(page, app) {
    const {TasksDiscussionsPanel} = require('../../../pages/TasksDiscussionsPages.js');
    const w = WORDS[app.name];
    const panel = new TasksDiscussionsPanel(page, app.contextPath, {title: w.panel});
    await panel.gotoEditorial(w.id, w.key);
    return panel;
}

async function addMain(page, app) {
    const w = WORDS[app.name];
    const panel = await panelMain(page, app);
    const win = await panel.openAdd();
    await win.nameField().fill(w.subject);
    await win.tick(w.tickUsername);
    await win.typeMessage('Please look at the attached figures.');
    const answer = await win.saveAndAnswer();
    return {status: answer.status()};
}

/** The discussion's row menu › "Edit", the writer ticked, "Attach Files" › "Upload File", "Save"; the discussion read again. */
async function editMain(page, app) {
    const w = WORDS[app.name];
    const panel = await panelMain(page, app);
    const owner = flat(await panel.ownerLine(w.subject).innerText().catch(() => null));
    const win = await panel.openEdit(w.subject, 'Edit');
    // main asks for the creator among the participants ("The creator must participate in the task/discussion.");
    // a recommendation's discussion leaves its writer out
    if (!w.add) await win.tick(w.writer);
    const attach = await win.openAttachFiles();
    await attach.upload(fixture(app));
    record('main-edit-window', await screen(page));
    const listed = await win.attachedFile(FILE).count();
    const answer = await win.saveAndAnswer();
    await idle(page);
    await panel.reland();
    const item = await panel.openItem(w.subject);
    record('main-discussion', await screen(page));
    return {owner, listedInEdit: listed, status: answer.status(), files: (await item.root.locator('a[href*="download"]').allInnerTexts()).map((t) => flat(t))};
}

module.exports = {WORDS, useOwn, REFUSED, flat, list35, add35, edit35, upload35, read35, select35, ok35, reply35, addMain, editMain};
