// Issue report docs/issues/pkp-lib-9573-broken-plugin-upload-says-please-upgrade.md (pkp/pkp-lib#9573): the report's
// Steps, walked through the screens on PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets").
// Every mode: `admin`, Settings › Website › "Plugins", "Google Analytics Plugin" ticked.
//   steps      its main file deleted on the server; the page reloaded; "Upload A New Plugin" 1.0.1.0; reloaded.
//   same       the same with the release it had, 1.0.0.0; then, broken again, with an older 0.9.0.0.
//   empty      the folder emptied; "Upload A New Plugin" 1.0.1.0.
//   code       the main file present but failing at load (it extends a class this version lacks); 1.0.1.0.
//   step       the main file deleted; a 1.0.1.0 whose upgrade.xml creates a table (does its step run?).
//   folder     way round: the whole folder deleted; the same 1.0.1.0 with the step.
//   gallery    way round: the main file deleted; the "Plugin Gallery" tab's status and "Upgrade" for a newer release,
//              and its status when its newest release is the one recorded.
//   neighbour  the fix's check, plugin healthy: "Upload A New Plugin" 1.0.0.0, then 1.0.1.0 (both to stay refused),
//              then the row's "Upgrade" 1.0.1.0.
//   case:<plugin>:<how>:<version>  a plugin whose install migration creates its tables without a check, its box
//              unticked: <plugin> sp (Static Pages, OJS and OMP) or theme (a scratch theme, installed on screen
//              first); <how> file, code or folder; <version> same, newer or step (a newer one with the step).
//              A server whose opcache is off (PHP_INI_SCAN_DIR=:<dir with opcache.enable=0> npm run probe-servers
//              -- --start --dataset 2) loads a repaired class file within the same request; with it on, it may not.
// The walk breaks a folder of the app checkout every fleet serves: run it under the EXCLUSIVE app lock; the script puts
// the folder back at its end (a killed run: restore the plugin's folder from its copy in the run folder, `bak-<app>`).
//
// Run (main):  npm run fleet-prep -- --feature issues-lt29l --dataset 2 --reset      (before each mode)
//   bin/app-lock.sh exclusive ojs -- env PROBE_FEATURE=issues-lt29l PROBE_AGENT=lt29l node bin/probe.js ojs shared/playwright/checks/issues/broken-plugin-upload-says-please-upgrade/walk.js steps
// 3.5: the same with PKP_E2E_LINE=stable-3_5_0 in front, feature issues-lt29l-3_5, PROBE_RUN=r35.
// Facts: .reports/<feature>/lt29l/facts-<mode>[-<run>]-<app>.json
const path = require('path');
const {forEachApp, launch, signIn, record, outDir, outFile, serverLog, idle} = require('../../../probe');
const L = require('./lib');

const [MODE, CASE_PLUGIN, CASE_HOW, CASE_VERSION] = (process.argv[2] || 'steps').split(':');
const TAG = [MODE, CASE_PLUGIN, CASE_HOW, CASE_VERSION].filter(Boolean).join('-');
const HOW = {steps: 'file', same: 'file', empty: 'empty', code: 'code', step: 'file', folder: 'folder', gallery: 'file'};

forEachApp(async (app) => {
    const p = L.PLUGINS[CASE_PLUGIN || 'ga'];
    const fact = (k, v) => {
        record(`facts-${TAG}`, {[k]: v}, {merge: true});
        console.log('[lt29l]', app.name, TAG, k, JSON.stringify(v).slice(0, 900));
    };
    const bak = path.join(outDir(), `bak-${app.name}`);
    L.backup(app, p, bak);
    const pkg = L.buildPackages(p, bak, path.join(outDir(), `pkg-${app.name}`));
    const log = serverLog(app);
    const {page, close} = await launch(app);
    try {
        await signIn(page, 'admin', {contextPath: app.contextPath});
        const w = await L.openWebsitePlugins(page, app.contextPath);
        const list = w.list;
        fact('before', {row: await L.rowFacts(list, p), state: L.state(app, p)});
        if (MODE === 'case') {
            if (p.scratch) fact('installed', {...(await L.send(page, list, 'upload', pkg.same, p)), state: L.state(app, p)});
        } else {
            fact('tick', await L.tick(page, list, p));
        }

        const breakAndReload = async (how, key) => {
            L.breakPlugin(app, p, how);
            await L.sleep(2500); // PHP's opcache serves a deleted file for up to opcache.revalidate_freq, 2 s
            const from = log.mark();
            await w.goto();
            fact(`${key}.broken`, {row: await L.rowFacts(list, p), state: L.state(app, p), serverLog: log.since(from).slice(0, 3).map((l) => L.flat(l, 200)), logLines: log.since(from).length});
            await L.snap(page, `${TAG}-${key}-broken`);
        };
        const sendAndReload = async (via, file, key) => {
            const from = log.mark();
            const o = await L.send(page, list, via, file, p);
            fact(`${key}.sent`, {...o, state: L.state(app, p), serverLog: log.since(from).slice(0, 4).map((l) => L.flat(l, 300))});
            await L.snap(page, `${TAG}-${key}-sent`);
            await w.goto();
            fact(`${key}.reloaded`, {row: await L.rowFacts(list, p), state: L.state(app, p)});
            await L.snap(page, `${TAG}-${key}-reloaded`);
        };

        if (['steps', 'empty', 'code'].includes(MODE)) {
            await breakAndReload(HOW[MODE], 'newer');
            await sendAndReload('upload', pkg.newer, 'newer');
        } else if (MODE === 'same') {
            await breakAndReload('file', 'same');
            await sendAndReload('upload', pkg.same, 'same');
            if (L.state(app, p).mainFile) await breakAndReload('file', 'older');
            await sendAndReload('upload', pkg.older, 'older');
        } else if (MODE === 'case') {
            await breakAndReload(CASE_HOW, 'case');
            await sendAndReload('upload', {same: pkg.same, newer: pkg.newer, step: pkg.newerStep}[CASE_VERSION], 'case');
        } else if (MODE === 'step' || MODE === 'folder') {
            await breakAndReload(HOW[MODE], 'step');
            await sendAndReload('upload', pkg.newerStep, 'step');
        } else if (MODE === 'neighbour') {
            await sendAndReload('upload', pkg.same, 'healthySame');
            await sendAndReload('upload', pkg.newer, 'healthyNewer');
            await sendAndReload('upgrade', pkg.newerStep, 'healthyUpgrade');
        } else if (MODE === 'gallery') {
            const P = require('../../../pages/PluginsPages.js');
            await breakAndReload('file', 'gallery');
            await L.withGallery(app, p, {file: pkg.same, release: '1.0.0.0', xmlFile: outFile('gallery-same.xml')}, async () => {
                await w.goto();
                const gl = await w.openGallery();
                const o = {status: L.flat(await gl.rowStatus(p.display).innerText().catch(() => null), 120)};
                const win = await gl.openDetails(p.display);
                o.upgradeButton = await win.upgradeButton.count();
                o.installButton = await win.installButton.count();
                o.sentence = L.flat(await win.statusSentence.innerText({timeout: 3000}).catch(() => null), 200);
                fact('gallery.sameRelease', o);
                await L.snap(page, 'gallery-same');
            });
            await L.withGallery(app, p, {file: pkg.newerStep, release: '1.0.1.0', xmlFile: outFile('gallery-newer.xml')}, async () => {
                await w.goto();
                const gl = await w.openGallery();
                const o = {status: L.flat(await gl.rowStatus(p.display).innerText().catch(() => null), 120)};
                const win = await gl.openDetails(p.display);
                await win.upgradeButton.click();
                const confirm = page.getByRole('dialog').filter({hasText: 'Are you sure you wish to upgrade this plugin?'});
                await confirm.waitFor({timeout: 30_000});
                await L.sleep(1000);
                await P.markNotices(page);
                const answered = page.waitForResponse((r) => /plugin-gallery-grid\/upgrade-plugin/.test(r.url()), {timeout: 60_000});
                await confirm.getByRole('button', {name: 'OK', exact: true}).click();
                o.status200 = (await answered).status();
                await page.waitForLoadState('load').catch(() => {});
                await idle(page).catch(() => {});
                o.notices = await L.freshNotices(page, 10_000);
                fact('gallery.upgrade', {...o, state: L.state(app, p)});
                await L.snap(page, 'gallery-after-ok');
                await w.goto();
                fact('gallery.reloaded', {row: await L.rowFacts(list, p), state: L.state(app, p)});
            });
        } else {
            throw new Error(`unknown mode ${MODE}`);
        }
    } catch (e) {
        fact('error', L.flat(e.stack, 1200));
        await L.snap(page, `${TAG}-error`).catch(() => {});
    } finally {
        await close().catch(() => {});
        fact('restored', L.restore(app, p, bak) || 'as git has it');
    }
});
