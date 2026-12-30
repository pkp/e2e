// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U34-editorial-decision-recording.spec.js
 *
 * Editorial decision recording — the OJS suite of stable-3_5_0, one test per
 * canonical scenario the spec runs on a journal: the nine common scenarios
 * (1–8 and 12) and scenario 10 ({OJS} "Request Payment"); 9 is {OPS} and 11
 * {OMP}.
 * Spec: lines/stable-3_5_0/docs/specs/U34-editorial-decision-recording.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out). Where a scenario marks one of
 * them, the test reads what stands around it and says so in place:
 * - 🐞 A6, A9, A11, A14, A15, A16, A17, A18, A19, A20, A21, A22, A23, OJS1;
 *   OPS2 is the preprint server's.
 * - ❓ A1, A2, A4, A5, A7, A8, A10, A12, A24, A25, A26, A27, A28.
 *
 * Seeding: scenario endpoints only; `publicknowledge` and the seeded roster
 * are read-only (A1, A7). S1, S2 and S4 run on the seeded journal with
 * scratch submissions (`author.alex` in ART auto-assigns `editor.diana`);
 * S3, S5, S6, S7, S8, S10 and S12 run on scratch journals with throwaway
 * accounts, because each reads a mailbox (A8: every read scoped by a
 * throwaway address, every silence bounded by a message that did arrive) or
 * needs a setting at its non-default end. States with no seed key are built
 * on screen before the scenario's first step (footnote s1): a revision, a
 * reviewer's file with the review confirmed in "Read Review", a contributor
 * (`contributors[]` answers 400 on this version), an edited template and its
 * alternative, "Notify All Authors", the payments set-up. States that stand
 * for one request alone (an upload's progress bar, "Searching", the greyed
 * letter) are read with that request held. Tags are unique per run (M5);
 * waits are web-first (A5). Everything runs in the parallel `ojs` project.
 */
const fs = require('fs');
const {test, expect} = require('../support/fixtures.js');
const {TasksPanel, DISCUSSION_TASK} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {UsersListPage, DisableUserWindow} = require('../../../../shared/playwright/pages/UsersManagementPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {ContributorsPanel} = require('../pages/ContributorPages.js');
const {
    WorkflowPage,
    FIXTURE_PDF,
    FIXTURE_PDF_NAME,
    openReadReview,
    confirmReview,
} = require('../pages/ReviewStagePages.js');
const {CopyeditingStagePage, DRAFT_FILES} = require('../pages/CopyeditingStagePages.js');
const {
    DecisionWizardPage,
    ComposerPage,
    CANCEL_DIALOG,
    CANCEL_QUESTION,
    MINIMUM_QUESTION,
    WRONG_STAGE,
    REVIEW_FILES_WINDOW,
    SUBMISSION_FILES_WINDOW,
    LIBRARY_FILES_WINDOW,
    REQUIRED_STRING,
    INVALID_EMAIL,
} = require('../pages/DecisionWizardPages.js');
const {ManageEmailsPage, WorkflowEmailsSettingsPage, PaymentsSetupPage} = require('../pages/DecisionSettingsPages.js');

const JOURNAL = 'publicknowledge';
const JOURNAL_NAME = 'Journal of Public Knowledge';
const EDITOR = 'editor.diana';
const EDITOR_NAME = 'Diana Editor';
const AUTHOR = 'author.alex';
const AUTHOR_NAME = 'Alex Author';

/** Footnote s1's decision numbers. */
const DECISION_ACCEPT = 2;
const DECISION_SEND_TO_PRODUCTION = 7;
const DECISION_DECLINE = 8;
const DECISION_DECLINE_REVIEW = 6;
const DECISION_RECOMMEND_ACCEPT = 9;
const DECISION_CANCEL_ROUND = 31;
/** A number no decision of the journal carries. */
const DECISION_UNKNOWN = 33;

/** The refusals a typed address answers (Actors row 4; Rule 12). */
const NO_ROLE_ACCESS = 'The current role does not have access to this operation.';
const NOT_ASSIGNED = 'You must be assigned to this submission in order to record an editorial decision.';
const NO_PERMISSION = 'You do not have permission to record this decision on this submission.';

const NO_SUCH_DECISION = 'This decision could not be found. Please provide a recognized decision type.';
const ALREADY_PUBLISHED =
    'You can not record a decision or recommend a decision for this submission because it has already been published.';

/** The sentences under the headings (Rule 11's table). */
const SENTENCE = {
    accept: 'This submission will be accepted for publication and sent for copyediting.',
    declineSubmission:
        'This submission will be declined for publication. No further review will be conducted and the submission will be archived.',
    requestRevisions: 'The author must provide revisions before this submission will be accepted for publication.',
    resubmit:
        'The author must provide revisions that will be sent for another round of review before this submission will be accepted for publication.',
    cancelRound:
        'Cancel the current round of review and send the submission back to the last round of review. If this is the first review round, it will be sent back to the submission stage.',
    recommendAccept: 'Recommend that this submission be accepted for publication and sent for copyediting.',
    recommendDecline: 'Recommend that the submission be declined for publication.',
};

/** The "Notify Editors" page's guidance (Rule 13). */
const NOTIFY_EDITORS_GUIDANCE =
    'Send a message to the deciding editors to let them know the recommendation. Explain why this recommendation was made in response to the recommendations and comments submitted by reviewers.';

/** The templates' names and default subjects (Side effects' table). */
const SUBJECT = {
    accepted: (journal) => `Your submission has been accepted to ${journal}`,
    declined: 'Your submission has been declined',
    reverted: 'We have reversed the decision to decline your submission',
    revisions: 'Your submission has been reviewed and we encourage you to submit revisions',
    resubmit: 'Your submission has been reviewed - please revise and resubmit',
    sentForReview: 'Your submission has been sent for review',
    copyediting: 'Your submission has been sent for copyediting',
    thankYou: 'Thank you for your review',
    reviewCancelled: 'Request for Review Cancelled',
    production: 'Next steps for publishing your submission',
    recommendation: 'Editor Recommendation',
    paymentRequest: 'Payment Request Notification',
};

/** The "Attach Files" sources (Rule 6). */
const REVIEW_SOURCES = ['Upload File', 'Review Files', 'Submission Files', 'Library Files'];
const SUBMISSION_SOURCES = ['Upload File', 'Submission Files', 'Library Files'];

/** The descriptions of "Insert Content"'s rows the scenarios read (Rule 5). */
const VALUE = {
    journalName: "The journal's name",
    title: "The submission's title",
    recipientName: 'The full name of the recipient or all recipients',
    recipientUsername: 'The username of the recipient or all recipients',
    decisionDescription: 'A short description of this decision that is intended to be shared in an email notification',
    recommendation: 'The recommended decision, such as Accept Submission',
    reviewComments: 'All comments from completed reviews. Reviewer names are hidden for anonymous reviews',
};

/** The choice window's options (Rule 14). */
const NO_NEW_ROUND = 'Revisions will not be subject to a new round of peer reviews.';
const NEW_ROUND = 'Revisions will be subject to a new round of peer reviews.';

/** The review stage's discussions list. */
const REVIEW_DISCUSSIONS = {heading: 'Review Discussions'};

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u34${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/** A roster or throwaway account's address. */
const mailOf = (username) => `${username}@mail.test`;

/** A page as a given user with the OJS workflow page object and the wizard and composer readers. */
async function workflowAs(asUser, username, contextPath) {
    const context = await asUser(username);
    const page = await context.newPage();
    const workflow = new WorkflowPage(page, contextPath);
    return {context, page, workflow, frame: workflow.frame, wizard: new DecisionWizardPage(page), composer: new ComposerPage(page)};
}

/** Seed a submission on a journal (Submission stage unless `decisions` say otherwise). */
async function seedSubmission(ojsApi, tag, {context = JOURNAL, submitter = AUTHOR, title = `Submission ${tag}`, ...rest} = {}) {
    return await ojsApi.createSubmission({tag, context, submitter, title, ...rest});
}

/** Seed a submission on its first external review round with these reviewers. */
async function seedInReview(ojsApi, tag, {reviewers = [], reviewRounds = null, ...rest} = {}) {
    return await seedSubmission(ojsApi, tag, {
        decisions: ['sendExternalReview'],
        reviewRounds: reviewRounds || [{reviewers}],
        ...rest,
    });
}

/** The round id of a seed's first round (the wizard address's `reviewRoundId`). */
const roundIdOf = (seeded, index = 0) => seeded.reviewRounds[index].id;

/** The scratch reviewer's wizard: the accepted seed's step 1, step 2, step 3 with comments and a file, then "Submit Review". */
async function reviewWithFile(page, contextPath, submissionId, {fileName, comments}) {
    const wizard = new ReviewWizardPage(page, contextPath);
    await wizard.goto(submissionId);
    await wizard.expectStep(1);
    if (await wizard.privacyBox.count()) {
        await wizard.privacyBox.check();
    }
    await wizard.continueFrom(1);
    await wizard.continueFrom(2);
    await wizard.typeComments(comments);
    await wizard.uploadReviewerFile(fileName);
    await wizard.chooseRecommendation('Accept Submission');
    await wizard.submitReview();
    await wizard.expectCompleted();
}

/** The editor's "Read Review" › "Confirm" on a reviewer's row; the row then reads "Complete". */
async function confirmOnRow(page, workflow, reviewerName) {
    await confirmReview(page, await openReadReview(page, workflow.reviewerRow(reviewerName)));
    await page.reload();
    await workflow.expectOpen();
    await expect(workflow.reviewerRow(reviewerName)).toContainText('Complete', {timeout: 30_000});
}

/** A small PDF of that name, for an upload box that takes several at once. */
const pdfNamed = (name) => ({name, mimeType: 'application/pdf', buffer: fs.readFileSync(FIXTURE_PDF)});

/** Add contributors without an account (or under another address) through the "Contributors" page's "Add Contributor". */
async function addContributors(page, frame, people) {
    await frame.selectPage('Contributors');
    const panel = new ContributorsPanel(page);
    for (const {given, family, email} of people) {
        // "Country" is required on the form (U41), so it is chosen with the rest.
        await panel.addContributor({given, family, email, country: 'Canada', role: 'Author'});
    }
}

/** The open Activity Log holds exactly `count` rows reading `text`. */
async function expectLogged(frame, text, count = 1) {
    await expect(frame.activityLogRow(text)).toHaveCount(count, {timeout: 30_000});
}

/** The addresses on a message's CC line. */
const ccOf = (message) => (message.Cc || []).map((to) => to.Address);

/** The names of a message's attached files, sorted. */
const filesOf = (message) => (message.Attachments || []).map((a) => a.FileName).sort();

/** The address answers the bare "404 Not Found" page. */
async function expectNotFound(page, url) {
    const response = await page.goto(url);
    expect(response?.status()).toBe(404);
    await expect(page.locator('body')).toHaveText(/^\s*404 Not Found\s*$/);
}

/** Whitespace-collapsed text. */
const flat = (text) => (text || '').replace(/\s+/g, ' ').trim();

/**
 * What the opening of a decision letter's copy names: "The following email
 * was sent to {authors} from {journal} regarding "{title}"." (Side
 * effects), the authors sorted, since their order varies. Null for the
 * letter itself.
 */
function copyOpening(text) {
    const match = flat(text).match(/^The following email was sent to (.+?) from (.+?) regarding "(.+?)"\./);
    return match && {authors: match[1].split(', ').sort(), context: match[2], title: match[3]};
}

test.describe('editorial decision recording (U34)', () => {
    test('S1: accept a submission through the wizard', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s1', testInfo);
        const title = `Submission ${tag}`;
        // Given: the Editor auto-assigned to a submission on its first review
        // round with two reviews submitted and no reviewer file; the one
        // revision is uploaded on screen below (footnote s1). A second
        // submission on a round with one invited reviewer.
        const seeded = await seedInReview(ojsApi, tag, {
            reviewers: [
                {username: 'reviewer.julia', status: 'completed'},
                {username: 'reviewer.paul', status: 'completed'},
            ],
        });
        const control = await seedInReview(ojsApi, `${tag}c`, {reviewers: [{username: 'reviewer.julia'}]});

        const {page, workflow, frame, wizard, composer} = await workflowAs(asUser, EDITOR, JOURNAL);
        await workflow.gotoEditorial(seeded.submissionId);
        await workflow.expectPageTitle('Review (Round 1)');
        await workflow.uploadRevision(FIXTURE_PDF);
        await page.reload();
        await workflow.expectOpen();
        await expect(workflow.reviewerRow('Julia Reviewer')).toContainText('Review Submitted');
        await expect(workflow.reviewerRow('Paul Reviewer')).toContainText('Review Submitted');
        // The upload's own "Revision …" lines, for the copy's line below.
        const revisionLine = new RegExp(`Revision "${FIXTURE_PDF_NAME}" was uploaded for file \\d+\\.`);
        await frame.openActivityLog();
        await expect(frame.activityLogRow(revisionLine).first()).toBeVisible({timeout: 30_000});
        const uploadLines = await frame.activityLogRow(revisionLine).count();
        await frame.closeActivityLog();
        await page.reload();
        await workflow.expectOpen();

        // ── The page and the rail ────────────────────────────────────────
        // "Accept Submission": a full page headed "Accept Submission: Notify
        // Authors" with the sentence under it; the rail "1 Notify Authors"
        // numbered, "2 Notify Reviewers" and "3 Select Files" plain text ("3
        // Select Files" ignores a click); the breadcrumb Dashboard › the
        // submission › "Accept Submission" (Rule 1).
        await frame.actionButton('Accept Submission').click();
        await wizard.expectTitle('Accept Submission: Notify Authors');
        await expect(wizard.pageDescription()).toHaveText(SENTENCE.accept);
        await wizard.expectSteps(['Notify Authors', 'Notify Reviewers', 'Select Files']);
        await wizard.expectRailShown();
        await wizard.expectStepCurrent('Notify Authors', 1);
        await wizard.expectStepUnreached('Notify Reviewers', 2);
        await wizard.expectStepUnreached('Select Files', 3);
        await wizard.stepPlain('Select Files').click();
        await wizard.expectTitle('Accept Submission: Notify Authors');
        const crumbs = await wizard.breadcrumbTexts();
        expect(crumbs).toHaveLength(3);
        expect(crumbs[0]).toBe('Dashboard');
        expect(crumbs[1]).toMatch(new RegExp(`^Author, ${title.slice(0, 40)}`));
        expect(crumbs[2]).toBe('Accept Submission');

        // ── "Notify Authors" ─────────────────────────────────────────────
        // "To" holds the Author as a chip with no remove control;
        // "Subject:" the accept subject; the letter opens "Dear Alex
        // Author," with its placeholders as values; "Email Templates" lists
        // "Submission Accepted" with the first 70 characters of its text
        // (Rules 3, 4, 5; Fields; Side effects).
        await wizard.awaitComposerLoaded();
        await composer.expectRecipients([AUTHOR_NAME]);
        await composer.expectRecipientsFixed();
        await expect(composer.subjectInput()).toHaveValue(SUBJECT.accepted(JOURNAL_NAME), {timeout: 30_000});
        expect(await composer.firstParagraphText()).toBe(`Dear ${AUTHOR_NAME},`);
        expect(await composer.letterText()).toContain(JOURNAL_NAME);
        expect(await composer.letterText()).not.toContain('{$');
        await composer.expectTemplates(['Submission Accepted']);
        const snippet = (await composer.templateSnippet('Submission Accepted').innerText()).trim();
        expect(snippet).toMatch(/^Dear \{\$recipientName\},/);
        expect(snippet.length).toBeLessThanOrEqual(73);
        expect(snippet.endsWith('...')).toBe(true);

        // ── "Skip this email" and back ───────────────────────────────────
        // A PDF attached through "Upload File": its chip under the message.
        // "Skip this email": the wizard moves to "Notify Reviewers" at
        // once and the rail's "Notify Authors" shows a check in place of
        // its "1" and is a button; press it: the skipped notice with "Don't
        // skip this email"; press the link: the default letter is back, the
        // chip still under it; its cross removes it (Rules 1, 3, 6).
        await composer.openAttachWindow();
        await composer.uploadAndAttach(FIXTURE_PDF, FIXTURE_PDF_NAME);
        await expect(composer.attachmentChips()).toHaveCount(1);
        await wizard.skipEmail();
        await wizard.expectTitle('Accept Submission: Notify Reviewers');
        await wizard.expectStepCompleted('Notify Authors');
        await wizard.stepButton('Notify Authors').click();
        await wizard.expectTitle('Accept Submission: Notify Authors');
        await expect(wizard.skippedNotice()).toBeVisible({timeout: 30_000});
        await expect(wizard.dontSkipButton()).toBeVisible();
        await expect(composer.subjectInput()).toHaveCount(0);
        await expect(composer.attachmentChips()).toHaveCount(0);
        await wizard.unskipEmail();
        await expect(composer.subjectInput()).toHaveValue(SUBJECT.accepted(JOURNAL_NAME), {timeout: 30_000});
        expect(await composer.firstParagraphText()).toBe(`Dear ${AUTHOR_NAME},`);
        await expect(composer.attachmentChip(FIXTURE_PDF_NAME)).toBeVisible();
        await composer.removeAttachment(FIXTURE_PDF_NAME);
        await expect(composer.attachmentChips()).toHaveCount(0);

        // ── "Notify Reviewers" ───────────────────────────────────────────
        // "Continue": "To" lists both reviewers as chips, each with a
        // remove control; the letter keeps "{$recipientName}" on screen as
        // a marked token; "Email Templates" lists "Notify Reviewers of Decision"
        // (Rule 4; Side effects).
        await wizard.continueStep();
        await wizard.expectTitle('Accept Submission: Notify Reviewers');
        await wizard.awaitComposerLoaded();
        await composer.expectRecipients(['Julia Reviewer', 'Paul Reviewer']);
        await expect(composer.chipRemoveButton('Julia Reviewer')).toBeVisible();
        await expect(composer.chipRemoveButton('Paul Reviewer')).toBeVisible();
        // Drawn in capitals on screen, so the case is read from the token.
        expect(await composer.letterText()).toMatch(/^Dear \{\$recipientName\},/i);
        expect(await composer.letterTokens()).toEqual(['{$recipientName}']);
        await composer.expectTemplates(['Notify Reviewers of Decision']);

        // ── "Previous" and the rail's buttons ────────────────────────────
        // "Previous": "Notify Authors" again with its letter; in the rail
        // "Notify Reviewers", the last page reached, keeps its "2" and is a
        // button; press it: that page again, nothing checked on the way (no
        // banner) (Rules 1, 10).
        await wizard.previous();
        await wizard.expectTitle('Accept Submission: Notify Authors');
        await expect(composer.subjectInput()).toHaveValue(SUBJECT.accepted(JOURNAL_NAME), {timeout: 30_000});
        expect(await composer.firstParagraphText()).toBe(`Dear ${AUTHOR_NAME},`);
        await wizard.expectStepReached('Notify Reviewers', 2);
        await wizard.expectStepUnreached('Select Files', 3);
        await wizard.stepButton('Notify Reviewers').click();
        await wizard.expectTitle('Accept Submission: Notify Reviewers');
        await expect(wizard.errorBanners()).toHaveCount(0);

        // ── "Attach Files" on a review decision ──────────────────────────
        // The window with the four panels; "Attach Review Files": "No items
        // found." and "Back", no reviewer having uploaded a file; "Back",
        // then "Upload File", a PDF and the window's "Attach Files": both
        // windows close and the chip sits under the message; its cross
        // removes it (Rule 6).
        await composer.openAttachWindow();
        await composer.expectAttachSources(REVIEW_SOURCES);
        const reviewFiles = await composer.openAttachSource('Attach Review Files', REVIEW_FILES_WINDOW);
        await expect(reviewFiles.getByText('No items found.')).toBeVisible({timeout: 30_000});
        await expect(composer.sourceCheckboxes(reviewFiles)).toHaveCount(0);
        await composer.back(reviewFiles);
        await composer.expectAttachSources(REVIEW_SOURCES);
        await composer.uploadAndAttach(FIXTURE_PDF, FIXTURE_PDF_NAME);
        await expect(composer.attachmentChips()).toHaveCount(1);
        await composer.removeAttachment(FIXTURE_PDF_NAME);
        await expect(composer.attachmentChips()).toHaveCount(0);

        // ── "Select Files" ───────────────────────────────────────────────
        // "Continue": the heading "Accept Submission: Select Files" with the
        // sentence; the panel "Select Files" with "Select files that should
        // be sent to the copyediting stage." and the list "Revisions"
        // holding the revision, ticked, with its type, "Download" and its
        // uploader and date (Rules 2, 9; the uploader's username is A12 ❓).
        await wizard.continueStep();
        await wizard.expectTitle('Accept Submission: Select Files');
        await expect(wizard.pageDescription()).toHaveText(SENTENCE.accept);
        await expect(wizard.stepHeading('Select Files')).toBeVisible({timeout: 30_000});
        await expect(wizard.stepDescription()).toHaveText('Select files that should be sent to the copyediting stage.');
        await expect.poll(() => wizard.filesListTitles(), {timeout: 30_000}).toEqual(['Revisions']);
        const revisionRow = wizard.fileRow('Revisions', FIXTURE_PDF_NAME);
        await expect(revisionRow).toHaveCount(1);
        await expect(wizard.promoteFileCheckbox(FIXTURE_PDF_NAME)).toBeChecked();
        await expect(revisionRow).toContainText('Article Text');
        await expect(revisionRow).toContainText(/Uploaded by \S.* on \d{4}-\d{2}-\d{2}/);
        await expect(revisionRow.getByRole('link', {name: 'Download'})).toBeVisible();

        // ── "Record Decision" ────────────────────────────────────────────
        // The window "Submission Accepted" with its sentence and its one
        // control, "View Submission Summary", back to the workflow page
        // (Rule 11).
        const done = await wizard.recordDecision('Submission Accepted');
        await expect(done).toContainText(
            `The submission, ${title}, has been accepted for publication and sent to the copyediting stage. All notifications have been sent, except any you chose to skip.`
        );
        await expect(wizard.completionControls(done)).toHaveText([/^\s*View Submission Summary\s*$/]);
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(seeded.submissionId);
        await frame.expectStage('Copyediting');
        await workflow.expectPageTitle('Copyediting');

        // ── After the decision ───────────────────────────────────────────
        // The Activity Log's four lines: the decision, the revision ticked on
        // "Select Files" copied, the author's email, the reviewers' emails;
        // on the round each reviewer's row reads "Reviewer Thanked" with
        // "Revert Decision" (Side effects).
        await frame.openActivityLog();
        await expectLogged(frame, `${EDITOR_NAME} accepted this submission and sent it to the copyediting stage.`);
        await expectLogged(frame, revisionLine, uploadLines + 1);
        await expectLogged(frame, `An email has been sent: ${SUBJECT.accepted(JOURNAL_NAME)}`);
        await expectLogged(frame, `An email about the decision was sent to 2 reviewer(s) with the subject ${SUBJECT.thankYou}.`);
        await frame.closeActivityLog();
        await page.reload();
        await workflow.expectOpen();
        await frame.selectRound(1);
        for (const name of ['Julia Reviewer', 'Paul Reviewer']) {
            const row = workflow.reviewerRow(name);
            await expect(row).toContainText('Reviewer Thanked', {timeout: 30_000});
            await expect(row).not.toContainText('Review Submitted');
            await expect(row.getByRole('button', {name: 'Revert Decision', exact: true})).toBeVisible();
        }

        // ── Control ──────────────────────────────────────────────────────
        // The second submission's "Accept Submission": the rail "1 Notify
        // Authors", "2 Select Files" and no "Notify Reviewers" page, its
        // round holding no submitted review (Rule 2).
        await workflow.gotoEditorial(control.submissionId);
        await frame.actionButton('Accept Submission').click();
        await wizard.expectTitle('Accept Submission: Notify Authors');
        await wizard.expectSteps(['Notify Authors', 'Select Files']);
        await expect(wizard.stepItem('Notify Reviewers')).toHaveCount(0);
        await wizard.expectStepUnreached('Select Files', 2);
    });

    test('S2: the composer: "Insert Content", "Attach Files", the templates and the refusals', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const title = `Submission ${tag}`;
        // Given: the Editor auto-assigned to a submission at the Submission stage.
        const seeded = await seedSubmission(ojsApi, tag);

        const {page, workflow, frame, wizard, composer} = await workflowAs(asUser, EDITOR, JOURNAL);
        await workflow.gotoEditorial(seeded.submissionId);
        await workflow.expectPageTitle('Submission');

        // ── The one-page wizard ──────────────────────────────────────────
        // "Decline Submission": the page headed "Decline Submission" alone,
        // its sentence, no rail, the panel "Notify Authors" under that
        // sentence; "Email Templates" lists "Submission Declined
        // (Pre-Review)" (Rules 1, 11; Side effects).
        await frame.actionButton('Decline Submission').click();
        await wizard.expectTitle('Decline Submission');
        await expect(wizard.pageDescription()).toHaveText(SENTENCE.declineSubmission);
        await wizard.expectNoRail('Notify Authors');
        await wizard.awaitComposerLoaded();
        await composer.expectTemplates(['Submission Declined (Pre-Review)']);
        await expect(composer.subjectInput()).toHaveValue(SUBJECT.declined, {timeout: 30_000});
        expect(await composer.firstParagraphText()).toBe(`Dear ${AUTHOR_NAME},`);

        // ── "Insert Content" ─────────────────────────────────────────────
        // With the cursor at the end of the first line, the window lists
        // every value with a description and an "Insert" button, the
        // journal's name, the submission's title and the recipient's name
        // and username among them (the signature row's markup is A8 ❓, not
        // asserted); "recipientName" typed in "Search": the recipient's name
        // is left; "title" in its place: the rows matching the word, the
        // submission's title among them; its "Insert": the title stands at
        // the cursor (Rule 5).
        await composer.placeCursorAtEndOfFirstParagraph();
        await composer.openInsertWindow();
        await expect(composer.insertRowValue(VALUE.journalName)).toHaveText(JOURNAL_NAME);
        await expect(composer.insertRowValue(VALUE.title)).toHaveText(title);
        await expect(composer.insertRowValue(VALUE.recipientName)).toHaveText(AUTHOR_NAME);
        await expect(composer.insertRowValue(VALUE.recipientUsername)).toHaveText(AUTHOR);
        const descriptions = await composer.insertRowDescriptions();
        const rowCount = descriptions.length;
        expect(rowCount).toBeGreaterThan(5);
        expect(descriptions.filter((text) => !text)).toEqual([]);
        await expect(composer.insertRows()).toHaveCount(rowCount);
        await expect(composer.insertRows().getByRole('button', {name: 'Insert', exact: true})).toHaveCount(rowCount);
        await composer.searchInsert('recipientName');
        await composer.expectInsertRows([VALUE.recipientName]);
        await composer.searchInsert('title');
        await composer.expectInsertRows(descriptions.filter((text) => /title/i.test(text)));
        await expect(composer.insertRowValue(VALUE.title)).toHaveText(title);
        await composer.insertValue(VALUE.title);
        await expect.poll(() => composer.firstParagraphText(), {timeout: 30_000}).toBe(`Dear ${AUTHOR_NAME},${title}`);

        // ── "Attach Files" › "Upload File" ───────────────────────────────
        // The window with "Upload File", "Submission Files" and "Library
        // Files" and no "Review Files"; "Upload File": the drop zone, "Add
        // Files" and a greyed "Attach Files", "Back"; two PDFs added at
        // once: each a progress bar, then its name with "Remove"; "Back" and
        // "Upload File" again: nothing asked, neither file listed; one PDF
        // added and "Attach Files": both windows close, the chip with its
        // cross; the cross: gone (Rule 6; Fields).
        await composer.openAttachWindow();
        await composer.expectAttachSources(SUBMISSION_SOURCES);
        await expect(composer.attachSourceButton('Attach Review Files')).toHaveCount(0);
        let upload = await composer.openUploadWindow();
        await expect(upload).toContainText('Drag and drop files here');
        await expect(upload).toContainText('Or upload a file');
        await expect(upload.getByRole('button', {name: 'Add Files', exact: true})).toBeVisible();
        const attachButton = () => upload.getByRole('button', {name: 'Attach Files', exact: true});
        await expect(attachButton()).toBeDisabled();
        await expect(upload.getByRole('button', {name: 'Back', exact: true})).toBeVisible();
        const pair = [pdfNamed(`${tag}one.pdf`), pdfNamed(`${tag}two.pdf`)];
        await composer.addFilesReadingProgress(upload, pair);
        for (const {name} of pair) {
            await expect(composer.uploadedFiles(upload).filter({hasText: name})).toHaveCount(1, {timeout: 30_000});
            await expect(composer.uploadedFileRemove(upload, name)).toBeVisible();
        }
        await expect(attachButton()).toBeEnabled({timeout: 30_000});
        await composer.backUnasked(upload);
        upload = await composer.openUploadWindow();
        await expect(upload).toContainText('Drag and drop files here');
        await expect(composer.uploadedFiles(upload)).toHaveCount(0);
        await expect(upload).not.toContainText(tag);
        await expect(attachButton()).toBeDisabled();
        await composer.back(upload);
        await composer.uploadAndAttach(FIXTURE_PDF, FIXTURE_PDF_NAME);
        await expect(composer.attachmentChips()).toHaveCount(1);
        await expect(composer.attachmentRemoveButton(FIXTURE_PDF_NAME)).toBeVisible();
        await composer.removeAttachment(FIXTURE_PDF_NAME);
        await expect(composer.attachmentChips()).toHaveCount(0);

        // ── "Add CC/BCC" ─────────────────────────────────────────────────
        // The link is replaced by two empty boxes "CC:" and "BCC:"; a word
        // that is not an address typed in "CC:" (Fields).
        await composer.addCcBcc();
        await expect(composer.ccInput()).toHaveValue('');
        await expect(composer.bccInput()).toHaveValue('');
        await expect(composer.root().locator('label[for$="-cc"]')).toHaveText('CC:');
        await expect(composer.root().locator('label[for$="-bcc"]')).toHaveText('BCC:');
        await composer.ccInput().fill('not.an.address');

        // ── "Subject:" emptied ───────────────────────────────────────────
        // "Record Decision": the banner "There was a problem with the
        // Notify Authors step." with "View Error", which opens the page;
        // the two messages under "Subject:" and "CC:"; nothing recorded
        // (Rule 10; Fields).
        await composer.subjectInput().fill('');
        await wizard.recordRefused('Notify Authors');
        await expect(wizard.viewErrorButton('Notify Authors')).toBeVisible();
        await wizard.viewErrorButton('Notify Authors').click();
        await wizard.expectTitle('Decline Submission');
        await expect(composer.subjectError()).toHaveText(REQUIRED_STRING, {timeout: 30_000});
        await expect(composer.ccError()).toHaveText(INVALID_EMAIL);
        await expect(composer.fieldErrors()).toHaveCount(2);
        await expect(wizard.completionDialog('Submission Declined')).toHaveCount(0);

        // ── The banner once the boxes are corrected ──────────────────────
        // "CC:" cleared: the banner is still there; a subject typed: it
        // leaves, without another "Record Decision" (Rule 10).
        await composer.ccInput().fill('');
        await expect(composer.ccError()).toHaveCount(0, {timeout: 30_000});
        await expect(wizard.errorBanner('Notify Authors')).toBeVisible();
        await composer.subjectInput().fill('Corrected subject');
        await expect(wizard.errorBanners()).toHaveCount(0, {timeout: 30_000});
        await expect(composer.fieldErrors()).toHaveCount(0);

        // ── "Find Template" ──────────────────────────────────────────────
        // "Discussion" typed: "Discussion (Copyediting)" among the results;
        // "Request" in its place: ten results, "Ready for Production" among
        // them, with a "{n} more" button that unfolds the rest; "Sent to
        // Review": the list reads "Searching", then the results, "Sent to
        // Review" among them; pressed: the letter is greyed, then
        // "Subject:" reads that template's subject and the message holds its
        // text, the title inserted earlier gone (Rule 7; Fields).
        await composer.searchTemplates('Discussion');
        await expect(composer.templateButton('Discussion (Copyediting)')).toHaveCount(1, {timeout: 30_000});
        await composer.searchTemplates('Request');
        await expect(composer.templateButtons()).toHaveCount(10, {timeout: 30_000});
        await expect(composer.templateButton('Ready for Production')).toHaveCount(1);
        await expect(composer.moreTemplatesButton()).toHaveText(/^\s*\d+ more\s*$/);
        const more = Number((await composer.moreTemplatesButton().innerText()).match(/\d+/)?.[0]);
        await composer.moreTemplatesButton().click();
        await expect(composer.templateButtons()).toHaveCount(10 + more, {timeout: 30_000});
        await expect(composer.moreTemplatesButton()).toHaveCount(0);
        await composer.searchTemplatesReadingNotice('Sent to Review');
        await expect(composer.templateButton('Sent to Review')).toBeVisible({timeout: 30_000});
        expect(await composer.letterText()).toContain(`${AUTHOR_NAME},${title}`);
        await composer.loadFoundTemplateReadingGrey('Sent to Review');
        await expect(composer.subjectInput()).toHaveValue(SUBJECT.sentForReview, {timeout: 30_000});
        await expect.poll(() => composer.firstParagraphText(), {timeout: 30_000}).toBe(`Dear ${AUTHOR_NAME},`);
        expect(await composer.letterText()).not.toContain(`${AUTHOR_NAME},${title}`);
        expect(await composer.letterText()).toMatch(/peer review/i);

        // ── "Record Decision" ────────────────────────────────────────────
        // The window "Submission Declined" with its sentence; "View
        // Submission Summary" opens the workflow on "Submission" (Rule 11).
        const done = await wizard.recordDecision('Submission Declined');
        await expect(done).toContainText(
            `The submission, ${title}, has been declined and sent to the archives. All notifications have been sent, except any you chose to skip.`
        );
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(seeded.submissionId);
        await frame.expectStage('Declined');
        await workflow.expectPageTitle('Submission');

        // ── The Activity Log and the control ─────────────────────────────
        // "{editor} declined this submission." and "An email has been sent:
        // Your submission has been sent for review", the loaded template's
        // subject; one decision line and one email line, not two: the
        // refused press recorded and sent nothing (Rule 7, 10; Side effects).
        await frame.openActivityLog();
        await expect(frame.activityLogRow(`${EDITOR_NAME} declined this submission.`)).toHaveCount(1, {timeout: 30_000});
        await expect(frame.activityLogRow(`An email has been sent: ${SUBJECT.sentForReview}`)).toHaveCount(1);
        await expect(frame.activityLogRow('declined this submission')).toHaveCount(1);
        // The seed's own rows ("You have been assigned as an editor…", "Thank
        // you for your submission…") predate the decision: the decision's
        // email lines are those carrying a decline or the loaded subject.
        await expect(frame.activityLogRow(/An email has been sent: Your submission has been (declined|sent for review)/)).toHaveCount(1);
        await expect(frame.activityLogRow(`An email has been sent: ${SUBJECT.declined}`)).toHaveCount(0);
        await frame.closeActivityLog();
    });

    test("S3: request revisions with a reviewer's file attached", async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s3', testInfo);
        const editor = `${tag}ed`;
        const author = `${tag}au`;
        const rv1 = `${tag}r1`;
        const rv2 = `${tag}r2`;
        const EDITOR_DISPLAY = 'Erin Editor';
        const AUTHOR_DISPLAY = 'Ava Author';
        const RV1_DISPLAY = 'Rita Reviewer';
        const RV2_DISPLAY = 'Rae Reviewer';
        const reviewerFile = `${tag}review.txt`;
        const libraryName = `Library ${tag}`;
        const comments = `The argument holds together ${tag}.`;
        const DISCUSSION = {title: 'Timetable question', message: 'When will the round close?'};
        // Given: a scratch journal whose default review type is Open; the
        // first submission's round with rv1 and rv2 accepted (rv1 reviews
        // with a file on screen and the Editor confirms it), the second
        // submission of the same Author with rv2's review submitted, holding
        // a discussion the Editor opened with the Author, so that the
        // Author's Tasks panel has a row to read beside the ones that go
        // (footnote s1).
        await ojsApi.createContext({
            tag,
            context: {name: `Journal ${tag}`},
            review: {defaultReviewMode: 'open'},
            users: [
                user(editor, 'Erin', 'Editor', ['editor']),
                user(author, 'Ava', 'Author', ['author']),
                user(rv1, 'Rita', 'Reviewer', ['externalReviewer']),
                user(rv2, 'Rae', 'Reviewer', ['externalReviewer']),
            ],
        });
        const first = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            title: `First ${tag}`,
            reviewers: [
                {username: rv1, status: 'accepted'},
                {username: rv2, status: 'accepted'},
            ],
            participants: [{username: editor, role: 'editor'}],
        });
        const second = await seedInReview(ojsApi, `${tag}b`, {
            context: tag,
            submitter: author,
            title: `Second ${tag}`,
            reviewers: [{username: rv2, status: 'completed'}],
            participants: [{username: editor, role: 'editor'}],
            tasks: [{...DISCUSSION, creator: editor, participants: [editor, author]}],
        });
        const firstTitle = `First ${tag}`;
        const secondTitle = `Second ${tag}`;

        const rv1Page = await (await asUser(rv1)).newPage();
        await reviewWithFile(rv1Page, tag, first.submissionId, {fileName: reviewerFile, comments});

        const {page, workflow, frame, wizard, composer} = await workflowAs(asUser, editor, tag);
        await workflow.gotoEditorial(first.submissionId);
        await workflow.expectPageTitle('Review (Round 1)');
        await confirmOnRow(page, workflow, RV1_DISPLAY);
        await workflow.addLibraryFile({name: libraryName, file: FIXTURE_PDF});
        await page.reload();
        await workflow.expectOpen();

        // ── The choice window ────────────────────────────────────────────
        // "Request Revisions": the side window "Request Revisions" with
        // "Require New Review Round": the no-new-round option preselected,
        // the other, and "Next"; "Next": the wizard "Request Revisions:
        // Notify Authors" with its sentence and the rail "1 Notify Authors",
        // "2 Notify Reviewers" (Rules 1, 2, 14; Fields).
        const choice = await workflow.openRequestRevisionsWindow();
        await expect(choice).toContainText('Require New Review Round');
        await expect(workflow.revisionOption(choice, NO_NEW_ROUND)).toBeChecked();
        await expect(workflow.revisionOption(choice, NEW_ROUND)).not.toBeChecked();
        await expect(choice.getByRole('radio')).toHaveCount(2);
        await workflow.pressNext(choice);
        await wizard.expectTitle('Request Revisions: Notify Authors');
        await expect(wizard.pageDescription()).toHaveText(SENTENCE.requestRevisions);
        await wizard.expectSteps(['Notify Authors', 'Notify Reviewers']);
        await wizard.expectRailShown();
        await wizard.expectStepCurrent('Notify Authors', 1);
        await wizard.expectStepUnreached('Notify Reviewers', 2);
        await wizard.awaitComposerLoaded();

        // ── "Insert Content" on "Notify Authors" ─────────────────────────
        // The window lists the text of the completed review's comments to
        // the author (its markup is A8 ❓, not asserted); closed again (Rule
        // 5).
        await composer.openInsertWindow();
        await expect(composer.insertRowValue(VALUE.reviewComments)).toContainText(comments);
        await composer.closeInsertWindow();

        // ── "Review Files" ───────────────────────────────────────────────
        // "Attach Files" › "Attach Review Files": one row "{reviewer} —
        // {file}" with "Download", a tick box and a greyed "Attach Selected"; ticked
        // and attached: both windows close and the chip sits under the
        // message (Rule 6).
        await composer.openAttachWindow();
        await composer.expectAttachSources(REVIEW_SOURCES);
        const reviewFiles = await composer.openAttachSource('Attach Review Files', REVIEW_FILES_WINDOW);
        await expect(composer.sourceCheckboxes(reviewFiles)).toHaveCount(1);
        await composer.expectSourceRow(reviewFiles, `${RV1_DISPLAY} — ${reviewerFile}`);
        await expect(composer.attachSelectedButton(reviewFiles)).toBeDisabled();
        await composer.attachSelected(reviewFiles, reviewerFile, reviewerFile);
        await expect(composer.attachmentChips()).toHaveCount(1);

        // ── "Submission Files" and "Other Files" ─────────────────────────
        // "Attach Submission Files": the sentence, the group "Revisions"
        // first and an "Other Files" dropdown to switch to "Review Files";
        // "Back": the four panels again (Rule 6).
        await composer.openAttachWindow();
        await expect(composer.attachSource('Submission Files')).toContainText(
            'Attach files uploaded during the submission workflow, such as revisions or files to be reviewed.'
        );
        const submissionFiles = await composer.openAttachSource('Attach Submission Files', SUBMISSION_FILES_WINDOW);
        await expect(submissionFiles.getByRole('heading', {name: 'Revisions', exact: true, level: 2})).toBeVisible({timeout: 30_000});
        expect(await composer.otherFilesGroups(submissionFiles)).toEqual(['Revisions', 'Review Files']);
        await composer.closeOtherFiles(submissionFiles);
        await composer.back(submissionFiles);
        await composer.expectAttachSources(REVIEW_SOURCES);

        // ── "Library Files" ──────────────────────────────────────────────
        // "Attach Library Files": one row with the file's name, its type,
        // "Download" and a tick box; ticked and attached: a second chip
        // (the name it carries is A27 ❓, not asserted) (Rule 6).
        const libraryFiles = await composer.openAttachSource('Attach Library Files', LIBRARY_FILES_WINDOW);
        await expect(composer.sourceCheckboxes(libraryFiles)).toHaveCount(1);
        await composer.expectSourceRow(libraryFiles, libraryName);
        await expect(composer.sourceRows(libraryFiles)).toContainText('Marketing');
        await composer.attachSelected(libraryFiles, libraryName);
        await expect(composer.attachmentChips()).toHaveCount(2, {timeout: 30_000});

        // ── "Notify Reviewers" and the recording ─────────────────────────
        // "Continue": "To" lists the reviewer whose review is complete
        // alone; "Insert Content" lists the decision's description; "Record
        // Decision": the window "Revisions Requested" with its sentence
        // (Rules 4, 5, 11).
        await wizard.continueStep();
        await wizard.expectTitle('Request Revisions: Notify Reviewers');
        await wizard.awaitComposerLoaded();
        await composer.expectRecipients([RV1_DISPLAY]);
        await composer.openInsertWindow();
        await expect(composer.insertRowValue(VALUE.decisionDescription)).toHaveText('We have invited the authors to submit revisions.');
        await composer.closeInsertWindow();
        const done = await wizard.recordDecision('Revisions Requested');
        await expect(done).toContainText(
            `Revisions for the submission, ${firstTitle}, have been requested. All notifications have been sent, except any you chose to skip.`
        );
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(first.submissionId);

        // ── The Author's mailbox ─────────────────────────────────────────
        // The revisions subject from the Editor's name and address, both
        // files attached (Side effects).
        const revisionsMail = await pkpMail.find({to: mailOf(author), subject: SUBJECT.revisions, contains: firstTitle});
        expect(revisionsMail.From).toEqual({Name: EDITOR_DISPLAY, Address: mailOf(editor)});
        const revisionsFull = await pkpMail.fullMessage(revisionsMail.ID);
        const attached = filesOf(revisionsFull);
        expect(attached).toHaveLength(2);
        expect(attached).toContain(reviewerFile);

        // ── The Author's workflow ────────────────────────────────────────
        // The review stage's "Notifications" list lists the email; the
        // header's Tasks panel reads "Revision required." linking to the
        // submission; the "Read Review" window of the completed review
        // lists the reviewer's file under "Reviewer Files" (Rule 6; Side
        // effects).
        const authorSide = await workflowAs(asUser, author, tag);
        await authorSide.workflow.gotoAuthor(first.submissionId);
        await authorSide.workflow.expectPageTitle('Review (Round 1)');
        await expect(authorSide.workflow.notificationsHeading()).toBeVisible({timeout: 30_000});
        await expect(authorSide.workflow.notificationItem(SUBJECT.revisions)).toHaveCount(1, {timeout: 30_000});
        const readReview = await authorSide.workflow.openAuthorReadReview(RV1_DISPLAY);
        await expect(readReview).toContainText('Reviewer Files');
        await expect(readReview.getByRole('row').filter({hasText: reviewerFile})).toBeVisible({timeout: 30_000});
        await readReview.getByRole('button', {name: 'Close'}).first().click();
        await expect(readReview).toHaveCount(0, {timeout: 30_000});
        await authorSide.page.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        const tasks = new TasksPanel(authorSide.page);
        await tasks.open();
        const revisionTask = tasks.row('Revision required.').filter({hasText: firstTitle});
        await expect(revisionTask).toHaveCount(1);
        // The row's link marks the task read and forwards to the submission.
        await tasks.openTask(revisionTask);
        await authorSide.page.waitForURL((u) => u.searchParams.get('workflowSubmissionId') === String(first.submissionId), {
            waitUntil: 'commit',
            timeout: 30_000,
        });
        await authorSide.frame.expectOpen(first.submissionId);

        // ── The Activity Log ─────────────────────────────────────────────
        await frame.openActivityLog();
        await expectLogged(frame, `${EDITOR_DISPLAY} requested revisions for this submission.`);
        await expectLogged(frame, `An email about the decision was sent to 1 reviewer(s) with the subject ${SUBJECT.thankYou}.`);
        await frame.closeActivityLog();

        // ── Control ──────────────────────────────────────────────────────
        // The reviewer who has not yet reviewed the first submission was
        // not listed on its "Notify Reviewers" page (read above) and
        // receives no email about it, while the other reviewer's "Thank
        // you for your review" arrives (Rules 2, 4; Side effects). Read
        // before the second submission's decision, whose reviewer is rv2.
        const thanks = await pkpMail.find({to: mailOf(rv1), subject: SUBJECT.thankYou, contains: firstTitle});
        expect(thanks.From).toEqual({Name: EDITOR_DISPLAY, Address: mailOf(editor)});
        await pkpMail.expectNone({
            to: mailOf(rv2),
            subject: SUBJECT.thankYou,
            afterControl: {to: mailOf(rv1), subject: SUBJECT.thankYou, contains: firstTitle},
        });
        expect(await pkpMail.count({to: mailOf(rv2)})).toBe(0);

        // ── "Resubmit for Review" on the second submission ───────────────
        // The second option chosen, the window closed and the page reloaded:
        // the first option is preselected again; the second option and
        // "Next": the wizard "Resubmit for Review:
        // Notify Authors" with its sentence; recorded: the window's resubmit
        // sentence; the Author's mailbox holds the resubmit subject and
        // their Tasks panel now also reads "Resubmit for review." (Rules
        // 11, 14; Side effects). Its round's one reviewer, rv2, is the
        // submitted review the page lists.
        await workflow.gotoEditorial(second.submissionId);
        await workflow.expectPageTitle('Review (Round 1)');
        const abandoned = await workflow.openRequestRevisionsWindow();
        await workflow.revisionOption(abandoned, NEW_ROUND).check();
        await workflow.closeRequestRevisionsWindow(abandoned);
        await page.reload();
        await workflow.expectOpen();
        const choice2 = await workflow.openRequestRevisionsWindow();
        await expect(workflow.revisionOption(choice2, NO_NEW_ROUND)).toBeChecked();
        await expect(workflow.revisionOption(choice2, NEW_ROUND)).not.toBeChecked();
        await workflow.revisionOption(choice2, NEW_ROUND).check();
        await workflow.pressNext(choice2);
        await wizard.expectTitle('Resubmit for Review: Notify Authors');
        await expect(wizard.pageDescription()).toHaveText(SENTENCE.resubmit);
        await wizard.expectSteps(['Notify Authors', 'Notify Reviewers']);
        await wizard.continueStep();
        await wizard.expectTitle('Resubmit for Review: Notify Reviewers');
        await wizard.awaitComposerLoaded();
        await composer.expectRecipients([RV2_DISPLAY]);
        const done2 = await wizard.recordDecision('Revisions Requested');
        await expect(done2).toContainText(
            `Revisions for the submission, ${secondTitle}, have been requested. A decision to send the revisions for another round of reviews was recorded. All notifications have been sent, except any you chose to skip.`
        );
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(second.submissionId);
        const resubmitMail = await pkpMail.find({to: mailOf(author), subject: SUBJECT.resubmit, contains: secondTitle});
        expect(resubmitMail.From.Address).toBe(mailOf(editor));
        await authorSide.page.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        await tasks.open();
        await expect(tasks.row('Resubmit for review.').filter({hasText: secondTitle})).toHaveCount(1);
        await expect(tasks.row('Revision required.').filter({hasText: firstTitle})).toHaveCount(1);
        await tasks.close();

        // ── The Author's tasks after the next decisions ──────────────────
        // "Accept Submission" recorded on the first submission and "Create
        // New Review Round" on the second (its wizard's heading is A1 ❓, not
        // asserted): the Author's Tasks panel lists neither row any more,
        // the Editor's discussion still being listed (Rule 11; Side
        // effects).
        await workflow.gotoEditorial(first.submissionId);
        await workflow.expectPageTitle('Review (Round 1)');
        await frame.actionButton('Accept Submission').click();
        await wizard.expectTitle('Accept Submission: Notify Authors');
        await wizard.continueToLastPage();
        await wizard.recordDecision('Submission Accepted');
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(first.submissionId);
        await workflow.gotoEditorial(second.submissionId);
        await workflow.expectPageTitle('Review (Round 1)');
        await frame.actionButton('Create New Review Round').click();
        await wizard.expectTitle(/:\s+Notify Authors\s*$/);
        await wizard.continueToLastPage();
        await wizard.recordDecision('Review Round Created');
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(second.submissionId);
        await authorSide.page.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        await tasks.open();
        await tasks.expectSettled();
        await expect(
            tasks.row(DISCUSSION_TASK({creatorName: EDITOR_DISPLAY, name: DISCUSSION.title, message: DISCUSSION.message}))
        ).toHaveCount(1, {timeout: 30_000});
        await expect(tasks.row('Revision required.')).toHaveCount(0);
        await expect(tasks.row('Resubmit for review.')).toHaveCount(0);
        await tasks.close();
    });

    test('S4: the wizard refuses the wrong hands, the wrong stage and a stale page', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        // Given: the Editor auto-assigned to a submission at the Submission
        // stage; the Copyeditor, the Author, a Section Editor of another
        // section and the Journal Manager on the seeded journal; a second
        // submission of the Editor's on its second round, whose reviewer has
        // accepted, the first round holding a submitted review (footnote s1).
        const seeded = await seedSubmission(ojsApi, tag);
        const second = await seedInReview(ojsApi, `${tag}b`, {
            title: `Second ${tag}`,
            reviewRounds: [
                {reviewers: [{username: 'reviewer.julia', status: 'completed'}]},
                {reviewers: [{username: 'reviewer.paul', status: 'accepted'}]},
            ],
        });
        const declineUrl = DecisionWizardPage.recordUrl(JOURNAL, seeded.submissionId, DECISION_DECLINE);
        const productionUrl = DecisionWizardPage.recordUrl(JOURNAL, seeded.submissionId, DECISION_SEND_TO_PRODUCTION);

        // ── The Copyeditor, the Author and the unassigned Section Editor by address ──
        // Each types the "Decline Submission" address the Editor's button
        // opens: the access-denied page with its sentence (Actors row 4).
        for (const [username, message] of [
            ['copyeditor.carla', NO_ROLE_ACCESS],
            [AUTHOR, NO_ROLE_ACCESS],
            ['sectioneditor.ravi', NOT_ASSIGNED],
        ]) {
            const other = await workflowAs(asUser, username, JOURNAL);
            await other.frame.expectAccessDeniedPage(declineUrl, message);
        }

        // ── A decision of another stage ──────────────────────────────────
        // The Editor opens the submission's "Send To Production" address, a
        // Copyediting-stage decision: the access-denied page with the
        // wrong-stage sentence (Rule 12).
        const editor = await workflowAs(asUser, EDITOR, JOURNAL);
        await editor.frame.expectAccessDeniedPage(productionUrl, WRONG_STAGE);

        // ── A decision number the journal does not have ──────────────────
        // The "Decline Submission" address with 33 for its number: the
        // access-denied page with its sentence (Actors row 4).
        await editor.frame.expectAccessDeniedPage(
            DecisionWizardPage.recordUrl(JOURNAL, seeded.submissionId, DECISION_UNKNOWN),
            NO_SUCH_DECISION
        );

        // ── A wizard left open ───────────────────────────────────────────
        // The Editor presses "Decline Submission": the wizard opens at the
        // address that refused the others (the Control); stay on it (Rule 1).
        await editor.workflow.gotoEditorial(seeded.submissionId);
        await editor.frame.actionButton('Decline Submission').click();
        await editor.wizard.expectTitle('Decline Submission');
        await editor.wizard.awaitComposerLoaded();
        const opened = new URL(editor.page.url());
        // The bilingual seeded journal prefixes its addresses with the locale (patterns.md lesson 9).
        expect(opened.pathname).toMatch(new RegExp(`^/index.php/${JOURNAL}(/en)?/decision/record/${seeded.submissionId}$`));
        expect(opened.searchParams.get('decision')).toBe(String(DECISION_DECLINE));

        // ── The Journal Manager, not assigned ────────────────────────────
        // In a session of their own the Manager opens the same submission,
        // presses "Send for Review" and records it, no assignment needed
        // (Actors row 1).
        const manager = await workflowAs(asUser, 'manager.maya', JOURNAL);
        await manager.workflow.gotoEditorial(seeded.submissionId);
        await expect(manager.frame.participantsHeading()).toBeVisible({timeout: 30_000});
        await manager.frame.actionButton('Send for Review').click();
        await manager.wizard.expectTitle('Send for Review: Notify Authors');
        await manager.wizard.continueStep();
        await expect(manager.wizard.stepHeading('Select Files')).toBeVisible({timeout: 30_000});
        const sent = await manager.wizard.recordDecision('Sent for Review');
        await expect(sent).toContainText(`The submission, Submission ${tag}, has been sent to the review stage.`);
        await manager.wizard.viewSubmissionSummary();
        await manager.frame.expectOpen(seeded.submissionId);
        await manager.frame.expectStage('Review (Round 1)');

        // ── "Record Decision" on the stale wizard ────────────────────────
        // The Editor presses "Record Decision": the error window with the
        // wrong-stage sentence; "OK": the wizard is still open on its page;
        // the page reloaded: the access-denied page with the same sentence
        // (Rules 10, 12).
        await editor.wizard.recordRefusedWithError();
        await editor.wizard.dismissError();
        await editor.wizard.expectTitle('Decline Submission');
        await expect(editor.wizard.stepHeading('Notify Authors')).toBeVisible();
        await expect(editor.wizard.recordButton).toBeVisible();
        await editor.page.reload();
        await expect(editor.frame.accessDeniedText(WRONG_STAGE)).toBeVisible({timeout: 30_000});
        await expect(editor.page).toHaveURL(/authorizationDenied/);
        await editor.frame.expectClosed();

        // ── The second submission's past round ───────────────────────────
        // The Manager: round 2 offers its decisions; "Review Round 1" in the
        // side menu: no decision button, and the address ends with the
        // round's own id, not the 1 of its name (Rule 12).
        const [pastRound, openRound] = [roundIdOf(second, 0), roundIdOf(second, 1)];
        await manager.workflow.gotoEditorial(second.submissionId);
        await manager.workflow.expectPageTitle('Review (Round 2)');
        await expect(manager.frame.actionButton('Accept Submission')).toBeVisible({timeout: 30_000});
        await manager.frame.selectRound(1);
        await manager.workflow.expectPageTitle('Review (Round 1)');
        await expect(manager.workflow.reviewerRow('Julia Reviewer')).toBeVisible({timeout: 30_000});
        await expect(manager.frame.participantsHeading()).toBeVisible({timeout: 30_000});
        await expect(manager.frame.actionItems().getByRole('button')).toHaveCount(0);
        await expect(manager.page).toHaveURL(new RegExp(`workflowMenuKey=workflow_3_${pastRound}$`));

        // ── "Cancel Review Round" by address ─────────────────────────────
        // The Editor types it for the second round, whose reviewer has
        // accepted: a bare "404 Not Found" page; so does the review-stage
        // "Decline Submission" address without a round's id (Rule 12).
        await expectNotFound(
            editor.page,
            DecisionWizardPage.recordUrl(JOURNAL, second.submissionId, DECISION_CANCEL_ROUND, openRound)
        );
        await expectNotFound(editor.page, DecisionWizardPage.recordUrl(JOURNAL, second.submissionId, DECISION_DECLINE_REVIEW));

        // ── A decision recorded from a typed address ─────────────────────
        // The same address with the second round's id: the wizard "Decline
        // Submission"; recorded: the window "Submission Declined" with "View
        // Submission" and "View All Submissions", and no "View Submission
        // Summary" (Rules 11, 12).
        await editor.page.goto(
            DecisionWizardPage.recordUrl(JOURNAL, second.submissionId, DECISION_DECLINE_REVIEW, openRound)
        );
        await editor.wizard.expectOpen('Decline Submission');
        await editor.wizard.continueToLastPage();
        const declined = await editor.wizard.recordDecision('Submission Declined');
        await expect(editor.wizard.completionControls(declined)).toHaveText([
            /^\s*View Submission\s*$/,
            /^\s*View All Submissions\s*$/,
        ]);
        await expect(declined).not.toContainText('View Submission Summary');
    });

    test('S5: record a recommendation, then change it', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s5', testInfo);
        const editor = `${tag}ed`;
        const sectionEditor = `${tag}se`;
        const author = `${tag}au`;
        const reviewer = `${tag}rv`;
        const EDITOR_DISPLAY = 'Erin Editor';
        const SE_DISPLAY = 'Selma Section';
        const limited = `${tag}li`;
        const RECOMMENDATIONS = ['Recommend Revisions', 'Recommend Accept', 'Recommend Decline'];
        const comments = `The argument holds together ${tag}.`;
        const AUTHOR_DISCUSSION = 'Timetable question';
        const AUTHOR_MESSAGE = 'When will the round close?';
        // Given: a scratch journal; the first submission with the Editor and
        // the Section Editor assigned to its round with one review
        // submitted; the second with the Section Editor alone, holding a
        // discussion the Author opened with them, so that their Tasks panel
        // has a row to read beside the absent one; the Section Editor
        // limited to recommendations on both; an Editor limited the same
        // way on four more: one per stage, the one on a review round with
        // the deciding Editor beside them (footnote s1).
        await ojsApi.createContext({
            tag,
            context: {name: `Journal ${tag}`},
            users: [
                user(editor, 'Erin', 'Editor', ['editor']),
                user(sectionEditor, 'Selma', 'Section', ['sectionEditor']),
                user(limited, 'Lena', 'Limited', ['editor']),
                user(author, 'Ava', 'Author', ['author']),
                user(reviewer, 'Rita', 'Reviewer', ['externalReviewer']),
            ],
        });
        const first = await seedInReview(ojsApi, tag, {
            context: tag,
            submitter: author,
            title: `First ${tag}`,
            reviewers: [{username: reviewer, status: 'completed', comments}],
            participants: [
                {username: editor, role: 'editor'},
                {username: sectionEditor, role: 'sectionEditor', recommendOnly: true},
            ],
        });
        const second = await seedInReview(ojsApi, `${tag}b`, {
            context: tag,
            submitter: author,
            title: `Second ${tag}`,
            participants: [{username: sectionEditor, role: 'sectionEditor', recommendOnly: true}],
            tasks: [
                {
                    title: AUTHOR_DISCUSSION,
                    creator: author,
                    participants: [author, sectionEditor],
                    message: AUTHOR_MESSAGE,
                },
            ],
        });
        expect(await pkpMail.count({to: mailOf(editor)})).toBe(0);

        const limitedSeat = {username: limited, role: 'editor', recommendOnly: true};
        const limitedOn = async (name, decisions, participants = [limitedSeat]) =>
            await seedSubmission(ojsApi, `${tag}${name}`, {
                context: tag,
                submitter: author,
                title: `${name} ${tag}`,
                participants,
                ...(decisions.length ? {decisions} : {}),
            });
        const atSubmission = await limitedOn('Submission', []);
        const inReview = await limitedOn('Review', ['sendExternalReview'], [limitedSeat, {username: editor, role: 'editor'}]);
        const inCopyediting = await limitedOn('Copyediting', ['skipExternalReview']);
        const inProduction = await limitedOn('Production', ['skipExternalReview', 'sendToProduction']);
        const ed = await workflowAs(asUser, editor, tag);

        // ── The recommendation wizard ────────────────────────────────────
        // "Recommend Accept": a page headed "Recommend Accept" alone with its
        // sentence; the panel "Notify Editors" with its guidance; "To" holds
        // the Editor as a fixed chip; "Email Templates" lists
        // "Recommendation Made", whose letter names the recommendation; no
        // "Skip this email" (Rules 1, 11, 13; Actors rows 5, 6).
        const se = await workflowAs(asUser, sectionEditor, tag);
        await se.workflow.gotoEditorial(first.submissionId);
        await se.workflow.expectPageTitle('Review (Round 1)');
        await se.workflow.expectDecisionButtons(RECOMMENDATIONS);
        await se.frame.actionButton('Recommend Accept').click();
        await se.wizard.expectTitle('Recommend Accept');
        await expect(se.wizard.pageDescription()).toHaveText(SENTENCE.recommendAccept);
        await se.wizard.expectNoRail('Notify Editors');
        await expect(se.wizard.stepDescription()).toHaveText(NOTIFY_EDITORS_GUIDANCE);
        await se.wizard.awaitComposerLoaded();
        await se.composer.expectRecipients([EDITOR_DISPLAY]);
        await se.composer.expectRecipientsFixed();
        await se.composer.expectTemplates(['Recommendation Made']);
        expect(await se.composer.letterText()).toContain('My recommendation is: Accept Submission.');
        const letterOpening = (await se.composer.firstParagraphText()).trim();
        expect(letterOpening).toBe(`Dear ${EDITOR_DISPLAY},`);
        await se.wizard.expectFooter(['Cancel', 'Record Decision']);
        await expect(se.wizard.skipButton()).toHaveCount(0);

        // ── "Insert Content" on "Notify Editors" ─────────────────────────
        // The window lists the recommendation and the text of the submitted
        // review's comments to the author (its markup is A8 ❓, not
        // asserted); closed again (Rule 5).
        await se.composer.openInsertWindow();
        await expect(se.composer.insertRowValue(VALUE.recommendation)).toHaveText('Accept Submission');
        await expect(se.composer.insertRowValue(VALUE.reviewComments)).toContainText(comments);
        await se.composer.closeInsertWindow();

        // ── "Record Decision" ────────────────────────────────────────────
        // The window "Recommendation Submitted" with its sentence; back on
        // the round the "Recommendation" box reads "Accept Submission" with
        // "Change decision", the submission still on its round (Rules 11, 13).
        const done = await se.wizard.recordDecision('Recommendation Submitted');
        await expect(done).toContainText('Your recommendation has been recorded and the deciding editor(s) have been notified.');
        await se.wizard.viewSubmissionSummary();
        await se.frame.expectOpen(first.submissionId);
        await se.frame.expectStage('Review (Round 1)');
        await expect(se.workflow.recommendationBox()).toContainText('Accept Submission', {timeout: 30_000});
        await expect(se.workflow.changeDecisionButton()).toBeVisible();

        // ── The Editor's side ────────────────────────────────────────────
        // The round's "Recommendation" box lists it; "Review Discussions"
        // holds "Editor Recommendation" with the letter as its first
        // message, the Editor as its participant and the Section Editor only
        // under "From" (A4 ❓, read as the scenario states); the Editor's
        // mailbox holds "Editor Recommendation" from the Section Editor
        // (Rule 13; Side effects; Actors row 10).
        await ed.workflow.gotoEditorial(first.submissionId);
        await ed.workflow.expectPageTitle('Review (Round 1)');
        await expect(ed.workflow.recommendationBox()).toContainText('Accept Submission', {timeout: 30_000});
        await expect(ed.workflow.changeDecisionButton()).toHaveCount(0);
        const discussions = new DiscussionList(ed.page, tag, REVIEW_DISCUSSIONS);
        await discussions.expectOpen();
        await discussions.expectRow('Editor Recommendation', {from: sectionEditor});
        const discussion = await discussions.openDiscussion('Editor Recommendation');
        await discussion.expectParticipants([[EDITOR_DISPLAY, editor]]);
        await expect(discussion.messages()).toHaveCount(1);
        await expect(discussion.note(discussion.messages().first())).toContainText('My recommendation is: Accept Submission.');
        await expect(discussion.from(discussion.messages().first())).toContainText(sectionEditor);
        await discussion.close();
        const recommendationMail = await pkpMail.find({to: mailOf(editor), subject: SUBJECT.recommendation});
        expect(recommendationMail.From).toEqual({Name: SE_DISPLAY, Address: mailOf(sectionEditor)});

        // ── The Activity Log ─────────────────────────────────────────────
        await ed.frame.openActivityLog();
        await expectLogged(ed.frame, `${SE_DISPLAY} recommended that this submission be accepted and sent for copyediting.`);
        await ed.frame.closeActivityLog();

        // ── The Editor's Tasks panel ─────────────────────────────────────
        // One row "{Section Editor} started a discussion: Editor
        // Recommendation: {the letter's opening}", on the first submission
        // (Side effects).
        await ed.page.goto(`/index.php/${tag}/dashboard/editorial`);
        const edTasks = new TasksPanel(ed.page);
        await edTasks.open();
        const recommendationTask = DISCUSSION_TASK({
            creatorName: SE_DISPLAY,
            name: 'Editor Recommendation',
            message: letterOpening,
        });
        await expect(edTasks.row(recommendationTask).filter({hasText: `First ${tag}`})).toHaveCount(1, {timeout: 30_000});
        await expect(edTasks.row('Editor Recommendation')).toHaveCount(1);
        await edTasks.close();

        // ── The Section Editor's Tasks panel ─────────────────────────────
        // No "Editor Recommendation" row (Side effects). The recommendation's
        // row already stood in the Editor's panel, and the Author's
        // discussion is listed in this one: the positive control.
        await se.page.goto(`/index.php/${tag}/dashboard/editorial`);
        const seTasks = new TasksPanel(se.page);
        await seTasks.open();
        await expect(
            seTasks.row(DISCUSSION_TASK({creatorName: 'Ava Author', name: AUTHOR_DISCUSSION, message: AUTHOR_MESSAGE}))
        ).toHaveCount(1, {timeout: 30_000});
        await expect(seTasks.row('Editor Recommendation')).toHaveCount(0);
        await seTasks.close();

        // ── "Change decision" ────────────────────────────────────────────
        // The three recommendation buttons are back; "Recommend Decline":
        // the page headed so with its sentence; recorded: the box on both
        // editors' rounds reads "Decline Submission" and the Editor's
        // panel lists a second "Editor Recommendation" (Rule 13).
        await se.workflow.gotoEditorial(first.submissionId);
        await se.workflow.changeDecisionButton().click();
        await se.workflow.expectDecisionButtons(RECOMMENDATIONS);
        await se.frame.actionButton('Recommend Decline').click();
        await se.wizard.expectTitle('Recommend Decline');
        await expect(se.wizard.pageDescription()).toHaveText(SENTENCE.recommendDecline);
        await se.wizard.recordDecision('Recommendation Submitted');
        await se.wizard.viewSubmissionSummary();
        await se.frame.expectOpen(first.submissionId);
        await expect(se.workflow.recommendationBox()).toContainText('Decline Submission', {timeout: 30_000});
        await expect(se.workflow.recommendationBox()).not.toContainText('Accept Submission');
        await ed.workflow.gotoEditorial(first.submissionId);
        await expect(ed.workflow.recommendationBox()).toContainText('Decline Submission', {timeout: 30_000});
        await discussions.expectOpen();
        await expect(discussions.row('Editor Recommendation')).toHaveCount(2, {timeout: 30_000});

        // ── No deciding editor ───────────────────────────────────────────
        // The second submission's round: no recommendation button (the
        // Participants list is the positive read); its "Recommend Accept"
        // address: a bare "404 Not Found" page (Actors row 2; Rule 12).
        await se.workflow.gotoEditorial(second.submissionId);
        await se.workflow.expectPageTitle('Review (Round 1)');
        await expect(se.frame.participantsHeading()).toBeVisible({timeout: 30_000});
        await expect(se.frame.actionItems().getByRole('button', {name: /Recommend/})).toHaveCount(0);
        expect((await se.frame.actionButtonLabels()).filter((l) => /Recommend/.test(l))).toEqual([]);
        await expectNotFound(
            se.page,
            DecisionWizardPage.recordUrl(tag, second.submissionId, DECISION_RECOMMEND_ACCEPT, roundIdOf(second))
        );

        // ── An Editor limited to recommendations ─────────────────────────
        // At the Submission stage "Send for Review" is the one decision
        // button (→ Submission stage A2 ❓, read as the scenario states); on
        // the round the three recommendations stand in place of the
        // decisions; in Copyediting neither "Send To Production" nor "Cancel
        // Copyediting" and in Production no "Back To Copyediting", which the
        // other Editor is offered on the same two submissions (Actors row 1).
        const li = await workflowAs(asUser, limited, tag);
        await li.workflow.gotoEditorial(atSubmission.submissionId);
        await li.workflow.expectPageTitle('Submission');
        await li.workflow.expectDecisionButtons(['Send for Review']);
        await li.workflow.gotoEditorial(inReview.submissionId);
        await li.workflow.expectPageTitle('Review (Round 1)');
        await li.workflow.expectDecisionButtons(RECOMMENDATIONS);
        for (const [seeded, stage, labels] of [
            [inCopyediting, 'Copyediting', ['Send To Production', 'Cancel Copyediting']],
            [inProduction, 'Production', ['Back To Copyediting']],
        ]) {
            await ed.workflow.gotoEditorial(seeded.submissionId);
            await ed.workflow.expectPageTitle(stage);
            for (const label of labels) {
                await expect(ed.frame.actionButton(label)).toBeVisible({timeout: 30_000});
            }
            await li.workflow.gotoEditorial(seeded.submissionId);
            await li.workflow.expectPageTitle(stage);
            await expect(li.frame.participantsHeading()).toBeVisible({timeout: 30_000});
            for (const label of labels) {
                await expect(li.frame.actionButton(label)).toHaveCount(0);
            }
        }

        // ── Control ──────────────────────────────────────────────────────
        // On the first submission the Section Editor's round offers no
        // "Accept Submission", "Request Revisions" or "Decline Submission"
        // (the exact recommendation list above), and the "Accept
        // Submission" address answers the access-denied page (Actors row
        // 4; Settings bullet 6).
        await se.workflow.gotoEditorial(first.submissionId);
        await se.workflow.changeDecisionButton().click();
        await se.workflow.expectDecisionButtons(RECOMMENDATIONS);
        for (const label of ['Accept Submission', 'Request Revisions', 'Decline Submission']) {
            await expect(se.frame.actionButton(label)).toHaveCount(0);
        }
        await se.frame.expectAccessDeniedPage(
            DecisionWizardPage.recordUrl(tag, first.submissionId, DECISION_ACCEPT, roundIdOf(first)),
            NO_PERMISSION
        );
    });

    test('S6: accept with the reviewers notified, below and at the minimum', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s6', testInfo);
        const manager = `${tag}mg`;
        const editor = `${tag}ed`;
        const author = `${tag}au`;
        const rv1 = `${tag}r1`;
        const rv2 = `${tag}r2`;
        const rv3 = `${tag}r3`;
        const EDITOR_DISPLAY = 'Erin Editor';
        const names = {[rv1]: 'Rita Reviewer', [rv2]: 'Rae Reviewer', [rv3]: 'Rob Reviewer'};
        const EDITED_SENTENCE = 'This letter was edited for the test.';
        // Given: a scratch journal whose "Minimum Confirmed Reviews Required"
        // is 2, with a Journal Manager; four submissions: two reviews
        // submitted and no file; two reviews the Editor has confirmed; a
        // second round holding one invited reviewer; a round with nobody
        // invited (footnote s1).
        await ojsApi.createContext({
            tag,
            context: {name: `Journal ${tag}`},
            review: {numReviewsPerSubmission: 2},
            users: [
                user(manager, 'Mira', 'Manager', ['manager']),
                user(editor, 'Erin', 'Editor', ['editor']),
                user(author, 'Ava', 'Author', ['author']),
                user(rv1, 'Rita', 'Reviewer', ['externalReviewer']),
                user(rv2, 'Rae', 'Reviewer', ['externalReviewer']),
                user(rv3, 'Rob', 'Reviewer', ['externalReviewer']),
            ],
        });
        const two = [
            {username: rv1, status: 'completed'},
            {username: rv2, status: 'completed'},
        ];
        const participants = [{username: editor, role: 'editor'}];
        const first = await seedInReview(ojsApi, tag, {context: tag, submitter: author, title: `First ${tag}`, reviewers: two, participants});
        const second = await seedInReview(ojsApi, `${tag}b`, {context: tag, submitter: author, title: `Second ${tag}`, reviewers: two.map((rv) => ({...rv, confirmed: true})), participants});
        const third = await seedInReview(ojsApi, `${tag}c`, {
            context: tag,
            submitter: author,
            title: `Third ${tag}`,
            reviewRounds: [{reviewers: [{username: rv1, status: 'completed'}]}, {reviewers: [{username: rv3}]}],
            participants,
        });
        const fourth = await seedInReview(ojsApi, `${tag}d`, {context: tag, submitter: author, title: `Fourth ${tag}`, participants});
        const firstTitle = `First ${tag}`;
        const thirdTitle = `Third ${tag}`;
        expect(await pkpMail.count({to: mailOf(rv3)})).toBe(0);

        const {page, workflow, frame, wizard, composer} = await workflowAs(asUser, editor, tag);
        await workflow.gotoEditorial(first.submissionId);
        await workflow.expectPageTitle('Review (Round 1)');
        await expect(workflow.statusLines('Round 1 Status').first()).toHaveText('Minimum number of confirmed reviews required: 2.');
        for (const username of [rv1, rv2]) {
            await expect(workflow.reviewerRow(names[username])).toContainText('Review Submitted', {timeout: 30_000});
        }

        // ── Control ──────────────────────────────────────────────────────
        // "Decline Submission" on the first submission before its accept:
        // "Decline Submission: Notify Authors" at once though the round is
        // below the minimum; "Cancel" › "Cancel Decision" closes it with
        // nothing recorded (Rules 11, 15).
        await frame.actionButton('Decline Submission').click();
        await wizard.expectTitle('Decline Submission: Notify Authors');
        await expect(workflow.minimumReviewsDialog()).toHaveCount(0);
        await wizard.pressCancel();
        await wizard.confirmCancel();
        await frame.expectOpen(first.submissionId);
        await frame.expectStage('Review (Round 1)');
        await frame.openActivityLog();
        await expect(frame.activityLogRow('Submission').first()).toBeVisible({timeout: 30_000});
        await expect(frame.activityLogRow('declined this submission')).toHaveCount(0);
        await frame.closeActivityLog();

        // ── The warning ──────────────────────────────────────────────────
        // "Accept Submission": the dialog with its question, "Yes, Continue"
        // and "Cancel"; "Cancel": the round unchanged, no wizard; again and
        // "Yes, Continue": the wizard (Rule 15).
        const warning = await workflow.pressExpectingMinimumDialog('Accept Submission');
        await expect(warning).toContainText(MINIMUM_QUESTION);
        await expect(warning.getByRole('button', {name: 'Yes, Continue', exact: true})).toBeVisible();
        await expect(warning.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        await workflow.answerMinimumDialog('Cancel');
        await frame.expectStage('Review (Round 1)');
        await expect(frame.actionButton('Accept Submission')).toBeVisible();
        await expect(wizard.heading()).toHaveCount(0);
        await workflow.pressExpectingMinimumDialog('Accept Submission');
        await workflow.answerMinimumDialog('Yes, Continue');
        await wizard.expectTitle('Accept Submission: Notify Authors');

        // ── "Notify Reviewers" emptied ───────────────────────────────────
        // Both chips removed; "Continue" (the "Select Files" page lists no
        // file) and "Record Decision": the banner for the Notify Reviewers
        // step with "View Error", which opens the page (the box's "None" and
        // the missing message are A7 ❓, not asserted); the empty box pressed
        // lists nobody; the first letter of the names typed: the removed
        // reviewers are offered again and both put back (Fields; Rule 10).
        await wizard.continueStep();
        await wizard.expectTitle('Accept Submission: Notify Reviewers');
        await wizard.awaitComposerLoaded();
        await composer.expectRecipients([names[rv1], names[rv2]]);
        await composer.removeRecipient(names[rv1]);
        await composer.removeRecipient(names[rv2]);
        await composer.expectRecipients([]);
        await wizard.continueStep();
        await wizard.expectTitle('Accept Submission: Select Files');
        await expect(wizard.stepHeading('Select Files')).toBeVisible({timeout: 30_000});
        await expect(wizard.promoteCheckboxes()).toHaveCount(0);
        await wizard.recordRefused('Notify Reviewers');
        await wizard.viewErrorButton('Notify Reviewers').click();
        await wizard.expectTitle('Accept Submission: Notify Reviewers');
        await composer.recipientsInput().click();
        await expect(composer.recipientsInput()).toBeFocused();
        await expect(composer.recipientOptions()).toHaveCount(0);
        for (const username of [rv1, rv2]) {
            await composer.addRecipient(names[username]);
        }
        await composer.expectRecipients([names[rv1], names[rv2]]);

        // ── "Notify Reviewers" edited ────────────────────────────────────
        // "This letter was edited for the test." typed at the end of
        // "Message", the Journal Manager's address in "CC:", then
        // "Continue" (Rule 4; Fields).
        await composer.typeAtEndOfLetter(EDITED_SENTENCE);
        await expect.poll(async () => await composer.letterText(), {timeout: 30_000}).toContain(EDITED_SENTENCE);
        await composer.addCcBcc();
        await composer.ccInput().fill(mailOf(manager));

        // ── "Record Decision" with nothing ticked ────────────────────────
        // Back on "Select Files" (the last page carries "Record Decision"),
        // "Record Decision": "Submission Accepted"; nothing is copied: the
        // "Copyediting" entry's "Draft Files" list is empty (Rules 9, 11).
        await wizard.continueStep();
        await wizard.expectTitle('Accept Submission: Select Files');
        await wizard.recordDecision('Submission Accepted');
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(first.submissionId);
        await frame.expectStage('Copyediting');
        const copyediting = new CopyeditingStagePage(page, tag);
        await frame.selectStage('Copyediting');
        await expect(copyediting.table(DRAFT_FILES)).toBeVisible({timeout: 30_000});
        await expect(copyediting.noItems(DRAFT_FILES)).toBeVisible({timeout: 30_000});
        await expect(copyediting.fileRows(DRAFT_FILES)).toHaveCount(0);

        // ── The reviewers' side ──────────────────────────────────────────
        // Each reviewer's mailbox holds "Thank you for your review" from the
        // Editor, carrying that reviewer's own name, not the other
        // reviewer's, though the letter was edited (the typed sentence is
        // the control that the edit reached the mail), and the accept
        // sentence, the Journal Manager on the CC line of each; each row
        // reads "Reviewer Thanked" with "Revert Decision" where it read
        // "Review Submitted"; the Activity Log's line about both once and
        // its line for each email twice (Rule 4; Side effects).
        for (const [username, other] of [
            [rv1, rv2],
            [rv2, rv1],
        ]) {
            const thanks = await pkpMail.find({to: mailOf(username), subject: SUBJECT.thankYou, contains: firstTitle});
            expect(thanks.From).toEqual({Name: EDITOR_DISPLAY, Address: mailOf(editor)});
            expect(ccOf(thanks)).toEqual([mailOf(manager)]);
            const full = await pkpMail.fullMessage(thanks.ID);
            expect(full.Text).toContain(`Dear ${names[username]},`);
            expect(full.Text).toContain(EDITED_SENTENCE);
            expect(full.Text).not.toContain(names[other]);
            expect(full.Text).toContain('We have chosen to accept this submission without revisions.');
        }
        await frame.selectRound(1);
        for (const username of [rv1, rv2]) {
            const row = workflow.reviewerRow(names[username]);
            await expect(row).toContainText('Reviewer Thanked', {timeout: 30_000});
            await expect(row).not.toContainText('Review Submitted');
            await expect(row.getByRole('button', {name: 'Revert Decision', exact: true})).toBeVisible();
        }
        await frame.openActivityLog();
        await expectLogged(frame, `An email about the decision was sent to 2 reviewer(s) with the subject ${SUBJECT.thankYou}.`);
        await expectLogged(frame, `An email has been sent: ${SUBJECT.thankYou}`, 2);
        await frame.closeActivityLog();

        // ── The minimum met ──────────────────────────────────────────────
        // The second submission, its two reviews "Complete"; "Accept
        // Submission": the wizard at once, no dialog (Rule 15).
        await workflow.gotoEditorial(second.submissionId);
        await workflow.expectPageTitle('Review (Round 1)');
        for (const username of [rv1, rv2]) {
            await expect(workflow.reviewerRow(names[username])).toContainText('Complete', {timeout: 30_000});
        }
        await frame.actionButton('Accept Submission').click();
        await wizard.expectTitle('Accept Submission: Notify Authors');
        await expect(workflow.minimumReviewsDialog()).toHaveCount(0);

        // ── "Cancel" ─────────────────────────────────────────────────────
        // The footer's "Cancel": the dialog "Cancel Decision" with its
        // question, "Cancel Decision" and "Keep Working"; "Keep Working":
        // the wizard stays; "Unsaved subject" typed and the page reloaded:
        // nothing asked and the default subject back; "Cancel" again and
        // "Cancel Decision": the
        // workflow page, the submission on its round and the Activity Log
        // without a decision line (Rule 11).
        await wizard.awaitComposerLoaded();
        const subjectBefore = await composer.subjectInput().inputValue();
        const cancelDialog = await wizard.pressCancel();
        await expect(cancelDialog).toContainText(CANCEL_QUESTION);
        await expect(cancelDialog.getByRole('button', {name: CANCEL_DIALOG, exact: true})).toBeVisible();
        await expect(cancelDialog.getByRole('button', {name: 'Keep Working', exact: true})).toBeVisible();
        await wizard.keepWorking();
        await wizard.expectTitle('Accept Submission: Notify Authors');
        await expect(composer.subjectInput()).toHaveValue(subjectBefore);
        await composer.subjectInput().fill('Unsaved subject');
        await expect(composer.subjectInput()).toHaveValue('Unsaved subject');
        await wizard.reloadUnasked();
        await wizard.expectTitle('Accept Submission: Notify Authors');
        await expect(composer.subjectInput()).toHaveValue(subjectBefore, {timeout: 30_000});
        await wizard.awaitComposerLoaded();
        await wizard.pressCancel();
        await wizard.confirmCancel();
        await frame.expectOpen(second.submissionId);
        await frame.expectStage('Review (Round 1)');
        await frame.openActivityLog();
        await expect(frame.activityLogRow('Submission').first()).toBeVisible({timeout: 30_000});
        await expect(frame.activityLogRow('accepted this submission')).toHaveCount(0);
        await frame.closeActivityLog();

        // ── "Cancel Review Round" ────────────────────────────────────────
        // On the third submission: no dialog asks; the wizard "Cancel Review
        // Round: Notify Authors" with its sentence and the rail "1 Notify
        // Authors", "2 Notify Reviewers", the second page listing the
        // invited reviewer; recorded: the window's title and sentence; the
        // invited reviewer's mailbox holds the cancel subject, its text
        // naming the submission and the journal; the Activity
        // Log reads "{editor} cancelled the review round." (Rules 2, 11,
        // 15; Side effects).
        await workflow.gotoEditorial(third.submissionId);
        await workflow.expectPageTitle('Review (Round 2)');
        await frame.actionButton('Cancel Review Round').click();
        await wizard.expectTitle('Cancel Review Round: Notify Authors');
        await expect(workflow.minimumReviewsDialog()).toHaveCount(0);
        await expect(wizard.pageDescription()).toHaveText(SENTENCE.cancelRound);
        await wizard.expectSteps(['Notify Authors', 'Notify Reviewers']);
        await wizard.continueStep();
        await wizard.expectTitle('Cancel Review Round: Notify Reviewers');
        await wizard.awaitComposerLoaded();
        await composer.expectRecipients([names[rv3]]);
        const cancelled = await wizard.recordDecision('Cancelled the latest round of review.');
        await expect(cancelled).toContainText(
            `The review round for the submission, ${thirdTitle}, has been cancelled. All notifications have been sent, except any you chose to skip.`
        );
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(third.submissionId);
        const cancelMail = await pkpMail.find({to: mailOf(rv3), subject: SUBJECT.reviewCancelled});
        expect(cancelMail.Subject).toBe(SUBJECT.reviewCancelled);
        const cancelText = flat((await pkpMail.fullMessage(cancelMail.ID)).Text);
        expect(cancelText).toContain(thirdTitle);
        expect(cancelText).toContain(`Journal ${tag}`);
        expect(cancelMail.From.Address).toBe(mailOf(editor));
        expect(await pkpMail.count({to: mailOf(rv3)})).toBe(1);
        await frame.openActivityLog();
        await expectLogged(frame, `${EDITOR_DISPLAY} cancelled the review round.`);
        await frame.closeActivityLog();

        // ── "Cancel Review Round" with nobody invited ────────────────────
        // On the fourth submission: the page headed "Cancel Review Round"
        // alone, no rail and the panel "Notify Authors"; "Cancel" and
        // "Cancel Decision" (Rules 1, 2, 11).
        await workflow.gotoEditorial(fourth.submissionId);
        await workflow.expectPageTitle('Review (Round 1)');
        await frame.actionButton('Cancel Review Round').click();
        await wizard.expectTitle('Cancel Review Round');
        await wizard.expectNoRail('Notify Authors');
        await wizard.pressCancel();
        await wizard.confirmCancel();
        await frame.expectOpen(fourth.submissionId);
        await frame.expectStage('Review (Round 1)');
    });

    test("S7: decline: the author's email, the contributor's copy, then a skipped revert", async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s7', testInfo);
        const manager = `${tag}mg`;
        const editor = `${tag}ed`;
        const author = `${tag}au`;
        const contributorEmail = `${tag}co@mail.test`;
        const EDITOR_DISPLAY = 'Erin Editor';
        const AUTHOR_DISPLAY = 'Ava Author';
        const journalName = `Journal ${tag}`;
        const title = `Submission ${tag}`;
        const EDITED_LINE = 'This letter was edited for the test.';
        const MAILABLE = 'Submission Declined (Pre-Review)';
        const ALTERNATIVE = 'Decline, short form';
        // Given: a scratch journal whose decline template is edited and
        // given an alternative by the Manager on screen; the Editor assigned
        // to a Submission-stage submission with one file uploaded on screen,
        // whose Author has an account and whose Contributors list gains a
        // second contributor with an address and no account; a second
        // submission of the same Author, published from Copyediting
        // (footnote s1).
        await ojsApi.createContext({
            tag,
            context: {name: journalName},
            users: [
                user(manager, 'Mira', 'Manager', ['manager']),
                user(editor, 'Erin', 'Editor', ['editor']),
                user(author, 'Ava', 'Author', ['author']),
            ],
        });
        const seeded = await seedSubmission(ojsApi, tag, {
            context: tag,
            submitter: author,
            title,
            participants: [{username: editor, role: 'editor'}],
        });
        const published = await seedSubmission(ojsApi, `${tag}p`, {
            context: tag,
            submitter: author,
            title: `Published ${tag}`,
            participants: [{username: editor, role: 'editor'}],
            published: true,
        });
        expect(await pkpMail.count({to: mailOf(author)})).toBe(0);
        expect(await pkpMail.count({to: contributorEmail})).toBe(0);

        const managerPage = await (await asUser(manager)).newPage();
        const emails = new ManageEmailsPage(managerPage, tag);
        await emails.goto();
        const mailable = await emails.openMailable(MAILABLE);
        await emails.prefixDefaultTemplateBody(mailable, MAILABLE, `<p>${EDITED_LINE}</p>`);
        await emails.addTemplate(mailable, {name: ALTERNATIVE, subject: 'A short decline', bodyHtml: '<p>A short decline for {$recipientName}.</p>'});
        await emails.closeMailable(mailable);

        const {page, workflow, frame, wizard, composer} = await workflowAs(asUser, editor, tag);

        // ── A published submission ───────────────────────────────────────
        // On its "Copyediting" entry "Send To Production", still offered;
        // "Record Decision" on the last page: the "Error" window with the
        // published sentence; back on the workflow the submission is still
        // in Copyediting, the decision offered there again, and the
        // Activity Log has no production line (Rule 10; Side effects).
        await workflow.gotoEditorial(published.submissionId);
        await frame.selectStage('Copyediting');
        await frame.actionButton('Send To Production').click();
        await wizard.expectOpen('Send To Production');
        await wizard.continueToLastPage();
        await wizard.recordRefusedWithError(ALREADY_PUBLISHED);
        await wizard.dismissError();
        await workflow.gotoEditorial(published.submissionId);
        await frame.selectStage('Copyediting');
        await expect(frame.actionButton('Send To Production')).toBeVisible({timeout: 30_000});
        await frame.openActivityLog();
        await expect(frame.activityLogRow('Submission').first()).toBeVisible({timeout: 30_000});
        await expect(frame.activityLogRow('sent this submission to the production stage')).toHaveCount(0);
        await frame.closeActivityLog();

        await workflow.gotoEditorial(seeded.submissionId);
        await workflow.expectPageTitle('Submission');
        await workflow.uploadSubmissionFile(FIXTURE_PDF);
        await addContributors(page, frame, [{given: 'Cleo', family: 'Contributor', email: contributorEmail}]);
        await frame.selectStage('Submission');

        // ── The edited template and its alternative ──────────────────────
        // "Decline Submission": the letter opens with the edited line;
        // "Email Templates" lists the default first, then the alternative;
        // the alternative pressed: "Subject:" reads "A short decline"; the
        // default pressed: the edited letter is back (Rule 7; Settings
        // bullet 2).
        await frame.actionButton('Decline Submission').click();
        await wizard.expectTitle('Decline Submission');
        await wizard.awaitComposerLoaded();
        await expect.poll(() => composer.firstParagraphText(), {timeout: 30_000}).toBe(EDITED_LINE);
        await composer.expectTemplates([MAILABLE, ALTERNATIVE]);
        await composer.loadTemplate(ALTERNATIVE);
        await expect(composer.subjectInput()).toHaveValue('A short decline', {timeout: 30_000});
        await expect.poll(() => composer.firstParagraphText(), {timeout: 30_000}).toBe(`A short decline for ${AUTHOR_DISPLAY}.`);
        await composer.loadTemplate(MAILABLE);
        await expect(composer.subjectInput()).toHaveValue(SUBJECT.declined, {timeout: 30_000});
        await expect.poll(() => composer.firstParagraphText(), {timeout: 30_000}).toBe(EDITED_LINE);

        // ── "Submission Files" ───────────────────────────────────────────
        // "Attach Files" › "Attach Submission Files": the Submission-stage
        // sentence and the file's row with "Download" and a tick box; ticked
        // and attached: the file's chip (Rule 6).
        await composer.openAttachWindow();
        await composer.expectAttachSources(SUBMISSION_SOURCES);
        await expect(composer.attachSource('Submission Files')).toContainText(
            'Attach files uploaded by the author in the submission stage.'
        );
        const submissionFiles = await composer.openAttachSource('Attach Submission Files', SUBMISSION_FILES_WINDOW);
        await expect(composer.sourceCheckboxes(submissionFiles)).toHaveCount(1);
        await composer.expectSourceRow(submissionFiles, FIXTURE_PDF_NAME);
        await composer.attachSelected(submissionFiles, FIXTURE_PDF_NAME, FIXTURE_PDF_NAME);
        await expect(composer.attachmentChips()).toHaveCount(1);

        // ── "Add CC/BCC" ─────────────────────────────────────────────────
        await composer.addCcBcc();
        await composer.ccInput().fill(mailOf(manager));

        // ── "Record Decision" ────────────────────────────────────────────
        await wizard.recordDecision('Submission Declined');
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(seeded.submissionId);
        await frame.expectStage('Declined');

        // ── The Author's mailbox ─────────────────────────────────────────
        // "Your submission has been declined" from the Editor, its text
        // opening with the edited line, the file attached and the Manager's
        // address on its CC line; no "Next steps for publishing your
        // submission", the letter of the refused "Send To Production", the
        // decline's own letter being the bound (Rule 10; Side effects;
        // Fields).
        const declineMail = await pkpMail.find({to: mailOf(author), subject: SUBJECT.declined, contains: title});
        expect(declineMail.From).toEqual({Name: EDITOR_DISPLAY, Address: mailOf(editor)});
        expect(ccOf(declineMail)).toEqual([mailOf(manager)]);
        const declineFull = await pkpMail.fullMessage(declineMail.ID);
        expect(declineFull.Text.trim().startsWith(EDITED_LINE)).toBe(true);
        expect(filesOf(declineFull)).toEqual([FIXTURE_PDF_NAME]);
        await pkpMail.expectNone({
            to: mailOf(author),
            subject: SUBJECT.production,
            afterControl: {to: mailOf(author), subject: SUBJECT.declined, contains: title},
        });

        // ── The contributor's mailbox ────────────────────────────────────
        // An email under the same subject, opening "The following email was
        // sent to {author} from {journal} regarding "{title}"." and quoting
        // the letter (Side effects; Settings bullet 1).
        const copy = await pkpMail.find({to: contributorEmail, subject: SUBJECT.declined, contains: title});
        const copyFull = await pkpMail.fullMessage(copy.ID);
        expect(copyFull.Text.trim().startsWith(`The following email was sent to ${AUTHOR_DISPLAY} from ${journalName} regarding "${title}".`)).toBe(true);
        expect(copyFull.Text).toContain(EDITED_LINE);
        expect(await pkpMail.count({to: contributorEmail})).toBe(1);

        // ── The contributor's email, its sender and files ────────────────
        // From the Editor's name and address, with no attached file, while
        // the Author's email, read the same way above, carries the file
        // (the positive control; Side effects).
        expect(copy.From).toEqual({Name: EDITOR_DISPLAY, Address: mailOf(editor)});
        expect(filesOf(copyFull)).toEqual([]);

        // ── The Author's workflow ────────────────────────────────────────
        // Author: the submission opened from My Submissions ("Declined"
        // view, the row's "View"): no "Notifications" list holds the
        // letter, the letter of a Submission-stage decline being listed on
        // no screen of the Author's (Side effects). The decline's email has
        // arrived (read above), and the stage's own "Submission Files" list
        // with the file's row, read in the same dialog, is the positive
        // control that the page has loaded (M4).
        const authorContext = await asUser(author);
        const authorPage = await authorContext.newPage();
        const mySubmissions = new MySubmissionsPage(authorPage, tag);
        await mySubmissions.goto();
        await mySubmissions.openView('Declined');
        const declinedRow = await mySubmissions.findRowByTag(tag);
        await mySubmissions.viewButton(declinedRow).click();
        await mySubmissions.expectWorkflowOpen();
        const authorWorkflow = new WorkflowPage(authorPage, tag);
        await authorWorkflow.frame.expectOpen(seeded.submissionId);
        await authorWorkflow.expectPageTitle('Submission');
        await expect(authorWorkflow.panelRow('Submission Files', FIXTURE_PDF_NAME)).toBeVisible({timeout: 30_000});
        await expect(authorWorkflow.notificationsHeading()).toHaveCount(0);
        await expect(authorWorkflow.frame.dialog()).not.toContainText(SUBJECT.declined);

        // ── "Revert Decline" with the email skipped ──────────────────────
        // Editor: the one-page wizard; "Skip this email": the notice with "Don't
        // skip this email", the page staying since none follows; "Record
        // Decision": the window "Submission Reactivated" with its sentence
        // (Rules 3, 11).
        await frame.actionButton('Revert Decline').click();
        await wizard.expectTitle('Revert Decline');
        await wizard.expectNoRail('Notify Authors');
        await wizard.skipEmail();
        await wizard.expectTitle('Revert Decline');
        await expect(wizard.skippedNotice()).toBeVisible({timeout: 30_000});
        await expect(wizard.dontSkipButton()).toBeVisible();
        const reactivated = await wizard.recordDecision('Submission Reactivated');
        await expect(reactivated).toContainText(
            `The submission, ${title}, is now active in the submission stage. The author has been notified, unless you chose to skip that email.`
        );
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(seeded.submissionId);
        await frame.expectStage('Submission');

        // ── The mailboxes after the revert, and the control ──────────────
        // The Author's holds no revert email and the contributor's nothing
        // new, the decline's email that reached both being the control;
        // the Activity Log reads "{editor} reversed the decision to decline
        // this submission." (Rule 3; Side effects).
        await frame.openActivityLog();
        await expectLogged(frame, `${EDITOR_DISPLAY} reversed the decision to decline this submission.`);
        await frame.closeActivityLog();
        await pkpMail.expectNone({
            to: mailOf(author),
            subject: SUBJECT.reverted,
            afterControl: {to: mailOf(author), subject: SUBJECT.declined, contains: title},
        });
        expect(await pkpMail.count({to: mailOf(author)})).toBe(1);
        expect(await pkpMail.count({to: contributorEmail})).toBe(1);
    });

    test('S8: decline in French, to the assigned authors alone', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s8', testInfo);
        const manager = `${tag}mg`;
        const editor = `${tag}ed`;
        const author = `${tag}au`;
        const contributorEmail = `${tag}co@mail.test`;
        const title = `Submission ${tag}`;
        // Given: a scratch journal with French as a second form language and
        // "Notify All Authors" flipped to the assigned authors by the Manager
        // on screen; the Editor assigned to a Submission-stage submission
        // whose Author has an account and whose Contributors list gains a
        // second contributor without one (footnote s1).
        await ojsApi.createContext({
            tag,
            // French is a submission language too: with French under "Forms"
            // alone, "Add Contributor" › "Save" is refused with no message
            // (footnote s1).
            context: {
                name: `Journal ${tag}`,
                supportedLocales: ['en', 'fr_CA'],
                supportedFormLocales: ['en', 'fr_CA'],
                supportedSubmissionLocales: ['en', 'fr_CA'],
            },
            users: [
                user(manager, 'Mira', 'Manager', ['manager']),
                user(editor, 'Erin', 'Editor', ['editor']),
                user(author, 'Ava', 'Author', ['author']),
            ],
        });
        const seeded = await seedSubmission(ojsApi, tag, {
            context: tag,
            submitter: author,
            title,
            participants: [{username: editor, role: 'editor'}],
        });
        const control = await seedSubmission(ojsApi, `${tag}c`);
        expect(await pkpMail.count({to: mailOf(author)})).toBe(0);

        const managerPage = await (await asUser(manager)).newPage();
        const settings = new WorkflowEmailsSettingsPage(managerPage, tag);
        await settings.goto();
        await settings.setNotifyAllAuthors('false');

        const {page, workflow, frame, wizard, composer} = await workflowAs(asUser, editor, tag);
        await workflow.gotoEditorial(seeded.submissionId);
        await workflow.expectPageTitle('Submission');
        await addContributors(page, frame, [{given: 'Cleo', family: 'Contributor', email: contributorEmail}]);
        await frame.selectStage('Submission');

        // ── "Add CC/BCC" ─────────────────────────────────────────────────
        // "Decline Submission", "Add CC/BCC" and the Journal Manager's
        // address in "CC:" (Fields).
        await frame.actionButton('Decline Submission').click();
        await wizard.expectTitle('Decline Submission');
        await wizard.awaitComposerLoaded();
        await composer.addCcBcc();
        await composer.ccInput().fill(mailOf(manager));

        // ── "Switch to: French" ──────────────────────────────────────────
        // Under the templates the line "Switch to:"
        // with the link "French"; pressed: the dialog "Switch to French"
        // with its question, "Switch to French" and "Cancel"; confirmed:
        // "Subject:" and "Message" hold the template in French and "CC:" is
        // in view with the address in it (the "Email Templates" snippet's
        // language is A10 ❓, not asserted) (Rule 8; Fields).
        await expect(composer.subjectInput()).toHaveValue(SUBJECT.declined, {timeout: 30_000});
        const englishLetter = await composer.letterText();
        await expect(composer.switchToLine()).toHaveText(/^\s*Switch to:\s*French\s*$/, {timeout: 30_000});
        await expect(composer.switchToLink('French')).toBeVisible();
        const dialog = await composer.pressSwitchTo('French');
        await expect(dialog).toContainText(
            'Are you sure you want to change to French to compose this email? Any changes you have made to the subject and body of the email will be lost.'
        );
        await expect(dialog.getByRole('button', {name: 'Switch to French', exact: true})).toBeVisible();
        await expect(dialog.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        await composer.confirmSwitch('French');
        await expect(composer.subjectInput()).not.toHaveValue(SUBJECT.declined, {timeout: 30_000});
        await expect(composer.subjectInput()).not.toHaveValue('');
        const frenchSubject = await composer.subjectInput().inputValue();
        const frenchLetter = await composer.letterText();
        expect(frenchLetter).not.toBe(englishLetter);
        expect(frenchLetter.length).toBeGreaterThan(20);
        await expect(composer.ccInput()).toBeVisible();
        await expect(composer.ccInput()).toHaveValue(mailOf(manager));
        await expect(composer.switchToLine()).toHaveText(/^\s*Switch to:\s*English\s*$/);

        // ── "Record Decision" ────────────────────────────────────────────
        // "Submission Declined"; the Author's mailbox holds the email under
        // the French subject the page showed, the Journal Manager's address
        // on its CC line (Rule 8; Fields; Side effects).
        await wizard.recordDecision('Submission Declined');
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(seeded.submissionId);
        const declineMail = await pkpMail.find({to: mailOf(author), subject: frenchSubject, contains: title});
        expect(declineMail.Subject).toBe(frenchSubject);
        expect(declineMail.From.Address).toBe(mailOf(editor));
        expect(ccOf(declineMail)).toEqual([mailOf(manager)]);

        // ── The contributor's mailbox ────────────────────────────────────
        // Nothing, the Author's email having arrived (Settings bullet 1).
        await pkpMail.expectNone({
            to: contributorEmail,
            afterControl: {to: mailOf(author), subject: frenchSubject, contains: title},
        });
        expect(await pkpMail.count({to: contributorEmail})).toBe(0);

        // ── Control ──────────────────────────────────────────────────────
        // On the seeded journal, whose forms have one language, the wizard
        // shows no "Switch to:" line under the templates, the templates
        // heading being there (Rule 8; Settings bullet 3).
        const seededSide = await workflowAs(asUser, EDITOR, JOURNAL);
        await seededSide.workflow.gotoEditorial(control.submissionId);
        await seededSide.frame.actionButton('Decline Submission').click();
        await seededSide.wizard.expectTitle('Decline Submission');
        await seededSide.wizard.awaitComposerLoaded();
        await seededSide.composer.expectTemplates(['Submission Declined (Pre-Review)']);
        await expect(seededSide.composer.switchToLine()).toHaveCount(0);
    });

    test('S10: "Request Payment" on a fee-charging journal', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s10', testInfo);
        const manager = `${tag}mg`;
        const editor = `${tag}ed`;
        const author = `${tag}au`;
        const contactEmail = `${tag}contact@mail.test`;
        const title = `Submission ${tag}`;
        // Given: a scratch journal with payments enabled and an "Article
        // Processing Charge" set by the Manager on screen (seed-facts); the
        // Editor assigned to a Submission-stage submission whose Author has
        // an account; a second such submission on the seeded journal, where
        // payments are off.
        await ojsApi.createContext({
            tag,
            context: {name: `Journal ${tag}`, contactName: 'Paula Contact', contactEmail},
            users: [
                user(manager, 'Mira', 'Manager', ['manager']),
                user(editor, 'Erin', 'Editor', ['editor']),
                user(author, 'Ava', 'Author', ['author']),
            ],
        });
        const seeded = await seedSubmission(ojsApi, tag, {
            context: tag,
            submitter: author,
            title,
            participants: [{username: editor, role: 'editor'}],
        });
        const control = await seedSubmission(ojsApi, `${tag}c`);
        expect(await pkpMail.count({to: mailOf(author)})).toBe(0);

        const managerPage = await (await asUser(manager)).newPage();
        const payments = new PaymentsSetupPage(managerPage, tag);
        await payments.enableManualPayments({instructions: `Manual payment instructions ${tag}`});
        await payments.setPublicationFee(100);

        // ── "Request Payment" ────────────────────────────────────────────
        // "Accept and Skip Review": the wizard headed "Accept and Skip
        // Review: Request Payment" with the rail "1 Request Payment", "2
        // Notify Authors", "3 Select Files"; the choice "Payment" offers
        // "Request publication fee (100 USD)", preselected, and "Waive"
        // (OJS1 🐞: not pressed) (Rules 2, 16; Fields).
        const {workflow, frame, wizard} = await workflowAs(asUser, editor, tag);
        await workflow.gotoEditorial(seeded.submissionId);
        await workflow.expectPageTitle('Submission');
        await frame.actionButton('Accept and Skip Review').click();
        await wizard.expectTitle('Accept and Skip Review: Request Payment');
        await wizard.expectSteps(['Request Payment', 'Notify Authors', 'Select Files']);
        await expect(wizard.stepHeading('Request Payment')).toBeVisible({timeout: 30_000});
        await expect(wizard.currentStep().getByRole('radio')).toHaveCount(2);
        await expect(wizard.paymentRadio('Request publication fee (100 USD)')).toBeChecked();
        await expect(wizard.paymentRadio('Waive')).toBeVisible();
        await expect(wizard.paymentRadio('Waive')).not.toBeChecked();

        // ── "Record Decision" ────────────────────────────────────────────
        // "Continue" twice and "Record Decision": the window "Skipped
        // Review" with its sentence (Rule 11).
        await wizard.continueStep();
        await wizard.expectTitle('Accept and Skip Review: Notify Authors');
        await wizard.continueStep();
        await wizard.expectTitle('Accept and Skip Review: Select Files');
        const done = await wizard.recordDecision('Skipped Review');
        await expect(done).toContainText(
            `The submission, ${title}, skipped the review stage and has been sent to the copyediting stage. The author has been notified, unless you chose to skip that email.`
        );
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(seeded.submissionId);
        await frame.expectStage('Copyediting');

        // ── The Author's side ────────────────────────────────────────────
        // The header's Tasks panel reads "The publication fee is due for
        // payment."; the mailbox holds "Payment Request Notification" from
        // the journal's principal contact and the copyediting subject from
        // the Editor (Rule 16; Side effects).
        const authorPage = await (await asUser(author)).newPage();
        await authorPage.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        const tasks = new TasksPanel(authorPage);
        await tasks.open();
        await expect(tasks.row('The publication fee is due for payment.').filter({hasText: title})).toHaveCount(1);
        await tasks.close();
        const paymentMail = await pkpMail.find({to: mailOf(author), subject: SUBJECT.paymentRequest});
        expect(paymentMail.From).toEqual({Name: 'Paula Contact', Address: contactEmail});
        const copyeditingMail = await pkpMail.find({to: mailOf(author), subject: SUBJECT.copyediting, contains: title});
        expect(copyeditingMail.From).toEqual({Name: 'Erin Editor', Address: mailOf(editor)});
        expect(await pkpMail.count({to: mailOf(author)})).toBe(2);

        // ── Control ──────────────────────────────────────────────────────
        // On the seeded journal "Accept and Skip Review" opens headed "Accept
        // and Skip Review: Notify Authors" with no "Request Payment" page
        // (Settings bullet 5).
        const seededSide = await workflowAs(asUser, EDITOR, JOURNAL);
        await seededSide.workflow.gotoEditorial(control.submissionId);
        await seededSide.frame.actionButton('Accept and Skip Review').click();
        await seededSide.wizard.expectTitle('Accept and Skip Review: Notify Authors');
        await seededSide.wizard.expectSteps(['Notify Authors', 'Select Files']);
        await expect(seededSide.wizard.stepItem('Request Payment')).toHaveCount(0);
    });

    test("S12: who gets the decline letter and who the copy, with a co-author's account disabled", async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s12', testInfo);
        const manager = `${tag}mg`;
        const ada = `${tag}ada`;
        const ben = `${tag}ben`;
        const cleo = `${tag}cleo`;
        const eve = `${tag}eve`;
        const fay = `${tag}fay`;
        const cleoSecondEmail = `${tag}second@mail.test`;
        const contextName = `Journal ${tag}`;
        const firstTitle = `First submission ${tag}`;
        const secondTitle = `Second submission ${tag}`;
        const FIRST_SUBJECT = 'First decline';
        const SECOND_SUBJECT = 'Second decline';
        // Given: a scratch journal with "Notify All Authors" at its
        // default, and two submissions at the Submission stage, both
        // submitted by Ada Alpha (on each Contributors list under their
        // account's address). The first has three more assigned Authors: Ben
        // Beta, listed, account disabled; Fay Phi, not listed, account
        // disabled; Cleo Gamma, enabled, listed under a second address. The
        // second has Eve Epsilon, enabled, listed under their account's
        // address. The listed co-authors are added on screen (footnote s1).
        await ojsApi.createContext({
            tag,
            context: {name: contextName},
            users: [
                user(manager, 'Mira', 'Manager', ['manager']),
                user(ada, 'Ada', 'Alpha', ['author']),
                {...user(ben, 'Ben', 'Beta', ['author']), disabled: true},
                user(cleo, 'Cleo', 'Gamma', ['author']),
                user(eve, 'Eve', 'Epsilon', ['author']),
                {...user(fay, 'Fay', 'Phi', ['author']), disabled: true},
            ],
        });
        const first = await seedSubmission(ojsApi, `${tag}f`, {
            context: tag,
            submitter: ada,
            title: firstTitle,
            participants: [
                {username: ben, role: 'author'},
                {username: cleo, role: 'author'},
                {username: fay, role: 'author'},
            ],
        });
        const second = await seedSubmission(ojsApi, `${tag}s`, {
            context: tag,
            submitter: ada,
            title: secondTitle,
            participants: [{username: eve, role: 'author'}],
        });

        const {page, workflow, frame, wizard, composer} = await workflowAs(asUser, manager, tag);
        for (const [submissionId, people] of [
            [
                first.submissionId,
                [
                    {given: 'Ben', family: 'Beta', email: mailOf(ben)},
                    {given: 'Cleo', family: 'Gamma', email: cleoSecondEmail},
                ],
            ],
            [second.submissionId, [{given: 'Eve', family: 'Epsilon', email: mailOf(eve)}]],
        ]) {
            await workflow.gotoEditorial(submissionId);
            await workflow.expectPageTitle('Submission');
            await addContributors(page, frame, people);
        }
        const openDecline = async (submissionId) => {
            await workflow.gotoEditorial(submissionId);
            await workflow.expectPageTitle('Submission');
            await frame.actionButton('Decline Submission').click();
            await wizard.expectTitle('Decline Submission');
            await wizard.awaitComposerLoaded();
            await expect(composer.subjectInput()).toHaveValue(SUBJECT.declined, {timeout: 30_000});
        };

        // ── "To" with two accounts disabled ──────────────────────────────
        // "Decline Submission" on the first submission: "To" holds Ada Alpha
        // and Cleo Gamma, in either order, and nobody else, so neither Ben
        // Beta nor Fay Phi (Rule 4).
        await openDecline(first.submissionId);
        await composer.expectRecipients(['Ada Alpha', 'Cleo Gamma']);

        // ── "Record Decision" ────────────────────────────────────────────
        // "First decline" typed over the prefilled subject; the window
        // "Submission Declined" (Rule 11).
        await composer.subjectInput().fill(FIRST_SUBJECT);
        await wizard.recordDecision('Submission Declined');

        // ── The letter ───────────────────────────────────────────────────
        // Ada Alpha's mailbox and that of Cleo Gamma's account address each
        // hold "First decline", the letter itself: addressed to the two of
        // them, opening with the greeting and not with the copy's sentence
        // (Side effects).
        for (const username of [ada, cleo]) {
            const letter = await pkpMail.find({to: mailOf(username), subject: FIRST_SUBJECT});
            const full = await pkpMail.fullMessage(letter.ID);
            expect(full.To.map((to) => to.Address).sort()).toEqual([mailOf(ada), mailOf(cleo)].sort());
            expect(flat(full.Text)).toMatch(/^Dear /);
            expect(copyOpening(full.Text)).toBeNull();
        }

        // ── The copy ─────────────────────────────────────────────────────
        // Ben Beta's mailbox and that of Cleo Gamma's second address each
        // hold "First decline" as a copy, whose opening names Ada Alpha and
        // Cleo Gamma and nobody else, then says why it came (Side effects;
        // Settings bullet 1). The next sentence, which calls both the
        // submitting author, is A14 🐞, not asserted.
        for (const address of [mailOf(ben), cleoSecondEmail]) {
            const copy = await pkpMail.find({to: address, subject: FIRST_SUBJECT});
            const full = await pkpMail.fullMessage(copy.ID);
            expect(copyOpening(full.Text)).toEqual({
                authors: ['Ada Alpha', 'Cleo Gamma'],
                context: contextName,
                title: firstTitle,
            });
            expect(flat(full.Text)).toContain(
                'You are receiving a copy of this notification because you are identified as an author of the submission.'
            );
            expect(await pkpMail.count({to: address})).toBe(1);
        }
        expect(await pkpMail.count({to: mailOf(cleo)})).toBe(1);

        // ── An account disabled while the page is open ───────────────────
        // "Decline Submission" on the second submission: "To" holds Ada
        // Alpha and Eve Epsilon; "Second decline" typed and the page left
        // open. In a second tab, Settings › Users & Roles, "Disable User" on
        // Eve Epsilon's row and "OK": the row shows the disabled mark. Back
        // in the first tab "To" still holds both; "Record Decision": the
        // window "Submission Declined" (Rules 4, 11).
        await openDecline(second.submissionId);
        await composer.expectRecipients(['Ada Alpha', 'Eve Epsilon']);
        await composer.subjectInput().fill(SECOND_SUBJECT);

        const usersTab = await page.context().newPage();
        const users = new UsersListPage(usersTab, tag);
        await users.goto();
        const eveRow = users.row(mailOf(eve));
        await expect(users.disabledIcon(eveRow)).toHaveCount(0);
        await users.chooseAction(eveRow, 'Disable User');
        const disable = new DisableUserWindow(usersTab, 'Disable Eve Epsilon');
        await disable.expectForm();
        await disable.ok();
        await expect(users.disabledIcon(eveRow)).toHaveCount(1, {timeout: 30_000});

        await page.bringToFront();
        await composer.expectRecipients(['Ada Alpha', 'Eve Epsilon']);
        await expect(composer.subjectInput()).toHaveValue(SECOND_SUBJECT);
        await wizard.recordDecision('Submission Declined');

        // ── The mailboxes after the second decline ───────────────────────
        // Ada Alpha's holds "Second decline", the letter itself, addressed
        // to Ada alone; Eve Epsilon's holds it once, as the copy, whose
        // opening names Ada Alpha alone (Rule 4; Side effects).
        const secondLetter = await pkpMail.find({to: mailOf(ada), subject: SECOND_SUBJECT});
        const secondLetterFull = await pkpMail.fullMessage(secondLetter.ID);
        expect(secondLetterFull.To.map((to) => to.Address)).toEqual([mailOf(ada)]);
        expect(flat(secondLetterFull.Text)).toMatch(/^Dear /);
        expect(copyOpening(secondLetterFull.Text)).toBeNull();
        const secondCopy = await pkpMail.find({to: mailOf(eve), subject: SECOND_SUBJECT});
        const secondCopyFull = await pkpMail.fullMessage(secondCopy.ID);
        expect(copyOpening(secondCopyFull.Text)).toEqual({
            authors: ['Ada Alpha'],
            context: contextName,
            title: secondTitle,
        });
        expect(await pkpMail.count({to: mailOf(eve)})).toBe(1);

        // ── Control ──────────────────────────────────────────────────────
        // Both declines' last emails, the copies, have arrived (read above):
        // Fay Phi's mailbox holds nothing, and Ada Alpha's each letter once
        // and no other message, so no copy (Side effects).
        await pkpMail.expectNone({to: mailOf(fay), afterControl: {to: cleoSecondEmail, subject: FIRST_SUBJECT}});
        expect(await pkpMail.count({to: mailOf(ada), subject: FIRST_SUBJECT})).toBe(1);
        expect(await pkpMail.count({to: mailOf(ada), subject: SECOND_SUBJECT})).toBe(1);
        expect(await pkpMail.count({to: mailOf(ada)})).toBe(2);
    });
});
