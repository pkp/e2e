// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U44-identifiers.spec.js
 *
 * Identifiers (publisher IDs & URN): the OJS suite of stable-3_5_0, one test
 * per canonical scenario the spec runs on OJS (S1 common; S2 to S4 OJS/OMP;
 * S5 and S6 OJS alone; 7 is the preprint server's, 8 to 10 the press's).
 * Spec: lines/stable-3_5_0/docs/specs/U44-identifiers.md
 *
 * Deliberately NOT covered (register IDs; OMP* and OPS* are the press's and
 * the preprint server's; the spec's Coverage section is the record of
 * everything else left out): A2, A3, A4, A5, A6, A7, A8, A9, A10, A11, A12,
 * A13, A14, A15, A16, A17, A18, A19, OJS1, OJS2, OJS3, OJS4, OJS5, OJS6.
 *
 * Where a scenario passes one of them, the test reads around it: the assign
 * box as ticked and by "Assign the URN" … "to this galley", never its whole
 * label (A7); S3's Layout Editor by the greyed "Save" alone (A9); "Add Check
 * Number" as one digit added, never its value (A6); S2's refused prefix at
 * the top of the window alone (A10); a galley's cleared URN once its window
 * has been closed and opened again (A14).
 *
 * Seeding: scenario endpoints only; publicknowledge is never touched. Every
 * scenario has its own scratch journal with throwaway accounts (the username
 * twice as password), as footnote s says. No key stores a URN or a publisher
 * ID, or assigns an unpublished article to an issue, so those are done on
 * screen. S1 and S2 change the settings on screen because those screens are
 * what they test, S3, S4 and S6 because their bullets do.
 *
 * Every absence is read settled and paired with a positive control taken the
 * same way (M4, M6); S1's mailbox silence is bounded by a "Notify" the test
 * sends to a spare account of its own journal (A8). Browser questions are
 * recorded on every page of the back office and accepted, or refused where
 * the scenario refuses. Waits are web-first or bounded by the screen's own
 * answer (A5). Everything runs in the parallel `ojs` project: the URN plugin
 * and the settings belong to each scratch journal.
 */
const {test, expect} = require('../support/fixtures.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {
    NativeXmlPage,
    SubmissionExportList,
    ToolPage,
    downloadFrom,
} = require('../../../../shared/playwright/pages/ImportExportPages.js');
const {OaiRepository} = require('../../../../shared/playwright/pages/OaiPages.js');
const {
    IDENTIFIERS_TEXT: TEXT,
    PublisherIdSettings,
    UrnPluginSettings,
    IdentifiersPage,
    GalleysPage,
    IssuesPage,
    answerQuestion,
    pageNotices,
    readerUrnLinks,
    articleUrnHeading,
    publishUrnTable,
    publishUrnRow,
    CLEAR_REQUEST,
    CLEAR_ISSUE_OBJECTS_REQUEST,
    REASSIGN_REQUEST,
} = require('../../../../shared/playwright/pages/IdentifiersPages.js');
const {PublicationScreen} = require('../pages/PublicationMetadataPages.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');

const PREFIX = 'urn:nbn:de:0000-';
const RESOLVER = 'https://nbn-resolving.de/';
const METADATA_EVENT = 'Submission metadata updated';
/** An issue of volume 1 as every list and field names it. */
const issueName = (number) => `Vol. 1 No. ${number} (2026)`;
const JOURNAL_BOXES = ['Enable for Publications', 'Enable for Galleys', 'Enable for Issues', 'Enable for Issue Galleys'];
const URN_WINDOW_INTRO = 'Please configure the URN plugin to be able to manage and use URNs in OJS:';
const URN_KINDS = ['Issues', 'Articles', 'Galleys'];
const DEFAULT_PATTERNS = ['%j.v%vi%i for issues', '%j.v%vi%i.%a for articles', '%j.v%vi%i.%a.g%g for galleys'];
const NAMESPACES = ['', 'urn:nbn:de', 'urn:nbn:at', 'urn:nbn:ch', 'urn:nbn:fi', 'urn:nbn', 'urn'];
/** The question a changed older window asks, as the dialog recorder keeps it. */
const FORM_CHANGED = `confirm: ${TEXT.formChanged}`;
/** A submission that skipped review and stands in Production. */
const IN_PRODUCTION = {decisions: ['skipExternalReview', 'sendToProduction']};
/** This app's words on "Native XML Plugin". */
const NATIVE_LABELS = {exportTab: 'Export Articles', exportButton: 'Export Articles', importResults: 'Import Results'};
/** A galley of the seed, on the app's PDF fixture. */
const galley = (label) => ({label, file: 'article.pdf'});

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u44${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/**
 * The URN plugin's `plugins` entry with every key its settings window
 * writes (scenarios.md: without `urnCheckNo` the "Identifiers" page arrives
 * empty).
 */
function urnPlugin({issue = false, publication = false, galleys = false, suffix = 'default', checkNo = false}) {
    return {
        urnpubidplugin: {
            enabled: true,
            settings: {
                enableIssueURN: issue,
                enablePublicationURN: publication,
                enableRepresentationURN: galleys,
                urnPrefix: PREFIX,
                urnSuffix: suffix,
                urnCheckNo: checkNo,
                urnNamespace: 'urn:nbn:de',
                urnResolver: RESOLVER,
            },
        },
    };
}

/**
 * Seed a scratch journal (initials "JPK") with a throwaway Journal Manager
 * and Author, and `extra` accounts; returns the usernames and the response.
 */
async function seedJournal(ojsApi, tag, {extra = [], ...keys} = {}) {
    const users = [user(`${tag}mg`, 'Mona', 'Manager', ['manager']), user(`${tag}au`, 'Ada', 'Author', ['author']), ...extra];
    const response = await ojsApi.createContext({tag, context: {acronym: 'JPK'}, users, ...keys});
    return {manager: `${tag}mg`, author: `${tag}au`, response};
}

/**
 * The back office as `username`: a page with this feature's page objects.
 * Every browser question is recorded in `asked` and accepted; `refusing()`
 * runs a step whose question is refused instead.
 */
async function officeAs(asUser, appContext, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    /** @type {string[]} */
    const asked = [];
    let refuse = false;
    page.on('dialog', (dialog) => {
        asked.push(`${dialog.type()}: ${dialog.message()}`);
        (refuse ? dialog.dismiss() : dialog.accept()).catch(() => {});
    });
    const screen = new PublishScreen(page, contextPath, {appContext});
    return {
        page,
        asked,
        screen,
        ids: new IdentifiersPage(page, screen),
        galleys: new GalleysPage(page, screen),
        issues: new IssuesPage(page, contextPath),
        plugins: new UrnPluginSettings(page, contextPath),
        /** Run `step`: it raises exactly one question, the changed form's, answered "Cancel". */
        async refusing(step) {
            const before = asked.length;
            refuse = true;
            try {
                await step();
                await expect.poll(() => asked.slice(before)).toEqual([FORM_CHANGED]);
            } finally {
                refuse = false;
            }
        },
        /** Run `step`: the browser asks nothing. */
        async unasked(step) {
            const before = asked.length;
            await step();
            expect(asked.slice(before), 'questions asked').toEqual([]);
        },
    };
}

/** A signed-out reader page (an explicit empty state, patterns.md lesson 8). */
async function readerPage(browser, baseURL) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    return context.newPage();
}

/** The Activity Log's line count and its "Submission metadata updated" count, then the window closed. */
async function activityLogCounts({page, screen}) {
    const log = new ActivityLogWindow(page, screen);
    await log.open();
    const lines = await log.historyLines();
    await log.close();
    return {total: lines.length, metadata: lines.filter((l) => l.event === METADATA_EVENT).length};
}

/** The article's "Issue" page: "Assign to Issue", the issue picked and saved (U49's screen). */
async function assignToIssue({screen}, submissionId, issue) {
    await screen.gotoEditorial(submissionId);
    await screen.openIssuePage();
    await screen.assignIssueOnPage('Assign to Issue', issue);
}

/** The tab shows a preview: its sentence and the ticked box, and no stored URN (Rule 12; the label read in part, A7). */
async function expectPreview(tab, item = 'galley') {
    await expect(tab.urnArea()).toContainText(TEXT.preview);
    await expect(tab.assignBox()).toBeChecked();
    await expect(tab.urnArea()).toContainText('Assign the URN');
    await expect(tab.urnArea()).toContainText(`to this ${item}`);
    await expect(tab.urnArea()).not.toContainText(TEXT.assigned(item));
    await expect(tab.clearLink()).toHaveCount(0);
}

/** The tab shows a stored URN: the URN, its sentence and "Clear", and no box (Rule 12). */
async function expectAssigned(tab, urn, item = 'galley') {
    await expect(tab.urnArea()).toContainText(urn);
    await expect(tab.urnArea()).toContainText(TEXT.assigned(item));
    await expect(tab.clearLink()).toBeVisible();
    await expect(tab.assignBox()).toHaveCount(0);
}

/** An issue's public page shows "URN:" with the resolver link, or (`urn` null) none, its "Published:" the control (Rule 21). */
async function expectIssuePage(reader, address, urn) {
    await reader.goto(address);
    await expect(reader.getByText('Published:')).toBeVisible({timeout: 30_000});
    if (urn) {
        await expect(reader.getByText(`URN: ${RESOLVER}${urn}`)).toBeVisible();
        await expect(readerUrnLinks(reader)).toHaveText([`${RESOLVER}${urn}`]);
        await expect(readerUrnLinks(reader)).toHaveAttribute('href', `${RESOLVER}${urn}`);
    } else {
        await expect(reader.getByText('URN:')).toHaveCount(0);
        await expect(readerUrnLinks(reader)).toHaveCount(0);
    }
}

/** An article's public page shows the "URN" heading with the resolver link, or (`urn` null) neither, its "Section" heading the control (Rule 21). */
async function expectArticlePage(reader, address, urn) {
    await reader.goto(address);
    await expect(reader.getByRole('heading', {name: 'Section', exact: true})).toBeVisible({timeout: 30_000});
    await expect(articleUrnHeading(reader)).toHaveCount(urn ? 1 : 0);
    await expect(readerUrnLinks(reader)).toHaveText(urn ? [`${RESOLVER}${urn}`] : []);
    if (urn) {
        await expect(readerUrnLinks(reader)).toHaveAttribute('href', `${RESOLVER}${urn}`);
    }
}

test.describe('identifiers', () => {
    test('S1: switch publisher IDs on and type them', {tag: '@smoke'}, async ({asUser, ojsApi, appContext, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s1', testInfo);
        const spare = `${tag}x`;
        const {manager, author} = await seedJournal(ojsApi, tag, {
            extra: [user(spare, 'Xena', 'Spare', ['author'])],
        });
        const title = `Submission ${tag}`;
        const [{submissionId}, control] = await Promise.all([
            ojsApi.createSubmission({tag, context: tag, submitter: author, title, galleys: [galley('PDF'), galley('HTML')]}),
            ojsApi.createSubmission({tag: `${tag}c`, context: tag, submitter: spare}),
        ]);
        const office = await officeAs(asUser, appContext, manager, tag);
        const {page, ids, galleys} = office;
        const settings = new PublisherIdSettings(page, tag);
        const nativeXml = new NativeXmlPage(page, tag, NATIVE_LABELS);

        // Control: before the first "Save" on Settings the Metadata page
        // shows no "Publisher ID" (Rules 1, 2).
        await ids.openMetadata(submissionId);
        await expect(ids.metadataPublisherIdBox()).toHaveCount(0);

        // The "Publisher ID" boxes: the help text and four boxes, all
        // unticked; tick Publications and Galleys, "Save" (Fields;
        // Settings bullet 1).
        await settings.open();
        await expect(settings.group()).toContainText(TEXT.publisherIdHelp);
        expect(await settings.boxes()).toEqual(JOURNAL_BOXES.map((label) => ({label, checked: false})));
        await settings.setBoxes({'Enable for Publications': true, 'Enable for Galleys': true});
        await settings.save();

        // The Metadata page: a "Publisher ID" box; "pid-a1" saved and back
        // after a reload (Rules 2, 3). The Activity Log's baseline first.
        await ids.openMetadata(submissionId);
        const logBefore = await activityLogCounts(office);
        await expect(ids.metadataPublisherIdBox()).toHaveValue('');
        await ids.metadataPublisherIdBox().fill('pid-a1');
        await ids.save();
        await ids.openMetadata(submissionId);
        await expect(ids.metadataPublisherIdBox()).toHaveValue('pid-a1');

        // A galley's publisher ID: digits alone and "/" refused at the top of
        // the tab with the window open; "pid-g1" closes the window with no
        // notice and is back when the tab is opened again (Rule 4).
        await galleys.open(submissionId);
        let tab = await galleys.openIdentifiers('PDF');
        await tab.publisherIdBox().fill('12345');
        await tab.saveRefused();
        await expect(tab.form()).toContainText(TEXT.notANumber('12345'));
        await tab.publisherIdBox().fill('a/b');
        await tab.saveRefused();
        await expect(tab.form()).toContainText(TEXT.slash);
        await expect(tab.form()).not.toContainText(TEXT.notANumber('12345'));
        await tab.publisherIdBox().fill('pid-g1');
        await tab.saveWithNoNotice();
        tab = await galleys.openIdentifiers('PDF');
        await expect(tab.publisherIdBox()).toHaveValue('pid-g1');
        await tab.close();

        // A publisher ID another galley has: refused on "HTML" (Rule 4).
        tab = await galleys.openIdentifiers('HTML');
        await tab.publisherIdBox().fill('pid-g1');
        await tab.saveRefused();
        await expect(tab.form()).toContainText(TEXT.duplicate('pid-g1', 'journal'));
        await tab.close();

        // A window that adds a galley: no "Identifiers" tab and no
        // "Publisher ID", the form's "Galley Label" drawn (Fields, the
        // "Identifiers" tab).
        const add = await galleys.openAdd();
        await expect(add.dialog.getByRole('tab')).toHaveCount(0);
        await expect(add.dialog.getByText('Identifiers')).toHaveCount(0);
        await expect(add.dialog.getByText('Publisher ID')).toHaveCount(0);
        await add.close();

        // The Activity Log: one "Submission metadata updated" line more,
        // from the Metadata page, and nothing from the galley saves (Side
        // effects).
        const logAfter = await activityLogCounts(office);
        expect(logAfter.metadata).toBe(logBefore.metadata + 1);
        expect(logAfter.total).toBe(logBefore.total + 1);

        // No email about these saves: bounded by the one mail the test sends
        // itself the same way, a "Notify" to the spare (Side effects; A8).
        const notify = new PublicationScreen(page, tag);
        await notify.gotoWorkflow(control.submissionId);
        await notify.openStage('Submission');
        await notify.notifyParticipant('Xena Spare', `<p>Control ${tag}</p>`);
        const afterControl = {to: mailOf(spare), contains: `Control ${tag}`};
        await pkpMail.expectNone({to: mailOf(author), afterControl});
        await pkpMail.expectNone({to: mailOf(manager), afterControl});

        // The Native XML export: the file holds both values (Side effects).
        const xml = await nativeXml.exportXml(title);
        expect(xml).toContain('pid-a1');
        expect(xml).toContain('pid-g1');

        // Switched off: no "Publisher ID" on the Metadata page, and none in
        // the "PDF" galley's window, whose "Edit Metadata" is there (Rule 2;
        // Settings bullet 1).
        await settings.open();
        await settings.setBoxes({'Enable for Publications': false, 'Enable for Galleys': false});
        await settings.save();
        await ids.openMetadata(submissionId);
        await expect(ids.metadataPublisherIdBox()).toHaveCount(0);
        await galleys.open(submissionId);
        tab = await galleys.openEdit('PDF');
        await expect(tab.tab('Edit Metadata')).toBeVisible();
        await expect(tab.tab('Identifiers')).toHaveCount(0);
        await expect(tab.dialog.getByText('Publisher ID')).toHaveCount(0);
        await tab.close();

        // On again: both values are back (Rule 2).
        await settings.open();
        await settings.setBoxes({'Enable for Publications': true, 'Enable for Galleys': true});
        await settings.save();
        await ids.openMetadata(submissionId);
        await expect(ids.metadataPublisherIdBox()).toHaveValue('pid-a1');
        await galleys.open(submissionId);
        tab = await galleys.openIdentifiers('PDF');
        await expect(tab.publisherIdBox()).toHaveValue('pid-g1');

        // Leaving the tab with a typed value: "Edit Metadata" asks; refused,
        // the tab stays with "pid-g2"; "Cancel" asks nothing and drops it
        // (Fields, the "Identifiers" tab).
        await tab.publisherIdBox().fill('pid-g2');
        await office.refusing(() => tab.tab('Edit Metadata').click());
        await tab.expectOnTab('Identifiers');
        await expect(tab.publisherIdBox()).toBeVisible();
        await expect(tab.publisherIdBox()).toHaveValue('pid-g2');
        await office.unasked(() => tab.cancel());
        tab = await galleys.openIdentifiers('PDF');
        await expect(tab.publisherIdBox()).toHaveValue('pid-g1');
        await tab.close();
    });

    test('S2: configure the URN plugin', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s2', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {issues: [{volume: 1, number: 1, year: 2026}]});
        const {submissionId} = await ojsApi.createSubmission({tag, context: tag, submitter: author});
        const office = await officeAs(asUser, appContext, manager, tag);
        const {page, screen, issues, plugins} = office;

        // The plugin: under "Public Identifier Plugins", unticked; tick it
        // (Settings bullet 2).
        await plugins.openPlugins();
        await expect(plugins.rowCategory()).toContainText('Public Identifier Plugins');
        await expect(plugins.row()).toContainText('URN');
        await expect(plugins.enabledBox()).not.toBeChecked();
        await plugins.setEnabled(true);

        // Control: with the plugin enabled and nothing saved yet, the
        // Publication area lists no "Identifiers" (Rule 7).
        await screen.gotoEditorial(submissionId);
        expect(await screen.publicationPages()).toContain('Metadata');
        await expect(screen.pageLink('Identifiers')).toHaveCount(0);

        // The window as it opens (Fields; Settings bullets 3–5).
        await plugins.openPlugins();
        await plugins.openSettings();
        await expect(page.getByRole('dialog', {name: 'URN', exact: true})).toBeVisible();
        await expect(plugins.window()).toContainText(URN_WINDOW_INTRO);
        await expect(plugins.form()).toContainText('Journal Content');
        for (const kind of URN_KINDS) {
            await expect(plugins.kindBox(kind)).not.toBeChecked();
        }
        await expect(plugins.checkNumberBox()).not.toBeChecked();
        // The kinds and "Check Number" are the window's only boxes.
        await expect(plugins.form().getByRole('checkbox')).toHaveCount(URN_KINDS.length + 1);
        await expect(plugins.suffixRadio('default')).toBeChecked();
        for (const pattern of DEFAULT_PATTERNS) {
            await expect(plugins.form()).toContainText(pattern);
        }
        expect(await plugins.namespaceOptions()).toEqual(NAMESPACES);
        await expect(plugins.reassignButton()).toBeVisible();

        // Leaving with something changed: the header "Close" asks; refused,
        // the window stays; "Cancel" asks nothing and drops the prefix
        // (Fields, under the settings window's table).
        await plugins.prefixBox().fill('urn:x:');
        await plugins.prefixBox().blur();
        await office.refusing(() => plugins.pressClose());
        await expect(plugins.prefixBox()).toBeVisible();
        await expect(plugins.prefixBox()).toHaveValue('urn:x:');
        await office.unasked(() => plugins.cancel());
        await plugins.openPlugins();
        await plugins.openSettings();
        await expect(plugins.prefixBox()).toHaveValue('');
        await plugins.cancel();

        // An issue's tab before the settings are saved: "Cancel" and "Save",
        // no box and no area (Rule 15).
        await issues.open();
        const tab = await issues.openIdentifiers(issueName(1));
        await expect(tab.form().locator('a, button').filter({visible: true})).toHaveText(['Cancel', 'Save']);
        await expect(tab.form().locator('input, select, textarea').filter({visible: true})).toHaveCount(0);
        await expect(tab.urnArea()).toHaveCount(0);
        await expect(tab.objectsArea()).toHaveCount(0);
        await tab.close();

        // Required boxes left empty: refused in the browser under "URN
        // Prefix", "Namespace" and "Resolver URL", nothing sent (Fields).
        await plugins.openPlugins();
        await plugins.openSettings();
        await plugins.setKind('Articles', true);
        expect(await plugins.saveRefusedInBrowser(plugins.fieldError('urnPrefix'))).toBe(0);
        await expect(plugins.fieldError('urnPrefix')).toHaveText(TEXT.required);
        await expect(plugins.fieldError('urnNamespace')).toHaveText(TEXT.required);
        await expect(plugins.fieldError('urnResolver')).toHaveText(TEXT.required);

        // A resolver address that is not a full web address (Fields).
        await plugins.prefixBox().fill(PREFIX);
        await plugins.namespaceSelect().selectOption('urn:nbn:de');
        await plugins.resolverBox().fill('https://nbn-resolving');
        const invalidUrl = plugins.fieldError('urnResolver').filter({hasText: TEXT.invalidUrl});
        expect(await plugins.saveRefusedInBrowser(invalidUrl)).toBe(0);

        // A prefix not shaped "urn:…:": the server's refusal at the top of
        // the window, which stays open (Fields; the top line only, A10).
        await plugins.resolverBox().fill(RESOLVER);
        await plugins.prefixBox().fill('nbn:de:0000-');
        await plugins.saveRefusedByServer();
        await expect(plugins.formErrorItems()).toHaveText([TEXT.prefixPattern]);

        // No kind ticked (Fields).
        await plugins.prefixBox().fill(PREFIX);
        await plugins.setKind('Articles', false);
        await plugins.saveRefusedByServer();
        await expect(plugins.formErrors()).toContainText('Errors occurred processing this form:');
        await expect(plugins.formErrorItems()).toHaveText([TEXT.noKind]);

        // Saved: the window closes with the notice (Fields).
        await plugins.setKind('Articles', true);
        await plugins.saveAccepted();

        // The other side: the version now lists "Identifiers" (Rule 7).
        await screen.gotoEditorial(submissionId);
        expect(await screen.publicationPages()).toContain('Identifiers');
    });

    test('S3: assign an article\'s URN and publish it', async ({asUser, ojsApi, appContext, browser, baseURL}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s3', testInfo);
        const layoutEditor = `${tag}le`;
        const {manager, author} = await seedJournal(ojsApi, tag, {
            extra: [user(layoutEditor, 'Leo', 'Layout', ['layoutEditor'])],
            issues: [{volume: 1, number: 2, year: 2026, published: true}],
            plugins: urnPlugin({publication: true}),
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            files: [{file: 'article.pdf'}],
            ...IN_PRODUCTION,
            participants: [{username: layoutEditor, role: 'layoutEditor'}],
        });
        const urn = `${PREFIX}jpk.v1i2.${submissionId}`;
        const office = await officeAs(asUser, appContext, manager, tag);
        const {page, screen, ids, plugins} = office;

        // No issue yet: a greyed box, no "Assign", the message (Rule 9).
        await ids.open(submissionId);
        await expect(ids.field()).toContainText(TEXT.noIssue);
        await expect(ids.box()).toBeDisabled();
        await expect(ids.assignButton()).toHaveCount(0);

        // Assigned to an issue on the "Issue" page: "Assign" offered (Rule 9).
        await screen.openIssuePage();
        await screen.assignIssueOnPage('Assign to Issue', issueName(2));
        await ids.select();
        await expect(ids.assignButton()).toBeVisible();
        await expect(ids.field()).not.toContainText(TEXT.noIssue);

        // Assign, then leave: the box fills and "Clear" replaces "Assign";
        // away to "Metadata" and back, nothing asked, the box empty again
        // (Rules 8, 9).
        await ids.assignButton().click();
        await expect(ids.box()).toHaveValue(urn);
        await expect(ids.clearButton()).toBeVisible();
        await expect(ids.assignButton()).toHaveCount(0);
        await office.unasked(async () => {
            await screen.selectPage('Metadata');
            await ids.select();
        });
        await expect(ids.box()).toHaveValue('');
        await expect(ids.assignButton()).toBeVisible();

        // Assign and save: stored across a reload, with "Clear"; one
        // "Submission metadata updated" line more (Rule 9; Side effects).
        const logBefore = await activityLogCounts(office);
        await ids.assignButton().click();
        await ids.save();
        await ids.open(submissionId);
        await expect(ids.box()).toHaveValue(urn);
        await expect(ids.clearButton()).toBeVisible();
        const logAfter = await activityLogCounts(office);
        expect(logAfter.metadata).toBe(logBefore.metadata + 1);

        // "Clear" alone saves nothing: nothing asked, the URN back after a
        // reload (Rule 9).
        await office.unasked(async () => {
            await ids.clearButton().click();
            await expect(ids.box()).toHaveValue('');
            await ids.open(submissionId);
        });
        await expect(ids.box()).toHaveValue(urn);

        // "Clear" and "Save": empty, "Assign" back (Rules 9, 11).
        await ids.clearButton().click();
        await ids.save();
        await ids.open(submissionId);
        await expect(ids.box()).toHaveValue('');
        await expect(ids.assignButton()).toBeVisible();

        // The Layout Editor: the same page with "Save" greyed, the manager's
        // the control (Actors row 4; A9 not asserted).
        await expect(ids.saveButton()).toBeEnabled();
        const assistant = await officeAs(asUser, appContext, layoutEditor, tag);
        await assistant.ids.open(submissionId);
        await expect(assistant.ids.saveButton()).toBeDisabled();

        // No URN in the confirmation window: the warning, in one line and no
        // table; closed without confirming (Rule 17).
        await screen.pressPublishDirect();
        await expect(screen.publishWindow()).toContainText(TEXT.urnNotAssigned);
        await expect(publishUrnTable(screen.publishWindow())).toHaveCount(0);
        await screen.closePublishWindow();

        // The URN in the confirmation window, then published (Rule 17).
        await ids.open(submissionId);
        await ids.assignButton().click();
        await ids.save();
        await screen.pressPublishDirect();
        await expect(screen.publishWindow()).toContainText(TEXT.urnWillBe(urn));
        await expect(screen.publishWindow()).not.toContainText(TEXT.urnNotAssigned);
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');

        // The reader's page: "URN" and the resolver link (Rule 21; Settings
        // bullet 6).
        const reader = await readerPage(browser, baseURL);
        const articleUrl = `/index.php/${tag}/article/view/${submissionId}`;
        await expectArticlePage(reader, articleUrl, urn);

        // "Articles" unticked, "Issues" in its place: the link stays (Rule
        // 21); then the settings put back.
        await plugins.openPlugins();
        await plugins.openSettings();
        await plugins.setKind('Issues', true);
        await plugins.setKind('Articles', false);
        await plugins.saveAccepted();
        await expectArticlePage(reader, articleUrl, urn);
        await plugins.openPlugins();
        await plugins.openSettings();
        await expect(plugins.kindBox('Articles')).not.toBeChecked();
        await plugins.setKind('Articles', true);
        await plugins.setKind('Issues', false);
        await plugins.saveAccepted();

        // Control, then the plugin switched off: no URN on the article's
        // page, no "Identifiers" under the published version; on again, the
        // link is back (Rules 20, 21; Settings bullet 2).
        await expectArticlePage(reader, articleUrl, urn);
        await screen.gotoEditorial(submissionId);
        expect(await screen.publicationPages()).toContain('Identifiers');
        await plugins.openPlugins();
        await plugins.setEnabled(false);
        await expectArticlePage(reader, articleUrl, null);
        await screen.gotoEditorial(submissionId);
        const pagesWhileOff = await screen.publicationPages();
        expect(pagesWhileOff).toContain('Metadata');
        expect(pagesWhileOff).not.toContain('Identifiers');
        await plugins.openPlugins();
        await plugins.setEnabled(true);
        await expectArticlePage(reader, articleUrl, urn);

        // "Reassign URNs": the question, "OK"; the window stays and says
        // nothing; the article's page shows no URN (Rule 18).
        await plugins.openPlugins();
        await plugins.openSettings();
        await answerQuestion(page, await plugins.pressReassign(), 'OK', REASSIGN_REQUEST);
        await expect(plugins.prefixBox()).toBeVisible();
        await expect(plugins.formErrors()).toHaveCount(0);
        await expect(pageNotices(page)).toHaveText('');
        await expectArticlePage(reader, articleUrl, null);
    });

    test('S4: type URNs item by item', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(420_000);
        const tag = makeTag('s4', testInfo);
        const {manager, author} = await seedJournal(ojsApi, tag, {
            plugins: urnPlugin({publication: true, galleys: true, suffix: 'customId', checkNo: true}),
        });
        const [first, second] = await Promise.all([
            ojsApi.createSubmission({tag: `${tag}a`, context: tag, submitter: author, galleys: [galley('PDF'), galley('HTML')]}),
            ojsApi.createSubmission({tag: `${tag}b`, context: tag, submitter: author, galleys: [galley('PDF')]}),
        ]);
        const {page, ids, galleys, plugins} = await officeAs(asUser, appContext, manager, tag);
        /** A galley's "Identifiers" tab, from the article's "Galleys" page opened anew. */
        const openTab = async (submission, label) => {
            await galleys.open(submission.submissionId);
            return galleys.openIdentifiers(label);
        };

        // The typed box: plain, the help, "Add Check Number" greyed while
        // empty (Fields, the article's "Identifiers" page).
        await ids.open(first.submissionId);
        await expect(ids.box()).toBeEditable();
        await expect(ids.box()).toHaveValue('');
        await expect(ids.field()).toContainText(TEXT.mustBegin(PREFIX));
        await expect(ids.addCheckNumberButton()).toBeDisabled();

        // Without the prefix: refused under the box; nothing kept (Rule 11).
        await ids.box().fill('e2e2');
        await ids.saveRefused();
        await expect(ids.fieldError(TEXT.mustBegin(PREFIX))).toBeVisible({timeout: 30_000});
        await ids.open(first.submissionId);
        await expect(ids.box()).toHaveValue('');

        // With a check number: one digit added, saved, kept (Rule 10; the
        // digit's value is A6's).
        await ids.box().fill(`${PREFIX}abc`);
        await ids.addCheckNumberButton().click();
        await expect(ids.box()).toHaveValue(new RegExp(`^${PREFIX}abc\\d$`));
        const firstUrn = await ids.box().inputValue();
        await ids.save();
        await ids.open(first.submissionId);
        await expect(ids.box()).toHaveValue(firstUrn);

        // Another article's URN: refused (Rule 11).
        await ids.open(second.submissionId);
        await ids.box().fill(firstUrn);
        await ids.saveRefused();
        await expect(ids.fieldError(TEXT.suffixInUse)).toBeVisible({timeout: 30_000});

        // A galley's suffix: the individual area; "g1" saved, then the
        // preview with the ticked box; saved again, the URN assigned
        // (Rules 12, 13; Fields, the "Identifiers" tab).
        let tab = await openTab(first, 'PDF');
        await expect(tab.form().getByRole('group', {name: 'URN'})).toBeVisible();
        await expect(tab.urnArea()).toContainText(TEXT.suffixIntro);
        await expect(tab.urnPrefixBox()).toBeDisabled();
        await expect(tab.urnPrefixBox()).toHaveValue(PREFIX);
        await expect(tab.urnSuffixBox()).toBeEditable();
        await expect(tab.addCheckNumberButton()).toBeVisible();
        await expect(tab.urnArea()).toContainText(TEXT.suffixMissing);
        await expect(tab.assignBox()).toHaveCount(0);
        await tab.urnSuffixBox().fill('g1');
        await tab.save();
        tab = await galleys.openIdentifiers('PDF');
        await expect(tab.urnSuffixBox()).toHaveValue('g1');
        await expectPreview(tab);
        await tab.save();
        tab = await galleys.openIdentifiers('PDF');
        await expectAssigned(tab, `${PREFIX}g1`);
        await tab.close();

        // A suffix another galley uses: refused, "g1" kept, the window open
        // (Rule 12a).
        tab = await openTab(second, 'PDF');
        await tab.urnSuffixBox().fill('g1');
        await tab.saveRefused();
        await expect(tab.form()).toContainText(TEXT.suffixInUse);
        await expect(tab.urnSuffixBox()).toHaveValue('g1');

        // A suffix saved on two galleys, neither assigned: "g2" accepted on
        // the second article's "PDF" and on the first's "HTML"; both show it
        // with the preview and the ticked box (Rules 12, 12a).
        await tab.urnSuffixBox().fill('g2');
        await tab.save();
        tab = await openTab(first, 'HTML');
        await tab.urnSuffixBox().fill('g2');
        await tab.save();
        tab = await galleys.openIdentifiers('HTML');
        await expect(tab.urnSuffixBox()).toHaveValue('g2');
        await expectPreview(tab);
        await tab.close();
        tab = await openTab(second, 'PDF');
        await expect(tab.urnSuffixBox()).toHaveValue('g2');
        await expectPreview(tab);
        await tab.close();

        // The first of the two to be assigned gets the URN; the other's next
        // "Save" is refused, with the box ticked and with it unticked (Rules
        // 12a, 13).
        tab = await openTab(first, 'HTML');
        await expect(tab.assignBox()).toBeChecked();
        await tab.save();
        tab = await galleys.openIdentifiers('HTML');
        await expectAssigned(tab, `${PREFIX}g2`);
        await tab.close();
        tab = await openTab(second, 'PDF');
        await expect(tab.assignBox()).toBeChecked();
        await tab.saveRefused();
        await expect(tab.form()).toContainText(TEXT.suffixInUse);
        await tab.assignBox().uncheck();
        await tab.saveRefused();
        await expect(tab.form()).toContainText(TEXT.suffixInUse);

        // A new suffix and its URN in one "Save" (Rule 13).
        await tab.urnSuffixBox().fill('g3');
        await tab.assignBox().check();
        await tab.save();
        tab = await galleys.openIdentifiers('PDF');
        await expectAssigned(tab, `${PREFIX}g3`);
        await tab.close();

        // Control, then "Reassign URNs": the article's typed URN is gone;
        // the galley's suffix is kept with the preview and the ticked box,
        // and "Save" assigns it again (Rule 18).
        await ids.open(first.submissionId);
        await expect(ids.box()).toHaveValue(firstUrn);
        await plugins.openPlugins();
        await plugins.openSettings();
        await answerQuestion(page, await plugins.pressReassign(), 'OK', REASSIGN_REQUEST);
        await ids.open(first.submissionId);
        await expect(ids.box()).toHaveValue('');
        tab = await openTab(first, 'PDF');
        await expect(tab.urnSuffixBox()).toHaveValue('g1');
        await expectPreview(tab);
        await tab.save();
        tab = await galleys.openIdentifiers('PDF');
        await expectAssigned(tab, `${PREFIX}g1`);
        await tab.close();

        // Control: a URN nobody has is saved on the second article, where the
        // first's was refused (Rules 10, 11).
        await ids.open(second.submissionId);
        await expect(ids.box()).toHaveValue('');
        await ids.box().fill(`${PREFIX}xyz`);
        await ids.save();
        await ids.open(second.submissionId);
        await expect(ids.box()).toHaveValue(`${PREFIX}xyz`);
    });

    test('S5: a galley\'s URN from the default pattern', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const sectionEditor = `${tag}se`;
        const {manager, author} = await seedJournal(ojsApi, tag, {
            extra: [user(sectionEditor, 'Sena', 'Section', ['sectionEditor'])],
            enablePublisherId: ['galley'],
            issues: [{volume: 1, number: 2, year: 2026, published: true}],
            plugins: urnPlugin({publication: true, galleys: true, checkNo: true}),
        });
        const submission = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            ...IN_PRODUCTION,
            galleys: [galley('PDF')],
            participants: [{username: sectionEditor, role: 'sectionEditor', canChangeMetadata: false}],
        });
        const {submissionId} = submission;
        const galleyUrn = new RegExp(`${PREFIX}jpk\\.v1i2\\.${submissionId}\\.g${submission.galleys[0].id}\\d(?!\\d)`);
        const {page, screen, ids, galleys} = await officeAs(asUser, appContext, manager, tag);
        const publicationRow = publishUrnRow(screen.publishWindow(), 'Publication');
        const galleyRow = publishUrnRow(screen.publishWindow(), 'Galley: PDF');

        // A piece missing: "Publisher ID", and the pattern with its issue
        // placeholders unfilled (Rule 12).
        await galleys.open(submissionId);
        let tab = await galleys.openIdentifiers('PDF');
        await expect(tab.publisherIdBox()).toBeVisible();
        await expect(tab.form().getByRole('group', {name: 'URN'})).toBeVisible();
        await expect(tab.urnArea()).toContainText('%v');
        await expect(tab.urnArea()).toContainText('%i');
        await expect(tab.urnArea()).toContainText(TEXT.unresolved);
        await expect(tab.assignBox()).toHaveCount(0);
        await tab.close();

        // The issue chosen on the way to publishing: the issue is asked for
        // first, then the table with both rows "Unassigned"; closed without
        // confirming, the issue stays and "Identifiers" offers "Assign"
        // (Rules 17, 17a).
        await screen.pressPublishAndPickIssue(issueName(2));
        await expect(publishUrnTable(screen.publishWindow()).getByRole('columnheader')).toHaveText(['URN', 'Item']);
        await expect(publicationRow).toContainText(TEXT.unassigned);
        await expect(galleyRow).toContainText(TEXT.unassigned);
        await screen.closePublishWindow();
        await ids.open(submissionId);
        await expect(ids.assignButton()).toBeVisible();
        await expect(ids.box()).toHaveValue('');

        // The galley's URN, its issue known: the URN with its check digit,
        // the preview, the ticked box (Rules 8, 12; Settings bullet 5).
        await galleys.open(submissionId);
        tab = await galleys.openIdentifiers('PDF');
        await expect(tab.urnArea()).toContainText(galleyUrn);
        await expectPreview(tab);
        const urn = /** @type {RegExpMatchArray} */ ((await tab.urnArea().innerText()).match(galleyUrn))[0];

        // A publisher ID save assigns the URN too, with no notice (Rules 12,
        // 13).
        await tab.publisherIdBox().fill('pid-g3');
        await tab.saveWithNoNotice();
        tab = await galleys.openIdentifiers('PDF');
        await expect(tab.publisherIdBox()).toHaveValue('pid-g3');
        await expectAssigned(tab, urn);
        await tab.close();

        // The confirmation window: "Publication" unassigned with the warning
        // sign, "Galley: PDF" with the URN and none (Rule 17).
        await screen.pressPublishDirect();
        await expect(publicationRow).toContainText(TEXT.unassigned);
        await expect(publicationRow.locator('.fa-exclamation-triangle')).toBeVisible();
        await expect(galleyRow).toContainText(urn);
        await expect(galleyRow.locator('.fa-exclamation-triangle')).toHaveCount(0);
        await screen.closePublishWindow();

        // The Section Editor, whose "Permissions" box is unticked, saves the
        // tab (Actors row 6).
        const section = await officeAs(asUser, appContext, sectionEditor, tag);
        await section.galleys.open(submissionId);
        let sectionTab = await section.galleys.openIdentifiers('PDF');
        await expect(sectionTab.publisherIdBox()).toHaveValue('pid-g3');
        await sectionTab.publisherIdBox().fill('pid-g4');
        await sectionTab.save();
        sectionTab = await section.galleys.openIdentifiers('PDF');
        await expect(sectionTab.publisherIdBox()).toHaveValue('pid-g4');
        await sectionTab.close();

        // "Clear": "Cancel" keeps the URN; "OK" removes it at once; opened
        // again, the preview and the ticked box are back (Rule 14; the tab
        // before the reopen is A14's).
        await galleys.open(submissionId);
        tab = await galleys.openIdentifiers('PDF');
        let question = await tab.pressClear(tab.clearLink(), TEXT.clearQuestion);
        await expect(page.getByRole('dialog', {name: 'Delete', exact: true})).toBeVisible();
        await answerQuestion(page, question, 'Cancel');
        await expectAssigned(tab, urn);
        question = await tab.pressClear(tab.clearLink(), TEXT.clearQuestion);
        await answerQuestion(page, question, 'OK', CLEAR_REQUEST);
        await tab.close();
        tab = await galleys.openIdentifiers('PDF');
        await expectPreview(tab);
        await tab.close();

        // Control: the confirmation window's "Galley: PDF" row now reads
        // "Unassigned" (Rule 17).
        await screen.pressPublishDirect();
        await expect(galleyRow).toContainText(TEXT.unassigned);
        await expect(galleyRow).not.toContainText(urn);
        await screen.closePublishWindow();
    });

    test('S6: an issue\'s URN', async ({asUser, ojsApi, appContext, browser, baseURL}, testInfo) => {
        test.setTimeout(480_000);
        const tag = makeTag('s6', testInfo);
        const {manager, author, response} = await seedJournal(ojsApi, tag, {
            onlineIssn: '0378-5955',
            publisherInstitution: 'Test Publisher',
            enablePublisherId: ['publication', 'issue', 'issueGalley'],
            issues: [2, 3, 4, 5].map((number) => ({
                volume: 1,
                number,
                year: 2026,
                ...(number === 2 ? {galleys: [galley('PDF'), galley('HTML')]} : {}),
            })),
            plugins: urnPlugin({issue: true, publication: true, galleys: true}),
        });
        const title = `Submission ${tag}`;
        const submission = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title,
            ...IN_PRODUCTION,
            galleys: [galley('PDF')],
        });
        const {submissionId} = submission;
        const issueUrn = (number) => `${PREFIX}jpk.v1i${number}`;
        const issuePage = (number) =>
            `/index.php/${tag}/issue/view/${response.issues.find((i) => String(i.number) === String(number)).id}`;
        const articleUrn = `${issueUrn(2)}.${submissionId}`;
        const galleyUrn = `${articleUrn}.g${submission.galleys[0].id}`;
        const office = await officeAs(asUser, appContext, manager, tag);
        const {page, screen, ids, galleys, issues, plugins} = office;
        const reader = await readerPage(browser, baseURL);

        // The issue's "Identifiers" tab: after "Issue Galleys"; "Publisher
        // ID", the URN area with the preview and the ticked box, and below
        // it the "Clear Issue Objects URNs" block (Rules 8, 12, 15).
        await issues.open();
        let tab = await issues.openEdit(issueName(2));
        expect(await tab.tabNames()).toEqual(['Table of Contents', 'Issue Data', 'Issue Galleys', 'Identifiers']);
        await tab.openIdentifiersTab();
        await expect(tab.publisherIdBox()).toBeVisible();
        await expect(tab.form().getByRole('group', {name: 'URN', exact: true})).toContainText(issueUrn(2));
        await expectPreview(tab, 'issue');
        await expect(tab.objectsArea()).toContainText(TEXT.issueObjectsIntro);
        await expect(tab.clearIssueObjectsLink()).toBeVisible();
        const text = (await tab.form().innerText()).replace(/\s+/g, ' ');
        expect(text.indexOf(TEXT.issueObjectsIntro)).toBeGreaterThan(text.indexOf(TEXT.preview));

        // Leaving the tab with a typed value: "Issue Data" asks; refused, the
        // tab stays with "pid-i1"; "Cancel" asks nothing (Fields, the
        // "Identifiers" tab).
        await tab.publisherIdBox().fill('pid-i1');
        await office.refusing(() => tab.tab('Issue Data').click());
        await tab.expectOnTab('Identifiers');
        await expect(tab.publisherIdBox()).toBeVisible();
        await expect(tab.publisherIdBox()).toHaveValue('pid-i1');
        await office.unasked(() => tab.cancel());

        // An issue galley's Publisher ID: the column; digits alone refused in
        // a notice with the form open, "ig/1" accepted and listed, and
        // refused on the other galley (Actors row 8; Fields, the issue galley
        // form; Rule 4).
        await issues.open();
        const issueGalleys = await issues.openIssueGalleys(issueName(2));
        await expect(await issueGalleys.publisherIdCell('PDF')).toHaveText('');
        await issueGalleys.openEditForm('PDF');
        await issueGalleys.publisherIdBox().fill('12345');
        await issueGalleys.saveRefused(TEXT.notANumber('12345'));
        await issueGalleys.publisherIdBox().fill('ig/1');
        await issueGalleys.save();
        await expect(await issueGalleys.publisherIdCell('PDF')).toHaveText('ig/1');
        await issueGalleys.openEditForm('HTML');
        await issueGalleys.publisherIdBox().fill('ig/1');
        await issueGalleys.saveRefused(TEXT.duplicate('ig/1', 'journal'));
        await issueGalleys.cancelForm();
        await expect(await issueGalleys.publisherIdCell('HTML')).toHaveText('');

        // "Publish Issue": the ticked box naming the URN; "OK" (Rule 16).
        // The email box is the issue feature's; unticked so no job is queued.
        await issues.open();
        let publishIssue = await issues.openPublishIssue(issueName(2));
        await expect(publishIssue.dialog()).toContainText(TEXT.publishIssueQuestion);
        await expect(publishIssue.urnArea()).toContainText(TEXT.assignIssueUrn(issueUrn(2)));
        await expect(publishIssue.assignBox()).toBeChecked();
        await publishIssue.mailBox().uncheck();
        await publishIssue.ok();

        // The issue's page, signed out: "URN:" with the resolver link; back
        // on Issues, the tab shows the URN assigned (Rules 12, 21).
        await expectIssuePage(reader, issuePage(2), issueUrn(2));
        await issues.open({back: true});
        tab = await issues.openIdentifiers(issueName(2));
        await expectAssigned(tab, issueUrn(2), 'issue');
        await tab.close();

        // An issue whose URN is already stored: the tab's "Save" stores it,
        // "Publish Issue" says so and has no box, and the page shows it
        // (Rules 13, 16, 21).
        await issues.open();
        tab = await issues.openIdentifiers(issueName(4));
        await expectPreview(tab, 'issue');
        await tab.save();
        await issues.open();
        publishIssue = await issues.openPublishIssue(issueName(4));
        await expect(publishIssue.urnArea()).toContainText(TEXT.issueUrnAssigned(issueUrn(4)));
        await expect(publishIssue.assignBox()).toHaveCount(0);
        await publishIssue.mailBox().uncheck();
        await publishIssue.ok();
        await expectIssuePage(reader, issuePage(4), issueUrn(4));

        // An article with its URN in the issue: assigned, "pid-a6" and the
        // article's URN saved, the galley's assigned by a plain "Save"
        // (Rules 3, 9, 13).
        await assignToIssue(office, submissionId, issueName(2));
        await ids.openMetadata(submissionId);
        await ids.metadataPublisherIdBox().fill('pid-a6');
        await ids.save();
        await ids.open(submissionId);
        await ids.assignButton().click();
        await ids.save();
        await ids.open(submissionId);
        await expect(ids.box()).toHaveValue(articleUrn);
        await galleys.open(submissionId);
        tab = await galleys.openIdentifiers('PDF');
        await expectPreview(tab);
        await tab.save();
        tab = await galleys.openIdentifiers('PDF');
        await expectAssigned(tab, galleyUrn);
        await tab.close();

        // The confirmation window: the two rows, each with its URN, and none
        // for the issue; confirmed (Rule 17; Settings bullet 3).
        await screen.pressPublishDirect();
        const table = publishUrnTable(screen.publishWindow());
        await expect(table.getByRole('columnheader')).toHaveText(['URN', 'Item']);
        await expect(table.locator('tbody tr')).toHaveText([
            new RegExp(`^\\s*${articleUrn}\\s*Publication\\s*$`),
            new RegExp(`^\\s*${galleyUrn}\\s*Galley: PDF\\s*$`),
        ]);
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');

        // The article's page, signed out: its URN link, and neither the
        // galley's URN nor "pid-a6" (Rule 21).
        await expectArticlePage(reader, `/index.php/${tag}/article/view/${submissionId}`, articleUrn);
        await expect(reader.locator('body')).not.toContainText(galleyUrn);
        await expect(reader.locator('body')).not.toContainText('pid-a6');

        // What harvesters get: Dublin Core with the three URNs; the two MARC
        // formats with the article and no URN and no "pid-a6" (Side effects).
        const oai = new OaiRepository(String(baseURL), tag);
        const dublinCore = await oai.listRecords();
        expect(dublinCore.records).toHaveLength(1);
        expect(dublinCore.body).toContain(title);
        const urnsInRecord = Object.values(dublinCore.records[0].dc).flat().filter((v) => String(v).startsWith('urn:'));
        expect(urnsInRecord.sort()).toEqual([issueUrn(2), articleUrn, galleyUrn].sort());
        for (const metadataPrefix of ['marcxml', 'oai_marc']) {
            const marc = await oai.listRecords({metadataPrefix});
            expect(marc.records, metadataPrefix).toHaveLength(1);
            expect(marc.body, metadataPrefix).toContain(title);
            expect(marc.body, metadataPrefix).not.toContain('urn:nbn');
            expect(marc.body, metadataPrefix).not.toContain('pid-a6');
        }

        // The exported files: Native XML with "pid-a6" and the two URNs,
        // PubMed with "pid-a6" (Side effects).
        const xml = await new NativeXmlPage(page, tag, NATIVE_LABELS).exportXml(title);
        expect(xml).toContain('pid-a6');
        expect(xml).toContain(`>${articleUrn}<`);
        expect(xml).toContain(`>${galleyUrn}<`);
        const pubMed = new ToolPage(page, tag, 'PubMedExportPlugin', 'PubMed XML Export Plugin');
        const pubMedList = new SubmissionExportList(page, 'Export Articles');
        await pubMed.goto();
        await pubMed.openTab('Export Articles');
        await pubMedList.box(title).check();
        const pubMedFile = await downloadFrom(page, () => pubMedList.exportButton().click());
        expect(pubMedFile.text).toContain('<ArticleSet>');
        expect(pubMedFile.text).toContain('pid-a6');

        // "Clear Issue Objects URNs": the question, "OK"; the article's box
        // empty with "Assign", the galley's preview back (Rule 15).
        await issues.open({back: true});
        tab = await issues.openIdentifiers(issueName(2));
        let question = await tab.pressClear(tab.clearIssueObjectsLink(), TEXT.clearIssueObjectsQuestion);
        await answerQuestion(page, question, 'OK', CLEAR_ISSUE_OBJECTS_REQUEST);
        await tab.close();
        await ids.open(submissionId);
        await expect(ids.box()).toHaveValue('');
        await expect(ids.assignButton()).toBeVisible();
        await galleys.open(submissionId);
        tab = await galleys.openIdentifiers('PDF');
        await expectPreview(tab);
        await tab.close();

        // The issue's own "Clear": "Cancel" keeps it; "OK" shows the preview
        // and the ticked box at once; the issue's page shows no "URN:"
        // (Rules 14, 21).
        await issues.open({back: true});
        tab = await issues.openIdentifiers(issueName(2));
        question = await tab.pressClear(tab.clearLink(), TEXT.clearQuestion);
        await expect(page.getByRole('dialog', {name: 'Delete', exact: true})).toBeVisible();
        await answerQuestion(page, question, 'Cancel');
        await expectAssigned(tab, issueUrn(2), 'issue');
        question = await tab.pressClear(tab.clearLink(), TEXT.clearQuestion);
        await answerQuestion(page, question, 'OK', CLEAR_REQUEST);
        await expectPreview(tab, 'issue');
        await tab.close();
        await expectIssuePage(reader, issuePage(2), null);

        // The box unticked: Vol. 1 No. 3 is published with no "URN:" on its
        // page (Rules 16, 21).
        await issues.open();
        publishIssue = await issues.openPublishIssue(issueName(3));
        await expect(publishIssue.urnArea()).toContainText(TEXT.assignIssueUrn(issueUrn(3)));
        await publishIssue.assignBox().uncheck();
        await publishIssue.mailBox().uncheck();
        await publishIssue.ok();
        await expectIssuePage(reader, issuePage(3), null);

        // No URN can be made: under individual suffixes Vol. 1 No. 5's window
        // says so and has no box; published, its page shows no "URN:" (Rules
        // 16, 21).
        await plugins.openPlugins();
        await plugins.openSettings();
        await plugins.suffixRadio('customId').check();
        await plugins.saveAccepted();
        await issues.open();
        publishIssue = await issues.openPublishIssue(issueName(5));
        await expect(publishIssue.urnArea()).toContainText(TEXT.suffixMissing);
        await expect(publishIssue.assignBox()).toHaveCount(0);
        await publishIssue.mailBox().uncheck();
        await publishIssue.ok();
        await expectIssuePage(reader, issuePage(5), null);

        // Control, then "Issues" unticked: Vol. 1 No. 4's page keeps its link
        // (Rule 21).
        await expectIssuePage(reader, issuePage(4), issueUrn(4));
        await plugins.openPlugins();
        await plugins.openSettings();
        await plugins.setKind('Issues', false);
        await plugins.saveAccepted();
        await expectIssuePage(reader, issuePage(4), issueUrn(4));
    });
});
