// Issue report pkp-lib-10245 (docs/issues/pkp-lib-10245-upgrade-stops-empty-usage-log.md): upgrading a
// 3.3 install to 3.4 or later stops in the 3.4 migration I8508_ConvertCurrentLogFile when today's or
// yesterday's usage event log is empty, or holds only lines the conversion skips.
// The Steps, per app (IR_MODE unset):
//   precondition: the stable-3_3_0 default dataset install, its build day's usage event log removed;
//   1. an empty log for today in <files_dir>/usageStats/usageEventLogs (IR_DAY=1: yesterday's);
//   2. the code replaced with the line's checkout, the install's config.inc.php kept (the fleet's);
//   3. php tools/upgrade.php upgrade;  4. the context's home page;
//   when step 3 fails: 5. the upgrade again;  6. every file of usageEventLogs deleted, the upgrade a
//   third time, the home page. When it succeeds with yesterday's empty log (the fix trial), the
//   nightly statistics task is run on it, to see that the new version takes the file it leaves.
// IR_MODE=nb, the neighbour, runs alone: logs with ordinary lines and one of a deleted item, for today
//   and yesterday; fix in and out must leave the same converted files. Then the two command line tools
//   that share the conversion: convertUsageStatsLogFile.php on an archived file that holds no line it
//   can convert (it must refuse, and keep the file), and convertApacheAccessLogFile.php on an access
//   log of 1 to 3 December with no visit on the 2nd (the fault's other instance).
// IR_MODE=visits (OJS): the log 3.3 itself writes for real visits, then the upgrade. IR_VISIT=home: the
//   home page and an article (the control: it converts). IR_VISIT=issue: only /issue in a journal
//   without a published issue, a view the conversion skips (the two issue flags are cleared by SQL, what
//   3.3's "Unpublish Issue" writes); with the fix in, the log is kept in usageStats/archive.
//
// Before each run reset the fleet (it writes the fleet's config; the script reloads the 3.3 dump
// itself), then run under the slot's lock on the app checkouts:
//   PKP_E2E_DATASET_BRANCH=stable-3_3_0 PKP_E2E_DATASET_NO_UPGRADE=1 npm run fleet-prep -- --feature issues-lt29c --dataset 3 --reset
//   bin/app-lock.sh shared ojs -- env PROBE_FEATURE=issues-lt29c PROBE_AGENT=lt29c \
//     node bin/probe.js ojs shared/playwright/checks/issues/upgrade-stops-empty-usage-log/walk.js
// On 3.5: PKP_E2E_LINE=stable-3_5_0 in front of both, PROBE_FEATURE=issues-lt29c-3_5 PROBE_RUN=r35.
// The fix trial (fix.diff, harness.md "Trying a fix"): PROBE_RUN=fix (walk), nb-in and nb-out (IR_MODE=nb).
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, idle, screen, record, outFile} = require('../../../probe');
const L = require('./lib');

const MODE = process.env.IR_MODE || 'walk';
const RUN = process.env.PROBE_RUN || 'main';
const DAY = Number(process.env.IR_DAY || 0);
const VISIT = process.env.IR_VISIT || 'home';
const log = (...a) => console.log('[lt29c]', new Date().toISOString().slice(11, 19), ...a);

async function home(app, label, url) {
    const b = await launch(app);
    try {
        const resp = await b.page.goto(url || app.url(`/index.php/${app.contextPath}`)).catch((e) => ({error: e.message}));
        await idle(b.page).catch(() => {});
        record(`${label}-home`, await screen(b.page).catch((e) => ({error: e.message})));
        return {status: resp && typeof resp.status === 'function' ? resp.status() : resp && resp.error, title: await b.page.title(), text: String(await b.page.locator('body').innerText().catch(() => '')).replace(/\s+/g, ' ').slice(0, 200)};
    } finally {
        await b.close();
    }
}

const PAGES = {
    ojs: ['publicknowledge/index', 'publicknowledge/article/view/1', 'publicknowledge/article/view/99999'],
    omp: ['publicknowledge/index', 'publicknowledge/catalog/book/5', 'publicknowledge/catalog/book/99999'],
    ops: ['publicknowledge/index', 'publicknowledge/preprint/view/2', 'publicknowledge/preprint/view/99999'],
};

forEachApp(async (app) => {
    const f = L.fleet33(app.name, app.dataset);
    const label = [MODE, DAY ? 'yesterday' : '', MODE === 'visits' ? VISIT : '', RUN === 'main' ? '' : RUN, app.name].filter(Boolean).join('-');
    const result = {app: app.name, mode: MODE, run: RUN, day: DAY, line: f.line, db: f.db};
    const up = (n) => {
        const u = L.upgrade(f, outFile(`${label}-upgrade${n}.log`));
        log(app.name, `upgrade ${n}: exit`, u.exit, u.lastMigration, u.success || '', JSON.stringify(u.messages), 'version', u.versionAfter, 'logs', Object.keys(u.logsAfter || {}));
        return u;
    };
    result.loaded = L.load33(f);
    log(app.name, 'loaded the 3.3 dataset', result.loaded);

    if (MODE === 'walk') {
        L.touchLog(f, DAY);
        result.logsBefore = L.logs(f);
        result.upgrade = up(1);
        result.home = await home(app, label);
        log(app.name, 'home', result.home.status, result.home.title);
        if (!result.upgrade.success) {
            result.rerun = up(2);
            for (const name of Object.keys(L.logs(f))) fs.rmSync(path.join(L.logDir(f), name));
            result.third = up(3);
            result.homeAfter = await home(app, `${label}-after`);
            log(app.name, 'home after', result.homeAfter.status, result.homeAfter.title);
        } else if (DAY === 1) {
            result.loader = L.php(f, ['lib/pkp/tools/scheduler.php', 'test', '--name=APP\\tasks\\UsageStatsLoader'], outFile(`${label}-loader.log`));
            const dir = path.join(f.filesDir, 'usageStats');
            result.usageStatsDir = Object.fromEntries(fs.readdirSync(dir).filter((d) => fs.statSync(path.join(dir, d)).isDirectory()).map((d) => [d, fs.readdirSync(path.join(dir, d))]));
            log(app.name, 'loader', result.loader.exit, result.loader.out.slice(-300), JSON.stringify(result.usageStatsDir));
        }
    } else if (MODE === 'nb') {
        L.writeLog(f, 0, PAGES[app.name]);
        L.writeLog(f, 1, PAGES[app.name].slice(0, 2));
        result.logsBefore = L.logs(f);
        result.upgrade = up(1);
        result.counterR5StartDate = L.q(f, "SELECT setting_value FROM site_settings WHERE setting_name = 'counterR5StartDate'");
        log(app.name, JSON.stringify(result.upgrade.logsAfter), JSON.stringify(result.counterR5StartDate));
        const archive = path.join(f.filesDir, 'usageStats', 'archive');
        fs.mkdirSync(archive, {recursive: true});
        for (const name of fs.readdirSync(archive)) fs.rmSync(path.join(archive, name));
        fs.copyFileSync(path.join(L.logDir(f), L.logName(0)), path.join(archive, 'usage_events_20200101.log')); // already the new format: every line invalid here
        const t = L.php(f, ['lib/pkp/tools/convertUsageStatsLogFile.php', 'usage_events_20200101.log'], outFile(`${label}-tool.log`));
        result.tool = {exit: t.exit, out: t.out.slice(0, 800), files: Object.fromEntries(fs.readdirSync(archive).map((n) => [n, fs.statSync(path.join(archive, n)).size]))};
        log(app.name, 'tool', JSON.stringify(result.tool));
        for (const name of fs.readdirSync(archive)) fs.rmSync(path.join(archive, name));
        const access = outFile(`${label}-access.log`);
        const line = (day) => `192.0.2.1 - - [${day}:10:00:00 +0000] "GET /index.php/${PAGES[app.name][1]} HTTP/1.1" 200 5120 "-" "Mozilla/5.0 (X11; Linux x86_64; rv:128.0) Gecko/20100101 Firefox/128.0"\n`;
        fs.writeFileSync(access, line('01/Dec/2026') + line('03/Dec/2026')); // no visit on 2 December
        const a = L.php(f, ['lib/pkp/tools/convertApacheAccessLogFile.php', access], outFile(`${label}-apache.log`));
        result.apache = {exit: a.exit, out: a.out.slice(0, 1500), archived: fs.readdirSync(archive).sort()};
        log(app.name, 'apache tool', a.exit, JSON.stringify(result.apache));
    } else if (MODE === 'visits') {
        if (VISIT === 'issue') L.q(f, 'UPDATE issues SET published = 0, current = 0');
        const s = await L.serve33(f, path.dirname(outFile('x')));
        try {
            const pages = VISIT === 'issue' ? ['issue'] : ['', 'article/view/17'];
            result.visits = [];
            for (const [i, p] of pages.entries()) result.visits.push(await home(app, `${label}-visit${i + 1}`, `${s.url}/index.php/publicknowledge/${p}`));
        } finally {
            s.stop();
        }
        result.logsBefore = L.logs(f);
        log(app.name, 'visits', JSON.stringify(result.visits), JSON.stringify(result.logsBefore));
        result.upgrade = up(1);
        const archive = path.join(f.filesDir, 'usageStats', 'archive');
        result.archive = fs.existsSync(archive) ? Object.fromEntries(fs.readdirSync(archive).map((n) => [n, fs.statSync(path.join(archive, n)).size])) : null;
        log(app.name, 'archive', JSON.stringify(result.archive));
    }
    record(label, result);
});
