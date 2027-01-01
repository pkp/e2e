// Issue walk of docs/issues/pkp-lib-14153-refused-actions-show-raw-codes.md (pkp/pkp-lib#14153): refusals that
// print a locale key that does not exist. On PKP's default test dataset (harness.md "Dataset fleets").
// No assertions: every step is recorded, and a step that throws is kept as `threw`.
//
// MODE=steps (default), the report's Steps:
//   reviewer (OJS submission 7, phudson; OMP book 16, agallego): dbarnes records "Decline Submission",
//     then the reviewer opens their review and presses "Add" in its discussions panel;
//   plugin (OJS, OMP, OPS; main only, 3.5 has no such setting): admin's "Upgrade Plugin" window of
//     "Web Feed Plugin" left open, allow_plugin_install = off in config.inc.php, a file chosen, "Save".
// MODE=nb, what the fix must leave alone: the reviewer's "Add" on a submission that is not declined;
//   "Upgrade" with the setting on (the installed version again); "Upload A New Plugin" left open the
//   same way as in the steps. Reset the fleet between the two modes.
// MODE=after (OJS, OMP), on the fleet MODE=steps just left, no reset: the reviewer presses "OK" on the
//   "Error" window, fills in "Name" and the message and presses "Save".
//
// The config line is put back at the end. Nothing is installed: both uploads are refused.
// Run: PROBE_FEATURE=<f> PROBE_AGENT=<id> node bin/probe.js <app|all> \
//        shared/playwright/checks/issues/missing-locale-keys-raw-refusals/walk.js
// (3.5: PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front). Facts: .reports/<f>/<id>/facts-<mode>[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, idle, serverLog} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'steps';
const REVIEW = {ojs: {id: 7, reviewer: 'phudson'}, omp: {id: 16, reviewer: 'agallego'}};

forEachApp(async (app) => {
    const is35 = app.line === 'stable-3_5_0';
    const o = {app: app.name, line: app.line || 'main', mode: MODE};
    const log = serverLog(app);
    const {page, close} = await launch(app);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    const step = async (key, fn) => {
        const from = log.mark();
        try { o[key] = await fn(); } catch (e) { o[key] = {threw: L.flat(e.message, 500)}; }
        const lines = log.since(from);
        if (lines && lines.length) o[`${key}_serverLog`] = lines.slice(0, 10);
        o[`${key}_notices`] = (await screen(page).catch(() => ({}))).notices;
        await shot(page, `${MODE}-${key}`).catch(() => {});
        record(`facts-${MODE}`, o);
        console.log(`[${app.name} ${MODE}] ${key}`, JSON.stringify(o[key]).slice(0, 2500), JSON.stringify(o[`${key}_notices`]));
    };
    const r = REVIEW[app.name];
    try {
        if (r) {
            if (MODE === 'steps') {
                await step('decline', async () => {
                    await signIn(page, 'dbarnes', {contextPath: app.contextPath});
                    await L.openWorkflow(page, app, r.id, 'Decline Submission');
                    return L.recordDecision(page, 'Decline Submission');
                });
            }
            await step('reviewerPage', async () => {
                await signIn(page, r.reviewer, {contextPath: app.contextPath});
                await page.goto(app.url(`/index.php/${app.contextPath}/en/reviewer/submission/${r.id}`));
                await idle(page);
                return {url: page.url(), main: L.flat((await screen(page)).text.main, 900)};
            });
            await step('add', () => L.pressAdd(page));
            await step('afterOk', async () => {
                const error = page.getByRole('dialog', {name: 'Error', exact: true});
                if (!(await error.count())) return {error: 'no Error window'};
                await error.getByRole('button', {name: 'OK', exact: true}).click();
                await L.sleep(1000);
                return {left: (await page.locator('[role="dialog"]:visible').allInnerTexts()).map((t) => L.flat(t, 900))};
            });
        }
        if (r && MODE === 'after') {
            await step('save', async () => {
                const win = page.locator('[role="dialog"]:visible').filter({has: page.locator('input[name=title]')}).last();
                const participants = await win.locator('input[type=checkbox][name=participants]').count();
                await win.locator('input[name=title]').fill('Late question lr0101c');
                await page.frameLocator('iframe[id^="discussionForm-description"]').locator('body').fill('May I still see the decision?');
                const answers = [];
                page.on('response', (x) => { if (/\/tasks(\?|$)/.test(x.url()) && x.request().method() === 'POST') answers.push(x); });
                await win.getByRole('button', {name: 'Save', exact: true}).click();
                await idle(page);
                await L.sleep(1500);
                const bodies = await Promise.all(answers.map(async (x) => ({status: x.status(), body: L.flat(await x.text(), 500)})));
                return {participants, answers: bodies, windows: (await page.locator('[role="dialog"]:visible').allInnerTexts()).map((t) => L.flat(t, 2500))};
            });
        }
        if (!is35 && MODE !== 'after') {
            const {WebsitePluginsPage} = require('../../../pages/PluginsPages');
            const file = L.packWebFeed(app);
            const saveIn = async (win, policy) => {
                if (policy) L.setInstallPolicy(app, policy);
                await screen(page); // empties the notices read so far
                await win.chooseFile(file);
                const res = await win.save();
                await L.sleep(1500);
                return {status: res.status(), windowOpen: await win.dialog.count(), notices: (await screen(page)).notices};
            };
            try {
                await signIn(page, 'admin');
                const site = new WebsitePluginsPage(page, app.contextPath);
                await site.goto();
                if (MODE === 'steps') {
                    await step('upgradeOff', async () => saveIn(await site.list.openUpgrade('webfeedplugin'), 'off'));
                } else {
                    await step('upgradeOn', async () => saveIn(await site.list.openUpgrade('webfeedplugin'), null));
                    await site.goto();
                    await step('uploadOff', async () => saveIn(await site.list.openUpload(), 'off'));
                }
            } finally {
                L.setInstallPolicy(app, 'on');
            }
        }
    } finally {
        record(`facts-${MODE}`, o);
        await close();
    }
});
