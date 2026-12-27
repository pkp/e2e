// U15 on stable-3_5_0, claim check chunk K3: the date filters and the site-wide Search page (spec
// lines/stable-3_5_0/docs/specs/U15-search.md: Fields "Published After", "Published Before", "By Journal"; Actors "Open the site-wide
// Search page"; Rules 9 and 10; register A1, A10, A14, A15, A16, retired A2, A18, OJS2; notes h, i, td12, td13, td14, td15).
//
// Everything runs on one ownServer() with a files folder of its own (outFile('own-files.d')): the fleet and its shared job queue are
// never written. PART= one or more of (comma separated, default all, this order); each part seeds its own scratch contexts:
//   dates    {OJS OPS} 37 items of one word on 37 days; 40-odd choices of the six selects by a visitor, each pressed twice (the second
//            press with the form untouched): the list, the selects that come back; five signed-in levels; the page read in French; leaving
//   tz       {OJS OPS} runs with `dates`, on its items: the site's time_zone east (Prague, Kiritimati) and west (Los Angeles) of UTC
//   years    {OJS OPS} the Year lists: before and after the manager dates a never-published item on screen, the date cleared, a journal
//            with no date at all, one with no item at all
//   versions {OJS OPS} a published item's second version dated in another year on screen: the Year lists and the filters before and after
//            it is published
//   site     the site-wide page: address forms, who opens it, links to it, results of two contexts, {OJS} "By Journal" over the pages and
//            for a journal that does not publish online,
//            {OPS} searchServer typed in the address, a Year alone over the pages, the Year lists there
//   small    the site-wide page on a site with one language, then also with one enabled context (both set in the copy's database)
//
// Run (each app twice, PROBE_RUN=s1 then s2; never two processes for one app under one run name):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U15-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U15-stable-3_5_0/K3/k3.js
// Facts: k3-<part>-<run>-<app>.json (`ok` false = the list or the selects differ from `want`, which follows the spec's rules);
// screens: k3-<part>-screens-<run>-<app>.json; pictures k3-<part>-<label>-….png. No other script.
const fs = require('fs');
const {execFileSync} = require('child_process');
const {request} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, outFile, sql, cli, ownServer} = require('../../../probe');
const {PkpApi} = require('../../../support/api.js');

const RUN = process.env.PROBE_RUN || 's0';
const ALL = ['dates', 'tz', 'years', 'versions', 'site', 'small'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const T = 30_000;
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 500));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const seen = new Set();
/** A made-up letters-only word, never the same twice. */
function word() {
    const pick = (s) => s[Math.floor(Math.random() * s.length)];
    for (;;) { let w = ''; for (let i = 0; i < 4; i++) w += pick('bcdfgklmnprstvz') + pick('aeiou'); w += pick('kmnptv'); if (!seen.has(w)) { seen.add(w); return w; } }
}
const SELECTS = ['dateFromYear', 'dateFromMonth', 'dateFromDay', 'dateToYear', 'dateToMonth', 'dateToDay'];

/** A Search page as data. */
const read = (page) => page.evaluate((names) => {
    const t = (e) => (e ? (e.innerText || e.textContent || '').replace(/\s+/g, ' ').trim() : null);
    const main = document.querySelector('.page_search') || document.querySelector('main') || document.body;
    const items = [...main.querySelectorAll('.search_results > li, .obj_monograph_summary')].map((li) => {
        const a = [...li.querySelectorAll('a[href]')].find((x) => /\/(article\/view|preprint\/view|catalog\/book)\//.test(x.getAttribute('href')) && t(x));
        return {title: t(a), href: a && a.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''), text: t(li).slice(0, 300)};
    });
    const sel = (n) => main.querySelector(`select[name="${n}"]`);
    const shown = {}; const options = {};
    for (const n of [...names, 'searchJournal']) { const e = sel(n); if (!e) continue; shown[n] = e.selectedOptions[0] ? e.selectedOptions[0].textContent.trim() : null; options[n] = [...e.options].map((o) => o.textContent.replace(/\s+/g, ' ').trim()); }
    const box = [...main.querySelectorAll('input[name="query"]')].pop(); const au = main.querySelector('input[name="authors"]');
    return {url: location.pathname + location.search, h1: t(document.querySelector('h1.page_title, .page_search h1, main h1, h1')), items, notice: [...main.querySelectorAll('.cmp_notification')].map(t).join(' / ') || null, status: t(main.querySelector('[role="status"]')), count: t(main.querySelector('.monograph_count')), info: t(main.querySelector('.cmp_pagination')), links: [...main.querySelectorAll('.cmp_pagination a')].map((a) => `${t(a)} → ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`),
        query: box ? box.value : null, authors: au ? au.value : null, shown, options};
}, SELECTS).catch((e) => ({items: [], shown: {}, options: {}, error: String(e.message)}));

forEachApp(async (fleet) => {
    const [isOJS, isOMP, isOPS] = ['ojs', 'omp', 'ops'].map((n) => fleet.name === n);
    const LAND = isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/';
    const CT = {ojs: ['journals', 'journal_id'], omp: ['presses', 'press_id'], ops: ['servers', 'server_id']}[fleet.name];

    const files = outFile('own-files.d'); fs.rmSync(files, {recursive: true, force: true});
    const src = (fs.readFileSync(fleet.configFile, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+)"?/m) || [])[1].trim();
    execFileSync('cp', ['-a', src, files]);
    const srv = await ownServer(fleet, {config: [['files', 'files_dir', files]]});
    const app = srv.app;
    const http = await request.newContext({baseURL: app.baseURL, extraHTTPHeaders: {'X-Test-Key': fleet.testApiKey}, timeout: 90_000});
    app.api = new PkpApi(http);
    const lines = (q) => String(sql(app, q)).split('\n').filter(Boolean); const one = (q) => lines(q)[0] || null;
    async function drain() {
        const f0 = Number(one('select count(*) from failed_jobs'));
        for (let i = 0; i < 10; i++) { cli(app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); if (one('select count(*) from jobs') === '0') break; await sleep(5000); }
        return {left: one('select count(*) from jobs'), newFailures: Number(one('select count(*) from failed_jobs')) - f0};
    }
    function setZone(zone) { const x = fs.readFileSync(app.configFile, 'utf8'); if (!/^time_zone\s*=.*$/m.test(x)) throw new Error('no time_zone line'); fs.writeFileSync(app.configFile, x.replace(/^time_zone\s*=.*$/m, `time_zone = "${zone}"`)); }

    let part = ''; let o = {}; let screens = {}; let n = 0; const asked = []; const bad = [];
    const save = () => { record(`k3-${part}`, o); record(`k3-${part}-screens`, screens); };
    const watch = (p) => { p.on('dialog', async (d) => { asked.push(`${d.type()}: ${flat(d.message(), 160)}`); await d.accept().catch(() => {}); }); p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 200)}`); }); };
    const v = await launch(app); const g = v.page; watch(g);          // the visitor
    const u = await launch(app); const p = u.page; watch(p);          // whoever signs in
    const snap = async (label, pg, png = false) => { const s = await screen(pg).catch((e) => ({error: flat(e.message, 200)})); n += 1; screens[`${String(n).padStart(3, '0')}-${label}`] = {url: rel(pg.url()), text: s.text, notices: s.notices}; if (png) await shot(pg, `k3-${part}-${label}`).catch(() => {}); return s; };
    const at = (c, path, l = 'en') => app.url(`/index.php/${c}/${l}${path}`);
    const go = async (pg, url) => { const r = await pg.goto(url); await idle(pg).catch(() => {}); return r ? r.status() : null; };
    const as = async (c, who, pg = p) => { await signIn(pg, who === 'admin' ? 'admin' : `${c}${who}`, who === 'admin' ? {} : {contextPath: c}); await idle(pg).catch(() => {}); };
    const form = (pg) => pg.locator('.page_search form').filter({has: pg.locator('input[name="query"]')}).last();
    const press = async (pg) => { await Promise.all([pg.waitForNavigation({timeout: T}), form(pg).locator('button[type="submit"]').first().click()]); await idle(pg).catch(() => {}); };
    /** The boxes and selects filled on the open Search page, and "Search" pressed. `dates` {from: [y, mon, d], to: […]}, null = left as it stands. */
    async function search(pg, {q = '', authors = null, from = null, to = null, journal = null}) {
        await form(pg).locator('input[name="query"]').fill(q); if (authors !== null) await form(pg).locator('input[name="authors"]').fill(authors);
        for (const [side, d] of [['From', from], ['To', to]]) if (d) for (const [i, k] of ['Year', 'Month', 'Day'].entries()) await form(pg).locator(`select[name="date${side}${k}"]`).selectOption(d[i] === null ? {index: 0} : {label: String(d[i])});
        if (journal !== null) await form(pg).locator('select[name="searchJournal"]').selectOption(journal === '' ? {index: 0} : {label: journal});
        await press(pg); return read(pg);
    }
    const turn = async (pg, name) => { const l = pg.locator('.cmp_pagination a').filter({hasText: new RegExp(`^\\s*${esc(name)}\\s*$`)}).first(); if (!(await l.count())) return {missing: name}; await Promise.all([pg.waitForNavigation({timeout: T}), l.click()]); await idle(pg).catch(() => {}); return read(pg); };
    const six = (s) => `${s.dateFromYear || '-'}/${s.dateFromMonth || '-'}/${s.dateFromDay || '-'} ${s.dateToYear || '-'}/${s.dateToMonth || '-'}/${s.dateToDay || '-'}`;
    const brief = (r) => ({n: r.items.length, titles: r.items.map((i) => i.title), hrefs: r.items.map((i) => i.href), says: r.notice || r.status, count: r.count || undefined, info: r.info, shown: r.shown, url: r.url, error: r.error});

    // ---- seeding
    const P = isOPS ? {} : {decisions: ['skipExternalReview', 'sendToProduction']}; const ISSUE = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {};
    async function context(name, {title, users = {}, ...rest} = {}) {
        const t = tag(`u15vk3${name}`); const roles = {m: 'manager', a: 'author', r: 'reader', ...users};
        const c = await app.api.createContext({tag: t, context: {name: title || `U15 K3 ${t}`, ...(rest.french ? {supportedLocales: ['en', 'fr_CA']} : {}), ...(rest.enabled === false ? {enabled: false} : {})}, ...(rest.publishingMode ? {publishingMode: rest.publishingMode} : {}), ...(rest.itemsPerPage ? {itemsPerPage: rest.itemsPerPage} : {}),
            users: Object.entries(roles).map(([k, r]) => ({username: `${t}${k}`, roles: [r], ...(k === 'a' ? {givenName: 'Ada', familyName: rest.family || 'Writer'} : {})})),
            ...(isOMP ? {} : {sections: [{title: isOPS ? 'Preprints' : 'Articles', abbrev: isOPS ? 'PRE' : 'ART', wordCount: 0}]}),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {})});
        return {t, id: c.contextId, name: title || `U15 K3 ${t}`};
    }
    const make = async (c, key, spec) => { const r = await app.api.createSubmission({tag: `${c.t}${key}`, context: c.t, submitter: `${c.t}a`, ...spec}); return {id: r.submissionId, pub: r.publicationId}; };
    /** Published items, four seeds at a time. */
    async function many(c, list) { const todo = list.map((x, i) => [i, x]); await Promise.all([0, 1, 2, 3].map(async () => { for (let x = todo.shift(); x; x = todo.shift()) await make(c, `n${x[0]}`, {...P, published: true, ...ISSUE, ...x[1]}); })); }

    // ---- the rules of the spec as a model: which days a choice lets through, which day the selects then show
    const day = (y, m, d) => { const x = new Date(Date.UTC(y, m - 1, d)); return x.toISOString().slice(0, 10); };
    const mon = (x) => (x === null ? null : MON.indexOf(x) + 1);
    const bounds = ({from, to}) => ({lo: from && from[0] ? day(from[0], mon(from[1]) || 1, from[2] || 1) : null, hi: to && to[0] ? day(to[0], mon(to[1]) || 12, to[2] || 32) : null});
    const back = (d, years) => { if (!d || !d[0]) return '-/-/-'; const x = day(d[0], mon(d[1]) || 0, d[2] || 0); const [y, m, dd] = x.split('-').map(Number); return `${years.includes(String(y)) ? y : '-'}/${MON[m - 1]}/${dd}`; };
    const pass = (days, c) => { const b = bounds(c); return days.filter((d) => (!b.lo || d >= b.lo) && (!b.hi || d <= b.hi)).sort(); };
    const parse = (s) => { const [f, t] = s.split(' ').map((x) => { const [y, m, d] = x.split('/').map((z) => (z === '-' ? null : z)); return [y ? Number(y) : null, m, d ? Number(d) : null]; }); return {from: f, to: t}; };

    const DAYS = ['2023-05-01', '2023-05-14', '2023-05-15', '2023-05-16', '2023-12-31', '2024-01-01', '2024-01-02', '2024-01-31', '2024-02-01', '2024-02-29', '2024-03-01', '2024-03-02', '2024-03-03', '2024-03-04', '2024-06-15', '2024-06-30', '2024-07-01', '2024-07-02', '2024-07-03', '2024-09-30', '2024-10-01', '2024-10-02', '2024-12-01', '2024-12-02', '2024-12-03', '2024-12-31', '2025-01-01', '2025-01-02', '2025-01-31', '2025-02-01', '2025-02-02', '2025-02-28', '2025-03-02', '2025-03-03', '2025-03-04', '2025-03-05', '2025-06-15'];
    const X = [null, null, null];
    const CASES = {
        'none': {}, 'To 15 May 2023': {to: [2023, 'May', 15]}, 'From 15 May 2023': {from: [2023, 'May', 15]}, 'both 15 May 2023': {from: [2023, 'May', 15], to: [2023, 'May', 15]}, 'From 16, To 1 May 2023': {from: [2023, 'May', 16], to: [2023, 'May', 1]}, 'From 14, To 15 May 2023': {from: [2023, 'May', 14], to: [2023, 'May', 15]},
        'To 2024': {to: [2024, null, null]}, 'From 2024': {from: [2024, null, null]}, 'From 2025': {from: [2025, null, null]}, 'To 2025': {to: [2025, null, null]}, 'From 2023 (first year)': {from: [2023, null, null]}, 'To 2023 (first year)': {to: [2023, null, null]}, 'both 2024': {from: [2024, null, null], to: [2024, null, null]},
        'To Jun 2024': {to: [2024, 'Jun', null]}, 'From Jul 2024': {from: [2024, 'Jul', null]}, 'To Jan 2025': {to: [2025, 'Jan', null]}, 'To Jan 2024': {to: [2024, 'Jan', null]}, 'To Feb 2025': {to: [2025, 'Feb', null]}, 'To Feb 2024 (leap)': {to: [2024, 'Feb', null]}, 'From Feb 2025': {from: [2025, 'Feb', null]}, 'both Feb 2025': {from: [2025, 'Feb', null], to: [2025, 'Feb', null]},
        'From 2024, Day 2, no Month': {from: [2024, null, 2]}, 'To 2024, Day 2, no Month': {to: [2024, null, 2]},
        'From Jul 2, no Year': {from: [null, 'Jul', 2]}, 'To Jul 2, no Year': {to: [null, 'Jul', 2]}, 'From Jul alone': {from: [null, 'Jul', null]}, 'To Jul alone': {to: [null, 'Jul', null]}, 'From Day 2 alone': {from: [null, null, 2]}, 'To Day 2 alone': {to: [null, null, 2]},
        'From 31 Sep 2024': {from: [2024, 'Sep', 31]}, 'To 31 Sep 2024': {to: [2024, 'Sep', 31]}, 'From 31 Feb 2025': {from: [2025, 'Feb', 31]}, 'To 31 Feb 2025': {to: [2025, 'Feb', 31]}, 'From 31 Feb 2024 (leap)': {from: [2024, 'Feb', 31]}, 'To 30 Feb 2024 (leap)': {to: [2024, 'Feb', 30]}, 'To 29 Feb 2024 (leap)': {to: [2024, 'Feb', 29]},
    };
    const YEARS = ['2023', '2024', '2025']; let D = null;
    async function dated() {
        const c = await context('d', {itemsPerPage: 100, french: true, family: 'Quellandor', users: {s: 'sectionEditor'}}); const w = word();
        await many(c, DAYS.map((d) => ({title: `The ${w} item of ${d}`, datePublished: d}))); D = {...c, w, jobs: await drain()};
    }
    const listed = (r) => r.items.map((i) => (i.title.match(/\d{4}-\d\d-\d\d/) || [i.title])[0]).sort();
    /** One choice: typed on a fresh page, pressed, and pressed again untouched. */
    async function run(label, c, {pg = g, twice = true, q = D.w, authors = null, days = DAYS, l = 'en', png = false} = {}) {
        await go(pg, at(D.t, '/search', l)); const r = await search(pg, {q, authors, from: c.from, to: c.to}); const s1 = await snap(label.replace(/\W+/g, '_'), pg, png);
        const want = q.trim() || authors ? pass(days, c) : []; const wantShown = `${back(c.from, YEARS)} ${back(c.to, YEARS)}`;
        const x = {chosen: c, listed: listed(r), want: want.join() === listed(r).join() ? 'same' : want, shown: six(r.shown), wantShown: wantShown === six(r.shown) ? 'same' : wantShown, says: r.notice || undefined, notices: s1.notices && s1.notices.length ? s1.notices : undefined, box: r.query === q ? undefined : r.query, info: r.info, url: r.url, error: r.error};
        // every result's own date is the day it was seeded with
        const off = r.items.filter((i) => { const d = (i.title.match(/\d{4}-\d\d-\d\d/) || [])[0]; return !i.text.slice(i.title.length).includes(d); }); if (off.length) x.dateNotShown = off.map((i) => i.text);
        x.ok = x.want === 'same' && x.wantShown === 'same';
        if (twice) { await press(pg); const r2 = await read(pg); await snap(`${label.replace(/\W+/g, '_')}_again`, pg); const c2 = parse(x.shown); const w2 = q.trim() || authors ? pass(days, c2) : []; const s2 = `${back(c2.from, YEARS)} ${back(c2.to, YEARS)}`; x.again = {listed: listed(r2), want: w2.join() === listed(r2).join() ? 'same' : w2, shown: six(r2.shown), wantShown: s2 === six(r2.shown) ? 'same' : s2, says: r2.notice || undefined}; x.ok = x.ok && x.again.want === 'same' && x.again.wantShown === 'same'; }
        if (!x.ok) console.log(`[k3 ${RUN} ${app.name} ${part}] DIFF ${label}: ${JSON.stringify(x).slice(0, 700)}`);
        return x;
    }

    // ---- the manager's side: the page with the item's date, and the visitor's Year lists
    const DATEPAGE = isOJS ? 'Issue' : 'Preprint entry';
    const panel = () => p.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]'); const primary = () => panel().locator('[data-cy="workflow-primary-items"]');
    async function openItem(c, id, entry) {
        await p.goto('about:blank'); await p.goto(at(c.t, `/dashboard/editorial?workflowSubmissionId=${id}`)); await p.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}); await p.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 20000}); await idle(p).catch(() => {}); await p.waitForTimeout(600);
        await panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${entry}\\s*$`)}).last().click(); await idle(p).catch(() => {}); await p.waitForTimeout(900);
    }
    const yearsNow = async (c, label) => { await go(g, at(c.t, '/search')); const r = await read(g); await snap(label, g); return {from: r.options.dateFromYear, to: r.options.dateToYear}; };
    async function setDate(c, id, value, label) {
        await openItem(c, id, DATEPAGE);
        const f = primary().locator('[name="datePublished"]').first(); await f.waitFor({timeout: T}); const was = await f.inputValue(); await f.fill(value); await f.blur(); await snap(`${label}-typed`, p);
        const unsaved = await yearsNow(c, `${label}-unsaved`);
        const done = p.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await primary().locator('.pkpFormPage__footer').getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await done; await idle(p).catch(() => {}); await p.waitForTimeout(800); const x = await snap(`${label}-saved`, p, true);
        return {was, status: r && r.status(), notices: x.notices, says: flat(await primary().innerText().catch(() => null), 900), db: lines(`select status, date_published from publications where submission_id=${id} order by publication_id`), unsaved};
    }

    const parts = {
        async dates() {
            await dated(); o.jobs = D.jobs; o.context = D.t; o.word = D.w;
            await go(g, at(D.t, '/search')); const r = await read(g); await snap('bare', g, true); o.options = r.options;
            o.filters = await g.evaluate(() => [...document.querySelectorAll('.search_advanced fieldset')].map((f) => ({legend: f.querySelector('legend').innerText.trim(), selects: [...f.querySelectorAll('select')].map((s) => { const l = document.querySelector(`label[for="${s.id}"]`); const c = l && getComputedStyle(l); return {name: s.name, label: l && l.textContent.trim(), clip: c && c.clip, position: c && c.position, first: s.options[0].textContent}; })})));
            o.aria = await g.locator('.search_advanced').ariaSnapshot().catch((e) => flat(e.message));
            await form(g).locator('select[name="dateFromMonth"]').selectOption({label: 'Feb'}); o.daysWithFeb = await form(g).locator('select[name="dateFromDay"] option').allTextContents();
            o.cases = {}; for (const [k, c] of Object.entries(CASES)) { o.cases[k] = await run(k, c, {png: ['From 2024', 'To 2025', 'From 31 Sep 2024'].includes(k)}).catch((e) => ({ok: false, error: flat(e.message, 300)})); }
            // only a search with words: empty and spaces with a date; "By Author" alone with a date; both
            const d = CASES['To 15 May 2023']; o.words = {empty: await run('empty box', d, {q: '', twice: false}), spaces: await run('spaces', d, {q: '   ', twice: false}), author: await run('author alone', d, {q: '', authors: 'Quellandor', twice: false}), authorAndWord: await run('author and word', d, {authors: 'Quellandor', twice: false}), wrongAuthor: brief(await (async () => { await go(g, at(D.t, '/search')); return search(g, {q: D.w, authors: word(), to: d.to}); })())};
            // leaving with a choice made and not pressed; the browser's Back to a list
            await go(g, at(D.t, '/search')); await form(g).locator('select[name="dateFromYear"]').selectOption({label: '2024'}); await form(g).locator('input[name="query"]').fill('unsent'); const a0 = asked.length; await g.locator('.pkp_site_name a').first().click(); await idle(g).catch(() => {}); o.leave = {asked: asked.slice(a0), landed: rel(g.url())};
            await go(g, at(D.t, '/search')); await search(g, {q: D.w, from: [2024, null, null]}); await g.locator('.search_results a').first().click(); await idle(g).catch(() => {}); await g.goBack(); await idle(g).catch(() => {}); { const b = await read(g); o.back = {n: b.items.length, shown: six(b.shown), query: b.query}; }
            await g.reload(); await idle(g).catch(() => {}); { const b = await read(g); o.reload = {n: b.items.length, shown: six(b.shown), query: b.query}; }
            // the page read in French: the month names, a search with a date
            await go(g, at(D.t, '/search', 'fr_CA')); { const f = await read(g); o.french = {url: f.url, h1: f.h1, months: f.options.dateFromMonth, lang: await g.locator('html').getAttribute('lang'), legends: await g.locator('.search_advanced legend').allInnerTexts()}; await snap('french', g, true); }
            o.frenchCase = await run('french To 15 May 2023', CASES['To 15 May 2023'], {l: 'fr_CA', twice: false, png: true});
            o.levels = {}; for (const who of ['r', 'a', 's', 'm', 'admin']) { await as(D.t, who); o.levels[who] = {whole: await run(`as ${who}`, CASES['both 15 May 2023'], {pg: p, twice: false}), year: await run(`as ${who} year`, CASES['To 2024'], {pg: p})}; }
            await loc(g, 'Search page: the selects of the date filters', g.locator('select[name="dateFromYear"]')); 
        },
        async tz() {
            if (!D) await dated(); o.zones = {}; const today = {};
            for (const zone of ['Europe/Prague', 'Pacific/Kiritimati', 'America/Los_Angeles']) {
                setZone(zone); const z = o.zones[zone] = {cases: {}};
                for (const k of ['none', 'To 15 May 2023', 'From 15 May 2023', 'both 15 May 2023', 'To 2024', 'From 2025', 'To Jun 2024', 'From Jul 2024', 'To Feb 2025', 'From 31 Sep 2024']) z.cases[k] = await run(`${zone.split('/')[1]} ${k}`, CASES[k], {twice: k === 'To 2024'}).catch((e) => ({ok: false, error: flat(e.message, 300)}));
                // proof the zone is in force: an item published now carries the day it is there; it is found on that day
                const c = await context(`z${zone.split('/')[1].slice(0, 3).toLowerCase()}`); const w = word(); await make(c, 'now', {...P, title: `The ${w} item`, published: true, ...ISSUE}); await drain();
                const here = new Intl.DateTimeFormat('en-CA', {timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date()); const utc = new Date().toISOString().slice(0, 10); today[zone] = {here, utc};
                await go(g, at(c.t, '/search')); const all = await search(g, {q: w}); await snap(`${zone.split('/')[1]}-now`, g); const [y, m, d] = here.split('-').map(Number); const D3 = [y, MON[m - 1], d];
                const f = async (x) => { await go(g, at(c.t, '/search')); return search(g, {q: w, ...x}).then((r) => ({n: r.items.length, shown: six(r.shown)})).catch((e) => ({error: flat(e.message, 200)})); };
                z.now = {here, utc, shown: all.items.map((i) => i.text), sameDay: await f({from: D3, to: D3}), after: await f({from: D3}), before: await f({to: D3})};
            }
            setZone('UTC');
        },
        async years() {
            const c = await context('y'); const w = word(); await many(c, [{title: `First ${w}`, datePublished: '2024-05-05'}, {title: `Second ${w}`, datePublished: '2025-05-05'}]);
            const s = await make(c, 'wait', {...P, title: `Waiting ${w}`, submitted: true, ...ISSUE}); o.jobs = await drain(); o.context = c.t; o.item = s.id;
            o.before = await yearsNow(c, 'before'); await as(c.t, 'm');
            o.back2 = await setDate(c, s.id, '2022-03-04', 'back2'); o.afterBack = await yearsNow(c, 'after-back'); await drain(); o.afterBackDrained = await yearsNow(c, 'after-back-drained');
            const f = async (x) => { await go(g, at(c.t, '/search')); const r = await search(g, {q: w, ...x}); await snap('dead-year', g); return brief(r); };
            o.deadYear = await f({from: [2022, 'Mar', 4], to: [2022, 'Mar', 4]}); o.deadYearTo = await f({to: [2022, null, null]}); o.all = await f({});
            o.future = await setDate(c, s.id, '2028-03-04', 'future'); o.afterFuture = await yearsNow(c, 'after-future');
            o.cleared = await setDate(c, s.id, '', 'cleared'); o.afterCleared = await yearsNow(c, 'after-cleared');
            // no date at all
            const e = await context('e'); const none = async (cc, label) => { const status = await go(g, at(cc.t, '/search')); const r = await read(g); await snap(label, g, true); const s1 = await search(g, {q: w, from: [null, 'Jul', 2]}); return {http: status, h1: r.h1, says: r.notice, years: [r.options.dateFromYear, r.options.dateToYear], months: r.options.dateFromMonth.length, searched: brief(s1)}; };
            o.noItem = await none(e, 'no-item'); await make(e, 'undated', {...P, title: `Undated ${w}`, submitted: true, ...ISSUE}); o.noDate = {db: lines(`select p.date_published is null from publications p join submissions s on s.submission_id=p.submission_id where s.context_id=${e.id}`), ...(await none(e, 'no-date'))};
        },
        async versions() {
            const c = await context('v'); const w = word(); const s = await make(c, 'one', {...P, title: `Twice ${w}`, published: true, ...ISSUE, datePublished: '2024-05-05'}); await many(c, [{title: `Other ${w}`, datePublished: '2025-05-05'}]); o.jobs = await drain(); o.context = c.t; o.item = s.id;
            const on = async (y) => { await go(g, at(c.t, '/search')); const r = await search(g, {q: w, from: [y, 'May', 5], to: [y, 'May', 5]}); await snap(`on-${y}`, g); return r.items.map((i) => i.text); };
            const right = (re) => panel().locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: re}).first(); const rows = () => lines(`select version, status, date_published from publications where submission_id=${s.id} order by publication_id`);
            o.before = {years: await yearsNow(c, 'v-before'), on2024: await on(2024)}; await as(c.t, 'm');
            await openItem(c, s.id, 'Title & Abstract'); await right(/^Create New Version$/).click({timeout: 10000}); await p.waitForTimeout(900); await p.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await idle(p).catch(() => {}); await p.waitForTimeout(2500); o.created = {rows: rows(), years: await yearsNow(c, 'v-created')};
            const {unsaved, ...dated2} = await setDate(c, s.id, '2022-05-05', 'v-date'); await drain(); o.dated = {...dated2, rows: rows(), years: await yearsNow(c, 'v-dated'), on2022: await on(2022), on2024: await on(2024)};
            await openItem(c, s.id, 'Title & Abstract'); await right(/^(Publish|Post)$/).click({timeout: 10000}); const go2 = p.locator('.pkpWorkflow__publishModal').last().locator('.pkpFormPage__footer button').last(); await go2.waitFor({timeout: T}); await snap('v-publish', p); await go2.click(); await idle(p).catch(() => {}); await p.waitForTimeout(2500); await snap('v-published', p); await drain();
            o.published = {rows: rows(), years: await yearsNow(c, 'v-published-years'), on2022: await on(2022), on2024: await on(2024)};
        },
        async site() {
            const w = word(); const A = await context('a', {title: `K3 Alpha ${word()}`}); const B = await context('b', {title: `K3 Beta ${word()}`}); const off = isOJS ? await context('off', {title: `K3 Closed ${word()}`, enabled: false}) : null; const mute = isOJS ? await context('mute', {title: `K3 Offline ${word()}`, publishingMode: 'none'}) : null;
            await many(A, Array.from({length: 27}, (_, i) => ({title: `The ${w} item A${String(i + 1).padStart(2, '0')}`, datePublished: i < 26 ? `2024-04-${String(i + 1).padStart(2, '0')}` : '2023-04-01'}))); await many(B, [{title: `The ${w} item B01`, datePublished: '2025-02-03'}, {title: `The ${w} item B02`, datePublished: '2024-02-03'}]);
            if (mute) await many(mute, [{title: `The ${w} item C01`, datePublished: '2024-05-03'}]);
            o.jobs = await drain(); o.word = w; o.A = A; o.B = B; const URL0 = app.url('/index.php/index/search');
            // address forms
            const visit = async (url) => { const status = await go(g, url); return {http: status, landed: rel(g.url()), h1: flat(await g.locator('h1').last().innerText({timeout: 3000}).catch(() => null)), says: flat(await g.locator('main, body').first().innerText().catch(() => null), 160)}; };
            o.home = await visit(app.url('/index.php/index')); const shown = g.url().replace(/\/$/, ''); await snap('site-home', g, true); o.homeLinks = await g.locator('a[href]').evaluateAll((as) => as.map((a) => `${a.textContent.trim().replace(/\s+/g, ' ').slice(0, 40)} → ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`));
            o.address = {full: await visit(URL0), shownPlusIndexSearch: await visit(`${shown}/index/search`), shownPlusSearch: await visit(`${shown}/search`), bare: await visit(app.url('/index.php/search')), root: await visit(app.url('/'))};
            // no link leads there, on the site's own pages and a context's; no "Search" in the header of the site's own pages
            const linksOn = async (pg, url) => { const status = await go(pg, url); return pg.evaluate((s) => ({http: s, at: location.pathname, toSite: [...document.querySelectorAll('a[href], form[action]')].map((a) => a.getAttribute('href') || a.getAttribute('action')).filter((h) => /\/index\/([a-z]{2}(_[A-Z]{2})?\/)?search/.test(h)), headerSearch: [...document.querySelectorAll('header a')].filter((a) => /^search$/i.test(a.textContent.trim())).map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''))}), status); };
            const PAGES = {siteHome: app.url('/index.php/index/en'), siteLogin: app.url('/index.php/index/en/login'), siteRegister: app.url('/index.php/index/en/user/register'), siteLost: app.url('/index.php/index/en/login/lostPassword'), siteAbout: app.url('/index.php/index/en/about/aboutThisPublishingSystem'), siteSearch: URL0, home: at(A.t, ''), about: at(A.t, '/about'), search: at(A.t, '/search')};
            o.links = {}; for (const [k, url] of Object.entries(PAGES)) o.links[k] = await linksOn(g, url);
            // the bare page, and the word
            await go(g, URL0); const bare = await read(g); await snap('bare', g, true); o.bare = {...brief(bare), options: bare.options, dbYears: one('select min(date_published), max(date_published) from publications'), enabled: lines(`select ${CT[1]} from ${CT[0]} where enabled=1`).length, crumbs: flat(await g.locator('.cmp_breadcrumbs').innerText().catch(() => null))};
            const sum = (r) => ({n: r.items.length, A: r.items.filter((i) => i.href.includes(`/${A.t}/`)).length, B: r.items.filter((i) => i.href.includes(`/${B.t}/`)).length, says: r.notice || undefined, status: r.status, count: r.count || undefined, info: r.info, shown: r.shown, error: r.error});
            const first = await search(g, {q: w}); await snap('all', g, true); o.all = {...sum(first), url: first.url, links: first.links, texts: first.items.slice(0, 3).map((i) => i.text), namesContext: first.items.map((i) => (i.text.includes(A.name) ? 'A' : i.text.includes(B.name) ? 'B' : '-')).join('')};
            const second = await turn(g, '2'); await snap('all-2', g); o.all2 = {...sum(second), texts: second.items.map((i) => i.text)};
            // each result opens in its own context
            o.opened = {}; for (const [k, c] of [['A', A], ['B', B]]) { for (const nr of ['1', '2']) { await go(g, URL0); await search(g, {q: w}); if (nr === '2') await turn(g, '2'); const a = g.locator(`.page_search a[href*="/${c.t}/"][href*="${LAND}"]`).filter({hasText: w}).first(); if (!(await a.count())) continue; const title = flat(await a.innerText()); await a.click(); await idle(g).catch(() => {}); await snap(`opened-${k}`, g); o.opened[k] = {title, landed: rel(g.url()), h1: flat(await g.locator('h1').last().innerText().catch(() => null)), header: await g.locator('header a').evaluateAll((as) => as.filter((x) => /^search$/i.test(x.textContent.trim())).map((x) => x.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')))}; break; } }
            // inside a context: that context alone, no select, no name under the title
            await go(g, at(A.t, '/search')); const inA = await search(g, {q: w}); await snap('inside-A', g); o.inside = {...sum(inA), hasJournal: 'searchJournal' in inA.shown, text: inA.items[0] && inA.items[0].text};
            if (isOJS) {
                const J = o.journal = {closedListed: bare.options.searchJournal.includes(off.name), listed: bare.options.searchJournal.length, first: bare.options.searchJournal[0]};
                await go(g, URL0); J.label = flat(await g.locator('label[for="searchJournal"]').innerText()); J.A1 = sum(await search(g, {q: w, journal: A.name})); await snap('journal-A', g, true); J.A2 = sum(await turn(g, '2')); await snap('journal-A-2', g, true); J.A2back = sum(await turn(g, '1')); 
                await turn(g, '2'); await press(g); J.pressedFrom2 = sum(await read(g)); const r = await read(g); J.yearsWithA = r.options.dateFromYear;
                J.B = sum(await search(g, {q: w, journal: B.name})); J.yearsWithB = (await read(g)).options.dateFromYear; J.offline = {listed: bare.options.searchJournal.includes(mute.name), ...sum(await search(g, {q: w, journal: mute.name}))}; await snap('journal-offline', g); J.blank = sum(await search(g, {q: w, journal: ''}));
                await go(g, URL0); J.AwithYear = sum(await search(g, {q: w, journal: A.name, from: [2024, null, null]})); J.AwithYear2 = sum(await turn(g, '2')); J.AwithYearAgain = sum(await (async () => { await press(g); return read(g); })());
                await go(g, URL0); J.noWord = sum(await search(g, {q: '', journal: A.name})); await g.reload(); await idle(g).catch(() => {}); J.noWordReload = sum(await read(g));
                await go(g, app.url('/index.php/index/fr_CA/search')); { const f = await read(g); J.french = {has: [A.name, B.name].map((x) => f.options.searchJournal.includes(x)), blanks: f.options.searchJournal.filter((x) => !x).length, label: flat(await g.locator('label[for="searchJournal"]').innerText())}; await snap('french', g); }
                await loc(g, 'site-wide Search page: "By Journal"', g.locator('select#searchJournal'));
            } else {
                o.noSelect = !('searchJournal' in bare.shown); o.controls = await (async () => { await go(g, URL0); return form(g).locator('input:not([type="hidden"]), select, button').evaluateAll((es) => es.map((e) => `${e.tagName.toLowerCase()} ${e.name || e.textContent.trim()}`)); })();
                if (isOPS) { const id = (c) => app.url(`/index.php/index/en/search/index?query=${w}&searchServer=${c.id}`); await go(g, id(B)); o.serverB = sum(await read(g)); await go(g, id(A)); o.serverA = sum(await read(g)); await snap('server-A', g); o.serverA2 = sum(await turn(g, '2')); o.serverAyears = (await read(g)).options.dateFromYear; await go(g, id(A)); await press(g); o.serverApressed = sum(await read(g)); o.serverApressedUrl = rel(g.url()); }
            }
            if (!isOMP) { await go(g, URL0); o.year = sum(await search(g, {q: w, from: [2024, null, null]})); await snap('year', g); o.year2 = sum(await turn(g, '2')); await press(g); o.year2pressed = sum(await read(g)); }
            // whoever is signed in
            o.levels = {}; for (const who of ['r', 'a', 'm', 'admin']) { await as(A.t, who); const status = await go(p, URL0); const b = await read(p); const r = await search(p, {q: w}); await snap(`as-${who}`, p); o.levels[who] = {http: status, landed: rel(p.url()).slice(0, 60), h1: b.h1, journals: b.options.searchJournal && b.options.searchJournal.length, ...sum(r), header: await p.locator('header a').evaluateAll((as) => as.filter((x) => /^search$/i.test(x.textContent.trim())).length)}; if (who === 'admin') { o.adminLinks = {}; for (const [k, url] of Object.entries({siteHome: app.url('/index.php/index/en'), admin: app.url('/index.php/index/en/admin')})) o.adminLinks[k] = await linksOn(p, url); } }
        },
        async small() {
            const w = word(); const A = await context('s', {title: `K3 Single ${word()}`}); await many(A, [{title: `The ${w} item`, datePublished: '2024-04-01'}]); o.jobs = await drain(); o.A = A.t;
            const visit = async (url) => { const status = await go(g, url); const r = await read(g); return {http: status, landed: rel(g.url()), h1: flat(await g.locator('h1').last().innerText({timeout: 3000}).catch(() => null)), journals: r.options.searchJournal, title: flat(await g.title())}; };
            const look = async (label) => { const x = {root: await visit(app.url('/')), home: await visit(app.url('/index.php/index'))}; const shown = g.url().replace(/\/$/, ''); await snap(`${label}-home`, g); x.plusIndexSearch = await visit(`${shown}/index/search`); x.plusSearch = await visit(`${shown}/search`); x.full = await visit(app.url('/index.php/index/search')); if (/Search/.test(x.full.h1 || '')) { const r = await search(g, {q: w}); await snap(`${label}-search`, g, true); x.found = brief(r); } return x; };
            o.site0 = one('select supported_locales, installed_locales from site');
            sql(app, `update site set supported_locales='["en"]', installed_locales='["en"]'`); o.oneLanguage = await look('one-language');
            sql(app, `update ${CT[0]} set enabled=0 where ${CT[1]}<>${A.id}`); o.oneContext = await look('one-context');
            sql(app, `update site set supported_locales='["fr_CA","en"]', installed_locales='["fr_CA","en"]'`); o.oneContextTwoLanguages = await look('one-context-two-languages');
        },
    };

    const failures = {};
    try {
        for (const x of ALL.filter((y) => PARTS.includes(y) && !(isOMP && ['dates', 'tz', 'years', 'versions'].includes(y)))) {
            part = x; o = {run: RUN, app: app.name, startedAt: new Date().toISOString()}; screens = {}; n = 0; asked.length = 0; bad.length = 0;
            try { await parts[x](); } catch (e) { o.FAILED = failures[x] = flat(e.stack || e.message, 900); await snap('FAILED', g, true); await snap('FAILED-signed-in', p); console.log(`[k3 ${RUN} ${app.name}] ${x} FAILED: ${flat(e.message, 400)}`); }
            o.asked = [...asked]; o.bad = [...bad]; o.endedAt = new Date().toISOString(); save(); console.log(`[k3 ${RUN} ${app.name}] ${x} done, ${o.endedAt.slice(11, 19)}`);
        }
        note(`K3 ${RUN} [${app.name}]: parts ${PARTS.join(',')}${Object.keys(failures).length ? `, stopped: ${Object.keys(failures).join(',')}` : ''}`);
    } finally {
        await v.close().catch(() => {}); await u.close().catch(() => {}); await http.dispose().catch(() => {}); srv.close(); fs.rmSync(files, {recursive: true, force: true});
    }
});
