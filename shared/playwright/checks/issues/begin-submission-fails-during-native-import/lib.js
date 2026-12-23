// Helpers of walk.js (U21 A32, A33, U40 A27). Runs nothing when required. The Native XML helpers and
// lockState() are copied from ../add-contributor-fails-during-native-import/lib.js, the start form's and the
// Title & Abstract form's from checks/U21/I1222/i1222.js.
const os = require('os');
const path = require('path');
const fs = require('fs');
const {execFile, execFileSync} = require('child_process');
const {idle, outFile} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const REPO_ROOT = path.join(__dirname, '../../../../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sec = (ms) => Number((ms / 1000).toFixed(1));
const load = () => os.loadavg().map((x) => Number(x.toFixed(1)));
const LABELS = {
    ojs: {exportTab: 'Export Articles', exportBtn: 'Export Articles'},
    omp: {exportTab: 'Export', exportBtn: 'Export Submissions'},
    ops: {exportTab: 'Export Preprints', exportBtn: 'Export Preprints'},
};
const IMPORT_CALL = /NativeImportExportPlugin\/import(\?|$)/;

// --------------------------------------------------------------- the manager: Tools › Import/Export › "Native XML Plugin"
const tabCount = (page) => page.locator('#importExportTabs > ul > li').count();

async function openNative(page, base) {
    await page.goto(`${base}/management/importexport/plugin/NativeImportExportPlugin`);
    await page.locator('#importExportTabs').waitFor({timeout: T});
    await idle(page);
}

/** Tick the submissions by title, export, download; returns the file's path. */
async function exportItems(app, page, titles) {
    await page.getByRole('tab', {name: LABELS[app.name].exportTab, exact: true}).first().click();
    const tab = page.locator('#exportSubmissions-tab');
    await tab.locator('.listPanel__item').first().waitFor({timeout: T});
    await idle(page);
    for (const title of titles) await tab.locator('.listPanel__item').filter({hasText: title}).first().locator('input[type=checkbox]').check();
    const before = await tabCount(page);
    await tab.getByRole('button', {name: LABELS[app.name].exportBtn, exact: true}).click();
    for (let i = 0; i < 120 && (await tabCount(page)) <= before; i++) await sleep(500);
    const dl = page.waitForEvent('download', {timeout: T});
    await page.locator('#importExportTabs [role="tabpanel"]:visible').first().getByRole('button', {name: 'Download Exported File'}).click();
    const file = outFile('native.xml');
    await (await dl).saveAs(file);
    return file;
}

/** The Steps' repeat-items.php: the exported items `times` times. */
function repeatItems(file, times) {
    const out = outFile('import.xml');
    execFileSync('php', [path.join(__dirname, 'repeat-items.php'), file, out, String(times)]);
    const items = (fs.readFileSync(out, 'utf8').match(/<(article|monograph|preprint)[ >]/g) || []).length;
    return {file: out, bytes: fs.statSync(out).size, items};
}

/** "Import" tab: pick the file. */
async function chooseFile(page, file) {
    await page.getByRole('tab', {name: 'Import', exact: true}).first().click();
    await idle(page);
    const up = page.waitForResponse((r) => r.url().includes('uploadImportXML'), {timeout: 60_000});
    await page.locator('#importXmlForm input[type=file]').first().setInputFiles(file);
    const status = (await up).status();
    await idle(page);
    return status;
}

/** Press "Import"; resolves once the request has left. `state.end` is set when it answers, `state.done` awaits that. */
async function pressImport(page) {
    const state = {start: null, end: null, status: null};
    const onRequest = (r) => { if (IMPORT_CALL.test(r.url()) && !state.start) state.start = Date.now(); };
    page.on('request', onRequest);
    const before = await tabCount(page);
    state.done = page.waitForResponse((r) => IMPORT_CALL.test(r.url()), {timeout: 1_200_000}).then(async (r) => {
        state.end = Date.now();
        state.status = r.status();
        page.off('request', onRequest);
        for (let i = 0; i < 120 && (await tabCount(page)) <= before; i++) await sleep(500);
        await idle(page);
        await sleep(800);
        state.text = flat(await page.locator('#importExportTabs [role="tabpanel"]:visible').first().innerText().catch(() => null), 160);
    }).catch((e) => { state.error = flat(e.message); });
    await page.locator('#importXmlForm').getByRole('button', {name: 'Import', exact: true}).click();
    for (let i = 0; i < 100 && !state.start; i++) await sleep(50);
    return state;
}

// --------------------------------------------------------------- the forms
const rich = (page, id) => page.evaluate((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getContent({format: 'text'}) : null), id).catch(() => null);

async function typeRich(page, id, text) {
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    if (text) await page.keyboard.type(text);
    await sleep(400);
}

const TITLE = 'titleAbstract-title-control-en';
const SUBTITLE = 'titleAbstract-subtitle-control-en';
/** The field filled in for the first time: the title in the journal's second language, or FIELD=subtitle. */
const FIELD = process.env.FIELD === 'subtitle' ? SUBTITLE : 'titleAbstract-title-control-fr_CA';

/** Press "French" above the form, which shows the French boxes beside the English ones. */
async function showFrench(page) {
    if (FIELD === SUBTITLE || (await page.locator(`#${FIELD}_ifr`).isVisible().catch(() => false))) return;
    await page.locator('.pkpFormLocales__locale').filter({hasText: 'French'}).first().click();
    await waitForEditorReady(page, FIELD);
    await idle(page);
}

/** The workflow's Publication screen `key` of a submission. */
async function openPublication(page, base, sub, key) {
    await page.goto(`${base}/dashboard/editorial?workflowSubmissionId=${sub.id}&workflowMenuKey=publication_${sub.pub}_${key}`);
    await idle(page);
    if (key === 'titleAbstract') { await waitForEditorReady(page, TITLE); await waitForEditorReady(page, SUBTITLE); }
    await idle(page);
}
/** The chips of the term and category pickers, by their "Remove …" buttons. */
const chips = async (page) => (await page.getByRole('dialog').getByRole('button', {name: /^Remove /}).evaluateAll((all) => all.map((x) => x.getAttribute('aria-label') || x.innerText))).map((x) => flat(x, 80));
const removeChip = (page, name) => page.getByRole('dialog').getByRole('button', {name: new RegExp(`^Remove .*${name}`)}).first().click();

/** "Metadata": a keyword typed, Enter. */
async function typeKeyword(page, word) {
    const input = page.locator('input[id$="-keywords-control-en"]').first();
    await input.waitFor({state: 'visible', timeout: T});
    await input.click();
    await input.pressSequentially(word, {delay: 15});
    await input.press('Enter');
    await page.getByRole('button', {name: `Remove ${word}`}).first().waitFor({state: 'visible', timeout: T});
}

/** OJS "Publication Settings": a category typed and picked from the list. */
async function pickCategory(page, name) {
    const input = page.locator('#issueEntry-categoryIds-control');
    await input.waitFor({state: 'visible', timeout: T});
    await input.click();
    await input.pressSequentially(name, {delay: 15});
    await page.getByRole('option', {name}).first().click();
    await page.getByRole('button', {name: new RegExp(`^Remove .*${name}`)}).first().waitFor({state: 'visible', timeout: T});
}
const saveButton = (page) => page.getByRole('dialog').getByRole('button', {name: 'Save', exact: true}).last();

const submitAsSet = (page) => page.getByRole('group', {name: /^Submit As\b/});

/** "Make a Submission" filled in; `as` picks the "Submit As" role ('editorial': the one that is not Author). */
async function fillStart(page, base, title, as) {
    await page.goto(`${base}/submission`);
    await page.getByRole('button', {name: 'Begin Submission'}).waitFor({timeout: T});
    await idle(page);
    await typeRich(page, 'startSubmission-title-control', title);
    const english = page.getByRole('radio', {name: 'English', exact: true});
    if (await english.count()) await english.check();
    const section = page.getByRole('radio', {name: 'Articles', exact: true});
    if (await section.count()) await section.check();
    let role = null;
    const roles = (await submitAsSet(page).count()) ? (await submitAsSet(page).locator('label').allInnerTexts()).map((x) => flat(x)) : [];
    if (as) {
        role = as === 'editorial' ? roles.find((x) => x !== 'Author') : as;
        await submitAsSet(page).getByRole('radio', {name: role, exact: true}).check();
    }
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const box = page.getByRole('checkbox', {name});
        if (await box.count()) await box.check();
    }
    return {submitAs: roles, chosen: role};
}

/** Press "Begin Submission"; resolves on the wizard's address or on the first refused answer. */
async function begin(page) {
    const refused = page.waitForResponse((r) => /\/api\/v1\/submissions/.test(r.url()) && r.request().method() !== 'GET' && r.status() >= 400, {timeout: 600_000}).then((r) => `refused ${r.status()}`);
    const opened = page.waitForURL(/[?&]id=\d+/, {timeout: 600_000, waitUntil: 'commit'}).then(() => 'wizard opened');
    refused.catch(() => {});
    opened.catch(() => {});
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    return Promise.race([refused, opened]);
}

/** Press "Save" on a Publication screen; resolves on the answer's status. */
async function savePublication(page) {
    const answer = page.waitForResponse((r) => /\/publications\/\d+$/.test(r.url().split('?')[0]) && r.request().method() !== 'GET', {timeout: 600_000});
    await saveButton(page).click();
    return `answered ${(await answer).status()}`;
}

// --------------------------------------------------------------- the database, read as root while a save waits
const rootSql = (line, q) => new Promise((res) => execFile('node', [path.join(REPO_ROOT, 'bin/db-server.js'), 'sql', line, q], {encoding: 'utf8'}, (e, out) => res(e ? [] : out.trim().split('\n').filter(Boolean))));
const WAITS = {
    // the shared MySQL server runs without performance_schema, which would name the lock
    mysql: "select trx_query, 'lock wait', '', '', trx_wait_started from information_schema.innodb_trx where trx_state = 'LOCK WAIT'",
    mariadb: 'select r.trx_query, l.lock_mode, l.lock_table, l.lock_index, l.lock_data from information_schema.innodb_lock_waits w join information_schema.innodb_trx r on r.trx_id = w.requesting_trx_id join information_schema.innodb_locks l on l.lock_id = w.requested_lock_id',
};
/** Samples the waiting statements until stopped: [{statement, lock, first, last}] in seconds since the call. */
function sampler(line) {
    const t0 = Date.now();
    const seen = new Map();
    let on = Boolean(WAITS[line]);
    const loop = (async () => {
        while (on) {
            for (const row of await rootSql(line, WAITS[line])) {
                const c = row.split('\t');
                const key = `${flat(c[0], 60)}|${c[2]}|${c[3]}`;
                if (!seen.has(key)) seen.set(key, {statement: flat(c[0], 400), lock: c.slice(1).map((x) => flat(x, 120)).join(' · '), first: sec(Date.now() - t0)});
                seen.get(key).last = sec(Date.now() - t0);
            }
            await sleep(700);
        }
    })();
    return async () => { on = false; await loop; return {waits: [...seen.values()]}; };
}

module.exports = {T, TITLE, SUBTITLE, FIELD, showFrench, sleep, flat, sec, load, openNative, exportItems, repeatItems, chooseFile, pressImport, rich, typeRich, chips, removeChip, typeKeyword, pickCategory, openPublication, saveButton, savePublication, fillStart, begin, rootSql, sampler};
