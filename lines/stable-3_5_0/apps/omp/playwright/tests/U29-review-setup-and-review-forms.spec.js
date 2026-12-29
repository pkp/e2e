// @ts-check
/**
 * @file playwright/tests/U29-review-setup-and-review-forms.spec.js
 *
 * Review setup & review forms — OMP suite of `stable-3_5_0`, one test per
 * canonical scenario the spec runs on a press (S1–S8 and S12–S17; S9 and
 * S10 are the journal's fixed recommendation list, S11 the preprint
 * server's), in the press's own context: Press Manager, monograph, External
 * Review (the monograph is seeded there through `skipInternalReview`), the
 * two guideline boxes and a wizard step 3 with no "Recommendation" list.
 * Spec: docs/specs/U29-review-setup-and-review-forms.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A1 🐞, A2 ❓, A3 ❓, A4 ❓, A5 🐞, A8 ❓, A9 🐞, A16 🐞, A17 🐞, A19 🐞,
 *   A20 ❓, A21 🐞, A22 🐞, A23 🐞, A24 🐞, A25 🐞, A26 🐞, A27 ❓, A28 🐞,
 *   A29 ❓, A30 🐞, A31 🐞, A32 🐞, OMP3 🐞.
 *
 * Seeding: scenario endpoints only. All but S12 run on their own scratch
 * press (`POST scenarios/context`, install defaults unless a `review` /
 * `reviewForms[]` / `context` key names the configured end) with throwaway
 * users whose addresses carry app + test (revu29s1ompw0…@mail.test) and
 * their own seeded monographs; S12 and the controls of S16 and S17 read the
 * seeded press with the ready accounts and save nothing there.
 * publicknowledge and the 18 seeded users are never changed (A1, A7). The
 * reviewer side runs in its own authenticated context (`asUser`), never a
 * sign-out. Every absence is a settled read paired with a positive control
 * taken the same way (the same window's other control, the same tab strip's
 * other tabs); S1's mailbox silence is bounded by a request email the test
 * itself sends to a spare reviewer (A8). No hard-coded waits (A5).
 */
const {test, expect} = require('../support/fixtures.js');
const {
    STATUS,
    REVISIONS_OPTIONS,
    DecisionWorkflow,
    openEditorial,
    openAuthorView,
    primaryRegion,
    requestRevisionsChoice,
    revisionsOption,
    selectRound,
    walkDecisionWizard,
    expectRoundStatusLines,
    minimumLine,
    expectRoundStatusOpensWith,
    roundStatusBox,
    roundStatusLines,
} = require('../pages/ReviewStagePages.js');
const {
    openAddReviewer,
    reviewerListEntry,
    selectButton,
    selectReviewerAndAwaitForm,
    reviewerRow,
    openEditReview,
    cancelEditReview,
    reviewTypeRadio,
    reviewFormSelect,
    reviewFormSelected,
    saveEditReview,
    pastWindowCloseSlot,
    openHistory,
    historyLines,
    closeLegacyWindow,
    dateAltField,
    isoDate,
    daysFromNow,
} = require('../pages/ReviewerAssignmentPages.js');
const {
    PressReviewSettingsPage,
    DELETE_ITEM,
    PRESS_SIDE_TABS,
    LIBRARY_TAB,
    GUIDELINE_BOXES,
} = require('../pages/ReviewSettingsPages.js');
const {
    ANONYMIZE_TITLE,
    ANONYMIZE_TEXT,
    readAnonymizingInstructions,
} = require('../../../../shared/playwright/pages/ReviewSettingsPages.js');
const {ReadReviewWindow} = require('../../../../shared/playwright/pages/ReadReviewPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {ActivityLogWindow} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {recordBrowserDialogs, UploadWizard} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {waitForJQueryIdle, pastLegacyModalCleanup} = require('../../../../shared/playwright/support/legacy.js');

const PK = 'publicknowledge';
const REFUSED_NOTICE =
    'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.';
const DEACTIVATE_FORM = 'Are you sure you wish to deactivate this review form? It will no longer be available for new review assignments.';
const ACTIVATE_FORM = "Are you sure you wish to activate this review form? Once it's assigned to a review you will no longer be able to deactivate it.";
const COPY_FORM = 'Are you sure you wish to create a copy of this review form?';
const DELETE_FORM = 'Are you sure you wish to delete this review form?';
const RADIO_TYPE = 'Radio buttons (you can only choose one)';
const TEXTAREA_TYPE = 'Extended text box';
const TEXTFIELD_TYPE = 'Single line text box';
/** Any wording of a box that would show reviews to the press's readers. */
const PUBLIC_WORDS = /public/i;
const ACCESS_BOX = 'Reviewers will have access to the submission file only after agreeing to review it.';
const REMINDER_SLIDERS = [
    'Review Request Response - Before Due Date',
    'Review Request Response - After Due Date',
    'Review Submission - Before Due Date',
    'Review Submission - After Due Date',
];
const NONE_FORM = 'None / Free Form Review';
const ITEM_QUESTION_REQUIRED = 'A question is required for the form item. (English)';
const FIELD_REQUIRED = 'This field is required.';
const DELETE_ITEM_QUESTION = 'Confirm delete of a published form item...';
const UNSAVED_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';
const SAVED = 'Your changes have been saved.';
const MINIMUM_NOT_MET =
    'The minimum number of confirmed reviews has not been met. Do you still want to proceed with this editorial decision?';
/** The two automatic reminders' subjects on a press (OMP2). */
const REQUEST_REMINDER = 'Manuscript Review Request';
const REVIEW_REMINDER = 'A reminder to please complete your review';
/** English, the main language, and French as form and interface languages. */
const TWO_LANGUAGES = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u29${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway user's address (the seed's default, `<username>@mail.test`). */
function emailOf(username) {
    return `${username}@mail.test`;
}

/**
 * A scratch press with a manager, an author and one External Reviewer
 * per `reviewers[]` entry (`{status, reviewForm}`; each with a request on
 * the monograph), plus, with `spare`, an External Reviewer with no request
 * (the one Add Reviewer's list still offers), and one monograph in
 * External Review round 1. Returns the names the screens show.
 */
async function seedPress(ompApi, tag, {review, reviewForms, context, reviewers = [], spare = false} = {}) {
    const manager = `mgr${tag}`;
    const author = `au${tag}`;
    const given = ['Probe', 'Second', 'Third'];
    const seeded = reviewers.map((entry, i) => ({
        username: `rev${i ? i + 1 : ''}${tag}`,
        name: `${given[i]} Reviewer${tag}`,
        email: emailOf(`rev${i ? i + 1 : ''}${tag}`),
        entry,
        givenName: given[i],
    }));
    const spareUser = spare ? {username: `sp${tag}`, name: `Spare Reviewer${tag}`, email: emailOf(`sp${tag}`)} : null;
    const spec = {
        tag,
        users: [
            {username: manager, roles: ['manager']},
            {username: author, roles: ['author']},
            ...seeded.map((r) => ({username: r.username, roles: ['externalReviewer'], givenName: r.givenName, familyName: `Reviewer${tag}`})),
            ...(spareUser ? [{username: spareUser.username, roles: ['externalReviewer'], givenName: 'Spare', familyName: `Reviewer${tag}`}] : []),
        ],
    };
    if (context) spec.context = context;
    if (review) spec.review = review;
    if (reviewForms) spec.reviewForms = reviewForms;
    await ompApi.createContext(spec);
    const {submissionId} = await ompApi.createSubmission({
        tag,
        context: tag,
        submitter: author,
        title: `Monograph ${tag}`,
        decisions: ['skipInternalReview'],
        reviewRounds: [{
            stage: 'external',
            reviewers: seeded.map((r) => ({username: r.username, status: r.entry.status, ...(r.entry.reviewForm ? {reviewForm: r.entry.reviewForm} : {})})),
        }],
    });
    return {
        manager,
        author,
        reviewers: seeded.map(({username, name, email}) => ({username, name, email})),
        spare: spareUser,
        submissionId,
    };
}

/**
 * Another monograph of the press in External Review: `rounds` lists each
 * round's reviewers (`{username, status, …}`), `decisions` follows the way
 * into the first round.
 */
async function seedMonograph(ompApi, tag, {submitter, title, decisions = [], rounds = []}) {
    const {submissionId} = await ompApi.createSubmission({
        tag,
        context: tag,
        submitter,
        title,
        decisions: ['skipInternalReview', ...decisions],
        ...(rounds.length ? {reviewRounds: rounds.map((reviewers) => ({stage: 'external', reviewers}))} : {}),
    });
    return submissionId;
}

/** An External Reviewer for `seedPress`' press, seeded through `users[]`. */
function externalReviewer(tag, key, givenName) {
    const username = `${key}${tag}`;
    return {
        username,
        email: emailOf(username),
        name: `${givenName} Reviewer${tag}`,
        user: {username, roles: ['externalReviewer'], givenName, familyName: `Reviewer${tag}`},
    };
}

/**
 * Open the monograph's "Add Reviewer" window and select the reviewer, so
 * the request form (review type, dates, the "Review Form" list) is on
 * screen. Returns the window.
 */
async function openRequestForm(page, tag, submissionId, reviewerName) {
    const workflow = await openEditorial(page, tag, submissionId);
    const addModal = await openAddReviewer(page, workflow);
    await selectButton(reviewerListEntry(addModal, reviewerName)).click();
    // These tests read the request form and close it; none submits it, so
    // readiness is the form's own init signal (the FormHandler renamed the
    // visible date inputs), not the prefilled letter. On a press whose
    // active review form was seeded, the letter's client-side fill loses
    // its race with the editor's init and stays empty (incidentals.md, U27).
    await expect(addModal.getByRole('button', {name: 'Add Reviewer', exact: true})).toBeVisible({timeout: 30_000});
    await expect(addModal.locator('input[name="responseDueDate-removed"]')).toBeAttached({timeout: 30_000});
    return addModal;
}

/** The request form's "Review Form" list (absent while no form is active). */
function reviewFormList(modal) {
    return modal.locator('#regularReviewerForm select[name="reviewFormId"]');
}

/** The request form's review-type radios: the control for the list's absence. */
function reviewMethodRadios(modal) {
    return modal.locator('#regularReviewerForm input[name="reviewMethod"]');
}

/** Close the "Add Reviewer" window (it has no "Cancel"; never Escape). */
async function closeRequestForm(modal) {
    await modal.getByRole('button', {name: /^Close/}).first().click();
    await expect(modal.locator('#regularReviewerForm')).toBeHidden({timeout: 30_000});
}

/** The reviewer's wizard on a press (its editor-only box reads "For editor only"). */
function pressWizard(page, tag) {
    return new ReviewWizardPage(page, tag, {privateBoxLabel: 'For editor only'});
}

/**
 * Walk an accepted request's wizard to step 3 (a seeded acceptance opens
 * on step 1 with "Save and continue"; step 2's "Continue to Step #3").
 */
async function walkToStep3(wizard, submissionId) {
    await wizard.goto(submissionId);
    await wizard.expectStep(1);
    await wizard.saveAndContinueButton.click();
    await wizard.expectStep(2);
    await wizard.continueToStep3Button.click();
    await wizard.expectStep(3);
}

/**
 * The Workflow Settings top tab "Submission" (`#submission-button`). Local:
 * the shared page object is another author's this session; proposed for it
 * as `submissionTab`.
 */
function submissionTopTab(page) {
    return page.locator('#submission-button');
}

/** A review-form question's own section on step 3 (sections nest; the last match is the question's). */
function formSection(wizard, question) {
    return wizard.step3Form.locator('.section').filter({hasText: question}).last();
}

/** A review request's address with the interface language in it. */
function wizardAddress(tag, locale, submissionId) {
    return `/index.php/${tag}/${locale}/reviewer/submission/${submissionId}`;
}

/** The form at the foot of a wizard step, pressed on by its submit button (whatever the interface language). */
function stepSubmit(page, step) {
    return page.locator(`#reviewStep${step}Form`).locator('button[type="submit"]').last();
}

/** A signed-out page (an explicit empty state, patterns.md parallel lesson 8). */
async function signedOutPage(browser, baseURL) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    return context.newPage();
}

/** The one-click link of a reminder email: the first address on `invitation/accept`, entities decoded. */
function oneClickLink(html) {
    const match = html.match(/href=["']([^"']*invitation\/accept[^"']*)["']/);
    expect(match, 'the email carries a sign-in-free review link').not.toBeNull();
    return match[1].replace(/&amp;/g, '&');
}

/**
 * Start recording every page notice the page shows from now on (the
 * toasts at the top right; each kept, with the time it showed, even once
 * it has expired five seconds later). Read with `noticesShownSince`.
 */
async function recordNotices(page) {
    await page.evaluate(() => {
        const shown = [];
        const known = new WeakSet(document.querySelectorAll('.pkpNotification'));
        new MutationObserver(() => {
            document.querySelectorAll('.pkpNotification').forEach((n) => {
                if (!known.has(n)) {
                    known.add(n);
                    shown.push({at: Date.now(), node: n});
                }
            });
        }).observe(document.body, {childList: true, subtree: true});
        // @ts-ignore
        window.__u29Notices = shown;
    });
}

/** The page's clock (the mark `noticesShownSince` reads from). */
function pageNow(page) {
    return page.evaluate(() => Date.now());
}

/** The texts of the notices shown since `from`, and the time since `from`. */
function noticesShownSince(page, from) {
    return page.evaluate((mark) => ({
        elapsed: Date.now() - mark,
        // @ts-ignore
        texts: window.__u29Notices.filter((n) => n.at >= mark).map((n) => {
            // The notice's words, without its "×" "Close" control.
            const copy = n.node.cloneNode(true);
            copy.querySelectorAll('button, a, [role="button"]').forEach((b) => b.remove());
            return copy.textContent.replace(/\s+/g, ' ').trim();
        }),
    }), from);
}

/** Count the POSTs whose address `matches` from now on (`{count}` grows). */
function countSaves(page, matches) {
    const seen = {count: 0};
    page.on('request', (r) => {
        if (r.method() === 'POST' && matches(r.url())) {
            seen.count += 1;
        }
    });
    return seen;
}

test.describe('review setup & review forms', () => {
    test('S1: save the review setup', {tag: '@smoke'}, async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s1', testInfo);
        // The Reviewer's request is made before any change (seeded
        // `invited`, at the defaults); the spare reviewer is the request
        // the test sends after the save, the mailbox read's control.
        const {manager, reviewers: [reviewer], spare, submissionId} = await seedPress(ompApi, tag, {
            reviewers: [{status: 'invited'}],
            spare: true,
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const setup = settings.setup;
        await settings.goto('Setup');

        // Control: the install defaults are on screen before the save.
        await expect(setup.modeRadio('Anonymous Reviewer/Anonymous Author')).toBeChecked();
        // No box offers to show reviewer comments to the press's readers
        // (control: the form's other boxes are listed by the same read).
        await expect(setup.checkbox(ACCESS_BOX)).toBeVisible();
        await expect(setup.form.getByRole('checkbox')).toHaveCount(3);
        await expect(setup.checkbox(PUBLIC_WORDS)).toHaveCount(0);
        await expect(setup.form).not.toContainText(PUBLIC_WORDS);
        await expect(setup.field('Default Response Deadline')).toHaveValue('4');
        await expect(setup.field('Default Completion Deadline')).toHaveValue('4');
        await expect(setup.field('Minimum Confirmed Reviews Required')).toHaveValue('0');
        for (const label of REMINDER_SLIDERS) {
            await expect(setup.sliderReadout(label)).toHaveText('No reminder set');
        }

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
        await expect(setup.field('Minimum Confirmed Reviews Required')).toHaveValue('1');
        await expect(setup.slider('Review Request Response - Before Due Date')).toHaveAttribute('aria-valuetext', '3 days before due date');
        await expect(setup.sliderReadout('Review Request Response - Before Due Date')).toHaveText('3 days before due date');

        // The round status box now opens with the minimum line.
        const workflow = await openEditorial(page, tag, submissionId);
        await expectRoundStatusOpensWith(workflow, 1, minimumLine(1));

        // The earlier request's "Edit" window keeps what it was made with:
        // the anonymous type, the response date four weeks from today.
        // Closed without saving.
        const editModal = await openEditReview(page, reviewerRow(workflow, reviewer.name));
        await expect(reviewTypeRadio(editModal, 'Anonymous Reviewer/Anonymous Author')).toBeChecked();
        await expect(reviewTypeRadio(editModal, 'Open')).not.toBeChecked();
        await expect(dateAltField(editModal, 'responseDueDate')).toHaveValue(isoDate(daysFromNow(28)));
        await cancelEditReview(page, editModal);

        // Add Reviewer: "Open" preselected, the response due date two
        // weeks out (control: the completion deadline left at its default
        // of four weeks), no box about readers seeing the comments (control:
        // the window's own "Review Type" radios). Sent to the spare
        // reviewer, whose request email bounds the mailbox read below.
        const addModal = await openAddReviewer(page, workflow);
        await selectReviewerAndAwaitForm(page, addModal, spare.name);
        await expect(reviewTypeRadio(addModal, 'Open')).toBeChecked();
        await expect(reviewMethodRadios(addModal)).toHaveCount(3);
        await expect(addModal.getByRole('checkbox', {name: PUBLIC_WORDS})).toHaveCount(0);
        await expect(addModal.locator('#regularReviewerForm')).not.toContainText(/publicly/i);
        await expect(dateAltField(addModal, 'responseDueDate')).toHaveValue(isoDate(daysFromNow(14)));
        await expect(dateAltField(addModal, 'reviewDueDate')).toHaveValue(isoDate(daysFromNow(28)));
        await addModal.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
        await expect(reviewerRow(workflow, spare.name)).toContainText('Request Sent', {timeout: 30_000});

        // The Reviewer's mailbox: nothing from the save (the spare's
        // request email, sent after it, is the control that bounds the read).
        await pkpMail.expectNone({to: reviewer.email, afterControl: {to: spare.email}});
    });

    test('S2: a refused deadline saves nothing', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {manager} = await seedPress(ompApi, tag);
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const setup = settings.setup;
        await settings.goto('Setup');

        // Letters in the deadline plus a mode change in the same edit.
        await setup.field('Default Completion Deadline').fill('abc');
        await setup.modeRadio('Anonymous Reviewer/Disclosed Author').check();
        await setup.saveButton.click();
        await expect(setup.fieldError('Default Completion Deadline')).toContainText('This is not a valid integer.', {timeout: 30_000});
        await expect(setup.errorSummary).toContainText('Please correct one error.');
        await expect(setup.jumpToErrorButton).toBeVisible();
        await expect(settings.notice(REFUSED_NOTICE)).toBeVisible({timeout: 30_000});
        await expect(setup.saveButton).toBeDisabled();
        // Control: no "Saved" appeared beside the button.
        await expect(setup.savedStatus).toHaveCount(0);

        // "Save" after the refusal: a change to a box that was not refused
        // leaves "Save" greyed out and the reason in place (control: the
        // change to the refused box, read the same way, gives "Save" back).
        // Another bad value is refused again at the next press.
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
        await expect(setup.modeRadio('Anonymous Reviewer/Anonymous Author')).toBeChecked();
        await expect(setup.modeRadio('Anonymous Reviewer/Disclosed Author')).not.toBeChecked();
        await expect(setup.modeRadio('Open')).not.toBeChecked();

        // A negative number is refused with the other message.
        await setup.field('Default Completion Deadline').fill('-1');
        await setup.saveButton.click();
        await expect(setup.fieldError('Default Completion Deadline')).toContainText('This must be at least 0.', {timeout: 30_000});
        await expect(setup.errorSummary).toContainText('Please correct one error.');

        // Control: the same box takes a whole number, with "Saved" and no notice.
        await setup.field('Default Completion Deadline').fill('2');
        await setup.save();
        await expect(settings.notice(REFUSED_NOTICE)).toHaveCount(0);
    });

    test('S3: unsaved edits survive a tab switch, not a reload', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {manager} = await seedPress(ompApi, tag);
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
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

        // Through "Submission": still unsaved, press the top tab "Submission"
        // and then "Review": "Review" shows "Setup", no warning, the box still 6.
        const submissionTab = submissionTopTab(page);
        await expect(submissionTab).toHaveText('Submission');
        await submissionTab.click();
        await expect(submissionTab).toHaveAttribute('aria-selected', 'true', {timeout: 30_000});
        await expect(settings.reviewTab).toHaveAttribute('aria-selected', 'false');
        await expect(setup.field('Default Response Deadline')).toBeHidden();
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        await settings.openReviewTab();
        await expect(settings.sidePanel('Setup')).toBeVisible({timeout: 30_000});
        await expect(settings.sideTab('Setup')).toHaveAttribute('aria-selected', 'true');
        await expect(settings.sideTab('Reviewer Guidance')).toHaveAttribute('aria-selected', 'false');
        await expect(setup.field('Default Response Deadline')).toHaveValue('6');
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        expect(prompts).toEqual([]);

        // A reload drops the edit with no prompt: the saved value is back.
        await settings.reloadAndOpen('Setup');
        await expect(setup.field('Default Response Deadline')).toHaveValue('4');
        expect(prompts).toEqual([]);

        // "Reviewer Guidance", left by the sidebar: text typed and not
        // saved survives "Submission" and back with no warning, then goes
        // with the page when "Distribution" is pressed, again unasked (a
        // question would be recorded, and its dismissal keep the page).
        const guidance = settings.guidance;
        const typed = 'Judge the method first.';
        await settings.openSideTab('Reviewer Guidance');
        await guidance.typeExternal(typed);
        await expect(guidance.externalBody).toHaveText(typed);
        await submissionTab.click();
        await expect(submissionTab).toHaveAttribute('aria-selected', 'true', {timeout: 30_000});
        await expect(guidance.saveButton).toBeHidden();
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        await settings.openReviewTab();
        await expect(settings.sideTab('Reviewer Guidance')).toHaveAttribute('aria-selected', 'true');
        await expect(guidance.saveButton).toBeVisible({timeout: 30_000});
        await expect(guidance.externalBody).toHaveText(typed);
        await expect(page.locator('[role="dialog"]:visible')).toHaveCount(0);
        await settings.leaveBySidebar('Distribution');
        expect(prompts).toEqual([]);
        await settings.goto('Reviewer Guidance');
        await guidance.expectEmpty('reviewGuidelines');
        expect(prompts).toEqual([]);

        // Control: a saved value does survive the reload.
        await settings.openSideTab('Setup');
        await setup.field('Default Response Deadline').fill('2');
        await setup.save();
        await settings.reloadAndOpen('Setup');
        await expect(setup.field('Default Response Deadline')).toHaveValue('2');
    });

    test('S4: guidance reaches the reviewer', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const external = 'Judge the method first.';
        const internal = 'Judge the market first.';
        const policy = 'Declare any funding link.';
        const {manager, reviewers: [reviewer], submissionId} = await seedPress(ompApi, tag, {reviewers: [{status: 'invited'}]});

        // Manager: the external guidelines, the internal ones (the control
        // of the box split, OMP2) and the policy saved on "Reviewer Guidance".
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        await settings.goto('Reviewer Guidance');
        await settings.guidance.typeExternal(external);
        await settings.guidance.typeInternal(internal);
        await settings.guidance.typeInto('competingInterests', policy);
        await settings.guidance.save();

        // External Reviewer: step 1's "Competing Interests" block, its
        // window, then step 2's guidelines — the external text, not the internal.
        const reviewerPage = await (await asUser(reviewer.username)).newPage();
        const wizard = pressWizard(reviewerPage, tag);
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
        await expect(step2).toContainText(external);
        const text = await step2.innerText();
        expect(text.indexOf('Reviewer Guidelines')).toBeLessThan(text.indexOf(external));
        await expect(step2).not.toContainText(internal);
        await expect(step2).not.toContainText('This publisher has not set any reviewer guidelines.');
    });

    test('S5: the guidelines box per app, and the anonymizing link', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s5', testInfo);
        // The Reviewer's accepted request is on the press's one monograph;
        // the Author's own monograph has had revisions requested.
        const {manager, author, reviewers: [reviewer], submissionId} = await seedPress(ompApi, tag, {
            reviewers: [{status: 'accepted'}],
        });
        const revisedId = await seedMonograph(ompApi, tag, {
            submitter: author,
            title: `Revised ${tag}`,
            decisions: ['requestRevisions'],
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const guidance = settings.guidance;
        await settings.goto();

        // The side tabs: "Setup", "Reviewer Guidance" and "Review Forms",
        // and "Review" sits between "Submission" and "Press Library" in the
        // top strip (OMP2).
        const topTabs = await settings.topTabNames();
        expect(topTabs.slice(0, 3)).toEqual(['Submission', 'Review', LIBRARY_TAB]);
        await settings.openReviewTab();
        await expect(settings.sideTab('Review Forms')).toBeVisible();
        expect(await settings.sideTabNames()).toEqual(PRESS_SIDE_TABS);

        // A press has two guideline boxes, internal above external, and no
        // bare "Review Guidelines" box (OMP2); both are rich-text boxes.
        await settings.openSideTab('Reviewer Guidance');
        const headings = await guidance.headings();
        expect(headings).toContain(GUIDELINE_BOXES.internal.heading);
        expect(headings).toContain(GUIDELINE_BOXES.external.heading);
        expect(headings).toContain('Competing Interests');
        expect(headings).not.toContain('Review Guidelines');
        expect(headings.indexOf(GUIDELINE_BOXES.internal.heading)).toBeLessThan(headings.indexOf(GUIDELINE_BOXES.external.heading));
        await expect(guidance.internalBody).toBeVisible();
        await expect(guidance.externalBody).toBeVisible();

        // The words in the sentence open the instructions; "Close" closes
        // them. Control: pressing the words left the box unticked.
        await expect(guidance.anonymizeBox).not.toBeChecked();
        await guidance.anonymizeWords.click();
        const window = guidance.instructionsWindow();
        await expect(window).toBeVisible({timeout: 30_000});
        await expect(window.getByRole('heading', {name: ANONYMIZE_TITLE})).toBeVisible();
        await expect(window).toContainText(ANONYMIZE_TEXT);
        await expect(window.getByRole('button', {name: 'Close', exact: true})).toBeVisible();
        await expect(window.getByRole('button', {name: 'OK', exact: true})).toHaveCount(0);
        await window.getByRole('button', {name: 'Close', exact: true}).click();
        await expect(window).toBeHidden({timeout: 30_000});
        await expect(guidance.anonymizeBox).not.toBeChecked();

        // Control: before the tick, the Author's "Upload Review File" window
        // has no such link (read once step 1 stands loaded; the same window
        // after the tick has it).
        const authorPage = await (await asUser(author)).newPage();
        const authorView = new DecisionWorkflow(authorPage, tag);
        const authorWizard = new UploadWizard(authorPage, 'Upload Review File');
        const openAuthorUpload = async () => {
            await openAuthorView(authorPage, tag, revisedId);
            await authorView.panel('Revisions Uploaded').getByRole('button', {name: 'Upload', exact: true}).click();
            await authorWizard.expectOpen();
        };
        await openAuthorUpload();
        await expect(authorWizard.componentSelect()).toBeVisible();
        await expect(authorWizard.ensuringLink()).toHaveCount(0);
        await authorWizard.cancel({uploaded: false});

        // Tick the anonymizing box, save, reload: it stays ticked.
        await guidance.anonymizeBox.check();
        await guidance.save();
        await settings.reloadAndOpen('Reviewer Guidance');
        await expect(guidance.anonymizeBox).toBeChecked();

        // The Author's "Upload Review File": the link opens the same
        // instructions, here with "OK" and "Cancel"; "OK" closes them.
        await openAuthorUpload();
        await readAnonymizingInstructions(authorPage, authorWizard);
        await authorWizard.cancel({uploaded: false});

        // The Reviewer's "Upload File" on step 3 shows the same link.
        const reviewerPage = await (await asUser(reviewer.username)).newPage();
        const wizard = pressWizard(reviewerPage, tag);
        await walkToStep3(wizard, submissionId);
        await wizard.openReviewerUploadWizard();
        const reviewerUpload = new UploadWizard(reviewerPage, 'Upload File');
        await reviewerUpload.expectOpen();
        await expect(reviewerUpload.ensuringLink()).toBeVisible();
        await reviewerUpload.cancel({uploaded: false});

        // "Upload a Discussion File", from "Add discussion" on the second
        // monograph's review stage, shows it too; both windows are left
        // without saving.
        await openEditorial(page, tag, submissionId);
        const discussions = new DiscussionList(page, tag, {heading: 'Review Discussions'});
        await discussions.expectOpen();
        const discussion = await discussions.openAdd();
        await discussion.files.openUpload();
        const discussionUpload = new UploadWizard(page, 'Upload a Discussion File');
        await expect(discussionUpload.ensuringLink()).toBeVisible();
        await discussionUpload.cancel({uploaded: false});
        await pastWindowCloseSlot(page);
        await discussion.cancel();
    });

    test('S6: build a review form and offer it', {tag: '@smoke'}, async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const title = 'Method check';
        const question = 'Is the method sound?';
        const scratch = 'Scratch question';
        const reworded = 'Scratch question, reworded';
        // No request is seeded: the reviewer stays in Add Reviewer's list
        // for the "Review Form" reads.
        const {manager, spare: reviewer, submissionId} = await seedPress(ompApi, tag, {spare: true});
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const forms = settings.forms;
        await settings.goto('Review Forms');
        await expect(forms.noItems).toBeVisible();

        // A refused form: "Save" with "Title" empty leaves the window open
        // with the reason under the box (control: the same press saves once
        // a title is typed, below).
        await forms.openCreateForm();
        await forms.pressFormSave();
        await expect(forms.titleRefusal()).toHaveText(FIELD_REQUIRED, {timeout: 30_000});
        await expect(forms.titleInput).toBeVisible();
        await expect(forms.row(title)).toHaveCount(0);

        // "Create Review Form" left unsaved (Rule 13d): after the refusal
        // "Cancel" closes the window. With "Draft form" typed, "Close" and
        // Escape (pressed from the window's heading) each ask the browser's
        // question, answered to go on, and "Cancel" asks nothing (settled:
        // a question is raised by the press, before the window goes); the
        // list reads "No Items" throughout and nothing was posted.
        await forms.cancelFormWindow();
        const createAsked = recordBrowserDialogs(page);
        const createSaves = countSaves(page, (url) => url.includes('/update-review-form'));
        const leaveDraft = async (leave, asks) => {
            const before = createAsked.messages.length;
            await forms.openCreateForm();
            await forms.titleInput.fill('Draft form');
            await leave();
            await waitForJQueryIdle(page);
            expect(createAsked.messages.slice(before)).toEqual(asks);
            await expect(forms.formFields).toBeHidden();
            await expect(forms.noItems).toBeVisible();
            await expect(forms.rows()).toHaveCount(0);
        };
        await leaveDraft(() => forms.closeWindow(), [UNSAVED_QUESTION]);
        await leaveDraft(() => forms.escapeFormWindow(), [UNSAVED_QUESTION]);
        await leaveDraft(() => forms.cancelFormWindow(), []);
        expect(createAsked.types).toEqual(['confirm', 'confirm']);
        expect(createSaves.count).toBe(0);
        createAsked.stop();

        // The form: the window closes, the notice, the row with 0 / 0 and no tick.
        await forms.openCreateForm();
        await forms.titleInput.fill(title);
        await forms.saveFormWindow();
        await expect(forms.formFields).toBeHidden({timeout: 30_000});
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        const row = forms.row(title).first();
        await expect(row).toBeVisible({timeout: 30_000});
        expect(await forms.rowCounts(row)).toEqual({inReview: 0, completed: 0});
        await expect(forms.activeBox(row)).not.toBeChecked();

        // "Edit" › "Form Items" reads "No Items"; a refused item: "Save"
        // with nothing filled puts the reason under "Item type"; with a
        // type chosen and "Item" still empty the page notice names the
        // question and nothing sits under the box.
        const controls = await forms.rowControls(row);
        await forms.control(controls, 'Edit').click();
        await expect(forms.windowHeading()).toHaveText('Edit', {timeout: 30_000});
        await forms.openWindowTab('Form Items');
        await expect(forms.itemsGrid().getByText('No Items')).toBeVisible({timeout: 30_000});
        await forms.openCreateItem();
        await forms.pressItemSave();
        await expect(forms.itemTypeRefusal()).toHaveText(FIELD_REQUIRED, {timeout: 30_000});
        await expect(forms.itemForm).toBeVisible();
        await forms.itemTypeSelect.selectOption({label: RADIO_TYPE});
        expect(await forms.saveItemRefused()).toBe(true);
        await expect(page.getByText(ITEM_QUESTION_REQUIRED).first()).toBeVisible({timeout: 30_000});
        await expect(forms.itemQuestionRefusal()).toHaveCount(0);
        await expect(forms.itemForm).toBeVisible();

        // The items: the required radio item with its two options, then a
        // text item under it.
        await forms.saveItem({question, required: true, type: RADIO_TYPE, options: ['Yes', 'No']});
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await forms.openCreateItem();
        await forms.saveItem({question: 'Other remarks', type: TEXTAREA_TYPE});
        await expect(forms.itemRows()).toHaveCount(2);
        await expect(forms.itemRows().nth(0)).toContainText(question);
        await expect(forms.itemRows().nth(1)).toContainText('Other remarks');

        // A saved option removed, then "Close" or "Cancel" (Rule 14a;
        // Fields "Review Forms"). The radio item's "Edit" (the window
        // headed "Edit") lists "Yes" and "No". The red "×" on the saved
        // "No" takes the row away with no question (settled: a question
        // is raised by the press itself, before the row goes; the window's
        // "Close" just after, read the same way, is the control). Once the
        // row has gone (it fades out, so the labels wait for it), the
        // window's "Close" asks the browser's question, answered to go on,
        // and the window closes; reopened, "Yes" and "No" are both listed.
        // The same "×" then "Cancel": the window closes with no question
        // (settled: "Cancel" waits for the window to go, and a question is
        // raised before it does; the "Close" above is the control), and
        // the item reopened still lists both.
        const savedOptionAsked = recordBrowserDialogs(page);
        await forms.openItemEdit(forms.itemRow(question));
        await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
        await expect(forms.responseOptionLabels()).toHaveText(['Yes', 'No'], {timeout: 30_000});
        await forms.removeResponseOption('No');
        await expect(forms.responseOptionLabels()).toHaveText(['Yes'], {timeout: 30_000});
        await expect(forms.responseOptionRow('No')).toHaveCount(0);
        await expect(page.getByRole('dialog', {name: 'Confirm'})).toHaveCount(0);
        expect(savedOptionAsked.messages).toEqual([]);
        await forms.closeItemWindow();
        expect(savedOptionAsked.messages).toEqual([UNSAVED_QUESTION]);
        expect(savedOptionAsked.types).toEqual(['confirm']);
        await expect(forms.itemRows()).toHaveCount(2);
        // A press inside the closed window's 300 ms teardown loses its click.
        await pastLegacyModalCleanup(page);
        await forms.openItemEdit(forms.itemRow(question));
        await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
        await expect(forms.responseOptionLabels()).toHaveText(['Yes', 'No'], {timeout: 30_000});
        await forms.removeResponseOption('No');
        await expect(forms.responseOptionLabels()).toHaveText(['Yes'], {timeout: 30_000});
        await expect(forms.responseOptionRow('No')).toHaveCount(0);
        await forms.cancelItemWindow();
        expect(savedOptionAsked.messages).toEqual([UNSAVED_QUESTION]);
        await expect(forms.itemRows()).toHaveCount(2);
        await pastLegacyModalCleanup(page);
        await forms.openItemEdit(forms.itemRow(question));
        await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
        await expect(forms.responseOptionLabels()).toHaveText(['Yes', 'No'], {timeout: 30_000});

        // An added option, a retyped one or a box, then "Close" (Rule 14a):
        // each change is asked about once, answered to go on, and the item
        // reopens as it was saved.
        const closeAsked = async () => {
            const before = savedOptionAsked.messages.length;
            await forms.closeItemWindow();
            expect(savedOptionAsked.messages.slice(before)).toEqual([UNSAVED_QUESTION]);
            await pastLegacyModalCleanup(page);
            await forms.openItemEdit(forms.itemRow(question));
            await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
            await expect(forms.responseOptionLabels()).toHaveText(['Yes', 'No'], {timeout: 30_000});
            await expect(forms.itemRequiredBox).toBeChecked();
        };
        await forms.addResponseOption('Maybe');
        await expect(forms.responseOptionLabels()).toHaveText(['Yes', 'No', 'Maybe']);
        await closeAsked();
        await forms.retypeResponseOption('No', 'Never');
        await expect(forms.responseOptionLabels()).toHaveText(['Yes', 'Never']);
        await closeAsked();
        await forms.itemRequiredBox.uncheck();
        await closeAsked();
        savedOptionAsked.stop();

        // A removed option (Fields "Review Forms"; Rule 14), in the same
        // window: "Maybe" added with "Add Item" and fixed with Enter lists
        // third. Its red "×" takes the row away with no question: no
        // browser question and no "Confirm" window (settled: both are
        // raised by the press itself, before the row goes; the controls,
        // read the same ways, are the item "Delete"'s "Confirm" window and
        // the "Close" question above). "Save" closes the window with the
        // notice (recorded from here on, so a notice that came and went is
        // still read); the item reopened lists "Yes" and "No" only, and
        // "Cancel" closes it.
        await recordNotices(page);
        const optionAsked = recordBrowserDialogs(page);
        await forms.addResponseOption('Maybe');
        await expect(forms.responseOptionLabels()).toHaveText(['Yes', 'No', 'Maybe']);
        await forms.removeResponseOption('Maybe');
        await expect(forms.responseOptionLabels()).toHaveText(['Yes', 'No'], {timeout: 30_000});
        await expect(forms.responseOptionRow('Maybe')).toHaveCount(0);
        await expect(page.getByRole('dialog', {name: 'Confirm'})).toHaveCount(0);
        expect(optionAsked.messages).toEqual([]);
        optionAsked.stop();
        const optionSaveAt = await pageNow(page);
        await forms.saveOpenItem();
        await expect.poll(async () => (await noticesShownSince(page, optionSaveAt)).texts, {timeout: 30_000}).toContain(SAVED);
        await expect(forms.itemRows()).toHaveCount(2);
        await forms.openItemEdit(forms.itemRow(question));
        await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
        await expect(forms.responseOptionLabels()).toHaveText(['Yes', 'No'], {timeout: 30_000});
        await forms.cancelItemWindow();
        await expect(forms.itemRows()).toHaveCount(2);

        // Edit an item: a third item, its "Edit" window headed "Edit", the
        // reworded text saved with the notice and listed. The reword's
        // notice, read through the recording, is the control for the
        // delete's silence below.
        await forms.openCreateItem();
        await forms.saveItem({question: scratch, type: TEXTFIELD_TYPE});
        await expect(forms.itemRows()).toHaveCount(3);
        await forms.openItemEdit(forms.itemRow(scratch));
        await expect(forms.itemWindowHeading()).toHaveText('Edit', {timeout: 30_000});
        const rewordAt = await pageNow(page);
        await forms.retypeItem(reworded);
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.itemRow(reworded)).toHaveCount(1);
        await expect(forms.itemRows()).toHaveCount(3);
        await expect.poll(async () => (await noticesShownSince(page, rewordAt)).texts, {timeout: 30_000}).toContain(SAVED);

        // Delete an item: "Delete" asks in the "Confirm" window, "OK"
        // removes the row, two items remain, and no notice shows (bounded
        // by the delete's answer, then held about five seconds, a notice's
        // own life, footnote s6; the reword's notice above is the control).
        const deleteControls = await forms.rowControls(forms.itemRow(reworded));
        await forms.control(deleteControls, 'Delete').click();
        const confirmWindow = page.getByRole('dialog', {name: 'Confirm'});
        await expect(confirmWindow.getByRole('heading', {name: 'Confirm'})).toBeVisible({timeout: 30_000});
        await expect(confirmWindow.getByText(DELETE_ITEM_QUESTION, {exact: true})).toBeVisible();
        const deleteAt = await pageNow(page);
        const deleted = page.waitForResponse((r) => r.url().includes('/delete-review-form-element') && r.request().method() === 'POST');
        await forms.answerConfirm(DELETE_ITEM, 'OK');
        expect((await deleted).status()).toBe(200);
        await expect(forms.itemRow(reworded)).toHaveCount(0, {timeout: 30_000});
        await expect(forms.itemRows()).toHaveCount(2);
        await expect(forms.itemRows().nth(0)).toContainText(question);
        await expect(forms.itemRows().nth(1)).toContainText('Other remarks');
        await expect.poll(async () => {
            const seen = await noticesShownSince(page, deleteAt);
            return seen.texts.length ? seen.texts : seen.elapsed >= 5_500;
        }, {timeout: 30_000}).toBe(true);

        // Unsaved changes left (Rules 13a, 14a). The browser's questions
        // are recorded and answered to go on. An item window with "Draft
        // question" typed, left by "Cancel": no question, nothing posted,
        // nothing added. Again with "Single line text box" chosen as well,
        // left by the window's "Close": the question; going on closes it,
        // nothing posted or added, the two items listed.
        const asked = recordBrowserDialogs(page);
        const itemSaves = countSaves(page, (url) => url.includes('/update-review-form-element'));
        await forms.openCreateItem();
        await forms.fillItem({question: 'Draft question'});
        await forms.itemWindow().getByRole('link', {name: 'Cancel', exact: true}).click();
        await expect(forms.itemForm).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(page);
        await expect(forms.itemRows()).toHaveCount(2);
        await expect(forms.itemRow('Draft question')).toHaveCount(0);
        // Settled: a question is raised by the press itself, before the
        // window goes; the "Close" below, read the same way, is the control.
        expect(asked.messages).toEqual([]);

        await forms.openCreateItem();
        await forms.fillItem({question: 'Draft question', type: TEXTFIELD_TYPE});
        await forms.closeItemWindow();
        expect(asked.messages).toEqual([UNSAVED_QUESTION]);
        expect(asked.types).toEqual(['confirm']);
        await expect(forms.itemRows()).toHaveCount(2);
        await expect(forms.itemRows().nth(0)).toContainText(question);
        await expect(forms.itemRows().nth(1)).toContainText('Other remarks');
        await expect(forms.itemRow('Draft question')).toHaveCount(0);
        expect(itemSaves.count).toBe(0);

        // The "Review Form" tab's "Title" changed to "Method check, draft",
        // unsaved, left by "Form Items": the same question; going on, then
        // the window's "Close" (its question answered to go on as the
        // scenario says; how many times it asks, A19, is not asserted):
        // the window closes, the list still reads "Method check" and
        // nothing was posted. The row's "Edit" pressed once (after the
        // legacy window's clean-up, pitfall 4g) opens the window headed
        // "Edit", whose "Review Form" reads "Method check".
        const formSaves = countSaves(page, (url) => url.includes('/update-review-form') && !url.includes('-element'));
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});
        await forms.titleInput.fill(`${title}, draft`);
        await forms.titleInput.blur();
        await forms.openWindowTab('Form Items');
        expect(asked.messages).toEqual([UNSAVED_QUESTION, UNSAVED_QUESTION]);
        expect(asked.types).toEqual(['confirm', 'confirm']);
        await expect(forms.itemRows()).toHaveCount(2);
        await forms.closeWindow();
        await expect(forms.formWindow()).toBeHidden();
        await waitForJQueryIdle(page);
        await expect(forms.row(title)).toHaveCount(1);
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(formSaves.count).toBe(0);
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});

        // "Cancel" and Escape on the form (Rules 13, 13a, 13c). A changed
        // "Title" left by "Cancel": the window closes with no question
        // (settled: a question is raised by the press itself, before the
        // window goes; the Escape below, read the same way, is the
        // control), nothing posted, the list still "Method check"; "Edit"
        // once reopens it with the saved title. A changed "Title" left by
        // Escape: the question; going on closes the window, nothing
        // posted, the list still "Method check"; "Edit" once reopens it
        // with the saved title.
        await forms.titleInput.fill(`${title}, draft`);
        const askedBeforeCancel = asked.messages.length;
        await forms.cancelFormWindow();
        await waitForJQueryIdle(page);
        expect(asked.messages.slice(askedBeforeCancel)).toEqual([]);
        await expect(forms.row(title)).toHaveCount(1);
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(formSaves.count).toBe(0);
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});

        await forms.titleInput.fill(`${title}, draft`);
        const askedBeforeEscape = asked.messages.length;
        await forms.escapeFormWindow();
        await waitForJQueryIdle(page);
        expect(asked.messages.slice(askedBeforeEscape)).toEqual([UNSAVED_QUESTION]);
        expect(asked.types.slice(askedBeforeEscape)).toEqual(['confirm']);
        await expect(forms.row(title)).toHaveCount(1);
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(formSaves.count).toBe(0);
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});

        // Escape in the "Title" box (Rule 13c): with the cursor in the box,
        // the title unchanged and then changed to "Method check, draft",
        // Escape asks nothing and the window stays open. Settled: the
        // window's Escape handler runs on the key's release, asking (a
        // confirm() answered within the press) and hiding the window at
        // once, its clean-up on a 300 ms page timer; the reads come after
        // that timer (pastLegacyModalCleanup). The control is the heading
        // Escape above, read the same way: it asked and closed.
        const askedBeforeBoxEscape = asked.messages.length;
        await forms.titleInput.click();
        await forms.titleInput.press('Escape');
        await pastLegacyModalCleanup(page);
        expect(asked.messages.slice(askedBeforeBoxEscape)).toEqual([]);
        await expect(forms.formWindow()).toBeVisible();
        await expect(forms.titleInput).toHaveValue(title);
        await forms.titleInput.fill(`${title}, draft`);
        await forms.titleInput.press('Escape');
        await pastLegacyModalCleanup(page);
        expect(asked.messages.slice(askedBeforeBoxEscape)).toEqual([]);
        await expect(forms.formWindow()).toBeVisible();
        await expect(forms.titleInput).toHaveValue(`${title}, draft`);

        // The question declined (Rule 13a): the window's "Close" with
        // "Title" reading "Method check, draft" asks the question; declined,
        // the window stays open with the changed title (read after the
        // clean-up timer a close would start, as above). "Cancel" then
        // closes it with no question, nothing posted, the list still
        // "Method check"; "Edit" once reopens it with the saved title.
        const askedBeforeDecline = asked.messages.length;
        asked.answerNext('dismiss');
        await forms.formWindow().getByRole('button', {name: /^Close/}).first().click();
        await expect.poll(() => asked.messages.slice(askedBeforeDecline), {timeout: 30_000}).toEqual([UNSAVED_QUESTION]);
        expect(asked.types.slice(askedBeforeDecline)).toEqual(['confirm']);
        await pastLegacyModalCleanup(page);
        await expect(forms.formWindow()).toBeVisible();
        await expect(forms.titleInput).toHaveValue(`${title}, draft`);
        // The "Preview Form" tab asks the same; declined, "Review Form"
        // stays the open tab with the changed title.
        asked.answerNext('dismiss');
        await forms.windowTab('Preview Form').click();
        await expect.poll(() => asked.messages.slice(askedBeforeDecline), {timeout: 30_000}).toEqual([UNSAVED_QUESTION, UNSAVED_QUESTION]);
        await waitForJQueryIdle(page);
        await expect(forms.windowTab('Review Form')).toHaveAttribute('aria-selected', 'true');
        await expect(forms.windowTab('Preview Form')).toHaveAttribute('aria-selected', 'false');
        await expect(forms.titleInput).toBeVisible();
        await expect(forms.titleInput).toHaveValue(`${title}, draft`);
        await forms.cancelFormWindow();
        await waitForJQueryIdle(page);
        expect(asked.messages.slice(askedBeforeDecline)).toEqual([UNSAVED_QUESTION, UNSAVED_QUESTION]);
        await expect(forms.row(title)).toHaveCount(1);
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(formSaves.count).toBe(0);
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});

        // "Save" on the form (Rule 13): the title unchanged, "Save" closes
        // the window with "Your changes have been saved." (read from the
        // notices shown since the press, since an earlier notice can
        // outlive it, pitfall 19), one save posted, no question, the list
        // still "Method check"; "Edit" once opens the window again.
        const askedBeforeSave = asked.messages.length;
        const saveAt = await pageNow(page);
        expect(await forms.saveAndCloseFormWindow()).toBe(200);
        await expect.poll(async () => (await noticesShownSince(page, saveAt)).texts, {timeout: 30_000}).toContain(SAVED);
        expect(formSaves.count).toBe(1);
        await expect(forms.row(title)).toHaveCount(1, {timeout: 30_000});
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(asked.messages.slice(askedBeforeSave)).toEqual([]);
        await forms.openFormEdit(title);

        // "Preview Form": the tab pressed, the title, the starred question
        // with two radios, the text box; the window's "Close".
        await forms.openWindowTab('Preview Form');
        await expect(forms.previewForm).toBeVisible({timeout: 30_000});
        await expect(forms.previewForm.getByRole('heading', {name: title})).toBeVisible();
        await expect(forms.previewForm).toContainText(`${question}*`);
        await expect(forms.previewRadio('Yes')).toBeVisible();
        await expect(forms.previewRadio('No')).toBeVisible();
        await expect(forms.previewForm).toContainText('Other remarks');
        await expect(forms.previewForm.locator('textarea')).toHaveCount(1);
        await expect(forms.previewForm).not.toContainText(scratch);
        await forms.closeWindow();

        // Reloading the page (Rule 13e): "Title" changed and left (the
        // window's heading pressed), the page reloaded with the window
        // open: the browser's own leave-page question, accepted; the list
        // still reads "Method check" and nothing was posted.
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});
        await forms.titleInput.fill(`${title}, draft`);
        await forms.windowHeading().click();
        const askedBeforeReload = asked.messages.length;
        await settings.reloadAndOpen('Review Forms');
        expect(asked.types.slice(askedBeforeReload)).toEqual(['beforeunload']);
        await expect(forms.row(title)).toHaveCount(1, {timeout: 30_000});
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(formSaves.count).toBe(1);

        // Leaving the page (Rule 13e): "Edit" once, "Review Form", "Title"
        // changed to "Method check, draft" and left (the form notices a
        // change on blur), then the address of Settings › Website typed
        // with the window open: the browser's own leave-page question (a
        // beforeunload: its type is asserted, its words are the browser's),
        // accepted, and the page is Settings › Website. Reopened, the list
        // still reads "Method check", nothing was posted, and "Edit" once
        // shows the saved title; "Cancel" closes the window with no question.
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});
        await forms.titleInput.fill(`${title}, draft`);
        await forms.titleInput.blur();
        const askedBeforeLeave = asked.messages.length;
        await page.goto(`/index.php/${tag}/management/settings/website`);
        await expect.poll(() => asked.types.slice(askedBeforeLeave), {timeout: 30_000}).toEqual(['beforeunload']);
        await expect(page).toHaveURL(new RegExp(`/index\\.php/${tag}/management/settings/website`));
        await expect(page.getByRole('heading', {name: 'Website Settings', exact: true})).toBeVisible({timeout: 30_000});
        await settings.goto('Review Forms');
        await expect(forms.row(title)).toHaveCount(1, {timeout: 30_000});
        await expect(forms.row(`${title}, draft`)).toHaveCount(0);
        expect(formSaves.count).toBe(1);
        await forms.openFormEdit(title);
        await forms.openWindowTab('Review Form');
        await expect(forms.titleInput).toHaveValue(title, {timeout: 30_000});
        await forms.cancelFormWindow();
        expect(asked.types.slice(askedBeforeLeave)).toEqual(['beforeunload']);
        asked.stop();

        // Inactive: "Add Reviewer" has no "Review Form" list (control: the
        // same form's review type radios are there).
        let modal = await openRequestForm(page, tag, submissionId, reviewer.name);
        await expect(reviewMethodRadios(modal).first()).toBeVisible();
        await expect(reviewFormList(modal)).toHaveCount(0);
        await closeRequestForm(modal);

        // Tick "Active" › "OK": the notice, and the list now offers the form.
        await settings.goto('Review Forms');
        await forms.activeBox(forms.row(title).first()).click();
        await forms.answerConfirm(ACTIVATE_FORM, 'OK');
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.activeBox(forms.row(title).first())).toBeChecked();
        modal = await openRequestForm(page, tag, submissionId, reviewer.name);
        await expect(reviewFormList(modal)).toBeVisible({timeout: 30_000});
        await expect(reviewFormList(modal).locator('option')).toHaveText([NONE_FORM, title]);
        await expect(reviewFormList(modal).locator('option:checked')).toHaveText(NONE_FORM);
    });

    test('S7: a form in use is frozen', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const title = 'Method check';
        const items = ['Is the method sound?', 'Other remarks'];
        // The Reviewer's open request carries the form, and so does a second
        // Reviewer's submitted review (a seeded one refuses a form with a
        // required item, so none is); a spare reviewer for the Add Reviewer
        // control at the end.
        const {manager, reviewers: [carrier, completed], spare, submissionId} = await seedPress(ompApi, tag, {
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
        const settings = new PressReviewSettingsPage(page, tag);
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

        // "Preview": the window headed "Preview" on "Preview Form", the other two greyed:
        // pressing them leaves "Preview Form" the open tab.
        await forms.control(controls, 'Preview').click();
        await expect(forms.windowHeading()).toHaveText('Preview', {timeout: 30_000});
        await expect(forms.windowTab('Preview Form')).toHaveAttribute('aria-selected', 'true', {timeout: 30_000});
        await expect(forms.windowTab('Review Form')).toHaveAttribute('aria-disabled', 'true');
        await expect(forms.windowTab('Form Items')).toHaveAttribute('aria-disabled', 'true');
        await expect(forms.previewForm).toContainText(items[0]);
        for (const name of ['Review Form', 'Form Items']) {
            await forms.pressGreyedWindowTab(name);
            await waitForJQueryIdle(page);
            await expect(forms.windowTab(name)).toHaveAttribute('aria-selected', 'false');
            await expect(forms.windowTab('Preview Form')).toHaveAttribute('aria-selected', 'true');
        }
        await expect(forms.previewForm).toBeVisible();
        await expect(forms.previewForm).toContainText(items[1]);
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

        // The open request's "Edit" window: "Method check" selected, not
        // the first entry "None / Free Form Review"; closed without saving.
        let workflow = await openEditorial(page, tag, submissionId);
        let editModal = await openEditReview(page, reviewerRow(workflow, carrier.name));
        await expect(reviewFormSelect(editModal)).toBeVisible({timeout: 30_000});
        await expect(reviewFormSelect(editModal).locator('option').first()).toHaveText(NONE_FORM);
        await expect(reviewFormSelected(editModal)).toHaveText(title);
        await cancelEditReview(page, editModal);

        // The completed request's "Edit" window has no "Review Form" list,
        // though the form is active (control: the same window's "Review
        // Type" group, and the other window's list just read).
        editModal = await openEditReview(page, reviewerRow(workflow, completed.name));
        await expect(editModal.getByText('Review Type')).toBeVisible();
        await expect(reviewFormSelect(editModal)).toHaveCount(0);
        await cancelEditReview(page, editModal);

        // Deactivate while carried: the question, "OK", the notice and the
        // tick gone (A2 is passed by: only the scenario's sentence is read).
        await settings.goto('Review Forms');
        await forms.activeBox(forms.row(title).first()).click();
        await forms.answerConfirm(DEACTIVATE_FORM, 'OK');
        await expect(forms.savedNotice()).toBeVisible({timeout: 30_000});
        await expect(forms.activeBox(forms.row(title).first())).not.toBeChecked();

        // The completed request after the deactivation: "OK" in its "Edit"
        // window leaves the form on the review, still "Completed" 1.
        workflow = await openEditorial(page, tag, submissionId);
        editModal = await openEditReview(page, reviewerRow(workflow, completed.name));
        await saveEditReview(editModal);
        await settings.goto('Review Forms');
        expect(await forms.rowCounts(forms.row(title).first())).toEqual({inReview: 1, completed: 1});
        await expect(forms.activeBox(forms.row(title).first())).not.toBeChecked();

        // The Reviewer's step 3 still shows "Method check" with its items
        // instead of the two free-text boxes.
        const reviewerPage = await (await asUser(carrier.username)).newPage();
        const wizard = pressWizard(reviewerPage, tag);
        await walkToStep3(wizard, submissionId);
        await expect(wizard.step3Form.getByText(title).first()).toBeVisible();
        await expect(formSection(wizard, items[0]).locator('fieldset[role="radiogroup"]')).toBeVisible();
        await expect(wizard.formRadio('Yes')).toBeVisible();
        await expect(wizard.formRadio('No')).toBeVisible();
        await expect(formSection(wizard, items[1]).locator('textarea')).toBeVisible();
        await expect(reviewerPage.locator('iframe[id^="comments"]')).toHaveCount(0);
        await expect(reviewerPage.getByText('For author and editor')).toHaveCount(0);
        await expect(reviewerPage.getByText('For editor only')).toHaveCount(0);

        // Control: the submission's "Add Reviewer" now has no "Review Form"
        // list, the copy being inactive (the review type radios are there).
        const addModal = await openRequestForm(page, tag, submissionId, spare.name);
        await expect(reviewMethodRadios(addModal).first()).toBeVisible();
        await expect(reviewFormList(addModal)).toHaveCount(0);
    });

    test('S8: deactivate and delete an unused form', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s8', testInfo);
        const title = 'Style check';
        // No request carries the form and none is seeded: the reviewer
        // stays in Add Reviewer's list for the "Review Form" reads.
        const {manager, spare: reviewer, submissionId} = await seedPress(ompApi, tag, {
            reviewForms: [{title, active: true, elements: [{question: 'Is the style consistent?', type: 'textarea'}]}],
            spare: true,
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const forms = settings.forms;

        // Control for the absence below: while the form is active the list
        // is offered, "Style check" under "None / Free Form Review".
        let modal = await openRequestForm(page, tag, submissionId, reviewer.name);
        await expect(reviewFormList(modal)).toBeVisible({timeout: 30_000});
        await expect(reviewFormList(modal).locator('option')).toHaveText([NONE_FORM, title]);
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
        modal = await openRequestForm(page, tag, submissionId, reviewer.name);
        await expect(reviewMethodRadios(modal).first()).toBeVisible();
        await expect(reviewFormList(modal)).toHaveCount(0);
        await closeRequestForm(modal);

        // "Delete" › "OK": the row is gone.
        await settings.goto('Review Forms');
        const controls = await forms.rowControls(forms.row(title).first());
        await forms.control(controls, 'Delete').click();
        await forms.answerConfirm(DELETE_FORM, 'OK');
        await expect(forms.row(title)).toHaveCount(0, {timeout: 30_000});
        await expect(forms.noItems).toBeVisible({timeout: 30_000});
    });

    test('S12: the other roles are refused the screen', async ({asUser}) => {
        test.slow();
        test.setTimeout(240_000);
        // Read-only on the seeded press: each role's own landing shows the
        // backend sidebar without a "Settings" group (its own group is the
        // control), and the typed Workflow Settings address lands on the
        // refusal.
        const refused = [
            {username: 'sectioneditor.ana', landing: `/index.php/${PK}/dashboard/editorial`},
            {username: 'assistant.rita', landing: `/index.php/${PK}/dashboard/editorial`},
            {username: 'reviewer.julia', landing: `/index.php/${PK}/dashboard/reviewAssignments`},
            {username: 'author.alex', landing: `/index.php/${PK}/dashboard/mySubmissions`},
        ];
        for (const {username, landing} of refused) {
            const page = await (await asUser(username)).newPage();
            const settings = new PressReviewSettingsPage(page, PK);
            await page.goto(landing);
            await expect(settings.sideNav().getByRole('region').first()).toBeVisible({timeout: 30_000});
            await expect(settings.settingsGroup()).toHaveCount(0);
            await expect(settings.settingsWord()).toHaveCount(0);
            await page.goto(settings.url());
            await expect(settings.accessDenied()).toBeVisible({timeout: 30_000});
            await expect(settings.heading).toHaveCount(0);
            await expect(settings.reviewTab).toHaveCount(0);
        }

        // Control: the Press Manager's sidebar has the collapsed "Settings"
        // group, which opened lists "Workflow", leading to the page with
        // its "Review" tab.
        const page = await (await asUser('manager.maya')).newPage();
        const settings = new PressReviewSettingsPage(page, PK);
        await page.goto(`/index.php/${PK}/dashboard/editorial`);
        await expect(settings.settingsGroup()).toBeVisible({timeout: 30_000});
        await expect(settings.sideNav().getByRole('link', {name: 'Workflow', exact: true})).toHaveCount(0);
        await settings.openFromSidebar();
        await expect(settings.reviewTab).toBeVisible();
        await expect(settings.accessDenied()).toHaveCount(0);
    });

    test('S13: a submitted review on a form with an item kept from the author', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s13', testInfo);
        const title = 'Method check';
        const items = ['Is the method sound?', 'Other remarks'];
        const remark = 'The sample is small.';
        const MINIMUM = minimumLine(1);
        // "Minimum Confirmed Reviews Required" at 1, the active form with
        // the second item's "Included in message to author" unticked, and
        // the Reviewer's accepted request carrying the form.
        const {manager, reviewers: [reviewer], submissionId} = await seedPress(ompApi, tag, {
            review: {numReviewsPerSubmission: 1},
            reviewForms: [{
                title,
                elements: [
                    {question: items[0], type: 'radiobuttons', options: ['Yes', 'No']},
                    {question: items[1], type: 'textarea', included: false},
                ],
            }],
            reviewers: [{status: 'accepted', reviewForm: title}],
        });

        // The form's row before the review: 1 / 0.
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const forms = settings.forms;
        await settings.goto('Review Forms');
        expect(await forms.rowCounts(forms.row(title).first())).toEqual({inReview: 1, completed: 0});

        // The Reviewer's step 3: the form's items instead of the two
        // free-text boxes; "Yes", the remark, no "Recommendation" list on
        // a press (control: "Submit Review" is there), submit and confirm.
        const reviewerPage = await (await asUser(reviewer.username)).newPage();
        const wizard = pressWizard(reviewerPage, tag);
        await walkToStep3(wizard, submissionId);
        await expect(wizard.step3Form.getByText(title).first()).toBeVisible();
        await expect(formSection(wizard, items[0]).locator('fieldset[role="radiogroup"]')).toBeVisible();
        await expect(wizard.formRadio('Yes')).toBeVisible();
        await expect(wizard.formRadio('No')).toBeVisible();
        const remarkBox = formSection(wizard, items[1]).locator('textarea');
        await expect(remarkBox).toBeVisible();
        await expect(reviewerPage.locator('iframe[id^="comments"]')).toHaveCount(0);
        await expect(reviewerPage.getByText('For author and editor')).toHaveCount(0);
        await wizard.formRadio('Yes').check();
        await remarkBox.fill(remark);
        await expect(wizard.submitReviewButton).toBeVisible();
        await expect(wizard.recommendationSelect).toHaveCount(0);
        await wizard.submitReview();
        await wizard.expectCompleted();

        // The form's row after the review: 0 / 1.
        await settings.goto('Review Forms');
        expect(await forms.rowCounts(forms.row(title).first())).toEqual({inReview: 0, completed: 1});

        // The round status opens with the minimum line; control: with the
        // review submitted and not yet confirmed, the line under it does
        // not read the "confirmed" sentence.
        const workflow = await openEditorial(page, tag, submissionId);
        await expectRoundStatusOpensWith(workflow, 1, MINIMUM);
        await expect.poll(async () => (await roundStatusLines(workflow, 1)).length, {timeout: 15_000}).toBeGreaterThan(1);
        await expect(roundStatusBox(workflow, 1).getByText(STATUS.minimumConfirmed, {exact: true})).toHaveCount(0);

        // "Read Review": the row reads "Review Submitted"; the window shows
        // both items with their answers, the unticked one included.
        const row = reviewerRow(workflow, reviewer.name);
        await expect(row).toContainText('Review Submitted');
        const review = await new ReadReviewWindow(page).openFromRow(row);
        await expect(review.question(items[0]).getByRole('radio', {name: 'Yes', exact: true})).toBeChecked();
        await expect(review.question(items[0]).getByRole('radio', {name: 'No', exact: true})).not.toBeChecked();
        await expect(review.answerBox(items[1])).toHaveValue(remark);

        // "Confirm": the row reads "Complete"; the round status keeps its
        // first line, with the "confirmed" sentence as the line under it.
        await review.confirm();
        await expect(row).toContainText('Complete', {timeout: 30_000});
        await expect(row).not.toContainText('Review Submitted');
        await expectRoundStatusLines(workflow, 1, [MINIMUM, STATUS.minimumConfirmed]);
    });

    test('S14: deciding below the minimum of confirmed reviews', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s14', testInfo);
        const MINIMUM = minimumLine(2);
        const {manager, author, reviewers: [first, second], submissionId} = await seedPress(ompApi, tag, {
            review: {numReviewsPerSubmission: 2},
            reviewers: [{status: 'completed'}, {status: 'declined'}],
        });
        // A second monograph in its second round, whose two reviews there
        // are submitted and confirmed.
        const confirmed = {status: 'completed', confirmed: true};
        const laterId = await seedMonograph(ompApi, tag, {
            submitter: author,
            title: `Second round ${tag}`,
            rounds: [
                [{username: first.username, status: 'completed'}],
                [{username: first.username, ...confirmed}, {username: second.username, ...confirmed}],
            ],
        });
        const page = await (await asUser(manager)).newPage();
        const desk = new DecisionWorkflow(page, tag);
        const question = desk.minimumReviewsDialog();

        // The first review confirmed: the minimum line with a second line
        // under it; after "Read Review" › "Confirm" the row reads
        // "Complete" and the minimum line stands alone.
        let workflow = await openEditorial(page, tag, submissionId);
        await expectRoundStatusOpensWith(workflow, 1, MINIMUM);
        await expect.poll(async () => (await roundStatusLines(workflow, 1)).length, {timeout: 15_000}).toBe(2);
        const firstRow = reviewerRow(workflow, first.name);
        const review = await new ReadReviewWindow(page).openFromRow(firstRow);
        await review.confirm();
        await expect(firstRow).toContainText('Complete', {timeout: 30_000});
        await expectRoundStatusLines(workflow, 1, [MINIMUM]);

        // The question, left: three decisions open the same window;
        // "Cancel" stays on the submission, the round status as before.
        for (const label of ['Request Revisions', 'Accept Submission', 'Create New Review Round']) {
            await pastWindowCloseSlot(page);
            await desk.pressExpectingMinimumDialog(label);
            await expect(question).toContainText(MINIMUM_NOT_MET);
            await desk.answerMinimumDialog('Cancel');
            await desk.expectPageTitle('External Review (Round 1)');
            await expect(requestRevisionsChoice(page)).toHaveCount(0);
            await expectRoundStatusLines(workflow, 1, [MINIMUM]);
        }

        // "Decline Submission" opens its own page at once, without the
        // window (bounded by that page's heading; the three presses above
        // are the control). Left unrecorded.
        await pastWindowCloseSlot(page);
        await desk.frame.actionButton('Decline Submission').click();
        await expect(page.getByRole('heading', {level: 1, name: /Decline Submission/})).toBeVisible({timeout: 30_000});
        await expect(page).toHaveURL(/\/decision\/record\//);
        await expect(question).toHaveCount(0);
        workflow = await openEditorial(page, tag, submissionId);
        await expectRoundStatusLines(workflow, 1, [MINIMUM]);

        // The declined request confirmed (on a press once a file is under
        // "Reviewer Files"): the row keeps reading "Request Declined" and
        // the minimum line still stands alone.
        const declinedRow = reviewerRow(workflow, second.name);
        await expect(declinedRow).toContainText('Request Declined');
        const details = await new ReadReviewWindow(page).openFromMenu(declinedRow);
        const fileName = `review-${tag}.txt`;
        await details.uploadFile({name: fileName, mimeType: 'text/plain', buffer: Buffer.from('A late note.')}, fileName);
        await details.confirm();
        workflow = await openEditorial(page, tag, submissionId);
        await expect(reviewerRow(workflow, second.name)).toContainText('Request Declined');
        await expectRoundStatusLines(workflow, 1, [MINIMUM]);

        // The question, passed: "Yes, Continue" opens the choice "Require
        // New Review Round"; the first option kept and the decision
        // recorded, the round status reads the minimum line and "Revisions
        // have been requested.".
        await desk.pressExpectingMinimumDialog('Request Revisions');
        await desk.answerMinimumDialog('Yes, Continue');
        const choice = requestRevisionsChoice(page);
        await expect(revisionsOption(choice, REVISIONS_OPTIONS.sameRound)).toBeChecked({timeout: 30_000});
        await expect(revisionsOption(choice, REVISIONS_OPTIONS.newRound)).not.toBeChecked();
        await choice.getByRole('button', {name: 'Next', exact: true}).click();
        await expect(page.getByRole('heading', {level: 1, name: /Request Revisions/})).toBeVisible({timeout: 30_000});
        await walkDecisionWizard(page);
        workflow = await openEditorial(page, tag, submissionId);
        await expectRoundStatusLines(workflow, 1, [MINIMUM, STATUS.revisionsRequested]);

        // Control: on the second monograph's round 2 the minimum is met
        // (its box opens with the minimum line), and "Request Revisions"
        // opens the choice at once, without the question.
        workflow = await openEditorial(page, tag, laterId);
        await desk.expectPageTitle('External Review (Round 2)');
        await expectRoundStatusLines(workflow, 2, [MINIMUM, STATUS.minimumConfirmed]);
        await desk.frame.actionButton('Request Revisions').click();
        await expect(choice.getByText('Require New Review Round')).toBeVisible({timeout: 30_000});
        await expect(revisionsOption(choice, REVISIONS_OPTIONS.sameRound)).toBeVisible();
        await expect(question).toHaveCount(0);

        // An earlier round: "Review Round 1" reads that the submission has
        // moved on, with no minimum line (round 2's, just read, is the
        // control).
        workflow = await openEditorial(page, tag, laterId);
        await desk.expectPageTitle('External Review (Round 2)');
        await selectRound(workflow, 1);
        await expect(primaryRegion(workflow).getByText(STATUS.advancedToNextRound)).toBeVisible({timeout: 30_000});
        await expect(primaryRegion(workflow).getByText(/Minimum number of confirmed reviews required/)).toHaveCount(0);
    });

    test('S15: automatic reminders before a due date', async ({asUser, ompApi, pkpMail, browser, baseURL}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s15', testInfo);
        const silentTag = makeTag('s15b', testInfo);
        const press = {manager: `mgr${tag}`, author: `au${tag}`};
        const contact = {contactName: `Contact ${tag}`, contactEmail: `contact${tag}@mail.test`};
        const weeks = {numWeeksPerResponse: 1, numWeeksPerReview: 1};
        const [unanswered, accepted, declined, revising, earlier] = [
            ['ra', 'Ada'], ['rb', 'Ben'], ['rc', 'Cleo'], ['rd', 'Dan'], ['re', 'Eve'],
        ].map(([key, given]) => externalReviewer(tag, key, given));
        await ompApi.createContext({
            tag,
            context: contact,
            review: {
                ...weeks,
                reviewerAccessKeysEnabled: true,
                numDaysBeforeReviewResponseReminderDue: 14,
                numDaysBeforeReviewSubmitReminderDue: 14,
            },
            users: [
                {username: press.manager, roles: ['manager']},
                {username: press.author, roles: ['author']},
                ...[unanswered, accepted, declined, revising, earlier].map((r) => r.user),
            ],
        });
        const submissionId = await seedMonograph(ompApi, tag, {
            submitter: press.author,
            title: `Monograph ${tag}`,
            rounds: [[
                {username: unanswered.username, status: 'invited'},
                {username: accepted.username, status: 'accepted'},
                {username: declined.username, status: 'declined'},
            ]],
        });
        await seedMonograph(ompApi, tag, {
            submitter: press.author,
            title: `Revising ${tag}`,
            decisions: ['requestRevisions'],
            rounds: [[{username: revising.username, status: 'invited'}]],
        });
        await seedMonograph(ompApi, tag, {
            submitter: press.author,
            title: `Second round ${tag}`,
            rounds: [[{username: earlier.username, status: 'invited'}], []],
        });
        // The second press: the same deadlines, all four sliders at "No
        // reminder set", one unanswered request.
        const silent = externalReviewer(silentTag, 'rf', 'Fay');
        await ompApi.createContext({
            tag: silentTag,
            review: weeks,
            users: [{username: `au${silentTag}`, roles: ['author']}, silent.user],
        });
        await seedMonograph(ompApi, silentTag, {
            submitter: `au${silentTag}`,
            title: `Monograph ${silentTag}`,
            rounds: [[{username: silent.username, status: 'invited'}]],
        });

        // The daily task, for the test's own two presses only; its emails
        // have been sent when the call answers.
        const runBoth = async () => {
            await ompApi.runTask({task: 'reviewReminder', context: tag});
            await ompApi.runTask({task: 'reviewReminder', context: silentTag});
        };
        await runBoth();

        // The unanswered request: one reminder, from the press's principal
        // contact; its link opens the request with no sign-in.
        const reminder = await pkpMail.find({to: unanswered.email, subject: REQUEST_REMINDER});
        expect(reminder.Subject).toBe(REQUEST_REMINDER);
        expect(reminder.From).toMatchObject({Address: contact.contactEmail, Name: contact.contactName});
        const outside = await signedOutPage(browser, baseURL);
        await outside.goto(oneClickLink((await pkpMail.fullMessage(reminder.ID)).HTML));
        const wizard = pressWizard(outside, tag);
        await wizard.expectOpen(`Monograph ${tag}`);
        await wizard.expectStep(1);
        await expect(wizard.acceptButton).toBeVisible();

        // The accepted request's reminder, and after "Request Revisions"
        // the fourth Reviewer's, the same email as the first's.
        const due = await pkpMail.find({to: accepted.email, subject: REVIEW_REMINDER});
        expect(due.Subject).toBe(REVIEW_REMINDER);
        const afterRevisions = await pkpMail.find({to: revising.email, subject: REQUEST_REMINDER});
        expect(afterRevisions.Subject).toBe(REQUEST_REMINDER);

        // The editor's screens: the "Activity Log" has the line for the
        // first and the second Reviewer and not for the third (read off the
        // same loaded list); the first's "History" lists "Reminder".
        const page = await (await asUser(press.manager)).newPage();
        const workflow = await openEditorial(page, tag, submissionId);
        const history = await openHistory(page, reviewerRow(workflow, unanswered.name));
        await expect(historyLines(history).filter({hasText: /Reminder\s*$/})).toHaveCount(1);
        await closeLegacyWindow(page, history);
        const log = new ActivityLogWindow(page, new WorkflowPage(page, tag));
        await pastWindowCloseSlot(page);
        await log.open();
        await expect
            .poll(async () => (await log.historyLines()).map((line) => line.event).filter((event) => event.includes('automatic reminder')).sort(), {timeout: 30_000})
            .toEqual([unanswered, accepted].map((r) => `An automatic reminder email was sent to to ${r.name} regarding their review assignment`).sort());

        // A second run: no further email for the three reminded ones.
        // Control: after both runs the third (declined), the fifth (an
        // earlier round) and the sixth (every slider at "No reminder set")
        // have none (the reminded ones' single email, counted the same way
        // after the same runs, is the control; the run's emails are sent
        // when it answers).
        await runBoth();
        for (const reviewer of [unanswered, accepted, revising]) {
            expect(await pkpMail.count({to: reviewer.email}), `${reviewer.name} has one email`).toBe(1);
        }
        for (const reviewer of [declined, earlier, silent]) {
            expect(await pkpMail.count({to: reviewer.email}), `${reviewer.name} has no email`).toBe(0);
        }
    });

    test('S16: guidance in two languages', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s16', testInfo);
        const EXTERNAL = GUIDELINE_BOXES.external.setting;
        const english = 'Judge the method first.';
        const french = "Évaluez d'abord la méthode.";
        const policy = 'Declare any funding link.';
        const {manager, reviewers: [reviewer], submissionId} = await seedPress(ompApi, tag, {
            context: TWO_LANGUAGES,
            reviewers: [{status: 'accepted'}],
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const guidance = settings.guidance;
        await settings.goto('Reviewer Guidance');

        // The switch: "French" beside "English" at the top, each of the
        // three boxes once; the globe reads "0/2 languages completed".
        // "French" opens a second box headed "French" to the right of each;
        // pressed again, they are hidden.
        await expect(guidance.languages()).toHaveCount(2);
        await expect(guidance.languages().filter({hasText: 'English'})).toHaveCount(1);
        await expect(guidance.languageSwitch('French')).toBeVisible();
        await expect(guidance.richBoxes()).toHaveCount(3);
        await expect(guidance.twinBoxes('fr_CA')).toHaveCount(0);
        await guidance.expectLanguagesCompleted(EXTERNAL, '0/2 languages completed');
        await guidance.showLanguage('French', 'fr_CA');
        await expect(guidance.richBoxes()).toHaveCount(6);
        await expect(guidance.twinBoxes('fr_CA')).toHaveCount(3);
        for (const setting of [GUIDELINE_BOXES.internal.setting, EXTERNAL, 'competingInterests']) {
            await expect(guidance.richHeading(setting, 'fr_CA')).toContainText('French');
            expect(await guidance.twinIsRightOf(setting, 'fr_CA'), `${setting}: the French box is to the right`).toBe(true);
        }
        await guidance.showLanguage('French', 'fr_CA', false);
        await expect(guidance.richBoxes()).toHaveCount(3);

        // One language each: the French guidelines, the English policy.
        await guidance.showLanguage('French', 'fr_CA');
        await guidance.typeInto(EXTERNAL, french, {locale: 'fr_CA'});
        await guidance.typeInto('competingInterests', policy);
        await guidance.save();
        await guidance.expectLanguagesCompleted(EXTERNAL, '1/2 languages completed');
        await guidance.expectLanguagesCompleted('competingInterests', '1/2 languages completed');

        // The Reviewer's screens in French: step 1's link opens the
        // policy in the main language, step 2 shows the French guidelines.
        const reviewerPage = await (await asUser(reviewer.username)).newPage();
        const wizard = pressWizard(reviewerPage, tag);
        const step2 = reviewerPage.locator('#reviewStep2Form');
        await reviewerPage.goto(wizardAddress(tag, 'fr_CA', submissionId));
        await wizard.expectStep(1);
        await expect(reviewerPage.locator('html')).toHaveAttribute('lang', /^fr/);
        await reviewerPage.locator('#reviewStep1Form a[id*="ompetingInterest"]').click();
        const policyWindow = reviewerPage.getByRole('dialog').filter({hasText: policy});
        await expect(policyWindow).toBeVisible({timeout: 30_000});
        await wizard.closeDialog(policyWindow);
        await stepSubmit(reviewerPage, 1).click();
        await wizard.expectStep(2);
        await expect(step2).toContainText(french);

        // In English, step 2 shows the French text, the only one filled.
        await reviewerPage.goto(wizardAddress(tag, 'en', submissionId));
        await wizard.expectStep(2);
        await expect(step2).toContainText('Reviewer Guidelines');
        await expect(step2).toContainText(french);

        // Both languages: the English text added and saved; reloaded, the
        // two boxes hold the two texts and the globe reads "2/2 …".
        await guidance.typeInto(EXTERNAL, english);
        await guidance.save();
        await settings.reloadAndOpen('Reviewer Guidance');
        await guidance.showLanguage('French', 'fr_CA');
        await guidance.expectText(EXTERNAL, english);
        await guidance.expectText(EXTERNAL, french, {locale: 'fr_CA'});
        await guidance.expectLanguagesCompleted(EXTERNAL, '2/2 languages completed');

        // The Reviewer's step 2 reads each language's own text.
        await reviewerPage.goto(wizardAddress(tag, 'en', submissionId));
        await wizard.expectStep(2);
        await expect(step2).toContainText(english);
        await expect(step2).not.toContainText(french);
        await reviewerPage.goto(wizardAddress(tag, 'fr_CA', submissionId));
        await wizard.expectStep(2);
        await expect(step2).toContainText(french);
        await expect(step2).not.toContainText(english);

        // Control: on the seeded press, with one form language, no
        // "French" at the top and every box once.
        const seededPage = await (await asUser('manager.maya')).newPage();
        const seeded = new PressReviewSettingsPage(seededPage, PK);
        await seeded.goto('Reviewer Guidance');
        await expect(seeded.guidance.richBoxes()).toHaveCount(3);
        await expect(seeded.guidance.languageSwitch('French')).toHaveCount(0);
        await expect(seeded.guidance.languages()).toHaveCount(0);
        await expect(seeded.guidance.twinBoxes('fr_CA')).toHaveCount(0);
    });

    test('S17: a review form in two languages', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s17', testInfo);
        const title = 'Method check';
        const {manager, reviewers: [reviewer], submissionId} = await seedPress(ompApi, tag, {
            context: TWO_LANGUAGES,
            reviewForms: [{
                title: {en: title, fr_CA: 'Grille de méthode'},
                elements: [
                    {
                        question: {en: 'Is the method sound?', fr_CA: 'La méthode est-elle solide ?'},
                        type: 'radiobuttons',
                        options: {en: ['Yes', 'No'], fr_CA: ['Oui', 'Non']},
                    },
                    {question: {en: 'Other remarks'}, type: 'textarea'},
                ],
            }],
            reviewers: [{status: 'accepted', reviewForm: title}],
        });
        const page = await (await asUser(manager)).newPage();
        const settings = new PressReviewSettingsPage(page, tag);
        const forms = settings.forms;
        await settings.goto('Review Forms');
        await recordNotices(page);

        // The French box: with the caret in "Title" a second box opens
        // under it with a grey "French" inside; both texts are saved.
        const titleFrench = forms.titleTwin('fr_CA');
        await forms.openCreateForm();
        await forms.titleInput.click();
        await expect(titleFrench).toBeVisible({timeout: 30_000});
        await expect(titleFrench).toHaveAttribute('placeholder', 'French');
        await expect(titleFrench).toHaveValue('');
        await forms.titleInput.fill('Style check');
        await titleFrench.fill('Grille de style');
        const formAt = await pageNow(page);
        expect(await forms.saveAndCloseFormWindow()).toBe(200);
        await expect.poll(async () => (await noticesShownSince(page, formAt)).texts, {timeout: 30_000}).toContain(SAVED);
        await expect(forms.row('Style check')).toHaveCount(1, {timeout: 30_000});

        // A new "Response Options" row: "Item" has its French box while the
        // caret is in it; the row "Add Item" adds has the one box, and its
        // French box opens once the row is fixed and its text pressed.
        await forms.openFormEdit('Style check');
        await forms.openWindowTab('Form Items');
        await forms.openCreateItem();
        await forms.awaitItemWindowReady();
        await forms.itemQuestionFrame('en').contentFrame().locator('body').click();
        await expect(forms.itemQuestionFrame('fr_CA')).toBeVisible({timeout: 30_000});
        await expect(forms.itemQuestionTwinLabel('fr_CA')).toHaveText(/French/);
        await forms.typeItemQuestion('Is the style clear?', 'en');
        await forms.typeItemQuestion('Le style est-il clair ?', 'fr_CA');
        await forms.itemWindowHeading().click();
        await forms.itemTypeSelect.selectOption({label: RADIO_TYPE});
        await forms.itemAddOptionLink.click();
        await expect(forms.openOptionBox('en')).toHaveCount(1, {timeout: 30_000});
        await waitForJQueryIdle(page);
        await forms.openOptionBox('en').click();
        await forms.openOptionBox('en').fill('Clear');
        await expect(forms.openOptionBox('fr_CA')).toHaveCount(0);
        await forms.openOptionBox('en').press('Enter');
        await waitForJQueryIdle(page);
        await forms.openResponseOption('Clear');
        await expect(forms.openOptionBox('fr_CA')).toBeVisible({timeout: 30_000});
        await forms.openOptionBox('fr_CA').fill('Clair');
        await forms.openOptionBox('fr_CA').press('Enter');
        await waitForJQueryIdle(page);
        await expect(forms.responseOptionLabels()).toHaveText(['Clear']);
        const itemAt = await pageNow(page);
        await forms.saveOpenItem();
        await expect.poll(async () => (await noticesShownSince(page, itemAt)).texts, {timeout: 30_000}).toContain(SAVED);
        await expect(forms.itemRow('Is the style clear?')).toHaveCount(1);
        await forms.closeWindow();

        // The Reviewer's screens in French: title, question and options in
        // French, the item with no French text in the main language.
        const reviewerPage = await (await asUser(reviewer.username)).newPage();
        const wizard = pressWizard(reviewerPage, tag);
        const step3 = wizard.step3Form;
        const expectForm = async ({shown, options, absent}) => {
            for (const text of shown) {
                await expect(step3).toContainText(text);
            }
            await expect(step3.getByRole('radio')).toHaveCount(options.length);
            for (const option of options) {
                await expect(wizard.formRadio(option)).toBeVisible();
            }
            await expect(formSection(wizard, 'Other remarks').locator('textarea')).toBeVisible();
            for (const text of absent) {
                await expect(step3).not.toContainText(text);
            }
        };
        await reviewerPage.goto(wizardAddress(tag, 'fr_CA', submissionId));
        await wizard.expectStep(1);
        await stepSubmit(reviewerPage, 1).click();
        await wizard.expectStep(2);
        await stepSubmit(reviewerPage, 2).click();
        await wizard.expectStep(3);
        await expectForm({
            shown: ['Grille de méthode', 'La méthode est-elle solide ?', 'Other remarks'],
            options: ['Oui', 'Non'],
            absent: [title, 'Is the method sound?'],
        });

        // In English, the main language's texts.
        await reviewerPage.goto(wizardAddress(tag, 'en', submissionId));
        await wizard.expectStep(3);
        await expectForm({
            shown: [title, 'Is the method sound?', 'Other remarks'],
            options: ['Yes', 'No'],
            absent: ['Grille de méthode', 'La méthode est-elle solide ?'],
        });

        // Control: on the seeded press, with one form language, the caret
        // in "Title" opens no second box (read after the time the box above
        // took to open, bounded by the caret being in the box); "Cancel".
        const seededPage = await (await asUser('manager.maya')).newPage();
        const seeded = new PressReviewSettingsPage(seededPage, PK);
        await seeded.goto('Review Forms');
        await seeded.forms.openCreateForm();
        await seeded.forms.titleInput.click();
        await expect(seeded.forms.titleInput).toBeFocused();
        await expect(seeded.forms.formFields.locator('input[name^="title["]')).toHaveCount(1);
        await expect(seeded.forms.titleTwin('fr_CA')).toHaveCount(0);
        await seeded.forms.cancelFormWindow();
    });
});
