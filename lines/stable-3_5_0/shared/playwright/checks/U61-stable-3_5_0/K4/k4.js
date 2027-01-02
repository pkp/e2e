// U61 on stable-3_5_0, claim check K4: the routine tasks and the two things that start them. Spec:
// lines/stable-3_5_0/docs/specs/U61-system-administration.md, Rules 20 and 21 to 21c, Settings bullets 3 to 5, register A8 (and
// the retired A9). OJS, OMP, OPS. The fleet has the built-in task runner off, so every part drives the kit's ownServer(), whose
// own configuration file it edits; only part "fleet" reads the fleet. A run of a task is read from the log file it leaves in
// files_dir/scheduledTaskLogs. The "server's own timetable" is `php lib/pkp/tools/scheduler.php run`, what the configuration
// file's crontab sample runs. A server whose PHP has a time zone of its own gets it from a one-line .ini (PHP_INI_SCAN_DIR).
//
// PART= (one per call, all three apps):
//   fleet     the fleet's System Information rows, its task logs, its stored last runs; the three config templates' defaults
//   prune     Rule 20 (q4): failed jobs of five ages, the removal run in the first hour of the site's day and in its evening, by the
//             server's tool and by the built-in runner; the date a job that fails now is given; about 2 min
//   keep      Settings 4: "delete_failed_jobs_after" 30, and the key removed, by both runners; about 2 min
//   missed    Rules 21b, 21c (q6, q7): the first page on a server that has never run a task; last runs moved back three days, two
//             months; five pages at once; a page inside the interval; an address with no journal; about 9 min
//   jobs      Settings 3 (q10): "process_jobs_at_task_scheduler" Off, On, On with the job runner on, and the server's tool in each
//             state; about 7 min
//   interval  Settings 5: "task_runner_interval" 60, 20 and 180, then "task_runner" Off; about 10 min
//   zone      Rules 21, 21a, 21b, 21c, Settings 5, A8 (q5, q6, q7, q11). WAITS FOR THE NEXT FULL UTC HOUR (start it 4 to 25 minutes
//             before; it stops by itself otherwise) and ends 7 minutes after it. Four servers, Z being a zone whose midnight is that hour:
//             A "time_zone" Z; B "time_zone" UTC with PHP in Z; C and D both Z (C has the server's tool run at midnight too)
//   utc       A8's other half: WAITS FOR 00:00 UTC (same window): "time_zone" America/Bogota, PHP with none
// Run from the repo root, twice (PROBE_RUN=s1, s2), in the background:
//   PKP_E2E_LINE=stable-3_5_0 PART=prune PROBE_RUN=s1 PROBE_FEATURE=U61-stable-3_5_0 PROBE_AGENT=ccK4 node bin/probe.js ojs \
//     lines/stable-3_5_0/shared/playwright/checks/U61-stable-3_5_0/K4/k4.js
// No bin/app-lock.sh in front: the script takes the app's shared lock itself and gives it up once its copies stand.
// Outputs: .reports/<feature>/<agent>/facts-<part>-<run>-<app>.json, snapshots u61k4-<part>-<nn>-<label>-<run>-<app>.json/.png. No
// other script and no file of another run is read. No assertions: it records, the reader judges; a step that stopped says FAILED.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const {request} = require('@playwright/test');
const kit = require('../../../probe');
const {forEachApp, launch, signIn, screen, shot, record, note, idle, sql, cli, ownServer, outFile} = kit;

const REPO = path.resolve(__dirname, '../../../../../../..');
const PART = process.env.PART || '';
const RUN = process.env.PROBE_RUN || 's0';
process.env.PROBE_RUN = `${RUN}.${PART}`; // parts run side by side without sharing a file or a copy
const TOOL = 'lib/pkp/tools/scheduler.php';
const REMOVE = 'PKP\\task\\RemoveFailedJobs';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (t) => { const ms = t - Date.now(); if (ms > 0) await sleep(ms); };
const clock = (d = new Date()) => d.toISOString().slice(11, 19);
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const siteClock = (zone) => new Intl.DateTimeFormat('en-GB', {timeZone: zone, dateStyle: 'short', timeStyle: 'medium'}).format(new Date());
const CANDIDATES = ['UTC', 'Africa/Johannesburg', 'Africa/Lagos', 'Asia/Riyadh', 'Asia/Dubai', 'Asia/Karachi', 'Asia/Dhaka', 'Asia/Jakarta', 'Asia/Singapore', 'Asia/Tokyo', 'Pacific/Guam', 'Pacific/Guadalcanal', 'Pacific/Fiji', 'Pacific/Tongatapu', 'Pacific/Kiritimati',
    'Atlantic/Cape_Verde', 'Atlantic/South_Georgia', 'America/Argentina/Buenos_Aires', 'America/La_Paz', 'America/Bogota', 'America/Costa_Rica', 'America/Phoenix', 'Pacific/Pitcairn', 'Pacific/Gambier', 'Pacific/Honolulu', 'Pacific/Pago_Pago'];
const hourIn = (zone, at = new Date()) => Number(new Intl.DateTimeFormat('en-GB', {timeZone: zone, hour: '2-digit', hourCycle: 'h23'}).format(at));
/** A zone whose clock reads `hour` (0 to 23) at `at`. */
const zoneAt = (hour, at = new Date()) => { const z = CANDIDATES.find((c) => hourIn(c, at) === hour); if (!z) throw new Error(`no zone where it is ${hour}:00 at ${at.toISOString()}`); return z; };
/** A zone other than UTC where it is evening now (21:00 to 23:59). */
const evening = () => CANDIDATES.find((c) => c !== 'UTC' && hourIn(c) >= 21);

// the app's shared lock, held for the copying only
const lock = (app) => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', app, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: REPO, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => new Promise((done) => { h.on('exit', done); h.stdin.end(); })); });
});

forEachApp(async (fleet) => {
    const N = fleet.name, cp = fleet.contextPath;
    const {JobsPage, FailedJobsPage} = require('../../../pages/AdminPages.js');
    const log = (...a) => console.log(`[${RUN} ${PART} ${N}]`, clock(), ...a);
    const facts = {failed: {}};
    const fact = (k, v) => { facts[k] = v; record(`facts-${PART}`, {[k]: v}, {merge: true}); log(`[${k}]`, JSON.stringify(v).slice(0, 3000)); };
    const step = async (name, fn) => { try { fact(name, await fn()); } catch (e) { facts.failed[name] = flat(e.stack || e.message, 900); record(`facts-${PART}`, {failed: facts.failed}, {merge: true}); log(`[${name} FAILED]`, facts.failed[name]); } };
    let n = 0;
    const servers = [], browsers = [];

    /** One server of this script's own with the helpers that read it. `phpZone`: the time zone its PHP is given. */
    async function server(name, {config = [], phpZone = null} = {}) {
        const withZone = async (fn) => {
            if (!phpZone) return fn();
            const dir = outFile(`php-${name}.d`); fs.mkdirSync(dir, {recursive: true}); fs.writeFileSync(path.join(dir, 'zone.ini'), `date.timezone = ${phpZone}\n`);
            process.env.PHP_INI_SCAN_DIR = `:${dir}`;
            try { return await fn(); } finally { delete process.env.PHP_INI_SCAN_DIR; }
        };
        // mail goes to the server's log, so that a task's emails do not reach the slot's Mailpit beside other checkers' reads
        const own = await withZone(() => ownServer(fleet, {config: [['email', 'default', 'log'], ...config]}));
        const app = own.app, S = {name, app, phpZone};
        servers.push(own);
        // a role's start is stored in UTC and read in the site's zone: west of UTC the administrator would hold no role yet
        sql(app, "update user_user_groups set date_start = date_start - interval '3 days' where date_start is not null");
        sql(app, 'delete from failed_jobs'); sql(app, 'delete from jobs');
        S.set = (section, key, value) => { // value null removes the key
            let t = fs.readFileSync(app.configFile, 'utf8');
            const re = new RegExp(`^${key}\\s*=.*$`, 'm');
            if (value === null) t = t.replace(re, `; (${key} removed)`);
            else if (re.test(t)) t = t.replace(re, `${key} = ${value}`);
            else t = t.replace(new RegExp(`^\\[${section}\\]\\s*$`, 'm'), `[${section}]\n${key} = ${value}`);
            fs.writeFileSync(app.configFile, t);
        };
        const dir = path.join(fs.readFileSync(app.configFile, 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m)[1], 'scheduledTaskLogs');
        let seen = new Set();
        const files = () => (fs.existsSync(dir) ? fs.readdirSync(dir) : []);
        S.mark = () => { seen = new Set(files()); };
        /** The logs written since the last mark() or ran(): "Task hh:mm:ss" (the UTC second the file was last written). */
        S.ran = () => { const now = files().filter((f) => !seen.has(f)); S.mark(); return now.map((f) => `${f.replace(/-[0-9a-f]{10,}.*$/i, '')} ${clock(fs.statSync(path.join(dir, f)).mtime)}`).sort((a, b) => a.split(' ')[1].localeCompare(b.split(' ')[1]) || a.localeCompare(b)); };
        S.mark();
        S.stored = () => { const v = sql(app, "select setting_value from site_settings where setting_name = 'taskRunnerLastRunSummary'"); return v ? Object.fromEntries(JSON.parse(v).map((r) => [r.taskName.split('\\').pop(), new Date(r.lastRun * 1000).toISOString().slice(0, 19)])) : null; };
        /** Move the stored last runs `back` seconds, those whose name matches `only`; the others are set to now. */
        S.move = (back, only = /./) => {
            const rows = JSON.parse(sql(app, "select setting_value from site_settings where setting_name = 'taskRunnerLastRunSummary'")), now = Math.floor(Date.now() / 1000);
            for (const r of rows) r.lastRun = only.test(r.taskName) ? r.lastRun - back : Math.max(now, r.lastRun);
            sql(app, `update site_settings set setting_value = '${JSON.stringify(rows).replace(/'/g, "''")}' where setting_name = 'taskRunnerLastRunSummary'`);
        };
        /** One page opened by a visitor who is not signed in. */
        S.visit = async (address = `/index.php/${cp}/en/about`) => { const r = await fetch(app.url(address), {redirect: 'manual', signal: AbortSignal.timeout(110_000)}); await r.text(); return `${clock()} ${r.status}`; };
        S.tool = (...args) => withZone(() => { const from = clock(), r = cli(app, TOOL, args); return {from, to: clock(), code: r.code, out: flat(r.stdout.replace(/\x1b\[[0-9;]*m/g, ''), 900), err: flat(r.stderr, 400)}; });
        S.list = () => withZone(() => { const r = cli(app, TOOL, ['list']); return r.stdout.replace(/\x1b\[[0-9;]*m/g, '').split('\n').map((l) => flat(l.replace(/\.{3,}/, ' '), 200)).filter(Boolean); });
        S.errors = () => fs.readFileSync(own.logFile, 'utf8').split('\n').filter((l) => /PHP (Fatal|Warning|Parse)|Uncaught|runner failed|\[5\d\d\]/i.test(l)).map((l) => flat(l, 260)).slice(0, 12);
        // ---- screens, as the Site Administrator
        S.open = async () => {
            const b = await launch(app); browsers.push(b); S.page = b.page;
            await signIn(S.page, 'admin', {contextPath: cp}); await idle(S.page);
        };
        S.shut = async () => { const b = browsers.pop(); await b.close(); S.page = null; }; // one browser at a time in the parts with four servers
        S.snap = async (label) => {
            const l = `u61k4-${PART}-${String(++n).padStart(2, '0')}-${name}-${label}`;
            const s = await screen(S.page).catch((e) => ({error: flat(e.message, 200)})); record(l, s); await shot(S.page, l).catch(() => {});
            return l;
        };
        S.info = async (re = /time_zone|task_runner|process_jobs_at|delete_failed|^job_runner\b/) => {
            await S.page.goto(app.url('/index.php/index/en/admin/systemInfo')); await idle(S.page);
            const rows = (await S.page.locator('tr').allInnerTexts()).map((x) => flat(x, 120)).filter((x) => re.test(x));
            return {snap: await S.snap('system-info'), rows};
        };
        /** Failed Jobs as the page lists them: which of `ids` have a row. */
        S.failed = async (ids, label) => {
            const p = new FailedJobsPage(S.page);
            await S.page.goto(app.url('/index.php/index/en/admin/failedJobs')); await idle(S.page); await sleep(1200);
            const listed = []; for (const [k, id] of Object.entries(ids)) if (await p.row(id).count()) listed.push(k);
            return {snap: await S.snap(label), listed, stored: Object.entries(ids).filter(([, id]) => sql(app, `select count(*) from failed_jobs where id = ${id}`) === '1').map(([k]) => k)};
        };
        S.jobs = async (ids, label) => {
            const p = new JobsPage(S.page);
            await S.page.goto(app.url('/index.php/index/en/admin/jobs')); await idle(S.page); await sleep(1200);
            let listed = 0; for (const id of ids) listed += await p.row(id).count();
            return {snap: await S.snap(label), listed, stored: S.waiting(ids)};
        };
        S.waiting = (ids) => Number(sql(app, `select count(*) from jobs where id in (${ids.join(',')})`));
        /** Failed jobs with their dates in the site's own clock, as the app stores them: {label: sql date expression}. */
        S.failJobs = (zone, ages) => {
            const ids = {}, dates = {}, site = `(now() at time zone '${zone}')`;
            for (const [k, at] of Object.entries(ages)) {
                const [id, when] = sql(app, `insert into failed_jobs (connection, queue, payload, exception, failed_at) values ('database', 'queue', '{"uuid":"u61vk4-${k}-${Date.now()}","displayName":"PKP\\\\jobs\\\\testJobs\\\\TestJobFailure","job":"","data":{}}', '{"message":"u61vk4 ${k}"}', date_trunc('second', ${at.replace(/SITE/g, site)})) returning id, failed_at`).split('\n')[0].split('|');
                ids[k] = Number(id); dates[k] = when;
            }
            return {ids, dates};
        };
        /** `count` waiting jobs of the app's own test job (the kind that succeeds), put on the default queue. */
        S.queue = (count = 1) => {
            const from = Number(sql(app, 'select coalesce(max(id), 0) from jobs'));
            for (let i = 0; i < count; i++) cli(app, 'lib/pkp/tools/jobs.php', ['test', '--only=success']);
            sql(app, `update jobs set queue = 'queue' where id > ${from}`);
            const ids = sql(app, `select id from jobs where id > ${from}`).split('\n').filter(Boolean).map(Number);
            if (ids.length !== count) throw new Error(`asked for ${count} waiting jobs, have ${ids.length}`);
            return ids;
        };
        return S;
    }
    /** The servers of a part, copied under the app's shared lock. */
    const copies = async (specs) => { const give = await lock(N); try { const out = []; for (const [name, o] of specs) out.push(await server(name, o)); return out; } finally { await give(); } };
    const every = async (ms, count, fn) => { const t0 = Date.now(), out = []; for (let i = 0; i < count; i++) { await until(t0 + i * ms); out.push(await fn()); } return out; };
    const AGES = {d181: "SITE - interval '181 days'", d180h3: "SITE - interval '180 days 3 hours'", beforeDay: "date_trunc('day', SITE) - interval '180 days 1 minute'", afterDay: "date_trunc('day', SITE) - interval '180 days' + interval '1 minute'", d179: "SITE - interval '179 days'"};
    const TWO = {d200: "SITE - interval '200 days'", d179: "SITE - interval '179 days'"};
    const ON = [['schedule', 'task_runner', 'On']];

    const PARTS = {
        async fleet() {
            await step('templates', async () => Object.fromEntries(['time_zone', 'job_runner', 'process_jobs_at_task_scheduler', 'delete_failed_jobs_after', 'task_runner', 'task_runner_interval'].map((k) => [k, (fs.readFileSync(path.join(REPO, path.relative(REPO, path.resolve(REPO, fleet.root)), 'config.TEMPLATE.inc.php'), 'utf8').match(new RegExp(`^${k}\\s*=.*$`, 'm')) || [])[0]])));
            await step('fleet', async () => {
                const b = await launch(fleet); browsers.push(b);
                await signIn(b.page, 'admin', {contextPath: cp}); await idle(b.page);
                await b.page.goto(fleet.url('/index.php/index/en/admin/systemInfo')); await idle(b.page);
                const rows = (await b.page.locator('tr').allInnerTexts()).map((x) => flat(x, 120)).filter((x) => /time_zone|task_runner|process_jobs_at|delete_failed|^job_runner\b/.test(x));
                record('u61k4-fleet-system-info', await screen(b.page)); await shot(b.page, 'u61k4-fleet-system-info');
                const dir = path.join(fs.readFileSync(path.resolve(REPO, fleet.root, fleet.configFile), 'utf8').match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m)[1], 'scheduledTaskLogs');
                return {rows, logs: fs.existsSync(dir) ? fs.readdirSync(dir) : 'no folder', lastRuns: sql(fleet, "select count(*) from site_settings where setting_name = 'taskRunnerLastRunSummary'")};
            });
        },

        async prune() {
            const [S] = await copies([['own', {}]]);
            await S.open();
            S.set('schedule', 'task_runner', 'On'); await S.visit(); await sleep(4000); // the runner gets to know its tasks (Rule 21c)
            S.set('schedule', 'task_runner', 'Off');
            for (const when of ['early', 'evening']) for (const by of ['tool', 'runner']) await step(`${when}-${by}`, async () => {
                const zone = when === 'early' ? zoneAt(0) : evening(), o = {zone, siteClock: siteClock(zone)};
                S.set('general', 'time_zone', `"${zone}"`);
                if (by === 'tool') {
                    o.info = await S.info();
                    const api = new fleet.api.constructor(await request.newContext({baseURL: S.app.baseURL, extraHTTPHeaders: {'X-Test-Key': S.app.testApiKey}, timeout: 90_000}));
                    const j = await api.createJob({state: 'failed'}); o.failedNow = {siteClock: siteClock(zone), stored: sql(S.app, `select failed_at from failed_jobs where id = ${Number(j.id)}`)};
                }
                const j = S.failJobs(zone, AGES); o.dates = j.dates;
                o.before = await S.failed(j.ids, `${when}-${by}-before`);
                S.mark();
                if (by === 'tool') o.run = await S.tool('test', `--name=${REMOVE}`);
                else {
                    S.move(3 * 86400, /RemoveFailedJobs/); S.set('schedule', 'task_runner', 'On');
                    for (let i = 0; i < 9 && !(o.ran || []).length; i++) { o.visit = await S.visit(); await sleep(3000); o.ran = S.ran(); if (!o.ran.length) await sleep(7000); }
                    S.set('schedule', 'task_runner', 'Off');
                }
                o.ran = o.ran || S.ran();
                o.after = await S.failed(j.ids, `${when}-${by}-after`);
                sql(S.app, 'delete from failed_jobs');
                return o;
            });
            fact('errors', S.errors());
        },

        async keep() {
            const [S] = await copies([['own', {}]]);
            await S.open();
            S.set('schedule', 'task_runner', 'On'); await S.visit(); await sleep(4000); S.set('schedule', 'task_runner', 'Off');
            const ages = {d400: "SITE - interval '400 days'", d181: "SITE - interval '181 days'", d31: "SITE - interval '31 days'", d29: "SITE - interval '29 days'"};
            for (const [name, value] of [['thirty', '30'], ['removed', null]]) for (const by of ['tool', 'runner']) await step(`${name}-${by}`, async () => {
                const o = {}; S.set('queues', 'delete_failed_jobs_after', '180'); S.set('queues', 'delete_failed_jobs_after', value);
                o.info = await S.info(/delete_failed/);
                const j = S.failJobs('UTC', ages); o.before = (await S.failed(j.ids, `${name}-${by}-before`)).listed;
                S.mark();
                if (by === 'tool') o.run = await S.tool('test', `--name=${REMOVE}`);
                else {
                    S.move(3 * 86400, /RemoveFailedJobs/); S.set('schedule', 'task_runner', 'On');
                    for (let i = 0; i < 9 && !(o.ran || []).length; i++) { o.visit = await S.visit(); await sleep(3000); o.ran = S.ran(); if (!o.ran.length) await sleep(7000); }
                    S.set('schedule', 'task_runner', 'Off');
                }
                o.ran = o.ran || S.ran();
                o.after = await S.failed(j.ids, `${name}-${by}-after`);
                sql(S.app, 'delete from failed_jobs');
                if (value === null) { const t = fs.readFileSync(S.app.configFile, 'utf8'); fs.writeFileSync(S.app.configFile, t.replace('; (delete_failed_jobs_after removed)', 'delete_failed_jobs_after = 180')); }
                return o;
            });
            fact('errors', S.errors());
        },

        async missed() {
            const [S] = await copies([['own', {config: ON}]]);
            const look = async (address) => { const v = await S.visit(address); await sleep(9000); return {visit: v, ran: S.ran()}; };
            const DAY = 86400, MONTHLY = /StatisticsReport|RemoveUnvalidatedExpiredUsers|UpdateIPGeoDB|UpdateRorRegistryDataset|EditorialReminders|SubscriptionExpiryReminder/, DAILY = new RegExp(`^(?!.*(${MONTHLY.source}))`);
            await step('first', async () => { const o = {storedBefore: S.stored()}; o.first = await look(); o.stored = S.stored(); await sleep(62_000); o.second = await look(); return o; });
            await step('threeDays', async () => { await sleep(62_000); S.move(3 * DAY, DAILY); const o = {moved: S.stored()}; o.first = await look(); o.stored = S.stored(); await sleep(62_000); o.second = await look(); return o; });
            await step('twoMonths', async () => { await sleep(62_000); S.move(62 * DAY, MONTHLY); const o = {moved: S.stored()}; o.first = await look(); await sleep(10_000); o.first.ran.push(...S.ran()); await sleep(62_000); o.second = await look(); return o; });
            await step('withinInterval', async () => { await sleep(62_000); const o = {claim: await look()}; S.move(DAY * 2, /RemoveFailedJobs/); o.tenSecondsOn = await look(); await sleep(55_000); o.minuteOn = await look(); return o; });
            await step('fiveAtOnce', async () => { await sleep(62_000); S.move(DAY * 3, /RemoveFailedJobs|ReviewReminder|UsageStatsLoader|RemoveExpiredInvitations/); const v = await Promise.all([1, 2, 3, 4, 5].map(() => S.visit())); await sleep(10_000); return {visits: v, ran: S.ran()}; });
            await step('noJournal', async () => { await sleep(62_000); S.move(DAY * 3, /RemoveFailedJobs/); const o = {unknownJournal: await look('/index.php/u61vk4nosuch/en/about')}; o.siteLogin = await look('/index.php/index/en/login'); return o; });
            fact('errors', S.errors());
        },

        async jobs() {
            const [S] = await copies([['own', {config: [...ON, ['queues', 'job_runner_max_jobs', '1']]}]]);
            await S.open(); await sleep(4000);
            const cfg = (proc, runner, tasks = 'On') => { S.set('queues', 'process_jobs_at_task_scheduler', proc); S.set('queues', 'job_runner', runner); S.set('schedule', 'task_runner', tasks); };
            /** Three jobs wait, one may run per go: pages every 25 s, and what is left after each. */
            const pages = async (name, proc, runner, count = 4) => step(name, async () => {
                cfg(proc, runner, 'Off'); const o = {info: (await S.info()).rows};
                if (runner === 'On') S.set('queues', 'job_runner', 'Off');
                const ids = S.queue(3); o.before = await S.jobs(ids, `${name}-before`);
                await sleep(62_000); S.mark(); cfg(proc, runner);
                o.pages = await every(25_000, count, async () => { const v = await S.visit(); await sleep(6000); return `${v} left ${S.waiting(ids)} ran ${S.ran().join(', ') || 'nothing'}`; });
                cfg('Off', 'Off', 'Off'); o.after = await S.jobs(ids, `${name}-after`); o.failed = sql(S.app, 'select count(*) from failed_jobs'); sql(S.app, 'delete from jobs');
                return o;
            });
            await pages('off', 'Off', 'Off'); await pages('on', 'On', 'Off'); await pages('both', 'On', 'On');
            /** The server's tool, no page opened. */
            for (const [name, proc, runner, tasks] of [['tool-off', 'Off', 'Off', 'Off'], ['tool-on', 'On', 'Off', 'Off'], ['tool-jobrunner', 'On', 'On', 'Off'], ['tool-both', 'On', 'On', 'On']]) await step(name, async () => {
                cfg('Off', 'Off', 'Off'); const ids = S.queue(3), o = {before: await S.jobs(ids, `${name}-before`)};
                S.mark(); cfg(proc, runner, tasks); o.run = await S.tool('run'); o.left = S.waiting(ids); o.ran = S.ran();
                cfg('Off', 'Off', 'Off'); o.after = await S.jobs(ids, `${name}-after`); sql(S.app, 'delete from jobs');
                return o;
            });
            fact('errors', S.errors());
        },

        async interval() {
            const [S] = await copies([['own', {config: [...ON, ['queues', 'process_jobs_at_task_scheduler', 'On']]}]]);
            const go = (name, value, ms, count) => step(name, async () => {
                S.set('schedule', 'task_runner_interval', value); await S.visit(); await sleep(Math.max(62_000, Number(value) * 1000 + 2000)); S.mark();
                const visits = await every(ms, count, () => S.visit()); await sleep(5000); return {from: visits[0], to: visits[visits.length - 1], pages: visits.length, ran: S.ran()};
            });
            await go('sixty', '60', 10_000, 14); await go('twenty', '20', 5_000, 26); await go('hundredEighty', '180', 20_000, 12);
            await step('off', async () => {
                S.set('schedule', 'task_runner_interval', '60'); S.set('schedule', 'task_runner', 'Off'); await sleep(62_000); S.move(3 * 86400, /./); S.mark();
                const visits = await every(25_000, 4, () => S.visit()); await sleep(5000); const o = {visits, ran: S.ran()};
                o.tool = await S.tool('run'); o.toolRan = S.ran(); await S.open(); o.info = await S.info(); return o;
            });
            fact('errors', S.errors());
        },

        async zone() {
            const H = new Date(); H.setUTCMinutes(0, 0, 0); H.setUTCHours(H.getUTCHours() + 1);
            const left = (H - Date.now()) / 60_000; if (left < 4 || left > 25) throw new Error(`${left.toFixed(1)} minutes to the hour: start 4 to 25 minutes before it`);
            const Z = zoneAt(0, H); if (Z === 'UTC') throw new Error('the next hour is 00:00 UTC: run part utc');
            const all = await copies([['A', {config: [...ON, ['general', 'time_zone', `"${Z}"`]]}], ['B', {config: ON, phpZone: Z}], ['C', {config: [...ON, ['general', 'time_zone', `"${Z}"`]], phpZone: Z}], ['D', {config: [...ON, ['general', 'time_zone', `"${Z}"`]], phpZone: Z}]]);
            const [A, B, C, D] = all, O = {}, ids = {};
            fact('plan', {midnightUtc: H.toISOString(), zone: Z});
            for (const S of all) await step(`${S.name}-before`, async () => {
                const o = {storedBefore: S.stored(), phpZone: S.phpZone}; const j = S.failJobs(S.name === 'B' ? 'UTC' : Z, TWO); ids[S.name] = j.ids;
                await S.open(); o.info = await S.info(/time_zone|task_runner/); o.failed = await S.failed(j.ids, 'before'); await sleep(2000);
                o.ran = S.ran(); o.stored = S.stored(); await S.shut(); return o;
            });
            await step('lists', async () => ({A: await A.list(), B: await B.list()}));
            if (H - Date.now() < 65_000) throw new Error('less than 65 s of quiet left before the hour');
            await until(H.getTime() + 2000);
            await step('atMidnight', async () => {
                const o = {clock: {site: siteClock(Z), utc: clock()}};
                [o.B, o.A] = await Promise.all([B.visit(), A.visit()]); await sleep(7000); o.Aran = A.ran(); o.Bran = B.ran();
                for (const S of [C, A, B]) { const r = await S.tool('run'); o[`${S.name}tool`] = {from: r.from, to: r.to, code: r.code, err: r.err, ran: S.ran()}; }
                return o;
            });
            await until(H.getTime() + 80_000);
            await step('minuteLater', async () => { const o = {A: await A.visit(), B: await B.visit()}; await sleep(7000); o.Aran = A.ran(); o.Bran = B.ran(); o.Astored = A.stored(); o.Bstored = B.stored(); return o; });
            await until(H.getTime() + 240_000);
            await step('fourMinutesLater', async () => { const o = {C: await C.visit(), D: await D.visit()}; await sleep(8000); o.Cran = C.ran(); o.Dran = D.ran(); return o; });
            await until(H.getTime() + 330_000);
            await step('sixMinutesLater', async () => { const o = {C: await C.visit(), D: await D.visit()}; await sleep(7000); o.Cran = C.ran(); o.Dran = D.ran(); return o; });
            for (const S of all) await step(`${S.name}-after`, async () => { await S.open(); const o = {failed: await S.failed(ids[S.name], 'after'), errors: S.errors()}; await S.shut(); return o; });
        },

        async utc() {
            const H = new Date(); H.setUTCMinutes(0, 0, 0); H.setUTCHours(H.getUTCHours() + 1);
            const left = (H - Date.now()) / 60_000; if (H.getUTCHours() !== 0 || left < 2 || left > 25) throw new Error(`${left.toFixed(1)} minutes to ${H.toISOString()}: start 2 to 25 minutes before 00:00 UTC`);
            const Z = 'America/Bogota', [S] = await copies([['E', {config: [...ON, ['general', 'time_zone', `"${Z}"`]]}]]);
            let ids;
            await step('before', async () => { const o = {storedBefore: S.stored()}; const j = S.failJobs(Z, TWO); ids = j.ids; await S.open(); o.info = await S.info(/time_zone|task_runner/); o.failed = await S.failed(ids, 'before'); await sleep(2000); o.ran = S.ran(); o.stored = S.stored(); o.list = await S.list(); await S.page.goto('about:blank'); return o; });
            await until(H.getTime() + 2000);
            await step('atMidnightUtc', async () => { const o = {site: siteClock(Z), visit: await S.visit()}; await sleep(8000); o.ran = S.ran(); const r = await S.tool('run'); o.tool = {from: r.from, to: r.to, code: r.code, err: r.err, ran: S.ran()}; return o; });
            await until(H.getTime() + 80_000);
            await step('minuteLater', async () => { const o = {visit: await S.visit()}; await sleep(7000); o.ran = S.ran(); o.failed = await S.failed(ids, 'after'); return o; });
            fact('errors', S.errors());
        },
    };
    if (!PARTS[PART]) throw new Error(`PART= one of ${Object.keys(PARTS).join(', ')}`);
    try {
        await PARTS[PART]();
        if (RUN === 's1' && PART === 'missed' && N === 'ojs') note('Routine tasks: a run leaves files_dir/scheduledTaskLogs/<Task>-<id>-<date>.log; on ownServer() with [schedule] task_runner = On every page (the admin screens too) starts due tasks at its end, so look at a "before" state with the runner Off; the last runs are site_settings.taskRunnerLastRunSummary and moving them back stands for a missed midnight; PHP\'s own zone goes in through PHP_INI_SCAN_DIR set round ownServer() (K4/k4.js); mail to the server log with [email] default = log.');
    } finally {
        fact('end', {failed: Object.keys(facts.failed)});
        for (const b of browsers) await b.close().catch(() => {});
        for (const s of servers) s.close();
    }
});
