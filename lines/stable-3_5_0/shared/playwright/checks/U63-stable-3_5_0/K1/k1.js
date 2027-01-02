// U63 on stable-3_5_0, claim check chunk K1 (spec lines/stable-3_5_0/docs/specs/U63-import-export.md): the Tools page, its "Import/Export" list and who opens it, a tool's page and
// its trail, addresses that name no tool, the tools described elsewhere (Rules 1–6, Actors, Fields, Settings bullets 1, 2, 6) and the PubMed XML Export Plugin {OJS} (Rules 29–32a,
// Rule 35a's PubMed half); register A1, A19, OJS5 (PubMed half), OJS13, OJS14, OMP1, retired OJS2–OJS4 and OMP4; notes a–d, n, o, v–x, q1, q9, q19, q20, q22.
//
// PART= one or more, comma separated (default: every part the app has, this order). Each part seeds a scratch context of its own (tag u63vk1…), so any one runs alone:
//   tools     the side menu's "Tools", both tabs, the list, every tool's page and its trail, the permissions reset
//   plugins   the Plugins list's tool rows: box, press, "Import/Export Data"; the DOI managers switched on and off
//   roles     every role an app ships, at the Tools page and every tool's address; "Permit changes to Settings" unticked {OJS OMP}; signed out; the Site Administrator with no role
//   norole    the Site Administrator without a role in the scratch context: what each tool's page and tabs show
//   permit    the "Permit changes to Settings" box of each manager-level role, unticked and ticked on screen
//   absent    addresses naming no tool, as four roles, and in a full Chromium
//   own       on copies of the install (ownServer): a journal made on "Create Journal"; the addresses of Rule 5 with PHP's assertions on and off
//   csv       {OMP} the "Tab Delimited Content Import Plugin" on the server's command line, and its books on screen (q9)
//   pubset    {OJS} the PubMed "Settings" tab: the box, "Save", "Cancel", every way out with a change unsaved
//   publist   {OJS} the PubMed "Export Articles" list: 101 articles, pages, ticks, filters, "View", the search box and Enter
//   pubissn   {OJS} nothing ticked; no ISSN, then "Online ISSN" or "Print ISSN" saved on "Masthead" (q19); the abbreviation in the file
//   pubmeta   {OJS} the copyright line and the competing interests (q20)
//   pubissue  {OJS} "Export Issues": published, unpublished, dated and undated, an article assigned but not scheduled (q22)
//   pubcli    {OJS} the command line
//
// Run (each part twice, PROBE_RUN=s1 then s2):
//   PKP_E2E_LINE=stable-3_5_0 PART=tools PROBE_RUN=s1 PROBE_FEATURE=U63-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared <app> -- \
//     node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U63-stable-3_5_0/K1/k1.js
// Facts: facts-<part>-<run>-<app>.json; each screen <part>-<nn>-<label>-<run>-<app>.json / .png. Helpers: lib.js beside this file. No assertions: the script records.
const fs = require('fs');
const path = require('path');
const {forEachApp, outFile, sql, loc, ownServer, signOut} = require('../../../probe');
const {make, T, RUN, PEOPLE, sleep, flat, rel} = require('./lib');

const COMMON = ['tools', 'plugins', 'roles', 'norole', 'permit', 'absent', 'own'];
const PARTS = {ojs: [...COMMON, 'pubset', 'publist', 'pubissn', 'pubmeta', 'pubissue', 'pubcli'], omp: [...COMMON, 'csv'], ops: COMMON};
const asked = process.env.PART ? process.env.PART.split(',') : null;
process.on('unhandledRejection', (e) => console.log('[k1 a wait nobody read]', flat(e && e.message, 200)));
const ISSN = '1234-5679', ISSN2 = '0378-5955';
const I1 = {volume: 7, number: '1', year: 2025}, N1 = 'Vol. 7 No. 1 (2025)', N2 = 'Vol. 7 No. 2 (2026)', N3 = 'Vol. 7 No. 3 (2026)', N4 = 'Vol. 7 No. 4 (2026)';

const RUNS = {
    // ============================================================================================ tools
    async tools(K, app, {isOPS, isOMP}) {
        const c = await K.context('tl'); const one = await K.sub(c, 'x', 'Axolotl limb memory', {published: true, copyrightHolder: 'Example Society', copyrightYear: 2019});
        const S = await K.session(c.m, c); const {page} = S;
        try {
            await S.step('fromMenu', async () => {
                await S.go(S.cu(c, '/dashboard/editorial')); const menu = await S.menu(); await S.openTools(c); const s = await S.snap('tools');
                await loc(page, 'Side menu: "Tools"', S.nav().getByRole('link', {name: 'Tools', exact: true})); await loc(page, 'Tools page: the list lines', page.locator('.pkp_page_importexport_plugins li'));
                return {menu, url: rel(page.url()), h1: await page.locator('h1').allInnerTexts(), title: s.title, tabs: await S.tabs(), list: await S.list(), line: flat(await page.locator('.pkp_page_importexport_plugins li').first().innerHTML(), 300), buttons: await page.locator('#managementTabs button:visible').allInnerTexts()};
            });
            await S.step('permissionsTab', async () => { await page.locator('#managementTabs > ul > li').filter({hasText: 'Permissions'}).click(); await page.locator('#resetPermissionsForm').waitFor({timeout: T}); await S.settle(); await S.snap('permissions'); const o = {tabs: await S.tabs(), text: flat(await page.locator('#resetPermissionsForm').innerText(), 900)}; await page.locator('#managementTabs > ul > li').filter({hasText: 'Import/Export'}).click(); o.back = (await S.list()).length; o.tabsBack = await S.tabs(); await page.reload(); await S.settle(); o.reloaded = await S.tabs(); return o; });
            const rights = () => K.rows(`select setting_name || '=' || coalesce(setting_value,'') from publication_settings where publication_id=${one.pub} and setting_name in ('copyrightHolder','copyrightYear','licenseUrl') order by 1`);
            await S.step('reset', async () => { const o = {before: rights()}; for (const yes of [false, true]) { await S.openTools(c); await page.locator('#managementTabs > ul > li').filter({hasText: 'Permissions'}).click(); const b = page.locator('#resetPermissionsForm').getByRole('button').first(); await b.waitFor({timeout: T}); S.accept = yes; const n = S.asked.length; await b.click(); await S.settle(1500); const s = await S.snap(`reset-${yes ? 'ok' : 'cancel'}`); o[yes ? 'ok' : 'cancel'] = {asked: S.asked.slice(n), notices: s.said, tabs: await S.tabs(), disabled: await b.isDisabled().catch(() => null), after: rights()}; } S.accept = true; return o; });
            for (const [id, name] of Object.entries(K.tools)) await S.step(`page ${id}`, async () => {
                await S.openTools(c); const a = page.locator('.pkp_page_importexport_plugins').getByRole('link', {name, exact: true}); const r0 = page.waitForResponse((r) => r.request().resourceType() === 'document' && /importexport\/plugin/.test(r.url()), {timeout: T}).catch(() => null);
                await a.click(); S.last = await r0; await page.waitForLoadState('load').catch(() => {}); await S.settle(700); const s = await S.snap(`page-${id}`); const o = {...(await S.what()), title: s.title, tabs: await S.tabs(), main: flat(s.text && s.text.main, 400), newTab: S.context.pages().length > 1};
                if (o.status >= 500) o.full = await S.full(page.url(), id);
                const t = page.locator('.app__breadcrumbs').getByRole('link', {name: 'Tools', exact: true}); if (await t.count()) { await t.click(); await page.waitForURL(/management\/tools/, {timeout: T}); await S.settle(); o.toolsLink = {url: rel(page.url()), lines: (await S.list()).length}; } else { await page.goBack(); await S.settle(); o.browserBack = {url: rel(page.url()), lines: (await S.list()).length}; } return o;
            });
            await S.step('linksOnDoiPages', async () => { const o = {}; for (const id of Object.keys(K.tools).filter((x) => /Crossref|Datacite/.test(x))) { await S.plugin(c, id); o[id] = await page.locator('main a').evaluateAll((as) => as.map((a) => `${a.innerText.trim()} → ${(a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+\/index\.php\/[^/]+/, '')}`)); } return o; });
        } finally { await S.close(); }
        const R = await K.session('manager.maya', 'publicknowledge');
        try { await R.step('publicknowledge', async () => { await R.go(R.cu('publicknowledge', '/management/tools')); const list = await R.list(); await R.snap('pk-tools'); return list; }); } finally { await R.close(); }
    },

    // ============================================================================================ plugins
    async plugins(K, app, {isOMP}) {
        const c = await K.context('pl', {users: isOMP || K.isOJS ? ['m', 'e', 'a'] : ['m', 'a']});
        for (const [who, user] of [['m', c.m], ...(K.isOPS ? [] : [['e', `${c.t}e`]]), ['admin', 'admin']]) {
            const S = await K.session(user, c); const {page} = S;
            try {
                await S.step(`rows ${who}`, async () => { const r = await S.plugins(c); await S.snap(`plugins-${who}`); return r; });
                await S.step(`pressed ${who}`, async () => { const o = {}; for (const id of Object.keys(K.tools)) { const b = S.pluginRow(id).locator('input[type=checkbox]'); const plain = await b.click({timeout: 1500}).then(() => 'taken').catch(() => 'not taken'); await b.click({force: true, timeout: 1500}).catch(() => {}); await sleep(500); o[id] = `${plain}, ${await b.isChecked() ? 'still ticked' : 'unticked'}, windows ${await page.getByRole('dialog').count()}`; } return o; });
                await S.step(`data ${who}`, async () => { const o = {}; for (const [id, name] of Object.entries(K.tools)) { await S.plugins(c); const row = S.pluginRow(id); const arrow = row.locator('a.show_extras'); if (!(await arrow.count())) { o[id] = 'no arrow'; continue; } await arrow.click(); await sleep(500); const ctl = row.locator('xpath=following-sibling::tr[1]'); const links = (await ctl.locator('a').allInnerTexts()).map((x) => flat(x, 50)); const l = ctl.getByRole('link', {name: 'Import/Export Data', exact: true}); if (await l.count()) { await l.click(); await page.waitForURL(/importexport\/plugin/, {timeout: 15_000}).catch(() => {}); await S.settle(300); } o[id] = {links, opens: rel(page.url()).split('/').pop(), h1: await page.locator('h1').allInnerTexts(), trail: flat(await page.locator('.app__breadcrumbs').first().innerText({timeout: 1000}).catch(() => null)), tabsOpen: S.context.pages().length}; } return o; });
                if (who === 'm') await S.step('managersSwitched', async () => { // "the list shows it whatever that list says": the DOI plugins behind two of the tools, off, on, off
                    const o = {}; const list = async () => { await S.go(S.cu(c, '/management/tools')); return S.names(); }; o.fresh = await list(); const g = (await S.plugins(c))['Generic Plugins (' + 0 + ')'] || Object.entries(await S.plugins(c)).filter(([k]) => /^Generic/.test(k)).flatMap(([, v]) => v); o.generic = g;
                    for (const id of g.filter((x) => /crossref|datacite/i.test(x.id)).map((x) => x.id)) for (const turn of ['on', 'off']) { await S.plugins(c); await S.pluginRow(id).locator('input[type=checkbox]').click(); await sleep(900); const d = page.getByRole('dialog').last(); if (await d.count()) await d.getByRole('button', {name: 'OK', exact: true}).click(); await S.settle(900); o[`${id} ${turn}`] = {box: await S.pluginRow(id).locator('input[type=checkbox]').isChecked(), tools: await list()}; }
                    return o; });
            } finally { await S.close(); }
        }
    },

    // ============================================================================================ roles
    async roles(K, app, {isOPS, isOJS}) {
        const c = await K.context('ro', {users: K.roles}); const w = isOPS ? null : await K.context('rw', {users: ['m', 'e', 'p'], roles: {editor: {permitSettings: false}, productionEditor: {permitSettings: false}}});
        const walk = async (S, ctx, label, {png = true} = {}) => {
            const o = {}; await S.go(S.cu(ctx, '/dashboard')); o.menu = await S.menu(); delete o.menu.top; o.tools = (await S.go(S.cu(ctx, '/management/tools')), await S.brief()); if (/Tools/.test(o.tools)) o.lines = (await S.list()).length; else o.toolsPage = flat((await S.what()).body, 300);
            if (png) await S.snap(`${label}-tools`); for (const id of Object.keys(K.tools)) { await S.plugin(ctx, id); o[id] = await S.brief(); } if (png) await S.snap(`${label}-last`);
            await S.go(S.cu(ctx, '/management/settings/website')); o.settings = await S.brief(); return o;
        };
        for (const u of K.roles) { const S = await K.session(`${c.t}${u}`, c); try { await S.step(`${u} ${PEOPLE[u][0]}`, () => walk(S, c, u)); } finally { await S.close(); } }
        if (w) for (const u of ['m', 'e', 'p']) { const S = await K.session(`${w.t}${u}`, w); const {page} = S; try {
            await S.step(`permit-off ${u}`, () => walk(S, w, `off-${u}`));
            if (isOJS && u !== 'm') await S.step(`permit-off ${u} uses`, async () => { const o = {}; await S.p.open(w); o.pubmedBox = await S.p.value(); if (o.pubmedBox !== null) { await S.p.box().fill(`By ${u}`); o.pubmedSave = await S.p.save(); await S.p.open(w); o.pubmedReloaded = await S.p.value(); } await S.snap(`off-${u}-pubmed`); await S.p.articles(); o.articles = await S.p.read(); await S.p.issues(); o.issues = await S.p.issueRows(); await S.plugin(w, 'DOAJExportPlugin'); await page.locator('#doajSettingsForm').waitFor({timeout: 8000}).catch(() => {}); o.doajForm = await page.locator('#doajSettingsForm').count(); await S.snap(`off-${u}-doaj`); await S.plugin(w, 'UserImportExportPlugin'); await page.locator('#importExportTabs > ul > li').nth(1).click(); await S.settle(1500); o.usersGrid = await page.locator('#importExportTabs tr.gridRow:visible').count(); await S.snap(`off-${u}-users`); return o; });
        } finally { await S.close(); } }
        for (const u of ['manager.maya', 'editor.diana', 'sectioneditor.ana', 'author.alex', 'assistant.rita', 'admin'].filter((x) => !(isOPS && x === 'editor.diana'))) { const S = await K.session(u, 'publicknowledge'); try { await S.step(`pk ${u}`, () => walk(S, 'publicknowledge', `pk-${u.split('.').pop()}`, {png: false})); } finally { await S.close(); } }
        const O = await K.session(null, c); const {page} = O;
        try {
            await O.step('signedOut', () => walk(O, c, 'out'));
            await O.step('signedOutThenIn', async () => { await O.plugin(c, 'NativeImportExportPlugin'); const at = rel(page.url()); await page.locator('input#username').fill(c.m); await page.locator('input#password').evaluate((e) => e.removeAttribute('maxlength')); await page.locator('input#password').fill(`${c.m}${c.m}`); await page.locator('form#login button[type=submit], form.login button[type=submit]').first().click(); await page.waitForURL((x) => !/login/.test(String(x)), {timeout: T}); await O.settle(); return {at, lands: rel(page.url()), h1: await page.locator('h1').allInnerTexts()}; });
        } finally { await O.close(); }
        // the Site Administrator: as enrolled, then with no role in this scratch context
        const D = await K.session('admin', c);
        try {
            await D.step('admin', () => walk(D, c, 'admin'));
            const own = `user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${c.id})`;
            await D.step('adminNoRole', async () => { const had = K.rows(`select count(*) from user_user_groups where ${own}`); sql(app, `delete from user_user_groups where ${own}`); await signOut(D.page); await D.as('admin'); return {had, left: K.rows(`select count(*) from user_user_groups where ${own}`), ...(await walk(D, c, 'admin-no-role'))}; });
        } finally { await D.close(); }
    },

    // ============================================================================================ norole
    async norole(K, app) {
        const c = await K.context('nr', {users: ['m', 'a']}); await K.sub(c, 'x', 'Axolotl limb memory', {published: true}); const own = `user_id = (select user_id from users where username = 'admin') and user_group_id in (select user_group_id from user_groups where context_id = ${c.id})`; sql(app, `delete from user_user_groups where ${own}`);
        const S = await K.session('admin', c); const {page} = S; const seen = []; page.on('response', async (r) => { if (/\$\$\$call|api\/v1/.test(r.url()) && !/plugin-gallery/.test(r.url())) { const b = await r.text().catch(() => ''); if (/does not have access/.test(b) || r.status() >= 400) seen.push(`${r.status()} ${r.request().method()} ${r.url().replace(/^.*?index\.php\/[^/]+/, '').split('?')[0]}`); } });
        try { for (const id of Object.keys(K.tools).filter((x) => !/^CSV/.test(x))) await S.step(id, async () => {
            seen.length = 0; await S.plugin(c, id); await sleep(1500); const s = await S.snap(id); const o = {h1: await page.locator('h1').allInnerTexts(), main: flat(s.text && s.text.main, 500), dialog: flat(s.text && s.text.dialog, 300), notices: s.said, tabs: {}};
            const li = page.locator('#importExportTabs > ul > li, #exportTabs > ul > li'); for (let i = 1; i < await li.count(); i++) { await page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).click({timeout: 800}).catch(() => {}); await li.nth(i).click({timeout: 5000}).catch((e) => { o.tabs[`stop ${i}`] = flat(e.message, 120); }); await sleep(1500); const t = await S.snap(`${id}-tab${i}`); o.tabs[i] = [flat(t.text && t.text.main, 350), flat(t.text && t.text.dialog, 200)]; }
            o.seen = [...new Set(seen)]; return o;
        }); } finally { await S.close(); }
    },

    // ============================================================================================ permit
    async permit(K, app, {isOPS, isOMP}) {
        const c = await K.context('pe', {users: isOPS ? ['m', 's', 'a'] : ['m', 'e', 'p', 's', 'a']}); const S = await K.session(c.m, c); const {page} = S;
        const names = isOPS ? ['Preprint Server manager', 'Moderator'] : isOMP ? ['Press manager', 'Press editor', 'Production editor', 'Series editor'] : ['Journal manager', 'Journal editor', 'Production editor', 'Section editor']; const BOX = 'Permit changes to Settings';
        const openRole = async (X, n) => { const p = X.page; await X.go(X.cu(c, '/management/settings/access')); await p.getByRole('tab', {name: 'Roles', exact: true}).click(); const row = p.locator('tr.gridRow').filter({hasText: new RegExp(`^\\s*(Settings)?\\s*${n}\\b`, 'i')}).first(); await row.waitFor({timeout: T}); await X.settle(400); const arrow = row.locator('a.show_extras'); if (!(await arrow.count())) return {arrow: false}; await arrow.click(); await sleep(400); await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click(); const f = p.locator('#userGroupForm'); await f.waitFor({timeout: T}); await X.settle(700); return {arrow: true, form: f, box: f.getByLabel(BOX, {exact: false}).first()}; };
        const read = async (X, n, label) => { const r = await openRole(X, n); await X.snap(label); if (!r.arrow) return 'no arrow on the row'; return (await r.box.count()) ? `${await r.box.isChecked() ? 'ticked' : 'unticked'}${await r.box.isDisabled() ? ', locked' : ''}${await r.box.isVisible() ? '' : ', hidden'}` : 'no such box'; };
        try {
            for (const n of names) await S.step(`box ${n}`, () => read(S, n, `box-${n.replace(/\W+/g, '')}`));
            if (!isOPS) for (const [n, u] of [[names[1], 'e'], [names[2], 'p']]) await S.step(`unticked ${n}`, async () => {
                const o = {}; for (const on of [false, true]) { const r = await openRole(S, n); await r.box.setChecked(on); const w = page.waitForResponse((x) => x.request().method() === 'POST' && /user-group|update/i.test(x.url()), {timeout: 15_000}).catch(() => null); await r.form.getByRole('button', {name: 'OK', exact: true}).click(); const a = await w; await S.settle(900); const s = await S.snap(`saved-${u}-${on}`); const k = on ? 'ticked' : 'unticked'; o[k] = {answer: a && a.status(), notices: s.said, reopened: await read(S, n, `re-${u}-${on}`)};
                    const X = await K.session(`${c.t}${u}`, c); try { await X.go(X.cu(c, '/dashboard/editorial')); const m = await X.menu(); o[k].menu = {tools: m.tools, settings: m.settings}; await X.openTools(c); o[k].lines = (await X.list()).length; for (const id of Object.keys(K.tools)) { await X.plugin(c, id); o[k][id] = await X.brief(); } await X.go(X.cu(c, '/management/settings/website')); o[k].settings = await X.brief(); } finally { await X.close(); } }
                return o; });
        } finally { await S.close(); }
        const A = await K.session('admin', c); try { for (const n of names.slice(0, 2)) await A.step(`admin box ${n}`, () => read(A, n, `admin-${n.replace(/\W+/g, '')}`)); } finally { await A.close(); }
    },

    // ============================================================================================ absent
    async absent(K, app, {isOJS, isOMP, isOPS}) {
        const c = await K.context('ab', {users: ['m', 's', 'a']}); const others = isOJS ? ['CSVImportExportPlugin', 'Onix30ExportPlugin'] : isOMP ? ['CrossrefExportPlugin', 'DOAJExportPlugin', 'PubMedExportPlugin'] : ['UserImportExportPlugin', 'DOAJExportPlugin', 'PubMedExportPlugin', 'DataciteExportPlugin'];
        const PATHS = [...['NoSuchPlugin', ...others, 'nativeimportexportplugin'].map((x) => `importexport/plugin/${x}`), 'importexport/anything', 'importexport', 'permissions', 'importexport/plugin', 'importexport/plugin/', 'tools/anything', 'tools/index', 'tools/permissions', 'importexport/plugin/NativeImportExportPlugin/anything'];
        for (const [who, u] of [['m', c.m], ['s', `${c.t}s`], ['a', `${c.t}a`], ['out', null]]) { const S = await K.session(u, c); try {
            await S.step(who, async () => { const o = {}; for (const p of PATHS) { await S.go(S.cu(c, `/management/${p}`)); const x = await S.what(); o[p] = x.denied || x.login ? await S.brief() : x; if (who === 'm' && /NoSuch|plugin$|tools\/anything|plugin\/$|tools\/permissions|Native.*anything/.test(p)) await S.snap(p.replace(/\W+/g, '-')); } return o; });
            if (who === 'm') await S.step('full', async () => { const o = {}; for (const p of ['importexport/plugin/NoSuchPlugin', 'importexport/plugin', 'tools/anything', ...(isOMP ? ['importexport/plugin/CSVImportExportPlugin'] : [])]) o[p] = await S.full(S.cu(c, `/management/${p}`), p.replace(/\W+/g, '-')); return o; });
        } finally { await S.close(); } }
    },

    // ============================================================================================ own
    async own(K, app) {
        const dir = outFile('own-php.d'); fs.mkdirSync(dir, {recursive: true}); const was = process.env.PHP_INI_SCAN_DIR;
        for (const on of [true, false]) {
            fs.writeFileSync(path.join(dir, 'assertions.ini'), `zend.assertions = ${on ? 1 : -1}\nassert.exception = On\n`); process.env.PHP_INI_SCAN_DIR = `:${dir}`;
            const own = await ownServer(app, {}); const S = await K.session('admin', null, own.app); const {page} = S; const p = `u63k1new${RUN}`.toLowerCase();
            try {
                await S.step(`addresses, assertions ${on ? 'on' : 'off'}`, async () => { const o = {}; for (const a of ['importexport/plugin/NoSuchPlugin', 'importexport/plugin', 'tools/anything', ...Object.keys(K.tools).map((x) => `importexport/plugin/${x}`)]) { await S.go(S.cu('publicknowledge', `/management/${a}`)); o[a] = await S.brief(); } return o; });
                if (on) continue;
                await S.step('created', async () => {
                    await S.go(own.app.url('/index.php/index/en/admin/contexts')); await page.locator('#contextGridContainer .header a[id*="createContext"]').first().click(); const f = page.locator('form').filter({has: page.locator('[id="context-urlPath-control"]')}).last(); await f.locator('[id="context-urlPath-control"]').waitFor({timeout: T}); await S.settle(900);
                    for (const [id, v] of [['name-control-en', `U63 K1 created ${RUN}`], ['acronym-control-en', 'K1N'], ['contactName-control', 'Nora New'], ['contactEmail-control', `${p}@mail.test`], ['urlPath-control', p]]) { const b = f.locator(`[id="context-${id}"]`); await b.fill(v); await b.blur(); }
                    await f.locator('select[name="country"]').selectOption({label: 'Iceland'}); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check(); await f.locator('input[name="enabled"][value="true"]').check();
                    const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await page.waitForURL(/wizard/, {timeout: T}).catch(() => {}); await S.settle(); return {answer: r.status(), url: rel(page.url())};
                });
                await S.step('createdTools', async () => { await S.go(S.cu(p, '/dashboard/editorial')); const menu = await S.menu(); await S.openTools(p); await S.snap('created-tools'); return {menu: [menu.tools, menu.settings], tabs: await S.tabs(), list: await S.list()}; });
                await S.step('createdPlugins', async () => { const r = await S.plugins(p); await S.snap('created-plugins'); return r; });
                await S.step('createdPages', async () => { const o = {}; for (const id of Object.keys(K.tools)) { await S.plugin(p, id); o[id] = await S.brief(); } if (K.isOJS) { await S.p.open(p); o.nlm = await S.p.value(); await S.p.articles(); o.articles = await S.p.read(); await S.snap('created-pubmed'); } return o; });
            } finally { await S.close(); own.close(); }
        }
        if (was === undefined) delete process.env.PHP_INI_SCAN_DIR; else process.env.PHP_INI_SCAN_DIR = was;
    },

    // ============================================================================================ csv {OMP}
    async csv(K, app) {
        const c = await K.context('cs', {series: [{path: 'birds', title: 'Bird books'}]}); const dir = outFile('csv.d'); fs.mkdirSync(dir, {recursive: true}); const pdf = path.join(dir, 'book.pdf'); fs.copyFileSync(path.join(__dirname, '../../../../../apps/omp/playwright/fixtures/files/article.pdf'), pdf);
        const HEAD = 'pressPath,authorString,title,abstract,seriesPath,year,isEditedVolume,locale,filename,doi'; const file = (n, rows) => { const f = path.join(dir, `${n}.csv`); fs.writeFileSync(f, [HEAD, ...rows.map((r) => r.map((v) => (/[",;]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v)).join(','))].join('\n') + '\n'); return f; };
        const row = (title, more = {}) => { const r = {press: c.t, who: 'Ada Lovelace<ada@mail.test>;Grace Hopper<grace@mail.test>', title, abstract: `About ${title}.`, series: '', year: '2024', edited: '0', locale: 'en', file: pdf, doi: '', ...more}; return [r.press, r.who, r.title, r.abstract, r.series, r.year, r.edited, r.locale, r.file, r.doi]; };
        const books = () => K.rows(`select s.submission_id || ' stage ' || s.stage_id || ' status ' || s.status || ' version ' || p.status || ' work ' || s.work_type || ' series ' || coalesce(p.series_id::text,'-') || ' "' || coalesce((select setting_value from publication_settings x where x.publication_id=p.publication_id and setting_name='title' limit 1),'-') || '" people ' || (select count(*) from authors a where a.publication_id=p.publication_id) || ' formats ' || (select count(*) from publication_formats f where f.publication_id=p.publication_id) || ' files ' || (select count(*) from submission_files sf where sf.submission_id=s.submission_id) from submissions s join publications p on p.publication_id=s.current_publication_id where s.context_id=${c.id} order by s.submission_id`);
        const run = (key, f, user = c.m) => { const before = books(); const r = K.cli(['CSVImportExportPlugin', ...(Array.isArray(f) ? f : [f, user])]); const after = books(); K.fact(key, {...r, added: after.filter((x) => !before.includes(x))}); return r; };
        run('two rows', file('two', [row('Heron wading depth'), row('Otter dens of Bow Lake', {who: 'Ben Okafor<ben@mail.test>'})]));
        run('series, edited, doi', file('more', [row('Kestrel hover', {series: 'birds', edited: '1'}), row('Plover calls', {series: 'nosuch'}), row('Puffin burrows', {doi: '10.1234/puffin'})]));
        run('people', file('people', [row('Quokka smiles', {who: 'José Núñez<jose@mail.test>;Mary-Jane O\'Neil<mj@mail.test>;Madonna'})]));
        run('refused rows', file('refused', [row('No press', {press: 'nosuchpress'}), row('No language', {locale: 'de'}), row('After the refused', {})]));
        run('no such user', file('nouser', [row('Nobody')]), 'nobody.nowhere'); run('no such file', [path.join(dir, 'none.csv'), c.m]); run('no arguments', []); run('dry run', ['--dry-run', file('dry', [row('Dry run')]), c.m]);
        const bad = path.join(dir, 'head.csv'); fs.writeFileSync(bad, 'title,year\nX,2024\n'); run('bad header', bad); run('missing pdf', file('nopdf', [row('Missing file', {file: path.join(dir, 'none.pdf')}), row('After the missing file')]));
        const S = await K.session(c.m, c); const {page} = S;
        try {
            await S.step('dashboard', async () => { const o = {}; for (const v of ['published', 'production', 'scheduled', 'active']) { await S.go(S.cu(c, `/dashboard/editorial?currentViewId=${v}`)); await page.locator('main table tbody tr').first().waitFor({timeout: 8000}).catch(() => {}); await S.settle(800); await S.snap(`dash-${v}`); o[v] = {heading: flat(await page.locator('main h1, main h2').first().innerText().catch(() => null), 80), rows: (await page.locator('main table tbody tr').allInnerTexts().catch(() => [])).map((x) => flat(x, 160))}; } o.menu = (await S.menu()).top; return o; });
            for (const [k, title] of [['first', 'Heron wading depth'], ['second', 'Otter dens of Bow Lake']]) await S.step(`workflow ${k}`, async () => {
                const id = K.rows(`select submission_id from publications p join publication_settings x using (publication_id) where x.setting_name='title' and x.setting_value='${title}' and submission_id in (select submission_id from submissions where context_id=${c.id})`)[0]; await S.go(S.cu(c, `/dashboard/editorial?workflowSubmissionId=${id}`)); const d = page.getByRole('dialog').first(); await d.waitFor({timeout: T}); await S.settle(1800); await S.snap(`wf-${k}`); const o = {id, opens: flat(await d.innerText(), 900)};
                for (const e of ['Title & Abstract', 'Contributors', 'Publication Formats']) { await d.getByRole('link', {name: e, exact: true}).last().click(); await S.settle(1800); await S.snap(`wf-${k}-${e.split(' ')[0]}`); o[e] = flat((await d.innerText()).split(/Publication:|Submission Language/i).pop(), 900); }
                o.status = flat(((await d.innerText()).match(/Status:\s*\S+(\s\S+)?/) || [])[0], 60); o.buttons = (await d.getByRole('button').allInnerTexts()).map((x) => flat(x, 40)).filter(Boolean).slice(-14); o.headerLinks = (await d.getByRole('link').allInnerTexts()).map((x) => flat(x, 40)).filter((x) => /view|preview/i.test(x));
                const fmt = d.locator('tr.gridRow, tr.category'); o.formatRows = (await fmt.allInnerTexts()).map((x) => flat(x, 160)); return o; });
            await S.step('publicPage', async () => { const o = {}; const id = Number(books()[0].split(' ')[0]); for (const p of [`/catalog/book/${id}`, '/catalog']) { await S.go(S.cu(c, p)); const s = await S.snap(`public-${p.split('/')[2] || 'catalog'}`); o[p.replace(/\d+/, '{id}')] = {status: S.last && S.last.status(), text: flat(s.text && s.text.main, 400) || flat(await page.locator('body').innerText(), 400)}; } return o; });
        } finally { await S.close(); }
        const O = await K.session(null, c); try { await O.step('publicSignedOut', async () => { const id = Number(books()[0].split(' ')[0]); const o = {}; await O.go(O.cu(c, '/catalog')); await O.snap('catalog-out'); o.catalog = flat(await O.page.locator('body').innerText(), 700); const a = O.page.getByRole('link', {name: 'Heron wading depth', exact: true}).first(); o.link = await a.count(); if (o.link) { const r = O.page.waitForResponse((x) => x.request().resourceType() === 'document', {timeout: T}); await a.click(); O.last = await r; await O.settle(); o.pressed = await O.what(); } await O.go(O.cu(c, `/catalog/book/${id}`)); await O.snap('public-out'); o.book = await O.what(); return o; }); } finally { await O.close(); }
        K.fact('stored', books()); K.fact('doi kept', K.rows(`select x.setting_name || '=' || coalesce(x.setting_value,'') from publication_format_settings x join publication_formats f using (publication_format_id) join publications p using (publication_id) join publication_settings t on t.publication_id=p.publication_id and t.setting_name='title' and t.setting_value='Puffin burrows' join submissions s on s.submission_id=p.submission_id where s.context_id=${c.id}`).concat(K.rows(`select count(*) from dois where context_id=${c.id}`)));
    },

    // ============================================================================================ pubset {OJS}
    async pubset(K) {
        const c = await K.context('ps', {onlineIssn: ISSN}); const S = await K.session(c.m, c); const {page} = S; const P = S.p; const F = () => page.locator('#pubmedSettingsForm');
        const type = async (t, caret) => { await P.box().click(); await P.box().press('End'); await P.box().pressSequentially(t); if (caret === 'out') await P.box().press('Tab'); await sleep(300); };
        const toArticles = async (yes) => { S.accept = yes; const n = S.asked.length; await P.tab('Export Articles').click(); await sleep(1200); S.accept = true; return {asked: S.asked.slice(n), tabs: await S.tabs()}; };
        const cancel = () => F().getByRole('link', {name: 'Cancel', exact: true}).or(F().getByRole('button', {name: 'Cancel', exact: true})).click();
        const sideTools = async () => { await S.nav().getByRole('link', {name: 'Tools', exact: true}).first().click(); };
        try {
            await S.step('opened', async () => { await S.openTools(c); await page.getByRole('link', {name: 'PubMed XML Export Plugin', exact: true}).click(); await P.box().waitFor({timeout: T}); await S.settle(); await S.snap('opened'); await loc(page, 'PubMed: "NLM Title Abbreviation"', P.box());
                const a = F().locator('a', {hasText: 'NLM Catalog'}).first(); return {tabs: await S.tabs(), box: await P.value(), maxlength: await P.box().getAttribute('maxlength'), type: await P.box().getAttribute('type'), name: await P.box().evaluate((e) => e.labels[0] && e.labels[0].innerText.trim()), text: flat(await F().innerText(), 700), link: {text: await a.innerText(), href: await a.getAttribute('href'), target: await a.getAttribute('target')}, marked: await F().locator('.req, [aria-required=true], [required]').count(), buttons: [...(await F().locator('button').allInnerTexts()), ...(await F().locator('.formButtons a, a.cancelButton').allInnerTexts())].map((x) => flat(x, 30))}; });
            await S.step('catalogLink', async () => { await P.open(c); await S.context.route(/nlm\.nih\.gov/, (r) => r.fulfill({contentType: 'text/html', body: '<p>answered in the browser</p>'})); await F().locator('a', {hasText: 'NLM Catalog'}).first().click(); await sleep(1500); return {here: page.url().slice(0, 80), pages: S.context.pages().length}; });
            await S.step('typed105', async () => { await P.open(c); await type('Ab3'.repeat(35)); const v = await P.value(); await S.snap('typed105'); return v.length; });
            for (const caret of ['in', 'out']) await S.step(`tab, caret ${caret}`, async () => { await P.open(c); await type(`unsaved-${caret}`, caret); const o = {cancel: await toArticles(false), stays: await P.value()}; await S.snap(`tab-${caret}-stay`); o.ok = await toArticles(true); await S.snap(`tab-${caret}-ok`); const n = S.asked.length; await P.tab('Settings').click(); await S.settle(600); o.back = {box: await P.value(), asked: S.asked.slice(n), tabs: await S.tabs()}; o.again = await toArticles(true); await P.open(c); o.reloaded = await P.value(); return o; });
            await S.step('tab, issues', async () => { await P.open(c); await type('to-issues', 'in'); S.accept = false; const n = S.asked.length; await P.tab('Export Issues').click(); await sleep(1000); S.accept = true; return {asked: S.asked.slice(n), tabs: await S.tabs()}; });
            await S.step('tab, unchanged', async () => { await P.open(c); return toArticles(false); });
            for (const caret of ['in', 'out']) await S.step(`cancel, caret ${caret}`, async () => { await P.open(c); await type(`typed-${caret}`, caret); const posts = []; const h = (r) => { if (r.method() === 'POST') posts.push(rel(r.url()).slice(-60)); }; page.on('request', h); const n = S.asked.length; await cancel(); await sleep(1500); page.off('request', h); const s = await S.snap(`cancel-${caret}`); const o = {box: await P.value(), asked: S.asked.slice(n), notices: s.said, posts, tabs: await S.tabs()}; o.thenArticles = await toArticles(false); await P.tab('Settings').click(); await S.settle(600); o.back = await P.value(); await P.open(c); o.reloaded = await P.value(); return o; });
            for (const [k, leave] of [['side menu', async () => { await sideTools(); await page.waitForURL(/management\/tools/, {timeout: T}); }], ['trail', async () => { await page.locator('.app__breadcrumbs').getByRole('link', {name: 'Tools', exact: true}).click(); await page.waitForURL(/management\/tools/, {timeout: T}); }], ['reload', () => page.reload()], ['address', () => page.goto(S.cu(c, '/management/tools'))]]) for (const caret of ['in', 'out']) await S.step(`leave by ${k}, caret ${caret}`, async () => { await P.open(c); await type('left-behind', caret); const n = S.asked.length; await leave(); await S.settle(); const o = {asked: S.asked.slice(n), url: rel(page.url())}; await P.open(c); o.reopened = await P.value(); return o; });
            await S.step('leave, stay', async () => { await P.open(c); await type('kept', 'in'); S.unload = 'stay'; const n = S.asked.length; await sideTools(); await sleep(2500); S.unload = 'leave'; return {asked: S.asked.slice(n), url: rel(page.url()), box: await P.value()}; });
            await S.step('leave after Cancel', async () => { await P.open(c); await type('typed', 'out'); await cancel(); await sleep(600); const n = S.asked.length; await sideTools(); await page.waitForURL(/management\/tools/, {timeout: T}); return {asked: S.asked.slice(n)}; });
            await S.step('browser Back', async () => { await S.openTools(c); await page.getByRole('link', {name: 'PubMed XML Export Plugin', exact: true}).click(); await P.box().waitFor({timeout: T}); await S.settle(); await type('before-back', 'out'); const n = S.asked.length; await page.goBack(); await S.settle(); const o = {asked: S.asked.slice(n), url: rel(page.url())}; await page.goForward(); await P.box().waitFor({timeout: T}).catch(() => {}); await S.settle(600); o.forward = await P.value(); return o; });
            const saveAs = (k, v) => S.step(`save ${k}`, async () => { await P.open(c); await P.box().fill(v); const o = await P.save(); const n = S.asked.length; o.thenArticles = await toArticles(false); o.askedAfterSave = S.asked.slice(n); await P.open(c); o.reloaded = await P.value(); return o; });
            await saveAs('untouched empty', ''); await saveAs('abbreviation', 'J Pub Knowl'); await saveAs('100', 'N'.repeat(100)); await saveAs('markup', 'Ann. Müller & "Sons" <b>x</b>'); await saveAs('empty again', '');
            await S.step('Enter in the box', async () => { await P.open(c); await P.box().fill('By Enter'); const w = page.waitForResponse((r) => r.request().method() === 'POST' && /verb=save/.test(r.url()), {timeout: 6000}).catch(() => null); await P.box().press('Enter'); const r = await w; await S.settle(700); const s = await S.snap('enter'); await P.open(c); return {answer: r && r.status(), notices: s.said, reloaded: await P.value()}; });
            await S.step('another journal', async () => K.rows(`select count(*) from plugin_settings where plugin_name='pubmedexportplugin' and setting_name='nlmTitle' and context_id=${c.id}`));
        } finally { await S.close(); }
    },

    // ============================================================================================ publist {OJS}
    async publist(K, app) {
        const c = await K.context('li', {onlineIssn: ISSN, issues: [{...I1, published: true}]}); const ids = [];
        for (let i = 1; i <= 97; i++) ids.push((await K.sub(c, `w${i}`, `Wombat survey ${String(i).padStart(3, '0')}`)).id);
        const dr = await K.sub(c, 'dr', 'Draft vole notes', {submitted: false}); const dc = await K.sub(c, 'dc', 'Declined ibex note', {decisions: ['initialDecline']}); const ok = await K.sub(c, 'ok', 'Okapi field notes'); const ax = await K.sub(c, 'ax', 'Axolotl limb memory', {published: true, issue: I1}); // 101
        const S = await K.session(c.m, c); const {page} = S; const P = S.p; const search = () => P.art().locator('input[type=search]').first(); const sel = () => P.art().locator('button').filter({hasText: /^\s*Select (All|None)\s*$/}).first(); const pg = async (n) => { await P.art().locator('.pkpPagination').getByRole('button', {name: new RegExp(`(Go to Page|Page) ${n}$|^${n}$`)}).first().click(); await S.settle(900); };
        try {
            await S.step('opened', async () => { await P.articles(c); const r = await P.read(); await S.snap('list'); return r; });
            await S.step('select all', async () => { await sel().click(); await sleep(400); const a = await P.read(); await sel().click(); await sleep(400); const b = await P.read(); return {once: [a.ticked, a.buttons], twice: [b.ticked, b.buttons]}; });
            await S.step('two pages', async () => { await P.articles(c); await P.tick(ax.id); await pg(2); const p2 = await P.read(); await S.snap('page2'); const id2 = await P.art().locator('.listPanel__item input[type=checkbox]').first().getAttribute('value'); const o = {page2: p2}; await sel().click(); await sleep(400); o.all2 = (await P.read()).ticked; await sel().click().catch(() => {}); await sleep(300); await P.art().locator(`input[type=checkbox][value="${id2}"]`).check().catch(() => {}); o.exported = await P.exportArticles('two-pages'); return o; });
            await S.step('filters', async () => { await P.articles(c); await P.art().getByRole('button', {name: 'Filters', exact: true}).first().click(); await S.settle(600); await S.snap('filters'); return flat(await P.art().locator('.listPanel__sidebar, .pkpListPanel__sidebar').first().innerText().catch(() => null), 700); });
            await S.step('View', async () => { const o = {}; for (const s of [ok, dr]) { await P.articles(c); await search().pressSequentially(s.title.split(' ')[1]); await S.settle(1500); const a = P.art().locator('.listPanel__item').filter({hasText: s.title}).getByRole('link', {name: /View/}).first(); await a.click(); await page.waitForURL((u) => !/importexport/.test(String(u)), {timeout: T}).catch(() => {}); await S.settle(1500); await S.snap(`view-${s.id === ok.id ? 'ok' : 'draft'}`); o[s.title] = {url: rel(page.url()).replace(/\d+/g, 'n'), head: flat(await page.getByRole('dialog').first().innerText({timeout: 3000}).catch(() => page.locator('h1').first().innerText()), 120)}; } return o; });
            // the search box: no Enter; Enter once narrowed; Enter at once; Enter with a tick; Enter in an empty box
            const enter = (k, {text, wait, tick, press = true}) => S.step(`search ${k}`, async () => { await P.articles(c); if (tick) await P.tick(ax.id); if (text) await search().pressSequentially(text); if (wait) await S.settle(wait); const before = await P.read().catch(() => null); if (!press) { await S.snap(`search-${k}`); return before; } const r = await P.after(`search-${k.replace(/\W+/g, '-')}`, () => search().press('Enter'), {wait: 4000}); await S.settle(1200); const at = await P.read().catch(() => null); return {before: before && {n: before.n, search: before.search}, press: r, after: at && {n: at.n, search: at.search, ticked: at.ticked, items: at.items.slice(0, 3)}}; });
            await enter('typed only', {text: 'okapi', wait: 1800, press: false}); await enter('Enter once narrowed', {text: 'okapi', wait: 1800}); await enter('Enter at once', {text: 'okapi'}); await enter('Enter at once, one ticked', {text: 'okapi', tick: true}); await enter('Enter in the empty box', {wait: 300}); await enter('nothing found', {text: 'zzzz', wait: 1800, press: false}); await enter('Enter after nothing found', {text: 'zzzz', wait: 1800});
            await S.step('ticked, then searched', async () => { await P.articles(c); await P.tick(ax.id); await search().pressSequentially('okapi'); await S.settle(1800); const o = {list: await P.read()}; await P.tick(ok.id); o.exported = await P.exportArticles('ticked-then-searched'); return o; });
        } finally { await S.close(); }
        const e = await K.context('em', {users: ['m', 'e', 'a']}); const E = await K.session(`${e.t}e`, e); try { await E.step('no submission', async () => { await E.p.articles(e); const r = await E.p.read(); await E.snap('empty-articles'); await E.p.issues(); const i = {rows: await E.p.issueRows(), text: flat(await E.p.iss().innerText(), 200)}; await E.snap('empty-issues'); return {articles: r, issues: i, pressed: await E.p.exportIssues('empty-issues-pressed')}; }); } finally { await E.close(); }
    },

    // ============================================================================================ pubissn {OJS}
    async pubissn(K) {
        const c = await K.context('is', {publisherInstitution: 'Bow Press', issues: [{...I1, published: true}]}); const ax = await K.sub(c, 'ax', 'Axolotl limb memory', {published: true, issue: I1}), bi = await K.sub(c, 'bi', 'Bison horn growth', {published: true, issue: I1}), ok = await K.sub(c, 'ok', 'Okapi field notes');
        const S = await K.session(c.m, c); const {page} = S; const P = S.p;
        const masthead = async (v) => { const o = {}; await S.go(S.cu(c, '/management/settings/context#masthead')); await page.locator('[id="masthead-onlineIssn-control"]').waitFor({timeout: T}); await S.settle(600); for (const [k, x] of Object.entries(v)) await page.locator(`[id="masthead-${k}-control"]`).fill(x); const f = page.locator('form').filter({has: page.locator('[id="masthead-onlineIssn-control"]')}).first(); const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); o.answer = (await w).status(); await S.settle(600); const s = await S.snap('masthead'); o.notices = s.said; o.labels = await f.locator('label').filter({hasText: 'ISSN'}).allInnerTexts(); return o; };
        const both = async (k) => { const o = {}; await P.articles(c); await P.tick(ax.id); o.articles = await P.exportArticles(`${k}-articles`); await P.issues(c); await P.tickIssue(N1); o.issues = await P.exportIssues(`${k}-issues`); return o; };
        const cli = (k, ...more) => { const f = outFile(`pubissn-cli-${k}.xml`); fs.rmSync(f, {force: true}); const r = K.cli(['PubMedExportPlugin', f, c.t, ...more.map(String)]); return {...r, stdout: r.stdout.slice(0, 6).concat(r.stdout.slice(-1)), file: fs.existsSync(f) ? K.pubmed(fs.readFileSync(f, 'utf8')) : null}; };
        try {
            await S.step('no ISSN', () => both('none')); K.fact('no ISSN, command line', cli('none', 'articles', ax.id));
            await S.step('the page has no way back', async () => { await P.articles(c); await P.tick(ax.id); await P.exportArticles('way-back'); await page.goBack(); await S.settle(900); return {url: rel(page.url()), tabs: await S.tabs(), box: await P.value()}; });
            await S.step('Online ISSN saved', async () => ({saved: await masthead({onlineIssn: ISSN}), ...(await both('online'))}));
            await S.step('Print ISSN alone', async () => ({saved: await masthead({onlineIssn: '', printIssn: ISSN2}), ...(await both('print'))}));
            await S.step('both ISSNs', async () => ({saved: await masthead({onlineIssn: ISSN}), ...(await both('both'))}));
            await S.step('nothing ticked', async () => { const o = {}; await P.articles(c); o.articles = await P.exportArticles('nothing-articles'); await P.issues(c); o.issues = await P.exportIssues('nothing-issues'); return o; });
            await S.step('two ticked', async () => { await P.articles(c); await P.tick(ax.id, bi.id); return P.exportArticles('two'); });
            await S.step('Select All, one not published', async () => { await P.articles(c); await P.art().locator('button').filter({hasText: /^\s*Select All\s*$/}).first().click(); await sleep(300); return P.exportArticles('all'); });
            await S.step('not published', async () => { await P.articles(c); await P.tick(ok.id); return P.exportArticles('submitted'); });
            const abbr = (k, v) => S.step(`abbreviation ${k}`, async () => { const o = {}; await P.open(c); if (v !== null) { await P.box().fill(v); o.save = await P.save(); } const r = await both(`abbr-${k}`); o.articles = r.articles.file && r.articles.file.journal; o.issues = r.issues.file && r.issues.file.journal; o.cli = (cli(`abbr-${k}`, 'articles', ax.id).file || {}).journal; return o; });
            await abbr('never saved', null); await abbr('saved', 'J Pub Knowl & Co'); await abbr('spaces', '   '); await abbr('saved empty', '');
        } finally { await S.close(); }
    },

    // ============================================================================================ pubmeta {OJS}
    async pubmeta(K, app) {
        const c = await K.context('me', {context: {name: {en: 'Shore Notes', fr_CA: 'Notes du rivage'}, acronym: {en: 'SN', fr_CA: 'SN'}, contactName: 'Pat Principal', contactEmail: 'pat@mail.test', supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']}, onlineIssn: ISSN, requireAuthorCompetingInterests: true, issues: [{...I1, published: true}]});
        const S = await K.session(c.m, c); const {page} = S; const P = S.p; const pub = {published: true, issue: I1}; const mail = (k) => `${c.t}${k}@mail.test`; const A = {};
        const ready = {files: [{file: 'article.pdf'}], decisions: ['skipExternalReview', 'sendToProduction']}; const {PublishScreen} = require(path.join(app.suiteDir, 'pages', 'PublishSchedulePages.js')); const W = new PublishScreen(page, c.t);
        try {
            A.full = await K.sub(c, 'fu', 'Axolotl limb memory', {...ready, copyrightHolder: 'Example Society', copyrightYear: 2019, author: {competingInterests: '<p>Fees from <strong>Acme &amp; Sons</strong>.</p><p>Board member of the Society.</p>'}, keywords: ['limbs']});
            // two more contributors on the screens: Ben with a statement, Chen without one (added while the journal does not ask for it, which hides the box), then published
            await S.step('contributors', async () => {
                const C = require('../../U41-stable-3_5_0/K2/lib.js').make(app, 'pubmeta'); const V = await C.session(c.m, c); const o = {};
                try {
                    await V.list({c, id: A.full.id}); await V.put(null, {given: 'Ben', family: 'Okafor', email: mail('bo'), country: 'CA', role: 'Author', ci: 'Adviser to Bay Seafoods.'});
                    sql(app, `delete from journal_settings where journal_id=${c.id} and setting_name='requireAuthorCompetingInterests'`);
                    await V.list({c, id: A.full.id}); const d = await V.add(); o.boxWhileNotAsked = await d.locator('#contributor-competingInterests-control-en_ifr').count(); await V.fill(d, {given: 'Chen', family: 'Wu', email: mail('cw'), country: 'CA', role: 'Author'}); o.chen = (await V.save()).open; o.rows = await V.rows();
                } finally { await V.close(); }
                await W.gotoEditorial(A.full.id); await W.openIssuePage(); await W.pressPublishAndPickIssue(N1); o.window = flat(await W.publishWindow().innerText(), 300); await W.confirmPublishing('Publish'); return o;
            });
            A.plain = await K.sub(c, 'pl', 'Bison horn growth', pub);
            A.other = await K.sub(c, 'ot', 'Caracal den survey', {...pub, author: {competingInterests: {fr_CA: 'Honoraires.'}}});
            A.french = await K.sub(c, 'fr', 'x', {...pub, locale: 'fr_CA', title: {fr_CA: 'Chant du huard'}, abstract: {fr_CA: 'Un chant.'}, copyrightHolder: {fr_CA: 'Société exemple'}, copyrightYear: 2020, author: {competingInterests: {fr_CA: 'Honoraires.'}}});
            A.holder = await K.sub(c, 'ho', 'Dunlin wader counts', {datePublished: '2025-03-04', copyrightHolder: 'Example Society'}); A.year = await K.sub(c, 'ye', 'Egret nest notes', {datePublished: '2025-03-04', copyrightYear: 2018}); A.none = await K.sub(c, 'no', 'Finch song notes', {datePublished: '2025-03-04'});
            const stored = () => K.rows(`select s.submission_id || ' ' || setting_name || ' ' || coalesce(nullif(x.locale,''),'-') || ' ' || coalesce(setting_value,'') from publication_settings x join publications p using (publication_id) join submissions s on s.submission_id=p.submission_id where s.context_id=${c.id} and setting_name in ('copyrightHolder','copyrightYear') order by 1`);
            K.fact('stored', stored());
            for (const [k, s] of Object.entries(A)) await S.step(`article ${k}`, async () => { await P.articles(c); await P.tick(s.id); const r = await P.exportArticles(`one-${k}`); const x = r.file || (r.page && r.page.xml); return {post: r.post, name: r.name, copyright: x && x.copyright, coi: x && x.coi, titles: x && x.titles, journal: x && x.journal, authors: x && x.authors, objects: x && x.objects, order: x && x.order, errors: r.page && r.page.errors}; });
            // "Author" as the journal's Copyright Holder (Settings › Distribution › "License"), then an English and a French article published
            await S.step('License "Author"', async () => { await S.go(S.cu(c, '/management/settings/distribution#license')); const f = page.locator('form').filter({has: page.locator('input[name="copyrightHolderType"]')}).first(); await f.locator('input[name="copyrightHolderType"][value="author"]').check(); const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; await S.settle(600); const s = await S.snap('license'); return {answer: r.status(), notices: s.said}; });
            A.enAuthor = await K.sub(c, 'ea', 'Gannet dives', pub); A.frAuthor = await K.sub(c, 'fa', 'x', {...pub, locale: 'fr_CA', title: {fr_CA: 'Nid du macareux'}, abstract: {fr_CA: 'Un nid.'}}); K.fact('storedAuthor', stored().filter((l) => l.startsWith(`${A.enAuthor.id} `) || l.startsWith(`${A.frAuthor.id} `)));
            for (const k of ['enAuthor', 'frAuthor']) await S.step(`article ${k}`, async () => { await P.articles(c); await P.tick(A[k].id); const r = await P.exportArticles(`one-${k}`); const x = r.file || (r.page && r.page.xml); return {post: r.post, copyright: x && x.copyright, titles: x && x.titles, journal: x && x.journal, errors: r.page && r.page.errors}; });
            await S.step('Export Issues, the same articles', async () => { await P.issues(c); await P.tickIssue(N1); const r = await P.exportIssues('issue'); return r.file || r.page; });
            const f = outFile('pubmeta-cli.xml'); fs.rmSync(f, {force: true}); const r = K.cli(['PubMedExportPlugin', f, c.t, 'articles', String(A.full.id), String(A.french.id)]); K.fact('command line', {...r, file: fs.existsSync(f) ? K.pubmed(fs.readFileSync(f, 'utf8')) : null});
        } finally { await S.close(); }
    },

    // ============================================================================================ pubissue {OJS}
    async pubissue(K, app) {
        const c = await K.context('iu', {onlineIssn: ISSN, sections: [{abbrev: 'ART', title: 'Articles'}, {abbrev: 'REV', title: 'Reviews'}], issues: [{...I1, published: true}, {volume: 7, number: '2', year: 2026}, {volume: 7, number: '3', year: 2026, datePublished: '2027-11-05'}, {volume: 7, number: '4', year: 2026}, {volume: 7, number: '5', year: 2026}]});
        const at = (n) => ({volume: 7, number: String(n), year: n === 1 ? 2025 : 2026}); const A = {}; const ready = {files: [{file: 'article.pdf'}], decisions: ['skipExternalReview', 'sendToProduction']};
        A.ax = await K.sub(c, 'ax', 'Axolotl limb memory', {published: true, issue: at(1), section: 'ART'}); A.bi = await K.sub(c, 'bi', 'Bison horn growth', {published: true, issue: at(1), section: 'REV'});
        A.ca = await K.sub(c, 'ca', 'Caracal den survey', {...ready, section: 'ART'}); A.du = await K.sub(c, 'du', 'Dunlin wader counts', {published: true, issue: at(3)}); A.eg = await K.sub(c, 'eg', 'Egret nest notes', {...ready}); A.fi = await K.sub(c, 'fi', 'Finch song notes', {...ready}); A.ok = await K.sub(c, 'ok', 'Okapi field notes');
        const S = await K.session(c.m, c); const {page} = S; const P = S.p; const {PublishScreen} = require(path.join(app.suiteDir, 'pages', 'PublishSchedulePages.js')); const W = new PublishScreen(page, c.t);
        const state = () => K.rows(`select s.submission_id || ' status ' || s.status || ' issue ' || coalesce((select setting_value from publication_settings x where x.publication_id=p.publication_id and setting_name='issueId'), coalesce(p.issue_id::text,'-')) || ' date ' || coalesce(p.date_published::text,'none') from submissions s join publications p on p.publication_id=s.current_publication_id where s.context_id=${c.id} order by 1`.replace("(select setting_value from publication_settings x where x.publication_id=p.publication_id and setting_name='issueId')", 'null'));
        const schedule = async (id, label, {date, publish = true} = {}) => { await W.gotoEditorial(id); await W.openIssuePage(); const boxes = {date: await W.entryBox('datePublished').inputValue().catch(() => null)}; if (date) await W.saveEntry('datePublished', date); if (!publish) { await W.assignIssueOnPage('Assign to Issue', label); await S.settle(800); await S.snap(`assigned-${id}`); return boxes; } await W.pressPublishAndPickIssue(label); boxes.window = flat(await W.publishWindow().innerText(), 300); await W.confirmPublishing('Schedule For Publication'); await S.settle(800); await S.snap(`scheduled-${id}`); return boxes; };
        try {
            await S.step('Caracal scheduled in No. 2, no date', () => schedule(A.ca.id, N2));
            await S.step('Egret scheduled in No. 4, dated', () => schedule(A.eg.id, N4, {date: '2027-11-09'}));
            await S.step('Finch assigned to No. 2, not scheduled', () => schedule(A.fi.id, N2, {publish: false}));
            K.fact('state', state());
            await S.step('list', async () => { await P.issues(c); await S.snap('issues'); return P.issueRows(); });
            const issue = (k, ...labels) => S.step(`issues ${k}`, async () => { await P.issues(c); await P.tickIssue(...labels); return P.exportIssues(`issue-${k.replace(/\W+/g, '-')}`); });
            await issue('published', N1); await issue('undated article', N2); await issue('undated article, dated issue', N3); await issue('dated article', N4); await issue('no article', 'Vol. 7 No. 5 (2026)'); await issue('published and undated', N1, N2); await issue('published and empty', N1, 'Vol. 7 No. 5 (2026)');
            for (const k of ['ca', 'du', 'eg', 'fi', 'ok']) await S.step(`article ${A[k].title}`, async () => { await P.articles(c); await P.tick(A[k].id); return P.exportArticles(`article-${k}`); });
            await S.step('two, one undated', async () => { await P.articles(c); await P.tick(A.ax.id, A.ca.id); return P.exportArticles('article-mixed'); });
            await S.step('issue link', async () => { await P.issues(c); const a = P.iss().locator('tr.gridRow').filter({hasText: N1}).locator('a').first(); if (!(await a.count())) return 'no link'; await a.click(); await S.settle(1500); const d = page.getByRole('dialog').last(); await S.snap('issue-window'); return {heading: flat(await d.getAttribute('aria-label').catch(() => null)) || null, text: flat(await d.innerText().catch(() => null), 200)}; });
        } finally { await S.close(); }
    },

    // ============================================================================================ pubcli {OJS}
    async pubcli(K, app) {
        const c = await K.context('cl', {onlineIssn: ISSN, issues: [{...I1, published: true}, {volume: 7, number: '2', year: 2026}]}); const ax = await K.sub(c, 'ax', 'Axolotl limb memory', {published: true, issue: I1}), bi = await K.sub(c, 'bi', 'Bison horn growth', {published: true, issue: I1}), ca = await K.sub(c, 'ca', 'Caracal den survey', {published: true, issue: {volume: 7, number: '2', year: 2026}});
        const ids = K.rows(`select issue_id || '|' || number from issues where journal_id=${c.id} order by issue_id`).map((l) => l.split('|')); const i1 = ids.find((x) => x[1] === '1')[0], i2 = ids.find((x) => x[1] === '2')[0]; const other = K.rows(`select submission_id from submissions where context_id<>${c.id} and status=3 order by 1 limit 1`)[0]; // read, never written
        const run = (k, ...args) => { const f = outFile(`pubcli-${k.replace(/\W+/g, '-')}.xml`); fs.rmSync(f, {force: true}); const r = K.cli(['PubMedExportPlugin', f, ...args.map(String)]); const o = {args: args.map((a) => (String(a) === c.t ? '{path}' : a)), ...r, stdout: r.stdout.length > 14 ? [...r.stdout.slice(0, 10), '…', ...r.stdout.slice(-2)] : r.stdout, wrote: fs.existsSync(f) ? K.pubmed(fs.readFileSync(f, 'utf8')) : 'no file'}; K.fact(k, o); return f; };
        const f2 = run('two articles', c.t, 'articles', ax.id, bi.id); run('one article', c.t, 'articles', ax.id); run('undated article', c.t, 'articles', ca.id); run('articles, no number', c.t, 'articles'); run('unknown article', c.t, 'articles', 999999); run("another journal's article", c.t, 'articles', other); run('one known, one unknown', c.t, 'articles', ax.id, 999999);
        run('issue published', c.t, 'issue', i1); run('issue unpublished', c.t, 'issue', i2); run('issue unknown', c.t, 'issue', 999999); run('issue, no number', c.t, 'issue'); run('issues', c.t, 'issues', i1); run('no word', c.t); run('unknown journal', 'nosuchjournal', 'articles', ax.id);
        K.fact('nothing at all', K.cli(['PubMedExportPlugin']));
        const S = await K.session(c.m, c); const P = S.p;
        try {
            await S.step('the same two on screen', async () => { await P.articles(c); await P.tick(ax.id, bi.id); const r = await P.exportArticles('two'); const strip = (x) => x.replace(/\s+/g, ' '); return {name: r.name, sameBytes: strip(fs.readFileSync(outFile('pubcli-two.xml'), 'utf8')) === strip(fs.readFileSync(f2, 'utf8')), file: r.file}; });
            await S.step('the issue on screen', async () => { await P.issues(c); await P.tickIssue(N1); return P.exportIssues('issue'); });
        } finally { await S.close(); }
    },
};

forEachApp(async (app) => {
    const todo = PARTS[app.name].filter((p) => !asked || asked.includes(p));
    for (const part of todo) {
        const K = make(app, part); const {isOJS, isOMP, isOPS} = K;
        console.log(`[k1 ${RUN} ${app.name}] == part ${part}`);
        try { await RUNS[part](K, app, {isOJS, isOMP, isOPS}); } catch (e) { K.fact('PART', {FAILED: flat(e.stack || e.message, 900)}); console.log(`[k1 ${RUN} ${app.name}] part ${part} FAILED`); }
    }
});
