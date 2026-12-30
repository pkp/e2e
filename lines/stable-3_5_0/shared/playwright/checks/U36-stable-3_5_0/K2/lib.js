// U36 "Submission files" on stable-3_5_0, claim check chunk K2: helpers of k2.js (the entry script, which says how to
// run it). Built on U28's K4 lib (bookkeeping, one browser per account, the reviewer's step 3); requiring either runs
// nothing. Here: the workflow's file lists, the upload wizard and the "Edit a file" window read as data, and the ways out
// of both. Every press is one named control; nothing is asserted.
const fs = require('fs');
const os = require('os');
const path = require('path');
const {idle, tag, sql, loc, outFile} = require('../../../probe');
const U28 = require('../../U28-stable-3_5_0/K4/lib');
const {fact, snap, sleep, REPO} = U28;

const T = 30000;
const flat = (s, n = 400) => (s === null || s === undefined ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'u36vk2-'));
const FIX = path.join(REPO, 'lines/stable-3_5_0/apps');
/** A fixture copied under another name: what the uploader calls the file on their computer. */
function named(app, name, from) {
    const ext = path.extname(name); const base = app.name === 'ops' ? 'preprint' : 'article';
    const src = from || {'.html': `${base}.html`, '.xml': 'article.xml', '.png': 'figure.png', '.pdf': `${base}.pdf`}[ext];
    const p = path.join(DIR, name); fs.copyFileSync(path.join(FIX, app.name, 'playwright/fixtures/files', src), p); return p;
}
const words = (app) => ({
    ojs: {main: 'Article Text', supp: 'Research Instrument', art: null, list: 'Article Component', first: 'Select article component'},
    omp: {main: 'Book Manuscript', supp: 'Prospectus', art: 'Figure', list: 'Submission Component', first: 'Select component'},
    ops: {main: 'Preprint Text', supp: 'Research Instrument', art: null, list: 'Preprint Component', first: 'Select preprint component'},
}[app.name]);

// ---------------------------------------------------------------------------------------------------- the people
const PEOPLE = {
    mgr: ['Mira', 'Manager', 'manager'], ed: ['Bert', 'Editor', 'editor'], pe: ['Pam', 'Production', 'productionEditor'], se: ['Sid', 'Section', 'sectionEditor'],
    fc: ['Fay', 'Funding', 'funding'], ce: ['Cora', 'Copy', 'copyeditor'], le: ['Leo', 'Layout', 'layoutEditor'], au: ['Ava', 'Author', 'author'], rv: ['Rhea', 'Reviewer', 'externalReviewer'],
};
const OPS_ROLES = ['manager', 'sectionEditor', 'author'];
async function journal(app, prefix, extra = {}) {
    const J = tag(`u36vk2${prefix}`); const u = {}; const role = {}; const users = [];
    for (const [k, [g, f, r]] of Object.entries(PEOPLE)) {
        if (app.name === 'ops' && !OPS_ROLES.includes(r)) continue;
        u[k] = `${J}${k}`; role[k] = r; users.push({username: u[k], givenName: g, familyName: f, roles: [r]});
    }
    const {context, ...rest} = extra;
    // A preprint server's own section has no abstract word limit stored, and "Title & Abstract" answers 500 there.
    if (app.name === 'ops' && !rest.sections) rest.sections = [{title: 'Preprints', abbrev: 'PRE'}];
    const c = await app.api.createContext({tag: J, context: {name: `U36 K2 ${J}`, acronym: 'U36K2', contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`, ...(context || {})}, users, ...rest});
    fact(`context ${prefix}`, {path: J, id: c.contextId});
    return {J, id: c.contextId, u, role};
}
const toReview = (app) => (app.name === 'omp' ? ['skipInternalReview'] : ['sendExternalReview']);
async function submission(app, j, key, spec = {}) {
    const {team = [], ...rest} = spec;
    const r = await app.api.createSubmission({tag: `${j.J}${key}`.slice(0, 32), context: j.J, submitter: j.u.au, title: `Files ${key} ${j.J}`, participants: team.map((k) => ({username: j.u[k], role: j.role[k]})), ...rest});
    return {key, id: r.submissionId, publicationId: r.publicationId, stageId: r.stageId, assignments: r.reviewAssignments};
}

// ---------------------------------------------------------------------------------------------------- the workflow
const wf = (a, id, key) => a.app.url(`/index.php/${a.ctx}/dashboard/editorial?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
const own = (a, id, key) => a.app.url(`/index.php/${a.ctx}/dashboard/mySubmissions?workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
async function open(a, url) {
    await a.page.goto(url); await idle(a.page); await a.page.locator('[role="dialog"]:visible').first().waitFor({timeout: T}).catch(() => {});
    await idle(a.page); await sleep(400);
}
/** A file list by its heading, read by CSS: role queries lose the panel for a moment after a window has closed. */
async function list(a, name) {
    await idle(a.page);
    const read = () => a.page.evaluate((n) => {
        const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
        const label = (t) => f(t.getAttribute('aria-label') || (t.getAttribute('aria-labelledby') || '').split(' ').map((i) => (document.getElementById(i) || {}).innerText).join(' ') || (t.querySelector('caption') || {}).innerText);
        const t = [...document.querySelectorAll('table')].find((x) => label(x) === n || label(x).startsWith(`${n} `)); if (!t) return null;
        return [...t.querySelectorAll('tbody tr')].map((r) => [...r.querySelectorAll('td,th')].map((c) => f(c.innerText)).filter(Boolean).join(' | '));
    }, name);
    let r = await read(); for (let i = 0; i < 20 && r === null; i++) { await sleep(300); r = await read(); }
    await sleep(500); await idle(a.page); return read();
}
const wrapper = (a, name) => a.page.locator('[role="dialog"] div').filter({has: a.page.locator('table')}).filter({has: a.page.getByRole('heading', {name, exact: true})}).last();
/** Press the list's own "Upload" (the page freshly opened) and wait for step 1. */
async function upload(a, name, button = 'Upload') {
    const b = wrapper(a, name).getByRole('button', {name: button, exact: true}); await b.waitFor({timeout: T}); await b.click(); await step1In(a);
}
const wiz = (a) => a.page.getByRole('dialog').filter({has: a.page.locator('div[id^="fileUploadWizard"]')}).last();
async function step1In(a) { await wiz(a).locator('input[type="file"]').first().waitFor({state: 'attached', timeout: T}); await idle(a.page); await sleep(500); }

// ---------------------------------------------------------------------------------------------------- the wizard as data
/** What a legacy window shows: fields with their labels and what is in view, buttons, marks. `scope`: a locator. */
const windowState = (scope) => scope.evaluate((d) => {
    const f = (s, n = 300) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n);
    const vis = (e) => { if (!e || !e.getClientRects().length) return false; const c = getComputedStyle(e); if (c.visibility === 'hidden' || c.opacity === '0') return false; const r = e.getBoundingClientRect(); if (r.width < 3 || r.height < 3) return false; for (let p = e.parentElement; p && p !== d; p = p.parentElement) { const s = getComputedStyle(p); if (s.visibility === 'hidden' || s.opacity === '0') return false; if (s.overflow !== 'visible') { const b = p.getBoundingClientRect(); if (b.height < 3 || b.width < 3) return false; } } return true; };
    const sel = (q) => { const e = d.querySelector(q); if (!e) return null; const sec = e.closest('.section'); return {label: f(sec && (sec.querySelector('label,legend') || {}).innerText), labelFor: !!(e.id && d.querySelector(`label[for="${e.id}"]`)), ariaLabel: e.getAttribute('aria-label') || e.getAttribute('aria-labelledby'), chosen: f((e.selectedOptions[0] || {}).text), greyed: e.disabled, options: [...e.options].map((o) => f(o.text))}; };
    const tabs = [...d.querySelectorAll('[role=tab]')].map((t) => { const a = t.querySelector('a') || t; const s = getComputedStyle(a); const g = getComputedStyle(t); return {name: f(t.innerText), current: t.getAttribute('aria-selected') === 'true', off: t.getAttribute('aria-disabled') === 'true', colour: s.color, weight: s.fontWeight, opacity: `${g.opacity}/${s.opacity}`, cursor: s.cursor, ground: `${g.backgroundColor}/${s.backgroundColor}`, line: s.borderTopColor}; });
    const box = d.querySelector('.pkp_controller_fileUpload');
    const fields = [...d.querySelectorAll('input:not([type=hidden]):not([type=file]),textarea')].filter((e) => e.name && !/search/i.test(e.name)).map((e) => { const near = [e.id && d.querySelector(`label[for="${e.id}"]`), e.closest('.inline,.section') && e.closest('.inline,.section').querySelector('label')].find(Boolean); return `${e.name}${vis(e) ? '' : ' (not in view)'}="${f(e.value, 80)}" label "${f(near && near.innerText)}"${e.placeholder ? ` placeholder "${e.placeholder}"` : ''}${e.title ? ` title "${e.title}"` : ''}${e.maxLength > 0 ? ` max ${e.maxLength}` : ''}${/datepicker/.test(e.className) ? ' datepicker' : ''} ${(e.className.match(/flag_\w+|locale_\w+/) || [''])[0]}`.trim(); });
    return {
        title: f((d.querySelector('h1,h2') || {}).innerText), tabs,
        revise: sel('select[id^="revisedFileId"]'), component: sel('select[id^="genreId"]'),
        box: box ? {drawn: vis(box) && !box.classList.contains('pkp_screen_reader') && box.getBoundingClientRect().x > -500, offScreenClass: box.classList.contains('pkp_screen_reader'), text: f(box.innerText)} : null,
        fields, buttons: [...d.querySelectorAll('button,a')].filter(vis).map((b) => `${b.tagName.toLowerCase()}:${f(b.innerText || b.getAttribute('aria-label'), 60)}${b.disabled ? ' (greyed)' : ''}`).filter((x) => !/^(button|a):$/.test(x)),
        errors: [...d.querySelectorAll('label.error,.pkpFieldError,.notifyFormError,.pkp_form_error')].filter(vis).map((e) => f(e.innerText)),
        panel: f(([...d.querySelectorAll('[role=tabpanel]')].find(vis) || d).innerText, 900),
        dependent: [...d.querySelectorAll('[id^="dependentFilesGridDiv"]')].filter(vis).map((e) => f(e.innerText, 500)),
    };
});
/** The short form kept in the facts; the snapshot holds the rest. */
const brief = (s) => ({title: s.title, tabs: s.tabs.map((t) => `${t.name}${t.current ? '*' : ''}${t.off ? ' (off)' : ''}`).join(', '), revise: s.revise && `${s.revise.chosen}${s.revise.greyed ? ' (greyed)' : ''} of [${s.revise.options.join('; ')}]`, component: s.component && `${s.component.label}: ${s.component.chosen}${s.component.greyed ? ' (greyed)' : ''} of [${s.component.options.join('; ')}]`, box: s.box && s.box.drawn ? s.box.text : null, fields: s.fields, foot: s.buttons.filter((b) => /Continue|Complete|Cancel|Save|Add Another|anonymized/.test(b)), errors: s.errors, dependent: s.dependent});
const look = async (a, label) => { const s = await windowState(wiz(a)); if (label) await snap(a.page, label); return s; };
const pick = async (a, label) => { await wiz(a).locator('select[id^="genreId"]').selectOption({label}); await sleep(300); };
const pickRevise = async (a, label) => { await wiz(a).locator('select[id^="revisedFileId"]').selectOption({label}); await sleep(300); };
const footButton = (a, name) => wiz(a).getByRole('button', {name, exact: true});
/** Give the upload box a file and wait for the answer and the button. */
async function attach(a, file) {
    const up = a.page.waitForResponse((r) => /upload-file/.test(r.url()) && r.request().method() === 'POST', {timeout: 45000}).catch(() => null);
    await wiz(a).locator('input[type="file"]').first().setInputFiles(file); const r = await up; const j = r ? await r.json().catch(() => null) : null;
    for (let i = 0; i < 60 && !(await footButton(a, 'Continue').isEnabled().catch(() => false)); i++) await sleep(150);
    await idle(a.page); await sleep(400); return {status: r && r.status(), ok: j && j.status, on: await footButton(a, 'Continue').isEnabled().catch(() => false)};
}
async function stepIs(a, n) {
    await wiz(a).locator(`[role="tab"][aria-selected="true"]:not(.ui-tabs-loading)`).filter({hasText: `${n}.`}).waitFor({timeout: 20000}).catch(() => {});
    await idle(a.page); if (n === 2) await wiz(a).locator('input[name^="name"]').first().waitFor({timeout: 15000}).catch(() => {}); if (n === 3) await footButton(a, 'Complete').waitFor({timeout: 15000}).catch(() => {});
    await idle(a.page); await sleep(500);
}
async function next(a, n) { await footButton(a, 'Continue').click(); await stepIs(a, n); }
const nameBox = (scope) => scope.locator('input[name^="name"]').filter({visible: true}).first();
/** Type a name with keys, the box emptied first; `out`: the caret leaves by Tab. */
async function typeName(a, scope, text, {out = true} = {}) {
    const b = nameBox(scope); await b.click(); await a.page.keyboard.press('Control+a'); await a.page.keyboard.press('Delete'); if (text) await a.page.keyboard.type(text, {delay: 6}); await sleep(200);
    if (out) { await a.page.keyboard.press('Tab'); await sleep(350); }
}
/** Leave a window by one way, any browser question answered as `answer`; says what asked and whether the window went. */
async function leave(a, scope, way, answer = 'accept') {
    const d0 = a.dialogs.length; const n0 = await a.page.evaluate(() => (window.__u36n || []).length).catch(() => 0); a.answer = answer;
    if (way === 'Cancel') await scope.getByRole('link', {name: 'Cancel', exact: true}).last().click();
    else if (way === 'Close') await scope.getByRole('button', {name: 'Close', exact: true}).first().click();
    else if (way === 'Escape') await a.page.keyboard.press('Escape');
    else if (way === 'Beside') await a.page.mouse.click(5, 450);
    else await footButton(a, way).click();
    await sleep(1600); await idle(a.page); a.answer = 'accept';
    return {asked: a.dialogs.slice(d0).map((d) => `${d.type}: ${d.message}`), open: await scope.isVisible().catch(() => false), notices: (await a.page.evaluate(() => window.__u36n || []).catch(() => [])).slice(n0)};
}
/** The next reload of the page: does the browser ask before it leaves? */
async function reload(a) { const d0 = a.dialogs.length; a.answer = 'accept'; await a.page.reload(); await idle(a.page); await sleep(500); return a.dialogs.slice(d0).map((d) => `${d.type}: ${d.message}`); }

// ---------------------------------------------------------------------------------------------------- the row's menu
const row = (a, name, file) => wrapper(a, name).locator('tbody tr').filter({hasText: file}).first();
async function menu(a, name, file, press) {
    const r = row(a, name, file); await r.waitFor({timeout: T}); await r.getByRole('button', {name: /More Actions/}).first().click(); await sleep(300);
    const items = (await a.page.getByRole('menuitem').filter({visible: true}).allInnerTexts()).map((x) => flat(x));
    if (press) { await a.page.getByRole('menuitem', {name: press, exact: true}).click(); await sleep(500); await idle(a.page); } return items;
}
const editWin = (a) => a.page.getByRole('dialog').filter({hasText: 'Edit a file'}).last();
async function edit(a, name, file, label) {
    const items = await menu(a, name, file, 'Edit'); await editWin(a).locator('input[name^="name"]').first().waitFor({timeout: 15000}).catch(() => {}); await idle(a.page); await sleep(500);
    if (label) await snap(a.page, label); return {items, ...(await windowState(editWin(a)).catch(async () => ({noForm: flat(await a.page.locator('[role=dialog]:visible').last().innerText().catch(() => null))})))};
}
async function save(a) {
    const r = a.page.waitForResponse((x) => /save-metadata/.test(x.url()), {timeout: 6000}).then((x) => x.status()).catch(() => null); await editWin(a).getByRole('button', {name: 'Save', exact: true}).click(); const status = await r; await editWin(a).waitFor({state: 'hidden', timeout: 8000}).catch(() => {}); return {status, open: await editWin(a).isVisible().catch(() => false)};
}
/** The page's own notices and the file requests the screens send, kept from sign-in on. */
async function watch(a) {
    a.sent = [];
    await a.page.context().addInitScript(() => { window.__u36n = []; const seen = new WeakSet(); const sweep = () => document.querySelectorAll('.app__notifications .pkpNotification, .ui-pnotify, .pkp_notification .notifySuccess, .pkp_notification .notifyError, .notifyFormError').forEach((e) => { const t = (e.innerText || '').trim(); if (t && !seen.has(e)) { seen.add(e); window.__u36n.push(t.slice(0, 250)); } }); new MutationObserver(sweep).observe(document, {subtree: true, childList: true, characterData: true, attributes: true}); });
    a.page.on('response', async (r) => { if (/manage-file-api|upload-file/.test(r.url()) && r.request().method() === 'POST') { const e = {op: (r.url().match(/(delete-file|cancel-file-upload|save-metadata|upload-file)/) || [''])[0], http: r.status()}; a.sent.push(e); try { const j = await r.json(); e.status = j.status; e.said = flat(typeof j.content === 'string' ? j.content : JSON.stringify(j.content), 140); } catch (x) { e.said = 'not JSON'; } } });
    return a;
}
const stored = (app, id) => sql(app, `select submission_file_id, file_stage, file_id, coalesce(genre_id::text,'-'), (select setting_value from submission_file_settings s where s.submission_file_id=f.submission_file_id and setting_name='name' limit 1) from submission_files f where submission_id=${Number(id)} order by 1`).split('\n').filter(Boolean);

const dates = (app, id) => sql(app, `select f.submission_file_id, coalesce((select setting_value from submission_file_settings s where s.submission_file_id=f.submission_file_id and setting_name='dateCreated' limit 1),'(none)') from submission_files f where submission_id=${Number(id)} order by 1`).split('\n').filter(Boolean);

module.exports = {...U28, T, flat, DIR, named, words, PEOPLE, journal, toReview, submission, wf, own, open, list, wrapper, upload, wiz, step1In, windowState, brief, look, pick, pickRevise, footButton, attach, stepIs, next, nameBox, typeName, leave, reload, row, menu, editWin, edit, save, watch, stored, dates, loc, outFile, idle};
