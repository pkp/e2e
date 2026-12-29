// Second issue report of pkp/pkp-lib#9479 (docs/issues/pkp-lib-9479-upgraded-datacite-issue-reads-manually-registered.md):
// after the upgrade from 3.3 an issue that DataCite registered reads "manually registered" on the DOIs page,
// because I7014_DoiMigration compares its status with a misspelled word. OJS only.
// The Steps, from the stable-3_3_0 default dataset:
//   on 3.3, as rvaca: 1. the "DOI" plugin on, DOIs for "Issues" and "Articles", "Assign DOIs"; the DataCite
//   plugin's account saved; 2. what DataCite's answer to "Register" stores for issue 1 and article 17
//   (DataciteExportPlugin::depositXML() and saveRegisteredDoi()), by SQL;
//   3. the line's code and `php tools/upgrade.php upgrade`;
//   as dbarnes on the new version: 4. Settings > Distribution > "DOIs" > "Registration": DataCite, "Save";
//   5. DOIs > "Issues", the issue's box; 6. "Articles", article 17's box (the control).
// IR_MARKED=1, the neighbour: both items hold what "Mark registered" stores; both boxes must read
//   "manually registered" with the fix in and out.
// Reset the fleet first, then run under the slot's lock:
//   PKP_E2E_DATASET_BRANCH=stable-3_3_0 PKP_E2E_DATASET_NO_UPGRADE=1 npm run fleet-prep -- --feature issues-lt29k --dataset 1 --apps ojs --reset
//   bin/app-lock.sh shared ojs -- env PROBE_FEATURE=issues-lt29k PROBE_AGENT=lt29k \
//     node bin/probe.js ojs shared/playwright/checks/issues/upgraded-datacite-issue-reads-manually-registered/walk.js
// On 3.5: PKP_E2E_LINE=stable-3_5_0 in front of both, PROBE_FEATURE=issues-lt29k-3_5 PROBE_RUN=r35.
// The fix trial (fix.diff): PROBE_RUN=fix, and nb-in, nb-out with IR_MARKED=1.
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, outFile} = require('../../../probe');
const L = require('./lib');

const RUN = process.env.PROBE_RUN || 'main';
const MARKED = !!process.env.IR_MARKED;
const STATUS = MARKED ? 'markedRegistered' : 'registered';
const log = (...a) => console.log('[lt29k]', new Date().toISOString().slice(11, 19), ...a);

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    const f = L.fleet33(app.name, app.dataset);
    const label = ['agency', MARKED ? 'marked' : '', RUN === 'main' ? '' : RUN].filter(Boolean).join('-');
    const result = {run: RUN, line: f.line, status: STATUS};
    try {
        L.load33(f);
        const s = await L.serve33(f, path.dirname(outFile('x')));
        const old = await launch(app);
        try {
            await L.signIn33(old.page, s.url, 'rvaca');
            result.enabled = await L.enableDoiPlugin(old.page, s.url);
            await L.saveDoiSettings(old.page, s.url, {Issue: true, Publication: true, Representation: false});
            result.assign = await L.doiSettingsAction(old.page, s.url, 'Assign DOIs');
            result.account = await L.saveDataciteSettings(old.page, s.url, 'lt29k');
        } finally {
            await old.close();
            s.stop();
        }
        const doi = (rows, id) => rows.find((r) => r.startsWith(`${id} pub-id::doi `)).split(' ').pop();
        const held = L.stored33(f);
        for (const [kind, id, value] of [['issue', 1, doi(held.issue_settings, 1)], ['submission', 17, doi(held.publication_settings, 18)]]) {
            L.put33(f, kind, id, 'datacite::status', STATUS);
            L.put33(f, kind, id, 'datacite::registeredDoi', value);
        }
        result.before = L.stored33(f);
        L.clearCache(f);
        result.upgrade = L.upgrade(f, outFile(`${label}-upgrade.log`));
        log('upgrade exit', result.upgrade.exit, result.upgrade.success);
        result.after = L.stored34(f);
        log(JSON.stringify(result.after));

        const {expect} = require('@playwright/test');
        const {DoiSettings, DoisPage} = require('../../../pages/DoisPages.js');
        const {page, close} = await launch(app);
        try {
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            const settings = new DoiSettings(page, app.contextPath);
            await settings.goto('Registration');
            result.agencyBefore = await settings.agencyState();
            await settings.chooseAgency('DataCite');
            await expect(settings.field('username')).toBeVisible({timeout: L.T});
            result.accountKept = await settings.field('username').inputValue();
            result.registration = (await settings.save(settings.registration)).status();
            log('registration', JSON.stringify(result.agencyBefore), result.accountKept, result.registration);
            const dois = new DoisPage(page, app.contextPath);
            await dois.goto();
            const read = async (id, type) => {
                const row = dois.row(id, type);
                await row.waitFor({timeout: L.T});
                await dois.expand(row, id);
                await expect(dois.agencyPanel(row)).toBeVisible({timeout: L.T});
                record(`${label}-${type}`, await screen(page));
                await shot(page, `${label}-${type}`).catch(() => {});
                return {name: L.flat(await dois.rowLink(row).innerText()), badge: L.flat(await dois.rowBadge(row).innerText()), agency: L.flat(await dois.agencyName(row).innerText()), sentence: L.flat(await dois.agencySentence(row).innerText())};
            };
            result.article = await read(17, 'submission');
            await dois.openTab('Issues');
            result.issue = await read(1, 'issue');
            log('issue', JSON.stringify(result.issue));
            log('article', JSON.stringify(result.article));
        } catch (e) {
            await shot(page, `${label}-error`).catch(() => {});
            throw e;
        } finally {
            await close();
        }
    } finally {
        record(label, result);
    }
});
