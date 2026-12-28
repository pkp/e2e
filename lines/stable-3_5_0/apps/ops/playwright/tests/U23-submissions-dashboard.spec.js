// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U23-submissions-dashboard.spec.js
 *
 * Submissions dashboard (editorial) — the OPS suite of stable-3_5_0, one
 * test per canonical scenario the spec runs on a preprint server, in its
 * own words (Preprint Server Manager, Moderator, "Assigned to Moderator",
 * the single Production stage): the common scenarios 1, 2, 4 to 7, 10 to 12
 * and 16, and the OPS scenario 15. Scenario 3 searches a word of an
 * abstract, which is found only once the queued jobs have run, so its test
 * is in `serial/U23-submissions-dashboard.spec.js`. Scenarios 8, 9, 13, 14,
 * 17 and 18, and the bullets badged {OJS}, {OMP} or {OJS OMP}, are not run
 * here.
 * Spec: lines/stable-3_5_0/docs/specs/U23-submissions-dashboard.md
 *
 * Deliberately NOT covered (register IDs; PRINCIPLES M3): A1, A2, A3, A8,
 * A9, A10, A15, A16, A18, A19, A22, A23, A24, A25, and My Submissions' A9
 * and A11. (A20, A26, A27, A28, OMP1 and OMP2 are the other apps'.)
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only. S6, S15 and S16 run on publicknowledge and read their own
 * rows through the list's search box; every other test has a scratch server
 * of its own with throwaway accounts, so the counts and badges are its own,
 * and its section has an abstract word limit stored (`SECTIONS`), without
 * which the workflow's "Title & Abstract" answers with an "Error" window.
 * No seed makes a submission idle, so "Days since last activity" at 30
 * leaves an empty list (fn-s5). S12's silent mailbox is bounded by a
 * password reset the same author asks for afterwards (A8). All tests here
 * run in the parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {EditorialDashboardPage} = require('../pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');
const {DecisionPage} = require('../pages/DecisionPage.js');
const {freshLogin, anonContext, LostPasswordPage} = require('../pages/LoginSessionsPages.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');

const SERVER = 'publicknowledge';
const ACCESS_DENIED = 'The current role does not have access to this operation.';
const BULK_DELETE_CONFIRM =
    'Are you sure you want to delete the selected items? This action cannot be undone. Please confirm to proceed.';
const COLUMNS = ['ID', 'Submissions', 'Stage', 'Days', 'Editorial Activity', 'Actions'];
const DAYS_FILTER = 'Days since last activity';
/** The OPS label of the "Assigned To Editor" filter field (Fields table). */
const ASSIGNED_FILTER = 'Assigned to Moderator';

/** A scratch server's one section, its abstract word limit stored as 0. */
const SECTIONS = [{title: 'Preprints', abbrev: 'PRE'}];

/** An abstract with no digit and no word a test searches for. */
const ABSTRACT = 'A plain abstract.';

/** The OPS editorial view roster (spec Rule 2), in sidebar order. */
const OPS_EDITORIAL_VIEWS = [
    'Assigned to me',
    'Active submissions',
    'All in production stage',
    'Scheduled for publication',
    'Published',
    'Declined',
];

/** The editors' own last entry of the sidebar group (Rule 1). */
const START_ENTRY = 'Start A New Submission';

/** The {OJS OMP} view entries a preprint server never offers (Rule 2). */
const ABSENT_VIEWS = [
    'Needs editor',
    'All in submission stage',
    'Needs reviews',
    'Awaiting reviews',
    'Reviews submitted',
    'Reviews overdue',
    'Author revisions submitted',
    'All in review stage',
    'All in copyediting stage',
];

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u23${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Throwaway-user shorthand for scratch-server seeding. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/** The label text beside a tick box of the open Filters panel. */
function filterCheckboxLabel(dash, label) {
    return dash.filterCheckbox(label).locator('xpath=ancestor::label[1]');
}

/** No checkbox in the table, and neither selection-mode button above it (Rule 12). */
async function expectNoSelectionControls(dash) {
    await expect(dash.bulkDeleteButton()).toHaveCount(0);
    await expect(dash.selectionCancelButton()).toHaveCount(0);
    await expect(dash.page.getByRole('table').getByRole('checkbox')).toHaveCount(0);
}

/**
 * The cleanup both bulk scenarios end on: tick both drafts, press the delete
 * button, read the dialog and confirm; both rows go.
 */
async function deleteBothDrafts(dash, rowA, rowB) {
    await dash.checkRowCheckbox(rowA);
    await dash.checkRowCheckbox(rowB);
    await expect(dash.bulkDeleteButton()).toBeEnabled();
    const dialog = await dash.openBulkDeleteConfirm();
    await expect(dialog).toContainText(BULK_DELETE_CONFIRM);
    expect((await dash.confirmBulkDelete()).ok()).toBe(true);
    await expect(rowA).toHaveCount(0, {timeout: 30_000});
    await expect(rowB).toHaveCount(0);
}

test.describe('submissions dashboard (editorial)', () => {
    test('S1: land and walk the views', {tag: '@smoke'}, async ({browser, baseURL, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        // One submitted preprint (it already sits on Production, so it is
        // both the "new" and the "production" one, fn-s1), one scheduled by
        // a future date, one published.
        const mgr = `${tag}mg`;
        const author = `${tag}au`;
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [user(mgr, 'Greta', 'Manager', ['manager']), user(author, 'Ada', 'Author', ['author'])],
        });
        const nextYear = `${new Date().getUTCFullYear() + 1}-06-15`;
        await opsApi.createSubmission({tag, context: tag, submitter: author, title: 'Fresh study'});
        await opsApi.createSubmission({
            tag, context: tag, submitter: author, title: 'Later study', published: true, datePublished: nextYear,
        });
        await opsApi.createSubmission({tag, context: tag, submitter: author, title: 'Posted study', published: true});

        const signedIn = await freshLogin(browser, baseURL, mgr, {contextPath: tag});
        try {
            const page = signedIn.page;
            const dash = new EditorialDashboardPage(page, tag);

            // Landing: the dashboard in "Assigned to me", under the "Editor
            // Dashboard" group with one entry per view, each with its count
            // badge, and "Start A New Submission" as the last line (Rule 1).
            await dash.expectLanded(0);

            // "Loaded": the page's polite live region holds the word for a
            // screen reader, and it shows nowhere on the page (Rule 5).
            const loaded = page.locator('[aria-live="polite"]').filter({hasText: /^\s*Loaded\s*$/});
            await expect(loaded).toHaveCount(1);
            const loadedBox = await loaded.boundingBox();
            expect(!loadedBox || (loadedBox.width <= 1 && loadedBox.height <= 1), 'the region is not on screen').toBe(true);
            await expect(page.getByText(/\bLoaded\b/)).toHaveCount(1);
            await expect(page.getByText('No Items', {exact: true})).toHaveCount(1); // positive control for the text read

            await dash.expectEditorGroupEntries([...OPS_EDITORIAL_VIEWS, START_ENTRY]);
            for (const [name, count] of [
                ['Assigned to me', 0],
                ['Active submissions', 1],
                ['All in production stage', 1],
                ['Scheduled for publication', 1],
                ['Published', 1],
                ['Declined', 0],
            ]) {
                await dash.expectViewCount(name, count);
            }

            // The table: "Published (1)" over the six columns.
            await dash.openView('Published');
            await dash.expectViewHeading('Published', 1);
            for (const name of COLUMNS) {
                await expect(dash.columnHeader(name)).toBeVisible();
            }
            await expect(page.getByRole('columnheader')).toHaveCount(COLUMNS.length);
            await expect(dash.row('Posted study')).toBeVisible();
            await expect(dash.dataRows()).toHaveCount(1);

            // The views: the preprint in progress under "Active submissions",
            // its Stage cell naming the stage in plain text with a small
            // colored dot beside it.
            await dash.openView('Active submissions');
            await dash.expectViewHeading('Active submissions', 1);
            const fresh = dash.row('Fresh study');
            await expect(fresh).toBeVisible();
            await expect(dash.dataRows()).toHaveCount(1);
            await expect(dash.stageCell(fresh)).toHaveText(/^\s*Production\s*$/);
            await expect(dash.stageDot(fresh)).toBeVisible();

            // The stage view: the same preprint, its activity cell empty
            // (Rule 9i; "View" beside it shows the row's cells are drawn).
            await dash.openView('All in production stage');
            await dash.expectViewHeading('All in production stage', 1);
            await expect(dash.viewButton(fresh)).toBeVisible();
            await expect(dash.dataRows()).toHaveCount(1);
            await expect(dash.activityCell(fresh)).toHaveText(/^\s*$/);

            // "Scheduled for publication": Stage "Scheduled", activity empty.
            await dash.openView('Scheduled for publication');
            await dash.expectViewHeading('Scheduled for publication', 1);
            const later = dash.row('Later study');
            await expect(dash.viewButton(later)).toBeVisible();
            await expect(dash.dataRows()).toHaveCount(1);
            await expect(dash.stageCell(later)).toHaveText(/^\s*Scheduled\s*$/);
            await expect(dash.activityCell(later)).toHaveText(/^\s*$/);

            // Control: a view whose badge reads 0 shows a single "No Items"
            // row under its heading.
            for (const name of ['Declined', 'Assigned to me']) {
                await dash.openView(name);
                await dash.expectViewHeading(name, 0);
                await dash.expectViewCount(name, 0);
                await expect(dash.dataRows()).toHaveText([/^\s*No Items\s*$/]);
            }
        } finally {
            await signedIn.context.close();
        }
    });

    test('S2: scope by assignment', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        // The Moderator holds no section, so a submit assigns nobody (fn-s2).
        const mgr = `${tag}mg`;
        const mod = `${tag}md`;
        const author = `${tag}au`;
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [
                user(mgr, 'Greta', 'Manager', ['manager']),
                user(mod, 'Mira', 'Keeper', ['sectionEditor']),
                user(author, 'Ada', 'Author', ['author']),
            ],
        });
        await opsApi.createSubmission({
            tag, context: tag, submitter: author, title: 'Listed study', abstract: ABSTRACT,
            participants: [{username: mod, role: 'sectionEditor'}],
        });
        await opsApi.createSubmission({tag, context: tag, submitter: author, title: 'Unassigned study', abstract: ABSTRACT});
        await opsApi.createSubmission({tag, context: tag, submitter: mod, title: 'Authored study', abstract: ABSTRACT});

        // Every view: only the assigned preprint is listed (Rule 3).
        const modPage = await (await asUser(mod)).newPage();
        const modDash = new EditorialDashboardPage(modPage, tag);
        await modDash.goto();
        for (const [name, count] of [
            ['Assigned to me', 1],
            ['Active submissions', 1],
            ['All in production stage', 1],
            ['Scheduled for publication', 0],
            ['Published', 0],
        ]) {
            await modDash.openView(name);
            await modDash.expectViewHeading(name, count);
            await modDash.expectViewCount(name, count);
            await expect(modDash.dataRows()).toHaveCount(1);
            await expect(modDash.dataRows()).toHaveText(count ? /Listed study/ : /^\s*No Items\s*$/);
        }

        // The search box: neither the unassigned preprint nor the one they
        // authored is found; the assigned one is, typed the same way.
        await modDash.openView('Active submissions');
        await modDash.typeSearch('Unassigned');
        await modDash.expectViewHeading('Active submissions', 0);
        await expect(modDash.dataRows()).toHaveText([/^\s*No Items\s*$/]);
        await modDash.typeSearch('Listed');
        await modDash.expectViewHeading('Active submissions', 1);
        await expect(modDash.row('Listed study')).toBeVisible();
        await modDash.typeSearch('Authored');
        await modDash.expectViewHeading('Active submissions', 0);
        await expect(modDash.dataRows()).toHaveText([/^\s*No Items\s*$/]);

        // Their "My Submissions as Author" group lists the one they authored.
        const modMySub = new MySubmissionsPage(modPage, tag);
        await modMySub.unfoldAuthorGroup();
        await modMySub.openAuthorGroupView('Active submissions');
        await modMySub.expectViewHeading('Active submissions', 1);
        await expect(modMySub.row('Authored study')).toBeVisible();

        // Control: the manager's "Active submissions" lists all three, their
        // "Assigned to me" none, as nobody assigned them.
        const mgrPage = await (await asUser(mgr)).newPage();
        const mgrDash = new EditorialDashboardPage(mgrPage, tag);
        await mgrDash.goto();
        await mgrDash.expectViewHeading('Assigned to me', 0);
        await expect(mgrDash.dataRows()).toHaveText([/^\s*No Items\s*$/]);
        await mgrDash.openView('Active submissions');
        await mgrDash.expectViewHeading('Active submissions', 3);
        for (const title of ['Listed study', 'Unassigned study', 'Authored study']) {
            await expect(mgrDash.row(title)).toBeVisible();
        }
    });

    test('S4: no search across the views', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const mgr = `${tag}mg`;
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [user(mgr, 'Greta', 'Manager', ['manager']), user(`${tag}au`, 'Ada', 'Author', ['author'])],
        });
        // "Lake survey" gives the ID {n} two other titles hold; nothing else
        // on the server holds a digit (fn-s4).
        const seed = (title, extra = {}) =>
            opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title, abstract: ABSTRACT, ...extra});
        await seed('Declined study', {decisions: ['decline']});
        const {submissionId: n} = await seed('Lake survey');
        const REPORT = `Report number ${n} on lakes`;
        const CODE = `Code ${n}7 river notes`;
        await seed(REPORT);
        await seed(CODE);
        await seed('Other study');

        const page = await (await asUser(mgr)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.gotoView('active');
        await dash.expectViewHeading('Active submissions', 4);

        // The sidebar: the views and "Start A New Submission", and no search
        // box: the one above the list is the page's only one (Rule 7).
        await dash.expectEditorGroupEntries([...OPS_EDITORIAL_VIEWS, START_ENTRY]);
        await expect(dash.searchBox()).toBeVisible();
        await expect(dash.allSearchBoxes()).toHaveCount(1);
        await expect(dash.sideNav().locator('input')).toHaveCount(0);

        // A declined preprint is not found from "Active submissions".
        await dash.typeSearch('Declined');
        await dash.expectViewHeading('Active submissions', 0);
        await expect(dash.dataRows()).toHaveText([/^\s*No Items\s*$/]);

        // The same word on its own view, whose box opens empty.
        await dash.openView('Declined');
        await dash.expectViewHeading('Declined', 1);
        await expect(dash.searchBox()).toHaveValue('');
        await dash.typeSearch('Declined');
        await dash.expectViewHeading('Declined', 1);
        const declined = dash.row('Declined study');
        await expect(declined).toBeVisible();
        await expect(dash.stageCell(declined)).toHaveText(/^\s*Declined\s*$/);

        // A number: the preprint with that ID and both titles that hold it.
        await dash.openView('Active submissions');
        await dash.expectViewHeading('Active submissions', 4);
        await dash.typeSearch(String(n));
        await dash.expectViewHeading('Active submissions', 3);
        for (const title of ['Lake survey', REPORT, CODE]) {
            await expect(dash.row(title)).toBeVisible();
        }
        await expect(dash.row('Other study')).toHaveCount(0);
        await dash.clearSearch();
        await dash.expectViewHeading('Active submissions', 4);
        await expect(dash.row('Other study')).toBeVisible();

        // Control: a word of an active title, typed into the same box.
        await dash.typeSearch('survey');
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row('Lake survey')).toBeVisible();
    });

    test('S5: filter the list', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const SECTION_TITLES = ['Preprints', 'Archive', 'Editorials'];
        const mgr = `${tag}mg`;
        const mod = `${tag}md`;
        const author = `${tag}au`;
        await opsApi.createContext({
            tag,
            sections: [
                {abbrev: 'PRE', title: 'Preprints'},
                {abbrev: 'ARC', title: 'Archive', isInactive: true},
                {abbrev: 'EDI', title: 'Editorials', editorRestricted: true},
            ],
            categories: [{path: 'catone', title: 'Cat One'}, {path: 'cattwo', title: 'Cat Two'}],
            users: [
                user(mgr, 'Greta', 'Manager', ['manager']),
                // No part of the name reads "Moderator": the role's name
                // finds them by the role (fn-s5).
                user(mod, 'Mira', 'Keeper', ['sectionEditor']),
                user(author, 'Ada', 'Author', ['author']),
            ],
        });
        const seed = (title, extra = {}) =>
            opsApi.createSubmission({tag, context: tag, submitter: author, title, ...extra});
        await seed('Moderated study', {participants: [{username: mod, role: 'sectionEditor'}]});
        await seed('Archive study', {section: 'ARC'});
        await seed('Catone study', {categories: ['catone']});
        await seed('Cattwo study', {categories: ['cattwo']});
        const ACTIVE = 4;

        const page = await (await asUser(mgr)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        const dialogs = [];
        page.on('dialog', (dialog) => {
            dialogs.push(dialog.message());
            dialog.dismiss().catch(() => {});
        });

        /** The list holds exactly these titles, under a heading that counts them. */
        const expectList = async (titles, view = 'Active submissions') => {
            await dash.expectViewHeading(view, titles.length);
            await expect(dash.dataRows()).toHaveCount(titles.length || 1);
            for (const title of titles) {
                await expect(dash.row(title)).toBeVisible();
            }
            if (!titles.length) {
                await expect(dash.noItemsRow()).toBeVisible();
            }
        };
        const ALL = ['Moderated study', 'Archive study', 'Catone study', 'Cattwo study'];
        expect(ALL).toHaveLength(ACTIVE);

        await dash.gotoView('active');
        await expectList(ALL);

        // "Filters": the panel, then "Days since last activity" at 30: the
        // panel closes, the list narrows (no row is that idle, fn-s5), and a
        // chip shows with "Clear Filters" beside it (Rules 8, 8a).
        let modal = await dash.openFilters();
        await expect(modal.getByRole('heading', {level: 1, name: 'Filters', exact: true})).toBeVisible();
        await expect(dash.filterField(DAYS_FILTER)).toBeVisible();
        await expect(dash.panelClearFiltersButton()).toBeVisible();
        await expect(modal.getByRole('button', {name: 'Apply Filters', exact: true})).toBeVisible();
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await expectList([]);
        await expect(dash.chips()).toHaveCount(1);
        await expect(dash.filterChip(DAYS_FILTER)).toBeVisible();
        await expect(dash.clearFiltersButton()).toBeVisible();

        // The days box only shows the slider's value; the slider's keys.
        await dash.openFilters();
        await dash.expectDays(30);
        await dash.daysBox().click();
        await page.keyboard.type('9');
        await dash.expectDays(30);
        for (const [key, days] of [['PageUp', 31], ['End', 180], ['Home', 0]]) {
            await dash.daysSlider().press(key);
            await dash.expectDays(days);
        }
        await dash.closeFilters();
        await expect(dash.filterChip(DAYS_FILTER)).toBeVisible();

        // "Clear Filters" brings the full view back.
        await dash.clearFiltersButton().click();
        await expectList(ALL);
        await expect(dash.chips()).toHaveCount(0);

        // Inactive and editor-only sections: all three stand with a tick box
        // and nothing beside the title to mark one.
        modal = await dash.openFilters();
        await expect(dash.filterField('Section')).toBeVisible();
        for (const title of SECTION_TITLES) {
            await expect(dash.filterCheckbox(title)).toBeVisible();
            await expect(dash.filterCheckbox(title)).not.toBeChecked();
            await expect(filterCheckboxLabel(dash, title)).toHaveText(new RegExp(`^\\s*${title}\\s*$`));
        }
        // … the three sections and the two categories, and no other box.
        await expect(modal.getByRole('checkbox')).toHaveCount(SECTION_TITLES.length + 2);
        await dash.closeFilters();

        // "Section".
        await dash.openFilters();
        await dash.filterCheckbox('Archive').check();
        await dash.applyFilters();
        await expectList(['Archive study']);
        await expect(dash.chips()).toHaveText([/Section:\s*Archive/]);
        await dash.clearFiltersButton().click();
        await expectList(ALL);

        // "Categories", two of them, stand as tick boxes.
        await dash.openFilters();
        await dash.filterCheckbox('Cat One').check();
        await dash.applyFilters();
        await expectList(['Catone study']);
        await expect(dash.chips()).toHaveText([/Categories:\s*Cat One/]);

        // Two values in one field, one chip each; a chip's X drops its own.
        await dash.openFilters();
        await expect(dash.filterCheckbox('Cat One')).toBeChecked();
        await dash.filterCheckbox('Cat Two').check();
        await dash.applyFilters();
        await expectList(['Catone study', 'Cattwo study']);
        await expect(dash.chips()).toHaveCount(2);
        await expect(dash.filterChip('Cat One')).toHaveCount(1);
        await expect(dash.filterChip('Cat Two')).toHaveCount(1);
        await dash.filterChipButton('Categories: Cat One').click();
        await expectList(['Cattwo study']);
        await expect(dash.chips()).toHaveText([/Categories:\s*Cat Two/]);
        await dash.clearFiltersButton().click();
        await expectList(ALL);

        // "Assigned to Moderator": nothing is offered until something is
        // typed; the username, then the name, offers the Moderator.
        const moderatorChip = /Assigned to Moderator:\s*Mira Keeper/;
        await dash.openFilters();
        await expect(dash.filterField(ASSIGNED_FILTER)).toBeVisible();
        await dash.filterSuggestField(ASSIGNED_FILTER).click();
        await expect(dash.filterSuggestField(ASSIGNED_FILTER)).toBeFocused();
        await expect(dash.suggestOptions()).toHaveCount(0);
        await dash.typeInSuggestField(ASSIGNED_FILTER, mod);
        await expect(dash.suggestOptions()).toHaveText([/Mira Keeper/]);
        await dash.typeInSuggestField(ASSIGNED_FILTER, 'Mira');
        await expect(dash.suggestOptions()).toHaveText([/Mira Keeper/]);
        await dash.pickSuggestOption('Mira Keeper');
        await expect(dash.filterChoice('Mira Keeper')).toBeVisible();
        await dash.applyFilters();
        await expectList(['Moderated study']);
        await expect(dash.chips()).toHaveText([moderatorChip]);

        // A role's name offers the Moderator, no part of whose own name reads
        // it. Left typed, the first suggestion is chosen.
        await dash.clearFiltersButton().click();
        await expectList(ALL);
        await dash.openFilters();
        await dash.typeInSuggestField(ASSIGNED_FILTER, 'Moderator');
        await expect(dash.suggestOptions().filter({hasText: 'Mira Keeper'})).toHaveCount(1);
        await dash.typeInSuggestField(ASSIGNED_FILTER, 'Mira Moderator');
        await expect(dash.suggestOptions()).toHaveText([/Mira Keeper/]);
        await dash.applyFilters();
        await expectList(['Moderated study']);
        await expect(dash.chips()).toHaveText([moderatorChip]);

        // A chip's X, with the Days filter at 30 on top.
        await dash.openFilters();
        await dash.setDaysSinceLastActivity(30);
        await dash.applyFilters();
        await expectList([]);
        await expect(dash.chips()).toHaveCount(2);
        await dash.filterChipButton(DAYS_FILTER).click();
        await expectList(['Moderated study']);
        await expect(dash.chips()).toHaveText([moderatorChip]);

        // Switching views keeps the filter, there and back (Rule 8a).
        await dash.openView('All in production stage');
        await expectList(['Moderated study'], 'All in production stage');
        await expect(dash.chips()).toHaveText([moderatorChip]);
        await dash.openView('Active submissions');
        await expectList(['Moderated study']);
        await expect(dash.chips()).toHaveText([moderatorChip]);

        // The panel's own "Clear Filters" only empties its fields: the panel
        // stays open, the list behind keeps its chip and count (Rule 8b).
        modal = await dash.openFilters();
        await expect(dash.filterChoice('Mira Keeper')).toBeVisible();
        await dash.panelClearFiltersButton().click();
        await expect(dash.filterChoice('Mira Keeper')).toHaveCount(0);
        await expect(dash.filterField(ASSIGNED_FILTER)).toBeVisible();
        await expect(modal.getByRole('button', {name: 'Apply Filters', exact: true})).toBeVisible();
        await expect(dash.chips()).toHaveText([moderatorChip]);
        await dash.expectHeadingBehindPanel('Active submissions', 1);
        // "Close" keeps the applied filter, and the panel reopens with it.
        await dash.closeFilters();
        await expectList(['Moderated study']);
        await expect(dash.chips()).toHaveText([moderatorChip]);
        await dash.openFilters();
        await expect(dash.filterChoice('Mira Keeper')).toBeVisible();
        // Unapplied changes: nothing asks, and they are dropped (Rule 8c).
        await dash.setDaysSinceLastActivity(30);
        await dash.closeFilters();
        await expectList(['Moderated study']);
        await expect(dash.chips()).toHaveText([moderatorChip]);
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await dash.openFilters();
        await expect(dash.filterChoice('Mira Keeper')).toBeVisible();
        await dash.expectDays(0);
        // The panel's "Clear Filters", then "Apply Filters": all is back.
        await dash.panelClearFiltersButton().click();
        await expect(dash.filterChoice('Mira Keeper')).toHaveCount(0);
        await dash.applyFilters();
        await expectList(ALL);
        await expect(dash.chips()).toHaveCount(0);
        expect(dialogs).toEqual([]);

        // Control: the Moderator's panel has no such field, under either
        // label; the days field is there.
        const modPage = await (await asUser(mod)).newPage();
        const modDash = new EditorialDashboardPage(modPage, tag);
        await modDash.goto();
        await modDash.openFilters();
        await expect(modDash.filterField(DAYS_FILTER)).toBeVisible();
        for (const label of [ASSIGNED_FILTER, 'Assigned To Editor']) {
            await expect(modDash.filterField(label)).toHaveCount(0);
        }
        await expect(modDash.filtersModal().getByRole('combobox')).toHaveCount(0);
    });

    test('S6: open a submission in place', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const {submissionId} = await opsApi.createSubmission({
            tag, context: SERVER, submitter: 'author.alex', title: `open${tag}`,
        });

        const page = await (await asUser('manager.maya')).newPage();
        const dash = new EditorialDashboardPage(page, SERVER);
        await dash.gotoView('active');
        await dash.typeSearch(tag);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(page).toHaveURL(new RegExp(`[?&]searchPhrase=${tag}(&|$)`));
        const listUrl = page.url();

        // "View": the workflow opens as a panel over the list, and the
        // address names the submission (Rule 11).
        const opened = new RegExp(`[?&]workflowSubmissionId=${submissionId}(&|$)`);
        await dash.viewButton(dash.row(tag)).click();
        await dash.expectWorkflowOpen();
        await expect(page).toHaveURL(opened);
        await expect(dash.workflowPanelHeader()).toContainText(`open${tag}`);

        // Reload: the panel is back on the same submission.
        await page.reload();
        await dash.expectWorkflowOpen();
        await expect(page).toHaveURL(opened);
        await expect(dash.workflowPanelHeader()).toContainText(`open${tag}`);
        await expect(dash.workflowPanelHeader()).toHaveText(new RegExp(`^\\s*${submissionId}\\b`));

        // Close: the list as it was left, read again, at its own address.
        const reloaded = dash.listReload();
        await dash.closeWorkflow();
        expect((await reloaded).ok()).toBe(true);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row(tag)).toBeVisible();
        await expect(page).toHaveURL(listUrl);

        // Control: that address reloaded brings the bare list, no panel.
        await page.reload();
        await expect(dash.row(tag)).toBeVisible({timeout: 30_000});
        await expect(dash.workflowNavEntry()).toHaveCount(0);
        await expect(page.getByRole('dialog')).toHaveCount(0);
    });

    test('S7: sort and page', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const mgr = `${tag}mg`;
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [user(mgr, 'Greta', 'Manager', ['manager']), user(`${tag}au`, 'Ada', 'Author', ['author'])],
        });
        // 31 preprints, one more than a page holds, each received on its own
        // day, so no two share a submission date and time (A16) and every
        // order read below is whole; the last activity stays today.
        const TOTAL = 31;
        const DAY = 24 * 60 * 60 * 1000;
        const today = Date.now();
        const ids = [];
        for (let i = 1; i <= TOTAL; i++) {
            const {submissionId} = await opsApi.createSubmission({
                tag, context: tag, submitter: `${tag}au`, title: `Paged study ${i}`,
                dateSubmitted: new Date(today - i * DAY).toISOString().slice(0, 10),
            });
            ids.push(submissionId);
        }
        const descending = [...ids].sort((a, b) => b - a);
        const ascending = [...descending].reverse();

        const page = await (await asUser(mgr)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        const showing = (first, last) =>
            expect(dash.showingLine()).toHaveText(new RegExp(`Showing ${first} to ${last} of ${TOTAL}\\s*$`));
        const param = (name) => new URL(page.url()).searchParams.get(name);
        await dash.gotoView('active');
        await dash.expectViewHeading('Active submissions', TOTAL);
        await expect(dash.dataRows()).toHaveCount(30);
        const arrivalOrder = await dash.rowIds();

        // "ID": descending, then ascending, the address following (Rule 5).
        await dash.sortBy('ID', 'id', 'descending');
        await dash.expectRowIds(descending.slice(0, 30));
        await dash.sortBy('ID', 'id', 'ascending');
        await dash.expectRowIds(ascending.slice(0, 30));

        // A third click switches the sort off and keeps the view; a reload
        // shows the default order, the one read on arrival.
        await dash.sortOff('ID', 'active');
        await page.reload();
        await dash.expectViewHeading('Active submissions', TOTAL);
        await dash.expectRowIds(arrivalOrder);
        expect(param('sortColumn')).toBeNull();

        // "Days", twice: the address follows; every row reads 0.
        await dash.sortBy('Days', 'lastActivity', 'descending');
        await dash.sortBy('Days', 'lastActivity', 'ascending');
        await expect(dash.daysCells()).toHaveText(Array(30).fill(/^\s*0\s*$/));

        // The sort on another view, and off again on the way back.
        await dash.openView('All in production stage');
        await dash.expectViewHeading('All in production stage', TOTAL);
        await expect.poll(() => param('currentViewId')).toBe('production');
        expect(param('sortColumn')).toBe('lastActivity');
        expect(param('sortDirection')).toBe('ascending');
        await dash.openView('Active submissions');
        await expect.poll(() => param('currentViewId')).toBe('active');
        await dash.sortOff('Days', 'active');

        // Paging: page 2 holds the rest, and the address does not say so
        // (the sorts above show it otherwise follows the list).
        await expect(dash.dataRows()).toHaveCount(30);
        await showing(1, 30);
        const urlBeforePaging = page.url();
        await dash.pagerPageButton(2).click();
        await showing(TOTAL, TOTAL);
        await expect(dash.dataRows()).toHaveCount(1);
        expect(page.url()).toBe(urlBeforePaging);

        // Sorting from page 2 stays on page 2.
        await dash.sortBy('ID', 'id', 'descending');
        await dash.expectRowIds([descending[TOTAL - 1]]);
        await showing(TOTAL, TOTAL);

        // Searching from page 2 starts at page 1.
        await dash.typeSearch('Paged');
        await showing(1, 30);
        await expect(dash.dataRows()).toHaveCount(30);
        await dash.expectViewHeading('Active submissions', TOTAL);
        await dash.clearSearch();
        await expect(dash.dataRows()).toHaveCount(30);

        // Another view from page 2 starts at page 1.
        await dash.pagerPageButton(2).click();
        await showing(TOTAL, TOTAL);
        await dash.openView('All in production stage');
        await showing(1, 30);
        await expect(dash.dataRows()).toHaveCount(30);
        await dash.openView('Active submissions');
        await expect.poll(() => param('currentViewId')).toBe('active');

        // Control: "ID" clicked until the highest stands first, then a
        // reload: the same rows in the same order.
        const byIdDown = () => param('sortColumn') === 'id' && param('sortDirection') === 'descending';
        for (let i = 0; i < 3 && !byIdDown(); i++) {
            const before = page.url();
            await dash.sortButton('ID').click();
            await expect.poll(() => page.url()).not.toBe(before);
        }
        expect(byIdDown()).toBe(true);
        await dash.expectRowIds(descending.slice(0, 30));
        const sortedUrl = page.url();
        await page.reload();
        await dash.expectViewHeading('Active submissions', TOTAL);
        await dash.expectRowIds(descending.slice(0, 30));
        expect(page.url()).toBe(sortedUrl);
    });

    test('S10: the conflict row', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const combo = `${tag}ma`;
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [
                user(combo, 'Mel', 'Both', ['manager', 'author']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        await opsApi.createSubmission({tag, context: tag, submitter: combo, title: 'Own study'});
        await opsApi.createSubmission({tag, context: tag, submitter: combo, title: 'Own draft', submitted: false});
        await opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: 'Foreign study'});

        const page = await (await asUser(combo)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.gotoView('active');
        await dash.expectViewHeading('Active submissions', 3);
        const own = dash.row('Own study');
        const draft = dash.row('Own draft');
        const foreign = dash.row('Foreign study');

        // Their own rows, the draft's too: the notice that sends them to "My
        // Submissions" and no button (Rule 9a; its "Journal Manager" is A3,
        // so the role is not read). Control: the other row keeps "View".
        await expect(dash.viewButton(foreign)).toBeVisible();
        for (const row of [own, draft]) {
            await expect(dash.activityCell(row)).toContainText('You cannot access this submission');
            await expect(dash.activityCell(row)).toContainText('since you are the author. To view it, go to "My Submissions"');
            await expect(row.getByRole('button')).toHaveCount(0);
        }

        // Their draft can still be deleted in selection mode (Rule 12).
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(draft);
        const dialog = await dash.openBulkDeleteConfirm();
        await expect(dialog).toContainText(BULK_DELETE_CONFIRM);
        expect((await dash.confirmBulkDelete()).ok()).toBe(true);
        await expect(draft).toHaveCount(0, {timeout: 30_000});
        await dash.expectViewHeading('Active submissions', 2);
        await expect(own).toBeVisible();
        await expect(dash.viewButton(foreign)).toBeVisible();

        // "My Submissions as Author" lists the same preprint.
        const mySub = new MySubmissionsPage(page, tag);
        await mySub.unfoldAuthorGroup();
        await mySub.openAuthorGroupView('Active submissions');
        await mySub.expectViewHeading('Active submissions', 1);
        await expect(mySub.viewButton(mySub.row('Own study'))).toBeVisible();
    });

    test('S11: declined out of editors\' sight', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const mgr = `${tag}mg`;
        const mod = `${tag}md`;
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [
                user(mgr, 'Greta', 'Manager', ['manager']),
                user(mod, 'Mira', 'Keeper', ['sectionEditor']),
                user(`${tag}au`, 'Ada', 'Author', ['author']),
            ],
        });
        const participants = [{username: mod, role: 'sectionEditor'}];
        const {submissionId} = await opsApi.createSubmission({
            tag, context: tag, submitter: `${tag}au`, title: 'Declined study', participants,
        });
        await opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: 'Open study', participants});

        // Preprint Server Manager: "View" on the row, the address noted, and
        // the preprint declined from its stage inside the panel.
        const mgrPage = await (await asUser(mgr)).newPage();
        const dash = new EditorialDashboardPage(mgrPage, tag);
        await dash.gotoView('active');
        await dash.expectViewHeading('Active submissions', 2);
        await dash.expectViewCount('Declined', 0);
        await dash.viewButton(dash.row('Declined study')).click();
        await dash.expectWorkflowOpen();
        await expect(mgrPage).toHaveURL(new RegExp(`[?&]workflowSubmissionId=${submissionId}(&|$)`));
        await expect(dash.declineSubmissionButton()).toBeVisible({timeout: 30_000});
        const notedAddress = mgrPage.url();
        await dash.declineSubmissionButton().click();
        const decision = new DecisionPage(mgrPage);
        await decision.expectOpen('Decline Submission');

        // "View Submission Summary" (the press `completeAll()` ends on): the
        // dashboard with the panel open, the heading and the badge behind it
        // already counting the decision (Rule 13).
        await decision.completeAll();
        await dash.expectWorkflowOpen();
        await expect(mgrPage).toHaveURL(new RegExp(`/dashboard/editorial.*workflowSubmissionId=${submissionId}`));
        await dash.expectHeadingBehindPanel('Active submissions', 1);
        await dash.expectViewCount('Declined', 1);
        await dash.closeWorkflow();
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.row('Open study')).toBeVisible();
        await expect(dash.row('Declined study')).toHaveCount(0);

        // "Declined": Stage, activity and "View" (Rule 9b).
        await dash.openView('Declined');
        await dash.expectViewHeading('Declined', 1);
        const declined = dash.row('Declined study');
        await expect(dash.stageCell(declined)).toHaveText(/^\s*Declined\s*$/);
        await expect(dash.activityCell(declined)).toHaveText(/^\s*Declined during the Production stage\.\s*$/);
        await expect(dash.viewButton(declined)).toBeVisible();

        // Moderator: "Open study" alone on both views of what is in progress.
        const modPage = await (await asUser(mod)).newPage();
        const modDash = new EditorialDashboardPage(modPage, tag);
        await modDash.goto();
        for (const name of ['Assigned to me', 'Active submissions']) {
            await modDash.openView(name);
            await modDash.expectViewHeading(name, 1);
            await expect(modDash.row('Open study')).toBeVisible();
            await expect(modDash.row('Declined study')).toHaveCount(0);
        }

        // The noted address opens the panel on "Declined study" for them.
        await modPage.goto(notedAddress);
        await modDash.expectWorkflowOpen();
        await expect(modDash.workflowPanelHeader()).toContainText('Declined study');
        await expect(modDash.workflowPanelHeader()).toHaveText(new RegExp(`^\\s*${submissionId}\\b`));
        await expect(modPage.getByRole('dialog', {name: 'Error', exact: true})).toHaveCount(0);

        // Deleted inside the panel: it closes on the refreshed list, and the
        // badge and the heading follow with no reload (Rule 13).
        const workflow = new WorkflowPage(mgrPage, tag, {appContext, labels: {publicationGroup: 'Preprint'}});
        await workflow.openFromRow(declined, submissionId);
        await workflow.selectStage('Production');
        await workflow.deleteSubmission({confirm: true});
        await dash.expectViewHeading('Declined', 0);
        await expect(declined).toHaveCount(0);
        await expect(dash.noItemsRow()).toBeVisible();
        await dash.expectViewCount('Declined', 0);

        // Control: the manager's own group offers "Declined".
        await expect(dash.viewLink('Declined')).toBeVisible();
    });

    test('S12: bulk-delete incomplete submissions', async ({asUser, browser, baseURL, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const mgr = `${tag}mg`;
        const mod = `${tag}md`;
        const authorA = `${tag}aa`;
        const authorB = `${tag}ab`;
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [
                user(mgr, 'Greta', 'Manager', ['manager']),
                user(mod, 'Mira', 'Keeper', ['sectionEditor']),
                user(authorA, 'Ada', 'Author', ['author']),
                user(authorB, 'Bo', 'Author', ['author']),
            ],
        });
        await opsApi.createSubmission({tag, context: tag, submitter: authorA, title: 'Draft one', submitted: false});
        await opsApi.createSubmission({tag, context: tag, submitter: authorB, title: 'Draft two', submitted: false});
        await opsApi.createSubmission({
            tag, context: tag, submitter: authorA, title: 'Whole study',
            participants: [{username: mod, role: 'sectionEditor'}],
        });

        const page = await (await asUser(mgr)).newPage();
        const dash = new EditorialDashboardPage(page, tag);
        await dash.gotoView('active');
        const rowA = dash.row('Draft one');
        const rowB = dash.row('Draft two');
        const whole = dash.row('Whole study');

        /** Both drafts still stand beside the submitted preprint, out of selection mode. */
        const expectNothingDeleted = async () => {
            await dash.expectViewHeading('Active submissions', 3);
            await expect(rowA).toBeVisible();
            await expect(rowB).toBeVisible();
            await dash.expectSelectionModeOff(whole);
            await expectNoSelectionControls(dash);
        };

        // The incomplete rows: "Production" (Rule 5), "Complete submission"
        // (A2: its presence alone) and no "View"; the submitted one has it.
        await expectNothingDeleted();
        for (const row of [rowA, rowB]) {
            await expect(dash.stageCell(row)).toHaveText(/^\s*Production\s*$/);
            await expect(dash.completeSubmissionButton(row)).toBeVisible();
            await expect(dash.viewButton(row)).toHaveCount(0);
        }
        await expect(dash.viewButton(whole)).toBeVisible();
        await expect(dash.completeSubmissionButton(whole)).toHaveCount(0);

        // "More Actions" › "Delete Incomplete Submissions": a checkbox on
        // the two drafts only, the two buttons above, the delete button
        // disabled until a row is ticked (Rule 12).
        await expect(await dash.openMoreActions()).toBeEnabled();
        await dash.bulkDeleteMenuItem().click();
        await expect(dash.bulkDeleteButton()).toBeDisabled({timeout: 30_000});
        await expect(dash.selectionCancelButton()).toBeVisible();
        await dash.expectRowTicked(rowA, false);
        await dash.expectRowTicked(rowB, false);
        await dash.expectNoCheckbox(whole);

        // "Cancel" above the list; the reload drops the tick it keeps.
        await dash.checkRowCheckbox(rowA);
        await expect(dash.bulkDeleteButton()).toBeEnabled();
        await dash.selectionCancelButton().click();
        await expectNothingDeleted();
        await page.reload();
        await expectNothingDeleted();

        // "Cancel" in the dialog.
        await dash.enterBulkDeleteSelection();
        await dash.expectRowTicked(rowA, false);
        await dash.checkRowCheckbox(rowA);
        const dialog = await dash.openBulkDeleteConfirm();
        await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await expectNothingDeleted();

        // A view switch in selection mode.
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await dash.expectRowTicked(rowA);
        await dash.openView('Published');
        await dash.expectViewHeading('Published', 0);
        await expect(dash.noItemsRow()).toBeVisible();
        await expectNoSelectionControls(dash);
        await dash.openView('Active submissions');
        await expectNothingDeleted();

        // A new search in selection mode.
        await dash.enterBulkDeleteSelection();
        await dash.checkRowCheckbox(rowA);
        await dash.expectRowTicked(rowA);
        await dash.typeSearch('Draft');
        await dash.expectViewHeading('Active submissions', 2);
        await expect(rowA).toBeVisible();
        await expect(rowB).toBeVisible();
        await expect(whole).toHaveCount(0);
        await expectNoSelectionControls(dash);
        await dash.clearSearch();
        await expectNothingDeleted();

        // Delete: both rows go, the heading with them, the badges within a
        // few seconds and with no reload (Rules 12, 13).
        await dash.enterBulkDeleteSelection();
        await deleteBothDrafts(dash, rowA, rowB);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(whole).toBeVisible();
        await dash.expectViewCount('Active submissions', 1);
        await dash.expectViewCount('All in production stage', 1);

        // "More Actions" afterwards: the entry, enabled above, is grayed out.
        await expect(await dash.openMoreActions()).toBeDisabled();
        await dash.closeMoreActions();

        // The author's own list no longer has the draft; their submitted
        // preprint is still there.
        const authorPage = await (await asUser(authorA)).newPage();
        const mySub = new MySubmissionsPage(authorPage, tag);
        await mySub.goto();
        await mySub.expectViewHeading('Active submissions', 1);
        await expect(mySub.row('Whole study')).toBeVisible();
        await expect(mySub.row('Draft one')).toHaveCount(0);

        // No email about the deletion: the password reset each author asks
        // for afterwards is the one message in their mailbox (A8).
        const visitor = await anonContext(browser, baseURL);
        try {
            const visitorPage = await visitor.newPage();
            const lost = new LostPasswordPage(visitorPage);
            for (const author of [authorA, authorB]) {
                await visitorPage.goto(`/index.php/${tag}/login/lostPassword`);
                await lost.request(`${author}@mail.test`);
                await pkpMail.find({to: `${author}@mail.test`, subject: 'Password Reset Confirmation'});
                expect(await pkpMail.count({to: `${author}@mail.test`})).toBe(1);
            }
        } finally {
            await visitor.close();
        }

        // Control: a Moderator's dashboard has no "More Actions" at all; the
        // controls beside its place are there.
        const modPage = await (await asUser(mod)).newPage();
        const modDash = new EditorialDashboardPage(modPage, tag);
        await modDash.gotoView('active');
        await modDash.expectViewHeading('Active submissions', 1);
        await expect(modDash.row('Whole study')).toBeVisible();
        await expect(modDash.filtersButton()).toBeVisible();
        await expect(modDash.searchBox()).toBeVisible();
        await expect(modDash.moreActionsButton()).toHaveCount(0);
    });

    test('S15 {OPS}: the reduced dashboard', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s15', testInfo);
        await opsApi.createSubmission({tag, context: SERVER, submitter: 'author.alex', title: `whole${tag}`});
        await opsApi.createSubmission({tag, context: SERVER, submitter: 'author.alex', title: `drafta${tag}`, submitted: false});
        await opsApi.createSubmission({tag, context: SERVER, submitter: 'author.bea', title: `draftb${tag}`, submitted: false});

        const page = await (await asUser('manager.maya')).newPage();
        const dash = new EditorialDashboardPage(page, SERVER);
        await dash.goto();

        // The sidebar: exactly the six views, then "Start A New Submission":
        // none of the review, copyediting or "Needs editor" ones (Rule 2).
        await dash.expectEditorGroupEntries([...OPS_EDITORIAL_VIEWS, START_ENTRY]);
        await expect(dash.editorialViewLinks()).toHaveCount(OPS_EDITORIAL_VIEWS.length);
        for (const name of ABSENT_VIEWS) {
            await expect(dash.viewLink(name)).toHaveCount(0);
        }

        // The fresh preprint's row: an empty activity cell, and "View", its
        // one button (Rule 9i; the control).
        await dash.openView('Active submissions');
        await dash.typeSearch(tag);
        await dash.expectViewHeading('Active submissions', 3);
        const fresh = dash.row(`whole${tag}`);
        await expect(dash.viewButton(fresh)).toBeVisible();
        await expect(fresh.getByRole('button')).toHaveCount(1);
        await expect(dash.stageCell(fresh)).toHaveText(/^\s*Production\s*$/);
        await expect(dash.activityCell(fresh)).toHaveText(/^\s*$/);

        // Bulk cleanup, as in scenario 12, on this test's own rows.
        const rowA = dash.row(`drafta${tag}`);
        const rowB = dash.row(`draftb${tag}`);
        for (const draft of [rowA, rowB]) {
            await expect(dash.stageCell(draft)).toHaveText(/^\s*Production\s*$/);
            await expect(dash.completeSubmissionButton(draft)).toBeVisible();
            await expect(dash.viewButton(draft)).toHaveCount(0);
        }
        await dash.enterBulkDeleteSelection();
        await dash.expectNoCheckbox(fresh);
        await expect(dash.bulkDeleteButton()).toBeDisabled();
        await deleteBothDrafts(dash, rowA, rowB);
        await dash.expectViewHeading('Active submissions', 1);
        await expect(dash.viewButton(fresh)).toBeVisible();
    });

    test('S16: refused at the address', async ({asUser}) => {
        test.slow();
        // The seeded server's Author-only account (fn-s16) types the
        // editorial dashboard's address by hand: the access-denied page, a
        // plain page, shows its sentence and no dashboard.
        const authorPage = await (await asUser('author.alex')).newPage();
        await authorPage.goto(`/index.php/${SERVER}/dashboard/editorial`);
        await expect(authorPage.getByText(ACCESS_DENIED)).toBeVisible({timeout: 30_000});
        await expect(authorPage.getByRole('heading', {name: /^Assigned to me/})).toHaveCount(0);
        await expect(authorPage.locator('#app-nav')).toHaveCount(0);
        await expect(authorPage.getByRole('dialog')).toHaveCount(0);

        // Control: the Preprint Server Manager at the same address gets the
        // dashboard.
        const mgrPage = await (await asUser('manager.maya')).newPage();
        const dash = new EditorialDashboardPage(mgrPage, SERVER);
        await dash.goto();
        await dash.expectViewHeading('Assigned to me');
        await expect(mgrPage.getByText(ACCESS_DENIED)).toHaveCount(0);
        await expect(dash.menuGroupLink()).toBeVisible();
    });
});
