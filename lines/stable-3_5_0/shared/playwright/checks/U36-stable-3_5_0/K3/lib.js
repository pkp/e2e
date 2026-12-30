// U36 "Submission files" on stable-3_5_0, claim check chunk K3: helpers of k3.js (the entry script, which says how to
// run it). Built on ../K2/lib.js (the lists, the upload wizard, "Edit a file"); requiring either runs nothing. Here: files
// that carry their own mark, so that a download says whose bytes it holds; a file's "History" and the Activity Log read with
// their "Download" links pressed; a revision made and left; a galley's "Change File"; the round's text, tasks and emails.
const fs = require('fs');
const path = require('path');
const {idle, tag, sql} = require('../../../probe');
const L = require('../K2/lib');
const {fact, snap, sleep, flat, REPO, DIR, T, open, wf, list, wrapper, wiz, step1In, upload, pick, pickRevise, attach, next, typeName, footButton, leave, reload, row, menu, editWin, nameBox, save} = L;

const SUB = 'Submission Files', REV = 'Revisions Uploaded', PROD = 'Production Ready Files', FFR = 'Files for Review', DRAFT = 'Draft Files', COPY = 'Copyedited Files';

// ---------------------------------------------------------------------------------------------------- files with a mark
/** A copy of the fixture under `name`, its last line naming it (or `mark`): `markOf()` reads it back from a download. */
function doc(app, name, mark = name) {
    const ext = path.extname(name); const base = app.name === 'ops' ? 'preprint' : 'article';
    const src = path.join(REPO, 'lines/stable-3_5_0/apps', app.name, 'playwright/fixtures/files', ext === '.png' ? 'figure.png' : `${base}${ext}`);
    const dir = fs.mkdtempSync(path.join(DIR, 'd')); const p = path.join(dir, name);
    fs.writeFileSync(p, Buffer.concat([fs.readFileSync(src), Buffer.from(ext === '.html' ? `\n<!--U36K3:${mark}:END-->` : `\n%U36K3:${mark}:END\n`)])); return p;
}
const markOf = (p) => { const m = [...fs.readFileSync(p).toString('latin1').matchAll(/U36K3:(.*?):END/g)].pop(); return m ? m[1] : 'the seeded file'; };

/** Press something that downloads: the name it saves under, whose bytes it holds, or the page it opens instead. */
async function fetched(a, press) {
    const got = [], tabs = [], answers = []; const ctx = a.page.context(); const from = a.page.url();
    const onD = (d) => got.push(d), onP = (p) => { tabs.push(p); p.on('download', onD); }, onR = (r) => { if (/download/.test(r.url())) answers.push(r.status()); };
    a.page.on('download', onD); ctx.on('page', onP); ctx.on('response', onR);
    try {
        await press();
        for (let i = 0; i < 48 && !got.length; i++) { await sleep(250); if (a.page.url() !== from && i > 6) break; }
        if (got.length) { const p = await got[0].path().catch(() => null); return {savedAs: got[0].suggestedFilename(), holds: p ? markOf(p) : null, status: answers.pop()}; }
        const at = a.page.url() !== from ? a.page : tabs[0]; if (!at) return {nothing: true, status: answers.pop() || null};
        await at.waitForLoadState('load').catch(() => {}); return {opens: flat(await at.locator('body').innerText().catch(() => ''), 200) || '(an empty page)', title: await at.title().catch(() => null), status: answers.pop() || null, sameTab: at === a.page};
    } finally { a.page.off('download', onD); ctx.off('page', onP); ctx.off('response', onR); for (const t of tabs) await t.close().catch(() => {}); }
}
const pressName = (a, name, file) => fetched(a, () => row(a, name, file).locator('a').first().click());

// ---------------------------------------------------------------------------------------------------- History, Activity Log
const gridRows = (scope) => scope.locator('tr.gridRow').evaluateAll((r) => r.map((x) => { const t = [...x.querySelectorAll('td')].map((c) => c.innerText.replace(/\s+/g, ' ').trim()); return {user: t[1], event: t[2], arrow: !!x.querySelector('a.show_extras, a.hide_extras')}; }));
const said = (r) => `${r.user} | ${r.event}${r.arrow ? ' [>]' : ''}`;
/** Read a log window's rows; `downloads`: press each row's arrow and "Download". `reopen()` gives the window's locator. */
async function readRows(a, reopen, {downloads = false, label, only} = {}) {
    let w = await reopen(); await w.locator('tr.gridRow, tbody.empty').first().waitFor({timeout: 40000}).catch(() => {}); await idle(a.page); await sleep(500);
    const rows = await gridRows(w); if (label) await snap(a.page, label); const out = [];
    for (let i = 0; i < rows.length; i++) {
        const o = said(rows[i]); if (!downloads || !rows[i].arrow || (only && !only.test(rows[i].event))) { out.push(o); continue; }
        const r = w.locator('tr.gridRow').nth(i); await r.locator('a.show_extras').first().click(); await sleep(500);
        const link = r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: /Download/}).first();
        if (!(await link.isVisible().catch(() => false))) { out.push(`${o} => no "Download"`); continue; }
        const f = await fetched(a, () => link.click()); if (!f.sameTab) { await sleep(2600); await idle(a.page); } /* the link resets about two seconds after a download */ if (f.opens && label) await snap(a.page, `${label}-download-${i}`); out.push(`${o} => ${JSON.stringify(f)}`);
        if (f.sameTab) { w = await reopen(true); await w.locator('tr.gridRow').first().waitFor({timeout: 40000}); await idle(a.page); await sleep(500); }
    }
    return out;
}
const shut = async (a, w) => { await w.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {}); await sleep(900); await idle(a.page); };
/** A file's "More Information" › "History", from the workflow page at `url` (opened fresh). */
async function history(a, url, name, file, opts = {}) {
    const win = () => a.page.getByRole('dialog').filter({hasText: 'Information Center'}).last();
    const go = async () => { await open(a, url); await menu(a, name, file, 'More Information'); await win().waitFor({timeout: 30000}); return win(); };
    const r = await readRows(a, go, opts); await shut(a, win()); return r;
}
/** The submission's Activity Log, from the workflow page at `url` (opened fresh). */
async function activity(a, url, opts = {}) {
    const win = () => a.page.getByRole('dialog').filter({hasText: /Activity Log/}).filter({has: a.page.locator('[role=tab]')}).last();
    const go = async () => { await open(a, url); await a.page.locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Activity Log', exact: true}).first().click(); await win().waitFor({timeout: 30000}); return win(); };
    const r = await readRows(a, go, opts); await shut(a, win()); return r;
}
/** Every file of a submission as stored: its number, the stored file, the uploader, its name in each language. */
const kept = (app, id) => sql(app, `select f.submission_file_id, f.file_stage, f.file_id, (select username from users u where u.user_id=f.uploader_user_id), (select string_agg(coalesce(nullif(locale,''),'-')||'='||coalesce(setting_value,''), ', ' order by locale) from submission_file_settings s where s.submission_file_id=f.submission_file_id and setting_name='name') from submission_files f where submission_id=${Number(id)} order by 1`).split('\n').filter(Boolean);

// ---------------------------------------------------------------------------------------------------- the people
const PEOPLE = {
    mgr: ['Mira', 'Manager', 'manager'], mg2: ['Mona', 'Second', 'manager'], ed: ['Bert', 'Editor', 'editor'], pe: ['Pam', 'Production', 'productionEditor'], se: ['Sid', 'Section', 'sectionEditor'],
    fc: ['Fay', 'Funding', 'funding'], ce: ['Cora', 'Copy', 'copyeditor'], le: ['Leo', 'Layout', 'layoutEditor'], au: ['Ava', 'Author', 'author'],
};
async function journal(app, prefix, extra = {}) {
    const J = tag(`u36vk3${prefix}`); const u = {}, role = {}, users = []; const ops = app.name === 'ops';
    for (const [k, [g, f, r]] of Object.entries(PEOPLE)) { if (ops && !['manager', 'sectionEditor', 'author'].includes(r)) continue; u[k] = `${J}${k}`; role[k] = r; users.push({username: u[k], givenName: g, familyName: f, roles: [r]}); }
    const {context, ...rest} = extra; if (ops && !rest.sections) rest.sections = [{title: 'Preprints', abbrev: 'PRE'}];
    const c = await app.api.createContext({tag: J, context: {name: `U36 K3 ${J}`, acronym: 'U36K3', contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`, ...(context || {})}, users, ...rest});
    fact(`context ${prefix}`, {path: J, id: c.contextId}); return {J, id: c.contextId, u, role};
}

// ---------------------------------------------------------------------------------------------------- a new file, a revision
/** The wizard from step 1 (component chosen, or a file to revise) as far as `step`; `name` typed on step 2. */
async function walk(a, file, {revise, component, step = 3, name} = {}) {
    if (revise) await pickRevise(a, revise); else if (component) await pick(a, component);
    const up = await attach(a, file); if (step >= 2) { await next(a, 2); if (name) await typeName(a, wiz(a), name); } if (step >= 3) await next(a, 3); return up;
}
async function complete(a) { await footButton(a, 'Complete').click(); await wiz(a).waitFor({state: 'hidden', timeout: 15000}).catch(() => {}); await sleep(900); await idle(a.page); }
/** From the page at `url`: `list`'s "Upload", walked, then "Complete" or `way`. */
async function put(a, url, name, file, {way = 'Complete', ...o} = {}) { await open(a, url); await upload(a, name); await walk(a, file, {...o, step: way === 'Complete' ? 3 : o.step || 1}); if (way === 'Complete') await complete(a); else await leave(a, wiz(a), way); await reload(a); }
async function rename(a, url, name, from, to) { await open(a, url); await L.edit(a, name, from); await typeName(a, editWin(a), to); const r = await save(a); await reload(a); return r; }
/** Press "Cancel" in the open wizard; pressed again when it stayed. What was asked, sent and said, and the list. */
async function cancel(a, {label, read} = {}) {
    const n0 = a.sent.length; const o = {}; const once = async () => { const l = await leave(a, wiz(a), 'Cancel'); await sleep(l.open ? 2500 : 300); return {...l, open: await wiz(a).isVisible().catch(() => false)}; };
    o.first = await once(); if (o.first.open) { if (label) await snap(a.page, `${label}-stays`); o.windowSays = flat(await wiz(a).innerText(), 260); o.second = await once(); if (o.second.open) o.third = await once(); }
    o.sent = a.sent.slice(n0).map((s) => `${s.op} ${s.http} ${s.status}`); if (read) { o.now = await read(); if (label) await snap(a.page, `${label}-after`); o.reloadAsks = await reload(a); o.reloaded = await read(); } return o;
}
/** A second tab of the same person, as an actor of its own. */
async function tab(a) {
    const page = await a.page.context().newPage(); const b = {...a, page, dialogs: [], sent: [], answer: 'accept'};
    page.on('dialog', async (d) => { b.dialogs.push({type: d.type(), message: d.message()}); await (b.answer === 'accept' ? d.accept() : d.dismiss()).catch(() => {}); });
    return L.watch(b);
}

// ---------------------------------------------------------------------------------------------------- galleys
const galleys = (a) => a.page.locator('[data-cy="galley-manager"]').first();
async function openGalleys(a, id, at = wf) {
    const {WorkflowPage} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/pages/WorkflowPage.js'));
    await open(a, at(a, id)); const w = new WorkflowPage(a.page, a.ctx, a.app.name === 'ops' ? {labels: {publicationGroup: 'Preprint', publicationHeading: 'Preprint'}} : {});
    await (await w.revealPublicationEntry('Galleys')).click(); await galleys(a).locator('table').first().waitFor({timeout: 30000}); await idle(a.page); await sleep(500);
}
const galleyRow = (a, label) => galleys(a).locator('tbody tr').filter({hasText: label}).first();
async function changeFile(a, label) { await galleyRow(a, label).locator('button').last().click(); await sleep(300); const items = (await a.page.getByRole('menuitem').filter({visible: true}).allInnerTexts()).map((x) => flat(x)); await a.page.getByRole('menuitem', {name: 'Change File', exact: true}).click({timeout: 8000}); await sleep(800); await step1In(a); return items; }
async function newGalley(a, label) { await galleys(a).getByRole('button', {name: /Add galley/i}).first().click(); const g = a.page.getByRole('dialog').filter({has: a.page.locator('input[name="label"]')}).last(); await g.locator('input[name="label"]').waitFor({timeout: 20000}); await idle(a.page); await g.locator('input[name="label"]').fill(label); await g.getByRole('button', {name: 'Save', exact: true}).last().click(); await step1In(a); }
const serves = (a, label) => fetched(a, () => galleyRow(a, label).locator('a').first().click());

// ---------------------------------------------------------------------------------------------------- the round
/** The text the open round shows above its lists. */
const roundSays = (a) => a.page.evaluate(() => { const p = document.querySelector('[data-cy="workflow-primary-items"]'); if (!p) return null; const t = p.innerText.replace(/\s+/g, ' ').trim(); return t.slice(0, Math.min(400, (t.search(/Revisions Uploaded/) + 1) || 400)); });
/** The person's Tasks window, opened from the bell and closed. */
async function tasks(a, label) {
    await a.page.goto(a.app.url(`/index.php/${a.ctx}/dashboard/${/au$/.test(a.user) ? 'mySubmissions' : 'editorial'}`)); await idle(a.page);
    await a.page.getByRole('button', {name: /^Tasks/}).first().click(); const d = a.page.locator('[role="dialog"]:visible').last(); await d.waitFor({timeout: 20000}); await sleep(1500); await idle(a.page);
    if (label) await snap(a.page, label); const rows = (await d.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 200)); await d.getByRole('button', {name: 'Close', exact: true}).first().click().catch(() => {}); return rows;
}
/** Emails that reached each person since `since`. */
async function mails(app, j, since, keys = Object.keys(j.u)) { await sleep(2500); const o = {}; for (const k of keys) { const r = await app.mail._search({to: `${j.u[k]}@mail.test`, since}); if ((r.messages || []).length) o[k] = r.messages.map((m) => m.Subject); } return o; }
/** "Request Revisions" recorded on screen, no new round. */
async function requestRevisions(a, url) {
    await open(a, url); await a.page.getByRole('button', {name: 'Request Revisions', exact: true}).click(); const m = a.page.getByRole('dialog').filter({hasText: 'Require New Review Round'}); await m.getByRole('radio').first().waitFor({timeout: 30000});
    await m.getByRole('radio', {name: 'Revisions will not be subject to a new round of peer reviews.'}).check(); await m.getByRole('button', {name: 'Next', exact: true}).click(); const d = new L.P.DecisionPage(a.page); await a.page.waitForURL(/decision\/record/, {timeout: 45000}); await idle(a.page);
    for (let i = 0; i < 6; i++) { await d.awaitComposerLoaded(); if (await d.recordButton.isVisible()) break; await d.continueButton.click(); await idle(a.page); } await d.record(); await idle(a.page);
}

module.exports = {...L, SUB, REV, PROD, FFR, DRAFT, COPY, PEOPLE, journal, doc, markOf, fetched, pressName, history, activity, kept, walk, complete, put, rename, cancel, tab, galleys, openGalleys, galleyRow, changeFile, newGalley, serves, roundSays, tasks, mails, requestRevisions, shut};
