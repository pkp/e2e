// U13 on stable-3_5_0, claim check chunk K6: the article summary on the listing pages
// (spec lines/stable-3_5_0/docs/specs/U13-article-landing-page-and-reading.md: Fields "The article summary", Rule 22, Settings bullet 10;
// register A4, OJS17, OJS18, OPS6, OPS9; notes j, q7, q18 (the lists' keywords), q27, f-a4, f-ojs17, f-ojs18, f-ops6, f-ops9).
//
// One scratch context per app and run (tag u13k6<run>c), English and French, category "Oceans", {OJS} one published issue and the sections
// "Articles" and "Omitted". Submissions: A everything filled; B nothing filled, with a URL Path; C and E in "Omitted" (C cover and pages, E neither);
// V two versions; D {OPS} past downloads.
// PART= one or more of (comma separated; default all, this order). `seed` writes outFile('k6-seed.json'), which the others read, so a part alone
// needs a seed of the same PROBE_RUN; `prep`, `sections` and `versions` change their submissions, so a second run of one needs a new seed:
//   seed      context, users, submissions
//   prep      A: a galley "Draft" left without a file, pages typed {OJS}, published on screen; the queued jobs run (search index)
//   lists     every list as a visitor in English and French, as a Reader, the Author, the manager and the Site Administrator; every galley link pressed
//   sections  the section form's boxes (seeded, new, the seeded context's), left unsaved, ticked and saved {OJS}; the lists again
//   versions  V: version 2 with another cover, title, keywords, pages; the lists while it is a draft, published, and with version 1 unpublished
//   press     the cover of A, C and D at 1280, 768, 767 and 375 px: what lies under the pointer down the cover's height, then real presses; the title pressed
//   site      the site's own search page (all journals)
//   rtl       on a copy of the install (ownServer): Arabic, Hebrew and Persian installed on screen, the lists read there at 1280, 768 and 767 px
//
// Run (each app twice, PROBE_RUN=s1 then s2; omp prints that it has nothing to drive):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U13-stable-3_5_0 PROBE_AGENT=ccK6 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U13-stable-3_5_0/K6/k6.js
// Facts: k6-facts-<run>-<app>.json; each screen k6-<label>-<run>-<app>.json / .png; the parts that died: k6-summary. No assertions.
const fs = require('fs'); const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, ownServer, rawKeys, drainJobs} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const ALL = ['seed', 'prep', 'lists', 'sections', 'versions', 'press', 'site', 'rtl'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const flat = (s, n) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n || 600));
const rel = (u) => (u == null ? null : String(u).replace(/^https?:\/\/127[^/]+/, ''));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const FIRST = '2024-03-01'; const TA = 'Title & Abstract';
const FIG = path.resolve(__dirname, '../../../../../apps/ojs/playwright/fixtures/files/figure.png');

/** Every summary of a list as data, with where its parts stand. */
const LIST = () => {
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const txt = (e) => (e ? f(e.innerText) : null); const path = (h) => (h || '').replace(/^https?:\/\/127[^/]+/, '');
    const box = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return {x: Math.round(b.x), right: Math.round(b.right), y: Math.round(b.y), bottom: Math.round(b.bottom)}; };
    // a text as the eye meets it, left to right: its characters sorted by where they are drawn
    const drawn = (e) => { if (!e) return null; const out = []; const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) for (let i = 0; i < n.length; i++) { const r = document.createRange(); r.setStart(n, i); r.setEnd(n, i + 1); const b = r.getBoundingClientRect(); if (b.width && /\S/.test(n.data[i])) out.push([b.x, n.data[i], b.right]); } out.sort((a, b) => a[0] - b[0]); return out.length ? {text: out.map((c) => c[1]).join(''), x: Math.round(out[0][0]), right: Math.round(out[out.length - 1][2])} : null; };
    const heading = (el) => { let n = el; while (n && n !== document.body) { let p = n.previousElementSibling; while (p) { const h = /^H[1-4]$/.test(p.tagName) ? p : p.querySelector(':scope > h2, :scope > h3'); if (h) return txt(h); p = p.previousElementSibling; } n = n.parentElement; } return null; };
    return {tab: document.title, h1: [...document.querySelectorAll('h1')].map(txt), h2: [...document.querySelectorAll('.pkp_structure_main h2')].map(txt).slice(0, 8), direction: getComputedStyle(document.body).direction, width: innerWidth,
        items: [...document.querySelectorAll('.obj_article_summary, .obj_preprint_summary')].map((x) => {
            const q = (s) => x.querySelector(s); const a = q('.title a'); const c = q('.cover'); const img = c && c.querySelector('img');
            return {under: heading(x.closest('li') || x), title: a && f([...a.childNodes].filter((n) => n.nodeType === 3).map((n) => n.data).join(' ')), subtitle: txt(q('.subtitle')), href: a && path(a.getAttribute('href')),
                order: [...x.children].map((e) => e.className).concat([...(q('.meta') ? q('.meta').children : [])].map((e) => `meta/${e.className}`)),
                cover: c && {href: path(c.querySelector('a').getAttribute('href')), src: path(img.getAttribute('src')), alt: img.alt, loaded: img.naturalWidth > 0},
                authors: txt(q('.authors')), pages: txt(q('.pages')), published: txt(q('.published')), doi: txt(q('.doi')), keywords: q('.keywords') ? [...x.querySelectorAll('.keywords li')].map(txt) : null, details: txt(q('.details')), galleys: [...x.querySelectorAll('.galleys_links a')].map((g) => `${txt(g)} -> ${path(g.getAttribute('href'))} [${g.className}]`), text: txt(x),
                at: {summary: box(x), cover: box(img), meta: box(q('.meta')), authors: box(q('.authors')), authorsDrawn: drawn(q('.authors')), pages: drawn(q('.pages')), pagesBox: box(q('.pages')), published: box(q('.published'))}};
        })};
};
/** What a pointer would meet down the middle of a summary's cover (and near its two sides). */
const SCAN = (x) => {
    const img = x.querySelector('.cover img'); img.scrollIntoView({block: 'center'}); const b = img.getBoundingClientRect(); const r = (e) => { if (!e) return null; const c = e.getBoundingClientRect(); return [Math.round((c.y - b.y) * 10) / 10, Math.round((c.bottom - b.y) * 10) / 10]; };
    const run = (fx) => { const out = []; for (let y = 0.5; y < b.height; y += 1) { const e = document.elementFromPoint(b.x + b.width * fx, b.y + y); const a = e && e.closest('a'); const k = a ? 'link' : `dead:${e ? e.className || e.tagName : 'none'}`; const l = out[out.length - 1]; if (l && l.k === k) l.to = y + 0.5; else out.push({k, from: y - 0.5, to: y + 0.5}); } return out.map((s) => `${s.k} ${s.from}-${s.to}`); };
    return {cover: {w: Math.round(b.width), h: Math.round(b.height), x: Math.round(b.x)}, left: run(0.05), middle: run(0.5), right: run(0.95), title: r(x.querySelector('.title')), meta: r(x.querySelector('.meta')), authors: r(x.querySelector('.authors')), keywords: r(x.querySelector('.keywords')), details: r(x.querySelector('.details')), published: r(x.querySelector('.published')), galleys: r(x.querySelector('.galleys_links')), under: ['title', 'authors', 'keywords', 'details', 'pages', 'published'].filter((n) => { const e = x.querySelector(`.${n}`); return e && e.getBoundingClientRect().y < b.bottom && e.getBoundingClientRect().bottom > b.y; })};
};

/** Whether the page scrolls sideways, how far a reader can go, and what stands outside the window. */
const WIDE = () => {
    const d = document.scrollingElement; const w = d.clientWidth; const out = [...document.querySelectorAll('body *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && (b.right > w + 1 || b.x < -1); }).map((e) => { const b = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}.${String(e.className).trim().replace(/\s+/g, '.')} ${Math.round(b.x)}..${Math.round(b.right)}`; });
    if (d.scrollWidth <= w) return null; const at = d.scrollLeft; d.scrollLeft = 9999; const right = d.scrollLeft; d.scrollLeft = -9999; const left = d.scrollLeft; d.scrollLeft = at; return {window: w, page: d.scrollWidth, scrollsRight: right, scrollsLeft: left, outside: [...new Set(out)].slice(0, 12)};
};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs'; if (app.name === 'omp') { console.log('[k6] a press has no article summary: nothing to drive'); return; }
    const isOPS = !isOJS; const view = isOPS ? 'preprint' : 'article'; const ENTRY = isOPS ? 'Preprint entry' : 'Issue'; const PUBLISH = isOPS ? 'Post' : 'Publish'; const UNPUBLISH = isOPS ? 'Unpost' : 'Unpublish';
    const PDF = isOPS ? 'preprint.pdf' : 'article.pdf'; const HTML = isOPS ? 'preprint.html' : 'article.html'; const TXT = isOPS ? 'not-an-image.txt' : 'notes.md';
    const seedFile = outFile('k6-seed.json'); const facts = {}; const parts = {};
    const fact = (k, v) => { facts[k] = v; console.log(`[k6 ${RUN}] ${app.name} ${k}`, JSON.stringify(v).slice(0, 400)); };
    async function sect(name, fn) {
        const t0 = Date.now(); const o = {};
        try { await fn(o); parts[name] = {ok: true, s: Math.round((Date.now() - t0) / 1000)}; } catch (e) { parts[name] = {ok: false, error: String(e.stack || e).split('\n').slice(0, 8).join(' | ')}; console.log(`[${name} FAILED]`, parts[name].error); }
        fact(name, o); record('k6-facts', facts, {merge: true}); record('k6-summary', parts, {merge: true});
    }

    if (on('seed')) await sect('seed', async () => {
        const t = tag(`u13k6${RUN}`); const c = `${t}c`; const S = {t, c, subs: {}}; const u = (k, role, givenName, familyName) => ({username: `${c}${k}`, roles: [role], givenName, familyName}); const two = ['en', 'fr_CA'];
        const r = await app.api.createContext({tag: c, users: [u('mgr', 'manager', 'Mia', 'Manager'), u('au', 'author', 'Ari', 'Author'), u('rd', 'reader', 'Rae', 'Reader')], categories: [{path: 'oceans', title: 'Oceans'}],
            sections: isOJS ? [{abbrev: 'ART', title: 'Articles'}, {abbrev: 'OMT', title: 'Omitted'}] : [{abbrev: 'PRE', title: 'Preprints', path: 'pre', wordCount: 0}, {abbrev: 'OMT', title: 'Omitted', path: 'omitted', wordCount: 0}],
            ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {}), enableDois: true, doiPrefix: '10.1234', doiCreationTime: 'publication', enabledDoiTypes: ['publication'],
            context: {name: `U13 K6 ${RUN}`, acronym: 'KSIX', contactName: 'Pat Principal', contactEmail: `${c}pc@mail.test`, supportedLocales: two, supportedFormLocales: two, supportedSubmissionLocales: two}});
        S.issue = r.issues && r.issues[0]; const inIssue = isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {}; const prod = isOJS ? {decisions: ['skipExternalReview', 'sendToProduction']} : {}; const live = {published: true, ...inIssue, categories: ['oceans']};
        const mk = async (k, spec) => { const title = `${k} k6 ${t}`; try { const x = await app.api.createSubmission({tag: `${t}${k}`, context: c, submitter: `${c}au`, title, abstract: 'An abstract.', ...spec}); S.subs[k] = {id: x.submissionId, pub: x.publicationId, title, urlPath: spec.urlPath}; } catch (e) { S.subs[k] = {error: String(e.message).slice(0, 500)}; } console.log(app.name, 'seed', k, JSON.stringify(S.subs[k])); };
        const square = {file: 'profile-image-400.png', altText: 'Square cover alt'}; const low = {file: 'profile-image-400x100.png', altText: 'Low cover alt'}; const P = (label = 'PDF', more = {}) => ({label, file: PDF, ...more});
        await mk('A', {...prod, subtitle: 'A field study', keywords: ['tide', 'current', 'alpha'], categories: ['oceans'], coverImage: square, galleys: [P(), P('Data', {genre: 'Data Set'}), {label: 'Notes', file: TXT, genre: 'Other'}, {label: 'HTML', file: HTML, locale: 'fr_CA'}, {label: 'Remote', urlRemote: app.url(`/index.php/${c}/en/about`)}]});
        await mk('B', {...live, urlPath: `path-${t}`}); await mk('C', {...live, section: 'OMT', coverImage: low, keywords: ['tide'], galleys: [P()]}); await mk('E', {...live, section: 'OMT', galleys: [P()]});
        await mk('V', {...prod, ...live, datePublished: FIRST, keywords: ['one', 'first'], coverImage: square, galleys: [P()]});
        if (isOPS) await mk('D', {...live, datePublished: FIRST, coverImage: square, galleys: [P(), P('Data', {genre: 'Data Set'})], usage: [{daysAgo: 1, abstractViews: 4, fileViews: [3, 2]}]});
        // the pages of the published ones, stored as the "Issue" page stores them (A's and version 2's are typed there)
        if (isOJS) for (const [k, v] of [['C', '12-15'], ['V', '71-98']]) if (S.subs[k].pub) sql(app, `insert into publication_settings (publication_id, locale, setting_name, setting_value) values (${S.subs[k].pub}, '', 'pages', '${v}')`);
        fs.writeFileSync(seedFile, JSON.stringify(S, null, 2)); Object.assign(facts, {ids: S}); note(`K6 [${app.name}] ${RUN}: scratch context ${c}; ${Object.entries(S.subs).map(([k, v]) => `${k}=${v.id || 'ERR'}`).join(' ')}`);
    });
    if (PARTS.length === 1 && on('seed')) return;
    const S = JSON.parse(fs.readFileSync(seedFile, 'utf8')); const lines = (q) => String(sql(app, q)).split('\n').filter(Boolean);
    const {page, close} = await launch(app); const guest = await launch(app); const G = guest.page; const asked = [];
    page.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message().slice(0, 160)}`); await d.accept().catch(() => {}); });
    const as = async (who, pg = page) => { await signIn(pg, who === 'admin' ? 'admin' : `${S.c}${who}`, {contextPath: S.c}); await idle(pg); };
    const wait = async (ms = 700) => { await idle(page); await page.waitForTimeout(ms); await idle(page); };

    // --- the lists -----------------------------------------------------------------------------------------------------------------------------
    const home = (l) => `/index.php/${S.c}/${l}`;
    const LISTS = isOJS ? {home: (l) => home(l), toc: (l) => `${home(l)}/issue/view/${S.issue.id || S.issue.issueId}`, category: (l) => `${home(l)}/catalog/category/oceans`, search: (l) => `${home(l)}/search`}
        : {home: (l) => home(l), archives: (l) => `${home(l)}/preprints`, section: (l) => `${home(l)}/preprints/section/pre`, omitted: (l) => `${home(l)}/preprints/section/omitted`, category: (l) => `${home(l)}/preprints/category/oceans`, search: (l) => `${home(l)}/search`};
    /** A list opened; the search page by typing the run's tag and Enter. */
    async function open(name, l = 'en', pg = G, a = app) {
        const r = await pg.goto(a.url(LISTS[name](l))); await idle(pg);
        if (name === 'search') { const q = pg.locator('.page_search input[name="query"]').first(); await q.fill(S.t); await Promise.all([pg.waitForNavigation({timeout: 30000}).catch(() => null), q.press('Enter')]); await idle(pg); }
        return r && r.status();
    }
    const mine = (i) => ({...i, items: i.items.filter((x) => (x.text || '').includes(S.t))}); const key = (x) => (/(\w+) k6 /.exec(x.text) || [])[1];
    async function read(name, label, {l = 'en', pg = G, a = app, geometry = false} = {}) {
        const status = await open(name, l, pg, a); const i = mine(await pg.evaluate(LIST)); i.wide = await pg.evaluate(WIDE); const keys = await rawKeys(pg); const s = await screen(pg).catch((e) => ({error: String(e.message).slice(0, 200)})); record(`k6-${label}`, {...s, info: i, rawKeys: keys, status}); await shot(pg, `k6-${label}`).catch(() => {});
        const o = {status, tab: i.tab, h1: i.h1, h2: i.h2, direction: i.direction, wide: i.wide || undefined, rawKeys: keys.length ? keys : undefined, items: {}}; for (const x of i.items) { const {at, text, ...rest} = x; o.items[key(x)] = geometry ? {...rest, at} : {...rest, text}; } return o;
    }
    const all = async (label, opt = {}) => { const o = {}; for (const n of Object.keys(LISTS)) o[n] = await read(n, `${label}-${n}`, opt); return o; };
    const item = (k, pg = G) => pg.locator('.obj_article_summary, .obj_preprint_summary').filter({hasText: `${k} k6 ${S.t}`}).first();
    /** What pressing something on a list does: a page, a download or nothing. */
    async function outcome(act, pg = G) {
        const from = pg.url(); const hops = []; let file = null; const onR = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === pg.mainFrame()) hops.push(`${r.status()} ${rel(r.url())}`); } catch { /* gone */ } }; const onD = (d) => { file = d.suggestedFilename(); };
        pg.on('response', onR); pg.on('download', onD); await act(); for (let n = 0; n < 15 && !file && pg.url() === from; n++) await pg.waitForTimeout(200); await pg.waitForLoadState('load').catch(() => {}); await idle(pg).catch(() => {}); pg.off('response', onR); pg.off('download', onD);
        if (file) return {download: file}; if (pg.url() === from) return 'nothing'; return {at: rel(pg.url()), hops, h1: flat((await pg.locator('h1').allInnerTexts()).join(' | '), 160), tab: flat(await pg.title(), 160)};
    }

    /** A press on the first letters of a text (a link's own box can reach under the cover beside it). */
    async function pressText(l, pg = G) { const b = await l.evaluate((e) => { const w = document.createTreeWalker(e, NodeFilter.SHOW_TEXT, (n) => (/\S/.test(n.data) ? 1 : 2)); const n = w.nextNode(); e.scrollIntoView({block: 'center'}); const r = document.createRange(); const i = n.data.search(/\S/); r.setStart(n, i); r.setEnd(n, i + 2); const c = r.getBoundingClientRect(); return {x: c.x + c.width / 2, y: c.y + c.height / 2}; }); await pg.mouse.click(b.x, b.y); }

    // --- the workflow --------------------------------------------------------------------------------------------------------------------------
    const panel = () => page.locator('[data-cy="sidemodal-header"]').first().locator('xpath=ancestor::*[@role="dialog"][1]'); const region = (n) => panel().locator(`[data-cy="workflow-${n}"]`); const top = () => page.getByRole('dialog').last();
    const FORM = () => { const p = document.querySelector('[data-cy="workflow-primary-items"]'); return p && {text: p.innerText.replace(/\s+/g, ' ').trim().slice(0, 900), fields: [...p.querySelectorAll('input:not([type=hidden]), select, textarea')].map((x) => `${x.name || x.id}=${/checkbox|radio/.test(x.type) ? x.checked : x.value}`)}; };
    async function snap(label) { const s = await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})); const i = await page.evaluate(FORM).catch(() => null); record(`k6-${label}`, {...s, form: i}); await shot(page, `k6-${label}`, {viewport: true}).catch(() => {}); return {form: i, notices: s.notices, dialog: flat(s.text && s.text.dialog, 400)}; }
    async function openAt(k, entry, label) {
        for (let n = 1; ; n++) {
            await page.goto('about:blank'); await page.goto(app.url(`/index.php/${S.c}/en/dashboard/editorial?workflowSubmissionId=${S.subs[k].id}`)); await page.waitForFunction(() => { const h = document.querySelector('[data-cy="sidemodal-header"]'); const d = h && h.closest('[role=dialog]'); return d && d.querySelector('nav a'); }, null, {timeout: 40000}); await wait(800);
            try { const l = panel().locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${esc(entry)}\\s*$`)}).last(); await l.click({timeout: 10000}); await wait(900); return await snap(label); } catch (e) { if (n === 3) throw e; }
        }
    }
    async function right(name, label) { const b = region('controls-right').getByRole('button', {name: isOJS && name === PUBLISH ? /^(Publish|Schedule For Publication)$/ : new RegExp(`^${esc(name)}$`)}).first(); await b.waitFor({timeout: 15000}); await b.click({timeout: 8000}); await wait(1300); return snap(label); }
    const save = async (label) => { await region('primary-items').locator('.pkpFormPage__footer button').last().click(); await wait(1800); return snap(label); };
    const db = (k) => lines(`select version, publication_id, status, coalesce(date_published::text,'-') from publications where submission_id=${S.subs[k].id} order by publication_id`);
    async function publish(k, label) {
        await openAt(k, TA, `${label}-ta`); await right(PUBLISH, `${label}-press`);
        if (isOJS && (await top().locator('select[name="issueId"]').count())) { const s = top().locator('select[name="issueId"]'); await s.selectOption(await s.locator('option').evaluateAll((os) => (os.find((o) => o.textContent.includes('Vol. 1 ')) || {}).value)); await top().locator('.pkpFormPage__footer button').last().click(); await wait(2200); }
        await page.locator('.pkpWorkflow__publishModal').last().locator('.pkpFormPage__footer button').last().click({timeout: 8000}); await wait(2200); await snap(`${label}-after`); return db(k);
    }
    const field = async (name, value) => { const f = region('primary-items').locator(`[name="${name}"]`).first(); await f.fill(value); await f.blur(); };

    try {
        if (on('prep')) await sect('prep', async (o) => {
            await as('mgr'); await openAt('A', 'Galleys', 'pr-galleys'); const m = panel().locator('[data-cy="galley-manager"]').first(); await m.getByRole('button', {name: 'Add galley', exact: true}).click(); const f = page.locator('form[id$="GalleyForm"]').last(); await f.locator('[name="label"]').waitFor({timeout: 30000}); await wait(500); await f.locator('[name="label"]').fill('Draft'); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); await wait(1500);
            await page.locator('input[type="file"]').last().waitFor({state: 'attached', timeout: 30000}); await wait(500); await snap('pr-upload'); await top().getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(1500); await openAt('A', 'Galleys', 'pr-galleys2');
            o.galleys = lines(`select galley_id, label, coalesce(submission_file_id::text,'-') from publication_galleys where publication_id=${S.subs.A.pub} order by galley_id`);
            if (isOJS) { await openAt('A', ENTRY, 'pr-entry'); await field('pages', '71-98'); o.pages = (await save('pr-entry-saved')).notices; o.pageRows = lines(`select publication_id, locale, setting_value from publication_settings where setting_name='pages' and publication_id in (${S.subs.A.pub},${S.subs.C.pub},${S.subs.V.pub})`); }
            o.publish = await publish('A', 'pr-A'); o.jobs = flat(JSON.stringify((await drainJobs(app)).counts || ''), 200);
        });

        if (on('lists')) await sect('lists', async (o) => {
            o.en = await all('li-en'); await loc(G, 'list: one summary', G.locator('.obj_article_summary, .obj_preprint_summary')); o.fr = await all('li-fr', {l: 'fr_CA'}); await G.goto(app.url(home('en'))); await idle(G);
            // the same lists under each role: only what differs from the visitor's is kept
            o.roles = {}; const same = (i) => JSON.stringify(Object.keys(i).sort().map((k) => [k, i[k]])); for (const who of ['rd', 'au', 'mgr', 'admin']) { await as(who); const r = await all(`li-${who}`, {pg: page}); o.roles[who] = Object.fromEntries(Object.entries(r).map(([n, x]) => [n, same(x.items) === same(o.en[n].items) ? 'as the visitor' : x.items])); }
            // the way in from the menus, and the landing page the summary is compared with
            await G.goto(app.url(home('en'))); await idle(G); o.menu = await outcome(() => G.locator('.pkp_navigation_primary').getByRole('link', {name: 'Archives', exact: true}).click()); await G.goto(app.url(`${home('en')}/${view}/view/${S.subs.A.id}`)); await idle(G);
            o.landing = await G.evaluate(() => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); return {doi: t(document.querySelector('.item.doi')), galleys: [...document.querySelectorAll('.item.galleys a')].map(t), keywords: t(document.querySelector('.item.keywords'))}; });
            // every galley link of A pressed on every list that shows one, then its title and subtitle
            o.pressed = {}; for (const n of Object.keys(LISTS)) { await open(n); const g = item('A').locator('.galleys_links a'); const names = (await g.allInnerTexts()).map((x) => flat(x)); if (!names.length) { o.pressed[n] = 'no galley link'; continue; } o.pressed[n] = {}; for (let j = 0; j < names.length; j++) { await open(n); o.pressed[n][names[j]] = await outcome(() => item('A').locator('.galleys_links a').nth(j).click()); if (names[j] === 'Draft') { record(`k6-li-draft-${n}`, await screen(G)); await shot(G, `k6-li-draft-${n}`); } } }
            o.title = {}; for (const n of Object.keys(LISTS)) for (const [k, w] of [['A', '.title a'], ['A', '.subtitle'], ['B', '.title a']]) { await open(n); const e = item(k).locator(w).first(); if (await e.count()) o.title[`${n} ${k} ${w}`] = await outcome(() => pressText(e)); }
        });

        if (on('sections')) await sect('sections', async (o) => {
            const where = (c) => `/index.php/${c}/en/management/settings/context#sections`; const form = () => page.locator('form#sectionForm').last();
            const grid = async (c) => { await page.goto('about:blank'); await page.goto(app.url(where(c))); await wait(); const t = page.getByRole('tab', {name: 'Sections', exact: true}).first(); if (await t.count()) await t.click(); await page.locator('#sectionsGridContainer tr.gridRow').first().waitFor({timeout: 30000}); await wait(500); };
            const ready = async (label) => { await form().locator('input[name^="title"]').first().waitFor({timeout: 30000}); await wait(700); const boxes = await form().locator('input[type=checkbox]').evaluateAll((els) => els.map((e) => `${e.name}=${e.checked}: ${((document.querySelector(`label[for="${e.id}"]`) || e.closest('label') || e.parentElement).innerText || '').replace(/\s+/g, ' ').trim()}`)); await snap(label); return boxes; };
            const edit = async (title, label) => { const r = page.locator('#sectionsGridContainer tr.gridRow').filter({hasText: title}).first(); const id = await r.getAttribute('id'); await r.locator('a.show_extras').click(); await page.waitForTimeout(400); await page.locator(`tr#${id} + tr`).getByRole('link', {name: 'Edit', exact: true}).first().click(); return ready(label); };
            const shut = async () => { const n = asked.length; await form().getByRole('heading').first().click({timeout: 2000}).catch(() => {}); await top().getByRole('button', {name: 'Close', exact: true}).first().click(); await wait(1500); return {asked: asked.slice(n), open: await form().isVisible().catch(() => false)}; };
            await as('mgr'); await grid(S.c); await snap('se-grid'); o.path = await page.evaluate(() => ({title: document.title, tabs: [...document.querySelectorAll('[role=tab]')].map((t) => t.innerText.trim())}));
            o.articles = await edit(isOJS ? 'Articles' : 'Preprints', 'se-first'); o.shut = await shut(); await grid(S.c); await page.locator('#sectionsGridContainer').getByRole('link', {name: 'Create Section', exact: true}).click(); o.fresh = await ready('se-new'); await shut();
            if (isOJS) {
                await grid(S.c); await edit('Omitted', 'se-omitted'); const b = () => form().locator('input[name="hideAuthor"]'); await loc(page, 'section form: "Omit author names…"', b()); await b().check(); await snap('se-omitted-ticked'); o.leftUnsaved = await shut(); await snap('se-omitted-left'); await grid(S.c); o.afterLeaving = (await edit('Omitted', 'se-omitted-again')).filter((x) => /^hideAuthor/.test(x)); o.tocStill = Object.fromEntries(Object.entries((await read('toc', 'se-toc-before')).items).map(([k, x]) => [k, x.authors]));
                await b().check(); await form().getByRole('button', {name: 'Save', exact: true}).click(); await wait(2000); o.saved = (await snap('se-omitted-saved')).notices; await grid(S.c); o.afterSaving = (await edit('Omitted', 'se-omitted-reopened')).filter((x) => /^hideAuthor/.test(x)); await shut();
                const r = await all('se-omit'); o.lists = Object.fromEntries(Object.entries(r).map(([n, x]) => [n, Object.fromEntries(Object.entries(x.items).map(([k, y]) => [k, {authors: y.authors, pages: y.pages, order: y.order.join(' ')}]))]));
            }
            await signIn(page, 'admin'); o.seededContext = {}; for (const title of isOJS ? ['Articles', 'Reviews'] : ['Preprints']) { await grid('publicknowledge'); o.seededContext[title] = await edit(title, `se-pk-${title}`); await shut(); }
        });

        if (on('versions')) await sect('versions', async (o) => {
            const cut = async (label) => { const r = await all(`ve-${label}`); return Object.fromEntries(Object.entries(r).map(([n, x]) => { const y = x.items.V; return [n, y && {title: y.title, cover: y.cover && {src: y.cover.src, alt: y.cover.alt, href: y.cover.href}, keywords: y.keywords, pages: y.pages, published: y.published, details: y.details, galleys: y.galleys}]; })); };
            o.one = await cut('one'); await as('mgr'); await openAt('V', TA, 've-ta'); await right('Create New Version', 've-ask'); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: 'Yes', exact: true}).click(); await wait(2500); o.db = db('V');
            const tf = region('primary-items').locator('iframe[id*="title-control-en"]').first(); await openAt('V', TA, 've-title'); const id = (await tf.getAttribute('id')).replace(/_ifr$/, ''); await page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: 30000}); await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await page.keyboard.press('ControlOrMeta+End'); await page.keyboard.type(' second'); await page.waitForTimeout(300); await save('ve-title-saved');
            await openAt('V', 'Metadata', 've-md'); const box = page.locator('#metadata-keywords-control-en'); const kf = region('primary-items').locator('.pkpFormField').filter({has: box}); for (let n = 0; n < 6; n++) { const x = kf.locator('.pkpAutosuggest__selection button, .pkpBadge button').first(); if (!(await x.count())) break; await x.click(); await page.waitForTimeout(300); } for (const w of ['tide', 'current', 'alpha']) { await box.click(); await box.pressSequentially(w); await page.waitForTimeout(900); await box.press('Enter'); await page.waitForTimeout(500); } await save('ve-md-saved');
            await openAt('V', ENTRY, 've-entry'); const cf = region('primary-items').locator('.pkpFormField').filter({hasText: 'Cover Image'}).filter({hasNotText: /^\s*French/}).filter({hasNot: page.locator('.pkpFormField')}).first(); o.coverField = flat(await cf.innerText(), 300); const rm = cf.getByRole('button', {name: /^Remove/}).first(); if (await rm.count()) { await rm.click(); await page.waitForTimeout(600); }
            const up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST', {timeout: 30000}).catch(() => null); const ch = page.waitForEvent('filechooser', {timeout: 15000}); await cf.getByRole('button', {name: 'Upload File'}).first().click(); await (await ch).setFiles(FIG); const u = await up; o.upload = u && u.status(); await wait(1000); o.coverFieldAfter = flat(await cf.innerText(), 300); const alt = cf.getByRole('textbox').first(); if (await alt.count()) { await alt.fill('Second cover alt'); await alt.blur(); } if (isOJS) await field('pages', '5'); o.entrySaved = (await save('ve-entry-saved')).notices;
            o.drafted = await cut('drafted'); o.publish = await publish('V', 've-p2'); o.jobs = flat(JSON.stringify((await drainJobs(app)).counts || ''), 100); o.two = await cut('two');
            // version 1 taken back: one published version left
            await openAt('V', TA, 've-un'); await region('controls-left').locator('button[aria-haspopup="menu"]').last().click(); await page.waitForTimeout(400); o.versionMenu = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x)); await page.getByRole('menuitem').first().click(); await wait(900); await right(UNPUBLISH, 've-un-ask'); await page.locator('[data-cy="dialog"]').last().getByRole('button', {name: UNPUBLISH, exact: true}).click(); await wait(2200); await snap('ve-un-done'); o.dbAfter = db('V'); o.oneLeft = await cut('one-left');
        });

        if (on('press')) await sect('press', async (o) => {
            for (const w of [1280, 768, 767, 375]) {
                await G.setViewportSize({width: w, height: 900}); const x = o[w] = {};
                for (const n of Object.keys(LISTS)) for (const k of isOJS ? ['A', 'C'] : ['A', 'C', 'D']) {
                    if (w !== 1280 && k !== 'A') continue; await open(n); if (!(await item(k).count())) continue; const g = await item(k).evaluate(SCAN); const y = x[`${n} ${k}`] = {scan: g}; if (k === 'A') await shot(G, `k6-pr-${w}-${n}`, {viewport: true});
                    if (k !== 'A' || w === 768) continue; const dead = g.middle.map((s) => /^dead\S* (.*)-(.*)$/.exec(s)).filter(Boolean).map((m) => [Number(m[1]), Number(m[2])]); const h = g.cover.h; const mid = (r) => r && (r[0] + r[1]) / 2;
                    const points = {top: 3, middle: h / 2, bottom: h - 3, 'author line': mid(g.authors), keywords: mid(g.keywords), details: mid(g.details), published: mid(g.published)}; if (dead.length) { points['just above the band'] = dead[0][0] - 3; points['just below the band'] = dead[dead.length - 1][1] + 3; }
                    y.presses = {}; for (const [p, py] of Object.entries(points)) { if (py == null || py < 0 || py > h) continue; await open(n); const b = await item(k).evaluate((e) => { const i = e.querySelector('.cover img'); i.scrollIntoView({block: 'center'}); const r = i.getBoundingClientRect(); return {x: r.x + r.width / 2, y: r.y}; }); const r = await outcome(() => G.mouse.click(b.x, b.y + py)); y.presses[`${p} (${Math.round(py)} of ${h})`] = r === 'nothing' ? r : r.at; }
                }
                o[`${w} geometry`] = {}; for (const n of Object.keys(LISTS)) { const r = await read(n, `pr-geo-${w}-${n}`, {geometry: true}); if (r.wide) (o.wide = o.wide || {})[`${w} ${n}`] = r.wide; o[`${w} geometry`][n] = Object.fromEntries(Object.entries(r.items).map(([k, y]) => [k, {pages: y.pages, ...y.at}])); }
            }
            await G.setViewportSize({width: 1280, height: 900}); await loc(G, 'list: a summary\'s cover link', G.locator('.obj_article_summary .cover a, .obj_preprint_summary .cover a'));
        });

        if (on('site')) await sect('site', async (o) => {
            await G.goto(app.url('/index.php/index/en')); await idle(G); o.links = await G.locator('a').evaluateAll((as) => as.filter((a) => /search/.test(a.href)).map((a) => `${a.innerText.trim()} -> ${a.getAttribute('href').replace(/^https?:\/\/127[^/]+/, '')}`)); await shot(G, 'k6-si-home');
            const r = await G.goto(app.url('/index.php/index/en/search')); await idle(G); o.status = r && r.status(); const q = G.locator('.page_search input[name="query"]').first(); await q.fill(S.t); await Promise.all([G.waitForNavigation({timeout: 30000}).catch(() => null), q.press('Enter')]); const i = mine(await G.evaluate(LIST)); record('k6-si-search', {...(await screen(G)), info: i}); await shot(G, 'k6-si-search');
            o.items = Object.fromEntries(i.items.map(({at, ...x}) => [key(x), x])); const e = item('A').locator('.title a').first(); if (await e.count()) o.title = await outcome(() => pressText(e));
        });

        if (on('rtl')) await sect('rtl', async (o) => {
            const own = await ownServer(app); const A = own.app; const b = await launch(A); const v = await launch(A); const p = b.page; const settle = async (ms = 700) => { await idle(p); await p.waitForTimeout(ms); await idle(p); }; const L = ['ar', 'he', 'fa'];
            const grid = async (address) => { await p.goto('about:blank'); await p.goto(A.url(address)); await settle(); await p.locator('#setup-button').first().click().catch(() => {}); await settle(300); await p.locator('#languages-button').locator('visible=true').first().click().catch(() => {}); await p.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: 30000}); await settle(500); };
            try {
                await signIn(p, 'admin'); await grid('/index.php/index/en/admin/settings'); await p.locator('#languageGridContainer a').filter({hasText: 'Install Locale'}).first().click(); const f = p.locator('form#installLanguageForm'); await f.waitFor(); await settle(); for (const l of L) { const x = f.locator(`input[type=checkbox][value="${l}"]`); if (await x.count()) await x.check(); }
                const done = p.waitForResponse((r) => /install-locale|InstallLocale/.test(r.url()) && r.request().method() === 'POST', {timeout: 400000}); await f.getByRole('button', {name: 'Save', exact: true}).click(); o.install = (await done).status(); await settle(1500);
                await signIn(p, `${S.c}mgr`, {contextPath: S.c}); await grid(`/index.php/${S.c}/en/management/settings/website`); o.ticked = {}; for (const l of L) { const x = () => p.locator(`#languageGridContainer input[id^="select-cell-${l}-uiLocale"]`).first(); await x().click(); await settle(1500); o.ticked[l] = await x().isChecked(); }
                // an en dash on C beside the hyphens of the others
                if (isOJS) sql(A, `update publication_settings set setting_value='12–15' where setting_name='pages' and publication_id=${S.subs.C.pub}`);
                const overlap = (x) => x.at.pages && x.at.cover && x.at.pages.right > x.at.cover.x && x.at.pages.x < x.at.cover.right && x.at.pagesBox.y < x.at.cover.bottom && x.at.pagesBox.bottom > x.at.cover.y;
                for (const l of ['en', ...L]) for (const w of l === 'fa' ? [1280] : [1280, 768, 767]) { await v.page.setViewportSize({width: w, height: 900}); const y = o[`${l} ${w}`] = {}; for (const n of Object.keys(LISTS)) { const r = await read(n, `rt-${l}-${w}-${n}`, {l, pg: v.page, a: A, geometry: true}); y[n] = {direction: r.direction, wide: r.wide, rawKeys: r.rawKeys, items: Object.fromEntries(Object.entries(r.items).map(([k, x]) => [k, {typed: x.pages, drawn: x.at.pages, authors: x.at.authorsDrawn && {text: x.at.authorsDrawn.text, x: x.at.authorsDrawn.x, right: x.at.authorsDrawn.right}, summary: x.at.summary, cover: x.at.cover, onCover: overlap(x) || false, details: x.details}]))}; } }
            } finally { await b.close(); await v.close(); own.close(); }
        });
    } finally { fact('asked', asked); record('k6-facts', facts, {merge: true}); await close(); await guest.close(); }
});
