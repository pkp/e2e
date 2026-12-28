// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U17-sections.spec.js
 *
 * Sections — the OMP suite of stable-3_5_0: one test for each canonical
 * scenario a press runs, S7 and S9 ({OMP}) and S8 (common), in the press's
 * own words: the Press Manager, Settings › Press › "Series", "Add Series",
 * "Series editor". S1 to S5 are {OJS OPS} and S6 {OPS}: a press has series,
 * not sections.
 * Spec: lines/stable-3_5_0/docs/specs/U17-sections.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * the spec's Coverage section is the record of everything else left out):
 * A1, A2, A3, A4, A5, A6, A7, A8, A10, A11, A12, A13, A14, A15, A16, OMP2,
 * OMP3, OMP4, OMP6, OMP8, OMP10, OMP11, OPS1, OPS2, OPS3, OPS4, OPS5, OPS7,
 * OPS8. Where S7 meets one, the test goes round it: the refused path's notice
 * is read by its first words (OMP2), the title of a space by a notice, not
 * its words (A6), and a new series by its row, never its place (OMP6).
 *
 * Seeding: scenario endpoints only, as footnote s says; every scenario runs
 * on its own scratch press with throwaway accounts, the username twice as
 * password. S7's press has no series and no category: they are made on
 * screen. S8's Flo Funding is ticked and Rita Retired's role ended on screen
 * before the scenario starts, in that order (no key does either, and a
 * "Save" after the role ended drops its tick). The signed-out visitor is a
 * second browser context with an empty storage state (patterns.md, parallel
 * lesson 8); the others get their own `asUser` contexts. Every absence is
 * read settled and paired with a positive control taken the same way (M4,
 * M6); mailbox silences are bounded by Sam Section's email. Everything runs
 * in the parallel `omp` project.
 *
 * Page objects: shared/playwright/pages/SectionsPages.js (the tab, the
 * window, the questions, the notices, About › "Submissions") and
 * ../pages/SeriesPages.js (the series window's cover, the series' page, the
 * Catalog page's "Filters").
 */
const path = require('node:path');
const {test: base, expect} = require('../support/fixtures.js');
const {
    SubmissionsPage,
    notices,
    markNotices,
    expectNotice,
    expectNoticeTopRight,
    noticesGone,
    pastCloseWindow,
} = require('../../../../shared/playwright/pages/SectionsPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {MonographLandingPage} = require('../pages/MonographLandingPages.js');
const {SeriesTab, SeriesPage, CatalogFilters} = require('../pages/SeriesPages.js');
const {UsersAccessPage, SendInvitationWizard} = require('../pages/UserInvitationPages.js');
const wizard = require('../pages/SubmissionWizardPages.js');

const PICTURE = path.join(__dirname, '..', 'fixtures', 'files', 'profile-image-400.png');
/** Any small GIF will do (footnote s): one pixel. */
const GIF = {
    name: 'cover.gif',
    mimeType: 'image/gif',
    buffer: Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'),
};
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
const LAST_ACTIVE = /At least one section must be active/;
const ASSIGNED_SUBJECT = 'You have been assigned as an editor on a submission to';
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

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles, extra = {}) {
    return {username, givenName, familyName, email: mailOf(username), roles, ...extra};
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
        const tab = new SeriesTab(page, tag);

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
        // International Centre" (Fields, "ISSN").
        const issn = win.issnPart();
        await expect(issn).toHaveCount(1);
        const issnParagraph = win.issnParagraph();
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

        // Refused ISSNs: "1234", a number without its hyphen, a wrong last
        // digit, then the same number in both boxes; the window stays each
        // time (Fields, "ISSN"). Each notice is let go before the next: a
        // stacked one stands lower.
        await win.type('path', 'monographs');
        for (const issnTyped of ['1234', '03785955', '0378-5954']) {
            await win.type('onlineIssn', issnTyped);
            await noticesGone(page);
            refused = await expectNoticeTopRight(page, BAD_ISSN, () => win.save());
            expect(refused.status()).toBe(200);
            await expect(win.heading()).toHaveText('Add Series');
        }
        await win.type('onlineIssn', '0378-5955');
        await win.type('printIssn', '0378-5955');
        await noticesGone(page);
        await expectNoticeTopRight(page, SAME_ISSN, () => win.save());
        await expect(win.heading()).toHaveText('Add Series');
        await win.type('printIssn', '');

        // Saved, closed to authors: the window closes, the notice, one row
        // "The Monographs", "None" under "Categories" and "Editors",
        // "Inactive" unticked (Fields, the "Series" tab; Rule 10).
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

        // The back arrow ("Close") after a refused "Save": one space as
        // "Title", "Save": a notice at the top right (its words are A6's, so
        // any text), the window stays; the arrow closes it with no question
        // (the window's going bounds it). After a reload "Title" reads
        // "Monographs"; there a change typed and the arrow pressed asks (the
        // control, taken the same way, answered "Cancel" so the window
        // stays), and "Cancel" closes it (Fields, the section window).
        win = await tab.openEdit('The Monographs');
        await expect(win.box('title[en]')).toHaveValue('Monographs');
        await win.type('title[en]', ' ');
        const spaceRefused = await expectNoticeTopRight(page, /\S/, () => win.save());
        expect(spaceRefused.status()).toBe(200);
        await expect(win.form()).toBeVisible();
        await expect(win.heading()).toHaveText('Edit');
        expect(await win.closeByX('accept'), 'the back arrow after the refusal by a notice asks nothing').toEqual([]);
        await tab.reload();
        win = await tab.openEdit('The Monographs');
        await expect(win.box('title[en]')).toHaveValue('Monographs');
        await win.type('title[en]', 'Monographs Two');
        expect(await win.closeByX('dismiss'), 'the back arrow after a change asks (control)').toEqual([CHANGED_QUESTION]);
        await expect(win.form()).toBeVisible();
        await win.cancel();
        await pastCloseWindow(page);
        await expect(tab.titleCells()).toHaveText(['The Monographs']);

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

        // Every series inactive: "Confirm" asks, "OK" ticks the box
        // with the notice; "Textbooks", the last active one, too (Rules 5,
        // 6).
        let confirm = await tab.pressInactive('The Monographs');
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

        // The manager's Catalog page: "Filters" lists both under "Series" in
        // the tab's order, each by its name alone, so neither marked as
        // inactive (Rule 4c).
        const catalog = new CatalogFilters(page);
        await catalog.openFromSideMenu();
        await catalog.openFilters();
        await expect(catalog.entries('Series')).toHaveText([lower, upper]);
        await tab.goto();
        await expect(tab.titleCells()).toHaveText([lower, upper]);

        // Reactivate a series: the ticked box of "Textbooks" asks "…activate
        // this series?", "OK" unticks it with the notice; pressed again it
        // asks "…deactivate this series?" and "OK" ticks it again (Rule 5;
        // Side effects).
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

    test('S8: A submission arrives in a section with editors and a word limit', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const [manager, author, sam, rita, flo] = ['mg', 'au', 'ss', 'rr', 'ff'].map((k) => `${tag}${k}`);
        await ompApi.createContext({
            tag,
            series: [{path: 'reviews', title: 'Reviews'}],
            users: [
                user(manager, 'Mona', 'Manager', ['manager']),
                user(author, 'Ada', 'Author', ['author']),
                user(sam, 'Sam', 'Section', ['sectionEditor'], {series: ['reviews']}),
                user(rita, 'Rita', 'Retired', ['sectionEditor', 'author'], {series: ['reviews']}),
                user(flo, 'Flo', 'Funding', ['funding']),
            ],
        });
        const {submissionId} = await ompApi.createSubmission({
            tag: `${tag}a1`,
            context: tag,
            submitter: author,
            title: 'Kelp Notes',
            series: 'reviews',
            submitted: false,
        });
        const SAM_BOX = 'Assign Sam Section as Series editor';
        const RITA_BOX = 'Assign Rita Retired as Series editor';
        const FLO_BOX = 'Assign Flo Funding as Funding coordinator';

        // Given: Flo Funding ticked beside the two Series Editors, then Rita
        // Retired's role ended, with no "Save" in the window after that.
        const page = await actorPage(asUser, manager);
        const tab = new SeriesTab(page, tag);
        await tab.goto();
        let win = await tab.openEdit('Reviews');
        await expect(win.checkbox(SAM_BOX)).toBeChecked();
        await expect(win.checkbox(RITA_BOX)).toBeChecked();
        await win.checkbox(FLO_BOX).check();
        await win.saveAndClose();
        for (const name of ['Sam Section', 'Rita Retired', 'Flo Funding']) {
            await expect(tab.editorsCell('Reviews')).toContainText(name);
        }
        const access = new UsersAccessPage(page, tag);
        await access.goto();
        await access.openUserEdit('Rita');
        const member = new SendInvitationWizard(page);
        await member.pressRemoveRole('Series editor');
        await member.confirmRemoveRole('Series editor');

        // Who is assigned: Sam Section, ticked in the same window as Rita
        // Retired and still holding the role (the control), and Flo Funding;
        // not Rita Retired (Rules 8, 8c; Side effects).
        const authorPage = await actorPage(asUser, author);
        await authorPage.goto(wizard.wizardUrl(tag, submissionId));
        await wizard.expectWizardOpen(authorPage);
        await wizard.completeAndSubmitDraft(authorPage, 'article.pdf');
        const participants = new ParticipantsPanel(page, tag);
        await participants.goto(submissionId);
        await expect(participants.row('Sam Section', 'Series editor')).toHaveCount(1);
        await expect(participants.row('Flo Funding', 'Funding coordinator')).toHaveCount(1);
        await expect(participants.row('Rita Retired')).toHaveCount(0);

        // Who is emailed: one email to Sam Section, none to the two others,
        // bounded by it (Rules 8a, 8c).
        const assigned = {subject: ASSIGNED_SUBJECT, contains: 'Kelp Notes'};
        await pkpMail.find({to: mailOf(sam), ...assigned});
        expect(await pkpMail.count({to: mailOf(sam), subject: ASSIGNED_SUBJECT}), 'the emails to Sam Section').toBe(1);
        for (const username of [flo, rita]) {
            await pkpMail.expectNone({
                to: mailOf(username),
                subject: ASSIGNED_SUBJECT,
                afterControl: {to: mailOf(sam), ...assigned},
            });
        }

        // The series' next "Save": the two boxes ticked, none for Rita Retired
        // as Series editor; saved unchanged, "Editors" names the two and not
        // Rita Retired, also after a reload (Rule 8c).
        await tab.goto();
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

    test('S9: A series described for its readers', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        await ompApi.createContext({
            tag,
            series: [
                {path: 'monographs', title: 'Monographs'},
                {path: 'why-read', title: 'Why Read?'},
            ],
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(author, 'Ada', 'Author', ['author'])],
        });
        const books = {};
        for (const [title, series, datePublished] of [
            ['Alpha Coast', 'monographs', '2024-03-01'],
            ['Beta Coast', 'monographs', '2024-03-02'],
            ['Gamma Coast', 'monographs', '2024-03-03'],
            ['Delta Coast', 'why-read', undefined],
        ]) {
            const {submissionId} = await ompApi.createSubmission({
                tag: `${tag}${title.split(' ')[0].toLowerCase()}`,
                context: tag,
                submitter: author,
                title,
                series,
                published: true,
                ...(datePublished ? {datePublished} : {}),
            });
            books[title] = submissionId;
        }

        // Control, before the window is filled: the page headed "Monographs",
        // the books by title, no cover, description or ISSN (Rule 10b;
        // Settings bullet 15).
        const reader = new SeriesPage(visitor, tag);
        await reader.goto('monographs');
        await expect(reader.heading()).toHaveText('Monographs');
        await expect(reader.bookTitles()).toHaveText(['Alpha Coast', 'Beta Coast', 'Gamma Coast']);
        expect(await reader.outline()).toEqual(['count', 'books']);
        await expect(reader.cover()).toHaveCount(0);
        await expect(reader.description()).toHaveText('');
        await expect(reader.onlineIssn()).toHaveCount(0);
        await expect(reader.printIssn()).toHaveCount(0);

        // The window filled (Fields, the series window; Rule 3).
        const page = await actorPage(asUser, manager);
        const tab = new SeriesTab(page, tag);
        await tab.goto();
        let win = await tab.openEdit('Monographs');
        await expect(win.cover()).toHaveCount(0);
        await win.uploadCover(PICTURE);
        await win.type('prefix[en]', 'The');
        await win.type('subtitle[en]', 'Books on the coast');
        await win.typeRichText('description[en]', 'Studies of life by the sea.');
        await win.type('onlineIssn', '0378-5955');
        await win.type('printIssn', '2049-3630');
        await win.select('sortOption').selectOption({label: 'Publication date (newest first)'});
        await expectNoticeTopRight(page, SAVED, () => win.saveAndClose());
        await expect(tab.row('The Monographs')).toHaveCount(1);
        await expect(tab.row('Monographs')).toHaveCount(0);

        // The series' page (Rules 10, 10a, 10b; Settings bullet 15).
        await reader.goto('monographs');
        await expect(reader.heading()).toHaveText('The Monographs');
        await expect(reader.lastCrumb()).toHaveText('The Monographs');
        await expect(visitor).toHaveTitle(/^The Monographs \|/);
        await expect(reader.root()).not.toContainText('Books on the coast');
        await expect(reader.count()).toHaveText('3 Titles');
        await reader.expectCoverDrawn();
        await expect(reader.description()).toHaveText('Studies of life by the sea.');
        await expect(reader.onlineIssn()).toHaveText('Online ISSN 0378-5955');
        await expect(reader.printIssn()).toHaveText('Print ISSN 2049-3630');
        expect(await reader.outline()).toEqual(['count', 'cover', 'description', 'onlineISSN', 'printISSN', 'books']);
        await expect(reader.bookTitles()).toHaveText(['Gamma Coast', 'Beta Coast', 'Alpha Coast']);

        // A book's page (Rules 10, 10a).
        const book = new MonographLandingPage(visitor, tag);
        await reader.openBook('Gamma Coast');
        await expect(book.title()).toHaveText('Gamma Coast');
        await expect(book.seriesLabel()).toHaveText('Series');
        await expect(book.seriesLink()).toHaveText('The Monographs: Books on the coast');
        await book.seriesLink().click();
        await expect(reader.heading()).toHaveText('The Monographs');
        await expect(visitor).toHaveURL(/\/catalog\/series\/monographs$/);

        // A title that ends in "?" (Rule 10).
        win = await tab.openEdit('Why Read?');
        await win.type('subtitle[en]', 'An Answer');
        await win.saveAndClose();
        await visitor.goto(book.url(books['Delta Coast']));
        await expect(book.title()).toHaveText('Delta Coast');
        await expect(book.seriesLabel()).toHaveText('Series');
        await expect(book.seriesLink()).toHaveText('Why Read? An Answer');

        // A GIF as the cover: refused in the uploader, the window's other
        // change saved, the first picture kept (Fields, "A series' cover").
        win = await tab.openEdit('The Monographs');
        await expect(win.cover()).toBeVisible();
        await expect(win.deleteCoverLink()).toBeVisible();
        const firstPicture = await win.coverBytes();
        await win.chooseCover(GIF);
        await expect(win.uploadError()).toHaveText('File extension error.');
        await win.type('subtitle[en]', 'Coastal books');
        await win.saveAndClose();
        win = await tab.openEdit('The Monographs');
        await expect(win.box('subtitle[en]')).toHaveValue('Coastal books');
        await expect(win.deleteCoverLink()).toBeVisible();
        expect(await win.coverBytes(), 'the first picture').toBe(firstPicture);

        // The cover deleted: gone at once, with "Cancel" at the window's foot
        // (Fields, "A series' cover"; Rule 10b).
        const question = await win.openDeleteCover();
        await expect(question.question()).toHaveText(DELETE_QUESTION);
        await win.confirmDeleteCover(question);
        await win.cancel();
        await reader.goto('monographs');
        await reader.reload();
        await expect(reader.description()).toHaveText('Studies of life by the sea.');
        await expect(reader.cover()).toHaveCount(0);
        expect(await reader.outline()).toEqual(['count', 'description', 'onlineISSN', 'printISSN', 'books']);
    });
});
