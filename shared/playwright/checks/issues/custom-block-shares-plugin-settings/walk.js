// Issue report docs/issues/pkp-lib-6637-custom-block-named-like-plugin-switches-it.md
// (pkp/pkp-lib#6637): the report's Steps to reproduce, walked through the screens on PKP's
// default test dataset (a dataset fleet, harness.md "Dataset fleets"). The kit builds nothing.
//   MODE=walk (default)  the Steps: a block named like "Web Feed Plugin" is deleted, one named like
//                        "Google Analytics Plugin" is added, one named like "Language Toggle Block" is added
//   MODE=neighbour       what a fix must leave alone: ordinary names, the same name twice,
//                        "Sidebar", the public page, "Delete", and every plugin's tick
//   MODE=recover         the way round: the plugin a deleted block switched off is ticked again
// Every step records the state it finds, so both modes run with the fix in or out.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/custom-block-shares-plugin-settings/walk.js
// Run (3.5):    the same with PKP_E2E_LINE=stable-3_5_0 and PROBE_RUN=r35 in front
// Facts: .reports/<feature>/<id>/<mode>-facts[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, idle} = require('../../../probe');
const L = require('./lib');

const mode = process.env.MODE || 'walk';
const pick = (list, re) => Object.fromEntries(Object.entries(list).filter(([k]) => re.test(k)));
const changed = (a, b) => Object.keys({...a, ...b}).filter((k) => a[k] !== b[k]).map((k) => `${k}: ${a[k]} -> ${b[k]}`);

forEachApp(async (app) => {
    const fact = (k, v) => { record(`${mode}-facts`, {[k]: v}, {merge: true}); console.log(`[${mode}]`, app.name, k, JSON.stringify(v).slice(0, 900)); };
    const snap = async (page, name) => { record(name, await screen(page)); await shot(page, name).catch(() => {}); };
    const {page} = await launch(app);
    const visitor = (await launch(app)).page;
    const newest = (added, before) => added.rows.map((r) => r.name).find((n) => !before.includes(n));

    await signIn(page, 'rvaca');                                                       // 1
    let plugins = await L.readPlugins(app, page);                                      // 2
    fact('0-plugins', plugins);
    fact('0-home', await L.readHome(app, visitor));
    fact('0-feed', await L.readFeed(app, visitor));
    fact('0-sidebar', await L.readSidebar(app, page));
    await L.openWebsite(app, page, 'plugins');
    fact('1-tick-manager', await L.tickPlugin(page, 'customblockmanagerplugin'));
    plugins = await L.readPlugins(app, page);

    if (mode === 'neighbour') {
        await L.openManager(page);
        const names = [];
        for (const [title, text] of [['Our Partners', 'Partner list'], ['Friends', 'Friend list'], ['Friends', 'Second friend list']]) {
            const added = await L.addBlock(page, title, text);
            names.push(newest(added, names));
            fact(`added-${names.length}`, {title, status: added.status, name: names[names.length - 1]});
        }
        await snap(page, 'neighbour-list');
        fact('sidebar-offers', (await L.readSidebar(app, page)).map((o) => o.label));
        fact('sidebar-save', await L.placeInSidebar(page, names));
        fact('home', await L.readHome(app, visitor));
        fact('plugins-changed-by-adding', changed(plugins, await L.readPlugins(app, page)));
        await L.openManager(page);
        for (const n of names) fact(`deleted-${n.replace(/[0-9a-f]{13}$/, '…')}`, await L.deleteBlock(page, n));
        fact('plugins-changed-by-deleting', changed(plugins, await L.readPlugins(app, page)));
        fact('home-after', await L.readHome(app, visitor));
        return;
    }

    if (mode === 'recover') {
        for (const title of ['WebFeedPlugin', 'LanguageToggleBlockPlugin']) {
            await L.openManager(page);
            const {rows} = await L.addBlock(page, title, 'Text');
            fact(`${title}-deleted`, await L.deleteBlock(page, rows[0].name));
            fact(`${title}-changed`, changed(plugins, await L.readPlugins(app, page)));
            fact(`${title}-ticked`, await L.tickPlugin(page, rows[0].name));
            fact(`${title}-changed-after`, changed(plugins, await L.readPlugins(app, page)));
        }
        fact('home', await L.readHome(app, visitor));
        fact('feed', await L.readFeed(app, visitor));
        fact('sidebar', await L.readSidebar(app, page));
        return;
    }

    // Deleting a block switches a plugin off
    await L.openManager(page);                                                         // 3
    const feed = await L.addBlock(page, 'WebFeedPlugin', 'Our feeds');
    fact('3-added', feed);
    await snap(page, '3-list');
    fact('4-deleted', await L.deleteBlock(page, newest(feed, [])));                    // 4
    let now = await L.readPlugins(app, page);                                          // 5
    fact('5-web-feed', pick(now, /webfeed/));
    fact('5-changed', changed(plugins, now));
    await page.locator('tr.gridRow[id$="-row-webfeedplugin"]').first().scrollIntoViewIfNeeded();
    await snap(page, '5-plugins');
    fact('6-home', await L.readHome(app, visitor));                                    // 6
    fact('6-feed', await L.readFeed(app, visitor));
    plugins = now;

    // Adding a block switches a plugin on
    await L.openManager(page);                                                         // 7
    const ga = await L.addBlock(page, 'GoogleAnalyticsPlugin', 'Visits');
    fact('7-added', ga);
    now = await L.readPlugins(app, page);                                              // 8
    fact('8-google-analytics', pick(now, /googleanalytics/));
    fact('8-changed', changed(plugins, now));
    await snap(page, '8-plugins');
    plugins = now;

    // A block takes a built-in block's place
    await L.openManager(page);                                                         // 9
    const lang = await L.addBlock(page, 'LanguageToggleBlockPlugin', 'Choose a language');
    fact('9-added', lang);
    const name = newest(lang, ga.rows.map((r) => r.name));
    fact('10-sidebar', await L.readSidebar(app, page));                                // 10
    await snap(page, '10-sidebar');
    fact('10-save', await L.placeInSidebar(page, [name]));
    fact('11-home', await L.readHome(app, visitor));                                   // 11
    await shot(visitor, '11-home').catch(() => {});
    await L.readPlugins(app, page);
    await L.openManager(page);
    fact('12-deleted', await L.deleteBlock(page, name));                               // 12
    now = await L.readPlugins(app, page);
    fact('12-changed', changed(plugins, now));
    fact('12-sidebar', await L.readSidebar(app, page));
    await idle(page);
});
