// Issue report docs/issues/pkp-lib-9345-worker-jobs-skip-journal-plugins.md (pkp/pkp-lib#9345), the
// same fault with a plugin PKP publishes: OJS 3.5, the Funding plugin 3.5.0.3 from the Plugin Gallery
// (https://github.com/pkp/funding/releases/download/3.5.0.3/funding-stable-3_5_0.tar.gz, md5 e1e0b75086d9de03d7c01b3ca8e86b77, its archive named in
// FUNDING_TGZ), which writes an article's funders into the file the Crossref plugin sends.
//   1  `admin` uploads the archive; `dbarnes` ticks "Funding data" and "Crossref Manager Plugin"
//   2  DOI prefix 10.1234; "Registration": Crossref, depositor name and email
//   3  article 17's workflow, "Funding data", "Add funder": one funder, one grant number
//   4  [queues] job_runner = Off; DOIs page: "Assign DOIs", "Deposit DOIs" on article 17
//   5  `php lib/pkp/tools/jobs.php run`; the file sent to Crossref (lib.js watchSent copies it)
//   6  the control: "Export DOIs" on article 17; job_runner = On, "Deposit DOIs" again, the file sent
// The funder box looks funders up on api.crossref.org from the browser; the script answers those
// requests itself. The install reaches no agency ([proxy] at a dead port), so each deposit ends unsent.
// The run puts a plugin folder into the checkout and removes it at the end: exclusive lock.
//   PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-lt24a-3_5 --dataset 1 --reset
//   PKP_E2E_LINE=stable-3_5_0 bin/app-lock.sh exclusive ojs -- env FUNDING_TGZ=<archive> PROBE_RUN=r35 PROBE_FEATURE=issues-lt24a-3_5 PROBE_AGENT=lt24a node bin/probe.js ojs shared/playwright/checks/issues/worker-jobs-skip-journal-plugins/funding.js
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, idle, outFile, serverLog} = require('../../../probe');
const L = require('./lib');

const T = 30_000;
const ID = 17;
const FUNDER = 'National Science Foundation [https://doi.org/10.13039/100000001]';

forEachApp(async (app) => {
    if (!app.dataset || app.name !== 'ojs' || !app.line || app.line === 'main') throw new Error('funding.js runs on OJS 3.5, on a dataset fleet');
    const {expect} = require('@playwright/test');
    const {DoiSettings, DoisPage} = require('../../../pages/DoisPages.js');
    const {WebsitePluginsPage} = require('../../../pages/PluginsPages');
    const ctx = app.contextPath;
    const facts = {app: app.name, line: app.line};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${L.flat(JSON.stringify(v), 1800)}`);
    };
    const temp = L.tempDir(app);
    const watcher = L.watchSent(temp, outFile('sent.xml').replace(/\.xml$/, ''));
    const slog = serverLog(app);
    const from = slog.mark();
    const {page, close} = await launch(app);
    await page.route(/^https:\/\/api\.crossref\.org\/funders/, (r) => r.fulfill({status: 200, contentType: 'application/json', headers: {'access-control-allow-origin': '*'},
        body: JSON.stringify(/\/funders\/\d+/.test(r.request().url()) ? {status: 'ok', message: {descendants: ['100000001'], 'hierarchy-names': {}}} : {status: 'ok', message: {items: []}})}));
    try {
        fact('0 job_runner', L.setRunner(app, 'Off'));
        // 1
        await signIn(page, 'admin', {contextPath: ctx});
        const site = new WebsitePluginsPage(page, ctx);
        await site.goto();
        const res = await site.list.upload(process.env.FUNDING_TGZ);
        fact('1 upload', {status: res.status(), body: L.flat(await res.text().catch(() => null), 200)});
        await signIn(page, 'dbarnes', {contextPath: ctx});
        fact('1 funding on', await L.enablePlugin(app, page, ctx, 'FundingPlugin'));
        const settings = new DoiSettings(page, ctx);
        const dois = new DoisPage(page, ctx);
        await settings.gotoPlugins('crossrefplugin');
        await settings.setPluginEnabled('crossrefplugin', true);
        // 2
        await settings.goto('Setup');
        await settings.prefixBox().fill('10.1234');
        fact('2 setup', (await settings.save(settings.setup)).status());
        await settings.goto('Registration');
        await settings.chooseAgency('Crossref');
        for (const [name, value] of Object.entries({depositorName: 'Public Knowledge Project', depositorEmail: 'dbarnes@mailinator.com'})) {
            await expect(settings.field(name)).toBeVisible({timeout: T});
            await settings.field(name).fill(value);
        }
        fact('2 registration', (await settings.save(settings.registration)).status());
        // 3
        await page.goto(app.url(`/index.php/${ctx}/en/dashboard/editorial?workflowSubmissionId=${ID}`));
        await idle(page).catch(() => {});
        await page.getByRole('link', {name: 'Funding data', exact: true}).first().click();
        await page.getByRole('link', {name: 'Add funder', exact: true}).first().click({timeout: T});
        const form = page.locator('#funderForm');
        await form.waitFor({timeout: T});
        await idle(page).catch(() => {});
        const tags = form.locator('ul.tagit input.ui-autocomplete-input, ul.tagit li.tagit-new input');
        await tags.first().fill(FUNDER);
        await tags.first().press('Enter');
        await tags.nth(1).fill('NSF-2026-17').catch(async () => { await tags.last().fill('NSF-2026-17'); });
        await tags.last().press('Enter').catch(() => {});
        await shot(page, 'funding-3-form');
        const saved = page.waitForResponse((r) => /update-funder|updateFunder/.test(r.url()), {timeout: T}).catch(() => null);
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        const r3 = await saved;
        await form.waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await idle(page).catch(() => {});
        await L.sleep(1000);
        record('funding-3-grid', await screen(page));
        await shot(page, 'funding-3-grid');
        fact('3 funder', {status: r3 ? r3.status() : null, grid: L.flat(await page.locator('[id*="fundergrid"]').first().innerText().catch(() => null), 300)});
        // 4
        await dois.goto();
        await dois.row(ID).waitFor({timeout: T});
        fact('4 assign', (await dois.runBulk('Assign DOIs', [ID])).status());
        fact('4 deposit', (await dois.runBulk('Deposit DOIs', [ID])).status());
        fact('4 sent before the worker', watcher.list());
        // 5
        fact('5 worker', L.worker(app));
        await L.sleep(1500);
        const byWorker = watcher.list();
        fact('5 file the worker sent', byWorker);
        // 6
        await dois.goto();
        await dois.row(ID).waitFor({timeout: T});
        const before = new Set(fs.readdirSync(temp));
        await dois.tick([ID]);
        const dialog = await dois.chooseBulkAction('Export DOIs');
        const acted = page.waitForResponse((r) => /\/api\/v1\/dois\/.*export/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
        await dialog.getByRole('button', {name: 'Export DOIs', exact: true}).click();
        fact('6 export', (await acted).status());
        await L.sleep(1500);
        fact('6 file the export built', fs.readdirSync(temp).filter((f) => !before.has(f) && /^crossrefplugin-.*\.xml$/.test(f)).map((f) => L.readCrossrefFile(path.join(temp, f))));
        fact('6 job_runner', L.setRunner(app, 'On'));
        const known = new Set(watcher.list().map((f) => f.file));
        await dois.goto();
        await dois.row(ID).waitFor({timeout: T});
        fact('6 deposit again', (await dois.runBulk('Deposit DOIs', [ID])).status());
        for (let i = 0; i < 4; i++) {
            await page.goto(app.url(`/index.php/${ctx}/about`));
            await L.sleep(2500);
        }
        fact('6 file a request sent', watcher.list().filter((f) => !known.has(f.file)));
    } catch (e) {
        fact('error', L.flat(e.stack, 600));
        await shot(page, 'funding-error').catch(() => {});
        record('funding-error', await screen(page).catch(() => null));
    } finally {
        L.setRunner(app, 'On');
        watcher.stop();
        const dir = path.join(app.root, 'plugins/generic/funding');
        fs.rmSync(dir, {recursive: true, force: true});
        fact('funding removed', !fs.existsSync(dir));
        fact('server log', slog.since(from).map((l) => L.flat(l, 300)).slice(0, 12));
        record('funding-facts', facts);
        await close();
    }
});
