// Issue report docs/issues/U62-A23-plugin-upgrade-php-error-window-spins.md (U62 A23): the report's Steps to
// reproduce, walked through the screens on PKP's default test dataset (a dataset fleet, harness.md "Dataset
// fleets"). The packages are built by ./lib.js. The mode is the last argument; each runs alone:
//   steps      (default) as `admin`, Settings › Website › "Plugins": "Upload A New Plugin" h24ctest 1.0.0.0, its box
//              ticked, its row's "Upgrade" with 1.0.1.0, whose step fails with a PHP Error; the window 10 s after
//              "Save"; "Cancel"; the list after a reload.
//   gallery    the same failure from the "Plugin Gallery" tab's "Upgrade" › "OK", the gallery's list staged (lib.js).
//   variants   two other PHP Errors: a second migration failing after a first that made a table (is the table
//              undone?), and a <code> step naming no function after a
//              migration that made a table.
//   neighbour  the fix's check: an upgrade whose step fails with a database Exception, then (1.0.0.0 uploaded again)
//              one whose step works.
// The walk writes checkouts/<app>/plugins/generic/h24c*, served by every fleet of the slot: run each app as ONE
// exclusive command; the script removes them at its end.
//
// Run (main):   npm run fleet-prep -- --feature <feature> --dataset <n> --reset   (before each walk)
//               bin/app-lock.sh exclusive ojs -- env PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/plugin-upgrade-php-error-window-spins/walk.js [mode]
// 3.5:          the same with PKP_E2E_LINE=stable-3_5_0 in front of both and the line fleet's feature.
// Facts: .reports/<feature>/<id>/a23-<mode>[-<run>]-<app>.json; screens a23-*.
const {forEachApp, launch, signIn, idle, record, outDir, outFile, serverLog} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv[2] || 'steps';

forEachApp(async (app) => {
    const fact = (k, v) => {
        record(`a23-${MODE}`, {[k]: v}, {merge: true});
        console.log('[a23]', app.name, app.line || 'main', k, JSON.stringify(v).slice(0, 1100));
    };
    const P = require('../../../pages/PluginsPages.js');
    const pkg = L.buildPackages(outDir());
    const log = serverLog(app);
    L.cleanup(app);
    const {page, close} = await launch(app);
    const logged = (from) => log.since(from).map((l) => L.flat(l, 500)).slice(0, 12);
    try {
        await signIn(page, 'admin');
        const w = await L.openWebsitePlugins(page, app.contextPath);
        const list = w.list;
        const install = async (file, product, key) => {
            const {o} = await L.send(page, list, 'upload', file, product);
            fact(key, o);
            await P.pastModalCloseWindow(page);
        };
        const tick = async (product) => {
            await P.markNotices(page);
            const r = await list.tick(L.rowId(product)).then((x) => x.status()).catch((e) => L.flat(e.message, 200));
            fact(`${product}.tick`, {status: r, notices: await L.freshNotices(page, 5000)});
        };
        /** The row's "Upgrade", "Save", then the window's "Cancel" when it is still open, then a reload. */
        const upgrade = async (file, product, key) => {
            // past opcache's 2 s: a file replaced sooner is served from the old copy
            await L.sleep(3500);
            const from = log.mark();
            const {o, win} = await L.send(page, list, 'upgrade', file, product);
            fact(`${key}`, {...o, state: L.state(app, product), serverLog: logged(from)});
            await L.snap(page, `a23-${key}-after-save`);
            if (win && (await win.dialog.count())) {
                await win.cancelLink.click({timeout: 5000}).catch((e) => fact(`${key}.cancelError`, L.flat(e.message, 200)));
                await win.dialog.waitFor({state: 'detached', timeout: 5000}).catch(() => {});
                fact(`${key}.afterCancel`, {window: await L.windowFacts(win.dialog), notices: await L.freshNotices(page, 1000), row: await L.rowFacts(list, product)});
            }
            await w.reload();
            fact(`${key}.afterReload`, {row: await L.rowFacts(list, product), notices: await L.freshNotices(page, 1500)});
            await L.snap(page, `a23-${key}-after-reload`);
        };

        if (MODE === 'steps') {
            await install(pkg.test100, L.TEST, 'install');
            await tick(L.TEST);
            await L.snap(page, 'a23-installed');
            await upgrade(pkg.main101, L.TEST, 'upgrade');
        } else if (MODE === 'variants') {
            await install(pkg.step100, L.STEP, 'step.install');
            await upgrade(pkg.step101, L.STEP, 'step.upgrade');
            await install(pkg.code100, L.CODE, 'code.install');
            await upgrade(pkg.code101, L.CODE, 'code.upgrade');
        } else if (MODE === 'neighbour') {
            await install(pkg.test100, L.TEST, 'install');
            await tick(L.TEST);
            await upgrade(pkg.db101, L.TEST, 'db.upgrade');
            await install(pkg.test100, L.TEST, 'installAgain');
            await upgrade(pkg.ok101, L.TEST, 'ok.upgrade');
        } else if (MODE === 'gallery') {
            await install(pkg.test100, L.TEST, 'install');
            await tick(L.TEST);
            await L.withGallery(app, {product: L.TEST, file: pkg.main101, xmlFile: outFile('gallery.xml')}, async () => {
                await w.goto();
                const gl = await w.openGallery();
                const o = {status: L.flat(await gl.rowStatus(L.DISPLAY[L.TEST]).innerText().catch(() => null), 120)};
                const win = await gl.openDetails(L.DISPLAY[L.TEST]);
                await win.upgradeButton.click();
                const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you wish to upgrade this plugin?'});
                await confirm.waitFor({timeout: 30_000});
                await L.sleep(3500);
                const from = log.mark();
                await P.markNotices(page);
                const answered = page.waitForResponse((r) => /plugin-gallery-grid\/upgrade-plugin/.test(r.url()), {timeout: 60_000});
                await confirm.getByRole('button', {name: 'OK', exact: true}).click();
                const resp = await answered;
                o.request = {status: resp.status(), url: resp.url().replace(/^https?:\/\/[^/]+/, '').replace(/\?.*$/, '')};
                await page.waitForLoadState('load').catch(() => {});
                await idle(page).catch(() => {});
                o.notices = await L.freshNotices(page, 10_000);
                o.confirmWindow = await L.windowFacts(confirm);
                fact('gallery.upgrade', {...o, state: L.state(app, L.TEST), serverLog: logged(from)});
                await L.snap(page, 'a23-gallery-after-ok');
                await w.goto();
                fact('gallery.afterReload', {row: await L.rowFacts(list, L.TEST), notices: await L.freshNotices(page, 1500)});
            });
        } else {
            throw new Error(`unknown mode ${MODE}`);
        }
    } catch (e) {
        fact('error', L.flat(e.stack, 1200));
        await L.snap(page, 'a23-error').catch(() => {});
    } finally {
        await close().catch(() => {});
        fact('cleanup', L.cleanup(app));
    }
});
