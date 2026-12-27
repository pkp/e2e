// U15 on stable-3_5_0, claim check, chunk K1: the Search page and its results (form, labels, the bare page, what a
// result shows, counts, paging, "Items per page", every level signed in, nothing written, sign-in to view the site).
// Spec: lines/stable-3_5_0/docs/specs/U15-search.md, Purpose, Actors (search row), Fields (box, button, press box),
// Rules 1, 5, 6, 7, 8, 15, Side effects bullet 1, Settings "Items per page" and "Requiring sign-in"; register A13,
// OJS1, OPS1, OMP2, retired A6, A21; notes td1, td8, td9 (not the subscription journal), td10, td11.
// Records only; the reader judges.
//
// Run twice per app (PROBE_RUN=s1, then s2), one app per process, under the slot's lock:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U15-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 \
//     bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U15-stable-3_5_0/K1/k1.js
// PART= a comma list (default all, in this order; a later part alone reuses outFile('k1-state.json') of its run):
//   seed     the scratch context: one full item (subtitle, cover, keywords, galley or format, series position, two
//            more contributors, OJS pages, OPS a second posted version and downloads), two items sharing a word with an
//            unpublished and an incomplete sibling, thirty items sharing a word (dates, two authors)
//   chrome   Rule 1: the header link on every reader page, the site's pages, the dashboards; the frame of the page
//   form     the form's labels, names and hints; the bare page, empty, spaces, a date alone, an author alone; Enter; reload; the
//            address opened by another visitor; a narrow window
//   result   Rule 6: one result's parts in order, the title opened, Back; the same on the site-wide page
//   counts   Rule 7: one, two and no hits; "Search again"; typed quotes and signs
//   paging   Rule 8 and A13: thirty hits, the filters kept, a sort in the address, page numbers 9, abc, 0, -1, 2x, 1.5
//   roles    Rule 15: every level signed in against the visitor
//   writes   Side effects: every table's content before and after searches, on an ownServer()
//   restrict Settings: "Users must be registered and log in to view the … site" ticked on screen
//   lists    Settings: "Items per page" on screen (default, emptied, 2), left unsaved once; the visitor's paging at 2; "Page links" at 3
//   toc      {OJS OPS} a section that omits its authors' names (set in the database), listing against result
//   words    Purpose: one item of its own context found by a word of its title, abstract, keyword, contributor and HTML file,
//            before its publication (never), after it, and after it is unpublished
// No other script or file is needed. Never in CI.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, drainJobs, outFile, ownServer, usageLog} =
    require('../../../probe');

const ALL = ['seed', 'chrome', 'form', 'result', 'counts', 'paging', 'roles', 'writes', 'restrict', 'lists', 'toc', 'words'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const RUN = process.env.PROBE_RUN || 's1';
const T = 30_000;
const LINE = path.resolve(__dirname, '../../../../..');   // lines/stable-3_5_0
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

/** Made-up letters-only words of one length, none a stem of another. */
function words(n) {
    const pick = (s) => s[Math.floor(Math.random() * s.length)];
    const out = new Set();
    while (out.size < n) {
        let w = '';
        for (let i = 0; i < 4; i++) w += pick('bcdfgklmnprstvz') + pick('aeiou');
        out.add(w + pick('kmnptv'));
    }
    return [...out];
}
const cap = (w) => w.charAt(0).toUpperCase() + w.slice(1);

/** Everything a Search page shows, read in the browser. */
const READ = () => {
    const t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
    const hidden = (e) => {
        const c = getComputedStyle(e), b = e.getBoundingClientRect();
        return c.display === 'none' || c.visibility === 'hidden' || b.width <= 1 || b.height <= 1 || /rect\(/.test(c.clip) || (c.clipPath && c.clipPath !== 'none');
    };
    const main = document.querySelector('.page_search') || document.querySelector('.pkp_structure_main') || document.body;
    const items = [...main.querySelectorAll('.search_results > li, .obj_monograph_summary')].map((li) => {
        const a = li.querySelector('.title a');
        const parts = [...li.querySelectorAll('.cover, .seriesPosition, .title, .subtitle, .authors, .author, .pages, .keywords, .published, .date, .details, .doi, .galleys_links')]
            .map((e) => `${e.className.split(' ')[0]}: ${e.classList.contains('cover') ? `[img alt="${e.querySelector('img') && e.querySelector('img').alt}" src=${((e.querySelector('img') || {}).src || '').replace(/^.*\//, '').replace(/\?.*$/, '')} shown=${(e.querySelector('img') || {}).naturalWidth > 0}]` : t(e)}`);
        const row = li.closest('.row');
        return {title: t(a), href: a ? a.getAttribute('href') : null, parts, text: (li.innerText || '').replace(/\s+/g, ' ').trim(),
            galleyLinks: li.querySelectorAll('.galleys_links a, a.obj_galley_link').length,
            row: row ? [...main.querySelectorAll('.cmp_monographs_list > .row')].indexOf(row) : null, x: Math.round(li.getBoundingClientRect().x), y: Math.round(li.getBoundingClientRect().y)};
    });
    const pag = main.querySelector('.cmp_pagination');
    const st = [...main.querySelectorAll('[role="status"]')].map((e) => ({text: t(e), cls: e.className, hidden: hidden(e), beforeResults: !!(main.querySelector('.search_results, .cmp_monographs_list') && e.compareDocumentPosition(main.querySelector('ul.search_results, .cmp_monographs_list') || e) & 4)}));
    const sel = (s) => (s.selectedIndex < 0 ? null : s.options[s.selectedIndex].text.trim());
    const kids = [...main.children].map((e) => `${e.tagName.toLowerCase()}${e.className ? '.' + String(e.className).split(' ')[0] : ''}${hidden(e) ? ' (hidden)' : ''}`);
    return {
        url: location.pathname + location.search + location.hash, title: document.title, h1: t(main.querySelector('h1')),
        crumbs: t(document.querySelector('.cmp_breadcrumbs')), order: kids,
        box: [...document.querySelectorAll('input[name="query"]')].map((i) => i.value), authors: (document.querySelector('input[name="authors"]') || {}).value ?? null,
        n: items.length, items, status: st, notice: t(main.querySelector('.cmp_notification')),
        count: t(main.querySelector('.monograph_count')), sentence: t(main.querySelector('div.search_results')),
        info: pag ? (pag.innerText || '').replace(/\s+/g, ' ').trim() : null,
        links: pag ? [...pag.querySelectorAll('a, strong')].map((e) => `${e.tagName.toLowerCase()}:${t(e)}`).join(' ') : null,
        hrefs: pag ? [...pag.querySelectorAll('a')].slice(0, 2).map((e) => e.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')) : [],
        selects: Object.fromEntries([...document.querySelectorAll('.page_search select')].map((s) => [s.name, sel(s)])),
        bodyLength: document.body.innerText.trim().length,
    };
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const on = (p) => PARTS.includes(p);
    const stateFile = outFile('k1-state.json');
    let S = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {};
    const keep = () => fs.writeFileSync(stateFile, JSON.stringify(S, null, 1));
    const fact = (name, data) => record(`k1-${name}`, data);
    const log = (...a) => console.log(`[k1 ${RUN} ${app.name}]`, ...a);
    const lineFile = (rest) => require(path.join(LINE, rest));
    const at = (c, p = '') => app.url(`/index.php/${c}${p}`);
    const VIEW = isOJS ? '/article/view/' : isOMP ? '/catalog/book/' : '/preprint/view/';

    async function step(name, fn) {
        const t0 = Date.now();
        try { const r = await fn(); log(name, 'ok', `${Math.round((Date.now() - t0) / 1000)}s`); return r; } catch (e) {
            const m = String(e.stack || e).split('\n').slice(0, 5).join(' | ');
            log(name, 'FAILED', m.slice(0, 900)); fact(`FAILED-${name}`, {error: m}); return null;
        }
    }
    const go = async (p, url) => { const r = await p.goto(url); await idle(p).catch(() => {}); return r ? r.status() : null; };
    const read = async (p, name) => { const s = await screen(p); if (name) record(`k1-${name}`, s); return {...(await p.evaluate(READ)), notices: s.notices}; };
    /** The page's own form: the box filled, the filters set, its "Search" button (that button alone) pressed. */
    async function search(p, q, {dates = {}, author, enter = false} = {}) {
        const form = isOMP ? p.locator('form.pkp_search') : p.locator('.page_search form.cmp_form');
        if (q !== null) await form.locator('input[name="query"]').fill(q);
        for (const [k, v] of Object.entries(dates)) await form.locator(`select[name="${k}"]`).selectOption({label: v});
        if (author !== undefined) await form.locator('input[name="authors"]').fill(author);
        await Promise.all([p.waitForNavigation({timeout: T}), enter ? form.locator('input[name="query"]').press('Enter') : form.locator('button[type="submit"]').click()]);
        await idle(p).catch(() => {});
    }
    const open = (p, c = S.ctx) => go(p, at(c, '/search'));
    const find = async (p, q, name, opts) => { await open(p); await search(p, q, opts); return read(p, name); };
    async function turn(p, label) {
        const a = p.locator('.cmp_pagination').getByRole('link', {name: label, exact: true});
        await Promise.all([p.waitForNavigation({timeout: T}), a.click()]);
        await idle(p).catch(() => {});
    }
    const brief = (r) => r && ({url: r.url, n: r.n, first: r.items[0] && r.items[0].title, last: r.items.length ? r.items[r.items.length - 1].title : null, info: r.info, links: r.links,
        status: r.status.map((s) => `${s.hidden ? '(hidden) ' : ''}${s.text}`.slice(0, 160)), notice: r.notice, count: r.count, sentence: r.sentence, box: r.box, authors: r.authors, selects: r.selects, h1: r.h1, bodyLength: r.bodyLength});

    // ================================================================ seed
    if (on('seed')) await step('seed', async () => {
        const t = tag('u15vk1');
        const [one, two, many, none, famA, famB, famC, famD, kw1, kw2] = words(10);
        S = {ctx: t, W: {one, two, many, none, famA: cap(famA), famB: cap(famB), famC: cap(famC), famD: cap(famD), kw1, kw2}, users: {}};
        const roles = {m: 'manager', s: 'sectionEditor', c: isOPS ? 'editorialBoardMember' : 'copyeditor', ...(isOPS ? {} : {v: 'externalReviewer'}), a: 'author', b: 'author', r: 'reader', ...(isOJS ? {u: 'subscriptionManager'} : {}), ...(isOMP ? {i: 'internalReviewer'} : {})};
        const fam = {a: S.W.famA, b: S.W.famB};
        const given = {m: 'Mona', s: 'Sena', c: 'Cora', v: 'Vera', a: 'Ada', b: 'Bram', r: 'Rhea', u: 'Uma', i: 'Ivo'};
        for (const [k, r] of Object.entries(roles)) S.users[k] = {username: `${t}${k}`, role: r};
        const c = await app.api.createContext({tag: t, context: {name: `K1 Search ${RUN}`, acronym: 'K1S'},
            users: Object.entries(roles).map(([k, r]) => ({username: `${t}${k}`, roles: [r], givenName: given[k], familyName: fam[k] || 'Person'})),
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {}), ...(isOMP ? {series: [{path: 'k1ser', title: 'K1 Series'}]} : {}),
            ...(isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]} : {})});   // a server's own section has no word limit stored: the workflow page answers 500
        S.contextId = c.contextId || c.id;
        const iss = isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {};
        const mk = async (k, body) => { const r = await app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: `${t}a`, ...body}); return {id: r.submissionId, pub: r.publicationId}; };
        S.one = await mk('one', {title: `The ${one} chronicle`, subtitle: 'a study in parts', keywords: [kw1, kw2], published: true, datePublished: '2024-03-05', ...iss,
            ...(isOMP ? {series: 'k1ser', seriesPosition: 'Volume 7', publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'}]}
                : {coverImage: {file: 'profile-image-400.png', altText: 'A round picture'}, galleys: [{label: 'PDF', file: isOJS ? 'article.pdf' : 'preprint.pdf'}]}),
            ...(isOPS ? {usage: [{daysAgo: 1, abstractViews: 2, fileViews: [3]}]} : {})});
        S.two = [await mk('twoa', {title: `First ${two} notes`, published: true, datePublished: '2024-02-01', ...iss}), await mk('twob', {title: `Second ${two} notes`, published: true, datePublished: '2025-02-01', ...iss})];
        S.waiting = await mk('twow', {title: `Waiting ${two} notes`}); S.draft = await mk('twod', {title: `Unfinished ${two} notes`, submitted: false});
        S.many = [];
        const order = [...Array(30).keys()];
        for (const i of order) {
            const k = String((i * 7) % 30 + 1).padStart(2, '0');   // the title's number and the date run in different orders
            const datePublished = i === 0 ? '2020-05-05' : i === 1 ? '2026-06-06' : `2024-${String(1 + (i % 12)).padStart(2, '0')}-${String(1 + (i % 27)).padStart(2, '0')}`;
            const submitter = i === 2 ? `${t}b` : `${t}a`;
            S.many.push({...(await mk(`many${i}`, {title: `Entry ${k} ${many}`, published: true, datePublished, submitter, ...iss})), k, datePublished});
        }
        keep();
        // the full item goes back, gets its pages and two more contributors, and is published again, on the screens
        const M = await launch(app); const p = M.page;
        try {
            await signIn(p, `${t}m`, {contextPath: t});
            const pages = lineFile(isOPS ? 'apps/ops/playwright/pages/PublicationPages.js' : `apps/${app.name}/playwright/pages/PublishSchedulePages.js`);
            const {WorkflowPage} = lineFile('shared/playwright/pages/WorkflowPage.js');
            const Screen = isOPS ? WorkflowPage : pages.PublishScreen;
            const w = new Screen(p, t, {labels: isOPS ? {publicationGroup: 'Preprint'} : {}});
            await w.gotoEditorial(S.one.id); await w.selectPage('Title & Abstract');
            await w.unpublish(isOPS ? 'Unpost' : 'Unpublish'); await idle(p); await sleep(600);
            for (const [given2, family, listed] of [['Cleo', S.W.famC, true], ['Dario', S.W.famD, false]]) {
                await w.selectPage('Contributors');
                await w.primaryColumn().getByRole('button', {name: 'Add Contributor', exact: true}).click();
                const form = p.locator('[data-cy="active-modal"]').filter({has: p.locator('[name="givenName-en"]')});
                await form.locator('[name="givenName-en"]').fill(given2); await form.locator('[name="familyName-en"]').fill(family);
                await form.locator('[name="email"]').fill(`${t}${given2.toLowerCase()}@mail.test`); await form.locator('select[name="country"]').selectOption('CA');
                const box = form.getByRole('checkbox', {name: /Include this contributor when identifying/});
                if (!listed && await box.isChecked()) await box.uncheck();
                const r = p.waitForResponse((x) => x.request().method() === 'POST' && /\/contributors$/.test(new URL(x.url()).pathname), {timeout: T});
                await form.getByRole('button', {name: 'Save', exact: true}).click(); S[`contrib${given2}`] = (await r).status(); await idle(p); await sleep(700);
            }
            if (isOJS) { await w.openIssuePage(); await w.saveEntry('pages', '12-34'); await idle(p); await w.pressPublishDirect('Schedule For Publication'); await shot(p, 'k1-seed-confirm'); await w.confirmPublishing((await w.confirmationBody().getByRole('button').allInnerTexts()).map((x) => x.trim()).find((x) => /Publi/.test(x))); }
            if (isOMP) {
                await w.openEntryPage();
                const box = p.locator('[id*="coverImage-control-en"]').first(); await box.waitFor({timeout: T}); await sleep(600);
                const up = p.waitForResponse((r) => /temporaryFiles/.test(r.url()), {timeout: 10_000}).catch(() => null);
                const file = path.join(app.root, '../../../apps/omp/playwright/fixtures/files/profile-image-400.png');
                await box.locator('input[type="file"]').first().setInputFiles(file).catch(async () => { await p.locator('[id*="coverImage-hiddenFileId-en"]').first().setInputFiles(file); });
                S.coverUpload = await up.then((r) => r && r.status()); await sleep(900);
                await p.locator('input[id*="coverImage"][id*="altText"], [id*="coverImage-altText"]').first().fill('A round picture').catch(() => { S.altBox = 'not found'; });
                const sv = p.waitForResponse((r) => /publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T}); await w.pageSave().click(); S.coverSave = (await sv).status(); await idle(p); await sleep(500);
                await w.publish();
            }
            if (isOPS) {
                await pages.postPreprint(p); await idle(p); await pages.createNewVersion(p); await idle(p); await sleep(800);
                await pages.postPreprint(p); await idle(p);
            }
            await screen(p).then((s) => record('k1-seed-workflow', s));
        } finally { keep(); await M.close(); }
        const d = await drainJobs(app); S.drain = {passes: d.passes, counts: d.counts, failed: (d.output.match(/FAIL/g) || []).length};
        S.rows = sql(app, `select publication_id, version, status, date_published from publications where submission_id=${S.one.id} order by 1`);
        keep(); fact('seed', S);
    });
    if (!S.ctx) throw new Error('no state: run PART=seed first');
    const C = S.ctx, W = S.W;

    /** The header's "Search" links on a page and what stands beside them. */
    const HEAD = () => {
        const t = (e) => e.textContent.replace(/\s+/g, ' ').trim();
        const vis = (e) => !!e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
        const hdr = document.querySelector('.pkp_structure_head, #headerNavigationContainer, header') || document.body;
        const links = [...hdr.querySelectorAll('a')].filter((a) => t(a) === 'Search');
        const nav = document.querySelector('#navigationPrimary');
        const box = (e) => { const b = e.getBoundingClientRect(); return {x: Math.round(b.x), y: Math.round(b.y), right: Math.round(b.right), bottom: Math.round(b.bottom)}; };
        return {url: location.pathname, title: document.title, h1: (document.querySelector('h1.page_title, .pkp_structure_main h1, h1') || {}).innerText, header: hdr.className || hdr.id || hdr.tagName,
            search: links.map((a) => ({href: a.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''), visible: vis(a), at: box(a)})), nav: nav ? box(nav) : null,
            elsewhere: [...document.querySelectorAll('a[href]')].filter((a) => /\/search(\?|$|\/)/.test(a.getAttribute('href')) && !links.includes(a)).map((a) => `${t(a).slice(0, 40)} -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`),
            searchBoxes: [...document.querySelectorAll('input[type="search"], input[name="query"], form[role="search"]')].map((e) => `${e.tagName.toLowerCase()} name=${e.getAttribute('name')} aria=${e.getAttribute('aria-label')} visible=${vis(e)}`)};
    };

    const V = await launch(app); const v = V.page;   // the visitor
    try {
        // ============================================================ chrome
        if (on('chrome')) await step('chrome', async () => {
            const o = {pages: {}, inside: {}};
            const P = {home: '', homeIndex: '/index', about: '/about', masthead: '/about/editorialMasthead', privacy: '/about/privacy', contact: '/about/contact', submissions: '/about/submissions', login: '/login', lostPassword: '/login/lostPassword',
                register: '/user/register', landing: `${VIEW}${S.one.id}`, ...(isOJS ? {current: '/issue/current', archive: '/issue/archive'} : isOMP ? {catalog: '/catalog', series: '/catalog/series/k1ser'} : {preprints: '/preprints'}),
                search: '/search', searchResults: `/search/search?query=${W.one}`, denied: '/dashboard/editorial'};
            for (const [k, u] of Object.entries(P)) { const status = await go(v, at(C, u)); o.pages[k] = {status, ...(await v.evaluate(HEAD))}; if (['home', 'landing', 'preprints', 'login'].includes(k)) { record(`k1-chrome-${k}`, await screen(v)); } }
            for (const [k, u] of Object.entries({siteHome: '/index.php/index', siteLogin: '/index.php/index/login', siteRegister: '/index.php/index/user/register', siteSearch: '/index.php/index/search'})) { const status = await go(v, app.url(u)); o.pages[k] = {status, ...(await v.evaluate(HEAD))}; if (k === 'siteHome') record('k1-chrome-siteHome', await screen(v)); }
            // retired A21: a category's page and the seeded context's Search page answer
            for (const [k, u] of Object.entries({category: `/index.php/publicknowledge/${isOPS ? 'preprints' : 'catalog'}/category/${sql(app, 'select path from categories where context_id=1 order by category_id limit 1').trim()}`, seededSearch: '/index.php/publicknowledge/search'})) { const status = await go(v, app.url(u)); o.pages[k] = {status, ...(await v.evaluate(HEAD)), body: flat(await v.locator('.pkp_structure_main').innerText().catch(() => null), 200)}; }
            // the link pressed from the home page
            await go(v, at(C)); const link = v.locator('.pkp_navigation_search_wrapper').getByRole('link', {name: 'Search', exact: true}); await loc(v, 'header "Search" link', link);
            await shot(v, 'k1-chrome-home', {viewport: true});
            await Promise.all([v.waitForNavigation({timeout: T}), link.click()]); await idle(v); o.fromLink = await read(v, 'chrome-from-link'); await shot(v, 'k1-chrome-from-link');
            // a narrow window: the link in the folded menu
            await v.setViewportSize({width: 390, height: 800}); await go(v, at(C)); o.narrow = await v.evaluate(HEAD); await v.locator('.pkp_site_nav_toggle').click().catch((e) => { o.narrowMenu = flat(e.message, 100); }); await sleep(500); o.narrowOpen = await v.evaluate(HEAD); await shot(v, 'k1-chrome-narrow-open', {viewport: true});
            await open(v); await shot(v, 'k1-form-narrow'); await v.setViewportSize({width: 1280, height: 900});
            // signed in: the back office's own header
            const back = {m: ['/dashboard/editorial', '/management/settings/website', '/user/profile', ''], a: ['/dashboard/mySubmissions', '/user/profile', ''], ...(isOPS ? {} : {v: ['/dashboard/reviewAssignments', '']}), r: ['/user/profile', '', `${VIEW}${S.one.id}`]};
            const B = await launch(app);
            try {
                for (const [u, list] of Object.entries(back)) { await signIn(B.page, `${C}${u}`, {contextPath: C}); await idle(B.page).catch(() => {}); o.inside[`${u} lands`] = await B.page.evaluate(HEAD);
                    for (const x of list) { await go(B.page, at(C, x)); o.inside[`${u} ${x || 'home'}`] = await B.page.evaluate(HEAD); if (x.startsWith('/dashboard')) record(`k1-chrome-dash-${u}`, await screen(B.page)); }
                    if (u === 'm') { await go(B.page, at(C, '/management/settings/distribution')); o.distributionTabs = (await B.page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 60)); await go(B.page, at(C, '/dashboard/editorial')); o.dashSearch = await B.page.locator('input[type="search"], input[type="text"]').evaluateAll((es) => es.map((e) => `${e.type} placeholder=${e.placeholder} aria=${e.getAttribute('aria-label')} label=${e.labels && e.labels[0] ? e.labels[0].textContent.trim() : ''}`)); }
                    await signOut(B.page); }
            } finally { await B.close(); }
            fact('chrome', o);
        });

        // ============================================================ form
        if (on('form')) await step('form', async () => {
            const o = {};
            await open(v); o.bare = await read(v, 'form-bare'); await shot(v, 'k1-form-bare');
            const form = isOMP ? v.locator('form.pkp_search') : v.locator('.page_search form.cmp_form');
            await loc(v, 'Search page: the form', form); await loc(v, 'Search page: the box', form.locator('input[name="query"]')); await loc(v, 'Search page: the "Search" button', form.locator('button[type="submit"]'));
            o.formAria = await form.ariaSnapshot().catch((e) => flat(e.message, 200));
            o.labels = await form.evaluate((f) => { const t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null); const c = (e) => { const s = getComputedStyle(e), b = e.getBoundingClientRect(); return {display: s.display, visibility: s.visibility, clip: s.clip, position: s.position, w: Math.round(b.width), h: Math.round(b.height), left: Math.round(b.left)}; };
                return {labels: [...f.querySelectorAll('label, legend')].map((e) => ({tag: e.tagName.toLowerCase(), for: e.getAttribute('for'), text: t(e), ...c(e)})),
                    inputs: [...f.querySelectorAll('input, select, button')].map((e) => ({tag: e.tagName.toLowerCase(), type: e.type, name: e.name, placeholder: e.getAttribute('placeholder'), aria: e.getAttribute('aria-label'), required: e.required, maxlength: e.getAttribute('maxlength'), value: e.tagName === 'SELECT' ? null : e.value, options: e.options ? [e.options.length, e.options[0].text, e.options[1] && e.options[1].text, e.options[e.options.length - 1].text] : undefined})), visibleText: f.innerText.replace(/\n+/g, ' | ').slice(0, 400), role: f.getAttribute('role'), ariaLabel: f.getAttribute('aria-label')}; });
            o.wholeText = await v.locator('.page_search').innerText().then((x) => x.replace(/\n+/g, ' | ').slice(0, 1500)); o.belowForm = isOMP ? await v.evaluate(() => { const f = document.querySelector('form.pkp_search').getBoundingClientRect(), h = document.querySelector('.monograph_count').getBoundingClientRect(); return {formTop: Math.round(f.top), countTop: Math.round(h.top)}; }) : null;
            await search(v, ''); o.empty = await read(v, 'form-empty');
            await open(v); await search(v, '   '); o.spaces = await read(v, 'form-spaces');
            if (!isOMP) {
                await open(v); await search(v, '', {dates: {dateFromYear: '2024', dateFromMonth: 'Jan', dateFromDay: '1'}}); o.dateAlone = await read(v, 'form-date-alone');
                await open(v); await search(v, '', {dates: {dateFromYear: '2024', dateFromMonth: 'Jan', dateFromDay: '1', dateToYear: '2024', dateToMonth: 'Dec', dateToDay: '31'}}); o.bothDates = await read(v, 'form-both-dates');
                await open(v); await search(v, '', {author: W.famB}); o.authorAlone = await read(v, 'form-author-alone'); await v.reload(); await idle(v); o.authorReload = brief(await read(v));
                await open(v); await search(v, W.many, {author: W.famB, dates: {dateFromYear: '2024', dateFromMonth: 'Jan', dateFromDay: '1'}}); o.allThree = brief(await read(v, 'form-all-three'));
            }
            await open(v); await search(v, W.one, {enter: true}); o.enter = brief(await read(v, 'form-enter')); const shared = v.url();
            await v.reload(); await idle(v); o.reload = brief(await read(v));
            const X = await launch(app); try { await go(X.page, shared); o.shared = brief(await read(X.page, 'form-shared')); } finally { await X.close(); }
            await go(v, at(C, `/search?query=${W.one}`)); o.typedAddress = brief(await read(v));
            fact('form', o);
        });

        // ============================================================ result
        if (on('result')) await step('result', async () => {
            const o = {};
            o.one = await find(v, W.one, 'result-one'); await shot(v, 'k1-result-one');
            o.two = await find(v, W.two, 'result-two'); await shot(v, 'k1-result-two');
            if (isOMP) { const r = await find(v, W.many, null); o.rows = r.items.slice(0, 5).map((i) => [i.title, i.row, i.x, i.y]); await shot(v, 'k1-result-many'); }
            await find(v, W.one, null); const a = v.locator(isOMP ? '.obj_monograph_summary .title a' : '.search_results > li .title a').first(); await loc(v, 'a result\'s title link', a);
            await Promise.all([v.waitForNavigation({timeout: T}), a.click()]); await idle(v); o.opened = {url: rel(v.url()), h1: flat(await v.locator('.pkp_structure_main h1').first().innerText())}; record('k1-result-opened', await screen(v));
            await v.goBack(); await idle(v); o.back = brief(await read(v));
            await find(v, W.one, null); const cover = v.locator(isOMP ? '.obj_monograph_summary a.cover' : '.search_results > li .cover a').first(); if (await cover.count()) { 
                // which part of the picture takes a press (the text lines beside it lie over a part of it), then a press in the middle and one at the foot
                o.coverMap = await cover.locator('img').evaluate((i) => { i.scrollIntoView({block: 'center'}); const b = i.getBoundingClientRect(); return {w: Math.round(b.width), h: Math.round(b.height), hits: [...Array(20).keys()].map((n) => { const e = document.elementFromPoint(b.x + b.width / 2, b.y + b.height * (n + 0.5) / 20); return e === i ? 'picture' : `${e.tagName.toLowerCase()}.${e.className}`; })}; });
                const box = await cover.locator('img').boundingBox(); const was = v.url(); await v.mouse.click(box.x + box.width / 2, box.y + box.height / 2); await sleep(1500); o.coverMiddle = v.url() === was ? 'nothing happens' : rel(v.url()); if (v.url() !== was) { await v.goBack(); await idle(v); }
                await v.mouse.click(box.x + box.width / 2, box.y + box.height - 6); await v.waitForURL((u) => u.href.includes(VIEW), {timeout: 8000}).catch(() => {}); o.coverOpens = rel(v.url()); }
            // the journal's own listing of the same item
            await go(v, at(C, isOJS ? '/issue/current' : isOMP ? '/catalog' : '/preprints')); o.listing = await v.evaluate((id) => { const a = document.querySelector(`.obj_article_summary a[id$="-${id}"], .obj_preprint_summary a[id$="-${id}"]`) || [...document.querySelectorAll('.obj_monograph_summary .title a')].find((x) => x.href.endsWith(`/${id}`)); const li = a && a.closest('.obj_article_summary, .obj_preprint_summary, .obj_monograph_summary'); return li ? li.innerText.replace(/\s+/g, ' ').trim() : null; }, S.one.id);
            // the site-wide page
            await go(v, app.url('/index.php/index/search')); o.siteBare = brief(await read(v)); await search(v, W.one); o.site = await read(v, 'result-site'); await shot(v, 'k1-result-site');
            await go(v, app.url('/index.php/index/search')); await search(v, W.many); o.siteMany = brief(await read(v));
            fact('result', o);
        });

        // ============================================================ counts
        if (on('counts')) await step('counts', async () => {
            const o = {};
            for (const k of ['one', 'two', 'none', 'many']) { const r = await find(v, W[k], `counts-${k}`); o[k] = {...brief(r), statusFull: r.status, order: r.order}; o[k].aria = (await v.locator('.page_search').ariaSnapshot()).split('\n').filter((l) => /status|Found|##|items|Titles|title was|titles were|No (Results|titles)|Search again/.test(l)).slice(0, 12); if (k !== 'many') await shot(v, `k1-counts-${k}`); }
            if (isOMP) for (const k of ['many', 'none']) { await find(v, W[k], null); const a = v.getByRole('link', {name: 'Search again', exact: true}); await loc(v, `"Search again" (${k})`, a); await a.click(); await sleep(600);
                o[`again-${k}`] = await v.evaluate(() => { const b = document.querySelector('form.pkp_search input[name="query"]').getBoundingClientRect(); return {hash: location.hash, scrollY: Math.round(scrollY), boxTop: Math.round(b.top), windowHeight: innerHeight, boxInWindow: b.top >= 0 && b.bottom <= innerHeight, focus: document.activeElement.tagName, value: document.querySelector('form.pkp_search input[name="query"]').value}; }); await shot(v, `k1-again-${k}`, {viewport: true}); }
            o.signs = {}; for (const q of [`"${W.one}"`, `${W.one} & more`, `${W.none}'s <b>bold</b>`, `É${W.none} 50%`]) o.signs[q] = brief(await find(v, q, null));
            fact('counts', o);
        });

        // ============================================================ paging
        if (on('paging')) await step('paging', async () => {
            const o = {};
            o.p1 = brief(await find(v, W.many, 'paging-1')); o.titles1 = (await v.evaluate(READ)).items.map((i) => i.title); await loc(v, 'paging links', v.locator('.cmp_pagination a')); await turn(v, '2'); o.p2 = brief(await read(v, 'paging-2')); o.titles2 = (await v.evaluate(READ)).items.map((i) => i.title); await shot(v, 'k1-paging-2');
            await turn(v, '<'); o.back = brief(await read(v)); await turn(v, '>'); o.next = brief(await read(v)); await turn(v, '<<'); o.first = brief(await read(v)); await turn(v, '>>'); o.last = brief(await read(v));
            if (!isOMP) {
                const all = {author: W.famA, dates: {dateFromYear: '2024', dateFromMonth: 'Jan', dateFromDay: '1', dateToYear: '2025', dateToMonth: 'Dec', dateToDay: '31'}};
                o.f1 = brief(await find(v, W.many, 'paging-filters-1', all)); await turn(v, '2'); o.f2 = brief(await read(v, 'paging-filters-2')); await shot(v, 'k1-paging-filters-2');
                await search(v, null); o.f2again = brief(await read(v));
                o.a1 = brief(await find(v, '', null, {author: W.famA})); await turn(v, '2').catch((e) => { o.a2err = flat(e.message, 120); }); o.a2 = brief(await read(v, 'paging-author-2'));
            }
            const A = (qs) => at(C, `/search/search?${qs}`);
            await go(v, A(`query=${W.many}&orderBy=title&orderDir=asc`)); o.sort1 = {...brief(await read(v)), titles: (await v.evaluate(READ)).items.slice(0, 6).map((i) => i.title)}; await turn(v, '2'); o.sort2 = {...brief(await read(v)), titles: (await v.evaluate(READ)).items.map((i) => i.title)};
            if (!isOMP) { await go(v, A(`query=&title=${W.many}`)); o.ref1 = brief(await read(v)); if (o.ref1.n) { await turn(v, '2'); o.ref2 = brief(await read(v, 'paging-refinement-2')); } }
            if (isOJS) {   // the site-wide page's journal choice across pages
                await go(v, app.url('/index.php/index/search')); await v.locator('select#searchJournal').selectOption(String(S.contextId)); await search(v, W.many); o.j1 = brief(await read(v)); await turn(v, '2'); o.j2 = brief(await read(v, 'paging-journal-2'));
                await go(v, app.url('/index.php/index/search')); await v.locator('select#searchJournal').selectOption('1'); await search(v, W.many); o.jOther = brief(await read(v));
            }
            o.odd = {};
            for (const [k, qs] of Object.entries({'nine many': `query=${W.many}&searchPage=9`, 'nine one': `query=${W.one}&searchPage=9`, 'nine none': `query=${W.none}&searchPage=9`, 'nine bare': 'searchPage=9', 'abc many': `query=${W.many}&searchPage=abc`, 'abc none': `query=${W.none}&searchPage=abc`, 'abc bare': 'searchPage=abc',
                'zero many': `query=${W.many}&searchPage=0`, 'minus many': `query=${W.many}&searchPage=-1`, '2x many': `query=${W.many}&searchPage=2x`, '1.5 many': `query=${W.many}&searchPage=1.5`, 'empty many': `query=${W.many}&searchPage=`})) {
                const status = await go(v, A(qs)); const r = await read(v, `paging-odd-${k.replace(/[^a-z0-9]+/g, '-')}`); o.odd[k] = {http: status, ...brief(r)}; if (['nine one', 'abc many', 'abc bare'].includes(k)) await shot(v, `k1-odd-${k.replace(' ', '-')}`);
            }
            for (const [k, qs] of Object.entries({'site abc': `query=${W.many}&searchPage=abc`, 'site abc bare': 'searchPage=abc'})) { const status = await go(v, app.url(`/index.php/index/search/search?${qs}`)); o.odd[k] = {http: status, ...brief(await read(v))}; }
            fact('paging', o);
        });

        // ============================================================ roles
        if (on('roles')) await step('roles', async () => {
            const o = {};
            const strip = (r) => ({n: r.n, items: r.items.map((i) => i.text), status: r.status.map((s) => s.text), info: r.info, notice: r.notice, count: r.count, sentence: r.sentence, order: r.order, box: r.box, authors: r.authors, selects: r.selects, crumbs: r.crumbs, h1: r.h1});
            const all = isOMP ? {} : {author: W.famA, dates: {dateFromYear: '2024', dateFromMonth: 'Jan', dateFromDay: '1'}};
            const walk = async (p, who) => {
                const x = {}; await open(p); x.bare = strip(await read(p, `roles-${who}-bare`)); x.formAria = await p.locator('.page_search').ariaSnapshot(); x.two = strip(await find(p, W.two, `roles-${who}-two`)); x.filtered = strip(await find(p, W.many, null, all)); await turn(p, '2'); x.page2 = strip(await read(p, `roles-${who}-page2`)); x.draftWord = strip(await find(p, 'Waiting', null)); return x; };
            const visitor = await walk(v, 'visitor'); fact('roles-visitor', visitor);
            const R = await launch(app);
            try {
                const who = [...Object.entries(S.users).map(([k, u]) => [k, u.username, u.role, {contextPath: C}]), ['admin', 'admin', 'site admin', {}], ['rosa', 'reader.rosa', 'roster reader, no role here', {contextPath: 'publicknowledge'}], ['maya', 'manager.maya', 'roster manager, no role here', {contextPath: 'publicknowledge'}]];
                for (const [k, user, role, opt] of who) await step(`roles-${k}`, async () => {
                    await signIn(R.page, user, opt); const x = await walk(R.page, k); await go(R.page, at(C)); const h = await R.page.evaluate(HEAD);
                    const diff = {}; for (const key of Object.keys(visitor)) if (JSON.stringify(visitor[key]) !== JSON.stringify(x[key])) diff[key] = x[key];
                    o[k] = {role, signedInAs: flat(await R.page.locator('#navigationUser, .pkp_navigation_user').first().innerText().catch(() => null), 60), headerLink: h.search.length, sameAsVisitor: !Object.keys(diff).length, diff, two: x.two.n, filtered: [x.filtered.n, x.filtered.info], page2: x.page2.n}; await signOut(R.page);
                });
            } finally { await R.close(); }
            fact('roles', o);
        });

        // ============================================================ writes
        if (on('writes')) await step('writes', async () => {
            const o = {}; const own = await ownServer(app); const a2 = own.app;
            try {
                const tables = sql(a2, "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by 1").split('\n').filter(Boolean);
                const hashes = () => Object.fromEntries(sql(a2, tables.map((n) => `select '${n}', count(*), md5(coalesce(string_agg(x::text, '~' order by x::text), '')) from "${n}" x`).join(' union all ')).split('\n').map((l) => l.split('|')).map(([n, c, h]) => [n, `${c} ${h}`]));
                const diff = (x, y) => Object.keys(x).filter((k) => x[k] !== y[k]).map((k) => `${k}: ${x[k].split(' ')[0]} -> ${y[k].split(' ')[0]} rows`);
                for (const who of ['visitor', 'reader']) {
                    const L = await launch(a2); try {
                        const p = L.page; const url = a2.url(`/index.php/${C}/search`);
                        if (who === 'reader') await signIn(p, `${C}r`, {contextPath: C});
                        await go(p, url); await search(p, W.none); await sleep(500);
                        const before = hashes(), from = new Date(), u = usageLog(app, {contextId: S.contextId}), um = u.mark();
                        for (const q of [W.one, W.many, W.none, 'zzqqsecretword']) { await go(p, url); await search(p, q, isOMP ? {} : {author: q === W.one ? W.famA : ''}); if (q === W.many) await turn(p, '2'); }
                        await sleep(800); const after = hashes();
                        const all = await (await fetch(`${app.mailpitUrl}/api/v1/messages?limit=50`)).json().catch(() => ({messages: []}));
                        o[who] = {tables: tables.length, changed: diff(before, after), usageLines: u.since(um).length, mail: (all.messages || []).filter((m) => new Date(m.Created) >= from && JSON.stringify(m).includes(C)).length,
                            wordInSessions: Number(sql(a2, "select count(*) from sessions where convert_from(decode(payload,'base64'),'UTF8') like '%zzqqsecretword%' or payload like '%zzqqsecretword%'").trim() || 0)};
                        // the control: opening the item's page is what the usage log does count
                        const um2 = u.mark(); await go(p, a2.url(`/index.php/${C}${VIEW}${S.one.id}`)); await sleep(500); o[who].control = u.since(um2).length;
                    } catch (e) { o[who] = {...(o[who] || {}), error: flat(e.message, 400)}; } finally { await L.close(); }
                }
            } finally { await own.close(); }
            fact('writes', o);
        });

        // ============================================================ restrict
        if (on('restrict')) await step('restrict', async () => {
            const t = tag('u15vk1r'); const [w] = words(1); const o = {ctx: t, word: w};
            await app.api.createContext({tag: t, context: {name: `K1 Closed ${RUN}`}, users: [['m', 'manager'], ['a', 'author'], ['r', 'reader']].map(([k, r]) => ({username: `${t}${k}`, roles: [r], givenName: k.toUpperCase() + 'ary', familyName: 'Person'}))});
            const sub = await app.api.createSubmission({tag: `${t}i`, context: t, submitter: `${t}a`, title: `The ${w} ledger`, published: true}); await drainJobs(app);
            await go(v, at(t, `/search?query=${w}`)); o.before = brief(await read(v));
            const M = await launch(app); try {
                const p = M.page; await signIn(p, `${t}m`, {contextPath: t}); await go(p, at(t, '/management/settings/access')); await p.getByRole('tab', {name: 'Site Access Options', exact: true}).first().click(); await idle(p); await sleep(600);
                const b = p.getByRole('checkbox', {name: /registered and log in to view the/}).first(); await loc(p, 'Site Access Options: the first box', b); o.box = flat(await b.locator('xpath=ancestor::label[1]').innerText(), 200); o.tickedBefore = await b.isChecked(); await b.check();
                const r = p.waitForResponse((x) => /\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}); await b.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).click(); o.save = (await r).status(); await idle(p); record('k1-restrict-saved', await screen(p));
            } finally { await M.close(); }
            for (const [k, u] of Object.entries({search: '/search', results: `/search/search?query=${w}`, home: '', about: '/about', landing: `${VIEW}${sub.submissionId}`})) { const status = await go(v, at(t, u)); o[k] = {status, lands: rel(v.url()), h1: flat(await v.locator('h1').first().innerText().catch(() => null), 80), link: (await v.evaluate(HEAD)).search.length}; }
            await go(v, at(t, '/login')); const l = v.locator('.pkp_navigation_search_wrapper').getByRole('link', {name: 'Search', exact: true}); if (await l.count()) { await Promise.all([v.waitForNavigation({timeout: T}), l.click()]); await idle(v); o.linkFromLogin = {lands: rel(v.url())}; record('k1-restrict-visitor', await screen(v)); }
            await go(v, at(t, `/search/search?query=${w}`)); const u = `${t}r`; await v.locator('input#username').fill(u); await v.locator('input#password').evaluate((e) => e.removeAttribute('maxlength')); await v.locator('input#password').fill(`${u}${u}`);
            await Promise.all([v.waitForNavigation({timeout: T}), v.locator('form').filter({has: v.locator('input#username')}).locator('button[type=submit]').first().click()]); await idle(v); o.signedIn = brief(await read(v, 'restrict-signed-in')); await signOut(v);
            fact('restrict', o);
        });

        // ============================================================ lists
        if (on('lists')) await step('lists', async () => {
            const o = {}; const M = await launch(app); const asked = []; M.page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
            try {
                const p = M.page; await signIn(p, `${C}m`, {contextPath: C});
                const openLists = async () => { await p.goto('about:blank'); await go(p, at(C, '/management/settings/website')); await p.locator('#setup-button').click(); await idle(p); await p.locator('#lists-button').click(); await idle(p); await p.locator('input[name="itemsPerPage"]').waitFor({timeout: T}); };
                await openLists(); const box = p.locator('input[name="itemsPerPage"]'); const form = p.locator('form').filter({has: box}); await loc(p, 'Lists: "Items per page"', box); record('k1-lists-open', await screen(p));
                o.path = {top: await p.locator('#setup-button').innerText(), side: await p.locator('#lists-button').innerText()}; o.form = flat(await form.innerText(), 500); o.before = await box.inputValue();
                const save = async () => { const r = p.waitForResponse((x) => /\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: 6000}).catch(() => null); await form.getByRole('button', {name: 'Save', exact: true}).click(); const x = await r; await idle(p); await sleep(300); return {status: x ? x.status() : 'nothing sent', errors: (await form.locator('.pkpFieldError').allInnerTexts()).map((y) => flat(y, 120)), foot: flat(await form.locator('.pkpFormPage__footer, .pkpFormPage__status').first().innerText().catch(() => null), 200)}; };
                await box.fill(''); o.emptied = await save(); await openLists(); o.afterEmptied = await box.inputValue();
                await box.fill('2'); o.two = await save(); o.sameePage = await box.inputValue(); await openLists(); o.afterReload = await box.inputValue();
                await box.fill('7'); await box.blur(); await p.locator('#appearance-button').click(); await idle(p); await p.locator('#setup-button').click(); await p.locator('#lists-button').click(); o.backOnTab = await box.inputValue(); await go(p, at(C, '/dashboard/editorial')); o.asked = asked.slice(); await openLists(); o.afterLeaving = await box.inputValue();
            } finally { await M.close(); }
            o.visitor = {}; o.visitor.p1 = brief(await find(v, W.many, 'lists-visitor-1')); await shot(v, 'k1-lists-visitor-1'); await turn(v, '10'); o.visitor.p10 = brief(await read(v, 'lists-visitor-10')); await turn(v, '>>'); o.visitor.last = brief(await read(v)); await turn(v, '<'); o.visitor.lastButOne = brief(await read(v));
            for (const n of ['-1', '-20', '16', '0']) { const status = await go(v, at(C, `/search/search?query=${W.many}&searchPage=${n}`)); o.visitor[`page ${n}`] = {http: status, ...brief(await read(v, `lists-visitor-page${n}`))}; }
            await go(v, app.url('/index.php/index/search')); await search(v, W.many); o.site = brief(await read(v));
            o.two = {...o.two, hits: brief(await find(v, W.two, null))};
            // "Page links" on the same screen at 3; then both boxes back to 25 and 10, so that the other parts can run after this one
            const N = await launch(app); try { const p = N.page; await signIn(p, `${C}m`, {contextPath: C});
                const put = async (items, links) => { await p.goto('about:blank'); await go(p, at(C, '/management/settings/website')); await p.locator('#setup-button').click(); await p.locator('#lists-button').click(); const box = p.locator('input[name="itemsPerPage"]'); await box.waitFor({timeout: T}); const l = p.locator('input[name="numPageLinks"]'); const was = await l.inputValue(); await box.fill(items); await l.fill(links);
                    const r = p.waitForResponse((x) => /\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}); await p.locator('form').filter({has: box}).getByRole('button', {name: 'Save', exact: true}).click(); return {was, save: (await r).status()}; };
                o.links3 = await put('2', '3'); o.links3.p1 = brief(await find(v, W.many, 'lists-links3')); await turn(v, '3'); o.links3.p3 = brief(await read(v)); await turn(v, '>>'); o.links3.last = brief(await read(v)); o.restored = await put('25', '10'); } finally { await N.close(); }
            fact('lists', o);
        });

        // ============================================================ toc
        if (on('toc') && !isOMP) await step('toc', async () => {
            const t = tag('u15vk1t'); const [w] = words(1); const o = {word: w};
            const c = await app.api.createContext({tag: t, context: {name: `K1 Omitted ${RUN}`}, users: [{username: `${t}a`, roles: ['author'], givenName: 'Ada', familyName: 'Person'}]});
            await app.api.createSubmission({tag: `${t}i`, context: t, submitter: `${t}a`, title: `The ${w} item`, published: true}); await drainJobs(app);
            const READL = () => [...document.querySelectorAll('.obj_article_summary, .obj_preprint_summary')].map((e) => e.innerText.replace(/\s+/g, ' ').trim());
            const both = async () => { await go(v, at(t, isOJS ? '/issue/current' : '/preprints')); const listing = await v.evaluate(READL); await go(v, at(t, `/search?query=${w}`)); return {listing, result: await v.evaluate(READL)}; };
            o.shown = await both(); sql(app, `update sections set hide_author=1 where ${isOJS ? 'journal_id' : 'server_id'}=${c.contextId || c.id}`); o.omitted = await both(); fact('toc', o);
        });

        // ============================================================ words
        if (on('words')) await step('words', async () => {
            const t = tag('u15vk1w'); const [title, abs, kw, fam] = words(4); const o = {words: {title, abs, kw, fam: cap(fam), file: 'scenario'}};
            const HTML = isOPS ? 'preprint.html' : 'article.html';
            const files = isOMP ? {publicationFormats: [{name: 'HTML', file: HTML}]} : {galleys: [{label: 'HTML', locale: 'en', file: HTML}]};
            await app.api.createContext({tag: t, context: {name: `K1 Words ${RUN}`}, users: [{username: `${t}a`, roles: ['author'], givenName: 'Ada', familyName: cap(fam)}, {username: `${t}m`, roles: ['manager'], givenName: 'Mona', familyName: 'Person'}],
                ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {}), ...(isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints', path: 'preprints', wordCount: 0}]} : {})});
            const body = {context: t, submitter: `${t}a`, title: `The ${title} item`, abstract: `About ${abs} only.`, keywords: [kw], ...files};
            await app.api.createSubmission({...body, tag: `${t}w`});
            const look = async (name) => { const r = {}; for (const [k, q] of Object.entries(o.words)) r[k] = brief(await (async () => { await go(v, at(t, '/search')); await search(v, q); return read(v, `words-${name}-${k}`); })()).n; return r; };
            await drainJobs(app); o.waiting = await look('waiting');
            const s = await app.api.createSubmission({...body, tag: `${t}p`, published: true, ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {})});
            await drainJobs(app); o.published = await look('published');
            const M = await launch(app); try { const p = M.page; await signIn(p, `${t}m`, {contextPath: t});
                const pages = lineFile(isOPS ? 'apps/ops/playwright/pages/PublicationPages.js' : `apps/${app.name}/playwright/pages/PublishSchedulePages.js`);
                const {WorkflowPage} = lineFile('shared/playwright/pages/WorkflowPage.js'); const Screen = isOPS ? WorkflowPage : pages.PublishScreen;
                const w = new Screen(p, t, {labels: isOPS ? {publicationGroup: 'Preprint'} : {}}); await w.gotoEditorial(s.submissionId); await w.selectPage('Title & Abstract'); await w.unpublish(isOPS ? 'Unpost' : 'Unpublish'); await idle(p); await sleep(600);
            } finally { await M.close(); }
            await drainJobs(app); o.unpublished = await look('unpublished'); fact('words', o);
        });
    } finally { await V.close(); }
});
