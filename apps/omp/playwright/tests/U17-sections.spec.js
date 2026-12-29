// @ts-check
/**
 * @file playwright/tests/U17-sections.spec.js
 *
 * Sections — OMP suite: one test for each of the two canonical scenarios a
 * press runs, S7 {OMP} (a press's series) and S8 {OMP} (a series that holds
 * a book, deleted), in the press's own words: the Press Manager, Settings ›
 * Press › "Series", "Add Series", the series window.
 * S1–S5 are {OJS OPS} and S6 {OPS}: a press has no section, and its series
 * are S7's (Rule 1; OMP1), so they cost the press no test.
 * Spec: docs/specs/U17-sections.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - OMP2 🐞: S7 reads that "new series" is refused with a notice about the
 *   series path, never the "only letters and numbers" words.
 * - OMP6 ❓: S7 reads "Textbooks" as one row of two, never its place; the
 *   order is read only after "Order" and "Done".
 * - OMP3 🐞, OMP9 🐞: no test uploads a cover or opens a series' page.
 * - OMP8 🐞: S7 never reads the path help.
 * - OMP4 ❓: the press has no category, so the window has no "Categories".
 * - A6 🐞: S7 reads that a title of spaces only is refused with a notice,
 *   never the notice's words.
 * - A13 🐞: S7 presses only "Cancel" on the question asked while ordering.
 * - A12 🐞, A14 🐞, A15 ❓, OMP10 🐞, OMP11 🐞, OMP12 🐞: no test deletes a
 *   series under an open window, opens the statistics, disables an account
 *   or uploads a cover.
 * - A1–A5, A7, A8, A10, A11, A16, OPS1–OPS5, OPS7: the journal's and the
 *   preprint server's, in those trees.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are only read. S7 runs on its own scratch press (`u17s7omw…`) with a
 * throwaway Press Manager "Mona Manager" (`…mg`) and Author "Ada Author"
 * (`…au`), the username twice as password, and no series and no category,
 * as footnote s says (its series are made on screen through "Add Series",
 * as the scenario does; S8's are seeded through `series[]`). The
 * signed-out visitor is a second browser context with an empty storage
 * state (patterns.md, parallel lesson 8); the Manager and the Author get
 * their own `asUser` contexts. Every absence is read settled and paired
 * with a positive control taken the same way (M4, M6): the header's links
 * as a whole list, the window's tick-box groups by label beside the one
 * that is there, a missing notice after the answer that would have carried
 * it beside a notice read the same way. Everything runs in the parallel
 * `omp` project.
 *
 * Page objects: shared/playwright/pages/SectionsPages.js (the "Series" tab
 * and its "Order" mode, the series window, the "Confirm" and "Delete"
 * windows, the notices, About › "Submissions"); the series window's "ISSN"
 * group is read through the local `issnGroup` helper below (revision
 * 2026-11-12: the ISSN paragraph and the reactivated series, the guards of
 * the retired OMP7 and OMP5). Revision 2026-12-18: the back arrow after a
 * refused "Save", through the window's `closeByArrow`. Revision 2026-12-29:
 * S7's tick box as the only change (`closeByArrow`, `closeByEscape`,
 * `closeByShade`) and its "Cancel" while ordering; S8, on a scratch press
 * (`u17s8omw…`) seeded with its two series and the published book, the
 * second version made on screen (no key makes one), through
 * `createNewVersion` and `saveCatalogEntrySeries` of PublicationPages.js and
 * the shared WorkflowPage.
 */
const {test: base, expect} = require('../support/fixtures.js');
const {
    SectionsTab,
    SubmissionsPage,
    notices,
    markNotices,
    expectNotice,
    expectNoticeTopRight,
    noticesGone,
    pastCloseWindow,
} = require('../../../../shared/playwright/pages/SectionsPages.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {createNewVersion, saveCatalogEntrySeries} = require('../pages/PublicationPages.js');

const REQUIRED = 'This field is required.';
const SAVED = 'Your changes have been saved.';
const REQUIRED_NOTE = 'Required fields are marked with an asterisk: *';
const PATH_REFUSED = /The series path\b/; // OMP2: the words after it are the defect
const PATH_IN_USE = 'The series path already exists. Please enter a unique path.';
const BAD_ISSN = 'Please enter a valid ISSN.';
const SAME_ISSN = 'Online and print ISSN must not be the same.';
const DEACTIVATE_QUESTION = 'Are you sure you wish to deactivate this series?';
const ACTIVATE_QUESTION = 'Are you sure you wish to activate this series?';
const ISSN_SENTENCE = 'is an eight-digit number which identifies periodical publications including electronic serials';
const CHANGED_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';
const DELETE_QUESTION = 'Are you sure you wish to delete this item? This action cannot be undone.';
const IN_USE = 'Before this series can be deleted, you must move associated submissions with this series to other series.';
const LAST_ACTIVE = /At least one section must be active/;
const INACTIVE_BOX = 'Mark this series as inactive and do not allow new submissions to be made to it.';
const RESTRICTED_BOX = "Don't allow authors to submit directly to this series.";
const SIGNED_OUT_INVITATION = 'Login or Register to make a submission.';
const SIGNED_IN_INVITATION = 'Make a new submission or view your pending submissions.';
const SORT_OPTIONS = [
    'Title (A-Z)',
    'Title (Z-A)',
    'Publication date (oldest first)',
    'Publication date (newest first)',
    'Series position (lowest first)',
    'Series position (highest first)',
];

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
    return `u17${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * The series window's "ISSN" group (its "ISSN" label, the paragraph, the
 * two boxes) and the paragraph under the label (a local helper: the shared
 * page object is not this session's to edit).
 *
 * @param {import('@playwright/test').Locator} form the window's form
 */
function issnGroup(form) {
    return form.locator('div.section').filter({has: form.page().locator('span.label', {hasText: /^\s*ISSN\s*$/})});
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/**
 * A page of an actor's own signed-in browser context. A browser question
 * on leaving a page is accepted (a later `goto` is the scenario's own step);
 * any other is dismissed unless a page object listens for it too
 * (the ways out of `SectionWindow` answer their own question).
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

test.describe('Sections', () => {
    test('S7: A press\'s series', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        await ompApi.createContext({
            tag,
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(author, 'Ada', 'Author', ['author'])],
        });
        const page = await actorPage(asUser, manager);
        const tab = new SectionsTab(page, tag, {tab: 'Series', addLabel: 'Add Series'});

        // A press with no series: the heading "Series", "Add Series" at the
        // top right and no "Order" (the header's links as a whole list), the
        // four columns, "No Items" and no row (Fields, the "Series" tab;
        // Rule 1).
        await tab.goto();
        await expect(tab.heading()).toBeVisible();
        await expect(tab.headerLinks()).toHaveText(['Add Series']);
        const gridBox = await tab.grid().boundingBox();
        const addBox = await tab.addLink().boundingBox();
        expect(addBox && gridBox && addBox.x > gridBox.x + gridBox.width / 2, '"Add Series" at the right').toBe(true);
        await expect(tab.columnHeaders()).toHaveText(['Title', 'Categories', 'Editors', 'Inactive']);
        await expect(tab.noItems()).toBeVisible();
        await expect(tab.noItems()).toHaveText('No Items');
        await expect(tab.rows()).toHaveCount(0);

        // The series window: headed "Add Series", ending in the note, "Save"
        // and "Cancel"; "Order of monographs" on "Title (A-Z)", both boxes
        // unticked, no "Categories" group ("Editorial Assignments", read
        // the same way, is the control) (Fields, the series window).
        let win = await tab.openAdd();
        await expect(win.heading()).toHaveText('Add Series');
        await expect(win.requiredNote()).toHaveText(REQUIRED_NOTE);
        await expect(win.saveButton()).toBeVisible();
        await expect(win.cancelLink()).toBeVisible();
        const noteBox = await win.requiredNote().boundingBox();
        const saveBox = await win.saveButton().boundingBox();
        expect(noteBox && saveBox && noteBox.y < saveBox.y, 'the note above "Save"').toBe(true);
        await expect(win.select('sortOption').locator('option')).toHaveText(SORT_OPTIONS);
        await expect(win.selectedOption('sortOption')).toHaveText('Title (A-Z)');
        await expect(win.checkbox(INACTIVE_BOX)).not.toBeChecked();
        await expect(win.checkbox(RESTRICTED_BOX)).not.toBeChecked();
        await expect(win.boxGroup('Editorial Assignments')).toHaveCount(1);
        await expect(win.boxGroup('Categories')).toHaveCount(0);
        await expect(win.form()).not.toContainText('Categories');

        // The ISSN paragraph: under "ISSN", above "Online ISSN" and "Print
        // ISSN", "…an eight-digit number which identifies periodical
        // publications including electronic serials…" with the link "ISSN
        // International Centre" (Fields, "ISSN"; OMP7 retired).
        const issn = issnGroup(win.form());
        await expect(issn).toHaveCount(1);
        const issnParagraph = issn.locator('label.description');
        await expect(issnParagraph).toContainText(ISSN_SENTENCE);
        await expect(issnParagraph.getByRole('link', {name: 'ISSN International Centre', exact: true})).toBeVisible();
        const paragraphBox = await issnParagraph.boundingBox();
        for (const [name, label] of [['onlineIssn', 'Online ISSN'], ['printIssn', 'Print ISSN']]) {
            await expect(issn.getByLabel(label, {exact: true})).toHaveAttribute('name', name);
            const boxBox = await win.box(name).boundingBox();
            expect(paragraphBox && boxBox && paragraphBox.y + paragraphBox.height <= boxBox.y + 1, `the paragraph above "${name}"`).toBe(true);
        }

        // An empty "Path": "The" and "Monographs" typed, "Save" posts
        // nothing, "This field is required." under "Path" and under no other
        // box, the window stays (Fields, "Path").
        await win.type('prefix[en]', 'The');
        await win.type('title[en]', 'Monographs');
        const sent = await win.saveRefusedInPlace(win.fieldError('path'));
        expect(sent, 'nothing posted').toBe(0);
        await expect(win.fieldError('path')).toHaveText(REQUIRED);
        await expect(win.visibleErrors()).toHaveCount(1);
        await expect(win.heading()).toHaveText('Add Series');

        // A refused path: "new series", the notice about the series path at
        // the top right [OMP2], nothing marked under the box, the window
        // stays (Fields, "Path").
        await win.type('path', 'new series');
        let refused = await expectNoticeTopRight(page, PATH_REFUSED, () => win.save());
        expect(refused.status()).toBe(200);
        await expect(win.visibleErrors()).toHaveCount(0);
        await expect(win.heading()).toHaveText('Add Series');

        // Refused ISSNs: "1234", then the same number in both boxes; the
        // window stays both times (Fields, "ISSN").
        await win.type('path', 'monographs');
        await win.type('onlineIssn', '1234');
        refused = await expectNoticeTopRight(page, BAD_ISSN, () => win.save());
        expect(refused.status()).toBe(200);
        await expect(win.heading()).toHaveText('Add Series');
        await win.type('onlineIssn', '0378-5955');
        await win.type('printIssn', '0378-5955');
        await expectNoticeTopRight(page, SAME_ISSN, () => win.save());
        await expect(win.heading()).toHaveText('Add Series');
        await win.type('printIssn', '');

        // Saved, closed to authors: the window closes, the notice, one row
        // "The Monographs", "None" under "Categories" and "Editors",
        // "Inactive" unticked (Fields, the "Series" tab; Rule 10). The three
        // refusals' notices are let go first: stacked, a fourth stands below
        // the top of the page.
        await win.checkbox(RESTRICTED_BOX).check();
        await noticesGone(page);
        await expectNoticeTopRight(page, SAVED, () => win.saveAndClose());
        await expect(tab.titleCells()).toHaveText(['The Monographs']);
        await expect(tab.categoriesCell('The Monographs')).toHaveText('None');
        await expect(tab.editorsCell('The Monographs')).toHaveText('None');
        await expect(tab.inactiveBox('The Monographs')).not.toBeChecked();
        await expect(tab.noItems()).toBeHidden();

        // The press's "Submissions" page, "The Monographs" its only series:
        // the visitor reads the signed-out invitation and no block names the
        // series (the page's own blocks, read the same way, are there); the
        // Author reads the signed-in invitation (Rules 12c, 13c).
        const policies = new SubmissionsPage(visitor, tag);
        await policies.goto();
        await expect(policies.notice()).toHaveText(SIGNED_OUT_INVITATION);
        await expect(policies.root().locator('h2').first()).toHaveText('Author Guidelines');
        await expect(policies.blocks()).toHaveCount(0);
        await expect(policies.root()).not.toContainText('Monographs');
        const authorPage = await actorPage(asUser, author);
        const authorPolicies = new SubmissionsPage(authorPage, tag);
        await authorPolicies.goto();
        await expect(authorPolicies.notice()).toHaveText(SIGNED_IN_INVITATION);
        await expect(authorPolicies.blocks()).toHaveCount(0);
        await expect(authorPolicies.root()).not.toContainText('Monographs');

        // The back arrow after a refused "Save": one space as "Title",
        // "Save": a notice at the top right (its words are A6's, so any
        // text), the window stays; the back arrow closes it with no question
        // (the window's going bounds it). After a reload "Title" reads
        // "Monographs"; there a change typed and the back arrow pressed asks
        // the question (the control, taken the same way, answered "Cancel"
        // so the window stays), and "Cancel" closes it (Fields, the section
        // window).
        win = await tab.openEdit('The Monographs');
        await expect(win.box('title[en]')).toHaveValue('Monographs');
        await win.type('title[en]', ' ');
        const spaceRefused = await expectNoticeTopRight(page, /\S/, () => win.save());
        expect(spaceRefused.status()).toBe(200);
        await expect(win.form()).toBeVisible();
        await expect(win.heading()).toHaveText('Edit');
        expect(await win.closeByArrow('accept'), 'the back arrow after the refusal by a notice asks nothing').toEqual([]);
        await tab.reload();
        win = await tab.openEdit('The Monographs');
        await expect(win.box('title[en]')).toHaveValue('Monographs');
        await win.type('title[en]', 'Monographs Two');
        expect(await win.closeByArrow('dismiss'), 'the back arrow after a change asks (control)').toEqual([CHANGED_QUESTION]);
        await expect(win.form()).toBeVisible();
        await win.cancel();
        await pastCloseWindow(page);
        await expect(tab.titleCells()).toHaveText(['The Monographs']);

        // A tick box the only change: "Mark this series as inactive…" ticked,
        // the back arrow, Escape and a press on the shaded page beside the
        // window each ask the question once, and "OK" closes the window; each
        // reopened window reads the box unticked, and after a reload the
        // row's "Inactive" box is unticked (Fields, "Leaving the window
        // without "Save""; Rule 5).
        for (const [way, leave] of /** @type {[string, 'closeByArrow'|'closeByEscape'|'closeByShade'][]} */ ([
            ['the back arrow', 'closeByArrow'],
            ['Escape', 'closeByEscape'],
            ['the shaded page', 'closeByShade'],
        ])) {
            win = await tab.openEdit('The Monographs');
            await expect(win.heading()).toHaveText('Edit');
            await expect(win.checkbox(INACTIVE_BOX)).not.toBeChecked();
            await win.checkbox(INACTIVE_BOX).check();
            expect(await win[leave]('accept'), `${way} after a box ticked asks`).toEqual([CHANGED_QUESTION]);
            await pastCloseWindow(page);
        }
        await tab.reload();
        await expect(tab.titleCells()).toHaveText(['The Monographs']);
        await expect(tab.inactiveBox('The Monographs')).not.toBeChecked();

        // A path in use: "monographs" refused with the notice, the window
        // stays; "textbooks" saved: two rows, "Textbooks" among them (its
        // place is OMP6's), and "Order" beside "Add Series" (Fields, "Path").
        win = await tab.openAdd();
        await win.type('title[en]', 'Textbooks');
        await win.type('path', 'monographs');
        await expectNoticeTopRight(page, PATH_IN_USE, () => win.save());
        await expect(win.heading()).toHaveText('Add Series');
        await win.type('path', 'textbooks');
        await noticesGone(page);
        await expectNoticeTopRight(page, SAVED, () => win.saveAndClose());
        await expect(tab.titleCells()).toHaveCount(2);
        await expect(tab.row('Textbooks')).toHaveCount(1);
        await expect(tab.row('The Monographs')).toHaveCount(1);
        await expect(tab.headerLinks()).toHaveText(['Order', 'Add Series']);

        // "Order": the lower row dragged above the other, "Done": the two
        // rows have changed places; a reload keeps it (Rule 4a).
        const [upper, lower] = await tab.titleCells().allInnerTexts().then((t) => t.map((s) => s.trim()));
        await tab.startOrdering();
        await tab.drag(lower, upper);
        await expect(tab.titleCells()).toHaveText([lower, upper]);
        const ordered = await tab.done();
        expect(ordered.status()).toBe(200);
        await expect(tab.titleCells()).toHaveText([lower, upper]);
        await tab.reload();
        await expect(tab.titleCells()).toHaveText([lower, upper]);

        // "Cancel" on an "Inactive" question while ordering: the lower row
        // dragged above the other, the "Inactive" box of the row now the
        // lower one: "Confirm" asks; "Cancel": the rows stay as dragged and
        // the mode stays on; "Done" and a reload keep them, both boxes
        // unticked (Rules 4b, 5).
        await tab.startOrdering();
        await tab.drag(upper, lower);
        await expect(tab.titleCells()).toHaveText([upper, lower]);
        let confirm = await tab.pressInactive(lower);
        await expect(confirm.question()).toHaveText(DEACTIVATE_QUESTION);
        await confirm.answer('Cancel');
        await pastCloseWindow(page);
        await expect(tab.titleCells()).toHaveText([upper, lower]);
        await expect(tab.doneLink()).toBeVisible();
        const reordered = await tab.done();
        expect(reordered.status()).toBe(200);
        await tab.reload();
        await expect(tab.titleCells()).toHaveText([upper, lower]);
        await expect(tab.inactiveBox('The Monographs')).not.toBeChecked();
        await expect(tab.inactiveBox('Textbooks')).not.toBeChecked();

        // Every series inactive: "Confirm" asks, "OK" ticks the box
        // with the notice; "Textbooks", the last active one, too (Rules 5,
        // 6).
        confirm = await tab.pressInactive('The Monographs');
        await expect(confirm.question()).toHaveText(DEACTIVATE_QUESTION);
        await expect(confirm.button('OK')).toBeVisible();
        await expect(confirm.button('Cancel')).toBeVisible();
        await expectNoticeTopRight(page, SAVED, () => tab.confirm(confirm));
        await expect(tab.inactiveBox('The Monographs')).toBeChecked();
        confirm = await tab.pressInactive('Textbooks');
        await expect(confirm.question()).toHaveText(DEACTIVATE_QUESTION);
        await expectNoticeTopRight(page, SAVED, () => tab.confirm(confirm));
        await expect(tab.inactiveBox('Textbooks')).toBeChecked();
        await expect(tab.inactiveBox('The Monographs')).toBeChecked();

        // Control: the second box was taken with no refusal (every notice
        // it showed is the saved one) (Rule 6; OMP1).
        await expect(notices(page, LAST_ACTIVE, {fresh: true})).toHaveCount(0);
        await tab.reload();
        await expect(tab.inactiveBox('Textbooks')).toBeChecked();
        await expect(tab.inactiveBox('The Monographs')).toBeChecked();

        // Reactivate a series: the ticked box of "Textbooks" asks "…activate
        // this series?", "OK" unticks it with the notice; pressed again it
        // asks "…deactivate this series?" and "OK" ticks it again (Rule 5;
        // Side effects; OMP5 retired).
        confirm = await tab.pressInactive('Textbooks');
        await expect(confirm.question()).toHaveText(ACTIVATE_QUESTION);
        let toggled = await expectNotice(page, SAVED, () => tab.confirm(confirm));
        expect(toggled.url()).toMatch(/\/series-grid\/activate-series\b/);
        await expect(tab.inactiveBox('Textbooks')).not.toBeChecked();
        await expect(tab.inactiveBox('The Monographs')).toBeChecked();
        confirm = await tab.pressInactive('Textbooks');
        await expect(confirm.question()).toHaveText(DEACTIVATE_QUESTION);
        toggled = await expectNotice(page, SAVED, () => tab.confirm(confirm));
        expect(toggled.url()).toMatch(/\/series-grid\/deactivate-series\b/);
        await expect(tab.inactiveBox('Textbooks')).toBeChecked();

        // Every series deleted: the "Delete" window asks, "OK": the row
        // goes; "Textbooks" too: "No Items" (Rules 6, 7).
        let del = await tab.openDelete('The Monographs');
        await expect(del.question()).toHaveText(DELETE_QUESTION);
        await expect(del.button('OK')).toBeVisible();
        await expect(del.button('Cancel')).toBeVisible();
        let deleted = await tab.confirm(del);
        expect(deleted.status()).toBe(200);
        await expect(tab.titleCells()).toHaveText(['Textbooks']);
        del = await tab.openDelete('Textbooks');
        await expect(del.question()).toHaveText(DELETE_QUESTION);
        await markNotices(page);
        deleted = await tab.confirm(del);
        expect(deleted.status()).toBe(200);
        await expect(tab.rows()).toHaveCount(0);
        await expect(tab.noItems()).toBeVisible();
        await expect(tab.noItems()).toHaveText('No Items');

        // Control: the last "Delete" was taken with no refusal: no notice
        // (bounded by the delete's answer; the saved notices above, read the
        // same way, are the control), and a reload still reads "No Items"
        // (Rule 6; OMP1).
        await expect(notices(page, undefined, {fresh: true})).toHaveCount(0);
        await tab.reload();
        await expect(tab.rows()).toHaveCount(0);
        await expect(tab.noItems()).toHaveText('No Items');
    });

    test('S8: Delete a press\'s series that holds a book', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        await ompApi.createContext({
            tag,
            series: [{path: 'handbooks', title: 'Handbooks'}, {path: 'textbooks', title: 'Textbooks'}],
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(author, 'Ada', 'Author', ['author'])],
        });
        const {submissionId, publicationId} = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: 'Tidal Patterns',
            submitted: true,
            decisions: ['skipExternalReview', 'sendToProduction'],
            series: 'textbooks',
            published: true,
        });

        // Given: "Create New Version" on the published book adds the
        // unpublished "Version of Record 1.1", on screen (no key makes one).
        const page = await actorPage(asUser, manager);
        const workflow = new WorkflowPage(page, tag);
        await workflow.gotoEditorial(submissionId);
        const newPublicationId = await createNewVersion(page);
        const tab = new SectionsTab(page, tag, {tab: 'Series', addLabel: 'Add Series'});

        /**
         * "Delete" on the "Textbooks" row, then "OK": refused with the
         * notice, and both rows stay, at once and after a reload. The two
         * rows' order is OMP6's, so each is read by its title.
         */
        const deleteRefused = async () => {
            const del = await tab.openDelete('Textbooks');
            await expect(del.question()).toHaveText(DELETE_QUESTION);
            const answered = await expectNotice(page, IN_USE, () => tab.confirm(del));
            expect(answered.status()).toBe(200);
            await expect(notices(page, undefined, {fresh: true})).toHaveCount(1);
            for (const again of [false, true]) {
                if (again) await tab.reload();
                await expect(tab.rows()).toHaveCount(2);
                await expect(tab.row('Textbooks')).toHaveCount(1);
                await expect(tab.row('Handbooks')).toHaveCount(1);
            }
        };

        // A series holding a book: both versions in "Textbooks" (Rules 7, 7a).
        await tab.goto();
        await deleteRefused();

        // The newer version moved out: "Handbooks" saved on the "Catalog
        // Entry" page of "Version of Record 1.1"; the published version still
        // holds "Textbooks", so "Delete" is refused the same way (Rules 7a, 7c).
        await workflow.gotoEditorial(submissionId);
        let moved = await saveCatalogEntrySeries(page, 'Version of Record 1.1', {from: 'Textbooks', to: 'Handbooks'});
        expect(new URL(moved.url()).pathname, 'the newer version saved').toMatch(new RegExp(`/publications/${newPublicationId}$`));
        await tab.goto();
        await deleteRefused();

        // The published version moved out too, without unpublishing it: the
        // page reads "Status: Published" before and after the "Save" (Rule 7c).
        await workflow.gotoEditorial(submissionId);
        await workflow.selectVersionPage('Version of Record 1.0', 'Catalog Entry');
        await workflow.expectPublicationStatus('Published');
        moved = await saveCatalogEntrySeries(page, 'Version of Record 1.0', {from: 'Textbooks', to: 'Handbooks'});
        expect(new URL(moved.url()).pathname, 'the published version saved').toMatch(new RegExp(`/publications/${publicationId}$`));
        await workflow.expectPublicationStatus('Published');

        // No version in it: "Delete", "OK": the row goes, with no notice (the
        // two refusals' notices, read the same way, are the control) (Rules
        // 7, 7c).
        await tab.goto();
        const del = await tab.openDelete('Textbooks');
        await expect(del.question()).toHaveText(DELETE_QUESTION);
        await markNotices(page);
        const deleted = await tab.confirm(del);
        expect(deleted.status()).toBe(200);
        await expect(tab.titleCells()).toHaveText(['Handbooks']);
        await expect(notices(page, undefined, {fresh: true})).toHaveCount(0);

        // Control: a reload lists "Handbooks" and no "Textbooks" (Rules 1, 7).
        await tab.reload();
        await expect(tab.titleCells()).toHaveText(['Handbooks']);
    });
});
