// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/serial/U23-submissions-dashboard.spec.js
 *
 * Submissions dashboard (editorial) — the OJS suite of stable-3_5_0, its
 * scenario 3 alone; the other scenarios and the header's "not covered" list
 * are in `../U23-submissions-dashboard.spec.js`.
 * Spec: lines/stable-3_5_0/docs/specs/U23-submissions-dashboard.md.
 *
 * Why serial: the list finds a word of an abstract only once the queued jobs
 * have run, and the fleets run with the job runner off, so the test drains
 * the queue with runJobs(), which pops the SHARED queue and is only safe in
 * the serial project (patterns.md parallel lesson 7).
 *
 * Seeding: scenario endpoints only, on a scratch journal with throwaway
 * accounts. The titles, abstracts and author names are plain words with no
 * seed tag in them, so that each typed word stands in one submission alone.
 * The mailbox read is scoped to the scenario's own accounts, with a password
 * reset asked for the manager as its control.
 */
const {test, expect} = require('../../support/fixtures.js');
const {EditorialDashboardPage} = require('../../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {LostPasswordPage} = require('../../pages/LoginSessionsPages.js');
const {runJobs} = require('../../../../../shared/playwright/support/jobs.js');

/** The subject of the password-reset mail the mailbox read takes as its positive control. */
const RESET_SUBJECT = 'Password Reset Confirmation';
const ACTIVE = 'Active submissions';
const DAYS_CHIP = 'Days since last activity';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u23${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

const emailOf = (username) => `${username}@mail.test`;

test.describe('submissions dashboard: search', () => {
    test('S3: search within a view', async ({page: visitorPage, asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        const zephyrine = `${tag}az`;
        const TARGET = 'Search target';
        const QUOKKA = 'Quokka habitat';
        const LICHEN = 'Lichen growth';
        const PUBLISHED = 'Published study';
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, givenName: 'Mara', familyName: 'Manager', email: emailOf(manager), roles: ['manager']},
                {username: author, givenName: 'Ada', familyName: 'Author', email: emailOf(author), roles: ['author']},
                {username: zephyrine, givenName: 'Zoe', familyName: 'Zephyrine', email: emailOf(zephyrine), roles: ['author']},
            ],
        });
        // One section, no category; no typed word stands in any other title,
        // abstract or author name (fn-s3). The keyword is there for the
        // indexing: a submission seeded without one queues no job, and its
        // abstract would never be found.
        const ABSTRACT = 'A plain abstract.';
        await ojsApi.createSubmission({tag, context: tag, submitter: author, title: TARGET, abstract: ABSTRACT});
        await ojsApi.createSubmission({tag, context: tag, submitter: zephyrine, title: QUOKKA, abstract: ABSTRACT});
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: LICHEN, abstract: 'Notes about a wolverine.',
            keywords: ['Moss'],
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: PUBLISHED, abstract: ABSTRACT, published: true,
        });
        runJobs();

        const page = await (await asUser(manager)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView(ACTIVE);
        await dash.expectViewHeading(ACTIVE, 3);
        /** The view under its name with exactly these submissions. */
        const expectListed = async (...titles) => {
            await dash.expectViewHeading(ACTIVE, titles.length);
            for (const title of [TARGET, QUOKKA, LICHEN]) {
                await expect(dash.row(title)).toHaveCount(titles.includes(title) ? 1 : 0);
            }
            if (!titles.length) {
                await expect(dash.noItemsRow()).toBeVisible();
            }
        };

        // The first letter: a single letter lists nothing (Rule 6).
        await expect(dash.searchBox()).toHaveAccessibleName(/Search submissions, ID, authors, keywords, etc\./);
        await dash.typeSearch('t');
        await expectListed();

        // The search box: typed on to the whole word, with no Enter: the
        // list narrows, the heading keeps the view's name and its count
        // follows, and no chip shows above the table.
        await dash.typeMoreSearch('target');
        await expectListed(TARGET);
        await expect(dash.chips()).toHaveCount(0);

        // The X in the box ("Clear search phrase"): the full view is back,
        // the count with it.
        await dash.clearSearch();
        await expectListed(TARGET, QUOKKA, LICHEN);

        // Two words of two titles list both; part of an author's name lists
        // that author's; a word of the abstract is found whole, and not a
        // letter short of it (Rule 6).
        await dash.typeSearch('target Quokka');
        await expectListed(TARGET, QUOKKA);
        await dash.typeSearch('Zephyr');
        await expectListed(QUOKKA);
        await dash.typeSearch('wolverin');
        await expectListed();
        await dash.typeMoreSearch('wolverine');
        await expectListed(LICHEN);

        // A filter on top of the search: the panel has neither "Categories"
        // nor "Section" on a journal with one section and no category (the
        // Days field is the control); Days at 30 applied, its chip shows
        // with "Clear Filters" beside it, the phrase still stands in the box,
        // and the list holds only the rows matching both (a 30-day floor on
        // today's rows: none, fn-s3).
        const applyThirtyDays = async () => {
            await dash.openFilters();
            await dash.setDaysSinceLastActivity(30);
            await dash.applyFilters();
            await expect(dash.filterChip(DAYS_CHIP)).toBeVisible();
            await expect(dash.clearFiltersButton()).toBeVisible();
            await expect(dash.searchBox()).toHaveValue('target');
            await expectListed();
        };
        await dash.typeSearch('target');
        await expectListed(TARGET);
        await dash.openFilters();
        await expect(dash.filterField(DAYS_CHIP)).toBeVisible();
        await expect(dash.filterField('Categories')).toHaveCount(0);
        await expect(dash.filterField('Section')).toHaveCount(0);
        await dash.closeFilters();
        await applyThirtyDays();

        // "Clear Filters" beside the chip: the chip goes, the phrase stays,
        // and the list holds the searched row again (Rule 8b).
        await dash.clearFiltersButton().click();
        await expect(dash.chips()).toHaveCount(0);
        await expect(dash.searchBox()).toHaveValue('target');
        await expectListed(TARGET);

        // Switching views: with the filter applied again, "Published" opens
        // with an empty box and the chip still there, over no row; "Clear
        // Filters" brings its one submission; back on "Active submissions",
        // the full view shows (Rules 6, 8a).
        await applyThirtyDays();
        await dash.openView('Published');
        await expect(dash.searchBox()).toHaveValue('');
        await expect(dash.filterChip(DAYS_CHIP)).toBeVisible();
        await dash.expectViewHeading('Published', 0);
        await dash.clearFiltersButton().click();
        await expect(dash.chips()).toHaveCount(0);
        await dash.expectViewHeading('Published', 1);
        await expect(dash.row(PUBLISHED)).toBeVisible();
        await dash.openView(ACTIVE);
        await expect(dash.searchBox()).toHaveValue('');
        await expectListed(TARGET, QUOKKA, LICHEN);

        // Control: the box narrows the current view and never reaches beyond
        // it: the published submission's title finds nothing here.
        await dash.typeSearch(PUBLISHED);
        await expectListed();
        await expect(dash.row(PUBLISHED)).toHaveCount(0);

        // Mailbox: none of the above sent an email: a password reset asked
        // for the manager afterwards is the only message in the scenario's
        // mailboxes (Side effects).
        const reset = new LostPasswordPage(visitorPage);
        await reset.gotoContext(tag);
        await reset.request(emailOf(manager));
        await pkpMail.find({to: emailOf(manager), subject: RESET_SUBJECT});
        expect(await pkpMail.count({to: emailOf(manager)}), 'the manager received the control alone').toBe(1);
        for (const address of [emailOf(author), emailOf(zephyrine)]) {
            expect(await pkpMail.count({to: address}), `no mail to ${address}`).toBe(0);
        }
    });
});
