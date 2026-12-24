// U49 on stable-3_5_0, claim check chunk K4: new versions: the "Create New Version" dialog, "All Versions", the reader page's date
// line and "Versions" list, version addresses, numbering, the new-version email (spec
// lines/stable-3_5_0/docs/specs/U49-publish-schedule-and-versions.md: Rules 11, 11a, 11c, 12, 13, the side effect "A new version was
// created", register A1, A6, A18, retired A4, A5, A9, A11, A20; notes i, r, s, t, y, f-a1, f-a6, f-a18).
//
// One scratch context per app and run (tag u49k4<run>…). PART= one or more of (comma separated, default all, this order; `seed`
// writes outFile('k4-seed.json'), which the others read, so a part alone needs a seed of the same PROBE_RUN; every part that
// changes a submission has its own ones, so a second run of such a part needs a new seed):
//   seed      context, users, submissions (a second contributor by SQL: no seed key makes one on this version)
//   create    F, everything on it: every publication page of version 1, the dialog, "No", "Yes", every page of version 2, the
//             readers' page through draft and publish, the draft's addresses signed out and signed in
//   landing   the page shown after "Yes", from "Metadata", from the entry page with typed text, {OJS OMP} from Copyediting
//   dates     A6: published 2025-03-15 and published today; the draft aged by SQL; the draft's own date saved four ways; the
//             draft published; a third version; {OMP} the chapter's page
//   numbers   versions 2 and 3 made and published, 3 unpublished, then 2, then 1; every version's buttons
//   galley    {OJS OPS} a galley given a URL Path on the draft alone, typed by number and by path, before and after the publish
//   log       A18: the Activity Log over "Create New Version", with an HTML galley's or format's dependent file (uploaded on
//             screen while version 1 is taken back: a published version's galley window offers no upload)
//   mail      who gets the email and the task notice: creator unassigned, creator assigned, after an unsubscribe; the email's link and the notice pressed
//   twice     "Yes" pressed twice in a row; "Yes" in a second tab left open from before
//   emails    Settings › Workflow › Emails: how the email describes itself
//
// Run (each app twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U49-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U49-stable-3_5_0/K4/k4.js
// Facts: k4-facts-<run>-<app>.json; each screen k4-<label>-<run>-<app>.json / .png; parts that died: k4-summary. Nothing else is read.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'create', 'landing', 'dates', 'numbers', 'galley', 'log', 'mail', 'twice', 'emails'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 600));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const REAL = '2025-03-15';

/** The workflow panel as data. */
const wfInfo = (page) => page.evaluate(() => {
    const vis = (e) => !!(e && e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden');
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    const header = document.querySelector('[data-cy="sidemodal-header"]');
    const root = header ? header.closest('[role=dialog]') || header.parentElement : null;
    const others = [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter((d) => vis(d) && d !== root && !(root && (d.contains(root) || root.contains(d)))).map((d) => txt(d).slice(0, 1200));
    if (!root) return {panel: false, others, body: txt(document.body).slice(0, 300)};
    const q = (n) => root.querySelector(`[data-cy="workflow-${n}"]`);
    const btns = (e) => (e ? [...e.querySelectorAll('button, a')].filter(vis).map((b) => (txt(b) || b.getAttribute('aria-label')) + (b.disabled ? ' [disabled]' : '')).filter(Boolean) : null);
    const [prim, cl, cr] = ['primary-items', 'controls-left', 'controls-right'].map(q);
    const editors = prim ? [...prim.querySelectorAll('iframe')].filter(vis).map((f) => `${f.id.replace(/_ifr$/, '')}=${f.contentDocument ? txt(f.contentDocument.body) : '?'}`) : null;
    const fields = prim ? [...prim.querySelectorAll('input:not([type=hidden]), select, textarea')].filter(vis).map((x) => `${x.name || x.id}=${/checkbox|radio/.test(x.type) ? x.checked : x.value}`) : null;
    return {panel: true, header: txt(header), headerButtons: btns(header), heading: txt(root.querySelector('.pkp-modal-scroll-container h2')), left: txt(cl), right: btns(cr), primary: prim ? txt(prim).slice(0, 1600) : null, editors, fields,
        menu: [...root.querySelectorAll('nav a')].filter(vis).map((a) => (a.textContent || '').trim().replace(/\s+/g, ' ')), others};
}).catch((e) => ({error: String(e.message)}));

/** The dialog on top as data, every control it holds. */
const dialogInfo = (page) => page.evaluate(() => {
    const d = [...document.querySelectorAll('[data-cy="dialog"]')].filter((e) => e.getClientRects().length > 0).pop(); if (!d) return null;
    const txt = (e) => (e ? e.innerText.trim().replace(/\s+/g, ' ') : null);
    return {title: txt(d.querySelector('h1, h2')), message: txt(d.querySelector('.modal-content')), buttons: [...d.querySelectorAll('button, a')].map(txt), fields: [...d.querySelectorAll('input, select, textarea, [role=radio], [role=checkbox], [role=combobox]')].map((e) => e.name || e.id || e.tagName)};
});

/** A public page of the item as data: the date line, the "Versions" list, every line that speaks of a version or an update. */
const readerInfo = (page) => page.evaluate(() => {
    const txt = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
    const block = document.querySelector('.item.date_published, .item.published');
    const main = block && [...block.querySelectorAll('.sub_item')].find((s) => !s.classList.contains('versions'));
    const list = document.querySelector('.sub_item.versions');
    const body = document.body ? document.body.innerText : '';
    return {title: document.title, h1: txt(document.querySelector('h1.page_title, h1.title, h1')), label: txt(main && main.querySelector('.label')), line: txt(main && main.querySelector('.value')),
        versionsHeading: txt(list && list.querySelector('.label')), versions: list ? [...list.querySelectorAll('li')].map((li) => { const a = li.querySelector('a'); return txt(li) + (a ? ` -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}` : ''); }) : [],
        says: body.split('\n').map((s) => s.trim()).filter((s) => /version|updated?\b|outdated|revis|correct|amend|change/i.test(s)).slice(0, 20),
        meta: [...document.querySelectorAll('meta[name]')].filter((m) => /date|robots/i.test(m.name)).map((m) => `${m.name}=${m.content}`),
        files: [...document.querySelectorAll('a.obj_galley_link, a.cmp_download_link, .galleys_links a, .files a, .chapters a, .publication_formats a')].map((a) => `${txt(a)} -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`), body: body.replace(/\s+/g, ' ').trim().slice(0, 200)};
}).catch((e) => ({error: String(e.message).slice(0, 200)}));

forEachApp(async (app) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => app.name === n);
    const PUBLISH = isOPS ? 'Post' : 'Publish'; const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish'; const CREATE = 'Create New Version';
    const ENTRY = isOJS ? 'Issue' : isOMP ? 'Catalog Entry' : 'Preprint entry'; const FILES = isOMP ? 'Publication Formats' : 'Galleys'; const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const HTML = isOPS ? 'preprint.html' : 'article.html';
    const seedFile = outFile('k4-seed.json');
    const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k4 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 240)); };
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 6).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        if (Object.keys(o).length) fact(name, o);
        record('k4-facts', facts, {merge: true}); record('k4-summary', parts, {merge: true});
    }

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u49k4${RUN}`); const u = (k) => `${t}${k}`;
        const roles = {mgr: 'manager', mm: 'manager', se: 'sectionEditor', au: 'author', rd: 'reader', ...(isOPS ? {} : {ed: 'editor', le: 'layoutEditor', rv: 'externalReviewer', rx: 'externalReviewer'})};
        await app.api.createContext({tag: t, context: {contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`}, users: Object.entries(roles).map(([k, r]) => ({username: u(k), roles: [r]})),
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {})});
        const S = {t, subs: {}};
        const P = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']};
        const live = {published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {})}; const old = {...live, datePublished: REAL};
        const files = (list) => (isOMP ? {publicationFormats: list.map(([name, file]) => ({name, file}))} : {galleys: list.map(([label, file]) => ({label, locale: 'en', file}))});
        const mk = async (k, spec) => {
            try { const r = await app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: u('au'), title: `${k} k4 ${t}`, ...spec}); S.subs[k] = {id: r.submissionId, pub: r.publicationId, galleys: r.galleys, chapters: r.chapters}; } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 400)}; }
            console.log(app.name, 'seed', k, JSON.stringify(S.subs[k]));
        };
        const chapter = isOMP ? {chapters: [{title: 'Chapter One', authors: [u('au')], files: ['publicationFormats.1'], page: true}, {title: 'Chapter Two', authors: [u('au')]}]} : {};
        await mk('F', {...P, ...old, ...files([['PDF', PDF], ['HTML', HTML]]), ...chapter, subtitle: 'The subtitle', keywords: ['alpha', 'beta'], citationsRaw: 'Alpha study 2020.\nBeta study 2021.', copyrightHolder: 'Holder Hall', copyrightYear: 2024});
        for (const k of ['L1', 'L2']) await mk(k, {...P, ...live});
        if (!isOPS) for (const k of ['C1', 'C2']) await mk(k, {decisions: ['skipExternalReview'], ...live});
        await mk('D', {...P, ...old, ...(isOMP ? {...files([['PDF', PDF]]), chapters: [{title: 'Dated Chapter', authors: [u('au')], page: true}]} : {})}); await mk('T', {...P, ...live}); await mk('N', {...P, ...live});
        if (!isOMP) await mk('G', {...P, ...old, ...files([['PDF', PDF]])});
        await mk('LG', {...P, ...live, ...files([['PDF', PDF], ['HTML', HTML]])});
        const some = [{username: u('se'), role: 'sectionEditor'}, ...(isOPS ? [] : [{username: u('le'), role: 'layoutEditor'}])];
        const reviewed = isOPS ? {} : {decisions: ['sendExternalReview', 'accept', 'sendToProduction'], reviewRounds: [{reviewers: [{username: u('rv'), status: 'accepted'}, {username: u('rx'), status: 'completed'}]}]};
        await mk('M', {...reviewed, ...live, participants: some}); await mk('M2', {...reviewed, ...live, participants: [...some, {username: u('mm'), role: 'manager'}, ...(isOPS ? [] : [{username: u('ed'), role: 'editor'}])]});
        await mk('W1', {...P, ...live}); await mk('W2', {...P, ...live});
        // a second contributor on F, copied from the first
        const pub = S.subs.F.pub; const first = String(sql(app, `select author_id from authors where publication_id=${pub} order by seq, author_id`)).split('\n')[0];
        const id = sql(app, `insert into authors (email, include_in_browse, publication_id, seq, user_group_id) select 'k4second@mail.test', 1, publication_id, 1, user_group_id from authors where author_id=${first} returning author_id`).split('\n')[0];
        sql(app, `insert into author_settings (author_id, locale, setting_name, setting_value) select ${id}, locale, setting_name, case when setting_name='givenName' then 'Second' else setting_value end from author_settings where author_id=${first}`);
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2));
        note(`K4 [${app.name}] ${RUN}: scratch context ${t}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
        fact('seed', S);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8'));
    const at = (p) => app.url(`/index.php/${S.t}/en${p}`);
    const wf = (k) => at(`/dashboard/editorial?workflowSubmissionId=${S.subs[k].id}`);
    const OP = isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/';
    const pubUrl = (k, rest = '') => at(`${OP}${S.subs[k].id}${rest}`);
    const db = (k) => String(sql(app, `select publication_id, version, status, coalesce(date_published::text,'-')${isOJS ? ", coalesce(issue_id::text,'-')" : ''} from publications where submission_id=${S.subs[k].id} order by publication_id`)).split('\n');
    const pubOf = (k, n) => String(sql(app, `select publication_id from publications where submission_id=${S.subs[k].id} and version=${n} order by publication_id`)).split('\n')[0];
    const {page, close} = await launch(app); const guest = await launch(app); const other = await launch(app);
    const errs = []; const bad = []; const sent = []; const asked = [];
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push(m.text().slice(0, 260)); });
    page.on('pageerror', (e) => errs.push(`pageerror ${String(e.message).slice(0, 260)}`));
    page.on('response', (r) => {
        const q = r.request(); if (r.status() >= 400) bad.push(`${r.status()} ${q.method()} ${rel(r.url()).slice(0, 180)}`);
        if (q.method() !== 'GET' && /\/api\/|\$\$\$call/.test(r.url())) sent.push(`${r.status()} ${q.headers()['x-http-method-override'] || q.method()} ${rel(r.url()).replace(/^.*\/api\/v1/, '').slice(0, 140)} ${flat(q.postData(), 240) || ''}`);
    });
    page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const marks = () => ({e: errs.length, b: bad.length, s: sent.length, d: asked.length});
    const since = (m) => ({errors: errs.slice(m.e), bad: bad.slice(m.b), sent: sent.slice(m.s), asked: asked.slice(m.d)});
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]');
    const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`);
    const top = () => page.getByRole('dialog').last();
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };
    const as = async (who, pg = page) => { await signIn(pg, `${S.t}${who}`, {contextPath: S.t}); await idle(pg); };
    async function settle() {
        await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: 30000}).catch(() => {});
        await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}).catch(() => {});
        await wait(500);
    }
    async function snap(label, m = marks()) {
        const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await wfInfo(page); const d = await dialogInfo(page);
        record(`k4-${label}`, {...s, info: i, dialog: d}); await shot(page, `k4-${label}`).catch(() => {});
        return {header: i.header, heading: i.heading, left: i.left, right: i.right, menu: i.menu, dialog: d, notices: s.notices, url: rel(page.url()), ...since(m)};
    }
    async function press(label, snapLabel) {
        const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`)}).last();
        if (!(await l.count())) return {missing: label, menu: (await wfInfo(page)).menu};
        const m = marks(); await l.click({timeout: 10000}); await wait(900); return snap(snapLabel, m);
    }
    async function open(k, label) { const m = marks(); await page.goto('about:blank'); await page.goto(wf(k)); await settle(); return snap(label, m); }
    async function ta(k, label) { await page.goto('about:blank'); await page.goto(wf(k)); await settle(); return press('Title & Abstract', label); }
    async function right(name, label) {
        const b = region('controls-right').getByRole('button', {name, exact: true}); if (!(await b.count())) return {missing: name, right: (await wfInfo(page)).right};
        await loc(page, `controls-right: ${name}`, b); const m = marks(); await b.first().click({timeout: 8000}); await wait(1200); return snap(label, m);
    }
    const dialogButton = (name) => page.locator('[data-cy="dialog"]').last().getByRole('button', {name, exact: true});
    const menuButton = () => region('controls-left').locator('button[aria-haspopup="menu"]').last();
    async function items() { if (!(await menuButton().count())) return null; await menuButton().click(); await page.waitForTimeout(500); const r = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await menuButton().click(); await page.waitForTimeout(400); return r; }
    async function choose(n, label) { const m = marks(); await menuButton().click(); await page.waitForTimeout(400); await page.getByRole('menuitem').nth(n - 1).click(); await page.waitForTimeout(900); await wait(); return snap(label, m); }
    /** "Create New Version" and "Yes" from the page that is open; the page shown right after, and its version list. */
    async function create(k, label) {
        const o = {ask: await right(CREATE, `${label}-ask`)}; if (o.ask.missing) return o;
        const m = marks(); await dialogButton('Yes').click(); await wait(2500); o.after = await snap(`${label}-created`, m); o.items = await items(); o.db = db(k); return o;
    }
    /** The publish button pressed and the window confirmed. The version already carries its issue. */
    async function publish(label) {
        let press_ = await right(PUBLISH, `${label}-press`); if (press_.missing && isOJS) press_ = await right('Schedule For Publication', `${label}-press`); const o = {press: press_}; if (o.press.missing) return o;
        const b = page.locator('.pkpWorkflow__publishModal .pkpFormPage__footer button').last(); if (!(await b.count())) return {...o, noWindow: flat(await top().innerText(), 300)};
        o.window = flat(await page.locator('.pkpWorkflow__publishModal').last().innerText(), 300); const m = marks(); await b.click({timeout: 8000}); await wait(2200); o.after = await snap(`${label}-after`, m); return o;
    }
    async function takeBack(label) { const o = {press: await right(UNPUBLISH, `${label}-ask`)}; if (o.press.missing) return o; const b = page.locator('[data-cy="dialog"]').last().getByRole('button').first(); o.pressed = flat(await b.innerText()); await b.click(); await wait(2200); o.after = await snap(`${label}-done`); return o; }
    async function setDate(value, label) {
        const o = {page: await press(ENTRY, `${label}-entry`)}; const f = region('primary-items').locator('[name="datePublished"]').first(); await f.fill(value); await f.blur();
        const m = marks(); await region('primary-items').locator('.pkpFormPage__footer button').last().click(); await wait(1800); const s = await snap(`${label}-saved`, m); return {left: s.left, sent: s.sent, bad: s.bad, errors: s.errors};
    }
    /** An address opened by a visitor (or in another signed-in browser). */
    async function read(url, label, pg = guest.page) {
        const r = await pg.goto(url).catch((e) => ({err: String(e.message).slice(0, 160)})); await idle(pg).catch(() => {});
        const s = await screen(pg).catch(() => ({})); const i = await readerInfo(pg); record(`k4-read-${label}`, {...s, info: i}); await shot(pg, `k4-read-${label}`).catch(() => {});
        return {asked: rel(url), landed: rel(pg.url()), status: r && r.status ? r.status() : r, ...i};
    }
    const brief = (r) => ({asked: r.asked, landed: r.landed, status: r.status, label: r.label, line: r.line, versions: r.versions, h1: r.h1, body: r.status === 200 ? undefined : r.body});
    /** An address asked without following a forward: each hop's status and target. */
    async function hops(url, pg = guest.page) {
        const out = []; let u = url;
        for (let n = 0; n < 6; n++) { const r = await pg.request.get(u, {maxRedirects: 0}).catch((e) => ({err: String(e.message).slice(0, 160)})); if (r.err) { out.push(r.err); break; } const l = r.headers().location; out.push(`${r.status()} ${rel(u)}${l ? '' : ` [${(r.headers()['content-type'] || '').split(';')[0]}]`}`); if (!l) break; u = new URL(l, u).href; }
        return out;
    }
    const CHANGE = /version|update|revis|correct|amend|chang|reason/i;
    /** Every page of the version shown, read whole. */
    async function pages(label) {
        const o = {}; const menu = (await wfInfo(page)).menu;
        for (const e of menu.slice(menu.indexOf('Title & Abstract'))) { const r = await press(e, `${label}-${e.replace(/\W+/g, '')}`); await page.waitForTimeout(400); const i = await wfInfo(page); o[e] = {left: i.left, text: i.primary, editors: i.editors, fields: i.fields, speaksOfChange: `${i.primary} ${(i.fields || []).join(' ')}`.split(/(?<=[.:?])\s|\s{2,}/).filter((x) => CHANGE.test(x)).map((x) => flat(x, 200)), errors: r.errors, bad: r.bad}; }
        return o;
    }
    async function log(label) {
        const b = panel().locator('[data-cy="sidemodal-header"]').getByRole('button', {name: 'Activity Log'}).first(); await b.click(); await wait(2500);
        const s = await screen(page); record(`k4-${label}`, s); await shot(page, `k4-${label}`).catch(() => {});
        const rows = (await page.locator('[role="dialog"] tr.gridRow').allInnerTexts()).map((x) => flat(x, 240)); await top().getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(1200); return rows;
    }
    /** The lines a log gained, as a set difference (lines of one second come in no set order). */
    const gained = (before, after) => { const left = [...before]; return after.filter((x) => { const i = left.indexOf(x); if (i < 0) return true; left.splice(i, 1); return false; }); };

    try {
        await as('mgr');
        if (on('create')) await sect('create', async (o) => {
            o.before = await read(pubUrl('F'), 'F-before'); o.open = await open('F', 'cr-open'); o.ta = await press('Title & Abstract', 'cr-ta'); o.items1 = await items(); o.v1 = await pages('cr-v1'); o.logBefore = await log('cr-log1');
            await press('Title & Abstract', 'cr-ta2'); o.ask = await right(CREATE, 'cr-ask'); await loc(page, 'the "Create New Version" dialog: Yes', dialogButton('Yes'));
            const m = marks(); await dialogButton('No').click(); await wait(1200); o.no = await snap('cr-no', m); o.noItems = await items(); o.noDb = db('F'); await page.reload(); await settle(); await press('Title & Abstract', 'cr-no-re'); o.noItemsReloaded = await items();
            o.yes = await create('F', 'cr'); o.reloaded = await open('F', 'cr-re'); await press('Title & Abstract', 'cr-re-ta'); o.itemsReloaded = await items(); o.v2 = await pages('cr-v2'); const log2 = await log('cr-log2'); o.logGained = gained(o.logBefore, log2);
            o.draft = await read(pubUrl('F'), 'F-draft'); await as('rd', other.page); o.draftReader = brief(await read(pubUrl('F'), 'F-draft-rd', other.page)); o.draftManager = brief(await read(pubUrl('F'), 'F-draft-mgr', page));
            // version 2 retitled and saved: readers keep version 1
            await ta('F', 'cr-t'); const f = region('primary-items').frameLocator('iframe[id*="-title-control-en"]').first().locator('body'); await f.click(); await page.keyboard.press('End'); await page.keyboard.type(' (revised)'); const ms = marks(); await region('primary-items').locator('.pkpFormPage__footer button').last().click(); await wait(1800); o.retitled = (await snap('cr-retitled', ms)).sent;
            o.draftRetitled = brief(await read(pubUrl('F'), 'F-draft2'));
            // the draft's "Preview" and the addresses
            const popup = page.context().waitForEvent('page', {timeout: 8000}).catch(() => null); const pv = await right('Preview', 'cr-preview'); const w = await popup; const target = w || page; await target.waitForLoadState().catch(() => {}); o.preview = {sameTab: !w, errors: pv.errors, ...(await readerInfo(target)), url: rel(target.url())}; const draftUrl = target.url(); if (w) await w.close(); else await ta('F', 'cr-back');
            o.address = {}; const v2 = pubOf('F', 2); const v1 = S.subs.F.pub; const otherPub = S.subs.D.pub;
            const list = {draft: draftUrl, two: pubUrl('F', '/version/2'), v1: pubUrl('F', `/version/${v1}`), mistyped: pubUrl('F', '/version/999999'), letters: pubUrl('F', '/version/abc'), mixed: pubUrl('F', `/version/${v1}abc`), none: pubUrl('F', '/version'), anothers: pubUrl('F', `/version/${otherPub}`), anothersDraft: pubUrl('D', `/version/${v2}`)};
            for (const [k, u] of Object.entries(list)) o.address[k] = {signedOut: brief(await read(u, `adr-${k}`)), reader: brief(await read(u, `adr-${k}-rd`, other.page)), manager: brief(await read(u, `adr-${k}-mgr`, page))};
            // version 2 published
            await ta('F', 'cr-p'); o.publish = await publish('cr-pub'); o.items2 = await items(); o.db2 = db('F'); o.after = await read(pubUrl('F'), 'F-after'); o.afterV1 = await read(pubUrl('F', `/version/${v1}`), 'F-after-v1'); o.afterV2 = brief(await read(pubUrl('F', `/version/${v2}`), 'F-after-v2'));
        });

        if (on('landing')) await sect('landing', async (o) => {
            await ta('L1', 'la-L1'); await press('Metadata', 'la-L1-md'); o.metadata = await create('L1', 'la-L1');
            await ta('L2', 'la-L2'); await press(ENTRY, 'la-L2-entry'); const f = region('primary-items').locator('input[name="urlPath"]').first(); if (await f.count()) { await f.fill('typed-not-saved'); await f.blur(); }
            o.typed = {field: await f.count(), ...(await create('L2', 'la-L2'))}; await press(ENTRY, 'la-L2-entry2'); o.typed.v2Field = await f.inputValue().catch(() => null); await choose(1, 'la-L2-v1'); await press(ENTRY, 'la-L2-entry1'); o.typed.v1Field = await f.inputValue().catch(() => null);
            if (!isOPS) { o.c1open = await open('C1', 'la-C1'); await press('Title & Abstract', 'la-C1-ta'); o.copyediting = await create('C1', 'la-C1'); o.c1re = await open('C1', 'la-C1-re'); await ta('C2', 'la-C2'); await press(ENTRY, 'la-C2-entry'); o.copyeditingEntry = await create('C2', 'la-C2'); }
        });

        if (on('dates')) await sect('dates', async (o) => {
            const book = async (l) => { if (!isOMP) return undefined; const c = S.subs.D.chapters && S.subs.D.chapters[0] && S.subs.D.chapters[0].id; const src = sql(app, `select source_chapter_id from submission_chapters where chapter_id=${c}`); const r = await read(pubUrl('D', `/chapter/${src}`), `D-ch-${l}`); return {...brief(r), dates: flat(await guest.page.locator('.date_published, .item.date_published').allInnerTexts().then((x) => x.join(' | ')), 300), says: r.says}; };
            const step = async (l) => { o[l] = {...brief(await read(pubUrl('D'), `D-${l}`)), meta: (await readerInfo(guest.page)).meta, chapter: await book(l)}; };
            await step('before'); await ta('D', 'da-D'); o.create = (await create('D', 'da-D')).db; await step('created'); const v2 = pubOf('D', 2);
            o.aged = sql(app, `update publications set last_modified='2025-06-01 10:00:00' where publication_id=${v2} returning last_modified`); await step('aged');
            for (const [l, d] of [['earlier', '2025-01-10'], ['same', REAL], ['later', '2025-06-10'], ['future', '2030-01-01'], ['emptied', '']]) { await ta('D', `da-${l}`); o[`set:${l}`] = await setDate(d, `da-${l}`); o[`db:${l}`] = db('D'); await step(l); }
            await ta('D', 'da-p'); o.publish = (await publish('da-p')).window; o.dbPublished = db('D'); await step('published'); await ta('D', 'da-3'); o.create3 = (await create('D', 'da-3')).db; await step('third');
            o.today = {before: brief(await read(pubUrl('T'), 'T-before'))}; await ta('T', 'da-T'); await create('T', 'da-T'); o.today.after = brief(await read(pubUrl('T'), 'T-after'));
        });

        if (on('numbers')) await sect('numbers', async (o) => {
            const all = async (l) => { await ta('N', `nu-${l}`); const x = {items: await items(), db: db('N')}; for (let n = 1; n <= x.items.length; n++) { const s = await choose(n, `nu-${l}-v${n}`); x[`v${n}`] = {left: s.left, right: s.right, headerButtons: (await wfInfo(page)).headerButtons}; } x.menu = (await wfInfo(page)).menu; x.reader = (({status, line, versions}) => ({status, line, versions}))(await read(pubUrl('N'), `N-${l}`)); return x; };
            for (const n of [2, 3]) { await ta('N', `nu-c${n}`); o[`create${n}`] = (await create('N', `nu-c${n}`)).db; o[`draft${n}`] = await all(`draft${n}`); await ta('N', `nu-p${n}`); await publish(`nu-p${n}`); o[`published${n}`] = await all(`pub${n}`); }
            for (const n of [3, 2, 1]) { await ta('N', `nu-u${n}`); await choose(n, `nu-u${n}-v`); await takeBack(`nu-u${n}`); o[`unpublished${n}`] = await all(`unpub${n}`); }
            // version 3 published again: its number, and version 4 made from it over two versions taken back
            await ta('N', 'nu-again'); o.again = (await publish('nu-again')).after; await ta('N', 'nu-c4'); o.create4 = (await create('N', 'nu-c4')).db; o.draft4 = await all('draft4');
        });

        if (on('galley') && !isOMP) await sect('galley', async (o) => {
            await ta('G', 'ga-G'); o.create = (await create('G', 'ga-G')).db; const v = {1: S.subs.G.pub, 2: pubOf('G', 2)}; const gal = (n) => String(sql(app, `select g.galley_id, coalesce(g.url_path,'-') from publication_galleys g where g.publication_id=${v[n]}`)).split('|');
            const g = {1: gal(1)[0], 2: gal(2)[0]}; await as('mgr', other.page);
            const three = async (l, urls) => { o[l] = {}; for (const [k, u] of Object.entries(urls)) o[l][k] = {signedOut: await hops(u), manager: await hops(u, page), screen: brief(await read(u, `ga-${l}-${k}`, other.page))}; };
            const U2 = (x) => pubUrl('G', `/version/${v[2]}${x}`); const U1 = (x) => pubUrl('G', `/version/${v[1]}${x}`);
            o.linkBefore = (await read(U2(''), 'ga-preview1', other.page)).files; await three('noPath', {number: U2(`/${g[2]}`)});
            await press('Galleys', 'ga-list'); const row = region('primary-items').locator('tr', {hasText: 'PDF'}).first(); await row.getByRole('button', {name: /More Actions/}).click(); await page.waitForTimeout(500); o.rowMenu = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await page.getByRole('menuitem', {name: 'Edit', exact: true}).click(); await wait(1500);
            const box = page.locator('form[id$="GalleyForm"] input[name="urlPath"]').last(); await loc(page, 'the galley window: URL Path', box); await box.fill('pdf'); await box.blur(); const m = marks(); await page.locator('form[id$="GalleyForm"]').last().getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(2000); o.saved = await snap('ga-saved', m); o.rows = {v1: gal(1), v2: gal(2)};
            o.linkAfter = (await read(U2(''), 'ga-preview2', other.page)).files; await three('path', {number: U2(`/${g[2]}`), path: U2('/pdf'), v1number: U1(`/${g[1]}`), v1path: U1('/pdf'), current: pubUrl('G', '/pdf')});
            await ta('G', 'ga-p'); o.publish = (await publish('ga-p')).window; await three('published', {number: U2(`/${g[2]}`), path: U2('/pdf'), v1number: U1(`/${g[1]}`), current: pubUrl('G', '/pdf')});
            await ta('G', 'ga-3'); o.create3 = (await create('G', 'ga-3')).db; v[3] = pubOf('G', 3); g[3] = gal(3)[0]; o.v3row = gal(3); const U3 = (x) => pubUrl('G', `/version/${v[3]}${x}`); o.link3 = (await read(U3(''), 'ga-preview3', other.page)).files; await three('third', {number: U3(`/${g[3]}`), path: U3('/pdf')});
        });

        if (on('log')) await sect('log', async (o) => {
            // the HTML file's dependent file, added on screen
            await ta('LG', 'lo-LG'); await takeBack('lo-LG'); await press(FILES, 'lo-files'); try {
                if (isOMP) { const a = page.locator('tr', {hasText: HTML}).last(); await a.locator('a.show_extras').click(); await page.waitForTimeout(500); await page.locator('tr.row_controls:visible a', {hasText: /^\s*(Edit|Edit Metadata)\s*$/}).last().click(); } else { const row = region('primary-items').locator('tr', {hasText: 'HTML'}).first(); await row.getByRole('button', {name: /More Actions/}).click(); await page.waitForTimeout(500); await page.getByRole('menuitem', {name: 'Edit', exact: true}).click(); }
                await wait(2000); o.window = await snap('lo-window'); await page.locator('a:visible', {hasText: /^\s*Upload File\s*$/}).last().click(); await wait(2000); o.wizard = (await snap('lo-wizard')).url;
                const g = page.locator('select[id^="genreId"]').last(); const v = await g.locator('option').evaluateAll((os) => (os.find((x) => /Image/.test(x.textContent)) || {}).value); await g.selectOption(v); await wait(800); await page.locator('input[type="file"]').last().setInputFiles(path.join(app.root, '..', '..', '..', 'lines/stable-3_5_0/apps', app.name, 'playwright/fixtures/files/figure.png')); await wait(2500);
                for (const b of ['Continue', 'Continue', 'Complete']) { await page.getByRole('button', {name: b, exact: true}).last().click(); await wait(2000); } o.uploaded = await snap('lo-uploaded');
            } catch (e) { o.dependentFailed = String(e.message).slice(0, 400); await snap('lo-dependent-failed'); }
            o.files = String(sql(app, `select submission_file_id, file_id, file_stage, assoc_type, assoc_id from submission_files where submission_id=${S.subs.LG.id} order by 1`)).split('\n');
            await ta('LG', 'lo-p'); o.publishedAgain = (await publish('lo-p')).window; await ta('LG', 'lo-a'); const before = await log('lo-before'); o.before = before.length; o.create = (await create('LG', 'lo')).db; const after = await log('lo-after'); o.gained = gained(before, after); o.filesAfter = String(sql(app, `select submission_file_id, file_id, file_stage, assoc_type, assoc_id from submission_files where submission_id=${S.subs.LG.id} order by 1`)).split('\n');
            o.stored = String(sql(app, `select e.log_id, e.message, coalesce(u.username,'-') from event_log e left join users u on u.user_id=e.user_id where e.assoc_type=1048585 and e.assoc_id=${S.subs.LG.id} order by e.log_id desc limit 12`)).split('\n');
        });

        if (on('mail')) await sect('mail', async (o) => {
            const keys = ['mgr', 'mm', 'se', 'au', 'rd', ...(isOPS ? [] : ['ed', 'le', 'rv', 'rx'])]; const {TasksPanel} = require('../../../pages/NotificationsPages.js');
            const mails = async (k, from) => { const title = `${k} k4 ${S.t}`; await app.mail.find({to: `${S.t}se@mail.test`, contains: title, since: from, timeoutMs: 15000}).catch(() => null); const out = {}; for (const p of [...keys, 'pc']) { const r = await app.mail._search({to: `${S.t}${p}@mail.test`}); out[p] = (r.messages || []).filter((x) => new Date(x.Created) >= from && x.Subject.includes('new version')).map((x) => ({id: x.ID, subject: x.Subject, from: x.From, cc: x.Cc, bcc: x.Bcc, to: x.To})); } return out; };
            const tasks = async (k, l) => { const out = {}; for (const p of keys.filter((x) => x !== 'rd')) { await as(p, other.page); await other.page.goto(at(`/dashboard/${p === 'rv' || p === 'rx' ? 'reviewAssignments' : p === 'au' || p === 'rd' ? 'mySubmissions' : 'editorial'}`)); await idle(other.page); const t = new TasksPanel(other.page); try { await t.open(); await other.page.waitForTimeout(500); const s = await screen(other.page); record(`k4-ma-${l}-tasks-${p}`, s); out[p] = (await t.rowTexts()).filter((x) => x.includes(`${k} k4 `)); } catch (e) { out[p] = {error: String(e.message).slice(0, 160), url: rel(other.page.url())}; } } return out; };
            const stored = (k) => String(sql(app, `select u.username, n.type, n.level from notifications n join users u on u.user_id=n.user_id where n.assoc_type=1048585 and n.assoc_id=${S.subs[k].id} order by 2,1`)).split('\n');
            const now = () => new Date(Date.now() - 1000);
            // the creator holds no assignment
            let from = now(); await ta('M', 'ma-M'); o.unassigned = {create: (await create('M', 'ma-M')).db, mails: await mails('M', from), tasks: await tasks('M', 'M'), stored: stored('M')};
            const first = o.unassigned.mails.au[0]; const full = first ? await app.mail.fullMessage(first.id) : null; if (full) { o.message = {from: full.From, replyTo: full.ReplyTo, subject: full.Subject, text: full.Text}; record('k4-ma-message', full); }
            // the Author follows the email's own link, signed in
            const links = full ? [...full.HTML.matchAll(/<a[^>]+href=["']([^"']+)["'][^>]*>(.*?)<\/a>/gs)].map((x) => ({href: x[1].replace(/&amp;/g, '&'), text: flat(x[2])})) : []; o.links = links; const home = links.find((l) => !/unsubscribe/.test(l.href));
            await as('au', other.page); if (home) { await other.page.goto(home.href); await idle(other.page); const s = await screen(other.page); record('k4-ma-link-au', s); await shot(other.page, 'k4-ma-link-au').catch(() => {}); o.authorLink = {url: rel(other.page.url()), heading: flat(s.text.dialog || s.text.main, 500)}; }
            // the creator holds one
            await as(isOPS ? 'mm' : 'ed'); from = now(); await ta('M2', 'ma-M2'); o.assigned = {creator: isOPS ? 'mm' : 'ed', create: (await create('M2', 'ma-M2')).db, mails: await mails('M2', from), tasks: await tasks('M2', 'M2'), stored: stored('M2')};
            // the task notice pressed, by the Author and by the assigned Section Editor; the Section Editor on the email's link
            o.notice = {}; for (const [p, view] of [['au', 'mySubmissions'], ['se', 'editorial']]) { await as(p, other.page); await other.page.goto(at(`/dashboard/${view}`)); await idle(other.page); const t = new TasksPanel(other.page); await t.open(); await other.page.waitForTimeout(500); await t.row(`M k4 ${S.t}`).filter({hasText: 'new version'}).first().getByRole('link').first().click(); await other.page.waitForTimeout(2500); await idle(other.page); await other.page.waitForTimeout(1000); const s = await screen(other.page); record(`k4-ma-notice-${p}`, s); await shot(other.page, `k4-ma-notice-${p}`).catch(() => {}); o.notice[p] = {url: rel(other.page.url()), heading: flat(s.text.dialog || s.text.main, 400)}; }
            if (home) { await other.page.goto('about:blank'); await other.page.goto(home.href); await idle(other.page); await other.page.waitForTimeout(1500); const s = await screen(other.page); record('k4-ma-link-se', s); o.editorLink = {url: rel(other.page.url()), heading: flat(s.text.dialog || s.text.main, 400)}; }
            // Profile › Notifications, then the unsubscribe link, as the Author
            await as('au', other.page); await other.page.goto(at('/user/profile#notificationSettings')); await idle(other.page); await other.page.waitForTimeout(1500); await idle(other.page); const p = await screen(other.page); record('k4-ma-profile', p); await shot(other.page, 'k4-ma-profile').catch(() => {}); o.profile = {url: rel(other.page.url()), rows: (await other.page.locator('form#notificationSettingsForm h4, form#notificationSettingsForm h3, form#notificationSettingsForm .section > label').allInnerTexts()).map((x) => flat(x, 120))};
            const un = links.find((l) => /unsubscribe/.test(l.href)); if (un) { await guest.page.goto(un.href); await idle(guest.page); const s = await screen(guest.page); record('k4-ma-unsub', s); o.unsubPage = flat(s.text.main, 700); const boxes = guest.page.locator('form#unsubscribeNotificationForm input[type="checkbox"]'); o.unsubBoxes = await boxes.evaluateAll((e) => e.map((x) => `${x.name || x.id}=${x.checked}`)); if (await boxes.count() && !(await boxes.first().isChecked())) await boxes.first().check(); await guest.page.locator('form#unsubscribeNotificationForm button.submit, form#unsubscribeNotificationForm button[type="submit"]').first().click(); await idle(guest.page); await guest.page.waitForTimeout(800); const d = await screen(guest.page); record('k4-ma-unsub-done', d); o.unsubDone = flat(d.text.main, 400); }
            await as('mgr'); await ta('M', 'ma-M-p'); o.publish2 = (await publish('ma-M-p')).window; from = now(); await ta('M', 'ma-M-3'); o.afterUnsubscribe = {create: (await create('M', 'ma-M-3')).db, mails: await mails('M', from), tasks: await tasks('M', 'M3'), stored: stored('M')};
        });

        if (on('twice')) await sect('twice', async (o) => {
            await as('mgr'); await ta('W1', 'tw-W1'); await right(CREATE, 'tw-W1-ask'); let m = marks(); await dialogButton('Yes').dblclick(); await wait(3000); o.double = {after: await snap('tw-W1-after', m), items: await items(), db: db('W1')}; o.doubleLog = (await log('tw-W1-log')).slice(0, 4);
            // a second tab left open from before
            await as('mgr', other.page); await other.page.goto(wf('W2')); await idle(other.page); await other.page.waitForTimeout(1500); await ta('W2', 'tw-W2'); o.firstTab = (await create('W2', 'tw-W2')).items;
            const p2 = other.page; await p2.locator('nav a:visible').filter({hasText: /^\s*Title & Abstract\s*$/}).last().click(); await idle(p2); await p2.waitForTimeout(800); const b = p2.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: CREATE, exact: true}); o.secondTabOffers = await b.count();
            if (await b.count()) { await b.click(); await p2.waitForTimeout(800); await p2.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await idle(p2); await p2.waitForTimeout(2500); const s = await screen(p2); record('k4-tw-W2-second', s); await shot(p2, 'k4-tw-W2-second').catch(() => {}); o.secondTab = (await wfInfo(p2)).left; } o.staleDb = db('W2'); await ta('W2', 'tw-W2-end'); o.staleItems = await items(); await publish('tw-W2-pub'); o.staleItemsPublished = await items(); o.staleReader = brief(await read(pubUrl('W2'), 'W2-after'));
        });

        if (on('emails')) await sect('emails', async (o) => {
            await as('mgr'); await page.goto(at('/management/settings/manageEmails')); await wait(1500); const q = page.locator('input[type="search"], .pkpSearch__input').first(); if (await q.count()) { await q.fill('New Version'); await page.waitForTimeout(1200); await idle(page); }
            const s = await screen(page); record('k4-em-list', s); await shot(page, 'k4-em-list').catch(() => {}); o.list = flat(s.text.main, 1500); const row = page.locator('li, .listPanel__item').filter({hasText: 'New Version Created'}).last(); o.row = flat(await row.innerText().catch(() => null), 400);
            const e = row.getByRole('button', {name: /Edit/}).first(); if (await e.count()) { await e.click(); await wait(1500); const d = await screen(page); record('k4-em-edit', d); await shot(page, 'k4-em-edit').catch(() => {}); o.edit = flat(d.text.dialog, 1200); }
        });
    } finally {
        record('k4-facts', {...facts, [`errs:${PARTS.join('+')}`]: errs, [`bad:${PARTS.join('+')}`]: bad, [`asked:${PARTS.join('+')}`]: asked}, {merge: true});
        await other.close(); await guest.close(); await close();
    }
});
