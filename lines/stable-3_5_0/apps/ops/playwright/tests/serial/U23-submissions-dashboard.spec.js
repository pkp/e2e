// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/serial/U23-submissions-dashboard.spec.js
 *
 * Submissions dashboard (editorial) — the OPS suite of stable-3_5_0, its
 * serial part: scenario 3, "Search within a view". The others are in
 * `../U23-submissions-dashboard.spec.js`, whose header names what neither
 * file covers.
 * Spec: lines/stable-3_5_0/docs/specs/U23-submissions-dashboard.md
 *
 * Serial project, on purpose (PRINCIPLES A9, patterns.md parallel lesson
 * 7): a word of an abstract is found only once the queued jobs have run
 * (Rule 6), so the test seeds and then drains the SHARED queue with
 * `runJobs()`.
 *
 * Seeding: scenario endpoints only, a scratch server with throwaway
 * accounts, the one section it is created with and no category. Titles,
 * abstracts and names are the scenario's own, with no seed tag in them, so
 * that no typed word stands anywhere else on the server (fn-s3). The silent
 * mailbox is bounded by a password reset the Preprint Server Manager asks
 * for afterwards (A8).
 */
const {test, expect} = require('../../support/fixtures.js');
const {EditorialDashboardPage} = require('../../pages/EditorialDashboardPage.js');
const {anonContext, LostPasswordPage} = require('../../pages/LoginSessionsPages.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');

const VIEW = 'Active submissions';
const DAYS_FILTER = 'Days since last activity';

test.describe('submissions dashboard (editorial): search', () => {
    test('S3: search within a view', async ({asUser, browser, baseURL, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = `u23s3opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
        const mgr = `${tag}mg`;
        const author = `${tag}au`;
        const second = `${tag}zz`;
        const person = (username, givenName, familyName, roles) => ({
            username, givenName, familyName, email: `${username}@mail.test`, roles,
        });
        await opsApi.createContext({
            tag,
            users: [
                person(mgr, 'Greta', 'Manager', ['manager']),
                person(author, 'Ada', 'Author', ['author']),
                person(second, 'Quill', 'Zephyrine', ['author']),
            ],
        });
        const seed = (submitter, title, extra = {}) =>
            opsApi.createSubmission({tag, context: tag, submitter, title, abstract: 'A plain abstract.', ...extra});
        await seed(author, 'Search target');
        await seed(second, 'Quokka habitat');
        // The keyword makes the seed save the metadata as a screen does, which
        // queues the job that indexes the abstract; without one no job runs.
        await seed(author, 'Lichen growth', {abstract: 'Notes on a wolverine den.', keywords: ['tundra ponds']});
        await seed(author, 'Published study', {published: true});
        runJobs();

        const page = await (await asUser(mgr)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        /** The list holds exactly these titles, under a heading that counts them. */
        const expectList = async (titles, view = VIEW) => {
            await dash.expectViewHeading(view, titles.length);
            await expect(dash.dataRows()).toHaveCount(titles.length || 1);
            for (const title of titles) {
                await expect(dash.row(title)).toBeVisible();
            }
            if (!titles.length) {
                await expect(dash.noItemsRow()).toBeVisible();
            }
        };
        const ALL = ['Search target', 'Quokka habitat', 'Lichen growth'];
        await dash.gotoView('active');
        await expectList(ALL);

        // The first letter: a single one lists nothing (Rule 6).
        await expect(dash.searchBox()).toHaveAccessibleName('Search submissions, ID, authors, keywords, etc.');
        await dash.typeSearch('t');
        await expectList([]);

        // The search box: typed on, with no Enter, the list narrows, the
        // heading keeps the view's name and no chip shows.
        await dash.typeMoreSearch('target');
        await expectList(['Search target']);
        await expect(dash.chips()).toHaveCount(0);
        await expect(dash.clearFiltersButton()).toHaveCount(0);

        // The X in the box brings the full view back.
        await dash.clearSearch();
        await expectList(ALL);

        // Two words of two titles list both.
        await dash.typeSearch('target Quokka');
        await expectList(['Search target', 'Quokka habitat']);

        // Part of an author's name.
        await dash.typeSearch('Zephyr');
        await expectList(['Quokka habitat']);

        // A word of the abstract, found once it is whole.
        await dash.typeSearch('wolverin');
        await expectList([]);
        await dash.typeMoreSearch('wolverine');
        await expectList(['Lichen growth']);

        // A filter on top of the search: a panel with neither "Categories"
        // nor "Section" on this server; the chip shows with "Clear Filters"
        // beside it, the phrase stays in the box, and the list holds only
        // rows matching both (none is 30 days idle, fn-s3).
        await dash.typeSearch('target');
        await expectList(['Search target']);
        await dash.openFilters();
        await expect(dash.filterField(DAYS_FILTER)).toBeVisible();
        await expect(dash.filterField('Categories')).toHaveCount(0);
        await expect(dash.filterField('Section')).toHaveCount(0);
        await expect(dash.filtersModal().getByRole('checkbox')).toHaveCount(0);
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await expectList([]);
        await expect(dash.chips()).toHaveCount(1);
        await expect(dash.filterChip(DAYS_FILTER)).toBeVisible();
        await expect(dash.clearFiltersButton()).toBeVisible();
        await expect(dash.searchBox()).toHaveValue('target');

        // "Clear Filters" beside the chip drops the filter alone.
        await dash.clearFiltersButton().click();
        await expectList(['Search target']);
        await expect(dash.chips()).toHaveCount(0);
        await expect(dash.searchBox()).toHaveValue('target');

        // Switching views empties the box and keeps the filter.
        await dash.openFilters();
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await expectList([]);
        await dash.openView('Published');
        await expectList([], 'Published');
        await expect(dash.searchBox()).toHaveValue('');
        await expect(dash.chips()).toHaveCount(1);
        await expect(dash.filterChip(DAYS_FILTER)).toBeVisible();
        await dash.clearFiltersButton().click();
        await expectList(['Published study'], 'Published');
        await dash.openView(VIEW);
        await expectList(ALL);
        await expect(dash.searchBox()).toHaveValue('');
        await expect(dash.chips()).toHaveCount(0);

        // Control: the box never reaches beyond the current view.
        await dash.typeSearch('Published study');
        await expectList([]);

        // Mailbox: the password reset asked for now is the one message the
        // server's accounts hold.
        const visitor = await anonContext(browser, baseURL);
        try {
            const visitorPage = await visitor.newPage();
            await visitorPage.goto(`/index.php/${tag}/login/lostPassword`);
            await new LostPasswordPage(visitorPage).request(`${mgr}@mail.test`);
            await pkpMail.find({to: `${mgr}@mail.test`, subject: 'Password Reset Confirmation'});
            expect(await pkpMail.count({to: `${mgr}@mail.test`})).toBe(1);
            expect(await pkpMail.count({to: `${author}@mail.test`})).toBe(0);
            expect(await pkpMail.count({to: `${second}@mail.test`})).toBe(0);
        } finally {
            await visitor.close();
        }
    });
});
