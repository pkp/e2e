// U15 on stable-3_5_0, claim check, chunk K5: gates and side doors of the Search page.
// Spec: lines/stable-3_5_0/docs/specs/U15-search.md, Actors rows "Open the Search page" and "Open a found article", Fields row
// "Preprint server: search box", Rules 13, 14, 16, 17, Settings "The publishing mode", Cross-feature (dashboard box, header link,
// similar articles, Sections, Subscriptions, Appearance, Search Indexing), register A8, OJS3, OPS2, retired A12, A17, "Seen on the
// way", the Reference table; notes f, l, m, p, q, td9 (the subscription journal), td24, td25, td26, td27. Records only; the reader judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), one app per process, under the slot's lock:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U15-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U15-stable-3_5_0/K5/k5.js
// PART= a comma list (default all, in this order); every part seeds its own scratch context(s) and stands alone:
//   gate     {OJS} "Publishing Mode" set to the does-not-publish choice on screen (left unsaved once, saved, reloaded); the header link and
//            a search as a visitor, every default role, a user with no role and the Site Administrator; signing in from the Login page the
//            visitor is sent to; the site-wide page with a second journal as control; back to open access. {OPS} "Posting Mode" the same way,
//            the visitor's and a Reader's pages after it, the stored rows, the sentence's address. {OMP} the tabs, the visitor and a Reader.
//   refine   Rule 14: each address-only refinement against ten items that hold one word in ten different places; site-wide; as reader, manager
//   sort     Rule 14: each sort, both ways, by address, in a journal and site-wide; unknown sort and direction; popularity with 0, 1, 4 hits
//   paging   Rule 14: two results a page: "2" and "Search" pressed after a sort and after a refinement
//   similar  Rule 14: search/similarDocuments; {OJS} td27: "Recommend Similar Articles" off, then ticked on screen; the link at an article's foot
//   subs     {OJS} Rule 16: a subscription journal with a restricted and an open issue, as visitor, reader, subscriber, manager
//   archive  {OPS} Rule 17: the archive header on the home and Preprints pages: layout, names, Enter, Back, narrow, signed in, no categories
//   cross    dashboard box, Lists and Distribution tabs, listing pages without a search, addresses, the Subscription Manager's landing
// Facts: k5-<part>-<run>-<app>.json; a part's screens: k5-<part>-screens-<run>-<app>.json; pictures k5-<label>-….png.
// No other script or file is needed (the plugins grid is driven with this version's PluginsPages.js). Never in CI.
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, drainJobs, serverLog} =
    require('../../../probe');

const ALL = ['gate', 'refine', 'sort', 'paging', 'similar', 'subs', 'archive', 'cross'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const RUN = process.env.PROBE_RUN || 's0';
const T = 30_000;
const LINE = path.resolve(__dirname, '../../../../..');   // lines/stable-3_5_0
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);
const seen = new Set();
/** A made-up letters-only word, never the same twice. */
function word() {
    const pick = (s) => s[Math.floor(Math.random() * s.length)];
    for (;;) { let w = ''; for (let i = 0; i < 4; i++) w += pick('bcdfgklmnprstvz') + pick('aeiou'); w += pick('kmnptv'); if (!seen.has(w)) { seen.add(w); return w; } }
}

/** What a Search page (or whatever opened in its place) shows. */
const READ = () => {
    const t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
    const main = document.querySelector('.page_search') || document.querySelector('.pkp_structure_main') || document.body;
    const pag = main.querySelector('.cmp_pagination');
    const items = [...main.querySelectorAll('.search_results > li, .obj_monograph_summary')].map((li) => { const a = li.querySelector('.title a'); return {title: t(a), text: (li.innerText || '').replace(/\s+/g, ' ').trim(), href: a ? a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '') : null,
        icons: li.querySelectorAll('svg, .fa, img, [class*="lock"], [class*="restrict"], a.obj_galley_link').length}; });
    const val = (n) => { const e = main.querySelector(`[name="${n}"]`); return e ? e.value : null; };
    return {url: location.pathname + location.search + location.hash, title: document.title, h1: t(document.querySelector('.pkp_structure_main h1, h1')), n: items.length, items, box: val('query'), authors: val('authors'),
        notice: t(main.querySelector('.cmp_notification')), count: t(main.querySelector('.monograph_count')), info: pag ? (pag.innerText || '').replace(/\s+/g, ' ').trim() : null,
        next: pag ? [...pag.querySelectorAll('a')].map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''))[0] || null : null,
        body: (document.body.innerText || '').replace(/\s+/g, ' ').trim().length, main: (main.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 700),
        header: [...document.querySelectorAll('.pkp_structure_head a')].filter((a) => t(a) === 'Search').map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''))};
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const log = (...a) => console.log(`[k5 ${RUN} ${app.name}]`, ...a);
    const at = (c, p = '') => app.url(`/index.php/${c}${p}`);
    const VIEW = isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/';
    const FILE = isOPS ? 'preprint.html' : 'article.html';
    const PRE = isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]} : {};
    const ISS = isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {};
    const inIssue = isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {};
    const user = (t, k, role, givenName, familyName) => ({username: `${t}${k}`, roles: role ? [role] : ['reader'], givenName, familyName: familyName || 'Person'});
    let SCREENS = {}, V, v;

    const go = async (p, url) => { const r = await p.goto(url); await idle(p).catch(() => {}); return r ? r.status() : null; };
    const snap = async (name, p = v) => { const s = await screen(p); SCREENS[name] = s; return {...(await p.evaluate(READ)), notices: s.notices}; };
    const open = async (name, url, p = v) => { const status = await go(p, url); return {status, ...(await snap(name, p))}; };
    const nav = async (p, fn) => { await Promise.all([p.waitForNavigation({timeout: T}), fn()]); await idle(p).catch(() => {}); };
    const pageForm = (p) => (isOMP ? p.locator('.page_search form.pkp_search') : p.locator('.page_search form.cmp_form'));
    const press = async (p, q) => { const f = pageForm(p); if (q !== undefined) await f.locator('input[name="query"]').fill(q); await nav(p, () => f.locator('button[type="submit"]').click()); };
    const headerSearch = (p) => p.locator('.pkp_navigation_search_wrapper').getByRole('link', {name: 'Search', exact: true});
    const brief = (r) => ({url: r.url, status: r.status, h1: r.h1, n: r.n, titles: r.items.map((i) => i.title), notice: r.notice, count: r.count, info: r.info, box: r.box, body: r.body, ...(r.h1 === 'Search' ? {} : {main: r.main})});
    const as = async (u, fn, opts = {}) => { const B = await launch(app); try { if (u) await signIn(B.page, u, opts); await idle(B.page).catch(() => {}); return await fn(B.page); } finally { await B.close(); } };

    /** The queue is shared with other scripts of the fleet: wait until it is empty and every item given has its search rows. */
    async function drain(ids = []) {
        let left = null, rows = null;
        for (let i = 0; i < 8; i++) {
            const d = await drainJobs(app); left = Number(sql(app, 'select count(*) from jobs').trim());
            rows = ids.length ? Number(sql(app, `select count(distinct submission_id) from submission_search_objects where submission_id in (${ids.join(',')})`).trim()) : 0;
            if (left === 0 && rows === ids.length) return {rounds: i + 1, passes: d.passes, indexed: rows}; await sleep(3000);
        }
        log('drain: NOT settled', left, rows, ids.length); return {left, rows, of: ids.length};
    }
    const make = async (t, k, body) => { const r = await app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: `${t}a`, published: true, ...inIssue, ...body}); return {id: r.submissionId, pub: r.publicationId, title: body.title}; };

    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        const t0 = Date.now(), o = {run: RUN}; SCREENS = {}; V = await launch(app); v = V.page;
        try { await fn(o); log(name, 'ok', `${Math.round((Date.now() - t0) / 1000)}s`); } catch (e) { o.FAILED = String(e.stack || e).split('\n').slice(0, 7).join(' | '); log(name, 'FAILED', o.FAILED.slice(0, 900)); await shot(v, `k5-${name}-failed`).catch(() => {}); } finally { record(`k5-${name}`, o); record(`k5-${name}-screens`, SCREENS); await V.close(); }
    }

    // ================================================================ gate
    const NONE = {ojs: "OJS will not be used to publish the journal's contents online.", ops: "OPS will not be used to post the server's contents online."}[app.name];
    const accessForm = (p) => p.locator('form').filter({has: p.locator('input[name="publishingMode"]')});
    const radios = (p) => accessForm(p).evaluate((f) => ({groups: [...f.querySelectorAll('legend, .pkpFormFieldLabel')].map((e) => e.textContent.replace(/\s+/g, ' ').trim()), radios: [...f.querySelectorAll('input[type="radio"]')].map((r) => `${r.checked ? '[x]' : '[ ]'} ${r.name}: ${r.closest('label').textContent.replace(/\s+/g, ' ').trim()}`)}));
    const access = async (p, c) => { await p.goto('about:blank'); await go(p, at(c, '/management/settings/distribution')); const tabs = (await p.getByRole('tab').allInnerTexts()).map((x) => flat(x, 60)); await p.getByRole('tab', {name: 'Access', exact: true}).click(); await accessForm(p).waitFor({timeout: T}); await idle(p).catch(() => {}); return tabs; };
    const saveMode = async (p, label) => {
        await accessForm(p).getByRole('radio', {name: label, exact: true}).check(); const was = await radios(p);
        const r = p.waitForResponse((x) => /\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}); await accessForm(p).getByRole('button', {name: 'Save', exact: true}).click(); const x = await r; const j = await x.json().catch(() => null);
        await sleep(500); const said = flat(await accessForm(p).locator('[role="status"]').allInnerTexts().then((a) => a.join(' | ')), 200); const s = await screen(p);
        return {pressed: was.radios, sent: flat(x.request().postData(), 300), status: x.status(), answered: j && {has: 'publishingMode' in j, publishingMode: j.publishingMode, errors: j.error || null}, said, notices: s.notices, after: (await radios(p)).radios, screen: s};
    };

    await part('gate', async (o) => {
        const t = tag('u15vk5g'), w = word(), t2 = tag('u15vk5h'); Object.assign(o, {ctx: t, control: t2, word: w});
        const roles = isOJS ? ['manager', 'editor', 'productionEditor', 'sectionEditor', 'guestEditor', 'subscriptionManager', 'copyeditor', 'designer', 'funding', 'indexer', 'layoutEditor', 'marketing', 'proofreader', 'editorialBoardMember', 'reader', 'author', 'translator', 'externalReviewer']
            : isOPS ? ['manager', 'sectionEditor', 'editorialBoardMember', 'author', 'reader'] : ['manager', 'sectionEditor', 'copyeditor', 'author', 'externalReviewer', 'internalReviewer', 'reader'];
        await app.api.createContext({tag: t, context: {name: `K5 Gate ${t}`}, users: [...roles.map((r, i) => user(t, `u${i}`, r, 'Gil')), user(t, 'a', 'author', 'Ada')], ...ISS, ...PRE});
        await app.api.createContext({tag: t2, context: {name: `K5 Control ${t2}`}, users: [user(t2, 'a', 'author', 'Ada'), user(t2, 'x', 'reader', 'Xia')], ...ISS, ...PRE});
        const one = await make(t, 'i', {title: `The ${w} register`}), two = await make(t2, 'i', {title: `Second ${w} register`}); o.drain = await drain([one.id, two.id]);
        o.before = {visitor: brief(await open('before-visitor', at(t, `/search?query=${w}`))), site: brief(await open('before-site', app.url(`/index.php/index/search?query=${w}`)))};
        const visit = async (name, p = v) => { await go(p, at(t)); const l = headerSearch(p), links = await l.count(); await nav(p, () => l.click()); const r = await snap(name, p); const out = {links, landed: brief(r), notices: r.notices, main: r.h1 === 'Search' ? undefined : r.main, headerThere: r.header}; if (r.box !== null && r.h1 === 'Search') { await press(p, w); const s = await snap(`${name}-search`, p); out.search = brief(s); } return out; };
        const M = await launch(app); const m = M.page;
        try {
            await signIn(m, `${t}u0`, {contextPath: t});
            if (isOMP) {
                await go(m, at(t, '/management/settings/distribution')); o.tabs = (await m.getByRole('tab').allInnerTexts()).map((x) => flat(x, 60)); SCREENS.distribution = await screen(m);
                o.modeAnywhere = await m.locator('input[name="publishingMode"]').count();
            } else {
                o.tabs = await access(m, t); o.fresh = await radios(m); SCREENS['access-fresh'] = await screen(m); await shot(m, 'k5-gate-access-fresh');
                // chosen and not saved: another tab and back, then the page left
                await accessForm(m).getByRole('radio', {name: NONE, exact: true}).check(); await m.getByRole('tab', {name: 'License', exact: true}).click(); await sleep(400); await m.getByRole('tab', {name: 'Access', exact: true}).click(); await sleep(400); o.unsavedBackOnTab = (await radios(m)).radios;
                const asked = []; const h = (d) => { asked.push(`${d.type()}: ${d.message()}`); if (d.type() !== 'beforeunload') d.accept().catch(() => {}); }; m.on('dialog', h); await go(m, at(t, '/dashboard/editorial')); m.off('dialog', h); o.leavingAsked = asked;
                await access(m, t); o.unsavedAfterLeaving = (await radios(m)).radios; o.unsavedVisitor = brief(await open('unsaved-visitor', at(t, `/search?query=${w}`)));
                const s = await saveMode(m, NONE); SCREENS['access-saved'] = s.screen; delete s.screen; o.saved = s; await shot(m, 'k5-gate-access-saved');
                await access(m, t); o.afterReload = (await radios(m)).radios; SCREENS['access-reloaded'] = await screen(m); await shot(m, 'k5-gate-access-reloaded');
                o.rows = sql(app, `select setting_name, setting_value from ${app.contextTables.settings} where ${app.contextTables.id}=(select ${app.contextTables.id} from ${app.contextTables.table} where path='${t}') and setting_name in ('publishingMode','enableOai')`);
            }
        } finally { await M.close(); }
        o.visitor = await visit('visitor'); await shot(v, 'k5-gate-visitor'); o.visitorTyped = brief(await open('visitor-typed', at(t, `/search/search?query=${w}`)));
        o.site = brief(await open('site-none', app.url(`/index.php/index/search?query=${w}`))); o.sitePicker = await v.locator('select[name="searchJournal"] option').allInnerTexts().then((a) => a.map((x) => flat(x, 80)).filter((x) => x.includes(t) || x.includes(t2)));
        if (isOJS) {   // signing in on the Login page the visitor was sent to
            o.fromLogin = {}; for (const [k, i] of [['reader', roles.indexOf('reader')], ['manager', 0]]) o.fromLogin[k] = await as(null, async (p) => { await go(p, at(t)); await nav(p, () => headerSearch(p).click()); const f = p.locator('form#login'); await f.locator('input[name="username"]').fill(`${t}u${i}`); await f.locator('input[name="password"]').evaluate((e) => e.removeAttribute('maxlength')); await f.locator('input[name="password"]').fill(`${t}u${i}${t}u${i}`); await nav(p, () => f.getByRole('button', {name: 'Login', exact: true}).click()); const r = await snap(`from-login-${k}`, p); return {...brief(r), main: r.main}; });
        }
        o.roles = {};
        const people = [...roles.map((r, i) => [r, `${t}u${i}`, {contextPath: t}]), ['no role here', `${t2}x`, {contextPath: t2}], ['siteAdmin', 'admin', {}]];
        for (const [k, u, opt] of people) o.roles[k] = await as(u, async (p) => { const landed = rel(p.url()); const r = await visit(`role-${k}`, p); if (['reader', 'manager'].includes(k)) await shot(p, `k5-gate-role-${k}`); return {signedInAt: landed, ...r}; }, opt);
        if (isOPS) {
            o.sentence = await as(`${t}u${roles.indexOf('reader')}`, async (p) => { const r = await open('sentence', at(t, '/user/authorizationDenied?message=user.authorization.serverDoesNotPublish'), p); return {status: r.status, main: r.main}; }, {contextPath: t});
            const home = async (n) => { const r = await open(n, at(t)); return {boxes: await v.locator('.archiveHeader form.pkp_search').count(), url: r.url}; }; o.homeAfterSave = await home('home-after-save');
            sql(app, `insert into server_settings (server_id, locale, setting_name, setting_value) values ((select server_id from servers where path='${t}'), '', 'publishingMode', '2')`);   // the row the screen never writes
            o.rowInDatabase = {home: await home('home-row'), visitor: await visit('visitor-row'), reader: await as(`${t}u${roles.indexOf('reader')}`, (p) => visit('reader-row', p), {contextPath: t}), rows: sql(app, `select setting_name, setting_value from server_settings where setting_name='publishingMode' and server_id=(select server_id from servers where path='${t}')`)};
            sql(app, `delete from server_settings where setting_name='publishingMode' and server_id=(select server_id from servers where path='${t}')`);
        }
        if (isOJS) { await as(`${t}u0`, async (p) => { await access(p, t); const s = await saveMode(p, 'The journal will provide open access to its contents.'); delete s.screen; o.reopened = s; }, {contextPath: t}); o.visitorAfterOpen = await visit('visitor-open'); o.siteAfterOpen = brief(await open('site-open', app.url(`/index.php/index/search?query=${w}`))); }
    });

    // ================================================================ refine
    await part('refine', async (o) => {
        const t = tag('u15vk5r'), w = word(), g = 'scenario'; Object.assign(o, {ctx: t, word: w, galleyWord: g});
        await app.api.createContext({tag: t, context: {name: `K5 Refine ${t}`}, users: [user(t, 'a', 'author', 'Ada'), user(t, 'c', 'author', 'Cleo', cap(w)), user(t, 'm', 'manager', 'Mona'), user(t, 'r', 'reader', 'Rhea')], ...ISS, ...PRE});
        const html = isOMP ? {publicationFormats: [{name: 'HTML', file: FILE, genre: 'Book Manuscript'}]} : {galleys: [{label: 'HTML', locale: 'en', file: FILE}]};
        const I = {title: {title: `Title item ${w}`}, abstract: {title: 'Abstract item', abstract: `About ${w} only.`}, discipline: {title: 'Discipline item', disciplines: [w]}, subject: {title: 'Subject item', subjects: [w]}, keyword: {title: 'Keyword item', keywords: [w]},
            contributor: {title: 'Contributor item', submitter: `${t}c`}, galley: {title: 'Galley item', ...html}, galleyword: {title: `Galleyword ${g} item`}};
        o.items = {}; for (const [k, b] of Object.entries(I)) o.items[k] = await make(t, k, b);
        // "Type" and "Coverage" have no seed key: the row is written before the item is indexed; made again if another script's queue run came first
        for (const [k, code] of [['type', 32], ['coverage', 64]]) for (let i = 0; i < 5; i++) { const x = await make(t, `${k}${i}`, {title: `${cap(k)} item`}); sql(app, `insert into publication_settings (publication_id, locale, setting_name, setting_value) values (${x.pub}, 'en', '${k}', '${w}')`); await drain([x.id]);
            const n = Number(sql(app, `select count(*) from submission_search_objects o join submission_search_object_keywords k on k.object_id=o.object_id where o.submission_id=${x.id} and o.type=${code}`).trim()); if (n) { o.items[k] = x; break; } sql(app, `update publications set status=1 where publication_id=${x.pub}; update submissions set status=1 where submission_id=${x.id}`); }
        o.drain = await drain(Object.values(o.items).map((x) => x.id));
        const q = async (name, qs, {p = v, base = at(t, '/search')} = {}) => { const r = await open(name, `${base}?${qs}`, p); return {qs, status: r.status, titles: r.items.map((i) => i.title).sort(), info: r.info, count: r.count, notice: r.notice, box: r.box, authors: r.authors, body: r.body}; };
        o.box = {}; for (const [n, x] of [['word', w], ['galley word', g]]) { await go(v, at(t, '/search')); await press(v, x); const r = await snap(`box-${n}`); o.box[n] = {titles: r.items.map((i) => i.title).sort(), url: r.url}; }
        const F = ['title', 'abstract', 'authors', 'galleyFullText', 'suppFiles', 'discipline', 'subject', 'keyword', 'type', 'coverage', 'indexTerms'];
        o.word = {}; for (const f of F) o.word[f] = await q(`word-${f}`, `${f}=${w}`); await shot(v, 'k5-refine-last');
        o.galleyword = {}; for (const f of ['title', 'abstract', 'galleyFullText']) o.galleyword[f] = await q(`galleyword-${f}`, `${f}=${g}`);
        await go(v, at(t, `/search?title=${w}`)); await shot(v, 'k5-refine-title');
        o.joined = {}; for (const [k, qs] of Object.entries({'query and title': `query=item&title=${w}`, 'title and abstract': `title=${w}&abstract=${w}`, 'title two words': `title=${w}+title`, 'title two words, one elsewhere': `title=${w}+abstract`, 'title prefix': `title=${w.slice(0, 5)}*`, 'title with a date': `title=${w}&dateFromYear=2020`, 'simpleQuery': `simpleQuery=${w}&searchField=title`, 'on search/search': null})) o.joined[k] = qs ? await q(`joined-${k}`, qs) : await q(`joined-${k}`, `title=${w}`, {base: at(t, '/search/search')});
        o.site = {}; for (const f of ['query', 'title', 'subject', 'galleyFullText']) { const r = await q(`site-${f}`, `${f}=${f === 'galleyFullText' ? g : w}`, {base: app.url('/index.php/index/search')}); o.site[f] = {...r, titles: r.titles.length > 12 ? [`${r.titles.length} titles`] : r.titles}; }
        for (const [k, u] of [['reader', 'r'], ['manager', 'm']]) o[k] = await as(`${t}${u}`, async (p) => { const r = {}; for (const f of ['title', 'subject', 'type']) r[f] = await q(`${k}-${f}`, `${f}=${w}`, {p}); return r; }, {contextPath: t});
        // working the page after a refinement: the form's own button
        await go(v, at(t, `/search?title=${w}`)); await press(v); o.pressedAfterRefinement = brief(await snap('pressed-after'));
        await go(v, at(t, '/search')); o.controls = await pageForm(v).locator('input, select, button').evaluateAll((es) => es.map((e) => `${e.tagName.toLowerCase()} ${e.type} ${e.name}`)); o.formAction = rel(await pageForm(v).getAttribute('action'));
    });

    // ================================================================ sort
    const D = {a: ['banana', 'Zoe', 'Adams', '2024-03-01', 2, 0], b: ['Apple', 'Adam', 'Zulu', '2025-03-01', 1, 0], c: ['Cherry', 'maria', 'Ng', '2023-03-01', 3, 2], d: ['Émile', 'Bea', 'Old', '2022-03-01', 4, 0]};
    const USE = {a: [{daysAgo: 60, abstractViews: 9}, {daysAgo: 2, abstractViews: 1}], b: [{daysAgo: 2, abstractViews: 5}], c: [{daysAgo: 3, abstractViews: 3}]};
    await part('sort', async (o) => {
        const t = tag('u15vk5s'), t2 = tag('u15vk5t'), w = word(); Object.assign(o, {ctx: t, second: t2, word: w});
        const dates = {1: '2024-06-01', 2: '2023-01-01', 3: '2025-01-01', 4: '2022-01-01'};
        await app.api.createContext({tag: t, context: {name: `Zebra ${t}`}, users: Object.entries(D).map(([k, x]) => user(t, k, 'author', x[1], x[2])), ...PRE, ...(isOJS ? {issues: [1, 2, 3, 4].map((n) => ({volume: 1, number: n, year: 2020, published: true, datePublished: dates[n]}))} : {})});
        await app.api.createContext({tag: t2, context: {name: `Aardvark ${t2}`}, users: [user(t2, 'a', 'author', 'Noor', 'Mid')], ...PRE, ...ISS});
        const ids = []; for (const [k, x] of Object.entries(D)) ids.push((await make(t, k, {submitter: `${t}${k}`, title: `${x[0]} ${w}`, datePublished: x[3], ...(isOJS ? {issue: {volume: 1, number: x[4], year: 2020}} : {}), ...(x[5] ? {abstract: `More ${Array(x[5]).fill(w).join(' and ')} here.`} : {}), ...(USE[k] ? {usage: USE[k]} : {})})).id);
        ids.push((await make(t2, 'e', {title: `Damson ${w}`, datePublished: '2021-03-01'})).id); o.drain = await drain(ids);
        o.stored = sql(app, `select p.submission_id, p.date_published${isOJS ? ', i.date_published' : ''} from publications p ${isOJS ? 'join issues i on i.issue_id=p.issue_id' : ''} where p.submission_id in (${ids.join(',')}) order by 1`); o.metrics = sql(app, `select submission_id, date, sum(metric) from metrics_submission where submission_id in (${ids.join(',')}) group by 1,2 order by 1,2`);
        const mark = serverLog(app), from = mark.mark();
        const run = async (name, base, qs) => { const r = await open(name, `${base}?query=${w}${qs}`); return {status: r.status, order: r.items.map((i) => (i.title || '').split(' ')[0]), n: r.n, count: r.count, h1: r.h1, body: r.body, ...(r.n ? {} : {main: r.main, notice: r.notice})}; };
        const KEYS = ['score', 'authors', 'title', 'publicationDate', 'popularityAll', 'popularityMonth', 'issuePublicationDate', 'journalTitle', 'serverTitle', 'pressTitle', 'nonsense'];
        for (const [where, base] of [['inside', at(t, '/search')], ['site', app.url('/index.php/index/search')]]) { o[where] = {'no sort': await run(`${where}-plain`, base, ''), 'direction asc alone': await run(`${where}-asc-alone`, base, '&orderDir=asc'), 'direction nonsense': await run(`${where}-dir-nonsense`, base, '&orderBy=title&orderDir=sideways')};
            for (const k of KEYS) for (const d of ['', 'asc', 'desc']) o[where][`${k} ${d || '-'}`] = await run(`${where}-${k}-${d || 'none'}`, base, `&orderBy=${k}${d ? `&orderDir=${d}` : ''}`); }
        await go(v, at(t, `/search?query=${w}&orderBy=popularityAll`)); await shot(v, 'k5-sort-popularity');
        o.fewHits = {}; for (const k of ['popularityAll', 'popularityMonth']) { for (const [n, q] of [['one', `cherry+${w}`], ['none', word()], ['two', `${w}+-cherry+-banana`]]) { const r = await open(`few-${k}-${n}`, at(t, `/search?query=${q}&orderBy=${k}`)); o.fewHits[`${k} ${n}`] = {status: r.status, n: r.n, count: r.count, notice: r.notice, body: r.body, main: r.main.slice(0, 200)}; } const b = await open(`few-${k}-bare`, at(t, `/search?orderBy=${k}`)); o.fewHits[`${k} bare`] = {status: b.status, n: b.n, count: b.count, notice: b.notice, body: b.body, main: b.main.slice(0, 200)}; }
        for (const [n, u] of [['site none', `query=${word()}&orderBy=popularityAll`], ['site bare', 'orderBy=popularityAll']]) { const r = await open(`few-${n}`, app.url(`/index.php/index/search?${u}`)); o.fewHits[n] = {status: r.status, n: r.n, body: r.body}; }
        o.log = [...new Set(mark.since(from, {only: `/${t}/`}).map((x) => String(x).replace(/^\[[^\]]*\] /, '').slice(0, 300)).filter((x) => x.startsWith('PHP')))].slice(0, 6);
        o.sortShown = (await open('sorted-by-title', at(t, `/search?query=${w}&orderBy=title&orderDir=asc`))).main;
    });

    // ================================================================ paging
    await part('paging', async (o) => {
        const t = tag('u15vk5p'), w = word(); Object.assign(o, {ctx: t, word: w});
        await app.api.createContext({tag: t, itemsPerPage: 2, context: {name: `K5 Paging ${t}`}, users: [user(t, 'a', 'author', 'Ada')], ...ISS, ...PRE});
        const ids = []; for (const [k, b] of Object.entries({c: {title: `Cherry ${w}`}, a: {title: `Apple ${w}`}, b: {title: `Banana ${w}`}, d: {title: 'Damson', abstract: `Some ${w} words.`}, e: {title: 'Elder', abstract: `Some ${w} words.`}})) ids.push((await make(t, k, b)).id); o.drain = await drain(ids);
        const turn = async (name, qs) => { const p1 = await open(`${name}-1`, at(t, `/search?${qs}`)); const typed = await open(`${name}-typed2`, at(t, `/search?${qs}&searchPage=2`)); await go(v, at(t, `/search?${qs}`)); const l = v.locator('.cmp_pagination').getByRole('link', {name: '2', exact: true}); const has = await l.count(); let p2 = null; if (has) { await nav(v, () => l.click()); p2 = await snap(`${name}-2`); } return {qs, one: brief(p1), typedTwo: brief(typed), pressedTwo: p2 && brief(p2)}; };
        o.plain = await turn('plain', `query=${w}`); o.sort = await turn('sort', `query=${w}&orderBy=title&orderDir=asc`); o.date = await turn('date', `query=${w}&orderBy=publicationDate&orderDir=asc`); o.unknown = await turn('unknown', `query=${w}&orderBy=nonsense`);
        if (!isOMP) { o.title = await turn('title', `title=${w}`); o.both = await turn('both', `query=${w}&title=${w}`); }
        await go(v, at(t, `/search?query=${w}&orderBy=title&orderDir=asc`)); await press(v); o.pressedAfterSort = brief(await snap('pressed-after-sort'));
    });

    // ================================================================ similar
    await part('similar', async (o) => {
        const t = tag('u15vk5m'), [k1, k2, solo, fr] = [word(), word(), word(), word()]; Object.assign(o, {ctx: t, words: {k1, k2, solo, fr}});
        await app.api.createContext({tag: t, context: {name: `K5 Similar ${t}`, supportedFormLocales: ['en', 'fr_CA'], supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, users: [user(t, 'a', 'author', 'Ada'), user(t, 'm', 'manager', 'Mona')], ...ISS, ...PRE});
        const I = o.items = {one: await make(t, 'one', {title: 'First alike', keywords: [`${k1} wind`, k2]}), two: await make(t, 'two', {title: 'Second alike', keywords: [`${k1} wind`, k2]}), half: await make(t, 'half', {title: 'Half alike', keywords: [k2]}), solo: await make(t, 'solo', {title: 'Alone', keywords: [solo]}), none: await make(t, 'none', {title: 'Without keywords'}),
            waiting: await make(t, 'wait', {title: 'Waiting alike', keywords: [`${k1} wind`, k2], published: false, ...(isOJS ? {issue: undefined} : {})})};
        if (!isOMP) I.two_languages = await make(t, 'fr', {title: 'Two languages', keywords: {en: [k2], fr_CA: [fr]}});
        o.drain = await drain(Object.entries(I).filter(([k]) => k !== 'waiting').map(([, x]) => x.id));
        const P = isOPS ? 'preprintId' : 'articleId', mark = serverLog(app), from = mark.mark();
        o.address = {}; for (const [k, qs] of [...Object.entries(I).map(([k, x]) => [k, `?${P}=${x.id}`]), ['no number', ''], ['a word', `?${P}=abc`], ['unknown number', `?${P}=99999999`]]) { const r = await open(`address-${k}`, at(t, `/search/similarDocuments${qs}`)); o.address[k] = {...brief(r), main: r.n ? undefined : r.main.slice(0, 300)}; if (k === 'one') await shot(v, 'k5-similar-address'); }
        { const r = await open('address-site', app.url(`/index.php/index/search/similarDocuments?${P}=${I.one.id}`)); o.address['site-wide'] = {...brief(r), titles: r.n > 12 ? r.n : r.items.map((i) => i.title)}; }
        o.log = mark.since(from, {only: `/${t}/`}).map((x) => String(x).slice(0, 400)).slice(0, 6);
        const foot = async (name, id, p = v) => { const status = await go(p, at(t, `${VIEW}${id}`)); SCREENS[name] = await screen(p); return p.evaluate((st) => { const f = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null); const s = document.querySelector('#articlesBySimilarityList'); const entry = document.querySelector('.pkp_structure_main .page'); return {status: st, section: f(s), last: s ? f(s.lastElementChild) : null, link: s ? [...s.querySelectorAll('#articlesBySimilaritySearch a')].map((a) => [f(a), a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')]) : [], below: s && entry ? entry.contains(s) && s === [...entry.querySelectorAll('*')].filter((e) => e.parentElement === s.parentElement).pop() : null, anySearch: [...document.querySelectorAll('.pkp_structure_main a[href*="/search"]')].map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''))}; }, status); };
        o.footOff = await foot('foot-off-one', I.one.id);
        const {WebsitePluginsPage} = require(path.join(LINE, 'shared/playwright/pages/PluginsPages.js'));
        await as(`${t}m`, async (p) => {
            const g = new WebsitePluginsPage(p, t); await g.goto(); const list = g.list || g.installed || g; await idle(p).catch(() => {}); SCREENS.plugins = await screen(p);
            const names = await p.locator('tr.gridRow[id*="-row-"]').evaluateAll((rs) => rs.map((r) => ({id: r.id.replace(/^.*-row-/, ''), name: (r.querySelector('td .label') || r).textContent.replace(/\s+/g, ' ').trim().slice(0, 80), on: (r.querySelector('input[type=checkbox]') || {}).checked}))); o.recommendRows = names.filter((x) => /recommend|similar/i.test(`${x.id} ${x.name}`)); o.pluginCount = names.length;
            if (isOJS) { const r = await list.tick('recommendbysimilarityplugin'); await sleep(400); const s = await screen(p); o.ticked = {status: r.status(), notices: s.notices}; }
        }, {contextPath: t});
        if (isOJS) {
            o.foot = {}; for (const k of ['one', 'half', 'solo', 'none', 'two_languages']) o.foot[k] = await foot(`foot-${k}`, I[k].id);
            await go(v, at(t, `${VIEW}${I.one.id}`)); await shot(v, 'k5-similar-foot'); const l = v.locator('#articlesBySimilaritySearch a'); await loc(v, 'landing page: the "advanced similarity search" link', l);
            if (await l.count()) { await nav(v, () => l.click()); o.pressed = brief(await snap('foot-pressed')); await shot(v, 'k5-similar-pressed'); }
            await go(v, at(t, `${VIEW}${I.two_languages.id}`)); if (await l.count()) { await nav(v, () => l.click()); o.pressedTwoLanguages = brief(await snap('foot-pressed-fr')); }
        }
    });

    // ================================================================ subs
    if (isOJS) await part('subs', async (o) => {
        const t = tag('u15vk5b'), w = word(); Object.assign(o, {ctx: t, word: w});
        await app.api.createContext({tag: t, context: {name: `K5 Subs ${t}`}, publishingMode: 'subscription', users: [user(t, 'a', 'author', 'Ada'), user(t, 'm', 'manager', 'Mona'), user(t, 'r', 'reader', 'Rhea'), user(t, 's', 'reader', 'Suki')],
            issues: [{volume: 1, number: 1, year: 2026, published: true, accessStatus: 'subscription'}, {volume: 1, number: 2, year: 2026, published: true, accessStatus: 'open'}],
            subscriptionTypes: [{name: 'Yearly', cost: 10, currency: 'USD', duration: 12}], subscriptions: [{user: `${t}s`, type: 'Yearly'}]});
        const g = {galleys: [{label: 'PDF', locale: 'en', file: 'article.pdf'}]};
        const R = await make(t, 'r1', {title: `Restricted ${w} essay`, issue: {volume: 1, number: 1, year: 2026}, ...g}), O = await make(t, 'o1', {title: `Open ${w} essay`, issue: {volume: 1, number: 2, year: 2026}, ...g}); o.drain = await drain([R.id, O.id]);
        o.issues = sql(app, `select number, access_status, published from issues where journal_id=(select journal_id from journals where path='${t}') order by number`);
        const walk = async (k, p) => { const out = {}; await go(p, at(t, '/search')); await press(p, w); const r = await snap(`${k}-results`, p); out.items = r.items; out.info = r.info; await shot(p, `k5-subs-${k}`);
            for (const x of ['Restricted', 'Open']) { await go(p, at(t, `/search?query=${w}`)); await nav(p, () => p.locator('.search_results .title a').filter({hasText: x}).click()); const s = await screen(p); SCREENS[`${k}-${x}`] = s; const a = p.locator('.galleys_links a.obj_galley_link').first(); const L = out[x] = {landed: rel(p.url()), h1: flat(await p.locator('h1').first().innerText()), galley: flat(await a.innerText().catch(() => null)), cls: await a.getAttribute('class').catch(() => null)};
                if (await a.count()) { await nav(p, () => a.click()).catch((e) => { L.press = flat(e.message, 100); }); L.galleyOpens = rel(p.url()); L.galleyHeading = flat(await p.locator('h1').first().innerText({timeout: 3000}).catch(() => null), 100); } } return out; };
        o.visitor = await walk('visitor', v); for (const [k, u] of [['reader', 'r'], ['subscriber', 's'], ['manager', 'm']]) o[k] = await as(`${t}${u}`, (p) => walk(k, p), {contextPath: t});
        const s = await open('site', app.url(`/index.php/index/search?query=${w}`)); o.site = s.items;
    });

    // ================================================================ archive
    if (isOPS) await part('archive', async (o) => {
        const t = tag('u15vk5a'), t0 = tag('u15vk5e'), w = word(); Object.assign(o, {ctx: t, noCategories: t0, word: w});
        const people = [user(t, 'a', 'author', 'Ada'), user(t, 'm', 'manager', 'Mona'), user(t, 's', 'sectionEditor', 'Sena'), user(t, 'r', 'reader', 'Rhea')];
        await app.api.createContext({tag: t, itemsPerPage: 2, context: {name: `K5 Archive ${t}`}, users: people, categories: [{path: 'applied', title: 'Applied Science', children: [{path: 'computer', title: 'Computer Science'}]}, {path: 'social', title: 'Social Sciences'}], ...PRE});
        await app.api.createContext({tag: t0, context: {name: `K5 Bare ${t0}`}, users: [user(t0, 'a', 'author', 'Ada')], ...PRE});
        const ids = []; for (const i of [1, 2, 3]) ids.push((await make(t, `i${i}`, {title: `Item ${i} ${i < 3 ? w : 'other'}`, datePublished: `2024-0${i}-01`})).id); o.drain = await drain(ids);
        const LAYOUT = () => { const hd = document.querySelector('.archiveHeader'); if (!hd) return {there: false, forms: document.querySelectorAll('input[name="query"]').length}; const t = (e) => e.textContent.replace(/\s+/g, ' ').trim(); const b = (e) => { const r = e.getBoundingClientRect(); return {x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height), mid: Math.round(r.x + r.width / 2)}; };
            const f = hd.querySelector('form'), i = f && f.querySelector('input[name="query"]'), bt = f && f.querySelector('button'); const li = [...hd.querySelectorAll('.categories_listing li')]; const lb = li.map(b);
            return {there: true, headers: document.querySelectorAll('.archiveHeader').length, background: getComputedStyle(hd).backgroundColor, page: getComputedStyle(document.body).backgroundColor, panel: b(hd), text: hd.innerText.replace(/\n+/g, ' | ').trim(), form: f && {role: f.getAttribute('role'), aria: f.getAttribute('aria-label'), action: f.getAttribute('action').replace(/^https?:\/\/[^/]+/, ''), method: f.method}, box: i && {...b(i), value: i.value, placeholder: i.getAttribute('placeholder'), title: i.title, aria: i.getAttribute('aria-label'), labels: i.labels.length}, button: bt && {...b(bt), text: t(bt)},
                together: i && bt ? {left: Math.round(i.getBoundingClientRect().x), right: Math.round(bt.getBoundingClientRect().right), mid: Math.round((i.getBoundingClientRect().x + bt.getBoundingClientRect().right) / 2)} : null, categories: li.map((x, n) => ({text: t(x), href: x.querySelector('a').getAttribute('href').replace(/^https?:\/\/[^/]+/, ''), ...lb[n]})), categoriesMid: lb.length ? Math.round((lb[0].x + lb[lb.length - 1].x + lb[lb.length - 1].w) / 2) : null,
                first: (() => { const m = document.querySelector('.pkp_structure_main'); return [...m.querySelectorAll('h1, h2, .archiveHeader, .obj_preprint_summary')].slice(0, 5).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} ${t(e).slice(0, 30)}`); })()}; };
        const F = (p) => p.locator('.archiveHeader form.pkp_search'), box = (p) => F(p).locator('input[name="query"]');
        o.pages = {}; for (const [k, u] of Object.entries({home: at(t), homeIndex: at(t, '/index'), preprints: at(t, '/preprints'), preprints2: at(t, '/preprints/index/2'), category: at(t, '/preprints/category/applied'), section: at(t, '/preprints/section/preprints'), landing: at(t, `${VIEW}${ids[0]}`), about: at(t, '/about'), search: at(t, '/search'), 'no categories home': at(t0), 'no categories preprints': at(t0, '/preprints'), 'site home': app.url('/index.php/index')})) { const r = await open(`page-${k}`, u); o.pages[k] = {status: r.status, h1: r.h1, ...(await v.evaluate(LAYOUT))}; if (['home', 'preprints', 'no categories home'].includes(k)) await shot(v, `k5-archive-${k.replace(/ /g, '-')}`); }
        await go(v, at(t)); await loc(v, 'OPS archive header: the box', box(v)); await loc(v, 'OPS archive header: "Search"', F(v).getByRole('button', {name: 'Search', exact: true})); o.aria = await v.locator('.archiveHeader').ariaSnapshot();
        const use = async (name, url, how, text = w, p = v) => { const r = {}; await go(p, url); r.empty = await box(p).inputValue(); await box(p).fill(text); await nav(p, () => (how === 'enter' ? box(p).press('Enter') : F(p).getByRole('button', {name: 'Search', exact: true}).click())); r.after = brief(await snap(`use-${name}`, p));
            await p.goBack(); await idle(p).catch(() => {}); r.back = {url: rel(p.url()), box: await box(p).inputValue()}; await p.reload(); await idle(p).catch(() => {}); r.reloaded = await box(p).inputValue(); await go(p, url); r.afresh = await box(p).inputValue(); return r; };
        o.menu = await v.locator('#navigationPrimary a').evaluateAll((as) => as.map((a) => `${a.textContent.trim()} -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`));
        o.use = {home: await use('home', at(t), 'button'), preprints: await use('preprints', at(t, '/preprints'), 'button'), enter: await use('enter', at(t), 'enter'), blank: await use('blank', at(t), 'button', ''), spaces: await use('spaces', at(t), 'button', '   '), none: await use('none', at(t), 'button', word())}; await shot(v, 'k5-archive-after');
        { await go(v, at(t)); await box(v).fill(w); await nav(v, () => F(v).getByRole('button', {name: 'Search', exact: true}).click()); await nav(v, () => v.locator('.pkp_site_name a').first().click()); o.homeByLink = {url: rel(v.url()), box: await box(v).inputValue()}; }
        const t12 = tag('u15vk5w'); await app.api.createContext({tag: t12, context: {name: `K5 Many ${t12}`}, users: [user(t12, 'a', 'author', 'Ada')], categories: ['Agriculture', 'Applied Science', 'Archaeology', 'Biology and Medicine', 'Chemistry', 'Earth Sciences', 'Economics', 'History', 'Law and Criminology', 'Mathematics', 'Philosophy', 'Social Sciences'].map((x, i) => ({path: `c${i}`, title: x})), ...PRE});   // twelve categories: the other end of "a line below"
        const wide = () => v.evaluate(() => ({pageScroll: document.documentElement.scrollWidth, window: innerWidth})); await go(v, at(t12)); o.manyCategories = {...(await v.evaluate(LAYOUT)), ...(await wide())}; await shot(v, 'k5-archive-many');
        await v.setViewportSize({width: 390, height: 800}); await go(v, at(t12)); o.manyNarrow = {...(await v.evaluate(LAYOUT)), ...(await wide())}; await shot(v, 'k5-archive-many-narrow'); await go(v, at(t)); o.narrow = await v.evaluate(LAYOUT); await shot(v, 'k5-archive-narrow'); await v.setViewportSize({width: 1280, height: 900});
        o.signedIn = {}; for (const [k, u] of [['reader', 'r'], ['author', 'a'], ['moderator', 's'], ['manager', 'm']]) o.signedIn[k] = await as(`${t}${u}`, async (p) => ({preprints: await use(`as-${k}`, at(t, '/preprints'), 'button', w, p), layout: await p.evaluate(LAYOUT)}), {contextPath: t});
    });

    // ================================================================ cross
    await part('cross', async (o) => {
        const t = tag('u15vk5x'), w = word(), wp = word(); Object.assign(o, {ctx: t, waitingWord: w, publishedWord: wp});
        await app.api.createContext({tag: t, context: {name: `K5 Cross ${t}`}, users: [user(t, 'a', 'author', 'Ada'), user(t, 'm', 'manager', 'Mona'), ...(isOJS ? [user(t, 'u', 'subscriptionManager', 'Uma')] : [])], categories: [{path: 'applied', title: 'Applied Science'}], ...ISS, ...PRE, ...(isOMP ? {series: [{path: 'k5ser', title: 'K5 Series'}]} : {})});
        const W = await make(t, 'w', {title: `Waiting ${w} item`, published: false, ...(isOJS ? {issue: undefined} : {})}), P = await make(t, 'p', {title: `Published ${wp} item`, ...(isOMP ? {series: 'k5ser'} : {})}); o.drain = await drain([P.id]);
        const SEARCHES = () => [...document.querySelectorAll('input[type="search"], input[name="query"], form[role="search"]')].map((e) => `${e.tagName.toLowerCase()} ${e.getAttribute('name') || ''} ${e.getAttribute('aria-label') || ''}`);
        const LINKS = () => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')).filter((h) => /search/i.test(h));
        o.listings = {}; for (const [k, u] of Object.entries({home: '', category: isOPS ? '/preprints/category/applied' : '/catalog/category/applied', landing: `${VIEW}${P.id}`, ...(isOJS ? {archive: '/issue/archive', current: '/issue/current'} : isOMP ? {catalog: '/catalog', series: '/catalog/series/k5ser'} : {section: '/preprints/section/preprints', preprints: '/preprints'})})) { const r = await open(`listing-${k}`, at(t, u)); o.listings[k] = {status: r.status, h1: r.h1, boxes: await v.evaluate(SEARCHES), links: await v.evaluate(LINKS)}; }
        o.addresses = {}; for (const [k, u] of Object.entries({'/search': at(t, `/search?query=${wp}`), '/search/index': at(t, `/search/index?query=${wp}`), '/search/search': at(t, `/search/search?query=${wp}`), '/en/search': at(t, `/en/search?query=${wp}`), 'index/search': app.url(`/index.php/index/search?query=${wp}`), 'index/en/search': app.url(`/index.php/index/en/search?query=${wp}`), 'without index.php': app.url(`/${t}/search?query=${wp}`), 'similarDocuments bare': at(t, '/search/similarDocuments')})) { const r = await open(`address-${k.replace(/\//g, '_')}`, u); const f = pageForm(v); const has = await f.count(); let pressed = null; if (has) { const action = rel(await f.getAttribute('action')), method = await f.getAttribute('method'); await press(v, wp); pressed = {action, method, to: rel(v.url()), n: (await v.evaluate(READ)).n}; } o.addresses[k] = {status: r.status, url: r.url, h1: r.h1, n: r.n, links: (await v.evaluate(LINKS)).filter((h) => /similar/i.test(h)), pressed}; }
        await as(`${t}m`, async (p) => {
            await go(p, at(t, isOPS ? '/dashboard/editorial?currentViewId=active' : '/dashboard/editorial?currentViewId=active')); const b = p.locator('input[type="search"]').first(); o.dash = {box: await b.evaluate((e) => ({placeholder: e.placeholder, aria: e.getAttribute('aria-label'), label: e.labels && e.labels[0] ? e.labels[0].textContent.trim() : null})).catch((e) => flat(e.message, 200))};
            for (const [k, x] of [['waiting', w], ['published', wp], ['nothing', word()]]) { await b.fill(''); await b.fill(x); await b.press('Enter'); await sleep(1200); await idle(p).catch(() => {}); const s = await screen(p); SCREENS[`dash-${k}`] = s; o.dash[k] = {waitingRow: flat(s.text.main, 20000).includes(`Waiting ${w}`), publishedRow: flat(s.text.main, 20000).includes(`Published ${wp}`), url: rel(p.url())}; }
            await go(p, at(t, '/dashboard/editorial?currentViewId=published')); await b.fill(wp); await b.press('Enter'); await sleep(1200); await idle(p).catch(() => {}); o.dash.publishedView = {publishedRow: flat((await screen(p)).text.main, 20000).includes(`Published ${wp}`)};
            await go(p, at(t, '/management/settings/distribution')); o.distributionTabs = (await p.getByRole('tab').allInnerTexts()).map((x) => flat(x, 60)); await p.getByRole('tab', {name: 'Search Indexing', exact: true}).click(); await sleep(500); const s = await screen(p); SCREENS['search-indexing'] = s; o.searchIndexing = flat(await p.locator('[role="tabpanel"]:visible').first().innerText(), 700);
            await go(p, at(t, '/management/settings/website')); await p.locator('#setup-button').click(); await p.locator('#lists-button').click(); await p.locator('input[name="itemsPerPage"]').waitFor({timeout: T}); SCREENS.lists = await screen(p); o.lists = {itemsPerPage: await p.locator('input[name="itemsPerPage"]').inputValue(), tabs: (await p.getByRole('tab').allInnerTexts()).map((x) => flat(x, 40))};
        }, {contextPath: t});
        o.searchPage = {waiting: brief(await open('sp-waiting', at(t, `/search?query=${w}`))), published: brief(await open('sp-published', at(t, `/search?query=${wp}`)))};
        if (isOJS) { o.subscriptionManager = {}; for (const [k, opt] of [['journal login page', {contextPath: t}], ['site login page', {}]]) o.subscriptionManager[k] = await as(`${t}u`, async (p) => { const r = await snap(`subman-${k}`, p); if (k.startsWith('journal')) await shot(p, 'k5-subscription-manager'); const d = {url: r.url, main: r.main, h1: r.h1}; await go(p, at(t, '/dashboard/editorial')); d.dashboardTyped = rel(p.url()); await go(p, at(t, '/payments')); d.paymentsTyped = rel(p.url()); return d; }, opt); }
    });
});
