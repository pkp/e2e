// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/pages/CopyeditingStagePages.js
 *
 * App-local helpers for the OMP Copyediting stage suite of stable-3_5_0
 * (U32): the stage's panels and their descriptions, the notice box, the two
 * file lists with their "Upload/Select Files" window and upload wizard, the
 * row menu's "Delete", and the two decision pages ("Send To Production",
 * "Cancel Copyediting"). The workflow frame (opening, header, status box) is
 * `ReviewStagePages.js`'s and the shared `WorkflowPage.js`'s, the discussions
 * list the shared `TasksDiscussionsPages.js`'s, "Participants" the shared
 * `StageParticipantsPages.js`'s; this file adds only what the Copyediting
 * stage shows once open. Screen shapes from the U32 claim check of the
 * version (2026-12-29, `.reports/U32-stable-3_5_0/screen-notes.md`).
 *
 * The workflow's own parts are read by CSS here, never by role: a closed
 * older window ("Upload/Select Files", "Assign Participant") can leave the
 * workflow dialog hidden from role queries until the page is loaded again
 * (patterns.md pitfall 4d), and the notice and the lists are read on that
 * same page.
 */
const {expect} = require('../support/fixtures.js');
const {legacyTabLoaded, legacyLoadsSettled} = require('../../../../shared/playwright/support/legacy.js');
const {notice} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {
    editorialUrl,
    authorUrl,
    workflowModal,
    primaryRegion,
    actionsRegion,
    secondaryRegion,
    decisionButton,
    awaitComposerReady,
    walkDecisionWizard,
    expectAboveParticipants,
} = require('./ReviewStagePages.js');

/** The workflow menu key of the Copyediting stage entry. */
const COPYEDITING_MENU_KEY = 'workflow_4';

/** The two decision buttons of the stage (Rules 8–9). */
const COPYEDITING_DECISIONS = {
    sendToProduction: 'Send To Production',
    cancelCopyediting: 'Cancel Copyediting',
};

/** The notice box's two sentences (Rule 3). */
const NOTICES = {
    assign: 'Assign a copyeditor using the Assign link in the Participants list.',
    awaiting: 'Awaiting Copyedits.',
};

/** The status-box sentences the "Copyediting" entry shows off the stage (Rules 9b, 10). */
const STAGE_STATUS = {
    notInitiated: 'The Copyediting stage has not yet been initiated.',
    inProduction: 'The submission is currently in the Production stage.',
};

/** The main-column panels, top to bottom (Rule 1). */
const LISTS = {
    draft: 'Draft Files',
    copyedited: 'Copyedited Files',
};
const DISCUSSIONS_PANEL = 'Copyediting Discussions';
const PRODUCTION_READY = 'Production Ready Files';

/** The line under each list's heading (Rule 1). */
const LIST_DESCRIPTIONS = {
    [LISTS.draft]: 'These are files from the review stage which are to be copyedited',
    [LISTS.copyedited]: 'These are edited files that will be taken to the production stage',
};

/** The select window's title, the same above both lists (Rule 5). */
const SELECT_WINDOW_TITLE = 'Upload/Select Files';

/** The upload wizard's titles per list (Rule 5b). */
const UPLOAD_WIZARD_TITLES = {
    [LISTS.draft]: 'Upload File',
    [LISTS.copyedited]: 'Upload Copyedited File',
};

const UPLOAD_WIZARD_STEPS = ['1. Upload File', '2. Review Details', '3. Confirm'];

/** The "Select Files" page's heading line of "Send To Production" (Rule 8). */
const SELECT_FILES_PROMPT = 'Select files that should be sent to the production stage.';

/** The completion dialogs of the two decisions (Rules 8–9). */
const COMPLETIONS = {
    sentToProduction: {
        title: 'Sent to Production',
        message: (title) =>
            `The submission, ${title}, was sent to the production stage. The author has been notified, unless you chose to skip that email.`,
    },
    sentBack: {
        title: 'Sent Back from Copyediting',
        message: (title) =>
            `The submission, ${title}, was sent back from the copyediting stage. The author has been notified, unless you chose to skip that email.`,
    },
};

/** The two decisions' emails to the authors (Side effects). */
const AUTHOR_MAILS = {
    sentToProduction: 'Next steps for publishing your submission',
    sentBack: 'Your submission has been sent back to review',
};

/**
 * The "Request Copyedit" message (Side effects): its line in the "Assign"
 * and "Notify" windows, the subject that names its email and its discussion,
 * and the Copyeditor's two Tasks rows.
 */
const REQUEST_COPYEDIT = {
    template: 'Request Copyedit',
    subject: (submissionId, acronym) => `Submission ${submissionId} is ready to be copyedited for ${acronym}`,
    bodyOpening: 'A new submission is ready to be copyedited:',
    bodySteps: 'Please follow these steps to complete this task:',
    bodyReply: 'Reply to this comment at',
    task: (title) => `You have been asked to review copyedits for "${title}".`,
    /** A discussion's Tasks row opens "{editor} started a discussion: {subject}: ". */
    discussionRow: (editorName, subject) =>
        new RegExp(`^\\s*${escapeRegExp(editorName)} started a discussion: ${escapeRegExp(subject)}: `),
};

/** The file-row "Delete" dialog (Rule 4). */
const DELETE_DIALOG_TEXT = 'Are you sure you wish to delete this item? This action cannot be undone.';
const REMOVED_FILE = 'Removed file.';

/**
 * An exact text, whitespace-tolerant (text content, so a CSS upper case does
 * not count; the stage heading carries two spaces after its colon).
 */
const exactText = (text) => new RegExp(`^\\s*${escapeRegExp(text).replace(/ /g, '\\s+')}\\s*$`);

/** The heading of the open stage entry, "Workflow: {stage}". */
function stageHeading(modal, label) {
    return modal.locator('h2').filter({hasText: exactText(`Workflow: ${label}`)});
}

/**
 * Open the submission's "Copyediting" entry in the editorial view, whatever
 * the submission's current stage, and wait for its heading.
 */
async function openCopyediting(page, contextPath, submissionId) {
    await page.goto(`${editorialUrl(contextPath, submissionId)}&workflowMenuKey=${COPYEDITING_MENU_KEY}`);
    const modal = workflowModal(page);
    await expect(stageHeading(modal, 'Copyediting')).toBeVisible({timeout: 20_000});
    return modal;
}

/** The same entry in the author's (My Submissions) view. */
async function openAuthorCopyediting(page, contextPath, submissionId) {
    await page.goto(`${authorUrl(contextPath, submissionId)}&workflowMenuKey=${COPYEDITING_MENU_KEY}`);
    const modal = workflowModal(page);
    await expect(stageHeading(modal, 'Copyediting')).toBeVisible({timeout: 20_000});
    return modal;
}

/** Select a stage entry of the workflow menu and wait for its heading. */
async function selectStage(modal, label) {
    await modal.locator('nav a').filter({hasText: exactText(label)}).click();
    await expect(stageHeading(modal, label)).toBeVisible({timeout: 20_000});
}

/**
 * Reload the page on the stage entry it shows and wait for the entry's
 * heading again; returns the workflow modal of the reloaded page.
 */
async function reloadEntry(page, label) {
    await page.reload();
    const modal = workflowModal(page);
    await expect(stageHeading(modal, label)).toBeVisible({timeout: 20_000});
    return modal;
}

// ---------------------------------------------------------------------
// The notice box (Rule 3)
// ---------------------------------------------------------------------

/** The notice box's level-3 heading "Notification" (absent when no notice applies). */
function noticeHeading(modal) {
    return primaryRegion(modal).locator('h3').filter({hasText: exactText('Notification')});
}

/** The notice box: the heading's parent, holding the sentence under it. */
function noticeBox(modal) {
    return noticeHeading(modal).locator('..');
}

/** One notice box, and it reads `sentence`. */
async function expectNotice(modal, sentence) {
    await expect(noticeBox(modal).locator('p')).toHaveText(exactText(sentence), {timeout: 20_000});
}

/**
 * No notice box at all. An absence read: the caller pairs it with a
 * positive control on the same screen (a list heading, a button).
 */
async function expectNoNotice(modal) {
    await expect(noticeHeading(modal)).toHaveCount(0);
}

/** The "Status" or "Round N Status" heading of any status box in the main column. */
function statusHeading(modal) {
    return primaryRegion(modal).locator('h3').filter({hasText: /Status\s*$/});
}

// ---------------------------------------------------------------------
// The two file lists (Rules 4, 6) and the discussions panel (Rule 7)
// ---------------------------------------------------------------------

/**
 * The panel wrapping one list: the innermost block of the main column that
 * holds both the list's heading and its table, so the "Upload/Select
 * Files" button and the description line found inside it are that list's
 * own (the two lists carry identically named buttons).
 */
function filePanel(modal, listName) {
    const page = modal.page();
    return primaryRegion(modal)
        .locator('div')
        .filter({has: page.locator('h3').filter({hasText: exactText(listName)})})
        .filter({has: page.locator('table')})
        .last();
}

/** A list's table ("Draft Files", "Copyedited Files", "Production Ready Files"). */
function fileList(modal, listName) {
    return filePanel(modal, listName).locator('table');
}

function listHeading(modal, listName) {
    return primaryRegion(modal).locator('h3').filter({hasText: exactText(listName)});
}

/** The line under a list's heading (Rule 1). */
function listDescription(modal, listName) {
    return filePanel(modal, listName).getByText(LIST_DESCRIPTIONS[listName], {exact: true});
}

/** The list's "Upload/Select Files" button. */
function uploadSelectButton(modal, listName) {
    return filePanel(modal, listName).locator('button').filter({hasText: exactText('Upload/Select Files')});
}

/** The row(s) of a list carrying `fileName`. */
function fileRow(modal, listName, fileName) {
    return fileRows(modal, listName).filter({hasText: fileName});
}

/** A list's data rows: those with a file-name link (the "No Items" line has none). */
function fileRows(modal, listName) {
    return fileList(modal, listName).locator('tbody tr').filter({has: modal.page().locator('a')});
}

/**
 * A list holds exactly the files `names`, in any order: the app orders them
 * by upload time to the second, so two uploaded in one second come back
 * either way.
 */
async function expectFiles(modal, listName, names) {
    await expect(fileList(modal, listName)).toBeVisible({timeout: 20_000});
    await expect
        .poll(async () => (await fileRows(modal, listName).locator('a').allInnerTexts()).map((t) => t.trim()).sort(), {
            message: `the files listed in "${listName}"`,
            timeout: 20_000,
        })
        .toEqual([...names].sort());
}

/** A row's four cells: its "No", the name, the day it was uploaded and its "Type" (Rule 4). */
async function expectFileCells(modal, listName, fileName, {type = 'Book Manuscript'} = {}) {
    await expect(columnHeaders(modal, listName)).toContainText(FILE_COLUMNS);
    await expect(fileRow(modal, listName, fileName).locator('th, td')).toContainText([
        /^\s*\d+\s*$/,
        fileName,
        /^\s*\d{4}-\d{2}-\d{2}\s*$/,
        type,
    ]);
}

/** A file-name link of a row (it opens the download in a new tab). */
function fileLink(modal, listName, fileName) {
    return fileRow(modal, listName, fileName).locator('a').filter({hasText: fileName});
}

/** A row's "No" cell text, trimmed. */
async function rowNumber(row) {
    await expect(row).toBeVisible({timeout: 20_000});
    const text = await row.locator('th, td').first().innerText();
    return text.trim();
}

/** The list's column headers (the row-menu column's header follows the four named ones). */
function columnHeaders(modal, listName) {
    return fileList(modal, listName).locator('thead th');
}

const FILE_COLUMNS = ['No', 'File Name', 'Date uploaded', 'Type'];

/** A row's "More Actions" menu button (absent in the author's view). */
function rowMenuButton(row) {
    return row.locator('button');
}

/** The stage's discussions list, opened by its own address or read where the page stands. */
function copyeditingDiscussions(page, contextPath) {
    return new DiscussionList(page, contextPath, {heading: DISCUSSIONS_PANEL});
}

/** The stage's Participants panel and its heading. */
function participantsPanel(modal) {
    return modal.locator('[data-cy="participant-manager"]');
}

function participantsHeading(modal) {
    return secondaryRegion(modal).locator('h3').filter({hasText: exactText('Participants')});
}

/** The panel's "Assign" button. */
function assignButton(modal) {
    return participantsPanel(modal).locator('button').filter({hasText: exactText('Assign')});
}

/**
 * Delete a file through its row menu (Rule 4): "More Actions" › "Delete",
 * the "Delete" dialog with its sentence, "OK", and the message "Removed
 * file.", a notice the server keeps for the account until a page of it
 * fetches it (patterns.md parallel lesson 2), so the caller is signed in as
 * an account no other test uses. Waits for the row to go.
 */
async function deleteFileRow(page, modal, listName, fileName) {
    await rowMenuButton(fileRow(modal, listName, fileName)).click();
    await page.getByRole('menuitem', {name: 'Delete', exact: true}).click();
    const dialog = deleteDialog(page);
    await expect(dialog).toBeVisible({timeout: 20_000});
    await expect(dialog).toContainText(DELETE_DIALOG_TEXT);
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    await expect(notice(page, REMOVED_FILE)).toBeVisible({timeout: 20_000});
    await expect(dialog).toHaveCount(0, {timeout: 20_000});
    await expect(fileRow(modal, listName, fileName)).toHaveCount(0, {timeout: 20_000});
}

/** The row menu's "Delete" confirmation dialog. */
function deleteDialog(page) {
    return page.getByRole('dialog', {name: 'Delete', exact: true});
}

// ---------------------------------------------------------------------
// The "Upload/Select Files" window (Rule 5)
// ---------------------------------------------------------------------

/** The window: the dialog holding the "Show files from all…" box. */
function selectWindow(page) {
    return page.locator('[role="dialog"]').filter({has: page.locator('input[name="allStages"]')}).last();
}

/**
 * Press a list's "Upload/Select Files" and resolve the window, titled
 * "Upload/Select Files" and settled (its grid in).
 */
async function openSelectWindow(page, modal, listName) {
    await uploadSelectButton(modal, listName).click();
    const window = selectWindow(page);
    await expect(windowUploadLink(window)).toBeVisible({timeout: 20_000});
    await expect(window.locator('h1')).toHaveText(exactText(SELECT_WINDOW_TITLE));
    await legacyLoadsSettled(page);
    return window;
}

/** The window's "Upload File" link at the top of its grid. */
function windowUploadLink(window) {
    return window.locator('a').filter({hasText: exactText('Upload File')});
}

/** The window's "Show files from all accessible workflow stages." box. */
function allStagesBox(window) {
    return window.getByRole('checkbox', {name: 'Show files from all accessible workflow stages.'});
}

/** Tick the box and wait for the regrouped grid. */
async function showAllStages(page, window) {
    const fetched = page.waitForResponse((r) => r.url().includes('fetch-grid'), {timeout: 30_000});
    await allStagesBox(window).check();
    await fetched;
    await legacyLoadsSettled(page);
}

/**
 * The window lists exactly `groups`: stage name to the files under it, each
 * `{name: ticked}`, a stage with no file `{}`. The files of a group are
 * compared as a set (their order is the upload's, to the second).
 */
async function expectWindowGroups(window, groups) {
    const names = Object.values(groups).flatMap((files) => Object.keys(files));
    await expect
        .poll(
            () =>
                window.evaluate((dialog, known) => {
                    /** @type {Record<string, Record<string, boolean>>} */
                    const read = {};
                    let group = '';
                    for (const row of dialog.querySelectorAll('tr')) {
                        const text = (row.textContent || '').replace(/\s+/g, ' ').trim();
                        if (/\bcategory\b/.test(row.className)) {
                            group = text;
                            read[group] = {};
                            continue;
                        }
                        const box = /** @type {HTMLInputElement | null} */ (row.querySelector('td input[type="checkbox"]'));
                        if (box) {
                            read[group][known.find((name) => text.includes(name)) || text] = box.checked;
                        }
                    }
                    return read;
                }, names),
            {message: 'the files the window lists under each stage, and their boxes', timeout: 20_000}
        )
        .toEqual(groups);
}

/** A listed file's "Select" box. */
function windowFileBox(window, fileName) {
    return window
        .locator('tr')
        .filter({hasText: fileName})
        .filter({has: window.page().locator('td input[type="checkbox"]')})
        .locator('input[type="checkbox"]')
        .first();
}

/** The window's bottom controls: "OK" is a button, "Cancel" a link (a legacy form). */
function windowOk(window) {
    return window.locator('button').filter({hasText: exactText('OK')});
}

function windowCancel(window) {
    return window.locator('a').filter({hasText: exactText('Cancel')});
}

/** Past a closed window's slot (450 ms), in which an opener opens nothing (patterns.md pitfall 4f). */
async function selectWindowGone(page) {
    await expect(page.locator('input[name="allStages"]:visible')).toHaveCount(0, {timeout: 20_000});
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 500)));
    await legacyLoadsSettled(page);
}

/**
 * Save the window with "OK" and wait for it to close; the caller reads the
 * list behind it.
 */
async function saveSelectWindow(page, window) {
    await windowOk(window).click();
    await selectWindowGone(page);
}

/**
 * Leave the window by "Cancel": it closes and no window of the app's asks
 * anything, the workflow being the one dialog left on screen.
 */
async function cancelSelectWindow(page, window) {
    await windowCancel(window).click();
    await selectWindowGone(page);
    await expect(page.locator('[role="dialog"]').filter({visible: true})).toHaveCount(1);
}

/**
 * The upload wizard the window's "Upload File" opens: the dialog holding
 * the legacy `fileUploadWizard` element (the window and the workflow are
 * dialogs too).
 */
function uploadWizard(page) {
    return page.getByRole('dialog').filter({has: page.locator('div[id^="fileUploadWizard"]')}).last();
}

/**
 * Press the window's "Upload File" and walk the three-step wizard: pick the
 * component, transfer an in-memory file, Continue, Continue, Complete.
 * Returns once the wizard is gone and the new row sits in the window's grid,
 * its box clear as it arrives (Rule 5a); `tick` ticks it.
 */
async function uploadInSelectWindow(page, window, fileName, {expectTitle = null, tick = false} = {}) {
    await windowUploadLink(window).click();
    const wizard = uploadWizard(page);
    await expect(wizard.getByRole('tab', {name: UPLOAD_WIZARD_STEPS[0]})).toBeVisible({timeout: 20_000});
    if (expectTitle) {
        await expect(page.getByRole('dialog', {name: expectTitle, exact: true})).toBeVisible();
        await expect(wizard.getByRole('tab')).toHaveText(UPLOAD_WIZARD_STEPS);
    }
    const genre = wizard.locator('select[id^="genreId"]');
    await expect(genre).toBeVisible({timeout: 20_000});
    await genre.selectOption({label: 'Book Manuscript'});
    await page.locator('input[type="file"]').last().setInputFiles({
        name: fileName,
        mimeType: 'text/plain',
        buffer: Buffer.from(`Copyediting file ${fileName}`),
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
    const box = windowFileBox(window, fileName);
    await expect(box).toBeVisible({timeout: 20_000});
    await legacyLoadsSettled(page);
    await expect(box).not.toBeChecked();
    if (tick) {
        await box.check();
    }
}

/**
 * Upload one file into a list through its window: open, upload, "OK", and
 * wait for the list's row. The one-call form the seeds need (a seeded
 * submission carries no files).
 */
async function uploadIntoList(page, modal, listName, fileName) {
    const window = await openSelectWindow(page, modal, listName);
    await uploadInSelectWindow(page, window, fileName);
    await saveSelectWindow(page, window);
    await expect(fileRow(modal, listName, fileName)).toBeVisible({timeout: 20_000});
}

// ---------------------------------------------------------------------
// The decisions (Rules 8–9)
// ---------------------------------------------------------------------

/**
 * The decision wizard's step rail: a list named "Complete the following
 * steps to take this decision" whose items read "1 Notify Authors",
 * "2 Select Files" (run 2, 2026-09-19).
 */
function wizardSteps(page) {
    return page
        .getByRole('list', {name: 'Complete the following steps to take this decision'})
        .getByRole('listitem');
}

/** The completion dialog of a recorded decision, by its title. */
function completionDialog(page, title) {
    return page.getByRole('dialog', {name: title, exact: true});
}

/** Leave the completion dialog through its one control, the "View Submission Summary" link. */
async function viewSubmissionSummary(page) {
    await page.getByRole('link', {name: 'View Submission Summary'}).click();
    const modal = workflowModal(page);
    await expect(modal.locator('h2').filter({hasText: /^\s*Workflow:/})).toBeVisible({timeout: 20_000});
    return modal;
}

/** The page's step rail reads exactly `labels` ("Notify Authors", "Select Files"). */
async function expectWizardSteps(page, labels) {
    await expect(wizardSteps(page)).toHaveText(labels.map((label) => new RegExp(`${escapeRegExp(label)}\\s*$`)));
}

/** The buttons at the foot of the decision page are exactly `labels`. */
async function expectDecisionFooter(page, labels) {
    await expect(page.locator('.decision__footer button').filter({visible: true})).toHaveText(labels.map(exactText));
}

/** The email part of a decision page (absent when nobody is there as Author). */
function decisionEmail(page) {
    return page.locator('.composer');
}

/** The decision page is headed `heading` under a breadcrumb that ends with `decision`. */
async function expectDecisionPage(page, heading, decision) {
    await expect(page.getByRole('heading', {level: 1, name: heading, exact: true})).toBeVisible({timeout: 15_000});
    await expect(page.locator('.app__breadcrumbs li').last()).toHaveText(exactText(decision));
}

/**
 * Press "Send To Production" and reach its "Select Files" page (Rule 8): the
 * "Notify Authors" page first, then "Continue"; with nobody there as Author
 * (`author: false`) the wizard opens on "Select Files", its one page.
 * Returns with the prompt line visible, the boxes left as they arrive.
 */
async function startSendToProduction(page, modal, {author = true} = {}) {
    const decision = COPYEDITING_DECISIONS.sendToProduction;
    await decisionButton(modal, decision).click();
    if (author) {
        await expectDecisionPage(page, `${decision}: Notify Authors`, decision);
        await expectWizardSteps(page, ['Notify Authors', 'Select Files']);
        await expect(decisionEmail(page).filter({visible: true})).toBeVisible({timeout: 15_000});
        await awaitComposerReady(page);
        await page.getByRole('button', {name: 'Continue', exact: true}).click();
        await expectDecisionPage(page, `${decision}: Select Files`, decision);
    } else {
        await expectDecisionPage(page, decision, decision);
        await expectWizardSteps(page, ['Select Files']);
        await expect(decisionEmail(page)).toHaveCount(0);
    }
    await expect(page.getByRole('heading', {name: 'Select Files', exact: true})).toBeVisible({timeout: 15_000});
    await expect(page.getByText(SELECT_FILES_PROMPT)).toBeVisible();
}

/** A list of the "Select Files" page by its title ("Revisions", "Copyedited", "Draft Files"). */
function wizardFileList(page, title) {
    return page.locator('.listPanel').filter({has: page.locator('h2, h3').filter({hasText: exactText(title)})});
}

/** A file's box on the wizard's "Select Files" page. */
function wizardFileBox(page, fileName) {
    return page.getByRole('checkbox', {name: new RegExp(escapeRegExp(fileName))});
}

/**
 * Record the decision from the wizard's last page and wait for the
 * completion dialog named `title`, reading `message` in it.
 */
async function recordAndExpectCompletion(page, {title, message}) {
    await walkDecisionWizard(page);
    const dialog = completionDialog(page, title);
    await expect(dialog).toBeVisible({timeout: 20_000});
    await expect(dialog).toContainText(message);
    return dialog;
}

/**
 * Press "Cancel Copyediting" (Rule 9): a page headed "Cancel Copyediting",
 * under a breadcrumb ending the same, with the one step "Notify Authors"; with
 * nobody there as Author (`author: false`) it holds its heading, "Cancel" and
 * "Record Decision", no step and no email. Returns on that page.
 */
async function startCancelCopyediting(page, modal, {author = true} = {}) {
    const decision = COPYEDITING_DECISIONS.cancelCopyediting;
    await decisionButton(modal, decision).click();
    await expectDecisionPage(page, decision, decision);
    if (author) {
        await expectWizardSteps(page, ['Notify Authors']);
        await expect(decisionEmail(page).filter({visible: true})).toBeVisible({timeout: 15_000});
        await awaitComposerReady(page);
        await expectDecisionFooter(page, ['Skip this email', 'Cancel', 'Record Decision']);
    } else {
        await expectDecisionFooter(page, ['Cancel', 'Record Decision']);
        await expect(wizardSteps(page)).toHaveCount(0);
        await expect(page.getByText('Notify Authors')).toHaveCount(0);
        await expect(decisionEmail(page)).toHaveCount(0);
    }
}

/**
 * The right-hand column begins with the two decision buttons, "Send To
 * Production" first, and "Participants" stands right below them: nothing
 * else is offered there (Rule 1).
 */
async function expectDecisionButtons(modal) {
    await expectAboveParticipants(modal, [
        COPYEDITING_DECISIONS.sendToProduction,
        COPYEDITING_DECISIONS.cancelCopyediting,
    ]);
}

/** "Send To Production" is the highlighted button, "Cancel Copyediting" the red one (Rule 1). */
async function expectDecisionButtonStyles(modal) {
    const send = decisionButton(modal, COPYEDITING_DECISIONS.sendToProduction);
    const cancel = decisionButton(modal, COPYEDITING_DECISIONS.cancelCopyediting);
    await expect(send).toHaveClass(/\bbg-primary\b/);
    await expect(send).not.toHaveClass(/\btext-negative\b/);
    await expect(cancel).toHaveClass(/\btext-negative\b/);
    await expect(cancel).not.toHaveClass(/\bbg-primary\b/);
}

/**
 * Neither decision button, nor any other (Rule 10; Actors rows 5, 6). An
 * absence read: the caller pairs it with a positive control on the same
 * screen (`expectAboveParticipants(modal, [])` where the panel shows).
 */
async function expectNoDecisionButtons(modal) {
    await expect(actionsRegion(modal).locator('button, a')).toHaveCount(0);
}

function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = {
    COPYEDITING_MENU_KEY,
    COPYEDITING_DECISIONS,
    NOTICES,
    STAGE_STATUS,
    LISTS,
    DISCUSSIONS_PANEL,
    PRODUCTION_READY,
    LIST_DESCRIPTIONS,
    SELECT_WINDOW_TITLE,
    UPLOAD_WIZARD_TITLES,
    UPLOAD_WIZARD_STEPS,
    SELECT_FILES_PROMPT,
    COMPLETIONS,
    AUTHOR_MAILS,
    REQUEST_COPYEDIT,
    DELETE_DIALOG_TEXT,
    FILE_COLUMNS,
    openCopyediting,
    openAuthorCopyediting,
    selectStage,
    reloadEntry,
    noticeHeading,
    noticeBox,
    expectNotice,
    expectNoNotice,
    statusHeading,
    fileList,
    filePanel,
    listHeading,
    listDescription,
    uploadSelectButton,
    fileRow,
    fileRows,
    fileLink,
    expectFiles,
    expectFileCells,
    rowNumber,
    columnHeaders,
    rowMenuButton,
    copyeditingDiscussions,
    participantsPanel,
    participantsHeading,
    assignButton,
    deleteFileRow,
    deleteDialog,
    selectWindow,
    openSelectWindow,
    windowUploadLink,
    allStagesBox,
    showAllStages,
    expectWindowGroups,
    windowFileBox,
    windowOk,
    windowCancel,
    saveSelectWindow,
    cancelSelectWindow,
    uploadWizard,
    uploadInSelectWindow,
    uploadIntoList,
    wizardSteps,
    expectWizardSteps,
    expectDecisionFooter,
    decisionEmail,
    completionDialog,
    viewSubmissionSummary,
    startSendToProduction,
    wizardFileList,
    wizardFileBox,
    recordAndExpectCompletion,
    startCancelCopyediting,
    expectDecisionButtons,
    expectDecisionButtonStyles,
    expectNoDecisionButtons,
};
