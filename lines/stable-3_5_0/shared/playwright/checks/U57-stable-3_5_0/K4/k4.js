// U57 on stable-3_5_0, claim check chunk K4: languages other than English and French
// (lines/stable-3_5_0/docs/specs/U57-languages-and-locales.md: the languages' names in Fields, Rules 21a to 21c, the Side effects'
// email texts of an installed language; td2, td9, td10; A13, A18; retired A4, A9, A15). Helpers: ../K1/lib.js, which uses ../K2/lib.js.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U57-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=<part> node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U57-stable-3_5_0/K4/k4.js
//
// Every part seeds its own scratch contexts (tag u57vk4) on the fleet under the app's shared lock, which the script takes itself and
// gives back once the fleet is copied (never wrap the run in bin/app-lock.sh); languages change on the kit's ownServer() copy alone.
// The copy drops the other scratch contexts first: each change on the site's list saves every journal again.
// Parts run side by side through bin/par.sh.
//   names     Fields "Locale" (both lists), the block, "Change Language", two scripts of one language; td2; A9, A15: uz_Latn and
//             zh_Hant alone, then uz, zh_Hans, fr, cnr, lol, ja beside them; read in en, fr_CA, cnr, lol, ja, uz; one script
//             ticked, disabled, removed while the other stays
//   rtl       Rule 21b: every right-to-left language offered; home, item, readers, category at four widths, site, editorial pages
//   tags      Rule 21c, A18, td9: "Insert Tag" in en, id, ms, in the "Custom Page" window and the "Static Pages" window {OJS OMP}
//   crossref  {OJS} A18, td9: the publisher notice in Arabic; a deposit answered with a warning, read in en, ms, vi; the same from
//             the command line. The agency is the local stand-in checks/sync/pkp-lib-13508/crossref-stub.js, never Crossref
//   emails    Side effects, A13, td10: German and French under "Forms" alone, "UI" alone, both; Settings › Workflow's tabs
// Facts: facts-<part>-<run>-<app>.json; a step that stopped says FAILED there and the run exits 0. No assertions: the reader judges.
const fs = require('fs');
const net = require('net');
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, signOut, record, tag, sql, rawKeys, loc, outFile, ownServer, screen} = require('../../../probe');
const L = require('../K1/lib.js');
const K2 = require('../K2/lib.js');
const {T, sleep, flat, rel, snap, settle} = L;
const REPO = path.resolve(__dirname, '../../../../../../..');

const PARTS = (process.env.PART || 'names,rtl,tags,crossref,emails').split(',');
const BLOCK = 'languagetoggleblockplugin';
const ITEM = {ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'};
const CAT = {ojs: 'catalog/category', omp: 'catalog/category', ops: 'preprints/category'};

// Direction facts of a page, and of a reader page (both from main's checks/U57/I1/i1.js).
const DIR = () => {
    const r = (e) => { if (!e) return null; const b = e.getBoundingClientRect(); return [Math.round(b.x), Math.round(b.width)]; }; const q = (s) => document.querySelector(s);
    const h = q('header.header_view, header.header_viewable_file'); const f = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const ret = h && h.querySelector('a.return'); const dl = h && h.querySelector('a.download'); const ti = h && h.querySelector('a.title, span.title');
    return {lang: document.documentElement.lang, htmlDir: document.documentElement.getAttribute('dir'), bodyDir: document.body.getAttribute('dir'), direction: getComputedStyle(document.body).direction,
        main: r(q('.pkp_structure_main') || q('main')), sidebar: r(q('.pkp_structure_sidebar')), sideNav: r(q('.app__nav')), initials: r(q('[data-cy="app-user-nav"]')),
        reader: h ? {arrow: r(ret), title: r(ti), titleDirection: ti && getComputedStyle(ti).direction, download: dl && {text: f(dl), at: r(dl)}} : undefined,
        scroll: {window: document.documentElement.clientWidth, page: document.documentElement.scrollWidth}, h1: f(q('h1'))};
};

forEachApp(async (app) => {
    const isOPS = app.name === 'ops', isOMP = app.name === 'omp', isOJS = app.name === 'ojs';
    const both = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
    const mk = async (k, over = {}, more = {}) => {
        const p = tag(`u57vk4${k}`).slice(0, 30); const u = (s, roles, givenName, familyName) => ({username: `${p}${s}`, roles, givenName, familyName});
        const r = await app.api.createContext({tag: p, sidebar: [BLOCK], context: {name: {en: `English ${k}`, fr_CA: `Nom ${k}`}, acronym: 'KVK', contactName: 'K4 Contact', contactEmail: `${p}c@mail.test`, country: 'CA', ...over},
            users: [u('mg', ['manager'], 'Mia', 'Manager'), u('au', ['author'], 'Ari', 'Author'), u('se', ['sectionEditor'], 'Sena', 'Section'), u('rd', ['reader'], 'Rik', 'Reader')],
            ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE'}]} : {}), ...more});
        return {path: p, id: r.contextId, mg: `${p}mg`, au: `${p}au`, se: `${p}se`, rd: `${p}rd`, raw: r};
    };
    const C = app.contextTables;
    /** The copy without the other scratch contexts; the tables that hold their submissions back are emptied of them first. */
    const prune = (A, S) => {
        const keep = Object.values(S).filter((x) => x && x.id && x.path).map((x) => x.id).join(','); const others = `select ${C.id} from ${C.table} where path<>'publicknowledge' and ${C.id} not in (${keep})`; const did = [];
        for (let i = 0; i < 15; i++) try { did.push(sql(A, `delete from ${C.table} where ${C.id} in (${others})`).trim()); return did.join(' '); } catch (e) {
            const t = /on table "(\w+)"\s*DETAIL:\s*Key \(submission_id\)/.exec(String(e.message) + String(e.stderr || '')); if (!t) return flat(`${did.join(' ')} ${e.message}`, 300);
            sql(A, `delete from ${t[1]} where submission_id in (select submission_id from submissions where context_id in (${others}))`); did.push(t[1]);
        }
        return did.join(' ');
    };
    const web = (A, j, l = 'en') => A.url(`/index.php/${j.path}/${l}/management/settings/website`);
    const begin = async (fact, seed, config) => {
        let S, own; if (config) { K2.lock.app = app.name; K2.lock.off = false; await K2.take(); try { S = await seed(); own = await ownServer(app, {config}); } finally { await K2.give(); K2.lock.off = true; } } else ({S, own} = await L.seedAndCopy(app, seed));
        fact('seed', {...Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v && v.path ? v.path : v])), pruned: prune(own.app, S)});
        const A = own.app; const a = await launch(A); const u = await launch(A); a.page.setDefaultTimeout(T); u.page.setDefaultTimeout(T);
        const ev = L.watch(a.page); const evu = L.watch(u.page);
        return {S, own, A, page: a.page, up: u.page, ev, evu, st: L.site(A, a.page, ev), end: async () => { await a.close(); await u.close(); await own.close(); }};
    };
    const names = (pg, id) => pg.locator(`#${id} tr.gridRow`).evaluateAll((rs) => rs.map((r) => {
        const g = (e) => e.innerText.replace(/\s+/g, ' ').trim(); const code = r.id.replace(/^.*-row-/, ''); const arrow = r.querySelector('a.show_extras'); const a = arrow ? g(arrow) : '';
        return `${code}=${[...r.querySelectorAll('td')].map(g).map((x) => (a && x.startsWith(a) ? x.slice(a.length).trim() : x)).find((x) => x && x !== code)}`;
    }));
    /** The initials menu: its heading, the language links, the ticked one starred. */
    const menu = async (pg, name) => {
        const m = pg.locator('[data-cy="app-user-nav"]:visible').last(); if (!(await m.count())) return 'no initials menu';
        await m.locator('button').first().click(); await sleep(700); const o = await m.locator('nav').first().evaluate((n) => ({heading: (n.querySelector('div.text-base-bold') || {innerText: null}).innerText, links: [...n.querySelectorAll('a[href*="setLocale"]')].map((a) => a.textContent.replace(/\s+/g, ' ').trim() + (a.querySelector('svg') ? '*' : ''))}));
        if (name) await snap(pg, name, o); await m.locator('button').first().click().catch(() => {}); await sleep(300); return o;
    };
    const block = (pg) => pg.evaluate(() => { const b = document.querySelector('.block_language'); return b ? {heading: b.querySelector('h2, .title').innerText.trim(), links: [...b.querySelectorAll('li')].map((l) => l.innerText.trim())} : null; });

    const run = {
        // ---------------------------------------------------------------------------------------------------- names
        async names(fact) {
            const {S, A, page, up, evu, st, end} = await begin(fact, async () => ({J: await mk('n', both)})); const J = S.J; const v = await launch(A); const vp = v.page;
            const site = (l) => names(page, 'languageGridContainer').then((rows) => ({rows, l}));
            const visitor = async (l, name) => { await vp.goto(A.url(`/index.php/${J.path}/${l}`)); await settle(vp, 200); const b = await block(vp); await snap(vp, name, {block: b}); return b; };
            const journal = async (l, name) => {
                await L.openLists(up, web(A, J, l)); const o = {website: await names(up, 'languageGridContainer'), submission: await names(up, 'submissionLanguageGridContainer')}; await snap(up, `${name}-lists`, o); o.menu = await menu(up, `${name}-menu`); return o;
            };
            const tick = async (code, col) => (await L.press(up, evu, `names-tick-${code}-${col}`, 'site', code, col)).notices;
            try {
                await signIn(page, 'admin'); await signIn(up, J.mg, {contextPath: J.path});
                await fact.step('window', async () => { await st.land(); const w = await st.openInstall('names-window'); await loc(page, 'a language box of "Install Locale"', w.form.locator('input[value="uz_Latn"]')); await st.closeInstall(); return {boxes: w.labels.length, some: w.labels.filter((x) => /\((uz|uz_Latn|zh_Hans|zh_Hant|cnr|lol|fr|ja|es|es_MX|bs|bs_Latn|sr_Cyrl|sr_Latn|fa|fa_AF|pt|pt_BR|nb|nn)\)$/.test(x))}; });
                await fact.step('one-script', async () => {
                    const r = await st.install(['uz_Latn', 'zh_Hant'], 'names-one'); const o = {notices: r.notices, site: await site(), journal: await journal('en', 'names-one-J')};
                    await tick('uz_Latn', 'uiLocale'); await tick('zh_Hant', 'uiLocale'); await up.reload(); await settle(up, 500); o.menu = await menu(up, 'names-one-ticked-menu'); o.block = await visitor('en', 'names-one-home'); return o;
                });
                await fact.step('both-installed-one-ticked', async () => {
                    const r = await st.install(['uz', 'zh_Hans', 'fr', 'cnr', 'lol', 'ja'], 'names-all'); const o = {notices: r.notices, ms: r.ms, site: await site(), journal: await journal('en', 'names-all-J')}; o.block = await visitor('en', 'names-all-home'); return o;
                });
                await fact.step('ticked', async () => { await L.openLists(up, web(A, J)); const o = {}; for (const c of ['uz', 'zh_Hans', 'fr', 'cnr', 'lol', 'ja']) o[c] = await tick(c, 'uiLocale'); for (const c of ['fr', 'cnr', 'uz', 'uz_Latn']) await tick(c, 'formLocale'); o.grids = await L.grids(up); return o; });
                for (const l of ['en', 'fr_CA', 'cnr', 'lol', 'ja', 'uz']) await fact.step(`journal-${l}`, async () => {
                    const o = await journal(l, `names-${l}-J`); await up.goto(A.url(`/index.php/${J.path}/${l}/management/settings/context`)); await settle(up, 700); o.formButtons = (await up.locator('.pkpFormLocales:visible').first().locator('button').allInnerTexts()).map((x) => flat(x)); await snap(up, `names-${l}-settings`, {b: o.formButtons});
                    o.block = await visitor(l, `names-${l}-home`); const k = await rawKeys(up).catch(() => []); o.codesOnSettings = k.length; return o;
                });
                await fact.step('people', async () => {
                    const o = {}; for (const [k, at] of [['se', 'dashboard/editorial'], ['au', 'dashboard/mySubmissions'], ['rd', 'user/profile']]) for (const l of ['en', 'cnr']) { await signIn(up, J[k], {contextPath: J.path}); await up.goto(A.url(`/index.php/${J.path}/${l}/${at}`)); await settle(up, 700); o[`${k} ${l}`] = await menu(up, `names-${k}-${l}-menu`); } await signIn(up, J.mg, {contextPath: J.path}); return o;
                });
                for (const l of ['en', 'fr_CA', 'cnr', 'ja', 'uz']) await fact.step(`site-${l}`, async () => {
                    const o = {}; await page.goto(A.url(`/index.php/index/${l}/admin`)); await settle(page, 400); o.administration = await menu(page, `names-site-${l}-administration`); await page.goto(A.url(`/index.php/index/${l}/admin/contexts`)); await settle(page, 400); o.hosted = await menu(page, `names-site-${l}-hosted`);
                    await st.land(l); o.list = await names(page, 'languageGridContainer'); o.siteSettings = await menu(page, `names-site-${l}-settings`);
                    if (l === 'cnr') { const w = await st.openInstall('names-window-cnr'); o.window = w.labels.filter((x) => /\((es_MX|pt_BR|sr_Latn|de)\)$/.test(x)); await st.closeInstall(); } return o;
                });
                await fact.step('press-montenegrin', async () => {
                    await page.goto(A.url('/index.php/index/en/admin')); await settle(page, 400); const m = page.locator('[data-cy="app-user-nav"]:visible').last(); await m.locator('button').first().click(); await sleep(600);
                    await Promise.all([page.waitForURL(/cnr/, {timeout: T}), m.locator('a[href*="setLocale/cnr"]').first().click()]); await settle(page, 600); const o = {at: rel(page.url()), menu: await menu(page, 'names-pressed-cnr'), braces: (await page.locator('body').innerText()).match(/\{\$[^}]*\}/g)}; await page.goto(A.url('/index.php/index/en/admin')); return o;
                });
                await fact.step('one-script-disabled', async () => {
                    const r = await st.enable('uz', 'names-disable-uz'); const o = {notices: r.notices, site: await site(), journal: await journal('en', 'names-disabled-J')}; o.block = await visitor('en', 'names-disabled-home'); await up.goto(A.url(`/index.php/${J.path}/en/management/settings/context`)); await settle(up, 700); o.formButtons = await up.locator('.pkpFormLocales:visible').first().locator('button').allInnerTexts(); return o;
                });
                await fact.step('one-script-removed', async () => { const r = await st.remove('uz', 'names-remove-uz'); return {notices: r.notices, same: r.same, reload: r.reload, journal: await journal('en', 'names-removed-J'), block: await visitor('en', 'names-removed-home')}; });
            } finally { await v.close(); await end(); }
        },

        // ---------------------------------------------------------------------------------------------------- rtl
        async rtl(fact) {
            const {S, A, page, up, evu, st, end} = await begin(fact, async () => {
                const J = await mk('r', both, {categories: [{path: 'sci', title: 'Science'}, {path: 'bare', title: 'Bare'}], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}]} : {})});
                const files = isOMP ? {decisions: ['skipExternalReview', 'sendToProduction'], publicationFormats: [{name: 'PDF', file: 'article.pdf'}, {name: 'HTML', file: 'article.html'}]}
                    : {galleys: [{label: 'PDF', file: isOPS ? 'preprint.pdf' : 'article.pdf'}, {label: 'HTML', file: isOPS ? 'preprint.html' : 'article.html'}], ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {})};
                const sub = async (k, o) => (await app.api.createSubmission({tag: `${J.path}${k}`, context: J.path, submitter: J.au, title: `Quokka ${k}`, ...o})).submissionId;
                return {J, live: await sub('l', {published: true, categories: ['sci'], ...files}), sent: await sub('s', {}), draft: await sub('d', {submitted: false}), issue: isOJS ? J.raw.issues[0] : null};
            });
            const J = S.J; const v = await launch(A); const vp = v.page; vp.setDefaultTimeout(T); const RTL = ['ar', 'ckb', 'fa', 'fa_AF', 'he', 'ps', 'ur'];
            const at = async (pg, address, name, ms = 400) => { const r = await pg.goto(A.url(`/index.php/${address}`)); await settle(pg, ms); const d = await pg.evaluate(DIR); await snap(pg, name, {dir: d}); return {status: r && r.status(), at: rel(pg.url()).replace(`/index.php/${J.path}`, ''), ...d}; };
            /** Press a file link on the page; the reader page it opens, its own frame, its arrow and "Download". */
            const reader = async (from, link, name, l) => {
                await vp.goto(A.url(`/index.php/${from}`)); await settle(vp, 300); const a = vp.locator(link).first(); if (!(await a.count())) return 'no such link'; const was = vp.url();
                const dl = vp.waitForEvent('download', {timeout: 15_000}).then((d) => `download ${d.suggestedFilename()}`).catch(() => null); const nav = vp.waitForURL((u) => u.href !== was, {timeout: 15_000, waitUntil: 'load'}).then(() => 'page').catch(() => null);
                await a.click(); const how = await Promise.race([dl.then((x) => x || nav), nav.then((x) => x || dl)]); if (how !== 'page') return how; await settle(vp, 2500);
                const o = await vp.evaluate(DIR); const fr = []; for (const f of vp.frames().filter((x) => x !== vp.mainFrame())) fr.push(await f.evaluate(() => `dir=${document.documentElement.getAttribute('dir')} lang=${document.documentElement.getAttribute('lang')} ${getComputedStyle(document.body).direction}`).catch(() => null)); o.frames = fr; await snap(vp, name, {dir: o}); const opened = vp.url();
                if (l === 'ar') {
                    const d = vp.locator('header a.download').first(); if (await d.count()) { const w = vp.waitForEvent('download', {timeout: 15_000}).then((x) => x.suggestedFilename()).catch(() => 'nothing'); await d.click(); o.downloadPressed = await w; if (vp.url() !== opened) { await vp.goto(opened); await settle(vp, 500); } }
                    await vp.locator('header a.return').first().click(); await settle(vp, 800); const b = await vp.evaluate(DIR); o.arrowPressed = {at: rel(vp.url()).replace(`/index.php/${J.path}`, ''), direction: b.direction};
                } return o;
            };
            try {
                await signIn(page, 'admin');
                await fact.step('install', async () => { await st.land(); const w = await st.openInstall('rtl-window'); const offered = await w.form.locator('input[type=checkbox]').evaluateAll((b) => b.map((x) => x.value)); const want = RTL.filter((c) => offered.includes(c)); await st.closeInstall(); const r = await st.install(want, 'rtl-install'); S.want = want; return {offered: want, notOffered: RTL.filter((c) => !want.includes(c)), notices: r.notices, list: r.reload}; });
                await fact.step('ticked', async () => { await signIn(up, J.mg, {contextPath: J.path}); await L.openLists(up, web(A, J)); for (const c of S.want) await L.press(up, evu, `rtl-tick-${c}`, 'site', c, 'uiLocale'); await L.press(up, evu, 'rtl-tick-ar-forms', 'site', 'ar', 'formLocale'); return {grids: await L.grids(up)}; });
                await fact.step('languages', async () => { const o = {}; for (const l of ['en', ...S.want]) o[l] = {home: await at(vp, `${J.path}/${l}`, `rtl-${l}-home`), dashboard: await at(up, `${J.path}/${l}/dashboard/editorial`, `rtl-${l}-dashboard`, 700)}; return o; });
                const item = `${ITEM[app.name]}/${S.live}`; const file = (k) => (isOMP ? `.entry_details a.cmp_download_link, a[href*="/catalog/view/"]` : 'a.obj_galley_link');
                for (const l of ['ar', 'en']) await fact.step(`public-${l}`, async () => {
                    const o = {item: await at(vp, `${J.path}/${l}/${item}`, `rtl-${l}-item`), login: await at(vp, `${J.path}/${l}/login`, `rtl-${l}-login`), notFound: await at(vp, `${J.path}/${l}/nosuchpage`, `rtl-${l}-404`), site: await at(vp, `index/${l}`, `rtl-${l}-site`)};
                    await vp.goto(A.url(`/index.php/${J.path}/${l}/${item}`)); await settle(vp, 300); o.links = await vp.locator(file()).evaluateAll((e) => e.map((a) => `${a.innerText.replace(/\s+/g, ' ').trim()} ${a.getAttribute('href').replace(/^.*\/(article|catalog|preprint)\//, '')}`));
                    const hrefs = await vp.locator(file()).evaluateAll((e) => [...new Set(e.map((a) => a.getAttribute('href')))]);
                    for (let i = 0; i < hrefs.length; i++) o[`file${i + 1}`] = await reader(`${J.path}/${l}/${item}`, `a[href="${hrefs[i]}"]`, `rtl-${l}-file${i + 1}`, l);
                    if (S.issue) { o.issuePage = await at(vp, `${J.path}/${l}/issue/view/${S.issue.id}`, `rtl-${l}-issue`); o.issueFile = await reader(`${J.path}/${l}/issue/view/${S.issue.id}`, 'a.obj_galley_link[href*="/issue/view/"]', `rtl-${l}-issue-file`, l); }
                    return o;
                });
                await fact.step('widths', async () => {
                    const o = {}; const pages = {home: '', about: 'about', contact: 'about/contact', submissions: 'about/submissions', masthead: 'about/editorialMasthead', privacy: 'about/privacy', login: 'login', register: 'user/register', search: 'search', searchResults: 'search/search?query=Quokka', searchNothing: 'search/search?query=zzzz', item, category: `${CAT[app.name]}/sci`, ...(isOJS ? {archive: 'issue/archive', currentIssue: 'issue/current'} : isOMP ? {catalog: 'catalog'} : {preprints: 'preprints', section: 'preprints/section/preprints'})};
                    for (const l of ['en', 'ar']) { for (const [k, p] of Object.entries(pages)) { const d = await at(vp, `${J.path}/${l}/${p}`, `rtl-${l}-width-${k}`, 150); o[`${l} ${k}`] = `${d.status} ${d.direction} ${d.scroll.page}/${d.scroll.window}`; } for (const [k, p] of Object.entries({site: '', siteAbout: 'about', siteLogin: 'login'})) { const d = await at(vp, `index/${l}/${p}`, `rtl-${l}-width-${k}`, 150); o[`${l} ${k}`] = `${d.status} ${d.direction} ${d.scroll.page}/${d.scroll.window}`; } }
                    for (const w of [768, 767]) { await vp.setViewportSize({width: w, height: 900}); const d = await at(vp, 'index/ar', `rtl-ar-width-site-${w}`, 150); o[`ar site ${w}`] = `${d.direction} ${d.scroll.page}/${d.scroll.window}`; } await vp.setViewportSize({width: 1280, height: 900}); return o;
                });
                await fact.step('category', async () => { const o = {}; for (const l of ['en', 'ar', 'he', 'ur'].filter((x) => x === 'en' || S.want.includes(x))) for (const w of [1280, 768, 767, 390]) { await vp.setViewportSize({width: w, height: 900}); for (const c of ['sci', 'bare']) { const d = await at(vp, `${J.path}/${l}/${CAT[app.name]}/${c}`, `rtl-${l}-category-${c}-${w}`, 200); o[`${l} ${c} ${w}`] = `${d.status} ${d.direction} ${d.scroll.page}/${d.scroll.window}`; } const h = await at(vp, `${J.path}/${l}`, `rtl-${l}-home-${w}`, 200); o[`${l} home ${w}`] = `${h.direction} ${h.scroll.page}/${h.scroll.window}`; } await vp.setViewportSize({width: 1280, height: 900}); return o; });
                for (const l of ['ar', 'en']) await fact.step(`editorial-${l}`, async () => {
                    const o = {settings: await at(up, `${J.path}/${l}/management/settings/website`, `rtl-${l}-website`, 800), workflow: await at(up, `${J.path}/${l}/dashboard/editorial?workflowSubmissionId=${S.sent}`, `rtl-${l}-workflow`, 2500), profile: await at(up, `${J.path}/${l}/user/profile`, `rtl-${l}-profile`, 800), stats: await at(up, `${J.path}/${l}/stats/editorial/editorial`, `rtl-${l}-stats`, 800)};
                    o.administration = await at(page, `index/${l}/admin`, `rtl-${l}-admin`); await signIn(vp, J.au, {contextPath: J.path}); o.wizard = await at(vp, `${J.path}/${l}/submission?id=${S.draft}`, `rtl-${l}-wizard`, 1500); await vp.goto(A.url(`/index.php/${J.path}/en/index`)); await signOut(vp).catch(() => {}); return o;
                });
                for (const l of ['en', 'ar']) await fact.step(`boxes-${l}`, async () => {
                    await up.goto(A.url(`/index.php/${J.path}/${l}/management/settings/context`)); await settle(up, 800); const other = l === 'en' ? 'ar' : 'en'; const b = up.locator('#masthead .pkpFormLocales button').filter({hasText: l === 'en' ? 'Arabic' : 'الإنجليزية'}).first();
                    if (!(await up.locator(`[id$="-control-${other}"]:visible`).count())) await b.click().catch(() => {}); await sleep(1200); await K2.editorsReady(up); const shown = up.locator('#masthead input[id$="name-control-ar"]').first(); await shown.fill('مجلة (1) abc'); await sleep(300);
                    const o = await up.evaluate(() => ({buttons: [...document.querySelectorAll('#masthead .pkpFormLocales button')].map((e) => e.innerText.trim()), plain: [...document.querySelectorAll('#masthead input[id*="name-control-"]')].map((e) => { const c = getComputedStyle(e); return `${e.id} dir=${e.getAttribute('dir')} ${c.direction} align=${c.textAlign} class=${e.className} / ${e.closest('.pkpFormField').className.slice(0, 120)}`; }), formatted: (window.tinymce ? window.tinymce.get() : []).filter((e) => /-(ar|en)$/.test(e.id)).slice(0, 4).map((e) => `${e.id} dir=${e.getBody().getAttribute('dir')} ${getComputedStyle(e.getBody()).direction}`)})); await snap(up, `rtl-boxes-${l}`, o); await up.goto('about:blank'); return o;
                });
            } finally { await v.close(); await end(); }
        },

        // ---------------------------------------------------------------------------------------------------- tags
        async tags(fact) {
            const {S, A, page, up, evu, st, end} = await begin(fact, async () => ({J: await mk('t', both, {supportName: 'Sam Support', supportEmail: 'sam.support@mail.test', supportPhone: '555-0142', ...(isOPS ? {} : {plugins: {staticpagesplugin: {enabled: true}}})})}));
            const J = S.J; const form = () => up.locator('form#navigationMenuItemsForm:visible').first();
            const openNew = async (l) => {
                await up.goto('about:blank'); await up.goto(web(A, J, l)); await settle(up, 800); await K2.topTab(up, 'setup'); await K2.sideTab(up, 'navigationMenus').catch(() => K2.sideTab(up, 'nav'));
                await up.locator('a[id*="addNavigationMenuItem"]:visible').first().click(); await form().locator('select[name="menuItemType"]').waitFor(); await settle(up, 700); await form().locator('select[name="menuItemType"]').selectOption('NMI_TYPE_CUSTOM'); await sleep(900);
            };
            const editor = async (f, field) => { const id = await f.locator(`textarea[name="${field}"]`).first().getAttribute('id'); await up.waitForFunction((i) => !!window.tinymce?.get(i)?.initialized, id, {timeout: T}); return id; };
            const openMenu = async (id) => { const box = up.locator(`[id="${id}"] ~ .tox-tinymce`).first(); await box.getByRole('button', {name: 'Insert Tag', exact: true}).click(); await sleep(800); return (await up.locator('.tox-menu:visible .tox-collection__item').allInnerTexts()).map((x) => flat(x)); };
            try {
                await signIn(page, 'admin'); await fact.step('install', async () => { const r = await st.install(['id', 'ms'], 'tags-install'); return {notices: r.notices, list: r.reload}; });
                await fact.step('ticked', async () => { await signIn(up, J.mg, {contextPath: J.path}); await L.openLists(up, web(A, J)); for (const c of ['id', 'ms']) await L.press(up, evu, `tags-tick-${c}`, 'site', c, 'uiLocale'); return {grids: await L.grids(up)}; });
                for (const l of ['en', 'id', 'ms']) await fact.step(`custom-${l}`, async () => {
                    await openNew(l); const f = form(); const id = await editor(f, 'content[en]'); const o = {menu: await openMenu(id)}; await snap(up, `tags-${l}-menu`, o); await L.shot(up, `tags-${l}-menu-open`, {viewport: true}).catch(() => {}); await loc(up, `"Insert Tag" items (${l})`, up.locator('.tox-menu:visible .tox-collection__item'));
                    if (!(await up.locator('.tox-menu:visible').count())) await openMenu(id); await up.locator('.tox-menu:visible .tox-collection__item').last().click(); await sleep(500); o.boxAfterEmail = flat(await up.frameLocator(`[id="${id}_ifr"]`).locator('body').textContent());
                    await up.keyboard.type(' / '); await openMenu(id); await up.locator('.tox-menu:visible .tox-collection__item').nth(3).click(); await sleep(500); o.boxAfterPhone = flat(await up.frameLocator(`[id="${id}_ifr"]`).locator('body').textContent()); await snap(up, `tags-${l}-typed`, o);
                    await f.locator('input[name="title[en]"]').fill(`Help ${l}`); await f.locator('input[name="path"]').fill(`help${l}`); await sleep(400); const w = up.waitForResponse((r) => /update-navigation-menu-item/.test(r.url()), {timeout: T}).catch(() => null); await f.locator('button[type=submit], button.submitFormButton').first().click(); const r = await w; await settle(up, 900); const s = await snap(up, `tags-${l}-saved`); o.saved = {status: r && r.status(), windowGone: !(await f.isVisible().catch(() => false)), notices: s.notices};
                    { const row = up.locator('table[id^="component-grid-navigationmenus-navigationmenuitemsgrid-"] tr.gridRow').filter({hasText: `Help ${l}`}).first(); await row.locator('a.show_extras').first().click(); await sleep(500); await row.locator('xpath=following-sibling::tr[1]').locator('a[id*="-edit"]').first().click(); await form().waitFor(); await settle(up, 900); const again = await editor(form(), 'content[en]'); o.boxOpenedAgain = flat(await up.frameLocator(`[id="${again}_ifr"]`).locator('body').textContent()); await snap(up, `tags-${l}-opened-again`, o); }
                    const v = await launch(A); for (const x of ['en', l]) { await v.page.goto(A.url(`/index.php/${J.path}/${x}/help${l}`)); await settle(v.page, 200); o[`page-${x}`] = flat(await v.page.locator('.pkp_structure_main .page, .page').first().innerText().catch(() => null)); await snap(v.page, `tags-${l}-page-${x}`); } await v.close(); return o;
                });
                if (!isOPS) for (const l of ['en', 'id', 'ms']) await fact.step(`static-${l}`, async () => {
                    await up.goto('about:blank'); await up.goto(web(A, J, l)); await settle(up, 800); await up.locator('[id="staticPages-button"]').first().click(); await up.locator('#staticPageGridContainer .header a, #staticPageGridContainer a[id*="addStaticPage"]').first().click(); const f = up.locator('form#staticPageForm:visible').first(); await f.waitFor(); await settle(up, 900); const id = await editor(f, 'content[en]'); const o = {menu: await openMenu(id)}; await snap(up, `tags-${l}-static-menu`, o); await up.keyboard.press('Escape'); return o;
                });
            } finally { await end(); }
        },

        // ---------------------------------------------------------------------------------------------------- crossref
        async crossref(fact) {
            if (!isOJS) { fact('not-here', 'the texts are a journal\'s alone'); return; }
            const {startStub, ensureCa, fetchSchemas} = require(path.join(REPO, 'shared/playwright/checks/sync/pkp-lib-13508/crossref-stub.js')); const DIRX = path.join(REPO, '.reports/issues-doi-stand-in');
            process.env.PHP_INI_SCAN_DIR = `:${ensureCa(DIRX).iniDir}`; await fetchSchemas(DIRX); const got = []; let warnings = 1;
            const port = await new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); });
            const stub = await startStub({dir: DIRX, port, logFile: outFile('crossref-stand-in.log'), depositDir: outFile('crossref-deposits.d'), handle: (method, address, body) => {
                if (method !== 'POST' || !/\/v2\/deposits/.test(address)) return null; const doi = (/<doi>([^<]*)/.exec(body) || [])[1]; got.push(doi);
                return {status: 200, type: 'application/xml', note: 'warning', body: `<?xml version="1.0" encoding="UTF-8"?>\n<doi_batch_diagnostic status="completed" sp="stand-in"><submission_id>1500000001</submission_id><batch_id>stand-in-batch</batch_id><record_diagnostic status="Warning"><doi>${doi}</doi><msg>Added with conflict: WARNING-FROM-CROSSREF</msg></record_diagnostic><batch_data><record_count>1</record_count><success_count>0</success_count><warning_count>${warnings}</warning_count><failure_count>0</failure_count></batch_data></doi_batch_diagnostic>\n`};
            }});
            const proxy = `"http://127.0.0.1:${stub.port || port}"`; const plug = {plugins: {crossrefplugin: {enabled: true, settings: {depositorName: 'K4 Depositor', depositorEmail: 'k4dep@mail.test', username: 'k4user', password: 'k4pass'}}}, registrationAgency: 'crossrefplugin', enabledDoiTypes: ['publication'], doiPrefix: '10.1234'};
            const {S, A, page, up, evu, st, end} = await begin(fact, async () => {
                const N = await mk('x', both, plug); const W = await mk('w', both, {...plug, publisherInstitution: 'K4 Press', onlineIssn: '0378-5955', issues: [{volume: 1, number: 1, year: 2026, published: true}]}); const ids = [];
                for (const k of ['a', 'b', 'c']) ids.push((await app.api.createSubmission({tag: `${W.path}${k}`, context: W.path, submitter: W.au, title: `Warned ${k}`, published: true, issue: {volume: 1, number: 1, year: 2026}, galleys: [{label: 'PDF', file: 'article.pdf'}]})).submissionId); return {N, W, ids};
            }, [['proxy', 'http_proxy', proxy], ['proxy', 'https_proxy', proxy]]);
            const tool = (script, args) => new Promise((resolve) => { const h = spawn('php', [script, ...args], {cwd: A.root, env: {...process.env, PKP_CONFIG_FILE: A.configFile}}); let out = '', err = ''; h.stdout.on('data', (d) => { out += d; }); h.stderr.on('data', (d) => { err += d; }); h.on('close', (code) => resolve({code, out: flat(out, 2500), err: flat(err, 1200)})); });
            const row = (id) => up.locator(`[id$="-${id}"].listPanel__item--doi:visible`).first(); const dois = async (l) => { await up.goto('about:blank'); await up.goto(A.url(`/index.php/${S.W.path}/${l}/dois`)); await up.locator('.listPanel__item--doi').first().waitFor({timeout: T}); await settle(up, 900); };
            try {
                await signIn(page, 'admin'); await fact.step('install', async () => { const r = await st.install(['ar', 'ms', 'vi'], 'crossref-install'); return {notices: r.notices}; });
                await fact.step('publisher-notice', async () => {
                    await signIn(up, S.N.mg, {contextPath: S.N.path}); await L.openLists(up, web(A, S.N)); await L.press(up, evu, 'crossref-tick-ar', 'site', 'ar', 'uiLocale'); const o = {};
                    for (const l of ['en', 'ar']) {
                        await up.goto('about:blank'); await up.goto(A.url(`/index.php/${S.N.path}/${l}/management/settings/distribution`)); await settle(up, 800); const t = up.locator('#dois-button'); await t.first().click(); await settle(up, 500); for (const b of await up.locator('#dois [role=tab]:visible').all()) { await b.click(); await settle(up, 300); if (await up.locator('#dois .pkpNotification--warning:visible').count()) break; }
                        const n = up.locator('.pkpNotification--warning:visible').first(); const x = {text: flat(await n.innerText().catch(() => null), 700), links: await n.locator('a').evaluateAll((a) => a.map((e) => `${e.innerText.trim()} -> ${e.getAttribute('href')}`)).catch(() => null)}; await snap(up, `crossref-notice-${l}`, x); await loc(up, `Crossref's notice (${l})`, n.locator('a'));
                        const [tab] = await Promise.all([up.context().waitForEvent('page', {timeout: 10_000}).catch(() => null), n.locator('a').first().click().catch(() => {})]); const p = tab || up; await p.waitForLoadState('load').catch(() => {}); await settle(p, 900); x.pressed = {newTab: !!tab, at: decodeURIComponent(rel(p.url())), title: await p.title().catch(() => null), text: flat(await p.locator('body').innerText().catch(() => null), 240)}; await snap(p, `crossref-notice-${l}-pressed`, x.pressed); if (tab) await tab.close(); o[l] = x;
                    } return o;
                });
                await fact.step('deposit-with-a-warning', async () => {
                    await signIn(up, S.W.mg, {contextPath: S.W.path}); await L.openLists(up, web(A, S.W)); for (const c of ['ms', 'vi']) await L.press(up, evu, `crossref-tick-${c}`, 'site', c, 'uiLocale'); await dois('en'); await row(S.ids[0]).locator('input[type=checkbox]').first().check();
                    await up.locator('.doiListPanel:visible').getByRole('button', {name: 'Bulk Actions'}).click(); await sleep(400); await up.locator('.pkpDropdown__action:visible').filter({hasText: /^\s*Deposit DOIs\s*$/}).first().click(); const d = up.getByRole('dialog').last(); await d.waitFor(); await sleep(500); evu.cut(); await d.getByRole('button', {name: 'Deposit DOIs', exact: true}).click(); await settle(up, 1500); const s = await snap(up, 'crossref-deposit'); const o = {notices: s.notices, dialog: flat(s.text && s.text.dialog, 400)}; const jobs = []; for (let i = 0; i < 5; i++) { jobs.push(await tool('lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1'])); if (!Number(sql(A, 'select count(*) from jobs').trim())) break; await sleep(4000); }
                    o.jobs = jobs.map((j) => flat(`${j.out} ${j.err}`, 500)); o.received = [...got];
                    for (const l of ['en', 'ms', 'vi']) {
                        await dois(l); const r = row(S.ids[0]); const x = {badge: flat(await r.locator('.doiListItem__itemMetadata--badge').first().innerText().catch(() => null))}; await r.locator('.listPanel__itemActions button').last().click(); await sleep(700); x.agency = flat(await r.locator('.doiListItem__depositorDetails').innerText().catch(() => null), 400); await snap(up, `crossref-item-${l}`, x);
                        const b = r.locator('.doiListItem__depositorDetails button').first(); if (await b.count() && await b.isEnabled()) { await b.click(); await sleep(900); x.record = flat(await up.getByRole('dialog').last().innerText().catch(() => null), 700); await snap(up, `crossref-record-${l}`, x); } o[l] = x;
                    }
                    o.warningShown = JSON.stringify(o).includes('WARNING-FROM-CROSSREF'); return o;
                });
                await fact.step('command-line', async () => {
                    const o = {}; for (const [l, id] of [['en', S.ids[1]], ['ms', S.ids[2]]]) { if (l !== 'en') o.primary = (await st.primary(l, `crossref-primary-${l}`)).notices; got.length = 0; o[l] = await tool('tools/importExport.php', ['CrossrefExportPlugin', 'register', S.W.path, 'articles', String(id)]); o[l].received = [...got]; } return o;
                });
            } finally { await stub.close().catch(() => {}); await end(); }
        },

        // ---------------------------------------------------------------------------------------------------- emails
        async emails(fact) {
            const {S, A, page, up, evu, st, end} = await begin(fact, async () => ({J: await mk('e', {...both, supportedFormLocales: ['en']}), K: await mk('f', both)})); const want = isOPS ? 'Submission Acknowledgement (Pending Moderation)' : 'Submission Confirmation';
            const template = async (j, name) => {
                await up.goto('about:blank'); await up.goto(A.url(`/index.php/${j.path}/en/management/settings/manageEmails`)); await settle(up, 800); const find = up.locator('input[type=search]:visible, .pkpSearch input:visible').first(); await find.click(); await find.pressSequentially(want, {delay: 20}); await sleep(1000);
                await up.locator('li, .listPanel__item').filter({hasText: want}).first().getByRole('button', {name: /^Edit/}).first().click(); await up.locator('[role=dialog]:visible').last().waitFor(); await settle(up, 1000); let d = up.locator('[role=dialog]:visible').last();
                if (!(await up.locator('iframe[id*="editEmailTemplate-body-control"]').count())) { await d.getByRole('button', {name: /^Edit/}).first().click(); await sleep(900); await settle(up, 900); d = up.locator('[role=dialog]:visible').last(); } await K2.editorsReady(up); await sleep(600);
                const read = () => up.evaluate(() => { const g = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const o = {boxes: {}, globes: []}; for (const i of document.querySelectorAll('input[id*="editEmailTemplate-"][id*="-control"]')) o.boxes[i.id.replace(/^.*editEmailTemplate-/, '')] = `${i.getClientRects().length ? '' : '(hidden) '}${i.value.slice(0, 90)}`; for (const e of window.tinymce.get().filter((x) => /editEmailTemplate-body/.test(x.id))) o.boxes[e.id.replace(/^.*editEmailTemplate-/, '')] = `${document.getElementById(`${e.id}_ifr`).getClientRects().length ? '' : '(hidden) '}${e.getContent().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90)}`; for (const m of document.querySelectorAll('[role=dialog] .multilingualProgress')) o.globes.push(g(m)); return o; });
                const o = {buttons: (await d.locator('.pkpFormLocales button').allInnerTexts()).map((x) => flat(x)), opened: await read()}; await snap(up, `${name}-opened`, o); const b = d.locator('.pkpFormLocales button').filter({hasText: /German|French/}).first();
                if (await b.count()) { const shown = () => up.locator('iframe[id*="body-control-de"]:visible, iframe[id*="body-control-fr_CA"]:visible').count(); if (!(await shown())) { await b.click(); await sleep(1200); await K2.editorsReady(up); } o.pressed = await read(); const m = d.locator('.multilingualProgress').first(); if (await m.count()) { await m.locator('button').first().hover().catch(() => {}); await sleep(700); o.hint = flat((await up.locator('.v-popper__popper--shown').allInnerTexts()).join(' / ')); } await snap(up, name, o); await L.shot(up, name); } return o;
            };
            const press = async (j, code, col, name) => { await L.openLists(up, web(A, j)); const r = await L.press(up, evu, name, 'site', code, col); return {notices: r.notices, grids: r.grids, errs: r.errs}; };
            const rows = (l) => sql(A, `select count(*) from email_templates_default_data where locale='${l}'`).trim();
            try {
                await signIn(page, 'admin'); await signIn(up, S.K.mg, {contextPath: S.K.path});
                await fact.step('french-forms-alone', async () => ({defaults: rows('fr_CA'), untick: await press(S.K, 'fr_CA', 'uiLocale', 'emails-K-untick'), window: await template(S.K, 'emails-K-forms')}));
                await fact.step('french-both', async () => ({tick: await press(S.K, 'fr_CA', 'uiLocale', 'emails-K-tick'), window: await template(S.K, 'emails-K-both')}));
                await signIn(up, S.J.mg, {contextPath: S.J.path});
                await fact.step('french-ui-alone', async () => ({window: await template(S.J, 'emails-J-ui')}));
                await fact.step('install', async () => { const r = await st.install(['de'], 'emails-install'); return {notices: r.notices, defaults: rows('de'), window: await template(S.J, 'emails-J-installed')}; });
                await fact.step('german-forms-alone', async () => ({tick: await press(S.J, 'de', 'formLocale', 'emails-J-de-forms'), window: await template(S.J, 'emails-J-de-forms')}));
                await fact.step('german-both', async () => ({tick: await press(S.J, 'de', 'uiLocale', 'emails-J-de-ui'), window: await template(S.J, 'emails-J-de-both')}));
                await fact.step('workflow-settings', async () => {
                    await up.goto(A.url(`/index.php/${S.J.path}/en/management/settings/workflow`)); await settle(up, 900); const o = {tabs: {}}; const top = up.locator('main [role=tablist], .app__main [role=tablist]').first().locator('[role=tab]'); for (const t of await top.all()) { await t.click(); await settle(up, 400); const n = flat(await t.innerText()); const p = up.locator(`[id="${await t.getAttribute('aria-controls')}"]`); o.tabs[n] = (await p.locator('[role=tab]').allInnerTexts()).map((x) => flat(x)); await snap(up, `emails-workflow-${n.toLowerCase()}`, o.tabs); }
                    await up.goto(A.url(`/index.php/${S.J.path}/en/management/settings/manageEmails`)); await settle(up, 900); const s = await screen(up); o.discussionEmails = String(s.text.main).split('\n').filter((x) => /discussion|task/i.test(x)).map((x) => flat(x, 120)).slice(0, 14); await snap(up, 'emails-manage'); return o;
                });
            } finally { await end(); }
        },
    };

    for (const part of PARTS) {
        const t0 = Date.now(); const fact = (k, v) => { record(`facts-${part}`, {[k]: v}, {merge: true}); console.log(`[k4 ${app.name} ${part} ${k} +${Math.round((Date.now() - t0) / 1000)}s]`, JSON.stringify(v).slice(0, 1500)); };
        fact.step = async (k, fn) => { try { fact(k, await fn()); } catch (e) { fact(k, {FAILED: flat(e.stack || e, 900)}); } };
        try { await run[part](fact); } catch (e) { fact('FAILED', flat(e.stack || e, 900)); }
    }
});
