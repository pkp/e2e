// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U25-submission-stage.spec.js
 *
 * Submission stage: the OJS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on OJS (S1 to S7, S10 and S11, all OJS/OMP; 8 is
 * OMP's, 9 is OPS's), and one `test.fixme` under S11.
 * Spec: lines/stable-3_5_0/docs/specs/U25-submission-stage.md
 *
 * Deliberately NOT covered (register IDs; OMP1 and OPS1 are the press's and
 * the server's; the spec's Coverage section is the record of everything else
 * left out): A2, A3, A4.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster are
 * read-only (A1, A7). Every test seeds its own submissions with unique tags
 * (M5) and drives roster accounts through `asUser`. S6, S7 and S11 each have a
 * scratch journal with throwaway accounts: S6 because a role is ended and the
 * Author's mailbox is counted (A7, A8), S7 because the seeded roster has no
 * Translator, S11 because it switches "Reviewer Suggestion at Submission" off
 * and on. The Section Editor of S4 is assigned on submit as the seeded
 * section's editor; every other assignment is `participants[]`, the row the
 * "Assign" window writes. In S6 the first submission is declined on screen, so
 * that the Author's mailbox holds one email to count from.
 *
 * Every absence is read with a settled locator and paired with a positive
 * control taken the same way (M4, M6): the panel headings and the buttons
 * above "Participants" are each read as one exact ordered list. Waits are
 * web-first (A5). Everything runs in the parallel `ojs` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {ACCESS_DENIED} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {ReviewSettingsPage} = require('../../../../shared/playwright/pages/ReviewSettingsPages.js');
const {UsersRolesPage, SendInvitationWizard} = require('../pages/UserInvitationPages.js');
const {WorkflowPage, DecisionPage, SUGGESTED_PANEL_HEADING} = require('../pages/ReviewStagePages.js');

const JOURNAL = 'publicknowledge';

/** The three onward decision buttons of Rules 2–4, top to bottom. */
const ONWARD_DECISIONS = ['Send for Review', 'Accept and Skip Review', 'Decline Submission'];

/** The declined state's buttons for whoever may delete (Rules 5, 6). */
const DECLINED_DECISIONS = ['Revert Decline', 'Delete'];

/** The publishing controls of the publication pages, which this stage never shows (Rule 7). */
const PUBLISHING_BUTTONS = ['Schedule For Publication', 'Publish'];

/** The three editorial panels of Rule 1, as the panel headings read in order. */
const EDITORIAL_PANELS = ['Submission Files', 'Pre-Review Discussions', 'Participants'];

/** The author view's two panels of Rule 10. */
const AUTHOR_PANELS = ['Submission Files', 'Pre-Review Discussions'];

/** The status box's sentence once the submission is in Copyediting (Rule 8). */
const IN_COPYEDITING = 'The submission is currently in the Copyediting stage.';

/** "Reviewer Suggestion at Submission" on Settings › Workflow › Review › Setup, by the box's sentence. */
const SUGGESTIONS_BOX = 'Allow authors to suggest potential reviewers at submission process';

/** The states the "Given"s name, as seeds (footnote s). */
const IN_REVIEW = {decisions: ['sendExternalReview'], reviewRounds: [{reviewers: []}]};
const DECLINED_IN_REVIEW = {decisions: ['sendExternalReview', 'decline'], reviewRounds: [{reviewers: []}]};
const ROUND_CANCELLED = {decisions: ['sendExternalReview', 'cancelReviewRound'], reviewRounds: [{reviewers: []}]};
const BACK_FROM_COPYEDITING = {decisions: ['skipExternalReview', 'backFromCopyediting']};
const IN_COPYEDITING_STAGE = {decisions: ['skipExternalReview']};
const DECLINED = {decisions: ['initialDecline']};
const ONE_FILE = {files: [{file: 'article.pdf'}]};

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u25${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (scenarios.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** Seed a submission, queued at the Submission stage unless `extra` says otherwise; returns its number. */
async function seed(ojsApi, tag, {context = JOURNAL, submitter = 'author.alex', ...extra} = {}) {
    const {submissionId} = await ojsApi.createSubmission({
        tag,
        context,
        submitter,
        title: `Submission ${tag}`,
        ...extra,
    });
    return submissionId;
}

/** A page as a given user, plus the workflow page object for it. */
async function workflowAs(asUser, username, contextPath = JOURNAL) {
    const page = await (await asUser(username)).newPage();
    return {page, workflow: new WorkflowPage(page, contextPath)};
}

/** Press a decision button and walk its wizard back to the workflow. */
async function recordDecision(page, workflow, label) {
    await workflow.actionButton(label).click();
    const decision = new DecisionPage(page);
    await decision.expectOpen(label);
    await decision.completeAll();
}

/**
 * The stage as it stands while the submission is queued at it: the three
 * panels with no status box over them, and the onward decisions as the only
 * buttons above "Participants" (Rules 1 to 4, 7, 8).
 */
async function expectQueuedAtStage(workflow) {
    await workflow.expectPageTitle('Submission');
    await workflow.expectStagePanels(EDITORIAL_PANELS);
    await workflow.expectNoStatusBox();
    await workflow.expectButtonsAboveParticipants(ONWARD_DECISIONS);
}

test.describe('submission stage', () => {
    test('S1: open a new submission at the Submission stage', {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const withFile = await seed(ojsApi, `${tag}a`, ONE_FILE);
        const withoutFile = await seed(ojsApi, `${tag}b`);

        // The first article, opened from the dashboard: it lands on the
        // Submission stage with the three panels, in that order (Rules 1,
        // 1a to 1c).
        const {page, workflow} = await workflowAs(asUser, 'editor.diana');
        const dashboard = new EditorialDashboardPage(page, JOURNAL);
        await dashboard.gotoView('active');
        await workflow.openFromRow(await dashboard.findRowByTag(`${tag}a`), withFile);
        await workflow.expectPageTitle('Submission');
        await workflow.expectStagePanels(EDITORIAL_PANELS);
        await workflow.submissionFiles().expectNames(['article.pdf']);

        // The three decisions stand above "Participants" and nothing else
        // does, so no button there schedules or publishes (Rules 1c, 2–4, 7).
        await workflow.expectButtonsAboveParticipants(ONWARD_DECISIONS);

        // Control (Rules 4, 8): no status box above "Submission Files" (the
        // panels and buttons above bound the read), and the stage label
        // under the title reads "Submission".
        await workflow.expectNoStatusBox();
        await workflow.expectStage('Submission');

        // The article without a file: "No Items" (Rule 1a).
        await dashboard.gotoView('active');
        await workflow.openFromRow(await dashboard.findRowByTag(`${tag}b`), withoutFile);
        await workflow.expectPageTitle('Submission');
        await expect(workflow.submissionFiles().noItems()).toBeVisible();
        await workflow.submissionFiles().expectNames([]);
    });

    test('S2: send the submission to review', {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const fresh = await seed(ojsApi, `${tag}a`);
        const cancelled = await seed(ojsApi, `${tag}b`, ROUND_CANCELLED);

        // Control: before the decision the screen offers the three onward
        // decisions (Rules 2–4).
        const {page, workflow} = await workflowAs(asUser, 'editor.diana');
        await workflow.gotoEditorial(fresh);
        await expectQueuedAtStage(workflow);

        await recordDecision(page, workflow, 'Send for Review');

        // The workflow moved to the Review stage: the menu shows "Review"
        // with "Review Round 1" (Rule 2; Side effects).
        await workflow.expectPageTitle('Review (Round 1)');
        await expect(workflow.stageLink('Review')).toBeVisible();
        await expect(workflow.roundLink(1)).toBeVisible();

        // The Submission stage after the move: its panels show under the
        // status box, and no button stands above "Participants" (Rule 9).
        await workflow.selectSubmissionStage();
        await workflow.expectStagePanels(['Status', ...EDITORIAL_PANELS]);
        await workflow.expectButtonsAboveParticipants([]);

        // The article whose only round was cancelled is back at this stage,
        // with no status box and its decisions again (Rule 8).
        await workflow.gotoEditorial(cancelled);
        await expectQueuedAtStage(workflow);
        await workflow.expectStage('Submission');
    });

    test('S3: accept and skip review', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const fresh = await seed(ojsApi, `${tag}a`);
        const broughtBack = await seed(ojsApi, `${tag}b`, BACK_FROM_COPYEDITING);

        // Control (Rule 8): before the decision no status box sits above
        // "Submission Files", bounded by the panels and the buttons.
        const {page, workflow} = await workflowAs(asUser, 'editor.diana');
        await workflow.gotoEditorial(fresh);
        await expectQueuedAtStage(workflow);

        await recordDecision(page, workflow, 'Accept and Skip Review');

        // Straight to the Copyediting stage, no review round created (Rule 3).
        await workflow.expectPageTitle('Copyediting');
        await workflow.expectStage('Copyediting');
        await expect(workflow.roundLink(1)).toHaveCount(0);

        // The Submission stage after the move: the status box directly above
        // "Submission Files", the panels below it, and no button above
        // "Participants", a publishing one included (Rules 7, 8, 9).
        await workflow.selectSubmissionStage();
        await workflow.expectStatusAboveFiles(IN_COPYEDITING);
        await workflow.expectStagePanels(['Status', ...EDITORIAL_PANELS]);
        await workflow.expectButtonsAboveParticipants([]);

        // The article brought back from Copyediting: no status box, and the
        // onward decisions again (Rule 8).
        await workflow.gotoEditorial(broughtBack);
        await expectQueuedAtStage(workflow);
        await workflow.expectStage('Submission');
    });

    test('S4: decline a submission', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const fresh = await seed(ojsApi, `${tag}a`);
        const declinedInReview = await seed(ojsApi, `${tag}b`, DECLINED_IN_REVIEW);

        const {page, workflow} = await workflowAs(asUser, 'editor.diana');
        await workflow.gotoEditorial(fresh);
        await workflow.expectStage('Submission');
        await workflow.expectButtonsAboveParticipants(ONWARD_DECISIONS);
        await recordDecision(page, workflow, 'Decline Submission');

        // Back on the Submission stage: the stage label reads "Declined" in
        // place of "Submission", and "Revert Decline" and "Delete" are the
        // only buttons: no onward one, none that publishes (Rules 4–7).
        await workflow.expectPageTitle('Submission');
        await workflow.expectStage('Declined');
        await workflow.expectButtonsAboveParticipants(DECLINED_DECISIONS);

        // The Journal Manager: "Revert Decline" and, additionally, "Delete"
        // (Rule 6).
        const manager = await workflowAs(asUser, 'manager.maya');
        await manager.workflow.gotoEditorial(fresh);
        await manager.workflow.expectStage('Declined');
        await manager.workflow.expectButtonsAboveParticipants(DECLINED_DECISIONS);

        // Control: the Section Editor (assigned on submit as the section's
        // editor) gets "Revert Decline" and no "Delete" (Rule 6; Actors row 7).
        const sectionEditor = await workflowAs(asUser, 'sectioneditor.ana');
        await sectionEditor.workflow.gotoEditorial(fresh);
        await sectionEditor.workflow.expectStage('Declined');
        await sectionEditor.workflow.expectButtonsAboveParticipants(['Revert Decline']);

        // The article declined in Review: no button on its Submission stage;
        // "Revert Decline" and "Delete" are on its round (Rule 9).
        await workflow.gotoEditorial(declinedInReview);
        await workflow.expectStage('Declined');
        await workflow.selectSubmissionStage();
        await workflow.expectStagePanels(['Status', ...EDITORIAL_PANELS]);
        await workflow.expectButtonsAboveParticipants([]);
        await workflow.selectRound(1);
        await expect(workflow.actionButton('Revert Decline')).toBeVisible();
        await expect(workflow.actionButton('Delete')).toBeVisible();
    });

    test('S5: revert a decline', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const declined = await seed(ojsApi, tag, DECLINED);

        // The declined state as the starting point, the control for the
        // restore: "Declined" under the title, "Revert Decline" and (for an
        // Editor) "Delete", no onward buttons.
        const {page, workflow} = await workflowAs(asUser, 'editor.diana');
        await workflow.gotoEditorial(declined);
        await workflow.expectStage('Declined');
        await workflow.expectButtonsAboveParticipants(DECLINED_DECISIONS);

        await recordDecision(page, workflow, 'Revert Decline');

        // Queued again (Rules 4, 5): the label reads "Submission", the onward
        // buttons are back, and "Revert Decline" and "Delete" are gone, being
        // offered only in the declined state (Actors rows 6–7).
        await workflow.expectPageTitle('Submission');
        await workflow.expectStage('Submission');
        await workflow.expectButtonsAboveParticipants(ONWARD_DECISIONS);
        await expect(workflow.decisionButton('Revert Decline')).toHaveCount(0);
        await expect(workflow.decisionButton('Delete')).toHaveCount(0);
    });

    test('S6: delete a declined submission', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const [manager, second, sectionEditor, author] = ['mg', 'mx', 'se', 'au'].map((k) => `${tag}${k}`);
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                // Two roles: a member's last one cannot be ended.
                {username: second, roles: ['manager', 'sectionEditor']},
                {username: sectionEditor, roles: ['sectionEditor']},
                {username: author, roles: ['author']},
            ],
        });
        const onJournal = {context: tag, submitter: author};
        // Digits: the usernames open with the tag and a letter, and a row
        // carries its Author's.
        const [firstTag, secondTag, thirdTag] = ['1', '2', '3'].map((k) => `${tag}${k}`);
        const first = await seed(ojsApi, firstTag, {
            ...onJournal,
            participants: [{username: sectionEditor, role: 'sectionEditor'}],
        });
        const unassigned = await seed(ojsApi, secondTag, {...onJournal, ...DECLINED});
        const asSectionEditor = await seed(ojsApi, thirdTag, {
            ...onJournal,
            ...DECLINED,
            participants: [{username: second, role: 'sectionEditor'}],
        });

        // The first submission is declined on screen: the decision's email
        // reaches the Author, the mailbox's positive control.
        const mg = await workflowAs(asUser, manager, tag);
        await mg.workflow.gotoEditorial(first);
        await recordDecision(mg.page, mg.workflow, 'Decline Submission');
        await mg.workflow.expectStage('Declined');
        const declineMail = await pkpMail.find({to: mailOf(author), contains: `Submission ${firstTag}`});
        expect(await pkpMail.count({to: mailOf(author)})).toBe(1);

        // Control: the Section Editor assigned to it sees "Revert Decline"
        // and no "Delete" (Actors row 7).
        const se = await workflowAs(asUser, sectionEditor, tag);
        await se.workflow.gotoEditorial(first);
        await se.workflow.expectStage('Declined');
        await se.workflow.expectButtonsAboveParticipants(['Revert Decline']);

        // The "Declined" view lists it, the control for its later absence.
        const declinedView = new EditorialDashboardPage(mg.page, tag);
        await declinedView.rowInView('declined', firstTag);

        // It stands open in both managers' browsers.
        const mx = await workflowAs(asUser, second, tag);
        await mx.workflow.gotoEditorial(first);
        await mx.workflow.expectButtonsAboveParticipants(DECLINED_DECISIONS);
        await mg.workflow.gotoEditorial(first);
        await mg.workflow.expectButtonsAboveParticipants(DECLINED_DECISIONS);

        // "Delete": the dialog's question, "Confirm", and the panel closes
        // (Rule 6).
        await mg.workflow.deleteSubmission();

        // The "Declined" view no longer lists it, while the second submission
        // is found the same way (Rule 6; Side effects).
        await declinedView.rowInView('declined', secondTag);
        await declinedView.gotoView('declined');
        await declinedView.expectNoRowFor(firstTag);

        // Nothing is emailed on the delete (Side effects): the Author's
        // mailbox still holds the decline's email alone. The delete's answer
        // and the list reads above bound the read.
        expect(await pkpMail.count({to: mailOf(author)})).toBe(1);
        expect((await pkpMail.find({to: mailOf(author)})).ID).toBe(declineMail.ID);

        // The second account's panel is still open on the deleted submission:
        // "Delete" and "Confirm" answer "Invalid submission.", and the panel
        // is closed after "OK" (Rule 6b).
        await mx.workflow.deleteSubmissionRefused(ACCESS_DENIED.invalidSubmission);

        // The same manager, assigned to the third submission as its Section
        // Editor: "Revert Decline" and no "Delete" (Actors row 7).
        await mx.workflow.gotoEditorial(asSectionEditor);
        await mx.workflow.expectStage('Declined');
        await mx.workflow.expectButtonsAboveParticipants(['Revert Decline']);

        // The manager role ended while the panel with "Delete" is open: the
        // refusal, the panel closed after "OK", and the submission still on
        // the Journal Manager's "Declined" view (Rule 6b).
        await mx.workflow.gotoEditorial(unassigned);
        await mx.workflow.expectButtonsAboveParticipants(DECLINED_DECISIONS);
        const usersRoles = new UsersRolesPage(mg.page, tag);
        await usersRoles.goto();
        await usersRoles.editUser(mailOf(second));
        const member = new SendInvitationWizard(mg.page);
        await member.openRemoveRole(member.currentRoleRow('Journal manager'));
        await member.confirmRemoveRole();
        await mx.workflow.deleteSubmissionRefused(ACCESS_DENIED.role);
        await declinedView.rowInView('declined', secondTag);
    });

    test('S7: the author\'s view offers no decisions', {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const [editor, sectionEditor, translator, author] = ['ed', 'se', 'tr', 'au'].map((k) => `${tag}${k}`);
        await ojsApi.createContext({
            tag,
            users: [
                {username: editor, roles: ['editor']},
                {username: sectionEditor, roles: ['sectionEditor']},
                {username: translator, roles: ['translator']},
                {username: author, roles: ['author']},
            ],
        });
        const onJournal = {context: tag, submitter: author};
        // Digits: the usernames open with the tag and a letter, and a row
        // carries its Author's.
        const first = await seed(ojsApi, `${tag}1`, {
            ...onJournal,
            participants: [
                {username: sectionEditor, role: 'sectionEditor'},
                {username: translator, role: 'translator'},
            ],
            files: [{file: 'article.pdf'}, {file: 'notes.md', genre: 'Other', uploader: sectionEditor}],
        });
        const inCopyediting = await seed(ojsApi, `${tag}2`, {...onJournal, ...IN_COPYEDITING_STAGE});
        const broughtBack = await seed(ojsApi, `${tag}3`, {...onJournal, ...BACK_FROM_COPYEDITING});
        const bothFiles = ['article.pdf', 'notes.md'];
        const editorialButtons = [...ONWARD_DECISIONS, ...DECLINED_DECISIONS, ...PUBLISHING_BUTTONS];

        // The Author's own first article: the two panels and no other, both
        // files listed, no button of the editors (Rules 1a, 7, 10; Actors
        // rows 2, 7).
        const au = await workflowAs(asUser, author, tag);
        const mySubmissions = new MySubmissionsPage(au.page, tag);
        await mySubmissions.goto();
        await au.workflow.openFromRow(await mySubmissions.findRowByTag(`${tag}1`), first);
        await au.workflow.expectPageTitle('Submission');
        await au.workflow.expectStagePanels(AUTHOR_PANELS);
        await au.workflow.submissionFiles().expectNames(bothFiles);
        await au.workflow.expectNoEditorialButtons(editorialButtons);

        // The article in Copyediting: the status box above "Submission
        // Files" (Rules 8, 10).
        await mySubmissions.goto();
        await au.workflow.openFromRow(await mySubmissions.findRowByTag(`${tag}2`), inCopyediting);
        await au.workflow.selectSubmissionStage();
        await au.workflow.expectStatusAboveFiles(IN_COPYEDITING);
        await au.workflow.expectStagePanels(['Status', ...AUTHOR_PANELS]);

        // The article brought back: no status box (Rules 8, 10).
        await mySubmissions.goto();
        await au.workflow.openFromRow(await mySubmissions.findRowByTag(`${tag}3`), broughtBack);
        await au.workflow.expectPageTitle('Submission');
        await au.workflow.expectStagePanels(AUTHOR_PANELS);
        await au.workflow.expectNoStatusBox();

        // Control: an Editor opening the first article from the editorial
        // dashboard sees the same two files, "Participants" and the three
        // decisions (Rules 1–4). The address bar is kept for the Translator.
        const ed = await workflowAs(asUser, editor, tag);
        const dashboard = new EditorialDashboardPage(ed.page, tag);
        // Not "Assigned to me", the landing view: this Editor is assigned to nothing.
        await dashboard.gotoView('active');
        await ed.workflow.openFromRow(await dashboard.findRowByTag(`${tag}1`), first);
        await expectQueuedAtStage(ed.workflow);
        await ed.workflow.submissionFiles().expectNames(bothFiles);
        await expect(ed.page).toHaveURL(/\/dashboard\/editorial\?.*workflowMenuKey=/);
        const editorialAddress = ed.page.url();
        expect(new URL(editorialAddress).searchParams.get('workflowSubmissionId')).toBe(String(first));

        // The assigned Translator: the author's view from My Submissions, and
        // the access-denied page at the editorial address (Actors row 1).
        const tr = await workflowAs(asUser, translator, tag);
        const translatorList = new MySubmissionsPage(tr.page, tag);
        await translatorList.goto();
        await tr.workflow.openFromRow(await translatorList.findRowByTag(`${tag}1`), first);
        await tr.workflow.expectPageTitle('Submission');
        await tr.workflow.expectStagePanels(AUTHOR_PANELS);
        await tr.workflow.expectNoEditorialButtons(editorialButtons);
        await tr.workflow.frame.expectAccessDeniedPage(editorialAddress, ACCESS_DENIED.role);
    });

    test('S10: an assistant assigned at the Submission stage', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        // The Funding Coordinator (the one default assistant group whose
        // stage set includes the Submission stage); the seeded journal keeps
        // "Reviewer Suggestion at Submission" off.
        const submissionId = await seed(ojsApi, tag, {
            participants: [{username: 'assistant.rita', role: 'funding'}],
        });

        // The three panels, in that order, and no button above "Participants":
        // no decision, none that schedules or publishes (Actors rows 1, 2;
        // Rules 1, 7).
        const funding = await workflowAs(asUser, 'assistant.rita');
        const dashboard = new EditorialDashboardPage(funding.page, JOURNAL);
        await dashboard.goto();
        await funding.workflow.openFromRow(await dashboard.findRowByTag(tag), submissionId);
        await funding.workflow.expectPageTitle('Submission');
        await funding.workflow.expectStagePanels(EDITORIAL_PANELS);
        await funding.workflow.expectButtonsAboveParticipants([]);

        // No "Error" dialog over them (Rule 1e): one would take the panel out
        // of the role reads above, and they are taken again after it.
        await expect(funding.workflow.errorDialog()).toHaveCount(0);
        await funding.workflow.expectStagePanels(EDITORIAL_PANELS);

        // Control: an Editor opening the same submission is offered the
        // three decisions (Rules 2–4).
        const editor = await workflowAs(asUser, 'editor.diana');
        await editor.workflow.gotoEditorial(submissionId);
        await expectQueuedAtStage(editor.workflow);
    });

    test('S11: reviewers suggested by the author', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const [editor, manager, author] = ['ed', 'mg', 'au'].map((k) => `${tag}${k}`);
        await ojsApi.createContext({
            tag,
            review: {reviewerSuggestionEnabled: true},
            users: [
                {username: editor, roles: ['editor']},
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
        });
        const reason = 'Knows the field.';
        const onJournal = {context: tag, submitter: author};
        const suggesting = {
            ...onJournal,
            reviewerSuggestions: [
                {givenName: 'Sam', familyName: 'Suggested', email: 'sam.suggested@mail.test', suggestionReason: reason},
            ],
        };
        const first = await seed(ojsApi, `${tag}a`, suggesting);
        const second = await seed(ojsApi, `${tag}b`, onJournal);
        const third = await seed(ojsApi, `${tag}c`, {...suggesting, ...DECLINED});
        const fourth = await seed(ojsApi, `${tag}d`, {...suggesting, ...IN_REVIEW});

        const {page, workflow} = await workflowAs(asUser, editor, tag);
        // Built before the first landing: it follows the panel's list fetch.
        const suggestions = workflow.suggestedReviewers();

        // The first article: a fourth panel under "Participants", listing
        // "Sam Suggested" with the reason (Rule 1d; Settings).
        await workflow.gotoEditorial(first);
        await workflow.expectPageTitle('Submission');
        await workflow.expectStagePanels([...EDITORIAL_PANELS, SUGGESTED_PANEL_HEADING]);
        await workflow.expectSuggestedReviewer('Sam Suggested', reason);
        await expect(suggestions.rows()).toHaveCount(1);

        // The declined article lists it too (Rule 1d).
        await workflow.gotoEditorial(third);
        await workflow.expectStage('Declined');
        await workflow.expectPageTitle('Submission');
        await workflow.expectStagePanels([...EDITORIAL_PANELS, SUGGESTED_PANEL_HEADING]);
        await workflow.expectSuggestedReviewer('Sam Suggested', reason);

        // So does the article in Review, on its Submission stage (Rule 1d).
        await workflow.gotoEditorial(fourth);
        await workflow.expectPageTitle('Review (Round 1)');
        await workflow.selectSubmissionStage();
        await workflow.expectStagePanels(['Status', ...EDITORIAL_PANELS, SUGGESTED_PANEL_HEADING]);
        await workflow.expectSuggestedReviewer('Sam Suggested', reason);

        // Control: with the setting on, the second article has the three
        // panels and no fourth, read once the list's fetch has answered
        // (Rule 1d).
        await workflow.gotoEditorial(second);
        await workflow.expectPageTitle('Submission');
        await suggestions.loaded();
        await workflow.expectStagePanels(EDITORIAL_PANELS);
        await workflow.expectNoSuggestedReviewersPanel();

        // The Journal Manager switches the setting off: the first article
        // has the three panels alone (Rule 1d; Settings).
        const settings = new ReviewSettingsPage(await (await asUser(manager)).newPage(), tag);
        await settings.goto('Setup');
        await expect(settings.setup.checkbox(SUGGESTIONS_BOX)).toBeChecked();
        await settings.setup.checkbox(SUGGESTIONS_BOX).uncheck();
        await settings.setup.save();
        await workflow.gotoEditorial(first);
        await workflow.expectPageTitle('Submission');
        await workflow.expectStagePanels(EDITORIAL_PANELS);
        await workflow.expectButtonsAboveParticipants(ONWARD_DECISIONS);
        await workflow.expectNoSuggestedReviewersPanel();

        // Switched on again, the panel is back (Rule 1d; Settings).
        await settings.goto('Setup');
        await expect(settings.setup.checkbox(SUGGESTIONS_BOX)).not.toBeChecked();
        await settings.setup.checkbox(SUGGESTIONS_BOX).check();
        await settings.setup.save();
        await workflow.gotoEditorial(first);
        await workflow.expectPageTitle('Submission');
        await workflow.expectStagePanels([...EDITORIAL_PANELS, SUGGESTED_PANEL_HEADING]);
        await workflow.expectSuggestedReviewer('Sam Suggested', reason);
    });

    // The app's fault, stated in Rule 1e and shown by this version alone:
    // with "Reviewer Suggestion at Submission" on, an assigned Funding
    // Coordinator who opens the "Submission" entry gets an "Error" dialog,
    // "The current role does not have access to this operation." Mended on
    // `main` by pkp/pkp-lib#13191, not backported. Enabled when the entry
    // opens without the dialog.
    test.fixme('S11: a Funding Coordinator opens the "Submission" entry without an "Error" dialog while reviewer suggestions are on (Rule 1e; pkp/pkp-lib#13191, no backport)', async ({asUser, ojsApi}, testInfo) => {
        const tag = makeTag('s11f', testInfo);
        const [funding, author] = ['fc', 'au'].map((k) => `${tag}${k}`);
        await ojsApi.createContext({
            tag,
            review: {reviewerSuggestionEnabled: true},
            users: [
                {username: funding, roles: ['funding']},
                {username: author, roles: ['author']},
            ],
        });
        const submissionId = await seed(ojsApi, `${tag}a`, {
            context: tag,
            submitter: author,
            participants: [{username: funding, role: 'funding'}],
        });

        const {workflow} = await workflowAs(asUser, funding, tag);
        const suggestions = workflow.suggestedReviewers();
        await workflow.gotoEditorial(submissionId);
        await workflow.expectPageTitle('Submission');
        await suggestions.loaded();
        await expect(workflow.errorDialog()).toHaveCount(0);
        await workflow.expectStagePanels(EDITORIAL_PANELS);
        await expect(workflow.errorDialog()).toHaveCount(0);
    });
});
