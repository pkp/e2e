// pkp/pkp-lib#13234: section editors and assistants (a copyeditor) are offered no unpublished issue.
// PKP's default test dataset, OJS only. Modes (the first argument):
//   walk (default), the report's Steps:
//     1  `dbarnes`, submission 5, "Publication Settings": "Assign To Future Issue and Schedule Only",
//        "Vol. 2 No. 1 (2015)", "Save" (3.5: "Issue" › "Assign to Issue", its window).
//     2  `mfritz` (Copyeditor), then `dbuskins` (Section editor), "Active submissions" › "Filters" ›
//        "Issues": "2014", then "2015"; the future issue, where offered, is chosen and applied.
//     3  `dbuskins`, submission 6: the same choice as in 1, saved where the issue is listed.
//     4  `dbuskins`, submission 5: the page as it opens, then "Pages" and "Save"; `gcox` (Layout
//        Editor), submission 5: the page as it opens.
//     control  `dbarnes`: the same filter, applied.
//   nb, what the fix must leave alone (reads only, after a walk): the same filter for the author
//     `ddiouf` on "My Submissions as Author" and the reviewer `phudson` on "My Assignments as Reviewer".
//   roles, the reach (its own reset first): `dbarnes` assigns submission 5 as in 1; `cturner`
//     (Proofreader) opens its page; `gcox` (Layout Editor) makes the choice on submission 6 and
//     tries "Save"; on `main`, who has "Schedule For Publication" on submission 15 and what its
//     window lists (`dbarnes`; `dbuskins`).
// Each step records its state rather than throwing, so a run with the fix applied reads through.
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js ojs shared/playwright/checks/issues/issues-filter-hides-upcoming-issues/walk.js [walk|nb|roles]
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front, with the 3.5 fleet's feature
const {forEachApp, launch, signIn, screen, record, shot} = require('../../../probe');
const L = require('./lib');

const mode = process.argv[2] || 'walk';

forEachApp(async (app) => {
    if (app.name !== 'ojs') return;
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet');
    const facts = {line: app.line || 'main', run: process.env.PROBE_RUN || null, mode};

    /** One user in a browser of their own. */
    async function as(who, fn) {
        const {page, close} = await launch(app);
        page.setDefaultTimeout(L.T);
        const asked = [];
        L.watchIssues(page, asked);
        const step = async (key, run) => {
            try {
                facts[key] = await run();
            } catch (e) {
                facts[key] = {error: L.flat(e.message, 400)};
                await shot(page, `${mode}-${key}-error`).catch(() => {});
            }
            console.log(`[fact] ${facts.line} ${facts.run} ${key}: ${JSON.stringify(facts[key])}`);
        };
        try {
            await signIn(page, who, {contextPath: app.contextPath});
            await fn(page, step);
        } finally {
            facts[`${who}Asked`] = asked;
            await close();
        }
    }
    const filter = (who, kind, apply) => as(who, (page, step) => step(`${who}Filter`, () => L.readFilter(page, app, {who, kind, apply})));

    if (mode === 'nb') {
        await filter('ddiouf', 'mySubmissions', false);
        await filter('phudson', 'reviewAssignments', false);
    } else if (mode === 'roles') {
        await as('dbarnes', async (page, step) => {
            await step('dbarnesSchedules', async () => {
                const form = await L.openIssuePage(page, app, 5);
                const {out, scope} = await L.chooseFuture(page, form, 'roles-dbarnes-chooses');
                return {...out, saved: await L.saveFuture(page, scope)};
            });
            if (facts.line === 'main') await step('dbarnesWindow', () => L.readScheduleWindow(page, app, 15, 'roles-dbarnes-window'));
        });
        await as('cturner', (page, step) => step('cturnerOpensScheduled', () => L.openScheduled(page, app, 5, 'roles-cturner-scheduled')));
        await as('gcox', (page, step) => step('gcoxChooses', async () => {
            const form = await L.openIssuePage(page, app, 6);
            const {out, scope} = await L.chooseFuture(page, form, 'roles-gcox-chooses');
            const select = scope.locator('select[name="issueId"]');
            const option = select.locator('option').filter({hasText: L.FUTURE});
            if (await option.count()) await select.selectOption(await option.first().getAttribute('value'));
            return {...out, save: await L.trySave(page, scope)};
        }));
        if (facts.line === 'main') await as('dbuskins', (page, step) => step('dbuskinsWindow', () => L.readScheduleWindow(page, app, 15, 'roles-dbuskins-window')));
    } else {
        await as('dbarnes', (page, step) => step('dbarnesSchedules', async () => {
            const form = await L.openIssuePage(page, app, 5);
            const {out, scope} = await L.chooseFuture(page, form, 'dbarnes-chooses');
            return {...out, saved: await L.saveFuture(page, scope)};
        }));
        await filter('mfritz', 'editorial', true);
        await as('dbuskins', async (page, step) => {
            await step('dbuskinsFilter', () => L.readFilter(page, app, {who: 'dbuskins', kind: 'editorial', apply: true}));
            await step('dbuskinsSchedules', async () => {
                const form = await L.openIssuePage(page, app, 6);
                const {out, scope} = await L.chooseFuture(page, form, 'dbuskins-chooses');
                return {...out, saved: await L.saveFuture(page, scope)};
            });
            await step('dbuskinsOpensScheduled', () => L.openScheduled(page, app, 5, 'dbuskins-scheduled', {pages: '1-10'}));
        });
        await as('gcox', (page, step) => step('gcoxOpensScheduled', () => L.openScheduled(page, app, 5, 'gcox-scheduled')));
        await filter('dbarnes', 'editorial', true);
    }
    record(`facts-${mode}`, facts);
});
