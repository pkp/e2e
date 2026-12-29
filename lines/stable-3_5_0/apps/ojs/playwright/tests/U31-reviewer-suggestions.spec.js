// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U31-reviewer-suggestions.spec.js
 *
 * Reviewer suggestions on `stable-3_5_0`, OJS suite: one test per canonical
 * scenario the spec runs on OJS (1–4, 7, 8; 5 is OMP's, 6 OPS's).
 * Spec: lines/stable-3_5_0/docs/specs/U31-reviewer-suggestions.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out):
 * - A1–A16. S4 passes through A1's "Error" dialog with "OK" and through
 *   A5's refused "Add Reviewer", and asserts neither.
 *
 * Seeding: scenario endpoints only. Every scenario runs on a scratch journal
 * created with `review: {reviewerSuggestionEnabled: true}` and throwaway
 * users whose addresses carry app + test; publicknowledge (the setting off,
 * seed-facts) hosts only S1's control and stays untouched (PRINCIPLES A1).
 * Suggestions on submitted submissions come from `reviewerSuggestions[]`; an
 * address once turned into a reviewer holds the role for the whole journal,
 * so the Create and Enroll paths take a person of their own each. Drafts are
 * seeded with their file. The setting is switched on the screen in S8 alone,
 * where the switching is the scenario's own step. Mail is read per fresh
 * recipient plus the tag-bearing title (PRINCIPLES A8). Silence claims are
 * bounded by the row, response or landmark that would carry the effect. No
 * hard-coded waits.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage, ACCESS_DENIED} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {ReviewSettingsPage} = require('../../../../shared/playwright/pages/ReviewSettingsPages.js');
const {SubmissionWizardPage, FRENCH_LABELS, FIXTURE_PDF_NAME} = require('../pages/SubmissionWizardPage.js');
const {openAddReviewerModal, searchReviewerList} = require('../pages/ReviewStagePages.js');
const {closeMenu} = require('../../../../shared/playwright/support/menus.js');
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

const JOURNAL = 'publicknowledge';
const REVIEWER_ROLE = 'Reviewer';
const REQUIRED = 'This field is required.';
const NOT_SAVED = 'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.';
/** The box on Settings › Workflow › Review › "Setup" under "Reviewer Suggestion at Submission". */
const SUGGESTION_BOX = 'Allow authors to suggest potential reviewers at submission process';
/** The wizard's steps, the setting on. */
const STEPS = ['Details', 'Upload Files', 'Contributors', 'For the Editors', 'Reviewer Suggestions', 'Review'];
const REVIEW_REQUEST_SUBJECT = 'Invitation to review';
const WELCOME_SUBJECT = 'Registration as Reviewer';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u31${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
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
    affiliation: 'Declined College',
    suggestionReason: 'Wrote on the same method.',
});
const DANA = (email) => ({
    givenName: 'Dana',
    familyName: 'Still',
    email,
    affiliation: 'Still College',
    suggestionReason: 'Pending when the submission was declined.',
});
const REMY = (email) => ({
    givenName: 'Remy',
    familyName: 'Round',
    email,
    affiliation: 'Round University',
    suggestionReason: 'Can review either round.',
});

const fullName = (person) => `${person.givenName} ${person.familyName}`;
const mailOf = (username) => `${username}@mail.test`;

/** A scratch journal with "Reviewer Suggestion at Submission" on. */
async function seedJournal(ojsApi, tag, users, extra = {}) {
    return ojsApi.createContext({
        tag,
        review: {reviewerSuggestionEnabled: true},
        users,
        ...extra,
    });
}

/** An author's draft with its file on it, so that nothing holds back "Submit". */
async function seedDraft(ojsApi, {tag, context, submitter, title = `Submission ${tag}`, ...extra}) {
    return ojsApi.createSubmission({
        tag,
        context,
        submitter,
        title,
        submitted: false,
        files: [{file: FIXTURE_PDF_NAME}],
        ...extra,
    });
}

/**
 * Open a step of the wizard from wherever it stands: a draft opens on the
 * step it was saved on, else (and after a reload) on "Details", and a step
 * ahead is reached with "Continue" only.
 */
async function reachStep(wizard, name) {
    await expect(wizard.currentStepLabel()).toHaveText(/\S/);
    const current = (await wizard.currentStepLabel().innerText()).replace(/\s+/g, ' ').trim().replace(/^\d+\s*/, '');
    const from = STEPS.indexOf(current);
    expect(from, `the wizard stands on a known step ("${current}")`).toBeGreaterThanOrEqual(0);
    const to = STEPS.indexOf(name);
    if (from > to) {
        await wizard.gotoStep(name);
        return;
    }
    for (const next of STEPS.slice(from + 1, to + 1)) {
        await wizard.continueTo(next);
    }
    await wizard.expectStep(name);
}

/** The rail's step names, in order, without their numbers. */
async function railNames(page) {
    const labels = await page.locator('.pkpSteps__step__label').allTextContents();
    return labels.map((text) => text.replace(/\s+/g, ' ').replace(/^\d+\s*/, '').trim());
}

/** The Editor Dashboard's view lists the draft; its "Complete submission" opens the wizard. */
async function completeFromDashboard(page, contextPath, view, title) {
    const dash = new EditorialDashboardPage(page, contextPath);
    await dash.goto();
    await dash.openView(view);
    const row = dash.row(title);
    await expect(row).toBeVisible();
    await dash.completeSubmissionButton(row).click();
    const wizard = new SubmissionWizardPage(page, contextPath);
    await wizard.expectLoaded();
    return wizard;
}

/** The author's way back into a draft: My Submissions › "Complete submission". */
async function completeFromMySubmissions(wizard, mine, tag, title) {
    await mine.goto();
    await mine.searchFor(tag);
    const row = mine.row(title);
    await expect(row).toBeVisible();
    await mine.completeSubmissionButton(row).click();
    await wizard.expectLoaded();
}

/**
 * A submission standing in review round 1 on the scratch journal; with
 * `decisions: ['sendExternalReview', 'accept']` it has moved on to
 * Copyediting after that round (the U24 OJS suite's shape).
 */
async function seedInReview(ojsApi, {
    tag,
    context,
    submitter,
    reviewers = [],
    reviewerSuggestions,
    participants,
    decisions = ['sendExternalReview'],
    reviewRounds = [{reviewers}],
}) {
    return ojsApi.createSubmission({
        tag,
        context,
        submitter,
        title: `Submission ${tag}`,
        decisions,
        reviewRounds,
        ...(reviewerSuggestions ? {reviewerSuggestions} : {}),
        ...(participants ? {participants} : {}),
    });
}

/** The Review stage's menu key for the seeded round. */
const reviewKey = (seed) => `workflow_3_${seed.reviewRounds[0].id}`;

/** A row of the "Reviewers" panel table. */
function reviewerRow(workflow, name) {
    return workflow.panel('Reviewers').getByRole('row').filter({hasText: name});
}

/** Open the Review stage on the seeded round `n`, the suggestions list answered. */
async function openRound(workflow, panel, seed, n = 1) {
    await workflow.gotoEditorial(seed.submissionId, {menuKey: `workflow_3_${seed.reviewRounds[n - 1].id}`});
    await workflow.expectStageHeading(`Review (Round ${n})`);
    await panel.loaded();
}

/** Open the Submission stage, the suggestions list answered. */
async function openSubmissionStage(workflow, panel, seed) {
    await workflow.gotoEditorial(seed.submissionId, {menuKey: 'workflow_1'});
    await workflow.expectStageHeading('Submission');
    await panel.loaded();
}

/**
 * A row of the panel: initials, full name, affiliation and reason, and
 * either its "…" menu or no control at all.
 */
async function expectSuggestionRow(panel, person, {menu}) {
    const row = panel.row(fullName(person));
    await expect(row).toBeVisible();
    await expect(row).toContainText(`${person.givenName[0]}${person.familyName[0]}`);
    await expect(row).toContainText(person.affiliation);
    await expect(row).toContainText(person.suggestionReason);
    await expect(row.getByRole('button')).toHaveCount(menu ? 1 : 0);
    await expect(panel.moreActionsButton(fullName(person))).toHaveCount(menu ? 1 : 0);
}

/** "Create New Reviewer", its four boxes filled from the suggestion. */
async function expectCreateForm(request, person) {
    await expect(request.createHeading()).toBeVisible();
    await expect(request.createGivenName()).toHaveValue(person.givenName);
    await expect(request.createFamilyName()).toHaveValue(person.familyName);
    await expect(request.createEmail()).toHaveValue(person.email);
    await expect(request.createAffiliation()).toHaveValue(person.affiliation);
}

/** "Selected Reviewer" with a name and, in the window's text, no email address. */
async function expectSelected(request, name, email) {
    await expect(request.selectedReviewerLabel()).toBeVisible();
    await expect(request.selectedReviewerName()).toHaveText(name);
    await expect(request.dialog()).not.toContainText(email, {useInnerText: true});
    await expect(request.locateHeading()).toBeHidden();
}

/**
 * The "Reviewers Suggested by Author" heading sits below the Participants
 * heading, in the same column.
 */
async function expectUnderParticipants(workflow, panel) {
    const participants = await workflow.participantsHeading().boundingBox();
    const suggested = await panel.heading().boundingBox();
    expect(participants && suggested && participants.y < suggested.y, 'panel under Participants').toBe(true);
}

/** The row's "…" menu holds one action, "Add Reviewer"; left closed. */
async function expectAddReviewerMenu(page, panel, person) {
    const items = await panel.openMenu(fullName(person));
    await expect(items).toHaveCount(1);
    await expect(items).toHaveText('Add Reviewer');
    await closeMenu(page);
    await expect(items).toHaveCount(0);
}

/**
 * The setting off, on a submission in review: neither stage shows the panel
 * (Participants is there), and Add Reviewer opens with "Locate a Reviewer"
 * and no suggestions list. The panel is read again behind the open window,
 * once that window's own list has answered.
 */
async function expectNoSuggestions(page, contextPath, seed) {
    const workflow = new WorkflowPage(page, contextPath);
    const heading = new SuggestedReviewersPanel(page).heading();
    await workflow.gotoEditorial(seed.submissionId, {menuKey: 'workflow_1'});
    await workflow.expectStageHeading('Submission');
    await expect(workflow.participantsHeading()).toBeVisible();
    await expect(page.getByRole('button', {name: /More Actions$/}).first()).toBeVisible();
    await expect(heading).toHaveCount(0);
    await workflow.gotoEditorial(seed.submissionId, {menuKey: reviewKey(seed)});
    await workflow.expectStageHeading('Review (Round 1)');
    await expect(workflow.participantsHeading()).toBeVisible();
    await expect(workflow.panel('Reviewers')).toContainText('No Items');
    await expect(heading).toHaveCount(0);
    const modal = await openAddReviewerModal(page);
    await expect(modal.getByRole('heading', {name: 'Locate a Reviewer', exact: true})).toBeVisible();
    await expect(new SuggestionList(page, modal).heading()).toHaveCount(0);
    await expect(heading).toHaveCount(0);
}

test.describe('reviewer-suggestions', () => {
    test('S1: the author suggests reviewers on a draft', {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s1', testInfo);
        const author = `au${tag}`;
        const otherAuthor = `ot${tag}`;
        const manager = `mgr${tag}`;
        const sectionEditor = `se${tag}`;
        const kay = KAY('kay.suggested@mail.test');
        const lee = LEE('lee.second@mail.test');
        const pat = {...PAT('pat.peer@mail.test'), suggestionReason: 'Reviews in this field.'};
        const sol = {
            givenName: 'Sol',
            familyName: 'Self',
            email: mailOf(author),
            affiliation: 'Self University',
            suggestionReason: 'Works on the same corpus.',
        };
        const title = `Submission ${tag}`;
        await seedJournal(ojsApi, tag, [
            {username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'},
            {username: otherAuthor, roles: ['author'], givenName: 'Otto', familyName: 'Other'},
            {username: manager, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: sectionEditor, roles: ['sectionEditor'], givenName: 'Sid', familyName: 'Section'},
        ]);
        const {submissionId} = await seedDraft(ojsApi, {
            tag,
            context: tag,
            submitter: author,
            title,
            participants: [{username: sectionEditor, role: 'sectionEditor'}],
        });
        // The same author's second draft, for "Submit" with no suggestion
        // (its title carries the tag apart from the first's, so a row read
        // by "Submission {tag}" stays unique).
        const second = await seedDraft(ojsApi, {
            tag,
            context: tag,
            submitter: author,
            title: `Second draft ${tag}`,
        });

        const authorPage = await (await asUser(author)).newPage();
        const wizard = new SubmissionWizardPage(authorPage, tag);
        const step = new ReviewerSuggestionStep(authorPage);
        const mine = new MySubmissionsPage(authorPage, tag);

        // The step sits between "For the Editors" and "Review" on the rail.
        await wizard.goto(submissionId);
        expect(await railNames(authorPage)).toEqual(STEPS);
        await reachStep(wizard, 'Reviewer Suggestions');

        // Guidance beside the panel; the empty panel with its button.
        await expect(step.guidance()).toBeVisible();
        await expect(step.panelHeading()).toBeVisible();
        await expect(step.addButton()).toBeVisible();
        await expect(step.emptyText()).toBeVisible();
        await expect(step.entries()).toHaveCount(0);
        await step.expectGuidanceBesidePanel();

        // The Review step's block warns, and its "Edit" returns to the step.
        await wizard.continueToReview(submissionId);
        await expect(step.reviewBlockWarning()).toBeVisible();
        await expect(step.reviewBlockEntries()).toHaveCount(0);
        await step.reviewBlockEditButton().click();
        await wizard.expectStep('Reviewer Suggestions');

        // "Save" with every box empty: four required messages, the summary at
        // the foot, "Save" held. A changed box clears its own message and the
        // count drops; "Save" comes back with the last one. (The window has
        // no "French" button on this journal, S7's control.)
        const addWindow = await step.openAdd();
        await expect(addWindow.givenName()).toBeVisible();
        await expect(addWindow.languageButton('French')).toHaveCount(0);
        await addWindow.saveButton().click();
        await expect(addWindow.errorSummary()).toHaveText(/Please correct 4 errors\./);
        await expect(addWindow.jumpToNextErrorButton()).toBeVisible();
        for (const label of ['Given Name', 'Email address', 'Affiliation', 'Reasons for suggesting reviewer']) {
            await expect(addWindow.fieldError(label), label).toHaveText(REQUIRED);
        }
        await expect(addWindow.fieldErrors()).toHaveCount(4);
        await expect(addWindow.saveButton()).toBeDisabled();
        await addWindow.givenName().fill(kay.givenName);
        await expect(addWindow.fieldError('Given Name')).toHaveCount(0);
        await expect(addWindow.fieldErrors()).toHaveCount(3);
        await expect(addWindow.errorSummary()).toHaveText(/Please correct 3 errors\./);
        await expect(addWindow.saveButton()).toBeDisabled();
        await addWindow.fill({familyName: kay.familyName, email: kay.email, affiliation: kay.affiliation});
        await expect(addWindow.fieldErrors()).toHaveCount(1);
        await expect(addWindow.saveButton()).toBeDisabled();
        await addWindow.fill({reason: kay.suggestionReason});
        await expect(addWindow.fieldErrors()).toHaveCount(0);
        await expect(addWindow.errorSummary()).toHaveCount(0);
        await expect(addWindow.saveButton()).toBeEnabled();

        // Kay: saved, listed with badge, address and the two controls.
        await addWindow.save();
        const kayEntry = step.entry(kay.email);
        await expect(kayEntry).toBeVisible();
        await expect(kayEntry).toContainText(fullName(kay));
        await expect(kayEntry).toContainText(kay.affiliation);
        await expect(step.editButton(kayEntry)).toBeVisible();
        await expect(step.deleteButton(kayEntry)).toBeVisible();
        await expect(step.emptyText()).toHaveCount(0);

        // Lee, the same way.
        const addLee = await step.openAdd();
        await addLee.fill({...lee, reason: lee.suggestionReason});
        await addLee.save();
        await expect(step.entry(lee.email)).toContainText(fullName(lee));
        await expect(step.entries()).toHaveCount(2);

        // A malformed address with the other boxes empty: the required ones
        // are named, the address is not. Those filled, "Save" names the
        // address, at the foot and in the page notice.
        const addSol = await step.openAdd();
        await addSol.email().fill('kay.suggested');
        await addSol.saveButton().click();
        for (const label of ['Given Name', 'Affiliation', 'Reasons for suggesting reviewer']) {
            await expect(addSol.fieldError(label), label).toHaveText(REQUIRED);
        }
        await expect(addSol.fieldErrors()).toHaveCount(3);
        await expect(addSol.fieldError('Email address')).toHaveCount(0);
        await addSol.fill({
            givenName: sol.givenName,
            familyName: sol.familyName,
            affiliation: sol.affiliation,
            reason: sol.suggestionReason,
        });
        await expect(addSol.fieldErrors()).toHaveCount(0);
        await addSol.saveButton().click();
        await expect(addSol.pageNotice(NOT_SAVED)).toBeVisible();
        await expect(addSol.fieldError('Email address')).toHaveText('This is not a valid email address.');
        await expect(addSol.fieldErrors()).toHaveCount(1);
        await expect(addSol.errorSummary()).toHaveText(/Please correct one error\./);

        // Kay's address in the same window: the message clears, "Save" is
        // refused, the panel keeps two.
        await addSol.email().fill(kay.email);
        await expect(addSol.fieldError('Email address')).toHaveCount(0);
        await addSol.saveButton().click();
        await expect(addSol.fieldError('Email address')).toHaveText('The email has already been taken.');
        await expect(step.entries()).toHaveCount(2);

        // The author's own address: accepted, a third entry.
        await addSol.email().fill(sol.email);
        await addSol.save();
        await expect(step.entry(sol.email)).toContainText(fullName(sol));
        await expect(step.entries()).toHaveCount(3);

        // Edit Kay: the window is titled "Edit", prefilled. A change closed
        // without "Save" asks nothing (the window was the page's one dialog,
        // and none is left) and the badge stays.
        const openKayEdit = async () => {
            const edit = await step.openEdit(step.entry(kay.email));
            await expect(edit.affiliation()).toHaveValue(kay.affiliation);
            await edit.affiliation().fill('Open University');
            return edit;
        };
        const expectKayUnchanged = async () => {
            await expect(step.entry(kay.email)).toContainText(kay.affiliation);
            await expect(step.entry(kay.email)).not.toContainText('Open University');
        };
        let edit = await step.openEdit(step.entry(kay.email));
        await expect(edit.givenName()).toHaveValue(kay.givenName);
        await expect(edit.familyName()).toHaveValue(kay.familyName);
        await expect(edit.email()).toHaveValue(kay.email);
        await expect(edit.affiliation()).toHaveValue(kay.affiliation);
        await expect(edit.reasonBody()).toContainText(kay.suggestionReason);
        await edit.affiliation().fill('Open University');
        await expect(authorPage.getByRole('dialog')).toHaveCount(1);
        await edit.close();
        await expect(authorPage.getByRole('dialog')).toHaveCount(0);
        await expectKayUnchanged();

        // The same change dropped by a reload: no question (a browser
        // question is recorded and accepted, so it cannot hold the reload),
        // the window gone, the badge as it was.
        await openKayEdit();
        const reloadQuestions = [];
        const onDialog = async (dialog) => {
            reloadQuestions.push(`${dialog.type()}: ${dialog.message()}`);
            await dialog.accept();
        };
        authorPage.on('dialog', onDialog);
        await authorPage.reload();
        await wizard.expectLoaded();
        authorPage.off('dialog', onDialog);
        expect(reloadQuestions).toEqual([]);
        await reachStep(wizard, 'Reviewer Suggestions');
        await expect(step.entries()).toHaveCount(3);
        await expect(authorPage.getByRole('dialog')).toHaveCount(0);
        await expectKayUnchanged();

        // Saved, the badge changes.
        edit = await openKayEdit();
        await edit.save();
        await expect(step.entry(kay.email)).toContainText('Open University');
        await expect(step.entry(kay.email)).not.toContainText(kay.affiliation);

        // Delete Lee: "Cancel" keeps the entry, confirming removes it.
        const keep = await step.openDelete(step.entry(lee.email));
        await expect(keep).toContainText(DELETE_SUGGESTION_MESSAGE);
        await keep.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(keep).toBeHidden();
        await expect(step.entry(lee.email)).toHaveCount(1);
        const confirm = await step.openDelete(step.entry(lee.email));
        await confirm.getByRole('button', {name: 'Delete Reviewer Suggestion', exact: true}).click();
        await expect(confirm).toBeHidden();
        await expect(step.entry(lee.email)).toHaveCount(0);
        await expect(step.entries()).toHaveCount(2);

        // "Save for Later", then reopen from My Submissions: Kay is listed again.
        await wizard.saveForLater();
        await completeFromMySubmissions(wizard, mine, tag, title);
        await reachStep(wizard, 'Reviewer Suggestions');
        await expect(step.entry(kay.email)).toContainText(fullName(kay));
        await expect(step.entries()).toHaveCount(2);

        // The Journal Manager on the draft: the Editor Dashboard's "All in
        // submission stage" view lists it as "Incomplete" with one button,
        // "Complete submission", which opens the wizard; its step lists Kay
        // with "Edit" and "Delete" and offers "Add Reviewer Suggestion".
        const managerPage = await (await asUser(manager)).newPage();
        const dash = new EditorialDashboardPage(managerPage, tag);
        await dash.goto();
        await dash.openView('All in submission stage');
        const managerRow = dash.row(title);
        await expect(managerRow).toBeVisible();
        await expect(dash.stageCell(managerRow)).toHaveText(/^\s*Incomplete\s*$/);
        await expect(managerRow.getByRole('button')).toHaveCount(1);
        await dash.completeSubmissionButton(managerRow).click();
        const managerWizard = new SubmissionWizardPage(managerPage, tag);
        await managerWizard.expectLoaded();
        await reachStep(managerWizard, 'Reviewer Suggestions');
        const managerStep = new ReviewerSuggestionStep(managerPage);
        const managerKay = managerStep.entry(kay.email);
        await expect(managerKay).toContainText(fullName(kay));
        await expect(managerStep.editButton(managerKay)).toBeVisible();
        await expect(managerStep.deleteButton(managerKay)).toBeVisible();
        await expect(managerStep.addButton()).toBeVisible();

        // The assigned Section Editor: "Assigned to me" lists the draft;
        // its "Complete submission" opens the wizard, where an entry is
        // edited, deleted and added.
        const sectionPage = await (await asUser(sectionEditor)).newPage();
        const sectionWizard = await completeFromDashboard(sectionPage, tag, 'Assigned to me', title);
        await reachStep(sectionWizard, 'Reviewer Suggestions');
        const sectionStep = new ReviewerSuggestionStep(sectionPage);
        const solEdit = await sectionStep.openEdit(sectionStep.entry(sol.email));
        await expect(solEdit.affiliation()).toHaveValue(sol.affiliation);
        await solEdit.affiliation().fill('Self College');
        await solEdit.save();
        await expect(sectionStep.entry(sol.email)).toContainText('Self College');
        await expect(sectionStep.entry(sol.email)).not.toContainText(sol.affiliation);
        const solDelete = await sectionStep.openDelete(sectionStep.entry(sol.email));
        await solDelete.getByRole('button', {name: 'Delete Reviewer Suggestion', exact: true}).click();
        await expect(solDelete).toBeHidden();
        await expect(sectionStep.entry(sol.email)).toHaveCount(0);
        await expect(sectionStep.entry(kay.email)).toBeVisible();
        const addPat = await sectionStep.openAdd();
        await addPat.fill({...pat, reason: pat.suggestionReason});
        await addPat.save();
        await expect(sectionStep.entry(pat.email)).toContainText(fullName(pat));
        await expect(sectionStep.entries()).toHaveCount(2);

        // Another Author at the draft's address: the access-denied page, no wizard.
        const otherPage = await (await asUser(otherAuthor)).newPage();
        await new WorkflowPage(otherPage, tag).expectAccessDeniedPage(
            wizard.wizardUrl(submissionId),
            ACCESS_DENIED.role
        );
        await expect(otherPage.locator('.pkpSteps')).toHaveCount(0);

        // The author, on the draft again: both listed on the step; the Review
        // step's block shows name, address and affiliation, no reason.
        await completeFromMySubmissions(wizard, mine, tag, title);
        await reachStep(wizard, 'Reviewer Suggestions');
        await expect(step.entry(kay.email)).toContainText(fullName(kay));
        await expect(step.entry(pat.email)).toContainText(fullName(pat));
        await expect(step.entries()).toHaveCount(2);
        await wizard.continueToReview(submissionId);
        await expect(step.reviewBlockEditButton()).toBeVisible();
        await expect(step.reviewBlockEntries()).toHaveCount(2);
        const block = step.reviewBlock();
        for (const [person, affiliation] of [[kay, 'Open University'], [pat, pat.affiliation]]) {
            const entry = step.reviewBlockEntries().filter({hasText: person.email});
            await expect(entry).toContainText(fullName(person));
            await expect(entry).toContainText(affiliation);
            await expect(block).not.toContainText(person.suggestionReason);
        }
        await expect(step.reviewBlockWarning()).toHaveCount(0);

        // Submit: the submission is in.
        await wizard.submitAndConfirm();

        // "Submit" with no suggestion: the second draft, walked to "Review"
        // with nothing added on its step, warns and still submits.
        await wizard.goto(second.submissionId);
        await reachStep(wizard, 'Reviewer Suggestions');
        await expect(step.emptyText()).toBeVisible();
        await expect(step.entries()).toHaveCount(0);
        await wizard.continueToReview(second.submissionId);
        await expect(step.reviewBlockWarning()).toBeVisible();
        await expect(step.reviewBlockEntries()).toHaveCount(0);
        await wizard.submitAndConfirm();

        // The author's view after submitting: the first submission, opened
        // from My Submissions, shows no suggestions panel on any stage.
        await mine.goto();
        await mine.searchFor(tag);
        const firstRow = mine.row(title);
        await expect(firstRow).toBeVisible();
        await expect(mine.row(`Second draft ${tag}`)).toBeVisible();
        const authorWorkflow = new WorkflowPage(authorPage, tag);
        const authorPanel = new SuggestedReviewersPanel(authorPage);
        await authorWorkflow.openFromRow(firstRow, submissionId);
        await authorWorkflow.expectStageHeading('Submission');
        await expect(authorPanel.heading()).toHaveCount(0);
        for (const stage of ['Review', 'Copyediting', 'Production']) {
            await authorWorkflow.selectStage(stage);
            await expect(authorPanel.heading()).toHaveCount(0);
        }

        // Journal Manager, Submission stage: under Participants the panel
        // lists Kay and Pat, no action on either row (the participant's own
        // menu is the control).
        const workflow = new WorkflowPage(managerPage, tag);
        const panel = new SuggestedReviewersPanel(managerPage);
        await workflow.gotoEditorial(submissionId);
        await workflow.expectStageHeading('Submission');
        await panel.loaded();
        await expect(panel.heading()).toBeVisible();
        await expectUnderParticipants(workflow, panel);
        await expect(panel.rows()).toHaveCount(2);
        await expectSuggestionRow(panel, {...kay, affiliation: 'Open University'}, {menu: false});
        await expectSuggestionRow(panel, pat, {menu: false});
        await expect(managerPage.getByRole('button', {name: 'Ava Author More Actions', exact: true})).toBeVisible();

        // Control: on the seeded journal (the setting off) a new draft's
        // wizard has no "Reviewer Suggestions" step.
        const control = await ojsApi.createSubmission({
            tag: `${tag}c`,
            context: JOURNAL,
            submitter: 'author.alex',
            title: `Submission ${tag}c`,
            submitted: false,
        });
        const alexPage = await (await asUser('author.alex')).newPage();
        const controlWizard = new SubmissionWizardPage(alexPage, JOURNAL);
        await controlWizard.goto(control.submissionId);
        await expect(controlWizard.railEntry('For the Editors')).toHaveCount(1);
        await expect(controlWizard.railEntry('Review')).toHaveCount(1);
        await expect(controlWizard.railEntry('Reviewer Suggestions')).toHaveCount(0);

        // …and on a submission of that journal in review round 1, the
        // Journal Manager's Submission and Review stages show no "Reviewers
        // Suggested by Author" panel (Participants is there), and the
        // Reviewers panel's "Add Reviewer" window opens with "Locate a
        // Reviewer" and no suggestions list (the journal itself is unchanged).
        const inReview = await seedInReview(ojsApi, {tag: `${tag}r`, context: JOURNAL, submitter: 'author.alex'});
        const mayaPage = await (await asUser('manager.maya')).newPage();
        await expectNoSuggestions(mayaPage, JOURNAL, inReview);
    });

    test('S2: the editor turns suggestions into reviewers from the panel', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const reviewerUser = `rev${tag}`;
        const formerUser = `frm${tag}`;
        const readerUser = `rd${tag}`;
        const roundUser = `rnd${tag}`;
        const kay = KAY(mailOf(reviewerUser));
        const lee = LEE(mailOf(formerUser));
        const nova = NOVA(`nova.${tag}@mail.test`);
        const novaUsername = `nova${tag}`;
        // The second fresh address and username for Nova's "Email address"
        // change: no account and no suggestion of the journal carries them.
        const novaOtherEmail = `novaother.${tag}@mail.test`;
        const novaOtherUsername = `novaother${tag}`;
        const kim = KIM(`kim.${tag}@mail.test`);
        const dana = DANA(`dana.${tag}@mail.test`);
        const remy = REMY(mailOf(roundUser));
        const LEONA = 'Leona Second';
        const RAE = 'Rae Reader';
        await seedJournal(ojsApi, tag, [
            {username: manager, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'},
            {username: reviewerUser, roles: ['externalReviewer'], givenName: kay.givenName, familyName: kay.familyName},
            {
                username: formerUser,
                roles: ['reader'],
                pastRoles: [{role: 'externalReviewer'}],
                givenName: 'Leona',
                familyName: 'Second',
            },
            {username: readerUser, roles: ['reader'], givenName: 'Rae', familyName: 'Reader'},
            {username: roundUser, roles: ['externalReviewer'], givenName: remy.givenName, familyName: remy.familyName},
        ]);
        const base = {context: tag, submitter: author};
        const seed = await seedInReview(ojsApi, {...base, tag, reviewerSuggestions: [kay, lee, nova]});
        // Moved on to Copyediting after round 1, Kim's suggestion pending.
        const copyedit = await seedInReview(ojsApi, {
            ...base,
            tag: `${tag}k`,
            decisions: ['sendExternalReview', 'accept'],
            reviewerSuggestions: [kim],
        });
        // Declined in round 1, Dana's suggestion pending.
        const declined = await seedInReview(ojsApi, {
            ...base,
            tag: `${tag}d`,
            decisions: ['sendExternalReview', 'decline'],
            reviewerSuggestions: [dana],
        });
        // In round 2, Remy's suggestion pending.
        const twoRounds = await seedInReview(ojsApi, {
            ...base,
            tag: `${tag}t`,
            reviewRounds: [{reviewers: []}, {reviewers: []}],
            reviewerSuggestions: [remy],
        });
        const control = await seedInReview(ojsApi, {...base, tag: `${tag}c`});

        const page = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(page, tag);
        const panel = new SuggestedReviewersPanel(page);
        const participantMenu = page.getByRole('button', {name: 'Ava Author More Actions', exact: true});

        // Submission stage: under Participants all three listed, no action on
        // any row (the participant's own menu is the control).
        await openSubmissionStage(workflow, panel, seed);
        await expect(panel.heading()).toBeVisible();
        await expectUnderParticipants(workflow, panel);
        await expect(panel.rows()).toHaveCount(3);
        for (const person of [kay, lee, nova]) {
            await expectSuggestionRow(panel, person, {menu: false});
        }
        await expect(participantMenu).toBeVisible();

        // Review stage: the same three, each with a "…" menu holding "Add Reviewer".
        await openRound(workflow, panel, seed);
        await expect(panel.rows()).toHaveCount(3);
        for (const person of [kay, lee, nova]) {
            await expectSuggestionRow(panel, person, {menu: true});
            await expectAddReviewerMenu(page, panel, person);
        }

        // Kay (a Reviewer account): "Selected Reviewer", no email address, no
        // "Locate a Reviewer", the "Review Request" message and both dates
        // filled. "Cancel" asks nothing and keeps her.
        let request = await panel.addReviewerFromRow(fullName(kay));
        await expectSelected(request, fullName(kay), kay.email);
        await expect(request.templateSelect().locator('option:checked')).toHaveText('Review Request');
        await expect(request.messageBody()).toContainText(/\S/);
        await expect(request.responseDueDate()).not.toHaveValue('');
        await expect(request.reviewDueDate()).not.toHaveValue('');
        await request.cancel();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(panel.row(fullName(kay))).toBeVisible();

        // Open it again, type at the end of the "Review Request" message and
        // press the "Close" arrow: the window closes without asking and Kay
        // stays in the panel.
        request = await panel.addReviewerFromRow(fullName(kay));
        await expect(request.selectedReviewerName()).toHaveText(fullName(kay));
        await request.appendToMessage('Please reply within a week.');
        await request.close();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(workflow.header()).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(1);
        await expect(panel.row(fullName(kay))).toBeVisible();

        // Open it again and press "Add Reviewer": Kay joins the Reviewers
        // panel and leaves the suggestions at once, with no reload.
        request = await panel.addReviewerFromRow(fullName(kay));
        await expect(request.selectedReviewerName()).toHaveText(fullName(kay));
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(workflow, fullName(kay))).toBeVisible();
        await expect(panel.row(fullName(kay))).toHaveCount(0);
        await expect(panel.row(fullName(lee))).toBeVisible();
        await expect(panel.rows()).toHaveCount(2);

        // Lee (a former reviewer's account): "Enroll an Existing User as
        // Reviewer", "Search By Name" holding the account's name and address,
        // the journal's reviewer role set. Rae picked instead: she joins the
        // Reviewers panel and Lee's row stays, with its menu.
        const expectEnrollForm = async (window) => {
            await expect(window.enrollHeading()).toBeVisible();
            await expect(window.searchByName()).toHaveValue(`${LEONA} (${lee.email})`);
            await expect(window.userGroupSelect().locator('option:checked')).toHaveText(REVIEWER_ROLE);
        };
        request = await panel.addReviewerFromRow(fullName(lee));
        await expectEnrollForm(request);
        await request.pickUser(RAE);
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(workflow, RAE)).toBeVisible();
        await expect(reviewerRow(workflow, LEONA)).toHaveCount(0);
        await panel.loaded();
        await expect(panel.moreActionsButton(fullName(lee))).toBeVisible();
        await expect(panel.rows()).toHaveCount(2);

        // Lee's row again, the account kept: Leona joins, the row goes.
        request = await panel.addReviewerFromRow(fullName(lee));
        await expectEnrollForm(request);
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(workflow, LEONA)).toBeVisible();
        await expect(panel.row(fullName(lee))).toHaveCount(0);
        await expect(panel.row(fullName(nova))).toBeVisible();
        await expect(panel.rows()).toHaveCount(1);

        // Nova (no account), closed without adding: "Create New Reviewer",
        // prefilled. A typed "Username" makes "Close" ask; "OK" closes and
        // Nova stays. One filled by "Suggest" does not.
        request = await panel.addReviewerFromRow(fullName(nova));
        await expectCreateForm(request, nova);
        await request.username().fill(novaUsername);
        expect(await request.closeAsking()).toBe(CLOSE_QUESTION);
        await expect(panel.row(fullName(nova))).toBeVisible();
        request = await panel.addReviewerFromRow(fullName(nova));
        await expect(request.username()).toHaveValue('');
        await request.suggestUsername();
        await request.close();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(panel.row(fullName(nova))).toBeVisible();

        // Nova, "Email address" changed: with a second fresh address and a
        // username of its own, "Add Reviewer" lists Nova in the Reviewers
        // panel while her row stays, with its menu (Rule 11: the address
        // differs, so the suggestion is still pending).
        request = await panel.addReviewerFromRow(fullName(nova));
        await request.createEmail().fill(novaOtherEmail);
        await request.username().fill(novaOtherUsername);
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(workflow, fullName(nova))).toHaveCount(1);
        await panel.loaded();
        await expect(panel.heading()).toBeVisible();
        await expect(panel.rows()).toHaveCount(1);
        await expect(panel.moreActionsButton(fullName(nova))).toBeVisible();

        // Nova's row again: "Create New Reviewer", prefilled as before; an
        // empty "Username" is refused and Nova stays; a username adds her a
        // second time and the panel leaves the Review stage.
        request = await panel.addReviewerFromRow(fullName(nova));
        await expectCreateForm(request, nova);
        await expect(request.username()).toHaveValue('');
        await request.addReviewerButton().click();
        await expect(request.formError(REQUIRED)).toBeVisible();
        await expect(request.createHeading()).toBeVisible();
        await expect(panel.row(fullName(nova))).toBeVisible();
        await request.username().fill(novaUsername);
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(workflow, fullName(nova))).toHaveCount(2);
        for (const name of [fullName(kay), RAE, LEONA]) {
            await expect(reviewerRow(workflow, name)).toBeVisible();
        }
        await expect(panel.heading()).toHaveCount(0);

        // Kay's mailbox holds the request; Nova's, at the suggested address,
        // the welcome and the request.
        await pkpMail.find({to: kay.email, subject: REVIEW_REQUEST_SUBJECT, contains: tag});
        await pkpMail.find({to: nova.email, subject: WELCOME_SUBJECT});
        await pkpMail.find({to: nova.email, subject: REVIEW_REQUEST_SUBJECT, contains: tag});

        // Submission stage again: still all three, no action on any row.
        await openSubmissionStage(workflow, panel, seed);
        await expect(panel.rows()).toHaveCount(3);
        for (const person of [kay, lee, nova]) {
            await expectSuggestionRow(panel, person, {menu: false});
        }
        await expect(participantMenu).toBeVisible();

        // A submission moved on to Copyediting: the Review stage lists Kim
        // with no "…" menu on the row, the Submission stage with no action
        // either.
        await openRound(workflow, panel, copyedit);
        await expect(panel.rows()).toHaveCount(1);
        await expectSuggestionRow(panel, kim, {menu: false});
        await expect(participantMenu).toBeVisible();
        await openSubmissionStage(workflow, panel, copyedit);
        await expect(panel.rows()).toHaveCount(1);
        await expectSuggestionRow(panel, kim, {menu: false});
        await expect(participantMenu).toBeVisible();

        // A submission declined in review: Dana's row keeps its menu.
        await openRound(workflow, panel, declined);
        await expect(panel.rows()).toHaveCount(1);
        await expectSuggestionRow(panel, dana, {menu: true});
        await expectAddReviewerMenu(page, panel, dana);

        // Two review rounds: both pages list Remy with the menu. Added on
        // "Review Round 1", Remy joins that round alone and the panel leaves
        // both.
        for (const round of [2, 1]) {
            await openRound(workflow, panel, twoRounds, round);
            await expect(panel.rows()).toHaveCount(1);
            await expectSuggestionRow(panel, remy, {menu: true});
        }
        request = await panel.addReviewerFromRow(fullName(remy));
        await expect(request.selectedReviewerName()).toHaveText(fullName(remy));
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(workflow, fullName(remy))).toBeVisible();
        await expect(panel.heading()).toHaveCount(0);
        await openRound(workflow, panel, twoRounds, 2);
        await expect(workflow.participantsHeading()).toBeVisible();
        await expect(workflow.panel('Reviewers')).toContainText('No Items');
        await expect(reviewerRow(workflow, fullName(remy))).toHaveCount(0);
        await expect(panel.heading()).toHaveCount(0);

        // Control: a submission with no suggestion shows the panel on neither stage.
        await openSubmissionStage(workflow, panel, control);
        await expect(workflow.participantsHeading()).toBeVisible();
        await expect(panel.heading()).toHaveCount(0);
        await openRound(workflow, panel, control);
        await expect(workflow.participantsHeading()).toBeVisible();
        await expect(panel.heading()).toHaveCount(0);
    });

    test('S3: the suggestions list inside Add Reviewer', async ({asUser, ojsApi}, testInfo) => {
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
        const PATRICK = 'Patrick Peer';
        const NORA = 'Nora Newcomer';
        await seedJournal(ojsApi, tag, [
            {username: manager, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'},
            {username: kayUser, roles: ['externalReviewer'], givenName: kay.givenName, familyName: kay.familyName},
            {username: deeUser, roles: ['externalReviewer'], givenName: dee.givenName, familyName: dee.familyName},
            {username: patUser, roles: ['externalReviewer'], givenName: 'Patrick', familyName: 'Peer'},
        ]);
        // Kay and Dee are on the round from the start, so their suggestions
        // stay pending.
        const seed = await seedInReview(ojsApi, {
            tag,
            context: tag,
            submitter: author,
            reviewers: [
                {username: kayUser, status: 'invited'},
                {username: deeUser, status: 'declined'},
            ],
            reviewerSuggestions: [kay, dee, pat, nova],
        });
        const control = await seedInReview(ojsApi, {tag: `${tag}c`, context: tag, submitter: author});

        const page = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(page, tag);
        const panel = new SuggestedReviewersPanel(page);
        await openRound(workflow, panel, seed);

        // The list above "Locate a Reviewer": Pat and Nova selectable, Kay
        // and Dee with the assigned notice and no button.
        let modal = await openAddReviewerModal(page);
        let list = new SuggestionList(page, modal);
        await expect(list.heading()).toBeVisible();
        const locateHeading = modal.getByRole('heading', {name: 'Locate a Reviewer', exact: true});
        await expect(locateHeading).toBeVisible();
        const listBox = await list.heading().boundingBox();
        const locateBox = await locateHeading.boundingBox();
        expect(listBox && locateBox && listBox.y < locateBox.y, 'suggestions list above Locate a Reviewer').toBe(true);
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
        // Reviewer" with the name the author typed and "Change"; the
        // Reviewers panel names the account.
        await list.select(fullName(pat));
        const request = new ReviewerRequestWindow(page);
        await request.expectOpen();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(1);
        await expectSelected(request, fullName(pat), pat.email);
        await expect(request.changeLink()).toBeVisible();
        await request.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        await expect(reviewerRow(workflow, PATRICK)).toBeVisible();

        // Again: Pat's entry is gone. "Select Reviewer" on Nova stacks a
        // second window on "Create New Reviewer", prefilled.
        modal = await openAddReviewerModal(page);
        list = new SuggestionList(page, modal);
        await expect(list.entry(fullName(nova))).toBeVisible();
        await expect(list.entry(fullName(pat))).toHaveCount(0);
        const openInner = async () => {
            await list.select(fullName(nova));
            await expect(ReviewerRequestWindow.all(page)).toHaveCount(2);
            const inner = new ReviewerRequestWindow(page, {index: 1});
            await inner.expectOpen();
            await expectCreateForm(inner, nova);
            await expect(inner.username()).toHaveValue('');
            return inner;
        };

        // The inner "Cancel" with a username typed: it closes without asking
        // (the workflow panel and the outer window are the two dialogs left),
        // Nova's entry keeps its button, and the reopened inner window has
        // "Username" empty.
        let inner = await openInner();
        await inner.username().fill(`nova${tag}`);
        await inner.cancel();
        await expect(modal).toBeVisible();
        await expect(page.getByRole('dialog')).toHaveCount(2);
        await expect(list.selectButton(list.entry(fullName(nova)))).toBeVisible();

        // Another address and given name: the inner window closes, Nova's
        // entry stays with its button, and "Locate a Reviewer" does not list
        // Nora. The first window reads the suggestion again as the second
        // closes, which bounds the read; Patrick's entry is the control.
        inner = await openInner();
        await inner.createGivenName().fill('Nora');
        await inner.createEmail().fill(`nora.${tag}@mail.test`);
        await inner.username().fill(`nora${tag}`);
        const suggestionRead = page.waitForResponse(
            (r) => r.request().method() === 'GET' && /\/reviewers\/suggestions\/\d+/.test(r.url()),
            {timeout: 45_000}
        );
        await inner.submit();
        expect((await suggestionRead).ok()).toBe(true);
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(1);
        await expect(list.selectButton(list.entry(fullName(nova)))).toBeVisible();
        await expect(list.locatedEntry(PATRICK)).toBeVisible();
        await expect(list.locatedEntry(NORA)).toHaveCount(0);

        // Opened anew: Nova's entry is still there and "Locate a Reviewer"
        // lists Nora.
        await new ReviewerRequestWindow(page).close();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        modal = await openAddReviewerModal(page);
        list = new SuggestionList(page, modal);
        await expect(list.selectButton(list.entry(fullName(nova)))).toBeVisible();
        await expect(list.locatedEntry(NORA)).toBeVisible();

        // Nova herself: the inner window closes, her entry leaves the list,
        // she shows in "Locate a Reviewer" as already assigned, and the outer
        // window stays.
        inner = await openInner();
        await inner.username().fill(`nova${tag}`);
        await inner.submit();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(1);
        await expect(list.entry(fullName(nova))).toHaveCount(0);
        await expect(list.entry(fullName(kay))).toBeVisible();
        const located = await searchReviewerList(page, modal, fullName(nova));
        await expect(located).toContainText(ASSIGNED_NOTICE);
        await expect(located.getByRole('button', {name: `Select ${fullName(nova)}`})).toHaveCount(0);
        await expect(modal).toBeVisible();

        // The "Close" arrow: the Reviewers panel lists the five; the Review
        // stage's panel lists Kay and Dee alone, each with the menu.
        await new ReviewerRequestWindow(page).close();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);
        for (const name of [fullName(kay), fullName(dee), PATRICK, NORA, fullName(nova)]) {
            await expect(reviewerRow(workflow, name)).toBeVisible();
        }
        await expect(panel.rows()).toHaveCount(2);
        for (const person of [kay, dee]) {
            await expectSuggestionRow(panel, person, {menu: true});
        }

        // Control: with no suggestion, Add Reviewer opens without the list.
        await openRound(workflow, panel, control);
        const controlModal = await openAddReviewerModal(page);
        await expect(controlModal.getByRole('heading', {name: 'Locate a Reviewer', exact: true})).toBeVisible();
        await expect(new SuggestionList(page, controlModal).heading()).toHaveCount(0);
    });

    test('S4: the Funding Coordinator on a submission with suggestions', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const kayUser = `rev${tag}`;
        const funding = `fc${tag}`;
        const kay = KAY(mailOf(kayUser));
        const nova = NOVA(`nova.${tag}@mail.test`);
        await seedJournal(ojsApi, tag, [
            {username: manager, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'},
            {username: kayUser, roles: ['externalReviewer'], givenName: kay.givenName, familyName: kay.familyName},
            {username: funding, roles: ['funding'], givenName: 'Fay', familyName: 'Funding'},
        ]);
        const seed = await seedInReview(ojsApi, {
            tag,
            context: tag,
            submitter: author,
            reviewerSuggestions: [kay, nova],
            participants: [{username: funding, role: 'funding'}],
        });

        const page = await (await asUser(funding)).newPage();
        const workflow = new WorkflowPage(page, tag);
        const panel = new SuggestedReviewersPanel(page);

        // The two stages open. "OK" is pressed in the "Error" dialog (A1)
        // whenever it stands in the way, here and after each window closed
        // below; nothing of it is asserted.
        await workflow.dismissErrorDialogsAsTheyCome();
        await openSubmissionStage(workflow, panel, seed);
        await openRound(workflow, panel, seed);

        // The Reviewers panel's own Add Reviewer offers both suggestions.
        let modal = await openAddReviewerModal(page);
        let list = new SuggestionList(page, modal);
        await expect(list.heading()).toBeVisible();
        await expect(list.entries()).toHaveCount(2);
        for (const person of [kay, nova]) {
            await expect(list.selectButton(list.entry(fullName(person)))).toBeVisible();
        }

        // Kay: the same window turns into "Selected Reviewer"; "Add Reviewer" adds her.
        await list.select(fullName(kay));
        const request = new ReviewerRequestWindow(page);
        await request.expectOpen();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(1);
        await expectSelected(request, fullName(kay), kay.email);
        await expect(request.changeLink()).toBeVisible();
        await request.submit();
        await expect(reviewerRow(workflow, fullName(kay))).toBeVisible();
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(0);

        // Control: the Journal Manager on the same submission meets no
        // dialog; the Review stage lists Nova and not Kay, the Submission
        // stage both. Read before Nova's form is sent below, so that it does
        // not rest on what becomes of that press (A5).
        const managerPage = await (await asUser(manager)).newPage();
        const managerWorkflow = new WorkflowPage(managerPage, tag);
        const managerPanel = new SuggestedReviewersPanel(managerPage);
        await openRound(managerWorkflow, managerPanel, seed);
        await expect(reviewerRow(managerWorkflow, fullName(kay))).toBeVisible();
        await expect(managerPanel.rows()).toHaveCount(1);
        await expectSuggestionRow(managerPanel, nova, {menu: true});
        await expect(managerPanel.row(fullName(kay))).toHaveCount(0);
        await expect(managerWorkflow.errorDialog()).toHaveCount(0);
        await openSubmissionStage(managerWorkflow, managerPanel, seed);
        await expect(managerPanel.rows()).toHaveCount(2);
        for (const person of [kay, nova]) {
            await expectSuggestionRow(managerPanel, person, {menu: false});
        }
        await expect(managerWorkflow.errorDialog()).toHaveCount(0);

        // Nova: the inner "Create New Reviewer" window, filled in; its "Add
        // Reviewer" is pressed and bounded by the grid's answer (A5: the
        // browser's alert is answered by Playwright, the outcome asserted
        // neither way), then the two windows are closed.
        modal = await openAddReviewerModal(page);
        list = new SuggestionList(page, modal);
        await expect(list.entry(fullName(nova))).toBeVisible();
        await list.select(fullName(nova));
        await expect(ReviewerRequestWindow.all(page)).toHaveCount(2);
        const inner = new ReviewerRequestWindow(page, {index: 1});
        await inner.expectOpen();
        await expectCreateForm(inner, nova);
        await inner.username().fill(`nova${tag}`);
        await inner.submit();
        await legacyLoadsSettled(page);
        await inner.closeAsking();
        await new ReviewerRequestWindow(page).closeAsking();
        await expect(reviewerRow(workflow, fullName(kay))).toBeVisible();
    });

    test('S7: suggest a reviewer on a journal with two form languages', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const author = `au${tag}`;
        const languages = ['en', 'fr_CA'];
        await seedJournal(ojsApi, tag, [{username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'}], {
            context: {supportedLocales: languages, supportedFormLocales: languages},
        });
        const {submissionId} = await seedDraft(ojsApi, {tag, context: tag, submitter: author});
        const camille = `camille.${tag}@mail.test`;
        const FIELDS = ['givenName', 'familyName', 'affiliation', 'suggestionReason'];
        const expectBoxes = async (window, {french}) => {
            for (const field of FIELDS) {
                await expect(window.box(field, 'en'), `${field}, English`).toBeVisible();
                await (french
                    ? expect(window.box(field, 'fr_CA'), `${field}, French`).toBeVisible()
                    : expect(window.box(field, 'fr_CA'), `${field}, French`).toBeHidden());
            }
            await expect(window.emailBoxes()).toHaveCount(1);
            await expect(window.emailBoxes()).toBeVisible();
        };

        const page = await (await asUser(author)).newPage();
        const wizard = new SubmissionWizardPage(page, tag);
        const step = new ReviewerSuggestionStep(page);
        await wizard.goto(submissionId);
        await reachStep(wizard, 'Reviewer Suggestions');

        // The "French" button: English boxes alone, then a French one beside
        // each, then gone again. (The journal without it is S1's.)
        const add = await step.openAdd();
        await expect(add.languageButton('French')).toBeVisible();
        await expectBoxes(add, {french: false});
        await add.languageButton('French').click();
        await expectBoxes(add, {french: true});
        await add.languageButton('French').click();
        await expectBoxes(add, {french: false});

        // French filled alone: refused under the three English boxes.
        await add.languageButton('French').click();
        await expectBoxes(add, {french: true});
        await add.box('givenName', 'fr_CA').fill('Camille');
        await add.box('affiliation', 'fr_CA').fill('Université Laval');
        await add.fillReasonIn('fr_CA', 'Elle connaît le domaine.');
        await add.email().fill(camille);
        await add.saveButton().click();
        for (const field of ['givenName', 'affiliation', 'suggestionReason']) {
            await expect(add.fieldErrorIn(field, 'en'), field).toHaveText(REQUIRED);
        }
        await expect(add.fieldErrors()).toHaveCount(3);
        await expect(step.entries()).toHaveCount(0);

        // English filled too: saved, listed by the English name and badge.
        await add.box('givenName', 'en').fill('Camille');
        await add.box('affiliation', 'en').fill('Laval University');
        await add.fillReasonIn('en', 'Knows the field.');
        await add.save();
        await expect(step.entry(camille)).toContainText('Camille');
        await expect(step.entry(camille)).toContainText('Laval University');
        await expect(step.entries()).toHaveCount(1);

        // Screens in French: the draft at its "/fr_CA" address; the window
        // opens with both languages' boxes on show.
        const english = new URL(page.url());
        expect(english.pathname).toContain('/en/');
        const french = new SubmissionWizardPage(page, tag, {labels: FRENCH_LABELS});
        await page.goto(`${english.pathname.replace('/en/', '/fr_CA/')}${english.search}`);
        await french.expectLoaded();
        for (const stepId of ['files', 'contributors', 'editors', 'reviewerSuggestions']) {
            await french.primaryTo(stepId);
        }
        await expect(step.addButtonInAnyLanguage()).toBeVisible();
        const frenchAdd = await step.openAddInAnyLanguage();
        await expectBoxes(frenchAdd, {french: true});
    });

    test('S8: the setting switched off and on again', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s8', testInfo);
        const manager = `mgr${tag}`;
        const author = `au${tag}`;
        const kay = KAY(`kay.${tag}@mail.test`);
        const nova = NOVA(`nova.${tag}@mail.test`);
        const draftTitle = `Draft ${tag}`;
        await seedJournal(ojsApi, tag, [
            {username: manager, roles: ['manager'], givenName: 'Mira', familyName: 'Manager'},
            {username: author, roles: ['author'], givenName: 'Ava', familyName: 'Author'},
        ]);
        const draft = await seedDraft(ojsApi, {
            tag: `${tag}d`,
            context: tag,
            submitter: author,
            title: draftTitle,
            reviewerSuggestions: [kay],
        });
        const seed = await seedInReview(ojsApi, {tag, context: tag, submitter: author, reviewerSuggestions: [nova]});

        const page = await (await asUser(manager)).newPage();
        const workflow = new WorkflowPage(page, tag);
        const panel = new SuggestedReviewersPanel(page);
        const step = new ReviewerSuggestionStep(page);
        const settings = new ReviewSettingsPage(page, tag);
        const box = settings.setup.checkbox(SUGGESTION_BOX);

        // The setting on: the Review stage lists Nova, with the menu.
        await openRound(workflow, panel, seed);
        await expect(panel.rows()).toHaveCount(1);
        await expectSuggestionRow(panel, nova, {menu: true});

        // Switched off.
        await settings.goto('Setup');
        await expect(box).toBeChecked();
        await box.uncheck();
        await settings.setup.save();

        // The workflow screen: no panel on either stage (Participants is
        // there), no suggestions list in Add Reviewer.
        await expectNoSuggestions(page, tag, seed);

        // The draft's wizard: no step and, on "Review", no block, while "For
        // the Editors" has both.
        let wizard = await completeFromDashboard(page, tag, 'All in submission stage', draftTitle);
        expect(await railNames(page)).toEqual(STEPS.filter((name) => name !== 'Reviewer Suggestions'));
        for (const name of ['Upload Files', 'Contributors', 'For the Editors']) {
            await wizard.continueTo(name);
        }
        await wizard.continueToReview(draft.submissionId);
        await expect(step.reviewPanel('For the Editors')).toBeVisible();
        await expect(step.reviewBlock()).toHaveCount(0);

        // Switched on again: Nova is back on both stages and in the window.
        await settings.goto('Setup');
        await expect(box).not.toBeChecked();
        await box.check();
        await settings.setup.save();
        await openSubmissionStage(workflow, panel, seed);
        await expect(panel.rows()).toHaveCount(1);
        await expectSuggestionRow(panel, nova, {menu: false});
        await openRound(workflow, panel, seed);
        await expect(panel.rows()).toHaveCount(1);
        await expectSuggestionRow(panel, nova, {menu: true});
        const modal = await openAddReviewerModal(page);
        const list = new SuggestionList(page, modal);
        await expect(list.heading()).toBeVisible();
        await expect(list.selectButton(list.entry(fullName(nova)))).toBeVisible();

        // …and Kay on the draft's step and in the "Review" step's block.
        wizard = await completeFromDashboard(page, tag, 'All in submission stage', draftTitle);
        expect(await railNames(page)).toEqual(STEPS);
        await reachStep(wizard, 'Reviewer Suggestions');
        await expect(step.entry(kay.email)).toContainText(fullName(kay));
        await wizard.continueToReview(draft.submissionId);
        await expect(step.reviewBlockEntries()).toHaveCount(1);
        await expect(step.reviewBlock()).toContainText(fullName(kay));
    });
});
