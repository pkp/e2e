// U12 on stable-3_5_0, claim check chunk K4 (2026-12-25): the reader's side of Announcements — the public Announcements
// page, an announcement's page, the home page block, the header item, the posted date, the "Edit" link; and what the
// "Cross-feature interactions" list says of other screens.
// Spec: lines/stable-3_5_0/docs/specs/U12-announcements.md — Actors rows "Read …" and "Follow the Edit link", Rules 9–12,
// Rule 14's posted date, Cross-feature interactions, register A10 and A24, open questions td3, td7, td8, td9.
// No assertions: the script records, the reader judges.
//
//   for R in s1 s2; do for A in ojs omp ops; do
//     PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U12-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=$R PART=public,count \
//       bin/app-lock.sh shared $A -- node bin/probe.js $A lines/stable-3_5_0/shared/playwright/checks/U12-stable-3_5_0/K4/k4.js
//     … PART=roles      … PART=home,header,dates      … PART=titles,pointers      … PART=site        (same line, one call each)
//   done; done
//
// Facts land in k4-facts-<run>-<app>.json, one key per part; snapshots as k4-<name>-<run>-<app>. Each part seeds its own
// scratch contexts (prefix u12k4) and reads no other part's file. `site` runs on a copy of the install (the kit's ownServer),
// so the fleet's own site-level settings stay as they are; after it, look for "Failed to listen" in its own-server log.
// The menu window's helpers come from ../../U08-stable-3_5_0/K1/lib.js, the home page's from ../../U10-stable-3_5_0/K2/lib.js.
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, ownServer} = require('../../../probe');
const NAV = require('../../U08-stable-3_5_0/K1/lib.js');
const HOME = require('../../U10-stable-3_5_0/K2/lib.js');

const RUN = process.env.PROBE_RUN || 'r0';
const PARTS = (process.env.PART || 'public,count,roles,home,header,dates,titles,pointers,site').split(',').map((s) => s.trim()).filter(Boolean);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const day = (n) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const PICTURE = path.resolve(__dirname, '../../../../../../../shared/playwright/checks/U12/I27A/photo.png');

/** Every helper bound to one page of one install. ctx 'index' is the site. */
function kit(app, page) {
    const cu = (ctx, p = '', lc = '') => app.url(`/index.php/${ctx}${lc ? `/${lc}` : ''}${p}`);
    const dialogs = []; page.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
    const bad = []; page.on('response', (r) => { if (r.status() >= 400 && !/plugin-gallery/.test(r.url())) bad.push({t: Date.now(), s: `${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 170)}`}); });
    const dlg = () => page.locator('[role="dialog"]:visible').last();
    const panel = () => page.locator('.listPanel:visible').first();
    const K = {
        cu, dlg, panel, dialogs, page,
        badSince: (t0) => bad.filter((x) => x.t >= t0).map((x) => x.s),
        async as(u, ctx) { if (!u) { await signOut(page).catch(() => {}); return; } await signIn(page, u, ctx ? {contextPath: ctx} : {}); await idle(page).catch(() => {}); },
        async snap(name, extra = {}) { let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300)}; } record(`k4-${name}`, {...s, ...extra}); await shot(page, `k4-${name}`).catch(() => {}); return s; },
        async go(ctx, p = '', lc = '') { const r = await page.goto(cu(ctx, p, lc)).catch(() => null); await idle(page).catch(() => {}); return r ? r.status() : null; },
        async what() {
            const text = await page.locator('body').innerText().catch(() => ''); const u = page.url();
            const h1 = (await page.locator('h1').allInnerTexts().catch(() => [])).map((x) => flat(x, 100)).filter(Boolean).join(' / ');
            const kind = /\/login(\?|$)/.test(u) ? 'LOGIN' : /The current role does not have access to this operation\./.test(text) ? 'DENIED' : /404 Not Found/i.test(text) ? '404' : text.trim() ? `H1:${h1}` : 'EMPTY';
            return `${kind} ${rel(u)}`;
        },
        /** The page as a visitor reads it: header, crumbs, headings, summaries, the block, the "Edit" link, what else it offers. */
        async read() {
            return page.evaluate(() => {
                const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null), r = (u) => (u || '').replace(/^https?:\/\/[^/]+/, '');
                const top = (e) => (e ? Math.round(e.getBoundingClientRect().top + scrollY) : null);
                const art = (a) => { const h = a.querySelector('h1,h2,h3,h4'), i = a.querySelector('img'), rm = a.querySelector('.read_more'), s = a.querySelector('.summary'), d = a.querySelector('.description');
                    return {heading: h && h.tagName, title: t(h), href: h && h.querySelector('a') ? r(h.querySelector('a').href) : null, date: t(a.querySelector('.date')), img: i ? {src: r(i.src).replace(/\?.*/, ''), alt: i.alt, drawn: i.naturalWidth > 0, top: top(i)} : null,
                        tops: {title: top(h), date: top(a.querySelector('.date')), text: top(d || s)}, summary: s ? s.innerText.replace(/\s+/g, ' ').trim() : null, description: t(d),
                        readMore: rm ? {shown: t(rm.querySelector('[aria-hidden="true"]')), reader: t(rm.querySelector('.pkp_screen_reader')), href: r(rm.href)} : null}; };
                const nav = document.querySelector('#navigationPrimary');
                const main = document.querySelector('.pkp_structure_main');
                const block = document.querySelector('section.cmp_announcements'), pg = document.querySelector('.page_announcements, .page_announcement');
                const edit = document.querySelector('.cmp_edit_link'), h1 = document.querySelector('h1');
                const kids = pg ? [...pg.children].map((c) => `${c.tagName.toLowerCase()}${c.className ? '.' + String(c.className).split(' ')[0] : ''}: ${(t(c) || '').slice(0, 90)}`) : null;
                return {
                    url: r(location.href), title: document.title.trim(), lang: document.documentElement.lang, header: nav ? [...nav.children].filter((l) => l.tagName === 'LI').map((l) => t(l.querySelector(':scope > a'))) : null,
                    headerItem: nav ? [...nav.querySelectorAll('a')].filter((a) => /\/announcement$/.test(a.getAttribute('href') || '')).map((a) => `${t(a)} → ${r(a.href)}`) : null,
                    crumbs: [...document.querySelectorAll('.cmp_breadcrumbs li')].map((l) => ({text: t(l), href: l.querySelector('a') ? r(l.querySelector('a').href) : null})), h1: t(h1), kids,
                    list: [...document.querySelectorAll('ul.cmp_announcements > li')].map((l) => art(l.querySelector('article') || l)),
                    full: document.querySelector('.obj_announcement_full') ? art(document.querySelector('.obj_announcement_full')) : null,
                    block: block ? {heading: t(block.querySelector('h2')), headingBox: ((h) => { const b = h.getBoundingClientRect(), c = getComputedStyle(h); return `${Math.round(b.width)}x${Math.round(b.height)} clip=${c.clip} position=${c.position}`; })(block.querySelector('h2')), items: [...block.querySelectorAll('article')].map(art), links: block.querySelectorAll('a[href]').length} : null, blocks: document.querySelectorAll('section.cmp_announcements').length,
                    edit: edit ? {text: t(edit), href: r(edit.href), top: top(edit), h1Top: top(h1), left: Math.round(edit.getBoundingClientRect().left), h1Left: Math.round(h1.getBoundingClientRect().left)} : null,
                    controls: main ? [...main.querySelectorAll('a[href], button, input, select')].map((a) => t(a) || a.getAttribute('aria-label') || a.name || a.tagName) : null,
                    paging: [...document.querySelectorAll('.cmp_pagination')].map(t), skip: [...document.querySelectorAll('.cmp_skip_to_content a')].map((a) => `${t(a)} → ${a.getAttribute('href')}`),
                    main: t(main) ? t(main).slice(0, 900) : null, messages: [...document.querySelectorAll('.cmp_notification, .pkpNotification, [role="alert"]')].map(t),
                };
            }).catch((e) => ({error: flat(e.message, 200)}));
        },
        async pub(ctx, p = '', lc = '') { const t0 = Date.now(); const code = await K.go(ctx, p, lc); return {code, what: await K.what(), ...(await K.read()), bad: K.badSince(t0)}; },
        async pressTo(locator) { const windows = page.context().pages().length; await locator.click(); await page.waitForLoadState('load').catch(() => {}); await idle(page).catch(() => {}); await sleep(300); return {what: await K.what(), url: rel(page.url()), sameWindow: page.context().pages().length === windows}; },
        // ---- the announcement panel
        async closed(ms = 10_000) { const end = Date.now() + ms; while (Date.now() < end && (await page.locator('[role="dialog"]:visible').count())) await sleep(200); await sleep(600); return !(await page.locator('[role="dialog"]:visible').count()); },
        titleBox: (l) => dlg().locator(l ? `input[name="title-${l}"], input[id*="title"][id$="-${l}"]` : 'input[name^="title"]').first(),
        rows: async () => panel().locator('.listPanel__itemTitle').allInnerTexts().then((l) => l.map((x) => flat(x))).catch(() => null),
        async openPage(ctx) { await K.go(ctx, '/management/settings/announcements'); await panel().waitFor({timeout: T}); await idle(page).catch(() => {}); },
        async mce(re, text) {
            const ids = await dlg().locator('iframe[id$="_ifr"]').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => e.id.replace(/_ifr$/, ''))); const id = ids.find((i) => re.test(i));
            await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T}); await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await page.keyboard.type(text); await sleep(300);
        },
        async savePanel() { const w = page.waitForResponse((r) => /\/announcements(\/\d+)?(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await dlg().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; const gone = await K.closed(5000); await idle(page).catch(() => {}); const b = r ? await r.json().catch(() => ({})) : {}; return {http: r ? r.status() : null, id: b.id ?? null, closed: gone}; },
        async add({title, short, full, expiry, image, alt}) {
            await panel().getByRole('button', {name: 'Add Announcement', exact: true}).click(); await K.titleBox().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(400);
            await K.titleBox().fill(title); if (short) await K.mce(/descriptionShort/, short); if (full) await K.mce(/description(?!Short)/, full); if (expiry) await dlg().locator('input[name="dateExpire"]').fill(expiry);
            if (image) { const up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()), {timeout: T}).catch(() => null); await page.locator('input[type="file"]').last().setInputFiles(image); await up; await idle(page).catch(() => {}); await sleep(600); if (alt) await dlg().getByRole('textbox', {name: 'Alternate text'}).fill(alt); }
            return K.savePanel();
        },
        async retitle(from, to) { await panel().locator('.listPanel__item').filter({hasText: from}).first().getByRole('button', {name: 'Edit', exact: true}).click(); await K.titleBox().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(400); await K.titleBox().fill(to); return K.savePanel(); },
        // ---- Settings › Website, the journal's or the site's
        async tab(ctx, top, side) { await page.goto('about:blank'); await K.go(ctx, '/management/settings/website'); await page.locator(`#${top}-button`).first().click(); await sleep(300); await page.locator(`[id="${side}-button"]`).first().click(); await idle(page).catch(() => {}); await sleep(500); return page.locator(`[id="${side}"] form`).first(); },
        async save(form, re) { const w = page.waitForResponse((r) => re.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await form.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; const saved = await form.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 6000}).then(() => true, () => false); await idle(page).catch(() => {}); return {http: r && r.status(), saved}; },
        async count(ctx, n) { const f = await K.tab(ctx, 'setup', 'announcements'); await f.locator('input[name="numAnnouncementsHomepage"]').fill(String(n)); return K.save(f, /\/api\/v1\/contexts\/\d+/); },
    };
    return K;
}

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOmp = app.name === 'omp', isOps = app.name === 'ops';
    const log = (...a) => console.log(`[k4 ${RUN} ${app.name}]`, new Date().toISOString().slice(11, 19), ...a);
    const fact = (k, v) => { record('k4-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 220)); };
    const mk = async (t, k, {context, ...more}) => { const r = await app.api.createContext({tag: `${t}${k}`, context: {name: `U12 K4 ${k} ${t}`, acronym: 'U12', country: 'CA', ...context}, ...more}); return {path: r.path, id: r.contextId, anns: Object.fromEntries((r.announcements || []).map((a) => [typeof a.title === 'string' ? a.title : a.title.en, a.id]))}; };
    const part = async (name, fn, {own} = {}) => {
        if (!PARTS.includes(name)) return;
        const o = {}; let site = null, b = null;
        try { const S = own ? await own() : null; if (own) site = await ownServer(app); const at = site ? site.app : app; b = await launch(at); b.page.setDefaultTimeout(15_000); b.page.setDefaultNavigationTimeout(90_000); const K = kit(at, b.page); o.siteOnFleet = sql(at, "select setting_value from site_settings where setting_name='enableAnnouncements'"); await fn({o, at, page: b.page, K, S}); if (K.dialogs.length) o.dialogs = K.dialogs; }
        catch (e) { o.ERROR = flat(e.stack, 900); log('ERROR', name, o.ERROR); if (b) await shot(b.page, `k4-error-${name}`).catch(() => {}); }
        finally { fact(name, o); if (b) await b.close().catch(() => {}); if (site) await site.close(); }
    };

    // ================================================= Rules 9 and 10: the Announcements page, an announcement's page
    await part('public', async ({o, page, K}) => {
        const t = tag('u12k4p'), m = `${t}m`, rd = `${t}rd`;
        const A = await mk(t, 'a', {enableAnnouncements: true, announcementsIntroduction: {en: '<p>Welcome to the news page.</p>'}, numAnnouncementsHomepage: 2, users: [{username: m, roles: ['manager']}, {username: rd, roles: ['reader']}],
            announcements: [{title: 'Expired workshop', descriptionShort: {en: '<p>Gone.</p>'}, dateExpire: day(-1)}, {title: 'Oldest call', descriptionShort: {en: '<p>Short of the oldest.</p>'}, description: {en: '<p>Full text of the oldest.</p>'}}]});
        const B = await mk(t, 'b', {enableAnnouncements: true, announcementsIntroduction: {en: '<p>Nothing is announced yet.</p>'}, numAnnouncementsHomepage: 3, users: [{username: m, roles: ['manager']}], announcements: [{title: 'Gone already', dateExpire: day(-1)}]});
        const N = await mk(t, 'n', {enableAnnouncements: true, numAnnouncementsHomepage: 3});
        o.contexts = {A, B, N}; await sleep(1500);
        await K.as(m, A.path); await K.openPage(A.path); o.added = [];
        for (const s of [{title: 'Short only', short: 'Short text and nothing more.', expiry: day(30)}, {title: 'Title only'}, {title: 'Newest event', short: 'Short of the newest.', full: 'Full text of the newest event.', image: PICTURE, alt: 'A picture of the hall'}, {title: 'Late but expired', expiry: day(-1)}]) o.added.push({title: s.title, ...(await K.add(s))});
        o.ids = Object.fromEntries(o.added.map((a) => [a.title, a.id])); o.edited = await K.retitle('Oldest call', 'Oldest call edited'); o.managerRows = await K.rows(); await K.snap('public-manager-list');
        await K.as(null);
        o.home = await K.pub(A.path); await K.snap('public-home');
        o.headerPress = await K.pressTo(page.locator('#navigationPrimary').getByRole('link', {name: 'Announcements', exact: true}));
        o.list = await K.read(); const s = await K.snap('public-list'); o.listAria = (s.aria && (s.aria.main || JSON.stringify(s.aria)) || '').toString().slice(0, 2500);
        await loc(page, 'Announcements page: the summaries', page.locator('ul.cmp_announcements > li')); await loc(page, 'Announcements page: "Read More" of a summary', page.locator('.obj_announcement_summary .read_more'));
        o.crumbHome = await K.pressTo(page.locator('.cmp_breadcrumbs').getByRole('link', {name: 'Home', exact: true}));
        const view = async (label, open) => { await K.go(A.path, '/announcement'); const pressed = await K.pressTo(open()); const r = await K.read(); await K.snap(`public-view-${label}`); return {pressed: pressed.what, sameWindow: pressed.sameWindow, title: r.title, crumbs: r.crumbs, full: r.full, controls: r.controls, header: r.header, edit: r.edit}; };
        const sum = (title) => page.locator('ul.cmp_announcements > li').filter({hasText: title}).first();
        o.views = {byTitle: await view('newest', () => sum('Newest event').locator('h2 a')), byReadMore: await view('newest-readmore', () => sum('Newest event').locator('a.read_more')), shortOnly: await view('short', () => sum('Short only').locator('h2 a')), titleOnly: await view('title', () => sum('Title only').locator('a.read_more')), oldest: await view('oldest', () => sum('Oldest call').locator('h2 a'))};
        o.crumbList = await K.pressTo(page.locator('.cmp_breadcrumbs').getByRole('link', {name: 'Announcements', exact: true}));
        o.addresses = {};
        for (const [k, p] of [['expired', `/${A.anns['Expired workshop']}`], ['expiredLate', `/${o.ids['Late but expired']}`], ['unknown', '/999999'], ['otherJournal', `/${B.anns['Gone already']}`], ['word', '/abc'], ['none', ''], ['huge', '/99999999999999']]) { const r = await K.pub(A.path, `/announcement/view${p}`); o.addresses[k] = {code: r.code, what: r.what, items: (r.list || []).length, messages: r.messages, bad: r.bad, main: flat(r.main, 160)}; await K.snap(`public-address-${k}`); }
        const own = await K.pub(B.path, `/announcement/view/${A.anns['Oldest call']}`); o.addresses.liveOfOther = {code: own.code, what: own.what, items: own.list.length, messages: own.messages, main: flat(own.main, 160)};
        // A10: nothing to list, with an introduction and without
        o.empty = {intro: await K.pub(B.path, '/announcement')}; await K.snap('public-empty-intro'); o.empty.bare = await K.pub(N.path, '/announcement'); await K.snap('public-empty-bare'); o.empty.homeIntro = await K.pub(B.path); o.empty.homeBare = await K.pub(N.path); await K.snap('public-empty-home');
        await K.as(m, B.path); o.empty.manager = await K.pub(B.path, '/announcement'); await K.snap('public-empty-manager');
        // a reader, signed in
        await K.as(rd, A.path); const l = await K.pub(A.path, '/announcement'); await K.snap('public-reader-list'); const v = await K.pub(A.path, `/announcement/view/${o.ids['Newest event']}`); const h = await K.pub(A.path); o.reader = {list: l.list.map((x) => x.title), edit: [l.edit, v.edit, h.edit], view: v.full, home: h.block, skip: h.skip};
        await K.as(null);
    });

    // ================================================= Rule 11: the number, and a long list (no pages)
    await part('count', async ({o, page, K}) => {
        const t = tag('u12k4c'), m = `${t}m`;
        const L = await mk(t, 'l', {enableAnnouncements: true, numAnnouncementsHomepage: 40, users: [{username: m, roles: ['manager']}], announcements: Array.from({length: 35}, (_, i) => ({title: `Notice ${String(i + 1).padStart(2, '0')}`, descriptionShort: {en: '<p>Short.</p>'}}))});
        const C = await mk(t, 'c', {enableAnnouncements: true, numAnnouncementsHomepage: 2, users: [{username: m, roles: ['manager']}], announcements: [{title: 'First post', descriptionShort: {en: '<p>Short one.</p>'}}]});
        o.contexts = {L, C}; const brief = (r) => ({code: r.code, block: r.block && {heading: r.block.heading, items: r.block.items.map((i) => [i.heading, i.title, i.date, i.summary, !!i.readMore]), links: r.block.links}, skip: r.skip, h2: r.main && /Announcements/.test(r.main)});
        const many = await K.pub(L.path, '/announcement'); o.long = {page: many.list.length, paging: many.paging, home40: (await K.pub(L.path)).block.items.length}; await K.snap('count-long-home');
        await sleep(1500); await K.as(m, C.path); await K.openPage(C.path); for (const n of ['Second post', 'Third post']) await K.add({title: n, short: `Short of ${n}.`});
        o.n = {}; for (const n of ['5', '3', '2', '1', '0', '']) { await K.as(m, C.path); const s = await K.count(C.path, n); await K.as(null); o.n[n || 'empty'] = {save: s, ...brief(await K.pub(C.path))}; await K.snap(`count-${n || 'empty'}`); }
        await K.as(m, C.path); await K.count(C.path, '2'); await K.as(null);
        // the block's links and the skip link, pressed
        const block = page.locator('section.cmp_announcements'); o.pressed = {};
        for (const [k, f] of [['title', () => block.locator('h3 a')], ['readMore', () => block.locator('a.read_more')], ['second', () => block.locator('.more h4 a').first()]]) { await K.go(C.path); o.pressed[k] = (await K.pressTo(f())).what; }
        // where the parts stand, in a wide window and a narrow one; the heading as Chromium's accessibility tree has it
        o.layout = {}; for (const w of [1280, 400]) { await page.setViewportSize({width: w, height: 900}); await K.go(C.path); await sleep(400); o.layout[w] = await block.evaluate((b) => [...b.querySelectorAll('h2, article')].map((e) => { const r = e.getBoundingClientRect(); return `${e.tagName} ${e.innerText.replace(/\s+/g, ' ').trim().slice(0, 30)} x=${Math.round(r.x)} y=${Math.round(r.y)} w=${Math.round(r.width)} h=${Math.round(r.height)}`; })); await shot(page, `k4-count-width-${w}`).catch(() => {}); }
        await page.setViewportSize({width: 1280, height: 900}); o.headingInAria = (await K.snap('count-wide')).aria; o.headingInAria = /heading \\"Announcements\\"/.test(JSON.stringify(o.headingInAria));
        await K.go(C.path); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); await page.keyboard.press('Tab'); o.skipFocused = await page.evaluate(() => { const a = document.activeElement, r = a.getBoundingClientRect(); return {text: a.innerText.trim(), shown: r.width > 5 && r.height > 5}; }); await shot(page, 'k4-count-skip-focused', {viewport: true}).catch(() => {}); await page.keyboard.press('Enter'); await sleep(600);
        o.skipLands = {url: rel(page.url()), next: await page.evaluate(() => { const e = document.querySelector('#homepageAnnouncements'); return {anchorTop: e && Math.round(e.getBoundingClientRect().top)}; })}; await page.keyboard.press('Tab'); o.skipLands.nextTab = flat(await page.evaluate(() => document.activeElement.innerText));
    });

    // ================================================= Actors rows 4 and 5, td3: who reads, who gets "Edit"
    await part('roles', async ({o, page, K}) => {
        const t = tag('u12k4r'), P = (s) => `${t}${s}`; const ann = [{title: 'Level post', descriptionShort: {en: '<p>Short.</p>'}}];
        const levels = [['mgr', ['manager']], ...(isOps ? [] : [['ed', ['editor']], ['pe', ['productionEditor']]]), ['se', ['sectionEditor']], ['ast', [isOps ? 'editorialBoardMember' : 'copyeditor']], ['au', ['author']], ...(isOps ? [] : [['rev', ['externalReviewer']]]), ['rd', ['reader']], ...(isOjs ? [['sub', ['subscriptionManager']]] : [])];
        const base = {enableAnnouncements: true, numAnnouncementsHomepage: 1, announcements: ann};
        const R = await mk(t, 'r', {...base, users: levels.map(([k, roles]) => ({username: P(k), roles}))});
        const X = {adminManager: R}; const other = P('oth'); await mk(t, 'o', {users: [{username: other, roles: ['manager']}]});
        const endManager = (c, del) => sql(app, `${del ? 'delete from user_user_groups' : "update user_user_groups set date_end = now() - interval '1 day'"} where user_id = (select user_id from users where username='admin') and user_group_id in (select ug.user_group_id from user_groups ug join user_group_settings g on g.user_group_id = ug.user_group_id and g.setting_name = 'nameLocaleKey' where ug.context_id = ${Number(c.id)} and ug.role_id = 16 and g.setting_value = 'default.groups.name.manager')`);
        X.adminSectionEditor = await mk(t, 'xs', {...base, users: [{username: 'admin', roles: ['sectionEditor']}]}); endManager(X.adminSectionEditor);
        if (!isOps) { X.adminEditor = await mk(t, 'xe', {...base, users: [{username: 'admin', roles: ['editor']}]}); endManager(X.adminEditor); }
        X.adminNone = await mk(t, 'xn', base); endManager(X.adminNone, true);
        o.contexts = X; o.adminRoles = Object.fromEntries(Object.entries(X).map(([k, c]) => [k, sql(app, `select ug.role_id || ' end=' || coalesce(uug.date_end::text, 'open') from user_user_groups uug join user_groups ug using (user_group_id) where uug.user_id = (select user_id from users where username='admin') and ug.context_id = ${Number(c.id)}`).split('\n')]));
        const visit = async (who, c, label) => {
            await K.as(who, c.path); const r = {}; const l = await K.pub(c.path, '/announcement'); const s = await K.snap(`roles-${label}-list`); r.list = {what: l.what, items: l.list.length, edit: l.edit, kids: l.kids, aria: (JSON.stringify(s.aria || '').match(/Edit (Edit|Open)[A-Za-z ]{0,60}/) || [null])[0]};
            if (l.edit) { const p = await K.pressTo(page.locator('a.cmp_edit_link')); r.pressed = {...p, tabs: await page.locator('[role="tab"]').evaluateAll((e) => e.filter((x) => x.offsetParent).map((x) => `${x.innerText.trim()}${x.getAttribute('aria-selected') === 'true' ? '*' : ''}`)), rows: await K.rows()}; await K.snap(`roles-${label}-pressed`); }
            const v = await K.pub(c.path, `/announcement/view/${c.anns['Level post']}`); r.view = {what: v.what, edit: v.edit, text: v.full && v.full.title}; const h = await K.pub(c.path); r.home = {what: h.what, edit: h.edit, block: h.block && h.block.items.length}; await K.snap(`roles-${label}-home`); await K.as(null); return r;
        };
        o.levels = {signedOut: null}; await K.as(null); { const l = await K.pub(R.path, '/announcement'); o.levels.signedOut = {what: l.what, items: l.list.length, edit: l.edit}; }
        for (const [k] of levels) o.levels[k] = await visit(P(k), R, k);
        for (const [k, c] of Object.entries(X)) o.levels[k] = await visit('admin', c, k);
        o.levels.managerOfAnother = await visit(other, R, 'other');
        if (!isOps) { const Q = await mk(t, 'q', {...base, users: [{username: P('qed'), roles: ['editor']}], roles: {editor: {permitSettings: false}}}); o.levels.editorNoSettings = await visit(P('qed'), Q, 'nosettings'); }
        // a journal closed to signed-out visitors, and one not enabled
        const S = await mk(t, 's', {...base, restrictSiteAccess: true, users: [{username: P('srd'), roles: ['reader']}]}); const D = await mk(t, 'd', {...base, context: {enabled: false}, users: [{username: P('drd'), roles: ['reader']}, {username: P('dm'), roles: ['manager']}]});
        o.closed = {}; for (const [k, c, who] of [['restricted signed out', S, null], ['restricted reader', S, P('srd')], ['not enabled signed out', D, null], ['not enabled reader', D, P('drd')], ['not enabled manager', D, P('dm')]]) { await K.as(who, c.path); const r = {}; for (const [n, p] of [['list', '/announcement'], ['view', `/announcement/view/${c.anns['Level post']}`], ['home', '']]) { const x = await K.pub(c.path, p); r[n] = `${x.code} ${x.what}`; if (n === 'list') await K.snap(`roles-closed-${k.replace(/ /g, '-')}`); } o.closed[k] = r; await K.as(null); }
    });

    // ================================================= Rule 11, td7: the block's place on a full home page
    await part('home', async ({o, page, K}) => {
        const t = tag('u12k4h'), summary = {ojs: 'showDescriptionInJournalIndex', omp: 'showDescriptionInPressIndex', ops: 'showDescriptionInServerIndex'}[app.name];
        const F = await mk(t, 'f', {context: {description: {en: '<p>The K4 summary text.</p>'}}, users: [{username: `${t}au`, roles: ['author']}], categories: [{path: 'cat', title: 'K4 Category'}], enableAnnouncements: true, numAnnouncementsHomepage: 2, announcements: [{title: 'Home one', descriptionShort: {en: '<p>Short one.</p>'}}, {title: 'Home two', descriptionShort: {en: '<p>Short two.</p>'}}],
            highlights: [{title: 'K4 slide', description: 'K4 slide text', url: 'https://example.org/k4', urlText: 'K4 go'}], homepageImage: {file: 'profile-image-400.png', altText: 'K4 homepage image'}, additionalHomeContent: {en: '<p>K4 additional content</p>'}, themeOptions: {[summary]: true},
            ...(isOjs ? {issues: [{volume: 1, number: '1', year: 2026, published: true}], plugins: {announcementfeedplugin: {enabled: true}}} : {}), ...(isOmp ? {displayFeaturedBooks: true, displayNewReleases: true} : {})});
        o.context = F; for (const n of ['w1', 'w2']) await app.api.createSubmission({tag: `${t}${n}`, context: F.path, submitter: `${t}au`, title: `K4 work ${n}`, published: true, categories: ['cat'], ...(isOmp ? {[n === 'w1' ? 'featured' : 'newRelease']: [{in: 'catalog'}]} : {})});
        await K.pub(F.path); const h = await HOME.homeRead(page); await K.snap('home-full', {home: h}); o.order = h.parts.map((p) => `${p.part} | ${p.heading || ''} | top ${p.top} height ${p.height}`); o.skip = h.skipLinks; o.main = h.mainText; o.block = (await K.read()).block;
        const l = await K.pub(F.path, '/announcement'); o.listHighlight = {items: l.list.map((x) => x.title), slide: /K4 slide/.test(l.main)}; await K.snap('home-list');
        if (isOjs) { o.feeds = {}; for (const f of ['atom', 'rss', 'rss2']) { const r = await page.request.get(K.cu(F.path, `/gateway/plugin/AnnouncementFeedGatewayPlugin/${f}`)); const b = await r.text(); o.feeds[f] = {code: r.status(), slide: /K4 slide/.test(b), announcement: /Home one/.test(b)}; } }
    });

    // ================================================= Rule 12, td8: the header item and its eye in the menu's window
    await part('header', async ({o, page, K}) => {
        const t = tag('u12k4n'), m = `${t}m`; const users = [{username: m, roles: ['manager']}];
        const Off = await mk(t, 'off', {users}), On = await mk(t, 'on', {users, enableAnnouncements: true}); o.contexts = {Off, On};
        for (const [k, c] of [['off', Off], ['on', On]]) {
            await K.as(null); const h = await K.pub(c.path); o[k] = {header: h.header, item: h.headerItem, about: (await K.pub(c.path, '/about')).header}; await K.pub(c.path); await K.snap(`header-${k}`);
            if (k === 'on') o[k].press = (await K.pressTo(page.locator('#navigationPrimary').getByRole('link', {name: 'Announcements', exact: true}))).what; else o[k].address = (await K.pub(c.path, '/announcement')).what;
            await K.as(m, c.path); await NAV.openNav(page, app, c.path); o[k].grids = (await NAV.grids(page)).menus; await NAV.openMenu(page, 'Primary Navigation Menu', 'edit'); o[k].window = {headings: (await NAV.winState(page)).headings, panels: NAV.brief(await NAV.panels(page))}; await K.snap(`header-${k}-window`);
            const eye = NAV.itemBox(page, 'Announcements', 'Assigned').locator('.btnConditionalDisplay'); o[k].eye = await eye.evaluate((b) => ({html: b.outerHTML.replace(/\s+/g, ' '), icon: [...b.querySelectorAll('.fa')].map((i) => i.className)}));
            o[k].notice = await NAV.pressIcon(page, 'Announcements', 'Assigned', 'eye', `k4-header-${k}-notice`);
        }
    });

    // ================================================= Rule 14's posted date, td9
    await part('dates', async ({o, page, K}) => {
        const t = tag('u12k4d'), m = `${t}m`, two = ['en', 'fr_CA'];
        const D = await mk(t, 'd', {context: {name: {en: 'U12 K4 dates', fr_CA: 'U12 K4 dates FR'}, supportedLocales: two, supportedFormLocales: two}, users: [{username: m, roles: ['manager']}], enableAnnouncements: true, numAnnouncementsHomepage: 2,
            announcements: [{title: {en: 'Dated one', fr_CA: 'Un avis'}, descriptionShort: {en: '<p>Short.</p>', fr_CA: '<p>Court.</p>'}}, {title: {en: 'Dated two', fr_CA: 'Deux avis'}, descriptionShort: {en: '<p>Short.</p>', fr_CA: '<p>Court.</p>'}}, {title: {en: 'Past one', fr_CA: 'Avis perdu'}, dateExpire: day(-1)}]});
        o.context = D; o.moved = sql(app, `update announcements set date_posted='2026-11-01 10:00:00' where announcement_id in (${D.anns['Dated one']}, ${D.anns['Dated two']}) returning announcement_id`);
        const read = async (name) => { const r = {}; await K.as(null); for (const lc of two) { const h = await K.pub(D.path, '', lc), l = await K.pub(D.path, '/announcement', lc), v = await K.pub(D.path, `/announcement/view/${D.anns['Dated one']}`, lc); await K.snap(`dates-${name}-${lc}-view`); r[lc] = {lang: v.lang, home: h.block && h.block.items.map((i) => i.date), list: l.list.map((i) => i.date), view: v.full && v.full.date, title: v.full && v.full.title, readMore: l.list[0] && l.list[0].readMore, heading: l.h1, crumbs: v.crumbs.map((c) => c.text), header: h.header, skip: h.skip}; } return r; };
        const radios = (f, lc) => f.locator(`input[type="radio"][name="dateFormatShort-${lc}"]`);
        const choices = (f, lc) => radios(f, lc).evaluateAll((l) => l.map((e) => { const x = e.closest('label'), b = x.querySelector('input[type="text"]'); return `${e.checked ? '*' : ''}${x.innerText.replace(/\s+/g, ' ').trim()} (${e.value})${b ? ` [${b.value}]` : ''}`; }));
        const set = async (want) => { await K.as(m, D.path); const f = await K.tab(D.path, 'setup', 'dateTime'); await f.locator('.pkpFormLocales button').filter({hasText: 'French'}).first().click(); await sleep(300); const before = Object.fromEntries(await Promise.all(two.map(async (lc) => [lc, await choices(f, lc)])));
            for (const [lc, v] of Object.entries(want)) { if (v.custom) { const r = radios(f, lc).last(); await r.check(); await sleep(200); await r.locator('xpath=ancestor::label[1]').locator('input[type="text"]').fill(v.custom); } else await f.locator(`input[name="dateFormatShort-${lc}"][value="${v.ready}"]`).check(); await sleep(200); }
            await K.snap(`dates-tab-${Object.values(want).map((v) => v.ready || v.custom).join('_').replace(/\W/g, '')}`); return {before, save: await K.save(f, /\/api\/v1\/contexts\/\d+/)}; };
        o.fresh = await read('fresh'); o.setMixed = await set({en: {ready: 'd.m.Y'}, fr_CA: {custom: 'jS M Y'}}); o.mixed = await read('mixed');
        o.setLetters = await set({en: {custom: 'jS M Y'}, fr_CA: {custom: 'l j F Y'}}); o.letters = await read('letters'); o.setReady = await set({en: {ready: 'Y-m-d'}, fr_CA: {ready: 'd-m-Y'}}).catch((e) => flat(e.message, 200)); o.ready = await read('ready');
        // another language's address of an expired one, and the header item in French
        const x = await K.pub(D.path, `/announcement/view/${D.anns['Past one']}`, 'fr_CA'); o.expiredFrench = `${x.code} ${x.what}`;
    });

    // ================================================= A24: the title in the breadcrumb
    await part('titles', async ({o, page, K}) => {
        const t = tag('u12k4t'), m = `${t}m`, rd = `${t}rd`, mixed = 'Deadline <June> "final" & \'firm\'';
        const C = await mk(t, 't', {enableAnnouncements: true, numAnnouncementsHomepage: 9, users: [{username: m, roles: ['manager']}, {username: rd, roles: ['reader']}], announcements: [{title: 'Plain notice'}, {title: mixed}, {title: 'The curly ’one’ é'}]});
        await K.as(m, C.path); await K.openPage(C.path); const a = await K.add({title: 'Call for papers & reviewers', short: 'Deadline 1 June.'}); o.add = a; o.context = C; const ids = {...C.anns, 'Call for papers & reviewers': a.id};
        for (const [k, who] of [['visitor', null], ['reader', rd], ['manager', m]]) { await K.as(who, C.path); const r = {}; const h = await K.pub(C.path), l = await K.pub(C.path, '/announcement'); r.home = h.block.items.map((i) => i.title); r.list = l.list.map((i) => [i.title, i.readMore.reader]); r.views = {}; for (const [title, id] of Object.entries(ids)) { const v = await K.pub(C.path, `/announcement/view/${id}`); r.views[title] = {crumb: v.crumbs.map((c) => c.text), h1: v.h1, browserTitle: v.title}; if (/papers|Deadline/.test(title)) await K.snap(`titles-${k}-${/papers/.test(title) ? 'amp' : 'mixed'}`); } o[k] = r; }
        o.about = (await K.pub(C.path, '/about')).title;
    });

    // ================================================= Cross-feature interactions: the controls the list names
    await part('pointers', async ({o, page, K}) => {
        const t = tag('u12k4x'), m = `${t}m`; const C = await mk(t, 'x', {enableAnnouncements: true, users: [{username: m, roles: ['manager']}], context: {supportedLocales: ['en', 'fr_CA']}}); o.context = C;
        await K.as(null); await K.go(C.path, '/user/register'); o.register = await page.locator('form#register label, form.cmp_form label').evaluateAll((l) => l.map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter((x) => /notified|announce/i.test(x))); await K.snap('pointers-register');
        await K.as(m, C.path); await K.go(C.path, '/management/settings/website'); const tabs = async (sel) => page.locator(sel).evaluateAll((l) => l.filter((e) => e.offsetParent).map((e) => e.innerText.trim())); await page.locator('#setup-button').first().click(); await idle(page); o.setupTabs = await tabs('#setup [role="tab"]'); await K.snap('pointers-setup-tabs');
        await page.locator('[id="languages-button"]').first().click(); await idle(page); await sleep(500); o.languages = await page.locator('#languages table th').evaluateAll((l) => l.filter((e) => e.offsetParent).map((e) => e.innerText.trim())); await K.snap('pointers-languages');
        const su = await K.tab(C.path, 'appearance', 'appearance-setup'); o.sidebar = await su.locator('.pkpFormField').evaluateAll((l) => l.filter((e) => e.offsetParent && /^Sidebar/.test(e.innerText.trim())).map((e) => e.innerText.replace(/\s+/g, ' ').trim().slice(0, 300))); await K.snap('pointers-sidebar');
        await K.go(C.path, '/management/settings/website'); await page.locator('#plugins-button').first().click(); await idle(page); await sleep(1500); await idle(page); o.feedRow = await page.locator('#pluginGridContainer tr.gridRow').filter({hasText: 'Announcement Feed'}).allInnerTexts().then((l) => l.map((x) => flat(x, 200)));
        await K.go(C.path, '/management/settings/access'); await page.locator('#roles-button').first().click(); await idle(page); await sleep(500); o.accessTabs = await tabs('[role="tab"]'); { const w = page.waitForResponse((r) => /edit-user-group/.test(r.url()), {timeout: T}).catch(() => null); const row = page.locator('#roles tr.gridRow').filter({hasText: 'Author'}).first(); await row.locator('a.show_extras').click(); await sleep(400); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); await w; await K.dlg().locator('form').first().waitFor({timeout: T}); await idle(page); await sleep(500); o.roleForm = await K.dlg().locator('label').allInnerTexts().then((l) => l.map((x) => flat(x, 120)).filter((x) => /Permit|Consider/.test(x))); await K.snap('pointers-role-form'); await K.dlg().getByRole('link', {name: 'Cancel', exact: true}).or(K.dlg().getByRole('button', {name: 'Cancel', exact: true})).first().click().catch(() => {}); await K.closed(4000); }
        await K.go(C.path, '/management/settings/manageEmails'); await sleep(800); await idle(page); const box = page.locator('input[type="search"]').first(); await box.click(); await page.keyboard.type('announcement'); await page.keyboard.press('Enter'); await sleep(1500); await idle(page); o.emails = await page.locator('.listPanel__item').allInnerTexts().then((l) => l.map((x) => flat(x, 200))); await K.snap('pointers-emails');
        await K.go(C.path, '/user/profile'); await page.getByRole('link', {name: 'Notifications', exact: true}).first().click().catch(() => {}); await idle(page); await sleep(700); o.notifications = flat(await page.locator('form#notificationSettingsForm').innerText().catch(() => ''), 4000).match(/Public Announcements.{0,260}/)?.[0] ?? null; await K.snap('pointers-notifications');
        await K.openPage(C.path); await page.locator('.listPanel:visible').first().getByRole('button', {name: 'Add Announcement', exact: true}).click(); await K.titleBox().waitFor({timeout: T}); await sleep(1500); await idle(page); o.pictureButtons = await K.dlg().locator('button[aria-label], button[title]').evaluateAll((l) => l.map((e) => e.getAttribute('aria-label') || e.title).filter((x) => /image/i.test(x))); await K.snap('pointers-panel');
    });

    // ================================================= the site's own block, crumb (A24) and a press beside it (OMP2)
    await part('site', async ({o, at, page, K, S}) => {
        for (const n of ['enableAnnouncements', 'numAnnouncementsHomepage', 'announcementsIntroduction']) sql(at, `delete from site_settings where setting_name='${n}'`); sql(at, 'delete from announcement_settings where announcement_id in (select announcement_id from announcements where assoc_id is null)'); sql(at, 'delete from announcements where assoc_id is null');
        await K.as('admin'); await K.go('index', '/admin/settings'); await page.locator('#announcements-button').click(); await idle(page); const side = async (n) => { await page.locator('#announcements [role="tab"]').filter({hasText: new RegExp(`^\\s*${n}\\s*$`)}).first().click(); await idle(page); await sleep(500); };
        await side('Settings'); const f = page.locator('#announcements form').filter({has: page.locator('input[name="enableAnnouncements"]')}).first(); await f.getByRole('checkbox', {name: 'Enable announcements', exact: true}).check(); await sleep(300); await f.locator('input[name="numAnnouncementsHomepage"]').fill('2'); o.on = await K.save(f, /\/api\/v1\/site/);
        await side('Announcements'); o.adds = []; for (const n of ['Site older', 'Site middle', 'Site "call" & notes']) o.adds.push(await K.add({title: n, short: `Short of ${n}.`}));
        await K.as(null); o.home = await K.pub('index'); await K.snap('site-home'); o.homeOrder = await page.evaluate(() => [...document.querySelector('.page_index_site, .pkp_structure_main > div').children].map((c) => `${c.tagName.toLowerCase()}.${c.className}`)); o.open = await K.pressTo(page.locator('section.cmp_announcements h3 a')); const v = await K.read(); o.view = {title: v.title, h1: v.h1, crumbs: v.crumbs, header: v.header}; await K.snap('site-view'); o.list = (await K.pub('index', '/announcement')).list.map((i) => i.title);
        o.contexts = {}; for (const [k, p] of Object.entries(S)) { const h = await K.pub(p); o.contexts[k] = {code: h.code, block: h.block && h.block.items.map((i) => i.title), skip: h.skip}; await K.snap(`site-context-${k}`); }
    }, {own: async () => { const t = tag('u12k4s'), a = [{title: 'Own notice'}]; return {off: (await mk(t, 'off', {})).path, onEmpty: (await mk(t, 'one', {enableAnnouncements: true, announcements: a})).path, onZero: (await mk(t, 'onz', {enableAnnouncements: true, numAnnouncementsHomepage: 0, announcements: a})).path, onOne: (await mk(t, 'onn', {enableAnnouncements: true, numAnnouncementsHomepage: 1, announcements: a})).path, onOneNoneLive: (await mk(t, 'onx', {enableAnnouncements: true, numAnnouncementsHomepage: 1})).path}; }});

    if (RUN === 's1' && PARTS.includes('public')) note(`${app.name}: the public Announcements page: summaries 'ul.cmp_announcements > li', "Read More" 'a.read_more', "Edit" 'a.cmp_edit_link'; the home page's block 'section.cmp_announcements', its first entry 'h3 a', the others '.more h4 a'`);
});
