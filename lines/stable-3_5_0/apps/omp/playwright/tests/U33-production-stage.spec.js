// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U33-production-stage.spec.js
 *
 * U33 — Production stage, the OMP suite of stable-3_5_0 (spec:
 * lines/stable-3_5_0/docs/specs/U33-production-stage.md). One test per
 * canonical scenario the spec runs on a press, in the press's own words
 * (Press Manager, Press Editor, Series Editor, monograph): the common
 * scenarios 1–5 and the press-only scenario 7 (the press's notice box,
 * OMP1). Scenario 6 is OJS's, 8 and 9 OPS's.
 *
 * Not covered, by register ID (the spec's Coverage section is the record
 * of everything else left out): A3, A6, OMP2.
 *
 * Seeding: scenario endpoints only; a monograph at Production is
 * `['skipInternalReview', 'accept', 'sendToProduction']` (footnote s; the
 * press's route through an external round), and one published from there has
 * `published: true` beside them. S1, S2, S5 and S7 ride the read-only
 * `publicknowledge` press in series `monographs`, whose submit-time
 * auto-assignment enrols `editor.diana`, the assigned Press Editor;
 * `manager.maya` is the unassigned Press Manager. S3 and S4 read a mailbox
 * and run each on a scratch press with throwaway accounts (Mailpit is shared
 * across fleets: every mail claim is scoped by a recipient address naming app
 * and test, A8), the editor assigned in the seed since a scratch press
 * auto-assigns nobody. No key seeds a file of "Copyedited Files", so S2 and
 * S4 upload theirs through its window. Every absence is a settled read paired
 * with a positive control on the same screen (M4, M6). Everything runs in the
 * parallel `omp` project.
 */
const fs = require('fs');
const {test, expect} = require('../support/fixtures.js');
const {
    actionsRegion,
    decisionButton,
    primaryRegion,
    expectPlainStatus,
    assignParticipant,
    expectStageLabel,
    expectPanelHeadings,
} = require('../pages/ReviewStagePages.js');
const {
    LISTS,
    COMPLETIONS,
    PRODUCTION_READY,
    STAGE_STATUS,
    openCopyediting,
    selectStage,
    expectNoNotice,
    statusHeading,
    listHeading,
    expectFiles,
    expectFileCells,
    participantsHeading,
    assignButton,
    uploadIntoList,
    viewSubmissionSummary,
    startSendToProduction,
    wizardFileBox,
    recordAndExpectCompletion,
    expectDecisionButtons: expectCopyeditingButtons,
} = require('../pages/CopyeditingStagePages.js');
const {
    PRODUCTION_DECISIONS,
    PRESS_NOTICES,
    PRODUCTION_STATUS,
    PRODUCTION_DISCUSSIONS,
    SENT_BACK_TO_COPYEDITING,
    READY_FOR_PRODUCTION,
    expectEntryHeading,
    openProduction,
    openAuthorProduction,
    expectLanguageLineFirst,
    pressNoticeHeading,
    expectPressNotice,
    expectNoJournalNotice,
    expectNotInitiated,
    productionListDescription,
    uploadButton,
    openUploadWizard,
    completeProductionUpload,
    downloadFile,
    downloadAll,
    productionDiscussions,
    expectBothButtons,
    expectScheduleAlone,
    expectScheduleHighlighted,
    recommendationControls,
    pressScheduleForPublication,
    startBackToCopyediting,
} = require('../pages/ProductionStagePages.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {zipEntryNames} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');

const PK = 'publicknowledge';

/** The press's route into Copyediting through an external round, and on to Production (footnote s). */
const TO_COPYEDITING = ['skipInternalReview', 'accept'];
const TO_PRODUCTION = [...TO_COPYEDITING, 'sendToProduction'];

/** The entry's headings, main column then right-hand column, on an active monograph (Rules 1, 3d). */
const PANELS = [PRODUCTION_READY, PRODUCTION_DISCUSSIONS, 'Participants'];
const ACTIVE_HEADINGS = [PRESS_NOTICES.awaiting.heading, ...PANELS];
const PUBLISHED_HEADINGS = ['Status', PRESS_NOTICES.catalog.heading, ...PANELS];

/** Parallel-safe unique tag: single alphanumeric token, ≤32 chars. */
function makeTag(testInfo, scenarioKey) {
    const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6);
    return `${scenarioKey}ompw${testInfo.parallelIndex}${rand}`;
}

/**
 * Seed a monograph on publicknowledge in series `monographs` (submit-time
 * auto-assignment enrols the seeded Press Editor), at Production unless
 * `spec.decisions` says otherwise.
 */
async function seedMonograph(ompApi, tag, spec = {}) {
    return ompApi.createSubmission({
        tag,
        context: PK,
        submitter: 'author.alex',
        series: 'monographs',
        decisions: TO_PRODUCTION,
        ...spec,
    });
}

/** The throwaway people a scratch press can have: seed role and family name by key. */
const PEOPLE = {
    editor: ['editor', 'Editor'],
    author: ['author', 'Author'],
    layoutA: ['layoutEditor', 'Layout'],
    layoutB: ['layoutEditor', 'Layout'],
};

/**
 * A scratch press with initials and throwaway accounts (a Press Editor, an
 * Author and the `extra` ones, keys of PEOPLE), each as `{username, name,
 * familyName, email}` under its key, and one monograph of its Author with the
 * editor assigned.
 */
async function seedScratchPress(ompApi, tag, {extra = [], decisions = TO_PRODUCTION} = {}) {
    const acronym = tag.toUpperCase();
    /** @type {Record<string, {username: string, name: string, familyName: string, email: string}>} */
    const people = {};
    const users = ['editor', 'author', ...extra].map((key, i) => {
        const [role, familyName] = PEOPLE[key];
        const givenName = `P${i}${tag}`;
        const username = `${tag}p${i}`;
        const email = `${username}@mail.test`;
        people[key] = {username, name: `${givenName} ${familyName}`, familyName, email};
        return {username, roles: [role], givenName, familyName, email};
    });
    await ompApi.createContext({tag, context: {acronym}, users});
    const seeded = await ompApi.createSubmission({
        tag,
        context: tag,
        submitter: people.author.username,
        decisions,
        participants: [{username: people.editor.username, role: 'editor'}],
    });
    return {path: tag, acronym, ...people, id: seeded.submissionId, title: `Submission ${tag}`};
}

/** The signed-in person's Tasks window, opened from the header of their dashboard. */
async function openTasks(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/en/dashboard/editorial`);
    const tasks = new TasksPanel(page);
    await tasks.open();
    await tasks.expectSettled();
    return tasks;
}

/** "Send To Production" with the copyedited file ticked, recorded; returns the entry it lands on. */
async function sendToProduction(page, modal, {fileName, title}) {
    await startSendToProduction(page, modal);
    await wizardFileBox(page, fileName).setChecked(true);
    await recordAndExpectCompletion(page, {
        title: COMPLETIONS.sentToProduction.title,
        message: COMPLETIONS.sentToProduction.message(title),
    });
    const landed = await viewSubmissionSummary(page);
    await expectEntryHeading(landed, 'Workflow: Production');
    return landed;
}

test.describe('Production stage (U33)', () => {
    test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(300_000));

    test('S1: open a monograph at Production', {tag: '@smoke'}, async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u33s1');
        // `sectioneditor.omar`, auto-assigned in `monographs`, is limited to
        // recommendations; a second monograph is published from Production.
        const seeded = await seedMonograph(ompApi, tag, {
            participants: [{username: 'sectioneditor.omar', role: 'sectionEditor', recommendOnly: true}],
        });
        const published = await seedMonograph(ompApi, `${tag}p`, {published: true});

        // The Press Editor: the bubble; top to bottom the language line, the
        // notice, the list with its line, the discussions panel; then
        // "Participants" (the headings are read exactly).
        const page = await (await asUser('editor.diana')).newPage();
        const modal = await openProduction(page, PK, seeded.submissionId);
        await expectStageLabel(modal, 'Production');
        await expectLanguageLineFirst(modal, 'English');
        await expectPanelHeadings(modal, ACTIVE_HEADINGS);
        await expect(productionListDescription(modal)).toBeVisible();

        // The notice box, and no journal notice beside it (OMP1).
        await expectNoJournalNotice(modal, {beside: PRESS_NOTICES.awaiting});

        // The buttons above "Participants": "Schedule For Publication",
        // highlighted, then "Back To Copyediting".
        await expectBothButtons(modal);
        await expectScheduleHighlighted(modal);

        // Control: no status box above the list; the notice takes that slot.
        await expect(statusHeading(modal)).toHaveCount(0);

        // "Schedule For Publication": "Title & Abstract" opens; "Production"
        // selected again is as before, since the button records no decision.
        await pressScheduleForPublication(modal);
        await selectStage(modal, 'Production');
        await expectStageLabel(modal, 'Production');
        await expectPanelHeadings(modal, ACTIVE_HEADINGS);
        await expectBothButtons(modal);

        // The Press Manager not assigned: the same panels, both buttons and
        // the same box.
        const mayaPage = await (await asUser('manager.maya')).newPage();
        const mayaModal = await openProduction(mayaPage, PK, seeded.submissionId);
        await expectPanelHeadings(mayaModal, ACTIVE_HEADINGS);
        await expectPressNotice(mayaModal, PRESS_NOTICES.awaiting);
        await expectBothButtons(mayaModal);

        // The recommending Series Editor: the panels under the same box,
        // "Upload", "Assign" and "Schedule For Publication" alone; no "Back
        // To Copyediting" and no recommendation control (A1 ❓).
        const omarPage = await (await asUser('sectioneditor.omar')).newPage();
        const omarModal = await openProduction(omarPage, PK, seeded.submissionId);
        await expectPanelHeadings(omarModal, ACTIVE_HEADINGS);
        await expectPressNotice(omarModal, PRESS_NOTICES.awaiting);
        await expect(uploadButton(omarModal)).toBeVisible();
        await expect(assignButton(omarModal)).toBeVisible();
        await expectScheduleAlone(omarModal);
        await expect(recommendationControls(omarModal)).toHaveCount(0);

        // The published monograph: "Submission published." above the
        // "Catalog Management" box and the panels; "Schedule For
        // Publication" still offered (A5 ❓). What else stands beside it is
        // not read: U24's Rule 18e records that offer as a fault.
        const pubModal = await openProduction(page, PK, published.submissionId);
        await expectPlainStatus(pubModal, PRODUCTION_STATUS.published);
        await expectPanelHeadings(pubModal, PUBLISHED_HEADINGS);
        await expectPressNotice(pubModal, PRESS_NOTICES.catalog);
        await expect(decisionButton(pubModal, PRODUCTION_DECISIONS.schedule)).toBeVisible();
    });

    test('S2: arrive through "Send To Production"', async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u33s2');
        const copyedited = `copyedited-${tag}.txt`;
        const seeded = await seedMonograph(ompApi, tag, {decisions: TO_COPYEDITING});

        // The given: one file in "Copyedited Files", none in "Draft Files".
        const page = await (await asUser('editor.diana')).newPage();
        await uploadIntoList(
            page,
            await openCopyediting(page, PK, seeded.submissionId),
            LISTS.copyedited,
            copyedited
        );
        const modal = await openCopyediting(page, PK, seeded.submissionId);
        await expectStageLabel(modal, 'Copyediting');
        await expectFiles(modal, LISTS.copyedited, [copyedited]);
        await expectFiles(modal, LISTS.draft, []);

        // The "Production" entry before the decision: the not-initiated box,
        // neither button, no list, no "Awaiting approval." box.
        await selectStage(modal, 'Production');
        await expectNotInitiated(modal);

        // "Send To Production" with the copyedited file ticked: the bubble
        // reads "Production" and the entry lists the file with its four cells.
        await selectStage(modal, 'Copyediting');
        const landed = await sendToProduction(page, modal, {fileName: copyedited, title: `Submission ${tag}`});
        await expectStageLabel(landed, 'Production');
        await expectFiles(landed, PRODUCTION_READY, [copyedited]);
        await expectFileCells(landed, PRODUCTION_READY, copyedited);

        // The notice now reads "Awaiting approval." (OMP1); both buttons.
        await expectNoJournalNotice(landed, {beside: PRESS_NOTICES.awaiting});
        await expectBothButtons(landed);

        // Control: no status box above the list, where the not-initiated box
        // stood before (the headings are read exactly).
        await expectPanelHeadings(landed, ACTIVE_HEADINGS);
        await expect(statusHeading(landed)).toHaveCount(0);

        // The "Copyediting" entry after the decision: no notice box above
        // "Draft Files", under the stage's status box.
        await selectStage(landed, 'Copyediting');
        await expectPlainStatus(landed, STAGE_STATUS.inProduction);
        await expectFiles(landed, LISTS.copyedited, [copyedited]);
        await expect(listHeading(landed, LISTS.draft)).toBeVisible();
        await expectNoNotice(landed);
    });

    test('S3: assign a Layout Editor with "Ready for Production"', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u33s3');
        const fileName = `layout-${tag}.txt`;
        const content = `Production ready file ${tag}`;
        const press = await seedScratchPress(ompApi, tag, {extra: ['layoutA', 'layoutB']});
        const {editor, author, layoutA, layoutB} = press;
        const subject = READY_FOR_PRODUCTION.subject(press.id, press.acronym);

        // The given: no file and no discussion on the stage.
        const page = await (await asUser(editor.username)).newPage();
        const modal = await openProduction(page, press.path, press.id);
        const discussions = productionDiscussions(page, press.path);
        await discussions.expectOpen();
        await discussions.expectEmpty();
        await expectFiles(modal, PRODUCTION_READY, []);

        // "Assign" with the message left empty: the first Layout Editor; the
        // box reads "Awaiting approval." (OMP1).
        await assignParticipant(page, modal, {
            group: 'Layout Editor',
            query: layoutA.name.split(' ')[0],
            resultName: layoutA.name,
        });
        await expectPressNotice(modal, PRESS_NOTICES.awaiting);

        // "Assign" with "Ready for Production": the second Layout Editor; the
        // same box on the same page, and loaded again the panel lists the
        // discussion under the email's subject, the only one on the stage.
        const modal2 = await openProduction(page, press.path, press.id);
        await assignParticipant(page, modal2, {
            group: 'Layout Editor',
            query: layoutB.name.split(' ')[0],
            resultName: layoutB.name,
            template: READY_FOR_PRODUCTION.template,
        });
        await expectPressNotice(modal2, PRESS_NOTICES.awaiting);
        await discussions.reload();
        await discussions.expectNames([subject]);
        await expectNoJournalNotice(modal2, {beside: PRESS_NOTICES.awaiting});

        // The second Layout Editor's mailbox: the email from the assigning
        // editor, ending with the reply line and the unsubscribe link.
        const mail = await pkpMail.find({to: layoutB.email, subject});
        expect(mail.Subject).toBe(subject);
        expect(mail.From.Address).toBe(editor.email);
        const full = await pkpMail.fullMessage(mail.ID);
        const replyName = `#${press.id} ${author.familyName}`;
        expect(full.Text.replace(/\s+/g, ' ').trim()).toMatch(
            new RegExp(`Reply to this comment at ${replyName} \\( ?\\S+ ?\\) or unsubscribe \\( ?\\S+ ?\\) from emails sent by [^]*$`)
        );
        expect(pkpMail.extractLink(full.HTML, /^unsubscribe$/)).toBeTruthy();

        // Its "#{id} …" link opens the submission's workflow.
        const replyLink = pkpMail.extractLink(full.HTML, new RegExp(`^${replyName}$`));
        expect(replyLink, 'the reply link').toBeTruthy();
        const replyUrl = new URL(replyLink);
        const lePage = await (await asUser(layoutB.username)).newPage();
        await lePage.goto(replyUrl.pathname + replyUrl.search);
        await expect(lePage).toHaveURL(new RegExp(`workflowSubmissionId=${press.id}\\b`));
        await expectEntryHeading(lePage.locator('[data-cy="active-modal"]').first(), 'Workflow: Production');

        // The second Layout Editor's Tasks panel: the discussion's row and
        // the task's; "Delete" on the task leaves the discussion's (A2 ❓).
        const tasks = await openTasks(lePage, press.path);
        const discussionRow = tasks.rowsOpening(READY_FOR_PRODUCTION.discussionRow(editor.name, subject));
        const taskRow = tasks.row(READY_FOR_PRODUCTION.task(press.title));
        await expect(discussionRow).toHaveCount(1);
        await expect(taskRow).toHaveCount(1);
        await expect(tasks.rows()).toHaveCount(2);
        await tasks.box(taskRow).check();
        await tasks.act('Delete');
        await expect(taskRow).toHaveCount(0);
        await expect(discussionRow).toHaveCount(1);

        // The second Layout Editor's stage: the three panels, "Upload" and
        // "Schedule For Publication" alone, no "Back To Copyediting".
        const leModal = await openProduction(lePage, press.path, press.id);
        await expectPanelHeadings(leModal, ACTIVE_HEADINGS);
        await expect(uploadButton(leModal)).toBeVisible();
        await expectScheduleAlone(leModal);

        // "Upload": the wizard with its title and three steps (read by the
        // page object); "Complete" lists the file at once with its four cells.
        const wizard = await openUploadWizard(lePage, leModal);
        await completeProductionUpload(lePage, leModal, wizard, {fileName, content});
        await expectFiles(leModal, PRODUCTION_READY, [fileName]);
        await expectFileCells(leModal, PRODUCTION_READY, fileName);

        // The file's name downloads it; "Download All Files" one zip with it.
        const file = await downloadFile(lePage, leModal, fileName);
        expect(fs.readFileSync(await file.path(), 'utf8')).toBe(content);
        const zip = await downloadAll(lePage, leModal);
        expect(zip.suggestedFilename()).toMatch(/\.zip$/);
        expect(await zipEntryNames(zip)).toHaveLength(1);

        // The Press Editor's screen after the upload: the file listed under
        // the same box.
        const modal3 = await openProduction(page, press.path, press.id);
        await expectFiles(modal3, PRODUCTION_READY, [fileName]);
        await expectPressNotice(modal3, PRESS_NOTICES.awaiting);

        // Control: the first Layout Editor, assigned before the second,
        // received no email, bounded by the second's, and has no Tasks row.
        await pkpMail.expectNone({to: layoutA.email, afterControl: {to: layoutB.email, subject}});
        const firstPage = await (await asUser(layoutA.username)).newPage();
        const firstTasks = await openTasks(firstPage, press.path);
        await expect(firstTasks.noItems()).toBeVisible();
        await expect(firstTasks.rows()).toHaveCount(0);
    });

    test('S4: "Back To Copyediting"', async ({ompApi, asUser, pkpMail}, testInfo) => {
        const tag = makeTag(testInfo, 'u33s4');
        const copyedited = `copyedited-${tag}.txt`;
        const press = await seedScratchPress(ompApi, tag, {decisions: TO_COPYEDITING});

        // The given: one copyedited file, sent to production with it ticked.
        const page = await (await asUser(press.editor.username)).newPage();
        await uploadIntoList(
            page,
            await openCopyediting(page, press.path, press.id),
            LISTS.copyedited,
            copyedited
        );
        const landed = await sendToProduction(page, await openCopyediting(page, press.path, press.id), {
            fileName: copyedited,
            title: press.title,
        });
        await expectStageLabel(landed, 'Production');

        // Control: before the decision the entry lists the file, shows the
        // discussions panel under it and offers both buttons, under the
        // "Awaiting approval." box.
        await expectPanelHeadings(landed, ACTIVE_HEADINGS);
        await expectPressNotice(landed, PRESS_NOTICES.awaiting);
        await expectFiles(landed, PRODUCTION_READY, [copyedited]);
        await expectBothButtons(landed);

        // The wizard: the "Notify Authors" page alone (read by the page
        // object); the completion dialog.
        await startBackToCopyediting(page, landed);
        await recordAndExpectCompletion(page, {
            title: SENT_BACK_TO_COPYEDITING.title,
            message: SENT_BACK_TO_COPYEDITING.message(press.title),
        });

        // Where it lands: the bubble reads "Copyediting"; the entry shows
        // both lists with the files they held and both its buttons.
        const back = await viewSubmissionSummary(page);
        await expectEntryHeading(back, 'Workflow: Copyediting');
        await expectStageLabel(back, 'Copyediting');
        await expectFiles(back, LISTS.copyedited, [copyedited]);
        await expectFiles(back, LISTS.draft, []);
        await expectCopyeditingButtons(back);

        // The "Production" entry: the not-initiated box and "Participants"
        // with its "Assign", and nothing else.
        await selectStage(back, 'Production');
        await expectNotInitiated(back);

        // The Author's mailbox.
        await pkpMail.find({to: press.author.email, subject: SENT_BACK_TO_COPYEDITING.authorMail});
    });

    test("S5: the author's view", async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u33s5');
        const seeded = await seedMonograph(ompApi, tag);

        // The Author: the language line, the "Awaiting approval." box (OMP1)
        // and the discussions panel, three blocks and nothing else: no list,
        // no "Participants", no button.
        const auPage = await (await asUser('author.alex')).newPage();
        const auModal = await openAuthorProduction(auPage, PK, seeded.submissionId);
        await productionDiscussions(auPage, PK).expectOpen();
        await expectLanguageLineFirst(auModal, 'English');
        await expectPanelHeadings(auModal, [PRESS_NOTICES.awaiting.heading, PRODUCTION_DISCUSSIONS]);
        await expectNoJournalNotice(auModal, {beside: PRESS_NOTICES.awaiting});
        await expect(primaryRegion(auModal).locator(':scope > *')).toHaveCount(3);
        await expect(listHeading(auModal, PRODUCTION_READY)).toHaveCount(0);
        await expect(uploadButton(auModal)).toHaveCount(0);
        await expect(participantsHeading(auModal)).toHaveCount(0);
        await expect(actionsRegion(auModal).locator('button, a')).toHaveCount(0);
        for (const label of Object.values(PRODUCTION_DECISIONS)) {
            await expect(auModal.locator('button, a').filter({hasText: label})).toHaveCount(0);
        }

        // Control: the Press Editor's screen of the same monograph.
        const edPage = await (await asUser('editor.diana')).newPage();
        const edModal = await openProduction(edPage, PK, seeded.submissionId);
        await expectPanelHeadings(edModal, ACTIVE_HEADINGS);
        await expect(uploadButton(edModal)).toBeVisible();
        await expectBothButtons(edModal);
    });

    test("S7: the press's notice box (OMP1)", async ({ompApi, asUser}, testInfo) => {
        const tag = makeTag(testInfo, 'u33s7');
        const seeded = await seedMonograph(ompApi, tag, {
            participants: [{username: 'layouteditor.leo', role: 'layoutEditor'}],
        });
        const published = await seedMonograph(ompApi, `${tag}p`, {published: true});

        // The Press Editor, the Press Manager not assigned and the Layout
        // Editor: "Awaiting approval." with its sentence above "Production
        // Ready Files"; on each screen neither of the journal's notices.
        const edPage = await (await asUser('editor.diana')).newPage();
        const mayaPage = await (await asUser('manager.maya')).newPage();
        const leoPage = await (await asUser('layouteditor.leo')).newPage();
        for (const page of [edPage, mayaPage, leoPage]) {
            const modal = await openProduction(page, PK, seeded.submissionId);
            await expectPanelHeadings(modal, ACTIVE_HEADINGS);
            await expectNoJournalNotice(modal, {beside: PRESS_NOTICES.awaiting});
        }

        // The Author, from My Submissions: the same box above the
        // discussions panel.
        const auPage = await (await asUser('author.alex')).newPage();
        const auModal = await openAuthorProduction(auPage, PK, seeded.submissionId);
        await expectPanelHeadings(auModal, [PRESS_NOTICES.awaiting.heading, PRODUCTION_DISCUSSIONS]);
        await expectNoJournalNotice(auModal, {beside: PRESS_NOTICES.awaiting});

        // The published monograph: under "Submission published." the box
        // reads "Catalog Management" with its sentence, above the list; the
        // "Awaiting approval." box is gone and no journal notice shows.
        const pubModal = await openProduction(edPage, PK, published.submissionId);
        await expectPlainStatus(pubModal, PRODUCTION_STATUS.published);
        await expectPanelHeadings(pubModal, PUBLISHED_HEADINGS);
        await expectNoJournalNotice(pubModal, {beside: PRESS_NOTICES.catalog});
        await expect(pressNoticeHeading(pubModal, PRESS_NOTICES.awaiting)).toHaveCount(0);
    });
});
