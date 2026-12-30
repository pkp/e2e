// Beside walk.js (pkp/pkp-lib#6637): how far the shared name reaches, on an installation of the
// script's own, a copy of the dataset fleet's (the kit's ownServer), so the fleet stays as it is.
//   theme   a block named like the theme in use is added and deleted: the public pages, the
//           "Theme" tab, the back office, and the way back (the theme ticked again)
//   keep    a block switched a plugin on: the plugin is unticked and the block kept
//   case    the same name typed in lower and in upper case
// Run: PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/custom-block-shares-plugin-settings/reach.js
//      (PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front for 3.5; PART=theme|keep|case for one part)
// Facts: .reports/<feature>/<id>/reach-facts[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, idle, ownServer} = require('../../../probe');
const L = require('./lib');

const parts = (process.env.PART || 'theme,keep,case').split(',');
const changed = (a, b) => Object.keys({...a, ...b}).filter((k) => a[k] !== b[k]).map((k) => `${k}: ${a[k]} -> ${b[k]}`);
const PAGES = {ojs: {home: '', item: 'article/view/17', login: 'login'}, omp: {home: '', item: 'catalog/book/5', login: 'login'}, ops: {home: '', item: 'preprint/view/2', login: 'login'}};

forEachApp(async (fleet) => {
    const own = await ownServer(fleet);
    const app = own.app;
    try {
        const fact = (k, v) => { record('reach-facts', {[k]: v}, {merge: true}); console.log('[reach]', app.name, k, JSON.stringify(v).slice(0, 1200)); };
        const {page} = await launch(app);
        const visitor = (await launch(app)).page;
        /** What a signed-out visitor gets: the status, the page's own stylesheets, whether the text is there. */
        const readPublic = async (label) => {
            const out = {};
            for (const [name, path] of Object.entries(PAGES[app.name])) {
                const r = await visitor.goto(app.url(`/index.php/${app.contextPath}/en/${path}`));
                await idle(visitor);
                out[name] = {
                    status: r.status(),
                    title: await visitor.title(),
                    stylesheets: await visitor.locator('link[rel="stylesheet"]').evaluateAll((els) => els.map((e) => e.getAttribute('href').replace(/^https?:\/\/[^/]+/, '').slice(0, 90))),
                    bodyFont: await visitor.evaluate(() => getComputedStyle(document.body).fontFamily),
                    textLength: (await visitor.locator('body').innerText()).length,
                    menuButtonsShown: await visitor.locator('.pkp_site_nav_toggle:visible').count(),
                };
                await shot(visitor, `reach-${label}-${name}`).catch(() => {});
            }
            fact(`${label}-public`, out);
        };
        const readThemeTab = async (label) => {
            await L.openWebsite(app, page, 'appearance');
            const select = page.locator('select[name="themePluginPath"]').first();
            const shown = await select.waitFor({timeout: 10_000}).then(() => true).catch(() => false);
            fact(`${label}-theme-tab`, {shown, options: shown ? await select.locator('option').allInnerTexts() : null, value: shown ? await select.inputValue() : null});
            record(`reach-${label}-theme-tab`, await screen(page));
            await shot(page, `reach-${label}-theme-tab`).catch(() => {});
        };

        await signIn(page, 'rvaca');
        // An earlier walk of walk.js may have left blocks and ticks: put the copy back as the dataset has it.
        await L.readPlugins(app, page);
        await L.tickPlugin(page, 'customblockmanagerplugin');
        await L.readPlugins(app, page);
        for (const row of await L.openManager(page)) await L.deleteBlock(page, row.name);
        const start = await L.readPlugins(app, page);
        for (const name of ['webfeedplugin', 'languagetoggleblockplugin', 'defaultthemeplugin']) {
            await L.tickPlugin(page, name);
        }
        if (start['Google Analytics Plugin [googleanalyticsplugin]']) {
            await L.untickPlugin(page, 'googleanalyticsplugin');
        }
        const base = await L.readPlugins(app, page);
        const relevant = Object.fromEntries(Object.entries(base).filter(([k]) => /webfeed|googleanalytics|languagetoggle|defaulttheme/.test(k)));
        fact('0-start', relevant);
        if (Object.entries(relevant).some(([k, on]) => on === /googleanalytics/.test(k))) throw new Error('the copy is not as the dataset has it');

        if (parts.includes('theme')) {
            await readPublic('theme-0');
            await readThemeTab('theme-0');
            await L.readPlugins(app, page);
            await L.openManager(page);
            const {rows} = await L.addBlock(page, 'DefaultThemePlugin', 'About our look');
            fact('theme-1-added', rows);
            fact('theme-1-plugins', changed(base, await L.readPlugins(app, page)));
            await readPublic('theme-1');
            await L.readPlugins(app, page);
            await L.openManager(page);
            fact('theme-2-deleted', await L.deleteBlock(page, rows[0].name));
            fact('theme-2-plugins', changed(base, await L.readPlugins(app, page)));
            await shot(page, 'reach-theme-2-plugins').catch(() => {});
            await readPublic('theme-2');
            await readThemeTab('theme-2');
            await L.readPlugins(app, page);
            fact('theme-3-ticked', await L.tickPlugin(page, 'defaultthemeplugin'));
            fact('theme-3-plugins', changed(base, await L.readPlugins(app, page)));
            await readPublic('theme-3');
            await readThemeTab('theme-3');
        }

        if (parts.includes('keep')) {
            await L.readPlugins(app, page);
            await L.openManager(page);
            const {rows} = await L.addBlock(page, 'GoogleAnalyticsPlugin', 'Visits');
            const name = rows[0].name;
            fact('keep-1-rows', rows);
            fact('keep-1-plugins', changed(base, await L.readPlugins(app, page)));
            await L.readSidebar(app, page);
            fact('keep-1-placed', await L.placeInSidebar(page, [name]));
            fact('keep-1-home', (await L.readHome(app, visitor)).sidebar); // on main: no block while the plugin is on
            await shot(visitor, 'reach-keep-1-home').catch(() => {});
            await L.readPlugins(app, page);
            const on = await page.locator('tr.gridRow[id$="-row-googleanalyticsplugin"] input[type="checkbox"]').first().isChecked();
            fact('keep-2-unticked', on ? await L.untickPlugin(page, 'googleanalyticsplugin') : 'was not ticked'); // not ticked with the fix in
            fact('keep-2-plugins', changed(base, await L.readPlugins(app, page)));
            fact('keep-2-home', (await L.readHome(app, visitor)).sidebar);
            await L.readPlugins(app, page);
            fact('keep-2-rows', await L.openManager(page));
            fact('keep-2-edit', await L.editBlock(page, name, 'Visits this year'));
            fact('keep-2-plugins-after-edit', changed(base, await L.readPlugins(app, page)));
            fact('keep-2-home-after-edit', (await L.readHome(app, visitor)).sidebar);
            const entry = (await L.readSidebar(app, page)).filter((o) => o.value === name);
            fact('keep-2-sidebar', entry);
            fact('keep-2-sidebar-save', await L.placeInSidebar(page, [name]));
            await L.readPlugins(app, page);
            await L.openManager(page);
            fact('keep-3-deleted', await L.deleteBlock(page, name));
            fact('keep-3-plugins', changed(base, await L.readPlugins(app, page)));
        }

        if (parts.includes('case')) {
            for (const title of ['webfeedplugin', 'WEBFEEDPLUGIN']) {
                await L.readPlugins(app, page);
                await L.openManager(page);
                const {rows} = await L.addBlock(page, title, 'Our feeds');
                await L.deleteBlock(page, rows[0].name);
                fact(`case-${title}`, {name: rows[0].name, plugins: changed(base, await L.readPlugins(app, page))});
                await L.tickPlugin(page, 'webfeedplugin');
            }
        }
    } finally {
        own.close();
    }
});
