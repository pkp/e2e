// U46 "Galleys" on stable-3_5_0, claim check chunk K2: helpers of k2.js (the entry script, which says how to run it).
// Built on U36's K2 lib (the upload wizard, one browser per account, bookkeeping); requiring either runs nothing.
// Here: the "Galleys" page, the galley window read as data, and one action with everything the app answered it with.
const path = require('path');
const {idle, tag, loc} = require('../../../probe');
const U36 = require('../../U36-stable-3_5_0/K2/lib');
const {fact, snap, sleep, actor, REPO, flat, wiz} = U36;
const {WorkflowPage} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/pages/WorkflowPage.js'));

const {closeMenu} = require(path.join(REPO, 'lines/stable-3_5_0/shared/playwright/support/menus.js'));

const T = 30000;
const PEOPLE = {
    mgr: ['Mira', 'Manager', 'manager'], ed: ['Bert', 'Editor', 'editor'], pe: ['Pam', 'Production', 'productionEditor'],
    se: ['Sid', 'Section', 'sectionEditor'], le: ['Leo', 'Layout', 'layoutEditor'], au: ['Ava', 'Author', 'author'],
};
const OPS_ROLES = ['manager', 'sectionEditor', 'author'];
async function journal(app, prefix, extra = {}) {
    const J = tag(`u46vk2${prefix}`); const u = {}; const role = {}; const users = [];
    for (const [k, [g, f, r]] of Object.entries(PEOPLE)) {
        if (app.name === 'ops' && !OPS_ROLES.includes(r)) continue;
        u[k] = `${J}${k}`; role[k] = r; users.push({username: u[k], givenName: g, familyName: f, roles: [r]});
    }
    const {context, ...rest} = extra;
    if (app.name === 'ojs' && !rest.issues) rest.issues = [{volume: 1, number: 1, year: 2026, published: true}];
    // A preprint server's own section has no abstract word limit stored, and "Title & Abstract" answers 500 there.
    if (app.name === 'ops' && !rest.sections) rest.sections = [{title: 'Preprints', abbrev: 'PRE'}];
    const c = await app.api.createContext({tag: J, context: {name: `U46 K2 ${J}`, acronym: 'U46K2', contactName: 'Carla Contact', contactEmail: `${J}contact@mail.test`, ...(context || {})}, users, ...rest});
    fact(`context ${prefix}`, {path: J, id: c.contextId});
    return {J, id: c.contextId, u, role};
}
async function submission(app, j, key, spec = {}) {
    const {team = [], ...rest} = spec;
    const production = app.name === 'ojs' ? {decisions: ['skipExternalReview', 'sendToProduction']} : {};
    const r = await app.api.createSubmission({tag: `${j.J}${key}`.slice(0, 32), context: j.J, submitter: j.u.au, title: `Galleys ${key} ${j.J}`, ...production, participants: team.map((t) => { const [k, can] = [].concat(t); return {username: j.u[k], role: j.role[k], ...(can === undefined ? {} : {canChangeMetadata: can})}; }), ...rest});
    return {key, id: r.submissionId, publicationId: r.publicationId, galleys: r.galleys};
}

/** A browser signed in, with the app's own notices (top right), script errors and galley/file requests kept with their time. */
async function person(app, j, k) {
    const a = await actor(app, k ? (j.u[k] || k) : null, j.J);
    a.errs = []; a.sent = [];
    await a.page.context().addInitScript(() => {
        window.__k2 = []; const seen = new WeakSet();
        const sweep = () => document.querySelectorAll('.app__notifications .pkpNotification, .ui-pnotify').forEach((e) => {
            const t = (e.innerText || '').replace(/\s+/g, ' ').trim(); if (!t || seen.has(e)) return; seen.add(e);
            window.__k2.push({at: Date.now(), text: t.slice(0, 260), cls: (String(e.className).match(/--(\w+)/) || ['', ''])[1], red: getComputedStyle(e).borderColor || getComputedStyle(e).backgroundColor});
        });
        new MutationObserver(sweep).observe(document, {subtree: true, childList: true, characterData: true});
    });
    a.page.on('pageerror', (e) => a.errs.push({at: Date.now(), t: flat(`pageerror ${e.message}`, 200)}));
    a.page.on('console', (m) => { if (m.type() === 'error') a.errs.push({at: Date.now(), t: flat(`console ${m.text()}`, 200)}); });
    a.page.on('response', async (r) => {
        const op = (r.url().match(/(add-galley|update-galley|edit-galley|edit-galley-tab|delete-galley|start-wizard|upload-file|cancel-file-upload|delete-file|save-metadata|update-identifiers|fetchNotification)(\?|$)/) || [])[1];
        if (!op && r.status() < 400) return;
        const e = {at: Date.now(), op: op || r.url().replace(/^.*\/index\.php/, '').slice(0, 140), http: r.status(), method: r.request().method()};
        a.sent.push(e);
        if (op && r.request().method() === 'POST') { try { const x = await r.json(); e.status = x.status; if (typeof x.content === 'string' && !/</.test(x.content)) e.said = flat(x.content, 160); } catch (x) { e.said = 'not JSON'; } }
    });
    return a;
}
const notices = (a, t0 = 0) => a.page.evaluate((s) => (window.__k2 || []).filter((n) => n.at >= s).map((n) => `${n.cls}: ${n.text}`), t0).catch(() => ['(unreadable)']);

// ---------------------------------------------------------------------------------------------------- the page
const gm = (a) => a.page.locator('[data-cy="galley-manager"]').first();
const frame = (a) => new WorkflowPage(a.page, a.ctx, a.app.name === 'ops' ? {labels: {publicationGroup: 'Preprint', publicationHeading: 'Preprint'}} : {});
async function openGalleys(a, id, {author = false, lang = null} = {}) {
    await a.page.goto('about:blank');
    const base = `/index.php/${a.ctx}/${lang ? `${lang}/` : ''}dashboard/${author ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}`;
    await a.page.goto(a.app.url(`${base}&workflowMenuKey=publication_galleys`));
    await gm(a).locator('table').first().waitFor({timeout: 45000});
    await idle(a.page); await sleep(500);
}
/** The rows: cells, whether the label is a link, the icon's drawing (two icons that differ read differently), the row's buttons. */
const rows = (a) => a.page.evaluate(() => {
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const root = document.querySelector('[data-cy="galley-manager"]'); if (!root) return null;
    const hash = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };
    return [...root.querySelectorAll('tbody tr')].map((tr) => { const c = [...tr.querySelectorAll('td,th')]; const s = c[0] && c[0].querySelector('svg'); const l = tr.querySelector('a[href]'); return `${c.map((x) => f(x.innerText)).filter(Boolean).join(' | ')}${s ? ` icon:${hash(s.innerHTML)}` : ''}${l ? ' LINK' : ''}${tr.querySelectorAll('button').length ? ' menu' : ''}`; });
});
const rowOf = (a, label) => gm(a).locator('tbody tr').filter({has: a.page.locator('td').first().filter({hasText: new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)})}).first();
async function menu(a, label, item) {
    const r = rowOf(a, label); await r.waitFor({timeout: 20000}); await r.locator('button').filter({visible: true}).last().click(); await sleep(350);
    const items = (await a.page.getByRole('menuitem').filter({visible: true}).allInnerTexts()).map((x) => flat(x));
    if (!item) { await closeMenu(a.page); await sleep(250); return items; }
    await a.page.getByRole('menuitem', {name: item, exact: true}).click(); await sleep(400); await idle(a.page); return items;
}
const linkOf = async (a, label) => rowOf(a, label).locator('a[href]').first().getAttribute('href', {timeout: 3000}).catch(() => null);
/** What the label's link answers when the browser follows it: status, file name, or the page's words. */
async function serves(a, href) {
    if (!href) return null; const r = await a.page.request.get(href.startsWith('http') ? href : a.app.url(href)); const h = r.headers();
    return {http: r.status(), file: h['content-disposition'] || null, type: h['content-type'] || null, said: h['content-disposition'] ? null : flat(await r.text(), 200)};
}

// ---------------------------------------------------------------------------------------------------- the galley window
const form = (a) => a.page.locator('form[id$="GalleyForm"]:visible').last();
const win = (a) => a.page.locator('[role="dialog"]:visible').filter({has: a.page.locator('form[id$="GalleyForm"], [role=tab]')}).last();
const box = (a, name) => form(a).locator(`[name="${name}"]`);
async function formIn(a) { await box(a, 'label').waitFor({timeout: T}); await idle(a.page); await sleep(450); }
async function add(a) { await a.page.getByRole('button', {name: 'Add galley', exact: true}).click(); await formIn(a); }
async function edit(a, label, item = 'Edit') { const items = await menu(a, label, item); await formIn(a); return items; }
const topWin = (a) => a.page.locator('[role="dialog"]:visible').last();
const look = async (a, label) => {
    const s = await topWin(a).evaluate((d) => {
        const f = (s, n = 400) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n);
        const v = (e) => !!e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const form = [...d.querySelectorAll('form')].filter(v).pop();
        const fields = form ? [...form.querySelectorAll('input:not([type=hidden]):not([type=file]),select,textarea')].map((e) => {
            const l = (e.closest('label') || [...(e.labels || [])].pop()); const sec = e.closest('.section');
            return `${e.name}${v(e) ? '' : ' (not in view)'}=${e.type === 'checkbox' ? e.checked : JSON.stringify(e.tagName === 'SELECT' ? f((e.selectedOptions[0] || {}).text) : e.value)}${e.disabled ? ' GREYED' : ''}${e.tagName === 'SELECT' ? ` of [${[...e.options].map((o) => f(o.text)).join('; ')}]` : ''} label "${f(l && l.innerText, 120)}" section "${f(sec && v(sec) && (sec.querySelector('legend,label') || {}).innerText, 60)}"${e.required || /required/.test(e.className) ? ' required' : ''}`;
        }) : [];
        return {title: f((d.querySelector('h1') || {}).innerText), tabs: [...d.querySelectorAll('[role=tab]')].filter(v).map((t) => `${f(t.innerText)}${t.getAttribute('aria-selected') === 'true' ? '*' : ''}`), form: form && form.id, fields,
            errors: [...d.querySelectorAll('label.error,.pkpFieldError,.pkp_form_error,.notifyFormError,.pkp_notification')].filter(v).map((e) => f(e.innerText)).filter(Boolean),
            buttons: [...d.querySelectorAll('button,a')].filter(v).map((b) => `${f(b.innerText || b.getAttribute('aria-label'), 50)}${b.disabled ? ' (greyed)' : ''}`).filter(Boolean),
            dependent: [...d.querySelectorAll('[id^="dependentFilesGridDiv"]')].filter(v).map((e) => f(e.innerText, 300)), text: f(form ? form.innerText : d.innerText, 900)};
    }).catch((e) => ({none: flat(e.message, 200)}));
    if (label) await snap(a.page, label); return s;
};
/** Type with keys, the box emptied first; `out`: the caret leaves by Tab. */
async function type(a, name, text, {out = true} = {}) {
    const b = box(a, name); await b.click(); await a.page.keyboard.press('Control+a'); await a.page.keyboard.press('Delete'); if (text) await a.page.keyboard.type(text, {delay: 4}); await sleep(120);
    if (out) { await a.page.keyboard.press('Tab'); await sleep(250); }
}
async function remote(a, on) { const b = box(a, 'remotelyHostedContent'); if ((await b.isChecked()) !== on) await b.click(); await sleep(350); }

// ---------------------------------------------------------------------------------------------------- one action
/** Run `fn`, let the page settle and say what followed: questions, notices, requests, script errors, windows, rows. */
async function act(a, fn, {answer = 'accept', wait = 1500, label} = {}) {
    const t0 = Date.now(); const d0 = a.dialogs.length; a.answer = answer; let failed;
    try { await fn(); } catch (e) { failed = flat(e.message, 250); }
    await sleep(wait); await idle(a.page); await sleep(300); a.answer = 'accept';
    const o = {asked: a.dialogs.slice(d0).map((d) => `${d.type}: ${d.message}`), notices: await notices(a, t0), sent: a.sent.filter((x) => x.at >= t0).map((x) => `${x.method} ${x.op} ${x.http}${x.status === undefined ? '' : ` status=${x.status}`}${x.said ? ` "${x.said}"` : ''}`),
        errs: a.errs.filter((x) => x.at >= t0).map((x) => x.t), window: await form(a).isVisible().catch(() => false), wizard: await wiz(a).isVisible().catch(() => false), rows: await rows(a).catch(() => null)};
    if (failed) o.failed = failed; if (label) await snap(a.page, label); return o;
}
const press = {
    save: (a) => form(a).getByRole('button', {name: 'Save', exact: true}).last().click(),
    cancel: (a) => form(a).getByRole('link', {name: 'Cancel', exact: true}).last().click(),
    close: (a) => topWin(a).getByRole('button', {name: 'Close', exact: true}).first().click(),
    escape: (a) => a.page.keyboard.press('Escape'),
    beside: (a) => a.page.mouse.click(5, 450),
    tab: (a, name) => topWin(a).getByRole('tab', {name, exact: true}).click(),
};
const save = (a, label) => act(a, () => press.save(a), {wait: 2600, label});
/** The wizard on screen as data (after a "Save"), then closed by one way. */
async function wizard(a, label) { if (!(await wiz(a).isVisible().catch(() => false))) return null; await wiz(a).locator('input[type="file"]').first().waitFor({state: 'attached', timeout: T}).catch(() => {}); await idle(a.page); await sleep(400); const s = U36.brief(await U36.windowState(wiz(a))); if (label) await snap(a.page, label); return s; }
const wizCancel = (a, label) => act(a, () => wiz(a).getByRole('link', {name: 'Cancel', exact: true}).last().click(), {wait: 2200, label});
const wizClose = (a, label) => act(a, () => wiz(a).getByRole('button', {name: 'Close', exact: true}).first().click(), {wait: 2200, label});
async function uploadAll(a, file, component) {
    await wiz(a).locator('input[type="file"]').first().waitFor({state: 'attached', timeout: T}); await idle(a.page);
    if (component) await U36.pick(a, component); await U36.attach(a, file); await U36.next(a, 2); await U36.next(a, 3);
    return act(a, () => U36.footButton(a, 'Complete').click(), {wait: 2200});
}
const dash = (a) => act(a, async () => { await a.page.goto(a.app.url(`/index.php/${a.ctx}/dashboard/editorial`)); await idle(a.page); }, {wait: 1800});
const reload = (a) => act(a, async () => { await a.page.reload(); await gm(a).locator('table').first().waitFor({timeout: 45000}).catch(() => {}); await idle(a.page); }, {wait: 1500});

// ---------------------------------------------------------------------------------------------------- readers
/** A signed-out reader's landing page, one galley link pressed; anything off the server is answered by a stub page. */
async function reader(app, j, id, label, shotName) {
    const a = await person(app, j, null); const off = [];
    await a.page.context().route((u) => /^https?:/.test(u.href) && !u.href.startsWith(app.baseURL), (r) => { off.push(r.request().url()); return r.fulfill({status: 200, contentType: 'text/html', body: '<title>Elsewhere</title><h1>Elsewhere</h1>'}); });
    await a.page.goto(app.url(`/index.php/${j.J}/${app.name === 'ops' ? 'preprint' : 'article'}/view/${id}`)); await idle(a.page);
    const links = await a.page.locator('a.obj_galley_link').evaluateAll((e) => e.map((x) => `${x.innerText.replace(/\s+/g, ' ').trim()} → ${x.getAttribute('href')}`)); off.length = 0;
    const o = {links}; const l = a.page.locator('a.obj_galley_link').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).first();
    if (await l.count()) {
        const chain = []; a.page.on('response', (r) => { if (r.request().isNavigationRequest()) chain.push(`${r.status()} ${r.url().replace(app.baseURL, '')}`); });
        await l.click(); await sleep(1800); await idle(a.page).catch(() => {});
        Object.assign(o, {chain, off: off.filter((x) => !/\.(css|js|woff2?|ico)|fonts/.test(x)), url: a.page.url().replace(app.baseURL, ''), title: await a.page.title(), h1: await a.page.locator('h1').allInnerTexts()});
    }
    await snap(a.page, shotName); await U36.closeActor(a); return o;
}

module.exports = {...U36, T, journal, submission, person, notices, gm, frame, openGalleys, rows, rowOf, menu, linkOf, serves, form, win, topWin, box, formIn, add, edit, look, type, remote, act, press, save, wizard, wizCancel, wizClose, uploadAll, dash, reload, reader, loc};
