// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U63-import-export.spec.js
 *
 * Import & export — OJS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on OJS: S1–S4 (common), S5–S6 and S11–S12 {OJS
 * OMP}, S7–S10 and S13 {OJS}, S14 {OJS OPS}.
 * Spec: lines/stable-3_5_0/docs/specs/U63-import-export.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A8: S4's and S14's further "Errors occured:" lines are left unread.
 * - A15, A16: S6 and S12 accept either form of a users import's results
 *   (the success sentence, or the new-password line for each account).
 * - A27: S6 and S12 press Escape after "OK" while the "Confirm" window is
 *   open; that it stays open is not asserted.
 * - A22: S12 reads the list as Rule 26 states it, without judging it.
 * - A28: S12 opens the tool again before it reads "Export Users".
 * - A35: no test presses Enter in the export list's search box.
 * - A36: S3 answers the question on leaving after a search, unasserted.
 * - OJS1: S8 does not read the heading of the issue's window.
 * - OJS8: S9 unticks "Validate XML…" before "Register".
 * - OJS14: S13 reads the "Validation errors:" page and the absent
 *   download, never the server's status behind the page.
 * - A1, A4, A6, A7, A11–A14, A19–A21, A23–A25, A29–A34, A37–A43, OJS5, OJS6, OJS10,
 *   OJS12, OJS13, OJS15–OJS21: not on these scenarios' paths. OMP1–OMP3,
 *   OMP5–OMP11, OPS1: the press's and the preprint server's.
 *
 * Seeding (footnote sc): S2 reads `publicknowledge` with the roster; every
 * other scenario seeds its own scratch journals with `POST
 * scenarios/context` (a principal contact, a throwaway Journal Manager
 * named in both journals of S4, S6 and S14) and `POST scenarios/submission`.
 * "Published" is `published` with `files[]` and the decisions that bring an
 * article to Production. What no key makes is done on screen as the
 * footnote says: S3's revision, S4's data availability statement and second
 * contributor, S7's two further contributors, S8's prefix, second
 * contributor and Upper Sorbian among the submission languages, S13's
 * article given its issue without being scheduled, and every new version.
 * S6's moss is made by a users import into A, and S14's "Nabbed Notes" is
 * stripped of its abbreviation through the app's query builder in the PHP
 * CLI (`deleteSectionAbbrev`), the state no screen makes. The files a test
 * imports are written by the test into its own output folder, from an
 * export it made on screen or by the builders of
 * `shared/playwright/pages/ImportExportPages.js`.
 * Scratch names ("kiwi", "moss") carry the test's tag.
 *
 * Every absence is read settled (the list's own fetch, the landing after
 * an action) and paired with a positive control taken the same way (M4,
 * M6); the mail catcher's silence is bounded by a message the test sends
 * or expects (A8). No results tab is ever pressed again (spec Rule 9: it
 * would import the file once more). Waits are web-first or bounded by the
 * screen's own answer (A5).
 */
const fs = require('fs');
const {execFileSync} = require('child_process');
const {test, expect} = require('../support/fixtures.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {UsersListPage} = require('../../../../shared/playwright/pages/UsersManagementPages.js');
const {IssuesAdmin} = require('../../../../shared/playwright/pages/IssuesPages.js');
const {SectionsTab} = require('../../../../shared/playwright/pages/SectionsPages.js');
const {WebsitePluginsPage} = require('../../../../shared/playwright/pages/PluginsPages.js');
const {PagePrompts} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {
    ToolsPage,
    NativeXmlPage,
    UsersXmlPage,
    PubMedPage,
    DoajPage,
    recordToolNotices,
    expectToolNotice,
    downloadFrom,
    recordDownloads,
    downloadText,
    sideMenuEntry,
    expectSideMenu,
    deniedSentence,
    resultLines,
    usersXmlFile,
    usersInFile,
    expectEveryUserImported,
    md5,
    nativeWithIssue,
    nativeWithUnknownElement,
    nativeWithContributor,
    UserRolesPage,
    nativeWithUnknownSection,
    nativeIssueFile,
    whole,
    loose,
} = require('../../../../shared/playwright/pages/ImportExportPages.js');
const {AboutPages} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {RolesTab} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {JournalLanguagesTab} = require('../../../../shared/playwright/pages/LanguagesPages.js');
const {DoiSettings} = require('../../../../shared/playwright/pages/DoisPages.js');
const {MetadataSettings} = require('../../../../shared/playwright/pages/PublicationMetadataPages.js');
const {PublicationScreen} = require('../pages/PublicationMetadataPages.js');
const {ContributorsPanel} = require('../pages/ContributorPages.js');
const {WorkflowPage: ReviewWorkflowPage, inMemoryFile} = require('../pages/ReviewStagePages.js');

const T = 30_000;
const JOURNAL = 'publicknowledge';

// ---- the OJS words ------------------------------------------------------------------
/** Native XML Plugin's labels on a journal (Fields). */
const NATIVE = {exportTab: 'Export Articles', exportButton: 'Export Articles', importResults: 'Import Results'};
/** The Tools list's lines, in no fixed order (Rule 2; Fields; T-ojs-2). */
const TOOL_LINES = [
    'DOAJ Export Plugin: Export article metadata to the Directory of Open Access Journals (DOAJ).',
    'DataCite Export/Registration Plugin: Export or register issue, article, galley and supplementary file metadata in DataCite format.',
    'Crossref XML Export Plugin: Export article metadata in Crossref XML format.',
    "Native XML Plugin: Import and export articles and issues in OJS's native XML format.",
    'Users XML Plugin: Import and export users',
    'PubMed XML Export Plugin: Export article metadata in PubMed XML format for indexing in MEDLINE.',
];
const TOOL_NAMES = TOOL_LINES.map((l) => l.slice(0, l.indexOf(':')));
const EXPORTED = 'The export completed successfully. Download the exported file from the button below.';
const IMPORTED = 'The import completed successfully. The following items were imported:';
const FAILED = 'The process failed. Check below for errors/warnings.';
const USERS_IMPORTED =
    'The import completed successfully. Users with usernames and email addresses that are not already in use have been imported, along with accompanying user groups.';
const USERS_INTRO =
    'Select an XML data file containing user information to import into this journal. See the journal help for details on the format of this file.';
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
const SAVED = 'Your changes have been saved.';
const FORM_CHANGED = 'The data on this form has changed. Do you wish to continue without saving?';
const EMPTY_FILE = 'File size error.';
const ONIX_REMINDER = /missing some required information for ONIX metadata/;
const DOAJ_KEY_HELP =
    'To register articles with DOAJ directly from OJS, enter your DOAJ API key. Without an API key, you can still export articles in DOAJ XML format, but you will need to submit them to DOAJ yourself.';
const DOAJ_KEY_NOTE = 'You will find your API key on your DOAJ user page.';
const DOAJ_AUTO =
    'OJS will deposit articles automatically to DOAJ. Please note that this may take a short amount of time after publication to process (e.g. depending on your cronjob configuration). You can check for all unregistered articles.';

const OKAPI = 'Okapi field notes';
const QUOKKA = 'Quokka survey';
const AXOLOTL = 'Axolotl limb memory';
const CARACAL = 'Caracal den survey';
const WOMBAT = 'Wombat notes';
const PUFFIN = 'Puffin colony notes';
const EGRET = 'Egret count';
const KEA = 'Kea notes';
const LEMUR = 'Lemur notes';
const DUNLIN = 'Dunlin wader counts';
const FINCH = 'Finch song notes';
const HUARD = 'Chant du huard';
/** Ada Lovelace's ORCID iD on "Egret count" (S4, footnote sc). */
const ORCID = 'https://orcid.org/0000-0002-1825-0097';
const OKAPI_CENSUS = 'Okapi forest census';
const ISSUE_1 = 'Vol. 1 No. 1 (2025)';
const ISSUE_2 = 'Vol. 1 No. 2 (2026)';
const PUBLISHED_ISSUE = {volume: 1, number: 1, year: 2025};
const UNPUBLISHED_ISSUE = {volume: 1, number: 2, year: 2026};
/** S13's unpublished issue with a "Date Published" of its own. */
const DATED_ISSUE = {volume: 2, number: 1, year: 2030};
const ISSUE_3 = 'Vol. 2 No. 1 (2030)';

const NUMBAT = 'Numbat notes';
const GECKO = 'Gecko notes';
const MINK = 'Mink notes';
/** S14's throwaway in "Articles", the source of the "Gecko notes" file (footnote sc). */
const HERON = 'Heron notes';
const ISSUE_7 = {volume: 7, number: 1, year: 2026};
const ISSUE_7_NAME = 'Vol. 7 No. 1 (2026)';
/** The export's warning for an article of a section with no abbreviation (Rule 16b). */
const NO_ABBREV_EXPORTED = (title, section) =>
    `The article "${title}" was exported without a section because its section "${section}" does not have an abbreviation. Add an abbreviation to the section and export the article again.`;
/** The refusals of Rules 12a and 18a. */
const NO_SECTION = (title) => `Nothing was imported because the article "${title}" does not have a section.`;
const SECTION_MISSING = (section, title) => `Nothing was imported because the section "${section}" of the article "${title}" does not exist.`;
const ISSUE_SECTION_REFUSED = (section, issue) =>
    `Nothing was imported because the section "${section}" in the issue "${issue}" does not have both a title and an abbreviation.`;

/** An article brought to Production, ready to be published on screen (footnote sc). */
const READY = {files: [{file: 'article.pdf'}], decisions: ['skipExternalReview', 'sendToProduction']};
/** An article published from Production into `issue` (footnote sc). */
const publishedIn = (issue) => ({...READY, published: true, issue});

/** The password of every user of the S11 and S12 files. */
const ROLE_PASS = 'rolepass1';

/** Today on the server, in UTC (`YYYY-MM-DD`): the day of an import (footnote sc). */
const today = () => new Date().toISOString().slice(0, 10);

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u63${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/** A scratch journal's principal contact (footnote sc). */
const contact = (tag) => ({contactName: 'Pat Contact', contactEmail: mailOf(`${tag}pc`), country: 'CA'});

/** S7's journal ISSN: PubMed's format requires one (`Journal` holds `Issn`). */
const PUBMED_ISSN = '1234-5679';

/** Tick Axolotl on the PubMed "Export Articles" tab and read the file "Export Articles" downloads. */
async function exportPubMedArticle(page, pubmed) {
    await pubmed.list.box(AXOLOTL).check();
    return downloadFrom(page, () => pubmed.list.exportButton().click());
}

/** A DOAJ row's "Author; Title" (Fields). */
const doajRow = (title) => `Lovelace; ${title}`;
/** The titles of a DOAJ file's articles, in order. */
const doajTitles = (xml) => [...xml.matchAll(/<record>[\s\S]*?<title[^>]*>([^<]*)</g)].map((m) => xmlText(m[1]));
/** The notices shown on the page since its last landing (`recordToolNotices`), those already taken left out. */
const noticesShown = (page) => page.evaluate(() => /** @type {any} */ (window).__toolNotices);

/** The PubMed check's refusal of a file with no `PubDate` (Rule 32). */
const NO_PUBDATE =
    'Element Journal content does not follow the DTD, expecting (PublisherName , JournalTitle , Issn , Volume? , Issue? , PubDate), got (PublisherName JournalTitle Issn Volume Issue)';

/**
 * The "Validation errors:" page a refused PubMed export left for (Rules 31,
 * 32): off the tool (its address the export's, no tab strip), the refusal
 * line, and under "Invalid XML:" the file's text naming `title`.
 */
async function expectNoPubDatePage(page, pubmed, op, title) {
    await expect(page).toHaveURL(new RegExp(`/PubMedExportPlugin/${op}$`));
    await expect(pubmed.tabs()).toHaveCount(0);
    await expect(pubmed.heading()).toHaveCount(0);
    await expect(pubmed.validationErrorLines().filter({hasText: whole(NO_PUBDATE)})).toHaveCount(1);
    await expect(pubmed.invalidXmlHeading()).toBeVisible();
    await expect(pubmed.invalidXmlText()).toContainText('<!DOCTYPE ArticleSet');
    await expect(pubmed.invalidXmlText()).toContainText(`<ArticleTitle>${title}</ArticleTitle>`);
}

/** An XML text with its numeric character references read ("&#xA9;" as "©"). */
const xmlText = (text) => text.replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)));

/** The text of every `<field>` element of a PubMed file, in order. */
function pubMedField(xml, field) {
    return [...xml.matchAll(new RegExp(`<${field}>([^<]*)</${field}>`, 'g'))].map((m) => xmlText(m[1]));
}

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
 * Sign in through a journal's login form in a fresh browser (the form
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
 * a password reset for the journal's own manager, asked on the journal's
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

/**
 * Import `file` on a Native page: opened anew, or, with `again: false`, on
 * the "Import" tab of the open page, whose box keeps the last file ("Change
 * File"). Returns the new results tab's panel, its number checked.
 */
async function importFile(native, file, {again = true} = {}) {
    let before = 0;
    if (again) {
        await native.goto();
        await native.expectSelected('Import');
        await expect(native.uploadButton()).toBeVisible();
    } else {
        before = await native.tabsNamed(NATIVE.importResults).count();
        await native.openTab('Import');
        await expect(native.changeFileButton()).toBeVisible();
    }
    await native.upload(file);
    const panel = await native.pressImport();
    await expect(native.tabsNamed(NATIVE.importResults)).toHaveCount(before + 1);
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

/**
 * Delete a section's abbreviation (every locale) on a scratch journal: the
 * state an earlier version of the application left (S14, Rule 16b), which
 * no screen and no scenario key makes (footnote sc names a `db` fixture the
 * harness does not have). It runs through the app's own query builder in
 * the PHP CLI, on the fleet's config (PKP_CONFIG_FILE), so it holds on
 * every database the suites run on (PRINCIPLES D8). Returns the rows
 * deleted.
 */
function deleteSectionAbbrev(contextPath, abbrev) {
    const code = `
        define('INDEX_FILE_LOCATION', getcwd() . '/index.php');
        require 'lib/pkp/classes/cliTool/CommandLineTool.php';
        \\APP\\core\\Application::get();
        [$path, $abbrev] = json_decode($argv[1], true);
        $db = '\\Illuminate\\Support\\Facades\\DB';
        $journalId = $db::table('journals')->where('path', $path)->value('journal_id');
        $sectionId = $db::table('section_settings as s')
            ->join('sections as x', 'x.section_id', '=', 's.section_id')
            ->where('x.journal_id', $journalId)->where('s.setting_name', 'abbrev')->where('s.setting_value', $abbrev)
            ->value('s.section_id');
        echo $sectionId ? $db::table('section_settings')->where('section_id', $sectionId)->where('setting_name', 'abbrev')->delete() : 0;
    `;
    const out = execFileSync('php', ['-r', code, '--', JSON.stringify([contextPath, abbrev])], {
        cwd: process.env.PKP_APP_ROOT,
        env: process.env, // PKP_CONFIG_FILE points the CLI at the fleet's config
        encoding: 'utf8',
        timeout: 60_000,
    });
    return Number(out.trim().split('\n').pop());
}

/** A Dashboard's "Active submissions" view, once its list has answered. */
async function gotoActiveView(dashboard) {
    const answered = dashboard.page.waitForResponse((r) => r.request().method() === 'GET' && /\/api\/v1\/_submissions\?/.test(r.url()), {
        timeout: T,
    });
    await dashboard.gotoView('active');
    await answered;
}

/**
 * A refused import's results panel (Rules 11, 12a, 18a): "The process
 * failed…", "Errors occured:" (with "Generic Items" when `generic`) and
 * `line`, listed once.
 */
async function expectRefused(panel, line, {generic = false} = {}) {
    await expect(panel).toContainText(FAILED);
    const between = generic ? '\\s*Generic Items\\s*' : '[\\s\\S]*';
    await expect(panel).toHaveText(new RegExp(`${loose(FAILED)}\\s*Errors occured:${between}${loose(line)}`));
    await expect(resultLines(panel).filter({hasText: whole(line)})).toHaveCount(1);
}

/**
 * A journal's issues are `names` alone (S14): "Future Issues" lists them,
 * as a set, or "No Items"; "Back Issues" lists none.
 */
async function expectIssues(issues, names) {
    await issues.goto('Future Issues');
    if (names.length) {
        await expect.poll(async () => (await issues.names('Future Issues').allInnerTexts()).map((t) => t.trim()).sort(), {timeout: T}).toEqual([...names].sort());
    } else {
        await expect(issues.noItems('Future Issues')).toBeVisible();
        await expect(issues.rows('Future Issues')).toHaveCount(0);
    }
    await issues.showTab('Back Issues');
    await expect(issues.noItems('Back Issues')).toBeVisible();
    await expect(issues.rows('Back Issues')).toHaveCount(0);
}

/** The "Sections" table lists `titles` alone, as a set. */
async function expectSectionTitles(sections, titles) {
    await expect.poll(async () => (await sections.titleCells().allInnerTexts()).map((t) => t.trim()).sort(), {timeout: T}).toEqual([...titles].sort());
}

test.describe('Import & export', () => {
    test("S1: the Tools page, its list and a tool's page", async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(180_000);
        const tag = makeTag('s1', testInfo);
        const manager = `${tag}mg`;
        const editor = `${tag}ed`;
        await ojsApi.createContext({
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
        // (Purpose).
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
        await native.expectTabs(['Import', 'Export Articles', 'Export Issues']);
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
        await new NativeXmlPage(edPage, tag, NATIVE).expectTabs(['Import', 'Export Articles', 'Export Issues']);

        // "DOAJ Export Plugin" on the Plugins list: its box under
        // "Import/Export Plugins" ticked and greyed out, no DOAJ row under
        // "Generic Plugins", whose own rows are there; back on "Tools" the
        // list still has its line (Rules 3, 33; Settings bullet 2).
        const plugins = new WebsitePluginsPage(page, tag);
        await plugins.goto();
        const exporters = plugins.list.categoryRows('Import/Export Plugins');
        const doajRow = exporters.filter({hasText: 'DOAJ Export Plugin'});
        await expect(doajRow).toHaveCount(1);
        await expect(doajRow.locator('input[type=checkbox]')).toBeChecked();
        await expect(doajRow.locator('input[type=checkbox]')).toBeDisabled();
        const generic = plugins.list.categoryRows('Generic Plugins');
        await expect(generic.first()).toBeVisible();
        await expect(generic.filter({hasText: /DOAJ/i})).toHaveCount(0);
        await sideMenuEntry(page, 'Tools').click();
        await tools.expectLoaded();
        await expect(tools.line('DOAJ Export Plugin')).toBeVisible();
        await tools.expectLineSet(TOOL_LINES);
    });

    test('S2: roles kept off the Tools page', async ({browser, baseURL, asUser}) => {
        test.setTimeout(180_000);
        const toolsUrl = `/index.php/${JOURNAL}/management/tools`;
        const nativeUrl = `/index.php/${JOURNAL}/management/importexport/plugin/NativeImportExportPlugin`;

        // The Section Editor: no "Tools" in the side menu (its other entries
        // on screen); both addresses answer the access-denied page (Actors
        // rows 1–2).
        const ana = await pageAs(asUser, 'sectioneditor.ana');
        await ana.goto(`/index.php/${JOURNAL}/user/profile`);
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

        // Control: the Journal Manager opens both (Actors rows 1–2).
        const maya = await pageAs(asUser, 'manager.maya');
        const tools = new ToolsPage(maya, JOURNAL);
        await tools.goto();
        await expect(tools.tab('Import/Export')).toHaveAttribute('aria-selected', 'true');
        await expect(tools.line('Native XML Plugin')).toBeVisible();
        const native = new NativeXmlPage(maya, JOURNAL, NATIVE);
        await native.goto();
        await native.expectSelected('Import');
    });

    test('S3: exporting submissions', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s3', testInfo);
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        await ojsApi.createContext({
            tag,
            context: contact(tag),
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
            issues: [
                {...PUBLISHED_ISSUE, published: true},
                {volume: 1, number: 2, year: 2026},
            ],
        });
        const okapi = await ojsApi.createSubmission({tag: `${tag}ok`, context: tag, submitter: ada, title: OKAPI});
        const quokka = await ojsApi.createSubmission({
            tag: `${tag}qu`,
            context: tag,
            submitter: ada,
            title: QUOKKA,
            decisions: ['sendExternalReview'],
            reviewRounds: [{files: [{file: 'article.pdf'}]}],
        });
        const reviewFile = (quokka.files || []).find((f) => f.reviewRoundId);
        expect(reviewFile, 'the seeded file under "Files for Review"').toBeTruthy();
        await ojsApi.createSubmission({tag: `${tag}ax`, context: tag, submitter: ada, title: AXOLOTL, ...publishedIn(PUBLISHED_ISSUE)});
        const page = await pageAs(asUser, manager);
        const prompts = new PagePrompts(page);
        // The revision, uploaded under the round's "Revisions Uploaded" (no
        // scenario key makes one, footnote sc); the row names its number.
        const round = new ReviewWorkflowPage(page, tag);
        await round.gotoEditorial(quokka.submissionId);
        await round.uploadRevision(inMemoryFile('revised.txt'));
        const revisionRow = round.panelRow('Revisions Uploaded', 'revised.txt');
        const revisionNumber = Number(((await revisionRow.innerText()).match(/\d+/) || [])[0]);
        expect(revisionNumber, 'the number of the revision').toBeGreaterThan(reviewFile.submissionFileId);
        const native = new NativeXmlPage(page, tag, NATIVE);
        const list = native.list;

        // The export tab: the list titled "Articles" with its search box and
        // "Filters"; three lines, each a box, the title and "View"; "Select
        // All" and "Export Articles" under it (Rule 14; Fields). No ONIX
        // reminder on a journal (Rule 19).
        await native.goto();
        await native.openExportTab();
        await expect(list.title()).toHaveText('Articles');
        await expect(list.searchBox()).toBeVisible();
        await expect(list.filtersButton()).toBeVisible();
        await list.expectTitles([OKAPI, QUOKKA, AXOLOTL]);
        for (const title of [OKAPI, QUOKKA, AXOLOTL]) {
            await expect(list.box(title), title).not.toBeChecked();
            await expect(list.viewLink(title), title).toBeVisible();
        }
        await expect(list.selectButton()).toHaveText('Select All');
        await expect(list.exportButton()).toBeVisible();
        await expect(list.panel.getByText(ONIX_REMINDER)).toHaveCount(0);

        // "Select All": every line ticked, "Select None"; pressed, every line
        // unticked (Rule 15).
        await list.selectButton().click();
        for (const title of [OKAPI, QUOKKA, AXOLOTL]) await expect(list.box(title), title).toBeChecked();
        await expect(list.selectButton()).toHaveText('Select None');
        await list.selectButton().click();
        for (const title of [OKAPI, QUOKKA, AXOLOTL]) await expect(list.box(title), title).not.toBeChecked();
        await expect(list.selectButton()).toHaveText('Select All');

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
        // downloads again; that one closed too, "Export Issues" shows (Rules
        // 15, 17; Fields).
        await native.openExportTab();
        await list.selectButton().click();
        await expect(list.selectButton()).toHaveText('Select None');
        await list.selectButton().click();
        for (const title of [OKAPI, QUOKKA, AXOLOTL]) await expect(list.box(title), title).not.toBeChecked();
        await list.box(OKAPI).check();
        await list.pressExport(native);
        await expect(native.tabsNamed('Export Submissions Results')).toHaveCount(2);
        await native.closeResultsTab('Export Submissions Results');
        await native.expectTabs(['Import', 'Export Articles', 'Export Issues', 'Export Submissions Results']);
        await native.expectSelected('Export Submissions Results');
        const again = native.visiblePanel();
        await expect(native.downloadButton(again)).toBeVisible();
        expect((await native.download(again)).name).toMatch(/\.xml$/);
        await native.closeResultsTab('Export Submissions Results');
        await native.expectTabs(['Import', 'Export Articles', 'Export Issues']);
        await native.expectSelected('Export Issues');

        // "Export Issues": both issues, 1 item and 0; the published one
        // exported with its article (Rule 18; Fields).
        const issues = native.issues;
        await issues.expectLoaded();
        await expect(issues.columns()).toHaveText(['Select', 'Issue', 'Items']);
        await expect(issues.rows()).toHaveCount(2);
        await expect(issues.itemsCell(ISSUE_1)).toHaveText(/^\s*1\s*$/);
        await expect(issues.itemsCell(ISSUE_2)).toHaveText(/^\s*0\s*$/);
        await issues.box(ISSUE_1).check();
        const issueResults = await issues.pressExport(native);
        await expect(issueResults).toContainText(EXPORTED);
        const issueFile = await native.download(issueResults);
        expect(issueFile.name).toMatch(/\.xml$/);
        expect(issueFile.text).toMatch(/<issues?[\s>]/);
        expect(issueFile.text).toContain('<volume>1</volume>');
        expect(issueFile.text).toContain(AXOLOTL);

        // The files of a review round: "Select All", "Select None", "Quokka
        // survey" ticked and exported: the sentence, then "Warnings
        // encountered:", "Submission" and two skipped-file lines, one naming
        // the file under "Files for Review", one the revision; the file still
        // downloads (Rules 15, 16a).
        await native.openExportTab();
        await list.selectButton().click();
        await expect(list.selectButton()).toHaveText('Select None');
        await list.selectButton().click();
        for (const title of [OKAPI, QUOKKA, AXOLOTL]) await expect(list.box(title), title).not.toBeChecked();
        await list.box(QUOKKA).check();
        const reviewResults = await list.pressExport(native);
        await expect(native.tabsNamed('Export Submissions Results')).toHaveCount(1);
        await expect(reviewResults).toContainText(EXPORTED);
        await expect(reviewResults).toHaveText(new RegExp(`${loose(EXPORTED)}[\\s\\S]*Warnings encountered:\\s*Submission\\s*The submission file`));
        await expect(resultLines(reviewResults).filter({hasText: /was skipped because/})).toHaveCount(2);
        for (const number of [reviewFile.submissionFileId, revisionNumber]) {
            await expect(resultLines(reviewResults).filter({hasText: whole(SKIPPED_FILE(number))}), `file ${number}`).toHaveCount(1);
        }
        const reviewExport = await native.download(reviewResults);
        expect(reviewExport.name).toMatch(/\.xml$/);
        expect(reviewExport.text).toContain(QUOKKA);

        // "Filters": the panel's groups and buttons, one line per section;
        // the days slider at 30, greyed out until "+" and again after it is
        // pressed once more (Fields).
        await native.openExportTab();
        await list.openFilters();
        await expect(list.sidebarHeadings()).toHaveText(['Stages', 'Activity', 'Sections']);
        for (const stage of ['Submission', 'Review', 'Copyediting', 'Production']) {
            await expect(list.filterButton(stage), stage).toBeVisible();
        }
        await expect(list.filterButton('Articles')).toBeVisible();
        await expect(list.activitySlider()).toHaveValue('30');
        await expect(list.activitySlider()).toBeDisabled();
        await list.pressActivityFilter(list.addActivityFilterButton());
        await expect(list.activitySlider()).toBeEnabled();
        await list.pressActivityFilter(list.clearActivityFilterButton());
        await expect(list.activitySlider()).toBeDisabled();

        // The stages: "Review", then "Submission" and "Production" too, the
        // published article listed with the last (Rule 14a).
        await list.expectTitles([OKAPI, QUOKKA, AXOLOTL]);
        await list.pressFilter('Review');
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
        await list.expectTitles([OKAPI, QUOKKA, AXOLOTL]);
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

    test('S4: importing submissions from another journal', async ({browser, baseURL, asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s4', testInfo);
        const a = `${tag}a`;
        const b = `${tag}b`;
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        const journal = {metadata: {dataAvailability: 'request'}, issues: [{...ISSUE_7, published: true}]};
        await ojsApi.createContext({
            tag: a,
            context: contact(a),
            ...journal,
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
        });
        await ojsApi.createContext({tag: b, context: contact(b), ...journal, users: [{username: manager, roles: ['manager']}]});
        // The submitter's contributor record carries no Country: the
        // throwaway account has none (footnote sc).
        const okapi = await ojsApi.createSubmission({tag: `${a}ok`, context: a, submitter: ada, title: OKAPI, files: [{file: 'article.pdf'}]});
        const puffin = await ojsApi.createSubmission({tag: `${a}pf`, context: a, submitter: ada, title: PUFFIN});
        const egret = await ojsApi.createSubmission({
            tag: `${a}eg`,
            context: a,
            submitter: ada,
            title: EGRET,
            ...publishedIn(ISSUE_7),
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
        const contributors = new ContributorsPanel(side);
        const ben = {given: 'Ben', family: 'Okafor', email: mailOf(`${tag}ben`), country: 'Canada'};
        const BEN_URL = 'https://example.org/ben';
        const BIOGRAPHY = 'contributor-biography-control-en';
        let form = await contributors.openAdd();
        await contributors.fillPerson(form, ben);
        await contributors.pickRole(form, 'Translator');
        await contributors.fillUrl(form, BEN_URL);
        await screenA.setRichText(BIOGRAPHY, '<p>Counts puffins.</p>');
        await contributors.saveContributor(form);
        await expect(contributors.row('Ben Okafor')).toBeVisible();

        // A's file: "Okapi field notes" exported and downloaded (Rule 16).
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
        const issueFile = write('okapi-issue-99.xml', nativeWithIssue(exported.text, {volume: 99, number: 9, year: 2099}));
        const wombatFile = write('wombat-unknown-element.xml', nativeWithUnknownElement(exported.text, {element: 'article', from: OKAPI, to: WOMBAT}));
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

        // "Import": "Import Results" with the success text and the item's
        // line; no line names its contributor or the missing Country, the
        // item's line their control in the same panel (Rules 9, 10, 12). The
        // other lines are left unread (A8).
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
        form = await contributors.openEdit('Ben Okafor');
        await expect(contributors.roleRadio(form, 'Translator')).toBeChecked();
        await expect(contributors.control(form, 'givenName-en')).toHaveValue(ben.given);
        await expect(contributors.control(form, 'familyName-en')).toHaveValue(ben.family);
        await expect(contributors.control(form, 'email')).toHaveValue(ben.email);
        await expect(contributors.control(form, 'country').locator('option:checked')).toHaveText(ben.country);
        await expect(contributors.control(form, 'url')).toHaveValue(BEN_URL);
        expect(await copy.richTextContent(BIOGRAPHY)).toBe('<p>Counts puffins.</p>');
        await contributors.closePanel(form);

        // A published submission's copy: "Egret count" under "Published" in
        // B, and on B's public site, its author's iD "(unauthenticated)"; A's
        // page shows the iD without that word (Rules 10, 20c).
        const egretFile = write('egret-from-a.xml', (await exportAlone(nativeA, EGRET)).text);
        const egretNumber = await importedNumber(await importFile(nativeB, egretFile), EGRET);
        await dashB.gotoView('published');
        await expect(dashB.row(EGRET)).toHaveCount(1, {timeout: T});
        const visitor = await freshPage(browser, baseURL);
        const orcid = visitor.locator('.authors .orcid');
        await visitor.goto(`/index.php/${b}/issue/current`);
        await visitor.getByRole('link', {name: EGRET, exact: true}).click();
        await expect(visitor).toHaveURL(new RegExp(`/${b}/(en/)?article/view/${egretNumber}$`));
        await expect(visitor.getByRole('heading', {name: EGRET, exact: true, level: 1})).toBeVisible();
        await expect(orcid).toHaveCount(1);
        await expect(orcid).toContainText(ORCID);
        await expect(orcid).toContainText('(unauthenticated)');
        await visitor.goto(`/index.php/${a}/article/view/${egret.submissionId}`);
        await expect(orcid).toHaveCount(1);
        await expect(orcid).toContainText(ORCID);
        await expect(orcid).not.toContainText('unauthenticated');
        await visitor.context().close();

        // An issue B already has {OJS}: A's issue imported: the success text,
        // then "Warnings encountered:", "Issue" and the line; B's list has the
        // issue once, now with 2 items (Rules 12, 18).
        await nativeA.goto();
        await nativeA.openIssuesTab();
        await nativeA.issues.box(ISSUE_7_NAME).check();
        const issueExported = await nativeA.issues.pressExport(nativeA);
        const issue7File = write('issue-7-from-a.xml', (await nativeA.download(issueExported)).text);
        const issueKnown = await importFile(nativeB, issue7File);
        await expect(issueKnown).toContainText(IMPORTED);
        await expect(issueKnown).toHaveText(/Warnings encountered:\s*Issue\s*Existing issue with id \d+/);
        await expect(
            resultLines(issueKnown).filter({
                hasText: /^\s*Existing\s+issue\s+with\s+id\s+\d+\s+matches\s+the\s+given\s+issue\s+identification\s+"[\s\S]*<volume>7<\/volume>\s*<number>1<\/number>\s*<year>2026<\/year>[\s\S]*"\.\s+This\s+issue\s+will\s+not\s+be\s+modified,\s+but\s+articles\s+will\s+be\s+added\.\s*$/,
            })
        ).toHaveCount(1);
        await nativeB.goto();
        await nativeB.openIssuesTab();
        await expect(nativeB.issues.rows()).toHaveCount(1);
        await expect(nativeB.issues.itemsCell(ISSUE_7_NAME)).toHaveText(/^\s*2\s*$/);

        // An unknown issue {OJS}: the success text and the issue line; B
        // gains an unpublished issue 99/9/2099 (Rule 12).
        const issueResults = await importFile(nativeB, issueFile);
        await expect(issueResults).toContainText(IMPORTED);
        await expect(
            resultLines(issueResults).filter({
                hasText: /^\s*None\s+or\s+more\s+than\s+one\s+issue\s+matches\s+the\s+given\s+issue\s+identification\s+"[\s\S]*<volume>99<\/volume>\s*<number>9<\/number>\s*<year>2099<\/year>[\s\S]*"\.\s*$/,
            })
        ).toHaveCount(1);
        const issuesB = new IssuesAdmin(side, b);
        await issuesB.goto('Future Issues');
        await expect(issuesB.issueRow('Future Issues', 'Vol. 99 No. 9 (2099)')).toHaveCount(1);

        // A file that does not match the format: "The process failed…", then
        // "Errors occured:" and "Validation errors:", each with lines; no
        // "Wombat notes" on B's Dashboard (Rule 11).
        const failed = await importFile(nativeB, wombatFile);
        await expect(failed).toContainText(FAILED);
        await expect(failed).toHaveText(/The process failed\. Check below for errors\/warnings\.\s*Errors occured:\s*\S[\s\S]*Validation errors:\s*\S/);
        await expect(failed.locator('h2').filter({hasText: /^\s*Validation errors:\s*$/}).locator('+ ul > li').first()).toBeVisible();
        await dashB.gotoView('active');
        await dashB.typeSearch('Okapi');
        await expect(dashB.row(OKAPI).first()).toBeVisible();
        await dashB.typeSearch('Wombat');
        await expect(dashB.noItemsRow()).toHaveCount(1, {timeout: T});

        // A contributor role B lacks: "The process failed…", under "Errors
        // occured:" the two lines; no "Lemur notes" on B's Dashboard (Rules
        // 11, 12c).
        const roleless = await importFile(nativeB, lemurFile);
        await expect(roleless).toContainText(FAILED);
        await expect(roleless).toHaveText(/Errors occured:[\s\S]*Process failed to parse authors/);
        await expect(roleless).toHaveText(
            /The import file includes an author '[^']*(Lena|Moss)[^']*', with the user group 'Quokka Wrangler'\. There is no user group defined in the destination installation with a user group with this name\./
        );
        await dashB.gotoView('active');
        await dashB.typeSearch('Okapi');
        await expect(dashB.row(OKAPI).first()).toBeVisible();
        await dashB.typeSearch('Lemur');
        await expect(dashB.noItemsRow()).toHaveCount(1, {timeout: T});

        // A contributor with no email: imported, no line naming Kea Moana
        // (other lines name the submission's title and are left unread, A8);
        // the copy's form refuses "Save" with its email box empty and takes
        // it once an email is typed (Rule 12b).
        const keaResults = await importFile(nativeB, keaFile);
        const keaNumber = await importedNumber(keaResults, KEA);
        await expect(resultLines(keaResults).filter({hasText: /Moana|author Kea\b|e-?mail/i})).toHaveCount(0);
        await openPublication(copy, keaNumber, 'Contributors');
        form = await contributors.openEdit('Kea Moana');
        await expect(contributors.control(form, 'email')).toHaveValue('');
        await contributors.saveRefused(
            form,
            contributors.fieldError(contributors.fieldByName(form, 'email')).filter({hasText: 'This field is required.'})
        );
        await contributors.fillPerson(form, {email: mailOf(`${tag}kea`)});
        await contributors.saveContributor(form);
        form = await contributors.openEdit('Kea Moana');
        await expect(contributors.control(form, 'email')).toHaveValue(mailOf(`${tag}kea`));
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

    test('S5: importing users', async ({browser, baseURL, asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s5', testInfo);
        const manager = `${tag}mg`;
        const kiwi = `${tag}kiwi`;
        const pipit = `${tag}pipit`;
        const nova = `${tag}nova`;
        const wren = `${tag}wren`;
        const tui = `${tag}tui`;
        const kiwiOther = `${tag}kiwi.other@mail.test`;
        await ojsApi.createContext({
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
        // paragraphs, the "File" box and "Import Users" (Rule 21; Fields).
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
        await expect(firstResults).toHaveText(new RegExp(`^\\s*${USERS_IMPORTED.replace(/[.]/g, '\\.')}\\s*$`));

        // nova: "Copyeditor", "Reader" and "Field Keeper" and no other (Rules
        // 23, 24).
        const list = new UsersListPage(side, tag);
        await list.goto();
        await expect(list.row(mailOf(nova))).toHaveCount(1);
        expect((await list.cellLines(list.rolesCell(list.row(mailOf(nova))))).sort()).toEqual(['Copyeditor', 'Field Keeper', 'Reader']);

        // The role the file defines: the "Roles" list has "Field Keeper" and
        // no "Quokka Wrangler" (Rule 24).
        const roles = new RolesTab(side, tag, {stages: ['Submission', 'Review', 'Copyediting', 'Production']});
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
        await users.goto();
        await expect(users.uploadButton()).toBeVisible();
        await users.upload(second);
        const secondResults = await users.pressImport();
        await expect(users.tabsNamed('Results')).toHaveCount(1);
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

        // The email: "Journal Registration" to wren, from the Journal
        // Manager, replying to the principal contact, with the new password
        // (Actors row 4; Rule 25; Side effects bullet 2).
        const message = await pkpMail.find({to: mailOf(wren), subject: 'Journal Registration'});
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

    test('S6: moving users from one journal to another', async ({browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s6', testInfo);
        const a = `${tag}a`;
        const b = `${tag}b`;
        const manager = `${tag}mg`;
        const moss = `${tag}moss`;
        const fern = `${tag}fern`;
        const lichen = `${tag}lichen`;
        await ojsApi.createContext({
            tag: a,
            context: contact(a),
            users: [
                {...user(fern, 'Fern', 'Author', ['author']), masthead: {author: false}},
                {...user(lichen, 'Lichen', 'Author', ['author']), disabled: true},
                user(manager, 'Mona', 'Manager', ['manager']),
            ],
        });
        // The manager's role in B must start in a later second than in A: equal
        // start dates read as "already imported" and the overlap line of
        // pkp/pkp-lib#13412 would not come (claim check S01, 2026-10-01).
        await new Promise((r) => setTimeout(r, 1100));
        await ojsApi.createContext({tag: b, context: contact(b), users: [{username: manager, roles: ['manager']}]});
        const page = await signInByForm(browser, baseURL, a, manager);
        const users = new UsersXmlPage(page, a);

        // moss, a Copyeditor of A since 1 January 2020, made by a users
        // import on A's own "Import Users", since no `users[]` key gives a
        // current role a past start or a biography (footnote sc).
        const mossFile = testInfo.outputPath('moss-into-a.xml');
        fs.writeFileSync(
            mossFile,
            usersXmlFile([
                {givenName: 'Moss', familyName: 'Copyeditor', email: mailOf(moss), username: moss, password: {plain: `${moss}${moss}`}, roles: [{name: 'Copyeditor', start: '2020-01-01'}], biography: 'Studies bryophytes.'},
            ])
        );
        await users.goto();
        await users.upload(mossFile);
        await expect(await users.pressImport()).toHaveText(whole(USERS_IMPORTED));
        // Every account signs in once through the login form (footnote sc).
        for (const who of [moss, fern]) {
            const once = await signInByForm(browser, baseURL, a, who);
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
            otherLines: [ROLE_HELD(manager, 'Journal manager')],
        });

        // B's users: moss Copyeditor, fern Author (Rules 23, 28).
        const listB = new UsersListPage(page, b);
        await listB.goto();
        expect(await listB.cellLines(listB.rolesCell(listB.row(mailOf(moss))))).toEqual(['Copyeditor']);
        expect(await listB.cellLines(listB.rolesCell(listB.row(mailOf(fern))))).toEqual(['Author']);

        // The start date and the masthead choice: "Edit" on moss's row, its
        // "Copyeditor" from 2020-01-01; on fern's, "Author" "Does not appear
        // on the masthead" (Rules 24a, 24b, 28).
        const rolesB = new UserRolesPage(page);
        await rolesB.openFrom(listB, mailOf(moss));
        await rolesB.expectRole('Copyeditor', [{start: '2020-01-01'}]);
        await listB.goto();
        await rolesB.openFrom(listB, mailOf(fern));
        await rolesB.expectRole('Author', [{masthead: 'Does not appear on the masthead', choice: true}]);

        // moss signs in to B with its password from A (footnote sc; Rule 23).
        const mossB = await signInByForm(browser, baseURL, b, moss);
        await expect(mossB).not.toHaveURL(/\/login/);
        await mossB.context().close();

        // Control: no email to moss or fern (Rule 28).
        await expectNoMailBesidesControl(browser, baseURL, pkpMail, b, manager, [moss, fern]);
    });

    test('S7: PubMed: the NLM title and the lists', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        const name = `Shore Notes ${tag}`;
        await ojsApi.createContext({
            tag,
            context: {
                ...contact(tag),
                name: {en: name, fr_CA: `Notes du rivage ${tag}`},
                acronym: {en: 'SN', fr_CA: 'SN'},
                supportedLocales: ['en', 'fr_CA'],
                supportedSubmissionLocales: ['en', 'fr_CA'],
            },
            // PubMed's format requires an ISSN; seeded before the publish, which stamps it.
            onlineIssn: PUBMED_ISSN,
            requireAuthorCompetingInterests: true,
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
            issues: [{...PUBLISHED_ISSUE, published: true}, UNPUBLISHED_ISSUE],
        });
        const axolotl = await ojsApi.createSubmission({
            tag: `${tag}ax`,
            context: tag,
            submitter: ada,
            title: AXOLOTL,
            ...READY,
            copyrightHolder: 'Example Society',
            copyrightYear: 2025,
            author: {competingInterests: 'Fees from <strong>Acme Foods</strong>.'},
        });
        await ojsApi.createSubmission({
            tag: `${tag}hu`,
            context: tag,
            submitter: ada,
            locale: 'fr_CA',
            title: {fr_CA: HUARD},
            abstract: {fr_CA: 'Un chant.'},
            ...publishedIn(PUBLISHED_ISSUE),
            copyrightHolder: {fr_CA: 'Société Exemple'},
            copyrightYear: 2025,
            author: {competingInterests: {fr_CA: 'Aucun.'}},
        });
        await ojsApi.createSubmission({tag: `${tag}ok`, context: tag, submitter: ada, title: OKAPI, author: {competingInterests: 'None.'}});
        const page = await pageAs(asUser, manager);
        const prompts = new PagePrompts(page);

        // Ben Okafor with his statement and Chen Wu without one, added on the
        // contributor form, which has the box while the journal asks for a
        // statement and then requires it: the requirement is taken off
        // between the two (footnote sc). Then published on screen.
        const screen = new PublicationScreen(page, tag);
        const contributors = new ContributorsPanel(page);
        await openPublication(screen, axolotl.submissionId, 'Contributors');
        const form = await contributors.openAdd();
        await contributors.fillPerson(form, {given: 'Ben', family: 'Okafor', email: mailOf(`${tag}bo`), country: 'Canada'});
        await contributors.pickRole(form, 'Author');
        await screen.setRichText('contributor-competingInterests-control-en', '<p>Adviser to Bay Seafoods.</p>');
        await contributors.saveContributor(form);
        await new MetadataSettings(page, tag).set({
            'Require submitting Authors to file a Competing Interest (CI) statement with their submission.': false,
        });
        await openPublication(screen, axolotl.submissionId, 'Contributors');
        await expect(contributors.row('Ben Okafor')).toBeVisible();
        await contributors.addContributor({given: 'Chen', family: 'Wu', email: mailOf(`${tag}cw`), country: 'Canada', role: 'Author'});
        await screen.openIssuePage();
        await screen.publishInto(ISSUE_1);
        const pubmed = new PubMedPage(page, tag);

        // The page: "Settings" (open), "Export Articles", "Export Issues" (Rule 29).
        await pubmed.goto();
        await pubmed.expectTabs(['Settings', 'Export Articles', 'Export Issues']);
        await pubmed.expectSelected('Settings');

        // "NLM Title Abbreviation": empty, under its help and the NLM
        // Catalog link (Rule 30; Fields).
        await pubmed.expectSettingsLoaded();
        await expect(pubmed.nlmBox()).toHaveValue('');
        await expect(pubmed.nlmHelp()).toBeVisible();
        await expect(pubmed.nlmCatalogLink()).toHaveAttribute('href', /nlmcatalog/);

        // An unsaved change: "Export Articles" asks, "Cancel" keeps
        // "Settings" open; "Tools" makes the browser ask, and staying keeps
        // the words typed; "Save" shows its notice (Rules 30, 35a).
        await pubmed.nlmBox().click();
        await pubmed.nlmBox().pressSequentially('J Pub Knowl');
        const asked = prompts.count();
        prompts.dismissNext();
        await pubmed.tab('Export Articles').getByRole('link', {name: 'Export Articles', exact: true}).click();
        await prompts.expectLast(asked + 1, {type: 'confirm', message: FORM_CHANGED});
        await pubmed.expectSelected('Settings');
        await expect(pubmed.nlmBox()).toHaveValue('J Pub Knowl');
        prompts.dismissNext();
        await sideMenuEntry(page, 'Tools').click();
        await prompts.expectLast(asked + 2, {type: 'beforeunload'});
        await expect(page).toHaveURL(/\/PubMedExportPlugin/);
        await expect(pubmed.nlmBox()).toHaveValue('J Pub Knowl');
        await pubmed.save();
        await expectToolNotice(page, SAVED);

        // "Export Articles": the three articles; "Select All" / "Select
        // None"; Axolotl exported under the saved abbreviation (Rules 15, 30,
        // 31).
        await pubmed.openExportTab();
        const list = pubmed.list;
        const all = [AXOLOTL, HUARD, OKAPI];
        await list.expectTitles(all);
        await list.selectButton().click();
        for (const title of all) await expect(list.box(title), title).toBeChecked();
        await expect(list.selectButton()).toHaveText('Select None');
        await list.selectButton().click();
        for (const title of all) await expect(list.box(title), title).not.toBeChecked();
        await expect(list.exportButton()).toBeVisible();
        const articles = await exportPubMedArticle(page, pubmed);
        expect(articles.name).toMatch(/^pubmed-\d{8}-\d{6}-articles-\d+\.xml$/);
        expect(pubMedField(articles.text, 'ArticleTitle')).toEqual([AXOLOTL]);
        expect(articles.text).not.toContain(HUARD);
        expect(pubMedField(articles.text, 'JournalTitle')).toEqual(['J Pub Knowl']);
        expect(pubMedField(articles.text, 'Issn')).toEqual([PUBMED_ISSN]);

        // The same file's copyright line (Rule 31a).
        expect(pubMedField(articles.text, 'CopyrightInformation')).toEqual(['Copyright (c) 2025 Example Society']);

        // Its one "CoiStatement": Ada's and Ben's statements as plain text,
        // a line each; Chen Wu, an author of the file, not named (Rule 31a).
        expect(pubMedField(articles.text, 'LastName')).toEqual(['Lovelace', 'Okafor', 'Wu']);
        const statements = pubMedField(articles.text, 'CoiStatement');
        expect(statements).toHaveLength(1);
        expect(statements[0].split('\n')).toEqual(['Ada Lovelace: Fees from Acme Foods.', 'Ben Okafor: Adviser to Bay Seafoods.']);

        // The French article, ticked alone: its copyright line (Rule 31a).
        await list.box(AXOLOTL).uncheck();
        await list.box(HUARD).check();
        const french = await downloadFrom(page, () => list.exportButton().click());
        expect(french.text).toContain(HUARD);
        expect(french.text).not.toContain(AXOLOTL);
        expect(pubMedField(french.text, 'CopyrightInformation')).toEqual(['© Société Exemple 2025']);

        // "Export Issues": both issues, 2 items and 0; the published one
        // exported holds both articles (Rules 18, 32).
        await pubmed.openIssuesTab();
        await expect(pubmed.issues.columns()).toHaveText(['Select', 'Issue', 'Items']);
        await expect(pubmed.issues.rows()).toHaveCount(2);
        await expect(pubmed.issues.itemsCell(ISSUE_1)).toHaveText(/^\s*2\s*$/);
        await expect(pubmed.issues.itemsCell(ISSUE_2)).toHaveText(/^\s*0\s*$/);
        await expect(pubmed.issues.exportButton()).toBeVisible();
        await pubmed.issues.box(ISSUE_1).check();
        const issues = await downloadFrom(page, () => pubmed.issues.exportButton().click());
        expect(issues.name).toMatch(/^pubmed-\d{8}-\d{6}-issues-\d+\.xml$/);
        expect(issues.text).toContain(AXOLOTL);
        expect(issues.text).toContain(HUARD);

        // Reloaded: the page opens on "Settings" with the saved
        // abbreviation (Rule 30).
        await page.reload();
        await pubmed.expectLoaded();
        await pubmed.expectSelected('Settings');
        await pubmed.expectSettingsLoaded();
        await expect(pubmed.nlmBox()).toHaveValue('J Pub Knowl');

        // Control: the abbreviation saved empty, the file names the journal
        // by its name (Settings bullet 6).
        await pubmed.nlmBox().fill('');
        await pubmed.save();
        await expectToolNotice(page, SAVED);
        await pubmed.openExportTab();
        const unnamed = await exportPubMedArticle(page, pubmed);
        expect(pubMedField(unnamed.text, 'JournalTitle')).toEqual([name]);
    });

    test('S8: DOAJ: exporting and marking articles', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s8', testInfo);
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        await ojsApi.createContext({
            tag,
            context: contact(tag),
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
            issues: [{...PUBLISHED_ISSUE, published: true}],
        });
        const okapi = await ojsApi.createSubmission({tag: `${tag}ok`, context: tag, submitter: ada, title: OKAPI_CENSUS, ...publishedIn(PUBLISHED_ISSUE)});
        const axolotl = await ojsApi.createSubmission({tag: `${tag}ax`, context: tag, submitter: ada, title: AXOLOTL, ...publishedIn(PUBLISHED_ISSUE)});
        const heron = await ojsApi.createSubmission({tag: `${tag}he`, context: tag, submitter: ada, title: 'Heron wading depth', ...READY});
        await ojsApi.createSubmission({tag: `${tag}qu`, context: tag, submitter: ada, title: QUOKKA});
        const page = await pageAs(asUser, manager);
        const screen = new PublicationScreen(page, tag);

        // "Heron wading depth": its "Prefix" typed, Ben Okafor added,
        // published, all on screen; Upper Sorbian added to the journal's
        // submission languages on screen, then "Ptači spěw" seeded in it
        // (footnote sc).
        await openPublication(screen, heron.submissionId, 'Title & Abstract');
        await screen.prefix().fill('The');
        await screen.saveForm();
        await screen.selectPage('Contributors');
        await new ContributorsPanel(page).addContributor({given: 'Ben', family: 'Okafor', email: mailOf(`${tag}bo`), country: 'Canada', role: 'Author'});
        await screen.openIssuePage();
        await screen.publishInto(ISSUE_1);
        const languages = new JournalLanguagesTab(page, tag);
        await languages.goto();
        const addLanguages = await languages.openAddRemove();
        await addLanguages.box('hsb').check();
        await addLanguages.save();
        const sorbianBoxes = languages.submission.row('hsb').locator('input[type=checkbox]');
        for (const column of await sorbianBoxes.evaluateAll((boxes) => boxes.filter((b) => !(/** @type {HTMLInputElement} */ (b).checked)).map((b) => (b.id.match(/^select-cell-hsb-([A-Za-z]+)/) || [])[1]))) {
            await languages.pressSubmission('hsb', column);
        }
        const PTACI = 'Ptači spěw';
        // No file: the "Files" panel takes none in a language the application
        // is not installed in.
        const ptaci = await ojsApi.createSubmission({
            tag: `${tag}pt`,
            context: tag,
            submitter: ada,
            locale: 'hsb',
            title: {hsb: PTACI},
            abstract: {hsb: 'Ptači spěw rano.'},
            published: true,
            issue: PUBLISHED_ISSUE,
        });

        const doaj = new DoajPage(page, tag);
        const downloads = recordDownloads(page);
        const okapiRow = doajRow(OKAPI_CENSUS);
        const axolotlRow = doajRow(AXOLOTL);
        const ptaciRow = doajRow(PTACI);
        const HERON_TITLE = 'The Heron wading depth';
        const heronRow = `Lovelace et al.; ${HERON_TITLE}`;
        const rows = [okapiRow, axolotlRow, heronRow, ptaciRow];
        /** Tick these rows and no other. */
        const tickOnly = async (...wanted) => {
            for (const row of rows) await doaj.rowBox(row).setChecked(wanted.includes(row));
        };
        const expectStatuses = async (wanted) => {
            for (const row of rows) await expect(doaj.status(row), row).toHaveText(wanted[row] || 'Not Deposited');
        };

        // The page: heading, trail, "Settings" (open) and "Articles" (Rules 4, 34).
        await doaj.goto();
        await expect(doaj.trail()).toHaveText(/^\s*Tools\s*\/\s*DOAJ Export Plugin\s*$/);
        await doaj.expectTabs(['Settings', 'Articles']);
        await doaj.expectSelected('Settings');

        // The Settings tab (Rules 35, 43; Fields).
        await doaj.expectSettingsLoaded();
        await expect(doaj.contactLink()).toBeVisible();
        await expect(doaj.settingsPanel.getByText(DOAJ_KEY_HELP, {exact: true})).toBeVisible();
        await expect(doaj.apiKeyBox()).toHaveValue('');
        await expect(doaj.settingsPanel.getByText(DOAJ_KEY_NOTE, {exact: false})).toBeVisible();
        await expect(doaj.autoBox()).toHaveAccessibleName(DOAJ_AUTO);
        await expect(doaj.autoBox()).not.toBeChecked();

        // The Articles tab: title, "Search", columns, the four published rows
        // and no "Quokka survey", the count line, the validation box ticked,
        // "Export" and "Mark registered", no "Register" (Rules 36–38, 40).
        await doaj.openListTab();
        await expect(doaj.gridTitle()).toHaveText('Articles');
        await expect(doaj.searchLink()).toBeVisible();
        await expect(doaj.columns()).toHaveText(['Select', 'ID', 'Author; Title', 'Issue', 'Status']);
        await expect(doaj.rows()).toHaveCount(4);
        for (const [row, {submissionId}] of /** @type {[string, {submissionId: number}][]} */ ([[okapiRow, okapi], [axolotlRow, axolotl], [heronRow, heron], [ptaciRow, ptaci]])) {
            expect(await doaj.rowCells(row)).toEqual(['', String(submissionId), row, ISSUE_1, 'Not Deposited']);
        }
        await expect(doaj.row(QUOKKA)).toHaveCount(0);
        await expect(doaj.pagingLine()).toContainText('1 - 4 of 4 items');
        await expect(doaj.validationLabel()).toBeVisible();
        await expect(doaj.validationBox()).toBeChecked();
        await expect(doaj.actionButtons()).toHaveText(['Export', 'Mark registered']);
        await expect(doaj.actionButton('deposit')).toHaveCount(0);

        // "Export", checked: the file of "Okapi forest census" downloads
        // (Rule 40).
        await tickOnly(okapiRow);
        const checked = await downloadFrom(page, () => doaj.actionButton('export').click());
        expect(checked.name).toMatch(/\.xml$/);
        expect(doajTitles(checked.text)).toEqual([OKAPI_CENSUS]);

        // "Export", refused: Upper Sorbian is not among DOAJ's languages: the
        // "Validation errors:" page with the file's text, and no download,
        // the one before being the list's only one (Rule 40).
        await tickOnly(ptaciRow, okapiRow);
        await doaj.pressRefusedExport(doaj.actionButton('export'));
        await expect(doaj.validationErrorLines().first()).toBeVisible();
        await expect(doaj.invalidXmlHeading()).toBeVisible();
        await expect(doaj.invalidXmlText()).toContainText(PTACI);
        await expect(doaj.tabs()).toHaveCount(0);
        expect(downloads, 'no download beside the checked export').toHaveLength(1);

        // "Export", unchecked: a file of both; every row still "Not
        // Deposited" (Rule 40).
        await doaj.goto();
        await doaj.openListTab();
        await doaj.validationBox().uncheck();
        await tickOnly(ptaciRow, okapiRow);
        const unchecked = await downloadFrom(page, () => doaj.actionButton('export').click());
        expect(doajTitles(unchecked.text).sort()).toEqual([OKAPI_CENSUS, PTACI].sort());
        await expectStatuses({});

        // The box stays as left: over "Settings" and back, and after a search
        // of the list, which reads the statuses again too (Fields).
        await doaj.openTab('Settings');
        await doaj.openListTab();
        await expect(doaj.validationBox()).not.toBeChecked();
        await doaj.filterBy();
        await expect(doaj.rows()).toHaveCount(4);
        await expect(doaj.validationBox()).not.toBeChecked();
        await expectStatuses({});

        // "Mark registered": back on the tab with no notice (S9 reads a
        // notice the same way), "Axolotl limb memory" alone "Marked
        // registered", the validation box ticked again (Rule 41; Fields).
        await tickOnly(axolotlRow);
        await doaj.pressAndLand('markRegistered');
        await doaj.expectSelected('Articles');
        await expectStatuses({[axolotlRow]: 'Marked registered'});
        await expect(doaj.validationBox()).toBeChecked();
        expect(await noticesShown(page), 'no notice').toEqual([]);

        // The filter: its lists and "Search"; by status, by a word of the
        // title, and by the title with its prefix, which finds nothing (Rule
        // 36a; Fields).
        await doaj.openFilter();
        await expect(doaj.filterSelect('column').locator('option:checked')).toHaveText('Article Title');
        await expect(doaj.filterText()).toBeVisible();
        await expect(doaj.filterSelect('issueId').locator('option:checked')).toHaveText('Any Issue');
        await expect(doaj.filterSelect('statusId').locator('option:checked')).toHaveText('Any Status');
        await expect(doaj.filterSelect('statusId').locator('option')).toHaveText(['Any Status', 'Not Deposited', 'Marked registered', 'Registered']);
        await expect(doaj.filterSearchButton()).toBeVisible();
        await doaj.filterBy({status: 'Marked registered'});
        await expect(doaj.row(axolotlRow)).toHaveCount(1);
        await expect(doaj.rows()).toHaveCount(1);
        await expect(doaj.filterSelect('statusId')).toBeHidden();
        await doaj.filterBy({status: 'Any Status', text: 'Heron'});
        await expect(doaj.row(heronRow)).toHaveCount(1);
        await expect(doaj.rows()).toHaveCount(1);
        await doaj.filterBy({text: HERON_TITLE});
        await expect(doaj.emptyLine()).toBeVisible();
        await expect(doaj.rows()).toHaveCount(0);

        // The issue's window, opened from a row: its tabs (its heading is not
        // read, OJS1); "Number" 7 saved: every row names the issue anew (Rule
        // 36).
        await doaj.goto();
        await doaj.openListTab();
        await expect(doaj.rows()).toHaveCount(4);
        const window = await doaj.openIssueWindow(okapiRow);
        await expect(window.getByRole('tab')).toHaveText(['Table of Contents', 'Issue Data', 'Issue Galleys'].map(whole));
        await doaj.saveIssueNumber('7');
        for (const row of rows) await expect(doaj.issueLink(row), row).toHaveText(whole('Vol. 1 No. 7 (2025)'), {timeout: T});

        // Unpublished and published again: unpublished on its workflow, no
        // row ("Okapi forest census", the control, has one); published again,
        // its row is back, "Marked registered" (Rules 36, 44).
        await doaj.goto();
        await doaj.openListTab();
        await doaj.titleLink(axolotlRow).click();
        await screen.expectOpen(axolotl.submissionId);
        await screen.selectPage('Title & Abstract');
        await screen.unpublish();
        await doaj.goto();
        await doaj.openListTab();
        await expect(doaj.row(okapiRow)).toHaveCount(1);
        await expect(doaj.rows()).toHaveCount(3);
        await expect(doaj.row(AXOLOTL)).toHaveCount(0);
        await openPublication(screen, axolotl.submissionId, 'Title & Abstract');
        await screen.pressPublishDirect();
        await screen.confirmPublishing('Publish');
        await doaj.goto();
        await doaj.openListTab();
        await expect(doaj.rows()).toHaveCount(4);
        await expect(doaj.status(axolotlRow)).toHaveText('Marked registered');

        // A new version published: still one row, "Marked registered" (Rules
        // 44, 45).
        await openPublication(screen, axolotl.submissionId, 'Title & Abstract');
        await screen.createNewVersion();
        await screen.selectPage('Title & Abstract');
        await screen.expectVersion('2');
        await screen.pressPublishDirect('Publish');
        await screen.confirmPublishing('Publish');
        await doaj.goto();
        await doaj.openListTab();
        await expect(doaj.rows()).toHaveCount(4);
        await expect(doaj.row(AXOLOTL)).toHaveCount(1);
        await expect(doaj.status(axolotlRow)).toHaveText('Marked registered');

        // Control: "Okapi forest census", never marked, "Not Deposited" (Rule 37).
        await expect(doaj.status(okapiRow)).toHaveText('Not Deposited');
    });

    test('S9: DOAJ: registering articles', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s9', testInfo);
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        await ojsApi.createContext({
            tag,
            context: contact(tag),
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
            issues: [{...PUBLISHED_ISSUE, published: true}],
        });
        await ojsApi.createSubmission({tag: `${tag}ok`, context: tag, submitter: ada, title: OKAPI_CENSUS, ...publishedIn(PUBLISHED_ISSUE)});
        await ojsApi.createSubmission({tag: `${tag}ax`, context: tag, submitter: ada, title: AXOLOTL, ...publishedIn(PUBLISHED_ISSUE)});
        const page = await pageAs(asUser, manager);
        const doaj = new DoajPage(page, tag);
        const okapiRow = doajRow(OKAPI_CENSUS);
        const axolotlRow = doajRow(AXOLOTL);

        // No key: "Export" and "Mark registered", no "Register" (Rule 38).
        await doaj.goto();
        await doaj.openListTab();
        await expect(doaj.actionButtons()).toHaveText(['Export', 'Mark registered']);
        await expect(doaj.actionButton('deposit')).toHaveCount(0);

        // "Mark registered" (Rule 41).
        await doaj.rowBox(axolotlRow).check();
        await doaj.pressAndLand('markRegistered');
        await expect(doaj.status(axolotlRow)).toHaveText('Marked registered');

        // Saving a key: the notice, the key shown as typed; on the open page
        // still no "Register" (Rules 35, 38; Fields).
        await doaj.openTab('Settings');
        await doaj.expectSettingsLoaded();
        await doaj.apiKeyBox().fill('u63-dummy-key');
        await doaj.save();
        await expectToolNotice(page, SAVED);
        await expect(doaj.apiKeyBox()).toHaveValue('u63-dummy-key');
        await expect(doaj.apiKeyBox()).toHaveAttribute('type', 'text');
        await doaj.openListTab();
        await expect(doaj.actionButtons()).toHaveText(['Export', 'Mark registered']);

        // "Register" offered first once the tool is opened again (Rules 35,
        // 38; Settings bullet 3).
        await doaj.goto();
        await doaj.expectSettingsLoaded();
        await expect(doaj.apiKeyBox()).toHaveValue('u63-dummy-key');
        await doaj.openListTab();
        await expect(doaj.actionButtons()).toHaveText(['Register', 'Export', 'Mark registered']);

        // "Register", one article, unvalidated (OJS8): the error notice once,
        // the connection's own error inside the quotes, and the status as it
        // was (Rules 37, 42).
        const REFUSED = /Deposit was not successful! The DOAJ API returned an error: '[^']\S.*'\./;
        const refusals = async () => (await noticesShown(page)).filter((/** @type {string} */ text) => REFUSED.test(text)).length;
        await doaj.validationBox().uncheck();
        await doaj.rowBox(okapiRow).check();
        await doaj.pressAndLand('deposit');
        await doaj.expectSelected('Articles');
        await expect.poll(refusals, {timeout: T}).toBe(1);
        await expect(doaj.status(okapiRow)).toHaveText('Not Deposited');

        // "Register", two articles: the notice twice, both statuses as they
        // were (Rules 37, 42).
        await doaj.validationBox().setChecked(false);
        await doaj.rowBox(okapiRow).check();
        await doaj.rowBox(axolotlRow).check();
        await doaj.pressAndLand('deposit');
        await expect.poll(refusals, {timeout: T}).toBe(2);
        await expect(doaj.status(okapiRow)).toHaveText('Not Deposited');
        await expect(doaj.status(axolotlRow)).toHaveText('Marked registered');

        // Control: nothing is "Registered"; "Marked registered" finds its row
        // through the same filter (Rules 36a, 37).
        await doaj.filterBy({status: 'Registered'});
        await expect(doaj.emptyLine()).toBeVisible();
        await expect(doaj.rows()).toHaveCount(0);
        await doaj.filterBy({status: 'Marked registered'});
        await expect(doaj.rows()).toHaveCount(1);
    });

    test('S10: DOAJ lists articles, never versions', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s10', testInfo);
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        await ojsApi.createContext({
            tag,
            context: contact(tag),
            enableDois: true,
            doiPrefix: '10.1234',
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
            issues: [{...PUBLISHED_ISSUE, published: true}],
        });
        const okapi = await ojsApi.createSubmission({tag: `${tag}ok`, context: tag, submitter: ada, title: OKAPI_CENSUS, ...publishedIn(PUBLISHED_ISSUE)});
        const page = await pageAs(asUser, manager);

        // No "DOI Versioning" on Settings › Distribution › "DOIs", whose own
        // box is on screen, ticked (Settings bullet 5).
        const settings = new DoiSettings(page, tag);
        await settings.goto();
        await expect(settings.enableBox()).toBeVisible();
        await expect(settings.enableBox()).toBeChecked();
        await expect(page.getByText(/DOI Versioning/i)).toHaveCount(0);

        // The tabs: "Settings" and "Articles", and no other (Rule 34).
        const doaj = new DoajPage(page, tag);
        await doaj.goto();
        await doaj.expectTabs(['Settings', 'Articles']);

        // A second version with another title, published: one row, under the
        // new title, with no word of a version (Rules 36, 45).
        const REVISED = 'Okapi forest census revised';
        const screen = new PublicationScreen(page, tag);
        await openPublication(screen, okapi.submissionId, 'Title & Abstract');
        await screen.createNewVersion();
        await screen.selectPage('Title & Abstract');
        await screen.expectVersion('2');
        await screen.saveTitle(REVISED);
        await screen.pressPublishDirect('Publish');
        await screen.confirmPublishing('Publish');
        await doaj.goto();
        await doaj.openListTab();
        await expect(doaj.rows()).toHaveCount(1);
        expect(await doaj.rowCells(REVISED)).toEqual(['', String(okapi.submissionId), doajRow(REVISED), ISSUE_1, 'Not Deposited']);
        await expect(doaj.pagingLine()).toContainText('1 - 1 of 1 items');

        // "Export": one article, the new version's (Rules 40, 45).
        await doaj.rowBox(REVISED).check();
        const file = await downloadFrom(page, () => doaj.actionButton('export').click());
        expect(doajTitles(file.text)).toEqual([REVISED]);

        // Control: "Mark registered" works on the article as on any other
        // (Rule 41).
        await doaj.rowBox(REVISED).check();
        await doaj.pressAndLand('markRegistered');
        await expect(doaj.rows()).toHaveCount(1);
        await expect(doaj.status(REVISED)).toHaveText('Marked registered');
    });

    test('S11: role dates in a users file', async ({browser, baseURL, asUser, ojsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s11', testInfo);
        const manager = `${tag}mg`;
        await ojsApi.createContext({tag, context: contact(tag), users: [user(manager, 'Mona', 'Manager', ['manager'])]});
        const u = (name) => `${tag}${name}`;
        /** A file's user: the plain password "rolepass1" and `roles` (footnote sc). */
        const entry = (name, roles) => ({
            givenName: name[0].toUpperCase() + name.slice(1),
            familyName: 'Dated',
            email: mailOf(u(name)),
            username: u(name),
            password: {plain: ROLE_PASS},
            roles,
        });
        const reader = (start, end) => ({name: 'Reader', start, end});
        const first = testInfo.outputPath('role-dates-first.xml');
        fs.writeFileSync(
            first,
            usersXmlFile([
                entry('ash', [reader('5.1.2024')]),
                entry('birch', [reader('2024-W01-5')]),
                entry('cedar', [reader('2024-01-05 09:30')]),
                entry('dove', [reader('Friday, January 5, 2024')]),
                entry('finch', [reader('05/01/2024')]),
                entry('gull', [reader('2024-01')]),
                entry('elder', [reader('', '')]),
            ])
        );
        const second = testInfo.outputPath('role-dates-second.xml');
        fs.writeFileSync(
            second,
            usersXmlFile([
                entry('ivy', [{name: 'Copyeditor', start: 'soon'}, 'Reader']),
                entry('juniper', [reader('0000-00-00 00:00:00')]),
                entry('kauri', [reader('1704447000')]),
                entry('larch', [reader('Mon, 05 Jan 2024 09:30:00 +0000')]),
                entry('maple', [reader('2027-01-01', '2027-01-01 00:00:00')]),
                entry('nutmeg', [reader('2027-01-01', '2026-01-01')]),
                entry('petrel', [reader('2024')]),
                entry('oak', ['Reader']),
            ])
        );
        const page = await pageAs(asUser, manager);
        const side = await page.context().newPage();
        const users = new UsersXmlPage(page, tag);
        const list = new UsersListPage(side, tag);

        // The first file: the "Results" tab reads the success sentence
        // (Rules 22, 22c).
        await users.goto();
        await users.upload(first);
        const firstResults = await users.pressImport();
        await expect(firstResults).toHaveText(whole(USERS_IMPORTED));

        // The start dates: ash, birch, cedar and dove "Reader" from
        // 2024-01-05, finch from 2024-05-01, gull from 2024-01-01; elder
        // "Reader" from the day of the import (Rules 22c, 24b).
        await list.goto();
        for (const [who, start] of [
            ['ash', '2024-01-05'],
            ['birch', '2024-01-05'],
            ['cedar', '2024-01-05'],
            ['dove', '2024-01-05'],
            ['finch', '2024-05-01'],
            ['gull', '2024-01-01'],
        ]) {
            const row = list.row(mailOf(u(who)));
            await expect(row, who).toHaveCount(1);
            expect(await list.cellLines(list.rolesCell(row)), who).toEqual(['Reader']);
            expect(await list.cellLines(list.startDateCell(row)), who).toEqual([start]);
        }
        const elderRow = list.row(mailOf(u('elder')));
        await expect(elderRow).toHaveCount(1);
        expect(await list.cellLines(list.rolesCell(elderRow))).toEqual(['Reader']);
        expect(await list.cellLines(list.startDateCell(elderRow))).toEqual([today()]);

        // The second file, the tool opened again: "Import/Export errors:"
        // with a line for each refused role and no success sentence (Rules
        // 22, 22c).
        await users.goto();
        await expect(users.uploadButton()).toBeVisible();
        await users.upload(second);
        const secondResults = await users.pressImport();
        await expect(users.tabsNamed('Results')).toHaveCount(1);
        await expect(secondResults.getByRole('heading', {name: 'Import/Export errors:', exact: true})).toBeVisible();
        const refused = [
            INVALID_DATE(u('ivy'), 'Copyeditor', 'soon'),
            INVALID_DATE(u('juniper'), 'Reader', '0000-00-00 00:00:00'),
            INVALID_DATE(u('kauri'), 'Reader', '1704447000'),
            INVALID_DATE(u('larch'), 'Reader', 'Mon, 05 Jan 2024 09:30:00 +0000'),
            BAD_PERIOD(u('maple'), 'Reader'),
            BAD_PERIOD(u('nutmeg'), 'Reader'),
            INVALID_DATE(u('petrel'), 'Reader', '2024'),
        ];
        await expect
            .poll(async () => (await resultLines(secondResults).allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).sort(), {timeout: T})
            .toEqual([...refused].sort());
        await expect(secondResults).not.toContainText('The import completed successfully.');

        // The accounts: ivy "Reader" alone, oak "Reader"; none of juniper,
        // kauri, larch, maple, nutmeg and petrel (Rule 22c).
        await list.goto();
        for (const who of ['ivy', 'oak']) {
            const row = list.row(mailOf(u(who)));
            await expect(row, who).toHaveCount(1);
            expect(await list.cellLines(list.rolesCell(row)), who).toEqual(['Reader']);
        }
        for (const who of ['juniper', 'kauri', 'larch', 'maple', 'nutmeg', 'petrel']) {
            await expect(list.row(mailOf(u(who))), who).toHaveCount(0);
        }

        // Control: nutmeg signs in with "rolepass1", though the list does
        // not list it (Rule 22c).
        const nutmeg = await signInByForm(browser, baseURL, tag, u('nutmeg'), ROLE_PASS);
        await expect(nutmeg).not.toHaveURL(/\/login/);
        await nutmeg.context().close();
    });

    test('S12: a users file imported again', async ({browser, baseURL, asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s12', testInfo);
        const manager = `${tag}mg`;
        const [quill, sage, tern, wake, vireo, rook] = ['quill', 'sage', 'tern', 'wake', 'vireo', 'rook'].map((n) => `${tag}${n}`);
        const NAMES = {
            [quill]: ['Quill', 'Quinn'],
            [sage]: ['Sage', 'Sorrel'],
            [tern]: ['Tern', 'Teal'],
            [wake]: ['Wake', 'Willow'],
            [vireo]: ['Vireo', 'Vale'],
            [rook]: ['Rook', 'Raven'],
        };
        const fullName = (who) => NAMES[who].join(' ');
        // rook, a Section Editor since the journal was created (footnote sc).
        await ojsApi.createContext({
            tag,
            context: contact(tag),
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(rook, 'Rook', 'Raven', ['sectionEditor'])],
        });
        const created = today();
        /** A file's user: the plain password "rolepass1" and `roles` (footnote sc). */
        const entry = (who, roles) => ({
            givenName: NAMES[who][0],
            familyName: NAMES[who][1],
            email: mailOf(who),
            username: who,
            password: {plain: ROLE_PASS},
            roles,
        });
        const SE = 'Section editor';
        const firstFile = testInfo.outputPath('again-first.xml');
        fs.writeFileSync(
            firstFile,
            usersXmlFile([
                entry(quill, [
                    {name: SE, start: '2099-06-01'},
                    {name: 'Reader', start: '2020-01-01', end: '2099-12-31'},
                ]),
                entry(sage, [{name: SE, end: '2020-12-31'}, 'Reader']),
                entry(tern, [
                    {name: 'Reviewer', masthead: false},
                    {name: SE, masthead: false},
                ]),
                entry(wake, [{name: SE, start: '2019-01-01', end: '2020-12-31'}]),
                entry(vireo, [{name: SE, start: '2099-06-01'}]),
            ])
        );
        const secondFile = testInfo.outputPath('again-second.xml');
        fs.writeFileSync(
            secondFile,
            usersXmlFile([
                entry(rook, [
                    {name: SE, start: '2020-01-01'},
                    {name: SE, start: '2015-01-01', end: '2016-01-01'},
                ]),
            ])
        );
        const thirdFile = testInfo.outputPath('again-third.xml');
        fs.writeFileSync(thirdFile, usersXmlFile([entry(rook, [SE]), entry(quill, [{name: SE, start: '2099-06-01 00:00:00'}])]));
        const fourthFile = testInfo.outputPath('again-fourth.xml');
        fs.writeFileSync(
            fourthFile,
            usersXmlFile([
                entry(quill, [SE, {name: 'Reader', end: '2100-12-31'}]),
                entry(rook, [{name: SE, end: '2098-12-31'}]),
                entry(vireo, [{name: SE, end: '2050-12-31'}]),
            ])
        );
        const page = await pageAs(asUser, manager);
        const side = await page.context().newPage();
        const users = new UsersXmlPage(page, tag);
        const list = new UsersListPage(side, tag);
        const roles = new UserRolesPage(side);
        const about = new AboutPages(side, tag);
        /** Open `who`'s roles page from the users list ("Edit" on its row). */
        const rolesOf = async (who) => {
            await list.goto();
            await roles.openFrom(list, mailOf(who));
        };
        /** The start dates of `who`'s current (not ended) "Section editor" rows. */
        const currentEditorStarts = async () =>
            (await roles.readRows()).filter((r) => r.role === SE && r.end === '---').map((r) => r.start);

        /** Open the tool anew and import `file`; returns the one "Results" tab's panel. */
        const importUsers = async (file) => {
            await users.goto();
            await expect(users.uploadButton()).toBeVisible();
            await users.upload(file);
            const panel = await users.pressImport();
            await expect(users.tabsNamed('Results')).toHaveCount(1);
            return panel;
        };

        // The first file: the success sentence (Rule 22).
        await expect(await importUsers(firstFile)).toHaveText(whole(USERS_IMPORTED));

        // The roles pages: quill "Section editor" from 2099-06-01 and
        // "Reader" from 2020-01-01; sage "Section editor" "---" with
        // 2020-12-31 beside it and "Reader" from the day of the import; tern
        // the reviewer role "Does not appear on the masthead" with no choice
        // offered (reviewers are not listed on a new journal's masthead),
        // and "Section editor" "Does not appear on the masthead" with a
        // choice (Rules 24a, 24b).
        await rolesOf(quill);
        await roles.expectRole(SE, [{start: '2099-06-01'}]);
        await roles.expectRole('Reader', [{start: '2020-01-01'}]);
        await rolesOf(sage);
        await roles.expectRole(SE, [{start: '---', end: '2020-12-31'}]);
        await roles.expectRole('Reader', [{start: today()}]);
        await rolesOf(tern);
        await roles.expectRole('Reviewer', [{masthead: 'Does not appear on the masthead', choice: false}]);
        await roles.expectRole(SE, [{masthead: 'Does not appear on the masthead', choice: true}]);

        // "Editorial History": under "Section editor", wake "2019 – 2020",
        // sage "– 2020". "Editorial Masthead": no tern; rook, the control,
        // listed (Rules 24a, 24b).
        await about.goto('history');
        await expect(about.entryParts(about.listEntry(SE, fullName(wake))).dateStart).toHaveText(whole('2019 – 2020'));
        await expect(about.entryParts(about.listEntry(SE, fullName(sage))).dateStart).toHaveText(whole('– 2020'));
        await about.goto('masthead');
        expect(await about.listNames(SE)).toContain(fullName(rook));
        await expect(about.main.getByText(fullName(tern))).toHaveCount(0);

        // Imported again, from Tools › "Users XML Plugin": the success
        // sentence, and quill's roles each held once (Rules 8, 24).
        const tools = new ToolsPage(page, tag);
        await tools.goto();
        await tools.openTool('Users XML Plugin');
        await users.expectSelected('Import Users');
        await expect(users.uploadButton()).toBeVisible();
        await users.upload(firstFile);
        await expect(await users.pressImport()).toHaveText(whole(USERS_IMPORTED));
        await rolesOf(quill);
        await roles.expectRole(SE, [{start: '2099-06-01'}]);
        await roles.expectRole('Reader', [{start: '2020-01-01'}]);

        // The "Export Users" list, the tool opened again (A28): quill, sage
        // and tern; no wake, whose only role has ended (Rule 26).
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

        // sage's file imported back: sage alone, its "Section editor" with
        // its end date alone (Rules 24b, 27); imported, no line naming a role
        // of sage's (A16's password line aside, on a PHP older than 8.4), and
        // "Section editor" still once, "---" under "Start Date" (Rules 24,
        // 24b).
        await users.rowBox(mailOf(sage)).check();
        const sageExport = await downloadFrom(page, () => users.exportUsersButton().click());
        expect(sageExport.name).toMatch(/\.xml$/);
        const inSage = usersInFile(sageExport.text);
        expect(inSage.map((x) => x.username)).toEqual([sage]);
        const sageEditor = inSage[0].groups.filter((g) => g.name === SE);
        expect(sageEditor).toHaveLength(1);
        expect(sageEditor[0].start, 'no start date').toBeNull();
        expect(sageEditor[0].end).toMatch(/^2020-12-31/);
        const sageFile = testInfo.outputPath('sage-from-export.xml');
        fs.writeFileSync(sageFile, sageExport.text);
        await users.openTab('Import Users');
        await expect(users.uploadButton()).toBeVisible();
        await users.upload(sageFile);
        const sageResults = await users.pressImport();
        await expect(users.tabsNamed('Results')).toHaveCount(1);
        await expectEveryUserImported(sageResults, {usernames: [sage], successText: USERS_IMPORTED, newPasswordLine: NEW_PASSWORD_SENT});
        await rolesOf(sage);
        await roles.expectRole(SE, [{start: '---'}]);

        // An overlapping period: the second file: "Import/Export errors:"
        // with the overlap line once and no success sentence; "Editorial
        // History" lists rook "2015 – 2016"; rook's current "Section editor"
        // still once, from the day the journal was created (Rule 24).
        const overlap = await importUsers(secondFile);
        await expect(overlap.getByRole('heading', {name: 'Import/Export errors:', exact: true})).toBeVisible();
        await expect(resultLines(overlap)).toHaveText([ROLE_HELD(rook, SE)]);
        await expect(overlap).not.toContainText('The import completed successfully.');
        await about.goto('history');
        await expect(about.entryParts(about.listEntry(SE, fullName(rook))).dateStart).toHaveText(whole('2015 – 2016'));
        await rolesOf(rook);
        await expect.poll(currentEditorStarts, {timeout: T}).toEqual([created]);

        // No dates, and a start written with a time: the third file: the
        // success sentence; rook's current "Section editor" once, quill's
        // "Section editor" once, from 2099-06-01 (Rules 22c, 24).
        await expect(await importUsers(thirdFile)).toHaveText(whole(USERS_IMPORTED));
        await rolesOf(rook);
        await expect.poll(currentEditorStarts, {timeout: T}).toEqual([created]);
        await rolesOf(quill);
        await roles.expectRole(SE, [{start: '2099-06-01'}]);

        // No start date, the role held for other dates: the fourth file: the
        // overlap line for quill's two roles and no other line; quill's and
        // rook's roles pages as before, vireo's "Section editor" twice (Rule
        // 24).
        const quillBefore = await roles.readRows();
        await rolesOf(rook);
        await expect.poll(currentEditorStarts, {timeout: T}).toEqual([created]);
        const rookBefore = await roles.readRows();
        const undated = await importUsers(fourthFile);
        await expect(undated.getByRole('heading', {name: 'Import/Export errors:', exact: true})).toBeVisible();
        await expect
            .poll(async () => (await resultLines(undated).allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim()).sort(), {timeout: T})
            .toEqual([ROLE_HELD(quill, SE), ROLE_HELD(quill, 'Reader')].sort());
        await expect(undated).not.toContainText('The import completed successfully.');
        await rolesOf(quill);
        await expect.poll(() => roles.readRows(), {timeout: T}).toEqual(quillBefore);
        await rolesOf(rook);
        await expect.poll(() => roles.readRows(), {timeout: T}).toEqual(rookBefore);
        await rolesOf(vireo);
        await expect
            .poll(async () => (await roles.readRows()).filter((r) => r.role === SE).map((r) => `${r.start} to ${r.end}`).sort(), {timeout: T})
            .toEqual([`${today()} to 2050-12-31`, '2099-06-01 to ---'].sort());

        // Control: no email to quill, sage, tern, wake, vireo or rook from
        // the imports (Side effects bullet 2).
        await expectNoMailBesidesControl(browser, baseURL, pkpMail, tag, manager, [quill, sage, tern, wake, vireo, rook]);
    });

    test('S13: PubMed: an article with no publication date', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(180_000);
        const tag = makeTag('s13', testInfo);
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        await ojsApi.createContext({
            tag,
            context: contact(tag),
            // PubMed's format requires an ISSN; seeded before the publish, which stamps it.
            onlineIssn: PUBMED_ISSN,
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
            issues: [{...PUBLISHED_ISSUE, published: true}, UNPUBLISHED_ISSUE, {...DATED_ISSUE, datePublished: '2030-11-09'}],
        });
        await ojsApi.createSubmission({tag: `${tag}ax`, context: tag, submitter: ada, title: AXOLOTL, ...publishedIn(PUBLISHED_ISSUE)});
        // Each scheduled in its unpublished issue, its own "Date Published"
        // empty (no `datePublished`); "Finch song notes" is given the dated
        // issue on its "Issue" page and not scheduled (footnote sc).
        await ojsApi.createSubmission({tag: `${tag}ca`, context: tag, submitter: ada, title: CARACAL, ...publishedIn(UNPUBLISHED_ISSUE)});
        await ojsApi.createSubmission({tag: `${tag}du`, context: tag, submitter: ada, title: DUNLIN, ...publishedIn(DATED_ISSUE)});
        const finch = await ojsApi.createSubmission({tag: `${tag}fi`, context: tag, submitter: ada, title: FINCH, ...READY});
        const page = await pageAs(asUser, manager);
        const screen = new PublicationScreen(page, tag);
        await screen.gotoEditorial(finch.submissionId);
        await screen.openIssuePage();
        await screen.assignIssueOnPage('Assign to Issue', ISSUE_3);
        await screen.expectIssueSentence(ISSUE_3, 'Change Issue');
        const pubmed = new PubMedPage(page, tag);
        // Every download of the page, from here on: the refusals' "no file"
        // and the Control's one file are read from the same list (M4).
        const downloads = recordDownloads(page);

        // "Export Issues": the three issues listed (Rule 18); that of "Caracal
        // den survey" exported leaves the tool for "Validation errors:" with the
        // no-PubDate line and the file's text under "Invalid XML:"; no file
        // downloads (Rules 31, 32). The server's answer is not judged (OJS14).
        await pubmed.goto();
        await pubmed.expectTabs(['Settings', 'Export Articles', 'Export Issues']);
        await pubmed.openIssuesTab();
        await expect(pubmed.issues.rows()).toHaveCount(3);
        for (const issue of [ISSUE_1, ISSUE_2, ISSUE_3]) await expect(pubmed.issues.row(issue), issue).toHaveCount(1);
        await pubmed.issues.box(ISSUE_2).check();
        await pubmed.pressRefusedExport(pubmed.issues.exportButton());
        await expectNoPubDatePage(page, pubmed, 'exportIssues', CARACAL);
        expect(downloads.map((d) => d.suggestedFilename()), 'no file downloads from "Export Issues"').toEqual([]);

        // "Export Articles": the list holds "Caracal den survey" (Rule 14);
        // ticked alone and exported, the same page and line, no file (Rule 32).
        await pubmed.goto();
        await pubmed.openExportTab();
        await pubmed.list.expectTitles([AXOLOTL, CARACAL, DUNLIN, FINCH]);
        await pubmed.list.box(CARACAL).check();
        await expect(pubmed.list.box(AXOLOTL)).not.toBeChecked();
        await pubmed.pressRefusedExport(pubmed.list.exportButton());
        await expectNoPubDatePage(page, pubmed, 'exportSubmissions', CARACAL);
        expect(downloads.map((d) => d.suggestedFilename()), 'no file downloads from "Export Articles"').toEqual([]);

        // The issue's own date: the dated unpublished issue has 1 item; its
        // file downloads, "Dunlin wader counts" with that date and no "Finch
        // song notes" (Rules 18, 32).
        await pubmed.goto();
        await pubmed.openIssuesTab();
        await expect(pubmed.issues.itemsCell(ISSUE_3)).toHaveText(/^\s*1\s*$/);
        await pubmed.issues.box(ISSUE_3).check();
        await pubmed.issues.exportButton().click();
        await expect.poll(() => downloads.length, {timeout: T, message: 'the dated issue downloads one file'}).toBe(1);
        const dated = await downloadText(downloads[0]);
        expect(pubMedField(dated.text, 'ArticleTitle')).toEqual([DUNLIN]);
        expect(dated.text).toMatch(/<PubDate[^>]*>\s*<Year>2030<\/Year>\s*<Month>11<\/Month>\s*<Day>0?9<\/Day>/);
        expect(dated.text).not.toContain(FINCH);

        // Control: "Axolotl limb memory" ticked alone and exported downloads
        // at once a file of that one article; the page stays on the tool's
        // "Export Articles" tab, its three tabs, no "Validation errors:"
        // page (Rules 29, 31). With no statement the file has no
        // "CoiStatement" (Rule 31a; S7 finds one with the same read).
        await pubmed.goto();
        await pubmed.openExportTab();
        await pubmed.list.box(AXOLOTL).check();
        await expect(pubmed.list.box(CARACAL)).not.toBeChecked();
        await pubmed.list.exportButton().click();
        await expect.poll(() => downloads.length, {timeout: T, message: 'the control downloads one file more'}).toBe(2);
        const control = await downloadText(downloads[1]);
        expect(control.name).toMatch(/^pubmed-\d{8}-\d{6}-articles-\d+\.xml$/);
        expect(pubMedField(control.text, 'ArticleTitle')).toEqual([AXOLOTL]);
        expect(control.text).not.toContain('<CoiStatement');
        await expect(page).toHaveURL(new RegExp(`/${tag}/management/importexport/plugin/PubMedExportPlugin$`));
        await pubmed.expectTabs(['Settings', 'Export Articles', 'Export Issues']);
        await pubmed.expectSelected('Export Articles');
        await expect(pubmed.validationErrorsHeading()).toHaveCount(0);
    });

    test('S14: sections in a Native XML file', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s14', testInfo);
        const a = `${tag}a`;
        const b = `${tag}b`;
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        // A: "Articles" and "Nabbed Notes" (NAB), one published issue of
        // volume 7; B as created, its one section "Articles" (footnote sc).
        await ojsApi.createContext({
            tag: a,
            context: contact(a),
            sections: [
                {abbrev: 'ART', title: 'Articles'},
                {abbrev: 'NAB', title: 'Nabbed Notes'},
            ],
            issues: [{...ISSUE_7, published: true}],
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
        });
        await ojsApi.createContext({tag: b, context: contact(b), users: [{username: manager, roles: ['manager']}]});
        await ojsApi.createSubmission({tag: `${a}nb`, context: a, submitter: ada, title: NUMBAT, ...publishedIn(ISSUE_7), section: 'NAB'});
        // The throwaway in "Articles" the "Gecko notes" file is written
        // from.
        await ojsApi.createSubmission({tag: `${a}hr`, context: a, submitter: ada, title: HERON});
        // "Nabbed Notes" loses its abbreviation, the state no screen makes
        // (Rule 16b; footnote sc).
        expect(deleteSectionAbbrev(a, 'NAB'), 'the abbreviation rows of "Nabbed Notes" deleted').toBeGreaterThan(0);

        // `page` holds B's tool; A's pages and every read go through `side`.
        const page = await pageAs(asUser, manager);
        const side = await page.context().newPage();
        const nativeA = new NativeXmlPage(side, a, NATIVE);

        // The files on the computer (footnote sc): "Gecko notes" and "Mink
        // notes" written from A's export of the throwaway; the six issue
        // files.
        await nativeA.goto();
        await nativeA.openExportTab();
        await nativeA.list.box(HERON).check();
        const heronXml = (await nativeA.download(await nativeA.list.pressExport(nativeA))).text;
        const geckoFile = testInfo.outputPath('gecko-mink.xml');
        fs.writeFileSync(geckoFile, nativeWithUnknownSection(heronXml, {element: 'article', from: HERON, first: GECKO, second: MINK, sectionRef: 'ZZZ'}));
        const issueFile = (volume, section) => {
            const file = testInfo.outputPath(`issue-${volume}.xml`);
            fs.writeFileSync(file, nativeIssueFile({volume, number: 1, year: 2026, ...section}));
            return file;
        };
        const issue93 = issueFile(93, {abbrev: 'NEW', title: 'New Notes'});
        const issue91 = issueFile(91, {title: 'Field Notes'});
        const issue94 = issueFile(94, {abbrev: 'NOT'});
        const issue95 = issueFile(95, {title: 'Articles'});
        const issue97 = issueFile(97, {abbrev: 'ART', title: 'Letters'});
        const issue96 = issueFile(96, {abbrev: 'OTH', title: 'Articles'});

        // The export's warning: "Numbat notes" ticked alone and exported:
        // the success sentence, then "Warnings encountered:", "Publication"
        // and the no-abbreviation line; the file downloads (Rules 16, 16b).
        await nativeA.goto();
        await nativeA.openExportTab();
        await nativeA.list.box(NUMBAT).check();
        await expect(nativeA.list.box(HERON)).not.toBeChecked();
        const warned = await nativeA.list.pressExport(nativeA);
        await expect(warned).toContainText(EXPORTED);
        await expect(warned).toHaveText(
            new RegExp(`${loose(EXPORTED)}[\\s\\S]*Warnings encountered:\\s*Publication\\s*${loose(NO_ABBREV_EXPORTED(NUMBAT, 'Nabbed Notes'))}`)
        );
        await expect(resultLines(warned).filter({hasText: whole(NO_ABBREV_EXPORTED(NUMBAT, 'Nabbed Notes'))})).toHaveCount(1);
        const numbat = await nativeA.download(warned);
        expect(numbat.name).toMatch(/\.xml$/);
        const numbatFile = testInfo.outputPath('numbat-no-section.xml');
        fs.writeFileSync(numbatFile, numbat.text);

        // Imported with no section: "The process failed…", "Errors
        // occured:", "Generic Items" and the no-section line (Rules 11, 12a,
        // 20).
        const nativeB = new NativeXmlPage(page, b, NATIVE);
        const noSection = await importFile(nativeB, numbatFile);
        await expectRefused(noSection, NO_SECTION(NUMBAT), {generic: true});

        // A section B lacks, after a good submission, on the same page
        // ("Change File"): refused whole with the refusal line; the other
        // lines are left unread (A8). B's Dashboard and export list hold no
        // submission (Rules 11, 12a); A's Dashboard, read the same way, lists
        // its throwaway (the positive control).
        const unknown = await importFile(nativeB, geckoFile, {again: false});
        await expectRefused(unknown, SECTION_MISSING('ZZZ', MINK), {generic: true});
        const dashA = new EditorialDashboardPage(side, a);
        await gotoActiveView(dashA);
        await dashA.expectViewHeading('Active submissions', 1);
        await expect(dashA.row(HERON)).toHaveCount(1);
        const dashB = new EditorialDashboardPage(side, b);
        await gotoActiveView(dashB);
        await dashB.expectViewHeading('Active submissions', 0);
        await expect(dashB.noItemsRow()).toHaveCount(1);
        const nativeBList = new NativeXmlPage(side, b, NATIVE);
        await nativeBList.gotoExportList();
        await expect(nativeBList.list.emptyLine()).toBeVisible();
        await expect(nativeBList.list.items()).toHaveCount(0);

        // The issue's export {OJS}: the success sentence and the same
        // "Numbat notes" line; the file refused by B with the issue's
        // section line. B holds no issue, and its "Sections" lists
        // "Articles" alone (Rules 18, 18a); the positive controls are the
        // same reads after the volume 93 file below.
        await nativeA.goto();
        await nativeA.openIssuesTab();
        await nativeA.issues.box(ISSUE_7_NAME).check();
        const issueExported = await nativeA.issues.pressExport(nativeA);
        await expect(issueExported).toContainText(EXPORTED);
        await expect(issueExported).toHaveText(new RegExp(`${loose(EXPORTED)}[\\s\\S]*${loose(NO_ABBREV_EXPORTED(NUMBAT, 'Nabbed Notes'))}`));
        await expect(resultLines(issueExported).filter({hasText: whole(NO_ABBREV_EXPORTED(NUMBAT, 'Nabbed Notes'))})).toHaveCount(1);
        const issue7 = await nativeA.download(issueExported);
        expect(issue7.name).toMatch(/\.xml$/);
        const issue7File = testInfo.outputPath('issue-7.xml');
        fs.writeFileSync(issue7File, issue7.text);
        const issueRefused = await importFile(nativeB, issue7File);
        await expectRefused(issueRefused, ISSUE_SECTION_REFUSED('Nabbed Notes', ISSUE_7_NAME));
        const issuesB = new IssuesAdmin(side, b);
        await expectIssues(issuesB, []);
        const sectionsB = new SectionsTab(side, b);
        await sectionsB.goto();
        await expectSectionTitles(sectionsB, ['Articles']);

        // The abbreviation added: "Edit" on "Nabbed Notes" (its box empty),
        // NAB typed and saved; "Numbat notes" exported again: no
        // "exported without a section" line beside the success sentence;
        // that file refused by B, its section "NAB" missing (Rules 12a,
        // 16b, 20).
        const sectionsA = new SectionsTab(side, a);
        await sectionsA.goto();
        const win = await sectionsA.openEdit('Nabbed Notes');
        await expect(win.box('abbrev[en]')).toHaveValue('');
        await win.type('abbrev[en]', 'NAB');
        const saved = await win.saveAndClose();
        expect(saved.ok(), 'the section saved').toBe(true);
        await nativeA.goto();
        await nativeA.openExportTab();
        await nativeA.list.box(NUMBAT).check();
        const clean = await nativeA.list.pressExport(nativeA);
        await expect(clean).toContainText(EXPORTED);
        await expect(nativeA.downloadButton(clean)).toBeVisible();
        await expect(resultLines(clean).filter({hasText: /was exported without a section/})).toHaveCount(0);
        await expect(clean).not.toContainText('was exported without a section');
        const nab = await nativeA.download(clean);
        const nabFile = testInfo.outputPath('numbat-nab.xml');
        fs.writeFileSync(nabFile, nab.text);
        const nabRefused = await importFile(nativeB, nabFile);
        await expectRefused(nabRefused, SECTION_MISSING('NAB', NUMBAT), {generic: true});

        // A new section with a title and an abbreviation {OJS}: imported;
        // B's "Sections" lists "New Notes", its issues volume 93 (Rule 18a;
        // Side effects bullet 1).
        const imported93 = await importFile(nativeB, issue93, {again: false});
        await expect(imported93).toContainText(IMPORTED);
        await sectionsB.goto();
        await expectSectionTitles(sectionsB, ['Articles', 'New Notes']);
        await expectIssues(issuesB, ['Vol. 93 No. 1 (2026)']);

        // A new section with no abbreviation, and one with no title {OJS}:
        // each refused with the issue's section line, naming the section by
        // its title, then by its abbreviation (Rule 18a).
        const refused91 = await importFile(nativeB, issue91);
        await expectRefused(refused91, ISSUE_SECTION_REFUSED('Field Notes', 'Vol. 91 No. 1 (2026)'));
        const refused94 = await importFile(nativeB, issue94, {again: false});
        await expectRefused(refused94, ISSUE_SECTION_REFUSED('NOT', 'Vol. 94 No. 1 (2026)'));

        // No abbreviation, the title of B's section {OJS}: imported; B's
        // "Sections" still "Articles" and "New Notes" alone, its issues
        // those of volumes 93 and 95 alone (Rule 18a).
        const imported95 = await importFile(nativeB, issue95, {again: false});
        await expect(imported95).toContainText(IMPORTED);
        await sectionsB.goto();
        await expectSectionTitles(sectionsB, ['Articles', 'New Notes']);
        await expectIssues(issuesB, ['Vol. 93 No. 1 (2026)', 'Vol. 95 No. 1 (2026)']);

        // B's abbreviation under another title {OJS}: imported, no line naming
        // the section; B's issues gain volume 97, its "Sections" no "Letters"
        // (Rule 18a).
        const imported97 = await importFile(nativeB, issue97);
        await expect(imported97).toContainText(IMPORTED);
        await expect(imported97).not.toContainText(/Letters|ART\b/);
        await sectionsB.goto();
        await expectSectionTitles(sectionsB, ['Articles', 'New Notes']);
        await expectIssues(issuesB, ['Vol. 93 No. 1 (2026)', 'Vol. 95 No. 1 (2026)', 'Vol. 97 No. 1 (2026)']);

        // B's title under another abbreviation {OJS}: imported; B's issues
        // gain volume 96, its "Sections" a second "Articles", abbreviated
        // "OTH" beside the first one's "ART" (Rule 18a).
        const imported96 = await importFile(nativeB, issue96);
        await expect(imported96).toContainText(IMPORTED);
        await expectIssues(issuesB, ['Vol. 93 No. 1 (2026)', 'Vol. 95 No. 1 (2026)', 'Vol. 96 No. 1 (2026)', 'Vol. 97 No. 1 (2026)']);
        await sectionsB.goto();
        await expectSectionTitles(sectionsB, ['Articles', 'Articles', 'New Notes']);
        const abbrevs = [];
        for (const at of [0, 1]) {
            const edit = await sectionsB.openEdit('Articles', {nth: at});
            abbrevs.push(await edit.box('abbrev[en]').inputValue());
            await edit.cancel();
        }
        expect(abbrevs.sort()).toEqual(['ART', 'OTH']);

        // Control: A's export list still lists "Numbat notes" (Rule 14;
        // Side effects bullet 3).
        await nativeA.gotoExportList();
        await nativeA.list.expectTitles([NUMBAT, HERON]);
    });
});
