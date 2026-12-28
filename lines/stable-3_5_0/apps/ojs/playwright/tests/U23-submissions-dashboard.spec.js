// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U23-submissions-dashboard.spec.js
 *
 * Submissions dashboard (editorial) — the OJS suite of stable-3_5_0, one
 * test per canonical scenario the spec runs on OJS: 1, 2, 4–13 and 16–18
 * here, and 3 in the serial project (`serial/U23-submissions-dashboard.spec.js`),
 * because its abstract search needs the waiting jobs run. Scenario 14 is
 * OMP-only, 15 OPS-only.
 * Spec: lines/stable-3_5_0/docs/specs/U23-submissions-dashboard.md.
 *
 * Deliberately NOT covered (the spec's Findings register; the spec's
 * Coverage section records everything else left out): A1, A2, A3, A8, A9,
 * A10, A15, A16, A18, A19, A20, A22, A23, A24, A25, A26, A27, A28.
 *
 * Seeding: scenario endpoints only; publicknowledge and the 18 seeded users
 * are read-only. Tests that assert counts or sidebar badges isolate on
 * scratch journals with throwaway users (S17 on three: no minimum of
 * confirmed reviews, 1 and 2, through the context's `review` key); S6, S9,
 * S13 and S16 run on publicknowledge and scope every claim by the seed tag
 * through the list's own search. A search is typed key by key with no Enter
 * and read after the list has answered to the whole phrase (`typeSearch`);
 * any one word that matches lists a submission, so where a test searches a
 * word, no other title of its journal holds it. Absence assertions carry
 * same-shape positive controls. Mailbox reads are scoped by the scenario's
 * own throwaway recipients (PRINCIPLES A8), with a password reset asked for
 * as their control. The decisions of S11, S17 and S18, the review
 * confirmations of S17 and the Author's "Upload revisions" of S9 are driven
 * on screen because the scenarios read the list after them; a decision has a
 * page of its own, and the dashboard it comes back to is loaded anew. S9's
 * time-zone reads open two browser contexts of their own (`timezoneId`),
 * signed in on the journal's login page; its due dates are the site's days,
 * so it must not run across the site's midnight (UTC).
 * No hard-coded waits: a badge follows the list within some seconds and is
 * read by an auto-waited expect, never a reload. Everything here runs in the
 * parallel `ojs` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {LostPasswordPage} = require('../pages/LoginSessionsPages.js');
const {
    WorkflowPage: ReviewStageWorkflow,
    DecisionPage,
    acceptReviewRequest,
    completeAssignParticipantForm,
    confirmReview: confirmReviewIn,
    createNewReviewRound,
    legacyModal,
    closeSideWindow,
    performReview,
    pickDate,
    readReviewWindow,
    saveEditReview,
    uploadViaWizard,
} = require('../pages/ReviewStagePages.js');
const {waitForLegacyFormSettled} = require('../support/legacy.js');

const JOURNAL = 'publicknowledge';
/** The seeded Funding Coordinator: the default Funding coordinator group,
 * the one assistant group with the review stage (users.md). */
const FUNDING_COORDINATOR = 'assistant.rita';
const ACCESS_DENIED = 'The current role does not have access to this operation.';
const BULK_DELETE_CONFIRM =
    'Are you sure you want to delete the selected items? This action cannot be undone. Please confirm to proceed.';
/** The subject of the password-reset mail the mailbox read takes as its positive control. */
const RESET_SUBJECT = 'Password Reset Confirmation';
/** The one review type a request gets when the journal sets none. */
const REVIEW_TYPE = 'Anonymous Reviewer/Anonymous Author';
/** A Journal Manager's views, in the sidebar's order (Rule 2). */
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

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u23${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** URL equality up to query-parameter order. */
function normalizedUrl(url) {
    const u = new URL(url);
    u.searchParams.sort();
    return `${u.origin}${u.pathname}?${u.searchParams.toString()}`;
}

/** The backend page's polite live region, which the dashboard's list
 * announces "Loading" / "Loaded" into (Rule 5, fn-f). The page carries two
 * regions with that id: the router's (atomic) and the app's own, which the
 * list writes to. */
function liveRegion(page) {
    return page.locator('div#announcer.announcer:not([aria-atomic])');
}

/** True when an element renders no visible area: clipped to a box of at
 * most one pixel, the screen-reader-only pattern. */
async function isVisuallyHidden(locator) {
    return locator.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const s = getComputedStyle(el);
        return r.width <= 1 && r.height <= 1 && s.overflow === 'hidden';
    });
}

/**
 * A calendar day relative to the site's today, as a local Date whose
 * year, month and day are the site's (the test install runs in UTC), for
 * the jQuery calendar of the "Edit Review" window (`pickDate`).
 */
function siteDay(offsetDays) {
    const d = new Date(Date.now() + offsetDays * 86_400_000);
    return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
}

/** A throwaway account of the scratch journal (email `<username>@mail.test`). */
function account(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

test.describe('submissions dashboard', () => {
    test('S1: land and walk the views', {tag: '@smoke'}, async ({page, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        // A scratch journal so every view count is deterministic: one new
        // submission, one in copyediting, one in production and one
        // published straight from copyediting (fn-s1).
        await ojsApi.createContext({
            tag,
            users: [
                account(manager, 'Mara', 'Manager', ['manager']),
                account(author, 'Ada', 'Author', ['author']),
            ],
        });
        await ojsApi.createSubmission({tag, context: tag, submitter: author, title: `arta ${tag}`});
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: `copy ${tag}`,
            decisions: ['skipExternalReview'],
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: `prod ${tag}`,
            decisions: ['skipExternalReview', 'sendToProduction'],
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: `pubs ${tag}`, published: true,
        });

        // Landing: sign in on the journal's login page: a Journal Manager
        // lands on the editorial dashboard, "Assigned to me" view (Rule 1;
        // landing precedence owned by U22 "Landing"), under the sidebar's
        // "Editor Dashboard" group.
        await page.goto(`/index.php/${tag}/login`);
        const login = new LoginPage(page);
        await login.signIn(manager, manager + manager);
        await page.waitForURL((url) => url.pathname.includes('/dashboard/editorial'), {
            waitUntil: 'commit',
        });
        const dash = new EditorialDashboardPage(page, tag);
        await dash.expectLanded(0);

        // "Loaded": on the landing, the page's polite live region holds
        // "Loaded" for a screen reader; the word shows nowhere on the page:
        // the region is the only element holding it, and it is visually
        // hidden (Rule 5, fn-s1, fn-f).
        const announcer = liveRegion(page);
        await expect(announcer).toHaveAttribute('aria-live', 'polite');
        await expect(announcer).toHaveText('Loaded', {timeout: 30_000});
        await expect(page.getByText('Loaded', {exact: true})).toHaveCount(1);
        await expect(dash.contentArea()).not.toContainText('Loaded');
        await expect(dash.sideNav()).not.toContainText('Loaded');
        await expect.poll(() => isVisuallyHidden(announcer)).toBe(true);

        // The group has one entry per view, each with its count badge, and
        // "Start A New Submission" as its last line (Rule 1).
        await expect(dash.menuGroupEntries()).toHaveText(
            [
                ...MANAGER_VIEWS.map((name) => new RegExp(`^\\s*\\d+\\s*${name}\\s*$`)),
                /^\s*Start A New Submission\s*$/,
            ],
            {timeout: 30_000}
        );

        // The "Reviews overdue" badge is colored (the attention variant,
        // fn-d) while it reads 0; the other badges are plain (Rule 1).
        await dash.expectViewCount('Reviews overdue', 0);
        await expect(dash.viewBadge('Reviews overdue')).toHaveClass(/\bbg-attention\b/);
        for (const name of MANAGER_VIEWS.filter((view) => view !== 'Reviews overdue')) {
            await expect(dash.viewBadge(name)).toBeVisible();
            await expect(dash.viewBadge(name)).not.toHaveClass(/\bbg-attention\b/);
        }

        // The table: the heading names the view with its count ("Published
        // (1)") over the six columns; a Stage cell names the stage in plain
        // text with a small colored dot beside it (Rule 5).
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 1);
        for (const name of ['ID', 'Submissions', 'Stage', 'Days', 'Editorial Activity', 'Actions']) {
            await expect(dash.columnHeader(name)).toBeVisible();
        }
        await expect(page.getByRole('columnheader')).toHaveCount(6);
        // "Published": the published submission's Stage cell reads
        // "Published", and its activity cell still "Copyedited Files
        // Uploaded: {count}" (Rule 9g; the number is read, not pinned: a
        // seeded submission carries no files, fn-s1).
        const publishedRow = dash.row(`pubs ${tag}`);
        await expect(dash.stageCell(publishedRow)).toHaveText(/^\s*Published\s*$/);
        await expect(dash.stageDot(publishedRow)).toBeVisible();
        await expect(dash.activityCell(publishedRow)).toHaveText(/^\s*Copyedited Files Uploaded: \d+\s*$/);
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);
        const activeRow = dash.row(`arta ${tag}`);
        await expect(dash.stageCell(activeRow)).toHaveText(/^\s*Submission\s*$/);
        await expect(dash.stageDot(activeRow)).toBeVisible();

        // The views: each sidebar entry opens the list under its own
        // heading with its count, and the entry's badge carries the same
        // number; the published submission under "Published", the others
        // under "Active submissions" (Rule 2).
        const counts = {
            'Active submissions': 3,
            'All in submission stage': 1,
            'All in copyediting stage': 1,
            'All in production stage': 1,
            Published: 1,
        };
        for (const name of MANAGER_VIEWS) {
            // "Needs editor" is pinned to its own badge: which of the seeded
            // rows count as editor-less is the seed's, not the scenario's, claim.
            const count = name === 'Needs editor' ? await dash.readViewCount(name) : counts[name] || 0;
            await dash.openView(name);
            await dash.expectViewHeading(name, count);
            await dash.expectViewCount(name, count);
            if (name === 'Published') {
                await expect(dash.row(`pubs ${tag}`)).toBeVisible();
                await expect(dash.row(`arta ${tag}`)).toHaveCount(0);
            }
            if (name === 'Active submissions') {
                for (const title of [`arta ${tag}`, `copy ${tag}`, `prod ${tag}`]) {
                    await expect(dash.row(title)).toBeVisible();
                }
                await expect(dash.row(`pubs ${tag}`)).toHaveCount(0);
            }
        }
        // Control: the last view (Declined) reads 0 and shows a single "No
        // Items" row under its heading: the table holds that one row alone
        // (Rule 5).
        await expect(dash.dataRows()).toHaveText([/^\s*No Items\s*$/]);

        // The stage views: the copyediting submission under "All in
        // copyediting stage", its activity cell reading "Copyedited Files
        // Uploaded: {count}"; the production one under "All in production
        // stage" with an empty activity cell (Rules 9g, 9i).
        await dash.openView('All in copyediting stage');
        await dash.expectViewHeading('All in copyediting stage', 1);
        const copyRow = dash.row(`copy ${tag}`);
        await expect(copyRow).toBeVisible();
        await expect(dash.stageCell(copyRow)).toHaveText(/^\s*Copyediting\s*$/);
        await expect(dash.activityCell(copyRow)).toHaveText(/^\s*Copyedited Files Uploaded: \d+\s*$/);
        await expect(dash.row(`prod ${tag}`)).toHaveCount(0);
        await dash.openView('All in production stage');
        await dash.expectViewHeading('All in production stage', 1);
        const prodRow = dash.row(`prod ${tag}`);
        await expect(prodRow).toBeVisible();
        await expect(dash.stageCell(prodRow)).toHaveText(/^\s*Production\s*$/);
        await expect(dash.activityCell(prodRow)).toHaveText(/^\s*$/);
        await expect(dash.row(`copy ${tag}`)).toHaveCount(0);
    });

    test('S2: scope by assignment', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const se = `${tag}se`;
        const author = `${tag}au`;
        const manager = `${tag}mg`;
        const TITLES = ['Listed study', 'Unassigned study', 'Authored study', 'Reviewed study'];
        const [LISTED, UNASSIGNED, AUTHORED, REVIEWED] = TITLES;
        // The Section Editor holds no section (a submit auto-assigns nobody)
        // and the Reviewer role too, for the reviewer leg (fn-s2).
        await ojsApi.createContext({
            tag,
            users: [
                account(se, 'Sela', 'Sectioneditor', ['sectionEditor', 'externalReviewer']),
                account(author, 'Ada', 'Writer', ['author']),
                account(manager, 'Mara', 'Manager', ['manager']),
            ],
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: LISTED,
            participants: [{username: se, role: 'sectionEditor'}],
        });
        await ojsApi.createSubmission({tag, context: tag, submitter: author, title: UNASSIGNED});
        // "Authored study": submitted by the Section Editor's own account.
        await ojsApi.createSubmission({tag, context: tag, submitter: se, title: AUTHORED});
        // "Reviewed study": the Section Editor is on it as a reviewer only.
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: REVIEWED,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: se, status: 'invited'}]}],
        });

        // Every view: the assigned submission is listed under the views its
        // state matches; the unassigned one and the one they authored appear
        // in none, and no entry's badge counts the one they review (Rule 3).
        const sePage = await (await asUser(se)).newPage();
        const seDash = new EditorialDashboardPage(sePage, tag);
        await seDash.goto();
        const listing = ['Assigned to me', 'Active submissions', 'All in submission stage'];
        // "Needs editor" and "Declined" are the Journal Manager's alone (Rule 2).
        for (const name of MANAGER_VIEWS.filter((view) => !['Needs editor', 'Declined'].includes(view))) {
            const count = listing.includes(name) ? 1 : 0;
            await seDash.expectViewCount(name, count);
            await seDash.openView(name);
            await seDash.expectViewHeading(name, count);
            if (count > 0) {
                await expect(seDash.row(LISTED)).toBeVisible();
            } else {
                await expect(seDash.noItemsRow()).toBeVisible();
            }
            for (const title of [UNASSIGNED, AUTHORED, REVIEWED]) {
                await expect(seDash.row(title)).toHaveCount(0);
            }
        }

        // The search box: on "Active submissions", a word of the unassigned
        // title gives "(0)" and one of the assigned title "(1)"; the
        // submission they authored and the one they review give "(0)" too
        // (Rules 3, 6). The words are the titles' own (fn-s2).
        await seDash.openView('Active submissions');
        await seDash.typeSearch('Unassigned');
        await seDash.expectViewHeading('Active submissions', 0);
        await expect(seDash.noItemsRow()).toBeVisible();
        await seDash.typeSearch('Listed');
        await seDash.expectViewHeading('Active submissions', 1);
        await expect(seDash.row(LISTED)).toBeVisible();
        for (const word of ['Authored', 'Reviewed']) {
            await seDash.typeSearch(word);
            await seDash.expectViewHeading('Active submissions', 0);
            await expect(seDash.noItemsRow()).toBeVisible();
        }

        // The submission they authored sits under their "My Submissions as
        // Author" sidebar group.
        const seMySub = new MySubmissionsPage(sePage, tag);
        await seMySub.goto();
        await expect(seMySub.menuGroupLink()).toBeVisible();
        await expect(seMySub.row(AUTHORED)).toBeVisible();
        await expect(seMySub.row(UNASSIGNED)).toHaveCount(0);

        // Control: a Journal Manager's "Active submissions" lists all four,
        // while their own "Assigned to me" lists only their assignments,
        // none here (Rule 2).
        const mgPage = await (await asUser(manager)).newPage();
        const mgDash = new EditorialDashboardPage(mgPage, tag);
        await mgDash.goto();
        await mgDash.expectViewHeading('Assigned to me', 0);
        await mgDash.expectViewCount('Assigned to me', 0);
        await mgDash.openView('Active submissions');
        await mgDash.expectViewHeading('Active submissions', 4);
        for (const title of TITLES) {
            await expect(mgDash.row(title)).toBeVisible();
        }
    });

    test('S4: no search across the views', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        await ojsApi.createContext({
            tag,
            users: [
                account(manager, 'Mara', 'Manager', ['manager']),
                account(author, 'Ada', 'Author', ['author']),
            ],
        });
        // Every title and abstract holds no digit but the ID the number leg
        // types (the default abstract carries the tag, whose random part has
        // digits; fn-s4). One submission declined from the Submission stage;
        // four active: "Lake survey" first, its ID {n} read from the seed's
        // answer, the two whose titles hold {n}, and "Other study", the row
        // the number drops.
        const ABSTRACT = 'A plain abstract without any figures.';
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: 'Declined study', abstract: ABSTRACT,
            decisions: ['decline'],
        });
        const {submissionId: n} = await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: 'Lake survey', abstract: ABSTRACT,
        });
        const REPORT = `Report number ${n} on lakes`;
        const CODE = `Code ${n}7 river notes`;
        for (const title of [REPORT, CODE, 'Other study']) {
            await ojsApi.createSubmission({tag, context: tag, submitter: author, title, abstract: ABSTRACT});
        }

        const page = await (await asUser(manager)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 4);

        // The sidebar: it has no search box, the one above the list being
        // the page's only one; its "Editor Dashboard" group holds the views
        // and "Start A New Submission" (Rule 7).
        await expect(dash.searchBox()).toBeVisible();
        await expect(dash.allSearchBoxes()).toHaveCount(1);
        await expect(dash.sideNav().locator('input')).toHaveCount(0);
        await expect(dash.menuGroupEntries()).toHaveText([
            ...MANAGER_VIEWS.map((name) => new RegExp(`^\\s*\\d+\\s*${name}\\s*$`)),
            /^\s*Start A New Submission\s*$/,
        ]);

        // A declined submission from "Active submissions": not found.
        await dash.typeSearch('Declined');
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.noItemsRow()).toBeVisible();

        // The same word on its own view: the box is empty on arrival; typed
        // there, the word lists the submission, its Stage cell reading
        // "Declined" (Rules 6, 7).
        await dash.openView('Declined');
        await dash.expectViewHeading('Declined', 1);
        await expect(dash.searchBox()).toHaveValue('');
        await dash.typeSearch('Declined');
        await dash.expectViewHeading('Declined', 1);
        const declinedRow = dash.row('Declined study');
        await expect(declinedRow).toBeVisible();
        await expect(dash.stageCell(declinedRow)).toHaveText(/^\s*Declined\s*$/);

        // A number: "Active submissions (3)" lists the submission with that
        // ID and the two whose titles hold its digits, even inside a longer
        // number; "Other study" is gone (Rule 6). The X in the box brings
        // the full view back.
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 4);
        await dash.typeSearch(String(n));
        await dash.expectViewHeading('Active submissions', 3);
        await expect(dash.row('Lake survey')).toBeVisible();
        await expect(dash.row(REPORT)).toBeVisible();
        await expect(dash.row(CODE)).toBeVisible();
        await expect(dash.row('Other study')).toHaveCount(0);
        await dash.clearSearch();
        await dash.expectViewHeading('Active submissions', 4);
        await expect(dash.row('Other study')).toBeVisible();

        // Control: a word of an active title is found in the same box.
        await dash.typeSearch('survey');
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row('Lake survey')).toBeVisible();
    });

    test('S5: filter the list', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const manager = `${tag}mg`;
        const se = `${tag}se`;
        const author = `${tag}au`;
        const ARCHIVE = 'Archive';
        const EDITORIALS = 'Editorials';
        const CAT_ONE = 'Cat One';
        const CAT_TWO = 'Cat Two';
        const EDITOR_FIELD = 'Assigned To Editor';
        const DAYS_CHIP = 'Days since last activity';
        const ACTIVE = 4; // acta, actb and one submission in each category
        // A three-section journal (the first entry renames the default
        // section; fn-s5): "Archive" inactive and holding one submission,
        // "Editorials" restricted to editors; two categories, each holding
        // one submission; the journal's one Section Editor assigned to one
        // submission. No seed key backdates a last activity, so a 30-day
        // floor leaves no row.
        await ojsApi.createContext({
            tag,
            sections: [
                {abbrev: 'ART', title: 'Articles'},
                {abbrev: 'ARC', title: ARCHIVE, isInactive: true},
                {abbrev: 'EDI', title: EDITORIALS, editorRestricted: true},
            ],
            categories: [{path: 'catone', title: CAT_ONE}, {path: 'cattwo', title: CAT_TWO}],
            users: [
                account(manager, 'Mara', 'Manager', ['manager']),
                account(se, 'Sela', 'Sectioneditor', ['sectionEditor']),
                account(author, 'Ada', 'Author', ['author']),
            ],
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: `acta ${tag}`,
            participants: [{username: se, role: 'sectionEditor'}],
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: `actb ${tag}`, section: 'ARC',
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: `catone ${tag}`, categories: ['catone'],
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: `cattwo ${tag}`, categories: ['cattwo'],
        });

        const page = await (await asUser(manager)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', ACTIVE);

        // "Filters": a side panel titled "Filters" with "Days since last
        // activity", "Clear Filters" and "Apply Filters".
        let modal = await dash.openFilters();
        await expect(modal.getByText('Filters', {exact: true}).first()).toBeVisible();
        await expect(modal.getByText(DAYS_CHIP)).toBeVisible();
        await expect(modal.getByRole('button', {name: 'Clear Filters', exact: true})).toBeVisible();
        // Applying a Days value closes the panel, narrows the view, the
        // count follows, and a chip shows above the table with "Clear
        // Filters" beside it (Rule 8).
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await expect(dash.filterChip(DAYS_CHIP)).toBeVisible();
        await expect(dash.chips()).toHaveCount(1);
        await expect(dash.clearFiltersButton()).toBeVisible();
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.noItemsRow()).toBeVisible();

        // The days box and the slider's keys: over the applied 30, a digit
        // typed at the box changes nothing; on the slider Page Up is one day
        // more, End 180, Home 0 (Fields table; fn-s5). "Close" applies nothing.
        await dash.openFilters();
        await dash.expectDays(30);
        await dash.daysBox().click();
        await page.keyboard.press('9');
        await dash.expectDays(30);
        const slider = dash.daysSlider();
        for (const [key, days] of [['PageUp', 31], ['End', 180], ['Home', 0]]) {
            await slider.press(key);
            await dash.expectDays(days);
        }
        await dash.closeFilters();
        await expect(dash.filterChip(DAYS_CHIP)).toBeVisible();

        // "Clear Filters" restores the view.
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', ACTIVE);
        await expect(dash.chips()).toHaveCount(0);

        // Inactive and editor-only sections: "Section" lists all three, each
        // with its checkbox, and nothing beside the inactive or the
        // editor-only one marks it: each option reads its title alone and
        // is as pressable as the active one (Fields table; fn-i); "Close".
        modal = await dash.openFilters();
        const sectionField = modal.getByRole('group', {name: 'Section'});
        await expect(sectionField).toBeVisible();
        await expect(sectionField.getByRole('checkbox')).toHaveCount(3);
        for (const title of ['Articles', ARCHIVE, EDITORIALS]) {
            const box = dash.filterCheckbox(title);
            await expect(box).toBeVisible();
            await expect(box).toBeEnabled();
            await expect(box).not.toBeChecked();
            await expect(
                sectionField
                    .locator('label')
                    .filter({has: page.getByRole('checkbox', {name: title, exact: true})})
            ).toHaveText(new RegExp(`^\\s*${title}\\s*$`));
        }
        await dash.closeFilters();
        await dash.expectViewHeading('Active submissions', ACTIVE);

        // "Section": tick "Archive" and apply: the list narrows to the
        // submission in that section, with a chip for the filter above the
        // table (Fields table); "Clear Filters" restores the view.
        await dash.openFilters();
        await dash.filterCheckbox(ARCHIVE).check();
        await dash.applyFilters();
        await expect(dash.filterChip(`Section: ${ARCHIVE}`)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`actb ${tag}`)).toBeVisible();
        await expect(dash.row(`acta ${tag}`)).toHaveCount(0);
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', ACTIVE);
        await expect(dash.chips()).toHaveCount(0);
        await expect(dash.row(`acta ${tag}`)).toBeVisible();

        // "Categories": tick "Cat One" and apply: the list narrows to the
        // submission in that category, with a chip for it above the table.
        await dash.openFilters();
        await dash.filterCheckbox(CAT_ONE).check();
        await dash.applyFilters();
        await expect(dash.filterChip(`Categories: ${CAT_ONE}`)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`catone ${tag}`)).toBeVisible();
        await expect(dash.row(`cattwo ${tag}`)).toHaveCount(0);

        // Two values in one field: "Cat Two" ticked as well: the submissions
        // of both categories are listed under two chips; the X on the "Cat
        // One" chip drops that value alone: the "Cat Two" chip stays and the
        // list narrows to its submission (Rule 8a).
        await dash.openFilters();
        await expect(dash.filterCheckbox(CAT_ONE)).toBeChecked();
        await dash.filterCheckbox(CAT_TWO).check();
        await dash.applyFilters();
        await expect(dash.filterChip(`Categories: ${CAT_ONE}`)).toBeVisible();
        await expect(dash.filterChip(`Categories: ${CAT_TWO}`)).toBeVisible();
        await expect(dash.chips()).toHaveCount(2);
        await dash.expectViewHeading('Active submissions', 2);
        await expect(dash.row(`catone ${tag}`)).toBeVisible();
        await expect(dash.row(`cattwo ${tag}`)).toBeVisible();
        await dash.filterChipButton(`Categories: ${CAT_ONE}`).click();
        await expect(dash.filterChip(`Categories: ${CAT_ONE}`)).toHaveCount(0);
        await expect(dash.filterChip(`Categories: ${CAT_TWO}`)).toBeVisible();
        await expect(dash.chips()).toHaveCount(1);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`cattwo ${tag}`)).toBeVisible();
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', ACTIVE);
        await expect(dash.chips()).toHaveCount(0);

        // "Assigned To Editor": the manager's panel lists the field, and its
        // suggest list offers nothing until something is typed; the Section
        // Editor's username offers them; their name typed in its place, pick
        // them and apply: the list narrows to the submission they are
        // assigned to, with a chip for the filter above the table.
        modal = await dash.openFilters();
        await expect(dash.filterField(EDITOR_FIELD)).toBeVisible();
        const editorOption = dash.suggestOptions().filter({hasText: 'Sela Sectioneditor'});
        await dash.filterSuggestField(EDITOR_FIELD).click();
        await expect(dash.suggestOptions()).toHaveCount(0);
        await dash.typeInSuggestField(EDITOR_FIELD, se);
        await expect(editorOption).toBeVisible();
        await expect(dash.suggestOptions()).toHaveCount(1);
        await dash.typeInSuggestField(EDITOR_FIELD, 'Sela');
        await dash.pickSuggestOption('Sela Sectioneditor');
        await dash.applyFilters();
        const editorChip = `${EDITOR_FIELD}: Sela Sectioneditor`;
        /** The Section Editor's chip alone, over their one submission. */
        const expectEditorsOnly = async (view = 'Active submissions') => {
            await expect(dash.filterChip(editorChip)).toBeVisible();
            await expect(dash.chips()).toHaveCount(1);
            await dash.expectViewHeading(view, 1);
            await expect(dash.row(`acta ${tag}`)).toBeVisible();
            await expect(dash.row(`actb ${tag}`)).toHaveCount(0);
        };
        await expectEditorsOnly();

        // A role's name, left typed: the filter cleared, "Section Editor"
        // typed in the field offers the Section Editor; nothing picked,
        // "Apply Filters" chooses the first suggestion (Fields table, fn-i).
        // The role's name offers them; left typed beside their own name, the
        // first suggestion is chosen.
        await dash.clearFiltersButton().click();
        await dash.expectViewHeading('Active submissions', ACTIVE);
        await expect(dash.chips()).toHaveCount(0);
        await dash.openFilters();
        await dash.typeInSuggestField(EDITOR_FIELD, 'Section Editor');
        await expect(editorOption).toBeVisible();
        const offered = await dash.typeInSuggestField(EDITOR_FIELD, 'Section Editor Sela');
        expect(offered.map((user) => user.fullName)).toEqual(['Sela Sectioneditor']);
        await expect(dash.suggestOptions()).toHaveCount(1);
        await expect(editorOption).toBeVisible();
        await dash.applyFilters();
        await expectEditorsOnly();

        // A chip's X: with that filter still active, add the Days filter at
        // 30 (the list empties), then press the Days chip's X: that chip
        // alone goes, and the list shows the Section Editor's submission
        // again.
        await dash.openFilters();
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await expect(dash.filterChip(DAYS_CHIP)).toBeVisible();
        await expect(dash.filterChip(editorChip)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 0);
        await dash.filterChipButton(DAYS_CHIP).click();
        await expect(dash.filterChip(DAYS_CHIP)).toHaveCount(0);
        await expectEditorsOnly();

        // Switching views: "All in submission stage", which holds all four,
        // opens under the same chip on the Section Editor's submission
        // alone; back on "Active submissions", the chip and the narrowed
        // list are still there (Rule 8a).
        await dash.openView('All in submission stage');
        await expectEditorsOnly('All in submission stage');
        await dash.openView('Active submissions');
        await expectEditorsOnly();

        // The panel's own "Clear Filters", "Close" and unapplied changes
        // (Rules 8b, 8c; fn-s5). Every list request and browser dialog from
        // here on is recorded; the final "Apply Filters" answer bounds the
        // reads.
        const listRequests = [];
        const onListRequest = (r) => {
            if (r.method() === 'GET' && /\/_submissions(\/assigned|\/reviews)?\?/.test(r.url())) {
                listRequests.push(r.url());
            }
        };
        const dialogs = [];
        const onDialog = (d) => {
            dialogs.push(d.message());
            d.dismiss().catch(() => {});
        };
        page.on('request', onListRequest);
        page.on('dialog', onDialog);
        // Reopened, the panel shows the Section Editor chosen in the field.
        modal = await dash.openFilters();
        const chosenEditor = dash.filterChoice('Sela Sectioneditor');
        await expect(chosenEditor).toBeVisible();
        // The panel's "Clear Filters": the field empties, the panel stays
        // open, and the list behind it keeps its chip and its count.
        await modal.getByRole('button', {name: 'Clear Filters', exact: true}).click();
        await expect(chosenEditor).toHaveCount(0);
        await expect(modal.getByRole('button', {name: 'Apply Filters', exact: true})).toBeVisible();
        await expect(dash.filterChip(editorChip)).toBeVisible();
        await dash.expectHeadingBehindPanel('Active submissions', 1);
        // "Close": the chip and the count stay, and "Filters" reopens with
        // the Section Editor chosen.
        await dash.closeFilters();
        await expectEditorsOnly();
        await dash.openFilters();
        await expect(chosenEditor).toBeVisible();
        // Days at 30, then "Close" without "Apply Filters": nothing asks,
        // the list stays as it was with the editor's chip alone, and the
        // panel reopens with the slider not at 30.
        await dash.setDaysSinceLastActivity(30);
        await dash.closeFilters();
        await expectEditorsOnly();
        modal = await dash.openFilters();
        await dash.expectDays(0);
        await expect(chosenEditor).toBeVisible();
        // The panel's "Clear Filters", then "Apply Filters": the chip goes
        // and the full view is back.
        await modal.getByRole('button', {name: 'Clear Filters', exact: true}).click();
        await expect(chosenEditor).toHaveCount(0);
        const applied = dash.listReload();
        await dash.applyFilters();
        await applied;
        await expect(dash.chips()).toHaveCount(0);
        await expect(dash.clearFiltersButton()).toHaveCount(0);
        await dash.expectViewHeading('Active submissions', ACTIVE);
        await expect(dash.row(`actb ${tag}`)).toBeVisible();
        page.off('request', onListRequest);
        page.off('dialog', onDialog);
        // Bounded by that answer: the "Apply Filters" fetch is the only list
        // request of the whole leg, and nothing asked.
        expect(listRequests).toHaveLength(1);
        expect(dialogs).toEqual([]);

        // Control: a Section Editor's panel has no "Assigned To Editor"
        // field, while the Days field is there.
        const sePage = await (await asUser(se)).newPage();
        const seDash = new EditorialDashboardPage(sePage, tag);
        await seDash.goto();
        const seModal = await seDash.openFilters();
        await expect(seModal.getByText(DAYS_CHIP)).toBeVisible();
        await expect(seModal.getByText(EDITOR_FIELD)).toHaveCount(0);
        await expect(seDash.filterSuggestField(EDITOR_FIELD)).toHaveCount(0);
    });

    test('S6: open a submission in place', {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const {submissionId} = await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: 'author.alex', title: `view ${tag}`,
        });

        const page = await (await asUser('manager.maya')).newPage();
        const dash = new EditorialDashboardPage(page, JOURNAL);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.typeSearch(tag);
        await dash.expectViewHeading('Active submissions', 1);
        const row = dash.row(tag);
        await expect(row).toBeVisible();
        // The address records the search a moment after the list answers.
        await expect(page).toHaveURL(new RegExp(`[?&]searchPhrase=${tag}(&|$)`));
        const urlBefore = page.url();

        // "View" opens the workflow as a panel over the list; the address
        // records which submission is open (Rule 11).
        await dash.viewButton(row).click();
        await dash.expectWorkflowOpen();
        expect(page.url()).toContain(`workflowSubmissionId=${submissionId}`);

        // Reload: that address reopens the panel on the same submission.
        await page.reload();
        await dash.expectWorkflowOpen();
        await expect(dash.workflowDialog()).toContainText(`view ${tag}`);

        // Close: the list is back as it was left, reloaded (its list request
        // answers as the panel closes), at the address it had before "View"
        // (Rule 11).
        const reloaded = dash.listReload();
        await dash.closeWorkflow();
        const reload = await reloaded;
        expect(reload.ok()).toBe(true);
        expect(new URL(reload.url()).searchParams.get('searchPhrase')).toBe(tag);
        await expect(dash.row(tag)).toBeVisible();
        await expect.poll(() => normalizedUrl(page.url())).toBe(normalizedUrl(urlBefore));

        // Control: reloading the address after closing brings the bare
        // list, no panel.
        await page.reload();
        await expect(dash.row(tag)).toBeVisible({timeout: 30_000});
        await expect(dash.workflowDialog()).toHaveCount(0);
    });

    test('S7: sort and page', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        const ROWS = 31; // one page of 30 plus one, for the paging legs (fn-s7)
        await ojsApi.createContext({
            tag,
            users: [
                account(manager, 'Mara', 'Manager', ['manager']),
                account(author, 'Ada', 'Author', ['author']),
            ],
        });
        // "Paged" stands in every title. The view's default order is by
        // submission date, newest first, and rows sharing a date and time
        // stand in no fixed order (A16). So every row is received on a day of
        // its own (`dateSubmitted`; the last activity stays today, so every
        // row still reads 0 days), and the three orders the scenario compares
        // differ at the top: "ida" is seeded first (lowest ID) and received
        // earliest, "idc" seeded last (highest ID), "idb" received today (the
        // default's first row). The fillers in between are seeded in small
        // concurrent batches: the worker's server takes them one at a time
        // either way, and the batch only keeps it from idling between seeds.
        const daysAgo = (d) => new Date(Date.now() - d * 86_400_000).toISOString().slice(0, 10);
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: `Paged ida${tag}`, dateSubmitted: daysAgo(40),
        });
        await ojsApi.createSubmission({tag, context: tag, submitter: author, title: `Paged idb${tag}`});
        const fillers = Array.from({length: ROWS - 3}, (unused, i) => ({title: `Paged fill${i}${tag}`, day: 3 + i}));
        const BATCH = 4;
        for (let i = 0; i < fillers.length; i += BATCH) {
            await Promise.all(
                fillers.slice(i, i + BATCH).map(({title, day}) =>
                    ojsApi.createSubmission({
                        tag, context: tag, submitter: author, title, dateSubmitted: daysAgo(day),
                    })
                )
            );
        }
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: `Paged idc${tag}`, dateSubmitted: daysAgo(2),
        });

        const page = await (await asUser(manager)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        const PAGE_ONE = /^\s*Showing 1 to 30 of 31\s*$/;
        const PAGE_TWO = /^\s*Showing 31 to 31 of 31\s*$/;
        const sortedBy = async (column, direction) => {
            await expect(page).toHaveURL(new RegExp(`[?&]sortColumn=${column}(&|$)`));
            await expect(page).toHaveURL(new RegExp(`[?&]sortDirection=${direction}(&|$)`));
        };
        const sortOff = () => expect(page).not.toHaveURL(/sortColumn=|sortDirection=/);
        const goToPageTwo = async () => {
            await dash.pagerPageButton(2).click();
            await expect(dash.showingLine()).toHaveText(PAGE_TWO);
            await expect(dash.dataRows()).toHaveCount(1);
        };
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', ROWS);
        const firstDataRow = dash.firstDataRow();
        // The default order, read on arrival (the view's first page).
        await expect(dash.dataRows()).toHaveCount(30);
        await expect(firstDataRow).toContainText(`idb${tag}`);
        const defaultOrder = await dash.dataRows().allInnerTexts();

        // "ID": the first click sorts descending, the second ascending, the
        // address recording each (Rules 4–5).
        const idHeader = dash.sortButton('ID');
        await idHeader.click();
        await sortedBy('id', 'descending');
        await expect(firstDataRow).toContainText(`idc${tag}`);
        await idHeader.click();
        await sortedBy('id', 'ascending');
        await expect(firstDataRow).toContainText(`ida${tag}`);

        // A third click on "ID": the sort is off, the address no longer
        // records it but keeps the view; after a reload the rows stand in
        // the default order, the one read on arrival (Rule 5; fn-a5).
        await idHeader.click();
        await sortOff();
        await expect(page).toHaveURL(/[?&]currentViewId=active(&|$)/);
        await expect(firstDataRow).toContainText(`idb${tag}`);
        await page.reload();
        await dash.expectViewHeading('Active submissions', ROWS);
        await sortOff();
        await expect(dash.dataRows()).toHaveText(defaultOrder, {useInnerText: true});

        // "Days": the address follows the same way; every row reads 0 days,
        // so no order between them is judged (fn-s7).
        const daysHeader = dash.sortButton('Days');
        await daysHeader.click();
        await sortedBy('lastActivity', 'descending');
        await expect(dash.daysCells()).toHaveText(Array(30).fill(/^\s*0\s*$/));
        await daysHeader.click();
        await sortedBy('lastActivity', 'ascending');
        await expect(dash.daysCells()).toHaveText(Array(30).fill(/^\s*0\s*$/));

        // The sort on another view: the address names that view and still
        // records the sort by "Days", ascending; back on "Active
        // submissions", one more click turns it off (Rule 5).
        await dash.openView('All in submission stage');
        await dash.expectViewHeading('All in submission stage', ROWS);
        await expect(page).toHaveURL(/[?&]currentViewId=initial-review(&|$)/);
        await sortedBy('lastActivity', 'ascending');
        await dash.openView('Active submissions');
        await expect(page).toHaveURL(/[?&]currentViewId=active(&|$)/);
        await sortedBy('lastActivity', 'ascending');
        await daysHeader.click();
        await sortOff();

        // Paging: pager controls sit under the list; page 2 reads "Showing
        // 31 to 31 of 31" (which rows: A16, not judged), and the address
        // does not record the page (Rules 4–5; the sort legs are the
        // positive control for what the address does record).
        await expect(dash.pager()).toBeVisible();
        await expect(dash.showingLine()).toHaveText(PAGE_ONE);
        const urlOnPageOne = page.url();
        await goToPageTwo();
        await dash.expectViewHeading('Active submissions', ROWS);
        expect(normalizedUrl(page.url())).toBe(normalizedUrl(urlOnPageOne));

        // Sorting from page 2: the address records the sort, and the list
        // stays on page 2, its one row now the lowest ID (Rule 5).
        await idHeader.click();
        await sortedBy('id', 'descending');
        await expect(firstDataRow).toContainText(`ida${tag}`);
        await expect(dash.showingLine()).toHaveText(PAGE_TWO);

        // Searching from page 2: the list starts at page 1; the X in the box
        // clears the phrase.
        await dash.typeSearch('Paged');
        await expect(dash.showingLine()).toHaveText(PAGE_ONE);
        await dash.expectViewHeading('Active submissions', ROWS);
        await dash.clearSearch();
        await expect(dash.showingLine()).toHaveText(PAGE_ONE);

        // Another view from page 2 starts at page 1 (Rule 5).
        await goToPageTwo();
        await dash.openView('All in submission stage');
        await dash.expectViewHeading('All in submission stage', ROWS);
        await expect(dash.showingLine()).toHaveText(PAGE_ONE);
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', ROWS);

        // Control: "ID" clicked until the rows stand highest first, the
        // address recording the sort: a reload brings them back in the same
        // order. The sort kept from page 2 is that one already, so the walk
        // goes once round: ascending, off, descending.
        await sortedBy('id', 'descending');
        await idHeader.click();
        await sortedBy('id', 'ascending');
        await idHeader.click();
        await sortOff();
        await expect(firstDataRow).toContainText(`idb${tag}`);
        await idHeader.click();
        await sortedBy('id', 'descending');
        await expect(firstDataRow).toContainText(`idc${tag}`);
        await expect(dash.dataRows()).toHaveCount(30);
        const sortedOrder = await dash.dataRows().allInnerTexts();
        await page.reload();
        await dash.expectViewHeading('Active submissions', ROWS);
        await sortedBy('id', 'descending');
        await expect(dash.dataRows()).toHaveText(sortedOrder, {useInnerText: true});
    });

    test('S8: triage a new submission', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const manager = `${tag}mg`;
        const se = `${tag}se`;
        const recommender = `${tag}sr`;
        const funding = `${tag}fc`;
        const author = `${tag}au`;
        const FRESH = 'Fresh study';
        const RECOMMENDED = 'Recommended study';
        const ASSISTED = 'Assisted study';
        await ojsApi.createContext({
            tag,
            users: [
                account(manager, 'Mara', 'Manager', ['manager']),
                account(se, 'Sela', 'Sectioneditor', ['sectionEditor']),
                account(recommender, 'Remy', 'Recommender', ['sectionEditor']),
                account(funding, 'Fern', 'Funding', ['funding']),
                account(author, 'Ada', 'Author', ['author']),
            ],
        });
        // Three on the Submission stage: one nobody is assigned to (no
        // Section Editor holds the section, so a submit assigns nobody), one
        // whose Section Editor may only recommend, one with a Funding
        // Coordinator alone (fn-s8).
        await ojsApi.createSubmission({tag, context: tag, submitter: author, title: FRESH});
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: RECOMMENDED,
            participants: [{username: recommender, role: 'sectionEditor', recommendOnly: true}],
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: ASSISTED,
            participants: [{username: funding, role: 'funding'}],
        });

        const page = await (await asUser(manager)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();

        // "Needs editor": the unassigned one and the assistant's list there,
        // the recommending editor's does not; all three list under "All in
        // submission stage" (Rule 2).
        await dash.expectViewCount('Needs editor', 2);
        await dash.openView('Needs editor');
        await dash.expectViewHeading('Needs editor', 2);
        await expect(dash.row(FRESH)).toBeVisible();
        await expect(dash.row(ASSISTED)).toBeVisible();
        await expect(dash.row(RECOMMENDED)).toHaveCount(0);
        await dash.openView('All in submission stage');
        await dash.expectViewHeading('All in submission stage', 3);
        // Only a recommending editor, or only an assistant: their cells
        // offer "Assign Editor", as the unassigned one's does (Rule 9d).
        for (const title of [RECOMMENDED, ASSISTED, FRESH]) {
            await expect(dash.row(title)).toBeVisible();
            await expect(dash.assignEditorButton(dash.row(title))).toBeVisible();
        }

        // "Assign Editor": on "Needs editor", the row's activity cell offers
        // the button; it opens the "Assign Participant" window; assign the
        // Section Editor through it (the form is Stage participants'). A
        // marker on the page's window survives only as long as no reload
        // happens (the "without a reload" read below).
        await dash.openView('Needs editor');
        await dash.expectViewHeading('Needs editor', 2);
        const row = dash.row(FRESH);
        await expect(dash.assignEditorButton(row)).toBeVisible();
        await page.evaluate(() => {
            window.__u23NoReload = true;
        });
        await dash.assignEditorButton(row).click();
        const modal = page
            .getByRole('dialog')
            .filter({has: page.locator('select[name="filterUserGroupId"]')});
        await expect(modal).toContainText('Assign Participant');
        await completeAssignParticipantForm(page, {
            group: 'Section editor',
            name: 'Sectioneditor',
            searchName: 'Sectioneditor',
        });

        // Back on the list: the row has left "Needs editor", whose heading
        // reads "Needs editor (1)" and whose badge moved with it, without a
        // reload (Rules 9d, 13; fn-s8).
        await dash.expectViewHeading('Needs editor', 1);
        await expect(row).toHaveCount(0);
        await expect(dash.row(ASSISTED)).toBeVisible();
        await dash.expectViewCount('Needs editor', 1);
        expect(await page.evaluate(() => window.__u23NoReload === true)).toBe(true);

        // The assigned row: on "All in submission stage", the row's "Assign
        // Editor" button is gone and its activity cell is empty (Rule 9i;
        // another row's button is the positive control). Control: the row
        // still lists there and under "Active submissions".
        await dash.openView('All in submission stage');
        await dash.expectViewHeading('All in submission stage', 3);
        await expect(dash.viewButton(row)).toBeVisible();
        await expect(dash.assignEditorButton(dash.row(ASSISTED))).toBeVisible();
        await expect(dash.assignEditorButton(row)).toHaveCount(0);
        await expect(dash.activityCell(row)).toHaveText(/^\s*$/);
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);
        await expect(row).toBeVisible();
    });

    test('S9: review activity at a glance', async ({asUser, ojsApi, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        // Seven submissions in review, six of them in their first round:
        // "Bare study" with no reviewers, "Pending study" with two requests
        // out and a third reviewer who declined, "Revise study" with
        // revisions requested this round, "Resubmit study" with revisions to
        // be taken to a new round and one request unanswered, "Accepted
        // study" whose single reviewer has accepted (a cancelled status has
        // no key, so the cancel is driven on screen), "Overdue study" with
        // one request out and one reviewer who has accepted (no key seeds a
        // due date, so the editor sets them on screen through "Edit Due
        // Date"), and "Second round study", whose first round's one review
        // was submitted and whose second round has no reviewer. The Funding
        // Coordinator (`assistant.rita`, the default Funding coordinator
        // group, which has the review stage) is assigned to "Pending study"
        // and "Accepted study" (fn-s9).
        await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: 'author.alex', title: `Bare study ${tag}`,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: []}],
        });
        const {submissionId: twoRevId} = await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: 'author.alex', title: `Pending study ${tag}`,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [
                {username: 'reviewer.julia', status: 'invited'},
                {username: 'reviewer.paul', status: 'invited'},
                {username: 'reviewer.amara', status: 'declined'},
            ]}],
            participants: [{username: FUNDING_COORDINATOR, role: 'funding'}],
        });
        const {submissionId: reviseId} = await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: 'author.alex', title: `Revise study ${tag}`,
            decisions: ['sendExternalReview', 'requestRevisions'],
        });
        const {submissionId: resubmitId} = await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: 'author.alex', title: `Resubmit study ${tag}`,
            decisions: ['sendExternalReview', 'resubmit'],
            reviewRounds: [{reviewers: [{username: 'reviewer.paul', status: 'invited'}]}],
        });
        await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: 'author.alex', title: `Second round study ${tag}`,
            decisions: ['sendExternalReview', 'newExternalReviewRound'],
            reviewRounds: [{reviewers: [{username: 'reviewer.julia', status: 'completed'}]}],
        });
        await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: 'author.alex', title: `Accepted study ${tag}`,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: 'reviewer.adam', status: 'accepted'}]}],
            participants: [{username: FUNDING_COORDINATOR, role: 'funding'}],
        });
        await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: 'author.alex', title: `Overdue study ${tag}`,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [
                {username: 'reviewer.paul', status: 'invited'},
                {username: 'reviewer.adam', status: 'accepted'},
            ]}],
        });

        const page = await (await asUser('manager.maya')).newPage();
        const dash = new EditorialDashboardPage(page, JOURNAL);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.typeSearch(tag);
        const rowNoRev = dash.row(`Bare study ${tag}`);
        const rowTwoRev = dash.row(`Pending study ${tag}`);
        await expect(rowNoRev).toBeVisible();
        await expect(rowTwoRev).toBeVisible();
        /** Re-list the tagged rows on a view after someone acted in their
         * own session: a fresh page load, because pressing the view already
         * open does not load the list again. */
        const relist = async (view) => {
            await dash.goto();
            await dash.openView(view);
            await dash.typeSearch(tag);
            await expect(rowTwoRev).toBeVisible({timeout: 30_000});
        };

        // No reviewers yet: the cell offers "Assign Reviewers", which opens
        // the Add Reviewer window (Rule 9e); close it.
        await expect(dash.assignReviewersButton(rowNoRev)).toBeVisible();
        await dash.assignReviewersButton(rowNoRev).click();
        const addReviewerModal = page
            .getByRole('dialog')
            .filter({has: page.locator('.listPanel--selectReviewer')});
        await expect(
            addReviewerModal.getByRole('heading', {name: 'Add Reviewer'})
        ).toBeVisible({timeout: 30_000});
        await expect(
            addReviewerModal.locator('.listPanel--selectReviewer input.pkpSearch__input')
        ).toBeVisible({timeout: 30_000});
        // The window's initial (search) face has no Cancel — close via the
        // side modal's own Close control.
        await addReviewerModal
            .getByRole('button', {name: 'Close', exact: true})
            .first()
            .click();
        await expect(addReviewerModal).toHaveCount(0, {timeout: 30_000});

        // The Stage cell names the round: "Bare study"'s the first, "Second
        // round study"'s the second (Rule 5).
        await expect(dash.stageCell(rowNoRev)).toHaveText(/^\s*Review \(Round 1\)\s*$/);
        await expect(dash.stageCell(dash.row(`Second round study ${tag}`))).toHaveText(/^\s*Review \(Round 2\)\s*$/);

        // Two requests out: two countdown indicators and an icon for the
        // declined reviewer (Rule 10), and the submission lists under
        // "Awaiting reviews" (Rule 2; read below, after the popover legs,
        // from that view).
        const awaiting = dash.activityIndicator(rowTwoRev, /Awaiting Response from the reviewer/);
        await expect(awaiting).toHaveCount(2);
        const declined = dash.activityIndicator(rowTwoRev, /Review Request declined on/);
        await expect(declined).toHaveCount(1);
        // Each indicator read as what it is: the two requests countdown
        // rings with their days, the declined reviewer an icon (Rule 10).
        for (let i = 0; i < 2; i++) {
            await expect(dash.indicatorRingDays(awaiting.nth(i))).toHaveText(/^\s*\d+\s*$/);
            await expect(dash.indicatorIcon(awaiting.nth(i))).toHaveCount(0);
        }
        await expect(dash.indicatorIcon(declined)).toHaveCount(1);
        await expect(dash.indicatorRingDays(declined)).toHaveCount(0);

        // A popover: it names the reviewer and the status, with the three
        // working buttons, and the review type as a pair of icons, which
        // pressed open a small box with its name (Rule 10). The two awaiting
        // indicators carry the same accessible name and arrive in either
        // order, so the one opened is picked by the reviewer its popover
        // names, after both have rendered (ci-triage, 2026-09-13).
        const popover = await dash.openActivityPopoverFor(
            rowTwoRev, /Awaiting Response from the reviewer/, 'Julia Reviewer', {count: 2}
        );
        await expect(popover).toContainText('Awaiting Response from the reviewer');
        await dash.expectPopoverActions(popover, ['Edit Due Date', 'View details', 'Unassign']);
        await expect(dash.reviewTypeBox(popover)).toHaveCount(0);
        await dash.reviewTypeButton(popover).click();
        await expect(dash.reviewTypeBox(popover)).toBeVisible();
        await expect(dash.reviewTypeBox(popover)).toHaveText(new RegExp(`^\\s*${REVIEW_TYPE}\\s*$`));

        // The declined reviewer's popover: "Review Request declined on
        // {date}", with "Resend Review Request", "View details" and "Cancel
        // Reviewer" (the declined row of the Rule 10 table).
        await dash.closeActivityPopover(rowTwoRev);
        await declined.click();
        const declinedPopover = dash.activityPopover(rowTwoRev);
        await expect(declinedPopover).toContainText(/Review Request declined on \d{4}-\d{2}-\d{2}/);
        await expect(declinedPopover).toContainText('Amara Reviewer');
        await dash.expectPopoverActions(declinedPopover, ['Resend Review Request', 'View details', 'Cancel Reviewer']);

        // "View details", pressed there: the window the workflow's Reviewers
        // panel opens for that reviewer appears, titled "Review Details:
        // {title}"; closing it reloads the list.
        await declinedPopover.getByRole('button', {name: 'View details', exact: true}).click();
        /** The open "Review Details: {title}" window, its content in, closed
         * with its "Close"; returns once the list has loaded again. */
        const closeReviewWindow = async () => {
            const win = readReviewWindow(page);
            await expect(win.getByRole('button', {name: 'Confirm', exact: true})).toBeVisible({timeout: 30_000});
            await expect(win).toHaveAccessibleName(new RegExp(`^Review Details:.*Pending study ${tag}`));
            await waitForLegacyFormSettled(page, win);
            const reloaded = dash.listReload();
            await closeSideWindow(win);
            await reloaded;
        };
        await closeReviewWindow();
        await expect(rowTwoRev).toBeVisible({timeout: 30_000});
        await dash.closeActivityPopover(rowTwoRev);

        // The submission lists under "Awaiting reviews".
        await dash.openView('Awaiting reviews');
        await dash.typeSearch(tag);
        await expect(dash.row(`Pending study ${tag}`)).toBeVisible({timeout: 30_000});

        // Reviewer: one of the two accepts the request (the reviewer's own
        // wizard, U28).
        const juliaPage = await (await asUser('reviewer.julia')).newPage();
        await acceptReviewRequest(juliaPage, JOURNAL, twoRevId);

        // The accepted request: back on the list, that reviewer's indicator
        // is still a countdown ring; its popover reads "Ongoing review -
        // request accepted", with "Edit Due Date", "View details" and
        // "Cancel Reviewer" (positive control for the change: the awaiting
        // indicators are down to one).
        await relist('Active submissions');
        const accepted = dash.activityIndicator(rowTwoRev, /Ongoing review - request accepted/);
        await expect(accepted).toHaveCount(1);
        await expect(dash.activityIndicator(rowTwoRev, /Awaiting Response from the reviewer/)).toHaveCount(1);
        await expect(dash.indicatorRingDays(accepted)).toHaveText(/^\s*\d+\s*$/);
        await expect(dash.indicatorIcon(accepted)).toHaveCount(0);
        await accepted.click();
        const acceptedPopover = dash.activityPopover(rowTwoRev);
        await expect(acceptedPopover).toContainText('Ongoing review - request accepted');
        await expect(acceptedPopover).toContainText('Julia Reviewer');
        await dash.expectPopoverActions(acceptedPopover, ['Edit Due Date', 'View details', 'Cancel Reviewer']);
        await dash.closeActivityPopover(rowTwoRev);

        // Reviewer: the same reviewer submits their review.
        await performReview(juliaPage, JOURNAL, twoRevId, {recommendation: 'Accept Submission'});

        // The completed review: that reviewer's indicator is now an icon; its popover reads "Review completed on {date}", names the
        // recommendation (a journal), with "View unread recommendation".
        await relist('Active submissions');
        const completed = dash.activityIndicator(rowTwoRev, /Review completed on/);
        await expect(completed).toHaveCount(1);
        await expect(dash.activityIndicator(rowTwoRev, /Ongoing review - request accepted/)).toHaveCount(0);
        await expect(dash.indicatorIcon(completed)).toHaveCount(1);
        await expect(dash.indicatorRingDays(completed)).toHaveCount(0);
        await completed.click();
        let completedPopover = dash.activityPopover(rowTwoRev);
        await expect(completedPopover).toContainText(/Review completed on \d{4}-\d{2}-\d{2}/);
        await expect(completedPopover).toContainText('Accept Submission');
        await dash.expectPopoverActions(completedPopover, ['View unread recommendation']);

        // Press it, read, and close the window that opens: reopened, the
        // popover offers "View recommendation".
        await completedPopover.getByRole('button', {name: 'View unread recommendation', exact: true}).click();
        await closeReviewWindow();
        await expect(rowTwoRev).toBeVisible({timeout: 30_000});
        await dash.closeActivityPopover(rowTwoRev);
        await dash.activityIndicator(rowTwoRev, /Review completed on/).click();
        completedPopover = dash.activityPopover(rowTwoRev);
        await dash.expectPopoverActions(completedPopover, ['View recommendation']);
        await dash.closeActivityPopover(rowTwoRev);

        // "Reviews submitted": "Pending study" now lists there too; "Second
        // round study", whose only submitted review is its first round's,
        // does not (Rule 2; both stand on "Active submissions").
        const rowSecondRound = dash.row(`Second round study ${tag}`);
        await expect(rowSecondRound).toBeVisible();
        await dash.openView('Reviews submitted');
        await dash.typeSearch(tag);
        await expect(rowTwoRev).toBeVisible({timeout: 30_000});
        await dash.expectViewHeading('Reviews submitted', 1);
        await expect(rowSecondRound).toHaveCount(0);
        await dash.openView('Active submissions');
        await dash.typeSearch(tag);
        await expect(rowSecondRound).toBeVisible({timeout: 30_000});

        // Revisions asked: "Revise study"'s cell reads "Revisions requested
        // from author" and "Resubmit study"'s "Revisions requested from the
        // author to be taken to a new review round" (Rule 9e).
        const revReqCell = dash.activityCell(dash.row(`Revise study ${tag}`));
        await expect(revReqCell).toContainText('Revisions requested from author');
        await expect(revReqCell).not.toContainText('new review round');
        await expect(dash.activityCell(dash.row(`Resubmit study ${tag}`))).toContainText(
            'Revisions requested from the author to be taken to a new review round'
        );

        // Author: the submitter of "Revise study" and "Resubmit study"
        // opens each from My Submissions (the row's "View"), presses
        // "Upload revisions" on its review stage and uploads one revised
        // file through the window that opens (U26 "Revisions Uploaded";
        // fn-s9). The file's row in "Revisions Uploaded" bounds each upload.
        const authorPage = await (await asUser('author.alex')).newPage();
        const authorList = new MySubmissionsPage(authorPage, JOURNAL);
        const authorWorkflow = new WorkflowPage(authorPage, JOURNAL);
        await authorList.goto();
        await authorList.searchFor(tag);
        for (const [title, submissionId] of [[`Revise study ${tag}`, reviseId], [`Resubmit study ${tag}`, resubmitId]]) {
            const authorRow = authorList.row(title);
            await expect(authorRow).toBeVisible({timeout: 30_000});
            await authorWorkflow.openFromRow(authorRow, submissionId);
            const uploadRevisions = authorPage.getByRole('button', {name: 'Upload revisions', exact: true});
            await expect(uploadRevisions).toBeVisible({timeout: 30_000});
            await uploadRevisions.click();
            await uploadViaWizard(authorPage);
            await expect(
                authorPage
                    .getByRole('table', {name: 'Revisions Uploaded', exact: true})
                    .getByRole('row')
                    .filter({hasText: 'article.pdf'})
            ).toHaveCount(1, {timeout: 30_000});
            await authorWorkflow.close();
        }
        await authorPage.close();

        // Revisions delivered: the Journal Manager, back on "Active
        // submissions": "Revise study"'s cell reads "Revisions submitted",
        // "Resubmit study"'s "Revisions submitted" with "New review round to
        // be created" (Rule 9e).
        await relist('Active submissions');
        const revisedCell = dash.activityCell(dash.row(`Revise study ${tag}`));
        const resubmittedCell = dash.activityCell(dash.row(`Resubmit study ${tag}`));
        await expect(revisedCell).toContainText('Revisions submitted');
        await expect(revisedCell).not.toContainText('Revisions requested');
        await expect(revisedCell).not.toContainText('New review round to be created');
        await expect(resubmittedCell).toContainText('Revisions submitted');
        await expect(resubmittedCell).toContainText('New review round to be created');
        await expect(resubmittedCell).not.toContainText('Revisions requested');
        // "Author revisions submitted" lists "Revise study" and not
        // "Resubmit study", whose revisions go to a new round; "Needs
        // reviews" and "Awaiting reviews" both list "Resubmit study", its
        // reviewer unanswered (Rule 2). Then back to "Active submissions".
        await dash.openView('Author revisions submitted');
        await dash.typeSearch(tag);
        await dash.expectViewHeading('Author revisions submitted', 1);
        await expect(dash.row(`Revise study ${tag}`)).toBeVisible({timeout: 30_000});
        await expect(dash.row(`Resubmit study ${tag}`)).toHaveCount(0);
        for (const view of ['Needs reviews', 'Awaiting reviews']) {
            await dash.openView(view);
            await dash.typeSearch(tag);
            await expect(dash.row(`Resubmit study ${tag}`)).toBeVisible({timeout: 30_000});
        }
        await relist('Active submissions');

        // A cancelled reviewer: on "Accepted study", the reviewer's
        // countdown ring's popover reads "Ongoing review - request
        // accepted"; its "Cancel Reviewer" opens the window the workflow's
        // Reviewers panel opens for cancelling that reviewer; cancelled
        // there, the list refetches, the reviewer's indicator is an icon,
        // and its popover reads "Review request cancelled by editor" with
        // "Reinstate Reviewer" as its only action; that opens the Reviewers
        // panel's reinstate window, closed unsubmitted (Rule 10; fn-s9,
        // fn-k). The cell's sentence above the icon is A20's.
        const rowAccepted = dash.row(`Accepted study ${tag}`);
        const ongoing = dash.activityIndicator(rowAccepted, /Ongoing review - request accepted/);
        await expect(ongoing).toHaveCount(1);
        await expect(dash.indicatorRingDays(ongoing)).toHaveText(/^\s*\d+\s*$/);
        await expect(dash.indicatorIcon(ongoing)).toHaveCount(0);
        await ongoing.click();
        const ongoingPopover = dash.activityPopover(rowAccepted);
        await expect(ongoingPopover).toContainText('Ongoing review - request accepted');
        await expect(ongoingPopover).toContainText('Adam Reviewer');
        await ongoingPopover.getByRole('button', {name: 'Cancel Reviewer', exact: true}).click();
        const cancelWindow = legacyModal(page, 'unassignReviewerForm');
        const cancelForm = cancelWindow.locator('form#unassignReviewerForm');
        await expect(cancelForm).toBeVisible({timeout: 30_000});
        await expect(cancelWindow.locator('.tox-tinymce')).toHaveCount(1, {timeout: 30_000});
        await waitForLegacyFormSettled(page, cancelWindow);
        let refetch = dash.listReload();
        await cancelForm.getByRole('button', {name: 'Cancel Reviewer', exact: true}).click();
        await expect(cancelForm).toBeHidden({timeout: 30_000});
        await refetch;
        await dash.closeActivityPopover(rowAccepted);
        const cancelled = dash.activityIndicator(rowAccepted, /Review request cancelled by editor/);
        await expect(cancelled).toHaveCount(1, {timeout: 30_000});
        await expect(dash.activityIndicator(rowAccepted, /Ongoing review/)).toHaveCount(0);
        await expect(dash.indicatorIcon(cancelled)).toHaveCount(1);
        await expect(dash.indicatorRingDays(cancelled)).toHaveCount(0);
        await cancelled.click();
        const cancelledPopover = dash.activityPopover(rowAccepted);
        await expect(cancelledPopover).toContainText('Review request cancelled by editor');
        await expect(cancelledPopover).toContainText('Adam Reviewer');
        await dash.expectPopoverActions(cancelledPopover, ['Reinstate Reviewer']);
        const reinstate = cancelledPopover.getByRole('button', {name: 'Reinstate Reviewer', exact: true});
        await reinstate.click();
        const reinstateWindow = legacyModal(page, 'reinstateReviewerForm');
        await expect(reinstateWindow.locator('form#reinstateReviewerForm')).toBeVisible({timeout: 30_000});
        await expect(
            reinstateWindow.locator('form#reinstateReviewerForm').getByRole('button', {name: 'Reinstate Reviewer', exact: true})
        ).toBeVisible();
        await waitForLegacyFormSettled(page, reinstateWindow);
        refetch = dash.listReload();
        await closeSideWindow(reinstateWindow);
        await refetch;
        await dash.closeActivityPopover(rowAccepted);
        // Closed unsubmitted, the reviewer stays cancelled.
        await expect(dash.activityIndicator(rowAccepted, /Review request cancelled by editor/)).toHaveCount(1);

        // Funding Coordinator: signed in, on "Assigned to me", the declined
        // reviewer's icon on "Pending study" opens "Review Request declined
        // on {date}" with "Resend Review Request", "View details" and
        // "Cancel Reviewer", and the cancelled reviewer's icon on "Accepted
        // study" opens "Review request cancelled by editor" with "Reinstate
        // Reviewer", as the Journal Manager's rows do (Rule 10). Nothing is
        // pressed in them. The rows are read by the tag's search, other
        // seeded rows listing there too (fn-s9); the cell's sentence above
        // the cancelled icon is A20's and is not asserted.
        const fcPage = await (await asUser(FUNDING_COORDINATOR)).newPage();
        const fcDash = new EditorialDashboardPage(fcPage, JOURNAL);
        await fcDash.goto();
        await fcDash.expectViewHeading('Assigned to me');
        await fcDash.typeSearch(tag);
        const fcPending = fcDash.row(`Pending study ${tag}`);
        const fcAccepted = fcDash.row(`Accepted study ${tag}`);
        await expect(fcPending).toBeVisible({timeout: 30_000});
        await expect(fcAccepted).toBeVisible();
        // Positive control of the assigned-only scope: a tagged submission
        // the coordinator is not on is not listed.
        await expect(fcDash.row(`Bare study ${tag}`)).toHaveCount(0);

        const fcDeclined = fcDash.activityIndicator(fcPending, /Review Request declined on/);
        await expect(fcDeclined).toHaveCount(1);
        await expect(fcDash.indicatorIcon(fcDeclined)).toHaveCount(1);
        // Control: the same row's open request reads as for the manager.
        await expect(fcDash.activityIndicator(fcPending, /Awaiting Response from the reviewer/)).toHaveCount(1);
        await fcDeclined.click();
        const fcDeclinedPopover = fcDash.activityPopover(fcPending);
        await expect(fcDeclinedPopover).toContainText(/Review Request declined on \d{4}-\d{2}-\d{2}/);
        await expect(fcDeclinedPopover).toContainText('Amara Reviewer');
        await fcDash.expectPopoverActions(fcDeclinedPopover, ['Resend Review Request', 'View details', 'Cancel Reviewer']);
        await fcDash.closeActivityPopover(fcPending);

        const fcCancelled = fcDash.activityIndicator(fcAccepted, /Review request cancelled by editor/);
        await expect(fcCancelled).toHaveCount(1);
        await expect(fcDash.indicatorIcon(fcCancelled)).toHaveCount(1);
        await fcCancelled.click();
        const fcCancelledPopover = fcDash.activityPopover(fcAccepted);
        await expect(fcCancelledPopover).toContainText('Review request cancelled by editor');
        await expect(fcCancelledPopover).toContainText('Adam Reviewer');
        await fcDash.expectPopoverActions(fcCancelledPopover, ['Reinstate Reviewer']);
        await fcDash.closeActivityPopover(fcAccepted);
        await fcPage.close();

        /**
         * Press "Edit Due Date" in the row's open popover: the window the
         * workflow's Reviewers panel opens for editing that reviewer's
         * assignment ("Edit Review") appears; pick each date on its
         * calendar, save with "OK", and wait for the list's refetch (fn-s9,
         * fn-k). Returns with the popover dismissed.
         */
        const editDueDates = async (row, dates) => {
            await dash.activityPopover(row).getByRole('button', {name: 'Edit Due Date', exact: true}).click();
            const editWindow = legacyModal(page, 'editReviewForm');
            await expect(editWindow.locator('form#editReviewForm')).toBeVisible({timeout: 30_000});
            await expect(editWindow).toContainText('Edit Review');
            await waitForLegacyFormSettled(page, editWindow);
            for (const [field, date] of Object.entries(dates)) {
                await pickDate(page, editWindow, field, date);
            }
            const saved = dash.listReload();
            await saveEditReview(page, editWindow);
            await saved;
            await dash.closeActivityPopover(row);
        };

        // Due tomorrow: the Journal Manager, back on "Active submissions"
        // (the list still searched for the tag), on "Overdue study": the
        // unanswered request's ring (in time: no attention color); "Edit Due
        // Date", "Response Due Date" set to tomorrow and saved: back on the
        // list the ring reads 1 (Rule 10; the day is the site's).
        const rowOverdue = dash.row(`Overdue study ${tag}`);
        const request = dash.activityIndicator(rowOverdue, /Awaiting Response from the reviewer/);
        await expect(request).toHaveCount(1);
        await expect(dash.indicatorRingDays(request)).toHaveText(/^\s*\d+\s*$/);
        await expect(dash.indicatorOverdueColor(request)).toHaveCount(0);
        await request.click();
        await expect(dash.activityPopover(rowOverdue)).toContainText('Paul Reviewer');
        await editDueDates(rowOverdue, {responseDueDate: siteDay(1)});
        await expect(request).toHaveCount(1, {timeout: 30_000});
        await expect(dash.indicatorRingDays(request)).toHaveText(/^\s*1\s*$/);
        await expect(dash.indicatorOverdueColor(request)).toHaveCount(0);

        // From other time zones: the Journal Manager signed in on two more
        // browsers, one 14 hours ahead of the site (UTC+14) and one 11
        // behind it (UTC-11), each read on "Active submissions": "Overdue
        // study"'s unanswered request's ring reads 1 in both (Rule 10;
        // fn-s9). Each browser's own clock offset is the control that it
        // runs in that zone.
        for (const [timezoneId, offsetMinutes] of [['Pacific/Kiritimati', -840], ['Pacific/Pago_Pago', 660]]) {
            const zoneContext = await browser.newContext({
                baseURL, timezoneId, reducedMotion: 'reduce', storageState: {cookies: [], origins: []},
            });
            try {
                const zonePage = await zoneContext.newPage();
                await zonePage.goto(`/index.php/${JOURNAL}/login`);
                await new LoginPage(zonePage).signIn('manager.maya', 'manager.mayamanager.maya');
                expect(await zonePage.evaluate(() => new Date().getTimezoneOffset())).toBe(offsetMinutes);
                const zoneDash = new EditorialDashboardPage(zonePage, JOURNAL);
                await zoneDash.goto();
                await zoneDash.openView('Active submissions');
                await zoneDash.typeSearch(tag);
                const zoneRow = zoneDash.row(`Overdue study ${tag}`);
                await expect(zoneRow).toBeVisible({timeout: 30_000});
                const zoneRequest = zoneDash.activityIndicator(zoneRow, /Awaiting Response from the reviewer/);
                await expect(zoneRequest).toHaveCount(1);
                await expect(zoneDash.indicatorRingDays(zoneRequest)).toHaveText(/^\s*1\s*$/);
                await expect(zoneDash.indicatorOverdueColor(zoneRequest)).toHaveCount(0);
            } finally {
                await zoneContext.close();
            }
        }

        // A request due today: the ring is still an ordinary one and reads
        // 0, its popover "Awaiting response in 0 days on {date}"; "Reviews
        // overdue" lists the submission already (Rules 2, 10).
        await request.click();
        await editDueDates(rowOverdue, {responseDueDate: siteDay(0)});
        await expect(dash.indicatorRingDays(request)).toHaveText(/^\s*0\s*$/, {timeout: 30_000});
        await expect(dash.indicatorOverdueColor(request)).toHaveCount(0);
        await expect(dash.indicatorIcon(request)).toHaveCount(0);
        await request.click();
        await expect(dash.activityPopover(rowOverdue)).toContainText(
            /Awaiting response in 0 days on \d{4}-\d{2}-\d{2}/
        );
        await dash.closeActivityPopover(rowOverdue);
        await dash.openView('Reviews overdue');
        await dash.typeSearch(tag);
        await expect(rowOverdue).toBeVisible({timeout: 30_000});
        await dash.openView('Active submissions');
        await dash.typeSearch(tag);
        await expect(rowOverdue).toBeVisible({timeout: 30_000});

        // A request overdue: "Response Due Date" set to yesterday: the ring
        // takes the attention color, and its popover reads "Review Request
        // overdue by {days} days", with "Edit Due Date", "View details" and
        // "Unassign" (the Rule 10 table).
        await request.click();
        await editDueDates(rowOverdue, {responseDueDate: siteDay(-1)});
        const overdueRequest = dash.activityIndicator(rowOverdue, /Review Request overdue by \d+ days/);
        await expect(overdueRequest).toHaveCount(1, {timeout: 30_000});
        await expect(request).toHaveCount(0);
        await expect(dash.indicatorRingDays(overdueRequest)).toHaveText(/^\s*-?\d+\s*$/);
        await expect(dash.indicatorIcon(overdueRequest)).toHaveCount(0);
        await expect(dash.indicatorOverdueRing(overdueRequest).first()).toBeAttached();
        await overdueRequest.click();
        const overdueRequestPopover = dash.activityPopover(rowOverdue);
        await expect(overdueRequestPopover).toContainText(/Review Request overdue by \d+ days/);
        await expect(overdueRequestPopover).toContainText('Paul Reviewer');
        await dash.expectPopoverActions(overdueRequestPopover, ['Edit Due Date', 'View details', 'Unassign']);
        await dash.closeActivityPopover(rowOverdue);

        // A review due today: the accepted reviewer's ring (in time: no
        // attention color) reads "Ongoing review - request accepted"; both
        // due dates set to today: the indicator turns into a disc filled
        // with the attention color, reading 0, its popover "Review overdue
        // by 0 days" (Rule 10).
        const ongoingReview = dash.activityIndicator(rowOverdue, /Ongoing review - request accepted/);
        await expect(ongoingReview).toHaveCount(1);
        await expect(dash.indicatorRingDays(ongoingReview)).toHaveText(/^\s*\d+\s*$/);
        await expect(dash.indicatorOverdueColor(ongoingReview)).toHaveCount(0);
        await ongoingReview.click();
        await expect(dash.activityPopover(rowOverdue)).toContainText('Ongoing review - request accepted');
        await expect(dash.activityPopover(rowOverdue)).toContainText('Adam Reviewer');
        await editDueDates(rowOverdue, {responseDueDate: siteDay(0), reviewDueDate: siteDay(0)});
        const dueToday = dash.activityIndicator(rowOverdue, /^Review overdue by 0 days/);
        await expect(dueToday).toHaveCount(1, {timeout: 30_000});
        await expect(ongoingReview).toHaveCount(0);
        await expect(dash.indicatorRingDays(dueToday)).toHaveText(/^\s*0\s*$/);
        await expect(dash.indicatorOverdueDisc(dueToday).first()).toBeAttached();
        await expect(dash.indicatorOverdueRing(dueToday)).toHaveCount(0);
        await dueToday.click();
        await expect(dash.activityPopover(rowOverdue)).toContainText('Review overdue by 0 days');

        // A review overdue: both dates set to yesterday from that disc's
        // popover: the disc keeps the attention color, its days inside, and
        // its popover reads "Review overdue by {days} days", with "Edit Due
        // Date", "View details" and "Cancel Reviewer".
        await editDueDates(rowOverdue, {responseDueDate: siteDay(-1), reviewDueDate: siteDay(-1)});
        const overdueReview = dash.activityIndicator(rowOverdue, /^Review overdue by [1-9]\d* days/);
        await expect(overdueReview).toHaveCount(1, {timeout: 30_000});
        await expect(dueToday).toHaveCount(0);
        await expect(dash.indicatorRingDays(overdueReview)).toHaveText(/^\s*-?\d+\s*$/);
        await expect(dash.indicatorIcon(overdueReview)).toHaveCount(0);
        await expect(dash.indicatorOverdueDisc(overdueReview).first()).toBeAttached();
        await expect(dash.indicatorOverdueRing(overdueReview)).toHaveCount(0);
        await overdueReview.click();
        const overdueReviewPopover = dash.activityPopover(rowOverdue);
        await expect(overdueReviewPopover).toContainText(/Review overdue by [1-9]\d* days/);
        await expect(overdueReviewPopover).toContainText('Adam Reviewer');
        await dash.expectPopoverActions(overdueReviewPopover, ['Edit Due Date', 'View details', 'Cancel Reviewer']);
        await dash.closeActivityPopover(rowOverdue);

        // "Reviews overdue": "Overdue study" is listed (Rule 2).
        await dash.openView('Reviews overdue');
        await dash.typeSearch(tag);
        await expect(dash.row(`Overdue study ${tag}`)).toBeVisible({timeout: 30_000});
        await relist('Active submissions');

        // Control: the other reviewer's indicator is still a countdown ring
        // whose popover reads "Awaiting Response from the reviewer".
        const stillAwaiting = dash.activityIndicator(rowTwoRev, /Awaiting Response from the reviewer/);
        await expect(stillAwaiting).toHaveCount(1);
        await stillAwaiting.click();
        await expect(dash.activityPopover(rowTwoRev)).toContainText('Awaiting Response from the reviewer');
        await expect(dash.activityPopover(rowTwoRev)).toContainText('Paul Reviewer');
        await dash.closeActivityPopover(rowTwoRev);
    });

    test('S10: the conflict row', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const combo = `${tag}ma`;
        const author = `${tag}au`;
        // The combo account holds Manager, Author and Reviewer (fn-s10): one
        // submission it submitted, a draft of its own, an unrelated one as
        // the "View" control, and two in review by another author, one it is
        // on as a reviewer and one whose request it refused.
        await ojsApi.createContext({
            tag,
            users: [
                account(combo, 'Mara', 'Combo', ['manager', 'author', 'externalReviewer']),
                account(author, 'Ada', 'Author', ['author']),
            ],
        });
        await ojsApi.createSubmission({tag, context: tag, submitter: combo, title: `own ${tag}`});
        await ojsApi.createSubmission({
            tag, context: tag, submitter: combo, title: `draft ${tag}`, submitted: false,
        });
        await ojsApi.createSubmission({tag, context: tag, submitter: author, title: `other ${tag}`});
        for (const [title, status] of [['revd', 'invited'], ['refused', 'declined']]) {
            await ojsApi.createSubmission({
                tag, context: tag, submitter: author, title: `${title} ${tag}`,
                decisions: ['sendExternalReview'],
                reviewRounds: [{reviewers: [{username: combo, status}]}],
            });
        }

        const page = await (await asUser(combo)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 5);

        // Their own submission's row: the activity cell carries the author's
        // conflict notice and the row offers no button at all: no "View" and
        // no "Assign Editor" (Rule 9a; the notice's role wording is A3's, so
        // the fragments asserted are the ones without it).
        const rowOwn = dash.row(`own ${tag}`);
        await expect(dash.activityCell(rowOwn)).toContainText('You cannot access this submission');
        await expect(dash.activityCell(rowOwn)).toContainText('since you are the author. To view it, go to "My Submissions"');
        await expect(rowOwn.getByRole('button')).toHaveCount(0);

        // The submission they review: its activity cell carries a conflict
        // notice that sends them to "Review Assignments" (judged by that
        // phrase, A3), and the row offers no button either.
        const rowRevd = dash.row(`revd ${tag}`);
        await expect(dash.activityCell(rowRevd)).toContainText('Review Assignments');
        await expect(rowRevd).not.toContainText('My Submissions');
        await expect(rowRevd.getByRole('button')).toHaveCount(0);

        // The request they refused: no conflict notice, and the row keeps
        // its "View".
        const rowRefused = dash.row(`refused ${tag}`);
        await expect(dash.viewButton(rowRefused)).toBeVisible();
        await expect(rowRefused).not.toContainText('You cannot access this submission');
        await expect(rowRefused).not.toContainText('Review Assignments');

        // Control: the other submission's row keeps its "View" (and its
        // "Assign Editor").
        const rowOther = dash.row(`other ${tag}`);
        await expect(dash.viewButton(rowOther)).toBeVisible();
        await expect(dash.assignEditorButton(rowOther)).toBeVisible();

        // Their own incomplete submission: the author's notice and no
        // button; "Delete Incomplete Submissions" gives the row a checkbox,
        // and ticked, deleted and confirmed, the row is gone (Rules 9a, 12).
        const rowDraft = dash.row(`draft ${tag}`);
        await expect(dash.stageCell(rowDraft)).toHaveText(/^\s*Incomplete\s*$/);
        await expect(dash.activityCell(rowDraft)).toContainText('since you are the author. To view it, go to "My Submissions"');
        await expect(rowDraft.getByRole('button')).toHaveCount(0);
        await dash.enterBulkDeleteSelection();
        await expect(dash.rowCheckbox(rowDraft)).toBeVisible();
        await dash.checkRowCheckbox(rowDraft);
        await dash.openBulkDeleteConfirm();
        expect((await dash.confirmBulkDelete()).ok()).toBe(true);
        await dash.expectViewHeading('Active submissions', 4);
        await expect(rowDraft).toHaveCount(0);
        await expect(rowOwn).toBeVisible();

        // "My Submissions as Author": the same submission sits normally
        // under that sidebar group.
        const mySub = new MySubmissionsPage(page, tag);
        await mySub.goto();
        await expect(mySub.menuGroupLink()).toBeVisible();
        const myRow = mySub.row(`own ${tag}`);
        await expect(myRow).toBeVisible();
        await expect(mySub.viewButton(myRow)).toBeVisible();
    });

    test('S11: declined out of editors\' sight', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const manager = `${tag}mg`;
        const se = `${tag}se`;
        const author = `${tag}au`;
        const DECLINED = 'Declined study';
        const OPEN = 'Open study';
        const REVIEW_DECLINED = 'Review declined study';
        await ojsApi.createContext({
            tag,
            users: [
                account(manager, 'Mara', 'Manager', ['manager']),
                account(se, 'Sela', 'Sectioneditor', ['sectionEditor']),
                account(author, 'Ada', 'Author', ['author']),
            ],
        });
        // The Section Editor's two submissions, one declined on screen below
        // and one that stays active, and one declined on its review stage by
        // the seed (fn-s11).
        for (const title of [DECLINED, OPEN]) {
            await ojsApi.createSubmission({
                tag, context: tag, submitter: author, title,
                participants: [{username: se, role: 'sectionEditor'}],
            });
        }
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: REVIEW_DECLINED,
            decisions: ['sendExternalReview', 'decline'],
        });

        // Journal Manager: on "Active submissions", press "View" on the row,
        // note the address, and decline the submission from its Submission
        // stage inside the panel (the "Decline Submission" page is U25's).
        const mgPage = await (await asUser(manager)).newPage();
        const mgDash = new EditorialDashboardPage(mgPage, tag);
        await mgDash.goto();
        await mgDash.expectViewCount('Declined', 1);
        await mgDash.openView('Active submissions');
        await mgDash.expectViewHeading('Active submissions', 2);
        // "Declined study" stands inside "Review declined study" too, in
        // another case, and a row is matched without regard to case.
        const declinedRow = mgDash.dataRows().filter({hasText: DECLINED}).filter({hasNotText: REVIEW_DECLINED});
        await mgDash.viewButton(declinedRow).click();
        await mgDash.expectWorkflowOpen();
        await expect(mgPage).toHaveURL(/workflowSubmissionId=\d+/);
        const address = mgPage.url();
        await mgDash.workflowDialog().getByRole('button', {name: 'Decline Submission', exact: true}).click();
        const decision = new DecisionPage(mgPage);
        await decision.expectOpen('Decline Submission');
        // Records the decision and presses "View Submission Summary" in the
        // window that closes it.
        await decision.completeAll();

        // "View Submission Summary": the dashboard is back with the panel
        // open, and behind it the heading total and the "Declined" badge
        // already count the decision (Rule 13); close the panel.
        await expect(mgPage).toHaveURL(/\/dashboard\/editorial\?.*workflowSubmissionId=\d+/);
        await mgDash.expectWorkflowOpen();
        await mgDash.expectHeadingBehindPanel('Active submissions', 1);
        await mgDash.expectViewCount('Declined', 2);
        await mgDash.closeWorkflow();
        await mgDash.expectViewHeading('Active submissions', 1);
        await expect(mgDash.row(OPEN)).toBeVisible();
        await expect(declinedRow).toHaveCount(0);

        // "Declined": the row is listed with its Stage cell reading
        // "Declined" and its activity cell "Declined during the {stage}
        // stage.", and it keeps "View"; the one declined on its review stage
        // reads that stage (Rule 9b).
        await mgDash.openView('Declined');
        await mgDash.expectViewHeading('Declined', 2);
        const reviewDeclinedRow = mgDash.row(REVIEW_DECLINED);
        for (const [row, stage] of [[declinedRow, 'Submission'], [reviewDeclinedRow, 'Review']]) {
            await expect(row).toBeVisible();
            await expect(mgDash.stageCell(row)).toHaveText(/^\s*Declined\s*$/);
            await expect(mgDash.activityCell(row)).toHaveText(
                new RegExp(`^\\s*Declined during the ${stage} stage\\.\\s*$`)
            );
            await expect(mgDash.viewButton(row)).toBeVisible();
        }

        // Section Editor: "Assigned to me" and "Active submissions" list
        // "Open study" and no longer "Declined study"; their group has no
        // "Needs editor" entry, beside the entries it has. (That no view of
        // theirs lists the declined one is A1.)
        const sePage = await (await asUser(se)).newPage();
        const seDash = new EditorialDashboardPage(sePage, tag);
        await seDash.goto();
        for (const name of ['Assigned to me', 'Active submissions']) {
            await seDash.openView(name);
            await seDash.expectViewHeading(name, 1);
            await expect(seDash.row(OPEN)).toBeVisible();
            await expect(seDash.row(DECLINED)).toHaveCount(0);
        }
        await expect(seDash.viewLink('All in submission stage')).toBeVisible();
        await expect(seDash.viewLink('Needs editor')).toHaveCount(0);

        // Its address, typed by the Section Editor: the panel opens on
        // "Declined study" (Rule 11, note v3).
        await sePage.goto(address);
        await seDash.expectWorkflowOpen();
        await expect(seDash.workflowDialog()).toContainText(DECLINED);

        // Deleted inside the panel: Journal Manager: on "Declined", press
        // "View" on the row, press its stage's "Delete" and confirm the
        // "Delete" dialog (U24's): the panel closes on the refreshed list,
        // from which the row is gone, and the "Declined" badge and the
        // heading total follow within a few seconds (the reads are
        // auto-waited, never a reload; fn-s11).
        await mgPage.evaluate(() => {
            window.__u23NoReload = true;
        });
        const workflow = new WorkflowPage(mgPage, tag);
        await workflow.openFromRow(declinedRow);
        await workflow.deleteSubmission({confirm: true});
        await expect(mgDash.workflowDialog()).toHaveCount(0);
        await expect(declinedRow).toHaveCount(0);
        await expect(reviewDeclinedRow).toBeVisible();
        await mgDash.expectViewCount('Declined', 1);
        await mgDash.expectViewHeading('Declined', 1);
        expect(await mgPage.evaluate(() => window.__u23NoReload === true)).toBe(true);

        // Control: the Journal Manager's own group offers "Declined" and
        // "Needs editor".
        await expect(mgDash.viewLink('Declined')).toBeVisible();
        await expect(mgDash.viewLink('Needs editor')).toBeVisible();
    });

    test('S12: bulk-delete incomplete submissions', async ({page: visitorPage, asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const manager = `${tag}mg`;
        const se = `${tag}se`;
        const authorA = `${tag}au`;
        const authorB = `${tag}ab`;
        await ojsApi.createContext({
            tag,
            users: [
                account(manager, 'Mara', 'Manager', ['manager']),
                account(se, 'Sela', 'Sectioneditor', ['sectionEditor']),
                account(authorA, 'Ada', 'Author', ['author']),
                account(authorB, 'Bea', 'Author', ['author']),
            ],
        });
        // Two incomplete submissions by two different authors and a
        // submitted one (fn-s12).
        await ojsApi.createSubmission({
            tag, context: tag, submitter: authorA, title: 'Draft one', submitted: false,
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: authorB, title: 'Draft two', submitted: false,
        });
        await ojsApi.createSubmission({tag, context: tag, submitter: authorA, title: 'Whole study'});

        const page = await (await asUser(manager)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.goto();
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 3);

        // The incomplete rows: each has its Stage cell reading "Incomplete",
        // offers "Complete submission" (A2: presence only) and has no
        // "View"; the submitted row has "View" (Rules 5, 9c).
        const rowA = dash.row('Draft one');
        const rowB = dash.row('Draft two');
        const rowWhole = dash.row('Whole study');
        for (const row of [rowA, rowB]) {
            await expect(dash.stageCell(row)).toHaveText(/^\s*Incomplete\s*$/);
            await expect(dash.completeSubmissionButton(row)).toBeVisible();
            await expect(dash.viewButton(row)).toHaveCount(0);
        }
        await expect(dash.stageCell(rowWhole)).toHaveText(/^\s*Submission\s*$/);
        await expect(dash.viewButton(rowWhole)).toBeVisible();
        await expect(dash.completeSubmissionButton(rowWhole)).toHaveCount(0);

        // "More Actions" → "Delete Incomplete Submissions" puts the list in
        // selection mode: a checkbox on the two incomplete rows only,
        // "Delete Incomplete Submissions" and "Cancel" above, the delete
        // button disabled until a row is ticked (Rule 12). The submitted row
        // holds a disabled box nobody sees (v12), so its absence is read
        // among the boxes a person can tick.
        await expect(await dash.openMoreActions()).toBeEnabled();
        await dash.bulkDeleteMenuItem().click();
        await expect(dash.bulkDeleteButton()).toBeVisible({timeout: 30_000});
        await expect(dash.selectionCancelButton()).toBeVisible();
        await expect(dash.rowCheckbox(rowA)).toBeVisible();
        await expect(dash.rowCheckbox(rowB)).toBeVisible();
        await dash.expectNoCheckbox(rowWhole);
        await expect(dash.bulkDeleteButton()).toBeDisabled();

        /** Selection mode has ended, nothing deleted: no checkbox, neither
         * button above the list, both incomplete rows still listed. */
        const expectEndedWithNothingDeleted = async () => {
            await dash.expectViewHeading('Active submissions', 3);
            await dash.expectSelectionModeOff(rowWhole);
            await expect(dash.selectionCancelButton()).toHaveCount(0);
            await expect(rowA).toBeVisible();
            await expect(rowB).toBeVisible();
        };

        // "Cancel" above the list, a row ticked: selection mode ends with
        // nothing deleted. This "Cancel" keeps the tick (U22 A9, not
        // asserted), so the page is reloaded, which drops it.
        await dash.checkRowCheckbox(rowA);
        await expect(dash.bulkDeleteButton()).toBeEnabled();
        await dash.selectionCancelButton().click();
        await expectEndedWithNothingDeleted();
        await page.reload();
        await dash.expectViewHeading('Active submissions', 3);

        // "Cancel" in the dialog: the same.
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        const dialog = await dash.openBulkDeleteConfirm();
        await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await expectEndedWithNothingDeleted();

        // A view switch in selection mode: tick one row and open
        // "Published": selection mode has ended, with neither button above
        // the list; back on "Active submissions" no checkbox shows and
        // nothing was deleted.
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await dash.expectRowTicked(rowA);
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 0);
        await expect(dash.bulkDeleteButton()).toHaveCount(0);
        await expect(dash.selectionCancelButton()).toHaveCount(0);
        await dash.openView('Active submissions');
        await expectEndedWithNothingDeleted();

        // A new search in selection mode: tick one row and type Draft: the
        // list holds the two drafts with no checkbox, and neither button
        // shows above it: nothing was deleted (Rule 12); the X in the box
        // restores the view.
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await dash.expectRowTicked(rowA);
        await dash.typeSearch('Draft');
        await dash.expectViewHeading('Active submissions', 2);
        await dash.expectSelectionModeOff(rowA);
        await expect(rowB).toBeVisible();
        await expect(rowWhole).toHaveCount(0);
        await expect(dash.selectionCancelButton()).toHaveCount(0);
        await dash.clearSearch();
        await expectEndedWithNothingDeleted();

        // Delete: tick both and press the button: the confirm dialog reads
        // its sentence; "Confirm" removes both rows, the heading total drops
        // with them, and the sidebar badges follow within a few seconds,
        // without a reload (Rules 12–13).
        await page.evaluate(() => {
            window.__u23NoReload = true;
        });
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await dash.checkRowCheckbox(rowB);
        await dash.openBulkDeleteConfirm();
        await expect(dialog).toContainText(BULK_DELETE_CONFIRM);
        expect((await dash.confirmBulkDelete()).ok()).toBe(true);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(rowA).toHaveCount(0);
        await expect(rowB).toHaveCount(0);
        await expect(rowWhole).toBeVisible();
        await dash.expectViewCount('Active submissions', 1);
        await dash.expectViewCount('Needs editor', 1);
        expect(await page.evaluate(() => window.__u23NoReload === true)).toBe(true);

        // "More Actions" afterwards: with no incomplete row left on the
        // page, "Delete Incomplete Submissions" is grayed out (the entry was
        // enabled above, the positive control).
        await expect(await dash.openMoreActions()).toBeDisabled();
        await dash.closeMoreActions();

        // The author's own list: signed in as one of the drafts' authors, My
        // Submissions no longer lists it (their submitted one is still
        // there), and no email about the deletion arrived: a password reset
        // asked for afterwards is the only message in their mailbox.
        const authorPage = await (await asUser(authorA)).newPage();
        const mySub = new MySubmissionsPage(authorPage, tag);
        await mySub.goto();
        await mySub.openView('Active submissions');
        await mySub.expectViewHeading('Active submissions', 1);
        await expect(mySub.row('Whole study')).toBeVisible();
        await expect(mySub.row('Draft one')).toHaveCount(0);
        await mySub.openView('Incomplete submissions');
        await mySub.expectViewHeading('Incomplete submissions', 0);
        await expect(mySub.row('Draft one')).toHaveCount(0);
        const mailbox = `${authorA}@mail.test`;
        const reset = new LostPasswordPage(visitorPage);
        await reset.gotoContext(tag);
        await reset.request(mailbox);
        await pkpMail.find({to: mailbox, subject: RESET_SUBJECT});
        expect(await pkpMail.count({to: mailbox}), 'the author received the control alone').toBe(1);

        // Control: a Section Editor's dashboard shows no "More Actions"
        // button at all (positive control: the neighboring "Filters"
        // control renders).
        const sePage = await (await asUser(se)).newPage();
        const seDash = new EditorialDashboardPage(sePage, tag);
        await seDash.goto();
        await expect(seDash.filtersButton()).toBeVisible();
        await expect(seDash.moreActionsButton()).toHaveCount(0);
    });

    test('S13: issue filter and scheduled rows', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        const ISSUE = 'Vol. 2 No. 1 (2015)';
        // Scheduled from Production into the seeded unpublished issue, plus
        // a second, active submission in no issue (fn-s13).
        await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: 'author.alex', title: `sched ${tag}`,
            decisions: ['skipExternalReview', 'sendToProduction'],
            published: true,
            issue: {volume: 2, number: 1, year: 2015},
        });
        await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: 'author.alex', title: `noiss ${tag}`,
        });

        const page = await (await asUser('manager.maya')).newPage();
        const dash = new EditorialDashboardPage(page, JOURNAL);
        await dash.goto();

        // The scheduled row: its activity cell reads "To be published in
        // issue {issue}" and its Stage cell "Scheduled" (Rule 9h).
        await dash.openView('Scheduled for publication');
        await dash.typeSearch(tag);
        await dash.expectViewHeading('Scheduled for publication', 1);
        const schedRow = dash.row(`sched ${tag}`);
        await expect(schedRow).toBeVisible();
        await expect(dash.stageCell(schedRow)).toHaveText(/^\s*Scheduled\s*$/);
        await expect(dash.activityCell(schedRow)).toHaveText(
            new RegExp(`^\\s*To be published in issue ${ISSUE.replace(/[.()]/g, '\\$&')}\\s*$`)
        );

        // The views: it lists there and no longer under "Active
        // submissions" (the tag search there finds only the active one, the
        // positive control for the absence).
        await dash.openView('Active submissions');
        await dash.typeSearch(tag);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`noiss ${tag}`)).toBeVisible();
        await expect(schedRow).toHaveCount(0);

        // Finding the issue: "Vol" and "vol. 2" offer nothing; "Vol. 2",
        // "No. 1" and "2015", each typed in place of the last, offer the
        // issue (Fields table, v9). Each read waits for the field's own
        // answer to the whole phrase.
        await dash.openFilters();
        const issueOption = dash.suggestOptions().filter({hasText: ISSUE});
        for (const phrase of ['Vol', 'vol. 2']) {
            expect(await dash.typeInSuggestField('Issues', phrase), `issues answered for "${phrase}"`).toEqual([]);
            await expect(dash.suggestOptions()).toHaveCount(0);
        }
        for (const phrase of ['Vol. 2', 'No. 1', '2015']) {
            await dash.typeInSuggestField('Issues', phrase);
            await expect(issueOption).toBeVisible();
        }

        // "Issues": pick the issue and apply: the active submission, in no
        // issue, drops out under the issue's chip.
        await dash.pickSuggestOption(ISSUE);
        await dash.applyFilters();
        await expect(dash.filterChip(ISSUE)).toBeVisible();
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.noItemsRow()).toBeVisible();

        // The same filter on "Scheduled for publication": the chip still
        // shows there, and the scheduled submission is listed (Rule 8a; the
        // switch empties the search box, so the tag is typed again).
        await dash.openView('Scheduled for publication');
        await expect(dash.filterChip(ISSUE)).toBeVisible();
        await dash.typeSearch(tag);
        await dash.expectViewHeading('Scheduled for publication', 1);
        await expect(schedRow).toBeVisible();

        // Control: back on "Active submissions", still under the chip,
        // "Clear Filters" beside it brings the active submission back.
        await dash.openView('Active submissions');
        await expect(dash.filterChip(ISSUE)).toBeVisible();
        await dash.typeSearch(tag);
        await dash.expectViewHeading('Active submissions', 0);
        await dash.clearFiltersButton().click();
        await expect(dash.filterChip(ISSUE)).toHaveCount(0);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(`noiss ${tag}`)).toBeVisible();
    });

    test('S16: refused at the address', async ({asUser}) => {
        test.slow();
        // The seeded journal's Author-only account (fn-s16) types the
        // editorial dashboard's address by hand: the access-denied page, a
        // plain page, shows its sentence and no dashboard.
        const authorPage = await (await asUser('author.alex')).newPage();
        await authorPage.goto(`/index.php/${JOURNAL}/dashboard/editorial`);
        await expect(authorPage.getByText(ACCESS_DENIED)).toBeVisible({timeout: 30_000});
        await expect(authorPage.getByRole('heading', {name: /^Assigned to me/})).toHaveCount(0);
        await expect(authorPage.locator('#app-nav')).toHaveCount(0);
        await expect(authorPage.getByRole('dialog')).toHaveCount(0);

        // Control: the Journal Manager at the same address gets the
        // dashboard.
        const mgPage = await (await asUser('manager.maya')).newPage();
        const dash = new EditorialDashboardPage(mgPage, JOURNAL);
        await dash.goto();
        await dash.expectViewHeading('Assigned to me');
        await expect(mgPage.getByText(ACCESS_DENIED)).toHaveCount(0);
        await expect(dash.menuGroupLink()).toBeVisible();
    });

    test('S17: a review confirmed, with and without a minimum', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const MINIMUM_SENTENCE =
            'Minimum required number of reviews have been confirmed. A decision is needed.';
        const ALL_CONFIRMED_SENTENCE = 'All reviews are confirmed and a decision is needed.';
        // Three scratch journals: one at the install default of "Minimum
        // Confirmed Reviews Required" (no `review` key), one with it set to
        // 1 and one to 2; each holds "Done study" in review, whose single
        // reviewer has submitted their review. Beside it, the journal at the
        // default holds "Thanked study", seeded the same way; the journal at
        // 1 "Waiting study", whose round holds the same reviewer's submitted
        // review and a second reviewer's unanswered request; and the journal
        // at 2 "Refused study", whose only reviewer declined (fn-s17).
        const seedJournal = async (suffix, contextExtras, extra = null) => {
            const tag = makeTag(`s17${suffix}`, testInfo);
            const manager = `${tag}mg`;
            const author = `${tag}au`;
            const reviewer = `${tag}rv`;
            const secondReviewer = `${tag}rw`;
            await ojsApi.createContext({
                tag,
                ...contextExtras,
                users: [
                    account(manager, 'Mara', 'Manager', ['manager']),
                    account(author, 'Ada', 'Author', ['author']),
                    account(reviewer, 'Rita', 'Reviewer', ['externalReviewer']),
                    account(secondReviewer, 'Rua', 'Reviewer', ['externalReviewer']),
                ],
            });
            await ojsApi.createSubmission({
                tag, context: tag, submitter: author, title: `Done study ${tag}`,
                decisions: ['sendExternalReview'],
                reviewRounds: [{reviewers: [{username: reviewer, status: 'completed'}]}],
            });
            if (extra === 'thanked') {
                await ojsApi.createSubmission({
                    tag, context: tag, submitter: author, title: `Thanked study ${tag}`,
                    decisions: ['sendExternalReview'],
                    reviewRounds: [{reviewers: [{username: reviewer, status: 'completed'}]}],
                });
            }
            if (extra === 'waiting') {
                await ojsApi.createSubmission({
                    tag, context: tag, submitter: author, title: `Waiting study ${tag}`,
                    decisions: ['sendExternalReview'],
                    reviewRounds: [{reviewers: [
                        {username: reviewer, status: 'completed'},
                        {username: secondReviewer, status: 'invited'},
                    ]}],
                });
            }
            if (extra === 'refused') {
                await ojsApi.createSubmission({
                    tag, context: tag, submitter: author, title: `Refused study ${tag}`,
                    decisions: ['sendExternalReview'],
                    reviewRounds: [{reviewers: [{username: reviewer, status: 'declined'}]}],
                });
            }
            const page = await (await asUser(manager)).newPage();
            const dash = new EditorialDashboardPage(page, tag);
            return {tag, page, dash};
        };
        const withMinimum = await seedJournal('m', {review: {numReviewsPerSubmission: 1}}, 'waiting');
        const withTwo = await seedJournal('t', {review: {numReviewsPerSubmission: 2}}, 'refused');
        const atDefault = await seedJournal('d', {}, 'thanked');

        /**
         * Confirm a row's submitted review from its popover: "View unread
         * recommendation" opens the "Review Details: {title}" window the
         * workflow's Reviewers panel opens; "Confirm" there (U27) closes it
         * and the list refreshes. Returns after the popover is dismissed.
         */
        const confirmReview = async ({page, dash, tag}, title = 'Done study') => {
            const row = dash.row(`${title} ${tag}`);
            const completed = dash.activityIndicator(row, /Review completed on/);
            await expect(completed).toHaveCount(1, {timeout: 30_000});
            await completed.click();
            const popover = dash.activityPopover(row);
            await expect(popover).toContainText(/Review completed on \d{4}-\d{2}-\d{2}/);
            await popover.getByRole('button', {name: 'View unread recommendation', exact: true}).click();
            const win = readReviewWindow(page);
            await expect(win.getByRole('button', {name: 'Confirm', exact: true})).toBeVisible({timeout: 30_000});
            await expect(win).toHaveAccessibleName(new RegExp(`^Review Details:.*${title} ${tag}`));
            await waitForLegacyFormSettled(page, win);
            const refetch = dash.listReload();
            await confirmReviewIn(page, win);
            await refetch;
            await expect(row).toBeVisible({timeout: 30_000});
            await dash.closeActivityPopover(row);
        };

        /** The confirmed review's popover reads "Review was confirmed by
         * editor", with "View recommendation" (the confirmed row of the
         * Rule 10 table). */
        const expectConfirmedPopover = async ({dash, tag}, title = 'Done study') => {
            const row = dash.row(`${title} ${tag}`);
            const confirmed = dash.activityIndicator(row, /Review was confirmed by editor/);
            await expect(confirmed).toHaveCount(1, {timeout: 30_000});
            await expect(dash.activityIndicator(row, /Review completed on/)).toHaveCount(0);
            await confirmed.click();
            const popover = dash.activityPopover(row);
            await expect(popover).toContainText('Review was confirmed by editor');
            await dash.expectPopoverActions(popover, ['View recommendation']);
            await dash.closeActivityPopover(row);
        };

        // Before: on each journal "Done study"'s activity cell shows the
        // reviewer's indicator alone, no sentence, and the submission lists
        // under "Reviews submitted" (beside the journal's second seeded
        // submission where it has one); on the journals set to 1 and to 2
        // it lists under "Needs reviews" too.
        for (const [journal, submitted] of [[withMinimum, 2], [withTwo, 1], [atDefault, 2]]) {
            const {dash, tag} = journal;
            await dash.goto();
            await dash.expectViewCount('Reviews submitted', submitted);
            await dash.openView('Reviews submitted');
            await dash.expectViewHeading('Reviews submitted', submitted);
            const row = dash.row(`Done study ${tag}`);
            await expect(row).toBeVisible();
            await expect(dash.activityCell(row).getByRole('button')).toHaveCount(1);
            await expect(dash.activityIndicator(row, /Review completed on/)).toHaveCount(1);
            await expect(dash.activityCell(row)).not.toContainText('decision is needed');
            await expect(dash.activityCell(row)).not.toContainText('confirmed');
        }
        for (const [journal, needing] of [[withMinimum, 2], [withTwo, 2]]) {
            await journal.dash.expectViewCount('Needs reviews', needing);
            await journal.dash.openView('Needs reviews');
            await journal.dash.expectViewHeading('Needs reviews', needing);
            await expect(journal.dash.row(`Done study ${journal.tag}`)).toBeVisible();
        }

        // Journal Manager confirms, on the journal set to 1.
        await withMinimum.dash.openView('Active submissions');
        await withMinimum.dash.expectViewHeading('Active submissions', 2);
        await confirmReview(withMinimum);

        // The confirmed review: the popover now reads "Review was confirmed
        // by editor", with "View recommendation".
        await expectConfirmedPopover(withMinimum);

        // With a minimum set: the activity cell reads the minimum-required
        // sentence (Rule 9e).
        const minRow = withMinimum.dash.row(`Done study ${withMinimum.tag}`);
        await expect(withMinimum.dash.activityCell(minRow)).toContainText(MINIMUM_SENTENCE);
        await expect(withMinimum.dash.activityCell(minRow)).not.toContainText(ALL_CONFIRMED_SENTENCE);

        // A reviewer still outstanding: on the same journal, "Waiting
        // study"'s submitted review confirmed the same way: its cell reads
        // the minimum-required sentence, though its other reviewer's request
        // is still unanswered (Rule 9e).
        const waitingRow = withMinimum.dash.row(`Waiting study ${withMinimum.tag}`);
        await expect(withMinimum.dash.activityCell(waitingRow)).not.toContainText('decision is needed');
        await confirmReview(withMinimum, 'Waiting study');
        await expectConfirmedPopover(withMinimum, 'Waiting study');
        await expect(withMinimum.dash.activityCell(waitingRow)).toContainText(MINIMUM_SENTENCE);
        await expect(withMinimum.dash.activityCell(waitingRow)).not.toContainText(ALL_CONFIRMED_SENTENCE);
        await expect(
            withMinimum.dash.activityIndicator(waitingRow, /Awaiting Response from the reviewer/)
        ).toHaveCount(1);

        // Below the minimum: on the journal set to 2, "Done study"'s review
        // confirmed the same way: its cell still shows the reviewer's
        // indicator alone, no sentence, and the submission still lists under
        // "Needs reviews" (Rule 9e; the confirmed popover is the positive
        // control that the confirmation landed). "Refused study"'s cell
        // shows the declined reviewer's icon alone, no sentence either.
        await withTwo.dash.openView('Active submissions');
        await withTwo.dash.expectViewHeading('Active submissions', 2);
        await confirmReview(withTwo);
        await expectConfirmedPopover(withTwo);
        const twoRow = withTwo.dash.row(`Done study ${withTwo.tag}`);
        await expect(withTwo.dash.activityCell(twoRow).getByRole('button')).toHaveCount(1);
        await expect(withTwo.dash.activityCell(twoRow)).not.toContainText('decision is needed');
        await expect(withTwo.dash.activityCell(twoRow)).not.toContainText(MINIMUM_SENTENCE);
        const refusedRow = withTwo.dash.row(`Refused study ${withTwo.tag}`);
        await expect(withTwo.dash.activityIndicator(refusedRow, /Review Request declined on/)).toHaveCount(1);
        await expect(withTwo.dash.activityCell(refusedRow).getByRole('button')).toHaveCount(1);
        await expect(withTwo.dash.activityCell(refusedRow)).not.toContainText('decision is needed');
        await withTwo.dash.openView('Needs reviews');
        await withTwo.dash.expectViewHeading('Needs reviews', 2);
        await expect(withTwo.dash.row(`Done study ${withTwo.tag}`)).toBeVisible();
        await withTwo.dash.expectViewCount('Needs reviews', 2);

        // At the default: the same confirmation on the journal at the
        // default ends with the all-confirmed sentence.
        await atDefault.dash.openView('Active submissions');
        await atDefault.dash.expectViewHeading('Active submissions', 2);
        await confirmReview(atDefault);
        await expectConfirmedPopover(atDefault);
        const defRow = atDefault.dash.row(`Done study ${atDefault.tag}`);
        await expect(atDefault.dash.activityCell(defRow)).toContainText(ALL_CONFIRMED_SENTENCE);
        await expect(atDefault.dash.activityCell(defRow)).not.toContainText(MINIMUM_SENTENCE);

        // Thanked by a decision: on the same journal, "View" on "Thanked
        // study"'s row; in the panel "Request Revisions", "Revisions will
        // not be subject to a new round of peer reviews.", and the decision
        // completed on its own page through "Notify Reviewers", its email
        // not skipped (U26 decisions; fn-s17); "View Submission Summary"
        // pressed in the window that closes it, and the panel closed: the
        // row's cell reads "Revisions requested from author" and the
        // reviewer's indicator popover "Review was confirmed by editor",
        // with "View recommendation" (Rule 10).
        const thankedRow = atDefault.dash.row(`Thanked study ${atDefault.tag}`);
        await expect(atDefault.dash.activityIndicator(thankedRow, /Review completed on/)).toHaveCount(1);
        const thankedFrame = new WorkflowPage(atDefault.page, atDefault.tag);
        await thankedFrame.openFromRow(thankedRow);
        const thankedStage = new ReviewStageWorkflow(atDefault.page, atDefault.tag);
        await thankedStage.clickRequestRevisions({newRound: false});
        const decision = new DecisionPage(atDefault.page);
        await decision.expectOpen('Request Revisions');
        await decision.continueStep();
        await decision.expectOpen('Request Revisions: Notify Reviewers');
        await decision.record();
        await expect(atDefault.page).toHaveURL(/\/dashboard\/editorial\?.*workflowSubmissionId=\d+/);
        await thankedFrame.close();
        await expect(thankedRow).toBeVisible({timeout: 30_000});
        await expect(atDefault.dash.activityCell(thankedRow)).toContainText('Revisions requested from author', {timeout: 30_000});
        await expectConfirmedPopover(atDefault, 'Thanked study');

        // Control: on the journal set to 1, "Needs reviews" no longer lists
        // "Done study" once its review is confirmed (positive control:
        // "Reviews submitted" still does).
        await withMinimum.dash.goto();
        await withMinimum.dash.openView('Needs reviews');
        await withMinimum.dash.expectViewHeading('Needs reviews', 0);
        await expect(withMinimum.dash.row(`Done study ${withMinimum.tag}`)).toHaveCount(0);
        await expect(withMinimum.dash.noItemsRow()).toBeVisible();
        await withMinimum.dash.expectViewCount('Needs reviews', 0);
        await withMinimum.dash.openView('Reviews submitted');
        await withMinimum.dash.expectViewHeading('Reviews submitted', 2);
        await expect(withMinimum.dash.row(`Done study ${withMinimum.tag}`)).toBeVisible();
    });

    test('S18: recommending editors on board', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s18', testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        const reviewer = `${tag}rv`;
        const decider = `${tag}sd`;
        const recommender = `${tag}sr`;
        const second = `${tag}st`;
        const SENTENCE = 'Recommending Editors are tasked to advise the next steps for this submission';
        const BY_YOU = 'Recommendation has been made by you.';
        const BARE = `Recommend bare study ${tag}`;
        const PENDING = `Recommend pending study ${tag}`;
        // Three Section Editors holding no section (a submit auto-assigns
        // nobody); two submissions in review, each with a deciding and a
        // recommend-only Section Editor assigned who has recorded nothing:
        // "Recommend bare study" with no reviewers, "Recommend pending
        // study" with one request out and a second recommender (fn-s18).
        await ojsApi.createContext({
            tag,
            users: [
                account(manager, 'Mara', 'Manager', ['manager']),
                account(author, 'Ada', 'Author', ['author']),
                account(reviewer, 'Rita', 'Reviewer', ['externalReviewer']),
                account(decider, 'Dora', 'Decider', ['sectionEditor']),
                account(recommender, 'Remy', 'Recommender', ['sectionEditor']),
                account(second, 'Sue', 'Secondrec', ['sectionEditor']),
            ],
        });
        const team = [
            {username: decider, role: 'sectionEditor'},
            {username: recommender, role: 'sectionEditor', recommendOnly: true},
        ];
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: BARE,
            decisions: ['sendExternalReview'],
            participants: team,
            reviewRounds: [{reviewers: []}],
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: PENDING,
            decisions: ['sendExternalReview'],
            participants: [...team, {username: second, role: 'sectionEditor', recommendOnly: true}],
            reviewRounds: [{reviewers: [{username: reviewer, status: 'invited'}]}],
        });

        // The recommending editor, on "Assigned to me": "Recommend bare
        // study"'s cell offers "Assign Reviewers", and "Recommend pending
        // study"'s shows the reviewer's countdown ring, whose popover reads
        // "Awaiting Response from the reviewer" (Rule 9f, read as 9e).
        const recPage = await (await asUser(recommender)).newPage();
        const recDash = new EditorialDashboardPage(recPage, tag);
        await recDash.goto();
        await recDash.expectViewHeading('Assigned to me', 2);
        const recBare = recDash.row(BARE);
        const recPending = recDash.row(PENDING);
        await expect(recDash.assignReviewersButton(recBare)).toBeVisible();
        await expect(recDash.activityCell(recBare)).not.toContainText(SENTENCE);
        const ring = recDash.activityIndicator(recPending, /Awaiting Response from the reviewer/);
        await expect(ring).toHaveCount(1);
        await expect(recDash.indicatorRingDays(ring)).toHaveText(/^\s*\d+\s*$/);
        await expect(recDash.activityCell(recPending)).not.toContainText(SENTENCE);
        await ring.click();
        const popover = recDash.activityPopover(recPending);
        await expect(popover).toContainText('Awaiting Response from the reviewer');
        await expect(popover).toContainText('Rita Reviewer');
        await recDash.closeActivityPopover(recPending);

        // The deciding editor, on "Assigned to me": both cells read the
        // sentence, with no "Assign Reviewers" button and no indicator (the
        // cell holds no button at all; the recommending editor's reads above
        // are the positive control for both).
        const decPage = await (await asUser(decider)).newPage();
        const decDash = new EditorialDashboardPage(decPage, tag);
        await decDash.goto();
        await decDash.expectViewHeading('Assigned to me', 2);
        for (const title of [BARE, PENDING]) {
            const row = decDash.row(title);
            await expect(decDash.activityCell(row)).toHaveText(new RegExp(`^\\s*${SENTENCE}\\s*$`));
            await expect(decDash.assignReviewersButton(row)).toHaveCount(0);
            await expect(decDash.activityCellButtons(row)).toHaveCount(0);
            await expect(decDash.viewButton(row)).toBeVisible();
        }

        // The Journal Manager, assigned to neither, on "Active submissions":
        // "Recommend pending study"'s cell reads the sentence too, with no
        // indicator.
        const mgPage = await (await asUser(manager)).newPage();
        const mgDash = new EditorialDashboardPage(mgPage, tag);
        await mgDash.goto();
        await mgDash.openView('Active submissions');
        await mgDash.expectViewHeading('Active submissions', 2);
        const mgPending = mgDash.row(PENDING);
        await expect(mgDash.activityCell(mgPending)).toHaveText(new RegExp(`^\\s*${SENTENCE}\\s*$`));
        await expect(mgDash.activityCellButtons(mgPending)).toHaveCount(0);
        await expect(mgDash.activityIndicator(mgPending, /Awaiting Response from the reviewer/)).toHaveCount(0);

        /** Record "Recommend Accept" on "Recommend pending study" from its
         * row's "View", on the page the decision has of its own, and close
         * the panel its "View Submission Summary" comes back with (U26). */
        const recommendAccept = async (page, dash) => {
            await dash.viewButton(dash.row(PENDING)).click();
            await dash.expectWorkflowOpen();
            await new ReviewStageWorkflow(page, tag).decisionButton('Recommend Accept').click();
            const decision = new DecisionPage(page);
            await decision.expectOpen('Recommend Accept');
            await decision.completeAll();
            await dash.closeWorkflow();
        };
        /** The pending submission's cell as the deciding editor and as the
         * Journal Manager find it, each list loaded anew. */
        const expectDecidersRead = async (text) => {
            await decDash.goto();
            await decDash.expectViewHeading('Assigned to me', 2);
            await expect(decDash.activityCell(decDash.row(PENDING))).toContainText(text);
            await mgDash.goto();
            await mgDash.openView('Active submissions');
            await mgDash.expectViewHeading('Active submissions', 2);
            await expect(mgDash.activityCell(mgPending)).toContainText(text);
        };

        // The first recommendation: on the first recommending editor's list
        // the cell reads "Recommendation has been made by you."; the
        // deciding editor and the Journal Manager read "An editorial
        // recommendation has been received" (Rule 9f).
        await recommendAccept(recPage, recDash);
        await expect(recDash.activityCell(recPending)).toContainText(BY_YOU);
        await expectDecidersRead('An editorial recommendation has been received');

        // Both in: the second recommending editor records the same.
        const secPage = await (await asUser(second)).newPage();
        const secDash = new EditorialDashboardPage(secPage, tag);
        await secDash.goto();
        await secDash.expectViewHeading('Assigned to me', 1);
        await recommendAccept(secPage, secDash);
        await expect(secDash.activityCell(secDash.row(PENDING))).toContainText(BY_YOU);
        await expectDecidersRead('All editorial recommendations have been received, and a decision is required.');

        // Revisions requested by the deciding editor, without a new review
        // round (U26 decisions): their cell and the Journal Manager's read
        // it; the first recommending editor's keeps its own sentence.
        const decWorkflow = new ReviewStageWorkflow(decPage, tag);
        await decDash.viewButton(decDash.row(PENDING)).click();
        await decDash.expectWorkflowOpen();
        await decWorkflow.clickRequestRevisions({newRound: false});
        const decision = new DecisionPage(decPage);
        await decision.expectOpen('Request Revisions');
        await decision.completeAll();
        await decDash.closeWorkflow();
        await expectDecidersRead('Revisions requested from author');
        await recDash.goto();
        await recDash.expectViewHeading('Assigned to me', 2);
        await expect(recDash.activityCell(recPending)).toContainText(BY_YOU);

        // A new round, recorded by the deciding editor: the tasked sentence
        // is back for them and the Journal Manager; the first recommending
        // editor's cell offers "Assign Reviewers".
        await decDash.viewButton(decDash.row(PENDING)).click();
        await decDash.expectWorkflowOpen();
        await createNewReviewRound(decPage, decWorkflow, 2);
        await decDash.closeWorkflow();
        await expectDecidersRead(SENTENCE);
        await recDash.goto();
        await recDash.expectViewHeading('Assigned to me', 2);
        await expect(recDash.assignReviewersButton(recPending)).toBeVisible();
        await expect(recDash.activityCell(recPending)).not.toContainText(BY_YOU);

        // Control: on "Active submissions", "Recommend bare study"'s cell
        // offers the Journal Manager "Assign Reviewers", its first round
        // having no reviewer yet.
        const mgBare = mgDash.row(BARE);
        await expect(mgDash.assignReviewersButton(mgBare)).toBeVisible();
        await expect(mgDash.activityCell(mgBare)).not.toContainText(SENTENCE);
    });
});
