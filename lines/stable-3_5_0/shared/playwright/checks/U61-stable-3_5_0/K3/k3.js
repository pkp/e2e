// U61 on stable-3_5_0, claim check K3: Administration › "View Jobs" and "View Failed Jobs", a failed job's "Try Again", "Delete" and
// "Details", "Requeue All Failed Jobs", and the built-in job runner with its limits. Spec:
// lines/stable-3_5_0/docs/specs/U61-system-administration.md, Fields (Jobs, Failed Jobs, Failed Job Details), Rules 13 to 19, the
// "Try Again" bullet of Side effects, Settings bullets 1 and 2, register A3, A4, A6. OJS, OMP, OPS.
// Every part drives the kit's ownServer(), a copy of the fleet with jobs of its own: the two lists are install-wide, so on the fleet
// another checker's jobs would count in every total. The fleet has the job runner off, and so has the copy until part "runner" turns
// it on. Jobs: lib/pkp's own test jobs (the `_test` job scenario, `jobs.php test`), copied in the copy's database where a part needs
// fifty of them; on the default queue ("queue") where the job runner must run them, because it leaves the testing queue alone; and a
// real one, an announcement's email, added and deleted on a journal's screens. A job that takes time is a trigger on the copy's
// "jobs" table that sleeps when a job is done.
//
// PART= (one per call, all three apps):
//   lists    Fields, Rules 13 and 15: both lists empty, one job, a journal's job, 50, 51 and 101 rows, no refresh; about 3 min
//   actions  Rules 16, 17, 17b, 18, A3: "Try Again", "Delete", "Details", refusals in a second tab, a page's last row; about 3 min
//   requeue  Rule 19, A4, A6: two pages, mixed, none with data, emptied elsewhere with and without page links; about 2 min
//   runner   Rule 14, Settings 1 and 2, Side effects: runner off, a worker, runner on, tries, limits, the lock; about 5 min
//   zone     the date texts of Rules 13 and 15 on a site with "time_zone" set; about 1 min
// STEPS=<name,name> runs those steps of the part alone and merges their facts into the run's (a repeat after a step that stopped).
// Run from the repo root, twice (PROBE_RUN=s1, s2), in the background:
//   PKP_E2E_LINE=stable-3_5_0 PART=lists PROBE_RUN=s1 PROBE_FEATURE=U61-stable-3_5_0 PROBE_AGENT=ccK3 node bin/probe.js ojs \
//     lines/stable-3_5_0/shared/playwright/checks/U61-stable-3_5_0/K3/k3.js
// No bin/app-lock.sh in front: the script takes the app's shared lock itself and gives it up once its copy stands.
// Outputs: .reports/<feature>/<agent>/facts-<part>-<run>-<app>.json, snapshots <part>-<nn>-<label>-<run>-<app>.json/.png. No other
// script and no file of another run is read. No assertions: it records, the reader judges; a step that stopped says FAILED.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const {request} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, sql, cli, ownServer, tag} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');
const PART = process.env.PART || '';
const RUN = process.env.PROBE_RUN || 's0';
process.env.PROBE_RUN = `${RUN}.${PART}`; // parts run side by side without sharing a file or a copy
const STEPS = process.env.STEPS ? process.env.STEPS.split(',') : null;
const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const clock = () => new Date().toISOString().slice(11, 23);
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace('/index.php/index', '');
const TESTQ = 'queuedTestJob';

// the app's shared lock, held for the copying only
const lock = (app) => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', app, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: REPO, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => new Promise((done) => { h.on('exit', done); h.stdin.end(); })); });
});

forEachApp(async (fleet) => {
    const N = fleet.name, cp = fleet.contextPath;
    const log = (...a) => console.log(`[${RUN} ${PART} ${N}]`, clock(), ...a);
    const facts = {failed: {}};
    const fact = (k, v) => { facts[k] = v; record(`facts-${PART}`, {[k]: v}, {merge: true}); log(`[${k}]`, JSON.stringify(v).slice(0, 1500)); };
    const step = async (name, fn) => { if (STEPS && !STEPS.includes(name)) return; try { wipe(); fact(name, await fn()); } catch (e) { facts.failed[name] = flat(e.stack || e.message, 900); record(`facts-${PART}`, {failed: facts.failed}, {merge: true}); log(`[${name} FAILED]`, facts.failed[name]); } };
    let n = 0;
    const browsers = [];
    const snap = async (page, label) => {
        const l = `${PART}-${String(++n).padStart(2, '0')}-${label}`;
        const s = await screen(page).catch((e) => ({error: flat(e.message, 200)}));
        record(l, s); await shot(page, l).catch(() => {});
        return {snap: l, s};
    };
    const config = [['email', 'default', 'log']]; // mail to the copy's own server log
    if (PART === 'zone') config.push(['general', 'time_zone', '"America/Bogota"']);
    const give = await lock(N);
    let own;
    try { own = await ownServer(fleet, {config}); } finally { await give(); }
    const app = own.app;
    // a role's start is stored in UTC and read in the site's zone: west of UTC the administrator would hold no role yet
    sql(app, "update user_user_groups set date_start = date_start - interval '3 days' where date_start is not null");
    const wipe = () => { sql(app, 'drop trigger if exists u61vk3_slow on jobs'); sql(app, 'delete from failed_jobs'); sql(app, 'delete from jobs'); };
    wipe();
    const api = new fleet.api.constructor(await request.newContext({baseURL: app.baseURL, extraHTTPHeaders: {'X-Test-Key': app.testApiKey}, timeout: 90_000}));
    const set = (key, value) => { const t = fs.readFileSync(app.configFile, 'utf8'); const re = new RegExp(`^${key}\\s*=.*$`, 'm'); if (!re.test(t)) throw new Error(`no ${key} in the configuration`); fs.writeFileSync(app.configFile, t.replace(re, `${key} = ${value}`)); };
    const num = (q) => Number(sql(app, q));
    const waiting = (q = 'queue') => num(`select count(*) from jobs where queue = '${q}'`);
    const failedCount = () => num('select count(*) from failed_jobs');
    const visit = async () => { const t = Date.now(); const r = await fetch(app.url(`/index.php/${cp}/en/about`), {redirect: 'manual', signal: AbortSignal.timeout(110_000)}); await r.text(); return `${r.status} in ${((Date.now() - t) / 1000).toFixed(1)} s`; };
    /** `count` more rows like row `id`, each with a uuid of its own. */
    const copyJob = (id, count) => sql(app, `insert into jobs (queue, payload, attempts, reserved_at, available_at, created_at) select queue, replace(payload, payload::json->>'uuid', gen_random_uuid()::text), attempts, reserved_at, available_at, created_at from jobs, generate_series(1, ${count}) where id = ${id}`);
    const copyFailed = (id, count) => sql(app, `insert into failed_jobs (connection, queue, payload, exception, failed_at) select connection, queue, replace(payload, payload::json->>'uuid', gen_random_uuid()::text), exception, failed_at from failed_jobs, generate_series(1, ${count}) where id = ${id}`);
    const failedIds = () => sql(app, 'select id from failed_jobs order by id').split('\n').filter(Boolean).map(Number);
    /** `count` waiting test jobs of one kind on the default queue. */
    const queue = async (count, kind = 'success') => {
        let id;
        if (kind === 'failure') id = Number((await api.createJob({state: 'queued'})).id);
        else { const from = num('select coalesce(max(id), 0) from jobs'); cli(app, 'lib/pkp/tools/jobs.php', ['test', '--only=success']); id = num(`select id from jobs where id > ${from}`); }
        sql(app, `update jobs set queue = 'queue' where id = ${id}`);
        if (count > 1) copyJob(id, count - 1);
        return id;
    };

    // ---- the browser: every request to the jobs addresses, and the answers of 500 and more
    const open = async (user = 'admin', o = {}) => {
        const b = await launch(app); browsers.push(b);
        await signIn(b.page, user, {contextPath: cp, ...o}); await idle(b.page);
        return b.page;
    };
    const isList = (r) => r.request().method() === 'GET' && /\/api\/v1\/jobs\/(failed\/)?all/.test(r.url());
    const isAction = (r) => r.request().method() === 'POST' && /\/api\/v1\/jobs\//.test(r.url());
    const OP = {jobs: 'jobs', failed: 'failedJobs'};
    const go = async (page, kind) => { const w = page.waitForResponse(isList, {timeout: T}).catch(() => null); await page.goto(app.url(`/index.php/index/en/admin/${OP[kind]}`)); await w; await idle(page); };
    const pageNo = async (page, k) => { const w = page.waitForResponse(isList, {timeout: T}).catch(() => null); await page.getByRole('button', {name: `Go to Page ${k}`, exact: true}).click(); await w; await idle(page); };
    const row = (page, id) => page.locator('main table tbody tr').filter({has: page.locator('td').first().filter({hasText: new RegExp(`^\\s*${id}\\s*$`)})});
    /** What the list shows now. */
    const list = async (page, {rows = 3} = {}) => page.evaluate((rows) => {
        const main = document.querySelector('main') || document.body, t = main.querySelector('table'), txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const all = t ? [...t.querySelectorAll('tbody tr')].map((tr) => [...tr.querySelectorAll('td')].map(txt)) : [];
        const d = t && document.getElementById(t.getAttribute('aria-describedby')), l = t && document.getElementById(t.getAttribute('aria-labelledby'));
        const nav = main.querySelector('nav.pkpPagination, .pkpPagination');
        return {tab: document.title, h1: txt(main.querySelector('h1')), title: txt(l), line: txt(d), bold: d ? [...d.querySelectorAll('strong')].map(txt) : [], columns: t ? [...t.querySelectorAll('thead th')].map((e) => e.textContent.trim()) : null,
            rows: all.length, first: all.slice(0, rows), ids: all.map((r) => Number(r[0])).filter(Boolean), controlsInRows: t ? t.querySelectorAll('tbody button, tbody a, tbody input').length : 0, pages: nav ? txt(nav) : null,
            requeueAll: [...main.querySelectorAll('button')].filter((b) => /Requeue All/.test(b.innerText)).length, circles: [...main.querySelectorAll('.pkpSpinner')].filter((e) => e.offsetParent).length};
    }, rows);
    const short = ({ids, ...l}) => ({...l, ids: ids.length > 8 ? `${ids.length}: ${ids.slice(0, 8).join(' ')} … ${ids.slice(-2).join(' ')}` : ids.join(' ')});
    const see = async (page, kind, label, o) => { await go(page, kind); const s = await snap(page, label); return {snap: s.snap, ...short(await list(page, o))}; };
    const notice = async (page) => { const e = page.locator('.pkpNotification').last(); if (!(await e.waitFor({timeout: 6000}).then(() => true).catch(() => false))) return null; const b = await e.boundingBox().catch(() => null); return {text: flat(await e.innerText().catch(() => '')), box: b && `${Math.round(b.x)},${Math.round(b.y)} ${Math.round(b.width)}x${Math.round(b.height)}`}; };
    const closeNotices = async (page) => { for (const b of await page.locator('.pkpNotification').getByRole('button', {name: 'Close'}).all()) await b.click({timeout: 2000}).catch(() => {}); };
    const win = async (page, ms = 1500) => { const d = page.getByRole('dialog').last(); if (!(await d.waitFor({timeout: ms}).then(() => true).catch(() => false))) return null; return {name: flat(await d.getByRole('heading').first().innerText().catch(() => '')), text: flat(await d.innerText(), 700), buttons: await d.getByRole('button').allInnerTexts()}; };
    const ok = async (page) => { await page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1500); return {windows: await page.getByRole('dialog').count()}; };
    const answer = async (w) => { const r = await w; return r ? `${r.status()} ${r.request().headers()['x-http-method-override'] || r.request().method()} ${rel(r.url())}` : 'no request'; };
    /** Press one control of one row and read the page at once. */
    const press = async (page, id, name, label) => {
        await closeNotices(page); const w = page.waitForResponse(isAction, {timeout: T}).catch(() => null);
        await row(page, id).getByRole('button', {name, exact: true}).click();
        const o = {id, answer: await answer(w)}; o.window = await win(page, 1000); o.notice = o.window ? await page.locator('.pkpNotification').count() : await notice(page);
        if (label) { const s = await snap(page, label); o.snap = s.snap; o.browserAsked = s.s.browserDialogs; }
        o.rowThere = await row(page, id).count(); o.now = short(await list(page, {rows: 1}));
        return o;
    };
    const requeueAll = async (page, label) => {
        await closeNotices(page); const w = page.waitForResponse(isAction, {timeout: T}).catch(() => null);
        await page.getByRole('button', {name: 'Requeue All Failed Jobs', exact: true}).click();
        const o = {answer: await answer(w)}; o.window = await win(page, 1000); o.notice = o.window ? await page.locator('.pkpNotification').count() : await notice(page);
        await idle(page); o.snap = (await snap(page, label)).snap; o.now = short(await list(page, {rows: 2}));
        return o;
    };

    /** The announcement panel's "Short Description" (the press's page object names the step otherwise). */
    const describe = (panel, text) => (panel.typeShortDescription ? panel.typeShortDescription(text) : panel.typeRich('descriptionShort', text));

    const PARTS = {
        async lists() {
            const J = tag('u61vk3');
            await api.createContext({tag: J, enableAnnouncements: true, users: [{username: `${J}mg`, roles: ['manager']}, {username: `${J}rd`, roles: ['reader']}]});
            wipe();
            const page = await open();
            await step('empty', async () => {
                const o = {};
                for (const [k, link] of [['jobs', 'View Jobs'], ['failed', 'View Failed Jobs']]) {
                    await page.goto(app.url('/index.php/index/en/admin')); await idle(page);
                    const w = page.waitForResponse(isList, {timeout: T}).catch(() => null);
                    await page.locator('main').getByRole('link', {name: link, exact: true}).click(); await w; await idle(page);
                    o[k] = {url: rel(page.url()), snap: (await snap(page, `${k}-none`)).snap, ...short(await list(page))};
                }
                await loc(page, 'Failed Jobs: the table', page.getByRole('table', {name: 'View Failed Jobs'}));
                return o;
            });
            // a job a journal's own screen hands off, beside a test job and another queue's
            await step('journalJob', async () => {
                const mp = await open(`${J}mg`, {contextPath: J});
                const {AnnouncementsPage} = require(path.join(fleet.suiteDir, 'pages', 'AnnouncementsPages.js'));
                const ann = new AnnouncementsPage(mp, J), l = ann.list();
                const u = (p) => app.url(p); await mp.goto(u(`/index.php/${J}/en/management/settings/announcements`)).catch(() => {}); await idle(mp);
                const o = {url: rel(mp.url())};
                const panel = await l.openAdd(); await panel.titleInput().fill('Board meeting'); await describe(panel, 'Agenda to follow.'); await panel.sendEmailBox().check(); await panel.save(); await idle(mp);
                o.stored = sql(app, `select id || ' ' || queue || ' ' || substring(payload from '"displayName":"([^"]*)"') || ' tries ' || substring(payload from '"maxTries":([0-9]+)') from jobs order by id`).split('\n');
                await api.createJob({state: 'queued'});
                o.list = await see(page, 'jobs', 'jobs-from-a-journal');
                wipe(); return o;
            });
            await step('one', async () => {
                const a = await api.createJob({state: 'queued'}), o = {id: a.id, one: await see(page, 'jobs', 'jobs-one')};
                let gets = 0; const count = (r) => { if (/\/api\/v1\/jobs\//.test(r.url())) gets++; }; page.on('request', count);
                const b = await api.createJob({state: 'queued'}); await sleep(12_000); page.off('request', count);
                o.twelveSecondsOn = {added: b.id, listRequests: gets, ...short(await list(page))};
                o.opened = short(await (async () => { await page.reload(); await idle(page); return list(page); })());
                // a worker's hold on a job is its "reserved_at"; a job tried before has "attempts"
                sql(app, `update jobs set reserved_at = extract(epoch from now())::int, attempts = 1 where id = ${b.id}`); sql(app, `update jobs set attempts = 2 where id = ${a.id}`);
                o.oneHeldByAWorker = await see(page, 'jobs', 'jobs-one-being-run');
                // Back and Forward, arriving from Administration
                await page.getByRole('navigation', {name: 'You are here:'}).getByRole('link', {name: 'Administration'}).click(); await idle(page);
                sql(app, `delete from jobs where id = ${a.id}`);
                await page.goBack(); await idle(page); o.back = {url: rel(page.url()), ...short(await list(page))};
                wipe(); return o;
            });
            await step('many', async () => {
                const o = {}, a = await api.createJob({state: 'queued'}); copyJob(a.id, 49);
                o.fifty = await see(page, 'jobs', 'jobs-50', {rows: 0}); copyJob(a.id, 1);
                sql(app, `update jobs set attempts = 1 where id in (select id from jobs order by id limit 2)`); // a stored row that changed moves in the list
                o.fiftyOne = await see(page, 'jobs', 'jobs-51', {rows: 0}); await pageNo(page, 2); o.fiftyOnePage2 = {snap: (await snap(page, 'jobs-51-page2')).snap, ...short(await list(page))};
                copyJob(a.id, 50); o.hundredOne = await see(page, 'jobs', 'jobs-101', {rows: 0}); const ids = [];
                for (let k = 1; k <= 3; k++) { if (k > 1) await pageNo(page, k); const l = await list(page); ids.push(...l.ids); o[`hundredOnePage${k}`] = `${l.rows} rows, ${l.pages}`; }
                o.everyJobOnce = `${ids.length} listed, ${new Set(ids).size} different, in ID order: ${ids.every((x, i) => !i || x > ids[i - 1])}`;
                wipe(); return o;
            });
            await step('failedMany', async () => {
                const o = {}, a = await api.createJob({state: 'failed'});
                o.one = await see(page, 'failed', 'failed-one');
                o.controls = await row(page, a.id).locator('td').last().evaluate((td) => [...td.querySelectorAll('button,a')].map((b) => `${b.innerText.trim()} ${b.tagName} ${getComputedStyle(b).color}`));
                o.places = {requeue: await page.getByRole('button', {name: 'Requeue All Failed Jobs'}).boundingBox(), table: await page.locator('main table').boundingBox()};
                o.dbFailedAt = sql(app, `select failed_at from failed_jobs where id = ${a.id}`);
                copyFailed(a.id, 49); o.fifty = await see(page, 'failed', 'failed-50', {rows: 0}); copyFailed(a.id, 1); sql(app, `update failed_jobs set queue = 'queue' where id = ${a.id}`);
                o.fiftyOne = await see(page, 'failed', 'failed-51', {rows: 1}); await pageNo(page, 2); o.page2 = {snap: (await snap(page, 'failed-51-page2')).snap, ...short(await list(page))};
                wipe(); return o;
            });
        },

        async actions() {
            const page = await open();
            await step('tryAgain', async () => {
                const o = {}, a = await api.createJob({state: 'failed'}), b = await api.createJob({state: 'failed'}); await api.createJob({state: 'failed'});
                sql(app, `update failed_jobs set queue = 'queue' where id = ${b.id}`);
                const was = (id) => sql(app, `select queue || ' ' || md5(payload) from failed_jobs where id = ${id}`);
                o.before = await see(page, 'failed', 'before-try-again'); o.stored = {[a.id]: was(a.id), [b.id]: was(b.id)};
                o.testQueue = await press(page, a.id, 'Try Again', 'try-again'); o.defaultQueue = await press(page, b.id, 'Try Again', 'try-again-default-queue');
                o.reload = short(await (async () => { await page.reload(); await idle(page); return list(page); })());
                o.newJobs = sql(app, "select id || ' ' || queue || ' ' || md5(payload) || ' attempts ' || attempts from jobs order by id").split('\n');
                o.jobs = await see(page, 'jobs', 'jobs-after-try-again'); wipe(); return o;
            });
            // a double click on each button: a second press before the first is answered
            for (const [name, button] of [['twiceTryAgain', 'Try Again'], ['twiceDelete', 'Delete'], ['twiceRequeueAll', 'Requeue All Failed Jobs']]) await step(name, async () => {
                const o = {}, a = await api.createJob({state: 'failed'}), b = await api.createJob({state: 'failed'}); o.failedJobs = [a.uuid.slice(0, 8), b.uuid.slice(0, 8)]; await go(page, 'failed');
                const seen = []; const f = (r) => { if (isAction(r)) seen.push(`${r.status()} ${rel(r.url())}`); }; page.on('response', f);
                await (button === 'Requeue All Failed Jobs' ? page : row(page, a.id)).getByRole('button', {name: button, exact: true}).dblclick(); await idle(page); page.off('response', f);
                o.answers = seen; o.window = await win(page, 1000); const s = await snap(page, name); o.snap = s.snap; o.notices = s.s.notices; if (o.window) await ok(page);
                o.now = short(await list(page, {rows: 2})); o.failedLeft = failedIds().length; o.jobs = sql(app, `select id || ' ' || substring(payload from '"uuid":"(.{8})') from jobs order by id`).split('\n').filter(Boolean);
                await page.reload(); await idle(page); o.reload = (await list(page)).line; return o;
            });
            // the two requests of a double click race each other: what ten of them left
            await step('twiceTally', async () => {
                const o = [];
                for (const button of ['Try Again', 'Requeue All Failed Jobs']) for (let i = 0; i < 10; i++) {
                    wipe(); const a = await api.createJob({state: 'failed'}), seen = []; const f = (r) => { if (isAction(r)) seen.push(r.status()); }; await go(page, 'failed'); page.on('response', f);
                    await (button === 'Try Again' ? row(page, a.id) : page).getByRole('button', {name: button, exact: true}).dblclick(); await idle(page); page.off('response', f);
                    const w = await win(page, 800); o.push(`${button}: ${seen.join('+')}, ${num('select count(*) from jobs')} job(s) queued from 1, "${w ? w.text : 'no window'}"`);
                }
                const n = {}; for (const x of o) n[x] = (n[x] || 0) + 1; return n;
            });
            await step('twiceDeleteTally', async () => {
                const n = {};
                for (let i = 0; i < 10; i++) {
                    wipe(); const a = await api.createJob({state: 'failed'}), seen = []; await api.createJob({state: 'failed'}); const f = (r) => { if (isAction(r)) seen.push(r.status()); }; await go(page, 'failed'); page.on('response', f);
                    await row(page, a.id).getByRole('button', {name: 'Delete', exact: true}).dblclick(); await idle(page); page.off('response', f);
                    const w = await win(page, 800), l = await list(page), x = `${seen.join('+')}, "${w ? w.text : 'no window'}", ${failedCount()} left of 2, the page: "${l.line}", ${l.ids.length} row(s), Requeue All ${l.requeueAll}`; n[x] = (n[x] || 0) + 1;
                    if (/total of 0/.test(l.line) && !n.snap) n.snap = (await snap(page, 'twice-delete-total-wrong')).snap;
                } return n;
            });
            await step('delete', async () => {
                const o = {}, a = await api.createJob({state: 'failed'}); await api.createJob({state: 'failed'}); await go(page, 'failed');
                o.press = await press(page, a.id, 'Delete', 'delete'); await page.reload(); await idle(page); o.reload = short(await list(page, {rows: 1}));
                o.stored = num(`select count(*) from failed_jobs where id = ${a.id}`); o.jobs = num('select count(*) from jobs'); wipe(); return o;
            });
            await step('noData', async () => {
                const o = {}, a = await api.createJob({state: 'failed'}), b = await api.createJob({state: 'failed'}); sql(app, `update failed_jobs set payload = '' where id = ${a.id}`);
                o.before = await see(page, 'failed', 'no-data'); o.tryAgain = await press(page, a.id, 'Try Again', 'no-data-try-again'); o.afterOk = await ok(page); o.rowAfterOk = await row(page, a.id).count();
                await row(page, a.id).getByRole('link', {name: 'Details', exact: true}).click(); await page.waitForURL(/failedJobDetails/); await idle(page); const s = await snap(page, 'no-data-details'); o.details = {snap: s.snap, main: flat(s.s.text && s.s.text.main, 400)};
                await go(page, 'failed'); o.delete = await press(page, a.id, 'Delete'); o.left = failedIds().join(' ') === String(b.id); wipe(); return o;
            });
            // a row gone elsewhere, in both orders and for both buttons
            await step('refused', async () => {
                const o = {}, B = await page.context().newPage();
                for (const [first, second] of [['Delete', 'Try Again'], ['Delete', 'Delete'], ['Try Again', 'Delete'], ['Try Again', 'Try Again']]) {
                    const a = await api.createJob({state: 'failed'}); await api.createJob({state: 'failed'}); await go(page, 'failed'); await go(B, 'failed');
                    const k = `${first} then ${second}`; o[k] = {first: (await press(page, a.id, first)).answer, second: await press(B, a.id, second, `refused-${first}-${second}`.replace(/ /g, ''))};
                    o[k].afterOk = {...(await ok(B)), rowThere: await row(B, a.id).count(), line: (await list(B)).line};
                    await B.reload(); await idle(B); o[k].reload = {rowThere: await row(B, a.id).count(), line: (await list(B)).line}; wipe();
                }
                await B.close(); return o;
            });
            // a list of two pages whose rows leave one by one
            await step('pageEmptied', async () => {
                const o = {}, a = await api.createJob({state: 'failed'}); copyFailed(a.id, 51); await go(page, 'failed'); await pageNo(page, 2);
                const [x, y] = (await list(page)).ids; o.firstOfTwo = await press(page, x, 'Delete'); o.lastOfPage2 = await press(page, y, 'Delete', 'page2-last-row-deleted');
                await sleep(6000); o.sixSecondsOn = short(await list(page)); await page.reload(); await idle(page); o.reload = short(await list(page, {rows: 0})); copyFailed(a.id, 1);
                await go(page, 'failed'); const id = (await list(page)).ids[0]; o.onPage1 = await press(page, id, 'Try Again', 'page1-row-left'); wipe(); return o;
            });
            await step('details', async () => {
                const o = {}, a = await api.createJob({state: 'failed'}); await go(page, 'failed'); const link = row(page, a.id).getByRole('link', {name: 'Details', exact: true});
                o.link = `${await link.getAttribute('href')} target ${await link.getAttribute('target')}`; const tabs = page.context().pages().length;
                await link.click(); await page.waitForURL(/failedJobDetails/); await idle(page); const s = await snap(page, 'details'); const address = page.url();
                o.page = {id: a.id, snap: s.snap, url: rel(address), sameTab: page.context().pages().length === tabs, ...short(await list(page, {rows: 5}))};
                o.cells = await page.locator('main table tbody tr').evaluateAll((trs) => trs.map((tr) => { const [k, v] = [...tr.querySelectorAll('td')].map((c) => c.innerText); return `${k}: ${v.split('\n').length} line(s), ${v.slice(0, 160)}`; }));
                o.exceptionHas = await page.locator('main table tbody tr').last().innerText().then((t) => ['"message"', '"file"', '"line"', '"trace"'].filter((w) => t.includes(w)));
                o.controls = {buttons: await page.locator('main').getByRole('button').allInnerTexts(), links: await page.locator('main').getByRole('link').allInnerTexts(), fields: await page.locator('main input, main select, main textarea').count()};
                // the long lines of "Payload" and "Exception": where they end, and whether anything scrolls sideways to them
                o.width = await page.evaluate(() => { const pre = [...document.querySelectorAll('main table pre')].sort((a, b) => b.scrollWidth - a.scrollWidth)[0], chain = []; if (!pre) return 'no pre'; for (let e = pre; e; e = e.parentElement) { const c = getComputedStyle(e); if (e === pre || c.overflowX !== 'visible' || e === document.documentElement) chain.push(`${e.tagName}.${String(e.className).split(' ')[0]} ${c.overflowX} ${e.clientWidth}/${e.scrollWidth}`); } return {widestEndsAt: Math.round(pre.getBoundingClientRect().left + pre.scrollWidth), window: innerWidth, chain}; });
                await page.mouse.move(700, 500); await page.mouse.wheel(3000, 0); await sleep(500); o.scrolledSideways = await page.evaluate(() => { const at = [`window ${Math.round(scrollX)}`]; for (const e of document.querySelectorAll('*')) if (e.scrollLeft > 0) at.push(`${e.tagName}.${String(e.className).split(' ')[0]} ${Math.round(e.scrollLeft)}`); return at; });
                await shot(page, `${PART}-details-sideways`, {viewport: true}); await page.evaluate(() => scrollTo(0, 0));
                await page.goBack(); await idle(page); o.back = {url: rel(page.url()), rowThere: await row(page, a.id).count()}; await page.goForward(); await idle(page);
                await page.getByRole('navigation', {name: 'You are here:'}).getByRole('link', {name: 'Administration'}).click(); await idle(page); o.trail = rel(page.url());
                const at = async (label, u) => { const r = await page.goto(u); await idle(page); const x = await snap(page, label); return {status: r && r.status(), url: rel(page.url()), tab: x.s.title, text: flat(await page.locator('body').innerText(), 200), links: await page.getByRole('link').count(), headers: await page.locator('header').count()}; };
                sql(app, `delete from failed_jobs where id = ${a.id}`); o.gone = await at('details-gone', address);
                for (const [k, v] of [['none', ''], ['letters', '/abc'], ['zero', '/0'], ['unknown', '/999999']]) o[k] = await at(`details-${k}`, app.url(`/index.php/index/en/admin/failedJobDetails${v}`));
                wipe(); return o;
            });
        },

        async requeue() {
            const page = await open();
            const fill = async (count, noData = 0) => { wipe(); const a = await api.createJob({state: 'failed'}); if (count > 1) copyFailed(a.id, count - 1); const ids = failedIds(); if (noData) sql(app, `update failed_jobs set payload = '' where id in (${ids.slice(0, noData).join(',')})`); return ids; };
            const jobs = () => sql(app, "select count(*) || ' waiting, attempts ' || coalesce(string_agg(distinct attempts::text, ','), '-') from jobs");
            await step('twoPages', async () => { await fill(53); const o = {before: await see(page, 'failed', 'two-pages', {rows: 0})}; await pageNo(page, 2); o.fromPage2 = await requeueAll(page, 'requeued-from-page-2'); o.jobs = jobs(); await page.reload(); await idle(page); o.reload = short(await list(page)); o.jobsPage = await see(page, 'jobs', 'jobs-after-requeue', {rows: 1}); return o; });
            await step('mixed', async () => { const ids = await fill(3, 2); await go(page, 'failed'); const o = {noData: ids.slice(0, 2), press: await requeueAll(page, 'mixed')}; o.jobs = jobs(); await page.reload(); await idle(page); o.reload = short(await list(page)); return o; });
            /** After a refusal: OK, then what turns and what stops it. */
            const after = async (label) => { const o = {ok: await ok(page), ...short(await list(page, {rows: 0}))}; o.snap = (await snap(page, label)).snap; o.pressable = await page.getByRole('button', {name: 'Requeue All Failed Jobs'}).isEnabled(); await sleep(10_000); o.tenSecondsOn = (await list(page)).circles; return o; };
            await step('noneWithData', async () => { await fill(2, 2); await go(page, 'failed'); const o = {press: await requeueAll(page, 'none-with-data')}; o.after = await after('none-with-data-after-ok'); o.jobs = jobs(); await page.reload(); await idle(page); o.reload = short(await list(page, {rows: 0})); return o; });
            for (const [name, count] of [['emptiedElsewhere', 2], ['emptiedElsewhereTwoPages', 51]]) await step(name, async () => {
                await fill(count); const B = await page.context().newPage(); await go(page, 'failed'); await go(B, 'failed'); const o = {firstTab: (await requeueAll(B, `${name}-first-tab`)).answer}; await B.close();
                o.press = await requeueAll(page, name); o.after = await after(`${name}-after-ok`);
                if (count > 50) { await pageNo(page, 2).catch((e) => { o.pageLink = flat(e.message, 200); }); o.afterPageLink = short(await list(page, {rows: 1})); }
                await page.reload(); await idle(page); o.reload = short(await list(page)); return o;
            });
            await step('control', async () => { await fill(2); await go(page, 'failed'); const o = await requeueAll(page, 'two'); return {answer: o.answer, circles: o.now.circles, line: o.now.line}; });
            wipe();
        },

        async runner() {
            const page = await open(); const LIMITS = {job_runner_max_jobs: 30, job_runner_max_execution_time: 30, job_runner_max_memory: 80, job_runner_cross_request_lock: 'On'};
            const on = (o = {}) => { for (const [k, v] of Object.entries({...LIMITS, ...o})) set(k, v); set('job_runner', 'On'); }, off = () => set('job_runner', 'Off');
            const slow = (s) => { sql(app, `create or replace function u61vk3_slow() returns trigger language plpgsql as $f$ begin perform pg_sleep(${s}); return old; end $f$`); sql(app, 'create trigger u61vk3_slow before delete on jobs for each row execute function u61vk3_slow()'); };
            const settle = async (ms = 40_000) => { const t = Date.now(); let last = waiting(), since = Date.now(); while (Date.now() - t < ms && Date.now() - since < 4000) { await sleep(300); const w = waiting(); if (w !== last) { last = w; since = Date.now(); } } return last; };
            await step('asInstalled', async () => {
                const o = {template: (fs.readFileSync(path.join(path.resolve(REPO, fleet.root), 'config.TEMPLATE.inc.php'), 'utf8').match(/^(job_runner\w*)\s*=.*$/gm) || [])};
                const info = async (label) => { await page.goto(app.url('/index.php/index/en/admin/systemInfo')); await idle(page); const rows = (await page.locator('tr').allInnerTexts()).map((x) => flat(x, 90)).filter((x) => /^job_runner/.test(x)); return {snap: (await snap(page, label)).snap, rows}; };
                o.off = await info('system-info-off'); on(); o.on = await info('system-info-on'); off(); return o;
            });
            await step('offThenWorker', async () => {
                await queue(3); const o = {visits: []}; for (let i = 0; i < 3; i++) o.visits.push(await visit()); await sleep(2000); o.list = await see(page, 'jobs', 'off-three-waiting');
                const r = cli(app, 'lib/pkp/tools/jobs.php', ['run']); o.worker = {code: r.code, out: flat(r.stdout, 300)}; o.after = await see(page, 'jobs', 'off-after-the-worker'); wipe(); return o;
            });
            await step('on', async () => {
                await queue(3); await api.createJob({state: 'queued'}); const o = {before: `${waiting()} + ${waiting(TESTQ)} test`}; on(); o.visit = await visit(); await settle(); o.after = `${waiting()} + ${waiting(TESTQ)} test`; off(); o.list = await see(page, 'jobs', 'on-after-one-page'); wipe();
                await queue(3); on(); await go(page, 'jobs'); o.jobsPageItself = short(await list(page)); o.snap = (await snap(page, 'on-jobs-page-itself')).snap; await settle(); off(); o.left = waiting(); wipe(); return o;
            });
            // one that fails its only try; then "Try Again" and "Requeue All" with the runner on, and nothing else asked of the server
            await step('failsAgain', async () => {
                await queue(1, 'failure'); on(); const o = {visit: await visit()}; await settle(); off(); const [f] = failedIds(); o.failed = await see(page, 'failed', 'on-failed'); o.jobsLeft = waiting();
                const asked = []; page.on('request', (r) => asked.push(`${r.method()} ${rel(r.url())}`)); on(); asked.length = 0;
                o.tryAgain = await press(page, f, 'Try Again', 'on-try-again'); await sleep(4000); o.askedOfTheServer = asked.filter((a) => !/\.(js|css|png|svg|woff2?)/.test(a)); o.stored = {failed: failedIds(), jobs: waiting()}; off();
                await page.reload(); await idle(page); o.reload = short(await list(page)); on(); asked.length = 0;
                o.requeueAll = await requeueAll(page, 'on-requeue-all'); await sleep(4000); o.asked2 = asked.filter((a) => /api|admin/.test(a)); o.stored2 = {failed: failedIds(), jobs: waiting()}; off(); await page.reload(); await idle(page); o.reload2 = short(await list(page)); wipe(); return o;
            });
            await step('threeTries', async () => {
                const id = await queue(1, 'failure'); sql(app, `update jobs set payload = replace(replace(payload, '"maxTries":1', '"maxTries":3'), '"maxExceptions":1', '"maxExceptions":3') where id = ${id}`); const o = {payload: sql(app, 'select substr(payload, 1, 260) from jobs'), tries: []};
                for (let i = 0; i < 6 && !failedCount(); i++) { on(); await visit(); await sleep(2500); off(); const l = await see(page, 'jobs', `three-tries-${i + 1}`); o.tries.push(`${clock()} jobs: ${JSON.stringify(l.first)} ${l.line}; failed ${failedCount()}`); await sleep(5000); }
                o.failed = await see(page, 'failed', 'three-tries-failed'); wipe(); return o;
            });
            await step('maxJobs', async () => { const o = {}; for (const [k, c, l] of [['thirty', 35, 30], ['two', 5, 2]]) { await queue(c); on({job_runner_max_jobs: l}); await visit(); const first = await settle(); off(); const s = await see(page, 'jobs', `max-jobs-${k}`, {rows: 0}); on({job_runner_max_jobs: l}); await visit(); o[k] = {waited: c, limit: l, afterOnePage: first, line: s.line, afterTwoPages: await settle()}; off(); wipe(); } return o; });
            await step('maxTime', async () => { const o = {}; for (const l of [30, 3]) { await queue(6); slow(1); on({job_runner_max_execution_time: l}); const v = await visit(); const left = await settle(); off(); o[l] = {waited: 6, secondsEach: 1, visit: v, left}; wipe(); } return o; });
            // the wait of the person whose request runs the jobs: a page, and "Try Again" (PHP's own web server, as on every test install)
            await step('whoWaits', async () => {
                const o = {}; await queue(4); slow(1); on(); const b = await open(); off(); wipe(); await queue(4); slow(1); on(); const t0 = Date.now(), at = () => `${((Date.now() - t0) / 1000).toFixed(1)} s`;
                const g = b.goto(app.url(`/index.php/${cp}/en/about`), {waitUntil: 'commit'}).then(() => at()); await b.locator('h1').filter({hasText: 'About'}).first().waitFor({timeout: T}).catch(() => {}); o.page = {answered: await g, headingShown: at(), waitingThen: waiting()}; await b.waitForLoadState('load'); o.page.loaded = at(); o.page.left = waiting(); off(); wipe();
                const f = await api.createJob({state: 'failed'}); sql(app, `update failed_jobs set queue = 'queue' where id = ${f.id}`); await go(page, 'failed'); slow(4); on(); const t1 = Date.now(); await row(page, f.id).getByRole('button', {name: 'Try Again', exact: true}).click(); await sleep(1500);
                o.tryAgain = {afterOneAndAHalfSeconds: {rowThere: await row(page, f.id).count(), notices: await page.locator('.pkpNotification').count(), circles: (await list(page)).circles}}; o.tryAgain.notice = await page.locator('.pkpNotification').last().waitFor({timeout: T}).then(() => `${((Date.now() - t1) / 1000).toFixed(1)} s`).catch(() => null); o.tryAgain.failedNow = failedIds(); off(); return o;
            });
            await step('maxMemory', async () => { const o = {}; for (const l of ['80', '1', '128M', '1M']) { await queue(3); on({job_runner_max_memory: l}); await visit(); o[l] = {waited: 3, left: await settle()}; off(); wipe(); } return o; });
            await step('lock', async () => {
                const o = {}; for (const l of ['On', 'Off']) {
                    await queue(8); slow(2); on({job_runner_cross_request_lock: l}); const t = Date.now(); const a = visit(); await sleep(700); const b = visit(); let most = 0; const line = [];
                    while (Date.now() - t < 7000) { const held = num('select count(*) from jobs where reserved_at is not null'); most = Math.max(most, held); line.push(`${held}/${waiting()}`); await sleep(400); }
                    if (l === 'On') { off(); o.listWhileOneRuns = await see(page, 'jobs', 'one-being-run', {rows: 0}); o.storedThen = `${waiting()} stored, ${num('select count(*) from jobs where reserved_at is not null')} held`; }
                    o[l] = {mostAtOnce: most, heldOfWaiting: line.join(' '), visits: [await a.catch(String), await b.catch(String)]}; off(); await settle(20_000); wipe();
                } return o;
            });
            // the announcement's email of a journal: added and deleted with the runner off, then run to its last try
            await step('journalJobFails', async () => {
                const J = tag('u61vk3r'), o = {}; await api.createContext({tag: J, enableAnnouncements: true, users: [{username: `${J}mg`, roles: ['manager']}]}); wipe();
                const mp = await open(`${J}mg`, {contextPath: J}); const {AnnouncementsPage} = require(path.join(fleet.suiteDir, 'pages', 'AnnouncementsPages.js')); const l = new AnnouncementsPage(mp, J).list();
                await mp.goto(app.url(`/index.php/${J}/en/management/settings/announcements`)); await idle(mp);
                const p = await l.openAdd(); await p.titleInput().fill('Cancelled meeting'); await describe(p, 'Called off.'); await p.sendEmailBox().check(); await p.save(); await idle(mp); await (l.deleteAnnouncement ? l.deleteAnnouncement('Cancelled meeting') : l.openDelete('Cancelled meeting').then(() => l.answerDelete('Yes'))); await idle(mp); await mp.goto('about:blank');
                o.tries = []; const want = waiting();
                for (let i = 0; i < 8 && failedCount() < want; i++) { const s = await see(page, 'jobs', `journal-job-${i}`); o.tries.push(`${s.line}: ${s.first.map((r) => `${r[1]} ${r[2]} ${r[3]}`).join('; ')}`); on(); await visit(); await sleep(2500); off(); await sleep(4000); }
                o.failed = await see(page, 'failed', 'journal-job-failed'); const [f] = failedIds(); if (f) { await row(page, f).getByRole('link', {name: 'Details', exact: true}).click(); await page.waitForURL(/failedJobDetails/); await idle(page); const s = await snap(page, 'journal-job-details'); o.details = {snap: s.snap, main: flat(s.s.text.main, 300)}; }
                wipe(); return o;
            });
        },

        async zone() {
            const page = await open();
            await step('bogota', async () => {
                const o = {utc: clock()}; await api.createJob({state: 'queued'}); const f = await api.createJob({state: 'failed'}); const t = (l) => l.first;
                const j = await see(page, 'jobs', 'zone-jobs'), k = await see(page, 'failed', 'zone-failed'); o.jobs = t(j); o.failed = t(k); o.stored = sql(app, `select failed_at from failed_jobs where id = ${f.id}`);
                await page.goto(app.url(`/index.php/index/en/admin/failedJobDetails/${f.id}`)); await idle(page); await snap(page, 'zone-details'); o.details = (await page.locator('main table tbody tr').allInnerTexts()).map((x) => flat(x, 90)).slice(0, 5);
                await page.goto(app.url('/index.php/index/en/admin/systemInfo')); await idle(page); o.info = (await page.locator('tr').allInnerTexts()).map((x) => flat(x, 90)).filter((x) => /^time_zone/.test(x)); wipe(); return o;
            });
        },
    };
    try {
        if (!PARTS[PART]) throw new Error(`PART= one of ${Object.keys(PARTS).join(', ')}`);
        await PARTS[PART]();
        fact('serverErrors', fs.readFileSync(own.logFile, 'utf8').split('\n').filter((l) => /PHP (Fatal|Warning|Parse)|Uncaught|\[5\d\d\]/i.test(l)).map((l) => flat(l, 260)).slice(0, 12));
    } finally {
        fact('end', {failed: Object.keys(facts.failed)});
        for (const b of browsers) await b.close().catch(() => {});
        own.close();
    }
});
