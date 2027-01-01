// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U58-submission-intake-configuration.spec.js
 *
 * Submission intake configuration — OPS suite for stable-3_5_0, one test per
 * canonical scenario (S1–S7, all common), in the preprint server's own words
 * ("Preprints", "Preprint Text", "Preprint Components", "For Readers", "This
 * server …"). The bullets a scenario badges {OJS OMP} (scenario 2's Reviewer
 * and Author-and-Reviewer, scenario 4's "Make a Submission" block) have no
 * surface on a preprint server and are not run; scenario 4's {OPS} bullet,
 * the Reader's "New Submission", is.
 * Spec: lines/stable-3_5_0/docs/specs/U58-submission-intake-configuration.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * the spec's Coverage section is the record of everything else left out):
 * A1, A3, A4, A5, A6, A7, A8, A9, A10, A11, A12 (S7 leaves the window and
 * asserts nothing of its spinner), A15, A16, A17, A18, A19, A20, A21, A22
 * (S7 deletes the required component alone), A23, A24; on a journal's or a
 * press's screens only: OJS1, OMP3, OMP4 (its absence on a preprint server is
 * asserted in S5), OMP5, OMP6.
 *
 * Seeding: scenario endpoints only, as footnote s says. S1 reads the seeded
 * server `publicknowledge` signed out and changes nothing; S2–S7 each seed
 * a scratch server with throwaway accounts (`users[]`), S7 also an added
 * component ("Field Notes", the context's `components` key) and a
 * submission whose one galley carries "Data Set" (`galleys[].genre`); S3 and
 * S7 seed the Author's draft (`submitted: false`), which opens on "Details"
 * and is taken to "Upload Files" with "Continue". The draft's "Relation
 * status", which "Review" asks of every preprint and no scenario key sets, is
 * answered on "For Readers" on the way (S7). Every setting a scenario changes
 * is changed on the tabs themselves, the feature under test. On a preprint
 * server opening the start screen makes a user an Author, so only the Authors
 * and S4's throwaway Reader, whose side menu is the reading, open it.
 * Signed-out reads run in a browser context with an empty storage state
 * (patterns.md, parallel lesson 8); every actor has its own `asUser` context
 * and the file sets no default user. Every absence is read with a settled
 * locator beside a positive control taken the same way (M4, M6). The one
 * timed step is the scenario's own (the mouse resting on a notice, S6).
 * Nothing site-wide changes, so the suite runs in the parallel `ops` project.
 */
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {waitForJQueryIdle, legacyTabLoaded} = require('../support/legacy.js');
const {
    WorkflowSubmissionSettings,
    AboutSubmissionsPage,
    ComponentsList,
    saveShowingStatus,
    pageNotices,
    expectAtTopRight,
    restOnNotice,
    leaveNotice,
} = require('../../../../shared/playwright/pages/SubmissionIntakePages.js');
const {SettingsPages} = require('../../../../shared/playwright/pages/ContextIdentityPages.js');
const {EditorialChrome} = require('../../../../shared/playwright/pages/NavigationChromePages.js');
const {ReaderHeader} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {whole} = require('../../../../shared/playwright/pages/SectionsPages.js');
const {
    wizardUrl,
    expectStep,
    continueTo,
    setRelationStatus,
    openReview,
    reviewPanel,
    submitButton,
    STEPS,
} = require('../pages/SubmissionWizardPages.js');

const SERVER = 'publicknowledge';
const T = 30_000;
const PREPRINT_PDF = path.join(__dirname, '..', 'fixtures', 'files', 'preprint.pdf');

const LIST_TITLE = 'Preprint Components';
const MAIN_COMPONENT = 'Preprint Text';
const SECTION = 'Preprints';
const INSTALL_COMPONENTS = [
    'Preprint Text',
    'Research Instrument',
    'Research Materials',
    'Research Results',
    'Transcripts',
    'Data Analysis',
    'Data Set',
    'Source Texts',
    'Multimedia',
    'Image',
    'HTML Stylesheet',
    'Other',
];

const SIGNED_OUT_LINE = 'Login or Register to make a submission.';
const SIGNED_IN_LINE = 'Make a new submission or view your pending submissions.';
const NOT_ACCEPTING = 'This server is not accepting submissions at this time.';
/** The start screen of a server not accepting submissions: heading and notice alone (the notice's second sentence is U21's). */
const START_CLOSED = /^\s*Make a Submission\s+This server is not accepting submissions at this time\.( Visit the workflow settings to allow submissions\.)?\s*$/;
const DEFAULT_GUIDELINES_OPENING = 'Researchers are invited to submit a preprint to be posted on this server.';
const DEFAULT_CHECKLIST_OPENING = 'All submissions must meet the following requirements.';
const DEFAULT_UPLOAD_HELP_OPENING = 'Upload the preprint you would like to share.';
const SECTION_DEFAULT_POLICY = 'Section default policy';
const PARTS = ['Author Guidelines', 'Submission Preparation Checklist', SECTION, 'Privacy Statement'];
const NO_SUCH_ADDRESS = 'The requested URL was not recognized.';
const NO_PREPRINT_TEXT = 'You must upload at least one Preprint Text file.';

const SUBJECTS = 'Enable subject metadata';
const REFERENCES = 'Enable references metadata';
/** Every heading of the "Metadata" tab, in order. */
const METADATA_ITEMS = [
    'Keywords',
    'Subjects',
    'Disciplines',
    'Supporting Agencies',
    'Coverage',
    'Rights',
    'Source',
    'Type',
    'Competing Interests',
    'References',
    'Data Availability Statement',
    'Categories',
    'Publisher ID',
];
const LIBRARY_TAB = 'Preprint Server Library';
const DISABLE_HELP =
    'Prevent users from submitting new preprints to the server. Submissions can be disabled for individual server sections on the server sections settings page.';

const SIDE_TAB_NAMES = ['Disable Submissions', 'Author Guidance', 'Metadata', 'Components'];

const KEY_REFUSED =
    'The key can contain only alphanumeric characters, underscores, and hyphens, and must begin and end with an alphanumeric character.';
const KEY_TAKEN = 'The key already exists.';
const REQUIRED = 'This field is required.';
const FORM_CHANGED = 'The data on this form has changed. Do you wish to continue without saving?';
const DELETE_QUESTION = 'Are you sure you wish to delete this item? This action cannot be undone.';
const DELETE_REFUSED =
    'Before this component can be deleted, you must associate all related submission files with a different component.';
const RESTORE_QUESTION = 'Are you sure you wish to restore the defaults?';
const REQUIRE_YES = 'Yes, require submitting authors to upload one or more of these files.';
const REQUIRE_NO = 'No, allow new submissions without these files.';

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u58${scenario}o${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for a scratch server (users.md: `<username>@mail.test`). */
function account(tag, suffix, givenName, familyName, roles) {
    return {username: `${tag}${suffix}`, givenName, familyName, email: `${tag}${suffix}@mail.test`, roles};
}

/** A signed-out browser page (no inherited storage state). */
async function signedOutPage(browser, baseURL) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
    return context.newPage();
}

/** A page of an account's own authenticated context. */
async function pageAs(asUser, username) {
    return (await asUser(username)).newPage();
}

/** Open a backend landing page and wait for the side menu. */
async function openBackend(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/submissions`);
    await expect(page.getByRole('navigation', {name: 'Site Navigation'})).toBeVisible({timeout: T});
}

/** Every browser question a page asks from now on (answered: beforeunload accepted, the rest dismissed). */
function recordDialogs(page) {
    const asked = [];
    page.on('dialog', (d) => {
        asked.push(`${d.type()}: ${d.message()}`);
        (d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {});
    });
    return asked;
}

/** The components' address in the programming interface: not recognized, no component listed (Rule 28). */
async function expectNoComponentsAddress(page, contextPath) {
    const answer = await new ComponentsList(page).readComponentsAddress(contextPath);
    expect(answer.status).toBe(404);
    expect(answer.errorMessage).toBe(NO_SUCH_ADDRESS);
    expect(answer.names).toBeNull();
    await expect(page.locator('body')).not.toContainText(MAIN_COMPONENT);
}

/**
 * The Upload Files step's "Add File" on a preprint server (the legacy
 * galley grid, screen-notes ccK1): the galley label window's "Save", then
 * the upload wizard. Returns the upload window and its component list.
 */
async function openGalleyUpload(page, label) {
    const labelDialog = page.getByRole('dialog').filter({has: page.locator('#preprintGalleyForm')});
    await waitForJQueryIdle(page);
    for (let attempt = 0; ; attempt++) {
        await page.getByRole('link', {name: 'Add File', exact: true}).click();
        try {
            await expect(labelDialog.first()).toBeVisible({timeout: 5_000});
            break;
        } catch (error) {
            if (attempt >= 2) throw error;
        }
    }
    await labelDialog.locator('input[name="label"]').fill(label);
    await labelDialog.getByRole('button', {name: 'Save', exact: true}).click();
    const upload = page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')});
    const genreSelect = upload.locator('select[name="genreId"]').first();
    await expect(genreSelect).toBeVisible({timeout: T});
    return {upload, genreSelect};
}

/** The components an upload's list offers, by name (the empty prompt left out). */
async function offeredComponents(genreSelect) {
    await expect(genreSelect.locator('option').nth(1)).toBeAttached({timeout: T});
    return (await genreSelect.locator('option').allInnerTexts()).map((t) => t.trim()).filter(Boolean);
}

/** Finish the upload wizard with a component and the preprint fixture. */
async function completeGalleyUpload(page, upload, genreSelect, component, label) {
    await genreSelect.selectOption({label: component});
    await upload.locator('input[type="file"]').setInputFiles(PREPRINT_PDF);
    const continueButton = upload.getByRole('button', {name: 'Continue', exact: true});
    await expect(continueButton).toBeEnabled({timeout: T});
    await continueButton.click();
    // A step's panel pushes the footer button down when it lands (legacyTabLoaded).
    await legacyTabLoaded(upload, '2. Review Details');
    await upload.getByRole('button', {name: 'Continue', exact: true}).click();
    await legacyTabLoaded(upload, '3. Confirm');
    await upload.getByRole('button', {name: 'Complete', exact: true}).click();
    await expect(upload).toHaveCount(0, {timeout: T});
    await waitForJQueryIdle(page);
    await expect(page.locator('.submissionWizard').getByRole('link', {name: label}).first()).toBeVisible({timeout: T});
}

/** The Author's wizard from "Upload Files" to a checked "Review", "Relation status" answered on the way. */
async function continueToReview(page) {
    await continueTo(page, STEPS.contributors);
    await continueTo(page, STEPS.readers);
    await setRelationStatus(page);
    await openReview(page);
}

/** "Author Guidance": the copyright box's own label, found by the box it names. */
function copyrightLabel(page) {
    return page.locator('#instructions label[for^="submissionGuidanceSettings-copyrightNotice-control"]');
}

/** "Disable Submissions": the help under the side tab's heading. */
function disableHelp(wf) {
    return wf.sidePanel('Disable Submissions').locator('.pkpFormField__description').first();
}

/** The Profile page from the reader site's user menu, its side menu drawn. */
async function openProfileFromUserMenu(page, contextPath) {
    await page.goto(`/index.php/${contextPath}`);
    const header = new ReaderHeader(page);
    await header.open();
    await header.entry('View Profile').click();
    await page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: T});
    const chrome = new EditorialChrome(page);
    await chrome.waitSideMenu();
    return chrome;
}

test.describe('submission intake configuration (U58) — OPS', () => {
    test('S1: a visitor reads the "Submissions" page', {tag: '@smoke'}, async ({browser, baseURL}) => {
        const visitor = await signedOutPage(browser, baseURL);
        const subs = new AboutSubmissionsPage(visitor, SERVER, {locale: 'en'});

        // The page, from the header's "About" menu (Fields; Rules 22, 23a).
        await subs.gotoHome();
        await subs.openFromMenu();
        expect(await subs.breadcrumbTrail()).toEqual(['Home', 'Submissions']);
        await expect(subs.pageHeading()).toHaveText(whole('Submissions'));
        await subs.expectLine(SIGNED_OUT_LINE);

        // The parts, in order (Fields; Rule 24).
        expect(await subs.partHeadingNames()).toEqual(PARTS);
        expect(await subs.partText('Author Guidelines')).toMatch(new RegExp(`^${DEFAULT_GUIDELINES_OPENING.replace(/\./g, '\\.')}`));
        expect(await subs.partText('Submission Preparation Checklist')).toMatch(
            new RegExp(`^${DEFAULT_CHECKLIST_OPENING.replace(/\./g, '\\.')}`)
        );
        expect(await subs.partText(SECTION)).toBe(SECTION_DEFAULT_POLICY);
        await expect(subs.part('Privacy Statement')).toHaveCount(1);

        // Control: no "Copyright Notice" part and no "Edit" link, read on the
        // page whose four parts were just listed (Actors row 7; Rules 24, 25).
        await expect(subs.part('Copyright Notice')).toHaveCount(0);
        await expect(subs.editLinks()).toHaveCount(0);

        // "Login" opens the Login page (Rule 23a).
        await subs.noticeLink('Login').click();
        await visitor.waitForURL(/\/login(\?|$)/, {waitUntil: 'commit'});
        await expect(visitor.locator('form#login')).toBeVisible({timeout: T});
        await visitor.goBack();
        await expect(subs.pageHeading()).toBeVisible({timeout: T});

        // "Register" opens the server's Register page (Rule 23a).
        await subs.noticeLink('Register').click();
        await visitor.waitForURL(new RegExp(`/${SERVER}/(en/)?user/register`), {waitUntil: 'commit'});
        await expect(visitor.locator('.pkp_structure_main h1')).toHaveText(whole('Register'), {timeout: T});
    });

    test('S2: each role\'s links on the "Submissions" page', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const users = {
            manager: account(tag, 'mg', 'Mia', 'Manager', ['manager']),
            moderator: account(tag, 'se', 'Sam', 'Moderator', ['sectionEditor']),
            assistant: account(tag, 'as', 'Abe', 'Board', ['editorialBoardMember']),
            author: account(tag, 'au', 'Ada', 'Author', ['author']),
            reader: account(tag, 'rd', 'Rex', 'Reader', ['reader']),
        };
        await opsApi.createContext({tag, users: Object.values(users)});

        // The Journal Manager's page: the signed-in line, "Edit" beside the
        // three parts and not beside "Preprints" (Rules 23b, 25).
        const managerPage = await pageAs(asUser, users.manager.username);
        const manager = new AboutSubmissionsPage(managerPage, tag);
        await manager.gotoHome();
        await manager.openFromMenu();
        await manager.expectLine(SIGNED_IN_LINE);
        for (const part of ['Author Guidelines', 'Submission Preparation Checklist', 'Privacy Statement']) {
            await expect(manager.partEditLink(part), `"Edit" beside "${part}"`).toHaveCount(1);
        }
        await expect(manager.part(SECTION)).toHaveCount(1);
        await expect(manager.part(SECTION).locator('a.cmp_edit_link')).toHaveCount(0);
        await expect(manager.editLinks()).toHaveCount(3);

        // The Journal Manager's "Edit" links (Rule 25).
        const wf = new WorkflowSubmissionSettings(managerPage, tag, {listTitle: LIST_TITLE});
        for (const part of ['Author Guidelines', 'Submission Preparation Checklist']) {
            await manager.partEditLink(part).click();
            await wf.waitLoaded();
            await expect(wf.submissionTab).toHaveAttribute('aria-selected', 'true');
            await expect(wf.sideTab('Author Guidance')).toHaveAttribute('aria-selected', 'true', {timeout: T});
            await expect(wf.sidePanel('Author Guidance')).toBeVisible();
            // "Go back": the side tab writes its own history entry, so one
            // Back stays on the Settings page; the page is reopened instead.
            await manager.open();
        }
        const website = new SettingsPages(managerPage, tag);
        await manager.partEditLink('Privacy Statement').click();
        await managerPage.waitForURL(/\/management\/settings\/website/, {waitUntil: 'commit'});
        await expect(website.heading).toHaveText(whole('Website Settings'), {timeout: T});
        await expect(website.tab('Setup')).toHaveAttribute('aria-selected', 'true');
        await expect(managerPage.getByRole('tab', {name: 'Privacy Statement', exact: true})).toHaveAttribute('aria-selected', 'true', {
            timeout: T,
        });
        await website.privacyForm().ready();

        // The Journal Manager's pending submissions: the Dashboard on
        // "Assigned to me" (Rule 23b).
        await manager.open();
        await manager.noticeLink('view your pending submissions').click();
        await managerPage.waitForURL(/\/dashboard\/editorial/, {waitUntil: 'commit'});
        await expect(managerPage.locator('main h1').first()).toHaveText(/^\s*Assigned to me\b/, {timeout: T});

        // The Journal Manager at the components' address: not recognized; the
        // "Components" tab is where the list is (Actors row 8; Rule 28).
        await expectNoComponentsAddress(managerPage, tag);
        await wf.goto('Components');
        await expect(wf.components.row(MAIN_COMPONENT)).toHaveCount(1);

        // The Moderator and the assistant: the same line, no "Edit", and
        // "view your pending submissions" opens "Assigned to me" (Actors row
        // 7; Rules 23b, 25). The control for the absent links is the four
        // parts the same page lists.
        for (const who of [users.moderator, users.assistant]) {
            const page = await pageAs(asUser, who.username);
            const subs = new AboutSubmissionsPage(page, tag);
            await subs.gotoHome();
            await subs.openFromMenu();
            await subs.expectLine(SIGNED_IN_LINE);
            expect(await subs.partHeadingNames()).toEqual(PARTS);
            await expect(subs.editLinks(), `no "Edit" for ${who.familyName}`).toHaveCount(0);
            await subs.noticeLink('view your pending submissions').click();
            await page.waitForURL(/\/dashboard\/editorial/, {waitUntil: 'commit'});
            await expect(page.locator('main h1').first()).toHaveText(/^\s*Assigned to me\b/, {timeout: T});
        }

        // The Author's page: the same line, no "Edit"; "view your pending
        // submissions" opens "My Submissions" on "Active submissions";
        // "Make a new submission" the start screen with "Begin Submission"
        // (Actors rows 6, 7; Rules 23b, 25).
        const authorPage = await pageAs(asUser, users.author.username);
        const author = new AboutSubmissionsPage(authorPage, tag);
        await author.gotoHome();
        await author.openFromMenu();
        await author.expectLine(SIGNED_IN_LINE);
        await expect(author.part('Author Guidelines')).toHaveCount(1);
        await expect(author.editLinks()).toHaveCount(0);
        await author.noticeLink('view your pending submissions').click();
        await authorPage.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit'});
        await expect(authorPage.locator('main h1').first()).toHaveText(/^\s*Active submissions\b/, {timeout: T});
        // "Go back" (the dashboard rewrites its address as it loads).
        await author.open();
        await author.noticeLink('Make a new submission').click();
        await authorPage.waitForURL(new RegExp(`/${tag}/submission(\\?|$)`), {waitUntil: 'commit'});
        await expect(authorPage.getByRole('heading', {name: 'Make a Submission', level: 1})).toBeVisible({timeout: T});
        await expect(authorPage.getByRole('button', {name: /Begin Submission/})).toBeVisible({timeout: T});

        // The Author at the components' address: the same answer (Actors row
        // 8; Rule 28).
        await expectNoComponentsAddress(authorPage, tag);

        // Control: the Reader's page reads the same line with no "Edit", and
        // the same address answers the same (Actors rows 7, 8; Rules 23b, 25,
        // 28).
        const readerPage = await pageAs(asUser, users.reader.username);
        const reader = new AboutSubmissionsPage(readerPage, tag);
        await reader.gotoHome();
        await reader.openFromMenu();
        await reader.expectLine(SIGNED_IN_LINE);
        await expect(reader.part('Author Guidelines')).toHaveCount(1);
        await expect(reader.editLinks()).toHaveCount(0);
        await expectNoComponentsAddress(readerPage, tag);
    });

    test('S3: author guidance on the "Submissions" page and in the wizard', async ({browser, baseURL, asUser, opsApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s3', testInfo);
        const manager = account(tag, 'mg', 'Mia', 'Manager', ['manager']);
        const author = account(tag, 'au', 'Ada', 'Author', ['author']);
        await opsApi.createContext({tag, users: [manager, author]});
        const draft = await opsApi.createSubmission({tag: `${tag}d`, context: tag, submitter: author.username, submitted: false});

        // The visitor on the "Submissions" page, the Author on the draft's
        // "Upload Files" step.
        const visitorPage = await signedOutPage(browser, baseURL);
        const visitor = new AboutSubmissionsPage(visitorPage, tag);
        await visitor.open();
        const authorPage = await pageAs(asUser, author.username);
        await authorPage.goto(wizardUrl(tag, draft.submissionId));
        await expectStep(authorPage, STEPS.details);
        await continueTo(authorPage, STEPS.files);
        const authorMain = authorPage.getByRole('main');
        await expect(authorMain.getByText(DEFAULT_UPLOAD_HELP_OPENING)).toBeVisible({timeout: T});

        // "Workflow Settings" from the side menu: "Submission" › "Disable
        // Submissions", the four side tabs and no "Author Screening" (Fields;
        // Rules 1, 21; OPS2).
        const page = await pageAs(asUser, manager.username);
        const asked = recordDialogs(page);
        const wf = new WorkflowSubmissionSettings(page, tag, {listTitle: LIST_TITLE});
        await openBackend(page, tag);
        await wf.openFromSideMenu();
        await expect(wf.submissionTab).toHaveAttribute('aria-selected', 'true');
        await expect(wf.sideTab('Disable Submissions')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await expect(wf.sideTabs()).toHaveText(SIDE_TAB_NAMES.map(whole));
        await expect(wf.sideTab('Author Screening')).toHaveCount(0);

        // "Author Guidance": the default guidelines, an empty "Copyright
        // Notice", "For Readers" and no "For the Editors" or "For Reviewer
        // Suggestion" (Fields; OPS1).
        await wf.openSideTab('Author Guidance');
        const guidance = wf.guidance;
        expect(await guidance.text('Author Guidelines')).toMatch(new RegExp(`^${DEFAULT_GUIDELINES_OPENING.replace(/\./g, '\\.')}`));
        expect(await guidance.text('Copyright Notice')).toBe('');
        await expect(guidance.label('For Readers')).toHaveCount(1);
        await expect(guidance.label('For the Editors')).toHaveCount(0);
        await expect(guidance.label('For Reviewer Suggestion')).toHaveCount(0);

        // The copyright box's label: exactly "Copyright Notice", capital "N"
        // included (Fields; the retired OMP1's guard). The box's own label,
        // read by the box it names, compared case-sensitively.
        await expect(copyrightLabel(page)).toHaveCount(1);
        await expect(copyrightLabel(page)).toHaveText(/^\s*Copyright Notice\s*$/);

        // The browser's Back: through the side tab pressed before, then to the
        // address that names none, which leaves the open one; a reload there
        // opens "Disable Submissions" (Rule 1d).
        await wf.openSideTab('Metadata');
        await wf.browserBack('Author Guidance');
        await expect(wf.selectedSideTab()).toHaveText(whole('Author Guidance'));
        await expect(wf.sidePanel('Author Guidance')).toBeVisible();
        await wf.browserBack(null);
        await expect(wf.selectedSideTab()).toHaveText(whole('Author Guidance'));
        await expect(wf.sidePanel('Author Guidance')).toBeVisible();
        await wf.reload();
        await expect(wf.selectedSideTab()).toHaveText(whole('Disable Submissions'), {timeout: T});
        await wf.disableForm.ready();
        await wf.openSideTab('Author Guidance');

        // A reload keeps "Author Guidance" open (Rule 1a).
        await wf.reload();
        await expect(wf.selectedSideTab()).toHaveText(whole('Author Guidance'), {timeout: T});
        await guidance.ready();

        // Typed, not saved: kept through another tab of the page and another
        // side tab, never on the visitor's page, gone after a reload that
        // asks nothing (Rules 1a, 1b, 2a, 2b, 7).
        await guidance.type('Author Guidelines', 'Unsaved guidance');
        await wf.leaveToTopTabAndBack(LIBRARY_TAB);
        await expect(wf.selectedSideTab()).toHaveText(whole('Author Guidance'));
        await expect(wf.sidePanel('Author Guidance')).toBeVisible();
        expect(await guidance.text('Author Guidelines')).toBe('Unsaved guidance');
        await wf.openSideTab('Metadata');
        await wf.openSideTab('Author Guidance');
        expect(await guidance.text('Author Guidelines')).toBe('Unsaved guidance');
        await visitor.reload();
        expect(await visitor.partText('Author Guidelines')).toMatch(new RegExp(`^${DEFAULT_GUIDELINES_OPENING.replace(/\./g, '\\.')}`));
        await page.locator('main h1').first().click();
        await wf.reload();
        await expect(wf.selectedSideTab()).toHaveText(whole('Author Guidance'), {timeout: T});
        await guidance.ready();
        expect(await guidance.text('Author Guidelines')).toMatch(new RegExp(`^${DEFAULT_GUIDELINES_OPENING.replace(/\./g, '\\.')}`));
        expect(asked, 'the reload asks nothing').toEqual([]);

        // Another tab of the page and back: an unsaved tick on "Metadata"
        // kept through "Preprint Server Library" and "Submission", which
        // re-shows "Metadata"; a reload asks nothing, opens "Disable
        // Submissions" and drops the tick (Rules 1b, 2a, 2b).
        const md = wf.metadata;
        await wf.openSideTab('Metadata');
        await expect(md.box(SUBJECTS)).not.toBeChecked();
        await md.box(SUBJECTS).check();
        await expect(md.box(SUBJECTS)).toBeChecked();
        await wf.leaveToTopTabAndBack(LIBRARY_TAB);
        await expect(wf.selectedSideTab()).toHaveText(whole('Metadata'));
        await expect(wf.sidePanel('Metadata')).toBeVisible();
        await expect(md.box(SUBJECTS)).toBeChecked();
        await page.locator('main h1').first().click();
        await wf.reload();
        await expect(wf.selectedSideTab()).toHaveText(whole('Disable Submissions'), {timeout: T});
        await wf.disableForm.ready();
        expect(asked, 'the reload asks nothing').toEqual([]);
        await wf.openSideTab('Metadata');
        await expect(md.box(SUBJECTS)).not.toBeChecked();
        // Control: the keywords box, ticked at install, read on the same tab.
        await expect(md.box('Enable keyword metadata')).toBeChecked();
        await wf.openSideTab('Author Guidance');

        // Texts saved: "Saving", "Saved", no notice (Rule 2).
        await guidance.type('Author Guidelines', 'Send your manuscript as a Word file');
        await guidance.type('Before you begin', 'Read the guidelines first');
        await guidance.type('Submission Checklist', 'The manuscript is anonymised');
        await guidance.type('Upload Files', 'Upload the manuscript and its figures');
        await guidance.type('Copyright Notice', 'Authors keep the copyright of their work');
        await saveShowingStatus(page, guidance);

        // The visitor's page: the new texts, and "Copyright Notice" between
        // "Preprints" and "Privacy Statement" (Rules 7, 24).
        await visitor.reload();
        expect(await visitor.partText('Author Guidelines')).toBe('Send your manuscript as a Word file');
        expect(await visitor.partText('Submission Preparation Checklist')).toBe('The manuscript is anonymised');
        expect(await visitor.partText('Copyright Notice')).toBe('Authors keep the copyright of their work');
        expect(await visitor.partHeadingNames()).toEqual([
            'Author Guidelines',
            'Submission Preparation Checklist',
            SECTION,
            'Copyright Notice',
            'Privacy Statement',
        ]);

        // The Author's open draft keeps the text it loaded until reloaded;
        // the reload opens "Details", and "Continue" shows the new text (Rule
        // 7). The control is the default text still on the open step.
        await expect(authorMain.getByText(DEFAULT_UPLOAD_HELP_OPENING)).toBeVisible();
        await expect(authorMain.getByText('Upload the manuscript and its figures')).toHaveCount(0);
        await authorPage.reload();
        await expectStep(authorPage, STEPS.details);
        await continueTo(authorPage, STEPS.files);
        await expect(authorMain.getByText('Upload the manuscript and its figures')).toBeVisible({timeout: T});
        await expect(authorMain.getByText(DEFAULT_UPLOAD_HELP_OPENING)).toHaveCount(0);

        // The Author's start screen: "Before you begin" and the checklist
        // (Fields; Rule 7).
        const authorSubs = new AboutSubmissionsPage(authorPage, tag);
        await authorSubs.open();
        await authorSubs.noticeLink('Make a new submission').click();
        await authorPage.waitForURL(new RegExp(`/${tag}/submission(\\?|$)`), {waitUntil: 'commit'});
        await expect(authorPage.getByRole('heading', {name: 'Make a Submission', level: 1})).toBeVisible({timeout: T});
        await expect(authorMain.getByText('Read the guidelines first')).toBeVisible({timeout: T});
        await expect(authorMain.getByRole('group', {name: /Submission Checklist/}).getByText('The manuscript is anonymised')).toBeVisible();

        // "Edit" beside "Copyright Notice" opens "Author Guidance" (Rule 25).
        const managerSubs = new AboutSubmissionsPage(page, tag);
        await managerSubs.open();
        await managerSubs.partEditLink('Copyright Notice').click();
        await wf.waitLoaded();
        await expect(wf.submissionTab).toHaveAttribute('aria-selected', 'true');
        await expect(wf.sideTab('Author Guidance')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await guidance.ready();

        // "Author Guidelines" emptied: the part leaves the page (Rules 8, 24).
        await guidance.type('Author Guidelines', '');
        await saveShowingStatus(page, guidance);
        await visitor.reload();
        await expect(visitor.part('Author Guidelines')).toHaveCount(0);
        expect((await visitor.partHeadingNames())[0]).toBe('Submission Preparation Checklist');

        // "Privacy Statement" emptied: the part leaves the page (Rule 24;
        // Settings bullet 3).
        const website = new SettingsPages(page, tag);
        const privacy = await website.openWebsiteSetupTab('privacy');
        await privacy.typeRich('privacy-privacyStatement-control', '');
        await privacy.save();
        await visitor.reload();
        await expect(visitor.part('Privacy Statement')).toHaveCount(0);

        // Control: the same reload still shows the two parts whose texts are
        // set (Rule 24).
        expect(await visitor.partHeadingNames()).toEqual(['Submission Preparation Checklist', SECTION, 'Copyright Notice']);
        expect(await visitor.partText('Submission Preparation Checklist')).toBe('The manuscript is anonymised');
        expect(await visitor.partText('Copyright Notice')).toBe('Authors keep the copyright of their work');
    });

    test('S4: not accepting submissions', async ({browser, baseURL, asUser, opsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const manager = account(tag, 'mg', 'Mia', 'Manager', ['manager']);
        const author = account(tag, 'au', 'Ada', 'Author', ['author']);
        const reader = account(tag, 'rd', 'Rex', 'Reader', ['reader']);
        await opsApi.createContext({tag, users: [manager, author, reader]});

        // Accepting: the visitor's and the Author's lines (Rules 23a, 23b).
        const visitor = new AboutSubmissionsPage(await signedOutPage(browser, baseURL), tag);
        await visitor.open();
        await visitor.expectLine(SIGNED_OUT_LINE);
        const authorSubs = new AboutSubmissionsPage(await pageAs(asUser, author.username), tag);
        await authorSubs.open();
        await authorSubs.expectLine(SIGNED_IN_LINE);

        // "Disable Submissions": a heading and an unticked box of that name;
        // ticked and saved (Fields; Rules 2, 4).
        const page = await pageAs(asUser, manager.username);
        const wf = new WorkflowSubmissionSettings(page, tag, {listTitle: LIST_TITLE});
        await openBackend(page, tag);
        await wf.openFromSideMenu();
        await expect(wf.sideTab('Disable Submissions')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await wf.disableForm.ready();
        await expect(wf.disableHeading()).toBeVisible();
        await expect(wf.disableBox()).not.toBeChecked();
        await wf.disableBox().check();
        await saveShowingStatus(page, wf.disableForm);

        // The tab's help: the preprint server's sentence, "server sections"
        // its one link (Fields).
        await expect(disableHelp(wf)).toHaveText(whole(DISABLE_HELP), {useInnerText: true});
        await expect(disableHelp(wf).getByRole('link')).toHaveText([whole('server sections')]);

        // The visitor's page: the not-accepting sentence with no link
        // (Rules 4d, 23c).
        await visitor.reload();
        await visitor.expectLine(NOT_ACCEPTING);
        await expect(visitor.noticeLinks()).toHaveCount(0);

        // Control: at the visitor's page, before "Accepting again", the
        // parts still show under the sentence (Rules 4f, 24).
        expect(await visitor.partHeadingNames()).toEqual(PARTS);
        await expect(visitor.part('Author Guidelines')).toHaveCount(1);
        await expect(visitor.part('Submission Preparation Checklist')).toHaveCount(1);
        await expect(visitor.part('Privacy Statement')).toHaveCount(1);

        // The Author's page: the same sentence, no link (Rule 23c).
        await authorSubs.reload();
        await authorSubs.expectLine(NOT_ACCEPTING);
        await expect(authorSubs.noticeLinks()).toHaveCount(0);

        // The Journal Manager's page, from the header's "About" menu: the
        // same sentence (Rule 23c).
        const managerSubs = new AboutSubmissionsPage(page, tag);
        await managerSubs.gotoHome();
        await managerSubs.openFromMenu();
        await managerSubs.expectLine(NOT_ACCEPTING);
        await expect(managerSubs.noticeLinks()).toHaveCount(0);

        // The Reader's "New Submission": still in the side menu; pressed,
        // only the not-accepting notice; from the next page neither entry is
        // there (Rules 4a, 4b). Control: the Author's group the same menu now
        // holds.
        const readerPage = await pageAs(asUser, reader.username);
        let chrome = await openProfileFromUserMenu(readerPage, tag);
        await expect.poll(() => chrome.sideLabels()).toEqual(['New Submission']);
        await chrome.openSideEntry('New Submission');
        await readerPage.waitForURL(new RegExp(`/${tag}/submission(\\?|$)`), {waitUntil: 'commit'});
        const startMain = readerPage.getByRole('main');
        await expect(startMain.getByRole('heading', {name: 'Make a Submission', level: 1})).toBeVisible({timeout: T});
        await expect(startMain).toHaveText(START_CLOSED, {useInnerText: true, timeout: T});
        await expect(startMain.locator('form')).toHaveCount(0);
        await expect(startMain.getByRole('button')).toHaveCount(0);
        chrome = await openProfileFromUserMenu(readerPage, tag);
        await expect.poll(() => chrome.sideLabels()).toEqual(['My Submissions as Author']);
        const authorLines = await chrome.sideGroupItems('My Submissions as Author');
        expect(authorLines).toContain('Active submissions');
        expect(authorLines).not.toContain('Start A New Submission');
        expect(authorLines).not.toContain('New Submission');

        // Accepting again: unticked and saved; the visitor's and the
        // Author's lines are back (Rule 5).
        await wf.goto('Disable Submissions');
        await expect(wf.disableBox()).toBeChecked();
        await wf.disableBox().uncheck();
        await saveShowingStatus(page, wf.disableForm);
        await visitor.reload();
        await visitor.expectLine(SIGNED_OUT_LINE);
        await expect(visitor.noticeLinks()).toHaveCount(2);
        await authorSubs.reload();
        await authorSubs.expectLine(SIGNED_IN_LINE);
    });

    test('S5: the "Metadata" tab', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(180_000);
        const tag = makeTag('s5', testInfo);
        const manager = account(tag, 'mg', 'Mia', 'Manager', ['manager']);
        await opsApi.createContext({tag, users: [manager]});

        const page = await pageAs(asUser, manager.username);
        const wf = new WorkflowSubmissionSettings(page, tag, {listTitle: LIST_TITLE});
        const md = wf.metadata;
        const KEYWORDS = 'Enable keyword metadata';
        const KW_ASK = 'Ask the author to suggest keywords during submission.';
        const KW_NONE = 'Do not request keywords from the author during submission.';
        const KW_REQUIRE = 'Require the author to suggest keywords before accepting their submission.';

        // The tab: keywords ticked at "Ask …", subjects unticked with no
        // choices (Fields).
        await wf.goto();
        await wf.openSideTab('Metadata');
        await expect(md.box(KEYWORDS)).toBeChecked();
        await expect(md.choice(KEYWORDS, KW_ASK)).toBeChecked();
        await expect(md.box(SUBJECTS)).not.toBeChecked();
        await expect(md.choices(KEYWORDS)).toHaveCount(3);
        await expect(md.choices(SUBJECTS)).toHaveCount(0);

        // An item ticked: three choices, "Do not request …" selected (Rule 10).
        await md.box(SUBJECTS).check();
        await expect(md.choices(SUBJECTS)).toHaveCount(3);
        await expect(md.choiceStartingWith(SUBJECTS, 'Do not request')).toBeChecked();

        // "Thema Subjects": a preprint server shows none, read the way the
        // "Subjects" heading and its box are read, with "Enable subject
        // metadata" ticked (Fields; Rule 11a). The press's item is unmounted,
        // not hidden, so a count of 0 is the absence.
        const group = (name) => md.panel.getByRole('group', {name, exact: true});
        await expect(group('Subjects')).toBeVisible();
        await expect(group('Subjects').getByRole('checkbox', {name: SUBJECTS, exact: true})).toBeChecked();
        await expect(group('Thema Subjects')).toHaveCount(0);
        await expect(md.box('Enable Thema subject categories')).toHaveCount(0);

        // Unticked and ticked again: back at "Do not request …" (Rule 10).
        await md.choice(KEYWORDS, KW_REQUIRE).check();
        await expect(md.choice(KEYWORDS, KW_REQUIRE)).toBeChecked();
        await md.box(KEYWORDS).uncheck();
        await expect(md.choices(KEYWORDS)).toHaveCount(0);
        await md.box(KEYWORDS).check();
        await expect(md.choices(KEYWORDS)).toHaveCount(3);
        await expect(md.choice(KEYWORDS, KW_NONE)).toBeChecked();

        // Saved (Rule 2).
        await md.choice(KEYWORDS, KW_REQUIRE).check();
        await saveShowingStatus(page, md);

        // After a reload: "Metadata" still open, the saved boxes and choices
        // (Rules 1, 10).
        await wf.reload();
        await expect(wf.sideTab('Metadata')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await md.ready();
        await expect(md.box(SUBJECTS)).toBeChecked();
        await expect(md.choiceStartingWith(SUBJECTS, 'Do not request')).toBeChecked();
        await expect(md.box(KEYWORDS)).toBeChecked();
        await expect(md.choice(KEYWORDS, KW_REQUIRE)).toBeChecked();

        // No item depends on another: with "Subjects" and "References"
        // unticked their choices are gone and every heading still shows
        // (Rules 10, 11).
        await expect(md.itemHeadings()).toHaveText(METADATA_ITEMS.map(whole));
        await expect(md.choices(REFERENCES)).toHaveCount(3);
        await md.box(SUBJECTS).uncheck();
        await md.box(REFERENCES).uncheck();
        await expect(md.choices(SUBJECTS)).toHaveCount(0);
        await expect(md.choices(REFERENCES)).toHaveCount(0);
        await expect(md.choices(KEYWORDS)).toHaveCount(3);
        await expect(md.itemHeadings()).toHaveText(METADATA_ITEMS.map(whole));
        for (const heading of await md.itemHeadings().all()) {
            await expect(heading).toBeVisible();
        }
        for (const box of [SUBJECTS, REFERENCES]) {
            await md.box(box).check();
            await expect(md.choices(box)).toHaveCount(3);
            await expect(md.choiceStartingWith(box, 'Do not request')).toBeChecked();
        }

        // Control: "Enable coverage metadata", never touched, still unticked
        // after the reload (Fields).
        await expect(md.box('Enable coverage metadata')).not.toBeChecked();
    });

    test('S6: add and edit a component', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const manager = account(tag, 'mg', 'Mia', 'Manager', ['manager']);
        await opsApi.createContext({tag, users: [manager]});

        const page = await pageAs(asUser, manager.username);
        const wf = new WorkflowSubmissionSettings(page, tag, {listTitle: LIST_TITLE});
        const list = wf.components;

        // The list: its title, the three buttons left to right, the install
        // rows from "Preprint Text" to "Other" (Fields).
        await wf.goto();
        await wf.openSideTab('Components');
        await expect(list.heading()).toBeVisible();
        await expect(list.headerLinks()).toHaveText([whole('Order'), whole('Add a Component'), whole('Restore Defaults')]);
        await expect.poll(() => list.names()).toEqual(INSTALL_COMPONENTS);

        // "Add a Component": the empty window (Fields).
        let win = await list.openAdd();
        await expect(win.heading()).toHaveText(whole('Add a Component'));
        await expect(win.nameBox()).toHaveValue('');
        await expect(win.dependentBox()).not.toBeChecked();
        await expect(win.supplementaryBox()).not.toBeChecked();
        await expect(win.metadataChoice()).toHaveText(whole('Document'));
        await expect(win.requiredChoice(REQUIRE_NO)).toBeChecked();
        await expect(win.requiredNote()).toHaveText(whole('Required fields are marked with an asterisk: *'));
        await expect(win.cancelLink()).toBeVisible();
        await expect(win.saveButton()).toBeVisible();

        // An empty "Name": the message under the box, the window open (Rule 16).
        expect(await win.saveRefusedInPlace(win.nameError()), 'the browser refuses the save before sending it').toBe(0);
        await expect(win.nameError()).toHaveText(whole(REQUIRED));
        await expect(win.form()).toBeVisible();

        // A malformed "Key": the notice at the top right, the window open; its
        // "×" removes it at once, the window still open (Rule 16).
        await win.typeName('Survey Forms');
        await win.typeKey('-survey');
        await win.save();
        const refused = pageNotices(page, KEY_REFUSED);
        await expect(refused).toBeVisible({timeout: T});
        await expectAtTopRight(page, refused);
        await expect(win.form()).toBeVisible();
        await refused.getByRole('button', {name: 'Close'}).click();
        await expect(refused).toHaveCount(0, {timeout: 2_000});
        await expect(win.form()).toBeVisible();

        // Added (Rule 14; where the row stands is A1's).
        await win.typeKey('SURVEY');
        await win.saveAndClose();
        await expect(list.row('Survey Forms')).toHaveCount(1);

        // A taken "Key": refused; the notice stays while the mouse rests on it
        // and goes once it is moved off; then another key saved (Rule 16).
        win = await list.openAdd();
        await win.typeName('Survey Data');
        await win.typeKey('SURVEY');
        await win.save();
        const taken = pageNotices(page, KEY_TAKEN);
        await expect(taken).toBeVisible({timeout: T});
        await restOnNotice(page, taken, 8);
        await expect(taken).toBeVisible();
        await expectAtTopRight(page, taken);
        await expect(win.form()).toBeVisible();
        await leaveNotice(page);
        await expect(taken).toHaveCount(0, {timeout: 4_000});
        await expect(win.form()).toBeVisible();
        await win.typeKey('SURVEY-DATA');
        await win.saveAndClose();
        await expect(list.row('Survey Data')).toHaveCount(1);

        // The same "Key" in small letters, saved with Enter: another key, its
        // spaces dropped (Fields; Rule 14).
        win = await list.openAdd();
        await win.typeKey(' survey ');
        await win.typeName('Survey Notes');
        await win.enterInNameAndClose();
        await expect(list.row('Survey Notes')).toHaveCount(1);
        win = await list.openEdit('Survey Notes');
        await expect(win.nameBox()).toHaveValue('Survey Notes');
        await expect(win.keyBox()).toHaveValue('survey');
        expect(await win.cancel(), '"Cancel" asks nothing').toEqual([]);

        // A name already in the list: accepted, two rows read alike (Rule 14).
        win = await list.openAdd();
        await win.typeName('Survey Notes');
        await expect(win.keyBox()).toHaveValue('');
        await win.saveAndClose();
        await expect(list.row('Survey Notes')).toHaveCount(2);

        // Edited: the window titled "Edit" with the saved values; "Save"
        // closes it with no notice and the row is renamed (Rule 15).
        win = await list.openEdit('Survey Forms');
        await expect(win.heading()).toHaveText(whole('Edit'));
        await expect(win.nameBox()).toHaveValue('Survey Forms');
        await expect(win.keyBox()).toHaveValue('SURVEY');
        await win.typeName('Survey Instruments');
        await win.saveAndClose();
        await expect(list.row('Survey Instruments')).toHaveCount(1);
        await expect(list.row('Survey Forms')).toHaveCount(0);
        await expect(pageNotices(page)).toHaveCount(0);

        // An install component: "Key" shown but not editable, "Require with
        // Submissions" at "Yes" (Fields).
        win = await list.openEdit(MAIN_COMPONENT);
        await expect(win.keyBox()).toBeVisible();
        await expect(win.keyBox()).not.toHaveValue('');
        await expect(win.keyBox()).not.toBeEditable();
        await expect(win.requiredChoice(REQUIRE_YES)).toBeChecked();

        // "Cancel" after a change: closes without asking, nothing changed (Rule 15).
        await win.typeName('Main Text');
        const asked = await win.cancel();
        expect(asked, '"Cancel" asks nothing').toEqual([]);
        await expect(list.row(MAIN_COMPONENT)).toHaveCount(1);
        await expect(list.row('Main Text')).toHaveCount(0);

        // "Close" after a change asks; "OK" closes the window with nothing
        // saved (Rule 15).
        win = await list.openEdit('Survey Instruments');
        await win.typeName('Surveys');
        await win.nameBox().blur();
        expect(await win.closeAsked({accept: true})).toBe(FORM_CHANGED);
        await expect(list.row('Survey Instruments')).toHaveCount(1);
        await expect(list.row('Surveys')).toHaveCount(0);

        // Control: the same list in the second browser (Rules 14, 15, 16).
        const second = await pageAs(asUser, manager.username);
        const wf2 = new WorkflowSubmissionSettings(second, tag, {listTitle: LIST_TITLE});
        await wf2.goto();
        await wf2.openSideTab('Components');
        await expect(wf2.components.row('Survey Instruments')).toHaveCount(1);
        await expect(wf2.components.row('Survey Data')).toHaveCount(1);
        await expect(wf2.components.row('Survey Notes')).toHaveCount(2);
        await expect(wf2.components.row('Survey Forms')).toHaveCount(0);
        await expect(wf2.components.row('Main Text')).toHaveCount(0);
        await expect(wf2.components.row('Surveys')).toHaveCount(0);
        await expect(wf2.components.row(MAIN_COMPONENT)).toHaveCount(1);
    });

    test('S7: delete a component, restore the defaults and order the list', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s7', testInfo);
        const manager = account(tag, 'mg', 'Mia', 'Manager', ['manager']);
        const author = account(tag, 'au', 'Ada', 'Author', ['author']);
        await opsApi.createContext({
            tag,
            users: [manager, author],
            components: {'Field Notes': {metadata: 'document'}},
        });
        await opsApi.createSubmission({
            tag: `${tag}g`,
            context: tag,
            submitter: author.username,
            galleys: [{label: 'Data', file: 'preprint.pdf', genre: 'Data Set'}],
        });
        const draft = await opsApi.createSubmission({tag: `${tag}d`, context: tag, submitter: author.username, submitted: false});

        // The Author's draft, open on "Upload Files".
        const authorPage = await pageAs(asUser, author.username);
        await authorPage.goto(wizardUrl(tag, draft.submissionId));
        await expectStep(authorPage, STEPS.details);
        await continueTo(authorPage, STEPS.files);

        const page = await pageAs(asUser, manager.username);
        const wf = new WorkflowSubmissionSettings(page, tag, {listTitle: LIST_TITLE});
        const list = wf.components;
        const asked = recordDialogs(page);
        await wf.goto();
        await wf.openSideTab('Components');
        await expect(list.row('Field Notes')).toHaveCount(1);

        // A delete refused: the "Delete" window, the browser pop-up, then
        // Escape [A12]; "Data Set" stays. Then again, left by a press beside
        // the window (Rules 17, 17a).
        let del = await list.openDelete('Data Set');
        await expect(del.question()).toHaveText(whole(DELETE_QUESTION));
        await expect(del.button('OK')).toBeVisible();
        await expect(del.button('Cancel')).toBeVisible();
        expect(await list.confirmDeleteRefused(del)).toBe(DELETE_REFUSED);
        await list.leaveRefusedDelete(del, 'escape');
        await expect(list.row('Data Set')).toHaveCount(1);
        del = await list.openDelete('Data Set');
        expect(await list.confirmDeleteRefused(del)).toBe(DELETE_REFUSED);
        await list.leaveRefusedDelete(del, 'beside');
        await expect(list.row('Data Set')).toHaveCount(1);
        expect(asked, 'the two refusals and nothing else').toEqual([`alert: ${DELETE_REFUSED}`, `alert: ${DELETE_REFUSED}`]);
        asked.length = 0;

        // Deleted: the row leaves the list (Rule 17b).
        del = await list.openDelete('Transcripts');
        expect((await list.confirmDelete(del)).status()).toBe(200);
        await expect(list.row('Transcripts')).toHaveCount(0);
        await expect(list.row('Research Results')).toHaveCount(1);

        // The Author's upload: "Transcripts" not offered; the control is the
        // list's other components, "Data Set" among them, chosen here (Rules
        // 7, 17b).
        await authorPage.reload();
        await expectStep(authorPage, STEPS.details);
        await continueTo(authorPage, STEPS.files);
        const {upload, genreSelect} = await openGalleyUpload(authorPage, 'PDF');
        const offered = await offeredComponents(genreSelect);
        expect(offered).toEqual(expect.arrayContaining([MAIN_COMPONENT, 'Data Set', 'Research Results', 'Data Analysis']));
        expect(offered).not.toContain('Transcripts');
        await completeGalleyUpload(authorPage, upload, genreSelect, 'Data Set', 'PDF');

        // The Author's "Review": the required component's file is missing
        // (Fields, "Require with Submissions"; Rule 20).
        await continueToReview(authorPage);
        await expect(reviewPanel(authorPage, 'Files')).toContainText(NO_PREPRINT_TEXT, {timeout: T});
        await expect(submitButton(authorPage)).toBeDisabled();

        // The required component deleted, with no further warning; the
        // Author's "Review" asks for no file, and "Submit" can be pressed
        // (Rule 17).
        del = await list.openDelete(MAIN_COMPONENT);
        await expect(del.question()).toHaveText(whole(DELETE_QUESTION));
        expect((await list.confirmDelete(del)).status()).toBe(200);
        await expect(list.row(MAIN_COMPONENT)).toHaveCount(0);
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(pageNotices(page)).toHaveCount(0);
        expect(asked, 'no browser question or warning').toEqual([]);
        await authorPage.reload();
        await expectStep(authorPage, STEPS.details);
        await continueTo(authorPage, STEPS.files);
        await continueToReview(authorPage);
        await expect(reviewPanel(authorPage, 'Files')).toContainText('PDF', {timeout: T});
        await expect(reviewPanel(authorPage, 'Files')).not.toContainText('You must upload');
        await expect(submitButton(authorPage)).toBeEnabled();

        // An install component renamed (Rule 15).
        const win = await list.openEdit('Other');
        await win.typeName('Other Files');
        await win.saveAndClose();
        await expect(list.row('Other Files')).toHaveCount(1);
        await expect(list.row('Other')).toHaveCount(0);

        // "Restore Defaults": asked, confirmed; "Transcripts" and "Preprint
        // Text" back in their places, "Other" back, "Field Notes" kept [A1]
        // (Rules 17c, 18).
        let restore = await list.openRestore();
        await expect(restore.question()).toHaveText(whole(RESTORE_QUESTION));
        await list.confirmRestore(restore);
        await expect(list.row('Transcripts')).toHaveCount(1);
        await expect(list.row(MAIN_COMPONENT)).toHaveCount(1);
        await expect(list.row('Other')).toHaveCount(1);
        await expect(list.row('Other Files')).toHaveCount(0);
        await expect(list.row('Field Notes')).toHaveCount(1);
        const before = await list.names();
        expect(before.filter((name) => name !== 'Field Notes')).toEqual(INSTALL_COMPONENTS);
        expect(before[before.length - 1]).toBe('Other');

        // Ordering cancelled: "Other" dragged to the top, then the rows back
        // as they were, "Other" last (Rule 19).
        await list.startOrdering();
        await expect(list.dragHandles()).toHaveCount(before.length);
        await list.drag('Other', before[0]);
        await expect.poll(async () => (await list.names())[0]).toBe('Other');
        await list.cancelOrdering();
        await expect.poll(() => list.names()).toEqual(before);
        await expect(list.dragHandles()).toHaveCount(0);

        // Ordering left unfinished: the header's buttons do nothing; another
        // side tab and back keeps the order and the handles; a reload drops
        // them and asks nothing (Rule 19a).
        await list.startOrdering();
        await list.drag('Other', before[0]);
        const dragged = ['Other', ...before.slice(0, -1)];
        await expect.poll(() => list.names()).toEqual(dragged);
        for (const name of ['Order', 'Add a Component', 'Restore Defaults']) {
            expect(await list.pressWhileOrdering(name), `"${name}" sends nothing`).toBe(0);
            await expect(page.getByRole('dialog')).toHaveCount(0);
            await expect(list.dragHandles()).toHaveCount(dragged.length);
            expect(await list.names()).toEqual(dragged);
        }
        await wf.openSideTab('Metadata');
        await wf.openSideTab('Components');
        await expect(list.dragHandles()).toHaveCount(dragged.length);
        expect(await list.names()).toEqual(dragged);
        await wf.reload();
        await expect(wf.selectedSideTab()).toHaveText(whole('Components'), {timeout: T});
        await list.waitLoaded();
        await expect(list.dragHandles()).toHaveCount(0);
        const reloaded = await list.names();
        expect(reloaded[reloaded.length - 1]).toBe('Other');
        expect(reloaded.filter((name) => name !== 'Field Notes')).toEqual(INSTALL_COMPONENTS);
        expect(asked, 'nothing asks before the reload').toEqual([]);

        // Ordering done: "Other" first, and still first after a reload (Rule 19).
        await list.startOrdering();
        await list.drag('Other', reloaded[0]);
        await expect.poll(async () => (await list.names())[0]).toBe('Other');
        await list.done();
        await expect.poll(async () => (await list.names())[0]).toBe('Other');
        await wf.reload();
        await expect(wf.selectedSideTab()).toHaveText(whole('Components'), {timeout: T});
        await list.waitLoaded();
        await expect.poll(async () => (await list.names())[0]).toBe('Other');

        // "Restore Defaults" after ordering: the install's order again; "Field
        // Notes", placed fifth, stands beside the install's fifth (Rule 18).
        await list.startOrdering();
        await list.dragDownToPlace('Field Notes', 5);
        await list.done();
        await expect.poll(async () => (await list.names())[4]).toBe('Field Notes');
        restore = await list.openRestore();
        await expect(restore.question()).toHaveText(whole(RESTORE_QUESTION));
        await list.confirmRestore(restore);
        await expect.poll(async () => (await list.names())[0], {timeout: T}).toBe(MAIN_COMPONENT);
        const placed = await list.names();
        expect(placed[placed.length - 1]).toBe('Other');
        expect(placed.filter((name) => name !== 'Field Notes')).toEqual(INSTALL_COMPONENTS);
        expect(Math.abs(placed.indexOf('Field Notes') - placed.indexOf('Transcripts')), '"Field Notes" beside "Transcripts"').toBe(1);

        // Control: "Data Set", whose delete was refused, still listed (Rule 17a).
        await expect(list.row('Data Set')).toHaveCount(1);
    });
});
