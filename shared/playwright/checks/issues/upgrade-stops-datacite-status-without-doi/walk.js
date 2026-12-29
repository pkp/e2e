// Issue report pkp-lib-9479 (docs/issues/pkp-lib-9479-upgrade-stops-datacite-status-without-doi.md):
// upgrading a 3.3 journal to 3.4 or later stops in I7014_DoiMigration when an item keeps the status a
// DataCite registration left and has no DOI any more. OJS only.
// The Steps (IR_MODE unset), from the stable-3_3_0 default dataset:
//   on 3.3, as rvaca: 1. the "DOI" plugin on, DOIs for "Articles", "Assign DOIs"; 2. DataCite plugin,
//   "Articles", the first article, "Mark registered"; 3. DOI settings, "Reassign DOIs" (deletes them);
//   then 4. the line's code and `php tools/upgrade.php upgrade`; 5. the home page; 6. the upgrade again.
// IR_MODE=control: the Steps without step 3 (the upgrade passes).
// IR_MODE=kept: the journal stops giving DOIs to issues: DOIs for articles and issues, an issue marked, then
//   "Issues" unticked, "Reassign DOIs" and "Assign DOIs" again: the articles have DOIs, the issue keeps its
//   status. (Not with galleys: 3.3's "Galleys" tab of the DataCite plugin fails on PostgreSQL.)
// IR_MODE=cases: one upgrade per state, the settings written by SQL as 3.3 stores them, no DOI on the item;
//   IR_CASES narrows (comma separated names of CASES).
// IR_MODE=nb: the neighbour: article, galley and issues with DOI and status; what the upgrade stores for
//   them must be the same with the fix in and out.
// IR_DB=mariadb or mysql (cases, nb): the same on MariaDB 10.11 or MySQL 8.0 (`npm run db -- start <name>`),
//   from pkp/datasets' own MySQL dump, in a database the script makes and drops.
//
// Two walks at once on one 3.3 checkout read each other's plugin settings from its cache: run main and 3.5 in turn.
// Reset the fleet first (it writes the fleet's config), then run under the slot's lock:
//   PKP_E2E_DATASET_BRANCH=stable-3_3_0 PKP_E2E_DATASET_NO_UPGRADE=1 npm run fleet-prep -- --feature issues-lt29k --dataset 1 --apps ojs --reset
//   bin/app-lock.sh shared ojs -- env PROBE_FEATURE=issues-lt29k PROBE_AGENT=lt29k \
//     node bin/probe.js ojs shared/playwright/checks/issues/upgrade-stops-datacite-status-without-doi/walk.js
// On 3.5: PKP_E2E_LINE=stable-3_5_0 in front of both, PROBE_FEATURE=issues-lt29k-3_5 PROBE_RUN=r35.
// The fix trial (fix.diff, harness.md "Trying a fix"): PROBE_RUN=fix (walk, cases), nb-in and nb-out (nb).
const path = require('path');
const {forEachApp, launch, idle, screen, shot, record, outFile} = require('../../../probe');
const L = require('./lib');

const MODE = process.env.IR_MODE || 'walk';
const RUN = process.env.PROBE_RUN || 'main';
const DBMS = process.env.IR_DB || '';
const log = (...a) => console.log('[lt29k]', new Date().toISOString().slice(11, 19), ...a);

// kind, id, prefix::name, value. Dataset: article 1 (publication 1, galley 1) in issue 1.
const CASES = {
    'article-datacite-marked': [['submission', 1, 'datacite::status', 'markedRegistered'], ['submission', 1, 'datacite::registeredDoi', '10.1234/a']],
    'article-datacite-registered': [['submission', 1, 'datacite::status', 'registered'], ['submission', 1, 'datacite::registeredDoi', '10.1234/a']],
    'galley-datacite-registered': [['galley', 1, 'datacite::status', 'registered'], ['galley', 1, 'datacite::registeredDoi', '10.1234/g']],
    'issue-datacite-registered': [['issue', 1, 'datacite::status', 'registered'], ['issue', 1, 'datacite::registeredDoi', '10.1234/i']],
    'issue-crossref-marked': [['issue', 1, 'crossref::status', 'markedRegistered'], ['issue', 1, 'crossref::registeredDoi', '10.1234/i']],
    'issue-crossref-registered': [['issue', 1, 'crossref::status', 'registered'], ['issue', 1, 'crossref::registeredDoi', '10.1234/i'], ['issue', 1, 'crossref::batchId', 'lt29k-1']],
    'issue-crossref-failed': [['issue', 1, 'crossref::status', 'failed'], ['issue', 1, 'crossref::batchId', 'lt29k-1'], ['issue', 1, 'crossref::failedMsg', 'lt29k failure']],
    'article-crossref-registered': [['submission', 1, 'crossref::status', 'registered'], ['submission', 1, 'crossref::registeredDoi', '10.1234/a'], ['submission', 1, 'crossref::batchId', 'lt29k-1']],
};
const NEIGHBOUR = [
    ['publication', 1, 'pub-id::doi', '10.1234/a1'], ['submission', 1, 'datacite::status', 'registered'], ['submission', 1, 'datacite::registeredDoi', '10.1234/a1'],
    ['publication', 18, 'pub-id::doi', '10.1234/a17'], ['submission', 17, 'datacite::status', 'markedRegistered'], ['submission', 17, 'datacite::registeredDoi', '10.1234/a17'],
    ['galley', 1, 'pub-id::doi', '10.1234/g1'], ['galley', 1, 'datacite::status', 'registered'], ['galley', 1, 'datacite::registeredDoi', '10.1234/g1'],
    ['issue', 1, 'pub-id::doi', '10.1234/i1'], ['issue', 1, 'datacite::status', 'registered'], ['issue', 1, 'datacite::registeredDoi', '10.1234/i1'],
    ['issue', 2, 'pub-id::doi', '10.1234/i2'], ['issue', 2, 'crossref::status', 'registered'], ['issue', 2, 'crossref::registeredDoi', '10.1234/i2'], ['issue', 2, 'crossref::batchId', 'lt29k-2'],
];

async function home(app, f, label) {
    const b = await launch(app);
    try {
        const r = await b.page.goto(app.url(`/index.php/${app.contextPath}`)).catch((e) => ({error: e.message}));
        await idle(b.page).catch(() => {});
        record(`${label}-home`, await screen(b.page).catch((e) => ({error: e.message})));
        return {status: typeof r.status === 'function' ? r.status() : r.error, title: await b.page.title().catch(() => null)};
    } finally {
        await b.close();
    }
}

/** The Steps' part on 3.3, on the 3.3 code. */
async function on33(app, f, label, result) {
    const s = await L.serve33(f, path.dirname(outFile('x')));
    const b = await launch(app);
    const see = async (name) => {
        record(`${label}-${name}`, await screen(b.page).catch((e) => ({error: e.message})));
        await shot(b.page, `${label}-${name}`).catch(() => {});
    };
    try {
        await L.signIn33(b.page, s.url, 'rvaca');
        result.enabled = await L.enableDoiPlugin(b.page, s.url);
        const kept = MODE === 'kept';
        await L.saveDoiSettings(b.page, s.url, {Issue: kept, Publication: true, Representation: false});
        result.assign = await L.doiSettingsAction(b.page, s.url, 'Assign DOIs');
        result.assigned = L.stored33(f);
        result.marked = await L.markRegistered(b.page, s.url, kept ? 'Issues' : 'Articles');
        await see('marked');
        if (kept) await L.saveDoiSettings(b.page, s.url, {Issue: false});
        if (MODE !== 'control') {
            result.reassign = await L.doiSettingsAction(b.page, s.url, 'Reassign DOIs');
            await see('reassigned');
        }
        if (kept) result.assignAgain = await L.doiSettingsAction(b.page, s.url, 'Assign DOIs');
        result.before = L.stored33(f);
    } catch (e) {
        await see('error');
        throw e;
    } finally {
        await b.close();
        s.stop();
    }
}

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    const f = L.fleet33(app.name, app.dataset, DBMS);
    const label = [MODE, DBMS, RUN === 'main' ? '' : RUN].filter(Boolean).join('-');
    const result = {mode: MODE, run: RUN, line: f.line, dbms: DBMS || 'postgresql'};
    const up = (name) => {
        L.clearCache(f);
        const u = L.upgrade(f, outFile(`${label}-${name}.log`));
        log(name, 'exit', u.exit, u.lastMigration, u.success || '', JSON.stringify(u.messages.filter((m) => /ERROR|unsupported|pre-flight/.test(m))), 'version', u.versionAfter);
        return u;
    };
    try {
        if (MODE === 'cases') {
            const names = process.env.IR_CASES ? process.env.IR_CASES.split(',') : Object.keys(CASES);
            for (const name of names) {
                L.load33(f);
                for (const row of CASES[name]) L.put33(f, ...row);
                result[name] = {upgrade: up(name)};
                result[name].after = L.stored34(f);
            }
        } else if (MODE === 'nb') {
            L.load33(f);
            for (const row of NEIGHBOUR) L.put33(f, ...row);
            result.before = L.stored33(f);
            result.upgrade = up('upgrade');
            result.after = L.stored34(f);
            log(JSON.stringify(result.after, null, 1));
        } else {
            result.loaded = L.load33(f);
            await on33(app, f, label, result);
            log('3.3 holds', JSON.stringify(result.before));
            result.upgrade = up('upgrade1');
            result.home = await home(app, f, label);
            log('home', JSON.stringify(result.home));
            result.after = L.stored34(f);
            log('after', JSON.stringify(result.after));
            if (!result.upgrade.success) result.rerun = up('upgrade2');
        }
    } finally {
        record(label, result);
        if (DBMS) L.dropMy(f);
    }
});
