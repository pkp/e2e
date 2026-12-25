// U10 on stable-3_5_0, claim check, chunk K2: another theme (Rule 4 and 4a, 4b; register A23, A25, A26, A30; note td43).
// lib.js builds the packages: themes of our own, children of "Default Theme", each with its own home page, one field of its
// own and a lighter shade worked out of the header's colour.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U10-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 \
//     bin/app-lock.sh exclusive ojs -- node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K2/theme.js
//   (omp, ops alike; then PROBE_RUN=s2; about 12 minutes an app)
//   PART=cycles,again,retick,two,colour,other,site,delete (default all)   REPS=5 (cycles)
//     cycles  td43: a newly installed theme chosen, REPS times, each a theme of its own, back to "Default Theme" between;
//             the home page at once, 10 s and 1 minute later, in a fresh browser and signed in
//     again   an earlier theme chosen a second time
//     retick  the theme in use unticked, the home page opened, the theme ticked again; then "Delete Template Cache"
//     two     two journals on one theme, unticked and ticked again in the second, both home pages read at each step
//     colour  A30: colours stored through the REST API under the shade theme, and "Save" with a readable colour
//     other   A26: "Default Theme" unticked while the journal uses it and another theme is ticked
//     site    the same on Administration > Site Settings
//     delete  A23: the theme in use deleted; "Save" with nothing chosen; "Default Theme" chosen
// Runs on an installation of the script's own (ownServer), since themes are the site's; the packages' folders land in the
// checkout's plugins/themes, which every fleet of the app shares, hence the lock `exclusive`: the script deletes them on the
// Plugins list, and `finally` removes what is left. The last act is a "Theme" save, which empties the shared folder of
// compiled style sheets. No assertions: facts in facts-theme-<run>-<app>.json.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {forEachApp, launch, signIn, signOut, record, idle, tag, apiAs, sql, outDir, ownServer, note, loc} = require('../../../probe');
const {T, sleep, flat, rel, ctxUrl, snap, openTab, formFields, themeNames, buildTheme, themeFolder} = require('./lib');

const PARTS = (process.env.PART || 'cycles,again,retick,two,colour,other,site,delete').split(',');
const on = (p) => PARTS.includes(p);
const RUN = process.env.PROBE_RUN || 's1';
const REPS = Number(process.env.REPS || 5);

forEachApp(async (app) => {
    const {WebsitePluginsPage, SitePluginsPage} = require('../../../pages/PluginsPages.js');
    const {SiteSettingsPage} = require('../../../pages/SiteSettingsPages.js');
    const root = path.resolve(app.root);
    const fact = (k, v) => { record('facts-theme', {[k]: v}, {merge: true}); console.log(`[theme ${app.name} ${RUN}] ${k}: ${JSON.stringify(v).slice(0, 1800)}`); };
    const t = tag('u10sk2'); const H = `${t}h`; const mgr = `${H}m`;
    const seeded = await app.api.createContext({tag: H, context: {name: `K2 Themed ${RUN}`, acronym: 'K2H'}, users: [{username: mgr, roles: ['manager'], givenName: 'Mona', familyName: 'Manager'}]});
    const id = seeded.contextId;
    const H2 = `${t}i`; if (on('two')) await app.api.createContext({tag: H2, context: {name: `K2 Second ${RUN}`, acronym: 'K2I'}, users: [{username: `${H2}m`, roles: ['manager'], givenName: 'Nora', familyName: 'Manager'}]});
    const products = Array.from({length: REPS + 1}, (_, i) => `${t}${'abcdefgjkl'[i]}`.replace(/[^a-z0-9]/g, ''));
    const both = `${t}z`; if (on('two')) products.push(both);
    const git = () => { try { return execFileSync('git', ['-C', root, 'status', '--porcelain', '--', 'plugins']).toString().trim(); } catch (e) { return flat(e.message, 80); } };
    fact('start', {H, id, products, git: git()});
    const own = await ownServer(app); const me = own.app;
    const mgrB = await launch(me), visB = await launch(me); const page = mgrB.page, vis = visB.page;
    const dialogs = []; page.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); await d.accept().catch(() => {}); });
    const step = async (name, fn) => { const o = {}; try { await fn(o); } catch (e) { o.ERR = flat(e.stack || e.message, 700); await snap(page, `t-err-${name}`).catch(() => {}); } fact(name, o); };
    const as = async (user, site = false) => { await signOut(page).catch(() => {}); await signIn(page, user, site ? {} : {contextPath: H}); await idle(page); };
    const stored = () => sql(me, `SELECT setting_value FROM ${me.contextTables.settings} WHERE ${me.contextTables.id}=${id} AND setting_name='themePluginPath'`);
    const plugins = async (c = H) => { const p = new WebsitePluginsPage(page, c); await p.goto(); return p.list; };
    const tick = async (pid, c = H) => { const l = await plugins(c); await l.tick(pid); };
    const untick = async (pid, c = H) => { const l = await plugins(c); await l.pressTicked(pid); await l.confirmDisable(pid); };
    const install = async (product) => {
        const l = await plugins(); const w = await l.openUpload(); await w.chooseFile(buildTheme(outDir(), {appName: app.name, appRoot: root, product})); const r = await w.save(); await idle(page);
        const f = themeFolder(root, product); return {status: r.status(), folder: !!f, filesDated: f && fs.statSync(path.join(f, 'version.xml')).mtime.toISOString()};
    };
    const remove = async (product) => { const l = await plugins(); await l.openDelete(themeNames(product).id); const r = await l.confirmDelete(); await idle(page); return {status: r.status(), folder: !!themeFolder(root, product)}; };

    /** The home page: the theme's own line, the application's page, the sheets and how each answered. */
    const read = async (p, address, name) => {
        const css = []; const onR = (r) => { if (/css\?name=|\.css/.test(r.url())) css.push(`${r.status()} ${rel(r.url()).replace(/^\/index\.php/, '').slice(0, 90)}`); };
        p.on('response', onR); let status = null; try { const r = await p.goto(address); status = r && r.status(); } catch (e) { status = flat(e.message, 100); } await idle(p).catch(() => {}); p.off('response', onR);
        const o = await p.evaluate(() => { const h = document.querySelector('.pkp_structure_head'); const cs = h && getComputedStyle(h); const m = document.querySelector('[id$="-marker"]'); const n = document.querySelector('.pkp_site_name a'); return {own: m ? m.innerText : null, usual: !!document.querySelector('.page_index_journal, .page_homepage, .page_index_server'), head: cs && {bg: cs.backgroundColor, line: `${cs.borderBottomWidth} ${cs.borderBottomColor}`}, name: n && getComputedStyle(n).color, font: getComputedStyle(document.body).fontFamily.split(',')[0], links: document.querySelectorAll('link[rel="stylesheet"]').length, text: document.body.innerText.replace(/\s+/g, ' ').slice(0, 200)}; }).catch((e) => ({error: flat(e.message, 100)}));
        if (name) await snap(p, name, {read: {status, ...o, css}});
        return {status, own: o.own, usual: o.usual, head: o.head, name: o.name, font: o.font, links: o.links, sheet: css.filter((c) => /name=stylesheet/.test(c)), bad: css.filter((c) => !/^(200|304)/.test(c)), ...(o.usual && !o.error ? {} : {text: o.text || o.error})};
    };
    const homeUrl = ctxUrl(me, H, '', 'en');
    const fresh = async (name, address = homeUrl) => { const b = await launch(me); try { return await read(b.page, address, name); } finally { await b.close(); } };
    const short = (r) => `${r.status} ${r.own ? 'OWN' : r.usual ? 'USUAL' : 'NEITHER'} ${r.font} links ${r.links}${r.bad.length ? ' BAD ' + r.bad.join(' ') : ''}`;

    const panelOf = async (site, c = H) => {
        if (site) { const s = new SiteSettingsPage(page); await s.goto(); await s.open('Appearance', 'Theme'); await idle(page); await sleep(600); return page.locator('[role="tabpanel"]#theme').first(); }
        const p = await openTab(page, me, c, 'appearance', 'theme'); await sleep(400); return p;
    };
    /** The "Theme" tab: the list and the fields; with `choose`, that theme chosen (its fields read before the save); with `save`, "Save". */
    const themeTab = async (name, {choose, save = !!choose, site = false, c = H} = {}) => {
        const panel = await panelOf(site, c); const sel = panel.locator('select').first(); const o = {};
        const list = () => sel.evaluate((s) => ({options: [...s.options].map((x) => x.text.trim()), chosen: s.selectedIndex >= 0 ? s.options[s.selectedIndex].text.trim() : null})).catch((e) => flat(e.message, 80));
        const labels = async () => { const f = await formFields(panel); return f.fields ? f.fields.map((x) => flat(x.label, 40)) : f; };
        o.list = await list(); o.fields = await labels(); await snap(page, `${name}-tab`);
        if (choose) { await sel.selectOption({label: choose}); await sleep(600); o.afterChoosing = {list: await list(), fields: await labels()}; await snap(page, `${name}-chosen`); }
        if (save) {
            const w = page.waitForResponse((r) => /\/theme$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
            await panel.getByRole('button', {name: 'Save', exact: true}).first().click(); const r = await w; o.save = r ? r.status() : 'no request'; if (r && r.status() !== 200) { o.body = flat(await r.text().catch(() => ''), 250); o.sent = flat(r.request().postData(), 250); }
            o.saved = await panel.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 4000}).then(() => true).catch(() => false);
            const s = await snap(page, `${name}-saved`); o.notices = s.notices; o.errors = await panel.locator('.pkpFieldError').allInnerTexts().catch(() => []);
        }
        return o;
    };
    const DEFAULT = 'Default Theme'; const DID = 'defaultthemeplugin'; const label = (p) => themeNames(p).display;
    const get = async (p) => { const r = await apiAs(page, 'GET', p); return `${r.status()} ${flat(await r.text(), 220)}`; };
    const last = products[REPS - 1], extra = products[REPS];
    const as2 = async () => { await signOut(page).catch(() => {}); await signIn(page, `${H2}m`, {contextPath: H2}); await idle(page); };
    const clearCache = async () => { await as('admin', true); await page.goto(me.url('/index.php/index/admin')); await idle(page); await page.getByRole('button', {name: 'Delete Template Cache'}).first().click(); await page.waitForLoadState('load').catch(() => {}); await idle(page); await sleep(500); await as(mgr); };

    try {
        await as('admin');
        await step('install', async (o) => { for (const p of products) o[p] = await install(p); await snap(page, 't-installed'); });
        await as(mgr);
        if (on('cycles')) for (let i = 0; i < REPS; i++) await step(`cycle-${i + 1}`, async (o) => {
            const p = products[i]; await tick(themeNames(p).id);
            o.usualBefore = short(await read(vis, homeUrl));
            const c = await themeTab(`t-c${i + 1}`, {choose: label(p)}); o.choose = i ? {save: c.save, saved: c.saved} : c; const t0 = Date.now();
            o.once = short(await read(vis, homeUrl, `t-c${i + 1}-home-0`)); o.signedIn = short(await read(page, homeUrl));
            await sleep(Math.max(0, 10_000 - (Date.now() - t0))); o.after10 = short(await read(vis, homeUrl));
            o.reloadedTab = (await themeTab(`t-c${i + 1}-again`)).list;
            await sleep(Math.max(0, 60_000 - (Date.now() - t0))); o.after60 = short(await read(vis, homeUrl, `t-c${i + 1}-home-60`)); o.freshBrowser = short(await fresh(`t-c${i + 1}-home-fresh`)); o.stored = stored();
            o.about = short(await read(vis, ctxUrl(me, H, '/about', 'en')));
            const b = await themeTab(`t-c${i + 1}-back`, {choose: DEFAULT}); o.back = {fieldsBefore: b.fields, fieldsAfter: b.afterChoosing.fields, save: b.save, saved: b.saved}; o.usualAfter = short(await read(vis, homeUrl));
        });
        const ready = async (p) => { const l = await plugins(); if (!(await l.box(themeNames(p).id).isChecked())) await l.tick(themeNames(p).id); };
        if (on('again')) await step('again', async (o) => { const p = products[0]; await ready(p); o.save = (await themeTab('t-again', {choose: label(p)})).save; o.home = short(await read(vis, homeUrl, 't-again-home')); o.back = (await themeTab('t-again-back', {choose: DEFAULT})).save; });
        if (on('retick')) {
            await step('retick-unopened', async (o) => {
                const p = extra, pid = themeNames(p).id; await ready(p); o.save = (await themeTab('t-r1', {choose: label(p)})).save;
                await untick(pid); o.off = short(await read(vis, homeUrl, 't-r1-home-off')); o.get = await get(`contexts/${id}/theme`); o.tabOff = await themeTab('t-r1-off', {save: true}); o.stored = stored();
                await tick(pid); o.onAgain = short(await read(vis, homeUrl, 't-r1-home-on')); await sleep(10_000); o.onAgain10 = short(await fresh('t-r1-home-on-fresh')); o.tab = (await themeTab('t-r1-on')).list;
                o.saveAgain = (await themeTab('t-r1-save-again', {save: true})).save; o.afterSaveAgain = short(await read(vis, homeUrl));
                await as('admin', true); await page.goto(me.url('/index.php/index/admin')); await idle(page); const b = page.getByRole('button', {name: /Template Cache/}).first(); await loc(page, 'Administration: "Delete Template Cache"', b); o.button = flat(await b.innerText(), 60); await b.click(); await page.waitForLoadState('load').catch(() => {}); await idle(page); await sleep(500);
                o.afterCache = short(await read(vis, homeUrl, 't-r1-home-cache')); await as(mgr);
            });
            await step('retick-opened', async (o) => {
                const p = extra, pid = themeNames(p).id; o.before = short(await read(vis, homeUrl)); await untick(pid); o.off = short(await read(vis, homeUrl, 't-r2-home-off')); o.offText = (await fresh('t-r2-home-off-fresh')).text;
                await tick(pid); o.on = short(await read(vis, homeUrl, 't-r2-home-on')); o.back = (await themeTab('t-r2-back', {choose: DEFAULT})).save;
            });
        }
        if (on('two')) {
            await step('two-journals', async (o) => {
                const pid = themeNames(both).id, home2 = ctxUrl(me, H2, '', 'en'); await tick(pid); o.save = (await themeTab('t-two', {choose: label(both)})).save; o.first = short(await fresh(null)); await as2(); await tick(pid, H2); o.save2 = (await themeTab('t-two2', {choose: label(both), c: H2})).save; o.second = short(await fresh(null, home2)); o.firstStill = short(await fresh(null));
                await untick(pid, H2); o.secondOff = short(await fresh('t-two2-second-off', home2)); o.firstAfter = short(await fresh('t-two2-first-after')); await tick(pid, H2); o.secondOn = short(await fresh(null, home2)); o.firstEnd = short(await fresh(null));
                await clearCache(); o.cleared = [short(await fresh(null)), short(await fresh(null, home2))]; o.back = (await themeTab('t-two2-back', {choose: DEFAULT})).save;
            });
        }
        if (on('colour')) await step('colour', async (o) => {
            const p = last; await ready(p); o.choose = (await themeTab('t-k', {choose: label(p)})).save; o.plain = await fresh('t-k-home-plain');
            for (const code of ['#8B0000', '#FFFF00', '#fff', '#12', '#12345']) {
                const r = await apiAs(page, 'PUT', `contexts/${id}/theme`, {themePluginPath: p, baseColour: code}); const x = o[code] = {put: `${r.status()} ${flat(await r.text(), 160)}`};
                x.home = await fresh(`t-k-home-${code.slice(1)}`); x.about = short(await fresh(null, ctxUrl(me, H, '/about', 'en')));
            }
            // the same stored code under "Default Theme", then a readable colour saved on the tab
            const r = await apiAs(page, 'PUT', `contexts/${id}/theme`, {themePluginPath: 'default', baseColour: '#12'}); o.underDefault = {put: r.status(), home: await fresh('t-k-home-default-12')};
            await apiAs(page, 'PUT', `contexts/${id}/theme`, {themePluginPath: p, baseColour: '#12'});
            const panel = await panelOf(false); const box = panel.locator('.pkpFormField--color input').first(); o.boxShows = await box.inputValue(); await box.click(); await box.fill('#1E6292'); await box.press('Enter'); await box.blur(); await sleep(300);
            const w = page.waitForResponse((x) => /\/theme$/.test(new URL(x.url()).pathname) && x.request().method() !== 'GET', {timeout: 15_000}).catch(() => null); await panel.getByRole('button', {name: 'Save', exact: true}).first().click(); const s = await w; o.repair = s && s.status(); await idle(page);
            o.repaired = await fresh('t-k-home-repaired'); o.back = (await themeTab('t-k-back', {choose: DEFAULT})).save;
        });
        if (on('other')) await step('other', async (o) => {
            const p = last; await ready(p); await untick(DID); o.untouched = await themeTab('t-o', {save: true}); o.stored0 = stored(); o.homeOff = short(await read(vis, homeUrl, 't-o-home-off'));
            o.choose = await themeTab('t-o-choose', {choose: label(p)}); o.stored = stored(); o.home = short(await read(vis, homeUrl, 't-o-home-chosen')); o.homeText = (await fresh('t-o-home-chosen-fresh')).text;
            await tick(DID); o.homeDefaultTicked = short(await fresh('t-o-home-default-ticked')); o.back = (await themeTab('t-o-back', {choose: DEFAULT})).save; o.homeBack = short(await fresh(null));
        });
        if (on('site')) await step('site', async (o) => {
            const p = last, pid = themeNames(p).id; await as('admin', true); const l = async () => { const s = new SitePluginsPage(page); await s.goto(); return s.list; };
            await (await l()).tick(pid); const x = await l(); await x.pressTicked(DID); await x.confirmDisable(DID); o.get = await get('site/theme');
            o.untouched = await themeTab('t-s', {site: true, save: true}); o.choose = await themeTab('t-s-choose', {site: true, choose: label(p)}); o.getChosen = await get('site/theme');
            o.login = short(await fresh('t-s-login', me.url('/index.php/index/en/login')));
            await (await l()).tick(DID); o.back = (await themeTab('t-s-back', {site: true, choose: DEFAULT})).save; o.loginBack = short(await fresh(null, me.url('/index.php/index/en/login'))); await as(mgr);
        });
        if (on('delete')) await step('delete', async (o) => {
            const p = products[Math.max(0, REPS - 2)]; await ready(p); o.choose = (await themeTab('t-d', {choose: label(p)})).save; o.home = short(await read(vis, homeUrl)); o.getOn = await get(`contexts/${id}/theme`);
            await as('admin'); o.del = await remove(p); o.stored = stored(); o.getAdmin = await get(`contexts/${id}/theme`); await as(mgr); await page.goto(ctxUrl(me, H, '/management/settings/website')); await idle(page); o.getManager = await get(`contexts/${id}/theme`);
            o.homeDeleted = short(await fresh('t-d-home-deleted')); o.untouched = await themeTab('t-d-off', {save: true}); o.back = await themeTab('t-d-back', {choose: DEFAULT}); o.homeBack = short(await fresh('t-d-home-back'));
        });
    } finally {
        await step('clean', async (o) => {
            await as('admin'); for (const p of products) if (themeFolder(root, p)) o[p] = await remove(p).catch((e) => flat(e.message, 200));
            o.last = (await themeTab('t-end', {save: true})).save;
        });
        const left = products.filter((p) => themeFolder(root, p)); left.forEach((p) => fs.rmSync(themeFolder(root, p), {recursive: true, force: true}));
        fact('end', {left, git: git(), dialogs});
        note(`K2 [${app.name}] ${RUN} theme.js: a theme's folder uploaded on an ownServer() lands in the shared checkout; compiled pages are \`cache/t_compile\`, named by template and theme, shared by every installation of the checkout`);
        await mgrB.close().catch(() => {}); await visB.close().catch(() => {}); own.close();
    }
});
