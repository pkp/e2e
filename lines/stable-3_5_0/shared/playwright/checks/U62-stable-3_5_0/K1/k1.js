// U62 on stable-3_5_0, claim check, chunk K1: who reaches the three "Plugins" tabs, what the installed list shows, searching it,
// strict mode, the number of journals, "Permit changes to Settings".
// Spec: lines/stable-3_5_0/docs/specs/U62-plugins-management.md: Purpose, Actors, Fields "Installed Plugins", Rules 1-7, Settings 1,
// 3, 4, Cross-feature interactions, register OMP1, OMP2, open questions q1, q2, q3, q14, q15. Records only; the reader judges.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U62-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 PART=<part> \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U62-stable-3_5_0/K1/k1.js      (then PROBE_RUN=s2)
//
// PART (one per run; each seeds its own scratch contexts, tag u62ca, so parts go side by side through bin/par.sh):
//   reach      every permission level on a journal's, the site's and the wizard's "Plugins" tab: tabs, header links, rows, gallery
//   addresses  Rules 1-3: what each tab adds to the address, a reload, a typed address, Back
//   lists      Rules 4-6, Fields: every row, number, weight and link of the lists (seeded journal, one made on "Create Journal",
//              publicknowledge, the site, the wizard), as the Site Administrator and the Journal Manager
//   search     Rule 7 on the three lists; the filter typed and left
//   switch     Actors rows 3, 5, 6, Rules 3, 5, 6: ticks across journals, the site and the wizard; "Settings"; "How to Cite"
//   noadmin    Actors row 3: the Site Administrator with no manager-level role (a lower role, no role, and an Editor {OJS OMP})
//   permit     Settings 4: the box in every manager-level role's window, for one who holds one or two of them; unticked and ticked
//   counts     Rule 2, Settings 3, OMP1: three and more journals, two, one, none
//   config     Settings 1 and the preamble: "View System Information"; strict = On; allow_plugin_install = Off with a gallery
//              address and a list staged in that copy's own cache (Actors rows 9 and 10)
// No bin/app-lock.sh in front: lib.js takes the app's shared lock for the seeding and the copy, and everything is driven on
// the kit's ownServer(); "lists" and "config" keep the lock to their end, since the plugin folder is every install's of the app.
// Helpers: lib.js here; ../../U59-stable-3_5_0/K1/lib.js (the "Create Journal" form); the gallery's list goes into the cache with
// shared/playwright/checks/U62/I07B/gallery-cache.php. No file of another run is read.
// Output: facts-<part>-<run>-<app>.json (a step that stopped holds "FAILED"), snapshots <part>-*.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const L = require('./lib.js');
const H = require('../../U59-stable-3_5_0/K1/lib.js');
const {kit, T, sleep, flat, strip, at, tabs, openPlugins, press, readGrid, rowsOf, brief, find, row, boxOf, pressBox, pressArrow, searchLink, search} = L;
const {forEachApp, idle, loc, note, tag, sql, outFile} = kit;

const GA = 'googleanalyticsplugin', CBM = 'customblockmanagerplugin', CSL = 'citationstylelanguageplugin', WF = 'webfeedplugin', UE = 'usageeventplugin';
const MANAGER = {ojs: 'Journal manager', omp: 'Press manager', ops: 'Preprint Server manager'};
const assistant = (app) => (app.name === 'ops' ? 'editorialBoardMember' : 'copyeditor');
const user = (username, ...roles) => ({username, roles, givenName: 'Kay', familyName: username.slice(-6)});
const mk = (api, p, users, extra = {}) => api.createContext({tag: p, context: {name: `U62 ${p}`, acronym: 'KONE'}, users, ...extra}).then((r) => ({path: r.path || p, id: r.contextId, name: `U62 ${p}`}));
/** Every row's links counted: {"Delete+Upgrade": n, …}. */
const linkKinds = (g) => rowsOf(g).reduce((o, r) => { const k = r.links.join(' / ') || (r.arrow ? 'arrow, no link' : 'no arrow'); (o[k] = o[k] || []).push(r.name); return o; }, {});
const galleryPanel = async (page) => flat(await page.locator('[role="tabpanel"]:visible').last().innerText().catch(() => null), 200);

const PARTS = {
    // ─────────────────────────────────────────────────────────────────────────────────────────
    async reach(fleet) {
        const t = tag('u62ca');
        const levels = {mg: 'manager', se: 'sectionEditor', as: assistant(fleet), au: 'author', rd: 'reader', ...(fleet.name === 'ops' ? {} : {ed: 'editor', pe: 'productionEditor', rv: 'externalReviewer'}), ...(fleet.name === 'ojs' ? {sm: 'subscriptionManager'} : {})};
        const C = await L.copyOf(fleet, (api) => mk(api, t, Object.entries(levels).map(([k, r]) => user(`${t}${k}`, r))), {hold: true}), {app, S: X} = C, B = L.bench('reach', app), {step, snap, open} = B;
        try {
            const visit = async (b, k, where, key) => {
                const {page} = b, o = await openPlugins(b, where, key), name = `${where}-${k}`;
                await snap(page, name);
                if (!o.pluginsTab) return o;
                const g = await readGrid(page);
                Object.assign(o, {title: g.title, headerLinks: g.headerLinks, rows: rowsOf(g).length, usage: find(g, UE), links: linkKinds(g)});
                await press(page, 'Plugin Gallery'); o.galleryTabs = await tabs(page); o.gallery = await galleryPanel(page); await snap(page, `${name}-gallery`);
                return o;
            };
            for (const [k, role] of [['admin', 'Site Administrator'], ...Object.entries(levels), ['out', 'signed out']]) await step(k, async () => {
                const b = await open(k === 'admin' ? 'admin' : k === 'out' ? null : `${t}${k}`, {ctx: X.path}), o = {role};
                o.website = await visit(b, k, 'website', X.path);
                if (k === 'admin') { await loc(b.page, 'Settings › Website: the "Plugins" tab', b.page.locator('#plugins-button')); await loc(b.page, '"Plugins": the "Plugin Gallery" tab', b.page.getByRole('tab', {name: 'Plugin Gallery', exact: true})); }
                o.site = await visit(b, k, 'site'); o.wizard = await visit(b, k, 'wizard', X.id);
                o.trouble = {dialogs: b.ev.dialogs, bad: b.ev.bad};
                await b.done(); return o;
            });
            await step('byPress', async () => { // the two ways in from Administration
                const b = await open('admin'), {page} = b, o = {};
                await b.go('/index.php/index/en/admin'); await snap(page, 'administration'); o.links = (await page.locator('main a:visible').allInnerTexts()).map((x) => flat(x, 60));
                await page.locator('main').getByRole('link', {name: /^Site Settings/}).first().click(); await page.waitForLoadState('load'); await idle(page); o.site = {...(await at(page)), tabs: await tabs(page)};
                await H.landList(page, app); const r = await H.openRow(page, X.id); o.rowLinks = r.links; await r.ctl.getByRole('link', {name: 'Settings wizard', exact: true}).click(); await page.waitForURL(/admin\/wizard/, {timeout: T}); await idle(page); await sleep(500);
                o.wizard = {...(await at(page)), tabs: await tabs(page)}; await page.locator('#plugins-button').first().click(); await L.settleGrid(page); o.wizardPlugins = await tabs(page); await snap(page, 'wizard-by-press'); await b.done(); return o;
            });
            await step('roster', async () => { // the seeded context, the manager of the roster and the Site Administrator
                const o = {}; for (const u of ['manager.maya', 'admin', 'reader.rosa']) { const b = await open(u, {ctx: app.contextPath}); const r = await openPlugins(b, 'website', app.contextPath); await snap(b.page, `pk-${u}`); if (r.pluginsTab) { const g = await readGrid(b.page); r.rows = rowsOf(g).length; r.headerLinks = g.headerLinks; } o[u] = r; await b.done(); }
                o.adminNoManagerIn = sql(app, `select string_agg(c.path, ', ') from ${app.contextTables.table} c where not exists (select 1 from user_user_groups u join user_groups g on g.user_group_id = u.user_group_id join users us on us.user_id = u.user_id where us.username = 'admin' and g.role_id = 16 and u.date_end is null and g.context_id = c.${app.contextTables.id})`); return o;
            });
        } finally { await B.closeAll(); await C.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async addresses(fleet) {
        const t = tag('u62ca'), C = await L.copyOf(fleet, (api) => mk(api, t, [user(`${t}mg`, 'manager')])), {app, S: X} = C, B = L.bench('addresses', app), {step, snap, open} = B;
        try {
            const state = async (page) => ({hash: new URL(page.url()).hash, tabs: await tabs(page), list: await page.locator(L.GRID).count(), gallery: await page.locator('[role="tab"][id*="allery"][aria-selected="true"]:visible').count()});
            const walk = async (b, where, key, names, typed) => {
                const {page} = b, o = {}, url = L.ADDRESS[where](key);
                const again = async (name) => { const p = await state(page); await page.reload(); await idle(page).catch(() => {}); await sleep(700); await snap(page, `${where}-${name}-reloaded`); return {pressed: p, reloaded: await state(page)}; };
                await b.go(url); o.arrival = await state(page);
                await page.locator('#plugins-button').first().click(); await L.settleGrid(page); o.plugins = await again('plugins');
                for (const n of names) { await b.go(url); await page.locator('#plugins-button').first().click(); await L.settleGrid(page); if (n === 'Installed Plugins') await press(page, 'Plugin Gallery'); await press(page, n); o[n] = await again(n.replace(/\W/g, '')); }
                o.typed = {}; for (const h of typed) { await b.go(`${url}#${h}`); await sleep(700); o.typed[`#${h}`] = await state(page); await snap(page, `${where}-typed-${h.replace(/\W/g, '_')}`); }
                // Back, after arriving from another screen
                await b.go('/index.php/index/en/admin/contexts'); if (strip(page.url()).includes('authorizationDenied') || where === 'website') await b.go(`/index.php/${X.path}/management/settings/context`);
                const other = strip(page.url()); await page.goto(app.url(url)); await idle(page); await page.locator('#plugins-button').first().click(); await L.settleGrid(page); await press(page, 'Plugin Gallery');
                o.back = {from: other, start: await state(page)}; for (const n of [1, 2, 3]) { await page.goBack().catch(() => {}); await idle(page).catch(() => {}); await sleep(800); o.back[n] = {url: strip(page.url()), ...(await state(page))}; } await snap(page, `${where}-back`);
                o.dialogs = b.ev.dialogs.splice(0); return o;
            };
            const adm = await open('admin', {ctx: X.path}), mgr = await open(`${t}mg`, {ctx: X.path}), two = ['Plugin Gallery', 'Installed Plugins'];
            const typed = ['plugins', 'plugins/pluginGallery', 'plugins/installedPlugins', 'installedPlugins', 'pluginGallery'];
            await step('website-admin', () => walk(adm, 'website', X.path, two, typed));
            await step('website-manager', () => walk(mgr, 'website', X.path, two, typed));
            await step('site', () => walk(adm, 'site', null, two, typed));
            await step('wizard', () => walk(adm, 'wizard', X.id, two, ['plugins', 'plugins/gallery', 'installed', 'gallery']));
        } finally { await B.closeAll(); await C.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async lists(fleet) {
        const t = tag('u62ca'), C = await L.copyOf(fleet, (api) => mk(api, t, [user(`${t}mg`, 'manager')]), {hold: true}), {app, S: X} = C, B = L.bench('lists', app), {step, snap, open} = B;
        try {
            const adm = await open('admin'), names = {};
            const read = async (b, where, key, name) => {
                const o = await openPlugins(b, where, key); await snap(b.page, name, {full: true}); const g = await readGrid(b.page), all = rowsOf(g); names[name] = all.map((r) => r.id).sort();
                return {url: o.url, innerTabs: o.tabs.slice(-1)[0], title: g.title, cols: g.cols, headerLinks: g.headerLinks, n: all.length, headings: g.cats.map((c) => `${c.heading}${c.empty ? ` {${c.empty}}` : ''}`), wrongNumber: g.cats.filter((c) => c.number !== `(${c.rows.length})`).map((c) => c.heading), weights: [...new Set(g.cats.map((c) => `heading ${c.weight}, number ${c.numWeight}`))], weightOfRow: g.weightOfRow,
                    list: brief(g), links: linkKinds(g), noDescription: all.filter((r) => !r.desc).map((r) => r.name), noBox: all.filter((r) => r.ticked == null).map((r) => r.name), usage: find(g, UE), cbm: find(g, CBM), arrow: await pressArrow(b.page, WF)};
            };
            await step('journalAdmin', () => read(adm, 'website', X.path, 'journal-admin'));
            await step('siteList', () => read(adm, 'site', null, 'site-admin'));
            await step('wizardList', () => read(adm, 'wizard', X.id, 'wizard-admin'));
            await step('pkAdmin', () => read(adm, 'website', app.contextPath, 'pk-admin'));
            const mgr = await open(`${t}mg`, {ctx: X.path});
            await step('journalManager', () => read(mgr, 'website', X.path, 'journal-manager'));
            await step('createdJournal', async () => { // one made on "Create Journal"
                const b = await open('admin'), ev = H.watch(b.page), cf = await H.openCreate(b.page, app), p = `${t}new`;
                await H.fill(b.page, cf, {path: p, name: `U62 new ${t}`, acronym: 'KNEW', contactName: 'Kay New', contactEmail: `${p}@mail.test`, country: 'Iceland', langs: ['en'], primary: 'en', enabled: true});
                const s = await H.pressSave(b.page, cf, ev, snap, 'created'); const r = await read(b, 'website', p, 'created-admin'); await b.done(); return {save: {status: s.status, url: s.url, errors: s.errors}, ...r};
            });
            await step('compare', () => { const d = (a, b) => ({[`in ${a} only`]: names[a].filter((x) => !names[b].includes(x)), [`in ${b} only`]: names[b].filter((x) => !names[a].includes(x))}); return {journalSite: d('journal-admin', 'site-admin'), journalWizard: d('journal-admin', 'wizard-admin'), adminManager: d('journal-admin', 'journal-manager'), seededCreated: d('journal-admin', 'created-admin'), pk: d('journal-admin', 'pk-admin')}; });
            await loc(adm.page, '"Installed Plugins": a category heading\'s number', adm.page.locator('tbody.category_grid_body .category_items_number'));
        } finally { await B.closeAll(); await C.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async search(fleet) {
        const t = tag('u62ca'), C = await L.copyOf(fleet, (api) => mk(api, t, [user(`${t}mg`, 'manager')])), {app, S: X} = C, B = L.bench('search', app), {step, snap, open} = B;
        try {
            const adm = await open('admin'), mgr = await open(`${t}mg`, {ctx: X.path});
            for (const [name, b, where, key] of [['journal', mgr, 'website', X.path], ['site', adm, 'site', null], ['wizard', adm, 'wizard', X.id]]) await step(name, async () => {
                const {page} = b, o = {}; await openPlugins(b, where, key); let g = await readGrid(page); o.arrival = g.filter; const whole = JSON.stringify(brief(g));
                await searchLink(page).click(); await sleep(500); g = await readGrid(page); o.opened = g.filter; await snap(page, `${name}-opened`); await searchLink(page).click(); await sleep(500); o.pressedAgain = (await readGrid(page)).filter.shown;
                const S = [['feed', {text: 'feed', category: 'All Categories'}], ['FEED', {text: 'FEED', category: 'All Categories'}], ['enter', {text: 'feed', category: 'All Categories', how: 'enter'}], ['middle', {text: 'ndex', category: 'All Categories'}], ['descriptionOnly', {text: 'sidebar', category: 'All Categories'}], ['nothing', {text: 'zzqqk1', category: 'All Categories'}],
                    ['category', {text: '', category: 'Block Plugins'}], ['categoryNoMatch', {text: 'feed', category: 'Block Plugins'}], ['categoryMatch', {text: 'language', category: 'Block Plugins'}], ['emptyCategory', {text: '', category: 'Gateway Plugins'}], ['all', {text: '', category: 'All Categories'}]];
                for (const [k, q] of S) { o[k] = await search(page, q); await snap(page, `${name}-${k}`); }
                o.allIsWhole = JSON.stringify(brief(await readGrid(page))) === whole;
                // typed and left: the other inner tab and back, then another page and back
                await searchLink(page).click().catch(() => {}); await sleep(300); await L.grid(page).locator('input[name="pluginName"]').fill('feed'); await press(page, 'Plugin Gallery'); await press(page, 'Installed Plugins'); o.afterInnerTab = (await readGrid(page)).filter;
                b.ev.dialogs.splice(0); await page.goto(app.url(where === 'website' ? `/index.php/${X.path}/management/settings/context` : '/index.php/index/en/admin')); await idle(page); o.leaving = {dialogs: b.ev.dialogs.splice(0), url: strip(page.url())}; await openPlugins(b, where, key); o.afterReturn = (await readGrid(page)).filter;
                return o;
            });
            await loc(mgr.page, '"Installed Plugins": the "Search" link that opens the filter', searchLink(mgr.page));
        } finally { await B.closeAll(); await C.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async switch(fleet) {
        const t = tag('u62ca'), ops = fleet.name === 'ops';
        const C = await L.copyOf(fleet, async (api) => {
            const X = await mk(api, `${t}x`, [user(`${t}mg`, 'manager'), user(`${t}au`, 'author'), ...(ops ? [] : [user(`${t}ed`, 'editor'), user(`${t}pe`, 'productionEditor')])]), Y = await mk(api, `${t}y`, [user(`${t}my`, 'manager')]);
            const s = await api.createSubmission({tag: `${t}s`, context: X.path, submitter: `${t}au`, title: `Item ${t}`, published: true}); return {X, Y, sid: s.submissionId || s.id};
        }), {app, S: {X, Y, sid}} = C, B = L.bench('switch', app), {step, snap, open} = B;
        try {
            const adm = await open('admin', {ctx: X.path}), mgr = await open(`${t}mg`, {ctx: X.path}), my = await open(`${t}my`, {ctx: Y.path});
            const see = async (b, where, key, id, name) => { await openPlugins(b, where, key); if (name) await snap(b.page, name); return find(await readGrid(b.page), id); };
            const everywhere = async (id, name) => ({X: await see(mgr, 'website', X.path, id, `${name}-X`), Y: await see(my, 'website', Y.path, id, `${name}-Y`), site: await see(adm, 'site', null, id, `${name}-site`), wizardX: await see(adm, 'wizard', X.id, id, `${name}-wizardX`)});
            await step('journalTick', async () => { const o = {before: await everywhere(GA, 'ga-before')}; await openPlugins(mgr, 'website', X.path); o.tick = await pressBox(mgr, GA); o.after = await everywhere(GA, 'ga-X-on'); return o; });
            await step('wizardUntick', async () => { await openPlugins(adm, 'wizard', X.id); const o = {untick: await pressBox(adm, GA)}; o.after = await everywhere(GA, 'ga-X-off'); await openPlugins(adm, 'wizard', Y.id); o.tickY = await pressBox(adm, GA); o.afterY = await everywhere(GA, 'ga-Y-on'); return o; });
            await step('siteTick', async () => { await openPlugins(adm, 'site'); const o = {tick: await pressBox(adm, GA)}; o.after = await everywhere(GA, 'ga-site-on'); await openPlugins(adm, 'site'); o.cancel = await pressBox(adm, GA, 'Cancel'); o.untick = await pressBox(adm, GA); o.afterOff = await everywhere(GA, 'ga-site-off'); return o; });
            await step('customBlocks', async () => { const o = {before: await everywhere(CBM, 'cbm-before')}; await openPlugins(mgr, 'website', X.path); o.tick = await pressBox(mgr, CBM); o.after = await everywhere(CBM, 'cbm-X-on'); await openPlugins(adm, 'site'); o.siteTick = await pressBox(adm, CBM); o.afterSite = await everywhere(CBM, 'cbm-site-on'); return o; });
            await step('usageEvent', async () => { const o = {}; for (const [w, k] of [['website', X.path], ['wizard', X.id], ['site', null]]) { await openPlugins(adm, w, k); o[w] = (await row(adm.page, UE).count()) ? {is: find(await readGrid(adm.page), UE), press: await pressBox(adm, UE)} : 'not listed'; } o.manager = await see(mgr, 'website', X.path, UE); return o; });
            await step('managerLevels', async () => { const o = {}; for (const u of [...(ops ? [] : ['ed', 'pe']), 'admin']) { const b = u === 'admin' ? adm : await open(`${t}${u}`, {ctx: X.path}); await openPlugins(b, 'website', X.path); o[u] = {tick: await pressBox(b, CSL)}; await openPlugins(b, 'website', X.path); o[u].reloaded = find(await readGrid(b.page), CSL); o[u].untick = await pressBox(b, CSL); await openPlugins(b, 'website', X.path); o[u].reloadedOff = find(await readGrid(b.page), CSL); if (u !== 'admin') await b.done(); } return o; });
            await step('ownSettings', async () => {
                const o = {}; for (const [k, b] of [['manager', mgr], ['admin', adm]]) { const {page} = b; await openPlugins(b, 'website', X.path); const r = row(page, WF); await r.locator('a.show_extras').click(); await sleep(400); await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Settings', exact: true}).click(); const w = page.locator('[role="dialog"]:visible').last(); await w.locator('form').waitFor({timeout: T}); await idle(page); const s = await snap(page, `settings-${k}`); o[k] = flat(s.text.dialog, 160); await w.getByRole('link', {name: 'Cancel', exact: true}).click().catch(() => {}); await sleep(600); } return o;
            });
            await step('howToCite', async () => { // Cross-feature: what "Citation Style Language" adds
                const v = await open(null), o = {}, url = `/index.php/${X.path}/${{ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'}[app.name]}/${sid}`;
                const look = async (n) => { const st = await v.go(url); await snap(v.page, `item-${n}`); return {st, title: (await v.page.locator('body').innerText()).includes(`Item ${t}`), cite: (await v.page.locator('body').innerText()).match(/How to Cite/i)?.[0] || null}; };
                o.off = await look('csl-off'); await openPlugins(mgr, 'website', X.path); o.tick = (await pressBox(mgr, CSL)).notices; o.on = await look('csl-on'); return o;
            });
        } finally { await B.closeAll(); await C.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async noadmin(fleet) {
        const t = tag('u62ca'), ops = fleet.name === 'ops', adminAs = (r) => ({username: 'admin', roles: [r], givenName: 'admin', familyName: 'admin'});
        const C = await L.copyOf(fleet, async (api) => ({low: await mk(api, `${t}l`, [user(`${t}ml`, 'manager'), adminAs(assistant(fleet))]), none: await mk(api, `${t}n`, [user(`${t}mn`, 'manager')]), ...(ops ? {} : {editor: await mk(api, `${t}e`, [user(`${t}me`, 'manager'), adminAs('editor')])})})), {app, S} = C, B = L.bench('noadmin', app), {step, snap, open} = B;
        try {
            await step('state', () => { const o = {}; for (const [k, c] of Object.entries(S)) { // the admin's Journal Manager role taken in the copy's database, as "Remove Role" ends it
                sql(app, `delete from user_user_groups where user_id = (select user_id from users where username = 'admin') and user_group_id in (select g.user_group_id from user_groups g join user_group_settings s on s.user_group_id = g.user_group_id and s.setting_name = 'nameLocaleKey' where g.context_id = ${c.id} and s.setting_value = 'default.groups.name.manager')`);
                o[k] = sql(app, `select string_agg(g.role_id::text, ',') from user_user_groups u join user_groups g on g.user_group_id = u.user_group_id where u.user_id = (select user_id from users where username = 'admin') and g.context_id = ${c.id}`) || 'no role'; } return o; });
            for (const [k, c] of Object.entries(S)) for (const [where, key] of [['website', c.path], ['wizard', c.id]]) await step(`${k}-${where}`, async () => {
                const b = await open('admin'), {page} = b, o = await openPlugins(b, where, key); await snap(page, `${k}-${where}`);
                if (!o.pluginsTab) { await b.done(); return o; }
                let g = await readGrid(page); Object.assign(o, {headerLinks: g.headerLinks, rows: rowsOf(g).length, links: linkKinds(g), usage: find(g, UE), ga: find(g, GA), wf: find(g, WF)});
                o.tick = await pressBox(b, GA); await snap(page, `${k}-${where}-ticked`); await openPlugins(b, where, key); g = await readGrid(page); o.gaReloaded = find(g, GA);
                o.untick = await pressBox(b, WF); await snap(page, `${k}-${where}-unticked`); if (o.untick.windowLeft) { await sleep(3000); o.after3s = await page.locator('[role="dialog"]:visible').count(); await page.keyboard.press('Escape'); await sleep(900); o.afterEscape = await page.locator('[role="dialog"]:visible').count(); }
                await openPlugins(b, where, key); o.wfReloaded = find(await readGrid(page), WF); await press(page, 'Plugin Gallery'); o.gallery = await galleryPanel(page); await b.done(); return o;
            });
        } finally { await B.closeAll(); await C.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async permit(fleet) {
        const t = tag('u62ca'), ops = fleet.name === 'ops', desk = {customRoles: [{key: 'desk', level: 'manager', name: 'Desk lead', abbrev: 'DL'}]};
        const C = await L.copyOf(fleet, (api) => mk(api, t, [user(`${t}mg`, 'manager'), user(`${t}dk`, 'desk'), user(`${t}tw`, 'manager', 'desk'), ...(ops ? [] : [user(`${t}ed`, 'editor'), user(`${t}me`, 'manager', 'editor')])], desk)), {app, S: X} = C, B = L.bench('permit', app), {step, snap, open} = B;
        const EDITOR = {ojs: 'Journal editor', omp: 'Press editor'}[app.name];
        try {
            const roleWindow = async (b, name) => {
                const {page} = b; await b.go(`/index.php/${X.path}/en/management/settings/access`); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page); await page.locator('tr.gridRow').first().waitFor({timeout: T}); await sleep(700);
                const r = page.locator('tr.gridRow').filter({hasText: name}).first(), cells = flat(await r.innerText(), 80); await r.locator('a.show_extras').click(); await sleep(400); const ctl = r.locator('xpath=following-sibling::tr[1]'), links = (await ctl.locator('a:visible').allInnerTexts()).map((x) => flat(x, 30));
                await ctl.getByRole('link', {name: 'Edit', exact: true}).click(); const form = page.locator('#userGroupForm'); await form.waitFor({timeout: T}); await idle(page); await sleep(500); const box = form.getByRole('checkbox', {name: 'Permit changes to Settings'});
                return {form, box, is: {cells, links, box: await box.count(), ticked: await box.isChecked().catch(() => null), greyed: await box.isDisabled().catch(() => null)}};
            };
            const cancel = async (b, w) => { await w.form.getByRole('link', {name: 'Cancel', exact: true}).click(); await sleep(800); };
            const look = async (b, role, name) => { const w = await roleWindow(b, role); await snap(b.page, name); await cancel(b, w); return w.is; };
            const set = async (b, role, on, name) => { const w = await roleWindow(b, role); await w.box.setChecked(on); await snap(b.page, `${name}-set`); const a = b.page.waitForResponse((r) => /update-user-group/.test(r.url()), {timeout: 15_000}).catch(() => null); await w.form.getByRole('button', {name: 'OK', exact: true}).click(); const r = await a; await idle(b.page); await sleep(900); const s = await snap(b.page, `${name}-saved`); return {arrived: w.is, status: r && r.status(), notices: s.notices}; };
            const reaches = async (u, name) => { const b = await open(`${t}${u}`, {ctx: X.path}), o = await openPlugins(b, 'website', X.path); await snap(b.page, `${name}`); const r = {denied: o.denied, url: o.url, pluginsTab: o.pluginsTab, rows: o.pluginsTab ? rowsOf(await readGrid(b.page)).length : 0}; await b.go(`/index.php/${X.path}/submissions`); await snap(b.page, `${name}-dashboard`); r.sideMenuSettings = await b.page.locator('nav').getByText('Settings', {exact: true}).count(); await b.done(); return r; };
            const mgr = await open(`${t}mg`, {ctx: X.path}), adm = await open('admin', {ctx: X.path});
            await step('managerRow', async () => ({asManager: await look(mgr, MANAGER[app.name], 'manager-row-as-manager'), asAdmin: await look(adm, MANAGER[app.name], 'manager-row-as-admin')}));
            await step('arrivals', async () => ({desk: await look(mgr, 'Desk lead', 'desk-row-as-manager'), deskMember: await reaches('dk', 'desk-arrival'), manager: await reaches('mg', 'manager-arrival'), ...(ops ? {} : {editorRow: await look(mgr, EDITOR, 'editor-row-as-manager'), productionEditorRow: await look(mgr, 'Production editor', 'pe-row-as-manager'), editor: await reaches('ed', 'editor-arrival')})}));
            await step('deskTicked', async () => ({set: await set(mgr, 'Desk lead', true, 'desk-on'), member: await reaches('dk', 'desk-on-member')}));
            await step('twoRoles', async () => { // one whose Settings pages come from two roles, and one whose own single role is another
                const o = {}; const two = await open(`${t}tw`, {ctx: X.path}); o.managerAndDesk = {managerRow: await look(two, MANAGER[app.name], 'manager-row-as-two'), deskRow: await look(two, 'Desk lead', 'desk-row-as-two')}; await two.done();
                const dk = await open(`${t}dk`, {ctx: X.path}); o.deskAlone = {deskRow: await look(dk, 'Desk lead', 'desk-row-as-desk'), managerRow: await look(dk, MANAGER[app.name], 'manager-row-as-desk')}; await dk.done();
                if (!ops) { const ed = await open(`${t}ed`, {ctx: X.path}); o.editorAlone = {editorRow: await look(ed, EDITOR, 'editor-row-as-editor'), managerRow: await look(ed, MANAGER[app.name], 'manager-row-as-editor')}; await ed.done(); } return o;
            });
            await step('deskUnticked', async () => ({set: await set(mgr, 'Desk lead', false, 'desk-off'), member: await reaches('dk', 'desk-off-member'), two: await reaches('tw', 'desk-off-two')}));
            if (!ops) await step('editorUnticked', async () => ({set: await set(mgr, EDITOR, false, 'editor-off'), member: await reaches('ed', 'editor-off-member'), managerAndEditor: await reaches('me', 'editor-off-both')}));
        } finally { await B.closeAll(); await C.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async counts(fleet) {
        const t = tag('u62ca'), C = await L.copyOf(fleet, async (api) => ({X: await mk(api, `${t}x`, [user(`${t}mg`, 'manager')]), Y: await mk(api, `${t}y`, [])})), {app, S: {X}} = C, B = L.bench('counts', app), {step, snap, open} = B, {table} = app.contextTables;
        try {
            for (const n of ['more', 2, 1, 0]) await step(`contexts-${n}`, async () => {
                const keep = {2: [app.contextPath, X.path], 1: [app.contextPath], 0: []}[n]; if (keep) sql(app, `delete from ${table}${keep.length ? ` where path not in (${keep.map((k) => `'${k}'`).join(',')})` : ''}`);
                const o = {contexts: Number(sql(app, `select count(*) from ${table}`))}, b = await open('admin'), {page} = b;
                await b.go('/index.php/index/en/admin/settings'); o.site = {...(await at(page)), tabs: await tabs(page)}; await snap(page, `${n}-site`);
                await b.go('/index.php/index/en/admin/settings#plugins'); o.typed = {tabs: await tabs(page), list: await page.locator(L.GRID).count()};
                if (o.site.tabs.some((x) => /Plugins/.test(x))) { await openPlugins(b, 'site'); await snap(page, `${n}-site-plugins`); const g = await readGrid(page); o.siteList = {n: rowsOf(g).length, usage: find(g, UE), headerLinks: g.headerLinks}; if (n === 0) { o.tick = await pressBox(b, GA); await openPlugins(b, 'site'); o.ticked = find(await readGrid(page), GA); } }
                if (n !== 0) { const id = sql(app, `select ${app.contextTables.id} from ${table} where path = '${app.contextPath}'`); for (const [w, k] of [['website', app.contextPath], ['wizard', id]]) { await openPlugins(b, w, k); await snap(page, `${n}-${w}`); const g = await readGrid(page); o[w] = {n: rowsOf(g).length, usage: find(g, UE)}; } const m = await open('manager.maya', {ctx: app.contextPath}); await openPlugins(m, 'website', app.contextPath); o.manager = find(await readGrid(m.page), UE); await m.done(); }
                await b.done(); return o;
            });
        } finally { await B.closeAll(); await C.close(); }
    },

    // ─────────────────────────────────────────────────────────────────────────────────────────
    async config(fleet) {
        const t = tag('u62ca'), ops = fleet.name === 'ops', URL_ = 'http://127.0.0.1:9/u62ca-plugins.xml';
        const C = await L.copyOf(fleet, (api) => mk(api, t, [user(`${t}mg`, 'manager'), ...(ops ? [] : [user(`${t}ed`, 'editor'), user(`${t}pe`, 'productionEditor')])]), {hold: true, configs: [[], [['general', 'strict', 'On']], [['security', 'allow_plugin_install', 'Off'], ['security', 'plugin_gallery_urls', `'["${URL_}"]'`]]]}), X = C.S, [plain, strict, off] = C.owns.map((o) => o.app), B = L.bench('config', plain), {step, snap, open} = B;
        try {
            const sysinfo = async (on, name) => {
                const b = await open('admin', {on}), {page} = b; await b.go('/index.php/index/en/admin'); await page.locator('main').getByRole('link', {name: 'View System Information'}).first().click(); await page.waitForLoadState('load'); await idle(page); const o = {...(await at(page))}; await snap(page, `sysinfo-${name}`);
                const rows = await page.evaluate(() => { const out = []; for (const tb of document.querySelectorAll('main table')) { let at = null; for (const r of tb.querySelectorAll('tbody tr')) { const c = [...r.querySelectorAll('td, th')].map((x) => x.innerText.trim()); if (c.length === 1) at = c[0]; else out.push([at, ...c]); } } return out; });
                o.sections = [...new Set(rows.map((r) => r[0]))].filter(Boolean); o.hits = rows.filter((r) => r[0] && /strict|plugin/i.test(r[1])).map((r) => `${r[0]} › ${r[1]} = ${r[2] || '(blank)'}`); o.security = rows.filter((r) => r[0] === 'security').map((r) => r[1]); await b.done(); return o;
            };
            const list = async (on, name) => { const o = {}; for (const [who, w, k] of [['admin', 'website', X.path], ['admin', 'site', null], ['admin', 'wizard', X.id], [`${t}mg`, 'website', X.path]]) { const b = await open(who, {on, ctx: X.path}), r = await openPlugins(b, w, k), key = `${who === 'admin' ? 'admin' : 'manager'}-${w}`; await snap(b.page, `${name}-${key}`); if (r.pluginsTab && await b.page.locator(L.GRID).count()) { const g = await readGrid(b.page); o[key] = {headerLinks: g.headerLinks, n: rowsOf(g).length, headings: g.cats.map((c) => c.heading + (c.empty ? ` {${c.empty}}` : '')), headCls: [...new Set(g.cats.map((c) => c.headCls))], weights: [...new Set(g.cats.map((c) => `${c.weight}/${c.numWeight}`))], weightOfRow: g.weightOfRow, links: Object.fromEntries(Object.entries(linkKinds(g)).map(([a, z]) => [a, z.length]))}; } else o[key] = {...r, panel: await galleryPanel(b.page)}; o[key].bad = b.ev.bad.splice(0); await b.done(); } return o; };
            await step('sysinfo', async () => ({plain: await sysinfo(plain, 'plain'), strict: await sysinfo(strict, 'strict'), off: await sysinfo(off, 'off')}));
            await step('plainLists', () => list(plain, 'plain'));
            await step('strictLists', () => list(strict, 'strict'));
            await step('strictUse', async () => { const b = await open(`${t}mg`, {on: strict, ctx: X.path}), o = {}; await openPlugins(b, 'website', X.path); o.search = await search(b.page, {text: 'feed', category: 'All Categories'}).catch((e) => flat(e.message, 200)); await openPlugins(b, 'website', X.path); o.tick = await pressBox(b, GA).catch((e) => flat(e.message, 200)); await openPlugins(b, 'website', X.path); o.ticked = find(await readGrid(b.page), GA); await snap(b.page, 'strict-used'); await b.done(); return o; });
            await step('offLists', () => list(off, 'off'));
            await C.give(); // the gallery's list is this copy's own
            await step('gallery', async () => {
                const version = (p) => sql(off, `select major||'.'||minor||'.'||revision||'.'||build from versions where product_type = 'plugins.generic' and product = '${p}' and current = 1`) || '1.0.0.0', php = (...a) => JSON.parse(execFileSync('php', [path.resolve(__dirname, '../../../../../../../shared/playwright/checks/U62/I07B/gallery-cache.php'), ...a], {cwd: off.root, env: {...process.env, PKP_CONFIG_FILE: path.resolve(off.configFile)}, encoding: 'utf8'}).trim().split('\n').pop());
                const before = php('get'), up = (v, d) => { const p = v.split('.').map(Number); p[0] = Math.max(0, p[0] + d); return p.join('.'); };
                const entry = (product, name, v) => `<plugin category="generic" product="${product}"><name locale="en">${name}</name><homepage>https://example.org/${product}</homepage><summary locale="en">${name} summary</summary><description locale="en">${name} description</description><maintainer><name>Kay One</name><institution>pkp-e2e</institution><email>u62ca@mail.test</email></maintainer><release date="2027-01-02" version="${v}" md5="00000000000000000000000000000000"><package>http://127.0.0.1:9/${product}.tar.gz</package><compatibility application="${before.app}"><version>${before.version}</version></compatibility><description locale="en">Notes</description></release></plugin>`;
                const ENTRIES = {'K1 Not Installed': ['u62canone', '1.0.0.0'], 'K1 Same': ['webFeed', version('webFeed')], 'K1 Newer': ['googleAnalytics', up(version('googleAnalytics'), 1)], 'K1 Older': ['customBlockManager', '0.0.0.1']};
                const file = outFile('gallery.xml'); fs.writeFileSync(file, `<?xml version="1.0"?>\n<plugins xmlns="http://pkp.sfu.ca">${Object.entries(ENTRIES).map(([n, [p, v]]) => entry(p, n, v)).join('\n')}</plugins>\n`); const o = {staged: php('put', file).keys};
                for (const [k, who, w, key] of [['admin-website', 'admin', 'website', X.path], ['admin-site', 'admin', 'site', null], ['admin-wizard', 'admin', 'wizard', X.id], ['manager-website', `${t}mg`, 'website', X.path], ...(ops ? [] : [['editor-website', `${t}ed`, 'website', X.path], ['productionEditor-website', `${t}pe`, 'website', X.path]])]) {
                    const b = await open(who, {on: off, ctx: X.path}), {page} = b, r = {}; await openPlugins(b, w, key); await press(page, 'Plugin Gallery'); const g = page.locator(L.GALLERY).first(); await g.locator('tr.gridRow').first().waitFor({timeout: T}).catch(() => {}); await snap(page, `gallery-${k}`);
                    r.rows = await g.locator('tr.gridRow:visible').evaluateAll((x) => x.map((tr) => [...tr.querySelectorAll('td')].map((c) => c.innerText.replace(/\s+/g, ' ').trim()).join(' | '))); r.details = {};
                    for (const n of Object.keys(ENTRIES)) { await g.locator('tr.gridRow:visible td a').filter({hasText: n}).first().click(); const d = page.locator('[role="dialog"]:visible').last(); await d.locator('.pkp_plugin_details').waitFor({timeout: T}).catch(() => {}); await idle(page); await sleep(300); await snap(page, `gallery-${k}-${n.replace(/\W/g, '')}`); r.details[n] = {status: flat(await d.locator('.status').first().innerText({timeout: 1000}).catch(() => null), 200), buttons: (await d.locator('.action_button a, .action_button button').allInnerTexts()).map((x) => flat(x, 40))}; await d.getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(800); }
                    o[k] = r; await b.done();
                }
                return o;
            });
        } finally { await B.closeAll(); await C.close(); }
    },
};

forEachApp(async (app) => {
    const part = process.env.PART;
    if (!PARTS[part]) throw new Error(`PART is one of ${Object.keys(PARTS).join(', ')}`);
    await PARTS[part](app);
});
