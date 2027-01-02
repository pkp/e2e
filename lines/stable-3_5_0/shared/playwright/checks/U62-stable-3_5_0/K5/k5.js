// U62 on stable-3_5_0, claim check, chunk K5: the Plugin Gallery (Fields "Plugin Gallery" and a gallery plugin's details;
// Rules 22 to 26; Settings 2; register A1, A19, A20, A21; notes q12, and q7 and q8 for the gallery's "Upgrade").
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U62-stable-3_5_0 PROBE_AGENT=ccK5 PROBE_RUN=s1 PART=offline \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U62-stable-3_5_0/K5/k5.js
//   (omp, ops alike; one PART per call; then all again under PROBE_RUN=s2)
//   PART=offline  the gallery with PKP's site out of reach (the test installs' dead proxy): every opening of Settings ›
//                 Website, Site Settings and the Settings Wizard, per account; "Installed Plugins" beside it
//        lists    gallery lists of our own, read by the installation from its `plugin_gallery_urls` address: the list, the
//                 status of each kind of entry, every details window per account, the search, two lists, a list kept
//                 after its address went away, and lists with one faulty entry (A19 and its neighbours)
//        install  "Install" from the gallery, from a journal's list, the Settings Wizard and Site Settings: accepted,
//                 refused and failed
//        upgrade  "Upgrade" from the gallery, the same three screens: accepted, and failed with the plugin ticked and
//                 unticked (q7, q8), and an installed plugin whose folder is gone from the server
//        moved    the gallery's list changes (a new day's copy with one plugin more) between opening a plugin's details and
//                 pressing "Install" or another name; and "Install" in the Settings Wizard as an administrator with no
//                 role in the journal
//                 These three write the app's plugins/ folder: run each under `bin/app-lock.sh exclusive <app> --`
// Every part seeds its own journal on the fleet and then drives an installation of its own (the kit's ownServer(), whose
// plugin cache, database and configuration nobody shares). offline and lists take the app lock themselves for the seeding
// and the copy: run them without bin/app-lock.sh. The lists and packages are files the part writes under the app's
// public/u62ce<…>/ folder, served by that same server, and removes at the end.
// Other files: pkg.js beside this (the packages), ../../../../../../../shared/playwright/checks/U62/K1/grid.js (the legacy
// plugin grids as data). No assertions: facts in <part>-facts-<run>-<app>.json, one snapshot per screen.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, sql, tag, ownServer, outDir, outFile} = require('../../../probe');
const {setKey} = require('../../../probe/own-server.js');
const G = require('../../../../../../../shared/playwright/checks/U62/K1/grid');
const PKG = require('./pkg');

const {sleep, flat, rel} = G;
const PART = process.env.PART || 'offline';
const RUN = (process.env.PROBE_RUN || 's0').toLowerCase().replace(/[^a-z0-9]/g, '');
const T = 30_000;
const ROOT = path.resolve(__dirname, '../../../../../../..');
const GRID = '.pkp_controllers_grid[id^="component-grid-plugins-plugingallerygrid-"]:visible';
const DIALOG = '[role="dialog"]:visible';
const log = (...a) => console.log('[k5]', new Date().toISOString().slice(11, 19), ...a);

const takeLock = (name) => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => new Promise((done) => { h.on('exit', () => done()); h.stdin.end(); })); });
});

// ---- a gallery list ------------------------------------------------------------------------------------------------
const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const el = (name, v, attr = '') => (v === undefined || v === null ? '' : `<${name}${attr}>${x(v)}</${name}>`);
const MAINT = {name: 'U62 K5 Maintainer', institution: 'pkp-e2e', email: 'u62k5@mail.test'};
const entryXml = (app, e) => `	<plugin category="${e.category || 'generic'}" product="${e.product}">
		${el('name', e.name, ' locale="en"')}
		${el('homepage', e.homepage === undefined ? `https://example.org/${e.product}` : e.homepage)}
		${el('summary', e.summary || `Summary of ${e.product}`, ' locale="en"')}
		${el('description', e.description || `Description of ${e.product}`, ' locale="en"')}
		${el('installation', e.installation, ' locale="en"')}
		<maintainer>${el('name', (e.maint || MAINT).name)}${el('institution', (e.maint || MAINT).institution)}${el('email', (e.maint || MAINT).email)}</maintainer>
${e.releases.map((r) => `		<release date="${r.date || '2026-12-14'}" version="${r.version}" md5="${r.md5 || '0'.repeat(32)}">
			${el('package', r.pkg === undefined ? `http://127.0.0.1:9/${e.product}-${r.version}.tar.gz` : r.pkg)}
			<compatibility application="${app.app}"><version>${r.compatible || app.version}</version></compatibility>
${(r.certs || []).map((c) => `			<certification type="${c}"/>\n`).join('')}			${r.notes === null ? '' : el('description', r.notes || `Notes of ${e.product} ${r.version}`, ' locale="en"')}
		</release>`).join('\n')}
	</plugin>`;
const listXml = (app, entries) => `<?xml version="1.0"?>\n<plugins xmlns="http://pkp.sfu.ca">\n${entries.map((e) => entryXml(app, e)).join('\n')}\n</plugins>\n`;

forEachApp(async (fleet) => {
    const factName = `${PART}-facts`;
    const fact = (k, v) => { record(factName, {[k]: v}, {merge: true}); log(`[${fleet.name} ${k}]`, JSON.stringify(v).slice(0, 700)); };
    const t = tag('u62ce');
    const U = {mgr: `${t}mg`, ed: `${t}ed`, pe: `${t}pd`, se: `${t}se`};
    const users = [{username: U.mgr, roles: ['manager']}, {username: U.se, roles: ['sectionEditor']}];
    if (fleet.name !== 'ops') users.push({username: U.ed, roles: ['editor']}, {username: U.pe, roles: ['productionEditor']});
    const release = ['install', 'upgrade', 'moved'].includes(PART) ? async () => {} : await takeLock(fleet.name);
    let ctx; let ctxId; let own;
    try {
        const c = await fleet.api.createContext({tag: t, context: {name: `U62 K5 ${t}`, acronym: 'KFIVE'}, users});
        ctx = c.urlPath || c.path || t;
        const tb = fleet.contextTables;
        ctxId = Number(sql(fleet, `SELECT ${tb.id} FROM ${tb.table} WHERE path='${ctx}'`));
        own = await ownServer(fleet, PART === 'offline' ? {} : {config: [['proxy', 'http_proxy', '""'], ['proxy', 'https_proxy', '""']]});
    } finally { await release(); }
    const app = own.app;
    const root = path.resolve(fleet.root);
    const pubRel = `public/u62ce${RUN}${Date.now().toString(36)}`;
    const pubDir = path.join(root, pubRel);
    const about = {app: {ojs: 'ojs2', omp: 'omp', ops: 'ops'}[fleet.name], version: sql(app, "SELECT major||'.'||minor||'.'||revision||'.'||build FROM versions WHERE current=1 AND product_type='core'")};
    fact('seed', {ctx, ctxId, about, server: app.baseURL, pubRel});

    const {page, close} = await launch(app);
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); await d.accept().catch(() => {}); });
    const gal = [];
    page.on('response', (r) => { if (/plugin-gallery-grid\//.test(r.url())) gal.push(`${r.status()} ${r.request().method()} ${rel(r.url()).replace(/^.*plugin-gallery-grid\//, '').replace(/\?(?!rowId).*$/, '').replace(/&.*$/, '')}`); });
    const mark = () => (fs.existsSync(own.logFile) ? fs.statSync(own.logFile).size : 0);
    const since = (from) => fs.readFileSync(own.logFile).subarray(from).toString('utf8').split('\n').filter((l) => /error|exception|fatal|warning|\[5\d\d\]/i.test(l) && !/fetchNotification/.test(l)).map((l) => flat(l, 420)).slice(0, 8);
    const go = async (u) => { let st = null; try { const r = await page.goto(app.url(u)); st = r && r.status(); } catch (e) { st = flat(e.message, 100); } await idle(page).catch(() => {}); return st; };
    const snap = async (name, extra = {}) => { const s = await screen(page).catch((e) => ({url: page.url(), screenError: flat(e.message, 300)})); record(name, {...s, ...extra}); await shot(page, name).catch(() => {}); return s; };
    const as = async (user) => { await signOut(page).catch(() => {}); await signIn(page, user, {contextPath: ctx}); await idle(page).catch(() => {}); };
    const addressOf = (where) => (where === 'site' ? '/index.php/index/en/admin/settings' : where === 'wizard' ? `/index.php/index/en/admin/wizard/${ctxId}` : `/index.php/${ctx}/en/management/settings/website`);
    /** Name the gallery's source in the configuration file, which every request reads. */
    const setUrls = (...files) => {
        const urls = files.map((f) => (/^http/.test(f) ? f : `${app.baseURL}/${pubRel}/${f}`));
        fs.writeFileSync(app.configFile, setKey(fs.readFileSync(app.configFile, 'utf8'), 'security', 'plugin_gallery_urls', `'${JSON.stringify(urls)}'`));
        return urls;
    };
    const publish = (name, body) => { fs.mkdirSync(pubDir, {recursive: true}); fs.writeFileSync(path.join(pubDir, name), body); };

    const listRead = async () => {
        if (!(await page.locator(GRID).count())) return null;
        return page.locator(GRID).first().evaluate((g) => {
            const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
            const vis = (e) => !!(e && e.offsetParent !== null);
            const form = g.querySelector('form');
            return {
                title: txt(g.querySelector('.header h4')),
                headerLinks: [...g.querySelectorAll('.header .actions a')].filter(vis).map(txt),
                cols: [...g.querySelectorAll('thead th')].filter(vis).map(txt),
                filterVisible: vis(form),
                filter: form ? {category: [...form.querySelectorAll('select option')].find((o) => o.selected)?.text.trim(), options: [...form.querySelectorAll('select option')].map((o) => o.text.trim()), text: form.querySelector('input[name=pluginText]')?.value, buttons: [...form.querySelectorAll('button')].map(txt)} : null,
                rows: [...g.querySelectorAll('tbody:not(.empty) > tr.gridRow')].filter(vis).map((tr) => [...tr.querySelectorAll('td')].map(txt)),
                empty: vis(g.querySelector('tbody.empty')) ? txt(g.querySelector('tbody.empty')) : null,
            };
        }).catch((e) => ({error: flat(e.message, 200)}));
    };
    const strips = () => G.tabStrips(page);
    const tabByName = (name) => page.getByRole('tab', {name, exact: true}).first();
    /** Open a screen and its "Plugins" › "Plugin Gallery"; what it holds, and the gallery requests the opening made. */
    const gallery = async (where, name) => {
        const o = {};
        const g0 = gal.length; const from = mark();
        o.status = await go(addressOf(where));
        o.onOpening = gal.slice(g0);
        o.denied = G.DENIED.test(await page.locator('body').innerText().catch(() => ''));
        o.pluginsTab = await tabByName('Plugins').count() > 0;
        if (o.pluginsTab) {
            await tabByName('Plugins').click(); await idle(page).catch(() => {});
            const gt = tabByName('Plugin Gallery');
            await loc(page, `${where}: the "Plugin Gallery" inner tab`, gt);
            const g1 = gal.length;
            await gt.click(); await idle(page).catch(() => {}); await sleep(700);
            o.onPressingTheTab = gal.slice(g1);
            o.panel = flat(await page.locator('[role="tabpanel"]:visible').filter({hasText: /Loading|Plugin Gallery/}).last().innerText().catch(() => null), 200);
            o.spinner = await page.locator('[role="tabpanel"]:visible .pkp_spinner:visible').count().catch(() => null);
            o.list = await listRead();
        }
        o.openWindows = (await page.locator(DIALOG).allInnerTexts().catch(() => [])).map((d) => flat(d, 200));
        o.log = since(from);
        const s = await snap(name, o);
        o.notices = s.notices; o.browserDialogs = s.browserDialogs;
        return o;
    };
    const link = (name) => page.locator(GRID).first().locator('tr.gridRow td a').filter({hasText: name}).first();
    /** Press a name; the window that opens, details or "Error"; close it again unless `keep`. */
    const details = async (name, as_, {keep = false} = {}) => {
        const o = {};
        if (!(await link(name).count())) return {link: false};
        const g0 = gal.length; const from = mark();
        await link(name).click();
        await page.locator(`${DIALOG}`).last().waitFor({timeout: T}).catch(() => {});
        await idle(page).catch(() => {}); await sleep(500);
        o.windows = await page.locator(DIALOG).evaluateAll((ds) => ds.map((d) => {
            const t2 = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
            const det = d.querySelector('.pkp_plugin_details');
            const lab = d.getAttribute('aria-labelledby');
            return {
                name: lab ? t2(document.getElementById(lab)) : d.getAttribute('aria-label'),
                heading: t2(d.querySelector('h1, h2')),
                text: t2(d).slice(0, 900),
                details: det ? {
                    button: [...det.querySelectorAll('.action_button a, .action_button button')].map(t2),
                    sentence: t2(det.querySelector('.status_notice')),
                    badges: [...det.querySelectorAll('.certifications li')].map(t2),
                    installed: t2(det.querySelector('.release_installed')),
                    release: t2(det.querySelector('.release')),
                    notes: t2(det.querySelector('.release_description')),
                    maintainer: t2(det.querySelector('.maintainer .author')),
                    mail: det.querySelector('.maintainer a')?.getAttribute('href') || null,
                    institution: t2(det.querySelector('.maintainer .institution')),
                    home: [...det.querySelectorAll('.url a')].map((a) => `${t2(a)} target=${a.target}`),
                    description: t2(det.querySelector(':scope > .description')),
                    installation: t2(det.querySelector(':scope > .installation')),
                    order: [...det.querySelectorAll('.action_button, .status_notice, .certifications, .release_installed, .release, .release_description, .author, .institution, .url, .description:not(.certifications .description), .installation')].map((e) => e.className),
                } : null,
                controls: [...d.querySelectorAll('button, a')].filter((b) => b.offsetParent !== null).map((b) => (b.innerText || b.getAttribute('aria-label') || '').trim()).filter(Boolean),
            };
        })).catch((e) => ({error: flat(e.message, 200)}));
        o.responses = gal.slice(g0);
        o.log = since(from);
        const s = await snap(as_, o);
        o.notices = s.notices;
        if (!keep) o.closedBy = await closeTop();
        return o;
    };
    /** Close what is open with its own "OK" (an "Error" window) or "Close". */
    const closeTop = async () => {
        const done = [];
        let afterOk = null;
        for (let i = 0; i < 3 && await page.locator(DIALOG).count(); i++) {
            const w = page.locator(DIALOG).last();
            const ok = w.getByRole('button', {name: 'OK', exact: true}).first();
            const cl = w.getByRole('button', {name: 'Close', exact: true}).first();
            const b = await ok.count() ? ok : cl;
            done.push(await ok.count() ? 'OK' : 'Close');
            await b.click({timeout: 5000}).catch((e) => done.push(flat(e.message, 80)));
            await sleep(900);
            if (done[done.length - 1] === 'OK') afterOk = (await page.locator(DIALOG).allInnerTexts()).map((d) => flat(d, 120));
        }
        return {pressed: done, ...(afterOk ? {afterOk} : {}), left: await page.locator(DIALOG).count()};
    };
    const managers = fleet.name === 'ops' ? ['mgr'] : ['mgr', 'ed', 'pe'];
    const endAdminRole = () => sql(app, `DELETE FROM user_user_groups WHERE user_id=(SELECT user_id FROM users WHERE username='admin') AND user_group_id IN (SELECT user_group_id FROM user_groups WHERE context_id=${ctxId})`);

    try {
        if (PART === 'offline') await partOffline();
        else if (PART === 'lists') await partLists();
        else if (['install', 'upgrade', 'moved'].includes(PART)) await partInstall();
        else throw new Error(`unknown PART ${PART}`);
    } catch (e) {
        fact('FAILED', flat(e.stack, 900));
        await snap(`${PART}-failed`).catch(() => {});
    } finally {
        fact('dialogs', dialogs);
        fs.rmSync(pubDir, {recursive: true, force: true});
        await close();
        own.close();
    }

    // ---- PART=offline: Rule 23, A1 ---------------------------------------------------------------------------------
    async function partOffline() {
        const installedBeside = async (name) => {
            await tabByName('Installed Plugins').click(); await idle(page).catch(() => {}); await sleep(300);
            const g = await G.readGrid(page);
            await snap(name);
            return {title: g.title, rows: (g.cats || []).reduce((n, c) => n + c.rows.filter((r) => r.visible).length, 0)};
        };
        await as('admin');
        for (const where of ['website', 'site', 'wizard']) {
            const o = await gallery(where, `off-admin-${where}`);
            await sleep(10_000);
            o.after10s = {panel: flat(await page.locator('[role="tabpanel"]:visible').filter({hasText: /Loading|Plugin Gallery/}).last().innerText().catch(() => null), 200), spinner: await page.locator('[role="tabpanel"]:visible .pkp_spinner:visible').count()};
            o.installedBeside = await installedBeside(`off-admin-${where}-installed`);
            const g0 = gal.length;
            await page.reload(); await idle(page).catch(() => {});
            o.onReload = gal.slice(g0);
            fact(`admin-${where}`, o);
        }
        for (const k of managers) {
            await as(U[k]);
            const o = await gallery('website', `off-${k}-website`);
            o.installedBeside = await installedBeside(`off-${k}-website-installed`);
            if (k === 'mgr') {
                // the list reloads first, under the lock: another part's scratch plugin that leaves the folder meanwhile fails the page's script
                const free = await takeLock(fleet.name);
                try {
                await gallery('website', 'off-mgr-before-tick'); await installedBeside('off-mgr-before-tick-installed');
                o.tick = await G.pressBox(page, 'googleanalyticsplugin');
                o.untick = await G.pressBox(page, 'googleanalyticsplugin', {answer: 'OK'});
                await snap('off-mgr-ticked');
                } finally { await free(); }
            }
            fact(`${k}-website`, o);
        }
        await as(U.se);
        fact('se-website', await gallery('website', 'off-se-website'));
        // admin with no role in the journal
        endAdminRole();
        await as('admin');
        fact('admin-norole-website', await gallery('website', 'off-norole-website'));
        fact('admin-norole-wizard', await gallery('wizard', 'off-norole-wizard'));
    }

    // ---- PART=lists: Fields, Rules 22 to 25a, Settings 2, A19, A20, A21 --------------------------------------------
    async function partLists() {
        const inst = (p) => sql(app, `SELECT major||'.'||minor||'.'||revision||'.'||build FROM versions WHERE product_type='plugins.generic' AND product='${p}' AND current=1`);
        const installed = {webFeed: inst('webFeed'), googleAnalytics: inst('googleAnalytics'), customBlockManager: inst('customBlockManager')};
        fact('installed', installed);
        const home = `${app.baseURL}/${pubRel}/home.html`;
        publish('home.html', '<!doctype html><title>K5 home page</title><p>K5 home page</p>');
        const E = {
            amp: {product: 'u62k5amp', name: 'K5 Tools & Tricks Plugin', summary: 'Tips & tricks for the check', description: 'Texts holding an ampersand: A & B.', homepage: home, installation: 'Unpack & enable.', maint: {name: 'Ana & Bo', institution: 'Harbour & Co', email: 'u62k5amp@mail.test'}, releases: [{version: '1.0.0.0', date: '2026-12-07', notes: 'First release & notes', certs: ['official', 'reviewed', 'partner']}]},
            same: {product: 'webFeed', name: 'K5 Same Version Entry', releases: [{version: installed.webFeed, certs: ['official']}]},
            newer: {product: 'googleAnalytics', name: 'K5 Newer Release Entry', releases: [{version: '9.0.0.0', certs: ['reviewed']}]},
            older: {product: 'customBlockManager', name: 'K5 Older Release Entry', releases: [{version: '0.0.0.1', certs: ['partner']}]},
            incompatible: {product: 'u62k5old', name: 'K5 Incompatible Entry', releases: [{version: '1.0.0.0', compatible: '3.1.0.0'}]},
            block: {category: 'blocks', product: 'u62k5blk', name: 'K5 Lantern Block', summary: 'Shines in the sidebar', releases: [{version: '2.1'}]},
            several: {product: 'u62k5many', name: 'K5 Several Releases', description: `Élan vital. ${'A long description of the plugin, sentence after sentence. '.repeat(30)}`, releases: [{version: '1.1.0.0', notes: 'Older compatible notes'}, {version: '1.3.0.0', notes: 'Newest compatible notes', date: '2026-11-30'}, {version: '1.2.0.0', notes: 'Middle notes'}, {version: '9.9.0.0', compatible: '3.1.0.0', notes: 'Incompatible notes'}]},
            noMail: {product: 'u62k5nomail', name: 'K5 No Address Entry', maint: {name: 'Nomail Nora', institution: 'Harbour Institute'}, releases: [{version: '1.0.0.0'}]},
            noInst: {product: 'u62k5noinst', name: 'K5 No Institution Entry', maint: {name: 'Lone Lee', email: 'u62k5lone@mail.test'}, releases: [{version: '1.0.0.0'}]},
            noHome: {product: 'u62k5nohome', name: 'K5 No Home Page Entry', homepage: null, releases: [{version: '1.0.0.0'}]},
        };
        const all = Object.values(E);
        const names = Object.fromEntries(Object.entries(E).map(([k, e]) => [k, e.name]));
        publish('full.xml', listXml(about, all));
        const everyDetail = async (who, keys) => {
            const o = {};
            for (const k of keys) o[k] = await details(names[k], `lists-${who}-details-${k}`);
            return o;
        };
        fact('urls-full', setUrls('full.xml'));
        // 1. admin on the three screens
        await as('admin');
        fact('admin-website', await gallery('website', 'lists-admin-website'));
        await loc(page, 'Plugin Gallery: a name link', link(names.amp));
        fact('admin-website-details', await everyDetail('admin', Object.keys(E)));
        // the home page link, pressed; the long description's own control; Escape
        {
            const o = {};
            await details(names.amp, 'lists-admin-home-open', {keep: true});
            const popup = page.context().waitForEvent('page', {timeout: 8000}).catch(() => null);
            await page.locator(`${DIALOG} .pkp_plugin_details .url a`).last().click();
            const p2 = await popup;
            if (p2) { await p2.waitForLoadState().catch(() => {}); o.newTab = {url: p2.url().replace(app.baseURL, ''), title: await p2.title()}; await p2.close(); } else o.newTab = null;
            o.windowStays = await page.locator(`${DIALOG} .pkp_plugin_details`).count();
            await page.keyboard.press('Escape'); await sleep(900);
            o.afterEscape = await page.locator(DIALOG).count();
            await closeTop();
            await details(names.several, 'lists-admin-long-open', {keep: true});
            const more = page.locator(`${DIALOG} .pkp_plugin_details .description button, ${DIALOG} .pkp_plugin_details .description a`).last();
            o.moreControl = await more.count() ? flat(await more.innerText(), 60) : null;
            const h = () => page.locator(`${DIALOG} .pkp_plugin_details > .description`).last().evaluate((e) => e.offsetHeight);
            o.heightBefore = await h();
            if (o.moreControl) { await more.click(); await sleep(500); o.heightAfter = await h(); await snap('lists-admin-long-more'); }
            await closeTop();
            fact('admin-window-controls', o);
        }
        // 2. the search
        const grid = page.locator(GRID).first();
        const search = async (label, {category, text, enter = false}) => {
            const o = {};
            if (!(await listRead()).filterVisible) { await grid.locator('.header .actions a').filter({hasText: 'Search'}).first().click(); await sleep(400); }
            o.shownAfterSearchLink = (await listRead()).filterVisible;
            const form = grid.locator('form').first();
            if (category) await form.locator('select[name="category"]').selectOption({label: category});
            if (text !== undefined) await form.locator('input[name="pluginText"]').fill(text);
            const f = page.waitForResponse((r) => /plugin-gallery-grid\/fetch-grid/.test(r.url()), {timeout: T}).catch(() => null);
            if (enter) await form.locator('input[name="pluginText"]').press('Enter'); else await form.getByRole('button', {name: 'Search', exact: true}).click();
            const r = await f; o.fetch = r && r.status();
            await idle(page).catch(() => {}); await sleep(600);
            const l = await listRead();
            Object.assign(o, {filterVisible: l.filterVisible, category: l.filter.category, text: l.filter.text, names: l.rows.map((c) => c[0]), empty: l.empty});
            await snap(`lists-search-${label}`, o);
            return o;
        };
        fact('search-first', await listRead());
        const S = {};
        S.category = await search('category', {category: 'Block Plugins'});
        S.categoryNone = await search('category-none', {category: 'Theme Plugins'});
        S.allAgain = await search('all', {category: 'All Categories', text: ''});
        for (const [k, text] of Object.entries({name: 'lantern', summary: 'SHINES', description: 'ampersand', accent: 'élan', maintainer: 'nomail NORA', institution: 'harbour', email: 'u62k5lone', notes: 'newest compatible', oldNotes: 'middle notes', instructions: 'unpack', product: 'customblockmanager', versionNo: '9.0.0.0', none: 'zzzz', status: 'up to date', ownWord: 'version', ownWord2: 'plugin', amp: 'tools & tricks'})) S[k] = await search(k, {text});
        S.enter = await search('enter', {text: 'lantern', enter: true});
        S.detailsAfterSearch = await details(names.block, 'lists-search-details');
        S.both = await search('both', {category: 'Generic Plugins', text: 'lantern'});
        fact('search', S);
        {
            const o = {};
            await search('reset', {category: 'All Categories', text: ''});
            await grid.locator('.header .actions a').filter({hasText: 'Search'}).first().click(); await sleep(400);
            o.opened = (await listRead()).filterVisible;
            await grid.locator('.header .actions a').filter({hasText: 'Search'}).first().click(); await sleep(400);
            o.pressedAgain = (await listRead()).filterVisible;
            if (!o.pressedAgain) { await grid.locator('.header .actions a').filter({hasText: 'Search'}).first().click(); await sleep(400); }
            await grid.locator('form input[name="pluginText"]').first().fill('not searched');
            await tabByName('Installed Plugins').click(); await sleep(500); await tabByName('Plugin Gallery').click(); await sleep(500);
            const l = await listRead();
            o.afterTabSwitch = {text: l.filter.text, rows: l.rows.length, filterVisible: l.filterVisible};
            const d0 = dialogs.length;
            await go(`/index.php/${ctx}/en/management/settings/context`);
            o.askedOnLeaving = dialogs.slice(d0);
            await page.goBack(); await idle(page).catch(() => {}); await sleep(800);
            o.afterBack = {url: rel(page.url()), strips: await strips()};
            await snap('lists-left-unsaved', o);
            fact('left-unsaved', o);
        }
        fact('admin-site', await gallery('site', 'lists-admin-site'));
        fact('admin-site-details', await everyDetail('admin-site', ['amp', 'same', 'newer', 'older', 'block', 'noMail', 'noInst']));
        fact('admin-wizard', await gallery('wizard', 'lists-admin-wizard'));
        fact('admin-wizard-details', await everyDetail('admin-wizard', ['amp', 'same', 'newer', 'older', 'noMail']));
        // 3. the journal's other accounts
        for (const k of managers) {
            await as(U[k]);
            fact(`${k}-website`, await gallery('website', `lists-${k}-website`));
            fact(`${k}-website-details`, await everyDetail(k, k === 'mgr' ? Object.keys(E) : ['amp', 'same', 'newer', 'older', 'block', 'noMail', 'noInst']));
        }
        await as(U.se);
        fact('se-website', await gallery('website', 'lists-se-website'));
        // 4. the copy kept: the address gone, then the copy gone too
        await as('admin');
        fs.rmSync(path.join(pubDir, 'full.xml'));
        fact('kept-copy', await gallery('website', 'lists-kept-copy'));
        // 5. two lists
        publish('one.xml', listXml(about, [{...E.amp, name: 'K5 Shared, first list', releases: [{version: '5.0.0.0'}]}, E.block]));
        publish('two.xml', listXml(about, [{...E.amp, name: 'K5 Shared, second list', releases: [{version: '2.0.0.0'}]}, E.several]));
        setUrls('one.xml', 'two.xml');
        fact('two-lists', await gallery('website', 'lists-two-website'));
        fact('two-lists-shared', await details('K5 Shared', 'lists-two-details'));
        fact('two-lists-site', await gallery('site', 'lists-two-site'));
        setUrls('two.xml', 'one.xml');
        fact('two-lists-swapped', await gallery('website', 'lists-two-swapped'));
        setUrls('one.xml', 'http://127.0.0.1:9/gone.xml');
        fact('two-lists-one-gone', await gallery('website', 'lists-two-one-gone'));
        setUrls('missing.xml');
        fact('not-found', await gallery('website', 'lists-not-found'));
        // 6. one faulty entry
        const faulty = (e) => [E.amp, e, E.block];
        const bad = {
            'no-notes': faulty({product: 'u62k5bad', name: 'K5 Faulty Entry', releases: [{version: '1.0.0.0', notes: null}]}),
            'no-notes-incompatible': faulty({product: 'u62k5bad', name: 'K5 Faulty Entry', releases: [{version: '1.0.0.0'}, {version: '0.9.0.0', compatible: '3.1.0.0', notes: null}]}),
            'no-notes-older-after': faulty({product: 'u62k5bad', name: 'K5 Faulty Entry', releases: [{version: '1.0.0.0'}, {version: '0.9.0.0', notes: null}]}),
            'no-notes-older-before': faulty({product: 'u62k5bad', name: 'K5 Faulty Entry', releases: [{version: '0.9.0.0', notes: null}, {version: '1.0.0.0'}]}),
            'no-package': faulty({product: 'u62k5bad', name: 'K5 Faulty Entry', releases: [{version: '1.0.0.0', pkg: null}]}),
        };
        for (const [k, entries] of Object.entries(bad)) {
            publish(`${k}.xml`, listXml(about, entries));
            setUrls(`${k}.xml`);
            fact(`bad-${k}-website`, await gallery('website', `lists-bad-${k}-website`));
        }
        setUrls('no-notes.xml');
        fact('bad-no-notes-site', await gallery('site', 'lists-bad-no-notes-site'));
        fact('bad-no-notes-wizard', await gallery('wizard', 'lists-bad-no-notes-wizard'));
        for (const k of managers) { await as(U[k]); fact(`bad-no-notes-${k}`, await gallery('website', `lists-bad-no-notes-${k}`)); }
        // 7. an answer that is no list (a maintenance page), and the list back at the same address
        await as('admin');
        publish('page.xml', '<!doctype html><html><head><title>Down</title><body><p>Down for maintenance<br></body></html>');
        setUrls('page.xml');
        fact('web-page', await gallery('website', 'lists-web-page'));
        publish('page.xml', listXml(about, [E.amp, E.block]));
        fact('web-page-list-back', await gallery('website', 'lists-web-page-list-back'));
        // 8. admin with no role in the journal
        publish('last.xml', listXml(about, [E.amp, E.newer, E.block]));
        setUrls('last.xml');
        endAdminRole();
        await as('admin');
        fact('admin-norole-website', await gallery('website', 'lists-norole-website'));
        if (await link(names.amp).count()) fact('admin-norole-website-details', await everyDetail('norole-website', ['amp', 'newer']));
        fact('admin-norole-wizard', await gallery('wizard', 'lists-norole-wizard'));
        if (await link(names.amp).count()) fact('admin-norole-wizard-details', await everyDetail('norole-wizard', ['amp', 'newer']));
    }

    // ---- PART=install, PART=upgrade, PART=moved: Rule 26, q7, q8, the gallery half of Rules 18c and 20 ----------------------------------------
    async function partInstall() {
        const dir = path.join(outDir(), `pkg-${RUN}-${fleet.name}`);
        fs.mkdirSync(dir, {recursive: true});
        const stamp = `${RUN}${Date.now().toString(36).slice(-4)}`;
        const P = {};
        const add = (k, v1, v2 = null) => { const product = `u62ce${stamp}${k}`; P[k] = {product, id: PKG.names(product).id, name: `K5 ${k.toUpperCase()} Plugin`, v1, v2}; };
        if (PART === 'install') {
        add('web', {}); add('wiz', {}); add('site', {});
        add('sum', {}); add('gone', {}); add('dead', {}); add('junk', {});
        add('iex', {install: 'exception'}); add('ierr', {install: 'error'});
        } else if (PART === 'moved') {
        add('first', {}); add('second', {}); add('third', {}); add('norole', {});
        } else {
        add('plain', {}, {});
        for (const k of ['tick', 'untick', 'wtick', 'sjrnl', 'ssite']) add(k, {install: 'table'}, {install: 'table', upgrade: 'extra'});
        add('uex', {}, {upgrade: 'exception'});
        add('lost', {});
        }
        fs.mkdirSync(pubDir, {recursive: true});
        const relOf = (p, version, spec) => {
            const b = PKG.build(dir, {product: p.product, version, displayName: p.name, ...spec});
            fs.copyFileSync(b.file, path.join(pubDir, path.basename(b.file)));
            return {version, md5: b.md5, pkg: `${app.baseURL}/${pubRel}/${path.basename(b.file)}`};
        };
        const entries1 = []; const entries2 = [];
        for (const [k, p] of Object.entries(P)) {
            const r = relOf(p, '1.0.0.0', p.v1);
            if (k === 'sum') r.md5 = 'f'.repeat(32);
            if (k === 'gone') r.pkg = `${app.baseURL}/${pubRel}/nothing-here.tar.gz`;
            if (k === 'dead') r.pkg = 'http://127.0.0.1:9/dead.tar.gz';
            if (k === 'junk') { fs.writeFileSync(path.join(pubDir, 'junk.tar.gz'), 'not an archive'); r.pkg = `${app.baseURL}/${pubRel}/junk.tar.gz`; r.md5 = require('crypto').createHash('md5').update('not an archive').digest('hex'); }
            entries1.push({product: p.product, name: p.name, releases: [r]});
            entries2.push({product: p.product, name: p.name, releases: [p.v2 ? relOf(p, '1.0.1.0', p.v2) : r]});
        }
        publish('v1.xml', listXml(about, entries1));
        publish('v2.xml', listXml(about, entries2));
        const folder = (p) => path.join(root, 'plugins/generic', p.product);
        const onServer = (p) => ({
            folder: fs.existsSync(path.join(folder(p), 'version.xml')) ? (fs.readFileSync(path.join(folder(p), 'version.xml'), 'utf8').match(/<release>(.*?)</) || [])[1] : null,
            versions: sql(app, `SELECT major||'.'||minor||'.'||revision||'.'||build||' current='||current FROM versions WHERE product='${p.product}' ORDER BY date_installed`).split('\n').filter(Boolean),
            tables: ['t', 'n'].filter((s) => sql(app, `SELECT coalesce(to_regclass('${p.product}_${s}')::text,'')`)),
        });
        const rowNow = async (p) => G.findRow(await G.readGrid(page), p.id);
        /** The rows of a plugin on a screen's "Installed Plugins". */
        const installedOn = async (where, p) => {
            await go(addressOf(where)); await tabByName('Plugins').click(); await idle(page).catch(() => {});
            await page.locator(G.GRID).first().locator('tr.gridRow').first().waitFor({timeout: T}).catch(() => {});
            await sleep(300);
            return rowNow(p);
        };
        /** From a screen's gallery: the details' button, its question, the answer; what shows after, and what is left. */
        const press = async (k, where, label, {cancelFirst = false} = {}) => {
            const p = P[k];
            const o = {};
            const g = await gallery(where, `${label}-gallery`);
            o.statusInList = ((g.list && g.list.rows) || []).find((r) => r[0] === p.name);
            const d = await details(p.name, `${label}-details`, {keep: true});
            o.details = d.windows && d.windows[d.windows.length - 1] && d.windows[d.windows.length - 1].details;
            const btn = page.locator(`${DIALOG} .pkp_plugin_details .action_button a, ${DIALOG} .pkp_plugin_details .action_button button`).last();
            if (!(await btn.count())) { await closeTop(); return o; }
            o.button = flat(await btn.innerText(), 30);
            await loc(page, `Gallery details: "${o.button}"`, btn);
            const ask = async () => {
                await btn.click();
                const w = page.locator(DIALOG).filter({hasText: 'Are you sure you wish to'}).last();
                await w.waitFor({timeout: T}); await sleep(500);
                return w;
            };
            let w = await ask();
            o.question = {text: flat(await w.innerText(), 200), buttons: (await w.locator('button').allInnerTexts()).map((b) => flat(b, 30)).filter(Boolean)};
            await snap(`${label}-question`);
            if (cancelFirst) {
                const g0 = gal.length;
                await w.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(1200);
                o.cancel = {requests: gal.slice(g0), windowsLeft: (await page.locator(DIALOG).allInnerTexts()).map((t2) => flat(t2, 80)), onServer: onServer(p)};
                w = await ask();
            }
            await sleep(4000); // past opcache's two seconds since a request last read the plugin's files
            const from = mark();
            const resp = page.waitForResponse((r) => /plugin-gallery-grid\/(install|upgrade)-plugin/.test(r.url()), {timeout: 90_000}).catch(() => null);
            await w.getByRole('button', {name: 'OK', exact: true}).click();
            const r = await resp;
            o.answer = r ? `${r.status()} ${r.request().method()} ${rel(r.url()).replace(/^.*plugin-gallery-grid\//, '').replace(/\?.*$/, '')}` : 'none';
            if (r && r.status() < 500) {
                await page.waitForURL(/[?&]r=|#plugins/, {timeout: T}).catch(() => {});
                await page.waitForLoadState('load').catch(() => {});
                o.notice = (await G.readToast(page, 10_000)).map((n) => n.text).filter((v, i, a) => a.indexOf(v) === i);
                await idle(page).catch(() => {}); await sleep(600);
                o.landed = {url: rel(page.url()).replace(/r=[0-9a-f]+/, 'r=…'), strips: await strips()};
                o.rowOnLanding = await rowNow(p).catch(() => null);
            } else {
                o.notice = (await G.readToast(page, 3000)).map((n) => n.text);
                await sleep(3000);
                const read = () => page.locator(DIALOG).evaluateAll((ds) => ds.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 90), buttons: [...e.querySelectorAll('button')].map((b) => `${(b.innerText || b.getAttribute('aria-label') || '').trim()}${b.disabled ? ' (greyed)' : ''}`).filter(Boolean), spinners: [...e.querySelectorAll('.pkp_spinner, .pkpSpinner, [class*="pinner"]')].filter((s) => s.offsetParent !== null).length})));
                o.windows = await read();
                await snap(`${label}-stuck`, {windows: o.windows});
                await page.keyboard.press('Escape'); await sleep(1200);
                o.afterEscape = await read();
                if (o.afterEscape.some((e) => /Are you sure/.test(e.text))) {
                    const c = page.locator(DIALOG).filter({hasText: 'Are you sure'}).last().getByRole('button', {name: 'Close', exact: true}).first();
                    o.closeButton = await c.count() ? await c.click({timeout: 5000}).then(() => 'pressed').catch((e) => flat(e.message, 100)) : 'none';
                    await sleep(1200);
                    o.afterClose = await read();
                }
            }
            o.onServer = onServer(p);
            o.log = since(from);
            const s = await snap(`${label}-after`, o);
            o.noticesOfScreen = s.notices;
            return o;
        };
        const tick = async (where, k) => {
            const row = await installedOn(where, P[k]);
            if (!row) return {row: null};
            const r = await G.pressBox(page, P[k].id);
            return {row, after: r.after, toast: (r.toast || []).map((n) => n.text), error: r.errorWindow, traffic: r.traffic};
        };
        try {
            setUrls('v1.xml');
            await as('admin');
            if (PART === 'install') {
            fact('install-web', await press('web', 'website', 'inst-web', {cancelFirst: true}));
            fact('install-web-rows', {website: await installedOn('website', P.web), site: await installedOn('site', P.web), wizard: await installedOn('wizard', P.web)});
            fact('install-web-again', await press('web', 'website', 'inst-web-again'));
            fact('install-wiz', await press('wiz', 'wizard', 'inst-wiz'));
            fact('install-site', await press('site', 'site', 'inst-site'));
            for (const k of ['sum', 'gone', 'dead', 'junk', 'iex', 'ierr']) fact(`install-${k}`, await press(k, 'website', `inst-${k}`));
            fact('install-ierr-reload', {row: await installedOn('website', P.ierr), onServer: onServer(P.ierr)});
            } else if (PART === 'moved') {
                // three plugins listed; the details of the third open; then the list arrives with a newcomer on top
                setUrls('v1.xml');
                fact('before', (await gallery('website', 'moved-list')).list);
                const d = await details(P.third.name, 'moved-details', {keep: true});
                publish('v3.xml', listXml(about, [{product: 'u62k5newcomer', name: 'K5 Newcomer', releases: [{version: '1.0.0.0'}]}, ...entries1]));
                setUrls('v3.xml');
                await page.locator(`${DIALOG} .pkp_plugin_details .action_button a`).last().click();
                const w = page.locator(DIALOG).filter({hasText: 'Are you sure you wish to'}).last();
                await w.waitFor({timeout: T}); await sleep(500);
                await snap('moved-question');
                const o = {detailsOf: d.windows && d.windows[0].heading, question: flat(await w.innerText(), 200)};
                await w.getByRole('button', {name: 'OK', exact: true}).click();
                o.notice = (await G.readToast(page, 15_000)).map((n) => n.text);
                await idle(page).catch(() => {}); await sleep(600);
                o.onServer = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, onServer(p)]));
                o.rows = {second: await installedOn('website', P.second), third: await installedOn('website', P.third)};
                await snap('moved-after', o);
                fact('installed', o);
                // a name pressed after the list changed again
                setUrls('v1.xml');
                await gallery('website', 'moved-names-list');
                setUrls('v3.xml');
                const n = await details(P.first.name, 'moved-name');
                fact('name', {pressed: P.first.name, heading: n.windows && n.windows[0].heading, details: n.windows && n.windows[0].details && {home: n.windows[0].details.home, notes: n.windows[0].details.notes}});
            } else {
            for (const k of ['plain', 'tick', 'untick', 'wtick', 'sjrnl', 'ssite', 'uex', 'lost']) fact(`prepare-${k}`, await press(k, 'website', `prep-${k}`));
            fact('ticks', {plain: await tick('website', 'plain'), tick: await tick('website', 'tick'), wtick: await tick('website', 'wtick'), sjrnl: await tick('website', 'sjrnl'), ssite: await tick('site', 'ssite')});
            setUrls('v2.xml');
            const up = async (k, where) => {
                const o = {first: await press(k, where, `up-${k}`)};
                o.reloaded = {website: await installedOn('website', P[k]), site: await installedOn('site', P[k]), onServer: onServer(P[k])};
                return o;
            };
            fact('upgrade-plain', await up('plain', 'website'));
            fact('upgrade-plain-after', await press('plain', 'website', 'up-plain-after'));
            fact('upgrade-untick', await up('untick', 'website'));
            fact('upgrade-tick', await up('tick', 'website'));
            fact('upgrade-tick-second', await press('tick', 'website', 'up-tick-second'));
            fact('upgrade-tick-second-row', {row: await installedOn('website', P.tick), onServer: onServer(P.tick)});
            fact('upgrade-wtick', await up('wtick', 'wizard'));
            fact('upgrade-sjrnl', await up('sjrnl', 'site'));
            fact('upgrade-ssite', await up('ssite', 'site'));
            fact('upgrade-uex', await up('uex', 'website'));
            fact('upgrade-uex-second', await press('uex', 'website', 'up-uex-second'));
            // an installed plugin whose folder is no longer on the server, the gallery offering the version on record
            fs.rmSync(folder(P.lost), {recursive: true, force: true});
            await sleep(3000);
            fact('lost-folder', await press('lost', 'website', 'lost-folder'));
            {
                // the way out: the same release uploaded
                await installedOn('website', P.lost);
                await page.locator(G.GRID).first().locator('a[id*="-upload-button"]').first().click();
                const dlg = page.locator(DIALOG).filter({has: page.locator('input[type=file]')}).last();
                await dlg.waitFor({timeout: T});
                await dlg.locator('input[type=file]').first().setInputFiles(path.join(dir, `${P.lost.product}-1.0.0.0.tar.gz`));
                const tf = dlg.locator('input[name=temporaryFileId]');
                for (let i = 0; i < 100 && !(await tf.inputValue().catch(() => '')); i++) await sleep(200);
                await dlg.locator('button[type=submit], button.submitFormButton').first().click();
                const o = {notice: (await G.readToast(page, 10_000)).map((n) => n.text)};
                await idle(page).catch(() => {}); await sleep(800);
                o.row = await installedOn('website', P.lost); o.onServer = onServer(P.lost);
                await snap('lost-folder-uploaded', o);
                fact('lost-folder-upload', o);
            }
            }
            if (PART === 'moved') {
                // an administrator with no role in the journal installs from its Settings Wizard: where the page lands
                endAdminRole();
                await as('admin');
                const o = await press('norole', 'wizard', 'moved-norole');
                o.denied = G.DENIED.test(await page.locator('body').innerText().catch(() => ''));
                fact('norole-wizard', o);
                return;
            }
            // the Journal Manager beside it: no button on any of them
            await as(U.mgr);
            const m = {list: (await gallery('website', 'inst-mgr-gallery')).list};
            for (const k of PART === 'install' ? ['web', 'sum'] : ['plain', 'uex', 'lost']) { const d = await details(P[k].name, `inst-mgr-details-${k}`); m[k] = d.windows && d.windows.map((w) => w.details && {button: w.details.button, sentence: w.details.sentence}); }
            fact('manager', m);
        } finally {
            for (const p of Object.values(P)) fs.rmSync(folder(p), {recursive: true, force: true});
            fact('pluginsFolderLeft', fs.readdirSync(path.join(root, 'plugins/generic')).filter((f) => /^u62ce/.test(f)));
        }
    }
});
