// "Title & Abstract" on a preprint server whose section stores no abstract word limit (issue report
// docs/issues/2026-08-26-pkp-lib-13227-stable-3_5_0.md): pkp/ops 12c625bd7e mended it on main alone. OPS only.
// Start from PKP's default test dataset on a dataset fleet, reset before each mode:
//   PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature <f> --dataset <n> --apps ops --reset
//   MODE=steps PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=<f> PROBE_AGENT=<id> node bin/probe.js ops shared/playwright/checks/sync/pkp-lib-13227/title-abstract.js
// MODE=steps (default)  the report's steps: a second server, a preprint sent to it, "Title & Abstract" as the author and the
//                       manager, then the control (the section's window saved unchanged, the page again)
// MODE=upgraded         the 3.3 dataset upgraded (PKP_E2E_DATASET_BRANCH=stable-3_3_0 in front of the reset): preprint 1 as
//                       manager, moderator and author
// MODE=neighbour        the dataset's own server with "Word Count" 5: the limit is still shown and still refuses a longer abstract
// It records facts-<mode> and the screens; it asserts nothing. Fixed when facts-steps reads error null and the four form labels
// in `author` and `manager`.
const {forEachApp, launch, signIn, signOut, screen, shot, record, sql, serverLog, idle, waitForSave} = require('../../../probe');
const H = require('./lib.js');

const MODE = process.env.MODE || 'steps';
const CTX = 'ir1229a';
const TITLE = 'Tidal pools ir1229a';
const LACTATION = 'The influence of lactation on the quantity and quality of cashmere production';
const limits = (app) => sql(app, 'select server_id, section_id, abstract_word_count from sections order by 1, 2').split('\n');

forEachApp(async (app) => {
    if (app.name !== 'ops') return;
    const facts = {mode: MODE, line: app.line || 'main'};
    const {page, close} = await launch(app);
    const answers = H.watchForm(page);
    const log = serverLog(app);
    const visit = async (label, {ctx, list, view, title, id, press}) => {
        const from = log.mark();
        const f = {opened: await H.openFromList(page, app, ctx, {list, view, title, id}), landing: await H.readPage(page)};
        record(`${MODE}-${label}-landing`, await screen(page));
        await shot(page, `${MODE}-${label}-landing`);
        if (press) {
            await H.pressOk(page);
            await H.pressTitleAbstract(page);
            f.pressed = await H.readPage(page);
            record(`${MODE}-${label}-pressed`, await screen(page));
        }
        f.ok = await H.pressOk(page);
        if (f.ok) f.afterOk = await H.readPage(page);
        record(`${MODE}-${label}-end`, await screen(page));
        await shot(page, `${MODE}-${label}-end`);
        f.answers = await answers();
        f.log = log.since(from).slice(0, 6);
        return f;
    };
    try {
        facts.limitsBefore = limits(app);
        if (MODE === 'steps') {
            await signIn(page, 'admin');
            facts.create = await H.createServer(page, app, {name: 'Second Server ir1229a', initials: 'SSI', path: CTX, email: 'ir1229a@mailinator.com'});
            facts.limitsCreated = limits(app);
            await signOut(page);
            await signIn(page, 'ccorino');
            facts.submitted = await H.submitPreprint(page, app, CTX, {title: TITLE, abstract: 'What lives in a tidal pool between two tides.'});
            const id = facts.submitted.id;
            facts.author = await visit('author', {ctx: CTX, list: 'mySubmissions', title: TITLE, id});
            await signOut(page);
            await signIn(page, 'admin');
            const manager = {ctx: CTX, list: 'editorial', view: 'Active submissions', title: TITLE, id, press: true};
            facts.manager = await visit('manager', manager);
            facts.section = await H.saveSection(page, CTX);
            facts.limitsSaved = limits(app);
            facts.managerAfterSave = await visit('manager-after-save', manager);
        }
        if (MODE === 'upgraded') {
            for (const [who, list] of [['dbarnes', 'editorial'], ['dbuskins', 'editorial'], ['ccorino', 'mySubmissions']]) {
                await signIn(page, who);
                facts[who] = await visit(who, {ctx: 'publicknowledge', list, view: who === 'dbarnes' ? 'Active submissions' : null, title: LACTATION, id: 1, press: list === 'editorial'});
                await signOut(page);
            }
        }
        if (MODE === 'neighbour') {
            await signIn(page, 'dbarnes');
            facts.section = await H.saveSection(page, 'publicknowledge', {wordCount: 5});
            facts.limitsSaved = limits(app);
            facts.manager = await visit('neighbour', {ctx: 'publicknowledge', list: 'editorial', view: 'Active submissions', title: LACTATION, id: 1, press: true});
            const saved = waitForSave(page, /\/publications\/\d+/, {method: 'PUT'}).catch((e) => ({status: () => e.message}));
            await page.getByRole('dialog').getByRole('button', {name: 'Save', exact: true}).last().click();
            const r = await saved;
            await idle(page).catch(() => {});
            await H.sleep(1000);
            facts.save = {status: r.status(), body: r.text ? H.flat(await r.text().catch(() => null), 400) : null, after: await H.readPage(page)};
            await shot(page, 'neighbour-refused');
        }
    } catch (e) {
        facts.stopped = String(e.stack || e).slice(0, 1500);
        record(`${MODE}-stopped`, await screen(page).catch(() => null));
        await shot(page, `${MODE}-stopped`).catch(() => {});
    } finally {
        record(`facts-${MODE}`, facts);
        console.log(JSON.stringify(facts, null, 1));
        await close();
    }
});
