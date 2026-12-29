// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U31-reviewer-suggestions.spec.js
 *
 * Reviewer suggestions — the OMP suite of stable-3_5_0, one test per
 * canonical scenario the spec runs on a press, in the press's words (press,
 * Press Manager, monograph, External Review, the "External Reviewer" role):
 * the common scenarios 1–4, 7 and 8, with External Review as the review
 * stage, and the press's own 5 (Internal Review). Scenario 6 is OPS's.
 * Spec: lines/stable-3_5_0/docs/specs/U31-reviewer-suggestions.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out):
 * - 🐞 A1, A5, A6, A7, A8, A9, A10, A11, A12, A13, A14, A15;
 *   ❓ A2, A3, A4, A16, OMP1.
 * S4 passes through A1 (an "Error" dialog is answered "OK" whenever one
 * stands in the way) and A5 (the inner form's "Add Reviewer" is pressed, and
 * neither its answer nor whether Nova is added is asserted). A "Select
 * Reviewer" button is found by its visible text (A8).
 *
 * Seeding: scenario endpoints only. Every scenario runs on a scratch press
 * with the setting on and throwaway accounts; publicknowledge (the setting
 * off) hosts only S1's control. An account once added as a reviewer holds
 * the role in the whole press, so the Create and Enroll paths have a person
 * each, and a typed username carries the tag (usernames are site-unique).
 * On screen: S8's switching of the setting, its own step. Mail is read per
 * fresh recipient plus the tag-bearing title (A8). Rows and entries are
 * found by name or address: neither list has a fixed order.
 */
const {test, expect} = require('../support/fixtures.js');
const appContext = require('../support/app.context.js');
const {WorkflowPage, ACCESS_DENIED} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {
    STEPS,
    wizardUrl,
    railEntry,
    currentRailStep,
    expectStep,
    FR,
    gotoStep,
    expectWizardOpen,
    continueTo,
    continueUntil,
    openReview,
    confirmSubmit,
    saveForLater,
} = require('../pages/SubmissionWizardPages.js');
const {
    reviewerPanel,
    reviewerRow,
    openAddReviewer,
    searchReviewerList,
} = require('../pages/ReviewerAssignmentPages.js');
const {decisionButton, walkDecisionWizard} = require('../pages/ReviewStagePages.js');
const {ReviewSettingsPage} = require('../../../../shared/playwright/pages/ReviewSettingsPages.js');
const {motionEnded} = require('../../../../shared/playwright/support/motion.js');
const {legacyLoadsSettled} = require('../../../../shared/playwright/support/legacy.js');
const {
    ReviewerSuggestionStep,
    ReviewerRequestWindow,
    SuggestedReviewersPanel,
    SuggestionList,
    DELETE_SUGGESTION_MESSAGE,
    ASSIGNED_NOTICE,
    CLOSE_QUESTION,
} = require('../../../../shared/playwright/pages/ReviewerSuggestionPages.js');

const PRESS = 'publicknowledge';
const PK_PREFIX = '/en';
const REVIEWER_ROLE = 'External Reviewer';
const REQUIRED = 'This field is required.';
/** The box of "Reviewer Suggestion at Submission" (Settings › Workflow › Review › "Setup"). */
const SUGGESTION_BOX = 'Allow authors to suggest potential reviewers at submission process';
/** The step's name on a wizard in French. */
const FR_SUGGESTIONS_STEP = "Personnes suggérées pour l'évaluation";
const REVIEW_REQUEST_SUBJECT = 'Manuscript Review Request';
const WELCOME_SUBJECT = 'Registration as Reviewer';
const EXTERNAL_ROUND_1 = 'External Review (Round 1)';
const EXTERNAL_ROUND_2 = 'External Review (Round 2)';
const INTERNAL_ROUND_1 = 'Internal Review (Round 1)';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u31${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** The scenarios' people, as the spec names them (address per submission). */
const KAY = (email) => ({
    givenName: 'Kay',
    familyName: 'Suggested',
    email,
    affiliation: 'Public Knowledge University',
    suggestionReason: 'Expert in open access publishing; no conflict of interest.',
});
const LEE = (email) => ({
    givenName: 'Lee',
    familyName: 'Second',
    email,
    affiliation: 'Second University',
    suggestionReason: 'Knows the corpus.',
});
const NOVA = (email) => ({
    givenName: 'Nova',
    familyName: 'Newcomer',
    email,
    affiliation: 'Newcomer Institute',
    suggestionReason: 'Fresh eyes on the method.',
});
const PAT = (email) => ({
    givenName: 'Pat',
    familyName: 'Peer',
    email,
    affiliation: 'Peer College',
    suggestionReason: 'Has reviewed for us before.',
});
const KIM = (email) => ({
    givenName: 'Kim',
    familyName: 'Kept',
    email,
    affiliation: 'Kept Institute',
    suggestionReason: 'Still pending after the round.',
});
const DEE = (email) => ({
    givenName: 'Dee',
    familyName: 'Declined',
    email,
    affiliation: 'Declined University',
    suggestionReason: 'Wrote on the same period.',
});
const DANA = (email) => ({
    givenName: 'Dana',
    familyName: 'Still',
    email,
    affiliation: 'Still College',
    suggestionReason: 'Knows the archive.',
});
const REMY = (email) => ({
    givenName: 'Remy',
    familyName: 'Round',
    email,
    affiliation: 'Round University',
    suggestionReason: 'Followed the project from the start.',
});

const fullName = (person) => `${person.givenName} ${person.familyName}`;
const mailOf = (username) => `${username}@mail.test`;

/** A scratch press with "Reviewer Suggestion at Submission" on. */
async function seedPress(ompApi, tag, users) {
    return ompApi.createContext({
        tag,
        review: {reviewerSuggestionEnabled: true},
        users,
    });
}

/**
 * A monograph standing in External Review on the scratch press: round 1
 * unless `reviewRounds` says otherwise, plus whatever `decisions` follow.
 */
async function seedInReview(ompApi, {tag, reviewers = [], decisions = [], reviewRounds = null, ...rest}) {
    return ompApi.createSubmission({
        tag,
        title: `Submission ${tag}`,
        decisions: ['skipInternalReview', ...decisions],
        reviewRounds: reviewRounds || [{stage: 'external', reviewers}],
        ...rest,
    });
}

/** The seeded round's menu key (`workflow_<stage>_<round id>`). */
const roundKey = (seed, round = 1) =>
    `workflow_${seed.reviewRounds[round - 1].stageId}_${seed.reviewRounds[round - 1].id}`;

/** The shared workflow frame with the press's labels ("External Review"). */
const workflowFor = (page, contextPath) => new WorkflowPage(page, contextPath, {appContext});

/**
 * The Reviewers panel's own "Add Reviewer" window, anchored on its
 * "Locate a Reviewer" list so the locator survives an inner window stacking
 * over it and closing again (the app helper's topModal would move).
 */
async function openAddReviewerWindow(page, workflow) {
    await openAddReviewer(page, workflow.dialog());
    const modal = page.getByRole('dialog').filter({has: page.locator('.listPanel--selectReviewer')});
    await expect(modal.locator('.listPanel--selectReviewer input.pkpSearch__input')).toBeVisible({timeout: 30_000});
    return modal;
}

/** The heading "Locate a Reviewer" in an Add Reviewer window. */
const locateHeading = (modal) => modal.getByRole('heading', {name: 'Locate a Reviewer', exact: true});

/** "Select a Reviewer from Reviewer Suggestions" stands above "Locate a Reviewer". */
async function expectListAboveLocate(modal, list) {
    await expect(list.heading()).toBeVisible();
    await expect(locateHeading(modal)).toBeVisible();
    await motionEnded(locateHeading(modal));
    const listBox = await list.heading().boundingBox();
    const locateBox = await locateHeading(modal).boundingBox();
    expect(listBox && locateBox && listBox.y < locateBox.y, 'suggestions list above Locate a Reviewer').toBe(true);
}

/**
 * Every question the browser itself asks on this page from now on, in order;
 * each is answered "OK".
 */
function recordQuestions(page) {
    const asked = [];
    page.on('dialog', async (dialog) => {
        asked.push(dialog.message());
        await dialog.accept();
    });
    return asked;
}

/**
 * Bring an open wizard to its "Reviewer Suggestions" step from the step it
 * opened on: by the rail from a later step, with "Continue" from an earlier.
 */
async function reachSuggestions(page) {
    await expectWizardOpen(page);
    await expect(page).toHaveURL(/#/);
    const current = (await currentRailStep(page).innerText()).trim();
    if (/Reviewer Suggestions$/.test(current)) {
        return;
    }
    if (/Review$/.test(current)) {
        await gotoStep(page, STEPS.reviewerSuggestions);
        return;
    }
    await continueUntil(page, STEPS.editors);
    await continueTo(page, STEPS.reviewerSuggestions);
}

/** Press a draft's "Complete submission" on the open list, and wait for its wizard. */
async function completeFromList(list, row) {
    await list.completeSubmissionButton(row).click();
    await list.page.waitForURL(/\/submission\?id=\d+/, {waitUntil: 'commit', timeout: 30_000});
    await expectWizardOpen(list.page);
}

/** The badge of an entry on the wizard's step (the affiliation). */
const badge = (entry) => entry.locator('.pkpBadge');

/** The wizard's rail, in order, without the numbers. */
async function expectRail(page, labels) {
    await expect(page.locator('.pkpSteps__buttons .pkpSteps__step__label')).toHaveText(
        labels.map((label) => new RegExp(`^\\s*(\\d+\\s*)?${label}\\s*$`))
    );
}

/** Tick or untick "Reviewer Suggestion at Submission" on its settings screen, and "Save". */
async function setSuggestions(page, contextPath, on) {
    const settings = new ReviewSettingsPage(page, contextPath);
    await settings.goto('Setup');
    const box = settings.setup.checkbox(SUGGESTION_BOX);
    await expect(box).toBeChecked({checked: !on, timeout: 30_000});
    await box.setChecked(on);
    await settings.setup.save();
}

/** The panel's rows carry the person's initials, name, affiliation and reason. */
async function expectPanelRow(row, person) {
    await expect(row).toContainText(`${person.givenName[0]}${person.familyName[0]}`);
    await expect(row).toContainText(fullName(person));
    await expect(row).toContainText(person.affiliation);
    await expect(row).toContainText(person.suggestionReason);
}

/** "Create New Reviewer", its four boxes filled from the suggestion and "Username" empty. */
async function expectCreateForm(request, person) {
    await expect(request.createHeading()).toBeVisible();
    await expect(request.createGivenName()).toHaveValue(person.givenName);
    await expect(request.createFamilyName()).toHaveValue(person.familyName);
    await expect(request.createEmail()).toHaveValue(person.email);
    await expect(request.createAffiliation()).toHaveValue(person.affiliation);
    await expect(request.username()).toHaveValue('');
}

test.describe('reviewer-suggestions', () => {
    test('S1: the author suggests reviewers on a draft', {tag: '@smoke'}, async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s1', testInfo);
        const author = `au${tag}`;
        const otherAuthor = `ao${tag}`;
        const manager = `mgr${tag}`;
        const seriesEditor = `se${tag}`;
        const kayEmail = 'kay.suggested@mail.test';
        const leeEmail = 'lee.second@mail.test';
        const patEmail = 'pat.peer@mail.test';
        await seedPress(ompApi, tag, [
            {username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'},
            {username: otherAuthor, roles: ['author'], givenName: 'Otto', familyName: 'Other'},
            {username: manager, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: seriesEditor, roles: ['sectionEditor'], givenName: 'Sid', familyName: 'Series'},
        ]);
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Submission ${tag}`,
            submitted: false,
            files: [{file: 'article.pdf'}],
            participants: [{username: seriesEditor, role: 'sectionEditor'}],
        });
        // The same author's second draft, for "Submit" with no suggestion
        // (its title carries the tag apart from the first's, so a row read
        // by "Submission {tag}" stays unique).
        const second = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Second draft ${tag}`,
            submitted: false,
            files: [{file: 'article.pdf'}],
        });

        const authorPage = await (await asUser(author)).newPage();
        const questions = recordQuestions(authorPage);
        const step = new ReviewerSuggestionStep(authorPage);
        await authorPage.goto(wizardUrl(tag, submissionId));
        await expectWizardOpen(authorPage);

        // The step sits between "For the Editors" and "Review" on the rail.
        await expectRail(authorPage, [
            STEPS.details,
            STEPS.files,
            STEPS.contributors,
            STEPS.editors,
            STEPS.reviewerSuggestions,
            STEPS.review,
        ]);
        await continueUntil(authorPage, STEPS.editors);
        await continueTo(authorPage, STEPS.reviewerSuggestions);

        // The guidance beside the panel; the empty panel with its button.
        await expect(step.guidance()).toBeVisible();
        await step.expectGuidanceBesidePanel();
        await expect(step.panelHeading()).toBeVisible();
        await expect(step.addButton()).toBeVisible();
        await expect(step.emptyText()).toBeVisible();
        await expect(step.entries()).toHaveCount(0);

        // The Review step's block warns, and its "Edit" returns to the step.
        await openReview(authorPage);
        await expect(step.reviewBlockWarning()).toBeVisible();
        await expect(step.reviewBlockEntries()).toHaveCount(0);
        await step.reviewBlockEditButton().click();
        await expectStep(authorPage, STEPS.reviewerSuggestions);
        await expect(step.addButton()).toBeVisible();

        // "Save" with every box empty: four required messages, the summary,
        // and "Save" held. Changing one flagged box clears that box's error
        // and leaves "Save" held; it comes back once every flagged box has
        // changed. With English alone under "Forms" the window has no
        // "French" button (S7's control; S7 finds one the same way).
        const kay = KAY(kayEmail);
        const addWindow = await step.openAdd();
        await expect(addWindow.saveButton()).toBeEnabled();
        await expect(addWindow.languageButton('French')).toHaveCount(0);
        await addWindow.saveButton().click();
        await expect(addWindow.errorSummary()).toHaveText(/Please correct 4 errors\./);
        await expect(addWindow.jumpToNextErrorButton()).toBeVisible();
        for (const label of ['Given Name', 'Email address', 'Affiliation', 'Reasons for suggesting reviewer']) {
            await expect(addWindow.fieldError(label), label).toHaveText(REQUIRED);
        }
        await expect(addWindow.fieldErrors().filter({hasText: REQUIRED})).toHaveCount(4);
        await expect(addWindow.saveButton()).toBeDisabled();
        await addWindow.givenName().fill(kay.givenName);
        await expect(addWindow.fieldError('Given Name')).toHaveCount(0);
        await expect(addWindow.fieldErrors().filter({hasText: REQUIRED})).toHaveCount(3);
        await expect(addWindow.errorSummary()).toHaveText(/Please correct 3 errors\./);
        await expect(addWindow.saveButton()).toBeDisabled();
        await addWindow.fill({familyName: kay.familyName, email: kay.email, affiliation: kay.affiliation});
        await expect(addWindow.fieldErrors().filter({hasText: REQUIRED})).toHaveCount(1);
        await expect(addWindow.saveButton()).toBeDisabled();
        await addWindow.fill({reason: kay.suggestionReason});
        await expect(addWindow.fieldErrors().filter({hasText: REQUIRED})).toHaveCount(0);
        await expect(addWindow.saveButton()).toBeEnabled();

        // Kay: saved, listed with badge, address and the two controls.
        await addWindow.save();
        const kayEntry = step.entry(kayEmail);
        await expect(kayEntry).toBeVisible();
        await expect(kayEntry).toContainText(fullName(kay));
        await expect(badge(kayEntry)).toHaveText(kay.affiliation);
        await expect(step.editButton(kayEntry)).toBeVisible();
        await expect(step.deleteButton(kayEntry)).toBeVisible();
        await expect(step.emptyText()).toHaveCount(0);

        // Lee, the same way.
        const lee = LEE(leeEmail);
        const addLee = await step.openAdd();
        await addLee.fill({
            givenName: lee.givenName,
            familyName: lee.familyName,
            email: lee.email,
            affiliation: lee.affiliation,
            reason: lee.suggestionReason,
        });
        await addLee.save();
        await expect(step.entry(leeEmail)).toContainText(fullName(lee));
        await expect(step.entries()).toHaveCount(2);

        // A malformed address, the other boxes empty: the required messages
        // come first and "Email address" has none; the rest filled, the
        // address is refused, with the count and the page notice.
        const sol = await step.openAdd();
        await sol.fill({email: 'kay.suggested'});
        await sol.saveButton().click();
        for (const label of ['Given Name', 'Affiliation', 'Reasons for suggesting reviewer']) {
            await expect(sol.fieldError(label), label).toHaveText(REQUIRED);
        }
        await expect(sol.fieldErrors()).toHaveCount(3);
        await expect(sol.fieldError('Email address')).toHaveCount(0);
        await sol.fill({
            givenName: 'Sol',
            familyName: 'Self',
            affiliation: 'Self University',
            reason: 'Works on the same corpus.',
        });
        await sol.saveButton().click();
        await expect(
            sol.pageNotice(
                'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.'
            )
        ).toBeVisible();
        await expect(sol.fieldError('Email address')).toHaveText('This is not a valid email address.');
        await expect(sol.errorSummary()).toHaveText(/Please correct one error\./);

        // Kay's address in the same window: the message clears, "Save" is
        // refused and the panel keeps two entries.
        await sol.email().fill(kayEmail);
        await expect(sol.fieldErrors()).toHaveCount(0);
        await sol.saveButton().click();
        await expect(sol.fieldError('Email address')).toHaveText('The email has already been taken.');
        await expect(sol.saveButton()).toBeDisabled();
        await expect(step.entries()).toHaveCount(2);

        // The Author's own address is accepted: "Sol Self" is the third.
        const ownEmail = mailOf(author);
        await sol.email().fill(ownEmail);
        await sol.save();
        await expect(step.entry(ownEmail)).toContainText('Sol Self');
        await expect(step.entries()).toHaveCount(3);

        // Edit Kay: the window is titled "Edit", prefilled. Closed without
        // "Save" after a change: no warning, neither the page's (the Delete
        // dialog below is the control, read the same way) nor the browser's
        // own, and the badge is unchanged.
        const edit = await step.openEdit(step.entry(kayEmail));
        await expect(edit.givenName()).toHaveValue(kay.givenName);
        await expect(edit.familyName()).toHaveValue(kay.familyName);
        await expect(edit.email()).toHaveValue(kayEmail);
        await expect(edit.affiliation()).toHaveValue(kay.affiliation);
        await expect(edit.reasonBody()).toContainText(kay.suggestionReason);
        await edit.affiliation().fill('Open University');
        await edit.close();
        await expect(authorPage.getByRole('dialog')).toHaveCount(0);
        expect(questions).toEqual([]);
        await expect(badge(step.entry(kayEmail))).toHaveText(kay.affiliation);

        // "Edit" again, the same change, and the page reloaded: no question,
        // the window gone, the badge unchanged.
        const editReloaded = await step.openEdit(step.entry(kayEmail));
        await editReloaded.affiliation().fill('Open University');
        await authorPage.reload();
        await reachSuggestions(authorPage);
        expect(questions).toEqual([]);
        await expect(step.entries()).toHaveCount(3);
        await expect(authorPage.getByRole('dialog')).toHaveCount(0);
        await expect(badge(step.entry(kayEmail))).toHaveText(kay.affiliation);

        // "Edit" again, change and "Save": the badge changes.
        const editAgain = await step.openEdit(step.entry(kayEmail));
        await expect(editAgain.affiliation()).toHaveValue(kay.affiliation);
        await editAgain.affiliation().fill('Open University');
        await editAgain.save();
        await expect(badge(step.entry(kayEmail))).toHaveText('Open University');

        // Delete Lee: "Cancel" keeps the entry, confirming removes it.
        const keep = await step.openDelete(step.entry(leeEmail));
        await expect(authorPage.getByRole('dialog')).toHaveCount(1);
        await expect(keep).toContainText(DELETE_SUGGESTION_MESSAGE);
        await keep.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(keep).toBeHidden();
        await expect(step.entry(leeEmail)).toHaveCount(1);
        const confirm = await step.openDelete(step.entry(leeEmail));
        await confirm.getByRole('button', {name: 'Delete Reviewer Suggestion', exact: true}).click();
        await expect(confirm).toBeHidden();
        await expect(step.entry(leeEmail)).toHaveCount(0);
        await expect(step.entries()).toHaveCount(2);

        // "Save for Later", then reopen from My Submissions: Kay is listed again.
        await saveForLater(authorPage);
        const mine = new MySubmissionsPage(authorPage, tag);
        await mine.goto();
        await mine.searchFor(tag);
        const draftRow = mine.row(`Submission ${tag}`);
        await expect(draftRow).toBeVisible({timeout: 30_000});
        await completeFromList(mine, draftRow);
        await reachSuggestions(authorPage);
        await expect(step.entry(kayEmail)).toContainText(fullName(kay));
        await expect(step.entries()).toHaveCount(2);
        const draftAddress = authorPage.url();

        // The Press Manager on the draft: the Editor Dashboard's "All in
        // submission stage" view lists it as "Incomplete" with one button,
        // "Complete submission", which opens the draft's wizard; its step
        // lists Kay with "Edit" and "Delete" and offers "Add Reviewer
        // Suggestion".
        const managerPage = await (await asUser(manager)).newPage();
        const dash = new EditorialDashboardPage(managerPage, tag);
        await dash.goto();
        await dash.openView('All in submission stage');
        await dash.searchFor(tag);
        const draftRowForManager = dash.row(`Submission ${tag}`);
        await expect(draftRowForManager).toBeVisible({timeout: 30_000});
        await expect(dash.stageCell(draftRowForManager)).toHaveText(/Incomplete/);
        await expect(dash.completeSubmissionButton(draftRowForManager)).toBeVisible();
        await expect(dash.viewButton(draftRowForManager)).toHaveCount(0);
        await expect(draftRowForManager.getByRole('button')).toHaveCount(1);
        await completeFromList(dash, draftRowForManager);
        const managerStep = new ReviewerSuggestionStep(managerPage);
        await reachSuggestions(managerPage);
        await expect(managerStep.entries()).toHaveCount(2);
        const kayForManager = managerStep.entry(kayEmail);
        await expect(kayForManager).toContainText(fullName(kay));
        await expect(managerStep.editButton(kayForManager)).toBeVisible();
        await expect(managerStep.deleteButton(kayForManager)).toBeVisible();
        await expect(managerStep.addButton()).toBeVisible();

        // The Series Editor assigned to the draft: "Assigned to me" lists it
        // and its "Complete submission" opens the wizard; on the step "Edit",
        // "Delete" and "Add Reviewer Suggestion" all work.
        const seriesPage = await (await asUser(seriesEditor)).newPage();
        const seriesDash = new EditorialDashboardPage(seriesPage, tag);
        await seriesDash.goto();
        await seriesDash.expectViewHeading('Assigned to me');
        await completeFromList(seriesDash, seriesDash.row(`Submission ${tag}`));
        const seriesStep = new ReviewerSuggestionStep(seriesPage);
        await reachSuggestions(seriesPage);
        const editSol = await seriesStep.openEdit(seriesStep.entry('Sol Self'));
        await editSol.affiliation().fill('Self College');
        await editSol.save();
        await expect(badge(seriesStep.entry('Sol Self'))).toHaveText('Self College');
        const removeSol = await seriesStep.openDelete(seriesStep.entry('Sol Self'));
        await removeSol.getByRole('button', {name: 'Delete Reviewer Suggestion', exact: true}).click();
        await expect(removeSol).toBeHidden();
        await expect(seriesStep.entry('Sol Self')).toHaveCount(0);
        const pat = {...PAT(patEmail), suggestionReason: 'Reviews in this field.'};
        const addPat = await seriesStep.openAdd();
        await addPat.fill({
            givenName: pat.givenName,
            familyName: pat.familyName,
            email: pat.email,
            affiliation: pat.affiliation,
            reason: pat.suggestionReason,
        });
        await addPat.save();
        await expect(seriesStep.entry(patEmail)).toContainText(fullName(pat));
        await expect(seriesStep.entries()).toHaveCount(2);

        // Another Author at the draft's address: the access-denied page, no
        // wizard (the same address opened it for the Author).
        const otherPage = await (await asUser(otherAuthor)).newPage();
        await workflowFor(otherPage, tag).expectAccessDeniedPage(draftAddress, ACCESS_DENIED.role);
        await expect(otherPage.locator('.pkpSteps__buttons')).toHaveCount(0);

        // The Author reopens the draft: Kay and Pat. The Review step's block
        // has name, address and affiliation of both, and no reason.
        await mine.goto();
        await mine.searchFor(tag);
        await expect(draftRow).toBeVisible({timeout: 30_000});
        await completeFromList(mine, draftRow);
        await reachSuggestions(authorPage);
        await expect(step.entries()).toHaveCount(2);
        await expect(step.entry(kayEmail)).toContainText(fullName(kay));
        await expect(step.entry(patEmail)).toContainText(fullName(pat));
        await openReview(authorPage);
        await expect(step.reviewBlockEditButton()).toBeVisible();
        await expect(step.reviewBlockEntries()).toHaveCount(2);
        const block = step.reviewBlock();
        for (const text of [fullName(kay), kayEmail, 'Open University', fullName(pat), patEmail, pat.affiliation]) {
            await expect(block).toContainText(text);
        }
        await expect(block).not.toContainText(kay.suggestionReason);
        await expect(block).not.toContainText(pat.suggestionReason);
        await expect(step.reviewBlockWarning()).toHaveCount(0);

        // Submit: the submission is in.
        await confirmSubmit(authorPage);

        // The second draft, nothing added on its step: the Review step's
        // block warns, and "Submit" goes through.
        await authorPage.goto(wizardUrl(tag, second.submissionId));
        await expectWizardOpen(authorPage);
        await continueUntil(authorPage, STEPS.editors);
        await continueTo(authorPage, STEPS.reviewerSuggestions);
        await expect(step.emptyText()).toBeVisible();
        await expect(step.entries()).toHaveCount(0);
        await openReview(authorPage);
        await expect(step.reviewBlockWarning()).toBeVisible();
        await expect(step.reviewBlockEntries()).toHaveCount(0);
        await confirmSubmit(authorPage);

        // The author's view of the first submission, opened from My
        // Submissions, shows no suggestions panel on any stage the menu
        // lists (the stage heading is each read's landmark).
        const authorWorkflow = workflowFor(authorPage, tag);
        const authorPanel = new SuggestedReviewersPanel(authorPage);
        await mine.goto();
        await mine.searchFor(tag);
        const submittedRow = mine.row(`Submission ${tag}`);
        await expect(submittedRow).toBeVisible({timeout: 30_000});
        await authorWorkflow.openFromRow(submittedRow, submissionId);
        await authorWorkflow.expectStageHeading('Submission');
        await expect(authorPanel.heading()).toHaveCount(0);
        const stages = await authorWorkflow.stageLabels();
        expect(stages, `author menu: ${stages.join(' | ')}`).toContain('External Review');
        for (const stage of stages.filter((label) => label !== 'Submission')) {
            await authorWorkflow.selectStage(stage);
            await expect(authorPanel.heading()).toHaveCount(0);
        }

        // Press Manager, Submission stage: the panel lists Kay and Pat, no
        // action on either row (the Participants row's own menu is the
        // control that such menus render here).
        const workflow = workflowFor(managerPage, tag);
        const panel = new SuggestedReviewersPanel(managerPage);
        await workflow.gotoEditorial(submissionId, {menuKey: 'workflow_1'});
        await workflow.expectStageHeading('Submission');
        await panel.loaded();
        await expect(panel.heading()).toBeVisible();
        await expect(panel.rows()).toHaveCount(2);
        for (const person of [{...kay, affiliation: 'Open University'}, pat]) {
            const row = panel.row(fullName(person));
            await expectPanelRow(row, person);
            await expect(row.getByRole('button')).toHaveCount(0);
        }
        await expect(managerPage.getByRole('button', {name: 'Ava Author More Actions', exact: true})).toBeVisible();

        // Control: on the seeded press (the setting off) a new draft's
        // wizard has no "Reviewer Suggestions" step.
        const control = await ompApi.createSubmission({
            tag: `${tag}c`,
            context: PRESS,
            submitter: 'author.alex',
            title: `Submission ${tag}c`,
            submitted: false,
        });
        const alexPage = await (await asUser('author.alex')).newPage();
        await alexPage.goto(wizardUrl(PRESS, control.submissionId, {localePrefix: PK_PREFIX}));
        await expectWizardOpen(alexPage);
        await expect(railEntry(alexPage, STEPS.editors)).toHaveCount(1);
        await expect(railEntry(alexPage, /Review\s*$/)).toHaveCount(1);
        await expect(railEntry(alexPage, STEPS.reviewerSuggestions)).toHaveCount(0);

        // … and on a monograph of the seeded press in External Review round
        // 1 (no suggestion can be seeded there) the Press Manager's
        // Submission and External Review stages show no "Reviewers
        // Suggested by Author" panel (Participants is the positive
        // control), and the Reviewers panel's "Add Reviewer" window opens
        // with "Locate a Reviewer" and no suggestions list.
        const controlInReview = await seedInReview(ompApi, {
            tag: `${tag}r`,
            context: PRESS,
            submitter: 'author.alex',
        });
        const mayaPage = await (await asUser('manager.maya')).newPage();
        const mayaWorkflow = workflowFor(mayaPage, PRESS);
        const mayaPanel = new SuggestedReviewersPanel(mayaPage);
        await mayaWorkflow.gotoEditorial(controlInReview.submissionId, {menuKey: 'workflow_1'});
        await mayaWorkflow.expectStageHeading('Submission');
        await expect(mayaWorkflow.participantsHeading()).toBeVisible();
        await expect(mayaPanel.heading()).toHaveCount(0);
        await mayaWorkflow.gotoEditorial(controlInReview.submissionId, {menuKey: roundKey(controlInReview)});
        await mayaWorkflow.expectStageHeading(EXTERNAL_ROUND_1);
        await expect(mayaWorkflow.participantsHeading()).toBeVisible();
        await expect(mayaPanel.heading()).toHaveCount(0);
        const mayaModal = await openAddReviewerWindow(mayaPage, mayaWorkflow);
        await expect(mayaModal.getByRole('heading', {name: 'Locate a Reviewer', exact: true})).toBeVisible();
        await expect(new SuggestionList(mayaPage, mayaModal).heading()).toHaveCount(0);
    });

    test('S2: the editor turns suggestions into reviewers from the panel', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const kayUser = `rev${tag}`;
        const remyUser = `rem${tag}`;
        const formerUser = `fo${tag}`;
        const readerUser = `rd${tag}`;
        const kay = KAY(mailOf(kayUser));
        const lee = LEE(mailOf(formerUser));
        const nova = NOVA(`nova.${tag}@mail.test`);
        const kim = KIM(`kim.${tag}@mail.test`);
        const dana = DANA(`dana.${tag}@mail.test`);
        const remy = REMY(mailOf(remyUser));
        await seedPress(ompApi, tag, [
            {username: manager, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'},
            {username: kayUser, roles: ['externalReviewer'], givenName: kay.givenName, familyName: kay.familyName},
            {username: remyUser, roles: ['externalReviewer'], givenName: remy.givenName, familyName: remy.familyName},
            // Lee's address belongs to a former reviewer under another name.
            {
                username: formerUser,
                roles: ['reader'],
                pastRoles: [{role: 'externalReviewer'}],
                givenName: 'Leona',
                familyName: 'Second',
            },
            {username: readerUser, roles: ['reader'], givenName: 'Rae', familyName: 'Reader'},
        ]);
        const base = {context: tag, submitter: author};
        const seed = await seedInReview(ompApi, {tag, ...base, reviewerSuggestions: [kay, lee, nova]});
        const copyediting = await seedInReview(ompApi, {
            tag: `${tag}k`,
            ...base,
            decisions: ['accept'],
            reviewerSuggestions: [kim],
        });
        const declined = await seedInReview(ompApi, {
            tag: `${tag}d`,
            ...base,
            decisions: ['decline'],
            reviewerSuggestions: [dana],
        });
        const twoRounds = await seedInReview(ompApi, {
            tag: `${tag}r`,
            ...base,
            reviewRounds: [
                {stage: 'external', reviewers: []},
                {stage: 'external', reviewers: []},
            ],
            reviewerSuggestions: [remy],
        });
        const control = await seedInReview(ompApi, {tag: `${tag}c`, ...base});
        const {submissionId} = seed;
        const key = roundKey(seed);

        const page = await (await asUser(manager)).newPage();
        const workflow = workflowFor(page, tag);
        const panel = new SuggestedReviewersPanel(page);
        const reviewers = () => workflow.dialog();
        const people = [kay, lee, nova];
        /** Land on a stage by its address, the panel's own list answered. */
        const openStage = async (id, menuKey, heading) => {
            await workflow.gotoEditorial(id, {menuKey});
            await workflow.expectStageHeading(heading);
            await panel.loaded();
            await expect(workflow.participantsHeading()).toBeVisible();
        };
        /** Submission stage: these people, no action on any row (the Participants row's menu is the control). */
        const expectSubmissionPanel = async (id, listed) => {
            await openStage(id, 'workflow_1', 'Submission');
            await expect(panel.heading()).toBeVisible();
            await expect(panel.rows()).toHaveCount(listed.length);
            for (const person of listed) {
                await expectPanelRow(panel.row(fullName(person)), person);
                await expect(panel.row(fullName(person)).getByRole('button')).toHaveCount(0);
            }
            await expect(page.getByRole('button', {name: 'Ava Author More Actions', exact: true})).toBeVisible();
        };
        /** The row's "…" menu holds "Add Reviewer" and nothing else. */
        const expectAddReviewerMenu = async (person) => {
            const items = await panel.openMenu(fullName(person));
            await expect(items).toHaveCount(1);
            await expect(items).toHaveText('Add Reviewer');
            await panel.moreActionsButton(fullName(person)).click();
            await expect(items).toHaveCount(0);
        };

        // Submission stage: all three listed, no action on any row.
        await expectSubmissionPanel(submissionId, people);

        // External Review: the same three, each with a "…" menu holding "Add Reviewer".
        await openStage(submissionId, key, EXTERNAL_ROUND_1);
        await expect(panel.rows()).toHaveCount(3);
        for (const person of people) {
            await expectAddReviewerMenu(person);
        }

        // Kay (an External Reviewer account): "Selected Reviewer" with her
        // name and no address, no "Locate a Reviewer", the "Review Request"
        // message and both dates filled. "Cancel" asks nothing and keeps her.
        let request = await panel.addReviewerFromRow(fullName(kay));
        await expect(request.selectedReviewerLabel()).toBeVisible();
        await expect(request.selectedReviewerName()).toHaveText(fullName(kay));
        await expect(request.dialog()).not.toContainText(kay.email);
        await expect(request.locateHeading()).toHaveCount(0);
        await expect(request.templateSelect().locator('option:checked')).toHaveText('Review Request');
        await expect(request.messageBody()).toContainText(/\w/);
        await expect(request.responseDueDate()).not.toHaveValue('');
        await expect(request.reviewDueDate()).not.toHaveValue('');
        await request.cancel();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(panel.row(fullName(kay))).toBeVisible();

        // Open it again, type at the end of the message and press the
        // "Close" arrow: it closes without asking and Kay stays.
        request = await panel.addReviewerFromRow(fullName(kay));
        await expect(request.selectedReviewerName()).toHaveText(fullName(kay));
        await request.appendToMessage('Please reply within a week.');
        await request.close();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(panel.row(fullName(kay))).toBeVisible();

        // Open it again and press "Add Reviewer": Kay joins the Reviewers
        // panel and leaves the suggestions at once, with no reload.
        request = await panel.addReviewerFromRow(fullName(kay));
        await expect(request.selectedReviewerName()).toHaveText(fullName(kay));
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(reviewers(), fullName(kay))).toBeVisible();
        await expect(panel.row(fullName(kay))).toHaveCount(0);
        await expect(panel.row(fullName(lee))).toBeVisible();
        await expect(panel.rows()).toHaveCount(2);

        // Lee's row, another user picked: "Enroll an Existing User as
        // Reviewer" holds the account's name, not the typed one, and the
        // press's "External Reviewer"; Rae picked instead joins the
        // Reviewers panel and Lee's row stays with its menu.
        const leona = `Leona Second (${lee.email})`;
        request = await panel.addReviewerFromRow(fullName(lee));
        await expect(request.enrollHeading()).toBeVisible();
        await expect(request.searchByName()).toHaveValue(leona);
        await expect(request.userGroupSelect().locator('option:checked')).toHaveText(REVIEWER_ROLE);
        await request.pickUser('Rae Reader');
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(reviewers(), 'Rae Reader')).toBeVisible();
        await expect(panel.rows()).toHaveCount(2);
        await expect(panel.row(fullName(lee))).toBeVisible();
        await expect(panel.moreActionsButton(fullName(lee))).toBeVisible();

        // Lee's row again, as before; "Add Reviewer" lists Leona and Lee's
        // row is gone.
        request = await panel.addReviewerFromRow(fullName(lee));
        await expect(request.enrollHeading()).toBeVisible();
        await expect(request.searchByName()).toHaveValue(leona);
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(reviewers(), 'Leona Second')).toBeVisible();
        await expect(panel.row(fullName(lee))).toHaveCount(0);
        await expect(panel.row(fullName(nova))).toBeVisible();

        // Nova's row, closed without adding: a typed "Username" makes the
        // "Close" arrow ask, one filled by "Suggest" does not; Nova stays.
        request = await panel.addReviewerFromRow(fullName(nova));
        await expectCreateForm(request, nova);
        await request.username().fill(`nova${tag}`);
        expect(await request.closeAsking()).toBe(CLOSE_QUESTION);
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(panel.row(fullName(nova))).toBeVisible();
        request = await panel.addReviewerFromRow(fullName(nova));
        await expectCreateForm(request, nova);
        await request.suggestUsername();
        await request.close();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(panel.row(fullName(nova))).toBeVisible();

        // Nova's row, "Email address" changed: the Reviewers panel lists
        // Nova while her row stays with its menu (Rule 11).
        request = await panel.addReviewerFromRow(fullName(nova));
        await expectCreateForm(request, nova);
        await request.createEmail().fill(`nova.other.${tag}@mail.test`);
        await request.username().fill(`novaother${tag}`);
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(reviewers(), fullName(nova))).toHaveCount(1);
        await expect(panel.rows()).toHaveCount(1);
        await expect(panel.row(fullName(nova))).toBeVisible();
        await expect(panel.moreActionsButton(fullName(nova))).toBeVisible();

        // Nova's row again, filled as before: an empty "Username" is refused
        // and Nova stays; a username adds her a second time and the panel
        // leaves the External Review stage.
        request = await panel.addReviewerFromRow(fullName(nova));
        await expectCreateForm(request, nova);
        await request.addReviewerButton().click();
        await expect(request.formError(REQUIRED)).toBeVisible();
        await expect(request.createHeading()).toBeVisible();
        await expect(panel.row(fullName(nova))).toBeVisible();
        await request.username().fill(`nova${tag}`);
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(reviewers(), fullName(nova))).toHaveCount(2);
        await expect(reviewerRow(reviewers(), fullName(kay))).toBeVisible();
        await expect(panel.heading()).toHaveCount(0);

        // Kay's mailbox holds the request; Nova's, at the suggested
        // address, the welcome and the request.
        await pkpMail.find({to: kay.email, subject: REVIEW_REQUEST_SUBJECT, contains: tag});
        await pkpMail.find({to: nova.email, subject: WELCOME_SUBJECT});
        await pkpMail.find({to: nova.email, subject: REVIEW_REQUEST_SUBJECT, contains: tag});

        // Submission stage again: still all three, no action on any row.
        await expectSubmissionPanel(submissionId, people);

        // A monograph moved on to Copyediting: External Review lists Kim
        // with no "…" menu, the Submission stage with no action either.
        await openStage(copyediting.submissionId, roundKey(copyediting), EXTERNAL_ROUND_1);
        await expect(panel.rows()).toHaveCount(1);
        await expectPanelRow(panel.row(fullName(kim)), kim);
        await expect(panel.row(fullName(kim)).getByRole('button')).toHaveCount(0);
        await expect(panel.moreActionsButton(fullName(kim))).toHaveCount(0);
        await expect(page.getByRole('button', {name: 'Ava Author More Actions', exact: true})).toBeVisible();
        await expectSubmissionPanel(copyediting.submissionId, [kim]);

        // One declined in review: Dana's row keeps its menu.
        await openStage(declined.submissionId, roundKey(declined), EXTERNAL_ROUND_1);
        await expect(panel.rows()).toHaveCount(1);
        await expectPanelRow(panel.row(fullName(dana)), dana);
        await expectAddReviewerMenu(dana);

        // Two rounds: both pages list Remy with the menu. "Add Reviewer" on
        // round 1's page adds to round 1, and the panel leaves both.
        await openStage(twoRounds.submissionId, roundKey(twoRounds, 2), EXTERNAL_ROUND_2);
        await expect(panel.rows()).toHaveCount(1);
        await expect(panel.moreActionsButton(fullName(remy))).toBeVisible();
        await openStage(twoRounds.submissionId, roundKey(twoRounds, 1), EXTERNAL_ROUND_1);
        await expect(panel.rows()).toHaveCount(1);
        request = await panel.addReviewerFromRow(fullName(remy));
        await expect(request.selectedReviewerName()).toHaveText(fullName(remy));
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(reviewers(), fullName(remy))).toBeVisible();
        await expect(panel.heading()).toHaveCount(0);
        await openStage(twoRounds.submissionId, roundKey(twoRounds, 2), EXTERNAL_ROUND_2);
        await expect(reviewerPanel(reviewers())).toContainText('No Items');
        await expect(reviewerRow(reviewers(), fullName(remy))).toHaveCount(0);
        await expect(panel.heading()).toHaveCount(0);

        // Control: a monograph with no suggestion shows the panel on neither stage.
        await openStage(control.submissionId, 'workflow_1', 'Submission');
        await expect(panel.heading()).toHaveCount(0);
        await openStage(control.submissionId, roundKey(control), EXTERNAL_ROUND_1);
        await expect(panel.heading()).toHaveCount(0);
    });

    test('S3: the suggestions list inside Add Reviewer', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const kayUser = `rev${tag}`;
        const deeUser = `dee${tag}`;
        const patUser = `pat${tag}`;
        const kay = KAY(mailOf(kayUser));
        const dee = DEE(mailOf(deeUser));
        const pat = PAT(mailOf(patUser));
        const nova = NOVA(`nova.${tag}@mail.test`);
        await seedPress(ompApi, tag, [
            {username: manager, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'},
            {username: kayUser, roles: ['externalReviewer'], givenName: kay.givenName, familyName: kay.familyName},
            {username: deeUser, roles: ['externalReviewer'], givenName: dee.givenName, familyName: dee.familyName},
            {username: patUser, roles: ['externalReviewer'], givenName: 'Patrick', familyName: 'Peer'},
        ]);
        // Kay and Dee are on the round from the start, so their suggestions stay pending.
        const seed = await seedInReview(ompApi, {
            tag,
            context: tag,
            submitter: author,
            reviewers: [
                {username: kayUser, status: 'invited'},
                {username: deeUser, status: 'declined'},
            ],
            reviewerSuggestions: [kay, dee, pat, nova],
        });
        const control = await seedInReview(ompApi, {tag: `${tag}c`, context: tag, submitter: author});

        const page = await (await asUser(manager)).newPage();
        const workflow = workflowFor(page, tag);
        const panel = new SuggestedReviewersPanel(page);
        const reviewers = () => workflow.dialog();
        await workflow.gotoEditorial(seed.submissionId, {menuKey: roundKey(seed)});
        await workflow.expectStageHeading(EXTERNAL_ROUND_1);

        // The list above "Locate a Reviewer": Pat and Nova selectable, Kay
        // and Dee with the assigned notice and no button.
        let modal = await openAddReviewerWindow(page, workflow);
        let list = new SuggestionList(page, modal);
        await expectListAboveLocate(modal, list);
        await expect(list.entries()).toHaveCount(4);
        for (const person of [pat, nova]) {
            const entry = list.entry(fullName(person));
            await expect(entry).toContainText(person.affiliation);
            await expect(entry).toContainText(person.suggestionReason);
            await expect(list.selectButton(entry)).toBeVisible();
            await expect(list.assignedNotice(entry)).toHaveCount(0);
        }
        for (const person of [kay, dee]) {
            const entry = list.entry(fullName(person));
            await expect(list.assignedNotice(entry)).toBeVisible();
            await expect(entry.locator('button')).toHaveCount(0);
        }

        // "Select Reviewer" on Pat: the same window turns into "Selected
        // Reviewer" with the name the author typed, "Change" and no address;
        // the Reviewers panel then lists the account's name.
        await list.select(fullName(pat));
        const request = new ReviewerRequestWindow(page);
        await request.expectOpen();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(1);
        await expect(request.selectedReviewerLabel()).toBeVisible();
        await expect(request.selectedReviewerName()).toHaveText(fullName(pat));
        await expect(request.changeLink()).toBeVisible();
        await expect(request.dialog()).not.toContainText(pat.email);
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(reviewers(), 'Patrick Peer')).toBeVisible();

        // Again: Pat's entry is gone. "Select Reviewer" on Nova stacks a
        // second window on "Create New Reviewer", prefilled.
        modal = await openAddReviewerWindow(page, workflow);
        list = new SuggestionList(page, modal);
        await expect(list.entry(fullName(nova))).toBeVisible();
        await expect(list.entry(fullName(pat))).toHaveCount(0);
        await list.select(fullName(nova));
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(2);
        const inner = new ReviewerRequestWindow(page);
        await inner.expectOpen();
        await expectCreateForm(inner, nova);

        // A username typed, then the inner window's "Cancel": it closes
        // without asking, Nova's entry keeps its "Select Reviewer";
        // reopened, "Username" is empty.
        await inner.username().fill(`nova${tag}`);
        await inner.cancel();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(1);
        await expect(list.selectButton(list.entry(fullName(nova)))).toBeVisible();
        await list.select(fullName(nova));
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(2);
        await inner.expectOpen();
        await expectCreateForm(inner, nova);

        // Another given name and address: Nora is added, Nova's entry stays
        // with its button, and "Locate a Reviewer", read as it stands (Kay is
        // the control), does not list Nora until the window is opened again.
        await inner.createGivenName().fill('Nora');
        await inner.createEmail().fill(`nora.${tag}@mail.test`);
        await inner.username().fill(`nora${tag}`);
        await inner.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(1);
        await legacyLoadsSettled(page);
        await expect(list.selectButton(list.entry(fullName(nova)))).toBeVisible();
        await expect(list.locatedEntry(fullName(kay))).toBeVisible();
        await expect(list.locatedEntry('Nora Newcomer')).toHaveCount(0);
        await new ReviewerRequestWindow(page).close();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        modal = await openAddReviewerWindow(page, workflow);
        list = new SuggestionList(page, modal);
        await expect(list.selectButton(list.entry(fullName(nova)))).toBeVisible();
        await expect(list.locatedEntry('Nora Newcomer')).toBeVisible();

        // Nova herself: the inner window closes, her entry leaves the list,
        // "Locate a Reviewer" has her as already assigned, and the outer
        // window stays open.
        await list.select(fullName(nova));
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(2);
        await inner.expectOpen();
        await expectCreateForm(inner, nova);
        await inner.username().fill(`nova${tag}`);
        await inner.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(1);
        await expect(list.entry(fullName(nova))).toHaveCount(0);
        await expect(list.assignedNotice(list.entry(fullName(kay)))).toBeVisible();
        await searchReviewerList(page, modal, nova.givenName);
        const located = list.locatedEntry(fullName(nova));
        await expect(located).toContainText(ASSIGNED_NOTICE);
        await expect(located.getByRole('button', {name: /^Select /})).toHaveCount(0);
        await expect(modal).toBeVisible();

        // The "Close" arrow: the Reviewers panel lists all five; External
        // Review's panel lists Kay and Dee alone, each with the menu.
        await new ReviewerRequestWindow(page).close();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        for (const name of [fullName(kay), fullName(dee), 'Patrick Peer', 'Nora Newcomer', fullName(nova)]) {
            await expect(reviewerRow(reviewers(), name)).toBeVisible();
        }
        await expect(panel.heading()).toBeVisible();
        await expect(panel.rows()).toHaveCount(2);
        for (const person of [kay, dee]) {
            await expect(panel.row(fullName(person))).toBeVisible();
            await expect(panel.moreActionsButton(fullName(person))).toBeVisible();
        }

        // Control: with no suggestion, Add Reviewer opens without the list.
        await workflow.gotoEditorial(control.submissionId, {menuKey: roundKey(control)});
        await workflow.expectStageHeading(EXTERNAL_ROUND_1);
        const controlModal = await openAddReviewerWindow(page, workflow);
        await expect(locateHeading(controlModal)).toBeVisible();
        await expect(new SuggestionList(page, controlModal).heading()).toHaveCount(0);
    });

    test('S4: the Funding Coordinator on a submission with suggestions', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const kayUser = `rev${tag}`;
        const funding = `fc${tag}`;
        const kay = KAY(mailOf(kayUser));
        const nova = NOVA(`nova.${tag}@mail.test`);
        await seedPress(ompApi, tag, [
            {username: manager, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'},
            {username: kayUser, roles: ['externalReviewer'], givenName: kay.givenName, familyName: kay.familyName},
            {username: funding, roles: ['funding'], givenName: 'Fay', familyName: 'Funding'},
        ]);
        const seed = await seedInReview(ompApi, {
            tag,
            context: tag,
            submitter: author,
            reviewerSuggestions: [kay, nova],
            participants: [{username: funding, role: 'funding'}],
        });
        const {submissionId} = seed;
        const key = roundKey(seed);

        // Whatever "Error" dialog stands in the way (A1) is answered "OK";
        // Playwright closes the browser's own alert (A5). Neither is asserted.
        const page = await (await asUser(funding)).newPage();
        const workflow = workflowFor(page, tag);
        await workflow.dismissErrorDialogsAsTheyCome();
        const reviewers = () => workflow.dialog();

        // Both stages open for this role (the panel's place is A1's).
        await workflow.gotoEditorial(submissionId, {menuKey: 'workflow_1'});
        await workflow.expectStageHeading('Submission');
        await expect(workflow.participantsHeading()).toBeVisible();
        await workflow.gotoEditorial(submissionId, {menuKey: key});
        await workflow.expectStageHeading(EXTERNAL_ROUND_1);
        await expect(reviewerPanel(reviewers())).toBeVisible({timeout: 30_000});

        // The Reviewers panel's own Add Reviewer offers both suggestions.
        let modal = await openAddReviewerWindow(page, workflow);
        let list = new SuggestionList(page, modal);
        await expect(list.heading()).toBeVisible();
        await expect(list.entries()).toHaveCount(2);
        for (const person of [kay, nova]) {
            await expect(list.selectButton(list.entry(fullName(person)))).toBeVisible();
        }

        // Kay: the same window turns into "Selected Reviewer" with "Change"
        // and no address; "Add Reviewer" adds her.
        await list.select(fullName(kay));
        const request = new ReviewerRequestWindow(page);
        await request.expectOpen();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(1);
        await expect(request.selectedReviewerLabel()).toBeVisible();
        await expect(request.selectedReviewerName()).toHaveText(fullName(kay));
        await expect(request.changeLink()).toBeVisible();
        await expect(request.dialog()).not.toContainText(kay.email);
        await request.submit();
        await expect(reviewerRow(reviewers(), fullName(kay))).toBeVisible({timeout: 30_000});
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);

        // Nova: the inner "Create New Reviewer" window, filled in; its "Add
        // Reviewer" is pressed and bounded by the grid's answer (A5: the
        // outcome is asserted neither way), then every window is closed.
        modal = await openAddReviewerWindow(page, workflow);
        list = new SuggestionList(page, modal);
        await expect(list.entry(fullName(nova))).toBeVisible();
        await list.select(fullName(nova));
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(2);
        const inner = new ReviewerRequestWindow(page);
        await inner.expectOpen();
        await expectCreateForm(inner, nova);
        await inner.username().fill(`nova${tag}`);
        await inner.submit();
        await legacyLoadsSettled(page);
        // Counted by their content: an "Error" dialog on top hides them from
        // a read by role.
        const windows = page
            .locator('[role="dialog"]')
            .filter({has: page.locator('.listPanel--selectReviewer, form#createReviewerForm')});
        for (let open = await windows.count(); open > 0; open--) {
            await new ReviewerRequestWindow(page).closeAsking();
            await expect(windows).toHaveCount(open - 1);
        }
        await expect(workflow.participantsHeading()).toBeVisible();

        // Control: the Press Manager meets no dialog. On External Review the
        // panel no longer lists Kay (Rule 11; whether Nova is still there is
        // A5's), the Submission stage lists both.
        const managerPage = await (await asUser(manager)).newPage();
        const managerWorkflow = workflowFor(managerPage, tag);
        const managerPanel = new SuggestedReviewersPanel(managerPage);
        await managerWorkflow.gotoEditorial(submissionId, {menuKey: key});
        await managerWorkflow.expectStageHeading(EXTERNAL_ROUND_1);
        await managerPanel.loaded();
        await expect(reviewerRow(managerWorkflow.dialog(), fullName(kay))).toBeVisible();
        await expect(managerWorkflow.errorDialog()).toHaveCount(0);
        await expect(managerPanel.row(fullName(kay))).toHaveCount(0);
        await managerWorkflow.gotoEditorial(submissionId, {menuKey: 'workflow_1'});
        await managerWorkflow.expectStageHeading('Submission');
        await managerPanel.loaded();
        await expect(managerPanel.heading()).toBeVisible();
        await expect(managerPanel.rows()).toHaveCount(2);
        await expect(managerPanel.row(fullName(kay))).toBeVisible();
        await expect(managerPanel.row(fullName(nova))).toBeVisible();
        await expect(managerWorkflow.errorDialog()).toHaveCount(0);
    });

    test('S5: Internal Review offers the list without the panel', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const kayUser = `rev${tag}`;
        const kay = KAY(mailOf(kayUser));
        const nova = NOVA(`nova.${tag}@mail.test`);
        await seedPress(ompApi, tag, [
            {username: manager, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'},
            {username: kayUser, roles: ['externalReviewer'], givenName: kay.givenName, familyName: kay.familyName},
        ]);
        const seed = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Submission ${tag}`,
            decisions: ['sendInternalReview'],
            reviewRounds: [{stage: 'internal', reviewers: []}],
            reviewerSuggestions: [nova, kay],
        });
        const {submissionId} = seed;
        const internalKey = roundKey(seed);

        const page = await (await asUser(manager)).newPage();
        const workflow = workflowFor(page, tag);
        const panel = new SuggestedReviewersPanel(page);
        const reviewers = () => workflow.dialog();

        // Internal Review: Participants render, no "Reviewers Suggested by
        // Author" panel.
        await workflow.gotoEditorial(submissionId, {menuKey: internalKey});
        await workflow.expectStageHeading(INTERNAL_ROUND_1);
        await expect(workflow.participantsHeading()).toBeVisible();
        await expect(reviewerPanel(reviewers())).toBeVisible();
        await expect(panel.heading()).toHaveCount(0);

        // Its Add Reviewer window still lists both above "Locate a Reviewer".
        const modal = await openAddReviewerWindow(page, workflow);
        const list = new SuggestionList(page, modal);
        await expectListAboveLocate(modal, list);
        await expect(list.entries()).toHaveCount(2);
        for (const person of [nova, kay]) {
            await expect(list.selectButton(list.entry(fullName(person)))).toBeVisible();
        }

        // "Select Reviewer" on Nova: a second window on "Create New Reviewer",
        // filled from the suggestion; a username adds her, the inner window
        // closes and her entry leaves the list.
        await list.select(fullName(nova));
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(2);
        const inner = new ReviewerRequestWindow(page);
        await inner.expectOpen();
        await expectCreateForm(inner, nova);
        await inner.username().fill(`nova${tag}`);
        await inner.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(1);
        await expect(list.entry(fullName(nova))).toHaveCount(0);
        await expect(list.entry(fullName(kay))).toBeVisible();

        // The "Close" arrow: the internal round's Reviewers panel lists Nova.
        await new ReviewerRequestWindow(page).close();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(reviewers(), fullName(nova))).toBeVisible();
        await expect(reviewerRow(reviewers(), fullName(kay))).toHaveCount(0);

        // Record "Send to External Review" and open External Review: the
        // panel lists Kay only, her row ending in the "…" menu with "Add
        // Reviewer".
        await decisionButton(reviewers(), 'Send to External Review').click();
        await page.waitForURL(/\/decision\//, {waitUntil: 'commit', timeout: 30_000});
        await walkDecisionWizard(page);
        await workflow.gotoEditorial(submissionId);
        await workflow.expectStageHeading(EXTERNAL_ROUND_1);
        await panel.loaded();
        await expect(panel.heading()).toBeVisible();
        await expect(panel.rows()).toHaveCount(1);
        await expect(panel.row(fullName(kay))).toBeVisible();
        await expect(panel.row(fullName(nova))).toHaveCount(0);
        const items = await panel.openMenu(fullName(kay));
        await expect(items).toHaveCount(1);
        await expect(items).toHaveText('Add Reviewer');
        await panel.moreActionsButton(fullName(kay)).click();
        await expect(items).toHaveCount(0);

        // The round's Reviewers panel starts empty; its Add Reviewer window
        // has Kay's entry alone under "Select a Reviewer from Reviewer
        // Suggestions".
        await expect(reviewerPanel(reviewers())).toContainText('No Items');
        await expect(reviewerRow(reviewers(), fullName(nova))).toHaveCount(0);
        await expect(reviewerRow(reviewers(), fullName(kay))).toHaveCount(0);
        const external = await openAddReviewerWindow(page, workflow);
        const externalList = new SuggestionList(page, external);
        await expect(externalList.heading()).toBeVisible();
        await expect(externalList.entries()).toHaveCount(1);
        await expect(externalList.entry(fullName(kay))).toBeVisible();
        await expect(externalList.selectButton(externalList.entry(fullName(kay)))).toBeVisible();
        await expect(externalList.entry(fullName(nova))).toHaveCount(0);
        await new ReviewerRequestWindow(page).close();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);

        // Control: the Submission stage's panel lists both, with no action,
        // so the missing panel is Internal Review's alone.
        await workflow.gotoEditorial(submissionId, {menuKey: 'workflow_1'});
        await workflow.expectStageHeading('Submission');
        await panel.loaded();
        await expect(panel.heading()).toBeVisible();
        await expect(panel.rows()).toHaveCount(2);
        for (const person of [nova, kay]) {
            await expect(panel.row(fullName(person))).toBeVisible();
            await expect(panel.row(fullName(person)).getByRole('button')).toHaveCount(0);
        }
        await expect(page.getByRole('button', {name: 'Ava Author More Actions', exact: true})).toBeVisible();
        await workflow.gotoEditorial(submissionId, {menuKey: internalKey});
        await workflow.expectStageHeading(INTERNAL_ROUND_1);
        await expect(workflow.participantsHeading()).toBeVisible();
        await expect(panel.heading()).toHaveCount(0);
    });

    test('S7: suggest a reviewer on a press with two form languages', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const author = `au${tag}`;
        await ompApi.createContext({
            tag,
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            review: {reviewerSuggestionEnabled: true},
            users: [{username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'}],
        });
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Submission ${tag}`,
            submitted: false,
            files: [{file: 'article.pdf'}],
        });
        const page = await (await asUser(author)).newPage();
        const step = new ReviewerSuggestionStep(page);
        await page.goto(wizardUrl(tag, submissionId, {localePrefix: '/en'}));
        await reachSuggestions(page);

        const FIELDS = ['givenName', 'familyName', 'affiliation', 'suggestionReason'];
        const expectBoxes = async (win, {french}) => {
            for (const field of FIELDS) {
                await expect(win.box(field, 'en'), `${field}, English`).toBeVisible();
                await expect(win.box(field, 'fr_CA'), `${field}, French`).toBeVisible({visible: french});
            }
            await expect(win.emailBoxes()).toHaveCount(1);
        };

        // The window opens with English boxes alone; "French" adds a French
        // box to four fields and takes them away again.
        const win = await step.openAdd();
        const french = win.languageButton('French');
        await expect(french).toBeVisible();
        await expectBoxes(win, {french: false});
        await french.click();
        await expectBoxes(win, {french: true});
        await french.click();
        await expectBoxes(win, {french: false});

        // French filled alone is refused under the English boxes.
        const email = 'camille.roy@mail.test';
        await french.click();
        await expectBoxes(win, {french: true});
        await win.box('givenName', 'fr_CA').fill('Camille');
        await win.box('affiliation', 'fr_CA').fill('Université Laval');
        await win.fillReasonIn('fr_CA', 'Elle connaît le domaine.');
        await win.email().fill(email);
        await win.saveButton().click();
        await expect(win.fieldErrors()).toHaveCount(3);
        for (const field of ['givenName', 'affiliation', 'suggestionReason']) {
            await expect(win.fieldErrorIn(field, 'en'), field).toHaveText(REQUIRED);
        }
        await expect(step.entries()).toHaveCount(0);

        // English filled too: the window closes and the panel lists Camille.
        await win.fill({givenName: 'Camille', affiliation: 'Laval University'});
        await win.fillReasonIn('en', 'Knows the field.');
        await win.save();
        await expect(step.entries()).toHaveCount(1);
        await expect(step.entry(email)).toContainText('Camille');
        await expect(badge(step.entry(email))).toHaveText('Laval University');

        // Screens in French: the same draft under /fr_CA; the window opens
        // with the French and the English boxes both on show. (A press with
        // English alone has no "French" button: S1.)
        await page.goto(wizardUrl(tag, submissionId, {localePrefix: '/fr_CA'}));
        await expectWizardOpen(page, FR);
        await continueUntil(page, FR.steps.editors, FR);
        await continueTo(page, FR_SUGGESTIONS_STEP, FR);
        await expectBoxes(await step.openAddInAnyLanguage(), {french: true});
    });

    test('S8: the setting switched off and on again', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s8', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const kay = KAY(`kay.${tag}@mail.test`);
        const nova = NOVA(`nova.${tag}@mail.test`);
        await seedPress(ompApi, tag, [
            {username: manager, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'},
        ]);
        await ompApi.createSubmission({
            tag: `${tag}d`,
            context: tag,
            submitter: author,
            title: `Draft ${tag}`,
            submitted: false,
            files: [{file: 'article.pdf'}],
            reviewerSuggestions: [kay],
        });
        const inReview = await seedInReview(ompApi, {
            tag,
            context: tag,
            submitter: author,
            reviewerSuggestions: [nova],
        });
        const {submissionId} = inReview;
        const key = roundKey(inReview);

        const page = await (await asUser(manager)).newPage();
        const workflow = workflowFor(page, tag);
        const panel = new SuggestedReviewersPanel(page);
        const step = new ReviewerSuggestionStep(page);
        const openStage = async (menuKey, heading) => {
            await workflow.gotoEditorial(submissionId, {menuKey});
            await workflow.expectStageHeading(heading);
            await expect(workflow.participantsHeading()).toBeVisible();
        };
        const expectNovaOnReview = async () => {
            await openStage(key, EXTERNAL_ROUND_1);
            await panel.loaded();
            await expect(panel.rows()).toHaveCount(1);
            await expect(panel.row(fullName(nova))).toBeVisible();
            await expect(panel.moreActionsButton(fullName(nova))).toBeVisible();
        };
        /** The draft's wizard, from the Editor Dashboard's "All in submission stage". */
        const openDraft = async () => {
            const dash = new EditorialDashboardPage(page, tag);
            await dash.goto();
            await dash.openView('All in submission stage');
            await completeFromList(dash, dash.row(`Draft ${tag}`));
        };

        // On: External Review lists Nova with her menu.
        await expectNovaOnReview();

        // Off: neither stage shows the panel (Participants is the control)
        // and the Add Reviewer window has "Locate a Reviewer" alone.
        await setSuggestions(page, tag, false);
        await openStage('workflow_1', 'Submission');
        await expect(panel.heading()).toHaveCount(0);
        await openStage(key, EXTERNAL_ROUND_1);
        await expect(reviewerPanel(workflow.dialog())).toBeVisible();
        await expect(panel.heading()).toHaveCount(0);
        const without = await openAddReviewerWindow(page, workflow);
        await expect(locateHeading(without)).toBeVisible();
        await expect(new SuggestionList(page, without).heading()).toHaveCount(0);

        // The draft's wizard has "For the Editors" and "Review" and no step
        // between them, and "Review" no such block (its "Files" is the control).
        await openDraft();
        await expectRail(page, [STEPS.details, STEPS.files, STEPS.contributors, STEPS.editors, STEPS.review]);
        await continueUntil(page, STEPS.editors);
        await openReview(page);
        await expect(step.reviewPanel('Files')).toBeVisible();
        await expect(step.reviewBlock()).toHaveCount(0);

        // On again: both stages, the Add Reviewer window, the step and the
        // Review block have their suggestions back.
        await setSuggestions(page, tag, true);
        await openStage('workflow_1', 'Submission');
        await panel.loaded();
        await expect(panel.rows()).toHaveCount(1);
        await expect(panel.row(fullName(nova))).toBeVisible();
        await expectNovaOnReview();
        const list = new SuggestionList(page, await openAddReviewerWindow(page, workflow));
        await expect(list.heading()).toBeVisible();
        await expect(list.entries()).toHaveCount(1);
        await expect(list.entry(fullName(nova))).toBeVisible();
        await openDraft();
        await reachSuggestions(page);
        await expect(step.entries()).toHaveCount(1);
        await expect(step.entry(kay.email)).toContainText(fullName(kay));
        await openReview(page);
        await expect(step.reviewBlockEntries()).toHaveCount(1);
        await expect(step.reviewBlock()).toContainText(fullName(kay));
    });
});
