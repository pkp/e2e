// Issue report docs/issues/pkp-lib-10241-journal-path-index-shadowed-by-site.md (pkp/pkp-lib#10241):
// the report's Steps to reproduce, walked through the screens on PKP's default test datasets
// (a dataset fleet, harness.md "Dataset fleets"). The script builds nothing the steps do not say.
//   (default)  as `admin`, Hosted Journals › "Create Journal" with the path "index", "Save"; its
//              address opened, and its name pressed in the site's list; its "Edit" with another
//              path; its "Remove"; then `publicknowledge` moved to "index" through "Edit", its
//              address opened, and "Edit" back. A step whose journal the save refused to make
//              (the fix in) is recorded as skipped.
//   neighbour  (the fix's check): "Create Journal" with "indexes", "Index", "publicknowledge" and
//              "0", and an "Edit" of `publicknowledge` that leaves its path alone.
//   wizard     what is left to the administrator once the site's one journal is at "index": signed
//              out, the Login page typed and signed in at; the row's "Settings wizard", "Journal" tab,
//              "Path" back to "publicknowledge"; a second journal, not enabled, and the site's home
//              page again; the `index` row's "Remove".
//
// Run (main):   npm run fleet-prep -- --feature <feature> --dataset <n> --reset   (before each run)
//               PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/journal-path-index-shadowed-by-site/walk.js [neighbour|wizard]
// 3.5: the same with PKP_E2E_LINE=stable-3_5_0 in front.
// Facts: .reports/<feature>/<id>/index-facts[-<run>]-<app>.json
const {forEachApp, launch, signIn, signOut, screen, shot, record} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv[2] || 'steps';

forEachApp(async (app) => {
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
    const W = L.WORDS[app.name];
    const fact = (k, v) => {
        record('index-facts', {[k]: v}, {merge: true});
        console.log('[index]', app.name, k, JSON.stringify(v).slice(0, 1500));
    };
    const snap = async (page, name) => {
        record(name, await screen(page).catch((e) => ({error: String(e)})));
        await shot(page, name).catch(() => {});
    };
    const {page} = await launch(app);
    const hosted = new HostedJournalsPage(page, W);

    const create = async (label, path) => {
        await hosted.goto();
        const win = await hosted.openCreate();
        await L.fillCreate(win, W.noun, path);
        const res = await L.saveAndRead(page, win.form);
        await snap(page, label);
        fact(label, {...L.pathFacts(res), paths: L.paths(app)});
    };
    const edit = async (label, from, to) => {
        await hosted.goto();
        const win = await hosted.openEdit(from);
        if (to !== null) await win.type(win.path, to);
        const res = await L.saveAndRead(page, win.form);
        await snap(page, label);
        fact(label, {...L.pathFacts(res), paths: L.paths(app)});
    };
    const open = async (label, path) => {
        const home = await L.openHome(page, path);
        await snap(page, label);
        fact(label, home);
        return home;
    };

    await signIn(page, 'admin');

    if (MODE === 'neighbour') {
        for (const p of ['indexes', 'Index']) {
            await create(`nb-create-${p}`, p);
            await open(`nb-home-${p}`, p);
        }
        await create('nb-create-taken', 'publicknowledge');
        await create('nb-create-0', '0');
        await edit('nb-edit-unchanged', 'publicknowledge', null);
        await open('nb-home-publicknowledge', 'publicknowledge');
        return;
    }

    if (MODE === 'wizard') {
        await edit('wz-move', 'publicknowledge', 'index');
        await open('wz-home-loop', '');
        // The Login page typed by its address: the home page cannot lead to it.
        await signOut(page).catch((e) => fact('wz-signout-landing', L.flat(e)));
        const signedIn = await signIn(page, 'admin').then(() => 'ok', (e) => L.flat(e));
        await page.waitForTimeout(1500);
        await snap(page, 'wz-signed-in');
        fact('wz-signed-in', {signedIn, url: page.url().replace(/^https?:\/\/[^/]+/, ''), title: await page.title().catch(() => null)});
        await hosted.goto();
        const wizard = await hosted.openWizard('index', W.wizard);
        const tab = await wizard.journalForm();
        await tab.form.locator('#context-urlPath-control').fill('publicknowledge');
        const saved = await L.saveAndRead(page, tab.form);
        await snap(page, 'wz-save');
        fact('wz-save', {...L.pathFacts(saved), paths: L.paths(app)});
        // A second journal, left not enabled: the site still has one enabled journal.
        await hosted.goto();
        const second = await hosted.openCreate();
        await L.fillCreate(second, W.noun, 'lt29d', false);
        await L.saveAndRead(page, second.form);
        fact('wz-second', {paths: L.paths(app)});
        await open('wz-home-second-not-enabled', '');
        await hosted.goto();
        const answer = await hosted.confirmRemove(await hosted.openRemove('index'));
        fact('wz-remove', {status: answer.status(), paths: L.paths(app)});
        return;
    }

    // 2–5: "Create Journal", the form filled, "index" in "Path", "Save".
    await create('step5-create', 'index');
    if (L.paths(app).includes('index')) {
        // 6: its address, then its name in the site's list.
        await open('step6-address', 'index');
        const link = page.locator('.journals li h3 a, .presses li h3 a, .servers li h3 a').filter({hasText: 'lt29d'}).first();
        if (await link.count()) {
            await link.click();
            await page.waitForLoadState('domcontentloaded');
            await snap(page, 'step6-pressed');
            fact('step6-pressed', {url: page.url().replace(/^https?:\/\/[^/]+/, ''), title: await page.title(), bodyClass: await page.locator('body').getAttribute('class')});
        }
        // 7: "Edit" to another path.
        await edit('step7-edit-away', 'index', 'lt29d');
        // 8: "Remove", "OK".
        if (L.paths(app).includes('index')) {
            await hosted.goto();
            const answer = await hosted.confirmRemove(await hosted.openRemove('index'));
            fact('step8-remove', {status: answer.status(), paths: L.paths(app)});
        }
    } else {
        fact('steps6-8', 'skipped: no journal at "index"');
    }

    // 9: the dataset's own journal moved to "index".
    await edit('step9-move', 'publicknowledge', 'index');
    // 10: its new and old addresses, and the site's own.
    await open('step10-index', 'index');
    await open('step10-old', 'publicknowledge');
    await open('step10-site', '');
    // 11: "Edit" back.
    if (L.paths(app).includes('index')) await edit('step11-back', 'index', 'publicknowledge');
    else fact('step11-back', 'skipped: no journal at "index"');
});
