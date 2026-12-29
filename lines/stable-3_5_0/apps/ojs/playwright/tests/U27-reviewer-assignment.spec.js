// @ts-check
/**
 * @file playwright/tests/U27-reviewer-assignment.spec.js
 *
 * Reviewer assignment & management on `stable-3_5_0`, OJS suite: one test
 * per canonical scenario the spec runs on OJS (1–12, 14, 16–22; 13 is
 * OMP's, 15 OPS's).
 * Spec: docs/specs/U27-reviewer-assignment-and-management.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out):
 * - A1, A2, A4, A7, A12, A13, A15, A16, A17, A18, A19, A28, A36, A42, A43,
 *   A44, A45, A46, A47, A49, A50, A51, A54, A56, A57, A58, A60, A61, A62,
 *   A64–A84.
 *
 * Seeding: scenario endpoints only; publicknowledge and the 18 seeded users
 * are read-only. Tests that mutate roles/accounts (S2–S4, S22), need a
 * private toast queue, a bounded task list, a throwaway mailbox or a review
 * form (S1, S5, S6, S7, S9, S10, S11, S12, S16, S21) or a review setup of
 * their own (S20) run on scratch journals with throwaway users whose
 * addresses carry app + test in the username (u27s7ojsw0…@mail.test). Mail
 * assertions on seeded reviewers are scoped by recipient + the scratch
 * submission's unique tag-bearing title. Silence claims are bounded
 * (pkpMail.count after a bounding find; list absences bounded by the
 * row/response that carries them). No hard-coded waits.
 */
const fs = require('fs');
const {test, expect} = require('../support/fixtures.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {
    WorkflowPage,
    performReview,
    legacyModal,
    pickDate,
    typeDate,
    inMemoryFile,
    openAddReviewerModal,
    searchReviewerList,
    searchReviewerListBy,
    selectReviewer,
    dismissAddReviewer,
    openRowMenu,
    closeRowMenu,
    clickRowAction,
    statusTitle,
    statusCell,
    openEditReview,
    saveEditReview,
    editReviewFileCheckbox,
    setEditReviewFile,
    createNewReviewRound,
    typeRichText,
    openActivityLog,
    closeSideWindow,
    reviewerSearchAuthors,
    openReviewerSearchFilters,
    reviewerSearchFilter,
    reviewerListItems,
    reviewerListPagination,
    reviewTypeRadio,
    reviewFormSelect,
    noFilesWarning,
    reviewFileCheckboxes,
    openSendReminder,
    reviewScheduleLabels,
    submitSendReminder,
    revertReviewDecision,
    closeWindowAsking,
    openReviewHistory,
    historyLines,
    cancelReviewer,
    pastSideModalCloseWindow,
    waitForJQueryIdle,
    waitForLegacyFormSettled,
} = require('../pages/ReviewStagePages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {ReviewerAssignmentsPage, ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {ReviewSettingsPage} = require('../../../../shared/playwright/pages/ReviewSettingsPages.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {legacyAnswerApplied} = require('../support/legacy.js');
const {
    ReadReviewWindow,
    REVIEW_FORM_DOWNLOADS,
    REVIEW_WINDOW_CHANGED,
} = require('../../../../shared/playwright/pages/ReadReviewPages.js');

const JOURNAL = 'publicknowledge';
const REVIEW_PENDING = 'Review pending.';
const ASSIGNMENT_UPDATED = 'Review assignment updated.';
const DATE_RULE = 'Review due date must be greater or equal to response due date.';
/**
 * The inverted-date refusal's notice. The spec quotes it whole ("There was
 * an error adding the reviewer as review due date must be equal or greater
 * than responde due date."); its two faults, "adding the reviewer" in Edit
 * and Resend and the typo "responde", are register A45 and are matched
 * either way, so the fix does not red this read.
 */
const INVERTED_DATES_NOTICE =
    /There was an error .+ as review due date must be equal or greater than respon(?:de|se) due date\./;
const FORM_CHANGED = 'The data on this form has changed. Do you wish to continue without saving?';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u27${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Local date as the app's short format (Y-m-d). */
function ymd(date) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
}

function daysFromNow(n) {
    const d = new Date();
    d.setDate(d.getDate() + n);
    return d;
}

/** Seed a submission standing in external review round 1. */
async function seedInReview(ojsApi, tag, {
    context = JOURNAL,
    submitter = 'author.alex',
    reviewers = [],
    participants = undefined,
    files = undefined,
} = {}) {
    return ojsApi.createSubmission({
        tag,
        context,
        submitter,
        title: `Submission ${tag}`,
        decisions: ['sendExternalReview'],
        reviewRounds: [{...(files ? {files} : {}), reviewers}],
        ...(participants ? {participants} : {}),
    });
}

/** The page's notice text (a toast or an inline notification), first match. */
function notice(page, text) {
    return page.getByText(text).first();
}

/** The toast area (`role="status"`), read whole for "no notice" claims. */
function toasts(page) {
    return page.locator('.app__notifications');
}

/** The request-letter TinyMCE body of an open Add Reviewer window. */
function requestLetter(page) {
    return page.frameLocator('iframe[id^="personalMessage"]').locator('body');
}

/** The hidden datepicker altField carrying a due date's submitted Y-m-d value. */
function dueDateValue(scope, fieldPrefix) {
    return scope.locator(`input[id^="${fieldPrefix}"][id$="-altField"]`);
}

/**
 * The header's Tasks window rows carrying `sentence` for the submission
 * titled `title`, read after the window's grid answered (the bound for
 * presence and absence alike). The caller closes the window.
 */
async function openTaskRows(page, sentence, title) {
    const tasks = new TasksPanel(page);
    await tasks.open();
    return {tasks, rows: tasks.row(sentence).filter({hasText: title})};
}

/** The app's short date and time ("2026-11-12 04:07 AM"), as a pattern source. */
const DATE_TIME = '\\d{4}-\\d{2}-\\d{2} \\d{2}:\\d{2} [AP]M';

/** A review-history line ("{date and time} {label}", the date in bold) of the row's History window. */
function historyLine(historyModal, label) {
    return historyModal
        .locator('.pkp_review_history > div')
        .filter({hasText: new RegExp(`^\\s*${DATE_TIME}\\s+${label}\\s*$`)});
}

/**
 * A review-form text question's answer box on the reviewer's step 3: the
 * boxes carry no accessible name, so the box is read inside the innermost
 * form section headed by its question (the step's own section wraps them
 * all).
 */
function formAnswerBox(wizard, question) {
    return wizard.step3Form
        .locator('div.section')
        .filter({has: wizard.page.locator('label', {hasText: new RegExp(`^${question}\\s*\\*?$`)})})
        .filter({hasNot: wizard.page.locator('div.section')})
        .locator('input[type="text"][name^="reviewFormResponses"]');
}

/** Every Event of the submission's activity log, newest first, its window opened and closed. */
async function activityEvents(page, workflow) {
    await pastSideModalCloseWindow(page);
    const log = new ActivityLogWindow(page, workflow.frame);
    await log.open();
    const events = (await log.historyLines()).map((line) => line.event);
    await log.close();
    return events;
}

/**
 * The review link of an email, opened by nobody signed in, lands on the
 * login form. Its address is taken to the worker's own server.
 */
async function expectReviewLinkAsksLogin(browser, baseURL, message) {
    const href = (message.HTML || '').match(/href="([^"]*\/reviewer\/submission[^"]*)"/)?.[1];
    expect(href, "the email's review link").toBeTruthy();
    const link = new URL(href.replace(/&amp;/g, '&'));
    const ctx = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    try {
        const login = new LoginPage(await ctx.newPage());
        await login.page.goto(`${link.pathname}${link.search}`);
        await expect(login.page).toHaveURL(/\/login/);
        await expect(login.usernameInput).toBeVisible({timeout: 30_000});
        await expect(login.submitButton).toBeVisible();
    } finally {
        await ctx.close();
    }
}

/** Text with every whitespace run removed, for reads across PDF text items. */
function squeezed(text) {
    return text.replace(/\s+/g, '');
}

/**
 * A downloaded PDF's text, read with the app's own pdf.js (the PDF viewer
 * plugin's build) in a context of the fixture's browser on the worker's
 * server: mpdf compresses the text streams, so the bytes are not read raw.
 */
async function pdfText(browser, baseURL, filePath) {
    const ctx = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    try {
        const page = await ctx.newPage();
        await page.goto('/plugins/generic/pdfJsViewer/pdf.js/LICENSE');
        return await page.evaluate(async (data) => {
            const lib = await import('/plugins/generic/pdfJsViewer/pdf.js/build/pdf.mjs');
            lib.GlobalWorkerOptions.workerSrc = '/plugins/generic/pdfJsViewer/pdf.js/build/pdf.worker.mjs';
            const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
            const doc = await lib.getDocument({data: bytes}).promise;
            const pages = [];
            for (let i = 1; i <= doc.numPages; i++) {
                const content = await (await doc.getPage(i)).getTextContent();
                pages.push(content.items.map((item) => item.str).join(' '));
            }
            return pages.join('\n');
        }, fs.readFileSync(filePath).toString('base64'));
    } finally {
        await ctx.close();
    }
}

test.describe('reviewer-assignment', () => {
    test('S1: invite a reviewer', {tag: '@smoke'}, async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s1', testInfo);
        const editor = `ed${tag}`;
        const editorName = `Ed${tag} Editor`;
        const author = `au${tag}`;
        const first = {username: `rev${tag}`, givenName: `Rev${tag}`, familyName: 'One'};
        const second = {username: `revb${tag}`, givenName: `Revb${tag}`, familyName: 'Two'};
        const firstName = `${first.givenName} ${first.familyName}`;
        const secondName = `${second.givenName} ${second.familyName}`;
        // Scratch journal: the add's notices need a private toast queue and
        // the silence control a throwaway mailbox.
        await ojsApi.createContext({
            tag,
            users: [
                {username: editor, givenName: `Ed${tag}`, familyName: 'Editor', roles: ['editor']},
                {username: author, roles: ['author']},
                {...first, roles: ['externalReviewer']},
                {...second, roles: ['externalReviewer']},
            ],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {context: tag, submitter: author});

        const editorPage = await (await asUser(editor)).newPage();
        const workflow = new WorkflowPage(editorPage, tag);
        await workflow.gotoEditorial(submissionId);

        // "Add Reviewer": the window opens on "Locate a Reviewer" with no
        // request form and no submit button below the list.
        const modal = await openAddReviewerModal(editorPage);
        await expect(modal.getByText('Locate a Reviewer')).toBeVisible();
        await expect(modal.locator('#regularReviewerForm')).toBeHidden();
        await expect(modal.getByRole('button', {name: 'Add Reviewer', exact: true})).toBeHidden();

        // Search the pool and select the first reviewer: "Selected Reviewer"
        // shows the name, without an email address, with a "Change" link, and
        // the request form appears below with the prefilled letter and the
        // two due dates (preset from the journal's review setup; the
        // datepicker's hidden altField carries the submitted Y-m-d value).
        await selectReviewer(editorPage, modal, firstName);
        const selected = modal.locator('.selected_reviewer');
        await expect(selected).toContainText('Selected Reviewer');
        await expect(selected).toContainText(firstName);
        await expect(selected).not.toContainText('@');
        const changeLink = modal.getByRole('link', {name: 'Change', exact: true});
        await expect(changeLink).toBeVisible();
        await expect(requestLetter(editorPage)).toContainText('you would serve as an excellent reviewer', {
            timeout: 30_000,
        });
        await expect(dueDateValue(modal, 'responseDueDate')).toHaveValue(ymd(daysFromNow(4 * 7)));
        await expect(dueDateValue(modal, 'reviewDueDate')).toHaveValue(ymd(daysFromNow(4 * 7)));

        // "Change" with "Review Due Date" moved a week on: the search shows
        // again and nothing asks; the same reviewer selected again, the date
        // is back at its preset.
        await pickDate(editorPage, modal, 'reviewDueDate', daysFromNow(5 * 7));
        await expect(dueDateValue(modal, 'reviewDueDate')).toHaveValue(ymd(daysFromNow(5 * 7)));
        const changeAsked = [];
        const onChangeAsk = (dialog) => {
            changeAsked.push(dialog.message());
            dialog.accept().catch(() => {});
        };
        editorPage.on('dialog', onChangeAsk);
        await changeLink.click();
        await expect(modal.locator('.listPanel--selectReviewer input.pkpSearch__input')).toBeVisible();
        await expect(modal.locator('#regularReviewerForm')).toBeHidden();
        editorPage.off('dialog', onChangeAsk);
        expect(changeAsked).toEqual([]);
        await selectReviewer(editorPage, modal, firstName);
        await expect(dueDateValue(modal, 'reviewDueDate')).toHaveValue(ymd(daysFromNow(4 * 7)));

        // "Close" with a reviewer picked: the top bar's "Close" closes the
        // window at once, nothing asks (the enroll form's and the Edit
        // window's "Close" do ask, S4 and S6), and no row is added (the
        // table's empty state, whose place the add's row takes below).
        expect(await closeWindowAsking(editorPage, modal)).toBeNull();
        const reviewers = editorPage.getByRole('table', {name: 'Reviewers', exact: true});
        await expect(reviewers).toContainText('No Items');
        await expect(workflow.panelRow('Reviewers', firstName)).toHaveCount(0);
        const changed = await openAddReviewerModal(editorPage);
        await selectReviewer(editorPage, changed, firstName);

        // "Close" after a date change: "Review Due Date" typed a week after
        // its preset (the date box, reachable in this second window on the
        // page, where the calendar's hiding from screen readers is register
        // A54, asserted neither way). The top "Close" asks; "Cancel" keeps
        // the window with the changed date; "Close" again and "OK" closes
        // it, and no row is added, on the page and after a reload.
        const changedDue = ymd(daysFromNow(5 * 7));
        await expect(dueDateValue(changed, 'reviewDueDate')).toHaveValue(ymd(daysFromNow(4 * 7)));
        await typeDate(editorPage, changed, 'reviewDueDate', changedDue);
        expect(await closeWindowAsking(editorPage, changed, {answer: 'dismiss'})).toBe(FORM_CHANGED);
        await expect(changed.locator('#regularReviewerForm')).toBeVisible();
        await expect(changed.locator('[id^="selectedReviewerName"]')).toHaveText(firstName);
        await expect(changed.locator('input.datepicker[id^="reviewDueDate"]')).toHaveValue(changedDue);
        await expect(dueDateValue(changed, 'reviewDueDate')).toHaveValue(changedDue);
        expect(await closeWindowAsking(editorPage, changed, {answer: 'accept'})).toBe(FORM_CHANGED);
        await expect(reviewers).toContainText('No Items');
        await expect(workflow.panelRow('Reviewers', firstName)).toHaveCount(0);
        await editorPage.reload();
        await workflow.expectOpen();
        await expect(reviewers).toContainText('No Items', {timeout: 30_000});
        await expect(workflow.panelRow('Reviewers', firstName)).toHaveCount(0);

        // "Close" after a change to "Review Type": it asks the same, and
        // "OK" adds no row; the same with "Do not send email to Reviewer."
        // ticked.
        const typed = await openAddReviewerModal(editorPage);
        await selectReviewer(editorPage, typed, firstName);
        await reviewTypeRadio(typed, 'Open').check();
        expect(await closeWindowAsking(editorPage, typed, {answer: 'accept'})).toBe(FORM_CHANGED);
        await expect(reviewers).toContainText('No Items');
        const ticked = await openAddReviewerModal(editorPage);
        await selectReviewer(editorPage, ticked, firstName);
        await ticked.locator('input[name="skipEmail"]').check();
        expect(await closeWindowAsking(editorPage, ticked, {answer: 'accept'})).toBe(FORM_CHANGED);
        await expect(reviewers).toContainText('No Items');
        await expect(workflow.panelRow('Reviewers', firstName)).toHaveCount(0);
        const reopened = await openAddReviewerModal(editorPage);
        await selectReviewer(editorPage, reopened, firstName);

        // The add: the notice names the reviewer and the email, the row reads
        // "Request Sent" (the missing response-deadline second line is
        // register A7 — asserted neither way).
        await reopened.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(
            notice(editorPage, `${firstName} was assigned to review this submission and sent an email notification.`)
        ).toBeVisible({timeout: 30_000});
        await expect(reopened).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(editorPage);
        const row = workflow.panelRow('Reviewers', firstName);
        await expect(row).toBeVisible();
        await expect(row).toContainText('Request Sent');

        // The reviewer's mailbox holds the request email, sent under the
        // Editor's name (verified: an emptied letter's silent add is A18).
        const request = await pkpMail.find({
            to: `${first.username}@mail.test`,
            subject: 'Invitation to review',
        });
        expect(request.From?.Name).toBe(editorName);
        // The email's body holds the letter's text (an emptied letter's
        // email carries a subject and no text, A18): the prefilled letter's
        // sentence read above in the window, and the submission's title.
        const requestBody = (await pkpMail.fullMessage(request.ID)).Text ?? '';
        expect(requestBody.trim()).not.toBe('');
        expect(requestBody).toContain('you would serve as an excellent reviewer');
        expect(requestBody).toContain(`Submission ${tag}`);

        // The submission's activity log records the assignment.
        const log = await openActivityLog(editorPage);
        await expect(
            log.getByRole('row').filter({
                hasText: `${firstName} has been assigned to review submission ${submissionId} for review round 1.`,
            })
        ).toBeVisible();
        await closeSideWindow(log);

        // The row's "More Actions" menu lists, in order, only "Review
        // Details", "Email Reviewer", "Edit", "Unassign Reviewer", "History",
        // "Login As" (the manager-level editor may impersonate a reviewer
        // who holds roles in this journal alone), "Editorial Notes" and
        // "Log Response"; no "Send Review To ORCID" (no iD on the install).
        const menu = await openRowMenu(editorPage, row);
        const entries = (await menu.getByRole('menuitem').allTextContents()).map((s) => s.trim());
        expect(entries).toEqual([
            'Review Details',
            'Email Reviewer',
            'Edit',
            'Unassign Reviewer',
            'History',
            'Login As',
            'Editorial Notes',
            'Log Response',
        ]);

        // "Editorial Notes": one text field above the guidance sentence.
        await menu.getByRole('menuitem', {name: 'Editorial Notes', exact: true}).click();
        const notesModal = legacyModal(editorPage, 'reviewerGossipForm');
        await expect(
            notesModal.getByText(
                'Record notes about this reviewer that you would like to make visible to other ' +
                    'administrators, managers and all editors. Notes will be visible for future review assignments.'
            )
        ).toBeVisible({timeout: 30_000});
        await expect(notesModal.locator('textarea[name="gossip"]')).toHaveCount(1);
        const notesBox = notesModal.locator('.tox-tinymce');
        await expect(notesBox).toHaveCount(1, {timeout: 30_000});
        await waitForLegacyFormSettled(editorPage, notesModal);
        const boxAt = await notesBox.boundingBox();
        const guidanceAt = await notesModal.getByText('Record notes about this reviewer').boundingBox();
        expect(guidanceAt?.y).toBeGreaterThan(boxAt?.y ?? Infinity);
        await closeSideWindow(notesModal);

        // "Do not send email to Reviewer.": the second reviewer is added the
        // same way with the box ticked; the notice says so and the row reads
        // "Request Sent".
        const modal2 = await openAddReviewerModal(editorPage);
        await selectReviewer(editorPage, modal2, secondName);
        await modal2.locator('input[name="skipEmail"]').check();
        await modal2.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(
            notice(
                editorPage,
                `${secondName} was assigned to review this submission and was not sent an email notification.`
            )
        ).toBeVisible({timeout: 30_000});
        await expect(modal2).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(editorPage);
        const secondRow = workflow.panelRow('Reviewers', secondName);
        await expect(secondRow).toContainText('Request Sent');

        // Control: the second reviewer's mailbox holds no request email
        // (read the same way as the first's, after the second add's own
        // response — the mail is sent inside that request).
        await pkpMail.find({to: `${first.username}@mail.test`, subject: 'Invitation to review'});
        expect(await pkpMail.count({to: `${second.username}@mail.test`, subject: 'Invitation to review'})).toBe(0);
        expect(await pkpMail.count({to: `${second.username}@mail.test`, contains: tag})).toBe(0);
    });

    test('S2: the list warns before anonymity breaks', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s2', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const locked = `lock${tag}`;
        const lockedName = `Lock${tag}`;
        const assignedName = `reva${tag}`;
        const declinedName = `revd${tag}`;
        // Thirty never-assigned reviewers push the pool past a page.
        const pool = Array.from({length: 30}, (_, i) => `rp${String(i + 1).padStart(2, '0')}${tag}`);
        const neverAssigned = pool[6];
        // One of them shares the affiliation of the submission's author.
        const sameHouse = pool[11];
        const AFFILIATION = 'Harbour University';
        // Scratch journal: the locked entry needs a reviewer who also holds a
        // manager role — never a mutation of the shared roster.
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, affiliation: AFFILIATION, roles: ['author']},
                {username: locked, givenName: lockedName, roles: ['externalReviewer', 'manager']},
                {username: assignedName, roles: ['externalReviewer']},
                {username: declinedName, roles: ['externalReviewer']},
                ...pool.map((username) => ({
                    username,
                    roles: ['externalReviewer'],
                    ...(username === sameHouse ? {affiliation: AFFILIATION} : {}),
                })),
            ],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            reviewers: [
                {username: assignedName, status: 'invited'},
                {username: declinedName, status: 'declined'},
            ],
        });

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const modal = await openAddReviewerModal(managerPage);

        // The opening list: the submission's author named in bold above it,
        // 30 entries above the "View additional pages" bar (the pool is 33
        // reviewers with the manager-reviewer).
        await expect(reviewerSearchAuthors(modal)).toHaveText([author]);
        await expect(reviewerListPagination(modal)).toBeVisible({timeout: 30_000});
        await expect(reviewerListItems(modal)).toHaveCount(30);

        // The "Filters" sidebar: five sliders by name, each disabled until
        // its enable button is pressed; pressing the one beside "Reviews
        // completed" enables that slider (the others stay disabled).
        const sidebar = await openReviewerSearchFilters(modal);
        const filterTitles = [
            'Rated at least',
            'Reviews completed',
            'Days since last review assigned',
            'Active reviews currently assigned',
            'Average days to complete review',
        ];
        await expect(sidebar.locator('.pkpFilter__inputTitle')).toHaveText(filterTitles);
        for (const title of filterTitles) {
            const {sliders, enable} = reviewerSearchFilter(sidebar, title);
            await expect(sliders.first()).toBeAttached();
            for (const slider of await sliders.all()) {
                await expect(slider).toBeDisabled();
            }
            await expect(enable).toBeVisible();
        }
        const completed = reviewerSearchFilter(sidebar, 'Reviews completed');
        await completed.enable.click();
        await expect(completed.sliders.first()).toBeEnabled();
        await expect(completed.sliders).toHaveCount(1);
        await expect(reviewerSearchFilter(sidebar, 'Rated at least').sliders.first()).toBeDisabled();

        // The same button, now "Clear filter: Reviews completed", disables
        // the slider again (a search made while the filter stays on drops
        // the never-assigned reviewers — register A28, walked, not
        // asserted).
        await expect(completed.enable).toHaveCount(0);
        await completed.clear.click();
        await expect(completed.sliders.first()).toBeDisabled();
        await expect(completed.clear).toHaveCount(0);
        await expect(completed.enable).toBeVisible();

        // A never-assigned reviewer's entry: the name, the completed count
        // "0" and "Never assigned", with no "{N} active" badge.
        const neverItem = await searchReviewerList(managerPage, modal, neverAssigned);
        await expect(neverItem.locator('.listPanel__itemTitle')).toContainText(neverAssigned);
        await expect(neverItem.locator('.listPanel__item--reviewer__complete')).toHaveText('0');
        await expect(neverItem).toContainText('Never assigned');
        await expect(neverItem).not.toContainText(/\d+ active/);

        // The other ways to search: the reviewer's email address lists them;
        // "harbour university", in small letters, lists the reviewer who
        // shares the author's affiliation, badged (the badge absent from the
        // entry before); "Clear search phrase" brings the 30 entries back.
        const badge = 'Same institution as author';
        const byEmail = await searchReviewerListBy(managerPage, modal, `${neverAssigned}@mail.test`);
        await expect(byEmail).toHaveCount(1);
        await expect(byEmail).toContainText(neverAssigned);
        await expect(byEmail).not.toContainText(badge);
        const byAffiliation = await searchReviewerListBy(managerPage, modal, 'harbour university');
        await expect(byAffiliation).toHaveCount(1);
        await expect(byAffiliation).toContainText(sameHouse);
        await expect(byAffiliation).toContainText(badge);
        await modal.getByRole('button', {name: 'Clear search phrase', exact: true}).click();
        await expect(reviewerListItems(modal)).toHaveCount(30, {timeout: 30_000});

        // The manager-reviewer is locked with the author-identity warning and
        // no completed count, no "Never assigned" and no Select button;
        // "Unlock" brings the three. Selected and given back by "Change",
        // the entry is locked again; unlocked once more, the add lands as
        // "Request Sent".
        const lockedItem = await searchReviewerList(managerPage, modal, lockedName);
        const completedCount = '.listPanel__item--reviewer__complete';
        const expectLocked = async () => {
            await expect(lockedItem).toContainText(
                'This reviewer is locked because they have been assigned a role which allows them to view the ' +
                    "author's identity. Anonymous peer review can not be guaranteed. Would you like to unlock " +
                    'this reviewer anyway?'
            );
            await expect(lockedItem.getByRole('button', {name: 'Unlock'})).toBeVisible();
            await expect(lockedItem.locator(completedCount)).toHaveCount(0);
            await expect(lockedItem).not.toContainText('Never assigned');
            await expect(lockedItem.getByText(`Select ${lockedName}`)).toHaveCount(0);
        };
        const unlock = async () => {
            await lockedItem.getByRole('button', {name: 'Unlock'}).click();
            await expect(lockedItem.locator(completedCount)).toHaveText('0');
            await expect(lockedItem).toContainText('Never assigned');
            await expect(lockedItem.getByText(`Select ${lockedName}`)).toBeVisible();
        };
        await expectLocked();
        await unlock();
        await selectReviewer(managerPage, modal, lockedName, {search: false});
        await modal.getByRole('link', {name: 'Change', exact: true}).click();
        await expect(modal.locator('#regularReviewerForm')).toBeHidden();
        await searchReviewerList(managerPage, modal, lockedName);
        await expectLocked();
        await unlock();
        await selectReviewer(managerPage, modal, lockedName, {search: false});
        await modal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(modal).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(managerPage);
        const lockedRow = workflow.panelRow('Reviewers', lockedName);
        await expect(lockedRow).toContainText('Request Sent');

        // Entries already on the round, the invited reviewer's and the one
        // who declined: the warning sign and the notice, no completed count
        // and no "Select Reviewer".
        const modal2 = await openAddReviewerModal(managerPage);
        const assignedItem = await searchReviewerList(managerPage, modal2, assignedName);
        await expect(assignedItem).toContainText('This reviewer has already been assigned to this review round.');
        await expect(assignedItem.locator('.listPanel__item--reviewer__notice svg')).toBeVisible();
        await expect(assignedItem.locator(completedCount)).toHaveCount(0);
        await expect(assignedItem.getByText(`Select ${assignedName}`)).toHaveCount(0);
        await expect(assignedItem.getByRole('button', {name: /^Select /})).toHaveCount(0);
        await expect(assignedItem.getByRole('button', {name: /^Show more details/})).toBeVisible();

        const declinedItem = await searchReviewerList(managerPage, modal2, declinedName);
        await expect(declinedItem).toContainText('This reviewer has already been assigned to this review round.');
        await expect(declinedItem.getByRole('button', {name: /^Show more details/})).toBeVisible();
        await expect(declinedItem.getByRole('button', {name: /^Select /})).toHaveCount(0);

        // Control: the signed-in manager owns no row, and the menu on the
        // invited reviewer's row offers "Editorial Notes" (bounded by the
        // always-offered "Email Reviewer").
        await closeSideWindow(modal2);
        const otherRow = workflow.panelRow('Reviewers', assignedName);
        const otherMenu = await openRowMenu(managerPage, otherRow);
        await expect(otherMenu.getByRole('menuitem', {name: 'Email Reviewer'})).toBeVisible();
        await expect(otherMenu.getByRole('menuitem', {name: 'Editorial Notes'})).toBeVisible();
        await closeRowMenu(managerPage, otherRow);
    });

    test('S3: create a brand-new reviewer', async ({asUser, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        // The created account stays on the install: a family name and an
        // interest word of the test's own.
        const givenName = 'Petra';
        const familyName = `Fresh${tag}`;
        const fullName = `${givenName} ${familyName}`;
        const interest = `limnology${tag}`;
        const expectedUsername = `p${familyName.toLowerCase()}`;
        const reviewerEmail = `${expectedUsername}@mail.test`;
        // Scratch journal: the minted account and its reviewer enrolment are
        // journal-level mutations, and the welcome mail needs a throwaway box.
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {context: tag, submitter: author});

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const modal = await openAddReviewerModal(managerPage);
        const createLink = modal.getByRole('link', {name: 'Create New Reviewer'});
        await createLink.click();

        // The account fields appear above the request form; no "Appear on
        // the masthead" box, as reviewers are not listed on a new journal
        // (pkp/pkp-lib#13370, 2026-10-23).
        const createModal = managerPage
            .getByRole('dialog')
            .filter({has: managerPage.locator('form#createReviewerForm')});
        const form = createModal.locator('form#createReviewerForm');
        await expect(form.locator('input[name="username"]')).toBeVisible({timeout: 30_000});
        await expect(form.locator('#reviewerFormFooter')).toBeVisible();
        // Its file grid lands above "Add Reviewer" after the form: presses wait for it.
        await waitForLegacyFormSettled(managerPage, createModal);
        await expect(form.locator('input[name="masthead"]')).toHaveCount(0);

        // Control: no reviewer role select, one reviewer group serving the
        // stage (the username box above is the same form's positive read).
        await expect(form.locator('select[name="userGroupId"]')).toHaveCount(0);

        // "Back to Search" with a given name typed: the list shows again and
        // nothing asks; the form opened again has an empty given name.
        const given = form.locator('input[name="givenName[en]"]');
        const username = form.locator('input[name="username"]');
        const email = form.locator('input[name="email"]');
        const add = form.getByRole('button', {name: 'Add Reviewer', exact: true});
        await given.fill(givenName);
        const asked = [];
        const onAsk = (dialog) => {
            asked.push(dialog.message());
            dialog.accept().catch(() => {});
        };
        managerPage.on('dialog', onAsk);
        await createModal.getByRole('link', {name: 'Back to Search', exact: true}).click();
        await expect(modal.locator('.listPanel--selectReviewer input.pkpSearch__input')).toBeVisible({
            timeout: 30_000,
        });
        managerPage.off('dialog', onAsk);
        expect(asked).toEqual([]);
        await waitForJQueryIdle(managerPage);
        await createLink.click();
        await expect(username).toBeVisible({timeout: 30_000});
        await waitForLegacyFormSettled(managerPage, createModal);
        await expect(given).toHaveValue('');

        // The names and the address, then "Suggest": the username proposed.
        await given.fill(givenName);
        await form.locator('input[name="familyName[en]"]').fill(familyName);
        await email.fill(reviewerEmail);
        await form.getByRole('button', {name: 'Suggest'}).click();
        await expect(username).toHaveValue(expectedUsername, {timeout: 30_000});

        // "Reviewing Interests": a word and Enter stand as a tag.
        const interests = form.locator('.tagit');
        await interests.locator('input[type="text"]').pressSequentially(interest);
        await managerPage.keyboard.press('Enter');
        await expect(interests.locator('.tagit-choice')).toHaveCount(1);
        await expect(interests.locator('.tagit-choice')).toContainText(interest);

        // What the form refuses: no given name, an address with no "@" and a
        // username with a space, the first two under their box, the third
        // with a notice; the window stays open.
        await given.fill('');
        await add.click();
        await expect(form.getByText('This field is required.')).toBeVisible({timeout: 30_000});
        await expect(createModal).toBeVisible();
        await given.fill(givenName);
        await email.fill('petra.fresh');
        await add.click();
        await expect(form.getByText('Please enter a valid email address.')).toBeVisible({timeout: 30_000});
        await email.fill(reviewerEmail);
        await username.fill('petra fresh');
        await add.click();
        await expect(
            notice(
                managerPage,
                'The username can contain only lower-case alphanumeric characters, underscores, and hyphens, ' +
                    'and must begin and end with an alphanumeric character.'
            )
        ).toBeVisible({timeout: 30_000});
        await legacyAnswerApplied(managerPage, 'createReviewerForm');
        await waitForLegacyFormSettled(managerPage, createModal);

        // Duplicates refused: the manager's own username, then their own
        // address, each with its toast; the form stays open.
        await form.locator('input[name="username"]').fill(manager);
        await form.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(notice(managerPage, 'The selected username is already in use by another user.')).toBeVisible({
            timeout: 30_000,
        });
        await expect(form.locator('input[name="username"]')).toBeVisible();
        await form.locator('input[name="username"]').fill(expectedUsername);
        await form.locator('input[name="email"]').fill(`${manager}@mail.test`);
        await form.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(
            notice(managerPage, 'The selected email address is already in use by another user.')
        ).toBeVisible({timeout: 30_000});
        await expect(form.locator('input[name="email"]')).toBeVisible();

        // The add: the row reads "Request Sent".
        await form.locator('input[name="email"]').fill(reviewerEmail);
        await form.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(createModal).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(managerPage);
        const row = workflow.panelRow('Reviewers', fullName);
        await expect(row).toBeVisible();
        await expect(row).toContainText('Request Sent');

        // The journal's users list shows the new account with the Reviewer
        // role.
        await managerPage.goto(`/index.php/${tag}/management/settings/access`);
        await expect(managerPage.getByRole('heading', {name: 'Users & Roles'})).toBeVisible({
            timeout: 30_000,
        });
        const userRow = managerPage
            .getByRole('table', {name: /Current Users/})
            .getByRole('row')
            .filter({hasText: reviewerEmail});
        await expect(userRow).toBeVisible({timeout: 30_000});
        await expect(userRow).toContainText('Reviewer');

        // The search by interest: "Add Reviewer" again and the interest word
        // typed into "Search": the new reviewer's entry is listed.
        await workflow.gotoEditorial(submissionId);
        const searchModal = await openAddReviewerModal(managerPage);
        const byInterest = await searchReviewerListBy(managerPage, searchModal, interest);
        await expect(byInterest).toHaveCount(1);
        await expect(byInterest).toContainText(fullName);

        // The new address's mailbox holds the registration email (with the
        // username and a password) and the review request.
        const registration = await pkpMail.find({
            to: reviewerEmail,
            subject: 'Registration as Reviewer',
        });
        await pkpMail.find({to: reviewerEmail, subject: 'Invitation to review'});
        const full = await pkpMail.fullMessage(registration.ID);
        const credentials = (full.HTML || '').match(
            /Username:\s*([^<\s]+)\s*<br\s*\/?>\s*Password:\s*([^<\s]+)/i
        );
        expect(credentials, 'emailed username and password').toBeTruthy();
        expect(credentials?.[1]).toBe(expectedUsername);

        // Signing in with the emailed password lands on "Change Password".
        const freshCtx = await browser.newContext({
            baseURL,
            storageState: {cookies: [], origins: []},
        });
        try {
            const loginPage = new LoginPage(await freshCtx.newPage());
            await loginPage.page.goto(`/index.php/${tag}/login`);
            await loginPage.usernameInput.fill(expectedUsername);
            await loginPage.fillPassword(credentials?.[2] || '');
            await loginPage.submitButton.click();
            await loginPage.page.waitForURL(/\/login\/changePassword/, {
                waitUntil: 'commit',
                timeout: 15_000,
            });
            await expect(
                loginPage.page.getByRole('heading', {name: 'Change Password'})
            ).toBeVisible();
        } finally {
            await freshCtx.close();
        }
    });

    test('S4: enroll an existing user', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s4', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const enrollee = `enr${tag}`;
        const existingReviewer = `rev${tag}`;
        // Scratch journal: enrolling grants a permanent role — a mutation the
        // shared roster must never see.
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
                {username: enrollee, roles: ['author']},
                {username: existingReviewer, roles: ['externalReviewer']},
            ],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {context: tag, submitter: author});

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const enrollModal = managerPage
            .getByRole('dialog')
            .filter({has: managerPage.locator('form#enrollExistingReviewerForm')});
        const form = enrollModal.locator('form#enrollExistingReviewerForm');
        const nameInput = form.locator('input[id^="userId_input"]');
        const heading = form.getByRole('heading', {name: 'Enroll an Existing User as Reviewer'});
        const openEnrollForm = async () => {
            const modal = await openAddReviewerModal(managerPage);
            await modal.getByRole('link', {name: 'Enroll Existing User'}).click();
            await expect(heading).toBeVisible({timeout: 30_000});
            // The footer's file grid lands above the button after the form.
            await waitForLegacyFormSettled(managerPage, enrollModal);
        };

        // The enroll form's "Close": the Author's name typed into "Search
        // By Name", no suggestion picked; the window's top "Close" asks
        // first, and "OK" closes it with no row added (the table's empty
        // state, whose place the pick's row takes below).
        await openEnrollForm();
        await nameInput.pressSequentially(enrollee, {delay: 30});
        expect(await closeWindowAsking(managerPage, enrollModal, {answer: 'accept'})).toBe(FORM_CHANGED);
        const reviewers = managerPage.getByRole('table', {name: 'Reviewers', exact: true});
        await expect(reviewers).toContainText('No Items');
        await expect(workflow.panelRow('Reviewers', enrollee)).toHaveCount(0);

        // "Enroll Existing User": its heading, "Search By Name", a one-option
        // reviewer role select and no masthead box (reviewers are not listed
        // on a new journal, pkp/pkp-lib#13370).
        await openEnrollForm();
        await expect(form.getByText('Search By Name')).toBeVisible();
        const roleSelect = form.locator('select[name="userGroupId"]');
        await expect(roleSelect).toBeVisible();
        await expect(roleSelect.locator('option')).toHaveCount(1);
        await expect(form.locator('input[name="masthead"]')).toHaveCount(0);

        // An empty field is refused with "This field is required." under the
        // box (each refusal swaps the form for a new one).
        const pressAdd = async () => {
            await form.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
            await legacyAnswerApplied(managerPage, 'enrollExistingReviewerForm');
        };
        const required = form.getByText('This field is required.');
        await pressAdd();
        await expect(required).toBeVisible({timeout: 30_000});
        await expect(nameInput).toBeVisible();

        // A name typed, not picked: left by a click outside the box, it is
        // cleared (the suggestion list showed it, the positive read), and
        // "Add Reviewer" is refused the same way.
        const menu = managerPage.locator('ul.ui-autocomplete').filter({visible: true});
        const match = menu.locator('li').filter({hasText: enrollee});
        await nameInput.pressSequentially(enrollee, {delay: 30});
        await expect(match).toBeVisible({timeout: 30_000});
        await expect(nameInput).toHaveValue(enrollee);
        await heading.click();
        await expect(nameInput).toHaveValue('');
        await pressAdd();
        await expect(required).toBeVisible({timeout: 30_000});
        await expect(enrollModal).toHaveCount(1);
        await expect(nameInput).toHaveValue('');

        // Enter on a name not picked: a notice says an existing user must be
        // entered, the window stays open and no row is added (a row added
        // here would leave the pick below with "No Matches").
        await nameInput.pressSequentially(enrollee, {delay: 30});
        await expect(match).toBeVisible({timeout: 30_000});
        await nameInput.press('Enter');
        await expect(notice(managerPage, 'An existing user must be entered.')).toBeVisible({timeout: 30_000});
        await waitForJQueryIdle(managerPage);
        await waitForLegacyFormSettled(managerPage, enrollModal);
        await expect(enrollModal).toHaveCount(1);

        // The pick: the message of an empty press clears.
        await nameInput.fill('');
        await pressAdd();
        await expect(required).toBeVisible({timeout: 30_000});
        await nameInput.pressSequentially(enrollee, {delay: 30});
        await expect(match).toBeVisible({timeout: 30_000});
        await match.click();
        await expect(required).toBeHidden();

        // "Close" asks; "Cancel" keeps the window with the Author in the box.
        expect(await closeWindowAsking(managerPage, enrollModal, {answer: 'dismiss'})).toBe(FORM_CHANGED);
        await expect(form).toBeVisible();
        await expect(nameInput).toHaveValue(new RegExp(enrollee));

        // The add: the row reads "Request Sent".
        await form.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(enrollModal).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(managerPage);
        const row = workflow.panelRow('Reviewers', enrollee);
        await expect(row).toHaveCount(1);
        await expect(row).toContainText('Request Sent');

        // The journal's users list shows the user now also holds Reviewer.
        await managerPage.goto(`/index.php/${tag}/management/settings/access`);
        await expect(managerPage.getByRole('heading', {name: 'Users & Roles'})).toBeVisible({
            timeout: 30_000,
        });
        const userRow = managerPage
            .getByRole('table', {name: /Current Users/})
            .getByRole('row')
            .filter({hasText: `${enrollee}@mail.test`});
        await expect(userRow).toBeVisible({timeout: 30_000});
        await expect(userRow).toContainText('Reviewer');

        // Control: an existing reviewer's name finds nothing in the same
        // autocomplete (bounded by the widget's own "No Matches" entry).
        await workflow.gotoEditorial(submissionId);
        const modal2 = await openAddReviewerModal(managerPage);
        await modal2.getByRole('link', {name: 'Enroll Existing User'}).click();
        const form2 = managerPage.locator('form#enrollExistingReviewerForm');
        await expect(form2.locator('input[id^="userId_input"]')).toBeVisible({timeout: 30_000});
        await form2.locator('input[id^="userId_input"]').pressSequentially(existingReviewer, {delay: 30});
        const menu2 = managerPage.locator('ul.ui-autocomplete').filter({visible: true});
        await expect(menu2.getByText('No Matches')).toBeVisible({timeout: 30_000});
        await expect(menu2.locator('li').filter({hasText: existingReviewer})).toHaveCount(0);
    });

    test('S5: deadlines are validated', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const editor = `ed${tag}`;
        const author = `au${tag}`;
        const reviewer = `rev${tag}`;
        // Scratch journal: the refusal's notice is a form-error notice fetched
        // for the signed-in user, so it is read by an editor no other test
        // signs in as (parallel lesson 2); the reviewer stays out of the seed.
        await ojsApi.createContext({
            tag,
            users: [
                {username: editor, roles: ['editor']},
                {username: author, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer']},
            ],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {context: tag, submitter: author});

        const editorPage = await (await asUser(editor)).newPage();
        const workflow = new WorkflowPage(editorPage, tag);
        await workflow.gotoEditorial(submissionId);
        const modal = await openAddReviewerModal(editorPage);
        await selectReviewer(editorPage, modal, reviewer);

        // "Files To Be Reviewed" on a round with no files (the seed carries
        // none): the list is empty and the inline warning "No Files
        // Selected" shows.
        await expect(noFilesWarning(modal)).toBeVisible({timeout: 30_000});
        await expect(noFilesWarning(modal)).toContainText('No Files Selected');
        await expect(reviewFileCheckboxes(modal)).toHaveCount(0);

        // The permanent guidance sentence states the rule.
        await expect(modal.getByText(DATE_RULE)).toBeVisible();

        // Inverted dates: the review due date a week out, before the
        // response due date (four weeks out); "Add Reviewer" is refused
        // with the notice at the top right, gone by itself within seconds;
        // the window stays open and nothing is added.
        await pickDate(editorPage, modal, 'reviewDueDate', daysFromNow(7));
        await modal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        const refusal = notice(editorPage, INVERTED_DATES_NOTICE);
        await expect(refusal).toBeVisible({timeout: 30_000});
        await waitForJQueryIdle(editorPage);
        await expect(modal.locator('input[id^="responseDueDate"]').first()).toBeVisible();
        await expect(workflow.panelRow('Reviewers', reviewer)).toHaveCount(0);
        await expect(refusal).toBeHidden({timeout: 30_000});

        // Control: the review due date on the response due date's day is
        // accepted and the row appears.
        await pickDate(editorPage, modal, 'reviewDueDate', daysFromNow(4 * 7));
        await expect(dueDateValue(modal, 'reviewDueDate')).toHaveValue(ymd(daysFromNow(4 * 7)));
        await expect(dueDateValue(modal, 'responseDueDate')).toHaveValue(ymd(daysFromNow(4 * 7)));
        await modal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(modal).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(editorPage);
        // Exactly one row: the refused submit created nothing (a leftover
        // assignment would have made this second add a refused duplicate).
        await expect(workflow.panelRow('Reviewers', reviewer)).toHaveCount(1);
        await expect(workflow.panelRow('Reviewers', reviewer)).toContainText('Request Sent');
    });

    test('S6: edit an assignment, reviewer is told', async ({asUser, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const reviewer = `rev${tag}`;
        const title = `Submission ${tag}`;
        const formTitle = `Form ${tag}`;
        const FILE_ONE = 'article.pdf';
        const FILE_TWO = 'notes.md';
        // Scratch journal: the change notice needs a throwaway mailbox and
        // the task assertion a bounded task list; one-click reviewer access
        // is on, and one review form is active.
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer']},
            ],
            review: {reviewerAccessKeysEnabled: true},
            reviewForms: [{title: formTitle, elements: [{question: `Question ${tag}`, type: 'textarea'}]}],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            // The round's two review files; a request made on the round is
            // given both, as "Add Reviewer" gives them.
            files: [{file: FILE_ONE}, {file: FILE_TWO}],
            reviewers: [{username: reviewer, status: 'invited'}],
        });

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const row = workflow.panelRow('Reviewers', reviewer);
        await expect(row).toBeVisible();

        // "Edit", the dates: the window shows the rule; an inverted pair is
        // refused with the notice at the top right and the window staying
        // open; a week later than the original (+4 weeks, the form's own
        // default) saves, with no notice (the refusal's own, gone by then,
        // the same area's positive read).
        const editModal = await openEditReview(managerPage, row);
        await expect(editModal.getByText(DATE_RULE)).toBeVisible();
        await pickDate(managerPage, editModal, 'reviewDueDate', daysFromNow(7));
        const refused = managerPage.waitForResponse(
            (r) => r.url().includes('/update-review') && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await editModal.getByRole('button', {name: 'OK', exact: true}).click();
        await refused;
        await expect(toasts(managerPage).getByText(INVERTED_DATES_NOTICE)).toBeVisible({timeout: 30_000});
        await waitForJQueryIdle(managerPage);
        await expect(editModal.locator('form#editReviewForm')).toBeVisible();
        await expect(toasts(managerPage)).toHaveText('', {timeout: 30_000});
        await pickDate(managerPage, editModal, 'reviewDueDate', daysFromNow(5 * 7));
        await saveEditReview(managerPage, editModal);
        await expect(toasts(managerPage)).toHaveText('');

        // The reviewer's side, before signing in: the review link in the
        // change notice asks to log in.
        const changeNotice = await pkpMail.find({
            to: `${reviewer}@mail.test`,
            subject: 'Your review assignment has been changed',
        });
        await expectReviewLinkAsksLogin(browser, baseURL, await pkpMail.fullMessage(changeNotice.ID));

        // Signed in: the Tasks panel holds "Review pending." and "Review
        // assignment updated." for the submission.
        const reviewerPage = await (await asUser(reviewer)).newPage();
        await reviewerPage.goto(`/index.php/${tag}/dashboard/reviewAssignments`);
        const pending = await openTaskRows(reviewerPage, REVIEW_PENDING, title);
        await expect(pending.rows.first()).toBeVisible({timeout: 30_000});
        await expect(pending.tasks.row(ASSIGNMENT_UPDATED).filter({hasText: title})).toHaveCount(1);
        await pending.tasks.close();

        // "Close" with a change: the review due date moved to two weeks after
        // the original; the top "Close" asks first. "Cancel" keeps the
        // window with the new date in place; "Close" again and "OK" closes
        // it, the row unchanged, and "Edit" opened again shows the date
        // saved before. With nothing changed, "Close" closes at once.
        await managerPage.reload();
        await workflow.expectOpen();
        const rowBefore = (await statusCell(row).innerText()).trim();
        const editClose = await openEditReview(managerPage, row);
        await expect(dueDateValue(editClose, 'reviewDueDate')).toHaveValue(ymd(daysFromNow(5 * 7)));
        await pickDate(managerPage, editClose, 'reviewDueDate', daysFromNow(6 * 7));
        expect(await closeWindowAsking(managerPage, editClose, {answer: 'dismiss'})).toBe(FORM_CHANGED);
        await expect(editClose.locator('form#editReviewForm')).toBeVisible();
        await expect(dueDateValue(editClose, 'reviewDueDate')).toHaveValue(ymd(daysFromNow(6 * 7)));
        expect(await closeWindowAsking(managerPage, editClose, {answer: 'accept'})).toBe(FORM_CHANGED);
        await expect(statusCell(row)).toHaveText(rowBefore);
        const editReopened = await openEditReview(managerPage, row);
        await expect(dueDateValue(editReopened, 'reviewDueDate')).toHaveValue(ymd(daysFromNow(5 * 7)));
        expect(await closeWindowAsking(managerPage, editReopened)).toBeNull();

        // "Close" with another review type, then with the journal's form
        // chosen: it asks the same each time, and after "OK" "Edit" shows
        // the old type and "None / Free Form Review".
        const DEFAULT_TYPE = 'Anonymous Reviewer/Anonymous Author';
        const editType = await openEditReview(managerPage, row);
        await expect(reviewTypeRadio(editType, DEFAULT_TYPE)).toBeChecked();
        await reviewTypeRadio(editType, 'Open').check();
        expect(await closeWindowAsking(managerPage, editType, {answer: 'accept'})).toBe(FORM_CHANGED);
        const editForm = await openEditReview(managerPage, row);
        await expect(reviewTypeRadio(editForm, DEFAULT_TYPE)).toBeChecked();
        await reviewFormSelect(editForm).selectOption({label: formTitle});
        expect(await closeWindowAsking(managerPage, editForm, {answer: 'accept'})).toBe(FORM_CHANGED);
        const editFormAgain = await openEditReview(managerPage, row);
        await expect(reviewFormSelect(editFormAgain).locator('option:checked')).toHaveText(
            /^\s*None \/ Free Form Review\s*$/
        );

        // "Close" with other files ticked: both unticked, the window closes
        // at once, nothing asked, and "Edit" shows them ticked as before.
        const wasTicked = async (modal) => {
            for (const file of [FILE_ONE, FILE_TWO]) {
                await expect(editReviewFileCheckbox(modal, file)).toBeChecked({timeout: 30_000});
            }
        };
        await wasTicked(editFormAgain);
        await setEditReviewFile(managerPage, editFormAgain, FILE_ONE, false);
        await setEditReviewFile(managerPage, editFormAgain, FILE_TWO, false);
        expect(await closeWindowAsking(managerPage, editFormAgain)).toBeNull();

        // "Files To Be Reviewed": no file ticked shows "No Files Selected";
        // one ticked back clears it; save.
        const editModal2 = await openEditReview(managerPage, row);
        const boxOne = editReviewFileCheckbox(editModal2, FILE_ONE);
        const boxTwo = editReviewFileCheckbox(editModal2, FILE_TWO);
        await wasTicked(editModal2);
        await expect(boxOne).toBeVisible({timeout: 30_000});
        await expect(boxTwo).toBeVisible();
        const noFiles = editModal2.getByText('No Files Selected');
        // Each change slides the warning above the grid: the page object
        // presses once the window has stopped moving.
        await expect(noFiles).toBeHidden();
        await setEditReviewFile(managerPage, editModal2, FILE_ONE, false);
        await setEditReviewFile(managerPage, editModal2, FILE_TWO, false);
        await expect(noFiles).toBeVisible();
        await setEditReviewFile(managerPage, editModal2, FILE_ONE, true);
        await expect(noFiles).toBeHidden();
        await saveEditReview(managerPage, editModal2);

        // The reviewer's files: "Respond to request" on their list opens
        // step 1, whose "Review Files" lists the first file alone (read once
        // the grid has loaded; the first file is the positive read).
        const assignments = new ReviewerAssignmentsPage(reviewerPage, tag);
        await assignments.goto('actionRequired');
        await assignments.openWizard(assignments.row(title), 'Respond to request');
        const wizard = new ReviewWizardPage(reviewerPage, tag);
        await wizard.expectReviewFilesSettled(1);
        const stepFiles = wizard.reviewFilesGrid(1);
        await expect(stepFiles.getByRole('row').filter({hasText: FILE_ONE})).toBeVisible({timeout: 30_000});
        await expect(stepFiles.getByRole('row').filter({hasText: FILE_TWO})).toHaveCount(0);

        // Control: the mailbox holds no second change notice and the Tasks
        // panel no second "Review assignment updated.": an edit changing only
        // the file ticks sends nothing (bounded by the first notice above and
        // the second save's own response).
        expect(
            await pkpMail.count({
                to: `${reviewer}@mail.test`,
                subject: 'Your review assignment has been changed',
            })
        ).toBe(1);
        await reviewerPage.goto(`/index.php/${tag}/dashboard/reviewAssignments`);
        const after = await openTaskRows(reviewerPage, ASSIGNMENT_UPDATED, title);
        await expect(after.rows).toHaveCount(1);
        await after.tasks.close();
    });

    test('S7: remind an overdue reviewer', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const overdueReviewer = `rev${tag}`;
        const acceptedReviewer = `revc${tag}`;
        const onTimeReviewer = `revb${tag}`;
        // Scratch journal: private toast queue + throwaway reminder mailbox.
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
                {username: overdueReviewer, roles: ['externalReviewer']},
                {username: acceptedReviewer, roles: ['externalReviewer']},
                {username: onTimeReviewer, roles: ['externalReviewer']},
            ],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            reviewers: [
                {username: overdueReviewer, status: 'invited'},
                {username: acceptedReviewer, status: 'accepted'},
                {username: onTimeReviewer, status: 'invited'},
            ],
        });

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const row = workflow.panelRow('Reviewers', overdueReviewer);
        const acceptedRow = workflow.panelRow('Reviewers', acceptedReviewer);
        await expect(row).toBeVisible();
        await expect(acceptedRow).toBeVisible();

        // Overdue recipe (spec footnote s): backdate the response due date
        // through the Edit window — the screen's own route to a passed date;
        // the accepted reviewer gets both dates backdated the same way.
        const editModal = await openEditReview(managerPage, row);
        await pickDate(managerPage, editModal, 'responseDueDate', daysFromNow(-1));
        await saveEditReview(managerPage, editModal);
        const editAccepted = await openEditReview(managerPage, acceptedRow);
        await pickDate(managerPage, editAccepted, 'responseDueDate', daysFromNow(-2));
        await pickDate(managerPage, editAccepted, 'reviewDueDate', daysFromNow(-1));
        await saveEditReview(managerPage, editAccepted);

        // The overdue row reads "Overdue" in red with "Response due: {date}",
        // and its button reads "Send Reminder".
        await managerPage.reload();
        await workflow.expectOpen();
        await expect(statusTitle(row)).toHaveText('Overdue');
        await expect(statusTitle(row)).toHaveClass(/text-negative/);
        await expect(row).toContainText(`Response due: ${ymd(daysFromNow(-1))}`);

        // "Review Reminder": the reviewer's name and address, the message
        // under "Email to be sent to reviewer" with no choice of template,
        // and the "Review Schedule" dates.
        await row.getByRole('button', {name: 'Send Reminder', exact: true}).click();
        const reminderModal = legacyModal(managerPage, 'sendReminderForm');
        await expect(reminderModal.getByText('Review Schedule')).toBeVisible({timeout: 30_000});
        await expect(reminderModal.locator('input[name="reviewerName"]')).toHaveValue(
            new RegExp(`${overdueReviewer}.*${overdueReviewer}@mail\\.test`)
        );
        await expect(reminderModal.getByText('Email to be sent to reviewer')).toBeVisible();
        await expect(reminderModal.locator('.tox-tinymce')).toHaveCount(1, {timeout: 30_000});
        await expect(reminderModal.frameLocator('iframe').first().locator('body')).not.toBeEmpty({timeout: 30_000});
        await expect(reminderModal.locator('select')).toHaveCount(0);
        await expect(reviewScheduleLabels(reminderModal)).toHaveText([
            "Editor's Request",
            'Response Due Date',
            'Review Due Date',
        ]);
        await waitForLegacyFormSettled(managerPage, reminderModal);
        await reminderModal
            .locator('form#sendReminderForm')
            .getByRole('button', {name: 'Send Reminder', exact: true})
            .click();

        // Notice, reminder email, and the History's "Notified" and
        // "Reminder" (checked before any reviewer response, which erases
        // the second: A15).
        await expect(notice(managerPage, 'Notification sent.')).toBeVisible({timeout: 30_000});
        await expect(reminderModal.locator('form#sendReminderForm')).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(managerPage);
        await pkpMail.find({
            to: `${overdueReviewer}@mail.test`,
            subject: 'A reminder to please complete your review',
        });

        const historyModal = await openReviewHistory(managerPage, row);
        await expect(historyLine(historyModal, 'Notified')).toHaveCount(1);
        await expect(historyLine(historyModal, 'Reminder')).toHaveCount(1);
        await closeSideWindow(historyModal);

        // "Review Details" on the reminded request: the dated line reads
        // "Reminded: {date and time}"; "Cancel" leaves the row "Overdue".
        const details = new ReadReviewWindow(managerPage);
        await details.openFromMenu(row);
        await expect(details.datedLine('Reminded')).toHaveText(new RegExp(`^\\s*Reminded:\\s*${DATE_TIME}\\s*$`));
        await details.cancel();
        await expect(statusTitle(row)).toHaveText('Overdue');

        // The overdue review: the accepted reviewer's row reads "Overdue" in
        // red with "Review due: {date}" and its button "Send Reminder"; this
        // time the window's "Review Schedule" reads "Editor's Request",
        // "Review Acceptance Date" and "Review Due Date" (no "Response Due
        // Date"); sending shows "Notification sent." and the accepted
        // reviewer's mailbox holds the reminder.
        await expect(statusTitle(acceptedRow)).toHaveText('Overdue');
        await expect(statusTitle(acceptedRow)).toHaveClass(/text-negative/);
        await expect(acceptedRow).toContainText(`Review due: ${ymd(daysFromNow(-1))}`);
        const acceptedReminder = await openSendReminder(managerPage, acceptedRow);
        await expect(acceptedReminder.locator('input[name="reviewerName"]')).toHaveValue(
            new RegExp(`${acceptedReviewer}.*${acceptedReviewer}@mail\\.test`)
        );
        await expect(reviewScheduleLabels(acceptedReminder)).toHaveText([
            "Editor's Request",
            'Review Acceptance Date',
            'Review Due Date',
        ]);
        await expect(acceptedReminder.locator('form#sendReminderForm').getByText('Response Due Date')).toHaveCount(0);
        // The first reminder's notice has expired before the second is read.
        await expect(toasts(managerPage)).toHaveText('', {timeout: 30_000});
        await submitSendReminder(managerPage, acceptedReminder);
        await expect(notice(managerPage, 'Notification sent.')).toBeVisible({timeout: 30_000});
        await pkpMail.find({
            to: `${acceptedReviewer}@mail.test`,
            subject: 'A reminder to please complete your review',
        });

        // "Email Reviewer" on the on-schedule row: "To" shows the reviewer's
        // name; the typed subject and body reach their mailbox.
        const controlRow = workflow.panelRow('Reviewers', onTimeReviewer);
        await expect(controlRow).toBeVisible();
        await clickRowAction(managerPage, controlRow, 'Email Reviewer');
        const emailModal = legacyModal(managerPage, 'emailReviewerForm');
        await expect(emailModal.locator('input[name="user"]')).toHaveValue(new RegExp(onTimeReviewer), {
            timeout: 30_000,
        });
        await emailModal.locator('input[name="subject"]').fill('A question about your review');
        await typeRichText(managerPage, 'message', '<p>Will you meet the review date?</p>');
        await emailModal.getByRole('button', {name: 'Send Email', exact: true}).click();
        await expect(emailModal.locator('form#emailReviewerForm')).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(managerPage);
        await pkpMail.find({
            to: `${onTimeReviewer}@mail.test`,
            subject: 'A question about your review',
            contains: 'Will you meet the review date?',
        });

        // Control: the on-schedule row, reading "Request Sent", offers no
        // "Send Reminder" button.
        await expect(controlRow).toContainText('Request Sent');
        await expect(controlRow.getByRole('button', {name: 'More Actions'})).toBeVisible();
        await expect(controlRow.getByRole('button', {name: 'Send Reminder', exact: true})).toHaveCount(0);
    });

    test('S8: log a response on the reviewer\'s behalf', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const {submissionId} = await seedInReview(ojsApi, tag, {
            reviewers: [{username: 'reviewer.julia', status: 'invited'}],
        });

        const editorPage = await (await asUser('editor.diana')).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        const row = workflow.panelRow('Reviewers', 'Julia Reviewer');
        await expect(row).toBeVisible();

        await clickRowAction(editorPage, row, 'Log Response');
        const logModal = editorPage
            .getByRole('dialog')
            .filter({hasText: 'Record the response on behalf of the reviewer'});
        await expect(logModal).toBeVisible({timeout: 30_000});
        await logModal
            .getByRole('radio', {name: 'Reviewer has accepted the invitation to review'})
            .check();
        await logModal.getByRole('button', {name: 'Log Response', exact: true}).click();
        await expect(logModal).toBeHidden({timeout: 30_000});

        // The row reads "Request Accepted" with the review due date.
        await editorPage.reload();
        await workflow.expectOpen();
        await expect(row).toContainText('Request Accepted');
        // Seeded review due = today + the journal's review weeks (4 on the
        // baseline journal) — the Add Reviewer form's own arithmetic.
        await expect(row).toContainText(`Review due: ${ymd(daysFromNow(4 * 7))}`);

        // Control: "Log Response" is gone from the menu (bounded by the
        // always-offered "Email Reviewer" in the same menu).
        const menu = await openRowMenu(editorPage, row);
        await expect(menu.getByRole('menuitem', {name: 'Email Reviewer'})).toBeVisible();
        await expect(menu.getByRole('menuitem', {name: 'Log Response'})).toHaveCount(0);
    });

    test('S9: read, rate, confirm, thank', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(540_000);
        const tag = makeTag('s9', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const reviewer = `rev${tag}`;
        const unanswered = `revb${tag}`;
        const title = `Submission ${tag}`;
        const formTitle = `Form ${tag}`;
        const SHARED = `Shared comment ${tag}`;
        const PRIVATE = `Private remark ${tag}`;
        const SECOND = `Second comment ${tag}`;
        // Scratch journal: private toast queue + throwaway thank-you mailbox,
        // and an active review form for the Edit window's select.
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer']},
                {username: unanswered, roles: ['externalReviewer']},
            ],
            reviewForms: [{title: formTitle, elements: [{question: `Question ${tag}`, type: 'textarea'}]}],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            reviewers: [
                {username: reviewer, status: 'accepted'},
                {username: unanswered, status: 'invited'},
            ],
        });

        // The reviewer's Tasks panel holds "Review pending." (the control
        // for its disappearance below), then they submit a review with both
        // comment blocks.
        const reviewerPage = await (await asUser(reviewer)).newPage();
        await reviewerPage.goto(`/index.php/${tag}/dashboard/reviewAssignments`);
        const before = await openTaskRows(reviewerPage, REVIEW_PENDING, title);
        await expect(before.rows.first()).toBeVisible({timeout: 30_000});
        await before.tasks.close();
        await performReview(reviewerPage, tag, submissionId, {comments: SHARED, privateComments: PRIVATE});

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const row = workflow.panelRow('Reviewers', reviewer);
        const secondRow = workflow.panelRow('Reviewers', unanswered);
        const win = new ReadReviewWindow(managerPage);
        const expectComments = async () => {
            await expect(win.comment('For author and editor')).toContainText(SHARED);
            await expect(win.comment('For author and editor')).not.toContainText(PRIVATE);
            await expect(win.comment('For editor')).toContainText(PRIVATE);
            await expect(win.comment('For editor')).not.toContainText(SHARED);
        };

        // "Read Review" on the "Review Submitted" row: the window "Review:
        // {title}" with the reviewer's name, the guidance, "Completed: {date
        // and time}" and the comments split into their two headed blocks.
        await expect(statusTitle(row)).toHaveText('Review Submitted');
        await win.openFromRow(row);
        await win.expectTitle(`Review: ${title}`);
        await expect(win.reviewerName()).toHaveText(reviewer);
        await expect(
            win.form().getByText(
                'Once this review has been read, press "Confirm" to indicate that the review process may proceed. ' +
                    'If the reviewer has submitted their review elsewhere, you may upload the file below and then ' +
                    'press "Confirm" to proceed.'
            )
        ).toBeVisible();
        await expect(win.datedLine('Completed')).toHaveText(new RegExp(`^\\s*Completed:\\s*${DATE_TIME}\\s*$`));
        await expectComments();

        // The row after the window closes: "Review Viewed", also after a
        // reload.
        await win.cancel();
        await expect(statusTitle(row)).toHaveText('Review Viewed');
        await managerPage.reload();
        await workflow.expectOpen();
        await expect(statusTitle(row)).toHaveText('Review Viewed', {timeout: 30_000});

        // "Edit" after submission: no "Review Form" select (the review type
        // is the same window's positive read; the select itself is read in
        // the second row's window below).
        const editAfter = await openEditReview(managerPage, row);
        await expect(reviewTypeRadio(editAfter, 'Anonymous Reviewer/Anonymous Author')).toBeChecked();
        await expect(reviewFormSelect(editAfter)).toHaveCount(0);
        await closeSideWindow(editAfter);

        // The unanswered row: no button where the first row shows "Read
        // Review" (the name column is a row header, so the "Actions" cell is
        // the third cell), and its "Edit" still offers the select.
        const actions = (r) => r.getByRole('cell').nth(2).getByRole('button');
        await expect(statusTitle(secondRow)).toHaveText('Request Sent');
        await expect(actions(row)).toHaveText(['Read Review']);
        await expect(actions(secondRow)).toHaveCount(0);
        const editUnanswered = await openEditReview(managerPage, secondRow);
        await expect(reviewFormSelect(editUnanswered)).toBeVisible();
        await expect(reviewFormSelect(editUnanswered).locator('option', {hasText: formTitle})).toHaveCount(1);
        await closeSideWindow(editUnanswered);

        // "Review Details" on the unanswered request: "Notified: {date and
        // time}"; "Cancel" leaves the row "Request Sent".
        await win.openFromMenu(secondRow);
        await win.expectTitle(`Review Details: ${title}`);
        await expect(win.datedLine('Notified')).toHaveText(new RegExp(`^\\s*Notified:\\s*${DATE_TIME}\\s*$`));
        await win.cancel();
        await expect(statusTitle(secondRow)).toHaveText('Request Sent');

        // "Reviewer rating" and "Confirm": four stars, then "Confirm" closes
        // the window with no question and no notice (the toast area, read
        // the same way with the thank-you's notice below).
        await win.openFromRow(row);
        await win.expectRating(0);
        await win.rate(4);
        await win.confirm();
        await expect(statusTitle(row)).toHaveText('Complete');
        await expect(toasts(managerPage)).toHaveText('');
        await expect(actions(row)).toHaveText(['Thank Reviewer', 'Revert Decision']);

        // "Confirm" on a "Complete" row: the same review in the window
        // "Review Details: {title}", the four stars still chosen; the row
        // stays "Complete" and the activity log lists the confirmation.
        await win.openFromMenu(row);
        await win.expectTitle(`Review Details: ${title}`);
        await expectComments();
        await win.expectRating(4);
        await win.confirm();
        await expect(statusTitle(row)).toHaveText('Complete');
        expect(await activityEvents(managerPage, workflow)).toContain(
            `Editor ${manager} has confirmed a review for the round 1 review for submission ${submissionId}.`
        );

        // The reviewer's side: no "Review pending." for the submission any
        // more (read the same way as the control above).
        await reviewerPage.goto(`/index.php/${tag}/dashboard/reviewAssignments`);
        const afterComplete = await openTaskRows(reviewerPage, REVIEW_PENDING, title);
        await expect(afterComplete.rows).toHaveCount(0);
        await afterComplete.tasks.close();

        // "Thank Reviewer": the notice, the row, the mailbox and the row's
        // "History" with its five dated lines.
        const openThank = async (r) => {
            await pastSideModalCloseWindow(managerPage);
            await r.getByRole('button', {name: 'Thank Reviewer', exact: true}).click();
            const modal = legacyModal(managerPage, 'sendThankYouForm');
            await expect(modal.locator('form#sendThankYouForm')).toBeVisible({timeout: 30_000});
            const message = modal.frameLocator('iframe').first().locator('body');
            await expect(message).not.toBeEmpty({timeout: 30_000});
            await waitForLegacyFormSettled(managerPage, modal);
            return {modal, message};
        };
        const pressThank = async (modal, text) => {
            await modal
                .locator('form#sendThankYouForm')
                .getByRole('button', {name: 'Thank Reviewer', exact: true})
                .click();
            await expect(toasts(managerPage).getByText(text)).toBeVisible({timeout: 30_000});
            await expect(modal).toHaveCount(0, {timeout: 30_000});
            await waitForJQueryIdle(managerPage);
        };
        const thank = await openThank(row);
        await pressThank(thank.modal, 'Thank you email sent to reviewer.');
        await expect(statusTitle(row)).toHaveText('Reviewer Thanked');
        await pkpMail.find({to: `${reviewer}@mail.test`, subject: 'Thank you for your review'});
        const thankedHistory = await openReviewHistory(managerPage, row);
        for (const label of ['Assigned', 'Notified', 'Confirm', 'Completed', 'Acknowledged']) {
            await expect(historyLine(thankedHistory, label)).toHaveCount(1);
        }
        await closeSideWindow(thankedHistory);

        // "Confirm" on a "Reviewer Thanked" row changes nothing.
        await win.openFromMenu(row);
        await win.confirm();
        await expect(statusTitle(row)).toHaveText('Reviewer Thanked');

        // "Revert Decision": "Unconsider this Review" confirmed, the row is
        // back at "Review Viewed" with no notice; the comments are unchanged,
        // the activity log lists the revert and "History" still lists
        // "Acknowledged".
        await expect(toasts(managerPage)).toHaveText('', {timeout: 30_000});
        await revertReviewDecision(managerPage, row);
        await expect(statusTitle(row)).toHaveText('Review Viewed', {timeout: 30_000});
        await expect(toasts(managerPage)).toHaveText('');
        await win.openFromRow(row);
        await expectComments();
        await win.cancel();
        expect(await activityEvents(managerPage, workflow)).toContain(
            `${manager} has marked the round 1 review for submission ${submissionId} as unconsidered.`
        );
        const revertedHistory = await openReviewHistory(managerPage, row);
        await expect(historyLine(revertedHistory, 'Acknowledged')).toHaveCount(1);
        await closeSideWindow(revertedHistory);

        // Confirmed again after the revert: "Reviewer Thanked" at once, with
        // "Revert Decision" alone.
        await win.openFromRow(row);
        await win.confirm();
        await expect(statusTitle(row)).toHaveText('Reviewer Thanked');
        await expect(actions(row)).toHaveText(['Revert Decision']);

        // The second reviewer's review: their request still offers "Respond
        // to request"; they accept it and submit.
        const secondPage = await (await asUser(unanswered)).newPage();
        const secondList = new ReviewerAssignmentsPage(secondPage, tag);
        await secondList.goto();
        await expect(secondList.rowAction(secondList.row(title), 'Respond to request')).toBeVisible();
        await performReview(secondPage, tag, submissionId, {comments: SECOND});

        // "Revert Decision" on "Complete": "Read Review" (the row's status is
        // not read first: *Submissions dashboard* A29) and "Confirm", the row
        // "Complete"; reverted, it reads "Review Submitted" with no notice,
        // the comments unchanged, and still does after "Cancel".
        await managerPage.reload();
        await workflow.expectOpen();
        await win.openFromRow(secondRow);
        await win.confirm();
        await expect(statusTitle(secondRow)).toHaveText('Complete');
        await expect(toasts(managerPage)).toHaveText('', {timeout: 30_000});
        await revertReviewDecision(managerPage, secondRow);
        await expect(statusTitle(secondRow)).toHaveText('Review Submitted', {timeout: 30_000});
        await expect(toasts(managerPage)).toHaveText('');
        await win.openFromRow(secondRow);
        await expect(win.comment('For author and editor')).toContainText(SECOND);
        await win.cancel();
        await expect(statusTitle(secondRow)).toHaveText('Review Submitted');

        // "Close" in "Thank Reviewer": confirmed again, "Many thanks." typed
        // at the end of the message and "Do not send email to Reviewer."
        // ticked; "Close" asks first, and "Cancel" keeps the window with the
        // changed message.
        await win.openFromRow(secondRow);
        await win.confirm();
        await expect(statusTitle(secondRow)).toHaveText('Complete');
        await expect(actions(secondRow).filter({hasText: 'Thank Reviewer'})).toHaveCount(1);
        const second = await openThank(secondRow);
        await second.message.click();
        await managerPage.keyboard.press('Control+End');
        await managerPage.keyboard.type(' Many thanks.');
        await second.modal.locator('input[name="skipEmail"]').check();
        expect(await closeWindowAsking(managerPage, second.modal, {answer: 'dismiss'})).toBe(FORM_CHANGED);
        await expect(second.modal.locator('form#sendThankYouForm')).toBeVisible();
        await expect(second.message).toContainText('Many thanks.');

        // Thank without email: with the box ticked, "Thank Reviewer" in the
        // window; the notice says so and the row reads "Reviewer Thanked".
        await expect(second.modal.locator('input[name="skipEmail"]')).toBeChecked();
        await pressThank(second.modal, 'Review marked as acknowledged. Email not sent.');
        await expect(statusTitle(secondRow)).toHaveText('Reviewer Thanked');

        // Control: the second reviewer's mailbox holds no thank-you while the
        // first reviewer's holds one (read the same way; the skip thank's
        // own response bounds the silence).
        expect(await pkpMail.count({to: `${reviewer}@mail.test`, subject: 'Thank you for your review'})).toBe(1);
        expect(await pkpMail.count({to: `${unanswered}@mail.test`, subject: 'Thank you for your review'})).toBe(0);
        expect(await pkpMail.count({to: `${unanswered}@mail.test`, contains: 'Thank you'})).toBe(0);
    });

    test('S10: download the review', async ({asUser, browser, baseURL, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s10', testInfo);
        const editor = `mgr${tag}`;
        const author = `au${tag}`;
        const freeReviewer = {username: `rev${tag}`, givenName: 'Noor', familyName: `Noform${tag}`};
        const formReviewer = {username: `revb${tag}`, givenName: 'Fay', familyName: `Formed${tag}`};
        const waitingReviewer = {username: `revc${tag}`, givenName: 'Wim', familyName: `Waiting${tag}`};
        const nameOf = (person) => `${person.givenName} ${person.familyName}`;
        const REPORT = 'reviewer-report.pdf';
        const formTitle = `Form ${tag}`;
        const DESCRIPTION = 'What does the work do well?';
        const STRENGTHS = 'A clear argument.';
        const CONCERNS = 'Check the sample size.';
        const QUALITY = 'Overall quality';
        const SHARED = `Shared comment ${tag}`;
        const PRIVATE = `Private remark ${tag}`;
        // Scratch journal with an active review form of three questions:
        // "Strengths" required and described, "Concerns" not included in the
        // message to the author, "Overall quality" a choice of three.
        await ojsApi.createContext({
            tag,
            users: [
                {username: editor, roles: ['manager']},
                {username: author, roles: ['author']},
                {...freeReviewer, roles: ['externalReviewer']},
                {...formReviewer, roles: ['externalReviewer']},
                {...waitingReviewer, roles: ['externalReviewer']},
            ],
            reviewForms: [{
                title: formTitle,
                elements: [
                    {question: 'Strengths', description: DESCRIPTION, type: 'smalltextfield', required: true},
                    {question: 'Concerns', type: 'smalltextfield', included: false},
                    {question: QUALITY, type: 'radiobuttons', options: ['Good', 'Fair', 'Poor']},
                ],
            }],
        });
        // Both reviewers accepted and submitting on their own screens: the
        // first without a form, with both comment blocks (a `completed` seed
        // carries the author-and-editor block only); the second on the form
        // (a `completed` seed on a form saves no answers, A56). The third
        // Reviewer's request on the same form stays unanswered.
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            reviewers: [
                {username: freeReviewer.username, status: 'accepted'},
                {username: formReviewer.username, status: 'accepted', reviewForm: formTitle},
                {username: waitingReviewer.username, status: 'invited', reviewForm: formTitle},
            ],
        });

        // The first Reviewer attaches "reviewer-report.pdf" under "Reviewer
        // Files" on step 3 before the submit (Reviewer's review's upload).
        const freePage = await (await asUser(freeReviewer.username)).newPage();
        const freeWizard = new ReviewWizardPage(freePage, tag);
        await freeWizard.goto(submissionId);
        await freeWizard.accept();
        await freeWizard.continueToStep3();
        await freeWizard.expectReviewerFilesSettled();
        await freeWizard.uploadReviewerFile(REPORT);
        await freeWizard.typeComments(SHARED);
        await freeWizard.typePrivateComments(PRIVATE);
        await freeWizard.chooseRecommendation('Accept Submission');
        await freeWizard.submitReview();
        await freeWizard.expectCompleted();

        const formPage = await (await asUser(formReviewer.username)).newPage();
        const wizard = new ReviewWizardPage(formPage, tag);
        await wizard.goto(submissionId);
        await wizard.accept();
        await wizard.continueToStep3();
        // The reviewer's step 3 shows the form's title: the control for the
        // editor's window below, which does not.
        await expect(wizard.step3Form.getByRole('heading', {name: formTitle})).toBeVisible();
        await formAnswerBox(wizard, 'Strengths').fill(STRENGTHS);
        await formAnswerBox(wizard, 'Concerns').fill(CONCERNS);
        await wizard.formRadio('Fair').check();
        await wizard.chooseRecommendation('Accept Submission');
        await wizard.submitReview();
        await wizard.expectCompleted();

        const editorPage = await (await asUser(editor)).newPage();
        const workflow = new WorkflowPage(editorPage, tag);
        await workflow.gotoEditorial(submissionId);
        const freeRow = workflow.panelRow('Reviewers', nameOf(freeReviewer));
        const formRow = workflow.panelRow('Reviewers', nameOf(formReviewer));
        const waitingRow = workflow.panelRow('Reviewers', nameOf(waitingReviewer));
        await expect(statusTitle(freeRow)).toHaveText('Review Submitted');
        await expect(statusTitle(formRow)).toHaveText('Review Submitted');
        // A reviewer's letter in the author's file stands for the row's place
        // in the panel, whose order is not fixed (A83, A84): opening a review for
        // the first time can move its row, so the place is read on a fresh
        // landing after the download, with no other window opened between.
        const letterOf = async (person) => {
            await workflow.gotoEditorial(submissionId);
            await expect(workflow.panelRow('Reviewers', nameOf(person))).toBeVisible({timeout: 30_000});
            const names = await workflow.panel('Reviewers').getByRole('rowheader').allInnerTexts();
            expect(names).toHaveLength(3);
            return 'ABC'[names.findIndex((name) => name.includes(nameOf(person)))];
        };

        // The first review's window: both comment blocks, and both PDFs
        // download.
        const win = new ReadReviewWindow(editorPage);
        const downloadPdf = async (label) => {
            const download = await win.downloadReview(label);
            expect(download.suggestedFilename()).toMatch(/\.pdf$/i);
            return squeezed(await pdfText(browser, baseURL, await download.path()));
        };
        await win.openFromRow(freeRow);
        await expect(win.commentsHeading()).toBeVisible();
        const authorPdf = await downloadPdf(REVIEW_FORM_DOWNLOADS.authorPdf);
        const editorPdf = await downloadPdf(REVIEW_FORM_DOWNLOADS.editorPdf);

        // The author-only file omits the editor-only remarks and the
        // reviewer's name (the letter in its place is read below), with the
        // author-facing block as its positive read.
        expect(authorPdf).toContain(squeezed(SHARED));
        expect(authorPdf).not.toContain(squeezed(PRIVATE));
        expect(authorPdf).not.toContain(squeezed(freeReviewer.familyName));

        // Control: the full PDF carries both comment blocks and the
        // reviewer's name.
        expect(editorPdf).toContain(squeezed(SHARED));
        expect(editorPdf).toContain(squeezed(PRIVATE));
        expect(editorPdf).toContain(squeezed(`Reviewer: ${nameOf(freeReviewer)}`));

        // "Reviewer Files": the group lists "reviewer-report.pdf"; its name
        // downloads the file; its row's arrow offers the three entries.
        await win.expectFiles([REPORT]);
        expect((await win.downloadFile(REPORT)).suggestedFilename()).toBe(REPORT);
        const fileActions = await win.fileActions(REPORT);
        await expect(fileActions.getByRole('link')).toHaveText([/More Information/, /Edit/, /Delete/]);

        // The author-only file calls the reviewer by the letter of the row's
        // place in the panel.
        await win.cancel();
        expect(authorPdf).toContain(`Reviewer:${await letterOf(freeReviewer)}Completed`);

        // The form review: "Strengths" with its description, "*" and its
        // answer, "Concerns" with its answer and no "*", "Overall quality"
        // with its three options and "Fair" picked; neither the form's title
        // nor a "Reviewer Comments" heading (the first window, read the same
        // way, showed that heading).
        await win.openFromRow(formRow);
        await expect(win.questionLabel('Strengths')).toHaveText(/^\s*Strengths\s*\*\s*$/);
        await expect(win.questionDescription('Strengths')).toHaveText(DESCRIPTION);
        await expect(win.answerBox('Strengths')).toHaveValue(STRENGTHS);
        await expect(win.questionLabel('Concerns')).toHaveText(/^\s*Concerns\s*$/);
        await expect(win.answerBox('Concerns')).toHaveValue(CONCERNS);
        const options = win.question(QUALITY).getByRole('radio');
        await expect(options).toHaveCount(3);
        for (const [i, option] of ['Good', 'Fair', 'Poor'].entries()) {
            await expect(options.nth(i)).toHaveAccessibleName(option);
            await expect(options.nth(i)).toBeChecked({checked: option === 'Fair'});
        }
        await expect(win.form()).not.toContainText(formTitle);
        await expect(win.commentsHeading()).toHaveCount(0);

        // The form review's files: all four entries download, the XML ones
        // after the PDFs (A49). The author-only files list "Strengths" with
        // its answer and leave out "Concerns"; the full ones list both.
        const downloadXml = async (label) => {
            const download = await win.downloadReview(label);
            expect(download.suggestedFilename()).toMatch(/\.xml$/i);
            return squeezed(fs.readFileSync(await download.path(), 'utf8'));
        };
        const formItem = (question, answer) =>
            squeezed(`<meta-name>${question}</meta-name><meta-value>${answer}</meta-value>`);
        const formAuthorPdf = await downloadPdf(REVIEW_FORM_DOWNLOADS.authorPdf);
        expect(formAuthorPdf).toContain(squeezed(`Strengths${DESCRIPTION}${STRENGTHS}`));
        expect(formAuthorPdf).not.toContain('Concerns');
        expect(formAuthorPdf).not.toContain(squeezed(CONCERNS));
        const formEditorPdf = await downloadPdf(REVIEW_FORM_DOWNLOADS.editorPdf);
        expect(formEditorPdf).toContain(squeezed(`Strengths${DESCRIPTION}${STRENGTHS}`));
        expect(formEditorPdf).toContain(squeezed(`Concerns${CONCERNS}`));
        const authorXml = await downloadXml(REVIEW_FORM_DOWNLOADS.authorXml);
        expect(authorXml).toContain(formItem('Strengths', STRENGTHS));
        expect(authorXml).not.toContain('Concerns');
        expect(authorXml).not.toContain(squeezed(CONCERNS));
        const editorXml = await downloadXml(REVIEW_FORM_DOWNLOADS.editorXml);
        expect(editorXml).toContain(formItem('Strengths', STRENGTHS));
        expect(editorXml).toContain(formItem('Concerns', CONCERNS));

        // The form request not yet answered: "Notified: {date and time}",
        // with neither question and no "Reviewer Comments" heading (the
        // settled window's dated line the positive read).
        await win.cancel();
        await win.openFromMenu(waitingRow);
        await expect(win.datedLine('Notified')).toHaveText(new RegExp(`^\\s*Notified:\\s*${DATE_TIME}\\s*$`));
        await expect(win.form()).not.toContainText('Strengths');
        await expect(win.form()).not.toContainText('Concerns');
        await expect(win.commentsHeading()).toHaveCount(0);
        await win.cancel();
    });

    test('S11: unassign before, cancel after', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s11', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const unanswered = `rev${tag}`;
        const accepted = `revb${tag}`;
        const title = `Submission ${tag}`;
        // Scratch journal: private toast queue + throwaway notice mailboxes.
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
                {username: unanswered, roles: ['externalReviewer']},
                {username: accepted, roles: ['externalReviewer']},
            ],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            reviewers: [
                {username: unanswered, status: 'invited'},
                {username: accepted, status: 'accepted'},
            ],
        });

        // The unanswered reviewer's Tasks panel holds "Review pending." (the
        // control for its disappearance).
        const reviewerPage = await (await asUser(unanswered)).newPage();
        await reviewerPage.goto(`/index.php/${tag}/dashboard/reviewAssignments`);
        const before = await openTaskRows(reviewerPage, REVIEW_PENDING, title);
        await expect(before.rows.first()).toBeVisible({timeout: 30_000});
        await before.tasks.close();

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const unansweredRow = workflow.panelRow('Reviewers', unanswered);
        const acceptedRow = workflow.panelRow('Reviewers', accepted);
        await expect(unansweredRow).toBeVisible();
        await expect(acceptedRow).toBeVisible();

        // Before a response the entry reads "Unassign Reviewer"; the window
        // shows the notice under "Email to be sent to reviewer", with no
        // choice of template, and the skip box; removing deletes the row
        // outright.
        await clickRowAction(managerPage, unansweredRow, 'Unassign Reviewer');
        const unassignModal = legacyModal(managerPage, 'unassignReviewerForm');
        await expect(unassignModal.getByText('Email to be sent to reviewer')).toBeVisible({
            timeout: 30_000,
        });
        await expect(unassignModal.locator('.tox-tinymce')).toHaveCount(1, {timeout: 30_000});
        await expect(unassignModal.frameLocator('iframe').first().locator('body')).not.toBeEmpty({timeout: 30_000});
        await expect(unassignModal.locator('select')).toHaveCount(0);
        await expect(unassignModal.locator('input[name="skipEmail"]')).toBeVisible();
        await expect(unassignModal.getByText('Do not send email to Reviewer.')).toBeVisible();
        await waitForLegacyFormSettled(managerPage, unassignModal);
        await unassignModal
            .locator('form#unassignReviewerForm')
            .getByRole('button', {name: 'Unassign Reviewer', exact: true})
            .click();
        await expect(notice(managerPage, 'Reviewer removed.')).toBeVisible({timeout: 30_000});
        await expect(unassignModal.locator('form#unassignReviewerForm')).toBeHidden({
            timeout: 30_000,
        });
        await waitForJQueryIdle(managerPage);
        await managerPage.reload();
        await workflow.expectOpen();
        await expect(acceptedRow).toBeVisible();
        await expect(unansweredRow).toHaveCount(0);

        // The unassigned reviewer's side: the email "Request for Review
        // Cancelled", and no "Review pending." task any more (read the same
        // way as the control above).
        await pkpMail.find({to: `${unanswered}@mail.test`, subject: 'Request for Review Cancelled'});
        await reviewerPage.goto(`/index.php/${tag}/dashboard/reviewAssignments`);
        const after = await openTaskRows(reviewerPage, REVIEW_PENDING, title);
        await expect(after.rows).toHaveCount(0);
        await after.tasks.close();

        // After a response the same entry reads "Cancel Reviewer" (the
        // notice "Reviewer cancelled."); the row stays as "Request
        // Cancelled" (with its hover text), the menu offers "Reinstate
        // Reviewer" and none of "Review Details", "Edit" and "Cancel
        // Reviewer", and the mailbox holds the same email.
        await clickRowAction(managerPage, acceptedRow, 'Cancel Reviewer');
        const cancelModal = legacyModal(managerPage, 'unassignReviewerForm');
        await expect(cancelModal.locator('.tox-tinymce')).toHaveCount(1, {timeout: 30_000});
        await expect(cancelModal.frameLocator('iframe').first().locator('body')).not.toBeEmpty({timeout: 30_000});
        await waitForLegacyFormSettled(managerPage, cancelModal);
        await cancelModal
            .locator('form#unassignReviewerForm')
            .getByRole('button', {name: 'Cancel Reviewer', exact: true})
            .click();
        await expect(toasts(managerPage).getByText('Reviewer cancelled.')).toBeVisible({timeout: 30_000});
        await expect(cancelModal.locator('form#unassignReviewerForm')).toBeHidden({
            timeout: 30_000,
        });
        await waitForJQueryIdle(managerPage);
        await managerPage.reload();
        await workflow.expectOpen();
        await expect(statusTitle(acceptedRow)).toHaveText('Request Cancelled');
        await expect(statusTitle(acceptedRow)).toHaveAttribute('title', 'The editor cancelled this review request.');
        const cancelledMenu = await openRowMenu(managerPage, acceptedRow);
        await expect(cancelledMenu.getByRole('menuitem', {name: 'Reinstate Reviewer'})).toBeVisible();
        await expect(cancelledMenu.getByRole('menuitem', {name: 'Email Reviewer'})).toBeVisible();
        await expect(cancelledMenu.getByRole('menuitem', {name: 'Review Details'})).toHaveCount(0);
        await expect(cancelledMenu.getByRole('menuitem', {name: 'Edit', exact: true})).toHaveCount(0);
        await expect(cancelledMenu.getByRole('menuitem', {name: 'Cancel Reviewer'})).toHaveCount(0);
        await closeRowMenu(managerPage, acceptedRow);
        await pkpMail.find({to: `${accepted}@mail.test`, subject: 'Request for Review Cancelled'});

        // The activity log lists the two removals, one with each Reviewer's
        // name.
        const cleared = (name) => `The round 1 review by ${name} for submission ${submissionId} has been cleared.`;
        const removals = (await activityEvents(managerPage, workflow)).filter((event) => / has been cleared\.$/.test(event));
        expect(removals.sort()).toEqual([cleared(unanswered), cleared(accepted)].sort());

        // The cancelled reviewer in the search: the entry shows they are on
        // the round already and offers no "Select Reviewer".
        const searchModal = await openAddReviewerModal(managerPage);
        const cancelledItem = await searchReviewerList(managerPage, searchModal, accepted);
        await expect(cancelledItem).toContainText('This reviewer has already been assigned to this review round.');
        await expect(cancelledItem.getByRole('button', {name: /^Show more details/})).toBeVisible();
        await expect(cancelledItem.getByRole('button', {name: /^Select /})).toHaveCount(0);
        await dismissAddReviewer(managerPage, searchModal);

        // Reinstate: the notice, the row back in the state its dates imply,
        // the reinstate notice in the mailbox and the log's line.
        await clickRowAction(managerPage, acceptedRow, 'Reinstate Reviewer');
        const reinstateModal = legacyModal(managerPage, 'reinstateReviewerForm');
        await expect(reinstateModal.frameLocator('iframe').first().locator('body')).not.toBeEmpty({timeout: 30_000});
        await waitForLegacyFormSettled(managerPage, reinstateModal);
        await reinstateModal
            .locator('form#reinstateReviewerForm')
            .getByRole('button', {name: 'Reinstate Reviewer', exact: true})
            .click();
        await expect(notice(managerPage, 'Reviewer reinstated.')).toBeVisible({timeout: 30_000});
        await expect(reinstateModal.locator('form#reinstateReviewerForm')).toBeHidden({
            timeout: 30_000,
        });
        await waitForJQueryIdle(managerPage);
        await managerPage.reload();
        await workflow.expectOpen();
        await expect(acceptedRow).toContainText('Request Accepted');
        await pkpMail.find({to: `${accepted}@mail.test`, subject: 'Can you still review something'});
        expect(await activityEvents(managerPage, workflow)).toContain(
            `The round 1 review by ${accepted} for submission ${submissionId} has been reinitiated.`
        );

        // Control: the reinstated row's menu again offers "Review Details",
        // "Edit" and "Cancel Reviewer", with no "Reinstate Reviewer".
        const reinstatedMenu = await openRowMenu(managerPage, acceptedRow);
        await expect(reinstatedMenu.getByRole('menuitem', {name: 'Review Details'})).toBeVisible();
        await expect(reinstatedMenu.getByRole('menuitem', {name: 'Edit', exact: true})).toBeVisible();
        await expect(reinstatedMenu.getByRole('menuitem', {name: 'Cancel Reviewer'})).toBeVisible();
        await expect(reinstatedMenu.getByRole('menuitem', {name: 'Reinstate Reviewer'})).toHaveCount(0);
        await closeRowMenu(managerPage, acceptedRow);
    });

    test('S12: decline, then ask again', async ({asUser, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s12', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const reviewer = `rev${tag}`;
        // Scratch journal with one-click reviewer access on: the resend's
        // notice needs a private toast queue.
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer']},
            ],
            review: {reviewerAccessKeysEnabled: true},
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            reviewers: [{username: reviewer, status: 'declined'}],
        });

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const row = workflow.panelRow('Reviewers', reviewer);

        // The declined row: its title, hover text, and a menu offering
        // "Resend Review Request" and no "Log Response".
        await expect(statusTitle(row)).toHaveText('Request Declined');
        await expect(statusTitle(row)).toHaveAttribute('title', 'The reviewer declined this review request.');
        const declinedMenu = await openRowMenu(managerPage, row);
        await expect(declinedMenu.getByRole('menuitem', {name: 'Resend Review Request'})).toBeVisible();
        await expect(declinedMenu.getByRole('menuitem', {name: 'Log Response'})).toHaveCount(0);
        await closeRowMenu(managerPage, row);

        // "Review Details" on the declined request: the dated line reads
        // "Confirmed: {date and time}"; "Cancel" leaves the row declined. Its
        // "History" lists "Declined".
        const details = new ReadReviewWindow(managerPage);
        await details.openFromMenu(row);
        await expect(details.datedLine('Confirmed')).toHaveText(new RegExp(`^\\s*Confirmed:\\s*${DATE_TIME}\\s*$`));
        await details.cancel();
        await expect(statusTitle(row)).toHaveText('Request Declined');
        const declinedHistory = await openReviewHistory(managerPage, row);
        await expect(historyLine(declinedHistory, 'Declined')).toHaveCount(1);
        await closeSideWindow(declinedHistory);

        // "Resend Review Request": the message, the skip box and fresh date
        // pickers preset from their configured intervals (4 weeks each on a
        // scratch journal); the preset "Review Due Date" is noted.
        await clickRowAction(managerPage, row, 'Resend Review Request');
        const resendModal = legacyModal(managerPage, 'resendRequestReviewerForm');
        await expect(resendModal.locator('.tox-tinymce')).toHaveCount(1, {timeout: 30_000});
        await expect(resendModal.locator('input[name="skipEmail"]')).toBeVisible();
        await expect(dueDateValue(resendModal, 'responseDueDate')).toHaveValue(ymd(daysFromNow(4 * 7)));
        await expect(dueDateValue(resendModal, 'reviewDueDate')).toHaveValue(ymd(daysFromNow(4 * 7)));
        const presetReviewDue = daysFromNow(4 * 7);

        // Inverted dates: the review due date a week out, before the response
        // due date; "Resend Review Request" is refused with the notice at the
        // top right and the window stays open (the browser alert that comes
        // with it is register A46, asserted neither way; Playwright
        // dismisses it).
        await pickDate(managerPage, resendModal, 'reviewDueDate', daysFromNow(7));
        await resendModal
            .locator('form#resendRequestReviewerForm')
            .getByRole('button', {name: 'Resend Review Request', exact: true})
            .click();
        await expect(notice(managerPage, INVERTED_DATES_NOTICE)).toBeVisible({timeout: 30_000});
        await waitForJQueryIdle(managerPage);
        await expect(resendModal.locator('form#resendRequestReviewerForm')).toBeVisible();
        await waitForLegacyFormSettled(managerPage, resendModal);

        // The resend: "Review Due Date" set back to its preset date.
        await pickDate(managerPage, resendModal, 'reviewDueDate', presetReviewDue);
        await expect(dueDateValue(resendModal, 'reviewDueDate')).toHaveValue(ymd(presetReviewDue));
        await resendModal
            .locator('form#resendRequestReviewerForm')
            .getByRole('button', {name: 'Resend Review Request', exact: true})
            .click();
        await expect(
            notice(managerPage, 'Request to reconsider the review assignment was sent.')
        ).toBeVisible({timeout: 30_000});
        await expect(resendModal.locator('form#resendRequestReviewerForm')).toBeHidden({
            timeout: 30_000,
        });
        await waitForJQueryIdle(managerPage);

        // The row reads "Request Resent" (its second line's date is register
        // A2 — asserted neither way) and the request counts as unanswered
        // again: the menu re-offers "Unassign Reviewer" and "Log Response".
        await managerPage.reload();
        await workflow.expectOpen();
        await expect(statusTitle(row)).toHaveText('Request Resent');
        const resentMenu = await openRowMenu(managerPage, row);
        await expect(resentMenu.getByRole('menuitem', {name: 'Unassign Reviewer'})).toBeVisible();
        await expect(resentMenu.getByRole('menuitem', {name: 'Log Response'})).toBeVisible();
        await closeRowMenu(managerPage, row);

        // "History" after the resend: "Notified" and no "Declined".
        const resentHistory = await openReviewHistory(managerPage, row);
        await expect(historyLine(resentHistory, 'Notified')).toHaveCount(1);
        expect((await historyLines(resentHistory)).filter((line) => /Declined/.test(line))).toEqual([]);
        await closeSideWindow(resentHistory);

        // The reviewer's mailbox holds the reconsider request, whose review
        // link asks the signed-out reviewer to log in.
        const resent = await pkpMail.find({
            to: `${reviewer}@mail.test`,
            subject: 'Requesting your review again',
        });
        await expectReviewLinkAsksLogin(browser, baseURL, await pkpMail.fullMessage(resent.ID));

        // The activity log: one resend line, naming the round, the reviewer
        // and the submission's own number (the whole Event cell is read).
        const log = new ActivityLogWindow(managerPage, workflow.frame);
        await log.open();
        await expect
            .poll(async () =>
                (await log.historyLines())
                    .map((line) => line.event)
                    .filter((event) => event.startsWith('Resent the request to review'))
            )
            .toEqual([
                `Resent the request to review in round 1 to ${reviewer} for submission ${submissionId}.`,
            ]);
        await log.close();
    });

    test('S14: the recommendation runs through the table', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s14', testInfo);
        const title = `Submission ${tag}`;
        // Two reviews seeded submitted, each with its recommendation; the
        // second one stays unread for the dashboard's "View unread
        // recommendation" (fn s).
        const {submissionId} = await seedInReview(ojsApi, tag, {
            reviewers: [
                {username: 'reviewer.adam', status: 'completed', recommendation: 'accept'},
                {username: 'reviewer.julia', status: 'completed', recommendation: 'pendingRevisions'},
            ],
        });

        const editorPage = await (await asUser('editor.diana')).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        const row = workflow.panelRow('Reviewers', 'Adam Reviewer');
        const win = new ReadReviewWindow(editorPage);
        await win.openFromRow(row);
        await win.confirm();

        // The status cell: the reviewer's recommendation under "Complete".
        await expect(statusTitle(row)).toHaveText('Complete');
        await expect(statusCell(row)).toContainText('Recommendation: Accept Submission');

        // "Review Details": the "Recommendation:" line, and the select under
        // "Set or adjust the reviewer recommendation." preset to it.
        await win.openFromMenu(row);
        await expect(win.recommendationLine()).toHaveText(/^\s*Recommendation:\s*Accept Submission\s*$/);
        await expect(win.recommendationSection()).toContainText('Set or adjust the reviewer recommendation.');
        await win.expectRecommendation('Accept Submission');
        await win.cancel();

        // The dashboard's "View unread recommendation": the second
        // Reviewer's indicator in the submission's entry opens a popover
        // whose button opens the "Review Details: {title}" window, the one
        // the Reviewers panel opens, with that Reviewer's recommendation.
        const dash = new EditorialDashboardPage(editorPage, JOURNAL);
        const openFromPopover = async (button) => {
            await dash.goto();
            await dash.searchFor(tag);
            const entry = dash.row(tag);
            await expect(entry).toBeVisible({timeout: 30_000});
            const popover = await dash.openActivityPopoverFor(entry, /Review completed on/, 'Julia Reviewer');
            await popover.getByRole('button', {name: button, exact: true}).click();
            await win.expectLoaded();
            await win.expectTitle(`Review Details: ${title}`);
            await expect(win.reviewerName()).toHaveText('Julia Reviewer');
            await expect(win.recommendationLine()).toHaveText(/^\s*Recommendation:\s*Revisions Required\s*$/);
        };
        await openFromPopover('View unread recommendation');

        // The dashboard's "View recommendation": "Cancel", the dashboard
        // loaded again, and the same indicator now offers it, opening the
        // same window.
        await win.cancel();
        await openFromPopover('View recommendation');
        await win.cancel();
    });

    test('S16: what the reviewer wrote stays; what an editor adds', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s16', testInfo);
        const editor = `ed${tag}`;
        const author = `au${tag}`;
        const reviewer = `rev${tag}`;
        const UPLOADED = 'editor-notes.pdf';
        const RENAMED = 'Editor scan.pdf';
        const PRIVATE = `Private remark ${tag}`;
        const paragraphs = Array.from(
            {length: 9},
            (_, i) => `Paragraph ${i + 1} of the comment ${tag}: the argument needs one more source here.`
        );
        // Scratch journal; the Reviewer submits on their own screen, so the
        // review carries both comment blocks (a review seeded `completed`
        // carries the "For author and editor" block only), the first of
        // several paragraphs, and "Accept Submission".
        await ojsApi.createContext({
            tag,
            users: [
                {username: editor, roles: ['editor']},
                {username: author, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer']},
            ],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            reviewers: [{username: reviewer, status: 'accepted'}],
        });
        const reviewerPage = await (await asUser(reviewer)).newPage();
        const wizard = new ReviewWizardPage(reviewerPage, tag);
        await wizard.goto(submissionId);
        await wizard.accept();
        await wizard.continueToStep3();
        await wizard.expectReviewerFilesSettled();
        await wizard.typeCommentParagraphs(paragraphs);
        await wizard.typePrivateComments(PRIVATE);
        await wizard.chooseRecommendation('Accept Submission');
        await wizard.submitReview();
        await wizard.expectCompleted();

        const editorPage = await (await asUser(editor)).newPage();
        const workflow = new WorkflowPage(editorPage, tag);
        await workflow.gotoEditorial(submissionId);
        const row = workflow.panelRow('Reviewers', reviewer);
        const win = new ReadReviewWindow(editorPage);
        const shared = win.comment('For author and editor');
        const editorOnly = win.comment('For editor');
        const expectAsSubmitted = async () => {
            await expect(shared.locator('p')).toHaveText(paragraphs);
            await expect(editorOnly).toContainText(PRIVATE);
        };

        // The reviewer's comments: text, with no box to type in and no
        // button that changes them ("Read More" under the long one is the
        // same read's positive result); "Read More" shows the whole comment
        // in place.
        await win.openFromRow(row);
        await expectAsSubmitted();
        const boxes = 'input, textarea, select, iframe, [contenteditable="true"]';
        await expect(shared.locator(boxes)).toHaveCount(0);
        await expect(editorOnly.locator(boxes)).toHaveCount(0);
        await expect(shared.getByRole('button')).toHaveText([/^\s*Read More\s*/]);
        await expect(editorOnly.getByRole('button')).toHaveCount(0);
        const clipped = () => shared.evaluate((el) => el.scrollHeight > el.clientHeight + 1);
        expect(await clipped()).toBe(true);
        await win.readMoreButton(shared).click();
        await expect(shared.getByRole('button')).toHaveCount(0);
        expect(await clipped()).toBe(false);

        // "Upload File" above "Reviewer Files": the window's three steps, and
        // the list shows the file.
        await win.expectFiles([]);
        const steps = await win.uploadFile(inMemoryFile(UPLOADED), UPLOADED);
        expect(steps).toEqual(['1. Upload File', '2. Review Details', '3. Confirm']);
        await win.expectFiles([UPLOADED]);

        // "Close" with only a file added: nothing asks, and the file is
        // still listed when the window opens again.
        expect(await win.leave('Close')).toBeNull();
        const renames = (events) =>
            events.filter((event) => event === `The metadata for file "${UPLOADED}" was edited by ${editor}.`).length;
        const beforeRename = await activityEvents(editorPage, workflow);
        await win.openFromRow(row);
        await win.expectFiles([UPLOADED]);

        // The file's "Edit": the window "Edit a file" offers the name alone;
        // renamed and saved, the list shows the new name.
        const edit = await win.openFileEdit(UPLOADED);
        await expect(edit.dialog().locator('input:not([type="hidden"]), select, textarea').filter({visible: true})).toHaveCount(1);
        await expect(edit.nameBox()).toHaveValue(UPLOADED);
        await win.saveFileName(edit, RENAMED);
        await win.expectFiles([RENAMED]);

        // "Cancel" with a rating and another recommendation chosen: nothing
        // asks; the activity log has the upload's line and one more for the
        // rename; "Read Review" shows "No rating" and the reviewer's own
        // recommendation.
        await win.expectRating(0);
        await win.expectRecommendation('Accept Submission');
        await win.rate(2);
        await win.chooseRecommendation('Decline Submission');
        await win.cancel();
        const afterRename = await activityEvents(editorPage, workflow);
        expect(
            afterRename.filter((event) => new RegExp(`^Revision "${UPLOADED}" was uploaded for file \\d+\\.$`).test(event))
        ).toHaveLength(1);
        expect(renames(afterRename)).toBe(renames(beforeRename) + 1);
        await win.openFromRow(row);
        await win.expectRating(0);
        await win.expectRecommendation('Accept Submission');

        // "Close", Escape and a click beside the window with two stars
        // chosen: each asks; "Cancel" keeps the window and the stars, "OK"
        // closes it, and nothing was kept.
        await win.rate(2);
        expect(await win.leave('Close', {answer: 'dismiss'})).toBe(REVIEW_WINDOW_CHANGED);
        await win.expectRating(2);
        expect(await win.leave('Escape', {answer: 'dismiss'})).toBe(REVIEW_WINDOW_CHANGED);
        await win.expectRating(2);
        expect(await win.leave('beside', {answer: 'accept'})).toBe(REVIEW_WINDOW_CHANGED);
        await win.openFromRow(row);
        await win.expectRating(0);

        // "Confirm" with four stars and "Revisions Required": the row reads
        // "Complete" with that recommendation, and the log names the editor
        // and the reviewer.
        await win.rate(4);
        await win.chooseRecommendation('Revisions Required');
        await win.confirm();
        await expect(statusTitle(row)).toHaveText('Complete');
        await expect(statusCell(row)).toContainText('Recommendation: Revisions Required');
        expect(await activityEvents(editorPage, workflow)).toContain(
            `The recommendation for the round 1 review of submission ${submissionId} has been set by the editor, ` +
                `${editor}, on behalf of the reviewer, ${reviewer}.`
        );

        // The reviewer's own review: step 3 lists the renamed file and the
        // recommendation the editor set.
        await wizard.goto(submissionId, {step: 3});
        await expect(wizard.step3Form).toBeVisible({timeout: 30_000});
        await wizard.expectReviewerFilesSettled();
        await expect(wizard.reviewerFileRow(RENAMED)).toHaveCount(1);
        await expect(wizard.recommendationSelect.locator('option:checked')).toHaveText(/^\s*Revisions Required\s*$/);

        // The file's "Delete": the question, "OK", and the file is gone; the
        // log has a line for it.
        await win.openFromMenu(row);
        await win.expectFiles([RENAMED]);
        const question = await win.openFileDelete(RENAMED);
        await expect(question.dialog()).toContainText(
            'Are you sure you wish to delete this item? This action cannot be undone.'
        );
        await win.confirmFileDelete(question, RENAMED);
        await win.expectFiles([]);
        await win.cancel();
        expect(await activityEvents(editorPage, workflow)).toContain(
            `A file "${RENAMED}" was deleted for submission ${submissionId} by ${editor}.`
        );

        // Control: opened once more, the window shows the stars and the
        // recommendation the Editor confirmed beside the reviewer's comments
        // as they were submitted.
        await win.openFromMenu(row);
        await win.expectRating(4);
        await win.expectRecommendation('Revisions Required');
        await expectAsSubmitted();
        await win.cancel();
    });

    test('S17: the Author sees no Reviewers panel', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s17', testInfo);
        const {submissionId} = await seedInReview(ojsApi, tag, {
            reviewers: [{username: 'reviewer.julia', status: 'invited'}],
        });

        // The Author opens the submission from My Submissions: its review
        // stage has no "Reviewers" panel, no table, no "Add Reviewer" and no
        // reviewer identity anywhere (bounded by the stage page title and a
        // panel the author does get).
        const authorPage = await (await asUser('author.alex')).newPage();
        const authorWorkflow = new WorkflowPage(authorPage, JOURNAL);
        await authorWorkflow.gotoAuthor(submissionId);
        await authorWorkflow.expectPageTitle('Review (Round 1)');
        await expect(authorPage.getByRole('heading', {name: 'Review Discussions', exact: true})).toBeVisible();
        await expect(authorPage.getByRole('table', {name: 'Reviewers', exact: true})).toHaveCount(0);
        await expect(authorPage.getByRole('heading', {name: 'Reviewers', exact: true})).toHaveCount(0);
        await expect(authorPage.getByRole('button', {name: 'Add Reviewer', exact: true})).toHaveCount(0);
        await expect(authorPage.getByText('Julia Reviewer')).toHaveCount(0);
        await expect(authorPage.getByText('reviewer.julia')).toHaveCount(0);

        // Control: the Editor's view of the same review stage lists the
        // reviewer's row in the "Reviewers" panel.
        const editorPage = await (await asUser('editor.diana')).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        await workflow.expectPageTitle('Review (Round 1)');
        const row = workflow.panelRow('Reviewers', 'Julia Reviewer');
        await expect(row).toBeVisible();
        await expect(row).toContainText('Request Sent');
        await expect(editorPage.getByRole('button', {name: 'Add Reviewer', exact: true})).toBeVisible();
    });

    test("S18: an assistant-level participant's panel", async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s18', testInfo);
        const title = `Submission ${tag}`;
        // The Funding Coordinator is assigned to the stage through the
        // scenario's participants (the Assign Participant row, no email);
        // reviewer.paul is kept out of the seed as the second Reviewer the
        // Coordinator adds from the opening list.
        const {submissionId} = await seedInReview(ojsApi, tag, {
            reviewers: [{username: 'reviewer.julia', status: 'invited'}],
            participants: [{username: 'assistant.rita', role: 'funding'}],
        });
        // The second submission (its own tag, so the first title's mail
        // read never matches it): the Coordinator assigned the same way,
        // reviewer.julia seeded `declined` and reviewer.paul `accepted`,
        // then cancelled through editor.diana's "More Actions" › "Cancel
        // Reviewer" before the Coordinator signs in (no scenario key seeds
        // a cancelled assignment; fn s).
        const tag2 = makeTag('s18d', testInfo);
        const title2 = `Submission ${tag2}`;
        const {submissionId: submissionId2} = await seedInReview(ojsApi, tag2, {
            reviewers: [
                {username: 'reviewer.julia', status: 'declined'},
                {username: 'reviewer.paul', status: 'accepted'},
            ],
            participants: [{username: 'assistant.rita', role: 'funding'}],
        });
        const dianaPage = await (await asUser('editor.diana')).newPage();
        const dianaWorkflow = new WorkflowPage(dianaPage, JOURNAL);
        await dianaWorkflow.gotoEditorial(submissionId2);
        await cancelReviewer(dianaPage, dianaWorkflow.panelRow('Reviewers', 'Paul Reviewer'));
        await dianaPage.reload();
        await dianaWorkflow.expectOpen();
        await expect(statusTitle(dianaWorkflow.panelRow('Reviewers', 'Paul Reviewer'))).toHaveText(
            'Request Cancelled',
            {timeout: 30_000}
        );

        // The panel: the row with its five columns.
        const ritaPage = await (await asUser('assistant.rita')).newPage();
        const ritaWorkflow = new WorkflowPage(ritaPage, JOURNAL);
        await ritaWorkflow.gotoEditorial(submissionId);
        const ritaRow = ritaWorkflow.panelRow('Reviewers', 'Julia Reviewer');
        await expect(ritaRow).toContainText('Request Sent');
        await expect(
            ritaWorkflow.panel('Reviewers').getByRole('columnheader')
        ).toHaveText(['Reviewer', 'Reviewer status', 'Type', 'Actions', 'More Actions']);

        // "Add Reviewer": the window opens on "Locate a Reviewer" with no
        // "Create New Reviewer" and no "Enroll Existing User" link.
        const ritaModal = await openAddReviewerModal(ritaPage);
        await expect(ritaModal.getByText('Locate a Reviewer')).toBeVisible();
        await expect(ritaModal.getByRole('link', {name: 'Create New Reviewer'})).toHaveCount(0);
        await expect(ritaModal.getByRole('link', {name: 'Enroll Existing User'})).toHaveCount(0);
        await closeSideWindow(ritaModal);

        // The row menu holds no "Editorial Notes" entry (bounded by the
        // always-offered "Email Reviewer").
        const ritaMenu = await openRowMenu(ritaPage, ritaRow);
        await expect(ritaMenu.getByRole('menuitem', {name: 'Email Reviewer'})).toBeVisible();
        await expect(ritaMenu.getByRole('menuitem', {name: 'Editorial Notes'})).toHaveCount(0);
        await closeRowMenu(ritaPage, ritaRow);

        // The add from the opening list: "Add Reviewer" again and, without
        // searching, "Select Reviewer" on the second Reviewer's entry in the
        // list as it opens, then "Add Reviewer": the notice names them and
        // the email. (This role's search, filters and further pages are
        // refused, register A51 — never touched here.) After a reload the
        // row reads "Request Sent" and the request is in their mailbox.
        const addModal = await openAddReviewerModal(ritaPage);
        await selectReviewer(ritaPage, addModal, 'Paul Reviewer', {search: false});
        await addModal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(
            notice(ritaPage, 'Paul Reviewer was assigned to review this submission and sent an email notification.')
        ).toBeVisible({timeout: 30_000});
        await expect(addModal).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(ritaPage);
        await ritaPage.reload();
        await ritaWorkflow.expectOpen();
        await expect(ritaWorkflow.panelRow('Reviewers', 'Paul Reviewer')).toContainText('Request Sent', {
            timeout: 30_000,
        });
        await pkpMail.find({to: 'reviewer.paul@mail.test', subject: 'Invitation to review', contains: title});

        // The second submission's declined and cancelled rows: opened from
        // the Dashboard ("Assigned to me", searched by its tag), its review
        // stage lists the declined row ("Request Declined", with its hover)
        // and the cancelled row ("Request Cancelled", with its hover), each
        // with "More Actions". The declined row's menu offers "Resend Review
        // Request"; the cancelled row's offers "Reinstate Reviewer" in place
        // of "Review Details", "Edit" and "Cancel Reviewer" (bounded by the
        // menu's own "Reinstate Reviewer" and "Email Reviewer").
        const ritaDashboard = new EditorialDashboardPage(ritaPage, JOURNAL);
        const dashboardRow = await ritaDashboard.rowInView('assigned-to-me', tag2, title2);
        await ritaWorkflow.frame.openFromRow(dashboardRow, submissionId2);
        await ritaWorkflow.expectPageTitle('Review (Round 1)');
        const ritaDeclined = ritaWorkflow.panelRow('Reviewers', 'Julia Reviewer');
        const ritaCancelled = ritaWorkflow.panelRow('Reviewers', 'Paul Reviewer');
        await expect(statusTitle(ritaDeclined)).toHaveText('Request Declined', {timeout: 30_000});
        await expect(statusTitle(ritaDeclined)).toHaveAttribute('title', 'The reviewer declined this review request.');
        await expect(statusTitle(ritaCancelled)).toHaveText('Request Cancelled');
        await expect(statusTitle(ritaCancelled)).toHaveAttribute('title', 'The editor cancelled this review request.');
        await expect(ritaDeclined.getByRole('button', {name: 'More Actions'})).toBeVisible();
        await expect(ritaCancelled.getByRole('button', {name: 'More Actions'})).toBeVisible();
        const declinedMenu = await openRowMenu(ritaPage, ritaDeclined);
        await expect(declinedMenu.getByRole('menuitem', {name: 'Resend Review Request'})).toBeVisible();
        await closeRowMenu(ritaPage, ritaDeclined);
        const cancelledMenu = await openRowMenu(ritaPage, ritaCancelled);
        await expect(cancelledMenu.getByRole('menuitem', {name: 'Reinstate Reviewer'})).toBeVisible();
        await expect(cancelledMenu.getByRole('menuitem', {name: 'Email Reviewer'})).toBeVisible();
        await expect(cancelledMenu.getByRole('menuitem', {name: 'Review Details'})).toHaveCount(0);
        await expect(cancelledMenu.getByRole('menuitem', {name: 'Edit', exact: true})).toHaveCount(0);
        await expect(cancelledMenu.getByRole('menuitem', {name: 'Cancel Reviewer'})).toHaveCount(0);
        await closeRowMenu(ritaPage, ritaCancelled);

        // Control: the Editor's window offers both links and the row's menu
        // "Editorial Notes".
        const editorPage = await (await asUser('editor.diana')).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        const editorModal = await openAddReviewerModal(editorPage);
        await expect(editorModal.getByRole('link', {name: 'Create New Reviewer'})).toBeVisible();
        await expect(editorModal.getByRole('link', {name: 'Enroll Existing User'})).toBeVisible();
        await closeSideWindow(editorModal);
        const editorRow = workflow.panelRow('Reviewers', 'Julia Reviewer');
        const editorMenu = await openRowMenu(editorPage, editorRow);
        await expect(editorMenu.getByRole('menuitem', {name: 'Editorial Notes'})).toBeVisible();
        await closeRowMenu(editorPage, editorRow);

        // Control: the second submission's "Reviewers" panel lists the same
        // "Request Declined" and "Request Cancelled" rows for the Editor who
        // cancelled, each with "More Actions".
        await dianaPage.reload();
        await dianaWorkflow.expectOpen();
        const dianaDeclined = dianaWorkflow.panelRow('Reviewers', 'Julia Reviewer');
        const dianaCancelled = dianaWorkflow.panelRow('Reviewers', 'Paul Reviewer');
        await expect(statusTitle(dianaDeclined)).toHaveText('Request Declined', {timeout: 30_000});
        await expect(statusTitle(dianaDeclined)).toHaveAttribute('title', 'The reviewer declined this review request.');
        await expect(statusTitle(dianaCancelled)).toHaveText('Request Cancelled');
        await expect(statusTitle(dianaCancelled)).toHaveAttribute('title', 'The editor cancelled this review request.');
        await expect(dianaDeclined.getByRole('button', {name: 'More Actions'})).toBeVisible();
        await expect(dianaCancelled.getByRole('button', {name: 'More Actions'})).toBeVisible();
    });

    test("S19: a later round's request", async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s19', testInfo);
        // Round 1: reviewer.julia's review confirmed, reviewer.paul's still
        // "Review Submitted"; reviewer.amara stays never assigned.
        const {submissionId} = await seedInReview(ojsApi, tag, {
            reviewers: [
                {username: 'reviewer.julia', status: 'completed', confirmed: true},
                {username: 'reviewer.paul', status: 'completed'},
            ],
        });

        // "Create New Review Round" is recorded on screen (the wizard
        // belongs to *Review stage & rounds*).
        const editorPage = await (await asUser('editor.diana')).newPage();
        const workflow = new WorkflowPage(editorPage, JOURNAL);
        await workflow.gotoEditorial(submissionId);
        const juliaRow = workflow.panelRow('Reviewers', 'Julia Reviewer');
        const paulRow = workflow.panelRow('Reviewers', 'Paul Reviewer');
        await createNewReviewRound(editorPage, workflow, 2);

        // Round 2's panel lists no reviewer (bounded by its own "No Items"
        // cell), while Round 1 still lists the two rows.
        await expect(workflow.panel('Reviewers').getByRole('cell', {name: 'No Items'})).toBeVisible();
        await expect(juliaRow).toHaveCount(0);
        await expect(paulRow).toHaveCount(0);
        await workflow.selectRound(1);
        await expect(workflow.panel('Reviewers').locator('tbody').getByRole('row')).toHaveCount(2);
        await expect(statusTitle(juliaRow)).toHaveText('Complete');
        await expect(statusTitle(paulRow)).toHaveText('Review Submitted');
        await workflow.selectRound(2);

        // "Add Reviewer" on Round 2: the reviewer whose review was confirmed
        // sits at the top of the list, flagged, with the button "Reassign".
        // Control: the never-assigned reviewer's entry carries no flag and
        // "Select Reviewer".
        const FLAG = 'This reviewer completed a review in the last round.';
        const modal = await openAddReviewerModal(editorPage);
        const topItem = reviewerListItems(modal).first();
        await expect(topItem).toContainText('Julia Reviewer');
        await expect(topItem).toContainText(FLAG);
        await expect(topItem.getByRole('button', {name: 'Reassign Julia Reviewer'})).toBeVisible();
        const amaraItem = await searchReviewerList(editorPage, modal, 'Amara Reviewer');
        await expect(amaraItem.getByRole('button', {name: 'Select Amara Reviewer'})).toBeVisible();
        await expect(amaraItem.getByText('Select Reviewer', {exact: true})).toBeVisible();
        await expect(amaraItem.locator('.listPanel__item--reviewer__notice')).toHaveCount(0);
        await expect(amaraItem).not.toContainText(FLAG);

        // "Reassign": the request letter is prefilled; "Add Reviewer" lands
        // the row as "Request Sent" on Round 2, and the mailbox holds the
        // subsequent-round request.
        await selectReviewer(editorPage, modal, 'Julia Reviewer', {action: 'Reassign'});
        await expect(requestLetter(editorPage)).not.toHaveText('', {timeout: 30_000});
        await modal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(modal).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(editorPage);
        await workflow.expectPageTitle('Review (Round 2)');
        await expect(juliaRow).toContainText('Request Sent');
        await pkpMail.find({
            to: 'reviewer.julia@mail.test',
            subject: 'Request to review a revised submission',
            contains: tag,
        });

        // The review nobody confirmed: the other Round 1 reviewer's entry
        // carries no flag and "Select Reviewer"; added, their row reads
        // "Request Sent" and the mailbox holds the first request.
        const secondModal = await openAddReviewerModal(editorPage);
        const paulItem = await searchReviewerList(editorPage, secondModal, 'Paul Reviewer');
        await expect(paulItem.getByText('Select Reviewer', {exact: true})).toBeVisible();
        await expect(paulItem.locator('.listPanel__item--reviewer__notice')).toHaveCount(0);
        await expect(paulItem).not.toContainText(FLAG);
        await selectReviewer(editorPage, secondModal, 'Paul Reviewer');
        await expect(requestLetter(editorPage)).not.toHaveText('', {timeout: 30_000});
        await secondModal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(secondModal).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(editorPage);
        await expect(paulRow).toContainText('Request Sent');
        await pkpMail.find({
            to: 'reviewer.paul@mail.test',
            subject: 'Invitation to review',
            contains: tag,
        });
    });

    test("S20: the journal's review setup presets the request", async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s20', testInfo);
        const editor = `ed${tag}`;
        const author = `au${tag}`;
        const reviewer = `rev${tag}`;
        // Scratch journal with a review setup of its own (the `review`
        // passthrough): one week to respond, two to complete, "Open" as the
        // default review type; the reviewer stays out of the round's seed.
        await ojsApi.createContext({
            tag,
            users: [
                {username: editor, roles: ['editor']},
                {username: author, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer']},
            ],
            review: {
                numWeeksPerResponse: 1,
                numWeeksPerReview: 2,
                defaultReviewMode: 'open',
            },
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {context: tag, submitter: author});

        const editorPage = await (await asUser(editor)).newPage();
        const workflow = new WorkflowPage(editorPage, tag);
        await workflow.gotoEditorial(submissionId);

        // The request form: the dates preset one and two weeks from today
        // (the datepicker's hidden altField carries the Y-m-d value) and
        // "Open" the selected "Review Type".
        const modal = await openAddReviewerModal(editorPage);
        await selectReviewer(editorPage, modal, reviewer);
        await expect(dueDateValue(modal, 'responseDueDate')).toHaveValue(ymd(daysFromNow(7)));
        await expect(dueDateValue(modal, 'reviewDueDate')).toHaveValue(ymd(daysFromNow(14)));
        await expect(reviewTypeRadio(modal, 'Open')).toBeChecked();
        await expect(reviewTypeRadio(modal, 'Anonymous Reviewer/Anonymous Author')).not.toBeChecked();

        // The add: the row reads "Request Sent"; its "Edit" window shows
        // "Open" selected.
        await modal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(modal).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(editorPage);
        const row = workflow.panelRow('Reviewers', reviewer);
        await expect(row).toBeVisible();
        await expect(row).toContainText('Request Sent');
        const editModal = await openEditReview(editorPage, row);
        await expect(reviewTypeRadio(editModal, 'Open')).toBeChecked();
        await closeSideWindow(editModal);

        // Control: on the seeded journal (install defaults) the Add Reviewer
        // window, with a reviewer selected, presets both dates four weeks
        // from today and selects "Anonymous Reviewer/Anonymous Author".
        const controlTag = `${tag}c`;
        const control = await seedInReview(ojsApi, controlTag);
        const dianaPage = await (await asUser('editor.diana')).newPage();
        const controlWorkflow = new WorkflowPage(dianaPage, JOURNAL);
        await controlWorkflow.gotoEditorial(control.submissionId);
        const controlModal = await openAddReviewerModal(dianaPage);
        await selectReviewer(dianaPage, controlModal, 'Julia Reviewer');
        await expect(dueDateValue(controlModal, 'responseDueDate')).toHaveValue(ymd(daysFromNow(4 * 7)));
        await expect(dueDateValue(controlModal, 'reviewDueDate')).toHaveValue(ymd(daysFromNow(4 * 7)));
        await expect(reviewTypeRadio(controlModal, 'Anonymous Reviewer/Anonymous Author')).toBeChecked();
        await expect(reviewTypeRadio(controlModal, 'Open')).not.toBeChecked();
        await closeSideWindow(controlModal);
    });

    test('S21: a journal that asks about competing interests', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(600_000);
        const tag = makeTag('s21', testInfo);
        const title = `Submission ${tag}`;
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const reviewer = `rev${tag}`;
        const unanswered = `revb${tag}`;
        const third = `revc${tag}`;
        const drafter = `revd${tag}`;
        const declarer = `reve${tag}`;
        const formDrafter = `revf${tag}`;
        const formTitle = `Form ${tag}`;
        const STRENGTHS = 'A clear argument.';
        const CONCERNS = 'Check the sample size.';
        const declaredStatement = "I advised the author's doctoral thesis.";
        const FIRST_NOTES = 'first-notes.pdf';
        const SECOND_NOTES = 'second-notes.pdf';
        const EDITOR_NOTES = 'editor-notes.pdf';
        const EMAILED = 'emailed-review.pdf';
        const policy = `Disclose any competing interests ${tag}.`;
        const draftComment = 'The methods need a second look.';
        const draftPrivateComment = 'Check the second table.';
        const draftRecommendation = 'Resubmit for Review';
        // Scratch journal with a "Competing Interests" policy (the `review`
        // passthrough); the seeded `completed` review records "I do not have
        // any competing interests", the second and third requests stay
        // unanswered, and the other three are accepted and filled on screen
        // below (no scenario key seeds a draft or a declared statement). The
        // journal's one active review form has two text questions; the sixth
        // Reviewer's request carries it. The policy is emptied on screen, as
        // the scenario does.
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer']},
                {username: unanswered, roles: ['externalReviewer']},
                {username: third, roles: ['externalReviewer']},
                {username: drafter, roles: ['externalReviewer']},
                {username: declarer, roles: ['externalReviewer']},
                {username: formDrafter, roles: ['externalReviewer']},
            ],
            review: {competingInterests: {en: policy}},
            reviewForms: [{
                title: formTitle,
                elements: [
                    {question: 'Strengths', type: 'smalltextfield'},
                    {question: 'Concerns', type: 'smalltextfield'},
                ],
            }],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            reviewers: [
                {username: reviewer, status: 'completed'},
                {username: unanswered, status: 'invited'},
                {username: third, status: 'invited'},
                {username: drafter, status: 'invited'},
                {username: declarer, status: 'invited'},
                {username: formDrafter, status: 'invited', reviewForm: formTitle},
            ],
        });

        // The fourth Reviewer, signed in: step 1 answers "I do not have any
        // competing interests" and accepts; step 3 takes the comment for
        // author and editor, the one "For editor" and a "Recommendation",
        // then "Save for Later".
        const drafterPage = await (await asUser(drafter)).newPage();
        const wizard = new ReviewWizardPage(drafterPage, tag);
        await wizard.goto(submissionId);
        await wizard.expectStep(1);
        await wizard.noCompetingInterestsRadio.check();
        await expect(wizard.noCompetingInterestsRadio).toBeChecked();
        await wizard.accept();
        await wizard.continueToStep3();
        await wizard.typeComments(draftComment);
        await wizard.typePrivateComments(draftPrivateComment);
        await wizard.chooseRecommendation(draftRecommendation);
        await wizard.saveForLater();

        // The fifth Reviewer, signed in: step 1 chooses "I may have
        // competing interests" with the statement and accepts (no scenario
        // key seeds a declared statement); step 3 uploads "first-notes.pdf"
        // and "second-notes.pdf" under "Reviewer Files" and deletes the
        // first, typing nothing and pressing no "Save for Later".
        const declarerContext = await asUser(declarer);
        const declarerPage = await declarerContext.newPage();
        const declarerWizard = new ReviewWizardPage(declarerPage, tag);
        await declarerWizard.goto(submissionId);
        await declarerWizard.expectStep(1);
        await declarerWizard.hasCompetingInterestsRadio.check();
        await expect(declarerWizard.competingInterestsFrame).toBeVisible({timeout: 30_000});
        await declarerWizard.typeInto(declarerWizard.competingInterestsBody, declaredStatement);
        await declarerWizard.accept();
        await declarerWizard.continueToStep3();
        await declarerWizard.expectReviewerFilesSettled();
        await declarerWizard.uploadReviewerFile(FIRST_NOTES);
        await declarerWizard.uploadReviewerFile(SECOND_NOTES);
        await declarerWizard.deleteReviewerFile(FIRST_NOTES);
        await expect(declarerWizard.reviewerFileRows()).toHaveText([new RegExp(SECOND_NOTES.replace('.', '\\.'))]);
        await declarerPage.close();

        // The sixth Reviewer, signed in, on the review form: step 1 answers
        // "I do not have any competing interests" and accepts; step 3
        // answers "Strengths" and "Concerns", then "Save for Later".
        const formDrafterPage = await (await asUser(formDrafter)).newPage();
        const formWizard = new ReviewWizardPage(formDrafterPage, tag);
        await formWizard.goto(submissionId);
        await formWizard.expectStep(1);
        await formWizard.noCompetingInterestsRadio.check();
        await expect(formWizard.noCompetingInterestsRadio).toBeChecked();
        await formWizard.accept();
        await formWizard.continueToStep3();
        await expect(formWizard.step3Form.getByRole('heading', {name: formTitle})).toBeVisible({timeout: 30_000});
        await formAnswerBox(formWizard, 'Strengths').fill(STRENGTHS);
        await formAnswerBox(formWizard, 'Concerns').fill(CONCERNS);
        await formWizard.saveForLater();
        await formDrafterPage.close();

        const managerPage = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(managerPage, tag);
        await workflow.gotoEditorial(submissionId);
        const row = workflow.panelRow('Reviewers', reviewer);
        const secondRow = workflow.panelRow('Reviewers', unanswered);
        const thirdRow = workflow.panelRow('Reviewers', third);
        const draftRow = workflow.panelRow('Reviewers', drafter);
        const declarerRow = workflow.panelRow('Reviewers', declarer);
        const formDraftRow = workflow.panelRow('Reviewers', formDrafter);
        const badge = (r) => statusCell(r).getByText('Competing Interests', {exact: true});
        const win = new ReadReviewWindow(managerPage);
        const dated = (step) => new RegExp(`^\\s*${step}:\\s*${DATE_TIME}\\s*$`);

        // The submitted review: "Review Submitted" with no badge (the fifth
        // row's shows in this same cell below) and, in its window, no
        // "Competing Interests" heading (the fifth's submitted review shows
        // it, read the same way, below).
        await expect(statusTitle(row)).toHaveText('Review Submitted');
        await expect(badge(row)).toHaveCount(0);
        await win.openFromRow(row);
        await expect(win.datedLine('Completed')).toHaveText(dated('Completed'));
        await expect(win.competingInterestsHeading()).toHaveCount(0);
        await win.cancel();

        // A reviewer's saved draft: "Confirmed: {date and time}", neither
        // comment anywhere in the window, and the draft's recommendation in
        // the select; the row still reads "Request Accepted".
        await win.openFromMenu(draftRow);
        await expect(win.datedLine('Confirmed')).toHaveText(dated('Confirmed'));
        await win.expectRecommendation(draftRecommendation);
        await expect(win.dialog()).not.toContainText(draftComment);
        await expect(win.dialog()).not.toContainText(draftPrivateComment);
        await win.cancel();
        await expect(statusTitle(draftRow)).toHaveText('Request Accepted');

        // A reviewer's saved draft on a review form: "Confirmed: {date and
        // time}", with neither question nor its answer (an answer would
        // stand in a box, so the boxes are counted too).
        await win.openFromMenu(formDraftRow);
        await expect(win.datedLine('Confirmed')).toHaveText(dated('Confirmed'));
        for (const text of ['Strengths', 'Concerns', STRENGTHS, CONCERNS]) {
            await expect(win.dialog()).not.toContainText(text);
        }
        await expect(win.form().locator('[name^="reviewFormResponses"]')).toHaveCount(0);
        await win.cancel();

        // A declared interest and files before the submit: the row's badge,
        // the window without the statement, and "second-notes.pdf" alone.
        await expect(statusTitle(declarerRow)).toHaveText('Request Accepted');
        await expect(badge(declarerRow)).toBeVisible();
        await win.openFromMenu(declarerRow);
        await expect(win.datedLine('Confirmed')).toHaveText(dated('Confirmed'));
        await expect(win.dialog()).not.toContainText(declaredStatement);
        await win.expectFiles([SECOND_NOTES]);
        await expect(win.filesGrid().getByText(FIRST_NOTES)).toHaveCount(0);

        // An upload beside the reviewer's files: the window's three steps;
        // the file is listed, and still is when the window opens again.
        const steps = await win.uploadFile(inMemoryFile(EDITOR_NOTES), EDITOR_NOTES);
        expect(steps).toEqual(['1. Upload File', '2. Review Details', '3. Confirm']);
        await win.expectFiles([EDITOR_NOTES, SECOND_NOTES]);
        await win.cancel();
        await win.openFromMenu(declarerRow);
        await win.expectFiles([EDITOR_NOTES, SECOND_NOTES]);
        await win.cancel();

        // The reviewer's submit: "Finish review" and step 3, whose "Reviewer
        // Files" lists both files (the controls on the editor's file are not
        // read: *Reviewer's review* A24); a comment, a recommendation and
        // the submit.
        const stepPage = await declarerContext.newPage();
        const assignments = new ReviewerAssignmentsPage(stepPage, tag);
        await assignments.goto('actionRequired');
        await assignments.openWizard(assignments.row(title), 'Finish review');
        const stepWizard = new ReviewWizardPage(stepPage, tag);
        await stepWizard.expectStep(3);
        await expect(stepWizard.step3Form).toBeVisible({timeout: 30_000});
        await stepWizard.expectReviewerFilesSettled();
        await expect(stepWizard.reviewerFileRows()).toHaveCount(2);
        await expect(stepWizard.reviewerFileRow(EDITOR_NOTES)).toHaveCount(1);
        await expect(stepWizard.reviewerFileRow(SECOND_NOTES)).toHaveCount(1);
        await stepWizard.typeComments('The argument holds.');
        await stepWizard.chooseRecommendation('Accept Submission');
        await stepWizard.submitReview();
        await stepWizard.expectCompleted();
        await stepPage.close();

        // The declared interest in the submitted review: "Read Review" shows
        // "Competing Interests" with the statement.
        await managerPage.reload();
        await workflow.expectOpen();
        const expectDeclared = async () => {
            await expect(win.competingInterestsHeading()).toBeVisible();
            await expect(win.competingInterestsStatement()).toContainText(declaredStatement);
        };
        await win.openFromRow(declarerRow);
        await expectDeclared();
        await win.cancel();

        // The unanswered request: "Notified: {date and time}" and
        // "Recommendation" at "Choose One"; "Confirm" with nothing added
        // closes the window with no question and no notice, and the row
        // turns from "Request Sent" to "Complete".
        await expect(statusTitle(secondRow)).toHaveText('Request Sent');
        await win.openFromMenu(secondRow);
        await expect(win.datedLine('Notified')).toHaveText(dated('Notified'));
        await win.expectRecommendation('Choose One');
        await win.confirm();
        await expect(statusTitle(secondRow)).toHaveText('Complete');
        await expect(toasts(managerPage)).toHaveText('');

        // A review that came by email: the third Reviewer's request, a file
        // attached, a recommendation picked and "Confirm": the row turns
        // from "Request Sent" to "Complete" with that recommendation, and
        // the request's mailbox stays as it was.
        const thirdMail = {to: `${third}@mail.test`};
        const mailBefore = await pkpMail.count(thirdMail);
        await expect(statusTitle(thirdRow)).toHaveText('Request Sent');
        await win.openFromMenu(thirdRow);
        await win.uploadFile(inMemoryFile(EMAILED), EMAILED);
        await win.expectFiles([EMAILED]);
        await win.chooseRecommendation('Revisions Required');
        await win.confirm();
        await expect(statusTitle(thirdRow)).toHaveText('Complete');
        await expect(statusCell(thirdRow)).toContainText('Recommendation: Revisions Required');
        await expect(thirdRow.getByRole('button', {name: 'Thank Reviewer', exact: true})).toBeVisible();
        await expect(thirdRow.getByRole('button', {name: 'Revert Decision', exact: true})).toBeVisible();
        const thirdMenu = await openRowMenu(managerPage, thirdRow);
        await expect(thirdMenu.getByRole('menuitem', {name: 'Cancel Reviewer', exact: true})).toBeVisible();
        await expect(thirdMenu.getByRole('menuitem', {name: 'Log Response', exact: true})).toHaveCount(0);
        await closeRowMenu(managerPage, thirdRow);
        const history = await openReviewHistory(managerPage, thirdRow);
        const lines = await historyLines(history);
        const at = (label) => lines.filter((line) => line.endsWith(` ${label}`)).map((line) => line.slice(0, -label.length - 1));
        expect(at('Completed')).toEqual([expect.stringMatching(new RegExp(`^${DATE_TIME}$`))]);
        expect(at('Confirm')).toEqual(at('Completed'));
        await closeSideWindow(history);
        expect(await activityEvents(managerPage, workflow)).toContain(
            `The recommendation for the round 1 review of submission ${submissionId} has been set by the editor, ` +
                `${manager}, on behalf of the reviewer, ${third}.`
        );

        // The third Reviewer's side: thanked, their mailbox has gained one
        // email since the request, the thank-you; and the Tasks panel holds
        // no "Review pending." (the fourth Reviewer's, read the same way,
        // does).
        await pastSideModalCloseWindow(managerPage);
        await thirdRow.getByRole('button', {name: 'Thank Reviewer', exact: true}).click();
        const thankModal = legacyModal(managerPage, 'sendThankYouForm');
        await expect(thankModal.frameLocator('iframe').first().locator('body')).not.toBeEmpty({timeout: 30_000});
        await waitForLegacyFormSettled(managerPage, thankModal);
        await thankModal
            .locator('form#sendThankYouForm')
            .getByRole('button', {name: 'Thank Reviewer', exact: true})
            .click();
        await expect(thankModal).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(managerPage);
        await pkpMail.find({...thirdMail, subject: 'Thank you for your review'});
        expect(await pkpMail.count(thirdMail)).toBe(mailBefore + 1);
        const thirdPage = await (await asUser(third)).newPage();
        await thirdPage.goto(`/index.php/${tag}/dashboard/reviewAssignments`);
        const thirdTasks = await openTaskRows(thirdPage, REVIEW_PENDING, title);
        await expect(thirdTasks.rows).toHaveCount(0);
        await thirdTasks.tasks.close();
        await drafterPage.goto(`/index.php/${tag}/dashboard/reviewAssignments`);
        const drafterTasks = await openTaskRows(drafterPage, REVIEW_PENDING, title);
        await expect(drafterTasks.rows.first()).toBeVisible({timeout: 30_000});
        await drafterTasks.tasks.close();

        // The policy emptied on Settings › Workflow › Review, "Reviewer
        // Guidance" (the box holds the policy first, the positive read).
        const settings = new ReviewSettingsPage(managerPage, tag);
        await settings.goto('Reviewer Guidance');
        const policyBox = settings.guidance.richBody('competingInterests');
        await expect(policyBox).toContainText(policy, {timeout: 30_000});
        await settings.guidance.typeInto('competingInterests', '');
        await expect(policyBox).toHaveText('');
        await settings.guidance.save();

        // Back on the review stage: the fifth row keeps its badge, and its
        // "Review Details" still shows the statement.
        await workflow.gotoEditorial(submissionId);
        await expect(badge(declarerRow)).toBeVisible({timeout: 30_000});
        await win.openFromMenu(declarerRow);
        await expectDeclared();
        await win.cancel();

        // Control: the first row carries no badge and its "Review Details"
        // shows no "Competing Interests" heading.
        await expect(badge(row)).toHaveCount(0);
        await win.openFromMenu(row);
        await expect(win.datedLine('Completed')).toBeVisible();
        await expect(win.competingInterestsHeading()).toHaveCount(0);
        await win.cancel();
    });

    test('S22: a Section Editor who also reviews the submission', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s22', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const own = {username: `sed${tag}`, givenName: 'Sela', familyName: `Section${tag}`};
        const other = {username: `rev${tag}`, givenName: 'Oren', familyName: `Other${tag}`};
        const ownName = `${own.givenName} ${own.familyName}`;
        const otherName = `${other.givenName} ${other.familyName}`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
                {...own, roles: ['sectionEditor', 'externalReviewer']},
                {...other, roles: ['externalReviewer']},
            ],
        });
        const {submissionId} = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            reviewers: [
                {username: own.username, status: 'accepted'},
                {username: other.username, status: 'invited'},
            ],
            participants: [{username: own.username, role: 'sectionEditor'}],
        });
        const rowsOf = (workflow) => workflow.panel('Reviewers').locator('tbody').getByRole('row');
        const nameCell = (row) => row.getByRole('rowheader');

        // The panel: two rows; the Section Editor's own shows their name, the
        // "Reviewer" cell of the other is empty (the manager reads both names
        // in the same cells below).
        const ownPage = await (await asUser(own.username)).newPage();
        const workflow = new WorkflowPage(ownPage, tag);
        await workflow.gotoEditorial(submissionId);
        await expect(rowsOf(workflow)).toHaveCount(2, {timeout: 30_000});
        const ownRow = workflow.panelRow('Reviewers', ownName);
        await expect(ownRow).toHaveCount(1);
        await expect(statusTitle(ownRow)).toHaveText('Request Accepted');
        const otherRow = rowsOf(workflow).filter({hasText: 'Request Sent'});
        await expect(otherRow).toHaveCount(1);
        await expect(nameCell(otherRow)).toHaveText(/^\s*$/);
        await expect(workflow.panel('Reviewers')).not.toContainText(otherName);

        // Their own row's menu: the five entries, no "Login As" and no
        // "Editorial Notes".
        const menu = await openRowMenu(ownPage, ownRow);
        await expect(menu.getByRole('menuitem')).toHaveText([
            'Review Details',
            'Email Reviewer',
            'Edit',
            'Cancel Reviewer',
            'History',
        ]);
        await closeRowMenu(ownPage, ownRow);

        // Control: the Journal Manager's panel shows both names, and the menu
        // of the Section Editor's row offers "Editorial Notes".
        const managerPage = await (await asUser(manager)).newPage();
        const managerWorkflow = new WorkflowPage(managerPage, tag);
        await managerWorkflow.gotoEditorial(submissionId);
        await expect(rowsOf(managerWorkflow)).toHaveCount(2, {timeout: 30_000});
        const managerRow = managerWorkflow.panelRow('Reviewers', ownName);
        await expect(nameCell(managerRow)).toContainText(ownName);
        await expect(nameCell(managerWorkflow.panelRow('Reviewers', otherName))).toContainText(otherName);
        const managerMenu = await openRowMenu(managerPage, managerRow);
        await expect(managerMenu.getByRole('menuitem', {name: 'Editorial Notes', exact: true})).toBeVisible();
        await closeRowMenu(managerPage, managerRow);
    });
});
