// @ts-check
/**
 * @file playwright/tests/U25-submission-stage.spec.js
 *
 * Submission stage: the OMP suite of `stable-3_5_0`, one test per canonical
 * scenario the spec runs on a press (S1 to S8, S10 and S11; scenario 9 is a
 * preprint server's), in the press's own context: Press Editor, monograph,
 * series, and the press's decision roster ("Send to External Review",
 * "Accept and Skip Review", "Decline Submission", "Send to Internal
 * Review").
 * Spec: lines/stable-3_5_0/docs/specs/U25-submission-stage.md
 *
 * Deliberately NOT covered (register IDs): A2, A3, A4, OPS1. Rule 1e's
 * "Error" dialog, the app's own fault, has a `test.fixme` beside S11. The
 * spec's Coverage section records everything else left out.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only (A1, A7). S1 to S5, S8 and S10 seed scratch monographs with
 * unique tags (M5) in series `monographs` on the seeded press, whose submit
 * assigns the series' own editors. S6, S7 and S11 each make a scratch press
 * with throwaway accounts: S6 ends a role and reads the Author's mailbox
 * (a fresh address, the decline's own email its positive control, A8), S7
 * needs a Translator and a Volume editor, S11 changes a press setting on
 * screen. Every absence is a settled read of a whole region (every panel
 * heading, everything above "Participants") or is paired with a positive
 * control on the same screen (M4, M6). Waits are web-first (A5). Everything
 * runs in the parallel `omp` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {
    STATUS,
    SUBMISSION_PRIMARY_PANELS,
    workflowModal,
    actionsRegion,
    secondaryRegion,
    decisionButton,
    openEditorial,
    openAuthorView,
    walkDecisionWizard,
    expectStageLabel,
    expectNoStatusBox,
    expectStatusBoxAboveFiles,
    expectSubmissionPanels,
    expectPanelHeadings,
    expectAboveParticipants,
    menuEntriesUnder,
    selectRound,
    suggestedReviewerRow,
} = require('../pages/ReviewStagePages.js');
const {UsersAccessPage, SendInvitationWizard} = require('../pages/UserInvitationPages.js');
const {WorkflowPage, ACCESS_DENIED} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {FileList} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {ReviewSettingsPage} = require('../../../../shared/playwright/pages/ReviewSettingsPages.js');
const {SUGGESTED_PANEL_HEADING} = require('../../../../shared/playwright/pages/ReviewerSuggestionPages.js');

const PK = 'publicknowledge';

/** The press's Submission-stage decision buttons (Rule 2–6, OMP labels). */
const BUTTONS = {
    external: 'Send to External Review',
    accept: 'Accept and Skip Review',
    decline: 'Decline Submission',
    internal: 'Send to Internal Review',
    revert: 'Revert Decline',
    delete: 'Delete',
};

/** Whatever would schedule or publish the monograph; the stage has none (Rule 7). */
const PUBLISHING = /schedule|publish/i;

/** The three panels of the editorial view, in order (Rule 1), and the author's two (Rule 10). */
const EDITORIAL_PANELS = [...SUBMISSION_PRIMARY_PANELS, 'Participants'];
const AUTHOR_PANELS = SUBMISSION_PRIMARY_PANELS;

/** One External Review round with nobody on it, and the decisions that reach the states the scenarios are given. */
const ROUND = [{stage: 'external', reviewers: []}];
const IN_EXTERNAL_REVIEW = {decisions: ['skipInternalReview'], reviewRounds: ROUND};
const ROUND_CANCELLED = {decisions: ['skipInternalReview', 'cancelReviewRound'], reviewRounds: ROUND};
const DECLINED_IN_REVIEW = {decisions: ['skipInternalReview', 'decline'], reviewRounds: ROUND};
const DECLINED = {decisions: ['initialDecline']};
const IN_COPYEDITING = {decisions: ['skipExternalReview']};
const BACK_FROM_COPYEDITING = {decisions: ['skipExternalReview', 'backFromCopyediting']};

/** The "Setup" box of "Reviewer Suggestion at Submission" (Settings > Workflow > Review). */
const SUGGESTION_BOX = 'Allow authors to suggest potential reviewers at submission process';

/** The one suggestion scenario 11's author entered when submitting. */
const SAM = {
    givenName: 'Sam',
    familyName: 'Suggested',
    email: 'sam.suggested@mail.test',
    suggestionReason: 'Knows the field.',
};

/** The onward (queued-state) roster, in the order the screen shows it. */
const QUEUED_ORDER = [
    BUTTONS.external,
    BUTTONS.accept,
    BUTTONS.decline,
    BUTTONS.internal,
];

/** Parallel-safe unique tag: single alphanumeric token, ≤32 chars. */
function makeTag(testInfo, scenarioKey) {
    const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6);
    return `${scenarioKey}ompw${testInfo.parallelIndex}${rand}`;
}

/** A throwaway account for a scratch press (scenarios.md `users[]`). */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/**
 * Seed a monograph on publicknowledge in series `monographs` (its submit
 * assigns the seeded deciding editors and the Series editor).
 */
async function seedMonograph(ompApi, tag, extra = {}) {
    return ompApi.createSubmission({
        tag,
        context: PK,
        submitter: 'author.alex',
        series: 'monographs',
        ...extra,
    });
}

/** Click a decision button and complete its wizard to the summary panel. */
async function recordDecision(page, modal, label) {
    await decisionButton(modal, label).click();
    await expect(
        page.getByRole('heading', {level: 1, name: new RegExp(label)})
    ).toBeVisible({timeout: 15_000});
    await walkDecisionWizard(page);
}

/** Select the Submission stage in the workflow menu of an onward workflow. */
async function gotoSubmissionStage(modal) {
    await modal.locator('nav').getByText('Submission', {exact: true}).click();
    await expect(
        modal.getByRole('heading', {name: 'Workflow: Submission'})
    ).toBeVisible({timeout: 15_000});
}

/** Leave the Submission stage for "Copyediting" and select it again: its panels load a second time. */
async function reopenSubmissionStage(modal) {
    await modal.locator('nav').getByText('Copyediting', {exact: true}).click();
    await expect(
        modal.getByRole('heading', {name: 'Workflow: Copyediting'})
    ).toBeVisible({timeout: 15_000});
    await gotoSubmissionStage(modal);
}

/** Nothing on the open stage schedules or publishes, or leads there (Rule 7). */
async function expectNoPublishing(modal) {
    await expect(modal.getByRole('button', {name: PUBLISHING})).toHaveCount(0);
    await expect(modal.getByRole('link', {name: PUBLISHING})).toHaveCount(0);
}

/**
 * The whole queued roster is offered, in order, and is all that stands
 * above "Participants" (Rules 1c, 2-4, 7).
 */
async function expectQueuedRoster(modal) {
    await expectAboveParticipants(modal, QUEUED_ORDER);
    await expectNoPublishing(modal);
}

/**
 * The Submission stage's panels show, and above "Participants" there is
 * nothing: no decision button and none that schedules or publishes, the
 * action region itself being gone (Rules 7, 9).
 */
async function expectPanelsWithoutButtons(modal) {
    await expectSubmissionPanels(modal);
    await expectAboveParticipants(modal, []);
    await expect(actionsRegion(modal)).toHaveCount(0);
    for (const label of [...QUEUED_ORDER, BUTTONS.revert, BUTTONS.delete]) {
        await expect(modal.getByRole('button', {name: label, exact: true})).toHaveCount(0);
    }
    await expectNoPublishing(modal);
}

/** The open panel stands on the Submission stage. */
async function expectOnSubmissionStage(modal) {
    await expect(modal.getByRole('heading', {name: 'Workflow: Submission'})).toBeVisible({timeout: 20_000});
}

/** A monograph brought back to the stage: open there, no status box, the whole roster (Rule 8). */
async function expectBackAtSubmission(page, contextPath, submissionId) {
    const modal = await openEditorial(page, contextPath, submissionId);
    await expectOnSubmissionStage(modal);
    await expectStageLabel(modal, 'Submission');
    await expectPanelHeadings(modal, EDITORIAL_PANELS);
    await expectNoStatusBox(modal);
    await expectQueuedRoster(modal);
}

/** A page signed in as the account. */
async function pageAs(asUser, username) {
    return (await asUser(username)).newPage();
}

/** The open panel's "Submission Files" list. */
function submissionFiles(page, contextPath) {
    return new FileList(page, new WorkflowPage(page, contextPath), 'Submission Files');
}

/** From My Submissions, find the submission's row by its tag and press "View"; resolves the panel. */
async function viewFromMySubmissions(page, contextPath, tag, submissionId) {
    const list = new MySubmissionsPage(page, contextPath);
    await list.goto();
    const row = await list.findRowByTag(tag);
    await new WorkflowPage(page, contextPath).openFromRow(row, submissionId);
    return workflowModal(page);
}

/** The author's view of the stage: the two panels and nothing else, no button of any kind of decision (Rules 7, 10). */
async function expectAuthorStage(modal) {
    await expectOnSubmissionStage(modal);
    await expectPanelHeadings(modal, AUTHOR_PANELS);
    await expect(modal.getByText('Participants', {exact: true})).toHaveCount(0);
    await expect(secondaryRegion(modal)).toHaveCount(0);
    await expect(actionsRegion(modal)).toHaveCount(0);
    for (const label of [...QUEUED_ORDER, BUTTONS.revert, BUTTONS.delete]) {
        await expect(modal.getByRole('button', {name: label, exact: true})).toHaveCount(0);
    }
    await expectNoPublishing(modal);
}

/**
 * Press "Delete" on the open panel and "Confirm" in its dialog, for a
 * delete the server refuses: the "Error" dialog reads `sentence`, and after
 * its "OK" the panel is closed (Rule 6b).
 */
async function deleteRefused(page, contextPath, sentence) {
    const workflow = new WorkflowPage(page, contextPath);
    await workflow.actionButton(BUTTONS.delete).click();
    await workflow.confirmDialog('delete').getByRole('button', {name: 'Confirm', exact: true}).click();
    await expect(workflow.errorDialog()).toContainText(sentence, {timeout: 30_000});
    await workflow.dismissErrorDialog();
    await workflow.expectClosed();
}

/** Tick or untick "Reviewer Suggestion at Submission" on Settings > Workflow > Review > Setup, and save. */
async function setReviewerSuggestions(page, contextPath, on) {
    const settings = new ReviewSettingsPage(page, contextPath);
    await settings.goto('Setup');
    const box = settings.setup.checkbox(SUGGESTION_BOX);
    await expect(box).toBeChecked({checked: !on, timeout: 30_000});
    await box.setChecked(on);
    const saved = page.waitForResponse(
        (r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() === 'POST'
    );
    await settings.setup.save();
    expect((await saved).ok()).toBe(true);
}

/** The stage's fourth panel sits under "Participants" and lists Sam Suggested with the reason (Rule 1d). */
async function expectSamSuggested(modal, {statusBox = false} = {}) {
    await expectOnSubmissionStage(modal);
    await expectPanelHeadings(modal, [
        ...(statusBox ? ['Status'] : []),
        ...EDITORIAL_PANELS,
        SUGGESTED_PANEL_HEADING,
    ]);
    const row = suggestedReviewerRow(modal, 'Sam Suggested');
    await expect(row).toHaveCount(1);
    await expect(row).toBeVisible();
    await expect(row).toContainText('Knows the field.');
}

/** The three panels and no "Reviewers Suggested by Author" (Rule 1d). */
async function expectNoSuggestions(modal) {
    await expectOnSubmissionStage(modal);
    await expectPanelHeadings(modal, EDITORIAL_PANELS);
    await expect(modal.getByText(SUGGESTED_PANEL_HEADING)).toHaveCount(0);
    await expect(modal.getByText('Sam Suggested')).toHaveCount(0);
}

/**
 * On the editorial dashboard, open the Declined view (the view list beside
 * the submissions table); resolves once the view's own list request
 * (status = declined) has answered. Freshly seeded submissions are the
 * newest, so they land on the view's first page.
 */
async function openDeclinedView(page, contextPath = PK) {
    await page.goto(`/index.php/${contextPath}/en/dashboard/editorial`);
    const answered = page.waitForResponse(
        (r) =>
            r.url().includes('_submissions') &&
            r.url().includes('status%5B%5D=4') &&
            r.ok()
    );
    await page.getByText('Declined', {exact: true}).first().click();
    await answered;
}

test.describe('Submission stage (U25)', () => {
    test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(180_000));

    test('S1: open a new monograph at the Submission stage', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u25s1');
        const [withFile, without] = await Promise.all([
            seedMonograph(ompApi, `${tag}a`, {files: [{file: 'article.pdf'}]}),
            seedMonograph(ompApi, `${tag}b`),
        ]);

        // The first monograph lands on the Submission stage: "Submission
        // Files" with the author's file, "Pre-Review Discussions" and
        // "Participants", in that order (Rules 1, 1a to 1c).
        const page = await pageAs(asUser, 'editor.diana');
        const modal = await openEditorial(page, PK, withFile.submissionId);
        await expectOnSubmissionStage(modal);
        await expectPanelHeadings(modal, EDITORIAL_PANELS);
        const files = submissionFiles(page, PK);
        await files.expectNames(['article.pdf']);

        // The press's roster above "Participants", and no other button:
        // none schedules or publishes (Rules 1c, 2-4, 7).
        await expectQueuedRoster(modal);

        // Control: no status box, and the stage label under the title reads
        // "Submission" (Rules 4, 8).
        await expectNoStatusBox(modal);
        await expectStageLabel(modal, 'Submission');

        // The monograph without a file: its panel reads "No Items" (Rule 1a).
        const second = await openEditorial(page, PK, without.submissionId);
        await expectOnSubmissionStage(second);
        await expect(files.noItems()).toBeVisible({timeout: 20_000});
        await files.expectNames([]);
    });

    test('S2: send the monograph to (external) review', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u25s2');
        const [fresh, cancelled] = await Promise.all([
            seedMonograph(ompApi, `${tag}a`),
            seedMonograph(ompApi, `${tag}b`, ROUND_CANCELLED),
        ]);

        const page = await pageAs(asUser, 'editor.diana');
        const modal = await openEditorial(page, PK, fresh.submissionId);

        // Control: before the decision, the same screen offers the onward
        // roster (Rules 2-4).
        await expectOnSubmissionStage(modal);
        await expectQueuedRoster(modal);

        await recordDecision(page, modal, BUTTONS.external);

        // The workflow moved to External Review, Round 1 open (Rule 2): the
        // workflow menu shows "External Review" with "Review Round 1".
        const modal2 = await openEditorial(page, PK, fresh.submissionId);
        await expect(
            modal2.getByRole('heading', {name: 'Workflow: External Review (Round 1)'})
        ).toBeVisible();
        await expect
            .poll(() => menuEntriesUnder(modal2, 'External Review'), {timeout: 20_000})
            .toEqual(['Review Round 1']);

        // The Submission stage after the move: its panels, and no decision
        // buttons (Rule 9).
        await gotoSubmissionStage(modal2);
        await expectPanelsWithoutButtons(modal2);

        // The monograph whose only review round was cancelled is back at the
        // stage, quiet and with its buttons (Rule 8).
        await expectBackAtSubmission(page, PK, cancelled.submissionId);
    });

    test('S3: accept and skip review', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u25s3');
        const [fresh, broughtBack] = await Promise.all([
            seedMonograph(ompApi, `${tag}a`),
            seedMonograph(ompApi, `${tag}b`, BACK_FROM_COPYEDITING),
        ]);

        const page = await pageAs(asUser, 'editor.diana');
        const modal = await openEditorial(page, PK, fresh.submissionId);

        // Control: before the decision, no status box sits above
        // "Submission Files" (Rule 8).
        await expectOnSubmissionStage(modal);
        await expectNoStatusBox(modal);

        await recordDecision(page, modal, BUTTONS.accept);

        // Straight to Copyediting, no review (Rule 3).
        const modal2 = await openEditorial(page, PK, fresh.submissionId);
        await expect(
            modal2.getByRole('heading', {name: 'Workflow: Copyediting'})
        ).toBeVisible();
        await expectStageLabel(modal2, 'Copyediting');

        // The Submission stage after the move: the status box at the top of
        // the panel column, the panels below it, and no button above
        // "Participants", neither a decision nor one that schedules or
        // publishes (Rules 7, 8, 9).
        await gotoSubmissionStage(modal2);
        await expectStatusBoxAboveFiles(modal2, STATUS.inCopyediting);
        await expectPanelHeadings(modal2, ['Status', ...EDITORIAL_PANELS]);
        await expectPanelsWithoutButtons(modal2);

        // The monograph brought back from Copyediting (Rule 8).
        await expectBackAtSubmission(page, PK, broughtBack.submissionId);
    });

    test('S4: decline a monograph', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u25s4');
        const [fresh, inReview] = await Promise.all([
            seedMonograph(ompApi, `${tag}a`),
            seedMonograph(ompApi, `${tag}b`, DECLINED_IN_REVIEW),
        ]);

        const page = await pageAs(asUser, 'editor.diana');
        const modal = await openEditorial(page, PK, fresh.submissionId);

        // Before the decision: the stage label reads "Submission" and the
        // onward roster is offered (Rules 2-4).
        await expectStageLabel(modal, 'Submission');
        await expectQueuedRoster(modal);

        await recordDecision(page, modal, BUTTONS.decline);

        // Back on the stage: the label reads "Declined" in place of
        // "Submission", and "Revert Decline" and "Delete" are the only
        // buttons: no onward one, none that schedules or publishes (Rules
        // 4-7).
        const modal2 = await openEditorial(page, PK, fresh.submissionId);
        await expectOnSubmissionStage(modal2);
        await expectStageLabel(modal2, 'Declined');
        await expectAboveParticipants(modal2, [BUTTONS.revert, BUTTONS.delete]);
        await expectNoPublishing(modal2);

        // The Press Manager: "Revert Decline" and "Delete" (Rule 6).
        const mayaPage = await pageAs(asUser, 'manager.maya');
        const mayaModal = await openEditorial(mayaPage, PK, fresh.submissionId);
        await expectStageLabel(mayaModal, 'Declined');
        await expectAboveParticipants(mayaModal, [BUTTONS.revert, BUTTONS.delete]);

        // Control: the assigned Series editor has "Revert Decline" and no
        // "Delete" (Rule 6; Actors row 7).
        const anaPage = await pageAs(asUser, 'sectioneditor.ana');
        const anaModal = await openEditorial(anaPage, PK, fresh.submissionId);
        await expectStageLabel(anaModal, 'Declined');
        await expectAboveParticipants(anaModal, [BUTTONS.revert]);

        // The monograph declined in Review Round 1: nothing on "Submission";
        // "Revert Decline" and "Delete" on the round under "External Review"
        // (Rule 9).
        const modal3 = await openEditorial(page, PK, inReview.submissionId);
        await expectStageLabel(modal3, 'Declined');
        await gotoSubmissionStage(modal3);
        await expectPanelsWithoutButtons(modal3);
        expect(await menuEntriesUnder(modal3, 'External Review')).toEqual(['Review Round 1']);
        await selectRound(modal3, 1);
        await expect(actionsRegion(modal3).getByRole('button')).toHaveText([BUTTONS.revert, BUTTONS.delete], {
            timeout: 20_000,
        });
    });

    test('S5: revert a decline', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u25s5');
        const seeded = await seedMonograph(ompApi, tag, DECLINED);

        const page = await pageAs(asUser, 'editor.diana');
        const modal = await openEditorial(page, PK, seeded.submissionId);

        // While declined: the label reads "Declined", and "Revert Decline"
        // and "Delete" are the only buttons (Rules 4-6).
        await expectStageLabel(modal, 'Declined');
        await expectAboveParticipants(modal, [BUTTONS.revert, BUTTONS.delete]);

        await recordDecision(page, modal, BUTTONS.revert);

        // Queued again: the stage label reads "Submission" and the onward
        // roster returns (Rules 4, 5).
        const modal2 = await openEditorial(page, PK, seeded.submissionId);
        await expectOnSubmissionStage(modal2);
        await expectStageLabel(modal2, 'Submission');
        await expectQueuedRoster(modal2);

        // Control: "Revert Decline" and "Delete" are no longer offered
        // (Actors rows 6-7).
        await expect(decisionButton(modal2, BUTTONS.revert)).toHaveCount(0);
        await expect(decisionButton(modal2, BUTTONS.delete)).toHaveCount(0);
    });

    test('S6: delete a declined monograph', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u25s6');
        // A scratch press the test alone feeds. The second account holds
        // Press manager and Series editor: a member's last role cannot be
        // removed. The mailbox read is scoped to the Author's fresh address
        // (A8).
        const managerName = `${tag}mg`;
        const secondName = `${tag}ms`;
        const editorName = `${tag}se`;
        const authorName = `${tag}au`;
        const mailTo = `${authorName}@mail.test`;
        await ompApi.createContext({
            tag,
            users: [
                user(managerName, 'Mira', 'Manager', ['manager']),
                user(secondName, `Duo${tag}`, 'Tworoles', ['manager', 'sectionEditor']),
                user(editorName, 'Sena', 'Series', ['sectionEditor']),
                user(authorName, 'Ada', 'Author', ['author']),
            ],
        });
        const seed = (key, title, extra) =>
            ompApi.createSubmission({tag: `${tag}${key}`, context: tag, submitter: authorName, title, ...extra});
        const firstTitle = `First ${tag}`;
        const secondTitle = `Second ${tag}`;
        const [first, second, third] = await Promise.all([
            seed('a', firstTitle, {participants: [{username: editorName, role: 'sectionEditor'}]}),
            seed('b', secondTitle, DECLINED),
            seed('c', `Third ${tag}`, {...DECLINED, participants: [{username: secondName, role: 'sectionEditor'}]}),
        ]);
        expect(await pkpMail.count({to: mailTo})).toBe(0);

        // The Press Manager declines the first monograph on screen: the
        // wizard's own email to the Author is the mailbox's control.
        const page = await pageAs(asUser, managerName);
        const modal = await openEditorial(page, tag, first.submissionId);
        await expectStageLabel(modal, 'Submission');
        await recordDecision(page, modal, BUTTONS.decline);
        const declineMail = await pkpMail.find({to: mailTo});
        expect(await pkpMail.count({to: mailTo})).toBe(1);

        // The "Declined" view lists it before the delete.
        await openDeclinedView(page, tag);
        await expect(page.getByText(firstTitle).first()).toBeVisible();

        // Control: the assigned Series editor sees "Revert Decline" and no
        // "Delete" (Actors row 7).
        const editorPage = await pageAs(asUser, editorName);
        const editorModal = await openEditorial(editorPage, tag, first.submissionId);
        await expectStageLabel(editorModal, 'Declined');
        await expectAboveParticipants(editorModal, [BUTTONS.revert]);

        // The second account has the first monograph open, "Delete" offered.
        const secondPage = await pageAs(asUser, secondName);
        const stale = await openEditorial(secondPage, tag, first.submissionId);
        await expectStageLabel(stale, 'Declined');
        await expectAboveParticipants(stale, [BUTTONS.revert, BUTTONS.delete]);

        // The Press Manager deletes it: the question, "Confirm", the panel
        // closes (Rule 6).
        const modal2 = await openEditorial(page, tag, first.submissionId);
        await expectStageLabel(modal2, 'Declined');
        await expectAboveParticipants(modal2, [BUTTONS.revert, BUTTONS.delete]);
        const deleted = page.waitForResponse(
            (r) => r.url().includes(`/_submissions/${first.submissionId}`) && r.request().method() === 'POST'
        );
        await new WorkflowPage(page, tag).deleteSubmission();
        expect((await deleted).ok()).toBe(true);

        // It is gone from the "Declined" view, which still lists the second
        // (Rule 6; Side effects).
        await openDeclinedView(page, tag);
        await expect(page.getByText(secondTitle).first()).toBeVisible();
        await expect(page.getByText(firstTitle)).toHaveCount(0);

        // The Author's mailbox holds the decline's one message still, and
        // the newest message is that same one (Side effects).
        expect(await pkpMail.count({to: mailTo})).toBe(1);
        expect((await pkpMail.find({to: mailTo})).ID).toBe(declineMail.ID);

        // "Delete" on the monograph already deleted, from the panel the
        // second account still has open (Rule 6b).
        await deleteRefused(secondPage, tag, ACCESS_DENIED.invalidSubmission);

        // The second account on the third monograph, where it is assigned as
        // Series editor: "Revert Decline" and no "Delete" (Actors row 7).
        const assigned = await openEditorial(secondPage, tag, third.submissionId);
        await expectStageLabel(assigned, 'Declined');
        await expectAboveParticipants(assigned, [BUTTONS.revert]);

        // On the second monograph it has "Delete", and leaves the panel open
        // while the Press Manager ends its manager role with "Remove Role".
        const open = await openEditorial(secondPage, tag, second.submissionId);
        await expectStageLabel(open, 'Declined');
        await expectAboveParticipants(open, [BUTTONS.revert, BUTTONS.delete]);
        const access = new UsersAccessPage(page, tag);
        const edit = new SendInvitationWizard(page);
        await access.goto();
        await access.openUserEdit(`Duo${tag}`);
        await edit.pressRemoveRole('Press manager');
        await edit.confirmRemoveRole('Press manager');

        // Its "Delete" is refused, and the second monograph is still listed
        // under "Declined" (Rule 6b).
        await deleteRefused(secondPage, tag, ACCESS_DENIED.role);
        await openDeclinedView(page, tag);
        await expect(page.getByText(secondTitle).first()).toBeVisible();
    });

    test("S7: the author's view offers no decisions", async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u25s7');
        const name = (key) => `${tag}${key}`;
        await ompApi.createContext({
            tag,
            users: [
                user(name('au'), 'Ada', 'Author', ['author']),
                user(name('ed'), 'Edna', 'Editor', ['editor']),
                user(name('se'), 'Sena', 'Series', ['sectionEditor']),
                user(name('tr'), 'Tara', 'Translator', ['translator']),
                user(name('ve'), 'Vera', 'Volume', ['volumeEditor']),
            ],
        });
        const seed = (key, extra) =>
            ompApi.createSubmission({
                tag: name(key),
                context: tag,
                submitter: name('au'),
                title: `Submission ${name(key)}`,
                ...extra,
            });
        const [first, copyediting, broughtBack] = await Promise.all([
            seed('a', {
                participants: [
                    {username: name('se'), role: 'sectionEditor'},
                    {username: name('tr'), role: 'translator'},
                    {username: name('ve'), role: 'volumeEditor'},
                ],
                files: [{file: 'article.pdf'}, {file: 'notes.md', genre: 'Other', uploader: name('se')}],
            }),
            seed('b', IN_COPYEDITING),
            seed('c', BACK_FROM_COPYEDITING),
        ]);
        const bothFiles = ['article.pdf', 'notes.md'];

        // The Author opens the first monograph from My Submissions: the two
        // panels, both files listed, no other panel and no button of any
        // decision, "Delete" or publishing (Rules 1a, 7, 10; Actors rows 2,
        // 7).
        const page = await pageAs(asUser, name('au'));
        const modal = await viewFromMySubmissions(page, tag, name('a'), first.submissionId);
        await expectAuthorStage(modal);
        await submissionFiles(page, tag).expectNames(bothFiles);

        // The one in Copyediting: the status box above "Submission Files"
        // (Rules 8, 10).
        const modal2 = await openAuthorView(page, tag, copyediting.submissionId);
        await gotoSubmissionStage(modal2);
        await expectStatusBoxAboveFiles(modal2, STATUS.inCopyediting);
        await expectPanelHeadings(modal2, ['Status', ...AUTHOR_PANELS]);

        // The one brought back: open at the stage, no status box (Rules 8,
        // 10).
        const modal3 = await openAuthorView(page, tag, broughtBack.submissionId);
        await expectAuthorStage(modal3);
        await expectNoStatusBox(modal3);

        // Control: an Editor on the editorial dashboard sees the same two
        // files, "Participants" and the roster (Rules 1-4).
        const editorPage = await pageAs(asUser, name('ed'));
        const editorModal = await openEditorial(editorPage, tag, first.submissionId);
        await expectOnSubmissionStage(editorModal);
        await expectPanelHeadings(editorModal, EDITORIAL_PANELS);
        await submissionFiles(editorPage, tag).expectNames(bothFiles);
        await expectQueuedRoster(editorModal);

        // The Translator and the Volume editor: the author's two panels from
        // My Submissions, and the access-denied page at the address in the
        // Editor's address bar (Actors row 1).
        const editorialAddress = editorPage.url();
        expect(editorialAddress).toContain(`workflowSubmissionId=${first.submissionId}`);
        for (const key of ['tr', 've']) {
            const theirs = await pageAs(asUser, name(key));
            await expectAuthorStage(await viewFromMySubmissions(theirs, tag, name('a'), first.submissionId));
            await new WorkflowPage(theirs, tag).expectAccessDeniedPage(editorialAddress, ACCESS_DENIED.role);
        }
    });

    test('S8: the press decision roster and its two review routes (OMP1)', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u25s8');
        const [first, second] = await Promise.all([
            seedMonograph(ompApi, `${tag}a`),
            seedMonograph(ompApi, `${tag}b`),
        ]);

        const page = await pageAs(asUser, 'editor.diana');
        const modal = await openEditorial(page, PK, first.submissionId);

        // The buttons read, in order: "Send to External Review", "Accept and
        // Skip Review", "Decline Submission", "Send to Internal Review", and
        // there is no other above "Participants" (Rules 1c, 2-4, 7; OMP1).
        await expectOnSubmissionStage(modal);
        await expectQueuedRoster(modal);

        // "Send to External Review" skips the internal review stage and
        // opens External Review Round 1 directly: the workflow menu shows
        // "External Review" with "Review Round 1" and nothing under
        // "Internal Review" (Rule 2; OMP1).
        await recordDecision(page, modal, BUTTONS.external);
        const external = await openEditorial(page, PK, first.submissionId);
        await expect(
            external.getByRole('heading', {name: 'Workflow: External Review (Round 1)'})
        ).toBeVisible();
        await expect
            .poll(() => menuEntriesUnder(external, 'External Review'), {timeout: 20_000})
            .toEqual(['Review Round 1']);
        expect(await menuEntriesUnder(external, 'Internal Review')).toEqual([]);

        // Control: after the move, the Submission stage shows its panels
        // and no decision buttons (Rule 9).
        await gotoSubmissionStage(external);
        await expectPanelsWithoutButtons(external);

        // "Send to Internal Review" on the second monograph routes into
        // the earlier Internal Review stage: the workflow menu shows
        // "Internal Review" with "Review Round 1" (Rule 2; OMP1).
        const modal2 = await openEditorial(page, PK, second.submissionId);
        await expectQueuedRoster(modal2);
        await recordDecision(page, modal2, BUTTONS.internal);
        const internal = await openEditorial(page, PK, second.submissionId);
        await expect(
            internal.getByRole('heading', {name: 'Workflow: Internal Review (Round 1)'})
        ).toBeVisible();
        await expect
            .poll(() => menuEntriesUnder(internal, 'Internal Review'), {timeout: 20_000})
            .toEqual(['Review Round 1']);
        expect(await menuEntriesUnder(internal, 'External Review')).toEqual([]);

        // Control: after this move too (Rule 9).
        await gotoSubmissionStage(internal);
        await expectPanelsWithoutButtons(internal);
    });

    test('S10: an assistant assigned at the Submission stage', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u25s10');
        const seeded = await seedMonograph(ompApi, tag, {
            participants: [{username: 'assistant.rita', role: 'funding'}],
        });

        // The Funding Coordinator opens the monograph: the three panels, in
        // order, and no "Error" dialog over them (Actors row 1; Rules 1, 1e).
        const page = await pageAs(asUser, 'assistant.rita');
        const modal = await openEditorial(page, PK, seeded.submissionId);
        await expectOnSubmissionStage(modal);
        await expectPanelHeadings(modal, EDITORIAL_PANELS);
        await expect(
            secondaryRegion(modal).getByText('Rita Assistant').first()
        ).toBeVisible();
        const errorDialog = new WorkflowPage(page, PK).errorDialog();
        await expect(errorDialog).toHaveCount(0);

        // Above "Participants" there is no button: none of the roster, none
        // that schedules or publishes (Actors row 2; Rule 7).
        await expectPanelsWithoutButtons(modal);

        // Control: the Press Editor opening the same monograph is offered
        // the whole roster (Rules 2-4).
        const editorPage = await pageAs(asUser, 'editor.diana');
        const editorModal = await openEditorial(editorPage, PK, seeded.submissionId);
        await expectOnSubmissionStage(editorModal);
        await expectQueuedRoster(editorModal);

        // By now the assistant's screen has long settled: still no dialog.
        await expect(errorDialog).toHaveCount(0);
        await expectSubmissionPanels(modal);
    });

    test('S11: reviewers suggested by the author', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u25s11');
        // All four monographs are seeded while the setting is on: the seed
        // refuses a suggestion while it is off.
        const editorName = `${tag}ed`;
        const managerName = `${tag}mg`;
        const authorName = `${tag}au`;
        await ompApi.createContext({
            tag,
            review: {reviewerSuggestionEnabled: true},
            users: [
                user(editorName, 'Edna', 'Editor', ['editor']),
                user(managerName, 'Mira', 'Manager', ['manager']),
                user(authorName, 'Ada', 'Author', ['author']),
            ],
        });
        const seed = (key, extra) =>
            ompApi.createSubmission({
                tag: `${tag}${key}`,
                context: tag,
                submitter: authorName,
                title: `Submission ${tag}${key}`,
                ...extra,
            });
        const suggested = {reviewerSuggestions: [SAM]};
        const [first, second, third, fourth] = await Promise.all([
            seed('a', suggested),
            seed('b', {}),
            seed('c', {...suggested, ...DECLINED}),
            seed('d', {...suggested, ...IN_EXTERNAL_REVIEW}),
        ]);

        // The first monograph: a fourth panel under "Participants" lists
        // "Sam Suggested" with the reason (Rule 1d; Settings).
        const page = await pageAs(asUser, editorName);
        await expectSamSuggested(await openEditorial(page, tag, first.submissionId));

        // Control: the second, which carries none, has the three panels only
        // (Rule 1d).
        const listed = page.waitForResponse((r) =>
            r.url().includes(`/submissions/${second.submissionId}/reviewers/suggestions`)
        );
        const plain = await openEditorial(page, tag, second.submissionId);
        expect((await listed).ok()).toBe(true);
        await expectNoSuggestions(plain);

        // The declined one lists it too (Rule 1d).
        const declined = await openEditorial(page, tag, third.submissionId);
        await expectStageLabel(declined, 'Declined');
        await expectSamSuggested(declined);

        // The one in Review, on its "Submission" entry (Rule 1d).
        const inReview = await openEditorial(page, tag, fourth.submissionId);
        await expect(
            inReview.getByRole('heading', {name: 'Workflow: External Review (Round 1)'})
        ).toBeVisible();
        await gotoSubmissionStage(inReview);
        await expectSamSuggested(inReview, {statusBox: true});

        // The setting switched off: the panel is gone from the first
        // monograph (Rule 1d; Settings).
        const managerPage = await pageAs(asUser, managerName);
        await setReviewerSuggestions(managerPage, tag, false);
        const off = await openEditorial(page, tag, first.submissionId);
        await expectNoSuggestions(off);
        await reopenSubmissionStage(off);
        await expectNoSuggestions(off);

        // Switched on again: it is back, Sam listed (Rule 1d; Settings).
        await setReviewerSuggestions(managerPage, tag, true);
        await expectSamSuggested(await openEditorial(page, tag, first.submissionId));
    });

    // The app's fault, stated in Rule 1e: while "Reviewer Suggestion at
    // Submission" is on, each opening of the "Submission" entry shows an
    // assigned Funding Coordinator an "Error" dialog, "The current role does
    // not have access to this operation.". Mended on `main` by
    // pkp/pkp-lib#13191, with no backport to this version; enabled when the
    // entry opens without the dialog here too.
    test.fixme('S11: an assigned Funding Coordinator opens "Submission" without an "Error" dialog while reviewer suggestions are on (Rule 1e; pkp/pkp-lib#13191)', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u25s11f');
        const fundingName = `${tag}fc`;
        const authorName = `${tag}au`;
        await ompApi.createContext({
            tag,
            review: {reviewerSuggestionEnabled: true},
            users: [
                user(fundingName, 'Fay', 'Funding', ['funding']),
                user(authorName, 'Ada', 'Author', ['author']),
            ],
        });
        const seeded = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: authorName,
            title: `Submission ${tag}`,
            participants: [{username: fundingName, role: 'funding'}],
            reviewerSuggestions: [SAM],
        });

        const page = await pageAs(asUser, fundingName);
        const errorDialog = new WorkflowPage(page, tag).errorDialog();
        const modal = await openEditorial(page, tag, seeded.submissionId);
        // Read by text, not by role: the dialog hides the panel's roles. The
        // discussions list loads last, by which time the dialog has opened.
        await expect(secondaryRegion(modal).getByText('Fay Funding').first()).toBeVisible();
        await expect(modal.getByText('Pre-Review Discussions', {exact: true})).toBeVisible({timeout: 20_000});
        await expect(errorDialog).toHaveCount(0);
        await expectSubmissionPanels(modal);

        // Opened a second time from another entry, still without the dialog.
        await reopenSubmissionStage(modal);
        await expectSubmissionPanels(modal);
        await expect(errorDialog).toHaveCount(0);
    });
});
