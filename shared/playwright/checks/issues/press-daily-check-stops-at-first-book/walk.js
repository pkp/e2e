// Issue walk U49 OMP2 (docs/issues/U49-OMP2-press-daily-check-stops-at-first-book.md): two books
// scheduled for the same day; the press's daily check publishes the first and fails, the second
// stays "Scheduled", and neither Author is told. PKP's default test dataset, OMP, on a dataset
// fleet freshly reset. The kit builds nothing; every write goes through the screens. The install's
// config file is edited as the report's Steps say, and put back at the end.
//
// MODE=walk (default)
//   1  `time_zone = "Etc/GMT+12"` in config.inc.php
//   2  dbarnes: book 7 (Copyediting) › "Send To Production" … "Record Decision"
//   3  book 4 › "Catalog Entry" › "Date Published": the day after today in that zone, "Save";
//      "Publish", confirmed; the head
//   4  the same for book 7
//   5  `time_zone = "Pacific/Kiritimati"` (26 hours ahead: the date has come)
//   6  php lib/pkp/tools/scheduler.php test --name='PKP\task\PublishSubmissions'
//   7  both heads; signed out, both catalog pages and the press's search; both Authors' mail and "Tasks"
//   8  6 and 7 again
//   9  control: book 13 published on screen; its Author's mail and "Tasks"
// MODE=run    the same to step 5, then what cron calls, `scheduler.php run`, in the schedule's midnight
//             minute (lib.js midnightSoon moves it; `main` only), with the built-in task runner off
// MODE=page   the same to step 5, then the built-in task runner (On in the dataset): the press's
//             "About" page opened in that minute, by VISITOR (a username) or signed out
// MODE=root   as `page`, with the site's bare address opened instead
// MODE=round  the same to step 6, then the way round on the book left "Scheduled": "Unschedule", then
//             "Publish"; its head, its Author's mail and "Tasks"; the site contact's mail (a task report)
// MODE=nb     neighbour of the fix. OMP: book 13 scheduled 30 days ahead must stay "Scheduled" after
//             the check. OMP 16 and OJS 10: "Request Revisions" gives the Author the revisions task
//             under "Tasks", and "Accept Submission" takes it away.
// Reset first: npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run:  PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js omp shared/playwright/checks/issues/press-daily-check-stops-at-first-book/walk.js
//       (MODE=nb: ojs,omp). On 3.5: PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front.
const {forEachApp, launch, signIn, signOut, screen, record, idle, serverLog} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE || 'walk';
const VISITOR = process.env.VISITOR || null;
const EARLY = 'Etc/GMT+12';
const LATE = 'Pacific/Kiritimati';
const BOOKS = {
    4: {author: 'bbeaty', word: 'Canadians'},
    7: {author: 'dkennepohl', word: 'Accessible'},
};
const CONTROL = {id: 13, author: 'mally'};
const SUBJECT = 'Publication Published';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset n --reset)');
    if (app.name !== 'omp' && !(MODE === 'nb' && app.name === 'ojs')) return;
    const facts = {app: app.name, line: app.line || 'main', mode: MODE, visitor: VISITOR, at: new Date().toISOString()};
    const fact = (k, v) => { facts[k] = v; record(`facts-${MODE}`, facts); console.log(`[fact] ${k}: ${L.flat(JSON.stringify(v), 2600)}`); };
    const step = async (k, fn) => { try { fact(k, await fn()); } catch (e) { fact(k, {threw: L.flat(e.message, 500)}); } };
    const ctx = app.contextPath;
    const log = serverLog(app);
    const from = log.mark();
    const since = new Date(Date.now() - 1000);
    const {page, close} = await launch(app);
    const as = (user) => signIn(page, user, {contextPath: ctx});

    const schedule = async (id, date) => {
        await L.openPublicationPage(page, app, id, 'Catalog Entry');
        const saved = await L.setBookDate(page, date);
        await L.openPublicationPage(page, app, id, 'Title & Abstract');
        const publish = await L.publishOrSchedule(page);
        return {saved, publish, head: await L.readHead(page, app, id, `${MODE}-scheduled-${id}`)};
    };
    const mail = async (user) => {
        const r = await app.mail._search({to: `${user}@mailinator.com`, since});
        return (r.messages || []).filter((m) => new Date(m.Created) >= since).map((m) => m.Subject);
    };
    /** What everyone sees after a run of the check: heads, reader pages, search, mail, "Tasks". */
    const look = async (label) => {
        const out = {};
        await as('dbarnes');
        for (const id of Object.keys(BOOKS)) out[id] = {head: await L.readHead(page, app, id, `${label}-head-${id}`)};
        await signOut(page);
        for (const [id, b] of Object.entries(BOOKS)) {
            const res = await page.goto(app.url(`/index.php/${ctx}/en/catalog/book/${id}`));
            await idle(page).catch(() => {});
            record(`${label}-reader-${id}`, await screen(page));
            out[id].catalogPage = {status: res.status(), title: await page.title()};
            await page.goto(app.url(`/index.php/${ctx}/en/search?query=${b.word}`));
            await idle(page).catch(() => {});
            const s = await screen(page);
            record(`${label}-search-${id}`, s);
            out[id].search = L.flat(s.text.main, 260);
        }
        for (const [id, b] of Object.entries(BOOKS)) {
            await as(b.author);
            out[id].tasks = await L.readTasks(page, app, `${label}-tasks-${id}`);
            out[id].mail = await mail(b.author);
            out[id].stored = L.stored(app, id);
        }
        return out;
    };

    try {
        if (MODE === 'nb') {
            const review = app.name === 'ojs' ? {id: 10, author: 'jnovak'} : {id: 16, author: 'mpower'};
            if (app.name === 'omp') {
                await as('dbarnes');
                await step('schedule 13, 30 days ahead', () => schedule(CONTROL.id, L.dayIn('UTC', 30)));
                await step('the check', async () => L.scheduler(app, ['test', `--name=${L.TASK}`]));
                await step('13 after the check', () => L.readHead(page, app, CONTROL.id, 'nb-head-13'));
            }
            await as('dbarnes');
            await L.openWorkflow(page, app, review.id);
            await step('request revisions', () => L.recordDecision(page, 'Request Revisions'));
            await as(review.author);
            await step('author tasks after the request', () => L.readTasks(page, app, 'nb-tasks-requested'));
            await as('dbarnes');
            await L.openWorkflow(page, app, review.id);
            await step('accept', () => L.recordDecision(page, 'Accept Submission'));
            await as(review.author);
            await step('author tasks after the acceptance', () => L.readTasks(page, app, 'nb-tasks-accepted'));
            return;
        }

        // 1
        L.setTimeZone(app, EARLY);
        if (MODE === 'run') L.setTaskRunner(app, 'Off');
        const date = L.dayIn(EARLY, 1);
        fact('dates', {typed: date, todayEarly: L.dayIn(EARLY), todayLate: L.dayIn(LATE)});
        // 2-4
        await as('dbarnes');
        await step('2 send 7 to production', () => L.sendToProduction(page, app, 7));
        await step('3 schedule 4', () => schedule(4, date));
        await step('4 schedule 7', () => schedule(7, date));
        await signOut(page);
        await page.goto('about:blank');
        // 5
        L.setTimeZone(app, LATE);
        // 6
        if (MODE === 'walk' || MODE === 'round') {
            await step('6 the check', async () => L.scheduler(app, ['test', `--name=${L.TASK}`]));
        } else {
            if (VISITOR) await as(VISITOR);
            await page.goto('about:blank');
            const midnight = L.midnightSoon(app);
            try {
                fact('midnight', {at: midnight.at.toISOString(), zone: midnight.zone});
                await L.sleep(midnight.at.getTime() + 3000 - Date.now());
                if (MODE === 'run') {
                    await step('6 scheduler.php run', async () => L.scheduler(app, ['run']));
                } else {
                    const res = await page.goto(app.url(MODE === 'root' ? '/' : `/index.php/${ctx}/en/about`));
                    fact('6 page opened', {status: res.status(), url: page.url().replace(/^https?:\/\/[^/]+/, ''), via: res.request().redirectedFrom() ? L.flat(res.request().redirectedFrom().url(), 200) : null});
                    await L.sleep(15_000);
                }
            } finally {
                midnight.restore();
            }
        }
        fact('6 task logs', L.taskLogs(app));
        fact('6 server log', log.since(from).map((l) => L.flat(l, 500)).slice(0, 12));
        if (MODE === 'round') {
            await as('dbarnes');
            const heads = {};
            for (const id of Object.keys(BOOKS)) heads[id] = await L.readHead(page, app, id, `round-head-${id}`);
            fact('heads after the check', heads);
            const left = Object.keys(BOOKS).find((id) => /Scheduled/.test(heads[id].status));
            if (!left) return;
            await step(`way round on ${left}`, async () => {
                await L.openPublicationPage(page, app, left, 'Title & Abstract');
                const unschedule = await L.unschedule(page);
                await L.openPublicationPage(page, app, left, 'Title & Abstract');
                const publish = await L.publishOrSchedule(page);
                return {unschedule, publish: publish.publish, head: await L.readHead(page, app, left, 'round-published')};
            });
            await as(BOOKS[left].author);
            await step('its Author', async () => ({tasks: await L.readTasks(page, app, 'round-tasks'), mail: await mail(BOOKS[left].author)}));
            await step('site contact mail', () => mail('pkpadmin'));
            return;
        }
        // 7
        await step('7 after the first check', () => look(`${MODE}-7`));
        if (MODE !== 'walk') return;
        // 8
        await signOut(page);
        await step('8 the check again', async () => L.scheduler(app, ['test', `--name=${L.TASK}`]));
        await step('8 after the second check', () => look(`${MODE}-8`));
        // 9
        await as('dbarnes');
        await step('9 publish 13 on screen', async () => {
            await L.openPublicationPage(page, app, CONTROL.id, 'Title & Abstract');
            const publish = await L.publishOrSchedule(page);
            return {publish, head: await L.readHead(page, app, CONTROL.id, `${MODE}-9-head`)};
        });
        await as(CONTROL.author);
        await step('9 the Author of 13', async () => ({tasks: await L.readTasks(page, app, `${MODE}-9-tasks`), mail: await mail(CONTROL.author), stored: L.stored(app, CONTROL.id)}));
    } finally {
        L.setTimeZone(app, 'UTC');
        if (MODE === 'run') L.setTaskRunner(app, 'On');
        fact('server log', log.since(from).map((l) => L.flat(l, 500)).slice(0, 20));
        await close();
    }
});
