// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/serial/U23-submissions-dashboard.spec.js
 *
 * Submissions dashboard (editorial) — the OMP suite of stable-3_5_0, the
 * serial part: S3 (search within a view). The other scenarios and the suite's
 * coverage boundaries are in `../U23-submissions-dashboard.spec.js`.
 * Spec: lines/stable-3_5_0/docs/specs/U23-submissions-dashboard.md
 *
 * Serial project (PRINCIPLES A9): a word of an abstract is found only once the
 * site's waiting jobs have run, so the test drains the SHARED queue with
 * `runJobs()` after its seeds. It looks for the effect after its own drain and
 * reads no "not yet", so it runs beside the other serial tests (no `@solo`).
 *
 * Not asserted here, by register ID: A23, A25.
 *
 * Seeding: one scratch press through the scenario endpoints, its titles,
 * abstracts and names the spec's own, so that each word typed stands in one
 * place only; the seed tag is in none of them (fn-s3). The mailbox is read by
 * the scenario's own addresses, after a password-reset email the test asks for
 * to one of them has arrived (A8).
 */
const {test, expect} = require('../../support/fixtures.js');
const {EditorialDashboardPage} = require('../../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');

const DAYS_FILTER = 'Days since last activity';
const SEARCH_LABEL = 'Search submissions, ID, authors, keywords, etc.';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u23${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway user spec for the context scenario. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/** Apply "Days since last activity" at 30 through the Filters panel. */
async function applyDaysFilter(dash) {
    await dash.openFilters();
    await dash.setDaysSinceLastActivity(30);
    await dash.applyFilters();
}

/** The list holds exactly these monographs, by title, under the view's
 * heading with their count; an empty list is one "No Items" row. */
async function expectListed(dash, titles, view = 'Active submissions') {
    await dash.expectViewHeading(view, titles.length);
    if (!titles.length) {
        await expect(dash.noItemsRow()).toBeVisible();
        await expect(dash.dataRows()).toHaveCount(1);
        return;
    }
    for (const title of titles) {
        await expect(dash.row(title)).toBeVisible();
    }
    await expect(dash.dataRows()).toHaveCount(titles.length);
}

/** Ask for a password-reset email from the press's own page, signed out. */
async function askForResetEmail(page, contextPath, email) {
    await page.goto(`/index.php/${contextPath}/login/lostPassword`);
    await page.getByLabel("Registered user's email").fill(email);
    await page.getByRole('button', {name: 'Reset Password'}).click();
    await expect(page.getByRole('main').getByRole('link', {name: 'Login', exact: true})).toBeVisible({timeout: 30_000});
}

test.describe('Submissions dashboard — editorial (U23), the search', () => {
    test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(300_000));

    test('S3: search within a view', async ({page: anonymousPage, asUser, ompApi, pkpMail}, testInfo) => {
        const tag = makeTag('s3', testInfo);
        const mg = `${tag}mg`;
        const au = `${tag}au`;
        const zu = `${tag}zu`;
        // No category and no series: the panel then has neither field.
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(au, 'Ada', 'Penn', ['author']),
                user(zu, 'Ines', 'Zephyrine', ['author']),
            ],
        });
        const TARGET = 'Search target';
        const QUOKKA = 'Quokka habitat';
        const LICHEN = 'Lichen growth';
        const seed = (title, submitter, abstract, extra = {}) =>
            ompApi.createSubmission({tag, context: tag, submitter, title, abstract, ...extra});
        await seed(TARGET, au, 'A plain text.');
        await seed(QUOKKA, zu, 'A plain text.');
        // The keyword queues the indexing job that a bare `abstract` seed does not.
        await seed(LICHEN, au, 'Tracks of a wolverine crossed it.', {keywords: ['lichenology']});
        await seed('Published study', au, 'A plain text.', {published: true});
        runJobs();
        const addresses = [mg, au, zu].map((name) => `${name}@mail.test`);
        const mailsBefore = await Promise.all(addresses.map((to) => pkpMail.count({to})));

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await expectListed(dash, [TARGET, QUOKKA, LICHEN]);

        // The first letter: the box by its whole label (read while empty: a
        // typed phrase adds its X beside it); a single letter lists nothing.
        const box = page.getByRole('searchbox', {name: SEARCH_LABEL, exact: true});
        await expect(box).toBeVisible();
        await box.click();
        await box.press('t');
        await expectListed(dash, []);

        // The search box: typed on until it reads target, with no Enter: the
        // list narrows, the heading keeps the view's name, its count follows,
        // and no chip shows above the table.
        await dash.searchBox().press('End');
        await dash.searchBox().pressSequentially('arget', {delay: 25});
        await expect(dash.searchBox()).toHaveValue('target');
        await expectListed(dash, [TARGET]);
        await expect(dash.chips()).toHaveCount(0);
        await expect(dash.clearFiltersButton()).toHaveCount(0);

        // The X in the box: the full view is back, the count with it.
        await dash.clearSearchButton().click();
        await expectListed(dash, [TARGET, QUOKKA, LICHEN]);
        await expect(dash.searchBox()).toHaveValue('');

        // Two words of two titles list both.
        await dash.typeSearch('target Quokka');
        await expectListed(dash, [TARGET, QUOKKA]);

        // Part of an author's name.
        await dash.typeSearch('Zephyr');
        await expectListed(dash, [QUOKKA]);

        // A word of the abstract is found whole only.
        await dash.typeSearch('wolverin');
        await expectListed(dash, []);
        await dash.searchBox().press('End');
        await dash.searchBox().press('e');
        await expect(dash.searchBox()).toHaveValue('wolverine');
        await expectListed(dash, [LICHEN]);

        // A filter on top of the search: the panel has no "Categories" and no
        // series or section field, beside the two it has; at 30 the filter's
        // chip shows with "Clear Filters" beside it, target still stands in
        // the box, and the list holds the rows matching both: none, since
        // today's rows are not idle (fn-s3).
        await dash.typeSearch('target');
        await expectListed(dash, [TARGET]);
        const panel = await dash.openFilters();
        await expect(dash.filterField(DAYS_FILTER)).toBeVisible();
        await expect(dash.filterField('Assigned To Editor')).toBeVisible();
        for (const absent of ['Categories', 'Section', 'Series']) {
            await expect(dash.filterField(absent)).toHaveCount(0);
        }
        await expect(panel.getByRole('checkbox')).toHaveCount(0);
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await expectListed(dash, []);
        await expect(dash.chips()).toHaveCount(1);
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toBeVisible();
        await expect(dash.clearFiltersButton()).toBeVisible();
        await expect(dash.searchBox()).toHaveValue('target');

        // "Clear Filters" beside the chip: the chip goes, target stays in the
        // box, and the list holds "Search target" again (Rule 8b).
        await dash.clearFiltersButton().click();
        await expect(dash.chips()).toHaveCount(0);
        await expectListed(dash, [TARGET]);
        await expect(dash.searchBox()).toHaveValue('target');

        // Switching views: the filter applied again, "Published" opens with
        // the box empty and the filter's chip still there, so nothing listed;
        // "Clear Filters" lists its one monograph; back on "Active
        // submissions", the full view shows (Rules 6, 8a).
        await applyDaysFilter(dash);
        await expectListed(dash, []);
        await dash.openView('Published');
        await expectListed(dash, [], 'Published');
        await expect(dash.searchBox()).toHaveValue('');
        await expect(dash.chips()).toHaveCount(1);
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toBeVisible();
        await dash.clearFiltersButton().click();
        await expectListed(dash, ['Published study'], 'Published');
        await expect(dash.chips()).toHaveCount(0);
        await dash.openView('Active submissions');
        await expectListed(dash, [TARGET, QUOKKA, LICHEN]);
        await expect(dash.searchBox()).toHaveValue('');

        // Control: the box narrows the current view and never reaches beyond
        // it: the published monograph is not found here. Its title's other
        // words stand in no active one.
        await dash.typeSearch('Published study');
        await expectListed(dash, []);

        // Mailbox: none of the above sent an email. The control is a reset
        // email the test asks for to one of the same addresses (A8).
        await askForResetEmail(anonymousPage, tag, addresses[0]);
        await pkpMail.find({to: addresses[0], subject: 'Password Reset Confirmation'});
        expect(await Promise.all(addresses.map((to) => pkpMail.count({to})))).toEqual([
            mailsBefore[0] + 1, mailsBefore[1], mailsBefore[2],
        ]);
    });
});
