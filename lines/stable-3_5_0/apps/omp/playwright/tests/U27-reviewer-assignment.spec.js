// @ts-check
/**
 * @file playwright/tests/U27-reviewer-assignment.spec.js
 *
 * U27 — Reviewer assignment & management, OMP suite on `stable-3_5_0` (spec:
 * lines/stable-3_5_0/docs/specs/U27-reviewer-assignment-and-management.md).
 * One test per canonical scenario the spec runs on a press, in OMP
 * vocabulary (press, monograph, External Review, Series Editor per the
 * glossary; the reviewer roster splits julia/paul → External, amara/adam →
 * Internal): scenarios 1–12 and 16–22 run on External Review, scenario 13
 * is the press's own stage split, and scenario 14 is its {OMP} control as an
 * absence test (no recommendation surfaces on a press, OMP1). Scenario 15 is
 * OPS-only.
 *
 * The editor's window on one review ("Read Review", "Review Details") is
 * the shared `ReadReviewWindow`. The Editor role is played by a throwaway
 * Press Manager on a scratch press, `manager.maya` on the seeded one.
 *
 * What the seed cannot build is made on the reviewer's own screens: a
 * review with the editor-only comment or a file (S9, S10, S16), the answers
 * on a form (S10, S21), a "Save for Later" draft and a declared interest
 * (S21). S20's and S21's review setup and S6's and S12's one-click access
 * come from the context's `review` passthrough; the "Competing Interests"
 * policy is emptied on screen, as S21 says. The downloads are read with the
 * app's own pdf.js (`pdfText`), a review's XML files after its PDFs (A49).
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out; 🐞 findings are never asserted as contract):
 * A1, A2, A4, A7, A12, A13, A15, A16, A17, A18, A19, A28, A36, A42, A43,
 * A44, A45, A46, A47, A49, A50, A51, A54, A56, A57, A58, A61, A62, A64, A65,
 * A66, A67, A68, A69, A70, A71, A72, A73, A74, A75, A76, A77, A78, A79, A80,
 * A81, A82, A83, A84, OMP2.
 *
 * Seeding: scenario endpoints only. Tests that read a server-fed notice
 * ("{name} was assigned…", "Reviewer removed.") or a reviewer's mailbox or
 * task list run on scratch presses with throwaway users (a shared user's
 * toast queue races under parallel workers; Mailpit is shared across fleets
 * and never cleared, so every mail claim is scoped by a unique throwaway
 * recipient, or by roster recipient plus the seeded title's tag, and every
 * silence claim is bounded by a positive control). All tests run in the
 * parallel `omp` project: nothing here mutates shared singletons.
 */
const {test, expect} = require('../support/fixtures.js');
const {waitForEditorReady, editorIdOf} = require('../../../../shared/playwright/support/richtext.js');
const {getEmail, getPassword} = require('../../../../shared/playwright/data/users.js');
const {
    decisionButton,
    openEditorial,
    openAuthorView,
    walkDecisionWizard,
    openTasksPanel,
    closeTopModal,
    uploadRoundReviewFile,
    selectRound,
    createNewReviewRound,
    workflowModal,
} = require('../pages/ReviewStagePages.js');
const {
    reviewerPanel,
    reviewerRow,
    openRowMenu,
    menuEntry,
    menuEntries,
    authorName,
    openFiltersSidebar,
    filterSlider,
    filterSliderInput,
    filterEnableButton,
    filterClearButton,
    listEntries,
    paginationBar,
    noFilesWarning,
    filesToBeReviewedGrid,
    reviewTypeRadio,
    openReminder,
    revertDecision,
    closeRowMenu,
    columnHeader,
    statusTitle,
    toasts,
    openEditorialNotes,
    openHistory,
    closeLegacyWindow,
    openActivityLog,
    activityLogRow,
    enrollSearchBox,
    enrollAutocomplete,
    reviewFormSelect,
    reviewFormSelected,
    templateChooser,
    skipEmailBox,
    reassignButton,
    openThankReviewer,
    openAddReviewer,
    searchReviewerList,
    reviewerListEntry,
    selectButton,
    selectReviewerAndAwaitForm,
    awaitLetterEditorReady,
    awaitRequestFormReady,
    openEditReview,
    saveEditReview,
    setEditReviewFile,
    editReviewFileBox,
    isoDate,
    daysFromNow,
    pickDate,
    typeDate,
    dateAltField,
    completeReview,
    awaitTinyMce,
    pastWindowCloseSlot,
    pressTopClose,
    pdfText,
    submitFormReview,
    fillReviewFormAnswers,
    competingInterestsBadge,
    DATE_TIME,
    historyLines,
    appendToMessage,
    clearCompetingInterestsPolicy,
    openRemoveReviewer,
    sendRemoveReviewer,
    cancelReviewer,
    reviewerStepFileRows,
    deleteReviewerStepFile,
    pageNotices,
} = require('../pages/ReviewerAssignmentPages.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {
    ReviewerAssignmentsPage,
    ReviewWizardPage,
} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {
    ReadReviewWindow,
    REVIEW_FORM_DOWNLOADS,
} = require('../../../../shared/playwright/pages/ReadReviewPages.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {UsersAccessPage} = require('../pages/UserInvitationPages.js');
const {waitForJQueryIdle} = require('../../../../shared/playwright/support/legacy.js');
const fs = require('fs');

const PK = 'publicknowledge';
const DATE_RULE = 'Review due date must be greater or equal to response due date.';
/**
 * The inverted-date refusal (Fields, Rule 9). Its wording is register
 * finding A45 ("responde"; "adding the reviewer" in Edit and Resend), so
 * the tests match the sentence with those words left open, never the
 * misspelling itself (PRINCIPLES M3).
 */
const DATE_REFUSAL = /review due date must be equal or greater than respon\w* due date\./;
const ADD_REFUSAL = /There was an error adding the reviewer as review due date must be equal or greater than respon\w* due date\./;
/**
 * A notice reading exactly `sentence`: the notice's text is the sentence
 * and its dismiss button ("×", read "Close").
 */
function noticeReading(sentence) {
    return new RegExp(`^\\s*${sentence.source}\\s*×\\s*Close\\s*$`);
}
const ANY_REFUSAL = /There was an error \w+ the reviewer as review due date must be equal or greater than respon\w* due date\./;

/** The browser's question when a changed legacy window is left (Rule 5a). */
const CHANGED_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';

/** A dated line of the review window, whole: "{step}: {date and time}". */
function dated(step) {
    return new RegExp(`^\\s*${step}: ${DATE_TIME}\\s*$`);
}

/** The lines of an open "History" window with this step, after its date and time. */
function historyLine(historyModal, step) {
    return historyLines(historyModal).filter({
        hasText: new RegExp(`^\\s*${DATE_TIME}\\s*${step}\\s*$`),
    });
}

/** The review link of a reviewer email's HTML body. */
function reviewLinkOf(html) {
    const link = (html || '').match(/href=["']([^"']*\/reviewer\/submission[^"']*)["']/);
    expect(link, 'the email carries a review link').not.toBeNull();
    return link[1].replace(/&amp;/g, '&');
}

/** The upload window's three steps, as its tabs read. */
const UPLOAD_STEPS = ['1. Upload File', '2. Review Details', '3. Confirm'];

/** An in-memory file for the review window's "Upload File". */
function pdfPayload(name) {
    return {name, mimeType: 'application/pdf', buffer: Buffer.from(`%PDF-1.4\n% ${name}\n%%EOF\n`)};
}

/** Parallel-safe unique tag: single alphanumeric token, ≤32 chars. */
function makeTag(testInfo, scenarioKey) {
    const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6);
    return `${scenarioKey}ompw${testInfo.parallelIndex}${rand}`;
}

/** Seed a monograph on publicknowledge straight into External Review. */
async function seedExternal(ompApi, tag, reviewers = [], extra = {}) {
    return ompApi.createSubmission({
        tag,
        context: PK,
        submitter: 'author.alex',
        series: 'monographs',
        decisions: ['skipInternalReview'],
        reviewRounds: [{stage: 'external', reviewers}],
        ...extra,
    });
}

/**
 * Seed a scratch press (unique throwaway mailboxes / unshared toast queues)
 * with a manager, an author, and the given extra users, plus a monograph in
 * External Review round 1. `context` and `submission` extend the two seed
 * requests (review forms, participants), `author` the author's entry.
 */
async function seedScratchPress(
    ompApi,
    tag,
    extraUsers,
    reviewers = [],
    {context = {}, submission = {}, author: authorExtra = {}} = {}
) {
    const manager = `mgr${tag}`;
    const author = `au${tag}`;
    await ompApi.createContext({
        tag,
        users: [
            {username: manager, roles: ['manager'], givenName: `Mgr${tag}`, familyName: 'Manager'},
            {username: author, roles: ['author'], givenName: `Au${tag}`, familyName: 'Author', ...authorExtra},
            ...extraUsers,
        ],
        ...context,
    });
    const seeded = await ompApi.createSubmission({
        tag,
        context: tag,
        submitter: author,
        decisions: ['skipInternalReview'],
        reviewRounds: [{stage: 'external', reviewers}],
        ...submission,
    });
    return {manager, author, seeded};
}

/**
 * Send a free-form "Email Reviewer" message from the row (subject and body
 * filled — A13 unasserted) and resolve once the window has closed.
 */
async function emailReviewer(page, row, {subject, body}) {
    const menu = await openRowMenu(page, row);
    await menuEntry(menu, 'Email Reviewer').click();
    const emailModal = page.locator('[data-cy="active-modal"]').last();
    const subjectInput = emailModal.locator('input[name="subject"]');
    await expect(subjectInput).toBeVisible({timeout: 20_000});
    await subjectInput.fill(subject);
    // The message editor is ready before the first key (shared/playwright/support/richtext.js).
    const messageIframe = page.locator('iframe[id^="message"]').last();
    await waitForEditorReady(page, await editorIdOf(messageIframe));
    const bodyFrame = messageIframe.contentFrame().locator('body');
    await bodyFrame.click();
    await bodyFrame.fill(body);
    await emailModal.getByRole('button', {name: 'Send Email'}).click();
    await expect(subjectInput).toBeHidden({timeout: 20_000});
    return emailModal;
}

test.describe('Reviewer assignment & management (U27)', () => {
    test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(300_000));

    test('S1: invite a reviewer', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s1');
        // Scratch press: the add notices are server-fed toasts (a throwaway
        // manager's queue is this test's alone) and the second reviewer's
        // silence needs a unique mailbox.
        const first = `rva${tag}`;
        const second = `rvb${tag}`;
        const firstName = `First${tag} Reviewer`;
        const firstEmail = `${tag}one@mail.test`;
        const secondEmail = `${tag}two@mail.test`;
        const {manager, seeded} = await seedScratchPress(ompApi, tag, [
            {username: first, roles: ['externalReviewer'], givenName: `First${tag}`, familyName: 'Reviewer', email: firstEmail},
            {username: second, roles: ['externalReviewer'], givenName: `Second${tag}`, familyName: 'Reviewer', email: secondEmail},
        ]);

        const page = await (await asUser(manager)).newPage();
        const modal = await openEditorial(page, tag, seeded.submissionId);
        const addWindow = page.getByRole('dialog', {name: 'Add Reviewer', exact: true});
        const panelAdd = reviewerPanel(modal).getByRole('button', {name: 'Add Reviewer', exact: true});
        const presetDate = isoDate(daysFromNow(28));
        const changedDate = isoDate(daysFromNow(35));

        // "Add Reviewer": the window opens on "Locate a Reviewer" with no
        // request form and no submit button below the list (the search
        // box is the positive control on the same window; the form is kept
        // hidden until a reviewer is chosen, so hidden is the read).
        let addModal = await openAddReviewer(page, modal);
        await expect(
            addModal.getByRole('button', {name: 'Add Reviewer', exact: true})
        ).toBeHidden();
        await expect(
            addModal.locator('iframe[id^="personalMessage"]')
        ).toBeHidden();

        // Select the first reviewer: "Selected Reviewer" shows the name
        // alone, without an email address, with a "Change" link, and the
        // request form appears with the prefilled letter and the two due
        // dates, preset from the press's review setup (4/4 weeks on every
        // seeded context — Rule 9).
        const pickFirst = async () => {
            await searchReviewerList(page, addModal, `First${tag}`);
            await selectReviewerAndAwaitForm(page, addModal, firstName);
        };
        await pickFirst();
        await expect(addModal.getByText('Selected Reviewer')).toBeVisible();
        await expect(addModal.locator('#selectedReviewerName')).toHaveText(firstName);
        await expect(addModal.getByText(firstEmail)).toHaveCount(0);
        const changeLink = addModal.getByText('Change', {exact: true});
        await expect(changeLink).toBeVisible();
        await expect(
            page
                .frameLocator('iframe[id^="personalMessage"]')
                .last()
                .locator('body')
        ).toContainText('I believe that you would serve as an excellent reviewer');
        await expect(dateAltField(addModal, 'responseDueDate')).toHaveValue(presetDate);
        await expect(dateAltField(addModal, 'reviewDueDate')).toHaveValue(presetDate);

        // "Change": "Review Due Date" a week after its preset date, then
        // "Change": the search shows again, nothing asks; the same reviewer
        // selected again, the date is back at its preset.
        await typeDate(addModal, 'reviewDueDate', daysFromNow(35));
        const asked = [];
        const onDialog = (dialog) => {
            asked.push(dialog.message());
            dialog.dismiss().catch(() => {});
        };
        page.on('dialog', onDialog);
        await changeLink.click();
        await expect(addModal.getByRole('searchbox').first()).toBeVisible();
        await expect(
            addModal.getByRole('button', {name: 'Add Reviewer', exact: true})
        ).toBeHidden();
        page.off('dialog', onDialog);
        expect(asked).toEqual([]);
        await pickFirst();
        await expect(dateAltField(addModal, 'reviewDueDate')).toHaveValue(presetDate);

        // Every close below: the window goes, and the panel (its own "Add
        // Reviewer" is the positive control) has no row for the reviewer.
        const closedWithNoRow = async () => {
            await expect(addWindow).toHaveCount(0, {timeout: 20_000});
            await expect(panelAdd).toBeVisible();
            await expect(reviewerRow(modal, firstName)).toHaveCount(0);
            await pastWindowCloseSlot(page);
        };
        const addAgainAndPickFirst = async () => {
            addModal = await openAddReviewer(page, modal);
            await pickFirst();
        };

        // "Close" with a reviewer picked: closes at once, nothing asks.
        await expect(addWindow).toBeVisible();
        expect(await pressTopClose(page, addModal, 'dismiss')).toEqual([]);
        await closedWithNoRow();
        await addAgainAndPickFirst();

        // "Close" after a date change: "Review Due Date" a week after its
        // preset, typed as YYYY-MM-DD (the step does not check the
        // calendar's screen-reader exposure, which this second window
        // lacks, register finding A54). It asks; "Cancel" keeps the window
        // with the changed date; "Close" again and "OK" close it, and no
        // row shows, on the page and after a reload.
        await typeDate(addModal, 'reviewDueDate', daysFromNow(35));
        expect(await pressTopClose(page, addModal, 'dismiss')).toEqual([CHANGED_QUESTION]);
        await expect(addWindow).toBeVisible();
        await expect(addModal.locator('#selectedReviewerName')).toHaveText(firstName);
        await expect(dateAltField(addModal, 'reviewDueDate')).toHaveValue(changedDate);
        await expect(
            addModal.locator('input[name="reviewDueDate-removed"]')
        ).toHaveValue(changedDate);
        expect(await pressTopClose(page, addModal, 'accept')).toEqual([CHANGED_QUESTION]);
        await closedWithNoRow();
        await page.reload();
        await expect(
            modal.getByRole('heading', {name: /^Workflow:/}).first()
        ).toBeVisible({timeout: 20_000});
        await expect(panelAdd).toBeVisible({timeout: 20_000});
        await expect(reviewerRow(modal, firstName)).toHaveCount(0);

        // "Close" after a change to "Review Type": "Open" chosen, the same
        // question; "OK" closes and no row is added. Then the same with
        // "Do not send email to Reviewer." ticked.
        await addAgainAndPickFirst();
        await reviewTypeRadio(addModal, 'Open').check();
        await expect(reviewTypeRadio(addModal, 'Open')).toBeChecked();
        expect(await pressTopClose(page, addModal, 'accept')).toEqual([CHANGED_QUESTION]);
        await closedWithNoRow();
        await addAgainAndPickFirst();
        await skipEmailBox(addModal).check();
        expect(await pressTopClose(page, addModal, 'accept')).toEqual([CHANGED_QUESTION]);
        await closedWithNoRow();
        await addAgainAndPickFirst();

        // The add: the notice, the "Request Sent" row (its "Response due:"
        // line is register finding A7, unasserted), the request email
        // under the manager's name with the letter's text in its body,
        // and the activity-log entry.
        await addModal
            .getByRole('button', {name: 'Add Reviewer', exact: true})
            .click();
        await expect(
            page.getByText(
                `${firstName} was assigned to review this submission and sent an email notification.`
            )
        ).toBeVisible({timeout: 20_000});
        const row = reviewerRow(modal, firstName);
        await expect(row).toBeVisible({timeout: 20_000});
        await expect(row).toContainText('Request Sent');
        const request = await pkpMail.find({
            to: firstEmail,
            subject: 'Manuscript Review Request',
        });
        expect(request.From.Name).toBe(`Mgr${tag} Manager`);
        const requestBody = await pkpMail.fullMessage(request.ID);
        expect(
            `${requestBody.Text || ''} ${requestBody.HTML || ''}`.replace(/\s+/g, ' ')
        ).toContain('I believe that you would serve as an excellent reviewer');
        await pastWindowCloseSlot(page);
        const log = await openActivityLog(page);
        await expect(
            activityLogRow(log, 'has been assigned to review submission')
        ).toContainText(firstName);
        await log.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(log).toBeHidden({timeout: 20_000});

        // "Editorial Notes": the row's "More Actions" menu lists, in
        // order, only these eight entries (the whole menu, read as one
        // list). Pressing "Editorial Notes" opens one text field above the
        // audience guidance.
        const modal2 = await openEditorial(page, tag, seeded.submissionId);
        const row2 = reviewerRow(modal2, firstName);
        const orderMenu = await openRowMenu(page, row2);
        await expect(menuEntries(orderMenu)).toHaveText([
            'Review Details',
            'Email Reviewer',
            'Edit',
            'Unassign Reviewer',
            'History',
            'Login As',
            'Editorial Notes',
            'Log Response',
        ]);
        await closeRowMenu(page, row2, orderMenu);
        const notes = await openEditorialNotes(page, row2);
        const guidance = notes.getByText(
            'Record notes about this reviewer that you would like to make visible to other administrators, managers and all editors. Notes will be visible for future review assignments.'
        );
        await expect(guidance).toBeVisible();
        const notesBox = notes.locator('iframe[id^="gossip"]');
        await expect(notesBox).toHaveCount(1);
        await expect(notesBox).toBeVisible();
        await expect(async () => {
            const box = await notesBox.boundingBox();
            const text = await guidance.boundingBox();
            expect(box.y).toBeLessThan(text.y);
        }).toPass({timeout: 10_000});
        await closeLegacyWindow(page, notes);
        await pastWindowCloseSlot(page);

        // "Do not send email to Reviewer.": the second reviewer's add reads
        // "was not sent an email notification." and the row "Request Sent".
        const addModal2 = await openAddReviewer(page, modal2);
        await searchReviewerList(page, addModal2, `Second${tag}`);
        await selectReviewerAndAwaitForm(page, addModal2, `Second${tag} Reviewer`);
        await skipEmailBox(addModal2).check();
        await addModal2
            .getByRole('button', {name: 'Add Reviewer', exact: true})
            .click();
        await expect(
            page.getByText(
                `Second${tag} Reviewer was assigned to review this submission and was not sent an email notification.`
            )
        ).toBeVisible({timeout: 20_000});
        const secondRow = reviewerRow(modal2, `Second${tag} Reviewer`);
        await expect(secondRow).toBeVisible({timeout: 20_000});
        await expect(secondRow).toContainText('Request Sent');

        // Control: the second reviewer's mailbox holds no request email —
        // bounded by a later Email Reviewer message to the same mailbox.
        await pastWindowCloseSlot(page);
        await emailReviewer(page, secondRow, {
            subject: `Control ctl${tag}`,
            body: `Control body ctl${tag}.`,
        });
        await pkpMail.expectNone({
            to: secondEmail,
            subject: 'Manuscript Review Request',
            afterControl: {to: secondEmail, contains: `ctl${tag}`},
        });
    });

    test('S2: the list warns before anonymity breaks', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s2');
        // Scratch press: the lock needs a reviewer who is also a Press
        // Manager, and no seeded user may gain a role (PRINCIPLES A7).
        const assigned = `rva${tag}`;
        const lockedMgr = `rvb${tag}`;
        const decliner = `rvc${tag}`;
        // Thirty more never-assigned reviewers push the pool past the
        // list's page of 30 (the opening list pages). The eighth is the
        // entry read; the ninth shares the author's affiliation.
        const pool = Array.from({length: 30}, (_, i) => ({
            username: `rp${String(i).padStart(2, '0')}${tag}`,
            roles: ['externalReviewer'],
            givenName: `Pool${String(i).padStart(2, '0')}${tag}`,
            familyName: 'Reviewer',
            ...(i === 8 ? {affiliation: 'Harbour University'} : {}),
        }));
        const poolEmail = `${tag}pool@mail.test`;
        pool[7].email = poolEmail;
        const {manager, seeded} = await seedScratchPress(
            ompApi,
            tag,
            [
                {username: assigned, roles: ['externalReviewer'], givenName: `Assigned${tag}`, familyName: 'Reviewer'},
                {username: lockedMgr, roles: ['manager', 'externalReviewer'], givenName: `Locked${tag}`, familyName: 'Reviewer'},
                {username: decliner, roles: ['externalReviewer'], givenName: `Refused${tag}`, familyName: 'Reviewer'},
                ...pool,
            ],
            [
                {username: assigned, status: 'invited'},
                {username: decliner, status: 'declined'},
            ],
            {author: {affiliation: 'Harbour University'}}
        );

        const page = await (await asUser(manager)).newPage();
        const modal = await openEditorial(page, tag, seeded.submissionId);
        let addModal = await openAddReviewer(page, modal);

        // The opening list: the submission's author named in bold above
        // it; the "Filters" sidebar's five sliders, each disabled until its
        // enable button is pressed; 30 entries above the "View additional
        // pages" bar.
        await expect(authorName(addModal, `Au${tag} Author`)).toBeVisible();
        const sidebar = await openFiltersSidebar(addModal);
        const sliderTitles = [
            'Rated at least',
            'Reviews completed',
            'Days since last review assigned',
            'Active reviews currently assigned',
            'Average days to complete review',
        ];
        await expect(sidebar.locator('.pkpFilter--slider')).toHaveCount(sliderTitles.length);
        for (const title of sliderTitles) {
            const slider = filterSlider(sidebar, title);
            await expect(slider).toBeVisible();
            // A range filter ("Days since…", "Active reviews…") is two
            // range inputs (more than / less than); every input of the
            // slider sits disabled.
            const inputs = filterSliderInput(slider);
            await expect(inputs.first()).toBeAttached();
            for (const input of await inputs.all()) {
                await expect(input).toBeDisabled();
            }
            await expect(filterEnableButton(slider, title)).toBeVisible();
        }
        await expect(listEntries(addModal)).toHaveCount(30);
        await expect(paginationBar(addModal)).toBeVisible();

        // Enabling "Reviews completed" enables that slider (the others stay
        // disabled); the same button, now "Clear filter: …", disables it.
        // The name searches below run with the filter cleared: what a
        // search shows while it stays enabled is register finding A28.
        const completedSlider = filterSlider(sidebar, 'Reviews completed');
        await filterEnableButton(completedSlider, 'Reviews completed').click();
        await expect(filterSliderInput(completedSlider)).toBeEnabled();
        await expect(filterSliderInput(filterSlider(sidebar, 'Rated at least'))).toBeDisabled();
        await filterClearButton(completedSlider, 'Reviews completed').click();
        await expect(filterSliderInput(completedSlider)).toBeDisabled();

        // A never-assigned reviewer's entry: the name, the completed count
        // "0" and "Never assigned", no "{N} active" badge.
        const completedCount = (entry) => entry.locator('.listPanel__item--reviewer__complete');
        await searchReviewerList(page, addModal, `Pool07${tag}`);
        const poolEntry = reviewerListEntry(addModal, `Pool07${tag} Reviewer`);
        await expect(listEntries(addModal)).toHaveCount(1);
        await expect(poolEntry).toBeVisible();
        await expect(completedCount(poolEntry)).toHaveText('0');
        await expect(poolEntry).toContainText('Never assigned');
        await expect(poolEntry.getByText(/\d+ active/)).toHaveCount(0);

        // The other ways to search: that reviewer's email address, and the
        // shared affiliation in small letters, whose entry is badged; the
        // "Clear search phrase" button brings the 30 entries back.
        await searchReviewerList(page, addModal, poolEmail);
        await expect(listEntries(addModal)).toHaveCount(1);
        await expect(poolEntry).toBeVisible();
        await searchReviewerList(page, addModal, 'harbour university');
        const sameEntry = reviewerListEntry(addModal, `Pool08${tag} Reviewer`);
        await expect(listEntries(addModal)).toHaveCount(1);
        await expect(sameEntry.getByText('Same institution as author')).toBeVisible();
        await addModal.getByRole('button', {name: 'Clear search phrase'}).click();
        await expect(listEntries(addModal)).toHaveCount(30);
        await expect(addModal.getByRole('searchbox').first()).toHaveValue('');

        // A locked entry: the author-identity warning, no count, no "Never
        // assigned", no Select button; "Unlock" shows all three; after a
        // select and "Change" the entry is locked again; unlocked once
        // more, the add goes through.
        const lockedEntry = reviewerListEntry(addModal, `Locked${tag} Reviewer`);
        const expectLocked = async () => {
            await searchReviewerList(page, addModal, `Locked${tag}`);
            await expect(
                lockedEntry.getByText(
                    'This reviewer is locked because they have been assigned a role which allows them to view the author\'s identity. Anonymous peer review can not be guaranteed. Would you like to unlock this reviewer anyway?'
                )
            ).toBeVisible();
            await expect(completedCount(lockedEntry)).toHaveCount(0);
            await expect(lockedEntry.getByText('Never assigned')).toHaveCount(0);
            await expect(selectButton(lockedEntry)).toHaveCount(0);
        };
        const unlock = async () => {
            await lockedEntry.getByText('Unlock', {exact: true}).click();
            await expect(selectButton(lockedEntry)).toBeVisible();
            await expect(completedCount(lockedEntry)).toHaveText('0');
            await expect(lockedEntry.getByText('Never assigned')).toBeVisible();
        };
        await expectLocked();
        await unlock();
        await selectReviewerAndAwaitForm(page, addModal, `Locked${tag} Reviewer`);
        await addModal.getByText('Change', {exact: true}).click();
        await expect(addModal.getByRole('searchbox').first()).toBeVisible();
        await expectLocked();
        await unlock();
        await selectReviewerAndAwaitForm(page, addModal, `Locked${tag} Reviewer`);
        await addModal
            .getByRole('button', {name: 'Add Reviewer', exact: true})
            .click();
        const lockedRow = reviewerRow(modal, `Locked${tag} Reviewer`);
        await expect(lockedRow).toBeVisible({timeout: 20_000});
        await expect(lockedRow).toContainText('Request Sent');
        await pastWindowCloseSlot(page);

        // Entries already on the round, the invited and the declined: the
        // notice under a warning sign, no count, no Select button.
        addModal = await openAddReviewer(page, modal);
        for (const name of [`Assigned${tag}`, `Refused${tag}`]) {
            await searchReviewerList(page, addModal, name);
            const entry = reviewerListEntry(addModal, `${name} Reviewer`);
            const notice = entry.locator('.listPanel__item--reviewer__notice');
            await expect(notice).toHaveCount(1);
            await expect(notice).toHaveText(
                /^\s*This reviewer has already been assigned to this review round\.\s*$/
            );
            await expect(notice.locator('svg')).toBeVisible();
            await expect(completedCount(entry)).toHaveCount(0);
            await expect(selectButton(entry)).toHaveCount(0);
        }

        // Control: the signed-in manager owns no row, and their menu on the
        // invited reviewer's row offers "Editorial Notes".
        await closeTopModal(page);
        await expect(addModal.getByRole('searchbox')).toHaveCount(0);
        const modal2 = await openEditorial(page, tag, seeded.submissionId);
        const assignedRow = reviewerRow(modal2, `Assigned${tag} Reviewer`);
        await expect(assignedRow).toBeVisible();
        await expect(reviewerRow(modal2, `Mgr${tag} Manager`)).toHaveCount(0);
        const assignedMenu = await openRowMenu(page, assignedRow);
        await expect(menuEntry(assignedMenu, 'Editorial Notes')).toBeVisible();
    });

    test('S3: create a brand-new reviewer', async ({ompApi, asUser, pkpMail, browser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s3');
        const email = `${tag}new@mail.test`;
        // "Suggest" builds the first letter of the given name and the
        // family name; usernames are unique across the site, so the family
        // name and the interest carry the tag.
        const family = `Fr${tag}`;
        const suggestedUsername = `pfr${tag}`;
        const reviewerName = `Petra ${family}`;
        const interest = `limnology${tag}`;
        // Scratch press: the refusals are server-fed toasts, and the Press
        // Manager's own username and address are the duplicates.
        const {manager, seeded} = await seedScratchPress(ompApi, tag, []);
        const managerEmail = `${manager}@mail.test`;

        const page = await (await asUser(manager)).newPage();
        const modal = await openEditorial(page, tag, seeded.submissionId);
        let addModal = await openAddReviewer(page, modal);

        // "Back to Search": a given name typed, the list shows again and
        // nothing asks; the form opened again, the name is empty.
        const givenName = addModal.locator('input[name="givenName[en]"]');
        const createNew = addModal.getByText('Create New Reviewer', {exact: true});
        await createNew.click();
        await expect(givenName).toBeVisible({timeout: 20_000});
        await awaitRequestFormReady(page, addModal);
        await givenName.fill('Petra');
        const asked = [];
        const onDialog = (dialog) => {
            asked.push(dialog.message());
            dialog.dismiss().catch(() => {});
        };
        page.on('dialog', onDialog);
        await addModal.getByText('Back to Search', {exact: true}).click();
        await expect(addModal.getByRole('searchbox').first()).toBeVisible({timeout: 20_000});
        await expect(givenName).toBeHidden();
        page.off('dialog', onDialog);
        expect(asked).toEqual([]);
        await createNew.click();
        await expect(givenName).toBeVisible({timeout: 20_000});
        await expect(givenName).toHaveValue('');

        // "Create New Reviewer": the account fields stand above the request
        // form; no "Appear on the masthead" box. Control: one reviewer
        // group serves the stage, so there is no reviewer role select
        // either (the username field beside them is the positive control).
        const username = addModal.locator('input[name="username"]');
        await expect(username).toBeVisible();
        await expect(addModal.getByRole('checkbox', {name: 'Appear on the masthead'})).toHaveCount(0);
        await expect(addModal.locator('select[name="userGroupId"]')).toHaveCount(0);
        await awaitRequestFormReady(page, addModal);
        await expect(async () => {
            const account = await username.boundingBox();
            const letter = await addModal.locator('iframe[id^="personalMessage"]').boundingBox();
            expect(account.y).toBeLessThan(letter.y);
        }).toPass({timeout: 10_000});
        await givenName.fill('Petra');
        await addModal.locator('input[name="familyName[en]"]').fill(family);
        const emailInput = addModal.locator('input[name="email"]');
        await emailInput.fill(email);
        await addModal.getByText('Suggest', {exact: true}).click();
        await expect(username).toHaveValue(suggestedUsername, {timeout: 10_000});

        // "Reviewing Interests": the word typed and Enter pressed, it
        // stands in the field as a tag.
        const interestBox = addModal.locator('ul.tagit li.tagit-new input');
        await interestBox.click();
        await interestBox.pressSequentially(interest, {delay: 20});
        await interestBox.press('Enter');
        await expect(addModal.locator('ul.tagit .tagit-label')).toHaveText([interest]);

        // What the form refuses: an empty given name, an address that is
        // none, a username with a space.
        const submit = addModal.getByRole('button', {name: 'Add Reviewer', exact: true});
        const required = addModal.getByText('This field is required.').filter({visible: true});
        await expect(required).toHaveCount(0);
        await givenName.fill('');
        await submit.click();
        await expect(required).toHaveCount(1, {timeout: 10_000});
        await expect(submit).toBeVisible();
        await givenName.fill('Petra');
        await emailInput.fill('petra.fresh');
        await submit.click();
        await expect(
            addModal.getByText('Please enter a valid email address.').filter({visible: true})
        ).toHaveCount(1, {timeout: 10_000});
        await emailInput.fill(email);
        await username.fill('petra fresh');
        await submit.click();
        await expect(
            pageNotices(page).filter({
                hasText: 'The username can contain only lower-case alphanumeric characters, underscores, and hyphens, and must begin and end with an alphanumeric character.',
            })
        ).toBeVisible({timeout: 20_000});

        // Duplicates refused: the manager's own username, then their own
        // address, each with its toast.
        await username.fill(manager);
        await submit.click();
        await expect(
            pageNotices(page).filter({hasText: 'The selected username is already in use by another user.'})
        ).toBeVisible({timeout: 20_000});
        await username.fill(suggestedUsername);
        await emailInput.fill(managerEmail);
        await submit.click();
        await expect(
            pageNotices(page).filter({hasText: 'The selected email address is already in use by another user.'})
        ).toBeVisible({timeout: 20_000});

        // The add: the one row, "Request Sent".
        await emailInput.fill(email);
        await submit.click();
        const row = reviewerRow(modal, reviewerName);
        await expect(row).toBeVisible({timeout: 20_000});
        await expect(row).toContainText('Request Sent');
        await expect(row).toHaveCount(1);
        await pastWindowCloseSlot(page);

        // The search by interest lists them.
        addModal = await openAddReviewer(page, modal);
        await searchReviewerList(page, addModal, interest);
        await expect(reviewerListEntry(addModal, reviewerName)).toBeVisible();
        await expect(listEntries(addModal)).toHaveCount(1);

        // The press's users list shows the new account with the Reviewer
        // role.
        const access = new UsersAccessPage(page, tag);
        await access.goto();
        await access.searchUsers(family);
        const userRow = access.userRow(family);
        await expect(userRow).toBeVisible();
        await expect(userRow).toContainText('External Reviewer');

        // The new address's mailbox holds the registration email (username
        // and password) and the review request.
        const registration = await pkpMail.find({
            to: email,
            subject: 'Registration as Reviewer',
        });
        await pkpMail.find({
            to: email,
            subject: 'Manuscript Review Request',
        });
        const full = await pkpMail.fullMessage(registration.ID);
        const passwordMatch = (full.HTML || full.Text).match(
            /Password: ([^<\s&]+)/
        );
        expect(passwordMatch).not.toBeNull();
        const password = passwordMatch[1];
        expect((full.HTML || full.Text).includes(suggestedUsername)).toBe(true);

        // First sign-in with the generated password lands on Change Password.
        const anonCtx = await browser.newContext({
            storageState: {cookies: [], origins: []},
        });
        const loginPage = await anonCtx.newPage();
        await loginPage.goto('/index.php/index/en/login');
        await loginPage.locator('input#username').fill(suggestedUsername);
        await loginPage.locator('input#password').fill(password);
        await loginPage.locator('form#login button').click();
        await expect(
            loginPage.getByText('Change Password').first()
        ).toBeVisible({timeout: 20_000});
        await anonCtx.close();
    });

    test('S4: enroll an existing user', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s4');
        // Scratch press: enrolling grants a permanent reviewer role, so the
        // enrollee must be a throwaway (never a seeded user).
        const enrollee = `enr${tag}`;
        const existingRev = `exr${tag}`;
        const {manager, seeded} = await seedScratchPress(ompApi, tag, [
            {username: enrollee, roles: ['author'], givenName: `Enrolee${tag}`, familyName: 'Person'},
            {username: existingRev, roles: ['externalReviewer'], givenName: `Extrev${tag}`, familyName: 'Reviewer'},
        ]);

        const page = await (await asUser(manager)).newPage();
        const modal = await openEditorial(page, tag, seeded.submissionId);
        let addModal = await openAddReviewer(page, modal);

        // The enroll form's "Close": the Author's name typed into "Search
        // By Name" and no suggestion picked (the autocomplete's own answer
        // bounds the typing), the top "Close" asks "The data on this form
        // has changed. Do you wish to continue without saving?"; "OK"
        // closes the window and no row is added (the panel's "Add
        // Reviewer" is the positive control); "Add Reviewer" again.
        await addModal.getByText('Enroll Existing User', {exact: true}).click();
        await expect(enrollSearchBox(addModal)).toBeVisible({timeout: 20_000});
        await awaitRequestFormReady(page, addModal);
        await enrollAutocomplete(page, addModal, `Enrolee${tag}`);
        const asked = await pressTopClose(page, addModal, 'accept');
        expect(asked).toEqual([CHANGED_QUESTION]);
        await expect(addModal.getByRole('heading', {name: 'Locate a Reviewer'})).toBeHidden({timeout: 20_000});
        await expect(
            reviewerPanel(modal).getByRole('button', {name: 'Add Reviewer', exact: true})
        ).toBeVisible();
        await expect(reviewerRow(modal, `Enrolee${tag} Person`)).toHaveCount(0);
        await pastWindowCloseSlot(page);
        addModal = await openAddReviewer(page, modal);

        // "Enroll Existing User": the form's heading, "Search By Name" and the
        // one-option reviewer role select; no "Appear on the masthead" box.
        await addModal.getByText('Enroll Existing User', {exact: true}).click();
        await expect(
            addModal.getByText('Enroll an Existing User as Reviewer')
        ).toBeVisible({timeout: 20_000});
        await expect(addModal.getByText('Search By Name')).toBeVisible();
        const roleSelect = addModal.locator('select[name="userGroupId"]');
        await expect(roleSelect).toBeVisible();
        await expect(roleSelect.locator('option')).toHaveCount(1);
        await roleSelect.selectOption({label: 'External Reviewer'});
        await expect(addModal.getByRole('checkbox', {name: 'Appear on the masthead'})).toHaveCount(0);

        // Submitting with the field empty: "This field is required."
        // under the box.
        await awaitRequestFormReady(page, addModal);
        await addModal
            .getByRole('button', {name: 'Add Reviewer', exact: true})
            .click();
        const required = addModal.getByText('This field is required.');
        await expect(required).toBeVisible({timeout: 10_000});

        // A name typed, not picked: the Author's name typed and the box
        // left (a click on the form's heading) without a suggestion picked
        // is cleared; "Add Reviewer" shows "This field is required." under
        // the box again.
        await enrollAutocomplete(page, addModal, `Enrolee${tag}`);
        await expect(enrollSearchBox(addModal)).toHaveValue(`Enrolee${tag}`);
        await addModal.getByText('Enroll an Existing User as Reviewer').click();
        await expect(enrollSearchBox(addModal)).toHaveValue('');
        await addModal
            .getByRole('button', {name: 'Add Reviewer', exact: true})
            .click();
        await expect(required).toBeVisible({timeout: 10_000});

        // Enter on a name typed, not picked: the notice "An existing user
        // must be entered." and no row; the window stays open.
        await enrollAutocomplete(page, addModal, `Enrolee${tag}`);
        await enrollSearchBox(addModal).press('Enter');
        await expect(
            pageNotices(page).filter({hasText: 'An existing user must be entered.'})
        ).toBeVisible({timeout: 20_000});
        await expect(roleSelect).toBeVisible();
        await expect(reviewerRow(modal, `Enrolee${tag} Person`)).toHaveCount(0);

        // The pick: the autocomplete offers users of the press with no
        // reviewer role. The message shows again on an empty press, so its
        // clearing is the pick's; then "Close" asks, "Cancel" keeps the
        // window with the Author still in the box, and the add goes through.
        await enrollSearchBox(addModal).fill('');
        await addModal
            .getByRole('button', {name: 'Add Reviewer', exact: true})
            .click();
        await expect(required).toBeVisible({timeout: 10_000});
        const suggestions = await enrollAutocomplete(page, addModal, `Enrolee${tag}`);
        await suggestions.getByText(`Enrolee${tag} Person`).first().click();
        await expect(required).toBeHidden();
        await expect(enrollSearchBox(addModal)).toHaveValue(new RegExp(`Enrolee${tag} Person`));
        const pickedValue = await enrollSearchBox(addModal).inputValue();
        expect(await pressTopClose(page, addModal, 'dismiss')).toEqual([CHANGED_QUESTION]);
        await expect(roleSelect).toBeVisible();
        await expect(enrollSearchBox(addModal)).toHaveValue(pickedValue);
        await addModal
            .getByRole('button', {name: 'Add Reviewer', exact: true})
            .click();
        const row = reviewerRow(modal, `Enrolee${tag} Person`);
        await expect(row).toBeVisible({timeout: 20_000});
        await expect(row).toContainText('Request Sent');

        // The press's users list shows the user now also holds the role.
        const access = new UsersAccessPage(page, tag);
        await access.goto();
        await access.searchUsers(`Enrolee${tag}`);
        const userRow = access.userRow(`Enrolee${tag}`);
        await expect(userRow).toBeVisible();
        await expect(userRow).toContainText('External Reviewer');

        // Control: an existing reviewer's name finds nothing (bounded by
        // the autocomplete's own response).
        const modal2 = await openEditorial(page, tag, seeded.submissionId);
        addModal = await openAddReviewer(page, modal2);
        await addModal.getByText('Enroll Existing User', {exact: true}).click();
        await expect(enrollSearchBox(addModal)).toBeVisible({timeout: 20_000});
        const empty = await enrollAutocomplete(page, addModal, `Extrev${tag}`);
        await expect(empty).toContainText('No Matches');
        await expect(empty.getByText(`Extrev${tag}`)).toHaveCount(0);
    });

    test('S5: deadlines are validated', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s5');
        // Scratch press: the refusal's notice is a server-fed form-error
        // notice (Form::validate, NOTIFICATION_TYPE_FORM_ERROR), drained by
        // whichever page of the user loads next, so it is read by a
        // throwaway manager no other test signs in as (parallel lesson 2).
        const reviewer = `rev${tag}`;
        const {manager, seeded} = await seedScratchPress(ompApi, tag, [
            {username: reviewer, roles: ['externalReviewer'], givenName: `Due${tag}`, familyName: 'Reviewer'},
        ]);
        const reviewerName = `Due${tag} Reviewer`;

        const page = await (await asUser(manager)).newPage();
        const modal = await openEditorial(page, tag, seeded.submissionId);
        const addModal = await openAddReviewer(page, modal);
        await searchReviewerList(page, addModal, `Due${tag}`);
        await selectReviewerAndAwaitForm(page, addModal, reviewerName);

        // "Files To Be Reviewed": the round carries no files (the seed
        // uploads none), so the list is empty — no file row, no box to
        // tick — and the inline warning "No Files Selected" shows.
        const filesGrid = filesToBeReviewedGrid(addModal);
        await expect(noFilesWarning(addModal)).toBeVisible({timeout: 20_000});
        await expect(filesGrid).toBeAttached();
        await expect(filesGrid.locator('input[type="checkbox"]')).toHaveCount(0);
        await expect(filesGrid.locator('tr.gridRow')).toHaveCount(0);

        // The permanent guidance sentence states the rule.
        await expect(addModal.getByText(DATE_RULE)).toBeVisible();

        // Inverted dates (calendar picks — A16): "Add Reviewer", read at
        // once: a notice at the top right, gone by itself within seconds,
        // refuses the dates (its wording is register finding A45, so the
        // sentence is matched with the misspelt word left open); no
        // assignment is created and the window stays open.
        await pickDate(page, addModal, 'reviewDueDate', daysFromNow(7));
        const refused = page.waitForResponse((r) =>
            r.url().includes('update-reviewer')
        );
        await addModal
            .getByRole('button', {name: 'Add Reviewer', exact: true})
            .click();
        await refused;
        const notice = page
            .locator('.app__notifications .pkpNotification')
            .filter({hasText: DATE_REFUSAL});
        await expect(notice).toBeVisible({timeout: 20_000});
        await expect(notice).toHaveText(noticeReading(ADD_REFUSAL));
        await expect(notice).toBeHidden({timeout: 30_000});
        await expect(
            addModal.getByRole('button', {name: 'Add Reviewer', exact: true})
        ).toBeVisible();
        await expect(addModal.getByText(DATE_RULE)).toBeVisible();

        // Control: "Review Due Date" on the same day as "Response Due
        // Date" (four weeks, the seeded press's preset) is taken: the row
        // appears.
        await pickDate(page, addModal, 'reviewDueDate', daysFromNow(28));
        await expect(dateAltField(addModal, 'responseDueDate')).toHaveValue(isoDate(daysFromNow(28)));
        await addModal
            .getByRole('button', {name: 'Add Reviewer', exact: true})
            .click();
        const row = reviewerRow(modal, reviewerName);
        await expect(row).toBeVisible({timeout: 20_000});
        await expect(row).toContainText('Request Sent');
        // The refused press created no assignment: the reviewer has the one
        // row the accepted press added.
        await expect(row).toHaveCount(1);
    });

    test('S6: edit an assignment, reviewer is told', async ({ompApi, asUser, pkpMail, browser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s6');
        const reviewer = `rev${tag}`;
        const reviewerEmail = `${tag}rev@mail.test`;
        const fileA = `rfa${tag}.txt`;
        const fileB = `rfb${tag}.txt`;
        const formTitle = `Form ${tag}`;
        const {manager, seeded} = await seedScratchPress(
            ompApi,
            tag,
            [{username: reviewer, roles: ['externalReviewer'], givenName: `Rev${tag}`, familyName: 'Reviewer', email: reviewerEmail}],
            [{username: reviewer, status: 'invited'}],
            {
                context: {
                    review: {reviewerAccessKeysEnabled: true},
                    reviewForms: [
                        {
                            title: formTitle,
                            elements: [{question: `Question ${tag}`, type: 'textarea'}],
                        },
                    ],
                },
            }
        );

        const page = await (await asUser(manager)).newPage();
        const modal = await openEditorial(page, tag, seeded.submissionId);
        // Two review files on the round (the seed carries none).
        await uploadRoundReviewFile(page, modal, fileA);
        await uploadRoundReviewFile(page, modal, fileB);
        const row = reviewerRow(modal, `Rev${tag} Reviewer`);

        // "Edit", the dates: the window shows the date rule; the inverted
        // dates are refused, read at once, by the notice at the top right
        // (A45's wording left open) and the window stays open; then the
        // review due date moves a week past the original 4 weeks (calendar
        // picks — A16). The files added after the assignment are ticked
        // here so the later files-only edit has boxes to untick.
        let editModal = await openEditReview(page, row);
        await expect(editModal.getByText(DATE_RULE)).toBeVisible();
        await pickDate(page, editModal, 'reviewDueDate', daysFromNow(7));
        const refused = page.waitForResponse((r) =>
            /\/update-review(\?|$)/.test(r.url())
        );
        await editModal.getByRole('button', {name: 'OK', exact: true}).click();
        await refused;
        const notice = page
            .locator('.app__notifications .pkpNotification')
            .filter({hasText: DATE_REFUSAL});
        await expect(notice).toBeVisible({timeout: 20_000});
        await expect(notice).toHaveText(noticeReading(ANY_REFUSAL));
        await expect(editModal.getByText('Review Type')).toBeVisible();
        await pickDate(page, editModal, 'reviewDueDate', daysFromNow(35));
        const fileBoxes = editModal.locator('input[name="selectedFiles[]"]');
        await expect(fileBoxes).toHaveCount(2);
        // Each tick slides the warning above the grid: the page object
        // presses once the window has stopped moving.
        for (const name of [fileA, fileB]) {
            await setEditReviewFile(editModal, name, true);
        }
        // The save closes the window with no notice (the refusal's has gone
        // by itself first, so a zero read means what it says).
        await expect(pageNotices(page)).toHaveCount(0, {timeout: 30_000});
        await saveEditReview(editModal);
        await waitForJQueryIdle(page);
        await expect(pageNotices(page)).toHaveCount(0);

        // The reviewer's side: the change notice's review link, opened
        // signed out, asks for the login although one-click access is on;
        // signed in, the Tasks panel holds "Review pending." and "Review
        // assignment updated.".
        const change = await pkpMail.find({
            to: reviewerEmail,
            subject: 'Your review assignment has been changed',
        });
        const revContext = await browser.newContext({storageState: {cookies: [], origins: []}});
        const revPage = await revContext.newPage();
        const login = new LoginPage(revPage);
        await revPage.goto(reviewLinkOf((await pkpMail.fullMessage(change.ID)).HTML));
        await login.expectForm();
        await login.signIn(reviewer, getPassword(reviewer));
        await revPage.goto(`/index.php/${tag}/en/dashboard/reviewAssignments`);
        let tasks = await openTasksPanel(revPage);
        await expect(tasks.getByText('Review pending.').first()).toBeVisible();
        await expect(
            tasks.getByText('Review assignment updated.').first()
        ).toBeVisible();
        await closeTopModal(revPage);

        // "Close" with a change: "Review Due Date" two weeks past the
        // original date and the top "Close": it asks "The data on this form
        // has changed. Do you wish to continue without saving?"; "Cancel"
        // keeps the window with the new date; "Close" again and "OK" close
        // it with the row unchanged; "Edit" again shows the date saved
        // before; "Close" with nothing changed closes at once.
        // A fresh landing first: a calendar opened from a second Edit window
        // on the same page never takes the day click.
        await openEditorial(page, tag, seeded.submissionId);
        await expect(row).toContainText('Request Sent');
        const rowBefore = (await row.innerText()).replace(/\s+/g, ' ').trim();
        editModal = await openEditReview(page, row);
        await expect(dateAltField(editModal, 'reviewDueDate')).toHaveValue(isoDate(daysFromNow(35)));
        await pickDate(page, editModal, 'reviewDueDate', daysFromNow(42));
        let asked = await pressTopClose(page, editModal, 'dismiss');
        expect(asked).toEqual([CHANGED_QUESTION]);
        await expect(editModal.getByText('Review Type')).toBeVisible();
        await expect(dateAltField(editModal, 'reviewDueDate')).toHaveValue(isoDate(daysFromNow(42)));
        asked = await pressTopClose(page, editModal, 'accept');
        expect(asked).toEqual([CHANGED_QUESTION]);
        await expect(editModal.getByText('Review Type')).toBeHidden({timeout: 20_000});
        await expect(row).toHaveText(rowBefore, {useInnerText: true});
        await pastWindowCloseSlot(page);
        editModal = await openEditReview(page, row);
        await expect(dateAltField(editModal, 'reviewDueDate')).toHaveValue(isoDate(daysFromNow(35)));
        asked = await pressTopClose(page, editModal, 'dismiss');
        await expect(editModal.getByText('Review Type')).toBeHidden({timeout: 20_000});
        expect(asked).toEqual([]);
        await pastWindowCloseSlot(page);

        // "Close" with another review type or form: each asks the same
        // question; "OK" leaves the old type and "None / Free Form Review".
        editModal = await openEditReview(page, row);
        const typeBefore = await editModal.getByRole('radio', {checked: true}).first().getAttribute('value');
        await expect(reviewTypeRadio(editModal, 'Open')).not.toBeChecked();
        await reviewTypeRadio(editModal, 'Open').check();
        expect(await pressTopClose(page, editModal, 'accept')).toEqual([CHANGED_QUESTION]);
        await expect(editModal.getByText('Review Type')).toBeHidden({timeout: 20_000});
        editModal = await openEditReview(page, row);
        await expect(reviewTypeRadio(editModal, 'Open')).not.toBeChecked();
        await expect(editModal.getByRole('radio', {checked: true}).first()).toHaveAttribute('value', typeBefore);
        await reviewFormSelect(editModal).selectOption({label: formTitle});
        expect(await pressTopClose(page, editModal, 'accept')).toEqual([CHANGED_QUESTION]);
        await expect(editModal.getByText('Review Type')).toBeHidden({timeout: 20_000});
        editModal = await openEditReview(page, row);
        await expect(reviewFormSelected(editModal)).toHaveText('None / Free Form Review');

        // "Close" with other files ticked: every file unticked, "Close"
        // closes at once with nothing asked, and "Edit" again shows them
        // ticked as before.
        const boxes = editModal.locator('input[name="selectedFiles[]"]');
        await expect(boxes).toHaveCount(2);
        for (const name of [fileA, fileB]) {
            await expect(editReviewFileBox(editModal, name)).toBeChecked();
            await setEditReviewFile(editModal, name, false);
        }
        expect(await pressTopClose(page, editModal, 'dismiss')).toEqual([]);
        await expect(editModal.getByText('Review Type')).toBeHidden({timeout: 20_000});
        editModal = await openEditReview(page, row);
        for (const name of [fileA, fileB]) {
            await expect(editReviewFileBox(editModal, name)).toBeChecked();
        }

        // "Files To Be Reviewed": untick every file: "No Files Selected"
        // appears; tick the first back: it disappears. Save.
        const noFiles = editModal.getByText('No Files Selected');
        await expect(noFiles).toBeHidden();
        for (const name of [fileA, fileB]) {
            await setEditReviewFile(editModal, name, false);
        }
        await expect(noFiles).toBeVisible();
        await setEditReviewFile(editModal, fileA, true);
        await expect(noFiles).toBeHidden();
        await saveEditReview(editModal);

        // The reviewer's files: "Respond to request" on their list opens
        // step 1, whose "Review Files" lists the first file alone (the
        // grid's own load bounds the absence).
        const list = new ReviewerAssignmentsPage(revPage, tag);
        await list.goto('actionRequired');
        await list.openWizard(list.row(`Submission ${tag}`), 'Respond to request');
        const wizard = new ReviewWizardPage(revPage, tag, {privateBoxLabel: 'For editor only'});
        await wizard.expectStep(1);
        await wizard.expectReviewFilesSettled(1);
        const filesGrid = wizard.reviewFilesGrid(1);
        await expect(filesGrid.getByText(fileA)).toBeVisible();
        await expect(filesGrid.getByText(fileB)).toHaveCount(0);

        // Control: a files-only edit sent nothing — one change notice and
        // one "Review assignment updated." ever, bounded by a later Email
        // Reviewer message to the same throwaway mailbox.
        await emailReviewer(page, row, {
            subject: `Control ctl${tag}`,
            body: `Control body ctl${tag}.`,
        });
        await pkpMail.find({to: reviewerEmail, contains: `ctl${tag}`});
        expect(
            await pkpMail.count({
                to: reviewerEmail,
                subject: 'Your review assignment has been changed',
            })
        ).toBe(1);
        await revPage.goto(`/index.php/${tag}/en/dashboard/reviewAssignments`);
        tasks = await openTasksPanel(revPage);
        await expect(tasks.getByText('Review assignment updated.')).toHaveCount(1);
        await revContext.close();
    });

    test('S7: remind an overdue reviewer', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s7');
        const overdueRev = `rva${tag}`;
        const onTimeRev = `rvb${tag}`;
        const acceptedRev = `rvc${tag}`;
        const overdueEmail = `${tag}rov@mail.test`;
        const onTimeEmail = `${tag}ont@mail.test`;
        const acceptedEmail = `${tag}acc@mail.test`;
        const {manager, seeded} = await seedScratchPress(
            ompApi,
            tag,
            [
                {username: overdueRev, roles: ['externalReviewer'], givenName: `Late${tag}`, familyName: 'Reviewer', email: overdueEmail},
                {username: onTimeRev, roles: ['externalReviewer'], givenName: `Ontime${tag}`, familyName: 'Reviewer', email: onTimeEmail},
                {username: acceptedRev, roles: ['externalReviewer'], givenName: `Slow${tag}`, familyName: 'Reviewer', email: acceptedEmail},
            ],
            [
                {username: overdueRev, status: 'invited'},
                {username: onTimeRev, status: 'invited'},
                {username: acceptedRev, status: 'accepted'},
            ]
        );

        const page = await (await asUser(manager)).newPage();
        let modal = await openEditorial(page, tag, seeded.submissionId);
        const row = reviewerRow(modal, `Late${tag} Reviewer`);

        // Backdate the response due date through the Edit window — the
        // screens' only route to an overdue row (the pickers accept past
        // dates; whether they should warn is open finding A17).
        const editModal = await openEditReview(page, row);
        await pickDate(page, editModal, 'responseDueDate', daysFromNow(-1));
        await saveEditReview(editModal);
        // The accepted reviewer: both dates backdated the same way (the
        // review date one day past, the response date before it, so the
        // window's own rule holds). A fresh landing first: the calendar
        // opened from a second Edit window on the same page never takes
        // the day click.
        const reviewDuePast = daysFromNow(-1);
        modal = await openEditorial(page, tag, seeded.submissionId);
        const acceptedEdit = await openEditReview(
            page,
            reviewerRow(modal, `Slow${tag} Reviewer`)
        );
        await pickDate(page, acceptedEdit, 'responseDueDate', daysFromNow(-2));
        await pickDate(page, acceptedEdit, 'reviewDueDate', reviewDuePast);
        await saveEditReview(acceptedEdit);

        // The row reads "Overdue" in red with "Response due: {date}" and
        // its button is "Send Reminder"; control: the on-schedule row reads
        // "Request Sent" and offers no such button.
        modal = await openEditorial(page, tag, seeded.submissionId);
        const overdueRow = reviewerRow(modal, `Late${tag} Reviewer`);
        await expect(statusTitle(overdueRow, 'Overdue')).toHaveClass(/text-negative/);
        await expect(overdueRow).toContainText(`Response due: ${isoDate(daysFromNow(-1))}`);
        const reminderButton = overdueRow.getByRole('button', {
            name: 'Send Reminder',
        });
        await expect(reminderButton).toBeVisible();
        const onTimeRow = reviewerRow(modal, `Ontime${tag} Reviewer`);
        await expect(onTimeRow).toContainText('Request Sent');
        await expect(
            onTimeRow.getByRole('button', {name: 'Send Reminder'})
        ).toHaveCount(0);

        // "Review Reminder": the reviewer's name and address, the message
        // under "Email to be sent to reviewer" with no choice of template,
        // and the schedule (reviewer not yet responded: Editor's Request +
        // both due dates).
        const reminderModal = await openReminder(page, overdueRow);
        await expect(reminderModal.locator('input[name="reviewerName"]')).toHaveValue(
            `Late${tag} Reviewer <${overdueEmail}>`
        );
        await expect(reminderModal.getByText('Email to be sent to reviewer')).toBeVisible();
        await expect(templateChooser(reminderModal)).toHaveCount(0);
        await expect(reminderModal.getByText("Editor's Request")).toBeVisible();
        await expect(
            reminderModal.getByText('Response Due Date').first()
        ).toBeVisible();
        await expect(
            reminderModal.getByText('Review Due Date').first()
        ).toBeVisible();
        await reminderModal
            .getByRole('button', {name: 'Send Reminder', exact: true})
            .click();
        // Throwaway manager: the toast queue is this test's alone.
        await expect(page.getByText('Notification sent.')).toBeVisible({
            timeout: 20_000,
        });

        // The reviewer's mailbox holds the reminder…
        await pkpMail.find({
            to: overdueEmail,
            subject: 'A reminder to please complete your review',
        });

        // …and "History" lists "Notified" and "Reminder", each after its
        // date and time (read BEFORE any response: its survival past one
        // is open finding A15).
        const historyModal = await openHistory(page, overdueRow);
        await expect(historyLine(historyModal, 'Notified')).toHaveCount(1);
        await expect(historyLine(historyModal, 'Reminder')).toHaveCount(1);
        await closeLegacyWindow(page, historyModal);

        // "Review Details" on the reminded request: the dated line reads
        // "Reminded: …"; "Cancel" leaves the row "Overdue".
        const review = new ReadReviewWindow(page);
        await review.openFromMenu(overdueRow);
        await expect(review.datedLine('Reminded')).toHaveText(dated('Reminded'));
        await review.cancel();
        await expect(statusTitle(overdueRow, 'Overdue')).toBeVisible();

        // The overdue review: the accepted reviewer's row reads "Overdue"
        // in red with "Review due: {date}" (no "Response due:" line — the
        // unanswered row above is that line's control) and offers "Send
        // Reminder"; its window's "Review Schedule" reads "Editor's
        // Request", "Review Acceptance Date" and "Review Due Date" (no
        // "Response Due Date"); sending shows "Notification sent." (the
        // first notice has expired by now, so the read is this send's)
        // and the reminder reaches the accepted reviewer's mailbox.
        const acceptedRow = reviewerRow(modal, `Slow${tag} Reviewer`);
        await expect(statusTitle(acceptedRow, 'Overdue')).toHaveClass(/text-negative/);
        await expect(acceptedRow).toContainText(`Review due: ${isoDate(reviewDuePast)}`);
        await expect(acceptedRow).not.toContainText('Response due:');
        await expect(page.getByText('Notification sent.')).toBeHidden({timeout: 20_000});
        const acceptedReminder = await openReminder(page, acceptedRow);
        await expect(acceptedReminder.locator('input[name="reviewerName"]')).toHaveValue(
            `Slow${tag} Reviewer <${acceptedEmail}>`
        );
        await expect(acceptedReminder.getByText("Editor's Request")).toBeVisible();
        await expect(acceptedReminder.getByText('Review Acceptance Date')).toBeVisible();
        await expect(acceptedReminder.getByText('Review Due Date').first()).toBeVisible();
        await expect(acceptedReminder.getByText('Response Due Date')).toHaveCount(0);
        await acceptedReminder
            .getByRole('button', {name: 'Send Reminder', exact: true})
            .click();
        await expect(page.getByText('Notification sent.')).toBeVisible({
            timeout: 20_000,
        });
        await pkpMail.find({
            to: acceptedEmail,
            subject: 'A reminder to please complete your review',
        });

        // "Email Reviewer" on the on-schedule row: "To" shows the reviewer's
        // name; the message reaches their mailbox.
        const emailMenu = await openRowMenu(page, onTimeRow);
        await menuEntry(emailMenu, 'Email Reviewer').click();
        const emailModal = page.locator('[data-cy="active-modal"]').last();
        await expect(emailModal.locator('input[name="user"]')).toHaveValue(
            `Ontime${tag} Reviewer`,
            {timeout: 20_000}
        );
        await closeLegacyWindow(page, emailModal);
        await emailReviewer(page, onTimeRow, {
            subject: 'A question about your review',
            body: 'Will you meet the review date?',
        });
        const question = await pkpMail.find({
            to: onTimeEmail,
            subject: 'A question about your review',
        });
        expect(question.Snippet || '').toContain('Will you meet the review date?');
    });

    test('S8: log a response on the reviewer\'s behalf', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s8');
        const seeded = await seedExternal(ompApi, tag, [
            {username: 'reviewer.julia', status: 'invited'},
        ]);

        const page = await (await asUser('manager.maya')).newPage();
        const modal = await openEditorial(page, PK, seeded.submissionId);
        const row = reviewerRow(modal, 'Julia Reviewer');

        const menu = await openRowMenu(page, row);
        await menuEntry(menu, 'Log Response').click();
        const logModal = page.locator('[data-cy="active-modal"]').last();
        await expect(
            logModal.getByText('Log Response for').first()
        ).toBeVisible({timeout: 20_000});
        await logModal
            .getByText('Reviewer has accepted the invitation to review')
            .click();
        await logModal
            .getByRole('button', {name: 'Log Response', exact: true})
            .click();

        // The row reads "Request Accepted" with "Review due: {date}".
        await expect(row).toContainText('Request Accepted', {timeout: 20_000});
        await expect(row).toContainText(/Review due: \d{4}-\d{2}-\d{2}/);

        // Control: the entry is gone from the menu afterwards (bounded by
        // the reopened menu's other entries).
        const menu2 = await openRowMenu(page, row);
        await expect(menuEntry(menu2, 'Email Reviewer')).toBeVisible();
        await expect(menuEntry(menu2, 'Log Response')).toHaveCount(0);
        await closeRowMenu(page, row, menu2);
    });

    test('S9: read, rate, confirm, thank', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s9');
        const shared = `Shared remarks ${tag} for author and editor.`;
        const priv = `Editoronly remarks ${tag}.`;
        // Scratch press: the thank notices are server-fed toasts, the
        // thank-you silence needs a unique mailbox, and the press carries
        // one active review form (the "Review Form" select's positive
        // control).
        const reviewer = `rva${tag}`;
        const second = `rvb${tag}`;
        const reviewerEmail = `${tag}rev@mail.test`;
        const {manager, seeded} = await seedScratchPress(
            ompApi,
            tag,
            [
                {username: reviewer, roles: ['externalReviewer'], givenName: `Done${tag}`, familyName: 'Reviewer', email: reviewerEmail},
                {username: second, roles: ['externalReviewer'], givenName: `Wait${tag}`, familyName: 'Reviewer'},
            ],
            [
                {username: reviewer, status: 'accepted'},
                {username: second, status: 'invited'},
            ],
            {
                context: {
                    reviewForms: [
                        {
                            title: `Form ${tag}`,
                            elements: [{question: `Question ${tag}`, type: 'textarea'}],
                        },
                    ],
                },
            }
        );
        const title = `Submission ${tag}`;
        const reviewerName = `Done${tag} Reviewer`;
        const secondName = `Wait${tag} Reviewer`;

        // The reviewer's Tasks panel holds "Review pending." (the positive
        // control for its later clearing); then the reviewer submits both
        // comment blocks on their own screen.
        const revPage = await (await asUser(reviewer)).newPage();
        await revPage.goto(`/index.php/${tag}/en/dashboard/reviewAssignments`);
        let tasks = await openTasksPanel(revPage);
        await expect(tasks.getByText('Review pending.').first()).toBeVisible();
        await closeTopModal(revPage);
        await completeReview(revPage, tag, seeded.submissionId, {
            comment: shared,
            privateComment: priv,
        });

        const page = await (await asUser(manager)).newPage();
        let modal = await openEditorial(page, tag, seeded.submissionId);
        let row = reviewerRow(modal, reviewerName);
        const review = new ReadReviewWindow(page);

        // "Read Review": the window "Review: {title}" with the reviewer's
        // name, the guidance, the dated line and the comments split into
        // the two audiences ({OMP}: "For editor only").
        await expect(statusTitle(row, 'Review Submitted')).toBeVisible();
        await review.openFromRow(row);
        await review.expectTitle(`Review: ${title}`);
        await expect(review.reviewerName()).toHaveText(reviewerName);
        await expect(review.form()).toContainText(
            'Once this review has been read, press "Confirm" to indicate that the review process may proceed. If the reviewer has submitted their review elsewhere, you may upload the file below and then press "Confirm" to proceed.'
        );
        await expect(review.datedLine('Completed')).toHaveText(dated('Completed'));
        await expect(review.comment('For author and editor')).toContainText(shared);
        await expect(review.comment('For author and editor')).not.toContainText(priv);
        await expect(review.comment('For editor only')).toContainText(priv);

        // The row after the window closes: "Cancel" leaves it "Review
        // Viewed", also after a reload.
        await review.cancel();
        await expect(statusTitle(row, 'Review Viewed')).toBeVisible({timeout: 20_000});
        await page.reload();
        await expect(statusTitle(row, 'Review Viewed')).toBeVisible({timeout: 30_000});

        // "Edit" after submission offers no "Review Form" select. The
        // unanswered row: no button in its "Actions" cell (the fourth
        // column; the name is the row header, so it is the third cell; the
        // "Type" cell before it holds the review-type button), and its
        // "Edit" still offers the select.
        await pastWindowCloseSlot(page);
        let editModal = await openEditReview(page, row);
        await expect(reviewFormSelect(editModal)).toHaveCount(0);
        await closeLegacyWindow(page, editModal);
        const secondRow = reviewerRow(modal, secondName);
        await expect(row.getByRole('cell').nth(2).getByRole('button', {name: 'Read Review', exact: true})).toBeVisible();
        await expect(secondRow).toContainText('Request Sent');
        await expect(secondRow.getByRole('cell').nth(1).getByRole('button')).toHaveCount(1);
        await expect(secondRow.getByRole('cell').nth(2).getByRole('button')).toHaveCount(0);
        editModal = await openEditReview(page, secondRow);
        await expect(reviewFormSelect(editModal)).toBeVisible();
        await closeLegacyWindow(page, editModal);

        // "Review Details" on the unanswered request: the dated line reads
        // "Notified: …"; "Cancel" leaves the row "Request Sent".
        await review.openFromMenu(secondRow);
        await review.expectTitle(`Review Details: ${title}`);
        await expect(review.datedLine('Notified')).toHaveText(dated('Notified'));
        await review.cancel();
        await expect(statusTitle(secondRow, 'Request Sent')).toBeVisible();

        // "Reviewer rating" and "Confirm": four stars, "Confirm": the
        // window closes with no question and no notice, and the row turns
        // "Complete" with "Thank Reviewer" and "Revert Decision".
        await review.openFromRow(row);
        await review.rate(4);
        await review.confirm();
        await expect(statusTitle(row, 'Complete')).toBeVisible({timeout: 20_000});
        await expect(row.getByRole('button', {name: 'Thank Reviewer'})).toBeVisible();
        await expect(row.getByRole('button', {name: 'Revert Decision'})).toBeVisible();
        await waitForJQueryIdle(page);
        await expect(pageNotices(page)).toHaveCount(0);

        // "Confirm" on a "Complete" row, from the menu's "Review Details":
        // the same review with its four stars; the row stays "Complete",
        // and the activity log names the confirm.
        await review.openFromMenu(row);
        await review.expectTitle(`Review Details: ${title}`);
        await expect(review.comment('For author and editor')).toContainText(shared);
        await review.expectRating(4);
        await review.confirm();
        await expect(statusTitle(row, 'Complete')).toBeVisible({timeout: 20_000});
        let log = await openActivityLog(page);
        await expect(activityLogRow(log, 'has confirmed a review')).toContainText(
            `Editor Mgr${tag} Manager has confirmed a review for the round 1 review for submission ${seeded.submissionId}.`
        );
        await log.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(log).toBeHidden({timeout: 20_000});

        // The reviewer's side: "Review pending." is gone from the Tasks
        // panel (the panel's own heading bounds the read).
        await revPage.goto(`/index.php/${tag}/en/dashboard/reviewAssignments`);
        tasks = await openTasksPanel(revPage);
        await expect(tasks.getByText('Review pending.')).toHaveCount(0);
        await closeTopModal(revPage);

        // "Thank Reviewer": the notice, the "Reviewer Thanked" row, the
        // thank-you in the mailbox, and History's five dated milestones.
        let thankModal = await openThankReviewer(page, row);
        await thankModal
            .getByRole('button', {name: 'Thank Reviewer', exact: true})
            .click();
        await expect(page.getByText('Thank you email sent to reviewer.')).toBeVisible({
            timeout: 20_000,
        });
        await expect(statusTitle(row, 'Reviewer Thanked')).toBeVisible({timeout: 20_000});
        await pkpMail.find({
            to: reviewerEmail,
            subject: 'Thank you for your review',
        });
        let historyModal = await openHistory(page, row);
        for (const name of ['Assigned', 'Notified', 'Confirm', 'Completed', 'Acknowledged']) {
            await expect(historyLine(historyModal, name)).toHaveCount(1);
        }
        await closeLegacyWindow(page, historyModal);

        // "Confirm" on a "Reviewer Thanked" row changes nothing there.
        await review.openFromMenu(row);
        await review.confirm();
        await expect(statusTitle(row, 'Reviewer Thanked')).toBeVisible({timeout: 20_000});

        // "Revert Decision", confirmed in "Unconsider this Review", returns
        // the thanked row to "Review Viewed" with no notice (the thank
        // toast has expired first, so a zero read after the row's change
        // means what it says); the comments are unchanged; the revert is
        // logged, and History still lists "Acknowledged".
        await expect(pageNotices(page)).toHaveCount(0, {timeout: 30_000});
        await revertDecision(page, row);
        await expect(statusTitle(row, 'Review Viewed')).toBeVisible({timeout: 20_000});
        await waitForJQueryIdle(page);
        await expect(pageNotices(page)).toHaveCount(0);
        await review.openFromRow(row);
        await expect(review.comment('For author and editor')).toContainText(shared);
        await expect(review.comment('For editor only')).toContainText(priv);
        await review.cancel();
        log = await openActivityLog(page);
        await expect(activityLogRow(log, 'as unconsidered')).toContainText(
            `Mgr${tag} Manager has marked the round 1 review for submission ${seeded.submissionId} as unconsidered.`
        );
        await log.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(log).toBeHidden({timeout: 20_000});
        historyModal = await openHistory(page, row);
        await expect(historyLine(historyModal, 'Acknowledged')).toHaveCount(1);
        await closeLegacyWindow(page, historyModal);

        // Confirmed again after the revert: "Reviewer Thanked" at once,
        // with "Revert Decision" alone.
        await review.openFromRow(row);
        await review.confirm();
        await expect(statusTitle(row, 'Reviewer Thanked')).toBeVisible({timeout: 20_000});
        await expect(row.getByRole('button', {name: 'Revert Decision'})).toBeVisible();
        await expect(row.getByRole('button', {name: 'Thank Reviewer'})).toHaveCount(0);

        // The second reviewer's review: their list still offers "Respond to
        // request" on the submission (the editor's "Review Details" left
        // the request untouched); they accept and submit.
        const secondPage = await (await asUser(second)).newPage();
        const secondList = new ReviewerAssignmentsPage(secondPage, tag);
        await secondList.goto('actionRequired');
        await expect(
            secondList.rowAction(secondList.row(title), 'Respond to request')
        ).toBeVisible();
        const secondRemarks = `Second remarks ${tag}.`;
        await completeReview(secondPage, tag, seeded.submissionId, {comment: secondRemarks});

        // "Revert Decision" on "Complete": the row's status before the read
        // is not checked (the editor opened its window before the review
        // came: Submissions dashboard A29). "Confirm": "Complete"; reverted:
        // "Review Submitted" with no notice, and still so after "Read
        // Review", which shows the comments unchanged, and "Cancel".
        modal = await openEditorial(page, tag, seeded.submissionId);
        const doneRow = reviewerRow(modal, secondName);
        await review.openFromRow(doneRow);
        await review.confirm();
        await expect(statusTitle(doneRow, 'Complete')).toBeVisible({timeout: 20_000});
        await expect(pageNotices(page)).toHaveCount(0, {timeout: 30_000});
        await revertDecision(page, doneRow);
        await expect(statusTitle(doneRow, 'Review Submitted')).toBeVisible({timeout: 20_000});
        await waitForJQueryIdle(page);
        await expect(pageNotices(page)).toHaveCount(0);
        await review.openFromRow(doneRow);
        await expect(review.comment('For author and editor')).toContainText(secondRemarks);
        await review.cancel();
        await expect(statusTitle(doneRow, 'Review Submitted')).toBeVisible();

        // "Close" in "Thank Reviewer": "Many thanks." typed at the end of
        // the message and "Do not send email to Reviewer." ticked, the top
        // "Close" asks; "Cancel" keeps the window with the changed message.
        await review.openFromRow(doneRow);
        await review.confirm();
        await expect(statusTitle(doneRow, 'Complete')).toBeVisible({timeout: 20_000});
        await expect(doneRow.getByRole('button', {name: 'Thank Reviewer'})).toBeVisible();
        thankModal = await openThankReviewer(page, doneRow);
        await appendToMessage(page, 'message', 'Many thanks.');
        await skipEmailBox(thankModal).check();
        expect(await pressTopClose(page, thankModal, 'dismiss')).toEqual([CHANGED_QUESTION]);
        await expect(
            thankModal.getByRole('button', {name: 'Thank Reviewer', exact: true})
        ).toBeVisible();
        await expect(
            page.frameLocator('iframe[id^="message"]').last().locator('body')
        ).toContainText('Many thanks.');

        // Thank without email: with the box ticked, "Thank Reviewer" in the
        // window: the notice "Review marked as acknowledged. Email not
        // sent." and the row "Reviewer Thanked".
        await expect(skipEmailBox(thankModal)).toBeChecked();
        const thanked = page.waitForResponse((r) =>
            r.url().includes('thank-reviewer') && r.request().method() === 'POST'
        );
        await thankModal
            .getByRole('button', {name: 'Thank Reviewer', exact: true})
            .click();
        await thanked;
        await expect(
            page.getByText('Review marked as acknowledged. Email not sent.')
        ).toBeVisible({timeout: 20_000});
        await expect(statusTitle(doneRow, 'Reviewer Thanked')).toBeVisible({timeout: 20_000});

        // Control: the second reviewer's mailbox holds no thank-you (the
        // thank request's own answer bounds the read), while the first
        // reviewer's holds one.
        expect(
            await pkpMail.count({to: `${second}@mail.test`, subject: 'Thank you for your review'})
        ).toBe(0);
        expect(
            await pkpMail.count({to: reviewerEmail, subject: 'Thank you for your review'})
        ).toBe(1);
    });

    test('S10: download the review', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s10');
        const shared = `Shared remarks ${tag} for author and editor.`;
        const priv = `Editoronly remarks ${tag}.`;
        // Scratch press with an active review form of three questions. The
        // first reviewer submits without a form, both comment blocks and
        // "reviewer-report.pdf" under step 3's "Reviewer Files", on their
        // own screen; the second, whose request carries the form, answers
        // it on theirs (a review seeded `completed` on a form saves no
        // answers, A56); a third request on the same form stays unanswered.
        const formTitle = `Form ${tag}`;
        const strengths = 'A clear argument.';
        const strengthsHelp = 'What does the work do well?';
        const concerns = 'Check the sample size.';
        const reportFile = 'reviewer-report.pdf';
        const first = `rva${tag}`;
        const second = `rvb${tag}`;
        const third = `rvc${tag}`;
        const {manager, seeded} = await seedScratchPress(
            ompApi,
            tag,
            [
                {username: first, roles: ['externalReviewer'], givenName: `Free${tag}`, familyName: 'Reviewer'},
                {username: second, roles: ['externalReviewer'], givenName: `Form${tag}`, familyName: 'Reviewer'},
                {username: third, roles: ['externalReviewer'], givenName: `Wait${tag}`, familyName: 'Reviewer'},
            ],
            [
                {username: first, status: 'accepted'},
                {username: second, status: 'accepted', reviewForm: formTitle},
                {username: third, status: 'invited', reviewForm: formTitle},
            ],
            {
                context: {
                    reviewForms: [
                        {
                            title: formTitle,
                            elements: [
                                {question: 'Strengths', description: strengthsHelp, type: 'smalltextfield', required: true},
                                {question: 'Concerns', type: 'smalltextfield', included: false},
                                {question: 'Overall quality', type: 'radiobuttons', options: ['Good', 'Fair', 'Poor']},
                            ],
                        },
                    ],
                },
            }
        );
        const firstName = `Free${tag} Reviewer`;
        const secondName = `Form${tag} Reviewer`;
        const thirdName = `Wait${tag} Reviewer`;

        const firstPage = await (await asUser(first)).newPage();
        await completeReview(firstPage, tag, seeded.submissionId, {
            comment: shared,
            privateComment: priv,
            files: [reportFile],
        });
        const secondPage = await (await asUser(second)).newPage();
        await submitFormReview(
            secondPage,
            tag,
            seeded.submissionId,
            {Strengths: strengths, Concerns: concerns},
            ['Fair']
        );

        const page = await (await asUser(manager)).newPage();
        let modal = await openEditorial(page, tag, seeded.submissionId);
        const review = new ReadReviewWindow(page);
        const download = async (label, extension) => {
            const file = await review.downloadReview(label);
            expect(file.suggestedFilename()).toMatch(new RegExp(`\\.${extension}$`, 'i'));
            const path = await file.path();
            expect(fs.statSync(path).size).toBeGreaterThan(0);
            return path;
        };
        // Compared with whitespace removed: pdf.js may split a line into
        // several text items.
        const flat = (text) => text.replace(/\s+/g, '');
        const pdf = async (path) => flat(await pdfText(page, path));

        // "Download Review Form": both PDFs of the first review download.
        await review.openFromRow(reviewerRow(modal, firstName));
        const authorText = await pdf(await download(REVIEW_FORM_DOWNLOADS.authorPdf, 'pdf'));
        const editorText = await pdf(await download(REVIEW_FORM_DOWNLOADS.editorPdf, 'pdf'));

        // The author-only file omits the editor-only remarks and calls the
        // reviewer by a letter in place of their name; control: the full
        // file carries both comment blocks and the reviewer's name.
        expect(editorText).toContain(flat(shared));
        expect(editorText).toContain(flat(priv));
        expect(editorText).toContain(flat(firstName));
        expect(authorText).toContain(flat(shared));
        expect(authorText).not.toContain(flat(priv));
        expect(authorText).not.toContain(`Free${tag}`);

        // "Reviewer Files": the group lists "reviewer-report.pdf"; its name
        // downloads the file; its arrow offers three entries.
        await review.expectFiles([reportFile]);
        const report = await review.downloadFile(reportFile);
        expect(report.suggestedFilename()).toBe(reportFile);
        expect(fs.statSync(await report.path()).size).toBeGreaterThan(0);
        await expect(review.form()).toBeVisible();
        const fileEntries = await review.fileActions(reportFile);
        await expect(fileEntries.getByRole('link')).toHaveText(['More Information', 'Edit', 'Delete']);
        // (The positive control for the form reviews' missing heading.)
        await expect(review.commentsHeading()).toBeVisible();

        // The letter is the row's place in the "Reviewers" panel, read on a
        // fresh landing: the window's own opening can reorder the rows.
        await review.cancel();
        modal = await openEditorial(page, tag, seeded.submissionId);
        await expect(reviewerRow(modal, firstName)).toBeVisible();
        const rowTexts = await reviewerPanel(modal).getByRole('row').filter({hasText: `${tag} Reviewer`}).allInnerTexts();
        expect(rowTexts).toHaveLength(3);
        const place = rowTexts.findIndex((text) => text.includes(firstName));
        expect(authorText).toMatch(new RegExp(`Reviewer:${'ABC'[place]}(?![a-z])`));

        // The form review: the second reviewer's "Read Review" shows each
        // question with its answer, "*" on the required one alone, no form
        // title and no "Reviewer Comments" heading.
        await review.openFromRow(reviewerRow(modal, secondName));
        await expect(review.questionLabel('Strengths')).toHaveText(/^\s*Strengths\s*\*\s*$/);
        await expect(review.questionDescription('Strengths')).toContainText(strengthsHelp);
        await expect(review.answerBox('Strengths')).toHaveValue(strengths);
        await expect(review.questionLabel('Concerns')).toHaveText(/^\s*Concerns\s*$/);
        await expect(review.answerBox('Concerns')).toHaveValue(concerns);
        await expect(review.questionLabel('Overall quality')).toBeVisible();
        for (const option of ['Good', 'Fair', 'Poor']) {
            const radio = review.form().getByRole('radio', {name: option, exact: true});
            await expect(radio).toBeVisible();
            await expect(radio).toBeChecked({checked: option === 'Fair'});
        }
        await expect(review.form().getByText(formTitle)).toHaveCount(0);
        await expect(review.commentsHeading()).toHaveCount(0);

        // The form review's files: all four entries download, the PDFs
        // before the XMLs (A49). The author-only files list "Strengths"
        // with its answer and leave "Concerns" out; the full ones list
        // both with their answers.
        const authorFormPdf = await pdf(await download(REVIEW_FORM_DOWNLOADS.authorPdf, 'pdf'));
        const editorFormPdf = await pdf(await download(REVIEW_FORM_DOWNLOADS.editorPdf, 'pdf'));
        const authorFormXml = flat(fs.readFileSync(await download(REVIEW_FORM_DOWNLOADS.authorXml, 'xml'), 'utf8'));
        const editorFormXml = flat(fs.readFileSync(await download(REVIEW_FORM_DOWNLOADS.editorXml, 'xml'), 'utf8'));
        for (const full of [editorFormPdf, editorFormXml]) {
            for (const text of ['Strengths', strengths, 'Concerns', concerns]) {
                expect(full).toContain(flat(text));
            }
        }
        for (const authorOnly of [authorFormPdf, authorFormXml]) {
            expect(authorOnly).toContain('Strengths');
            expect(authorOnly).toContain(flat(strengths));
            expect(authorOnly).not.toContain('Concerns');
            expect(authorOnly).not.toContain(flat(concerns));
        }

        // The form request not yet answered: the dated line reads
        // "Notified: …", with neither question and no "Reviewer Comments".
        await review.cancel();
        await review.openFromMenu(reviewerRow(modal, thirdName));
        await expect(review.reviewerName()).toHaveText(thirdName);
        await expect(review.datedLine('Notified')).toHaveText(dated('Notified'));
        await expect(review.form().getByText('Strengths')).toHaveCount(0);
        await expect(review.form().getByText('Concerns')).toHaveCount(0);
        await expect(review.commentsHeading()).toHaveCount(0);
        await review.cancel();
    });

    test('S11: unassign before, cancel after', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s11');
        const unanswered = `rva${tag}`;
        const accepted = `rvb${tag}`;
        const unansweredEmail = `${tag}una@mail.test`;
        const acceptedEmail = `${tag}can@mail.test`;
        const {manager, seeded} = await seedScratchPress(
            ompApi,
            tag,
            [
                {username: unanswered, roles: ['externalReviewer'], givenName: `Unrow${tag}`, familyName: 'Reviewer', email: unansweredEmail},
                {username: accepted, roles: ['externalReviewer'], givenName: `Canrow${tag}`, familyName: 'Reviewer', email: acceptedEmail},
            ],
            [
                {username: unanswered, status: 'invited'},
                {username: accepted, status: 'accepted'},
            ]
        );
        const canName = `Canrow${tag} Reviewer`;

        // The unanswered reviewer's Tasks panel holds "Review pending."
        // before the unassign (the positive control for its clearing).
        const revPage = await (await asUser(unanswered)).newPage();
        await revPage.goto(`/index.php/${tag}/en/dashboard/reviewAssignments`);
        let tasks = await openTasksPanel(revPage);
        await expect(tasks.getByText('Review pending.').first()).toBeVisible();
        await closeTopModal(revPage);

        const page = await (await asUser(manager)).newPage();
        const modal = await openEditorial(page, tag, seeded.submissionId);

        // Before a response the entry reads "Unassign Reviewer"; the window
        // shows the notice with no choice of template and the skip box;
        // removing deletes the row outright with "Reviewer removed.".
        const unRow = reviewerRow(modal, `Unrow${tag} Reviewer`);
        const unassignForm = await openRemoveReviewer(page, unRow, 'Unassign Reviewer');
        await expect(unassignForm.getByText('Email to be sent to reviewer')).toBeVisible();
        await expect(templateChooser(unassignForm)).toHaveCount(0);
        await expect(skipEmailBox(unassignForm)).toBeVisible();
        await sendRemoveReviewer(page, unassignForm, 'Unassign Reviewer');
        await expect(page.getByText('Reviewer removed.')).toBeVisible({
            timeout: 20_000,
        });
        await expect(
            reviewerPanel(modal).getByText(`Unrow${tag} Reviewer`)
        ).toHaveCount(0);

        // The unassigned reviewer's side: the email, and no "Review
        // pending." in the Tasks panel any more.
        await pkpMail.find({
            to: unansweredEmail,
            subject: 'Request for Review Cancelled',
        });
        await revPage.goto(`/index.php/${tag}/en/dashboard/reviewAssignments`);
        tasks = await openTasksPanel(revPage);
        await expect(tasks.getByText('Review pending.')).toHaveCount(0);

        // After a response the same entry reads "Cancel Reviewer"; the
        // row stays as "Request Cancelled" (tooltip: "The editor cancelled
        // this review request."), its menu offers "Reinstate Reviewer" in
        // place of "Review Details", "Edit" and the cancel entry, and the
        // reviewer's mailbox holds the same email.
        const canRow = reviewerRow(modal, canName);
        const canMenu = await openRowMenu(page, canRow);
        await expect(menuEntry(canMenu, 'Cancel Reviewer')).toBeVisible();
        await expect(menuEntry(canMenu, 'Unassign Reviewer')).toHaveCount(0);
        await closeRowMenu(page, canRow, canMenu);
        const cancelForm = await openRemoveReviewer(page, canRow, 'Cancel Reviewer');
        await sendRemoveReviewer(page, cancelForm, 'Cancel Reviewer');
        await expect(
            page.locator('.app__notifications .pkpNotification').filter({hasText: 'Reviewer cancelled.'})
        ).toBeVisible({timeout: 30_000});
        await expect(canRow).toContainText('Request Cancelled', {
            timeout: 20_000,
        });
        await expect(statusTitle(canRow, 'Request Cancelled')).toHaveAttribute(
            'title',
            'The editor cancelled this review request.'
        );
        let menu = await openRowMenu(page, canRow);
        await expect(menuEntry(menu, 'Reinstate Reviewer')).toBeVisible();
        await expect(menuEntry(menu, 'Email Reviewer')).toBeVisible();
        await expect(menuEntry(menu, 'History')).toBeVisible();
        await expect(menuEntry(menu, 'Review Details')).toHaveCount(0);
        await expect(menuEntry(menu, 'Edit')).toHaveCount(0);
        await expect(menuEntry(menu, 'Cancel Reviewer')).toHaveCount(0);
        await closeRowMenu(page, canRow, menu);
        await pkpMail.find({
            to: acceptedEmail,
            subject: 'Request for Review Cancelled',
        });

        // The activity log: one "cleared" line for each reviewer.
        const log = new ActivityLogWindow(page, new WorkflowPage(page, tag));
        const eventsWith = async (text) =>
            (await log.historyLines()).map((line) => line.event).filter((event) => event.includes(text)).sort();
        await pastWindowCloseSlot(page);
        await log.open();
        await expect.poll(() => eventsWith('has been cleared')).toEqual(
            [canName, `Unrow${tag} Reviewer`].map(
                (name) => `The round 1 review by ${name} for submission ${seeded.submissionId} has been cleared.`
            )
        );
        await log.close();

        // The cancelled reviewer in the search: the notice and no Select
        // button; the top "Close".
        const addModal = await openAddReviewer(page, modal);
        await searchReviewerList(page, addModal, `Canrow${tag}`);
        const canEntry = reviewerListEntry(addModal, canName);
        await expect(
            canEntry.getByText('This reviewer has already been assigned to this review round.')
        ).toBeVisible();
        await expect(selectButton(canEntry)).toHaveCount(0);
        await pressTopClose(page, addModal, 'accept');
        await expect(page.getByRole('dialog', {name: 'Add Reviewer', exact: true})).toHaveCount(0, {timeout: 20_000});

        // "Reinstate Reviewer": the notice, the row back in its dated
        // state, the reinstate notice in the mailbox, and the log's line.
        menu = await openRowMenu(page, canRow);
        await menuEntry(menu, 'Reinstate Reviewer').click();
        const reinstateModal = page.locator('[data-cy="active-modal"]').last();
        await awaitTinyMce(page, 'personalMessage');
        await reinstateModal
            .getByRole('button', {name: 'Reinstate Reviewer', exact: true})
            .click();
        await expect(page.getByText('Reviewer reinstated.')).toBeVisible({
            timeout: 20_000,
        });
        await expect(canRow).toContainText('Request Accepted', {
            timeout: 20_000,
        });
        await pkpMail.find({
            to: acceptedEmail,
            subject: 'Can you still review something for',
        });
        await pastWindowCloseSlot(page);
        await log.open();
        await expect.poll(() => eventsWith('has been reinitiated')).toEqual([
            `The round 1 review by ${canName} for submission ${seeded.submissionId} has been reinitiated.`,
        ]);
        await log.close();

        // Control: the reinstated row's menu again offers "Review Details",
        // "Edit" and "Cancel Reviewer", with no "Reinstate Reviewer".
        menu = await openRowMenu(page, canRow);
        await expect(menuEntry(menu, 'Review Details')).toBeVisible();
        await expect(menuEntry(menu, 'Edit')).toBeVisible();
        await expect(menuEntry(menu, 'Cancel Reviewer')).toBeVisible();
        await expect(menuEntry(menu, 'Reinstate Reviewer')).toHaveCount(0);
        await closeRowMenu(page, canRow, menu);
    });

    test('S12: decline, then ask again', async ({ompApi, asUser, pkpMail, browser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s12');
        const declined = `rvd${tag}`;
        const declinedEmail = `${tag}dec@mail.test`;
        const {manager, seeded} = await seedScratchPress(
            ompApi,
            tag,
            [{username: declined, roles: ['externalReviewer'], givenName: `Declined${tag}`, familyName: 'Reviewer', email: declinedEmail}],
            [{username: declined, status: 'declined'}],
            {context: {review: {reviewerAccessKeysEnabled: true}}}
        );

        const page = await (await asUser(manager)).newPage();
        const modal = await openEditorial(page, tag, seeded.submissionId);
        const row = reviewerRow(modal, `Declined${tag} Reviewer`);

        // The declined row: its status, tooltip, and a menu offering "Resend
        // Review Request" and no "Log Response".
        await expect(row).toContainText('Request Declined');
        await expect(statusTitle(row, 'Request Declined')).toHaveAttribute(
            'title',
            'The reviewer declined this review request.'
        );
        const menu = await openRowMenu(page, row);
        await expect(menuEntry(menu, 'Resend Review Request')).toBeVisible();
        await expect(menuEntry(menu, 'Log Response')).toHaveCount(0);
        await closeRowMenu(page, row, menu);

        // "Review Details" and "History" on the declined request: the dated
        // line reads "Confirmed: …", "Cancel" leaves the row as it was, and
        // "History" lists "Declined".
        const review = new ReadReviewWindow(page);
        await review.openFromMenu(row);
        await expect(review.datedLine('Confirmed')).toHaveText(dated('Confirmed'));
        await review.cancel();
        await expect(statusTitle(row, 'Request Declined')).toBeVisible();
        let historyModal = await openHistory(page, row);
        await expect(historyLine(historyModal, 'Declined')).toHaveCount(1);
        await closeLegacyWindow(page, historyModal);
        const resendMenu = await openRowMenu(page, row);
        await menuEntry(resendMenu, 'Resend Review Request').click();

        // The Resend window: the message, the skip box, and fresh pickers
        // each preset from its own configured interval as at add time (4/4
        // weeks on every seeded context).
        const resendModal = page.locator('[data-cy="active-modal"]').last();
        await awaitTinyMce(page, 'personalMessage');
        await expect(skipEmailBox(resendModal)).toBeVisible();
        await expect(
            resendModal.locator('input[name="responseDueDate-removed"]')
        ).toBeVisible();
        await expect(
            resendModal.locator('input[name="reviewDueDate-removed"]')
        ).toBeVisible();
        await expect(dateAltField(resendModal, 'responseDueDate')).toHaveValue(
            isoDate(daysFromNow(28))
        );
        await expect(dateAltField(resendModal, 'reviewDueDate')).toHaveValue(
            isoDate(daysFromNow(28))
        );
        const presetReviewDue = daysFromNow(28);

        // Inverted dates: "Review Due Date" before "Response Due Date" and
        // "Resend Review Request": the notice at the top right refuses them
        // (A45's wording left open) and the window stays open. The browser
        // alert the refusal also raises is register finding A46: answered,
        // never asserted.
        await pickDate(page, resendModal, 'reviewDueDate', daysFromNow(7));
        const dismissAlert = (dialog) => dialog.dismiss().catch(() => {});
        page.on('dialog', dismissAlert);
        const refused = page.waitForResponse((r) =>
            r.url().includes('update-resend-request-reviewer')
        );
        await resendModal
            .getByRole('button', {name: 'Resend Review Request', exact: true})
            .click();
        await refused;
        const notice = page
            .locator('.app__notifications .pkpNotification')
            .filter({hasText: DATE_REFUSAL});
        await expect(notice).toBeVisible({timeout: 20_000});
        await expect(notice).toHaveText(noticeReading(ANY_REFUSAL));
        await waitForJQueryIdle(page);
        page.off('dialog', dismissAlert);
        await expect(
            resendModal.getByRole('button', {name: 'Resend Review Request', exact: true})
        ).toBeVisible();

        // The resend: "Review Due Date" back to its preset date.
        await pickDate(page, resendModal, 'reviewDueDate', presetReviewDue);
        await resendModal
            .getByRole('button', {name: 'Resend Review Request', exact: true})
            .click();
        await expect(
            page.getByText('Request to reconsider the review assignment was sent.')
        ).toBeVisible({timeout: 20_000});

        // The row reads Request Resent (its second line is register finding
        // A2, unasserted) and counts as unanswered again.
        await expect(row).toContainText('Request Resent', {timeout: 20_000});
        const menu2 = await openRowMenu(page, row);
        await expect(menuEntry(menu2, 'Unassign Reviewer')).toBeVisible();
        await expect(menuEntry(menu2, 'Log Response')).toBeVisible();
        await closeRowMenu(page, row, menu2);

        // "History" after the resend: "Notified" and no "Declined".
        historyModal = await openHistory(page, row);
        await expect(historyLine(historyModal, 'Notified')).toHaveCount(1);
        await expect(historyLines(historyModal).filter({hasText: 'Declined'})).toHaveCount(0);
        await closeLegacyWindow(page, historyModal);

        // The reviewer's mailbox holds the reconsider request; its review
        // link, opened signed out, asks for the login although one-click
        // access is on.
        const resent = await pkpMail.find({
            to: declinedEmail,
            subject: 'Requesting your review again',
        });
        const outside = await browser.newContext({storageState: {cookies: [], origins: []}});
        const outsidePage = await outside.newPage();
        await outsidePage.goto(reviewLinkOf((await pkpMail.fullMessage(resent.ID)).HTML));
        await new LoginPage(outsidePage).expectForm();
        await outside.close();

        // The activity log: one resend line, naming the round, the reviewer
        // and the submission's own number (the whole Event cell is read).
        const log = new ActivityLogWindow(page, new WorkflowPage(page, tag));
        await pastWindowCloseSlot(page);
        await log.open();
        await expect
            .poll(async () =>
                (await log.historyLines())
                    .map((line) => line.event)
                    .filter((event) => event.startsWith('Resent the request to review'))
            )
            .toEqual([
                `Resent the request to review in round 1 to Declined${tag} Reviewer for submission ${seeded.submissionId}.`,
            ]);
        await log.close();
    });

    test('S13: two review stages, two reviewer pools', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s13');
        const seeded = await ompApi.createSubmission({
            tag,
            context: PK,
            submitter: 'author.alex',
            series: 'monographs',
            decisions: ['sendInternalReview'],
            reviewRounds: [{stage: 'internal'}],
        });

        const page = await (await asUser('manager.maya')).newPage();
        let modal = await openEditorial(page, PK, seeded.submissionId);
        await expect(
            modal.getByRole('heading', {name: 'Workflow: Internal Review (Round 1)'})
        ).toBeVisible();

        // Internal stage: an Internal Reviewer is found by name, an External
        // one is not. Assert through the SEARCH — the window's opening,
        // unsearched list does not apply the split (register finding OMP2,
        // unasserted); each search is bounded by the list's own response.
        let addModal = await openAddReviewer(page, modal);
        await searchReviewerList(page, addModal, 'Amara');
        await expect(
            selectButton(reviewerListEntry(addModal, 'Amara Reviewer'))
        ).toBeVisible();
        await searchReviewerList(page, addModal, 'Julia');
        await expect(addModal.getByText('No items found.')).toBeVisible();
        await expect(addModal.getByText('Julia Reviewer')).toHaveCount(0);

        // Internal stage's "Enroll Existing User": the External Reviewer's
        // name finds nothing; control: the Author's name is found (each
        // read bounded by the autocomplete's own response).
        await addModal.getByText('Enroll Existing User', {exact: true}).click();
        await expect(enrollSearchBox(addModal)).toBeVisible({timeout: 20_000});
        let suggestions = await enrollAutocomplete(page, addModal, 'Julia');
        await expect(suggestions).toContainText('No Matches');
        await expect(suggestions.getByText('Julia Reviewer')).toHaveCount(0);
        suggestions = await enrollAutocomplete(page, addModal, 'Alex');
        await expect(suggestions.getByText('Alex Author').first()).toBeVisible();

        // Send the monograph on to External Review (a fresh landing leaves
        // the open window behind).
        await page.goto(`/index.php/${PK}/en/dashboard/editorial`);
        modal = await openEditorial(page, PK, seeded.submissionId);
        await decisionButton(modal, 'Send to External Review').click();
        await expect(
            page.getByRole('heading', {level: 1, name: /Send to External Review/})
        ).toBeVisible({timeout: 15_000});
        await walkDecisionWizard(page);

        // External stage: the pools swap.
        modal = await openEditorial(page, PK, seeded.submissionId);
        await expect(
            modal.getByRole('heading', {name: 'Workflow: External Review (Round 1)'})
        ).toBeVisible();
        addModal = await openAddReviewer(page, modal);
        await searchReviewerList(page, addModal, 'Julia');
        await expect(
            selectButton(reviewerListEntry(addModal, 'Julia Reviewer'))
        ).toBeVisible();
        await searchReviewerList(page, addModal, 'Amara');
        await expect(addModal.getByText('No items found.')).toBeVisible();
        await expect(addModal.getByText('Amara Reviewer')).toHaveCount(0);

        // External stage's "Enroll Existing User": the Internal Reviewer's
        // name finds nothing; the Author's name is still found.
        await addModal.getByText('Enroll Existing User', {exact: true}).click();
        await expect(enrollSearchBox(addModal)).toBeVisible({timeout: 20_000});
        suggestions = await enrollAutocomplete(page, addModal, 'Amara');
        await expect(suggestions).toContainText('No Matches');
        await expect(suggestions.getByText('Amara Reviewer')).toHaveCount(0);
        suggestions = await enrollAutocomplete(page, addModal, 'Alex');
        await expect(suggestions.getByText('Alex Author').first()).toBeVisible();
    });

    test('S14: absence — no recommendation surfaces on a press (scenario 14 {OMP} control)', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s14');
        const seeded = await seedExternal(ompApi, tag, [
            {username: 'reviewer.julia', status: 'completed'},
        ]);

        const page = await (await asUser('manager.maya')).newPage();
        const modal = await openEditorial(page, PK, seeded.submissionId);
        const row = reviewerRow(modal, 'Julia Reviewer');
        await expect(statusTitle(row, 'Review Submitted')).toBeVisible();

        // The panel's "Review Details" shows the review's dated line and
        // its rating (the positive controls on the same loaded window), but
        // no recommendation line, select or text (OMP1).
        const review = new ReadReviewWindow(page);
        await review.openFromMenu(row);
        await expect(review.datedLine('Completed')).toHaveText(dated('Completed'));
        await expect(review.star(0)).toBeVisible();
        await expect(review.recommendationLine()).toHaveCount(0);
        await expect(review.recommendationSelect()).toHaveCount(0);
        await expect(review.form().locator('select').filter({visible: true})).toHaveCount(0);
        await expect(review.form().getByText(/recommendation/i)).toHaveCount(0);

        // Confirmed, the "Complete" row's status cell carries no
        // recommendation line either (its status and its button are the
        // positive control).
        await review.confirm();
        await expect(statusTitle(row, 'Complete')).toBeVisible({timeout: 20_000});
        await expect(
            row.getByRole('button', {name: 'Thank Reviewer'})
        ).toBeVisible();
        await expect(row.getByText(/recommendation/i)).toHaveCount(0);
    });

    test('S16: what the reviewer wrote stays; what an editor adds', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s16');
        const paragraphs = Array.from(
            {length: 12},
            (_, i) => `Paragraph ${i + 1} ${tag}: the argument of this chapter needs another look.`
        );
        const priv = `Editoronly remarks ${tag}.`;
        const uploaded = 'editor-notes.pdf';
        const renamed = 'Editor scan.pdf';
        const reviewer = `rev${tag}`;
        const {manager, seeded} = await seedScratchPress(
            ompApi,
            tag,
            [{username: reviewer, roles: ['externalReviewer'], givenName: `Rev${tag}`, familyName: 'Reviewer'}],
            [{username: reviewer, status: 'accepted'}]
        );

        // The review, on the reviewer's own screens: both comment blocks,
        // the first of several paragraphs.
        const revPage = await (await asUser(reviewer)).newPage();
        const wizard = new ReviewWizardPage(revPage, tag, {privateBoxLabel: 'For editor only'});
        await wizard.goto(seeded.submissionId);
        await wizard.expectStep(1);
        await wizard.saveAndContinueButton.click();
        await wizard.expectStep(2);
        await wizard.continueToStep3();
        await wizard.typeCommentParagraphs(paragraphs);
        await wizard.typePrivateComments(priv);
        await wizard.submitReview();
        await wizard.expectCompleted();

        const page = await (await asUser(manager)).newPage();
        const modal = await openEditorial(page, tag, seeded.submissionId);
        const row = reviewerRow(modal, `Rev${tag} Reviewer`);
        const review = new ReadReviewWindow(page);
        const long = review.comment('For author and editor');
        const short = review.comment('For editor only');
        const commentsAsSubmitted = async () => {
            await expect(long.locator('p')).toHaveText(paragraphs);
            await expect(short).toContainText(priv);
        };

        // The reviewer's comments stand as text: no box to type in, and the
        // window's buttons are the ones that change nothing the reviewer
        // wrote ("Read More" folds the long one out, the rest are the
        // download menu and "Confirm").
        await review.openFromRow(row);
        await commentsAsSubmitted();
        await expect(review.form().locator('iframe, textarea:not([type="hidden"])').filter({visible: true})).toHaveCount(0);
        await expect(review.form().getByRole('textbox')).toHaveCount(0);
        await expect(review.form().getByRole('button')).toHaveText([/Download Review Form/, /Read More/, /Confirm/]);
        // "Read More" under the long comment: the whole comment shows in
        // place (its last paragraph, cut off before, is inside the block).
        const lastShown = () =>
            long.evaluate((block) => {
                const last = [...block.querySelectorAll('p')].pop();
                return last.getBoundingClientRect().bottom <= block.getBoundingClientRect().bottom + 1;
            });
        expect(await lastShown(), 'the long comment is folded').toBe(false);
        await review.readMoreButton(long).click();
        await expect(review.readMoreButton(long)).toBeHidden();
        await expect.poll(lastShown, {message: 'the whole comment shows'}).toBe(true);

        // "Upload File" above "Reviewer Files": three steps, and the list
        // shows the file.
        await review.expectFiles([]);
        const steps = await review.uploadFile(pdfPayload(uploaded), uploaded);
        expect(steps).toEqual(UPLOAD_STEPS);
        await review.expectFiles([uploaded]);

        // "Close" with only a file added: closes at once, nothing asks; the
        // file is still listed.
        expect(await review.leave('Close', {answer: 'accept'})).toBeNull();
        // (The activity log's lines on the file's details so far, for the
        // rename's one more; the upload's own second step writes one too.)
        let log = await openActivityLog(page);
        const detailLines = () => log.getByRole('row').filter({hasText: `The metadata for file "`});
        await expect(activityLogRow(log, `Revision "${uploaded}" was uploaded for file`)).toBeVisible({timeout: 30_000});
        const linesBefore = await detailLines().count();
        await log.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(log).toBeHidden({timeout: 20_000});
        await review.openFromRow(row);
        await review.expectFiles([uploaded]);

        // The file's "Edit": the window offers the name alone; replaced and
        // saved, the list shows the new name.
        const edit = await review.openFileEdit(uploaded);
        await expect(
            page
                .getByRole('dialog', {name: 'Edit a file'})
                .locator('input:not([type="hidden"]), select, textarea')
                .filter({visible: true})
        ).toHaveCount(1);
        await expect(edit.nameBox()).toHaveValue(uploaded);
        await review.saveFileName(edit, renamed);
        await review.expectFiles([renamed]);

        // "Cancel" with a rating chosen: nothing asked; the activity log
        // has a line for the upload and one for the rename; "Read Review"
        // again: "No rating".
        await review.rate(2);
        await review.cancel();
        log = await openActivityLog(page);
        await expect(activityLogRow(log, `Revision "${uploaded}" was uploaded for file`)).toBeVisible({timeout: 30_000});
        await expect(detailLines()).toHaveCount(linesBefore + 1);
        await expect(detailLines().first()).toContainText(`was edited by ${manager}.`);
        await expect(activityLogRow(log, 'was deleted')).toHaveCount(0);
        await log.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(log).toBeHidden({timeout: 20_000});
        await review.openFromRow(row);
        await review.expectRating(0);

        // "Close", Escape and a click beside the window, with two stars
        // chosen: each asks; "Cancel" keeps the window and the stars, "OK"
        // closes it and keeps nothing.
        await review.rate(2);
        expect(await review.leave('Close', {answer: 'dismiss'})).toBe(CHANGED_QUESTION);
        await review.expectRating(2);
        expect(await review.leave('Escape', {answer: 'dismiss'})).toBe(CHANGED_QUESTION);
        await review.expectRating(2);
        expect(await review.leave('beside', {answer: 'accept'})).toBe(CHANGED_QUESTION);
        await review.openFromRow(row);
        await review.expectRating(0);

        // "Confirm" with four stars: the row reads "Complete".
        await review.rate(4);
        await review.confirm();
        await expect(statusTitle(row, 'Complete')).toBeVisible({timeout: 20_000});

        // The reviewer's own review: step 3 lists the editor's file.
        await wizard.goto(seeded.submissionId, {step: 3});
        await wizard.expectReviewerFilesSettled();
        await expect(reviewerStepFileRows(wizard)).toHaveText([new RegExp(renamed.replace('.', '\\.'))]);

        // The file's "Delete": the question, "OK", the file gone from the
        // list; "Cancel", and the log's line.
        await review.openFromMenu(row);
        const question = await review.openFileDelete(renamed);
        await expect(question.dialog()).toContainText(
            'Are you sure you wish to delete this item? This action cannot be undone.'
        );
        await review.confirmFileDelete(question, renamed);
        await review.expectFiles([]);
        await review.cancel();
        log = await openActivityLog(page);
        await expect(
            activityLogRow(log, `A file "${renamed}" was deleted for submission ${seeded.submissionId} by`)
        ).toBeVisible({timeout: 30_000});
        await log.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(log).toBeHidden({timeout: 20_000});

        // Control: "Review Details" once more shows the four stars beside
        // the comments as they were submitted.
        await review.openFromMenu(row);
        await review.expectRating(4);
        await commentsAsSubmitted();
        await review.cancel();
    });

    test('S17: the Author sees no Reviewers panel', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s17');
        const seeded = await seedExternal(ompApi, tag, [
            {username: 'reviewer.julia', status: 'invited'},
        ]);

        // The Author's review stage (My Submissions): no "Reviewers" panel,
        // no table, no "Add Reviewer", no reviewer identity anywhere; the
        // stage heading is the positive control on the same screen.
        const authorPage = await (await asUser('author.alex')).newPage();
        const authorModal = await openAuthorView(authorPage, PK, seeded.submissionId);
        await expect(
            authorModal.getByRole('heading', {name: 'Workflow: External Review (Round 1)'})
        ).toBeVisible();
        await expect(reviewerPanel(authorModal)).toHaveCount(0);
        await expect(
            authorModal.getByRole('heading', {name: 'Reviewers', exact: true})
        ).toHaveCount(0);
        // No reviewers table: the screen's other tables ("Revisions
        // Uploaded", "Review Tasks & Discussions") are the positive control
        // for the read.
        await expect(authorModal.getByRole('table')).not.toHaveCount(0);
        await expect(authorModal.getByRole('table', {name: 'Reviewers'})).toHaveCount(0);
        await expect(
            authorModal.getByRole('columnheader', {name: 'Reviewer status', exact: true})
        ).toHaveCount(0);
        await expect(
            authorModal.getByRole('button', {name: 'Add Reviewer', exact: true})
        ).toHaveCount(0);
        await expect(authorPage.getByText('Julia Reviewer')).toHaveCount(0);
        await expect(authorPage.getByText('reviewer.julia')).toHaveCount(0);

        // Control: the Press Manager's view of the same submission lists
        // the reviewer's row in the "Reviewers" panel.
        const page = await (await asUser('manager.maya')).newPage();
        const modal = await openEditorial(page, PK, seeded.submissionId);
        await expect(
            reviewerPanel(modal).getByRole('heading', {name: 'Reviewers', exact: true})
        ).toBeVisible();
        await expect(reviewerRow(modal, 'Julia Reviewer')).toContainText('Request Sent');
    });

    test('S18: an assistant-level participant\'s panel', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s18');
        // The Funding coordinator is the one default assistant group with
        // review-stage access (users.md); the seed assigns her to the stage.
        // reviewer.paul stays out of the seed: the second Reviewer she adds
        // from the opening list (the press's four reviewers are too few to
        // page it).
        const seeded = await seedExternal(
            ompApi,
            tag,
            [{username: 'reviewer.julia', status: 'invited'}],
            {participants: [{username: 'assistant.rita', role: 'funding'}]}
        );
        // The second submission, on whose review stage she is assigned the
        // same way: reviewer.julia seeded `declined`, reviewer.paul seeded
        // `accepted` and cancelled by the Editor on screen before the
        // Coordinator signs in (no scenario key seeds a cancelled
        // assignment, scenarios.md "Field shapes not built yet"). Its own
        // tag, so the dashboard search finds this row alone.
        const tag2 = makeTag(testInfo, 'u27s18b');
        const seeded2 = await seedExternal(
            ompApi,
            tag2,
            [
                {username: 'reviewer.julia', status: 'declined'},
                {username: 'reviewer.paul', status: 'accepted'},
            ],
            {participants: [{username: 'assistant.rita', role: 'funding'}]}
        );
        const edPage = await (await asUser('editor.diana')).newPage();
        const edModal = await openEditorial(edPage, PK, seeded2.submissionId);
        // The row reading "Request Cancelled" is the cancel's own end (the
        // "Reviewer cancelled." toast goes to a shared roster queue,
        // parallel lesson 2, and is not read).
        await cancelReviewer(edPage, reviewerRow(edModal, 'Paul Reviewer'));

        const page = await (await asUser('assistant.rita')).newPage();
        const modal = await openEditorial(page, PK, seeded.submissionId);

        // The panel lists the row with its five columns.
        const row = reviewerRow(modal, 'Julia Reviewer');
        await expect(row).toContainText('Request Sent');
        for (const header of ['Reviewer', 'Reviewer status', 'Type', 'Actions', 'More Actions']) {
            await expect(columnHeader(modal, header)).toHaveCount(1);
        }

        // "Add Reviewer": the window opens on "Locate a Reviewer" with no
        // "Create New Reviewer" and no "Enroll Existing User" link.
        const addModal = await openAddReviewer(page, modal);
        await expect(addModal.getByText('Create New Reviewer', {exact: true})).toHaveCount(0);
        await expect(addModal.getByText('Enroll Existing User', {exact: true})).toHaveCount(0);
        await closeTopModal(page);
        await expect(addModal.getByRole('searchbox')).toHaveCount(0);

        // The row menu holds no "Editorial Notes" (its other entries are the
        // positive control).
        const modal2 = await openEditorial(page, PK, seeded.submissionId);
        const row2 = reviewerRow(modal2, 'Julia Reviewer');
        const menu = await openRowMenu(page, row2);
        await expect(menuEntry(menu, 'Email Reviewer')).toBeVisible();
        await expect(menuEntry(menu, 'History')).toBeVisible();
        await expect(menuEntry(menu, 'Editorial Notes')).toHaveCount(0);
        await closeRowMenu(page, row2, menu);

        // The add from the opening list: "Add Reviewer" again and, without
        // searching, "Select Reviewer" on the second Reviewer's entry in
        // the list as it opens, then the footer's "Add Reviewer": the
        // notice names him; after a reload his row reads "Request Sent",
        // and the request email is in his mailbox (a roster mailbox, scoped
        // by the seeded title's tag). The refused search, filters and
        // further pages are A51 (🐞), never asserted (PRINCIPLES M3).
        const pickModal = await openAddReviewer(page, modal2);
        await selectReviewerAndAwaitForm(page, pickModal, 'Paul Reviewer');
        await pickModal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(
            page.getByText('Paul Reviewer was assigned to review this submission and sent an email notification.')
        ).toBeVisible({timeout: 20_000});
        await page.reload();
        const modal3 = workflowModal(page);
        await expect(modal3.getByRole('heading', {name: /^Workflow:/}).first()).toBeVisible({timeout: 20_000});
        await expect(statusTitle(reviewerRow(modal3, 'Paul Reviewer'), 'Request Sent')).toBeVisible({timeout: 20_000});
        await pkpMail.find({
            to: getEmail('reviewer.paul'),
            subject: 'Manuscript Review Request',
            contains: tag,
        });

        // The second submission's declined and cancelled rows: opened from
        // her Dashboard ("Assigned to me", searched by its tag, the row's
        // "View"), the Reviewers panel lists the declined row as "Request
        // Declined" and the cancelled one as "Request Cancelled", each with
        // its hover text and "More Actions".
        const dash = new EditorialDashboardPage(page, PK);
        const dashRow = await dash.rowInView('assigned-to-me', tag2);
        await dash.viewButton(dashRow).click();
        await dash.expectWorkflowOpen();
        const modal4 = workflowModal(page);
        const declinedRow = reviewerRow(modal4, 'Julia Reviewer');
        const cancelledRow = reviewerRow(modal4, 'Paul Reviewer');
        await expect(statusTitle(declinedRow, 'Request Declined')).toHaveAttribute(
            'title',
            'The reviewer declined this review request.',
            {timeout: 20_000}
        );
        await expect(statusTitle(cancelledRow, 'Request Cancelled')).toHaveAttribute(
            'title',
            'The editor cancelled this review request.'
        );
        await expect(declinedRow.getByRole('button', {name: 'More Actions'})).toBeVisible();
        await expect(cancelledRow.getByRole('button', {name: 'More Actions'})).toBeVisible();
        // The declined row's menu offers "Resend Review Request".
        const declinedMenu = await openRowMenu(page, declinedRow);
        await expect(menuEntry(declinedMenu, 'Resend Review Request')).toBeVisible();
        await closeRowMenu(page, declinedRow, declinedMenu);
        // The cancelled row's menu offers "Reinstate Reviewer" in place of
        // "Review Details", "Edit" and "Cancel Reviewer" (the menu's
        // "Email Reviewer" and "History" are the positive control of the
        // settled menu; the declined row's menu above offered all three).
        const cancelledMenu = await openRowMenu(page, cancelledRow);
        await expect(menuEntry(cancelledMenu, 'Reinstate Reviewer')).toBeVisible();
        await expect(menuEntry(cancelledMenu, 'Email Reviewer')).toBeVisible();
        await expect(menuEntry(cancelledMenu, 'History')).toBeVisible();
        await expect(menuEntry(cancelledMenu, 'Review Details')).toHaveCount(0);
        await expect(menuEntry(cancelledMenu, 'Edit')).toHaveCount(0);
        await expect(menuEntry(cancelledMenu, 'Cancel Reviewer')).toHaveCount(0);
        await closeRowMenu(page, cancelledRow, cancelledMenu);

        // Control: the Editor's Reviewers panel on the second submission
        // lists the same two rows, read the same way.
        const edModal2 = await openEditorial(edPage, PK, seeded2.submissionId);
        await expect(
            statusTitle(reviewerRow(edModal2, 'Julia Reviewer'), 'Request Declined')
        ).toHaveAttribute('title', 'The reviewer declined this review request.', {timeout: 20_000});
        await expect(
            statusTitle(reviewerRow(edModal2, 'Paul Reviewer'), 'Request Cancelled')
        ).toHaveAttribute('title', 'The editor cancelled this review request.');

        // Control: the Press Manager's window offers both links and the
        // row's menu offers "Editorial Notes".
        const mgrPage = await (await asUser('manager.maya')).newPage();
        const mgrModal = await openEditorial(mgrPage, PK, seeded.submissionId);
        const mgrAdd = await openAddReviewer(mgrPage, mgrModal);
        await expect(mgrAdd.getByText('Create New Reviewer', {exact: true})).toBeVisible();
        await expect(mgrAdd.getByText('Enroll Existing User', {exact: true})).toBeVisible();
        await closeTopModal(mgrPage);
        await expect(mgrAdd.getByRole('searchbox')).toHaveCount(0);
        const mgrModal2 = await openEditorial(mgrPage, PK, seeded.submissionId);
        const mgrRow = reviewerRow(mgrModal2, 'Julia Reviewer');
        const mgrMenu = await openRowMenu(mgrPage, mgrRow);
        await expect(menuEntry(mgrMenu, 'Editorial Notes')).toBeVisible();
    });

    test('S19: a later round\'s request', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s19');
        // Scratch press: the seeded press's External pool holds two
        // reviewers, and the scenario needs three. Round 1's two reviews
        // are seeded, the first confirmed; the new round is recorded on
        // screen (the wizard belongs to *Review stage & rounds*).
        const confirmed = `rva${tag}`;
        const submitted = `rvb${tag}`;
        const fresh = `rvc${tag}`;
        const confirmedEmail = `${tag}one@mail.test`;
        const submittedEmail = `${tag}two@mail.test`;
        const {manager, seeded} = await seedScratchPress(
            ompApi,
            tag,
            [
                {username: confirmed, roles: ['externalReviewer'], givenName: `Conf${tag}`, familyName: 'Reviewer', email: confirmedEmail},
                {username: submitted, roles: ['externalReviewer'], givenName: `Subm${tag}`, familyName: 'Reviewer', email: submittedEmail},
                {username: fresh, roles: ['externalReviewer'], givenName: `Never${tag}`, familyName: 'Reviewer'},
            ],
            [
                {username: confirmed, status: 'completed', confirmed: true},
                {username: submitted, status: 'completed'},
            ]
        );
        const confirmedName = `Conf${tag} Reviewer`;
        const submittedName = `Subm${tag} Reviewer`;
        const freshName = `Never${tag} Reviewer`;
        const FLAG = 'This reviewer completed a review in the last round.';

        const page = await (await asUser(manager)).newPage();
        let modal = await openEditorial(page, tag, seeded.submissionId);
        await createNewReviewRound(page, modal);

        // Round 2's panel lists no reviewer, while Round 1 still lists the
        // two, "Complete" and "Review Submitted".
        modal = await openEditorial(page, tag, seeded.submissionId);
        await expect(
            modal.getByRole('heading', {name: 'Workflow: External Review (Round 2)'})
        ).toBeVisible();
        await expect(
            reviewerPanel(modal).getByRole('button', {name: 'Add Reviewer', exact: true})
        ).toBeVisible();
        await expect(reviewerPanel(modal).getByRole('button', {name: 'More Actions'})).toHaveCount(0);
        await expect(reviewerPanel(modal).getByText(`${tag} Reviewer`)).toHaveCount(0);
        await selectRound(modal, 1);
        await expect(reviewerPanel(modal).getByRole('button', {name: 'More Actions'})).toHaveCount(2);
        await expect(statusTitle(reviewerRow(modal, confirmedName), 'Complete')).toBeVisible();
        await expect(statusTitle(reviewerRow(modal, submittedName), 'Review Submitted')).toBeVisible();
        await selectRound(modal, 2);
        await expect(reviewerPanel(modal).getByRole('button', {name: 'More Actions'})).toHaveCount(0);

        // "Add Reviewer" on Round 2: the confirmed reviewer sits at the
        // top, flagged, with the button "Reassign"; control: the
        // never-assigned reviewer's entry carries no flag and its button
        // reads "Select Reviewer".
        let addModal = await openAddReviewer(page, modal);
        const topEntry = listEntries(addModal).first();
        await expect(topEntry).toContainText(confirmedName);
        await expect(topEntry.getByText(FLAG)).toBeVisible();
        await expect(reassignButton(topEntry)).toBeVisible();
        await expect(reassignButton(topEntry)).toContainText('Reassign');
        await expect(selectButton(topEntry)).toHaveCount(0);
        const expectPlainEntry = async (name) => {
            const entry = reviewerListEntry(addModal, name);
            await expect(selectButton(entry)).toBeVisible();
            await expect(selectButton(entry)).toContainText('Select Reviewer');
            await expect(entry.getByText(FLAG)).toHaveCount(0);
            await expect(reassignButton(entry)).toHaveCount(0);
        };
        await expectPlainEntry(freshName);

        // "Reassign": with the request letter prefilled, "Add Reviewer" puts
        // a "Request Sent" row on Round 2, and the reviewer's mailbox holds
        // the subsequent-round request.
        await awaitLetterEditorReady(page);
        await reassignButton(topEntry).click();
        await awaitRequestFormReady(page, addModal);
        await addModal
            .getByRole('button', {name: 'Add Reviewer', exact: true})
            .click();
        await expect(statusTitle(reviewerRow(modal, confirmedName), 'Request Sent')).toBeVisible({timeout: 20_000});
        await expect(
            modal.getByRole('heading', {name: 'Workflow: External Review (Round 2)'})
        ).toBeVisible();
        await pkpMail.find({
            to: confirmedEmail,
            subject: 'Request to review a revised submission',
        });

        // The review nobody confirmed: searched by name, that reviewer's
        // entry carries no flag and reads "Select Reviewer"; added, the row
        // reads "Request Sent" and the mailbox holds the first request.
        addModal = await openAddReviewer(page, modal);
        await searchReviewerList(page, addModal, `Subm${tag}`);
        await expectPlainEntry(submittedName);
        await selectReviewerAndAwaitForm(page, addModal, submittedName);
        await addModal
            .getByRole('button', {name: 'Add Reviewer', exact: true})
            .click();
        await expect(statusTitle(reviewerRow(modal, submittedName), 'Request Sent')).toBeVisible({timeout: 20_000});
        await pkpMail.find({
            to: submittedEmail,
            subject: 'Manuscript Review Request',
        });
    });

    test('S20: the press\'s review setup presets the request', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s20');
        // Scratch press created with its review setup through the context's
        // `review` passthrough (one week to respond, two to complete, "Open"
        // as the default review type);
        // the reviewer is kept out of the round's seed so the screen adds
        // them.
        const reviewer = `rev${tag}`;
        const {manager, seeded} = await seedScratchPress(
            ompApi,
            tag,
            [{username: reviewer, roles: ['externalReviewer'], givenName: `Open${tag}`, familyName: 'Reviewer'}],
            [],
            {
                context: {
                    review: {
                        numWeeksPerResponse: 1,
                        numWeeksPerReview: 2,
                        defaultReviewMode: 'open',
                    },
                },
            }
        );
        const reviewerName = `Open${tag} Reviewer`;

        const page = await (await asUser(manager)).newPage();
        const modal = await openEditorial(page, tag, seeded.submissionId);

        // The request form: with the reviewer selected, "Response Due Date"
        // is one week from today and "Review Due Date" two (the hidden
        // ISO value the form submits, today computed on the UTC clock the
        // servers run on; A62), and "Open" is the selected "Review Type".
        const addModal = await openAddReviewer(page, modal);
        await searchReviewerList(page, addModal, `Open${tag}`);
        await selectReviewerAndAwaitForm(page, addModal, reviewerName);
        await expect(dateAltField(addModal, 'responseDueDate')).toHaveValue(
            isoDate(daysFromNow(7))
        );
        await expect(dateAltField(addModal, 'reviewDueDate')).toHaveValue(
            isoDate(daysFromNow(14))
        );
        await expect(reviewTypeRadio(addModal, 'Open')).toBeChecked();
        await expect(
            reviewTypeRadio(addModal, 'Anonymous Reviewer/Anonymous Author')
        ).not.toBeChecked();

        // The add: the row reads "Request Sent", and its "Edit" window
        // shows "Open" selected.
        await addModal
            .getByRole('button', {name: 'Add Reviewer', exact: true})
            .click();
        const row = reviewerRow(modal, reviewerName);
        await expect(row).toBeVisible({timeout: 20_000});
        await expect(row).toContainText('Request Sent');
        const editModal = await openEditReview(page, row);
        await expect(reviewTypeRadio(editModal, 'Open')).toBeChecked();
        await closeLegacyWindow(page, editModal);

        // Control: on the seeded press (install defaults — seed-facts.md),
        // the Add Reviewer window with a reviewer selected presets both
        // dates four weeks from today and selects "Anonymous Reviewer/
        // Anonymous Author".
        const control = await seedExternal(ompApi, tag);
        const mayaPage = await (await asUser('manager.maya')).newPage();
        const controlModal = await openEditorial(mayaPage, PK, control.submissionId);
        const controlAdd = await openAddReviewer(mayaPage, controlModal);
        await searchReviewerList(mayaPage, controlAdd, 'Julia');
        await selectReviewerAndAwaitForm(mayaPage, controlAdd, 'Julia Reviewer');
        await expect(dateAltField(controlAdd, 'responseDueDate')).toHaveValue(
            isoDate(daysFromNow(28))
        );
        await expect(dateAltField(controlAdd, 'reviewDueDate')).toHaveValue(
            isoDate(daysFromNow(28))
        );
        await expect(
            reviewTypeRadio(controlAdd, 'Anonymous Reviewer/Anonymous Author')
        ).toBeChecked();
        await expect(reviewTypeRadio(controlAdd, 'Open')).not.toBeChecked();
    });

    test('S21: a press that asks about competing interests', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s21');
        const title = `Submission ${tag}`;
        // Scratch press whose "Competing Interests" policy is set through
        // the context's `review` passthrough: the first reviewer's
        // `completed` review records "I do not have any competing
        // interests" (scenarios.md `reviewRounds[]`); the second and third
        // requests are unanswered; the fourth, fifth and sixth are answered
        // on the reviewers' own screens below (no key seeds a draft or a
        // declared statement). The sixth request alone carries the press's
        // active form of two questions.
        const answered = `rva${tag}`;
        const unanswered = `rvb${tag}`;
        const third = `rvc${tag}`;
        const drafter = `rvd${tag}`;
        const declarer = `rve${tag}`;
        const former = `rvf${tag}`;
        const thirdEmail = `${tag}thr@mail.test`;
        const formTitle = `Form ${tag}`;
        const {manager, seeded} = await seedScratchPress(
            ompApi,
            tag,
            [
                {username: answered, roles: ['externalReviewer'], givenName: `Ans${tag}`, familyName: 'Reviewer'},
                {username: unanswered, roles: ['externalReviewer'], givenName: `Una${tag}`, familyName: 'Reviewer'},
                {username: third, roles: ['externalReviewer'], givenName: `Thr${tag}`, familyName: 'Reviewer', email: thirdEmail},
                {username: drafter, roles: ['externalReviewer'], givenName: `Drf${tag}`, familyName: 'Reviewer'},
                {username: declarer, roles: ['externalReviewer'], givenName: `Dec${tag}`, familyName: 'Reviewer'},
                {username: former, roles: ['externalReviewer'], givenName: `Frm${tag}`, familyName: 'Reviewer'},
            ],
            [
                {username: answered, status: 'completed'},
                {username: unanswered, status: 'invited'},
                {username: third, status: 'invited'},
                {username: drafter, status: 'invited'},
                {username: declarer, status: 'invited'},
                {username: former, status: 'invited', reviewForm: formTitle},
            ],
            {
                context: {
                    review: {competingInterests: {en: `Disclose any relationship with the authors ${tag}.`}},
                    reviewForms: [
                        {
                            title: formTitle,
                            elements: [
                                {question: 'Strengths', type: 'smalltextfield'},
                                {question: 'Concerns', type: 'smalltextfield'},
                            ],
                        },
                    ],
                },
            }
        );
        const nameOf = (key) => `${key}${tag} Reviewer`;
        const draft = 'The methods need a second look.';
        const draftPrivate = 'Check the second table.';
        const strengths = 'A clear argument.';
        const concerns = 'Check the sample size.';
        const statement = "I advised the author's doctoral thesis.";
        const firstNotes = 'first-notes.pdf';
        const secondNotes = 'second-notes.pdf';
        const editorNotes = 'editor-notes.pdf';
        const emailed = 'emailed-review.pdf';

        // The given, each on the reviewer's own screens. The fourth accepts
        // with no competing interests, types both comments and presses
        // "Save for Later".
        const openWizard = async (username) => {
            const reviewerPage = await (await asUser(username)).newPage();
            const wizard = new ReviewWizardPage(reviewerPage, tag, {privateBoxLabel: 'For editor only'});
            await wizard.goto(seeded.submissionId);
            await wizard.expectStep(1);
            return wizard;
        };
        const drafterWizard = await openWizard(drafter);
        await drafterWizard.noCompetingInterestsRadio.check();
        await drafterWizard.accept();
        await drafterWizard.continueToStep3();
        await drafterWizard.typeComments(draft);
        await drafterWizard.typePrivateComments(draftPrivate);
        await drafterWizard.saveForLater();
        // The sixth, on the form: both answers, "Save for Later".
        const formerWizard = await openWizard(former);
        await formerWizard.noCompetingInterestsRadio.check();
        await formerWizard.accept();
        await formerWizard.continueToStep3();
        await fillReviewFormAnswers(formerWizard, {Strengths: strengths, Concerns: concerns});
        await formerWizard.saveForLater();
        // The fifth declares an interest, uploads two files and deletes the
        // first, typing nothing and pressing no "Save for Later".
        const declarerWizard = await openWizard(declarer);
        const declarerPage = declarerWizard.page;
        await declarerWizard.hasCompetingInterestsRadio.check();
        await expect(declarerWizard.competingInterestsBody).toBeVisible({timeout: 30_000});
        await declarerWizard.typeInto(declarerWizard.competingInterestsBody, statement);
        await declarerWizard.accept();
        await declarerWizard.continueToStep3();
        await declarerWizard.expectReviewerFilesSettled();
        await declarerWizard.uploadReviewerFile(firstNotes);
        await declarerWizard.uploadReviewerFile(secondNotes);
        await deleteReviewerStepFile(declarerPage, declarerWizard, firstNotes);
        await expect(reviewerStepFileRows(declarerWizard)).toHaveText([/second-notes\.pdf/]);

        const page = await (await asUser(manager)).newPage();
        let modal = await openEditorial(page, tag, seeded.submissionId);
        const review = new ReadReviewWindow(page);

        // The submitted review: "Review Submitted" with no "Competing
        // Interests" badge (the status line is the positive control in the
        // same cell), and "Read Review" shows no such heading.
        let answeredRow = reviewerRow(modal, nameOf('Ans'));
        await expect(statusTitle(answeredRow, 'Review Submitted')).toBeVisible();
        await expect(competingInterestsBadge(answeredRow)).toHaveCount(0);
        await review.openFromRow(answeredRow);
        await expect(review.datedLine('Completed')).toHaveText(dated('Completed'));
        await expect(review.competingInterestsHeading()).toHaveCount(0);
        await review.cancel();

        // A reviewer's saved draft: the fourth reviewer's "Review Details"
        // reads "Confirmed: …" and shows neither draft comment; "Cancel"
        // leaves the row "Request Accepted".
        const draftRow = reviewerRow(modal, nameOf('Drf'));
        await review.openFromMenu(draftRow);
        await expect(review.reviewerName()).toHaveText(nameOf('Drf'));
        await expect(review.datedLine('Confirmed')).toHaveText(dated('Confirmed'));
        await expect(review.form().getByText(draft)).toHaveCount(0);
        await expect(review.form().getByText(draftPrivate)).toHaveCount(0);
        await review.cancel();
        await expect(statusTitle(draftRow, 'Request Accepted')).toBeVisible();

        // A saved draft on a review form: "Confirmed: …", neither question
        // nor its answer.
        await review.openFromMenu(reviewerRow(modal, nameOf('Frm')));
        await expect(review.reviewerName()).toHaveText(nameOf('Frm'));
        await expect(review.datedLine('Confirmed')).toHaveText(dated('Confirmed'));
        await expect(review.form().getByText(/Strengths|Concerns/)).toHaveCount(0);
        await expect(review.form().locator('[name^="reviewFormResponses"]')).toHaveCount(0);
        await expect(review.form().getByText(strengths)).toHaveCount(0);
        await expect(review.form().getByText(concerns)).toHaveCount(0);
        await review.cancel();

        // A declared interest and files before the submit: the badge on the
        // fifth reviewer's row; its window reads "Confirmed: …", shows no
        // statement, and lists the kept file alone.
        let declarerRow = reviewerRow(modal, nameOf('Dec'));
        await expect(statusTitle(declarerRow, 'Request Accepted')).toBeVisible();
        await expect(competingInterestsBadge(declarerRow)).toBeVisible();
        await review.openFromMenu(declarerRow);
        await expect(review.datedLine('Confirmed')).toHaveText(dated('Confirmed'));
        await review.expectFiles([secondNotes]);
        await expect(review.form().getByText(firstNotes)).toHaveCount(0);
        await expect(review.form().getByText(statement)).toHaveCount(0);

        // An upload beside the reviewer's files: listed at once, and still
        // after "Cancel" and a second opening.
        const steps = await review.uploadFile(pdfPayload(editorNotes), editorNotes);
        expect(steps).toEqual(UPLOAD_STEPS);
        await review.expectFiles([editorNotes, secondNotes]);
        await review.cancel();
        await review.openFromMenu(declarerRow);
        await review.expectFiles([editorNotes, secondNotes]);
        await review.cancel();

        // The reviewer's submit: "Finish review" and step 3 list both files
        // (the row's own controls there are Reviewer's review A24,
        // unasserted); the comment typed, the review is submitted.
        const declarerList = new ReviewerAssignmentsPage(declarerPage, tag);
        await declarerList.goto('actionRequired');
        await declarerList.openWizard(declarerList.row(title), 'Finish review');
        await declarerWizard.expectStep(3);
        await declarerWizard.expectReviewerFilesSettled();
        await expect(reviewerStepFileRows(declarerWizard)).toHaveCount(2);
        await expect(declarerWizard.reviewerFileRow(editorNotes)).toHaveCount(1);
        await expect(declarerWizard.reviewerFileRow(secondNotes)).toHaveCount(1);
        await declarerWizard.typeComments('The argument holds.');
        await declarerWizard.submitReview();
        await declarerWizard.expectCompleted();

        // The declared interest in the submitted review.
        modal = await openEditorial(page, tag, seeded.submissionId);
        declarerRow = reviewerRow(modal, nameOf('Dec'));
        await review.openFromRow(declarerRow);
        await expect(review.competingInterestsHeading()).toBeVisible();
        await expect(review.competingInterestsStatement()).toHaveText(statement);
        await review.cancel();

        // The unanswered request {OMP}: "Notified: …"; "Cancel" leaves the
        // row "Request Sent".
        const unansweredRow = reviewerRow(modal, nameOf('Una'));
        await review.openFromMenu(unansweredRow);
        await expect(review.datedLine('Notified')).toHaveText(dated('Notified'));
        await review.cancel();
        await expect(statusTitle(unansweredRow, 'Request Sent')).toBeVisible();

        // A review that came by email: on the third request "Confirm" with
        // nothing uploaded keeps the window with "No Files Uploaded"; the
        // file uploaded is listed and the warning stays; "Confirm" then
        // completes the row.
        const thirdRow = reviewerRow(modal, nameOf('Thr'));
        await expect(statusTitle(thirdRow, 'Request Sent')).toBeVisible();
        const mailsBefore = await pkpMail.count({to: thirdEmail});
        await review.openFromMenu(thirdRow);
        await review.confirmRefused();
        await expect(review.noFilesWarning()).toContainText('No Files Uploaded');
        await expect(review.noFilesWarning()).toContainText('You have not uploaded any review files.');
        await review.uploadFile(pdfPayload(emailed), emailed);
        await review.expectFiles([emailed]);
        await expect(review.noFilesWarning()).toBeVisible();
        await review.confirm();
        await expect(statusTitle(thirdRow, 'Complete')).toBeVisible({timeout: 20_000});
        await expect(thirdRow.getByRole('button', {name: 'Thank Reviewer'})).toBeVisible();
        await expect(thirdRow.getByRole('button', {name: 'Revert Decision'})).toBeVisible();
        const thirdMenu = await openRowMenu(page, thirdRow);
        await expect(menuEntry(thirdMenu, 'Cancel Reviewer')).toBeVisible();
        await expect(menuEntry(thirdMenu, 'Log Response')).toHaveCount(0);
        await closeRowMenu(page, thirdRow, thirdMenu);
        const historyModal = await openHistory(page, thirdRow);
        const dates = [];
        for (const step of ['Confirm', 'Completed']) {
            const line = historyLine(historyModal, step);
            await expect(line).toHaveCount(1);
            dates.push((await line.innerText()).match(new RegExp(DATE_TIME))[0]);
        }
        expect(dates[0], '"Confirm" and "Completed" at the same time').toBe(dates[1]);
        await closeLegacyWindow(page, historyModal);

        // The third reviewer's side: "Thank Reviewer" brings the mailbox's
        // one new email, so "Confirm" sent nothing; the Tasks panel holds
        // no "Review pending." (the second reviewer's, read the same way,
        // still does: the positive control).
        const thankModal = await openThankReviewer(page, thirdRow);
        await thankModal
            .getByRole('button', {name: 'Thank Reviewer', exact: true})
            .click();
        await expect(statusTitle(thirdRow, 'Reviewer Thanked')).toBeVisible({timeout: 20_000});
        await pkpMail.find({to: thirdEmail, subject: 'Thank you for your review'});
        expect(await pkpMail.count({to: thirdEmail})).toBe(mailsBefore + 1);
        for (const [username, pending] of [[unanswered, 1], [third, 0]]) {
            const tasksPage = await (await asUser(username)).newPage();
            await tasksPage.goto(`/index.php/${tag}/en/dashboard/reviewAssignments`);
            const tasks = await openTasksPanel(tasksPage);
            await expect(tasks.getByText('Review pending.')).toHaveCount(pending);
        }

        // The policy emptied on Settings › Workflow › Review › "Reviewer
        // Guidance": the fifth reviewer's row keeps its badge, and "Review
        // Details" the heading with the statement.
        await clearCompetingInterestsPolicy(page, tag);
        modal = await openEditorial(page, tag, seeded.submissionId);
        declarerRow = reviewerRow(modal, nameOf('Dec'));
        await expect(competingInterestsBadge(declarerRow)).toBeVisible();
        await review.openFromMenu(declarerRow);
        await expect(review.competingInterestsHeading()).toBeVisible();
        await expect(review.competingInterestsStatement()).toHaveText(statement);
        await review.cancel();

        // Control: the first reviewer's row and "Review Details" carry
        // neither (the settled status and dated line bound the reads).
        answeredRow = reviewerRow(modal, nameOf('Ans'));
        await expect(statusTitle(answeredRow, 'Review Viewed')).toBeVisible();
        await expect(competingInterestsBadge(answeredRow)).toHaveCount(0);
        await review.openFromMenu(answeredRow);
        await expect(review.datedLine('Completed')).toHaveText(dated('Completed'));
        await expect(review.competingInterestsHeading()).toHaveCount(0);
        await review.cancel();
    });

    test('S22: a Series Editor who also reviews the submission', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u27s22');
        // Scratch press: the Series Editor holds an External Reviewer role
        // too, which no seeded user may gain (PRINCIPLES A7). The review
        // type is the install default, "Anonymous Reviewer/Anonymous
        // Author".
        const both = `sed${tag}`;
        const other = `rev${tag}`;
        const ownName = `Seri${tag} Editor`;
        const otherName = `Hidden${tag} Reviewer`;
        const {manager, seeded} = await seedScratchPress(
            ompApi,
            tag,
            [
                {username: both, roles: ['sectionEditor', 'externalReviewer'], givenName: `Seri${tag}`, familyName: 'Editor'},
                {username: other, roles: ['externalReviewer'], givenName: `Hidden${tag}`, familyName: 'Reviewer'},
            ],
            [
                {username: both, status: 'accepted'},
                {username: other, status: 'invited'},
            ],
            {submission: {participants: [{username: both, role: 'sectionEditor'}]}}
        );

        // The panel lists two rows: the Series Editor's own with their
        // name, and one whose "Reviewer" cell is empty.
        const page = await (await asUser(both)).newPage();
        const modal = await openEditorial(page, tag, seeded.submissionId);
        const rows = reviewerPanel(modal)
            .getByRole('row')
            .filter({has: page.getByRole('button', {name: 'More Actions'})});
        await expect(rows).toHaveCount(2);
        const ownRow = reviewerRow(modal, ownName);
        await expect(statusTitle(ownRow, 'Request Accepted')).toBeVisible();
        const otherRow = rows.filter({hasText: 'Request Sent'});
        await expect(otherRow).toHaveCount(1);
        await expect(otherRow.locator('th, td').first()).toHaveText(/^\s*$/);
        await expect(reviewerPanel(modal).getByText(`Hidden${tag}`)).toHaveCount(0);

        // Their own row's menu, whole: no "Login As" and no "Editorial
        // Notes".
        const ownMenu = await openRowMenu(page, ownRow);
        await expect(menuEntries(ownMenu)).toHaveText([
            'Review Details',
            'Email Reviewer',
            'Edit',
            'Cancel Reviewer',
            'History',
        ]);

        // Control: the Press Manager's panel shows both names, and the
        // Series Editor's row offers "Editorial Notes".
        const mgrPage = await (await asUser(manager)).newPage();
        const mgrModal = await openEditorial(mgrPage, tag, seeded.submissionId);
        await expect(reviewerRow(mgrModal, otherName)).toBeVisible();
        const mgrRow = reviewerRow(mgrModal, ownName);
        const mgrMenu = await openRowMenu(mgrPage, mgrRow);
        await expect(menuEntry(mgrMenu, 'Editorial Notes')).toBeVisible();
    });
});
