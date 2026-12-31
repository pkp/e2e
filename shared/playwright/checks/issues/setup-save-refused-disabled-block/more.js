// Issue report docs/issues/U09-A15-setup-save-refused-disabled-block.md (U09 A15, U10 A4):
// the report's steps 12 to 26, walked through the screens on PKP's default test dataset
// (a dataset fleet). The kit builds nothing. Run after walk.js without a reset, or alone on a
// fresh reset (the block is added when it is not there). Fact keys follow the steps:
//   A page left open:
//   12–13. the block placed; "Appearance" › "Setup" left open in one browser tab
//   14.    "Custom Block Manager" unticked in another
//   15–16. in the first tab: "Page Footer" and another block ticked, "Save"; the block itself unticked, "Save"
//   A deleted block, its plugin on:
//   17–18. "Custom Block Manager" ticked, the block placed
//   19.    "Manage Custom Blocks" › the block's "Delete" › "OK"
//   20–21. "Setup" loaded again: "Page Footer", "Save"
//   The site's own sidebar:
//   22.    `admin` adds a second journal (press, server): with one alone the site has no such tab
//   23–24. the site's "Custom Block Manager": a block added and placed
//   25–26. the block deleted; "Setup" loaded again: "Page Footer", "Save"
//   way-round-…  the site's list as offered; a listed block ticked with the footer, "Save"
//
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/setup-save-refused-disabled-block/more.js
// Run (3.5):    the same with PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front
// Facts: .reports/<feature>/<id>/more-facts[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, idle} = require('../../../probe');
const L = require('./lib');

const CBM = 'customblockmanagerplugin';
const BLOCK = 'u09ir5-our-partners';

forEachApp(async (app) => {
    const ctx = app.contextPath;
    const fact = (k, v) => { record('more-facts', {[k]: v}, {merge: true}); console.log('[more]', app.name, k, JSON.stringify(v).slice(0, 700)); };
    const snap = async (page, name) => { record(name, await screen(page)); await shot(page, name).catch(() => {}); };
    const ticked = (list) => list.filter((o) => o.checked || /custom block/i.test(o.label)).map((o) => `${o.checked ? '[x]' : '[ ]'} ${o.label.split('\n')[0]}`);
    const boxes = (page) => page.locator('input[name="sidebar"]').evaluateAll((els) => els.map((e) => ({value: e.value, checked: e.checked, label: (e.closest('label') || e.parentElement).innerText.trim()})));
    const box = (page, v) => page.locator(`input[name="sidebar"][value="${v}"]`).first();
    /** The first unticked block of the application's own, to change the list with. */
    const other = async (page) => (await boxes(page)).filter((o) => !o.checked && !/custom block/i.test(o.label))[0].value;
    const {page} = await launch(app);
    const errs = L.scriptErrors(page);

    await signIn(page, 'dbarnes');
    await L.openPlugins(app, page);
    await L.setPluginEnabled(page, CBM, true);
    let rows = await L.openManager(page);
    if (!rows.some((r) => r.name === BLOCK)) rows = (await L.addBlock(page, 'u09ir5 Our Partners', 'Partner list')).rows;
    fact('12-blocks', rows.map((r) => r.name));

    await L.openSidebarList(app, page, ctx);                                         // 12
    await box(page, BLOCK).check();
    fact('12-save', await L.saveSetup(page));
    fact('13-left-open', ticked(await L.openSidebarList(app, page, ctx)));           // 13
    const second = await page.context().newPage();                                   // 14
    await L.openPlugins(app, second);
    fact('14-disable', await L.setPluginEnabled(second, CBM, false));
    fact('15-still-listed', ticked(await boxes(page)));                              // 15
    await L.typeFooter(page, 'ir1231d open page');
    const extra = await other(page);
    await box(page, extra).check();
    fact('15-save-list-changed', {ticked: extra, ...(await L.saveSetup(page))});
    await snap(page, 'a4-15-refused');
    await box(page, BLOCK).uncheck();                                                // 16
    fact('16-save-block-unticked', await L.saveSetup(page));
    fact('16-after-reload', {list: ticked(await L.openSidebarList(app, page, ctx)), footer: await L.footerText(page)});

    await L.openPlugins(app, second);                                                // 17
    fact('17-enable', await L.setPluginEnabled(second, CBM, true));
    await second.close();
    await L.openSidebarList(app, page, ctx);                                         // 18
    await box(page, BLOCK).check();
    fact('18-save', await L.saveSetup(page));
    await L.openPlugins(app, page);                                                  // 19
    await L.openManager(page);
    fact('19-delete', await L.deleteBlock(page, BLOCK));
    fact('20-list', ticked(await L.openSidebarList(app, page, ctx)));                // 20
    await L.typeFooter(page, ' ir1231d deleted');                                    // 21
    fact('21-save', await L.saveSetup(page));
    await snap(page, 'a15-21-refused');
    await L.openSidebarList(app, page, ctx);
    fact('21-footer-after-reload', await L.footerText(page));

    const site = (await launch(app)).page;                                           // 22
    await signIn(site, 'admin');
    fact('22-second', await L.createContext(site, app, {name: 'ir1231d Second', initials: 'IRD', path: 'ir1231dsecond', email: 'ir1231d@mailinator.com'}));
    await L.openTab(app, site, 'index', 'plugins');                                  // 23
    fact('23-enable', await L.setPluginEnabled(site, CBM, true));
    await L.openManager(site);
    const added = await L.addBlock(site, 'ir1231d Site News', 'Site text');
    const siteBlock = added.rows.find((r) => /site-news/.test(r.name || '')).name;
    fact('23-add', {status: added.status, siteBlock});
    await L.openSidebarList(app, site, 'index');                                     // 24
    await box(site, siteBlock).check();
    fact('24-save', await L.saveSetup(site));
    await L.openTab(app, site, 'index', 'plugins');                                  // 25
    await L.openManager(site);
    fact('25-delete', await L.deleteBlock(site, siteBlock));
    fact('26-list', ticked(await L.openSidebarList(app, site, 'index')));            // 26
    await L.typeFooter(site, 'ir1231d site footer');
    fact('26-save', await L.saveSetup(site));
    await snap(site, 'a15-26-refused');
    await L.openSidebarList(app, site, 'index');
    fact('26-footer-after-reload', await L.footerText(site));
    await L.openSidebarList(app, site, 'index');                                     // the way round, on the site's own list
    fact('way-round-site-offered', (await boxes(site)).map((o) => o.label.split('\n')[0]));
    await box(site, await other(site)).check();
    await L.typeFooter(site, 'ir1231d site way round');
    fact('way-round-site-save', await L.saveSetup(site));
    await L.openSidebarList(app, site, 'index');
    fact('way-round-site-footer', await L.footerText(site));
    fact('scriptErrors-all', errs);
});
