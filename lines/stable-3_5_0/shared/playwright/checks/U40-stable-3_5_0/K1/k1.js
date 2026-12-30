// U40 "Publication metadata" on stable-3_5_0, claim check chunk K1: who sees the publication pages, who may save on them,
// the read-only pages, what happens to unsaved text, and the Activity Log line of a save, on OJS, OMP and OPS.
// Spec: lines/stable-3_5_0/docs/specs/U40-publication-metadata.md: Purpose, Actors & permissions, Rules 1, 2 and 10, the
// first bullet of Side effects, the Settings bullet "Permit submission metadata edit.", register A8 and OPS1 (and the
// retired A17, A18), notes td1, td2, td3, td14, td16, td26 (td13 for the Author's half of Rule 2).
// The entry script and the only one: it reads no other script but the version's StageParticipantsPages.js. No assertions:
// every screen is saved with screen() as <part>-<label>-<run>-<app>.json (and .png), what a part read is in
// <part>-facts-<run>-<app>.json; a step that throws leaves a FAILED line, an entry in the part's `failed`, exit code 0.
//
// Re-run, twice (PROBE_RUN=s1, then s2), the version's probe servers up, one PART per call or several:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U40-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=levels \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U40-stable-3_5_0/K1/k1.js
// The script takes the slot's shared app lock itself and gives it up between screens every HOLD seconds, so it is NOT
// wrapped in bin/app-lock.sh. Every part seeds its own scratch context, so parts run side by side (bin/par.sh).
// STEP=<regexp> beside one PART runs that part's matching steps alone (its seed step always runs).
//   levels    one account per role, assigned or not, on a submission in each stage and a published one: the side menu, the
//             headings, "Save" on "Title & Abstract" and "Metadata", one real save each
//   gate      managers assigned in another role, two assignments, the "Permissions" box in "Assign Participant" and "Edit
//             Assignment", the box of every role, and what changing a role's box does to assignments already made
//   own       the submission's Author alone, and an Editor, a Section Editor and a manager who are its Author, in both
//             views: before publishing, published, on a new version, unpublished, scheduled
//   admin     the Site Administrator with and without the manager role; a journal made on "Create Journal"
//   leave     text typed and not saved: every way out of the page, caret in the box and out of it; the read-only pages
//   log       the Activity Log's line per save, "Login As", the reset tool, mail and notifications
//   purpose   every metadata item on: the pages, the wizard's steps, the public page of a published item
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql} = require('../../../probe');

const LINE = path.join(__dirname, '../../../../..');
const ROOT = path.join(LINE, '../..');
const ALL = ['levels', 'gate', 'own', 'admin', 'leave', 'log', 'purpose'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const STEP = process.env.STEP ? new RegExp(process.env.STEP) : null;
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

/** The workflow panel as data; `others` are the windows and dialogs standing over it. */
const wfRead = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const t = (e) => (e ? (e.innerText || '').trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => t(d).slice(0, 500));
    if (!root) return {panel: false, others, body: t(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => (t(b) || b.getAttribute('aria-label') || '') + (b.disabled ? ' (greyed)' : '')).filter(Boolean) : null);
    const prim = q('primary-items');
    const menu = {}; let g = '(none)';
    for (const a of root.querySelectorAll('nav a')) { const x = (a.textContent || '').trim().replace(/\s+/g, ' '); if (!/!px-(7|9|10|12)\b/.test(a.className)) { g = x; menu[g] = []; } else (menu[g] = menu[g] || []).push(x); }
    const saves = prim ? [...prim.querySelectorAll('button')].filter((b) => vis(b) && t(b) === 'Save') : [];
    const text = t(root) || '';
    return {panel: true, header: t(header), headerButtons: btns(header), heading: t(root.querySelector('.pkp-modal-scroll-container h2')), menu,
        left: t(q('controls-left')), right: btns(q('controls-right')), save: saves.length ? (saves[saves.length - 1].disabled ? 'greyed' : 'enabled') : 'absent',
        banner: (text.match(/(Warning:[^.]*\.[^.]*\.|This version has been (published|posted)[^.]*\.)/i) || [])[0] || null, noAccess: /You don't currently have access to that stage of the workflow\./.test(text),
        primary: prim ? t(prim).slice(0, 500) : null, others};
}).catch((e) => ({error: String(e.message).slice(0, 200)}));

forEachApp(async (app) => {
    appName = app.name;
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const RUN = process.env.PROBE_RUN || 'r0';
    const {ParticipantsPanel, RoleOptionsForm} = require(path.join(LINE, 'shared/playwright/pages/StageParticipantsPages.js'));
    const WORD = isOPS ? 'Preprint' : 'Publication';
    const W = isOPS ? {publish: 'Post', unpublish: 'Unpost'} : {publish: isOJS ? 'Schedule For Publication' : 'Publish', unpublish: 'Unpublish'};
    const LABELS = isOPS ? {labels: {publicationGroup: 'Preprint'}} : {};
    const ROLE = isOPS ? {mgr: 'Preprint Server manager', se: 'Moderator', eb: 'Editorial Board Member', au: 'Author'}
        : {mgr: isOMP ? 'Press manager' : 'Journal manager', ed: isOMP ? 'Press editor' : 'Journal editor', pe: 'Production editor', se: isOMP ? 'Series editor' : 'Section editor', ge: 'Guest editor', ce: 'Copyeditor', le: 'Layout Editor', pr: 'Proofreader', fc: 'Funding coordinator', au: 'Author', tr: 'Translator'};
    const toProd = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
    const toCopy = isOPS ? {} : {decisions: ['skipExternalReview']};
    const PROD = 'workflow_5';
    const issue1 = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};

    /** A scratch context: people is {key: [roles]}; {t, u(key), name(key), sub()}. */
    async function context(letter, people, extra = {}) {
        const t = tag(`u40vk1${letter}`); const {context: c = {}, users = [], ...rest} = extra;
        const cap = (k) => k[0].toUpperCase() + k.slice(1);
        const r = await app.api.createContext({tag: t, context: {name: `K1 ${letter} ${t}`, acronym: 'KON', contactName: 'Connie Contact', contactEmail: `${t}c@mail.test`, ...c},
            users: [...Object.entries(people).map(([k, roles]) => ({username: `${t}${k}`, roles, givenName: cap(k), familyName: 'Kone'})), ...users],
            metadata: {coverage: 'enable', keywords: 'enable'},
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}, {volume: 2, number: 1, year: 2027}]} : {}), ...rest});
        const C = {t, id: r.contextId, u: (k) => (k === 'admin' ? 'admin' : `${t}${k}`), name: (k) => `${cap(k)} Kone`};
        C.p = (k, role, o = {}) => ({username: C.u(k), role, ...o});
        C.sub = async (key, spec = {}) => { const {by = 'au', ...x} = spec; const s = await app.api.createSubmission({tag: `${t}${key.toLowerCase()}`, context: t, submitter: C.u(by), title: `K1 ${key} ${t}`, ...x}); return {id: s.submissionId, pub: s.publicationId, key, title: `K1 ${key} ${t}`}; };
        return C;
    }

    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        const F = {part: name, startedAt: new Date().toISOString(), failed: {}}; const file = `${name}-facts${STEP ? '-steps' : ''}`;
        await take();
        const {page, close} = await launch(app);
        const asked = [], bad = [], errors = [], sent = []; let who = null, answer = 'accept';
        page.on('dialog', async (d) => { asked.push(`${d.type()}: ${flat(d.message(), 160)}`); if (answer === 'accept' || d.type() === 'beforeunload') await d.accept().catch(() => {}); else await d.dismiss().catch(() => {}); });
        page.on('pageerror', (e) => errors.push(`pageerror ${flat(e.message, 200)}`));
        page.on('response', (r) => { const q = r.request(); if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${rel(r.url()).slice(0, 160)}`); if (q.method() !== 'GET' && /\/api\//.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '').slice(0, 90)}`); });
        const mark = () => ({a: asked.length, b: bad.length, e: errors.length, s: sent.length});
        const since = (m) => { const o = {}; for (const [k, l, n] of [['asked', asked, m.a], ['bad', bad, m.b], ['errors', errors, m.e], ['sent', sent, m.s]]) if (l.length > n) o[k] = l.slice(n); return o; };
        const k = {page, F, mark, since, answer: (x) => { answer = x; }, forget: () => { who = null; }};
        k.snap = async (label, extra) => { let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message)}; } const i = await wfRead(page); record(`${name}-${slug(label)}`, {...s, info: i, ...(extra ? {extra} : {})}); await shot(page, `${name}-${slug(label)}`).catch(() => {}); await breathe(); return {i, s}; };
        k.step = async (label, f) => {
            if (STEP && !STEP.test(label) && !/^seed/.test(label)) return undefined;
            try { const v = await f(); if (v !== undefined) F[label] = v; console.log(`[${app.name} ${RUN} ${name}] ${label}:`, JSON.stringify(v === undefined ? 'done' : v).slice(0, 420)); return v; } catch (e) { console.log(`[${app.name} ${RUN} ${name} ${label} FAILED]`, flat(e.stack || e, 500)); F.failed[label] = String(e.stack || e).slice(0, 1200); await k.snap(`FAILED ${label}`).catch(() => {}); return null; } finally { record(file, F); }
        };
        k.wait = async (ms = 600) => { await idle(page); await sleep(ms); await idle(page); };
        k.as = async (C, u) => { const w = `${C.t}/${u}`; if (who === w) return; await signIn(page, C.u(u), {contextPath: C.t}); await idle(page); who = w; };
        k.panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
        k.region = (n) => k.panel().locator(`[data-cy="workflow-${n}"]`);
        k.top = () => page.locator('[role="dialog"]:visible').last();
        k.addr = (C, s, {view = 'editorial', key = null} = {}) => app.url(`/index.php/${C.t}/en/dashboard/${view}?workflowSubmissionId=${s.id}${key ? `&workflowMenuKey=${key}` : ''}`);
        k.settle = async () => {
            await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}).catch(() => {});
            await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 12_000}).catch(() => {});
            await k.wait(500);
        };
        k.open = async (C, s, o = {}) => { await page.goto('about:blank'); await page.goto(k.addr(C, s, o), {waitUntil: 'domcontentloaded'}); await k.settle(); return wfRead(page); };
        k.okAll = async () => { for (let i = 0; i < 4; i++) { const r = await wfRead(page); if (!(r.others || []).length) return; const b = k.top().getByRole('button', {name: 'OK', exact: true}); if (!(await b.count())) return; await b.first().click({timeout: 5000}).catch(() => {}); await sleep(700); } };
        /** One entry of the "Publication" ("Preprint") or "Workflow" group pressed; false when the menu lacks it. */
        k.press = async (label) => {
            const a = k.panel().locator('nav a').filter({hasText: new RegExp(`^\\s*${esc(label)}\\s*$`)}).last();
            if (!(await a.count()) || !(await a.isVisible())) return false;
            await a.click({timeout: 10_000}); await k.wait(700); return true;
        };
        const editorId = (f) => page.evaluate((x) => (window.tinymce ? window.tinymce.get().map((e) => e.id).filter((i) => i.startsWith(`titleAbstract-${x}-control`)).pop() : null) || null, f).catch(() => null);
        k.ready = async (f = 'title') => { let id = null; for (let i = 0; i < 60 && !id; i++) { id = await editorId(f); if (!id) await sleep(250); } if (id) await page.waitForFunction((x) => { const e = window.tinymce.get(x); return e && e.initialized; }, id, {timeout: T}); return id; };
        k.title = async () => { const id = await k.ready(); return id ? flat(await page.frameLocator(`[id="${id}_ifr"]`).locator('body').innerText()) : null; };
        /** Text typed with real keys at the end of a rich-text box; the caret stays in it unless `out`. */
        k.type = async (text, {field = 'title', out = false} = {}) => {
            const id = await k.ready(field); if (!id) return 'no box'; const body = page.frameLocator(`[id="${id}_ifr"]`).locator('body');
            await body.click(); await sleep(150); await body.press('ControlOrMeta+End'); await body.pressSequentially(text); await sleep(300); if (out) await k.blur(); return flat(await body.innerText());
        };
        k.blur = async () => { await k.panel().locator('.pkp-modal-scroll-container h2').first().click(); await sleep(250); };
        k.saveBtn = () => k.region('primary-items').locator('button').filter({hasText: /^\s*Save\s*$/}).last();
        /** "Save" pressed when it can be: the answer and what the form says; otherwise its state. */
        k.save = async () => {
            const st = (await wfRead(page)).save; if (st !== 'enabled') return st;
            const w = page.waitForResponse((r) => /\/publications\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20_000}).catch(() => null);
            await k.saveBtn().click(); const r = await w; await page.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).catch(() => {});
            const said = flat(await k.region('primary-items').locator('.pkpFormPage__status').first().innerText().catch(() => null), 80); await k.wait(300); return `${r ? r.status() : 'no request'} ${said || ''}`.trim();
        };
        const cov = () => k.region('primary-items').locator('[name^="coverage"]').first();
        k.coverage = async () => { await cov().waitFor({timeout: 15_000}).catch(() => {}); return cov().inputValue({timeout: 3000}).catch(() => null); };
        /** "Title & Abstract", "Metadata" and "Permissions & Disclosure" as one person finds them: "Save" on each, a text typed and saved where it can be, what a reload shows. */
        k.drive = async (C, s, label, {view = 'editorial', key = null, version = null, write = true} = {}) => {
            const m = k.mark(); const o = {}; await k.open(C, s, {view, key}); const l = (await k.snap(label)).i; o.landing = l.heading; o.header = l.header; o.menu = l.menu; if ((l.others || []).length) { o.over = l.others; await k.okAll(); } if (l.noAccess) o.noAccess = true; if (!l.panel) { o.none = l.body; return {...o, ...k.since(m)}; }
            if (!(await k.press('Title & Abstract'))) { o.ta = 'no entry'; o.text = l.primary; return {...o, ...k.since(m)}; }
            await k.okAll(); if (version) o.version = await k.choose(version); await k.ready(); let r = (await k.snap(`${label}-ta`)).i; o.ta = {heading: r.heading, save: r.save, banner: r.banner, left: r.left};
            const x = ` ${slug(label).slice(-6)}${Math.random().toString(36).slice(2, 5)}`; if (write) { o.ta.typed = await k.type(x); o.ta.saved = await k.save(); o.ta.same = (await k.title() || '').includes(x.trim()); }
            if (await k.press('Metadata')) { await k.coverage(); r = (await k.snap(`${label}-md`)).i; o.md = {heading: r.heading, save: r.save, banner: r.banner}; if (!(await cov().count())) o.md.coverage = 'not on the page'; else if (write) { await cov().fill(x.trim()); o.md.saved = await k.save(); } } else o.md = 'no entry';
            if (await k.press('Permissions & Disclosure')) { await sleep(500); r = (await k.snap(`${label}-pd`)).i; o.pd = {heading: r.heading, save: r.save}; } else o.pd = 'no entry';
            if (write) { await page.reload(); await k.settle(); await k.okAll(); await k.press('Metadata'); if (version) await k.choose(version); if (o.md.heading) o.md.reloaded = (await k.coverage()) === x.trim(); await k.press('Title & Abstract'); if (version) await k.choose(version); o.ta.reloaded = (await k.title() || '').includes(x.trim()); }
            return {...o, ...k.since(m)};
        };
        const versions = () => k.region('controls-left').getByRole('button', {name: 'All Versions', exact: true});
        k.choose = async (n) => { await versions().click(); await sleep(400); const all = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60)); await page.getByRole('menuitem', {name: new RegExp(`^Version ${n}:`)}).click(); await sleep(500); await k.wait(600); return all; };
        k.control = async (label, side = 'controls-right') => { const b = k.region(side).getByRole('button', {name: label, exact: true}); await b.waitFor({timeout: 15_000}); await b.click(); await k.wait(1000); };
        k.confirm = async (label) => { await k.top().getByRole('button', {name: label, exact: true}).last().click(); await k.wait(1800); };
        /** The publish windows walked on screen from the publication page that stands open. */
        k.publish = async (label, {issue = '1', cancel = false} = {}) => {
            const o = {}; const b = k.region('controls-right').getByRole('button', {name: /^(Schedule For Publication|Publish|Post)$/}); await b.first().click(); await k.wait(1200);
            const sel = k.top().locator('select[name="issueId"]');
            if (isOJS && await sel.count()) { await sel.selectOption(await sel.locator('option').evaluateAll((os, v) => (os.find((x) => x.textContent.includes(`Vol. ${v} `)) || {}).value, issue)); await k.confirm('Save'); }
            const d = await k.snap(`${label}-window`); o.window = d.i.others; if (cancel) { await k.confirm('Cancel').catch(async () => { await k.top().getByRole('button', {name: 'Close', exact: true}).first().click(); await k.wait(); }); return o; }
            for (const n of ['Publish', 'Post', 'Schedule For Publication']) { const c = k.top().getByRole('button', {name: n, exact: true}); if (await c.count()) { await c.last().click(); await k.wait(2500); break; } }
            const r = (await k.snap(`${label}-done`)).i; o.left = r.left; o.right = r.right; o.save = r.save; o.banner = r.banner; if (r.others.length) o.over = r.others; return o;
        };
        k.newVersion = async (label) => { await k.control('Create New Version'); const q = await k.snap(`${label}-ask`); await k.confirm('Yes'); const r = (await k.snap(`${label}-made`)).i; return {asked: q.i.others, landed: r.heading, left: r.left, over: r.others}; };
        k.people = (C) => new ParticipantsPanel(page, C.t, LABELS);
        /** The "Permissions" box of a person's "Edit Assignment", read, and set when `want` is a boolean. */
        k.box = async (C, s, person, want, key = PROD, role = null) => {
            await page.goto('about:blank'); const p = k.people(C); await p.goto(s.id, {menuKey: key}); const w = await p.openEdit(C.name(person), role); const b = w.metadataBox();
            const o = {box: (await b.count()) ? `${(await b.isChecked()) ? 'ticked' : 'unticked'}${(await b.isDisabled()) ? ' (greyed)' : ''}` : 'absent'}; await k.snap(`box-${person}-${s.key}`);
            if (typeof want === 'boolean' && (await b.isChecked()) !== want) { await b.click(); await w.ok(); o.set = want; } else await w.cancel(); return o;
        };
        /** "History" of the Activity Log as [user | event], newest first. */
        k.history = async (C, s, label) => {
            await k.open(C, s, {key: PROD}); await k.okAll(); await k.region('primary-items').first().waitFor().catch(() => {}); await k.panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Activity Log', exact: true}).click();
            const win = page.locator('[role="dialog"]').filter({has: page.locator('.pkp_controllers_informationCenter')}).last(); await win.locator('tr.gridRow').first().waitFor({timeout: 60_000}); await k.wait(400);
            const rows = await win.locator('tr.gridRow').evaluateAll((trs) => trs.map((tr) => [...tr.querySelectorAll(':scope > td')].map((td) => { const c = td.cloneNode(true); c.querySelectorAll('script, a.show_extras, a.hide_extras').forEach((e) => e.remove()); return (c.textContent || '').replace(/\s+/g, ' ').trim(); }).slice(1).join(' | '))); await k.snap(label, rows); return rows;
        };
        try { await fn(k); } catch (e) { console.log(`[${app.name} ${name} FAILED]`, flat(e.stack || e, 500)); F.failed.part = String(e.stack || e).slice(0, 1200); } finally { F.asked = asked; F.endedAt = new Date().toISOString(); record(file, F); await close(); await give(); }
    }

    // =============================================================================================================== levels
    await part('levels', async (k) => {
        const people = {mgr: ['manager'], se: ['sectionEditor'], sx: ['sectionEditor'], au: ['author'], ax: ['author'], ...(isOPS ? {eb: ['editorialBoardMember']}
            : {ed: ['editor'], ea: ['editor'], pe: ['productionEditor'], pa: ['productionEditor'], ce: ['copyeditor'], le: ['layoutEditor'], pr: ['proofreader'], fc: ['funding'], ds: ['designer'], ix: ['indexer'], mk: ['marketing'], cx: ['copyeditor'], tr: ['translator'], ...(isOJS ? {ge: ['guestEditor']} : {ve: ['volumeEditor'], ca: ['chapterAuthor']})})};
        const role = {se: 'sectionEditor', ea: 'editor', pa: 'productionEditor', ge: 'guestEditor', ce: 'copyeditor', le: 'layoutEditor', pr: 'proofreader', fc: 'funding', ds: 'designer', ix: 'indexer', mk: 'marketing', tr: 'translator', ve: 'volumeEditor', ca: 'chapterAuthor'};
        let C; const S = {};
        await k.step('seed', async () => {
            C = await context('l', people, isOPS ? {} : {}); const participants = Object.keys(people).filter((x) => role[x]).map((x) => C.p(x, role[x]));
            if (!isOPS) { S.S = await C.sub('S', {participants}); S.C = await C.sub('C', {participants, ...toCopy}); S.R = await C.sub('R', {participants, decisions: ['sendExternalReview']}); }
            S.P = await C.sub('P', {participants, ...toProd}); S.D = await C.sub('D', {participants, ...toProd, published: true, ...issue1}); return {t: C.t, S};
        });
        const plan = isOPS ? {mgr: ['P', 'D'], admin: ['P', 'D'], se: ['P', 'D'], sx: ['P'], eb: ['P'], au: ['P', 'D'], ax: ['P']}
            : {mgr: ['S', 'P', 'D'], ed: ['S', 'P', 'D'], pe: ['S', 'P', 'D'], admin: ['S', 'P', 'D'], ea: ['S', 'P'], pa: ['S', 'C', 'P'], se: ['S', 'R', 'C', 'P', 'D'], ...(isOJS ? {ge: ['S', 'R', 'C', 'P', 'D']} : {ve: ['S', 'P'], ca: ['P']}),
                ce: ['S', 'C', 'P'], le: ['S', 'C', 'P', 'D'], pr: ['C', 'P'], fc: ['S', 'R', 'C', 'P'], ds: ['P'], ix: ['P'], mk: ['P'], tr: ['S', 'P'], sx: ['S', 'P'], cx: ['C'], au: ['S', 'C', 'P', 'D'], ax: ['S']};
        const wrote = {}; // one real save per person and state of "Save"; the rest is read
        for (const [who, ks] of Object.entries(plan)) for (const s of ks) await k.step(`${who} on ${s}`, async () => {
            await k.as(C, who); const views = who === 'tr' || who === 've' || who === 'ca' ? ['editorial', 'mySubmissions'] : [/^a[ux]$/.test(who) ? 'mySubmissions' : 'editorial']; const o = {};
            for (const v of views) { const write = (wrote[`${who}${v}`] || 0) < 1 || s === 'D'; const r = await k.drive(C, S[s], `${who}-${s}${views.length > 1 ? `-${v.slice(0, 2)}` : ''}`, {view: v, write}); if (r.ta && r.ta.save) wrote[`${who}${v}`] = 1 + (wrote[`${who}${v}`] || 0); o[v] = r; } return views.length > 1 ? o : o[views[0]];
        });
        // the stage screens a role does not cover, and what the Author's menu and stages offer
        for (const [who, s] of isOPS ? [['au', 'P']] : [['ce', 'S'], ['le', 'C'], ['fc', 'P'], ['ce', 'C'], ['se', 'P'], ['au', 'P']]) await k.step(`stages: ${who} on ${s}`, async () => {
            await k.as(C, who); await k.open(C, S[s], {view: who === 'au' ? 'mySubmissions' : 'editorial'}); const o = {menu: (await wfRead(k.page)).menu}; for (const e of isOPS ? ['Discussions'] : ['Submission', 'Copyediting', 'Production']) { if (!(await k.press(e))) { o[e] = 'no entry'; continue; } const r = (await k.snap(`stages-${who}-${s}-${e}`)).i; o[e] = {heading: r.heading, noAccess: r.noAccess, over: r.others}; await k.okAll(); } return o;
        });
        // "Publication" pages in order, each with its heading, as the manager and as the Author
        for (const [who, s] of [['mgr', 'P'], ['au', 'P']]) await k.step(`every page: ${who}`, async () => {
            await k.as(C, who); await k.open(C, S[s], {view: who === 'au' ? 'mySubmissions' : 'editorial'}); const o = {}; for (const e of (await wfRead(k.page)).menu[WORD] || []) { await k.press(e); const r = (await k.snap(`pages-${who}-${e}`)).i; o[e] = `${r.heading} · Save ${r.save}`; await k.okAll(); } return o;
        });
    });

    // ================================================================================================================= gate
    await part('gate', async (k) => {
        const {page} = k; let C; const S = {};
        await k.step('seed', async () => {
            C = await context('g', isOPS ? {mgr: ['manager'], mo: ['manager', 'sectionEditor'], mt: ['manager', 'sectionEditor'], mm: ['manager'], se: ['sectionEditor'], sn: ['sectionEditor'], nw: ['sectionEditor'], au: ['author']}
                : {mgr: ['manager'], ml: ['manager', 'layoutEditor'], mt: ['manager', 'layoutEditor'], el: ['editor', 'layoutEditor'], en: ['editor', 'layoutEditor'], ed: ['editor'], pe: ['productionEditor'], pn: ['productionEditor', 'layoutEditor'], tw: ['sectionEditor', 'layoutEditor'], le: ['layoutEditor'], se: ['sectionEditor'], sn: ['sectionEditor'], nw: ['layoutEditor'], nx: ['layoutEditor'], au: ['author']});
            const no = {canChangeMetadata: false}, yes = {canChangeMetadata: true};
            const participants = isOPS ? [C.p('mo', 'sectionEditor', no), C.p('mt', 'sectionEditor', yes), C.p('mm', 'manager'), C.p('se', 'sectionEditor'), C.p('sn', 'sectionEditor', no)]
                : [C.p('ml', 'layoutEditor'), C.p('mt', 'layoutEditor', yes), C.p('el', 'editor'), C.p('el', 'layoutEditor'), C.p('en', 'layoutEditor'), C.p('ed', 'editor'), C.p('pn', 'layoutEditor'), C.p('tw', 'layoutEditor'), C.p('tw', 'sectionEditor'), C.p('le', 'layoutEditor'), C.p('se', 'sectionEditor'), C.p('sn', 'sectionEditor', no)];
            S.P = await C.sub('P', {participants, ...toProd}); S.D = await C.sub('D', {participants, ...toProd, published: true, ...issue1}); S.Q = await C.sub('Q', {participants, ...toProd}); return {t: C.t, S};
        });
        for (const who of isOPS ? ['mgr', 'mo', 'mt', 'mm', 'se', 'sn'] : ['mgr', 'ml', 'mt', 'el', 'en', 'ed', 'pe', 'pn', 'tw', 'le', 'se', 'sn']) for (const s of ['P', 'D']) await k.step(`${who} on ${s}`, async () => { await k.as(C, who); return k.drive(C, S[s], `${who}-${s}`); });
        // a published item given a second version: an editorial person who may edit one may edit both
        await k.step('two versions', async () => { await k.as(C, 'mgr'); await k.open(C, S.D); await k.press('Title & Abstract'); return k.newVersion('d-v2'); });
        for (const who of isOPS ? ['se', 'sn', 'mo'] : ['se', 'sn', 'ml']) for (const v of [1, 2]) await k.step(`${who} on D version ${v}`, async () => { await k.as(C, who); return k.drive(C, S.D, `${who}-D-v${v}`, {version: v}); });
        // the boxes: every role's own setting, then "Assign Participant" for each role offered, then "Edit Assignment"
        const roleBox = async (name, want) => { const f = new RoleOptionsForm(page, C.t); await f.gotoRoles(); await f.gridRow(name).first().waitFor({timeout: T}); await f.openRole(name); const b = f.root.locator('input[name="permitMetadataEdit"]'); await sleep(400); const st = (await b.isVisible()) ? `${(await b.isChecked()) ? 'ticked' : 'unticked'}${(await b.isDisabled()) ? ' (greyed)' : ''}` : 'not shown'; await k.snap(`role-${name}${want === undefined ? '' : `-to-${want}`}`); if (want !== undefined && (await b.isChecked()) !== want) { await b.click(); await f.save(); } return st; };
        await k.step('roles list', async () => { await k.as(C, 'mgr'); const f = new RoleOptionsForm(page, C.t); await f.gotoRoles(); const rows = (await f.gridRow(null).allInnerTexts()).map((x) => flat(x, 90)); await k.snap('roles-list', rows); return rows; });
        for (const name of Object.values(ROLE).filter((n) => !(isOMP && n === 'Guest editor'))) await k.step(`role box: ${name}`, () => roleBox(name));
        await k.step('assign window: the box per role', async () => { await k.as(C, 'mgr'); await page.goto('about:blank'); const p = k.people(C); await p.goto(S.Q.id, {menuKey: PROD}); const w = await p.openAssign(); const o = {}; for (const r of await w.roleOptions()) { await w.chooseRole(r); await w.search(''); const first = w.people().first(); if (await first.count()) await first.locator('input[name="userId"]').click(); await idle(page); await sleep(300); const b = w.metadataBox(); o[r] = `${(await w.people().count())} people; ${(await b.count()) && (await b.isVisible()) ? `${(await b.isChecked()) ? 'ticked' : 'unticked'}${(await b.isDisabled()) ? ' (greyed)' : ''}` : 'no box'}`; } o.label = flat(await w.root.locator('label').filter({has: w.metadataBox()}).innerText().catch(() => null)); await k.snap('assign-window', o); return o; });
        const assign = async (person, role, tick) => { await page.goto('about:blank'); const p = k.people(C); await p.goto(S.Q.id, {menuKey: PROD}); const w = await p.openAssign(); await w.chooseRole(role); await w.search(C.name(person).split(' ')[0]); await w.choosePerson(C.name(person)); await sleep(400); const b = w.metadataBox(); const before = await b.isChecked(); if (tick !== undefined && before !== tick) await b.click(); await k.snap(`assign-${person}`); await w.ok(); return {before, tick}; };
        await k.step('assigned with the box as offered', () => assign('nw', isOPS ? ROLE.se : ROLE.le));
        await k.step('nw, box as offered', async () => { await k.as(C, 'nw'); return k.drive(C, S.Q, 'nw-Q'); });
        if (!isOPS) { await k.step('assigned with the box ticked by hand', async () => { await k.as(C, 'mgr'); return assign('nx', ROLE.le, true); }); await k.step('nx, box ticked by hand', async () => { await k.as(C, 'nx'); return k.drive(C, S.Q, 'nx-Q'); }); }
        await k.step('edit assignment: the boxes', async () => { await k.as(C, 'mgr'); const o = {}; for (const [n, r] of isOPS ? [['mm', ROLE.mgr], ['mo', ROLE.se], ['se', ROLE.se], ['sn', ROLE.se], ['au', ROLE.au]] : [['ed', ROLE.ed], ['el', ROLE.ed], ['el', ROLE.le], ['ml', ROLE.le], ['mt', ROLE.le], ['le', ROLE.le], ['se', ROLE.se], ['sn', ROLE.se], ['au', ROLE.au]]) o[`${n} as ${r}`] = await k.box(C, S.P, n, undefined, PROD, r).catch((e) => flat(e.message, 200)); return o; });
        await k.step('edit assignment: se unticked, sn ticked', async () => { await k.as(C, 'mgr'); return [await k.box(C, S.P, 'se', false), await k.box(C, S.P, 'sn', true)]; });
        for (const who of ['se', 'sn']) await k.step(`${who} on P after the change`, async () => { await k.as(C, who); return k.drive(C, S.P, `${who}-P-after`); });
        // the role's own box changed: assignments already made follow it
        const RB = isOPS ? ROLE.se : ROLE.le; const one = isOPS ? 'sn' : 'le';
        for (const want of isOPS ? [false, true] : [true, false]) {
            await k.step(`role box of ${RB} set to ${want}`, async () => { await k.as(C, 'mgr'); return roleBox(RB, want); });
            await k.step(`assignments after ${want}`, async () => { await k.as(C, 'mgr'); const o = {}; for (const n of isOPS ? ['mo', 'mt', 'se', 'sn'] : ['ml', 'mt', 'le', 'se']) o[n] = (await k.box(C, S.P, n)).box; return o; });
            await k.step(`${one} on P after ${want}`, async () => { await k.as(C, one); return k.drive(C, S.P, `${one}-P-role-${want}`); });
        }
    });

    // ================================================================================================================== own
    await part('own', async (k) => {
        let C; const S = {}; const yes = {canChangeMetadata: true};
        const who = {AU: 'au', EA: 'ea', SA: 'sa', MA: 'ma'};
        await k.step('seed', async () => {
            C = await context('o', isOPS ? {mgr: ['manager'], ea: ['manager', 'author'], sa: ['sectionEditor', 'author'], ma: ['manager', 'author'], au: ['author']} : {mgr: ['manager'], ea: ['editor', 'author'], sa: ['sectionEditor', 'author'], ma: ['manager', 'author'], au: ['author']});
            const mk = (key, by, participants = [], x = {}) => C.sub(key, {by, participants, ...toProd, ...x}); const ED = isOPS ? 'manager' : 'editor';
            S.AU = await mk('AU', 'au'); S.EA = await mk('EA', 'ea', [C.p('ea', ED)]); S.SA = await mk('SA', 'sa', [C.p('sa', 'sectionEditor')]); S.MA = await mk('MA', 'ma');
            const fut = isOJS ? {} : {datePublished: '2031-03-04'}; S.AUs = await mk('AUs', 'au', [], fut); S.SAs = await mk('SAs', 'sa', [C.p('sa', 'sectionEditor')], fut); return {t: C.t, S};
        });
        await k.step('the Author\'s box as made', async () => { await k.as(C, 'mgr'); const o = {}; for (const n of ['AU', 'EA', 'SA', 'MA']) o[n] = (await k.box(C, S[n], who[n], undefined, PROD, ROLE.au)).box; return o; });
        await k.step('au on AU, box as made', async () => { await k.as(C, 'au'); return k.drive(C, S.AU, 'au-default', {view: 'mySubmissions'}); });
        if (!isOPS) await k.step('box ticked for the Author', async () => { await k.as(C, 'mgr'); return [await k.box(C, S.AU, 'au', true), await k.box(C, S.AUs, 'au', true)]; });
        const round = async (state, version) => { for (const n of ['AU', 'EA', 'SA', 'MA']) for (const view of n === 'AU' ? ['mySubmissions'] : ['editorial', 'mySubmissions']) await k.step(`${state}: ${who[n]} in ${view}`, async () => { await k.as(C, who[n]); return k.drive(C, S[n], `${state}-${who[n]}-${view.slice(0, 2)}`, {view, version}); }); };
        await round('unpublished');
        await k.step('published on screen', async () => { await k.as(C, 'mgr'); const o = {}; for (const n of ['AU', 'EA', 'SA', 'MA']) { await k.open(C, S[n]); await k.press('Title & Abstract'); o[n] = await k.publish(`publish-${n}`); } return o; });
        await k.step('the boxes after publishing', async () => { await k.as(C, 'mgr'); const o = {}; for (const n of ['AU', 'EA', 'SA', 'MA']) o[n] = (await k.box(C, S[n], who[n], true, PROD, ROLE.au)).box; if (!isOPS) o.eaEditor = (await k.box(C, S.EA, 'ea', undefined, PROD, ROLE.ed)).box; o.saEditor = (await k.box(C, S.SA, 'sa', undefined, PROD, ROLE.se)).box; return o; });
        await round('published');
        await k.step('new versions', async () => { await k.as(C, 'mgr'); const o = {}; for (const n of ['AU', 'EA', 'SA', 'MA']) { await k.open(C, S[n]); await k.press('Title & Abstract'); o[n] = await k.newVersion(`version-${n}`); o[`${n} box`] = (await k.box(C, S[n], who[n], true, PROD, ROLE.au)).box; } return o; });
        for (const v of [2, 1]) await round(`v${v}`, v);
        // the Author's Contributors page beside "Title & Abstract" (retired A17), the box ticked all along
        for (const v of [2, 1]) await k.step(`contributors: au, version ${v}`, async () => { await k.as(C, 'au'); await k.open(C, S.AU, {view: 'mySubmissions'}); await k.press('Contributors'); await k.choose(v); const r = (await k.snap(`contributors-v${v}`)).i; return {left: r.left, banner: r.banner, buttons: (await k.region('primary-items').getByRole('button').allInnerTexts()).map((x) => flat(x, 60))}; });
        await k.step('scheduled on screen', async () => { await k.as(C, 'mgr'); const o = {}; for (const n of ['AUs', 'SAs']) { await k.open(C, S[n]); await k.press('Title & Abstract'); o[n] = await k.publish(`schedule-${n}`, {issue: '2'}); o[`${n} box`] = (await k.box(C, S[n], n === 'AUs' ? 'au' : 'sa', true, PROD, ROLE.au)).box; } return o; });
        await k.step('scheduled: au', async () => { await k.as(C, 'au'); return k.drive(C, S.AUs, 'scheduled-au', {view: 'mySubmissions'}); });
        for (const view of ['editorial', 'mySubmissions']) await k.step(`scheduled: sa in ${view}`, async () => { await k.as(C, 'sa'); return k.drive(C, S.SAs, `scheduled-sa-${view.slice(0, 2)}`, {view}); });
    });

    // ================================================================================================================ admin
    await part('admin', async (k) => {
        const {page} = k;
        const endRole = async (C) => {
            await page.goto(app.url(`/index.php/${C.t}/en/management/settings/access`)); await idle(page); const row = page.locator('table tr').filter({hasText: 'admin@mail.test'}).first(); await row.waitFor({timeout: T}); await row.locator('button').last().click();
            await page.getByRole('menuitem').filter({hasText: /^\s*Edit\s*$/}).first().click(); await page.waitForURL(/settings\/user\/\d+/, {timeout: T}); await idle(page);
            const rr = page.locator('tr').filter({has: page.getByRole('button', {name: /Remove Role/i})}); await rr.first().waitFor({timeout: T}); const o = {before: (await rr.allInnerTexts()).map((x) => flat(x, 60))};
            await rr.filter({hasText: /manager/i}).first().getByRole('button', {name: /Remove Role/i}).click(); const d = page.locator('[role="dialog"]:visible').filter({hasText: /Remove Role/i}).last(); await d.waitFor({timeout: T}); await d.getByRole('button', {name: /^Remove Role$/i}).click(); await idle(page); await sleep(1500);
            o.after = (await rr.allInnerTexts()).map((x) => flat(x, 60)); await k.snap('role-ended'); k.forget(); return o;
        };
        for (const [key, role] of isOPS ? [['eb', 'editorialBoardMember'], ['se', 'sectionEditor']] : [['ce', 'copyeditor'], ['se', 'sectionEditor']]) {
            let C; const S = {};
            await k.step(`seed ${key}`, async () => {
                C = await context(`a${key}`, {mgr: ['manager'], au: ['author']}, {users: [{username: 'admin', roles: [role]}], ...(role === 'editorialBoardMember' ? {roles: {editorialBoardMember: {stages: {production: true}}}} : {})});
                const mine = (o) => [{username: 'admin', role, ...o}];
                S.other = await C.sub('Other', toCopy); S.mine = await C.sub('Mine', {...toCopy, participants: mine({})}); S.on = await C.sub('On', {...toCopy, participants: mine({canChangeMetadata: true})}); S.off = await C.sub('Off', {...toCopy, participants: mine({canChangeMetadata: false})});
                S.sub = isOPS ? null : await C.sub('Early', {participants: mine({})}); return {t: C.t, S};
            });
            const round = async (state) => { for (const n of ['other', 'mine', 'on', 'off', 'sub']) if (S[n]) await k.step(`${key} ${state}: admin on ${n}`, async () => { await k.as(C, 'admin'); return k.drive(C, S[n], `${key}-${state}-${n}`); }); };
            await round('manager'); await k.step(`${key}: manager role ended`, async () => { await k.as(C, 'admin'); return endRole(C); }); await round('without');
        }
        await k.step('made on screen', async () => {
            const c = tag('u40vk1m'); const C = {t: c, u: (x) => x}; k.F.made = c;
            await signIn(page, 'admin'); k.forget(); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.locator('#contextGridContainer a[id*="createContext"]').first().click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
            const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K1 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
            await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const o = {status: (await w).status()}; await sleep(2500); await idle(page);
            await page.goto(app.url(`/index.php/${c}/en/management/settings/access`)); await idle(page); const row = page.locator('table tr').filter({hasText: 'admin@mail.test'}).first(); await row.waitFor({timeout: T}); o.row = flat(await row.innerText(), 200); await k.snap('made-users');
            const r = await app.api.createSubmission({tag: `${c}s`, context: c, submitter: 'admin', title: `K1 made ${c}`}); o.box = null; o.asItsAuthor = await k.drive(C, {id: r.submissionId, key: 'made'}, 'made-admin'); return o;
        });
    });

    // ================================================================================================================ leave
    await part('leave', async (k) => {
        const {page} = k; let C; const S = {}; let n = 0;
        await k.step('seed', async () => {
            C = await context('v', {mgr: ['manager'], se: ['sectionEditor'], sn: ['sectionEditor'], au: ['author'], ...(isOPS ? {} : {le: ['layoutEditor']})});
            const participants = [C.p('se', 'sectionEditor'), C.p('sn', 'sectionEditor', {canChangeMetadata: false}), ...(isOPS ? [] : [C.p('le', 'layoutEditor')])];
            S.V = await C.sub('V', {...toProd, participants, published: true, ...issue1}); S.P1 = await C.sub('P1', {...toProd, participants}); S.P2 = await C.sub('P2', {...toProd, participants}); S.R = await C.sub('R', {...toProd, participants}); return {t: C.t, S};
        });
        await k.step('second version', async () => { await k.as(C, 'mgr'); await k.open(C, S.V); await k.press('Title & Abstract'); return k.newVersion('leave-v2'); });
        const ways = {
            'other version': async () => { await k.choose(1); }, 'close button': async () => { await k.panel().getByRole('button', {name: 'Close', exact: true}).first().click(); await k.wait(900); },
            'reload': async () => { await page.reload(); await k.settle(); }, 'menu: Metadata': async () => { await k.press('Metadata'); }, 'menu: Contributors': async () => { await k.press('Contributors'); }, 'menu: Production': async () => { await k.press(isOPS ? 'Production' : 'Copyediting'); },
            'another address': async () => { await page.goto(app.url(`/index.php/${C.t}/en/user/profile`)); await idle(page); }, 'browser Back': async () => { await page.goBack(); await k.wait(1200); },
            'Escape': async () => { await page.keyboard.press('Escape'); await k.wait(900); }, 'menu: same entry': async () => { await k.press('Title & Abstract'); },
        };
        /** The page reached from another screen, so that Back has somewhere to go: the profile, the dashboard, then the row's "View". */
        const arrive = async () => { await page.goto(app.url(`/index.php/${C.t}/en/user/profile`)); await idle(page); await page.goto(app.url(`/index.php/${C.t}/en/dashboard/editorial?currentViewId=published`)); await idle(page); await sleep(800); await page.locator('table tbody tr').filter({hasText: `K1 V `}).getByRole('button', {name: /View/}).first().click(); await k.settle(); await k.press('Title & Abstract'); await k.choose(2); await k.ready(); };
        for (const [w, go] of Object.entries(ways)) for (const out of [false, true]) await k.step(`${w}, caret ${out ? 'out' : 'in'}`, async () => {
            await k.as(C, 'mgr'); await arrive(); const x = `zq${++n}${out ? 'o' : 'i'}`; const o = {title: await k.title()}; await k.type(` ${x}`, {out}); o.typed = (await k.title()).includes(x); const m = k.mark(); await go(); const s = await k.snap(`${w}-${out ? 'out' : 'in'}`);
            Object.assign(o, k.since(m)); o.at = rel(page.url()).slice(0, 160); o.heading = s.i.heading || null; o.panel = s.i.panel; o.over = s.i.others; o.notices = s.s.notices;
            // the way back without a page load where there is one
            if (/^menu|other version|Escape/.test(w) && s.i.panel) { if (!/same/.test(w)) await k.press('Title & Abstract'); if (w === 'other version') await k.choose(2); o.back = (await k.title() || '').includes(x); }
            await k.open(C, S.V); await k.press('Title & Abstract'); await k.choose(2); o.reopened = (await k.title() || '').includes(x); return o;
        });
        // the other boxes and pages, left by a menu entry
        const prim = (s) => k.region('primary-items').locator(s).first();
        for (const [label, from, fill, read, to] of [
            ['Prefix', 'Title & Abstract', async () => { await prim('[name^="prefix"]').click(); await page.keyboard.type('Zqprefix'); }, () => prim('[name^="prefix"]').inputValue(), 'Metadata'],
            ['Abstract', 'Title & Abstract', async () => { await k.type(' zqabstract', {field: 'abstract'}); }, async () => { const id = await k.ready('abstract'); return page.frameLocator(`[id="${id}_ifr"]`).locator('body').innerText(); }, 'Metadata'],
            ['Coverage', 'Metadata', async () => { await prim('[name^="coverage"]').click(); await page.keyboard.type('Zqcoverage'); }, () => k.coverage(), 'Title & Abstract'],
            ['Keyword', 'Metadata', async () => { await prim('input[id*="keywords"]').click(); await page.keyboard.type('zqkeyword'); await sleep(900); await page.keyboard.press('Enter'); await sleep(500); }, async () => prim('.pkpFormField').innerText(), 'Title & Abstract'],
            ['Copyright Year', 'Permissions & Disclosure', async () => { const y = prim('[name="copyrightYear"]'); const ov = k.region('primary-items').locator('.pkpFormField').filter({has: page.locator('[name="copyrightYear"]')}).getByRole('button', {name: 'Override'}); if (await ov.count()) await ov.click(); await y.fill('1999'); }, () => prim('[name="copyrightYear"]').inputValue(), 'Metadata'],
        ]) await k.step(`box ${label}`, async () => {
            await k.as(C, 'mgr'); await k.open(C, S.P1); await k.press(from); await sleep(400); await fill(); const o = {typed: flat(await read(), 260)}; await k.snap(`box-${label}-typed`); const m = k.mark(); await k.press(to); const s = await k.snap(`box-${label}-left`); Object.assign(o, k.since(m), {heading: s.i.heading, over: s.i.others, notices: s.s.notices}); await k.press(from); await sleep(600); o.back = flat(await read(), 260); return o;
        });
        await k.step('publish window cancelled, then published', async () => { await k.as(C, 'mgr'); await k.open(C, S.P1); await k.press('Title & Abstract'); const m = k.mark(); await k.type(' zqpublish'); const o = {cancelled: await k.publish('unsaved-cancel', {cancel: true})}; o.afterCancel = await k.title(); if (!/zqpublish/.test(o.afterCancel || '')) await k.type(' zqpublish'); o.published = await k.publish('unsaved-publish'); o.same = await k.title(); Object.assign(o, k.since(m)); await k.open(C, S.P1); await k.press('Title & Abstract'); o.reopened = await k.title(); return o; });
        await k.step('Create New Version: No, then Yes', async () => { const o = {}; const m = k.mark(); await k.type(' zqversion', {out: true}); await k.control('Create New Version'); o.asked = (await k.snap('unsaved-version-ask')).i.others; await k.confirm('No'); o.afterNo = await k.title(); if (!/zqversion/.test(o.afterNo || '')) await k.type(' zqversion'); await k.control('Create New Version'); await k.confirm('Yes'); const r = await k.snap('unsaved-version-made'); o.landed = [r.i.heading, r.i.left, r.i.others]; Object.assign(o, k.since(m)); if (r.i.heading && !/Title/i.test(r.i.heading)) await k.press('Title & Abstract'); o.newVersion = await k.title(); await k.choose(1); o.first = await k.title(); return o; });
        await k.step('Unpublish with text unsaved', async () => { const o = {}; await k.open(C, S.P1); await k.press('Title & Abstract'); await k.choose(1); await k.type(' zqunpublish'); const m = k.mark(); await k.control(W.unpublish); o.asked = (await k.snap('unsaved-unpublish-ask')).i.others; await k.confirm(W.unpublish); const r = await k.snap('unsaved-unpublish-done'); Object.assign(o, k.since(m), {left: r.i.left, same: await k.title()}); return o; });
        // read-only pages: what a person who may not edit can type, what "Save" does, how it is lost
        for (const [who, view] of [['sn', 'editorial'], ...(isOPS ? [] : [['le', 'editorial'], ['au', 'mySubmissions']])]) await k.step(`read-only: ${who}`, async () => {
            await k.as(C, who); await k.open(C, S.R, {view}); await k.press('Title & Abstract'); const o = {before: await k.title()}; await k.ready('abstract'); const m = k.mark();
            await prim('[name^="prefix"]').click(); await page.keyboard.type('Zq'); o.prefix = await prim('[name^="prefix"]').inputValue(); o.title = await k.type(' zqread'); o.abstract = await k.type(' zqread', {field: 'abstract'}); o.prefixDisabled = await prim('[name^="prefix"]').isDisabled();
            await k.saveBtn().click({force: true, timeout: 4000}).catch((e) => { o.press = flat(e.message, 100); }); await sleep(1500); const s = await k.snap(`readonly-${who}-typed`); Object.assign(o, {save: s.i.save, primary: s.i.primary, notices: s.s.notices, over: s.i.others, ...k.since(m)});
            await loc(page, `read-only "Save" (${who})`, k.saveBtn()); await k.press('Metadata'); await prim('[name^="coverage"]').click(); await page.keyboard.type('Zqcoverage'); o.coverage = await k.coverage(); const kw = prim('input[id*="keywords"]'); if (await kw.count()) { await kw.click(); await page.keyboard.type('zqword'); await sleep(900); await page.keyboard.press('Enter'); await sleep(500); } o.metadata = (await k.snap(`readonly-${who}-md-typed`)).i.primary;
            if (await k.press('Permissions & Disclosure')) { const ov = k.region('primary-items').getByRole('button', {name: 'Override'}); o.overrides = await ov.count(); if (o.overrides) { await ov.first().click(); await sleep(400); } const r = await k.snap(`readonly-${who}-pd-override`); o.pd = {save: r.i.save, primary: r.i.primary}; }
            await k.press('Title & Abstract'); o.backTitle = await k.title(); o.left = k.since(m); await page.reload(); await k.settle(); await k.press('Title & Abstract'); o.reloaded = [await k.title(), await prim('[name^="prefix"]').inputValue()]; await k.press('Metadata'); o.coverageReloaded = await k.coverage(); return o;
        });
    });

    // ================================================================================================================== log
    await part('log', async (k) => {
        const {page} = k; let C; const S = {}; const META = 'Submission metadata updated';
        await k.step('seed', async () => {
            C = await context('w', {mgr: ['manager'], mb: ['manager'], se: ['sectionEditor'], au: ['author'], nw: ['sectionEditor']});
            const participants = [C.p('se', 'sectionEditor')]; S.A = await C.sub('A', {...toProd, participants}); S.B = await C.sub('B', {...toProd, participants, published: true, ...issue1}); return {t: C.t, S};
        });
        let last = {}; const adds = async (s, label) => { await k.as(C, 'mgr'); const rows = await k.history(C, s, label), old = [...(last[s.id] || [])]; last[s.id] = rows; return rows.filter((r) => { const i = old.indexOf(r); if (i < 0) return true; old.splice(i, 1); return false; }); };
        const notices = () => String(sql(app, `select count(*) from notifications where context_id=${C.id}`)).trim();
        const everyone = ['mgr', 'mb', 'se', 'au', 'nw']; const mails = async (at) => { await sleep(4000); const o = {}; for (const u of [...everyone.map((x) => `${C.t}${x}`), 'admin']) o[u.replace(C.t, '')] = await app.mail.count({to: `${u}@mail.test`, since: at}); return o; };
        await k.step('before', async () => { const a = await adds(S.A, 'a-before'); const b = await adds(S.B, 'b-before'); return {a, b}; });
        await k.step('one save on each page', async () => {
            const at = new Date(Date.now() - 1000); const o = {notifications: notices()}; await k.as(C, 'mgr'); await k.open(C, S.A); await k.press('Title & Abstract'); await k.type(' saved'); o.ta = await k.save(); await k.press('Metadata'); await k.coverage(); await k.region('primary-items').locator('[name^="coverage"]').first().fill('Everywhere'); o.md = await k.save();
            await k.press('Permissions & Disclosure'); await sleep(600); const y = k.region('primary-items').locator('.pkpFormField').filter({has: page.locator('[name="copyrightYear"]')}); if (await y.getByRole('button', {name: 'Override'}).count()) await y.getByRole('button', {name: 'Override'}).click(); await y.locator('input[name="copyrightYear"]').fill('2024'); o.pd = await k.save(); await k.snap('three-saves');
            o.notificationsAfter = notices(); o.mail = await mails(at); o.adds = await adds(S.A, 'a-three'); return o;
        });
        await k.step('a save with nothing changed', async () => { await k.as(C, 'mgr'); await k.open(C, S.A); await k.press('Title & Abstract'); await k.ready(); const o = {save: await k.save()}; o.adds = await adds(S.A, 'a-unchanged'); return o; });
        await k.step('a refused save', async () => { await k.as(C, 'mgr'); await k.open(C, S.A); await k.press('Title & Abstract'); const id = await k.ready(); const b = page.frameLocator(`[id="${id}_ifr"]`).locator('body'); await b.click(); await b.press('ControlOrMeta+A'); await b.press('Delete'); const o = {save: await k.save()}; o.screen = (await k.snap('refused')).i.primary; o.adds = await adds(S.A, 'a-refused'); return o; });
        await k.step('the Section Editor saves', async () => { await k.as(C, 'se'); await k.open(C, S.A); await k.press('Title & Abstract'); await k.type(' moderated'); const o = {save: await k.save()}; o.adds = await adds(S.A, 'a-se'); return o; });
        await k.step('Login As', async () => {
            const o = {}; await signIn(page, 'admin', {contextPath: C.t}); k.forget(); await page.goto(app.url(`/index.php/${C.t}/en/management/settings/access`)); await idle(page); const row = page.locator('table tr').filter({hasText: `${C.t}mb@mail.test`}).first(); await row.waitFor({timeout: T}); await row.locator('button').last().click(); await sleep(400);
            o.items = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await page.getByRole('menuitem').filter({hasText: /^\s*Login As\s*$/i}).first().click(); await sleep(900); const d = page.locator('[role="dialog"]:visible').last(); o.asks = flat(await d.innerText().catch(() => null), 200); await k.snap('login-as-ask'); const ok = d.getByRole('button', {name: /^(OK|Login As|Yes)$/}).first(); if (await ok.count()) await ok.click(); await page.waitForLoadState('load'); await sleep(2500); await idle(page);
            const at = new Date(Date.now() - 1000); await k.open(C, S.A); o.header = flat((await k.snap('login-as-open')).s.text?.header, 200); await k.press('Title & Abstract'); await k.type(' impersonated'); o.save = await k.save(); await k.snap('login-as-saved'); o.mail = await mails(at);
            await page.goto(app.url(`/index.php/${C.t}/en/login/signOut`)); k.forget(); o.adds = await adds(S.A, 'a-loginas'); const all = flat(await page.locator('[role="dialog"]').filter({has: page.locator('.pkp_controllers_informationCenter')}).last().innerText(), 4000); o.saysActingAs = /acting as|logged in as|on behalf/i.test(all); o.names = {admin: /admin/i.test(all), account: all.includes(C.name('mb'))}; return o;
        });
        await k.step('the reset tool on a one-version and a two-version item', async () => {
            const o = {}; await k.as(C, 'mgr'); await k.open(C, S.B); await k.press('Title & Abstract'); o.version = (await k.newVersion('b-v2')).left; o.versionAdds = await adds(S.B, 'b-version'); await page.goto(app.url(`/index.php/${C.t}/en/management/tools`)); await page.locator('#managementTabs').waitFor({timeout: T}); await idle(page); await page.locator('#managementTabs').getByRole('link', {name: 'Permissions', exact: true}).click(); const b = page.locator('#resetPermissionsFormButton'); await b.waitFor({timeout: T}); await idle(page); const m = k.mark(); const at = new Date(Date.now() - 1000);
            await b.click(); await page.getByText(/permissions were successfully reset\./).first().waitFor({timeout: 30_000}).catch(() => {}); const s = await k.snap('reset'); o.notices = s.s.notices; Object.assign(o, k.since(m)); o.mail = await mails(at); o.addsB = await adds(S.B, 'b-reset'); o.addsA = await adds(S.A, 'a-reset'); o.metaRowsB = last[S.B.id].filter((r) => r.includes(META)).length; return o;
        });
        await k.step('mail control: an assignment', async () => { const at = new Date(Date.now() - 1000); await k.as(C, 'mgr'); await page.goto('about:blank'); const p = k.people(C); await p.goto(S.A.id, {menuKey: PROD}); const w = await p.openAssign(); await w.chooseRole(ROLE.se); await w.search('Nw'); await w.choosePerson(C.name('nw')); const x = (await w.templateOptions()).map((y) => String(y).trim()).filter(Boolean); if (x.length) await w.chooseTemplate(x[0]); else await w.typeMessage('A message.'); await w.ok(); return {mail: await mails(at), notifications: notices()}; });
    });

    // ============================================================================================================== purpose
    await part('purpose', async (k) => {
        const {page} = k; let C; const S = {}; const ask = 'request';
        await k.step('seed', async () => {
            C = await context('p', {mgr: ['manager'], au: ['author']}, {metadata: Object.fromEntries(['keywords', 'subjects', 'disciplines', 'agencies', 'coverage', 'rights', 'source', 'type', 'dataAvailability'].map((x) => [x, ask])), enablePublisherId: ['publication'], context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}});
            S.P = await C.sub('P', {...toProd, abstract: 'An abstract.'}); S.W = await C.sub('W', {submitted: false, abstract: 'An abstract.', ...(isOPS ? {galleys: [{label: 'PDF', file: 'preprint.pdf'}]} : {files: [{file: 'article.pdf'}]})}); return {t: C.t, S};
        });
        const labels = (root) => root.locator('.pkpFormFieldLabel, legend').evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.textContent.replace(/\s+/g, ' ').trim()));
        await k.step('the manager\'s three pages', async () => { await k.as(C, 'mgr'); await k.open(C, S.P); const o = {}; for (const e of ['Title & Abstract', 'Metadata', 'Permissions & Disclosure']) { await k.press(e); await sleep(700); const r = (await k.snap(`mgr-${e}`)).i; o[e] = {labels: await labels(k.region('primary-items')), left: r.left}; } return o; });
        await k.step('the default license set on screen', async () => { await page.goto(app.url(`/index.php/${C.t}/en/management/settings/distribution`)); await idle(page); const f = page.locator('form').filter({has: page.locator('input[name="licenseUrl"]')}).first(); if (!(await f.isVisible())) await page.getByRole('tab', {name: 'License', exact: true}).first().click(); await f.locator('input[name="licenseUrl"]').first().waitFor({timeout: T}); await f.locator('input[name="copyrightHolderType"][value="context"]').check(); await f.locator('input[name="licenseUrl"][value*="licenses/by/4.0"]').check(); const w = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const st = (await w).status(); await k.snap('license-set'); return st; });
        await k.step('statement and terms saved, published', async () => {
            const o = {}; await k.open(C, S.P); await k.press('Metadata'); await sleep(600); const id = await page.evaluate(() => (window.tinymce ? window.tinymce.get().map((e) => e.id).filter((x) => /dataAvailability/i.test(x)) : []).filter((x) => /en$/.test(x)).pop() || null); o.editor = id;
            if (id) { await page.waitForFunction((x) => window.tinymce.get(x).initialized, id); const b = page.frameLocator(`[id="${id}_ifr"]`).locator('body'); await b.click(); await b.pressSequentially('Data are in the repository zqdata.'); } o.saved = await k.save(); await k.press('Title & Abstract'); o.publish = await k.publish('purpose-publish'); return o;
        });
        await k.step('signed out: the public page', async () => { await page.context().clearCookies(); k.forget(); const kind = isOJS ? 'article/view' : isOMP ? 'catalog/book' : 'preprint/view'; const r = await page.goto(app.url(`/index.php/${C.t}/en/${kind}/${S.P.id}`)); await idle(page); const s = await k.snap('reader'); const t = flat(await page.locator('body').innerText(), 6000); return {status: r.status(), url: rel(page.url()), data: (t.match(/.{0,60}zqdata.{0,20}/) || [])[0], license: (t.match(/.{0,40}(Copyright \(c\)|licensed under).{0,140}/) || [])[0], headings: await page.locator('h1,h2,h3').allInnerTexts().then((x) => x.map((y) => flat(y, 60))), notices: s.s.notices}; });
        await k.step('the Author\'s wizard', async () => {
            await k.as(C, 'au'); await page.goto(app.url(`/index.php/${C.t}/en/submission?id=${S.W.id}`)); await page.locator('.pkpSteps').waitFor({timeout: T}); await idle(page); await sleep(800); const o = {}; const cur = () => page.locator('.pkpSteps__step__label--current').innerText().then((x) => flat(x, 60).replace(/^\d+\s*/, ''));
            for (let i = 0; i < 7; i++) { const c = await cur(); const box = page.locator('.pkpStep:visible').first(); o[c] = await labels((await box.count()) ? box : page.locator('main')); await k.snap(`wizard-${c}`); if (c === 'Review') break; await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click(); await page.waitForFunction((f) => { const e = document.querySelector('.pkpSteps__step__label--current'); return e && !e.textContent.replace(/\s+/g, ' ').includes(f); }, c, {timeout: T}).catch(() => {}); await k.wait(700); }
            return o;
        });
    });
    note(`k1.js: parts ${PARTS.join(',')} on ${app.name} ${RUN}: facts in ccK1/<part>-facts-${RUN}-${app.name}.json`);
});
