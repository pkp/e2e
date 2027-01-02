// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U63-import-export.spec.js
 *
 * Import & export — OMP suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on a press: S1–S4 (common), S5, S6, S11 and S12
 * {OJS OMP}, in the press's own words: the Press Manager, a monograph, the
 * Native XML tabs "Import" and "Export", the list "Monographs" with "Export
 * Submissions", the results tab "Results", the "Press Registration" email,
 * the "Series editor" and "External Reviewer" roles. S7–S10 and S13 are the
 * journal's (PubMed, DOAJ), S14 the journal's and the preprint server's.
 * The press's own legs ride in the common ones: S3's ONIX reminder (OMP2)
 * and internal review round, S4's unknown series (OMP3).
 * Spec: lines/stable-3_5_0/docs/specs/U63-import-export.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - OMP1: S1 never presses "Tab Delimited Content Import Plugin".
 * - A8: S4's further "Errors occured:" lines are left unread.
 * - A15, A16: S6 and S12 accept either form of a users import's results
 *   (the success sentence, or the new-password line for each account).
 * - A22: S12 reads the list as Rule 26 states it, without judging it.
 * - A27: S6 and S12 press Escape after "OK" while the "Confirm" window is
 *   open; that it stays open is not asserted.
 * - A28: S12 opens the tool again before it reads "Export Users".
 * - A35: no test presses Enter in the export list's search box.
 * - A36: S3 answers the question on leaving after a search, unasserted.
 * - A1, A4, A6, A7, A11–A14, A19–A21, A23–A25, A29–A34, A37–A43, OMP5, OMP6,
 *   OMP8–OMP11: not on these scenarios' paths. OJS1, OJS5, OJS6, OJS8,
 *   OJS10, OJS12–OJS21, OPS1: the journal's and the preprint server's.
 *
 * Seeding (footnote sc): S2 reads `publicknowledge` with the roster; every
 * other scenario seeds its own scratch presses with `POST
 * scenarios/context` (a principal contact, a throwaway Press Manager named
 * in both presses of S4 and S6) and `POST scenarios/submission`.
 * "Published" is `published` with `files[]` and the decisions that bring a
 * monograph to Production. A new press has its ONIX details blank (S3).
 * What no key makes is done on screen as the footnote says: S3's revision,
 * S4's data availability statement and second contributor. S6's moss is made
 * by a users import into A. The files a test imports are written by the test
 * into its own output folder, from an export it made on screen or by the
 * builders of `shared/playwright/pages/ImportExportPages.js`. Scratch names
 * ("kiwi", "moss", "ash", "quill") carry the test's tag.
 *
 * Every absence is read settled (the list's own fetch, the landing after
 * an action) and paired with a positive control taken the same way (M4,
 * M6); the mail catcher's silence is bounded by a message the test sends
 * or expects (A8). No results tab is ever pressed again (spec Rule 9: it
 * would import the file once more). Waits are web-first or bounded by the
 * screen's own answer (A5). Everything runs in the parallel `omp` project.
 */
const fs = require('fs');
const {test, expect} = require('../support/fixtures.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {UsersListPage} = require('../../../../shared/playwright/pages/UsersManagementPages.js');
const {SectionsTab} = require('../../../../shared/playwright/pages/SectionsPages.js');
const {PagePrompts} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {RolesTab} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {
    ToolsPage,
    NativeXmlPage,
    UsersXmlPage,
    recordToolNotices,
    downloadFrom,
    sideMenuEntry,
    expectSideMenu,
    deniedSentence,
    resultLines,
    usersXmlFile,
    usersInFile,
    expectEveryUserImported,
    md5,
    nativeWithUnknownElement,
    nativeWithSeries,
    UserRolesPage,
    nativeWithContributor,
    whole,
    loose,
} = require('../../../../shared/playwright/pages/ImportExportPages.js');
const {AboutPages} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {ContributorsScreen} = require('../pages/ContributorPages.js');
const {PublicationScreen, BookPage} = require('../pages/PublicationPages.js');
const {DecisionWorkflow} = require('../pages/ReviewStagePages.js');

const T = 30_000;
const PRESS = 'publicknowledge';

// ---- the OMP words ------------------------------------------------------------------
/** Native XML Plugin's labels on a press (Fields). */
const NATIVE = {exportTab: 'Export', exportButton: 'Export Submissions', importResults: 'Results'};
/** The Tools list's lines, in no fixed order (Rule 2; Fields; T-ojs-2). */
const TOOL_LINES = [
    "Native XML Plugin: Import and export books in OMP's native XML format.",
    'Tab Delimited Content Import Plugin: Import submissions into presses from tab delimited data.',
    'Users XML Plugin: Import and export users',
    'ONIX 3.0 Monograph Export Plugin: Export monograph metadata in the ONIX 3.0 format',
];
const TOOL_NAMES = TOOL_LINES.map((l) => l.slice(0, l.indexOf(':')));
const STAGES = ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'];
const EXPORTED = 'The export completed successfully. Download the exported file from the button below.';
const IMPORTED = 'The import completed successfully. The following items were imported:';
const FAILED = 'The process failed. Check below for errors/warnings.';
const USERS_IMPORTED =
    'The import completed successfully. Users with usernames and email addresses that are not already in use have been imported, along with accompanying user groups.';
/** The success sentence as the whole panel (the press's panel spaces its two sentences apart). */
const USERS_IMPORTED_WHOLE = new RegExp(`^\\s*${USERS_IMPORTED.replace(/[.]/g, '\\.').replace(/ /g, '\\s+')}\\s*$`);
const USERS_INTRO =
    'Select an XML data file containing user information to import into this press. See the press help for details on the format of this file.';
const USERS_NOTE =
    'Note that if the imported file contains any usernames or email addresses that already exist in the system, the user data for those users will not be imported and any new roles to be created will be assigned to the existing users.';
const NEW_PASSWORD_SENT = (u) =>
    `The imported user "${u}" password could not be imported as is. A new password is been send to the user email. The user has been imported.`;
const ROLE_HELD = (u, g) =>
    `The role "${g}" of the user "${u}" has not been imported because the user already holds this role in an overlapping period.`;
const INVALID_DATE = (u, g, d) => `The role "${g}" of the user "${u}" has not been imported because "${d}" is not a valid date.`;
const BAD_PERIOD = (u, g) => `The role "${g}" of the user "${u}" has not been imported because its start date is not before its end date.`;
const SKIPPED_FILE = (n) =>
    `The submission file ${n} was skipped because it is attached to a record that will not be imported, such as a review assignment or discussion.`;
const NO_MATCH = (u, e) => `The username "${u}" and the e-mail "${e}" do not match to the one and the same existing user.`;
const ONIX_REMINDER =
    'This press is missing some required information for ONIX metadata used in this export. Please go to Press Settings and fill in the missing details.';

const OKAPI = 'Okapi field notes';
const QUOKKA = 'Quokka survey';
const AXOLOTL = 'Axolotl limb memory';
const WOMBAT = 'Wombat notes';
const PUFFIN = 'Puffin colony notes';
const BISON = 'Bison herd ledger';
const EGRET = 'Egret count';
const KEA = 'Kea notes';
const LEMUR = 'Lemur notes';
const EMPTY_FILE = 'File size error.';
/** Ada Lovelace's ORCID iD on "Egret count" (S4, footnote sc). */
const ORCID = 'https://orcid.org/0000-0002-1825-0097';
const ZED = {path: 'zzz', title: 'Zed Series'};
/** The press's role names (Fields; users.md): "Section editor" and the reviewer role on a press. */
const SERIES_EDITOR = 'Series editor';
const REVIEWER = 'External Reviewer';
/** A monograph published from Production (footnote sc). */
const PUBLISHED = {files: [{file: 'article.pdf'}], decisions: ['skipExternalReview', 'sendToProduction'], published: true};
/** The password of every user of the S11 and S12 files. */
const ROLE_PASS = 'rolepass1';

/** Today on the server, in UTC (`YYYY-MM-DD`): the day of an import (footnote sc). */
const today = () => new Date().toISOString().slice(0, 10);

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u63${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/** A scratch press's principal contact (footnote sc). */
const contact = (tag) => ({contactName: 'Pat Contact', contactEmail: mailOf(`${tag}pc`), country: 'CA'});

/** A page as `username`, recording the notices at the top right. */
async function pageAs(asUser, username) {
    const page = await (await asUser(username)).newPage();
    await recordToolNotices(page);
    return page;
}

/** A browser with nobody signed in (an explicit empty state, patterns.md lesson 8). */
async function freshPage(browser, baseURL) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    const page = await context.newPage();
    await recordToolNotices(page);
    return page;
}

/**
 * Sign in through a press's login form in a fresh browser (the form
 * replaces a seeded account's stored password, footnote sc); returns the
 * signed-in page.
 */
async function signInByForm(browser, baseURL, contextPath, username, password = `${username}${username}`) {
    const page = await freshPage(browser, baseURL);
    const login = new LoginPage(page);
    await login.gotoContext(contextPath);
    await login.signIn(username, password);
    return page;
}

/**
 * The mail catcher's silence for `others`, bounded by a positive control:
 * a password reset for the press's own manager, asked on the press's
 * "Forgot your password?" page after the actions (A8). The manager's inbox
 * then holds that one message and nothing else.
 */
async function expectNoMailBesidesControl(browser, baseURL, pkpMail, tag, manager, others) {
    const visitor = await freshPage(browser, baseURL);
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

/**
 * On the export tab of a Native page (opened anew), tick `title` alone,
 * export it and download the file; returns the results panel and the
 * file's text.
 */
async function exportAlone(native, title) {
    await native.goto();
    await native.openExportTab();
    await native.list.box(title).check();
    const panel = await native.list.pressExport(native);
    await expect(panel).toContainText(EXPORTED);
    const file = await native.download(panel);
    expect(file.name).toMatch(/\.xml$/);
    return {panel, text: file.text};
}

/** Import `file` on a Native page opened anew; returns its one results tab's panel. */
async function importFile(native, file) {
    await native.goto();
    await native.expectSelected('Import');
    await expect(native.uploadButton()).toBeVisible();
    await native.upload(file);
    const panel = await native.pressImport();
    await expect(native.tabsNamed(NATIVE.importResults)).toHaveCount(1);
    return panel;
}

/** The results panel lists `title` once as imported; returns its new number. */
async function importedNumber(panel, title) {
    await expect(panel).toContainText(IMPORTED);
    const line = resultLines(panel).filter({hasText: new RegExp(`^\\s*"\\d+" - "${title}"\\s*$`)});
    await expect(line).toHaveCount(1);
    return Number(((await line.innerText()).match(/"(\d+)"/) || [])[1]);
}

/** Open the workflow of `id`, its publication page `label`. */
async function openPublication(screen, id, label) {
    await screen.gotoEditorial(id);
    await screen.selectPage(label);
}

/** Import `file` on a Users XML page opened anew; returns its one "Results" tab's panel. */
async function importUsers(users, file) {
    await users.goto();
    await users.expectSelected('Import Users');
    await expect(users.uploadButton()).toBeVisible();
    await users.upload(file);
    const panel = await users.pressImport();
    await expect(users.tabsNamed('Results')).toHaveCount(1);
    return panel;
}

/**
 * A user of the S11 and S12 files: a new account with the plain password
 * "rolepass1" (or the one given), its roles as `usersXmlFile` takes them
 * (a name, or `{name, start, end, masthead}`).
 */
function fileUser(username, givenName, roles, password = ROLE_PASS) {
    return {givenName, familyName: 'Rolefile', email: mailOf(username), username, password: {plain: password}, roles};
}

/** The display name the press's lists print for a `fileUser`. */
const fileName = (givenName) => `${givenName} Rolefile`;

/**
 * Open a user's roles page from Settings › Users & Roles › "Users" ("Edit"
 * on the row of `email`), the list opened first.
 */
async function openRolesPage(list, email) {
    await list.goto();
    await expect(list.row(email)).toHaveCount(1, {timeout: T});
    const roles = new UserRolesPage(list.page);
    await roles.openFrom(list, email);
    return roles;
}

test.describe('Import & export', () => {
    test("S1: the Tools page, its list and a tool's page", async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(180_000);
        const tag = makeTag('s1', testInfo);
        const manager = `${tag}mg`;
        const editor = `${tag}ed`;
        await ompApi.createContext({
            tag,
            context: contact(tag),
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(editor, 'Edda', 'Editor', ['editor'])],
            roles: {editor: {permitSettings: false}},
        });
        const page = await pageAs(asUser, manager);
        const tools = new ToolsPage(page, tag);

        // The Tools page from the side menu: "Import/Export" (open) and
        // "Permissions" (Rule 1).
        await page.goto(`/index.php/${tag}/dashboard/editorial`);
        await expectSideMenu(page);
        await sideMenuEntry(page, 'Tools').click();
        await expect(page).toHaveURL(new RegExp(`/index\\.php/${tag}/management/tools`));
        await tools.expectLoaded();
        await expect(tools.tabs()).toHaveText(['Import/Export', 'Permissions']);
        await expect(tools.tab('Import/Export')).toHaveAttribute('aria-selected', 'true');

        // The list: one line per tool, its name a link, then a colon and its
        // description (Rule 2; Fields). Control: "Users XML Plugin" is there
        // (Purpose). "Tab Delimited Content Import Plugin" is not pressed (OMP1).
        await tools.expectLineSet(TOOL_LINES);
        for (const name of TOOL_NAMES) {
            await expect(tools.toolLink(name), name).toBeVisible();
        }

        // A tool's page: heading, trail, tabs, the "Import" box; the trail's
        // "Tools" returns (Rules 4, 7; Fields).
        await tools.openTool('Native XML Plugin');
        const native = new NativeXmlPage(page, tag, NATIVE);
        await expect(native.trail()).toHaveText(/^\s*Tools\s*\/\s*Native XML Plugin\s*$/);
        await expect(native.trailToolsLink()).toBeVisible();
        await native.expectTabs(['Import', 'Export']);
        await native.expectSelected('Import');
        await expect(native.uploadHeading()).toBeVisible();
        await expect(native.uploadButton()).toBeVisible();
        await expect(native.dropHint()).toBeVisible();
        await expect(native.importButton()).toBeVisible();
        await native.trailToolsLink().click();
        await tools.expectLoaded();
        await tools.expectLineSet(TOOL_LINES);

        // The Editor without "Permit changes to Settings": "Tools" in the
        // side menu, the same list, the Native XML page (Actors rows 1–2;
        // Settings bullet 1).
        const edPage = await pageAs(asUser, editor);
        await edPage.goto(`/index.php/${tag}/dashboard/editorial`);
        await expectSideMenu(edPage);
        await sideMenuEntry(edPage, 'Tools').click();
        const edTools = new ToolsPage(edPage, tag);
        await edTools.expectLoaded();
        await edTools.expectLineSet(TOOL_LINES);
        await edTools.openTool('Native XML Plugin');
        await new NativeXmlPage(edPage, tag, NATIVE).expectTabs(['Import', 'Export']);
    });

    test('S2: roles kept off the Tools page', async ({browser, baseURL, asUser}) => {
        test.setTimeout(180_000);
        const toolsUrl = `/index.php/${PRESS}/management/tools`;
        const nativeUrl = `/index.php/${PRESS}/management/importexport/plugin/NativeImportExportPlugin`;

        // The Series Editor: no "Tools" in the side menu (its other entries
        // on screen); both addresses answer the access-denied page (Actors
        // rows 1–2).
        const ana = await pageAs(asUser, 'sectioneditor.ana');
        await ana.goto(`/index.php/${PRESS}/user/profile`);
        await expectSideMenu(ana);
        await expect(sideMenuEntry(ana, 'Editor Dashboard')).toHaveCount(1);
        await expect(sideMenuEntry(ana, 'Tools')).toHaveCount(0);
        for (const url of [toolsUrl, nativeUrl]) {
            await ana.goto(url);
            await expect(deniedSentence(ana), url).toBeVisible();
        }

        // Copyeditor, Reviewer, Author, Reader: the same page at both
        // addresses (Actors rows 1–2).
        for (const username of ['copyeditor.carla', 'reviewer.julia', 'author.alex', 'reader.rosa']) {
            const page = await pageAs(asUser, username);
            for (const url of [toolsUrl, nativeUrl]) {
                await page.goto(url);
                await expect(deniedSentence(page), `${username} at ${url}`).toBeVisible();
                await expect(page.locator('.pkp_page_importexport_plugins'), `${username} at ${url}`).toHaveCount(0);
            }
        }

        // Signed out: the Login page (Actors row 1).
        const visitor = await freshPage(browser, baseURL);
        await visitor.goto(toolsUrl);
        await expect(visitor).toHaveURL(/\/login/);
        await new LoginPage(visitor).expectForm();
        await visitor.context().close();

        // Control: the Press Manager opens both (Actors rows 1–2).
        const maya = await pageAs(asUser, 'manager.maya');
        const tools = new ToolsPage(maya, PRESS);
        await tools.goto();
        await expect(tools.tab('Import/Export')).toHaveAttribute('aria-selected', 'true');
        await expect(tools.line('Native XML Plugin')).toBeVisible();
        const native = new NativeXmlPage(maya, PRESS, NATIVE);
        await native.goto();
        await native.expectSelected('Import');
    });

    test('S3: exporting submissions', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        await ompApi.createContext({
            tag,
            context: contact(tag),
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
        });
        const okapi = await ompApi.createSubmission({tag: `${tag}ok`, context: tag, submitter: ada, title: OKAPI});
        const quokka = await ompApi.createSubmission({
            tag: `${tag}qu`,
            context: tag,
            submitter: ada,
            title: QUOKKA,
            decisions: ['sendExternalReview'],
            reviewRounds: [{files: [{file: 'article.pdf'}]}],
        });
        const reviewFile = (quokka.files || []).find((f) => f.reviewRoundId);
        expect(reviewFile, 'the seeded file under "Files for Review"').toBeTruthy();
        await ompApi.createSubmission({tag: `${tag}ax`, context: tag, submitter: ada, title: AXOLOTL, ...PUBLISHED});
        const bison = await ompApi.createSubmission({
            tag: `${tag}bi`,
            context: tag,
            submitter: ada,
            title: BISON,
            decisions: ['sendInternalReview'],
            reviewRounds: [{stage: 'internal', files: [{file: 'article.pdf'}]}],
        });
        const internalFile = (bison.files || []).find((f) => f.reviewRoundId);
        expect(internalFile, 'the seeded file of the internal round').toBeTruthy();
        const ALL = [OKAPI, QUOKKA, AXOLOTL, BISON];
        const page = await pageAs(asUser, manager);
        const prompts = new PagePrompts(page);
        // The revision, uploaded under the round's "Revisions Uploaded" (no
        // scenario key makes one, footnote sc); the row names its number.
        const round = new DecisionWorkflow(page, tag);
        await round.gotoEditorial(quokka.submissionId);
        await round.expectPageTitle('External Review (Round 1)');
        await round.uploadRevision('revised.txt');
        const revisionRow = round.panelRow('Revisions Uploaded', 'revised.txt');
        const revisionNumber = Number(((await revisionRow.innerText()).match(/\d+/) || [])[0]);
        expect(revisionNumber, 'the number of the revision').toBeGreaterThan(reviewFile.submissionFileId);
        const native = new NativeXmlPage(page, tag, NATIVE);
        const list = native.list;

        // The export tab: the list titled "Monographs" with its search box
        // and "Filters"; four lines, each a box, the title and "View";
        // "Select All" and "Export Submissions" under it (Rule 14; Fields).
        await native.goto();
        await native.openExportTab();
        await expect(list.title()).toHaveText('Monographs');
        await expect(list.searchBox()).toBeVisible();
        await expect(list.filtersButton()).toBeVisible();
        await list.expectTitles(ALL);
        for (const title of ALL) {
            await expect(list.box(title), title).not.toBeChecked();
            await expect(list.viewLink(title), title).toBeVisible();
        }
        await expect(list.selectButton()).toHaveText('Select All');
        await expect(list.exportButton()).toBeVisible();

        // The ONIX reminder: the sentence, "Press Settings" a link to
        // Settings › Press (Rule 19; Settings bullet 7; OMP2).
        await expect(list.panel).toContainText(ONIX_REMINDER);
        await expect(list.panel.getByRole('link', {name: 'Press Settings', exact: true})).toHaveAttribute(
            'href',
            new RegExp(`/index\\.php/${tag}/(en/)?management/settings/context$`)
        );

        // "Select All": every line ticked, "Select None"; pressed, every line
        // unticked (Rule 15).
        const selectAllThenNone = async () => {
            await list.selectButton().click();
            for (const title of ALL) await expect(list.box(title), title).toBeChecked();
            await expect(list.selectButton()).toHaveText('Select None');
            await list.selectButton().click();
            for (const title of ALL) await expect(list.box(title), title).not.toBeChecked();
            await expect(list.selectButton()).toHaveText('Select All');
        };
        await selectAllThenNone();

        // Exporting two: "Export Submissions Results" with the sentence and
        // "Download Exported File"; the file holds the two (Rule 16).
        await list.box(OKAPI).check();
        await list.box(AXOLOTL).check();
        const results = await list.pressExport(native);
        await expect(results).toContainText(EXPORTED);
        await expect(native.downloadButton(results)).toBeVisible();
        const file = await native.download(results);
        expect(file.name).toMatch(/\.xml$/);
        expect(file.text).toContain(OKAPI);
        expect(file.text).toContain(AXOLOTL);

        // "Close": a second export adds a second results tab; its "Close"
        // takes it away and shows the first, whose "Download Exported File"
        // downloads again; that one closed too, "Export" shows (Rules 15, 17;
        // Fields).
        await native.openExportTab();
        await selectAllThenNone();
        await list.box(OKAPI).check();
        await list.pressExport(native);
        await expect(native.tabsNamed('Export Submissions Results')).toHaveCount(2);
        await native.closeResultsTab('Export Submissions Results');
        await native.expectTabs(['Import', 'Export', 'Export Submissions Results']);
        await native.expectSelected('Export Submissions Results');
        const again = native.visiblePanel();
        await expect(native.downloadButton(again)).toBeVisible();
        expect((await native.download(again)).name).toMatch(/\.xml$/);
        await native.closeResultsTab('Export Submissions Results');
        await native.expectTabs(['Import', 'Export']);
        await native.expectSelected('Export');

        // The files of a review round: "Select All", "Select None", one
        // monograph ticked and exported: the sentence, then "Warnings
        // encountered:", "Submission" and one skipped-file line for each of
        // `numbers`; the file still downloads (Rules 15, 16a). "Quokka
        // survey": the file under "Files for Review" and the revision;
        // "Bison herd ledger": the internal round's file.
        let tabs = 0;
        for (const [title, numbers] of /** @type {[string, number[]][]} */ ([
            [QUOKKA, [reviewFile.submissionFileId, revisionNumber]],
            [BISON, [internalFile.submissionFileId]],
        ])) {
            await native.openExportTab();
            await selectAllThenNone();
            await list.box(title).check();
            const panel = await list.pressExport(native);
            tabs += 1;
            await expect(native.tabsNamed('Export Submissions Results')).toHaveCount(tabs);
            await expect(panel).toContainText(EXPORTED);
            await expect(panel).toHaveText(new RegExp(`${loose(EXPORTED)}[\\s\\S]*Warnings encountered:\\s*Submission\\s*The\\s+submission\\s+file`));
            await expect(resultLines(panel).filter({hasText: /was\s+skipped\s+because/}), title).toHaveCount(numbers.length);
            for (const number of numbers) {
                await expect(resultLines(panel).filter({hasText: whole(SKIPPED_FILE(number))}), `${title}: file ${number}`).toHaveCount(1);
            }
            const exported = await native.download(panel);
            expect(exported.name).toMatch(/\.xml$/);
            expect(exported.text).toContain(title);
        }

        // "Filters": the panel's groups and buttons, no "Sections" group on a
        // press; the days slider at 30, greyed out until "+" and again after
        // it is pressed once more (Fields).
        await native.openExportTab();
        await list.openFilters();
        await expect(list.sidebarHeadings()).toHaveText(['Stages', 'Activity']);
        for (const stage of STAGES) {
            await expect(list.filterButton(stage), stage).toBeVisible();
        }
        await expect(list.activitySlider()).toHaveValue('30');
        await expect(list.activitySlider()).toBeDisabled();
        await list.pressActivityFilter(list.addActivityFilterButton());
        await expect(list.activitySlider()).toBeEnabled();
        await list.pressActivityFilter(list.clearActivityFilterButton());
        await expect(list.activitySlider()).toBeDisabled();

        // The stages: "External Review", then "Submission" and "Production"
        // too, the published monograph listed with the last (Rule 14a).
        await list.expectTitles(ALL);
        await list.pressFilter('External Review');
        await list.expectTitles([QUOKKA]);
        await list.pressFilter('Submission');
        await list.expectTitles([OKAPI, QUOKKA]);
        await list.pressFilter('Production');
        await list.expectTitles([OKAPI, QUOKKA, AXOLOTL]);

        // "View" opens the submission's workflow (Rule 14).
        await list.viewLink(OKAPI).click();
        const workflow = new WorkflowPage(page, tag);
        await workflow.expectOpen(okapi.submissionId);
        await expect(workflow.titleLine()).toContainText(OKAPI);

        // The search narrows as the typing stops: part of a word, one of two
        // words, a submission's number (Rule 14). Enter is not pressed (A35);
        // the page is then left, the browser's question answered by
        // `prompts` and not asserted (A36).
        await native.goto();
        await native.openExportTab();
        await list.expectTitles(ALL);
        await list.search('kapi');
        await list.expectTitles([OKAPI]);
        await list.search('Okapi Axolotl');
        await list.expectTitles([OKAPI, AXOLOTL]);
        await list.search(String(quokka.submissionId));
        await expect(list.item(QUOKKA)).toHaveCount(1);
        await new ToolsPage(page, tag).goto();
        expect(prompts.seen.filter((p) => p.type !== 'beforeunload'), 'no other question').toEqual([]);

        // Control: the downloaded file holds no "Quokka survey" (Rule 16).
        expect(file.text).not.toContain(QUOKKA);
    });

    test('S4: importing submissions from another press', async ({browser, baseURL, asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s4', testInfo);
        const a = `${tag}a`;
        const b = `${tag}b`;
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        const metadata = {dataAvailability: 'request'};
        await ompApi.createContext({
            tag: a,
            context: contact(a),
            metadata,
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
        });
        await ompApi.createContext({tag: b, context: contact(b), metadata, users: [{username: manager, roles: ['manager']}]});
        // The submitter's contributor record carries no Country: the
        // throwaway account has none (footnote sc).
        const okapi = await ompApi.createSubmission({tag: `${a}ok`, context: a, submitter: ada, title: OKAPI, files: [{file: 'article.pdf'}]});
        const puffin = await ompApi.createSubmission({tag: `${a}pf`, context: a, submitter: ada, title: PUFFIN});
        const egret = await ompApi.createSubmission({
            tag: `${a}eg`,
            context: a,
            submitter: ada,
            title: EGRET,
            ...PUBLISHED,
            author: {orcid: ORCID, orcidIsVerified: true},
        });
        const page = await pageAs(asUser, manager);
        // A's tool and every read go through a second page.
        const side = await page.context().newPage();

        // A's data availability statement and Ben Okafor, made on screen: no
        // scenario key sets either (footnote sc).
        const screenA = new PublicationScreen(side, a);
        await openPublication(screenA, okapi.submissionId, 'Metadata');
        await screenA.typeStatement('Data on request from the station');
        await screenA.saveForm();
        await openPublication(screenA, puffin.submissionId, 'Contributors');
        const contributors = new ContributorsScreen(side);
        const ben = {given: 'Ben', family: 'Okafor', email: mailOf(`${tag}ben`), country: 'Canada'};
        const BEN_URL = 'https://example.org/ben';
        let form = await contributors.openAdd();
        await contributors.fillPersonFields(form, ben);
        await contributors.pickRole(form, 'Translator');
        await contributors.homepageBox(form).fill(BEN_URL);
        await contributors.typeRich(form, /^Bio Statement/, 'Counts puffins.');
        await contributors.savePanel(form);
        await expect(contributors.row('Ben Okafor')).toBeVisible();

        // A's file: "Okapi field notes" exported and downloaded (Rule 16); no
        // word of the statement on the results tab (Rule 20a).
        const nativeA = new NativeXmlPage(side, a, NATIVE);
        const exported = await exportAlone(nativeA, OKAPI);
        await expect(exported.panel).not.toContainText(/availability/i);
        const write = (name, xml) => {
            const file = testInfo.outputPath(name);
            fs.writeFileSync(file, xml);
            return file;
        };
        const okapiFile = write('okapi-from-a.xml', exported.text);
        // The further files, written from A's (footnote sc).
        const seriesFile = write('okapi-series-zzz.xml', nativeWithSeries(exported.text, {from: OKAPI, to: `${OKAPI} zzz`, ...ZED}));
        const wombatFile = write('wombat-unknown-element.xml', nativeWithUnknownElement(exported.text, {element: 'monograph', from: OKAPI, to: WOMBAT}));
        const keaFile = write(
            'kea-no-email.xml',
            nativeWithContributor(exported.text, {from: OKAPI, to: KEA, names: {Ada: 'Kea', Lovelace: 'Moana'}, country: 'CA', email: ''})
        );
        const lemurFile = write(
            'lemur-unknown-role.xml',
            nativeWithContributor(exported.text, {from: OKAPI, to: LEMUR, names: {Ada: 'Lena', Lovelace: 'Moss'}, role: 'Quokka Wrangler'})
        );

        // An empty file on B's "Import": "File size error." (Rule 8).
        const nativeB = new NativeXmlPage(page, b, NATIVE);
        await nativeB.goto();
        await nativeB.expectSelected('Import');
        await nativeB.uploadRefused(write('empty.xml', ''), EMPTY_FILE);

        // Choosing A's file on the page reloaded: its name in the box and
        // "Change File" (Rule 8).
        await page.reload();
        await nativeB.expectLoaded();
        await expect(nativeB.uploadButton()).toBeVisible();
        await nativeB.upload(okapiFile);
        await expect(nativeB.importForm()).toContainText('okapi-from-a.xml');
        await expect(nativeB.changeFileButton()).toBeVisible();

        // "Import": "Results" with the success text and the item's line; no
        // line names its contributor or the missing Country, the item's line
        // their control in the same panel (Rules 9, 10, 12). The other lines
        // are left unread (A8).
        const imported = await nativeB.pressImport();
        await expect(nativeB.tabsNamed(NATIVE.importResults)).toHaveCount(1);
        const number = await importedNumber(imported, OKAPI);
        await expect(resultLines(imported).filter({hasText: /Ada|Lovelace|country/i})).toHaveCount(0);
        await expect(imported).not.toContainText(/availability/i);

        // B's Dashboard: "Okapi field notes" under that number in
        // "Submission"; its workflow shows the contributor and the file
        // (Rule 10).
        const dashB = new EditorialDashboardPage(side, b);
        await dashB.gotoView('active');
        const row = dashB.row(OKAPI);
        await expect(row).toHaveCount(1, {timeout: T});
        await expect(row).toContainText(String(number));
        await expect(dashB.stageCell(row)).toContainText('Submission');
        const copy = new PublicationScreen(side, b);
        await copy.gotoEditorial(number);
        await expect(copy.contributorsLine()).toContainText('Lovelace');
        await copy.selectStage('Submission');
        await expect(copy.dialog().getByText('article.pdf', {exact: true})).toBeVisible({timeout: T});

        // The data availability statement did not come along: empty on the
        // copy's "Metadata", as typed on A's (Rule 20a).
        await copy.selectPage('Metadata');
        await copy.expectStatement('');
        await openPublication(screenA, okapi.submissionId, 'Metadata');
        await screenA.expectStatement('<p>Data on request from the station</p>');

        // Contributors and their roles: "Puffin colony notes" moved; on the
        // copy's "Contributors" Ada and Ben, Ben's form as he was in A (Rules
        // 12c, 20c).
        const puffinFile = write('puffin-from-a.xml', (await exportAlone(nativeA, PUFFIN)).text);
        const puffinNumber = await importedNumber(await importFile(nativeB, puffinFile), PUFFIN);
        await openPublication(copy, puffinNumber, 'Contributors');
        await expect(contributors.rows()).toHaveCount(2, {timeout: T});
        await expect(contributors.row('Ada Lovelace')).toHaveCount(1);
        form = await contributors.openRowEdit('Ben Okafor');
        await expect(contributors.roleRadio(form, 'Translator')).toBeChecked();
        await expect(contributors.givenNameBox(form)).toHaveValue(ben.given);
        await expect(contributors.familyNameBox(form)).toHaveValue(ben.family);
        await expect(contributors.emailBox(form)).toHaveValue(ben.email);
        await expect(contributors.chosenCountry(form)).toHaveText(ben.country);
        await expect(contributors.homepageBox(form)).toHaveValue(BEN_URL);
        await expect(contributors.richBody(form, /^Bio Statement/)).toHaveText('Counts puffins.', {timeout: T});
        await contributors.closePanel(form);

        // A published submission's copy: "Egret count" under "Published" in
        // B, and in the "Catalog" of B's public site, its author's iD
        // "(unauthenticated)"; A's page shows the iD without that word (Rules
        // 10, 20c).
        const egretFile = write('egret-from-a.xml', (await exportAlone(nativeA, EGRET)).text);
        const egretNumber = await importedNumber(await importFile(nativeB, egretFile), EGRET);
        await dashB.gotoView('published');
        await expect(dashB.row(EGRET)).toHaveCount(1, {timeout: T});
        const visitor = await freshPage(browser, baseURL);
        const orcid = visitor.locator('.item.authors .orcid');
        await visitor.goto(`/index.php/${b}/catalog`);
        await visitor.getByRole('main').getByRole('link', {name: EGRET, exact: true}).click();
        await expect(visitor).toHaveURL(new RegExp(`/${b}/(en/)?catalog/book/${egretNumber}$`));
        await expect(new BookPage(visitor, b).title()).toHaveText(whole(EGRET));
        await expect(orcid).toHaveCount(1);
        await expect(orcid).toContainText(ORCID);
        await expect(orcid).toContainText('(unauthenticated)');
        await new BookPage(visitor, a).open(egret.submissionId, EGRET);
        await expect(orcid).toHaveCount(1);
        await expect(orcid).toContainText(ORCID);
        await expect(orcid).not.toContainText('unauthenticated');
        await visitor.context().close();

        // An unknown series: before, B's Settings › Press › "Series" has no
        // "Zed Series"; the success text, then "Warnings encountered:" and
        // "Unknown series zzz"; B's "Series" now lists "Zed Series" (Rule
        // 12a; OMP3).
        const seriesB = new SectionsTab(side, b, {tab: 'Series', addLabel: 'Add Series'});
        await seriesB.goto();
        await expect(seriesB.heading()).toBeVisible();
        await expect(seriesB.row(ZED.title)).toHaveCount(0);
        const seriesResults = await importFile(nativeB, seriesFile);
        await expect(seriesResults).toContainText(IMPORTED);
        await expect(seriesResults).toHaveText(/Warnings encountered:[\s\S]*Unknown series zzz/);
        await expect(resultLines(seriesResults).filter({hasText: 'Unknown series zzz'})).toHaveCount(1);
        await seriesB.goto();
        await expect(seriesB.row(ZED.title)).toHaveCount(1);

        // A file that does not match the format: "The process failed…", then
        // "Errors occured:" and "Validation errors:", each with lines; no
        // "Wombat notes" on B's Dashboard (Rule 11).
        const failed = await importFile(nativeB, wombatFile);
        await expect(failed).toContainText(FAILED);
        await expect(failed).toHaveText(/The process failed\. Check below for errors\/warnings\.\s*Errors occured:\s*\S[\s\S]*Validation errors:\s*\S/);
        await expect(failed.locator('h2').filter({hasText: /^\s*Validation errors:\s*$/}).locator('+ ul > li').first()).toBeVisible();
        const expectNotOnDashboard = async (word) => {
            await dashB.gotoView('active');
            await dashB.typeSearch('Okapi');
            await expect(dashB.row(OKAPI).first()).toBeVisible();
            await dashB.typeSearch(word);
            await expect(dashB.noItemsRow()).toHaveCount(1, {timeout: T});
        };
        await expectNotOnDashboard('Wombat');

        // A contributor role B lacks: "The process failed…", under "Errors
        // occured:" the two lines; no "Lemur notes" on B's Dashboard (Rules
        // 11, 12c).
        const roleless = await importFile(nativeB, lemurFile);
        await expect(roleless).toContainText(FAILED);
        await expect(roleless).toHaveText(/Errors occured:[\s\S]*Process failed to parse authors/);
        await expect(roleless).toHaveText(
            /The import file includes an author '[^']*(Lena|Moss)[^']*', with the user group 'Quokka Wrangler'\. There is no user group defined in the destination installation with a user group with this name\./
        );
        await expectNotOnDashboard('Lemur');

        // A contributor with no email: imported, no line naming Kea Moana
        // (other lines name the submission's title and are left unread, A8);
        // the copy's form refuses "Save" with its email box empty and takes
        // it once an email is typed (Rule 12b).
        const keaResults = await importFile(nativeB, keaFile);
        const keaNumber = await importedNumber(keaResults, KEA);
        await expect(resultLines(keaResults).filter({hasText: /Moana|author Kea\b|e-?mail/i})).toHaveCount(0);
        await openPublication(copy, keaNumber, 'Contributors');
        form = await contributors.openRowEdit('Kea Moana');
        await expect(contributors.emailBox(form)).toHaveValue('');
        await expect(contributors.requiredError(form, /^Email/)).toHaveCount(0);
        await contributors.saveButton(form).click();
        await expect(contributors.requiredError(form, /^Email/)).toBeVisible({timeout: T});
        await expect(form).toBeVisible();
        await contributors.fillPersonFields(form, {email: mailOf(`${tag}kea`)});
        await contributors.savePanel(form);
        form = await contributors.openRowEdit('Kea Moana');
        await expect(contributors.emailBox(form)).toHaveValue(mailOf(`${tag}kea`));
        await contributors.closePanel(form);

        // Control: A's Dashboard still lists "Okapi field notes" in
        // "Submission" (Side effects bullet 3); no email from the imports
        // (Rule 10; Side effects bullet 1).
        const dashA = new EditorialDashboardPage(side, a);
        await dashA.gotoView('active');
        const rowA = dashA.row(OKAPI);
        await expect(rowA).toHaveCount(1, {timeout: T});
        await expect(rowA).toContainText(String(okapi.submissionId));
        await expect(dashA.stageCell(rowA)).toContainText('Submission');
        await expectNoMailBesidesControl(browser, baseURL, pkpMail, a, manager, [ada, `${tag}ben`, `${tag}kea`]);
    });

    test('S5: importing users', async ({browser, baseURL, asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s5', testInfo);
        const manager = `${tag}mg`;
        const kiwi = `${tag}kiwi`;
        const pipit = `${tag}pipit`;
        const nova = `${tag}nova`;
        const wren = `${tag}wren`;
        const tui = `${tag}tui`;
        const kiwiOther = `${tag}kiwi.other@mail.test`;
        await ompApi.createContext({
            tag,
            context: contact(tag),
            users: [
                user(manager, 'Mona', 'Manager', ['manager']),
                user(kiwi, 'Kiwi', 'Author', ['author']),
                user(pipit, 'Pipit', 'Author', ['author']),
            ],
        });
        const first = testInfo.outputPath('users-first.xml');
        fs.writeFileSync(
            first,
            usersXmlFile(
                [
                    {
                        givenName: 'Nova',
                        familyName: 'New',
                        email: mailOf(nova),
                        username: nova,
                        password: {plain: 'novapass1'},
                        roles: ['Copyeditor', 'Reader', 'Field Keeper', 'Quokka Wrangler'],
                    },
                ],
                {
                    // "Field Keeper", an assistant role of the Copyediting stage,
                    // is defined; "Quokka Wrangler" is not.
                    groups: [
                        {name: 'Reader', abbrev: 'Read'},
                        {name: 'Field Keeper', abbrev: 'FK', roleId: 4097, stages: '4'},
                    ],
                }
            )
        );
        const second = testInfo.outputPath('users-second.xml');
        fs.writeFileSync(
            second,
            usersXmlFile([
                {givenName: 'Wren', familyName: 'Hashed', email: mailOf(wren), username: wren, password: {encryption: 'md5', hash: md5('wrenpass12')}, roles: ['Reader']},
                {givenName: 'Kiwi', familyName: 'Other', email: kiwiOther, username: kiwi, password: {plain: 'kiwipass12'}, roles: ['Reader']},
                {givenName: 'Pipit', familyName: 'Author', email: mailOf(pipit), username: pipit, password: {plain: 'pipitpass1'}, roles: ['Reader'], registered: null},
                {givenName: 'Tui', familyName: 'Plain', email: mailOf(tui), username: tui, password: {plain: 'tuipass12'}, roles: ['Reader']},
            ])
        );
        const page = await pageAs(asUser, manager);
        const side = await page.context().newPage();
        const users = new UsersXmlPage(page, tag);

        // The page: "Import Users" (open) and "Export Users"; the two
        // paragraphs in the press's words, the "File" box and "Import Users"
        // (Rule 21; Fields).
        await users.goto();
        await users.expectTabs(['Import Users', 'Export Users']);
        await users.expectSelected('Import Users');
        await expect(users.visiblePanel()).toContainText(USERS_INTRO);
        await expect(users.visiblePanel()).toContainText(USERS_NOTE);
        await expect(users.fileHeading()).toBeVisible();
        await expect(users.uploadButton()).toBeVisible();
        await expect(users.importButton()).toBeVisible();

        // The first file: its name and "Change File"; "Import Users": a
        // "Results" tab with the success sentence alone, no line about a role
        // (Rules 22, 24).
        await users.upload(first);
        await expect(users.importForm()).toContainText('users-first.xml');
        await expect(users.changeFileButton()).toBeVisible();
        const firstResults = await users.pressImport();
        await expect(firstResults).toHaveText(USERS_IMPORTED_WHOLE);

        // nova: "Copyeditor", "Reader" and "Field Keeper" and no other (Rules
        // 23, 24).
        const list = new UsersListPage(side, tag);
        await list.goto();
        await expect(list.row(mailOf(nova))).toHaveCount(1);
        expect((await list.cellLines(list.rolesCell(list.row(mailOf(nova))))).sort()).toEqual(['Copyeditor', 'Field Keeper', 'Reader']);

        // The role the file defines: the "Roles" list has "Field Keeper" and
        // no "Quokka Wrangler" (Rule 24).
        const roles = new RolesTab(side, tag, {stages: STAGES});
        await roles.goto();
        await expect.poll(() => roles.rowNames(), {timeout: T}).toContain('Field Keeper');
        expect(await roles.rowNames()).not.toContain('Quokka Wrangler');

        // nova signs in with "novapass1" (Rule 25).
        const novaPage = await signInByForm(browser, baseURL, tag, nova, 'novapass1');
        await expect(novaPage).not.toHaveURL(/\/login/);
        await novaPage.context().close();

        // The second file, the tool opened again: "Import/Export errors:"
        // with wren's and kiwi's lines and no success sentence (Rules 22, 23,
        // 25).
        const secondResults = await importUsers(users, second);
        await expect(secondResults.getByRole('heading', {name: 'Import/Export errors:', exact: true})).toBeVisible();
        await expect(resultLines(secondResults)).toHaveText([NEW_PASSWORD_SENT(wren), NO_MATCH(kiwi, kiwiOther)]);
        await expect(secondResults).not.toContainText('The import completed successfully.');

        // The accounts: wren and tui with "Reader", pipit with "Author" and
        // "Reader"; kiwi unchanged, "Author" alone; no account with kiwi's
        // other address (Rules 22, 22d, 23).
        await list.goto();
        for (const who of [wren, tui]) {
            await expect(list.row(mailOf(who)), who).toHaveCount(1);
            expect(await list.cellLines(list.rolesCell(list.row(mailOf(who)))), who).toEqual(['Reader']);
        }
        await expect(list.row(mailOf(pipit))).toHaveCount(1);
        expect((await list.cellLines(list.rolesCell(list.row(mailOf(pipit))))).sort()).toEqual(['Author', 'Reader']);
        const kiwiRow = list.row(mailOf(kiwi));
        await expect(kiwiRow).toHaveCount(1);
        await expect(list.emailCell(kiwiRow)).toHaveText(new RegExp(`^\\s*${mailOf(kiwi).replace(/[.]/g, '\\.')}\\s*$`));
        expect(await list.cellLines(list.rolesCell(kiwiRow))).toEqual(['Author']);
        await expect(list.row(kiwiOther)).toHaveCount(0);

        // The email: "Press Registration" to wren, from the Press Manager,
        // replying to the principal contact, with the new password (Actors
        // row 4; Rule 25; Side effects bullet 2).
        const message = await pkpMail.find({to: mailOf(wren), subject: 'Press Registration'});
        const full = await pkpMail.fullMessage(message.ID);
        expect(full.From.Address).toBe(mailOf(manager));
        expect((full.ReplyTo || []).map((r) => r.Address)).toEqual([mailOf(`${tag}pc`)]);
        const mailed = ((full.Text || '').match(/Password:\s*(\S+)/) || [])[1];
        expect(mailed, 'the email carries a password').toBeTruthy();

        // wren signs in with it: the account must change its password first
        // (Rule 25).
        const wrenPage = await freshPage(browser, baseURL);
        const login = new LoginPage(wrenPage);
        await login.gotoContext(tag);
        await login.submitCredentials(wren, /** @type {string} */ (mailed));
        await expect(wrenPage).toHaveURL(new RegExp(`/login/changePassword/${wren}`));
        await expect(wrenPage.getByRole('heading', {name: 'Change Password', exact: true})).toBeVisible();
        await wrenPage.context().close();

        // Control: no email to nova, tui, kiwi, pipit or the manager, wren's
        // having arrived (Actors row 4).
        for (const who of [nova, tui, kiwi, pipit, manager]) {
            expect(await pkpMail.count({to: mailOf(who)}), `no mail to ${who}`).toBe(0);
        }
    });

    test('S6: moving users from one press to another', async ({browser, baseURL, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s6', testInfo);
        const a = `${tag}a`;
        const b = `${tag}b`;
        const manager = `${tag}mg`;
        const moss = `${tag}moss`;
        const fern = `${tag}fern`;
        const lichen = `${tag}lichen`;
        // fern's Author role "Does not appear on the masthead"; lichen's
        // account disabled (footnote sc).
        await ompApi.createContext({
            tag: a,
            context: contact(a),
            users: [
                user(manager, 'Mona', 'Manager', ['manager']),
                {...user(fern, 'Fern', 'Author', ['author']), masthead: {author: false}},
                {...user(lichen, 'Lichen', 'Author', ['author']), disabled: true},
            ],
        });
        // The manager's role in B must start in a later second than in A: equal
        // start dates read as "already imported" and the overlap line of
        // pkp/pkp-lib#13412 would not come (claim check S01, 2026-10-01).
        await new Promise((r) => setTimeout(r, 1100));
        await ompApi.createContext({tag: b, context: contact(b), users: [{username: manager, roles: ['manager']}]});
        const page = await signInByForm(browser, baseURL, a, manager);
        const users = new UsersXmlPage(page, a);
        // moss made in A by a users import on A's own "Import Users": a
        // Copyeditor since 1 January 2020 with a biography, its password (the
        // username twice) in plain text, since no `users[]` key gives a
        // current role a past start or a biography (footnote sc; scenarios.md
        // "Field shapes not built yet").
        const mossFile = testInfo.outputPath('users-moss-into-a.xml');
        fs.writeFileSync(mossFile, usersXmlFile([{...fileUser(moss, 'Moss', [{name: 'Copyeditor', start: '2020-01-01'}], `${moss}${moss}`), biography: 'Studies bryophytes.'}]));
        await users.goto();
        await users.upload(mossFile);
        await expectEveryUserImported(await users.pressImport(), {usernames: [moss], successText: USERS_IMPORTED, newPasswordLine: NEW_PASSWORD_SENT});
        // Every account signs in once through the login form (footnote sc).
        for (const who of [moss, fern]) {
            const once = await signInByForm(browser, baseURL, a, who);
            await expect(once).not.toHaveURL(/\/login/);
            await once.context().close();
        }

        // "Export Users": "Current Users" with "Search" and "Export All
        // Users", the columns, moss and fern, "Export Users"; no lichen, whose
        // account is disabled, though the "Users" list has it (Rule 26;
        // Fields).
        await users.goto();
        await users.openExportTab();
        await expect(users.gridTitle()).toHaveText('Current Users');
        await expect(users.headerLinks()).toHaveText([/^\s*Search\s*$/, /^\s*Export All Users\s*$/]);
        await expect(users.columns()).toHaveText(['Select', 'Given Name', 'Family Name', 'Username', /^\s*Email( address)?\s*$/]); // "Email" or "Email address": the duplicate user.email key (U41 A19)
        await expect(users.row(mailOf(moss))).toHaveCount(1);
        await expect(users.row(mailOf(fern))).toHaveCount(1);
        await expect(users.exportUsersButton()).toBeVisible();
        await expect(users.row(mailOf(lichen))).toHaveCount(0);
        const side = await page.context().newPage();
        const listA = new UsersListPage(side, a);
        await listA.goto();
        await expect(listA.row(mailOf(lichen))).toHaveCount(1);
        await side.close();

        // The filter: shown; by text, by role, all roles again; hidden again
        // (Rule 26; Fields).
        await users.toggleFilter();
        await expect(users.filterForm()).toBeVisible();
        await expect(users.filterText()).toBeVisible();
        await expect(users.filterRole().locator('option:checked')).toHaveText('All Roles');
        await expect(users.filterSearchButton()).toBeVisible();
        await users.search({text: moss});
        await expect(users.row(mailOf(moss))).toHaveCount(1);
        await expect(users.rows()).toHaveCount(1);
        await expect(users.filterForm()).toBeHidden();
        await users.search({text: '', role: 'Author'});
        await expect(users.row(mailOf(fern))).toHaveCount(1);
        await expect(users.row(mailOf(moss))).toHaveCount(0);
        await users.search({text: '', role: 'All Roles'});
        await expect(users.row(mailOf(moss))).toHaveCount(1);
        await expect(users.row(mailOf(fern))).toHaveCount(1);
        // The filter's own "Search" closes the filter: the header's "Search"
        // shows it, and pressed again hides it.
        await expect(users.filterForm()).toBeHidden();
        await users.toggleFilter();
        await expect(users.filterForm()).toBeVisible();
        await users.toggleFilter();
        await expect(users.filterForm()).toBeHidden();
        const listUsernames = await users.rows().evaluateAll((trs) => trs.map((tr) => (tr.querySelectorAll('td')[3]?.textContent || '').trim()));

        // Ticked rows: moss alone in the file (Rule 27).
        const downloads = [];
        page.on('download', (d) => downloads.push(d.suggestedFilename()));
        await users.rowBox(mailOf(moss)).check();
        const ticked = await downloadFrom(page, () => users.exportUsersButton().click());
        expect(ticked.name).toMatch(/\.xml$/);
        expect(usersInFile(ticked.text).map((u) => u.username)).toEqual([moss]);

        // A word of the biography: moss alone (Rule 26).
        await users.search({text: 'bryophytes', role: 'All Roles'});
        await expect(users.row(mailOf(moss))).toHaveCount(1);
        await expect(users.rows()).toHaveCount(1);

        // "Export All Users", the list still narrowed: "Confirm"; "Cancel"
        // downloads nothing; "OK" downloads every account of the whole list,
        // with their roles in A, and no lichen (Rules 26, 27). The one
        // download after "OK" bounds the silence after "Cancel".
        await users.exportAllLink().click();
        await expect(users.confirmWindow()).toBeVisible();
        await expect(users.confirmWindow().getByRole('heading', {name: 'Confirm', exact: true})).toBeVisible();
        await expect(users.confirmWindow()).toContainText('Are you sure you wish to export all users?');
        await users.confirmWindow().getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(users.confirmWindow()).toBeHidden();
        await users.openExportAllConfirm();
        const all = await downloadFrom(page, () => users.confirmWindow().getByRole('button', {name: 'OK', exact: true}).click());
        expect(downloads, 'one download: "OK"\'s, none after "Cancel"').toHaveLength(2);
        const inFile = usersInFile(all.text);
        expect(inFile.map((u) => u.username).sort()).toEqual(listUsernames.sort());
        expect(inFile.find((u) => u.username === moss)?.roles).toEqual(['Copyeditor']);
        expect(inFile.find((u) => u.username === fern)?.roles).toEqual(['Author']);
        expect(inFile.map((u) => u.username)).not.toContain(lichen);
        await users.closeConfirmIfOpen(); // A27 🐞: Escape only if "OK" left the window open; whether it stayed is not asserted (M3).
        const allFile = testInfo.outputPath('users-all-from-a.xml');
        fs.writeFileSync(allFile, all.text);

        // B's import: every account of the file imported (Rules 22, 28).
        const usersB = new UsersXmlPage(page, b);
        await usersB.goto();
        await usersB.upload(allFile);
        const results = await usersB.pressImport();
        // Every account of the file imported, in either of the two forms
        // the server's PHP decides (T-ojs-3): the success sentence, or the
        // "…could not be imported as is. … The user has been imported." line
        // for each account; with the line for the manager's role, which the
        // manager already holds in B (pkp/pkp-lib#13412).
        await expectEveryUserImported(results, {
            usernames: inFile.map((u) => /** @type {string} */ (u.username)),
            successText: USERS_IMPORTED,
            newPasswordLine: NEW_PASSWORD_SENT,
            otherLines: [ROLE_HELD(manager, 'Press manager')],
        });

        // B's users: moss Copyeditor, fern Author (Rules 23, 28).
        const listB = new UsersListPage(page, b);
        await listB.goto();
        await expect(listB.row(mailOf(moss))).toHaveCount(1);
        await expect(listB.row(mailOf(fern))).toHaveCount(1);
        expect(await listB.cellLines(listB.rolesCell(listB.row(mailOf(moss))))).toEqual(['Copyeditor']);
        expect(await listB.cellLines(listB.rolesCell(listB.row(mailOf(fern))))).toEqual(['Author']);

        // The start date and the masthead choice: moss's roles page lists
        // "Copyeditor" from 2020-01-01; fern's "Author" reads "Does not
        // appear on the masthead" (Rules 24a, 24b, 28).
        const mossRoles = await openRolesPage(listB, mailOf(moss));
        await mossRoles.expectRole('Copyeditor', [{start: '2020-01-01', end: '---'}]);
        const fernRoles = await openRolesPage(listB, mailOf(fern));
        await fernRoles.expectRole('Author', [{masthead: 'Does not appear on the masthead', choice: true}]);

        // moss signs in to B with its password from A (footnote sc; Rule 23).
        const mossB = await signInByForm(browser, baseURL, b, moss);
        await expect(mossB).not.toHaveURL(/\/login/);
        await mossB.context().close();

        // Control: no email to moss or fern (Rule 28).
        await expectNoMailBesidesControl(browser, baseURL, pkpMail, b, manager, [moss, fern]);
    });

    test('S11: role dates in a users file', async ({browser, baseURL, asUser, ompApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s11', testInfo);
        const manager = `${tag}mg`;
        const u = (k) => `${tag}${k}`;
        await ompApi.createContext({tag, context: contact(tag), users: [user(manager, 'Mona', 'Manager', ['manager'])]});
        // The two files (footnote sc: a left-out element is "no date", an
        // empty one "empty").
        const first = testInfo.outputPath('users-role-dates-first.xml');
        fs.writeFileSync(
            first,
            usersXmlFile([
                fileUser(u('ash'), 'Ash', [{name: 'Reader', start: '5.1.2024'}]),
                fileUser(u('birch'), 'Birch', [{name: 'Reader', start: '2024-W01-5'}]),
                fileUser(u('cedar'), 'Cedar', [{name: 'Reader', start: '2024-01-05 09:30'}]),
                fileUser(u('dove'), 'Dove', [{name: 'Reader', start: 'Friday, January 5, 2024'}]),
                fileUser(u('finch'), 'Finch', [{name: 'Reader', start: '05/01/2024'}]),
                fileUser(u('gull'), 'Gull', [{name: 'Reader', start: '2024-01'}]),
                fileUser(u('elder'), 'Elder', [{name: 'Reader', start: '', end: ''}]),
            ])
        );
        const second = testInfo.outputPath('users-role-dates-second.xml');
        fs.writeFileSync(
            second,
            usersXmlFile([
                fileUser(u('ivy'), 'Ivy', [{name: 'Copyeditor', start: 'soon'}, 'Reader']),
                fileUser(u('juniper'), 'Juniper', [{name: 'Reader', start: '0000-00-00 00:00:00'}]),
                fileUser(u('kauri'), 'Kauri', [{name: 'Reader', start: '1704447000'}]),
                fileUser(u('larch'), 'Larch', [{name: 'Reader', start: 'Mon, 05 Jan 2024 09:30:00 +0000'}]),
                fileUser(u('maple'), 'Maple', [{name: 'Reader', start: '2027-01-01', end: '2027-01-01 00:00:00'}]),
                fileUser(u('nutmeg'), 'Nutmeg', [{name: 'Reader', start: '2027-01-01', end: '2026-01-01'}]),
                fileUser(u('petrel'), 'Petrel', [{name: 'Reader', start: '2024'}]),
                fileUser(u('oak'), 'Oak', ['Reader']),
            ])
        );
        const page = await pageAs(asUser, manager);
        const side = await page.context().newPage();
        const users = new UsersXmlPage(page, tag);

        // The first file: "Results" with the success sentence (Rules 22, 22c).
        const firstResults = await importUsers(users, first);
        await expect(firstResults).toHaveText(USERS_IMPORTED_WHOLE);

        // The start dates: ash, birch, cedar and dove "Reader" from
        // 2024-01-05, finch from 2024-05-01, gull from 2024-01-01; elder
        // "Reader" from the day of the import (Rules 22c, 24b).
        const list = new UsersListPage(side, tag);
        await list.goto();
        for (const [k, start] of [['ash', '2024-01-05'], ['birch', '2024-01-05'], ['cedar', '2024-01-05'], ['dove', '2024-01-05'], ['finch', '2024-05-01'], ['gull', '2024-01-01'], ['elder', today()]]) {
            const row = list.row(mailOf(u(k)));
            await expect(row, k).toHaveCount(1);
            expect(await list.cellLines(list.rolesCell(row)), k).toEqual(['Reader']);
            await expect(list.startDateCell(row), k).toHaveText(whole(start));
        }

        // The second file, the tool opened again: "Import/Export errors:"
        // with a line for each refused role and no success sentence (Rules
        // 22, 22c).
        const secondResults = await importUsers(users, second);
        await expect(secondResults.getByRole('heading', {name: 'Import/Export errors:', exact: true})).toBeVisible();
        await expect(resultLines(secondResults)).toHaveText([
            INVALID_DATE(u('ivy'), 'Copyeditor', 'soon'),
            INVALID_DATE(u('juniper'), 'Reader', '0000-00-00 00:00:00'),
            INVALID_DATE(u('kauri'), 'Reader', '1704447000'),
            INVALID_DATE(u('larch'), 'Reader', 'Mon, 05 Jan 2024 09:30:00 +0000'),
            BAD_PERIOD(u('maple'), 'Reader'),
            BAD_PERIOD(u('nutmeg'), 'Reader'),
            INVALID_DATE(u('petrel'), 'Reader', '2024'),
        ]);
        await expect(secondResults).not.toContainText('The import completed successfully.');

        // The accounts: ivy with "Reader" alone, oak with "Reader"; none of
        // juniper, kauri, larch, maple, nutmeg and petrel, the list's count
        // bounding the read (admin, the manager, the seven of the first file,
        // ivy and oak; Rule 22c).
        await list.goto();
        await expect(list.usersHeading(11)).toBeVisible({timeout: T});
        for (const k of ['ivy', 'oak']) {
            const row = list.row(mailOf(u(k)));
            await expect(row, k).toHaveCount(1);
            expect(await list.cellLines(list.rolesCell(row)), k).toEqual(['Reader']);
        }
        for (const k of ['juniper', 'kauri', 'larch', 'maple', 'nutmeg', 'petrel']) {
            await expect(list.row(mailOf(u(k))), k).toHaveCount(0);
        }

        // Control: nutmeg signs in with "rolepass1", though the list does not
        // list it (Rule 22c).
        const nutmegPage = await signInByForm(browser, baseURL, tag, u('nutmeg'), ROLE_PASS);
        await expect(nutmegPage).not.toHaveURL(/\/login/);
        await nutmegPage.context().close();
    });

    test('S12: a users file imported again', async ({browser, baseURL, asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s12', testInfo);
        const manager = `${tag}mg`;
        const [rook, quill, sage, tern, wake, vireo] = ['rook', 'quill', 'sage', 'tern', 'wake', 'vireo'].map((n) => `${tag}${n}`);
        // rook's role begins when the press is created (footnote sc).
        await ompApi.createContext({
            tag,
            context: contact(tag),
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(rook, 'Rook', 'Editor', ['sectionEditor'])],
        });
        const created = today();
        const rookInFile = (roles) => ({...fileUser(rook, 'Rook', roles), familyName: 'Editor'});
        const write = (name, entries) => {
            const file = testInfo.outputPath(name);
            fs.writeFileSync(file, usersXmlFile(entries));
            return file;
        };
        const first = write('users-again-first.xml', [
            fileUser(quill, 'Quill', [{name: SERIES_EDITOR, start: '2099-06-01'}, {name: 'Reader', start: '2020-01-01', end: '2099-12-31'}]),
            fileUser(sage, 'Sage', [{name: SERIES_EDITOR, end: '2020-12-31'}, 'Reader']),
            fileUser(tern, 'Tern', [{name: REVIEWER, masthead: false}, {name: SERIES_EDITOR, masthead: false}]),
            fileUser(wake, 'Wake', [{name: SERIES_EDITOR, start: '2019-01-01', end: '2020-12-31'}]),
            fileUser(vireo, 'Vireo', [{name: SERIES_EDITOR, start: '2099-06-01'}]),
        ]);
        const second = write('users-again-second.xml', [
            rookInFile([{name: SERIES_EDITOR, start: '2020-01-01'}, {name: SERIES_EDITOR, start: '2015-01-01', end: '2016-01-01'}]),
        ]);
        const third = write('users-again-third.xml', [
            rookInFile([SERIES_EDITOR]),
            fileUser(quill, 'Quill', [{name: SERIES_EDITOR, start: '2099-06-01 00:00:00'}]),
        ]);
        const fourth = write('users-again-fourth.xml', [
            fileUser(quill, 'Quill', [SERIES_EDITOR, {name: 'Reader', end: '2100-12-31'}]),
            rookInFile([{name: SERIES_EDITOR, end: '2098-12-31'}]),
            fileUser(vireo, 'Vireo', [{name: SERIES_EDITOR, end: '2050-12-31'}]),
        ]);
        const page = await pageAs(asUser, manager);
        const side = await page.context().newPage();
        const users = new UsersXmlPage(page, tag);
        const list = new UsersListPage(side, tag);
        const about = new AboutPages(side, tag);
        /** A person's "Series editor" periods on their roles page are these `start|end`, as a set (lesson 14c). */
        const expectSeriesEditorPeriods = async (who, periods) => {
            const roles = await openRolesPage(list, mailOf(who));
            await expect
                .poll(async () => (await roles.readRows()).filter((r) => r.role === SERIES_EDITOR).map((r) => `${r.start}|${r.end}`).sort(), {
                    timeout: T,
                    message: `${who}'s Series editor periods`,
                })
                .toEqual([...periods].sort());
            return roles;
        };
        const quillHolds = async () => {
            const roles = await openRolesPage(list, mailOf(quill));
            await roles.expectRole(SERIES_EDITOR, [{start: '2099-06-01'}]);
            await roles.expectRole('Reader', [{start: '2020-01-01'}]);
            return roles;
        };

        // The first file: the success sentence (Rule 22).
        await expect(await importUsers(users, first)).toHaveText(USERS_IMPORTED_WHOLE);

        // The roles pages: quill "Series editor" from 2099-06-01 and "Reader"
        // from 2020-01-01; sage "Series editor" "---" with 2020-12-31 beside
        // it and "Reader" from the day of the import; tern's reviewer role
        // with no choice offered (a new press does not list reviewers on its
        // masthead), its "Series editor" "Does not appear on the masthead"
        // with one (Rules 24a, 24b).
        await quillHolds();
        const sageRoles = await openRolesPage(list, mailOf(sage));
        await sageRoles.expectRole(SERIES_EDITOR, [{start: '---', end: '2020-12-31'}]);
        await sageRoles.expectRole('Reader', [{start: today()}]);
        const ternRoles = await openRolesPage(list, mailOf(tern));
        await ternRoles.expectRole(REVIEWER, [{masthead: 'Does not appear on the masthead', choice: false}]);
        await ternRoles.expectRole(SERIES_EDITOR, [{masthead: 'Does not appear on the masthead', choice: true}]);

        // "Editorial History" lists, under "Series editor", wake with
        // "2019 – 2020" and sage with "– 2020"; "Editorial Masthead" lists
        // rook there, the control, and not tern (Rules 24a, 24b).
        await about.goto('history');
        await expect(about.entryParts(about.listEntry(SERIES_EDITOR, fileName('Wake'))).dateStart).toHaveText(whole('2019 – 2020'));
        await expect(about.entryParts(about.listEntry(SERIES_EDITOR, fileName('Sage'))).dateStart).toHaveText(whole('– 2020'));
        await about.goto('masthead');
        await expect(about.listEntry(SERIES_EDITOR, 'Rook Editor')).toHaveCount(1);
        await expect(about.main).not.toContainText(fileName('Tern'));

        // Imported again, from Tools › "Users XML Plugin": the success
        // sentence; quill's roles page lists each role once (Rules 8, 24).
        const tools = new ToolsPage(page, tag);
        await tools.goto();
        await tools.openTool('Users XML Plugin');
        await users.expectSelected('Import Users');
        await expect(users.uploadButton()).toBeVisible();
        await users.upload(first);
        await expect(await users.pressImport()).toHaveText(USERS_IMPORTED_WHOLE);
        await quillHolds();

        // The "Export Users" list, the tool opened again (A28): quill, sage
        // and tern, not wake, whose only role has ended (Rule 26).
        await users.goto();
        await users.openExportTab();
        for (const who of [quill, sage, tern]) await expect(users.row(mailOf(who)), who).toHaveCount(1);
        await expect(users.row(mailOf(wake))).toHaveCount(0);

        // "Export All Users", "OK": the file holds quill and no wake (Rule 27).
        await users.openExportAllConfirm();
        const all = await downloadFrom(page, () => users.confirmWindow().getByRole('button', {name: 'OK', exact: true}).click());
        expect(all.name).toMatch(/\.xml$/);
        const allNames = usersInFile(all.text).map((x) => x.username);
        expect(allNames).toContain(quill);
        expect(allNames).not.toContain(wake);
        await users.closeConfirmIfOpen(); // A27 🐞: Escape only if "OK" left the window open; whether it stayed is not asserted (M3).

        // sage's file: sage alone, its "Series editor" role with its end date
        // alone (Rules 24b, 27); imported back, no line naming a role of
        // sage's (A16: on a PHP older than 8.4 the new-password line), and
        // the role still held once, "---" under "Start Date" (Rules 24, 24b).
        await users.rowBox(mailOf(sage)).check();
        const sageFile = await downloadFrom(page, () => users.exportUsersButton().click());
        expect(sageFile.name).toMatch(/\.xml$/);
        const inSageFile = usersInFile(sageFile.text);
        expect(inSageFile.map((x) => x.username)).toEqual([sage]);
        const sageSeries = inSageFile[0].groups.filter((g) => g.name === SERIES_EDITOR);
        expect(sageSeries).toHaveLength(1);
        expect(sageSeries[0].start, 'no start date in the file').toBeNull();
        expect(sageSeries[0].end).toMatch(/^2020-12-31/);
        const sageBack = testInfo.outputPath('users-sage-back.xml');
        fs.writeFileSync(sageBack, sageFile.text);
        await users.openTab('Import Users');
        await expect(users.uploadButton()).toBeVisible();
        await users.upload(sageBack);
        const sageResults = await users.pressImport();
        await expect(users.tabsNamed('Results')).toHaveCount(1);
        await expectEveryUserImported(sageResults, {usernames: [sage], successText: USERS_IMPORTED, newPasswordLine: NEW_PASSWORD_SENT});
        await expect(resultLines(sageResults).filter({hasText: `of the user "${sage}"`})).toHaveCount(0);
        await expectSeriesEditorPeriods(sage, ['---|2020-12-31']);

        // An overlapping period: the overlap line once and no success
        // sentence; "Editorial History" lists rook with "2015 – 2016"; rook's
        // current role still held once, from the day the press was created
        // (Rule 24).
        const rookPeriods = [`${created}|---`, '2015-01-01|2016-01-01'];
        const overlap = await importUsers(users, second);
        await expect(overlap.getByRole('heading', {name: 'Import/Export errors:', exact: true})).toBeVisible();
        await expect(resultLines(overlap)).toHaveText([ROLE_HELD(rook, SERIES_EDITOR)]);
        await expect(overlap).not.toContainText('The import completed successfully.');
        await about.goto('history');
        await expect(about.entryParts(about.listEntry(SERIES_EDITOR, 'Rook Editor')).dateStart).toHaveText(whole('2015 – 2016'));
        await expectSeriesEditorPeriods(rook, rookPeriods);

        // No dates, and a start written with a time: the success sentence;
        // rook's current role still once, quill's "Series editor" once from
        // 2099-06-01 (Rules 22c, 24).
        await expect(await importUsers(users, third)).toHaveText(USERS_IMPORTED_WHOLE);
        const rookBefore = await (await expectSeriesEditorPeriods(rook, rookPeriods)).readRows();
        const quillBefore = await (await quillHolds()).readRows();

        // No start date, the role held for other dates: the overlap line for
        // quill's two roles, no other line and no success sentence; quill's
        // and rook's roles pages as before, vireo's "Series editor" twice,
        // the new one from the day of the import (Rule 24).
        const undated = await importUsers(users, fourth);
        await expect(undated.getByRole('heading', {name: 'Import/Export errors:', exact: true})).toBeVisible();
        await expect
            .poll(async () => (await resultLines(undated).allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).sort(), {timeout: T})
            .toEqual([ROLE_HELD(quill, SERIES_EDITOR), ROLE_HELD(quill, 'Reader')].sort());
        await expect(undated).not.toContainText('The import completed successfully.');
        const quillAfter = await openRolesPage(list, mailOf(quill));
        await expect.poll(() => quillAfter.readRows(), {timeout: T}).toEqual(quillBefore);
        const rookAfter = await openRolesPage(list, mailOf(rook));
        await expect.poll(() => rookAfter.readRows(), {timeout: T}).toEqual(rookBefore);
        await expectSeriesEditorPeriods(vireo, ['2099-06-01|---', `${today()}|2050-12-31`]);

        // Control: no email to quill, sage, tern, wake, vireo or rook from
        // the imports (Side effects bullet 2).
        await expectNoMailBesidesControl(browser, baseURL, pkpMail, tag, manager, [quill, sage, tern, wake, vireo, rook]);
    });
});
