// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U32-copyediting-stage.spec.js
 *
 * Copyediting stage — the OJS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on OJS (the eight common scenarios; 9 is OMP-only,
 * 10 OPS-only).
 * Spec: lines/stable-3_5_0/docs/specs/U32-copyediting-stage.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out):
 * - 🐞 A6, A7, A14, A15, A16, A17.
 * - ❓ A1, A8, A10.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only (A1, A7). Every test seeds its own submissions with a unique
 * tag (M5). S3, S6 and S7 run on a scratch journal with throwaway accounts,
 * because each reads a mailbox and Mailpit is shared (A8); S4 does too,
 * because it reads "Removed file.", a notice the server keeps for the
 * account until any page of it fetches it (patterns.md parallel lesson 2).
 * A scratch journal assigns nobody, so its editor comes from
 * `participants[]`; S1, S2, S5 and S8 run on the seeded journal with
 * `editor.diana` assigned the same way. A submission that reads the notice
 * on arrival reaches Copyediting through `accept` from a review round
 * (register A6). Seeded submissions carry no Copyediting files: the lists'
 * own "Upload/Select Files" › "Upload File" provides them. Every absence is
 * read settled (the exact list of headings, the exact list of buttons, a
 * bounded mail read) and paired with a positive control taken the same way
 * (M4, M6). Waits are web-first or on the answer of the request a press
 * sends (A5).
 */
const {test, expect} = require('../support/fixtures.js');
const {TasksPanel, expectToastDuring} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {PagePrompts, flat} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {
    WorkflowPage: ReviewWorkflowPage,
    DecisionPage,
    FIXTURE_PDF_NAME,
    uploadViaWizard,
    uploadWizardSteps,
    uploadReviewFiles,
    assignParticipant,
    inMemoryFile,
} = require('../pages/ReviewStagePages.js');
const {
    CopyeditingStagePage,
    SelectFilesWindow,
    uploadIntoList,
    continueToSelectFiles,
    stepItems,
    breadcrumb,
    recordDecision,
    leaveCompletion,
    NOTICE_ASSIGN,
    NOTICE_AWAITING,
    DRAFT_FILES,
    COPYEDITED_FILES,
    DISCUSSIONS,
    DRAFT_DESCRIPTION,
    COPYEDITED_DESCRIPTION,
    SEND_TO_PRODUCTION,
    CANCEL_COPYEDITING,
    DELETE_QUESTION,
    NOT_INITIATED,
    IN_PRODUCTION,
} = require('../pages/CopyeditingStagePages.js');

const JOURNAL = 'publicknowledge';
const EDITOR = 'editor.diana';
const PANELS = [DRAFT_FILES, DISCUSSIONS, COPYEDITED_FILES, 'Participants'];
const BOTH_BUTTONS = [SEND_TO_PRODUCTION, CANCEL_COPYEDITING];
const RECOMMENDATIONS = ['Recommend Revisions', 'Recommend Accept', 'Recommend Decline'];
const WIZARD_STEPS = ['1. Upload File', '2. Review Details', '3. Confirm'];
const REQUEST_COPYEDIT = 'Request Copyedit';
const PRODUCTION_READY = 'Production Ready Files';
/** The scratch journals' "Journal initials", which the "Request Copyedit" subject ends on. */
const ABBREVIATION = 'U32J';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u32${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway or roster account's address (users.md: `<username>@mail.test`). */
const mailOf = (person) => `${person.username}@mail.test`;

/** The subject of the "Request Copyedit" email, and the name of the discussion it opens. */
const requestSubject = (submissionId) => `Submission ${submissionId} is ready to be copyedited for ${ABBREVIATION}`;

/** The completion messages of the two decisions. */
const sentToProduction = (title) =>
    `The submission, ${title}, was sent to the production stage. The author has been notified, unless you chose to skip that email.`;
const sentBack = (title) =>
    `The submission, ${title}, was sent back from the copyediting stage. The author has been notified, unless you chose to skip that email.`;

/**
 * Seed a submission at Copyediting (footnote s), accepted from its Round 1
 * unless `decisions` says otherwise. On the seeded journal the round holds a
 * completed review by `reviewer.julia`; on a scratch journal none, unless
 * the caller names one.
 */
async function seedAtCopyediting(ojsApi, tag, {
    context = JOURNAL,
    submitter = 'author.alex',
    title = `Submission ${tag}`,
    participants = [{username: EDITOR, role: 'editor'}],
    reviewers = context === JOURNAL ? [{username: 'reviewer.julia', status: 'completed'}] : [],
    decisions = ['sendExternalReview', 'accept'],
    ...extra
} = {}) {
    const reviewed = decisions.includes('sendExternalReview');
    return await ojsApi.createSubmission({
        tag,
        context,
        submitter,
        title,
        decisions,
        ...(reviewed ? {reviewRounds: [{reviewers}]} : {}),
        participants,
        ...extra,
    });
}

/**
 * A scratch journal with throwaway accounts, `{key: [givenName, familyName,
 * role]}`; returns them by key with `username` and `name`. The username
 * carries the tag, so every address is this test's alone.
 */
async function seedJournal(ojsApi, tag, accounts) {
    const people = {};
    for (const [key, [givenName, familyName, role]] of Object.entries(accounts)) {
        people[key] = {username: `${key}${tag}`, givenName, familyName, roles: [role], name: `${givenName} ${familyName}`};
    }
    await ojsApi.createContext({
        tag,
        context: {name: `Journal ${tag}`, acronym: ABBREVIATION},
        users: Object.values(people).map(({username, givenName, familyName, roles}) => ({username, givenName, familyName, roles})),
    });
    return people;
}

const ERIN = ['Erin', 'Editor', 'editor'];
const CLEO = ['Cleo', 'Copyeditor', 'copyeditor'];
const CYRUS = ['Cyrus', 'Copyeditor', 'copyeditor'];
const AVA = ['Ava', 'Author', 'author'];
const PETRA = ['Petra', 'Producer', 'productionEditor'];
const RHEA = ['Rhea', 'Reviewer', 'externalReviewer'];

// No default `user` at describe level: every actor is opened through
// `asUser`. The two strand each other on the same worker server
// (patterns.md "Fixture selection").
test.describe('copyediting stage', () => {
    test('S1: open a submission at Copyediting', {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        // The Editor assigned, a Section Editor limited to recommendations
        // assigned before the acceptance, and manager.maya left unassigned.
        const {submissionId} = await seedAtCopyediting(ojsApi, tag, {
            participants: [
                {username: EDITOR, role: 'editor'},
                {username: 'sectioneditor.omar', role: 'sectionEditor', recommendOnly: true},
            ],
        });

        const page = await (await asUser(EDITOR)).newPage();
        const stage = new CopyeditingStagePage(page, JOURNAL);
        await stage.gotoEditorial(submissionId);

        // The stage: bubble, then top to bottom the notice, the two lists
        // around the discussions panel, and Participants on the right.
        await stage.frame.expectStage('Copyediting');
        await stage.expectPanels(['Notification', ...PANELS]);
        await stage.expectNotice(NOTICE_ASSIGN);
        await expect(stage.panelDescription(DRAFT_FILES)).toHaveText(DRAFT_DESCRIPTION);
        await expect(stage.panelDescription(COPYEDITED_FILES)).toHaveText(COPYEDITED_DESCRIPTION);
        await expect(stage.noItems(DRAFT_FILES)).toBeVisible();
        await expect(stage.noItems(COPYEDITED_FILES)).toBeVisible();

        // The decision buttons: "Send To Production" highlighted, then
        // "Cancel Copyediting" in red, "Participants" below them; no
        // "Schedule For Publication" (the exact list says so).
        await stage.expectDecisionButtons(BOTH_BUTTONS);
        await stage.expectHighlighted(SEND_TO_PRODUCTION);
        await stage.expectNotRed(SEND_TO_PRODUCTION);
        await stage.expectRed(CANCEL_COPYEDITING);
        await stage.expectNotHighlighted(CANCEL_COPYEDITING);
        await stage.expectButtonsAboveParticipants(BOTH_BUTTONS);
        await expect(stage.frame.dialog().getByRole('button', {name: 'Schedule For Publication'})).toHaveCount(0);

        // Control: no status box above "Draft Files"; the notice takes that
        // slot (read above, the same screen).
        await stage.expectNoStatusBox();

        // The Journal Manager not assigned: the same four panels and both
        // buttons, and no notice.
        const managerPage = await (await asUser('manager.maya')).newPage();
        const managerStage = new CopyeditingStagePage(managerPage, JOURNAL);
        await managerStage.gotoEditorial(submissionId);
        await managerStage.expectPanels(PANELS);
        await managerStage.expectDecisionButtons(BOTH_BUTTONS);
        // The same read finds both buttons here and nothing below.
        const buttonOf = (view, label) => view.frame.dialog().getByRole('button', {name: label, exact: true});
        for (const label of BOTH_BUTTONS) {
            await expect(buttonOf(managerStage, label)).toBeVisible();
        }

        // The recommending Section Editor: the same four panels under the
        // Editor's notice, "Assign" on Participants, and neither a decision
        // button nor a recommendation control (the empty list against the
        // manager's two, read the same way).
        const omarPage = await (await asUser('sectioneditor.omar')).newPage();
        const omarStage = new CopyeditingStagePage(omarPage, JOURNAL);
        await omarStage.gotoEditorial(submissionId);
        await omarStage.expectPanels(['Notification', ...PANELS]);
        await omarStage.expectNotice(NOTICE_ASSIGN);
        await expect(omarStage.frame.participantsAssignButton()).toBeVisible();
        await omarStage.expectDecisionButtons([]);
        for (const label of [...BOTH_BUTTONS, ...RECOMMENDATIONS]) {
            await expect(buttonOf(omarStage, label)).toHaveCount(0);
        }

        // The Section Editor assigned after the acceptance, through "Assign"
        // with the message box left empty: the same four panels, no notice.
        await assignParticipant(page, {
            group: 'Section editor',
            name: 'Ravi Section Editor',
            searchName: 'Ravi',
        });
        await expect(stage.participants.row('Ravi Section Editor')).toHaveCount(1, {timeout: 30_000});
        const raviPage = await (await asUser('sectioneditor.ravi')).newPage();
        const raviStage = new CopyeditingStagePage(raviPage, JOURNAL);
        await raviStage.gotoEditorial(submissionId);
        await raviStage.expectPanels(PANELS);
    });

    test('S2: accept a submission with its revision', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const reviewFile = inMemoryFile(`${tag}review.txt`);
        const revision = inMemoryFile(`${tag}revision.txt`);
        // In review, the round holding a completed review; the files come
        // through the round's own panels (footnote s).
        const {submissionId} = await seedAtCopyediting(ojsApi, tag, {decisions: ['sendExternalReview']});

        const page = await (await asUser(EDITOR)).newPage();
        const review = new ReviewWorkflowPage(page, JOURNAL);
        await review.gotoEditorial(submissionId);
        await review.expectPageTitle('Review (Round 1)');
        await uploadReviewFiles(page, review, [reviewFile]);
        await review.panel('Revisions Uploaded').getByRole('button', {name: 'Upload', exact: true}).click();
        await uploadViaWizard(page, {file: revision});
        await expect(review.panelRow('Revisions Uploaded', revision.name)).toBeVisible();

        // "Accept Submission": the "Select Files" page offers the revision
        // under "Revisions" and not the file in "Files for Review".
        await review.decisionButton('Accept Submission').click();
        const decision = new DecisionPage(page);
        await decision.expectOpen('Accept Submission');
        // "Notify Authors", then "Notify Reviewers" (a review was completed
        // on the round), then "Select Files".
        await continueToSelectFiles(page, decision);
        await expect(page.getByRole('heading', {name: 'Revisions', exact: true})).toBeVisible();
        await expect(decision.promoteFileCheckbox(revision.name)).toHaveCount(1);
        await expect(decision.promoteFileCheckbox(reviewFile.name)).toHaveCount(0);
        await decision.promoteFileCheckbox(revision.name).check();
        await decision.record();

        // The stage bubble reads "Copyediting" and "Draft Files" lists the
        // revision with its number, name, date and type.
        const stage = new CopyeditingStagePage(page, JOURNAL);
        await stage.frame.expectStage('Copyediting');
        await stage.frame.selectStage('Copyediting');
        const row = await stage.expectFileRow(DRAFT_FILES, revision.name);

        // The notice above "Draft Files".
        await stage.expectPanels(['Notification', ...PANELS]);
        await stage.expectNotice(NOTICE_ASSIGN);

        // The file's name downloads the file.
        const downloaded = await stage.downloadFile(row);
        expect(downloaded).toBe(revision.name);

        // Control: the file in "Files for Review" is not listed in "Draft
        // Files" (the revision's row above is the positive read of the list).
        await expect(stage.fileRows(DRAFT_FILES)).toHaveCount(1);
        await expect(stage.fileRow(DRAFT_FILES, reviewFile.name)).toHaveCount(0);
    });

    test('S3: assign a Copyeditor with "Request Copyedit"', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const title = `Reviewed ${tag}`;
        const p = await seedJournal(ojsApi, tag, {ed: ERIN, ca: CLEO, cb: CYRUS, au: AVA});
        const {submissionId} = await seedAtCopyediting(ojsApi, tag, {
            context: tag,
            submitter: p.au.username,
            title,
            participants: [{username: p.ed.username, role: 'editor'}],
        });
        // Accepted without review, the first Copyeditor assigned already.
        const {submissionId: skippedId} = await seedAtCopyediting(ojsApi, `${tag}b`, {
            context: tag,
            submitter: p.au.username,
            title: `Skipped ${tag}`,
            decisions: ['skipExternalReview'],
            participants: [
                {username: p.ed.username, role: 'editor'},
                {username: p.ca.username, role: 'copyeditor'},
            ],
        });
        const subject = requestSubject(submissionId);

        const editorPage = await (await asUser(p.ed.username)).newPage();
        const stage = new CopyeditingStagePage(editorPage, tag);
        await stage.gotoEditorial(submissionId);
        await stage.expectNotice(NOTICE_ASSIGN);

        // The control's assignment first, so that its silence is bounded by
        // the first Copyeditor's email arriving afterwards: the second
        // Copyeditor, no predefined message, the message box left empty.
        await assignParticipant(editorPage, {group: 'Copyeditor', name: p.cb.name, searchName: p.cb.givenName});
        await expect(stage.participants.row(p.cb.name)).toHaveCount(1, {timeout: 30_000});
        await stage.reland();
        await stage.expectNotice(NOTICE_ASSIGN);
        await stage.discussions.expectOpen();
        await stage.discussions.expectEmpty();

        // "Assign" with "Request Copyedit": the notice reads "Awaiting
        // Copyedits." on the same page.
        await assignParticipant(editorPage, {
            group: 'Copyeditor',
            name: p.ca.name,
            searchName: p.ca.givenName,
            template: REQUEST_COPYEDIT,
        });
        await stage.expectNotice(NOTICE_AWAITING);

        // Loaded again, the panel lists the discussion under the email's
        // subject, with the Editor under "From".
        await stage.discussions.reload();
        await stage.discussions.expectNames([subject]);
        await stage.discussions.expectRow(subject, {from: p.ed.username});

        // The Copyeditor's mailbox: from the assigning editor, with that
        // subject; the greeting, the opening line above the submission's
        // link, the steps, and the line that lets them reply at the end.
        const message = await pkpMail.find({to: mailOf(p.ca), subject});
        expect(message.Subject).toBe(subject);
        expect(message.From.Address).toBe(mailOf(p.ed));
        const full = await pkpMail.fullMessage(message.ID);
        const text = flat(full.Text);
        const parts = [
            `Dear ${p.ca.name},`,
            'A new submission is ready to be copyedited:',
            `${submissionId} — "${title}"`,
            'Please follow these steps to complete this task:',
            'Click on the Submission URL below.',
            'Open any files available under Draft Files',
            'Reply to this comment at',
        ];
        const places = parts.map((part) => text.indexOf(part));
        expect(places, `the email's parts, in this order, in: ${text}`).not.toContain(-1);
        expect(places).toEqual([...places].sort((a, b) => a - b));
        expect(
            pkpMail.extractLink(full.HTML, new RegExp(`^${submissionId} (—|&mdash;) ("|&quot;)${title}("|&quot;)$`))
        ).toContain(`workflowSubmissionId=${submissionId}`);

        // The Copyeditor's Tasks panel: the discussion's row and the task.
        const copyeditorPage = await (await asUser(p.ca.username)).newPage();
        const tasks = new TasksPanel(copyeditorPage);
        const discussionRows = tasks.row(`${p.ed.name} started a discussion: ${subject}: `);
        const taskRows = tasks.row(`You have been asked to review copyedits for "${title}".`);
        const openTasks = async () => {
            await copyeditorPage.goto(`/index.php/${tag}/dashboard/editorial`);
            await tasks.open();
            await tasks.expectSettled();
        };
        await openTasks();
        await expect(discussionRows).toHaveCount(1);
        await expect(taskRows).toHaveCount(1);
        await expect(tasks.rows()).toHaveCount(2);

        // The request sent again, through "Notify": a second discussion
        // under the same name, its row, and still one task.
        await stage.notify(p.ca.name, REQUEST_COPYEDIT);
        await stage.discussions.reload();
        await stage.discussions.expectNames([subject, subject]);
        await openTasks();
        await expect(discussionRows).toHaveCount(2);
        await expect(taskRows).toHaveCount(1);
        await expect(tasks.rows()).toHaveCount(3);

        // One of the two discussions deleted: its row goes, the task stays.
        const question = await stage.discussions.pressDelete(subject, {index: 0});
        await question.ok('delete-query');
        await stage.discussions.reload();
        await stage.discussions.expectNames([subject]);
        await openTasks();
        await expect(discussionRows).toHaveCount(1);
        await expect(taskRows).toHaveCount(1);
        await expect(tasks.rows()).toHaveCount(2);

        // "Delete" on the task: it goes, the discussion's row stays.
        await tasks.box(taskRows).check();
        await tasks.act('Delete');
        await expect(taskRows).toHaveCount(0);
        await expect(discussionRows).toHaveCount(1);

        // A submission accepted without review (its notice on arrival is
        // register A6's): a discussion brings "Awaiting Copyedits." the next
        // time the workflow opens, its deletion "Assign a copyeditor…".
        const QUESTION = 'Copyediting question';
        await stage.gotoEditorial(skippedId);
        await stage.discussions.expectOpen();
        await stage.discussions.expectEmpty();
        await stage.discussions.addDiscussion({subject: QUESTION, message: 'Is Table 2 final?', tick: [p.ca.name]});
        await stage.gotoEditorial(skippedId);
        await stage.discussions.expectOpen();
        await stage.discussions.expectNames([QUESTION]);
        await stage.expectNotice(NOTICE_AWAITING);
        const last = await stage.discussions.pressDelete(QUESTION);
        await last.ok('delete-query');
        await stage.gotoEditorial(skippedId);
        await stage.discussions.expectOpen();
        await stage.discussions.expectEmpty();
        await stage.expectNotice(NOTICE_ASSIGN);

        // Control: the second Copyeditor, assigned without a message,
        // received nothing, bounded by the first's email taken the same way.
        await pkpMail.expectNone({
            to: mailOf(p.cb),
            afterControl: {to: mailOf(p.ca), subject},
        });
    });

    test('S4: the Copyeditor uploads the copyedited file', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const file = inMemoryFile(`${tag}copyedited.txt`);
        // On a scratch journal: "Removed file." is read as an account no
        // other test signs in as (the file's header).
        const p = await seedJournal(ojsApi, tag, {ed: ERIN, ca: CLEO, au: AVA});
        const {submissionId} = await seedAtCopyediting(ojsApi, tag, {
            context: tag,
            submitter: p.au.username,
            participants: [
                {username: p.ed.username, role: 'editor'},
                {username: p.ca.username, role: 'copyeditor'},
            ],
        });

        // The Editor's notice before the upload: the Copyeditor's assignment
        // opened no discussion. Both buttons are offered (the control for
        // the Copyeditor's absences).
        const editorPage = await (await asUser(p.ed.username)).newPage();
        const editorStage = new CopyeditingStagePage(editorPage, tag);
        await editorStage.gotoEditorial(submissionId);
        await expect(editorStage.participants.row(p.ca.name)).toHaveCount(1);
        await editorStage.expectPanels(['Notification', ...PANELS]);
        await editorStage.expectNotice(NOTICE_ASSIGN);
        await editorStage.expectDecisionButtons(BOTH_BUTTONS);

        // "Notify" on the Copyeditor: "Awaiting Copyedits." on the same page.
        await editorStage.notify(p.ca.name, REQUEST_COPYEDIT);
        await editorStage.expectNotice(NOTICE_AWAITING);

        // The Copyeditor's screen: the four panels, "Upload/Select Files"
        // above each list, no notice and no decision button.
        const copyeditorPage = await (await asUser(p.ca.username)).newPage();
        const stage = new CopyeditingStagePage(copyeditorPage, tag);
        await stage.gotoEditorial(submissionId);
        await stage.expectPanels(PANELS);
        await expect(stage.uploadSelectButton(DRAFT_FILES)).toBeVisible();
        await expect(stage.uploadSelectButton(COPYEDITED_FILES)).toBeVisible();
        await expect(stage.uploadSelectButtons()).toHaveCount(2);
        await stage.expectDecisionButtons([]);

        // "Upload/Select Files" on "Copyedited Files": the window, the
        // wizard "Upload Copyedited File" with its three steps, "Complete"
        // (pressed by `finishUpload`); the new row's box left clear, "OK".
        const win = await new SelectFilesWindow(copyeditorPage).openFrom(stage, COPYEDITED_FILES);
        await expect(win.title()).toHaveText('Upload/Select Files');
        const wizard = await win.openUploadWizard();
        await expect(wizard.getByRole('heading', {level: 1})).toHaveText('Upload Copyedited File');
        await expect(uploadWizardSteps(wizard)).toHaveText(WIZARD_STEPS);
        await win.finishUpload(file);
        await win.ok();
        await stage.reland();
        await stage.expectFileRow(COPYEDITED_FILES, file.name);

        // The Editor's screen after the upload: no notice box, both buttons.
        await editorStage.gotoEditorial(submissionId);
        await expect(editorStage.fileRow(COPYEDITED_FILES, file.name)).toBeVisible();
        await editorStage.expectPanels(PANELS);
        await editorStage.expectDecisionButtons(BOTH_BUTTONS);

        // Control: the Copyeditor's screen offers neither after the upload.
        await stage.expectPanels(PANELS);
        await stage.expectDecisionButtons([]);

        // "Delete" in the file's row menu: the question, then "OK" removes
        // the row and "Removed file." shows (what the Editor's notice does
        // next is A7's).
        const dialog = await stage.openDelete(stage.fileRow(COPYEDITED_FILES, file.name));
        await expect(dialog).toContainText(DELETE_QUESTION);
        await expect(dialog.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        await expectToastDuring(copyeditorPage, 'Removed file.', () => stage.confirmDelete());
        await stage.reland();
        await expect(stage.noItems(COPYEDITED_FILES)).toBeVisible();
        await expect(stage.fileRow(COPYEDITED_FILES, file.name)).toHaveCount(0);
    });

    test('S5: the "Upload/Select Files" window on "Draft Files"', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const copyedited = inMemoryFile(`${tag}copyedited.txt`);
        const attached = inMemoryFile(`${tag}attached.txt`);
        const uploaded = inMemoryFile(`${tag}draft.txt`);
        const second = inMemoryFile(`${tag}second.txt`);
        const submissionFile = FIXTURE_PDF_NAME;
        // One file on the Submission stage; a Copyeditor to open the
        // discussion with.
        const {submissionId} = await seedAtCopyediting(ojsApi, tag, {
            participants: [
                {username: EDITOR, role: 'editor'},
                {username: 'copyeditor.sam', role: 'copyeditor'},
            ],
            files: [{file: submissionFile}],
        });

        const page = await (await asUser(EDITOR)).newPage();
        // The browser's own questions, for "closes without a question".
        const prompts = new PagePrompts(page);
        const stage = new CopyeditingStagePage(page, JOURNAL);
        await stage.gotoEditorial(submissionId);
        await uploadIntoList(stage, COPYEDITED_FILES, copyedited);
        await stage.discussions.expectOpen();
        const discussion = await stage.discussions.openAdd();
        await discussion.subject().fill('Table 2');
        await discussion.message.type('The table is attached.');
        await discussion.tick('Sam Copyeditor');
        await discussion.files.upload(attached, attached.name);
        await discussion.okExpectSaved();

        // The submission file's number, for the "No" comparison below.
        await stage.reland();
        await stage.frame.selectStage('Submission');
        const review = new ReviewWorkflowPage(page, JOURNAL);
        const sourceRow = review.panelRow('Submission Files', submissionFile);
        await expect(sourceRow).toBeVisible({timeout: 30_000});
        const sourceNumber = await stage.rowNumber(sourceRow);
        expect(sourceNumber).toMatch(/^\d+$/);

        // The window: one group, "Copyediting", with the copyedited file and
        // the discussion's, each box clear; the submission file not listed.
        await stage.gotoEditorial(submissionId);
        await expect(stage.noItems(DRAFT_FILES)).toBeVisible();
        const win = await new SelectFilesWindow(page).openFrom(stage, DRAFT_FILES);
        await expect(win.title()).toHaveText('Upload/Select Files');
        await expect(win.dialog().getByRole('columnheader', {name: 'Select', exact: true})).toBeVisible();
        await expect(win.checkbox(copyedited.name)).not.toBeChecked();
        await expect(win.checkbox(attached.name)).not.toBeChecked();
        await expect(win.categoryRows()).toHaveText([/^\s*Copyediting\s*$/]);
        await expect(win.rows()).toHaveCount(3);
        await expect(win.fileRow(submissionFile)).toHaveCount(0);

        // "Show files from all accessible workflow stages.": the files
        // regroup, and the submission file sits under "Submission".
        await win.showAllStages();
        await expect(win.fileRow(submissionFile)).toBeVisible();
        await expect(win.categoryRows()).toHaveText(
            ['Submission', 'Review', 'Copyediting', 'Production'].map((group) => new RegExp(`^\\s*${group}\\s*$`))
        );
        const texts = await win.rowTexts();
        const place = (name) => texts.findIndex((t) => t.includes(name));
        expect(place(submissionFile)).toBeGreaterThan(texts.indexOf('Submission'));
        expect(place(submissionFile)).toBeLessThan(texts.indexOf('Review'));
        expect(place(copyedited.name)).toBeGreaterThan(texts.indexOf('Copyediting'));
        expect(place(copyedited.name)).toBeLessThan(texts.indexOf('Production'));

        // Tick it and "OK": "Draft Files" lists it as a new row with a
        // different "No"; the Submission stage still lists the source.
        await win.tick(submissionFile);
        await win.ok();
        await stage.reland();
        const copyRow = await stage.expectFileRow(DRAFT_FILES, submissionFile);
        expect(await stage.rowNumber(copyRow)).not.toBe(sourceNumber);
        await expect(stage.fileRows(DRAFT_FILES)).toHaveCount(1);
        await stage.frame.selectStage('Submission');
        await expect(sourceRow).toBeVisible({timeout: 30_000});
        expect(await stage.rowNumber(sourceRow)).toBe(sourceNumber);

        // "Upload File" from the window: the wizard "Upload File" with its
        // three steps and "Complete"; ticked and saved, the file is listed.
        await stage.frame.selectStage('Copyediting');
        const again = await new SelectFilesWindow(page).openFrom(stage, DRAFT_FILES);
        const wizard = await again.openUploadWizard();
        await expect(wizard.getByRole('heading', {level: 1})).toHaveText('Upload File');
        await expect(uploadWizardSteps(wizard)).toHaveText(WIZARD_STEPS);
        await again.finishUpload(uploaded);
        await again.tick(uploaded.name);
        await again.ok();
        await stage.reland();
        await stage.expectFileRow(DRAFT_FILES, uploaded.name);
        await expect(stage.fileRows(DRAFT_FILES)).toHaveCount(2);

        // The box of a file ticked and saved opens ticked, the copyedited
        // file's still clear.
        const third = await new SelectFilesWindow(page).openFrom(stage, DRAFT_FILES);
        await expect(third.checkbox(uploaded.name)).toBeChecked();
        await expect(third.checkbox(copyedited.name)).not.toBeChecked();

        // The window left by "Cancel" after an upload: no question of the
        // page's or of the browser's, and the file is listed as well.
        const asked = prompts.count();
        const expectNoQuestion = async () => {
            await expect(
                page.getByRole('dialog').filter({hasNot: page.locator('[data-cy="sidemodal-header"]')}).filter({visible: true})
            ).toHaveCount(0);
            expect(prompts.count(), 'questions the browser asked').toBe(asked);
        };
        await third.uploadFile(second);
        await third.cancel();
        await expectNoQuestion();
        await stage.reland();
        await stage.expectFileRow(DRAFT_FILES, second.name);
        await expect(stage.fileRows(DRAFT_FILES)).toHaveCount(3);

        // Control: tick the copyedited file and "Cancel": no question, and
        // "Draft Files" lists the same rows.
        const last = await new SelectFilesWindow(page).openFrom(stage, DRAFT_FILES);
        await last.tick(copyedited.name);
        await last.cancel();
        await expectNoQuestion();
        await stage.reland();
        await expect(stage.fileRows(DRAFT_FILES)).toHaveCount(3);
        for (const name of [submissionFile, uploaded.name, second.name]) {
            await expect(stage.fileRow(DRAFT_FILES, name)).toHaveCount(1);
        }
        await expect(stage.fileRow(DRAFT_FILES, copyedited.name)).toHaveCount(0);
    });

    test('S6: "Send To Production"', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s6', testInfo);
        const title = `First ${tag}`;
        const orphanTitle = `Second ${tag}`;
        const draft = inMemoryFile(`${tag}draft.txt`);
        const copyedited = inMemoryFile(`${tag}copyedited.txt`);
        const p = await seedJournal(ojsApi, tag, {ed: ERIN, pe: PETRA, au: AVA});
        const seedMine = (submissionTag, submissionTitle) =>
            seedAtCopyediting(ojsApi, submissionTag, {
                context: tag,
                submitter: p.au.username,
                title: submissionTitle,
                participants: [{username: p.ed.username, role: 'editor'}],
            });
        const {submissionId} = await seedMine(tag, title);
        const {submissionId: orphanId} = await seedMine(`${tag}b`, orphanTitle);

        const editorPage = await (await asUser(p.ed.username)).newPage();
        const stage = new CopyeditingStagePage(editorPage, tag);

        // The second submission's Given: nobody on "Participants" as Author
        // (the submitter is always assigned, so they are taken off here).
        await stage.gotoEditorial(orphanId);
        await expect(stage.participants.row(p.au.name)).toHaveCount(1, {timeout: 30_000});
        await stage.removeParticipant(p.au.name);

        await stage.gotoEditorial(submissionId);
        await uploadIntoList(stage, DRAFT_FILES, draft);
        await uploadIntoList(stage, COPYEDITED_FILES, copyedited);

        // Control first: both buttons offered and no status box while the
        // submission is active here (the panels alone: a copyedited file is
        // present, so the notice box is gone too, Rule 3c).
        await expect(stage.participants.row(p.au.name)).toHaveCount(1, {timeout: 30_000});
        await stage.expectDecisionButtons(BOTH_BUTTONS);
        await stage.expectPanels(PANELS);
        await stage.expectNoStatusBox();

        // The wizard: "Notify Authors" to the authors, then "Select Files"
        // with the copyedited file ticked and the draft file not.
        const decision = await stage.openDecision(SEND_TO_PRODUCTION);
        await expect(stepItems(editorPage)).toHaveText([/Notify Authors/, /Select Files/]);
        await expect(editorPage.getByRole('heading', {name: 'Notify Authors', exact: true, level: 2})).toBeVisible();
        await expect(editorPage.locator('main')).toContainText(`To: ${p.au.name}`);
        // The two reads that say "no email" for the submission with no Author.
        await expect(editorPage.locator('.composer')).toHaveCount(1);
        await expect(editorPage.locator('main').getByText('Notify Authors').first()).toBeVisible();
        await decision.continueStep();
        await expect(editorPage.getByRole('heading', {name: 'Select Files', exact: true, level: 2})).toBeVisible();
        await expect(editorPage.getByText('Select files that should be sent to the production stage.')).toBeVisible();
        await expect(decision.promoteFileCheckbox(copyedited.name)).toBeChecked();
        await expect(decision.promoteFileCheckbox(draft.name)).not.toBeChecked();

        const done = await recordDecision(editorPage, 'Sent to Production');
        await expect(done).toContainText(sentToProduction(title));
        await leaveCompletion(editorPage, done);
        await stage.frame.expectStage('Production');

        // "Production Ready Files" holds the copyedited file and not the
        // draft file.
        await stage.frame.expectStageHeading('Production');
        await expect(stage.fileRow(PRODUCTION_READY, copyedited.name)).toBeVisible({timeout: 30_000});
        await expect(stage.fileRows(PRODUCTION_READY)).toHaveCount(1);
        await expect(stage.fileRow(PRODUCTION_READY, draft.name)).toHaveCount(0);

        // The "Copyediting" entry after the move: the two lists around
        // "Copyediting Discussions" under the status box, no notice (the
        // exact list of headings) and neither button.
        const expectMovedOn = async () => {
            await stage.frame.expectStatusAbovePanel(IN_PRODUCTION, DRAFT_FILES);
            await stage.expectPanels(['Status', ...PANELS]);
            await expect(stage.fileRow(DRAFT_FILES, draft.name)).toBeVisible();
            await expect(stage.fileRow(COPYEDITED_FILES, copyedited.name)).toBeVisible();
            await stage.expectDecisionButtons([]);
        };
        await stage.frame.selectStage('Copyediting');
        await expectMovedOn();

        // What the entry still offers: "Upload/Select Files" above each
        // list, the row menu on each file, "Add discussion" on the panel.
        await expect(stage.uploadSelectButton(DRAFT_FILES)).toBeVisible();
        await expect(stage.uploadSelectButton(COPYEDITED_FILES)).toBeVisible();
        await expect(stage.rowMenuButton(stage.fileRow(DRAFT_FILES, draft.name))).toBeVisible();
        await expect(stage.rowMenuButton(stage.fileRow(COPYEDITED_FILES, copyedited.name))).toBeVisible();
        await expect(stage.discussions.addLink()).toBeVisible();

        // The same entry after a reload: the panel keeps its heading.
        await stage.reloadEntry();
        await expectMovedOn();

        // The Author's mailbox.
        const message = await pkpMail.find({
            to: mailOf(p.au),
            subject: 'Next steps for publishing your submission',
        });
        expect(message.From.Address).toBe(mailOf(p.ed));

        // "Cancel Copyediting" with no Author, as the Production editor, who
        // is assigned to neither: both buttons, then a page with its
        // heading, "Cancel" and "Record Decision" and nothing to notify.
        const producerPage = await (await asUser(p.pe.username)).newPage();
        const producerStage = new CopyeditingStagePage(producerPage, tag);
        await producerStage.gotoEditorial(orphanId);
        await producerStage.expectDecisionButtons(BOTH_BUTTONS);
        const cancelling = await producerStage.openDecision(CANCEL_COPYEDITING);
        await expect(cancelling.recordButton).toBeVisible();
        await expect(producerPage.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        await expect(cancelling.continueButton).toHaveCount(0);
        await expect(producerPage.locator('main').getByText('Notify Authors')).toHaveCount(0);
        await expect(producerPage.locator('.composer')).toHaveCount(0);

        // That decision left unrecorded, "Send To Production" with no
        // Author: the wizard is "Select Files" alone and is recorded.
        await producerStage.gotoEditorial(orphanId);
        await producerStage.frame.expectStage('Copyediting');
        const sending = await producerStage.openDecision(SEND_TO_PRODUCTION);
        await expect(producerPage.getByRole('heading', {name: 'Select Files', exact: true, level: 2})).toBeVisible();
        await expect(producerPage.locator('main').getByText('Notify Authors')).toHaveCount(0);
        await expect(sending.continueButton).toHaveCount(0);
        const sent = await recordDecision(producerPage, 'Sent to Production');
        await expect(sent).toContainText(sentToProduction(orphanTitle));
        await leaveCompletion(producerPage, sent);
        await producerStage.frame.expectStage('Production');
    });

    test('S7: "Cancel Copyediting" after a review round', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        const title = `First ${tag}`;
        const reviewedTitle = `Second ${tag}`;
        const draft = inMemoryFile(`${tag}draft.txt`);
        const p = await seedJournal(ojsApi, tag, {ed: ERIN, au: AVA, re: RHEA});
        const shared = {
            context: tag,
            submitter: p.au.username,
            participants: [{username: p.ed.username, role: 'editor'}],
        };
        // The first accepted from a Round 1 with no reviewer, the second
        // from one whose review was confirmed (footnote s).
        const {submissionId} = await seedAtCopyediting(ojsApi, tag, {...shared, title});
        const {submissionId: reviewedId} = await seedAtCopyediting(ojsApi, `${tag}b`, {
            ...shared,
            title: reviewedTitle,
            reviewers: [{username: p.re.username, status: 'completed', confirmed: true}],
        });

        const editorPage = await (await asUser(p.ed.username)).newPage();
        const stage = new CopyeditingStagePage(editorPage, tag);
        await stage.gotoEditorial(submissionId);
        await uploadIntoList(stage, DRAFT_FILES, draft);

        // Control first: the file listed and both buttons offered.
        await expect(stage.fileRow(DRAFT_FILES, draft.name)).toBeVisible();
        await stage.expectDecisionButtons(BOTH_BUTTONS);

        // The wizard: headed "Cancel Copyediting" under a breadcrumb ending
        // the same, with the "Notify Authors" page alone ("Record Decision"
        // is the positive read of the footer that has no "Continue").
        const decision = await stage.openDecision(CANCEL_COPYEDITING);
        await expect(breadcrumb(editorPage).last()).toHaveText(CANCEL_COPYEDITING);
        await expect(stepItems(editorPage)).toHaveText([/Notify Authors/]);
        await expect(editorPage.getByRole('heading', {name: 'Notify Authors', exact: true, level: 2})).toBeVisible();
        await expect(decision.recordButton).toBeVisible();
        await expect(decision.continueButton).toHaveCount(0);

        const done = await recordDecision(editorPage, 'Sent Back from Copyediting');
        await expect(done).toContainText(sentBack(title));
        await leaveCompletion(editorPage, done);

        // Where it lands: the review stage on Round 1, "Waiting for
        // reviewers to be assigned."
        await stage.frame.expectStage('Review (Round 1)');
        await stage.frame.expectHeading('Workflow: Review (Round 1)');
        await stage.frame.expectStatus('Waiting for reviewers to be assigned.', 'Round 1 Status');

        // The "Copyediting" entry: the box, "Participants" in the right-hand
        // column, and no file list.
        await stage.frame.selectStage('Copyediting');
        await stage.frame.expectStatus(NOT_INITIATED);
        await stage.expectPanels(['Status', 'Participants']);
        await expect(stage.participants.heading()).toBeVisible();
        await expect(stage.frame.panelTables()).toHaveCount(0);
        await stage.expectDecisionButtons([]);

        // The Author's "Copyediting" entry: the same box alone.
        const authorPage = await (await asUser(p.au.username)).newPage();
        const authorStage = new CopyeditingStagePage(authorPage, tag);
        await authorStage.gotoAuthor(submissionId);
        await authorStage.frame.expectStatus(NOT_INITIATED);
        await authorStage.expectPanels(['Status']);
        await expect(authorStage.participants.heading()).toHaveCount(0);
        await expect(authorStage.frame.panelTables()).toHaveCount(0);

        // The Author's mailbox.
        const message = await pkpMail.find({
            to: mailOf(p.au),
            subject: 'Your submission has been sent back to review',
        });
        expect(message.From.Address).toBe(mailOf(p.ed));

        // A round whose review was confirmed: Round 1 too, "Returned back to
        // review."
        await stage.gotoEditorial(reviewedId);
        await stage.openDecision(CANCEL_COPYEDITING);
        const back = await recordDecision(editorPage, 'Sent Back from Copyediting');
        await expect(back).toContainText(sentBack(reviewedTitle));
        await leaveCompletion(editorPage, back);
        await stage.frame.expectStage('Review (Round 1)');
        await stage.frame.expectHeading('Workflow: Review (Round 1)');
        await stage.frame.expectStatus('Returned back to review.', 'Round 1 Status');
    });

    test("S8: the author's view", async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const file = inMemoryFile(`${tag}copyedited.txt`);
        const {submissionId} = await seedAtCopyediting(ojsApi, tag);

        // The Editor uploads one copyedited file (footnote s), and their
        // screen is the control: "Draft Files", Participants, the list's
        // "Upload/Select Files", the row menu and both buttons.
        const editorPage = await (await asUser(EDITOR)).newPage();
        const editorStage = new CopyeditingStagePage(editorPage, JOURNAL);
        await editorStage.gotoEditorial(submissionId);
        // The notice stands before the upload, the positive read of the box
        // the author's view leaves out.
        await editorStage.expectNotice(NOTICE_ASSIGN);
        await uploadIntoList(editorStage, COPYEDITED_FILES, file);
        await editorStage.expectPanels(PANELS);
        await expect(editorStage.uploadSelectButton(COPYEDITED_FILES)).toBeVisible();
        await expect(editorStage.rowMenuButton(editorStage.fileRow(COPYEDITED_FILES, file.name))).toBeVisible();
        await editorStage.expectDecisionButtons(BOTH_BUTTONS);

        // The Author: the discussions panel and, under it, "Copyedited
        // Files" with its line and the file, and nothing to press. The exact
        // list of headings says that "Draft Files", "Participants" and the
        // notice box are left out.
        const authorPage = await (await asUser('author.alex')).newPage();
        const stage = new CopyeditingStagePage(authorPage, JOURNAL);
        await stage.gotoAuthor(submissionId);
        await stage.expectPanels([DISCUSSIONS, COPYEDITED_FILES]);
        await expect(stage.panelDescription(COPYEDITED_FILES)).toHaveText(COPYEDITED_DESCRIPTION);
        const row = await stage.expectFileRow(COPYEDITED_FILES, file.name);
        await expect(stage.uploadSelectButtons()).toHaveCount(0);
        await expect(stage.rowMenuButton(row)).toHaveCount(0);
        await expect(stage.frame.panel(DRAFT_FILES)).toHaveCount(0);
        await expect(stage.participants.heading()).toHaveCount(0);
        await expect(stage.noticeHeading()).toHaveCount(0);
        await stage.expectDecisionButtons([]);

        // The file's name downloads the file.
        expect(await stage.downloadFile(row)).toBe(file.name);
    });
});
