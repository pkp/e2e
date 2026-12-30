// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U44-identifiers.spec.js
 *
 * Identifiers (publisher IDs & URN) — OMP suite, one test per canonical
 * scenario the spec runs on a press (S1 common; S2 to S4 {OJS OMP}; S8 to
 * S10 {OMP}; S5 and S6 are the journal's, S7 the preprint server's), in the
 * press's own words: the Press Manager, a monograph, "Press Content", the
 * "Publish" button. A bullet badged {OJS}, or for a journal or preprint
 * server only, is not run here.
 * Spec: lines/stable-3_5_0/docs/specs/U44-identifiers.md
 *
 * Deliberately NOT covered, by register ID (a 🐞 is never asserted as the
 * contract, a ❓ is parked; the spec's Coverage section is the record of
 * everything else left out): A2 to A10, A13 to A19, OMP1 to OMP13. Where a
 * scenario passes one, the test reads what stands beside it: the assign box
 * as ticked, never its label (A7); the check number as one digit more, never
 * its value (A6); the Layout Editor's greyed "Save", never the "Assign"
 * beside it (A9); a refused prefix at the top of the window (A10); a file's
 * URN by its prefix alone (OMP6); the confirmation window of a press with
 * "Monographs" alone for holding no URN or this one, never for its table
 * (OMP4); the switched-off plugin as no box at the page's address, never
 * whether the page is listed (OMP7); a format's URN on the book page, never
 * its label (OMP2), nor whether the monograph's own is there (OMP3).
 *
 * Seeding: scenario endpoints only; publicknowledge is never touched. Every
 * scenario runs on its own scratch press with throwaway accounts (the
 * username twice as password), as footnote s says. S1, S2, S4, S8, S9 and S10
 * change settings on screen because those screens are what they test.
 *
 * Every absence is read settled and paired with a positive control taken the
 * same way (M4, M6); S1's mailbox silence is bounded by a "Notify" the Press
 * Manager sends a spare account of the same press (A8). Browser dialogs are
 * recorded on every page and accepted unless a step refuses one. Waits are
 * web-first or bounded by the screen's own answer (A5). Everything runs in
 * the parallel `omp` project: the plugin and the settings are per press.
 */
const {test, expect} = require('../support/fixtures.js');
const {ActivityLogWindow, linesGained} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {NativeXmlPage} = require('../../../../shared/playwright/pages/ImportExportPages.js');
const {OaiRepository} = require('../../../../shared/playwright/pages/OaiPages.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {
    IDENTIFIERS_TEXT: TEXT,
    PublisherIdSettings,
    UrnPluginSettings,
    IdentifiersPage,
    answerQuestion,
    publishUrnTable,
    REASSIGN_REQUEST,
} = require('../../../../shared/playwright/pages/IdentifiersPages.js');
const {PublishScreen, ReaderBook} = require('../pages/PublishSchedulePages.js');
const {TEXT: FORMATS_TEXT} = require('../pages/PublicationFormatPages.js');
const {ItemWindows, urnTable, sortedRows, bookFormatBlocks} = require('../pages/ItemIdentifiersPages.js');

const PREFIX = 'urn:nbn:de:0000-';
const RESOLVER = 'https://nbn-resolving.de/';
const METADATA_EVENT = 'Submission metadata updated';
const MANAGER_NAME = 'Mona Manager';
const FILE = 'article.pdf';
const PRESS_BOXES = ['Enable for Monographs', 'Enable for Chapters', 'Enable for Publication Formats', 'Enable for Files'];
const URN_WINDOW_INTRO = 'Please configure the URN plug-in to be able to manage and use URNs in OMP:';
const URN_KINDS = ['Monographs', 'Chapters', 'Publication Formats', 'Files'];
const DEFAULT_PATTERNS = [
    '%p.%m for monographs',
    '%p.%m.c%c for chapters',
    '%p.%m.%f for publication formats',
    '%p.%m.%f.%s for files',
];
const NAMESPACES = ['', 'urn:nbn:de', 'urn:nbn:at', 'urn:nbn:ch', 'urn:nbn', 'urn'];
const NO_ACCESS = "You don't currently have access to that stage of the workflow.";
/** What a tab calls each kind of item (Rule 12). */
const ITEM = {chapter: 'chapter', format: 'publication format', file: 'file'};
/** The refusal of a value shaped "12-34" on a file's tab (Rule 4). */
const NUMBER_NUMBER = "The pattern '/^(\\d+)-(\\d+)$/' i.e. 'number-number' is not allowed for the public identifier.";
/** A press's words on the Native XML tool. */
const NATIVE_XML = {exportTab: 'Export', exportButton: 'Export Submissions', importResults: 'Results'};
/** A book that skipped review and stands in Production. */
const IN_PRODUCTION = ['skipExternalReview', 'sendToProduction'];

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u44${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/**
 * The URN plugin's `plugins` entry with every key the press's settings
 * window writes; `kinds` are the boxes ticked under "Press Content".
 */
function urnPlugin(kinds, {suffix = 'default'} = {}) {
    return {
        urnpubidplugin: {
            enabled: true,
            settings: {
                enablePublicationURN: kinds.includes('Monographs'),
                enableChapterURN: kinds.includes('Chapters'),
                enableRepresentationURN: kinds.includes('Publication Formats'),
                enableSubmissionFileURN: kinds.includes('Files'),
                urnPrefix: PREFIX,
                urnSuffix: suffix,
                urnCheckNo: false,
                urnNamespace: 'urn:nbn:de',
                urnResolver: RESOLVER,
            },
        },
    };
}

/** A publication format neither approved nor available, with the file "article.pdf". */
const format = (name) => ({name, file: FILE, approved: false, available: false});
/** The same, remote. */
const REMOTE = {name: 'Remote', urlRemote: 'https://example.org/book', approved: false, available: false};

/**
 * Seed a scratch press (initials "PKP") with a throwaway Press Manager and
 * Author, and `extra` accounts; returns the usernames.
 */
async function seedPress(ompApi, tag, {extra = [], ...keys} = {}) {
    const users = [user(`${tag}mg`, 'Mona', 'Manager', ['manager']), user(`${tag}au`, 'Ada', 'Author', ['author']), ...extra];
    await ompApi.createContext({tag, context: {acronym: 'PKP'}, users, ...keys});
    return {manager: `${tag}mg`, author: `${tag}au`};
}

/** Seed a monograph on the press `context`; returns its number, title, chapters and formats. */
async function seedBook(ompApi, context, submitter, suffix, keys = {}) {
    const title = `Book ${context}${suffix}`;
    const made = await ompApi.createSubmission({tag: `${context}${suffix}`, context, submitter, title, ...keys});
    return {id: made.submissionId, title, chapters: made.chapters || [], formats: made.publicationFormats || []};
}

/**
 * A page as `username` with the workflow panel of `contextPath`, the item
 * windows and the "Identifiers" page on it, every browser dialog recorded.
 */
async function pageAs(asUser, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    const dialogs = recordBrowserDialogs(page);
    const frame = new PublishScreen(page, contextPath);
    return {page, dialogs, frame, ids: new IdentifiersPage(page, frame), items: new ItemWindows(page, frame)};
}

/** The Activity Log's lines, the window closed again. */
async function activityLines(page, frame) {
    const log = new ActivityLogWindow(page, frame);
    await log.open();
    const lines = await log.historyLines();
    await log.close();
    return lines;
}

/** `urn` as a whole: not the opening of a longer URN ("…pkp.7" in "…pkp.71" or "…pkp.7.c3"). */
function whole(urn) {
    return new RegExp(`${urn.replace(/[.]/g, '\\.')}(?!\\d|\\.[\\dc])`);
}

/** Press the header "Close" or another tab on a changed form and refuse the one question it asks. */
async function refuseQuestion(dialogs, press) {
    const before = dialogs.messages.length;
    dialogs.answerNext('dismiss');
    await press();
    await expect.poll(() => dialogs.messages.slice(before), {timeout: 30_000}).toEqual([TEXT.formChanged]);
}

/** Run `step`, which asks nothing in the browser. */
async function asksNothing(dialogs, step) {
    const before = dialogs.messages.length;
    await step();
    expect(dialogs.messages.slice(before)).toEqual([]);
}

/** The tab's URN area, not stored: the URN it would get, the preview sentence, the ticked box, no "Clear" (Rule 12). */
async function expectPreview(win, urn) {
    await expect(win.urnArea()).toContainText(TEXT.preview, {timeout: 30_000});
    await expect(win.urnArea()).toContainText(urn);
    await expect(win.assignBox()).toBeChecked();
    await expect(win.clearLink()).toHaveCount(0);
}

/** The tab's URN area, stored: the URN, its sentence and "Clear", no box to assign it (Rule 12). */
async function expectAssigned(win, kind, urn) {
    await expect(win.urnArea()).toContainText(TEXT.assigned(ITEM[kind]), {timeout: 30_000});
    await expect(win.urnArea()).toContainText(urn);
    await expect(win.clearLink()).toBeVisible();
    await expect(win.assignBox()).toHaveCount(0);
}

/** The tab's typed-suffix area with a saved suffix, its URN not assigned (Rule 12, third state). */
async function expectSuffixSaved(win, suffix) {
    await expect(win.urnSuffixBox()).toHaveValue(suffix, {timeout: 30_000});
    await expect(win.urnArea()).toContainText(TEXT.preview);
    await expect(win.assignBox()).toBeChecked();
    await expect(win.clearLink()).toHaveCount(0);
}

/** Open an item's "Identifiers" tab, read it and leave by its "Cancel". */
async function readTab(items, kind, name, read) {
    const win = await items.openIdentifiers(kind, name);
    await read(win);
    await win.cancel();
}

/** Open the "URN" row's "Settings", `change` them, "Save". */
async function changeUrnSettings(plugins, change) {
    await plugins.openPlugins();
    await plugins.openSettings();
    await change(plugins);
    await plugins.saveAccepted();
}

/** Open the "URN" row's "Settings", "Reassign URNs", "OK": the window stays, with no message. */
async function reassignUrns(page, plugins) {
    await plugins.openPlugins();
    await plugins.openSettings();
    const question = await plugins.pressReassign();
    await answerQuestion(page, question, 'OK', REASSIGN_REQUEST);
    await expect(plugins.form()).toBeVisible();
    await expect(plugins.formErrors()).toHaveCount(0);
}

test.describe('identifiers', () => {
    test('S1: switch publisher IDs on and type them', {tag: '@smoke'}, async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s1', testInfo);
        const spare = `${tag}x`;
        const {manager, author} = await seedPress(ompApi, tag, {
            extra: [user(spare, 'Xena', 'Spare', ['author'])],
        });
        const [book, control] = await Promise.all([
            seedBook(ompApi, tag, author, 'a'),
            seedBook(ompApi, tag, spare, 'b'),
        ]);
        const {page, frame, ids} = await pageAs(asUser, manager, tag);
        const settings = new PublisherIdSettings(page, tag);

        // Control: before the first "Save" on Settings the Metadata page
        // shows no "Publisher ID" (Rules 1, 2).
        await ids.openMetadata(book.id);
        await expect(ids.metadataPublisherIdBox()).toHaveCount(0);

        // The "Publisher ID" boxes: the help text and the press's four
        // boxes, all unticked; tick "Enable for Monographs", "Save"
        // (Fields; Settings bullet 1).
        await settings.open();
        await expect(settings.group()).toContainText(TEXT.publisherIdHelp);
        await expect
            .poll(() => settings.boxes(), {timeout: 30_000})
            .toEqual(PRESS_BOXES.map((label) => ({label, checked: false})));
        await settings.setBoxes({'Enable for Monographs': true});
        await settings.save();

        // The Metadata page: a "Publisher ID" box; "pid-a1" saved and back
        // after a reload (Rules 2, 3). The Activity Log's lines first, and
        // the page opened again before typing: the closed window has the
        // panel read the form anew.
        await ids.openMetadata(book.id);
        const before = await activityLines(page, frame);
        await ids.openMetadata(book.id);
        await expect(ids.metadataPublisherIdBox()).toBeVisible();
        await ids.metadataPublisherIdBox().fill('pid-a1');
        await ids.save();
        await ids.openMetadata(book.id);
        await expect(ids.metadataPublisherIdBox()).toHaveValue('pid-a1');

        // The Activity Log: one "Submission metadata updated" line more and
        // nothing else (Side effects).
        expect(linesGained(before, await activityLines(page, frame))).toEqual({
            gained: [{user: MANAGER_NAME, event: METADATA_EVENT}],
            lost: [],
        });

        // No email about the save: the Author's and the Press Manager's
        // addresses hold none about this book once the control, a "Notify"
        // to the spare account from its own book, has arrived (Side
        // effects; A8).
        const participants = new ParticipantsPanel(page, tag);
        await participants.goto(control.id);
        const notify = await participants.openNotify('Xena Spare');
        await notify.typeMessage(`Control message ${tag}.`);
        await notify.send();
        const afterControl = {to: mailOf(spare), contains: `Control message ${tag}.`};
        await pkpMail.expectNone({to: mailOf(author), afterControl});
        await pkpMail.expectNone({to: mailOf(manager), contains: book.title, afterControl});

        // The Native XML export holds "pid-a1" (Side effects).
        const xml = await new NativeXmlPage(page, tag, NATIVE_XML).exportXml(book.title);
        expect(xml).toContain('>pid-a1<');

        // Switched off: no "Publisher ID" on the Metadata page (its
        // "Keywords" the control) (Rule 2; Settings bullet 1).
        await settings.open();
        await settings.setBoxes({'Enable for Monographs': false});
        await settings.save();
        await ids.openMetadata(book.id);
        await expect(ids.metadataPublisherIdBox()).toHaveCount(0);

        // On again: the value is back (Rule 2).
        await settings.open();
        await settings.setBoxes({'Enable for Monographs': true});
        await settings.save();
        await ids.openMetadata(book.id);
        await expect(ids.metadataPublisherIdBox()).toHaveValue('pid-a1');
    });

    test('S2: configure the URN plugin', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s2', testInfo);
        const {manager, author} = await seedPress(ompApi, tag);
        const book = await seedBook(ompApi, tag, author, 'a');
        const {page, dialogs} = await pageAs(asUser, manager, tag);
        const plugins = new UrnPluginSettings(page, tag);

        // The plugin: under "Public Identifier Plugins", unticked; tick it
        // (Settings bullet 2).
        await plugins.openPlugins();
        await expect(plugins.rowCategory()).toContainText('Public Identifier Plugins');
        await expect(plugins.row()).toContainText('URN');
        await expect(plugins.enabledBox()).not.toBeChecked();
        await plugins.setEnabled(true);

        // Control: with the plugin enabled and nothing saved yet, the
        // Publication area lists no "Identifiers" ("Metadata" listed, read
        // the same way) (Rule 7).
        const {frame} = await pageAs(asUser, manager, tag);
        await frame.gotoEditorial(book.id);
        await frame.selectPage('Metadata');
        await expect(frame.pageLink('Identifiers')).toHaveCount(0);

        // The window as it opens: the press's intro, "Press Content" kinds,
        // default patterns, the Namespace list without "urn:nbn:fi" (Fields;
        // Settings bullets 3 to 5).
        await plugins.openSettings();
        await expect(page.getByRole('dialog', {name: 'URN', exact: true})).toBeVisible();
        await expect(plugins.window()).toContainText(URN_WINDOW_INTRO);
        await expect(plugins.form()).toContainText('Press Content');
        for (const kind of URN_KINDS) {
            await expect(plugins.kindBox(kind)).not.toBeChecked();
        }
        await expect(plugins.suffixRadio('default')).toBeChecked();
        for (const pattern of DEFAULT_PATTERNS) {
            await expect(plugins.form()).toContainText(pattern);
        }
        await expect(plugins.checkNumberBox()).not.toBeChecked();
        expect(await plugins.namespaceOptions()).toEqual(NAMESPACES);
        await expect(plugins.reassignButton()).toBeVisible();

        // Leaving with something changed: the header "Close" asks, and
        // refused the window stays; "Cancel" asks nothing and drops the
        // change (Fields, under the settings window's table).
        await plugins.prefixBox().fill('urn:x:');
        await plugins.prefixBox().blur();
        await refuseQuestion(dialogs, () => plugins.pressClose());
        await expect(plugins.prefixBox()).toHaveValue('urn:x:');
        await asksNothing(dialogs, () => plugins.cancel());
        await plugins.openPlugins();
        await plugins.openSettings();
        await expect(plugins.prefixBox()).toHaveValue('');
        await plugins.cancel();

        // Required boxes left empty: refused in the browser under "URN
        // Prefix", "Namespace" and "Resolver URL", nothing sent (Fields).
        await plugins.openPlugins();
        await plugins.openSettings();
        await plugins.setKind('Monographs', true);
        const sentEmpty = await plugins.saveRefusedInBrowser(plugins.fieldError('urnPrefix'));
        expect(sentEmpty).toBe(0);
        await expect(plugins.fieldError('urnPrefix')).toHaveText(TEXT.required);
        await expect(plugins.fieldError('urnNamespace')).toHaveText(TEXT.required);
        await expect(plugins.fieldError('urnResolver')).toHaveText(TEXT.required);

        // A resolver address that is not a full web address (Fields).
        await plugins.prefixBox().fill(PREFIX);
        await plugins.namespaceSelect().selectOption('urn:nbn:de');
        await plugins.resolverBox().fill('https://nbn-resolving');
        const sentUrl = await plugins.saveRefusedInBrowser(
            plugins.fieldError('urnResolver').filter({hasText: TEXT.invalidUrl})
        );
        expect(sentUrl).toBe(0);

        // A prefix not shaped "urn:…:": the server's refusal at the top of
        // the window, which stays open (Fields; the top line only, A10).
        await plugins.resolverBox().fill(RESOLVER);
        await plugins.prefixBox().fill('nbn:de:0000-');
        await plugins.saveRefusedByServer();
        await expect(plugins.formErrorItems()).toHaveText([TEXT.prefixPattern]);

        // No kind ticked (Fields).
        await plugins.prefixBox().fill(PREFIX);
        await plugins.setKind('Monographs', false);
        await plugins.saveRefusedByServer();
        await expect(plugins.formErrors()).toContainText('Errors occurred processing this form:');
        await expect(plugins.formErrorItems()).toHaveText([TEXT.noKind]);

        // Saved: the window closes with the notice (Fields).
        await plugins.setKind('Monographs', true);
        await plugins.saveAccepted();

        // The other side: the version now lists "Identifiers" (Rule 7).
        await frame.gotoEditorial(book.id);
        await frame.selectPage('Metadata');
        await expect(frame.pageLink('Identifiers')).toBeVisible();
    });

    test('S3: assign a monograph\'s URN and publish it', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const layoutEditor = `${tag}le`;
        const {manager, author} = await seedPress(ompApi, tag, {
            extra: [user(layoutEditor, 'Leo', 'Layout', ['layoutEditor'])],
            plugins: urnPlugin(['Monographs']),
        });
        const book = await seedBook(ompApi, tag, author, 'a', {
            files: [{file: FILE}],
            decisions: IN_PRODUCTION,
            participants: [{username: layoutEditor, role: 'layoutEditor'}],
        });
        const urn = `${PREFIX}pkp.${book.id}`;
        const {page, frame, ids, dialogs} = await pageAs(asUser, manager, tag);

        // A press needs no issue: a greyed box offering "Assign" from the
        // start, and no issue message (Rule 9).
        await ids.open(book.id);
        await expect(ids.box()).toBeDisabled();
        await expect(ids.box()).toHaveValue('');
        await expect(ids.assignButton()).toBeVisible();
        await expect(ids.field()).not.toContainText(TEXT.noIssue);

        // Assign, then leave: the box fills and "Clear" replaces "Assign";
        // away to "Metadata" and back, nothing asked, the box empty again
        // (Rules 8, 9).
        await ids.assignButton().click();
        await expect(ids.box()).toHaveValue(urn);
        await expect(ids.clearButton()).toBeVisible();
        await expect(ids.assignButton()).toHaveCount(0);
        await asksNothing(dialogs, async () => {
            await frame.selectPage('Metadata');
            await ids.select();
        });
        await expect(ids.box()).toHaveValue('');
        await expect(ids.assignButton()).toBeVisible();

        // Assign and save: stored across a reload, with "Clear"; one
        // "Submission metadata updated" line more (Rule 9; Side effects).
        const before = await activityLines(page, frame);
        await ids.open(book.id);
        await ids.assignButton().click();
        await ids.save();
        await ids.open(book.id);
        await expect(ids.box()).toHaveValue(urn);
        await expect(ids.clearButton()).toBeVisible();
        expect(linesGained(before, await activityLines(page, frame)).gained).toEqual([
            {user: MANAGER_NAME, event: METADATA_EVENT},
        ]);

        // "Clear" alone saves nothing: nothing asked, the URN back after a
        // reload (Rule 9).
        await asksNothing(dialogs, async () => {
            await ids.clearButton().click();
            await expect(ids.box()).toHaveValue('');
            await ids.open(book.id);
        });
        await expect(ids.box()).toHaveValue(urn);

        // "Clear" and "Save": empty, "Assign" back (Rules 9, 11).
        await ids.clearButton().click();
        await ids.save();
        await ids.open(book.id);
        await expect(ids.box()).toHaveValue('');
        await expect(ids.assignButton()).toBeVisible();

        // The Layout Editor: the page, with "Save" greyed (Actors row 4; A9
        // not asserted). The control: the manager's "Save" above.
        const assistant = await pageAs(asUser, layoutEditor, tag);
        await assistant.ids.open(book.id);
        await expect(assistant.ids.saveButton()).toBeDisabled();

        // No URN in the confirmation window: read for carrying none, its URN
        // part rendered ("URN" in it either way; OMP4 not asserted); closed
        // without confirming (Rule 17).
        await frame.pressPublish();
        await expect(frame.confirmationBody()).toContainText('URN');
        await expect(frame.confirmationBody()).not.toContainText(PREFIX);
        await frame.closePublishWindow();

        // The URN in the confirmation window, then published (Rule 17).
        await ids.open(book.id);
        await ids.assignButton().click();
        await ids.save();
        await frame.pressPublish();
        await expect(frame.confirmationBody()).toContainText(whole(urn));
        await frame.confirmPublishing();
        await frame.expectPublicationStatus('Published');

        // Control before the switch: the published version's "Identifiers"
        // page holds the URN (Rules 20, 21).
        await ids.open(book.id);
        await expect(ids.box()).toHaveValue(urn);

        // The plugin switched off: no "URN" box at the page's address,
        // whether or not the page is still listed (OMP7); read once the page
        // the address lands on has its form's answer (Rule 20; Settings
        // bullet 2).
        const plugins = new UrnPluginSettings(page, tag);
        await plugins.openPlugins();
        await plugins.setEnabled(false);
        const formAnswered = page.waitForResponse((r) => /\/publications\/\d+\/_components\//.test(r.url()), {timeout: 30_000});
        await frame.gotoEditorial(book.id, {menuKey: 'publication_identifiers'});
        await formAnswered;
        await expect(frame.heading()).toHaveText(/^Publication: /, {timeout: 30_000});
        await expect(ids.field()).toHaveCount(0);

        // On again: the "Identifiers" page holds the URN again (Rule 20),
        // which is also the control right before "Reassign URNs".
        await plugins.openPlugins();
        await plugins.setEnabled(true);
        await ids.open(book.id);
        await expect(ids.box()).toHaveValue(urn);

        // "Reassign URNs": the question, "OK", the window stays with no
        // message; the "Identifiers" page's box is empty (Rule 18).
        await reassignUrns(page, plugins);
        await ids.open(book.id);
        await expect(ids.box()).toHaveValue('');
        await expect(ids.assignButton()).toBeVisible();
    });

    test('S4: type URNs item by item', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s4', testInfo);
        const {manager, author} = await seedPress(ompApi, tag, {
            plugins: urnPlugin(['Monographs', 'Chapters'], {suffix: 'customId'}),
        });
        const [first, second] = await Promise.all([
            seedBook(ompApi, tag, author, 'a', {chapters: [{title: 'Chapter One'}, {title: 'Chapter Two'}]}),
            seedBook(ompApi, tag, author, 'b', {chapters: [{title: 'Chapter One'}]}),
        ]);
        const {page, ids, items} = await pageAs(asUser, manager, tag);
        const plugins = new UrnPluginSettings(page, tag);
        const urn = `${PREFIX}abc`;

        // The typed box: plain, with the help (Fields, the article's
        // "Identifiers" page).
        await ids.open(first.id);
        await expect(ids.box()).toBeEnabled();
        await expect(ids.box()).toHaveValue('');
        await expect(ids.field()).toContainText(TEXT.mustBegin(PREFIX));

        // Without the prefix: refused under the box; nothing kept (Rule 11).
        await ids.box().fill('e2e2');
        await ids.saveRefused();
        await expect(ids.fieldError(TEXT.mustBegin(PREFIX))).toBeVisible({timeout: 30_000});
        await ids.open(first.id);
        await expect(ids.box()).toHaveValue('');

        // A URN typed: saved, kept (Rule 10).
        await ids.box().fill(urn);
        await ids.save();
        await ids.open(first.id);
        await expect(ids.box()).toHaveValue(urn);

        // Another monograph's URN: refused (Rule 11). Control: one nobody has
        // is saved on the same page (Rules 10, 11).
        await ids.open(second.id);
        await ids.box().fill(urn);
        await ids.saveRefused();
        await expect(ids.fieldError(TEXT.suffixInUse)).toBeVisible({timeout: 30_000});
        await ids.open(second.id);
        await ids.box().fill(`${PREFIX}xyz`);
        await ids.save();
        await ids.open(second.id);
        await expect(ids.box()).toHaveValue(`${PREFIX}xyz`);

        // A chapter's suffix: the area with nothing saved; "g1" saved keeps
        // the suffix; the second "Save" assigns the URN (Rules 12, 13;
        // Fields, the "Identifiers" tab).
        await items.open(first.id, 'Chapters');
        let win = await items.openIdentifiers('chapter', 'Chapter One');
        await expect(win.urnArea()).toContainText(TEXT.suffixIntro);
        await expect(win.urnPrefixBox()).toHaveValue(PREFIX);
        await expect(win.urnPrefixBox()).toBeDisabled();
        await expect(win.urnSuffixBox()).toBeEditable();
        await expect(win.urnSuffixBox()).toHaveValue('');
        await expect(win.urnArea()).toContainText(TEXT.suffixMissing);
        await win.urnSuffixBox().fill('g1');
        await win.save();
        win = await items.openIdentifiers('chapter', 'Chapter One');
        await expectSuffixSaved(win, 'g1');
        await win.save();
        await readTab(items, 'chapter', 'Chapter One', (w) => expectAssigned(w, 'chapter', whole(`${PREFIX}g1`)));

        // A suffix another chapter uses: refused, "g1" kept, the window open
        // (Rule 12a).
        await items.open(second.id, 'Chapters');
        win = await items.openIdentifiers('chapter', 'Chapter One');
        await win.urnSuffixBox().fill('g1');
        await win.saveRefused();
        await expect(win.form()).toContainText(TEXT.suffixInUse);
        await expect(win.urnSuffixBox()).toHaveValue('g1');

        // A suffix saved on two chapters, neither assigned: both keep it,
        // with the preview sentence and the ticked box (Rules 12, 12a).
        await win.urnSuffixBox().fill('g2');
        await win.save();
        await items.open(first.id, 'Chapters');
        win = await items.openIdentifiers('chapter', 'Chapter Two');
        await win.urnSuffixBox().fill('g2');
        await win.save();
        await readTab(items, 'chapter', 'Chapter Two', (w) => expectSuffixSaved(w, 'g2'));
        await items.open(second.id, 'Chapters');
        await readTab(items, 'chapter', 'Chapter One', (w) => expectSuffixSaved(w, 'g2'));

        // The first of the two to be assigned gets the URN; the other's
        // "Save" is refused, its box ticked or not (Rules 12a, 13).
        await items.open(first.id, 'Chapters');
        win = await items.openIdentifiers('chapter', 'Chapter Two');
        await win.save();
        await readTab(items, 'chapter', 'Chapter Two', (w) => expectAssigned(w, 'chapter', whole(`${PREFIX}g2`)));
        await items.open(second.id, 'Chapters');
        win = await items.openIdentifiers('chapter', 'Chapter One');
        await expect(win.assignBox()).toBeChecked();
        await win.saveRefused();
        await expect(win.form()).toContainText(TEXT.suffixInUse);
        await win.assignBox().uncheck();
        await win.saveRefused();
        await expect(win.form()).toContainText(TEXT.suffixInUse);

        // A new suffix and its URN in one "Save" (Rule 13).
        await win.urnSuffixBox().fill('g3');
        await win.assignBox().check();
        await win.save();
        await readTab(items, 'chapter', 'Chapter One', (w) => expectAssigned(w, 'chapter', whole(`${PREFIX}g3`)));

        // The check number on a press: with "Check Number" ticked and a URN
        // stored, "Add Check Number" adds one digit (its value is A6's),
        // saved and kept; the box unticked again (Rule 10; Settings
        // bullet 5).
        await changeUrnSettings(plugins, (p) => p.checkNumberBox().check());
        await ids.open(first.id);
        await expect(ids.box()).toHaveValue(urn);
        await ids.addCheckNumberButton().click();
        await expect(ids.box()).toHaveValue(new RegExp(`^${urn}\\d$`));
        const numbered = await ids.box().inputValue();
        await ids.save();
        await ids.open(first.id);
        await expect(ids.box()).toHaveValue(numbered);
        await changeUrnSettings(plugins, (p) => p.checkNumberBox().uncheck());

        // "Reassign URNs": the monograph's typed URN is gone (right before,
        // the box held it); the chapter keeps its suffix and is assigned
        // again from its tab (Rule 18).
        await ids.open(first.id);
        await expect(ids.box()).toHaveValue(numbered);
        await reassignUrns(page, plugins);
        await ids.open(first.id);
        await expect(ids.box()).toHaveValue('');
        win = await items.openIdentifiers('chapter', 'Chapter One');
        await expectSuffixSaved(win, 'g1');
        await win.save();
        await readTab(items, 'chapter', 'Chapter One', (w) => expectAssigned(w, 'chapter', whole(`${PREFIX}g1`)));
    });

    test('S8: publisher IDs of a press\'s chapters, formats and files', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s8', testInfo);
        const layoutEditor = `${tag}le`;
        const copyeditor = `${tag}ce`;
        const {manager, author} = await seedPress(ompApi, tag, {
            extra: [user(layoutEditor, 'Leo', 'Layout', ['layoutEditor']), user(copyeditor, 'Cora', 'Copy', ['copyeditor'])],
        });
        const [book, copyediting] = await Promise.all([
            seedBook(ompApi, tag, author, 'a', {
                decisions: IN_PRODUCTION,
                chapters: [{title: 'Chapter One'}, {title: 'Chapter Two'}],
                publicationFormats: [format('PDF'), format('EPUB'), REMOTE],
                participants: [
                    {username: layoutEditor, role: 'layoutEditor'},
                    {username: author, role: 'author', canChangeMetadata: true},
                ],
            }),
            seedBook(ompApi, tag, author, 'b', {
                decisions: ['skipExternalReview'],
                publicationFormats: [format('PDF')],
                participants: [{username: copyeditor, role: 'copyeditor'}],
            }),
        ]);
        const {page, items, dialogs} = await pageAs(asUser, manager, tag);
        const settings = new PublisherIdSettings(page, tag);
        const inUse = (value) => TEXT.duplicate(value, 'press');

        // Control: before the "Save" on Settings, no window shows a
        // "Publisher ID", whatever tabs it has (Rules 1, 2).
        await items.open(book.id, 'Chapters');
        for (const [kind, name] of [['chapter', 'Chapter One'], ['format', 'PDF'], ['file', 'PDF']]) {
            const closed = await items.openWindow(kind, name);
            await expect(closed.tab('Identifiers')).toHaveCount(0);
            await expect(closed.dialog).not.toContainText('Publisher ID');
            await items.cancelWindow(closed);
        }

        // The three boxes (Rule 2; Settings bullet 1).
        await settings.open();
        await settings.setBoxes({
            'Enable for Chapters': true,
            'Enable for Publication Formats': true,
            'Enable for Files': true,
        });
        await settings.save();

        // A chapter's publisher ID: digits refused, "pid-c1" saved and kept
        // (Rule 4).
        await items.open(book.id, 'Chapters');
        let win = await items.openIdentifiers('chapter', 'Chapter One');
        await win.publisherIdBox().fill('12345');
        await win.saveRefused();
        await expect(win.form()).toContainText(TEXT.notANumber('12345'));
        await win.publisherIdBox().fill('pid-c1');
        await win.save();
        await readTab(items, 'chapter', 'Chapter One', (w) => expect(w.publisherIdBox()).toHaveValue('pid-c1'));

        // A publisher ID another chapter has (Rule 4).
        win = await items.openIdentifiers('chapter', 'Chapter Two');
        await win.publisherIdBox().fill('pid-c1');
        await win.saveRefused();
        await expect(win.form()).toContainText(inUse('pid-c1'));
        await win.cancel();

        // A publication format's, and the same one on another format
        // (Rule 4).
        win = await items.openIdentifiers('format', 'PDF');
        await win.publisherIdBox().fill('pid-f1');
        await win.save();
        await readTab(items, 'format', 'PDF', (w) => expect(w.publisherIdBox()).toHaveValue('pid-f1'));
        win = await items.openIdentifiers('format', 'EPUB');
        await win.publisherIdBox().fill('pid-f1');
        await win.saveRefused();
        await expect(win.form()).toContainText(inUse('pid-f1'));
        await win.cancel();

        // A file's: "12-34" refused (Rule 4); a value that passes is not
        // kept (OMP5), so none is saved.
        win = await items.openIdentifiers('file', 'PDF');
        await win.publisherIdBox().fill('12-34');
        await win.saveRefused();
        await expect(win.form()).toContainText(NUMBER_NUMBER);
        await win.cancel();

        // Leaving a tab with a typed value: another tab asks, and refused
        // the tab stays with the value; "Cancel" asks nothing and drops it
        // (Fields, the "Identifiers" tab).
        win = await items.openIdentifiers('format', 'PDF');
        await expect(win.publisherIdBox()).toHaveValue('pid-f1');
        await win.publisherIdBox().fill('pid-f9');
        await refuseQuestion(dialogs, () => win.tab('Edit').click());
        await win.expectOnTab('Identifiers');
        await expect(win.publisherIdBox()).toHaveValue('pid-f9');
        await asksNothing(dialogs, () => win.cancel());
        await readTab(items, 'format', 'PDF', (w) => expect(w.publisherIdBox()).toHaveValue('pid-f1'));
        win = await items.openIdentifiers('file', 'PDF');
        await win.publisherIdBox().fill('pid-x1');
        await refuseQuestion(dialogs, () => win.tab('Edit Metadata').click());
        await win.expectOnTab('Identifiers');
        await expect(win.publisherIdBox()).toHaveValue('pid-x1');
        await asksNothing(dialogs, () => win.cancel());

        // Windows without the tab: "Add Chapter", "Add publication format",
        // a remote format's "Edit"; the control is every window above
        // (Fields, the "Identifiers" tab; Rule 2).
        for (const open of [() => items.openAddChapter(), () => items.openAddFormat(), () => items.openWindow('format', 'Remote')]) {
            const without = await open();
            await expect(without.tab('Identifiers')).toHaveCount(0);
            await items.cancelWindow(without);
        }

        // The Layout Editor: the chapters are plain text (the manager's are
        // links); a format's tab saves (Actors row 9).
        await items.show('Chapters');
        await expect(items.chapters.titleLink('Chapter One')).toBeVisible();
        const layout = await pageAs(asUser, layoutEditor, tag);
        await layout.items.open(book.id, 'Chapters');
        for (const title of ['Chapter One', 'Chapter Two']) {
            await expect(layout.items.chapters.grid().getByText(title, {exact: true})).toBeVisible();
            await expect(layout.items.chapters.titleLink(title)).toHaveCount(0);
        }
        win = await layout.items.openIdentifiers('format', 'PDF');
        await win.publisherIdBox().fill('pid-f2');
        await win.save();
        await readTab(layout.items, 'format', 'PDF', (w) => expect(w.publisherIdBox()).toHaveValue('pid-f2'));

        // The Author, from My Submissions: a chapter's window has "Edit
        // Metadata" alone (Actors row 9).
        const own = await pageAs(asUser, author, tag);
        const mySubmissions = new MySubmissionsPage(own.page, tag);
        await mySubmissions.goto();
        await own.frame.openFromRow(mySubmissions.row(book.title), book.id);
        win = await own.items.openWindow('chapter', 'Chapter One');
        expect(await win.tabNames()).toEqual(['Edit Metadata']);
        await items.cancelWindow(win);

        // The Copyeditor, on the monograph at Copyediting: "Publication
        // Formats" holds the no-access sentence and no list; the manager's
        // same page is the control (Actors row 9).
        await items.open(copyediting.id, 'Publication Formats');
        await expect(items.formats.formatRow('PDF')).toBeVisible();
        const copy = await pageAs(asUser, copyeditor, tag);
        await copy.frame.gotoEditorial(copyediting.id);
        await copy.frame.selectPage('Publication Formats');
        await expect(copy.frame.primaryColumn()).toHaveText(NO_ACCESS, {timeout: 30_000});
        await expect(copy.items.formats.grid()).toHaveCount(0);
    });

    test('S9: URNs of a press\'s chapters, formats and files', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(420_000);
        const tag = makeTag('s9', testInfo);
        const {manager, author} = await seedPress(ompApi, tag, {plugins: urnPlugin(URN_KINDS)});
        const book = await seedBook(ompApi, tag, author, 'a', {
            decisions: IN_PRODUCTION,
            chapters: [{title: 'Chapter One'}],
            publicationFormats: [format('PDF'), format('EPUB'), format('MOBI'), format('HTML'), REMOTE],
        });
        const {page, frame, items} = await pageAs(asUser, manager, tag);
        const chapterUrn = `${PREFIX}pkp.${book.id}.c${book.chapters[0].id}`;
        const urnOf = (name) => {
            const made = book.formats.find((f) => f.name === name);
            return `${PREFIX}pkp.${book.id}.${made && made.id}`;
        };
        const assignTo = (urn, kind) => `Assign the URN ${urn} to this ${ITEM[kind]}`;

        await items.open(book.id, 'Chapters');
        const before = await activityLines(page, frame);

        // A chapter's URN from its tab: the preview and the ticked box;
        // "Save" assigns it (Rules 8, 12, 13; Settings bullet 3).
        let win = await items.openIdentifiers('chapter', 'Chapter One');
        await expectPreview(win, whole(chapterUrn));
        await win.save();
        await readTab(items, 'chapter', 'Chapter One', (w) => expectAssigned(w, 'chapter', whole(chapterUrn)));

        // A format's from its tab (Rules 8, 12, 13).
        win = await items.openIdentifiers('format', 'PDF');
        await expectPreview(win, whole(urnOf('PDF')));
        await win.save();
        await readTab(items, 'format', 'PDF', (w) => expectAssigned(w, 'format', whole(urnOf('PDF'))));

        // A file's from its tab: a URN by its prefix (OMP6) (Rules 12, 13).
        win = await items.openIdentifiers('file', 'MOBI');
        await expectPreview(win, PREFIX);
        await win.save();
        await readTab(items, 'file', 'MOBI', (w) => expectAssigned(w, 'file', PREFIX));

        // The Activity Log: one line from the file's "Save", none from the
        // chapter's and the format's (Side effects).
        expect(linesGained(before, await activityLines(page, frame))).toEqual({
            gained: [{user: MANAGER_NAME, event: `The metadata for file "${FILE}" was edited by ${manager}.`}],
            lost: [],
        });

        // Approving a format that has its URN: the window names it, with no
        // box (Rule 16a).
        let approval = await items.openApproval('format', 'PDF');
        await expect(approval.text(FORMATS_TEXT.formatApprove)).toBeVisible();
        await expect(approval.urnArea()).toContainText(`The URN ${urnOf('PDF')} has been assigned.`);
        await expect(approval.assignBox()).toHaveCount(0);
        await approval.ok();
        await items.expectStatus('format', 'PDF', 'Approved');

        // Approving assigns the URN (Rule 16a).
        approval = await items.openApproval('format', 'EPUB');
        await expect(approval.urnArea()).toContainText(assignTo(urnOf('EPUB'), 'format'));
        await expect(approval.assignBox()).toBeChecked();
        await approval.ok();
        await items.expectStatus('format', 'EPUB', 'Approved');
        await readTab(items, 'format', 'EPUB', (w) => expectAssigned(w, 'format', whole(urnOf('EPUB'))));

        // The box unticked: approved, no URN assigned (Rules 12, 16a).
        approval = await items.openApproval('format', 'MOBI');
        await expect(approval.assignBox()).toBeChecked();
        await approval.assignBox().uncheck();
        await approval.ok();
        await items.expectStatus('format', 'MOBI', 'Approved');
        await readTab(items, 'format', 'MOBI', (w) => expectPreview(w, whole(urnOf('MOBI'))));

        // The approval taken back: no URN area, and the URN is kept
        // (Rule 16a).
        approval = await items.openApproval('format', 'EPUB', 'Approved');
        await expect(approval.text(FORMATS_TEXT.formatUnapprove)).toBeVisible();
        await expect(approval.urnArea()).toHaveCount(0);
        await expect(approval.dialog()).not.toContainText('URN');
        await approval.ok();
        await items.expectStatus('format', 'EPUB', 'Awaiting Approval');
        await readTab(items, 'format', 'EPUB', (w) => expectAssigned(w, 'format', whole(urnOf('EPUB'))));

        // A remote format: no URN area (Rule 16a).
        approval = await items.openApproval('format', 'Remote');
        await expect(approval.text(FORMATS_TEXT.formatApprove)).toBeVisible();
        await expect(approval.urnArea()).toHaveCount(0);
        await expect(approval.dialog()).not.toContainText('URN');
        await approval.ok();
        await items.expectStatus('format', 'Remote', 'Approved');

        // Approving a file assigns its URN; with the box unticked it is
        // approved with none (Rules 12, 16b).
        const fileBox = /Assign the URN urn:nbn:de:0000-\S+ to this file/;
        approval = await items.openApproval('file', 'PDF');
        await expect(approval.text(FORMATS_TEXT.proofApprove)).toBeVisible();
        await expect(approval.urnArea()).toContainText(fileBox);
        await expect(approval.assignBox()).toBeChecked();
        await approval.ok();
        await items.expectStatus('file', 'PDF', 'Approved');
        await readTab(items, 'file', 'PDF', (w) => expectAssigned(w, 'file', PREFIX));
        approval = await items.openApproval('file', 'EPUB');
        await expect(approval.urnArea()).toContainText(fileBox);
        await approval.assignBox().uncheck();
        await approval.ok();
        await items.expectStatus('file', 'EPUB', 'Approved');
        await readTab(items, 'file', 'EPUB', (w) => expectPreview(w, PREFIX));

        // Control: right before the settings change, "HTML"'s window offered
        // the ticked box; "Cancel" (Rule 16a).
        approval = await items.openApproval('format', 'HTML');
        await expect(approval.urnArea()).toContainText(assignTo(urnOf('HTML'), 'format'));
        await expect(approval.assignBox()).toBeChecked();
        await approval.cancel();
        await items.expectStatus('format', 'HTML', 'Awaiting Approval');

        // No URN can be made: under individual suffixes both windows say so
        // and have no box; both are approved, and both tabs say the same
        // (Rules 12, 16a, 16b).
        await changeUrnSettings(new UrnPluginSettings(page, tag), (p) => p.suffixRadio('customId').check());
        await items.open(book.id, 'Publication Formats');
        for (const kind of /** @type {const} */ (['format', 'file'])) {
            approval = await items.openApproval(kind, 'HTML');
            await expect(approval.urnArea()).toContainText(TEXT.suffixMissing);
            await expect(approval.assignBox()).toHaveCount(0);
            await approval.ok();
            await items.expectStatus(kind, 'HTML', 'Approved');
        }
        for (const kind of ['format', 'file']) {
            await readTab(items, kind, 'HTML', async (w) => {
                await expect(w.urnArea()).toContainText(TEXT.suffixMissing);
                await expect(w.assignBox()).toHaveCount(0);
                await expect(w.clearLink()).toHaveCount(0);
            });
        }
    });

    test('S10: a book published with its URNs, and its next version', async ({asUser, ompApi, page: visitor, baseURL}, testInfo) => {
        test.setTimeout(420_000);
        const tag = makeTag('s10', testInfo);
        const {manager, author} = await seedPress(ompApi, tag, {
            enablePublisherId: ['chapter', 'representation'],
            plugins: urnPlugin(URN_KINDS),
        });
        const [book, bare] = await Promise.all([
            seedBook(ompApi, tag, author, 'a', {
                decisions: IN_PRODUCTION,
                chapters: [{title: 'Chapter One'}],
                publicationFormats: [format('PDF'), format('EPUB')],
            }),
            seedBook(ompApi, tag, author, 'b', {decisions: IN_PRODUCTION}),
        ]);
        const {page, frame, ids, items} = await pageAs(asUser, manager, tag);
        const plugins = new UrnPluginSettings(page, tag);
        const monographUrn = `${PREFIX}pkp.${book.id}`;
        const chapterUrn = `${monographUrn}.c${book.chapters[0].id}`;
        const [pdfUrn, epubUrn] = ['PDF', 'EPUB'].map((name) => {
            const made = book.formats.find((f) => f.name === name);
            return `${monographUrn}.${made && made.id}`;
        });
        const unassigned = (item) => ({item, urn: TEXT.unassigned, warned: true});
        const assigned = (item, urn) => ({item, urn, warned: false});

        // Nothing assigned yet: a table with a row for each item, every one
        // "Unassigned" beside a warning sign (Rule 17; Settings bullet 3).
        await ids.open(book.id);
        await frame.pressPublish();
        await expect(publishUrnTable(frame.publishWindow()).getByRole('columnheader')).toHaveText(['URN', 'Item']);
        await expect.poll(() => urnTable(frame.publishWindow()), {timeout: 30_000}).toEqual(
            sortedRows([
                unassigned('Publication'),
                unassigned('Chapter: Chapter One'),
                unassigned('Publication Format: PDF'),
                unassigned('Publication Format: EPUB'),
                unassigned(`Files: ${FILE}`),
                unassigned(`Files: ${FILE}`),
            ])
        );
        await frame.closePublishWindow();

        // The identifiers given: the monograph's on its page, the chapter's
        // and "PDF"'s with a publisher ID, "EPUB"'s alone (Rules 9, 13).
        await ids.open(book.id);
        await ids.assignButton().click();
        await expect(ids.box()).toHaveValue(monographUrn);
        await ids.save();
        for (const [kind, name, pid, urn] of [
            ['chapter', 'Chapter One', 'pid-c1', chapterUrn],
            ['format', 'PDF', 'pid-f1', pdfUrn],
            ['format', 'EPUB', '', epubUrn],
        ]) {
            const win = await items.openIdentifiers(kind, name);
            await expectPreview(win, whole(urn));
            if (pid) {
                await win.publisherIdBox().fill(pid);
            }
            await win.save();
            await readTab(items, kind, name, async (w) => {
                await expectAssigned(w, kind, whole(urn));
                await expect(w.publisherIdBox()).toHaveValue(pid);
            });
        }

        // "PDF" approved and made available, and its file approved
        // (Rules 16a, 16b).
        await (await items.openApproval('format', 'PDF')).ok();
        await items.expectStatus('format', 'PDF', 'Approved');
        await (await items.openApproval('format', 'PDF', 'Not Available')).ok();
        await items.expectStatus('format', 'PDF', 'Available');
        await items.expectStatus('format', 'PDF', 'Approved');
        await (await items.openApproval('file', 'PDF')).ok();
        await items.expectStatus('file', 'PDF', 'Approved');
        let fileUrn = '';
        await readTab(items, 'file', 'PDF', async (w) => {
            await expectAssigned(w, 'file', PREFIX);
            fileUrn = ((await w.urnArea().innerText()).match(/urn:nbn:de:0000-\S+/) || [''])[0];
        });

        // The URNs in the confirmation window, then published (Rule 17).
        await ids.open(book.id);
        await frame.pressPublish();
        await expect.poll(() => urnTable(frame.publishWindow()), {timeout: 30_000}).toEqual(
            sortedRows([
                assigned('Publication', monographUrn),
                assigned('Chapter: Chapter One', chapterUrn),
                assigned('Publication Format: PDF', pdfUrn),
                assigned('Publication Format: EPUB', epubUrn),
                assigned(`Files: ${FILE}`, fileUrn),
                unassigned(`Files: ${FILE}`),
            ])
        );
        await frame.confirmPublishing();
        await frame.expectPublicationStatus('Published');

        // The book page, signed out: "PDF"'s URN under that format, the one
        // format shown; no publisher ID. Control of the availability: never
        // "EPUB"'s URN (Rule 21).
        const reader = new ReaderBook(visitor, tag);
        const readBookPage = async () => {
            await reader.expectLive(reader.url(book.id), book.title);
            await expect(bookFormatBlocks(visitor)).toHaveCount(1);
            await expect(bookFormatBlocks(visitor)).toContainText(whole(pdfUrn));
            await expect(visitor.locator('body')).not.toContainText(epubUrn);
        };
        await readBookPage();
        await expect(visitor.locator('body')).not.toContainText('pid-c1');
        await expect(visitor.locator('body')).not.toContainText('pid-f1');

        // What goes out: the OAI record holds "PDF"'s URN as an identifier and
        // the monograph's as what it belongs to ("relation"); the Native XML
        // file holds both publisher IDs and the three URNs (Side effects).
        const {records} = await new OaiRepository(String(baseURL), tag).listRecords();
        const record = records.find((r) => r.dc && r.dc.title.includes(book.title));
        expect(record && record.dc && record.dc.identifier).toContain(pdfUrn);
        expect(record && record.dc && record.dc.relation).toContain(monographUrn);
        const xml = await new NativeXmlPage(page, tag, NATIVE_XML).exportXml(book.title);
        for (const value of ['pid-c1', 'pid-f1', monographUrn, chapterUrn, pdfUrn]) {
            expect(xml).toContain(`>${value}<`);
        }

        // Only "Publication Formats" ticked, and a book with none: no table
        // and no URN text (Rule 17).
        await changeUrnSettings(plugins, async (p) => {
            for (const kind of ['Monographs', 'Chapters', 'Files']) {
                await p.setKind(kind, false);
            }
        });
        await frame.gotoEditorial(bare.id, {menuKey: 'publication_metadata'});
        await frame.pressPublish();
        await frame.expectConfirmation();
        await expect(frame.publishWindow().getByRole('table')).toHaveCount(0);
        await expect(frame.confirmationBody()).not.toContainText('URN');
        await frame.closePublishWindow();

        // "Publication Formats" unticked: the book page still shows the
        // format's URN; ticked again (Rule 21).
        await changeUrnSettings(plugins, async (p) => {
            for (const kind of ['Monographs', 'Chapters', 'Files']) {
                await p.setKind(kind, true);
            }
            await p.setKind('Publication Formats', false);
        });
        await readBookPage();
        await changeUrnSettings(plugins, (p) => p.setKind('Publication Formats', true));

        // A new version: its chapter, format and file carry the publisher
        // IDs and the URNs; each window left by "Cancel" (A5) (Rule 19).
        await frame.gotoEditorial(book.id, {menuKey: 'publication_metadata'});
        await frame.createNewVersion();
        await frame.expectVersion(2);
        await frame.expectVersionLoaded();
        await frame.selectPage('Title & Abstract');
        await frame.chooseVersion(2);
        for (const [kind, name, urn, pid] of [
            ['chapter', 'Chapter One', chapterUrn, 'pid-c1'],
            ['format', 'PDF', pdfUrn, 'pid-f1'],
            ['file', 'PDF', fileUrn, null],
        ]) {
            await readTab(items, String(kind), String(name), async (w) => {
                await expectAssigned(w, String(kind), whole(String(urn)));
                if (pid) {
                    await expect(w.publisherIdBox()).toHaveValue(pid);
                }
            });
        }
        await frame.expectVersion(2);
        await readBookPage();
    });
});
