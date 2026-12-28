// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U23-submissions-dashboard.spec.js
 *
 * Submissions dashboard (editorial) — the OMP suite of stable-3_5_0: one
 * test per canonical scenario a press runs, in the press's words (press,
 * monograph, series, Press Manager, Series Editor): 1, 2, 4 to 12, 14 and
 * 16 to 18 here; 3, which needs the queued jobs run, is in
 * `serial/U23-submissions-dashboard.spec.js`. Scenario 13 is a journal's,
 * 15 a preprint server's.
 * Spec: lines/stable-3_5_0/docs/specs/U23-submissions-dashboard.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): A1, A2, A3, A8, A9, A10, A15, A16,
 * A18, A19, A20, A22, A23, A24, A25, A26, A27, A28, OMP1, OMP2.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only (S6 and S16 ride publicknowledge, S6 with its own tagged
 * monograph). Every other test has a scratch press with throwaway accounts,
 * since view counts and badges need a list only the test controls; S17 has
 * three, one per value of "Minimum Confirmed Reviews Required". Titles are
 * the spec's own where a word of them is typed into the search box. The due
 * dates of S9's "Overdue study" have no seed key and are typed on screen in
 * "Edit Review", which is the leg under test; they are days of the site's
 * zone, UTC, so S9 must not run across its midnight. S5 cannot seed an idle
 * submission: its Days filter at 30 empties the list (fn-s5).
 *
 * Mail (S12) is read by throwaway addresses, after a password-reset email the
 * test asks for to one of them has arrived (PRINCIPLES A8). Every absence is
 * read settled and beside a positive control (M4, M6). A submitted row holds
 * a disabled checkbox in selection mode, hidden from view, so "no checkbox"
 * is read as no enabled one (fn-v12). The sidebar's badges follow the rows by
 * up to some seconds; their reads wait, never a reload. No sleeps.
 */
const {test, expect} = require('../support/fixtures.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');
const {
    topModal, walkDecisionWizard, workflowModal, actionsRegion, completeUploadWizard, requestRevisions,
    acceptReviewRequest, completeReviewAsReviewer, readReviewWindow, confirmReview, recordRecommendation,
    createNewReviewRound,
} = require('../pages/ReviewStagePages.js');
const {typeDate, saveEditReview} = require('../pages/ReviewerAssignmentPages.js');
const {waitForLegacyFormSettled, waitForJQueryIdle} = require('../../../../shared/playwright/support/legacy.js');

const PK = 'publicknowledge';
const ACCESS_DENIED = 'The current role does not have access to this operation.';
const DAYS_FILTER = 'Days since last activity';
const EDITOR_FILTER = 'Assigned To Editor';
const BULK_DELETE_CONFIRM =
    'Are you sure you want to delete the selected items? This action cannot be undone. Please confirm to proceed.';
const REVIEW_TYPE = 'Anonymous Reviewer/Anonymous Author';
const AWAITING = /Awaiting Response from the reviewer/;
const ONGOING = /Ongoing review - request accepted/;
const COMPLETED = /Review completed on/;
const CONFIRMED = /Review was confirmed by editor/;
const DECLINED_REQUEST = /Review Request declined on/;
const CANCELLED_REQUEST = /Review request cancelled by editor/;
const RECOMMENDING = 'Recommending Editors are tasked to advise the next steps for this submission';
const ATTENTION = /\bbg-attention\b/;
const EMPTY = /^\s*$/;
const RING = /^\s*-?\d+\s*$/;

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u23${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway user spec for the context scenario. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The whole text of a cell or a line, give or take white space. */
const whole = (text) => new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`);

/** The press's editorial views for a Press Manager, in spec Rule 2 order. */
const MANAGER_VIEWS = [
    'Assigned to me',
    'Active submissions',
    'Needs editor',
    'All in submission stage',
    'Needs reviews',
    'Awaiting reviews',
    'Reviews submitted',
    'Reviews overdue',
    'Author revisions submitted',
    'All in review stage',
    'All in copyediting stage',
    'All in production stage',
    'Scheduled for publication',
    'Published',
    'Declined',
];

/** The views a Series Editor walks: the manager's without the two journal-wide
 * ones ("Declined" missing there is A1's, and is not asserted). */
const SUB_EDITOR_VIEWS = MANAGER_VIEWS.filter(
    (name) => name !== 'Needs editor' && name !== 'Declined'
);

/** The six column headings of the editorial table (Rule 5). */
const COLUMNS = ['ID', 'Submissions', 'Stage', 'Days', 'Editorial Activity', 'Actions'];

/** Apply the Days filter through the panel (fresh rows drop out). */
async function applyDaysFilter(dash, days = 30) {
    await dash.openFilters();
    await dash.setDaysSinceLastActivity(days);
    await dash.applyFilters();
}

/** The typing box of the "Assigned To Editor" field in the open panel. */
function editorField(dash) {
    return dash.filtersModal().locator('.pkpFormField').filter({hasText: EDITOR_FILTER})
        .locator('input.pkpAutosuggest__input');
}

/** The person chosen in the open panel's "Assigned To Editor" field. */
function chosenEditor(dash) {
    return dash.filtersModal().locator('.pkpAutosuggest__selection');
}

/**
 * The page's polite live region while it holds `text` (Rule 5's "Loaded").
 * The page carries two `#announcer` regions, one of them always empty, so the
 * match is by politeness and content.
 */
function liveRegionSaying(page, text) {
    return page
        .locator('[aria-live="polite"]')
        .filter({hasText: new RegExp(`^\\s*${text}\\s*$`)});
}

/** The open Filters panel's own "Clear Filters" (Rule 8b; the chips row
 * carries a namesake, `dash.clearFiltersButton()`). */
function panelClearFilters(dash) {
    return dash.filtersModal().getByRole('button', {name: 'Clear Filters', exact: true});
}

/** Every reviewer indicator of a row, whatever its status. */
function allIndicators(row) {
    return row.locator('button[id^="headlessui-popover-button"]');
}

/**
 * The "Review Details: {title}" window a popover button opened, settled (Rule
 * 10; the older form `form#readReviewForm`).
 */
async function expectReviewDetails(page, title) {
    const win = readReviewWindow(page);
    await expect(win.locator('form#readReviewForm')).toBeVisible({timeout: 30_000});
    await expect(win.getByRole('heading', {name: `Review Details: ${title}`})).toBeVisible();
    await waitForLegacyFormSettled(page, win);
    return win;
}

/** Close a window over the list by its "Close" and wait for the list's own
 * reload that closing it sends ("the list refreshes afterwards", Rule 10). */
async function closeWindowAndRelist(dash, win) {
    const reloaded = dash.listReload();
    await win.getByRole('button', {name: 'Close', exact: true}).first().click();
    await expect(win).toHaveCount(0, {timeout: 30_000});
    expect((await reloaded).ok()).toBe(true);
}

/** `days` from today, as a day of the site's zone (UTC on the test install). */
function siteDay(days) {
    const now = new Date();
    return new Date(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + days);
}

/**
 * Press "Edit Due Date" in the row's open popover, type the named due dates
 * (`responseDueDate`, `reviewDueDate`) in the "Edit Review" window the
 * workflow's Reviewers panel opens too, and save; back once the list has
 * reloaded.
 */
async function editDueDates(dash, row, dates) {
    const page = dash.page;
    await dash.activityPopover(row).getByRole('button', {name: 'Edit Due Date', exact: true}).click();
    const win = page.getByRole('dialog').filter({has: page.locator('form#editReviewForm')});
    await expect(win.locator('form#editReviewForm')).toBeVisible({timeout: 30_000});
    await waitForLegacyFormSettled(page, win);
    for (const [field, date] of dates) {
        await typeDate(win, field, date);
    }
    const reloaded = dash.listReload();
    await saveEditReview(win);
    expect((await reloaded).ok()).toBe(true);
    await expect(win).toHaveCount(0, {timeout: 30_000});
    await dash.closeActivityPopover(row);
}

/** The "My Submissions as Author" group's view entry in the sidebar, scoped
 * by its dashboard/mySubmissions href (the editorial group carries
 * namesakes). */
function authorViewLink(page, name) {
    return page
        .locator('#app-nav a[href*="dashboard/mySubmissions"]')
        .filter({has: page.getByText(name, {exact: true})});
}

/** Ask for a password-reset email from the press's own page, signed out: the
 * control email of an address whose silence is read (PRINCIPLES A8). */
async function askForResetEmail(page, contextPath, email) {
    await page.goto(`/index.php/${contextPath}/login/lostPassword`);
    await page.getByLabel("Registered user's email").fill(email);
    await page.getByRole('button', {name: 'Reset Password'}).click();
    await expect(page.getByRole('main').getByRole('link', {name: 'Login', exact: true})).toBeVisible({timeout: 30_000});
}

/** `YYYY-MM-DD`, `days` days before today (the seed's `dateSubmitted`). */
function daysAgo(days) {
    const d = new Date(Date.now() - days * 86_400_000);
    return d.toISOString().slice(0, 10);
}

test.describe('Submissions dashboard — editorial (U23)', () => {
    test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(300_000));

    test('S1: land and walk the views', {tag: '@smoke'}, async ({page, ompApi}, testInfo) => {
        const tag = makeTag('s1', testInfo);
        const mg = `${tag}mg`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // One new monograph, one in copyediting, one in production, one
        // scheduled from production by a future date and one published
        // straight from copyediting (fn-s1).
        const seed = (title, extra = {}) =>
            ompApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: `${title}${tag}`, ...extra});
        const toProduction = ['skipExternalReview', 'sendToProduction'];
        await seed('walk');
        await seed('copy', {decisions: ['skipExternalReview']});
        await seed('prod', {decisions: toProduction});
        await seed('sched', {decisions: toProduction, published: true, datePublished: '2030-01-01'});
        await seed('pub', {published: true});

        // Landing: sign in on the press's login page: the editorial dashboard
        // opens in "Assigned to me", under the sidebar's "Editor Dashboard"
        // group, which has one entry per view with a count badge and "Start A
        // New Submission" as its last line (Rule 1).
        await page.goto(`/index.php/${tag}/login`);
        const login = new LoginPage(page);
        await login.signIn(mg, getPassword(mg));
        await page.waitForURL((url) => url.pathname.includes('/dashboard/editorial'), {
            waitUntil: 'commit',
        });
        const dash = new EditorialDashboardPage(page, tag);
        await dash.expectLanded(0);
        await expect(dash.menuGroupEntries()).toHaveText(
            [...MANAGER_VIEWS.map((name) => new RegExp(`^\\s*\\d+\\s*${name}\\s*$`)), whole('Start A New Submission')],
            {timeout: 30_000}
        );

        // "Loaded": the page's polite live region tells a screen reader
        // "Loaded" (Rule 5, fn-f); the word shows nowhere on the page: the
        // region is the one node holding it, clipped to nothing (the visible
        // heading above is the positive control for what the page shows).
        const loaded = liveRegionSaying(page, 'Loaded');
        await expect(loaded).toHaveCount(1, {timeout: 30_000});
        await expect(page.getByText('Loaded', {exact: true})).toHaveCount(1);
        await expect(loaded).toHaveCSS('position', 'absolute');
        await expect(loaded).toHaveCSS('clip', 'rect(0px, 0px, 0px, 0px)');
        await expect(loaded).toHaveCSS('width', '1px');
        await expect(dash.heading()).not.toHaveCSS('clip', 'rect(0px, 0px, 0px, 0px)');

        // The "Reviews overdue" badge is colored while it reads 0; every other
        // badge is plain, whatever it counts (Rule 1, fn-d).
        await dash.expectViewCount('Reviews overdue', 0);
        await expect(dash.viewBadge('Reviews overdue')).toHaveClass(ATTENTION);
        for (const name of MANAGER_VIEWS.filter((view) => view !== 'Reviews overdue')) {
            await expect(dash.viewBadge(name)).not.toHaveClass(ATTENTION);
        }

        // The table: the heading names the view with its count ("Published
        // (1)") over the six columns; a Stage cell names the stage in plain
        // text with a colored dot beside it (Rule 5).
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 1);
        for (const column of COLUMNS) {
            await expect(dash.columnHeader(column)).toBeVisible();
        }
        await expect(page.getByRole('columnheader')).toHaveCount(COLUMNS.length);
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);
        const active = dash.row(`walk${tag}`);
        await expect(dash.stageCell(active)).toHaveText(/^\s*Submission\s*$/);
        await expect(dash.stageDot(active)).toBeVisible();

        // The views: each entry opens the list under its own heading with its
        // count; badges carry the same numbers (Rules 1–2).
        const expectedCounts = new Map([
            ['Active submissions', 3],
            ['Needs editor', null], // which seeds count as editor-less is the seed's claim
            ['All in submission stage', 1],
            ['All in copyediting stage', 1],
            ['All in production stage', 1],
            ['Scheduled for publication', 1],
            ['Published', 1],
        ]);
        for (const name of MANAGER_VIEWS) {
            const pinned = expectedCounts.has(name) ? expectedCounts.get(name) : 0;
            const count = pinned === null ? await dash.readViewCount(name) : pinned;
            await dash.expectViewCount(name, count);
            await dash.openView(name);
            await dash.expectViewHeading(name, count);
            if (name === 'Published') {
                await expect(dash.row(`pub${tag}`)).toBeVisible();
                await expect(dash.row(`walk${tag}`)).toHaveCount(0);
            }
            if (name === 'Active submissions') {
                for (const title of [`walk${tag}`, `copy${tag}`, `prod${tag}`]) {
                    await expect(dash.row(title)).toBeVisible();
                }
                await expect(dash.row(`pub${tag}`)).toHaveCount(0);
                await expect(dash.row(`sched${tag}`)).toHaveCount(0);
            }
        }

        // Control: a view whose badge reads 0 shows a single "No Items" row
        // (Rule 5): "Declined" is the last one walked and holds nothing.
        await expect(dash.noItemsRow()).toBeVisible();
        await expect(dash.dataRows()).toHaveCount(1);

        // The stage views: the copyediting monograph's activity cell reads
        // "Copyedited Files Uploaded: {count}" (the number is read, not
        // pinned: fn-s1); the production one's is empty (Rules 9g, 9i).
        await dash.openView('All in copyediting stage');
        await dash.expectViewHeading('All in copyediting stage', 1);
        const copyRow = dash.row(`copy${tag}`);
        await expect(copyRow).toBeVisible();
        await expect(dash.stageCell(copyRow)).toHaveText(/^\s*Copyediting\s*$/);
        await expect(dash.activityCell(copyRow)).toHaveText(/^\s*Copyedited Files Uploaded: \d+\s*$/);
        await expect(dash.row(`prod${tag}`)).toHaveCount(0);
        await dash.openView('All in production stage');
        await dash.expectViewHeading('All in production stage', 1);
        const prodRow = dash.row(`prod${tag}`);
        await expect(prodRow).toBeVisible();
        await expect(dash.stageCell(prodRow)).toHaveText(/^\s*Production\s*$/);
        await expect(dash.activityCell(prodRow)).toHaveText(EMPTY);
        await expect(dash.row(`copy${tag}`)).toHaveCount(0);

        // "Published": the Stage cell reads "Published", the activity cell
        // still "Copyedited Files Uploaded: {count}" (Rule 9g).
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 1);
        const pubRow = dash.row(`pub${tag}`);
        await expect(dash.stageCell(pubRow)).toHaveText(/^\s*Published\s*$/);
        await expect(dash.activityCell(pubRow)).toHaveText(/^\s*Copyedited Files Uploaded: \d+\s*$/);

        // "Scheduled for publication": the Stage cell reads "Scheduled", and
        // the activity cell is empty (Rule 9i).
        await dash.openView('Scheduled for publication');
        await dash.expectViewHeading('Scheduled for publication', 1);
        const schedRow = dash.row(`sched${tag}`);
        await expect(dash.stageCell(schedRow)).toHaveText(/^\s*Scheduled\s*$/);
        await expect(dash.activityCell(schedRow)).toHaveText(EMPTY);
    });

    test('S2: scope by assignment', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s2', testInfo);
        const mg = `${tag}mg`;
        const se = `${tag}se`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                // The Series Editor holds Author and Reviewer too (fn-s2),
                // with no series assignment, so a submit auto-assigns nobody.
                user(se, 'Sana', 'Series', ['sectionEditor', 'author', 'externalReviewer']),
                user(`${tag}au`, 'Ada', 'Penn', ['author']),
            ],
        });
        // One monograph with the Series Editor assigned, one untouched, one
        // they submitted themselves, one they are on as a reviewer only. The
        // words typed below stand in no abstract.
        const abstract = 'A plain text.';
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: 'Listed study', abstract,
            participants: [{username: se, role: 'sectionEditor'}],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: 'Unassigned study', abstract,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: se, title: 'Authored study', abstract,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: 'Reviewed study', abstract,
            decisions: ['skipInternalReview'],
            reviewRounds: [{stage: 'external', reviewers: [{username: se, status: 'invited'}]}],
        });
        const OTHERS = ['Unassigned study', 'Authored study', 'Reviewed study'];

        // Every view: walked, each lists the assigned monograph at most; the
        // other three appear in none (the heading's count, and the badge's,
        // bound each absence; Rules 2–3). "All in review stage" is read by its
        // badge alone.
        const sePage = await (await asUser(se)).newPage();
        const seDash = new EditorialDashboardPage(sePage, tag);
        await seDash.goto();
        for (const name of SUB_EDITOR_VIEWS) {
            const count = ['Assigned to me', 'Active submissions', 'All in submission stage']
                .includes(name) ? 1 : 0;
            await seDash.expectViewCount(name, count);
            if (name === 'All in review stage') {
                continue;
            }
            await seDash.openView(name);
            await seDash.expectViewHeading(name, count);
            if (count) {
                await expect(seDash.row('Listed study')).toBeVisible();
            } else {
                await expect(seDash.noItemsRow()).toBeVisible();
            }
            for (const other of OTHERS) {
                await expect(seDash.row(other)).toHaveCount(0);
            }
        }
        await expect(seDash.viewLink('Needs editor')).toHaveCount(0);

        // The search box: on "Active submissions", the unassigned one, the one
        // they authored and the one they review are not found, while the
        // assigned one, typed in their place, is (Rule 6).
        await seDash.openView('Active submissions');
        await seDash.expectViewHeading('Active submissions', 1);
        for (const word of ['Unassigned', 'Authored', 'Reviewed']) {
            await seDash.typeSearch(word);
            await seDash.expectViewHeading('Active submissions', 0);
            await expect(seDash.noItemsRow()).toBeVisible();
            await seDash.typeSearch('Listed');
            await seDash.expectViewHeading('Active submissions', 1);
            await expect(seDash.row('Listed study')).toBeVisible();
        }

        // The submission they authored: their "My Submissions as Author"
        // sidebar group lists it, and not the unassigned one.
        const mySub = new MySubmissionsPage(sePage, tag);
        await mySub.unfoldAuthorGroup();
        await mySub.openAuthorGroupView('Active submissions');
        await mySub.expectViewHeading('Active submissions', 1);
        await expect(mySub.row('Authored study')).toBeVisible();
        await expect(mySub.row('Unassigned study')).toHaveCount(0);

        // Control: the Press Manager's "Active submissions" lists all four,
        // and their own "Assigned to me" none, being assigned to none.
        const mgPage = await (await asUser(mg)).newPage();
        const mgDash = new EditorialDashboardPage(mgPage, tag);
        await mgDash.goto();
        await mgDash.expectViewHeading('Assigned to me', 0);
        await expect(mgDash.noItemsRow()).toBeVisible();
        await mgDash.openView('Active submissions');
        await mgDash.expectViewHeading('Active submissions', 4);
        for (const title of ['Listed study', ...OTHERS]) {
            await expect(mgDash.row(title)).toBeVisible();
        }
    });

    test('S4: no search across the views', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s4', testInfo);
        const mg = `${tag}mg`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // The titles are the spec's own: no title or abstract holds a digit
        // but the number leg's (fn-s4; the seed tag carries digits, so it stays
        // out of them), and none but the declined one's holds "Declined".
        const abstract = 'A plain text without numbers.';
        const seed = (title, extra = {}) =>
            ompApi.createSubmission({
                tag, context: tag, submitter: `${tag}au`, title, abstract, ...extra,
            });
        await seed('Declined study', {decisions: ['initialDecline']});
        const lake = await seed('Lake survey');
        const n = String(lake.submissionId);
        const report = `Report number ${n} on lakes`;
        const code = `Code ${n}7 river notes`;
        await seed(report);
        await seed(code);
        await seed('Other study');

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 4);

        // The sidebar: no search box, while the same read of the whole page
        // finds the one above the list; its "Editor Dashboard" group holds the
        // views and "Start A New Submission" (Rule 7).
        await expect(dash.menuGroupEntries()).toHaveText(
            [...MANAGER_VIEWS.map((name) => new RegExp(`^\\s*\\d+\\s*${name}\\s*$`)), whole('Start A New Submission')],
            {timeout: 30_000}
        );
        await expect(page.locator('input[type="search"], input[type="text"]')).toHaveCount(1);
        await expect(dash.searchBox()).toBeVisible();
        await expect(dash.sideNav().locator('input')).toHaveCount(0);
        await expect(dash.sideNav().getByRole('searchbox')).toHaveCount(0);

        // A declined submission from "Active submissions": not found.
        await dash.typeSearch('Declined');
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.noItemsRow()).toBeVisible();

        // The same word on its own view: "Declined" opens with the box empty;
        // typed there, "Declined study" is listed, its Stage cell reading
        // "Declined".
        await dash.openView('Declined');
        await dash.expectViewHeading('Declined', 1);
        await expect(dash.searchBox()).toHaveValue('');
        await dash.typeSearch('Declined');
        await expect(page).toHaveURL(/searchPhrase=Declined/);
        await dash.expectViewHeading('Declined', 1);
        const declined = dash.row('Declined study');
        await expect(declined).toBeVisible();
        await expect(dash.stageCell(declined)).toHaveText(/^\s*Declined\s*$/);

        // A number: back on "Active submissions", {n} lists "Lake survey" and
        // the two titles holding the digits, "Code {n}7 …" included, and
        // "Other study" is gone (Rule 6); the box's X brings the view back.
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 4);
        await dash.typeSearch(n);
        await dash.expectViewHeading('Active submissions', 3);
        for (const title of ['Lake survey', report, code]) {
            await expect(dash.row(title)).toBeVisible();
        }
        await expect(dash.row('Other study')).toHaveCount(0);
        await dash.clearSearch();
        await dash.expectViewHeading('Active submissions', 4);
        await expect(dash.row('Other study')).toBeVisible();

        // Control: a word of an active title is found in the same box.
        await dash.typeSearch('survey');
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row('Lake survey')).toBeVisible();
    });

    test('S5: filter the list', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const mg = `${tag}mg`;
        const se = `${tag}se`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(se, 'Sana', 'Sedov', ['sectionEditor']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
            // The given's three sections, as a press's series; a press's
            // panel offers no series field (OMP1), so nothing here reads them.
            series: [
                {path: 'main', title: 'Main'},
                {path: 'archive', title: 'Archive', isInactive: true},
                {path: 'editorials', title: 'Editorials', editorRestricted: true},
            ],
            categories: [{path: 'catone', title: 'Cat One'}, {path: 'cattwo', title: 'Cat Two'}],
        });
        // The Series Editor on one new monograph, one in the inactive series,
        // and one in each category (fn-s5).
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `days${tag}`,
            participants: [{username: se, role: 'sectionEditor'}],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `other${tag}`, series: 'archive',
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `cone${tag}`, categories: ['catone'],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `ctwo${tag}`, categories: ['cattwo'],
        });
        const ALL = 4;

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', ALL);

        // "Filters": a side panel titled "Filters" with "Days since last
        // activity", "Clear Filters" and "Apply Filters" (Rule 8). At 30 the
        // panel closes, the fresh monographs drop out, the heading count
        // follows, and the filter's chip shows with "Clear Filters" beside it.
        const modal = await dash.openFilters();
        await expect(modal.getByRole('heading', {name: 'Filters'}).first()).toBeVisible();
        await expect(modal.getByText(DAYS_FILTER)).toBeVisible();
        await expect(panelClearFilters(dash)).toBeVisible();
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.noItemsRow()).toBeVisible();
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toBeVisible();
        await expect(dash.chips()).toHaveCount(1);
        await expect(dash.clearFiltersButton()).toBeVisible();

        // The days box and the slider's keys: the box shows the applied 30 and
        // takes no typing; Page Up, End and Home move the slider and the box
        // follows (Fields); "Close" leaves the applied 30 as it was.
        await dash.openFilters();
        const slider = dash.filtersModal().getByRole('slider');
        const expectDays = async (value) => {
            await expect(slider).toHaveAttribute('aria-valuenow', String(value));
            await expect(dash.daysBox()).toHaveText(whole(String(value)));
        };
        await expectDays(30);
        await dash.daysBox().click();
        await page.keyboard.type('9');
        await expectDays(30);
        await slider.press('PageUp');
        await expectDays(31);
        await slider.press('End');
        await expectDays(180);
        await slider.press('Home');
        await expectDays(0);
        await dash.closeFilters();
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.filterChip(`${DAYS_FILTER}:`)).toBeVisible();

        // "Clear Filters" restores the view.
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', ALL);
        await expect(dash.chips()).toHaveCount(0);

        // "Categories": tick "Cat One" and apply: the list narrows to the
        // monograph in that category, under its chip (Rule 8a).
        await dash.openFilters();
        await dash.filterCheckbox('Cat One').check();
        await dash.applyFilters();
        await expect(dash.filterChip('Categories: Cat One')).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`cone${tag}`)).toBeVisible();
        await expect(dash.row(`ctwo${tag}`)).toHaveCount(0);

        // Two values in one field: tick "Cat Two" as well: the monographs of
        // both, under two chips; the X on "Cat One" leaves the "Cat Two" chip
        // alone and the list narrows to its monograph (Rule 8a).
        await dash.openFilters();
        await expect(dash.filterCheckbox('Cat One')).toBeChecked();
        await expect(dash.filterCheckbox('Cat Two')).not.toBeChecked();
        await dash.filterCheckbox('Cat Two').check();
        await dash.applyFilters();
        await expect(dash.filterChipButton('Categories: Cat One')).toHaveCount(1);
        await expect(dash.filterChipButton('Categories: Cat Two')).toHaveCount(1);
        await expect(dash.chips()).toHaveCount(2);
        await dash.expectViewHeading('Active submissions', 2);
        await expect(dash.row(`cone${tag}`)).toBeVisible();
        await expect(dash.row(`ctwo${tag}`)).toBeVisible();
        await dash.filterChipButton('Categories: Cat One').click();
        await expect(dash.filterChipButton('Categories: Cat One')).toHaveCount(0);
        await expect(dash.filterChipButton('Categories: Cat Two')).toHaveCount(1);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`ctwo${tag}`)).toBeVisible();
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', ALL);
        await expect(dash.chips()).toHaveCount(0);

        // "Assigned To Editor": nothing is offered until something is typed;
        // the Series Editor's username brings them; their name typed in its
        // place, picked and applied: the list narrows to the monograph they
        // are assigned to, under the filter's chip (Fields).
        await dash.openFilters();
        await expect(editorField(dash)).toBeVisible();
        await editorField(dash).click();
        await expect(editorField(dash)).toBeFocused();
        await expect(dash.suggestOptions()).toHaveCount(0);
        const typeEditor = async (text) => {
            await editorField(dash).press('ControlOrMeta+a');
            await editorField(dash).pressSequentially(text, {delay: 25});
            await expect(dash.suggestOptions().filter({hasText: 'Sana Sedov'})).toHaveCount(1, {timeout: 30_000});
        };
        await typeEditor(se);
        await typeEditor('Sana');
        await expect(dash.suggestOptions()).toHaveCount(1);
        await dash.suggestOptions().click();
        await expect(chosenEditor(dash)).toHaveText([/Sana Sedov/]);
        await dash.applyFilters();
        const editorChip = `${EDITOR_FILTER}: Sana Sedov`;
        const expectEditorOnly = async (view = 'Active submissions') => {
            await expect(dash.filterChipButton(editorChip)).toHaveCount(1);
            await expect(dash.chips()).toHaveCount(1);
            await dash.expectViewHeading(view, 1);
            await expect(dash.row(`days${tag}`)).toBeVisible();
            await expect(dash.dataRows()).toHaveCount(1);
        };
        await expectEditorOnly();

        // A role's name, left typed: "Clear Filters", then the role's name in
        // the same field offers the Series Editor, no part of whose own name
        // reads it; the given name typed beside it holds the list to that one
        // person whatever else the install holds (every word must match);
        // nothing is picked, and "Apply Filters" chooses the first suggestion
        // (Fields).
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', ALL);
        await expect(dash.chips()).toHaveCount(0);
        await dash.openFilters();
        await expect(chosenEditor(dash)).toHaveCount(0);
        await editorField(dash).click();
        await typeEditor('Series Editor');
        await typeEditor('Sana Series Editor');
        await expect(dash.suggestOptions()).toHaveCount(1);
        await dash.applyFilters();
        await expectEditorOnly();

        // A chip's X: the Days filter at 30 on top empties the list; the Days
        // chip's X takes that chip alone, and the Series Editor's monograph is
        // listed again.
        await applyDaysFilter(dash);
        await expect(dash.chips()).toHaveCount(2);
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.noItemsRow()).toBeVisible();
        await dash.filterChipButton(DAYS_FILTER).click();
        await expect(dash.filterChipButton(DAYS_FILTER)).toHaveCount(0);
        await expectEditorOnly();

        // Switching views: "All in submission stage" opens under the same
        // chip, narrowed to the same monograph, and so does "Active
        // submissions" on return (Rule 8a).
        await dash.openView('All in submission stage');
        await expectEditorOnly('All in submission stage');
        await dash.openView('Active submissions');
        await expectEditorOnly();

        // The panel's own "Clear Filters" empties the field only: the panel
        // stays open, and the list behind it keeps its chip and its count
        // (Rule 8b).
        await dash.openFilters();
        await expect(chosenEditor(dash)).toHaveText([/Sana Sedov/]);
        await panelClearFilters(dash).click();
        await expect(chosenEditor(dash)).toHaveCount(0);
        await expect(editorField(dash)).toBeVisible();
        await expect(panelClearFilters(dash)).toBeVisible();
        await expect(dash.filterChip(editorChip)).toBeVisible();
        await expect(dash.headingBehindPanel()).toHaveText(whole('Active submissions (1)'));
        // "Close" keeps the applied filter, and "Filters" reopens with the
        // Series Editor chosen.
        await dash.closeFilters();
        await expectEditorOnly();
        await dash.openFilters();
        await expect(chosenEditor(dash)).toHaveText([/Sana Sedov/]);
        // Unapplied changes: the slider set to 30, then "Close": nothing asks,
        // the list stays under the editor's chip alone, and the panel reopens
        // with the slider not at 30 (Rule 8c).
        const dialogs = [];
        page.on('dialog', (d) => {
            dialogs.push(d.message());
            d.dismiss().catch(() => {});
        });
        await dash.setDaysSinceLastActivity(30);
        await dash.closeFilters();
        await expectEditorOnly();
        await expect(page).not.toHaveURL(/daysInactive=/);
        await dash.openFilters();
        await expect(chosenEditor(dash)).toHaveText([/Sana Sedov/]);
        await expectDays(0);
        expect(dialogs).toEqual([]);
        // The panel's "Clear Filters", then "Apply Filters": the chip goes and
        // the full view is back.
        await panelClearFilters(dash).click();
        await expect(chosenEditor(dash)).toHaveCount(0);
        await dash.applyFilters();
        await dash.expectViewHeading('Active submissions', ALL);
        await expect(dash.chips()).toHaveCount(0);
        await expect(dash.clearFiltersButton()).toHaveCount(0);

        // Control: a Series Editor's panel has no "Assigned To Editor" field,
        // while "Days since last activity" is there.
        const sePage = await (await asUser(se)).newPage();
        const seDash = new EditorialDashboardPage(sePage, tag);
        await seDash.goto();
        const seModal = await seDash.openFilters();
        await expect(seModal.getByText(DAYS_FILTER)).toBeVisible();
        await expect(seModal.getByText(EDITOR_FILTER)).toHaveCount(0);
        await expect(editorField(seDash)).toHaveCount(0);
    });

    test('S6: open a monograph in place', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s6', testInfo);
        const {submissionId} = await ompApi.createSubmission({
            tag, context: PK, submitter: 'author.alex', title: `open${tag}`,
            series: 'monographs',
        });

        const page = await (await asUser('editor.diana')).newPage();
        const dash = new EditorialDashboardPage(page, PK);
        await dash.goto();
        const row = await dash.findRowByTag(tag);
        await expect(page).toHaveURL(new RegExp(`searchPhrase=${tag}`));
        await expect(dash.dataRows()).toHaveCount(1);
        const urlBefore = page.url();

        // "View": the workflow opens as a panel over the list; the address
        // records which submission is open (Rule 11).
        const workflow = new WorkflowPage(page, PK);
        await workflow.openFromRow(row, submissionId);
        await dash.expectWorkflowOpen();
        await expect(page).toHaveURL(new RegExp(`workflowSubmissionId=${submissionId}\\b`));
        const urlOpen = page.url();

        // Reload: the recorded address reopens the panel on the same
        // monograph, its number in the panel's header.
        await page.goto(urlOpen);
        await dash.expectWorkflowOpen();
        await workflow.expectOpen(submissionId);
        await expect(page).toHaveURL(new RegExp(`workflowSubmissionId=${submissionId}\\b`));

        // Close: the list is back as it was left, reloaded (its submissions
        // fetch answers as the panel closes), at the address it had before.
        const reloaded = dash.listReload();
        await dash.closeWorkflow();
        expect((await reloaded).ok()).toBe(true);
        await expect(dash.row(tag)).toBeVisible();
        await expect(dash.dataRows()).toHaveCount(1);
        await expect(page).toHaveURL(urlBefore);

        // Control: reloading the address after closing brings the bare list,
        // no panel.
        await page.goto(page.url());
        await expect(dash.heading()).toBeVisible({timeout: 30_000});
        await expect(dash.row(tag)).toBeVisible();
        await expect(page.getByRole('heading', {name: /^Workflow:/})).toHaveCount(0);
        expect(page.url()).not.toContain('workflowSubmissionId');
    });

    test('S7: sort and page', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s7', testInfo);
        const mg = `${tag}mg`;
        const ROWS = 31; // one page of 30 plus one, for the paging leg (fn-s7)
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // Each monograph gets a submission day of its own (`dateSubmitted`),
        // so the view's default order (newest submission first) has no ties
        // and the third click's "default order" is one known list; the last
        // activity stays today, so every row reads 0 days (fn-s7). "ida" is
        // seeded first and "idc" last, so their IDs are the two ends; by
        // submission day "idb" leads, then "ida", the fillers, and "idc",
        // the oldest, alone on page 2 — an order neither ID sort gives. The
        // fillers are seeded in small concurrent batches (the worker's
        // server takes them one at a time either way; the batch only keeps
        // it from idling between seeds).
        const ids = new Map();
        const seed = async (key, days) => {
            const seeded = await ompApi.createSubmission({
                tag, context: tag, submitter: `${tag}au`, title: `Paged ${key}`, dateSubmitted: daysAgo(days),
            });
            ids.set(key, seeded.submissionId);
            return seeded;
        };
        const first = await seed(`ida${tag}`, 3);
        await seed(`idb${tag}`, 2);
        const fillers = Array.from({length: ROWS - 3}, (unused, i) => `fill${i}${tag}`);
        const BATCH = 4;
        for (let i = 0; i < fillers.length; i += BATCH) {
            await Promise.all(
                fillers.slice(i, i + BATCH).map((title, j) => seed(title, 4 + i + j))
            );
        }
        const last = await seed(`idc${tag}`, 4 + fillers.length);
        expect(last.submissionId).toBeGreaterThan(first.submissionId);
        const titles = [`ida${tag}`, `idb${tag}`, `idc${tag}`, ...fillers];
        const defaultFirstPage = [`idb${tag}`, `ida${tag}`, ...fillers];

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', ROWS);
        const firstDataRow = dash.firstDataRow();
        /** The page's rows as their seeded titles, top to bottom. */
        const order = () =>
            dash.dataRows().evaluateAll(
                (rows, all) => rows.map((r) => all.find((t) => r.innerText.includes(t)) || r.innerText),
                titles
            );
        /** Every row's "Days" cell (the third `td`: ID, Stage, Days, …). */
        const days = () =>
            dash.dataRows().evaluateAll((rows) => rows.map((r) => r.querySelectorAll('td')[2].innerText.trim()));
        const showing = page.getByText(/^\s*Showing \d+ to \d+ of \d+\s*$/);

        // The order on arrival, the default one the third click returns to.
        await expect(dash.dataRows()).toHaveCount(30);
        await expect.poll(order, {timeout: 30_000}).toEqual(defaultFirstPage);

        // "ID": the first click sorts descending — the highest ID rises to
        // the top and the address records the sort (Rules 4–5); the second
        // flips it to ascending, the address following.
        await dash.sortButton('ID').click();
        await expect(page).toHaveURL(/sortColumn=id/);
        await expect(page).toHaveURL(/sortDirection=descending/);
        await expect(firstDataRow).toContainText(`idc${tag}`);
        await dash.sortButton('ID').click();
        await expect(page).toHaveURL(/sortDirection=ascending/);
        await expect(firstDataRow).toContainText(`ida${tag}`);

        // A third click on "ID": the sort is off, and the address no longer
        // records it but keeps the view (the guard of the retired A5,
        // fn-a5); reloaded, the rows stand in the order read on arrival.
        await dash.sortButton('ID').click();
        await expect(page).not.toHaveURL(/sortColumn=|sortDirection=/);
        await expect(page).toHaveURL(/[?&]currentViewId=active(&|$)/);
        await expect(firstDataRow).toContainText(`idb${tag}`);
        await page.goto(page.url());
        await dash.expectViewHeading('Active submissions', ROWS);
        await expect(page).not.toHaveURL(/sortColumn=|sortDirection=/);
        await expect(dash.dataRows()).toHaveCount(30);
        await expect.poll(order, {timeout: 30_000}).toEqual(defaultFirstPage);

        // "Days", clicked twice: the address follows each click as it did for
        // "ID", descending, then ascending; every row reads 0 days, so the
        // order is not judged (fn-s7).
        await dash.sortButton('Days').click();
        await expect(page).toHaveURL(/sortColumn=lastActivity/);
        await expect(page).toHaveURL(/sortDirection=descending/);
        await dash.expectViewHeading('Active submissions', ROWS);
        await dash.sortButton('Days').click();
        await expect(page).toHaveURL(/sortColumn=lastActivity/);
        await expect(page).toHaveURL(/sortDirection=ascending/);
        await expect(dash.dataRows()).toHaveCount(30);
        await expect.poll(days, {timeout: 30_000}).toEqual(Array(30).fill('0'));

        // The sort on another view: "All in submission stage" opens at its own
        // address, which still records the sort by "Days", ascending; back on
        // "Active submissions", one more click on "Days" switches it off.
        const STAGE = 'All in submission stage';
        await dash.openView(STAGE);
        await dash.expectViewHeading(STAGE, ROWS);
        await expect(page).toHaveURL(/[?&]currentViewId=initial-review(&|$)/);
        await expect(page).toHaveURL(/sortColumn=lastActivity/);
        await expect(page).toHaveURL(/sortDirection=ascending/);
        await dash.openView('Active submissions');
        await expect(page).toHaveURL(/[?&]currentViewId=active(&|$)/);
        await expect(page).toHaveURL(/sortDirection=ascending/);
        await dash.sortButton('Days').click();
        await expect(page).not.toHaveURL(/sortColumn=|sortDirection=/);
        await expect.poll(order, {timeout: 30_000}).toEqual(defaultFirstPage);

        // Paging: pager controls sit under the list; page 2 reads "Showing 31
        // to 31 of 31", and the address does not record the page (Rules 4–5;
        // the sort above is the control for what the address does record).
        await expect(dash.pager()).toBeVisible();
        await expect(showing).toHaveText(/Showing 1 to 30 of 31/);
        const urlPage1 = page.url();
        const toPage2 = async () => {
            await dash.pagerPageButton(2).click();
            await expect(showing).toHaveText(/Showing 31 to 31 of 31/);
            await expect(dash.dataRows()).toHaveCount(1);
        };
        await toPage2();
        await expect(firstDataRow).toContainText(`idc${tag}`);
        await dash.expectViewHeading('Active submissions', ROWS);
        await expect(page).toHaveURL(urlPage1);

        // Sorting from page 2: "ID" clicked there puts the sort in the address
        // and stays on page 2, whose one row is now the lowest ID.
        await dash.sortButton('ID').click();
        await expect(page).toHaveURL(/sortColumn=id/);
        await expect(page).toHaveURL(/sortDirection=descending/);
        await expect(firstDataRow).toContainText(`ida${tag}`);
        await expect(showing).toHaveText(/Showing 31 to 31 of 31/);

        // Searching from page 2: the list starts at page 1.
        await dash.typeSearch('Paged');
        await expect(showing).toHaveText(/Showing 1 to 30 of 31/);
        await expect(dash.dataRows()).toHaveCount(30);
        await expect(page).toHaveURL(/searchPhrase=Paged/);
        await dash.clearSearch();
        await expect(page).not.toHaveURL(/searchPhrase=Paged/);
        await expect(dash.dataRows()).toHaveCount(30);

        // Another view from page 2 starts at page 1 too.
        await toPage2();
        await dash.openView(STAGE);
        await dash.expectViewHeading(STAGE, ROWS);
        await expect(showing).toHaveText(/Showing 1 to 30 of 31/);
        await expect(dash.dataRows()).toHaveCount(30);
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', ROWS);

        // Control: the rows stand by ID, highest first, with the address
        // recording the sort, and reloaded: the whole first page comes back in
        // the same order ("idc" first, "ida" on page 2); no two monographs
        // share a submission date (A16).
        await expect(page).toHaveURL(/sortColumn=id/);
        await expect(page).toHaveURL(/sortDirection=descending/);
        const byIdDescending = [`idc${tag}`, ...[...fillers].sort((a, b) => ids.get(b) - ids.get(a)), `idb${tag}`];
        await expect.poll(order, {timeout: 30_000}).toEqual(byIdDescending);
        await page.goto(page.url());
        await dash.expectViewHeading('Active submissions', ROWS);
        await expect(page).toHaveURL(/sortColumn=id/);
        await expect(page).toHaveURL(/sortDirection=descending/);
        await expect.poll(order, {timeout: 30_000}).toEqual(byIdDescending);
    });

    test('S8: triage a new monograph', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s8', testInfo);
        const mg = `${tag}mg`;
        const rc = `${tag}rc`;
        const fc = `${tag}fc`;
        // No Series Editor holds a series assignment (fn-s8).
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(`${tag}se`, 'Sana', 'Sedov', ['sectionEditor']),
                user(rc, 'Remy', 'Recommender', ['sectionEditor']),
                user(fc, 'Fern', 'Fundco', ['funding']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        const FRESH = 'Fresh study';
        const RECOMMENDED = 'Recommended study';
        const ASSISTED = 'Assisted study';
        const seed = (title, participants) =>
            ompApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title, participants});
        await seed(FRESH, []);
        await seed(RECOMMENDED, [{username: rc, role: 'sectionEditor', recommendOnly: true}]);
        await seed(ASSISTED, [{username: fc, role: 'funding'}]);

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();

        // Only a recommending editor, or only an assistant: all three list
        // under "All in submission stage", and each activity cell offers
        // "Assign Editor" (Rule 9d).
        const STAGE = 'All in submission stage';
        await dash.openView(STAGE);
        await dash.expectViewHeading(STAGE, 3);
        for (const title of [FRESH, RECOMMENDED, ASSISTED]) {
            await expect(dash.assignEditorButton(dash.row(title))).toBeVisible();
        }

        // "Needs editor": "Fresh study" and "Assisted study" list there, and
        // "Recommended study" does not (Rules 2, 9d).
        await dash.expectViewCount('Needs editor', 2);
        await dash.openView('Needs editor');
        await dash.expectViewHeading('Needs editor', 2);
        const fresh = dash.row(FRESH);
        await expect(fresh).toBeVisible();
        await expect(dash.row(ASSISTED)).toBeVisible();
        await expect(dash.row(RECOMMENDED)).toHaveCount(0);

        // "Assign Editor": pressed on "Fresh study", the "Assign Participant"
        // window opens; a Series Editor is assigned through it and confirmed.
        // The list of people follows the role only once "Search" is pressed.
        // The mark on the open document would go with a reload.
        await page.evaluate(() => { window.u23NoReload = true; });
        await dash.assignEditorButton(fresh).click();
        const dlg = topModal(page);
        await expect(dlg.getByText('Assign Participant').first()).toBeVisible({timeout: 30_000});
        await expect(dlg.getByRole('heading', {name: 'Locate a User'})).toBeVisible({timeout: 30_000});
        await waitForLegacyFormSettled(page, dlg);
        await dlg.getByRole('combobox').first().selectOption({label: 'Series editor'});
        await dlg.getByRole('textbox', {name: 'Search User By Name'}).fill('Sedov');
        await dlg.getByRole('button', {name: 'Search', exact: true}).click();
        await waitForJQueryIdle(page);
        const person = dlg.getByRole('row').filter({hasText: 'Sana Sedov'});
        await expect(person).toHaveCount(1, {timeout: 30_000});
        await person.getByRole('radio').check();
        await expect(person.getByRole('radio')).toBeChecked();
        await dlg.getByRole('button', {name: 'OK', exact: true}).click();

        // Back on the list: without a reload, "Fresh study" has left "Needs
        // editor", whose heading reads "Needs editor (1)" and whose badge has
        // moved with it (Rule 13).
        await expect(fresh).toHaveCount(0, {timeout: 30_000});
        await dash.expectViewHeading('Needs editor', 1);
        await expect(dash.row(ASSISTED)).toBeVisible();
        await dash.expectViewCount('Needs editor', 1);
        expect(await page.evaluate(() => window.u23NoReload === true)).toBe(true);

        // The assigned row: on "All in submission stage", "Fresh study"'s
        // button is gone and its activity cell is empty, while the other two
        // keep theirs (the control for the read).
        await dash.openView(STAGE);
        await dash.expectViewHeading(STAGE, 3);
        await expect(fresh).toBeVisible();
        await expect(dash.viewButton(fresh)).toBeVisible();
        await expect(dash.activityCell(fresh)).toHaveText(EMPTY);
        await expect(dash.assignEditorButton(fresh)).toHaveCount(0);
        await expect(dash.assignEditorButton(dash.row(RECOMMENDED))).toBeVisible();
        await expect(dash.assignEditorButton(dash.row(ASSISTED))).toBeVisible();

        // Control: "Fresh study" still lists under "Active submissions" too.
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);
        await expect(fresh).toBeVisible();
    });

    test('S9: review activity at a glance', async ({asUser, ompApi, browser, baseURL}, testInfo) => {
        testInfo.setTimeout(420_000); // the longest walk of the suite: four accounts, two more browsers
        const tag = makeTag('s9', testInfo);
        const mg = `${tag}mg`;
        const au = `${tag}au`;
        const [r1, r2, r3, r4, r5, r6] = ['ra', 'rb', 'rc', 'rd', 're', 'rf'].map((key) => `${tag}${key}`);
        // The Funding Coordinator: a throwaway account in the press's default
        // group of that name, an assistant group with the review stages.
        const fc = `${tag}fc`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(au, 'Ada', 'Author', ['author']),
                user(r1, 'Rita', 'Rana', ['externalReviewer']),
                user(r2, 'Rein', 'Remo', ['externalReviewer']),
                user(r3, 'Dana', 'Dekl', ['externalReviewer']),
                user(r4, 'Cora', 'Canc', ['externalReviewer']),
                user(r5, 'Olga', 'Ovreq', ['externalReviewer']),
                user(r6, 'Otto', 'Ovrev', ['externalReviewer']),
                user(fc, 'Fern', 'Fundco', ['funding']),
            ],
        });
        // The seven monographs in review (fn-s9), the first six in their first
        // round of External Review.
        const BARE = 'Bare study';
        const PENDING = 'Pending study';
        const REVISE = 'Revise study';
        const RESUBMIT = 'Resubmit study';
        const ACCEPTED = 'Accepted study';
        const OVERDUE = 'Overdue study';
        const SECOND = 'Second round study';
        const seed = (title, {after = [], reviewers = null, participants} = {}) =>
            ompApi.createSubmission({
                tag, context: tag, submitter: au, title, abstract: 'A plain text.',
                decisions: ['skipInternalReview', ...after],
                ...(reviewers ? {reviewRounds: [{stage: 'external', reviewers}]} : {}),
                ...(participants ? {participants} : {}),
            });
        const funding = [{username: fc, role: 'funding'}];
        await seed(BARE);
        const pendingSeed = await seed(PENDING, {
            reviewers: [
                {username: r1, status: 'invited'},
                {username: r2, status: 'invited'},
                {username: r3, status: 'declined'},
            ],
            participants: funding,
        });
        await seed(REVISE, {after: ['requestRevisions']});
        await seed(RESUBMIT, {after: ['resubmit'], reviewers: [{username: r2, status: 'invited'}]});
        await seed(ACCEPTED, {reviewers: [{username: r4, status: 'accepted'}], participants: funding});
        await seed(OVERDUE, {reviewers: [{username: r5, status: 'invited'}, {username: r6, status: 'accepted'}]});
        await seed(SECOND, {after: ['newExternalReviewRound'], reviewers: [{username: r1, status: 'completed'}]});
        const ALL = 7;

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        /** Load "Active submissions" afresh, after another account acted. */
        const relist = async () => {
            await dash.gotoView('active');
            await dash.expectViewHeading('Active submissions', ALL);
        };
        /** Open another view, and come back with this. */
        const backToActive = async () => {
            await dash.openView('Active submissions');
            await dash.expectViewHeading('Active submissions', ALL);
        };
        const rowOf = (title) => dash.row(title);
        await relist();

        // No reviewers yet: "Bare study"'s cell offers "Assign Reviewers";
        // pressed, the Add Reviewer window opens; close it (Rule 9e).
        const bare = rowOf(BARE);
        await expect(dash.assignReviewersButton(bare)).toBeVisible();
        await expect(allIndicators(bare)).toHaveCount(0);
        await dash.assignReviewersButton(bare).click();
        const addModal = topModal(page);
        await expect(addModal.getByRole('heading', {name: 'Add Reviewer'}).first()).toBeVisible({timeout: 30_000});
        await expect(addModal.getByRole('heading', {name: 'Locate a Reviewer'})).toBeVisible({timeout: 30_000});
        await waitForLegacyFormSettled(page, addModal);
        await addModal.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(page.getByRole('heading', {name: 'Locate a Reviewer'})).toHaveCount(0, {timeout: 30_000});

        // The Stage cell names the stage and the round (Rule 5).
        await expect(dash.stageCell(bare)).toHaveText(whole('External Review (Round 1)'));
        await expect(dash.stageCell(rowOf(SECOND))).toHaveText(whole('External Review (Round 2)'));

        // Two requests out: "Pending study"'s cell shows two countdown
        // indicators and an icon for the declined reviewer (Rule 10), and the
        // monograph lists under "Awaiting reviews", where "Bare study", with
        // nobody asked, does not.
        const pending = rowOf(PENDING);
        const awaiting = dash.activityIndicator(pending, AWAITING);
        await expect(awaiting).toHaveCount(2);
        const declined = dash.activityIndicator(pending, DECLINED_REQUEST);
        await expect(declined).toHaveCount(1);
        await expect(allIndicators(pending)).toHaveCount(3);
        for (const ring of [awaiting.first(), awaiting.last()]) {
            await expect(dash.indicatorRingDays(ring)).toHaveText(RING);
            await expect(dash.indicatorIcon(ring)).toHaveCount(0);
        }
        await expect(dash.indicatorIcon(declined)).toHaveCount(1);
        await expect(dash.indicatorRingDays(declined)).toHaveCount(0);
        await dash.openView('Awaiting reviews');
        await expect(pending).toBeVisible();
        await expect(bare).toHaveCount(0);
        await backToActive();

        // A popover: it names the reviewer and reads the request's status,
        // with its three buttons; the review type stands there as a pair of
        // icons, and pressed shows its name in a small box (Rule 10).
        let popover = await dash.openActivityPopoverFor(pending, AWAITING, 'Rita Rana', {count: 2});
        await expect(popover).toContainText('Awaiting Response from the reviewer');
        await dash.expectPopoverActions(popover, ['Edit Due Date', 'View details', 'Unassign']);
        const typeName = page.getByText(REVIEW_TYPE, {exact: true}).filter({visible: true});
        const shownType = typeName.and(page.locator('.uppercase'));
        await expect(shownType).toHaveCount(0);
        await popover.getByRole('button', {name: REVIEW_TYPE}).click();
        await expect(shownType).toHaveCount(1);
        await dash.heading().click();
        await expect(shownType).toHaveCount(0);
        await dash.closeActivityPopover(pending);

        // The declined reviewer's popover.
        await declined.click();
        popover = dash.activityPopover(pending);
        await expect(popover).toContainText(/Review Request declined on \d{4}-\d{2}-\d{2}/);
        await expect(popover).toContainText('Dana Dekl');
        await dash.expectPopoverActions(popover, ['Resend Review Request', 'View details', 'Cancel Reviewer']);

        // "View details": the "Review Details: {title}" window opens; closed,
        // the list refreshes.
        await popover.getByRole('button', {name: 'View details', exact: true}).click();
        await closeWindowAndRelist(dash, await expectReviewDetails(page, PENDING));
        await expect(dash.activityIndicator(pending, AWAITING)).toHaveCount(2);
        await dash.closeActivityPopover(pending);

        // Reviewer: one of the two accepts the request, in their own wizard.
        const reviewerPage = await (await asUser(r2)).newPage();
        await acceptReviewRequest(reviewerPage, tag, pendingSeed.submissionId);

        // The accepted request: still a countdown ring, whose popover reads
        // "Ongoing review - request accepted" (the open requests are down to
        // one, the control for the change).
        await relist();
        const accepted = dash.activityIndicator(pending, ONGOING);
        await expect(accepted).toHaveCount(1);
        await expect(awaiting).toHaveCount(1);
        await expect(dash.indicatorRingDays(accepted)).toHaveText(RING);
        await expect(dash.indicatorIcon(accepted)).toHaveCount(0);
        await accepted.click();
        await expect(popover).toContainText('Ongoing review - request accepted');
        await expect(popover).toContainText('Rein Remo');
        await dash.expectPopoverActions(popover, ['Edit Due Date', 'View details', 'Cancel Reviewer']);
        await dash.closeActivityPopover(pending);

        // Reviewer: the same reviewer submits their review.
        await completeReviewAsReviewer(reviewerPage, tag, pendingSeed.submissionId, `Review comment ${tag}`);
        await reviewerPage.close();

        // The completed review: an icon, whose popover reads "Review completed
        // on {date}", on a press without a recommendation, with "View unread
        // recommendation"; pressed, read and closed, the popover offers "View
        // recommendation" in its place (Rule 10).
        await relist();
        const done = dash.activityIndicator(pending, COMPLETED);
        await expect(done).toHaveCount(1);
        await expect(dash.indicatorIcon(done)).toHaveCount(1);
        await expect(dash.indicatorRingDays(done)).toHaveCount(0);
        await expect(accepted).toHaveCount(0);
        await done.click();
        await expect(popover).toContainText(/Review completed on \d{4}-\d{2}-\d{2}/);
        await expect(popover).toContainText(/The review was completed on \d{4}-\d{2}-\d{2}/);
        await expect(popover).toContainText('Rein Remo');
        await expect(popover).not.toContainText('with the following recommendation');
        await dash.expectPopoverActions(popover, ['View unread recommendation']);
        await popover.getByRole('button', {name: 'View unread recommendation', exact: true}).click();
        const review = await expectReviewDetails(page, PENDING);
        await expect(review).toContainText(`Review comment ${tag}`);
        await closeWindowAndRelist(dash, review);
        await dash.closeActivityPopover(pending);
        await done.click();
        await dash.expectPopoverActions(popover, ['View recommendation']);
        await dash.closeActivityPopover(pending);

        // "Reviews submitted": "Pending study" now lists there too; "Second
        // round study", whose only submitted review is its first round's, does
        // not (Rule 2).
        await dash.openView('Reviews submitted');
        await dash.expectViewHeading('Reviews submitted', 1);
        await expect(pending).toBeVisible();
        await expect(rowOf(SECOND)).toHaveCount(0);
        await dash.expectViewCount('Reviews submitted', 1);
        await backToActive();

        // Revisions asked (Rule 9e).
        const reviseCell = dash.activityCell(rowOf(REVISE));
        const resubmitCell = dash.activityCell(rowOf(RESUBMIT));
        await expect(reviseCell).toContainText('Revisions requested from author');
        await expect(resubmitCell).toContainText(
            'Revisions requested from the author to be taken to a new review round'
        );

        // Author: signed in as the author of both, each opened from My
        // Submissions; "Upload revisions" on its review stage takes one
        // revised file, and the round's "Revisions Uploaded" list holds it.
        const authorPage = await (await asUser(au)).newPage();
        const authorList = new MySubmissionsPage(authorPage, tag);
        const authorWorkflow = new WorkflowPage(authorPage, tag);
        for (const [title, fileName] of [[REVISE, 'revise-revised.txt'], [RESUBMIT, 'resubmit-revised.txt']]) {
            await authorList.goto();
            const authorRow = authorList.row(title);
            await expect(authorRow).toBeVisible({timeout: 30_000});
            await authorWorkflow.openFromRow(authorRow);
            const authorPanel = workflowModal(authorPage);
            const uploadRevisions = actionsRegion(authorPanel)
                .getByRole('button', {name: 'Upload revisions', exact: true});
            await expect(uploadRevisions).toBeVisible({timeout: 30_000});
            await uploadRevisions.click();
            await completeUploadWizard(authorPage, fileName);
            await expect(
                authorPanel
                    .getByRole('table', {name: 'Revisions Uploaded', exact: true})
                    .getByRole('row')
                    .filter({hasText: fileName})
            ).toHaveCount(1, {timeout: 30_000});
            await authorWorkflow.close();
        }
        await authorPage.close();

        // Revisions delivered: the two sentences, the request ones gone.
        await relist();
        await expect(reviseCell).toContainText('Revisions submitted');
        await expect(reviseCell).not.toContainText('Revisions requested');
        await expect(reviseCell).not.toContainText('New review round to be created');
        await expect(resubmitCell).toContainText('Revisions submitted');
        await expect(resubmitCell).toContainText('New review round to be created');
        await expect(resubmitCell).not.toContainText('Revisions requested');

        // "Author revisions submitted": "Revise study" is listed and "Resubmit
        // study" is not; "Needs reviews" and "Awaiting reviews" both list
        // "Resubmit study", whose reviewer has not answered (Rule 2).
        await dash.openView('Author revisions submitted');
        await dash.expectViewHeading('Author revisions submitted', 1);
        await expect(rowOf(REVISE)).toBeVisible();
        await expect(rowOf(RESUBMIT)).toHaveCount(0);
        for (const view of ['Needs reviews', 'Awaiting reviews']) {
            await dash.openView(view);
            await expect(rowOf(RESUBMIT)).toBeVisible();
        }
        await backToActive();

        // A cancelled reviewer: on "Accepted study", the ring's popover offers
        // "Cancel Reviewer"; the window the Reviewers panel opens for it
        // cancels the reviewer; back on the list, an icon whose popover reads
        // "Review request cancelled by editor" with "Reinstate Reviewer" as
        // its only action, and that opens the Reviewers panel's window, closed
        // unsent. The cell's sentence above the icon is A20's.
        const acceptedRow = rowOf(ACCEPTED);
        const acceptedPopover = dash.activityPopover(acceptedRow);
        const ongoing = dash.activityIndicator(acceptedRow, ONGOING);
        await expect(dash.indicatorRingDays(ongoing)).toHaveText(RING);
        await expect(dash.indicatorIcon(ongoing)).toHaveCount(0);
        await ongoing.click();
        await expect(acceptedPopover).toContainText('Ongoing review - request accepted');
        await expect(acceptedPopover).toContainText('Cora Canc');
        await acceptedPopover.getByRole('button', {name: 'Cancel Reviewer', exact: true}).click();
        const cancelWindow = page.getByRole('dialog').filter({has: page.locator('form#unassignReviewerForm')});
        await expect(cancelWindow.getByRole('heading', {name: 'Cancel Reviewer'}).first()).toBeVisible({timeout: 30_000});
        await waitForLegacyFormSettled(page, cancelWindow);
        await expect(
            cancelWindow.frameLocator('iframe[id^="personalMessage"]').locator('body')
        ).toContainText(/\w/, {timeout: 30_000});
        const relisted = dash.listReload();
        await cancelWindow.getByRole('button', {name: 'Cancel Reviewer', exact: true}).click();
        await expect(cancelWindow).toHaveCount(0, {timeout: 30_000});
        await relisted;
        await dash.closeActivityPopover(acceptedRow);
        const cancelled = dash.activityIndicator(acceptedRow, CANCELLED_REQUEST);
        await expect(cancelled).toHaveCount(1, {timeout: 30_000});
        await expect(ongoing).toHaveCount(0);
        await expect(dash.indicatorIcon(cancelled)).toHaveCount(1);
        await expect(dash.indicatorRingDays(cancelled)).toHaveCount(0);
        await cancelled.click();
        await expect(acceptedPopover).toContainText('Review request cancelled by editor');
        await expect(acceptedPopover).toContainText('Cora Canc');
        await dash.expectPopoverActions(acceptedPopover, ['Reinstate Reviewer']);
        await acceptedPopover.getByRole('button', {name: 'Reinstate Reviewer', exact: true}).click();
        const reinstateWindow = page.getByRole('dialog').filter({has: page.locator('form#reinstateReviewerForm')});
        await expect(
            reinstateWindow.getByRole('heading', {name: 'Reinstate Reviewer'}).first()
        ).toBeVisible({timeout: 30_000});
        await waitForLegacyFormSettled(page, reinstateWindow);
        await closeWindowAndRelist(dash, reinstateWindow);
        await dash.closeActivityPopover(acceptedRow);
        await expect(cancelled).toHaveCount(1);

        // Funding Coordinator: on "Assigned to me", the declined and the
        // cancelled reviewer's icons open the popovers the Press Manager gets
        // (Rule 10); nothing is pressed in them.
        const fcPage = await (await asUser(fc)).newPage();
        const fcDash = new EditorialDashboardPage(fcPage, tag);
        await fcDash.goto();
        await fcDash.expectViewHeading('Assigned to me', 2);
        const fcPending = fcDash.row(PENDING);
        const fcDeclined = fcDash.activityIndicator(fcPending, DECLINED_REQUEST);
        await expect(fcDeclined).toHaveCount(1);
        await expect(fcDash.indicatorIcon(fcDeclined)).toHaveCount(1);
        await fcDeclined.click();
        await expect(fcDash.activityPopover(fcPending)).toContainText(/Review Request declined on \d{4}-\d{2}-\d{2}/);
        await expect(fcDash.activityPopover(fcPending)).toContainText('Dana Dekl');
        await fcDash.expectPopoverActions(
            fcDash.activityPopover(fcPending), ['Resend Review Request', 'View details', 'Cancel Reviewer']
        );
        await fcDash.closeActivityPopover(fcPending);
        const fcAccepted = fcDash.row(ACCEPTED);
        const fcCancelled = fcDash.activityIndicator(fcAccepted, CANCELLED_REQUEST);
        await expect(fcCancelled).toHaveCount(1);
        await expect(fcDash.indicatorIcon(fcCancelled)).toHaveCount(1);
        await fcCancelled.click();
        await expect(fcDash.activityPopover(fcAccepted)).toContainText('Review request cancelled by editor');
        await expect(fcDash.activityPopover(fcAccepted)).toContainText('Cora Canc');
        await fcDash.expectPopoverActions(fcDash.activityPopover(fcAccepted), ['Reinstate Reviewer']);
        await fcDash.closeActivityPopover(fcAccepted);
        await fcPage.close();

        // Due tomorrow: on "Overdue study", the unanswered request's "Response
        // Due Date" set to the site's tomorrow: the ring reads 1.
        const overdueRow = rowOf(OVERDUE);
        const overduePopover = dash.activityPopover(overdueRow);
        const request = dash.activityIndicator(overdueRow, AWAITING);
        await expect(request).toHaveCount(1);
        await expect(allIndicators(overdueRow)).toHaveCount(2);
        await request.click();
        await expect(overduePopover).toContainText('Olga Ovreq');
        await editDueDates(dash, overdueRow, [['responseDueDate', siteDay(1)]]);
        await expect(dash.indicatorRingDays(request)).toHaveText(whole('1'));
        await expect(dash.indicatorOverdueColor(request)).toHaveCount(0);

        // From other time zones: the Press Manager in two more browsers, 14
        // hours ahead of the site and 11 behind it, reads 1 on the same ring
        // (each browser's own zone is read back, the control that it took).
        const managerState = await page.context().storageState();
        for (const timezoneId of ['Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
            const zoned = await browser.newContext({baseURL, storageState: managerState, timezoneId});
            const zonedPage = await zoned.newPage();
            const zonedDash = new EditorialDashboardPage(zonedPage, tag);
            await zonedDash.gotoView('active');
            expect(
                await zonedPage.evaluate(() => Intl.DateTimeFormat().resolvedOptions().timeZone)
            ).toBe(timezoneId);
            await zonedDash.expectViewHeading('Active submissions', ALL);
            const zonedRequest = zonedDash.activityIndicator(zonedDash.row(OVERDUE), AWAITING);
            await expect(zonedDash.indicatorRingDays(zonedRequest)).toHaveText(whole('1'));
            await zoned.close();
        }

        // A request due today: still an ordinary ring, reading 0, and its
        // popover counts 0 days; "Reviews overdue" lists the monograph
        // already (Rules 2, 10).
        await request.click();
        await editDueDates(dash, overdueRow, [['responseDueDate', siteDay(0)]]);
        await expect(dash.indicatorRingDays(request)).toHaveText(whole('0'));
        await expect(dash.indicatorOverdueColor(request)).toHaveCount(0);
        await request.click();
        await expect(overduePopover).toContainText(/Awaiting response in 0 days on \d{4}-\d{2}-\d{2}/);
        await dash.closeActivityPopover(overdueRow);
        await dash.openView('Reviews overdue');
        await dash.expectViewHeading('Reviews overdue', 1);
        await expect(overdueRow).toBeVisible();
        const badgeColor = await dash.viewBadge('Reviews overdue')
            .evaluate((badge) => getComputedStyle(badge).backgroundColor);
        await backToActive();

        // A request overdue: the ring turns the color of the "Reviews overdue"
        // badge, and its popover reads "Review Request overdue by {days} days".
        await request.click();
        await editDueDates(dash, overdueRow, [['responseDueDate', siteDay(-1)]]);
        const lateRequest = dash.activityIndicator(overdueRow, /Review Request overdue by/);
        await expect(lateRequest).toHaveCount(1);
        await expect(request).toHaveCount(0);
        await expect(dash.indicatorOverdueRing(lateRequest)).toHaveCSS('stroke', badgeColor);
        await expect(dash.indicatorOverdueDisc(lateRequest)).toHaveCount(0);
        await lateRequest.click();
        await expect(overduePopover).toContainText(/Review Request overdue by \d+ days/);
        await expect(overduePopover).toContainText('Olga Ovreq');
        await dash.expectPopoverActions(overduePopover, ['Edit Due Date', 'View details', 'Unassign']);
        await dash.closeActivityPopover(overdueRow);

        // A review due today: the accepted reviewer's ring, both dates set to
        // the site's today, turns into a disc filled with that color, reading
        // 0, and its popover reads "Review overdue by 0 days".
        const underway = dash.activityIndicator(overdueRow, ONGOING);
        await expect(dash.indicatorRingDays(underway)).toHaveText(RING);
        await expect(dash.indicatorOverdueColor(underway)).toHaveCount(0);
        await underway.click();
        await expect(overduePopover).toContainText('Ongoing review - request accepted');
        await expect(overduePopover).toContainText('Otto Ovrev');
        const moveBothDates = (days) => editDueDates(dash, overdueRow, [
            ['responseDueDate', siteDay(days)],
            ['reviewDueDate', siteDay(days)],
        ]);
        await moveBothDates(0);
        const lateReview = dash.activityIndicator(overdueRow, /Review overdue by/);
        await expect(lateReview).toHaveCount(1);
        await expect(underway).toHaveCount(0);
        await expect(dash.indicatorRingDays(lateReview)).toHaveText(whole('0'));
        await expect(dash.indicatorOverdueDisc(lateReview)).toHaveCSS('fill', badgeColor);
        await expect(dash.indicatorOverdueRing(lateReview)).toHaveCount(0);
        await lateReview.click();
        await expect(overduePopover).toContainText('Review overdue by 0 days');

        // A review overdue: both dates set to yesterday: the disc keeps the
        // color, its days inside.
        await moveBothDates(-1);
        await expect(dash.indicatorRingDays(lateReview)).toHaveText(/^\s*-?1\s*$/);
        await expect(dash.indicatorOverdueDisc(lateReview)).toHaveCSS('fill', badgeColor);
        await lateReview.click();
        await expect(overduePopover).toContainText(/Review overdue by [1-9]\d* days/);
        await expect(overduePopover).toContainText('Otto Ovrev');
        await dash.expectPopoverActions(overduePopover, ['Edit Due Date', 'View details', 'Cancel Reviewer']);
        await dash.closeActivityPopover(overdueRow);

        // "Reviews overdue": "Overdue study" is listed, and nothing else.
        await dash.openView('Reviews overdue');
        await dash.expectViewHeading('Reviews overdue', 1);
        await expect(overdueRow).toBeVisible();
        await backToActive();

        // Control: on "Pending study", the other reviewer's indicator is still
        // a countdown ring whose popover reads "Awaiting Response…".
        await expect(awaiting).toHaveCount(1);
        await expect(dash.indicatorRingDays(awaiting)).toHaveText(RING);
        await expect(dash.indicatorIcon(awaiting)).toHaveCount(0);
        await awaiting.click();
        await expect(popover).toContainText('Awaiting Response from the reviewer');
        await expect(popover).toContainText('Rita Rana');
        await dash.closeActivityPopover(pending);
    });

    test('S10: the conflict row', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s10', testInfo);
        const ma = `${tag}ma`;
        await ompApi.createContext({
            tag,
            users: [
                // The combo account holds Manager, Author and Reviewer (fn-s10).
                user(ma, 'Mona', 'Managerauthor', ['manager', 'author', 'externalReviewer']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // Their own monograph and a draft of their own; another author's as
        // the control row; and two of that author's in review, one with the
        // combo account invited, one whose request they refused.
        await ompApi.createSubmission({
            tag, context: tag, submitter: ma, title: `own${tag}`,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: ma, title: `draft${tag}`, submitted: false,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `oth${tag}`,
        });
        for (const [title, status] of [['revd', 'invited'], ['refused', 'declined']]) {
            await ompApi.createSubmission({
                tag, context: tag, submitter: `${tag}au`, title: `${title}${tag}`,
                decisions: ['skipInternalReview'],
                reviewRounds: [{stage: 'external', reviewers: [{username: ma, status}]}],
            });
        }

        const page = await (await asUser(ma)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.gotoView('active');
        await dash.expectViewHeading('Active submissions', 5);

        // Their own submission's row: the author's notice in the activity
        // cell and no button at all (Rule 9a; the notice's fixed role wording
        // is A3's and is not asserted).
        const own = dash.row(`own${tag}`);
        await expect(dash.activityCell(own)).toContainText('You cannot access this submission');
        await expect(dash.activityCell(own)).toContainText('since you are the author');
        await expect(dash.activityCell(own)).toContainText('go to "My Submissions"');
        await expect(own.getByRole('button')).toHaveCount(0);

        // The submission they review: a notice that sends them to "Review
        // Assignments", and no button either.
        const revd = dash.row(`revd${tag}`);
        await expect(dash.activityCell(revd)).toContainText('You cannot access this submission');
        await expect(dash.activityCell(revd)).toContainText('Review Assignments');
        await expect(dash.activityCell(revd)).not.toContainText('My Submissions');
        await expect(revd.getByRole('button')).toHaveCount(0);

        // The request they refused: no notice, and the row keeps its "View".
        const refused = dash.row(`refused${tag}`);
        await expect(dash.viewButton(refused)).toBeVisible();
        await expect(refused).not.toContainText('You cannot access this submission');

        // Control: the other submission's row keeps its "View", and its
        // "Assign Editor".
        const oth = dash.row(`oth${tag}`);
        await expect(dash.viewButton(oth)).toBeVisible();
        await expect(dash.assignEditorButton(oth)).toBeVisible();

        // Their own incomplete submission: the author's notice and no button;
        // in selection mode the row has a checkbox, and, ticked and
        // confirmed, the submission is deleted.
        const draft = dash.row(`draft${tag}`);
        await expect(dash.activityCell(draft)).toContainText('go to "My Submissions"');
        await expect(draft.getByRole('button')).toHaveCount(0);
        await dash.enterBulkDeleteSelection();
        await expect(dash.rowCheckbox(draft)).toBeVisible();
        await dash.expectNoCheckbox(own);
        await dash.checkRowCheckbox(draft);
        await dash.openBulkDeleteConfirm();
        expect((await dash.confirmBulkDelete()).ok()).toBe(true);
        await expect(draft).toHaveCount(0, {timeout: 30_000});
        await dash.expectViewHeading('Active submissions', 4);
        await expect(own).toBeVisible();

        // "My Submissions as Author": that sidebar group lists the same
        // submission; the other author's stays out of it, the control.
        const mySub = new MySubmissionsPage(page, tag);
        await expect(mySub.menuGroupLink()).toBeVisible();
        const authorActive = authorViewLink(page, 'Active submissions');
        if (!(await authorActive.isVisible())) {
            await mySub.menuGroupLink().click();
        }
        await authorActive.click();
        await expect(page).toHaveURL(/\/dashboard\/mySubmissions/, {timeout: 30_000});
        await mySub.expectViewHeading('Active submissions', 1);
        await expect(mySub.row(`own${tag}`)).toBeVisible();
        await expect(mySub.viewButton(mySub.row(`own${tag}`))).toBeVisible();
        await expect(mySub.row(`oth${tag}`)).toHaveCount(0);
    });

    test("S11: declined out of editors' sight", async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s11', testInfo);
        const mg = `${tag}mg`;
        const se = `${tag}se`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(se, 'Sana', 'Series', ['sectionEditor']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // The Series Editor on two active monographs, one of them declined on
        // screen below; beside them one declined on External Review and one on
        // Internal Review (fn-s11).
        const DECLINED = 'Declined study';
        const OPEN = 'Open study';
        const EXTERNAL = 'Review declined study';
        const INTERNAL = 'Internal declined study';
        const participants = [{username: se, role: 'sectionEditor'}];
        const {submissionId} = await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: DECLINED, participants,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: OPEN, participants,
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: EXTERNAL, decisions: ['skipInternalReview', 'decline'],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: INTERNAL, decisions: ['sendInternalReview', 'decline'],
        });
        /** "Declined study"'s row: two other titles end in the same words. */
        const declinedRow = (dash) => dash.row(DECLINED).filter({hasNotText: /Review declined|Internal declined/});

        // Press Manager: "View" on the row, the address noted, and the
        // monograph declined from its stage inside the panel (the decision's
        // own page belongs to the stage features).
        const mgPage = await (await asUser(mg)).newPage();
        const mgDash = new EditorialDashboardPage(mgPage, tag);
        const mgWorkflow = new WorkflowPage(mgPage, tag);
        await mgDash.goto();
        await mgDash.expectViewCount('Declined', 2);
        await mgDash.openView('Active submissions');
        await mgDash.expectViewHeading('Active submissions', 2);
        await mgWorkflow.openFromRow(mgDash.row(DECLINED), submissionId);
        await mgDash.expectWorkflowOpen();
        await expect(mgPage).toHaveURL(new RegExp(`workflowSubmissionId=${submissionId}\\b`));
        const address = mgPage.url();
        await mgDash.workflowDialog().getByRole('button', {name: 'Decline Submission', exact: true}).click();
        await expect(
            mgPage.getByRole('heading', {level: 1, name: /^Decline Submission/})
        ).toBeVisible({timeout: 30_000});
        await walkDecisionWizard(mgPage);

        // "View Submission Summary": the dashboard is back with the panel
        // open, and behind it the heading total and the "Declined" badge
        // already count the decision (Rule 13); close the panel.
        await mgPage.getByRole('link', {name: 'View Submission Summary'}).click();
        await mgWorkflow.expectOpen(submissionId);
        await expect(mgDash.headingBehindPanel()).toHaveText(whole('Active submissions (1)'), {timeout: 30_000});
        await mgDash.expectViewCount('Declined', 3);
        await mgDash.closeWorkflow();
        await mgDash.expectViewHeading('Active submissions', 1);
        await expect(mgDash.row(OPEN)).toBeVisible();

        // "Declined": the row is listed with its Stage cell reading
        // "Declined", its activity cell naming the stage, and "View" (Rule 9b).
        await mgDash.openView('Declined');
        await mgDash.expectViewHeading('Declined', 3);
        const row = declinedRow(mgDash);
        await expect(row).toHaveCount(1);
        await expect(mgDash.stageCell(row)).toHaveText(/^\s*Declined\s*$/);
        await expect(mgDash.activityCell(row)).toHaveText(/^\s*Declined during the Submission stage\.\s*$/);
        await expect(mgDash.viewButton(row)).toBeVisible();

        // Declined on a review stage: each names its own, and keeps "View".
        for (const [title, stage] of [[EXTERNAL, 'External Review'], [INTERNAL, 'Internal Review']]) {
            await expect(mgDash.activityCell(mgDash.row(title))).toHaveText(whole(`Declined during the ${stage} stage.`));
            await expect(mgDash.viewButton(mgDash.row(title))).toBeVisible();
        }

        // Series Editor: "Assigned to me" and "Active submissions" list "Open
        // study" and no longer "Declined study"; no "Needs editor" entry (that
        // no view of theirs lists the declined one is A1's, not judged here).
        const sePage = await (await asUser(se)).newPage();
        const seDash = new EditorialDashboardPage(sePage, tag);
        await seDash.goto();
        for (const name of ['Assigned to me', 'Active submissions']) {
            await seDash.openView(name);
            await seDash.expectViewHeading(name, 1);
            await expect(seDash.row(OPEN)).toBeVisible();
            await expect(seDash.row(DECLINED)).toHaveCount(0);
        }
        await expect(seDash.viewLink('Needs editor')).toHaveCount(0);

        // Its address, for the Series Editor: the panel opens on "Declined
        // study" (Rule 7).
        await sePage.goto(address);
        const seWorkflow = new WorkflowPage(sePage, tag);
        await seWorkflow.expectOpen(submissionId);
        await seDash.expectWorkflowOpen();
        await expect(seWorkflow.titleLine()).toContainText(DECLINED);

        // Deleted inside the panel: on "Declined", "View" on the row, its
        // stage's "Delete" confirmed: the panel closes on the refreshed list,
        // from which the row is gone, and the badge and the heading total
        // follow without a reload (Rule 13).
        await mgPage.evaluate(() => { window.u23NoReload = true; });
        await mgWorkflow.openFromRow(row, submissionId);
        await mgWorkflow.deleteSubmission({confirm: true});
        await expect(mgDash.workflowDialog()).toHaveCount(0);
        await expect(row).toHaveCount(0);
        await mgDash.expectViewHeading('Declined', 2);
        await expect(mgDash.row(EXTERNAL)).toBeVisible();
        await expect(mgDash.row(INTERNAL)).toBeVisible();
        await mgDash.expectViewCount('Declined', 2);
        expect(await mgPage.evaluate(() => window.u23NoReload === true)).toBe(true);

        // Control: the Press Manager's own group offers "Declined" and "Needs
        // editor".
        await expect(mgDash.viewLink('Declined')).toBeVisible();
        await expect(mgDash.viewLink('Needs editor')).toBeVisible();
    });

    test('S12: bulk-delete incomplete monographs', async ({page: anonymousPage, asUser, ompApi, pkpMail}, testInfo) => {
        const tag = makeTag('s12', testInfo);
        const mg = `${tag}mg`;
        const se = `${tag}se`;
        const aa = `${tag}aa`;
        const ab = `${tag}ab`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(se, 'Sana', 'Series', ['sectionEditor']),
                user(aa, 'Ada', 'Author', ['author']),
                user(ab, 'Bea', 'Author', ['author']),
            ],
        });
        const seed = (submitter, title, extra = {}) =>
            ompApi.createSubmission({tag, context: tag, submitter, title, abstract: 'A plain text.', ...extra});
        await seed(aa, 'Draft one', {submitted: false});
        await seed(ab, 'Draft two', {submitted: false});
        await seed(aa, 'Whole study');
        const mailsBefore = {aa: await pkpMail.count({to: `${aa}@mail.test`}), ab: await pkpMail.count({to: `${ab}@mail.test`})};

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);

        // The incomplete rows: each has its Stage cell reading "Incomplete",
        // offers "Complete submission" (A2: offered, never pressed) and has no
        // "View"; the submitted row has "View" (Rule 9c).
        const rowA = dash.row('Draft one');
        const rowB = dash.row('Draft two');
        const submitted = dash.row('Whole study');
        for (const row of [rowA, rowB]) {
            await expect(dash.stageCell(row)).toHaveText(/^\s*Incomplete\s*$/);
            await expect(dash.completeSubmissionButton(row)).toBeVisible();
            await expect(dash.viewButton(row)).toHaveCount(0);
        }
        await expect(dash.stageCell(submitted)).toHaveText(/^\s*Submission\s*$/);
        await expect(dash.viewButton(submitted)).toBeVisible();
        await expect(dash.completeSubmissionButton(submitted)).toHaveCount(0);

        // "More Actions" › "Delete Incomplete Submissions": selection mode, a
        // checkbox on the two incomplete rows only, "Delete Incomplete
        // Submissions" and "Cancel" above, the delete button disabled until a
        // row is ticked (Rule 12).
        await expect(await dash.openMoreActions()).toBeEnabled();
        await dash.bulkDeleteMenuItem().click();
        await expect(dash.bulkDeleteButton()).toBeVisible({timeout: 30_000});
        await expect(dash.rowCheckbox(rowA)).toBeVisible();
        await expect(dash.rowCheckbox(rowB)).toBeVisible();
        await dash.expectNoCheckbox(submitted);
        await expect(dash.selectionCancelButton()).toBeVisible();
        await expect(dash.bulkDeleteButton()).toBeDisabled();

        /** Selection mode is over, and the three are listed: nothing deleted. */
        const expectNothingDeleted = async () => {
            await dash.expectViewHeading('Active submissions', 3);
            await dash.expectSelectionModeOff(submitted);
            await expect(dash.selectionCancelButton()).toHaveCount(0);
            await expect(rowA).toBeVisible();
            await expect(rowB).toBeVisible();
        };

        // "Cancel" above the list: nothing is deleted. The tick it keeps is
        // *My Submissions*' A9; the reload drops it.
        await dash.checkRowCheckbox(rowA);
        await expect(dash.bulkDeleteButton()).toBeEnabled();
        await dash.selectionCancelButton().click();
        await expectNothingDeleted();
        await page.goto(page.url());
        await expectNothingDeleted();

        // "Cancel" in the dialog: the same.
        await dash.enterBulkDeleteSelection();
        await dash.expectRowTicked(rowA, false);
        await dash.checkRowCheckbox(rowA);
        const dialog = await dash.openBulkDeleteConfirm();
        await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await expectNothingDeleted();

        // A view switch in selection mode: with one row ticked, "Published"
        // opens with neither button above the list; back on "Active
        // submissions" no checkbox shows, and both drafts are still listed.
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await dash.expectRowTicked(rowA);
        await expect(dash.selectionCancelButton()).toBeVisible();
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 0);
        await expect(dash.noItemsRow()).toBeVisible();
        await expect(dash.moreActionsButton()).toBeVisible();
        await expect(dash.bulkDeleteButton()).toHaveCount(0);
        await expect(dash.selectionCancelButton()).toHaveCount(0);
        await dash.openView('Active submissions');
        await expectNothingDeleted();

        // A new search in selection mode: with one row ticked, Draft typed
        // into the box lists the two drafts with no checkbox, and neither
        // button shows above them.
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await dash.expectRowTicked(rowA);
        await dash.typeSearch('Draft');
        await dash.expectViewHeading('Active submissions', 2);
        await expect(submitted).toHaveCount(0);
        await dash.expectSelectionModeOff(rowA);
        await expect(rowB).toBeVisible();
        await expect(dash.selectionCancelButton()).toHaveCount(0);
        await dash.clearSearch();
        await expectNothingDeleted();

        // Delete: both ticked, the dialog reads its sentence, and "Confirm"
        // takes both rows; the heading total drops with them and the badges
        // follow, without a reload (Rules 12–13).
        await page.evaluate(() => { window.u23NoReload = true; });
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await dash.checkRowCheckbox(rowB);
        await expect(await dash.openBulkDeleteConfirm()).toContainText(BULK_DELETE_CONFIRM);
        expect((await dash.confirmBulkDelete()).ok()).toBe(true);
        await expect(rowA).toHaveCount(0, {timeout: 30_000});
        await expect(rowB).toHaveCount(0);
        await expect(submitted).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await dash.expectViewCount('Active submissions', 1);
        await dash.expectViewCount('All in submission stage', 1);
        expect(await page.evaluate(() => window.u23NoReload === true)).toBe(true);

        // "More Actions" afterwards: with no incomplete row left on the page,
        // the entry is grayed out (it was enabled above, the control).
        await expect(await dash.openMoreActions()).toBeDisabled();
        await dash.closeMoreActions();

        // The author's own list: signed in as one of the drafts' authors, My
        // Submissions no longer lists it, while their submitted monograph is
        // there.
        const aaPage = await (await asUser(aa)).newPage();
        const mySub = new MySubmissionsPage(aaPage, tag);
        await mySub.goto();
        await mySub.openView('Incomplete submissions');
        await mySub.expectViewHeading('Incomplete submissions', 0);
        await expect(mySub.emptyState()).toBeVisible();
        await mySub.openView('Active submissions');
        await mySub.expectViewHeading('Active submissions', 1);
        await expect(mySub.row('Whole study')).toBeVisible();
        await expect(mySub.row('Draft one')).toHaveCount(0);

        // No email about the deletion arrived: after a reset email asked for
        // to that author's address has come, it is the only new one there,
        // and the other author's mailbox holds nothing new (Side effects).
        await askForResetEmail(anonymousPage, tag, `${aa}@mail.test`);
        await pkpMail.find({to: `${aa}@mail.test`, subject: 'Password Reset Confirmation'});
        expect(await pkpMail.count({to: `${aa}@mail.test`})).toBe(mailsBefore.aa + 1);
        expect(await pkpMail.count({to: `${ab}@mail.test`})).toBe(mailsBefore.ab);

        // Control: a Series Editor's dashboard shows no "More Actions" button
        // at all, beside the controls it has.
        const sePage = await (await asUser(se)).newPage();
        const seDash = new EditorialDashboardPage(sePage, tag);
        await seDash.goto();
        await seDash.expectViewHeading('Assigned to me', 0);
        await expect(seDash.filtersButton()).toBeVisible();
        await expect(seDash.searchBox()).toBeVisible();
        await expect(seDash.moreActionsButton()).toHaveCount(0);
    });

    test('S14: one review view, two review stages', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s14', testInfo);
        const mg = `${tag}mg`;
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        // One monograph in Internal Review, another in External Review, no
        // reviewers on either round (fn-s14).
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `int${tag}`,
            decisions: ['sendInternalReview'],
        });
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: `ext${tag}`,
            decisions: ['skipInternalReview'],
        });

        const page = await (await asUser(mg)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();

        // "All in review stage" spans both review stages (Rule 2 /
        // scenario 14) — one entry, both monographs.
        await dash.expectViewCount('All in review stage', 2);
        await dash.openView('All in review stage');
        await dash.expectViewHeading('All in review stage', 2);
        const internal = dash.row(`int${tag}`);
        const external = dash.row(`ext${tag}`);
        await expect(internal).toBeVisible();
        await expect(external).toBeVisible();

        // The Stage cells: the internal one's names its stage and round,
        // "Internal Review (Round 1)", and the external one's "External
        // Review (Round 1)" (Rule 5).
        await expect(dash.stageCell(internal)).toHaveText(/^\s*Internal Review \(Round 1\)\s*$/);
        await expect(dash.stageCell(external)).toHaveText(/^\s*External Review \(Round 1\)\s*$/);

        // The internal one's activity cell offers "Assign Reviewers", like
        // the external one's (Rule 9e).
        await expect(dash.assignReviewersButton(internal)).toBeVisible();
        await expect(dash.assignReviewersButton(external)).toBeVisible();

        // Control: the sidebar offers no separate entry for either review
        // stage, while the neighboring entries render.
        await expect(dash.viewLink('All in review stage')).toBeVisible();
        await expect(dash.viewLink('All in copyediting stage')).toBeVisible();
        for (const absent of ['All in internal review stage', 'All in external review stage',
            'Internal Review', 'External Review', 'All in peer review']) {
            await expect(dash.viewLink(absent)).toHaveCount(0);
        }
        await expect(dash.sideNav().locator('a[href*="dashboard/editorial"]')
            .filter({hasText: /review stage/i})).toHaveCount(1);
    });

    test('S16: refused at the address', async ({asUser}) => {
        // The address: a signed-in Author-only account types the editorial
        // dashboard's address: the access-denied page shows (Actors row 1;
        // fn-s16).
        const authorPage = await (await asUser('author.alex')).newPage();
        await authorPage.goto(`/index.php/${PK}/dashboard/editorial`);
        await expect(authorPage.getByText(ACCESS_DENIED)).toBeVisible({timeout: 30_000});
        await expect(authorPage.getByRole('heading', {name: /^Assigned to me/})).toHaveCount(0);
        await expect(authorPage.locator('#app-nav')).toHaveCount(0);

        // Control: a Press Manager at the same address opens the dashboard.
        const managerPage = await (await asUser('manager.maya')).newPage();
        const dash = new EditorialDashboardPage(managerPage, PK);
        await dash.goto();
        await dash.expectViewHeading('Assigned to me');
        await expect(dash.menuGroupLink()).toBeVisible();
        await expect(managerPage.getByText(ACCESS_DENIED)).toHaveCount(0);
    });

    test('S17: a review confirmed, with and without a minimum', async ({asUser, ompApi}, testInfo) => {
        const MINIMUM_SENTENCE =
            'Minimum required number of reviews have been confirmed. A decision is needed.';
        const ALL_CONFIRMED_SENTENCE = 'All reviews are confirmed and a decision is needed.';
        const DONE = 'Done study';
        const THANKED = 'Thanked study';
        const WAITING = 'Waiting study';
        const REFUSED = 'Refused study';
        // Three scratch presses, one at the install default of "Minimum
        // Confirmed Reviews Required" (no `review` key), one at 1 and one at
        // 2; each holds "Done study" in external review, its single reviewer's
        // review submitted, and one or no further monograph of its own (fn-s17).
        const seedPress = async (suffix, minimum, more) => {
            const tag = makeTag(`s17${suffix}`, testInfo);
            const mg = `${tag}mg`;
            const first = `${tag}rv`;
            const second = `${tag}rw`;
            await ompApi.createContext({
                tag,
                ...(minimum ? {review: {numReviewsPerSubmission: minimum}} : {}),
                users: [
                    user(mg, 'Mira', 'Manager', ['manager']),
                    user(`${tag}au`, 'Ada', 'Author', ['author']),
                    user(first, 'Rita', 'Rana', ['externalReviewer']),
                    user(second, 'Rein', 'Remo', ['externalReviewer']),
                ],
            });
            const inReview = (title, reviewers) => ompApi.createSubmission({
                tag, context: tag, submitter: `${tag}au`, title,
                decisions: ['skipInternalReview'],
                reviewRounds: [{stage: 'external', reviewers}],
            });
            await inReview(DONE, [{username: first, status: 'completed'}]);
            await more(inReview, first, second);
            const page = await (await asUser(mg)).newPage();
            return {tag, page, dash: new EditorialDashboardPage(page, tag)};
        };
        const atDefault = await seedPress('d', 0, (inReview, first) =>
            inReview(THANKED, [{username: first, status: 'completed'}]));
        const withOne = await seedPress('m', 1, (inReview, first, second) =>
            inReview(WAITING, [{username: first, status: 'completed'}, {username: second, status: 'invited'}]));
        const withTwo = await seedPress('t', 2, (inReview, first) =>
            inReview(REFUSED, [{username: first, status: 'declined'}]));

        /** The row's cell holds this many indicators and no sentence: its text
         * is the indicators' own names (Rule 9e). */
        const expectIndicatorsAlone = async (dash, title, status) => {
            const row = dash.row(title);
            await expect(dash.activityIndicator(row, status)).toHaveCount(1);
            await expect(allIndicators(row)).toHaveCount(1);
            await expect(dash.activityCellButtons(row)).toHaveCount(1);
            await expect(dash.activityCell(row)).not.toContainText(/decision is needed|reviews (are|have been) confirmed/i);
        };

        /**
         * Confirm a row's submitted review from its popover: "View unread
         * recommendation" opens the "Review Details: {title}" window; its
         * "Confirm" confirms and closes it, and the list refreshes.
         */
        const confirmFromRow = async ({page, dash}, title) => {
            const row = dash.row(title);
            await dash.activityIndicator(row, COMPLETED).click();
            const popover = dash.activityPopover(row);
            await popover.getByRole('button', {name: 'View unread recommendation', exact: true}).click();
            const win = await expectReviewDetails(page, title);
            const reloaded = dash.listReload();
            await confirmReview(page, win);
            expect((await reloaded).ok()).toBe(true);
            await dash.closeActivityPopover(row);
        };

        /** The confirmed (or thanked) review's popover (the confirmed row of
         * the Rule 10 table); the completed one is gone. */
        const expectConfirmedPopover = async ({dash}, title) => {
            const row = dash.row(title);
            const confirmed = dash.activityIndicator(row, CONFIRMED);
            await expect(confirmed).toHaveCount(1, {timeout: 30_000});
            await expect(dash.activityIndicator(row, COMPLETED)).toHaveCount(0);
            await confirmed.click();
            const popover = dash.activityPopover(row);
            await expect(popover).toContainText('Review was confirmed by editor');
            await expect(popover).toContainText('Rita Rana');
            await dash.expectPopoverActions(popover, ['View recommendation']);
            await dash.closeActivityPopover(row);
        };

        const openActive = async ({dash}) => {
            await dash.openView('Active submissions');
            await dash.expectViewHeading('Active submissions', 2);
        };

        // Before: on each press "Done study"'s cell shows the reviewer's
        // indicator alone, and it lists under "Reviews submitted"; on the
        // presses set to 1 and to 2 under "Needs reviews" too.
        for (const [press, submitted] of [[atDefault, 2], [withOne, 2], [withTwo, 1]]) {
            const {dash} = press;
            await dash.goto();
            await dash.openView('Reviews submitted');
            await dash.expectViewHeading('Reviews submitted', submitted);
            await expect(dash.row(DONE)).toBeVisible();
            await expectIndicatorsAlone(dash, DONE, COMPLETED);
        }
        for (const {dash} of [withOne, withTwo]) {
            await dash.openView('Needs reviews');
            await dash.expectViewHeading('Needs reviews', 2);
            await expect(dash.row(DONE)).toBeVisible();
        }

        // Press Manager confirms, on the press set to 1; the confirmed
        // review's popover; and, with a minimum set, the cell's sentence.
        await openActive(withOne);
        await confirmFromRow(withOne, DONE);
        await expectConfirmedPopover(withOne, DONE);
        const minCell = withOne.dash.activityCell(withOne.dash.row(DONE));
        await expect(minCell).toContainText(MINIMUM_SENTENCE);
        await expect(minCell).not.toContainText(ALL_CONFIRMED_SENTENCE);

        // A reviewer still outstanding: "Waiting study"'s submitted review
        // confirmed the same way gives the same sentence, though the other
        // request is unanswered (that ring, read before and after).
        const waitingRow = withOne.dash.row(WAITING);
        const waitingCell = withOne.dash.activityCell(waitingRow);
        await expect(withOne.dash.activityIndicator(waitingRow, AWAITING)).toHaveCount(1);
        await expect(waitingCell).not.toContainText('decision is needed');
        await confirmFromRow(withOne, WAITING);
        await expectConfirmedPopover(withOne, WAITING);
        await expect(waitingCell).toContainText(MINIMUM_SENTENCE);
        await expect(withOne.dash.activityIndicator(waitingRow, AWAITING)).toHaveCount(1);

        // Below the minimum: on the press set to 2, the same confirmation (its
        // popover the control that it took) leaves the indicator alone, and
        // the monograph still under "Needs reviews"; "Refused study"'s cell
        // shows the declined reviewer's icon alone.
        await openActive(withTwo);
        await confirmFromRow(withTwo, DONE);
        await expectConfirmedPopover(withTwo, DONE);
        await expectIndicatorsAlone(withTwo.dash, DONE, CONFIRMED);
        await expectIndicatorsAlone(withTwo.dash, REFUSED, DECLINED_REQUEST);
        await expect(
            withTwo.dash.indicatorIcon(withTwo.dash.activityIndicator(withTwo.dash.row(REFUSED), DECLINED_REQUEST))
        ).toHaveCount(1);
        await withTwo.dash.openView('Needs reviews');
        await expect(withTwo.dash.row(DONE)).toBeVisible();

        // At the default: the same confirmation ends with the all-confirmed
        // sentence.
        await openActive(atDefault);
        await confirmFromRow(atDefault, DONE);
        await expectConfirmedPopover(atDefault, DONE);
        const defaultCell = atDefault.dash.activityCell(atDefault.dash.row(DONE));
        await expect(defaultCell).toContainText(ALL_CONFIRMED_SENTENCE);
        await expect(defaultCell).not.toContainText(MINIMUM_SENTENCE);

        // Thanked by a decision: "View" on "Thanked study"'s row, "Request
        // Revisions" with no new round recorded through every step, its
        // "Notify Reviewers" email sent; "View Submission Summary" brings the
        // dashboard back with the panel open; closed, the row reads "Revisions
        // requested from author" and the reviewer's popover "Review was
        // confirmed by editor" (its completed review, read first, the control).
        const {page, dash} = atDefault;
        const thankedRow = dash.row(THANKED);
        await expect(dash.activityIndicator(thankedRow, COMPLETED)).toHaveCount(1);
        const workflow = new WorkflowPage(page, atDefault.tag);
        await workflow.openFromRow(thankedRow);
        await dash.expectWorkflowOpen();
        await requestRevisions(page, workflowModal(page), {newRound: false});
        await page.getByRole('link', {name: 'View Submission Summary'}).click();
        await dash.expectWorkflowOpen();
        await dash.closeWorkflow();
        await dash.expectViewHeading('Active submissions', 2);
        await expect(dash.activityCell(thankedRow)).toContainText('Revisions requested from author');
        await expectConfirmedPopover(atDefault, THANKED);

        // Control: on the press set to 1, "Needs reviews" no longer lists
        // "Done study" once its review is confirmed, while "Reviews submitted"
        // still does.
        await withOne.dash.openView('Needs reviews');
        await withOne.dash.expectViewHeading('Needs reviews');
        await expect(withOne.dash.row(DONE)).toHaveCount(0);
        await withOne.dash.openView('Reviews submitted');
        await expect(withOne.dash.row(DONE)).toBeVisible();
    });

    test('S18: recommending editors on board', async ({asUser, ompApi}, testInfo) => {
        testInfo.setTimeout(420_000); // four decision pages between four accounts' reads
        const tag = makeTag('s18', testInfo);
        const mg = `${tag}mg`;
        const de = `${tag}de`;
        const rc = `${tag}rc`;
        const rd = `${tag}rd`;
        const rv = `${tag}rv`;
        // A Press Manager assigned to nothing, and three Series Editors
        // holding no series assignment, so a submit auto-assigns nobody: one
        // who decides and two who may only recommend (fn-s18).
        await ompApi.createContext({
            tag,
            users: [
                user(mg, 'Mira', 'Manager', ['manager']),
                user(de, 'Dora', 'Decider', ['sectionEditor']),
                user(rc, 'Remy', 'Recommender', ['sectionEditor']),
                user(rd, 'Rosa', 'Recsecond', ['sectionEditor']),
                user(rv, 'Rita', 'Rana', ['externalReviewer']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        const BARE = 'Recommend bare study';
        const PENDING = 'Recommend pending study';
        const decider = {username: de, role: 'sectionEditor'};
        const recommender = (username) => ({username, role: 'sectionEditor', recommendOnly: true});
        await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: BARE,
            decisions: ['skipInternalReview'],
            participants: [decider, recommender(rc)],
        });
        const {submissionId} = await ompApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: PENDING,
            decisions: ['skipInternalReview'],
            participants: [decider, recommender(rc), recommender(rd)],
            reviewRounds: [{stage: 'external', reviewers: [{username: rv, status: 'invited'}]}],
        });

        const open = async (username) => {
            const page = await (await asUser(username)).newPage();
            return {page, dash: new EditorialDashboardPage(page, tag), workflow: new WorkflowPage(page, tag)};
        };
        /** Load the account's list afresh: its own assignments, or, for the
         * Press Manager, "Active submissions". */
        const relist = async ({dash}, viewId = 'assigned-to-me') => {
            await dash.gotoView(viewId);
            await dash.expectViewHeading(viewId === 'active' ? 'Active submissions' : 'Assigned to me');
            await expect(dash.row(PENDING)).toBeVisible();
        };
        const SENTENCE = {
            one: 'An editorial recommendation has been received',
            all: 'All editorial recommendations have been received, and a decision is required.',
            yours: 'Recommendation has been made by you.',
            revisions: 'Revisions requested from author',
        };
        /** The cell reads the sentence and holds no button: no "Assign
         * Reviewers", no indicator. */
        const expectSentenceAlone = async (dash, title, sentence) => {
            const row = dash.row(title);
            await expect(dash.activityCell(row)).toHaveText(whole(sentence));
            await expect(dash.activityCellButtons(row)).toHaveCount(0);
            await expect(dash.viewButton(row)).toBeVisible();
        };
        /** Open "Recommend pending study" from the list with "View", act in
         * the panel, and come back to the list. */
        const actOnPending = async (person, act) => {
            await person.workflow.openFromRow(person.dash.row(PENDING), submissionId);
            await person.dash.expectWorkflowOpen();
            await act(person.page, workflowModal(person.page));
            await relist(person);
        };

        // The recommending editor: "Recommend bare study"'s cell offers
        // "Assign Reviewers", and "Recommend pending study"'s shows the
        // reviewer's countdown ring (Rule 9f, read as 9e).
        const first = await open(rc);
        await relist(first);
        await first.dash.expectViewHeading('Assigned to me', 2);
        await expect(first.dash.assignReviewersButton(first.dash.row(BARE))).toBeVisible();
        await expect(first.dash.activityCell(first.dash.row(BARE))).not.toContainText(RECOMMENDING);
        const firstPending = first.dash.row(PENDING);
        const ring = first.dash.activityIndicator(firstPending, AWAITING);
        await expect(ring).toHaveCount(1);
        await expect(first.dash.activityCellButtons(firstPending)).toHaveCount(1);
        await expect(first.dash.indicatorRingDays(ring)).toHaveText(RING);
        await expect(first.dash.indicatorIcon(ring)).toHaveCount(0);
        await expect(first.dash.activityCell(firstPending)).not.toContainText(RECOMMENDING);
        await ring.click();
        await expect(first.dash.activityPopover(firstPending)).toContainText('Awaiting Response from the reviewer');
        await expect(first.dash.activityPopover(firstPending)).toContainText('Rita Rana');
        await first.dash.closeActivityPopover(firstPending);

        // The deciding editor: both cells read the "Recommending Editors…"
        // sentence, with no "Assign Reviewers" and no indicator.
        const deciding = await open(de);
        await relist(deciding);
        await deciding.dash.expectViewHeading('Assigned to me', 2);
        await expectSentenceAlone(deciding.dash, BARE, RECOMMENDING);
        await expectSentenceAlone(deciding.dash, PENDING, RECOMMENDING);

        // The Press Manager: the same sentence on "Recommend pending study".
        const manager = await open(mg);
        await relist(manager, 'active');
        await manager.dash.expectViewHeading('Active submissions', 2);
        await expectSentenceAlone(manager.dash, PENDING, RECOMMENDING);

        /** What the deciding editor and the Press Manager each read, on lists
         * loaded afresh, in "Recommend pending study"'s cell. */
        const expectBothRead = async (sentence) => {
            await relist(deciding);
            await expectSentenceAlone(deciding.dash, PENDING, sentence);
            await relist(manager, 'active');
            await expectSentenceAlone(manager.dash, PENDING, sentence);
        };

        // The first recommendation: recorded from the panel, the recommending
        // editor's own cell says so.
        await actOnPending(first, (page, panel) => recordRecommendation(page, panel, 'Recommend Accept'));
        await expectSentenceAlone(first.dash, PENDING, SENTENCE.yours);

        // One of two in.
        await expectBothRead(SENTENCE.one);

        // Both in: the second recommending editor records the same one.
        const second = await open(rd);
        await relist(second);
        await second.dash.expectViewHeading('Assigned to me', 1);
        await actOnPending(second, (page, panel) => recordRecommendation(page, panel, 'Recommend Accept'));
        await expectSentenceAlone(second.dash, PENDING, SENTENCE.yours);
        await expectBothRead(SENTENCE.all);

        // Revisions requested, without a new review round: the deciding
        // editor's cell and the Press Manager's say so; the recommending
        // editor's does not.
        await relist(deciding);
        await actOnPending(deciding, (page, panel) => requestRevisions(page, panel, {newRound: false}));
        await expect(deciding.dash.activityCell(deciding.dash.row(PENDING))).toContainText(SENTENCE.revisions);
        await relist(manager, 'active');
        await expect(manager.dash.activityCell(manager.dash.row(PENDING))).toContainText(SENTENCE.revisions);
        await relist(first);
        await expectSentenceAlone(first.dash, PENDING, SENTENCE.yours);

        // A new round: the "Recommending Editors…" sentence again for the two,
        // and "Assign Reviewers" for the recommending editor.
        await actOnPending(deciding, (page, panel) => createNewReviewRound(page, panel));
        await expect(deciding.dash.stageCell(deciding.dash.row(PENDING))).toHaveText(whole('External Review (Round 2)'));
        await expectBothRead(RECOMMENDING);
        await relist(first);
        await expect(first.dash.assignReviewersButton(first.dash.row(PENDING))).toBeVisible();
        await expect(first.dash.activityCell(first.dash.row(PENDING))).not.toContainText(SENTENCE.yours);

        // Control: "Recommend bare study"'s cell offers the Press Manager
        // "Assign Reviewers", its first round having no reviewer yet.
        const managerBare = manager.dash.row(BARE);
        await expect(manager.dash.assignReviewersButton(managerBare)).toBeVisible();
        await expect(manager.dash.activityCell(managerBare)).not.toContainText(RECOMMENDING);
    });
});
