// U49 chunk I1225, the press's daily check (rows 2 and 3 of .reports/U49/brief-I1225.md): what a book's "Activity Log" says when
// nobody pressed "Publish", and a book with an "Author's Original" published and its "Version of Record" due. OMP `main`, PKP's
// default dataset on a dataset fleet freshly reset; every write goes through the screens, the install's config file is edited
// (time zone, the schedule's midnight) and put back. Helpers: checks/issues/press-daily-check-stops-at-first-book/lib.js.
//
// Books: 4 (Author bbeaty), 7 (dkennepohl), 1 (aclark), 13 (mally): scheduled or published as they stand; 11 (jlockehart): two
// versions made on it, "Author's Original 1.0" published, "Version of Record 1.0" scheduled for the same day as the others.
// Parts (PART=…, comma separated, default all, this order; one after the other on one reset fleet, each its own call):
//   out      11 prepared, 4 scheduled; the day comes; the built-in runner set off by the press's "About" page, signed out
//   in       7 scheduled; the runner set off by the same page, signed in as VISITOR (default aclark, the Author of book 1)
//   cron     1 scheduled; php lib/pkp/tools/scheduler.php test --name='PKP\task\PublishSubmissions', twice
//   screen   13 published on screen by dbarnes (the control)
// After every run of the check: each book's head and "Activity Log" as dbarnes, the catalog page signed out, the Author's "Tasks"
// and "Publication Published" emails (counted since the script's first part).
// Reset first: .reports/issues/hk25a/reset.sh omp, or npm run fleet-prep -- --feature <feature> --dataset <n> --apps omp --reset
// Run (twice, a reset before each, PROBE_RUN=r1 then r2):
//   PART=out PROBE_RUN=r1 PROBE_FEATURE=issues-hk25a PROBE_AGENT=ccI1225 bin/app-lock.sh shared omp -- \
//     node bin/probe.js omp shared/playwright/checks/U49/I1225/daily.js
// Outputs .reports/<feature>/<agent>/: facts daily-facts-<run>-omp.json, each screen daily-<label>-<run>-omp.json. No assertions.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, serverLog, outFile, note, sql} = require('../../../probe');
const L = require('../../issues/press-daily-check-stops-at-first-book/lib.js');

const PARTS = (process.env.PART || 'out,in,cron,screen').split(',');
const VISITOR = process.env.VISITOR || 'aclark';
const EARLY = 'Etc/GMT+12', LATE = 'Pacific/Kiritimati';
const AUTHOR = {1: 'aclark', 4: 'bbeaty', 7: 'dkennepohl', 11: 'jlockehart', 13: 'mally'};

forEachApp(async (app) => {
    if (app.name !== 'omp') return;
    if (!app.dataset) throw new Error('daily.js runs on a dataset fleet');
    const ctx = app.contextPath;
    const fact = (k, v) => { record('daily-facts', {[k]: v}, {merge: true}); console.log(`[fact] ${k}: ${L.flat(JSON.stringify(v), 1800)}`); };
    const stateFile = outFile('daily-state.json');
    const S = fs.existsSync(stateFile) && !PARTS.includes('out') ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : {since: Date.now() - 1000};
    fs.writeFileSync(stateFile, JSON.stringify(S));
    const log = serverLog(app); const from = log.mark();
    const {page, close} = await launch(app);
    const as = (user) => signIn(page, user, {contextPath: ctx});
    const pubs = (id) => sql(app, `select publication_id, status, coalesce(version_stage,'-'), coalesce(version_major::text,'-'), coalesce(version_minor::text,'-'), coalesce(date_published::text,'-') from publications where submission_id=${id} order by 1`).split('\n');

    const activityLog = async (id, label) => {
        await L.openWorkflow(page, app, id);
        await page.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
        const d = page.getByRole('dialog').filter({hasText: 'Activity Log & Notes'}).last();
        await d.getByText('Event', {exact: true}).first().waitFor({timeout: L.T});
        await d.locator('tr.gridRow').first().waitFor({timeout: L.T}).catch(() => {});
        await idle(page); await L.sleep(1200);
        record(label, await screen(page)); await shot(page, label).catch(() => {});
        return {columns: (await d.locator('th').allInnerTexts()).map((x) => L.flat(x, 40)), rows: (await d.locator('tr.gridRow').allInnerTexts()).map((x) => L.flat(x.replace(/\t/g, ' | '), 260))};
    };
    const mails = async (user) => ((await app.mail._search({to: `${user}@mailinator.com`})).messages || []).filter((m) => new Date(m.Created).getTime() >= S.since).map((m) => `${m.Created.slice(11, 19)} ${m.Subject}`);
    const look = async (ids, label) => {
        const out = {};
        await as('dbarnes');
        for (const id of ids) out[id] = {head: await L.readHead(page, app, id, `daily-${label}-head-${id}`), activity: await activityLog(id, `daily-${label}-log-${id}`), pubs: pubs(id)};
        out.menu11 = ids.includes(11) ? await (async () => { await L.openWorkflow(page, app, 11); return (await page.locator('nav a:visible').allInnerTexts()).map((x) => L.flat(x, 60)); })() : undefined;
        await signOut(page);
        for (const id of ids) {
            const r = await page.goto(app.url(`/index.php/${ctx}/en/catalog/book/${id}`)); await idle(page).catch(() => {});
            record(`daily-${label}-reader-${id}`, await screen(page)); out[id].reader = {status: r.status(), title: await page.title()};
        }
        for (const id of ids) { await as(AUTHOR[id]); out[id].tasks = await L.readTasks(page, app, `daily-${label}-tasks-${id}`); out[id].mail = await mails(AUTHOR[id]); }
        for (const id of ids) out[id].stored = {log: sql(app, `select e.message, coalesce(u.username,'-') from event_log e left join users u on u.user_id=e.user_id where e.assoc_type=1048585 and e.assoc_id=${id} order by e.log_id desc limit 8`).split('\n'), decisions: sql(app, `select d.decision, u.username from edit_decisions d left join users u on u.user_id=d.editor_id where d.submission_id=${id} order by 1`).split('\n'), submission: sql(app, `select status, stage_id, current_publication_id from submissions where submission_id=${id}`)};
        await signOut(page);
        return out;
    };
    const schedule = async (id, date) => { await L.openPublicationPage(page, app, id, 'Catalog Entry'); const saved = await L.setBookDate(page, date); await L.openPublicationPage(page, app, id, 'Title & Abstract'); return {saved, publish: await L.publishOrSchedule(page), head: await L.readHead(page, app, id, `daily-scheduled-${id}`)}; };
    const newVersion = async (id, stage) => {
        await L.openPublicationPage(page, app, id, 'Title & Abstract');
        const l = page.getByRole('link', {name: 'Create New Version', exact: true}).first(); await l.waitFor({state: 'visible', timeout: L.T}); await L.sleep(700); await l.click();
        const d = page.getByRole('dialog').filter({has: page.locator('select[name="versionSource"]')}).last();
        await d.locator('select[name="versionStage"]').waitFor({state: 'visible', timeout: L.T}); await idle(page); await L.sleep(900);
        await d.locator('select[name="versionStage"]').selectOption(stage); await L.sleep(500);
        record(`daily-version-${id}-${stage}`, await screen(page));
        await d.getByRole('button', {name: 'Confirm', exact: true}).click(); await d.waitFor({state: 'detached', timeout: L.T}); await idle(page); await L.sleep(1800);
        return pubs(id);
    };
    /** The due minute comes; the press's "About" page is opened in it. */
    const pageRun = async (visitor) => {
        if (visitor) await as(visitor); else await signOut(page).catch(() => {});
        await page.goto('about:blank'); const midnight = L.midnightSoon(app);
        try { await L.sleep(midnight.at.getTime() + 3000 - Date.now()); const r = await page.goto(app.url(`/index.php/${ctx}/en/about`)); await L.sleep(15_000); return {visitor, midnight: midnight.at.toISOString(), status: r.status(), task: L.taskLogs(app).slice(-1)}; } finally { midnight.restore(); }
    };
    const run = async (k, fn) => { if (!PARTS.includes(k)) return; try { await fn(); } catch (e) { fact(`${k} FAILED`, L.flat(e.stack || e.message, 600)); record(`daily-${k}-failed`, await screen(page).catch(() => ({}))); } };

    try {
        await run('out', async () => {
            L.setTimeZone(app, EARLY); const date = L.dayIn(EARLY, 1); await as('dbarnes');
            fact('11 AO made', await newVersion(11, 'AO')); await L.openPublicationPage(page, app, 11, 'Title & Abstract'); fact('11 AO published', await L.publishOrSchedule(page));
            fact('11 VoR made', await newVersion(11, 'VoR')); fact('11 VoR scheduled', await schedule(11, date)); fact('4 scheduled', await schedule(4, date));
            fact('before', await look([11, 4], 'before')); L.setTimeZone(app, LATE);
            fact('out: page', await pageRun(null)); fact('out: after', await look([11, 4], 'out'));
        });
        await run('in', async () => {
            L.setTimeZone(app, EARLY); await as('dbarnes'); fact('7 scheduled', await schedule(7, L.dayIn(EARLY, 1))); L.setTimeZone(app, LATE);
            fact('in: page', await pageRun(VISITOR)); fact('in: after', await look([11, 7], 'in'));
        });
        await run('cron', async () => {
            L.setTimeZone(app, EARLY); await as('dbarnes'); fact('1 scheduled', await schedule(1, L.dayIn(EARLY, 1))); L.setTimeZone(app, LATE);
            for (const n of ['1', '2']) { fact(`cron ${n}: task`, L.scheduler(app, ['test', `--name=${L.TASK}`])); fact(`cron ${n}: after`, await look([11, 1], `cron${n}`)); }
        });
        await run('screen', async () => {
            await as('dbarnes'); await L.openPublicationPage(page, app, 13, 'Title & Abstract'); fact('13 published', await L.publishOrSchedule(page)); fact('screen: after', await look([13], 'screen'));
        });
        note(`[omp] dataset fleet: "Activity Log" is a legacy window titled "Activity Log & Notes"; its rows are tr.gridRow (date, user, event)`);
    } finally {
        L.setTimeZone(app, 'UTC');
        fact(`server log ${PARTS.join('+')}`, log.since(from).map((l) => L.flat(l, 500)).slice(0, 20));
        await close();
    }
});
