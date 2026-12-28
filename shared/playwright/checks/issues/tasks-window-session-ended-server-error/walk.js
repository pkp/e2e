// pkp/pkp-lib#14129: the bell ("Tasks") of an editorial page left open after the session has ended
// is answered with a server error instead of a request to log in. The issue report's Steps
// (docs/issues/pkp-lib-14129-tasks-window-session-ended-server-error.md), through the screens on
// PKP's default test dataset.
//
//   WALK=steps (default)  dbarnes opens the dashboard, logs out in a second tab, presses the bell in
//                         the first tab; reloads; logs in again and presses the bell
//   WALK=expire           the session ended by the Site Administrator's "Expire User Sessions", with
//                         "Keep me logged in" unticked at dbarnes's login
//   WALK=idle             the idle limit reached (every session's last activity moved back 8 days,
//                         what the wait does to the row), with "Keep me logged in" unticked, then ticked
//   WALK=open             the "Tasks" window already open when the session ends (a logout in a second
//                         tab): "Mark Read", a task's text and, where the list has two pages of ten
//                         (OMP), page "2", pressed in it afterwards
//   WALK=nb               the fix's neighbour check: signed-in users of three roles (dbarnes, the
//                         dataset's author, a newly registered Reader) open their Tasks list; dbarnes
//                         marks a task new and read, opens one, deletes one
// Run: PROBE_FEATURE=<feature> PROBE_AGENT=<id> [PROBE_RUN=…] [WALK=…] node bin/probe.js <app|all> \
//        shared/playwright/checks/issues/tasks-window-session-ended-server-error/walk.js
//      (stable-3_5_0: PKP_E2E_LINE=stable-3_5_0 in front), each run from a freshly reset dataset fleet.
const {forEachApp, launch, record, serverLog, sql, tag, idle} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.WALK || 'steps';
const AUTHOR = {ojs: 'amwandenga', omp: 'aclark', ops: 'ccorino'};

forEachApp(async (app) => {
    const C = app.contextPath, NAME = `tasks-${MODE}`;
    const out = {app: app.name, line: app.line || 'main', mode: MODE};
    const log = serverLog(app);
    const step = async (name, fn) => {
        try {
            out[name] = await fn();
        } catch (e) {
            out[name] = {error: L.flat(String(e), 400)};
        }
        record(NAME, out);
        console.log(app.name, name, String(JSON.stringify(out[name])).slice(0, 900));
        return out[name];
    };
    /** The bell pressed, with what the server logged meanwhile. */
    const bell = (page, name) => async () => {
        const from = log.mark();
        const r = await L.pressBell(page, `${NAME}-${name}`);
        return {...r, log: log.since(from).map((l) => L.flat(l, 400))};
    };

    if (MODE === 'steps') {
        const B = await launch(app);
        const first = B.page;
        await step('1-sign-in', () => L.signInBox(first, 'dbarnes', {contextPath: C, remember: true}));
        await step('1-dashboard', () => L.openDashboard(first, C));
        const second = await B.context.newPage();
        await step('2-logout-second-tab', async () => {
            await L.openDashboard(second, C);
            return L.logoutFromMenu(second);
        });
        await step('3-bell', bell(first, 'bell'));
        await step('4-reload', async () => {
            await first.reload();
            return L.where(first);
        });
        await step('5-sign-in', () => L.signInBox(first, 'dbarnes', {contextPath: C, remember: true}));
        await step('5-dashboard', () => L.openDashboard(first, C));
        await step('5-bell', bell(first, 'bell-again'));
        await B.close();
        return;
    }

    if (MODE === 'expire' || MODE === 'idle') {
        for (const remember of MODE === 'idle' ? [false, true] : [false]) {
            const k = remember ? 'ticked' : 'unticked';
            const B = await launch(app), A = await launch(app);
            await step(`${k}-sign-in`, () => L.signInBox(B.page, 'dbarnes', {contextPath: C, remember}));
            await step(`${k}-dashboard`, () => L.openDashboard(B.page, C));
            await step(`${k}-end`, () => (MODE === 'expire' ? L.expireSessions(A.page)
                : {aged: sql(app, 'UPDATE sessions SET last_activity = last_activity - 8 * 86400 RETURNING id').split('\n').filter(Boolean).length}));
            await step(`${k}-bell`, bell(B.page, `${k}-bell`));
            await step(`${k}-reload`, async () => {
                await B.page.reload();
                return L.where(B.page);
            });
            await A.close();
            await B.close();
        }
        return;
    }

    if (MODE === 'open') {
        const {TasksPanel} = require('../../../pages/NotificationsPages.js');
        const B = await launch(app);
        const first = B.page, panel = new TasksPanel(first);
        await step('sign-in', () => L.signInBox(first, 'dbarnes', {contextPath: C, remember: true}));
        await step('dashboard', () => L.openDashboard(first, C));
        await step('window', async () => {
            await panel.open();
            const pages = (await panel.rows().count()) > 10;
            if (pages) {
                await panel.dialog().locator('select.itemsPerPage').selectOption('10');
                await idle(first);
            }
            return {rows: await panel.rows().count(), pages};
        });
        const second = await B.context.newPage();
        await step('logout-second-tab', async () => {
            await L.openDashboard(second, C);
            return L.logoutFromMenu(second);
        });
        const press = (name, fn) => step(name, async () => {
            const from = log.mark();
            const r = await L.watchPress(first, `${NAME}-${name.replace(/ /g, '-')}`, fn);
            return {...r, log: log.since(from).map((l) => L.flat(l, 300))};
        });
        await press('Mark Read', async () => {
            await panel.box(panel.rows().first()).check();
            await panel.dialog().getByRole('link', {name: 'Mark Read', exact: true}).click();
        });
        await press('open a task', () => panel.link(panel.rows().first()).click());
        if (out.window.pages) await press('page 2', () => panel.dialog().locator('.gridPages').getByRole('link', {name: '2', exact: true}).click());
        await B.close();
        return;
    }

    if (MODE === 'nb') {
        const {TasksPanel} = require('../../../pages/NotificationsPages.js');
        const B = await launch(app);
        const page = B.page;
        const panel = new TasksPanel(page);
        const profile = async () => {
            await page.goto(`/index.php/${C}/en/user/profile`);
            await panel.bell().waitFor({timeout: 30000});
            await idle(page);
            return {url: L.strip(page.url())};
        };
        await step('manager-sign-in', () => L.signInBox(page, 'dbarnes', {contextPath: C, remember: true}));
        await step('manager-dashboard', () => L.openDashboard(page, C));
        await step('manager-bell', bell(page, 'manager-bell'));
        for (const label of ['Mark Read', 'Mark New', 'Delete']) {
            await step(`manager-${label}`, async () => {
                const rows = await panel.rows().count();
                if (!rows) return {rows, skipped: 'no task to act on'};
                await panel.box(panel.rows().first()).check();
                const [res] = await Promise.all([
                    page.waitForResponse((r) => /mark-read|mark-new|delete-notifications/.test(r.url()), {timeout: 15000}),
                    panel.dialog().getByRole('link', {name: label, exact: true}).click(),
                ]);
                await idle(page);
                return {before: rows, status: res.status(), answer: L.flat(await res.text(), 160),
                    after: await panel.rows().count(), unread: await panel.dialog().locator('div.task.unread').count()};
            });
        }
        await step('manager-open-task', async () => {
            if (!(await panel.rows().count())) return {skipped: 'no task to open'};
            const [res] = await Promise.all([
                page.waitForResponse((r) => /mark-read/.test(r.url()), {timeout: 15000}),
                panel.link(panel.rows().first()).click(),
            ]);
            await L.sleep(4000);
            return {status: res.status(), url: L.strip(page.url())};
        });
        await step('author-sign-in', () => L.signInBox(page, AUTHOR[app.name], {contextPath: C, remember: true}));
        await step('author-profile', profile);
        await step('author-bell', bell(page, 'author-bell'));
        const username = tag('lr1228e').replace(/[^a-z0-9]/gi, '').toLowerCase();
        await step('reader-register', async () => {
            await page.goto(app.url(`/index.php/${C}/login/signOut`));
            return L.registerReader(page, app, {givenName: 'Robin', familyName: 'Reader', username});
        });
        await step('reader-profile', profile);
        await step('reader-bell', bell(page, 'reader-bell'));
        await B.close();
    }
});
