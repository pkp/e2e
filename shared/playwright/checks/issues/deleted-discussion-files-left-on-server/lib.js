// Helpers of walk.js here (issue report docs/issues/pkp-lib-13392-deleted-discussion-files-left-on-server.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses, on PKP's default test
// dataset: main through the shared page objects, stable-3_5_0 through the older "Discussions" grid (its
// helpers are adapted from ../add-window-file-missing-from-history/lib-u37a8.js and
// ../discussion-message-deleted-meanwhile-server-error/lib.js, the export from
// ../activity-log-fails-note-stage-file/lib.js, copied so this folder stands alone). The reads of the
// files folder and of the database (stored()) show what no screen shows.
const fs = require('fs');
const path = require('path');
const {screen, record, idle, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per app, on the default dataset (docs/process/dataset.md): the submission, its stage, the person ticked. */
const WORDS = {
    ojs: {id: 3, stage: 'Copyediting', key: 'workflow_4', participant: 'mfritz', participantName: 'Maria Fritz', draftFiles: true, ownFile: {stage: 'Submission', name: 'The Facets Of Job Satisfaction: A Nine-Nation Comparative Study Of Construct Equivalence.pdf'}, exportTab: 'Export Articles', exportBtn: 'Export Articles', title: 'The Facets Of Job Satisfaction'},
    omp: {id: 7, stage: 'Copyediting', key: 'workflow_4', participant: 'mfritz', participantName: 'Maria Fritz', draftFiles: true, ownFile: {stage: 'Submission', name: 'intro.pdf'}, exportTab: 'Export', exportBtn: 'Export Submissions', title: 'Accessible Elements'},
    ops: {id: 1, stage: 'Production', key: 'workflow_5', participant: 'dbuskins', participantName: 'David Buskins', draftFiles: false, ownFile: null, exportTab: 'Export Preprints', exportBtn: 'Export Preprints', title: 'The influence of lactation'},
};
const FILE = 'replacement.pdf';
const fixture = (app, f = FILE) => path.resolve(__dirname, `../../../../../apps/${app.name}/playwright/fixtures/files/${f}`);
const top = (page) => page.locator('[role="dialog"]:visible').last();

/** The fleet's files folder, from its own config. */
function filesDir(app) {
    const n = app.dataset;
    const conf = fs.readFileSync(path.join(app.root, n ? `config.test.ds${n}.inc.php` : 'config.test.inc.php'), 'utf8');
    return conf.match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m)[1];
}

/** What the server holds of the submission's files: the folder's listing, and the discussion-file and copied rows. */
function stored(app) {
    const id = WORDS[app.name].id;
    const dir = sql(app, `select f.path from submission_files sf join files f using (file_id) where sf.submission_id=${id} order by 1 limit 1`).replace(/\/[^/]+$/, '');
    const folder = fs.readdirSync(path.join(filesDir(app), dir)).sort();
    const rows = sql(app, `select sf.submission_file_id, sf.file_id, sf.file_stage, sf.assoc_type, sf.assoc_id, sf.source_submission_file_id, f.path,
        (select count(*) from submission_file_revisions r where r.submission_file_id=sf.submission_file_id),
        (select count(*) from notes n where sf.assoc_type=520 and n.note_id=sf.assoc_id)
        from submission_files sf join files f using (file_id) where sf.submission_id=${id} order by 1`)
        .split('\n').filter(Boolean).map((l) => {
            const [submissionFileId, fileId, fileStage, assocType, assocId, source, p, revisions, noteExists] = l.split('|');
            return {submissionFileId, fileId, fileStage, assocType, assocId, source, file: p.split('/').pop(), onDisk: fs.existsSync(path.join(filesDir(app), p)), revisions, noteExists};
        });
    const filesRows = sql(app, `select file_id, path from files where path like '${dir}/%' order by 1`).split('\n').filter(Boolean);
    return {dir, folder, rows, discussionRows: rows.filter((r) => r.fileStage === '18'), filesRows};
}

// ------------------------------------------------------------------------------------------- main

async function openPanel(page, app) {
    const {TasksDiscussionsPanel} = require('../../../pages/TasksDiscussionsPages.js');
    const w = WORDS[app.name];
    const panel = new TasksDiscussionsPanel(page, app.contextPath, {title: `${w.stage} Tasks & Discussions`});
    await panel.gotoEditorial(w.id, w.key);
    await idle(page);
    return panel;
}

/** "Add": name, participant, message, a file (`upload`, or `own`: a workflow file of the submission), "Save". */
async function add(page, app, {name, own, label}) {
    const w = WORDS[app.name];
    const panel = await openPanel(page, app);
    const win = await panel.openAdd();
    await win.nameField().fill(name);
    await win.tick(w.participant);
    await win.typeMessage('Please see the attached file.');
    const attach = await win.openAttachFiles();
    if (own) {
        await attach.openWorkflowFiles();
        await attach.chooseStage(own.stage);
        await attach.fileBox(own.name).first().waitFor({timeout: T});
        await attach.attachWorkflowFile(own.name);
    } else {
        await attach.upload(fixture(app));
    }
    record(`${label}-filled`, await screen(page));
    const answer = await win.saveAndAnswer();
    await win.root.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    return {status: answer.status()};
}

/** The row's "More Actions" › "Delete" › "OK"; whether the row is gone after a reload. */
async function remove(page, app, name, label) {
    const panel = await openPanel(page, app);
    const out = {listed: await panel.nameButton(name).count()};
    await panel.openDelete(name);
    const q = page.getByRole('dialog', {name: 'Delete', exact: true}).last();
    out.question = flat(await q.innerText());
    const answered = page.waitForResponse((r) => /\/tasks\/\d+$/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await q.getByRole('button', {name: 'OK', exact: true}).click();
    const r = await answered;
    out.status = r ? r.status() : null;
    await sleep(1000);
    await panel.reland();
    record(`${label}-deleted`, await screen(page));
    out.listedAfter = await panel.nameButton(name).count();
    return out;
}

/** Copyediting: "Upload/Select Files" above "Draft Files", the discussion's file ticked under "Copyediting", "OK". */
async function takeIntoDraftFiles(page, app, label) {
    await openPanel(page, app);
    const panel = page.locator('div')
        .filter({has: page.getByRole('heading', {name: 'Draft Files', exact: true, level: 3})})
        .filter({has: page.getByRole('table', {name: 'Draft Files', exact: true})}).last();
    await panel.getByRole('button', {name: 'Upload/Select Files', exact: true}).click();
    const win = page.getByRole('dialog').filter({has: page.locator('input[name="allStages"]')}).last();
    await win.locator('input[name="allStages"]').waitFor({state: 'visible', timeout: T});
    await idle(page);
    await sleep(800);
    record(`${label}-select-window`, await screen(page));
    const row = win.locator('tr.gridRow').filter({hasText: FILE});
    const out = {offered: await row.count()};
    await row.first().locator('input[type="checkbox"]').check({force: true});
    await win.getByRole('button', {name: 'OK', exact: true}).click();
    await win.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    return {...out, ...(await readDraftFiles(page, app, `${label}-taken`))};
}

/** The "Draft Files" rows after a reload, and whether the first one's file downloads. */
async function readDraftFiles(page, app, label) {
    await openPanel(page, app);
    const rows = page.getByRole('table', {name: 'Draft Files', exact: true}).first().locator('tbody tr').filter({has: page.getByRole('rowheader')});
    await sleep(800);
    record(label, await screen(page));
    const out = {draftFiles: (await rows.allInnerTexts()).map((t) => flat(t, 160))};
    if (out.draftFiles.length) {
        const got = new Promise((resolve) => {
            page.once('download', resolve);
            page.context().once('page', (p) => p.once('download', resolve));
            setTimeout(() => resolve(null), 15_000);
        });
        await rows.first().getByRole('rowheader').getByRole('link').first().click();
        const d = await got;
        out.download = d ? {name: d.suggestedFilename(), bytes: fs.statSync(await d.path()).size} : null;
    }
    return out;
}

// ---------------------------------------------------------------------------------- stable-3_5_0

const grid35 = (page) => page.locator('[id^="component-grid-queries-queriesgrid"]').first();
const notesGrid = '[id^="component-grid-queries-querynotesgrid"]';

async function open35(page, app) {
    const w = WORDS[app.name];
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${w.id}&workflowMenuKey=${w.key}`));
    await idle(page);
    await grid35(page).waitFor({timeout: T});
    await idle(page);
}

async function type35(page, form, text) {
    const id = await form.locator('textarea[name="comment"]').getAttribute('id');
    await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T});
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.type(text);
}

/** In a message form: "Upload File", the component, the file, "Continue", "Continue", "Complete". */
async function upload35(page, app, form) {
    await form.locator('a', {hasText: 'Upload File'}).click();
    const wiz = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last();
    const genre = wiz.locator('select[name="genreId"]');
    await genre.waitFor({timeout: T});
    await idle(page);
    const labels = (await genre.locator('option').allInnerTexts()).map((o) => o.trim());
    await genre.selectOption({label: labels.find((o) => o === 'Other') || labels.filter((o) => !/^Select/.test(o))[0]});
    const sent = page.waitForResponse((r) => /upload-file/.test(r.url()), {timeout: T}).catch(() => null);
    await wiz.locator('input[type="file"]').last().setInputFiles(fixture(app));
    await sent;
    for (const b of ['Continue', 'Continue', 'Complete']) {
        await idle(page);
        await sleep(1200);
        await wiz.getByRole('button', {name: b, exact: true}).click();
    }
    await idle(page);
    await sleep(1500);
    return flat(await form.locator('[id^="component-grid-files-query"]').first().innerText().catch(() => null), 200);
}

/** "Add discussion": the person ticked, subject, message, the upload; `end` presses "OK" or "Cancel". */
async function add35(page, app, {name, end = 'OK', label}) {
    await open35(page, app);
    await grid35(page).getByText(/Add discussion/i).first().click();
    const form = page.locator('form#queryForm').last();
    await form.waitFor({timeout: T});
    await idle(page);
    await form.locator('label', {hasText: WORDS[app.name].participantName}).locator('input[type="checkbox"]').first().check();
    await form.locator('input[name="subject"]').fill(name);
    await type35(page, form, 'Please see the attached file.');
    const out = {files: await upload35(page, app, form)};
    record(`${label}-filled`, await screen(page));
    out.storedBefore = stored(app).discussionRows;
    const wait = page.waitForResponse((r) => /(update|delete)-?query/i.test(r.url()), {timeout: T}).catch(() => null);
    if (end === 'OK') await form.getByRole('button', {name: /^(Save|OK)$/}).last().click();
    else out.asked = await pressCancel35(page, form, label);
    const r = await wait;
    out.request = r ? `${r.url().replace(/^.*\/grid\//, '').replace(/\?.*$/, '')} ${r.status()}` : null;
    await sleep(1500);
    await idle(page);
    return out;
}

/** The message form's "Cancel", a browser question it raises accepted; what was asked, and the screen after. */
async function pressCancel35(page, form, label) {
    const asked = [];
    page.once('dialog', (d) => {
        asked.push(flat(d.message()));
        d.accept().catch(() => {});
    });
    await form.locator('a.cancelButton, a[id^="cancelFormButton"], .cancelButton').first().click();
    await sleep(1500);
    record(`${label}-cancelled`, await screen(page));
    return asked;
}

/** A row's actions toggle › "Delete" › the confirmation's button, in the grid `scope`. */
async function pressRowDelete35(page, scope, row, urlRe) {
    const toggle = row.locator('a.show_extras, button.show_extras').first();
    if (await toggle.count()) await toggle.click();
    await sleep(500);
    await scope.locator('tr.row_controls:visible a, tr.row_controls:visible button').filter({hasText: /^\s*Delete\s*$/}).first().click();
    await sleep(800);
    const q = page.getByRole('dialog').last();
    const question = flat(await q.innerText());
    const wait = page.waitForResponse((r) => urlRe.test(r.url()), {timeout: T}).catch(() => null);
    await q.getByRole('button', {name: /^(OK|Delete|Yes)$/}).last().click();
    const r = await wait;
    await sleep(1500);
    await idle(page);
    return {question, status: r ? r.status() : null};
}

async function remove35(page, app, name, label) {
    await open35(page, app);
    const row = grid35(page).locator('tbody tr.gridRow').filter({hasText: name}).last();
    const out = {listed: await row.count()};
    Object.assign(out, await pressRowDelete35(page, grid35(page), row, /delete-?query/i));
    await open35(page, app);
    record(`${label}-deleted`, await screen(page));
    out.listedAfter = await grid35(page).locator('tbody tr.gridRow').filter({hasText: name}).count();
    return out;
}

/** In the discussion: "Add Message", text, the upload, then "OK" or "Cancel". */
async function reply35(page, app, name, {end, label}) {
    await open35(page, app);
    await grid35(page).locator('tbody tr.gridRow').filter({hasText: name}).last().locator('a').filter({hasText: name}).first().click();
    const dlg = page.locator('[role="dialog"]').filter({has: page.locator(notesGrid)}).last();
    await dlg.locator(`${notesGrid} tbody tr`).first().waitFor({timeout: T});
    await idle(page);
    await dlg.getByText(/Add Message/i).first().click();
    const form = dlg.locator('form#noteForm').last();
    await form.waitFor({timeout: T});
    await idle(page);
    await type35(page, form, 'A second file.');
    const out = {files: await upload35(page, app, form)};
    record(`${label}-filled`, await screen(page));
    const wait = page.waitForResponse((r) => /(insert|delete)-?note/i.test(r.url()), {timeout: 15_000}).catch(() => null);
    if (end === 'OK') await form.getByRole('button', {name: /^(Save|OK)$/}).last().click();
    else out.asked = await pressCancel35(page, form, label);
    const r = await wait;
    out.request = r ? `${r.url().replace(/^.*\/grid\//, '').replace(/\?.*$/, '')} ${r.status()}` : null;
    await sleep(1500);
    await idle(page);
    return out;
}

/** The discussion opened: the message holding `text`, its row's "Delete". */
async function deleteMessage35(page, app, name, text, label) {
    await open35(page, app);
    await grid35(page).locator('tbody tr.gridRow').filter({hasText: name}).last().locator('a').filter({hasText: name}).first().click();
    const dlg = page.locator('[role="dialog"]').filter({has: page.locator(notesGrid)}).last();
    await dlg.locator(`${notesGrid} tbody tr.gridRow`).first().waitFor({timeout: T});
    await idle(page);
    const row = dlg.locator(`${notesGrid} tbody tr.gridRow`).filter({hasText: text}).last();
    const out = await pressRowDelete35(page, dlg.locator(notesGrid), row, /delete-?note/i);
    record(`${label}-deleted`, await screen(page));
    return out;
}

// ------------------------------------------------------------------- the way round, a saved link

/** The discussion opened: its file links (text and address) and how many files its messages list. */
async function fileLinks(page, app, name, label) {
    let links;
    if ((app.line || 'main') !== 'main') {
        await open35(page, app);
        await grid35(page).locator('tbody tr.gridRow').filter({hasText: name}).last().locator('a').filter({hasText: name}).first().click();
        const dlg = page.locator('[role="dialog"]').filter({has: page.locator(notesGrid)}).last();
        links = dlg.locator(`${notesGrid} a`).filter({hasText: FILE});
        await links.first().waitFor({timeout: T});
    } else {
        const panel = await openPanel(page, app);
        const win = await panel.openItem(name);
        links = win.fileLink(FILE);
        await links.first().waitFor({timeout: T});
    }
    await idle(page);
    record(`${label}-opened`, await screen(page));
    return links.evaluateAll((as) => as.map((a) => ({text: a.textContent.trim(), href: a.href})));
}

/** A saved address opened in a new tab: the file that downloads, or the answer and its words. */
async function openSaved(page, href) {
    const tab = await page.context().newPage();
    try {
        const got = new Promise((resolve) => {
            tab.once('download', resolve);
            setTimeout(() => resolve(null), 10_000);
        });
        const r = await tab.goto(href, {timeout: T}).catch((e) => ({error: flat(e.message, 120)}));
        const d = await got;
        if (d) return {download: d.suggestedFilename(), bytes: fs.statSync(await d.path()).size};
        return {status: r && r.status ? r.status() : r, url: tab.url(), text: flat(await tab.locator('body').innerText().catch(() => null), 200)};
    } finally {
        await tab.close();
    }
}

/** "Edit": the first file listed taken off ("Remove"; 3.5: the file row's "Delete" › "OK"), then saved. */
async function removeInEdit(page, app, name, label) {
    const out = {};
    if ((app.line || 'main') !== 'main') {
        await open35(page, app);
        const row = grid35(page).locator('tbody tr.gridRow').filter({hasText: name}).last();
        await row.locator('a.show_extras, button.show_extras').first().click();
        await sleep(500);
        await grid35(page).locator('tr.row_controls:visible a').filter({hasText: /^\s*Edit\s*$/}).first().click();
        const form = page.locator('form#queryForm').last();
        const files = form.locator('[id^="component-grid-files-query"]').first();
        await files.locator('tr.gridRow').filter({hasText: FILE}).first().waitFor({timeout: T});
        await idle(page);
        record(`${label}-edit`, await screen(page));
        out.listed = await files.locator('tr.gridRow').filter({hasText: FILE}).count();
        Object.assign(out, await pressRowDelete35(page, files, files.locator('tr.gridRow').filter({hasText: FILE}).first(), /delete-?file/i));
        await form.getByRole('button', {name: /^(Save|OK)$/}).last().click();
        await sleep(2000);
        await idle(page);
        return out;
    }
    const panel = await openPanel(page, app);
    const win = await panel.openEdit(name);
    await win.removeButtons().first().waitFor({timeout: T});
    record(`${label}-edit`, await screen(page));
    out.listed = await win.removeButtons().count();
    await win.removeButtons().first().click();
    out.status = (await win.saveAndAnswer()).status();
    await win.root.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    return out;
}

// ----------------------------------------------------------------------------------- both lines

/** Tools › Import/Export › "Native XML Plugin": the submission exported; the results tab's text lines about files. */
async function exportNative(page, app, label) {
    const w = WORDS[app.name];
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/importexport/plugin/NativeImportExportPlugin`));
    await idle(page);
    await page.getByRole('tab', {name: w.exportTab, exact: true}).first().click();
    const tab = page.locator('#exportSubmissions-tab');
    await tab.locator('.listPanel__item, .listPanel__empty').first().waitFor({timeout: T});
    await idle(page);
    let item = tab.locator('.listPanel__item').filter({hasText: w.title});
    if (!(await item.count())) {
        await tab.locator('input[type=search]').first().fill(w.title);
        await sleep(1500);
        await idle(page);
        item = tab.locator('.listPanel__item').filter({hasText: w.title});
    }
    await item.first().locator('input[type=checkbox]').check();
    await tab.getByRole('button', {name: w.exportBtn, exact: true}).click();
    const res = page.locator('#importExportTabs [role="tabpanel"]:visible').filter({hasText: /completed|failed|Download Exported File/i}).first();
    await res.waitFor({timeout: 60_000});
    await idle(page);
    record(`${label}-export`, await screen(page));
    const text = await res.innerText();
    return {skipped: text.split('\n').map((l) => l.trim()).filter((l) => /submission file \d+/.test(l)), text: flat(text, 600)};
}

module.exports = {T, sleep, flat, WORDS, FILE, stored, openPanel, add, remove, takeIntoDraftFiles, readDraftFiles, add35, remove35, reply35, deleteMessage35, exportNative, fileLinks, openSaved, removeInEdit};
