// Neighbour check for the fix in fix.diff (U09 A15, U10 A4): with every block's
// plugin enabled, a "Page Footer" save on "Appearance" › "Setup" keeps the
// placed blocks ticked and in their order; then the same on the site's own "Setup"
// (a second journal, press or server added first). Walk it with the fix in and out.
//
// Reset first:  npm run fleet-prep -- --feature issues-ir5 --dataset 1 --reset
// Run:          PROBE_FEATURE=issues-ir5 PROBE_AGENT=ir5 PROBE_RUN=<fix|nofix> node bin/probe.js all shared/playwright/checks/issues/setup-save-refused-disabled-block/neighbour.js
const {forEachApp, launch, signIn, record} = require('../../../probe');
const L = require('./lib');

const CBM = 'customblockmanagerplugin';
const LTB = 'languagetoggleblockplugin';

forEachApp(async (app) => {
    const ctx = app.contextPath;
    const fact = (k, v) => { record('neighbour-facts', {[k]: v}, {merge: true}); console.log('[neighbour]', app.name, k, JSON.stringify(v).slice(0, 900)); };
    const {page} = await launch(app);
    await signIn(page, 'dbarnes');
    await L.openPlugins(app, page);
    await L.setPluginEnabled(page, CBM, true);
    await L.openManager(page);
    const added = await L.addBlock(page, 'u09ir5 Our Partners', 'Partner list');
    const block = added.rows.find((r) => /our-partners/.test(r.name || '')).name;
    await L.openSidebarList(app, page, ctx);
    await page.locator(`input[name="sidebar"][value="${LTB}"]`).first().check();
    await page.locator(`input[name="sidebar"][value="${block}"]`).first().check();
    fact('place', await L.saveSetup(page));
    const ticked = (list) => list.filter((o) => o.checked).map((o) => o.value);
    fact('before', ticked(await L.openSidebarList(app, page, ctx)));
    await L.typeFooter(page, 'u09ir5 footer');
    fact('footer-save', await L.saveSetup(page));
    fact('after', ticked(await L.openSidebarList(app, page, ctx)));
    fact('footer-after-reload', await L.footerText(page));

    const site = (await launch(app)).page;
    await signIn(site, 'admin');
    await L.createContext(site, app, {name: 'ir1231d Second', initials: 'IRD', path: 'ir1231dsecond', email: 'ir1231d@mailinator.com'});
    await L.openTab(app, site, 'index', 'plugins');
    await L.setPluginEnabled(site, CBM, true);
    await L.openManager(site);
    const siteBlock = (await L.addBlock(site, 'ir1231d Site News', 'Site text')).rows.find((r) => /site-news/.test(r.name || '')).name;
    const list = await L.openSidebarList(app, site, 'index');
    const own = list.find((o) => !o.checked && o.value !== siteBlock);
    for (const v of [own && own.value, siteBlock].filter(Boolean)) await site.locator(`input[name="sidebar"][value="${v}"]`).first().check();
    fact('site-place', await L.saveSetup(site));
    fact('site-before', ticked(await L.openSidebarList(app, site, 'index')));
    await L.typeFooter(site, 'ir1231d site footer');
    fact('site-footer-save', await L.saveSetup(site));
    fact('site-after', ticked(await L.openSidebarList(app, site, 'index')));
    fact('site-footer-after-reload', await L.footerText(site));
});
