// Issue report docs/issues/U49-A21-upgrade-stops-over-unsubmitted-submission.md: `main`'s upgrade stops with a
// database error when the install holds a submission begun on 3.3 and never submitted. The Steps, on PKP's default test
// dataset (dataset fleets, harness.md "Dataset fleets"), one fleet for the old version's install and one for the newer code:
//   MODE=begin    on the old line (PKP_E2E_LINE): the author begins a submission and leaves it (3.3; on 3.4 and 3.5 the control)
//   MODE=quick    on 3.5 or 3.4, OJS, inside quick.sh: "QuickSubmit Plugin" opened and left
//   MODE=csv      on 3.3, OMP: one book imported with the press's command-line CSV tool
//   MODE=delete   on 3.3 or 3.5, over an incomplete submission: its author (3.3) or a manager (3.5) deletes it (the way round)
//   MODE=tool     the same by the version's own tools instead of the screens: TOOL=deleteSubmissions (OJS, OPS) or
//                 TOOL=deleteIncompleteSubmissions (OJS 3.3)
//   MODE=rounds   on 3.3, OMP, after csv: the book gets a review round and a second version
//   MODE=upgrade  on the newer line, FROM=<old line> (FROM_DS, default this fleet's number): that install under this line's
//                 code, `php tools/upgrade.php upgrade`; then the home page and the author's submissions, and after
//                 a failure a second run (SECOND=0 leaves it out), after a success what a manager is shown. KEEPLOGS=1 leaves
//                 the old install's usage event logs in place, which the 3.4 pre-flight check refuses
//   MODE=web      the same by the upgrade page instead of the command line
//   MODE=back     on the old line, FROM=main: the old code put back on the database a failed upgrade left
// Reset each fleet before its first mode (fleet-prep --dataset <n> --reset); `upgrade`, `web` and `back` replace their
// fleet's database by the copy.  PROBE_FEATURE=<fleet feature> PROBE_AGENT=<id> PROBE_RUN=<tag> MODE=… [FROM=…]
//   node bin/probe.js <app> shared/playwright/checks/issues/upgrade-stops-over-unsubmitted-submission/walk.js
// On `main` run it under `bin/app-lock.sh shared <app> -- …`. The facts are in <MODE>[-<run>]-<app>.json.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, outFile, serverLog} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.env.MODE;
const FROM = process.env.FROM;

forEachApp(async (app) => {
    const line = app.line || 'main';
    const me = L.fleetOf(app.name, app.dataset, line);
    const w = L.WORDS[app.name];
    const out = {app: app.name, line, mode: MODE, from: FROM || null};
    const {page, close} = await launch(app);
    page.setDefaultTimeout(L.T);
    const log = serverLog(app);

    const open = async (name, address) => {
        const mark = log.mark();
        const r = await page.goto(app.url(address), {timeout: 120_000});
        await idle(page).catch(() => {});
        const seen = {asked: address, at: page.url().replace(app.baseURL, ''), status: r.status(), title: await page.title(), text: L.flat(await page.locator('body').innerText().catch(() => ''), 400), log: log.since(mark).map((l) => L.flat(l, 500)).slice(0, 6)};
        record(`${MODE}-${name}`, await screen(page).catch((e) => ({error: e.message})));
        await shot(page, `${MODE}-${name}`).catch(() => {});
        return seen;
    };
    const home = () => open('home', `/index.php/${app.contextPath}`);
    /** The author's own list on this version. */
    const authorsList = async (name) => {
        try {
            await signIn(page, w.author, {contextPath: app.contextPath});
        } catch (e) {
            return {signIn: L.flat(e.message, 300), at: page.url()};
        }
        return open(name, `/index.php/${app.contextPath}${/3_[34]/.test(line) ? '/submissions' : '/en/dashboard/mySubmissions'}`);
    };
    const takeOver = () => {
        const src = L.fleetOf(app.name, process.env.FROM_DS || app.dataset, FROM);
        L.copyInstall(src, me, {keepLogs: process.env.KEEPLOGS === '1'});
        out.before = L.state(me);
    };

    try {
        if (MODE === 'begin') {
            await signIn(page, w.author, {contextPath: app.contextPath});
            out.leftOn = await (line === 'stable-3_3_0' ? L.begin33(page, app) : L.begin34(page, app, 'Unfinished h24b'));
            record('begin-left', await screen(page));
            await shot(page, 'begin-left');
            await signOut(page);
            out.list = await authorsList('authors-list');
        } else if (MODE === 'quick') {
            await signIn(page, 'dbarnes', {contextPath: app.contextPath});
            out.opened = await L.openQuickSubmitAndLeave(page, app);
            await shot(page, 'quick-left');
        } else if (MODE === 'csv') {
            await signIn(page, 'rvaca', {contextPath: app.contextPath});
            await L.addCategory33(page, app, 'h24b books', 'h24bbooks');
            out.tool = L.importCsv33(me, path.join(path.dirname(outFile('x')), 'csv'), {title: 'Imported book h24b', category: 'h24b books'});
        } else if (MODE === 'delete') {
            // 3.3 offers it to the author alone; 3.5 also to a manager
            const as = line === 'stable-3_3_0' ? w.author : 'rvaca';
            await signIn(page, as, {contextPath: app.contextPath});
            out.before = L.state(me);
            out.asked = await (line === 'stable-3_3_0' ? L.delete33(page, app) : L.delete35(page, app, Number(out.before.noSubmissionDate[0].split(' ')[0])));
        } else if (MODE === 'tool') {
            out.before = L.state(me);
            const ids = out.before.noSubmissionDate.map((r) => r.split(' ')[0]);
            const file = `tools/${process.env.TOOL}.php`;
            out.tools = process.env.TOOL === 'deleteSubmissions' ? [L.tool(me, [file, ...ids])] : [L.tool(me, [file, '0', '--dryrun']), L.tool(me, [file, '0'])];
        } else if (MODE === 'rounds') {
            await signIn(page, 'rvaca', {contextPath: app.contextPath});
            const book = L.state(me).noSubmissionDate.find((r) => /progress=0/.test(r)).split(' ')[0];
            out.said = await L.roundAndVersion33(page, app, book, 'Daniel Barnes');
            await shot(page, 'rounds');
        } else if (MODE === 'upgrade') {
            takeOver();
            out.first = L.upgrade(me, outFile('upgrade-first.log'));
            out.after = L.state(me);
            out.home = await home();
            out.authorsList = await authorsList('authors-list');
            if (out.first.exit === 0) {
                await signOut(page);
                await signIn(page, 'rvaca', {contextPath: app.contextPath});
                out.manager = await open('manager-active', `/index.php/${app.contextPath}/en/dashboard/editorial?currentViewId=active`);
                out.managerNeedsEditor = await open('manager-needs-editor', `/index.php/${app.contextPath}/en/dashboard/editorial?currentViewId=needs-editor`);
            }
            if (out.first.exit !== 0 && process.env.SECOND !== '0') out.second = L.upgrade(me, outFile('upgrade-second.log'));
        } else if (MODE === 'web') {
            takeOver();
            L.setConfig(me, {general: {installed: 'Off'}});
            await page.goto(app.url('/index.php/index/en/install/upgrade'));
            await idle(page);
            record('web-page', await screen(page));
            const button = page.locator('form:not([role="search"]) button[type="submit"]').first();
            out.button = L.flat(await button.innerText(), 80);
            page.setDefaultNavigationTimeout(600_000);
            const [answer] = await Promise.all([
                page.waitForResponse((r) => /installUpgrade/.test(r.url()) && r.request().method() === 'POST', {timeout: 600_000}),
                button.click({noWaitAfter: true}),
            ]);
            await page.waitForLoadState('load', {timeout: 600_000});
            await idle(page).catch(() => {});
            out.answer = {status: answer.status(), text: L.flat(await page.locator('body').innerText(), 1500)};
            record('web-answer', await screen(page));
            await shot(page, 'web-answer');
            L.setConfig(me, {general: {installed: 'On'}});
        } else if (MODE === 'back') {
            takeOver();
            out.home = await home();
            out.authorsList = await authorsList('authors-list');
        } else {
            throw new Error('MODE is begin, quick, csv, delete, tool, rounds, upgrade, web or back');
        }
        if (['begin', 'quick', 'csv', 'delete', 'tool', 'rounds', 'web'].includes(MODE)) out.state = L.state(me);
    } catch (e) {
        out.error = L.flat(e.stack, 900);
        await shot(page, `${MODE}-error`).catch(() => {});
    } finally {
        record(MODE, out);
        const brief = {...out, after: out.after && {...out.after, dates: out.after.dates && out.after.dates.length}, state: out.state && {...out.state, dates: undefined}};
        console.log(JSON.stringify(brief, null, 1));
        await close();
        if (out.error) process.exitCode = 1;
    }
});
