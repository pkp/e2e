// U11 on stable-3_5_0, claim check K2: who works the Highlights tab, the home pages the carousel stands on,
// the site's own tab and home page, a site upgraded from OJS 3.4, the programming interface.
// Spec: lines/stable-3_5_0/docs/specs/U11-highlights.md, Purpose, Actors, Rules 1–4 and 12–16a, Settings,
// Cross-feature; register A5, A6, A10, OMP1; the open questions td1, td2, td4 (td3 and td5 are the kept scripts' below).
//
// main's kept scripts run on this version as they stand and hold the rest of the chunk; a re-run needs them too:
//   L='PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U11-stable-3_5_0'
//   env $L PROBE_AGENT=ccR2 PROBE_RUN=s1 … node bin/probe.js <app> shared/playwright/checks/U11/K2/k2.js     (on a fresh database: phase
//     `onejournal`, td3's one-journal end)
//   the same with ccR3 › U11/K3/k3.js, ccR11 › U11/C11/c11.js (td5), ccR1 › U11/K1/k1.js (PHASES=seed,access,roster,site,siteMgr),
//   ccR6 › U11/SW06/sw06.js (PHASES=seed,roles,site)
//   Rules 16, 16a, OMP1: shared/playwright/checks/U11/I1218/i1218.js, whose header has the commands (its IMAGES=1 is the end with pictures)
// This script:
//   env $L PROBE_AGENT=ccK2 PROBE_RUN=s1 bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U11-stable-3_5_0/K2/k2.js        (then PROBE_RUN=s2)
// PART: a comma list; the default is all.
//   home   td2, Rules 2, 4: a context with published work and every home page block switched on, beside one with
//          published work and none switched on; one highlight, then two; a slide's button followed to an address outside
//          (example.org, answered in the browser); every page linked from the home page read for a carousel
//   roles  Actors rows 1, 4: Journal Manager, Editor, Production Editor and the Site Administrator each add, edit, reorder and
//          delete; a manager-level role without "Permit changes to Settings", and on OJS the Subscription Manager, at the same address
//   site   td1, A5: the site's tab: "Save", what stays, how long the notice shows, a reload, "Order", "Save Order", "OK", the site's home page
//   own    td4, Rules 2, 12, 13, 13a on a copy of the install (ownServer): two site highlights put into its database, the
//          site's about text and one announcement on; the site's home page and tab, "Edit", "Order", "Delete", a reload after each; then
//          one public journal beside hidden ones, and none public
//   api    Rule 15: the interface called from outside with a Journal Manager's API key
// Facts: facts-<run>-<app>.json; screens beside it.
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, ownServer} = require('../../../probe');

const PARTS = process.env.PART ? process.env.PART.split(',') : ['home', 'roles', 'site', 'own', 'api'];
const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const bare = (u) => String(u || '').replace(/^https?:\/\/127[^/]+/, '');
const dialog = (page) => page.locator('[role="dialog"]:visible').last();
const list = (page) => page.locator('.highlightsListPanel').first();
const ctxUrl = (app, c, p = '') => app.url(`/index.php/${c}${p}`);

async function snap(page, name, extra = {}) {
    const s = await screen(page);
    record(name, {...s, ...extra});
    await shot(page, name).catch(() => {});
    return s;
}

/** The list panel as data. */
async function panel(page) {
    if (!(await list(page).count())) return null;
    return list(page).evaluate((root) => ({
        header: [...root.querySelectorAll('.pkpHeader__actions button')].map((b) => b.innerText.trim() + (b.disabled ? ' (grayed)' : '')),
        empty: root.querySelector('.listPanel__empty')?.innerText.trim() ?? null,
        rows: [...root.querySelectorAll('.listPanel__item')].map((li) => li.querySelector('.listPanel__itemTitle')?.innerText.trim()),
        buttons: [...new Set([...root.querySelectorAll('.listPanel__item button')].map((b) => b.innerText.trim()))],
    }));
}

/** A home page's blocks from the header down, and its carousel. */
async function home(page) {
    return page.evaluate(() => {
        const main = document.querySelector('.pkp_structure_main');
        const div = main ? [...main.children].find((c) => c.tagName === 'DIV') : null;
        const one = (c) => (c.className || c.tagName.toLowerCase()) + ': ' + (c.querySelector('h1,h2,h3')?.innerText.trim() || c.innerText.replace(/\s+/g, ' ').trim().slice(0, 40));
        const h = document.querySelector('.highlights');
        const shown = (e) => !!e && e.getBoundingClientRect().height > 0;
        return {
            url: location.href.replace(/^https?:\/\/[^/]+/, ''),
            blocks: div ? [...div.children].filter((c) => c.getBoundingClientRect().height > 0).map(one) : null,
            carousels: document.querySelectorAll('.highlights').length,
            slides: h ? [...h.querySelectorAll('li.swiper-slide')].map((li) => ({title: li.querySelector('.swiper-slide-title')?.innerText.trim(), href: li.querySelector('a')?.getAttribute('href'), button: li.querySelector('a')?.innerText.trim()})) : [],
            arrows: h ? ['.swiper-button-prev', '.swiper-button-next'].map((s) => shown(h.querySelector(s))) : null,
            dots: h ? [...h.querySelectorAll('.swiper-pagination-bullet')].filter(shown).length : null,
        };
    });
}
async function visit(page, url, name) {
    const res = await page.goto(url); await idle(page);
    const h = await home(page); h.status = res ? res.status() : null;
    if (name) await snap(page, name, {home: h});
    return h;
}

/** Open the Highlights tab at a settings address; false when the page has none. */
async function openTab(page, url) {
    await page.goto('about:blank'); await page.goto(url); await idle(page);
    const top = page.locator('#setup-button').first();
    if (!(await top.count())) return false;
    if ((await top.getAttribute('aria-selected')) !== 'true') { await top.click(); await idle(page); }
    const tab = page.getByRole('tab', {name: 'Highlights', exact: true});
    if (!(await tab.count())) return false;
    await tab.click(); await idle(page); await list(page).waitFor({timeout: T}); await idle(page);
    return true;
}
const siteUrl = (app) => app.url('/index.php/index/admin/settings');
const webUrl = (app, c) => ctxUrl(app, c, '/management/settings/website');
const tabs = (page) => page.getByRole('tab').evaluateAll((els) => els.filter((e) => e.offsetParent).map((e) => e.innerText.trim()));

async function fillPanel(page, {title, url, label}) {
    const d = dialog(page);
    if (title) {
        const frame = d.locator('.pkpFormField:has([id^="highlight-title-control-en"]) iframe').first();
        const body = frame.contentFrame().locator('body[contenteditable="true"]');
        await body.waitFor({timeout: T}); await body.click();
        await page.keyboard.press('ControlOrMeta+A'); await page.keyboard.press('Delete');
        await body.pressSequentially(title); await sleep(200);
    }
    if (url) await d.locator('input[name="url"]').fill(url);
    if (label) await d.locator('input[name^="urlText"]').first().fill(label);
}
/** The panel's values and texts as they stand. */
const panelForm = (page) => dialog(page).evaluate((d) => ({
    heading: d.querySelector('h1,h2')?.innerText.trim(),
    values: [...d.querySelectorAll('input[name="url"], input[name^="urlText"]')].map((i) => `${i.name}=${i.value}`),
    title: [...d.querySelectorAll('iframe')].map((f) => f.contentDocument?.body?.innerText.trim())[0] ?? null,
    errors: [...d.querySelectorAll('.pkpFieldError, .pkpFormErrors')].map((e) => e.innerText.trim()).filter(Boolean),
    saveGrayed: [...d.querySelectorAll('button')].filter((b) => b.innerText.trim() === 'Save').map((b) => b.disabled),
})).catch(() => null);
async function openPanel(page, button) {
    await button.click();
    await dialog(page).locator('.pkpFormPage__footer').waitFor({timeout: T}); await idle(page); await sleep(400);
}
/** Press a button and give the answer the interface gave, plus what the page then holds. */
async function pressFor(page, button, re = /\/api\/v1\/highlights/) {
    const w = page.waitForResponse((r) => re.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await button.click();
    const r = await w; const body = r ? await r.text().catch(() => '') : '';
    await idle(page); await sleep(600);
    return {status: r ? r.status() : null, sent: r ? `${r.request().headers()['x-http-method-override'] || r.request().method()} ${bare(r.url())}` : null, body: r && r.status() >= 400 ? flat(body, 200) : undefined};
}
const openDialogText = async (page) => ((await dialog(page).count()) ? flat(await dialog(page).innerText(), 300) : null);
const save = (page) => dialog(page).getByRole('button', {name: 'Save', exact: true});
const row = (page, title) => list(page).locator('.listPanel__item').filter({hasText: title}).first();

async function add(page, h) {
    await openPanel(page, list(page).getByRole('button', {name: 'Add Highlight', exact: true}));
    await fillPanel(page, h);
    const r = await pressFor(page, save(page));
    await page.locator('[role="dialog"]:visible').waitFor({state: 'hidden', timeout: 5000}).catch(() => {});
    return {...r, panelOpen: (await page.locator('[role="dialog"]:visible').count()) > 0};
}

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOmp = app.name === 'omp', isOps = app.name === 'ops';
    const facts = {app: app.name, run: process.env.PROBE_RUN || null};
    const put = (k, v) => { facts[k] = v; record(`facts-${k}`, v); console.log(`[k2] ${app.name} ${k}`, JSON.stringify(v)); };
    const part = async (name, fn) => {
        if (!PARTS.includes(name)) return;
        try { await fn(); } catch (e) { put(`${name}-FAILED`, flat(e.stack || e.message, 900)); }
    };

    await part('home', async () => {
        const t = tag('u11k2h'), Z = `${t}z`, Y = `${t}y`, o = {contexts: {Z, Y}};
        const users = (c) => [{username: `${c}mgr`, roles: ['manager'], givenName: 'Kay', familyName: 'Manager'}, {username: `${c}au`, roles: ['author'], givenName: 'Al', familyName: 'Author'}];
        const common = (c) => ({tag: c, users: users(c), categories: [{path: 'cat', title: 'K2 Category'}], ...(isOmp ? {series: [{path: 'ser', title: 'K2 Series'}]} : {})});
        await app.api.createContext({...common(Z), context: {name: `K2 on ${t}`, description: {en: '<p>The K2 summary text.</p>'}},
            enableAnnouncements: true, numAnnouncementsHomepage: 3, announcements: [{title: {en: 'K2 announcement'}, descriptionShort: {en: '<p>Short.</p>'}, description: {en: '<p>Long.</p>'}}],
            homepageImage: {file: 'profile-image-400.png', altText: 'K2 homepage image'},
            themeOptions: {[{ojs: 'showDescriptionInJournalIndex', omp: 'showDescriptionInPressIndex', ops: 'showDescriptionInServerIndex'}[app.name]]: true},
            ...(isOmp ? {displayFeaturedBooks: true, displayNewReleases: true} : {})});
        await app.api.createContext({...common(Y), context: {name: `K2 off ${t}`, description: {en: '<p>The K2 summary text.</p>'}}});
        for (const c of [Z, Y]) {
            const r = await app.api.createSubmission({tag: `${c}s`, context: c, submitter: `${c}au`, title: `K2 work ${c}`, published: true, categories: ['cat'], ...(isOmp ? {featured: [{in: 'catalog'}], newRelease: [{in: 'catalog'}]} : {})});
            o[`sub-${c === Z ? 'Z' : 'Y'}`] = r.submissionId;
        }
        note(`K2 ${app.name}: scratch contexts ${Z} (every home page block on) and ${Y} (none), each with one published work and a category; manager <path>mgr`);
        const {page, close} = await launch(app), {page: out, context: outCtx, close: closeOut} = await launch(app);
        try {
            o.before = {Z: await visit(out, ctxUrl(app, Z), 'home-on-none'), Y: await visit(out, ctxUrl(app, Y), 'home-off-none')};
            await signIn(page, `${Z}mgr`, {contextPath: Z});
            await openTab(page, webUrl(app, Z));
            o.add1 = await add(page, {title: 'K2 call for papers', url: 'https://example.org/cfp?a=1&b=two#top', label: 'Read more'});
            o.one = {Z: await visit(out, ctxUrl(app, Z), 'home-on-one'), Y: await visit(out, ctxUrl(app, Y))};
            o.add2 = await add(page, {title: 'K2 conference', url: 'https://example.org/conf', label: 'Register'});
            o.two = await visit(out, ctxUrl(app, Z), 'home-on-two');
            await signIn(page, `${Y}mgr`, {contextPath: Y});
            await openTab(page, webUrl(app, Y));
            o.addY = await add(page, {title: 'K2 plain', url: 'https://example.org/plain', label: 'Go'});
            o.Yone = await visit(out, ctxUrl(app, Y), 'home-off-one');
            // the button of slide 1, followed to an address outside the install
            await out.route(/^https?:\/\/example\.org\//, (r) => r.fulfill({status: 200, contentType: 'text/html', body: '<title>outside</title><h1>Outside</h1>'}));
            await visit(out, ctxUrl(app, Z));
            await out.locator('.highlights .swiper-slide-button').first().click(); await out.waitForURL(/example\.org/, {timeout: T}).catch(() => {});
            o.followed = out.url();
            // every page the home page links to, one level further for the pages themselves
            await visit(out, ctxUrl(app, Z));
            const origin = app.baseURL, seen = {}, links = () => out.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.href));
            const keep = (u) => u.startsWith(`${origin}/index.php/${Z}`) && !/signOut|setLocale|\/download|gateway|\/pdf|\$\$\$/i.test(u);
            const queue = [...new Set((await links()).filter(keep).map((u) => u.replace(/#.*/, '')))];
            const extra = {ojs: ['/issue/current', '/issue/archive', '/catalog/category/cat', `/article/view/${o['sub-Z']}`], omp: ['/catalog', '/catalog/category/cat', '/catalog/series/ser', `/catalog/book/${o['sub-Z']}`], ops: ['/preprints', '/preprints/category/cat', `/preprint/view/${o['sub-Z']}`]}[app.name];
            for (const p of [...extra, '/about', '/about/submissions', '/about/editorialMasthead', '/about/privacy', '/about/contact', '/information/readers', '/announcement', '/search', '/login', '/user/register', '/user/lostPassword', '/no-such-page']) queue.push(ctxUrl(app, Z, p));
            for (const u of queue) {
                const key = bare(u).replace(`/index.php/${Z}`, '') || '/';
                if (seen[key] || Object.keys(seen).length > 45) continue;
                const h = await visit(out, u).catch((e) => ({error: flat(e.message, 100)}));
                seen[key] = `${h.status ?? h.error} ${h.carousels}`;
            }
            o.pages = seen;
        } finally { await close(); await closeOut(); put('home', o); }
    });

    let R = null;
    const rolesContext = async () => {
        if (R) return R;
        const t = tag('u11k2r');
        const users = [{username: `${t}mgr`, roles: ['manager']}, {username: `${t}desk`, roles: ['desk']}];
        if (!isOps) users.push({username: `${t}ed`, roles: ['editor']}, {username: `${t}pe`, roles: ['productionEditor']});
        if (isOjs) users.push({username: `${t}sub`, roles: ['subscriptionManager']});
        await app.api.createContext({tag: t, context: {name: `K2 roles ${t}`}, users, customRoles: [{key: 'desk', level: 'manager', name: 'Desk manager', abbrev: 'DM'}]});
        note(`K2 ${app.name}: scratch context ${t}: ${users.map((u) => u.username.replace(t, '')).join(', ')} (desk = a manager-level role with "Permit changes to Settings" unticked)`);
        return (R = t);
    };

    await part('roles', async () => {
        const t = await rolesContext(), o = {context: t};
        const {page, close} = await launch(app), {page: out, close: closeOut} = await launch(app);
        try {
            for (const who of ['mgr', ...(isOps ? [] : ['ed', 'pe']), 'admin']) {
                const w = (o[who] = {});
                await signIn(page, who === 'admin' ? 'admin' : `${t}${who}`, who === 'admin' ? undefined : {contextPath: t});
                w.tab = await openTab(page, webUrl(app, t));
                await snap(page, `roles-${who}-tab`); w.arrived = await panel(page);
                w.add = await add(page, {title: `By ${who}`, url: `https://example.org/${who}`, label: 'Go'});
                w.add2 = await add(page, {title: `Second ${who}`, url: `https://example.org/${who}2`, label: 'Go'});
                await openPanel(page, row(page, `By ${who}`).getByRole('button', {name: 'Edit', exact: true}));
                await fillPanel(page, {label: 'Go now'});
                w.edit = await pressFor(page, save(page)); w.afterEdit = await panel(page);
                await list(page).getByRole('button', {name: 'Order', exact: true}).click(); await idle(page);
                await page.getByRole('button', {name: `Increase position of Second ${who}`, exact: true}).click(); await idle(page);
                w.order = await pressFor(page, list(page).getByRole('button', {name: 'Save Order', exact: true}));
                w.afterOrder = (await panel(page)).rows; await snap(page, `roles-${who}-ordered`);
                w.home = (await visit(out, ctxUrl(app, t))).slides.map((s) => `${s.title}|${s.button}`);
                for (const title of [`By ${who}`, `Second ${who}`]) {
                    await row(page, title).getByRole('button', {name: 'Delete', exact: true}).click(); await dialog(page).waitFor({timeout: T});
                    (w.deletes ||= []).push({asks: await openDialogText(page), ...(await pressFor(page, dialog(page).getByRole('button', {name: 'Yes', exact: true})))});
                }
                await openTab(page, webUrl(app, t)); w.reloaded = await panel(page);
                w.homeAfter = (await visit(out, ctxUrl(app, t))).carousels;
            }
            for (const who of ['desk', ...(isOjs ? ['sub'] : [])]) {
                await signIn(page, `${t}${who}`, {contextPath: t}); await idle(page);
                const w = (o[who] = {landed: bare(page.url())});
                w.menu = await page.locator('nav').allInnerTexts().then((a) => flat(a.join(' | '), 500));
                await snap(page, `roles-${who}-landing`);
                w.tab = await openTab(page, webUrl(app, t)); w.url = bare(page.url());
                w.text = flat(await page.locator('.pkp_structure_main, main').first().innerText().catch(() => ''), 200);
                await snap(page, `roles-${who}-settings`);
            }
        } finally { await close(); await closeOut(); put('roles', o); }
    });

    await part('site', async () => {
        const o = {};
        const {page, close} = await launch(app), {page: out, close: closeOut} = await launch(app);
        try {
            await signIn(page, 'admin');
            o.tab = await openTab(page, siteUrl(app)); o.tabs = await tabs(page); o.arrived = await panel(page); await snap(page, 'site-tab');
            await openPanel(page, list(page).getByRole('button', {name: 'Add Highlight', exact: true}));
            await fillPanel(page, {title: 'Site call', url: 'https://example.org/site', label: 'Go'});
            const t0 = Date.now(), shown = [];
            const w = page.waitForResponse((r) => /\/api\/v1\/highlights/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null);
            await save(page).click();
            const r = await w; o.save = {status: r && r.status(), body: r && flat(await r.text(), 200)};
            while (Date.now() - t0 < 9000) { const n = await page.locator('.pkpNotification').allInnerTexts(); shown.push([Date.now() - t0, n.map((x) => flat(x))]); await sleep(300); }
            const on = shown.filter((x) => x[1].length); o.notice = {text: on[0] && on[0][1], from: on[0] && on[0][0], to: on.length ? on[on.length - 1][0] : null, goneAt9s: !shown[shown.length - 1][1].length};
            o.panelAfter = await panelForm(page); await snap(page, 'site-save-refused');
            o.saveAgain = await pressFor(page, save(page)); o.panelAfterAgain = await panelForm(page);
            await dialog(page).getByRole('button', {name: 'Close', exact: true}).click(); await idle(page); await sleep(800);
            o.closedAsks = await openDialogText(page); o.listAfterClose = await panel(page);
            await openTab(page, siteUrl(app)); o.reloaded = await panel(page);
            await list(page).getByRole('button', {name: 'Order', exact: true}).click(); await idle(page); o.ordering = await panel(page);
            o.saveOrder = await pressFor(page, list(page).getByRole('button', {name: 'Save Order', exact: true})); o.orderDialog = await openDialogText(page); await snap(page, 'site-save-order');
            await dialog(page).getByRole('button', {name: 'OK', exact: true}).click(); await idle(page); await sleep(800); o.afterOk = await panel(page); await snap(page, 'site-save-order-ok');
            o.typedList = await page.evaluate(async (u) => { const x = await fetch(u, {headers: {Accept: 'application/json'}}); return `${x.status} ${(await x.text()).slice(0, 200)}`; }, app.url('/index.php/index/api/v1/highlights'));
            o.home = await visit(out, app.url('/index.php/index'), 'site-home-signed-out');
            o.homeAdmin = await visit(page, app.url('/index.php/index'));
        } finally { await close(); await closeOut(); put('site', o); }
    });

    await part('own', async () => {
        const own = await ownServer(app), A = own.app, o = {};
        const {table} = app.contextTables;
        const q = (s) => sql(A, s);
        try {
            o.contexts = q(`select path || ' ' || enabled from ${table} order by 1`).split('\n').length;
            if (Number(q(`select count(*) from ${table} where enabled = 1`)) < 2) throw new Error('needs two public contexts on the fleet');
            // the state an upgrade from OJS 3.4 leaves, and the neighbours of the carousel
            for (const [i, title] of ['Site one', 'Site two'].entries()) {
                const id = q(`insert into highlights (context_id, sequence, url) values (null, ${i + 1}, 'https://example.org/site${i + 1}') returning highlight_id`).split('\n')[0];
                q(`insert into highlight_settings (highlight_id, locale, setting_name, setting_value) values (${id}, 'en', 'title', '${title}'), (${id}, 'en', 'urlText', 'Go ${i + 1}')`);
            }
            for (const [n, l, v] of [['about', 'en', '<p>About this site, K2.</p>'], ['enableAnnouncements', '', '1'], ['numAnnouncementsHomepage', '', '3'], ['title', 'en', 'K2 site']]) q(`delete from site_settings where setting_name = '${n}' and locale = '${l}'; insert into site_settings (setting_name, locale, setting_value) values ('${n}', '${l}', '${v}')`);
            const ann = q(`insert into announcements (assoc_type, assoc_id, date_posted) values (null, null, now() - interval '1 hour') returning announcement_id`).split('\n')[0];
            q(`insert into announcement_settings (announcement_id, locale, setting_name, setting_value) values (${ann}, 'en', 'title', 'Site announcement K2'), (${ann}, 'en', 'descriptionShort', '<p>Short.</p>')`);
            const dbState = () => q("select h.sequence || ' ' || h.url || ' ' || s.setting_value from highlights h join highlight_settings s on s.highlight_id = h.highlight_id and s.setting_name = 'title' where h.context_id is null order by 1").split('\n');
            const {page, close} = await launch(A), {page: out, close: closeOut} = await launch(A);
            const reload = async () => { await openTab(page, siteUrl(A)); return panel(page); };
            const dismiss = async () => { const d = dialog(page); if (await d.count()) { await d.getByRole('button', {name: /^(OK|Close)$/}).last().click(); await idle(page); await sleep(800); } };
            try {
                o.home = await visit(out, A.url('/index.php/index'), 'own-site-home');
                o.scoped = await visit(out, ctxUrl(A, app.contextPath));
                await signIn(page, 'admin');
                await openTab(page, siteUrl(A)); o.tab = await panel(page); await snap(page, 'own-site-tab');
                await openPanel(page, row(page, 'Site one').getByRole('button', {name: 'Edit', exact: true})); o.editForm = await panelForm(page);
                await fillPanel(page, {url: 'https://example.org/changed'});
                o.edit = await pressFor(page, save(page)); o.editAfter = await panelForm(page); o.editNotices = (await snap(page, 'own-edit-refused')).notices;
                await dismiss(); o.editClosed = await panel(page); o.editReloaded = await reload(); o.editDb = dbState();
                await list(page).getByRole('button', {name: 'Order', exact: true}).click(); await idle(page);
                await page.getByRole('button', {name: 'Increase position of Site two', exact: true}).click(); await idle(page);
                o.order = await pressFor(page, list(page).getByRole('button', {name: 'Save Order', exact: true})); o.orderDialog = await openDialogText(page); await snap(page, 'own-order-refused');
                await dismiss(); o.orderAfterOk = await panel(page); o.orderReloaded = await reload(); o.orderDb = dbState();
                await row(page, 'Site one').getByRole('button', {name: 'Delete', exact: true}).click(); await dialog(page).waitFor({timeout: T}); o.deleteAsks = await openDialogText(page);
                o.del = await pressFor(page, dialog(page).getByRole('button', {name: 'Yes', exact: true})); o.deleteDialog = await openDialogText(page);
                o.dialogsOpen = await page.locator('[role="dialog"]:visible').count(); await snap(page, 'own-delete-refused');
                await dismiss(); o.deleteThen = await openDialogText(page); await dismiss(); o.deleteAfterOk = await panel(page); o.deleteReloaded = await reload(); o.deleteDb = dbState();
                o.homeAfter = await visit(out, A.url('/index.php/index'), 'own-site-home-after');
                // Rules 12 and 13: hidden journals count for the tab; do they for the site's address?
                q(`update ${table} set enabled = 0 where path <> '${app.contextPath}'`);
                o.hidden = {signedOut: await visit(out, A.url('/index.php/index'), 'own-one-public'), admin: await visit(page, A.url('/index.php/index'))};
                o.hidden.tab = await openTab(page, siteUrl(A)); o.hidden.tabs = await tabs(page); await snap(page, 'own-one-public-tab');
                q(`update ${table} set enabled = 0`);
                o.nonePublic = {signedOut: await visit(out, A.url('/index.php/index'), 'own-none-public')};
            } finally { await close(); await closeOut(); }
        } finally { await own.close(); put('own', o); }
    });

    await part('api', async () => {
        const t = await rolesContext(), o = {context: t};
        const {page, close} = await launch(app);
        try {
            const {ProfilePage} = require(path.resolve(__dirname, '../../../pages/ProfilePage.js'));
            await signIn(page, `${t}mgr`, {contextPath: t});
            await openTab(page, webUrl(app, t)); o.panelAdd = await add(page, {title: 'For the interface', url: 'https://example.org/api', label: 'Go'});
            const p = new ProfilePage(page, t); await p.goto('apiKey'); await idle(page);
            o.boxBefore = (await p.apiKeyBox().inputValue()).slice(0, 4); // "None" while there is no key
            if (await p.createApiKeyButton().count()) await p.createApiKey();
            const key = await p.apiKeyBox().inputValue(); o.keyLength = key.length;
            const {request} = require('@playwright/test');
            const rc = await request.newContext({storageState: {cookies: [], origins: []}});
            const call = async (method, u, data, auth = true) => { const r = await rc.fetch(u, {method, headers: {Accept: 'application/json', ...(auth ? {Authorization: `Bearer ${key}`} : {})}, ...(data ? {data} : {}), failOnStatusCode: false}); let b = null; try { b = await r.json(); } catch { /* not JSON */ } return {status: r.status(), b}; };
            const api = ctxUrl(app, t, '/api/v1/highlights');
            const l = await call('GET', api); const item = l.b?.items?.slice(-1)[0];
            o.list = {status: l.status, items: l.b?.items?.length, title: item?.title, _href: bare(item?._href)};
            const one = await call('GET', `${api}/${item.id}`); o.ownAddress = {status: one.status, title: one.b?.title};
            const h = await call('GET', item._href); o.listedAddress = {status: h.status, b: h.b};
            const a = await call('POST', api, {title: {en: 'From outside'}, url: 'https://example.org/outside', urlText: {en: 'Go'}}); o.add = {status: a.status, id: a.b?.id, b: a.status === 200 ? undefined : a.b};
            const e = await call('PUT', `${api}/${item.id}`, {title: {en: 'Changed outside'}, url: 'https://example.org/api2', urlText: {en: 'Go'}}); o.edit = {status: e.status, title: e.b?.title};
            const s = await call('PUT', `${api}/order`, {sequence: [{id: a.b?.id, sequence: 0}, {id: item.id, sequence: 1}]}); o.order = {status: s.status, b: s.status === 200 ? undefined : s.b};
            await openTab(page, webUrl(app, t)); o.screen = await panel(page); await snap(page, 'api-list-after');
            const d = await call('DELETE', `${api}/${a.b?.id}`); o.del = {status: d.status};
            const n = await call('GET', api, null, false); o.signedOut = {status: n.status, b: n.b};
            await rc.dispose();
            await openTab(page, webUrl(app, t)); o.screenAfter = await panel(page);
            await p.goto('apiKey'); await idle(page); await p.deleteApiKey().catch((err) => { o.keyDelete = flat(err.message, 120); });
        } finally { await close(); put('api', o); }
    });
});
