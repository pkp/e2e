// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U45-dois.spec.js
 *
 * DOIs — the OPS suite of stable-3_5_0, one test per canonical scenario the
 * spec runs on a preprint server (S1–S10, S20, S21 common; S11 {OPS}; S12,
 * S22 {OJS OPS}; S13 {OJS OPS} is in `tests/serial/U45-dois.spec.js`), in the
 * preprint server's own words: the Preprint Server Manager, "Post", the
 * "Preprints" tab with its list "Preprint DOIs", the row type "Preprint", the
 * kinds "Preprints" and "Preprint galleys, such as a published PDF", "Upon
 * reaching the production stage" (acting at the preprint's final "Submit").
 * A bullet badged {OJS} or {OMP}, or marked for a journal and a press, inside
 * one of them is not run here: a preprint server has no manager-level role
 * but the Preprint Server Manager, so S1 and S2 have no Editor.
 * Spec: lines/stable-3_5_0/docs/specs/U45-dois.md
 *
 * Deliberately NOT covered (register IDs; PRINCIPLES M3): A2, A3, A4, A5, A7,
 * A8, A9, A10, A12, A14, A15, A16, A19, A20, A21, A22, A24, A29, A32, A34,
 * A35, A36, A37, OPS1, OPS2, OPS3, OPS5, OPS6, OPS8, OPS9, OPS10. (The OJS
 * and OMP entries are the other apps'.) A `test.fixme` beside S22 stands for
 * a fault of this version alone (Rule 29b).
 *
 * Seeding: scenario endpoints only (footnote sc); publicknowledge is read,
 * never changed (S1). Every other scenario has a scratch server of its own
 * with throwaway accounts (the username twice as password). A seeded preprint
 * without `published` is submitted and waits in Production, unposted. The DOI
 * settings, the agency choice and the plugin row are driven on screen only
 * where the scenario tests them; second versions, posts, the future date, the
 * decisions and S20's galley are made on screen. A DOI typed by hand carries
 * the run's tag after the spec's example value ("10.1234/e2e-a1-{tag}"): a
 * DOI is unique on the whole install (Rule 9), and the fleet's database
 * outlives a run.
 *
 * An item's status is its row's badge: no row of the expanded view shows one
 * (Rule 31). This file never runs the background jobs, so a deposited DOI
 * reads "Submitted" (S22). The test installs cannot reach crossref.org, so
 * "Export DOIs" downloads nothing there: S22 reads its files through
 * `support/doi-file.js`, the export code the button runs with the format
 * check off. Every absence is read settled (the list's own fetch, the
 * action's answer) with a positive control taken the same way (M4, M6); the
 * mail catcher's silence is bounded by a password-reset message sent to the
 * server's own manager after the actions (A8).
 */
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {doiFile} = require('../../../../shared/playwright/support/doi-file.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {ArticleLandingPage} = require('../../../../shared/playwright/pages/ArticleLandingPages.js');
const {UploadWizard} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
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
    crossrefRecords,
} = require('../../../../shared/playwright/pages/DoisPages.js');
const {GalleyFilesPage} = require('../pages/SubmissionFilesPages.js');
const {
    PublicationScreen,
    createNewVersion,
    postPreprint,
    saveDatePosted,
    unpostPreprint,
} = require('../pages/PublicationPages.js');
const {wizardUrl, expectWizardOpen, completeAndSubmitDraft} = require('../pages/SubmissionWizardPages.js');
const {ProductionStagePage} = require('../pages/ProductionStagePages.js');
const {DecisionPage} = require('../pages/DecisionPage.js');

const SERVER = 'publicknowledge';
const PREFIX = '10.1234';
const MADE = defaultDoiPattern(PREFIX);
const STARTS_WITH_PREFIX = new RegExp(`^${PREFIX.replace('.', '\\.')}/`);
const PREPRINT = 'Preprint';
const AXOLOTL = 'Axolotl limb memory';
const TARDIGRADE = 'Tardigrade desiccation';
const CORAL = 'Coral spawning';
/**
 * S22's works as the "Title", "Subtitle" and "Abstract" boxes store them
 * (footnote sc). The editor stores a line break between one paragraph or list
 * item and the next, which is what keeps their words apart in the file.
 */
const TARDIGRADE_SAVED = {
    title: {en: 'Tardigrade <i>desiccation</i>', fr_CA: 'Dessiccation des tardigrades'},
    subtitle: {en: 'rocks &amp; sand'},
};
const ROTIFER_SAVED = {
    title: 'Rotifer <em>dormancy</em> and <strong>revival</strong>',
    subtitle: '<i>a life on hold</i>',
    abstract: {
        en: [
            '<p>Rotifers dry out <em>slowly</em> and keep their <strong>DNA</strong> whole.</p>',
            '<p>They need 10<sup>3</sup> times less O<sub>2</sub>, dormant for years.</p>',
            '<ul>',
            '<li>drying</li>',
            '<li>rehydration</li>',
            '</ul>',
        ].join('\n'),
        fr_CA: '<p>Les rotifères sèchent lentement.</p>',
    },
};
const GALLEYS = 'Preprint galleys, such as a published PDF';
const KINDS = ['Preprints', GALLEYS];
const PRODUCTION = 'Upon reaching the production stage';
const PUBLICATION = 'Upon publication';
const NEVER = 'Never';
const VERSIONING_YES = 'Yes, assign a unique DOI to every version of a preprint.';
const METADATA_EVENT = 'Submission metadata updated';
const POSTED_EVENT = 'The submission was posted.';
const FUTURE = '2030-01-01';
const DEPOSITOR = {depositorName: 'Public Knowledge Project', depositorEmail: 'doi@mail.test'};
const PREPRINT_FILE = 'preprint.pdf';
const GALLEY_FILE = path.join(__dirname, '..', 'fixtures', 'files', PREPRINT_FILE);
const PDF_GALLEY = [{label: 'PDF', file: PREPRINT_FILE}];
/** "DOIs for all versions": a block's heading, a version posted (or posted once) and one never posted (Rule 20). */
const datedVersion = (n) => new RegExp(`^\\s*Version ${n} \\(\\d{4}-\\d{2}-\\d{2}\\)\\s*$`);
const unpublishedVersion = (n) => new RegExp(`^\\s*Version ${n} Unpublished\\s*$`);

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u45${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/**
 * Seed a scratch preprint server with a throwaway Preprint Server Manager
 * ("Mona Manager") and the Authors "Ada Lovelace" and "Mary Anning"; the
 * other keys go to the context scenario as given. It names its section: a
 * server's own one answers 500 on the workflow's "Title & Abstract" here.
 */
async function seedServer(opsApi, tag, keys = {}) {
    const users = [
        user(`${tag}mg`, 'Mona', 'Manager', ['manager']),
        user(`${tag}al`, 'Ada', 'Lovelace', ['author']),
        user(`${tag}ma`, 'Mary', 'Anning', ['author']),
    ];
    await opsApi.createContext({tag, users, sections: [{title: 'Preprints', abbrev: 'PRE'}], ...keys});
    return {manager: `${tag}mg`, ada: `${tag}al`, mary: `${tag}ma`};
}

/** Seed a preprint on the scratch server `tag`. */
async function seedPreprint(opsApi, tag, key, submitter, title, rest = {}) {
    return opsApi.createSubmission({tag: `${tag}${key}`, context: tag, submitter, title, ...rest});
}

/** A page as `username`, every browser dialog accepted, the notices recorded. */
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

/** The list shown holds exactly the preprints titled `titles`, in any order. */
async function expectListed(dois, titles) {
    await expect
        .poll(async () => (await dois.rowNames()).map((n) => n.replace(/^.* — /, '')).sort(), {timeout: 30_000})
        .toEqual([...titles].sort());
}

/**
 * A preprint's page signed out: its "DOI:" line reads `doi`, or (null) it
 * has none, the page's title heading being the positive control.
 */
async function expectReaderDoi(reader, tag, submissionId, doi, {version} = {}) {
    const landing = new ArticleLandingPage(reader, tag, {op: 'preprint'});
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

/** Open a preprint's workflow on a page of its "Preprint" group, at its newest version. */
async function openPreprintPage(page, tag, submissionId, label = 'Title & Abstract') {
    const frame = new WorkflowPage(page, tag, {labels: {publicationGroup: 'Preprint'}});
    await frame.gotoEditorial(submissionId);
    await frame.selectPage(label);
    await frame.expectVersionLoaded();
    return frame;
}

/** Post a preprint's newest version. */
async function post(page, tag, submissionId) {
    await openPreprintPage(page, tag, submissionId);
    await postPreprint(page);
}

/** Unpost a preprint's newest version. */
async function unpost(page, tag, submissionId) {
    await openPreprintPage(page, tag, submissionId);
    await unpostPreprint(page);
}

/** "Create New Version" on a posted preprint. */
async function newVersion(page, tag, submissionId) {
    await openPreprintPage(page, tag, submissionId);
    await createNewVersion(page);
}

/** Open a preprint's "DOIs for all versions" window on a fresh DOIs page. */
async function openAllVersions(dois, submissionId) {
    await dois.goto();
    const row = dois.row(submissionId);
    await dois.expand(row, submissionId);
    await dois.openVersionsWindow(row);
}

/** Add a galley with a file on the workflow's "Galleys" page ("Add galley", the upload wizard to "Complete"). */
async function addGalley(page, appContext, tag, submissionId, label) {
    const frame = new WorkflowPage(page, tag, {appContext, labels: {publicationGroup: 'Preprint'}});
    const galleys = new GalleyFilesPage(page, frame);
    await galleys.open(submissionId);
    await galleys.expectLabels([]);
    await galleys.addGalley(label);
    const wizard = new UploadWizard(page, 'Upload a File Ready for Publication');
    await wizard.expectOpen();
    await galleys.listReloadedAfter(() =>
        wizard.uploadOne({component: 'Preprint Text', file: GALLEY_FILE, name: PREPRINT_FILE})
    );
    await galleys.expectLabels([label]);
}

/**
 * Record a decision from the preprint's "Production" entry ("Decline
 * Submission", "Revert Decline"): the wizard's one "Notify Authors" step,
 * then "Record Decision" up to the completion window titled `done`, and
 * back to the workflow.
 */
async function recordProductionDecision(page, appContext, tag, submissionId, button, done) {
    const stage = new ProductionStagePage(page, tag, {appContext});
    await stage.gotoProduction(submissionId);
    await stage.decisionButton(button).click();
    const decision = new DecisionPage(page);
    await decision.expectOpen(button);
    await decision.recordDecision(done);
    await decision.viewSubmission();
    await stage.frame.expectOpen(submissionId);
}

/** The Activity Log's lines of `event`, read on the preprint's workflow and the window closed. */
async function activityLines(page, appContext, tag, submissionId, event = METADATA_EVENT) {
    const frame = new WorkflowPage(page, tag, {appContext, labels: {publicationGroup: 'Preprint'}});
    await frame.gotoEditorial(submissionId);
    const log = new ActivityLogWindow(page, frame);
    await log.open();
    const lines = await log.linesWith(event);
    await log.close();
    return lines;
}

/** The Activity Log gained `added` lines of `event` since `before`, each under the manager's name (Side effects). */
function expectGained(after, before, added) {
    const byManager = (lines) => lines.filter((l) => l.user === 'Mona Manager').length;
    expect(after.length - before.length, 'the Activity Log lines gained').toBe(added);
    expect(byManager(after) - byManager(before), 'the lines gained under the manager\'s name').toBe(added);
}

/**
 * The mail catcher's silence for `recipients`, bounded by a positive
 * control: a password reset for the server's own manager, asked on the
 * server's "Forgot your password?" page after the actions (A8). The
 * manager's inbox then holds that one message and nothing else.
 */
async function expectNoMailBesidesControl(browser, baseURL, pkpMail, tag, manager, others) {
    const visitor = await readerPage(browser, baseURL);
    await visitor.goto(`/index.php/${tag}/login/lostPassword`);
    await visitor.locator('form#lostPasswordForm input#email').fill(mailOf(manager));
    await visitor.locator('form#lostPasswordForm').getByRole('button', {name: 'Reset Password'}).click();
    await pkpMail.find({to: mailOf(manager), subject: 'Password Reset Confirmation'});
    expect(await pkpMail.count({to: mailOf(manager)}), 'the manager received the control alone').toBe(1);
    for (const other of others) {
        expect(await pkpMail.count({to: mailOf(other)}), `no mail to ${other}`).toBe(0);
    }
    await visitor.context().close();
}

/** Expand a row, replace its `type` box's DOI and "Save": "DOI(s) successfully updated" and the box holds it (Rule 18). */
async function typeDoi(dois, submissionId, type, value) {
    const row = dois.row(submissionId);
    await dois.expand(row, submissionId);
    await dois.startEditing(row);
    await dois.doiBox(row, type).fill(value);
    await dois.saveEditing(row);
    await dois.expectNotice(TEXT.updated);
    await expect(dois.doiBox(row, type)).toHaveValue(value);
}

/** A text of the Crossref file with its line ends and indentation folded. */
const folded = (text) => text.replace(/\s+/g, ' ').trim();

/** "Registration Agency" shows the choice `label` (Rule 34). */
async function expectAgency(settings, label) {
    await expect(settings.agencySelect().locator('option:checked')).toHaveText(new RegExp(`^\\s*${label}\\s*$`), {timeout: 30_000});
}

test.describe('DOIs', () => {
    test('S1: who opens the DOIs page, on a preprint server without a prefix', async ({browser, baseURL, asUser}) => {
        test.setTimeout(240_000);
        const manager = await pageAs(asUser, 'manager.maya');
        const dois = new DoisPage(manager, SERVER);

        // The Preprint Server Manager's DOIs page, from the side menu: headed
        // "DOIs", under the prefix warning; "Bulk Actions" offers no "Assign
        // DOIs" while it offers "Mark DOIs Registered" (Rules 2, 24).
        await manager.goto(`/index.php/${SERVER}/user/profile`);
        await expectSideMenu(manager);
        await expect(sideMenuEntry(manager, 'DOIs')).toHaveCount(1);
        await openDoisFromSideMenu(manager);
        await expect(manager).toHaveURL(new RegExp(`/index\\.php/${SERVER}(/en)?/dois`));
        await expect(dois.heading()).toBeVisible();
        await expect(dois.prefixWarning()).toHaveText(TEXT.prefixWarning, {useInnerText: true});
        await dois.expectListSettled();
        await dois.openBulkActions();
        await expect(dois.bulkItem('Mark DOIs Registered')).toBeVisible();
        await expect(dois.bulkItem('Assign DOIs')).toHaveCount(0);
        await dois.closeBulkActions();

        // "Add DOI prefix": Settings › Distribution › "DOIs" with the box and
        // "Preprints" ticked and "DOI Prefix" empty (Rule 2); left unsaved.
        const settings = new DoiSettings(manager, SERVER);
        await dois.addPrefixLink().click();
        await expect(manager).toHaveURL(/\/management\/settings\/distribution#dois/);
        await settings.openSideTab('Setup');
        await expect(settings.enableBox()).toBeChecked();
        await expect(settings.kindBox('Preprints')).toBeChecked();
        await expect(settings.prefixBox()).toHaveValue('');

        // Moderator, Author, Reader: no "DOIs" in the side menu (each
        // one's own first entry on screen), and the address answers the
        // access-denied page (Actors row 2).
        for (const [username, entry] of [
            ['sectioneditor.ana', 'Editor Dashboard'],
            ['author.alex', 'My Submissions as Author'],
            ['reader.rosa', 'New Submission'],
        ]) {
            const page = await pageAs(asUser, username);
            await page.goto(`/index.php/${SERVER}/user/profile`);
            await expectSideMenu(page);
            await expect(sideMenuEntry(page, entry), username).toHaveCount(1);
            await expect(sideMenuEntry(page, 'DOIs'), username).toHaveCount(0);
            await new DoisPage(page, SERVER).gotoExpectingDenied(TEXT.roleDenied);
        }

        // Signed out: the Login page (Actors row 2).
        const visitor = await readerPage(browser, baseURL);
        await new DoisPage(visitor, SERVER).gotoExpectingLogin();
        await visitor.context().close();

        // Control: the Preprint Server Manager again: the page opens (Actors
        // row 2).
        await dois.goto();
        await expect(dois.heading()).toBeVisible();
        await expect(dois.listTitle()).toHaveText('Preprint DOIs');
    });

    test('S2: save a DOI prefix', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s2', testInfo);
        const {manager} = await seedServer(opsApi, tag);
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

        // The "Setup" tab as it arrives: the "DOIs" box ticked (its sentence
        // is OPS1's, not read), the preprint server's kinds with the first
        // ticked, no prefix, "Upon reaching the production stage" among its
        // three options and no other, "Default", versioning "Yes" (Fields).
        await settings.goto('Setup');
        await expect(settings.enableBox()).toBeChecked();
        expect(await settings.kinds()).toEqual(KINDS.map((label, i) => ({label, checked: i === 0})));
        await expect(settings.prefixBox()).toHaveValue('');
        expect(await settings.creationTimeShown()).toBe(PRODUCTION);
        expect(await settings.creationTimeOptions()).toEqual([PRODUCTION, PUBLICATION, NEVER]);
        await expect(settings.formatRadio('Default - Automatically generates a unique eight-character suffix')).toBeChecked();
        await expect(settings.versioningGroup().getByRole('radio', {name: VERSIONING_YES, exact: true})).toBeChecked();
        await expect(settings.versioningRadio('No')).not.toBeChecked();

        // No prefix: "Upon publication", "Save": refused under "DOI Prefix",
        // and nothing is saved, read after a reload (Rule 3; A1).
        await settings.creationTimeSelect().selectOption({label: PUBLICATION});
        await settings.saveRefused(settings.setup, settings.prefixBox(), TEXT.prefixRequired);
        await expect(settings.savedStatus(settings.setup)).toHaveCount(0);
        await settings.goto('Setup');
        expect(await settings.creationTimeShown()).toBe(PRODUCTION);
        await settings.creationTimeSelect().selectOption({label: PUBLICATION});

        // A malformed prefix: "10.123", then "10.1234/" (Fields).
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

        // The DOIs page, from the side menu: no prefix warning, "Assign DOIs"
        // offered (Rules 2, 25).
        await openDoisFromSideMenu(page);
        await dois.expectListSettled();
        await expect(dois.prefixWarning()).toHaveCount(0);
        await dois.openBulkActions();
        await expect(dois.bulkItem('Assign DOIs')).toBeVisible();
        await dois.closeBulkActions();
    });

    test('S3: the list: rows, search and filters', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s3', testInfo);
        const {manager, ada, mary} = await seedServer(opsApi, tag, {doiPrefix: PREFIX, doiCreationTime: 'publication'});
        const axolotl = await seedPreprint(opsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const tardigrade = await seedPreprint(opsApi, tag, 'ta', mary, TARDIGRADE);
        const coral = await seedPreprint(opsApi, tag, 'co', mary, CORAL);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const all = [AXOLOTL, TARDIGRADE, CORAL];

        // The page: headed "DOIs", one tab "Preprints"; the list "Preprint
        // DOIs" with "Search" and "Bulk Actions" and no "Deposit All"; the
        // "Filters" column (Fields; Rule 14).
        await page.goto(`/index.php/${tag}/user/profile`);
        await openDoisFromSideMenu(page);
        await dois.expectListSettled();
        await expect(dois.tabs()).toHaveText(['Preprints']);
        await expect(dois.tab('Issues')).toHaveCount(0);
        await expect(dois.tabHeading()).toHaveText('Preprints');
        await expect(dois.listTitle()).toHaveText('Preprint DOIs');
        await expect(dois.searchBox()).toBeVisible();
        await expect(dois.bulkActionsButton()).toBeVisible();
        await expect(dois.depositAllButton()).toHaveCount(0);
        await expect(dois.filtersHeading()).toBeVisible();

        // Which preprints are listed: all three, the posted one and the two
        // submitted and not posted (Rule 15).
        await expectListed(dois, all);

        // A posted preprint's row (Rules 16, 17, 31).
        const axRow = dois.row(axolotl.submissionId);
        await expect(dois.rowCheckbox(axRow)).toBeVisible();
        await expect(dois.rowLink(axRow)).toHaveText(new RegExp(`^\\s*Lovelace — ${AXOLOTL}\\s*$`));
        await expect(dois.rowLink(axRow)).toHaveAttribute('target', '_blank');
        await expect(dois.rowLink(axRow)).toHaveAttribute('href', new RegExp(`/index\\.php/${tag}/preprint/view/${axolotl.submissionId}(/|$)`));
        await expect(dois.rowActions(axRow)).toContainText(String(axolotl.submissionId));
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');
        await dois.expand(axRow, axolotl.submissionId);
        await expect(dois.columnHeaders(axRow)).toHaveText(TEXT.columns);
        expect(await dois.doiTypes(axRow)).toEqual([PREPRINT]);
        const axDoi = await doiValue(dois.doiBox(axRow, PREPRINT), STARTS_WITH_PREFIX);
        await expect(dois.editButton(axRow)).toHaveText('Edit');

        // An unposted preprint's row (Rules 16, 17).
        const taRow = dois.row(tardigrade.submissionId);
        await expect(dois.rowBadge(taRow)).toHaveText('Unpublished');
        await dois.expand(taRow, tardigrade.submissionId);
        await expect(dois.doiBox(taRow, PREPRINT)).toHaveValue('');

        // Search: typing alone sends nothing and changes nothing; Enter
        // narrows; "Clear search phrase" brings the others back; "Anning"
        // finds both of her preprints; a DOI finds its preprint alone
        // (Fields, "Search"; Rule 21).
        /** @type {string[]} */
        const phrases = [];
        page.on('request', (r) => {
            const phrase = r.url().includes('/api/v1/submissions?') ? new URL(r.url()).searchParams.get('searchPhrase') : null;
            if (phrase) phrases.push(phrase);
        });
        await dois.searchBox().fill('Axolotl');
        await expectListed(dois, all);
        await dois.search('Axolotl');
        expect(phrases, 'only the Enter sent the phrase').toEqual(['Axolotl']);
        await expectListed(dois, [AXOLOTL]);
        await expect(dois.clearSearchButton()).toBeVisible();
        await dois.clearSearch();
        await expect(dois.searchBox()).toHaveValue('');
        await expectListed(dois, all);
        await dois.search('Anning');
        await expectListed(dois, [TARDIGRADE, CORAL]);
        await dois.clearSearch();
        await expectListed(dois, all);
        await dois.search(axDoi);
        await expectListed(dois, [AXOLOTL]);
        await dois.clearSearch();
        await expectListed(dois, all);

        // "Status" filters (Rule 22).
        await dois.pressFilter('Needs DOI');
        await expect(dois.clearFilterButton('Needs DOI')).toBeVisible();
        await expectListed(dois, [TARDIGRADE, CORAL]);
        await dois.pressFilter('DOI Assigned');
        await expect(dois.clearFilterButton('DOI Assigned')).toBeVisible();
        await expect(dois.clearFilterButton('Needs DOI')).toHaveCount(0);
        await expectListed(dois, [AXOLOTL]);
        await dois.clearFilter('DOI Assigned');
        await expect(dois.clearFilterButton('DOI Assigned')).toHaveCount(0);
        await expectListed(dois, all);

        // "Registration" filters (Rule 22).
        await dois.pressFilter('Unregistered');
        await expect(dois.clearFilterButton('Unregistered')).toBeVisible();
        await expectListed(dois, [AXOLOTL]);
        await dois.pressFilter('Unregistered');
        await expect(dois.clearFilterButton('Unregistered')).toHaveCount(0);
        await expectListed(dois, all);

        // "Publication Status": "Unpublished" drops the posted preprint;
        // lifted, then "Posted" keeps it alone; lifted, all three are back
        // (Fields, "Filters").
        await dois.pressFilter('Unpublished');
        await expect(dois.clearFilterButton('Unpublished')).toBeVisible();
        await expectListed(dois, [TARDIGRADE, CORAL]);
        await dois.pressFilter('Unpublished');
        await expect(dois.clearFilterButton('Unpublished')).toHaveCount(0);
        await expectListed(dois, all);
        await dois.pressFilter('Posted');
        await expect(dois.clearFilterButton('Posted')).toBeVisible();
        await expectListed(dois, [AXOLOTL]);
        await dois.pressFilter('Posted');
        await expect(dois.clearFilterButton('Posted')).toHaveCount(0);
        await expectListed(dois, all);

        // "Unregistered" beside "Publication Status", an unposted preprint
        // having a DOI too: "Unregistered" lifts "Posted"; "Unpublished"
        // chosen after it stands beside it (Rules 22, 25).
        await dois.runBulk('Assign DOIs', [tardigrade.submissionId]);
        await dois.expectNotice(TEXT.assigned);
        await dois.pressFilter('Posted');
        await expect(dois.clearFilterButton('Posted')).toBeVisible();
        await expectListed(dois, [AXOLOTL]);
        await dois.pressFilter('Unregistered');
        await expect(dois.clearFilterButton('Unregistered')).toBeVisible();
        await expect(dois.clearFilterButton('Posted')).toHaveCount(0);
        await expectListed(dois, [AXOLOTL]);
        await dois.pressFilter('Unpublished');
        await expect(dois.clearFilterButton('Unpublished')).toBeVisible();
        await expect(dois.clearFilterButton('Unregistered')).toBeVisible();
        await expectListed(dois, [TARDIGRADE]);

        // Control: the page reloaded with no filter chosen lists all three,
        // "Coral spawning" "Unpublished" with an empty box (Rules 15, 16, 17).
        await dois.reload();
        await expect(dois.clearFilterButton('Unpublished')).toHaveCount(0);
        await expect(dois.clearFilterButton('Unregistered')).toHaveCount(0);
        await expectListed(dois, all);
        const coRow = dois.row(coral.submissionId);
        await expect(dois.rowBadge(coRow)).toHaveText('Unpublished');
        await dois.expand(coRow, coral.submissionId);
        await expect(dois.doiBox(coRow, PREPRINT)).toHaveValue('');
    });

    test('S4: DOIs made at the preprint\'s final "Submit"', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s4', testInfo);
        const {manager, mary} = await seedServer(opsApi, tag, {doiPrefix: PREFIX});
        const tardigrade = await seedPreprint(opsApi, tag, 'ta', mary, TARDIGRADE, {submitted: false});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const row = dois.row(tardigrade.submissionId);

        // Control: before the "Submit" the "DOI Assigned" filter keeps
        // nothing, its settled list showing the empty line (Rules 5, 22;
        // OPS5 not read).
        await dois.goto();
        await dois.pressFilter('DOI Assigned');
        await expect(dois.clearFilterButton('DOI Assigned')).toBeVisible();
        await expect(dois.emptyLine()).toBeVisible();
        await expect(row).toHaveCount(0);

        // The Author finishes the draft with the wizard's final "Submit"
        // (Rule 5).
        const author = await pageAs(asUser, mary);
        await author.goto(wizardUrl(tag, tardigrade.submissionId));
        await expectWizardOpen(author);
        await completeAndSubmitDraft(author, {galley: true});

        // The made DOI: listed "Unpublished"; its "Preprint" row holds a
        // "Default" DOI (Rules 5, 6a, 15, 16); the "DOI Assigned" filter now
        // keeps it (the control's other end).
        await dois.goto();
        await expect(dois.rowLink(row)).toHaveText(new RegExp(`— ${TARDIGRADE}\\s*$`));
        await expect(dois.rowBadge(row)).toHaveText('Unpublished');
        await dois.expand(row, tardigrade.submissionId);
        expect(await dois.doiTypes(row)).toEqual([PREPRINT]);
        await expect(dois.doiBox(row, PREPRINT)).toHaveValue(MADE);
        await dois.pressFilter('DOI Assigned');
        await expectListed(dois, [TARDIGRADE]);
    });

    test('S5: DOIs made at posting, a galley\'s included', async ({browser, baseURL, asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s5', testInfo);
        const {manager, ada, mary} = await seedServer(opsApi, tag, {
            doiPrefix: PREFIX,
            doiCreationTime: 'publication',
            enabledDoiTypes: ['publication', 'representation'],
        });
        const axolotl = await seedPreprint(opsApi, tag, 'ax', ada, AXOLOTL, {galleys: PDF_GALLEY});
        const tardigrade = await seedPreprint(opsApi, tag, 'ta', mary, TARDIGRADE, {galleys: PDF_GALLEY});
        const coral = await seedPreprint(opsApi, tag, 'co', mary, CORAL);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const axRow = dois.row(axolotl.submissionId);
        const taRow = dois.row(tardigrade.submissionId);
        const coRow = dois.row(coral.submissionId);

        // Before posting: all "Unpublished"; the "Preprint" row empty (Rules
        // 5, 16, 17).
        await dois.goto();
        for (const row of [axRow, taRow, coRow]) await expect(dois.rowBadge(row)).toHaveText('Unpublished');
        await dois.expand(axRow, axolotl.submissionId);
        await expect(dois.doiBox(axRow, PREPRINT)).toHaveValue('');

        // Posted, with "Post".
        const logBefore = await activityLines(page, appContext, tag, axolotl.submissionId);
        await post(page, tag, axolotl.submissionId);

        // The made DOIs: "Unregistered"; the "Preprint" and "PDF" rows each a
        // "Default" DOI, the two different (Rules 5, 6a, 17, 31).
        await dois.goto();
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');
        await dois.expand(axRow, axolotl.submissionId);
        expect(await dois.doiTypes(axRow)).toEqual([PREPRINT, 'PDF']);
        const preprintDoi = await doiValue(dois.doiBox(axRow, PREPRINT));
        const madeGalleyDoi = await doiValue(dois.doiBox(axRow, 'PDF'));
        expect(madeGalleyDoi).not.toBe(preprintDoi);

        // The reader's page: "DOI:" with the preprint's DOI as a link
        // (Rule 43; Actors row 4).
        const reader = await readerPage(browser, baseURL);
        await expectReaderDoi(reader, tag, axolotl.submissionId, preprintDoi);
        await reader.context().close();

        // The Activity Log: one more "Submission metadata updated", under the
        // Preprint Server Manager who posted it (Side effects).
        const logPosted = await activityLines(page, appContext, tag, axolotl.submissionId);
        expectGained(logPosted, logBefore, 1);

        // Published for a future date: "Date Posted" saved, posted, "Status:
        // Scheduled"; its "Preprint" row holds a DOI at once (Rule 5).
        const frame = await openPreprintPage(page, tag, coral.submissionId, 'Preprint entry');
        await saveDatePosted(new PublicationScreen(page), FUTURE);
        await postPreprint(page, {after: 'Unschedule'});
        await frame.expectPublicationStatus('Scheduled');
        await dois.goto();
        await dois.expand(coRow, coral.submissionId);
        await expect(dois.doiBox(coRow, PREPRINT)).toHaveValue(MADE);

        // A galley's DOI by hand: emptied, typed, changed, emptied again,
        // then made by "Assign DOIs", the preprint's own DOI staying; none of
        // these adds a line to the Activity Log (Rules 18, 25; Side effects).
        await typeDoi(dois, axolotl.submissionId, 'PDF', '');
        await typeDoi(dois, axolotl.submissionId, 'PDF', `${PREFIX}/e2e-g1-${tag}`);
        await typeDoi(dois, axolotl.submissionId, 'PDF', `${PREFIX}/e2e-g3-${tag}`);
        await typeDoi(dois, axolotl.submissionId, 'PDF', '');
        await dois.runBulk('Assign DOIs', [axolotl.submissionId]);
        await dois.expectNotice(TEXT.assigned);
        await dois.expand(axRow, axolotl.submissionId);
        const galleyDoi = await doiValue(dois.doiBox(axRow, 'PDF'));
        await expect(dois.doiBox(axRow, PREPRINT)).toHaveValue(preprintDoi);
        expectGained(await activityLines(page, appContext, tag, axolotl.submissionId), logPosted, 0);

        // Search by the galley's DOI: the preprint alone; "10.1234/" lists
        // the two that have a DOI and not the one without (Rule 21).
        await dois.goto();
        await dois.search(galleyDoi);
        await expectListed(dois, [AXOLOTL]);
        await dois.search(`${PREFIX}/`);
        await expectListed(dois, [AXOLOTL, CORAL]);

        // The galley kind unticked: its DOI finds nothing, the preprint's
        // still finds it (Rule 21).
        const settings = new DoiSettings(page, tag);
        await settings.goto('Setup');
        await settings.kindBox(GALLEYS).uncheck();
        await settings.save(settings.setup);
        await dois.goto();
        await dois.search(galleyDoi);
        await expect(dois.emptyLine()).toContainText(TEXT.noItemsFound);
        await expect(dois.rows()).toHaveCount(0);
        await dois.search(preprintDoi);
        await expectListed(dois, [AXOLOTL]);

        // Control: the unposted preprint still has an empty "Preprint" row
        // (Rule 5).
        await dois.goto();
        await dois.expand(taRow, tardigrade.submissionId);
        await expect(dois.doiBox(taRow, PREPRINT)).toHaveValue('');
    });

    test('S6: "Never", then "Assign DOIs"; DOIs switched off', async ({browser, baseURL, asUser, opsApi, pkpMail, appContext}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s6', testInfo);
        const {manager, ada, mary} = await seedServer(opsApi, tag, {
            doiPrefix: PREFIX,
            doiCreationTime: 'never',
            doiVersioning: false,
        });
        const axolotl = await seedPreprint(opsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const tardigrade = await seedPreprint(opsApi, tag, 'ta', mary, TARDIGRADE, {published: true});
        const coral = await seedPreprint(opsApi, tag, 'co', mary, CORAL, {published: true});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const reader = await readerPage(browser, baseURL);
        const logBefore = await activityLines(page, appContext, tag, axolotl.submissionId);

        // Posted without a DOI: all three "Needs DOI"; the reader's page has
        // no "DOI:" line (Rules 5, 31, 43).
        await dois.goto();
        const axRow = dois.row(axolotl.submissionId);
        const taRow = dois.row(tardigrade.submissionId);
        const coRow = dois.row(coral.submissionId);
        for (const row of [axRow, taRow, coRow]) await expect(dois.rowBadge(row)).toHaveText('Needs DOI');
        await expectReaderDoi(reader, tag, axolotl.submissionId, null);

        // Control: "DOIs" in the side menu and the page open (Rule 1).
        await expect(sideMenuEntry(page, 'DOIs')).toHaveCount(1);

        // "Assign DOIs" on one preprint (Rules 6a, 24, 25, 31).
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
        const axDoi = await doiValue(dois.doiBox(axRow, PREPRINT));

        // One already carrying a DOI keeps it; the other gets its own
        // (Rule 25).
        await dois.runBulk('Assign DOIs', [axolotl.submissionId, tardigrade.submissionId]);
        await dois.expand(axRow, axolotl.submissionId);
        await dois.expand(taRow, tardigrade.submissionId);
        const taDoi = await doiValue(dois.doiBox(taRow, PREPRINT));
        await expect(dois.doiBox(axRow, PREPRINT)).toHaveValue(axDoi);
        expect(taDoi).not.toBe(axDoi);

        // No email about the DOIs (Side effects), bounded by the control;
        // read before the new version below, whose own emails are not DOIs'.
        await expectNoMailBesidesControl(browser, baseURL, pkpMail, tag, manager, [ada, mary]);

        // Two posted versions without a DOI: still "Needs DOI"; "Assign DOIs"
        // fills the current one, whose page shows it; version 1's page has no
        // "DOI:" line (Rules 5, 11, 43).
        await newVersion(page, tag, coral.submissionId);
        await post(page, tag, coral.submissionId);
        await dois.goto();
        await expect(dois.rowBadge(coRow)).toHaveText('Needs DOI');
        await dois.runBulk('Assign DOIs', [coral.submissionId]);
        await dois.expectNotice(TEXT.assigned);
        await dois.expand(coRow, coral.submissionId);
        const coDoi = await doiValue(dois.doiBox(coRow, PREPRINT));
        await expectReaderDoi(reader, tag, coral.submissionId, coDoi);
        await expectReaderDoi(reader, tag, coral.submissionId, null, {version: coral.publicationId});

        // The Activity Log: one more "Submission metadata updated" under the
        // Preprint Server Manager's name (Side effects).
        expectGained(await activityLines(page, appContext, tag, axolotl.submissionId), logBefore, 1);

        // The reader's page shows the DOI (Rules 10, 43).
        await expectReaderDoi(reader, tag, axolotl.submissionId, axDoi);

        // DOIs switched off: the address refused, no "DOIs" in the side menu
        // of the page opened next; the reader's line stays (Rules 1, 43;
        // Actors row 2).
        await settings.goto('Setup');
        await settings.enableBox().uncheck();
        await settings.save(settings.setup);
        await dois.gotoExpectingDenied(TEXT.doisOff);
        await settings.goto('Setup');
        await expect(settings.enableBox()).not.toBeChecked();
        await expectSideMenu(page);
        await expect(sideMenuEntry(page, 'Settings')).toHaveCount(1);
        await expect(sideMenuEntry(page, 'DOIs')).toHaveCount(0);
        await expectReaderDoi(reader, tag, axolotl.submissionId, axDoi);

        // Every kind unticked: the same (Rule 1; Settings bullet 2).
        await settings.enableBox().check();
        for (const kind of KINDS) await settings.kindBox(kind).uncheck();
        await settings.save(settings.setup);
        await settings.goto('Setup');
        await expect(settings.enableBox()).toBeChecked();
        expect(await settings.kinds()).toEqual(KINDS.map((label) => ({label, checked: false})));
        await expectSideMenu(page);
        await expect(sideMenuEntry(page, 'Settings')).toHaveCount(1);
        await expect(sideMenuEntry(page, 'DOIs')).toHaveCount(0);
        await dois.gotoExpectingDenied(TEXT.doisOff);
        await reader.context().close();
    });

    test('S7: type, change and clear a DOI by hand', async ({browser, baseURL, asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s7', testInfo);
        const {manager, ada, mary} = await seedServer(opsApi, tag, {doiPrefix: PREFIX, doiCreationTime: 'never', doiSuffixType: 'none'});
        const axolotl = await seedPreprint(opsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const tardigrade = await seedPreprint(opsApi, tag, 'ta', mary, TARDIGRADE, {published: true});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const reader = await readerPage(browser, baseURL);
        const first = `${PREFIX}/e2e-a1-${tag}`;
        const second = `${PREFIX}/e2e-a2-${tag}`;
        const logBefore = await activityLines(page, appContext, tag, axolotl.submissionId);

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

        // Control: "Edit", then "Save" with nothing changed closes the
        // editing and sends nothing, the "Preprint" row there and empty
        // (Rules 17, 18).
        const taRow = dois.row(tardigrade.submissionId);
        await dois.expand(taRow, tardigrade.submissionId);
        await dois.startEditing(taRow);
        expect(await dois.saveEditing(taRow, {expectRequests: false})).toEqual([]);
        expect(await dois.doiTypes(taRow)).toEqual([PREPRINT]);
        await expect(dois.doiBox(taRow, PREPRINT)).toHaveJSProperty('readOnly', true);
        await expect(dois.doiBox(taRow, PREPRINT)).toHaveValue('');

        // A typed DOI (Fields, a DOI box; Rules 18, 31, 32).
        const axRow = dois.row(axolotl.submissionId);
        await expect(dois.rowBadge(axRow)).toHaveText('Needs DOI');
        await dois.expand(axRow, axolotl.submissionId);
        await expect(dois.doiBox(axRow, PREPRINT)).toHaveJSProperty('readOnly', true);
        await dois.startEditing(axRow);
        await expect(dois.doiBox(axRow, PREPRINT)).toHaveJSProperty('readOnly', false);
        await dois.doiBox(axRow, PREPRINT).fill(first);
        await dois.saveEditing(axRow);
        await dois.expectNotice(TEXT.updated);
        await expect(dois.doiBox(axRow, PREPRINT)).toHaveValue(first);
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');

        // The other side: the reader's line; one more Activity Log line
        // (Rules 10, 43; Side effects).
        await expectReaderDoi(reader, tag, axolotl.submissionId, first);
        const logTyped = await activityLines(page, appContext, tag, axolotl.submissionId);
        expectGained(logTyped, logBefore, 1);

        // Refused values: each leaves the box empty again and the preprint
        // "Needs DOI" (Fields, a DOI box; Rules 9, 18, 31).
        await dois.goto();
        await dois.expand(taRow, tardigrade.submissionId);
        for (const value of ['abc', `${PREFIX}/a b`, first]) {
            await dois.startEditing(taRow);
            await dois.doiBox(taRow, PREPRINT).fill(value);
            const statuses = await dois.saveEditing(taRow);
            expect(statuses.every((s) => s >= 400), `${value} refused (${statuses})`).toBe(true);
            await dois.expectNotice(TEXT.partialFailure);
            await expect(dois.doiBox(taRow, PREPRINT)).toHaveValue('');
            await expect(dois.rowBadge(taRow)).toHaveText('Needs DOI');
        }

        // Changed: the reader's line follows; a preprint server's Activity
        // Log gains another line (Rules 10, 18; Side effects).
        await typeDoi(dois, axolotl.submissionId, PREPRINT, second);
        await expectReaderDoi(reader, tag, axolotl.submissionId, second);
        const logChanged = await activityLines(page, appContext, tag, axolotl.submissionId);
        expectGained(logChanged, logTyped, 1);

        // Cleared: "Needs DOI" again, no reader line, one more Activity Log
        // line (Rules 10, 18, 31, 43; Side effects).
        await dois.goto();
        await typeDoi(dois, axolotl.submissionId, PREPRINT, '');
        await expect(dois.rowBadge(axRow)).toHaveText('Needs DOI');
        await expectReaderDoi(reader, tag, axolotl.submissionId, null);
        expectGained(await activityLines(page, appContext, tag, axolotl.submissionId), logChanged, 1);

        // A preprint with nothing of the ticked kind: the galley box alone
        // ticked, the one without a galley is listed, its table "No Items"
        // over "Edit" (Rule 17).
        await settings.goto('Setup');
        await settings.kindBox(GALLEYS).check();
        await settings.kindBox('Preprints').uncheck();
        await settings.save(settings.setup);
        await dois.goto();
        await expectListed(dois, [AXOLOTL, TARDIGRADE]);
        await dois.expand(taRow, tardigrade.submissionId);
        await dois.expectNoDoiRows(taRow);
        await expect(dois.editButton(taRow)).toHaveText(/^\s*Edit\s*$/);
        await reader.context().close();
    });

    test('S8: a custom suffix pattern', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s8', testInfo);
        const {manager, ada} = await seedServer(opsApi, tag, {
            context: {acronym: 'J&K q'},
            doiPrefix: PREFIX,
            doiCreationTime: 'never',
        });
        const axolotl = await seedPreprint(opsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);

        // Control: before "Custom pattern", no pattern group (Fields).
        await settings.goto('Setup');
        await expect(settings.formatRadio('Default')).toBeChecked();
        await expect(settings.patternGroup()).toHaveCount(0);

        // The pattern group: its help and the preprint server's two boxes
        // (Fields).
        await settings.formatRadio('Custom pattern - (not recommended)').check();
        await expect(settings.patternGroup()).toBeVisible();
        await expect(settings.patternGroup()).toContainText(TEXT.patternHelpOpening);
        await expect(settings.patternGroup().getByRole('textbox')).toHaveCount(2);
        for (const label of ['Submissions', 'Preprint Galleys']) {
            await expect(settings.patternBox(label)).toBeVisible();
        }

        // The help's warning (Fields).
        await expect(settings.patternGroup()).toContainText(TEXT.patternHelpWarning);

        // An empty box refused under "Submissions" (Fields).
        await settings.saveRefused(settings.setup, settings.patternBox('Submissions'), TEXT.patternRequired);

        // Saved (Fields).
        await settings.patternBox('Submissions').fill('%j.%a');
        await settings.save(settings.setup);

        // The made DOI, the initials cleaned: "J&K q" gives
        // "10.1234/jkq.{its number}" (Rules 6c, 16, 25).
        await dois.goto();
        await dois.runBulk('Assign DOIs', [axolotl.submissionId]);
        await dois.expectNotice(TEXT.assigned);
        const axRow = dois.row(axolotl.submissionId);
        await expect(dois.rowActions(axRow)).toContainText(String(axolotl.submissionId));
        await dois.expand(axRow, axolotl.submissionId);
        await expect(dois.doiBox(axRow, PREPRINT)).toHaveValue(`${PREFIX}/jkq.${axolotl.submissionId}`);
    });

    test('S9: mark statuses by hand; "Needs Sync" after unposting', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s9', testInfo);
        const {manager, ada, mary} = await seedServer(opsApi, tag, {doiPrefix: PREFIX});
        const axolotl = await seedPreprint(opsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const tardigrade = await seedPreprint(opsApi, tag, 'ta', mary, TARDIGRADE);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const axRow = dois.row(axolotl.submissionId);
        const taRow = dois.row(tardigrade.submissionId);
        /** "Axolotl limb memory" reads `badge`, and (control) the unposted preprint "Unpublished" throughout (Rule 16). */
        const expectAxolotl = async (badge) => {
            await expect(dois.rowBadge(axRow)).toHaveText(badge);
            await expect(dois.rowBadge(taRow)).toHaveText('Unpublished');
        };

        await dois.goto();
        await expectAxolotl('Unregistered');

        // "Mark DOIs Registered" refused by the unposted preprint (Rule 26).
        const refused = await dois.runBulk('Mark DOIs Registered', [axolotl.submissionId, tardigrade.submissionId]);
        expect(refused.status()).toBe(400);
        await expect(dois.failedDialog()).toContainText(
            `Failed to mark the DOI registered for ${TARDIGRADE}. The submission must be published before the status can be updated.`
        );
        await expect(dois.failedDialog()).not.toContainText(AXOLOTL);
        await dois.closeFailedDialog();
        await expectAxolotl('Unregistered');

        // Marked registered: "Edit" greyed out (Rules 19, 26, 31).
        await dois.runBulk('Mark DOIs Registered', [axolotl.submissionId]);
        await dois.expectNotice(TEXT.markedRegistered);
        await expectAxolotl('Registered');
        await dois.expand(axRow, axolotl.submissionId);
        await expect(dois.editButton(axRow)).toBeDisabled();

        // Unposted: "Unpublished", listed by "Needs Sync", "Edit" pressable
        // (Rules 16, 19, 22, 32).
        await unpost(page, tag, axolotl.submissionId);
        await dois.goto();
        await expectAxolotl('Unpublished');
        await dois.pressFilter('Needs Sync');
        await expect(dois.clearFilterButton('Needs Sync')).toBeVisible();
        await expectListed(dois, [AXOLOTL]);
        await dois.pressFilter('Needs Sync');
        await expect(dois.clearFilterButton('Needs Sync')).toHaveCount(0);
        await expectListed(dois, [AXOLOTL, TARDIGRADE]);
        await dois.expand(axRow, axolotl.submissionId);
        await expect(dois.editButton(axRow)).toBeEnabled();

        // Posted again: "Needs Sync" (Rules 31, 32).
        await post(page, tag, axolotl.submissionId);
        await dois.goto();
        await expectAxolotl('Needs Sync');

        // "Mark DOIs Unregistered" (Rule 27).
        await dois.runBulk('Mark DOIs Unregistered', [axolotl.submissionId]);
        await dois.expectNotice(TEXT.markedUnregistered);
        await expectAxolotl('Unregistered');

        // "Mark DOIs Needs Sync" refused (Rule 28; A14 not asserted).
        await dois.tick([axolotl.submissionId]);
        const stale = await dois.chooseBulkAction('Mark DOIs Needs Sync');
        await expect(stale).toContainText(TEXT.markStaleQuestion(1));
        const staleRefused = await dois.confirmAction(stale, 'Mark DOIs Needs Sync');
        expect(staleRefused.status()).toBe(400);
        await expect(dois.failedDialog()).toContainText(
            `Failed to mark the DOI needs sync for ${AXOLOTL}. The DOI cannot be marked needs sync because they have not yet been registered or submitted.`
        );
        await dois.closeFailedDialog();
        await expectAxolotl('Unregistered');

        // Marked "Needs Sync" after "Mark DOIs Registered" (Rule 28).
        await dois.runBulk('Mark DOIs Registered', [axolotl.submissionId]);
        await expectAxolotl('Registered');
        await dois.runBulk('Mark DOIs Needs Sync', [axolotl.submissionId]);
        await dois.expectNotice(TEXT.markedStale);
        await expectAxolotl('Needs Sync');
    });

    test('S10: one DOI for every version ("DOI Versioning" "No")', async ({browser, baseURL, asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s10', testInfo);
        const {manager, ada} = await seedServer(opsApi, tag, {doiPrefix: PREFIX, doiVersioning: false});
        const axolotl = await seedPreprint(opsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const reader = await readerPage(browser, baseURL);
        const changed = `${PREFIX}/e2e-v1-${tag}`;
        const row = dois.row(axolotl.submissionId);
        const older = {version: axolotl.publicationId};

        await dois.goto();
        await dois.expand(row, axolotl.submissionId);
        const firstDoi = await doiValue(dois.doiBox(row, PREPRINT));

        // A new version: the expanded view still shows the posted version's
        // DOI, with no versions line and no "View all" beside its "Edit"
        // (Rules 17, 20).
        await newVersion(page, tag, axolotl.submissionId);
        await dois.goto();
        await dois.expand(row, axolotl.submissionId);
        await expect(dois.doiBox(row, PREPRINT)).toHaveValue(firstDoi);
        await expect(dois.editButton(row)).toBeVisible();
        await expect(dois.versionsBar(row)).toHaveCount(0);
        await expect(dois.expanded(row).getByRole('button', {name: 'View all'})).toHaveCount(0);

        // The new version posted: the same "DOI:" line (Rules 11, 43).
        await post(page, tag, axolotl.submissionId);
        await expectReaderDoi(reader, tag, axolotl.submissionId, firstDoi);

        // Control: before the change, the older version's page shows the
        // first DOI (Rules 11, 43).
        await expectReaderDoi(reader, tag, axolotl.submissionId, firstDoi, older);

        // Changed for every version; the Activity Log gains no line (Rules
        // 11, 43; Side effects).
        const logBefore = await activityLines(page, appContext, tag, axolotl.submissionId);
        await dois.goto();
        await typeDoi(dois, axolotl.submissionId, PREPRINT, changed);
        await expectReaderDoi(reader, tag, axolotl.submissionId, changed);
        await expectReaderDoi(reader, tag, axolotl.submissionId, changed, older);
        expectGained(await activityLines(page, appContext, tag, axolotl.submissionId), logBefore, 0);

        // Cleared for every version; no line either (Rules 10, 11, 18; Side
        // effects).
        await dois.goto();
        await typeDoi(dois, axolotl.submissionId, PREPRINT, '');
        await expectReaderDoi(reader, tag, axolotl.submissionId, null);
        await expectReaderDoi(reader, tag, axolotl.submissionId, null, older);
        expectGained(await activityLines(page, appContext, tag, axolotl.submissionId), logBefore, 0);
        await reader.context().close();
    });

    test('S11: a DOI per version ("DOI Versioning" "Yes")', async ({browser, baseURL, asUser, opsApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s11', testInfo);
        // "Yes" and "Upon reaching the production stage" are a new preprint
        // server's own; the galley kind is ticked beside "Preprints".
        const {manager, ada} = await seedServer(opsApi, tag, {
            doiPrefix: PREFIX,
            enabledDoiTypes: ['publication', 'representation'],
        });
        const axolotl = await seedPreprint(opsApi, tag, 'ax', ada, AXOLOTL, {published: true, galleys: PDF_GALLEY});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const reader = await readerPage(browser, baseURL);
        const typed = `${PREFIX}/e2e-v2-${tag}`;
        const changed = `${PREFIX}/e2e-v3-${tag}`;
        const row = dois.row(axolotl.submissionId);
        const older = {version: axolotl.publicationId};
        const block1 = dois.versionBlock('Version 1');
        const block2 = dois.versionBlock('Version 2');

        // Control: before the new version, no "There are … versions." and no
        // "View all", the row's "Edit" being there (Rule 20).
        await dois.goto();
        await dois.expand(row, axolotl.submissionId);
        expect(await dois.doiTypes(row)).toEqual([PREPRINT, 'PDF']);
        const doi1 = await doiValue(dois.doiBox(row, PREPRINT));
        const galley1 = await doiValue(dois.doiBox(row, 'PDF'));
        await expect(dois.editButton(row)).toBeVisible();
        await expect(dois.versionsBar(row)).toHaveCount(0);
        await expect(dois.expanded(row).getByRole('button', {name: 'View all'})).toHaveCount(0);

        // A new version: "There are 2 versions." with "View all"; the
        // window's blocks, version 1's with its DOIs, version 2's
        // "Unpublished" with empty boxes (Rules 12, 20).
        await newVersion(page, tag, axolotl.submissionId);
        await dois.goto();
        await dois.expand(row, axolotl.submissionId);
        await expect(dois.versionsBar(row)).toContainText(TEXT.versionsLine(2));
        await expect(dois.viewAllButton(row)).toBeVisible();
        await dois.openVersionsWindow(row);
        await expect(dois.versionHeadings()).toHaveText([datedVersion(1), unpublishedVersion(2)]);
        await expect(dois.versionDoiBox(block1, PREPRINT)).toHaveValue(doi1);
        await expect(dois.versionDoiBox(block1, 'PDF')).toHaveValue(galley1);
        await expect(dois.versionDoiBox(block2, PREPRINT)).toHaveValue('');
        await expect(dois.versionDoiBox(block2, 'PDF')).toHaveValue('');

        // A DOI typed for version 2: its box holds it, version 1's block
        // keeps its DOIs (Rules 12, 20).
        await dois.startEditingVersions();
        await dois.versionDoiBox(block2, PREPRINT).fill(typed);
        await dois.saveEditingVersions();
        await dois.expectNotice(TEXT.updated);
        await expect(dois.versionDoiBox(block2, PREPRINT)).toHaveValue(typed);
        await expect(dois.versionDoiBox(block1, PREPRINT)).toHaveValue(doi1);
        await expect(dois.versionDoiBox(block1, 'PDF')).toHaveValue(galley1);
        await dois.closeVersionsWindow();

        // Marked registered before its posting: "Registered", the window's
        // "Edit" greyed out (Rules 19, 20, 26).
        await dois.runBulk('Mark DOIs Registered', [axolotl.submissionId]);
        await dois.expectNotice(TEXT.markedRegistered);
        await expect(dois.rowBadge(row)).toHaveText('Registered');
        await dois.expand(row, axolotl.submissionId);
        await dois.openVersionsWindow(row);
        await expect(dois.versionsEditButton()).toHaveText(/^\s*Edit\s*$/);
        await expect(dois.versionsEditButton()).toBeDisabled();
        await dois.closeVersionsWindow();

        // Version 2 posted: "Needs Sync"; its rows hold the typed DOI and a
        // galley DOI of its own; its page shows the typed DOI, version 1's
        // page version 1's (Rules 5, 12, 26, 32, 43).
        await post(page, tag, axolotl.submissionId);
        await dois.goto();
        await expect(dois.rowBadge(row)).toHaveText('Needs Sync');
        await dois.expand(row, axolotl.submissionId);
        await expect(dois.doiBox(row, PREPRINT)).toHaveValue(typed);
        const galley2 = await doiValue(dois.doiBox(row, 'PDF'));
        expect(galley2).not.toBe(galley1);
        await expectReaderDoi(reader, tag, axolotl.submissionId, typed);
        await expectReaderDoi(reader, tag, axolotl.submissionId, doi1, older);

        // Changed for one version: the preprint's page shows it, version 1's
        // keeps its own (Rules 12, 43).
        await typeDoi(dois, axolotl.submissionId, PREPRINT, changed);
        await expectReaderDoi(reader, tag, axolotl.submissionId, changed);
        await expectReaderDoi(reader, tag, axolotl.submissionId, doi1, older);

        // Marks on two posted versions (Rules 26, 27).
        await dois.runBulk('Mark DOIs Unregistered', [axolotl.submissionId]);
        await dois.expectNotice(TEXT.markedUnregistered);
        await expect(dois.rowBadge(row)).toHaveText('Unregistered');
        await dois.runBulk('Mark DOIs Registered', [axolotl.submissionId]);
        await dois.expectNotice(TEXT.markedRegistered);
        await expect(dois.rowBadge(row)).toHaveText('Registered');

        // Version 2 unposted: version 1's DOIs again, and its status,
        // "Registered" too; version 2's block keeps its date (Rules 17, 20,
        // 26, 31).
        await unpost(page, tag, axolotl.submissionId);
        await dois.goto();
        await expect(dois.rowBadge(row)).toHaveText('Registered');
        await dois.expand(row, axolotl.submissionId);
        await expect(dois.doiBox(row, PREPRINT)).toHaveValue(doi1);
        await expect(dois.doiBox(row, 'PDF')).toHaveValue(galley1);
        await dois.openVersionsWindow(row);
        await expect(dois.versionHeadings()).toHaveText([datedVersion(1), datedVersion(2)]);
        await dois.closeVersionsWindow();
        await reader.context().close();
    });

    test('S12: choose a registration agency', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s12', testInfo);
        const {manager, ada} = await seedServer(opsApi, tag, {
            doiPrefix: PREFIX,
            enabledDoiTypes: ['publication', 'representation'],
        });
        const axolotl = await seedPreprint(opsApi, tag, 'ax', ada, AXOLOTL, {published: true, galleys: PDF_GALLEY});
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const settings = new DoiSettings(page, tag);
        const row = dois.row(axolotl.submissionId);

        // Control: before Crossref is saved, the "Setup" tab lists the galley
        // box ticked and the expanded view has the "PDF" row (Rules 4, 35).
        await settings.goto('Setup');
        expect(await settings.kinds()).toEqual(KINDS.map((label) => ({label, checked: true})));
        await dois.goto();
        await expect(dois.bulkActionsButton()).toBeVisible();
        await expect(dois.depositAllButton()).toHaveCount(0);
        await dois.expand(row, axolotl.submissionId);
        expect(await dois.doiTypes(row)).toEqual([PREPRINT, 'PDF']);
        await expect(dois.doiBox(row, 'PDF')).toHaveValue(MADE);

        // No agency plugin: the text and "Save" alone; "Saved" (Fields;
        // Settings bullet 11).
        await settings.goto('Registration');
        await expect(settings.registration).toContainText(TEXT.noAgency);
        await expect(settings.registration).toContainText(TEXT.noAgencyHelp);
        await expect(settings.agencySelect()).toHaveCount(0);
        await expect(settings.registration.locator('input:visible, select:visible, textarea:visible')).toHaveCount(0);
        await expect(settings.registration.getByRole('button')).toHaveText(['Save']);
        await settings.save(settings.registration);

        // The plugin enabled: "Registration Agency" with "None" chosen,
        // offering "None" and "Crossref" (Fields; Rule 34).
        await settings.gotoPlugins('crossrefplugin');
        await settings.setPluginEnabled('crossrefplugin', true);
        await settings.goto('Registration');
        await expectAgency(settings, 'None');
        expect((await settings.agencyState()).options.filter(Boolean)).toEqual(['None', 'Crossref']);
        await expect(settings.registrationText(TEXT.noAgency)).toHaveCount(0);

        // Crossref without a depositor: its block at once, "Enable automatic
        // depositing" unticked; "Save" refused under both boxes; after a
        // reload still "None" (Fields; Rule 35).
        await expect(settings.field('depositorName')).toHaveCount(0);
        await settings.chooseAgency('Crossref');
        await expect(settings.registrationText('Crossref Settings')).toBeVisible();
        await expect(settings.field('depositorName')).toBeVisible();
        await expect(settings.field('depositorEmail')).toBeVisible();
        await expect(settings.automaticDepositBox()).not.toBeChecked();
        await settings.saveRefusedInBrowser(
            settings.registration,
            [settings.field('depositorName'), settings.field('depositorEmail')],
            TEXT.fieldRequired
        );
        await settings.goto('Registration');
        await expectAgency(settings, 'None');

        // Crossref chosen: typed and saved (Fields; Rule 35).
        await settings.chooseAgency('Crossref');
        await settings.field('depositorName').fill(DEPOSITOR.depositorName);
        await settings.field('depositorEmail').fill(DEPOSITOR.depositorEmail);
        await settings.save(settings.registration);

        // The "Setup" tab: "Preprints" alone, ticked; the galley box gone
        // (Rule 35; A6).
        await settings.goto('Setup');
        expect(await settings.kinds()).toEqual([{label: 'Preprints', checked: true}]);
        await expect(settings.kindBox(GALLEYS)).toHaveCount(0);

        // The DOIs page: no "PDF" row; "Deposit All" (Rules 4, 36).
        await dois.goto();
        await expect(dois.depositAllButton()).toBeVisible();
        await dois.expand(row, axolotl.submissionId);
        expect(await dois.doiTypes(row)).toEqual([PREPRINT]);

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
        await expectAgency(settings, 'None');
        await settings.chooseAgency('Crossref');
        await expect(settings.field('depositorName')).toHaveValue(DEPOSITOR.depositorName);
        await expect(settings.field('depositorEmail')).toHaveValue(DEPOSITOR.depositorEmail);
        await settings.goto('Setup');
        expect(await settings.kinds()).toEqual(KINDS.map((label) => ({label, checked: label === 'Preprints'})));
    });

    test('S20: no DOI for an added galley, until the post', async ({asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s20', testInfo);
        const {manager, ada} = await seedServer(opsApi, tag, {
            doiPrefix: PREFIX,
            enabledDoiTypes: ['publication', 'representation'],
        });
        const axolotl = await seedPreprint(opsApi, tag, 'ax', ada, AXOLOTL);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const row = dois.row(axolotl.submissionId);

        // Control: before the galley, the "Preprint" row already holds its
        // DOI, made at the final "Submit" (Rule 5).
        await dois.goto();
        await dois.expand(row, axolotl.submissionId);
        expect(await dois.doiTypes(row)).toEqual([PREPRINT]);
        const preprintDoi = await doiValue(dois.doiBox(row, PREPRINT));

        // A galley added: its "PDF" row there, its box empty (Rules 5, 17).
        await addGalley(page, appContext, tag, axolotl.submissionId, 'PDF');
        await dois.goto();
        await dois.expand(row, axolotl.submissionId);
        expect(await dois.doiTypes(row)).toEqual([PREPRINT, 'PDF']);
        await expect(dois.doiBox(row, 'PDF')).toHaveValue('');
        await expect(dois.doiBox(row, PREPRINT)).toHaveValue(preprintDoi);

        // Posted: the "PDF" row holds a "Default" DOI, the "Preprint" row the
        // DOI it had (Rules 5, 6a).
        const metadataBefore = await activityLines(page, appContext, tag, axolotl.submissionId);
        const postedBefore = await activityLines(page, appContext, tag, axolotl.submissionId, POSTED_EVENT);
        await post(page, tag, axolotl.submissionId);
        await dois.goto();
        await dois.expand(row, axolotl.submissionId);
        expect(await doiValue(dois.doiBox(row, 'PDF'))).not.toBe(preprintDoi);
        await expect(dois.doiBox(row, PREPRINT)).toHaveValue(preprintDoi);

        // The Activity Log: the post adds "The submission was posted." and no
        // "Submission metadata updated" (Side effects).
        expectGained(await activityLines(page, appContext, tag, axolotl.submissionId, POSTED_EVENT), postedBefore, 1);
        expectGained(await activityLines(page, appContext, tag, axolotl.submissionId), metadataBefore, 0);
    });

    test('S21: a declined preprint\'s DOI', async ({asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s21', testInfo);
        const {manager, ada, mary} = await seedServer(opsApi, tag, {doiPrefix: PREFIX});
        const axolotl = await seedPreprint(opsApi, tag, 'ax', ada, AXOLOTL);
        const tardigrade = await seedPreprint(opsApi, tag, 'ta', mary, TARDIGRADE);
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        /** Both listed "Unpublished"; the DOIs of their "Preprint" rows. */
        const readDois = async () => {
            await dois.goto();
            await expectListed(dois, [AXOLOTL, TARDIGRADE]);
            const values = [];
            for (const {submissionId} of [axolotl, tardigrade]) {
                const row = dois.row(submissionId);
                await expect(dois.rowBadge(row)).toHaveText('Unpublished');
                await dois.expand(row, submissionId);
                values.push(await doiValue(dois.doiBox(row, PREPRINT)));
            }
            return values;
        };

        // Before: both listed, each with a DOI (Rules 5, 15).
        const before = await readDois();

        // "Decline Submission": a preprint server still lists it,
        // "Unpublished", with the same DOI (Rules 5, 15); the preprint nobody
        // declined, the control, keeps its own throughout.
        await recordProductionDecision(page, appContext, tag, axolotl.submissionId, 'Decline Submission', 'Submission Declined');
        expect(await readDois()).toEqual(before);

        // "Revert Decline": the same DOI (Rules 5, 15).
        await recordProductionDecision(page, appContext, tag, axolotl.submissionId, 'Revert Decline', 'Submission Reactivated');
        expect(await readDois()).toEqual(before);
    });

    test('S22: deposits of a preprint with two versions, and what a Crossref file holds', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(420_000);
        const tag = makeTag('s22', testInfo);
        const {manager, ada, mary} = await seedServer(opsApi, tag, {
            doiPrefix: PREFIX,
            plugins: {crossrefplugin: {enabled: true, settings: DEPOSITOR}},
            registrationAgency: 'crossrefplugin',
            context: {supportedLocales: ['en', 'fr_CA'], supportedSubmissionLocales: ['en', 'fr_CA']},
        });
        const axolotl = await seedPreprint(opsApi, tag, 'ax', ada, AXOLOTL, {published: true});
        const tardigrade = await seedPreprint(opsApi, tag, 'ta', mary, TARDIGRADE_SAVED.title, {
            published: true,
            subtitle: TARDIGRADE_SAVED.subtitle,
        });
        const rotifer = await seedPreprint(opsApi, tag, 'ro', ada, ROTIFER_SAVED.title, {
            published: true,
            subtitle: ROTIFER_SAVED.subtitle,
            abstract: ROTIFER_SAVED.abstract,
        });
        const page = await pageAs(asUser, manager);
        const dois = new DoisPage(page, tag);
        const axRow = dois.row(axolotl.submissionId);
        const taRow = dois.row(tardigrade.submissionId);
        const roRow = dois.row(rotifer.submissionId);
        const block1 = dois.versionBlock('Version 1');
        const block2 = dois.versionBlock('Version 2');

        // Given: each posted with its DOI, "Unregistered". The rows are found
        // by number: two of the names print codes (A24).
        await dois.goto();
        for (const row of [axRow, taRow, roRow]) await expect(dois.rowBadge(row)).toHaveText('Unregistered');
        await dois.expand(axRow, axolotl.submissionId);
        const ax1 = await doiValue(dois.doiBox(axRow, PREPRINT));
        await dois.expand(taRow, tardigrade.submissionId);
        const ta1 = await doiValue(dois.doiBox(taRow, PREPRINT));
        await dois.expand(roRow, rotifer.submissionId);
        const ro1 = await doiValue(dois.doiBox(roRow, PREPRINT));

        // A version not yet posted: the expanded view shows version 1's DOI;
        // "View all" holds version 1's block with it and "Version 2
        // Unpublished" with an empty box (Rules 12, 17, 20).
        await newVersion(page, tag, axolotl.submissionId);
        await openAllVersions(dois, axolotl.submissionId);
        await expect(dois.versionHeadings()).toHaveText([datedVersion(1), unpublishedVersion(2)]);
        await expect(dois.versionDoiBox(block1, PREPRINT)).toHaveValue(ax1);
        await expect(dois.versionDoiBox(block2, PREPRINT)).toHaveValue('');
        await dois.closeVersionsWindow();
        await expect(dois.doiBox(axRow, PREPRINT)).toHaveValue(ax1);

        // "Deposit DOIs" while version 2 waits: "Submitted" (Rules 29, 31).
        const deposited = await dois.runBulk('Deposit DOIs', [axolotl.submissionId]);
        expect(deposited.status()).toBe(200);
        await dois.expectNotice(TEXT.depositQueued);
        await expect(dois.rowBadge(axRow)).toHaveText('Submitted');

        // Version 2 posted after the deposit: a DOI of its own, and the badge
        // "Unregistered", no longer "Submitted", the control (Rules 5, 12, 31,
        // 32).
        await post(page, tag, axolotl.submissionId);
        await dois.goto();
        await expect(dois.rowBadge(axRow)).toHaveText('Unregistered');
        await dois.expand(axRow, axolotl.submissionId);
        expect(await doiValue(dois.doiBox(axRow, PREPRINT))).not.toBe(ax1);

        // Two posted versions: the "Preprint" row holds another DOI,
        // "Unregistered" (Rules 12, 31).
        await newVersion(page, tag, tardigrade.submissionId);
        await post(page, tag, tardigrade.submissionId);
        await openAllVersions(dois, tardigrade.submissionId);
        await expect(dois.versionHeadings()).toHaveText([datedVersion(1), datedVersion(2)]);
        await expect(dois.versionDoiBox(block1, PREPRINT)).toHaveValue(ta1);
        const ta2 = await doiValue(dois.versionDoiBox(block2, PREPRINT));
        expect(ta2).not.toBe(ta1);
        await dois.closeVersionsWindow();
        await expect(dois.doiBox(taRow, PREPRINT)).toHaveValue(ta2);
        await expect(dois.rowBadge(taRow)).toHaveText('Unregistered');

        // "Deposit All": all three "Submitted" (Rule 29a).
        await dois.depositAllButton().click();
        const all = dois.dialog(TEXT.depositAllTitle);
        await expect(all).toBeVisible();
        const depositedAll = await dois.confirmAction(all, TEXT.depositAllTitle);
        expect(depositedAll.status()).toBe(200);
        await dois.expectNotice(TEXT.depositQueued);
        for (const row of [axRow, taRow, roRow]) await expect(dois.rowBadge(row)).toHaveText('Submitted');

        // A file's records and titles: two records, version 2's DOI first and
        // version 1's second, each with its version's page and the English
        // title and subtitle alone, no entity written twice and no tag
        // escaped (Rules 29b, 33b).
        const taFile = doiFile({contextPath: tag, submissionIds: tardigrade.submissionId});
        const taRecords = crossrefRecords(taFile);
        expect(taRecords.map((r) => r.doi), 'one record per posted version, the newest first').toEqual([ta2, ta1]);
        const versionPage = (/** @type {number|string} */ publication) =>
            new RegExp(`/index\\.php/${tag}(/en)?/preprint/view/${tardigrade.submissionId}/version/${publication}$`);
        expect(taRecords[0].resource).toMatch(versionPage('\\d+'));
        expect(taRecords[0].resource, 'version 2\'s own page').not.toMatch(versionPage(tardigrade.publicationId));
        expect(taRecords[1].resource).toMatch(versionPage(tardigrade.publicationId));
        for (const record of taRecords) {
            expect(record.titles).toEqual([{title: TARDIGRADE_SAVED.title.en, subtitle: TARDIGRADE_SAVED.subtitle.en}]);
        }
        expect(taFile).not.toContain(TARDIGRADE_SAVED.title.fr_CA);
        expect(taFile).not.toContain('&amp;amp;');
        expect(taFile).not.toContain('&lt;i&gt;');

        // An abstract and a formatted title in the file: one abstract per
        // language, each a single paragraph of plain text with the words of
        // its paragraphs and items kept apart; the title's and subtitle's
        // markup as stored (Rule 29b).
        const roRecords = crossrefRecords(doiFile({contextPath: tag, submissionIds: rotifer.submissionId}));
        expect(roRecords.map((r) => r.doi), 'one record, the one posted version').toEqual([ro1]);
        const [{abstracts, titles}] = roRecords;
        expect(abstracts.map((a) => ({lang: a.lang, paragraphs: a.paragraphs.map(folded)})).sort((a, b) => String(a.lang).localeCompare(String(b.lang)))).toEqual([
            {
                lang: 'en',
                paragraphs: [
                    'Rotifers dry out slowly and keep their DNA whole. They need 103 times less O2, dormant for years. drying rehydration',
                ],
            },
            {lang: 'fr-CA', paragraphs: ['Les rotifères sèchent lentement.']},
        ]);
        expect(titles).toEqual([{title: ROTIFER_SAVED.title, subtitle: ROTIFER_SAVED.subtitle}]);

        // An earlier posted version left alone: version 2 unposted, the
        // expanded view shows version 1's DOI and the badge its status,
        // "Unregistered" (Rules 17, 29a, 31).
        await unpost(page, tag, tardigrade.submissionId);
        await dois.goto();
        await dois.expand(taRow, tardigrade.submissionId);
        await expect(dois.doiBox(taRow, PREPRINT)).toHaveValue(ta1);
        await expect(dois.rowBadge(taRow)).toHaveText('Unregistered');
    });

    // A fault of this version alone (VERSIONS.md "Bugs are pursued on
    // `main`"): the words around a line break are joined in the file.
    test.fixme('S22: a line break in an abstract keeps its words apart in the Crossref file (Rule 29b: the file joins them, "line oneline two"; a fault of this version alone)', async ({opsApi}, testInfo) => {
        const tag = makeTag('s22f', testInfo);
        const {ada} = await seedServer(opsApi, tag, {
            doiPrefix: PREFIX,
            plugins: {crossrefplugin: {enabled: true, settings: DEPOSITOR}},
            registrationAgency: 'crossrefplugin',
        });
        const broken = await seedPreprint(opsApi, tag, 'br', ada, AXOLOTL, {
            published: true,
            abstract: '<p>Second one, line one<br>line two</p>',
        });
        const [record] = crossrefRecords(doiFile({contextPath: tag, submissionIds: broken.submissionId}));
        expect(record.abstracts.map((a) => a.paragraphs.map(folded))).toEqual([['Second one, line one line two']]);
    });
});
