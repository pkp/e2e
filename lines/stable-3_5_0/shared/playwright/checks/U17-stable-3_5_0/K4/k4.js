// U17 on stable-3_5_0, claim check, chunk K4: a press's series — its window, its cover, its path, its readers' pages {OMP}.
// Spec: lines/stable-3_5_0/docs/specs/U17-sections.md, the series window's fields, Rule 10, Settings bullet 15, register
// OMP1, OMP2, OMP3, OMP4, OMP8, OMP10, OMP11, the retired OMP7 and OMP9; notes td5, td6, td17, td19.
// Records only; the reader judges.
//
// Run twice (PROBE_RUN=s1, then s2), under the slot's lock:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U17-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 \
//     bin/app-lock.sh shared omp -- node bin/probe.js omp lines/stable-3_5_0/shared/playwright/checks/U17-stable-3_5_0/K4/k4.js
// On OJS and OPS the script runs `controls` alone (read-only); on OMP it runs everything else.
// PART= a comma list (default all, in this order). `seed` comes first in a run; a later part alone reuses
// outFile('k4-state.json') of its run:
//   seed      the scratch presses (below)
//   window    "Add Series" as it arrives for the manager, the Site Administrator and in French; the ISSN link; the refusals
//             of the ISSN and path boxes, the typed lengths, the help under "Path"; one series saved with every field set,
//             reopened, left once unsaved
//   page      its public page and its books' pages for a visitor, a Reader, an Author, a Series editor and the manager; a
//             series with nothing set, one with a print ISSN alone; every link a visitor has to the page, pressed
//   names     where else the series is named: table, wizard, "Catalog Entry", the Catalog page's and dashboard's filters,
//             the menu item window
//   order     each of the six orders saved on screen, then the page; positions 2, 10 and 1
//   feature   the Catalog page's "Featured" and "New release" boxes, with no filter and with the series as the filter
//   move      the path changed: the new and the old address, the links, a path in other letter case
//   menuitem  a menu item of the type "Series" added and placed on screen, pressed by a visitor
//   cats      a category ticked on the series against one put on the book (OMP4)
//   slash     paths with "/" typed on screen, their addresses and links, a second list page
//   cover     PNG, JPG, SVG, a text file named .png, a GIF, a cut-short JPG; "Delete" with "Cancel" and "OK"
//   stale     "Delete" on a cover, then on a series, gone in another tab; the ways out of the "Confirm" window; in French
//   broken    a damaged PNG over a sound cover, in "Add Series", a cut-short PNG; the broken picture's "Delete"
//   french    a series described in two languages; the page in each; a title ending in "?" with a subtitle
//   optional  a press with no series; every series inactive, then deleted; a book in no series; "Submissions"
//   controls  {OJS OPS} the series address typed; the section window's fields
// Scratch presses (tag u17k4…): A main, B two books per list page, C English and French, D nothing in it.
// The part `menuitem` loads the menu window's helpers from ../../U08-stable-3_5_0/K1/lib.js; no other script is needed. Pictures are made here or come from lines/stable-3_5_0/apps/omp/playwright/fixtures.
// Never in CI.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, outFile, serverLog, drainJobs, rawKeys} = require('../../../probe');
const menu = require('../../U08-stable-3_5_0/K1/lib.js');

const ALL = ['seed', 'window', 'page', 'names', 'order', 'feature', 'move', 'menuitem', 'cats', 'slash', 'cover', 'stale', 'broken', 'french', 'optional', 'controls'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const LINE = path.resolve(__dirname, '../../../../..'); // lines/stable-3_5_0
const FILES = path.join(LINE, 'apps/omp/playwright/fixtures/files');
const PNG400 = path.join(FILES, 'profile-image-400.png');
const NOTPNG = path.join(FILES, 'not-an-image.png');
const ORDERS = ['Title (A-Z)', 'Title (Z-A)', 'Publication date (oldest first)', 'Publication date (newest first)', 'Series position (lowest first)', 'Series position (highest first)'];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (x) => (x || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '');

// a sound 2×3 PNG, and the same with the last byte of its picture data's checksum changed
const SMALL = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAIAAAADCAIAAAA2iEnWAAAAEElEQVR4nGP4z8AARAwoFABE0AX7pM/egAAAAABJRU5ErkJggg==', 'base64');
const DAMAGED = (() => { const b = Buffer.from(SMALL); const at = b.indexOf('IDAT'); b[at + 4 + b.readUInt32BE(at - 4) + 3] ^= 0xff; return b; })();
const GIF = Buffer.from('R0lGODlhAQABAPAAAP8AAAAAACH5BAAAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64');
const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="40" height="60"><rect width="40" height="60" fill="green"/></svg>';

// the series window as data, in screen order
const FORM = () => {
    const f = document.querySelector('form#seriesForm');
    const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const vis = (e) => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length));
    const notices = [...document.querySelectorAll('.app__notifications .pkpNotification')].filter(vis).map((n) => t(n.innerText));
    if (!f || !vis(f)) return {open: false, notices};
    const val = {};
    for (const e of f.querySelectorAll('input, select, textarea')) {
        if (e.type === 'hidden' || e.type === 'file' || !e.name) continue;
        const ed = e.tagName === 'TEXTAREA' && window.tinymce && window.tinymce.get(e.id);
        const v = e.type === 'checkbox' ? e.checked : e.tagName === 'SELECT' ? t(e.options[e.selectedIndex]?.text) : ed ? ed.getContent() : e.value;
        if (e.name.endsWith('[]')) (val[e.name] = val[e.name] || []).push(`${e.checked ? 'x' : '-'} ${t(e.closest('label')?.innerText)}`);
        else val[e.name] = v;
    }
    const save = f.querySelector('button[type=submit], .submitFormButton');
    const cover = f.querySelector('#coverImage');
    return {
        open: true, notices, values: val,
        cover: {text: t(cover?.innerText), accept: f.querySelector('input[type=file]')?.getAttribute('accept'),
            pictures: [...f.querySelectorAll('#coverImagePreview img')].map((i) => ({alt: i.alt, shown: vis(i), width: i.naturalWidth})),
            deleteLink: [...f.querySelectorAll('#coverImagePreview a')].filter(vis).map((a) => t(a.innerText))},
        marks: [...f.querySelectorAll('label.error')].filter(vis).map((l) => { let p = l.previousElementSibling; while (p && !/^(INPUT|TEXTAREA|SELECT)$/.test(p.tagName)) p = p.previousElementSibling; return `${p ? p.name : l.getAttribute('for')}: ${t(l.innerText)}`; }),
        inForm: [...f.querySelectorAll('.pkp_form_error, .notifyFormError, .formErrorList')].filter(vis).map((e) => t(e.innerText)),
        saveDisabled: save ? save.disabled : null,
        spinner: [...f.querySelectorAll('.pkp_spinner')].some((e) => vis(e) && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).opacity !== '0'),
        pathHelp: t(f.querySelector('input[name=path]')?.closest('.section')?.innerText),
    };
};
// a catalog page (a series', the Catalog, a category's) as data
const LISTPAGE = () => {
    const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const q = (s) => document.querySelector(s);
    const txt = (s) => (q(s) ? t(q(s).innerText) : null);
    const href = (a) => (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '');
    const lists = [...document.querySelectorAll('.cmp_monographs_list')].map((l) => ({
        heading: t((l.querySelector('h2') || {}).innerText) || t((l.previousElementSibling || {}).innerText),
        books: [...l.querySelectorAll('.obj_monograph_summary')].map((b) => `${b.classList.contains('is_featured') ? '* ' : ''}${t(b.querySelector('.title')?.innerText)}`)}));
    const about = q('.about_section');
    return {
        url: href({getAttribute: () => location.href}), tab: document.title, h1: txt('h1'), trail: [...document.querySelectorAll('.cmp_breadcrumbs li')].map((li) => t(li.innerText)),
        count: txt('.monograph_count'), h2: [...document.querySelectorAll('.page h2')].map((h) => t(h.innerText)), lists,
        about: about ? t(about.innerText) : null, descriptionHtml: q('.about_section .description')?.innerHTML.trim() ?? null,
        picture: [...document.querySelectorAll('.about_section .cover img')].map((i) => ({src: href({getAttribute: () => i.src}), alt: i.alt, width: i.naturalWidth, height: i.naturalHeight})),
        coverIsLink: q('.about_section a.cover') !== null, online: txt('.onlineISSN'), print: txt('.printISSN'),
        pager: txt('.cmp_pagination'), pagerLinks: [...document.querySelectorAll('.cmp_pagination a')].map(href),
        seriesLinks: [...document.querySelectorAll('a[href*="catalog/series"]')].map((a) => ({text: t(a.innerText), href: href(a), at: a.closest('.block_browse') ? 'Browse block' : a.closest('.pkp_series_nav_menu') ? 'Series: links' : 'elsewhere'})),
        messages: [...document.querySelectorAll('.pkp_notification, .cmp_notification, [role=alert]')].map((e) => t(e.innerText)).filter(Boolean),
        text: t((q('.pkp_structure_main') || document.body).innerText).slice(0, 900),
    };
};
const BOOKPAGE = () => {
    const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
    const it = document.querySelector('.item.series');
    return {h1: t(document.querySelector('h1')?.innerText), series: it ? t(it.innerText) : null,
        heading: it ? t(it.querySelector('h2')?.innerText) : null, link: it ? (it.querySelector('a')?.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '') : null,
        categories: t(document.querySelector('.item.categories')?.innerText) || null, body: t(document.body.innerText)};
};

forEachApp(async (app) => {
    const isOMP = app.name === 'omp';
    const on = (p) => PARTS.includes(p) && (p === 'controls') !== isOMP;
    if (!ALL.some(on)) return;
    const stateFile = outFile('k4-state.json');
    const S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
    const save = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); console.log(`[k4 ${new Date().toISOString().slice(11, 19)} ${k}]`, JSON.stringify(v).slice(0, 1500)); };
    const srv = serverLog(app);

    if (on('seed') && !S.t) {
        const t = tag('u17k4');
        const [A, B, C, D] = ['a', 'b', 'c', 'd'].map((k) => `${t}${k}`);
        const u = (p, k, r, f) => ({username: `${p}${k}`, roles: [r], givenName: `Gi${k}`, familyName: f});
        const nav = {themeOptions: {showCatalogSeriesListing: true}, sidebar: ['browseblockplugin']};
        await app.api.createContext({tag: A, context: {name: `K4 A ${t}`}, ...nav, categories: [{path: 'k4cat', title: 'K4 Cat'}, {path: 'k4other', title: 'K4 Other'}],
            users: [u(A, 'mg', 'manager', 'Manager'), u(A, 'ed', 'editor', 'Editor'), u(A, 'pe', 'productionEditor', 'Production'), u(A, 'se', 'sectionEditor', 'Serieseditor'), u(A, 'fc', 'funding', 'Funding'), u(A, 'au', 'author', 'Author'), u(A, 'rd', 'reader', 'Reader')]});
        await app.api.createContext({tag: B, context: {name: `K4 B ${t}`}, ...nav, itemsPerPage: 2, users: [u(B, 'mg', 'manager', 'Manager'), u(B, 'au', 'author', 'Author')]});
        const two = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
        await app.api.createContext({tag: C, context: {name: {en: `K4 C ${t}`, fr_CA: `K4 C fr ${t}`}, ...two}, users: [u(C, 'mg', 'manager', 'Manager'), u(C, 'au', 'author', 'Author')]});
        await app.api.createContext({tag: D, context: {name: `K4 D ${t}`}, users: [u(D, 'mg', 'manager', 'Manager'), u(D, 'au', 'author', 'Author')]});
        Object.assign(S, {t, A, B, C, D, subs: {}}); save(); record('seed', S);
        console.log('[k4] seeded', t);
    }
    if (isOMP && !S.t) { console.log('[k4] no state; run PART=seed first'); return; }
    if (PARTS.length === 1 && on('seed')) return;

    // ------------------------------------------------------------------ helpers
    const {page, close} = await launch(app);
    page.setDefaultTimeout(T);
    const dialogs = [];
    const watch = (p, name) => p.on('dialog', async (d) => { dialogs.push({tab: name, type: d.type(), message: flat(d.message(), 300)}); await d.accept().catch(() => {}); });
    watch(page, 'first');
    const at = (ctx, p, l = 'en') => app.url(`/index.php/${ctx}/${l}${p}`);
    const go = async (url, p = page) => { const r = await p.goto(url, {waitUntil: 'domcontentloaded'}).catch((e) => ({status: () => flat(e.message, 200)})); await idle(p).catch(() => {}); return r ? r.status() : null; };
    const as = async (ctx, k) => { await signIn(page, k === 'admin' ? 'admin' : `${ctx}${k}`, {contextPath: ctx}); await idle(page).catch(() => {}); };
    const visitor = () => signOut(page).catch(() => {});
    const snap = async (name, extra = {}, png = false, p = page) => { const s = await screen(p).catch((e) => ({url: p.url(), error: flat(e.message)})); record(name, {...s, ...extra}); if (png) await shot(p, name).catch(() => {}); return s; };
    const step = async (k, fn) => {
        try { const v = await fn(); fact(k, v === undefined ? 'done' : v); return v; } catch (e) {
            fact(k, {FAILED: flat(e.stack || e.message, 700)}); await snap(`zz-${k.replace(/[^a-z0-9]+/gi, '-').slice(0, 50)}`, {}, true); return null;
        }
    };
    const part = async (name, fn) => { if (!on(name)) return; console.log(`[k4 ${app.name}] === ${name}`); await step(`${name}.whole`, fn); await visitor(); };
    const file = (name, data) => { const f = outFile(name); fs.writeFileSync(f, data); return f; };
    const jpg = async () => {
        const b64 = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 400; c.height = 300; const g = c.getContext('2d'); for (let i = 0; i < 40; i++) { g.fillStyle = `hsl(${i * 9},80%,50%)`; g.fillRect(i * 10, 0, 10, 300); } return c.toDataURL('image/jpeg', 0.9).split(',')[1]; });
        return Buffer.from(b64, 'base64');
    };

    const grid = (p = page) => p.locator('#seriesGridContainer').first();
    const form = (p = page) => p.locator('form#seriesForm').first();
    const readForm = (p = page) => p.evaluate(FORM);
    const box = (name, p = page) => form(p).locator(`[name="${name}"]`).first();
    const openTab = async (ctx, l = 'en', p = page) => {
        await go('about:blank', p); await go(at(ctx, '/management/settings/context', l), p);
        await p.locator('#sections-button').first().click(); await idle(p);
        await grid(p).locator('tr.gridRow, tbody.empty').first().waitFor({state: 'attached'}); await sleep(400);
    };
    const rows = (p = page) => grid(p).evaluate((g) => [...g.querySelectorAll('tbody:not(.empty) tr.gridRow')].map((tr) => [...tr.querySelectorAll('td')].map((td) => { const b = td.querySelector('input[type=checkbox]'); return b ? `box:${b.checked}` : (td.querySelector('[id$="-title"]') || td).innerText.replace(/\s+/g, ' ').trim(); })));
    const ready = async (p = page) => {
        await box('path', p).waitFor(); await idle(p);
        await p.waitForFunction(() => [...document.querySelectorAll('form#seriesForm textarea')].every((e) => window.tinymce && window.tinymce.get(e.id) && window.tinymce.get(e.id).initialized)).catch(() => {});
        await sleep(500);
    };
    const openAdd = async (p = page) => { await grid(p).locator('a[id*="addSeries"]').first().click(); await ready(p); };
    const rowLink = async (title, op, p = page) => {
        const row = grid(p).locator('tr.gridRow').filter({hasText: title}).first();
        const tog = row.locator('a.show_extras'); if (await tog.count()) { await tog.first().click(); await sleep(400); }
        return p.locator(`tr#${await row.getAttribute('id')} + tr`).locator(`a[id*="${op}"]`).first();
    };
    const openEdit = async (title, p = page) => { await (await rowLink(title, 'editSeries', p)).click(); await ready(p); };
    const heading = (p = page) => p.locator('[role="dialog"]').filter({has: p.locator('form#seriesForm')}).getByRole('heading').first().innerText().then((x) => flat(x)).catch(() => null);
    const cancel = async (p = page) => { if (!(await form(p).isVisible().catch(() => false))) return 'was closed'; await form(p).locator('a.cancelButton, a.cancelFormButton, a:text-is("Cancel"), a:text-is("Annuler")').first().click(); await sleep(900); return (await form(p).isVisible().catch(() => false)) ? 'still open' : 'closed'; };
    const upload = async (f, p = page) => {
        const w = p.waitForResponse((r) => /upload-?image/i.test(r.url()), {timeout: 6000}).catch(() => null);
        await form(p).locator('input[type=file]').first().setInputFiles(f);
        const r = await w; await sleep(1200); await idle(p); const s = await readForm(p);
        return {answer: r ? r.status() : 'nothing sent', cover: s.cover};
    };
    // "Save" pressed alone, then what follows
    const pressSave = async (label, p = page, png = false) => {
        await screen(p).catch(() => {}); // empties the kit's notice list
        const n = dialogs.length; const from = srv.mark(); let posted = false;
        const seen = (r) => { if (r.method() === 'POST' && /update-series/.test(r.url())) posted = true; };
        p.on('request', seen);
        const w = p.waitForResponse((r) => r.request().method() === 'POST' && /update-series/.test(r.url()), {timeout: 8000}).catch(() => null);
        await form(p).locator('button[type=submit], .submitFormButton').first().click();
        const r = await w; const body = r ? await r.text().catch(() => null) : null;
        await sleep(2200); await idle(p).catch(() => {}); p.off('request', seen);
        const st = await readForm(p); const s = await snap(label, {state: st}, png, p);
        return {posted, status: r ? r.status() : null, body: flat(body, 220), open: st.open, marks: st.marks, inForm: st.inForm, notices: s.notices, dialogs: dialogs.slice(n), saveDisabled: st.saveDisabled, spinner: st.spinner, server: srv.since(from, {only: `/${rel(p.url()).split('/')[2]}/`}).map((l) => flat(l, 220)).slice(0, 6)};
    };
    const typeRich = async (name, text, {bold = false} = {}) => {
        const id = await box(name).getAttribute('id');
        if (!(await page.locator(`#${id}_ifr`).isVisible())) return 'not in view';
        await page.frameLocator(`#${id}_ifr`).locator('body').click(); await page.keyboard.press('Control+End'); await page.keyboard.type(text);
        if (bold) { await page.keyboard.press('Control+A'); await page.keyboard.press('Control+B'); }
        await sleep(300); return page.evaluate((i) => window.tinymce.get(i).getContent(), id);
    };
    const addSeries = async (ctx, values, {cover, l = 'en'} = {}) => {
        await openTab(ctx, l); await openAdd();
        for (const [k, v] of Object.entries(values)) await box(k).fill(v);
        const o = {}; if (cover) o.upload = await upload(cover);
        o.save = await pressSave(`add-${(values.path || 'none').replace(/[^a-z0-9]+/gi, '_')}`); if (o.save.open) await cancel();
        return o;
    };
    const readSeries = async (label, ctx, p, {png = false, l = 'en'} = {}) => { const n = dialogs.length; const status = await go(at(ctx, `/catalog/series/${p}`, l)); await sleep(400); const f = await page.evaluate(LISTPAGE); await snap(label, {facts: f}, png); return {typed: p, status, dialogs: dialogs.slice(n), ...f}; };
    const brief = (o) => o && {typed: o.typed, status: o.status, url: o.url, h1: o.h1, tab: o.tab, count: o.count, lists: o.lists, pager: o.pager, messages: o.messages, dialogs: o.dialogs};
    const readBook = async (label, ctx, id, png = false) => { await go(at(ctx, `/catalog/book/${id}`)); await sleep(300); const f = await page.evaluate(BOOKPAGE); await snap(label, {facts: {...f, body: undefined}}, png); return f; };
    const book = async (ctx, key, title, spec = {}) => {
        if (S.subs[key]) return S.subs[key];
        const r = await app.api.createSubmission({tag: `${S.t}${key}`.toLowerCase(), context: ctx, submitter: `${ctx}au`, title, published: true, files: [{file: 'article.pdf'}], ...spec});
        S.subs[key] = r.submissionId; save(); return r.submissionId;
    };
    const {A, B, C, D} = S;

    // ================================================================== the window
    await part('window', async () => {
        const o = {};
        await as(A, 'mg'); await openTab(A);
        o.tableEmpty = {rows: await rows(), text: flat(await grid().innerText())};
        await openAdd(); o.addHeading = await heading(); o.add = await readForm();
        o.addText = (await form().innerText()).split('\n').map((x) => flat(x)).filter(Boolean); await snap('w-add', {form: o.add}, true);
        o.orderChoices = (await box('sortOption').locator('option').allInnerTexts()).map((x) => flat(x));
        const link = form().getByRole('link', {name: 'ISSN International Centre'}); o.issnLink = {count: await link.count(), href: await link.first().getAttribute('href'), target: await link.first().getAttribute('target')};
        await loc(page, 'series window: "Order of monographs"', box('sortOption')); await loc(page, 'series window: cover file input', form().locator('input[type=file]').first());
        const pop = page.context().waitForEvent('page', {timeout: 8000}).catch(() => null); await link.first().click(); const w0 = await pop; o.issnLink.opens = w0 ? await w0.waitForLoadState('domcontentloaded', {timeout: 8000}).catch(() => {}).then(() => w0.url()) : null; if (w0) await w0.close(); o.issnLink.windowStays = (await readForm()).open;
        o.typed = {};
        for (const [k, n] of [['onlineIssn', 17], ['printIssn', 17], ['path', 33], ['subtitle[en]', 256]]) { await box(k).pressSequentially('1'.repeat(n)); o.typed[k] = `${n} typed, ${(await box(k).inputValue()).length} kept`; await box(k).fill(''); }
        // the refusals: each on a window otherwise good
        const base = {'title[en]': 'Refusal', path: 'refusal', onlineIssn: '', printIssn: ''};
        const cases = {'online ISSN 1234': {onlineIssn: '1234'}, 'print ISSN 1234': {printIssn: '1234'}, 'online ISSN wrong check digit': {onlineIssn: '0378-5956'}, 'online ISSN without hyphen': {onlineIssn: '03785955'}, 'same ISSN in both': {onlineIssn: '0378-5955', printIssn: '0378-5955'}, 'path new series': {path: 'new series'}, 'path é': {path: 'é'}, 'path empty': {path: ''}, 'path a?b': {path: 'a?b'}, 'path 32 characters': {path: 'p'.repeat(32)}};
        o.refusals = {};
        for (const [name, over] of Object.entries(cases)) {
            if (!(await form().isVisible().catch(() => false))) { await openTab(A); await openAdd(); }
            for (const [k, v] of Object.entries({...base, ...over})) await box(k).fill(v);
            const r = await pressSave(`w-case-${name.replace(/[^a-z0-9]+/gi, '_')}`); o.refusals[name] = r; await sleep(4500);
        }
        if (await form().isVisible().catch(() => false)) await cancel();
        o.rowsAfterRefusals = await rows();
        // one series with every field
        await openTab(A); await openAdd();
        o.helpBeforeTyping = (await readForm()).pathHelp;
        for (const [k, v] of Object.entries({'prefix[en]': 'The', 'title[en]': 'K4 Series', 'subtitle[en]': 'K4 Subtitle', onlineIssn: '0378-5955', printIssn: '2049-3630'})) await box(k).fill(v);
        await box('path').pressSequentially('k4-series.v2'); await box('path').blur(); await sleep(300); o.helpWhileTyping = (await readForm()).pathHelp;
        o.description = await typeRich('description[en]', 'K4 bold words', {bold: true});
        o.upload = await upload(PNG400); await snap('w-filled', {form: await readForm()}, true);
        o.save = await pressSave('w-saved', page, true); o.rowsNow = await rows();
        await openTab(A); o.rowsReloaded = await rows(); await openEdit('K4 Series'); o.editHeading = await heading(); o.reopened = await readForm(); await snap('w-reopened', {form: o.reopened}, true);
        o.editText = (await form().innerText()).split('\n').map((x) => flat(x)).filter(Boolean);
        // left once with a change unsaved
        const n = dialogs.length; await box('subtitle[en]').fill('Unsaved'); await box('subtitle[en]').blur();
        await page.locator('[role="dialog"]').filter({has: page.locator('form#seriesForm')}).getByRole('button', {name: /Close/}).first().click(); await sleep(1200);
        o.left = {asked: dialogs.slice(n), open: (await readForm()).open};
        await openTab(A); await openEdit('K4 Series'); o.afterLeaving = (await readForm()).values['subtitle[en]']; await cancel();
        // the path of another series, a path with every allowed kind of character, the limit of the subtitle
        o.taken = (await addSeries(A, {'title[en]': 'Taken', path: 'k4-series.v2'})).save; await sleep(4500);
        o.allowed = (await addSeries(A, {'title[en]': 'Allowed', path: 'a_b/c.D-1', 'subtitle[en]': 's'.repeat(255)})).save;
        await openTab(A); await openEdit('Allowed'); const al = await readForm(); o.allowedReopened = {path: al.values.path, subtitle: al.values['subtitle[en]'].length, help: al.pathHelp, order: al.values.sortOption}; await cancel();
        // the Site Administrator's view, and the screens in French
        await as(A, 'admin'); await openTab(A); await openEdit('K4 Series'); const ad = await readForm(); o.admin = {values: ad.values, cover: ad.cover, help: ad.pathHelp}; await snap('w-admin'); await cancel();
        await as(C, 'mg'); await openTab(C, 'fr_CA'); await openAdd(); o.french = {heading: await heading(), text: (await form().innerText()).split('\n').map((x) => flat(x)).filter(Boolean), names: Object.keys((await readForm()).values), rawKeys: await rawKeys(page).catch((e) => flat(e.message))}; await snap('w-french', {}, true); await cancel();
        return o;
    });

    // ================================================================== the public page
    if (['page', 'names', 'order', 'feature', 'move', 'cats'].some(on)) await step('books', async () => {
        if (!S.extra) { // two more series on screen
            await as(A, 'mg');
            const plain = await addSeries(A, {'title[en]': 'K4 Plain', path: 'k4plain'}); const print = await addSeries(A, {'title[en]': 'K4 Print', path: 'k4print', printIssn: '1050-124X'}); const pos = await addSeries(A, {'title[en]': 'K4 Positions', path: 'k4pos'});
            S.extra = true; save(); fact('extraSeries', [plain, print, pos].map((x) => x.save));
        }
        for (const [n, d, p] of [['Alpha', '2025-01-10', '2'], ['Mike', '2023-01-10', '3'], ['Zulu', '2024-01-10', '1']]) await book(A, `b${n}`, `${n} K4 Book`, {series: 'k4-series.v2', seriesPosition: p, datePublished: d});
        await book(A, 'bQueued', 'Queued K4 Book', {series: 'k4-series.v2', published: false});
        await book(A, 'bPrint', 'Print K4 Book', {series: 'k4print', datePublished: '2022-02-02'});
        for (const [n, p] of [['Two', '2'], ['Ten', '10'], ['One', '1']]) await book(A, `p${n}`, `${n} Position Book`, {series: 'k4pos', seriesPosition: p, datePublished: '2021-03-03'});
        await book(A, 'dWiz', 'K4 Wizard Draft', {published: false, submitted: false});
        return S.subs;
    });
    const K4PATH = () => S.moved || 'k4-series.v2';
    await part('page', async () => {
        const o = {};
        await visitor();
        o.visitor = await readSeries('p-visitor', A, K4PATH(), {png: true});
        o.subtitleOnPage = /K4 Subtitle/.test(JSON.stringify(o.visitor)) || /K4 Subtitle/.test(await page.content());
        o.plain = await readSeries('p-plain', A, 'k4plain', {png: true}); o.print = await readSeries('p-print', A, 'k4print');
        for (const k of ['bAlpha', 'bMike', 'bZulu', 'bPrint']) { const b = await readBook(`p-book-${k}`, A, S.subs[k], k === 'bAlpha'); o[k] = {...b, body: undefined, descriptionOnPage: /K4 bold words/.test(b.body)}; }
        // every link to the page, pressed
        await go(at(A, `/catalog/book/${S.subs.bAlpha}`)); await page.locator('.item.series a').first().click(); await page.waitForLoadState('domcontentloaded'); await idle(page); o.fromBook = {url: rel(page.url()), h1: flat(await page.locator('h1').first().innerText())};
        await go(at(A, '/catalog')); o.catalog = await page.evaluate(LISTPAGE); await snap('p-catalog', {facts: o.catalog}, true);
        await page.locator('.pkp_series_nav_menu a').filter({hasText: 'K4 Series'}).first().click(); await page.waitForLoadState('domcontentloaded'); await idle(page); o.fromSeriesLinks = {url: rel(page.url()), h1: flat(await page.locator('h1').first().innerText())};
        await go(at(A, '/catalog')); await page.locator('.block_browse a').filter({hasText: 'K4 Series'}).first().click(); await page.waitForLoadState('domcontentloaded'); await idle(page); o.fromBrowse = {url: rel(page.url()), h1: flat(await page.locator('h1').first().innerText())};
        for (const k of ['rd', 'au', 'se', 'mg']) { await as(A, k); const r = await readSeries(`p-${k}`, A, K4PATH()); o[k] = {h1: r.h1, count: r.count, about: r.about, lists: r.lists, picture: r.picture, extraLinks: (await page.locator('.pkp_structure_main a').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean)}; }
        await visitor(); o.french = brief(await readSeries('p-visitor-fr-typed', A, K4PATH(), {l: 'fr_CA'}));
        return o;
    });

    // ================================================================== where else a series is named
    await part('names', async () => {
        const o = {};
        await as(A, 'mg'); await openTab(A); o.table = await rows();
        await step('names.catalogEntry', async () => {
            await go(at(A, `/dashboard/editorial?workflowSubmissionId=${S.subs.bAlpha}`)); await sleep(1500);
            const nav = page.getByRole('dialog').first(); await nav.getByText('Catalog Entry', {exact: true}).first().click(); await idle(page); const sel = page.locator('select[name="seriesId"]').first(); await sel.waitFor();
            const v = {options: (await sel.locator('option').allInnerTexts()).map((x) => flat(x)), shown: await sel.evaluate((s) => s.options[s.selectedIndex]?.text.trim())}; await snap('n-catalog-entry', {}, true); return v;
        });
        await step('names.catalogFilters', async () => { await go(at(A, '/manageCatalog')); await sleep(800); await page.getByRole('button', {name: 'Filters', exact: true}).first().click(); await sleep(600); const v = (await page.locator('button.pkpFilter__label').allInnerTexts()).map((x) => flat(x)); await snap('n-catalog-filters', {}, true); return v; });
        await step('names.dashboardFilters', async () => { await go(at(A, '/dashboard/editorial')); await sleep(800); await page.getByRole('button', {name: 'Filters', exact: true}).first().click(); await sleep(1200); await idle(page); const s = await snap('n-dashboard-filters', {}, true); return flat(s.text.dialog, 900); });
        await step('names.menuItem', async () => {
            await go(at(A, '/management/settings/website')); await page.locator('#setup-button').click(); await idle(page); await page.locator('#navigationMenus-button').click(); await idle(page); await sleep(500);
            await page.getByRole('link', {name: 'Add item', exact: true}).first().click(); const f = page.locator('form#navigationMenuItemsForm'); await f.waitFor(); await idle(page);
            const v = (await f.locator('select').evaluateAll((els) => els.map((e) => ({name: e.name, options: [...e.options].map((x) => x.text.trim())})))).filter((x) => /K4/.test(x.options.join())); await snap('n-menu-item', {}, true); return v;
        });
        await as(A, 'au');
        await step('names.wizard', async () => {
            await go(at(A, `/submission?id=${S.subs.dWiz}`)); await sleep(900);
            const v = {heading: flat(await page.locator('h1').first().innerText()), choices: await page.locator('input[type=radio][name="seriesId"]').evaluateAll((els) => els.map((e) => `${e.checked ? 'x' : '-'} ${(e.closest('label') || e.parentElement).innerText.replace(/\s+/g, ' ').trim()}`))}; await snap('n-wizard', {}, true); return v;
        });
        return o;
    });

    // ================================================================== the six orders
    await part('order', async () => {
        const o = {};
        const run = async (title, p, label) => {
            await as(A, 'mg'); await openTab(A); await openEdit(title); await box('sortOption').selectOption({label}); const s = await pressSave(`o-${p}-${ORDERS.indexOf(label)}-save`); if (s.open) await cancel();
            await openTab(A); await openEdit(title); const kept = (await readForm()).values.sortOption; await cancel(); await visitor();
            const r = await readSeries(`o-${p}-${ORDERS.indexOf(label)}`, A, p); return {saved: s.notices, kept, books: r.lists.map((l) => l.books).flat()};
        };
        for (const l of ORDERS) o[l] = await run('K4 Series', K4PATH(), l);
        for (const l of ORDERS.slice(4)) o[`positions 2, 10, 1: ${l}`] = await run('K4 Positions', 'k4pos', l);
        await run('K4 Series', K4PATH(), ORDERS[0]); return o;
    });

    // ================================================================== featured and new release, press-wide and in the series
    await part('feature', async () => {
        const o = {};
        const row = (title) => page.locator('.listPanel__item--catalog').filter({hasText: title}).first();
        const press = async (series, title, which) => {
            await as(A, 'mg'); await go(at(A, '/manageCatalog')); await page.locator('.listPanel__item--catalog').first().waitFor(); await idle(page);
            if (series) { const b = page.locator('button.pkpFilter__label').filter({hasText: series}).first(); if (!(await b.isVisible().catch(() => false))) await page.getByRole('button', {name: 'Filters', exact: true}).first().click(); await b.click(); await sleep(1200); await idle(page); }
            const w = page.waitForResponse((r) => /saveDisplayFlags/.test(r.url())).catch(() => null);
            const sel = which === 'featured' ? 'button.listPanel__item--catalog__select--first' : 'button.listPanel__item--catalog__select:not(.listPanel__item--catalog__select--first)';
            await row(title).locator(sel).click(); const r = await w; await idle(page); await sleep(400);
            const v = {status: r ? r.status() : null, row: flat(await row(title).innerText(), 260), columns: flat(await page.locator('.listPanel--catalog').first().innerText(), 200)}; await snap(`f-${series ? 'series' : 'press'}-${which}`, {}, true); return v;
        };
        const read = async (label) => { await visitor(); return brief(await readSeries(`f-page-${label}`, A, K4PATH(), {png: true})); };
        o.before = await read('before');
        o.pressFeatured = await press(null, 'Zulu K4 Book', 'featured'); o.pressNew = await press(null, 'Zulu K4 Book', 'newRelease'); o.afterPressWide = await read('press-wide');
        o.seriesFeatured = await press('K4 Series', 'Mike K4 Book', 'featured'); o.afterFeatured = await read('featured');
        o.seriesNew = await press('K4 Series', 'Alpha K4 Book', 'newRelease'); o.afterNew = await read('new');
        return o;
    });

    // ================================================================== the path changed
    await part('move', async () => {
        const o = {}; const old = K4PATH(); const next = S.moved ? `${S.moved}x` : 'k4moved';
        await as(A, 'mg'); await openTab(A); await openEdit('K4 Series'); o.helpBefore = (await readForm()).pathHelp; await box('path').fill(next); await box('path').blur(); await sleep(300); o.helpTyped = (await readForm()).pathHelp;
        o.save = await pressSave('m-save'); if (o.save.open) await cancel(); S.moved = next; save();
        await openTab(A); await openEdit('K4 Series'); const f = await readForm(); o.reopened = {path: f.values.path, help: f.pathHelp, order: f.values.sortOption}; await snap('m-reopened', {}, true); await cancel();
        await visitor(); o.oldAddress = brief(await readSeries('m-old', A, old, {png: true})); o.newAddress = brief(await readSeries('m-new', A, next));
        o.bookLink = (await readBook('m-book', A, S.subs.bAlpha)).link; await go(at(A, '/catalog')); o.links = (await page.evaluate(LISTPAGE)).seriesLinks;
        await as(A, 'mg'); o.otherCase = (await addSeries(A, {'title[en]': 'K4 Upper', path: next.toUpperCase()})).save; await visitor(); o.upperAddress = brief(await readSeries('m-upper', A, next.toUpperCase()));
        return o;
    });

    // ================================================================== a menu item of the type "Series"
    await part('menuitem', async () => {
        const o = {};
        await as(A, 'mg'); await menu.openNav(page, app, A); await page.getByRole('link', {name: 'Add item', exact: true}).click(); const f = menu.itemForm(page);
        await f.locator('select[name="menuItemType"]').waitFor(); await idle(page); await sleep(600);
        await f.locator('input[name="title[en]"]').fill('Series Menu Entry'); await f.locator('select[name="menuItemType"]').selectOption({label: 'Series'}); await f.locator('select[name="relatedSeriesId"]').selectOption({label: 'The K4 Series'}); await snap('i-item', {}, true);
        await f.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(page); o.itemOpen = await f.isVisible().catch(() => false);
        await menu.openMenu(page, 'Primary Navigation Menu'); await menu.drag(page, 'Series Menu Entry', 'Unassigned', {panel: 'Assigned'}); o.panels = menu.brief(await menu.panels(page)); await menu.save(page);
        const press = async (label) => {
            await visitor(); await go(at(A, '/about/contact')); await sleep(500); const parent = page.locator('.pkp_navigation_primary > li').filter({hasText: 'Series Menu Entry'}).first(); if (!(await parent.count())) return 'no entry';
            await parent.hover(); await sleep(500); const a = page.locator('.pkp_navigation_primary a').filter({hasText: 'Series Menu Entry'}).last(); const href = rel(await a.getAttribute('href')); await a.click(); await page.waitForLoadState('domcontentloaded'); await idle(page); await snap(`i-${label}`, {}, true); return {href, lands: rel(page.url()), h1: flat(await page.locator('h1').first().innerText())};
        };
        o.visitor = await press('visitor');
        return o;
    });

    // ================================================================== OMP4
    await part('cats', async () => {
        const o = {};
        const read = async (label) => {
            const r = {jobs: await drainJobs(app).then((d) => d.counts).catch((e) => flat(e.message, 200))};
            await visitor();
            for (const p of ['k4cat', 'k4other']) { await go(at(A, `/catalog/category/${p}`)); const f = await page.evaluate(LISTPAGE); r[p] = {h1: f.h1, count: f.count, lists: f.lists}; await snap(`c-${label}-${p}`, {}, p === 'k4cat'); }
            await go(at(A, '/catalog')); r.catalog = (await page.evaluate(LISTPAGE)).text; await snap(`c-${label}-catalog`);
            const s = await readSeries(`c-${label}-series`, A, K4PATH()); r.seriesNamesCategory = /K4 Cat/.test(s.text);
            const b = await readBook(`c-${label}-book`, A, S.subs.bAlpha); r.book = {categories: b.categories, series: b.series};
            await as(A, 'mg'); await go(at(A, `/dashboard/editorial?workflowSubmissionId=${S.subs.bAlpha}`)); await sleep(1500);
            await page.getByRole('dialog').first().getByText('Catalog Entry', {exact: true}).first().click(); await idle(page); await page.locator('select[name="seriesId"]').first().waitFor(); await sleep(700);
            const s2 = await snap(`c-${label}-entry`, {}, true); r.entry = flat((s2.text.dialog || '').split('Categories').slice(1).join('Categories'), 300); return r;
        };
        o.before = await read('before');
        await as(A, 'mg'); await openTab(A); await openEdit('K4 Series'); await form().getByRole('checkbox', {name: 'K4 Cat', exact: true}).check(); o.save = await pressSave('c-save'); if (o.save.open) await cancel();
        o.cellNow = await rows(); await openTab(A); o.cellReloaded = await rows(); await openEdit('K4 Series'); o.ticks = (await readForm()).values['categories[]']; await cancel();
        o.after = await read('ticked');
        await book(A, 'bCat', 'Category Control Book', {categories: ['k4cat'], series: 'k4print', datePublished: '2020-01-01'}); o.control = await read('control'); o.controlBook = {...(await readBook('c-control-own-book', A, S.subs.bCat)), body: undefined};
        return o;
    });

    // ================================================================== a path with "/"
    await part('slash', async () => {
        const o = {adds: {}};
        await as(B, 'mg');
        for (const [title, p] of [['Base', 'history'], ['Maps', 'history/maps'], ['Lone', 'lone/x'], ['Paged', 'history/2'], ['Lead', '/lead'], ['Trail', 'trail/']]) if (!S[`sl${title}`]) { o.adds[p] = (await addSeries(B, {'title[en]': `${title} Series`, path: p})).save; S[`sl${title}`] = true; save(); }
        await openTab(B); await openEdit('Maps Series'); const f = await readForm(); o.reopened = {path: f.values.path, help: f.pathHelp}; await cancel();
        for (const [k, t, s, x] of [['h1', 'Aaa History', 'history'], ['h2', 'Bbb History', 'history'], ['h3', 'Ccc History', 'history', {newRelease: [{in: 'series', path: 'history'}]}], ['m1', 'Maps Book', 'history/maps'], ['l1', 'Lone Book', 'lone/x'], ['g1', 'Paged Book', 'history/2'], ['e1', 'Lead Book', '/lead'], ['t1', 'Trail Book', 'trail/']]) await book(B, k, t, {series: s, datePublished: '2024-05-05', ...(x || {})});
        await visitor(); o.typed = {};
        for (const p of ['history', 'history/2', 'history/3', 'history/maps', 'history%2Fmaps', 'lone/x', 'lone', '/lead', 'trail/', 'trail']) o.typed[p] = brief(await readSeries(`s-${p.replace(/[^a-z0-9]+/gi, '_')}`, B, p, {png: p === 'history/maps'}));
        o.links = {};
        for (const [k, s] of [['h1', 'Base'], ['m1', 'Maps'], ['l1', 'Lone'], ['g1', 'Paged'], ['e1', 'Lead'], ['t1', 'Trail']]) {
            const b = await readBook(`s-book-${k}`, B, S.subs[k]); const a = page.locator('.item.series a').first(); await a.click(); await page.waitForLoadState('domcontentloaded'); await idle(page); const l = await page.evaluate(LISTPAGE); await snap(`s-from-book-${k}`, {facts: l}, k === 'm1');
            o.links[s] = {link: b.link, landsOn: l.url, h1: l.h1, count: l.count, books: l.lists, messages: l.messages};
        }
        await go(at(B, '/catalog')); const c = await page.evaluate(LISTPAGE); o.catalogLinks = c.seriesLinks; await snap('s-catalog', {facts: c}, true);
        for (const where of ['.pkp_series_nav_menu', '.block_browse']) { await go(at(B, '/catalog')); await page.locator(`${where} a`).filter({hasText: 'Maps Series'}).first().click(); await page.waitForLoadState('domcontentloaded'); await idle(page); const l = await page.evaluate(LISTPAGE); o[`Maps from ${where}`] = {url: l.url, h1: l.h1}; }
        return o;
    });

    // ================================================================== covers
    const confirmWin = (p = page) => p.locator('[role="dialog"]').filter({hasText: 'Are you sure you wish to delete this item?'}).last();
    const pressDelete = async (p = page) => { await form(p).locator('#coverImagePreview a').first().click(); await sleep(1000); const w = p.locator('[role="dialog"]:visible').last(); return {text: flat(await w.innerText().catch(() => null), 300), heading: flat(await w.getByRole('heading').first().innerText().catch(() => null)), buttons: (await w.getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x))}; };
    const pressOk = async (label, p = page) => {
        const n = dialogs.length; const from = srv.mark(); const w = p.waitForResponse((r) => /delete-image/.test(r.url()), {timeout: 8000}).catch(() => null);
        const win = p.locator('[role="dialog"]:visible').last(); await win.getByRole('button').first().click(); const r = await w; const body = r ? flat(await r.text().catch(() => null), 400) : null;
        await sleep(1800); await idle(p).catch(() => {});
        const conf = await p.locator('[role="dialog"]').evaluateAll((els) => els.filter((e) => !e.querySelector('form#seriesForm') && e.offsetHeight).map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 160), buttons: [...e.querySelectorAll('button')].map((b) => `${b.innerText.trim()}${b.disabled ? ' (greyed out)' : ''}`)})));
        const st = await readForm(p); const s = await snap(label, {state: st, confirm: conf}, true, p);
        return {status: r ? r.status() : null, body, browserMessages: dialogs.slice(n), confirmStillOpen: conf, window: {open: st.open, cover: st.cover}, notices: s.notices, server: srv.since(from).map((l) => flat(l, 200)).slice(0, 4)};
    };
    const publicCover = async (label, ctx, p) => { const pg = await page.context().browser().newContext().then((c) => c.newPage()); await pg.goto(at(ctx, `/catalog/series/${p}`)); await sleep(700); const f = await pg.evaluate(LISTPAGE); await shot(pg, label).catch(() => {}); record(label, {facts: f}); await pg.context().close(); return f.picture; };
    const coverSave = async (title, f, label, sub) => { await openTab(C); await openEdit(title); if (sub) await box('subtitle[en]').fill(sub); const up = await upload(f); const s = await pressSave(label, page, true); const closed = s.open ? await cancel() : 'closed by the save'; await openTab(C); await openEdit(title); const r = await readForm(); await snap(`${label}-reopened`, {state: r}, true); await cancel(); return {upload: up, save: s, cancel: closed, reloaded: {subtitle: r.values['subtitle[en]'], cover: r.cover}}; };

    await part('cover', async () => {
        const o = {};
        await as(C, 'mg'); const J = await jpg();
        o.add = await addSeries(C, {'title[en]': 'Cover One', path: 'cover1'}, {cover: PNG400}); o.publicPng = await publicCover('v-public-png', C, 'cover1');
        await openTab(C); await openEdit('Cover One'); o.window = (await readForm()).cover; o.ask = await pressDelete(); await snap('v-confirm', {}, true);
        await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(900); o.afterCancel = {confirm: await confirmWin().isVisible().catch(() => false), window: (await readForm()).cover};
        await pressDelete(); o.ok = await pressOk('v-delete-ok'); o.publicAfterOk = await publicCover('v-public-after-ok', C, 'cover1'); await cancel();
        await openTab(C); await openEdit('Cover One'); o.afterReload = (await readForm()).cover; await cancel();
        o.jpg = await coverSave('Cover One', file('k4-cover.jpg', J), 'v-jpg'); o.publicJpg = await publicCover('v-public-jpg', C, 'cover1');
        o.svgOverCover = await coverSave('Cover One', file('k4-cover.svg', SVG), 'v-svg', 'With an SVG'); o.publicAfterSvg = await publicCover('v-public-svg', C, 'cover1');
        o.textNamedPng = await coverSave('Cover One', NOTPNG, 'v-text-png', 'With a text file');
        o.gif = await coverSave('Cover One', file('k4-cover.gif', GIF), 'v-gif', 'With a GIF');
        o.cutJpg = await coverSave('Cover One', file('k4-cut.jpg', J.subarray(0, Math.floor(J.length / 2))), 'v-cut-jpg'); o.publicCutJpg = await publicCover('v-public-cut-jpg', C, 'cover1');
        // left with a picture chosen and not saved
        await openTab(C); await openEdit('Cover One'); await upload(PNG400); const n = dialogs.length; await page.locator('[role="dialog"]').filter({has: page.locator('form#seriesForm')}).getByRole('button', {name: /Close/}).first().click(); await sleep(1200); o.leftWithPicture = {asked: dialogs.slice(n), open: (await readForm()).open};
        await openTab(C); await openEdit('Cover One'); o.leftWithPictureReloaded = (await readForm()).cover.pictures; await cancel();
        await openEdit('Cover One'); await upload(PNG400); await box('subtitle[en]').fill('And a word'); await box('subtitle[en]').blur(); const n2 = dialogs.length; await page.locator('[role="dialog"]').filter({has: page.locator('form#seriesForm')}).getByRole('button', {name: /Close/}).first().click(); await sleep(1200); o.leftWithPictureAndWord = {asked: dialogs.slice(n2), open: (await readForm()).open};
        o.svgNew = await addSeries(C, {'title[en]': 'Svg New', path: 'svgnew'}, {cover: file('k4-cover.svg', SVG)}); await openTab(C); o.rowsAfterSvgNew = (await rows()).map((r) => r[0]);
        return o;
    });

    // ================================================================== a cover, then a series, gone in another tab
    await part('stale', async () => {
        const o = {};
        await as(C, 'mg'); const tab2 = await page.context().newPage(); tab2.setDefaultTimeout(T); watch(tab2, 'second');
        const ways = async (label) => { // the ways out of the "Confirm" window
            const r = {}; const vis = async () => (await page.locator('[role="dialog"]').evaluateAll((els) => els.filter((e) => !e.querySelector('form#seriesForm') && e.offsetHeight).length)) > 0;
            const c = page.locator('[role="dialog"]:visible').last().getByRole('button', {name: /^(Cancel|Annuler)$/}).first(); r.cancelGreyed = await c.isDisabled().catch(() => null); await c.click({force: true, timeout: 3000}).catch(() => {}); await sleep(900); r.openAfterCancel = await vis();
            if (r.openAfterCancel) { await page.keyboard.press('Escape'); await sleep(1200); r.openAfterEscape = await vis(); }
            const f = await readForm(); r.window = {open: f.open, cover: f.cover}; await snap(label, {state: f}, true); return r;
        };
        for (const [k, l, title, p] of [['english', 'en', 'Stale One', 'stale1'], ['french', 'fr_CA', 'Stale Two', 'stale2']]) {
            await step(`stale.cover.${k}`, async () => {
                const v = {}; if (!S[p]) { v.add = (await addSeries(C, {'title[en]': title, path: p}, {cover: PNG400})).save.notices; S[p] = true; save(); }
                await openTab(C, l); await openEdit(title); await openTab(C, 'en', tab2); await openEdit(title, tab2); v.secondAsk = await pressDelete(tab2); v.second = await pressOk(`x-${k}-second`, tab2);
                v.ask = await pressDelete(); v.first = await pressOk(`x-${k}-first`); v.out = await ways(`x-${k}-out`); await openTab(C, l); await openEdit(title); v.reloaded = (await readForm()).cover; await cancel(); return v;
            });
            await step(`stale.series.${k}`, async () => {
                const v = {}; const t = `Gone ${k}`; await addSeries(C, {'title[en]': t, path: `gone${k}`}, {cover: PNG400});
                await openTab(C, l); await openEdit(t); await openTab(C, 'en', tab2); await (await rowLink(t, 'deleteSeries', tab2)).click(); await sleep(900); await tab2.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'OK', exact: true}).click(); await idle(tab2); await sleep(800); v.rowsInSecond = (await rows(tab2)).map((r) => r[0]);
                v.ask = await pressDelete(); v.first = await pressOk(`x-gone-${k}`); v.out = await ways(`x-gone-${k}-out`); await openTab(C, l); v.rows = (await rows()).map((r) => r[0]); return v;
            });
        }
        await tab2.close(); return o;
    });

    // ================================================================== a damaged picture
    await part('broken', async () => {
        const o = {};
        await as(C, 'mg'); const bad = file('k4-damaged.png', DAMAGED); const good = file('k4-sound.png', SMALL); const whole = fs.readFileSync(PNG400); const cut = file('k4-cut.png', whole.subarray(0, Math.floor(whole.length / 2)));
        o.add = (await addSeries(C, {'title[en]': 'Broken One', path: 'broken1'}, {cover: good})).save.notices; o.publicSound = await publicCover('y-public-sound', C, 'broken1');
        o.damaged = await coverSave('Broken One', bad, 'y-damaged', 'Kept with a damaged PNG'); o.publicBroken = await publicCover('y-public-broken', C, 'broken1');
        o.soundAgain = await coverSave('Broken One', good, 'y-sound-again'); o.publicRestored = await publicCover('y-public-restored', C, 'broken1');
        o.cut = await coverSave('Broken One', cut, 'y-cut', 'Kept with a cut PNG');
        await openTab(C); await openEdit('Broken One'); o.ask = await pressDelete(); o.delete = await pressOk('y-delete'); await openTab(C); await openEdit('Broken One'); o.afterDelete = (await readForm()).cover; await cancel(); o.publicAfterDelete = await publicCover('y-public-after-delete', C, 'broken1');
        // in "Add Series"
        await openTab(C); await openAdd(); await box('title[en]').fill('Broken New'); await box('path').fill('brokennew'); await box('subtitle[en]').fill('New one'); await upload(bad); o.addDamaged = await pressSave('y-add-damaged', page, true); o.addCancel = await cancel(); o.addRowsAtOnce = (await rows()).map((r) => r[0]); await openAdd(); await box('title[en]').fill('Broken New'); await box('path').fill('brokennew'); o.addAgain = await pressSave('y-add-again', page, true); if (o.addAgain.open) await cancel(); await openTab(C); o.addRows = (await rows()).map((r) => r[0]);
        if (o.addRows.some((r) => /Broken New/.test(r))) { await openEdit('Broken New'); const f = await readForm(); o.addReopened = {values: f.values, cover: f.cover}; await cancel(); }
        return o;
    });

    // ================================================================== two languages
    await part('french', async () => {
        const o = {};
        await as(C, 'mg'); await openTab(C); await openAdd();
        await box('title[en]').fill('Two Tongues'); await box('path').fill('tongues'); await box('onlineIssn').fill('0378-5955'); await box('printIssn').fill('2049-3630'); await box('prefix[en]').fill('The'); await box('subtitle[en]').fill('In English'); o.en = await typeRich('description[en]', 'English words');
        for (const [k, v] of [['title', 'Deux langues'], ['prefix', 'Les'], ['subtitle', 'En fran\u00e7ais']]) { await box(`${k}[en]`).focus(); await sleep(400); await box(`${k}[fr_CA]`).fill(v); }
        await page.frameLocator(`#${await box('description[en]').getAttribute('id')}_ifr`).locator('body').click(); await sleep(600); o.fr = await typeRich('description[fr_CA]', 'Mots en fran\u00e7ais'); await snap('z-filled', {}, true);
        o.save = await pressSave('z-save'); if (o.save.open) await cancel(); await openTab(C); await openEdit('Two Tongues'); o.reopened = (await readForm()).values; await cancel();
        await book(C, 'fBook', 'Tongue Book', {series: 'tongues', datePublished: '2024-01-01'}); await visitor();
        for (const l of ['en', 'fr_CA']) { const r = await readSeries(`z-page-${l}`, C, 'tongues', {l, png: true}); o[l] = {h1: r.h1, tab: r.tab, trail: r.trail, count: r.count, about: r.about, lists: r.lists}; await go(at(C, `/catalog/book/${S.subs.fBook}`, l)); o[`book ${l}`] = (await page.evaluate(BOOKPAGE)).series; o[`keys ${l}`] = await rawKeys(page).catch((e) => flat(e.message)); }
        // a title that ends in "?": what joins the subtitle
        await as(C, 'mg'); o.question = (await addSeries(C, {'title[en]': 'Why Read?', path: 'whyread', 'subtitle[en]': 'An Answer'})).save.notices; await book(C, 'fWhy', 'Why Book', {series: 'whyread', datePublished: '2024-01-02'}); await visitor(); o.questionBook = (await readBook('z-book-question', C, S.subs.fWhy)).series;
        return o;
    });

    // ================================================================== a press without series
    await part('optional', async () => {
        const o = {};
        await as(D, 'mg'); await openTab(D); o.fresh = {rows: await rows(), text: flat(await grid().innerText())}; await snap('d-fresh', {}, true);
        const id = await book(D, 'dNone', 'Seriesless Book', {datePublished: '2024-01-01'}); await visitor(); const about = async (label) => { await go(at(D, '/about/submissions')); const t = flat(await page.locator('.pkp_structure_main').innerText(), 900); await snap(label); return t; };
        o.book = (await readBook('d-book', D, id)).series; o.aboutFresh = await about('d-about-fresh');
        await as(D, 'mg'); for (const n of ['One', 'Two']) await addSeries(D, {'title[en]': `Only ${n}`, path: `only${n.toLowerCase()}`});
        await openTab(D); o.off = {};
        for (const n of ['Only One', 'Only Two']) { const k = dialogs.length; await grid().locator('tr.gridRow').filter({hasText: n}).locator('input[type=checkbox]').first().click(); await sleep(900); const w = page.locator('[role="dialog"]:visible').last(); const ask = flat(await w.innerText().catch(() => null), 200); await w.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); await idle(page); const s = await snap(`d-off-${n.slice(-3)}`); o.off[n] = {ask, notices: s.notices, dialogs: dialogs.slice(k)}; }
        await openTab(D); o.allInactive = await rows(); await visitor(); o.aboutAllInactive = await about('d-about-inactive'); await as(D, 'mg'); await openTab(D); o.gone = {};
        for (const n of ['Only One', 'Only Two']) { await (await rowLink(n, 'deleteSeries')).click(); await sleep(900); const w = page.locator('[role="dialog"]:visible').last(); const ask = flat(await w.innerText().catch(() => null), 200); await w.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); await idle(page); const s = await snap(`d-gone-${n.slice(-3)}`); o.gone[n] = {ask, notices: s.notices}; }
        await openTab(D); o.none = {rows: await rows(), text: flat(await grid().innerText())}; await visitor(); o.aboutNone = await about('d-about-none');
        return o;
    });

    // ================================================================== the other apps
    await part('controls', async () => {
        const o = {};
        for (const p of ['/catalog', '/catalog/series/x', '/catalog/series/x/2']) { o[p] = {status: await go(app.url(`/index.php/publicknowledge/en${p}`)), url: rel(page.url()), text: flat(await page.locator('body').innerText(), 300)}; await snap(`q${p.replace(/\//g, '-')}`); }
        await signIn(page, 'manager.maya', {contextPath: 'publicknowledge'}); await idle(page); await go(app.url('/index.php/publicknowledge/en/management/settings/context')); await page.locator('#sections-button').click(); await idle(page);
        o.tab = flat(await page.locator('#sectionsGridContainer').innerText(), 300); await page.locator('#sectionsGridContainer a[id*="addSection"]').first().click(); const f = page.locator('form#sectionForm'); await f.locator('[name="title[en]"]').waitFor(); await idle(page); await sleep(800);
        o.window = (await f.innerText()).split('\n').map((x) => flat(x)).filter(Boolean); o.names = await f.locator('input:not([type=hidden]), select, textarea').evaluateAll((els) => els.map((e) => e.name)); await snap('q-window', {}, true);
        return o;
    });

    if (isOMP && on('window')) note(`K4 [omp] ${process.env.PROBE_RUN || ''}: the "Series" tab is #sections-button in every language; the series window is ready when every textarea of form#seriesForm has an initialized TinyMCE; the cover's picture and its "Delete" stand in #coverImagePreview`);
    await close();
});
