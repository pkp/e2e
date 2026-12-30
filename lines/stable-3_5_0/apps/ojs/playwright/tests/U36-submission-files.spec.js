// @ts-check
/**
 * @file playwright/tests/U36-submission-files.spec.js
 *
 * Submission files — OJS suite, one test per canonical scenario the spec
 * runs on OJS (S1–S10, S12 and S13; scenario 11 is OPS-only).
 * Spec: docs/specs/U36-submission-files.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A2 🐞: S7 reads the Author's menu on the file they uploaded; nothing
 *   reads it on the file an editor uploaded.
 * - A3 🐞, A27 🐞: S6 reads that the Copyeditor's window opens on "History";
 *   nothing reads what that tab shows them, or the browser's alerts.
 * - A7 🐞: on the round that asks for no revisions S7 reads that no "Upload
 *   revisions" button shows and that "Revisions Uploaded" reads "No Items";
 *   it neither reads nor presses the "Upload" above that list there. It
 *   presses that "Upload" only on the accepted round, where it works.
 * - A11 🐞: S9 chooses the component before "Save" in "Edit notes.md".
 * - A12 🐞: S4 and S7 read the zip's name as the submission's number, then
 *   hyphens, then "submission-files.zip", without fixing their count.
 * - A25 🐞: S9 presses "Cancel upload" on a throttled upload only.
 * - A29 🐞: S9 reads the screen-reader status on the empty panel and after
 *   a finished upload; nothing reads it right after "Cancel upload".
 * - A32 🐞: the fleets run at UTC, where the dates S5 and S8 read are right.
 * - A6 of U38 🐞, and a revision's file name in "History" (a fault of this
 *   version with no register entry): S3 counts the rows that open "A file
 *   revision" and reads the new one's ending, never the name between them;
 *   how many rows the two cancelled revisions left is not asserted.
 * - A10 of U17: S13 asserts that the API's download address gives no file,
 *   never its status or its words.
 * - A1, A4–A6, A8–A10, A13–A22, A24, A26, A28, A30, A31, A33–A35, OJS1: not
 *   on these scenarios' paths. OPS1, OPS2: another app's territory.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only (A1, A7). Every test seeds its own submission with a unique
 * tag (M5); the starting files come from `files[]` and
 * `reviewRounds[].files[]` (footnote s0), every other file is uploaded on
 * screen. S5 and S6 run on a scratch journal with throwaway accounts: each
 * reads the notices "Removed file.", "Note posted." and "Note deleted.",
 * which the app queues per user and the next page fetch of ANY session of
 * that user takes (patterns.md parallel lesson 2), so a roster persona used
 * by other workers could lose them. S8's "Open" review and S10 run on
 * scratch journals as the spec's Givens say (`review` and `components`
 * passthrough keys); S8 reads that journal's Section Editor's mailbox and
 * its Author's Tasks panel, S13 its Editor's own API key. Every absence is
 * read settled (an exact list, a class, a count after the window's own
 * answer) and paired with a positive control taken the same way (M4, M6).
 * A browser question is read from a recorder on the page's `dialog` event
 * that answers "dismiss" (S2, S8), so a question nobody expects keeps its
 * window open; S8 reads the Reviewer's "Reviewer Files" before and after a
 * reload. Downloads are read through Playwright's download event (the
 * suggested name; S3 and S13 compare the bytes with the fixture's). S5
 * takes "today" in UTC before and after the upload, so a run that crosses
 * midnight passes on either day; S8 compares days, since the workflow's
 * list writes "2026-12-23" and the older lists "December 23, 2026".
 * Reads that differ from the letter of a bullet: S6 reads "newest first" on
 * the test's own note, since the seeded note and the upload share one
 * second and tie; S9 does not read the spinner a component link shows for
 * the length of one request; S12 reads its two new "History" rows at the
 * top by their opening and their ending. S12 sends the two edits Rule 10b
 * names with the workflow page's own session and CSRF token; S13 sends the
 * three requests Rule 10c names from a cookie-less request context, the
 * token made on the Profile's "API Key" tab. Those are an API no screen
 * calls, checked directly (the Frame's one exception).
 * Waits are web-first (A5). Everything runs in the parallel `ojs` project.
 */
const fs = require('fs');
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ProfilePage} = require('../../../../shared/playwright/pages/ProfilePage.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {SubmissionWizardPage} = require('../pages/SubmissionWizardPage.js');
const {
    WorkflowPage: ReviewStage,
    DecisionPage,
    openAddReviewerModal,
    selectReviewer,
    openFilesToBeReviewed,
    cancelAddReviewer,
} = require('../pages/ReviewStagePages.js');
const {
    MENU_KEYS,
    WIZARD_STEPS,
    NOT_A_REVISION,
    SUPPLEMENTARY_FIELDS,
    FORM_CHANGED_QUESTION,
    DELETE_QUESTION,
    FileList,
    UploadWizard,
    EditFileWindow,
    InformationCenter,
    DeleteFileDialog,
    SelectFilesWindow,
    ReviewerFileList,
    OlderFileList,
    longDate,
    WizardFilesPanel,
    recordBrowserDialogs,
    zipEntryNames,
} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');

const JOURNAL = 'publicknowledge';
const MANAGER = 'manager.maya';
const EDITOR = 'editor.diana';
const SECTION_EDITOR = 'sectioneditor.ana';
const AUTHOR = 'author.alex';
const REVIEWER = 'reviewer.julia';
const REVIEWER_NAME = 'Julia Reviewer';
const UNASSIGNED_REVIEWER_NAME = 'Paul Reviewer';

const SUBMISSION_FILES = 'Submission Files';
const DRAFT_FILES = 'Draft Files';
const FILES_FOR_REVIEW = 'Files for Review';
const REVISIONS_UPLOADED = 'Revisions Uploaded';
const PRODUCTION_READY_FILES = 'Production Ready Files';

const UPLOAD_SUBMISSION_FILE = 'Upload Submission File';
const UPLOAD_REVIEW_FILE = 'Upload Review File';
const UPLOAD_PRODUCTION_READY_FILE = 'Upload a Production Ready File';
const UPLOAD_DEPENDENT_FILE = 'Upload a Dependent File';
const REVIEWER_UPLOAD_FILE = 'Upload File';
const SELECT_COMPONENT = 'Select article component';

const MAIN = 'Article Text';
const SUPPLEMENTARY = 'Research Instrument';
const ANOTHER_SUPPLEMENTARY = 'Research Materials';
const DEPENDENT_COMPONENTS = ['Multimedia', 'Image', 'HTML Stylesheet'];
/** Every component of the install's list but "Article Text" (S10's second journal). */
const ALL_BUT_MAIN = [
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

const ROW_MENU = ['Edit', 'More Information', 'Delete'];

const REVISE_QUESTION = 'If you are uploading a revision of an existing file, please indicate which file.';
const REFUSED = 'The current role does not have access to this operation.';
const PRE_REVIEW_DISCUSSIONS = 'Pre-Review Discussions';
const REVISIONS_REQUESTED = 'Revisions have been requested.';
const REVISIONS_SUBMITTED = 'Revisions have been submitted and a decision is needed.';
const REVISION_TASK = 'Revision required.';
const REVISED_SUBJECT = 'Revised Version Uploaded';
/** How a revision's row opens in "History"; the name after it is not read (header). */
const REVISION_ROW = 'A file revision';

/** An upload fixture's path. */
const fx = (name) => path.join(__dirname, '..', 'fixtures', 'files', name);

/** A fixture's bytes. */
const bytesOf = (name) => fs.readFileSync(fx(name));

/** The bytes of a download. */
const downloadedBytes = async (download) => fs.readFileSync(await download.path());

/** Today in UTC (the fleets' time zone), `YYYY-MM-DD`. */
const utcToday = () => new Date().toISOString().slice(0, 10);

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u36${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Seed a submission on a journal (footnote s0). */
async function seed(ojsApi, tag, {context = JOURNAL, submitter = AUTHOR, ...extra} = {}) {
    return await ojsApi.createSubmission({
        tag,
        context,
        submitter,
        title: `Submission ${tag}`,
        ...extra,
    });
}

/**
 * A scratch journal with throwaway accounts, one per role key given.
 * Returns the usernames by role key.
 */
async function seedScratchJournal(ojsApi, tag, roles, extra = {}) {
    const users = {};
    for (const role of roles) {
        users[role] = `${role.slice(0, 2)}${tag}`;
    }
    await ojsApi.createContext({
        tag,
        users: roles.map((role) => ({username: users[role], roles: [role]})),
        ...extra,
    });
    return users;
}

/** A page as `username`, on the submission's workflow at a stage (editorial view). */
async function openWorkflow(asUser, username, submissionId, {contextPath = JOURNAL, stage = null} = {}) {
    const page = await (await asUser(username)).newPage();
    const frame = new WorkflowPage(page, contextPath);
    await frame.gotoEditorial(submissionId, stage ? {menuKey: MENU_KEYS[stage]} : {});
    return {page, frame};
}

/**
 * Land the same address again: a closed legacy window can leave a hidden
 * shell over the workflow that hides its tables from role reads until the
 * next navigation (patterns.md locator pitfall 4).
 */
async function reland(page, frame, submissionId) {
    await page.goto(page.url());
    await frame.expectOpen(submissionId);
}

/** A "History" row an "Edit" save (or an API edit) adds (Rule 13a). */
const isMetadataEvent = (event) => /^The metadata for file ".*" was edited by \S+\.$/.test(event);

/** The account's "Tasks" window, opened on a page loaded afresh; its rows with `sentence` for `title`. */
async function openTasks(page, sentence, title) {
    const tasks = new TasksPanel(page);
    await tasks.open();
    return {tasks, rows: tasks.row(sentence).filter({hasText: title})};
}

/**
 * Rule 10b's edit, sent from an open back-office page in that page's own
 * session with its CSRF token (the shape U60 uses for a direct request).
 */
async function editFileThroughApi(page, submissionId, fileId, body) {
    await page.waitForFunction(() => !!(window.pkp && window.pkp.currentUser && window.pkp.currentUser.csrfToken), null, {
        timeout: 30_000,
    });
    const token = await page.evaluate(() => window.pkp.currentUser.csrfToken);
    return await page.request.put(`/index.php/${JOURNAL}/api/v1/submissions/${submissionId}/files/${fileId}?stageId=1`, {
        headers: {'X-Csrf-Token': token},
        data: body,
    });
}

/**
 * An account's API token (S13): its own Profile "API Key" tab, "Create API
 * Key", the key read from the box (as U03 S9 makes one).
 */
async function createApiToken(asUser, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    const profile = new ProfilePage(page, contextPath);
    await profile.goto('apiKey');
    await profile.createApiKey();
    await expect(profile.apiKeyBox()).toHaveValue(/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/);
    const token = await profile.apiKeyBox().inputValue();
    await page.close();
    return token;
}

/**
 * A `GET` sent by "a program, not the signed-in browser" (S13): a
 * cookie-less request context with the token as `Authorization: Bearer`.
 * Returns the status, the body's bytes and its text.
 */
async function applicationGet(playwright, baseURL, address, token) {
    const application = await playwright.request.newContext({baseURL, storageState: {cookies: [], origins: []}});
    try {
        const response = await application.get(address, {headers: {Authorization: `Bearer ${token}`}, maxRedirects: 0});
        const body = await response.body();
        return {status: response.status(), body, text: body.toString('utf8')};
    } finally {
        await application.dispose();
    }
}

/** A notice the app shows after a legacy save ("Removed file.", "Note posted."). */
function notice(page, text) {
    return page.getByText(text).first();
}

test.describe('submission files', () => {
    test('S1: upload a new file', {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {submissionId} = await seed(ojsApi, tag, {files: [{file: 'article.pdf'}, {file: 'article.docx'}]});

        const {page, frame} = await openWorkflow(asUser, MANAGER, submissionId, {stage: 'submission'});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        await list.expectNames(['article.pdf', 'article.docx']);
        const docxNumber = await list.rowNumber(await list.expectRow('article.docx', {type: MAIN}));
        const pdfNumber = await list.rowNumber(await list.expectRow('article.pdf', {type: MAIN}));

        // The window: title, the three steps, "Continue" and the "Cancel" link.
        await list.uploadButton().click();
        const wizard = new UploadWizard(page, UPLOAD_SUBMISSION_FILE);
        await wizard.expectOpen();
        await expect(wizard.steps()).toHaveText(WIZARD_STEPS);
        await expect(wizard.continueButton()).toBeVisible();
        await expect(wizard.cancelLink()).toBeVisible();

        // Step 1 before a choice: the revise list on "not a revision" listing
        // article.pdf and article.docx; the component list on its prompt, with no dependent
        // component (a supplementary one is the positive control); no upload
        // box; "Continue" greyed out.
        await expect(wizard.dialog()).toContainText(REVISE_QUESTION);
        await expect(wizard.dialog()).toContainText('Article Component');
        await expect
            .poll(async () => {
                const [first, ...files] = await wizard.optionTexts(wizard.reviseSelect());
                return [first, ...files.sort()];
            })
            .toEqual([NOT_A_REVISION, 'article.docx', 'article.pdf']);
        expect(await wizard.selectedText(wizard.reviseSelect())).toBe(NOT_A_REVISION);
        const components = await wizard.optionTexts(wizard.componentSelect());
        expect(components[0]).toBe(SELECT_COMPONENT);
        expect(await wizard.selectedText(wizard.componentSelect())).toBe(SELECT_COMPONENT);
        expect(components).toContain(SUPPLEMENTARY);
        expect(components).not.toContain('Image');
        expect(components).not.toContain('HTML Stylesheet');
        await wizard.expectUploadBoxHidden();
        await expect(wizard.continueButton()).toBeDisabled();

        // The upload box once a component is chosen, then the uploaded file.
        await wizard.chooseComponent(SUPPLEMENTARY);
        await wizard.expectUploadBoxShown();
        await expect(wizard.uploadFileButton()).toBeVisible();
        await expect(wizard.uploadBox()).toContainText('Drag and drop a file here to begin upload');
        await wizard.attach(fx('notes.md'), 'notes.md');
        await expect(wizard.changeFileButton()).toBeVisible();

        // "2. Review Details" for a supplementary component.
        await wizard.continueTo(WIZARD_STEPS[1]);
        await expect(wizard.nameBox()).toHaveValue('notes.md');
        for (const label of SUPPLEMENTARY_FIELDS) {
            await expect(wizard.field(label), `step 2 shows "${label}"`).toBeVisible();
        }

        // "3. Confirm".
        await wizard.continueTo(WIZARD_STEPS[2]);
        await expect(wizard.fileAddedHeading()).toBeVisible();
        await expect(wizard.addAnotherButton()).toBeVisible();
        await expect(wizard.completeButton()).toBeVisible();

        // "Add Another File": step 1 again; a main-work file's step 2 holds the
        // name box alone.
        await wizard.addAnotherButton().click();
        await wizard.expectStep(WIZARD_STEPS[0]);
        await expect(wizard.componentSelect()).toBeVisible({timeout: 30_000});
        await wizard.chooseComponent(MAIN);
        await wizard.attach(fx('article.pdf'), 'article.pdf');
        await wizard.continueTo(WIZARD_STEPS[1]);
        await expect(wizard.nameBox()).toHaveValue('article.pdf');
        await expect(wizard.reviewDetailsPanel().getByRole('textbox')).toHaveCount(1);
        await wizard.nameBox().fill('Final manuscript');
        await wizard.continueTo(WIZARD_STEPS[2]);
        await wizard.complete();

        // The list: both new files, each with a number of its own and a date;
        // the highest number stands first.
        await expect.poll(() => list.names(), {timeout: 30_000}).toEqual(['Final manuscript', 'notes.md', 'article.docx', 'article.pdf']);
        const notesRow = await list.expectRow('notes.md', {type: SUPPLEMENTARY});
        const finalRow = await list.expectRow('Final manuscript', {type: MAIN});
        const docxRow = await list.expectRow('article.docx', {type: MAIN});
        const pdfRow = await list.expectRow('article.pdf', {type: MAIN});
        const numbers = [];
        for (const row of [finalRow, notesRow, docxRow, pdfRow]) {
            numbers.push(Number(await list.rowNumber(row)));
        }
        expect(new Set(numbers).size, 'each row has a number of its own').toBe(4);
        expect(numbers, 'the highest number first').toEqual([...numbers].sort((a, b) => b - a));
        // Control: the two files already listed kept their numbers.
        expect([String(numbers[2]), String(numbers[3])]).toEqual([docxNumber, pdfNumber]);
        const revisable = ['article.pdf', 'article.docx', 'notes.md', 'Final manuscript'];

        // The Journal Manager's row menus, in order.
        expect(await list.menuEntries(list.row('article.docx'))).toEqual(ROW_MENU);
        expect(await list.menuEntries(notesRow)).toEqual(ROW_MENU);

        // The assigned Section Editor: the same "Upload" and window, the same
        // components and files to revise, and the three entries on each row.
        const {page: sePage, frame: seFrame} = await openWorkflow(asUser, SECTION_EDITOR, submissionId, {stage: 'submission'});
        const seList = new FileList(sePage, seFrame, SUBMISSION_FILES);
        await seList.expectNames(revisable);
        await expect(seList.uploadButton()).toBeVisible();
        await seList.uploadButton().click();
        const seWizard = new UploadWizard(sePage, UPLOAD_SUBMISSION_FILE);
        await seWizard.expectOpen();
        await expect.poll(() => seWizard.optionTexts(seWizard.componentSelect())).toEqual(components);
        await expect
            .poll(async () => (await seWizard.optionTexts(seWizard.reviseSelect())).sort())
            .toEqual([NOT_A_REVISION, ...revisable].sort());
        await seWizard.cancel({uploaded: false});
        for (const name of revisable) {
            expect(await seList.menuEntries(seList.row(name)), `the Section Editor's menu on ${name}`).toEqual(ROW_MENU);
        }
    });

    test('S2: leave the wizard before "Complete"', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {submissionId} = await seed(ojsApi, tag, {files: [{file: 'article.pdf'}]});

        const {page, frame} = await openWorkflow(asUser, MANAGER, submissionId, {stage: 'submission'});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        await list.expectNames(['article.pdf']);
        const asked = recordBrowserDialogs(page, {fallback: 'dismiss'});

        // "Close" with only a component chosen: the browser asks; "Cancel"
        // keeps the window on step 1.
        await list.uploadButton().click();
        let wizard = new UploadWizard(page, UPLOAD_SUBMISSION_FILE);
        await wizard.expectOpen();
        await wizard.chooseComponent(SUPPLEMENTARY);
        await wizard.expectUploadBoxShown();
        asked.answerNext('dismiss');
        await wizard.closeButton().click();
        await expect.poll(() => asked.messages).toEqual([FORM_CHANGED_QUESTION]);
        await expect(wizard.dialog()).toBeVisible();
        await wizard.expectStep(WIZARD_STEPS[0]);
        expect(await wizard.selectedText(wizard.componentSelect()), 'the choice stands').toBe(SUPPLEMENTARY);

        // "Close" on step 1 after the upload: the same question; "Cancel"
        // keeps the window, "OK" closes it with the file kept.
        await wizard.attach(fx('notes.md'), 'notes.md');
        asked.answerNext('dismiss');
        await wizard.closeButton().click();
        await expect.poll(() => asked.messages).toEqual([FORM_CHANGED_QUESTION, FORM_CHANGED_QUESTION]);
        await expect(wizard.dialog()).toBeVisible();
        await wizard.expectStep(WIZARD_STEPS[0]);
        asked.answerNext('accept');
        await wizard.closeButton().click();
        await wizard.expectClosed();
        expect(asked.messages).toEqual([FORM_CHANGED_QUESTION, FORM_CHANGED_QUESTION, FORM_CHANGED_QUESTION]);
        await list.expectRow('notes.md', {type: SUPPLEMENTARY});

        // "Close" on step 2: nothing asks; the typed name is not kept.
        await list.uploadButton().click();
        wizard = new UploadWizard(page, UPLOAD_SUBMISSION_FILE);
        await wizard.expectOpen();
        await wizard.chooseComponent(SUPPLEMENTARY);
        await wizard.attach(fx('profile-image-400.png'), 'profile-image-400.png');
        await wizard.continueTo(WIZARD_STEPS[1]);
        await wizard.nameBox().fill('Instrument photo');
        await wizard.closeButton().click();
        await wizard.expectClosed();
        expect(asked.messages, 'nothing asks on step 2').toHaveLength(3);
        await list.expectRow('profile-image-400.png', {type: SUPPLEMENTARY});
        await expect(list.row('Instrument photo')).toHaveCount(0);

        // "Close" on step 3: nothing asks; the name saved on step 2 stands.
        await list.uploadButton().click();
        wizard = new UploadWizard(page, UPLOAD_SUBMISSION_FILE);
        await wizard.expectOpen();
        await wizard.chooseComponent(SUPPLEMENTARY);
        await wizard.attach(fx('notes.md'), 'notes.md');
        await wizard.continueTo(WIZARD_STEPS[1]);
        await wizard.nameBox().fill('Closed at step three');
        await wizard.continueTo(WIZARD_STEPS[2]);
        await wizard.closeButton().click();
        await wizard.expectClosed();
        expect(asked.messages, 'nothing asks on step 3').toHaveLength(3);
        await list.expectRow('Closed at step three', {type: SUPPLEMENTARY});

        // "Cancel" after a new upload: nothing asks, and the file is gone.
        await list.uploadButton().click();
        wizard = new UploadWizard(page, UPLOAD_SUBMISSION_FILE);
        await wizard.expectOpen();
        await wizard.chooseComponent('Other');
        await wizard.attach(fx('article.html'), 'article.html');
        await wizard.cancel();
        expect(asked.messages, 'nothing asks on "Cancel"').toHaveLength(3);

        // Control: the four kept files, and no article.html.
        await list.expectNames(['article.pdf', 'notes.md', 'profile-image-400.png', 'Closed at step three']);
        await expect(list.row('article.html')).toHaveCount(0);
        asked.stop();
    });

    test('S3: revise a file', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {submissionId} = await seed(ojsApi, tag, {files: [{file: 'article.pdf'}, {file: 'article.docx'}]});

        const {page, frame} = await openWorkflow(asUser, MANAGER, submissionId, {stage: 'submission'});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        const number = await list.rowNumber(await list.expectRow('article.pdf', {type: MAIN}));
        /** The list, top to bottom: article.docx above the file `name` under article.pdf's number. */
        const expectList = async (name) => {
            await expect.poll(() => list.names(), {timeout: 30_000}).toEqual(['article.docx', name]);
            await expect(list.numberCell(list.row(name))).toHaveText(number);
        };
        await expectList('article.pdf');

        // The file to revise: the component follows it, greyed out, and the
        // upload box shows.
        await list.uploadButton().click();
        let wizard = new UploadWizard(page, UPLOAD_SUBMISSION_FILE);
        await wizard.expectOpen();
        await wizard.expectUploadBoxHidden();
        await wizard.chooseRevision('article.pdf');
        await expect.poll(() => wizard.selectedText(wizard.componentSelect())).toBe(MAIN);
        await expect(wizard.componentSelect()).toBeDisabled();
        await wizard.expectUploadBoxShown();

        // "Cancel" after a revision: nothing asks; article.pdf is back under its number.
        const asked = recordBrowserDialogs(page);
        await wizard.attach(fx('profile-image-400.png'), 'profile-image-400.png');
        await wizard.cancel();
        expect(asked.messages, 'nothing asks on "Cancel"').toEqual([]);
        await expectList('article.pdf');

        // A second pick, then "Cancel": the window closes, article.pdf is
        // back under its number, and its name gives the PDF first uploaded.
        await list.uploadButton().click();
        wizard = new UploadWizard(page, UPLOAD_SUBMISSION_FILE);
        await wizard.expectOpen();
        await wizard.chooseRevision('article.pdf');
        await wizard.attach(fx('profile-image-400.png'), 'profile-image-400.png');
        await wizard.changeFile(fx('article.html'), 'article.html');
        await wizard.cancel();
        expect(asked.messages, 'nothing asks on the second "Cancel"').toEqual([]);
        await expectList('article.pdf');
        const restored = await list.download(list.row('article.pdf'));
        expect(restored.download.suggestedFilename()).toBe('article.pdf');
        expect((await downloadedBytes(restored.download)).equals(bytesOf('article.pdf')), 'the PDF first uploaded').toBe(true);

        // "History" before the revision: its "A file revision" rows counted,
        // whatever the two cancelled revisions left there.
        const firstEvent = `A file "article.pdf" was uploaded for submission ${submissionId} by ${AUTHOR}.`;
        await list.choose(list.row('article.pdf'), 'More Information');
        let info = new InformationCenter(page, 'article.pdf');
        await info.expectOpen();
        await info.expectTab('History');
        await info.expectHistoryLoaded();
        await expect.poll(() => info.historyEvents()).toContain(firstEvent);
        const before = await info.countEventsOpening(REVISION_ROW);
        await info.close();

        // The revision: the same number and place, the new name, the old component.
        await list.uploadButton().click();
        wizard = new UploadWizard(page, UPLOAD_SUBMISSION_FILE);
        await wizard.expectOpen();
        await wizard.chooseRevision('article.pdf');
        await wizard.attach(fx('notes.md'), 'notes.md');
        await wizard.continueTo(WIZARD_STEPS[1]);
        await expect(wizard.nameBox()).toHaveValue('notes.md');
        await wizard.continueTo(WIZARD_STEPS[2]);
        await wizard.complete();
        await expectList('notes.md');
        const revised = await list.expectRow('notes.md', {type: MAIN});

        // "History": one "A file revision" row more, the metadata row, and
        // the first upload below them, as the newest stand first.
        await list.choose(revised, 'More Information');
        info = new InformationCenter(page, 'notes.md');
        await info.expectOpen();
        await info.expectTab('History');
        await info.expectHistoryLoaded();
        const metadataEvent = `The metadata for file "notes.md" was edited by ${MANAGER}.`;
        await expect.poll(() => info.countEventsOpening(REVISION_ROW)).toBe(before + 1);
        const events = await info.historyEvents();
        const newest = events.findIndex((event) => event.startsWith(REVISION_ROW));
        expect(events[newest]).toMatch(new RegExp(` was uploaded for submission ${submissionId} by ${MANAGER.replace('.', '\\.')}\\.$`));
        expect(events.indexOf(metadataEvent), 'the metadata row').toBeGreaterThanOrEqual(0);
        expect(Math.max(newest, events.indexOf(metadataEvent)), 'the two newest rows at the top').toBe(1);
        expect(events.indexOf(firstEvent), 'the first upload below them').toBeGreaterThan(1);

        // The earlier version: the first upload's "Download" fetches the PDF.
        const {download} = await info.downloadFromHistory(firstEvent);
        expect((await downloadedBytes(download)).equals(bytesOf('article.pdf')), 'the PDF first uploaded').toBe(true);
        await info.close();

        // Control: two rows, one for the revised file, not two for it.
        await expect(list.rows()).toHaveCount(2);
        await expectList('notes.md');
        asked.stop();
    });

    test('S4: rename a file and download the list', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const {submissionId} = await seed(ojsApi, tag, {
            files: [{file: 'article.pdf'}, {file: 'notes.md', genre: SUPPLEMENTARY}, {file: 'article.docx'}],
        });
        const {submissionId: emptyId} = await seed(ojsApi, `${tag}e`);

        const {page, frame} = await openWorkflow(asUser, MANAGER, submissionId, {stage: 'submission'});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        await list.expectNames(['article.pdf', 'notes.md', 'article.docx']);

        // The row menu, in order, the same on the three files.
        for (const name of ['article.docx', 'notes.md', 'article.pdf']) {
            expect(await list.menuEntries(list.row(name)), `the menu on ${name}`).toEqual(ROW_MENU);
        }

        // "Edit": "Edit a file" with the name box, "Save" and "Cancel".
        await list.choose(list.row('article.pdf'), 'Edit');
        const edit = new EditFileWindow(page);
        await edit.expectOpen();
        await expect(edit.nameBox()).toHaveValue('article.pdf');
        await expect(edit.saveButton()).toBeVisible();
        await expect(edit.cancelLink()).toBeVisible();

        // "Cancel" with a changed name: nothing asks, the window closes, the
        // list keeps "article.pdf", after a reload too, and the window
        // reopens on it.
        const asked = recordBrowserDialogs(page);
        await edit.nameBox().fill('Renamed draft');
        await edit.cancel();
        await list.expectNames(['article.pdf', 'notes.md', 'article.docx']);
        await expect(list.row('Renamed draft')).toHaveCount(0);
        await page.reload();
        await frame.expectOpen(submissionId);
        await list.expectNames(['article.pdf', 'notes.md', 'article.docx']);
        await expect(list.row('Renamed draft')).toHaveCount(0);
        expect(asked.messages, 'nothing asks on "Cancel"').toEqual([]);
        asked.stop();
        await list.choose(list.row('article.pdf'), 'Edit');
        await edit.expectOpen();
        await expect(edit.nameBox()).toHaveValue('article.pdf');

        // The emptied name is refused; the window stays.
        await edit.nameBox().fill('');
        await edit.saveButton().click();
        await expect(edit.fieldError('This field is required.')).toBeVisible();
        await expect(edit.dialog()).toBeVisible();

        // The rename shows at once.
        await edit.nameBox().fill('Manuscript');
        await edit.save();
        await list.expectRow('Manuscript', {type: MAIN});
        await expect(list.row('article.pdf')).toHaveCount(0);

        // Supplementary fields in "Edit a file".
        await list.choose(list.row('notes.md'), 'Edit');
        await edit.expectOpen();
        await expect(edit.nameBox()).toHaveValue('notes.md');
        for (const label of SUPPLEMENTARY_FIELDS) {
            await expect(edit.field(label), `"Edit a file" shows "${label}"`).toBeVisible();
        }
        await edit.save();

        // Download by name: a new tab, the extension added to "Manuscript".
        await expect(list.nameLink(list.row('Manuscript'))).toHaveAttribute('target', '_blank');
        const manuscript = await list.download(list.row('Manuscript'));
        expect(manuscript.newTab, 'the download opens a new tab').toBe(true);
        expect(manuscript.download.suggestedFilename()).toBe('Manuscript.pdf');
        const notes = await list.download(list.row('notes.md'));
        expect(notes.download.suggestedFilename()).toBe('notes.md');

        // "Download All Files": one zip named after the number and the list,
        // holding the list's three files.
        await expect(list.downloadAllButton()).toBeVisible();
        const all = await list.downloadAll();
        expect(all.download.suggestedFilename()).toMatch(new RegExp(`^${submissionId}-+submission-files\\.zip$`));
        expect((await zipEntryNames(all.download)).sort()).toEqual(['Manuscript.pdf', 'article.docx', 'notes.md']);

        // Control: the empty submission's list reads "No Items" and offers no
        // "Download All Files" (the button read the same way above).
        const empty = new WorkflowPage(page, JOURNAL);
        await empty.gotoEditorial(emptyId, {menuKey: MENU_KEYS.submission});
        const emptyList = new FileList(page, empty, SUBMISSION_FILES);
        await expect(emptyList.noItems()).toBeVisible({timeout: 30_000});
        await expect(emptyList.uploadButton()).toBeVisible();
        await expect(emptyList.downloadAllButton()).toHaveCount(0);
    });

    test('S5: dependent files, and deleting a file', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const users = await seedScratchJournal(ojsApi, tag, ['manager', 'author']);
        const {submissionId} = await seed(ojsApi, `${tag}s`, {
            context: tag,
            submitter: users.author,
            files: [{file: 'article.html'}, {file: 'article.pdf'}],
        });

        const {page, frame} = await openWorkflow(asUser, users.manager, submissionId, {contextPath: tag, stage: 'submission'});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        await list.expectNames(['article.html', 'article.pdf']);

        // The "Dependent Files" list in "Edit a file".
        await list.choose(list.row('article.html'), 'Edit');
        const edit = new EditFileWindow(page);
        await edit.expectOpen();
        await expect(edit.dependentHeading()).toBeVisible({timeout: 30_000});
        await expect(edit.dependentUploadLink()).toBeVisible({timeout: 30_000});

        // "Upload a Dependent File": only the dependent components.
        await edit.dependentUploadLink().click();
        const dependent = new UploadWizard(page, UPLOAD_DEPENDENT_FILE);
        await dependent.expectOpen();
        await expect
            .poll(() => dependent.optionTexts(dependent.componentSelect()))
            .toEqual([SELECT_COMPONENT, ...DEPENDENT_COMPONENTS]);
        await dependent.chooseComponent('Image');
        const dayBefore = utcToday();
        await dependent.attach(fx('profile-image-400.png'), 'profile-image-400.png');
        await dependent.continueTo(WIZARD_STEPS[1]);
        await dependent.continueTo(WIZARD_STEPS[2]);
        await dependent.complete();
        await expect(edit.dependentNameLink('profile-image-400.png')).toBeVisible({timeout: 30_000});
        const dayAfter = utcToday();

        // The dependent file's row: today's date and the component "Image".
        const dependentFiles = new OlderFileList(edit.dependentGrid());
        await expect(dependentFiles.dateCell('profile-image-400.png')).toHaveText(
            new RegExp(`^\\s*(${longDate(dayBefore)}|${longDate(dayAfter)})\\s*$`)
        );
        await expect(dependentFiles.componentCell('profile-image-400.png')).toHaveText('Image');
        await dependentFiles.expectStrip('profile-image-400.png', ['More Information', 'Edit', 'Delete']);
        await edit.save();

        // Not a row of the stage's list.
        await list.expectNames(['article.html', 'article.pdf']);

        // "Delete", then "Cancel": nothing changes.
        await list.choose(list.row('article.pdf'), 'Delete');
        const del = new DeleteFileDialog(page);
        await expect(del.dialog()).toContainText(DELETE_QUESTION);
        await expect(del.okButton()).toBeVisible();
        await del.dismiss();
        await list.expectNames(['article.html', 'article.pdf']);

        // "Delete", then "OK": "Removed file." and the row is gone.
        await list.choose(list.row('article.html'), 'Delete');
        await expect(del.dialog()).toContainText(DELETE_QUESTION);
        const answer = await del.confirm();
        expect(answer.status()).toBe(200);
        await expect(notice(page, 'Removed file.')).toBeVisible();
        await list.expectNames(['article.pdf']);

        // The dependent file went with it (the Activity Log).
        await frame.openActivityLog();
        await expect(
            frame.activityLogRow(`A file "profile-image-400.png" was deleted for submission ${submissionId} by ${users.manager}.`)
        ).toBeVisible();
        await expect(
            frame.activityLogRow(`A file "article.html" was deleted for submission ${submissionId} by ${users.manager}.`)
        ).toBeVisible();
        await frame.closeActivityLog();

        // Control: article.pdf is still listed.
        await list.expectRow('article.pdf', {type: MAIN});
    });

    test('S6: "More Information": history and notes', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const users = await seedScratchJournal(ojsApi, tag, ['manager', 'author', 'copyeditor']);
        const {submissionId} = await seed(ojsApi, `${tag}s`, {
            context: tag,
            submitter: users.author,
            decisions: ['skipExternalReview'],
            files: [{file: 'article.pdf', note: 'Check figure 2.'}],
            participants: [{username: users.copyeditor, role: 'copyeditor'}],
        });

        const {page, frame} = await openWorkflow(asUser, users.manager, submissionId, {contextPath: tag});
        await frame.expectStageHeading('Copyediting');
        await frame.selectStage('Submission');
        const list = new FileList(page, frame, SUBMISSION_FILES);
        const original = await list.expectRow('article.pdf', {type: MAIN});
        const originalNumber = await list.rowNumber(original);

        // The window opens on "History", the first of two tabs.
        await list.choose(original, 'More Information');
        let info = new InformationCenter(page, 'article.pdf');
        await info.expectOpen();
        await expect(info.tabs()).toHaveText(['History', 'Notes']);
        await info.expectTab('History');

        // "History": Date, User, Event; the note above the upload.
        await info.expectHistoryLoaded();
        await expect(info.historyHeaders()).toHaveText(['Date', 'User', 'Event']);
        // The seeded note and upload share one second (the seed writes both at
        // once), so their order is a tie here; "newest first" is read after
        // the test's own note below.
        const uploadEvent = `A file "article.pdf" was uploaded for submission ${submissionId} by ${users.author}.`;
        await expect.poll(() => info.historyEvents()).toContain(uploadEvent);
        let events = await info.historyEvents();
        expect(events, 'the note row').toContain('Posted new note.');

        // "Notes": the seeded note with its writer and date; a new note.
        await info.selectTab('Notes');
        const seeded = info.note('Check figure 2.');
        await expect(seeded).toBeVisible();
        await expect(seeded).toContainText('admin admin');
        await expect(seeded).toContainText(/\d{4}-\d{2}-\d{2}/);
        await info.addNote('Figures checked.');
        await expect(notice(page, 'Note posted.')).toBeVisible();
        await expect(info.note('Figures checked.')).toBeVisible();

        // Deleting a note: the question, "Note deleted.", the note gone; the
        // history keeps both "Posted new note." rows.
        await info.noteDeleteButton(info.note('Figures checked.')).click();
        const confirm = info.confirmWindow();
        await expect(confirm).toBeVisible();
        await confirm.getByRole('button', {name: 'OK', exact: true}).click();
        await expect(notice(page, 'Note deleted.')).toBeVisible();
        await expect(info.note('Figures checked.')).toHaveCount(0);
        await expect(info.note('Check figure 2.')).toBeVisible();
        await info.selectTab('History');
        await info.expectHistoryLoaded();
        await expect
            .poll(async () => (await info.historyEvents()).filter((e) => e === 'Posted new note.').length)
            .toBe(2);
        // Newest first: the test's own note, seconds after the seed, heads the table.
        events = await info.historyEvents();
        expect(events[0]).toBe('Posted new note.');
        expect(events.indexOf(uploadEvent)).toBeGreaterThan(0);
        await info.close();

        // A copy on "Draft Files": a new row with a number of its own.
        await frame.selectStage('Copyediting');
        const drafts = new FileList(page, frame, DRAFT_FILES);
        await expect(drafts.noItems()).toBeVisible({timeout: 30_000});
        const select = await new SelectFilesWindow(page).openFrom(drafts);
        await select.showAllStages();
        await select.tick('article.pdf', 'Submission');
        await select.ok();
        await reland(page, frame, submissionId);
        await frame.expectStageHeading('Copyediting');
        const copy = await drafts.expectRow('article.pdf', {type: MAIN});
        expect(await drafts.rowNumber(copy)).not.toBe(originalNumber);

        // "Earlier Revision Notes" on the copy: one upload row naming the
        // Journal Manager; no notes of its own; the source's note, no "Delete".
        await drafts.choose(copy, 'More Information');
        info = new InformationCenter(page, 'article.pdf');
        await info.expectOpen();
        await info.expectHistoryLoaded();
        const copyEvent = `A file "article.pdf" was uploaded for submission ${submissionId} by ${users.manager}.`;
        await expect.poll(() => info.historyEvents()).toContain(copyEvent);
        events = await info.historyEvents();
        expect(events[0]).toBe(copyEvent);
        expect(events.filter((e) => /^A file "article\.pdf" was uploaded/.test(e))).toHaveLength(1);
        await info.selectTab('Notes');
        await expect(info.noNotes()).toHaveText('There are no notes to display.');
        await info.openEarlierNotes();
        await expect(info.earlierNotesContent()).toContainText('Check figure 2.');
        await expect(info.earlierNotesContent().getByRole('button', {name: 'Delete', exact: true})).toHaveCount(0);
        await info.close();

        // The Copyeditor's note: the window opens on "History" (A3 aside); the
        // note is added and listed with no "Delete".
        const {page: cePage, frame: ceFrame} = await openWorkflow(asUser, users.copyeditor, submissionId, {
            contextPath: tag,
            stage: 'copyediting',
        });
        await ceFrame.expectStageHeading('Copyediting');
        const ceDrafts = new FileList(cePage, ceFrame, DRAFT_FILES);
        await ceDrafts.choose(ceDrafts.row('article.pdf'), 'More Information');
        const ceInfo = new InformationCenter(cePage, 'article.pdf');
        await ceInfo.expectOpen();
        await ceInfo.expectTab('History');
        await ceInfo.selectTab('Notes');
        await ceInfo.addNote('Copyedit started.');
        await expect(notice(cePage, 'Note posted.')).toBeVisible();
        const ceNote = ceInfo.note('Copyedit started.');
        await expect(ceNote).toBeVisible();
        await expect(ceInfo.noteDeleteButton(ceNote)).toHaveCount(0);

        // The Journal Manager on that note: "Delete" is offered (the positive
        // control of the two absences above).
        await reland(page, frame, submissionId);
        await frame.expectStageHeading('Copyediting');
        await drafts.choose(drafts.row('article.pdf'), 'More Information');
        info = new InformationCenter(page, 'article.pdf');
        await info.expectOpen();
        await info.selectTab('Notes');
        await expect(info.noteDeleteButton(info.note('Copyedit started.'))).toBeVisible();
        await info.close();

        // Control: the original's "Earlier Revision Notes" has none.
        await frame.selectStage('Submission');
        await list.choose(list.row('article.pdf'), 'More Information');
        info = new InformationCenter(page, 'article.pdf');
        await info.expectOpen();
        await info.selectTab('Notes');
        await expect(info.note('Check figure 2.')).toBeVisible();
        await info.openEarlierNotes();
        await expect(info.earlierNotesContent()).toHaveText('There are no notes to display.');
        await info.close();
    });

    test('S7: the author\'s lists', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const {submissionId} = await seed(ojsApi, tag, {
            decisions: ['sendExternalReview'],
            participants: [{username: 'sectioneditor.ravi', role: 'sectionEditor'}],
            files: [{file: 'article.pdf'}, {file: 'notes.md', uploader: 'sectioneditor.ravi'}],
        });
        const acceptedTag = `${tag}a`;
        const {submissionId: acceptedId} = await seed(ojsApi, acceptedTag, {
            decisions: ['sendExternalReview', 'accept'],
        });

        // "Submission Files" in the author view: both files, no "Upload".
        const page = await (await asUser(AUTHOR)).newPage();
        const frame = new WorkflowPage(page, JOURNAL);
        await frame.gotoAuthor(submissionId, {menuKey: MENU_KEYS.submission});
        await frame.expectStageHeading('Submission');
        const list = new FileList(page, frame, SUBMISSION_FILES);
        await list.expectNames(['article.pdf', 'notes.md']);
        await expect(list.downloadAllButton()).toBeVisible();
        await expect(list.uploadButton()).toHaveCount(0);

        // The row menu on their own file: "Edit", and neither "More
        // Information" nor "Delete" (the Journal Manager's menu is the control below).
        expect(await list.menuEntries(list.row('article.pdf'))).toEqual(['Edit']);

        // Renaming their own file.
        await list.choose(list.row('article.pdf'), 'Edit');
        const edit = new EditFileWindow(page);
        await edit.expectOpen();
        await edit.nameBox().fill('Manuscript');
        await edit.save();
        await list.expectNames(['Manuscript', 'notes.md']);

        // "Download All Files": both files.
        const all = await list.downloadAll();
        expect(all.download.suggestedFilename()).toMatch(new RegExp(`^${submissionId}-+submission-files\\.zip$`));
        expect((await zipEntryNames(all.download)).sort()).toEqual(['Manuscript.pdf', 'notes.md']);

        // "More Information" on a discussion's file of their own: the window
        // holds the refusal alone. The discussion is left by "Cancel".
        const discussions = new DiscussionList(page, JOURNAL, {heading: PRE_REVIEW_DISCUSSIONS});
        await discussions.expectOpen();
        const discussion = await discussions.openAdd();
        const attaching = await discussion.files.openUpload();
        await attaching.attach(fx('notes.md'), {component: MAIN});
        await attaching.continueToDetails('notes.md');
        await attaching.continueToConfirm();
        await attaching.complete();
        await expect(discussion.files.row('notes.md')).toHaveCount(1, {timeout: 30_000});
        const strip = await discussion.files.expectFileStrip('notes.md');
        await strip.getByRole('link', {name: 'More Information', exact: true}).click();
        const refused = new InformationCenter(page, 'notes.md');
        await refused.expectRefusedOnly(REFUSED);
        await refused.closeRefused();
        await discussion.cancel();

        // "Revisions Uploaded" before revisions are requested: no "Upload
        // revisions" under the round, and the list reads "No Items".
        await frame.selectRound(1);
        const revisions = new FileList(page, frame, REVISIONS_UPLOADED);
        await expect(revisions.noItems()).toBeVisible({timeout: 30_000});
        await expect(frame.dialog().getByRole('button', {name: 'Upload revisions', exact: true})).toHaveCount(0);

        // "Revisions Uploaded" after "Accept Submission": the second
        // submission, opened from My Submissions. The round's status box and
        // the "Upload" above the list are the positive controls of the
        // missing "Upload revisions".
        const mine = new MySubmissionsPage(page, JOURNAL);
        await mine.goto();
        await frame.openFromRow(await mine.findRowByTag(acceptedTag), acceptedId);
        await frame.selectRound(1);
        const accepted = new FileList(page, frame, REVISIONS_UPLOADED);
        await expect(frame.anyStatusBox()).toContainText('The submission is currently in the Copyediting stage.');
        await expect(accepted.noItems()).toBeVisible({timeout: 30_000});
        await expect(accepted.uploadButton()).toBeVisible();
        await expect(frame.dialog().getByRole('button', {name: 'Upload revisions', exact: true})).toHaveCount(0);
        await accepted.uploadButton().click();
        const wizard = new UploadWizard(page, UPLOAD_REVIEW_FILE);
        await wizard.expectOpen();
        await expect(wizard.steps()).toHaveText(WIZARD_STEPS);
        await wizard.chooseComponent(MAIN);
        await wizard.attach(fx('notes.md'), 'notes.md');
        await wizard.continueTo(WIZARD_STEPS[1]);
        await wizard.continueTo(WIZARD_STEPS[2]);
        await wizard.complete();
        await mine.goto();
        await frame.openFromRow(await mine.findRowByTag(acceptedTag), acceptedId);
        await frame.selectRound(1);
        await accepted.expectNames(['notes.md']);

        // The Journal Manager on the accepted round: the Author's file.
        const {page: aPage, frame: aFrame} = await openWorkflow(asUser, MANAGER, acceptedId);
        await aFrame.selectRound(1);
        await new FileList(aPage, aFrame, REVISIONS_UPLOADED).expectNames(['notes.md']);

        // Control: the Journal Manager on the first submission: "Upload" and
        // "More Information" / "Delete".
        const {page: mPage, frame: mFrame} = await openWorkflow(asUser, MANAGER, submissionId, {stage: 'submission'});
        const mList = new FileList(mPage, mFrame, SUBMISSION_FILES);
        await mList.expectNames(['Manuscript', 'notes.md']);
        await expect(mList.uploadButton()).toBeVisible();
        for (const name of ['Manuscript', 'notes.md']) {
            const entries = await mList.menuEntries(mList.row(name));
            expect(entries, `the Journal Manager's menu on ${name}`).toEqual(expect.arrayContaining(['More Information', 'Delete']));
        }
    });

    test('S8: files on a review round', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s8', testInfo);
        const seeded = await seed(ojsApi, tag, {
            decisions: ['sendExternalReview'],
            reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [{username: REVIEWER, status: 'accepted'}]}],
        });
        const {submissionId} = seeded;
        const roundFile = seeded.files.find((f) => f.reviewRoundId !== null);
        expect(roundFile, 'the round file in the seed answer').toBeTruthy();

        // The "Open" review on a scratch journal, with a Section Editor assigned.
        const openTag = `${tag}o`;
        const openUsers = await seedScratchJournal(ojsApi, openTag, ['author', 'sectionEditor', 'externalReviewer'], {
            review: {defaultReviewMode: 'open'},
        });
        const {submissionId: openId} = await seed(ojsApi, `${openTag}s`, {
            context: openTag,
            submitter: openUsers.author,
            decisions: ['sendExternalReview'],
            participants: [{username: openUsers.sectionEditor, role: 'sectionEditor'}],
            reviewRounds: [{files: [{file: 'article.pdf'}], reviewers: [{username: openUsers.externalReviewer, status: 'accepted'}]}],
        });

        // "Files for Review": the file, and no "Download All Files" (the
        // list's own "Upload/Select Files" is the positive control of the scope).
        const {page, frame} = await openWorkflow(asUser, SECTION_EDITOR, submissionId);
        await frame.selectRound(1);
        const review = new FileList(page, frame, FILES_FOR_REVIEW);
        await review.expectNames(['article.pdf']);
        await expect(review.uploadSelectButton()).toBeVisible();
        await expect(review.downloadAllButton()).toHaveCount(0);

        // "Files To Be Reviewed" in "Add Reviewer": the file's date is the
        // day "Files for Review" gives under "Date uploaded".
        const uploadedCell = review.dateCell(review.row('article.pdf'));
        await expect(uploadedCell).toHaveText(/^\s*\d{4}-\d{2}-\d{2}\s*$/);
        const fileDate = longDate((await uploadedCell.innerText()).trim());
        const addReviewer = await openAddReviewerModal(page);
        await selectReviewer(page, addReviewer, UNASSIGNED_REVIEWER_NAME);
        const toBeReviewed = new OlderFileList(await openFilesToBeReviewed(page, addReviewer));
        await expect(toBeReviewed.nameCell('article.pdf')).toBeVisible();
        await expect(toBeReviewed.dateCell('article.pdf')).toHaveText(fileDate);
        await expect(toBeReviewed.componentCell('article.pdf')).toHaveText(MAIN);

        // That row's arrow: "More Information" alone; "Search" above the
        // list: "No Files" for "notes", the file for "ARTICLE".
        await toBeReviewed.expectStrip('article.pdf', ['More Information']);
        await toBeReviewed.search('notes');
        await expect(toBeReviewed.noFiles()).toBeVisible({timeout: 30_000});
        await expect(toBeReviewed.rows()).toHaveCount(0);
        await toBeReviewed.search('ARTICLE');
        await expect(toBeReviewed.row('article.pdf')).toHaveCount(1, {timeout: 30_000});
        await expect(toBeReviewed.rows()).toHaveCount(1);
        await expect(toBeReviewed.noFiles()).toHaveCount(0);

        // "Cancel": the window closes and no reviewer is added, on the page
        // and after landing again (the seeded Reviewer's row is the control).
        await cancelAddReviewer(page, addReviewer);
        const reviewerRows = page.getByRole('table', {name: 'Reviewers', exact: true}).getByRole('row');
        const expectNoReviewerAdded = async () => {
            await expect(reviewerRows.filter({hasText: REVIEWER_NAME})).toHaveCount(1, {timeout: 30_000});
            await expect(reviewerRows.filter({hasText: UNASSIGNED_REVIEWER_NAME})).toHaveCount(0);
        };
        await expectNoReviewerAdded();
        await reland(page, frame, submissionId);
        await frame.selectRound(1);
        await expectNoReviewerAdded();

        // The Reviewer's "Review Files" on step 1: the same date and component.
        const reviewerPage = await (await asUser(REVIEWER)).newPage();
        const reviewerWizard = new ReviewWizardPage(reviewerPage, JOURNAL);
        await reviewerWizard.goto(submissionId);
        const reviewerFiles = new ReviewerFileList(reviewerPage, reviewerWizard, 1);
        await reviewerFiles.expectLoaded();
        const reviewFiles = new OlderFileList(reviewerWizard.reviewFilesGrid(1));
        await expect(reviewFiles.nameCell('article.pdf')).toBeVisible();
        await expect(reviewFiles.dateCell('article.pdf')).toHaveText(fileDate);
        await expect(reviewFiles.componentCell('article.pdf')).toHaveText(MAIN);
        // No arrow at the row's start ("Files To Be Reviewed" is the control of the read).
        await expect(reviewFiles.row('article.pdf')).toHaveCount(1);
        await expect(reviewFiles.arrow('article.pdf')).toHaveCount(0);

        // The Reviewer's download: a neutral name.
        const neutral = await reviewerFiles.download('article.pdf');
        expect(neutral.download.suggestedFilename()).toMatch(
            new RegExp(`^jpk-review-assignment-${submissionId}-article-text-${roundFile.submissionFileId}\\.pdf$`, 'i')
        );

        // The "Open" review: the file's own name.
        const openPage = await (await asUser(openUsers.externalReviewer)).newPage();
        const openWizard = new ReviewWizardPage(openPage, openTag);
        await openWizard.goto(openId);
        const openFiles = new ReviewerFileList(openPage, openWizard, 1);
        await openFiles.expectLoaded();
        const named = await openFiles.download('article.pdf');
        expect(named.download.suggestedFilename()).toBe('article.pdf');

        // The Reviewer's own file closed on step 1: "Upload File" on step 3,
        // notes.md attached, the header "Close". No question: the recorder
        // answers any with "dismiss", which keeps a window open (S2's staff
        // window on step 1 is the control that the question is raised and
        // recorded), so the window closing and an empty record are one
        // settled read. "Reviewer Files" keeps "No Files" until the page is
        // reloaded (read by text, since a closed legacy window can hide the
        // page from role reads); after the reload it lists notes.md.
        await reviewerWizard.saveAndContinueButton.click();
        await reviewerWizard.expectStep(2);
        await reviewerWizard.continueToStep3();
        await reviewerWizard.expectReviewerFilesSettled();
        await expect(reviewerWizard.noReviewerFiles).toBeVisible();
        const reviewerAsked = recordBrowserDialogs(reviewerPage, {fallback: 'dismiss'});
        await reviewerWizard.uploadFileLink.click();
        const ownUpload = new UploadWizard(reviewerPage, REVIEWER_UPLOAD_FILE);
        await ownUpload.expectOpen();
        await ownUpload.attach(fx('notes.md'), 'notes.md');
        await ownUpload.closeButton().click();
        await ownUpload.expectClosed();
        expect(reviewerAsked.messages, 'nothing asks on the reviewer\'s step 1').toEqual([]);
        await expect(reviewerWizard.noReviewerFiles).toBeVisible();
        await expect(reviewerWizard.reviewerFilesGrid).not.toContainText('notes.md');
        await reviewerPage.reload();
        await reviewerWizard.expectStep(3);
        await reviewerWizard.expectReviewerFilesSettled();
        await expect(reviewerWizard.reviewerFilesGrid).toContainText('notes.md');
        await expect(reviewerWizard.reviewerFileRow('notes.md')).toHaveCount(1);
        await expect(reviewerWizard.noReviewerFiles).toBeHidden();
        expect(reviewerAsked.messages, 'nothing asked through the reload').toEqual([]);
        reviewerAsked.stop();

        // An editor's file in "Revisions Uploaded": step 2 holds the name box
        // alone, and nothing asks what changed in the new version.
        const openTitle = `Submission ${openTag}s`;
        const {page: sePage, frame: seFrame} = await openWorkflow(asUser, openUsers.sectionEditor, openId, {contextPath: openTag});
        await seFrame.selectRound(1);
        const revisions = new FileList(sePage, seFrame, REVISIONS_UPLOADED);
        await expect(revisions.noItems()).toBeVisible({timeout: 30_000});
        await revisions.uploadButton().click();
        let wizard = new UploadWizard(sePage, UPLOAD_REVIEW_FILE);
        await wizard.expectOpen();
        await wizard.chooseComponent(MAIN);
        await wizard.attach(fx('notes.md'), 'notes.md');
        await wizard.continueTo(WIZARD_STEPS[1]);
        await expect(wizard.nameBox()).toHaveValue('notes.md');
        await expect(wizard.reviewDetailsPanel().getByRole('textbox')).toHaveCount(1);
        await expect(wizard.reviewDetailsPanel().locator('iframe, textarea')).toHaveCount(0);
        await wizard.continueTo(WIZARD_STEPS[2]);
        await wizard.complete();
        const uploaded = await revisions.expectRow('notes.md', {type: MAIN});
        const revisionNumber = await revisions.rowNumber(uploaded);

        // "Request Revisions" with no new round: the status, and the Author's task.
        await new ReviewStage(sePage, openTag).clickRequestRevisions();
        const decision = new DecisionPage(sePage);
        await decision.expectOpen('Request Revisions');
        await decision.completeAll();
        await seFrame.gotoEditorial(openId);
        await seFrame.selectRound(1);
        await seFrame.expectStatus(REVISIONS_REQUESTED, 'Round 1 Status');
        const authorPage = await (await asUser(openUsers.author)).newPage();
        const mine = new MySubmissionsPage(authorPage, openTag);
        await mine.goto();
        const standing = await openTasks(authorPage, REVISION_TASK, openTitle);
        await expect(standing.rows).toHaveCount(1, {timeout: 30_000});
        await standing.tasks.close();

        // That file revised by the editor: the same row, the moved status,
        // the Author's task gone.
        await expect(revisions.row('notes.md')).toBeVisible({timeout: 30_000});
        await revisions.uploadButton().click();
        wizard = new UploadWizard(sePage, UPLOAD_REVIEW_FILE);
        await wizard.expectOpen();
        await wizard.uploadOne({revise: 'notes.md', file: fx('article.docx'), name: 'article.docx'});
        await sePage.reload();
        await seFrame.expectOpen(openId);
        await revisions.expectNames(['article.docx']);
        await expect(revisions.numberCell(revisions.row('article.docx'))).toHaveText(revisionNumber);
        await seFrame.expectStatus(REVISIONS_SUBMITTED, 'Round 1 Status');
        await authorPage.reload();
        const cleared = await openTasks(authorPage, REVISION_TASK, openTitle);
        await cleared.tasks.expectSettled();
        await expect(cleared.rows).toHaveCount(0);
        await cleared.tasks.close();

        // The one email: none after the editor's own two uploads (bounded by
        // the decision's email to the Author, sent between them, and by the
        // Author's own notice below, the only one and sent in their name).
        const editorsMail = `${openUsers.sectionEditor}@mail.test`;
        await pkpMail.expectNone({
            to: editorsMail,
            subject: REVISED_SUBJECT,
            afterControl: {to: `${openUsers.author}@mail.test`, contains: openTitle},
        });
        const authorFrame = new WorkflowPage(authorPage, openTag);
        await authorFrame.gotoAuthor(openId);
        await authorFrame.selectRound(1);
        const authorsList = new FileList(authorPage, authorFrame, REVISIONS_UPLOADED);
        await authorsList.expectNames(['article.docx']);
        await authorsList.uploadButton().click();
        wizard = new UploadWizard(authorPage, UPLOAD_REVIEW_FILE);
        await wizard.expectOpen();
        await wizard.uploadOne({component: MAIN, file: fx('notes.md'), name: 'notes.md'});
        await authorsList.expectNames(['article.docx', 'notes.md']);
        const revisedNotice = await pkpMail.find({to: editorsMail, subject: REVISED_SUBJECT});
        expect(revisedNotice.From.Address).toBe(`${openUsers.author}@mail.test`);
        expect(await pkpMail.count({to: editorsMail, subject: REVISED_SUBJECT})).toBe(1);

        // Control: the Section Editor downloads the review file under its own name.
        const own = await review.download(review.row('article.pdf'));
        expect(own.download.suggestedFilename()).toBe('article.pdf');
    });

    test('S9: the submission wizard\'s "Files" panel', async ({asUser, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s9', testInfo);
        const {submissionId} = await seed(ojsApi, tag, {submitted: false});

        const page = await (await asUser(AUTHOR)).newPage();
        const wizard = new SubmissionWizardPage(page, JOURNAL);
        await wizard.goto(submissionId);
        // The wizard opens on "Details", after a reload too.
        const openFiles = async () => {
            await wizard.expectStep('Details');
            await wizard.continueTo('Upload Files');
        };
        await openFiles();
        const panel = new WizardFilesPanel(page);

        // The empty panel, and the guidance to its left.
        await expect(panel.heading()).toHaveText('Files', {timeout: 30_000});
        await expect(panel.addFileButton()).toBeVisible();
        await expect(panel.emptyState()).toContainText(
            'Upload any files the editorial team will need to evaluate your submission.'
        );
        await expect(panel.emptyUploadButton()).toBeVisible();
        const guidance = page.locator('main').getByText(
            'Provide any files our editorial team may need to evaluate your submission.',
            {exact: false}
        ).first();
        await expect(guidance).toBeVisible();
        await expect(page.locator('main').getByRole('heading', {name: 'Upload Files', exact: true})).toBeVisible();
        const guidanceBox = await guidance.boundingBox();
        const panelBox = await panel.panel().boundingBox();
        expect(guidanceBox && panelBox && guidanceBox.x < panelBox.x, 'the guidance stands left of the panel').toBe(true);

        // No screen-reader status yet, read from the panel's accessibility
        // tree once it holds the empty panel's "Upload File" (the control,
        // taken in the same read).
        let tree = '';
        await expect.poll(async () => (tree = await panel.ariaTree()), {timeout: 30_000}).toContain('button "Upload File"');
        expect(tree, 'no status on the empty panel').not.toMatch(/^\s*- status\b/m);
        await expect(panel.status()).toHaveCount(0);

        // "Cancel upload" on a throttled upload: the row goes at once, nothing
        // asks, and a reload finds the panel empty. At 64 bytes/s the browser
        // holds the fixture's request body (about 640 bytes) for some ten
        // seconds, so the press lands while the file is still on its way at any
        // load; at 4 KB/s it was out in a fraction of a second and a late press
        // found the file already at the server, which stores it. The throttle
        // stays on until the reloaded panel is read: lifting it releases a held
        // body at once, and a lift sent right after the press can reach the
        // network stack before the abort does, so the server gets the whole
        // file (.reports/flake-s28/u36s9/diagnosis.md).
        const asked = recordBrowserDialogs(page);
        const cdp = await page.context().newCDPSession(page);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', {
            offline: false,
            latency: 20,
            downloadThroughput: -1,
            uploadThroughput: 64,
        });
        await panel.pick(panel.addFileButton(), fx('article.pdf'));
        const uploading = panel.row('article.pdf');
        await expect(uploading).toBeVisible({timeout: 30_000});
        await expect(panel.progressBar(uploading)).toBeVisible();
        await expect(panel.cancelUploadButton(uploading)).toBeVisible();
        await panel.cancelUploadButton(uploading).click();
        await expect(panel.rows()).toHaveCount(0);
        expect(asked.messages, 'nothing asks on "Cancel upload"').toEqual([]);
        await page.reload();
        await wizard.expectLoaded();
        await openFiles();
        await expect(panel.emptyUploadButton()).toBeVisible({timeout: 30_000});
        await expect(panel.rows()).toHaveCount(0);
        await cdp.send('Network.emulateNetworkConditions', {
            offline: false,
            latency: 0,
            downloadThroughput: -1,
            uploadThroughput: -1,
        });
        await cdp.detach();

        // A finished file: the name link, "Edit", "Remove", and the question
        // with "Article Text" and "Other".
        const pdf = await panel.add(panel.emptyUploadButton(), fx('article.pdf'), 'article.pdf');
        expect(await panel.rowActionNames(pdf)).toEqual(['Edit', 'Remove']);
        await expect(panel.genrePrompt(pdf)).toHaveText('What kind of file is this?');
        expect(await panel.genreButtonNames(pdf)).toEqual([MAIN, 'Other']);

        // The screen-reader status, shown nowhere on screen (the page was
        // reloaded since "Cancel upload", so this is the finished upload's).
        await expect(panel.status()).toMatchAriaSnapshot('- status: Uploading 100% complete', {timeout: 30_000});

        // "Review" before a component is chosen.
        await wizard.continueTo('Contributors');
        await wizard.continueTo('For the Editors');
        await wizard.continueToReview(submissionId);
        await expect(page.locator('main')).toContainText('You must upload at least one Article Text file.');
        await expect(wizard.submitButton()).toBeDisabled();
        await wizard.gotoStep('Upload Files');

        // A component link: the badge.
        await panel.chooseGenre(panel.row('article.pdf'), MAIN);

        // "Other": "Edit notes.md" with the components, no dependent one.
        const notes = await panel.add(panel.addFileButton(), fx('notes.md'), 'notes.md');
        await panel.genreButtons(notes).filter({hasText: /^\s*Other\s*$/}).click();
        const editPanel = panel.editPanel('notes.md');
        await expect(editPanel).toBeVisible({timeout: 30_000});
        await expect(editPanel).toContainText('Choose the option that best describes this file.');
        const radios = await panel.editRadioLabels('notes.md');
        expect(radios).toContain(SUPPLEMENTARY);
        expect(radios).not.toContain('Image');
        expect(radios).not.toContain('HTML Stylesheet');
        expect(radios).not.toContain('Multimedia');
        await panel.saveEdit('notes.md', SUPPLEMENTARY);
        await expect(panel.badge(notes)).toHaveText(SUPPLEMENTARY);

        // The row's "Edit", left by "Close" with another component chosen:
        // nothing asks, and the row keeps its component.
        const askedBefore = asked.messages.length;
        await panel.rowAction(notes, 'Edit').click();
        await expect(editPanel).toBeVisible({timeout: 30_000});
        await panel.closeEdit('notes.md', ANOTHER_SUPPLEMENTARY);
        expect(asked.messages, 'nothing asks on the panel\'s "Close"').toHaveLength(askedBefore);
        await expect(panel.badge(notes)).toHaveText(SUPPLEMENTARY);

        // The rows' order: the newest last, and first after a reload (the
        // component read again from the server's own answer).
        await panel.expectOrder(['article.pdf', 'notes.md']);
        await page.reload();
        await wizard.expectLoaded();
        await openFiles();
        await panel.expectOrder(['notes.md', 'article.pdf']);
        await expect(panel.badge(notes)).toHaveText(SUPPLEMENTARY);

        // "Remove": the question, "Yes", the row gone.
        const image = await panel.add(panel.addFileButton(), fx('profile-image-400.png'), 'profile-image-400.png');
        await panel.rowAction(image, 'Remove').click();
        const remove = panel.removeDialog();
        await expect(remove).toContainText('Are you sure you want to remove this file?');
        await expect(remove.getByRole('button', {name: 'No', exact: true})).toBeVisible();
        await remove.getByRole('button', {name: 'Yes', exact: true}).click();
        await expect(panel.row('profile-image-400.png')).toHaveCount(0, {timeout: 30_000});
        await expect(panel.row('notes.md')).toHaveCount(1);

        // A file left without a component does not stop the submit.
        const html = await panel.add(panel.addFileButton(), fx('article.html'), 'article.html');
        await expect(panel.genrePrompt(html)).toBeVisible();
        await wizard.continueTo('Contributors');
        await wizard.continueTo('For the Editors');
        await wizard.continueToReview(submissionId);
        await expect(wizard.submitButton()).toBeEnabled();
        await wizard.submitAndConfirm();

        // "Submission Files" from My Submissions: the three files, the HTML
        // one with an empty "Type"; control: no removed image.
        const frame = new WorkflowPage(page, JOURNAL);
        await frame.gotoAuthor(submissionId, {menuKey: MENU_KEYS.submission});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        await list.expectNames(['article.pdf', 'notes.md', 'article.html']);
        await list.expectRow('article.pdf', {type: MAIN});
        await list.expectRow('notes.md', {type: SUPPLEMENTARY});
        await expect(list.typeCell(list.row('article.html'))).toHaveText(/^\s*$/);
        await expect(list.row('profile-image-400.png')).toHaveCount(0);
        asked.stop();
    });

    test('S10: a journal\'s own components and the anonymizing link', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const users = await seedScratchJournal(ojsApi, tag, ['manager', 'author'], {
            review: {showEnsuringLink: true},
            components: {'Survey Data': {metadata: 'supplementary'}, Transcripts: false},
        });
        const {submissionId} = await seed(ojsApi, `${tag}s`, {context: tag, submitter: users.author});
        const {submissionId: productionId} = await seed(ojsApi, `${tag}p`, {
            context: tag,
            submitter: users.author,
            decisions: ['skipExternalReview', 'sendToProduction'],
        });

        // Step 1 on the Submission stage: the link, "Survey Data", no "Transcripts".
        const {page, frame} = await openWorkflow(asUser, users.manager, submissionId, {contextPath: tag, stage: 'submission'});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        await expect(list.noItems()).toBeVisible({timeout: 30_000});
        await list.uploadButton().click();
        const wizard = new UploadWizard(page, UPLOAD_SUBMISSION_FILE);
        await wizard.expectOpen();
        await expect(wizard.ensuringLink()).toBeVisible();
        const components = await wizard.optionTexts(wizard.componentSelect());
        expect(components).toContain('Survey Data');
        expect(components).not.toContain('Transcripts');

        // The added component: the supplementary fields on step 2.
        await wizard.chooseComponent('Survey Data');
        await wizard.attach(fx('notes.md'), 'notes.md');
        await wizard.continueTo(WIZARD_STEPS[1]);
        for (const label of SUPPLEMENTARY_FIELDS) {
            await expect(wizard.field(label), `step 2 shows "${label}"`).toBeVisible();
        }
        await wizard.continueTo(WIZARD_STEPS[2]);
        await wizard.complete();
        await list.expectRow('notes.md', {type: 'Survey Data'});

        // One component, nothing to ask: the Author's draft on a second
        // journal, whose row arrives with the badge (S9 reads the question
        // the same way).
        const oneTag = `${tag}o`;
        const oneUsers = await seedScratchJournal(ojsApi, oneTag, ['author'], {
            components: Object.fromEntries(ALL_BUT_MAIN.map((name) => [name, false])),
        });
        const {submissionId: draftId} = await seed(ojsApi, `${oneTag}s`, {
            context: oneTag,
            submitter: oneUsers.author,
            submitted: false,
        });
        const authorPage = await (await asUser(oneUsers.author)).newPage();
        const draft = new SubmissionWizardPage(authorPage, oneTag);
        await draft.goto(draftId);
        await draft.continueTo('Upload Files');
        const panel = new WizardFilesPanel(authorPage);
        const pdf = await panel.add(panel.addFileButton(), fx('article.pdf'), 'article.pdf');
        await expect(panel.badge(pdf)).toHaveText(MAIN, {timeout: 30_000});
        await expect(panel.genrePrompt(pdf)).toHaveCount(0);

        // Control: Production's wizard shows no link and no "Transcripts".
        const production = new WorkflowPage(page, tag);
        await production.gotoEditorial(productionId, {menuKey: MENU_KEYS.production});
        const ready = new FileList(page, production, PRODUCTION_READY_FILES);
        await ready.uploadButton().click();
        const readyWizard = new UploadWizard(page, UPLOAD_PRODUCTION_READY_FILE);
        await readyWizard.expectOpen();
        const readyComponents = await readyWizard.optionTexts(readyWizard.componentSelect());
        expect(readyComponents).toContain('Survey Data');
        expect(readyComponents).not.toContain('Transcripts');
        await expect(readyWizard.componentSelect()).toBeVisible();
        await expect(readyWizard.ensuringLink()).toHaveCount(0);
    });

    test('S12: a file\'s details edited through the REST API', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const {submissionId} = await seed(ojsApi, tag, {files: [{file: 'article.pdf'}]});

        const {page, frame} = await openWorkflow(asUser, EDITOR, submissionId, {stage: 'submission'});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        await list.expectNames(['article.pdf']);
        const fileId = await list.rowNumber(await list.expectRow('article.pdf', {type: MAIN}));

        // "History" before the edit: the "The metadata for file…" rows counted.
        await list.choose(list.row('article.pdf'), 'More Information');
        let info = new InformationCenter(page, 'article.pdf');
        await info.expectOpen();
        await info.expectTab('History');
        await info.expectHistoryLoaded();
        const uploadEvent = `A file "article.pdf" was uploaded for submission ${submissionId} by ${AUTHOR}.`;
        await expect.poll(() => info.historyEvents()).toContain(uploadEvent);
        const before = (await info.historyEvents()).filter(isMetadataEvent).length;
        await info.close();

        // An edit with a `fileStage` (10, "Production Ready Files"): 200, and
        // after a reload the file is listed under the new name.
        const first = await editFileThroughApi(page, submissionId, fileId, {name: {en: 'API rename'}, fileStage: 10});
        expect(first.status(), `the edit with a fileStage answers ${first.status()} ${(await first.text()).slice(0, 300)}`).toBe(200);
        await page.reload();
        await frame.expectOpen(submissionId);
        await list.expectNames(['API rename']);
        await expect(list.numberCell(list.row('API rename'))).toHaveText(fileId);

        // An edit with an `assocType` and `assocId`: 200, and after a reload
        // the file is listed under the second name.
        const second = await editFileThroughApi(page, submissionId, fileId, {name: {en: 'API rename 2'}, assocType: 520, assocId: 1});
        expect(second.status(), `the edit with an assocType answers ${second.status()} ${(await second.text()).slice(0, 300)}`).toBe(200);
        await page.reload();
        await frame.expectOpen(submissionId);
        await list.expectNames(['API rename 2']);
        await expect(list.numberCell(list.row('API rename 2'))).toHaveText(fileId);

        // "History" after the edits: two more metadata rows, at its top, one
        // for each edit (the file name they give is not read: header).
        await list.choose(list.row('API rename 2'), 'More Information');
        info = new InformationCenter(page, 'API rename 2');
        await info.expectOpen();
        await info.expectTab('History');
        await info.expectHistoryLoaded();
        await expect.poll(async () => (await info.historyEvents()).filter(isMetadataEvent).length).toBe(before + 2);
        const events = await info.historyEvents();
        for (const event of events.slice(0, 2)) {
            expect(event).toMatch(new RegExp(`^The metadata for file ".*" was edited by ${EDITOR.replace('.', '\\.')}\\.$`));
        }
        expect(events.indexOf(uploadEvent), 'the upload below the two edits').toBeGreaterThan(1);
        await info.close();

        // Control: "Submission Files" holds that one file alone.
        await list.expectNames(['API rename 2']);
        await expect(list.rows()).toHaveCount(1);
    });

    test('S13: no file download through the REST API', async ({asUser, ojsApi, playwright, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        const users = await seedScratchJournal(ojsApi, tag, ['editor', 'author']);
        const {submissionId} = await seed(ojsApi, `${tag}s`, {
            context: tag,
            submitter: users.author,
            files: [{file: 'article.pdf'}],
        });
        const pdf = bytesOf('article.pdf');
        const token = await createApiToken(asUser, users.editor, tag);

        // The file's numbers: the address, and the list's "No".
        const {page, frame} = await openWorkflow(asUser, users.editor, submissionId, {contextPath: tag, stage: 'submission'});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        const row = await list.expectRow('article.pdf', {type: MAIN});
        const id = frame.submissionIdFromUrl();
        expect(id).toBe(String(submissionId));
        const fileId = await list.rowNumber(row);
        const address = `/index.php/${tag}/api/v1/submissions/${id}/files/${fileId}`;

        // The file's details with the token: its name and a download address.
        const details = await applicationGet(playwright, baseURL, `${address}?stageId=1`, token);
        expect(details.status, `the details answer ${details.status} ${details.text.slice(0, 300)}`).toBe(200);
        const file = JSON.parse(details.text);
        expect(file.name.en).toBe('article.pdf');
        expect(file.url).toMatch(/^https?:\/\//);

        // The download address with the token: no file, whatever the answer.
        const byToken = await applicationGet(playwright, baseURL, `${address}/download?stageId=1`, token);
        expect(byToken.body.includes(pdf), 'the download address gives no file to the token').toBe(false);
        expect(byToken.body.subarray(0, 4).toString('latin1')).not.toBe('%PDF');

        // The same address typed in the signed-in browser: an answer the
        // page takes, and no download (one would abort the navigation).
        const tab = await page.context().newPage();
        const downloads = [];
        tab.on('download', (download) => downloads.push(download.suggestedFilename()));
        const typed = await tab.goto(`${address}/download?stageId=1`);
        expect(typed, 'the address answers the browser').not.toBeNull();
        expect((await typed.body()).includes(pdf), 'the answer is not the file').toBe(false);
        expect(downloads, 'no file downloads').toEqual([]);
        await tab.close();

        // The details' own address with the token alone: a refusal, no file.
        const own = await applicationGet(playwright, baseURL, file.url, token);
        expect(own.text).toContain(REFUSED);
        expect(own.body.includes(pdf), 'the details\' own address gives no file to the token').toBe(false);

        // Control: the signed-in browser's press on the name downloads it.
        const {download} = await list.download(list.row('article.pdf'));
        expect(download.suggestedFilename()).toBe('article.pdf');
        expect((await downloadedBytes(download)).equals(pdf)).toBe(true);
    });
});
