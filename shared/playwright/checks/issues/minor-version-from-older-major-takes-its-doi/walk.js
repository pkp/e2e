// Issue report docs/issues/pkp-lib-11781-minor-version-from-older-major-takes-its-doi.md: a "Minor Revision" copied
// from version 1.0 while 2.0 exists becomes 2.1 and keeps 1.0's DOI. On PKP's default test dataset (a dataset
// fleet), as `dbarnes`, on OJS article 17, OMP book 14 and OPS preprint 2 (each published, one version, 1.0).
//   1. sign in as dbarnes
//   2. Settings › Distribution › "DOIs" › "Setup": prefix 10.1234, "DOI Versioning" "Yes", "Save"
//   3. "DOIs": tick the work, "Bulk Actions" › "Assign DOIs", confirm
//   4. workflow: "Create New Version", "Major Revision", "Confirm" (2.0)
//   5. "Publish" / "Post" 2.0
//   6. "DOIs": expand the row, "View all" (1.0 and 2.0, a DOI each)
//   7. "Create New Version": copy from 1.0, "Minor Revision", "Confirm"
//      (with the fix "Minor Revision" is greyed for 1.0: recorded, and the version is made with "Major Revision")
//   8. "Publish" / "Post" it
//   9. "DOIs": expand the row, "View all"
//  10. the work's public page, and 2.0's own
// Other modes, each from a fresh reset, steps 1-3 first:
//   WALK=newest  the neighbour: minor versions of the newest major version (1.1 from 1.0, 2.1 from 2.0, 2.2 from 2.0
//                while 2.1 exists) stay possible and share their major version's DOI; how the window answers a
//                changed source
//   WALK=stale   the window left open on 1.0 with "Minor Revision" while another tab makes 2.0, then "Confirm"
//   WALK=stages  OJS, OMP: an Author's Original 1.0 is made after Version of Record 1.0; "Create New Version" from the
//                Version of Record's page, confirmed as it arrives
//   WALK=repair  OJS, the Crossref plugin on: after step 10, 2.0's DOI typed for 2.1 in "View all"; then a "Minor Revision" copied from 2.0,
//                published (2.2); the DOIs, 2.1's own page and the export again
//   WALK=export  OJS: the Crossref plugin on; after step 10 "Export DOIs", the records of the file it builds
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:          [WALK=…] PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js <app|all> shared/playwright/checks/issues/minor-version-from-older-major-takes-its-doi/walk.js
// The fix (fix.diff beside this file, the three apps): the same with PROBE_RUN=fix between try-fix apply and revert.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, sql, idle} = require('../../../probe');
const L = require('./lib');

const T = 30_000;
const MODE = process.env.WALK || 'steps';
const PREFIX = '10.1234';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    if ((MODE === 'stages' && app.name === 'ops') || (['export', 'repair'].includes(MODE) && app.name !== 'ojs')) {
        console.log(`[fact] ${app.name} skipped in mode ${MODE}`);
        return;
    }
    const {expect} = require('@playwright/test');
    const {DoiSettings, DoisPage, recordNotices} = require('../../../pages/DoisPages.js');
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    const a = L.APP[app.name];
    const name = (s) => `${MODE}-${s}`;
    const facts = {app: app.name, mode: MODE, run: process.env.PROBE_RUN || null};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${JSON.stringify(v)}`);
    };
    const stored = () => L.stored(sql, app, a.sid);

    const {page, close} = await launch(app);
    await recordNotices(page);
    const settings = new DoiSettings(page, app.contextPath);
    const dois = new DoisPage(page, app.contextPath);
    const frame = new WorkflowPage(page, app.contextPath, {labels: {publicationGroup: a.group}});
    const open = async () => {
        await frame.gotoEditorial(a.sid);
        await frame.expectVersionLoaded().catch(() => {});
    };
    /** "Create New Version": `source` ("1.0") when given, `choose` when given and not greyed; else as it arrives. */
    const create = async (label, {source = null, choose = null} = {}) => {
        await open();
        const w = await L.openVersionWindow(page, frame);
        const out = {arrives: await L.readVersionWindow(w)};
        if (source) {
            await L.chooseSource(w, `${a.stage} ${source}`);
            out.afterSource = await L.readVersionWindow(w);
        }
        if (choose === 'Minor Revision' && (await L.minorGreyed(w))) out.minorGreyed = true;
        else if (choose) await L.significance(w).selectOption({label: choose});
        out.confirmed = Object.fromEntries(Object.entries(await L.readVersionWindow(w)).map(([k, v]) => [k, v.chosen]));
        record(name(`${label}-window`), await screen(page));
        await shot(page, name(`${label}-window`));
        out.answer = await L.confirmVersion(page, w);
        await idle(page);
        out.stored = stored();
        return out;
    };
    const publish = async () => {
        await open();
        const ojsScreen = app.name === 'ojs' ? new (require('../../../../../apps/ojs/playwright/pages/PublishSchedulePages.js').PublishScreen)(page, app.contextPath) : null;
        return L.publishLatest(page, frame, a.post, ojsScreen);
    };
    const viewAll = async (label) => {
        const r = await L.readDois(page, dois, a.sid);
        await shot(page, name(`${label}-dois`));
        return r;
    };

    /** OJS, Crossref: "Export DOIs" on the work and the records of the file it builds. */
    const exportDois = async () => {
        await dois.goto();
        await dois.tick([a.sid]);
        const dialog = await dois.chooseBulkAction('Export DOIs');
        const answered = page.waitForResponse((r) => /\/api\/v1\/dois\/submissions\/export/.test(r.url()) && r.request().method() !== 'GET', {timeout: 60000});
        const since = Date.now();
        await dialog.getByRole('button', {name: 'Export DOIs', exact: true}).click();
        const r = await answered;
        await page.waitForTimeout(2500);
        const files = L.exportedFiles(app, since);
        return {status: r.status(), files: files.length, records: files.length ? L.journalRecords(fs.readFileSync(files[files.length - 1], 'utf8')) : null};
    };

    try {
        // 1
        await signIn(page, 'dbarnes');
        fact('1 stored', stored());

        if (['export', 'repair'].includes(MODE)) {
            await settings.gotoPlugins('crossrefplugin');
            if (!(await settings.pluginBox('crossrefplugin').isChecked())) await settings.setPluginEnabled('crossrefplugin', true);
        }
        // 2
        await settings.goto('Setup');
        await settings.prefixBox().fill(PREFIX);
        const before = {yes: await settings.versioningRadio('Yes').isChecked(), no: await settings.versioningRadio('No').isChecked()};
        await settings.versioningRadio('Yes').check();
        const saved = await settings.pressSave(settings.setup);
        await expect(settings.savedStatus(settings.setup)).toBeVisible({timeout: T});
        fact('2 setup', {status: saved.status(), versioningBefore: before});
        if (['export', 'repair'].includes(MODE)) {
            await settings.goto('Registration');
            await settings.chooseAgency('Crossref');
            await settings.field('depositorName').fill('Public Knowledge Project');
            await settings.field('depositorEmail').fill('dbarnes@mailinator.com');
            await settings.field('updatePolicyDoi').fill(`${PREFIX}/policy`);
            const r = await settings.pressSave(settings.registration);
            fact('2 registration', r.status());
        }
        // 3
        await dois.goto();
        const assigned = await dois.runBulk('Assign DOIs', [a.sid]);
        fact('3 assign', {status: assigned.status(), stored: stored()});

        if (['steps', 'export', 'repair'].includes(MODE)) {
            fact('4 create 2.0', await create('4', {choose: 'Major Revision'}));
            fact('5 publish', await publish());
            fact('6 dois', await viewAll('6'));
            fact('7 create from 1.0', await create('7', {source: '1.0', choose: 'Minor Revision'}));
            fact('8 publish', await publish());
            fact('9 dois', await viewAll('9'));
            const s = stored();
            fact('9 stored', s);
            const base = `/index.php/${app.contextPath}/en/${a.view}`;
            fact('10 public', {current: await L.readPublic(page, app.url(base)), own20: await L.readPublic(page, app.url(`${base}/version/${s[1].id}`))});
            await page.goto(app.url(base));
            record(name('10-public'), await screen(page));
            const family = (v) => v.version.replace(/\.\d+$/, '');
            const byFamily = {};
            for (const v of s) (byFamily[family(v)] ||= new Set()).add(v.doi);
            fact('verdict', {
                oneDoiPerMajorVersion: Object.values(byFamily).every((d) => d.size === 1) && new Set(s.map((v) => v.doi)).size === Object.keys(byFamily).length,
                byFamily: Object.fromEntries(Object.entries(byFamily).map(([k, d]) => [k, [...d]])),
            });
        }
        if (MODE === 'export') fact('11 export', await exportDois());
        if (MODE === 'repair') {
            const doi20 = stored()[1].doi;
            await dois.goto();
            const row = dois.row(a.sid);
            await dois.expand(row, a.sid);
            await dois.openVersionsWindow(row);
            await dois.versionsEditButton().click();
            const box = dois.versionsWindow().locator('.doiListItem__versionContainer').filter({hasText: `${a.stage} 2.1`}).locator('input[type="text"]').first();
            await box.fill(doi20);
            const answers = [];
            const listen = async (r) => {
                if (/\/api\/v1\/dois/.test(r.url()) && r.request().method() !== 'GET') answers.push({status: r.status(), body: (await r.text().catch(() => '')).slice(0, 300)});
            };
            page.on('response', listen);
            await dois.versionsWindow().getByRole('button', {name: 'Save', exact: true}).click();
            await page.waitForTimeout(3000);
            const s = await screen(page);
            await shot(page, name('r10'));
            page.off('response', listen);
            fact("r10 2.0's DOI typed for 2.1", {typed: doi20, answers, notices: s.notices, dialog: (s.text.dialog || '').replace(/\s+/g, ' ').slice(0, 600), stored: stored()});
            fact('r11 minor from 2.0', await create('r11', {source: '2.0', choose: 'Minor Revision'}));
            fact('r12 publish', await publish());
            fact('r13 dois', await viewAll('r13'));
            const at = `/index.php/${app.contextPath}/en/${a.view}`;
            fact('r13 public', {current: await L.readPublic(page, app.url(at)), own21: await L.readPublic(page, app.url(`${at}/version/${stored()[2].id}`))});
            fact('r14 export', await exportDois());
        }
        if (MODE === 'newest') {
            fact('n4 as it arrives', await create('n4'));
            fact('n5 publish', await publish());
            fact('n6 major', await create('n6', {choose: 'Major Revision'}));
            fact('n7 publish', await publish());
            fact('n8 as it arrives', await create('n8'));
            fact('n9 publish', await publish());
            // how the window answers a changed source, nothing confirmed
            await open();
            const w = await L.openVersionWindow(page, frame);
            const seen = {};
            const now = async (k) => {
                const s = await L.readVersionWindow(w);
                seen[k] = {source: s.versionSource.chosen, significance: s.versionIsMinor.chosen, minorGreyed: await L.minorGreyed(w)};
            };
            await now('arrives');
            await L.significance(w).selectOption({label: 'Major Revision'});
            await L.chooseSource(w, `${a.stage} 2.0`);
            await now('Major chosen, then source 2.0');
            await L.chooseSource(w, `${a.stage} 1.1`);
            await now('source 1.1');
            await L.chooseSource(w, `${a.stage} 2.1`);
            await now('back to 2.1');
            fact('n10 window', seen);
            await w.getByRole('button', {name: 'Cancel', exact: true}).click();
            fact('n11 minor from 2.0 beside 2.1', await create('n11', {source: '2.0', choose: 'Minor Revision'}));
            fact('n12 dois', await viewAll('n12'));
        }
        if (MODE === 'stale') {
            await open();
            const w = await L.openVersionWindow(page, frame);
            fact('s4 window left open', await L.readVersionWindow(w));
            const other = await page.context().newPage();
            const frame2 = new WorkflowPage(other, app.contextPath, {labels: {publicationGroup: a.group}});
            await frame2.gotoEditorial(a.sid);
            await frame2.expectVersionLoaded().catch(() => {});
            const w2 = await L.openVersionWindow(other, frame2);
            await L.significance(w2).selectOption({label: 'Major Revision'});
            fact('s5 other tab', await L.confirmVersion(other, w2));
            await other.close();
            fact('s6 confirm', await L.confirmVersion(page, w));
            await shot(page, name('s6'));
            record(name('s6'), await screen(page));
            fact('s7 stored', stored());
        }
        if (MODE === 'stages') {
            await open();
            const w = await L.openVersionWindow(page, frame);
            const stageBox = w.locator('select[name="versionStage"]');
            const ao = (await stageBox.locator('option').allInnerTexts()).find((o) => /Author's Original/.test(o));
            await stageBox.selectOption({label: ao.trim()});
            await page.waitForTimeout(400);
            fact('g4 window', await L.readVersionWindow(w));
            fact('g4 create AO', await L.confirmVersion(page, w));
            await open();
            await frame.selectVersionPage(`${a.stage} 1.0`);
            await frame.expectVersionLoaded().catch(() => {});
            const w2 = await L.openVersionWindow(page, frame);
            fact('g5 window as it arrives', await L.readVersionWindow(w2));
            await shot(page, name('g5-window'));
            fact('g5 confirm', await L.confirmVersion(page, w2));
            fact('g6 stored', stored());
        }
    } catch (e) {
        fact('ERROR', String(e && e.stack ? e.stack : e).slice(0, 1200));
        await shot(page, name('error')).catch(() => {});
    } finally {
        record(name('facts'), facts);
        await close();
    }
});
