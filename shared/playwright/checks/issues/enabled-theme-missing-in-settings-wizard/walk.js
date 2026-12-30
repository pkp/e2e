// Issue report docs/issues/pkp-lib-6277-enabled-theme-missing-in-settings-wizard.md (pkp/pkp-lib#6277): the
// report's Steps to reproduce, walked through the screens on PKP's default test dataset (a dataset fleet,
// harness.md "Dataset fleets"). The theme switched on is "Eidos" where the app ships it (OJS main); elsewhere a
// small package built by ./lib.js ("lt30k Theme", a child of "Default Theme"), uploaded in the wizard.
//   (default)  as `admin`: the theme ticked in publicknowledge's Settings Wizard › "Plugins", the page reloaded
//              and "Appearance" read (step 4); the journal's own "Theme" tab read, the theme chosen and saved
//              there (step 5); the wizard's "Appearance" read again and saved as it stands (step 6); a second
//              journal created, the theme ticked for the site (steps 7-8), the second journal's wizard read, the
//              theme chosen there and "Save" pressed (step 9). Where the theme is Eidos (OJS main): publicknowledge's
//              home page, its wizard with "Search" ticked under "Homepage Blocks" and saved, the home page again
//              (steps 10-11).
//   neighbour  (the fix's check, runs alone): the theme ticked for the site and in neither journal; "Theme" under
//              Administration › "Site Settings"; publicknowledge's own "Theme" tab before and after the theme is
//              ticked in it; a "Default Theme" colour saved in the wizard and read on the journal's own tab (the
//              fix takes the options out of the wizard: "not there").
//   choose     (the fix's, runs alone; without it the wizard does not offer the theme): the theme ticked in the
//              wizard, the page reloaded, the theme chosen and saved under the wizard's "Appearance"; then the
//              journal's own "Theme" tab and its home page, signed out.
//   blocks     (OJS main, Eidos alone, runs alone): Eidos ticked in the journal, chosen on its own tab, "Homepage
//              Blocks" there given "Browse by Category" as well; then the wizard's "Appearance": its "Homepage
//              Blocks", "Search" ticked in it, "Save". The stored blocks and the home page before and after.
//   blocks-site  the same with Eidos ticked for the site too.
// Every mode ends by removing an uploaded plugins/themes/lt30ktheme from the checkout (not a step).
//
// Run (exclusive: a theme saved empties the checkout's template cache, an upload writes its plugins folder):
//   npm run fleet-prep -- --feature issues-lt30k --dataset 2 --reset
//   bin/app-lock.sh exclusive ojs -- env PROBE_FEATURE=issues-lt30k PROBE_AGENT=lt30k node bin/probe.js ojs shared/playwright/checks/issues/enabled-theme-missing-in-settings-wizard/walk.js [neighbour | choose | blocks | blocks-site]
//   3.5: PKP_E2E_LINE=stable-3_5_0 in front of both, feature issues-lt30k-3_5, PROBE_RUN=r35
// Facts: .reports/<feature>/lt30k/w-facts[-<run>]-<app>.json
const {forEachApp, launch, signIn, record, outDir, serverLog, idle} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv[2] || 'steps';
const FIRST = 'publicknowledge';

forEachApp(async (app) => {
    const {SitePluginsPage, WebsitePluginsPage} = require('../../../pages/PluginsPages.js');
    const W = L.WORDS[app.name];
    const TH = L.theme(app);
    const S = L.second(app);
    const key = (k) => (MODE === 'steps' ? k : `${MODE}.${k}`);
    const fact = (k, v) => {
        record('w-facts', {[key(k)]: v}, {merge: true});
        console.log('[w]', app.name, app.line || 'main', key(k), JSON.stringify(v).slice(0, 1200));
    };
    const attempt = async (k, fn) => {
        try { fact(k, await fn()); } catch (e) { fact(k, {error: L.flat(e.stack, 600)}); }
    };
    const log = serverLog(app);
    const from = log.mark();
    const {page, close} = await launch(app);
    const errors = L.watchErrors(page);
    const appearance = async (wizard) => {
        await wizard.openSide(W.settings, 'Appearance');
        return L.readTheme(page);
    };
    const siteTick = async () => {
        const site = new SitePluginsPage(page);
        await site.goto();
        return L.tickRow(page, site.list, TH.row);
    };
    // publicknowledge's home page, signed out.
    const home = async (name) => {
        const v = await launch(app);
        try {
            const r = await v.page.goto(app.url(`/index.php/${FIRST}`));
            await idle(v.page).catch(() => {});
            await L.snap(v.page, name);
            return {status: r.status(), headings: await v.page.locator('h1, h2, h3').allInnerTexts().then((a) => a.map((x) => L.flat(x, 90)))};
        } finally {
            await v.close();
        }
    };
    try {
        fact('theme', TH);
        // 1: sign in.
        await signIn(page, 'admin');

        if (MODE === 'neighbour') {
            await attempt('n1.create', () => L.createSecond(page, app));
            await attempt('n2.upload', async () => {
                if (!TH.upload) return 'shipped';
                const wizard = await L.openWizard(page, app, FIRST);
                return L.sendPackage(page, await L.wizardPlugins(page, wizard), L.buildPackage(outDir()));
            });
            await attempt('n3.siteTick', async () => ({...(await siteTick()), state: L.state(app)}));
            await attempt('n4.siteTheme', async () => { await L.openSiteTheme(page, app); const r = await L.readTheme(page); await L.snap(page, 'w-n4'); return r; });
            await attempt('n5.ownThemeOff', async () => { await L.openOwnTheme(page, app, FIRST); return L.readTheme(page); });
            await attempt('n6.ownThemeOn', async () => {
                const own = new WebsitePluginsPage(page, FIRST);
                await own.goto();
                const tick = await L.tickRow(page, own.list, TH.row);
                await L.openOwnTheme(page, app, FIRST);
                return {tick, ...(await L.readTheme(page))};
            });
            await attempt('n7.wizardColour', async () => {
                const wizard = await L.openWizard(page, app, FIRST);
                const read = await appearance(wizard);
                const {ThemeForm} = require('../../../pages/AppearancePages.js');
                const form = new ThemeForm(page);
                if (!(await form.colourBox.count())) return {shown: read.shown, fields: read.fields, colourBox: 'not there', state: L.state(app)};
                const before = await form.colourBox.inputValue();
                await form.typeColour('#1B5E20');
                const save = await L.saveTheme(page);
                await L.openOwnTheme(page, app, FIRST);
                return {shown: read.shown, fields: read.fields, before, status: save.status, saved: save.saved, ownTab: await new ThemeForm(page).colourBox.inputValue(), state: L.state(app)};
            });
            fact('errors', errors.take());
            return;
        }

        if (MODE.startsWith('blocks')) {
            if (MODE === 'blocks-site') {
                await attempt('b0.site', async () => { const c = await L.createSecond(page, app); return {create: c.status, tick: await siteTick()}; });
            }
            await attempt('b1.own', async () => {
                const own = new WebsitePluginsPage(page, FIRST);
                await own.goto();
                await L.tickRow(page, own.list, TH.row);
                await L.openOwnTheme(page, app, FIRST);
                const first = await L.saveTheme(page, TH.name);
                await L.openOwnTheme(page, app, FIRST);
                const list = await L.readBlocks(page);
                await L.toggleBlock(page, 'homepage-blocks.categories');
                const save = await L.saveTheme(page);
                return {first: first.status, list, save: save.status, stored: L.storedBlocks(app)};
            });
            await attempt('b2.homeBefore', () => home('w-b2'));
            await attempt('b3.wizard', async () => {
                const wizard = await L.openWizard(page, app, FIRST);
                const read = await appearance(wizard);
                const list = await L.readBlocks(page);
                const toggled = await L.toggleBlock(page, 'homepage-blocks.search');
                const save = await L.saveTheme(page);
                await L.snap(page, 'w-b3');
                return {shown: read.shown, fields: read.fields.length, list, toggled, status: save.status, saved: save.saved, sent: decodeURIComponent(save.sent || '').split('&').filter((x) => /homepageBlocks|themePluginPath/.test(x)), stored: L.storedBlocks(app)};
            });
            await attempt('b4.homeAfter', () => home('w-b4'));
            await attempt('b5.own', async () => { await L.openOwnTheme(page, app, FIRST); return L.readBlocks(page); });
            fact('errors', errors.take());
            return;
        }

        // 2-3: the wizard's "Plugins" tab, the theme ticked.
        let wizard = await L.openWizard(page, app, FIRST);
        await attempt('s3.tick', async () => {
            const list = await L.wizardPlugins(page, wizard);
            const upload = TH.upload ? await L.sendPackage(page, list, L.buildPackage(outDir())) : 'shipped';
            const tick = await L.tickRow(page, list, TH.row);
            await L.snap(page, 'w-03');
            return {upload, tick, state: L.state(app)};
        });
        if (MODE === 'choose') {
            await attempt('c4.choose', async () => {
                await wizard.reload();
                await idle(page).catch(() => {});
                const read = await appearance(wizard);
                const save = await L.saveTheme(page, TH.name);
                await L.snap(page, 'w-c4');
                return {read, save, state: L.state(app), errors: errors.take()};
            });
            await attempt('c5.own', async () => { await L.openOwnTheme(page, app, FIRST); return L.readTheme(page); });
            await attempt('c6.home', async () => {
                const v = await launch(app);
                const r = await v.page.goto(app.url(`/index.php/${FIRST}`));
                await idle(v.page).catch(() => {});
                await L.snap(v.page, 'w-c6');
                const sheets = await v.page.locator('link[rel="stylesheet"]').evaluateAll((l) => l.map((x) => x.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')));
                await v.close();
                return {status: r.status(), sheets};
            });
            return;
        }
        // 4: the page reloaded; "Appearance".
        await attempt('s4.wizard', async () => {
            await wizard.reload();
            await idle(page).catch(() => {});
            const r = await appearance(wizard);
            await L.snap(page, 'w-04');
            return {...r, errors: errors.take()};
        });
        // 5: the journal's own "Theme" tab; the theme chosen and saved.
        await attempt('s5.own', async () => {
            await L.openOwnTheme(page, app, FIRST);
            const before = await L.readTheme(page);
            const save = await L.saveTheme(page, TH.name);
            await L.snap(page, 'w-05');
            return {before, save, state: L.state(app), errors: errors.take()};
        });
        // 6: the wizard's "Appearance" again, then "Save" as it stands.
        await attempt('s6.wizard', async () => {
            wizard = await L.openWizard(page, app, FIRST);
            const r = await appearance(wizard);
            await L.snap(page, 'w-06');
            return {...r, errors: errors.take()};
        });
        await attempt('s6.save', async () => ({...(await L.saveTheme(page)), state: L.state(app), errors: errors.take()}));
        await L.snap(page, 'w-06-saved');
        // 7: a second journal; 8: the theme ticked for the site.
        await attempt('s7.create', () => L.createSecond(page, app));
        await attempt('s8.siteTick', async () => ({...(await siteTick()), state: L.state(app)}));
        // 9: the second journal's wizard.
        await attempt('s9.wizard', async () => {
            wizard = await L.openWizard(page, app, S.path);
            const list = await L.wizardPlugins(page, wizard);
            const ticked = await list.box(TH.row).isChecked();
            const read = await appearance(wizard);
            const save = await L.saveTheme(page, TH.name);
            await L.snap(page, 'w-09');
            return {pluginsTabTicked: ticked, read, save, state: L.state(app), errors: errors.take()};
        });
        // 10-11: publicknowledge, the theme now enabled for the site too; its home page before and after.
        if (!TH.upload) {
            await attempt('s10.before', async () => ({...(await home('w-10-home')), stored: L.storedBlocks(app)}));
            await attempt('s10.wizard', async () => {
                wizard = await L.openWizard(page, app, FIRST);
                const read = await appearance(wizard);
                const list = await L.readBlocks(page);
                const toggled = await L.toggleBlock(page, 'homepage-blocks.search');
                const save = await L.saveTheme(page);
                await L.snap(page, 'w-10');
                return {shown: read.shown, fields: read.fields.length, list, toggled, status: save.status, saved: save.saved, stored: L.storedBlocks(app), errors: errors.take()};
            });
            await attempt('s11.home', () => home('w-11-home'));
        }
    } finally {
        fact('serverLog', log.since(from).filter((l) => !/cURL error|latest version info|plugin-gallery/.test(l)).slice(0, 20));
        await close().catch(() => {});
        fact('cleanup', L.cleanup(app));
    }
});
