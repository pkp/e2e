// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U33-production-stage.spec.js
 *
 * Production stage — the OPS suite of stable-3_5_0, one test per scenario
 * the spec runs on a preprint server: S8, which doubles as the absence
 * scenario for the journal's file list and notices (register OPS1; every
 * absence beside a positive control, PRINCIPLES M4, M6), and S9, the server's
 * own decisions. S1–S7 are the journal's and the press's.
 * Spec: lines/stable-3_5_0/docs/specs/U33-production-stage.md
 *
 * Not covered (register IDs; PRINCIPLES M3; the spec's Coverage section is
 * the record of everything else left out):
 * - 🐞 A3, A6, OJS4, OMP2, OPS2 (S9 reads that the closing text of "Revert
 *   Decline" names the preprint, never the stage it names).
 * - ❓ A2, OJS1, OJS2, OJS3; A1, A5 and OPS3 are read as the spec's current
 *   text (S8, S8 and S9) and move with it.
 * - ✅ OMP1.
 *
 * Seeding: scenario endpoints only, a scratch preprint server with throwaway
 * accounts per test; its one section stores a word limit, without which
 * "Title & Abstract" opens under an "Error" window (spec footnote s). S9
 * reads a mailbox: every read is scoped by the throwaway Author's address,
 * and "no new email" is bounded by the two emails that did arrive (A8).
 */
const {test, expect} = require('../support/fixtures.js');
const {EditorialDashboardPage} = require('../pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');
const {DecisionPage} = require('../pages/DecisionPage.js');
const {ProductionStagePage, DISCUSSIONS_PANEL} = require('../pages/ProductionStagePages.js');

/** The scratch server's section, with an abstract word limit stored (0: none). */
const SECTIONS = [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}];

/** The preprint server's single stage entry (Rule 2; Settings bullet 4). */
const OPS_STAGES = ['Production'];

/** The queued preprint's buttons (Rule 1). */
const QUEUED_BUTTONS = ['Post the preprint', 'Decline Submission'];

/** The declined preprint's buttons for a manager, and for whoever is there as Moderator (Rules 9–11; OPS3). */
const DECLINED_BUTTONS_MANAGER = ['Post the preprint', 'Revert Decline', 'Delete'];
const DECLINED_BUTTONS_MODERATOR = ['Post the preprint', 'Revert Decline'];

/** The decision emails' subjects (Side effects; the install defaults). */
const DECLINE_SUBJECT = 'Your submission has been declined';
const REVERT_SUBJECT = 'We have reversed the decision to decline your submission';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u33${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/** A page as a given user, plus the Production entry's page object for it. */
async function productionAs(asUser, appContext, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    const stage = new ProductionStagePage(page, contextPath, {appContext});
    return {page, stage, workflow: stage.frame};
}

test.describe('production stage (U33) — OPS', () => {
    test('S8: open a preprint on a preprint server', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const managerName = `${tag}mg`;
        const moderatorName = `${tag}md`;
        const authorName = `${tag}au`;

        // Given: a scratch preprint server; a submitted preprint with a
        // Moderator limited to recommendations, and a posted one.
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [
                user(managerName, 'Mira', 'Manager', ['manager']),
                user(moderatorName, 'Mona', 'Moderator', ['sectionEditor']),
                user(authorName, 'Ada', 'Author', ['author']),
            ],
        });
        const [queued, posted] = await Promise.all([
            opsApi.createSubmission({
                tag: `${tag}q`,
                context: tag,
                submitter: authorName,
                title: `Preprint ${tag}`,
                participants: [{username: moderatorName, role: 'sectionEditor', recommendOnly: true}],
            }),
            opsApi.createSubmission({
                tag: `${tag}p`,
                context: tag,
                submitter: authorName,
                title: `Posted ${tag}`,
                published: true,
            }),
        ]);

        // ── The workflow menu ────────────────────────────────────────────
        // The Preprint Server Manager opens the preprint's workflow: the
        // "Workflow" group lists "Production" alone and the bubble reads
        // "Production" (Rule 2).
        const manager = await productionAs(asUser, appContext, managerName, tag);
        await manager.workflow.gotoEditorial(queued.submissionId);
        await manager.workflow.expectStageHeading('Production');
        await manager.workflow.expectStage('Production');
        await expect(manager.workflow.stageLink('Production')).toBeVisible();
        await expect.poll(() => manager.workflow.stageLabels(), {timeout: 30_000}).toEqual(OPS_STAGES);

        // ── The Production stage ─────────────────────────────────────────
        // Under the language line stands "Discussions", in the right-hand
        // column "Participants", and no other panel or box: no "Production
        // Ready Files", no notice (Rules 1, 3e; OPS1). These two panels and
        // the two buttons below are the scenario's "Control".
        await manager.stage.expectLanguageLineFirst('English');
        await manager.stage.expectPanels();
        await manager.stage.expectNoJournalSurfaces();

        // Above "Participants": "Post the preprint", highlighted, then
        // "Decline Submission" (Rule 1).
        await manager.stage.expectDecisionButtons(QUEUED_BUTTONS);
        await manager.stage.expectHighlighted('Post the preprint');
        await manager.stage.expectNotHighlighted('Decline Submission');

        // The given Moderator is there with the limit.
        await expect(manager.stage.recommendOnlyMark('Mona Moderator')).toBeVisible();

        // ── "Post the preprint" ──────────────────────────────────────────
        // Press it: the newest version's "Title & Abstract" page opens under
        // the "Preprint" group, and the preprint has not moved. "Production"
        // again: the entry is as before, with both buttons (Rule 6).
        await manager.stage.pressPostThePreprint();
        await manager.workflow.expectSelected('Title & Abstract');
        expect(await manager.workflow.publicationPages()).toContain('Title & Abstract');
        await manager.workflow.expectVersion(1);
        await manager.workflow.expectStage('Production');
        await manager.workflow.selectStage('Production');
        await manager.stage.expectPanels();
        await manager.stage.expectDecisionButtons(QUEUED_BUTTONS);

        // ── The recommending Moderator ───────────────────────────────────
        // The same two panels and "Post the preprint" alone: no "Decline
        // Submission" and no recommendation control (A1 as the spec's
        // current text; Actors row 6).
        const recommending = await productionAs(asUser, appContext, moderatorName, tag);
        await recommending.stage.gotoProduction(queued.submissionId);
        await recommending.workflow.expectStage('Production');
        await recommending.stage.expectPanels();
        await recommending.stage.expectDecisionButtons(['Post the preprint']);
        await expect(recommending.stage.decisionButton('Decline Submission')).toHaveCount(0);
        await expect(recommending.stage.recommendationControls()).toHaveCount(0);

        // ── The posted preprint ──────────────────────────────────────────
        // The status box "Submission published." above "Discussions",
        // "Participants" beside it, and "Post the preprint" alone: neither
        // "Decline Submission" nor "Revert Decline" (Rule 8c; A5 as the
        // spec's current text).
        await manager.stage.gotoProduction(posted.submissionId);
        await manager.workflow.expectStatus('Submission published.');
        await manager.stage.expectPanels(['Status']);
        await manager.stage.expectDecisionButtons(['Post the preprint']);
        await expect(manager.stage.decisionButton('Decline Submission')).toHaveCount(0);
        await expect(manager.stage.decisionButton('Revert Decline')).toHaveCount(0);
        await manager.stage.expectNoJournalSurfaces();
    });

    test('S9: decline, revert and delete a preprint', async ({asUser, opsApi, appContext, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const managerName = `${tag}mg`;
        const managerModeratorName = `${tag}mm`;
        const moderatorName = `${tag}md`;
        const authorName = `${tag}au`;
        const mailTo = `${authorName}@mail.test`;

        // Given: a scratch preprint server with two managers, a Moderator
        // and an Author; the Author's submitted preprint, with the Moderator
        // and the second manager both assigned as Moderator, and the
        // Author's second preprint, declined.
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [
                user(managerName, 'Mira', 'Manager', ['manager']),
                user(managerModeratorName, 'Mel', 'Managermod', ['manager', 'sectionEditor']),
                user(moderatorName, 'Mona', 'Moderator', ['sectionEditor']),
                user(authorName, 'Ada', 'Author', ['author']),
            ],
        });
        const queuedTitle = `Preprint ${tag}`;
        const declinedTitle = `Second ${tag}`;
        const [queued, declined] = await Promise.all([
            opsApi.createSubmission({
                tag: `${tag}q`,
                context: tag,
                submitter: authorName,
                title: queuedTitle,
                participants: [
                    {username: moderatorName, role: 'sectionEditor'},
                    {username: managerModeratorName, role: 'sectionEditor'},
                ],
            }),
            opsApi.createSubmission({
                tag: `${tag}d`,
                context: tag,
                submitter: authorName,
                title: declinedTitle,
                decisions: ['decline'],
            }),
        ]);
        // Seeding sends no mail: the Author's mailbox starts empty.
        expect(await pkpMail.count({to: mailTo})).toBe(0);

        // ── The Author's view ────────────────────────────────────────────
        // The Author opens the preprint from My Submissions: no "Workflow"
        // group (the "Preprint" group is the control), the view opens on
        // "Title & Abstract", and the group's last page, "Discussions",
        // shows the list with its "Add discussion" (Rule 12).
        const author = await productionAs(asUser, appContext, authorName, tag);
        const mySubmissions = new MySubmissionsPage(author.page, tag);
        await mySubmissions.goto();
        await mySubmissions.expectViewHeading('Active submissions', 1);
        const row = mySubmissions.row(queuedTitle);
        await expect(row).toBeVisible({timeout: 30_000});
        await author.workflow.openFromRow(row, queued.submissionId);
        await author.workflow.expectStage('Production');
        await author.workflow.expectPageHeading('Title & Abstract');
        await author.workflow.expectSelected('Title & Abstract');
        await author.workflow.expectVersion(1);
        const authorPages = await author.workflow.publicationPages();
        expect(authorPages.at(-1)).toBe(DISCUSSIONS_PANEL);
        await expect(author.workflow.publicationGroup()).toBeVisible();
        await expect(author.workflow.workflowGroup()).toHaveCount(0);
        await expect(author.workflow.stageLink('Production')).toHaveCount(0);
        const authorAddress = author.page.url();
        expect(author.workflow.submissionIdFromUrl()).toBe(String(queued.submissionId));
        await author.workflow.selectPage(DISCUSSIONS_PANEL);
        await author.stage.discussions.expectOpen();
        await expect(author.stage.discussions.addLink()).toBeVisible();

        // ── "Decline Submission" ─────────────────────────────────────────
        // The scenario's "Control" first: before the decision the entry
        // offers "Post the preprint" and "Decline Submission", and neither
        // "Revert Decline" nor "Delete" (Rule 1).
        const manager = await productionAs(asUser, appContext, managerName, tag);
        await manager.stage.gotoProduction(queued.submissionId);
        await manager.workflow.expectStage('Production');
        await manager.stage.expectDecisionButtons(QUEUED_BUTTONS);
        await expect(manager.stage.decisionButton('Revert Decline')).toHaveCount(0);
        await expect(manager.stage.decisionButton('Delete')).toHaveCount(0);

        // Press it: the wizard has the "Notify Authors" page alone. Recorded,
        // it closes on "Submission Declined" with its sentence, and the
        // bubble reads "Declined" (Rule 9).
        const decision = new DecisionPage(manager.page);
        await manager.stage.decisionButton('Decline Submission').click();
        await decision.expectOpen('Decline Submission');
        await decision.expectSteps(['Notify Authors']);
        await expect(decision.stepHeading('Notify Authors')).toBeVisible();
        const declinedDialog = await decision.recordDecision('Submission Declined');
        await expect(declinedDialog).toContainText(
            `The submission, ${queuedTitle}, has been declined and sent to the archives. All notifications have been sent, except any you chose to skip.`
        );
        await decision.viewSubmission();
        await manager.workflow.expectOpen(queued.submissionId);
        await manager.workflow.expectStage('Declined');

        // ── The declined preprint's buttons ──────────────────────────────
        // Reopened, the workflow is on "Title & Abstract"; "Production"
        // offers "Revert Decline" and "Delete", "Post the preprint" still
        // beside them (Rule 9; OPS3 as the spec's current text).
        await manager.workflow.gotoEditorial(queued.submissionId);
        await manager.workflow.expectStage('Declined');
        await manager.workflow.expectPageHeading('Title & Abstract');
        await manager.workflow.expectSelected('Title & Abstract');
        const managerAddress = manager.page.url();
        await manager.workflow.selectStage('Production');
        await manager.stage.expectDecisionButtons(DECLINED_BUTTONS_MANAGER);
        await expect(manager.stage.decisionButton('Decline Submission')).toHaveCount(0);

        // ── The dashboard's "Declined" view ──────────────────────────────
        // Lists the preprint, beside the one seeded declined (Rule 9).
        const dashboard = new EditorialDashboardPage(manager.page, tag);
        await dashboard.gotoView('declined');
        await dashboard.expectViewHeading('Declined', 2);
        await expect(dashboard.row(queuedTitle)).toBeVisible({timeout: 30_000});
        await expect(dashboard.row(declinedTitle)).toBeVisible();

        // ── The Author's mailbox ─────────────────────────────────────────
        // Holds "Your submission has been declined" (Side effects).
        await pkpMail.find({to: mailTo, contains: queuedTitle, subject: DECLINE_SUBJECT});
        expect(await pkpMail.count({to: mailTo})).toBe(1);

        // ── The Author's view after the decision ─────────────────────────
        // "Active submissions" is empty. By the address it had before, the
        // same pages show under the bubble "Declined", with "Status:
        // Unposted" on "Title & Abstract" and no word of the decision, there
        // or on "Discussions" (Rule 12).
        await mySubmissions.goto();
        await mySubmissions.expectViewHeading('Active submissions', 0);
        await expect(mySubmissions.emptyState()).toBeVisible({timeout: 30_000});
        await expect(mySubmissions.row(queuedTitle)).toHaveCount(0);
        await author.page.goto(authorAddress);
        await author.workflow.expectOpen(queued.submissionId);
        await author.workflow.expectStage('Declined');
        await author.workflow.expectPageHeading('Title & Abstract');
        await author.workflow.expectPublicationStatus('Unposted');
        await expect(
            author.workflow.primaryColumn().getByRole('button', {name: 'Save', exact: true})
        ).toBeVisible({timeout: 30_000});
        expect(await author.workflow.publicationPages()).toEqual(authorPages);
        await expect(author.workflow.workflowGroup()).toHaveCount(0);
        await expect(author.workflow.primaryColumn().getByText(/declin/i)).toHaveCount(0);
        await expect(author.workflow.controlsLeft().getByText(/declin/i)).toHaveCount(0);
        await author.workflow.selectPage(DISCUSSIONS_PANEL);
        await author.stage.discussions.expectOpen();
        await expect(author.stage.discussions.addLink()).toBeVisible();
        await expect(author.workflow.primaryColumn().getByText(/declin/i)).toHaveCount(0);

        // ── The Moderator on the declined preprint ───────────────────────
        // No "Declined" view among the Moderator's ("Assigned to me" is the
        // control), so they open the address on the manager's screen and
        // select "Production": "Post the preprint" and "Revert Decline", no
        // "Delete" (Rules 9, 11; Actors rows 7–8).
        const moderator = await productionAs(asUser, appContext, moderatorName, tag);
        const moderatorDashboard = new EditorialDashboardPage(moderator.page, tag);
        await moderatorDashboard.goto();
        await expect(moderatorDashboard.viewLink('Assigned to me')).toBeVisible({timeout: 30_000});
        await expect(moderatorDashboard.viewLink('Declined')).toHaveCount(0);
        await moderator.page.goto(managerAddress);
        await moderator.workflow.expectOpen(queued.submissionId);
        await moderator.workflow.expectStage('Declined');
        await moderator.workflow.selectStage('Production');
        await expect(moderator.stage.participantRow('Mona Moderator')).toBeVisible({timeout: 30_000});
        await moderator.stage.expectDecisionButtons(DECLINED_BUTTONS_MODERATOR);
        await expect(moderator.stage.decisionButton('Delete')).toHaveCount(0);

        // ── The Preprint Server Manager assigned only as Moderator ───────
        // The same two buttons and no "Delete", which the first manager has
        // on this very preprint (Rule 11; Actors rows 7–8).
        const managerModerator = await productionAs(asUser, appContext, managerModeratorName, tag);
        await managerModerator.stage.gotoProduction(queued.submissionId);
        await managerModerator.workflow.expectStage('Declined');
        await expect(managerModerator.stage.participantRow('Mel Managermod')).toBeVisible({timeout: 30_000});
        await managerModerator.stage.expectDecisionButtons(DECLINED_BUTTONS_MODERATOR);
        await expect(managerModerator.stage.decisionButton('Delete')).toHaveCount(0);

        // ── "Revert Decline" ─────────────────────────────────────────────
        // The first manager presses it: the "Notify Authors" page alone, and
        // "Submission Reactivated" with a text that names the preprint (the
        // stage it names is OPS2 🐞, not read). The bubble reads
        // "Production", the buttons are the queued preprint's again, the
        // preprint has left "Declined" (Rule 10), and the Author's mailbox
        // holds the reversal (Side effects).
        await manager.stage.gotoProduction(queued.submissionId);
        await manager.workflow.expectStage('Declined');
        await manager.stage.decisionButton('Revert Decline').click();
        await decision.expectOpen('Revert Decline');
        await decision.expectSteps(['Notify Authors']);
        await expect(decision.stepHeading('Notify Authors')).toBeVisible();
        const revertedDialog = await decision.recordDecision('Submission Reactivated');
        await expect(revertedDialog).toContainText(`The submission, ${queuedTitle},`);
        await decision.viewSubmission();
        await manager.workflow.expectOpen(queued.submissionId);
        await manager.workflow.expectStage('Production');
        await manager.workflow.selectStage('Production');
        await manager.stage.expectDecisionButtons(QUEUED_BUTTONS);
        await expect(manager.stage.decisionButton('Revert Decline')).toHaveCount(0);
        await expect(manager.stage.decisionButton('Delete')).toHaveCount(0);
        await dashboard.gotoView('declined');
        await dashboard.expectViewHeading('Declined', 1);
        await expect(dashboard.row(declinedTitle)).toBeVisible({timeout: 30_000});
        await expect(dashboard.row(queuedTitle)).toHaveCount(0);
        await pkpMail.find({to: mailTo, contains: queuedTitle, subject: REVERT_SUBJECT});
        expect(await pkpMail.count({to: mailTo})).toBe(2);

        // ── "Delete" on the second, declined preprint ────────────────────
        // "Delete" stands beside "Revert Decline"; pressed and confirmed,
        // the preprint is gone from "Declined", and the Author's mailbox
        // holds the two decision emails and no new one (Rule 11; Side
        // effects).
        await manager.stage.gotoProduction(declined.submissionId);
        await manager.workflow.expectStage('Declined');
        await manager.stage.expectDecisionButtons(DECLINED_BUTTONS_MANAGER);
        await manager.workflow.deleteSubmission();
        await dashboard.gotoView('declined');
        await dashboard.expectViewHeading('Declined', 0);
        await expect(dashboard.emptyState()).toBeVisible({timeout: 30_000});
        await expect(dashboard.row(declinedTitle)).toHaveCount(0);
        expect(await pkpMail.count({to: mailTo})).toBe(2);
        expect(await pkpMail.count({to: mailTo, contains: declinedTitle})).toBe(0);
    });
});
