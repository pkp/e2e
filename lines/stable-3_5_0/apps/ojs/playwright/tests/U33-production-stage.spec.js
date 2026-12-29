// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U33-production-stage.spec.js
 *
 * Production stage — the OJS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on OJS (the five common scenarios and scenario 6,
 * the journal's galley notice; 7 is OMP-only, 8 and 9 OPS-only).
 * Spec: lines/stable-3_5_0/docs/specs/U33-production-stage.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out):
 * - 🐞 A3, A6, OJS4.
 * - ❓ OJS3.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only (A1, A7). Every test seeds its own submissions with a unique
 * tag (M5). S3 and S4 run on a scratch journal with throwaway accounts,
 * because each reads a mailbox and Mailpit is shared (A8); a scratch journal
 * assigns nobody, so its editor comes from `participants[]`. The other
 * tests run on the seeded journal with `editor.diana` assigned the same way
 * (the notice shows only to an assigned editor). No seed key fills
 * "Copyedited Files", so the file that travels to Production (S2, S4) is
 * uploaded on the Copyediting entry first. Every absence is read settled
 * (the exact list of headings, the exact list of buttons, a bounded mail
 * read) and paired with a positive control taken the same way (M4, M6).
 * Waits are web-first or on the answer of the request a press sends (A5).
 */
const {test, expect} = require('../support/fixtures.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {flat} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {assignParticipant, inMemoryFile, uploadWizardSteps, uploadViaWizard} = require('../pages/ReviewStagePages.js');
const {
    CopyeditingStagePage,
    uploadIntoList,
    continueToSelectFiles,
    stepItems,
    recordDecision,
    leaveCompletion,
    NOTICE_ASSIGN: NOTICE_ASSIGN_COPYEDITOR,
    DRAFT_FILES,
    COPYEDITED_FILES,
    DISCUSSIONS: COPYEDITING_DISCUSSIONS,
    SEND_TO_PRODUCTION,
    CANCEL_COPYEDITING,
    IN_PRODUCTION,
} = require('../pages/CopyeditingStagePages.js');
const {
    ProductionStagePage,
    NOTICE_ASSIGN_GALLEYS,
    NOTICE_AWAITING_GALLEYS,
    PRODUCTION_READY_FILES,
    PRODUCTION_DISCUSSIONS,
    PRODUCTION_DESCRIPTION,
    SCHEDULE_FOR_PUBLICATION,
    BACK_TO_COPYEDITING,
    SUBMISSION_PUBLISHED,
    UPLOAD_WIZARD_TITLE,
} = require('../pages/ProductionStagePages.js');

const JOURNAL = 'publicknowledge';
const EDITOR = 'editor.diana';
const LANGUAGE_LINE = 'Current Submission Language: English';
const PANELS = [PRODUCTION_READY_FILES, PRODUCTION_DISCUSSIONS, 'Participants'];
const BOTH_BUTTONS = [SCHEDULE_FOR_PUBLICATION, BACK_TO_COPYEDITING];
const WIZARD_STEPS = ['1. Upload File', '2. Review Details', '3. Confirm'];
const READY_FOR_PRODUCTION = 'Ready for Production';
/** The scratch journals' "Journal initials", which the "Ready for Production" subject ends on. */
const INITIALS = 'U33J';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u33${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account's address (users.md: `<username>@mail.test`). */
const mailOf = (person) => `${person.username}@mail.test`;

/**
 * Seed a submission accepted from its Round 1 and sent to production
 * (footnote s); `decisions` without `sendToProduction` leaves it at
 * Copyediting. On the seeded journal the round holds a completed review by
 * `reviewer.julia`, on a scratch journal none.
 */
async function seedSubmission(ojsApi, tag, {
    context = JOURNAL,
    submitter = 'author.alex',
    participants = [{username: EDITOR, role: 'editor'}],
    reviewers = context === JOURNAL ? [{username: 'reviewer.julia', status: 'completed'}] : [],
    decisions = ['sendExternalReview', 'accept', 'sendToProduction'],
    ...rest
} = {}) {
    return await ojsApi.createSubmission({
        tag,
        context,
        submitter,
        title: `Submission ${tag}`,
        decisions,
        reviewRounds: [{reviewers}],
        participants,
        ...rest,
    });
}

/**
 * A scratch journal with initials and throwaway accounts, `{key: [givenName,
 * familyName, role]}`; returns them by key with `username` and `name`. The
 * username carries the tag, so every address is this test's alone.
 */
async function seedJournal(ojsApi, tag, accounts) {
    const people = {};
    for (const [key, [givenName, familyName, role]] of Object.entries(accounts)) {
        people[key] = {username: `${key}${tag}`, givenName, familyName, roles: [role], name: `${givenName} ${familyName}`};
    }
    await ojsApi.createContext({
        tag,
        context: {name: `Journal ${tag}`, acronym: INITIALS},
        users: Object.values(people).map(({username, givenName, familyName, roles}) => ({username, givenName, familyName, roles})),
    });
    return people;
}

const ERIN = ['Erin', 'Editor', 'editor'];
const LARA = ['Lara', 'Layout', 'layoutEditor'];
const LENA = ['Lena', 'Layout', 'layoutEditor'];
const AVA = ['Ava', 'Author', 'author'];

/**
 * On the open Copyediting entry, record "Send To Production" with `file`
 * ticked on "Select Files"; lands on the Production entry.
 */
async function sendToProduction(page, copyediting, file) {
    const decision = await copyediting.openDecision(SEND_TO_PRODUCTION);
    await continueToSelectFiles(page, decision);
    await decision.promoteFileCheckbox(file.name).check();
    const done = await recordDecision(page, 'Sent to Production');
    await leaveCompletion(page, done);
    await copyediting.frame.expectStage('Production');
    await copyediting.frame.expectStageHeading('Production');
}

// No default `user` at describe level: every actor is opened through
// `asUser`. The two strand each other on the same worker server
// (patterns.md "Fixture selection").
test.describe('production stage', () => {
    test('S1: open a submission at Production', {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        // The Editor assigned, a Section Editor limited to recommendations,
        // and manager.maya left unassigned; a second submission published
        // from Production with no galley.
        const {submissionId} = await seedSubmission(ojsApi, tag, {
            participants: [
                {username: EDITOR, role: 'editor'},
                {username: 'sectioneditor.omar', role: 'sectionEditor', recommendOnly: true},
            ],
        });
        const {submissionId: publishedId} = await seedSubmission(ojsApi, `${tag}p`, {
            published: true,
            issue: {volume: 1, number: 2, year: 2014},
        });

        const page = await (await asUser(EDITOR)).newPage();
        const stage = new ProductionStagePage(page, JOURNAL);
        await stage.gotoEditorial(submissionId);

        // The stage: the bubble, then top to bottom the language line, the
        // notice, the file list with its line and the discussions panel,
        // with Participants on the right.
        await stage.frame.expectStage('Production');
        await stage.expectPanels(['Notification', ...PANELS]);
        await stage.expectMainColumnInOrder([LANGUAGE_LINE, 'Notification', PRODUCTION_READY_FILES, PRODUCTION_DISCUSSIONS]);
        await stage.expectNotice(NOTICE_ASSIGN_GALLEYS);
        await expect(stage.panelDescription(PRODUCTION_READY_FILES)).toHaveText(PRODUCTION_DESCRIPTION);
        await expect(stage.participants.heading()).toBeVisible();

        // The buttons above "Participants": "Schedule For Publication",
        // highlighted, then "Back To Copyediting".
        await stage.expectDecisionButtons(BOTH_BUTTONS);
        await stage.expectButtonsAboveParticipants(BOTH_BUTTONS);
        await stage.expectHighlighted(SCHEDULE_FOR_PUBLICATION);
        await stage.expectNotHighlighted(BACK_TO_COPYEDITING);

        // Control: no status box above "Production Ready Files"; the notice
        // takes that slot (read above, the same screen).
        await stage.expectNoStatusBox();

        // "Schedule For Publication": "Title & Abstract" opens under the
        // "Publication" group; "Production" selected again is as before,
        // since the button records no decision.
        await stage.pressScheduleForPublication();
        await stage.selectProduction();
        await stage.frame.expectStage('Production');
        await stage.expectPanels(['Notification', ...PANELS]);
        await stage.expectNotice(NOTICE_ASSIGN_GALLEYS);
        await stage.expectDecisionButtons(BOTH_BUTTONS);

        // The Journal Manager not assigned: the same three panels and both
        // buttons, and no notice (the exact list, read as the Editor's).
        const managerPage = await (await asUser('manager.maya')).newPage();
        const managerStage = new ProductionStagePage(managerPage, JOURNAL);
        await managerStage.gotoEditorial(submissionId);
        await managerStage.expectPanels(PANELS);
        await managerStage.expectDecisionButtons(BOTH_BUTTONS);

        // The recommending Section Editor: the three panels under the
        // Editor's notice, "Upload", "Assign", and "Schedule For
        // Publication" as the one button above "Participants": no "Back To
        // Copyediting" and no recommendation control.
        const omarPage = await (await asUser('sectioneditor.omar')).newPage();
        const omarStage = new ProductionStagePage(omarPage, JOURNAL);
        await omarStage.gotoEditorial(submissionId);
        await omarStage.expectPanels(['Notification', ...PANELS]);
        await omarStage.expectNotice(NOTICE_ASSIGN_GALLEYS);
        await expect(omarStage.uploadButton()).toBeVisible();
        await expect(omarStage.frame.participantsAssignButton()).toBeVisible();
        await omarStage.expectDecisionButtons([SCHEDULE_FOR_PUBLICATION]);
        await omarStage.expectButtonsAboveParticipants([SCHEDULE_FOR_PUBLICATION]);
        await expect(omarStage.recommendationControls()).toHaveCount(0);

        // The published submission: "Submission published." above the
        // notice, the list and the discussions panel; "Schedule For
        // Publication" is the only button.
        await stage.gotoEditorial(publishedId);
        await stage.frame.expectStatus(SUBMISSION_PUBLISHED);
        await stage.expectPanels(['Status', 'Notification', ...PANELS]);
        await stage.expectNotice(NOTICE_ASSIGN_GALLEYS);
        await stage.expectDecisionButtons([SCHEDULE_FOR_PUBLICATION]);
        await stage.expectButtonsAboveParticipants([SCHEDULE_FOR_PUBLICATION]);
    });

    test('S2: arrive through "Send To Production"', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const copyedited = inMemoryFile(`${tag}copyedited.txt`);
        const {submissionId} = await seedSubmission(ojsApi, tag, {decisions: ['sendExternalReview', 'accept']});

        // At Copyediting: the stage's own notice before the upload (the
        // positive read of the box that is gone from here at the end), then
        // the one copyedited file; "Draft Files" stays empty.
        const page = await (await asUser(EDITOR)).newPage();
        const copyediting = new CopyeditingStagePage(page, JOURNAL);
        await copyediting.gotoEditorial(submissionId);
        await copyediting.expectNotice(NOTICE_ASSIGN_COPYEDITOR);
        await uploadIntoList(copyediting, COPYEDITED_FILES, copyedited);
        await expect(copyediting.noItems(DRAFT_FILES)).toBeVisible();
        const copyeditedNumber = await copyediting.rowNumber(copyediting.fileRow(COPYEDITED_FILES, copyedited.name));

        // The "Production" entry before the decision: the box, no list, no
        // discussions panel and neither button.
        const stage = new ProductionStagePage(page, JOURNAL);
        await stage.selectProduction();
        await stage.expectNotInitiated();
        await stage.expectPanels(['Status', 'Participants']);
        await expect(stage.table(PRODUCTION_READY_FILES)).toHaveCount(0);
        await stage.expectDecisionButtons([]);

        // "Send To Production" with the copyedited file ticked: the bubble,
        // and the file as a new row of its own, under a number of its own.
        await copyediting.frame.selectStage('Copyediting');
        await sendToProduction(page, copyediting, copyedited);
        const row = await stage.expectFileRow(PRODUCTION_READY_FILES, copyedited.name);
        await expect(stage.fileRows(PRODUCTION_READY_FILES)).toHaveCount(1);
        expect(await stage.rowNumber(row)).not.toBe(copyeditedNumber);

        // The notice above the list, both buttons, and (the control) no
        // status box where the entry showed one before.
        await stage.expectPanels(['Notification', ...PANELS]);
        await stage.expectNotice(NOTICE_ASSIGN_GALLEYS);
        await stage.expectNoStatusBox();
        await stage.expectDecisionButtons(BOTH_BUTTONS);

        // The "Copyediting" entry after the decision: its status box stands
        // directly above "Draft Files", with no notice box.
        await copyediting.frame.selectStage('Copyediting');
        await copyediting.frame.expectStatusAbovePanel(IN_PRODUCTION, DRAFT_FILES);
        await copyediting.expectPanels(['Status', DRAFT_FILES, COPYEDITING_DISCUSSIONS, COPYEDITED_FILES, 'Participants']);
        await expect(copyediting.noticeHeading()).toHaveCount(0);
    });

    test('S3: assign a Layout Editor with "Ready for Production"', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s3', testInfo);
        const title = `Submission ${tag}`;
        const file = inMemoryFile(`${tag}layout.txt`);
        const p = await seedJournal(ojsApi, tag, {ed: ERIN, la: LARA, lb: LENA, au: AVA});
        const {submissionId} = await seedSubmission(ojsApi, tag, {
            context: tag,
            submitter: p.au.username,
            participants: [{username: p.ed.username, role: 'editor'}],
        });
        /** The email's subject, which is the discussion's name too. */
        const subject = `Submission ${submissionId} is ready for production at ${INITIALS}`;

        const editorPage = await (await asUser(p.ed.username)).newPage();
        const stage = new ProductionStagePage(editorPage, tag);
        await stage.gotoEditorial(submissionId);
        await stage.expectNotice(NOTICE_ASSIGN_GALLEYS);
        await expect(stage.noItems(PRODUCTION_READY_FILES)).toBeVisible();
        await stage.discussions.expectOpen();
        await stage.discussions.expectEmpty();

        // "Assign" with the message left empty: the first Layout Editor is
        // listed and the notice still reads "Assign a user…", on the same
        // page and loaded again; no discussion was opened.
        await assignParticipant(editorPage, {group: 'Layout Editor', name: p.la.name, searchName: p.la.givenName});
        await expect(stage.participants.row(p.la.name)).toHaveCount(1, {timeout: 30_000});
        await stage.expectNotice(NOTICE_ASSIGN_GALLEYS);
        await stage.reland();
        await stage.expectNotice(NOTICE_ASSIGN_GALLEYS);
        await stage.discussions.expectOpen();
        await stage.discussions.expectEmpty();

        // "Assign" with "Ready for Production": "Awaiting Galleys." on the
        // same page; loaded again, the panel lists the discussion under the
        // email's subject.
        await assignParticipant(editorPage, {
            group: 'Layout Editor',
            name: p.lb.name,
            searchName: p.lb.givenName,
            template: READY_FOR_PRODUCTION,
        });
        await stage.expectNotice(NOTICE_AWAITING_GALLEYS);
        await stage.discussions.reload();
        await stage.discussions.expectNames([subject]);
        await expect(stage.participants.row(p.lb.name)).toHaveCount(1);

        // The second Layout Editor's mailbox: that subject, from the
        // assigning editor, ending with the reply line and the unsubscribe
        // link; the "#{id} …" link opens the submission's workflow.
        const message = await pkpMail.find({to: mailOf(p.lb), subject});
        expect(message.Subject).toBe(subject);
        expect(message.From.Address).toBe(mailOf(p.ed));
        const full = await pkpMail.fullMessage(message.ID);
        const reference = `#${submissionId} ${p.au.familyName}`;
        const words = flat(full.HTML.replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ''));
        expect(words).toMatch(new RegExp(`Reply to this comment at ${reference} or unsubscribe [^#]*$`));
        expect(pkpMail.extractLink(full.HTML, /^unsubscribe$/i)).toBeTruthy();
        const replyLink = pkpMail.extractLink(full.HTML, new RegExp(`^${reference}$`));
        expect(replyLink, `the "${reference}" link`).toBeTruthy();
        const layoutPage = await (await asUser(p.lb.username)).newPage();
        const layoutStage = new ProductionStagePage(layoutPage, tag);
        const replyUrl = new URL(/** @type {string} */ (replyLink));
        await layoutPage.goto(replyUrl.pathname + replyUrl.search);
        await layoutStage.frame.expectOpen(submissionId);

        // The second Layout Editor's Tasks panel: the discussion's row and
        // the task; "Delete" on the task leaves the discussion's row.
        await layoutPage.goto(`/index.php/${tag}/dashboard/editorial`);
        const tasks = new TasksPanel(layoutPage);
        await tasks.open();
        await tasks.expectSettled();
        const discussionRow = tasks.row(`${p.ed.name} started a discussion: ${subject}: `);
        const taskRow = tasks.row(`You have been asked to review layouts for "${title}".`);
        await expect(discussionRow).toHaveCount(1);
        await expect(taskRow).toHaveCount(1);
        await expect(tasks.rows()).toHaveCount(2);
        await tasks.box(taskRow).check();
        await tasks.act('Delete');
        await expect(taskRow).toHaveCount(0);
        await expect(discussionRow).toHaveCount(1);

        // The second Layout Editor's stage: the three panels with no notice
        // box, "Upload" above the list, and "Schedule For Publication" as
        // the one button above "Participants" (no "Back To Copyediting").
        await layoutStage.gotoEditorial(submissionId);
        await layoutStage.expectPanels(PANELS);
        await expect(layoutStage.uploadButton()).toBeVisible();
        await layoutStage.expectDecisionButtons([SCHEDULE_FOR_PUBLICATION]);
        await layoutStage.expectButtonsAboveParticipants([SCHEDULE_FOR_PUBLICATION]);

        // "Upload": the wizard with its three steps; "Complete" lists the
        // file at once; its name downloads it, "Download All Files" one zip.
        const wizard = await layoutStage.openUploadWizard();
        await expect(wizard.getByRole('heading', {level: 1})).toHaveText(UPLOAD_WIZARD_TITLE);
        await expect(uploadWizardSteps(wizard)).toHaveText(WIZARD_STEPS);
        await uploadViaWizard(layoutPage, {file});
        await layoutStage.expectListedAtOnce(file.name);
        await layoutStage.reland();
        const row = await layoutStage.expectFileRow(PRODUCTION_READY_FILES, file.name);
        expect(await layoutStage.downloadFile(row)).toBe(file.name);
        expect(await layoutStage.downloadAll()).toMatch(/production-ready-files\.zip$/);

        // The Editor's screen after the upload: the file is there and the
        // notice still reads "Awaiting Galleys."
        await stage.gotoEditorial(submissionId);
        await expect(stage.fileRow(PRODUCTION_READY_FILES, file.name)).toBeVisible();
        await stage.expectNotice(NOTICE_AWAITING_GALLEYS);

        // The discussion deleted: the notice keeps its text on that page
        // (read once the deletion was answered and the list redrawn) and
        // changes when the entry is next opened from the workflow's menu.
        await stage.discussions.expectOpen();
        const question = await stage.discussions.pressDelete(subject);
        await question.ok('delete-query');
        await stage.discussions.expectEmpty();
        await stage.expectNotice(NOTICE_AWAITING_GALLEYS);
        await stage.reopenProduction();
        await stage.expectNotice(NOTICE_ASSIGN_GALLEYS);

        // A discussion added: the same, the other way round.
        await stage.discussions.expectOpen();
        await stage.discussions.expectEmpty();
        await stage.discussions.addDiscussion({subject: 'Galley question', message: 'Is Figure 2 final?', tick: [p.au.name]});
        await stage.discussions.expectNames(['Galley question']);
        await stage.expectNotice(NOTICE_ASSIGN_GALLEYS);
        await stage.reopenProduction();
        await stage.expectNotice(NOTICE_AWAITING_GALLEYS);

        // Control: the first Layout Editor, assigned with the message left
        // empty, received nothing, bounded by the second's email taken the
        // same way, and has no row in the Tasks panel.
        await pkpMail.expectNone({
            to: mailOf(p.la),
            afterControl: {to: mailOf(p.lb), subject},
        });
        const firstPage = await (await asUser(p.la.username)).newPage();
        await firstPage.goto(`/index.php/${tag}/dashboard/editorial`);
        const firstTasks = new TasksPanel(firstPage);
        await firstTasks.open();
        await expect(firstTasks.noItems()).toBeVisible();
        await expect(firstTasks.rows()).toHaveCount(0);
    });

    test('S4: "Back To Copyediting"', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const title = `Submission ${tag}`;
        const copyedited = inMemoryFile(`${tag}copyedited.txt`);
        const p = await seedJournal(ojsApi, tag, {ed: ERIN, au: AVA});
        const {submissionId} = await seedSubmission(ojsApi, tag, {
            context: tag,
            submitter: p.au.username,
            participants: [{username: p.ed.username, role: 'editor'}],
            decisions: ['sendExternalReview', 'accept'],
        });

        // One copyedited file uploaded and "Send To Production" recorded on
        // screen with it ticked.
        const page = await (await asUser(p.ed.username)).newPage();
        const copyediting = new CopyeditingStagePage(page, tag);
        await copyediting.gotoEditorial(submissionId);
        await uploadIntoList(copyediting, COPYEDITED_FILES, copyedited);
        await sendToProduction(page, copyediting, copyedited);

        // Control first: the entry lists the file, shows the discussions
        // panel under it and offers both buttons; the Author is listed.
        const stage = new ProductionStagePage(page, tag);
        await stage.expectPanels(['Notification', ...PANELS]);
        await expect(stage.fileRow(PRODUCTION_READY_FILES, copyedited.name)).toBeVisible();
        await expect(stage.participants.row(p.au.name)).toHaveCount(1);
        await stage.expectDecisionButtons(BOTH_BUTTONS);

        // The wizard: the "Notify Authors" page alone ("Record Decision" is
        // the positive read of the footer that has no "Continue").
        const decision = await stage.openDecision(BACK_TO_COPYEDITING);
        await expect(stepItems(page)).toHaveText([/Notify Authors/]);
        await expect(page.getByRole('heading', {name: 'Notify Authors', exact: true, level: 2})).toBeVisible();
        await expect(decision.recordButton).toBeVisible();
        await expect(decision.continueButton).toHaveCount(0);
        const done = await recordDecision(page, 'Sent Back to Copyediting');
        await expect(done).toContainText(
            `The submission, ${title}, was sent back to the copyediting stage. The author has been notified, unless you chose to skip that email.`
        );
        await leaveCompletion(page, done);

        // Where it lands: the bubble reads "Copyediting"; the entry shows
        // the two lists with what they held (no draft file, the copyedited
        // one) and its own two buttons. The notice there is register A3's.
        await copyediting.frame.expectStage('Copyediting');
        await copyediting.frame.selectStage('Copyediting');
        await expect(copyediting.noItems(DRAFT_FILES)).toBeVisible();
        await expect(copyediting.fileRow(COPYEDITED_FILES, copyedited.name)).toBeVisible();
        await expect(copyediting.fileRows(COPYEDITED_FILES)).toHaveCount(1);
        await copyediting.expectDecisionButtons([SEND_TO_PRODUCTION, CANCEL_COPYEDITING]);

        // The "Production" entry: the box and "Participants" with its
        // "Assign", and nothing else: no list, no discussions panel, no
        // button.
        await stage.selectProduction();
        await stage.expectNotInitiated();
        await stage.expectPanels(['Status', 'Participants']);
        await expect(stage.frame.participantsAssignButton()).toBeVisible();
        await expect(stage.frame.panelTables()).toHaveCount(0);
        await stage.expectDecisionButtons([]);

        // The Author's mailbox.
        const message = await pkpMail.find({
            to: mailOf(p.au),
            subject: 'Your submission has been sent back to copyediting',
        });
        expect(message.From.Address).toBe(mailOf(p.ed));
    });

    test("S5: the author's view", async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {submissionId} = await seedSubmission(ojsApi, tag);

        // Control: the Editor's entry shows the notice, the list,
        // Participants, "Upload" and both buttons (what the Author's
        // absences are read against).
        const editorPage = await (await asUser(EDITOR)).newPage();
        const editorStage = new ProductionStagePage(editorPage, JOURNAL);
        await editorStage.gotoEditorial(submissionId);
        await editorStage.expectPanels(['Notification', ...PANELS]);
        await expect(editorStage.noticeHeading()).toHaveCount(1);
        await expect(editorStage.uploadButton()).toBeVisible();
        await expect(editorStage.participants.heading()).toBeVisible();
        await editorStage.expectDecisionButtons(BOTH_BUTTONS);

        // The Author: the language line, the discussions panel and nothing
        // else.
        const authorPage = await (await asUser('author.alex')).newPage();
        const stage = new ProductionStagePage(authorPage, JOURNAL);
        await stage.gotoAuthor(submissionId);
        await stage.frame.expectStage('Production');
        await stage.expectPanels([PRODUCTION_DISCUSSIONS]);
        await stage.expectMainColumnInOrder([LANGUAGE_LINE, PRODUCTION_DISCUSSIONS]);
        await stage.discussions.expectOpen();
        await expect(stage.table(PRODUCTION_READY_FILES)).toHaveCount(0);
        await expect(stage.uploadButton()).toHaveCount(0);
        await expect(stage.participants.heading()).toHaveCount(0);
        await expect(stage.noticeHeading()).toHaveCount(0);
        await stage.expectNoStatusBox();
        await stage.expectDecisionButtons([]);
    });

    test('S6: no notice once a galley exists', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const {submissionId: withGalley, galleys} = await seedSubmission(ojsApi, tag, {
            galleys: [{label: 'PDF', file: 'article.pdf'}],
        });
        expect(galleys).toHaveLength(1);
        const {submissionId: withoutGalley} = await seedSubmission(ojsApi, `${tag}n`);

        const page = await (await asUser(EDITOR)).newPage();
        const stage = new ProductionStagePage(page, JOURNAL);

        // The submission with a galley: the list, the discussions panel and
        // both buttons as usual, and no notice box (the exact list).
        await stage.gotoEditorial(withGalley);
        await stage.frame.expectStage('Production');
        await stage.expectPanels(PANELS);
        await expect(stage.noticeHeading()).toHaveCount(0);
        await stage.discussions.expectOpen();
        await stage.discussions.expectEmpty();
        await stage.expectDecisionButtons(BOTH_BUTTONS);

        // Control: the second submission's entry shows the notice above the
        // list, read the same way.
        await stage.gotoEditorial(withoutGalley);
        await stage.expectPanels(['Notification', ...PANELS]);
        await stage.expectNotice(NOTICE_ASSIGN_GALLEYS);
        await expect(stage.noticeHeading()).toHaveCount(1);
        await stage.discussions.expectOpen();
        await stage.discussions.expectEmpty();
    });
});
