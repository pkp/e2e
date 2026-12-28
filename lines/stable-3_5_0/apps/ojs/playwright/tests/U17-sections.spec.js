// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U17-sections.spec.js
 *
 * Sections — OJS suite for stable-3_5_0: one test per canonical scenario a
 * journal runs: S1 (create and edit a section, the ways out of its window
 * and its "Review Form"), S2 (order the sections), S3 (deactivate and
 * reactivate), S4 (delete), S5 (the "Submissions" page's section policies)
 * and S8 (a submission arriving in a section with editors and a word
 * limit). S6 is the preprint server's, S7 and S9 the press's.
 * Spec: lines/stable-3_5_0/docs/specs/U17-sections.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * the spec's Coverage section is the record of everything else left out):
 * A1, A2, A3, A4, A6, A7, A8, A10, A11 (S3 opens the window and leaves it
 * with "Cancel"), A12, A13, A14, A15, A16; on a press's or a preprint
 * server's screens only: A5, OMP1, OMP2, OMP3, OMP4, OMP6, OMP8, OMP10,
 * OMP11, OPS1, OPS2, OPS3, OPS4, OPS5, OPS7, OPS8.
 *
 * Seeding: scenario endpoints only, as footnote s says; publicknowledge and
 * the seeded roster are not touched. Every scenario runs on its own scratch
 * journal (`u17s<n>ojw…`) with throwaway accounts (the username twice as
 * password). Three givens have no key and are made on screen before their
 * scenario starts: version 2 of S4's "Harbour Notes", and in S8 Flo
 * Funding's tick and the end of Rita Retired's role. The visitor is a
 * browser context with an empty storage state (patterns.md, parallel lesson
 * 8); every signed-in actor gets their own `asUser` context. Every absence
 * is read settled and paired with a positive control taken the same way
 * (M4, M6); the silences of S8's mailboxes are bounded by Sam Section's
 * email. Nothing waits for the background jobs, so everything runs in the
 * parallel `ojs` project.
 */
const {test: base, expect} = require('../support/fixtures.js');
const {
    SectionsTab,
    SubmissionsPage,
    notices,
    markNotices,
    expectNoticeTopRight,
    startFormSections,
} = require('../../../../shared/playwright/pages/SectionsPages.js');
const {ReviewSettingsPage} = require('../../../../shared/playwright/pages/ReviewSettingsPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {PublicationScreen} = require('../pages/PublicationMetadataPages.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');
const {UsersRolesPage, SendInvitationWizard} = require('../pages/UserInvitationPages.js');
const {StartSubmissionPage, SubmissionWizardPage} = require('../pages/SubmissionWizardPage.js');
const {
    WorkflowPage,
    openAddReviewerModal,
    selectReviewer,
    reviewFormSelect,
} = require('../pages/ReviewStagePages.js');

const REQUIRED = 'This field is required.';
const SAVED = 'Your changes have been saved.';
const ABBREV_SPACES = 'An abbreviated title is required for the section (English)';
const LAST_ACTIVE =
    'At least one section must be active. Visit the workflow settings to disable all submissions to this journal.';
const IN_USE = 'Before this section can be deleted, you must move articles submitted to it into other sections.';
const DEACTIVATE_QUESTION = 'Are you sure you wish to deactivate this section?';
const ACTIVATE_QUESTION = 'Are you sure you wish to activate this section?';
const DELETE_QUESTION = 'Are you sure you want to permanently delete this section?';
const INACTIVE_BOX = 'Mark this section as inactive and do not allow new submissions to be made to it.';
const EDITORS_ONLY_BOX = 'Items can only be submitted by Editors and Section Editors.';
const ASSIGNMENTS_SENTENCE =
    'Select the editorial users who should be assigned automatically to all new submissions to this section.';
const NOT_ACCEPTING = 'This journal is not accepting submissions at this time.';
const SIGNED_IN_INVITATION = 'Make a new submission or view your pending submissions.';
const NO_FORM = 'None / Free Form Review';
const FORM = 'Structured Review';
const DEACTIVATE_FORM = 'Are you sure you wish to deactivate this review form? It will no longer be available for new review assignments.';
const ACTIVATE_FORM = "Are you sure you wish to activate this review form? Once it's assigned to a review you will no longer be able to deactivate it.";
const EVE_BOX = 'Assign Eve Editor as Journal editor';
const SAM_BOX = 'Assign Sam Section as Section editor';
const RITA_BOX = 'Assign Rita Retired as Section editor';
const FLO_BOX = 'Assign Flo Funding as Funding coordinator';
const NOT_ASSIGNED = 'This has not been scheduled for publication in an issue.';
const ASSIGNED_SUBJECT = 'You have been assigned as an editor on a submission to';
const CHANGED_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';

/** A visitor's page: a second browser context with no session at all (parallel lesson 8). */
const test = base.extend({
    visitor: async ({browser, baseURL}, use) => {
        const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
        const page = await context.newPage();
        await use(page);
        await context.close();
    },
});

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u17${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles, extra = {}) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles, ...extra};
}

/** A `sections[]` entry. */
function section(abbrev, title, policy, extra = {}) {
    return {abbrev, title, ...(policy ? {policy} : {}), ...extra};
}

/**
 * A scratch journal with a throwaway Journal Manager (`${tag}mg`) and
 * Author (`${tag}au`), plus `extra` accounts and context keys.
 */
async function seedJournal(ojsApi, tag, {extra = [], ...keys} = {}) {
    await ojsApi.createContext({
        tag,
        users: [user(`${tag}mg`, 'Mona', 'Manager', ['manager']), user(`${tag}au`, 'Ada', 'Author', ['author']), ...extra],
        ...keys,
    });
    return {manager: `${tag}mg`, author: `${tag}au`};
}

/** "Tidal Patterns" (or `extra.title`), submitted by the Author into the section `abbrev`. */
async function seedArticle(ojsApi, tag, author, abbrev, extra = {}) {
    const {submissionId} = await ojsApi.createSubmission({
        tag,
        context: tag,
        submitter: author,
        title: 'Tidal Patterns',
        section: abbrev,
        ...extra,
    });
    return submissionId;
}

/**
 * A page of an actor's own signed-in browser context. A browser question
 * on leaving a page is accepted (a later `goto` is the scenario's own step);
 * any other is dismissed unless a page object listens for it too
 * (`SectionWindow.closeByX` answers its own question).
 */
async function actorPage(asUser, username) {
    const page = await (await asUser(username)).newPage();
    page.on('dialog', (dialog) => {
        if (dialog.type() === 'beforeunload') return dialog.accept();
        if (page.listenerCount('dialog') > 1) return undefined;
        return dialog.dismiss();
    });
    return page;
}

/** Add Reviewer's "Review Form" option that is chosen and reads `title` (none while absent). */
function chosenForm(modal, title) {
    return reviewFormSelect(modal).locator('option:checked', {hasText: title});
}

/** Close the "Add Reviewer" window without assigning (it has no "Cancel"). */
async function closeAddReviewer(modal) {
    await modal.getByRole('button', {name: /^Close/}).first().click();
    await expect(modal).toBeHidden({timeout: 30_000});
}

/** The "Section" list of the article's "Issue" page. */
function sectionList(page) {
    return page.locator('select[name="sectionId"]');
}

/** The "Section" list's choice. */
function chosenSection(page) {
    return sectionList(page).locator('option:checked');
}

/** Open an article's workflow on its "Issue" page, on `version` when given (chosen in "All Versions"). */
async function openIssueOf(screen, submissionId, version = null) {
    await screen.gotoEditorial(submissionId);
    await chooseIssuePage(screen, version);
}

/** From an open workflow: the version, then its "Issue" page, once its "Section" list is drawn. */
async function chooseIssuePage(screen, version = null) {
    if (version) {
        // "All Versions" stands over a publication page only.
        await screen.selectPage('Title & Abstract');
        await screen.chooseVersion(version);
    }
    await screen.openIssuePage();
    if (version) await screen.expectVersion(version);
    await expect(sectionList(screen.page)).toBeVisible({timeout: 30_000});
}

test.describe('Sections', () => {
    test('S1: Create and edit a section', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            extra: [
                user(`${tag}se`, 'Sam', 'Section', ['sectionEditor']),
                user(`${tag}ed`, 'Eve', 'Editor', ['editor']),
                user(`${tag}pe`, 'Pia', 'Production', ['productionEditor']),
                user(`${tag}rv`, 'Rex', 'Reviewer', ['externalReviewer']),
            ],
            reviewForms: [{title: FORM, elements: [{question: 'Comments', type: 'textarea'}]}],
        });
        const submissionId = await seedArticle(ojsApi, tag, author, 'ART', {decisions: ['sendExternalReview']});
        const page = await actorPage(asUser, manager);
        const tab = new SectionsTab(page, tag);
        const policies = new SubmissionsPage(visitor, tag);

        // The tab with one section: the heading, "Create Section" at the
        // top right and no "Order" (the header's links as a whole list), the
        // three columns, one row "Articles", "None", unticked (Fields, the
        // "Sections" tab; Rule 1).
        await tab.goto();
        await expect(tab.heading()).toBeVisible();
        await expect(tab.headerLinks()).toHaveText(['Create Section']);
        const gridBox = await tab.grid().boundingBox();
        const addBox = await tab.addLink().boundingBox();
        expect(addBox && gridBox && addBox.x > gridBox.x + gridBox.width / 2, '"Create Section" at the right').toBe(true);
        await expect(tab.columnHeaders()).toHaveText(['Title', 'Editors', 'Inactive']);
        await expect(tab.titleCells()).toHaveText(['Articles']);
        await expect(tab.editorsCell('Articles')).toHaveText('None');
        await expect(tab.inactiveBox('Articles')).not.toBeChecked();

        // A save with nothing typed: the window headed "Create Section",
        // "Save" and "Cancel", "Word Count" empty, every "Section Options"
        // box unticked; "Save" posts nothing, the two messages, the window
        // stays (Fields, the section window).
        let win = await tab.openAdd();
        await expect(win.heading()).toHaveText('Create Section');
        await expect(win.saveButton()).toBeVisible();
        await expect(win.cancelLink()).toBeVisible();
        await expect(win.box('wordCount')).toHaveValue('');
        await expect(win.optionBoxes()).toHaveCount(7);
        for (const box of await win.optionBoxes().all()) {
            await expect(box).not.toBeChecked();
        }
        const sent = await win.saveRefusedInPlace(win.fieldError('title[en]'));
        expect(sent, 'nothing posted').toBe(0);
        await expect(win.fieldError('title[en]')).toHaveText(REQUIRED);
        await expect(win.fieldError('abbrev[en]')).toHaveText(REQUIRED);
        await expect(win.heading()).toHaveText('Create Section');

        // An abbreviation of spaces: the notice at the top right, nothing
        // marked under the boxes (the messages above, read the same way,
        // are the control), the window stays open (Fields, "Abbreviation").
        await win.type('title[en]', 'Reviews');
        await win.type('abbrev[en]', ' ');
        const refused = await expectNoticeTopRight(page, ABBREV_SPACES, () => win.save());
        expect(refused.status()).toBe(200);
        await expect(win.visibleErrors()).toHaveCount(0);
        await expect(win.heading()).toHaveText('Create Section');

        // "Editorial Assignments": the sentence, Eve's and Sam's boxes and
        // no other, so none for the Journal Manager or Pia Production
        // (Fields, "Editorial Assignments").
        await expect(win.form()).toContainText(ASSIGNMENTS_SENTENCE);
        await expect(win.checkbox(EVE_BOX)).toBeVisible();
        await expect(win.checkbox(SAM_BOX)).toBeVisible();
        await expect(win.assignmentBoxes()).toHaveCount(2);
        await expect(win.form().getByRole('checkbox', {name: /Mona Manager|Pia Production/})).toHaveCount(0);

        // The new section, last and with no editor: the window closes, the
        // notice, "Reviews" below "Articles", "None", unticked; "Order" now
        // beside "Create Section" (Rule 2; Side effects).
        await win.type('abbrev[en]', 'REV');
        await win.typeRichText('policy[en]', 'Reviews of recent books.');
        await expectNoticeTopRight(page, SAVED, () => win.saveAndClose());
        await expect(tab.titleCells()).toHaveText(['Articles', 'Reviews']);
        await expect(tab.editorsCell('Reviews')).toHaveText('None');
        await expect(tab.inactiveBox('Reviews')).not.toBeChecked();
        await expect(tab.headerLinks()).toHaveText(['Order', 'Create Section']);

        // The visitor's "Submissions" page: "Reviews" last, after
        // "Articles" with "Section default policy" (Rules 1, 12; Settings
        // bullet 3).
        await policies.goto();
        await expect(policies.blockHeadings()).toHaveText(['Articles', 'Reviews']);
        expect(await policies.policyText('Articles')).toBe('Section default policy');
        expect(await policies.policyText('Reviews')).toBe('Reviews of recent books.');

        // Edit: the window headed "Edit" holds the saved values; renamed,
        // Sam ticked, saved: the row reads "Book Reviews", "Sam Section"
        // (Rules 3, 8).
        win = await tab.openEdit('Reviews');
        await expect(win.heading()).toHaveText('Edit');
        await expect(win.box('title[en]')).toHaveValue('Reviews');
        await expect(win.box('abbrev[en]')).toHaveValue('REV');
        await expect(await win.richTextBody('policy[en]')).toHaveText('Reviews of recent books.');
        await win.type('title[en]', 'Book Reviews');
        await win.checkbox(SAM_BOX).check();
        await expectNoticeTopRight(page, SAVED, () => win.saveAndClose());
        await expect(tab.titleCells()).toHaveText(['Articles', 'Book Reviews']);
        await expect(tab.editorsCell('Book Reviews')).toHaveText('Sam Section');

        // The new name on the reader's page (Rule 3).
        await policies.goto();
        await expect(policies.blockHeadings()).toHaveText(['Articles', 'Book Reviews']);

        // The back arrow after a refused "Save": "Abbreviation" emptied,
        // "Save" posts nothing and the message shows under the box; the
        // arrow asks the question, "OK" closes the window and "REV" stays.
        // One space typed: the notice at the top right; the arrow closes
        // the window with no question (the question above, taken the same
        // way, is the control; the window's going bounds it); after a
        // reload "REV" stays (Fields, the section window; Rule 3).
        win = await tab.openEdit('Book Reviews');
        await win.type('abbrev[en]', '');
        expect(await win.saveRefusedInPlace(win.fieldError('abbrev[en]')), 'nothing posted').toBe(0);
        await expect(win.fieldError('abbrev[en]')).toHaveText(REQUIRED);
        expect(await win.closeByX('accept'), 'the back arrow after the refusal under the box asks').toEqual([CHANGED_QUESTION]);
        win = await tab.openEdit('Book Reviews');
        await expect(win.box('abbrev[en]')).toHaveValue('REV');
        await win.type('abbrev[en]', ' ');
        const spaceRefused = await expectNoticeTopRight(page, ABBREV_SPACES, () => win.save());
        expect(spaceRefused.status()).toBe(200);
        await expect(win.heading()).toHaveText('Edit');
        expect(await win.closeByX('accept'), 'the back arrow after the refusal by a notice asks nothing').toEqual([]);
        await tab.reload();
        win = await tab.openEdit('Book Reviews');
        await expect(win.box('abbrev[en]')).toHaveValue('REV');
        await win.cancel();

        // Typing after that refusal: the arrow asks again, and "OK" drops
        // what was typed (Fields, the section window).
        win = await tab.openEdit('Book Reviews');
        await win.type('abbrev[en]', ' ');
        await expectNoticeTopRight(page, ABBREV_SPACES, () => win.save());
        await win.type('title[en]', 'Draft Reviews');
        await win.box('abbrev[en]').click();
        expect(await win.closeByX('accept'), 'the back arrow after typing on asks').toEqual([CHANGED_QUESTION]);
        await expect(tab.titleCells()).toHaveText(['Articles', 'Book Reviews']);

        // Escape and the shaded page ask too: "Cancel" keeps the window and
        // the typed title, "OK" drops both, also after a reload (Fields, the
        // section window).
        win = await tab.openEdit('Book Reviews');
        await win.type('title[en]', 'Draft Reviews');
        await win.box('abbrev[en]').click();
        expect(await win.closeByEscape('dismiss'), 'Escape asks').toEqual([CHANGED_QUESTION]);
        await expect(win.heading()).toBeVisible();
        await expect(win.box('title[en]')).toHaveValue('Draft Reviews');
        expect(await win.closeByShade('accept'), 'the shaded page asks').toEqual([CHANGED_QUESTION]);
        await expect(tab.titleCells()).toHaveText(['Articles', 'Book Reviews']);
        await tab.reload();
        await expect(tab.titleCells()).toHaveText(['Articles', 'Book Reviews']);

        // "Review Form" {OJS}: the list, "None / Free Form Review" chosen;
        // "Structured Review" chosen and saved (Fields, "Review Form").
        win = await tab.openEdit('Articles');
        await expect(win.reviewFormSelect().locator('option')).toHaveText([NO_FORM, FORM]);
        await expect(win.reviewFormSelect().locator('option:checked')).toHaveText(NO_FORM);
        await win.reviewFormSelect().selectOption({label: FORM});
        await expectNoticeTopRight(page, SAVED, () => win.saveAndClose());

        // Control: "Articles", whose boxes were never ticked, still reads
        // "None" (Rule 8).
        await expect(tab.editorsCell('Articles')).toHaveText('None');
        await expect(tab.editorsCell('Book Reviews')).toHaveText('Sam Section');

        // Add Reviewer on "Tidal Patterns" at Review, Rex selected: "Review
        // Form" reads "Structured Review" (Settings bullet 6).
        const workflow = new WorkflowPage(page, tag);
        await workflow.gotoEditorial(submissionId);
        const modal = await openAddReviewerModal(page);
        await selectReviewer(page, modal, 'Rex Reviewer');
        await expect(reviewFormSelect(modal).locator('option:checked')).toHaveText(FORM);
    });

    test('S2: Order the sections', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            sections: [
                section('ART', 'Articles', 'Policy for articles.'),
                section('REV', 'Reviews', 'Policy for reviews.'),
                section('ESS', 'Essays', 'Policy for essays.'),
            ],
        });
        const page = await actorPage(asUser, manager);
        const authorPage = await actorPage(asUser, author);
        const tab = new SectionsTab(page, tag);
        const start = new StartSubmissionPage(authorPage, tag);
        const policies = new SubmissionsPage(visitor, tag);

        // "Order": the rows turn into drag handles, "Done" and "Cancel
        // ordering" show, and the rows' arrows go with their "Edit" and
        // "Delete" (the arrows before and after, read the same way, are the
        // control) (Rules 4a, 4b).
        await tab.goto();
        await expect(tab.titleCells()).toHaveText(['Articles', 'Reviews', 'Essays']);
        await expect(tab.doneLink()).toBeHidden();
        await expect(tab.dragHandles()).toHaveCount(0);
        for (const title of ['Articles', 'Reviews', 'Essays']) {
            await expect(tab.arrow(title)).toBeVisible();
        }
        await tab.startOrdering();
        for (const title of ['Articles', 'Reviews', 'Essays']) {
            await expect(tab.row(title)).toHaveClass(/\bordering\b/);
            await expect(tab.arrow(title)).toBeHidden();
        }
        await expect(tab.shownRowLinks()).toHaveCount(0);
        await expect(tab.cancelOrderingLink()).toBeVisible();
        await expect(tab.dragHandles()).toHaveCount(3);

        // "Cancel ordering": "Essays" dragged above "Articles" (read while
        // ordering), then the rows stand as before (Rule 4a).
        await tab.drag('Essays', 'Articles');
        await expect(tab.titleCells()).toHaveText(['Essays', 'Articles', 'Reviews']);
        await tab.cancelOrdering();
        await expect(tab.titleCells()).toHaveText(['Articles', 'Reviews', 'Essays']);
        await expect(tab.arrow('Essays')).toBeVisible();

        // Control: right after "Cancel ordering", the Author's "Section"
        // choice lists the old order (Rules 4a, 4c).
        await start.goto();
        await expect(startFormSections(authorPage)).toHaveText(['Articles', 'Reviews', 'Essays']);

        // "Done": the new order, no notice (bounded by the order's save; the
        // notice after "Letters" below, read the same way, is the control);
        // a reload keeps it (Rule 4a; Side effects).
        await tab.startOrdering();
        await tab.drag('Essays', 'Articles');
        await expect(tab.titleCells()).toHaveText(['Essays', 'Articles', 'Reviews']);
        await markNotices(page);
        const saved = await tab.done();
        expect(saved.status()).toBe(200);
        await expect(tab.titleCells()).toHaveText(['Essays', 'Articles', 'Reviews']);
        await expect(notices(page, undefined, {fresh: true})).toHaveCount(0);
        await tab.reload();
        await expect(tab.titleCells()).toHaveText(['Essays', 'Articles', 'Reviews']);

        // The control for the links missing while ordering: a row's arrow
        // opens "Edit" and "Delete" again (Rule 4b).
        await tab.rowControls('Essays');
        await expect(tab.shownRowLinks()).toHaveText(['Edit', 'Delete']);

        // The start form (Rule 4c).
        await start.goto();
        await expect(startFormSections(authorPage)).toHaveText(['Essays', 'Articles', 'Reviews']);

        // The "Submissions" page (Rules 4c, 12).
        await policies.goto();
        await expect(policies.blockHeadings()).toHaveText(['Essays', 'Articles', 'Reviews']);

        // A new section after an order: "Letters" is the last row (Rule 2).
        const win = await tab.openAdd();
        await win.type('title[en]', 'Letters');
        await win.type('abbrev[en]', 'LET');
        await expectNoticeTopRight(page, SAVED, () => win.saveAndClose());
        await expect(tab.titleCells()).toHaveText(['Essays', 'Articles', 'Reviews', 'Letters']);
    });

    test('S3: Deactivate and reactivate a section', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s3', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            sections: [section('ART', 'Articles', 'Policy for articles.'), section('REV', 'Reviews', 'Policy for reviews.')],
            extra: [user(`${tag}rv`, 'Rex', 'Reviewer', ['externalReviewer'])],
            reviewForms: [{title: FORM, elements: [{question: 'Comments', type: 'textarea'}]}],
        });
        const submissionId = await seedArticle(ojsApi, tag, author, 'REV');
        const oceanId = await seedArticle(ojsApi, tag, author, 'ART', {title: 'Ocean Currents', decisions: ['sendExternalReview']});
        const page = await actorPage(asUser, manager);
        const tab = new SectionsTab(page, tag);
        const policies = new SubmissionsPage(visitor, tag);

        // The visitor's page before: both blocks (the control for the
        // absence below).
        await policies.goto();
        await expect(policies.blockHeadings()).toHaveText(['Articles', 'Reviews']);

        // Deactivate from the table: "Confirm" asks, "OK" ticks the box and
        // shows the notice (Rule 5; Side effects).
        await tab.goto();
        let confirm = await tab.pressInactive('Reviews');
        await expect(confirm.question()).toHaveText(DEACTIVATE_QUESTION);
        await expect(confirm.button('OK')).toBeVisible();
        await expect(confirm.button('Cancel')).toBeVisible();
        await expectNoticeTopRight(page, SAVED, () => tab.confirm(confirm));
        await expect(tab.inactiveBox('Reviews')).toBeChecked();

        // The visitor's page: "Articles" and no "Reviews" (Rules 5d, 12a).
        await policies.goto();
        await expect(policies.blockHeadings()).toHaveText(['Articles']);

        // The "Issue" page: the "Section" list offers "Reviews (Inactive)"
        // (Rule 5b).
        await openIssueOf(new PublishScreen(page, tag), submissionId);
        await expect(sectionList(page).locator('option')).toHaveText(['Articles', 'Reviews (Inactive)']);
        await expect(chosenSection(page)).toHaveText('Reviews (Inactive)');

        // The last active section, from the table: "OK", the box stays
        // unticked, the notice (Rule 6a).
        await tab.goto();
        confirm = await tab.pressInactive('Articles');
        await expect(confirm.question()).toHaveText(DEACTIVATE_QUESTION);
        await expectNoticeTopRight(page, LAST_ACTIVE, () => tab.confirm(confirm));
        await expect(tab.inactiveBox('Articles')).not.toBeChecked();

        // The last active section, from its window: the notice, the window
        // open with the box ticked; "Cancel": still unticked (Rule 6b).
        let win = await tab.openEdit('Articles');
        await win.checkbox(INACTIVE_BOX).check();
        await expectNoticeTopRight(page, LAST_ACTIVE, () => win.save());
        await expect(win.heading()).toHaveText('Edit');
        await expect(win.checkbox(INACTIVE_BOX)).toBeChecked();
        await win.cancel();
        await expect(tab.inactiveBox('Articles')).not.toBeChecked();
        await tab.reload();
        await expect(tab.inactiveBox('Articles')).not.toBeChecked();

        // Reactivate: "…activate this section?", "OK": unticked, the
        // notice; the visitor's page has "Reviews" back (Rules 5, 12a).
        confirm = await tab.pressInactive('Reviews');
        await expect(confirm.question()).toHaveText(ACTIVATE_QUESTION);
        await expectNoticeTopRight(page, SAVED, () => tab.confirm(confirm));
        await expect(tab.inactiveBox('Reviews')).not.toBeChecked();
        await policies.goto();
        await expect(policies.blockHeadings()).toHaveText(['Articles', 'Reviews']);

        // Deactivate from the window: it closes, the notice, the box ticked
        // (Rule 5; Settings bullet 1).
        win = await tab.openEdit('Reviews');
        await win.checkbox(INACTIVE_BOX).check();
        await expectNoticeTopRight(page, SAVED, () => win.saveAndClose());
        await expect(tab.inactiveBox('Reviews')).toBeChecked();

        // An inactive default review form {OJS}: "Structured Review" chosen
        // for "Articles" and saved, then made inactive on "Review Forms"
        // (Fields, "Review Form"; Settings bullet 6).
        win = await tab.openEdit('Articles');
        await expect(win.form()).toContainText('Review Form');
        await win.reviewFormSelect().selectOption({label: FORM});
        await expectNoticeTopRight(page, SAVED, () => win.saveAndClose());
        const settings = new ReviewSettingsPage(page, tag);
        const forms = settings.forms;
        await settings.goto('Review Forms');
        await expect(forms.activeBox(forms.row(FORM).first())).toBeChecked();
        await forms.activeBox(forms.row(FORM).first()).click();
        await forms.answerConfirm(DEACTIVATE_FORM, 'OK');
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.activeBox(forms.row(FORM).first())).not.toBeChecked();

        // Add Reviewer on "Ocean Currents", Rex selected: "Review Form" does
        // not read "Structured Review" (read once the request form's review
        // type radios are in; the read after reactivation below, taken the
        // same way, is the control). Closed without assigning.
        const workflow = new WorkflowPage(page, tag);
        await workflow.gotoEditorial(oceanId);
        let modal = await openAddReviewerModal(page);
        await selectReviewer(page, modal, 'Rex Reviewer');
        await expect(modal.locator('#regularReviewerForm input[name="reviewMethod"]').first()).toBeVisible();
        await expect(chosenForm(modal, FORM)).toHaveCount(0);
        await closeAddReviewer(modal);

        // The "Articles" window meanwhile has no "Review Form" (the list
        // chosen from above, read the same way, is the control); left with
        // "Cancel", never "Save" (A11) (Fields, "Review Form").
        await tab.goto();
        win = await tab.openEdit('Articles');
        await expect(win.box('title[en]')).toHaveValue('Articles');
        await expect(win.reviewFormSelect()).toHaveCount(0);
        await expect(win.form()).not.toContainText('Review Form');
        await win.cancel();

        // "Structured Review" active again: Add Reviewer preselects it
        // again (Settings bullet 6).
        await settings.goto('Review Forms');
        await forms.activeBox(forms.row(FORM).first()).click();
        await forms.answerConfirm(ACTIVATE_FORM, 'OK');
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.activeBox(forms.row(FORM).first())).toBeChecked();
        await workflow.gotoEditorial(oceanId);
        modal = await openAddReviewerModal(page);
        await selectReviewer(page, modal, 'Rex Reviewer');
        await expect(modal.locator('#regularReviewerForm input[name="reviewMethod"]').first()).toBeVisible();
        await expect(chosenForm(modal, FORM)).toHaveCount(1);
        await expect(reviewFormSelect(modal).locator('option:checked')).toHaveText(FORM);
        await closeAddReviewer(modal);

        // Control: "Articles" stayed active, and its block never left the
        // visitor's page (Rule 6).
        await tab.goto();
        await expect(tab.inactiveBox('Articles')).not.toBeChecked();
        await policies.goto();
        await expect(policies.blockHeadings()).toHaveText(['Articles']);
    });

    test('S4: Delete a section', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            sections: [
                section('ART', 'Articles', 'Policy for articles.'),
                section('REV', 'Reviews', 'Policy for reviews.'),
                section('ESS', 'Essays', 'Policy for essays.'),
            ],
            extra: [user(`${tag}se`, 'Sam', 'Section', ['sectionEditor'], {sections: ['ESS']})],
        });
        const tidalId = await seedArticle(ojsApi, tag, author, 'REV', {tag: `${tag}t`});
        const harbourId = await seedArticle(ojsApi, tag, author, 'REV', {tag: `${tag}h`, title: 'Harbour Notes', published: true});
        const page = await actorPage(asUser, manager);
        const tab = new SectionsTab(page, tag);
        const screen = new PublishScreen(page, tag);

        // The given: version 2 of "Harbour Notes", made on screen (footnote
        // s: no key makes one) and left unpublished.
        await screen.gotoEditorial(harbourId);
        await screen.selectPage('Title & Abstract');
        await screen.createNewVersion();
        // The panel lands on a workflow stage: back to the publication.
        await screen.selectPage('Title & Abstract');
        await screen.expectVersion(2);

        /** Move the open "Issue" page's article from "Reviews" to "Articles". */
        const moveToArticles = async () => {
            await expect(chosenSection(page)).toHaveText('Reviews');
            await sectionList(page).selectOption({label: 'Articles'});
            await screen.pressEntrySave(true);
        };

        // The delete window (Rule 7).
        await tab.goto();
        let del = await tab.openDelete('Reviews');
        await expect(del.question()).toHaveText(DELETE_QUESTION);
        await expect(del.button('OK')).toBeVisible();
        await expect(del.button('Cancel')).toBeVisible();

        // A section holding an article: the row stays, the notice (Rule 7a).
        await expectNoticeTopRight(page, IN_USE, () => tab.confirm(del));
        await expect(tab.titleCells()).toHaveText(['Articles', 'Reviews', 'Essays']);

        // Moving the article out: "Articles" chosen and saved, in no issue;
        // the reload keeps it (Rule 7c).
        await openIssueOf(screen, tidalId);
        await screen.expectIssueSentence(NOT_ASSIGNED, 'Assign to Issue');
        await moveToArticles();
        await page.reload();
        await screen.expectOpen();
        await chooseIssuePage(screen);
        await expect(chosenSection(page)).toHaveText('Articles');
        await screen.expectIssueSentence(NOT_ASSIGNED, 'Assign to Issue');

        // An older version still in the section: version 2 moved, version 1
        // left behind, and the row stays (Rules 7a, 7c).
        await openIssueOf(screen, harbourId, 2);
        await moveToArticles();
        await tab.goto();
        del = await tab.openDelete('Reviews');
        await expectNoticeTopRight(page, IN_USE, () => tab.confirm(del));
        await expect(tab.titleCells()).toHaveText(['Articles', 'Reviews', 'Essays']);

        // The published version moved, still published (Rule 7c).
        await openIssueOf(screen, harbourId, 1);
        await expect(screen.publishingControl('Unpublish')).toBeVisible({timeout: 30_000});
        await moveToArticles();
        await page.reload();
        await screen.expectOpen();
        await chooseIssuePage(screen, 1);
        await expect(chosenSection(page)).toHaveText('Articles');
        await expect(screen.publishingControl('Unpublish')).toBeVisible({timeout: 30_000});

        // The emptied section: the row goes, no notice (bounded by the
        // delete's answer; the refusal above, read the same way, is the
        // control) (Rule 7; Side effects).
        await tab.goto();
        del = await tab.openDelete('Reviews');
        await markNotices(page);
        const deleted = await tab.confirm(del);
        expect(deleted.status()).toBe(200);
        await expect(tab.titleCells()).toHaveText(['Articles', 'Essays']);
        await expect(notices(page, undefined, {fresh: true})).toHaveCount(0);

        // Its editors go with it: "Essays" reads "Sam Section"; deleted and
        // created again, it reads "None" (Rule 2; Side effects).
        await expect(tab.editorsCell('Essays')).toHaveText('Sam Section');
        del = await tab.openDelete('Essays');
        await tab.confirm(del);
        await expect(tab.titleCells()).toHaveText(['Articles']);
        const win = await tab.openAdd();
        await win.type('title[en]', 'Essays');
        await win.type('abbrev[en]', 'ESS');
        await expectNoticeTopRight(page, SAVED, () => win.saveAndClose());
        await expect(tab.titleCells()).toHaveText(['Articles', 'Essays']);
        await expect(tab.editorsCell('Essays')).toHaveText('None');

        // The last active section: "Articles" deactivated, then "Essays"
        // deleted: the row stays, the notice (Rules 6c, 7b).
        const confirm = await tab.pressInactive('Articles');
        await expectNoticeTopRight(page, SAVED, () => tab.confirm(confirm));
        await expect(tab.inactiveBox('Articles')).toBeChecked();
        del = await tab.openDelete('Essays');
        await expectNoticeTopRight(page, LAST_ACTIVE, () => tab.confirm(del));
        await expect(tab.titleCells()).toHaveText(['Articles', 'Essays']);

        // Control: after a reload, "Articles" ticked, "Essays", no
        // "Reviews" (Rules 1, 7).
        await tab.reload();
        await expect(tab.titleCells()).toHaveText(['Articles', 'Essays']);
        await expect(tab.inactiveBox('Articles')).toBeChecked();
        await expect(tab.inactiveBox('Essays')).not.toBeChecked();
    });

    test('S5: The "Submissions" page\'s section policies', async ({asUser, ojsApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            sections: [
                section('ART', {en: 'Articles', fr_CA: 'Textes'}, {
                    en: 'Policy for articles.',
                    fr_CA: 'Politique pour les textes.',
                }),
                section('REV', 'Reviews', 'Policy for reviews.'),
                section('NOTE', 'Notes'),
            ],
        });
        // The journal has two languages, so its addresses name one.
        const english = {locale: 'en'};
        const page = await actorPage(asUser, manager);
        const authorPage = await actorPage(asUser, author);
        const tab = new SectionsTab(page, tag, english);
        const visitorView = new SubmissionsPage(visitor, tag, english);
        const visitorFrench = new SubmissionsPage(visitor, tag, {locale: 'fr_CA', heading: 'Soumissions'});
        const authorView = new SubmissionsPage(authorPage, tag, english);
        const managerView = new SubmissionsPage(page, tag, english);

        // The visitor: after the checklist, "Articles" and "Reviews" with
        // their policies, no "Notes", no submission line (the Author's
        // lines below, read the same way, are the control) (Rules 12, 12b;
        // Settings bullet 3). Control: no "not accepting" notice (Rule 13).
        await visitorView.goto();
        await expect(visitorView.checklist()).toBeVisible();
        await expect(visitorView.blockHeadings()).toHaveText(['Articles', 'Reviews']);
        await expect(visitorView.blocksAfterChecklist()).toHaveCount(2);
        expect(await visitorView.policyText('Articles')).toBe('Policy for articles.');
        expect(await visitorView.policyText('Reviews')).toBe('Policy for reviews.');
        await expect(visitorView.submitLines()).toHaveCount(0);
        await expect(visitorView.notice()).toBeVisible();
        await expect(visitorView.notice()).not.toContainText(NOT_ACCEPTING);

        // The page in French: the French title and policy, and the English
        // ones where the section has nothing in French (Rule 12).
        await visitorFrench.goto();
        await expect(visitorFrench.blockHeadings()).toHaveText(['Textes', 'Reviews']);
        expect(await visitorFrench.policyText('Textes')).toBe('Politique pour les textes.');
        expect(await visitorFrench.policyText('Reviews')).toBe('Policy for reviews.');

        // The signed-in Author: the same blocks, each with its line and
        // link (Rule 12b). Control: no "not accepting" notice (Rule 13).
        await authorView.goto();
        await expect(authorView.blockHeadings()).toHaveText(['Articles', 'Reviews']);
        await expect(authorView.submitLine('Articles')).toHaveText('Make a new submission to the Articles section.');
        await expect(authorView.submitLine('Reviews')).toHaveText('Make a new submission to the Reviews section.');
        await expect(authorView.submitLink('Articles')).toBeVisible();
        await expect(authorView.submitLink('Reviews')).toBeVisible();
        await expect(authorView.notice()).toHaveText(SIGNED_IN_INVITATION);

        // Restricted and inactive: "Reviews" editor-only, "Articles"
        // inactive (Rule 5; Settings bullets 1, 2).
        await tab.goto();
        let win = await tab.openEdit('Reviews');
        await win.checkbox(EDITORS_ONLY_BOX).check();
        await expectNoticeTopRight(page, SAVED, () => win.saveAndClose());
        const confirm = await tab.pressInactive('Articles');
        await expectNoticeTopRight(page, SAVED, () => tab.confirm(confirm));
        await expect(tab.inactiveBox('Articles')).toBeChecked();

        // The Author's and the visitor's page: no block (the checklist is
        // the control), and still no "not accepting" notice (Rules 5d, 12a,
        // 13; Settings bullet 2).
        await authorView.goto();
        await expect(authorView.checklist()).toBeVisible();
        await expect(authorView.blocks()).toHaveCount(0);
        await expect(authorView.notice()).toHaveText(SIGNED_IN_INVITATION);
        await visitorView.goto();
        await expect(visitorView.checklist()).toBeVisible();
        await expect(visitorView.blocks()).toHaveCount(0);
        await expect(visitorView.notice()).toBeVisible();
        await expect(visitorView.notice()).not.toContainText(NOT_ACCEPTING);

        // The Journal Manager's page: both blocks (Rule 12a).
        await managerView.goto();
        await expect(managerView.blockHeadings()).toHaveText(['Articles', 'Reviews']);

        // No section open: "Notes" editor-only too; the Author and the
        // visitor read "not accepting", the Journal Manager the invitation
        // and both blocks (Rules 13, 13a).
        await tab.goto();
        win = await tab.openEdit('Notes');
        await win.checkbox(EDITORS_ONLY_BOX).check();
        await expectNoticeTopRight(page, SAVED, () => win.saveAndClose());
        await authorView.goto();
        await expect(authorView.notice()).toHaveText(NOT_ACCEPTING);
        await visitorView.goto();
        await expect(visitorView.notice()).toHaveText(NOT_ACCEPTING);
        await managerView.goto();
        await expect(managerView.notice()).toHaveText(SIGNED_IN_INVITATION);
        await expect(managerView.blockHeadings()).toHaveText(['Articles', 'Reviews']);
    });

    test('S8: A submission arrives in a section with editors and a word limit', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const [sam, rita, flo] = ['ss', 'rr', 'ff'].map((k) => `${tag}${k}`);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            sections: [section('ART', 'Articles'), section('REV', 'Reviews', undefined, {wordCount: 10})],
            extra: [
                user(sam, 'Sam', 'Section', ['sectionEditor'], {sections: ['REV']}),
                // Also an Author, so that the Section Editor role can be ended.
                user(rita, 'Rita', 'Retired', ['sectionEditor', 'author'], {sections: ['REV']}),
                user(flo, 'Flo', 'Funding', ['funding']),
            ],
        });
        const submissionId = await seedArticle(ojsApi, tag, author, 'REV', {title: 'Kelp Notes', submitted: false});
        const page = await actorPage(asUser, manager);
        const tab = new SectionsTab(page, tag);

        // The given: Flo Funding ticked beside the two Section Editors, then
        // Rita Retired's role ended, with no "Save" in the window after that.
        await tab.goto();
        let win = await tab.openEdit('Reviews');
        await expect(win.checkbox(SAM_BOX)).toBeChecked();
        await expect(win.checkbox(RITA_BOX)).toBeChecked();
        await win.checkbox(FLO_BOX).check();
        await win.saveAndClose();
        for (const name of ['Sam Section', 'Rita Retired', 'Flo Funding']) {
            await expect(tab.editorsCell('Reviews')).toContainText(name);
        }
        const usersRoles = new UsersRolesPage(page, tag);
        await usersRoles.goto();
        await usersRoles.editUser(`${rita}@mail.test`);
        const member = new SendInvitationWizard(page);
        await member.openRemoveRole(member.currentRoleRow('Section editor'));
        await member.confirmRemoveRole();

        // The word limit in the wizard (Settings bullet 4).
        const authorPage = await actorPage(asUser, author);
        const wizard = new SubmissionWizardPage(authorPage, tag);
        await wizard.goto(submissionId);
        await wizard.expectStep('Details');
        await wizard.fillRichText('titleAbstract-abstract-control-en', 'Kelp grows fast in cold water.');
        await expect(new PublicationScreen(authorPage, tag).wordLimitLine()).toHaveText(/^\s*Word Count: 6\/10\s*$/);

        // Who is assigned: Sam Section, ticked in the same window as Rita
        // Retired and still holding the role (the control), and Flo Funding;
        // not Rita Retired (Rules 8, 8c; Side effects).
        await wizard.continueTo('Upload Files');
        await wizard.uploadFile();
        await wizard.continueTo('Contributors');
        await wizard.continueTo('For the Editors');
        await wizard.continueToReview(submissionId);
        await wizard.submitAndConfirm();
        const participants = new ParticipantsPanel(page, tag);
        await participants.goto(submissionId);
        await expect(participants.row('Sam Section', 'Section editor')).toHaveCount(1);
        await expect(participants.row('Flo Funding', 'Funding coordinator')).toHaveCount(1);
        await expect(participants.row('Rita Retired')).toHaveCount(0);

        // Who is emailed: one email to Sam Section, none to the two others,
        // bounded by it (Rules 8a, 8c).
        const toSam = {to: `${sam}@mail.test`, subject: ASSIGNED_SUBJECT};
        await pkpMail.find({...toSam, contains: 'Kelp Notes'});
        expect(await pkpMail.count(toSam), 'the emails to Sam Section').toBe(1);
        for (const username of [flo, rita]) {
            await pkpMail.expectNone({to: `${username}@mail.test`, subject: ASSIGNED_SUBJECT, afterControl: toSam});
        }

        // The section's next "Save": the two boxes ticked, none for Rita
        // Retired as Section editor; saved unchanged, "Editors" names the two
        // and not Rita Retired, whom it still named before (Rule 8c).
        await tab.goto();
        await expect(tab.editorsCell('Reviews')).toContainText('Rita Retired');
        win = await tab.openEdit('Reviews');
        await expect(win.checkbox(SAM_BOX)).toBeChecked();
        await expect(win.checkbox(FLO_BOX)).toBeChecked();
        await expect(win.checkbox(RITA_BOX)).toHaveCount(0);
        await win.saveAndClose();
        const expectEditors = async () => {
            await expect(tab.editorsCell('Reviews')).not.toContainText('Rita Retired');
            await expect(tab.editorsCell('Reviews')).toContainText('Sam Section');
            await expect(tab.editorsCell('Reviews')).toContainText('Flo Funding');
        };
        await expectEditors();
        await tab.reload();
        await expectEditors();
    });
});
