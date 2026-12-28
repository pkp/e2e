// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U17-sections.spec.js
 *
 * Sections — OPS suite for stable-3_5_0: one test per canonical scenario a
 * preprint server runs: S1 (create and edit a section, and the ways out of
 * its window), S2 (order the sections), S3 (deactivate and reactivate), S4
 * (delete), S5 (the "Submissions" page's section policies), S6 {OPS} (the
 * "Archives" page and a section's page) and S8 (a submission arriving in a
 * section with Moderators and a word limit). S7 and S9 are the press's. The
 * server's own words throughout: Settings › Server › "Sections", the
 * Preprint Server Manager, the Moderator (`sectionEditor`), a preprint's
 * "Preprint entry" page, "…to this server.", the section's "Section URL
 * Path. Use hyphens (-) instead of spaces." and its page
 * `preprints/section/{path}`.
 * Spec: lines/stable-3_5_0/docs/specs/U17-sections.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * the spec's Coverage section is the record of everything else left out):
 * A1, A2, A3, A5, A6, A7, A8, A12, A13, A15, A16, OPS1, OPS2, OPS3, OPS4,
 * OPS5, OPS7, OPS8; on a journal's or a press's screens only: A4, A10, A11,
 * A14.
 *
 * Seeding: scenario endpoints only, as footnote s says. Every scenario runs
 * on its own scratch preprint server (`u17s<n>opw…`) with throwaway accounts
 * (the username twice as password). Every seeded section stores an abstract
 * word limit, since a preprint's workflow opens under an "Error" window
 * without one; S1 keeps the server's own "Preprints" untouched and opens no
 * preprint. Two givens have no key and are made on screen before their
 * scenario starts: version 2 of S4's "Harbour Notes" and the end of Rita
 * Retired's role in S8. The visitor is a browser context with an empty
 * storage state (patterns.md, parallel lesson 8); every signed-in actor gets
 * their own `asUser` context. Every absence is read settled and paired with
 * a positive control taken the same way (M4, M6). Nothing waits for the
 * background jobs, so everything runs in the parallel `ops` project.
 */
const {test: base, expect} = require('../support/fixtures.js');
const {PublicationScreen, createNewVersion} = require('../pages/PublicationPages.js');
const {UsersRolesPage, SendInvitationWizard} = require('../pages/UserInvitationPages.js');
const {
    CONTROLS,
    STEPS,
    completeAndSubmitDraft,
    expectStep,
    expectWizardOpen,
    fillRichText,
    wizardField,
    wizardUrl,
} = require('../pages/SubmissionWizardPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {
    SectionsTab,
    SubmissionsPage,
    ArchivePage,
    SectionPage,
    notices,
    markNotices,
    expectNotice,
    expectNoticeTopRight,
    noticesGone,
    startFormSections,
    whole,
} = require('../../../../shared/playwright/pages/SectionsPages.js');

const T = 30_000;

/** The server's strings (OPS and lib/pkp locales). */
const TEXT = {
    saved: 'Your changes have been saved.',
    required: 'This field is required.',
    abbrevSpaces: 'An abbreviated title is required for the section (English)',
    pathSpaces: 'An URL path is required for the section',
    changedQuestion: 'The data on this form has changed. Do you wish to continue without saving?',
    deactivate: 'Are you sure you wish to deactivate this section?',
    activate: 'Are you sure you wish to activate this section?',
    deleteQuestion: 'Are you sure you want to permanently delete this section?',
    lastActive: 'At least one section must be active. Visit the workflow settings to disable all submissions to this server.',
    hasPreprints: 'Before this section can be deleted, you must move preprints posted within it into other section.',
    inactiveBox: 'Mark this section as inactive and do not allow new submissions to be made to it.',
    abstractsBox: 'Do not require abstracts',
    indexingBox: 'Will not be included in the indexing of the server',
    restrictBox: 'Items can only be submitted by Managers and Moderators.',
    assignSentence: 'Select the editorial users who should be assigned automatically to all new submissions to this section.',
    notAccepting: 'This server is not accepting submissions at this time.',
    invite: 'Make a new submission or view your pending submissions.',
    submitLine: (section) => `Make a new submission to the ${section} section.`,
    emptySection: 'Nothing has been posted in this section yet.',
};

const ENTRY_PAGE = 'Preprint entry';
/** The side-menu key of a preprint server's one stage. */
const PRODUCTION = 'workflow_5';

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
    return `u17${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6)}`;
}

/**
 * A section entry of the context scenario, its policy optional. It stores
 * the word limit 0 (none) unless told otherwise, as the window's "Save" does.
 */
function section(abbrev, title, path, policy, extra = {}) {
    return {abbrev, title, path, wordCount: 0, ...(policy ? {policy} : {}), ...extra};
}

/**
 * A scratch preprint server with a throwaway Preprint Server Manager "Mona
 * Manager" (and any further users and keys).
 */
async function seedServer(opsApi, tag, extra = {}) {
    const {users = [], ...rest} = extra;
    await opsApi.createContext({
        tag,
        context: {name: `U17 server ${tag}`},
        users: [{username: `${tag}mg`, givenName: 'Mona', familyName: 'Manager', email: `${tag}mg@mail.test`, roles: ['manager']}, ...users],
        ...rest,
    });
    return `${tag}mg`;
}

/** The throwaway Author "Ada Author". */
const author = (tag) => ({username: `${tag}au`, givenName: 'Ada', familyName: 'Author', email: `${tag}au@mail.test`, roles: ['author']});
/** The throwaway Moderator "Sam Section". */
const moderator = (tag, extra = {}) => ({username: `${tag}se`, givenName: 'Sam', familyName: 'Section', email: `${tag}se@mail.test`, roles: ['sectionEditor'], ...extra});

/** A page of an actor's own signed-in browser context. */
async function actorPage(asUser, username) {
    return (await asUser(username)).newPage();
}

/** Open "Make a Submission" by its address. */
async function openStartForm(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/submission`);
    await expect(page.getByRole('heading', {name: /Make a Submission/}).first()).toBeVisible({timeout: T});
}

/** The workflow frame of a preprint. */
function workflowOn(page, contextPath, appContext) {
    return new WorkflowPage(page, contextPath, {appContext, labels: {publicationGroup: 'Preprint'}});
}

/** The "Section" list of the open "Preprint entry" page. */
function sectionList(page) {
    return page.locator('select[name="sectionId"]');
}

/** The "Section" list's choice. */
function chosenSection(page) {
    return sectionList(page).locator('option:checked');
}

/**
 * Open a preprint's workflow on its "Preprint entry" page, on `version` when
 * given (chosen in "All Versions"), once its "Section" list is drawn.
 */
async function openEntry(workflow, submissionId, {version = null} = {}) {
    await workflow.gotoEditorial(submissionId);
    await chooseEntry(workflow, version);
}

/** From an open workflow: the version, then its "Preprint entry" page. */
async function chooseEntry(workflow, version = null) {
    if (version) {
        await workflow.chooseVersion(version);
    }
    await workflow.selectPage(ENTRY_PAGE);
    if (version) {
        await workflow.expectVersion(version);
    }
    await expect(sectionList(workflow.page)).toBeVisible({timeout: T});
}

test.describe('sections', () => {
    test('S1: create and edit a section', async ({asUser, opsApi, visitor}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s1', testInfo);
        const manager = await seedServer(opsApi, tag, {users: [moderator(tag)]});
        const page = await actorPage(asUser, manager);
        const tab = new SectionsTab(page, tag);
        const reader = new SubmissionsPage(visitor, tag);

        // The tab with one section (Fields, the "Sections" tab; Rule 1).
        await tab.goto();
        await expect(tab.heading()).toBeVisible();
        await expect(tab.columnHeaders()).toHaveText([whole('Title'), whole('Editors'), whole('Inactive')]);
        await expect(tab.addLink()).toBeVisible();
        const gridBox = await tab.grid().boundingBox();
        const addBox = await tab.addLink().boundingBox();
        expect(gridBox && addBox && addBox.x > gridBox.x + gridBox.width / 2 && addBox.y < gridBox.y + 60, '"Create Section" at the top right').toBe(true);
        await expect(tab.orderLink()).toBeHidden();
        await expect(tab.titleCells()).toHaveText([whole('Preprints')]);
        await expect(tab.editorsCell('Preprints')).toHaveText(whole('None'));
        await expect(tab.inactiveBox('Preprints')).not.toBeChecked();

        // A save with nothing typed: refused under the boxes, nothing sent
        // (Fields, the section window).
        let win = await tab.openAdd();
        await expect(win.heading()).toHaveText(whole('Create Section'));
        await expect(win.saveButton()).toBeVisible();
        await expect(win.cancelLink()).toBeVisible();
        await expect(win.box('wordCount')).toHaveValue('');
        await expect(win.optionBoxes()).toHaveCount(4);
        for (const label of [TEXT.inactiveBox, TEXT.abstractsBox, TEXT.indexingBox, TEXT.restrictBox]) {
            await expect(win.checkbox(label)).not.toBeChecked();
        }
        expect(await win.saveRefusedInPlace(win.fieldError('path')), 'the refused save sends nothing').toBe(0);
        await expect(win.fieldError('title[en]')).toHaveText(TEXT.required);
        await expect(win.fieldError('abbrev[en]')).toHaveText(TEXT.required);
        await expect(win.fieldError('path')).toHaveText(TEXT.required);
        await expect(win.root()).toBeVisible();

        // An abbreviation of spaces: a notice at the top right, nothing
        // marked under the box, the window open (Fields, "Abbreviation").
        await win.type('title[en]', 'Reviews');
        await win.type('abbrev[en]', ' ');
        await win.type('path', 'reviews');
        const refused = await expectNoticeTopRight(page, TEXT.abbrevSpaces, () => win.save());
        expect(refused.status()).toBe(200);
        await expect(win.visibleErrors()).toHaveCount(0);
        await expect(win.root()).toBeVisible();

        // The "Editorial Assignments" boxes: the Moderator and one box per
        // Preprint Server Manager (Mona Manager, and `admin`, whom every
        // scratch server enrols as manager, parallel lesson 12; its display
        // name is the install's, seed-facts "admin admin").
        await expect(win.form()).toContainText('Editorial Assignments');
        await expect(win.form()).toContainText(TEXT.assignSentence);
        await expect(win.checkbox('Assign Sam Section as Moderator')).toBeVisible();
        await expect(win.checkbox('Assign Mona Manager as Preprint Server manager')).toBeVisible();
        await expect(win.form().getByRole('checkbox', {name: /^Assign .+ as Preprint Server manager$/})).toHaveCount(2);
        await expect(win.assignmentBoxes()).toHaveCount(3);

        // The new section, last and with no editor (Rule 2; Side effects).
        await win.type('abbrev[en]', 'REV');
        await win.typeRichText('policy[en]', 'Reviews of recent books.');
        await expectNoticeTopRight(page, TEXT.saved, () => win.saveAndClose());
        await expect(tab.titleCells()).toHaveText([whole('Preprints'), whole('Reviews')], {timeout: T});
        await expect(tab.editorsCell('Reviews')).toHaveText(whole('None'));
        await expect(tab.inactiveBox('Reviews')).not.toBeChecked();
        await expect(tab.orderLink()).toBeVisible();

        // The visitor's "Submissions" page (Rules 1, 12; Settings bullet 3).
        await reader.goto();
        await expect(reader.blockHeadings().last()).toHaveText(whole('Reviews'));
        await expect(reader.blocks().last()).toContainText('Reviews of recent books.');

        // Edit: the saved values, a new title and the Moderator ticked
        // (Rules 3, 8).
        win = await tab.openEdit('Reviews');
        await expect(win.heading()).toHaveText(whole('Edit'));
        await expect(win.box('title[en]')).toHaveValue('Reviews');
        await expect(win.box('abbrev[en]')).toHaveValue('REV');
        await expect(await win.richTextBody('policy[en]')).toHaveText(whole('Reviews of recent books.'));
        await win.type('title[en]', 'Book Reviews');
        await win.checkbox('Assign Sam Section as Moderator').check();
        await win.saveAndClose();
        await expect(tab.row('Book Reviews')).toBeVisible({timeout: T});
        await expect(tab.editorsCell('Book Reviews')).toHaveText(whole('Sam Section'));

        // The new name on the reader's page (Rule 3).
        await reader.goto();
        await expect(reader.block('Book Reviews')).toBeVisible();
        await expect(reader.block('Reviews')).toHaveCount(0);

        // The back arrow after a refused "Save": refused under the box, it
        // asks and "OK" drops the change; refused by a notice, it closes
        // with no question (the first question is its control, the window's
        // going the bound); the reload keeps "REV" (Fields, the section
        // window; Rule 3).
        win = await tab.openEdit('Book Reviews');
        await win.type('abbrev[en]', '');
        expect(await win.saveRefusedInPlace(win.fieldError('abbrev[en]')), 'the refused save sends nothing').toBe(0);
        await expect(win.fieldError('abbrev[en]')).toHaveText(TEXT.required);
        expect(await win.closeByX('accept'), 'the back arrow after the refusal under the box asks').toEqual([TEXT.changedQuestion]);
        win = await tab.openEdit('Book Reviews');
        await expect(win.box('abbrev[en]')).toHaveValue('REV');
        await noticesGone(page);
        await win.type('abbrev[en]', ' ');
        const spaceRefused = await expectNoticeTopRight(page, TEXT.abbrevSpaces, () => win.save());
        expect(spaceRefused.status()).toBe(200);
        await expect(win.root()).toBeVisible();
        expect(await win.closeByX('accept'), 'the back arrow after the refusal by a notice asks nothing').toEqual([]);
        await tab.reload();
        win = await tab.openEdit('Book Reviews');
        await expect(win.box('abbrev[en]')).toHaveValue('REV');
        await win.cancel();

        // Typing after that refusal: the back arrow asks again, and "OK"
        // drops what was typed (Fields, the section window).
        win = await tab.openEdit('Book Reviews');
        await win.type('abbrev[en]', ' ');
        await expectNotice(page, TEXT.abbrevSpaces, () => win.save());
        await win.type('title[en]', 'Draft Reviews');
        await win.box('abbrev[en]').click();
        expect(await win.closeByX('accept'), 'the back arrow after typing on asks').toEqual([TEXT.changedQuestion]);
        await expect(tab.titleCells()).toHaveText([whole('Preprints'), whole('Book Reviews')]);

        // Escape and the shaded page ask too: "Cancel" keeps the window and
        // the change, "OK" drops both (Fields, the section window).
        win = await tab.openEdit('Book Reviews');
        await win.type('title[en]', 'Draft Reviews');
        await win.box('abbrev[en]').click();
        expect(await win.closeByEscape('dismiss'), 'Escape asks').toEqual([TEXT.changedQuestion]);
        await expect(win.root()).toBeVisible();
        await expect(win.box('title[en]')).toHaveValue('Draft Reviews');
        expect(await win.closeByShade('accept'), 'the shaded page asks').toEqual([TEXT.changedQuestion]);
        await expect(tab.titleCells()).toHaveText([whole('Preprints'), whole('Book Reviews')]);
        await tab.reload();
        await expect(tab.titleCells()).toHaveText([whole('Preprints'), whole('Book Reviews')]);

        // Control: "Preprints", whose boxes were never ticked, still reads
        // "None" (Rule 8).
        await expect(tab.editorsCell('Preprints')).toHaveText(whole('None'));
    });

    test('S2: order the sections', async ({asUser, opsApi, visitor}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const manager = await seedServer(opsApi, tag, {
            sections: [
                section('ART', 'Articles', 'articles', 'Policy for articles.'),
                section('REV', 'Reviews', 'reviews', 'Policy for reviews.'),
                section('ESS', 'Essays', 'essays', 'Policy for essays.'),
            ],
            users: [author(tag)],
        });
        const page = await actorPage(asUser, manager);
        const authorPage = await actorPage(asUser, `${tag}au`);
        const tab = new SectionsTab(page, tag);
        const seeded = [whole('Articles'), whole('Reviews'), whole('Essays')];
        const ordered = [whole('Essays'), whole('Articles'), whole('Reviews')];

        // "Order": drag handles, "Done" and "Cancel ordering", and the rows'
        // arrows gone with their "Edit" and "Delete" (Rules 4a, 4b).
        await tab.goto();
        await expect(tab.titleCells()).toHaveText(seeded);
        await expect(tab.row('Articles')).not.toHaveClass(/\bordering\b/);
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
        await expect(tab.dragHandles()).toHaveCount(3);
        await expect(tab.shownRowLinks()).toHaveCount(0);
        await expect(tab.cancelOrderingLink()).toBeVisible();

        // "Cancel ordering" puts the rows back (Rule 4a).
        await tab.drag('Essays', 'Articles');
        await expect(tab.titleCells()).toHaveText(ordered);
        await tab.cancelOrdering();
        await expect(tab.titleCells()).toHaveText(seeded);
        await expect(tab.arrow('Essays')).toBeVisible();

        // Control: right after "Cancel ordering", the Author's "Section"
        // choice keeps the seeded order (Rules 4a, 4c).
        await openStartForm(authorPage, tag);
        await expect(startFormSections(authorPage)).toHaveText(seeded, {timeout: T});

        // "Done" keeps the order, with no notice; a reload keeps it too
        // (Rule 4a; Side effects).
        await markNotices(page);
        await tab.startOrdering();
        await tab.drag('Essays', 'Articles');
        await expect(tab.titleCells()).toHaveText(ordered);
        expect((await tab.done()).status()).toBe(200);
        await expect(tab.titleCells()).toHaveText(ordered);
        await expect(notices(page, undefined, {fresh: true})).toHaveCount(0);
        await tab.reload();
        await expect(tab.titleCells()).toHaveText(ordered);
        await expect(notices(page)).toHaveCount(0);

        // The control for the links missing while ordering: a row's arrow
        // opens "Edit" and "Delete" again (Rule 4b).
        await tab.rowControls('Essays');
        await expect(tab.shownRowLinks()).toHaveText([whole('Edit'), whole('Delete')]);

        // The start form follows the order (Rule 4c).
        await openStartForm(authorPage, tag);
        await expect(startFormSections(authorPage)).toHaveText(ordered, {timeout: T});

        // The "Submissions" page follows it (Rules 4c, 12).
        const reader = new SubmissionsPage(visitor, tag);
        await reader.goto();
        await expect(reader.blockHeadings()).toHaveText(ordered);

        // A new section after an order goes last (Rule 2); its save's notice,
        // read the same way, is the positive control for "Done"'s none.
        const win = await tab.openAdd();
        await win.type('title[en]', 'Letters');
        await win.type('abbrev[en]', 'LET');
        await win.type('path', 'letters');
        await expectNotice(page, TEXT.saved, () => win.saveAndClose());
        await expect(notices(page, undefined, {fresh: true})).toHaveCount(1);
        await expect(tab.titleCells()).toHaveText([...ordered, whole('Letters')], {timeout: T});
    });

    test('S3: deactivate and reactivate a section', async ({asUser, opsApi, visitor, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const manager = await seedServer(opsApi, tag, {
            sections: [section('ART', 'Articles', 'articles', 'Policy for articles.'), section('REV', 'Reviews', 'reviews', 'Policy for reviews.')],
            users: [author(tag)],
        });
        const item = await opsApi.createSubmission({tag, context: tag, submitter: `${tag}au`, title: 'Tidal Patterns', section: 'REV', submitted: true});
        const page = await actorPage(asUser, manager);
        const tab = new SectionsTab(page, tag);
        const reader = new SubmissionsPage(visitor, tag);

        // Before: both blocks on the visitor's page (the positive control
        // for the absence below).
        await reader.goto();
        await expect(reader.blockHeadings()).toHaveText([whole('Articles'), whole('Reviews')]);

        // Deactivate from the table (Rule 5; Side effects).
        await tab.goto();
        let confirm = await tab.pressInactive('Reviews');
        await expect(confirm.root().getByRole('heading', {name: 'Confirm'})).toBeVisible();
        await expect(confirm.question()).toHaveText(whole(TEXT.deactivate));
        await expect(confirm.button('OK')).toBeVisible();
        await expect(confirm.button('Cancel')).toBeVisible();
        await expectNoticeTopRight(page, TEXT.saved, () => tab.confirm(confirm));
        await expect(tab.inactiveBox('Reviews')).toBeChecked({timeout: T});

        // The visitor's page: "Articles", no "Reviews" (Rules 5d, 12a).
        await reader.goto();
        await expect(reader.block('Articles')).toBeVisible();
        await expect(reader.block('Reviews')).toHaveCount(0);
        await expect(reader.blockHeadings()).toHaveText([whole('Articles')]);

        // "Preprint entry": "Reviews (Inactive)" (Rule 5b).
        await openEntry(workflowOn(page, tag, appContext), item.submissionId);
        await expect(sectionList(page).locator('option')).toHaveText([whole('Articles'), whole('Reviews (Inactive)')]);

        // The last active section, from the table (Rule 6a).
        await tab.goto();
        confirm = await tab.pressInactive('Articles');
        await expect(confirm.question()).toHaveText(whole(TEXT.deactivate));
        await expectNoticeTopRight(page, TEXT.lastActive, () => tab.confirm(confirm));
        await expect(tab.inactiveBox('Articles')).not.toBeChecked();

        // The last active section, from its window (Rule 6b; Fields, the
        // section window).
        await tab.goto();
        let win = await tab.openEdit('Articles');
        await win.checkbox(TEXT.inactiveBox).check();
        await expectNoticeTopRight(page, TEXT.lastActive, () => win.save());
        await expect(win.root()).toBeVisible();
        await expect(win.checkbox(TEXT.inactiveBox)).toBeChecked();
        await win.cancel();
        await expect(tab.inactiveBox('Articles')).not.toBeChecked();
        await tab.reload();
        await expect(tab.inactiveBox('Articles')).not.toBeChecked();

        // Reactivate (Rules 5, 12a; Side effects).
        confirm = await tab.pressInactive('Reviews');
        await expect(confirm.question()).toHaveText(whole(TEXT.activate));
        await expectNoticeTopRight(page, TEXT.saved, () => tab.confirm(confirm));
        await expect(tab.inactiveBox('Reviews')).not.toBeChecked({timeout: T});
        await reader.goto();
        await expect(reader.blockHeadings()).toHaveText([whole('Articles'), whole('Reviews')]);

        // Deactivate from the window (Rule 5; Settings bullet 1).
        win = await tab.openEdit('Reviews');
        await win.checkbox(TEXT.inactiveBox).check();
        await expectNoticeTopRight(page, TEXT.saved, () => win.saveAndClose());
        await expect(tab.inactiveBox('Reviews')).toBeChecked({timeout: T});

        // Control: "Articles" stayed active throughout, and its block never
        // left the visitor's page (Rule 6).
        await expect(tab.inactiveBox('Articles')).not.toBeChecked();
        await reader.goto();
        await expect(reader.blockHeadings()).toHaveText([whole('Articles')]);
    });

    test('S4: delete a section', async ({asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const manager = await seedServer(opsApi, tag, {
            sections: [section('ART', 'Articles', 'articles'), section('REV', 'Reviews', 'reviews'), section('ESS', 'Essays', 'essays')],
            users: [author(tag), moderator(tag, {sections: ['ESS']})],
        });
        const inReviews = {context: tag, submitter: `${tag}au`, section: 'REV', submitted: true};
        const tidal = await opsApi.createSubmission({tag: `${tag}t`, title: 'Tidal Patterns', ...inReviews});
        const harbour = await opsApi.createSubmission({tag: `${tag}h`, title: 'Harbour Notes', published: true, ...inReviews});
        const page = await actorPage(asUser, manager);
        const tab = new SectionsTab(page, tag);
        const workflow = workflowOn(page, tag, appContext);
        const screen = new PublicationScreen(page);

        // The given: version 2 of "Harbour Notes", made on screen (footnote
        // s: no key makes one) and left unposted.
        await workflow.gotoEditorial(harbour.submissionId);
        await workflow.selectPage('Title & Abstract');
        await createNewVersion(page);
        await workflow.expectVersion(2);

        /** Move the open "Preprint entry" page's preprint from "Reviews" to "Articles". */
        const moveToArticles = async () => {
            await expect(chosenSection(page)).toHaveText(whole('Reviews'));
            await sectionList(page).selectOption({label: 'Articles'});
            await screen.save();
        };

        // The delete window (Rule 7).
        await tab.goto();
        let confirm = await tab.openDelete('Reviews');
        await expect(confirm.root().getByRole('heading', {name: 'Delete'})).toBeVisible();
        await expect(confirm.question()).toHaveText(whole(TEXT.deleteQuestion));
        await expect(confirm.button('OK')).toBeVisible();
        await expect(confirm.button('Cancel')).toBeVisible();

        // A section holding a preprint: the row stays (Rule 7a).
        await expectNoticeTopRight(page, TEXT.hasPreprints, () => tab.confirm(confirm));
        await expect(tab.row('Reviews')).toBeVisible();

        // Moving the preprint out (Rule 7c).
        await openEntry(workflow, tidal.submissionId);
        await moveToArticles();
        await page.reload();
        await chooseEntry(workflow);
        await expect(chosenSection(page)).toHaveText(whole('Articles'));

        // An older version still in the section: version 2 moved, version 1
        // left behind, and the row stays (Rules 7a, 7c).
        await openEntry(workflow, harbour.submissionId, {version: 2});
        await moveToArticles();
        await tab.goto();
        confirm = await tab.openDelete('Reviews');
        await expectNoticeTopRight(page, TEXT.hasPreprints, () => tab.confirm(confirm));
        await expect(tab.row('Reviews')).toBeVisible();

        // The published version moved, still posted (Rule 7c).
        await openEntry(workflow, harbour.submissionId, {version: 1});
        await expect(workflow.publishingControl('Unpost')).toBeVisible({timeout: T});
        await moveToArticles();
        await page.reload();
        await workflow.expectOpen();
        await chooseEntry(workflow, 1);
        await expect(chosenSection(page)).toHaveText(whole('Articles'));
        await expect(workflow.publishingControl('Unpost')).toBeVisible({timeout: T});

        // The emptied section goes, with no notice (Rule 7; Side effects);
        // the refusal's notice above, read the same way, is the control.
        await tab.goto();
        await markNotices(page);
        confirm = await tab.openDelete('Reviews');
        await tab.confirm(confirm);
        await expect(tab.row('Reviews')).toHaveCount(0, {timeout: T});
        await expect(tab.titleCells()).toHaveText([whole('Articles'), whole('Essays')]);
        await expect(notices(page, undefined, {fresh: true})).toHaveCount(0);
        await tab.reload();
        await expect(tab.titleCells()).toHaveText([whole('Articles'), whole('Essays')]);
        await expect(notices(page)).toHaveCount(0);

        // Its editors go with it (Rule 2; Side effects).
        await expect(tab.editorsCell('Essays')).toHaveText(whole('Sam Section'));
        confirm = await tab.openDelete('Essays');
        await tab.confirm(confirm);
        await expect(tab.row('Essays')).toHaveCount(0, {timeout: T});
        await expect(tab.titleCells()).toHaveText([whole('Articles')]);
        const win = await tab.openAdd();
        await win.type('title[en]', 'Essays');
        await win.type('abbrev[en]', 'ESS');
        await win.type('path', 'essays');
        await win.saveAndClose();
        await expect(tab.titleCells()).toHaveText([whole('Articles'), whole('Essays')], {timeout: T});
        await expect(tab.editorsCell('Essays')).toHaveText(whole('None'));

        // The last active section cannot be deleted (Rules 6c, 7b).
        confirm = await tab.pressInactive('Articles');
        await tab.confirm(confirm);
        await expect(tab.inactiveBox('Articles')).toBeChecked({timeout: T});
        confirm = await tab.openDelete('Essays');
        await expectNoticeTopRight(page, TEXT.lastActive, () => tab.confirm(confirm));
        await expect(tab.row('Essays')).toBeVisible();

        // Control: after a reload, "Articles" (ticked) and "Essays", and no
        // "Reviews" (Rules 1, 7).
        await tab.reload();
        await expect(tab.titleCells()).toHaveText([whole('Articles'), whole('Essays')]);
        await expect(tab.inactiveBox('Articles')).toBeChecked();
        await expect(tab.inactiveBox('Essays')).not.toBeChecked();
        await expect(tab.row('Reviews')).toHaveCount(0);
    });

    test('S5: the "Submissions" page\'s section policies', async ({asUser, opsApi, visitor}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const manager = await seedServer(opsApi, tag, {
            context: {
                name: `U17 server ${tag}`,
                supportedLocales: ['en', 'fr_CA'],
                supportedFormLocales: ['en', 'fr_CA'],
            },
            sections: [
                section('ART', {en: 'Articles', fr_CA: 'Textes'}, 'articles', {
                    en: 'Policy for articles.',
                    fr_CA: 'Politique pour les textes.',
                }),
                section('REV', 'Reviews', 'reviews', 'Policy for reviews.'),
                section('NOTE', 'Notes', 'notes'),
            ],
            users: [author(tag)],
        });
        // The server has two languages, so its addresses name one.
        const english = {locale: 'en'};
        const page = await actorPage(asUser, manager);
        const tab = new SectionsTab(page, tag, english);
        const visitorPage = new SubmissionsPage(visitor, tag, english);
        const visitorFrench = new SubmissionsPage(visitor, tag, {locale: 'fr_CA', heading: 'Soumissions'});
        const authorPage = new SubmissionsPage(await actorPage(asUser, `${tag}au`), tag, english);
        const managerPage = new SubmissionsPage(page, tag, english);
        const both = [whole('Articles'), whole('Reviews')];

        // The visitor: two blocks after the checklist, none for "Notes", no
        // submission line (Rules 12, 12b; Settings bullet 3).
        await visitorPage.goto();
        await expect(visitorPage.blockHeadings()).toHaveText(both);
        await expect(visitorPage.checklist()).toBeVisible();
        await expect(visitorPage.blocksAfterChecklist()).toHaveCount(2);
        expect(await visitorPage.policyText('Articles')).toBe('Policy for articles.');
        expect(await visitorPage.policyText('Reviews')).toBe('Policy for reviews.');
        await expect(visitorPage.block('Notes')).toHaveCount(0);
        await expect(visitorPage.submitLines()).toHaveCount(0);
        // Control (Rule 13): before "Notes" is restricted, no notice that
        // nothing is accepted; the visitor is invited to sign in.
        await expect(visitorPage.notice()).not.toContainText(TEXT.notAccepting);
        await expect(visitorPage.notice()).toContainText('to make a submission');

        // The page in French: the French title and policy, and the English
        // ones where the section has nothing in French (Rule 12).
        await visitorFrench.goto();
        await expect(visitorFrench.blockHeadings()).toHaveText([whole('Textes'), whole('Reviews')]);
        expect(await visitorFrench.policyText('Textes')).toBe('Politique pour les textes.');
        expect(await visitorFrench.policyText('Reviews')).toBe('Policy for reviews.');

        // The signed-in Author: the same blocks, each with its line and link
        // (Rule 12b); the positive control for the visitor's no line.
        await authorPage.goto();
        await expect(authorPage.blockHeadings()).toHaveText(both);
        await expect(authorPage.submitLine('Articles')).toHaveText(whole(TEXT.submitLine('Articles')));
        await expect(authorPage.submitLine('Reviews')).toHaveText(whole(TEXT.submitLine('Reviews')));
        await expect(authorPage.submitLink('Articles')).toBeVisible();
        await expect(authorPage.submitLink('Reviews')).toBeVisible();
        await expect(authorPage.notice()).not.toContainText(TEXT.notAccepting);
        await expect(authorPage.notice()).toContainText(TEXT.invite);

        // Restricted and inactive (Rule 5; Settings bullets 1, 2).
        await tab.goto();
        let win = await tab.openEdit('Reviews');
        await win.checkbox(TEXT.restrictBox).check();
        await expectNotice(page, TEXT.saved, () => win.saveAndClose());
        const confirm = await tab.pressInactive('Articles');
        await tab.confirm(confirm);
        await expect(tab.inactiveBox('Articles')).toBeChecked({timeout: T});

        // The Author's and the visitor's page: no block (Rules 5d, 12a;
        // Settings bullet 2).
        await authorPage.goto();
        await expect(authorPage.blocks()).toHaveCount(0);
        await expect(authorPage.notice()).toContainText(TEXT.invite);
        await visitorPage.goto();
        await expect(visitorPage.blocks()).toHaveCount(0);

        // The manager's page: both blocks (Rule 12a), the positive control
        // for the two empty reads above.
        await managerPage.goto();
        await expect(managerPage.blockHeadings()).toHaveText(both);

        // No section open (Rules 13, 13a).
        await tab.goto();
        win = await tab.openEdit('Notes');
        await win.checkbox(TEXT.restrictBox).check();
        await expectNotice(page, TEXT.saved, () => win.saveAndClose());
        await authorPage.goto();
        await expect(authorPage.notice()).toHaveText(whole(TEXT.notAccepting));
        await visitorPage.goto();
        await expect(visitorPage.notice()).toHaveText(whole(TEXT.notAccepting));
        await managerPage.goto();
        await expect(managerPage.notice()).toHaveText(whole(TEXT.invite));
        await expect(managerPage.blockHeadings()).toHaveText(both);
    });

    test('S6: a preprint server\'s "Archives" and section pages', async ({asUser, opsApi, visitor}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const manager = await seedServer(opsApi, tag, {
            sections: [section('PRE', 'Preprints', 'preprints'), section('REV', 'Reviews', 'reviews')],
            categories: [
                {path: 'social-sciences', title: 'Social Sciences'},
                {path: 'applied-science', title: 'Applied Science', children: [{path: 'computer-science', title: 'Computer Science'}]},
            ],
            users: [author(tag)],
        });
        for (const [title, day] of [['Alpha Study', '2024-03-01'], ['Beta Study', '2024-03-02'], ['Gamma Study', '2024-03-03']]) {
            await opsApi.createSubmission({
                tag: `${tag}${title[0].toLowerCase()}`,
                context: tag,
                submitter: `${tag}au`,
                title,
                section: 'PRE',
                submitted: true,
                published: true,
                datePublished: day,
            });
        }
        const page = await actorPage(asUser, manager);
        const tab = new SectionsTab(page, tag);
        const archive = new ArchivePage(visitor, tag);
        const sectionPage = new SectionPage(visitor, tag);
        const newestFirst = [/Gamma Study/, /Beta Study/, /Alpha Study/];

        /** The archive header's search box and its links: the two top-level categories in the tab's order, no sub-category. */
        const expectArchiveHeader = async () => {
            await expect(archive.searchBox()).toBeVisible({timeout: T});
            await expect(archive.categoryLinks()).toHaveText([whole('Social Sciences'), whole('Applied Science')]);
        };

        // Control first: before the path changes, "critiques" is no
        // section's page (Rule 16c).
        await sectionPage.expect404('critiques');

        // "Archives" from the main menu, with its trail (Rules 14, 14a, 14b).
        await archive.gotoHome();
        await archive.menuLink().click();
        await expect(archive.heading()).toHaveText(whole('Archives'), {timeout: T});
        await expect(archive.trail()).toHaveText(/^\s*Home\s*\/\s*Archives\s*$/);
        await expectArchiveHeader();
        await expect(archive.itemTitles()).toHaveText(newestFirst);

        // The home page: the same header above "Latest preprints" (Rules
        // 14a, 15).
        await archive.gotoHome();
        await expectArchiveHeader();
        await expect(archive.latestHeading()).toBeVisible();
        const headerBox = await archive.archiveHeader().boundingBox();
        const latestBox = await archive.latestHeading().boundingBox();
        expect(headerBox && latestBox && headerBox.y + headerBox.height <= latestBox.y + 1, 'the archive header stands above "Latest preprints"').toBe(true);

        // A section's page (Rules 16, 16a).
        let response = await sectionPage.goto('preprints');
        expect(response?.status()).toBe(200);
        await expect(sectionPage.heading()).toHaveText(whole('Preprints'));
        await expect(sectionPage.itemTitles()).toHaveText(newestFirst);

        // An empty section's page, with its description (Rule 16a; Settings
        // bullet 14).
        await tab.goto();
        let win = await tab.openEdit('Reviews');
        await win.typeRichText('description[en]', 'Reviews of recent preprints.');
        await win.saveAndClose();
        response = await sectionPage.goto('reviews');
        expect(response?.status()).toBe(200);
        await expect(sectionPage.heading()).toHaveText(whole('Reviews'));
        await expect(sectionPage.description()).toHaveText(whole('Reviews of recent preprints.'));
        await expect(sectionPage.emptyLine()).toHaveText(whole(TEXT.emptySection));
        await expect(sectionPage.items()).toHaveCount(0);

        // An inactive section's page still opens (Rules 5b, 16).
        const confirm = await tab.pressInactive('Reviews');
        await tab.confirm(confirm);
        await expect(tab.inactiveBox('Reviews')).toBeChecked({timeout: T});
        response = await visitor.reload();
        expect(response?.status()).toBe(200);
        await expect(sectionPage.heading()).toHaveText(whole('Reviews'));

        // A path of spaces: refused by a notice, the window open (Fields,
        // "Section URL Path").
        win = await tab.openEdit('Reviews');
        await expect(win.box('path')).toHaveValue('reviews');
        await win.type('path', ' ');
        await expectNoticeTopRight(page, TEXT.pathSpaces, () => win.save());
        await expect(win.root()).toBeVisible();

        // A changed path, saved without the spaces around it (Fields,
        // "Section URL Path"; Rules 3, 16c; Settings bullet 14).
        await win.type('path', ' critiques ');
        await win.saveAndClose();
        win = await tab.openEdit('Reviews');
        await expect(win.box('path')).toHaveValue('critiques');
        await win.cancel();
        response = await sectionPage.goto('critiques');
        expect(response?.status()).toBe(200);
        await expect(sectionPage.heading()).toHaveText(whole('Reviews'));
        await sectionPage.expect404('reviews');

        // A section's page over two pages, "Items per page" 2 (Rule 16a;
        // Settings bullet 17).
        const second = `${tag}x`;
        await seedServer(opsApi, second, {
            sections: [section('PRE', 'Preprints', 'preprints')],
            itemsPerPage: 2,
            users: [author(second)],
        });
        for (const [title, day] of [['Delta Study', '2024-03-01'], ['Epsilon Study', '2024-03-02'], ['Zeta Study', '2024-03-03']]) {
            await opsApi.createSubmission({
                tag: `${second}${title[0].toLowerCase()}`,
                context: second,
                submitter: `${second}au`,
                title,
                section: 'PRE',
                submitted: true,
                published: true,
                datePublished: day,
            });
        }
        const paged = new SectionPage(visitor, second);
        response = await paged.goto('preprints');
        expect(response?.status()).toBe(200);
        await expect(paged.heading()).toHaveText(whole('Preprints'));
        await expect(paged.itemTitles()).toHaveText([/Zeta Study/, /Epsilon Study/]);
        await expect(paged.pagination()).toHaveText(/^\s*1-2 of 3\s+Next\s*$/);
        await paged.pageLink('Next').click();
        await expect(visitor).toHaveURL(/\/preprints\/section\/preprints\/2$/);
        await expect(paged.heading()).toHaveText(whole('Preprints'));
        await expect(paged.itemTitles()).toHaveText([/Delta Study/]);
        await expect(paged.pagination()).toHaveText(/^\s*Previous\s+3-3 of 3\s*$/);

        // A page past the last one (Rule 16a).
        await paged.expect404('preprints/3');
    });

    test('S8: a submission arrives in a section with editors and a word limit', async ({asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s8', testInfo);
        const inReviews = {sections: ['REV']};
        const manager = await seedServer(opsApi, tag, {
            sections: [section('ART', 'Articles', 'articles'), section('REV', 'Reviews', 'reviews', undefined, {wordCount: 10})],
            users: [
                author(tag),
                moderator(tag, inReviews),
                // Also an Author, so that the Moderator role can be ended.
                {
                    username: `${tag}rr`,
                    givenName: 'Rita',
                    familyName: 'Retired',
                    email: `${tag}rr@mail.test`,
                    roles: ['sectionEditor', 'author'],
                    ...inReviews,
                },
            ],
        });
        const kelp = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: `${tag}au`,
            title: 'Kelp Notes',
            section: 'REV',
            submitted: false,
        });
        const page = await actorPage(asUser, manager);
        const tab = new SectionsTab(page, tag);

        // The given: both ticked, then Rita Retired's Moderator role ended on
        // screen (footnote s: no key ends one) with the section's window left
        // unsaved. The table still names both, the control for the name gone
        // at the end.
        const usersRoles = new UsersRolesPage(page, tag);
        const member = new SendInvitationWizard(page);
        await usersRoles.goto();
        await usersRoles.openUserEdit(`${tag}rr@mail.test`);
        await member.pressRemoveRole(member.activeRow('Moderator'));
        await member.confirmRemoveRole('Moderator');
        await tab.goto();
        await expect(tab.editorsCell('Reviews')).toContainText('Sam Section');
        await expect(tab.editorsCell('Reviews')).toContainText('Rita Retired');

        // The word limit in the wizard (Settings bullet 4).
        const authorPage = await actorPage(asUser, `${tag}au`);
        await authorPage.goto(wizardUrl(tag, kelp.submissionId));
        await expectWizardOpen(authorPage);
        await expectStep(authorPage, STEPS.details);
        await fillRichText(authorPage, CONTROLS.abstract, 'Kelp grows fast in cold water.');
        await expect(wizardField(authorPage, /^\s*Abstract/).locator('.pkpFormField--richTextarea__wordLimit')).toHaveText(
            /^\s*Word Count: 6\/10\s*$/
        );

        // Who is assigned: Sam Section, and not Rita Retired; the Author's
        // own row shows that the list is drawn (Rules 8, 8c; Side effects).
        await completeAndSubmitDraft(authorPage, {galley: true});
        const participants = new ParticipantsPanel(page, tag, {appContext});
        await participants.goto(kelp.submissionId, {menuKey: PRODUCTION});
        await expect(participants.row('Ada Author', 'Author')).toHaveCount(1, {timeout: T});
        await expect(participants.row('Sam Section', 'Moderator')).toHaveCount(1);
        await expect(participants.rows()).toHaveCount(2);
        await expect(participants.column()).not.toContainText('Rita Retired');

        // The section's next "Save", with nothing changed, takes the ended
        // role's name out (Rule 8c).
        await tab.goto();
        await expect(tab.editorsCell('Reviews')).toContainText('Rita Retired');
        const win = await tab.openEdit('Reviews');
        await expect(win.checkbox('Assign Sam Section as Moderator')).toBeChecked();
        await expect(win.checkbox('Assign Mona Manager as Preprint Server manager')).not.toBeChecked();
        await expect(win.assignmentBoxes().and(win.form().getByRole('checkbox', {name: /Rita Retired/}))).toHaveCount(0);
        await win.saveAndClose();
        await expect(tab.editorsCell('Reviews')).toHaveText(whole('Sam Section'), {timeout: T});
    });
});
