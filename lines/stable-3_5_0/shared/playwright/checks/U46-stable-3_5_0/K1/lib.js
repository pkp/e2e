// U46 "Galleys" on stable-3_5_0, claim check chunk K1: helpers of k1.js (the entry script, which says how to run it).
// The bookkeeping (one browser a part, the shared app lock given up between screens) is cut from U40's K1. Here: the
// "Galleys" page, a row's menu, the galley window, the upload wizard and the delete dialog read as data, and one named
// control pressed at a time. Rows and windows are found by CSS: role queries lose the workflow panel for a moment after a
// window has closed. Nothing is asserted.
const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');
const {spawn} = require('child_process');
const {launch, signIn, screen, shot, record, idle, tag, sql} = require('../../../probe');

const LINE = path.join(__dirname, '../../../../..');
const ROOT = path.join(LINE, '../..');
const T = 45_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 300) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');

// ---- the slot's shared app lock, given up between screens
const HOLD = 150;
let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const breathe = async () => { if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } };

/** The workflow panel and its "Galleys" list as data; `over`: the windows and dialogs standing on it. */
const pageRead = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const t = (e) => (e ? (e.innerText || '').trim().replace(/\s+/g, ' ') : null);
    const nm = (b) => t(b) || b.getAttribute('aria-label') || '(no name)';
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const over = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => t(d).slice(0, 400));
    if (!root) return {panel: false, over, body: t(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => nm(b) + (b.disabled ? ' (greyed)' : '')) : null);
    const menu = {}; let g = '(none)';
    for (const a of root.querySelectorAll('nav a')) { const x = (a.textContent || '').trim().replace(/\s+/g, ' '); if (!/!px-(7|9|10|12)\b/.test(a.className)) { g = x; menu[g] = []; } else (menu[g] = menu[g] || []).push(x + (/bg-selection-dark/.test(a.className) ? '*' : '')); }
    const prim = q('primary-items'); const gm = root.querySelector('[data-cy="galley-manager"]'); const table = gm && (gm.matches('table') ? gm : gm.querySelector('table'));
    const inTable = (b) => table && table.contains(b);
    const rows = table ? [...table.querySelectorAll('tbody tr')].map((r) => {
        const td = [...r.querySelectorAll('td, th')]; const a = td[0] && td[0].querySelector('a[href]'); const svg = td[0] && td[0].querySelector('svg');
        return {name: t(td[0]), lang: td.length > 1 ? t(td[1]) : null, link: a ? a.getAttribute('href') : null, icon: svg ? (svg.getAttribute('data-icon') || svg.getAttribute('class') || '').slice(0, 80) + `#${[...svg.querySelectorAll('path')].map((p) => (p.getAttribute('d') || '').length).join(',')}` : null, buttons: [...r.querySelectorAll('button')].filter(vis).map((b) => nm(b) + (b.disabled ? ' (greyed)' : ''))};
    }) : null;
    const outside = prim ? [...prim.querySelectorAll('button')].filter((b) => vis(b) && !inTable(b)) : [];
    const y = table ? table.getBoundingClientRect() : null;
    return {
        panel: true, header: t(header).slice(0, 160), heading: t(root.querySelector('.pkp-modal-scroll-container h2')), menu, left: t(q('controls-left')), right: btns(q('controls-right')),
        above: y ? outside.filter((b) => b.getBoundingClientRect().top < y.top).map(nm) : null, below: y ? outside.filter((b) => b.getBoundingClientRect().top >= y.bottom - 2).map(nm) : null,
        columns: table ? [...table.querySelectorAll('thead th')].map(t) : null, rows, noAccess: /You don't currently have access to that stage of the workflow\./.test(t(root) || ''), primary: prim ? t(prim).slice(0, 300) : null, over,
    };
}).catch((e) => ({error: String(e.message).slice(0, 200)}));
/** The short form kept in the facts: "PDF · English · link · [More Actions]". */
const brief = (r) => (r && r.rows ? {heading: r.heading, left: r.left, above: r.above, rows: r.rows.map((x) => [x.name, x.lang, x.link ? 'link' : 'plain', `[${x.buttons.join(', ')}]`].filter((y) => y !== null).join(' · ')), below: r.below, ...(r.over && r.over.length ? {over: r.over} : {})} : {heading: r && r.heading, noList: true, noAccess: r && r.noAccess, menu: r && r.menu, primary: r && r.primary, over: r && r.over, body: r && r.body});

/** A window (the galley's, the upload wizard) as data. */
const windowRead = (loc) => loc.evaluate((d) => {
    const t = (e, n = 300) => (e ? (e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, n) : null);
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const tabs = [...d.querySelectorAll('[role=tab]')].filter(vis).map((x) => `${t(x)}${x.getAttribute('aria-selected') === 'true' ? '*' : ''}`);
    const fields = [...d.querySelectorAll('input:not([type=hidden]):not([type=file]), select, textarea')].filter((e) => vis(e) && e.name).map((e) => `${e.name}=${e.type === 'checkbox' || e.type === 'radio' ? e.checked : JSON.stringify(e.tagName === 'SELECT' ? (e.selectedOptions[0] || {}).text : e.value)}${e.disabled ? ' (greyed)' : ''}${e.readOnly ? ' (readonly)' : ''}`);
    const buttons = [...d.querySelectorAll('button, a')].filter(vis).map((b) => `${t(b, 60) || b.getAttribute('aria-label') || ''}${b.disabled ? ' (greyed)' : ''}`).filter((x) => x && x !== ' (greyed)');
    const errors = [...d.querySelectorAll('label.error, .pkp_form_error, .notifyFormError, .sub_label.error')].filter(vis).map((e) => t(e)).filter(Boolean);
    const dep = [...d.querySelectorAll('[id^="dependentFilesGridDiv"], [id*="ependentFiles"]')].filter(vis)[0];
    return {title: t(d.querySelector('h1, h2')), tabs, fields, buttons, errors, dependent: dep ? {loading: !!dep.querySelector('.pkp_loading, .pkp_spinner'), text: t(dep, 500)} : null, text: t(d, 900)};
}).catch((e) => ({gone: flat(e.message, 120)}));

/** Everything a part needs, bound to one app. `part(name, fn)` runs `fn(k)` in a browser of its own. */
function make(app, {PARTS, STEP, prefix}) {
    appName = app.name;
    const isOJS = app.name === 'ojs', isOPS = app.name === 'ops', isOMP = app.name === 'omp';
    const RUN = process.env.PROBE_RUN || 'r0';
    const {ParticipantsPanel, RoleOptionsForm} = require(path.join(LINE, 'shared/playwright/pages/StageParticipantsPages.js'));
    const base = isOPS ? 'preprint' : 'article';
    const PROD = 'workflow_5';
    const toProd = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'u46vk1-'));
    /** A fixture under another name: what the uploader calls the file on their computer. */
    const file = (name, from) => { const src = from || {'.html': `${base}.html`, '.png': 'figure.png', '.pdf': `${base}.pdf`}[path.extname(name)]; const p = path.join(DIR, name); fs.copyFileSync(path.join(LINE, 'apps', app.name, 'playwright/fixtures/files', src), p); return p; };
    const G = {pdf: (label = 'PDF') => ({label, locale: 'en', file: `${base}.pdf`}), html: (label = 'HTML') => ({label, locale: 'en', file: `${base}.html`}), remote: (label = 'Remote') => ({label, locale: 'en', urlRemote: 'https://example.org/paper'})};

    /** A scratch context: people is {key: [roles]}; {t, u(key), name(key), p(key, role), sub()}. */
    async function context(letter, people, extra = {}) {
        const t = tag(`${prefix}${letter}`); const {context: c = {}, users = [], ...rest} = extra; const cap = (x) => x[0].toUpperCase() + x.slice(1);
        const r = await app.api.createContext({tag: t, context: {name: `K1 ${letter} ${t}`, acronym: 'KON', contactName: 'Connie Contact', contactEmail: `${t}c@mail.test`, ...c},
            users: [...Object.entries(people).map(([k, roles]) => ({username: `${t}${k}`, roles, givenName: cap(k), familyName: 'Kone'})), ...users],
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {}), ...rest});
        const C = {t, id: r.contextId, u: (k) => (k === 'admin' ? 'admin' : `${t}${k}`), name: (k) => `${cap(k)} Kone`};
        C.p = (k, role, o = {}) => ({username: C.u(k), role, ...o});
        C.sub = async (key, spec = {}) => { const {by = 'au', ...x} = spec; const s = await app.api.createSubmission({tag: `${t}${key.toLowerCase()}`, context: t, submitter: C.u(by), title: `K1 ${key} ${t}`, ...x}); return {id: s.submissionId, pub: s.publicationId, key}; };
        return C;
    }

    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        const F = {part: name, startedAt: new Date().toISOString(), failed: {}}; const facts = `${name}-facts${STEP ? '-steps' : ''}`;
        await take();
        const {page, close} = await launch(app);
        const asked = [], bad = [], errors = [], sent = [], notices = []; let who = null, answer = 'accept';
        await page.context().exposeBinding('__u46note', (_, x) => { notices.push(x); });
        await page.context().addInitScript(() => { const seen = new WeakSet(); const sweep = () => document.querySelectorAll('.app__notifications .pkpNotification, .ui-pnotify').forEach((e) => { const x = (e.innerText || '').trim().replace(/\s+/g, ' '); if (x && !seen.has(e)) { seen.add(e); window.__u46note(x.slice(0, 250)); } }); new MutationObserver(sweep).observe(document, {subtree: true, childList: true, characterData: true}); });
        page.on('dialog', async (d) => { asked.push(`${d.type()}: ${flat(d.message(), 200)}`); if (answer === 'accept' || d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {}); });
        page.on('pageerror', (e) => errors.push(`pageerror ${flat(e.message, 200)}`));
        page.on('response', async (r) => {
            const q = r.request(); const u = rel(r.url()); if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${u.slice(0, 160)}`);
            if (q.method() === 'GET' && !/(edit-galley|start-wizard|identifiers)/.test(u)) return; if (!/\/api\/|\$\$\$call/.test(r.url())) return;
            const e = {op: `${q.headers()['x-http-method-override'] || q.method()} ${(u.match(/\/([a-z-]+)\?/) || u.match(/(\/api\/v1\/.*)$/) || [0, u])[1]}`.slice(0, 90), http: r.status()}; sent.push(e);
            try { const j = await r.json(); if ('status' in j && typeof j.status === 'boolean') { e.status = j.status; e.said = flat(typeof j.content === 'string' ? j.content.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]*>/g, ' ') : '', 140); } } catch (x) { /* no JSON */ }
        });
        const mark = () => ({a: asked.length, b: bad.length, e: errors.length, s: sent.length, n: notices.length});
        const since = (m) => { const o = {}; for (const [key, l, n] of [['asked', asked, m.a], ['bad', bad, m.b], ['errors', errors, m.e], ['sent', sent, m.s], ['notices', notices, m.n]]) if (l.length > n) o[key] = l.slice(n); return o; };
        const k = {page, F, mark, since, C: null, forget: () => { who = null; }, answer: (x) => { answer = x; }};
        k.snap = async (label, extra) => { let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message)}; } const i = await pageRead(page); record(`${name}-${slug(label)}`, {...s, info: i, ...(extra ? {extra} : {})}); await shot(page, `${name}-${slug(label)}`).catch(() => {}); await breathe(); return i; };
        k.step = async (label, f) => {
            if (STEP && !STEP.test(label) && !/^seed/.test(label)) return undefined;
            const m = mark(); const t0 = Date.now();
            try { const v = await f(); if (v !== undefined) F[label] = v; const x = since(m); if (x.bad || x.errors) (F.bad = F.bad || {})[label] = {bad: x.bad, errors: x.errors}; console.log(`[${app.name} ${RUN} ${name}] ${label} (${Math.round((Date.now() - t0) / 1000)} s):`, JSON.stringify(v === undefined ? 'done' : v).slice(0, 420)); return v; } catch (e) { console.log(`[${app.name} ${RUN} ${name} ${label} FAILED]`, flat(e.stack || e, 500)); F.failed[label] = String(e.stack || e).slice(0, 1200); await k.snap(`FAILED ${label}`).catch(() => {}); return null; } finally { record(facts, F); }
        };
        k.wait = async (ms = 600) => { await idle(page); await sleep(ms); await idle(page); };
        k.as = async (C, u) => { const w = `${C.t}/${u}`; k.C = C; k.who = u; if (who === w) return; await signIn(page, C.u(u), {contextPath: C.t}); await idle(page); who = w; };
        k.panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
        k.region = (n) => k.panel().locator(`[data-cy="workflow-${n}"]`);
        k.top = () => page.locator('[role="dialog"]:visible').last();
        k.read = () => pageRead(page);
        k.settle = async () => {
            await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}).catch(() => {});
            await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 12_000}).catch(() => {});
            await k.wait(400);
        };
        k.open = async (C, s, {view = 'editorial', key = null} = {}) => { await page.goto('about:blank'); await page.goto(app.url(`/index.php/${C.t}/en/dashboard/${view}?workflowSubmissionId=${s.id}${key ? `&workflowMenuKey=${key}` : ''}`), {waitUntil: 'domcontentloaded'}); await k.settle(); return k.read(); };
        k.okAll = async () => { const said = []; for (let i = 0; i < 4; i++) { const r = await k.read(); if (!(r.over || []).length) break; const b = k.top().getByRole('button', {name: 'OK', exact: true}); if (!(await b.count())) break; said.push(r.over[r.over.length - 1]); await b.first().click({timeout: 5000}).catch(() => {}); await sleep(700); } return said; };
        /** One entry of the side menu pressed; false when the menu lacks it. */
        k.press = async (label) => { const a = k.panel().locator('nav a').filter({hasText: new RegExp(`^\\s*${esc(label)}\\s*$`)}).last(); if (!(await a.count()) || !(await a.isVisible())) return false; await a.click({timeout: 10_000}); await k.wait(600); return true; };
        const versions = () => k.region('controls-left').getByRole('button', {name: 'All Versions', exact: true});
        k.choose = async (n) => { await versions().click(); await sleep(400); const all = (await page.locator('[role="menuitem"]:visible').allInnerTexts()).map((x) => flat(x, 60)); await page.locator('[role="menuitem"]:visible').filter({hasText: new RegExp(`^\\s*Version ${n}:`)}).click(); await sleep(500); await k.wait(700); return all; };
        const table = () => page.locator('[data-cy="galley-manager"]').first();
        /** The "Galleys" page opened afresh (the workflow by its address, then the menu entry). */
        k.galleys = async (C, s, {view = /^au/.test(k.who || '') ? 'mySubmissions' : 'editorial', version = null, label = null} = {}) => {
            await k.open(C, s, {view}); const said = await k.okAll(); const there = await k.press('Galleys'); if (there) { await table().waitFor({timeout: 20_000}).catch(() => {}); await k.wait(500); } if (version) k.versions = await k.choose(version);
            const r = label ? await k.snap(label) : await k.read(); if (said.length) r.said = said; if (!there) r.noEntry = true; return r;
        };
        const row = (label) => page.locator('[data-cy="galley-manager"] tbody tr').filter({has: page.locator('td, th').first().filter({hasText: new RegExp(`^\\s*${esc(label)}\\s*$`)})}).first();
        k.row = row;
        /** A row's "…" pressed: its items; `item` chosen, or the menu closed again by its button. */
        k.menu = async (label, item = null) => {
            const b = row(label).locator('button').last(); await row(label).waitFor({timeout: 15_000}); if (!(await b.count())) return 'no button';
            await b.click(); await sleep(350); const it = page.locator('[role="menuitem"]:visible'); const items = (await it.allInnerTexts()).map((x) => flat(x));
            if (!item) { await page.locator('[role="menu"]:visible').first().press('Escape').catch(() => {}); await sleep(250); return items; }
            const one = it.filter({hasText: new RegExp(`^\\s*${esc(item)}\\s*$`)}); if (!(await one.count())) { await page.locator('[role="menu"]:visible').first().press('Escape').catch(() => {}); return {noItem: item, items}; }
            await one.click(); await sleep(700); await k.wait(400); return items;
        };
        k.menus = async (r) => { const o = {}; for (const x of (r && r.rows) || []) { if (/^No Items$/i.test(x.name || '')) continue; o[x.name] = x.buttons.length ? await k.menu(x.name) : 'no button'; } return o; };
        /** What the page offers this person: the page's buttons and each row's menu, word for word. */
        k.offers = async (C, s, label, o = {}) => { const r = await k.galleys(C, s, {...o, label}); const b = brief(r); if (r.rows) b.menus = await k.menus(r); if (r.said) b.said = r.said; if (r.noEntry) b.noEntry = true; return b; };
        k.now = async (label) => { await k.wait(500); return brief(label ? await k.snap(label) : await k.read()); };

        // ---- the galley window
        const win = () => page.locator('[role="dialog"]:visible').filter({has: page.locator('form#articleGalleyForm, form#preprintGalleyForm')}).last(); k.win = win;
        k.winIn = async () => { await win().locator('input[name="label"]').waitFor({timeout: 20_000}); await k.wait(700); };
        k.winRead = async (label) => { const w = (await win().count()) ? await windowRead(win()) : {gone: true, top: flat(await k.top().innerText().catch(() => null), 300)}; if (label) await k.snap(label, w); return w; };
        k.addOpen = async () => { await k.region('primary-items').locator('button').filter({hasText: /^\s*Add galley\s*$/}).first().click(); await k.winIn(); };
        k.save = async () => { await win().locator('form#articleGalleyForm button, form#preprintGalleyForm button').filter({hasText: /^\s*Save\s*$/}).last().click({timeout: 8000}); await sleep(1500); await k.wait(400); };
        k.closeWin = async (loc, way = 'Close') => { const d0 = asked.length; const b = way === 'Cancel' ? loc.locator('a, button').filter({hasText: /^\s*Cancel\s*$/}).last() : loc.getByRole('button', {name: way, exact: true}).first(); await b.click({timeout: 8000}); await sleep(1000); await k.wait(300); return {asked: asked.slice(d0), open: await loc.isVisible().catch(() => false)}; };
        /** "Edit" › the label typed › "Save": the row right after and after a reload. */
        k.edit = async (C, s, label, to, o = {}) => { const m = mark(); const items = await k.menu(label, 'Edit'); if (items.noItem) return items; await k.winIn(); const w = await k.winRead(o.snap); const b = win().locator('input[name="label"]'); if (await b.isDisabled()) return {window: w, ...since(m), left: await k.closeWin(win())}; await b.click(); await b.fill(to); await b.press('Tab'); await k.save(); const open = await win().isVisible().catch(() => false); const now = await k.now(); const r = brief(await k.galleys(C, s, o)); return {title: w.title, tabs: w.tabs, fields: w.fields, dependent: w.dependent, open, now: now.rows, reloaded: r.rows, ...since(m)}; };

        // ---- the upload wizard
        const wiz = () => page.locator('[role="dialog"]:visible').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last(); k.wiz = wiz;
        const foot = (n) => wiz().locator('button').filter({hasText: new RegExp(`^\\s*${n}\\s*$`)}).filter({visible: true}).last();
        k.wizIn = async () => { const ok = await wiz().locator('input[type="file"]').first().waitFor({state: 'attached', timeout: 15_000}).then(() => true).catch(() => false); await k.wait(500); return ok; };
        const stepIs = async (n) => { await wiz().locator('[role="tab"][aria-selected="true"]:not(.ui-tabs-loading)').filter({hasText: `${n}.`}).waitFor({timeout: 20_000}).catch(() => {}); await k.wait(700); };
        k.upload = async (f, component = isOPS ? 'Preprint Text' : 'Article Text') => {
            const sel = wiz().locator('select[id^="genreId"]'); if (component && await sel.count() && await sel.first().isVisible()) { await sel.first().selectOption({label: component}); await sleep(300); }
            const up = page.waitForResponse((r) => /upload-file/.test(r.url()) && r.request().method() === 'POST', {timeout: 45_000}).catch(() => null); await wiz().locator('input[type="file"]').first().setInputFiles(f); const r = await up; const j = r ? await r.json().catch(() => null) : null;
            for (let i = 0; i < 60 && !(await foot('Continue').isEnabled().catch(() => false)); i++) await sleep(150); await k.wait(300);
            if (!(await foot('Continue').isEnabled().catch(() => false))) return {uploaded: r && r.status(), ok: j && j.status, stuck: flat(await wiz().innerText(), 300)};
            await foot('Continue').click(); await stepIs(2); await foot('Continue').click(); await stepIs(3); await foot('Complete').click(); await wiz().waitFor({state: 'hidden', timeout: 20_000}).catch(() => {}); await sleep(700); await k.wait(400); return {uploaded: r && r.status(), ok: j && j.status, open: await wiz().isVisible().catch(() => false)};
        };
        /** "Add galley" › label › "Save" › the wizard to its end (`f` null: closed with no file). */
        k.add = async (C, s, label, f, o = {}) => {
            const m = mark(); await k.addOpen(); const w = o.snap ? await k.winRead(`${o.snap}-create`) : null; const b = win().locator('input[name="label"]'); await b.click(); await b.fill(label); await b.press('Tab'); await k.save();
            const r = {}; if (w) r.create = w; r.wizard = await k.wizIn(); if (r.wizard) r.upload = f ? await k.upload(f) : await k.closeWin(wiz()); else r.top = flat(await k.top().innerText().catch(() => null), 300);
            r.now = (await k.now(o.snap)).rows; r.reloaded = brief(await k.galleys(C, s, o)).rows; return {...r, ...since(m)};
        };
        /** "Change File" › a file › "Complete"; `served`: what the row's link gives before and after. */
        k.change = async (C, s, label, f, o = {}) => {
            const m = mark(); const before = await k.served(label); const items = await k.menu(label, 'Change File'); if (items.noItem) return items; const r = {before}; r.wizard = await k.wizIn();
            if (r.wizard) r.upload = await k.upload(f); else { r.window = flat(await k.top().innerText().catch(() => null), 400); await k.snap(o.snap || `change-${label}`); r.left = await k.closeWin(k.top()).catch((e) => flat(e.message, 100)); }
            r.now = (await k.now()).rows; r.reloaded = brief(await k.galleys(C, s, o)).rows; r.after = await k.served(label); return {...r, ...since(m)};
        };
        /** The file behind a row's link, fetched by the link's own address in this session. */
        k.served = async (label) => { const a = row(label).locator('td, th').first().locator('a[href]'); if (!(await a.count())) return 'no link'; const r = await page.request.get(await a.getAttribute('href')); const b = await r.body().catch(() => Buffer.from('')); return `${r.status()} ${(r.headers()['content-disposition'] || 'no attachment').replace(/^.*filename="?([^";]*).*$/, '$1')} ${b.length} B ${crypto.createHash('md5').update(b).digest('hex').slice(0, 6)}`; };
        /** "Order" › the first row's down arrow › "Save Order". */
        k.order = async (C, s, o = {}) => {
            const m = mark(); const btn = (n) => k.region('primary-items').locator('button').filter({hasText: new RegExp(`^\\s*${n}\\s*$`)}).first(); if (!(await btn('Order').count())) return 'no "Order"';
            const names = async () => ((await k.read()).rows || []).map((x) => x.name); const r = {before: await names()}; await btn('Order').click(); await sleep(500); r.mode = brief(o.snap ? await k.snap(`${o.snap}-mode`) : await k.read()); const rows = page.locator('[data-cy="galley-manager"] tbody tr');
            await rows.first().locator('button').last().click(); await sleep(400); r.moved = await names(); if (o.leave) return {...r, ...since(m)}; await btn('Save Order').click(); await sleep(400); r.atOnce = await names(); await sleep(1500); await k.wait(400); const q = await k.now(o.snap); r.after = q.rows; r.above = q.above; r.over = q.over; await k.galleys(C, s, o); r.reloaded = await names(); return {...r, ...since(m)};
        };
        /** "Delete" › the dialog › `button`. */
        k.del = async (C, s, label, o = {}) => {
            const m = mark(); const items = await k.menu(label, 'Delete'); if (items.noItem) return items; const r = {dialog: (await k.read()).over}; if (o.snap) await k.snap(`${o.snap}-ask`); await k.top().getByRole('button', {name: o.button || 'OK', exact: true}).last().click(); await sleep(1500); await k.wait(400);
            const q = await k.now(o.snap); r.over = q.over; r.now = q.rows; if (q.over) await k.okAll(); r.reloaded = brief(await k.galleys(C, s, o)).rows; return {...r, ...since(m)};
        };
        /** The whole set by one person on the page of `s`: add with a file, order, change the file, rename, delete. */
        k.set = async (C, s, id, o = {}) => {
            const r = {}; const g = {...o}; const run = async (n, f) => { try { await k.galleys(C, s, g); r[n] = await f(); } catch (e) { r[n] = {FAILED: flat(e.message, 300)}; await k.snap(`${id} ${n} FAILED`).catch(() => {}); } await breathe(); };
            await run('add', () => k.add(C, s, `${id} new`, file(`${id}-new.pdf`), {...g, snap: `${id}-add`})); await run('order', () => k.order(C, s, {...g, snap: `${id}-order`}));
            // where the add was refused, the rest of the set is tried on the first galley there
            const mine = r.add && (r.add.reloaded || []).some((x) => x.startsWith(`${id} new`)) ? `${id} new` : (await k.galleys(C, s, g)).rows[0].name; r.on = mine;
            await run('change', () => k.change(C, s, mine, file(`${id}-second.pdf`, 'replacement.pdf'), {...g, snap: `${id}-change`}));
            await run('edit', () => k.edit(C, s, mine, `${id} renamed`, {...g, snap: `${id}-edit`})); await run('delete', () => k.del(C, s, r.edit && (r.edit.reloaded || []).some((x) => x.startsWith(`${id} renamed`)) ? `${id} renamed` : mine, {...g, snap: `${id}-delete`})); return r;
        };

        // ---- the panel's publishing controls and the assignment's box
        k.control = async (label) => { const b = k.region('controls-right').getByRole('button', {name: label, exact: true}); await b.waitFor({timeout: 15_000}); await b.click(); await k.wait(1000); };
        k.confirm = async (label) => { await k.top().getByRole('button', {name: label, exact: true}).last().click(); await k.wait(1800); };
        /** The preprint posted (or scheduled) on screen from "Title & Abstract". */
        k.post = async (C, s, label) => { await k.open(C, s); await k.okAll(); await k.press('Title & Abstract'); await k.control('Post'); const w = (await k.snap(`${label}-window`)).over; await k.confirm('Post'); await sleep(800); const r = await k.snap(`${label}-done`); return {window: w, left: r.left, right: r.right, over: r.over}; };
        k.newVersion = async (C, s, label) => { await k.open(C, s); await k.okAll(); await k.press('Title & Abstract'); await k.control('Create New Version'); const q = (await k.snap(`${label}-ask`)).over; await k.confirm('Yes'); const r = await k.snap(`${label}-made`); return {asked: q, landed: r.heading, left: r.left}; };
        k.unpost = async (C, s, label) => { await k.open(C, s); await k.okAll(); await k.press('Title & Abstract'); await k.control('Unpost'); await k.confirm('Unpost'); const r = await k.snap(`${label}-unposted`); return {left: r.left, right: r.right}; };
        /** The "Permissions" box of a person's "Edit Assignment", read, and set when `want` is a boolean. */
        k.box = async (C, s, person, want, role = null) => {
            await page.goto('about:blank'); const p = new ParticipantsPanel(page, C.t, isOPS ? {labels: {publicationGroup: 'Preprint'}} : {}); await p.goto(s.id, {menuKey: PROD}); const w = await p.openEdit(C.name(person), role); const b = w.metadataBox();
            const o = {box: (await b.count()) ? `${(await b.isChecked()) ? 'ticked' : 'unticked'}${(await b.isDisabled()) ? ' (greyed)' : ''}` : 'absent'}; await k.snap(`box-${person}-${s.key}`); if (typeof want === 'boolean' && (await b.isChecked()) !== want) { await b.click(); await w.ok(); o.set = want; } else await w.cancel(); return o;
        };
        /** The Author role's "Permit submission metadata edit." on Settings › Users & Roles › "Roles", read, and saved as `want`. */
        k.role = async (C, want, label) => {
            const f = new RoleOptionsForm(page, C.t); await f.gotoRoles(); await f.openRole('Author'); const b = f.root.locator('input[name="permitMetadataEdit"]'); const o = {was: await b.isChecked()}; await k.snap(`${label}-role`);
            if (o.was !== want) await b.click(); await f.root.locator('button').filter({hasText: /^\s*OK\s*$/}).last().click(); await sleep(1500); await k.wait(500); await f.gotoRoles(); await f.openRole('Author'); o.now = await f.root.locator('input[name="permitMetadataEdit"]').isChecked(); return o;
        };
        k.stored = (s) => sql(app, `select g.galley_id, g.label, g.seq, coalesce(g.submission_file_id::text,'-'), p.version, p.status from publication_galleys g join publications p on p.publication_id=g.publication_id where p.submission_id=${Number(s.id)} order by p.version, g.seq, g.galley_id`).split('\n').filter(Boolean);
        try { await fn(k); } catch (e) { console.log(`[${app.name} ${name} FAILED]`, flat(e.stack || e, 500)); F.failed.part = String(e.stack || e).slice(0, 1200); } finally { F.asked = asked; F.notices = notices; F.endedAt = new Date().toISOString(); record(facts, F); await close(); await give(); }
    }
    return {part, context, isOJS, isOPS, isOMP, G, file, toProd, PROD, LINE};
}

module.exports = {make, brief, pageRead, windowRead, sleep, flat, esc, slug, T, LINE, ROOT};
