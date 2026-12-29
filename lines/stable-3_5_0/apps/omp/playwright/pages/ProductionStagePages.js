// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/pages/ProductionStagePages.js
 *
 * App-local helpers for the OMP Production stage suite of stable-3_5_0 (U33):
 * the entry's landing, the language line, the press's notice box (whose
 * heading IS the text, "Awaiting approval." or "Catalog Management", with no
 * "Notification" heading), the "Production Ready Files" list with its
 * "Upload" wizard and "Download All Files", and the two buttons "Schedule For
 * Publication" (a shortcut to "Title & Abstract") and "Back To Copyediting"
 * (a decision). The workflow frame and the panel headings are
 * `ReviewStagePages.js`'s; the file rows, the decision pages and the
 * Copyediting entry `CopyeditingStagePages.js`'s; the discussions list the
 * shared `TasksDiscussionsPages.js`'s. Screen shapes from the U33 claim check
 * of the version (2026-12-29, `.reports/U33-stable-3_5_0/screen-notes.md`).
 *
 * As in `CopyeditingStagePages.js` the workflow's own parts are read by CSS,
 * never by role: a closed older window ("Assign Participant", the upload
 * wizard) can leave the workflow dialog hidden from role queries until the
 * page is loaded again (patterns.md pitfall 4d).
 */
const {expect} = require('../support/fixtures.js');
const {legacyTabLoaded} = require('../../../../shared/playwright/support/legacy.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {captureDownload} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {
    editorialUrl,
    authorUrl,
    workflowModal,
    primaryRegion,
    decisionButton,
    awaitComposerReady,
    expectPlainStatus,
    expectPanelHeadings,
    expectAboveParticipants,
} = require('./ReviewStagePages.js');
const {
    PRODUCTION_READY,
    UPLOAD_WIZARD_STEPS,
    filePanel,
    fileLink,
    fileRow,
    assignButton,
    uploadWizard,
    expectWizardSteps,
    expectDecisionFooter,
    decisionEmail,
} = require('./CopyeditingStagePages.js');

/** The workflow menu key of the Production stage entry (WORKFLOW_STAGE_ID_PRODUCTION = 5). */
const PRODUCTION_MENU_KEY = 'workflow_5';

/** The stage's two buttons, in the order the screen shows them (Rules 1, 6, 7). */
const PRODUCTION_DECISIONS = {
    schedule: 'Schedule For Publication',
    backToCopyediting: 'Back To Copyediting',
};

/** The press's notice box: its heading is the text itself (Rule 3d; OMP1). */
const PRESS_NOTICES = {
    awaiting: {
        heading: 'Awaiting approval.',
        sentence:
            'The monograph will not be listed in the catalog until it has been published. To add this book to the catalog, click on the Publication tab.',
    },
    catalog: {
        heading: 'Catalog Management',
        sentence:
            'The monograph has been approved. Please visit Marketing and Publication to manage its catalog details, using the links just above.',
    },
};

/** The journal's galley notices, which a press never shows (Rule 3d; OMP1). */
const JOURNAL_NOTICES = [
    'Assign a user to create galleys using the Assign link in the Participants list.',
    'Awaiting Galleys.',
];

/** The status-box sentences the "Production" entry shows (Rules 7b, 8). */
const PRODUCTION_STATUS = {
    notInitiated: 'The Production stage has not yet been initiated.',
    published: 'Submission published.',
};

const PRODUCTION_DISCUSSIONS = 'Production Discussions';

/** The line under the list's heading (Rule 1). */
const PRODUCTION_DESCRIPTION = 'These are the files that will be sent for publication';

/** The "Upload" wizard's title (Rule 4). */
const UPLOAD_WIZARD_TITLE = 'Upload a Production Ready File';

/** The "Back To Copyediting" completion dialog (Rule 7) and the authors' email (Side effects). */
const SENT_BACK_TO_COPYEDITING = {
    title: 'Sent Back to Copyediting',
    message: (title) =>
        `The submission, ${title}, was sent back to the copyediting stage. The author has been notified, unless you chose to skip that email.`,
    authorMail: 'Your submission has been sent back to copyediting',
};

/**
 * The "Ready for Production" message (Side effects): its line in the
 * "Assign" window, the subject that names its email and its discussion, and
 * the assignee's two Tasks rows.
 */
const READY_FOR_PRODUCTION = {
    template: 'Ready for Production',
    subject: (submissionId, acronym) => `Submission ${submissionId} is ready for production at ${acronym}`,
    task: (title) => `You have been asked to review layouts for "${title}".`,
    /** A discussion's Tasks row opens "{editor} started a discussion: {subject}: ". */
    discussionRow: (editorName, subject) =>
        new RegExp(`^\\s*${escapeRegExp(editorName)} started a discussion: ${escapeRegExp(subject)}: `),
};

/** An exact text, whitespace-tolerant (the stage heading carries two spaces after its colon). */
const exactText = (text) => new RegExp(`^\\s*${escapeRegExp(text).replace(/ /g, '\\s+')}\\s*$`);

// ---------------------------------------------------------------------
// Landing
// ---------------------------------------------------------------------

/** The open entry or page is headed `text` ("Workflow: Production", "Publication: Title & Abstract"). */
async function expectEntryHeading(modal, text) {
    await expect(modal.locator('h2').filter({hasText: exactText(text)})).toBeVisible({timeout: 20_000});
}

/** Open the submission's "Production" entry in the editorial view and wait for its heading. */
async function openProduction(page, contextPath, submissionId) {
    await page.goto(`${editorialUrl(contextPath, submissionId)}&workflowMenuKey=${PRODUCTION_MENU_KEY}`);
    const modal = workflowModal(page);
    await expectEntryHeading(modal, 'Workflow: Production');
    return modal;
}

/** The same entry in the author's (My Submissions) view. */
async function openAuthorProduction(page, contextPath, submissionId) {
    await page.goto(`${authorUrl(contextPath, submissionId)}&workflowMenuKey=${PRODUCTION_MENU_KEY}`);
    const modal = workflowModal(page);
    await expectEntryHeading(modal, 'Workflow: Production');
    return modal;
}

/** The main column opens with "Current Submission Language: {language}", above everything else (Rules 1, 12). */
async function expectLanguageLineFirst(modal, language) {
    await expect(primaryRegion(modal).locator(':scope > *').first()).toHaveText(
        new RegExp(`^\\s*Current Submission Language:\\s*${escapeRegExp(language)}\\s*$`),
        {timeout: 20_000}
    );
}

// ---------------------------------------------------------------------
// The notice box (Rule 3d)
// ---------------------------------------------------------------------

/** The press notice's heading ("Awaiting approval." / "Catalog Management"). */
function pressNoticeHeading(modal, notice) {
    return primaryRegion(modal).locator('h3').filter({hasText: exactText(notice.heading)});
}

/** The press notice box: the heading and, under it, exactly the sentence (Rule 3d). */
async function expectPressNotice(modal, notice) {
    await expect(pressNoticeHeading(modal, notice).locator('..').locator('p')).toHaveText(exactText(notice.sentence), {
        timeout: 20_000,
    });
}

/**
 * Neither journal notice, nor the journal's "Notification" heading (OMP1).
 * An absence read: every notice of the entry comes in one answer, so the
 * press notice, awaited here first, bounds it.
 */
async function expectNoJournalNotice(modal, {beside}) {
    await expectPressNotice(modal, beside);
    await expect(primaryRegion(modal).locator('h3').filter({hasText: exactText('Notification')})).toHaveCount(0);
    for (const sentence of JOURNAL_NOTICES) {
        await expect(primaryRegion(modal).getByText(sentence)).toHaveCount(0);
    }
}

// ---------------------------------------------------------------------
// The entry off the stage (Rule 7b)
// ---------------------------------------------------------------------

/**
 * The "Production" entry of a submission that is not at Production: the
 * not-initiated box and "Participants" with its "Assign", and nothing else:
 * no list, no discussions panel, neither button and no "Awaiting approval."
 * box. "Assign" arrives with the panel's own request, after the entry is
 * drawn, so the absences are read after it.
 */
async function expectNotInitiated(modal) {
    await expectPlainStatus(modal, PRODUCTION_STATUS.notInitiated);
    await expect(assignButton(modal)).toBeVisible({timeout: 20_000});
    await expectPanelHeadings(modal, ['Status', 'Participants']);
    await expectAboveParticipants(modal, []);
    await expect(primaryRegion(modal).locator('table')).toHaveCount(0);
    await expect(pressNoticeHeading(modal, PRESS_NOTICES.awaiting)).toHaveCount(0);
}

// ---------------------------------------------------------------------
// "Production Ready Files" (Rule 4)
// ---------------------------------------------------------------------

/** The line under the list's heading (Rule 1). */
function productionListDescription(modal) {
    return filePanel(modal, PRODUCTION_READY).getByText(PRODUCTION_DESCRIPTION, {exact: true});
}

/** The "Upload" button above the list (the stage's only "Upload"). */
function uploadButton(modal) {
    return primaryRegion(modal).locator('button').filter({hasText: exactText('Upload')});
}

/**
 * Press "Upload": the wizard "Upload a Production Ready File" opens on its
 * first step, with its three steps. Returns the wizard dialog.
 */
async function openUploadWizard(page, modal) {
    await uploadButton(modal).click();
    const wizard = uploadWizard(page);
    await expect(wizard.getByRole('tab', {name: UPLOAD_WIZARD_STEPS[0]})).toBeVisible({timeout: 20_000});
    await expect(page.getByRole('dialog', {name: UPLOAD_WIZARD_TITLE, exact: true})).toBeVisible();
    await expect(wizard.getByRole('tab')).toHaveText(UPLOAD_WIZARD_STEPS);
    return wizard;
}

/**
 * Walk the open wizard: pick the component, transfer an in-memory file
 * holding `content`, Continue, Continue, Complete; then wait for the list's
 * row (the finished upload joins the list at once, Rule 4).
 */
async function completeProductionUpload(page, modal, wizard, {fileName, content}) {
    const genre = wizard.locator('select[id^="genreId"]');
    await expect(genre).toBeVisible({timeout: 20_000});
    await genre.selectOption({label: 'Book Manuscript'});
    await page.locator('input[type="file"]').last().setInputFiles({
        name: fileName,
        mimeType: 'text/plain',
        buffer: Buffer.from(content),
    });
    await expect(wizard.getByRole('button', {name: /Change File/})).toBeVisible({timeout: 20_000});
    await wizard.getByRole('button', {name: 'Continue', exact: true}).click();
    // Each step's panel arrives by AJAX after its tab is selected and pushes
    // the footer button down; a press before that is lost (legacyTabLoaded).
    await legacyTabLoaded(wizard, UPLOAD_WIZARD_STEPS[1]);
    await wizard.getByRole('button', {name: 'Continue', exact: true}).click();
    await legacyTabLoaded(wizard, UPLOAD_WIZARD_STEPS[2]);
    await wizard.getByRole('button', {name: 'Complete', exact: true}).click();
    await expect(wizard.getByRole('tab', {name: UPLOAD_WIZARD_STEPS[2]})).toBeHidden({timeout: 20_000});
    await expect(fileRow(modal, PRODUCTION_READY, fileName)).toBeVisible({timeout: 20_000});
}

/** The list's "Download All Files" button (rendered only while the list holds a file). */
function downloadAllButton(modal) {
    return primaryRegion(modal).locator('button').filter({hasText: exactText('Download All Files')});
}

/** Press the file's name; returns the download it starts. */
async function downloadFile(page, modal, fileName) {
    const {download} = await captureDownload(page, () => fileLink(modal, PRODUCTION_READY, fileName).click());
    return download;
}

/** Press "Download All Files"; returns the download it starts. */
async function downloadAll(page, modal) {
    const {download} = await captureDownload(page, () => downloadAllButton(modal).click());
    return download;
}

// ---------------------------------------------------------------------
// The discussions panel (Rule 5)
// ---------------------------------------------------------------------

/** The stage's discussions list, read where the page stands. */
function productionDiscussions(page, contextPath) {
    return new DiscussionList(page, contextPath, {heading: PRODUCTION_DISCUSSIONS});
}

// ---------------------------------------------------------------------
// The buttons (Rules 6–8)
// ---------------------------------------------------------------------

/** Both buttons, "Schedule For Publication" first, right above "Participants" (Rule 1). */
async function expectBothButtons(modal) {
    await expectAboveParticipants(modal, [PRODUCTION_DECISIONS.schedule, PRODUCTION_DECISIONS.backToCopyediting]);
}

/** "Schedule For Publication" alone above "Participants" (Actors rows 4, 5). */
async function expectScheduleAlone(modal) {
    await expectAboveParticipants(modal, [PRODUCTION_DECISIONS.schedule]);
}

/** "Schedule For Publication" is the highlighted button, "Back To Copyediting" is not (Rule 1). */
async function expectScheduleHighlighted(modal) {
    await expect(decisionButton(modal, PRODUCTION_DECISIONS.schedule)).toHaveClass(/\bbg-primary\b/);
    await expect(decisionButton(modal, PRODUCTION_DECISIONS.backToCopyediting)).not.toHaveClass(/\bbg-primary\b/);
}

/** Any recommendation control on the open entry (none is expected here, A1). */
function recommendationControls(modal) {
    return modal.locator('button, a').filter({hasText: /recommend/i});
}

/**
 * Press "Schedule For Publication": the newest version's "Title & Abstract"
 * page opens under the "Publication" group (no decision is recorded;
 * `selectStage(modal, 'Production')` returns to the entry).
 */
async function pressScheduleForPublication(modal) {
    await decisionButton(modal, PRODUCTION_DECISIONS.schedule).click();
    await expectEntryHeading(modal, 'Publication: Title & Abstract');
}

/**
 * Press "Back To Copyediting" (Rule 7): the wizard opens on its one page,
 * "Notify Authors", whose foot already offers "Record Decision". Returns on
 * that page; the caller records it with `recordAndExpectCompletion`.
 */
async function startBackToCopyediting(page, modal) {
    const decision = PRODUCTION_DECISIONS.backToCopyediting;
    await decisionButton(modal, decision).click();
    await expect(page.getByRole('heading', {level: 1, name: decision, exact: true})).toBeVisible({timeout: 15_000});
    await expectWizardSteps(page, ['Notify Authors']);
    await expect(decisionEmail(page).filter({visible: true})).toBeVisible({timeout: 15_000});
    await awaitComposerReady(page);
    await expectDecisionFooter(page, ['Skip this email', 'Cancel', 'Record Decision']);
}

function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
    PRODUCTION_MENU_KEY,
    PRODUCTION_DECISIONS,
    PRESS_NOTICES,
    JOURNAL_NOTICES,
    PRODUCTION_STATUS,
    PRODUCTION_DISCUSSIONS,
    PRODUCTION_DESCRIPTION,
    UPLOAD_WIZARD_TITLE,
    SENT_BACK_TO_COPYEDITING,
    READY_FOR_PRODUCTION,
    expectEntryHeading,
    openProduction,
    openAuthorProduction,
    expectLanguageLineFirst,
    pressNoticeHeading,
    expectPressNotice,
    expectNoJournalNotice,
    expectNotInitiated,
    productionListDescription,
    uploadButton,
    openUploadWizard,
    completeProductionUpload,
    downloadAllButton,
    downloadFile,
    downloadAll,
    productionDiscussions,
    expectBothButtons,
    expectScheduleAlone,
    expectScheduleHighlighted,
    recommendationControls,
    pressScheduleForPublication,
    startBackToCopyediting,
};
