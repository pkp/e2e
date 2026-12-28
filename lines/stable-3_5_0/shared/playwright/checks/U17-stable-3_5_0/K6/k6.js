// U17 on stable-3_5_0, claim check K6: a preprint server's "Archives" page, the archive header and a
// section's page. Spec: lines/stable-3_5_0/docs/specs/U17-sections.md, Actors row 5, Rules 14–16, Settings
// bullets 14 and 17, register OPS1, OPS3, OPS4, OPS5, OPS7, the retired OPS6; notes td13, td14, td21, td22.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U17-stable-3_5_0 PROBE_AGENT=ccK6 PROBE_RUN=s1 \
//     bin/app-lock.sh shared ops -- node bin/probe.js ops \
//     lines/stable-3_5_0/shared/playwright/checks/U17-stable-3_5_0/K6/k6.js
// The second run is the same under PROBE_RUN=s2. On OJS and OMP the script runs `controls` alone (read-only).
// It loads the menu window's helpers from ../../U08-stable-3_5_0/K1/lib.js and the OPS suite's PublicationPages.js;
// no other script is needed.
//
// PART: a comma list; the default is all. Each part seeds its own scratch server(s), tag prefix u17k6.
//   read      five preprints on different days in three sections (one inactive), one unposted, one dated 2099:
//             "Archives", the home page and a section's page for a visitor and one account per permission level;
//             "Items per page" 25, then 2 on screen; "Next"/"Previous"; past the last page, "x", "1"; the summary
//             of one preprint with subtitle, keywords and galley; the French pages of `publicknowledge`
//   empty     nothing posted, no category: "Archives", its page 2, the home page, the section's empty page
//   cats      twelve, three and no top-level categories: the link row at 1280, 768 and 390 px, home and "Archives"
//   catorder  four categories made on Settings › Server › "Categories", the order changed there: the link order
//             (a seeded category has no place stored, so the links of the `cats` servers can stand in any order)
//   sameday   thirteen preprints of one day beside thirteen of thirteen days, "Items per page" 3: both lists, twice
//   paths     the section window: the path and description saved, unsaved, changed; an inactive, an empty section;
//             two sections on one path in both orders, the first one inactive; paths with a space, a slash, "é"
//   links     every link to a section's page on the public pages; a menu item added by hand
//   noabstract  a preprint posted with its abstract emptied on screen, and the harvesting address (OPS6)
//   controls  {OJS OMP} the preprint addresses typed on a journal and a press
// No assertions: the script records, the reader judges (facts-<run>-<app>.json).
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, serverLog, rawKeys} = require('../../../probe');
const menu = require('../../U08-stable-3_5_0/K1/lib.js');

const PARTS = (process.env.PART || 'read,empty,cats,catorder,sameday,paths,links,noabstract,controls').split(',');
const RUN = process.env.PROBE_RUN || '';
const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 300) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** A public page as data. */
function READ() {
    const txt = (e) => (e ? (e.innerText || '').replace(/\s+/g, ' ').trim() : null);
    const rel = (h) => (h == null ? null : String(h).replace(/^https?:\/\/[^/]+/, ''));
    const ah = document.querySelector('.archiveHeader'), pag = document.querySelector('.cmp_pagination');
    const latest = document.querySelector('.homepage_latest_preprints'), sd = document.querySelector('.about_section');
    const list = document.querySelector('ul.cmp_preprint_list');
    return {
        url: rel(location.href), tab: document.title.replace(/\s+/g, ' ').trim(),
        h1: [...document.querySelectorAll('h1')].map(txt),
        trail: txt(document.querySelector('.cmp_breadcrumbs')),
        header: ah ? {box: !!ah.querySelector('form[role="search"] input[name="query"]'), cats: [...ah.querySelectorAll('.archiveHeader_categories a')].map((a) => `${txt(a)} → ${rel(a.getAttribute('href'))}`), aboveList: list ? !!(ah.compareDocumentPosition(list) & 4) : null, aboveLatest: latest ? !!(ah.compareDocumentPosition(latest) & 4) : null} : null,
        latest: latest ? txt(latest.querySelector('h2')) : null,
        items: [...document.querySelectorAll('.obj_preprint_summary .title')].map(txt),
        summaries: [...document.querySelectorAll('.obj_preprint_summary')].slice(0, 2).map(txt),
        pager: pag ? {text: txt(pag), prev: rel(pag.querySelector('a.prev')?.getAttribute('href')), next: rel(pag.querySelector('a.next')?.getAttribute('href'))} : null,
        description: sd ? (sd.querySelector('.description')?.innerHTML || '').trim() : null,
        empty: txt(document.querySelector('p.section_empty')),
        sectionLinks: [...document.querySelectorAll('a[href*="preprints/section"]')].map((a) => `${txt(a)} → ${rel(a.getAttribute('href'))}`),
        main: (txt(document.querySelector('.pkp_structure_main') || document.body) || '').slice(0, 500),
    };
}

/** The category links of the archive header as laid out: rows, the panel's edges, what scrolling reaches. */
function LAYOUT() {
    const r = (e) => { const b = e.getBoundingClientRect(); return {l: Math.round(b.left), r: Math.round(b.right), t: Math.round(b.top), w: Math.round(b.width)}; };
    window.scrollTo(0, 0);
    const de = document.documentElement, panel = r(document.querySelector('.archiveHeader'));
    const links = [...document.querySelectorAll('.archiveHeader_categories li')].map((li) => ({name: li.innerText.trim().replace(/\s+/g, ' '), textLines: Math.round(li.querySelector('a').getBoundingClientRect().height / 20), ...r(li)}));
    window.scrollTo(99999, 0); const right = Math.round(window.scrollX);
    window.scrollTo(-99999, 0); const left = Math.round(window.scrollX);
    return {window: de.clientWidth, scrollWidth: de.scrollWidth, scrollsRight: right, scrollsLeft: left, panel, first: links[0], last: links[links.length - 1], links,
        rowTops: [...new Set([...document.querySelectorAll('.archiveHeader_categories li')].map((li) => Math.round(li.getBoundingClientRect().top)))].length,
        outsidePanelLeft: links.filter((x) => x.l < panel.l).map((x) => x.name), outsidePanelRight: links.filter((x) => x.r > panel.r).map((x) => x.name),
        cutAtLeftEdge: links.filter((x) => x.l < 0).map((x) => x.name), whollyOffLeft: links.filter((x) => x.r <= 0).map((x) => x.name), beyondScrollRight: links.filter((x) => x.r > de.clientWidth + right).map((x) => x.name)};
}

forEachApp(async (app) => {
    const isOps = app.name === 'ops';
    const on = (p) => PARTS.includes(p) && (p === 'controls') !== isOps;
    const at = (c, p = '') => app.url(`/index.php/${c}${p}`);
    const fact = (k, v) => { record('facts', {[k]: v}, {merge: true}); console.log('[k6]', new Date().toISOString().slice(11, 19), app.name, k, JSON.stringify(v).slice(0, 260)); };
    const slog = serverLog(app);
    const {page, close} = await launch(app);
    const dlg = menu.watchDialogs(page);
    const vis = (await launch(app)).page;
    const step = async (name, fn) => { const m = slog.mark(); try { await fn(); } catch (e) { fact(`ERROR-${name}`, String(e.stack || e).slice(0, 700)); await shot(page, `error-${name}`).catch(() => {}); } fact(`log-${name}`, slog.since(m, {only: '/u17k6'}).slice(0, 12)); };
    const open = async (p, url, name) => {
        const resp = await p.goto(url); await idle(p);
        const s = await screen(p), d = await p.evaluate(READ);
        record(name, {status: resp && resp.status(), ...s, dom: d});
        return {status: resp && resp.status(), ...d};
    };
    const see = (c, p, name, who = vis) => open(who, at(c, p), name);
    const b = (r) => (r.status === 404 ? `404 ${r.h1}` : {st: r.status, url: r.url, tab: r.tab, h1: r.h1.join('|'), trail: r.trail, cats: r.header && r.header.cats.length, box: r.header && r.header.box, items: r.items, pager: r.pager, desc: r.description || undefined, empty: r.empty || undefined, sectionLinks: r.sectionLinks.length ? r.sectionLinks : undefined});
    const as = async (u, c) => { await signIn(page, u, {contextPath: c}); await idle(page); };
    const make = async (key, extra = {}, more = []) => {
        const c = tag(`u17k6${key}`);
        await app.api.createContext({tag: c, context: {name: `U17 K6 ${key} server`, acronym: 'KSIX', contactName: 'Kay Contact', contactEmail: `${c}c@mail.test`}, users: [{username: `${c}m`, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}, {username: `${c}a`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}, ...more.map(([x, role, g]) => ({username: `${c}${x}`, roles: [role], givenName: g, familyName: 'Person'}))], ...extra});
        return c;
    };
    const post = async (c, key, title, section, datePublished, extra = {}) => (await app.api.createSubmission({tag: `${c}${key}`, context: c, submitter: `${c}a`, title, section, ...(datePublished ? {datePublished, published: true} : {}), ...extra})).submissionId;

    // ---- the "Sections" tab and the section window (older form)
    const grid = () => page.locator('[id^="component-grid-settings-sections-sectiongrid"]').first();
    const win = () => page.getByRole('dialog').filter({has: page.locator('#sectionForm')}).first();
    const box = (n) => win().locator(`[name="${n}"]`);
    const openSections = async (c) => { await page.goto('about:blank'); await page.goto(at(c, '/management/settings/context#sections')); await idle(page); await page.getByRole('tab', {name: 'Sections'}).click(); await page.getByRole('link', {name: 'Create Section'}).waitFor({timeout: T}); await idle(page); await sleep(400); };
    const rows = () => grid().locator('tr.gridRow').evaluateAll((trs) => trs.map((tr) => `${tr.querySelector('td').innerText.replace(/^\s*Settings\s*/, '').trim()}${tr.querySelector('input[type=checkbox]')?.checked ? ' [inactive]' : ''}`));
    const inWindow = async () => { await box('path').waitFor({timeout: T}); await idle(page); await page.waitForFunction(() => { const t = document.querySelector('#sectionForm textarea[name="description[en]"]'); const e = t && window.tinymce && window.tinymce.get(t.id); return !!e && e.initialized; }, null, {timeout: T}); await sleep(700); };
    const editSection = async (title) => {
        const row = grid().locator('tr.gridRow').filter({hasText: title}).first();
        if (await row.locator('a.show_extras').count()) { await row.locator('a.show_extras').click(); await sleep(300); }
        await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); await inWindow();
    };
    const saveSection = async () => { const w = page.waitForResponse((r) => /update-section/.test(r.url()), {timeout: 10_000}).catch(() => null); await win().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page); await sleep(900); const isOpen = await win().isVisible().catch(() => false); return {status: r ? r.status() : 'nothing sent', windowOpen: isOpen, errors: isOpen ? await win().locator('label.error:visible, .pkp_form_error:visible').allInnerTexts() : [], notices: (await screen(page)).notices, rows: await rows()}; };
    const typeDescription = async (words, boldWord) => { const f = win().frameLocator('iframe[id^="description"]').first().locator('body'); await f.click(); await page.keyboard.type(words); if (boldWord) { for (let i = 0; i < boldWord.length; i++) await page.keyboard.press('Shift+ArrowLeft'); await page.keyboard.press('Control+b'); await page.keyboard.press('End'); } await sleep(300); };
    const windowDescription = () => page.evaluate(() => { const t = document.querySelector('#sectionForm textarea[name="description[en]"]'); return window.tinymce.get(t.id).getContent(); });
    const create = async (title, abbrev, path) => { await page.getByRole('link', {name: 'Create Section'}).click(); await inWindow(); await box('title[en]').fill(title); await box('abbrev[en]').fill(abbrev); await box('path').fill(path); const s = await saveSection(); if (s.windowOpen) { dlg.answer = 'accept'; await win().getByRole('link', {name: 'Cancel', exact: true}).click(); dlg.answer = 'dismiss'; await sleep(800); } return s; };
    const toTop = async (c, title) => {
        await openSections(c); await grid().getByRole('link', {name: 'Order', exact: true}).click(); await sleep(700);
        const src = await grid().locator('tr.gridRow').filter({hasText: title}).first().boundingBox(), dst = await grid().locator('tr.gridRow').first().boundingBox();
        await page.mouse.move(src.x + 40, src.y + src.height / 2); await page.mouse.down(); await page.mouse.move(src.x + 40, src.y + src.height / 2 - 6, {steps: 5}); await page.mouse.move(dst.x + 40, dst.y + 3, {steps: 25}); await sleep(300); await page.mouse.move(dst.x + 40, dst.y + 1, {steps: 3}); await page.mouse.up(); await sleep(500);
        await grid().getByRole('link', {name: 'Done', exact: true}).click(); await sleep(1000); await idle(page);
        await openSections(c); return rows();
    };
    // ---- Website › "Setup" › "Lists"
    const openLists = async (c) => { await page.goto('about:blank'); await page.goto(at(c, '/management/settings/website')); await idle(page); await page.locator('#setup-button').first().click(); await page.locator('#lists-button').first().click(); await idle(page); const p = page.locator('[role="tabpanel"]#lists').first(); await p.locator('input[name="itemsPerPage"]').waitFor({timeout: T}); await sleep(400); return p; };
    const setPerPage = async (c, n) => { const p = await openLists(c); const i = p.locator('input[name="itemsPerPage"]'), before = await i.inputValue(); await i.fill(String(n)); const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+$/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await p.getByRole('button', {name: 'Save', exact: true}).click(); const st = (await w).status(); await idle(page); const same = await i.inputValue(); const after = await (await openLists(c)).locator('input[name="itemsPerPage"]').inputValue(); return {before, status: st, same, afterReload: after}; };
    /** From a list's first page to its last by "Next": the titles of every page. */
    const walk = async (c, p, name) => {
        const pages = []; let r = await see(c, p, `${name}-1`); pages.push(r.items); const heads = [r.h1[0]], pagers = [r.pager && r.pager.text];
        while (r.pager && r.pager.next && pages.length < 30) { await vis.locator('.cmp_pagination a.next').click(); await vis.waitForLoadState('load'); await idle(vis); r = await vis.evaluate(READ); record(`${name}-${pages.length + 1}`, {...(await screen(vis)), dom: r}); pages.push(r.items); heads.push(r.h1[0]); pagers.push(r.pager && r.pager.text); }
        const all = pages.flat(), n = {}; all.forEach((x) => { n[x] = (n[x] || 0) + 1; });
        return {pages, heads, pagers, distinct: Object.keys(n).length, repeated: Object.entries(n).filter(([, k]) => k > 1).map(([x, k]) => `${x} ×${k}`), n};
    };

    try {
        // ============================================================================ read
        if (on('read')) await step('read', async () => {
            const c = await make('p', {
                sections: [{abbrev: 'PRE', path: 'preprints', title: 'Preprints'}, {abbrev: 'LTR', path: 'letters', title: 'Letters'}, {abbrev: 'OLD', path: 'old', title: 'Old Section', isInactive: true}],
                categories: [{path: 'applied-science', title: 'Applied Science', children: [{path: 'comp-sci', title: 'Computer Science'}]}, {path: 'social-sciences', title: 'Social Sciences'}],
            }, [['r', 'reader', 'Rita'], ['s', 'sectionEditor', 'Mod'], ['b', 'editorialBoardMember', 'Bea']]);
            await post(c, 'p5', 'Fifth of March', 'PRE', '2024-03-05', {subtitle: 'With a subtitle', keywords: ['tides', 'moon'], galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}]});
            await post(c, 'p1', 'First of March', 'PRE', '2024-03-01');
            await post(c, 'l4', 'Fourth of March letter', 'LTR', '2024-03-04');
            await post(c, 'p3', 'Third of March', 'PRE', '2024-03-03');
            await post(c, 'o2', 'Second of March old', 'OLD', '2024-03-02');
            await post(c, 'un', 'Submitted only', 'PRE', null);
            await post(c, 'sc', 'Dated 2099', 'PRE', '2099-12-01');
            fact('read-seed', {c, status: sql(app, `select s.submission_id, s.status, p.status, p.date_published from submissions s join publications p on p.publication_id=s.current_publication_id join servers j on j.server_id=s.context_id where j.path='${c}' order by 1`).split('\n')});
            note(`K6 [ops] ${RUN}: read ${c}, "Items per page" ends at 2`);
            // the visitor, through the menu
            await vis.goto(at(c)); await idle(vis);
            const link = vis.locator('#navigationPrimary').getByRole('link', {name: 'Archives', exact: true});
            await loc(vis, 'main menu "Archives"', link); await link.click(); await vis.waitForLoadState('load'); await idle(vis);
            fact('read-menu', b({status: 200, ...(await vis.evaluate(READ))})); await shot(vis, 'read-archives');
            await loc(vis, 'archive header', vis.locator('.archiveHeader')); await loc(vis, 'archive header category links', vis.locator('.archiveHeader_categories a')); await loc(vis, 'a preprint summary', vis.locator('.obj_preprint_summary'));
            const VIEWS = [['home', ''], ['archives', '/preprints'], ['preprints', '/preprints/section/preprints'], ['letters', '/preprints/section/letters'], ['old', '/preprints/section/old']];
            const visitor = {}; for (const [k, p] of VIEWS) { const r = await see(c, p, `read-visitor-${k}`); visitor[k] = r; fact(`read-visitor-${k}`, {...b(r), header: r.header, latest: r.latest, summaries: r.summaries}); }
            await shot(vis, 'read-section-old');
            const plain = (r) => JSON.stringify([r.h1, r.trail, r.header, r.items, r.pager, r.description, r.empty, r.sectionLinks]);
            const roles = {};
            for (const [who, u] of [['reader', `${c}r`], ['author', `${c}a`], ['board member', `${c}b`], ['moderator', `${c}s`], ['manager', `${c}m`], ['admin', 'admin']]) {
                await as(u, c); roles[who] = {};
                for (const [k, p] of VIEWS) { const r = await see(c, p, `read-${who.replace(' ', '')}-${k}`, page); roles[who][k] = plain(r) === plain(visitor[k]) ? 'as the visitor' : {differs: b(r), more: r.main}; }
            }
            fact('read-roles', roles);
            // the header's links and box, used
            const used = {};
            for (const from of ['', '/preprints']) for (const cat of ['Applied Science', 'Social Sciences']) { await vis.goto(at(c, from)); await idle(vis); await vis.locator('.archiveHeader_categories').getByRole('link', {name: cat, exact: true}).click(); await vis.waitForLoadState('load'); await idle(vis); const r = await vis.evaluate(READ); used[`${from || 'home'} ${cat}`] = `${r.url} ${r.h1}`; }
            for (const from of ['', '/preprints']) { await vis.goto(at(c, from)); await idle(vis); await vis.locator('.archiveHeader input[name="query"]').fill('march'); await vis.locator('.archiveHeader').getByRole('button', {name: 'Search', exact: true}).click(); await vis.waitForLoadState('load'); await idle(vis); const r = await vis.evaluate(READ); used[`${from || 'home'} search`] = `${r.url} ${r.h1}`; }
            fact('read-header-used', used);
            // "Items per page": left unsaved, then 2
            await as(`${c}m`, c);
            const p0 = await openLists(c); await screen(page).then((s) => record('read-lists', s)); await shot(page, 'read-lists');
            const start = await p0.locator('input[name="itemsPerPage"]').inputValue();
            await p0.locator('input[name="itemsPerPage"]').fill('7'); await p0.locator('input[name="itemsPerPage"]').blur(); dlg.take();
            await page.goto(at(c, '/management/settings/context')); await idle(page);
            const left = dlg.take(); const kept = await (await openLists(c)).locator('input[name="itemsPerPage"]').inputValue();
            fact('read-items-per-page', {start, leftUnsaved: {asked: left, kept}, save: await setPerPage(c, 2)});
            fact('read-walk-archives', await walk(c, '/preprints', 'read-ipp2-archives')); fact('read-walk-section', await walk(c, '/preprints/section/preprints', 'read-ipp2-section'));
            await see(c, '/preprints/index/3', 'read-back'); const back = [];
            while (await vis.locator('.cmp_pagination a.prev').count()) { await vis.locator('.cmp_pagination a.prev').click(); await vis.waitForLoadState('load'); await idle(vis); const r = await vis.evaluate(READ); back.push(`${r.url} ${r.h1} ${r.pager && r.pager.text}`); }
            fact('read-previous', back);
            for (const [k, p] of [['index-1', '/preprints/index/1'], ['index-3', '/preprints/index/3'], ['index-4', '/preprints/index/4'], ['index-40', '/preprints/index/40'], ['index-0', '/preprints/index/0'], ['index-x', '/preprints/index/x'], ['bare-2', '/preprints/2'], ['section-1', '/preprints/section/preprints/1'], ['section-2', '/preprints/section/preprints/2'], ['section-3', '/preprints/section/preprints/3'], ['section-x', '/preprints/section/preprints/x'], ['letters-2', '/preprints/section/letters/2']]) {
                const r = await see(c, p, `read-typed-${k}`); fact(`read-typed-${k}`, b(r)); if (k === 'index-4') await shot(vis, 'read-past-last');
            }
            // "x": what its "Next" does
            await see(c, '/preprints/index/x', 'read-x'); const nx = vis.locator('.cmp_pagination a.next'); if (await nx.count()) { await nx.click(); await vis.waitForLoadState('load'); await idle(vis); fact('read-x-next', b({status: 200, ...(await vis.evaluate(READ))})); }
            // French
            const fr = {}; for (const [k, p] of [['archives', '/fr_CA/preprints'], ['archives-2', '/fr_CA/preprints/index/2'], ['section', '/fr_CA/preprints/section/pre'], ['home', '/fr_CA']]) { const r = await see(app.contextPath, p, `read-fr-${k}`); fr[k] = {st: r.status, tab: r.tab, h1: r.h1, trail: r.trail, latest: r.latest, empty: r.empty, pager: r.pager && r.pager.text, raw: await rawKeys(vis)}; }
            fact('read-french', fr);
        });

        // ============================================================================ empty
        if (on('empty')) await step('empty', async () => {
            const c = await make('e');
            await vis.goto(at(c)); await idle(vis); await vis.locator('#navigationPrimary').getByRole('link', {name: 'Archives', exact: true}).click(); await vis.waitForLoadState('load'); await idle(vis);
            const r = await see(c, '/preprints', 'empty-archives'); await shot(vis, 'empty-archives');
            const under = await vis.evaluate(() => { const o = []; let e = document.querySelector('.archiveHeader').nextElementSibling; while (e) { o.push({tag: e.tagName, text: e.innerText.trim(), h: Math.round(e.getBoundingClientRect().height)}); e = e.nextElementSibling; } return o; });
            fact('empty', {archives: {...b(r), main: r.main, under}, page2: b(await see(c, '/preprints/index/2', 'empty-archives-2')), home: (await see(c, '', 'empty-home')).main, section: b(await see(c, '/preprints/section/preprints', 'empty-section'))});
            await as(`${c}m`, c); fact('empty-manager', (await see(c, '/preprints', 'empty-manager', page)).main);
        });

        // ============================================================================ cats
        if (on('cats')) await step('cats', async () => {
            const NAMES = ['Applied Science', 'Social Sciences', 'Marine Biology', 'Organic Chemistry', 'Civil Engineering', 'Public Health', 'Modern History', 'Political Theory', 'Visual Arts', 'Ancient Languages', 'Computer Vision', 'Urban Planning'];
            const cat = (n) => ({title: n, path: n.toLowerCase().replace(' ', '-')});
            for (const n of [12, 3, 0]) {
                const list = NAMES.slice(0, n).map(cat); if (n) list[0].children = [{title: 'Hidden Child', path: 'hidden-child'}];
                const c = await make(`c${n}`, n ? {categories: list} : {}); await post(c, 'x', 'One preprint', 'PRE', '2024-03-01');
                const o = {};
                for (const [k, p] of [['archives', '/preprints'], ['home', '']]) for (const w of [1280, 768, 390]) {
                    await vis.setViewportSize({width: w, height: 900}); const r = await see(c, p, `cats-${n}-${k}-${w}`);
                    if (!n) { o[`${k}-${w}`] = {cats: r.header.cats, box: r.header.box}; continue; }
                    const l = await vis.evaluate(LAYOUT); await shot(vis, `cats-${n}-${k}-${w}`, {viewport: true}); record(`cats-${n}-${k}-${w}-layout`, l);
                    o[`${k}-${w}`] = {links: l.links.length, rowTops: l.rowTops, textLines: Math.max(...l.links.map((x) => x.textLines)), panel: [l.panel.l, l.panel.r], first: [l.first.l, l.first.r], last: [l.last.l, l.last.r], scrollWidth: l.scrollWidth, scrollsRight: l.scrollsRight, scrollsLeft: l.scrollsLeft, outsideLeft: l.outsidePanelLeft, outsideRight: l.outsidePanelRight, cutAtLeftEdge: l.cutAtLeftEdge, whollyOffLeft: l.whollyOffLeft, beyondScrollRight: l.beyondScrollRight};
                }
                await vis.setViewportSize({width: 1280, height: 900}); fact(`cats-${n}`, {c, ...o});
                if (n === 3) { const pressed = []; for (const x of list) { await vis.goto(at(c, '/preprints')); await idle(vis); await vis.locator('.archiveHeader_categories').getByRole('link', {name: x.title, exact: true}).click(); await vis.waitForLoadState('load'); await idle(vis); const r = await vis.evaluate(READ); pressed.push(`${x.title}: ${r.url} ${r.h1}`); } fact('cats-pressed', pressed); }
            }
        });

        // ============================================================================ catorder
        if (on('catorder')) await step('catorder', async () => {
            const c = await make('o'); await as(`${c}m`, c); const cats = page.locator('#categoriesContainer');
            const openCats = async () => { await page.goto('about:blank'); await page.goto(at(c, '/management/settings/context')); await idle(page); await page.getByRole('tab', {name: 'Categories', exact: true}).click(); await cats.locator('table').first().waitFor({timeout: T}); await idle(page); await sleep(500); };
            const names = () => cats.locator('tr.category, tr.gridRow').evaluateAll((t) => t.filter((r) => r.offsetHeight).map((r) => r.innerText.replace(/\s+/g, ' ').replace('Settings', '').trim()));
            const read = async (k) => { await openCats(); const o = {tab: await names()}; record(`catorder-${k}-tab`, await screen(page)); for (const [n, p] of [['archives', '/preprints'], ['home', '']]) o[n] = (await see(c, p, `catorder-${k}-${n}`)).header.cats.map((x) => x.split(' → ')[0]); return o; };
            const add = async (name) => { await openCats(); await cats.getByRole('link', {name: 'Add Category', exact: true}).click(); const f = page.locator('form#categoryForm'); await f.locator('input[name="name[en]"]').waitFor({timeout: T}); await idle(page); await sleep(500); await f.locator('input[name="name[en]"]').fill(name); await f.locator('input[name="path"]').fill(name.toLowerCase()); const w = page.waitForResponse((r) => r.request().method() === 'POST' && r.url().includes('update-category'), {timeout: T}); await f.getByRole('button', {name: 'OK', exact: true}).click(); await w; await idle(page); await sleep(800); };
            for (const n of ['Mango', 'Apple', 'Zucchini']) await add(n);
            const o = {made: await read('made')};
            await openCats(); await cats.getByRole('link', {name: 'Order', exact: true}).first().click(); await sleep(700);
            const h = (n) => cats.locator('tr.category, tr.gridRow').filter({hasText: n}).first(); const src = await h('Zucchini').boundingBox(), dst = await h('Mango').boundingBox();
            await page.mouse.move(src.x + 60, src.y + src.height / 2); await page.mouse.down(); await page.mouse.move(src.x + 60, src.y + src.height / 2 - 6, {steps: 5}); await page.mouse.move(dst.x + 60, dst.y + 3, {steps: 25}); await sleep(300); await page.mouse.move(dst.x + 60, dst.y + 1, {steps: 3}); await page.mouse.up(); await sleep(500);
            const w = page.waitForResponse((r) => r.request().method() === 'POST' && /save-sequence/.test(r.url()), {timeout: T}).catch(() => null); await cats.getByRole('link', {name: 'Done', exact: true}).first().click(); const r = await w; await idle(page); await sleep(900);
            o.dragged = {status: r && r.status(), ...(await read('dragged'))};
            await add('Banana'); o.oneMore = await read('onemore');
            fact('catorder', o);
        });

        // ============================================================================ sameday
        if (on('sameday')) await step('sameday', async () => {
            for (const kind of ['same', 'own']) {
                const c = await make(`d${kind}`, {itemsPerPage: 3, sections: [{abbrev: 'PRE', path: 'preprints', title: 'Preprints'}]});
                const titles = []; for (let i = 1; i <= 13; i++) { const n = String(i).padStart(2, '0'); titles.push(`Tide ${n}`); await post(c, `t${n}`, `Tide ${n}`, 'PRE', kind === 'same' ? '2024-05-01' : `2024-05-${n}`); }
                for (const pass of [1, 2]) for (const [k, p] of [['archives', '/preprints'], ['section', '/preprints/section/preprints']]) { const w = await walk(c, p, `sameday-${kind}-${k}-${pass}`); fact(`sameday-${kind}-${k}-${pass}`, {pages: w.pages.map((x) => x.map((y) => y.replace('Tide ', '')).join(' ')), pagers: w.pagers, distinct: w.distinct, repeated: w.repeated, never: titles.filter((x) => !w.n[x])}); }
                if (kind === 'same') { await as(`${c}m`, c); const save = await setPerPage(c, 25); const o = {save}; for (const [k, p] of [['archives', '/preprints'], ['section', '/preprints/section/preprints']]) { const r = await see(c, p, `sameday-onepage-${k}`); o[k] = {shown: r.items.length, distinct: new Set(r.items).size, pager: r.pager}; } const pl = await see(c, '/preprints/index/2', 'sameday-onepage-left-behind'); o.leftBehind = b(pl); o.sectionLeftBehind = b(await see(c, '/preprints/section/preprints/2', 'sameday-onepage-section-2')); fact('sameday-onepage', o); }
            }
        });

        // ============================================================================ paths
        if (on('paths')) await step('paths', async () => {
            const c = await make('w'); await post(c, 'a', 'In the first section', 'PRE', '2024-02-01');
            await as(`${c}m`, c); await openSections(c); await editSection('Preprints');
            record('paths-window', await screen(page)); await shot(page, 'paths-window');
            await loc(page, 'section window "Section URL Path"', box('path')); await loc(page, 'section window "Section archive Description"', win().locator('iframe[id^="description"]'));
            fact('paths-default', {rows: await rows(), path: await box('path').inputValue(), description: await windowDescription()});
            // left unsaved
            await box('path').fill('never-saved'); await typeDescription('Never saved'); await win().getByRole('heading').first().click(); await sleep(300);
            dlg.take(); dlg.answer = 'accept'; await win().getByRole('link', {name: 'Cancel', exact: true}).click(); await sleep(900); dlg.answer = 'dismiss';
            const asked = dlg.take(); await openSections(c); await editSection('Preprints');
            fact('paths-left-unsaved', {asked, path: await box('path').inputValue(), description: await windowDescription()});
            fact('paths-before', b(await see(c, '/preprints/section/preprints', 'paths-before')));
            await typeDescription('Short papers from our members', 'members');
            const typed = await windowDescription(); const s1 = await saveSection(); await editSection('Preprints'); const same = await windowDescription();
            await openSections(c); await editSection('Preprints'); fact('paths-description', {typed, save: s1, samePage: same, afterReload: await windowDescription()});
            const d = await see(c, '/preprints/section/preprints', 'paths-described'); await shot(vis, 'paths-described'); fact('paths-described', {...b(d), main: d.main});
            await box('path').fill('papers'); const s2 = await saveSection();
            fact('paths-changed', {save: s2, old: b(await see(c, '/preprints/section/preprints', 'paths-old')), new: b(await see(c, '/preprints/section/papers', 'paths-new')), otherCase: b(await see(c, '/preprints/section/Papers', 'paths-case')), unknown: b(await see(c, '/preprints/section/nosuch', 'paths-unknown')), none: b(await see(c, '/preprints/section', 'paths-none'))});
            // more sections, made on screen
            const made = {};
            for (const [t, a, p] of [['Twin', 'TWN', 'papers'], ['Spaced', 'SPC', 'a b'], ['Slashed', 'SLS', 'a/b'], ['Mixed', 'MIX', 'a b/c'], ['Accented', 'ACC', 'été'], ['Notes & Queries', 'NAQ', 'notes']]) made[t] = await create(t, a, p);
            fact('paths-made', made); await openSections(c); record('paths-table', await screen(page)); await shot(page, 'paths-table');
            await post(c, 'tw', 'In Twin', 'TWN', '2024-02-02'); await post(c, 'sp', 'In Spaced', 'SPC', '2024-02-03');
            const odd = async () => { const o = {}; for (const [k, p] of [['shared', 'papers'], ['a b', 'a b'], ['a%20b', 'a%20b'], ['a+b', 'a+b'], ['a-b', 'a-b'], ['a/b', 'a/b'], ['a%2Fb', 'a%2Fb'], ['a b/c', 'a b/c'], ['a', 'a'], ['ab', 'ab'], ['été', 'été'], ['notes', 'notes']]) { const r = await see(c, `/preprints/section/${p}`, `paths-odd-${k.replace(/\W/g, '_')}`); o[k] = r.status === 200 ? {h1: r.h1[0], tab: r.tab, items: r.items, empty: r.empty} : r.status; } return o; };
            fact('paths-first-Preprints', {rows: await rows(), pages: await odd()});
            const r2 = await toTop(c, 'Twin'); fact('paths-first-Twin', {rows: r2, pages: await odd()});
            await editSection('Twin'); await box('isInactive').check(); const s3 = await saveSection(); fact('paths-first-Twin-inactive', {save: s3, shared: b(await see(c, '/preprints/section/papers', 'paths-twin-inactive'))});
            const r3 = await toTop(c, 'Spaced'); fact('paths-first-Spaced', {rows: r3, pages: await odd()});
            await post(c, 'sp2', 'In Spaced again', 'SPC', '2024-02-04'); const s4 = await setPerPage(c, 1); fact('paths-spaced-paged', {save: s4, walk: await walk(c, '/preprints/section/a b', 'paths-spaced-paged')}); await setPerPage(c, 25);
            fact('paths-archives', b(await see(c, '/preprints', 'paths-archives')));
            note(`K6 [ops] ${RUN}: the section window is ready when TinyMCE's "description" editor is initialized; "Done" in ordering is a link`);
        });

        // ============================================================================ links
        if (on('links')) await step('links', async () => {
            const c = await make('l', {sections: [{abbrev: 'PRE', path: 'preprints', title: 'Preprints'}, {abbrev: 'LTR', path: 'letters', title: 'Letters'}], categories: [{path: 'arts', title: 'Fine Arts', children: [{path: 'painting', title: 'Oil Painting'}]}]}, [['r', 'reader', 'Rita']]);
            const id = await post(c, 'l', 'A letter', 'LTR', '2024-03-04', {categories: ['arts', 'painting']});
            const PAGES = [['home', ''], ['archives', '/preprints'], ['preprint', `/preprint/view/${id}`], ['category', '/preprints/category/arts'], ['subcategory', '/preprints/category/painting'], ['search', '/search/search?query=letter'], ['about', '/about'], ['submissions', '/about/submissions'], ['masthead', '/about/editorialMasthead'], ['contact', '/about/contact'], ['privacy', '/about/privacy'], ['section', '/preprints/section/letters'], ['login', '/login']];
            for (const who of ['visitor', 'reader', 'manager']) {
                const p = who === 'visitor' ? vis : page; if (p === page) await as(`${c}${who[0]}`, c);
                const o = {}; for (const [k, a] of PAGES) { const r = await see(c, a, `links-${who}-${k}`, p); o[k] = {st: r.status, trail: r.trail, toSections: r.sectionLinks, namesLetters: /\bLetters\b/.test(r.main)}; }
                fact(`links-${who}`, o);
            }
            const crumb = await (async () => { await vis.goto(at(c, `/preprint/view/${id}`)); await idle(vis); await shot(vis, 'links-preprint'); return vis.locator('.cmp_breadcrumbs li').evaluateAll((l) => l.map((x) => ({text: x.innerText.trim(), link: x.querySelector('a')?.getAttribute('href') || null}))); })();
            const map = await vis.request.get(at(c, '/sitemap')); const xml = await map.text(); fact('links-preprint-trail', {crumb, sitemap: {st: map.status(), locs: (xml.match(/<loc>[^<]+/g) || []).length, sections: (xml.match(/preprints\/section[^<]*/g) || [])}});
            // a menu item made by hand
            await as(`${c}m`, c); await menu.openNav(page, app, c);
            const item = await menu.saveItem(page, {title: 'Letters page', type: 'Remote URL', url: at(c, '/preprints/section/letters')});
            await menu.openMenu(page, 'Primary Navigation Menu'); let dr = await menu.drag(page, 'Letters page', 'Unassigned', {panel: 'Assigned'}); const first = dr.landed; if (!menu.brief(await menu.panels(page)).assigned.some((x) => x.includes('Letters page'))) dr = await menu.drag(page, 'Letters page', 'Unassigned', {before: 'About'}); const arranged = menu.brief(await menu.panels(page)); const sv = await menu.save(page);
            fact('links-menu-made', {types: item.types, item: item.notices, drag: {first, last: dr}, arranged: arranged.assigned, save: {status: sv.status, open: sv.open, notices: sv.notices.map((x) => x.text)}});
            await vis.goto(at(c)); await idle(vis); const l = vis.locator('#navigationPrimary a').filter({hasText: 'Letters page'}); await loc(vis, 'main menu, an item made by hand (under "About")', l);
            if (await l.count()) { if (!(await l.isVisible())) { await vis.locator('#navigationPrimary').getByText('About', {exact: true}).first().hover(); await l.waitFor({timeout: 5000}); } await shot(vis, 'links-menu', {viewport: true}); await l.click(); await vis.waitForLoadState('load'); await idle(vis); fact('links-menu-pressed', b({status: 200, ...(await vis.evaluate(READ))})); } else fact('links-menu-pressed', 'no such item');
        });

        // ============================================================================ noabstract (the retired OPS6)
        if (on('noabstract')) await step('noabstract', async () => {
            const P = require('../../../../../apps/ops/playwright/pages/PublicationPages.js');
            const c = await make('n', {sections: [{abbrev: 'PRE', path: 'preprints', title: 'Preprints', wordCount: 0}, {abbrev: 'NAB', path: 'nab', title: 'No Abstract', wordCount: 0, abstractsNotRequired: true}]});
            await post(c, 'w', 'With an abstract', 'PRE', '2024-04-01'); const id = await post(c, 'n', 'Without an abstract', 'NAB', null, {galleys: [{label: 'PDF', locale: 'en', file: 'preprint.pdf'}]});
            await as(`${c}m`, c); await page.goto(at(c, `/dashboard/editorial?workflowSubmissionId=${id}`)); await idle(page);
            const S = new P.PublicationScreen(page); await S.openPage('Title & Abstract'); await S.fillRichText('titleAbstract', 'abstract', 'en', ''); await S.save();
            await P.openPostWindow(page); await P.confirmPost(page);
            const o = {stored: sql(app, `select setting_name, locale, setting_value from publication_settings ps join publications p on p.publication_id=ps.publication_id where p.submission_id=${id} and setting_name='abstract'`), archives: (await see(c, '/preprints', 'noabstract-archives')).items, section: b(await see(c, '/preprints/section/nab', 'noabstract-section'))};
            for (const [k, q] of [['all', ''], ['its section', `&set=${c}:NAB`], ['the other section', `&set=${c}:PRE`]]) { const r = await vis.request.get(at(c, `/oai?verb=ListRecords&metadataPrefix=oai_dc${q}`)); const x = await r.text(); o[k] = {st: r.status(), titles: (x.match(/<dc:title[^>]*>[^<]+/g) || []).map((y) => y.replace(/<[^>]*>/, '')), descriptions: (x.match(/<dc:description/g) || []).length, bytes: x.length}; }
            fact('noabstract', o);
        });

        // ============================================================================ controls {OJS OMP}
        if (on('controls')) await step('controls', async () => {
            const o = {};
            for (const [k, p] of [['home', ''], ['preprints', '/preprints'], ['preprints-2', '/preprints/index/2'], ['section', '/preprints/section/preprints'], ['list', app.name === 'ojs' ? '/issue/archive' : '/catalog']]) { const r = await see(app.contextPath, p, `controls-${k}`); o[k] = {st: r.status, h1: r.h1, header: r.header, trail: r.trail, main: flat(r.main, 160)}; }
            if (app.name === 'ojs') { const r = await see(app.contextPath, '/issue/archive/2', 'controls-archive-2'); o.archivePast = {st: r.status, h1: r.h1}; }
            o.menu = await (async () => { await vis.goto(at(app.contextPath)); await idle(vis); return vis.locator('#navigationPrimary > li > a').evaluateAll((a) => a.map((x) => `${x.innerText.trim()} → ${x.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`)); })();
            fact('controls', o);
        });
    } finally {
        await signOut(page).catch(() => {});
        await close();
    }
});
