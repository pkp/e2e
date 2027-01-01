// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U58-submission-intake-configuration.spec.js
 *
 * Submission intake configuration — OMP suite for stable-3_5_0, one test per
 * canonical scenario (S1–S7, all common), in the press's own context: Press
 * Manager, Series editor, Funding Coordinator, "This press …", the
 * "Monograph Components" list with its fifteen rows from "Appendix" to
 * "Other" ("Book Manuscript" required, OMP3), "Enable type metadata"
 * ticked on a new press (OMP3), "Thema Subjects" under "Subjects" on the
 * "Metadata" tab with its {OMP} bullets in S5 (OMP4, Rules 10a, 11a), the
 * About › "Submissions" page with no section block (a press shows none),
 * "Index" as the component a file carries and "Prospectus" as the one
 * deleted.
 * Spec: lines/stable-3_5_0/docs/specs/U58-submission-intake-configuration.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * the spec's Coverage section is the record of everything else left out):
 * A1, A3, A4, A5, A6, A7, A8, A9, A10, A11, A12 (S7 leaves the window and
 * asserts nothing of its spinner), A15, A16, A17, A18, A19, A20, A21, A22
 * (S7 deletes the required component alone), A23, A24, OMP5 (S5 reads each
 * saved Thema state after a reload only), OMP6; on another app's screens
 * only: OJS1, OPS1, OPS2.
 *
 * Seeding: scenario endpoints only. S1 reads the seeded press
 * `publicknowledge` signed out and changes nothing; S2–S7 each seed their
 * own scratch press (`POST scenarios/context`) with throwaway accounts
 * (footnote s): S4 through the passthroughs `plugins`
 * (`makesubmissionblockplugin` enabled) and `sidebar`, S7 through
 * `components` ("Field Notes" added), a submitted monograph whose one file
 * carries "Index" (`files[].genre`) and a draft (`submitted: false`), as S3.
 * S5's press is made without `metadata.thema` (a new press's unticked box).
 * Every setting a scenario changes is changed on the tabs themselves, the
 * feature under test. Signed-out reads run in a context with an empty
 * storage state (patterns.md, parallel lesson 8); every actor gets its own
 * `asUser` context, so no test sets a default user. Every absence is read
 * settled beside a positive control taken the same way (M4, M6): the
 * unlisted components at the programming interface's address beside the
 * "Components" tab's list, the header buttons that do nothing while
 * ordering beside "Order" and "Restore Defaults" at work before and after
 * ("Add a Component" at work: S6). Nothing is global, so the suite runs in
 * the parallel `omp` project. The one timed step is the scenario's own (the
 * mouse resting on a notice, S6).
 */
const {test, expect} = require('../support/fixtures.js');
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
const {WizardFilesPanel} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {
    wizardUrl,
    expectWizardOpen,
    expectStep,
    continueTo,
    openReview,
    reviewPanel,
    startChecklistBox,
    submitButton,
    STEPS,
} = require('../pages/SubmissionWizardPages.js');

const PK = 'publicknowledge';
const T = 30_000;

const LOGIN_LINE = 'Login or Register to make a submission.';
const SIGNED_IN_LINE = 'Make a new submission or view your pending submissions.';
const NOT_ACCEPTING = 'This press is not accepting submissions at this time.';
const GUIDELINES_OPENING = 'Authors are invited to make a submission to this press.';
const CHECKLIST_OPENING = 'All submissions must meet the following requirements.';
const UPLOAD_DEFAULT_OPENING = 'Provide any files our editorial team may need to evaluate your submission.';
const REQUIRED = 'This field is required.';
const NO_SUCH_ADDRESS = 'The requested URL was not recognized.';
const NO_BOOK_MANUSCRIPT = 'You must upload at least one Book Manuscript file.';
const KEY_MALFORMED =
    'The key can contain only alphanumeric characters, underscores, and hyphens, and must begin and end with an alphanumeric character.';
const KEY_TAKEN = 'The key already exists.';
const FORM_CHANGED = 'The data on this form has changed. Do you wish to continue without saving?';
const DELETE_QUESTION = 'Are you sure you wish to delete this item? This action cannot be undone.';
const DELETE_REFUSED =
    'Before this component can be deleted, you must associate all related submission files with a different component.';
const RESTORE_QUESTION = 'Are you sure you wish to restore the defaults?';
const REQUIRE_YES = 'Yes, require submitting authors to upload one or more of these files.';
const REQUIRE_NO = 'No, allow new submissions without these files.';

/** A press's side tabs of "Submission" (Fields; no "Author Screening", OPS2). */
const SIDE_TABS = ['Disable Submissions', 'Author Guidance', 'Metadata', 'Components'];

/** A new press's components, in order (OMP3). */
const PRESS_COMPONENTS = [
    'Appendix',
    'Bibliography',
    'Book Manuscript',
    'Chapter Manuscript',
    'Glossary',
    'Index',
    'Preface',
    'Prospectus',
    'Table',
    'Figure',
    'Photo',
    'Illustration',
    'Image',
    'HTML Stylesheet',
    'Other',
];

const KEYWORDS_BOX = 'Enable keyword metadata';
const KEYWORDS_ASK = 'Ask the author to suggest keywords during submission.';
const KEYWORDS_REQUIRE = 'Require the author to suggest keywords before accepting their submission.';
const KEYWORDS_NONE = 'Do not request keywords from the author during submission.';
const SUBJECTS_BOX = 'Enable subject metadata';
const TYPE_BOX = 'Enable type metadata';
const TYPE_NONE = 'Do not request the type from the author during submission.';
const COVERAGE_BOX = 'Enable coverage metadata';
const THEMA = 'Thema Subjects';
const THEMA_BOX = 'Enable Thema subject categories';
const THEMA_FREE = 'Allow free-text subjects alongside Thema subject categories.';
const THEMA_ONLY = 'Only allow Thema subject categories.';
const DISABLE_HELP =
    'Prevent users from submitting new monographs to the press. Submissions can be disabled for individual press series on the press series settings page.';

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u58${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** An "Author Guidance" box's label by its field name (`copyrightNotice`), read for its exact words and case. */
function guidanceBoxLabel(page, field) {
    return page.locator(`#instructions label[for^="submissionGuidanceSettings-${field}-control"]`);
}

/** "Disable Submissions": the side tab's help. */
function disableHelp(page) {
    return page.locator('#disableSubmissions-disableSubmissions-description');
}

/** The whole of `text`, white space around it aside. */
function wholeText(text) {
    return new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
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

/** A signed-out browser page on the worker's server (no inherited storage state). */
async function signedOutPage(browser, baseURL) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
    return context.newPage();
}

/** A signed-in actor's page. */
async function actorPage(asUser, username) {
    return (await asUser(username)).newPage();
}

/** The press's "Submissions" page, opened by its address. */
async function openSubmissionsPage(page, contextPath, options = {}) {
    const about = new AboutSubmissionsPage(page, contextPath, options);
    await about.open();
    return about;
}

/** Every part heading of the page, "Edit" and its screen-reader words left out. */
async function expectPartHeadings(about, headings) {
    await expect(about.partHeadings()).toHaveCount(headings.length, {timeout: T});
    for (let i = 0; i < headings.length; i++) {
        await expect(about.partHeadings().nth(i)).toHaveText(new RegExp(`^\\s*${headings[i]}(\\s|$)`));
    }
}

/**
 * The notice line reads `sentence` (white space collapsed) and carries the
 * given link words (none for the not-accepting sentence).
 */
async function expectNoticeLine(about, sentence, links) {
    await expect(about.notice()).toHaveText(sentence, {useInnerText: true, timeout: T});
    await expect(about.noticeLinks()).toHaveText(links, {timeout: T});
}

/** The components' address in the programming interface: not recognized, no component listed (Rule 28). */
async function expectNoComponentsAddress(page, contextPath) {
    const answer = await new ComponentsList(page).readComponentsAddress(contextPath);
    expect(answer.status).toBe(404);
    expect(answer.errorMessage).toBe(NO_SUCH_ADDRESS);
    expect(answer.names).toBeNull();
    await expect(page.locator('body')).not.toContainText('Book Manuscript');
}

/** The side menu's landing after "view your pending submissions": the list heading. */
function listHeading(page, name) {
    return page.getByRole('heading', {name});
}

/** A draft's wizard on "Upload Files": it opens on "Details", and "Continue" leads there. */
async function openDraftAtFiles(page, contextPath, submissionId) {
    await page.goto(wizardUrl(contextPath, submissionId));
    await expectWizardOpen(page);
    await expectStep(page, STEPS.details);
    await continueTo(page, STEPS.files);
}

/** The draft reloaded: "Details" again, whatever step was open, then "Upload Files" by "Continue". */
async function reloadDraftToFiles(page) {
    await page.reload();
    await expectWizardOpen(page);
    await expectStep(page, STEPS.details);
    await continueTo(page, STEPS.files);
}

/** The Author's wizard from "Upload Files" to a checked "Review", by "Continue". */
async function continueToReview(page) {
    await continueTo(page, STEPS.contributors);
    await continueTo(page, STEPS.editors);
    await openReview(page);
}

test.describe('submission intake configuration', () => {
    test('S1: a visitor reads the "Submissions" page', {tag: '@smoke'}, async ({browser, baseURL}) => {
        const page = await signedOutPage(browser, baseURL);
        const about = new AboutSubmissionsPage(page, PK, {locale: 'en'});

        // The page, from the header's "About" menu.
        await about.gotoHome();
        await about.openFromMenu();
        await expect(page).toHaveURL(/\/publicknowledge\/en\/about\/submissions$/);
        expect(await about.breadcrumbTrail()).toEqual(['Home', 'Submissions']);
        await expect(about.pageHeading()).toBeVisible();
        await expectNoticeLine(about, LOGIN_LINE, ['Login', 'Register']);

        // The parts, in order (a press has no section block).
        await expectPartHeadings(about, ['Author Guidelines', 'Submission Preparation Checklist', 'Privacy Statement']);
        expect(await about.partText('Author Guidelines')).toMatch(new RegExp(`^${GUIDELINES_OPENING.replace(/\./g, '\\.')}`));
        expect(await about.partText('Submission Preparation Checklist')).toMatch(new RegExp(`^${CHECKLIST_OPENING.replace(/\./g, '\\.')}`));

        // Control: no "Copyright Notice" part and no "Edit" link beside any
        // heading, read on the same settled page as the three parts above.
        await expect(about.part('Copyright Notice')).toHaveCount(0);
        await expect(about.editLinks()).toHaveCount(0);
        await expect(about.part('Privacy Statement')).toHaveCount(1);

        // "Login": the Login page. Back.
        await about.noticeLink('Login').click();
        await expect(page.locator('form#login')).toBeVisible({timeout: T});
        await page.goBack();
        await expect(about.pageHeading()).toBeVisible({timeout: T});

        // "Register": the press's Register page.
        await about.noticeLink('Register').click();
        await expect(page).toHaveURL(/\/index\.php\/publicknowledge\/(en\/)?user\/register/, {timeout: T});
        await expect(page.locator('form#register')).toBeVisible({timeout: T});
        await page.context().close();
    });

    test('S2: each role\'s links on the "Submissions" page', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const users = {
            manager: `${tag}mgr`,
            seriesEditor: `${tag}sed`,
            assistant: `${tag}fun`,
            author: `${tag}au`,
            reviewer: `${tag}rev`,
            authorReviewer: `${tag}aurev`,
            reader: `${tag}rd`,
        };
        await ompApi.createContext({
            tag,
            users: [
                {username: users.manager, roles: ['manager']},
                {username: users.seriesEditor, roles: ['sectionEditor']},
                {username: users.assistant, roles: ['funding']},
                {username: users.author, roles: ['author']},
                {username: users.reviewer, roles: ['externalReviewer']},
                {username: users.authorReviewer, roles: ['author', 'externalReviewer']},
                {username: users.reader, roles: ['reader']},
            ],
        });
        const PARTS = ['Author Guidelines', 'Submission Preparation Checklist', 'Privacy Statement'];

        // The Press Manager's page, from the header's "About" menu.
        const mgrPage = await actorPage(asUser, users.manager);
        const mgrAbout = new AboutSubmissionsPage(mgrPage, tag);
        await mgrAbout.gotoHome();
        await mgrAbout.openFromMenu();
        await expectNoticeLine(mgrAbout, SIGNED_IN_LINE, ['Make a new submission', 'view your pending submissions']);
        await expectPartHeadings(mgrAbout, PARTS);
        for (const part of PARTS) {
            await expect(mgrAbout.partEditLink(part)).toHaveCount(1);
        }
        await expect(mgrAbout.editLinks()).toHaveCount(PARTS.length);

        // The "Edit" links: "Author Guidance" twice, then the website's
        // "Privacy Statement".
        const workflow = new WorkflowSubmissionSettings(mgrPage, tag, {listTitle: 'Monograph Components'});
        for (const part of ['Author Guidelines', 'Submission Preparation Checklist']) {
            await mgrAbout.partEditLink(part).click();
            await workflow.waitLoaded();
            await expect(workflow.submissionTab).toHaveAttribute('aria-selected', 'true', {timeout: T});
            await expect(workflow.sideTab('Author Guidance')).toHaveAttribute('aria-selected', 'true', {timeout: T});
            await expect(workflow.sideTab('Disable Submissions')).toHaveAttribute('aria-selected', 'false');
            await expect(workflow.sidePanel('Author Guidance')).toBeVisible({timeout: T});
            // "Go back": the settings page wrote its side tab into the
            // address, so one history step stays on it; the page is opened
            // again by its address instead.
            await mgrAbout.open();
        }
        await mgrAbout.partEditLink('Privacy Statement').click();
        const settings = new SettingsPages(mgrPage, tag);
        await expect(settings.heading).toHaveText(/^\s*Website Settings\s*$/, {timeout: T});
        await expect(settings.tab('Setup')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await expect(settings.selectedSideTab('Setup')).toHaveText(/^\s*Privacy Statement\s*$/, {timeout: T});
        await settings.privacyForm().ready();

        // The Press Manager's pending submissions: "Assigned to me".
        await mgrAbout.open();
        await mgrAbout.noticeLink('view your pending submissions').click();
        await expect(listHeading(mgrPage, /Assigned to me/)).toBeVisible({timeout: T});

        // The Press Manager at the components' address: not recognized; the
        // "Components" tab is where the list is (Actors row 8; Rule 28).
        await expectNoComponentsAddress(mgrPage, tag);
        await workflow.goto('Components');
        await expect(workflow.components.row('Book Manuscript')).toHaveCount(1);

        // The Series editor and the assistant: the same line, no "Edit";
        // pending submissions open "Assigned to me".
        for (const who of [users.seriesEditor, users.assistant]) {
            const page = await actorPage(asUser, who);
            const about = await openSubmissionsPage(page, tag);
            await expectNoticeLine(about, SIGNED_IN_LINE, ['Make a new submission', 'view your pending submissions']);
            await expectPartHeadings(about, PARTS);
            await expect(about.editLinks()).toHaveCount(0);
            await about.noticeLink('view your pending submissions').click();
            await expect(listHeading(page, /Assigned to me/)).toBeVisible({timeout: T});
        }

        // The Author: the same line, no "Edit"; "My Submissions" on
        // "Active submissions"; back, "Make a new submission": the start
        // screen with "Begin Submission".
        const authorPage = await actorPage(asUser, users.author);
        const authorAbout = await openSubmissionsPage(authorPage, tag);
        await expectNoticeLine(authorAbout, SIGNED_IN_LINE, ['Make a new submission', 'view your pending submissions']);
        await expectPartHeadings(authorAbout, PARTS);
        await expect(authorAbout.editLinks()).toHaveCount(0);
        await authorAbout.noticeLink('view your pending submissions').click();
        await expect(listHeading(authorPage, /Active submissions/)).toBeVisible({timeout: T});
        await authorPage.goBack();
        await expect(authorAbout.pageHeading()).toBeVisible({timeout: T});
        await authorAbout.noticeLink('Make a new submission').click();
        await expect(authorPage.getByRole('heading', {name: /Make a Submission/}).first()).toBeVisible({timeout: T});
        await expect(authorPage.getByRole('button', {name: 'Begin Submission'})).toBeVisible({timeout: T});

        // The Author at the components' address: the same answer (Actors row 8; Rule 28).
        await expectNoComponentsAddress(authorPage, tag);

        // The Reviewer: the same line, no "Edit"; the reviewer dashboard on
        // "Action Required by me"; the start screen; the components'
        // address, as the Author's.
        const reviewerPage = await actorPage(asUser, users.reviewer);
        const reviewerAbout = await openSubmissionsPage(reviewerPage, tag);
        await expectNoticeLine(reviewerAbout, SIGNED_IN_LINE, ['Make a new submission', 'view your pending submissions']);
        await expectPartHeadings(reviewerAbout, PARTS);
        await expect(reviewerAbout.editLinks()).toHaveCount(0);
        await reviewerAbout.noticeLink('view your pending submissions').click();
        await expect(listHeading(reviewerPage, /Action Required by me/)).toBeVisible({timeout: T});
        await reviewerPage.goBack();
        await expect(reviewerAbout.pageHeading()).toBeVisible({timeout: T});
        await reviewerAbout.noticeLink('Make a new submission').click();
        await expect(reviewerPage.getByRole('heading', {name: /Make a Submission/}).first()).toBeVisible({timeout: T});
        await expect(reviewerPage.getByRole('button', {name: 'Begin Submission'})).toBeVisible({timeout: T});
        await expectNoComponentsAddress(reviewerPage, tag);

        // The Author who is also a Reviewer: "Action Required by me".
        const bothPage = await actorPage(asUser, users.authorReviewer);
        const bothAbout = await openSubmissionsPage(bothPage, tag);
        await bothAbout.noticeLink('view your pending submissions').click();
        await expect(listHeading(bothPage, /Action Required by me/)).toBeVisible({timeout: T});

        // Control: the Reader reads the same line, no "Edit", and the
        // components' address answers as the Author's.
        const readerPage = await actorPage(asUser, users.reader);
        const readerAbout = await openSubmissionsPage(readerPage, tag);
        await expectNoticeLine(readerAbout, SIGNED_IN_LINE, ['Make a new submission', 'view your pending submissions']);
        await expectPartHeadings(readerAbout, PARTS);
        await expect(readerAbout.editLinks()).toHaveCount(0);
        await expectNoComponentsAddress(readerPage, tag);
    });

    test('S3: author guidance on the "Submissions" page and in the wizard', async ({asUser, browser, baseURL, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const manager = `${tag}mgr`;
        const author = `${tag}au`;
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
        });
        const {submissionId} = await ompApi.createSubmission({tag: `${tag}d`, context: tag, submitter: author, submitted: false});

        // The visitor, signed out, on the "Submissions" page.
        const visitorPage = await signedOutPage(browser, baseURL);
        const visitor = await openSubmissionsPage(visitorPage, tag);
        await expect(visitor.part('Author Guidelines')).toHaveCount(1);

        // The Author's draft, open at "Upload Files" before any change.
        const authorPage = await actorPage(asUser, author);
        await openDraftAtFiles(authorPage, tag, submissionId);
        await expect(authorPage.getByText(UPLOAD_DEFAULT_OPENING)).toBeVisible({timeout: T});

        // "Workflow Settings" from the side menu.
        const page = await actorPage(asUser, manager);
        const asked = recordDialogs(page);
        await page.goto(`/index.php/${tag}/submissions`);
        const workflow = new WorkflowSubmissionSettings(page, tag, {listTitle: 'Monograph Components'});
        await workflow.openFromSideMenu();
        await expect(workflow.submissionTab).toHaveAttribute('aria-selected', 'true');
        await expect(workflow.sideTab('Disable Submissions')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await expect(workflow.sideTabs()).toHaveText(SIDE_TABS);

        // "Author Guidance": the default guidelines, an empty copyright
        // notice (found by its editor), a "For Reviewer Suggestion" box.
        await workflow.openSideTab('Author Guidance');
        const guidance = workflow.guidance;
        expect(await guidance.text('Author Guidelines')).toMatch(new RegExp(`^${GUIDELINES_OPENING.replace(/\./g, '\\.')}`));
        expect(await guidance.text('Copyright Notice')).toBe('');
        await expect(guidance.label('For Reviewer Suggestion')).toHaveCount(1);
        await expect(guidance.label('For the Editors')).toHaveCount(1);
        await expect(guidance.label('For Readers')).toHaveCount(0);

        // The copyright box's label: exactly "Copyright Notice", capital
        // "N" included (the guard of the retired OMP1); the box beside it
        // ("Review and Submit") read the same way as the positive control.
        await expect(guidanceBoxLabel(page, 'copyrightNotice')).toHaveText(/^\s*Copyright Notice\s*$/, {timeout: T});
        await expect(guidanceBoxLabel(page, 'reviewHelp')).toHaveText(/^\s*Review and Submit\s*$/, {timeout: T});

        // The browser's Back: through the side tab pressed before, then to the
        // address that names none, which leaves the open one; a reload there
        // opens "Disable Submissions" (Rule 1d).
        await workflow.openSideTab('Metadata');
        await workflow.browserBack('Author Guidance');
        await expect(workflow.selectedSideTab()).toHaveText('Author Guidance');
        await expect(workflow.sidePanel('Author Guidance')).toBeVisible();
        await workflow.browserBack(null);
        await expect(workflow.selectedSideTab()).toHaveText('Author Guidance');
        await expect(workflow.sidePanel('Author Guidance')).toBeVisible();
        await workflow.reload();
        await expect(workflow.selectedSideTab()).toHaveText('Disable Submissions', {timeout: T});
        await workflow.disableForm.ready();
        await workflow.openSideTab('Author Guidance');

        // A reload keeps "Author Guidance" (Rule 1a).
        await workflow.reload();
        await expect(workflow.sideTab('Author Guidance')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await guidance.ready();

        // Typed, not saved: kept through another tab of the page and another
        // side tab; the visitor still reads the default; a reload asks nothing
        // and drops it (Rules 1a, 1b, 2a, 2b, 7).
        await guidance.type('Author Guidelines', 'Unsaved guidance');
        await workflow.leaveToTopTabAndBack('Review');
        await expect(workflow.selectedSideTab()).toHaveText('Author Guidance');
        await expect(workflow.sidePanel('Author Guidance')).toBeVisible();
        expect(await guidance.text('Author Guidelines')).toBe('Unsaved guidance');
        await workflow.openSideTab('Metadata');
        await workflow.openSideTab('Author Guidance');
        expect(await guidance.text('Author Guidelines')).toBe('Unsaved guidance');
        await visitor.reload();
        expect(await visitor.partText('Author Guidelines')).toMatch(new RegExp(`^${GUIDELINES_OPENING.replace(/\./g, '\\.')}`));
        await workflow.heading.click();
        await workflow.reload();
        await expect(workflow.sideTab('Author Guidance')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await guidance.ready();
        expect(await guidance.text('Author Guidelines')).toMatch(new RegExp(`^${GUIDELINES_OPENING.replace(/\./g, '\\.')}`));
        expect(asked, 'nothing asks before the reload').toEqual([]);

        // Another tab of the page and back: an unsaved tick on "Metadata"
        // survives "Review" and "Submission"; the address then names only
        // "Submission", so a reload opens "Disable Submissions", asks
        // nothing and drops the tick (Rules 1b, 2a, 2b).
        const md = workflow.metadata;
        await workflow.openSideTab('Metadata');
        await expect(md.box(SUBJECTS_BOX)).not.toBeChecked();
        await expect(md.box(KEYWORDS_BOX)).toBeChecked();
        await md.box(SUBJECTS_BOX).check();
        await expect(md.box(SUBJECTS_BOX)).toBeChecked();
        await workflow.leaveToTopTabAndBack('Review');
        await expect(workflow.selectedSideTab()).toHaveText('Metadata');
        await expect(workflow.sidePanel('Metadata')).toBeVisible();
        await expect(md.box(SUBJECTS_BOX)).toBeChecked();
        await workflow.heading.click();
        await workflow.reload();
        await expect(workflow.sideTab('Disable Submissions')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await expect(workflow.sideTab('Metadata')).toHaveAttribute('aria-selected', 'false');
        await workflow.disableForm.ready();
        await expect(workflow.disableBox()).not.toBeChecked();
        expect(asked, 'nothing asks before the reload').toEqual([]);
        await workflow.openSideTab('Metadata');
        await expect(md.box(SUBJECTS_BOX)).not.toBeChecked();
        await expect(md.box(KEYWORDS_BOX)).toBeChecked();
        await workflow.openSideTab('Author Guidance');

        // Texts saved: "Saving", then "Saved", and no notice on the page.
        await guidance.type('Author Guidelines', 'Send your manuscript as a Word file');
        await guidance.type('Before you begin', 'Read the guidelines first');
        await guidance.type('Submission Checklist', 'The manuscript is anonymised');
        await guidance.type('Upload Files', 'Upload the manuscript and its figures');
        await guidance.type('Copyright Notice', 'Authors keep the copyright of their work');
        await saveShowingStatus(page, guidance);

        // The visitor's page: the new texts, and the copyright notice
        // between the checklist and the privacy statement.
        await visitor.reload();
        await expectPartHeadings(visitor, ['Author Guidelines', 'Submission Preparation Checklist', 'Copyright Notice', 'Privacy Statement']);
        expect(await visitor.partText('Author Guidelines')).toBe('Send your manuscript as a Word file');
        expect(await visitor.partText('Submission Preparation Checklist')).toBe('The manuscript is anonymised');
        expect(await visitor.partText('Copyright Notice')).toBe('Authors keep the copyright of their work');

        // The Author's open draft keeps the earlier text until reloaded; the
        // reload opens "Details", and "Continue" the new text (Rule 7).
        await expect(authorPage.getByText(UPLOAD_DEFAULT_OPENING)).toBeVisible();
        await expect(authorPage.getByText('Upload the manuscript and its figures')).toHaveCount(0);
        await reloadDraftToFiles(authorPage);
        await expect(authorPage.getByText('Upload the manuscript and its figures')).toBeVisible({timeout: T});
        await expect(authorPage.getByText(UPLOAD_DEFAULT_OPENING)).toHaveCount(0);

        // The Author's start screen: the new "Before you begin" and checklist.
        const authorAbout = await openSubmissionsPage(authorPage, tag);
        await authorAbout.noticeLink('Make a new submission').click();
        await expect(authorPage.getByRole('heading', {name: /Make a Submission/}).first()).toBeVisible({timeout: T});
        await expect(authorPage.getByText('Read the guidelines first')).toBeVisible({timeout: T});
        const confirmation = authorPage.locator('.pkpFormField').filter({has: startChecklistBox(authorPage)}).first();
        await expect(confirmation).toContainText('The manuscript is anonymised', {timeout: T});

        // "Edit" beside "Copyright Notice" opens "Author Guidance" (Rule 25).
        const mgrAbout = new AboutSubmissionsPage(page, tag);
        await mgrAbout.open();
        await mgrAbout.partEditLink('Copyright Notice').click();
        await workflow.waitLoaded();
        await expect(workflow.submissionTab).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await expect(workflow.sideTab('Author Guidance')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await expect(workflow.sideTab('Disable Submissions')).toHaveAttribute('aria-selected', 'false');
        await guidance.ready();

        // "Author Guidelines" emptied: the part leaves the visitor's page.
        await guidance.type('Author Guidelines', '');
        await guidance.save();
        await visitor.reload();
        await expect(visitor.part('Author Guidelines')).toHaveCount(0);
        await expect(visitor.partHeadings().first()).toHaveText(/^\s*Submission Preparation Checklist(\s|$)/);

        // "Privacy Statement" emptied on Settings › Website › "Setup".
        const website = new SettingsPages(page, tag);
        const privacy = await website.openWebsiteSetupTab('privacy');
        await privacy.typeRich('privacy-privacyStatement-control', '');
        await privacy.save();
        await visitor.reload();
        await expect(visitor.part('Privacy Statement')).toHaveCount(0);

        // Control: the parts whose texts are set still stand.
        await expectPartHeadings(visitor, ['Submission Preparation Checklist', 'Copyright Notice']);
        expect(await visitor.partText('Copyright Notice')).toBe('Authors keep the copyright of their work');
        await visitorPage.context().close();
    });

    test('S4: not accepting submissions', async ({asUser, browser, baseURL, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s4', testInfo);
        const manager = `${tag}mgr`;
        const author = `${tag}au`;
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
            plugins: {makesubmissionblockplugin: {enabled: true}},
            sidebar: ['makesubmissionblockplugin'],
        });
        const PARTS = ['Author Guidelines', 'Submission Preparation Checklist', 'Privacy Statement'];

        // Accepting: the visitor's and the Author's lines.
        const visitorPage = await signedOutPage(browser, baseURL);
        const visitor = await openSubmissionsPage(visitorPage, tag);
        await expectNoticeLine(visitor, LOGIN_LINE, ['Login', 'Register']);
        const authorPage = await actorPage(asUser, author);
        const authorAbout = await openSubmissionsPage(authorPage, tag);
        await expectNoticeLine(authorAbout, SIGNED_IN_LINE, ['Make a new submission', 'view your pending submissions']);

        // "Disable Submissions": a heading and an unticked box; ticked and saved.
        const page = await actorPage(asUser, manager);
        const workflow = new WorkflowSubmissionSettings(page, tag, {listTitle: 'Monograph Components'});
        await workflow.goto();
        await expect(workflow.sideTab('Disable Submissions')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await workflow.disableForm.ready();
        await expect(workflow.disableHeading()).toBeVisible();
        await expect(workflow.disableBox()).not.toBeChecked();
        await workflow.disableBox().check();
        await saveShowingStatus(page, workflow.disableForm);

        // The tab's help: the press's sentence, "press series" its one link.
        const help = disableHelp(page);
        await expect(help).toHaveText(DISABLE_HELP, {useInnerText: true, timeout: T});
        await expect(help.getByRole('link')).toHaveText(['press series']);

        // The visitor's page: the not-accepting sentence, no link.
        await visitor.reload();
        await expectNoticeLine(visitor, NOT_ACCEPTING, []);
        // Control, read here while submissions are disabled (before
        // "Accepting again"): the three parts still stand under the sentence.
        await expectPartHeadings(visitor, PARTS);

        // The Author's page: the same.
        await authorAbout.reload();
        await expectNoticeLine(authorAbout, NOT_ACCEPTING, []);

        // The Press Manager's page, from the header's "About" menu: the same.
        const mgrAbout = new AboutSubmissionsPage(page, tag);
        await mgrAbout.gotoHome();
        await mgrAbout.openFromMenu();
        await expectNoticeLine(mgrAbout, NOT_ACCEPTING, []);

        // The block: its link opens the "Submissions" page, same sentence.
        await visitor.gotoHome();
        const blockLink = visitorPage.locator('.block_make_submission a');
        await expect(blockLink).toHaveCount(1, {timeout: T});
        await blockLink.click();
        await expect(visitor.pageHeading()).toBeVisible({timeout: T});
        await expect(visitorPage).toHaveURL(new RegExp(`/index\\.php/${tag}/about/submissions$`));
        await expectNoticeLine(visitor, NOT_ACCEPTING, []);
        await expectPartHeadings(visitor, PARTS);

        // Accepting again: unticked and saved; both lines come back.
        await workflow.goto();
        await workflow.disableForm.ready();
        await expect(workflow.disableBox()).toBeChecked();
        await workflow.disableBox().uncheck();
        await workflow.disableForm.save();
        await visitor.reload();
        await expectNoticeLine(visitor, LOGIN_LINE, ['Login', 'Register']);
        await authorAbout.reload();
        await expectNoticeLine(authorAbout, SIGNED_IN_LINE, ['Make a new submission', 'view your pending submissions']);
        await visitorPage.context().close();
    });

    test('S5: the "Metadata" tab', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const manager = `${tag}mgr`;
        await ompApi.createContext({tag, users: [{username: manager, roles: ['manager']}]});
        const page = await actorPage(asUser, manager);
        const workflow = new WorkflowSubmissionSettings(page, tag, {listTitle: 'Monograph Components'});
        const md = workflow.metadata;

        // The tab at the install's settings.
        await workflow.goto('Metadata');
        await expect(md.box(KEYWORDS_BOX)).toBeChecked();
        await expect(md.choice(KEYWORDS_BOX, KEYWORDS_ASK)).toBeChecked();
        await expect(md.choices(KEYWORDS_BOX)).toHaveCount(3);
        await expect(md.box(SUBJECTS_BOX)).not.toBeChecked();
        await expect(md.choices(SUBJECTS_BOX)).toHaveCount(0);
        await expect(md.box(TYPE_BOX)).toBeChecked();
        await expect(md.choice(TYPE_BOX, TYPE_NONE)).toBeChecked();

        // An item ticked: three choices, "Do not request …".
        await md.box(SUBJECTS_BOX).check();
        await expect(md.choices(SUBJECTS_BOX)).toHaveCount(3);
        await expect(md.choiceStartingWith(SUBJECTS_BOX, 'Do not request')).toBeChecked();

        // "Thema Subjects": now shown, right under "Subjects", its box unticked (OMP4).
        await expect(md.itemHeading(THEMA)).toBeVisible({timeout: T});
        await expect.poll(() => md.headingAfter('Subjects'), {timeout: T}).toBe(THEMA);
        await expect(md.box(THEMA_BOX)).toBeVisible();
        await expect(md.box(THEMA_BOX)).not.toBeChecked();
        await expect(md.choices(THEMA_BOX)).toHaveCount(0);

        // "Thema Subjects" ticked: two choices, "Allow free-text …" selected (Rule 10a).
        await md.box(THEMA_BOX).check();
        await expect(md.choices(THEMA_BOX)).toHaveCount(2);
        await expect(md.choice(THEMA_BOX, THEMA_FREE)).toBeChecked();
        await expect(md.choice(THEMA_BOX, THEMA_ONLY)).not.toBeChecked();

        // "Thema Subjects" unticked and ticked again: back at "Allow free-text …" (Rule 10a).
        await md.choice(THEMA_BOX, THEMA_ONLY).check();
        await expect(md.choice(THEMA_BOX, THEMA_ONLY)).toBeChecked();
        await md.box(THEMA_BOX).uncheck();
        await expect(md.choices(THEMA_BOX)).toHaveCount(0);
        await expect(md.box(THEMA_BOX)).toBeVisible();
        await expect(md.box(THEMA_BOX)).not.toBeChecked();
        await md.box(THEMA_BOX).check();
        await expect(md.choices(THEMA_BOX)).toHaveCount(2);
        await expect(md.choice(THEMA_BOX, THEMA_FREE)).toBeChecked();
        await expect(md.choice(THEMA_BOX, THEMA_ONLY)).not.toBeChecked();
        await md.choice(THEMA_BOX, THEMA_ONLY).check();
        await expect(md.choice(THEMA_BOX, THEMA_ONLY)).toBeChecked();

        // "Thema Subjects" hidden, not saved: gone with "Subjects" unticked,
        // back as it was once ticked again (Rule 11a).
        await md.box(SUBJECTS_BOX).uncheck();
        await expect(md.choices(SUBJECTS_BOX)).toHaveCount(0);
        await expect(md.itemHeading(THEMA)).toHaveCount(0);
        await expect(md.box(THEMA_BOX)).toHaveCount(0);
        await expect(md.itemHeading('Subjects')).toBeVisible();
        await expect(md.itemHeading('Disciplines')).toBeVisible();
        await md.box(SUBJECTS_BOX).check();
        await expect(md.itemHeading(THEMA)).toBeVisible({timeout: T});
        await expect(md.box(THEMA_BOX)).toBeChecked();
        await expect(md.choices(THEMA_BOX)).toHaveCount(2);
        await expect(md.choice(THEMA_BOX, THEMA_ONLY)).toBeChecked();
        await expect(md.choice(THEMA_BOX, THEMA_FREE)).not.toBeChecked();
        await expect(md.choiceStartingWith(SUBJECTS_BOX, 'Do not request')).toBeChecked();

        // Unticked and ticked again: back at "Do not request …".
        await md.choice(KEYWORDS_BOX, KEYWORDS_REQUIRE).check();
        await expect(md.choice(KEYWORDS_BOX, KEYWORDS_REQUIRE)).toBeChecked();
        await md.box(KEYWORDS_BOX).uncheck();
        await expect(md.choices(KEYWORDS_BOX)).toHaveCount(0);
        await expect(md.choices(SUBJECTS_BOX)).toHaveCount(3);
        await md.box(KEYWORDS_BOX).check();
        await expect(md.choices(KEYWORDS_BOX)).toHaveCount(3);
        await expect(md.choice(KEYWORDS_BOX, KEYWORDS_NONE)).toBeChecked();

        // Saved: "Saving", then "Saved".
        await md.choice(KEYWORDS_BOX, KEYWORDS_REQUIRE).check();
        await saveShowingStatus(page, md);

        // After a reload: "Metadata" still open, the saved boxes and choices.
        await workflow.reload();
        await expect(workflow.sideTab('Metadata')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await md.ready();
        await expect(md.box(SUBJECTS_BOX)).toBeChecked();
        await expect(md.choiceStartingWith(SUBJECTS_BOX, 'Do not request')).toBeChecked();
        await expect(md.box(KEYWORDS_BOX)).toBeChecked();
        await expect(md.choice(KEYWORDS_BOX, KEYWORDS_REQUIRE)).toBeChecked();

        // "Thema Subjects" after the reload: ticked, "Only allow …" (Rules 10, 10a).
        await expect(md.box(THEMA_BOX)).toBeChecked();
        await expect(md.choices(THEMA_BOX)).toHaveCount(2);
        await expect(md.choice(THEMA_BOX, THEMA_ONLY)).toBeChecked();
        await expect(md.choice(THEMA_BOX, THEMA_FREE)).not.toBeChecked();

        // Control: "Enable coverage metadata", never touched, still unticked.
        await expect(md.box(COVERAGE_BOX)).not.toBeChecked();

        // "Thema Subjects" hidden and saved: read only after the reload
        // (OMP5 ❓: right after the save it shows under the unticked box).
        await md.box(SUBJECTS_BOX).uncheck();
        await expect(md.box(THEMA_BOX)).toHaveCount(0);
        await saveShowingStatus(page, md);
        await workflow.reload();
        await expect(workflow.sideTab('Metadata')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await md.ready();
        await expect(md.box(SUBJECTS_BOX)).toBeVisible();
        await expect(md.box(SUBJECTS_BOX)).not.toBeChecked();
        await expect(md.choices(SUBJECTS_BOX)).toHaveCount(0);
        await expect(md.itemHeading('Disciplines')).toBeVisible();
        await expect(md.itemHeading(THEMA)).toHaveCount(0);
        await expect(md.box(THEMA_BOX)).toHaveCount(0);
        await expect(md.box(KEYWORDS_BOX)).toBeChecked();
        await md.box(SUBJECTS_BOX).check();
        await expect(md.itemHeading(THEMA)).toBeVisible({timeout: T});
        await expect(md.box(THEMA_BOX)).toBeChecked();
        await expect(md.choice(THEMA_BOX, THEMA_ONLY)).toBeChecked();
        await expect(md.choice(THEMA_BOX, THEMA_FREE)).not.toBeChecked();

        // "Thema Subjects" unticked and saved: after the reload, "Subjects"
        // ticked and the Thema box under it unticked, no choices (Rule 10; Settings bullet 8).
        await md.box(THEMA_BOX).uncheck();
        await expect(md.choices(THEMA_BOX)).toHaveCount(0);
        await saveShowingStatus(page, md);
        await workflow.reload();
        await expect(workflow.sideTab('Metadata')).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await md.ready();
        await expect(md.box(SUBJECTS_BOX)).toBeChecked();
        await expect(md.itemHeading(THEMA)).toBeVisible({timeout: T});
        await expect.poll(() => md.headingAfter('Subjects'), {timeout: T}).toBe(THEMA);
        await expect(md.box(THEMA_BOX)).toBeVisible();
        await expect(md.box(THEMA_BOX)).not.toBeChecked();
        await expect(md.choices(THEMA_BOX)).toHaveCount(0);
        await expect(md.choices(SUBJECTS_BOX)).toHaveCount(3);

        // Control: "Enable coverage metadata", never touched, still unticked.
        await expect(md.box(COVERAGE_BOX)).toBeVisible();
        await expect(md.box(COVERAGE_BOX)).not.toBeChecked();
    });

    test('S6: add and edit a component', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const manager = `${tag}mgr`;
        await ompApi.createContext({tag, users: [{username: manager, roles: ['manager']}]});
        const page = await actorPage(asUser, manager);
        const workflow = new WorkflowSubmissionSettings(page, tag, {listTitle: 'Monograph Components'});
        const list = workflow.components;

        // The list: "Monograph Components", its three buttons, fifteen rows.
        await workflow.goto('Components');
        await expect(list.heading()).toBeVisible();
        await expect(list.headerLinks()).toHaveText(['Order', 'Add a Component', 'Restore Defaults']);
        await expect.poll(() => list.names(), {timeout: T}).toEqual(PRESS_COMPONENTS);

        // "Add a Component": the empty window.
        let win = await list.openAdd();
        await expect(win.heading()).toHaveText(/^\s*Add a Component\s*$/);
        await expect(win.nameBox()).toHaveValue('');
        await expect(win.dependentBox()).not.toBeChecked();
        await expect(win.supplementaryBox()).not.toBeChecked();
        await expect(win.metadataChoice()).toHaveText(/^\s*Document\s*$/);
        await expect(win.requiredChoice(REQUIRE_NO)).toBeChecked();
        await expect(win.requiredChoice(REQUIRE_YES)).not.toBeChecked();
        await expect(win.requiredNote()).toContainText('Required fields are marked with an asterisk: *');
        await expect(win.cancelLink()).toBeVisible();
        await expect(win.saveButton()).toBeVisible();

        // An empty "Name": refused under the box, the window stays.
        const sent = await win.saveRefusedInPlace(win.nameError());
        await expect(win.nameError()).toHaveText(REQUIRED);
        expect(sent, 'the browser refuses the empty name before sending').toBe(0);
        await expect(win.form()).toBeVisible();

        // A malformed "Key": a notice at the window's top right; closed with "×".
        await win.typeName('Survey Forms');
        await win.typeKey('-survey');
        await win.save();
        const malformed = pageNotices(page, KEY_MALFORMED);
        await expect(malformed).toBeVisible({timeout: T});
        await expectAtTopRight(page, malformed);
        await expect(win.form()).toBeVisible();
        // Its "×" removes it at once (well inside its five seconds), the window
        // still open.
        await malformed.getByRole('button', {name: 'Close'}).click();
        await expect(malformed).toHaveCount(0, {timeout: 2_000});
        await expect(win.form()).toBeVisible();

        // Added: the list gains "Survey Forms".
        await win.typeKey('SURVEY');
        await win.saveAndClose();
        await expect(list.row('Survey Forms')).toHaveCount(1, {timeout: T});

        // A taken "Key": refused; the notice stays while the mouse rests on it
        // and goes once it is moved off; then saved under another key (Rule 16).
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
        await expect(list.row('Survey Data')).toHaveCount(1, {timeout: T});

        // The same "Key" in small letters, saved with Enter: another key, its
        // spaces dropped (Fields; Rule 14).
        win = await list.openAdd();
        await win.typeKey(' survey ');
        await win.typeName('Survey Notes');
        await win.enterInNameAndClose();
        await expect(list.row('Survey Notes')).toHaveCount(1, {timeout: T});
        win = await list.openEdit('Survey Notes');
        await expect(win.nameBox()).toHaveValue('Survey Notes');
        await expect(win.keyBox()).toHaveValue('survey');
        expect(await win.cancel(), '"Cancel" asks nothing').toEqual([]);

        // A name already in the list: accepted, two rows read alike (Rule 14).
        win = await list.openAdd();
        await win.typeName('Survey Notes');
        await expect(win.keyBox()).toHaveValue('');
        await win.saveAndClose();
        await expect(list.row('Survey Notes')).toHaveCount(2, {timeout: T});

        // Edited: the window filled with the saved values; "Save" closes it
        // with no notice, the row renamed.
        win = await list.openEdit('Survey Forms');
        await expect(win.heading()).toHaveText(/^\s*Edit\s*$/);
        await expect(win.nameBox()).toHaveValue('Survey Forms');
        await expect(win.keyBox()).toHaveValue('SURVEY');
        await win.typeName('Survey Instruments');
        await win.saveAndClose();
        await expect(list.row('Survey Instruments')).toHaveCount(1, {timeout: T});
        await expect(list.row('Survey Forms')).toHaveCount(0);
        await expect(pageNotices(page)).toHaveCount(0);

        // An install component: its key shown, not editable; required.
        win = await list.openEdit('Book Manuscript');
        await expect(win.keyBox()).toBeVisible();
        await expect(win.keyBox()).not.toHaveValue('');
        await expect(win.keyBox()).not.toBeEditable();
        await expect(win.requiredChoice(REQUIRE_YES)).toBeChecked();

        // "Cancel" after a change: closes without asking, nothing kept.
        await win.typeName('Main Text');
        const asked = await win.cancel();
        expect(asked).toEqual([]);
        await expect(list.row('Book Manuscript')).toHaveCount(1, {timeout: T});
        await expect(list.row('Main Text')).toHaveCount(0);

        // "Close" after a change: the browser asks; "OK" closes the window with
        // nothing saved (Rule 15).
        win = await list.openEdit('Survey Instruments');
        await win.typeName('Surveys');
        await win.nameBox().blur();
        expect(await win.closeAsked({accept: true})).toBe(FORM_CHANGED);
        await expect(list.row('Survey Instruments')).toHaveCount(1);
        await expect(list.row('Surveys')).toHaveCount(0);

        // Control: the second browser's list.
        const second = await actorPage(asUser, manager);
        const secondWorkflow = new WorkflowSubmissionSettings(second, tag, {listTitle: 'Monograph Components'});
        await secondWorkflow.goto('Components');
        const secondList = secondWorkflow.components;
        await expect(secondList.row('Survey Instruments')).toHaveCount(1, {timeout: T});
        await expect(secondList.row('Survey Data')).toHaveCount(1);
        await expect(secondList.row('Survey Notes')).toHaveCount(2);
        await expect(secondList.row('Survey Forms')).toHaveCount(0);
        await expect(secondList.row('Main Text')).toHaveCount(0);
        await expect(secondList.row('Surveys')).toHaveCount(0);
        await expect(secondList.row('Book Manuscript')).toHaveCount(1);
    });

    test('S7: delete a component, restore the defaults and order the list', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s7', testInfo);
        const manager = `${tag}mgr`;
        const author = `${tag}au`;
        await ompApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
            components: {'Field Notes': {metadata: 'document'}},
        });
        await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: author,
            files: [{file: 'article.pdf', genre: 'Index'}],
        });
        const {submissionId: draftId} = await ompApi.createSubmission({tag: `${tag}d`, context: tag, submitter: author, submitted: false});

        // The Author's draft, open at "Upload Files".
        const authorPage = await actorPage(asUser, author);
        await openDraftAtFiles(authorPage, tag, draftId);

        const page = await actorPage(asUser, manager);
        const workflow = new WorkflowSubmissionSettings(page, tag, {listTitle: 'Monograph Components'});
        const list = workflow.components;
        const asked = recordDialogs(page);
        await workflow.goto('Components');
        await expect(list.row('Field Notes')).toHaveCount(1, {timeout: T});

        // A delete refused: the question, the browser pop-up, Escape; the row
        // stays. Then again, left by a press beside the window (Rules 17, 17a).
        let del = await list.openDelete('Index');
        await expect(del.question()).toHaveText(wholeText(DELETE_QUESTION));
        await expect(del.button('OK')).toBeVisible();
        await expect(del.button('Cancel')).toBeVisible();
        expect(await list.confirmDeleteRefused(del)).toBe(DELETE_REFUSED);
        await list.leaveRefusedDelete(del, 'escape');
        await expect(list.row('Index')).toHaveCount(1, {timeout: T});
        del = await list.openDelete('Index');
        expect(await list.confirmDeleteRefused(del)).toBe(DELETE_REFUSED);
        await list.leaveRefusedDelete(del, 'beside');
        await expect(list.row('Index')).toHaveCount(1, {timeout: T});
        expect(asked, 'the two refusals and nothing else').toEqual([`alert: ${DELETE_REFUSED}`, `alert: ${DELETE_REFUSED}`]);
        asked.length = 0;

        // Deleted: "Prospectus" leaves the list (Rule 17b).
        del = await list.openDelete('Prospectus');
        expect((await list.confirmDelete(del)).status()).toBe(200);
        await expect(list.row('Prospectus')).toHaveCount(0, {timeout: T});
        await expect(list.row('Preface')).toHaveCount(1);

        // The Author's upload: "Prospectus" is not offered; "Index", whose
        // delete was refused, still is (the scenario's control; Rules 7, 17a,
        // 17b). The window is closed without "Save".
        await reloadDraftToFiles(authorPage);
        const files = new WizardFilesPanel(authorPage);
        const upload = {name: 'u58-upload.txt', mimeType: 'text/plain', buffer: Buffer.from('U58 upload')};
        const row = await files.add(files.emptyUploadButton(), upload, upload.name);
        await expect(files.genrePrompt(row)).toHaveText('What kind of file is this?');
        await files.genreButtons(row).filter({hasText: wholeText('Other')}).click();
        const editPanel = files.editPanel(upload.name);
        await expect(editPanel).toBeVisible({timeout: T});
        await expect(files.editRadios(upload.name).first()).toBeVisible({timeout: T});
        const offered = await files.editRadioLabels(upload.name);
        expect(offered).toContain('Index');
        expect(offered).toContain('Preface');
        expect(offered).not.toContain('Prospectus');
        await editPanel.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(editPanel).toHaveCount(0, {timeout: T});

        // The Author's "Review": the required component's file is missing (Rule 20).
        await continueToReview(authorPage);
        await expect(reviewPanel(authorPage, 'Files')).toContainText(NO_BOOK_MANUSCRIPT, {timeout: T});
        await expect(submitButton(authorPage)).toBeDisabled();

        // The required component deleted, with no further warning; the
        // Author's "Review" asks for no file, and "Submit" can be pressed (Rule 17).
        del = await list.openDelete('Book Manuscript');
        await expect(del.question()).toHaveText(wholeText(DELETE_QUESTION));
        expect((await list.confirmDelete(del)).status()).toBe(200);
        await expect(list.row('Book Manuscript')).toHaveCount(0, {timeout: T});
        await expect(page.getByRole('dialog')).toHaveCount(0);
        await expect(pageNotices(page)).toHaveCount(0);
        expect(asked, 'no browser question or warning').toEqual([]);
        await reloadDraftToFiles(authorPage);
        await continueToReview(authorPage);
        await expect(reviewPanel(authorPage, 'Files')).toContainText(upload.name, {timeout: T});
        await expect(reviewPanel(authorPage, 'Files')).not.toContainText('You must upload');
        await expect(submitButton(authorPage)).toBeEnabled();

        // An install component renamed (Rule 15).
        const win = await list.openEdit('Other');
        await win.typeName('Other Files');
        await win.saveAndClose();
        await expect(list.row('Other Files')).toHaveCount(1, {timeout: T});
        await expect(list.row('Other')).toHaveCount(0);

        // "Restore Defaults": "Prospectus" and "Book Manuscript" back in their
        // places, "Other" again, "Field Notes" still listed [A1] (Rules 17c, 18).
        let restore = await list.openRestore();
        await expect(restore.question()).toHaveText(wholeText(RESTORE_QUESTION));
        await list.confirmRestore(restore);
        await expect(list.row('Prospectus')).toHaveCount(1, {timeout: T});
        await expect(list.row('Book Manuscript')).toHaveCount(1);
        await expect(list.row('Other')).toHaveCount(1);
        await expect(list.row('Other Files')).toHaveCount(0);
        await expect(list.row('Field Notes')).toHaveCount(1);
        const restored = await list.names();
        expect(restored.filter((name) => name !== 'Field Notes')).toEqual(PRESS_COMPONENTS);
        const at = restored.indexOf('Prospectus');
        expect([restored[at - 1], restored[at + 1]]).toEqual(['Preface', 'Table']);
        expect(restored[restored.length - 1]).toBe('Other');

        // Ordering cancelled: the rows back as they were, "Other" last (Rule 19).
        await list.startOrdering();
        await expect(list.dragHandles()).toHaveCount(restored.length);
        await list.drag('Other', restored[0]);
        await expect.poll(async () => (await list.names())[0], {timeout: T}).toBe('Other');
        await list.cancelOrdering();
        await expect.poll(() => list.names(), {timeout: T}).toEqual(restored);
        await expect(list.dragHandles()).toHaveCount(0);

        // Ordering left unfinished: the header's buttons do nothing; another
        // side tab and back keeps the order and the handles; a reload drops
        // them and asks nothing (Rule 19a).
        await list.startOrdering();
        await list.drag('Other', restored[0]);
        const dragged = ['Other', ...restored.slice(0, -1)];
        await expect.poll(() => list.names(), {timeout: T}).toEqual(dragged);
        for (const name of ['Order', 'Add a Component', 'Restore Defaults']) {
            expect(await list.pressWhileOrdering(name), `"${name}" sends nothing`).toBe(0);
            await expect(page.getByRole('dialog')).toHaveCount(0);
            await expect(list.dragHandles()).toHaveCount(dragged.length);
            expect(await list.names()).toEqual(dragged);
        }
        await workflow.openSideTab('Metadata');
        await workflow.openSideTab('Components');
        await expect(list.dragHandles()).toHaveCount(dragged.length);
        expect(await list.names()).toEqual(dragged);
        await workflow.reload();
        await expect(workflow.selectedSideTab()).toHaveText('Components', {timeout: T});
        await list.waitLoaded();
        await expect(list.dragHandles()).toHaveCount(0);
        const reloaded = await list.names();
        expect(reloaded[reloaded.length - 1]).toBe('Other');
        expect(reloaded.filter((name) => name !== 'Field Notes')).toEqual(PRESS_COMPONENTS);
        expect(asked, 'nothing asks before the reload').toEqual([]);

        // Ordering done: "Other" first, also after a reload (Rule 19).
        await list.startOrdering();
        await list.drag('Other', reloaded[0]);
        await expect.poll(async () => (await list.names())[0], {timeout: T}).toBe('Other');
        await list.done();
        await expect.poll(async () => (await list.names())[0], {timeout: T}).toBe('Other');
        await workflow.reload();
        await expect(workflow.selectedSideTab()).toHaveText('Components', {timeout: T});
        await list.waitLoaded();
        await expect.poll(async () => (await list.names())[0], {timeout: T}).toBe('Other');

        // "Restore Defaults" after ordering: the install's order again; "Field
        // Notes", placed fifth, stands beside the install's fifth (Rule 18).
        await list.startOrdering();
        await list.dragDownToPlace('Field Notes', 5);
        await list.done();
        await expect.poll(async () => (await list.names())[4], {timeout: T}).toBe('Field Notes');
        restore = await list.openRestore();
        await expect(restore.question()).toHaveText(wholeText(RESTORE_QUESTION));
        await list.confirmRestore(restore);
        await expect.poll(async () => (await list.names())[0], {timeout: T}).toBe('Appendix');
        const placed = await list.names();
        expect(placed[placed.length - 1]).toBe('Other');
        expect(placed.filter((name) => name !== 'Field Notes')).toEqual(PRESS_COMPONENTS);
        expect(Math.abs(placed.indexOf('Field Notes') - placed.indexOf('Glossary')), '"Field Notes" beside "Glossary"').toBe(1);

        // Control: "Index", whose delete was refused, is still listed (Rule 17a).
        await expect(list.row('Index')).toHaveCount(1);
    });
});
