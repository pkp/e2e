// U46 "Galleys" on stable-3_5_0, claim check chunk K4: helpers of k4.js (the entry script, which says how to run it).
// Built on ../K2/lib.js (one browser per account, the "Galleys" page, the galley window, the upload wizard); requiring
// either runs nothing. Here: scratch contexts, publishing, versions, the Activity Log, the reader's side, the app lock.
const path = require('path');
const {spawn} = require('child_process');
const {tag, sql} = require('../../../probe');
const L = require('../K2/lib');
const {fact, sleep, idle, flat, gm, openGalleys, rows, rowOf, menu, linkOf, add, edit, type, remote, act, save, press, wizard, uploadAll, wiz, words} = L;
const ROOT = path.join(__dirname, '../../../../../../..');

// ---- the slot's shared app lock, given up between screens (as in shared/playwright/checks/U10/I1230/i1230.js)
const HOLD = 150; const lock = {holder: null, since: 0, app: null, off: false};
const take = () => new Promise((ok, no) => { if (lock.holder || lock.off) return ok(); const h = spawn('bin/app-lock.sh', ['shared', lock.app, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']}); h.on('error', no); h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { lock.holder = h; lock.since = Date.now(); ok(); } }); });
const give = () => new Promise((ok) => { if (!lock.holder) return ok(); const h = lock.holder; lock.holder = null; h.on('exit', () => ok()); h.stdin.end(); });
const snap = async (page, name) => { const s = await L.snap(page, name); if (lock.holder && Date.now() - lock.since > HOLD * 1000) { await give(); await take(); } return s; };

const PEOPLE = {
    mgr: ['Mira', 'Manager', 'manager'], ed: ['Bert', 'Editor', 'editor'], pe: ['Pam', 'Production', 'productionEditor'], se: ['Sid', 'Section', 'sectionEditor'], sn: ['Sue', 'Second', 'sectionEditor'],
    ge: ['Gus', 'Guest', 'guestEditor'], le: ['Leo', 'Layout', 'layoutEditor'], au: ['Ava', 'Author', 'author'], rd: ['Rosa', 'Reader', 'reader'],
};
const YEAR = 2026;
async function journal(app, prefix, extra = {}, keys = ['mgr', 'au']) {
    const isOJS = app.name === 'ojs'; const J = tag(`u46vk4${prefix}`); const u = {}; const role = {}; const {context, ...rest} = extra;
    const has = keys.filter((k) => isOJS || !['ed', 'pe', 'ge', 'le'].includes(k));
    const users = has.map((k) => { const [g, n, r] = PEOPLE[k]; u[k] = `${J}${k}`; role[k] = r; return {username: u[k], givenName: g, familyName: n, roles: [r]}; });
    if (isOJS && !rest.issues) rest.issues = [{volume: 1, number: 1, year: YEAR, published: true}, {volume: 2, number: 1, year: YEAR + 1, published: false}];
    if (!rest.sections) rest.sections = [{title: isOJS ? 'Articles' : 'Preprints', abbrev: isOJS ? 'ART' : 'PRE', wordCount: 0}];
    const c = await app.api.createContext({tag: J, context: {name: `U46 K4 ${J}`, acronym: 'U46K4', contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`, ...(context || {})}, users, ...rest});
    fact(`context ${prefix}`, {path: J, id: c.contextId}); return {J, id: c.contextId, u, role, has};
}
async function sub(app, j, key, spec = {}) {
    const {team = [], ...rest} = spec; const isOJS = app.name === 'ojs';
    const r = await app.api.createSubmission({tag: `${j.J}${key}`.slice(0, 32), context: j.J, submitter: j.u.au, title: `Galleys ${key} ${j.J}`, ...(isOJS ? {decisions: ['skipExternalReview', 'sendToProduction']} : {}), ...(isOJS && rest.published ? {issue: {volume: 1, number: 1, year: YEAR}} : {}),
        participants: team.filter((t) => j.has.includes([].concat(t)[0])).map((t) => { const [k, can] = [].concat(t); return {username: j.u[k], role: j.role[k], ...(can === undefined ? {} : {canChangeMetadata: can})}; }), ...rest});
    return {key, id: r.submissionId, publicationId: r.publicationId, galleys: r.galleys};
}

// ---------------------------------------------------------------------------------------------------- the workflow
const region = (a, n) => a.page.locator(`[data-cy="workflow-${n}"]`).first();
const top = (a) => a.page.getByRole('dialog').last();
const dlg = (a) => a.page.locator('[data-cy="dialog"]').last();
async function ta(a, id) {
    await a.page.goto('about:blank'); await a.page.goto(a.app.url(`/index.php/${a.ctx}/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=publication_titleAbstract`));
    await region(a, 'controls-right').getByRole('button').first().waitFor({timeout: 45000}); await idle(a.page); await sleep(600);
}
const controls = async (a) => (await region(a, 'controls-right').getByRole('button').allInnerTexts()).map((x) => flat(x));
const left = async (a) => flat(await region(a, 'controls-left').innerText().catch(() => ''), 200);
/** The version shown published on screen: an issue chosen when the window asks for one, then the last window's button. */
async function publish(a, id, label, {issue = 'Vol. 1'} = {}) {
    await ta(a, id); const o = {offered: await controls(a)}; const name = o.offered.find((x) => /^(Schedule For Publication|Publish|Post)$/.test(x)); if (!name) return {...o, none: true};
    const go = async () => { await region(a, 'controls-right').getByRole('button', {name, exact: true}).click(); await sleep(1500); await idle(a.page); await sleep(700); }; await go();
    const s = a.page.locator('select[name="issueId"]:visible').last();
    if (await s.count()) {
        const v = await s.locator('option').evaluateAll((e, x) => (e.find((i) => i.textContent.includes(x)) || {}).value, issue); await s.selectOption(v); await sleep(300); await top(a).locator('.pkpFormPage__footer button').last().click(); await sleep(2200); await idle(a.page); await sleep(500);
        if (!(await a.page.locator('.pkpWorkflow__publishModal .pkpFormPage__footer button').count())) { await ta(a, id); await go(); }
    }
    const w = a.page.locator('.pkpWorkflow__publishModal').last(); await w.waitFor({timeout: 20000}); o.window = flat(await w.innerText(), 300); await snap(a.page, `${label}-window`);
    const r = await act(a, () => w.locator('.pkpFormPage__footer button').last().click(), {wait: 2800}); o.errs = r.errs; o.left = await left(a); o.now = await controls(a); await snap(a.page, `${label}-done`); return o;
}
/** "Create New Version": the question read, "Yes" pressed, what the panel shows then. */
async function newVersion(a, id, label) {
    await ta(a, id); await region(a, 'controls-right').getByRole('button', {name: 'Create New Version', exact: true}).click(); await dlg(a).waitFor({timeout: 15000}); await sleep(400);
    const o = {asks: flat(await dlg(a).innerText(), 300), buttons: (await dlg(a).getByRole('button').allInnerTexts()).map((x) => flat(x))}; if (label) await snap(a.page, `${label}-ask`);
    const r = await act(a, () => dlg(a).getByRole('button', {name: 'Yes', exact: true}).click(), {wait: 3500}); o.sent = r.sent; o.errs = r.errs; o.notices = r.notices; if (label) await snap(a.page, `${label}-made`); return o;
}
async function choose(a, n) { await region(a, 'controls-left').getByRole('button', {name: 'All Versions', exact: true}).click(); await sleep(400); await a.page.locator('[role="menuitem"]:visible').filter({hasText: new RegExp(`^\\s*Version ${n}:`)}).click(); await sleep(1000); await idle(a.page); await sleep(600); }
/** The "Galleys" page of version `n` (none: the version the page opens on). */
async function galleys(a, id, n) { await openGalleys(a, id); if (n) await choose(a, n); return left(a); }
/** The "Activity Log" lines, oldest last, as shown. */
async function log(a, id, label) {
    await ta(a, id); await a.page.locator('[data-cy="sidemodal-header"]').first().getByRole('button', {name: 'Activity Log', exact: true}).click(); await a.page.locator('[role="dialog"] tr.gridRow').first().waitFor({timeout: 60000}); await idle(a.page); await sleep(700);
    if (label) await snap(a.page, label); return (await a.page.locator('[role="dialog"] tr.gridRow').allInnerTexts()).map((x) => flat(x, 260));
}
const gained = (before, after) => { const l = [...before]; return after.filter((x) => { const i = l.indexOf(x); if (i < 0) return true; l.splice(i, 1); return false; }); };

// ---------------------------------------------------------------------------------------------------- the page's actions
const names = async (a) => (await rows(a) || []).map((x) => x.split(' | ')[0].replace(/ (icon:\S+|LINK|menu).*$/, ''));
const list = async (a) => (await rows(a) || []).map((x) => x.replace(/ icon:\S+/, ' icon'));
const short = (r) => ({asked: r.asked, notices: r.notices, sent: r.sent, ...(r.errs && r.errs.length ? {errs: r.errs} : {}), ...(r.window ? {window: true} : {}), ...(r.wizard ? {wizard: true} : {}), list: (r.rows || []).map((x) => x.replace(/ icon:\S+/, ' icon')), ...(r.failed ? {failed: r.failed} : {})});
const above = async (a) => (await gm(a).getByRole('button', {name: /^(Order|Save Order|Add galley)$/}).allInnerTexts()).map((x) => flat(x));
/** The page as offered: the buttons and every row's menu. */
async function offered(a) { const o = {buttons: (await a.page.locator('[data-cy="workflow-primary-items"]').getByRole('button', {name: /^(Order|Save Order|Add galley)$/}).allInnerTexts()).map((x) => flat(x)), rows: await list(a), menus: {}}; for (const n of await names(a)) o.menus[n] = (await rowOf(a, n).locator('button').count()) ? await menu(a, n) : 'no button'; return o; }
async function changeFile(a, label, file, name) { await menu(a, label, 'Change File'); const w = await wizard(a, name); const r = short(await uploadAll(a, file, null)); return {wizard: w && {title: w.title, revise: w.revise, component: w.component, foot: w.foot}, ...r}; }
async function rename(a, from, to) { await edit(a, from); await type(a, 'label', to); return short(await save(a)); }
async function addFile(a, label, file, component) { await add(a); await type(a, 'label', label); await save(a); await wizard(a); return short(await uploadAll(a, file, component || words(a.app).main)); }
async function addBare(a, label) { await add(a); await type(a, 'label', label); await save(a); await wizard(a); return short(await L.wizClose(a)); }
const delDlg = (a) => a.page.getByRole('dialog').filter({hasText: 'Are you sure you wish to delete this item?'}).last();
async function del(a, label, name) { await menu(a, label, 'Delete'); await delDlg(a).waitFor({timeout: 15000}); await sleep(300); const r = await act(a, () => delDlg(a).getByRole('button', {name: 'OK', exact: true}).click(), {wait: 2200}); const o = {...short(r), over: flat(await a.page.locator('[role="dialog"]:visible').last().locator('h1,h2').first().innerText().catch(() => ''), 80)}; if (name) await snap(a.page, name); return o; }
const order = {
    start: async (a) => { await gm(a).getByRole('button', {name: 'Order', exact: true}).click(); await sleep(450); },
    save: async (a) => short(await act(a, () => gm(a).getByRole('button', {name: 'Save Order', exact: true}).click(), {wait: 2200})),
    down: async (a, n) => { await gm(a).locator('tbody tr').nth(n).locator('button').nth(1).click(); await sleep(300); return names(a); },
    /** The rows put in the order `want` with the up arrows, then "Save Order". */
    set: async (a, want) => { await order.start(a); for (let i = 0; i < want.length; i++) for (let k = (await names(a)).indexOf(want[i]); k > i; k--) { await gm(a).locator('tbody tr').nth(k).locator('button').nth(0).click(); await sleep(250); } return order.save(a); },
};
/** A dependent file added in the galley's open "Edit" window; the list then. */
const depGrid = (a) => a.page.locator('form[id$="GalleyForm"] [id^="dependentFilesGridDiv"]').first();
async function dependents(a) { await depGrid(a).locator('a').first().waitFor({timeout: 25000}).catch(() => {}); await idle(a.page); await sleep(700); return depGrid(a).evaluate((d) => ({text: d.innerText.replace(/\s+/g, ' ').trim().slice(0, 300), files: [...d.querySelectorAll('a[href*="download-file"], a.pkp_linkaction_downloadFile')].map((x) => `${x.innerText.trim()} -> ${(x.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`)})).catch(() => null); }
async function addDependent(a, file, component) { await dependents(a); await depGrid(a).locator('a').filter({hasText: /^\s*Upload File\s*$/}).first().click(); await wiz(a).locator('input[type=file]').first().waitFor({state: 'attached', timeout: 20000}); await sleep(400); const r = short(await uploadAll(a, file, component)); await sleep(800); return {sent: r.sent, list: await dependents(a)}; }
async function delDependent(a, name) {
    await dependents(a); const r = depGrid(a).locator('tr.gridRow').filter({hasText: name}).first(); await r.locator('a.show_extras').click(); await sleep(600); await depGrid(a).locator('tr.row_controls a').filter({visible: true, hasText: /^\s*Delete\s*$/}).first().click(); await sleep(900);
    const x = await act(a, () => top(a).getByRole('button', {name: 'OK', exact: true}).last().click(), {wait: 2200}); return {sent: x.sent, asked: x.asked, list: await dependents(a)};
}

// ---------------------------------------------------------------------------------------------------- the reader's side
const landingUrl = (a, id, {version, lang} = {}) => a.app.url(`/index.php/${a.ctx}/${lang ? `${lang}/` : ''}${a.app.name === 'ops' ? 'preprint' : 'article'}/view/${id}${version ? `/version/${version}` : ''}`);
/** The item's page: status and its galley links, label → address. */
async function landing(a, id, o = {}) {
    await a.page.goto('about:blank'); const r = await a.page.goto(landingUrl(a, id, o)); await idle(a.page); if (o.snap) await snap(a.page, o.snap);
    const links = await a.page.locator('a.obj_galley_link, a.obj_galley_link_supplementary').evaluateAll((e) => e.map((x) => ({label: x.innerText.replace(/\s+/g, ' ').trim(), href: x.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''), extra: /supplementary/.test(x.className)})));
    return {status: r.status(), url: a.page.url().replace(a.app.baseURL, ''), links, ...(links.length ? {} : {says: flat(await a.page.locator('main, body').first().innerText().catch(() => ''), 160)})};
}
/** What a browser holds for an address after its own cache had its say: type, size, a fingerprint and the made-up words. */
const grab = (a, href) => a.page.evaluate(async (u) => {
    const r = await fetch(u); const b = await r.arrayBuffer(); const h = [...new Uint8Array(await crypto.subtle.digest('SHA-1', b))].slice(0, 5).map((x) => x.toString(16).padStart(2, '0')).join(''); const t = new TextDecoder('latin1').decode(b);
    return {http: r.status, type: r.headers.get('content-type'), name: r.headers.get('content-disposition'), size: b.byteLength, sha: h, words: [...new Set(t.match(/\bzq[a-z]+/g) || [])], small: /A small HTML file/.test(t)};
}, href.startsWith('http') ? href : a.app.url(href)).catch((e) => ({failed: flat(e.message, 160)}));
const said = (g) => (g.failed ? `failed: ${g.failed}` : `${g.http} ${(g.type || '').split(';')[0]} ${g.size}b ${g.sha}${g.words.length ? ` [${g.words.join(',')}]` : ''}${g.small ? ' [seeded text]' : ''}${g.name ? ` ${g.name}` : ''}`);
/** A galley link of the item's page pressed: where it leads, the text or the file, its pictures. */
async function openGalley(a, id, label, o = {}) {
    const l = await landing(a, id, {version: o.version, lang: o.lang}); const link = a.page.locator('a.obj_galley_link, a.obj_galley_link_supplementary').filter({hasText: new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)}).first(); if (!(await link.count())) return {noLink: label, links: l.links.map((x) => x.label), status: l.status};
    const down = a.page.waitForEvent('download', {timeout: 6000}).then((d) => d.suggestedFilename()).catch(() => null); const chain = []; const on = (r) => { if (r.request().isNavigationRequest()) chain.push(`${r.status()} ${r.url().replace(a.app.baseURL, '')}`); }; a.page.on('response', on);
    await link.click(); await sleep(1500); await idle(a.page).catch(() => {}); const file = (await a.page.locator('iframe[name="htmlFrame"], iframe').count().catch(() => 0)) ? null : await down; a.page.off('response', on);
    const r = {url: a.page.url().replace(a.app.baseURL, ''), chain, file}; const f = a.page.locator('iframe[name="htmlFrame"]');
    if (await f.count()) { const fr = f.contentFrame(); r.text = flat(await fr.locator('body').innerText().catch(() => null), 220); r.pictures = await fr.locator('img').evaluateAll((e) => e.map((x) => `${x.naturalWidth}px ${x.getAttribute('src').replace(/^https?:\/\/[^/]+/, '')}`)).catch(() => null); r.styles = await fr.locator('link[rel=stylesheet]').evaluateAll((e) => e.map((x) => `${x.sheet ? 'loaded' : 'not loaded'} ${x.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`)).catch(() => null); r.notice = flat(await a.page.locator('.galley_view_notice').innerText().catch(() => null), 200); }
    else { const h = await a.page.locator('a.download').first().getAttribute('href', {timeout: 2500}).catch(() => null); if (h) { r.download = h.replace(/^https?:\/\/[^/]+/, ''); r.holds = said(await grab(a, h)); } }
    if (o.snap) await snap(a.page, o.snap); return r;
}
/** The same file read without a page: an address of the reader's side or a row's link. */
const files = async (a, map) => { const o = {}; for (const [k, h] of Object.entries(map)) o[k] = h ? said(await grab(a, h)) : 'no link'; return o; };
/** Every row's link on the "Galleys" page shown. */
async function links(a) { const o = {}; for (const n of await names(a)) o[n] = await linkOf(a, n); return o; }
const stored = (app, id) => sql(app, `select p.version, p.status, g.galley_id, g.label, g.locale, g.seq, coalesce(g.url_path,'-'), coalesce(g.remote_url,'-'), coalesce(g.submission_file_id::text,'-'), coalesce(f.file_id::text,'-') from publication_galleys g join publications p on p.publication_id=g.publication_id left join submission_files f on f.submission_file_id=g.submission_file_id where p.submission_id=${Number(id)} order by p.version, g.seq, g.galley_id`).split('\n').filter(Boolean);
const pubOf = (app, id, n) => sql(app, `select publication_id from publications where submission_id=${Number(id)} and version=${Number(n)}`).split('\n')[0];

module.exports = {...L, ROOT, YEAR, lock, take, give, snap, journal, sub, region, top, ta, controls, left, publish, newVersion, choose, galleys, log, gained, names, list, short, above, offered, changeFile, rename, addFile, addBare, del, order, depGrid, dependents, addDependent, delDependent, landing, landingUrl, grab, said, openGalley, files, links, stored, pubOf};
