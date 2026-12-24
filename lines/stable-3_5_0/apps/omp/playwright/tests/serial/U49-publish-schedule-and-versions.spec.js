// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/serial/U49-publish-schedule-and-versions.spec.js
 *
 * Publish, schedule & versions — the OMP suite of stable-3_5_0, the serial
 * part: S14 (a future date schedules the book, and the daily check publishes
 * it). The other scenarios and the suite's coverage boundaries are in
 * `../U49-publish-schedule-and-versions.spec.js`.
 * Spec: lines/stable-3_5_0/docs/specs/U49-publish-schedule-and-versions.md
 *
 * Serial project, alone (PRINCIPLES A9): the daily check goes over every press
 * of the install, and the scenario reads a due book as still "Scheduled"
 * before its own second check, which another test's run of the scheduled tasks
 * would publish; so it carries `@solo` and runs by itself in the `omp-solo`
 * project after the serial one (harness.md "Project chain").
 *
 * Not asserted here, by register ID: OMP1 (the window's sentence is read, its
 * verdict is the register's).
 *
 * Seeding: one scratch press through the scenario endpoints. The second book's
 * version 2 is made on screen after the first book is scheduled, so that its
 * email and its task bound the Author's silence about the schedule (A8, M6).
 */
const {execFileSync} = require('child_process');
const {test, expect} = require('../../support/fixtures.js');
const {PublishScreen, ReaderBook} = require('../../pages/PublishSchedulePages.js');
const {EditorialDashboardPage} = require('../../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../../../../../shared/playwright/pages/MySubmissionsPage.js');
const {TasksPanel} = require('../../../../../shared/playwright/pages/NotificationsPages.js');

const FUTURE = '2030-01-01';
const NEW_VERSION_TASK = 'A new version of a submission was created';
const NEW_VERSION_MAIL = 'A new version was created';

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u49${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Today as the servers count it (UTC). */
function today() {
    return new Date().toISOString().slice(0, 10);
}

/**
 * Run the press's daily check: the app's scheduled task by its name, from the
 * checkout's command line (spec fn-s14). `PKP_CONFIG_FILE`, set by the config
 * factory, points the tool at the test install. The tool exits 0 also when it
 * finds no such task, so its own "DONE" line is read.
 */
function runDailyCheck() {
    const output = execFileSync(
        'php',
        ['lib/pkp/tools/scheduler.php', 'test', '--name=PKP\\task\\PublishSubmissions'],
        {cwd: process.env.PKP_APP_ROOT, env: process.env, encoding: 'utf8', timeout: 120_000}
    );
    expect(output).toMatch(/PublishSubmissions\][\s\S]*DONE/);
}

test.describe('Publish, schedule & versions (U49), the daily check', () => {
    test('S14: a future date schedules the book @solo', async ({asUser, ompApi, appContext, page: visitor, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s14', testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        const authorMail = `${author}@mail.test`;
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, givenName: 'Mona', familyName: 'Manager', email: `${manager}@mail.test`, roles: ['manager']},
                {username: author, givenName: 'Ada', familyName: 'Author', email: authorMail, roles: ['author']},
            ],
        });
        const seed = async (suffix, extra = {}) => {
            const title = `Book ${tag}${suffix}`;
            const {submissionId} = await ompApi.createSubmission({
                tag: `${tag}${suffix}`, context: tag, submitter: author, title,
                decisions: ['skipExternalReview', 'sendToProduction'], ...extra,
            });
            return {id: submissionId, title};
        };
        const [first, second] = await Promise.all([
            seed('a'),
            seed('b', {published: true, datePublished: '2025-03-15'}),
        ]);
        const reader = new ReaderBook(visitor, tag);
        const page = await (await asUser(manager)).newPage();
        const screen = new PublishScreen(page, tag, {appContext});

        // Catalog Entry (Rules 6, 17a): the date saved, and the Production
        // page still says the book awaits approval.
        await screen.gotoEditorial(first.id);
        await screen.openEntryPage();
        await screen.saveEntry('datePublished', FUTURE);
        await screen.selectStage('Production');
        await expect(screen.awaitingApproval()).toBeVisible({timeout: 30_000});

        // "Publish" (Rule 6): the window's text (read inside `publish`), then
        // "Scheduled", the two controls, and no page for a visitor. Control:
        // the second book's page is live.
        await screen.selectPage('Title & Abstract');
        await screen.publish('Scheduled');
        await screen.expectPublishingControls(['Preview', 'Unschedule']);
        await reader.expectNotFound(reader.url(first.id));
        await reader.expectLive(reader.url(second.id), second.title);

        // Nothing stamped (Rule 8).
        await screen.openEntryPage();
        await expect(screen.entryBox('datePublished')).toHaveValue(FUTURE);

        // A new version scheduled beside a published one (Rule 8): the second
        // book's version 2.
        await screen.gotoEditorial(second.id);
        await screen.selectPage('Title & Abstract');
        await screen.addVersion(2);

        // Nothing sent (Side effects): the new version's email and task are
        // the only ones the Author has.
        await pkpMail.find({to: authorMail, subject: NEW_VERSION_MAIL, contains: second.title});
        expect(await pkpMail.count({to: authorMail})).toBe(1);
        const authorPage = await (await asUser(author)).newPage();
        await authorPage.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        const tasks = new TasksPanel(authorPage);
        await tasks.open();
        await expect(tasks.row(second.title)).toHaveCount(1, {timeout: 30_000});
        await expect(tasks.row(second.title)).toContainText(NEW_VERSION_TASK);
        await expect(tasks.row(first.title)).toHaveCount(0);

        await screen.openEntryPage();
        await screen.expectVersion(2);
        await screen.saveEntry('datePublished', FUTURE);
        await screen.publish('Scheduled');
        await screen.expectAllVersions(['Version 1: 2025-03-15', 'Version 2: Scheduled']);
        await screen.expectStage('Published');

        // The book stays under "Published" for the manager and the Author.
        const dashboardPage = await (await asUser(manager)).newPage();
        const dashboard = new EditorialDashboardPage(dashboardPage, tag);
        await dashboard.gotoView('published');
        await dashboard.findRowByTag(`${tag}b`);
        const mySubmissions = new MySubmissionsPage(authorPage, tag);
        await mySubmissions.goto();
        await mySubmissions.openView('Published');
        await mySubmissions.findRowByTag(`${tag}b`);

        // Version 2's date moved to today (Rule 6a): still "Scheduled".
        await screen.reopenPage('Catalog Entry');
        await screen.saveEntry('datePublished', today());
        await screen.expectPublicationStatus('Scheduled');

        // The daily check, first run (Rule 6): it passes over both books.
        runDailyCheck();
        await screen.gotoEditorial(second.id);
        await screen.selectPage('Title & Abstract');
        await screen.expectVersion(2);
        await screen.expectPublicationStatus('Scheduled');
        await screen.gotoEditorial(first.id);
        await screen.openEntryPage();
        await screen.expectPublicationStatus('Scheduled');
        await expect(screen.entryBox('datePublished')).toHaveValue(FUTURE);

        // The date moved (Rule 6a): the first book's to today, which
        // publishes nothing; the second book's version 1 unpublished.
        const due = today();
        await screen.saveEntry('datePublished', due);
        await screen.gotoEditorial(first.id);
        await screen.selectPage('Title & Abstract');
        await screen.expectPublicationStatus('Scheduled');
        await reader.expectNotFound(reader.url(first.id));
        await screen.gotoEditorial(second.id);
        await screen.selectPage('Title & Abstract');
        await screen.chooseVersion(1);
        await screen.takeBack('Unpublish');
        await screen.expectPublicationStatus('Unpublished');

        // The daily check, second run (Rules 6, 6a): both are published.
        runDailyCheck();
        await screen.gotoEditorial(first.id);
        await screen.openEntryPage();
        await screen.expectPublicationStatus('Published');
        await expect(screen.entryBox('datePublished')).toHaveValue(due);
        await reader.expectLive(reader.url(first.id), first.title);
        await screen.gotoEditorial(second.id);
        await screen.selectPage('Title & Abstract');
        await screen.expectVersion(2);
        await screen.expectPublicationStatus('Published');
        await reader.expectLive(reader.url(second.id), second.title);
    });
});
