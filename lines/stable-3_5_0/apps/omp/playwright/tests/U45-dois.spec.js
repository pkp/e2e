// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U45-dois.spec.js
 *
 * DOIs — the OMP suite of stable-3_5_0, one test per canonical scenario the
 * spec runs on a press (S1 to S10, S20 and S21 common, S19 {OMP}; S11 is the
 * preprint server's, S12 to S18, S22 and S23 the journal's and the preprint
 * server's), in the press's own words: the Press Manager, a monograph, the
 * "Monographs" tab and its "Monograph" row, the catalog book page, the
 * "Publish" button whose window is titled "Schedule For Publication". The
 * journal's and the preprint server's bullets inside the common scenarios
 * (galley rows, issues, the "Issues" filter box, S8's issue pattern) are not
 * run here; the press's own ride in them: the chapter, format and file rows
 * of S4, S5, S7, S9, S10 and S20, with the book page's and the chapter
 * page's DOI lines (Rules 45 to 54). Everything runs in the parallel `omp`
 * project: the DOI settings are per scratch press.
 * Spec: lines/stable-3_5_0/docs/specs/U45-dois.md
 *
 * Deliberately NOT covered (register IDs; a 🐞 is never asserted as the
 * contract, a ❓ is parked, not a gap; the spec's Coverage section is the
 * record of everything else left out): A1, A2, A3 (S7 reads the notice and
 * the box back to empty, never the missing reason), A7, A8, A9, A10, A12,
 * A14 (S9 reads the question's first words, not its "stale"), A21, A22,
 * A24, A32, A34 to A37, OMP1, OMP2, OMP5. The OJS and OPS entries are the
 * journal's and the preprint server's.
 *
 * Reading a status: a book has one badge, on its row, and no row of its
 * expanded view shows one (Rule 31), so a chapter's or a format's status is
 * read by ticking its kind alone on "Setup" and reading the book's badge
 * (S9). The side menu's "DOIs" follows a saved "Setup" at the next page load.
 *
 * Seeding: scenario endpoints only; publicknowledge is read, never changed
 * (S1). Every other scenario seeds its own scratch press with throwaway
 * accounts (the username twice as password), as footnote sc says. What no
 * key makes is done on screen: the publishes and unpublishes a scenario
 * names, second versions, S5's future date, the decisions of S4, S9 and S21,
 * the chapters and formats added in S4, S5, S10 and S20. A DOI typed by hand
 * carries the run's tag after the spec's example value
 * ("10.1234/e2e-a1-{tag}"): a typed DOI must be unused on the whole install
 * (Rule 9), and the fleet's database outlives a run.
 *
 * Every absence is read settled (the list's own fetch, the action's
 * answer, the page's own heading) and paired with a positive control
 * taken the same way (M4, M6); the mail catcher's silence is bounded by a
 * password-reset message sent to the press's own manager after the
 * actions (A8). Waits are web-first or bounded by the screen's own answer
 * (A5).
 */
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ActivityLogWindow, linesGained} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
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
    readerDoiItem,
    readerDoiLink,
    readerFormatDoiLinks,
    readerFormatDoiLabel,
} = require('../../../../shared/playwright/pages/DoisPages.js');
const {openEditorial, decisionButton, walkDecisionWizard, stageLabel} = require('../pages/ReviewStagePages.js');
const {ChaptersPage} = require('../pages/ChapterPages.js');
const {PublicationFormatsPage} = require('../pages/PublicationFormatPages.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');
const {MonographLandingPage} = require('../pages/MonographLandingPages.js');

const PRESS = 'publicknowledge';
const PREFIX = '10.1234';
const MADE = defaultDoiPattern(PREFIX);
const MONOGRAPH = 'Monograph';
const TIDES = 'Tides';
const HARBOURS = 'Harbours';
const SHOALS = 'Shoals';
const FORMAT_PDF = 'Format / PDF';
const FORMAT_EPUB = 'Format / EPUB';
const FILE_ROW = 'PDF / article.pdf';
const EPUB_FILE_ROW = 'EPUB / article.pdf';
const ARTICLE_PDF = path.join(__dirname, '../fixtures/files/article.pdf');
/** "Monographs", "Chapters" and "Publication Formats" ticked (scenarios 5, 7 and 9). */
const BOOK_KINDS = ['publication', 'chapter', 'representation'];
/** The four kinds ticked (scenarios 4, 10 and 20). */
const ALL_KINDS = [...BOOK_KINDS, 'file'];
/** The chapter "Tides" with its "Chapter Page" ticked. */
const TIDES_SEED = {title: TIDES, page: true};
/** The format "PDF" with a file, approved and available. */
const PDF_SEED = {name: 'PDF', file: 'article.pdf'};
const AXOLOTL = 'Axolotl limb memory';
const TARDIGRADE = 'Tardigrade desiccation';
const CORAL = 'Coral spawning';
const KINDS = ['Monographs', 'Chapters', 'Publication Formats', 'Files'];
const PATTERN_BOXES = ['Submissions', 'Chapters', 'Publication Formats', 'Files'];
const ENABLE_SENTENCE = 'Allow Digital Object Identifiers (DOIs) to be assigned to work published by this press.';
const COPYEDIT = 'Upon reaching the copyediting stage';
const PUBLICATION = 'Upon publication';
const NEVER = 'Never';
const METADATA_EVENT = 'Submission metadata updated';
const PUBLISHED_EVENT = 'The submission was published.';
const TO_PRODUCTION = ['skipExternalReview', 'sendToProduction'];
const MARK_ACTIONS = ['Mark DOIs Registered', 'Mark DOIs Unregistered', 'Mark DOIs Needs Sync', 'Assign DOIs'];

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u45${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/**
 * Seed a scratch press with a throwaway Press Manager ("Mona Manager") and
 * the Authors "Ada Lovelace" and "Mary Anning", plus `extra` accounts; the
 * other keys go to the context scenario as given.
 */
async function seedPress(ompApi, tag, {extra = [], ...keys} = {}) {
    const users = [
        user(`${tag}mg`, 'Mona', 'Manager', ['manager']),
        user(`${tag}al`, 'Ada', 'Lovelace', ['author']),
        user(`${tag}ma`, 'Mary', 'Anning', ['author']),
        ...extra,
    ];
    await ompApi.createContext({tag, users, ...keys});
    return {manager: `${tag}mg`, ada: `${tag}al`, mary: `${tag}ma`};
}

/** Seed a monograph on the scratch press `tag`. */
async function seedBook(ompApi, tag, key, submitter, title, rest = {}) {
    return ompApi.createSubmission({tag: `${tag}${key}`, context: tag, submitter, title, ...rest});
}

/** A page as `username`, every browser dialog accepted, the top-right notices recorded. */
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

/** The "https://doi.org/{doi}" address a reader page shows. */
const resolving = (doi) => `https://doi.org/${doi}`;

/** Read a DOI box's value once it holds one matching `pattern`. */
async function doiValue(box, pattern = MADE) {
    await expect(box).toHaveValue(pattern, {timeout: 30_000});
    return box.inputValue();
}

/** The list shown holds exactly the books of these titles, in any order. */
async function expectListed(dois, titles) {
    const wanted = [...titles].sort();
    await expect
        .poll(async () => (await dois.rowNames()).map((name) => name.replace(/^.* — /, '')).sort(), {timeout: 30_000})
        .toEqual(wanted);
}

/** Press a filter and wait until it is marked chosen, or lifted. */
async function chooseFilter(dois, name) {
    await dois.pressFilter(name);
    await expect(dois.clearFilterButton(name)).toBeVisible();
}
async function liftFilter(dois, name) {
    await dois.pressFilter(name);
    await expect(dois.clearFilterButton(name)).toHaveCount(0);
}

/** As the Press Manager on "Setup": exactly these kinds ticked under "Items with DOIs", saved. */
async function tickKinds(settings, labels) {
    await settings.goto('Setup');
    for (const label of KINDS) {
        await settings.kindBox(label).setChecked(labels.includes(label));
    }
    await settings.save(settings.setup);
    expect(await settings.kinds()).toEqual(KINDS.map((label) => ({label, checked: labels.includes(label)})));
}

/**
 * The catalog book page signed out (a version's page with `version`): its
 * "DOI:" line reads `doi`, or (null) it has none, the page's title heading
 * being the positive control either way.
 */
async function expectBookDoi(reader, tag, submissionId, title, doi, {version} = {}) {
    const suffix = version === undefined ? '' : `/version/${version}`;
    const response = await reader.goto(`/index.php/${tag}/catalog/book/${submissionId}${suffix}`);
    expect(response?.status(), 'the book page answers').toBe(200);
    await expect(reader.locator('h1.title')).toHaveText(new RegExp(`^\\s*${title}\\s*$`));
    if (doi === null) {
        await expect(readerDoiItem(reader)).toHaveCount(0);
        return;
    }
    await expect(readerDoiItem(reader)).toHaveCount(1);
    await expect(readerDoiItem(reader).locator('.label')).toHaveText(/^\s*DOI:\s*$/);
    await expect(readerDoiLink(reader)).toHaveText(resolving(doi));
    await expect(readerDoiLink(reader)).toHaveAttribute('href', resolving(doi));
}

/**
 * The book page signed out (a version's page with `version`): the table of
 * contents' entry `chapter` shows a DOI line linking `doi`, or (null) it is
 * there without one (Rule 54).
 */
async function expectTocDoi(reader, tag, submissionId, chapter, doi, {version} = {}) {
    const book = new MonographLandingPage(reader, tag);
    await book.goto(submissionId, version === undefined ? {} : {version});
    await expect(book.tocEntry(chapter)).toHaveCount(1);
    if (doi === null) {
        await expect(book.tocDoi(chapter)).toHaveCount(0);
        return book;
    }
    const link = book.tocDoi(chapter).locator('a');
    await expect(link).toHaveText(resolving(doi));
    await expect(link).toHaveAttribute('href', resolving(doi));
    return book;
}

/** Open the book's newest version on the workflow's "Title & Abstract" (its publishing controls on top). */
async function openVersion(page, tag, submissionId) {
    const screen = new PublishScreen(page, tag);
    await screen.gotoEditorial(submissionId);
    await screen.selectPage('Title & Abstract');
    await screen.expectVersionLoaded();
    return screen;
}

/** Publish the book's newest version. */
async function publishBook(page, tag, submissionId) {
    await (await openVersion(page, tag, submissionId)).publish();
}

/** Unpublish the book's one published version. */
async function unpublishBook(page, tag, submissionId) {
    const screen = await openVersion(page, tag, submissionId);
    await screen.takeBack('Unpublish');
    await screen.expectPublicationStatus('Unscheduled');
}

/** "Create New Version" on the published book; the workflow then shows version `number`. */
async function createVersion(page, tag, submissionId, number) {
    const screen = await openVersion(page, tag, submissionId);
    await screen.createNewVersion();
    const opened = await openVersion(page, tag, submissionId);
    await opened.expectVersion(number);
    await opened.expectPublicationStatus('Unpublished');
}

/** The book's "Chapters" page (its newest version's). */
async function openChapters(page, tag, submissionId) {
    const chapters = new ChaptersPage(page, tag);
    await chapters.gotoEditorial(submissionId);
    return chapters;
}

/** Add the publication format `name` on the book's newest version, with a file when `file` is given. */
async function addFormat(page, tag, submissionId, name, file = null) {
    const formats = new PublicationFormatsPage(page, tag);
    await formats.frame.gotoEditorial(submissionId);
    await formats.openFromMenu();
    const add = await formats.openAdd();
    await add.typeName(name);
    await add.ok();
    await expect(formats.formatRow(name)).toHaveCount(1, {timeout: 30_000});
    if (file) await formats.uploadWithChangeFile(name, file);
}

/** The Activity Log's lines, read on the work's workflow and the window closed. */
async function activityLines(page, tag, submissionId) {
    const frame = new WorkflowPage(page, tag);
    await frame.gotoEditorial(submissionId);
    const log = new ActivityLogWindow(page, frame);
    await log.open();
    const lines = await log.historyLines();
    await log.close();
    return lines;
}

/**
 * The Activity Log has gained exactly `count` "Submission metadata updated"
 * since `before`, each under the Press Manager's name; returns the new read.
 */
async function expectMetadataLines(page, tag, submissionId, before, count) {
    const after = await activityLines(page, tag, submissionId);
    const {gained, lost} = linesGained(before, after);
    expect(lost, 'the log keeps its lines').toEqual([]);
    expect(gained.filter((l) => l.event === METADATA_EVENT)).toEqual(
        Array.from({length: count}, () => ({user: 'Mona Manager', event: METADATA_EVENT}))
    );
    return after;
}

/** The Activity Log has gained no line at all since `before`. */
async function expectNoNewLines(page, tag, submissionId, before, what) {
    const after = await activityLines(page, tag, submissionId);
    expect(linesGained(before, after), what).toEqual({gained: [], lost: []});
}

/**
 * Record a decision on the work's workflow: the stage label reads `stage`,
 * the button `button` opens its page, headed with its name, and the page is
 * walked to its completion; the stage label then reads `landing`.
 */
async function recordDecision(page, tag, submissionId, stage, button, landing) {
    const modal = await openEditorial(page, tag, submissionId);
    await expect(stageLabel(modal)).toHaveText(stage, {timeout: 30_000});
    await decisionButton(modal, button).click();
    await expect(page.getByRole('heading', {level: 1, name: new RegExp(button)})).toBeVisible({timeout: 30_000});
    await walkDecisionWizard(page);
    await expect(stageLabel(await openEditorial(page, tag, submissionId))).toHaveText(landing, {timeout: 30_000});
}

/**
 * The mail catcher's silence about the DOIs, bounded by a positive control:
 * a password reset for the press's own manager, asked on the press's
 * "Forgot your password?" page after the actions (A8). The manager's inbox
 * then holds that one message and nothing else, the inbox of the Author
 * `silent` none, and that of `versioned`, whose book "Create New Version" was
 * pressed on, the one message that press sends about `title`.
 */
async function expectNoDoiMail(browser, baseURL, pkpMail, tag, {manager, silent, versioned, title}) {
    const visitor = await readerPage(browser, baseURL);
    await visitor.goto(`/index.php/${tag}/login/lostPassword`);
    await visitor.locator('form#lostPasswordForm input#email').fill(mailOf(manager));
    await visitor.locator('form#lostPasswordForm').getByRole('button', {name: 'Reset Password'}).click();
    await pkpMail.find({to: mailOf(manager), subject: 'Password Reset Confirmation'});
    expect(await pkpMail.count({to: mailOf(manager)}), 'the manager received the control alone').toBe(1);
    expect(await pkpMail.count({to: mailOf(silent)}), 'no mail to the Author of the assigned book').toBe(0);
    await pkpMail.find({to: mailOf(versioned), subject: 'A new version was created', contains: title});
    expect(await pkpMail.count({to: mailOf(versioned)}), 'the new version\'s message alone').toBe(1);
    await visitor.context().close();
}

test.describe('DOIs', () => {
    test('S1: who opens the DOIs page, on a press without a prefix', async ({browser, baseURL, asUser}) => {
        test.setTimeout(240_000);
        const manager = await pageAs(asUser, 'manager.maya');
        const dois = new DoisPage(manager, PRESS);

        // The Press Manager's DOIs page, from the side menu: headed "DOIs",
        // under the prefix warning; "Bulk Actions" offers no "Assign DOIs"
        // while it offers "Mark DOIs Registered" (Rules 2, 24).
        await manager.goto(`/index.php/${PRESS}/user/profile`);
        await expectSideMenu(manager);
        await expect(sideMenuEntry(manager, 'DOIs')).toHaveCount(1);
        await openDoisFromSideMenu(manager);
        await expect(manager).toHaveURL(new RegExp(`/index\\.php/${PRESS}(/en)?/dois`));
        await expect(dois.heading()).toBeVisible();
        await expect(dois.prefixWarning()).toHaveText(TEXT.prefixWarning, {useInnerText: true});
        await dois.expectListSettled();
        await dois.openBulkActions();
        await expect(dois.bulkItem('Mark DOIs Registered')).toBeVisible();
        await expect(dois.bulkItem('Assign DOIs')).toHaveCount(0);
        await dois.closeBulkActions();

        // "Add DOI prefix": Settings › Distribution › "DOIs" with the box and
        // "Monographs" ticked and "DOI Prefix" empty (Rule 2); left unsaved.
        const settings = new DoiSettings(manager, PRESS);
        await dois.addPrefixLink().click();
        await expect(manager).toHaveURL(/\/management\/settings\/distribution#dois/);
        await settings.openSideTab('Setup');
        await expect(settings.enableBox()).toBeChecked();
        await expect(settings.kindBox('Monographs')).toBeChecked();
        await expect(settings.prefixBox()).toHaveValue('');

        // The Editor: "DOIs" in the side menu; the page with "Bulk Actions"
        // and "Filters" (Actors row 2).
        const editor = await pageAs(asUser, 'editor.diana');
        await editor.goto(`/index.php/${PRESS}/user/profile`);
        await expectSideMenu(editor);
        await expect(sideMenuEntry(editor, 'DOIs')).toHaveCount(1);
        const editorDois = new DoisPage(editor, PRESS);
        await editorDois.goto();
        await expect(editorDois.bulkActionsButton()).toBeVisible();
        await expect(editorDois.filtersHeading()).toBeVisible();

        // Series Editor, Author, Reader: no "DOIs" in the side menu (its
        // other entries on screen), and the address answers the
        // access-denied page (Actors row 2).
        for (const [username, entry] of [
            ['sectioneditor.ana', 'Editor Dashboard'],
            ['author.alex', 'My Submissions as Author'],
            ['reader.rosa', 'New Submission'],
        ]) {
            const page = await pageAs(asUser, username);
            await page.goto(`/index.php/${PRESS}/user/profile`);
            await expectSideMenu(page);
            await expect(sideMenuEntry(page, entry), username).toHaveCount(1);
            await expect(sideMenuEntry(page, 'DOIs'), username).toHaveCount(0);
            await new DoisPage(page, PRESS).gotoExpectingDenied(TEXT.roleDenied);
        }

        // Signed out: the Login page (Actors row 2).
        const visitor = await readerPage(browser, baseURL);
        await new DoisPage(visitor, PRESS).gotoExpectingLogin();
        await visitor.context().close();

        // Control: the Press Manager again: the page opens (Actors row 2).
        await dois.goto();
        await expect(dois.heading()).toBeVisible();
        await expect(dois.listTitle()).toHaveText('Monograph DOIs');
    });

    test('S2: save a DOI prefix', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s2', testInfo);
        const {manager} = await seedPress(ompApi, tag, {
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

        // The "Setup" tab as it arrives; a press's has no "DOI Versioning"
        // beside its "DOI Format" (Fields).
        await settings.goto('Setup');
        await expect(settings.enableBox()).toBeChecked();
        await expect(settings.enableBox()).toHaveAccessibleName(ENABLE_SENTENCE);
        expect(await settings.kinds()).toEqual(KINDS.map((label, i) => ({label, checked: i === 0})));
        await expect(settings.prefixBox()).toHaveValue('');
        expect(await settings.creationTimeShown()).toBe(COPYEDIT);
        expect(await settings.creationTimeOptions()).toEqual([COPYEDIT, PUBLICATION, NEVER]);
        await expect(settings.formatRadio('Default - Automatically generates a unique eight-character suffix')).toBeChecked();
        await expect(settings.formatRadio('None')).not.toBeChecked();
        await expect(settings.setup).toContainText('DOI Format');
        await expect(settings.versioningGroup()).toHaveCount(0);
        await expect(settings.setup).not.toContainText('DOI Versioning');

        // No prefix: "Upon publication", "Save": refused under "DOI Prefix"
        // (Rule 3), and nothing saved: opened again, the list is back on
        // "Upon reaching the copyediting stage".
        await settings.creationTimeSelect().selectOption({label: PUBLICATION});
        await settings.saveRefused(settings.setup, settings.prefixBox(), TEXT.prefixRequired);
        await settings.goto('Setup');
        expect(await settings.creationTimeShown()).toBe(COPYEDIT);
        await settings.creationTimeSelect().selectOption({label: PUBLICATION});

        // A malformed prefix: "10.123", then "10.1234/" (Fields).
        await settings.prefixBox().fill('10.123');
        await settings.saveRefused(settings.setup, settings.prefixBox(), TEXT.notFormatted);
        await expect(settings.fieldError(settings.prefixBox())).not.toContainText(TEXT.prefixRequired);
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
        const editorDois = new DoisPage(editor, tag);
        await editorDois.goto();
        await expect(editorDois.bulkActionsButton()).toBeVisible();
        await expect(editorDois.filtersHeading()).toBeVisible();
    });

    test('S3: the list: rows, search and filters', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s3', testInfo);
        const {manager, ada, mary} = await seedPress(ompApi, tag, {doiPrefix: PREFIX, doiCreationTime: 'publication'});
        const axolotl = await seedBook(ompApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const tardigrade = await seedBook(ompApi, tag, 'ta', mary, TARDIGRADE, {decisions: ['skipExternalReview']});
        await seedBook(ompApi, tag, 'co', mary, CORAL);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        // Works at Copyediting, Production or published are listed; "Coral
        // spawning", at the Submission stage, is not (Rule 15): every read of
        // `both` is that absence beside its two controls.
        const both = [AXOLOTL, TARDIGRADE];

        // The page: headed "DOIs", one tab "Monographs"; the list "Monograph
        // DOIs" with "Search" and "Bulk Actions" and no "Deposit All"; the
        // "Filters" column (Fields; Rule 14).
        await page.goto(`/index.php/${tag}/user/profile`);
        await openDoisFromSideMenu(page);
        await dois.expectListSettled();
        await expect(dois.tabs()).toHaveText(['Monographs']);
        await expect(dois.tab('Issues')).toHaveCount(0);
        await expect(dois.listTitle()).toHaveText('Monograph DOIs');
        await expect(dois.searchBox()).toBeVisible();
        await expect(dois.bulkActionsButton()).toBeVisible();
        await expect(dois.depositAllButton()).toHaveCount(0);
        await expect(dois.filtersHeading()).toBeVisible();
        await expectListed(dois, both);

        // A published work's row (Rules 16, 17, 31).
        const axRow = dois.row(axolotl.submissionId);
        await expect(dois.rowCheckbox(axRow)).toBeVisible();
        await expect(dois.rowLink(axRow)).toHaveText(new RegExp(`^\\s*Lovelace — ${AXOLOTL}\\s*$`));
        await expect(dois.rowLink(axRow)).toHaveAttribute('target', '_blank');
        await expect(dois.rowLink(axRow)).toHaveAttribute('href', new RegExp(`/index\\.php/${tag}/catalog/book/${axolotl.submissionId}(/|$)`));
        await expect(dois.rowActions(axRow)).toContainText(String(axolotl.submissionId));
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');
        await dois.expand(axRow, axolotl.submissionId);
        await expect(dois.columnHeaders(axRow)).toHaveText(TEXT.columns);
        expect(await dois.doiTypes(axRow)).toEqual([MONOGRAPH]);
        const axDoi = await doiValue(dois.doiBox(axRow, MONOGRAPH));
        await expect(dois.editButton(axRow)).toHaveText('Edit');

        // An unpublished work's row (Rules 16, 17).
        const taRow = dois.row(tardigrade.submissionId);
        await expect(dois.rowBadge(taRow)).toHaveText('Unpublished');
        await dois.expand(taRow, tardigrade.submissionId);
        await expect(dois.doiBox(taRow, MONOGRAPH)).toHaveValue('');

        // Search: typing alone sends nothing and changes nothing; Enter
        // narrows; "Clear search phrase" brings the other back; "Anning"
        // finds the other work, the published one's DOI finds it alone
        // (Fields, "Search"; Rule 21).
        /** @type {string[]} */
        const phrases = [];
        page.on('request', (r) => {
            const phrase = r.url().includes('/api/v1/submissions?') ? new URL(r.url()).searchParams.get('searchPhrase') : null;
            if (phrase) phrases.push(phrase);
        });
        await dois.searchBox().fill('Axolotl');
        await expectListed(dois, both);
        await dois.search('Axolotl');
        expect(phrases, 'only the Enter sent the phrase').toEqual(['Axolotl']);
        await expectListed(dois, [AXOLOTL]);
        await expect(dois.clearSearchButton()).toBeVisible();
        await dois.clearSearch();
        await expect(dois.searchBox()).toHaveValue('');
        await expectListed(dois, both);
        await dois.search('Anning');
        await expectListed(dois, [TARDIGRADE]);
        await dois.clearSearch();
        await dois.search(axDoi);
        await expectListed(dois, [AXOLOTL]);
        await dois.clearSearch();
        await expectListed(dois, both);

        // "Status" filters (Rule 22).
        await chooseFilter(dois, 'Needs DOI');
        await expectListed(dois, [TARDIGRADE]);
        await chooseFilter(dois, 'DOI Assigned');
        await expect(dois.clearFilterButton('Needs DOI')).toHaveCount(0);
        await expectListed(dois, [AXOLOTL]);
        await dois.clearFilter('DOI Assigned');
        await expect(dois.clearFilterButton('DOI Assigned')).toHaveCount(0);
        await expectListed(dois, both);

        // "Registration" filters (Rule 22).
        await chooseFilter(dois, 'Unregistered');
        await expectListed(dois, [AXOLOTL]);
        await liftFilter(dois, 'Unregistered');
        await expectListed(dois, both);

        // "Publication Status" (Fields, "Filters").
        await chooseFilter(dois, 'Unpublished');
        await expectListed(dois, [TARDIGRADE]);
        await liftFilter(dois, 'Unpublished');
        await chooseFilter(dois, 'Published');
        await expectListed(dois, [AXOLOTL]);
        await liftFilter(dois, 'Published');
        await expectListed(dois, both);

        // "Unregistered" beside "Publication Status": the unpublished work
        // given a DOI too; "Unregistered" takes the place of "Published",
        // "Unpublished" stands beside it (Rules 22, 25).
        await dois.runBulk('Assign DOIs', [tardigrade.submissionId]);
        await dois.expectNotice(TEXT.assigned);
        await chooseFilter(dois, 'Published');
        await chooseFilter(dois, 'Unregistered');
        await expect(dois.clearFilterButton('Published')).toHaveCount(0);
        await expectListed(dois, [AXOLOTL]);
        await chooseFilter(dois, 'Unpublished');
        await expect(dois.clearFilterButton('Unregistered')).toBeVisible();
        await expectListed(dois, [TARDIGRADE]);

        // Control: opened again with no filter, both are listed and "Coral
        // spawning" still is not (Rules 15, 16, 17).
        await dois.reload();
        await expect(dois.clearFilterButton('Unregistered')).toHaveCount(0);
        await expect(dois.clearFilterButton('Unpublished')).toHaveCount(0);
        await expectListed(dois, both);
    });

    test('S4: DOIs made at the move to Copyediting', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const {manager, ada, mary} = await seedPress(ompApi, tag, {doiPrefix: PREFIX, enabledDoiTypes: ALL_KINDS});
        const tardigrade = await seedBook(ompApi, tag, 'ta', mary, TARDIGRADE, {
            publicationFormats: [PDF_SEED],
            chapters: [TIDES_SEED, {title: HARBOURS}],
        });
        await seedBook(ompApi, tag, 'co', ada, CORAL, {decisions: ['initialDecline']});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const row = dois.row(tardigrade.submissionId);
        const logBefore = await activityLines(page, tag, tardigrade.submissionId);

        // Control: before the decision neither the list nor "DOI Assigned"
        // holds the book; the same reads after it do (Rules 5, 15, 22).
        await dois.goto();
        await expect(dois.emptyLine()).toBeVisible();
        await expectListed(dois, []);
        await chooseFilter(dois, 'DOI Assigned');
        await expectListed(dois, []);

        // The decision: "Accept and Skip Review" (Rule 5).
        await recordDecision(page, tag, tardigrade.submissionId, 'Submission', 'Accept and Skip Review', 'Copyediting');

        // The made DOI: listed "Unpublished"; its "Monograph" row holds a
        // "Default" DOI (Rules 5, 6a, 15, 16). Declined without a DOI: "Coral
        // spawning" is in neither list (Rule 15).
        await dois.goto();
        await expectListed(dois, [TARDIGRADE]);
        await chooseFilter(dois, 'DOI Assigned');
        await expectListed(dois, [TARDIGRADE]);
        await liftFilter(dois, 'DOI Assigned');
        await expect(dois.rowBadge(row)).toHaveText('Unpublished');
        await dois.expand(row, tardigrade.submissionId);
        const bookDoi = await doiValue(dois.doiBox(row, MONOGRAPH));

        // A press's file: "PDF / {file name}" with a DOI of the same shape,
        // different from the monograph's (Rules 4, 5, 6a, 17).
        const fileDoi = await doiValue(dois.doiBox(row, FILE_ROW));
        expect(fileDoi).not.toBe(bookDoi);

        // The Activity Log: the decision added "Submission metadata updated"
        // under the Press Manager, who recorded it (Side effects).
        const {gained} = linesGained(logBefore, await activityLines(page, tag, tardigrade.submissionId));
        expect(gained).toContainEqual({user: 'Mona Manager', event: METADATA_EVENT});

        // A press's chapters and format, in this order; "Tides" and "Format /
        // PDF" made; "Harbours" greyed without a DOI and the note under the
        // table; after "Edit" its box refuses typing while "Tides"' takes it,
        // and "Save" closes the editing (Rules 18, 45, 47, 48).
        await dois.goto();
        await dois.expand(row, tardigrade.submissionId);
        expect(await dois.doiTypes(row)).toEqual([MONOGRAPH, TIDES, HARBOURS, FORMAT_PDF, FILE_ROW]);
        const tidesDoi = await doiValue(dois.doiBox(row, TIDES));
        const formatDoi = await doiValue(dois.doiBox(row, FORMAT_PDF));
        expect(new Set([bookDoi, fileDoi, tidesDoi, formatDoi]).size, 'four different DOIs').toBe(4);
        await dois.expectGreyed(row, TIDES, false);
        await dois.expectGreyed(row, HARBOURS);
        await expect(dois.doiBox(row, HARBOURS)).toHaveValue('');
        await expect(dois.chapterPageNote(row)).toBeVisible();
        await dois.startEditing(row);
        await expect(dois.doiBox(row, TIDES)).toBeEditable();
        await expect(dois.doiBox(row, HARBOURS)).toBeDisabled();
        expect(await dois.saveEditing(row, {expectRequests: false})).toEqual([]);
        await expect(dois.doiBox(row, TIDES)).toHaveJSProperty('readOnly', true);

        // A page ticked and a format added after the move: "Harbours" plain,
        // the note gone, "Harbours" and "Format / EPUB" empty; the publish
        // from Copyediting gives both theirs (Rules 47, 48).
        await (await openChapters(page, tag, tardigrade.submissionId)).tickChapterPage(HARBOURS);
        await addFormat(page, tag, tardigrade.submissionId, 'EPUB');
        await dois.goto();
        await dois.expand(row, tardigrade.submissionId);
        await dois.expectGreyed(row, HARBOURS, false);
        await expect(dois.chapterPageNote(row)).toHaveCount(0);
        await expect(dois.doiBox(row, TIDES)).toHaveValue(tidesDoi);
        await expect(dois.doiBox(row, HARBOURS)).toHaveValue('');
        await expect(dois.doiBox(row, FORMAT_EPUB)).toHaveValue('');
        await publishBook(page, tag, tardigrade.submissionId);
        await dois.goto();
        await dois.expand(row, tardigrade.submissionId);
        const harboursDoi = await doiValue(dois.doiBox(row, HARBOURS));
        const epubDoi = await doiValue(dois.doiBox(row, FORMAT_EPUB));
        expect(harboursDoi).not.toBe(epubDoi);
        await expect(dois.doiBox(row, TIDES)).toHaveValue(tidesDoi);
    });

    test('S5: DOIs made at publication, a chapter\'s and a format\'s included', async ({browser, baseURL, asUser, ompApi}, testInfo) => {
        test.setTimeout(480_000);
        const tag = makeTag('s5', testInfo);
        const {manager, ada, mary} = await seedPress(ompApi, tag, {doiPrefix: PREFIX, doiCreationTime: 'publication', enabledDoiTypes: BOOK_KINDS});
        const axolotl = await seedBook(ompApi, tag, 'ax', ada, AXOLOTL, {
            decisions: TO_PRODUCTION,
            chapters: [TIDES_SEED, {title: HARBOURS}],
            publicationFormats: [PDF_SEED, {name: 'EPUB', file: 'replacement.pdf', approved: false}],
        });
        const tardigrade = await seedBook(ompApi, tag, 'ta', mary, TARDIGRADE, {decisions: TO_PRODUCTION});
        const coral = await seedBook(ompApi, tag, 'co', mary, CORAL, {decisions: TO_PRODUCTION, publicationFormats: [PDF_SEED]});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const axId = axolotl.submissionId;
        const axRow = dois.row(axId);
        const taRow = dois.row(tardigrade.submissionId);
        const coRow = dois.row(coral.submissionId);

        // Before publishing: the works read "Unpublished", the "Monograph"
        // row empty (Rules 5, 16, 17).
        await dois.goto();
        await expectListed(dois, [AXOLOTL, TARDIGRADE, CORAL]);
        for (const row of [axRow, taRow, coRow]) await expect(dois.rowBadge(row)).toHaveText('Unpublished');
        await dois.expand(axRow, axId);
        await expect(dois.doiBox(axRow, MONOGRAPH)).toHaveValue('');
        await dois.expand(coRow, coral.submissionId);
        await expect(dois.doiBox(coRow, MONOGRAPH)).toHaveValue('');
        await expect(dois.doiBox(coRow, FORMAT_PDF)).toHaveValue('');

        // Published.
        const logBefore = await activityLines(page, tag, axId);
        await publishBook(page, tag, axId);

        // The made DOI: "Unregistered"; the "Monograph" row a "Default" DOI
        // (Rules 5, 6a, 17, 31).
        await dois.goto();
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');
        await dois.expand(axRow, axId);
        const bookDoi = await doiValue(dois.doiBox(axRow, MONOGRAPH));

        // A press's chapters and formats: "Tides" and both formats made,
        // "Harbours" greyed without a DOI (Rules 47, 48, 53). Formats keep no
        // fixed order (Rule 45), so the set is compared.
        expect((await dois.doiTypes(axRow)).sort()).toEqual([MONOGRAPH, TIDES, HARBOURS, FORMAT_PDF, FORMAT_EPUB].sort());
        const tidesDoi = await doiValue(dois.doiBox(axRow, TIDES));
        const pdfDoi = await doiValue(dois.doiBox(axRow, FORMAT_PDF));
        const epubDoi = await doiValue(dois.doiBox(axRow, FORMAT_EPUB));
        expect(new Set([bookDoi, tidesDoi, pdfDoi, epubDoi]).size, 'four different DOIs').toBe(4);
        await dois.expectGreyed(axRow, TIDES, false);
        await dois.expectGreyed(axRow, HARBOURS);
        await expect(dois.doiBox(axRow, HARBOURS)).toHaveValue('');

        // The Activity Log: one "Submission metadata updated" under the Press
        // Manager, who published it, and no second (Side effects).
        await expectMetadataLines(page, tag, axId, logBefore, 1);

        // The reader's page: "DOI:" with the monograph's DOI as a link
        // (Rule 43; Actors row 4).
        const reader = await readerPage(browser, baseURL);
        await expectBookDoi(reader, tag, axId, AXOLOTL, bookDoi);

        // The book's page: "Tides"' DOI line in the table of contents; "PDF"'s
        // details with its "DOI:"; "EPUB" a download link with no details
        // and no DOI; "Tides"' own page with its "DOI:" line (Rules 43, 53, 54).
        const book = await expectTocDoi(reader, tag, axId, TIDES, tidesDoi);
        await expect(book.formatBlocks()).toHaveCount(1);
        const details = book.formatBlocks().first();
        await expect(readerFormatDoiLabel(details)).toHaveText(/^\s*DOI:\s*$/);
        await expect(readerFormatDoiLinks(reader)).toHaveText([resolving(pdfDoi)]);
        await expect(readerFormatDoiLinks(reader)).toHaveAttribute('href', resolving(pdfDoi));
        await expect(book.sideFileLink('PDF')).toHaveCount(1);
        await expect(book.sideFileLink('EPUB')).toHaveCount(1);
        await expect(reader.getByText(resolving(epubDoi))).toHaveCount(0);
        await book.openChapter(TIDES);
        await expect(book.doiLabel()).toHaveText(/^\s*DOI:\s*$/);
        await expect(book.doiLink()).toHaveText(resolving(tidesDoi));
        await expect(book.doiLink()).toHaveAttribute('href', resolving(tidesDoi));

        // Published for a future date: "Date Published" 2030-01-01 on "Catalog
        // Entry", then "Publish": "Status: Scheduled", and its "Monograph" and
        // "Format / PDF" rows hold a DOI at once (Rules 5, 48).
        const scheduling = await openVersion(page, tag, coral.submissionId);
        await scheduling.openEntryPage();
        await scheduling.saveEntry('datePublished', '2030-01-01');
        await scheduling.publish('Scheduled');
        await dois.goto();
        await dois.expand(coRow, coral.submissionId);
        const coralDoi = await doiValue(dois.doiBox(coRow, MONOGRAPH));
        expect(await doiValue(dois.doiBox(coRow, FORMAT_PDF))).not.toBe(coralDoi);

        // "Harbours" without its page: "Needs DOI" lists the unpublished book
        // and not this one (Rule 51); "Assign DOIs" reports success and gives
        // "Harbours" nothing; no Activity Log line (Rule 47; Side effects).
        await chooseFilter(dois, 'Needs DOI');
        await expectListed(dois, [TARDIGRADE]);
        await liftFilter(dois, 'Needs DOI');
        const logAssign = await activityLines(page, tag, axId);
        await dois.goto();
        await dois.runBulk('Assign DOIs', [axId]);
        await dois.expectNotice(TEXT.assigned);
        await dois.expand(axRow, axId);
        await expect(dois.doiBox(axRow, TIDES)).toHaveValue(tidesDoi);
        await dois.expectGreyed(axRow, HARBOURS);
        await expect(dois.doiBox(axRow, HARBOURS)).toHaveValue('');
        await expectNoNewLines(page, tag, axId, logAssign, 'no line from "Assign DOIs"');

        // "Harbours" given its page after the publish: plain, still without a
        // DOI, and now under "Needs DOI" (Rules 48, 51); signed out, no DOI
        // line in the table of contents, where "Tides" keeps its own, nor on
        // its own page (Rule 54); "Assign DOIs" gives it one, logging nothing
        // (Rule 48; Side effects).
        await (await openChapters(page, tag, axId)).tickChapterPage(HARBOURS);
        await dois.goto();
        await dois.expand(axRow, axId);
        await dois.expectGreyed(axRow, HARBOURS, false);
        await expect(dois.doiBox(axRow, HARBOURS)).toHaveValue('');
        await chooseFilter(dois, 'Needs DOI');
        await expectListed(dois, [AXOLOTL, TARDIGRADE]);
        await liftFilter(dois, 'Needs DOI');
        await expectTocDoi(reader, tag, axId, TIDES, tidesDoi);
        const withPage = await expectTocDoi(reader, tag, axId, HARBOURS, null);
        await withPage.openChapter(HARBOURS);
        await expect(reader.getByRole('heading', {level: 1, name: HARBOURS})).toBeVisible();
        await expect(withPage.doiLink()).toHaveCount(0);
        await expect(withPage.doiLabel()).toHaveCount(0);
        const logTicked = await activityLines(page, tag, axId);
        await dois.goto();
        await dois.runBulk('Assign DOIs', [axId]);
        await dois.expectNotice(TEXT.assigned);
        await dois.expand(axRow, axId);
        expect(await doiValue(dois.doiBox(axRow, HARBOURS))).not.toBe(tidesDoi);
        await expectNoNewLines(page, tag, axId, logTicked, 'no line from the second "Assign DOIs"');

        // A chapter added after the publish: "Shoals" with its page has no DOI
        // until the book is unpublished and published again (Rule 48).
        await (await openChapters(page, tag, axId)).addChapter(SHOALS, {chapterPage: true});
        await dois.goto();
        await dois.expand(axRow, axId);
        await dois.expectGreyed(axRow, SHOALS, false);
        await expect(dois.doiBox(axRow, SHOALS)).toHaveValue('');
        await unpublishBook(page, tag, axId);
        await publishBook(page, tag, axId);
        await dois.goto();
        await dois.expand(axRow, axId);
        await doiValue(dois.doiBox(axRow, SHOALS));

        // Search by the second kind's DOI: "Tides"', then "Format / PDF"'s,
        // finds the book alone; "10.1234/" lists it and not the book without
        // a DOI (Rule 21).
        for (const doi of [tidesDoi, pdfDoi]) {
            await dois.search(doi);
            await expectListed(dois, [AXOLOTL]);
        }
        await dois.search(`${PREFIX}/`);
        await expectListed(dois, [AXOLOTL, CORAL]);

        // "Chapters" and "Publication Formats" unticked: the same two DOIs
        // find nothing, the monograph's still finds the book (Rule 21).
        await tickKinds(settings, ['Monographs']);
        await dois.goto();
        for (const doi of [tidesDoi, pdfDoi]) {
            await dois.search(doi);
            await expect(dois.emptyLine()).toContainText(TEXT.noItemsFound);
            await expectListed(dois, []);
        }
        await dois.search(bookDoi);
        await expectListed(dois, [AXOLOTL]);

        // Control: the unpublished work still has an empty "Monograph" row
        // (Rule 5).
        await dois.goto();
        await dois.expand(taRow, tardigrade.submissionId);
        await expect(dois.doiBox(taRow, MONOGRAPH)).toHaveValue('');
        await reader.context().close();
    });

    test('S6: "Never", then "Assign DOIs"; DOIs switched off', async ({browser, baseURL, asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const {manager, ada, mary} = await seedPress(ompApi, tag, {doiPrefix: PREFIX, doiCreationTime: 'never'});
        const axolotl = await seedBook(ompApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const tardigrade = await seedBook(ompApi, tag, 'ta', ada, TARDIGRADE, {published: true});
        const coral = await seedBook(ompApi, tag, 'co', mary, CORAL, {published: true});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const reader = await readerPage(browser, baseURL);
        const logBefore = await activityLines(page, tag, axolotl.submissionId);

        // Published without a DOI: all three "Needs DOI"; the reader's page
        // has no "DOI:" line (Rules 5, 31, 43).
        await dois.goto();
        const axRow = dois.row(axolotl.submissionId);
        const taRow = dois.row(tardigrade.submissionId);
        const coRow = dois.row(coral.submissionId);
        for (const row of [axRow, taRow, coRow]) await expect(dois.rowBadge(row)).toHaveText('Needs DOI');
        await expectBookDoi(reader, tag, axolotl.submissionId, AXOLOTL, null);

        // Control: "DOIs" in the side menu and the page open (Rule 1).
        await expect(sideMenuEntry(page, 'DOIs')).toHaveCount(1);

        // "Assign DOIs" on one work (Rules 6a, 24, 25, 31).
        await dois.tick([axolotl.submissionId]);
        await dois.openBulkActions();
        await expect(dois.bulkDescription()).toHaveText(TEXT.takeAction(1));
        const assign = await dois.chooseBulkAction('Assign DOIs');
        await expect(assign).toContainText('1 item(s)');
        await expect(assign.getByRole('button', {name: 'Assign DOIs', exact: true})).toBeVisible();
        await expect(assign.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        const assigned = await dois.confirmAction(assign, 'Assign DOIs');
        expect(assigned.status()).toBe(200);
        await dois.expectNotice(TEXT.assigned);
        for (const row of [axRow, taRow, coRow]) await expect(dois.rowCheckbox(row)).not.toBeChecked();
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');
        await dois.expand(axRow, axolotl.submissionId);
        const axDoi = await doiValue(dois.doiBox(axRow, MONOGRAPH));

        // One already carrying a DOI keeps it; the other gets its own
        // (Rule 25).
        await dois.runBulk('Assign DOIs', [axolotl.submissionId, tardigrade.submissionId]);
        await dois.expectNotice(TEXT.assigned);
        await dois.expand(axRow, axolotl.submissionId);
        await dois.expand(taRow, tardigrade.submissionId);
        await expect(dois.doiBox(axRow, MONOGRAPH)).toHaveValue(axDoi);
        expect(await doiValue(dois.doiBox(taRow, MONOGRAPH))).not.toBe(axDoi);

        // Two published versions without a DOI: still "Needs DOI"; "Assign
        // DOIs" gives one, which the book's page and version 1's page both
        // show (Rules 5, 11, 43).
        await createVersion(page, tag, coral.submissionId, 2);
        await publishBook(page, tag, coral.submissionId);
        await dois.goto();
        await expect(dois.rowBadge(coRow)).toHaveText('Needs DOI');
        await dois.runBulk('Assign DOIs', [coral.submissionId]);
        await dois.expectNotice(TEXT.assigned);
        await dois.expand(coRow, coral.submissionId);
        const coralDoi = await doiValue(dois.doiBox(coRow, MONOGRAPH));
        await expectBookDoi(reader, tag, coral.submissionId, CORAL, coralDoi);
        await expectBookDoi(reader, tag, coral.submissionId, CORAL, coralDoi, {version: coral.publicationId});

        // The Activity Log: one "Submission metadata updated" under the
        // Press Manager's name (Side effects).
        await expectMetadataLines(page, tag, axolotl.submissionId, logBefore, 1);

        // The reader's page shows the DOI (Rules 10, 43).
        await expectBookDoi(reader, tag, axolotl.submissionId, AXOLOTL, axDoi);

        // DOIs switched off: the address refused, no "DOIs" in the side menu
        // of Settings › Distribution opened again; the reader's line stays
        // (Rules 1, 43; Actors row 2).
        await settings.goto('Setup');
        await settings.enableBox().uncheck();
        await settings.save(settings.setup);
        await dois.gotoExpectingDenied(TEXT.doisOff);
        await settings.goto('Setup');
        await expect(settings.enableBox()).not.toBeChecked();
        await expectSideMenu(page);
        await expect(sideMenuEntry(page, 'Settings')).toHaveCount(1);
        await expect(sideMenuEntry(page, 'DOIs')).toHaveCount(0);
        await expectBookDoi(reader, tag, axolotl.submissionId, AXOLOTL, axDoi);

        // Every kind unticked: the same (Rule 1; Settings bullet 2).
        await settings.enableBox().check();
        await settings.kindBox('Monographs').uncheck();
        await settings.save(settings.setup);
        await settings.goto('Setup');
        await expect(settings.enableBox()).toBeChecked();
        expect(await settings.kinds()).toEqual(KINDS.map((label) => ({label, checked: false})));
        await expectSideMenu(page);
        await expect(sideMenuEntry(page, 'Settings')).toHaveCount(1);
        await expect(sideMenuEntry(page, 'DOIs')).toHaveCount(0);
        await dois.gotoExpectingDenied(TEXT.doisOff);

        // No email about the DOIs (Side effects), bounded by the control.
        await expectNoDoiMail(browser, baseURL, pkpMail, tag, {manager, silent: ada, versioned: mary, title: CORAL});
        await reader.context().close();
    });

    test('S7: type, change and clear a DOI by hand', async ({browser, baseURL, asUser, ompApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const {manager, ada, mary} = await seedPress(ompApi, tag, {
            doiPrefix: PREFIX,
            doiCreationTime: 'never',
            doiSuffixType: 'none',
            enabledDoiTypes: BOOK_KINDS,
        });
        const axolotl = await seedBook(ompApi, tag, 'ax', ada, AXOLOTL, {
            published: true,
            chapters: [TIDES_SEED],
            publicationFormats: [PDF_SEED],
        });
        const tardigrade = await seedBook(ompApi, tag, 'ta', mary, TARDIGRADE, {published: true});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const reader = await readerPage(browser, baseURL);
        const axId = axolotl.submissionId;
        const axRow = dois.row(axId);
        const taRow = dois.row(tardigrade.submissionId);
        const first = `${PREFIX}/e2e-a1-${tag}`;
        const second = `${PREFIX}/e2e-a2-${tag}`;
        const chapter1 = `${PREFIX}/e2e-c1-${tag}`;
        const chapter2 = `${PREFIX}/e2e-c2-${tag}`;
        const format1 = `${PREFIX}/e2e-f1-${tag}`;
        const logBefore = await activityLines(page, tag, axId);

        // The "None" format and its "DOI management page" link (Fields; Rule 6b).
        await settings.goto('Setup');
        await expect(settings.formatRadio('None - Suffixes must be entered manually on the DOI management page and will not be generated automatically')).toBeChecked();
        await expect(settings.formatRadio('Default')).not.toBeChecked();
        const fetched = page.waitForResponse((r) => isListFetch(r), {timeout: 30_000});
        await settings.managementPageLink().click();
        await fetched;
        await expect(page).toHaveURL(new RegExp(`/index\\.php/${tag}/dois`));
        await expect(dois.heading()).toBeVisible();
        await dois.expectListSettled();

        // Control: "Tardigrade desiccation" expanded, "Edit" then "Save" with
        // nothing changed closes the editing and sends nothing, its
        // "Monograph" row there and empty (Rules 17, 18).
        await dois.expand(taRow, tardigrade.submissionId);
        await dois.startEditing(taRow);
        expect(await dois.saveEditing(taRow, {expectRequests: false})).toEqual([]);
        expect(await dois.doiTypes(taRow)).toEqual([MONOGRAPH]);
        await expect(dois.doiBox(taRow, MONOGRAPH)).toHaveJSProperty('readOnly', true);
        await expect(dois.doiBox(taRow, MONOGRAPH)).toHaveValue('');

        // A typed DOI (Fields, a DOI box; Rules 18, 31, 32).
        await expect(dois.rowBadge(axRow)).toHaveText('Needs DOI');
        await dois.expand(axRow, axId);
        await expect(dois.doiBox(axRow, MONOGRAPH)).toHaveJSProperty('readOnly', true);
        await dois.startEditing(axRow);
        await expect(dois.doiBox(axRow, MONOGRAPH)).toHaveJSProperty('readOnly', false);
        await dois.doiBox(axRow, MONOGRAPH).fill(first);
        await dois.saveEditing(axRow);
        await dois.expectNotice(TEXT.updated);
        await expect(dois.doiBox(axRow, MONOGRAPH)).toHaveValue(first);
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');

        // The other side: the reader's line; one "Submission metadata
        // updated" gained (Rules 10, 43; Side effects).
        await expectBookDoi(reader, tag, axId, AXOLOTL, first);
        const logTyped = await expectMetadataLines(page, tag, axId, logBefore, 1);

        // Refused values: each leaves the box empty again and the work "Needs
        // DOI" (Fields, a DOI box; Rules 9, 18, 31).
        await dois.goto();
        await dois.expand(taRow, tardigrade.submissionId);
        for (const value of ['abc', `${PREFIX}/a b`, first]) {
            await dois.startEditing(taRow);
            await dois.doiBox(taRow, MONOGRAPH).fill(value);
            const statuses = await dois.saveEditing(taRow);
            expect(statuses.every((s) => s >= 400), `${value} refused (${statuses})`).toBe(true);
            await dois.expectNotice(TEXT.partialFailure);
            await expect(dois.doiBox(taRow, MONOGRAPH)).toHaveValue('');
            await expect(dois.rowBadge(taRow)).toHaveText('Needs DOI');
        }

        // Changed: the reader's line follows; a press's Activity Log gains
        // no line (Rules 10, 18; Side effects).
        await dois.expand(axRow, axId);
        await dois.startEditing(axRow);
        await dois.doiBox(axRow, MONOGRAPH).fill(second);
        await dois.saveEditing(axRow);
        await dois.expectNotice(TEXT.updated);
        await expect(dois.doiBox(axRow, MONOGRAPH)).toHaveValue(second);
        await expectBookDoi(reader, tag, axId, AXOLOTL, second);
        await expectNoNewLines(page, tag, axId, logTyped, 'no line from the change');

        // A chapter's and a format's DOI typed, then changed and emptied;
        // "Needs DOI" keeps the book while its format lacks one; the book's
        // Activity Log gains no line (Rules 18, 45, 51; Side effects).
        await dois.goto();
        await dois.expand(axRow, axId);
        await expect(dois.doiBox(axRow, TIDES)).toHaveValue('');
        await expect(dois.doiBox(axRow, FORMAT_PDF)).toHaveValue('');
        await dois.startEditing(axRow);
        await dois.doiBox(axRow, TIDES).fill(chapter1);
        await dois.doiBox(axRow, FORMAT_PDF).fill(format1);
        const typed = await dois.saveEditing(axRow);
        expect(typed.every((st) => st < 400), `the saves answered (${typed})`).toBe(true);
        await dois.expectNotice(TEXT.updated);
        await expect(dois.doiBox(axRow, TIDES)).toHaveValue(chapter1);
        await expect(dois.doiBox(axRow, FORMAT_PDF)).toHaveValue(format1);
        await dois.startEditing(axRow);
        await dois.doiBox(axRow, TIDES).fill(chapter2);
        await dois.doiBox(axRow, FORMAT_PDF).fill('');
        await dois.saveEditing(axRow);
        await expect(dois.doiBox(axRow, TIDES)).toHaveValue(chapter2);
        await expect(dois.doiBox(axRow, FORMAT_PDF)).toHaveValue('');
        await expect(dois.doiBox(axRow, MONOGRAPH)).toHaveValue(second);
        await chooseFilter(dois, 'Needs DOI');
        await expect(axRow).toHaveCount(1);
        await liftFilter(dois, 'Needs DOI');
        await expectNoNewLines(page, tag, axId, logTyped, 'no line from the chapter and format saves');

        // Cleared: the badge "Unregistered", "Tides" still having its DOI;
        // the book's own reader line goes, the chapter's in the table of
        // contents stays; no line in the log (Rules 10, 18, 31, 43, 54; Side
        // effects).
        await dois.goto();
        await dois.expand(axRow, axId);
        await dois.startEditing(axRow);
        await dois.doiBox(axRow, MONOGRAPH).fill('');
        await dois.saveEditing(axRow);
        await expect(dois.doiBox(axRow, MONOGRAPH)).toHaveValue('');
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');
        await expectBookDoi(reader, tag, axId, AXOLOTL, null);
        await expectTocDoi(reader, tag, axId, TIDES, chapter2);
        await expectNoNewLines(page, tag, axId, logTyped, 'no line from the clearing');

        // A work with nothing of the ticked kind: with "Chapters" alone, the
        // book without a chapter is listed, its table "No Items" over "Edit",
        // while the other shows its chapter (Rule 17).
        await tickKinds(settings, ['Chapters']);
        await dois.goto();
        await expectListed(dois, [AXOLOTL, TARDIGRADE]);
        await dois.expand(axRow, axId);
        expect(await dois.doiTypes(axRow)).toEqual([TIDES]);
        await dois.expand(taRow, tardigrade.submissionId);
        await dois.expectNoDoiRows(taRow);
        await expect(dois.editButton(taRow)).toHaveText('Edit');
        await reader.context().close();
    });

    test('S8: a custom suffix pattern', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s8', testInfo);
        // The press's initials "J&K q": mixed case, an "&" and a space (footnote sc).
        const {manager, ada} = await seedPress(ompApi, tag, {context: {acronym: 'J&K q'}, doiPrefix: PREFIX, doiCreationTime: 'never'});
        const axolotl = await seedBook(ompApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);

        // Control: before "Custom pattern", no pattern group (Fields).
        await settings.goto('Setup');
        await expect(settings.formatRadio('Default')).toBeChecked();
        await expect(settings.patternGroup()).toHaveCount(0);

        // The pattern group: its help, ending in the warning, and the press's
        // four boxes (Fields).
        await settings.formatRadio('Custom pattern - (not recommended)').check();
        await expect(settings.patternGroup()).toBeVisible();
        await expect(settings.patternGroup()).toContainText(TEXT.patternHelpOpening);
        await expect(settings.patternGroup()).toContainText(TEXT.patternHelpWarning);
        await expect(settings.patternGroup().getByRole('textbox')).toHaveCount(PATTERN_BOXES.length);
        for (const label of PATTERN_BOXES) {
            await expect(settings.patternBox(label)).toBeVisible();
        }

        // An empty box refused under "Submissions" (Fields).
        await settings.saveRefused(settings.setup, settings.patternBox('Submissions'), TEXT.patternRequired);

        // Saved (Fields).
        await settings.patternBox('Submissions').fill('%p.%m');
        await settings.save(settings.setup);

        // The made DOI, the initials cleaned: "10.1234/jkq.{its number}",
        // "J&K q" lower-cased with the "&" and the space left out (Rules
        // 6c, 16, 25).
        await dois.goto();
        await dois.runBulk('Assign DOIs', [axolotl.submissionId]);
        await dois.expectNotice(TEXT.assigned);
        const axRow = dois.row(axolotl.submissionId);
        await expect(dois.rowActions(axRow)).toContainText(String(axolotl.submissionId));
        await dois.expand(axRow, axolotl.submissionId);
        await expect(dois.doiBox(axRow, MONOGRAPH)).toHaveValue(`${PREFIX}/jkq.${axolotl.submissionId}`);
    });

    test('S9: mark statuses by hand; "Needs Sync" after unpublishing', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(480_000);
        const tag = makeTag('s9', testInfo);
        const {manager, ada, mary} = await seedPress(ompApi, tag, {doiPrefix: PREFIX, enabledDoiTypes: BOOK_KINDS});
        const axolotl = await seedBook(ompApi, tag, 'ax', ada, AXOLOTL, {
            published: true,
            chapters: [TIDES_SEED],
            publicationFormats: [PDF_SEED],
        });
        const tardigrade = await seedBook(ompApi, tag, 'ta', mary, TARDIGRADE, {publicationFormats: [PDF_SEED]});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const axId = axolotl.submissionId;
        const axRow = dois.row(axId);
        const taRow = dois.row(tardigrade.submissionId);
        const THREE = ['Monographs', 'Chapters', 'Publication Formats'];
        /** The book's badge, beside the control's: "Tardigrade desiccation" reads "Unpublished" throughout (Rule 16). */
        const expectBadge = async (status) => {
            await expect(dois.rowBadge(axRow)).toHaveText(status);
            await expect(dois.rowBadge(taRow)).toHaveText('Unpublished');
        };
        /**
         * A press's chapter and format: with "Chapters" alone, then
         * "Publication Formats" alone, both books are listed, the published
         * one with that row alone, and its badge reads `status` (Rules 31,
         * 46, 52); the three kinds ticked again after it.
         */
        const expectEachKindAlone = async (status) => {
            for (const [kind, type] of [['Chapters', TIDES], ['Publication Formats', FORMAT_PDF]]) {
                await tickKinds(settings, [kind]);
                await dois.goto();
                await expectListed(dois, [AXOLOTL, TARDIGRADE]);
                await dois.expand(axRow, axId);
                expect(await dois.doiTypes(axRow), `"${kind}" alone`).toEqual([type]);
                await expectBadge(status);
            }
            await tickKinds(settings, THREE);
            await dois.goto();
        };

        // Given: "Tardigrade desiccation" in Production, brought there on
        // screen with its format already on it: a seed runs its `decisions[]`
        // before it adds the format, which then has no DOI (Rule 48).
        await recordDecision(page, tag, tardigrade.submissionId, 'Submission', 'Accept and Skip Review', 'Copyediting');
        await recordDecision(page, tag, tardigrade.submissionId, 'Copyediting', 'Send To Production', 'Production');

        await dois.goto();
        await dois.expand(axRow, axId);
        for (const type of [MONOGRAPH, TIDES, FORMAT_PDF]) await doiValue(dois.doiBox(axRow, type));
        await expectBadge('Unregistered');

        // "Mark DOIs Registered" refused by the unpublished work (Rule 26).
        const refused = await dois.runBulk('Mark DOIs Registered', [axId, tardigrade.submissionId]);
        expect(refused.status()).toBe(400);
        await expect(dois.failedDialog()).toContainText(
            `Failed to mark the DOI registered for ${TARDIGRADE}. The submission must be published before the status can be updated.`
        );
        await expect(dois.failedDialog()).not.toContainText(AXOLOTL);
        await dois.closeFailedDialog();
        await expectBadge('Unregistered');

        // Marked registered: "Edit" greyed out (Rules 19, 26, 31).
        await dois.goto();
        await dois.runBulk('Mark DOIs Registered', [axId]);
        await dois.expectNotice(TEXT.markedRegistered);
        await expectBadge('Registered');
        await dois.expand(axRow, axId);
        await expect(dois.editButton(axRow)).toBeDisabled();
        await expectEachKindAlone('Registered');

        // Unpublished: "Unpublished", listed under "Needs Sync", "Edit"
        // pressable (Rules 16, 19, 22, 32).
        await unpublishBook(page, tag, axId);
        await dois.goto();
        await expectBadge('Unpublished');
        await chooseFilter(dois, 'Needs Sync');
        await expectListed(dois, [AXOLOTL]);
        await liftFilter(dois, 'Needs Sync');
        await dois.expand(axRow, axId);
        await expect(dois.editButton(axRow)).toBeEnabled();

        // Published again: "Needs Sync" (Rules 31, 32).
        await publishBook(page, tag, axId);
        await dois.goto();
        await expectBadge('Needs Sync');
        await expectEachKindAlone('Needs Sync');

        // "Mark DOIs Unregistered" (Rule 27).
        await dois.runBulk('Mark DOIs Unregistered', [axId]);
        await dois.expectNotice(TEXT.markedUnregistered);
        await expectBadge('Unregistered');
        await expectEachKindAlone('Unregistered');

        // "Mark DOIs Needs Sync" refused (Rule 28).
        await dois.tick([axId]);
        const stale = await dois.chooseBulkAction('Mark DOIs Needs Sync');
        await expect(stale).toContainText(TEXT.markStaleQuestion(1));
        const staleRefused = await dois.confirmAction(stale, 'Mark DOIs Needs Sync');
        expect(staleRefused.status()).toBe(400);
        await expect(dois.failedDialog()).toContainText(
            `Failed to mark the DOI needs sync for ${AXOLOTL}. The DOI cannot be marked needs sync because they have not yet been registered or submitted.`
        );
        await dois.closeFailedDialog();
        await expectBadge('Unregistered');

        // Marked "Needs Sync" after "Mark DOIs Registered" (Rule 28).
        await dois.goto();
        await dois.runBulk('Mark DOIs Registered', [axId]);
        await dois.expectNotice(TEXT.markedRegistered);
        await expectBadge('Registered');
        await dois.runBulk('Mark DOIs Needs Sync', [axId]);
        await dois.expectNotice(TEXT.markedStale);
        await expectBadge('Needs Sync');
        await expectEachKindAlone('Needs Sync');

        // A newer version: "Registered" kept while it is unpublished, "Needs
        // Sync" once it is published, with each kind alone too (Rules 17, 32,
        // 52).
        await dois.runBulk('Mark DOIs Registered', [axId]);
        await dois.expectNotice(TEXT.markedRegistered);
        await expectBadge('Registered');
        await createVersion(page, tag, axId, 2);
        await dois.goto();
        await expectBadge('Registered');
        await publishBook(page, tag, axId);
        await dois.goto();
        await expectBadge('Needs Sync');
        await expectEachKindAlone('Needs Sync');

        // A file whose kind was not ticked: with "Files" ticked beside the
        // others, both books have a file row without a DOI, while their
        // formats hold theirs (Rules 4, 5, 17, 48).
        await tickKinds(settings, KINDS);
        await dois.goto();
        for (const [row, id] of [[taRow, tardigrade.submissionId], [axRow, axId]]) {
            await dois.expand(row, id);
            await expect(dois.doiBox(row, FILE_ROW)).toHaveValue('');
            await doiValue(dois.doiBox(row, FORMAT_PDF));
        }
        await expect(dois.rowBadge(taRow)).toHaveText('Unpublished');
    });

    test('S10: one DOI for every version', async ({browser, baseURL, asUser, ompApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s10', testInfo);
        const {manager, ada} = await seedPress(ompApi, tag, {doiPrefix: PREFIX, enabledDoiTypes: ALL_KINDS});
        const axolotl = await seedBook(ompApi, tag, 'ax', ada, AXOLOTL, {
            published: true,
            chapters: [TIDES_SEED],
            publicationFormats: [PDF_SEED],
        });
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const reader = await readerPage(browser, baseURL);
        const changed = `${PREFIX}/e2e-v1-${tag}`;
        const chapterChanged = `${PREFIX}/e2e-c3-${tag}`;
        const axId = axolotl.submissionId;
        const older = {version: axolotl.publicationId};
        const row = dois.row(axId);

        await dois.goto();
        await dois.expand(row, axId);
        const firstDoi = await doiValue(dois.doiBox(row, MONOGRAPH));
        const tidesDoi = await doiValue(dois.doiBox(row, TIDES));
        const formatDoi = await doiValue(dois.doiBox(row, FORMAT_PDF));
        const fileDoi = await doiValue(dois.doiBox(row, FILE_ROW));

        // A new version: the expanded view still shows the published
        // version's DOI, with no "There are … versions." and no "View all"
        // (Rules 17, 20).
        await createVersion(page, tag, axId, 2);
        await dois.goto();
        await dois.expand(row, axId);
        await expect(dois.editButton(row)).toBeVisible();
        await expect(dois.doiBox(row, MONOGRAPH)).toHaveValue(firstDoi);
        await expect(dois.expanded(row)).not.toContainText(/There are \d+ versions/);
        await expect(dois.expanded(row).getByRole('button', {name: 'View all'})).toHaveCount(0);

        // "Assign DOIs" while version 2 waits: version 2 gets the chapter
        // "Shoals" with its page and the format "EPUB" with a file; under
        // "Never", "Assign DOIs" on the book and then the publish leave its
        // "Shoals" and "Format / EPUB" rows empty and its "EPUB / {file
        // name}" row with a DOI (Rules 5, 48).
        await (await openChapters(page, tag, axId)).addChapter(SHOALS, {chapterPage: true});
        await addFormat(page, tag, axId, 'EPUB', ARTICLE_PDF);
        await settings.goto('Setup');
        await settings.creationTimeSelect().selectOption({label: NEVER});
        await settings.save(settings.setup);
        await dois.goto();
        await dois.runBulk('Assign DOIs', [axId]);
        await dois.expectNotice(TEXT.assigned);
        await publishBook(page, tag, axId);
        await dois.goto();
        await dois.expand(row, axId);
        const epubFileDoi = await doiValue(dois.doiBox(row, EPUB_FILE_ROW));
        expect(epubFileDoi).not.toBe(fileDoi);
        await expect(dois.doiBox(row, SHOALS)).toHaveValue('');
        await expect(dois.doiBox(row, FORMAT_EPUB)).toHaveValue('');

        // The new version published: the same "DOI:" line (Rules 11, 43).
        // Control: before the change, the older version's page shows the
        // first DOI too.
        await expectBookDoi(reader, tag, axId, AXOLOTL, firstDoi);
        await expectBookDoi(reader, tag, axId, AXOLOTL, firstDoi, older);

        // Changed for every version (Rules 11, 43).
        await expect(dois.doiBox(row, TIDES)).toHaveValue(tidesDoi);
        await expect(dois.doiBox(row, FORMAT_PDF)).toHaveValue(formatDoi);
        await dois.startEditing(row);
        await dois.doiBox(row, MONOGRAPH).fill(changed);
        await dois.saveEditing(row);
        await dois.expectNotice(TEXT.updated);
        await expect(dois.doiBox(row, MONOGRAPH)).toHaveValue(changed);
        await expectBookDoi(reader, tag, axId, AXOLOTL, changed);
        await expectBookDoi(reader, tag, axId, AXOLOTL, changed, older);

        // A press's chapter and format: the view, now on the new version, held
        // their DOIs from before it (read above); "Tides"' DOI changed shows in
        // both versions' tables of contents, and "Shoals" has none (Rules 50,
        // 54).
        await dois.startEditing(row);
        await dois.doiBox(row, TIDES).fill(chapterChanged);
        await dois.saveEditing(row);
        await dois.expectNotice(TEXT.updated);
        await expect(dois.doiBox(row, TIDES)).toHaveValue(chapterChanged);
        await expectTocDoi(reader, tag, axId, TIDES, chapterChanged);
        await expectTocDoi(reader, tag, axId, SHOALS, null);
        await expectTocDoi(reader, tag, axId, TIDES, chapterChanged, older);

        // Cleared for every version: neither page shows the work's "DOI:"
        // line (Rules 10, 11, 18).
        await dois.startEditing(row);
        await dois.doiBox(row, MONOGRAPH).fill('');
        await dois.saveEditing(row);
        await dois.expectNotice(TEXT.updated);
        await expect(dois.doiBox(row, MONOGRAPH)).toHaveValue('');
        await expectBookDoi(reader, tag, axId, AXOLOTL, null);
        await expectBookDoi(reader, tag, axId, AXOLOTL, null, older);
        await reader.context().close();
    });

    test('S19: a press offers no registration agency', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s19', testInfo);
        const {manager, ada} = await seedPress(ompApi, tag, {doiPrefix: PREFIX});
        const axolotl = await seedBook(ompApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const row = dois.row(axolotl.submissionId);

        // The Plugins list: "Generic Plugins" holds "Static Pages Plugin"
        // and no agency plugin (Purpose; Rule 34).
        await settings.gotoPlugins('staticpagesplugin');
        await expect(settings.pluginRow('staticpagesplugin')).toContainText('Static Pages Plugin');
        await expect(settings.pluginRow('crossrefplugin')).toHaveCount(0);
        await expect(settings.pluginRow('dataciteplugin')).toHaveCount(0);
        await expect(page.locator('tr.gridRow').filter({hasText: /Crossref Manager Plugin|DataCite Manager Plugin/})).toHaveCount(0);

        // The "Registration" tab: the text and "Save" alone; "Saved" (Fields).
        await settings.goto('Registration');
        await expect(settings.registration).toContainText(TEXT.noAgency);
        await expect(settings.agencySelect()).toHaveCount(0);
        await expect(settings.registration.locator('input:visible, select:visible, textarea:visible')).toHaveCount(0);
        await expect(settings.registration.getByRole('button')).toHaveText(['Save']);
        await settings.save(settings.registration);

        // The DOIs page: no "Deposit All"; "Bulk Actions" with the three
        // marks and "Assign DOIs", without "Export DOIs" and "Deposit DOIs";
        // no agency box (Purpose; Rules 24, 36).
        await dois.goto();
        await expect(dois.bulkActionsButton()).toBeVisible();
        await expect(dois.depositAllButton()).toHaveCount(0);
        await dois.openBulkActions();
        for (const action of MARK_ACTIONS) await expect(dois.bulkItem(action)).toBeVisible();
        await expect(dois.bulkItem('Export DOIs')).toHaveCount(0);
        await expect(dois.bulkItem('Deposit DOIs')).toHaveCount(0);
        await dois.closeBulkActions();
        await dois.expand(row, axolotl.submissionId);
        await expect(dois.editButton(row)).toBeVisible();
        await doiValue(dois.doiBox(row, MONOGRAPH));
        await expect(dois.agencyPanel(row)).toHaveCount(0);

        // Control: "Mark DOIs Registered" works on the book (Rules 26, 31).
        await dois.runBulk('Mark DOIs Registered', [axolotl.submissionId]);
        await dois.expectNotice(TEXT.markedRegistered);
        await expect(dois.rowBadge(row)).toHaveText('Registered');
    });

    test('S20: no DOI for what is added, until the publish', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s20', testInfo);
        const {manager, ada} = await seedPress(ompApi, tag, {doiPrefix: PREFIX, enabledDoiTypes: ALL_KINDS});
        const axolotl = await seedBook(ompApi, tag, 'ax', ada, AXOLOTL, {decisions: TO_PRODUCTION, chapters: [{title: HARBOURS}]});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const axId = axolotl.submissionId;
        const row = dois.row(axId);
        const ADDED = [HARBOURS, FORMAT_EPUB, EPUB_FILE_ROW];

        // Control: before the format is added the "Monograph" row holds its
        // DOI, made at the stage move (Rule 5).
        await dois.goto();
        await dois.expand(row, axId);
        const bookDoi = await doiValue(dois.doiBox(row, MONOGRAPH));
        expect(await dois.doiTypes(row)).toEqual([MONOGRAPH, HARBOURS]);

        // A chapter's page and a format added: the three rows are there, their
        // boxes empty (Rules 5, 17, 45).
        await (await openChapters(page, tag, axId)).tickChapterPage(HARBOURS);
        await addFormat(page, tag, axId, 'EPUB', ARTICLE_PDF);
        await dois.goto();
        await dois.expand(row, axId);
        expect(await dois.doiTypes(row)).toEqual([MONOGRAPH, ...ADDED]);
        await expect(dois.doiBox(row, MONOGRAPH)).toHaveValue(bookDoi);
        for (const type of ADDED) await expect(dois.doiBox(row, type), type).toHaveValue('');

        // Published: each empty row holds a "Default" DOI of its own, the
        // "Monograph" row the one it had (Rules 5, 6a, 48).
        const logBefore = await activityLines(page, tag, axId);
        await publishBook(page, tag, axId);
        await dois.goto();
        await dois.expand(row, axId);
        const made = [];
        for (const type of ADDED) made.push(await doiValue(dois.doiBox(row, type)));
        expect(new Set(made).size, 'three different DOIs').toBe(3);
        await expect(dois.doiBox(row, MONOGRAPH)).toHaveValue(bookDoi);

        // The Activity Log: the publish adds "The submission was published."
        // and the file's "The metadata for file … was edited by …", and no
        // "Submission metadata updated" (Side effects).
        const {gained} = linesGained(logBefore, await activityLines(page, tag, axId));
        const events = gained.map((l) => l.event);
        expect(events).toContain(PUBLISHED_EVENT);
        expect(events).toContain(`The metadata for file "article.pdf" was edited by ${manager}.`);
        expect(events).not.toContain(METADATA_EVENT);
    });

    test('S21: a declined submission\'s DOI', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s21', testInfo);
        const {manager, ada, mary} = await seedPress(ompApi, tag, {doiPrefix: PREFIX});
        const accepted = {decisions: ['sendExternalReview', 'accept']};
        const axolotl = await seedBook(ompApi, tag, 'ax', ada, AXOLOTL, accepted);
        const tardigrade = await seedBook(ompApi, tag, 'ta', mary, TARDIGRADE, accepted);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const axId = axolotl.submissionId;
        const axRow = dois.row(axId);
        const taRow = dois.row(tardigrade.submissionId);
        const REVIEW = /^External Review/;

        // Before: both listed, their "Monograph" rows each holding a DOI
        // (Rules 5, 15).
        await dois.goto();
        await expectListed(dois, [AXOLOTL, TARDIGRADE]);
        await dois.expand(axRow, axId);
        await dois.expand(taRow, tardigrade.submissionId);
        const axDoi = await doiValue(dois.doiBox(axRow, MONOGRAPH));
        const taDoi = await doiValue(dois.doiBox(taRow, MONOGRAPH));

        // "Cancel Copyediting", back at Review; "Decline Submission"; "Revert
        // Decline", at Review again: after each the DOIs page does not list
        // it. Control: it lists "Tardigrade desiccation", which nobody
        // declined, with the same DOI throughout (Rules 5, 15).
        for (const [stage, decision, landing] of [
            ['Copyediting', 'Cancel Copyediting', REVIEW],
            [REVIEW, 'Decline Submission', 'Declined'],
            ['Declined', 'Revert Decline', REVIEW],
        ]) {
            await recordDecision(page, tag, axId, stage, decision, landing);
            await dois.goto();
            await expectListed(dois, [TARDIGRADE]);
            await dois.expand(taRow, tardigrade.submissionId);
            await expect(dois.doiBox(taRow, MONOGRAPH), decision).toHaveValue(taDoi);
        }

        // "Accept Submission": listed again with the DOI it had before "Cancel
        // Copyediting" (Rules 5, 15).
        await recordDecision(page, tag, axId, REVIEW, 'Accept Submission', 'Copyediting');
        await dois.goto();
        await expectListed(dois, [AXOLOTL, TARDIGRADE]);
        await dois.expand(axRow, axId);
        await expect(dois.doiBox(axRow, MONOGRAPH)).toHaveValue(axDoi);
        await dois.expand(taRow, tardigrade.submissionId);
        await expect(dois.doiBox(taRow, MONOGRAPH)).toHaveValue(taDoi);
    });
});
