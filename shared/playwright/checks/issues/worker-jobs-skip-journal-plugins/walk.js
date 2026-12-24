// Issue report docs/issues/pkp-lib-9345-worker-jobs-skip-journal-plugins.md (pkp/pkp-lib#9345): a plugin
// a journal, press or server has switched on takes no part in the background jobs the command-line
// worker runs. Takes the report's Steps through the screens on a dataset fleet freshly reset to PKP's
// default test dataset, all three apps, with the stand-in plugin beside this script.
//   before  [queues] job_runner = Off
//   1  `admin` uploads the stand-in; 2  `dbarnes` ticks its box
//   3  "Enable announcements"; 4  an announcement with "Send an email about this…" ticked
//   5  `php lib/pkp/tools/jobs.php run`; 6  rvaca's email: does the subject carry the plugin's mark?
//   3.5: 7  a published item unpublished and published again; 8  the worker; 9  a visitor's search,
//        which the plugin answers from its own index
//   control: job_runner = On, the same announcement (3.5: the same republication), one page opened
// NEIGHBOUR=1, a mode of its own: a second context made on screen, the plugin not ticked there. Its
// announcements and the first context's are queued together and run by one worker: (a) second, first
// and (b) first, second by `jobs.php run`; (c) second, first, second by `jobs.php work
// --stop-when-empty`; (d) the same by the scheduled task ProcessQueueJobs; (e), (f) job_runner = On, a job
// of the one context when a page of the other is opened, then a page of its own; (g) the first context's
// job when the administrator opens the site's "Administration" page, then a page of its own. The mark
// belongs on the first context's emails alone. ROUNDS=g (any of the letters) takes only those rounds.
// The run puts a plugin folder into the checkout and removes it at the end: exclusive lock.
//   npm run fleet-prep -- --feature issues-lt24a --dataset 1 --reset
//   bin/app-lock.sh exclusive ojs,omp,ops -- env PROBE_FEATURE=issues-lt24a PROBE_AGENT=lt24a node bin/probe.js all shared/playwright/checks/issues/worker-jobs-skip-journal-plugins/walk.js
// On 3.5: PKP_E2E_LINE=stable-3_5_0 in front of both, feature issues-lt24a-3_5, PROBE_RUN=r35.
const {forEachApp, launch, signIn, screen, shot, record, idle, outFile, serverLog} = require('../../../probe');
const L = require('./lib');

const NEIGHBOUR = !!process.env.NEIGHBOUR;
const ROUNDS = process.env.ROUNDS || 'abcdefg';
const READER = 'rvaca@mailinator.com';
const ADMIN_MAIL = 'pkpadmin@mailinator.com';

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset)');
    const {WebsitePluginsPage} = require('../../../pages/PluginsPages');
    const ctx = app.contextPath;
    const old = !!app.line && app.line !== 'main';
    const pre = NEIGHBOUR ? 'nb' : 'walk';
    const facts = {app: app.name, line: app.line || 'main', neighbour: NEIGHBOUR, run: process.env.PROBE_RUN || null};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${L.flat(JSON.stringify(v), 1800)}`);
    };
    const step = async (k, fn) => {
        try {
            fact(k, await fn());
        } catch (e) {
            fact(k, {error: L.flat(e.message, 400)});
            await shot(page, `${pre}-error-${k.replace(/\W+/g, '-').slice(0, 40)}`).catch(() => {});
        }
    };
    // every fleet of the slot mails the same addresses, so a title names its app, line and run
    const tag = `lt24a ${app.name} ${old ? 'stable' : 'main'} ${Date.now().toString(36)}`;
    const TITLE = {worker: `Call for papers ${tag} worker`, request: `Call for papers ${tag} request`};
    const slog = serverLog(app);
    const from = slog.mark();
    const {page, close} = await launch(app);
    const visitor = await launch(app);
    const since = new Date(Date.now() - 1000);
    try {
        fact('0 job_runner', L.setRunner(app, 'Off'));
        // 1
        await signIn(page, 'admin', {contextPath: ctx});
        await step('1 upload', async () => {
            const site = new WebsitePluginsPage(page, ctx);
            await site.goto();
            const res = await site.list.upload(L.packStandIn(outFile('package')));
            return {status: res.status(), body: L.flat(await res.text().catch(() => null), 200)};
        });
        const second = {name: `Second ${{ojs: 'Journal', omp: 'Press', ops: 'Server'}[app.name]} lt24a`, initials: 'LT24A', path: 'lt24a', email: 'lt24a@mailinator.com'};
        if (NEIGHBOUR) {
            await step('second context', async () => ({status: await L.createContext(page, app, second), at: page.url().replace(/^https?:\/\/[^/]+/, '')}));
            await step('second context announcements on', () => L.enableAnnouncements(app, page, second.path));
        } else {
            await signIn(page, 'dbarnes', {contextPath: ctx});
        }
        // 2, 3
        await step('2 plugin on', () => L.enablePlugin(app, page, ctx));
        await shot(page, `${pre}-2-plugins`);
        await step('3 announcements on', () => L.enableAnnouncements(app, page, ctx));

        if (NEIGHBOUR) {
            const other = (n) => [second.path, `Second ${n} ${tag}`, ADMIN_MAIL];
            const own = (n) => [ctx, `Main ${n} ${tag}`, READER];
            const rounds = [
                ['a', [other('a1'), own('a2')], () => L.worker(app)],
                ['b', [own('b1'), other('b2')], () => L.worker(app)],
                ['c', [other('c1'), own('c2'), other('c3')], () => L.worker(app, ['work', '--stop-when-empty'])],
                ['d', [other('d1'), own('d2'), other('d3')], () => L.scheduled(app)],
            ].filter(([round]) => ROUNDS.includes(round));
            for (const [round, queue, run] of rounds) {
                const statuses = [];
                for (const [where, title] of queue) statuses.push(await L.addAnnouncement(app, page, where, title).catch((e) => L.flat(e.message, 200)));
                fact(`${round} announced`, statuses);
                await step(`${round} worker`, run);
                for (const [where, title, to] of queue) {
                    const key = title.split(' ').slice(0, 2).join(' ');
                    await step(`${round} email "${key}"`, async () => ({pluginOn: where === ctx, ...await L.mailSubject(app, {to, title, since})}));
                }
            }
            // (e), (f), (g): job_runner = On, the job of one context run by a page of the other or of the site
            const about = (at) => () => visitor.page.goto(app.url(`/index.php/${at}/about`));
            const admin = () => page.goto(app.url('/index.php/index/en/admin'));
            const visits = [
                ['e', own('e1'), 'the other', about(second.path)],
                ['f', other('f1'), 'the other', about(ctx)],
                ['g', own('g1'), 'the site', admin],
            ].filter(([round]) => ROUNDS.includes(round));
            for (const [round, [where, title, to], elsewhere, open] of visits) {
                await step(`${round} announced`, () => L.addAnnouncement(app, page, where, title));
                await page.goto('about:blank');
                L.setRunner(app, 'On');
                for (const [when, visit] of [[elsewhere, open], ['its own', about(where)]]) {
                    for (let i = 0; i < 2; i++) {
                        await visit().catch(() => {});
                        await L.sleep(1500);
                    }
                    await step(`${round} email after a page of ${when}`, async () => ({pluginOn: where === ctx, ...await L.mailSubject(app, {to, title, since, tries: 3})}));
                }
                L.setRunner(app, 'Off');
            }
            return;
        }
        // 4-6
        await step('4 announcement', () => L.addAnnouncement(app, page, ctx, TITLE.worker));
        await shot(page, `${pre}-4-announcements`);
        await step('5 before the worker', () => L.mailSubject(app, {to: READER, title: TITLE.worker, since, tries: 1}));
        await step('5 worker', () => L.worker(app));
        await step('6 email', () => L.mailSubject(app, {to: READER, title: TITLE.worker, since}));
        const item = L.ITEM[app.name];
        const v = visitor.page;
        if (old) {
            await step('7 published again', () => L.publishAgain(app, page, item));
            await shot(page, `${pre}-7-workflow`);
            await step('8 worker', () => L.worker(app));
            await step('9 search', () => L.search(app, v, L.WORD, item.id));
            record(`${pre}-9-search`, await screen(v));
            await shot(v, `${pre}-9-search`);
        }
        // control
        fact('control job_runner', L.setRunner(app, 'On'));
        await step('control announcement', () => L.addAnnouncement(app, page, ctx, TITLE.request));
        await step('control email', () => L.mailSubject(app, {to: READER, title: TITLE.request, since, tries: 30,
            between: () => page.goto(app.url(`/index.php/${ctx}/en/management/settings/announcements`)).catch(() => {})}));
        if (old) {
            await step('control published again', () => L.publishAgain(app, page, item));
            for (let i = 0; i < 4; i++) {
                await page.goto(app.url(`/index.php/${ctx}/en/management/settings/announcements`)).catch(() => {});
                await L.sleep(2500);
            }
            await step('control search', () => L.search(app, v, L.WORD, item.id));
            await shot(v, `${pre}-control-search`);
        }
    } finally {
        L.setRunner(app, 'On');
        fact(`${L.PLUGIN} removed`, L.removeStandIn(app));
        fact('server log', slog.since(from).map((l) => L.flat(l, 300)).slice(0, 12));
        record(`${pre}-facts`, facts);
        await idle(page).catch(() => {});
        await visitor.close();
        await close();
    }
});
