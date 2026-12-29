// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U32-copyediting-stage.spec.js
 *
 * U32 — Copyediting stage, the OMP suite of stable-3_5_0 (spec:
 * lines/stable-3_5_0/docs/specs/U32-copyediting-stage.md). One test per
 * canonical scenario the spec runs on a press, in the press's own words
 * (Press Manager, Press Editor, Series Editor, monograph, External and
 * Internal Review): the common scenarios 1–8 and the press-only scenario 9
 * ("Cancel Copyediting" after an internal round only, OMP1). Scenario 10 is
 * OPS's.
 *
 * Not covered, by register ID (the spec's Coverage section is the record
 * of everything else left out): A1, A6, A7, A8, A10, A14, A15, A16, A17.
 *
 * Seeding: scenario endpoints only; a submission at Copyediting after review
 * is `['skipInternalReview', 'accept']` (footnote s; the direct route into
 * External Review on a press). S1, S2, S8 and S9 ride the read-only
 * `publicknowledge` press in series `monographs`, whose submit-time
 * auto-assignment enrols `editor.diana`, the assigned Press Editor, and the
 * Series Editors `sectioneditor.ana` and `sectioneditor.omar`. S3 to S7 run
 * each on a scratch press with throwaway accounts, the editor assigned in
 * the seed since a scratch press auto-assigns nobody: S3, S6 and S7 read a
 * mailbox (Mailpit is shared across fleets: every mail claim is scoped by a
 * recipient address naming app and test, A8), S3, S4 and S5 open discussions
 * that would leave Tasks rows on a roster account, and S4 reads a notice the
 * server keeps for the account (patterns.md parallel lesson 2). No key seeds
 * a file of the two lists, so those are uploaded through their own window;
 * S2's file for review and S5's submission file are seeded.
 * Every absence is a settled read paired with a positive control on the
 * same screen (M4, M6). Everything runs in the parallel `omp` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {
    STATUS,
    primaryRegion,
    decisionButton,
    openEditorial,
    openAuthorView,
    expectRoundStatus,
    expectPlainStatus,
    awaitComposerReady,
    walkDecisionWizard,
    completeUploadWizard,
    assignParticipant,
    expectStageLabel,
    expectPanelHeadings,
    expectAboveParticipants,
} = require('../pages/ReviewStagePages.js');
const {
    COPYEDITING_MENU_KEY,
    COPYEDITING_DECISIONS,
    NOTICES,
    STAGE_STATUS,
    LISTS,
    DISCUSSIONS_PANEL,
    PRODUCTION_READY,
    UPLOAD_WIZARD_TITLES,
    COMPLETIONS,
    AUTHOR_MAILS,
    REQUEST_COPYEDIT,
    openCopyediting,
    openAuthorCopyediting,
    selectStage,
    reloadEntry,
    expectNotice,
    expectNoNotice,
    statusHeading,
    listHeading,
    listDescription,
    uploadSelectButton,
    fileRow,
    fileRows,
    fileLink,
    expectFiles,
    expectFileCells,
    rowNumber,
    rowMenuButton,
    copyeditingDiscussions,
    participantsHeading,
    assignButton,
    deleteFileRow,
    openSelectWindow,
    showAllStages,
    expectWindowGroups,
    windowFileBox,
    saveSelectWindow,
    cancelSelectWindow,
    uploadInSelectWindow,
    uploadIntoList,
    viewSubmissionSummary,
    startSendToProduction,
    wizardFileList,
    wizardFileBox,
    recordAndExpectCompletion,
    startCancelCopyediting,
    expectDecisionButtons,
    expectDecisionButtonStyles,
    expectNoDecisionButtons,
} = require('../pages/CopyeditingStagePages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {PagePrompts} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {captureDownload} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');

const PK = 'publicknowledge';

/** The press's route into Copyediting through an external round (footnote s). */
const VIA_REVIEW = ['skipInternalReview', 'accept'];

/** The stage's panels, main column then right-hand column, with no box above them. */
const PANELS = [LISTS.draft, DISCUSSIONS_PANEL, LISTS.copyedited, 'Participants'];

/** The status box's sentence on a round sent back with every review confirmed (Rule 9a). */
const RETURNED_TO_REVIEW = 'Returned back to review.';

/** Parallel-safe unique tag: single alphanumeric token, ≤32 chars. */
function makeTag(testInfo, scenarioKey) {
    const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6);
    return `${scenarioKey}ompw${testInfo.parallelIndex}${rand}`;
}

/**
 * Seed a monograph on publicknowledge in series `monographs` (submit-time
 * auto-assignment enrols the seeded deciding editors and the Series Editors).
 */
async function seedMonograph(ompApi, tag, spec = {}) {
    return ompApi.createSubmission({tag, context: PK, submitter: 'author.alex', series: 'monographs', ...spec});
}

/** The throwaway people a scratch press can have: seed role and family name by key. */
const PEOPLE = {
    editor: ['editor', 'Editor'],
    author: ['author', 'Author'],
    copyeditorA: ['copyeditor', 'Copyeditor'],
    copyeditorB: ['copyeditor', 'Copyeditor'],
    productionEditor: ['productionEditor', 'Production'],
    reviewer: ['externalReviewer', 'Reviewer'],
};

/**
 * A scratch press with throwaway accounts: a Press Editor, an Author and the
 * `extra` ones (keys of PEOPLE), each as `{username, name, email}` under its
 * key. `submission(spec)` seeds a monograph of its Author with the editor
 * assigned (a scratch press assigns nobody on submit), at Copyediting after
 * an external round unless the spec says otherwise.
 */
async function seedScratchPress(ompApi, tag, extra = []) {
    const acronym = tag.toUpperCase();
    /** @type {Record<string, {username: string, name: string, email: string}>} */
    const people = {};
    const users = ['editor', 'author', ...extra].map((key, i) => {
        const [role, familyName] = PEOPLE[key];
        const givenName = `P${i}${tag}`;
        const username = `${tag}p${i}`;
        people[key] = {username, name: `${givenName} ${familyName}`, email: `${username}@mail.test`};
        return {username, roles: [role], givenName, familyName, email: people[key].email};
    });
    await ompApi.createContext({tag, context: {acronym}, users});
    const submission = async ({suffix = '', participants = [], ...spec} = {}) => {
        const seeded = await ompApi.createSubmission({
            tag: `${tag}${suffix}`,
            context: tag,
            submitter: people.author.username,
            decisions: VIA_REVIEW,
            participants: [{username: people.editor.username, role: 'editor'}, ...participants],
            ...spec,
        });
        return {id: seeded.submissionId, title: `Submission ${tag}${suffix}`};
    };
    return {path: tag, acronym, ...people, submission};
}

/** The signed-in person's Tasks window, opened from the header of their dashboard. */
async function openTasks(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/en/dashboard/editorial`);
    const tasks = new TasksPanel(page);
    await tasks.open();
    await tasks.expectSettled();
    return tasks;
}

test.describe('Copyediting stage (U32)', () => {
    test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(300_000));

    test('S1: open a monograph at Copyediting', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u32s1');
        // `sectioneditor.omar`, auto-assigned in `monographs`, is limited to
        // recommendations before the acceptance; `sectioneditor.ravi`
        // (Series Editor of `textbooks`) is not assigned by the submit, so
        // "Assign" offers that account afterwards.
        const seeded = await seedMonograph(ompApi, tag, {
            decisions: VIA_REVIEW,
            participants: [{username: 'sectioneditor.omar', role: 'sectionEditor', recommendOnly: true}],
        });

        // The assigned Press Editor: the stage bubble, the notice, the
        // panels in order with their descriptions. No status box: the
        // notice box takes that slot (the headings are read exactly).
        const page = await (await asUser('editor.diana')).newPage();
        const modal = await openCopyediting(page, PK, seeded.submissionId);
        await expectStageLabel(modal, 'Copyediting');
        await expectPanelHeadings(modal, ['Notification', ...PANELS]);
        await expectNotice(modal, NOTICES.assign);
        await expect(listDescription(modal, LISTS.draft)).toBeVisible();
        await expect(listDescription(modal, LISTS.copyedited)).toBeVisible();
        await expect(fileRows(modal, LISTS.draft)).toHaveCount(0);
        await expect(fileRows(modal, LISTS.copyedited)).toHaveCount(0);
        await expect(statusHeading(modal)).toHaveCount(0);

        // The right-hand column: "Send To Production", highlighted, "Cancel
        // Copyediting", in red, then "Participants", and nothing else; no
        // "Schedule For Publication" shortcut.
        await expectDecisionButtons(modal);
        await expectDecisionButtonStyles(modal);
        await expect(modal.getByRole('button', {name: 'Schedule For Publication'})).toHaveCount(0);

        // The second Series Editor, assigned now through "Assign" with the
        // message box left empty.
        await assignParticipant(page, modal, {
            group: 'Series editor',
            query: 'ravi',
            resultName: 'Ravi Section Editor',
        });

        // The Press Manager not assigned: the same panels and both buttons,
        // and no notice box.
        const mayaPage = await (await asUser('manager.maya')).newPage();
        const mayaModal = await openCopyediting(mayaPage, PK, seeded.submissionId);
        await expectPanelHeadings(mayaModal, PANELS);
        await expectDecisionButtons(mayaModal);
        await expectNoNotice(mayaModal);

        // The recommending Series Editor: the same panels under the same
        // notice, "Assign" on "Participants", and nothing above that panel:
        // no decision button and no recommendation control (A5 ❓).
        const omarPage = await (await asUser('sectioneditor.omar')).newPage();
        const omarModal = await openCopyediting(omarPage, PK, seeded.submissionId);
        await expectPanelHeadings(omarModal, ['Notification', ...PANELS]);
        await expectNotice(omarModal, NOTICES.assign);
        await expect(assignButton(omarModal)).toBeVisible();
        await expectAboveParticipants(omarModal, []);
        await expectNoDecisionButtons(omarModal);
        await expect(omarModal.getByRole('button', {name: /^Recommend/})).toHaveCount(0);

        // The Series Editor assigned after the acceptance: the same panels
        // and no notice box above "Draft Files" (A11 ❓), bounded by the
        // Press Editor's notice, read again after it.
        const raviPage = await (await asUser('sectioneditor.ravi')).newPage();
        const raviModal = await openCopyediting(raviPage, PK, seeded.submissionId);
        await expectPanelHeadings(raviModal, PANELS);
        await expectNoNotice(raviModal);
        await expectNotice(await openCopyediting(page, PK, seeded.submissionId), NOTICES.assign);
    });

    test('S2: accept a monograph with its revision', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u32s2');
        const reviewFile = 'article.pdf';
        const revision = `revision-${tag}.txt`;
        const seeded = await seedMonograph(ompApi, tag, {
            decisions: ['skipInternalReview'],
            reviewRounds: [{stage: 'external', reviewers: [], files: [{file: reviewFile}]}],
        });

        // The round holds one file in "Files for Review" and one revision
        // uploaded on the round.
        const page = await (await asUser('editor.diana')).newPage();
        const round = await openEditorial(page, PK, seeded.submissionId);
        await expectFiles(round, 'Files for Review', [reviewFile]);
        await primaryRegion(round).getByRole('button', {name: 'Upload', exact: true}).click();
        await completeUploadWizard(page, revision);
        await expect(fileRow(round, 'Revisions Uploaded', revision)).toBeVisible({timeout: 15_000});

        // "Accept Submission": the "Select Files" page offers the revision
        // under "Revisions" and not the file in "Files for Review".
        const modal = await openEditorial(page, PK, seeded.submissionId);
        await decisionButton(modal, 'Accept Submission').click();
        await expect(page.getByRole('heading', {level: 1, name: /Accept Submission/})).toBeVisible({timeout: 15_000});
        await awaitComposerReady(page);
        await page.getByRole('button', {name: 'Continue', exact: true}).click();
        await expect(page.getByRole('heading', {name: 'Select Files', exact: true})).toBeVisible({timeout: 15_000});
        const offered = wizardFileBox(wizardFileList(page, 'Revisions'), revision);
        await expect(offered).toBeVisible();
        await expect(wizardFileBox(page, reviewFile)).toHaveCount(0);
        await offered.setChecked(true);
        await walkDecisionWizard(page);

        // The stage bubble reads "Copyediting" and "Draft Files" lists the
        // revision with its four cells; the notice above reads 3a. Control:
        // the file in "Files for Review" is not in "Draft Files".
        const modal2 = await openCopyediting(page, PK, seeded.submissionId);
        await expectStageLabel(modal2, 'Copyediting');
        await expectFiles(modal2, LISTS.draft, [revision]);
        await expectFileCells(modal2, LISTS.draft, revision);
        await expectNotice(modal2, NOTICES.assign);

        // The file's name downloads the file.
        const {download} = await captureDownload(page, () => fileLink(modal2, LISTS.draft, revision).click());
        expect(download.suggestedFilename()).toMatch(/\.txt$/);
    });

    test('S3: assign a Copyeditor with "Request Copyedit"', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u32s3');
        const press = await seedScratchPress(ompApi, tag, ['copyeditorA', 'copyeditorB']);
        const {editor, copyeditorA, copyeditorB} = press;
        const first = await press.submission();
        const second = await press.submission({
            suffix: 'b',
            decisions: ['skipExternalReview'],
            participants: [{username: copyeditorA.username, role: 'copyeditor'}],
        });
        const subject = REQUEST_COPYEDIT.subject(first.id, press.acronym);

        // "Assign" the first Copyeditor with "Request Copyedit": on the same
        // page the notice flips to "Awaiting Copyedits.".
        const page = await (await asUser(editor.username)).newPage();
        const modal = await openCopyediting(page, press.path, first.id);
        await expectNotice(modal, NOTICES.assign);
        await assignParticipant(page, modal, {
            group: 'Copyeditor',
            query: copyeditorA.name.split(' ')[0],
            resultName: copyeditorA.name,
            template: REQUEST_COPYEDIT.template,
        });
        await expectNotice(modal, NOTICES.awaiting);

        // Loaded again, the discussions panel lists the discussion under the
        // email's subject, with the Press Editor under "From".
        const discussions = copyeditingDiscussions(page, press.path);
        await discussions.reload();
        await discussions.expectNames([subject]);
        await discussions.expectRow(subject, {from: editor.username, lastReply: null, replies: 0});

        // The Copyeditor's mailbox: the greeting, the link to the submission
        // by number and title, the steps, the reply line into the discussion.
        const mail = await pkpMail.find({to: copyeditorA.email, subject});
        expect(mail.Subject).toBe(subject);
        expect(mail.From.Address).toBe(editor.email);
        const full = await pkpMail.fullMessage(mail.ID);
        expect(full.Text).toContain(`Dear ${copyeditorA.name},`);
        expect(full.Text).toMatch(
            new RegExp(`${REQUEST_COPYEDIT.bodyOpening}\\s+${first.id} — "${first.title}" \\(`)
        );
        expect(pkpMail.extractLink(full.HTML, `${first.id} — "${first.title}"`)).toContain(
            `workflowSubmissionId=${first.id}`
        );
        expect(full.Text).toContain(REQUEST_COPYEDIT.bodySteps);
        expect(full.Text).toContain(REQUEST_COPYEDIT.bodyReply);
        expect(full.Text.indexOf(REQUEST_COPYEDIT.bodyReply)).toBeGreaterThan(
            full.Text.indexOf(REQUEST_COPYEDIT.bodySteps)
        );

        // The Copyeditor's Tasks panel: the discussion row and the task.
        const cePage = await (await asUser(copyeditorA.username)).newPage();
        const expectTasks = async ({requests, task}) => {
            const tasks = await openTasks(cePage, press.path);
            await expect(tasks.rowsOpening(REQUEST_COPYEDIT.discussionRow(editor.name, subject))).toHaveCount(requests);
            await expect(tasks.row(REQUEST_COPYEDIT.task(first.title))).toHaveCount(task);
            return tasks;
        };
        await expectTasks({requests: 1, task: 1});

        // Control's step, taken here so that the request sent again bounds
        // it: the second Copyeditor, assigned with no predefined message and
        // the box left empty.
        await assignParticipant(page, await openCopyediting(page, press.path, first.id), {
            group: 'Copyeditor',
            query: copyeditorB.name.split(' ')[0],
            resultName: copyeditorB.name,
        });

        // The request sent again through "Notify": a second discussion under
        // the same name; a second discussion row and still one task.
        await openCopyediting(page, press.path, first.id);
        const participants = new ParticipantsPanel(page, press.path);
        const notify = await participants.openNotify(copyeditorA.name);
        await notify.chooseTemplate(REQUEST_COPYEDIT.template);
        await notify.send();
        await discussions.reload();
        await discussions.expectNames([subject, subject]);
        await expectTasks({requests: 2, task: 1});

        // Control: no email to the second Copyeditor, while the first has
        // received the one sent after that assignment.
        await expect
            .poll(() => pkpMail.count({to: copyeditorA.email, subject}), {timeout: 20_000})
            .toBe(2);
        await pkpMail.expectNone({to: copyeditorB.email, afterControl: {to: copyeditorA.email, subject}});

        // One of the two discussions deleted: one discussion row left, the
        // task still there (A4 ❓).
        const question = await discussions.pressDelete(subject, {index: 0});
        await question.ok('delete-query');
        await discussions.expectNames([subject]);
        const tasks = await expectTasks({requests: 1, task: 1});

        // "Delete" on the task: the discussion row stays (A4 ❓).
        await tasks.box(tasks.row(REQUEST_COPYEDIT.task(first.title))).check();
        await tasks.act('Delete');
        await expect(tasks.row(REQUEST_COPYEDIT.task(first.title))).toHaveCount(0);
        await expect(tasks.rowsOpening(REQUEST_COPYEDIT.discussionRow(editor.name, subject))).toHaveCount(1);

        // The monograph accepted without review: its notice on arrival is
        // not read (A6). A discussion with the Copyeditor starts it at
        // "Awaiting Copyedits.", and deleting that discussion brings
        // "Assign a copyeditor…" (A3 ❓).
        const question2 = 'Copyediting question';
        await discussions.gotoEditorial(second.id, COPYEDITING_MENU_KEY);
        await discussions.expectEmpty();
        await discussions.addDiscussion({
            subject: question2,
            message: 'Is Table 2 final?',
            tick: [copyeditorA.name],
        });
        await expectNotice(await openCopyediting(page, press.path, second.id), NOTICES.awaiting);
        await discussions.expectNames([question2]);
        const deletion = await discussions.pressDelete(question2);
        await deletion.ok('delete-query');
        await discussions.expectEmpty();
        await expectNotice(await openCopyediting(page, press.path, second.id), NOTICES.assign);
    });

    test('S4: the Copyeditor uploads the copyedited file', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u32s4');
        const fileName = `copyedited-${tag}.txt`;
        const press = await seedScratchPress(ompApi, tag, ['copyeditorA']);
        const {editor, copyeditorA} = press;
        const {id} = await press.submission({
            participants: [{username: copyeditorA.username, role: 'copyeditor'}],
        });

        // The Press Editor before the upload: the notice reads 3a, the
        // assignment having opened no discussion (A3 ❓); both decision
        // buttons are offered.
        const edPage = await (await asUser(editor.username)).newPage();
        const edModal = await openCopyediting(edPage, press.path, id);
        await expectNotice(edModal, NOTICES.assign);
        await expectDecisionButtons(edModal);

        // "Notify" on the Copyeditor with "Request Copyedit": on the same
        // page the notice flips.
        const participants = new ParticipantsPanel(edPage, press.path);
        const notify = await participants.openNotify(copyeditorA.name);
        await notify.chooseTemplate(REQUEST_COPYEDIT.template);
        await notify.send();
        await expectNotice(edModal, NOTICES.awaiting);

        // The Copyeditor's screen: the four panels with "Upload/Select
        // Files" above each list; no notice, no decision buttons.
        const cePage = await (await asUser(copyeditorA.username)).newPage();
        const ceModal = await openCopyediting(cePage, press.path, id);
        await expectPanelHeadings(ceModal, PANELS);
        await expect(uploadSelectButton(ceModal, LISTS.draft)).toBeVisible();
        await expect(uploadSelectButton(ceModal, LISTS.copyedited)).toBeVisible();
        await expectNoNotice(ceModal);
        await expectAboveParticipants(ceModal, []);
        await expectNoDecisionButtons(ceModal);

        // "Upload/Select Files" on "Copyedited Files" › "Upload File": the
        // wizard "Upload Copyedited File" with its three steps and
        // "Complete"; the new row's box stays clear, and "OK" lists the file
        // with its four cells all the same.
        const window = await openSelectWindow(cePage, ceModal, LISTS.copyedited);
        await uploadInSelectWindow(cePage, window, fileName, {expectTitle: UPLOAD_WIZARD_TITLES[LISTS.copyedited]});
        await expect(windowFileBox(window, fileName)).not.toBeChecked();
        await saveSelectWindow(cePage, window);
        await expectFiles(ceModal, LISTS.copyedited, [fileName]);
        await expectFileCells(ceModal, LISTS.copyedited, fileName);

        // The Press Editor after the upload: no notice box (the list's new
        // row and the buttons are the positive read of the same screen).
        const edModal2 = await openCopyediting(edPage, press.path, id);
        await expectFiles(edModal2, LISTS.copyedited, [fileName]);
        await expectPanelHeadings(edModal2, PANELS);
        await expectNoNotice(edModal2);
        await expectDecisionButtons(edModal2);

        // "Delete" on the copyedited file: the dialog, "OK", "Removed
        // file.", the row gone. The Press Editor's notice afterwards is not
        // read (A7).
        const ceModal2 = await openCopyediting(cePage, press.path, id);
        await deleteFileRow(cePage, ceModal2, LISTS.copyedited, fileName);
        await expectFiles(ceModal2, LISTS.copyedited, []);

        // Control: the Copyeditor's screen never offers the decisions.
        await expectAboveParticipants(ceModal2, []);
        await expectNoDecisionButtons(ceModal2);
    });

    test('S5: the "Upload/Select Files" window on "Draft Files"', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u32s5');
        const submissionFile = 'article.pdf';
        const copyedited = `copyedited-${tag}.txt`;
        const attached = `attached-${tag}.txt`;
        const uploaded = `draft-${tag}.txt`;
        const cancelled = `cancelled-${tag}.txt`;
        const press = await seedScratchPress(ompApi, tag);
        const {id} = await press.submission({files: [{file: submissionFile}]});

        // The given: one copyedited file, one discussion with a file
        // attached, one submission file (seeded), "Draft Files" empty.
        const page = await (await asUser(press.editor.username)).newPage();
        const prompts = new PagePrompts(page);
        await uploadIntoList(page, await openCopyediting(page, press.path, id), LISTS.copyedited, copyedited);
        const discussions = copyeditingDiscussions(page, press.path);
        await discussions.gotoEditorial(id, COPYEDITING_MENU_KEY);
        const form = await discussions.openAdd();
        await form.subject().fill('Figure to place');
        await form.message.type('Where does the figure go?');
        await form.tick(press.author.name);
        await form.files.upload(
            {name: attached, mimeType: 'text/plain', buffer: Buffer.from(`Discussion file ${attached}`)},
            attached
        );
        await form.okExpectSaved();
        let modal = await openCopyediting(page, press.path, id);
        await discussions.expectNames(['Figure to place']);
        await expectFiles(modal, LISTS.draft, []);
        await selectStage(modal, 'Submission');
        await expectFiles(modal, 'Submission Files', [submissionFile]);
        const submissionNumber = await rowNumber(fileRow(modal, 'Submission Files', submissionFile));

        // The window: titled "Upload/Select Files" (read by the page
        // object), one group "Copyediting" with the copyedited file and the
        // discussion's, both boxes clear.
        modal = await openCopyediting(page, press.path, id);
        let window = await openSelectWindow(page, modal, LISTS.draft);
        await expectWindowGroups(window, {Copyediting: {[copyedited]: false, [attached]: false}});

        // "Show files from all accessible workflow stages.": the files
        // regroup under the stages, the submission file under its own.
        await showAllStages(page, window);
        await expectWindowGroups(window, {
            Submission: {[submissionFile]: false},
            'Internal Review': {},
            'External Review': {},
            Copyediting: {[copyedited]: false, [attached]: false},
            Production: {},
        });

        // A file from another stage: ticked and saved, it is a new row in
        // "Draft Files" with a different "No"; the Submission stage keeps
        // its own.
        await windowFileBox(window, submissionFile).check();
        await saveSelectWindow(page, window);
        await expectFiles(modal, LISTS.draft, [submissionFile]);
        expect(await rowNumber(fileRow(modal, LISTS.draft, submissionFile))).not.toBe(submissionNumber);
        await selectStage(modal, 'Submission');
        await expectFiles(modal, 'Submission Files', [submissionFile]);
        expect(await rowNumber(fileRow(modal, 'Submission Files', submissionFile))).toBe(submissionNumber);

        // "Upload File" from the window: the wizard "Upload File" with its
        // steps; the new file, ticked, joins "Draft Files".
        await selectStage(modal, 'Copyediting');
        window = await openSelectWindow(page, modal, LISTS.draft);
        await uploadInSelectWindow(page, window, uploaded, {
            expectTitle: UPLOAD_WIZARD_TITLES[LISTS.draft],
            tick: true,
        });
        await saveSelectWindow(page, window);
        await expectFiles(modal, LISTS.draft, [submissionFile, uploaded]);

        // Opened again: the file ticked and saved opens ticked, the
        // copyedited file still clear.
        window = await openSelectWindow(page, modal, LISTS.draft);
        await expect(windowFileBox(window, uploaded)).toBeChecked();
        await expect(windowFileBox(window, copyedited)).not.toBeChecked();

        // An upload in that window, then its "Cancel": no question, and the
        // file is in "Draft Files" as well.
        await uploadInSelectWindow(page, window, cancelled);
        await cancelSelectWindow(page, window);
        await expectFiles(modal, LISTS.draft, [submissionFile, uploaded, cancelled]);

        // Control: a tick dropped by the window's "Cancel": no question,
        // and the same rows, on the page and loaded again.
        window = await openSelectWindow(page, modal, LISTS.draft);
        await windowFileBox(window, copyedited).check();
        await cancelSelectWindow(page, window);
        await expectFiles(modal, LISTS.draft, [submissionFile, uploaded, cancelled]);
        expect(prompts.count(), 'the browser asked nothing on the way').toBe(0);
        await expectFiles(await reloadEntry(page, 'Copyediting'), LISTS.draft, [submissionFile, uploaded, cancelled]);
    });

    test('S6: "Send To Production"', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u32s6');
        const draft = `draft-${tag}.txt`;
        const copyedited = `copyedited-${tag}.txt`;
        const press = await seedScratchPress(ompApi, tag, ['productionEditor']);
        const first = await press.submission();
        const second = await press.submission({suffix: 'b'});

        // The given: one file in each list of the first monograph, and the
        // second with its Author taken off "Participants".
        const page = await (await asUser(press.editor.username)).newPage();
        await openCopyediting(page, press.path, second.id);
        const participants = new ParticipantsPanel(page, press.path);
        const removal = await participants.openRemove(press.author.name);
        await removal.ok();
        await expect(participants.row(press.author.name)).toHaveCount(0);
        await expect(participants.row(press.editor.name)).toHaveCount(1);
        await uploadIntoList(page, await openCopyediting(page, press.path, first.id), LISTS.draft, draft);
        await uploadIntoList(page, await openCopyediting(page, press.path, first.id), LISTS.copyedited, copyedited);

        // Control: before the decision the entry offers both buttons and
        // shows no status box (the panels are read exactly).
        const modal = await openCopyediting(page, press.path, first.id);
        await expectDecisionButtons(modal);
        await expectPanelHeadings(modal, PANELS);
        await expect(statusHeading(modal)).toHaveCount(0);

        // The wizard: "Notify Authors", then "Select Files" with the
        // copyedited file ticked and the draft file not; the completion
        // dialog; the bubble reads "Production".
        await startSendToProduction(page, modal);
        await expect(wizardFileBox(wizardFileList(page, 'Copyedited'), copyedited)).toBeChecked();
        await expect(wizardFileBox(wizardFileList(page, LISTS.draft), draft)).not.toBeChecked();
        await recordAndExpectCompletion(page, {
            title: COMPLETIONS.sentToProduction.title,
            message: COMPLETIONS.sentToProduction.message(first.title),
        });
        const landed = await viewSubmissionSummary(page);
        await expectStageLabel(landed, 'Production');

        // "Production Ready Files" holds the copyedited file, not the draft.
        await expectFiles(landed, PRODUCTION_READY, [copyedited]);

        // The "Copyediting" entry after the move, from the workflow menu and
        // loaded again: the lists and the panel "Copyediting Discussions"
        // under the status box, no buttons, no notice; the lists keep
        // "Upload/Select Files" and their row menus, the panel "Add
        // discussion".
        const discussions = copyeditingDiscussions(page, press.path);
        const expectEntryAfterMove = async (entry) => {
            await expectPanelHeadings(entry, ['Status', ...PANELS]);
            await expectPlainStatus(entry, STAGE_STATUS.inProduction);
            await expectAboveParticipants(entry, []);
            await expectNoDecisionButtons(entry);
            await expectNoNotice(entry);
            for (const [list, file] of [[LISTS.draft, draft], [LISTS.copyedited, copyedited]]) {
                await expectFiles(entry, list, [file]);
                await expect(uploadSelectButton(entry, list)).toBeVisible();
                await expect(rowMenuButton(fileRow(entry, list, file))).toBeVisible();
            }
            await expect(discussions.addLink()).toBeVisible();
        };
        await selectStage(landed, 'Copyediting');
        await expectEntryAfterMove(landed);
        await expectEntryAfterMove(await reloadEntry(page, 'Copyediting'));

        // The Author's mailbox.
        await pkpMail.find({to: press.author.email, subject: AUTHOR_MAILS.sentToProduction});

        // The second monograph, nobody there as Author, as the Production
        // editor assigned to neither: "Cancel Copyediting" shows its
        // heading, "Cancel" and "Record Decision", no "Notify Authors" and
        // no email; it is left unrecorded.
        const pePage = await (await asUser(press.productionEditor.username)).newPage();
        const peModal = await openCopyediting(pePage, press.path, second.id);
        await expectDecisionButtons(peModal);
        await startCancelCopyediting(pePage, peModal, {author: false});

        // "Send To Production" opens on "Select Files" and closes with the
        // same message.
        const peModal2 = await openCopyediting(pePage, press.path, second.id);
        await expectStageLabel(peModal2, 'Copyediting');
        await startSendToProduction(pePage, peModal2, {author: false});
        await recordAndExpectCompletion(pePage, {
            title: COMPLETIONS.sentToProduction.title,
            message: COMPLETIONS.sentToProduction.message(second.title),
        });
        await expectStageLabel(await viewSubmissionSummary(pePage), 'Production');
    });

    test('S7: "Cancel Copyediting" after a review round', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u32s7');
        const draft = `draft-${tag}.txt`;
        const press = await seedScratchPress(ompApi, tag, ['reviewer']);
        const first = await press.submission();
        const reviewed = await press.submission({
            suffix: 'b',
            reviewRounds: [
                {
                    stage: 'external',
                    reviewers: [{username: press.reviewer.username, status: 'completed', confirmed: true}],
                },
            ],
        });

        // The given: one file in "Draft Files". Control: the entry lists it
        // and offers both buttons.
        const page = await (await asUser(press.editor.username)).newPage();
        await uploadIntoList(page, await openCopyediting(page, press.path, first.id), LISTS.draft, draft);
        const modal = await openCopyediting(page, press.path, first.id);
        await expectFiles(modal, LISTS.draft, [draft]);
        await expectDecisionButtons(modal);

        // The wizard: one page, "Notify Authors", headed "Cancel
        // Copyediting" under a breadcrumb ending the same (read by the page
        // object); the completion dialog.
        await startCancelCopyediting(page, modal);
        await recordAndExpectCompletion(page, {
            title: COMPLETIONS.sentBack.title,
            message: COMPLETIONS.sentBack.message(first.title),
        });

        // Where it lands: External Review, Round 1, waiting for reviewers.
        const landed = await viewSubmissionSummary(page);
        await expect(landed.getByRole('heading', {name: 'Workflow: External Review (Round 1)'})).toBeVisible();
        await expectStageLabel(landed, 'External Review (Round 1)');
        await expectRoundStatus(landed, 1, STATUS.waiting);

        // The "Copyediting" entry: the not-initiated box with "Participants"
        // to its right, and no file list or any other panel.
        await selectStage(landed, 'Copyediting');
        await expectPlainStatus(landed, STAGE_STATUS.notInitiated);
        await expectPanelHeadings(landed, ['Status', 'Participants']);
        await expect(listHeading(landed, LISTS.draft)).toHaveCount(0);
        await expect(listHeading(landed, LISTS.copyedited)).toHaveCount(0);

        // The Author's "Copyediting" entry: the same box alone.
        const auPage = await (await asUser(press.author.username)).newPage();
        const auModal = await openAuthorView(auPage, press.path, first.id);
        await selectStage(auModal, 'Copyediting');
        await expectPlainStatus(auModal, STAGE_STATUS.notInitiated);
        await expectPanelHeadings(auModal, ['Status']);
        await expect(participantsHeading(auModal)).toHaveCount(0);

        // The Author's mailbox.
        await pkpMail.find({to: press.author.email, subject: AUTHOR_MAILS.sentBack, contains: first.title});

        // The round whose one review was confirmed: Round 1 too, "Returned
        // back to review.".
        await startCancelCopyediting(page, await openCopyediting(page, press.path, reviewed.id));
        await recordAndExpectCompletion(page, {
            title: COMPLETIONS.sentBack.title,
            message: COMPLETIONS.sentBack.message(reviewed.title),
        });
        const landedB = await viewSubmissionSummary(page);
        await expectStageLabel(landedB, 'External Review (Round 1)');
        await expectRoundStatus(landedB, 1, RETURNED_TO_REVIEW);
    });

    test("S8: the author's view", async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u32s8');
        const copyedited = `copyedited-${tag}.txt`;
        const seeded = await seedMonograph(ompApi, tag, {decisions: VIA_REVIEW});

        // The given: one copyedited file, uploaded by the Press Editor.
        const edPage = await (await asUser('editor.diana')).newPage();
        await uploadIntoList(
            edPage,
            await openCopyediting(edPage, PK, seeded.submissionId),
            LISTS.copyedited,
            copyedited
        );

        // The Author: the discussions panel and, under it, "Copyedited
        // Files" with its description and the file; no "Upload/Select
        // Files" and no row menu. Nothing else shows: no "Draft Files", no
        // "Participants", no notice box (the headings are read exactly).
        const auPage = await (await asUser('author.alex')).newPage();
        const auModal = await openAuthorCopyediting(auPage, PK, seeded.submissionId);
        await expectPanelHeadings(auModal, [DISCUSSIONS_PANEL, LISTS.copyedited]);
        await expect(listDescription(auModal, LISTS.copyedited)).toBeVisible();
        await expectFiles(auModal, LISTS.copyedited, [copyedited]);
        await expect(uploadSelectButton(auModal, LISTS.copyedited)).toHaveCount(0);
        await expect(rowMenuButton(fileRow(auModal, LISTS.copyedited, copyedited))).toHaveCount(0);
        await expect(listHeading(auModal, LISTS.draft)).toHaveCount(0);
        await expect(participantsHeading(auModal)).toHaveCount(0);
        await expectNoNotice(auModal);
        for (const label of Object.values(COPYEDITING_DECISIONS)) {
            await expect(auModal.getByRole('button', {name: label})).toHaveCount(0);
        }

        // The file's name downloads the file.
        const {download} = await captureDownload(auPage, () => fileLink(auModal, LISTS.copyedited, copyedited).click());
        expect(download.suggestedFilename()).toMatch(/\.txt$/);

        // Control: the Press Editor's screen of the same submission.
        const edModal = await openCopyediting(edPage, PK, seeded.submissionId);
        await expectPanelHeadings(edModal, PANELS);
        await expect(uploadSelectButton(edModal, LISTS.copyedited)).toBeVisible();
        await expect(rowMenuButton(fileRow(edModal, LISTS.copyedited, copyedited))).toBeVisible();
        await expectDecisionButtons(edModal);
    });

    test('S9: "Cancel Copyediting" after an internal round only (OMP1)', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u32s9');
        // The first monograph was accepted from its Internal Review round;
        // the second had an internal and then an external round.
        const internalOnly = await seedMonograph(ompApi, tag, {
            decisions: ['sendInternalReview', 'acceptFromInternal'],
        });
        const both = await seedMonograph(ompApi, `${tag}b`, {
            decisions: ['sendInternalReview', 'sendExternalReview', 'accept'],
        });

        // "Cancel Copyediting" on the first (its page's heading is read by
        // the page object): Internal Review, Round 1, waiting.
        const page = await (await asUser('editor.diana')).newPage();
        const modal = await openCopyediting(page, PK, internalOnly.submissionId);
        await expectStageLabel(modal, 'Copyediting');
        await startCancelCopyediting(page, modal);
        await recordAndExpectCompletion(page, {
            title: COMPLETIONS.sentBack.title,
            message: COMPLETIONS.sentBack.message(`Submission ${tag}`),
        });
        const landed = await viewSubmissionSummary(page);
        await expect(landed.getByRole('heading', {name: 'Workflow: Internal Review (Round 1)'})).toBeVisible();
        await expectStageLabel(landed, 'Internal Review (Round 1)');
        await expectRoundStatus(landed, 1, STATUS.waiting);

        // Control: the second, sent back alike, lands on External Review.
        const modalB = await openCopyediting(page, PK, both.submissionId);
        await expectStageLabel(modalB, 'Copyediting');
        await startCancelCopyediting(page, modalB);
        await recordAndExpectCompletion(page, {
            title: COMPLETIONS.sentBack.title,
            message: COMPLETIONS.sentBack.message(`Submission ${tag}b`),
        });
        const landedB = await viewSubmissionSummary(page);
        await expect(landedB.getByRole('heading', {name: 'Workflow: External Review (Round 1)'})).toBeVisible();
        await expectStageLabel(landedB, 'External Review (Round 1)');
    });
});
