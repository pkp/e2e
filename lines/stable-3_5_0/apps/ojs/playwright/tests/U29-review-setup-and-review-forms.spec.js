// @ts-check
/**
 * @file playwright/tests/U29-review-setup-and-review-forms.spec.js
 *
 * Review setup & review forms — OJS suite of `stable-3_5_0`, one test per
 * canonical scenario the spec runs on OJS (S1–S8 and S12–S17 common; S9 and
 * S10 {OJS}; scenario 11 is OPS's, in that tree).
 * Spec: lines/stable-3_5_0/docs/specs/U29-review-setup-and-review-forms.md
 *
 * Deliberately NOT covered, by register ID (a 🐞 is never asserted as the
 * contract, a ❓ is parked, not a gap): A1, A2, A3, A4, A5, A8, A9, A16,
 * A17, A19, A20, A21, A22, A23, A24, A25, A26, A27, A28, A29, A30, A31,
 * A32; OMP2 and OMP3 are the OMP tree's.
 * The spec's Coverage section is the record of the rest.
 *
 * Seeding: scenario endpoints only. S1–S10 and S13–S17 run on their own
 * scratch journal (`POST scenarios/context`, install defaults unless a
 * `review`, `reviewForms[]` or `context` key names the configured end) with
 * throwaway users whose addresses carry app + test (u29s4ojsw0…@mail.test)
 * and seeded submissions in review; S15's daily task is `POST
 * scenarios/task`, one run per journal of the test, so it stays parallel;
 * S12 and the controls of S16 and S17 read the seeded journal with the
 * roster accounts, read-only. publicknowledge and the 18 seeded users are
 * never changed (A1, A7). The reviewer side runs in its own authenticated
 * context (`asUser`), never a sign-out. Every absence is read with a settled
 * locator and paired with a positive control taken the same way (M4, M6):
 * the missing "Review Form" list beside the same window's review-type
 * radios, the missing sidebar group beside the same sidebar's other group,
 * the missing mail beside one that did arrive (A8). No hard-coded waits (A5).
 */
const {test, expect} = require('../support/fixtures.js');
const {
    WorkflowPage,
    DecisionPage,
    openAddReviewerModal,
    selectReviewer,
    openEditReview,
    saveEditReview,
    closeSideWindow,
    reviewTypeRadio,
    dueDateField,
    reviewFormSelect,
    statusCell,
    openReviewHistory,
    historyLines,
    pastSideModalCloseWindow,
} = require('../pages/ReviewStagePages.js');
const {waitForJQueryIdle, pastLegacyModalCleanup} = require('../support/legacy.js');
const {
    ReviewSettingsPage,
    ANONYMIZE_TEXT,
    SAVED_NOTICE,
    ITEM_DELETE_CONFIRM,
    UNSAVED_QUESTION,
    readAnonymizingInstructions,
    standsUnder,
} = require('../../../../shared/playwright/pages/ReviewSettingsPages.js');
const {recordBrowserDialogs, UploadWizard} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {ReadReviewWindow} = require('../../../../shared/playwright/pages/ReadReviewPages.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');

const JOURNAL = 'publicknowledge';
/** "Review"'s side tabs, in order: none for the recommendations (Rules 1, 17). */
const SIDE_TABS = ['Setup', 'Reviewer Guidance', 'Review Forms'];
/** The recommendations, in the order the lists show them (Rule 17). */
const RECOMMENDATIONS = [
    'Accept Submission',
    'Revisions Required',
    'Resubmit for Review',
    'Resubmit Elsewhere',
    'Decline Submission',
    'See Comments',
];
const SLIDER_LABELS = [
    'Review Request Response - Before Due Date',
    'Review Request Response - After Due Date',
    'Review Submission - Before Due Date',
    'Review Submission - After Due Date',
];
/** What a box about showing reviewer comments to readers would say (Rule 4: there is none). */
const PUBLIC_BOX = /public/i;
const REFUSED_NOTICE =
    'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.';
const DEACTIVATE_FORM = 'Are you sure you wish to deactivate this review form? It will no longer be available for new review assignments.';
const ACTIVATE_FORM = "Are you sure you wish to activate this review form? Once it's assigned to a review you will no longer be able to deactivate it.";
const COPY_FORM = 'Are you sure you wish to create a copy of this review form?';
const DELETE_FORM = 'Are you sure you wish to delete this review form?';
const RADIO_TYPE = 'Radio buttons (you can only choose one)';
const TEXTAREA_TYPE = 'Extended text box';
const TEXTFIELD_TYPE = 'Single line text box';
const NONE_FORM = 'None / Free Form Review';
const ANONYMOUS_MODE = 'Anonymous Reviewer/Anonymous Author';
const ACCESS_DENIED = 'The current role does not have access to this operation.';
/** The round status box's first line on a journal whose minimum of confirmed reviews is 1 (Rule 8). */
const MINIMUM_LINE = 'Minimum number of confirmed reviews required: 1.';
const CONFIRMED_LINE = 'Minimum required number of reviews have been confirmed. A decision is needed.';
const REQUEST_SUBJECT = 'Invitation to review';
const GUIDELINES = 'Judge the method first.';
const GUIDELINES_FR = "Évaluez d'abord la méthode.";
const POLICY = 'Declare any funding link.';
/** "Reviewer Guidance"'s text boxes on a journal, by setting. */
const GUIDANCE_BOXES = ['reviewGuidelines', 'competingInterests'];
const RESPONSE_REMINDER = 'Will you be able to review this for us?';
const REVIEW_REMINDER = 'A reminder to please complete your review';
const NO_NEW_ROUND = 'Revisions will not be subject to a new round of peer reviews.';
/** English and French as form languages, English the main one (S16, S17). */
const TWO_LANGUAGES = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u29${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (scenarios.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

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

const GIVEN_NAMES = ['Probe', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];

/**
 * A scratch journal with a manager, an author and one throwaway reviewer
 * per `reviewers[]` entry (each `{status, reviewForm, …}` a request on the
 * seeded submission's round 1, `null` an account with no request there; the
 * first entry is `reviewer`), plus a spare reviewer with no request when
 * `spare` is set (a reviewer on the round leaves the Add Reviewer search,
 * scenarios.md "reviewRounds[]"); one submission in external review round
 * 1. The other options are the context's own seed keys. Returns the names
 * the screens show.
 */
async function seedJournal(ojsApi, tag, {reviewers = [], spare = false, ...keys} = {}) {
    const manager = `mgr${tag}`;
    const author = `au${tag}`;
    const spec = {
        tag,
        users: [
            {username: manager, roles: ['manager']},
            {username: author, roles: ['author']},
        ],
        ...keys,
    };
    const seeded = reviewers.map((entry, i) => ({
        username: `rev${i ? i + 1 : ''}${tag}`,
        name: `${GIVEN_NAMES[i]} Reviewer${tag}`,
        givenName: GIVEN_NAMES[i],
        entry,
    }));
    for (const r of seeded) {
        spec.users.push({username: r.username, roles: ['externalReviewer'], givenName: r.givenName, familyName: `Reviewer${tag}`});
    }
    const spareUser = spare ? {username: `spare${tag}`, name: `Spare Reviewer${tag}`} : null;
    if (spareUser) {
        spec.users.push({username: spareUser.username, roles: ['externalReviewer'], givenName: 'Spare', familyName: `Reviewer${tag}`});
    }
    await ojsApi.createContext(spec);
    const submissionId = await seedInReview(ojsApi, tag, {
        reviewRounds: [{reviewers: seeded.filter((r) => r.entry).map((r) => ({username: r.username, ...r.entry}))}],
    });
    return {
        manager,
        author,
        submissionId,
        reviewers: seeded.map(({username, name}) => ({username, name})),
        reviewer: seeded[0]?.username ?? null,
        reviewerName: seeded[0]?.name ?? null,
        spare: spareUser,
    };
}

/** A submission of the scratch journal's author, in review; `extra` overrides the seed keys. Returns its id. */
async function seedInReview(ojsApi, tag, extra = {}) {
    const {submissionId} = await ojsApi.createSubmission({
        tag,
        context: tag,
        submitter: `au${tag}`,
        title: `Submission ${tag}`,
        decisions: ['sendExternalReview'],
        ...extra,
    });
    return submissionId;
}

/**
 * Open the submission's "Add Reviewer" window and select the reviewer, so
 * the request form (review type, dates, the "Review Form" list) is on
 * screen. Returns the window.
 */
async function openRequestForm(page, tag, submissionId, reviewerName) {
    const workflow = new WorkflowPage(page, tag);
    await workflow.gotoEditorial(submissionId);
    const modal = await openAddReviewerModal(page);
    await selectReviewer(page, modal, reviewerName);
    return modal;
}

/** Close the "Add Reviewer" window (it has no "Cancel"; never Escape). */
async function closeRequestForm(modal) {
    await modal.getByRole('button', {name: /^Close/}).first().click();
    await expect(modal).toBeHidden({timeout: 30_000});
}

/**
 * Send the open request form as it stands: press its "Add Reviewer" once
 * the letter's editor holds the template (the prefill lands through
 * TinyMCE; an empty body 500s), and wait for the window to go.
 */
async function sendRequestForm(modal) {
    await expect(modal.frameLocator('iframe[id^="personalMessage"]').locator('body')).not.toHaveText('', {timeout: 30_000});
    await modal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
    await expect(modal).toHaveCount(0, {timeout: 30_000});
}

/** A seeded acceptance opens on step 1; walk the wizard to step 3. */
async function walkToStep3(wizard) {
    await wizard.expectStep(1);
    await wizard.saveAndContinueButton.click();
    await wizard.expectStep(2);
    await wizard.continueToStep3();
}

/** The two free-text boxes of step 3 (absent while a review form is carried). */
function freeTextBoxes(page) {
    return page.locator('#reviewStep3Form iframe[id^="comments"]');
}

/** Settings › Workflow's "Submission" top tab (screen-notes: `#submission-button`). */
function submissionTopTab(page) {
    return page.locator('[id="submission-button"]');
}

/**
 * The "Review Forms" row's "Edit", pressed once, after a closed form window:
 * the closed legacy window's 300 ms clean-up is waited out first (the
 * harness cuts the page's animations, which a person's press never beats;
 * patterns.md pitfall 4g), then the one press, and the window headed
 * "Edit" opens.
 */
async function reopenForm(page, forms, title) {
    await pastLegacyModalCleanup(page);
    await waitForJQueryIdle(page);
    const controls = await forms.rowControls(forms.row(title).first());
    await forms.control(controls, 'Edit').click();
    await expect(forms.windowHeading()).toHaveText('Edit', {timeout: 30_000});
    await waitForJQueryIdle(page);
}

/** Leave an upload window by its "Cancel", nothing uploaded, past its clean-up. */
async function cancelUpload(page, wizard) {
    await wizard.cancelLink().click();
    await expect(wizard.dialog()).toHaveCount(0, {timeout: 30_000});
    await pastLegacyModalCleanup(page);
}

/** The author's "Upload" in "Revisions Uploaded": the window "Upload Review File", open. */
async function openRevisionUpload(page, tag, submissionId) {
    const workflow = new WorkflowPage(page, tag);
    await workflow.gotoAuthor(submissionId);
    await workflow.panel('Revisions Uploaded').getByRole('button', {name: 'Upload', exact: true}).click();
    const wizard = new UploadWizard(page, 'Upload Review File');
    await wizard.expectOpen();
    return wizard;
}

/**
 * Every side tab of "Review" opened in turn: the three of them and no
 * other, and none holds a recommendation, in its text or in a box, nor a
 * control about one (control, read the same way: each tab's own control).
 */
async function expectNoRecommendationSetting(settings) {
    expect(await settings.sideTabNames()).toEqual(SIDE_TABS);
    for (const name of SIDE_TABS) {
        await settings.openSideTab(name);
        const panel = settings.sidePanel(name);
        const own = name === 'Review Forms' ? settings.forms.createLink : panel.getByRole('button', {name: 'Save', exact: true});
        await expect(own).toBeVisible({timeout: 30_000});
        await waitForJQueryIdle(settings.page);
        await expect(panel.getByRole('button', {name: /recommendation/i}).or(panel.getByRole('link', {name: /recommendation/i}))).toHaveCount(0);
        for (const title of RECOMMENDATIONS) {
            await expect(panel).not.toContainText(title);
        }
        const values = await panel.locator('input, textarea, option').evaluateAll((boxes) =>
            boxes.map((box) => (box instanceof HTMLOptionElement ? box.text : /** @type {any} */ (box).value)));
        expect(values.filter((value) => RECOMMENDATIONS.includes(value.trim())), `"${name}" has no box with a recommendation`).toEqual([]);
    }
}

/** The backend sidebar. */
function siteNav(page) {
    return page.getByRole('navigation', {name: 'Site Navigation'});
}

test.describe('review setup & review forms', () => {
    test('S1: save the review setup', {tag: '@smoke'}, async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s1', testInfo);
        // The earlier request, made before any change, at the defaults; a
        // spare reviewer for the Add Reviewer read.
        const {manager, reviewer, reviewerName, spare, submissionId} = await seedJournal(ojsApi, tag, {
            reviewers: [{status: 'invited'}],
            spare: true,
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new ReviewSettingsPage(page, tag);
        const setup = settings.setup;
        await settings.goto('Setup');

        // Control: the install defaults are on screen before the save.
        await expect(setup.modeRadio(ANONYMOUS_MODE)).toBeChecked();
        await expect(setup.field('Default Response Deadline')).toHaveValue('4');
        await expect(setup.field('Default Completion Deadline')).toHaveValue('4');
        await expect(setup.field('Minimum Confirmed Reviews Required')).toHaveValue('0');
        for (const label of SLIDER_LABELS) {
            await expect(setup.sliderReadout(label)).toHaveText('No reminder set');
        }

        // No box offers to show reviewer comments to the journal's readers
        // (control: the form's own boxes, read the same way, are there).
        await expect(setup.checkbox('Include a secure link in the email invitation to reviewers.')).toBeVisible();
        await expect(setup.checkbox(PUBLIC_BOX)).toHaveCount(0);
        await expect(setup.form.getByText(PUBLIC_BOX)).toHaveCount(0);

        // The edits, then "Save": "Saved" beside the button.
        await setup.modeRadio('Open').check();
        await setup.field('Default Response Deadline').fill('2');
        await setup.field('Minimum Confirmed Reviews Required').fill('1');
        await setup.setSliderByKeyboard('Review Request Response - Before Due Date', 3);
        await expect(setup.sliderReadout('Review Request Response - Before Due Date')).toHaveText('3 days before due date');
        await setup.save();

        // Reload and open "Review" › "Setup" again: every value shows as saved.
        await settings.reloadAndOpen('Setup');
        await expect(setup.modeRadio('Open')).toBeChecked();
        await expect(setup.field('Default Response Deadline')).toHaveValue('2');
        await expect(setup.field('Default Completion Deadline')).toHaveValue('4');
        await expect(setup.field('Minimum Confirmed Reviews Required')).toHaveValue('1');
        await expect(setup.slider('Review Request Response - Before Due Date')).toHaveAttribute('aria-valuetext', '3 days before due date');
        await expect(setup.sliderReadout('Review Request Response - Before Due Date')).toHaveText('3 days before due date');

        // Add Reviewer: "Open" preselected and no box about the reviewer's
        // comments beside it, the response due date two weeks out (control:
        // the completion deadline was left at its default of four weeks).
        const modal = await openRequestForm(page, tag, submissionId, spare.name);
        await expect(reviewTypeRadio(modal, 'Open')).toBeChecked();
        await expect(modal.getByRole('checkbox', {name: PUBLIC_BOX})).toHaveCount(0);
        await expect(modal.getByText(PUBLIC_BOX)).toHaveCount(0);
        await expect(dueDateField(modal, 'responseDueDate')).toHaveValue(ymd(daysFromNow(14)));
        await expect(dueDateField(modal, 'reviewDueDate')).toHaveValue(ymd(daysFromNow(28)));
        // The request goes out as read: its email to the spare is the
        // mailbox bullet's positive control (A8), sent by this test.
        await sendRequestForm(modal);

        // The round status now opens with the minimum line.
        const workflow = new WorkflowPage(page, tag);
        await expect(workflow.statusLines('Round 1 Status').first()).toHaveText(MINIMUM_LINE, {timeout: 30_000});

        // The earlier request's "Edit" window keeps what it was made with.
        const row = workflow.panelRow('Reviewers', reviewerName);
        const editModal = await openEditReview(page, row);
        await expect(reviewTypeRadio(editModal, ANONYMOUS_MODE)).toBeChecked();
        await expect(reviewTypeRadio(editModal, 'Open')).not.toBeChecked();
        await expect(dueDateField(editModal, 'responseDueDate')).toHaveValue(ymd(daysFromNow(28)));
        await closeSideWindow(editModal);

        // The Reviewer's mailbox: nothing from the save, bounded by the
        // spare's request mail arriving.
        await pkpMail.expectNone({
            to: mailOf(reviewer),
            afterControl: {to: mailOf(spare.username), subject: REQUEST_SUBJECT},
        });
    });

    test('S2: a refused deadline saves nothing', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {manager} = await seedJournal(ojsApi, tag);
        const page = await (await asUser(manager)).newPage();
        const settings = new ReviewSettingsPage(page, tag);
        const setup = settings.setup;
        await settings.goto('Setup');

        // Letters in the deadline plus a mode change in the same edit.
        await setup.field('Default Completion Deadline').fill('abc');
        await setup.modeRadio('Anonymous Reviewer/Disclosed Author').check();
        await setup.saveButton.click();
        await expect(setup.fieldError('Default Completion Deadline')).toContainText('This is not a valid integer.', {timeout: 30_000});
        await expect(setup.errorSummary).toContainText('Please correct one error.');
        await expect(settings.notice(REFUSED_NOTICE)).toBeVisible({timeout: 30_000});
        await expect(setup.saveButton).toBeDisabled();
        // Control: no "Saved" appeared beside the button.
        await expect(setup.savedStatus).toHaveCount(0);

        // "Save" after the refusal: another box changed leaves it greyed;
        // the refused box itself changed takes its reason away and gives
        // "Save" back, and 2.5 is refused like the letters.
        await setup.modeRadio('Open').check();
        await expect(setup.modeRadio('Open')).toBeChecked();
        await expect(setup.fieldError('Default Completion Deadline')).toContainText('This is not a valid integer.');
        await expect(setup.saveButton).toBeDisabled();
        await setup.field('Default Completion Deadline').fill('2.5');
        await expect(setup.fieldError('Default Completion Deadline')).toHaveCount(0);
        await expect(setup.saveButton).toBeEnabled();
        await setup.saveButton.click();
        await expect(setup.fieldError('Default Completion Deadline')).toContainText('This is not a valid integer.', {timeout: 30_000});
        await expect(setup.saveButton).toBeDisabled();
        await expect(setup.savedStatus).toHaveCount(0);

        // Nothing was saved, not even the mode that passed.
        await settings.reloadAndOpen('Setup');
        await expect(setup.field('Default Completion Deadline')).toHaveValue('4');
        await expect(setup.modeRadio(ANONYMOUS_MODE)).toBeChecked();
        await expect(setup.modeRadio('Anonymous Reviewer/Disclosed Author')).not.toBeChecked();
        await expect(setup.modeRadio('Open')).not.toBeChecked();

        // A negative number is refused with the other message.
        await setup.field('Default Completion Deadline').fill('-1');
        await setup.saveButton.click();
        await expect(setup.fieldError('Default Completion Deadline')).toContainText('This must be at least 0.', {timeout: 30_000});
        await expect(setup.errorSummary).toContainText('Please correct one error.');

        // Control: the same box takes a whole number, with "Saved" and no
        // page notice (the refusal's own gone first).
        await expect(settings.notice(REFUSED_NOTICE)).toHaveCount(0, {timeout: 30_000});
        await setup.field('Default Completion Deadline').fill('2');
        await setup.save();
        await expect(settings.notice('')).toHaveCount(0);
    });

    test('S3: unsaved edits survive a tab switch, not a reload', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {manager} = await seedJournal(ojsApi, tag);
        const page = await (await asUser(manager)).newPage();
        const settings = new ReviewSettingsPage(page, tag);
        const setup = settings.setup;
        // Any browser prompt (a beforeunload on the reload) would be recorded here.
        const prompts = [];
        page.on('dialog', (dialog) => {
            prompts.push(dialog.type());
            dialog.dismiss().catch(() => {});
        });
        await settings.goto('Setup');
        await expect(setup.field('Default Response Deadline')).toHaveValue('4');

        // Edit, switch side tabs and come back: no warning, the edit is still there.
        await setup.field('Default Response Deadline').fill('6');
        await settings.openSideTab('Reviewer Guidance');
        await expect(settings.guidance.saveButton).toBeVisible();
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        await settings.openSideTab('Setup');
        await expect(setup.field('Default Response Deadline')).toHaveValue('6');
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);

        // Through "Submission": still unsaved, the "Submission" top tab and
        // "Review" again: "Review" shows "Setup", no warning, the box still
        // reads 6 (control: "Submission" did show its own panel between).
        await submissionTopTab(page).click();
        await expect(submissionTopTab(page)).toHaveAttribute('aria-selected', 'true', {timeout: 30_000});
        await expect(settings.reviewTab).toHaveAttribute('aria-selected', 'false');
        await expect(setup.field('Default Response Deadline')).toBeHidden();
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        await settings.openReviewTab();
        await expect(settings.sidePanel('Setup')).toBeVisible({timeout: 30_000});
        await expect(settings.sideTab('Setup')).toHaveAttribute('aria-selected', 'true');
        await expect(setup.field('Default Response Deadline')).toHaveValue('6');
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        expect(prompts).toEqual([]);

        // A reload drops the edit with no prompt: the saved value is back.
        await settings.reloadAndOpen('Setup');
        await expect(setup.field('Default Response Deadline')).toHaveValue('4');
        expect(prompts).toEqual([]);

        // "Reviewer Guidance" typed in and not saved: through "Submission"
        // and "Review" again it shows, the text still in its box.
        const guidance = settings.guidance;
        await settings.openSideTab('Reviewer Guidance');
        await guidance.typeInto('reviewGuidelines', GUIDELINES);
        await submissionTopTab(page).click();
        await expect(submissionTopTab(page)).toHaveAttribute('aria-selected', 'true', {timeout: 30_000});
        await expect(guidance.richFrame('reviewGuidelines')).toBeHidden();
        await settings.openReviewTab();
        await expect(settings.sideTab('Reviewer Guidance')).toHaveAttribute('aria-selected', 'true');
        await expect(settings.sidePanel('Reviewer Guidance')).toBeVisible({timeout: 30_000});
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        await guidance.expectText('reviewGuidelines', GUIDELINES);

        // Left by the sidebar's "Settings" › "Distribution": no warning, the
        // page is left; "Reviewer Guidance" again: the box is empty.
        const nav = siteNav(page);
        const distribution = nav.getByRole('link', {name: 'Distribution', exact: true});
        if (!(await distribution.isVisible())) {
            await nav.getByRole('button', {name: 'Settings', exact: true}).click();
        }
        await distribution.click();
        await expect(page.getByRole('heading', {name: 'Distribution Settings'})).toBeVisible({timeout: 30_000});
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        expect(prompts).toEqual([]);
        await settings.goto('Reviewer Guidance');
        await guidance.expectText('reviewGuidelines', '');
    });

    test('S4: guidance reaches the reviewer', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const guidelines = GUIDELINES;
        const policy = POLICY;
        const {manager, reviewer, submissionId} = await seedJournal(ojsApi, tag, {reviewers: [{status: 'invited'}]});

        // Manager: both texts saved on "Reviewer Guidance".
        const page = await (await asUser(manager)).newPage();
        const settings = new ReviewSettingsPage(page, tag);
        await settings.goto('Reviewer Guidance');
        await settings.guidance.typeInto('reviewGuidelines', guidelines);
        await settings.guidance.typeInto('competingInterests', policy);
        await settings.guidance.save();

        // Reviewer: step 1's "Competing Interests" block, its window, then step 2's guidelines.
        const reviewerPage = await (await asUser(reviewer)).newPage();
        const wizard = new ReviewWizardPage(reviewerPage, tag);
        await wizard.goto(submissionId);
        const step1 = reviewerPage.locator('#reviewStep1Form');
        await expect(step1).toContainText('Competing Interests');
        await expect(step1.getByText('I do not have any competing interests')).toBeVisible();
        await expect(step1.getByText('I may have competing interests (Specify below)')).toBeVisible();
        await expect(wizard.noCompetingInterestsRadio).toBeChecked();
        await expect(step1).not.toContainText(policy);
        await wizard.competingInterestsLink.click();
        const policyWindow = reviewerPage.getByRole('dialog').filter({hasText: policy});
        await expect(policyWindow).toBeVisible({timeout: 30_000});
        await policyWindow.getByRole('button', {name: 'OK', exact: true}).click();
        await expect(policyWindow).toBeHidden({timeout: 30_000});
        await wizard.accept();
        const step2 = reviewerPage.locator('#reviewStep2Form');
        await expect(step2).toContainText('Reviewer Guidelines');
        await expect(step2).toContainText(guidelines);
        const text = await step2.innerText();
        expect(text.indexOf('Reviewer Guidelines')).toBeLessThan(text.indexOf(guidelines));
        await expect(step2).not.toContainText('This publisher has not set any reviewer guidelines.');
    });

    test('S5: the guidelines box per app, and the anonymizing link', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        // The Reviewer's accepted request is on the second submission; the
        // Author's first one has had revisions requested.
        const {manager, author, reviewer, submissionId: second} = await seedJournal(ojsApi, tag, {reviewers: [{status: 'accepted'}]});
        const first = await seedInReview(ojsApi, tag, {title: `Revised ${tag}`, decisions: ['sendExternalReview', 'requestRevisions']});
        const page = await (await asUser(manager)).newPage();
        const settings = new ReviewSettingsPage(page, tag);
        const guidance = settings.guidance;
        await settings.goto('Reviewer Guidance');

        // "Review" lists its three side tabs.
        expect(await settings.sideTabNames()).toEqual(SIDE_TABS);

        // A journal has the one "Review Guidelines" box (no per-stage boxes).
        const headings = await guidance.headings();
        expect(headings).toContain('Review Guidelines');
        expect(headings).toContain('Competing Interests');
        expect(headings).not.toContain('Internal Review Guidelines');
        expect(headings).not.toContain('External Review Guidelines');

        // The words in the sentence open the instructions; "Close" closes
        // them, and pressing the words left the box unticked.
        await expect(guidance.anonymizeBox).not.toBeChecked();
        await guidance.anonymizeWords.click();
        const window = guidance.instructionsWindow();
        await expect(window.getByRole('heading', {name: 'How to ensure all files are anonymized'})).toBeVisible({timeout: 30_000});
        await expect(window).toContainText(ANONYMIZE_TEXT);
        await window.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(window).toBeHidden({timeout: 30_000});
        await expect(guidance.anonymizeBox).not.toBeChecked();

        // Control: before the tick, the Author's upload window has no such
        // link (the same window, read the same way, has it below).
        const authorPage = await (await asUser(author)).newPage();
        let upload = await openRevisionUpload(authorPage, tag, first);
        await expect(upload.uploadBox()).toBeAttached();
        await expect(upload.ensuringLink()).toHaveCount(0);
        await cancelUpload(authorPage, upload);

        // Tick the anonymizing box, save, reload: it stays ticked.
        await guidance.anonymizeBox.check();
        await guidance.save();
        await settings.reloadAndOpen('Reviewer Guidance');
        await expect(guidance.anonymizeBox).toBeChecked();

        // The Author's "Upload Review File": the link and its instructions.
        upload = await openRevisionUpload(authorPage, tag, first);
        await expect(upload.ensuringLink()).toBeVisible({timeout: 30_000});
        await readAnonymizingInstructions(authorPage, upload);
        await cancelUpload(authorPage, upload);

        // The Reviewer's "Upload File" on step 3: the same link.
        const reviewerPage = await (await asUser(reviewer)).newPage();
        const wizard = new ReviewWizardPage(reviewerPage, tag);
        await wizard.goto(second);
        await walkToStep3(wizard);
        await wizard.uploadFileLink.click();
        upload = new UploadWizard(reviewerPage, 'Upload File');
        await upload.expectOpen();
        await expect(upload.ensuringLink()).toBeVisible({timeout: 30_000});

        // "Upload a Discussion File", from "Add discussion" on the second
        // submission's review stage: the same link; both windows left.
        await new WorkflowPage(page, tag).gotoEditorial(second);
        const discussions = new DiscussionList(page, tag, {heading: 'Review Discussions'});
        await discussions.expectOpen();
        const discussion = await discussions.openAdd();
        await discussion.files.offer('Upload File').click();
        upload = new UploadWizard(page, 'Upload a Discussion File');
        await upload.expectOpen();
        await expect(upload.ensuringLink()).toBeVisible({timeout: 30_000});
        await cancelUpload(page, upload);
        await discussion.cancel();
    });

    test('S6: build a review form and offer it', {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const title = 'Method check';
        const question = 'Is the method sound?';
        const scratch = 'Scratch question';
        const reworded = 'Scratch question, reworded';
        const draft = 'Draft question';
        const {manager, spare, submissionId} = await seedJournal(ojsApi, tag, {spare: true});
        const page = await (await asUser(manager)).newPage();
        const settings = new ReviewSettingsPage(page, tag);
        const forms = settings.forms;
        await settings.goto('Review Forms');
        await expect(forms.noItems).toBeVisible();

        // A refused form: "Save" with "Title" empty keeps the window open
        // with "This field is required." under the box.
        await forms.openCreateForm();
        await forms.pressFormSave();
        await expect(forms.formFieldErrors().first()).toBeVisible({timeout: 30_000});
        await expect(forms.titleInput).toBeVisible();

        // "Create Review Form" left unsaved (Rule 13d). "Cancel" closes the
        // refused window. Then "Draft form" typed three times: the window's
        // "Close" asks and "OK" goes on; Escape, pressed with the focus on
        // the heading, asks the same; "Cancel" asks nothing (the recorder
        // read once the window is gone; control: the two questions before
        // it). The list reads "No Items" each time.
        await forms.cancelForm();
        const drafts = recordBrowserDialogs(page);
        await forms.openCreateForm();
        await forms.titleInput.fill('Draft form');
        await forms.closeWindow();
        expect(drafts.messages).toEqual([UNSAVED_QUESTION]);
        await expect(forms.noItems).toBeVisible();
        await forms.openCreateForm();
        await forms.titleInput.fill('Draft form');
        await expect(forms.windowHeading()).toHaveText('Create Review Form');
        await forms.windowHeading().click();
        // lint-ok: escape Rule 13d claims the key; the form window is the top layer and its heading holds the focus
        await page.keyboard.press('Escape');
        await expect(forms.formFields).toBeHidden({timeout: 30_000});
        await pastLegacyModalCleanup(page);
        expect(drafts.messages).toEqual([UNSAVED_QUESTION, UNSAVED_QUESTION]);
        expect(drafts.types).toEqual(['confirm', 'confirm']);
        await expect(forms.noItems).toBeVisible();
        await forms.openCreateForm();
        await forms.titleInput.fill('Draft form');
        await forms.titleInput.blur();
        await forms.cancelForm();
        expect(drafts.messages).toEqual([UNSAVED_QUESTION, UNSAVED_QUESTION]);
        await expect(forms.noItems).toBeVisible();
        await expect(forms.rows()).toHaveCount(0);
        drafts.stop();
        await forms.openCreateForm();

        // The title typed and saved: the notice, the row with 0 / 0 and no tick.
        await forms.saveOpenForm(title);
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        const row = forms.row(title).first();
        expect(await forms.rowCounts(row)).toEqual({inReview: 0, completed: 0});
        await expect(forms.activeBox(row)).not.toBeChecked();

        // "Edit" › "Form Items" reads "No Items"; a refused item, twice: the
        // type unchosen ("This field is required." under "Item type"), then
        // the type chosen and "Item" empty (the notice, nothing under the box).
        const controls = await forms.rowControls(row);
        await forms.control(controls, 'Edit').click();
        await expect(forms.windowHeading()).toHaveText('Edit', {timeout: 30_000});
        await forms.openWindowTab('Form Items');
        await expect(forms.itemsGrid().getByText('No Items')).toBeVisible({timeout: 30_000});
        await forms.openCreateItem();
        await forms.pressItemSave();
        await expect(forms.itemFieldErrors()).toHaveCount(1, {timeout: 30_000});
        await expect(forms.itemFieldErrors().first()).toBeVisible();
        await expect(forms.itemForm).toBeVisible();
        await forms.fillItem({type: RADIO_TYPE});
        await forms.pressItemSave();
        await expect(forms.itemQuestionNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.itemFieldErrors()).toHaveCount(0);
        await expect(forms.itemForm).toBeVisible();

        // The items: a required radio item with two options, then a text item under it.
        await forms.saveItem({question, required: true, type: RADIO_TYPE, options: ['Yes', 'No']});
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await forms.openCreateItem();
        await forms.saveItem({question: 'Other remarks', type: TEXTAREA_TYPE});
        await expect(forms.itemRows()).toHaveCount(2);
        await expect(forms.itemRows().nth(0)).toContainText(question);
        await expect(forms.itemRows().nth(1)).toContainText('Other remarks');

        // A saved option removed, then "Close" or "Cancel" (Rule 14a;
        // Fields "Review Forms"): the radio item's "Edit" (headed "Edit")
        // lists "Yes" and "No". The red "×" on "No": once the row has gone
        // (it fades out, about half a second), no question (this block's
        // own recorder, armed here; control: the "Close" next asks, read
        // by the same recorder) and no "Confirm" window (the page's
        // windows still the form's and the item's, counted the same way
        // before the press). The window's "Close": the browser asks, "OK"
        // goes on, the window closes; reopened, "Yes" and "No" both list.
        // "No" removed again and "Cancel": the window closes with no
        // question (bounded by the window going); reopened, both still
        // list. Nothing is saved, so A22 and A23 are not in play.
        const windows = page.getByRole('dialog');
        const removalDialogs = recordBrowserDialogs(page);
        await forms.control(await forms.rowControls(forms.itemRow(question)), 'Edit').click();
        await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
        await expect(forms.responseOptionRows()).toHaveText(['Yes', 'No'], {useInnerText: true, timeout: 30_000});
        await expect(windows).toHaveCount(2);
        await forms.responseOptionRemove('No').click();
        await expect(forms.responseOptionRow('No')).toHaveCount(0, {timeout: 30_000});
        await expect(forms.responseOptionRows()).toHaveText(['Yes'], {useInnerText: true});
        await expect(windows).toHaveCount(2);
        expect(removalDialogs.messages).toEqual([]);
        await forms.closeItemWindow();
        expect(removalDialogs.messages).toEqual([UNSAVED_QUESTION]);
        expect(removalDialogs.types).toEqual(['confirm']);
        await expect(forms.itemRows()).toHaveCount(2);
        await forms.control(await forms.rowControls(forms.itemRow(question)), 'Edit').click();
        await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
        await expect(forms.responseOptionRows()).toHaveText(['Yes', 'No'], {useInnerText: true, timeout: 30_000});
        await forms.responseOptionRemove('No').click();
        await expect(forms.responseOptionRow('No')).toHaveCount(0, {timeout: 30_000});
        await expect(forms.responseOptionRows()).toHaveText(['Yes'], {useInnerText: true});
        await forms.cancelItemWindow();
        expect(removalDialogs.messages).toEqual([UNSAVED_QUESTION]);
        await expect(forms.itemRows()).toHaveCount(2);
        await forms.control(await forms.rowControls(forms.itemRow(question)), 'Edit').click();
        await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
        await expect(forms.responseOptionRows()).toHaveText(['Yes', 'No'], {useInnerText: true, timeout: 30_000});

        // An added option, a retyped one or a box, then "Close" (Rule 14a):
        // each time the browser asks, "OK" goes on and nothing is kept.
        /** @type {Array<() => Promise<void>>} */
        const changes = [
            () => forms.addResponseOption('Maybe'),
            () => forms.retypeResponseOption('No', 'Never'),
            () => forms.itemRequiredBox.uncheck(),
        ];
        for (const [i, change] of changes.entries()) {
            await change();
            await forms.closeItemWindow();
            expect(removalDialogs.messages).toEqual(Array(i + 2).fill(UNSAVED_QUESTION));
            await forms.control(await forms.rowControls(forms.itemRow(question)), 'Edit').click();
            await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
            await expect(forms.responseOptionRows()).toHaveText(['Yes', 'No'], {useInnerText: true, timeout: 30_000});
            await expect(forms.itemRequiredBox).toBeChecked();
        }
        removalDialogs.stop();

        // A removed option (Fields "Review Forms"; Rule 14), in the same
        // window: "Add Item" with "Maybe" fixed by Enter: three rows. Its
        // red "×": the row goes at once, with no question: no browser
        // question (the recorder, armed here; control: the item window's
        // "Close" below asks, read by the same recorder) and no "Confirm"
        // window (the page's windows still the form's and the item's,
        // counted the same way before the press). "Save": the window
        // closes with the notice (its fetch carries it). "Edit" again:
        // "Yes" and "No" only; "Cancel" closes the window. The item has no
        // answers, so A22 is not in play.
        const dialogs = recordBrowserDialogs(page);
        await forms.addResponseOption('Maybe');
        await expect(forms.responseOptionRows()).toHaveText(['Yes', 'No', 'Maybe'], {useInnerText: true});
        await expect(windows).toHaveCount(2);
        await forms.responseOptionRemove('Maybe').click();
        await expect(forms.responseOptionRow('Maybe')).toHaveCount(0, {timeout: 30_000});
        await expect(forms.responseOptionRows()).toHaveText(['Yes', 'No'], {useInnerText: true});
        await expect(windows).toHaveCount(2);
        await expect(forms.itemForm).toBeVisible();
        expect(dialogs.messages).toEqual([]);
        const optionNotices = forms.nextNoticeFetch();
        await forms.saveOpenItem();
        expect((await optionNotices).join(' ')).toContain(SAVED_NOTICE);
        await expect(forms.pageNotices().filter({hasText: SAVED_NOTICE}).first()).toBeVisible({timeout: 30_000});
        await expect(forms.itemRows()).toHaveCount(2);
        await forms.control(await forms.rowControls(forms.itemRow(question)), 'Edit').click();
        await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
        await expect(forms.responseOptionRows()).toHaveText(['Yes', 'No'], {useInnerText: true, timeout: 30_000});
        await forms.cancelItemWindow();
        expect(dialogs.messages).toEqual([]);
        await expect(forms.itemRows()).toHaveCount(2);

        // Edit an item: a third item's "Edit" window (headed "Edit") saves
        // the reworded question with the notice (its notice fetch carries
        // it: the positive control of the delete's no-notice read below).
        await forms.openCreateItem();
        await forms.saveItem({question: scratch, type: TEXTFIELD_TYPE});
        await expect(forms.itemRows()).toHaveCount(3);
        const scratchControls = await forms.rowControls(forms.itemRow(scratch));
        await forms.control(scratchControls, 'Edit').click();
        await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
        const editNotices = forms.nextNoticeFetch();
        await forms.saveItem({question: reworded});
        expect((await editNotices).join(' ')).toContain(SAVED_NOTICE);
        await expect(forms.pageNotices().filter({hasText: SAVED_NOTICE}).first()).toBeVisible({timeout: 30_000});
        await expect(forms.itemRows()).toHaveCount(3);
        await expect(forms.itemRows().nth(2)).toContainText(reworded);

        // Delete an item: "Delete" asks in the "Confirm" window, "OK" removes
        // the row with no page notice: the redraw's notice fetch carries
        // none and none shows (the edit's notice gone first, about five
        // seconds), and two items remain.
        await expect(forms.pageNotices()).toHaveCount(0, {timeout: 30_000});
        const confirmDelete = await forms.pressItemDelete(forms.itemRow(reworded));
        await expect(forms.confirmWindowHeading(ITEM_DELETE_CONFIRM)).toHaveText('Confirm');
        await expect(confirmDelete).toContainText(ITEM_DELETE_CONFIRM);
        const deleteNotices = forms.nextNoticeFetch();
        await forms.answerConfirm(ITEM_DELETE_CONFIRM, 'OK');
        expect(await deleteNotices).toEqual([]);
        await expect(forms.itemRow(scratch)).toHaveCount(0, {timeout: 30_000});
        await expect(forms.itemRows()).toHaveCount(2);
        await expect(forms.pageNotices()).toHaveCount(0);

        // Unsaved changes left, the item window (Rule 14a): "Draft question"
        // typed and "Cancel": the window closes with no question (bounded by
        // the window going; control: the "Close" below asks, read the same
        // way) and nothing is added. Typed again with "Single line text box"
        // chosen, then the window's "Close": the browser asks, "OK" goes on,
        // the window closes and "Form Items" still lists the two items.
        await forms.openCreateItem();
        await forms.fillItem({question: draft});
        await forms.cancelItemWindow();
        expect(dialogs.messages).toEqual([]);
        await expect(forms.itemRows()).toHaveCount(2);
        await expect(forms.itemRow(draft)).toHaveCount(0);
        await forms.openCreateItem();
        await forms.fillItem({question: draft, type: TEXTFIELD_TYPE});
        await forms.closeItemWindow();
        expect(dialogs.messages).toEqual([UNSAVED_QUESTION]);
        expect(dialogs.types).toEqual(['confirm']);
        await expect(forms.itemRow(question)).toBeVisible();
        await expect(forms.itemRow('Other remarks')).toBeVisible();
        await expect(forms.itemRows()).toHaveCount(2);
        await expect(forms.itemRow(draft)).toHaveCount(0);

        // Unsaved changes left, the form's window (Rules 13, 13a): "Title"
        // changed on "Review Form", then "Form Items": the same question,
        // "OK" goes on. The window's "Close", the recorder going on at any
        // question it raises (the repeat is register A19's, not asserted):
        // the window closes and the list still reads the saved title. The
        // row's "Edit" once: the window headed "Edit", its "Review Form"
        // tab: the saved title.
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title);
        await forms.titleInput.fill(`${title}, draft`);
        await forms.titleInput.blur();
        await forms.openWindowTab('Form Items');
        expect(dialogs.messages).toEqual([UNSAVED_QUESTION, UNSAVED_QUESTION]);
        expect(dialogs.types).toEqual(['confirm', 'confirm']);
        await forms.closeWindow();
        await expect(forms.row(title)).toHaveCount(1);
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        await reopenForm(page, forms, title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title);

        // "Cancel" and Escape on the form (Rules 13, 13a, 13c): "Title" changed
        // and "Cancel" (a link beside "Save"): the window closes with no
        // question (the recorder read once the window is gone; control: the
        // Escape below asks, read the same way), the list still reads the
        // saved title, and "Edit" once reopens it with the saved "Title".
        let asked = dialogs.messages.length;
        await forms.titleInput.fill(`${title}, draft`);
        await forms.titleInput.blur();
        await forms.formWindow().getByRole('link', {name: 'Cancel', exact: true}).click();
        await expect(forms.formFields).toBeHidden({timeout: 30_000});
        expect(dialogs.messages.slice(asked)).toEqual([]);
        await expect(forms.row(title)).toHaveCount(1);
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        await reopenForm(page, forms, title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title);
        // "Title" changed again, the focus on the window's heading (Escape
        // in a "Title" box does nothing, screen-notes), then Escape: the
        // browser asks, "OK" goes on, the window closes, the list still
        // reads the saved title, and "Edit" once reopens it with it.
        await forms.titleInput.fill(`${title}, draft`);
        await forms.windowHeading().click();
        asked = dialogs.messages.length;
        // lint-ok: escape Rule 13c claims the key; the form window is the top layer and its heading holds the focus
        await page.keyboard.press('Escape');
        await expect(forms.formFields).toBeHidden({timeout: 30_000});
        expect(dialogs.messages.slice(asked)).toEqual([UNSAVED_QUESTION]);
        expect(dialogs.types.slice(asked)).toEqual(['confirm']);
        await expect(forms.row(title)).toHaveCount(1);
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        await reopenForm(page, forms, title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title);

        // Escape in the "Title" box (Rule 13c): the cursor in the box, the
        // title unchanged, then changed: Escape asks nothing and the window
        // stays open with the box's value. Bounded by what follows in the
        // same window: the "Close" below asks once (the positive control,
        // read by the same recorder), so the two Escapes asked nothing, and
        // the window that "Close" acts on is still this one.
        asked = dialogs.messages.length;
        await forms.titleInput.click();
        await forms.titleInput.press('Escape');
        await expect(forms.windowHeading()).toHaveText('Edit');
        await expect(forms.formFields).toBeVisible();
        await expect(forms.titleInput).toHaveValue(title);
        await forms.titleInput.fill(`${title}, draft`);
        await forms.titleInput.press('Escape');
        await expect(forms.windowHeading()).toHaveText('Edit');
        await expect(forms.formFields).toBeVisible();
        await expect(forms.titleInput).toHaveValue(`${title}, draft`);
        expect(dialogs.messages.slice(asked)).toEqual([]);

        // The question declined (Rule 13a): the window's "Close" asks, the
        // question dismissed keeps the window open with the changed title.
        // "Cancel" then closes it with no question, the list still reads the
        // saved title, and "Edit" once reopens it with it.
        dialogs.answerNext('dismiss');
        await forms.formWindow().getByRole('button', {name: /^Close/}).first().click();
        await expect.poll(() => dialogs.messages.length, {timeout: 30_000}).toBe(asked + 1);
        expect(dialogs.messages.slice(asked)).toEqual([UNSAVED_QUESTION]);
        expect(dialogs.types.slice(asked)).toEqual(['confirm']);
        await expect(forms.windowHeading()).toHaveText('Edit');
        await expect(forms.formFields).toBeVisible();
        await expect(forms.titleInput).toHaveValue(`${title}, draft`);
        // The same at the window's "Preview Form" tab: declined, "Review
        // Form" stays the open tab with the changed title.
        asked = dialogs.messages.length;
        dialogs.answerNext('dismiss');
        await forms.windowTab('Preview Form').click();
        await expect.poll(() => dialogs.messages.length, {timeout: 30_000}).toBe(asked + 1);
        expect(dialogs.messages.slice(asked)).toEqual([UNSAVED_QUESTION]);
        await expect(forms.windowTab('Review Form')).toHaveAttribute('aria-selected', 'true');
        await expect(forms.windowTab('Preview Form')).toHaveAttribute('aria-selected', 'false');
        await expect(forms.titleInput).toHaveValue(`${title}, draft`);
        asked = dialogs.messages.length;
        await forms.formWindow().getByRole('link', {name: 'Cancel', exact: true}).click();
        await expect(forms.formFields).toBeHidden({timeout: 30_000});
        expect(dialogs.messages.slice(asked)).toEqual([]);
        await expect(forms.row(title)).toHaveCount(1);
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        await reopenForm(page, forms, title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title);

        // "Save" on the form (Rule 13): "Title" unchanged, "Save": the
        // window closes, the page shows the notice (its fetch carries it;
        // no notice is on screen before it, read gone above, so the one on
        // screen is this save's: pitfall 19), the list still reads the
        // saved title, and "Edit" once opens the window again.
        await expect(forms.pageNotices()).toHaveCount(0);
        const formNotices = forms.nextNoticeFetch();
        const formSaved = page.waitForResponse((r) => /\/update-review-form(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: 30_000});
        await forms.formSaveButton.click();
        expect((await formSaved).ok()).toBe(true);
        await expect(forms.formFields).toBeHidden({timeout: 30_000});
        expect((await formNotices).join(' ')).toContain(SAVED_NOTICE);
        await expect(forms.pageNotices().filter({hasText: SAVED_NOTICE}).first()).toBeVisible({timeout: 30_000});
        await expect(forms.row(title)).toHaveCount(1, {timeout: 30_000});
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        await reopenForm(page, forms, title);

        // "Preview Form": the title, the starred question with two radios,
        // the text box; then the window's "Close".
        await forms.openWindowTab('Preview Form');
        await expect(forms.previewForm).toBeVisible({timeout: 30_000});
        await expect(forms.previewForm.getByRole('heading', {name: title})).toBeVisible();
        await expect(forms.previewForm).toContainText(`${question}*`);
        await expect(forms.previewRadio('Yes')).toBeVisible();
        await expect(forms.previewRadio('No')).toBeVisible();
        await expect(forms.previewForm).toContainText('Other remarks');
        await expect(forms.previewForm.locator('textarea')).toHaveCount(1);
        await forms.closeWindow();

        // Reloading the page (Rule 13e): "Edit" once, "Review Form", "Title"
        // changed and not saved, the window's heading pressed; the reload
        // asks the browser's leave-page question, the recorder goes on, and
        // the list still reads the saved title.
        await reopenForm(page, forms, title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title);
        await forms.titleInput.fill(`${title}, draft`);
        await forms.windowHeading().click();
        await expect(forms.formFields).toBeVisible();
        asked = dialogs.messages.length;
        await settings.reloadAndOpen('Review Forms');
        expect(dialogs.types.slice(asked)).toEqual(['beforeunload']);
        await expect(forms.row(title)).toHaveCount(1, {timeout: 30_000});
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);

        // Leaving the page (Rule 13e): "Edit" once, "Review Form", "Title"
        // changed and not saved; with the window open, the address of
        // Settings › Website typed: the browser's leave-page question
        // (`beforeunload`, the recorder goes on) and the page is left for
        // Website Settings. "Review Forms" again: the list still reads the
        // saved title, "Edit" once reopens it with it, and "Cancel" closes
        // the window.
        await reopenForm(page, forms, title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title);
        await forms.titleInput.fill(`${title}, draft`);
        await forms.titleInput.blur();
        await expect(forms.formFields).toBeVisible();
        asked = dialogs.messages.length;
        await page.goto(settings.contextUrl(tag, '/management/settings/website'));
        expect(dialogs.types.slice(asked)).toEqual(['beforeunload']);
        await expect(page).toHaveURL(/\/management\/settings\/website/);
        await expect(page.getByRole('heading', {name: 'Website Settings'})).toBeVisible({timeout: 30_000});
        await settings.goto('Review Forms');
        await expect(forms.row(title)).toHaveCount(1, {timeout: 30_000});
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        await reopenForm(page, forms, title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title);
        asked = dialogs.messages.length;
        await forms.formWindow().getByRole('link', {name: 'Cancel', exact: true}).click();
        await expect(forms.formFields).toBeHidden({timeout: 30_000});
        expect(dialogs.messages.slice(asked)).toEqual([]);

        // Inactive: "Add Reviewer" has no "Review Form" list (control: the
        // same form's review type radios are there).
        let modal = await openRequestForm(page, tag, submissionId, spare.name);
        await expect(modal.locator('#regularReviewerForm input[name="reviewMethod"]').first()).toBeVisible();
        await expect(reviewFormSelect(modal)).toHaveCount(0);
        await closeRequestForm(modal);

        // Tick "Active" › "OK": the notice, and the list now offers the form.
        await settings.goto('Review Forms');
        await forms.activeBox(forms.row(title).first()).click();
        await forms.answerConfirm(ACTIVATE_FORM, 'OK');
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.activeBox(forms.row(title).first())).toBeChecked();
        modal = await openRequestForm(page, tag, submissionId, spare.name);
        await expect(reviewFormSelect(modal)).toBeVisible({timeout: 30_000});
        await expect(reviewFormSelect(modal).locator('option')).toHaveText([NONE_FORM, title]);
        await expect(reviewFormSelect(modal).locator('option:checked')).toHaveText(NONE_FORM);
    });

    test('S7: a form in use is frozen', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const title = 'Method check';
        const items = ['Is the method sound?', 'Other remarks'];
        // The Reviewer's open request and a second Reviewer's submitted
        // review carry the form; a spare for Add Reviewer. No item is
        // required: the seed refuses a submitted review on one that is.
        const {manager, reviewer, reviewers, spare, submissionId} = await seedJournal(ojsApi, tag, {
            reviewForms: [{
                title,
                elements: [
                    {question: items[0], type: 'radiobuttons', options: ['Yes', 'No']},
                    {question: items[1], type: 'textarea'},
                ],
            }],
            reviewers: [{status: 'accepted', reviewForm: title}, {status: 'completed', reviewForm: title}],
            spare: true,
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new ReviewSettingsPage(page, tag);
        const forms = settings.forms;
        await settings.goto('Review Forms');

        // In Review 1, Completed 1; "Copy" and "Preview" only.
        const row = forms.row(title).first();
        expect(await forms.rowCounts(row)).toEqual({inReview: 1, completed: 1});
        await expect(forms.activeBox(row)).toBeChecked();
        let controls = await forms.rowControls(row);
        await expect(forms.control(controls, 'Copy')).toBeVisible();
        await expect(forms.control(controls, 'Preview')).toBeVisible();
        await expect(forms.control(controls, 'Edit')).toHaveCount(0);
        await expect(forms.control(controls, 'Delete')).toHaveCount(0);

        // "Preview": the window headed "Preview" on "Preview Form", the other
        // two greyed; pressing them does nothing.
        await forms.control(controls, 'Preview').click();
        await expect(forms.windowHeading()).toHaveText('Preview', {timeout: 30_000});
        await expect(forms.windowTab('Preview Form')).toHaveAttribute('aria-selected', 'true', {timeout: 30_000});
        await expect(forms.windowTab('Review Form')).toHaveAttribute('aria-disabled', 'true');
        await expect(forms.windowTab('Form Items')).toHaveAttribute('aria-disabled', 'true');
        await forms.pressGreyedWindowTab('Review Form');
        await forms.pressGreyedWindowTab('Form Items');
        await expect(forms.windowTab('Preview Form')).toHaveAttribute('aria-selected', 'true');
        await expect(forms.previewForm).toContainText(items[0]);
        await forms.closeWindow();

        // "Copy" › "OK": a second, unticked row at the bottom with "Edit" and
        // "Delete", carrying the same items.
        controls = await forms.rowControls(forms.row(title).first());
        await forms.control(controls, 'Copy').click();
        await forms.answerConfirm(COPY_FORM, 'OK');
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.row(title)).toHaveCount(2, {timeout: 30_000});
        const copy = forms.rows().last();
        await expect(copy).toContainText(title);
        expect(await forms.rowCounts(copy)).toEqual({inReview: 0, completed: 0});
        await expect(forms.activeBox(copy)).not.toBeChecked();
        const copyControls = await forms.rowControls(copy);
        await expect(forms.control(copyControls, 'Edit')).toBeVisible();
        await expect(forms.control(copyControls, 'Delete')).toBeVisible();
        await forms.control(copyControls, 'Edit').click();
        await expect(forms.windowHeading()).toHaveText('Edit', {timeout: 30_000});
        await forms.openWindowTab('Form Items');
        await expect(forms.itemRows()).toHaveCount(2, {timeout: 30_000});
        await expect(forms.itemRows().nth(0)).toContainText(items[0]);
        await expect(forms.itemRows().nth(1)).toContainText(items[1]);
        await forms.closeWindow();

        // The open request's "Edit" window: "Method check" selected, not the
        // first entry; the completed request's window has no list at all
        // (control: its review type radios, read the same way, are there).
        const workflow = new WorkflowPage(page, tag);
        await workflow.gotoEditorial(submissionId);
        const openEdit = await openEditReview(page, workflow.panelRow('Reviewers', reviewers[0].name));
        await expect(reviewFormSelect(openEdit)).toBeVisible({timeout: 30_000});
        await expect(reviewFormSelect(openEdit).locator('option').first()).toHaveText(NONE_FORM);
        await expect(reviewFormSelect(openEdit).locator('option:checked')).toHaveText(title);
        await closeSideWindow(openEdit);
        const doneEdit = await openEditReview(page, workflow.panelRow('Reviewers', reviewers[1].name));
        await expect(reviewTypeRadio(doneEdit, ANONYMOUS_MODE)).toBeVisible();
        await expect(reviewFormSelect(doneEdit)).toHaveCount(0);
        await closeSideWindow(doneEdit);

        // Deactivate while carried: the question, "OK", the notice, the tick
        // gone (the scenario's own sentence; A2 is asserted neither way).
        await settings.goto('Review Forms');
        await forms.activeBox(forms.row(title).first()).click();
        await forms.answerConfirm(DEACTIVATE_FORM, 'OK');
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.activeBox(forms.row(title).first())).not.toBeChecked();

        // The completed request after the deactivation: its "Edit" window
        // saved with "OK", the first row still reads "Completed" 1.
        await workflow.gotoEditorial(submissionId);
        await saveEditReview(page, await openEditReview(page, workflow.panelRow('Reviewers', reviewers[1].name)));
        await settings.goto('Review Forms');
        await expect(forms.row(title)).toHaveCount(2, {timeout: 30_000});
        expect(await forms.rowCounts(forms.row(title).first())).toEqual({inReview: 1, completed: 1});

        // The Reviewer's step 3 still shows the form instead of the two boxes.
        const reviewerPage = await (await asUser(reviewer)).newPage();
        const wizard = new ReviewWizardPage(reviewerPage, tag);
        await wizard.goto(submissionId);
        await walkToStep3(wizard);
        await expect(wizard.step3Form.getByRole('heading', {name: title})).toBeVisible({timeout: 30_000});
        await expect(wizard.formRadio('Yes')).toBeVisible();
        await expect(wizard.formRadio('No')).toBeVisible();
        await expect(wizard.step3Form).toContainText(items[1]);
        await expect(freeTextBoxes(reviewerPage)).toHaveCount(0);

        // Control: "Add Reviewer" now has no "Review Form" list, the copy
        // being inactive (the review type radios are there).
        const modal = await openRequestForm(page, tag, submissionId, spare.name);
        await expect(modal.locator('#regularReviewerForm input[name="reviewMethod"]').first()).toBeVisible();
        await expect(reviewFormSelect(modal)).toHaveCount(0);
    });

    test('S8: deactivate and delete an unused form', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s8', testInfo);
        const title = 'Style check';
        const {manager, spare, submissionId} = await seedJournal(ojsApi, tag, {
            reviewForms: [{title, active: true, elements: [{question: 'Is the style consistent?', type: 'textarea'}]}],
            spare: true,
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new ReviewSettingsPage(page, tag);
        const forms = settings.forms;

        // Control for the absence below: while the form is active the list is
        // offered, "Style check" under "None / Free Form Review".
        let modal = await openRequestForm(page, tag, submissionId, spare.name);
        await expect(reviewFormSelect(modal)).toBeVisible({timeout: 30_000});
        await expect(reviewFormSelect(modal).locator('option')).toHaveText([NONE_FORM, title]);
        await closeRequestForm(modal);

        // Untick "Active": the deactivation question, "OK", the notice, the tick gone.
        await settings.goto('Review Forms');
        const row = forms.row(title).first();
        await expect(forms.activeBox(row)).toBeChecked();
        await forms.activeBox(row).click();
        await expect(forms.confirmWindow(DEACTIVATE_FORM)).toBeVisible({timeout: 30_000});
        await forms.answerConfirm(DEACTIVATE_FORM, 'OK');
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.activeBox(forms.row(title).first())).not.toBeChecked();

        // With no other active form, "Add Reviewer" has no "Review Form" list.
        modal = await openRequestForm(page, tag, submissionId, spare.name);
        await expect(modal.locator('#regularReviewerForm input[name="reviewMethod"]').first()).toBeVisible();
        await expect(reviewFormSelect(modal)).toHaveCount(0);
        await closeRequestForm(modal);

        // "Delete" › "OK": the row is gone.
        await settings.goto('Review Forms');
        const controls = await forms.rowControls(forms.row(title).first());
        await forms.control(controls, 'Delete').click();
        await forms.answerConfirm(DELETE_FORM, 'OK');
        await expect(forms.row(title)).toHaveCount(0, {timeout: 30_000});
        await expect(forms.noItems).toBeVisible({timeout: 30_000});
    });

    test('S9: the recommendations are a fixed list', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const {manager, reviewer, submissionId} = await seedJournal(ojsApi, tag, {reviewers: [{status: 'accepted'}]});

        // The Journal Manager's three side tabs, and nothing on them.
        const page = await (await asUser(manager)).newPage();
        const settings = new ReviewSettingsPage(page, tag);
        await settings.goto('Setup');
        await expectNoRecommendationSetting(settings);

        // Control: the Reviewer's step 3 offers the six, in this order.
        const reviewerPage = await (await asUser(reviewer)).newPage();
        const wizard = new ReviewWizardPage(reviewerPage, tag);
        await wizard.goto(submissionId);
        await walkToStep3(wizard);
        await expect(wizard.recommendationSelect).toBeVisible({timeout: 30_000});
        await expect(wizard.recommendationSelect.locator('option')).toHaveText(['Choose One', ...RECOMMENDATIONS]);
    });

    test('S10: a recommendation a review carries has no setting either', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const {manager, reviewerName, submissionId} = await seedJournal(ojsApi, tag, {
            reviewers: [{status: 'completed', recommendation: 'accept'}],
        });

        // The Site Administrator's three side tabs, and nothing on them.
        const adminPage = await (await asUser('admin')).newPage();
        const settings = new ReviewSettingsPage(adminPage, tag);
        await settings.goto('Setup');
        await expectNoRecommendationSetting(settings);

        // Control: the Journal Manager's "Read Review": "Recommendation" is
        // preset to the Reviewer's and offers the six; "Cancel".
        const page = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(page, tag);
        await workflow.gotoEditorial(submissionId);
        const review = await new ReadReviewWindow(page).openFromRow(workflow.panelRow('Reviewers', reviewerName));
        await review.expectRecommendation('Accept Submission');
        await expect(review.recommendationSelect().locator('option')).toHaveText(['Choose One', ...RECOMMENDATIONS]);
        await review.cancel();
    });

    test('S12: the other roles are refused the screen', async ({asUser}) => {
        test.slow();
        const settingsUrl = `/index.php/${JOURNAL}/management/settings/workflow`;
        const roles = [
            {username: 'sectioneditor.ana', landing: `/index.php/${JOURNAL}/dashboard/editorial`},
            {username: 'assistant.rita', landing: `/index.php/${JOURNAL}/dashboard/editorial`},
            {username: 'reviewer.julia', landing: `/index.php/${JOURNAL}/dashboard/reviewAssignments`},
            {username: 'author.alex', landing: `/index.php/${JOURNAL}/dashboard/mySubmissions`},
        ];
        for (const {username, landing} of roles) {
            const page = await (await asUser(username)).newPage();
            // The sidebar has no "Settings" group (control: the same sidebar's
            // own groups are there, read the same way).
            await page.goto(landing);
            const nav = siteNav(page);
            await expect(nav).toBeVisible({timeout: 30_000});
            await expect(nav.getByRole('button').first()).toBeVisible();
            await expect(nav.getByRole('button', {name: 'Settings', exact: true})).toHaveCount(0);
            // The typed address lands on the refusal.
            await page.goto(settingsUrl);
            await expect(page.getByText(ACCESS_DENIED, {exact: true})).toBeVisible({timeout: 30_000});
            await expect(page.getByRole('heading', {name: 'Workflow Settings'})).toHaveCount(0);
            await page.close();
        }

        // Control: the Journal Manager's collapsed "Settings" group lists
        // "Workflow", which leads to the page with its "Review" tab.
        const page = await (await asUser('manager.maya')).newPage();
        await page.goto(`/index.php/${JOURNAL}/dashboard/editorial`);
        const nav = siteNav(page);
        const settingsGroup = nav.getByRole('button', {name: 'Settings', exact: true});
        await expect(settingsGroup).toBeVisible({timeout: 30_000});
        await expect(nav.getByRole('link', {name: 'Workflow', exact: true})).toHaveCount(0);
        await settingsGroup.click();
        const workflowLink = nav.getByRole('link', {name: 'Workflow', exact: true});
        await expect(workflowLink).toBeVisible({timeout: 30_000});
        await workflowLink.click();
        const settings = new ReviewSettingsPage(page, JOURNAL);
        await expect(settings.heading).toBeVisible({timeout: 30_000});
        await expect(settings.reviewTab).toBeVisible();
        await expect(page.getByText(ACCESS_DENIED, {exact: true})).toHaveCount(0);
    });

    test('S13: a submitted review on a form with an item kept from the author', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s13', testInfo);
        const title = 'Method check';
        const question = 'Is the method sound?';
        const remark = 'The sample is small.';
        const {manager, reviewer, reviewerName, submissionId} = await seedJournal(ojsApi, tag, {
            review: {numReviewsPerSubmission: 1},
            reviewForms: [{
                title,
                elements: [
                    {question, type: 'radiobuttons', options: ['Yes', 'No']},
                    {question: 'Other remarks', type: 'textarea', included: false},
                ],
            }],
            reviewers: [{status: 'accepted', reviewForm: title}],
        });

        // The form's row before the review: 1 / 0.
        const page = await (await asUser(manager)).newPage();
        const settings = new ReviewSettingsPage(page, tag);
        const forms = settings.forms;
        await settings.goto('Review Forms');
        expect(await forms.rowCounts(forms.row(title).first())).toEqual({inReview: 1, completed: 0});

        // The Reviewer's step 3: the form instead of the two boxes; answered
        // and submitted through the wizard's own confirmation.
        const reviewerPage = await (await asUser(reviewer)).newPage();
        const wizard = new ReviewWizardPage(reviewerPage, tag);
        await wizard.goto(submissionId);
        await walkToStep3(wizard);
        await expect(wizard.step3Form.getByRole('heading', {name: title})).toBeVisible({timeout: 30_000});
        await expect(wizard.step3Form).toContainText(question);
        await expect(wizard.formRadio('Yes')).toBeVisible();
        await expect(wizard.formRadio('No')).toBeVisible();
        await expect(wizard.step3Form).toContainText('Other remarks');
        const remarksBox = wizard.step3Form.locator('textarea[name^="reviewFormResponses"]');
        await expect(remarksBox).toBeVisible();
        await expect(freeTextBoxes(reviewerPage)).toHaveCount(0);
        await wizard.formRadio('Yes').check();
        await remarksBox.fill(remark);
        await wizard.chooseRecommendation('Accept Submission');
        await wizard.submitReview();
        await wizard.expectCompleted();

        // The form's row after the review: 0 / 1.
        await settings.goto('Review Forms');
        expect(await forms.rowCounts(forms.row(title).first())).toEqual({inReview: 0, completed: 1});

        // The round status opens with the minimum line; control: with the
        // review submitted but not confirmed, the line under it is not the
        // confirmed sentence.
        const workflow = new WorkflowPage(page, tag);
        await workflow.gotoEditorial(submissionId);
        const lines = workflow.statusLines('Round 1 Status');
        await expect(lines.first()).toHaveText(MINIMUM_LINE, {timeout: 30_000});
        await expect(lines).toHaveCount(2);
        await expect(workflow.statusBox('Round 1 Status')).not.toContainText(CONFIRMED_LINE);

        // "Read Review": both items with their answers, whatever the item's box.
        const row = workflow.panelRow('Reviewers', reviewerName);
        await expect(statusCell(row)).toContainText('Review Submitted');
        const review = await new ReadReviewWindow(page).openFromRow(row);
        await expect(review.question(question).getByRole('radio', {name: 'Yes', exact: true})).toBeChecked();
        await expect(review.question(question).getByRole('radio', {name: 'No', exact: true})).not.toBeChecked();
        await expect(review.answerBox('Other remarks')).toHaveValue(remark);

        // "Confirm": the row reads "Complete", the first line stays and the
        // one under it reads the confirmed sentence.
        await review.confirm();
        await expect(statusCell(row)).toContainText('Complete', {timeout: 30_000});
        await expect(workflow.statusLines('Round 1 Status')).toHaveText([MINIMUM_LINE, CONFIRMED_LINE], {timeout: 30_000});
    });

    test('S14: deciding below the minimum of confirmed reviews', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s14', testInfo);
        const minimum = 'Minimum number of confirmed reviews required: 2.';
        const {manager, reviewers, submissionId} = await seedJournal(ojsApi, tag, {
            review: {numReviewsPerSubmission: 2},
            reviewers: [{status: 'completed'}, {status: 'declined'}, null, null, null],
        });
        const confirmed = (i) => ({username: reviewers[i].username, status: 'completed', confirmed: true});
        const second = await seedInReview(ojsApi, tag, {
            title: `Second round ${tag}`,
            reviewRounds: [
                {reviewers: [{username: reviewers[2].username, status: 'completed'}]},
                {reviewers: [confirmed(3), confirmed(4)]},
            ],
        });

        // The first review confirmed: the minimum line and a line under it
        // before, the row "Complete" and the first line alone after.
        const page = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(page, tag);
        await workflow.gotoEditorial(submissionId);
        const lines = workflow.statusLines('Round 1 Status');
        await expect(lines.first()).toHaveText(minimum, {timeout: 30_000});
        await expect(lines).toHaveCount(2);
        const row = workflow.panelRow('Reviewers', reviewers[0].name);
        const review = await new ReadReviewWindow(page).openFromRow(row);
        await review.confirm();
        await expect(statusCell(row)).toContainText('Complete', {timeout: 30_000});
        await expect(lines).toHaveText([minimum], {timeout: 30_000});

        // The question, left: "Cancel" keeps the submission on screen and
        // the round status as before, for each of the three decisions.
        for (const label of ['Request Revisions', 'Accept Submission', 'Create New Review Round']) {
            const question = await workflow.pressExpectingMinimumDialog(label);
            await expect(question).toContainText('The minimum number of confirmed reviews has not been met. Do you still want to proceed with this editorial decision?');
            await workflow.answerMinimumDialog('Cancel');
            await workflow.expectPageTitle('Review (Round 1)');
            await expect(lines).toHaveText([minimum]);
            await expect(workflow.requestRevisionsWindow()).toHaveCount(0);
        }

        // "Decline Submission": no question, the decision's own page opens
        // at once (its heading bounds the absence); left unrecorded.
        await workflow.decisionButton('Decline Submission').click();
        const decision = new DecisionPage(page);
        await decision.expectOpen('Decline Submission');
        await expect(workflow.minimumReviewsDialog()).toHaveCount(0);
        await workflow.gotoEditorial(submissionId);

        // The declined request confirmed: the row and the lone line stay.
        const declinedRow = workflow.panelRow('Reviewers', reviewers[1].name);
        const declined = await new ReadReviewWindow(page).openFromMenu(declinedRow);
        await declined.confirm();
        await expect(statusCell(declinedRow)).toContainText('Request Declined');
        await expect(lines).toHaveText([minimum]);
        await workflow.gotoEditorial(submissionId);
        await expect(statusCell(declinedRow)).toContainText('Request Declined', {timeout: 30_000});
        await expect(lines).toHaveText([minimum]);

        // The question, passed: "Yes, Continue" opens the choice "Require
        // New Review Round"; revisions without a new round are recorded.
        await workflow.pressExpectingMinimumDialog('Request Revisions');
        await workflow.answerMinimumDialog('Yes, Continue');
        const choice = workflow.requestRevisionsWindow();
        await expect(choice).toContainText('Require New Review Round', {timeout: 30_000});
        await expect(workflow.revisionOption(choice, NO_NEW_ROUND)).toBeChecked();
        await workflow.pressNext(choice);
        await decision.expectOpen('Request Revisions');
        await decision.completeAll();
        await expect(lines).toHaveText([minimum, 'Revisions have been requested.'], {timeout: 30_000});

        // An earlier round of the second submission: its own sentence and
        // no minimum line.
        await workflow.gotoEditorial(second);
        await workflow.selectRound(1);
        await expect(workflow.statusLines('Status')).toHaveText(['The submission has been advanced to the next round of review'], {timeout: 30_000});

        // Control: in "Review Round 2" the minimum is met: "Request
        // Revisions" opens the choice at once, without the question.
        await workflow.selectRound(2);
        await expect(workflow.statusLines('Round 2 Status').first()).toHaveText(minimum, {timeout: 30_000});
        const atOnce = await workflow.openRequestRevisionsWindow();
        await expect(atOnce).toContainText('Require New Review Round');
        await expect(workflow.minimumReviewsDialog()).toHaveCount(0);
    });

    test('S15: automatic reminders before a due date', async ({asUser, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s15', testInfo);
        const quietTag = `${tag}q`;
        const contactEmail = `${tag}contact@mail.test`;
        const deadlines = {numWeeksPerResponse: 1, numWeeksPerReview: 1};
        // The first submission's three Reviewers; the fourth and the fifth
        // have their requests on the second and the third submission.
        const {manager, reviewers, submissionId} = await seedJournal(ojsApi, tag, {
            context: {contactName: `Contact ${tag}`, contactEmail},
            review: {
                ...deadlines,
                reviewerAccessKeysEnabled: true,
                numDaysBeforeReviewResponseReminderDue: 14,
                numDaysBeforeReviewSubmitReminderDue: 14,
            },
            reviewers: [{status: 'invited'}, {status: 'accepted'}, {status: 'declined'}, null, null],
        });
        const [first, accepted, declined, revised, earlier] = reviewers;
        await seedInReview(ojsApi, tag, {
            title: `Revised ${tag}`,
            decisions: ['sendExternalReview', 'requestRevisions'],
            reviewRounds: [{reviewers: [{username: revised.username, status: 'invited'}]}],
        });
        await seedInReview(ojsApi, tag, {
            title: `Second round ${tag}`,
            reviewRounds: [{reviewers: [{username: earlier.username, status: 'invited'}]}, {reviewers: []}],
        });
        // The second journal: the same deadlines, every slider at its default.
        const quiet = await seedJournal(ojsApi, quietTag, {review: deadlines, reviewers: [{status: 'invited'}]});

        // The daily task, for the test's own two journals.
        const runDaily = async () => {
            await ojsApi.runTask({task: 'reviewReminder', context: tag});
            await ojsApi.runTask({task: 'reviewReminder', context: quietTag});
        };
        await runDaily();

        // The unanswered request: one reminder, from the principal contact;
        // its review link opens the request in a signed-out browser.
        const reminder = await pkpMail.find({to: mailOf(first.username), subject: RESPONSE_REMINDER});
        expect(reminder.From.Address).toBe(contactEmail);
        expect(await pkpMail.count({to: mailOf(first.username)})).toBe(1);
        const html = (await pkpMail.fullMessage(reminder.ID)).HTML;
        const link = [...html.matchAll(/href=["']([^"']+)["']/g)]
            .map((m) => m[1].replace(/&amp;/g, '&'))
            .find((href) => /\/(invitation\/accept|reviewer\/submission)/.test(href));
        expect(link, "the reminder's review link").toBeTruthy();
        const signedOut = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
        try {
            const linkPage = await signedOut.newPage();
            await linkPage.goto(link);
            await linkPage.waitForURL(/\/reviewer\/submission/, {waitUntil: 'commit'});
            const wizard = new ReviewWizardPage(linkPage, tag);
            await wizard.expectOpen(`Submission ${tag}`);
            await wizard.expectStep(1);
        } finally {
            await signedOut.close();
        }

        // The accepted request, and the one after "Request Revisions".
        await pkpMail.find({to: mailOf(accepted.username), subject: REVIEW_REMINDER});
        expect(await pkpMail.count({to: mailOf(accepted.username)})).toBe(1);
        await pkpMail.find({to: mailOf(revised.username), subject: RESPONSE_REMINDER});
        expect(await pkpMail.count({to: mailOf(revised.username)})).toBe(1);

        // The editor's screens: the "Activity Log" lists the first's and the
        // second's reminder and not the third's; the row's "History" lists
        // "Reminder".
        const page = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(page, tag);
        await workflow.gotoEditorial(submissionId);
        const log = new ActivityLogWindow(page, workflow.frame);
        await log.open();
        const events = (await log.historyLines()).map((line) => line.event);
        const reminded = (name) => `An automatic reminder email was sent to to ${name} regarding their review assignment`;
        for (const {name} of [first, accepted]) {
            expect(events.filter((event) => event.includes(reminded(name))), name).toHaveLength(1);
        }
        expect(events.filter((event) => event.includes('An automatic reminder email was sent'))).toHaveLength(2);
        expect(events.filter((event) => event.includes(reminded(declined.name)))).toEqual([]);
        await log.close();
        await pastSideModalCloseWindow(page);
        const history = await openReviewHistory(page, workflow.panelRow('Reviewers', first.name));
        expect((await historyLines(history)).filter((line) => line.endsWith('Reminder'))).toHaveLength(1);

        // A second run: nothing further reaches the three, and (control)
        // after both runs the third, fifth and sixth have no email at all:
        // the task has sent what it sends before it answers, and the first
        // run's emails were read above in the same way.
        await runDaily();
        for (const {username} of [first, accepted, revised]) {
            expect(await pkpMail.count({to: mailOf(username)}), username).toBe(1);
        }
        for (const username of [declined.username, earlier.username, quiet.reviewer]) {
            await pkpMail.expectNone({to: mailOf(username), afterControl: {to: mailOf(first.username), subject: RESPONSE_REMINDER}});
        }
    });

    test('S16: guidance in two languages', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s16', testInfo);
        const {manager, reviewer, submissionId} = await seedJournal(ojsApi, tag, {
            context: TWO_LANGUAGES,
            reviewers: [{status: 'accepted'}],
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new ReviewSettingsPage(page, tag);
        const guidance = settings.guidance;
        const fr = {locale: 'fr_CA'};
        await settings.goto('Reviewer Guidance');

        // The switch: "French" beside "English", each box once, "0/2";
        // pressed, a box headed "French" right of each; pressed again, gone.
        await expect(guidance.languages()).toHaveText(['French', 'English']);
        await expect(guidance.richBoxes()).toHaveCount(GUIDANCE_BOXES.length, {timeout: 30_000});
        await guidance.expectLanguagesCompleted('reviewGuidelines', '0/2 languages completed');
        await guidance.showLanguage('French', 'fr_CA');
        await expect(guidance.richBoxes()).toHaveCount(2 * GUIDANCE_BOXES.length);
        for (const setting of GUIDANCE_BOXES) {
            await expect(guidance.richHeading(setting, 'fr_CA')).toContainText('French');
            await expect.poll(() => guidance.twinIsRightOf(setting, 'fr_CA'), {message: `${setting}: the French box is on the right`}).toBe(true);
        }
        await guidance.showLanguage('French', 'fr_CA', false);
        await expect(guidance.richBoxes()).toHaveCount(GUIDANCE_BOXES.length);

        // One language each, saved: "1/2" under either.
        await guidance.showLanguage('French', 'fr_CA');
        await guidance.typeInto('reviewGuidelines', GUIDELINES_FR, fr);
        await guidance.typeInto('competingInterests', POLICY);
        await guidance.save();
        await guidance.expectLanguagesCompleted('reviewGuidelines', '1/2 languages completed');
        await guidance.expectLanguagesCompleted('competingInterests', '1/2 languages completed');

        // The Reviewer's screens in French: step 1's window reads the
        // policy in the main language, step 2 the French guidelines.
        const reviewerPage = await (await asUser(reviewer)).newPage();
        const french = new ReviewWizardPage(reviewerPage, `${tag}/fr_CA`);
        const english = new ReviewWizardPage(reviewerPage, `${tag}/en`);
        const step2 = reviewerPage.locator('#reviewStep2Form');
        await reviewerPage.goto(french.url(submissionId));
        await french.expectStep(1);
        await reviewerPage.locator('#reviewStep1Form .pkp_linkaction_viewCompetingInterestGuidelines').click();
        const policyWindow = reviewerPage.getByRole('dialog').filter({hasText: POLICY});
        await expect(policyWindow).toBeVisible({timeout: 30_000});
        await french.closeDialog(policyWindow);
        await french.continueFrom(1);
        await expect(step2).toContainText(GUIDELINES_FR);

        // In English: the only language filled.
        const readStep2 = async (wizard) => {
            await reviewerPage.goto(wizard.url(submissionId, 2));
            await wizard.expectStep(2);
        };
        await readStep2(english);
        await expect(step2).toContainText('Reviewer Guidelines');
        await expect(step2).toContainText(GUIDELINES_FR);

        // Both languages: the English text typed and saved; after a reload
        // the two boxes hold the two texts, "2/2".
        await guidance.typeInto('reviewGuidelines', GUIDELINES);
        await guidance.save();
        await settings.reloadAndOpen('Reviewer Guidance');
        await guidance.showLanguage('French', 'fr_CA');
        await guidance.expectText('reviewGuidelines', GUIDELINES);
        await guidance.expectText('reviewGuidelines', GUIDELINES_FR, fr);
        await guidance.expectLanguagesCompleted('reviewGuidelines', '2/2 languages completed');

        // The Reviewer now reads each language's own text.
        await readStep2(english);
        await expect(step2).toContainText(GUIDELINES);
        await expect(step2).not.toContainText(GUIDELINES_FR);
        await readStep2(french);
        await expect(step2).toContainText(GUIDELINES_FR);
        await expect(step2).not.toContainText(GUIDELINES);

        // Control: the seeded journal has one form language: no "French" at
        // the top, every box once.
        const seededPage = await (await asUser('manager.maya')).newPage();
        const seeded = new ReviewSettingsPage(seededPage, JOURNAL);
        await seeded.goto('Reviewer Guidance');
        await expect(seeded.guidance.richBoxes()).toHaveCount(GUIDANCE_BOXES.length, {timeout: 30_000});
        await expect(seeded.guidance.languages()).toHaveCount(0);
        await expect(seeded.guidance.form.getByRole('button', {name: 'French', exact: true})).toHaveCount(0);
    });

    test('S17: a review form in two languages', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s17', testInfo);
        const {manager, reviewer, submissionId} = await seedJournal(ojsApi, tag, {
            context: TWO_LANGUAGES,
            reviewForms: [{
                title: {en: 'Method check', fr_CA: 'Grille de méthode'},
                elements: [
                    {
                        question: {en: 'Is the method sound?', fr_CA: 'La méthode est-elle solide ?'},
                        type: 'radiobuttons',
                        options: {en: ['Yes', 'No'], fr_CA: ['Oui', 'Non']},
                    },
                    {question: {en: 'Other remarks'}, type: 'textarea'},
                ],
            }],
            reviewers: [{status: 'accepted', reviewForm: 'Method check'}],
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new ReviewSettingsPage(page, tag);
        const forms = settings.forms;
        await settings.goto('Review Forms');

        // The French box: the caret in "Title" opens it under the box, a
        // grey "French" inside; both filled and saved.
        await forms.openCreateForm();
        const titleTwin = forms.titleTwin('fr_CA');
        await expect(titleTwin).toBeHidden();
        await forms.titleInput.click();
        await expect(titleTwin).toBeVisible();
        await expect(titleTwin).toHaveAttribute('placeholder', 'French');
        await expect(titleTwin).toHaveValue('');
        await expect.poll(() => standsUnder(forms.titleInput, titleTwin), {message: 'the French box is under "Title"'}).toBe(true);
        await forms.titleInput.fill('Style check');
        await titleTwin.fill('Grille de style');
        await forms.windowHeading().click();
        await expect(titleTwin).toBeHidden({timeout: 30_000});
        const formNotices = forms.nextNoticeFetch();
        await forms.saveOpenForm('Style check');
        expect((await formNotices).join(' ')).toContain(SAVED_NOTICE);
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.row('Style check')).toHaveCount(1);

        // A new item: the caret in "Item" opens a box under it, "French"
        // above; both filled.
        await reopenForm(page, forms, 'Style check');
        await forms.openWindowTab('Form Items');
        await forms.openCreateItem();
        await forms.awaitItemWindowReady();
        const itemTwin = forms.itemQuestionFrame('fr_CA');
        await expect(itemTwin).toBeHidden();
        await forms.typeItemQuestion('Is the style clear?', 'en');
        await expect(itemTwin).toBeVisible({timeout: 30_000});
        await expect(forms.itemQuestionTwinLabel('fr_CA')).toHaveText('French');
        await expect.poll(() => standsUnder(forms.itemQuestionFrame('en'), itemTwin), {message: 'the French box is under "Item"'}).toBe(true);
        await forms.typeItemQuestion('Le style est-il clair ?', 'fr_CA');
        await forms.itemWindowHeading().click();
        await expect(itemTwin).toBeHidden({timeout: 30_000});
        await forms.itemTypeSelect.selectOption({label: RADIO_TYPE});

        // A new "Response Options" row has one box; fixed with Enter and its
        // text pressed, a French box opens under the row's box.
        await forms.startResponseOption();
        await expect(forms.openOptionBox('en')).toHaveCount(1);
        await expect(forms.openOptionBox('fr_CA')).toHaveCount(0);
        await forms.openOptionBox('en').fill('Clear');
        await forms.openOptionBox('en').press('Enter');
        await expect(forms.responseOptionRows()).toHaveText(['Clear'], {useInnerText: true, timeout: 30_000});
        await forms.openResponseOption('Clear');
        await expect(forms.openOptionBox('fr_CA')).toBeVisible({timeout: 30_000});
        await expect.poll(() => standsUnder(forms.openOptionBox('en'), forms.openOptionBox('fr_CA')), {message: "the French box is under the row's"}).toBe(true);
        await forms.openOptionBox('fr_CA').fill('Clair');
        await forms.openOptionBox('fr_CA').press('Enter');
        await expect(forms.openOptionBox('fr_CA')).toHaveCount(0, {timeout: 30_000});
        const itemNotices = forms.nextNoticeFetch();
        await forms.saveOpenItem();
        expect((await itemNotices).join(' ')).toContain(SAVED_NOTICE);
        await expect(forms.itemRow('Is the style clear?')).toBeVisible({timeout: 30_000});

        // The Reviewer's step 3 in French: the French title, question and
        // options, and the main language's text where there is no French.
        const reviewerPage = await (await asUser(reviewer)).newPage();
        const french = new ReviewWizardPage(reviewerPage, `${tag}/fr_CA`);
        await reviewerPage.goto(french.url(submissionId));
        await french.continueFrom(1);
        await french.continueFrom(2);
        const remarks = french.step3Form.locator('textarea[name^="reviewFormResponses"]');
        await expect(french.step3Form.getByRole('heading', {name: 'Grille de méthode', exact: true})).toBeVisible({timeout: 30_000});
        await expect(french.step3Form).toContainText('La méthode est-elle solide ?');
        await expect(french.step3Form.getByRole('radio')).toHaveCount(2);
        await expect(french.formRadio('Oui')).toBeVisible();
        await expect(french.formRadio('Non')).toBeVisible();
        await expect(french.step3Form).toContainText('Other remarks');
        await expect(remarks).toBeVisible();
        await expect(french.step3Form).not.toContainText('Is the method sound?');

        // And in English.
        const english = new ReviewWizardPage(reviewerPage, `${tag}/en`);
        await english.goto(submissionId, {step: 3});
        await english.expectStep(3);
        await expect(english.step3Form.getByRole('heading', {name: 'Method check', exact: true})).toBeVisible({timeout: 30_000});
        await expect(english.step3Form).toContainText('Is the method sound?');
        await expect(english.step3Form.getByRole('radio')).toHaveCount(2);
        await expect(english.formRadio('Yes')).toBeVisible();
        await expect(english.formRadio('No')).toBeVisible();
        await expect(english.step3Form).toContainText('Other remarks');
        await expect(remarks).toBeVisible();

        // Control: the seeded journal has one form language: the caret in
        // "Title" opens no second box; "Cancel".
        const seededPage = await (await asUser('manager.maya')).newPage();
        const seeded = new ReviewSettingsPage(seededPage, JOURNAL);
        await seeded.goto('Review Forms');
        await seeded.forms.openCreateForm();
        await seeded.forms.titleInput.click();
        await expect(seeded.forms.titleInput).toBeFocused();
        await expect(seeded.forms.formFields.locator('input[name^="title["]')).toHaveCount(1);
        await expect(seeded.forms.titleTwin('fr_CA')).toHaveCount(0);
        await seeded.forms.cancelForm();
    });
});
