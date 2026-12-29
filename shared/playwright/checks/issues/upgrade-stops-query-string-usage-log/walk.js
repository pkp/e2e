// Issue report pkp-lib-10245 (docs/issues/pkp-lib-10245-upgrade-stops-query-string-usage-log.md): a 3.3
// install with disable_path_info = On logs its visits as query-string addresses
// (index.php?journal=publicknowledge&page=article&op=view&path[]=17). The 3.4 migration
// I8508_ConvertCurrentLogFile no longer reads them, so every line of the log is skipped and the upgrade
// to 3.5 or main stops.
// The Steps, per app (IR_MODE unset):
//   precondition: the stable-3_3_0 default dataset install, its build day's usage event log removed;
//   1. disable_path_info = On in config.inc.php;
//   2. on the 3.3 code, the context's home page and a published item are opened (3.3 writes the log);
//   3. the code replaced with the line's checkout, config.inc.php kept (IR_NEWCONFIG=1: without the
//      setting, as an administrator who starts from the new template has it);
//   4. php tools/upgrade.php upgrade;  5. the home page.
//   When the upgrade succeeds (the fix trial), convertUsageStatsLogFile.php converts a copy of the same
//   3.3 log in usageStats/archive, its PATH_INFO_DISABLED constant left as it is.
// IR_OWNURL=1: the same with base_url[publicknowledge] = <base_url>/pk in config.inc.php, before the
//   visits and the upgrade: 3.3 then logs <base_url>/pk?page=article&op=view&path[]=17.
// IR_MODE=nb, the neighbour, runs alone: the same with the setting Off, then the web server log tool
//   (convertApacheAccessLogFile.php) on addresses with a path, a path and a query, and a query alone:
//   fix in and out must convert the same.
//
// Before each run reset the fleet (it writes the fleet's config; the script reloads the 3.3 dump
// itself), then run under the slot's lock on the app checkouts; the 3.3 code is served from
// checkouts/stable-3_3_0/<app> on PHP 8.2:
//   PKP_E2E_DATASET_BRANCH=stable-3_3_0 PKP_E2E_DATASET_NO_UPGRADE=1 npm run fleet-prep -- --feature issues-lt29c --dataset 3 --reset
//   bin/app-lock.sh shared ojs,omp,ops -- env PROBE_FEATURE=issues-lt29c PROBE_AGENT=lt29c \
//     node bin/probe.js all shared/playwright/checks/issues/upgrade-stops-query-string-usage-log/walk.js
// On 3.5: PKP_E2E_LINE=stable-3_5_0 in front of both, PROBE_FEATURE=issues-lt29c-3_5 PROBE_RUN=r35.
// The fix trial (fix.diff, harness.md "Trying a fix"): PROBE_RUN=fix (walk), nb-in and nb-out (IR_MODE=nb).
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, idle, screen, record, outFile} = require('../../../probe');
const L = require('./lib');

const MODE = process.env.IR_MODE === 'nb' ? 'nb' : 'walk';
const RUN = process.env.PROBE_RUN || 'main';
const NEWCONFIG = process.env.IR_NEWCONFIG === '1';
const OWNURL = process.env.IR_OWNURL === '1';
const log = (...a) => console.log('[lt29c]', new Date().toISOString().slice(11, 19), ...a);

/** A published item of the 3.3 dataset, and how 3.3 addresses it. */
const ITEM = {
    ojs: {context: 'journal', page: 'article', op: 'view', id: 17},
    omp: {context: 'press', page: 'catalog', op: 'book', id: 5},
    ops: {context: 'journal', page: 'preprint', op: 'view', id: 2},
};

async function open(app, label, url) {
    const b = await launch(app);
    try {
        const resp = await b.page.goto(url).catch((e) => ({error: e.message}));
        await idle(b.page).catch(() => {});
        record(label, await screen(b.page).catch((e) => ({error: e.message})));
        return {status: resp && typeof resp.status === 'function' ? resp.status() : resp && resp.error, title: await b.page.title()};
    } finally {
        await b.close();
    }
}

forEachApp(async (app) => {
    const f = L.fleet33(app.name, app.dataset);
    const label = ['qs', MODE, NEWCONFIG ? 'newconfig' : '', OWNURL ? 'ownurl' : '', RUN === 'main' ? '' : RUN, app.name].filter(Boolean).join('-');
    const it = ITEM[app.name];
    const query = MODE === 'walk';
    const result = {app: app.name, mode: MODE, run: RUN, line: f.line, newConfig: NEWCONFIG, loaded: L.load33(f)};

    if (OWNURL) L.setGeneral(f.configFile, 'base_url[publicknowledge]', `"${f.baseURL}/pk"`);
    const s = await L.serve33(f, path.dirname(outFile('x')), {general: {disable_path_info: query ? 'On' : 'Off'}});
    try {
        const base = `${s.url}/index.php`;
        result.visits = [
            await open(app, `${label}-visit1`, query ? `${base}?${it.context}=publicknowledge` : `${base}/publicknowledge`),
            await open(app, `${label}-visit2`, query ? `${base}?${it.context}=publicknowledge&page=${it.page}&op=${it.op}&path[]=${it.id}` : `${base}/publicknowledge/${it.page}/${it.op}/${it.id}`),
        ];
    } finally {
        s.stop();
    }
    result.logsBefore = L.logs(f);
    log(app.name, 'visits', JSON.stringify(result.visits), JSON.stringify(result.logsBefore).replace(/\\"Mozilla[^"]*"/g, ''));

    const today = path.join(L.logDir(f), L.logName());
    const raw = fs.existsSync(today) ? fs.readFileSync(today, 'utf8') : '';
    if (NEWCONFIG) fs.writeFileSync(f.configFile, fs.readFileSync(f.configFile, 'utf8').replace(/^disable_path_info.*\n/m, ''));
    else L.setGeneral(f.configFile, 'disable_path_info', query ? 'On' : 'Off');
    result.upgrade = L.upgrade(f, outFile(`${label}-upgrade.log`));
    const converted = Object.values(result.upgrade.logsAfter || {}).flatMap((v) => v.lines).filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)).map((e) => ({contextId: e.contextId, assocType: e.assocType, submissionId: e.submissionId, canonicalUrl: e.canonicalUrl}));
    result.converted = converted;
    log(app.name, 'upgrade: exit', result.upgrade.exit, result.upgrade.lastMigration, result.upgrade.success || '', JSON.stringify(result.upgrade.messages.filter((m) => /Error: File|Context with/.test(m))), 'converted', JSON.stringify(converted));
    result.home = await open(app, `${label}-home`, app.url(`/index.php/${app.contextPath}`));
    log(app.name, 'home', result.home.status, result.home.title);

    if (result.upgrade.success) {
        const archived = path.join(f.filesDir, 'usageStats', 'archive', 'usage_events_20261201.log');
        fs.mkdirSync(path.dirname(archived), {recursive: true});
        fs.writeFileSync(archived, raw);
        const u = L.php(f, ['lib/pkp/tools/convertUsageStatsLogFile.php', path.basename(archived)], outFile(`${label}-usagetool.log`));
        result.usageTool = {exit: u.exit, stderr: u.stderr, converted: fs.readFileSync(archived, 'utf8').split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l)).map((e) => ({contextId: e.contextId, assocType: e.assocType, submissionId: e.submissionId, canonicalUrl: e.canonicalUrl}))};
        log(app.name, 'usage tool', JSON.stringify(result.usageTool));
    }

    if (MODE === 'nb' && result.upgrade.success) {
        const access = outFile(`${label}-access.log`);
        const item = `/index.php/publicknowledge/${it.page}/${it.op}/${it.id}`;
        const line = (url) => `192.0.2.1 - - [01/Dec/2026:10:00:00 +0000] "GET ${url} HTTP/1.1" 200 5120 "-" "Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0"\n`;
        fs.writeFileSync(access, [item, `${item}?utm_source=x`, '/?utm_source=publicknowledge/'].map(line).join(''));
        const a = L.php(f, ['lib/pkp/tools/convertApacheAccessLogFile.php', access], outFile(`${label}-apache.log`));
        const file = path.join(f.filesDir, 'usageStats', 'archive', 'apache_usage_events_20261201.log');
        result.apache = {exit: a.exit, archived: fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((e) => ({assocType: e.assocType, submissionId: e.submissionId, canonicalUrl: e.canonicalUrl})) : null};
        log(app.name, 'apache tool', JSON.stringify(result.apache));
    }
    record(label, result);
});
