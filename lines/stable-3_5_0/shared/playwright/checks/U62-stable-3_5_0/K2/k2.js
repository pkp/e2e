// U62 on stable-3_5_0, claim check, chunk K2: switching a plugin on and off, the boxes that cannot be pressed, each list for itself,
// the theme in use, a row's links (Rules 8 to 14; register A6, A8, A9; notes q4, q5, q17). Records only; the reader judges.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U62-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=rows \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U62-stable-3_5_0/K2/k2.js
//   (omp, ops alike; one PART per call, side by side through bin/par.sh; then all again under PROBE_RUN=s2)
//   PART=rows     a journal's list: every greyed box pressed as each manager level and the Site Administrator, every other box ticked and
//                 unticked as the Journal Manager and read again after a reload, the ways out of "Disable", the arrow, and every
//                 link of a plugin's own pressed, with the plugins as they arrive and with every tick turned round
//        site     the site's list: the same, the site's pages and two journals' lists read beside it; "Manage Custom Blocks"
//        noadmin  a Site Administrator with no manager-level role in the journal: the refused tick and untick, each way out of the
//                 "Disable" window that stays, the rows' links, the site's own list
//        theme    "Default Theme" unticked in a seeded journal and one made on "Create Journal", with and without a journal style
//                 sheet, and on the site's list; five scratch themes (lib.js KINDS) unticked while in use, each way out on its own, and
//                 deleted
// Every part seeds its own journals on the fleet (tag u62cb) and drives an installation of its own on a hard-linked copy of the
// application's folder (lib.js `lab()`); it takes the app lock itself for the seeding and the copy: run it without bin/app-lock.sh.
// Other files: lib.js beside this, ../K1/lib.js, ../../U59-stable-3_5_0/K1/lib.js ("Create Journal"). No file of another run is read.
// Output: facts-<part>-<run>-<app>.json (a step that stopped holds "FAILED"), snapshots <part>-*.
const fs = require('fs');
const H = require('./lib.js');
const C = require('../../U59-stable-3_5_0/K1/lib.js');
const {K, lab, theme, look, say, dialog, readDialog, flip, controls, openArrow, pressLink} = H;
const {kit, T, sleep, flat, strip, grid, row, boxOf, openPlugins, readGrid, rowsOf, brief, find, bench, settleGrid} = K;
const {forEachApp, idle, tag, sql, outFile, note, loc} = kit;

const WF = 'webfeedplugin', GA = 'googleanalyticsplugin', CBM = 'customblockmanagerplugin', DT = 'defaultthemeplugin', CSL = 'citationstylelanguageplugin';
const U = (username, ...roles) => ({username, roles, givenName: 'Kit', familyName: username.slice(-5)});
const mk = (api, p, users, extra = {}) => api.createContext({tag: p, context: {name: `K2 ${p}`, acronym: 'KTWO'}, users, ...extra}).then((r) => ({path: r.path || p, id: r.contextId, name: `K2 ${p}`}));
const item = (api, c, author, title) => api.createSubmission({tag: `${c.path}s`, context: c.path, submitter: author, title, published: true}).then((r) => r.submissionId || r.id);
const ITEM = {ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'};
const own = (r) => r.links.filter((x) => x !== 'Delete' && x !== 'Upgrade');
const wizardOf = (c) => ['wizard', c.id], siteOf = () => ['site'], webOf = (c) => ['website', c.path];
const stateOf = (g) => Object.fromEntries(rowsOf(g).map((r) => [r.id, `${r.ticked ? 'x' : '-'}${r.locked ? 'L' : ''}`]));
const differ = (a, b) => Object.keys({...a, ...b}).filter((k) => a[k] !== b[k]).map((k) => `${k} ${a[k]}>${b[k]}`);

/** Press every greyed box of the list on screen, with the mouse and with the space bar; what was asked of the server. */
async function pressLocked(b) {
    const {page, ev} = b, g = await readGrid(page), p0 = ev.posts.length, o = {names: [], changed: []};
    for (const r of rowsOf(g).filter((x) => x.locked)) {
        const box = boxOf(page, r.id); o.names.push(`${r.name}${r.ticked ? '' : ' (unticked!)'}`);
        await box.scrollIntoViewIfNeeded(); const at = await box.boundingBox(); await page.mouse.click(at.x + at.width / 2, at.y + at.height / 2); await box.focus().catch(() => {}); await page.keyboard.press('Space'); await sleep(120);
        if ((await box.isChecked()) !== r.ticked || (await dialog(page).count())) { o.changed.push(r.name); await page.keyboard.press('Escape'); }
    }
    await idle(page).catch(() => {}); o.requests = ev.posts.slice(p0); o.uncheckedLocked = o.names.filter((n) => /unticked!/.test(n)); return o;
}

const PARTS = {
    // ─────────────────────────────────────────────────────────────────────────────────────────
    async rows(fleet) {
        const t = tag('u62cb'), ops = fleet.name === 'ops';
        const L = await lab(fleet, 'rows', async (api) => { const X = await mk(api, `${t}x`, [U(`${t}mg`, 'manager'), U(`${t}au`, 'author'), ...(ops ? [] : [U(`${t}ed`, 'editor'), U(`${t}pe`, 'productionEditor')])]); return {X, sid: await item(api, X, `${t}au`, `Item ${t}`)}; });
        const {app, S: {X, sid}} = L, B = bench('rows', app), {step, snap, open} = B, ctx = {ctx: X.path};
        try {
            const mg = await open(`${t}mg`, ctx), {page} = mg, list = () => openPlugins(mg, ...webOf(X)); let start;
            await step('locked', async () => { // q4: every level, and the administrator on the three lists
                const o = {}; for (const [k, u, ...at] of [['manager', `${t}mg`, ...webOf(X)], ...(ops ? [] : [['editor', `${t}ed`, ...webOf(X)], ['productionEditor', `${t}pe`, ...webOf(X)]]), ['admin-journal', 'admin', ...webOf(X)], ['admin-wizard', 'admin', ...wizardOf(X)], ['admin-site', 'admin', ...siteOf()]]) {
                    const b = k === 'manager' ? mg : await open(u, ctx); await openPlugins(b, ...at); await snap(b.page, `list-${k}`, {full: true}); const g0 = stateOf(await readGrid(b.page)); o[k] = await pressLocked(b); await openPlugins(b, ...at); o[k].afterReload = differ(g0, stateOf(await readGrid(b.page))); if (b !== mg) await b.done();
                } return o;
            });
            await step('exits', async () => { // the ways out of "Disable", the box and the traffic after each
                const o = {}; await list(); await loc(page, '"Installed Plugins": a row\'s box', boxOf(page, WF));
                const d = () => dialog(page), ways = {Cancel: () => d().getByRole('button', {name: 'Cancel', exact: true}).click(), Escape: () => page.keyboard.press('Escape'), Close: () => d().getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 3000}), beside: () => page.mouse.click(8, 450), reload: () => page.reload()};
                for (const [k, go] of Object.entries(ways)) {
                    if (await dialog(page).count()) { await page.keyboard.press('Escape'); await sleep(600); }
                    const p0 = mg.ev.posts.length, d0 = mg.ev.dialogs.length; await boxOf(page, WF).click({noWaitAfter: true}); await d().getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: T}); await sleep(400);
                    const r = o[k] = {window: await readDialog(page), boxMeanwhile: await boxOf(page, WF).isChecked()}; if (k === 'Cancel') await snap(page, 'disable-window');
                    await go().catch((e) => { r.cannot = flat(e.message, 120); }); await sleep(900); if (k === 'reload') { await idle(page).catch(() => {}); await page.locator('#plugins-button').first().click().catch(() => {}); await settleGrid(page); }
                    r.open = await dialog(page).count() > 0; r.ticked = await boxOf(page, WF).isChecked(); r.sent = mg.ev.posts.slice(p0).filter((x) => /able/.test(x)); r.asked = mg.ev.dialogs.slice(d0); r.notices = await H.noticeTexts(page);
                }
                if (await dialog(page).count()) await page.keyboard.press('Escape'); await list(); o.afterReload = find(await readGrid(page), WF); return o;
            });
            await step('arrow', async () => { // each level: opens and closes, by the mouse and the keyboard; two rows at once; a row with no link
                const o = {}; for (const [k, u] of [['manager', `${t}mg`], ...(ops ? [] : [['editor', `${t}ed`], ['productionEditor', `${t}pe`]]), ['admin', 'admin']]) {
                    const b = u === `${t}mg` ? mg : await open(u, ctx), p = b.page; await openPlugins(b, ...webOf(X)); const seen = async (id) => (await controls(p, id).locator('a:visible').allInnerTexts()).map((x) => flat(x, 40));
                    const r = o[k] = {before: await seen(WF)}, a = (id) => row(p, id).locator('a.show_extras, a.hide_extras').first(); await a(WF).click(); await sleep(500); r.opened = await seen(WF); await snap(p, `arrow-${k}`);
                    const other = 'NativeImportExportPlugin'; await a(other).click(); await sleep(500); r.secondOpened = await seen(other); r.firstStill = await seen(WF); await a(WF).click(); await sleep(500); r.closed = await seen(WF); await a(WF).focus(); await p.keyboard.press('Enter'); await sleep(500); r.byKeyboard = await seen(WF); await p.keyboard.press('Enter'); await sleep(500); r.byKeyboardClosed = await seen(WF);
                    const g = await readGrid(p); r.noArrow = rowsOf(g).filter((x) => !x.arrow).length; r.arrowWithoutLink = rowsOf(g).filter((x) => x.arrow && !x.links.length).map((x) => x.name); r.linkWithoutArrow = rowsOf(g).filter((x) => !x.arrow && x.links.length).map((x) => x.name); r.lastTwo = [...new Set(rowsOf(g).map((x) => x.links.slice(-2).join('/')))]; r.own = Object.fromEntries(rowsOf(g).filter((x) => own(x).length).map((x) => [x.name, `${x.ticked ? 'on' : 'off'}: ${own(x).join(', ')}`]));
                    if (b !== mg) await b.done();
                } return o;
            });
            const pressAll = async (name, only) => { const o = {}; await list(); for (const r of rowsOf(await readGrid(page)).filter((x) => own(x).length && (!only || only(x)))) for (const l of own(r)) o[`${r.name}: ${l}`] = await pressLink(mg, L, r.id, l, snap, `${name}-${r.id}`, list).catch(async (e) => { await list(); return {FAILED: flat(e.message, 200)}; }); return o; };
            await step('linksStart', () => pressAll('link'));
            await step('flip', async () => { // every free box but the theme's, as the Journal Manager
                const o = {}; await list(); const g = await readGrid(page); start = stateOf(g); for (const r of rowsOf(g).filter((x) => !x.locked && x.id !== DT)) { const f = o[r.name] = await flip(mg, r.id, r.name).catch((e) => ({FAILED: flat(e.message, 200)})); if (f.FAILED || f.left) await list(); }
                await snap(page, 'flipped-same-page', {full: true}); await list(); const g1 = await readGrid(page); await snap(page, 'flipped', {full: true}); const s1 = stateOf(g1);
                return {each: o, notTurned: rowsOf(g).filter((x) => !x.locked && x.id !== DT && s1[x.id] === start[x.id]).map((x) => x.name), lists: brief(g1), own: Object.fromEntries(rowsOf(g1).filter((x) => own(x).length).map((x) => [x.name, `${x.ticked ? 'on' : 'off'}: ${own(x).join(', ')}`]))};
            });
            const pages = async (name) => { const v = await open(null), o = {}; for (const [k, u] of [['home', ''], ['item', `/en/${ITEM[app.name]}/${sid}`]]) { const r = await look(v, L, `/index.php/${X.path}${u}`, {title: `Item ${t}`}); o[k] = say(r); await snap(v.page, `${name}-${k}`); } await v.done(); return o; };
            await step('pagesFlipped', () => pages('public-flipped'));
            await step('linksFlipped', () => pressAll('link2', (x) => start[x.id] === '-'));
            await step('adminFlipped', async () => { const b = await open('admin', ctx), o = {}; for (const [k, ...at] of [['journal', ...webOf(X)], ['wizard', ...wizardOf(X)]]) { await openPlugins(b, ...at); const g = await readGrid(b.page); o[k] = {lastTwo: [...new Set(rowsOf(g).map((x) => x.links.slice(-2).join('/')))], own: Object.fromEntries(rowsOf(g).filter((x) => own(x).length).map((x) => [x.name, x.links.join(', ')]))}; } await b.done(); return o; });
            await step('flipBack', async () => { const o = {}; await list(); for (const r of rowsOf(await readGrid(page)).filter((x) => !x.locked && x.id !== DT)) { const f = o[r.name] = await flip(mg, r.id, r.name).catch((e) => ({FAILED: flat(e.message, 200)})); if (f.FAILED || f.left) await list(); } await list(); return {each: o, againstStart: differ(start, stateOf(await readGrid(page)))}; });
            await step('pagesBack', () => pages('public-back'));
        } finally { await B.closeAll(); L.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async site(fleet) {
        const t = tag('u62cb'), L = await lab(fleet, 'site', async (api) => ({X: await mk(api, `${t}x`, [U(`${t}mg`, 'manager')]), Y: await mk(api, `${t}y`, [U(`${t}my`, 'manager')])})), {app, S: {X, Y}} = L, B = bench('site', app), {step, snap, open} = B;
        try {
            const adm = await open('admin'), {page} = adm, v = await open(null), list = () => openPlugins(adm, 'site');
            const public_ = async () => { const o = {}; for (const [k, u] of [['index', '/index.php/index/en'], ['login', '/index.php/index/en/login'], ['register', '/index.php/index/en/user/register'], ['about', '/index.php/index/en/about/aboutThisPublishingSystem'], ['journal', `/index.php/${X.path}/en`]]) { const r = await look(v, L, u); o[k] = `${say(r)} | ${r.head}`; o[`${k}Html`] = (await v.page.content()).replace(/csrfToken[^>]*>|\?v=[\d.]+|nonce="[^"]*"/g, '').replace(/"csrfToken":"[^"]*"/g, ''); } return o; };
            const same = (a, b) => Object.keys(a).filter((k) => a[k] !== b[k]);
            const lists = async () => { const o = {}; for (const c of [X, Y]) { await openPlugins(adm, ...webOf(c)); o[c === X ? 'X' : 'Y'] = stateOf(await readGrid(page)); } return o; };
            let p0, start, j0;
            await step('before', async () => { p0 = await public_(); await snap(v.page, 'public-before'); j0 = await lists(); await list(); const g = await readGrid(page); start = stateOf(g); await snap(page, 'list', {full: true}); return {public: Object.fromEntries(Object.entries(p0).filter(([k]) => !/Html/.test(k))), own: rowsOf(g).filter((x) => own(x).length).map((x) => x.name), links: [...new Set(rowsOf(g).map((x) => x.links.join('/')))], noArrow: rowsOf(g).filter((x) => !x.arrow).map((x) => x.name), cbm: find(g, CBM)}; });
            await step('flip', async () => { // each free box but the theme's; the site's pages after each
                const o = {}, changed = {}; await list(); let was = p0; for (const r of rowsOf(await readGrid(page)).filter((x) => !x.locked && x.id !== DT)) { o[r.name] = await flip(adm, r.id, r.name).catch(async (e) => { const f = {FAILED: flat(e.message, 200)}; await list(); return f; }); const now = await public_(), d = same(was, now); if (d.length) changed[r.name] = d.map((k) => (/Html/.test(k) ? k : `${k}: ${now[k]}`)); was = now; }
                await list(); const g = await readGrid(page), s1 = stateOf(g); await snap(page, 'flipped', {full: true}); await snap(v.page, 'public-flipped');
                return {each: o, changed, notTurned: Object.keys(start).filter((id) => !/L/.test(start[id]) && id !== DT && s1[id] === start[id]), own: Object.fromEntries(rowsOf(g).filter((x) => own(x).length).map((x) => [x.name, x.links.join(', ')])), links: [...new Set(rowsOf(g).map((x) => x.links.join('/')))], journals: Object.entries(await lists()).map(([k, s]) => `${k}: ${differ(j0[k], s).join('; ') || 'unchanged'}`)};
            });
            await step('siteTabs', async () => { const o = {}; await adm.go('/index.php/index/en/admin/settings'); o.tabs = await K.tabs(page); await page.locator('#appearance-button').first().click(); await idle(page); await page.locator('#appearance-setup-button, #setup-button').filter({visible: true}).last().click({timeout: 4000}).catch(() => {}); await idle(page); await sleep(500); o.appearance = flat(await page.locator('[role="tabpanel"]:visible').last().innerText(), 500); await snap(page, 'appearance-flipped'); return o; });
            await step('sidebar', async () => { // the blocks ticked on the site's list, put into the site's own "Sidebar"
                await adm.go('/index.php/index/en/admin/settings'); await page.locator('#appearance-button').first().click(); await idle(page); await page.locator('#appearance-setup-button, #setup-button').filter({visible: true}).last().click(); await idle(page); await sleep(700); const boxes = page.locator('input[name="sidebar"]'), o = {offered: await boxes.evaluateAll((l) => l.map((x) => x.value))};
                for (let i = 0; i < await boxes.count(); i++) await boxes.nth(i).setChecked(true, {force: true}); const a = page.waitForResponse((r) => /\/api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await page.getByRole('button', {name: 'Save', exact: true}).filter({visible: true}).last().click(); const r = await a; o.save = r && r.status(); await snap(page, 'sidebar-saved');
                const blocks = () => v.page.locator('.pkp_block').evaluateAll((l) => l.map((x) => `${x.className.replace(/pkp_block/, '').trim()}: ${x.innerText.replace(/\s+/g, ' ').trim().slice(0, 80)}`)); await v.go('/index.php/index/en'); o.site = await blocks(); await snap(v.page, 'public-sidebar'); const hrefs = await v.page.locator('.pkp_block a').evaluateAll((l) => l.map((x) => x.href)); o.links = []; for (const h of hrefs.filter((x) => x.startsWith(app.baseURL)).slice(0, 8)) { const r = await v.page.request.get(h); o.links.push(`${r.status()} ${strip(h)} ${r.headers()['content-type']} ${flat(await r.text(), 90)}`); } await v.go(`/index.php/${X.path}/en`); o.journal = await blocks(); return o;
            });
            await step('customBlocks', async () => { await list(); const o = {row: find(await readGrid(page), CBM)}; if (/Manage/.test(o.row)) o.press = await pressLink(adm, L, CBM, 'Manage Custom Blocks', snap, 'manage-blocks', list); return o; });
            await step('agencies', async () => { // the DOI agencies' plugins, unticked alone on the site's list; the same in a journal as the control
                const o = {}; for (const [where, b, at] of [['site', adm, ['site']], ['journal', adm, webOf(X)]]) for (const [id, name] of [['crossrefplugin', 'Crossref Manager Plugin'], ['dataciteplugin', 'DataCite Manager Plugin']]) {
                    await openPlugins(b, ...at); if (!(await boxOf(page, id).count())) continue; const r = o[`${where} ${name}`] = {start: find(await readGrid(page), id)}; if (!(await boxOf(page, id).isChecked())) r.tick = (await flip(b, id, name)).notice; const from = L.mark(); r.untick = await flip(b, id, name); r.log = L.since(from); await snap(page, `agency-${where}-${id}`);
                    if (r.untick.left) { await page.mouse.click(8, 450); await sleep(900); r.openAfterBeside = await dialog(page).count() > 0; r.boxThen = await boxOf(page, id).isChecked(); } await openPlugins(b, ...at); r.reloaded = find(await readGrid(page), id);
                } return o;
            });
            await step('journalTick', async () => { const mg = await open(`${t}mg`, {ctx: X.path}); await openPlugins(mg, ...webOf(X)); const g0 = await readGrid(mg.page), s0 = await (async () => { await list(); return stateOf(await readGrid(page)); })(); const o = {tick: await flip(mg, GA, 'Google Analytics Plugin'), untick: await flip(mg, WF, 'Web Feed Plugin')}; await openPlugins(mg, ...webOf(X)); o.X = differ(stateOf(g0), stateOf(await readGrid(mg.page))); await list(); o.site = differ(s0, stateOf(await readGrid(page))); const j = await lists(); o.Y = differ(j0.Y, j.Y); await mg.done(); return o; });
            await step('flipBack', async () => { await list(); const o = {}; for (const r of rowsOf(await readGrid(page)).filter((x) => !x.locked && x.id !== DT && (x.ticked ? 'x' : '-') !== start[x.id])) { const f = await flip(adm, r.id, r.name).catch((e) => ({FAILED: flat(e.message, 200)})); if (!f.notice || f.bad || f.alerts || f.FAILED) { o[r.name] = f; if (f.FAILED || f.left) await list(); } } await list(); const p1 = await public_(); return {odd: o, againstStart: differ(start, stateOf(await readGrid(page))), pages: same(p0, p1)}; });
        } finally { await B.closeAll(); L.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async noadmin(fleet) {
        const t = tag('u62cb'), L = await lab(fleet, 'noadmin', async (api) => ({X: await mk(api, t, [U(`${t}mg`, 'manager')])})), {app, S: {X}} = L, B = bench('noadmin', app), {step, snap, open} = B;
        try {
            await step('state', () => { // the administrator's enrolment here taken from the copy's database, as "Remove Role" ends it
                sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${X.id})`);
                return sql(app, `select count(*) from user_user_groups u join user_groups g on g.user_group_id = u.user_group_id where u.user_id = (select user_id from users where username = 'admin') and g.context_id = ${X.id}`); });
            const adm = await open('admin'), {page, ev} = adm;
            for (const at of [['website', X.path], ['wizard', X.id]]) await step(at[0], async () => {
                const o = await openPlugins(adm, ...at); await snap(page, at[0], {full: true}); if (!o.pluginsTab) return o;
                const g0 = await readGrid(page); o.links = [...new Set(rowsOf(g0).map((x) => x.links.join('/')))]; o.header = g0.headerLinks; o.locked = rowsOf(g0).filter((x) => x.locked).length; const d = () => dialog(page);
                const d0 = ev.dialogs.length; await boxOf(page, GA).click({noWaitAfter: true}); await sleep(1500); await idle(page).catch(() => {}); const s = await snap(page, `${at[0]}-ticked`); o.tick = {alerts: ev.dialogs.slice(d0), box: await boxOf(page, GA).isChecked(), notices: s.notices, window: await readDialog(page)};
                const ways = {OK: () => d().getByRole('button', {name: 'OK', exact: true}).click({timeout: 2500}), Cancel: () => d().getByRole('button', {name: 'Cancel', exact: true}).click({timeout: 2500}), Close: () => d().getByRole('button', {name: 'Close', exact: true}).first().click({timeout: 2500}), beside: () => page.mouse.click(8, 450), Escape: () => page.keyboard.press('Escape')}; o.untick = {};
                for (const [k, go] of Object.entries(ways)) {
                    await openPlugins(adm, ...at); const d1 = ev.dialogs.length; await boxOf(page, WF).click({noWaitAfter: true}); await d().getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: T}); await sleep(300); await d().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); await idle(page).catch(() => {});
                    const r = o.untick[k] = {alerts: ev.dialogs.slice(d1), box: await boxOf(page, WF).isChecked(), window: await readDialog(page)}; if (k === 'OK') { await snap(page, `${at[0]}-unticked`); await sleep(8000); r.after10s = await readDialog(page); }
                    await go().catch((e) => { r.cannot = flat(e.message, 90); }); await sleep(900); r.openAfter = await d().count() > 0; r.boxAfter = await boxOf(page, WF).isChecked(); if (!r.openAfter) { const d2 = ev.dialogs.length; await boxOf(page, GA).click({noWaitAfter: true}); await sleep(1200); r.pageStillWorks = ev.dialogs.length > d2; }
                }
                await openPlugins(adm, ...at); o.reloaded = differ(stateOf(g0), stateOf(await readGrid(page))); return o;
            });
            await step('site', async () => { await openPlugins(adm, 'site'); const o = {tick: await flip(adm, GA, 'Google Analytics Plugin')}; o.untick = await flip(adm, GA, 'Google Analytics Plugin'); return o; });
            await step('manager', async () => { const mg = await open(`${t}mg`, {ctx: X.path}); await openPlugins(mg, ...webOf(X)); const o = {tick: await flip(mg, GA, 'Google Analytics Plugin'), untick: await flip(mg, WF, 'Web Feed Plugin')}; await mg.done(); return o; });
        } finally { await B.closeAll(); L.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async theme(fleet) {
        const t = tag('u62cb'), run = (process.env.PROBE_RUN || 's0').toLowerCase(), kinds = Object.keys(H.KINDS), TITLE = `Item ${t}`;
        const L = await lab(fleet, 'theme', async (api) => { const S = {}; for (const k of ['def', ...kinds]) { const p = `${t}${k}`; S[k] = await mk(api, p, [U(`${p}m`, 'manager'), U(`${p}a`, 'author')]); S[k].mgr = `${p}m`; S[k].sid = await item(api, S[k], `${p}a`, TITLE); } return S; });
        const {app, S} = L, B = bench('theme', app), {step, snap, open} = B, dir = outFile('themes.d'); fs.rmSync(dir, {recursive: true, force: true}); fs.mkdirSync(dir, {recursive: true});
        const themes = Object.fromEntries(kinds.map((k) => [k, theme(dir, app.name, L.root, k, `k2${run}${k}`.replace(/[^a-z0-9]/g, ''))]));
        try {
            const adm = await open('admin'), v = await open(null);
            const stored = (c) => sql(app, `select setting_value from ${app.contextTables.settings} where ${app.contextTables.id} = ${c.id} and setting_name = 'themePluginPath'`);
            const PAGES = (c) => ({home: '', about: '/en/about', ...(app.name === 'ojs' ? {issue: '/en/issue/current', archive: '/en/issue/archive'} : app.name === 'omp' ? {catalog: '/en/catalog'} : {preprints: '/en/preprints'}), item: `/en/${ITEM[app.name]}/${c.sid}`, login: '/en/login', search: '/en/search'});
            /** The journal's public pages, one line each. */
            const read = async (b, c, name, only) => { const o = {}; for (const [k, u] of Object.entries(PAGES(c))) { if (only ? !only.includes(k) : false) continue; const r = await look(b, L, `/index.php/${c.path}${u}`, {title: TITLE}); o[k] = say(r); if (name) await snap(b.page, `${name}-${k}`); } return o; };
            const THREE = ['home', 'about', 'item'];
            /** "Appearance" › "Theme": what the list offers; with `choose` that theme chosen; with `save`, "Save". */
            const tab = async (b, c, {choose, save = !!choose, name, site = false} = {}) => {
                const {page} = b, o = {}; await b.go(site ? '/index.php/index/en/admin/settings' : `/index.php/${c.path}/management/settings/website`); await page.locator('#appearance-button').first().click(); await idle(page).catch(() => {}); await page.locator('#theme-button').filter({visible: true}).first().click().catch(() => {}); await idle(page).catch(() => {}); await sleep(600);
                const panel = page.locator('[role="tabpanel"]#theme').first(), sel = panel.locator('select').first(); const list = () => sel.evaluate((s) => `${s.selectedIndex >= 0 ? s.options[s.selectedIndex].text.trim() : 'nothing chosen'} of [${[...s.options].map((x) => x.text.trim()).join(', ')}]`).catch((e) => flat(e.message, 100));
                o.list = await list(); if (name) await snap(page, `${name}-tab`); if (choose) { await sel.selectOption({label: choose}); await sleep(500); }
                if (save) { const a = page.waitForResponse((r) => /\/theme(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await panel.getByRole('button', {name: 'Save', exact: true}).first().click(); const r = await a; o.save = r ? r.status() : 'no request'; o.says = await panel.locator('[role="status"], .pkpFormPage__status').filter({hasText: /\S/}).first().innerText({timeout: 4000}).then((x) => flat(x, 80)).catch(() => null); const s = await snap(page, `${name || 'tab'}-saved`); o.notices = s.notices; o.dialogs = flat(s.text && s.text.dialog, 200); await sleep(300); }
                return o;
            };
            const box = async (b, c, id, name, where) => { await openPlugins(b, ...(where || webOf(c))); return flip(b, id, name); };
            const cache = async () => { await adm.go('/index.php/index/en/admin'); const d0 = adm.ev.dialogs.length; await adm.page.getByRole('button', {name: 'Delete Template Cache', exact: true}).first().click(); await adm.page.waitForLoadState('load').catch(() => {}); await idle(adm.page).catch(() => {}); await sleep(800); return adm.ev.dialogs.slice(d0); };

            // "Default Theme" ------------------------------------------------------------------------
            const dm = await open(S.def.mgr, {ctx: S.def.path});
            await step('default', async () => {
                const c = S.def, o = {stored: stored(c), tab: await tab(dm, c, {name: 'default-before'}), before: await read(v, c, 'default-before')};
                o.untick = await box(dm, c, DT, 'Default Theme'); await snap(dm.page, 'default-unticked'); await openPlugins(dm, ...webOf(c)); o.reloaded = find(await readGrid(dm.page), DT);
                o.out = await read(v, c, 'default-off'); o.signedIn = await read(dm, c, null); o.tabOff = await tab(dm, c, {save: true, name: 'default-off'}); o.stored = stored(c);
                await dm.go(`/index.php/${c.path}/submissions`); await snap(dm.page, 'default-off-backoffice'); o.backOffice = {h1: flat(await dm.page.locator('h1').first().innerText().catch(() => null), 60), sheets: await dm.page.locator('link[rel="stylesheet"]').count()};
                o.otherJournal = (await read(v, S.plain, null, ['home'])).home; return o;
            });
            await step('defaultSheet', async () => { // the same with a journal style sheet and "Citation Style Language" on
                const c = S.def, {page} = dm, o = {csl: (await box(dm, c, CSL, 'Citation Style Language')).notice}; await dm.go(`/index.php/${c.path}/management/settings/website`); await page.locator('#appearance-button').first().click(); await idle(page); await page.getByRole('tab', {name: 'Advanced', exact: true}).filter({visible: true}).first().click(); await idle(page); await sleep(500);
                const panel = page.locator('[role="tabpanel"]:visible').last(), up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST', {timeout: 15_000}).catch(() => null); await page.locator('input[type="file"][accept=".css"], input[type="file"][accept="text/css"]').last().setInputFiles({name: 'k2.css', mimeType: 'text/css', buffer: Buffer.from('h1, h2, h3 { color: rgb(255, 0, 0); }\n')});
                const u = await up; o.upload = u && u.status(); await sleep(600); const a = page.waitForResponse((r) => /\/contexts\/\d+(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await panel.getByRole('button', {name: 'Save', exact: true}).filter({visible: true}).last().click(); const r = await a; o.save = r && r.status(); await snap(page, 'sheet-saved');
                o.off = await read(v, c, 'default-off-sheet', ['home', 'item']); o.red = await v.page.evaluate(() => getComputedStyle(document.querySelector('h1')).color).catch(() => null); return o;
            });
            await step('defaultBack', async () => { const c = S.def, o = {tick: await box(dm, c, DT, 'Default Theme')}; o.same = await dm.page.locator('#plugins-button').count(); o.pages = await read(v, c, 'default-back'); o.tab = await tab(dm, c, {name: 'default-back'}); return o; });
            await step('created', async () => { // a journal made on "Create Journal"
                const ev = C.watch(adm.page), cf = await C.openCreate(adm.page, app), p = `${t}new`, o = {}; await C.fill(adm.page, cf, {path: p, name: `K2 new ${t}`, acronym: 'KNEW', contactName: 'Kit New', contactEmail: `${p}@mail.test`, country: 'Iceland', langs: ['en'], primary: 'en', enabled: true}); const s = await C.pressSave(adm.page, cf, ev, snap, 'created'); o.save = s.status;
                const c = {path: p, id: sql(app, `select ${app.contextTables.id} from ${app.contextTables.table} where path = '${p}'`), sid: 0}; o.tab = await tab(adm, c, {name: 'created'}); o.before = await read(v, c, null, ['home', 'about']); o.untick = await box(adm, c, DT, 'Default Theme'); o.off = await read(v, c, 'created-off', ['home', 'about']); o.tabOff = await tab(adm, c); o.tick = (await box(adm, c, DT, 'Default Theme')).notice; o.on = await read(v, c, null, ['home']); return o;
            });
            await step('site', async () => { // the site's own list
                const sitePages = async (name) => { const o = {}; for (const [k, u] of [['index', '/index.php/index/en'], ['login', '/index.php/index/en/login'], ['journal', `/index.php/${S.plain.path}/en`]]) { o[k] = say(await look(v, L, u)); await snap(v.page, `${name}-${k}`); } return o; };
                const o = {before: await sitePages('site-before')}; o.untick = await box(adm, null, DT, 'Default Theme', ['site']); o.off = await sitePages('site-off'); o.journalRow = await (async () => { await openPlugins(adm, ...webOf(S.plain)); return find(await readGrid(adm.page), DT); })(); o.tab = await tab(adm, null, {site: true, save: true, name: 'site-off'}); o.tick = (await box(adm, null, DT, 'Default Theme', ['site'])).notice; o.on = await sitePages('site-on'); return o;
            });

            // scratch themes -------------------------------------------------------------------------
            await step('install', async () => {
                const o = {}, {page} = adm; for (const th of Object.values(themes)) {
                    await openPlugins(adm, ...webOf(S.def)); await grid(page).locator('.header .actions a').filter({hasText: 'Upload A New Plugin'}).first().click(); const w = page.locator('[role="dialog"]:visible').filter({has: page.locator('input[name="temporaryFileId"]')}).last(); await w.waitFor({timeout: T}); await w.locator('input[type=file]').first().waitFor({state: 'attached', timeout: T}); await idle(page).catch(() => {});
                    const a = page.waitForResponse((r) => /upload-plugin-file/.test(r.url()), {timeout: 25_000}); await w.locator('input[type=file]').first().setInputFiles(th.file); await a; await sleep(400); const s = page.waitForResponse((r) => /save-upload-plugin/.test(r.url()), {timeout: 40_000}); await w.getByRole('button', {name: 'Save', exact: true}).click(); await s; await sleep(900); o[th.kind] = (await H.noticeTexts(page)).join(' | ');
                } await openPlugins(adm, ...webOf(S.def)); const g = await readGrid(page); for (const th of Object.values(themes)) o[`${th.kind}Row`] = find(g, th.id); return o;
            });
            await sleep(5000);
            const last = {};
            for (const k of kinds) await step(k, async () => {
                const c = S[k], th = themes[k], m = await open(c.mgr, {ctx: c.path}), o = {}; last[k] = m;
                const off = () => box(m, c, th.id, th.name), onAgain = off, choose = (name) => tab(m, c, {choose: name});
                o.tick = (await onAgain()).notice; o.choose = await choose(th.name); o.stored = stored(c); await sleep(2500);
                o.inUse = await read(v, c, `${k}-inuse`, ['home', 'about', 'login']); // the item, search and the rest are not opened under the theme yet
                o.untick = await off(); await openPlugins(m, ...webOf(c)); o.row = find(await readGrid(m.page), th.id);
                o.off = await read(v, c, `${k}-off`); o.offSignedIn = await read(m, c, null, [...THREE, 'login']);
                o.tabOff = await tab(m, c, {save: true, name: `${k}-off`}); o.storedOff = stored(c); await sleep(4000); o.offLater = await read(v, c, null, THREE);
                // way 1: ticked again
                o.tickAgain = (await onAgain()).notice; o.ticked = await read(v, c, `${k}-ticked`); await sleep(4000); o.tickedLater = await read(v, c, null, THREE);
                // unticked once more, every page now opened under the theme before
                o.untickTwo = (await off()).notice; o.offTwo = await read(v, c, `${k}-off2`);
                // way 2: "Default Theme" chosen and saved
                o.chooseDefault = await choose('Default Theme'); o.defaulted = await read(v, c, `${k}-defaulted`); await sleep(4000); o.defaultedLater = await read(v, c, null, THREE);
                // way 3: the theme in use, opened, unticked, "Delete Template Cache"
                o.reTick = (await onAgain()).notice; o.reChoose = (await choose(th.name)).save; await sleep(2500); o.inUseTwo = await read(v, c, null); o.untickThree = (await off()).notice; o.offThree = await read(v, c, null, THREE);
                o.cache = await cache(); o.cleared = await read(v, c, `${k}-cleared`); await sleep(4000); o.clearedLater = await read(v, c, null, THREE); o.storedCleared = stored(c); return o;
            });
            for (const k of kinds) await step(`${k}Deleted`, async () => { // deleted after the untick
                const c = S[k], th = themes[k], m = last[k], o = {}; o.tick = (await box(m, c, th.id, th.name)).notice; await sleep(2500); o.inUse = await read(v, c, null); o.untick = (await box(m, c, th.id, th.name)).notice; o.off = await read(v, c, null, THREE);
                const {page} = adm; await openPlugins(adm, ...webOf(c)); await openArrow(page, th.id); await controls(page, th.id).getByRole('link', {name: 'Delete', exact: true}).click(); await dialog(page).getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: T}); await sleep(300); const a = page.waitForResponse((r) => /delete-plugin/.test(r.url()) && r.request().method() === 'POST', {timeout: 20_000}).catch(() => null); await dialog(page).getByRole('button', {name: 'OK', exact: true}).click(); const r = await a; o.delete = r && r.status(); await sleep(1200); o.notice = await H.noticeTexts(page); o.folder = fs.existsSync(`${L.root}/plugins/themes/${th.product}`);
                o.deleted = await read(v, c, `${k}-deleted`); o.deletedSignedIn = await read(m, c, null, ['home', 'item']); o.tab = await tab(m, c, {save: true, name: `${k}-deleted`}); o.stored = stored(c);
                if (['pages', 'header'].includes(k)) { o.cache = await cache(); o.cleared = await read(v, c, `${k}-deleted-cleared`); o.storedCleared = stored(c); }
                o.chooseDefault = await tab(m, c, {choose: 'Default Theme'}); o.defaulted = await read(v, c, `${k}-deleted-default`); return o;
            });
        } finally { await B.closeAll(); L.close(); }
    },
};

forEachApp(async (app) => {
    const parts = (process.env.PART || Object.keys(PARTS).join(',')).split(',');
    for (const p of parts) { if (!PARTS[p]) throw new Error(`no part ${p}`); await PARTS[p](app); }
});
