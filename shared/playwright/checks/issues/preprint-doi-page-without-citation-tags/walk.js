// Issue report docs/issues/pkp-lib-7222-preprint-doi-page-without-citation-tags.md (pkp/pkp-lib#7222): the address
// a preprint server registers with Crossref for the current version's DOI is its version address, whose page has
// neither the "citation_" tags nor a canonical link; the preprint's own address has the tags. A journal on `main`
// with "DOI Versioning" "Yes" does the same. Takes the report's Steps through the screens on a dataset fleet
// freshly reset to PKP's default test dataset, as `dbarnes` on `publicknowledge`: OPS preprint 2, OJS article 17.
// A press has no Crossref plugin. The kit builds nothing.
//
// No WALK (the Steps):
//   1. sign in as dbarnes
//   2. Settings › Website › "Plugins": tick "Crossref Manager Plugin" (and read the Google Scholar row)
//   3. DOIs › "Setup": "DOI Prefix" 10.1234 ("DOI Versioning" "Yes", OPS's own default), "Save"
//   4. "Registration": "Crossref", depositor name and email (OJS main: "Update Policy DOI"), "Save"
//   5. "DOIs": tick the item, "Assign DOIs"
//   6. "Export DOIs"; read the address of the DOI in the file, from the files dir's temp/ folder (on 3.5 the test
//      installs cannot fetch Crossref's schema, so nothing downloads)
//   7. signed out, open that address and read the page's source
//   8. the same for the item's own address
// WALK=no (from a fresh reset): the Steps with "DOI Versioning" "No".
// WALK=version (after the Steps, same install): "Mark DOIs Registered", "Create New Version" "Major Revision", "Post"/"Publish",
//   "Export DOIs"; then the pages of both versions' addresses and the item's own.
// WALK=read (after either): those pages again, nothing changed (the neighbour with the fix in and out).
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset --apps <app>
// Run:          [WALK=no|version|read] PROBE_FEATURE=<feature> PROBE_AGENT=lt30f node bin/probe.js <ops|ojs> \
//                 shared/playwright/checks/issues/preprint-doi-page-without-citation-tags/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35, the line fleet's feature, in front of both.
// The fix:      node bin/try-fix.js apply …/fix-<app>.diff <app> (PROBE_RUN=fix, nb-in; nb-out with the fix out)
// Facts: .reports/<feature>/lt30f/7222-<mode>-facts[-<run>]-<app>.json
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, sql, outFile, serverLog} = require('../../../probe');
const {REPO, exportedFiles, worksOf, storedVersions, headOf, createVersion, publishLatest, createVersion35, publish35} = require('./lib');

const MODE = process.env.WALK || 'steps';
const T = 30_000;
const PREFIX = '10.1234';
const ITEM = {ops: {sid: 2, page: 'preprint', post: 'Post', group: 'Preprint'}, ojs: {sid: 17, page: 'article', post: 'Publish', group: 'Publication'}};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    if (!['steps', 'no', 'version', 'read'].includes(MODE)) throw new Error(`WALK must be unset, no, version or read, not ${MODE}`);
    const item = ITEM[app.name];
    if (!item) {
        console.log(`[7222] ${app.name}: no Crossref plugin; skipped`);
        return;
    }
    const {expect} = require('@playwright/test');
    const {DoiSettings, DoisPage, recordNotices} = require('../../../pages/DoisPages.js');
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const ojsScreen = app.name === 'ojs' && app.line !== 'stable-3_5_0' ? require('../../../../../apps/ojs/playwright/pages/PublishSchedulePages.js').PublishScreen : null;
    const stable35 = app.line === 'stable-3_5_0';
    const run = process.env.PROBE_RUN ? `-${process.env.PROBE_RUN}` : '';
    const name = (s) => `7222-${MODE}-${s}${run}`;
    const facts = {app: app.name, line: app.line || 'main', dataset: app.dataset, mode: MODE, run: process.env.PROBE_RUN || null, steps: {}};
    const log = serverLog(app);
    const {page, close} = await launch(app);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    await recordNotices(page);
    const settings = new DoiSettings(page, app.contextPath);
    const dois = new DoisPage(page, app.contextPath);
    const frame = new WorkflowPage(page, app.contextPath, {labels: {publicationGroup: item.group}});
    const stored = () => storedVersions(sql, app, item.sid);
    const own = app.url(`/index.php/${app.contextPath}/${item.page}/view/${item.sid}`);

    const step = async (label, fn) => {
        try {
            const v = await fn();
            facts.steps[label] = v;
            console.log(`[7222] ${label}: ${flat(JSON.stringify(v), 2500)}`);
            return v;
        } catch (e) {
            facts.steps[`ERROR ${label}`] = flat(String(e && e.stack ? e.stack : e), 900);
            console.log(`[7222] ERROR ${label}: ${flat(String(e), 400)}`);
            await shot(page, name(`err-${label.replace(/\W+/g, '_')}`)).catch(() => {});
            return null;
        }
    };
    const snap = async (label) => record(name(label), await screen(page));
    /** "Export DOIs" on the item: the answer, the window, and the works of the file it built. */
    const exportDois = async (label) => {
        await dois.goto();
        await dois.row(item.sid).waitFor({timeout: T});
        await dois.tick([item.sid]);
        const dialog = await dois.chooseBulkAction('Export DOIs');
        const answered = page.waitForResponse((r) => /\/api\/v1\/dois\/submissions\/export/.test(r.url()) && r.request().method() !== 'GET', {timeout: 60000});
        const mark = log.mark();
        const since = Date.now();
        await dialog.getByRole('button', {name: 'Export DOIs', exact: true}).click();
        const r = await answered;
        await sleep(2500);
        await snap(label);
        const windows = await page.getByRole('dialog').allInnerTexts().then((a) => a.map((x) => flat(x, 400)));
        await dois.errorDialog().getByRole('button', {name: 'OK', exact: true}).click().catch(() => {});
        const out = {status: r.status(), windows, serverLog: log.since(mark)};
        const files = exportedFiles(app, since);
        if (files.length) {
            const xml = fs.readFileSync(files[files.length - 1], 'utf8');
            const kept = outFile(`${name(label)}.xml`);
            fs.writeFileSync(kept, xml);
            out.file = path.relative(REPO, kept);
            out.works = worksOf(xml);
        }
        return out;
    };
    /** Signed out: what each address's page source holds. */
    const readAsVisitor = async (targets) => {
        const visitor = await launch(app);
        try {
            for (const [label, url] of targets) {
                await step(label, async () => {
                    const head = await headOf(visitor.page, url);
                    await shot(visitor.page, name(label.replace(/\W+/g, '_'))).catch(() => {});
                    return {counts: {citation: head.citation.length, dublinCore: head.dublinCore.length}, ...head};
                });
            }
        } finally {
            await visitor.close();
        }
    };
    /** Every published version's own address, then the item's. */
    const versionTargets = () => [
        ...stored().filter((v) => v.published).map((v) => [`page of ${v.version} (version/${v.id})`, `${own}/version/${v.id}`]),
        ['page of the item', own],
    ];

    try {
        if (MODE === 'read') {
            facts.stored = stored();
            await readAsVisitor(versionTargets());
            return;
        }
        await step('1 sign in', async () => {
            await signIn(page, 'dbarnes');
            return {url: page.url(), stored: stored()};
        });
        if (MODE === 'steps' || MODE === 'no') {
            await step('2 plugin', async () => {
                await settings.gotoPlugins('crossrefplugin');
                const scholar = {row: flat(await settings.pluginRow('googlescholarplugin').innerText(), 200), enabled: await settings.pluginBox('googlescholarplugin').isChecked()};
                if (!(await settings.pluginBox('crossrefplugin').isChecked())) await settings.setPluginEnabled('crossrefplugin', true);
                return {crossref: await settings.pluginBox('crossrefplugin').isChecked(), scholar};
            });
            await step('3 setup', async () => {
                await settings.goto('Setup');
                await settings.prefixBox().fill(PREFIX);
                const offered = (await settings.versioningRadio('Yes').count()) > 0;
                const before = offered ? {yes: await settings.versioningRadio('Yes').isChecked(), no: await settings.versioningRadio('No').isChecked()} : null;
                if (offered) await settings.versioningRadio(MODE === 'no' ? 'No' : 'Yes').check();
                const r = await settings.pressSave(settings.setup);
                await expect(settings.savedStatus(settings.setup)).toBeVisible({timeout: T});
                await snap('setup');
                return {status: r.status(), versioningOffered: offered, before};
            });
            await step('4 registration', async () => {
                await settings.goto('Registration');
                await settings.chooseAgency('Crossref');
                await settings.field('depositorName').fill('Public Knowledge Project');
                await settings.field('depositorEmail').fill('dbarnes@mailinator.com');
                const policy = settings.field('updatePolicyDoi');
                const policyShown = await policy.isVisible().catch(() => false);
                if (policyShown) await policy.fill(`${PREFIX}/policy`);
                const r = await settings.pressSave(settings.registration);
                await sleep(800);
                await snap('registration');
                return {status: r.status(), policyShown};
            });
            await step('5 assign', async () => {
                await dois.goto();
                const r = await dois.runBulk('Assign DOIs', [item.sid]);
                await sleep(600);
                return {status: r.status(), stored: stored()};
            });
            const file = await step('6 export', async () => exportDois('export'));
            const registered = file && file.works && file.works[0] && file.works[0].resource;
            await readAsVisitor([...(registered ? [['7 page the DOI leads to', registered]] : []), ['8 page of the item', own]]);
        } else {
            await step('v0 mark registered', async () => {
                await dois.goto();
                const r = await dois.runBulk('Mark DOIs Registered', [item.sid]);
                await sleep(600);
                return {status: r.status(), stored: stored()};
            });
            await step('v1 new version', async () => {
                await frame.gotoEditorial(item.sid);
                await frame.expectVersionLoaded().catch(() => {});
                return stable35 ? createVersion35(page, frame) : createVersion(page, frame, 'Major Revision');
            });
            await step('v2 post', async () => {
                await frame.gotoEditorial(item.sid);
                await frame.expectVersionLoaded().catch(() => {});
                const r = stable35 ? await publish35(page, item.post) : await publishLatest(page, frame, item.post, ojsScreen && new ojsScreen(page, app.contextPath));
                return {...r, stored: stored()};
            });
            await step('v3 export', async () => exportDois('export'));
            await readAsVisitor(versionTargets());
        }
    } finally {
        record(name('facts'), facts);
        await close();
    }
});
