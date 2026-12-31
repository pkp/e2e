// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U45-dois.spec.js
 *
 * DOIs: the OJS suite of stable-3_5_0, one test per canonical scenario the
 * spec runs on OJS in the parallel `ojs` project (S1 to S10, S20 and S21
 * common; S12 and S22 OJS/OPS; S14, S15, S17, S18 and S23 OJS alone), and
 * two `test.fixme` (Rules 29b and 35). S13 and S16 run the site's
 * background jobs and are in `serial/U45-dois.spec.js`; S11 is the preprint
 * server's, S19 the press's.
 * Spec: lines/stable-3_5_0/docs/specs/U45-dois.md
 *
 * Deliberately NOT covered (register IDs; a 🐞 a scenario passes on its way
 * is walked, never asserted; OMP* and OPS* are the press's and the server's;
 * the spec's Coverage section is the record of everything else left out):
 * A2, A3, A4, A6, A7, A8, A9, A10, A12, A14, A15, A16, A19, A20, A21, A22,
 * A24, A29, A32, A34, A35, A36, A37, OJS1, OJS4, OJS5, OJS16, OJS18, OJS19.
 *
 * Seeding: scenario endpoints only. publicknowledge is read and never
 * changed (S1). Every other test has its own scratch journal with throwaway
 * accounts (footnote sc): the DOI settings, the agency plugin with its
 * depositor, "Publisher", the ISSN and the issues are context keys, the
 * works submission keys. A settings screen is driven only where the scenario
 * tests it. Every second version, publish, unpublish and issue act a
 * scenario names is done on screen, and so are S4's, S17's and S21's
 * decisions, the galleys of S18 and S20 and the issue of S20's unpublished
 * article, which has no seed key. A DOI typed by hand carries the
 * run's tag after the text the spec names: a DOI is unique on the install
 * (Rule 9), whose database outlives a run.
 *
 * A row's badge is the item's one status, and the expanded view shows none
 * (Rules 16, 17, 31). The test installs run no background job by themselves,
 * so the deposits here are read "Submitted", before any run. They reach no
 * agency either: S22 and S23 read the Crossref file through `doiFile()`,
 * the export code of "Export DOIs" with its format check off (footnote sc).
 *
 * Every absence is read settled (the list's own fetch, the action's answer)
 * and paired with a positive control read the same way (M4, M6). The mail
 * catcher's silence is bounded by a password reset sent to the journal's own
 * manager after the actions (A8). Waits are web-first or bounded by the
 * screen's own answer (A5).
 */
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {ActivityLogWindow, linesGained} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {ArticleLandingPage} = require('../../../../shared/playwright/pages/ArticleLandingPages.js');
const {SettingsPages} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {
    DOIS_TEXT: TEXT,
    DoiSettings,
    DoisPage,
    recordNotices,
    defaultDoiPattern,
    isListFetch,
    sideMenuEntry,
    expectSideMenu,
    openDoisFromSideMenu,
    addGalley,
    readerDoiItem,
    readerDoiLink,
    issueDoiLink,
    crossrefRecords,
    crossrefIssue,
} = require('../../../../shared/playwright/pages/DoisPages.js');
const {GalleyManager} = require('../../../../shared/playwright/pages/GalleysPages.js');
const {IssuesAdmin} = require('../../../../shared/playwright/pages/IssuesPages.js');
const {doiFile} = require('../../../../shared/playwright/support/doi-file.js');
const {IssuesScreen} = require('../pages/PublishSchedulePages.js');
const {PublicationScreen} = require('../pages/PublicationMetadataPages.js');
const {
    WorkflowPage: ReviewWorkflowPage,
    DecisionPage,
    openReadReview,
    confirmReview,
} = require('../pages/ReviewStagePages.js');

const JOURNAL = 'publicknowledge';
const ARTICLE_PDF = path.join(__dirname, '..', 'fixtures', 'files', 'article.pdf');
const PREFIX = '10.1234';
const MADE = defaultDoiPattern(PREFIX);
const ARTICLE = 'Article';
const PDF = 'PDF';
const AXOLOTL = 'Axolotl limb memory';
const TARDIGRADE = 'Tardigrade desiccation';
const CORAL = 'Coral spawning';
const BACK = {volume: 1, number: 1, year: 2025};
const BACK_LABEL = 'Vol. 1 No. 1 (2025)';
const NEXT = {volume: 1, number: 2, year: 2026};
const NEXT_LABEL = 'Vol. 1 No. 2 (2026)';
const LATER_LABEL = 'Vol. 1 No. 3 (2027)';
const GALLEYS = 'Article galleys, such as a published PDF';
const KINDS = ['Articles', 'Issues', GALLEYS];
const ENABLE_SENTENCE = 'Allow Digital Object Identifiers (DOIs) to be assigned to work published in this journal.';
const COPYEDIT = 'Upon reaching the copyediting stage';
const PUBLICATION = 'Upon publication';
const NEVER = 'Never';
const DEFAULT_FORMAT = 'Default - Automatically generates a unique eight-character suffix';
const NONE_FORMAT =
    'None - Suffixes must be entered manually on the DOI management page and will not be generated automatically';
const METADATA_EVENT = 'Submission metadata updated';
const PUBLISHED_EVENT = 'The submission was published.';
const NEW_VERSION_SUBJECT = 'A new version was created for';
const IN_PRODUCTION = {decisions: ['skipExternalReview', 'sendToProduction']};
const WITH_GALLEY = {galleys: [{label: PDF, file: 'article.pdf'}]};
const DEPOSITOR = {depositorName: 'Public Knowledge Project', depositorEmail: 'doi@mail.test'};
const PUBLISHER = {publisherInstitution: 'Public Knowledge Project', onlineIssn: '1234-5679'};
/** Crossref chosen, with its depositor saved. */
const CROSSREF = {
    plugins: {crossrefplugin: {enabled: true, settings: DEPOSITOR}},
    registrationAgency: 'crossrefplugin',
};

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u45${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/**
 * Seed a scratch journal with a throwaway Journal Manager ("Mona
 * Manager") and the Authors "Ada Lovelace" and "Mary Anning", plus
 * `extra` accounts; the other keys go to the context scenario as given.
 */
async function seedJournal(ojsApi, tag, {extra = [], ...keys} = {}) {
    const users = [
        user(`${tag}mg`, 'Mona', 'Manager', ['manager']),
        user(`${tag}al`, 'Ada', 'Lovelace', ['author']),
        user(`${tag}ma`, 'Mary', 'Anning', ['author']),
        ...extra,
    ];
    const response = await ojsApi.createContext({tag, users, ...keys});
    return {manager: `${tag}mg`, ada: `${tag}al`, mary: `${tag}ma`, response};
}

/** Seed a work on the scratch journal `tag`; returns its number and its version's. */
async function seedWork(ojsApi, tag, key, submitter, title, rest = {}) {
    const {submissionId, publicationId} = await ojsApi.createSubmission({tag: `${tag}${key}`, context: tag, submitter, title, ...rest});
    return {id: submissionId, publicationId};
}

/** A page as `username`, every browser dialog accepted, its notices recorded. */
async function pageAs(asUser, username) {
    const page = await (await asUser(username)).newPage();
    page.on('dialog', (dialog) => {
        dialog.accept().catch(() => {});
    });
    await recordNotices(page);
    return page;
}

/** A signed-out reader page (an explicit empty state, patterns.md lesson 8). */
async function readerPage(browser, baseURL) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    return context.newPage();
}

/** Open a work's workflow on its "Title & Abstract", where the publishing controls are. */
async function openTitlePage(screen, submissionId) {
    await screen.gotoEditorial(submissionId);
    await screen.selectPage('Title & Abstract');
}

/** Unpublish the version the work's workflow opens on. */
async function unpublish(screen, submissionId) {
    await openTitlePage(screen, submissionId);
    await screen.confirmTakeBack(await screen.openTakeBackDialog('Unpublish'), 'Unpublish');
    await screen.expectPublicationStatus('Unscheduled');
}

/**
 * "Create New Version" on a published work: version 2 on screen. The panel
 * lands where the workflow opens, a stage's page for a work seeded as
 * published, so the version's own page is opened after it.
 */
async function createVersion(screen, submissionId) {
    await openTitlePage(screen, submissionId);
    await screen.createNewVersion();
    await openTitlePage(screen, submissionId);
    await screen.expectVersion(2);
}

/** Publish the version the work's workflow opens on, its issue given before (`label`: Rule 2 of U49). */
async function publishAssigned(screen, submissionId, label = 'Publish') {
    await openTitlePage(screen, submissionId);
    await screen.pressPublishDirect(label);
    await screen.confirmPublishing('Publish');
    await screen.expectPublicationStatus('Published');
}

/** The "https://doi.org/{doi}" address a reader page shows. */
const resolving = (doi) => `https://doi.org/${doi}`;

/** Read a DOI box's value once it holds one matching `pattern`. */
async function doiValue(box, pattern = MADE) {
    await expect(box).toHaveValue(pattern, {timeout: 30_000});
    return box.inputValue();
}

/**
 * A work's page signed out: its "DOI:" line reads `doi`, or (null) it has
 * none, the page's title heading being the positive control.
 */
async function expectReaderDoi(reader, tag, submissionId, doi, {version} = {}) {
    const landing = new ArticleLandingPage(reader, tag);
    await landing.goto(submissionId, version === undefined ? {} : {version});
    if (doi === null) {
        await expect(landing.title()).toBeVisible();
        await expect(readerDoiItem(reader)).toHaveCount(0);
        return;
    }
    await expect(readerDoiItem(reader).locator('h2.label')).toHaveText(/^\s*DOI:\s*$/);
    await expect(readerDoiLink(reader)).toHaveText(resolving(doi));
    await expect(readerDoiLink(reader)).toHaveAttribute('href', resolving(doi));
}

/** The Activity Log's "History" lines (`{user, event}`), read on the work's workflow, the window closed again. */
async function historyOf(screen, submissionId) {
    await screen.gotoEditorial(submissionId);
    const log = new ActivityLogWindow(screen.page, screen);
    await log.open();
    const lines = await log.historyLines();
    await log.close();
    return lines;
}

/** The "Submission metadata updated" lines "History" gained between two reads, by the name each stands under. */
function metadataGained(before, after) {
    return linesGained(before, after).gained.filter((l) => l.event === METADATA_EVENT).map((l) => l.user);
}

/**
 * Ask for a password reset for the journal's own manager on "Forgot your
 * password?", after the actions: its message is the positive control that
 * bounds a mailbox's silence (A8). The manager's inbox holds it alone.
 */
async function expectControlMailAlone(browser, baseURL, pkpMail, tag, manager) {
    const visitor = await readerPage(browser, baseURL);
    await visitor.goto(`/index.php/${tag}/login/lostPassword`);
    await visitor.locator('form#lostPasswordForm input#email').fill(mailOf(manager));
    await visitor.locator('form#lostPasswordForm').getByRole('button', {name: 'Reset Password'}).click();
    await pkpMail.find({to: mailOf(manager), subject: 'Password Reset Confirmation'});
    expect(await pkpMail.count({to: mailOf(manager)}), 'the manager received the control alone').toBe(1);
    await visitor.context().close();
}

/** Press "Deposit All" and its window's "Deposit all DOIs": answered 200, the list read again, the notice shown. */
async function depositAll(dois) {
    await dois.depositAllButton().click();
    const all = dois.dialog(TEXT.depositAllTitle);
    await expect(all).toBeVisible({timeout: 30_000});
    const response = await dois.confirmAction(all, TEXT.depositAllTitle);
    expect(response.status(), 'Deposit All answers 200').toBe(200);
    await dois.expectNotice(TEXT.depositQueued);
}

/** Run a bulk action the server accepts, and see its notice. */
async function runAccepted(dois, label, ids, notice, options = {}) {
    const response = await dois.runBulk(label, ids, options);
    expect(response.status(), `${label} answers 200`).toBe(200);
    await dois.expectNotice(notice);
}

/** Record a decision from the work's workflow, by the button of the stage it opens on, every email sent as it arrives. */
async function decide(page, tag, submissionId, button) {
    const workflow = new ReviewWorkflowPage(page, tag);
    await workflow.gotoEditorial(submissionId);
    await workflow.frame.actionButton(button).click();
    const decision = new DecisionPage(page);
    await decision.expectOpen(button);
    await decision.completeAll();
    return workflow;
}

/** The row of the list shown whose name reads `name`, and its number (an item the test made on screen). */
async function rowByName(dois, name) {
    const row = dois.rows().filter({has: dois.page.getByRole('link', {name, exact: true})});
    await expect(row).toHaveCount(1, {timeout: 30_000});
    const id = Number(((await row.getAttribute('id')) || '').replace(/^list-item-[a-z]+-/, ''));
    expect(id, `the row of ${name} carries its number`).toBeGreaterThan(0);
    return {row, id};
}

/** A scratch journal's reader address for an article, its version left out (a locale segment where it has several languages). */
const articleAddress = (tag, id) => new RegExp(`^https?://[^/]+/index\\.php/${tag}(/en)?/article/view/${id}$`);

test.describe('DOIs', () => {
    test('S1: who opens the DOIs page, on a journal without a prefix', async ({browser, baseURL, asUser}) => {
        test.setTimeout(240_000);
        const manager = await pageAs(asUser, 'manager.maya');
        const dois = new DoisPage(manager, JOURNAL);

        // The Journal Manager's DOIs page, from the side menu: headed "DOIs",
        // under the prefix warning; "Bulk Actions" offers no "Assign DOIs"
        // while it offers "Mark DOIs Registered" (Rules 2, 24).
        await manager.goto(`/index.php/${JOURNAL}/user/profile`);
        await expectSideMenu(manager);
        await expect(sideMenuEntry(manager, 'DOIs')).toHaveCount(1);
        await openDoisFromSideMenu(manager);
        await expect(manager).toHaveURL(new RegExp(`/index\\.php/${JOURNAL}(/en)?/dois`));
        await expect(dois.prefixWarning()).toHaveText(TEXT.prefixWarning, {useInnerText: true});
        await dois.expectListSettled();
        await dois.openBulkActions();
        await expect(dois.bulkItem('Mark DOIs Registered')).toBeVisible();
        await expect(dois.bulkItem('Assign DOIs')).toHaveCount(0);
        await dois.closeBulkActions();

        // "Add DOI prefix": Settings › Distribution › "DOIs", the box and
        // "Articles" ticked, "DOI Prefix" empty (Rule 2); left unsaved.
        const settings = new DoiSettings(manager, JOURNAL);
        await dois.addPrefixLink().click();
        await expect(manager).toHaveURL(/\/management\/settings\/distribution#dois/);
        await settings.openSideTab('Setup');
        await expect(settings.enableBox()).toBeChecked();
        await expect(settings.kindBox('Articles')).toBeChecked();
        await expect(settings.prefixBox()).toHaveValue('');

        // The Editor: "DOIs" in the side menu; the page with "Bulk Actions"
        // and "Filters" (Actors row 2).
        const editor = await pageAs(asUser, 'editor.diana');
        await editor.goto(`/index.php/${JOURNAL}/user/profile`);
        await expectSideMenu(editor);
        await openDoisFromSideMenu(editor);
        const editorDois = new DoisPage(editor, JOURNAL);
        await editorDois.expectListSettled();
        await expect(editorDois.bulkActionsButton()).toBeVisible();
        await expect(editorDois.filtersHeading()).toBeVisible();

        // Section Editor, Author, Reader: no "DOIs" in the side menu once it
        // has drawn its entries, and the address answers the access-denied
        // page (Actors row 2).
        for (const username of ['sectioneditor.ana', 'author.alex', 'reader.rosa']) {
            const page = await pageAs(asUser, username);
            await page.goto(`/index.php/${JOURNAL}/user/profile`);
            await expectSideMenu(page);
            await expect(sideMenuEntry(page, 'DOIs'), username).toHaveCount(0);
            await new DoisPage(page, JOURNAL).gotoExpectingDenied(TEXT.roleDenied);
        }

        // Signed out: the Login page (Actors row 2).
        const visitor = await readerPage(browser, baseURL);
        await new DoisPage(visitor, JOURNAL).gotoExpectingLogin();
        await visitor.context().close();

        // Control: the Journal Manager again: the same address opens the page
        // (Actors row 2).
        await dois.goto();
        await expect(dois.listTitle()).toHaveText('Article DOIs');
    });

    test('S2: save a DOI prefix', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s2', testInfo);
        const {manager} = await seedJournal(ojsApi, tag, {
            extra: [user(`${tag}ed`, 'Edda', 'Editor', ['editor'])],
            roles: {editor: {permitSettings: false}},
        });
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);

        // Control: before the prefix is saved, the DOIs page opens under the
        // prefix warning and "Bulk Actions" offers no "Assign DOIs" (Rule 2).
        await dois.goto();
        await expect(dois.prefixWarning()).toHaveText(TEXT.prefixWarning, {useInnerText: true});
        await dois.openBulkActions();
        await expect(dois.bulkItem('Mark DOIs Registered')).toBeVisible();
        await expect(dois.bulkItem('Assign DOIs')).toHaveCount(0);
        await dois.closeBulkActions();

        // The "Setup" tab as it arrives (Fields).
        await settings.goto('Setup');
        await expect(settings.enableBox()).toBeChecked();
        await expect(settings.enableBox()).toHaveAccessibleName(ENABLE_SENTENCE);
        expect(await settings.kinds()).toEqual(KINDS.map((label, i) => ({label, checked: i === 0})));
        await expect(settings.prefixBox()).toHaveValue('');
        expect(await settings.creationTimeShown()).toBe(COPYEDIT);
        expect(await settings.creationTimeOptions()).toEqual([COPYEDIT, PUBLICATION, NEVER]);
        await expect(settings.formatRadio(DEFAULT_FORMAT)).toBeChecked();
        await expect(settings.versioningGroup()).toHaveCount(0);
        await expect(settings.setup).not.toContainText('DOI Versioning');

        // No prefix: "Upon publication", "Save": refused under "DOI Prefix",
        // nothing saved (Rule 3; A1).
        await settings.creationTimeSelect().selectOption({label: PUBLICATION});
        await settings.saveRefused(settings.setup, settings.prefixBox(), TEXT.prefixRequired);
        await expect(settings.savedStatus(settings.setup)).toHaveCount(0);
        await settings.goto('Setup');
        expect(await settings.creationTimeShown()).toBe(COPYEDIT);

        // A malformed prefix: "10.123", then "10.1234/" (Fields).
        await settings.creationTimeSelect().selectOption({label: PUBLICATION});
        await settings.prefixBox().fill('10.123');
        await settings.saveRefused(settings.setup, settings.prefixBox(), TEXT.notFormatted);
        await settings.prefixBox().fill('10.1234/');
        await settings.saveRefused(settings.setup, settings.prefixBox(), TEXT.notFormatted);

        // Saved: "10.1234"; after a reload the prefix and "Upon publication"
        // are there (Fields; Rule 3).
        await settings.prefixBox().fill(PREFIX);
        await settings.save(settings.setup);
        await expect(settings.fieldError(settings.prefixBox())).toHaveCount(0);
        await settings.goto('Setup');
        await expect(settings.prefixBox()).toHaveValue(PREFIX);
        expect(await settings.creationTimeShown()).toBe(PUBLICATION);

        // The DOIs page: no prefix warning, "Assign DOIs" offered (Rules 2, 25).
        await expectSideMenu(page);
        await openDoisFromSideMenu(page);
        await dois.expectListSettled();
        await expect(dois.prefixWarning()).toHaveCount(0);
        await dois.openBulkActions();
        await expect(dois.bulkItem('Assign DOIs')).toBeVisible();
        await dois.closeBulkActions();

        // The Editor without Settings: "DOIs" in the side menu (no
        // "Settings" there), the page with "Bulk Actions" and "Filters"
        // (Actors row 2).
        const editor = await pageAs(asUser, `${tag}ed`);
        await editor.goto(`/index.php/${tag}/user/profile`);
        await expectSideMenu(editor);
        await expect(sideMenuEntry(editor, 'DOIs')).toHaveCount(1);
        await expect(sideMenuEntry(editor, 'Settings')).toHaveCount(0);
        await openDoisFromSideMenu(editor);
        const editorDois = new DoisPage(editor, tag);
        await editorDois.expectListSettled();
        await expect(editorDois.bulkActionsButton()).toBeVisible();
        await expect(editorDois.filtersHeading()).toBeVisible();
    });

    test('S3: the list: rows, search and filters', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s3', testInfo);
        const {manager, ada, mary} = await seedJournal(ojsApi, tag, {
            doiPrefix: PREFIX,
            doiCreationTime: 'publication',
            issues: [{...BACK, published: true}],
        });
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, {published: true, issue: BACK});
        const tardigrade = await seedWork(ojsApi, tag, 'ta', mary, TARDIGRADE, {decisions: ['skipExternalReview']});
        const coral = await seedWork(ojsApi, tag, 'co', mary, CORAL);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);

        // The page: headed "DOIs", one tab "Articles"; the list "Article
        // DOIs" with "Search" and "Bulk Actions" and no "Deposit All"; the
        // "Filters" column (Fields; Rule 14).
        await page.goto(`/index.php/${tag}/user/profile`);
        await openDoisFromSideMenu(page);
        await dois.expectListSettled();
        await expect(dois.tabs()).toHaveText(['Articles']);
        await expect(dois.listTitle()).toHaveText('Article DOIs');
        await expect(dois.searchBox()).toBeVisible();
        await expect(dois.bulkActionsButton()).toBeVisible();
        await expect(dois.depositAllButton()).toHaveCount(0);
        await expect(dois.filtersHeading()).toBeVisible();

        // Which works are listed: the published one and the one at
        // Copyediting, not the one at the Submission stage (Rule 15).
        await dois.expectListed([AXOLOTL, TARDIGRADE]);
        await expect(dois.row(coral.id)).toHaveCount(0);

        // A published work's row (Rules 16, 17, 31).
        const axRow = dois.row(axolotl.id);
        await expect(dois.rowCheckbox(axRow)).toBeVisible();
        await expect(dois.rowLink(axRow)).toHaveText(new RegExp(`^\\s*Lovelace — ${AXOLOTL}\\s*$`));
        await expect(dois.rowLink(axRow)).toHaveAttribute('target', '_blank');
        await expect(dois.rowLink(axRow)).toHaveAttribute('href', new RegExp(`/index\\.php/${tag}(/en)?/article/view/${axolotl.id}(/|$)`));
        await expect(dois.rowActions(axRow)).toContainText(String(axolotl.id));
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');
        await dois.expand(axRow, axolotl.id);
        await expect(dois.columnHeaders(axRow)).toHaveText(TEXT.columns);
        expect(await dois.doiTypes(axRow)).toEqual([ARTICLE]);
        const axDoi = await doiValue(dois.doiBox(axRow, ARTICLE));
        await expect(dois.editButton(axRow)).toHaveText('Edit');

        // An unpublished work's row (Rules 16, 17).
        const taRow = dois.row(tardigrade.id);
        await expect(dois.rowBadge(taRow)).toHaveText('Unpublished');
        await dois.expand(taRow, tardigrade.id);
        expect(await dois.doiTypes(taRow)).toEqual([ARTICLE]);
        await expect(dois.doiBox(taRow, ARTICLE)).toHaveValue('');

        // Search: typing alone sends nothing and changes nothing; Enter
        // narrows; "Clear search phrase" empties the box and brings the other
        // back; a contributor's name and the work's own DOI find theirs
        // (Fields, "Search"; Rule 21).
        /** @type {string[]} */
        const phrases = [];
        page.on('request', (r) => {
            const phrase = r.url().includes('/api/v1/submissions?') ? new URL(r.url()).searchParams.get('searchPhrase') : null;
            if (phrase) phrases.push(phrase);
        });
        await dois.searchBox().fill('Axolotl');
        await dois.expectListed([AXOLOTL, TARDIGRADE]);
        await dois.search('Axolotl');
        expect(phrases, 'only the Enter sent the phrase').toEqual(['Axolotl']);
        await dois.expectListed([AXOLOTL]);
        await dois.clearSearch();
        await expect(dois.searchBox()).toHaveValue('');
        await dois.expectListed([AXOLOTL, TARDIGRADE]);
        await dois.search('Anning');
        await dois.expectListed([TARDIGRADE]);
        await dois.clearSearch();
        await dois.search(axDoi);
        await dois.expectListed([AXOLOTL]);
        await dois.clearSearch();
        await dois.expectListed([AXOLOTL, TARDIGRADE]);

        // "Status" filters (Rule 22).
        await dois.chooseFilter('Needs DOI');
        await dois.expectListed([TARDIGRADE]);
        await dois.chooseFilter('DOI Assigned');
        await expect(dois.clearFilterButton('Needs DOI')).toHaveCount(0);
        await dois.expectListed([AXOLOTL]);
        await dois.clearFilter('DOI Assigned');
        await expect(dois.clearFilterButton('DOI Assigned')).toHaveCount(0);
        await dois.expectListed([AXOLOTL, TARDIGRADE]);

        // "Registration" filters (Rule 22).
        await dois.chooseFilter('Unregistered');
        await dois.expectListed([AXOLOTL]);
        await dois.liftFilter('Unregistered');
        await dois.expectListed([AXOLOTL, TARDIGRADE]);

        // The "Issues" box: "2025" suggests the issue; chosen, it keeps its
        // article (Fields, "Filters").
        const suggestions = await dois.typeInIssuesBox('2025');
        await expect(suggestions).toHaveText([BACK_LABEL]);
        await dois.chooseIssueSuggestion(BACK_LABEL);
        await dois.expectListed([AXOLOTL]);

        // Control: the page opened again, no filter chosen (Rule 15).
        await dois.goto();
        await dois.expectListed([AXOLOTL, TARDIGRADE]);
        await expect(dois.row(coral.id)).toHaveCount(0);
    });

    test('S4: DOIs made at the move to Copyediting', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s4', testInfo);
        const {manager, ada, mary} = await seedJournal(ojsApi, tag, {doiPrefix: PREFIX});
        const tardigrade = await seedWork(ojsApi, tag, 'ta', mary, TARDIGRADE);
        const coral = await seedWork(ojsApi, tag, 'co', ada, CORAL, {decisions: ['initialDecline']});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const screen = new PublicationScreen(page, tag, {appContext});
        const row = dois.row(tardigrade.id);

        // Control: before the decision neither the list nor "DOI Assigned"
        // holds the work, each read after its own fetch (Rules 5, 15, 22).
        await dois.goto();
        await expect(dois.emptyLine()).toBeVisible();
        await expect(row).toHaveCount(0);
        await dois.chooseFilter('DOI Assigned');
        await expect(dois.emptyLine()).toBeVisible();
        await expect(row).toHaveCount(0);
        const before = await historyOf(screen, tardigrade.id);

        // The decision: "Accept and Skip Review" (Rule 5).
        const workflow = await decide(page, tag, tardigrade.id, 'Accept and Skip Review');
        await workflow.expectStage('Copyediting');

        // The made DOI: "Unpublished"; its "Article" row holds a "Default"
        // DOI (Rules 5, 6a, 15, 16). Declined without a DOI: "Coral
        // spawning" is not listed beside it (Rule 15).
        await dois.goto();
        await dois.expectListed([TARDIGRADE]);
        await expect(dois.row(coral.id)).toHaveCount(0);
        await expect(dois.rowBadge(row)).toHaveText('Unpublished');
        await dois.expand(row, tardigrade.id);
        expect(await dois.doiTypes(row)).toEqual([ARTICLE]);
        await expect(dois.doiBox(row, ARTICLE)).toHaveValue(MADE);

        // The control's own read, now with the work in it (Rule 22).
        await dois.chooseFilter('DOI Assigned');
        await dois.expectListed([TARDIGRADE]);

        // The Activity Log: "Submission metadata updated" under the Journal
        // Manager who recorded the decision (Side effects).
        expect(metadataGained(before, await historyOf(screen, tardigrade.id))).toEqual(['Mona Manager']);
    });

    test('S5: DOIs made at publication, a galley\'s included', async ({browser, baseURL, asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const {manager, ada, mary} = await seedJournal(ojsApi, tag, {
            doiPrefix: PREFIX,
            doiCreationTime: 'publication',
            enabledDoiTypes: ['publication', 'representation'],
            issues: [{...BACK, published: true}],
        });
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, {...IN_PRODUCTION, ...WITH_GALLEY});
        const tardigrade = await seedWork(ojsApi, tag, 'ta', mary, TARDIGRADE, {...IN_PRODUCTION, ...WITH_GALLEY});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const screen = new PublicationScreen(page, tag, {appContext});
        const axRow = dois.row(axolotl.id);
        const taRow = dois.row(tardigrade.id);

        // Before publishing: both "Unpublished", the "Article" row empty
        // (Rules 5, 16, 17).
        await dois.goto();
        await expect(dois.rowBadge(axRow)).toHaveText('Unpublished');
        await expect(dois.rowBadge(taRow)).toHaveText('Unpublished');
        await dois.expand(axRow, axolotl.id);
        await expect(dois.doiBox(axRow, ARTICLE)).toHaveValue('');

        // Published into Vol. 1 No. 1 (2025).
        const before = await historyOf(screen, axolotl.id);
        await openTitlePage(screen, axolotl.id);
        await screen.publishInto(BACK_LABEL);

        // The made DOIs: "Unregistered"; the "Article" and "PDF" rows each a
        // "Default" DOI, the two different (Rules 5, 6a, 17, 31).
        await dois.goto();
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');
        await dois.expand(axRow, axolotl.id);
        expect(await dois.doiTypes(axRow)).toEqual([ARTICLE, PDF]);
        const articleDoi = await doiValue(dois.doiBox(axRow, ARTICLE));
        const galleyDoi = await doiValue(dois.doiBox(axRow, PDF));
        expect(galleyDoi).not.toBe(articleDoi);

        // The reader's page (Rule 43; Actors row 4).
        const reader = await readerPage(browser, baseURL);
        await expectReaderDoi(reader, tag, axolotl.id, articleDoi);
        await reader.context().close();

        // The Activity Log: "Submission metadata updated", each under the
        // Journal Manager who published (Side effects). Not counted: the
        // "Save" of the issue window adds a line of its own (footnote sc).
        const published = await historyOf(screen, axolotl.id);
        const gained = metadataGained(before, published);
        expect(gained.length).toBeGreaterThanOrEqual(1);
        expect(gained.every((name) => name === 'Mona Manager'), String(gained)).toBe(true);

        // A galley's DOI by hand: emptied, typed, changed, emptied again,
        // then made by "Assign DOIs"; the article's own stays (Rules 18, 25).
        const typed = `${PREFIX}/e2e-g1-${tag}`;
        const changed = `${PREFIX}/e2e-g3-${tag}`;
        await dois.goto();
        for (const value of ['', typed, changed, '']) await dois.typeDoi(axolotl.id, PDF, value);
        await runAccepted(dois, 'Assign DOIs', [axolotl.id], TEXT.assigned);
        await dois.expand(axRow, axolotl.id);
        const remadeDoi = await doiValue(dois.doiBox(axRow, PDF));
        await expect(dois.doiBox(axRow, ARTICLE)).toHaveValue(articleDoi);

        // None of these adds a "Submission metadata updated"; the publish's
        // above is the positive control (Side effects).
        expect(metadataGained(published, await historyOf(screen, axolotl.id))).toEqual([]);

        // Search by the galley's DOI: the work alone; "10.1234/" lists it
        // and not the work without a DOI (Rule 21).
        await dois.goto();
        await dois.search(remadeDoi);
        await dois.expectListed([AXOLOTL]);
        await dois.search(`${PREFIX}/`);
        await dois.expectListed([AXOLOTL]);
        await expect(taRow).toHaveCount(0);

        // The galley kind unticked: its DOI finds nothing, the article's
        // still finds the work (Rule 21).
        const settings = new DoiSettings(page, tag);
        await settings.goto('Setup');
        await settings.kindBox(GALLEYS).uncheck();
        await settings.save(settings.setup);
        await dois.goto();
        await dois.search(remadeDoi);
        await expect(dois.emptyLine()).toContainText(TEXT.noItemsFound);
        await expect(dois.rows()).toHaveCount(0);
        await dois.search(articleDoi);
        await dois.expectListed([AXOLOTL]);

        // Control: the unpublished work's "Article" row is still empty (Rule 5).
        await dois.goto();
        await dois.expand(taRow, tardigrade.id);
        await expect(dois.doiBox(taRow, ARTICLE)).toHaveValue('');
    });

    test('S6: "Never", then "Assign DOIs"; DOIs switched off', async ({browser, baseURL, asUser, ojsApi, appContext, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const {manager, ada, mary} = await seedJournal(ojsApi, tag, {doiPrefix: PREFIX, doiCreationTime: 'never'});
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const tardigrade = await seedWork(ojsApi, tag, 'ta', mary, TARDIGRADE, {published: true});
        const coral = await seedWork(ojsApi, tag, 'co', mary, CORAL, {published: true});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const screen = new PublicationScreen(page, tag, {appContext});
        const reader = await readerPage(browser, baseURL);
        const axRow = dois.row(axolotl.id);
        const taRow = dois.row(tardigrade.id);
        const coRow = dois.row(coral.id);
        const before = await historyOf(screen, axolotl.id);

        // Published without a DOI: all three "Needs DOI"; the reader's page
        // has no "DOI:" line (Rules 5, 31, 43).
        await dois.goto();
        for (const row of [axRow, taRow, coRow]) await expect(dois.rowBadge(row)).toHaveText('Needs DOI');
        await expectReaderDoi(reader, tag, axolotl.id, null);

        // Control: "DOIs" in the side menu, and the page open (Rule 1).
        await expect(sideMenuEntry(page, 'DOIs')).toHaveCount(1);

        // "Assign DOIs" on one work (Rules 6a, 24, 25, 31).
        await dois.tick([axolotl.id]);
        await dois.openBulkActions();
        await expect(dois.bulkDescription()).toHaveText(TEXT.takeAction(1));
        const assign = await dois.chooseBulkAction('Assign DOIs');
        await expect(assign).toContainText('1 item(s)');
        await expect(assign.getByRole('button', {name: 'Assign DOIs', exact: true})).toBeVisible();
        await expect(assign.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        expect((await dois.confirmAction(assign, 'Assign DOIs')).status()).toBe(200);
        await dois.expectNotice(TEXT.assigned);
        await expect(dois.rows().locator('input[type="checkbox"]:checked')).toHaveCount(0);
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');
        await dois.expand(axRow, axolotl.id);
        const axDoi = await doiValue(dois.doiBox(axRow, ARTICLE));

        // One already carrying a DOI keeps it; the other gets its own
        // (Rule 25).
        await runAccepted(dois, 'Assign DOIs', [axolotl.id, tardigrade.id], TEXT.assigned);
        await dois.expand(axRow, axolotl.id);
        await dois.expand(taRow, tardigrade.id);
        await expect(dois.doiBox(axRow, ARTICLE)).toHaveValue(axDoi);
        expect(await doiValue(dois.doiBox(taRow, ARTICLE))).not.toBe(axDoi);

        // Two published versions without a DOI: "Needs DOI" still; "Assign
        // DOIs" gives one, which both versions' pages show (Rules 5, 11, 43).
        await createVersion(screen, coral.id);
        await publishAssigned(screen, coral.id);
        await dois.goto();
        await expect(dois.rowBadge(coRow)).toHaveText('Needs DOI');
        await runAccepted(dois, 'Assign DOIs', [coral.id], TEXT.assigned);
        await dois.expand(coRow, coral.id);
        const coDoi = await doiValue(dois.doiBox(coRow, ARTICLE));
        await expectReaderDoi(reader, tag, coral.id, coDoi);
        await expectReaderDoi(reader, tag, coral.id, coDoi, {version: coral.publicationId});

        // The Activity Log: one "Submission metadata updated" under the
        // Journal Manager's name (Side effects).
        expect(metadataGained(before, await historyOf(screen, axolotl.id))).toEqual(['Mona Manager']);

        // The reader's page shows the DOI (Rules 10, 43).
        await expectReaderDoi(reader, tag, axolotl.id, axDoi);

        // DOIs switched off: the address refused, no "DOIs" in the side
        // menu, the reader's line kept (Rules 1, 43; Actors row 2).
        await settings.goto('Setup');
        await settings.enableBox().uncheck();
        await settings.save(settings.setup);
        await dois.gotoExpectingDenied(TEXT.doisOff);
        await settings.goto('Setup');
        await expectSideMenu(page);
        await expect(sideMenuEntry(page, 'Settings')).toHaveCount(1);
        await expect(sideMenuEntry(page, 'DOIs')).toHaveCount(0);
        await expectReaderDoi(reader, tag, axolotl.id, axDoi);

        // Every kind unticked: the same (Rule 1; Settings bullet 2).
        await settings.enableBox().check();
        await settings.kindBox('Articles').uncheck();
        await settings.save(settings.setup);
        await settings.goto('Setup');
        await expect(settings.enableBox()).toBeChecked();
        expect((await settings.kinds()).filter((k) => k.checked)).toEqual([]);
        await expectSideMenu(page);
        await expect(sideMenuEntry(page, 'Settings')).toHaveCount(1);
        await expect(sideMenuEntry(page, 'DOIs')).toHaveCount(0);
        await dois.gotoExpectingDenied(TEXT.doisOff);

        // No email about the DOIs (Side effects): the Authors hold nothing
        // but the new version's own email.
        await expectControlMailAlone(browser, baseURL, pkpMail, tag, manager);
        expect(await pkpMail.count({to: mailOf(ada)}), 'no mail to Ada').toBe(0);
        await pkpMail.find({to: mailOf(mary), subject: NEW_VERSION_SUBJECT});
        expect(await pkpMail.count({to: mailOf(mary)}), 'the new version\'s email alone').toBe(1);
        await reader.context().close();
    });

    test('S7: type, change and clear a DOI by hand', async ({browser, baseURL, asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const {manager, ada, mary} = await seedJournal(ojsApi, tag, {
            doiPrefix: PREFIX,
            doiCreationTime: 'never',
            doiSuffixType: 'none',
            enabledDoiTypes: ['publication', 'representation'],
        });
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, {published: true, ...WITH_GALLEY});
        const tardigrade = await seedWork(ojsApi, tag, 'ta', mary, TARDIGRADE, {published: true});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const screen = new PublicationScreen(page, tag, {appContext});
        const reader = await readerPage(browser, baseURL);
        const first = `${PREFIX}/e2e-a1-${tag}`;
        const second = `${PREFIX}/e2e-a2-${tag}`;
        const galleyTyped = `${PREFIX}/e2e-g2-${tag}`;
        const axRow = dois.row(axolotl.id);
        const taRow = dois.row(tardigrade.id);
        const before = await historyOf(screen, axolotl.id);

        // The "None" format and its "DOI management page" link (Fields; Rule 6b).
        await settings.goto('Setup');
        await expect(settings.formatRadio(NONE_FORMAT)).toBeChecked();
        const fetched = page.waitForResponse((r) => isListFetch(r), {timeout: 30_000});
        await settings.managementPageLink().click();
        await fetched;
        await expect(page).toHaveURL(new RegExp(`/index\\.php/${tag}(/en)?/dois`));
        await expect(dois.heading()).toBeVisible();
        await dois.expectListSettled();

        // A typed DOI (Fields, a DOI box; Rules 18, 31, 32).
        await dois.expand(axRow, axolotl.id);
        await expect(dois.doiBox(axRow, ARTICLE)).toHaveJSProperty('readOnly', true);
        await dois.startEditing(axRow);
        await expect(dois.doiBox(axRow, ARTICLE)).toHaveJSProperty('readOnly', false);
        await dois.doiBox(axRow, ARTICLE).fill(first);
        await dois.saveEditing(axRow);
        await dois.expectNotice(TEXT.updated);
        await expect(dois.doiBox(axRow, ARTICLE)).toHaveValue(first);
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');

        // The other side: the reader's line; one Activity Log line (Rules 10,
        // 43; Side effects).
        await expectReaderDoi(reader, tag, axolotl.id, first);
        const typed = await historyOf(screen, axolotl.id);
        expect(metadataGained(before, typed)).toEqual(['Mona Manager']);

        // Control: "Edit", then "Save" with nothing changed closes the
        // editing and sends nothing, the "Article" row there and empty
        // (Rules 17, 18).
        await dois.goto();
        await dois.expand(taRow, tardigrade.id);
        await dois.startEditing(taRow);
        expect(await dois.saveEditing(taRow, {expectRequests: false})).toEqual([]);
        await expect(dois.doiBox(taRow, ARTICLE)).toHaveJSProperty('readOnly', true);
        await expect(dois.doiBox(taRow, ARTICLE)).toHaveValue('');

        // Refused values: each leaves the box empty again and the work
        // "Needs DOI" (Fields, a DOI box; Rules 9, 18, 31).
        for (const value of ['abc', `${PREFIX}/a b`, first]) {
            await dois.startEditing(taRow);
            await dois.doiBox(taRow, ARTICLE).fill(value);
            const statuses = await dois.saveEditing(taRow);
            expect(statuses.some((s) => s >= 400), `${value} refused (${statuses})`).toBe(true);
            await dois.expectNotice(TEXT.partialFailure);
            await expect(dois.doiBox(taRow, ARTICLE)).toHaveValue('');
            await expect(dois.rowBadge(taRow)).toHaveText('Needs DOI');
        }

        // Changed: the reader's line follows (Rules 10, 18).
        await dois.typeDoi(axolotl.id, ARTICLE, second);
        await expectReaderDoi(reader, tag, axolotl.id, second);

        // Cleared: "Needs DOI", no reader line (Rules 10, 18, 31, 43); a
        // change and a clearing add no Activity Log line, the typed DOI's
        // above being the positive control (Side effects).
        await dois.typeDoi(axolotl.id, ARTICLE, '');
        await expect(dois.rowBadge(axRow)).toHaveText('Needs DOI');
        await expectReaderDoi(reader, tag, axolotl.id, null);
        expect(metadataGained(typed, await historyOf(screen, axolotl.id))).toEqual([]);

        // Only a galley's DOI left {OJS}: "Unregistered", the "Article" row
        // empty (Rules 18, 31).
        await dois.goto();
        await expect(dois.rowBadge(axRow)).toHaveText('Needs DOI');
        await dois.expand(axRow, axolotl.id);
        expect(await dois.doiTypes(axRow)).toEqual([ARTICLE, PDF]);
        await dois.typeDoi(axolotl.id, PDF, galleyTyped);
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');
        await expect(dois.doiBox(axRow, ARTICLE)).toHaveValue('');

        // A work with nothing of the ticked kind: listed, its table "No
        // Items" over "Edit"; the work with a galley has its row (Rule 17).
        await settings.tickKinds(KINDS, [GALLEYS]);
        await dois.goto();
        await dois.expand(taRow, tardigrade.id);
        await dois.expectNoDoiRows(taRow);
        await expect(dois.editButton(taRow)).toHaveText('Edit');
        await dois.expand(axRow, axolotl.id);
        expect(await dois.doiTypes(axRow)).toEqual([PDF]);
        await reader.context().close();
    });

    test('S8: a custom suffix pattern', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s8', testInfo);
        const {manager, ada, mary} = await seedJournal(ojsApi, tag, {
            context: {acronym: 'J&K q'},
            doiPrefix: PREFIX,
            doiCreationTime: 'never',
            issues: [{...BACK, published: true}],
        });
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const tardigrade = await seedWork(ojsApi, tag, 'ta', mary, TARDIGRADE, {published: true, issue: BACK});
        const coral = await seedWork(ojsApi, tag, 'co', mary, CORAL, IN_PRODUCTION);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);

        // Control: before "Custom pattern", no pattern group (Fields).
        await settings.goto('Setup');
        await expect(settings.formatRadio('Default')).toBeChecked();
        await expect(settings.patternGroup()).toHaveCount(0);

        // The pattern group: its three boxes; its help opens and ends as the
        // spec quotes it, the warning last (Fields).
        await settings.formatRadio('Custom pattern - (not recommended)').check();
        await expect(settings.patternGroup()).toBeVisible();
        await expect(settings.patternGroup().getByRole('textbox')).toHaveCount(3);
        for (const label of ['Submissions', 'Article Galleys', 'Issues']) {
            await expect(settings.patternBox(label)).toBeVisible();
        }
        const literal = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        await expect(settings.patternGroup().locator('.pkpFormGroup__description')).toHaveText(
            new RegExp(`^\\s*${literal(TEXT.patternHelpOpening)}[\\s\\S]*${literal(TEXT.patternHelpWarning)}\\s*$`)
        );

        // An empty box refused under "Submissions" (Fields).
        await settings.saveRefused(settings.setup, settings.patternBox('Submissions'), TEXT.patternRequired);

        // Saved (Fields).
        await settings.patternBox('Submissions').fill('%j.%a');
        await settings.save(settings.setup);

        // The made DOI, the initials cleaned (Rules 6c, 16, 25).
        await dois.goto();
        await runAccepted(dois, 'Assign DOIs', [axolotl.id], TEXT.assigned);
        const axRow = dois.row(axolotl.id);
        await expect(dois.rowActions(axRow)).toContainText(String(axolotl.id));
        await dois.expand(axRow, axolotl.id);
        await expect(dois.doiBox(axRow, ARTICLE)).toHaveValue(`${PREFIX}/jkq.${axolotl.id}`);

        // A pattern that needs an issue (Rules 6c, 25).
        await settings.goto('Setup');
        await settings.patternBox('Submissions').fill('%j.v%vi%i.%a');
        await settings.save(settings.setup);
        await dois.goto();
        await dois.runBulk('Assign DOIs', [tardigrade.id, coral.id]);
        await expect(dois.failedDialog()).toContainText(TEXT.partialFailure);
        await expect(dois.failedDialog()).toContainText(
            `Could not create a DOI for the following submission: ${CORAL}. The submission must be assigned to an issue before a DOI can be generated.`
        );
        await expect(dois.failedDialog()).not.toContainText(TARDIGRADE);
        await dois.closeFailedDialog();
        const taRow = dois.row(tardigrade.id);
        await dois.expand(taRow, tardigrade.id);
        await expect(dois.doiBox(taRow, ARTICLE)).toHaveValue(`${PREFIX}/jkq.v1i1.${tardigrade.id}`);
        const coRow = dois.row(coral.id);
        await dois.expand(coRow, coral.id);
        await expect(dois.doiBox(coRow, ARTICLE)).toHaveValue('');
    });

    test('S9: mark statuses by hand; "Needs Sync" after unpublishing', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s9', testInfo);
        const {manager, ada, mary} = await seedJournal(ojsApi, tag, {doiPrefix: PREFIX});
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const tardigrade = await seedWork(ojsApi, tag, 'ta', mary, TARDIGRADE, IN_PRODUCTION);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const screen = new PublicationScreen(page, tag, {appContext});
        const axRow = dois.row(axolotl.id);
        const taRow = dois.row(tardigrade.id);
        /** The two badges; the unpublished work's is the scenario's Control, read each time (Rule 16). */
        const expectBadge = async (badge) => {
            await expect(dois.rowBadge(axRow)).toHaveText(badge);
            await expect(dois.rowBadge(taRow)).toHaveText('Unpublished');
        };
        const mark = (label, notice) => runAccepted(dois, label, [axolotl.id], notice);

        await dois.goto();
        await expectBadge('Unregistered');

        // "Mark DOIs Registered" refused by the unpublished work (Rule 26).
        await dois.runBulk('Mark DOIs Registered', [axolotl.id, tardigrade.id]);
        await expect(dois.failedDialog()).toContainText(
            `Failed to mark the DOI registered for ${TARDIGRADE}. The submission must be published before the status can be updated.`
        );
        await expect(dois.failedDialog()).not.toContainText(AXOLOTL);
        await dois.closeFailedDialog();
        await dois.goto();
        await expectBadge('Unregistered');

        // Marked registered: "Edit" greyed out (Rules 19, 26, 31).
        await mark('Mark DOIs Registered', TEXT.markedRegistered);
        await expectBadge('Registered');
        await dois.expand(axRow, axolotl.id);
        await expect(dois.editButton(axRow)).toBeDisabled();

        // Unpublished: "Unpublished"; "Needs Sync" lists it; "Edit" can be
        // pressed (Rules 16, 19, 22, 32).
        await unpublish(screen, axolotl.id);
        await dois.goto();
        await expectBadge('Unpublished');
        await dois.chooseFilter('Needs Sync');
        await dois.expectListed([AXOLOTL]);
        await dois.liftFilter('Needs Sync');
        await dois.expectListed([AXOLOTL, TARDIGRADE]);
        await dois.expand(axRow, axolotl.id);
        await expect(dois.editButton(axRow)).toBeEnabled();

        // Published again: "Needs Sync" (Rules 31, 32).
        await publishAssigned(screen, axolotl.id, 'Schedule For Publication');
        await dois.goto();
        await expectBadge('Needs Sync');

        // "Mark DOIs Unregistered" (Rule 27).
        await mark('Mark DOIs Unregistered', TEXT.markedUnregistered);
        await expectBadge('Unregistered');

        // "Mark DOIs Needs Sync" refused (Rule 28; A14 walked).
        await dois.tick([axolotl.id]);
        const stale = await dois.chooseBulkAction('Mark DOIs Needs Sync');
        await expect(stale).toContainText(TEXT.markStaleQuestion(1));
        await dois.confirmAction(stale, 'Mark DOIs Needs Sync');
        await expect(dois.failedDialog()).toContainText(
            `Failed to mark the DOI needs sync for ${AXOLOTL}. The DOI cannot be marked needs sync because they have not yet been registered or submitted.`
        );
        await dois.closeFailedDialog();
        await dois.goto();
        await expectBadge('Unregistered');

        // Marked "Needs Sync" after "Mark DOIs Registered" (Rule 28).
        await mark('Mark DOIs Registered', TEXT.markedRegistered);
        await expectBadge('Registered');
        await mark('Mark DOIs Needs Sync', TEXT.markedStale);
        await expectBadge('Needs Sync');

        // A newer version: "Registered" while it waits, "Needs Sync" once
        // published (Rules 17, 32).
        await mark('Mark DOIs Registered', TEXT.markedRegistered);
        await createVersion(screen, axolotl.id);
        await dois.goto();
        await expectBadge('Registered');
        await publishAssigned(screen, axolotl.id);
        await dois.goto();
        await expectBadge('Needs Sync');
    });

    test('S10: one DOI for every version', async ({browser, baseURL, asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s10', testInfo);
        const {manager, ada} = await seedJournal(ojsApi, tag, {doiPrefix: PREFIX});
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const screen = new PublicationScreen(page, tag, {appContext});
        const reader = await readerPage(browser, baseURL);
        const changed = `${PREFIX}/e2e-v1-${tag}`;
        const row = dois.row(axolotl.id);
        const older = {version: axolotl.publicationId};

        await dois.goto();
        await dois.expand(row, axolotl.id);
        const firstDoi = await doiValue(dois.doiBox(row, ARTICLE));

        // A new version: the expanded view still shows the published
        // version's DOI, and names no other version (Rules 17, 20).
        await createVersion(screen, axolotl.id);
        await dois.goto();
        await dois.expand(row, axolotl.id);
        await expect(dois.doiBox(row, ARTICLE)).toHaveValue(firstDoi);
        await expect(dois.versionsBar(row)).toHaveCount(0);
        await expect(dois.expanded(row)).not.toContainText('versions.');

        // The new version published: the same "DOI:" line; Control: the
        // older version's page shows the first DOI (Rules 11, 43).
        await publishAssigned(screen, axolotl.id);
        await expectReaderDoi(reader, tag, axolotl.id, firstDoi);
        await expectReaderDoi(reader, tag, axolotl.id, firstDoi, older);

        // Changed for every version (Rules 11, 43).
        await dois.goto();
        await dois.typeDoi(axolotl.id, ARTICLE, changed);
        await expectReaderDoi(reader, tag, axolotl.id, changed);
        await expectReaderDoi(reader, tag, axolotl.id, changed, older);

        // Cleared for every version (Rules 10, 11, 18).
        await dois.typeDoi(axolotl.id, ARTICLE, '');
        await expectReaderDoi(reader, tag, axolotl.id, null);
        await expectReaderDoi(reader, tag, axolotl.id, null, older);
        await reader.context().close();
    });

    test('S12: choose a registration agency', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s12', testInfo);
        const {manager, ada} = await seedJournal(ojsApi, tag, {
            doiPrefix: PREFIX,
            enabledDoiTypes: ['publication', 'representation'],
            ...PUBLISHER,
        });
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, {published: true, ...WITH_GALLEY});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const row = dois.row(axolotl.id);

        // Control: before Crossref is saved, the "Setup" tab lists the galley
        // box ticked and the expanded view has the "PDF" row (Rules 4, 35).
        await settings.goto('Setup');
        expect(await settings.kinds()).toEqual(KINDS.map((label) => ({label, checked: label !== 'Issues'})));
        await dois.goto();
        await expect(dois.depositAllButton()).toHaveCount(0);
        await dois.expand(row, axolotl.id);
        expect(await dois.doiTypes(row)).toEqual([ARTICLE, PDF]);
        await expect(dois.doiBox(row, PDF)).toHaveValue(MADE);

        // No agency plugin: the text and "Save" alone; "Saved" (Fields;
        // Settings bullet 11; A21 walked).
        await settings.goto('Registration');
        await expect(settings.registration).toContainText(TEXT.noAgency);
        await expect(settings.registration).toContainText(TEXT.noAgencyHelp);
        await expect(settings.registration.locator('input:visible, select:visible, textarea:visible')).toHaveCount(0);
        await expect(settings.registration.getByRole('button')).toHaveText(['Save']);
        await settings.save(settings.registration);

        // The plugin enabled: "Registration Agency" with "None" chosen,
        // offering "None" and "Crossref" (Fields; Rule 34).
        await settings.gotoPlugins('crossrefplugin');
        await settings.setPluginEnabled('crossrefplugin', true);
        await settings.goto('Registration');
        await expect(settings.registrationText(TEXT.noAgency)).toHaveCount(0);
        await settings.expectAgency('None');
        expect((await settings.agencyState()).options.filter(Boolean)).toEqual(['None', 'Crossref']);

        // Crossref without a depositor: its block at once; both boxes
        // refused empty; after a reload "None" still (Fields; Rule 35).
        await expect(settings.field('depositorName')).toHaveCount(0);
        await settings.chooseAgency('Crossref');
        await expect(settings.registrationText('Crossref Settings')).toBeVisible();
        const name = settings.field('depositorName');
        const email = settings.field('depositorEmail');
        await expect(name).toHaveValue('');
        await expect(email).toHaveValue('');
        await expect(settings.automaticDepositBox()).not.toBeChecked();
        await settings.saveRefusedInBrowser(settings.registration, [name, email], TEXT.fieldRequired);
        await settings.goto('Registration');
        await settings.expectAgency('None');

        // Crossref chosen: typed and saved (Fields; Rule 35).
        await settings.chooseAgency('Crossref');
        await name.fill(DEPOSITOR.depositorName);
        await email.fill(DEPOSITOR.depositorEmail);
        await settings.save(settings.registration);

        // The "Setup" tab: "Articles", ticked, and "Issues"; the galley box
        // gone (Rule 35; A6 walked).
        await settings.goto('Setup');
        expect(await settings.kinds()).toEqual(['Articles', 'Issues'].map((label) => ({label, checked: label === 'Articles'})));

        // The DOIs page: no "PDF" row; "Deposit All" (Rules 4, 36).
        await dois.goto();
        await expect(dois.depositAllButton()).toBeVisible();
        await dois.expand(row, axolotl.id);
        expect(await dois.doiTypes(row)).toEqual([ARTICLE]);

        // The plugin disabled: "No Registration Agency Enabled"; no "Deposit
        // All" (Rules 34, 36).
        await settings.gotoPlugins('crossrefplugin');
        await settings.setPluginEnabled('crossrefplugin', false);
        await settings.goto('Registration');
        await expect(settings.registration).toContainText(TEXT.noAgency);
        await expect(settings.agencySelect()).toHaveCount(0);
        await dois.goto();
        await expect(dois.bulkActionsButton()).toBeVisible();
        await expect(dois.depositAllButton()).toHaveCount(0);

        // The plugin enabled again: "None" chosen; Crossref chosen, its saved
        // fields back; the "Setup" tab lists every kind again, the galley
        // box unticked (Rule 34).
        await settings.gotoPlugins('crossrefplugin');
        await settings.setPluginEnabled('crossrefplugin', true);
        await settings.goto('Registration');
        await settings.expectAgency('None');
        await settings.chooseAgency('Crossref');
        await expect(name).toHaveValue(DEPOSITOR.depositorName);
        await expect(email).toHaveValue(DEPOSITOR.depositorEmail);
        await settings.goto('Setup');
        expect(await settings.kinds()).toEqual(KINDS.map((label) => ({label, checked: label === 'Articles'})));
    });

    // The app's fault, stated in Rule 35: each agency picked after the first
    // since the page loaded draws its block under the ones already there, and
    // Crossref's empty required boxes then refuse a save of DataCite. Enabled
    // when the list shows the chosen agency's block alone.
    test.fixme('S12: DataCite picked after Crossref shows its block alone and saves (Rule 35: both blocks stand, and the save is refused)', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s12f', testInfo);
        const {manager} = await seedJournal(ojsApi, tag, {
            doiPrefix: PREFIX,
            plugins: {crossrefplugin: {enabled: true}, dataciteplugin: {enabled: true}},
        });
        const settings = new DoiSettings(await pageAs(asUser, manager), tag);
        await settings.goto('Registration');
        await settings.chooseAgency('Crossref');
        await expect(settings.registrationText('Crossref Settings')).toBeVisible();
        await settings.chooseAgency('DataCite');
        await expect(settings.registrationText('DataCite Settings')).toBeVisible();
        await expect(settings.registrationText('Crossref Settings')).toHaveCount(0);
        await settings.save(settings.registration);
    });

    test('S14: Crossref\'s requirements on a journal', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s14', testInfo);
        // The Masthead refuses its first "Save" without "Journal Initials"
        // and a "Country" (scenarios.md, `context.country`).
        const {manager, ada} = await seedJournal(ojsApi, tag, {
            context: {acronym: 'JPK', country: 'CA'},
            doiPrefix: PREFIX,
            doiCreationTime: 'never',
            ...CROSSREF,
            issues: [{...BACK, published: true}],
        });
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, IN_PRODUCTION);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const screen = new PublicationScreen(page, tag, {appContext});
        const row = dois.row(axolotl.id);

        // The notice; "Save" still "Saved" (Rule 37).
        await settings.goto('Registration');
        await expect(settings.registrationText('Crossref Settings')).toBeVisible();
        await expect(settings.registration).toContainText(TEXT.requirementsHeading);
        await expect(settings.registration).toContainText(TEXT.publisherMissing);
        await expect(settings.registration).toContainText(TEXT.issnMissing);
        await settings.save(settings.registration);

        // Control, and not configured: no "Deposit All", no "Export DOIs" or
        // "Deposit DOIs", no agency box (Rule 36).
        await dois.goto();
        await expect(dois.bulkActionsButton()).toBeVisible();
        await expect(dois.depositAllButton()).toHaveCount(0);
        await dois.openBulkActions();
        await expect(dois.bulkItem('Mark DOIs Registered')).toBeVisible();
        await expect(dois.bulkItem('Export DOIs')).toHaveCount(0);
        await expect(dois.bulkItem('Deposit DOIs')).toHaveCount(0);
        await dois.closeBulkActions();
        await dois.expand(row, axolotl.id);
        await expect(dois.editButton(row)).toBeVisible();
        await expect(dois.agencyPanel(row)).toHaveCount(0);

        // Nothing of it in the publish window, which lists no warning at all;
        // published, "Needs DOI" (Rules 5, 31, 39).
        await openTitlePage(screen, axolotl.id);
        await screen.pressPublishAndPickIssue(BACK_LABEL);
        await screen.expectConfirmation({
            sentence: `This will be published immediately in ${BACK_LABEL}. Are you sure you want to publish this?`,
            button: 'Publish',
        });
        await expect(screen.confirmationBody()).not.toContainText(/crossref|ISSN|DOI|publisher/i);
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');
        await dois.goto();
        await expect(dois.rowBadge(row)).toHaveText('Needs DOI');

        // "Publisher" and an ISSN saved: no notice; the page configured
        // (Rules 36, 37; Settings bullet 13).
        const masthead = await new SettingsPages(page, tag).openJournalTab('Masthead');
        await masthead.control('masthead-publisherInstitution-control').fill(PUBLISHER.publisherInstitution);
        await masthead.control('masthead-onlineIssn-control').fill(PUBLISHER.onlineIssn);
        await masthead.save();
        await settings.goto('Registration');
        await expect(settings.registrationText('Crossref Settings')).toBeVisible();
        await expect(settings.registration).not.toContainText(TEXT.requirementsHeading);
        await dois.goto();
        await expect(dois.depositAllButton()).toBeVisible();
        await dois.openBulkActions();
        await expect(dois.bulkItem('Export DOIs')).toBeVisible();
        await expect(dois.bulkItem('Deposit DOIs')).toBeVisible();
        await dois.closeBulkActions();

        // With a DOI: "Unregistered", its view ending with the Crossref box
        // (Rules 25, 30, 31).
        await runAccepted(dois, 'Assign DOIs', [axolotl.id], TEXT.assigned);
        await expect(dois.rowBadge(row)).toHaveText('Unregistered');
        await dois.expand(row, axolotl.id);
        await expect(dois.agencyName(row)).toHaveText('Crossref');
        await expect(dois.agencyButtons(row)).toHaveText(['Deposit DOI(s)']);
    });

    test('S15: no Crossmark on a journal', async ({browser, baseURL, asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s15', testInfo);
        const {manager, ada} = await seedJournal(ojsApi, tag, {doiPrefix: PREFIX, ...CROSSREF, ...PUBLISHER});
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);

        // The "Registration" tab: the block's five fields, "Depositor name"
        // with the saved name (the Control), and no "Crossmark" and no
        // "Update Policy DOI" (Fields; Rule 38).
        await settings.goto('Registration');
        await expect(settings.registrationText('Crossref Settings')).toBeVisible();
        await expect(settings.registration.getByRole('textbox', {name: /^Depositor name/})).toHaveValue(DEPOSITOR.depositorName);
        await expect(settings.registration.getByRole('textbox', {name: /^Depositor email/})).toHaveValue(DEPOSITOR.depositorEmail);
        await expect(settings.registration.getByLabel(/^Username/)).toBeVisible();
        await expect(settings.registration.getByLabel(/^Password/)).toBeVisible();
        await expect(settings.registration.getByRole('group', {name: /^Testing/}).getByRole('checkbox')).toBeVisible();
        await expect(settings.registration).not.toContainText(/crossmark/i);
        await expect(settings.registration).not.toContainText('Update Policy DOI');

        // The "Setup" tab: no "DOI Versioning", beside "DOI Format" (Fields).
        await settings.goto('Setup');
        await expect(settings.setup).toContainText('DOI Format');
        await expect(settings.setup).not.toContainText('DOI Versioning');

        // The article's page: its "DOI:" line (the Control), no Crossmark
        // button and no "Cited by" (Rules 42, 43).
        await dois.goto();
        await dois.expand(dois.row(axolotl.id), axolotl.id);
        const doi = await doiValue(dois.doiBox(dois.row(axolotl.id), ARTICLE));
        const reader = await readerPage(browser, baseURL);
        await expectReaderDoi(reader, tag, axolotl.id, doi);
        await expect(reader.locator('[class*="crossmark" i], [data-target="crossmark"], img[alt*="crossmark" i]')).toHaveCount(0);
        await expect(reader.locator('body')).not.toContainText(/crossmark|cited by/i);
        await reader.context().close();
    });

    test('S17: reviews carry no DOI', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s17', testInfo);
        const reviewer = `${tag}rv`;
        const {manager, ada} = await seedJournal(ojsApi, tag, {
            doiPrefix: PREFIX,
            enabledDoiTypes: ['publication', 'issue', 'representation'],
            issues: [{...BACK, published: true}],
            extra: [user(reviewer, 'Rhea', 'Reviewer', ['externalReviewer'])],
        });
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, {
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: reviewer, status: 'completed'}]}],
        });
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const screen = new PublicationScreen(page, tag, {appContext});
        const row = dois.row(axolotl.id);
        /** The expanded view is the "Article" row alone, holding a DOI. */
        const expectArticleAlone = async () => {
            await dois.expand(row, axolotl.id);
            await expect(dois.doiRows(row)).toHaveCount(1);
            expect(await dois.doiTypes(row)).toEqual([ARTICLE]);
            return doiValue(dois.doiBox(row, ARTICLE));
        };

        // The "Setup" tab: three kinds, all ticked, none for reviews (Fields;
        // Rule 7).
        await settings.goto('Setup');
        expect(await settings.kinds()).toEqual(KINDS.map((label) => ({label, checked: true})));

        // Control: before "Accept Submission" the list does not hold the
        // work (Rules 5, 15).
        await dois.goto();
        await expect(dois.emptyLine()).toBeVisible();
        await expect(row).toHaveCount(0);

        // The review read, the article accepted (Rules 5, 7, 17).
        const workflow = new ReviewWorkflowPage(page, tag);
        await workflow.gotoEditorial(axolotl.id);
        await workflow.expectPageTitle('Review (Round 1)');
        await confirmReview(page, await openReadReview(page, workflow.reviewerRow('Rhea Reviewer')));
        await (await decide(page, tag, axolotl.id, 'Accept Submission')).expectStage('Copyediting');
        await dois.goto();
        const doi = await expectArticleAlone();

        // Published into Vol. 1 No. 1 (2025): unchanged (Rule 7).
        await openTitlePage(screen, axolotl.id);
        await screen.publishInto(BACK_LABEL);
        await dois.goto();
        expect(await expectArticleAlone()).toBe(doi);

        // "Assign DOIs": unchanged (Rules 7, 25).
        await runAccepted(dois, 'Assign DOIs', [axolotl.id], TEXT.assigned);
        expect(await expectArticleAlone()).toBe(doi);
    });

    test('S18: issue DOIs, and an article scheduled under "Upon publication"', async ({browser, baseURL, asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(420_000);
        const tag = makeTag('s18', testInfo);
        const {manager, ada, response} = await seedJournal(ojsApi, tag, {
            doiPrefix: PREFIX,
            enabledDoiTypes: ['publication', 'issue', 'representation'],
            doiCreationTime: 'publication',
            issues: [NEXT],
        });
        const issueId = response.issues[0].id;
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, IN_PRODUCTION);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const screen = new PublicationScreen(page, tag, {appContext});
        const issues = new IssuesScreen(page, tag);
        const axRow = dois.row(axolotl.id);
        const issueRow = dois.row(issueId, 'issue');
        const openIssuesTab = async () => {
            await dois.goto();
            await dois.openTab('Issues');
        };

        // The "Issues" tab: the unpublished issue, its "Issue" row empty
        // (Rules 14, 15, 16, 17), which is the Control of Rule 8 too.
        await dois.goto();
        await expect(dois.tabs()).toHaveText(['Articles', 'Issues']);
        await dois.openTab('Issues');
        await expect(dois.tabHeading()).toHaveText('Issues');
        await expect(dois.listTitle()).toHaveText('Issue DOIs');
        await dois.expectListed([NEXT_LABEL]);
        await expect(dois.rowBadge(issueRow)).toHaveText('Unpublished');
        await dois.expand(issueRow, issueId);
        expect(await dois.doiTypes(issueRow)).toEqual(['Issue']);
        await expect(dois.doiBox(issueRow, 'Issue')).toHaveValue('');

        // "Assign DOIs" with no issue ticked: "0 item(s)", then the "Error"
        // window with "OK"; the issue still has no DOI (Rule 24).
        await expect(dois.rowCheckbox(issueRow)).not.toBeChecked();
        const assign = await dois.chooseBulkAction('Assign DOIs');
        await expect(assign).toContainText('0 item(s)');
        const refused = await dois.confirmAction(assign, 'Assign DOIs', {list: 'issues'});
        expect(refused.ok(), 'the assignment is refused').toBe(false);
        await expect(dois.errorDialog()).toContainText(TEXT.issuesNotFound);
        await expect(dois.errorDialog().getByRole('button')).toHaveText(['OK']);
        await dois.closeErrorDialog();
        await openIssuesTab();
        await dois.expand(issueRow, issueId);
        await expect(dois.doiBox(issueRow, 'Issue')).toHaveValue('');

        // Scheduled into the issue: the "Article" row, empty before, holds a
        // DOI (Rule 5).
        await dois.openTab('Articles');
        await dois.expand(axRow, axolotl.id);
        await expect(dois.doiBox(axRow, ARTICLE)).toHaveValue('');
        await openTitlePage(screen, axolotl.id);
        await screen.scheduleInto(NEXT_LABEL);
        await dois.goto();
        await dois.expand(axRow, axolotl.id);
        const articleDoi = await doiValue(dois.doiBox(axRow, ARTICLE));

        // "Publish Issue": the issue's DOI; the article keeps its own
        // (Rules 6a, 8, 31).
        await issues.publish(NEXT_LABEL);
        await openIssuesTab();
        await expect(dois.rowBadge(issueRow)).toHaveText('Unregistered');
        await dois.expand(issueRow, issueId);
        const issueDoi = await doiValue(dois.doiBox(issueRow, 'Issue'));
        await dois.openTab('Articles');
        await dois.expand(axRow, axolotl.id);
        await expect(dois.doiBox(axRow, ARTICLE)).toHaveValue(articleDoi);

        // The issue's page (Rule 43).
        const reader = await readerPage(browser, baseURL);
        await reader.goto(`/index.php/${tag}/issue/view/${issueId}`);
        await expect(reader.locator('.obj_issue_toc .pub_id.doi')).toContainText('DOI:');
        await expect(issueDoiLink(reader)).toHaveText(resolving(issueDoi));
        await expect(issueDoiLink(reader)).toHaveAttribute('href', resolving(issueDoi));
        await reader.context().close();

        // An issue at its creation: "Unpublished", no DOI (Rules 5, 15, 16).
        const admin = new IssuesAdmin(page, tag);
        await admin.goto('Future Issues');
        const {dialog, form} = await admin.openCreate();
        await form.volumeBox().fill('1');
        await form.numberBox().fill('3');
        await form.yearBox().fill('2027');
        await form.showBox('Title').uncheck();
        await form.save();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await openIssuesTab();
        const created = await rowByName(dois, LATER_LABEL);
        await expect(dois.rowBadge(created.row)).toHaveText('Unpublished');
        await dois.expand(created.row, created.id);
        expect(await dois.doiTypes(created.row)).toEqual(['Issue']);
        await expect(dois.doiBox(created.row, 'Issue')).toHaveValue('');

        // Search on the "Issues" tab (Rule 21).
        for (const phrase of ['2026', 'Vol. 1 No. 2', `${PREFIX}/`]) {
            await dois.search(phrase);
            await dois.expectListed([NEXT_LABEL]);
        }
        await dois.search('Vol');
        await expect(dois.emptyLine()).toContainText(TEXT.noItemsFound);
        await expect(dois.rows()).toHaveCount(0);
        await dois.clearSearch();
        await dois.expectListed([NEXT_LABEL, LATER_LABEL]);

        // A galley of a new version, scheduled: the view still shows version
        // 1 (Rules 5, 17).
        await createVersion(screen, axolotl.id);
        await screen.selectPage('Galleys');
        await addGalley(new GalleyManager(page, screen), {label: PDF, component: 'Article Text', file: ARTICLE_PDF, name: 'article.pdf'});
        await screen.openIssuePage();
        await screen.assignIssueOnPage('Change Issue', LATER_LABEL);
        await screen.pressPublishDirect('Publish');
        await screen.confirmPublishing('Schedule For Publication');
        await screen.expectPublicationStatus('Scheduled');
        await dois.goto();
        await dois.expand(axRow, axolotl.id);
        await expect(dois.doiRows(axRow)).toHaveCount(1);
        expect(await dois.doiTypes(axRow)).toEqual([ARTICLE]);

        // Its issue published: a "PDF" row with a DOI, the article's own kept
        // (Rules 5, 11, 17).
        await issues.publish(LATER_LABEL);
        await dois.goto();
        await dois.expand(axRow, axolotl.id);
        await expect(dois.doiRows(axRow)).toHaveCount(2);
        expect(await dois.doiTypes(axRow)).toEqual([ARTICLE, PDF]);
        await expect(dois.doiBox(axRow, PDF)).toHaveValue(MADE);
        await expect(dois.doiBox(axRow, ARTICLE)).toHaveValue(articleDoi);

        // "Unpublish Issue" on a registered issue, then published again
        // (Rules 16, 26, 32).
        await dois.openTab('Issues');
        await runAccepted(dois, 'Mark DOIs Registered', [issueId], TEXT.markedRegistered, {type: 'issue', list: 'issues'});
        await expect(dois.rowBadge(issueRow)).toHaveText('Registered');
        await issues.unpublish(NEXT_LABEL);
        await openIssuesTab();
        await expect(dois.rowBadge(issueRow)).toHaveText('Unpublished');
        await issues.publish(NEXT_LABEL);
        await openIssuesTab();
        await expect(dois.rowBadge(issueRow)).toHaveText('Needs Sync');
    });

    test('S20: no DOI for what is added, until the publish', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s20', testInfo);
        const {manager, ada} = await seedJournal(ojsApi, tag, {
            doiPrefix: PREFIX,
            enabledDoiTypes: ['publication', 'representation'],
            issues: [{...BACK, published: true}],
        });
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, IN_PRODUCTION);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const screen = new PublicationScreen(page, tag, {appContext});
        const row = dois.row(axolotl.id);

        // The given's issue: an unpublished article's has no seed key. Given
        // here, its "Save" logs its own line before the log is first read.
        await screen.gotoEditorial(axolotl.id);
        await screen.openIssuePage();
        await screen.assignIssueOnPage('Assign to Issue', BACK_LABEL);

        // Control: before the galley, the "Article" row alone, holding the
        // DOI made at the stage move (Rule 5).
        await dois.goto();
        await dois.expand(row, axolotl.id);
        expect(await dois.doiTypes(row)).toEqual([ARTICLE]);
        const articleDoi = await doiValue(dois.doiBox(row, ARTICLE));

        // A galley added: a "PDF" row, its box empty (Rules 5, 17).
        const galleys = new GalleyManager(page, screen);
        await galleys.open(axolotl.id);
        await addGalley(galleys, {label: PDF, component: 'Article Text', file: ARTICLE_PDF, name: 'article.pdf'});
        await dois.goto();
        await dois.expand(row, axolotl.id);
        await expect(dois.doiRows(row)).toHaveCount(2);
        expect(await dois.doiTypes(row)).toEqual([ARTICLE, PDF]);
        await expect(dois.doiBox(row, PDF)).toHaveValue('');
        await expect(dois.doiBox(row, ARTICLE)).toHaveValue(articleDoi);

        // Published: the empty row holds a made DOI, the "Article" row the
        // one it had (Rules 5, 6a).
        const before = await historyOf(screen, axolotl.id);
        await publishAssigned(screen, axolotl.id, 'Schedule For Publication');
        await dois.goto();
        await dois.expand(row, axolotl.id);
        await expect(dois.doiBox(row, PDF)).toHaveValue(MADE);
        await expect(dois.doiBox(row, ARTICLE)).toHaveValue(articleDoi);

        // The Activity Log: the publish's own line and no "Submission
        // metadata updated" (Side effects).
        const {gained} = linesGained(before, await historyOf(screen, axolotl.id));
        expect(gained).toContainEqual({user: 'Mona Manager', event: PUBLISHED_EVENT});
        expect(gained.filter((l) => l.event === METADATA_EVENT)).toEqual([]);
    });

    test('S21: a declined submission\'s DOI', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s21', testInfo);
        const {manager, ada, mary} = await seedJournal(ojsApi, tag, {doiPrefix: PREFIX});
        const accepted = {decisions: ['sendExternalReview', 'accept']};
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, accepted);
        const tardigrade = await seedWork(ojsApi, tag, 'ta', mary, TARDIGRADE, accepted);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const doiOf = async (work) => {
            await dois.expand(dois.row(work.id), work.id);
            return doiValue(dois.doiBox(dois.row(work.id), ARTICLE));
        };

        // Before: both listed, each with a DOI (Rules 5, 15).
        await dois.goto();
        await dois.expectListed([AXOLOTL, TARDIGRADE]);
        const axDoi = await doiOf(axolotl);
        const taDoi = await doiOf(tardigrade);
        /** The work sent back is not listed; the other is, with its DOI: the Control (Rule 15). */
        const expectOtherAlone = async () => {
            await dois.goto();
            await dois.expectListed([TARDIGRADE]);
            await expect(dois.row(axolotl.id)).toHaveCount(0);
            expect(await doiOf(tardigrade)).toBe(taDoi);
        };

        // "Cancel Copyediting": back at Review, no longer listed (Rule 15).
        await (await decide(page, tag, axolotl.id, 'Cancel Copyediting')).expectStage(/^Review/);
        await expectOtherAlone();

        // "Decline Submission", then "Revert Decline": still not listed
        // (Rules 5, 15).
        await (await decide(page, tag, axolotl.id, 'Decline Submission')).expectStage('Declined');
        await expectOtherAlone();
        await (await decide(page, tag, axolotl.id, 'Revert Decline')).expectStage(/^Review/);
        await expectOtherAlone();

        // "Accept Submission": listed again with the DOI it had (Rules 5, 15).
        await (await decide(page, tag, axolotl.id, 'Accept Submission')).expectStage('Copyediting');
        await dois.goto();
        await dois.expectListed([AXOLOTL, TARDIGRADE]);
        expect(await doiOf(axolotl)).toBe(axDoi);
        expect(await doiOf(tardigrade)).toBe(taDoi);
    });

    test('S22: deposits of a work with two versions, and what a Crossref file holds', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s22', testInfo);
        const {manager, ada, mary, response} = await seedJournal(ojsApi, tag, {
            context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
            doiPrefix: PREFIX,
            enabledDoiTypes: ['publication', 'issue'],
            ...CROSSREF,
            ...PUBLISHER,
            issues: [{...BACK, published: true, datePublished: '2025-03-15'}],
        });
        const issueId = response.issues[0].id;
        const inIssue = {published: true, issue: BACK};
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, inIssue);
        // As the "Title" and "Subtitle" boxes store them (footnote sc).
        const tardigrade = await seedWork(
            ojsApi,
            tag,
            'ta',
            mary,
            {en: 'Tardigrade <i>desiccation</i>', fr_CA: 'Dessiccation des tardigrades'},
            {...inIssue, subtitle: {en: 'rocks &amp; sand'}}
        );
        // As the "Abstract" box stores it, a line break between blocks.
        const rotifer = await seedWork(ojsApi, tag, 'ro', ada, 'Rotifer <em>dormancy</em> and <strong>revival</strong>', {
            ...inIssue,
            subtitle: '<i>a life on hold</i>',
            abstract: {
                en:
                    '<p>Rotifers dry out <em>slowly</em> and keep their <strong>DNA</strong> whole.</p>\n' +
                    '<p>They need 10<sup>3</sup> times less O<sub>2</sub>, dormant for years.</p>\n' +
                    '<ul>\n<li>drying</li>\n<li>rehydration</li>\n</ul>',
                fr_CA: '<p>Les rotifères sèchent lentement.</p>',
            },
        });
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const screen = new PublicationScreen(page, tag, {appContext});
        const axRow = dois.row(axolotl.id);
        const taRow = dois.row(tardigrade.id);
        const roRow = dois.row(rotifer.id);
        const articleDoi = async (row, id) => {
            await dois.expand(row, id);
            return doiValue(dois.doiBox(row, ARTICLE));
        };
        const fileOf = (id) => doiFile({contextPath: tag, submissionIds: id});

        await dois.goto();
        const axDoi = await articleDoi(axRow, axolotl.id);
        const taDoi = await articleDoi(taRow, tardigrade.id);
        const roDoi = await articleDoi(roRow, rotifer.id);

        // A version not yet published: version 1's DOI still (Rules 12, 17).
        await createVersion(screen, axolotl.id);
        await dois.goto();
        expect(await articleDoi(axRow, axolotl.id)).toBe(axDoi);

        // "Deposit DOIs" while version 2 waits (Rules 29, 31).
        await runAccepted(dois, 'Deposit DOIs', [axolotl.id], TEXT.depositQueued);
        await expect(dois.rowBadge(axRow)).toHaveText('Submitted');

        // Version 2 published after the deposit: "Needs Sync", no longer
        // "Submitted" (the Control; Rules 5, 11, 32).
        await publishAssigned(screen, axolotl.id);
        await dois.goto();
        await expect(dois.rowBadge(axRow)).toHaveText('Needs Sync');

        // Two published versions: the DOI kept, "Unregistered" (Rules 11, 31).
        await createVersion(screen, tardigrade.id);
        await publishAssigned(screen, tardigrade.id);
        await dois.goto();
        expect(await articleDoi(taRow, tardigrade.id)).toBe(taDoi);
        await expect(dois.rowBadge(taRow)).toHaveText('Unregistered');

        // "Deposit All": all three "Submitted" (Rule 29a).
        await depositAll(dois);
        for (const row of [axRow, taRow, roRow]) await expect(dois.rowBadge(row)).toHaveText('Submitted');

        // A file's records and titles: one record, the article's DOI and
        // address with no version in it, both languages' titles with the
        // English subtitle (Rules 29b, 33b).
        const file = fileOf(tardigrade.id);
        const records = crossrefRecords(file);
        expect(records).toHaveLength(1);
        expect(records[0].element).toBe('journal_article');
        expect(records[0].doi).toBe(taDoi);
        expect(records[0].resource).toMatch(articleAddress(tag, tardigrade.id));
        const subtitle = 'rocks &amp; sand';
        expect(records[0].titles).toHaveLength(2);
        expect(records[0].titles).toEqual(
            expect.arrayContaining([
                {title: 'Tardigrade <i>desiccation</i>', subtitle},
                {title: 'Dessiccation des tardigrades', subtitle},
            ])
        );
        expect(file).not.toContain('&amp;amp;');
        expect(file).not.toContain('&lt;i&gt;');

        // The article's issue in the file, "Issues" unticked (Rule 29b).
        await dois.openTab('Issues');
        const issueRow = dois.row(issueId, 'issue');
        await dois.expand(issueRow, issueId);
        const issueDoi = await doiValue(dois.doiBox(issueRow, 'Issue'));
        await settings.goto('Setup');
        await settings.kindBox('Issues').uncheck();
        await settings.save(settings.setup);
        const issue = crossrefIssue(fileOf(tardigrade.id));
        expect(issue).toMatchObject({volume: '1', number: '1', doi: issueDoi});
        expect(Object.values(issue?.published || {}).map(Number)).toEqual([2025, 3, 15]);
        expect(issue?.resource).toMatch(new RegExp(`/index\\.php/${tag}(/en)?/issue/view/${issueId}$`));

        // An abstract and a formatted title in the file (Rule 29b).
        const rotiferRecords = crossrefRecords(fileOf(rotifer.id));
        expect(rotiferRecords).toHaveLength(1);
        const [record] = rotiferRecords;
        expect(record.doi).toBe(roDoi);
        expect(record.titles).toEqual([
            {title: 'Rotifer <em>dormancy</em> and <strong>revival</strong>', subtitle: '<i>a life on hold</i>'},
        ]);
        expect(record.abstracts.map((a) => a.lang).sort()).toEqual(['en', 'fr-CA']);
        const paragraphOf = (lang) => {
            const paragraphs = record.abstracts.find((a) => a.lang === lang)?.paragraphs || [];
            expect(paragraphs, `one paragraph in ${lang}`).toHaveLength(1);
            return paragraphs[0].replace(/\s+/g, ' ').trim();
        };
        expect(paragraphOf('en')).toBe(
            'Rotifers dry out slowly and keep their DNA whole. They need 103 times less O2, dormant for years. drying rehydration'
        );
        expect(paragraphOf('fr-CA')).toBe('Les rotifères sèchent lentement.');
    });

    // The app's fault, stated in Rule 29b: a line break (Shift+Enter) is
    // dropped from an abstract with nothing in its place, so the words on
    // either side run together in the Crossref file. Enabled when they stay
    // apart.
    test.fixme('S22: a line break in an abstract keeps its words apart in the Crossref file (Rule 29b: they are joined)', async ({ojsApi}, testInfo) => {
        const tag = makeTag('s22f', testInfo);
        const {ada} = await seedJournal(ojsApi, tag, {doiPrefix: PREFIX, ...CROSSREF, ...PUBLISHER});
        const rotifer = await seedWork(ojsApi, tag, 'ro', ada, 'Rotifer dormancy', {
            published: true,
            abstract: '<p>Second one, line one<br>line two</p>',
        });
        const [record] = crossrefRecords(doiFile({contextPath: tag, submissionIds: rotifer.id}));
        expect(record.abstracts).toHaveLength(1);
        expect(record.abstracts[0].paragraphs.join(' ')).toMatch(/Second one, line one\s+line two/);
    });

    test('S23: a reviewed article with Crossref: no review deposited', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s23', testInfo);
        const reviewer = `${tag}rv`;
        const {manager, ada, mary} = await seedJournal(ojsApi, tag, {
            doiPrefix: PREFIX,
            ...CROSSREF,
            ...PUBLISHER,
            extra: [user(reviewer, 'Rhea', 'Reviewer', ['externalReviewer'])],
        });
        const reviewed = {
            decisions: ['sendExternalReview', 'accept'],
            reviewRounds: [{reviewers: [{username: reviewer, status: 'completed'}]}],
            published: true,
        };
        const axolotl = await seedWork(ojsApi, tag, 'ax', ada, AXOLOTL, reviewed);
        const tardigrade = await seedWork(ojsApi, tag, 'ta', mary, TARDIGRADE, reviewed);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        /** The work's badge, and its expanded view the "Article" row alone (Rules 7, 31); returns its DOI. */
        const expectWork = async (work, badge) => {
            const row = dois.row(work.id);
            await expect(dois.rowBadge(row)).toHaveText(badge);
            await dois.expand(row, work.id);
            await expect(dois.doiRows(row)).toHaveCount(1);
            expect(await dois.doiTypes(row)).toEqual([ARTICLE]);
            return doiValue(dois.doiBox(row, ARTICLE));
        };

        // No row for a review (Rules 7, 31).
        await dois.goto();
        const axDoi = await expectWork(axolotl, 'Unregistered');
        await expectWork(tardigrade, 'Unregistered');

        // An article registered by hand (Rule 26).
        await runAccepted(dois, 'Mark DOIs Registered', [tardigrade.id], TEXT.markedRegistered);
        await expectWork(tardigrade, 'Registered');

        // "Deposit All": "Submitted" beside a kept "Registered"; still the
        // "Article" row alone (Rules 7, 29a).
        await depositAll(dois);
        await expectWork(axolotl, 'Submitted');
        await expectWork(tardigrade, 'Registered');

        // The Crossref file: one record, the article's (the Control: its
        // DOI), and nothing of its review (Rules 7, 29b).
        const file = doiFile({contextPath: tag, submissionIds: axolotl.id});
        const records = crossrefRecords(file);
        expect(records.map(({element, doi}) => ({element, doi}))).toEqual([{element: 'journal_article', doi: axDoi}]);
        expect(file.match(/<doi_data>/g)?.length, 'one item with a DOI and an address').toBe(1);
        expect(file).not.toMatch(/peer_review|review_date|Rhea|Reviewer/i);
    });
});
