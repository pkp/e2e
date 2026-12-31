// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U28-reviewers-review.spec.js
 *
 * Reviewer's review — the OJS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on OJS (common scenarios 1–14 and 18, and the
 * journal's own 16; scenario 15 is OMP's and 17 OPS's), and two parked
 * tests beside S13 for two low faults of step 1 only this version shows.
 * Spec: lines/stable-3_5_0/docs/specs/U28-reviewers-review.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out):
 * - 🐞 A1, A2, A4, A5, A6, A7, A9, A12, A14, A15, A17, A18, A21, A22,
 *   A23, A24, A25, A26, A27, A28, A29, A30.
 * - ❓ A3, A11, A13, A31, A32, A33.
 *
 * Seeding: scenario endpoints only. publicknowledge and the seeded roster
 * are read-only; scenarios 1–4, 6, 7, 11, 12, 14, 16 and 18 use scratch
 * submissions on the seeded journal, scenarios 5, 8, 9, 10 and 13 a scratch
 * journal with throwaway users whose addresses carry app + test
 * (u28s10ojsw0…@mail.test). Two settings no scenario key reaches are
 * changed on screen, as the spec's footnote s says: S9's "Date (Short)" and
 * the settings S10 changes after the request went out. Mail is read by
 * recipient plus the tag-bearing submission title (PRINCIPLES A8); silence
 * claims are bounded by the response, row or mail that would carry the
 * effect. A roster user is never signed out: that would kill the cached
 * session every parallel test of that user shares (S5 signs its own
 * throwaway reviewer out). No hard-coded waits.
 */
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {
    WorkflowPage,
    uploadViaWizard,
    uploadWizardDialog,
    legacyModal,
    openAddReviewerModal,
    selectReviewer,
    addReviewer,
    clickRowAction,
    statusTitle,
    openEditReview,
    saveEditReview,
    cancelReviewer,
    pickDate,
    openSendReminder,
    submitSendReminder,
    assignParticipant,
    reviewTypeRadio,
    openActivityLog,
    closeSideWindow,
    openReadReview,
    openReviewDetailsFromMenu,
    reviewWindowFiles,
    closeReviewWindow,
    openReviewHistory,
    historyLines,
    createNewReviewRound,
    waitForJQueryIdle,
    FIXTURE_PDF_NAME,
} = require('../pages/ReviewStagePages.js');
const {
    ReviewerAssignmentsPage,
    ReviewWizardPage,
    signInAtContext,
} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {ReviewSettingsPage} = require('../../../../shared/playwright/pages/ReviewSettingsPages.js');
const {WebsiteSettings} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {UserMenu} = require('../pages/LoginSessionsPages.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {
    EditFileWindow,
    recordBrowserDialogs,
    downloadByAddress,
    expectFileAddressRefused,
} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');

const JOURNAL = 'publicknowledge';
const EDITOR = 'sectioneditor.ana';
const EDITOR_MAIL = `${EDITOR}@mail.test`;
const REVIEWER = 'reviewer.julia';
const REVIEWER_NAME = 'Julia Reviewer';
const REVIEWER_MAIL = `${REVIEWER}@mail.test`;
const SECOND_REVIEWER = 'reviewer.paul';
const SECOND_REVIEWER_NAME = 'Paul Reviewer';
const AUTHOR = 'author.alex';
const AUTHOR_NAME = 'Alex Author';
/** S4: the Funding coordinator assigned to the submission, the Reader, the Site Administrator. */
const FUNDING = 'assistant.rita';
const READER = 'reader.rosa';
const SITE_ADMIN = 'admin';
/** S6: the editors the seeded submission's stage holds when it comes in (the section's and the participant). */
const STAGE_EDITORS = ['sectioneditor.ana', 'editor.diana', 'sectioneditor.omar'];
/** S6: the Section Editor added to the stage with "Assign" afterwards (S4: the one not assigned). */
const ADDED_EDITOR = 'sectioneditor.ravi';
const ADDED_EDITOR_NAME = 'Ravi Section Editor';
/** S6: the Journal Manager, on no Participants panel. */
const MANAGER_MAIL = 'manager.maya@mail.test';
const SECOND_FIXTURE = path.join(__dirname, '..', 'fixtures', 'files', 'profile-image-400.png');
const SECOND_FIXTURE_NAME = 'profile-image-400.png';
const NO_GUIDELINES = 'This publisher has not set any reviewer guidelines.';
const NOT_ASSIGNED = 'The current user is not assigned as a reviewer for the requested document.';
const ACCESS_DENIED = 'The current role does not have access to this operation.';
const NO_STAGE_ACCESS = "You don't currently have access to that stage of the workflow.";
const DUE_DATES_TEXT =
    'The editor asks that you either accept or decline the review before the Response Due Date and complete the review by the Review Due Date.';
const REQUIRED = 'This field is required.';
const SUBMIT_QUESTION = 'Are you sure you want to submit this review?';
const THANK_YOU =
    'Thank you for completing the review of this submission. Your review has been submitted successfully. ' +
    'We appreciate your contribution to the quality of the work that we publish; the editor may contact you again for more information if needed.';
const DISCUSSIONS = 'Review Discussions';
const RESPONSE_OVERDUE = 'Deadline for responding to this request has passed. Please accept or decline this request at the earliest.';
const REVIEW_OVERDUE = 'Deadline for completing this review has passed. Please complete the review at the earliest.';
/** Rule 18: the browser's own confirm() a guarded change raises on a tab press. */
const LEAVE_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';
const RECOMMENDATIONS = ['Accept Submission', 'Revisions Required', 'Resubmit for Review', 'Resubmit Elsewhere', 'Decline Submission', 'See Comments'];
const DATE = /\d{4}-\d{2}-\d{2}/;
/** The round's file the scenario API seeds (`reviewRounds[].files`): it is ticked for each reviewer seeded with it. */
const ROUND_FILE = {file: FIXTURE_PDF_NAME};
/** A legacy grid's date cell ("September 12, 2026"). */
const GRID_DATE = /[A-Z][a-z]+ \d{1,2}, \d{4}/;

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u28${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A Date as the list writes it, year-month-day (local calendar, as pickDate picks it). */
function isoDate(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function daysFromNow(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d;
}

/**
 * A submission standing in external review with the given reviewers on
 * round 1 (`reviewers`) or on several rounds (`rounds`, one entry per
 * round in the scenario API's shape).
 */
async function seedInReview(ojsApi, tag, {
    context = JOURNAL,
    submitter = AUTHOR,
    reviewers = [],
    rounds = null,
    decisions = ['sendExternalReview'],
    participants = context === JOURNAL ? [{username: EDITOR, role: 'sectionEditor'}] : [],
    published = false,
    title = `Submission ${tag}`,
    extra = {},
} = {}) {
    const result = await ojsApi.createSubmission({
        tag,
        context,
        submitter,
        title,
        decisions,
        reviewRounds: rounds || [{reviewers}],
        participants,
        ...(published ? {published: true} : {}),
        ...extra,
    });
    return {submissionId: result.submissionId, title};
}

/** A brand-new signed-out context (never inherits the file's storage state). */
async function anonymousContext(browser, baseURL) {
    return browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
}

/**
 * Editor's side: put a file into the round through "Upload/Select Files"
 * beside "Files for Review" (window "Current Review Files For Round N" ›
 * "Upload Review File" › the legacy wizard › "OK").
 */
async function uploadRoundFiles(page, files) {
    await page.getByRole('button', {name: 'Upload/Select Files', exact: true}).click();
    const window = page.getByRole('dialog').filter({hasText: /Current Review Files For Round/});
    await expect(window.getByRole('link', {name: 'Upload Review File'})).toBeVisible({timeout: 30_000});
    for (const file of files) {
        await window.getByRole('link', {name: 'Upload Review File'}).click();
        await uploadViaWizard(page, {file});
        await expect(window.getByRole('row').filter({hasText: path.basename(file)})).toBeVisible({timeout: 30_000});
    }
    await window.getByRole('button', {name: 'OK', exact: true}).click();
    await expect(window).toBeHidden({timeout: 30_000});
    await waitForJQueryIdle(page);
}

/** Walk a seeded acceptance to step 3 ("Save and continue", "Continue to Step #3"). */
async function walkToStep3(wizard) {
    await wizard.expectStep(1);
    await wizard.saveAndContinueButton.click();
    await wizard.expectStep(2);
    await wizard.continueToStep3();
}

/** The first href in an email's HTML whose address matches. */
function linkMatching(html, pattern) {
    const anchorRe = /<a\b[^>]*href=(["'])([^"']+)\1/gi;
    let match;
    while ((match = anchorRe.exec(html)) !== null) {
        const href = match[2].replace(/&amp;/g, '&');
        if (pattern.test(href)) {
            return href;
        }
    }
    return null;
}

/** The submission's activity log holds a row with this text. */
async function expectLogged(page, text) {
    const log = await openActivityLog(page);
    await expect(log.getByRole('row').filter({hasText: text})).toBeVisible();
    await closeSideWindow(log);
}

/**
 * A "Reviewer Files" row's "Edit": the window "Edit a file" holds only the
 * name box, "Cancel" and "Save" (no file box, no other field).
 */
async function openReviewerFileEdit(page, wizard, fileName) {
    const actions = await wizard.reviewerFileActions(wizard.reviewerFileRow(fileName));
    await actions.getByRole('link', {name: 'Edit', exact: true}).click();
    const editWindow = new EditFileWindow(page);
    await editWindow.expectOpen();
    const dialog = editWindow.dialog();
    await expect(dialog.getByRole('textbox')).toHaveCount(1);
    await expect(dialog.locator('input[type="file"]')).toHaveCount(0);
    await expect(dialog.locator('select, input[type="checkbox"], input[type="radio"]')).toHaveCount(0);
    await expect(editWindow.cancelLink()).toBeVisible();
    await expect(editWindow.saveButton()).toBeVisible();
    return editWindow;
}

/** Rename a "Reviewer Files" row through "Edit" and "Save": the window closes and the row shows the new name. */
async function renameReviewerFile(page, wizard, fileName, newName) {
    const editWindow = await openReviewerFileEdit(page, wizard, fileName);
    await editWindow.nameBox().fill(newName);
    await editWindow.save();
    await expect(wizard.reviewerFileRow(newName)).toBeVisible({timeout: 30_000});
}

/** The editor's review window is headed `heading` and its "Reviewer Files" lists `names`, the newest first. */
async function expectReviewWindow(win, heading, names) {
    await expect(win.getByRole('heading', {name: heading, exact: true})).toBeVisible();
    await expect(win).toContainText('Reviewer Files');
    await expect(reviewWindowFiles(win)).toHaveText(names.map((name) => new RegExp(name)), {timeout: 30_000});
}

/** Set a reviewer row's due date in its "Edit" window, as the Journal Manager on a fresh load of the workflow. */
async function setDueDate(page, workflow, row, field, date) {
    await page.reload();
    await workflow.expectOpen();
    const editModal = await openEditReview(page, row);
    await pickDate(page, editModal, field, date);
    await saveEditReview(page, editModal);
}

/** The reviewer's header "Tasks" rows reading "Review pending." for the title (the caller closes). */
async function openReviewPendingRows(page, title) {
    const tasks = new TasksPanel(page);
    await tasks.open();
    return {tasks, rows: tasks.row('Review pending.').filter({hasText: title})};
}

/** S13's parked tests: a journal with a competing-interests policy and a request open on step 1. */
async function seedPolicyJournal({asUser, ojsApi}, tag) {
    const manager = `mgr${tag}`;
    const reviewer = `rev${tag}`;
    const author = `au${tag}`;
    await ojsApi.createContext({
        tag,
        review: {competingInterests: `Reviewers disclose every competing interest for ${tag}.`},
        users: [
            {username: manager, roles: ['manager']},
            {username: author, roles: ['author']},
            {username: reviewer, roles: ['externalReviewer'], givenName: 'Candid', familyName: `Reviewer${tag}`},
        ],
    });
    const {submissionId} = await seedInReview(ojsApi, tag, {
        context: tag,
        submitter: author,
        reviewers: [{username: reviewer, status: 'invited'}],
    });
    const page = await (await asUser(reviewer)).newPage();
    const wizard = new ReviewWizardPage(page, tag);
    await wizard.goto(submissionId);
    await wizard.expectStep(1);
    return {page, wizard, submissionId, manager, tag};
}

// Traces are kept for this file's failures (docs/tracking/ci-triage.md flake
// watch, 2026-09-15): it holds the hottest single flake on CI, and the option
// is worker-scoped, so it cannot sit on the one test.
test.use({trace: 'retain-on-failure'});

test.describe('reviewer\'s review', () => {
    test('S1: the request appears in the reviewer\'s list', {tag: '@smoke'}, async ({browser, baseURL, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {submissionId, title} = await seedInReview(ojsApi, tag, {
            reviewers: [{username: REVIEWER, status: 'invited'}],
        });

        // A fresh session at the journal's Login page lands on the list.
        const context = await anonymousContext(browser, baseURL);
        const page = await context.newPage();
        try {
            await signInAtContext(page, JOURNAL, REVIEWER, getPassword(REVIEWER));
            await page.waitForURL(/dashboard\/reviewAssignments\?currentViewId=reviewer-action-required/, {
                waitUntil: 'commit',
            });
            const list = new ReviewerAssignmentsPage(page, JOURNAL);
            await list.expectSettled();
            await expect(list.heading()).toHaveText(/^Action Required by me \(\d+\)\s*$/);
            await expect(page).toHaveTitle('Submissions | Journal of Public Knowledge');

            // The sidebar: the six views as count then name, in order, and
            // nothing else (the seventh link is the group's own toggle).
            await expect(list.viewLinks()).toHaveText([
                /^\s*\d+\s+Action Required by me\s*$/,
                /^\s*\d+\s+All assignments\s*$/,
                /^\s*\d+\s+Completed\s*$/,
                /^\s*\d+\s+Declined\s*$/,
                /^\s*\d+\s+Published\s*$/,
                /^\s*\d+\s+Archived\s*$/,
            ]);
            expect(await list.viewCount('actionRequired')).toBeGreaterThanOrEqual(1);
            expect(await list.viewCount('all')).toBeGreaterThanOrEqual(1);
            await expect(list.sidebar.getByRole('region')).toHaveCount(1);
            await expect(list.sidebarLinks()).toHaveCount(7);
            await expect(list.startNewSubmissionLink).toHaveCount(0);

            // The row: ID, title, the sentence with its date, one button, no
            // menu; the table has no bulk controls.
            const row = list.row(tag);
            await expect(row).toContainText(String(submissionId));
            await expect(row).toContainText(title);
            await expect(row).toContainText(/Please accept or decline this request by \d{4}-\d{2}-\d{2}/);
            await expect(list.rowAction(row, 'Respond to request')).toBeVisible();
            await expect(row.getByRole('button')).toHaveCount(1);
            await expect(list.bulkBoxes()).toHaveCount(0);

            // The same row under "All assignments" only; not in the other four.
            await list.expectInViews(tag, ['actionRequired', 'all']);

            // "Filters": the seeded journal's groups; nothing applied shows
            // nothing above the table.
            await list.goto('actionRequired');
            const filters = await list.openFilters();
            for (const text of ['Section', 'Articles', 'Reviews', 'Issues', 'Categories', 'Days since last activity']) {
                await expect(filters).toContainText(text);
            }
            await expect(filters.getByRole('button', {name: 'Clear Filters', exact: true})).toBeVisible();
            await expect(filters.getByRole('button', {name: 'Apply Filters', exact: true})).toBeVisible();
            await expect(list.appliedFilterControls()).toHaveCount(0);

            // A filter applied is named above the table with its X and "Clear
            // Filters", on the next view and after a reload too, until its X
            // is pressed (that the rows never follow it is A1, not judged).
            const applied = 'Section: Reviews';
            await filters.getByRole('checkbox', {name: 'Reviews', exact: true}).check();
            await list.applyFilters(filters);
            await list.expectFilterApplied(applied);
            await list.selectView('all');
            await list.expectFilterApplied(applied);
            await page.reload();
            await list.expectSettled();
            await list.expectFilterApplied(applied);
            await list.filterRemoveButton(applied).click();
            await expect(list.appliedFilterControls()).toHaveCount(0);

            // A phrase typed stays in the box over a reload and is gone on
            // the next view.
            await list.search('harvest');
            await page.reload();
            await list.expectSettled();
            await expect(list.searchBox).toHaveValue('harvest');
            await list.selectView('completed');
            await expect(list.searchBox).toHaveValue('');

            // Control: a reviewer-only account has no "Editor Dashboard" group.
            await expect(list.reviewerGroup).toBeVisible();
            await expect(list.editorGroup).toHaveCount(0);
        } finally {
            await context.close();
        }
    });

    test('S2: accept a review request', {tag: '@smoke'}, async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {submissionId, title} = await seedInReview(ojsApi, tag, {
            reviewers: [{username: REVIEWER, status: 'invited'}],
        });

        const page = await (await asUser(REVIEWER)).newPage();
        const list = new ReviewerAssignmentsPage(page, JOURNAL);
        const wizard = new ReviewWizardPage(page, JOURNAL);
        await list.goto('actionRequired');
        await list.openWizard(list.row(tag), 'Respond to request');
        await wizard.expectOpen(title);
        await wizard.expectStep(1);
        for (const step of [2, 3, 4]) {
            await wizard.expectTabDisabled(step);
        }

        // A step typed beyond the reached one falls back to step 1.
        await wizard.goto(submissionId, {step: 3});
        await wizard.expectStep(1);

        // Review Type and the three Review Schedule dates.
        expect(await wizard.step1Value('Review Type')).toBe('Anonymous Reviewer/Anonymous Author');
        await expect(page.locator('#reviewStep1Form')).toContainText('Review Schedule');
        for (const field of ['dateNotified', 'responseDue', 'dateDue']) {
            await expect(page.locator(`input[id^="${field}"]`)).toHaveValue(DATE);
        }

        // "View All Submission Details": title and abstract, no authors on an
        // anonymous review.
        const details = await wizard.openSubmissionDetails();
        await expect(details).toContainText(title);
        await expect(details).toContainText(`Seeded abstract for ${tag}.`);
        await expect(details).not.toContainText(AUTHOR_NAME);
        await details.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(details).toBeHidden({timeout: 30_000});

        // "About Due Dates".
        const dueDates = await wizard.openAboutDueDates();
        await expect(dueDates).toContainText(DUE_DATES_TEXT);
        await wizard.closeDialog(dueDates);

        // The privacy box's words link to the journal's privacy page;
        // accepting without the box is refused and the step stays.
        await expect(wizard.privacyStatementLink).toHaveAttribute('href', /\/about\/privacy/);
        await wizard.acceptButton.click();
        const consent = wizard.privacyBox.locator('xpath=ancestor::*[contains(concat(" ", @class, " "), " section ")][1]');
        await expect(consent.locator('label.error')).toHaveText(REQUIRED, {timeout: 30_000});
        await expect(page.locator('#reviewStep1Form label.error')).toHaveCount(1);
        await wizard.expectStep(1);
        await expect(wizard.acceptButton).toBeVisible();

        // Ticked, the acceptance moves to step 2 with no guidelines configured.
        await wizard.accept();
        await expect(page.getByText(NO_GUIDELINES)).toBeVisible();

        // The wizard remembers step 2; step 1 now offers "Save and continue" alone.
        await page.reload();
        await wizard.expectOpen(title);
        await wizard.expectStep(2);
        await wizard.selectStep(1);
        await expect(wizard.saveAndContinueButton).toBeVisible();
        await expect(wizard.acceptButton).toHaveCount(0);
        await expect(wizard.declineLink).toHaveCount(0);

        // Control: with step 2 reached, ?step=2 opens it and ?step=3 falls back to it.
        await wizard.goto(submissionId, {step: 2});
        await wizard.expectStep(2);
        await wizard.goto(submissionId, {step: 3});
        await wizard.expectStep(2);

        // The list row.
        await list.goto('actionRequired');
        const row = list.row(tag);
        await expect(row).toContainText(/Please complete this review by \d{4}-\d{2}-\d{2}/);
        await expect(list.rowAction(row, 'Finish review')).toBeVisible();

        // The editor's mailbox: sent under the reviewer's name, reply-to the
        // reviewer.
        const mail = await pkpMail.find({to: EDITOR_MAIL, subject: 'Review accepted', contains: tag});
        expect(mail.From?.Name).toBe(REVIEWER_NAME);
        expect(mail.ReplyTo?.[0]?.Address).toBe(REVIEWER_MAIL);

        // The editor's row, its History and the activity log.
        const editorPage = await (await asUser(EDITOR)).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        const editorRow = workflow.panelRow('Reviewers', REVIEWER_NAME);
        await expect(editorRow).toContainText('Request Accepted');
        const history = await openReviewHistory(editorPage, editorRow);
        await expect
            .poll(() => historyLines(history))
            .toContainEqual(expect.stringMatching(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2} [AP]M Confirm$/));
        await closeSideWindow(history);
        await expectLogged(
            editorPage,
            `${REVIEWER_NAME} has accepted the round 1 review for submission ${submissionId}.`
        );
    });

    test('S3: decline a review request', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s3', testInfo);
        const {submissionId, title} = await seedInReview(ojsApi, tag, {
            rounds: [{reviewers: [{username: REVIEWER, status: 'invited'}], files: [ROUND_FILE]}],
        });
        const reason = `No time this month ${tag}`;

        // Julia: the file's link on step 1 downloads for her (the control of
        // the refusal below).
        const page = await (await asUser(REVIEWER)).newPage();
        const wizard = new ReviewWizardPage(page, JOURNAL);
        await wizard.goto(submissionId);
        await wizard.expectReviewFilesSettled(1);
        const fileHref = await wizard.reviewFileLink(1, FIXTURE_PDF_NAME).getAttribute('href');
        expect(fileHref).not.toBeNull();
        const own = await wizard.downloadReviewFile(1, FIXTURE_PDF_NAME);
        expect(own.suggestedFilename()).toMatch(/\.pdf$/);

        // A reviewer with no assignment: the wizard address is refused, and
        // the file's address gives no file and shows the sentence (its
        // shape is A6, not judged).
        const paulPage = await (await asUser(SECOND_REVIEWER)).newPage();
        await paulPage.goto(wizard.url(submissionId));
        await expect(paulPage.getByText(NOT_ASSIGNED)).toBeVisible({timeout: 30_000});
        await expectFileAddressRefused(paulPage, fileHref, ACCESS_DENIED);

        // "Decline Review Request": the window opens prefilled; a line is
        // added; declining leaves the wizard (where it lands is A3).
        const dialog = await wizard.openDecline();
        const body = wizard.declineMessageBody();
        await expect(body).toContainText('Editors:');
        await expect(body).toContainText('I am afraid that at this time I am unable to review');
        await expect(body).toContainText(REVIEWER_NAME);
        await expect(dialog).toBeVisible();
        await wizard.confirmDecline({appendText: reason});
        await expect(page).not.toHaveURL(/\/reviewer\//);

        // The list: declined wording, no button, under "Declined" only.
        const list = new ReviewerAssignmentsPage(page, JOURNAL);
        await list.goto('declined');
        const row = list.row(tag);
        await expect(row).toContainText(/Request declined on \d{4}-\d{2}-\d{2}/);
        await expect(list.rowActions(row)).toHaveCount(0);
        await list.expectInViews(tag, ['declined']);

        // The wizard is closed to the reviewer from now on.
        await page.goto(wizard.url(submissionId));
        await expect(page.getByText(NOT_ASSIGNED)).toBeVisible({timeout: 30_000});

        // The editor's side: the mail with the edited message, the row, the log.
        await pkpMail.find({to: EDITOR_MAIL, subject: 'Unable to Review', contains: reason});
        const editorPage = await (await asUser(EDITOR)).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        const editorRow = workflow.panelRow('Reviewers', REVIEWER_NAME);
        await expect(statusTitle(editorRow)).toHaveText('Request Declined');
        await expectLogged(
            editorPage,
            `${REVIEWER_NAME} has declined the round 1 review for submission ${submissionId}.`
        );

        // "Resend Review Request" reopens the request as unanswered.
        await clickRowAction(editorPage, editorRow, 'Resend Review Request');
        const resendModal = legacyModal(editorPage, 'resendRequestReviewerForm');
        await expect(resendModal.locator('.tox-tinymce')).toHaveCount(1, {timeout: 30_000});
        await resendModal
            .locator('form#resendRequestReviewerForm')
            .getByRole('button', {name: 'Resend Review Request', exact: true})
            .click();
        await expect(resendModal.locator('form#resendRequestReviewerForm')).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(editorPage);
        await list.goto('actionRequired');
        const resentRow = list.row(tag);
        await expect(resentRow).toContainText(/Please accept or decline this request by \d{4}-\d{2}-\d{2}/);
        await expect(list.rowAction(resentRow, 'Respond to request')).toBeVisible();
        await list.expectInViews(tag, ['actionRequired', 'all']);
        await wizard.goto(submissionId);
        await expect(wizard.declineLink).toBeVisible();
        await expect(wizard.acceptButton).toBeVisible();

        // The message emptied: a second "Unable to Review" goes out, its body
        // the prefilled text (the first one is the newest until it arrives).
        const declines = {to: EDITOR_MAIL, subject: 'Unable to Review', contains: title};
        expect(await pkpMail.count(declines)).toBe(1);
        await wizard.decline({replace: ''});
        await expect.poll(() => pkpMail.count(declines), {timeout: 30_000}).toBe(2);
        const emptied = await pkpMail.fullMessage((await pkpMail.find(declines)).ID);
        expect(emptied.Text.replace(/\s+/g, ' ')).toContain('I am afraid that at this time I am unable to review the submission,');
        expect(emptied.Text).not.toContain('No time this month');

        // Control: the submission is in none of the second reviewer's views.
        const paulList = new ReviewerAssignmentsPage(paulPage, JOURNAL);
        await paulList.expectInViews(tag, []);
    });

    test('S4: download the files for review', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const {submissionId} = await seedInReview(ojsApi, tag, {
            rounds: [{reviewers: [{username: REVIEWER, status: 'accepted'}], files: [ROUND_FILE]}],
            participants: [
                {username: EDITOR, role: 'sectionEditor'},
                {username: FUNDING, role: 'funding'},
            ],
        });

        // The round's first file is ticked for Julia; the editor adds a
        // second one, which stays unticked for her.
        const editorPage = await (await asUser(EDITOR)).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        await uploadRoundFiles(editorPage, [SECOND_FIXTURE]);
        await expect(workflow.panelRow('Files for Review', FIXTURE_PDF_NAME)).toBeVisible();
        await expect(workflow.panelRow('Files for Review', SECOND_FIXTURE_NAME)).toBeVisible();

        // Reviewer: the ticked file is on step 1 (name, date, component) and downloads.
        const page = await (await asUser(REVIEWER)).newPage();
        const wizard = new ReviewWizardPage(page, JOURNAL);
        await wizard.goto(submissionId);
        await wizard.expectReviewFilesSettled(1);
        await expect(wizard.reviewFileLink(1, FIXTURE_PDF_NAME)).toBeVisible();
        const fileRow = wizard.reviewFilesGrid(1).getByRole('row').filter({hasText: FIXTURE_PDF_NAME});
        await expect(fileRow).toContainText(GRID_DATE);
        await expect(fileRow).toContainText('Article Text');
        await expect(wizard.reviewFilesGrid(1).locator('tr.gridRow')).toHaveCount(1);
        await expect(wizard.reviewFilesGrid(1)).not.toContainText(SECOND_FIXTURE_NAME);
        const fileHref = await wizard.reviewFileLink(1, FIXTURE_PDF_NAME).getAttribute('href');
        const download = await wizard.downloadReviewFile(1, FIXTURE_PDF_NAME);
        expect(download.suggestedFilename()).toMatch(/\.pdf$/);

        // The same list heads step 3, and its name downloads the file there too.
        await walkToStep3(wizard);
        await wizard.expectReviewFilesSettled(3);
        await expect(wizard.reviewFileLink(3, FIXTURE_PDF_NAME)).toBeVisible();
        await expect(wizard.reviewFilesGrid(3)).not.toContainText(SECOND_FIXTURE_NAME);
        const download3 = await wizard.downloadReviewFile(3, FIXTURE_PDF_NAME);
        expect(download3.suggestedFilename()).toMatch(/\.pdf$/);

        // The editor's download: the same link downloads for the assigned
        // Section Editor.
        const editorDownload = await downloadByAddress(editorPage, fileHref);
        expect(editorDownload.suggestedFilename()).toMatch(/\.pdf$/);

        // The Funding coordinator assigned to the submission and the Site
        // Administrator: the same link downloads for each, signed in as
        // themselves (the positive control of the refusals below).
        for (const username of [FUNDING, SITE_ADMIN]) {
            const other = await (await asUser(username)).newPage();
            const got = await downloadByAddress(other, fileHref);
            expect(got.suggestedFilename(), `${username} downloads the file`).toMatch(/\.pdf$/);
            await other.close();
        }

        // The submission's Author and a Reader: no file, and the page shows
        // the sentence (its shape is A6, not judged).
        for (const username of [AUTHOR, READER]) {
            const other = await (await asUser(username)).newPage();
            await expectFileAddressRefused(other, fileHref, ACCESS_DENIED);
            await other.close();
        }

        // The Section Editor not assigned to the submission: no file, and a
        // sentence of its own.
        const outsider = await (await asUser(ADDED_EDITOR)).newPage();
        await expectFileAddressRefused(outsider, fileHref, NO_STAGE_ACCESS);
    });

    test('S5: save a review for later', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        // A scratch journal: the save's "Your changes have been saved." is a
        // server-fed toast, which a parallel test signed in as the same
        // roster reviewer can drain (patterns.md parallel lesson 2).
        const tag = makeTag('s5', testInfo);
        const reviewer = `rev${tag}`;
        const reviewerName = `Saver Reviewer${tag}`;
        const editor = `se${tag}`;
        const author = `au${tag}`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: editor, roles: ['sectionEditor']},
                {username: author, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer'], givenName: 'Saver', familyName: `Reviewer${tag}`},
            ],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            participants: [{username: editor, role: 'sectionEditor'}],
            reviewers: [{username: reviewer, status: 'accepted'}],
        });
        const publicText = 'Sound method, thin data.';
        const privateText = 'Check the second table.';

        // The Login page object counts the page's requests for endSession()
        // below, so it is built before the page's first address.
        const page = await (await asUser(reviewer)).newPage();
        const login = new LoginPage(page);
        const wizard = new ReviewWizardPage(page, tag);
        await wizard.goto(submissionId);
        await walkToStep3(wizard);
        const recommendation = wizard.recommendationSelect.locator('option:checked');

        // Leaving with a changed recommendation (Rule 18): "Accept Submission"
        // chosen with nothing saved, the "2. Guidelines" tab asks the
        // browser's own confirm() (the wizard's tab change); "OK" opens
        // step 2, and back on step 3 the list reads "Choose One" again.
        await expect(recommendation).toHaveText('Choose One');
        await wizard.chooseRecommendation('Accept Submission');
        await expect(recommendation).toHaveText('Accept Submission');
        const asked = recordBrowserDialogs(page);
        asked.answerNext('accept');
        const leaveDialog = page.waitForEvent('dialog');
        await wizard.tab(2).click();
        expect((await leaveDialog).type()).toBe('confirm');
        await expect.poll(() => asked.messages).toEqual([LEAVE_QUESTION]);
        await wizard.expectStep(2);
        await wizard.selectStep(3);
        await expect(recommendation).toHaveText('Choose One');
        asked.stop();

        await wizard.typeComments(publicText);
        await wizard.typePrivateComments(privateText);
        await wizard.chooseRecommendation('Revisions Required');

        // "Cancel" on the confirmation leaves step 3 as it was.
        await expect(await wizard.pressSubmitReview()).toContainText(SUBMIT_QUESTION);
        await wizard.answerSubmitConfirm('Cancel');
        await wizard.expectStep(3);
        await expect(wizard.commentsBody).toContainText(publicText);
        await expect(wizard.privateCommentsBody).toContainText(privateText);
        await expect(recommendation).toHaveText('Revisions Required');

        // "Save for Later": the confirmation text, and the step stays.
        const saved = page.waitForResponse((r) => r.url().includes('/reviewer/saveStep/') && r.request().method() === 'POST');
        await wizard.saveForLater();
        await saved;
        await wizard.expectStep(3);

        // The editor's "Review Details" window meanwhile: neither text, and
        // its "Recommendation" list set to the saved choice.
        const editorPage = await (await asUser(editor)).newPage();
        const workflow = new WorkflowPage(editorPage, tag);
        await workflow.gotoEditorial(submissionId);
        const editorRow = workflow.panelRow('Reviewers', reviewerName);
        const draft = await openReviewDetailsFromMenu(editorPage, editorRow);
        await expect(draft.locator('select[name="recommendation"] option:checked')).toHaveText('Revisions Required');
        await expect(draft).toContainText('Reviewer Files');
        await expect(draft).not.toContainText(publicText);
        await expect(draft).not.toContainText(privateText);
        await closeReviewWindow(editorPage, draft);

        // Signed out, and in again on the journal's Login page with "Keep me
        // logged in" left ticked: the row still says "Finish review" and the
        // wizard opens on step 3 with both texts and the choice restored.
        const list = new ReviewerAssignmentsPage(page, tag);
        await list.goto('actionRequired');
        await new UserMenu(page).logout();
        await page.goto(login.contextUrl(tag, '/login'));
        await expect(login.rememberMeCheckbox).toBeChecked();
        await login.signIn(reviewer, getPassword(reviewer));
        await list.goto('actionRequired');
        const row = list.row(tag);
        await expect(row).toContainText(/Please complete this review by \d{4}-\d{2}-\d{2}/);
        await list.openWizard(row, 'Finish review');
        await wizard.expectStep(3);
        await expect(wizard.commentsBody).toHaveText(publicText);
        await expect(wizard.privateCommentsBody).toHaveText(privateText);
        await expect(recommendation).toHaveText('Revisions Required');

        // The session ended while the review is open: its cookie gone, the
        // "Keep me logged in" one kept; the text typed next is saved all the
        // same and is there after a reload.
        const ended = await login.endSession();
        expect(ended.session, 'the session cookie removed').not.toBeNull();
        expect(ended.remember, 'the "Keep me logged in" cookie kept').not.toBeNull();
        const changedText = 'Sound method, short title.';
        await wizard.typeComments(changedText, {replace: true});
        await wizard.saveForLater();
        await page.reload();
        await wizard.expectStep(3);
        await expect(wizard.commentsBody).toHaveText(changedText);

        // Control: neither save mailed the editor (each save's own answer
        // bounds the read: any mail would have left during that request),
        // and the editor's row still reads "Request Accepted".
        expect(await pkpMail.count({to: `${editor}@mail.test`, subject: 'Review complete'})).toBe(0);
        await workflow.gotoEditorial(submissionId);
        await expect(statusTitle(editorRow)).toHaveText('Request Accepted');
    });

    test('S6: submit a free-form review', {tag: '@smoke'}, async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s6', testInfo);
        const {submissionId, title} = await seedInReview(ojsApi, tag, {
            reviewers: [
                {username: REVIEWER, status: 'accepted'},
                {username: SECOND_REVIEWER, status: 'accepted'},
            ],
        });

        // The second Section Editor joins the stage after the submission came
        // in: editor.diana's "Assign" on the Participants panel (a seeded
        // participant is not everything "Assign" leaves, footnote s).
        const dianaPage = await (await asUser('editor.diana')).newPage();
        const dianaWorkflow = new WorkflowPage(dianaPage, JOURNAL);
        await dianaWorkflow.gotoEditorial(submissionId);
        await assignParticipant(dianaPage, {group: 'Section editor', name: ADDED_EDITOR_NAME, searchName: 'Ravi'});
        await dianaPage.reload();
        await expect(dianaWorkflow.participantRow(ADDED_EDITOR_NAME)).toBeVisible({timeout: 30_000});
        await dianaPage.close();

        // Before the submit the reviewer's "Tasks" panel holds "Review pending."
        // for the submission.
        const page = await (await asUser(REVIEWER)).newPage();
        const list = new ReviewerAssignmentsPage(page, JOURNAL);
        await list.goto('actionRequired');
        const before = await openReviewPendingRows(page, title);
        await expect(before.rows).toHaveCount(1);
        await before.tasks.close();

        // Step 3 shows its blocks in order.
        const wizard = new ReviewWizardPage(page, JOURNAL);
        await wizard.goto(submissionId);
        await walkToStep3(wizard);
        await wizard.expectReviewFilesSettled(3);
        await wizard.expectReviewerFilesSettled();
        await expect(wizard.addDiscussionLink).toBeVisible({timeout: 30_000});
        await wizard.expectOrder(3, [
            'Review Files',
            'Enter (or paste) your review of this submission into the form below.',
            'For author and editor',
            'For editor',
            'Upload',
            'Reviewer Files',
            'No Files',
            DISCUSSIONS,
            'Add discussion',
            'No Items',
            'Recommendation',
            'Go Back',
            'Save for Later',
            'Submit Review',
        ]);
        await expect(wizard.goBackLink).toBeVisible();

        // Two files, then "Edit": the first file lists in place of "No Files";
        // the second upload's wizard asks nothing about which listed file it
        // revises (no revision list on "1. Upload File", where the editor's
        // wizard asks it, nor a file-type list; read with its tabs and file
        // box on screen) and lists a row above the first, which stays.
        const firstFile = `review-notes-${tag}.txt`;
        const secondFile = `review-table-${tag}.txt`;
        const renamed = 'Annotated manuscript';
        await expect(wizard.noReviewerFiles).toBeVisible();
        await wizard.uploadReviewerFile(firstFile);
        await expect(wizard.noReviewerFiles).toBeHidden();
        const secondUpload = await wizard.openReviewerUploadWizard();
        for (const name of ['1. Upload File', '2. Review Details', '3. Confirm']) {
            await expect(secondUpload.getByRole('tab', {name})).toBeVisible();
        }
        await expect(secondUpload.locator('input[type="file"]')).toBeAttached();
        await expect(secondUpload.locator('select[id^="revisedFileId"]')).toHaveCount(0);
        await expect(wizard.uploadGenreSelect(secondUpload)).toHaveCount(0);
        await wizard.finishReviewerUpload(secondUpload, secondFile);
        const fileRows = wizard.reviewerFileRows();
        await expect(fileRows).toHaveText([new RegExp(secondFile), new RegExp(firstFile)]);

        // On the first file's row, "Edit" renames it: the row shows the new
        // name at once and again after a reload.
        await renameReviewerFile(page, wizard, firstFile, renamed);
        await expect(wizard.reviewerFileRow(firstFile)).toHaveCount(0);
        await expect(fileRows).toHaveCount(2);
        await page.reload();
        await wizard.expectStep(3);
        await wizard.expectReviewerFilesSettled();
        await expect(wizard.reviewerFileRow(renamed)).toBeVisible({timeout: 30_000});
        await expect(fileRows).toHaveText([new RegExp(secondFile), new RegExp(renamed)]);

        // "Edit" left without a save: "Cancel" asks nothing, "Close" asks the
        // browser's question ("OK" leaves), an emptied name is refused under
        // the box; the row keeps its name each time.
        const draftName = 'Draft name';
        const asked = recordBrowserDialogs(page);
        const cancelled = await openReviewerFileEdit(page, wizard, renamed);
        await cancelled.nameBox().fill(draftName);
        await cancelled.cancel();
        expect(asked.messages, '"Cancel" asks nothing').toEqual([]);
        await expect(fileRows).toHaveText([new RegExp(secondFile), new RegExp(renamed)]);
        const closed = await openReviewerFileEdit(page, wizard, renamed);
        await closed.nameBox().fill(draftName);
        await closed.closeButton().click();
        await expect.poll(() => asked.messages).toEqual([LEAVE_QUESTION]);
        await closed.expectClosed();
        await expect(fileRows).toHaveText([new RegExp(secondFile), new RegExp(renamed)]);
        const emptied = await openReviewerFileEdit(page, wizard, renamed);
        await emptied.nameBox().fill('');
        await emptied.saveButton().click();
        await expect(emptied.fieldError(REQUIRED)).toBeVisible({timeout: 30_000});
        await emptied.cancel();
        await expect(fileRows).toHaveText([new RegExp(secondFile), new RegExp(renamed)]);
        asked.stop();

        // The editor's "Review Details" before the submit: the first Section
        // Editor's menu of the Reviewer's row, "Review Details": the window
        // is headed so and its "Reviewer Files" lists both files (the first
        // by its new name).
        const editorPage = await (await asUser(EDITOR)).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        const rowBefore = workflow.panelRow('Reviewers', REVIEWER_NAME);
        await expect(statusTitle(rowBefore)).toHaveText('Request Accepted', {timeout: 30_000});
        const detailsBefore = await openReviewDetailsFromMenu(editorPage, rowBefore);
        await expectReviewWindow(detailsBefore, `Review Details: ${title}`, [secondFile, renamed]);
        await closeReviewWindow(editorPage, detailsBefore);

        // The submit.
        await wizard.typeComments(`Sound method, thin data. ${tag}`);
        await wizard.typePrivateComments(`Check the second table. ${tag}`);
        await wizard.chooseRecommendation('Revisions Required');
        await expect(await wizard.pressSubmitReview()).toContainText(SUBMIT_QUESTION);
        await wizard.answerSubmitConfirm('OK');
        await wizard.expectCompleted();

        // Step 4: the heading, the thank-you text and the discussions panel
        // under them.
        const panel = wizard.tabPanel(4);
        await expect(panel.getByRole('heading', {name: 'Review Submitted'})).toBeVisible();
        await expect(panel.getByRole('paragraph').first()).toHaveText(THANK_YOU);
        await expect(panel.getByText(DISCUSSIONS)).toBeVisible({timeout: 30_000});
        await expect(panel.getByRole('link', {name: 'Add discussion', exact: true})).toBeVisible();

        // All four tabs open; step 3's buttons are disabled (read on a typed
        // ?step=3 load, screen notes pC).
        for (const step of [1, 2, 3, 4]) {
            await wizard.expectTabEnabled(step);
        }
        await wizard.goto(submissionId, {step: 3});
        await wizard.expectStep(3);
        await expect(wizard.submitReviewButton).toBeDisabled();
        await expect(wizard.saveForLaterButton).toBeDisabled();

        // The list: "Review submitted on {date}" with "View", under "Completed".
        await list.goto('completed');
        const row = list.row(tag);
        await expect(row).toContainText(/Review submitted on \d{4}-\d{2}-\d{2}/);
        await expect(list.rowAction(row, 'View')).toBeVisible();
        await list.expectInViews(tag, ['all', 'completed']);

        // The reviewer's task is gone (read on a fresh load, bounded by the
        // panel's grid).
        await list.goto('completed');
        const after = await openReviewPendingRows(page, title);
        await expect(after.rows).toHaveCount(0);
        await after.tasks.close();

        // Every editor assigned to the stage gets "Review complete: …" with
        // the recommendation in the subject; the editor added with "Assign"
        // gets the same email as those assigned when the submission came in.
        for (const editor of STAGE_EDITORS) {
            const mail = await pkpMail.find({to: `${editor}@mail.test`, subject: 'Review complete', contains: tag});
            expect(mail.Subject).toContain('recommends Revisions Required');
        }
        const addedMail = await pkpMail.find({to: `${ADDED_EDITOR}@mail.test`, subject: 'Review complete', contains: tag});
        expect(addedMail.Subject).toContain(`${REVIEWER_NAME} recommends Revisions Required`);
        expect(addedMail.Subject).toContain(title);

        // The editor's "Tasks" panel gains no entry for it (bounded by the
        // mail that the same submit sent).
        await editorPage.goto(`/index.php/${JOURNAL}/dashboard/editorial`);
        const editorTasks = new TasksPanel(editorPage);
        await editorTasks.open();
        await expect(editorTasks.rows().or(editorTasks.noItems()).first()).toBeVisible({timeout: 30_000});
        await expect(editorTasks.dialog()).not.toContainText(tag);
        await editorTasks.close();

        // The editor's row, "Review Viewed" since the window was opened
        // before the submit, and the activity log.
        await workflow.gotoEditorial(submissionId);
        const reviewerRow = workflow.panelRow('Reviewers', REVIEWER_NAME);
        await expect(statusTitle(reviewerRow)).toHaveText('Review Viewed', {timeout: 30_000});
        await expect(reviewerRow).toContainText(/Recommendation:\s*Revisions Required/);
        // Its "Read Review" window lists both files under "Reviewer Files"
        // (the first by its new name).
        const details = await openReadReview(editorPage, reviewerRow);
        await expectReviewWindow(details, `Review: ${title}`, [secondFile, renamed]);
        await closeReviewWindow(editorPage, details);
        await expectLogged(
            editorPage,
            `${REVIEWER_NAME} has completed the review for the round 1 review for submission ${submissionId}.`
        );

        // A review submitted in French: the second Reviewer saves step 3 in
        // English, then submits it from the French interface (the wizard at
        // {journal}/fr_CA/…, footnote s).
        const paulPage = await (await asUser(SECOND_REVIEWER)).newPage();
        const paulWizard = new ReviewWizardPage(paulPage, JOURNAL);
        await paulWizard.goto(submissionId);
        await walkToStep3(paulWizard);
        await paulWizard.typeComments(`Clear and complete. ${tag}`);
        await paulWizard.chooseRecommendation('Accept Submission');
        await paulWizard.saveForLater();
        const frWizard = new ReviewWizardPage(paulPage, `${JOURNAL}/fr_CA`, {
            submitLabel: 'Soumettre l\'évaluation',
            confirmText: 'Voulez-vous vraiment envoyer cette évaluation ?',
        });
        await paulPage.goto(frWizard.url(submissionId, 3));
        await frWizard.expectStep(3);
        await expect(frWizard.submitReviewButton).toBeEnabled();
        await frWizard.submitReview();
        await frWizard.expectStep(4);

        // Each editor, the one added with "Assign" included, holds a second
        // email, in French: "Évaluation terminée: …", its body "{reviewer} a
        // terminé son évaluation : …", its links on the French pages. The
        // subject's tail is not asserted (footnote n); it is logged.
        for (const editor of [...STAGE_EDITORS, ADDED_EDITOR]) {
            const mail = await pkpMail.find({to: `${editor}@mail.test`, subject: 'terminée', contains: tag});
            expect(mail.Subject.startsWith('Évaluation terminée: '), `subject "${mail.Subject}"`).toBe(true);
            console.log(`S6 French subject to ${editor}: ${mail.Subject}`);
            const full = await pkpMail.fullMessage(mail.ID);
            expect(full.Text).toMatch(new RegExp(`${SECOND_REVIEWER_NAME} a terminé son évaluation\\s*:`));
            const links = [...full.HTML.matchAll(/<a\b[^>]*href=(["'])([^"']+)\1/gi)]
                .map((m) => m[2])
                .filter((href) => href.includes(`/${JOURNAL}/`));
            expect(links.length, 'the email links into the journal').toBeGreaterThan(0);
            for (const href of links) {
                expect(href).toMatch(new RegExp(`/${JOURNAL}/fr_CA(?:[/?#]|$)`));
            }
        }

        // The Journal Manager, on no Participants panel, holds neither email
        // (bounded by the first Section Editor's copies of both).
        await pkpMail.expectNone({
            to: MANAGER_MAIL,
            subject: 'Review complete',
            contains: tag,
            afterControl: {to: EDITOR_MAIL, subject: 'Review complete', contains: tag},
        });
        await pkpMail.expectNone({
            to: MANAGER_MAIL,
            subject: 'terminée',
            contains: tag,
            afterControl: {to: EDITOR_MAIL, subject: 'terminée', contains: tag},
        });

        // Control: "View" on the first Reviewer's row opens the wizard on
        // "4. Completion".
        await list.goto('completed');
        await list.openWizard(list.row(tag), 'View');
        await wizard.expectCompleted();
    });

    test('S7: nothing stops an empty review', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s7', testInfo);
        const {submissionId} = await seedInReview(ojsApi, tag, {
            reviewers: [{username: REVIEWER, status: 'accepted'}],
        });
        const secondTag = makeTag('s7b', testInfo);
        const {submissionId: secondId, title: secondTitle} = await seedInReview(ojsApi, secondTag, {
            reviewers: [{username: REVIEWER, status: 'accepted'}],
        });
        const fileName = `reviewer-${secondTag}.txt`;
        const halfWayFile = `halfway-${secondTag}.txt`;

        const page = await (await asUser(REVIEWER)).newPage();
        const wizard = new ReviewWizardPage(page, JOURNAL);
        await wizard.goto(submissionId);
        await walkToStep3(wizard);

        // The confirmation comes at once, with no field marked; after "OK"
        // the only check is the recommendation.
        await wizard.pressSubmitReview();
        await expect(wizard.recommendationError).toHaveCount(0);
        await wizard.answerSubmitConfirm('OK');
        await expect(wizard.recommendationError).toHaveText('This field is required.', {timeout: 30_000});
        await wizard.expectStep(3);

        // On the same page, a recommendation: the mark stays beside it, and
        // the empty review goes through (A7 is only the journal's sentence).
        await wizard.chooseRecommendation('Decline Submission');
        await wizard.pressSubmitReview();
        await expect(wizard.recommendationSelect.locator('option:checked')).toHaveText('Decline Submission');
        await expect(wizard.recommendationError).toHaveText(REQUIRED);
        await expect(wizard.recommendationError).toBeVisible();
        await wizard.answerSubmitConfirm('OK');
        await wizard.expectCompleted();
        await pkpMail.find({to: EDITOR_MAIL, subject: 'Review complete', contains: tag});

        // The editor's row on the first submission.
        const editorPage = await (await asUser(EDITOR)).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        const firstRow = workflow.panelRow('Reviewers', REVIEWER_NAME);
        await expect(statusTitle(firstRow)).toHaveText('Review Submitted', {timeout: 30_000});
        await expect(firstRow).toContainText(/Recommendation:\s*Decline Submission/);

        // "Upload File" on the second request: the three-step wizard with no
        // file-type question; the file lists with "Edit" and "Delete" in place
        // of "No Files".
        await wizard.goto(secondId);
        await walkToStep3(wizard);
        await wizard.expectReviewerFilesSettled();
        await expect(wizard.noReviewerFiles).toBeVisible();
        const upload = await wizard.openReviewerUploadWizard();
        for (const name of ['1. Upload File', '2. Review Details', '3. Confirm']) {
            await expect(upload.getByRole('tab', {name})).toBeVisible();
        }
        await expect(upload.locator('input[type="file"]')).toBeAttached();
        await expect(wizard.uploadGenreSelect(upload)).toHaveCount(0);
        await wizard.finishReviewerUpload(upload, fileName);
        await expect(wizard.noReviewerFiles).toBeHidden();
        const fileRow = wizard.reviewerFileRow(fileName);
        const actions = await wizard.reviewerFileActions(fileRow);
        await expect(actions.getByRole('link', {name: 'Edit', exact: true})).toBeVisible();
        await expect(actions.getByRole('link', {name: 'Delete', exact: true})).toBeVisible();

        // The upload left half-way, a second file attached on "1. Upload
        // File": "Cancel" takes it back (read after a reload); "Close" asks
        // nothing and the list on screen still shows the first file alone.
        const asked = recordBrowserDialogs(page);
        const cancelledUpload = await wizard.openReviewerUploadWizard();
        await wizard.attachReviewerFile(cancelledUpload, halfWayFile);
        await wizard.leaveReviewerUpload(cancelledUpload, 'Cancel');
        await wizard.goto(secondId, {step: 3});
        await wizard.expectStep(3);
        await wizard.expectReviewerFilesSettled();
        await expect(wizard.reviewerFileRows()).toHaveText([new RegExp(fileName)]);
        const closedUpload = await wizard.openReviewerUploadWizard();
        await wizard.attachReviewerFile(closedUpload, halfWayFile);
        await wizard.leaveReviewerUpload(closedUpload, 'Close');
        expect(asked.messages, 'neither way out asks').toEqual([]);
        asked.stop();
        await expect(wizard.reviewerFileRows()).toHaveText([new RegExp(fileName)]);

        // The file is there all the same: in the editor's "Review Details",
        // and on the reviewer's list after a reload, above the first.
        await workflow.gotoEditorial(secondId);
        const editorRow = workflow.panelRow('Reviewers', REVIEWER_NAME);
        const meanwhile = await openReviewDetailsFromMenu(editorPage, editorRow);
        await expectReviewWindow(meanwhile, `Review Details: ${secondTitle}`, [halfWayFile, fileName]);
        await closeReviewWindow(editorPage, meanwhile);
        await page.reload();
        await wizard.expectStep(3);
        await wizard.expectReviewerFilesSettled();
        await expect(wizard.reviewerFileRows()).toHaveText([new RegExp(halfWayFile), new RegExp(fileName)]);

        // Files and no text: the submit goes through the same way.
        await wizard.chooseRecommendation('Decline Submission');
        await wizard.submitReview();
        await wizard.expectCompleted();
        await pkpMail.find({to: EDITOR_MAIL, subject: 'Review complete', contains: secondTag});

        // The editor's "Read Review" lists both files under "Reviewer Files".
        await workflow.gotoEditorial(secondId);
        const details = await openReadReview(editorPage, editorRow);
        await expectReviewWindow(details, `Review: ${secondTitle}`, [halfWayFile, fileName]);
        await closeReviewWindow(editorPage, details);

        // Control: the editor's own "Upload Review File" wizard asks for the
        // file type, unlike the reviewer's.
        await editorPage.getByRole('button', {name: 'Upload/Select Files', exact: true}).click();
        const filesWindow = editorPage.getByRole('dialog').filter({hasText: /Current Review Files For Round/});
        await filesWindow.getByRole('link', {name: 'Upload Review File'}).click();
        const editorUpload = uploadWizardDialog(editorPage);
        await expect(editorUpload.getByRole('tab', {name: '1. Upload File'})).toBeVisible({timeout: 30_000});
        await expect(wizard.uploadGenreSelect(editorUpload)).toBeVisible({timeout: 30_000});
    });

    test('S8: a review form instead of free text', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const reviewer = `rev${tag}`;
        const author = `au${tag}`;
        const formTitle = `Form ${tag}`;
        const formDescription = `Answer the four questions for ${tag}.`;
        const radioQuestion = `Is the method sound for ${tag}?`;
        const textQuestion = `What is unclear for ${tag}?`;
        const checkQuestion = `Which parts need work for ${tag}?`;
        const dropQuestion = `Which field for ${tag}?`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: author, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer']},
            ],
            reviewForms: [{
                title: formTitle,
                description: formDescription,
                elements: [
                    {question: radioQuestion, type: 'radiobuttons', required: true, options: ['Yes', 'No']},
                    {question: textQuestion, type: 'textfield'},
                    {question: checkQuestion, type: 'checkboxes', options: ['Figures', 'Tables']},
                    {question: dropQuestion, type: 'dropdownbox', options: ['Biology', 'Physics']},
                ],
            }],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            reviewers: [{username: reviewer, status: 'accepted', reviewForm: formTitle}],
        });

        const page = await (await asUser(reviewer)).newPage();
        const wizard = new ReviewWizardPage(page, tag);
        await wizard.goto(submissionId);
        await walkToStep3(wizard);

        // The form's title, description and four questions replace the boxes.
        const form = wizard.step3Form;
        await expect(form.getByRole('heading', {name: formTitle})).toBeVisible();
        await expect(form).toContainText(formDescription);
        await expect(form).toContainText(`${radioQuestion}*`);
        await expect(wizard.formRadio('Yes')).toBeVisible();
        await expect(wizard.formRadio('No')).toBeVisible();
        await expect(form).toContainText(textQuestion);
        await expect(wizard.formTextField).toBeVisible();
        await expect(form).toContainText(checkQuestion);
        await expect(wizard.formCheckbox('Figures')).toBeVisible();
        await expect(wizard.formCheckbox('Tables')).toBeVisible();
        await expect(form).toContainText(dropQuestion);
        await expect(wizard.formDropdown).toBeVisible();
        expect(await wizard.formDropdown.locator('option').allInnerTexts()).toEqual(
            expect.arrayContaining(['Biology', 'Physics'])
        );
        await expect(form).not.toContainText(`${textQuestion}*`);

        // Control: neither free-text box is on the step.
        await expect(page.locator('iframe[id^="comments"]')).toHaveCount(0);
        await expect(form).not.toContainText('For author and editor');
        await expect(form).not.toContainText('For editor');

        // The radio group's fieldset, and the field-error marks on the step.
        const radioGroup = form.locator('fieldset[id^="reviewFormResponses"]')
            .filter({has: page.getByRole('radio', {name: 'Yes', exact: true})});
        const fieldErrors = form.locator('label.error').filter({hasText: 'This field is required.'});
        await expect(radioGroup).toHaveCount(1);
        await expect(fieldErrors).toHaveCount(0);

        // Unanswered: the confirmation, then the message box under the buttons.
        await wizard.chooseRecommendation('Accept Submission');
        await wizard.submitReview();
        await expect(wizard.messageBox).toBeVisible({timeout: 30_000});
        await expect(wizard.messageBox).toContainText('Please fill in required fields.');
        await expect(wizard.messageBox).toContainText(
            'Some required fields are not filled in. Please complete them before submitting your review.'
        );
        await wizard.expectStep(3);
        await expect(wizard.formRadio('Yes')).not.toBeChecked();
        await expect(wizard.formRadio('No')).not.toBeChecked();

        // The unanswered radio group: the page stays at the buttons (the box
        // in the window, the group's mark out of it); scrolled up to the
        // group, "This field is required." shows under it, inside its
        // fieldset, and it is the step's only such mark ("Accept
        // Submission" is chosen, so "Recommendation" has none).
        const radioError = radioGroup.locator('label.error');
        await expect(radioError).toHaveText('This field is required.');
        await expect(fieldErrors).toHaveCount(1);
        await expect(wizard.messageBox).toBeInViewport();
        await expect(radioError).not.toBeInViewport();
        await radioGroup.scrollIntoViewIfNeeded();
        await expect(radioError).toBeVisible();
        await expect(radioError).toBeInViewport();
        const markBox = await radioError.boundingBox();
        const lastOption = await radioGroup.getByRole('radio', {name: 'No', exact: true}).boundingBox();
        expect(markBox && lastOption && markBox.y >= lastOption.y + lastOption.height).toBe(true);
        await expect(wizard.recommendationError).toHaveCount(0);

        // "Save for Later" keeps the three answers whether or not the
        // required question is answered.
        const answer = `Two figures are unlabeled. ${tag}`;
        await wizard.formTextField.fill(answer);
        await wizard.formCheckbox('Figures').check();
        await wizard.formDropdown.selectOption({label: 'Biology'});
        await wizard.saveForLater();
        await wizard.goto(submissionId, {step: 3});
        await expect(wizard.formTextField).toHaveValue(answer);
        await expect(wizard.formCheckbox('Figures')).toBeChecked();
        await expect(wizard.formCheckbox('Tables')).not.toBeChecked();
        await expect(wizard.formDropdown.locator('option:checked')).toHaveText('Biology');
        await expect(wizard.formRadio('Yes')).not.toBeChecked();
        await expect(wizard.formRadio('No')).not.toBeChecked();

        // Leaving with a change: another step's tab asks the browser's
        // question; "Cancel" keeps step 3 with the text as typed.
        const changed = 'Three figures are unlabeled.';
        await wizard.formTextField.fill(changed);
        let question = null;
        page.once('dialog', async (d) => {
            question = d.message();
            await d.dismiss();
        });
        await wizard.tab(2).click();
        await expect.poll(() => question).toBe(LEAVE_QUESTION);
        await wizard.expectStep(3);
        await expect(wizard.formTextField).toHaveValue(changed);

        // Answered, the submit goes through.
        await wizard.formRadio('Yes').check();
        await wizard.chooseRecommendation('Accept Submission');
        await wizard.submitReview();
        await wizard.expectCompleted();

        // The form after the submit: the text box shows its answer and takes
        // no typing; the other three show theirs and are disabled.
        await wizard.selectStep(3);
        await expect(wizard.formTextField).toHaveValue(changed);
        await expect(wizard.formTextField).not.toBeEditable();
        await wizard.formTextField.click();
        await page.keyboard.type('x');
        await expect(wizard.formTextField).toHaveValue(changed);
        await expect(wizard.formRadio('Yes')).toBeChecked();
        await expect(wizard.formCheckbox('Figures')).toBeChecked();
        await expect(wizard.formCheckbox('Tables')).not.toBeChecked();
        await expect(wizard.formDropdown.locator('option:checked')).toHaveText('Biology');
        for (const control of [
            wizard.formRadio('Yes'),
            wizard.formRadio('No'),
            wizard.formCheckbox('Figures'),
            wizard.formCheckbox('Tables'),
            wizard.formDropdown,
        ]) {
            await expect(control).toBeDisabled();
        }
    });

    test('S9: restricted file access', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const manager = `mgr${tag}`;
        const reviewer = `rev${tag}`;
        const anonReviewer = `anon${tag}`;
        const outsideEditor = `ed${tag}`;
        const author = `au${tag}`;
        const authorFamily = `Author${tag}`;
        const AGENCY = 'Agency Alpha';
        await ojsApi.createContext({
            tag,
            review: {restrictReviewerFileAccess: true, defaultReviewMode: 'open'},
            metadata: {agencies: 'request'},
            users: [
                {username: manager, roles: ['manager']},
                {username: outsideEditor, roles: ['editor']},
                {username: author, roles: ['author'], givenName: 'Open', familyName: authorFamily},
                {username: reviewer, roles: ['externalReviewer'], givenName: 'Restricted', familyName: `Reviewer${tag}`},
                {username: anonReviewer, roles: ['externalReviewer'], givenName: 'Hidden', familyName: `Reviewer${tag}`},
            ],
        });
        const {submissionId, title} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            rounds: [{
                reviewers: [
                    {username: reviewer, status: 'invited'},
                    {username: anonReviewer, status: 'invited'},
                ],
                files: [ROUND_FILE],
            }],
            extra: {supportingAgencies: [AGENCY]},
        });

        // Manager: "Date (Short)" set to day.month.year on Settings › Website
        // › Setup › "Date & Time", and the second reviewer's review type set
        // to "Anonymous Reviewer/Anonymous Author" in the row's "Edit" window
        // (neither is a seed key, footnote s).
        const managerPage = await (await asUser(manager)).newPage();
        const website = new WebsiteSettings(managerPage, tag);
        await website.goto();
        const dates = await website.open('dateTime');
        await dates.group('dateFormatShort').locator('input[value="d.m.Y"]').check();
        await dates.save();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const anonRow = workflow.panelRow('Reviewers', 'Hidden');
        await expect(anonRow).toBeVisible({timeout: 30_000});
        const editModal = await openEditReview(managerPage, anonRow);
        await reviewTypeRadio(editModal, 'Anonymous Reviewer/Anonymous Author').check();
        await saveEditReview(managerPage, editModal);

        // Reviewer: no "Review Files" list on step 1 (control: the rest of
        // the step is there); "Open".
        const page = await (await asUser(reviewer)).newPage();
        const wizard = new ReviewWizardPage(page, tag);
        await wizard.goto(submissionId);
        await expect(page.locator('#reviewStep1Form')).toContainText('Review Schedule');
        await expect(wizard.reviewFilesGrid(1)).toHaveCount(0);
        await expect(page.locator('#reviewStep1Form')).not.toContainText('Review Files');
        expect(await wizard.step1Value('Review Type')).toBe('Open');

        // "View All Submission Details" on an "Open" review: the authors and
        // the supporting agency, with the title and the abstract.
        const details = await wizard.openSubmissionDetails();
        await expect(details).toContainText(title);
        await expect(details).toContainText(`Seeded abstract for ${tag}.`);
        await expect(details).toContainText(authorFamily);
        await expect(details).toContainText(AGENCY);
        await details.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(details).toBeHidden({timeout: 30_000});

        // After accepting, step 3 lists the file and it downloads.
        await wizard.accept();
        await wizard.continueToStep3();
        await wizard.expectReviewFilesSettled(3);
        await expect(wizard.reviewFileLink(3, FIXTURE_PDF_NAME)).toBeVisible();
        const fileHref = await wizard.reviewFileLink(3, FIXTURE_PDF_NAME).getAttribute('href');
        const download = await wizard.downloadReviewFile(3, FIXTURE_PDF_NAME);
        expect(download.suggestedFilename()).toMatch(/\.pdf$/);

        // An Editor of the journal, not assigned to the submission: the
        // address of the same link downloads the file.
        const outsidePage = await (await asUser(outsideEditor)).newPage();
        const got = await downloadByAddress(outsidePage, fileHref);
        expect(got.suggestedFilename()).toMatch(/\.pdf$/);

        // "Filters" on a bare journal offers "Issues" and "Days since last
        // activity", and no "Section" or "Categories".
        const list = new ReviewerAssignmentsPage(page, tag);
        await list.goto('actionRequired');
        const filters = await list.openFilters();
        await expect(filters).toContainText('Days since last activity');
        await expect(filters).toContainText('Issues');
        await expect(filters.getByRole('button', {name: 'Clear Filters', exact: true})).toBeVisible();
        await expect(filters.getByRole('button', {name: 'Apply Filters', exact: true})).toBeVisible();
        for (const text of ['Section', 'Categories']) {
            await expect(filters).not.toContainText(text);
        }
        await list.closeFilters(filters);

        // The second Reviewer's list row writes the date in the journal's own
        // format, day.month.year.
        const anonPage = await (await asUser(anonReviewer)).newPage();
        const anonList = new ReviewerAssignmentsPage(anonPage, tag);
        await anonList.goto('actionRequired');
        await expect(anonList.row(tag)).toContainText(
            /Please accept or decline this request by \d{2}\.\d{2}\.\d{4}(?!\d)/
        );

        // The same window on an anonymous review: the second Reviewer's step
        // 1 reads "Anonymous Reviewer/Anonymous Author"; the window shows the
        // title and the abstract (the settled read's positive control) and
        // neither the authors nor the agency.
        const anonWizard = new ReviewWizardPage(anonPage, tag);
        await anonWizard.goto(submissionId);
        await anonWizard.expectStep(1);
        expect(await anonWizard.step1Value('Review Type')).toBe('Anonymous Reviewer/Anonymous Author');
        const anonDetails = await anonWizard.openSubmissionDetails();
        await expect(anonDetails).toContainText(title);
        await expect(anonDetails).toContainText(`Seeded abstract for ${tag}.`);
        await expect(anonDetails).not.toContainText(authorFamily);
        await expect(anonDetails).not.toContainText(AGENCY);
        await anonDetails.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(anonDetails).toBeHidden({timeout: 30_000});
        // Control for the setting's "off" end: S3 (an unanswered request's
        // step 1 shows "Review Files") and S2 (an anonymous request's window
        // names no authors).
    });

    test('S10: one-click access', async ({asUser, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s10', testInfo);
        const manager = `mgr${tag}`;
        const reviewer = `rev${tag}`;
        const reviewerName = `Oneclick Reviewer${tag}`;
        const author = `au${tag}`;
        const contactEmail = `${tag}contact@mail.test`;
        await ojsApi.createContext({
            tag,
            context: {contactName: `Contact ${tag}`, contactEmail},
            review: {reviewerAccessKeysEnabled: true},
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer'], givenName: 'Oneclick', familyName: `Reviewer${tag}`},
            ],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            rounds: [{reviewers: [], files: [ROUND_FILE]}],
        });

        // The request email comes only from the editor's "Add Reviewer" window.
        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const modal = await openAddReviewerModal(managerPage);
        await selectReviewer(managerPage, modal, reviewerName);
        await modal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(modal).toHaveCount(0, {timeout: 30_000});
        const request = await pkpMail.find({to: `${reviewer}@mail.test`, subject: 'Invitation to review'});
        const html = (await pkpMail.fullMessage(request.ID)).HTML;
        const link = linkMatching(html, /invitation\/accept/);
        expect(link).not.toBeNull();

        // The request link is opened before anything else reaches this
        // reviewer (a later one-click email kills it: A9, asserted neither way).
        const first = await anonymousContext(browser, baseURL);
        const second = await anonymousContext(browser, baseURL);
        const third = await anonymousContext(browser, baseURL);
        const fourth = await anonymousContext(browser, baseURL);
        const switchedOff = await anonymousContext(browser, baseURL);
        const switchedOn = await anonymousContext(browser, baseURL);
        try {
            // Signed out, the link signs the reviewer in and lands on step 1.
            const page1 = await first.newPage();
            await page1.goto(link);
            await page1.waitForURL(/\/reviewer\/submission/, {waitUntil: 'commit'});
            const wizard1 = new ReviewWizardPage(page1, tag);
            await wizard1.expectOpen();
            await wizard1.expectStep(1);
            await expect(page1.locator('header, [role="banner"]').getByRole('button', {name: new RegExp(reviewer)})).toBeVisible();

            // A second signed-out open lands on the wizard again; so does a
            // third open in the first browser, still signed in as the reviewer.
            const page2 = await second.newPage();
            await page2.goto(link);
            await page2.waitForURL(/\/reviewer\/submission/, {waitUntil: 'commit'});
            const wizard2 = new ReviewWizardPage(page2, tag);
            await wizard2.expectOpen();
            await wizard2.expectStep(1);
            await page1.goto(link);
            await page1.waitForURL(/\/reviewer\/submission/, {waitUntil: 'commit'});
            await wizard1.expectOpen();
            await wizard1.expectStep(1);

            // Signed in as somebody else, the link asks to sign out first;
            // "Sign out and continue" lands on step 1 as the reviewer.
            const authorPage = await (await asUser(author)).newPage();
            await authorPage.goto(link);
            await expect(authorPage.getByRole('heading', {name: 'You are signed in as a different user', exact: true})).toBeVisible();
            await expect(authorPage.getByRole('button', {name: new RegExp(author)})).toBeVisible();
            await authorPage.getByRole('link', {name: 'Sign out and continue', exact: true}).click();
            await authorPage.waitForURL(/\/reviewer\/submission/, {waitUntil: 'commit'});
            const switchedWizard = new ReviewWizardPage(authorPage, tag);
            await switchedWizard.expectOpen();
            await switchedWizard.expectStep(1);
            await expect(authorPage.locator('header, [role="banner"]').getByRole('button', {name: new RegExp(reviewer)})).toBeVisible();

            // The setting switched off, and on again: signed out, the link
            // shows a bare "404 Not Found" in between, then the wizard again.
            const settingsPage = await (await asUser(manager)).newPage();
            const settings = new ReviewSettingsPage(settingsPage, tag);
            const oneClickBox = settings.setup.checkbox('Include a secure link in the email invitation to reviewers.');
            await settings.goto('Setup');
            await expect(oneClickBox).toBeChecked();
            await oneClickBox.uncheck();
            await settings.setup.save();
            const offPage = await switchedOff.newPage();
            const refused = await offPage.goto(link);
            expect(refused?.status()).toBe(404);
            await expect(offPage.locator('body')).toHaveText(/^\s*404 Not Found\s*$/);
            await settings.reloadAndOpen('Setup');
            await expect(oneClickBox).not.toBeChecked();
            await oneClickBox.check();
            await settings.setup.save();
            const onPage = await switchedOn.newPage();
            await onPage.goto(link);
            await onPage.waitForURL(/\/reviewer\/submission/, {waitUntil: 'commit'});
            const onWizard = new ReviewWizardPage(onPage, tag);
            await onWizard.expectOpen();
            await onWizard.expectStep(1);

            // Other settings changed after the request: "Restrict File Access"
            // reaches it (step 1's "Review Files" list goes), "Default Review
            // Mode" does not (its "Review Type" stays).
            await wizard1.goto(submissionId);
            await wizard1.expectReviewFilesSettled(1);
            await expect(wizard1.reviewFileLink(1, FIXTURE_PDF_NAME)).toBeVisible();
            expect(await wizard1.step1Value('Review Type')).toBe('Anonymous Reviewer/Anonymous Author');
            await settings.reloadAndOpen('Setup');
            await settings.setup
                .checkbox('Reviewers will not be given access to the submission file until they have agreed to review it.')
                .check();
            await settings.setup.modeRadio('Open').check();
            await settings.setup.save();
            await page1.reload();
            await wizard1.expectStep(1);
            await expect(page1.locator('#reviewStep1Form')).toContainText('Review Schedule');
            await expect(wizard1.reviewFilesGrid(1)).toHaveCount(0);
            expect(await wizard1.step1Value('Review Type')).toBe('Anonymous Reviewer/Anonymous Author');

            // Response due today: the manager sets the response date to today
            // in the row's "Edit" window, the review date left on its later
            // day; the list row still asks for an answer by today's date.
            const row = workflow.panelRow('Reviewers', 'Oneclick');
            const today = daysFromNow(0);
            await setDueDate(managerPage, workflow, row, 'responseDueDate', today);
            const list = new ReviewerAssignmentsPage(page1, tag);
            await list.goto('actionRequired');
            await expect(list.row(tag)).toContainText(`Please accept or decline this request by ${isoDate(today)}`);
            await expect(list.row(tag)).not.toContainText(RESPONSE_OVERDUE);
            await expect(list.rowAction(list.row(tag), 'Respond to request')).toBeVisible();

            // Response overdue: the response date set to yesterday's the same way.
            await setDueDate(managerPage, workflow, row, 'responseDueDate', daysFromNow(-1));
            await list.goto('actionRequired');
            await expect(list.row(tag)).toContainText(RESPONSE_OVERDUE);
            await expect(list.rowAction(list.row(tag), 'Respond to request')).toBeVisible();

            // A reminder's link: the row's "Send Reminder"; the reminder
            // carries a link of its own, which lands on the wizard signed out.
            await managerPage.reload();
            await workflow.expectOpen();
            const reminderModal = await openSendReminder(managerPage, row);
            await expect(reminderModal.locator('.tox-tinymce')).toHaveCount(1, {timeout: 30_000});
            await submitSendReminder(managerPage, reminderModal);
            const reminder = await pkpMail.find({
                to: `${reviewer}@mail.test`,
                subject: 'A reminder to please complete your review',
            });
            const reminderLink = linkMatching((await pkpMail.fullMessage(reminder.ID)).HTML, /invitation\/accept/);
            expect(reminderLink).not.toBeNull();
            expect(reminderLink).not.toBe(link);
            const page3 = await third.newPage();
            await page3.goto(reminderLink);
            await page3.waitForURL(/\/reviewer\/submission/, {waitUntil: 'commit'});
            const wizard3 = new ReviewWizardPage(page3, tag);
            await wizard3.expectOpen();
            await wizard3.expectStep(1);

            // The request email's link, in that same browser, no longer lands
            // on the wizard (the page it shows instead is A9, not judged).
            await page3.goto(link);
            await expect(page3).not.toHaveURL(/\/reviewer\/submission/);
            await expect(page3.getByRole('heading', {name: /^Review: /, level: 1})).toHaveCount(0);
            await wizard3.goto(submissionId);

            // The acceptance goes to the principal contact, nobody being
            // assigned to the submission.
            await wizard3.accept();
            await pkpMail.find({to: contactEmail, subject: 'Review accepted'});

            // Review overdue: the review date moved into the past the same way.
            await setDueDate(managerPage, workflow, row, 'reviewDueDate', daysFromNow(-1));
            await list.goto('actionRequired');
            await expect(list.row(tag)).toContainText(REVIEW_OVERDUE);
            await expect(list.rowAction(list.row(tag), 'Finish review')).toBeVisible();

            // The submit, then the reminder's link once more: "Invitation
            // Unavailable".
            await wizard3.goto(submissionId);
            await wizard3.selectStep(1);
            await wizard3.saveAndContinueButton.click();
            await wizard3.expectStep(2);
            await wizard3.continueToStep3();
            await wizard3.typeComments(`Sound method, thin data. ${tag}`);
            await wizard3.chooseRecommendation('Accept Submission');
            await wizard3.submitReview();
            await wizard3.expectCompleted();
            const page4 = await fourth.newPage();
            await page4.goto(reminderLink);
            await expect(page4.getByText('Invitation Unavailable')).toBeVisible({timeout: 30_000});
        } finally {
            await Promise.all([first, second, third, fourth, switchedOff, switchedOn].map((context) => context.close()));
        }

        // Control: on the seeded journal (the setting off) the request's link
        // is the plain wizard address, which asks for sign-in first.
        const controlTag = makeTag('s10b', testInfo);
        const {submissionId: controlId} = await seedInReview(ojsApi, controlTag);
        const editorPage = await (await asUser(EDITOR)).newPage();
        const controlWorkflow = new WorkflowPage(editorPage, JOURNAL);
        await controlWorkflow.gotoEditorial(controlId);
        await addReviewer(editorPage, REVIEWER_NAME);
        const controlMail = await pkpMail.find({to: REVIEWER_MAIL, subject: 'Invitation to review', contains: controlTag});
        const controlHtml = (await pkpMail.fullMessage(controlMail.ID)).HTML;
        const plainLink = linkMatching(controlHtml, /reviewer\/submission/);
        expect(plainLink).not.toBeNull();
        expect(plainLink).not.toMatch(/invitation\/accept/);
        const control = await anonymousContext(browser, baseURL);
        try {
            const page = await control.newPage();
            await page.goto(plainLink);
            const login = new LoginPage(page);
            await expect(login.usernameInput).toBeVisible({timeout: 30_000});
            await login.signIn(REVIEWER, getPassword(REVIEWER));
            await page.waitForURL(/\/reviewer\/submission/, {waitUntil: 'commit'});
            await new ReviewWizardPage(page, JOURNAL).expectOpen();
        } finally {
            await control.close();
        }
    });

    test('S11: read an earlier round\'s review', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s11', testInfo);
        const roundOneText = `Sound method, thin data. ${tag}`;
        const fileName = `reviewer-${tag}.txt`;
        const {submissionId, title} = await seedInReview(ojsApi, tag, {
            reviewers: [{username: REVIEWER, status: 'accepted'}],
            extra: {keywords: ['alpha', 'beta']},
        });
        // Round 1 accepted but never finished; round 2 asks Julia again.
        const unfinishedTag = makeTag('s11b', testInfo);
        const {submissionId: unfinishedId} = await seedInReview(ojsApi, unfinishedTag, {
            rounds: [
                {reviewers: [{username: REVIEWER, status: 'accepted'}]},
                {reviewers: [{username: REVIEWER, status: 'invited'}]},
            ],
        });
        // Paul's round-1 request, declined on screen, and an empty round 2.
        const declinedTag = makeTag('s11c', testInfo);
        const reason = `No time this month ${declinedTag}`;
        const {submissionId: declinedId} = await seedInReview(ojsApi, declinedTag, {
            rounds: [{reviewers: [{username: SECOND_REVIEWER, status: 'invited'}]}, {reviewers: []}],
        });

        // Julia submits round 1 with "Revisions Required", one file and
        // nothing in "For editor"; the editor opens round 2 and asks her again.
        const page = await (await asUser(REVIEWER)).newPage();
        const wizard = new ReviewWizardPage(page, JOURNAL);
        await wizard.goto(submissionId);
        await walkToStep3(wizard);
        await wizard.typeComments(roundOneText);
        await wizard.expectReviewerFilesSettled();
        await wizard.uploadReviewerFile(fileName);
        await wizard.chooseRecommendation('Revisions Required');
        await wizard.submitReview();
        await wizard.expectCompleted();
        const editorPage = await (await asUser(EDITOR)).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        await createNewReviewRound(editorPage, workflow, 2);
        await addReviewer(editorPage, REVIEWER_NAME);

        // The list: one row, for round 2, and none under "Completed".
        const list = new ReviewerAssignmentsPage(page, JOURNAL);
        await list.expectInViews(tag, ['actionRequired', 'all']);
        await list.goto('actionRequired');
        await expect(list.row(tag)).toContainText(/Please accept or decline this request by \d{4}-\d{2}-\d{2}/);
        await expect(list.rowAction(list.row(tag), 'Respond to request')).toBeVisible();

        // "Previous Reviews" and the submitted round's window.
        await wizard.goto(submissionId);
        await expect(wizard.previousReviewLine(1)).toHaveText(/Round 1 Review Submitted on \d{4}-\d{2}-\d{2}/);
        const history = await wizard.openRoundHistory(1);
        await expect(history).toContainText('Round 1 Review submitted by you for');
        await expect(history).toContainText(title);
        for (const text of [
            'Recommendation',
            'Revisions Required',
            'Reviewer Comments',
            'For editors and authors',
            'Comment 1:',
            roundOneText,
            'Attachments',
            fileName,
            'Article Metadata',
            'Abstract',
            `Seeded abstract for ${tag}.`,
            'Keywords',
            'alpha',
            'beta',
            'Type',
            'Articles',
            'General Information',
            "Editor's Request",
            'Response Due Date',
            'Review Accepted On',
            'Review Due Date',
            'Review Submitted On',
        ]) {
            await expect(history).toContainText(text);
        }
        await expect(history).not.toContainText('For editors only');
        await wizard.closeRoundHistory(history);

        // Control: no line names round 2, the round the wizard is open on.
        await expect(wizard.previousReviewLines()).toHaveCount(1);
        await expect(wizard.previousReviewLine(2)).toHaveCount(0);

        // An unfinished round: its line (the missing date is A2), and its
        // window reads "The review was not completed." alone.
        await wizard.goto(unfinishedId);
        await expect(wizard.previousReviewLine(1)).toContainText('Round 1 Review Submitted on');
        const unfinished = await wizard.openRoundHistory(1);
        await expect(unfinished).toContainText('The review was not completed.');
        await expect(unfinished).not.toContainText('Reviewer Comments');
        await expect(unfinished).not.toContainText('Recommendation');
        await expect(unfinished).toContainText('General Information');
        await expect(unfinished).toContainText('Review Accepted On');
        await expect(unfinished).not.toContainText('Review Submitted On');
        await wizard.closeRoundHistory(unfinished);
        await expect(wizard.previousReviewLine(2)).toHaveCount(0);

        // A declined round: Paul declines round 1 on screen with a typed
        // reason, the editor asks him again on round 2.
        const paulPage = await (await asUser(SECOND_REVIEWER)).newPage();
        const paulWizard = new ReviewWizardPage(paulPage, JOURNAL);
        await paulWizard.goto(declinedId);
        await paulWizard.decline({appendText: reason});
        await workflow.gotoEditorial(declinedId);
        await workflow.selectRound(2);
        await addReviewer(editorPage, SECOND_REVIEWER_NAME);
        await paulWizard.goto(declinedId);
        await expect(paulWizard.previousReviewLine(1)).toHaveText(/Round 1 Review Submitted on \d{4}-\d{2}-\d{2}/);
        const declined = await paulWizard.openRoundHistory(1);
        await expect(declined).toContainText('Declined Date');
        await expect(declined).toContainText('Decline reason sent by email');
        await expect(declined).toContainText('Unable to Review');
        await expect(declined).toContainText(reason);
        await expect(declined).toContainText('General Information');
        await expect(declined).toContainText("Editor's Request");
        await expect(declined).toContainText('Response Due Date');
        for (const text of ['Review Accepted On', 'Review Due Date', 'Review Submitted On']) {
            await expect(declined).not.toContainText(text);
        }
        await paulWizard.closeRoundHistory(declined);
        await expect(paulWizard.previousReviewLine(2)).toHaveCount(0);

        // Round 2 declined after round 1 was submitted: the row reads so,
        // under "Declined" alone, and the wizard is closed to the reviewer,
        // the round-1 review with it.
        await wizard.goto(submissionId);
        await wizard.expectStep(1);
        await wizard.decline();
        await list.expectInViews(tag, ['declined']);
        await list.goto('declined');
        await expect(list.row(tag)).toContainText(/Request declined on \d{4}-\d{2}-\d{2}/);
        await expect(list.rowActions(list.row(tag))).toHaveCount(0);
        await page.goto(wizard.url(submissionId));
        await expect(page.getByText(NOT_ASSIGNED)).toBeVisible({timeout: 30_000});
        await expect(page.getByText('Previous Reviews')).toHaveCount(0);
    });

    test('S12: a submitted review can no longer be saved', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const {submissionId, title} = await seedInReview(ojsApi, tag, {
            reviewers: [{username: REVIEWER, status: 'accepted'}],
        });
        const controlTag = makeTag('s12b', testInfo);
        const {submissionId: controlId} = await seedInReview(ojsApi, controlTag, {
            reviewers: [{username: REVIEWER, status: 'accepted'}],
        });
        const fileName = `reviewer-${tag}.txt`;
        const submittedText = `Submitted text ${tag}`;
        const lateText = `Late addition ${tag}`;

        // A submitted review carrying one reviewer file.
        const page = await (await asUser(REVIEWER)).newPage();
        const wizard = new ReviewWizardPage(page, JOURNAL);
        await wizard.goto(submissionId);
        await walkToStep3(wizard);
        await wizard.typeComments(submittedText);
        await wizard.expectReviewerFilesSettled();
        await wizard.uploadReviewerFile(fileName);
        await wizard.chooseRecommendation('Accept Submission');
        await wizard.submitReview();
        await wizard.expectCompleted();

        // From "View": every tab opens; steps 1 and 2 are disabled.
        const list = new ReviewerAssignmentsPage(page, JOURNAL);
        await list.goto('completed');
        await list.openWizard(list.row(tag), 'View');
        await wizard.expectCompleted();
        for (const step of [1, 2, 3, 4]) {
            await wizard.expectTabEnabled(step);
        }
        await wizard.goto(submissionId, {step: 1});
        await wizard.expectStep(1);
        await expect(wizard.saveAndContinueButton).toBeDisabled();
        await wizard.goto(submissionId, {step: 2});
        await wizard.expectStep(2);
        await expect(wizard.continueToStep3Button).toBeDisabled();

        // Step 3: both buttons disabled; the box takes typing that nothing
        // keeps; no "Upload File", the file's row offers "Edit" but no "Delete".
        await wizard.goto(submissionId, {step: 3});
        await wizard.expectStep(3);
        await expect(wizard.submitReviewButton).toBeDisabled();
        await expect(wizard.saveForLaterButton).toBeDisabled();
        await expect(wizard.commentsBody).toContainText(submittedText);
        await wizard.typeComments(lateText);
        await expect(wizard.commentsBody).toContainText(lateText);
        await wizard.goto(submissionId, {step: 3});
        await wizard.expectStep(3);
        await expect(wizard.commentsBody).toContainText(submittedText);
        await expect(wizard.commentsBody).not.toContainText(lateText);
        await wizard.expectReviewerFilesSettled();
        await expect(wizard.uploadFileLink).toHaveCount(0);
        const actions = await wizard.reviewerFileActions(wizard.reviewerFileRow(fileName));
        await expect(actions.getByRole('link', {name: 'Edit', exact: true})).toBeVisible();
        await expect(actions.getByRole('link', {name: 'Delete', exact: true})).toHaveCount(0);

        // "Edit" on the file's row still renames it: "Edit a file" with the
        // name box; "Save" closes the window and the row shows the new name,
        // again after a reload with "3. Download & Review" opened.
        const renamed = 'Final remarks';
        await renameReviewerFile(page, wizard, fileName, renamed);
        await expect(wizard.reviewerFileRow(fileName)).toHaveCount(0);
        await wizard.goto(submissionId);
        await wizard.expectCompleted();
        await wizard.selectStep(3);
        await wizard.expectReviewerFilesSettled();
        await expect(wizard.reviewerFileRow(renamed)).toBeVisible({timeout: 30_000});
        await expect(wizard.reviewerFileRow(fileName)).toHaveCount(0);

        // The Section Editor's "Read Review" window lists the file under
        // "Reviewer Files" as the new name.
        const editorPage = await (await asUser(EDITOR)).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        const editorRow = workflow.panelRow('Reviewers', REVIEWER_NAME);
        await expect(editorRow).toContainText('Review Submitted', {timeout: 30_000});
        const details = await openReadReview(editorPage, editorRow);
        await expectReviewWindow(details, `Review: ${title}`, [renamed]);
        await closeReviewWindow(editorPage, details);

        // Control: the same reviewer's accepted, unsubmitted second request offers all of them.
        await wizard.goto(controlId);
        await wizard.expectStep(1);
        await expect(wizard.saveAndContinueButton).toBeEnabled();
        await wizard.saveAndContinueButton.click();
        await wizard.expectStep(2);
        await expect(wizard.continueToStep3Button).toBeEnabled();
        await wizard.continueToStep3();
        await expect(wizard.submitReviewButton).toBeEnabled();
        await expect(wizard.saveForLaterButton).toBeEnabled();
        await wizard.expectReviewerFilesSettled();
        await expect(wizard.uploadFileLink).toBeVisible();
        await wizard.uploadReviewerFile(`reviewer-${controlTag}.txt`);
        const openActions = await wizard.reviewerFileActions(wizard.reviewerFileRow(`reviewer-${controlTag}.txt`));
        await expect(openActions.getByRole('link', {name: 'Edit', exact: true})).toBeVisible();
        await expect(openActions.getByRole('link', {name: 'Delete', exact: true})).toBeVisible();
    });

    test('S13: declare competing interests', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s13', testInfo);
        const manager = `mgr${tag}`;
        const reviewer = `rev${tag}`;
        const author = `au${tag}`;
        const policy = `Reviewers disclose every competing interest for ${tag}.`;
        const guidelines = `Review guidelines text for ${tag}.`;
        const statement = 'I co-authored with the author in 2020.';
        await ojsApi.createContext({
            tag,
            review: {competingInterests: policy, reviewGuidelines: guidelines},
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer'], givenName: 'Candid', familyName: `Reviewer${tag}`},
            ],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            reviewers: [{username: reviewer, status: 'invited'}],
        });

        const page = await (await asUser(reviewer)).newPage();
        const wizard = new ReviewWizardPage(page, tag);
        await wizard.goto(submissionId);
        const form = page.locator('#reviewStep1Form');
        await expect(form).toContainText('Competing Interests');
        await expect(form).toContainText('This publisher has a policy for disclosure of potential competing interests');
        await expect(wizard.noCompetingInterestsRadio).toBeChecked();
        await expect(wizard.hasCompetingInterestsRadio).not.toBeChecked();

        // The policy dialog.
        await wizard.competingInterestsLink.click();
        const policyDialog = page.getByRole('dialog').filter({hasText: policy});
        await expect(policyDialog).toBeVisible({timeout: 30_000});
        await wizard.closeDialog(policyDialog);

        // Declare (the box appears with the second radio), and accept.
        await expect(wizard.competingInterestsFrame).toBeHidden();
        await wizard.hasCompetingInterestsRadio.check();
        await expect(wizard.competingInterestsFrame).toBeVisible({timeout: 30_000});
        await wizard.typeInto(wizard.competingInterestsBody, statement);
        await wizard.accept();

        // The editor's row carries the "Competing Interests" badge.
        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const row = workflow.panelRow('Reviewers', 'Candid');
        await expect(row).toContainText('Request Accepted');
        await expect(row).toContainText('Competing Interests');

        // The guidelines: step 2 shows the text; step 3 offers the "Review
        // Guidelines" link, which opens the same text in a dialog of that name.
        await wizard.expectStep(2);
        await expect(wizard.tabPanel(2)).toContainText(guidelines);
        await wizard.continueToStep3();
        await expect(wizard.tabPanel(3)).toContainText('Reviewer Guidelines');
        const guidelinesDialog = await wizard.openGuidelines();
        await expect(guidelinesDialog).toContainText(guidelines);
        await wizard.closeDialog(guidelinesDialog);

        // The statement discarded: "I do not have any competing interests"
        // and "Save and continue" drop the badge. Step 1 is re-fetched when
        // its tab is selected: read the stored choice first, so the radio
        // press lands on the reloaded form, not the stale one (tojs note).
        await wizard.goto(submissionId);
        await wizard.selectStep(1);
        await expect(wizard.hasCompetingInterestsRadio).toBeChecked();
        await expect(wizard.competingInterestsBody).toContainText(statement);
        await wizard.noCompetingInterestsRadio.check();
        await wizard.saveAndContinueButton.click();
        await wizard.expectStep(2);
        await managerPage.reload();
        await workflow.expectOpen();
        await expect(row).toContainText('Request Accepted');
        await expect(row).not.toContainText('Competing Interests');

        // Control: on the seeded journal (no policy, no guidelines) step 1
        // has no such section and step 3 no "Review Guidelines" link.
        const controlTag = makeTag('s13b', testInfo);
        const {submissionId: controlId} = await seedInReview(ojsApi, controlTag, {
            reviewers: [{username: REVIEWER, status: 'accepted'}],
        });
        const juliaPage = await (await asUser(REVIEWER)).newPage();
        const controlWizard = new ReviewWizardPage(juliaPage, JOURNAL);
        await controlWizard.goto(controlId);
        const controlForm = juliaPage.locator('#reviewStep1Form');
        await expect(controlForm).toContainText('Review Schedule');
        await expect(controlForm).not.toContainText('Competing Interests');
        await expect(controlWizard.noCompetingInterestsRadio).toHaveCount(0);
        await walkToStep3(controlWizard);
        await expect(controlWizard.tabPanel(3)).toContainText('Review Files');
        await expect(controlWizard.tabPanel(3)).not.toContainText('Reviewer Guidelines');
        await expect(controlWizard.guidelinesLink).toHaveCount(0);
    });

    // Parked: a low fault of Rule 8 that only this version shows (mended on
    // `main` alone, so nothing on 3.5 is waited for). The statement typed on
    // step 1 is lost with "Decline Review Request": the declined row carries
    // no badge. A reviewer who declines because of a conflict expects the
    // editor to be told of it, which is what this asserts.
    test.fixme('S13: a statement typed before a decline reaches the editor', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const {page, wizard, submissionId, manager, tag} = await seedPolicyJournal({asUser, ojsApi}, makeTag('s13d', testInfo));
        await wizard.hasCompetingInterestsRadio.check();
        await expect(wizard.competingInterestsFrame).toBeVisible({timeout: 30_000});
        await wizard.typeInto(wizard.competingInterestsBody, 'I co-authored with the author in 2020.');
        await wizard.decline();
        await expect(page).not.toHaveURL(/\/reviewer\//);
        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const row = workflow.panelRow('Reviewers', 'Candid');
        await expect(statusTitle(row)).toHaveText('Request Declined', {timeout: 30_000});
        await expect(row).toContainText('Competing Interests');
    });

    // Parked: the other low fault of Rule 8 that only this version shows
    // (mended on `main` alone). "I may have competing interests" with the box
    // left empty is not kept, since the form stores the statement alone: step
    // 1 opened again shows "I do not have any competing interests" chosen. A
    // reviewer expects the choice they made to stand.
    test.fixme('S13: the choice of competing interests is kept without a statement', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const {wizard, submissionId} = await seedPolicyJournal({asUser, ojsApi}, makeTag('s13e', testInfo));
        await wizard.hasCompetingInterestsRadio.check();
        await expect(wizard.competingInterestsFrame).toBeVisible({timeout: 30_000});
        await wizard.accept();
        await wizard.goto(submissionId, {step: 1});
        await wizard.expectStep(1);
        await expect(wizard.hasCompetingInterestsRadio).toBeChecked();
        await expect(wizard.noCompetingInterestsRadio).not.toBeChecked();
    });

    test('S14: left behind when the submission moves on', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s14', testInfo);
        // A seeded acceptance on a submission the editor has since accepted
        // (the API's promote-from-review decision is `accept`, footnote s).
        const {submissionId} = await seedInReview(ojsApi, tag, {
            decisions: ['sendExternalReview', 'accept'],
            reviewers: [{username: REVIEWER, status: 'accepted'}],
        });
        // A submitted review on a second submission in Copyediting (the
        // control), one on a third, published submission, and a declined
        // request on a fourth, in Copyediting.
        const controlTag = makeTag('s14b', testInfo);
        await seedInReview(ojsApi, controlTag, {
            decisions: ['sendExternalReview', 'accept'],
            reviewers: [{username: REVIEWER, status: 'completed'}],
        });
        const publishedTag = makeTag('s14c', testInfo);
        await seedInReview(ojsApi, publishedTag, {
            decisions: ['sendExternalReview', 'accept', 'sendToProduction'],
            reviewers: [{username: REVIEWER, status: 'completed'}],
            published: true,
        });
        const declinedTag = makeTag('s14d', testInfo);
        await seedInReview(ojsApi, declinedTag, {
            decisions: ['sendExternalReview', 'accept'],
            reviewers: [{username: REVIEWER, status: 'declined'}],
        });

        const page = await (await asUser(REVIEWER)).newPage();
        const list = new ReviewerAssignmentsPage(page, JOURNAL);
        await list.goto('archived');
        const row = list.row(tag);
        await expect(row).toContainText('Incomplete');
        await expect(list.rowActions(row)).toHaveCount(0);
        await list.expectInViews(tag, ['archived']);

        // The wizard still opens at step 1 and takes a full review (A11's
        // record; the scenario's own walk).
        const wizard = new ReviewWizardPage(page, JOURNAL);
        await wizard.goto(submissionId);
        await wizard.expectStep(1);
        await expect(wizard.saveAndContinueButton).toBeEnabled();
        await walkToStep3(wizard);
        await wizard.typeComments(`Late review ${tag}`);
        await wizard.chooseRecommendation('Accept Submission');
        await wizard.submitReview();
        await wizard.expectCompleted();

        // The row moved from "Archived" to "Completed".
        await list.goto('completed');
        const doneRow = list.row(tag);
        await expect(doneRow).toContainText(/Review submitted on \d{4}-\d{2}-\d{2}/);
        await expect(list.rowAction(doneRow, 'View')).toBeVisible();

        // "Published": the submitted review on the published submission sits
        // there alone, with "View".
        await list.goto('published');
        const publishedRow = list.row(publishedTag);
        await expect(publishedRow).toContainText(/Review submitted on \d{4}-\d{2}-\d{2}/);
        await expect(list.rowAction(publishedRow, 'View')).toBeVisible();

        // The request declined before the submission moved on: no button,
        // under "Declined" and "Archived".
        await list.goto('declined');
        const declinedRow = list.row(declinedTag);
        await expect(declinedRow).toContainText(/Request declined on \d{4}-\d{2}-\d{2}/);
        await expect(list.rowActions(declinedRow)).toHaveCount(0);

        // Control: the review submitted before the submission moved on.
        await list.goto('completed');
        const controlRow = list.row(controlTag);
        await expect(controlRow).toContainText(/Review submitted on \d{4}-\d{2}-\d{2}/);
        await expect(list.rowAction(controlRow, 'View')).toBeVisible();

        // Where each of the four sits, in one pass over the views.
        await list.expectAllInViews({
            [tag]: ['all', 'completed'],
            [controlTag]: ['all', 'completed'],
            [publishedTag]: ['published'],
            [declinedTag]: ['declined', 'archived'],
        });
    });

    test('S16: the recommendation reaches the editor', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s16', testInfo);
        const {submissionId} = await seedInReview(ojsApi, tag, {
            reviewers: [{username: REVIEWER, status: 'accepted'}],
        });

        // "Recommendation": preset to "Choose One"; after it the six, in order.
        const page = await (await asUser(REVIEWER)).newPage();
        const wizard = new ReviewWizardPage(page, JOURNAL);
        await wizard.goto(submissionId);
        await walkToStep3(wizard);
        await expect(wizard.recommendationSelect.locator('option:checked')).toHaveText('Choose One');
        expect(await wizard.recommendationOptions()).toEqual(['Choose One', ...RECOMMENDATIONS]);
        await wizard.typeComments(`Please add a control group. ${tag}`);
        await wizard.chooseRecommendation('Revisions Required');
        await wizard.submitReview();
        await wizard.expectCompleted();

        // The editor's row: "Review Submitted" with the recommendation under it.
        const editorPage = await (await asUser(EDITOR)).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        const row = workflow.panelRow('Reviewers', REVIEWER_NAME);
        await expect(statusTitle(row)).toHaveText('Review Submitted', {timeout: 30_000});
        await expect(row).toContainText(/Recommendation:\s*Revisions Required/);

        // Control: the "Review complete: …" email names the choice.
        const mail = await pkpMail.find({to: EDITOR_MAIL, subject: 'Review complete', contains: tag});
        expect(mail.Subject).toContain('recommends Revisions Required');

        // A later round: the editor opens round 2 and asks Julia again; her
        // "Read Round 1 Review" window shows the choice under "Recommendation".
        await createNewReviewRound(editorPage, workflow, 2);
        await addReviewer(editorPage, REVIEWER_NAME);
        await wizard.goto(submissionId);
        const history = await wizard.openRoundHistory(1);
        await expect(history).toContainText('Recommendation');
        await expect(history).toContainText('Revisions Required');
        await wizard.closeRoundHistory(history);
    });

    test('S18: who is refused', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s18', testInfo);
        const {submissionId} = await seedInReview(ojsApi, tag, {
            reviewers: [{username: REVIEWER, status: 'accepted'}],
        });
        const controlTag = makeTag('s18b', testInfo);
        const {submissionId: controlId} = await seedInReview(ojsApi, controlTag, {
            reviewers: [{username: REVIEWER, status: 'accepted'}],
        });

        // The Author: no reviewer group in the sidebar (control: the author's
        // own group), the list's address and the wizard's address refused.
        const authorPage = await (await asUser(AUTHOR)).newPage();
        const authorList = new ReviewerAssignmentsPage(authorPage, JOURNAL);
        const wizardUrl = new ReviewWizardPage(authorPage, JOURNAL).url(submissionId);
        await authorPage.goto(`/index.php/${JOURNAL}/dashboard/mySubmissions`);
        await expect(authorList.sidebar.getByRole('button', {name: /My Submissions/})).toBeVisible({timeout: 30_000});
        await expect(authorList.sidebar.getByRole('button', {name: 'My Assignments as Reviewer'})).toHaveCount(0);
        await expect(authorList.reviewerGroup).toHaveCount(0);
        await authorPage.goto(authorList.url('actionRequired'));
        await expect(authorPage.getByText(ACCESS_DENIED)).toBeVisible({timeout: 30_000});
        await authorPage.goto(wizardUrl);
        await expect(authorPage.getByText(ACCESS_DENIED)).toBeVisible({timeout: 30_000});

        // The Section Editor: the same wizard address is refused the same way.
        const editorPage = await (await asUser(EDITOR)).newPage();
        await editorPage.goto(wizardUrl);
        await expect(editorPage.getByText(ACCESS_DENIED)).toBeVisible({timeout: 30_000});

        // The editor cancels the accepted assignment.
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        const row = workflow.panelRow('Reviewers', REVIEWER_NAME);
        await expect(row).toContainText('Request Accepted');
        await cancelReviewer(editorPage, row);
        await editorPage.reload();
        await workflow.expectOpen();
        await expect(statusTitle(row)).toHaveText('Request Cancelled');

        // The cancelled reviewer: the submission in none of the six views,
        // and the wizard address refused.
        const page = await (await asUser(REVIEWER)).newPage();
        const list = new ReviewerAssignmentsPage(page, JOURNAL);
        const wizard = new ReviewWizardPage(page, JOURNAL);
        await list.expectInViews(tag, []);
        await page.goto(wizard.url(submissionId));
        await expect(page.getByText(NOT_ASSIGNED)).toBeVisible({timeout: 30_000});

        // Control: the second assignment still reads "Please complete this
        // review by {date}" with "Finish review", and its wizard opens.
        await list.goto('actionRequired');
        const controlRow = list.row(controlTag);
        await expect(controlRow).toContainText(/Please complete this review by \d{4}-\d{2}-\d{2}/);
        await expect(list.rowAction(controlRow, 'Finish review')).toBeVisible();
        await wizard.goto(controlId);
        await wizard.expectStep(1);
    });
});
