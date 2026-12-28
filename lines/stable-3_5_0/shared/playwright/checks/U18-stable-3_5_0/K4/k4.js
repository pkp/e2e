// U18 on stable-3_5_0, claim check chunk K4: who may; the plugin disabled; a closed journal; other gateway addresses; the site's own pages.
// Spec: lines/stable-3_5_0/docs/specs/U18-web-feeds.md: Actors (preamble, rows 1, 4, 6), Rules 1, 13, 14, 14a, 15, 15a, 18, Settings 1, 7, 8,
// Cross-feature (announcements, plugins, roles, hosted journals, archiving), the entry points table; register A2; notes a, b, c, h, td1, td12-td14,
// td16, q9, f-a2.
//
// Run (each app twice, each run its own PROBE_RUN: s1, s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U18-stable-3_5_0 PROBE_AGENT=ccK4 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U18-stable-3_5_0/K4/k4.js
// PART= one or more of (comma separated, default all). Each part seeds its own scratch context (tag u18vk4<run><part>), so any part runs alone:
//   roles     every permission level: the side menu, five Settings addresses, the plugin disabled and enabled by its box, the row while disabled;
//             a manager-level role without "Permit changes to Settings"; the Site Administrator without a role in the context (row deleted by SQL)
//   fresh     a context with no plugin setting: the feeds before and after the first publication, the row, "Sidebar", the feeds signed in and out
//   closed    "Users must be registered…" ticked and unticked on screen, "Enable this journal to appear publicly…" likewise: the feeds signed out
//             (address and login from there), as the context's Reader, as a user of another context; both screens left once unsaved
//   disabled  the plugin disabled and enabled with the box placed: the public pages at once, the "Sidebar" list on the same load and after a
//             reload (q9), the feeds, the window's settings; the administrator's "Delete" (always cancelled) and "Upgrade"
//   gateway   the gateway address and every odd address after it, signed out, as the Reader, as the administrator; two languages; the failing
//             ones in a full Chromium and Firefox
//   lockss    {OJS} "LOCKSS" and "CLOCKSS" ticked one at a time; the Distribution page's tabs on a press and a server
//   announce  the announcement feed beside the article feeds: each plugin on without the other
//   wizard    Administration > Hosted Journals > "Settings wizard": the plugin's row, its box and "Settings", the "Sidebar" list, by an administrator with
//             and without a manager role in the context
//   site      on an ownServer(), so the fleet's site is never touched: the site's "Plugins" and "Sidebar", the box on the site's pages, its links
//             pressed; a journal made on Administration > Hosted Journals; then one journal alone, then none (rows deleted in the copy)
// Facts: k4-facts-<run>-<app>.json, one key per part; screens k4-<part>-<label>. No assertions: the script records, the reader judges.
const {chromium, firefox} = require('@playwright/test');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, serverLog, ownServer} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's1';
const PARTS = (process.env.PART || 'roles,fresh,closed,disabled,gateway,lockss,announce,wizard,site').split(',');
const T = 30_000;
const FEEDS = ['atom', 'rss2', 'rss'];
const LOGOS = {atom: 'Atom logo', rss2: 'RSS2 logo', rss: 'RSS1 logo'};
const FEED = '/gateway/plugin/WebFeedGatewayPlugin';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const DENIED = /The current role does not have access to this operation\./;

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const staff = await launch(app); const guest = await launch(app); const page = staff.page;
    const asked = [];
    const listen = (p) => p.on('dialog', (d) => { asked.push(`${d.type()}: ${flat(d.message(), 160)}`); d.accept().catch(() => {}); });
    listen(page); listen(guest.page);
    let label = '';
    const fact = (k, v) => { record('k4-facts', {[k]: v}, {merge: true}); console.log(`[k4 ${app.name}] ${k} ${JSON.stringify(v).slice(0, 900)}`); };
    async function snap(name, p = page, extra = {}, pic = true) {
        const s = await screen(p).catch((e) => ({error: flat(e.message)}));
        record(`k4-${label}-${name}`, {...s, ...extra}); if (pic) await shot(p, `k4-${label}-${name}`).catch(() => {});
        return s;
    }
    async function part(name, fn, when = true) {
        if (!PARTS.includes(name) || !when) return;
        label = name; const t0 = Date.now(); const a0 = asked.length; const o = {};
        try { await fn(o); } catch (e) { o.FAILED = flat(e.stack, 900); await snap('zz-failed'); }
        o.asked = asked.slice(a0); o.seconds = Math.round((Date.now() - t0) / 1000); fact(name, o);
    }

    // ------------------------------------------------------------------ seeds
    const ROLE = {mg: ['manager', 'Mona', 'Manager'], ed: ['editor', 'Eddy', 'Editor'], pe: ['productionEditor', 'Pat', 'Producer'], se: ['sectionEditor', 'Sonia', 'Section'],
        as: [isOPS ? 'editorialBoardMember' : 'copyeditor', 'Asa', 'Assistant'], rv: ['externalReviewer', 'Rae', 'Reviewer'], sm: ['subscriptionManager', 'Sue', 'Subscription'],
        au: ['author', 'Ada', 'Author'], rd: ['reader', 'Rex', 'Reader']};
    async function world(key, extra = {}, users = ['mg', 'au', 'rd']) {
        const p = tag(`u18vk4${RUN}${key}`); const {context = {}, ...rest} = extra;
        const r = await app.api.createContext({tag: p, context: {name: `K4 ${key} ${p}`, acronym: 'KFO', country: 'CA', ...context},
            users: users.map((k) => ({username: `${p}${k}`, roles: [ROLE[k][0]], givenName: ROLE[k][1], familyName: ROLE[k][2]})), ...rest});
        note(`K4 [${app.name}] ${RUN} ${key}: scratch context ${r.path} (users ${users.join(' ')})`);
        return {path: r.path, id: r.contextId, raw: r, name: `K4 ${key} ${p}`, u: (k) => `${p}${k}`};
    }
    const sub = (C, key, spec = {}) => app.api.createSubmission({tag: `${C.path}${key}`.slice(-32), context: C.path, submitter: C.u('au'), title: `K4 ${key}`, abstract: `Abstract of ${key}.`, submitted: true, published: true, ...spec});
    const ISSUE = {volume: 1, number: 1, year: 2025};
    const PLACED = {plugins: {webfeedplugin: {enabled: true}}, sidebar: ['WebFeedBlockPlugin']};

    // ------------------------------------------------------------------ one install, one staff page, one visitor page
    function kit(A, pg, vis) {
        const {table} = app.contextTables; const settingsTable = app.contextTables.settings; const idc = app.contextTables.id;
        const cu = (C, p = '') => A.url(`/index.php/${C.path}${p}`);
        const site = (p = '') => A.url(`/index.php/index${p}`);
        const as = async (who, C) => { await signIn(pg, who, C ? {contextPath: C.path} : {}); await idle(pg); };
        const stored = (C) => sql(A, `select setting_name||'='||coalesce(setting_value,'')||' '||setting_type from plugin_settings where plugin_name='webfeedplugin' and context_id=${C.id} order by 1`).split('\n');
        const storedSidebar = (C) => sql(A, `select setting_value from ${settingsTable} where setting_name='sidebar' and ${idc}=${C.id}`);

        async function feed(C, type, p = vis, prefix = '') {
            const r = await p.request.get(cu(C, `${prefix}${FEED}/${type}`), {maxRedirects: 0, failOnStatusCode: false}); const body = await r.text();
            const items = [...body.matchAll(/<(entry|item)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/g)].map((m) => flat((m[2].match(/<title[^>]*>([\s\S]*?)<\/title>/) || [])[1], 60));
            return {status: r.status(), to: rel(r.headers().location) || undefined, size: body.length, items, body};
        }
        const brief = (f) => `${f.status}${f.to ? ` > ${f.to}` : ''} [${f.items.join(', ')}]${f.status === 404 ? ` ${flat(f.body, 60)}` : ''}${f.status >= 500 ? ` size ${f.size}` : ''}`;
        async function feeds(C, p = vis) { const o = {}; for (const f of FEEDS) o[f] = brief(await feed(C, f, p)); return o; }

        const bits = (p) => p.evaluate(() => {
            const b = document.querySelector('.block_web_feed'); const r = b && b.getBoundingClientRect();
            return {sidebar: !!document.querySelector('.pkp_structure_sidebar'),
                box: b ? {heading: b.querySelector('.title')?.innerText, shown: r.width > 0 && r.height > 0, links: [...b.querySelectorAll('a')].map((a) => `${a.querySelector('img')?.alt} ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`)} : null,
                otherBoxes: [...document.querySelectorAll('.pkp_structure_sidebar .pkp_block')].map((x) => x.className.replace(/pkp_block /, '')),
                discovery: [...document.head.querySelectorAll('link[rel="alternate"]')].map((l) => `${l.type} ${l.href.replace(/^https?:\/\/[^/]+/, '')}`).filter((x) => /Feed/.test(x))};
        });
        /** A page opened by its address: every answer on the way, where it lands, what it shows. */
        async function look(url, name, {p = vis, click = null, pic = false} = {}) {
            const chain = []; const on = (r) => { if (r.request().isNavigationRequest() && r.frame() === p.mainFrame()) chain.push(`${r.status()} ${rel(r.url())}`); };
            p.on('response', on); let err;
            const dl = p.waitForEvent('download', {timeout: 2500}).catch(() => null);
            if (click) await click.click().catch((e) => { err = flat(e.message, 160); }); else await p.goto(url).catch((e) => { err = flat(e.message, 160); });
            await p.waitForLoadState('load').catch(() => {}); if (click) await sleep(900); await idle(p).catch(() => {}); p.off('response', on);
            const d = /\/rss$/.test(url || '') ? await dl : null;
            const b = await bits(p).catch((e) => ({err: flat(e.message, 120)}));
            const text = flat(await p.locator('body').innerText().catch(() => ''), 160);
            const o = {chain, err, download: d ? d.suggestedFilename() : undefined, url: rel(p.url()), tab: await p.title().catch(() => null), h1: flat((await p.locator('h1').allInnerTexts().catch(() => [])).join(' | '), 100),
                denied: DENIED.test(text) || DENIED.test(await p.locator('body').innerText().catch(() => '')), text, ...b};
            if (name) await snap(name, p, {read: o}, pic);
            return o;
        }
        const short = (o) => `${o.chain.map((c) => c.split(' ')[0]).join('>')} ${o.box ? `box${o.box.shown ? '' : ' hidden'}/${o.box.links.length}` : o.sidebar ? 'sidebar, no box' : 'no sidebar'} links/${(o.discovery || []).filter((x) => /WebFeed/.test(x)).length}`;

        // the plugins list, a journal's or (C = null) the site's
        const row = (name = 'Web Feed Plugin') => pg.locator('#pluginGridContainer tr.gridRow, [id*="adminplugingrid"] tr.gridRow').filter({hasText: name}).first();
        const controls = () => row().locator('xpath=following-sibling::tr[1]');
        const settingsUrl = (C) => (C ? (C.wizard ? site(`/en/admin/wizard/${C.id}`) : cu(C, '/management/settings/website')) : site('/admin/settings'));
        async function plugins(C) { await pg.goto('about:blank'); await pg.goto(settingsUrl(C)); await pluginsTab(); }
        async function pluginsTab() { await pg.locator('#plugins-button').click(); await row().waitFor({timeout: T}); await idle(pg); await sleep(500); }
        async function expand() { const a = row().locator('a.show_extras'); if (await a.count()) { await a.first().click(); await sleep(500); } }
        /** The row as it stands: its box, its arrow, and what the arrow offers once pressed. */
        async function readRow({press = true} = {}) {
            const arrow = await row().locator('a.show_extras, a.hide_extras').count(); if (press) await expand();
            const next = (await controls().getAttribute('class').catch(() => null)) || '';
            return {ticked: await row().getByRole('checkbox').isChecked(), arrow, offers: /row_controls/.test(next) ? (await controls().locator('a:visible').allInnerTexts()).map((x) => flat(x)) : [],
                group: await row().evaluate((r) => { for (let b = r.closest('tbody'); b; b = b.previousElementSibling) { const c = b.querySelector('tr.category, tr[class*="category"]'); if (c) return c.innerText.trim(); } return null; }).catch(() => null)};
        }
        /** The row's box pressed: what is asked, the answer pressed, what is said, how the box stands. */
        async function toggle(want, {answer = 'OK', name = 'Web Feed Plugin', shotAs = null} = {}) {
            await screen(pg); const cb = row(name).getByRole('checkbox'); if ((await cb.isChecked()) === want) return {already: true};
            const w = pg.waitForResponse((r) => /-plugin-grid\/(enable|disable)/.test(r.url()), {timeout: answer === 'OK' ? T : 3000}).catch(() => null);
            await cb.click({noWaitAfter: true}); await sleep(900);
            const d = pg.locator('[role="dialog"]:visible').last(); let ask = null;
            if (await d.count()) { ask = flat(await d.innerText()); if (shotAs) await snap(shotAs); await d.getByRole('button', {name: answer, exact: true}).click(); }
            const r = await w; await sleep(900); await idle(pg);
            const s = await screen(pg); return {ask, pressed: ask ? answer : null, status: r && r.status(), notices: s.notices, ticked: await row(name).locator('input[type=checkbox]').isChecked(), windowStays: (await pg.locator('[role="dialog"]:visible').count()) > 0 || undefined};
        }

        // Appearance > Setup > "Sidebar"
        const sideBoxes = () => pg.locator('#appearance-setup input[name="sidebar"], input[name="sidebar"]');
        const sideBox = () => pg.locator('input[name="sidebar"][value="WebFeedBlockPlugin"]').first();
        const sideList = () => sideBoxes().evaluateAll((els) => [...new Set(els)].map((e) => `${e.checked ? '[x]' : '[ ]'} ${(e.closest('label') || e.parentElement).innerText.replace(/\s+/g, ' ').trim()}`));
        async function setupTab() { await pg.locator('#appearance-button').click(); await idle(pg); await pg.locator('#appearance').getByRole('tab', {name: 'Setup', exact: true}).click(); await idle(pg); await sleep(700); }
        async function setup(C) { await pg.goto('about:blank'); await pg.goto(settingsUrl(C)); await setupTab(); }
        async function saveForm(form, url = /\/api\/v1\/(contexts\/\d+|site)/) {
            const w = pg.waitForResponse((r) => url.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
            await form.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w;
            const said = await form.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 6000}).then(() => 'Saved').catch(() => null);
            await sleep(400); return {status: r && r.status(), said, errors: (await form.locator('.pkpFieldError').allInnerTexts().catch(() => [])).map((x) => flat(x))};
        }
        return {A, cu, site, as, stored, storedSidebar, feed, feeds, brief, look, short, row, controls, plugins, pluginsTab, expand, readRow, toggle, sideList, sideBox, setup, setupTab, saveForm, table, idc};
    }
    const K = kit(app, page, guest.page);
    const {cu, as, feed, feeds, look, short, plugins, readRow, toggle, setup, setupTab, sideList} = K;

    /** Every public page the feeds' box and links can stand on. */
    const pagesOf = (C, s) => ({home: '', about: '/about', search: '/search', login: '/login', register: '/user/register',
        ...(isOJS ? {archive: '/issue/archive', issue: `/issue/view/${s.issue}`, article: `/article/view/${s.item}`} : isOMP ? {catalog: '/catalog', book: `/catalog/book/${s.item}`} : {preprint: `/preprint/view/${s.item}`, archive: '/preprints'})});
    async function allPages(C, s, name) { const o = {}; for (const [k, p] of Object.entries(pagesOf(C, s))) o[k] = short(await look(cu(C, p), name && k === 'home' ? `${name}-home` : null, {pic: true})); return o; }

    /** The browsers people use, on one address each. */
    async function fullBrowsers(urls, name) {
        const out = {};
        for (const [n, start] of Object.entries({chromium: () => chromium.launch({channel: 'chromium'}), firefox: () => firefox.launch()})) {
            const b = await start().catch((e) => { out[n] = flat(e.message, 200); return null; }); if (!b) continue; out[n] = {};
            try {
                const p = await (await b.newContext({viewport: {width: 1280, height: 900}})).newPage();
                for (const [k, u] of Object.entries(urls)) { await p.goto(u).catch(() => {}); await sleep(1800); out[n][k] = {tab: await p.title().catch((e) => flat(e.message, 80)), text: flat(await p.locator('body').innerText({timeout: 5000}).catch((e) => e.message), 260)}; await shot(p, `k4-${label}-${name}-${k}-${n}`).catch(() => {}); }
            } finally { await b.close(); }
        }
        return out;
    }
    /** The Login page the visitor stands on, filled and sent. */
    async function loginHere(p, user) {
        await p.locator('input[name="username"]').first().fill(user); const pw = p.locator('input[name="password"]').first();
        await pw.evaluate((e) => e.removeAttribute('maxlength')); await pw.fill(`${user}${user}`);
        await p.locator('form').filter({has: p.locator('input[name="password"]')}).getByRole('button', {name: 'Login', exact: true}).first().click(); await p.waitForLoadState('load').catch(() => {}); await sleep(1200); await idle(p).catch(() => {});
        return {url: rel(p.url()), tab: await p.title().catch(() => null), text: flat(await p.locator('body').innerText().catch(() => ''), 160)};
    }

    try {
        // ================================================================ roles: Actors preamble, row 4
        await part('roles', async (out) => {
            const levels = isOPS ? ['mg', 'se', 'as', 'au', 'rd'] : ['mg', 'ed', 'pe', 'se', 'as', 'rv', ...(isOJS ? ['sm'] : []), 'au', 'rd'];
            const C = await world('r', isOJS ? {issues: [{...ISSUE, published: true}]} : {}, levels); await sub(C, 'one', isOJS ? {issue: ISSUE} : {});
            const N = isOPS ? null : await world('n', {roles: {editor: {permitSettings: false}}}, ['ed']);
            const X = await world('x', {}, ['mg']);
            sql(app, `delete from user_user_groups where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${X.id})`);
            const menu = async () => {
                const nav = page.getByRole('navigation', {name: 'Site Navigation'}); if (!(await nav.count())) return null;
                return nav.locator('[role="button"][aria-controls]').evaluateAll((els) => els.map((e) => { const r = document.getElementById(e.getAttribute('aria-controls') || ''); const t = e.getAttribute('aria-label') || e.textContent.trim(); return t === 'Settings' && r ? `Settings: ${[...r.querySelectorAll('[role="treeitem"]')].map((li) => li.getAttribute('aria-label') || li.textContent.trim()).join(', ')}` : t; }));
            };
            const cases = [...levels.map((k) => [k, C.u(k), C]), ['admin', 'admin', C], ...(N ? [['ed-nopermit', N.u('ed'), N]] : []), ['admin-norole', 'admin', X], ['mg-of-another', X.u('mg'), C]];
            for (const [k, user, W] of cases) {
                const o = out[k] = {}; await as(user, k === 'mg-of-another' ? X : W);
                if (k !== 'mg-of-another') { await page.goto(cu(W, isOPS && k === 'rd' ? '/user/profile' : '/submissions')); await idle(page); o.menu = await menu(); }
                for (const s of ['website', 'context', 'workflow', 'distribution', 'access']) { const r = await look(cu(W, `/management/settings/${s}`), s === 'website' ? `${k}-website` : null, {p: page}); o[s] = r.denied ? 'denied' : /\/login/.test(r.url) ? 'login' : r.h1 || r.text; }
                if (o.website === 'denied' || o.website === 'login') continue;
                await plugins(W); if (!(await K.row().count())) { o.row = 'no row'; continue; }
                o.rowOn = await readRow(); await snap(`${k}-row-on`); await plugins(W);
                const n0 = asked.length; o.off = await toggle(false, {shotAs: k === 'mg' ? 'mg-asks' : null}); o.alerts = asked.slice(n0); if (o.off.windowStays) await snap(`${k}-disable-stays`); o.feedsOff = (await feeds(W)).atom; await plugins(W); o.rowOff = await readRow(); await snap(`${k}-row-off`);
                await plugins(W); o.on = await toggle(true); o.feedsOn = (await feeds(W)).atom;
                if (k === 'admin-norole') { await setup(W); o.list = await sideList(); await K.sideBox().check(); o.place = await K.saveForm(page.locator('#appearance-setup form').first()); await snap(`${k}-sidebar`); await setup(W); o.placed = await K.sideBox().isChecked(); }
            }
            const g = await look(cu(C, '/management/settings/website'), 'signedout-website'); out.signedOut = {url: g.url, h1: g.h1};
        });

        // ================================================================ fresh: Rule 1, Actors row 1, the address table
        await part('fresh', async (out) => {
            const C = await world('f', isOJS ? {issues: [{...ISSUE, published: true}]} : {}); out.stored = K.stored(C);
            out.nothingPublished = await feeds(C); out.homeAtOnce = short(await look(cu(C), 'home-empty'));
            const s = await sub(C, 'one', isOJS ? {issue: ISSUE} : {}); await sub(C, 'two'); out.published = await feeds(C);
            const ids = {item: s.submissionId, issue: isOJS && C.raw.issues ? C.raw.issues[0].id : null};
            await as(C.u('mg'), C); await plugins(C); out.row = await readRow(); await snap('row');
            await loc(page, 'Website > Plugins: the "Web Feed Plugin" row', K.row()); await loc(page, 'Website > Plugins: the row\'s box', K.row().getByRole('checkbox'));
            await plugins(C); out.rows = await page.locator('#pluginGridContainer tr.gridRow').evaluateAll((els) => els.map((e) => `${e.querySelector('input[type=checkbox]')?.checked ? '[x]' : '[ ]'} ${(e.querySelector('td:nth-child(1)')?.innerText || e.innerText).replace(/\s+/g, ' ').trim().slice(0, 50)}`));
            await setup(C); out.sidebar = await sideList(); await snap('sidebar'); out.pages = await allPages(C, ids, 'public');
            const plain = {}; for (const f of FEEDS) plain[f] = (await feed(C, f)).body;
            for (const who of ['rd', 'mg', 'admin']) { await as(who === 'admin' ? 'admin' : C.u(who), C); out[`sameAs-${who}`] = {}; for (const f of FEEDS) { const x = await feed(C, f, page); out[`sameAs-${who}`][f] = `${x.status} ${x.body === plain[f] ? 'identical' : 'DIFFERENT'}`; } }
            const r = await look(cu(C, `${FEED}/atom`), 'atom-admin', {p: page}); out.atomInBrowser = {chain: r.chain, tab: r.tab};
        });

        // ================================================================ closed: Rule 13, Settings 7 and 8
        await part('closed', async (out) => {
            const C = await world('c', isOJS ? {issues: [{...ISSUE, published: true}]} : {}); await sub(C, 'one', isOJS ? {issue: ISSUE} : {}); const O = await world('o', {}, ['rd']);
            const reads = async (name) => {
                const o = {signedOut: await feeds(C)}; const v = await launch(app);
                try {
                    for (const f of ['atom', 'rss2']) { await v.page.context().clearCookies(); const r = await look(cu(C, `${FEED}/${f}`), f === 'atom' ? `${name}-atom-signedout` : null, {p: v.page, pic: true}); o[`browser-${f}`] = {chain: r.chain, tab: r.tab, h1: r.h1}; if (/\/login/.test(r.url)) o[`login-from-${f}`] = await loginHere(v.page, C.u('rd')); }
                    o.home = short(await look(cu(C), null));
                } finally { await v.close(); }
                for (const [k, u, W] of [['reader', C.u('rd'), C], ['userOfAnother', O.u('rd'), O]]) { await as(u, W); o[k] = await feeds(C, page); }
                return o;
            };
            const accessTab = async () => { await page.goto('about:blank'); await page.goto(cu(C, '/management/settings/access')); await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); await idle(page); await sleep(500); };
            const box = () => page.getByRole('checkbox', {name: /Users must be registered and log in to view the/}).first(); const form = () => page.locator('form').filter({has: page.locator('input[name="restrictSiteAccess"]')}).first();
            const words = (l) => l.evaluate((e) => (e.closest('label') || e.parentElement).innerText.trim());
            out.open = await reads('open');
            await as(C.u('mg'), C); await accessTab(); out.accessFresh = {words: await words(box()), ticked: await box().isChecked()}; await snap('access-fresh');
            await box().check(); const a0 = asked.length; await page.goto(cu(C)); await idle(page); out.accessLeft = {asked: asked.slice(a0)}; await accessTab(); out.accessLeft.ticked = await box().isChecked();
            await box().check(); out.accessSave = await K.saveForm(form()); out.accessNotices = (await snap('access-saved')).notices; await accessTab(); out.accessReloaded = await box().isChecked();
            out.restricted = await reads('restricted');
            await as(C.u('mg'), C); await accessTab(); await box().uncheck(); await K.saveForm(form()); out.unrestricted = await feeds(C);

            const hosted = async () => {
                await page.goto('about:blank'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); const r = page.locator('tr.gridRow').filter({hasText: C.name}).first(); await r.waitFor({timeout: T});
                await r.locator('a.show_extras').click(); await sleep(500); await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); await pub().waitFor({timeout: T}); await idle(page); await sleep(600);
            };
            const pub = () => page.getByRole('checkbox', {name: /to appear publicly on the site/}).first(); const hform = () => page.locator('form').filter({has: page.locator('input[name="enabled"]')}).first();
            await as('admin'); await hosted(); out.hostedFresh = {words: await words(pub()), ticked: await pub().isChecked()}; await snap('hosted-fresh');
            await pub().uncheck(); const a1 = asked.length; await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Close', exact: true}).first().click().catch((e) => { out.hostedCloseError = flat(e.message, 160); }); await sleep(900);
            out.hostedLeft = {asked: asked.slice(a1), dialogs: (await page.locator('[role="dialog"]:visible').allInnerTexts()).map((x) => flat(x, 200))}; await hosted(); out.hostedLeft.ticked = await pub().isChecked();
            await pub().uncheck(); out.hostedSave = await K.saveForm(hform()); out.hostedNotices = (await snap('hosted-saved')).notices; await hosted(); out.hostedReloaded = await pub().isChecked();
            out.notPublic = await reads('notpublic');
            await as('admin'); await hosted(); await pub().check(); await K.saveForm(hform()); out.publicAgain = await feeds(C);
        });

        // ================================================================ disabled: Rules 14, 14a, Settings 1, q9
        await part('disabled', async (out) => {
            const C = await world('d', {plugins: {webfeedplugin: {enabled: true, settings: {displayPage: 'all', recentItems: 7, includeIdentifiers: true, ...(isOJS ? {displayItems: 'recent'} : {})}}}, sidebar: ['WebFeedBlockPlugin', 'languagetoggleblockplugin'], ...(isOJS ? {issues: [{...ISSUE, published: true}]} : {})});
            const s = await sub(C, 'one', isOJS ? {issue: ISSUE} : {}); await sub(C, 'two'); const ids = {item: s.submissionId, issue: isOJS && C.raw.issues ? C.raw.issues[0].id : null};
            out.before = {feeds: await feeds(C), pages: await allPages(C, ids, 'before'), stored: K.stored(C)};
            await as(C.u('mg'), C); await setup(C); out.listBefore = await sideList();
            await K.pluginsTab(); out.cancelled = await toggle(false, {answer: 'Cancel', shotAs: 'asks'}); out.cancelledFeeds = await feeds(C);
            out.off = await toggle(false); out.rowOffSamePage = await readRow({press: false}); await snap('row-off-same-page');
            out.homeAtOnce = short(await look(cu(C), 'off-home', {pic: true})); out.feedsOff = await feeds(C); out.oddOff = K.brief(await feed(C, 'json')); const t = await look(cu(C, `${FEED}/atom`), 'off-atom', {pic: true}); out.atomOff = {chain: t.chain, tab: t.tab, text: t.text};
            await setupTab(); out.listOffSameLoad = await sideList(); await snap('sidebar-off-same-load'); await page.reload(); await idle(page); await setupTab(); out.listOffReloaded = await sideList(); await snap('sidebar-off-reloaded');
            out.pagesOff = await allPages(C, ids, 'off'); out.storedOff = {plugin: K.stored(C), sidebar: K.storedSidebar(C)};
            await plugins(C); out.rowOffReloaded = await readRow(); await snap('row-off-reloaded');
            // the administrator's row while it is disabled, and what its two actions do; "Delete" is never confirmed
            await as('admin', C); await plugins(C); out.adminRowOff = await readRow(); await snap('admin-row-off');
            for (const n of ['Upgrade', 'Delete']) {
                await K.controls().getByRole('link', {name: n, exact: true}).click(); await sleep(1500); await idle(page); const d = page.locator('[role="dialog"]:visible').last(); out[`admin${n}`] = flat(await d.innerText().catch(() => null)); await snap(`admin-${n.toLowerCase()}`);
                const cancel = d.getByRole('button', {name: 'Cancel', exact: true}).or(d.getByRole('link', {name: 'Cancel', exact: true})); if (n === 'Delete' || (await cancel.count())) await cancel.first().click(); else await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(900);
                await plugins(C); await K.expand();
            }
            // enabled again
            await as(C.u('mg'), C); await setup(C); out.listBeforeOn = await sideList(); await K.pluginsTab(); out.on = await toggle(true); out.rowOnSamePage = await readRow({press: true}); await snap('row-on-same-page');
            out.homeOnAtOnce = short(await look(cu(C), 'on-home', {pic: true})); await setupTab(); out.listOnSameLoad = await sideList(); await snap('sidebar-on-same-load'); await page.reload(); await idle(page); await setupTab(); out.listOnReloaded = await sideList(); await snap('sidebar-on-reloaded');
            out.feedsOn = await feeds(C); out.pagesOn = await allPages(C, ids, 'on'); out.storedOn = K.stored(C);
            await plugins(C); await K.expand(); await K.controls().getByRole('link', {name: 'Settings', exact: true}).click(); await page.locator('#webFeedSettingsForm input[name="recentItems"]').waitFor({timeout: T}); await idle(page); await sleep(500);
            out.windowOn = await page.locator('#webFeedSettingsForm').evaluate((f) => ({page: f.querySelector('input[name="displayPage"]:checked')?.value, items: f.querySelector('input[name="displayItems"]:checked')?.value, number: f.querySelector('input[name="recentItems"]').value, identifiers: f.querySelector('input[name="includeIdentifiers"]').checked})); await snap('window-on');
        });

        // ================================================================ gateway: Rule 15, A2
        await part('gateway', async (out) => {
            const C = await world('g', isOJS ? {issues: [{...ISSUE, published: true}]} : {}); await sub(C, 'one', isOJS ? {issue: ISSUE} : {});
            const B = await world('b', {context: {primaryLocale: 'en', supportedLocales: ['en', 'fr_CA']}}); await sub(B, 'one');
            const at = {bare: '/gateway', 'bare-slash': '/gateway/', index: '/gateway/index', 'unknown-page': '/gateway/nosuchpage', lockss: '/gateway/lockss', clockss: '/gateway/clockss', 'no-plugin': '/gateway/plugin', nosuch: '/gateway/plugin/NoSuchPlugin/atom',
                lowercase: '/gateway/plugin/webfeedgatewayplugin/atom', 'generic-name': '/gateway/plugin/WebFeedPlugin/atom', 'block-name': '/gateway/plugin/WebFeedBlockPlugin/atom', announcement: '/gateway/plugin/AnnouncementFeedGatewayPlugin/atom',
                json: `${FEED}/json`, none: FEED, 'none-slash': `${FEED}/`, ATOM: `${FEED}/ATOM`, Rss2: `${FEED}/Rss2`, rss1: `${FEED}/rss1`, 'atom-xml': `${FEED}/atom.xml`, 'query-type': `${FEED}?type=atom`, extra: `${FEED}/atom/extra`, 'atom-slash': `${FEED}/atom/`, atom: `${FEED}/atom`};
            const line = (r) => `${r.chain.map((c) => c.split(' ')[0]).join('>')} ${r.url.replace(`/index.php/${C.path}`, '~').replace(`/index.php/${B.path}`, '~')} tab "${r.tab}" h1 "${r.h1}" ${r.text ? `text "${r.text.slice(0, 40)}"` : 'NO TEXT'}`;
            const log = serverLog(app); const from = log.mark();
            out.visitor = {}; for (const [k, p] of Object.entries(at)) out.visitor[k] = line(await look(cu(C, p), k, {pic: ['json', 'nosuch', 'bare'].includes(k)}));
            out.serverSaid = [...new Set(log.since(from, {only: `/${C.path}/`}).map((l) => flat(String(l).replace(/^\[[^\]]*\]\s*/, ''), 200)))].filter((l) => /feed|Exception/i.test(l)).slice(0, 6);
            for (const [who, u] of [['reader', C.u('rd')], ['admin', 'admin']]) { await as(u, C); out[who] = {}; for (const k of ['bare', 'nosuch', 'json', 'none', 'ATOM', 'atom-xml']) out[who][k] = line(await look(cu(C, at[k]), `${who}-${k}`, {p: page})); }
            out.twoLanguages = {}; for (const k of ['bare', 'nosuch', 'json', 'none', 'atom']) out.twoLanguages[k] = line(await look(cu(B, at[k]), null)); out.twoLanguages.french = line(await look(cu(B, `/fr_CA${FEED}/json`), null));
            out.fullBrowsers = await fullBrowsers({json: cu(C, at.json), none: cu(C, at.none), nosuch: cu(C, at.nosuch)}, 'full');
        });

        // ================================================================ lockss: Rule 15a
        await part('lockss', async (out) => {
            const C = await world('l', isOJS ? {issues: [{...ISSUE, published: true}]} : {}); await sub(C, 'one', isOJS ? {issue: ISSUE} : {}); await as(C.u('mg'), C);
            const open = async () => { await page.goto('about:blank'); await page.goto(cu(C, '/management/settings/distribution')); await idle(page); await sleep(500); };
            await open(); out.tabs = (await page.locator('[role="tab"]').allInnerTexts()).map((x) => flat(x, 60)); await snap('distribution');
            const both = async () => { const o = {}; for (const k of ['lockss', 'clockss']) { const r = await look(cu(C, `/gateway/${k}`), null); o[k] = `${r.chain.map((c) => c.split(' ')[0]).join('>')} ${r.url.replace(C.path, '~')} tab "${r.tab}" h1 "${r.h1}"`; } return o; };
            out.arrival = await both(); if (!isOJS) return;
            const arch = async () => { await open(); await page.getByRole('tab', {name: 'Archiving', exact: true}).first().click(); await idle(page); await sleep(500); const side = page.getByRole('tab', {name: 'LOCKSS and CLOCKSS', exact: true}).first(); if (await side.count()) { await side.click(); await idle(page); await sleep(500); } };
            const box = (n) => page.locator(`input[name="${n}"]`).first(); const form = () => page.locator('form').filter({has: page.locator('input[name="enableLockss"]')}).first();
            const state = async () => ({lockss: await box('enableLockss').isChecked(), clockss: await box('enableClockss').isChecked()});
            await arch(); out.boxes = await state(); await snap('boxes-new'); await loc(page, 'Distribution > Archiving: the LOCKSS box', box('enableLockss'));
            for (const [k, l, c] of [['lockssAlone', true, false], ['clockssAlone', false, true], ['both', true, true], ['neither', false, false]]) { await arch(); await box('enableLockss').setChecked(l); await box('enableClockss').setChecked(c); const save = await K.saveForm(form()); await arch(); out[k] = {save, boxes: await state(), pages: await both()}; if (k === 'both') { await look(cu(C, '/gateway/lockss'), 'page-lockss', {pic: true}); await look(cu(C, '/gateway/clockss'), 'page-clockss', {pic: true}); } }
        });

        // ================================================================ announce: Cross-feature, announcements
        await part('announce', async (out) => {
            const C = await world('a', {enableAnnouncements: true, ...PLACED, ...(isOJS ? {issues: [{...ISSUE, published: true}]} : {})}); await sub(C, 'one', isOJS ? {issue: ISSUE} : {}); await as(C.u('mg'), C); await plugins(C);
            out.rows = (await page.locator('#pluginGridContainer tr.gridRow').allInnerTexts()).map((x) => flat(x, 60)).filter((x) => /feed|announce/i.test(x)); await snap('plugins');
            const ann = async () => { const r = await look(cu(C, '/gateway/plugin/AnnouncementFeedGatewayPlugin/atom'), null); return `${r.chain.map((c) => c.split(' ')[0]).join('>')} tab "${r.tab}" ${r.text.slice(0, 60)}`; };
            const state = async (n) => ({web: (await feeds(C)).atom, announcement: await ann(), home: await look(cu(C), n, {pic: true}).then((r) => ({box: short(r), others: r.otherBoxes, discovery: r.discovery}))});
            out.webOnly = await state('web-only'); if (!isOJS) return;
            out.annOn = await toggle(true, {name: 'Announcement Feed Plugin'}); await setup(C); out.sidebar = await sideList(); await snap('sidebar-both'); const b = page.locator('input[name="sidebar"][value="AnnouncementFeedBlockPlugin"]').first(); await b.check(); out.place = await K.saveForm(page.locator('#appearance-setup form').first());
            out.bothOn = await state('both'); await plugins(C); await toggle(false); out.annOnly = await state('ann-only'); await plugins(C); await toggle(true); await toggle(false, {name: 'Announcement Feed Plugin'}); out.webAgain = await state('web-again');
        });

        // ================================================================ wizard: Actors rows 4 and 5, the administrator's other way in
        await part('wizard', async (out) => {
            for (const k of ['role', 'norole']) {
                const o = out[k] = {}; const C = await world(k === 'role' ? 'w' : 'v', PLACED, ['mg']); const W = {...C, wizard: true};
                if (k === 'norole') sql(app, `delete from user_user_groups where user_id=(select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${C.id})`);
                await signIn(page, 'admin'); await idle(page); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); const r = page.locator('tr.gridRow').filter({hasText: C.name}).first(); await r.waitFor({timeout: T}); await r.locator('a.show_extras').click(); await sleep(500);
                const links = r.locator('xpath=following-sibling::tr[1]'); o.hostedOffers = (await links.locator('a:visible').allInnerTexts()).map((x) => flat(x)); await links.getByRole('link', {name: 'Settings wizard', exact: true}).click(); await page.waitForURL(/wizard/, {timeout: T}).catch(() => {}); await idle(page); await sleep(700);
                o.url = rel(page.url()).replace(/\d+$/, 'N'); o.tabs = (await page.locator('[role="tab"]:visible').allInnerTexts()).map((x) => flat(x, 40));
                await plugins(W); o.rowOn = await readRow(); await snap(`${k}-row`); await plugins(W); const a0 = asked.length; o.off = await toggle(false); o.alerts = asked.slice(a0); o.feedsAfter = (await feeds(C)).atom; o.home = short(await look(cu(C), null)); await plugins(W); o.rowOff = await readRow(); await plugins(W); o.on = await toggle(true); o.feedsOn = (await feeds(C)).atom;
                if (k === 'role') { await plugins(W); await K.expand(); await K.controls().getByRole('link', {name: 'Settings', exact: true}).click(); await page.locator('#webFeedSettingsForm input[name="recentItems"]').waitFor({timeout: T}); await idle(page); await sleep(400); await page.locator('#webFeedSettingsForm input[name="recentItems"]').fill('9'); await screen(page); await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1200); await idle(page); o.windowOK = {notices: (await snap(`${k}-window-ok`)).notices, stored: K.stored(C)}; }
                await page.goto('about:blank'); await page.goto(app.url(`/index.php/index/en/admin/wizard/${C.id}`)); await idle(page); if (await page.locator('#appearance-button').count()) { await page.locator('#appearance-button').click(); await idle(page); await sleep(500); o.appearanceTabs = (await page.locator('[role="tab"]:visible').allInnerTexts()).map((x) => flat(x, 40)); } o.sidebarBoxes = await page.locator('input[name="sidebar"]').count();
            }
        });

        // ================================================================ site: Rule 18, Actors row 6, Settings 8; on a copy of the install
        await part('site', async (out) => {
            const C = await world('s', PLACED); const D = await world('t', {plugins: {webfeedplugin: {enabled: false}}}, ['mg']);
            const own = await ownServer(app); const sb = await launch(own.app); const gb = await launch(own.app); listen(sb.page); listen(gb.page); const S = kit(own.app, sb.page, gb.page); const p = sb.page; const {table} = app.contextTables;
            try {
                const count = () => sql(own.app, `select count(*) from ${table}`);
                const tabs = async (n) => { await p.goto('about:blank'); await p.goto(S.site('/en/admin/settings')); await idle(p); await sleep(500); await snap(n, p); return {contexts: count(), url: rel(p.url()), tabs: (await p.locator('[role="tab"]:visible').allInnerTexts()).map((x) => flat(x, 40))}; };
                // who gets there
                for (const [k, u, W] of [['mg', C.u('mg'), C]]) { await S.as(u, W); const r = await S.look(S.site('/admin/settings'), `${k}-admin-address`, {p}); out[`${k}AtAdmin`] = {url: r.url, denied: r.denied}; }
                const g = await S.look(S.site('/admin/settings'), 'guest-admin-address'); out.guestAtAdmin = {url: g.url, h1: g.h1};
                await S.as('admin'); out.tabsMany = await tabs('tabs-many');
                // off, as it arrives
                await S.plugins(null); out.rowOff = await S.readRow(); await snap('row-off', p); await S.setup(null); out.listOff = await S.sideList(); await snap('sidebar-off', p);
                const press = async (who, pg, n) => { const o = {}; for (const [f, alt] of Object.entries(LOGOS)) { await pg.goto(S.site()); await idle(pg); const l = pg.locator('.block_web_feed').getByRole('link', {name: alt, exact: true}); const r = await S.look(f === 'rss' ? '/rss' : null, f === 'atom' ? `${n}-${who}-pressed` : null, {p: pg, click: l}); o[f] = `${r.chain.map((c) => c).join(' > ')} ${r.download || ''}`; } return o; };
                const sitePages = async (pg) => { const o = {}; for (const [k, a] of Object.entries({home: '', login: '/login', register: '/user/register', about: '/about/aboutThisPublishingSystem', index: '/index'})) { const r = await S.look(S.site(a), null, {p: pg}); o[k] = `${S.short(r)} ${r.url}`; } return o; };
                const odd = async () => { const o = {}; for (const a of ['/gateway', `${FEED}/atom`, `${FEED}/json`, FEED, '/gateway/plugin/NoSuchPlugin/atom']) { const r = await S.look(S.site(a), null); o[a] = `${r.chain.map((c) => c.split(' ')[0]).join('>')} ${r.url} "${r.h1}"`; } return o; };
                out.homeOff = await S.look(S.site(), 'home-off').then(S.short); out.oddOff = await odd();
                // on: the list on the same load and after a reload; the row
                await S.setup(null); await S.pluginsTab(); out.on = await S.toggle(true); out.rowOnSamePage = await S.readRow(); await snap('row-on', p); await S.setupTab(); out.listOnSameLoad = await S.sideList(); await S.setup(null); out.listOnReloaded = await S.sideList(); await snap('sidebar-on', p);
                await S.plugins(null); out.rowOn = await S.readRow();
                for (const n of ['Upgrade', 'Delete']) { const a = S.controls().getByRole('link', {name: n, exact: true}); if (!(await a.count())) { out[`site${n}`] = 'not offered'; continue; } await a.click(); await sleep(1500); await idle(p); const d = p.locator('[role="dialog"]:visible').last(); out[`site${n}`] = flat(await d.innerText().catch(() => null)); await snap(`site-${n.toLowerCase()}`, p); await S.plugins(null); await S.expand(); } // the page left: never confirmed
                // placed: once left unsaved, then saved
                await S.setup(null); await S.sideBox().check(); const a0 = asked.length; await p.goto(S.site()); await idle(p); out.leftUnsaved = {asked: asked.slice(a0)}; await S.setup(null); out.leftUnsaved.ticked = await S.sideBox().isChecked();
                await S.sideBox().check(); out.place = await S.saveForm(p.locator('form').filter({has: p.locator('input[name="sidebar"]')}).last()); await snap('sidebar-placed', p); await S.setup(null); out.listPlaced = await S.sideList();
                await loc(p, 'Site Settings > Appearance > Setup: the "Web Feed Plugin" box', S.sideBox());
                out.pagesGuest = await sitePages(gb.page); out.homeBox = (await S.look(S.site(), 'home-on', {pic: true})).box; out.pagesAdmin = await sitePages(p); out.pressedGuest = await press('guest', gb.page, 'home'); out.pressedAdmin = await press('admin', p, 'home'); out.oddOn = await odd();
                // the journals beside it keep their own
                out.journalOn = await S.feeds(C); out.journalOff = await S.feeds(D); out.journalOffHome = await S.look(S.cu(D), null).then(S.short);
                // off again with the box placed
                await S.setup(null); await S.pluginsTab(); out.off = await S.toggle(false); out.homeOffAgain = await S.look(S.site(), 'home-off-again').then(S.short); await S.setupTab(); out.listOffSameLoad = await S.sideList(); await S.setup(null); out.listOffReloaded = await S.sideList(); out.rowOffAgain = await S.plugins(null).then(() => S.readRow());
                await S.plugins(null); await S.toggle(true); out.homeOnAgain = await S.look(S.site(), null).then(S.short);

                // a journal made on Hosted Journals: the box as the form opens; saved as it stands
                const H = {path: tag(`u18vk4${RUN}h`)}; await p.goto('about:blank'); await p.goto(S.site('/en/admin/contexts')); await idle(p); await sleep(400);
                await p.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click(); await p.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(p); await sleep(600);
                const f = p.locator('form').filter({has: p.locator('[id^="context-urlPath-control"]')}).first(); const en = f.locator('input[name="enabled"]'); out.createForm = {words: await en.evaluate((e) => (e.closest('label') || e.parentElement).innerText.trim()), ticked: await en.isChecked()}; await snap('create-form', p);
                await f.locator('[id^="context-name-control"]').first().fill(`K4 h ${H.path}`); await f.locator('[id^="context-acronym-control"]').first().fill('KHH'); await f.locator('[id^="context-urlPath-control"]').fill(H.path); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${H.path}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
                await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); const w = p.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const cr = await w; await sleep(2500); await idle(p).catch(() => {});
                H.id = sql(own.app, `select ${app.contextTables.id} from ${table} where path='${H.path}'`); out.created = {status: cr && cr.status(), landed: rel(p.url()), stored: S.stored(H), feedsSignedOut: await S.feeds(H), feedsAdmin: await S.feeds(H, p)}; await snap('created', p); await S.plugins(H); out.created.row = await S.readRow(); await S.setup(H); out.created.sidebar = await S.sideList();

                // one journal alone, then none
                sql(own.app, `truncate submissions cascade; delete from ${table} where path <> '${app.contextPath}'`); out.tabsOne = await tabs('tabs-one'); out.homeOne = await S.look(S.site(), 'home-one').then((r) => `${S.short(r)} ${r.url}`);
                sql(own.app, `delete from ${table}`); out.tabsNone = await tabs('tabs-none');
            } finally { await sb.close(); await gb.close(); own.close(); }
        });
    } finally { await staff.close(); await guest.close(); }
});
