// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U63-import-export.spec.js
 *
 * Import & export — OPS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on a preprint server: S1–S4 (common) and S14 {OJS
 * OPS}, in the preprint server's own words (the Preprint Server Manager,
 * the "Export Preprints" tab, list and button, the "Production" stage the
 * seeded preprints wait in). S5–S6 and S11–S12 are {OJS OMP}, S7–S10 and
 * S13 {OJS}: a preprint server has no "Users XML Plugin", no PubMed and no
 * DOAJ tool, which S1's control reads on its own Tools list. Inside the
 * scenarios run here, the bullets marked {OJS}, {OMP} and {OJS OMP} are
 * the other apps'; S3 reads the press's ONIX reminder absent.
 * Spec: lines/stable-3_5_0/docs/specs/U63-import-export.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A8: S4's and S14's further "Errors occured:" lines are left unread.
 * - A35: no test presses Enter in the export list's search box.
 * - A36: S3 answers the question on leaving after a search, unasserted.
 * - OPS1: S3 reads that the "Sections" filters are there, never presses one.
 * - A1, A4, A6, A7, A11–A16, A19–A25, A27–A34, A37–A43: not on these
 *   scenarios' paths. OJS1, OJS5, OJS6, OJS8, OJS10, OJS12–OJS21, OMP1–OMP3,
 *   OMP5, OMP6, OMP8–OMP11: the journal's and the press's.
 *
 * Seeding (footnote sc): S2 reads `publicknowledge` with the OPS roster
 * (`assistant.rita` is the Editorial Board Member; a preprint server has no
 * Reviewer); every other scenario seeds its own scratch servers with `POST
 * scenarios/context` (a principal contact, a throwaway Preprint Server
 * Manager named in both servers of S4 and S14, and one `sections[]` entry,
 * the default section as itself, without which "Title & Abstract" answers
 * with an error on this version) and `POST scenarios/submission`. A seeded
 * preprint without `published` waits in Production; its submitter's
 * contributor entry has no Country. What no key makes is done on screen:
 * S4's data availability statement and second contributor. S14's "Nabbed
 * Notes" is stripped of its abbreviation through the app's query builder in
 * the PHP CLI (`deleteSectionAbbrev`), the state no screen makes. The files
 * a test imports are written by the test into its own output folder, from
 * an export it made on screen.
 * Scratch names carry the test's tag.
 *
 * Every absence is read settled (the list's own fetch, the landing after
 * an action) and paired with a positive control taken the same way (M4,
 * M6); the mail catcher's silence is bounded by a message the test asks
 * for (A8). No results tab is ever pressed again (spec Rule 9: it would
 * import the file once more). Waits are web-first or bounded by the
 * screen's own answer (A5).
 */
const fs = require('fs');
const {execFileSync} = require('child_process');
const {test, expect} = require('../support/fixtures.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {EditorialDashboardPage} = require('../pages/EditorialDashboardPage.js');
const {GalleyFilesPage} = require('../pages/SubmissionFilesPages.js');
const {PreprintScreen, PreprintPage} = require('../pages/PublicationPages.js');
const {ContributorsScreen} = require('../pages/ContributorPages.js');
const {ArchivePage, SectionsTab} = require('../../../../shared/playwright/pages/SectionsPages.js');
const {PagePrompts} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {
    ToolsPage,
    NativeXmlPage,
    sideMenuEntry,
    expectSideMenu,
    deniedSentence,
    resultLines,
    nativeWithUnknownElement,
    nativeWithContributor,
    nativeWithUnknownSection,
    whole,
    loose,
} = require('../../../../shared/playwright/pages/ImportExportPages.js');

const T = 30_000;
const SERVER = 'publicknowledge';

// ---- the OPS words ------------------------------------------------------------------
/** Native XML Plugin's labels on a preprint server (Fields). */
const NATIVE = {exportTab: 'Export Preprints', exportButton: 'Export Preprints', importResults: 'Import Results'};
/** The Tools list's lines, in no fixed order (Rule 2; Fields). */
const TOOL_LINES = [
    'Crossref XML Export Plugin: Export preprint metadata in Crossref XML format.',
    "Native XML Plugin: Import and export submissions in OPS's native XML format.",
];
const TOOL_NAMES = TOOL_LINES.map((l) => l.slice(0, l.indexOf(':')));
/** The journal's and the press's tools a preprint server does not list (Purpose; Fields). */
const NOT_LISTED = [
    'Users XML Plugin',
    'DOAJ Export Plugin',
    'PubMed XML Export Plugin',
    'DataCite Export/Registration Plugin',
    'Tab Delimited Content Import Plugin',
    'ONIX 3.0 Monograph Export Plugin',
];
const NATIVE_TABS = ['Import', 'Export Preprints'];
const EXPORT_RESULTS = 'Export Submissions Results';
const EXPORTED = 'The export completed successfully. Download the exported file from the button below.';
const IMPORTED = 'The import completed successfully. The following items were imported:';
const FAILED = 'The process failed. Check below for errors/warnings.';
const EMPTY_FILE = 'File size error.';
const ONIX_REMINDER = /missing some required information for ONIX metadata/;
const PREPRINT_LABELS = {publicationGroup: 'Preprint'};

const OKAPI = 'Okapi field notes';
const QUOKKA = 'Quokka survey';
const AXOLOTL = 'Axolotl limb memory';
const WOMBAT = 'Wombat notes';
const PUFFIN = 'Puffin colony notes';
const EGRET = 'Egret count';
const KEA = 'Kea notes';
const LEMUR = 'Lemur notes';
const NUMBAT = 'Numbat notes';
const GECKO = 'Gecko notes';
const MINK = 'Mink notes';
/** The throwaway S14's "Gecko notes" file is written from. */
const HERON = 'Heron notes';
const NABBED = 'Nabbed Notes';
/** Ada Lovelace's ORCID iD on "Egret count" (S4, footnote sc). */
const ORCID = 'https://orcid.org/0000-0002-1825-0097';
const STATEMENT = 'Data on request from the station';
const PDF_GALLEY = {label: 'PDF', file: 'preprint.pdf'};
/** A new server's one section, named as it is (footnote sc). */
const PREPRINTS = {abbrev: 'PRE', title: 'Preprints', wordCount: 0};

/** Rule 16b's line on a preprint server (heading "Preprint"). */
const NO_ABBREV_LINE = (title, section) =>
    `The preprint "${title}" was exported without a section because its section "${section}" does not have an abbreviation. Add an abbreviation to the section and export the preprint again.`;
/** Rule 12a's two refusals on a preprint server. */
const NO_SECTION_LINE = (title) => `Nothing was imported because the preprint "${title}" does not have a section.`;
const UNKNOWN_SECTION_LINE = (abbrev, title) => `Nothing was imported because the section "${abbrev}" of the preprint "${title}" does not exist.`;

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u63${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/** A scratch server's principal contact (footnote sc). */
const contact = (tag) => ({contactName: 'Pat Contact', contactEmail: mailOf(`${tag}pc`), country: 'CA'});

/** A page as `username`. */
async function pageAs(asUser, username) {
    return (await asUser(username)).newPage();
}

/** A browser with nobody signed in (an explicit empty state, patterns.md lesson 8). */
async function freshPage(browser, baseURL) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    return context.newPage();
}

/**
 * The mail catcher's silence for `others`, bounded by a positive control:
 * a password reset for the server's own manager, asked on the server's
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
    await expect(native.downloadButton(panel)).toBeVisible();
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

/**
 * A refused import's results panel (Rules 11, 12a): "The process failed…",
 * "Errors occured:", "Generic Items" and `line`, listed once.
 */
async function expectRefused(panel, line) {
    await expect(panel).toContainText(FAILED);
    await expect(panel).toHaveText(new RegExp(`${loose(FAILED)}\\s*Errors occured:\\s*Generic Items\\s*${loose(line)}`));
    await expect(resultLines(panel).filter({hasText: whole(line)})).toHaveCount(1);
}

/** `phrase` finds nothing on a Dashboard's active list, whose search finds "Okapi field notes" the same way. */
async function expectNotOnDashboard(dashboard, phrase) {
    await dashboard.gotoView('active');
    await dashboard.typeSearch('Okapi');
    await expect(dashboard.row(OKAPI)).toHaveCount(1, {timeout: T});
    await dashboard.typeSearch(phrase);
    await expect(dashboard.noItemsRow()).toHaveCount(1, {timeout: T});
}

/**
 * Delete a section's abbreviation (every locale) on a scratch server: the
 * state an earlier version of the application left (S14, Rule 16b), which
 * no screen and no scenario key makes. It runs through the app's own query
 * builder in the PHP CLI, on the fleet's config (PKP_CONFIG_FILE), so it
 * holds on every database the suites run on (PRINCIPLES D8). Returns the
 * rows deleted.
 */
function deleteSectionAbbrev(contextPath, abbrev) {
    const code = `
        define('INDEX_FILE_LOCATION', getcwd() . '/index.php');
        require 'lib/pkp/classes/cliTool/CommandLineTool.php';
        \\APP\\core\\Application::get();
        [$path, $abbrev] = json_decode($argv[1], true);
        $db = '\\Illuminate\\Support\\Facades\\DB';
        $serverId = $db::table('servers')->where('path', $path)->value('server_id');
        $sectionId = $db::table('section_settings as s')
            ->join('sections as x', 'x.section_id', '=', 's.section_id')
            ->where('x.server_id', $serverId)->where('s.setting_name', 'abbrev')->where('s.setting_value', $abbrev)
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

test.describe('Import & export', () => {
    test("S1: the Tools page, its list and a tool's page", async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(120_000);
        const tag = makeTag('s1', testInfo);
        const manager = `${tag}mg`;
        await opsApi.createContext({tag, context: contact(tag), users: [user(manager, 'Mona', 'Manager', ['manager'])]});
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
        // description, the preprint server's two lines (Rule 2; Fields).
        await tools.expectLineSet(TOOL_LINES);
        for (const name of TOOL_NAMES) {
            await expect(tools.toolLink(name), name).toBeVisible();
        }

        // Control: no "Users XML Plugin" line (nor the journal's other
        // tools); the list holds its two lines alone, read beside them
        // (Purpose; Fields).
        await expect(tools.line('Native XML Plugin')).toBeVisible();
        for (const name of NOT_LISTED) {
            await expect(tools.line(name), name).toHaveCount(0);
            await expect(tools.toolLink(name), name).toHaveCount(0);
        }
        await expect(tools.lines()).toHaveCount(TOOL_LINES.length);

        // A tool's page: heading, trail, the tabs "Import" (open) and "Export
        // Preprints", the "Import" box; the trail's "Tools" returns (Rules 4,
        // 7; Fields).
        await tools.openTool('Native XML Plugin');
        const native = new NativeXmlPage(page, tag, NATIVE);
        await expect(native.trail()).toHaveText(/^\s*Tools\s*\/\s*Native XML Plugin\s*$/);
        await expect(native.trailToolsLink()).toBeVisible();
        await native.expectTabs(NATIVE_TABS);
        await native.expectSelected('Import');
        await expect(native.uploadHeading()).toBeVisible();
        await expect(native.uploadButton()).toBeVisible();
        await expect(native.dropHint()).toBeVisible();
        await expect(native.importButton()).toBeVisible();
        await native.trailToolsLink().click();
        await tools.expectLoaded();
        await tools.expectLineSet(TOOL_LINES);
    });

    test('S2: roles kept off the Tools page', async ({browser, baseURL, asUser}) => {
        test.setTimeout(120_000);
        const toolsUrl = `/index.php/${SERVER}/management/tools`;
        const nativeUrl = `/index.php/${SERVER}/management/importexport/plugin/NativeImportExportPlugin`;

        // The Section Editor (the server's Moderator): no "Tools" in the side
        // menu (its other entries on screen); both addresses answer the
        // access-denied page (Actors rows 1–2).
        const ana = await pageAs(asUser, 'sectioneditor.ana');
        await ana.goto(`/index.php/${SERVER}/user/profile`);
        await expectSideMenu(ana);
        await expect(sideMenuEntry(ana, 'Editor Dashboard')).toHaveCount(1);
        await expect(sideMenuEntry(ana, 'Tools')).toHaveCount(0);
        for (const url of [toolsUrl, nativeUrl]) {
            await ana.goto(url);
            await expect(deniedSentence(ana), url).toBeVisible();
        }

        // Editorial Board Member, Author, Reader: the same page at both
        // addresses (Actors rows 1–2).
        for (const username of ['assistant.rita', 'author.alex', 'reader.rosa']) {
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

        // Control: the Preprint Server Manager opens both (Actors rows 1–2).
        const maya = await pageAs(asUser, 'manager.maya');
        const tools = new ToolsPage(maya, SERVER);
        await tools.goto();
        await expect(tools.tab('Import/Export')).toHaveAttribute('aria-selected', 'true');
        await expect(tools.line('Native XML Plugin')).toBeVisible();
        const native = new NativeXmlPage(maya, SERVER, NATIVE);
        await native.goto();
        await native.expectSelected('Import');
    });

    test('S3: exporting submissions', async ({asUser, opsApi, appContext}, testInfo) => {
        test.setTimeout(180_000);
        const tag = makeTag('s3', testInfo);
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        await opsApi.createContext({
            tag,
            context: contact(tag),
            sections: [PREPRINTS],
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
        });
        const okapi = await opsApi.createSubmission({tag: `${tag}ok`, context: tag, submitter: ada, title: OKAPI});
        const quokka = await opsApi.createSubmission({tag: `${tag}qu`, context: tag, submitter: ada, title: QUOKKA});
        await opsApi.createSubmission({tag: `${tag}ax`, context: tag, submitter: ada, title: AXOLOTL, galleys: [PDF_GALLEY], published: true});
        const all = [OKAPI, QUOKKA, AXOLOTL];
        const page = await pageAs(asUser, manager);
        const prompts = new PagePrompts(page);
        const native = new NativeXmlPage(page, tag, NATIVE);
        const list = native.list;

        // The export tab: the list titled "Preprints" with its search box and
        // "Filters"; three lines, each a box, the title and "View"; "Select
        // All" and "Export Preprints" under it (Rule 14; Fields). No ONIX
        // reminder on a preprint server, read beside the loaded list (Rule
        // 19).
        await native.goto();
        await native.openExportTab();
        await expect(list.title()).toHaveText('Preprints');
        await expect(list.searchBox()).toBeVisible();
        await expect(list.filtersButton()).toBeVisible();
        await list.expectTitles(all);
        for (const title of all) {
            await expect(list.box(title), title).not.toBeChecked();
            await expect(list.viewLink(title), title).toBeVisible();
        }
        await expect(list.selectButton()).toHaveText('Select All');
        await expect(list.exportButton()).toBeVisible();
        await expect(list.panel.getByText(ONIX_REMINDER)).toHaveCount(0);

        // "Select All": every line ticked, "Select None"; pressed, every line
        // unticked (Rule 15).
        await list.selectButton().click();
        for (const title of all) await expect(list.box(title), title).toBeChecked();
        await expect(list.selectButton()).toHaveText('Select None');
        await list.selectButton().click();
        for (const title of all) await expect(list.box(title), title).not.toBeChecked();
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
        // downloads again; that one closed too, "Export Preprints" shows
        // (Rules 15, 17; Fields).
        await native.openExportTab();
        await list.selectButton().click();
        await expect(list.selectButton()).toHaveText('Select None');
        await list.selectButton().click();
        for (const title of all) await expect(list.box(title), title).not.toBeChecked();
        await list.box(OKAPI).check();
        await list.pressExport(native);
        await expect(native.tabsNamed(EXPORT_RESULTS)).toHaveCount(2);
        await native.closeResultsTab(EXPORT_RESULTS);
        await native.expectTabs([...NATIVE_TABS, EXPORT_RESULTS]);
        await native.expectSelected(EXPORT_RESULTS);
        const again = native.visiblePanel();
        await expect(native.downloadButton(again)).toBeVisible();
        expect((await native.download(again)).name).toMatch(/\.xml$/);
        await native.closeResultsTab(EXPORT_RESULTS);
        await native.expectTabs(NATIVE_TABS);
        await native.expectSelected('Export Preprints');

        // "Filters": the panel's groups; "Production" alone under "Stages"
        // (the journal's and the press's stages read absent beside it), one
        // line per section, not pressed (OPS1); the days slider at 30, greyed
        // out until "+" and again after it is pressed once more (Fields).
        await list.expectLoaded();
        await list.openFilters();
        await expect(list.sidebarHeadings()).toHaveText(['Stages', 'Activity', 'Sections']);
        await expect(list.filterButton('Production')).toBeVisible();
        for (const stage of ['Submission', 'Review', 'Internal Review', 'External Review', 'Copyediting']) {
            await expect(list.filterButton(stage), stage).toHaveCount(0);
        }
        await expect(list.filterButton('Preprints')).toBeVisible();
        await expect(list.activitySlider()).toHaveValue('30');
        await expect(list.activitySlider()).toBeDisabled();
        await list.pressActivityFilter(list.addActivityFilterButton());
        await expect(list.activitySlider()).toBeEnabled();
        await list.pressActivityFilter(list.clearActivityFilterButton());
        await expect(list.activitySlider()).toBeDisabled();

        // The stages: "Production" pressed, its line on: all three listed,
        // the posted one among them (Rule 14a).
        await list.expectTitles(all);
        await expect(list.filterButton('Production')).not.toHaveClass(/-isActive/);
        await list.pressFilter('Production');
        await expect(list.filterButton('Production')).toHaveClass(/-isActive/);
        await list.expectTitles(all);

        // "View" opens the submission's workflow (Rule 14).
        await list.viewLink(OKAPI).click();
        const workflow = new WorkflowPage(page, tag, {appContext, labels: PREPRINT_LABELS});
        await workflow.expectOpen(okapi.submissionId);
        await expect(workflow.titleLine()).toContainText(OKAPI);

        // The search narrows as the typing stops: part of a word, one of two
        // words, a submission's number (Rule 14). Enter is not pressed (A35);
        // the page is then left, the browser's question answered by
        // `prompts` and not asserted (A36).
        await native.goto();
        await native.openExportTab();
        await list.expectTitles(all);
        await list.search('kapi');
        await list.expectTitles([OKAPI]);
        await list.search('Okapi Axolotl');
        await list.expectTitles([OKAPI, AXOLOTL]);
        await list.search(String(quokka.submissionId));
        await expect(list.item(QUOKKA)).toHaveCount(1);
        await new ToolsPage(page, tag).goto();
        expect(prompts.seen.filter((p) => p.type !== 'beforeunload'), 'no other question').toEqual([]);

        // Control: the downloaded file holds no "Quokka survey", which was not
        // ticked (Rule 16).
        expect(file.text).not.toContain(QUOKKA);
    });

    test('S4: importing submissions from another journal', async ({browser, baseURL, asUser, opsApi, pkpMail}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s4', testInfo);
        const a = `${tag}a`;
        const b = `${tag}b`;
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        const server = {metadata: {dataAvailability: 'request'}, sections: [PREPRINTS]};
        await opsApi.createContext({
            tag: a,
            context: contact(a),
            ...server,
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
        });
        await opsApi.createContext({tag: b, context: contact(b), ...server, users: [{username: manager, roles: ['manager']}]});
        // The submitter's contributor record carries no Country: the
        // throwaway account has none (footnote sc).
        const okapi = await opsApi.createSubmission({tag: `${a}ok`, context: a, submitter: ada, title: OKAPI, galleys: [PDF_GALLEY]});
        const puffin = await opsApi.createSubmission({tag: `${a}pf`, context: a, submitter: ada, title: PUFFIN});
        const egret = await opsApi.createSubmission({
            tag: `${a}eg`,
            context: a,
            submitter: ada,
            title: EGRET,
            galleys: [PDF_GALLEY],
            published: true,
            author: {orcid: ORCID, orcidIsVerified: true},
        });
        const page = await pageAs(asUser, manager);
        // A's tool and every read go through a second page.
        const side = await page.context().newPage();

        // A's data availability statement and Ben Okafor, made on screen: no
        // scenario key sets either (footnote sc).
        const screenA = new PreprintScreen(side, a);
        await screenA.openPublicationPage(okapi.submissionId, 'Metadata');
        await screenA.typeStatement(STATEMENT);
        await screenA.saveForm();
        await screenA.gotoEditorial(puffin.submissionId);
        const contributors = new ContributorsScreen(side);
        await contributors.openFromWorkflow();
        const ben = {given: 'Ben', family: 'Okafor', email: mailOf(`${tag}ben`), country: 'Canada', url: 'https://example.org/ben'};
        let form = await contributors.openAddPanel();
        await contributors.fillPerson(ben);
        await contributors.fillRichText('biography', 'en', 'Counts puffins.');
        await contributors.saveContributor(form);
        await expect(contributors.roleBadge('Ben Okafor', 'Author')).toBeVisible();

        // A's file: "Okapi field notes" exported and downloaded (Rule 16);
        // its results tab says nothing of the statement (Rule 20a).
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
        const wombatFile = write('wombat-unknown-element.xml', nativeWithUnknownElement(exported.text, {element: 'preprint', from: OKAPI, to: WOMBAT}));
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
        // "Production"; its workflow shows the contributor and, on the
        // "Galleys" page, its file's galley (Rule 10).
        const dashB = new EditorialDashboardPage(side, b);
        await dashB.gotoView('active');
        const row = dashB.row(OKAPI);
        await expect(row).toHaveCount(1, {timeout: T});
        await expect(row.getByRole('cell').first()).toHaveText(new RegExp(`^\\s*${number}\\s*$`));
        await expect(dashB.stageCell(row)).toContainText('Production');
        const copy = new PreprintScreen(side, b);
        await copy.gotoEditorial(number);
        await expect(copy.contributorsLine()).toContainText('Lovelace');
        const galleys = new GalleyFilesPage(side, copy);
        await galleys.select();
        await expect(galleys.nameLink(PDF_GALLEY.label)).toBeVisible();

        // The data availability statement did not come along: empty on the
        // copy's "Metadata", as typed on A's (Rule 20a).
        await copy.selectPage('Metadata');
        await copy.expectStatement('');
        await screenA.openPublicationPage(okapi.submissionId, 'Metadata');
        await screenA.expectStatement(`<p>${STATEMENT}</p>`);

        // Contributors and their roles: "Puffin colony notes" moved; on the
        // copy's "Contributors" Ada and Ben, Ben's form as he was in A. A
        // preprint server's one Author role shows as the row's badge, the
        // form offering no choice (Rules 12c, 20c).
        const puffinFile = write('puffin-from-a.xml', (await exportAlone(nativeA, PUFFIN)).text);
        const puffinNumber = await importedNumber(await importFile(nativeB, puffinFile), PUFFIN);
        await copy.gotoEditorial(puffinNumber);
        await contributors.openFromWorkflow();
        await expect(contributors.rows()).toHaveCount(2, {timeout: T});
        await expect(contributors.row('Ada Lovelace')).toHaveCount(1);
        await expect(contributors.roleBadge('Ben Okafor', 'Author')).toBeVisible();
        form = await contributors.openEditPanel('Ben Okafor');
        await expect(contributors.input('givenName', 'en')).toHaveValue(ben.given);
        await expect(contributors.input('familyName', 'en')).toHaveValue(ben.family);
        await expect(contributors.input('email')).toHaveValue(ben.email);
        await expect(contributors.input('country').locator('option:checked')).toHaveText(ben.country);
        await expect(contributors.input('url')).toHaveValue(ben.url);
        await expect(contributors.richTextBody('biography', 'en')).toHaveText('Counts puffins.', {timeout: T});
        await contributors.closePanel(form);

        // A published submission's copy: "Egret count" under "Published" in
        // B, and, pressed in "Archives" on B's public site, its page with its
        // author's iD "(unauthenticated)"; A's page shows the iD without that
        // word (Rules 10, 20c).
        const egretFile = write('egret-from-a.xml', (await exportAlone(nativeA, EGRET)).text);
        const egretNumber = await importedNumber(await importFile(nativeB, egretFile), EGRET);
        await dashB.gotoView('published');
        await expect(dashB.row(EGRET)).toHaveCount(1, {timeout: T});
        const visitor = await freshPage(browser, baseURL);
        const orcid = visitor.locator('.authors .orcid');
        const archive = new ArchivePage(visitor, b);
        await archive.goto();
        await expect(archive.heading()).toHaveText(whole('Archives'));
        await archive.items().getByRole('link', {name: EGRET, exact: true}).click();
        await expect(visitor).toHaveURL(new RegExp(`/${b}/(en/)?preprint/view/${egretNumber}$`));
        await expect(visitor.getByRole('heading', {name: EGRET, exact: true, level: 1})).toBeVisible();
        await expect(orcid).toHaveCount(1);
        await expect(orcid).toContainText(ORCID);
        await expect(orcid).toContainText('(unauthenticated)');
        await new PreprintPage(visitor, a).open(egret.submissionId, EGRET);
        await expect(orcid).toHaveCount(1);
        await expect(orcid).toContainText(ORCID);
        await expect(orcid).not.toContainText('unauthenticated');
        await visitor.context().close();

        // A file that does not match the format: "The process failed…", then
        // "Errors occured:" and "Validation errors:", each with lines; no
        // "Wombat notes" on B's Dashboard (Rule 11).
        const failed = await importFile(nativeB, wombatFile);
        await expect(failed).toContainText(FAILED);
        await expect(failed).toHaveText(/The process failed\. Check below for errors\/warnings\.\s*Errors occured:\s*\S[\s\S]*Validation errors:\s*\S/);
        await expect(failed.locator('h2').filter({hasText: /^\s*Validation errors:\s*$/}).locator('+ ul > li').first()).toBeVisible();
        await expectNotOnDashboard(dashB, 'Wombat');

        // A contributor role B lacks: "The process failed…", under "Errors
        // occured:" the two lines; no "Lemur notes" on B's Dashboard (Rules
        // 11, 12c).
        const roleless = await importFile(nativeB, lemurFile);
        await expect(roleless).toContainText(FAILED);
        await expect(roleless).toHaveText(
            /Errors occured:[\s\S]*Process failed to parse authors[\s\S]*The import file includes an author '[^']*(Lena|Moss)[^']*', with the user group 'Quokka Wrangler'\. There is no user group defined in the destination installation with a user group with this name\./
        );
        await expectNotOnDashboard(dashB, 'Lemur');

        // A contributor with no email: imported, no line naming Kea Moana
        // (other lines name the submission's title and are left unread, A8);
        // the copy's form refuses "Save" with its email box empty and takes
        // it once an email is typed (Rule 12b).
        const keaResults = await importFile(nativeB, keaFile);
        const keaNumber = await importedNumber(keaResults, KEA);
        await expect(resultLines(keaResults).filter({hasText: /Moana|author Kea\b|e-?mail/i})).toHaveCount(0);
        await copy.gotoEditorial(keaNumber);
        await contributors.openFromWorkflow();
        form = await contributors.openEditPanel('Kea Moana');
        await expect(contributors.input('givenName', 'en')).toHaveValue('Kea');
        await expect(contributors.input('email')).toHaveValue('');
        await contributors.saveRefused(form, contributors.fieldError(form, 'email').filter({hasText: 'This field is required.'}));
        await contributors.fillPerson({email: mailOf(`${tag}kea`)});
        await contributors.saveContributor(form);
        form = await contributors.openEditPanel('Kea Moana');
        await expect(contributors.input('email')).toHaveValue(mailOf(`${tag}kea`));
        await contributors.closePanel(form);

        // Control: A's Dashboard still lists "Okapi field notes" in
        // "Production" (Side effects bullet 3); no email from the imports
        // (Rule 10; Side effects bullet 1).
        const dashA = new EditorialDashboardPage(side, a);
        await dashA.gotoView('active');
        const rowA = dashA.row(OKAPI);
        await expect(rowA).toHaveCount(1, {timeout: T});
        await expect(rowA.getByRole('cell').first()).toHaveText(new RegExp(`^\\s*${okapi.submissionId}\\s*$`));
        await expect(dashA.stageCell(rowA)).toContainText('Production');
        await expectNoMailBesidesControl(browser, baseURL, pkpMail, a, manager, [ada, `${tag}ben`, `${tag}kea`]);
    });

    test('S14: sections in a Native XML file', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s14', testInfo);
        const a = `${tag}a`;
        const b = `${tag}b`;
        const manager = `${tag}mg`;
        const ada = `${tag}al`;
        // A: "Preprints" and "Nabbed Notes" (NAB), "Numbat notes" posted in
        // the second and the throwaway the "Gecko notes" file is written
        // from in the first; B with its one section "Preprints" (footnote
        // sc).
        await opsApi.createContext({
            tag: a,
            context: contact(a),
            sections: [PREPRINTS, {abbrev: 'NAB', title: NABBED}],
            users: [user(manager, 'Mona', 'Manager', ['manager']), user(ada, 'Ada', 'Lovelace', ['author'])],
        });
        await opsApi.createContext({tag: b, context: contact(b), sections: [PREPRINTS], users: [{username: manager, roles: ['manager']}]});
        await opsApi.createSubmission({tag: `${a}nb`, context: a, submitter: ada, title: NUMBAT, section: 'NAB', galleys: [PDF_GALLEY], published: true});
        await opsApi.createSubmission({tag: `${a}hr`, context: a, submitter: ada, title: HERON, galleys: [PDF_GALLEY]});
        // "Nabbed Notes" loses its abbreviation, the state no screen makes
        // (Rule 16b; footnote sc).
        expect(deleteSectionAbbrev(a, 'NAB'), 'the abbreviation rows of "Nabbed Notes" deleted').toBeGreaterThan(0);

        // `page` holds B's tool; A's pages and every read go through `side`.
        const page = await pageAs(asUser, manager);
        const side = await page.context().newPage();
        const nativeA = new NativeXmlPage(side, a, NATIVE);
        const nativeB = new NativeXmlPage(page, b, NATIVE);
        const write = (name, xml) => {
            const file = testInfo.outputPath(name);
            fs.writeFileSync(file, xml);
            return file;
        };
        const heronXml = (await exportAlone(nativeA, HERON)).text;
        const geckoFile = write(
            'gecko-mink.xml',
            nativeWithUnknownSection(heronXml, {element: 'preprint', from: HERON, first: GECKO, second: MINK, sectionRef: 'ZZZ'})
        );

        // The export's warning: "Numbat notes" ticked alone and exported:
        // the success sentence, then "Warnings encountered:", "Preprint" and
        // the no-abbreviation line; the file downloads (Rules 16, 16b).
        const warned = await exportAlone(nativeA, NUMBAT);
        await expect(warned.panel).toHaveText(
            new RegExp(`${loose(EXPORTED)}[\\s\\S]*Warnings encountered:\\s*Preprint\\s*${loose(NO_ABBREV_LINE(NUMBAT, NABBED))}`)
        );
        await expect(resultLines(warned.panel).filter({hasText: whole(NO_ABBREV_LINE(NUMBAT, NABBED))})).toHaveCount(1);
        expect(warned.text).toContain(NUMBAT);
        const numbatFile = write('numbat-no-section.xml', warned.text);

        // Imported with no section: "The process failed…", "Errors
        // occured:", "Generic Items" and the no-section line (Rules 11, 12a,
        // 20).
        await expectRefused(await importFile(nativeB, numbatFile), NO_SECTION_LINE(NUMBAT));

        // A section B lacks, after a good submission, on the same page
        // ("Change File"): refused whole with the refusal line; the other
        // lines are left unread (A8) (Rules 11, 12a).
        await expectRefused(await importFile(nativeB, geckoFile, {again: false}), UNKNOWN_SECTION_LINE('ZZZ', MINK));

        // B's Dashboard and its export list hold no submission, neither
        // active nor published (Rules 11, 12a); A's, read the same way, hold
        // one of each (the positive control).
        const dashA = new EditorialDashboardPage(side, a);
        const dashB = new EditorialDashboardPage(side, b);
        for (const [view, heading, title] of [['active', 'Active submissions', HERON], ['published', 'Published', NUMBAT]]) {
            await dashA.gotoView(view);
            await dashA.expectViewHeading(heading, 1);
            await expect(dashA.row(title)).toHaveCount(1);
            await dashB.gotoView(view);
            await dashB.expectViewHeading(heading, 0);
            await expect(dashB.noItemsRow()).toHaveCount(1);
        }
        await nativeA.gotoExportList();
        await nativeA.list.expectTitles([NUMBAT, HERON]);
        const nativeBList = new NativeXmlPage(side, b, NATIVE);
        await nativeBList.gotoExportList();
        await expect(nativeBList.list.emptyLine()).toBeVisible();
        await expect(nativeBList.list.items()).toHaveCount(0);

        // The abbreviation added: Settings › Server › "Sections", "Edit" on
        // "Nabbed Notes" (its box empty), NAB typed and saved; "Numbat notes"
        // exported again: no "exported without a section" line beside the
        // success sentence; that file refused by B, its section "NAB" missing
        // (Rules 12a, 16b, 20).
        const sections = new SectionsTab(side, a);
        await sections.goto();
        const win = await sections.openEdit(NABBED);
        await expect(win.box('abbrev[en]')).toHaveValue('');
        await win.type('abbrev[en]', 'NAB');
        const saved = await win.saveAndClose();
        expect(saved.ok(), 'the section saved').toBe(true);
        const clean = await exportAlone(nativeA, NUMBAT);
        await expect(clean.panel).not.toContainText(/was\s+exported\s+without\s+a\s+section/);
        const nabFile = write('numbat-nab.xml', clean.text);
        await expectRefused(await importFile(nativeB, nabFile), UNKNOWN_SECTION_LINE('NAB', NUMBAT));

        // Control: A's "Export Preprints" still lists "Numbat notes" (Rule 14;
        // Side effects bullet 3).
        await nativeA.gotoExportList();
        await nativeA.list.expectTitles([NUMBAT, HERON]);
    });
});
