// U10 on stable-3_5_0, claim check, chunk K2: the home page's composition, and other themes.
// Spec: lines/stable-3_5_0/docs/specs/U10-appearance-and-theming.md, Rules 11-19 and Rule 4's lines on another theme,
// Settings bullets 5, 11, 18, register A1, A23, A24, A25, A26, A30, OJS7, OPS1; notes td43, td44.
//
// The chunk is two scripts beside lib.js (their shared helpers), each run twice per app (PROBE_RUN=s1, then s2), one app
// per process:
//   1. this file, the home page:
//        PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U10-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 \
//          bin/app-lock.sh shared ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K2/k2.js
//      PART=seed,empty,build,issue,books,full,mode,image,preprints,leave (default all; a later part alone reuses
//      outFile('k2-state.json') of its run)
//        empty      a new context: the home page with and without /index, the header's name; a press's two boxes ticked
//        build      the summary box, a homepage image with its text, "Additional Content", a press's two boxes, on screen
//        issue      {OJS} td44: no issue; an issue created on screen with an article scheduled in it; that issue published
//        full       every part set: the order, read signed out, as Author and as manager; four other pages; the page's links
//        mode       {OJS} each "Publishing Mode"
//        image      Rule 18, A1, OJS7: small, wide, a narrow window, the text emptied, the header background and back
//        books      {OMP} Rule 17: "New Releases" by date, "Order Features", a same-day pair, the two boxes
//        preprints  {OPS} Rule 16: twelve posted on different days, one not posted; eleven on one day; "Items per page" 1
//        leave      a changed "Alternate text" left unsaved
//   2. theme.js, another theme (its header has the run line; it takes the lock `exclusive`).
// Seeds its own contexts (tag prefix u10sk2). No assertions: the scripts record (facts in facts-<run>-<app>.json), the
// reader judges.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, record, loc, note, idle, tag, outFile, axExposure} = require('../../../probe');
const {T, sleep, flat, rel, FILES, ctxUrl, snap, openTab, saveIn, setTheme, typeRich, uploadHomeImage, visitHome, visitOther} = require('./lib');

const ALL = ['seed', 'empty', 'build', 'issue', 'books', 'full', 'mode', 'image', 'preprints', 'leave'];
const PARTS = process.env.PART ? process.env.PART.split(',') : ALL;
const on = (p) => PARTS.includes(p);
const RUN = process.env.PROBE_RUN || 's1';

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOmp = app.name === 'omp', isOps = app.name === 'ops';
    const stateFile = outFile('k2-state.json');
    let st = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    const saveState = () => fs.writeFileSync(stateFile, JSON.stringify(st, null, 2));
    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); console.log(`[k2 ${app.name} ${RUN}] ${k}: ${JSON.stringify(v).slice(0, 1500)}`); };
    const step = async (name, fn) => { const o = {}; try { await fn(o); } catch (e) { o.ERR = flat(e.stack || e.message, 700); } fact(name, o); };
    const brief = (h) => ({parts: h.partOrder, current: h.currentIssue && {name: h.currentIssue.name, toc: h.currentIssue.toc}, books: h.monographLists && h.monographLists.length ? h.monographLists : undefined, latestPreprints: h.latestPreprints && h.latestPreprints.items, categoryLinks: h.categoryLinks, main: flat(h.mainText, 500)});

    if (on('seed') || !st) {
        const t = tag('u10sk2');
        const E = `${t}e`, F = `${t}f`, G = `${t}g`;
        const people = (c) => [{username: `${c}m`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, {username: `${c}a`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}];
        await app.api.createContext({tag: E, context: {name: `K2 Empty ${RUN}`, acronym: 'K2E'}, users: people(E)});
        const f = await app.api.createContext({
            tag: F, context: {name: `K2 Full ${RUN}`, acronym: 'K2F', description: {en: '<p>The K2 summary text.</p>'}}, users: people(F),
            categories: [{path: 'k2sci', title: 'K2 Science', children: [{path: 'k2sub', title: 'K2 Sub'}]}, {path: 'k2arts', title: 'K2 Arts'}],
            enableAnnouncements: true, numAnnouncementsHomepage: 1,
            announcements: [{title: {en: 'K2 news'}, descriptionShort: {en: '<p>K2 short news.</p>'}, description: {en: '<p>K2 full news.</p>'}}],
            highlights: [{title: 'K2 slide', description: 'K2 slide text', url: 'https://example.org/k2', urlText: 'K2 go'}],
            logo: {file: 'profile-image-400.png', altText: 'K2 logo'},
        });
        st = {E, F, G, idF: f.contextId, subs: {}}; saveState();
        const sub = async (key, extra, c = F) => { const r = await app.api.createSubmission({tag: `${c}${key}`, context: c, submitter: `${c}a`, title: `K2 ${key.toUpperCase()}`, ...extra}); st.subs[key] = r.submissionId; saveState(); };
        if (isOjs) await sub('w', {categories: ['k2sci'], decisions: ['skipExternalReview']});
        if (isOmp) for (const [k, d] of [['m1', '2023-05-10'], ['m2', '2025-02-01'], ['m3', '2024-07-07'], ['m4', '2022-01-01'], ['m5', '2022-01-01']]) await sub(k, {published: true, datePublished: d, categories: ['k2sci']});
        if (isOps) {
            const days = ['2025-03-03', '2023-01-15', '2024-06-30', '2026-01-02', '2022-11-11', '2025-08-20', '2021-04-04', '2024-02-29', '2026-05-05', '2023-09-09', '2025-12-31', '2024-10-10'];
            for (let i = 0; i < days.length; i++) await sub(`p${String(i + 1).padStart(2, '0')}`, {published: true, datePublished: days[i], categories: ['k2sci']});
            await sub('wait', {});
            st.days = days;
            await app.api.createContext({tag: G, context: {name: `K2 Same day ${RUN}`, acronym: 'K2G'}, users: people(G)});
            for (let i = 1; i <= 11; i++) await sub(`q${String(i).padStart(2, '0')}`, {published: true}, G);
        }
        saveState(); fact('seed', st);
        note(`K2 [${app.name}] ${RUN}: E ${E} (nothing set), F ${F} (every part)${isOps ? `, G ${G} (eleven preprints of one day)` : ''}`);
    }
    const {E, F, G} = st;
    const mgrB = await launch(app), visB = await launch(app);
    const page = mgrB.page, vis = visB.page;
    const as = async (user, c) => { await signOut(page).catch(() => {}); await signIn(page, user, {contextPath: c}); await idle(page); };
    /** The home page, with every link that leads to a category. */
    const home = async (name, c = F, p = vis, opt = {}) => {
        const h = await visitHome(p, app, c, name, opt);
        h.categoryLinks = await p.locator('.pkp_structure_main a[href*="/category/"]').evaluateAll((a) => a.map((x) => x.innerText.trim()));
        return h;
    };

    try {
        if (on('empty')) await step('empty', async (o) => {
            const h = await home('e-home', E); o.home = brief(h); o.url = rel(h.url);
            const h2 = await home('e-home-index', E, vis, {suffix: '/index'}); o.index = {url: rel(h2.url), parts: h2.partOrder};
            await vis.goto(ctxUrl(app, E, '/about')); await idle(vis);
            await vis.locator('.pkp_site_name a').first().click(); await idle(vis); o.nameLeadsTo = rel(vis.url());
            await as(`${E}m`, E);
            if (isOmp) {
                const su = await openTab(page, app, E, 'appearance', 'appearance-setup');
                await su.getByRole('checkbox', {name: 'Display featured books on the home page'}).check();
                await su.getByRole('checkbox', {name: 'Display new releases on the home page'}).check();
                o.ticked = await saveIn(page, su); o.homeTicked = brief(await home('e-home-ticked', E));
            }
            // the empty end of "Additional Content": the tab saved with the box empty
            const ad = await openTab(page, app, E, 'appearance', 'advanced'); o.savedEmpty = (await saveIn(page, ad)).saved;
            o.afterEmptySave = (await home('e-home-after-empty-save', E)).partOrder;
        });
        if (on('build')) await step('build', async (o) => {
            await as(`${F}m`, F);
            const r = await setTheme(page, app, F, {summary: true}); o.theme = r.save; o.themeFields = r.before.fields.map((x) => x.label);
            o.image = await uploadHomeImage(page, app, F, FILES.small, 'Our building');
            if (isOmp) {
                const su = await openTab(page, app, F, 'appearance', 'appearance-setup');
                await su.getByRole('checkbox', {name: 'Display featured books on the home page'}).check();
                await su.getByRole('checkbox', {name: 'Display new releases on the home page'}).check(); o.boxes = await saveIn(page, su);
            }
            const ad = await openTab(page, app, F, 'appearance', 'advanced');
            await typeRich(page, 'appearanceAdvanced-additionalHomeContent-control-en', 'Welcome text'); o.additional = await saveIn(page, ad);
            await snap(page, 'f-advanced-saved');
        });
        if (on('issue') && isOjs) await step('issue', async (o) => {
            o.noIssue = brief(await home('f-home-no-issue'));
            await as(`${F}m`, F);
            await page.goto(ctxUrl(app, F, '/manageIssues')); await idle(page);
            await page.getByRole('link', {name: 'Create Issue', exact: true}).first().click();
            const fm = page.locator('form#issueForm'); await fm.waitFor({state: 'visible', timeout: T});
            for (const [k, v] of [['volume', '1'], ['number', '2'], ['year', '2014']]) await fm.locator(`input[name="${k}"]`).fill(v);
            await fm.locator('input[name="showTitle"]').uncheck().catch(() => {});
            const w = page.waitForResponse((r) => r.request().method() === 'POST' && /\/update-issue/.test(r.url()), {timeout: T});
            await fm.getByRole('button', {name: 'Save', exact: true}).click(); o.create = (await w).status(); await idle(page); await snap(page, 'f-issue-created');
            for (const k of ['a', 'b']) { const r = await app.api.createSubmission({tag: `${F}${k}`, context: F, submitter: `${F}a`, title: `K2 ${k.toUpperCase()}`, published: true, issue: {volume: 1, number: 2, year: 2014}, categories: [k === 'a' ? 'k2sci' : 'k2sub']}); st.subs[k] = r.submissionId; } saveState();
            o.unpublished = brief(await home('f-home-issue-unpublished'));
            await page.goto(ctxUrl(app, F, '/manageIssues')); await idle(page);
            const row = page.locator('tr.gridRow').filter({hasText: 'Vol. 1 No. 2 (2014)'}).first(); await row.waitFor({state: 'visible', timeout: T});
            await row.locator('a.show_extras').click(); await page.getByRole('link', {name: 'Publish Issue', exact: true}).click();
            const dlg = page.locator('[role="dialog"]:visible').last(); await dlg.locator('#sendIssueNotification').waitFor({state: 'visible', timeout: T}); await dlg.locator('#sendIssueNotification').uncheck();
            const w2 = page.waitForResponse((r) => r.request().method() === 'POST' && /\/publish-issue/.test(r.url()), {timeout: T});
            await dlg.getByRole('button', {name: 'OK', exact: true}).click(); o.publish = (await w2).status(); await idle(page);
            o.published = brief(await home('f-home-issue-published'));
            // a second issue, never published, with an article scheduled in it: not on the page beside the current one
            await page.goto(ctxUrl(app, F, '/manageIssues')); await idle(page);
            await page.getByRole('link', {name: 'Create Issue', exact: true}).first().click(); await fm.waitFor({state: 'visible', timeout: T});
            for (const [k, v] of [['volume', '1'], ['number', '3'], ['year', '2015']]) await fm.locator(`input[name="${k}"]`).fill(v);
            await fm.locator('input[name="showTitle"]').uncheck().catch(() => {});
            await fm.getByRole('button', {name: 'Save', exact: true}).click(); await idle(page); await sleep(1000);
            const d = await app.api.createSubmission({tag: `${F}d`, context: F, submitter: `${F}a`, title: 'K2 D', published: true, issue: {volume: 1, number: 3, year: 2015}}); st.subs.d = d.submissionId; saveState();
            o.future = brief(await home('f-home-issue-future-article'));
        });
        if (on('books') && isOmp) await step('books', async (o) => {
            await as(`${F}m`, F);
            const lists = async (name) => { const h = await home(name); return h.monographLists.map((l) => `${l.heading}: ${l.items.join(', ')}`); };
            const catalog = async () => { await page.goto(ctxUrl(app, F, '/manageCatalog')); await idle(page); await page.locator('.listPanel__item--catalog').first().waitFor({timeout: T}); };
            const item = (k) => page.locator('.listPanel__item--catalog').filter({hasText: `K2 ${k}`});
            const flag = async (k, name) => { await item(k).getByRole('button', {name, exact: true}).click(); await sleep(1200); await idle(page); };
            const NEW = 'This monograph is not a new release. Make this monograph a new release.', NOTNEW = 'This monograph is a new release. Make this monograph not a new release.';
            await catalog(); o.before = await lists('f-books-none-flagged');
            for (const k of ['M1', 'M2', 'M3']) await flag(k, 'This monograph is not featured. Make this monograph featured.');
            for (const k of ['M1', 'M4', 'M2', 'M5', 'M3']) await flag(k, NEW);
            await snap(page, 'f-catalog-flagged'); o.flagged = await lists('f-books-flagged');
            await catalog(); await page.getByRole('button', {name: 'Order Features', exact: true}).click(); await idle(page); await sleep(500);
            await page.getByRole('button', {name: /Decrease position of/}).first().click(); await sleep(300);
            const w = page.waitForResponse((r) => /saveFeaturedOrder/.test(r.url()), {timeout: T}); await page.getByRole('button', {name: 'Save Order', exact: true}).first().click(); o.order = (await w).status(); await idle(page);
            o.ordered = await lists('f-books-ordered');
            o.sameDay = [];
            for (const k of ['M4', 'M5', 'M4', 'M5']) { await catalog(); await flag(k, NOTNEW); await flag(k, NEW); o.sameDay.push(`${k} unmarked and marked: ${(await lists(`f-books-sameday-${o.sameDay.length}`))[1]}`); }
            // the older of the pair taken back and published again on the workflow, which rewrites its rows
            const {PublishScreen} = require('../../../../../apps/omp/playwright/pages/PublishSchedulePages.js');
            const w4 = new PublishScreen(page, F); await w4.gotoEditorial(st.subs.m4); await w4.selectPage('Title & Abstract'); await w4.takeBack('Unpublish'); await w4.pressPublish(); await w4.confirmPublishing(); await idle(page);
            o.afterRepublish = await lists('f-books-m4-republished');
            for (const [k, label] of [['featuredOff', 'Display featured books on the home page'], ['newOff', 'Display new releases on the home page']]) { const su = await openTab(page, app, F, 'appearance', 'appearance-setup'); await su.getByRole('checkbox', {name: label}).uncheck(); await saveIn(page, su); o[k] = await lists(`f-books-${k}`); }
            const su = await openTab(page, app, F, 'appearance', 'appearance-setup'); await su.getByRole('checkbox', {name: 'Display featured books on the home page'}).check(); await su.getByRole('checkbox', {name: 'Display new releases on the home page'}).check(); await saveIn(page, su); o.bothBack = await lists('f-books-both-back');
        });
        if (on('full')) await step('full', async (o) => {
            const h = await home('f-home-full'); o.home = brief(h); o.about = h.about; o.search = h.archiveHeader; o.skip = h.skipLinks;
            await loc(vis, 'Home: the homepage image', vis.locator('.page_index_journal > .homepage_image img, .page_homepage > img, .page_index_server > img'));
            await loc(vis, 'Home: "Additional Content"', vis.locator('.additional_content'));
            o.logoHref = rel(flat(await vis.locator('.pkp_site_name a').first().getAttribute('href')));
            await vis.goto(ctxUrl(app, F, '/about')); await idle(vis); await vis.locator('.pkp_site_name a').first().click(); await idle(vis); o.logoLeadsTo = rel(vis.url());
            const item = isOjs ? `/article/view/${st.subs.a}` : isOmp ? `/catalog/book/${st.subs.m1}` : `/preprint/view/${st.subs.p01}`;
            o.others = {};
            for (const [k, p] of [['about', '/about'], ['list', isOjs ? '/issue/archive' : isOmp ? '/catalog' : '/preprints'], ['item', item], ['announcements', '/announcement'], ['search', '/search'], ['login', '/login'], ['category', isOps ? '/preprints/category/k2sci' : '/catalog/category/k2sci']]) { const x = await visitOther(vis, ctxUrl(app, F, p), `f-other-${k}`); o.others[k] = [x.status, x.h1, x.hasWelcome]; }
            for (const who of ['a', 'm']) { await as(`${F}${who}`, F); o[`parts-${who}`] = (await home(`f-home-as-${who}`, F, page)).partOrder; }
            // the page's links, pressed
            const press = async (name, l) => { await vis.goto(ctxUrl(app, F)); await idle(vis); const n = await l.count(); if (!n) return 'absent'; await l.first().click(); await idle(vis); await snap(vis, `f-press-${name}`); return {url: rel(vis.url()), h1: flat(await vis.locator('h1').first().innerText().catch(() => null), 80)}; };
            o.press = {announcement: await press('announcement', vis.locator('.cmp_announcements a').filter({hasText: 'K2 news'}))};
            if (isOjs) { o.press.viewAll = await press('view-all', vis.locator('.current_issue a.read_more').filter({hasText: 'View All Issues'})); o.press.article = await press('article', vis.getByRole('link', {name: 'K2 A', exact: true})); }
            if (isOmp) o.press.book = await press('book', vis.getByRole('link', {name: 'K2 M1', exact: true}));
            if (isOps) {
                o.press.category = await press('category', vis.getByRole('link', {name: 'K2 Science', exact: true})); o.press.preprint = await press('preprint', vis.getByRole('link', {name: 'K2 P09', exact: true}));
                await vis.goto(ctxUrl(app, F)); await idle(vis); await vis.locator('.archiveHeader input[name="query"]').fill('K2 P09'); await vis.locator('.archiveHeader button').click(); await idle(vis); await snap(vis, 'f-press-search'); o.press.search = rel(vis.url());
            }
            // the summary box unticked and back: the only part a press's or a server's "Theme" tab takes away
            await as(`${F}m`, F); await setTheme(page, app, F, {summary: false}); o.summaryOff = (await home('f-home-summary-off')).partOrder; await setTheme(page, app, F, {summary: true}); o.summaryOn = (await home('f-home-summary-on')).partOrder;
        });
        if (on('mode') && isOjs) await step('mode', async (o) => {
            await as(`${F}m`, F);
            const open = async () => { await page.goto('about:blank'); await page.goto(ctxUrl(app, F, '/management/settings/distribution')); await idle(page); await page.locator('#access-button').first().click(); await idle(page); await sleep(500); };
            await open();
            const radios = await page.locator('input[name="publishingMode"]').evaluateAll((els) => els.map((e) => ({checked: e.checked, label: (e.closest('label') || e.parentElement).innerText.trim()}))); o.radios = radios;
            for (const re of [/will not be used to publish/, /require subscriptions/, /open access/i]) {
                await open(); const i = radios.findIndex((r) => re.test(r.label)); await page.locator('input[name="publishingMode"]').nth(i).check({force: true});
                const s = await saveIn(page, page.locator('form').filter({has: page.locator('input[name="publishingMode"]')}).first());
                const k = ['none', 'subscription', 'open'][[/not be used/, /require subs/, /open access/i].findIndex((x) => x.test(radios[i].label))];
                const h = await home(`f-home-mode-${k}`); o[k] = {label: radios[i].label, saved: s.saved, parts: h.partOrder, current: h.currentIssue && h.currentIssue.name, skip: h.skipLinks.map((x) => x.text)};
            }
        });
        if (on('image')) await step('image', async (o) => {
            await as(`${F}m`, F);
            const root = '.page_index_journal, .page_homepage, .page_index_server';
            const shown = async (name) => { const h = await home(name); const i = h.homepageImage; return {parts: h.partOrder.slice(0, 3), alt: i && (i.hasAlt ? `"${i.alt}"` : 'no alt attribute'), natural: i && i.natural, shown: i && i.shown, mainWidth: await vis.locator('.pkp_structure_main').evaluate((m) => Math.round(m.getBoundingClientRect().width)), headerBg: h.header && h.header.bgImage.slice(0, 120), aria: (await vis.locator(root).first().ariaSnapshot()).split('\n').filter((l) => /img/.test(l))}; };
            const altBox = page.locator('[id="appearanceSetup-homepageImage-control-en"]').locator('xpath=ancestor::div[contains(@class,"pkpFormField")][1]').locator('input[type="text"], textarea').first();
            o.small = await shown('f-image-small');
            await openTab(page, app, F, 'appearance', 'appearance-setup'); o.textOnTab = await altBox.inputValue(); await snap(page, 'f-image-tab-text');
            o.ax = await axExposure(vis, '.page_index_journal > .homepage_image, .page_homepage > img, .page_index_server > img').catch((e) => flat(e.message, 200));
            await vis.setViewportSize({width: 420, height: 900}); o.smallNarrow = await shown('f-image-small-narrow'); await vis.setViewportSize({width: 1280, height: 900});
            // the text emptied and saved
            let su = await openTab(page, app, F, 'appearance', 'appearance-setup'); await altBox.fill(''); o.emptySave = await saveIn(page, su); o.empty = await shown('f-image-no-text');
            o.axEmpty = await axExposure(vis, '.page_index_journal > .homepage_image, .page_homepage > img, .page_index_server > img').catch((e) => flat(e.message, 200));
            // a wide one, with a text
            o.wideSave = await uploadHomeImage(page, app, F, FILES.big, 'Home picture'); o.wide = await shown('f-image-wide');
            await vis.setViewportSize({width: 420, height: 900}); o.wideNarrow = await shown('f-image-wide-narrow'); await vis.setViewportSize({width: 1280, height: 900});
            // "Header Background Image" ticked, and unticked
            o.hdrOn = (await setTheme(page, app, F, {hdr: true})).save.saved; o.header = await shown('f-image-header');
            await vis.goto(ctxUrl(app, F, '/about')); await idle(vis); o.aboutHeader = await vis.evaluate(() => getComputedStyle(document.querySelector('.pkp_structure_head')).backgroundImage.slice(0, 120));
            o.hdrOff = (await setTheme(page, app, F, {hdr: false})).save.saved; o.back = await shown('f-image-back');
        });
        if (on('preprints') && isOps) await step('preprints', async (o) => {
            const h = await home('f-preprints-days'); o.byDay = h.latestPreprints.items.map((x) => `${x}: ${st.days[Number(x.slice(-2)) - 1]}`); o.waitingListed = /K2 WAIT/.test(h.mainText); o.extraLinks = h.latestPreprints.links; o.firstText = flat(await vis.locator('.homepage_latest_preprints li').first().innerText(), 200);
            o.sameDay = []; for (let i = 0; i < 3; i++) o.sameDay.push((await home(`g-preprints-same-day-${i}`, G)).latestPreprints.items.map((x) => x.slice(-3)).join(' '));
            await as(`${F}m`, F); const p = await openTab(page, app, F, 'setup', 'lists'); const box = p.locator('input[name="itemsPerPage"]'); const def = await box.inputValue(); await box.fill('1'); o.save = (await saveIn(page, p)).saved;
            const h1 = await home('f-preprints-items-1'); o.atOne = {count: h1.latestPreprints.count, pagination: h1.pagination}; await vis.goto(ctxUrl(app, F, '/preprints')); await idle(vis); await snap(vis, 'f-preprints-list-items-1'); o.listAtOne = await vis.locator('.cmp_pagination').innerText().catch(() => null);
            const p2 = await openTab(page, app, F, 'setup', 'lists'); await p2.locator('input[name="itemsPerPage"]').fill(def); o.back = (await saveIn(page, p2)).saved;
        });
        if (on('leave')) await step('leave', async (o) => {
            await as(`${F}m`, F);
            const altBox = page.locator('[id="appearanceSetup-homepageImage-control-en"]').locator('xpath=ancestor::div[contains(@class,"pkpFormField")][1]').locator('input[type="text"], textarea').first();
            await openTab(page, app, F, 'appearance', 'appearance-setup'); o.before = await altBox.inputValue(); await altBox.fill('Not saved'); await page.locator('#theme-button').click(); await idle(page); await page.locator('#appearance-setup-button').click(); await idle(page); o.afterSideTab = await altBox.inputValue(); await snap(page, 'f-setup-unsaved');
            await page.goto(ctxUrl(app, F, '/management/settings/distribution')); await idle(page); await openTab(page, app, F, 'appearance', 'appearance-setup'); o.afterLeaving = await altBox.inputValue();
        });
    } finally { fact(`end-${PARTS.join('+').slice(0, 60)}`, RUN); await mgrB.close(); await visB.close(); }
});
