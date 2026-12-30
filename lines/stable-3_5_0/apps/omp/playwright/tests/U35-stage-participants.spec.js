// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U35-stage-participants.spec.js
 *
 * Stage participants — the OMP suite of stable-3_5_0 (spec:
 * lines/stable-3_5_0/docs/specs/U35-stage-participants.md). One test per
 * canonical scenario the spec runs on a press, in the press's own words
 * (Press Manager, Press editor, Series editor, monograph, Internal and
 * External Review): the common scenarios 3–7 and the journal-and-press
 * scenarios 1, 2 and 8 with their {OMP} bullets. Scenario 9 is OPS's.
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out): A1, A2, A4, A6, A7, A8, A9, A11, A12, A14, A15,
 * A16, A18, A19, A20, A21, A22, A23, OJS1. Where a scenario
 * passes one of them the test stays silent: S1 reads one discussion row in
 * Tasks and no task of "Assign Editor"'s own (A6), that its email has the
 * footer, not how many (A15), and the Activity Log's sentences without the
 * "User" cell of an assignment or a removal (A14); every predefined message
 * is chosen once "Message" has loaded (A20).
 *
 * Seeding: scenario endpoints only, nothing set on screen but S7's Role
 * Options and ended role, which are the scenario. Every test runs on a
 * scratch press with throwaway accounts, because it reads a mailbox (Mailpit
 * is shared: every mail claim is scoped by a recipient naming app and test,
 * A8), needs a role the roster lacks, changes a role's options or reads a
 * notice, which any concurrent session of a shared account can take
 * (patterns.md parallel lesson 2). A person a scenario assigns on screen is
 * seeded in the press only. S2's press also holds a Press editor and a
 * Production editor, so the list of people is not empty before "Search".
 * Every absence is a settled read paired with a positive control taken the
 * same way (M4, M6). Everything runs in the parallel `omp` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {unordered} = require('../../../../shared/playwright/support/order.js');
const {legacyAnswerApplied, legacyLoadsSettled} = require('../../../../shared/playwright/support/legacy.js');
const {TasksPanel, DISCUSSION_TASK} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {ACCESS_DENIED} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {
    ParticipantsPanel,
    LeavePageDialogs,
    RoleOptionsForm,
    RemoveParticipantDialog,
    notice,
    NOTICES,
    BOX_LABELS,
    TEMPLATE_LABEL,
    UNSAVED_QUESTION,
    REMOVE_SENTENCE,
    RECOMMEND_ONLY_LINE,
} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {UsersAccessPage, SendInvitationWizard} = require('../pages/UserInvitationPages.js');
const {
    startUrl,
    wizardUrl,
    expectWizardOpen,
    fillStartForm,
    beginButton,
    completeAndSubmitDraft,
} = require('../pages/SubmissionWizardPages.js');
const appContext = require('../support/app.context.js');

/** OMP's role names as the screens spell them. */
const ROLE = {
    editor: 'Press editor',
    sectionEditor: 'Series editor',
    productionEditor: 'Production editor',
    copyeditor: 'Copyeditor',
    author: 'Author',
};

/** The stage entries' menu keys, and the Submission stage's list of discussions. */
const STAGE_KEY = {submission: 'workflow_1', copyediting: 'workflow_4'};
const PRE_REVIEW = 'Pre-Review Discussions';

/** The press's review entries (the workflow menu). */
const INTERNAL_REVIEW = 'Internal Review';
const EXTERNAL_REVIEW = 'External Review';
const INTERNAL_NOT_STARTED = 'The Internal Review stage has not yet been initiated.';

/** The Submission stage's own predefined messages, and the text of its "Discussion (…)". */
const DISCUSSION = 'Discussion (Submission)';
const ASSIGN_EDITOR = 'Assign Editor';
const PLACEHOLDER = 'Please enter your message.';
/** A sentence of the "Assign Editor" letter and of the automatic email. */
const ASSIGNED_SENTENCE = 'The following submission has been assigned to you to see through the editorial process.';

/** The "needs an editor" task sentence of a Press Manager's Tasks panel. */
const NEEDS_EDITOR_TASK = 'A new monograph has been submitted to which an editor needs to be assigned.';

/** The row menu's four items, in order (Rule 1). */
const FULL_MENU = ['Edit', 'Notify', 'Login As', 'Remove'];

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u35${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A text with its whitespace folded, for sentence matching. */
const flat = (text) => (text || '').replace(/\s+/g, ' ').trim();

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A scratch press's name, and the subjects that carry it (Rule 5's second table). */
const pressName = (tag) => `Press ${tag}`;
const regarding = (tag) => `A message regarding ${pressName(tag)}`;
const assignedSubject = (tag) => `You have been assigned as an editor on a submission to ${pressName(tag)}`;

/**
 * A scratch press holding the given throwaway accounts, each `{key:
 * [givenName, familyName, roles, more keys of the account]}`; returns them
 * by key with `username`, `name` (the full name) and `email`. `context` and
 * `extra` are further keys of the press.
 */
async function seedPress(ompApi, tag, accounts, {context = {}, extra = {}} = {}) {
    const people = {};
    const users = [];
    for (const [key, [givenName, familyName, roles, more = {}]] of Object.entries(accounts)) {
        const username = `${key}${tag}`;
        people[key] = {username, givenName, familyName, name: `${givenName} ${familyName}`, email: `${username}@mail.test`};
        users.push({username, givenName, familyName, roles, ...more});
    }
    await ompApi.createContext({tag, context: {name: pressName(tag), ...context}, users, ...extra});
    return people;
}

/** A participants[] entry for a seeded account. */
const part = (person, role, extra = {}) => ({username: person.username, role, ...extra});

/** A person as a discussion's window lists them (`expectParticipants`). */
const listed = (person) => [person.name, person.username];

/**
 * Read the "Assign Participant" role list by permission level: `levels` in
 * order, the roles of one level in no fixed order (Rule 3).
 */
async function expectRoleLevels(win, levels) {
    const options = await win.roleOptions();
    let at = 0;
    const shown = levels.map((level) => unordered(options.slice(at, (at += level.length))));
    expect({levels: shown, count: options.length}).toEqual({levels: levels.map(unordered), count: levels.flat().length});
}

/** A window's predefined messages are the blank entry, first, and exactly `names` (added ones in no fixed place). */
async function expectTemplates(win, names) {
    const options = await win.templateOptions();
    expect(options[0]).toBe('');
    expect(unordered(options.slice(1))).toEqual(unordered(names));
}

/** Open a signed-in page for `username` (every actor goes through `asUser`). */
async function pageFor(asUser, username) {
    return (await asUser(username)).newPage();
}

/** The Participants panel of a press's workflow. */
const panelOn = (page, contextPath) => new ParticipantsPanel(page, contextPath, {appContext});

/** The lines of the person's row on the panel, the initials badge first (undefined with no row). */
const linesOf = async (panel, person) => (await panel.rowLines()).find((lines) => lines[1] === person.name);

/** The open stage has no "Participants" panel; `shown`, what it has instead, bounds the read. */
async function expectNoPanel(panel, shown) {
    await expect(shown).toBeVisible({timeout: 30_000});
    await expect(panel.heading()).toHaveCount(0);
    await expect(panel.assignButton()).toHaveCount(0);
}

/** Open a review stage's first round from the workflow menu: its rounds are listed under its entry, folded or not. */
async function openRound(panel, stage) {
    const round = panel.frame.roundLink(1, stage);
    await expect(panel.frame.stageLink(stage)).toBeVisible({timeout: 30_000});
    if (!(await round.isVisible())) {
        await panel.frame.stageLink(stage).click();
    }
    await round.click();
    await panel.frame.expectStageHeading(`${stage} (Round 1)`);
    await expect(panel.heading()).toBeVisible({timeout: 30_000});
}

/** Open the header's Tasks panel on a press's editorial dashboard and return it, its list loaded. */
async function openTasks(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/dashboard/editorial`);
    const tasks = new TasksPanel(page);
    await expect(tasks.bell()).toBeVisible({timeout: 30_000});
    await tasks.open();
    await tasks.expectSettled();
    return tasks;
}

/** The dashboard's "Needs editor" view, freshly loaded, holding `count` submissions. */
async function openNeedsEditor(dash, count) {
    await dash.goto();
    await dash.openView('Needs editor');
    await dash.expectViewHeading('Needs editor', count);
}

/** The browser box that follows `press`: the only new one, of this type (and message). */
async function expectAsked(dialogs, answer, press, expected) {
    const before = dialogs.count();
    dialogs.answerNext(answer);
    await press();
    await expect.poll(() => dialogs.count()).toBe(before + 1);
    expect(dialogs.last()).toMatchObject(expected);
}
const CONFIRM = {type: 'confirm', message: UNSAVED_QUESTION};
const LEAVE_PAGE = {type: 'beforeunload'};

/** A reload the page lets through, the workflow open again on its stage. */
async function reloadWorkflow(page, panel, submissionId) {
    await page.reload();
    await panel.frame.expectOpen(submissionId);
    await expect(panel.heading()).toBeVisible({timeout: 30_000});
}

/** Escape with the caret in the window's "Message". */
async function pressEscapeInMessage(page, win) {
    await win.focusMessage();
    // lint-ok: escape the scenario's own key; the caret is in the window's "Message"
    await page.keyboard.press('Escape');
    await legacyLoadsSettled(page);
}

/**
 * Press "Notify" (or the "OK" of "Assign", through `press`) with a message
 * ready and read the notice it raises; the same notice of the send before (a
 * five-second toast) is waited out first, so the one read is this send's.
 */
async function sendAndRead(page, press, text = NOTICES.notified) {
    await expect(notice(page, text)).toHaveCount(0, {timeout: 15_000});
    await press();
    await expect(notice(page, text)).toBeVisible();
}

/** The Submission stage's discussions, read again through the workflow menu with no page load (Side effects). */
async function discussionsAgain(panel) {
    await panel.reopenStage('Submission');
    const list = panel.discussions(PRE_REVIEW);
    await list.expectOpen();
    return list;
}

/** Open the discussion made last among the `count` that share a name (the rows' ids are the discussions'). */
async function openNewestDiscussion(panel, list, subject, count) {
    await expect(list.row(subject)).toHaveCount(count);
    const ids = await list.row(subject).evaluateAll((rows) => rows.map((tr) => Number((tr.id.match(/(\d+)$/) || [])[1])));
    return panel.openDiscussionAt(list, subject, ids.indexOf(Math.max(...ids)));
}

/** The newest email of that subject in the person's mailbox: its sender's address, its text folded, its HTML. */
async function readMail(pkpMail, person, subject, contains = undefined) {
    const mail = await pkpMail.find({to: person.email, subject, contains});
    expect(mail.Subject).toBe(subject);
    const full = await pkpMail.fullMessage(mail.ID);
    return {from: mail.From, text: flat(full.Text), html: full.HTML};
}

/** An email's text is `message`, then nothing but the discussion footer. */
function expectBody(mail, message) {
    expect(mail.text).toMatch(new RegExp(`^${escapeRegExp(message)}\\s*— Reply to this comment at .* or unsubscribe .*from emails sent by`));
}

test.describe('Stage participants (U35)', () => {
    test('S1: assign a Series editor with "Assign Editor"', {tag: '@smoke'}, async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s1', testInfo);
        const title = `Submission ${tag}`;
        const subject = assignedSubject(tag);
        const p = await seedPress(ompApi, tag, {
            ed: ['Erin', 'Editor', ['editor']],
            mgr: ['Mira', 'Manager', ['manager']],
            sa: ['Sam', 'Series', ['sectionEditor']],
            sb: ['Sue', 'Second', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await ompApi.createSubmission({tag, context: tag, submitter: p.au.username, title});

        // Control, before "OK": the Press Manager's Tasks panel lists the
        // needs-an-editor task and the "Needs editor" view the submission.
        const mgrPage = await pageFor(asUser, p.mgr.username);
        let tasks = await openTasks(mgrPage, tag);
        await expect(tasks.row(NEEDS_EDITOR_TASK).filter({hasText: title})).toHaveCount(1);
        const dash = new EditorialDashboardPage(mgrPage, tag);
        await openNeedsEditor(dash, 1);
        await expect(dash.row(title)).toHaveCount(1);

        // The "Assign Participant" window, from a panel that lists the
        // Author's row.
        const page = await pageFor(asUser, p.ed.username);
        const dialogs = new LeavePageDialogs(page);
        const panel = panelOn(page, tag);
        await panel.goto(submissionId, {menuKey: STAGE_KEY.submission});
        await panel.expectRows([ParticipantsPanel.lines(p.au, ROLE.author)]);
        let win = await panel.openAssign();
        await expect(win.title()).toHaveText('Assign Participant');
        await expect(win.locateHeading()).toBeVisible();
        await expectRoleLevels(win, [[ROLE.editor], [ROLE.sectionEditor], ['Funding coordinator'], [ROLE.author, 'Volume editor', 'Translator']]);
        expect(await win.selectedRole()).toBe(ROLE.editor);
        await win.expectPeople([p.ed.name]);
        await expect(win.recommendOnlyBox()).toBeHidden();
        await expect(win.metadataBox()).toBeHidden();
        await expect(win.boxHeading('Assignment privileges')).toBeHidden();
        await expect(win.boxHeading('Permissions')).toBeHidden();

        // Another role: the people stay the previous role's until "Search".
        await win.chooseRole(ROLE.sectionEditor);
        await win.expectPeople([p.ed.name]);
        await win.search();
        await expect.poll(async () => unordered(await win.peopleNames())).toEqual(unordered([p.sa.name, p.sb.name]));

        // The two boxes, once a Series editor is chosen.
        const expectBoxes = async ({recommendOnly, metadata}) => {
            await expect(win.recommendOnlyBox()).toBeVisible();
            await expect(win.recommendOnlyBox()).toBeChecked({checked: recommendOnly});
            await expect(win.metadataBox()).toBeVisible();
            await expect(win.metadataBox()).toBeChecked({checked: metadata});
        };
        await win.choosePerson(p.sa.name);
        await expect(win.boxHeading('Assignment privileges')).toBeVisible();
        await expect(win.boxHeading('Permissions')).toBeVisible();
        await expectBoxes({recommendOnly: false, metadata: true});
        await expect(win.root.getByText(BOX_LABELS.recommendOnly)).toBeVisible();
        await expect(win.root.getByText(BOX_LABELS.canChangeMetadata)).toBeVisible();

        // Another person of the same role: the boxes stay as they were set;
        // then back to the first, the boxes as they started.
        await win.recommendOnlyBox().check();
        await win.metadataBox().uncheck();
        await win.choosePerson(p.sb.name);
        await expect(win.person(p.sb.name).locator('input[name="userId"]')).toBeChecked();
        await expectBoxes({recommendOnly: true, metadata: false});
        await win.choosePerson(p.sa.name);
        await win.recommendOnlyBox().uncheck();
        await win.metadataBox().check();

        // The predefined message: the blank entry is the one chosen; the
        // letter fills "Message" with the recipient's name as a tag.
        await expect(win.root.getByText(TEMPLATE_LABEL, {exact: true})).toBeVisible();
        await expect(win.templateSelect()).toHaveValue('');
        await expectTemplates(win, [DISCUSSION, ASSIGN_EDITOR]);
        await win.chooseTemplate(ASSIGN_EDITOR);
        const letter = flat(await win.messageText());
        expect(letter).toMatch(/^Dear NAME,/);
        expect(letter).toContain(ASSIGNED_SENTENCE);

        // "OK": the notice, and the new row above the Author's.
        await win.ok();
        await expect(notice(page, NOTICES.added)).toBeVisible();
        await panel.expectRows([
            ParticipantsPanel.lines(p.sa, ROLE.sectionEditor),
            ParticipantsPanel.lines(p.au, ROLE.author),
        ]);

        // The other stages list the Series editor's row; the Internal Review
        // entry, not yet initiated, shows its sentence, under the language
        // line every stage has, and no panel.
        for (const stage of [EXTERNAL_REVIEW, 'Copyediting', 'Production']) {
            await panel.openStage(stage);
            await expect(panel.row(p.sa.name, ROLE.sectionEditor)).toHaveCount(1);
        }
        await panel.pressMenuEntry(INTERNAL_REVIEW);
        const internal = page.locator('[data-cy="workflow-primary-items"]');
        await expect(internal).toHaveText(`Current Submission Language: English Status ${INTERNAL_NOT_STARTED}`, {timeout: 30_000});
        await expectNoPanel(panel, internal);
        await expect(panel.column()).toHaveCount(0);

        // The Series editor's mailbox: the letter from the Press editor, with
        // their name, the discussion footer and its unsubscribe link.
        const mail = await readMail(pkpMail, p.sa, subject);
        expect(mail.from.Address).toBe(p.ed.email);
        expect(mail.text).toMatch(new RegExp(`^Dear ${p.sa.name},`));
        expect(mail.text).toContain(ASSIGNED_SENTENCE);
        expect(mail.text).toContain('Reply to this comment at');
        expect(mail.text).toMatch(/or unsubscribe .*from emails sent by/);
        expect(pkpMail.extractLink(mail.html, 'unsubscribe')).toMatch(/\/notification\/unsubscribe\?/);

        // The discussion, the stage opened again with no page load.
        await panel.openStage('Submission');
        const list = panel.discussions(PRE_REVIEW);
        await list.expectOpen();
        await list.expectNames([subject]);
        const discussion = await list.openDiscussion(subject);
        await discussion.expectParticipants([p.sa, p.ed].map(listed));
        await expect(discussion.note(discussion.messages().first())).toContainText(ASSIGNED_SENTENCE);
        await discussion.close();

        // The Series editor's Tasks panel.
        tasks = await openTasks(await pageFor(asUser, p.sa.username), tag);
        const task = tasks.row(`${p.ed.name} started a discussion: ${subject}: `).filter({hasText: title});
        await expect(task).toHaveCount(1);
        await expect(tasks.sentence(task)).toContainText(ASSIGNED_SENTENCE);

        // The Press Manager's Tasks panel and dashboard: the task and the
        // "Needs editor" entry the control read are gone.
        tasks = await openTasks(mgrPage, tag);
        await expect(tasks.row(NEEDS_EDITOR_TASK).filter({hasText: title})).toHaveCount(0);
        await openNeedsEditor(dash, 0);
        await expect(dash.row(title)).toHaveCount(0);

        // The Activity Log.
        await panel.reland();
        await panel.frame.openActivityLog();
        await expect(
            panel.frame.activityLogRow(`${p.sa.name} (${p.sa.username}) was assigned to this submission as a ${ROLE.sectionEditor}.`)
        ).toHaveCount(1);
        await expect(panel.frame.activityLogRow('Notification sent to users.').filter({hasText: p.ed.name})).toHaveCount(1);
        const emailRow = panel.frame.activityLogRow(`An email has been sent: ${subject}`);
        await expect(emailRow).toHaveCount(1);
        await expect(await panel.revealViewEmailLink(emailRow)).toBeVisible();
        await panel.frame.closeActivityLog();

        // "Assign" again: the Series editors listed are the second and not
        // the first.
        await panel.reland();
        win = await panel.openAssign();
        await win.chooseRole(ROLE.sectionEditor);
        await win.search();
        await win.expectPeople([p.sb.name]);

        // "Cancel": the window closes without a question.
        const oneSeriesEditorRow = () =>
            expect
                .poll(async () => (await panel.rowLines()).filter((lines) => lines[2] === ROLE.sectionEditor))
                .toEqual([ParticipantsPanel.lines(p.sa, ROLE.sectionEditor)]);
        await win.choosePerson(p.sb.name);
        await win.cancel();
        expect(dialogs.count()).toBe(0);
        await oneSeriesEditorRow();

        // The close control asks: the box's "Cancel" keeps the window, "OK"
        // closes it.
        win = await panel.openAssign();
        await expectAsked(dialogs, 'dismiss', () => win.closeControl().click(), CONFIRM);
        await expect(win.roleSelect()).toBeVisible();
        await expectAsked(dialogs, 'accept', () => win.closeControl().click(), CONFIRM);
        await win.expectClosed();
        await oneSeriesEditorRow();

        // A reload with the window open: the browser's leave-page box,
        // confirmed.
        win = await panel.openAssign();
        await expectAsked(dialogs, 'accept', () => reloadWorkflow(page, panel, submissionId), LEAVE_PAGE);
        await win.expectClosed();
        await oneSeriesEditorRow();

        // Escape: nothing with the caret in "Message"; from the window's
        // title it asks, and "OK" closes the window.
        win = await panel.openAssign();
        const asked = dialogs.count();
        await pressEscapeInMessage(page, win);
        await expect(win.roleSelect()).toBeVisible();
        expect(dialogs.count()).toBe(asked);
        await win.pressTitle();
        await expectAsked(
            dialogs,
            'accept',
            // lint-ok: escape Rule 6c claims the key; the "Assign Participant" window is the top layer
            () => page.keyboard.press('Escape'),
            CONFIRM
        );
        await win.expectClosed();
        await oneSeriesEditorRow();
    });

    test('S2: a Series editor assigns a Copyeditor with "Request Copyedit"', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const title = `Submission ${tag}`;
        const accounts = {
            se: ['Sam', 'Series', ['sectionEditor']],
            ed: ['Erin', 'Editor', ['editor']],
            pe: ['Pat', 'Production', ['productionEditor']],
            au: ['Ava', 'Author', ['author']],
        };
        for (let i = 1; i <= 21; i++) {
            const n = String(i).padStart(2, '0');
            accounts[`ce${n}`] = [`Cora${n}`, 'Copy', ['copyeditor'], i === 1 ? {affiliation: 'Harbour University'} : {}];
        }
        const p = await seedPress(ompApi, tag, accounts, {context: {acronym: 'HUP'}});
        const ce = p.ce01;
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title,
            decisions: ['sendInternalReview', 'sendExternalReview', 'accept'],
            reviewRounds: [
                {stage: 'internal', reviewers: []},
                {stage: 'external', reviewers: []},
            ],
            participants: [part(p.se, 'sectionEditor')],
        });
        const subject = `Submission ${submissionId} is ready to be copyedited for HUP`;

        // The role list at Copyediting.
        const page = await pageFor(asUser, p.se.username);
        const panel = panelOn(page, tag);
        await panel.goto(submissionId, {menuKey: STAGE_KEY.copyediting});
        let win = await panel.openAssign();
        await expectRoleLevels(win, [
            [ROLE.editor, ROLE.productionEditor],
            [ROLE.sectionEditor],
            [ROLE.copyeditor, 'Marketing and sales coordinator'],
            [ROLE.author, 'Volume editor', 'Chapter Author', 'Translator'],
        ]);
        const first = {[ROLE.editor]: p.ed, [ROLE.productionEditor]: p.pe}[await win.selectedRole()];
        expect(first, 'one of the two manager-level roles is preselected').toBeTruthy();

        // "Copyeditor": the people stay the first role's until "Search";
        // twenty rows then, and scrolling to the end loads no more.
        await win.expectPeople([first.name]);
        await win.chooseRole(ROLE.copyeditor);
        await win.expectPeople([first.name]);
        await win.search();
        await expect(win.people()).toHaveCount(20);
        await expect(win.itemsLine()).toHaveText(/^\s*20 of 21 items\s*$/);
        await expect(win.loadMoreLink()).toBeVisible();
        await win.loadMoreLink().scrollIntoViewIfNeeded();
        await win.people().last().hover();
        await page.mouse.wheel(0, 2000);
        await legacyLoadsSettled(page);
        await expect(win.people()).toHaveCount(20);
        await win.loadMoreLink().click();
        await expect(win.people()).toHaveCount(21);

        // "Search User By Name": by username, by email address, by
        // affiliation in small letters.
        for (const text of [ce.username, ce.email, 'harbour university']) {
            await win.search(text);
            await win.expectPeople([ce.name]);
        }

        // The box: "Permissions" unticked, no "Assignment privileges".
        await win.choosePerson(ce.name);
        await expect(win.metadataBox()).toBeVisible();
        await expect(win.metadataBox()).not.toBeChecked();
        await expect(win.recommendOnlyBox()).toBeHidden();
        await expect(win.boxHeading('Assignment privileges')).toBeHidden();

        // "Request Copyedit": the letter with the "NAME" tag; "OK".
        await expectTemplates(win, ['Discussion (Copyediting)', 'Request Copyedit']);
        await win.chooseTemplate('Request Copyedit');
        const letter = flat(await win.messageText());
        expect(letter).toMatch(/^Dear NAME,/);
        expect(letter).toContain('A new submission is ready to be copyedited:');
        await win.ok();
        await expect(notice(page, NOTICES.added)).toBeVisible();
        await expect.poll(() => linesOf(panel, ce)).toEqual(ParticipantsPanel.lines(ce, ROLE.copyeditor));

        // The Production entry lists no Copyeditor row, beside the Series
        // editor's.
        await panel.openStage('Production');
        await panel.expectRows([
            ParticipantsPanel.lines(p.se, ROLE.sectionEditor),
            ParticipantsPanel.lines(p.au, ROLE.author),
        ]);

        // The two review stages' messages are the same two.
        for (const stage of [INTERNAL_REVIEW, EXTERNAL_REVIEW]) {
            await panel.reland();
            await openRound(panel, stage);
            win = await panel.openAssign();
            await expectTemplates(win, ['Discussion (Review)', ASSIGN_EDITOR]);
            await win.cancel();
        }

        // The Copyeditor's mailbox: the letter, ending with the Series
        // editor's full name above the discussion footer.
        const mail = await readMail(pkpMail, ce, subject);
        expect(mail.from.Address).toBe(p.se.email);
        expect(mail.text).toMatch(new RegExp(`^Dear ${ce.name},`));
        expect(mail.text).toContain('A new submission is ready to be copyedited:');
        expect(mail.text).toMatch(new RegExp(`${p.se.name} — Reply to this comment at`));

        // The Copyeditor's screen: no "Assign", "Notify" alone in every row's
        // menu, and the discussion in Tasks.
        const cePage = await pageFor(asUser, ce.username);
        const cePanel = panelOn(cePage, tag);
        await cePanel.goto(submissionId, {menuKey: STAGE_KEY.copyediting});
        await cePanel.expectRows([
            ParticipantsPanel.lines(p.se, ROLE.sectionEditor),
            ParticipantsPanel.lines(ce, ROLE.copyeditor),
            ParticipantsPanel.lines(p.au, ROLE.author),
        ]);
        await expect(cePanel.assignButton()).toHaveCount(0);
        for (const person of [p.se, ce, p.au]) {
            await cePanel.expectMenu(person.name, ['Notify']);
        }
        const tasks = await openTasks(cePage, tag);
        const task = tasks.row(`${p.se.name} started a discussion: ${subject}: `).filter({hasText: title});
        await expect(task).toHaveCount(1);
        await expect(tasks.sentence(task)).toContainText('A new submission is ready to be copyedited:');

        // Control: the Series editor's panel offers "Assign", and "Edit" and
        // "Remove" in the Copyeditor's row.
        await panel.goto(submissionId, {menuKey: STAGE_KEY.copyediting});
        await expect(panel.assignButton()).toBeVisible();
        await panel.expectMenu(ce.name, ['Edit', 'Notify', 'Remove']);
    });

    test('S3: change an assignment with "Edit"', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s3', testInfo);
        const p = await seedPress(ompApi, tag, {
            mgr: ['Mira', 'Manager', ['manager']],
            sa: ['Sam', 'Series', ['sectionEditor']],
            sb: ['Sue', 'Second', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title: `Submission ${tag}`,
            participants: [part(p.sa, 'sectionEditor'), part(p.sb, 'sectionEditor')],
        });

        const page = await pageFor(asUser, p.mgr.username);
        const dialogs = new LeavePageDialogs(page);
        const panel = panelOn(page, tag);
        await panel.goto(submissionId, {menuKey: STAGE_KEY.submission});
        /** The row reads the name and the role, with the limit's third line or without it. */
        const expectRow = (person, {limited}) =>
            expect
                .poll(() => linesOf(panel, person))
                .toEqual(ParticipantsPanel.lines(person, ROLE.sectionEditor, {recommendOnly: limited}));
        await expectRow(p.sa, {limited: false});
        await expectRow(p.sb, {limited: false});

        // "Edit Assignment": the participant in bold with the role, the boxes
        // as the assignment stands, and no message box.
        let win = await panel.openEdit(p.sa.name, ROLE.sectionEditor);
        await expect(win.title()).toHaveText('Edit Assignment');
        await expect(win.form()).toContainText('Participant');
        await expect(win.form()).toContainText(`${p.sa.name} (${ROLE.sectionEditor})`);
        await expect(win.boldName(p.sa.name)).toBeVisible();
        await expect(win.recommendOnlyBox()).not.toBeChecked();
        await expect(win.metadataBox()).toBeChecked();
        await expect(win.messageFields()).toHaveCount(0);

        // Both boxes changed: the row gains the third line, the other's none.
        await win.recommendOnlyBox().check();
        await win.metadataBox().uncheck();
        await sendAndRead(page, () => win.ok(), NOTICES.changed);
        await expectRow(p.sa, {limited: true});
        await expectRow(p.sb, {limited: false});

        // "Edit" again: the boxes as saved; "Cancel" closes.
        win = await panel.openEdit(p.sa.name, ROLE.sectionEditor);
        await expect(win.recommendOnlyBox()).toBeChecked();
        await expect(win.metadataBox()).not.toBeChecked();
        await win.cancel();
        expect(dialogs.count()).toBe(0);

        // Escape with a box changed: the question; its "Cancel" keeps the
        // window, its "OK" closes it and leaves the workflow open.
        win = await panel.openEdit(p.sa.name, ROLE.sectionEditor);
        await win.recommendOnlyBox().uncheck();
        // lint-ok: escape Rule 8f claims the key; the "Edit Assignment" window is the top layer
        const escape = () => page.keyboard.press('Escape');
        await expectAsked(dialogs, 'dismiss', escape, CONFIRM);
        await expect(win.okButton()).toBeVisible();
        await expect(win.recommendOnlyBox()).not.toBeChecked();
        await expectAsked(dialogs, 'accept', escape, CONFIRM);
        await win.expectClosed();
        await expect(panel.heading()).toBeVisible();

        // A reload with a box changed: the leave-page box, and nothing saved.
        win = await panel.openEdit(p.sa.name, ROLE.sectionEditor);
        await win.recommendOnlyBox().uncheck();
        await expectAsked(dialogs, 'accept', () => reloadWorkflow(page, panel, submissionId), LEAVE_PAGE);
        await win.expectClosed();
        await expectRow(p.sa, {limited: true});

        // Another stage: the Production entry's row reads the limit too.
        await panel.openStage('Production');
        await expectRow(p.sa, {limited: true});
        await expectRow(p.sb, {limited: false});

        // Back to the start: the third line gone. Control: the second Series
        // editor's row never changed.
        win = await panel.openEdit(p.sa.name, ROLE.sectionEditor);
        await win.recommendOnlyBox().uncheck();
        await win.metadataBox().check();
        await sendAndRead(page, () => win.ok(), NOTICES.changed);
        await expectRow(p.sa, {limited: false});
        await expectRow(p.sb, {limited: false});
    });

    test('S4: what an assigned editor may change on the panel', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s4', testInfo);
        const p = await seedPress(ompApi, tag, {
            sa: ['Sam', 'Series', ['sectionEditor']],
            sb: ['Sue', 'Second', ['sectionEditor']],
            ed: ['Erin', 'Editor', ['editor']],
            pe: ['Pat', 'Production', ['productionEditor']],
            m1: ['Mira', 'Manager', ['manager']],
            m2: ['Max', 'Twofold', ['manager', 'author', 'copyeditor']],
            m3: ['Mona', 'Reviewing', ['manager', 'externalReviewer']],
            au: ['Ava', 'Author', ['author']],
        });
        const first = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title: `First ${tag}`,
            decisions: ['skipInternalReview'],
            reviewRounds: [{stage: 'external', reviewers: [{username: p.m3.username, status: 'accepted'}]}],
            participants: [
                part(p.sa, 'sectionEditor'),
                part(p.sb, 'sectionEditor', {recommendOnly: true}),
                part(p.ed, 'editor', {recommendOnly: true}),
                part(p.m2, 'copyeditor'),
            ],
        });
        const second = await ompApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: p.m2.username,
            title: `Second ${tag}`,
            participants: [part(p.sa, 'sectionEditor')],
        });

        // The deciding Series editor: no "Edit" on their own row nor on the
        // Press editor's; the second Series editor's opens both boxes, ticked.
        const saPage = await pageFor(asUser, p.sa.username);
        const saDialogs = new LeavePageDialogs(saPage);
        const sa = panelOn(saPage, tag);
        await sa.goto(first.submissionId);
        await expect(sa.assignButton()).toBeVisible();
        await sa.expectMenu(p.sa.name, ['Notify', 'Remove']);
        await sa.expectMenu(p.ed.name, ['Notify', 'Remove']);
        let win = await sa.openEdit(p.sb.name);
        await expect(win.recommendOnlyBox()).toBeChecked();
        await expect(win.metadataBox()).toBeChecked();
        await win.cancel();
        expect(saDialogs.count()).toBe(0);

        // The recommending Series editor: no "Edit" on the deciding one's
        // row; the Author's opens "Permissions" alone.
        const sb = panelOn(await pageFor(asUser, p.sb.username), tag);
        await sb.goto(first.submissionId);
        await expect(sb.assignButton()).toBeVisible();
        await sb.expectMenu(p.sa.name, ['Notify', 'Remove']);
        win = await sb.openEdit(p.au.name);
        await expect(win.title()).toHaveText('Edit Assignment');
        await expect(win.metadataBox()).toBeVisible();
        await expect(win.recommendOnlyBox()).toHaveCount(0);
        await win.cancel();

        // The recommending Press editor: "Permissions" alone on the deciding
        // Series editor's row.
        const ed = panelOn(await pageFor(asUser, p.ed.username), tag);
        await ed.goto(first.submissionId);
        win = await ed.openEdit(p.sa.name);
        await expect(win.title()).toHaveText('Edit Assignment');
        await expect(win.metadataBox()).toBeVisible();
        await expect(win.recommendOnlyBox()).toHaveCount(0);
        await win.cancel();

        // The Production editor, not assigned: "Assign", and "Edit" on every
        // row, the Press editor's included; the panel on the other stages too.
        const pe = panelOn(await pageFor(asUser, p.pe.username), tag);
        await pe.goto(first.submissionId);
        await expect(pe.assignButton()).toBeVisible();
        const people = [p.ed, p.sa, p.sb, p.au];
        await expect
            .poll(async () => unordered((await pe.rowLines()).map((lines) => lines[1])))
            .toEqual(unordered(people.map((person) => person.name)));
        for (const person of people) {
            await pe.openMenu(person.name);
            await expect(pe.menuItem('Edit')).toBeVisible();
            await pe.closeMenu(person.name);
        }
        for (const stage of ['Submission', 'Copyediting', 'Production']) {
            await pe.selectStage(stage);
            await expect(pe.assignButton()).toBeVisible();
        }

        // The Press Manager who is the first submission's Copyeditor: a panel
        // on Copyediting alone, with nothing of a manager's in it.
        const m2 = panelOn(await pageFor(asUser, p.m2.username), tag);
        await m2.frame.gotoEditorial(first.submissionId);
        for (const stage of ['Submission', 'Production']) {
            await m2.frame.selectStage(stage);
            await expectNoPanel(m2, m2.frame.noAccessBox());
        }
        await m2.selectStage('Copyediting');
        await expect(m2.row(p.sa.name, ROLE.sectionEditor)).toHaveCount(1);
        await expect(m2.assignButton()).toHaveCount(0);
        await m2.expectMenu(p.sa.name, ['Notify', 'Login As']);

        // The same person as the second submission's Author, on the editorial
        // dashboard: the panel, with nothing of a manager's in it.
        await m2.goto(second.submissionId, {menuKey: STAGE_KEY.submission});
        await expect(m2.row(p.sa.name, ROLE.sectionEditor)).toHaveCount(1);
        await expect(m2.assignButton()).toHaveCount(0);
        await m2.expectMenu(p.sa.name, ['Notify', 'Login As']);

        // The Press Manager who is reviewing the first submission: no panel
        // where it opens, nor on the other stages.
        const m3 = panelOn(await pageFor(asUser, p.m3.username), tag);
        await m3.frame.gotoEditorial(first.submissionId);
        await expectNoPanel(m3, m3.frame.noAccessBox());
        for (const stage of ['Submission', 'Copyediting', 'Production']) {
            await m3.frame.selectStage(stage);
            await expectNoPanel(m3, m3.frame.noAccessBox());
        }

        // Control: the Press Manager on neither submission has "Assign", and
        // "Edit" on the two rows where the deciding Series editor had none.
        const m1 = panelOn(await pageFor(asUser, p.m1.username), tag);
        await m1.goto(first.submissionId);
        await expect(m1.assignButton()).toBeVisible();
        for (const person of [p.sa, p.ed]) {
            await m1.expectMenu(person.name, FULL_MENU);
        }
        await m1.goto(second.submissionId, {menuKey: STAGE_KEY.submission});
        await expect(m1.assignButton()).toBeVisible();
        await m1.expectMenu(p.sa.name, FULL_MENU);
    });

    test('S5: remove a participant', async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const titles = {first: `First ${tag}`, second: `Second ${tag}`};
        const p = await seedPress(ompApi, tag, {
            mgr: ['Mira', 'Manager', ['manager']],
            ed: ['Erin', 'Editor', ['editor']],
            du: ['Dana', 'Dual', ['sectionEditor', 'copyeditor']],
            sb: ['Sue', 'Second', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const first = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title: titles.first,
            participants: [part(p.du, 'sectionEditor'), part(p.du, 'copyeditor')],
        });
        const second = await ompApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: p.au.username,
            title: titles.second,
            decisions: ['skipInternalReview'],
            reviewRounds: [{stage: 'external', reviewers: []}],
            participants: [part(p.ed, 'editor'), part(p.sb, 'sectionEditor', {recommendOnly: true})],
        });

        // Control, before "OK": the "Needs editor" view lists neither, and
        // the first submission's panel lists the Series editor row.
        const page = await pageFor(asUser, p.mgr.username);
        const dash = new EditorialDashboardPage(page, tag);
        await openNeedsEditor(dash, 0);
        await expect(dash.row(titles.first)).toHaveCount(0);
        const panel = panelOn(page, tag);
        await panel.goto(first.submissionId, {menuKey: STAGE_KEY.submission});
        await panel.expectRows([
            ParticipantsPanel.lines(p.du, ROLE.sectionEditor),
            ParticipantsPanel.lines(p.au, ROLE.author),
        ]);

        // The dialog: "Remove" in red, the sentence, "OK" in red and
        // "Cancel"; "Cancel" keeps the row.
        await panel.openMenu(p.du.name, ROLE.sectionEditor);
        await expect(panel.menuItem('Remove')).toHaveClass(/text-negative/);
        await panel.menuItem('Remove').click();
        let dialog = new RemoveParticipantDialog(page);
        await dialog.expectOpen();
        await expect(dialog.title()).toBeVisible();
        await expect(dialog.root).toContainText(REMOVE_SENTENCE);
        await expect(dialog.okButton()).toHaveClass(/text-negative/);
        await expect(dialog.cancelButton()).toBeVisible();
        await dialog.cancel();
        await expect(panel.row(p.du.name, ROLE.sectionEditor)).toHaveCount(1);

        // "OK": the Series editor row is gone (the Author's stays).
        dialog = await panel.openRemove(p.du.name, ROLE.sectionEditor);
        await dialog.ok();
        await panel.expectRows([ParticipantsPanel.lines(p.au, ROLE.author)]);

        // The other stages: no Series editor row for the person; Copyediting
        // still lists their Copyeditor row.
        for (const stage of [EXTERNAL_REVIEW, 'Copyediting', 'Production']) {
            await panel.openStage(stage);
            await panel.expectRows([
                ...(stage === 'Copyediting' ? [ParticipantsPanel.lines(p.du, ROLE.copyeditor)] : []),
                ParticipantsPanel.lines(p.au, ROLE.author),
            ]);
        }

        // The Activity Log.
        await panel.reland();
        await panel.frame.openActivityLog();
        await expect(
            panel.frame.activityLogRow(`"${p.du.name}" (${p.du.username}) is removed as a ${ROLE.sectionEditor}.`)
        ).toHaveCount(1);
        await panel.frame.closeActivityLog();

        // The dashboard: "Needs editor" lists the submission again, with its
        // "Assign Editor".
        await openNeedsEditor(dash, 1);
        await expect(dash.row(titles.first)).toHaveCount(1);
        await expect(dash.assignEditorButton(dash.row(titles.first))).toBeVisible();

        // An Editor's own row: removed, with no "Error" window; the
        // submission stays open with "Assign", and opens the same way again.
        const edPage = await pageFor(asUser, p.ed.username);
        const ed = panelOn(edPage, tag);
        await ed.goto(second.submissionId);
        const others = [ParticipantsPanel.lines(p.sb, ROLE.sectionEditor, {recommendOnly: true}), ParticipantsPanel.lines(p.au, ROLE.author)];
        await ed.expectRows([ParticipantsPanel.lines(p.ed, ROLE.editor), ...others]);
        dialog = await ed.openRemove(p.ed.name, ROLE.editor);
        await dialog.ok();
        const stillOpen = async () => {
            await ed.expectRows(others);
            await legacyLoadsSettled(edPage);
            await expect(ed.assignButton()).toBeVisible();
            await ed.frame.expectOpen(second.submissionId);
            await expect(ed.frame.errorDialog()).toHaveCount(0);
        };
        await stillOpen();
        await reloadWorkflow(edPage, ed, second.submissionId);
        await stillOpen();

        // Only a recommending editor left: the view lists the first
        // submission still, and not the second.
        await openNeedsEditor(dash, 1);
        await expect(dash.row(titles.first)).toHaveCount(1);
        await expect(dash.row(titles.second)).toHaveCount(0);

        // The last editor removed on External Review: the view lists the
        // submission, without the "Assign Editor" the first one's row has.
        await panel.goto(second.submissionId);
        dialog = await panel.openRemove(p.sb.name, ROLE.sectionEditor);
        await dialog.ok();
        await panel.expectRows([ParticipantsPanel.lines(p.au, ROLE.author)]);
        await openNeedsEditor(dash, 2);
        await expect(dash.row(titles.second)).toHaveCount(1);
        await expect(dash.assignEditorButton(dash.row(titles.first))).toBeVisible();
        await expect(dash.assignEditorButton(dash.row(titles.second))).toHaveCount(0);
    });

    test('S6: notify a participant', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(600_000);
        const tag = makeTag('s6', testInfo);
        const title = `Submission ${tag}`;
        const subject = regarding(tag);
        const message = 'Please check the reference list.';
        const REFERENCE = {name: 'Reference check', subject: 'Citations to check', body: 'Please check the citations.'};
        const DRAFT = 'Draft note.';
        const FUNDING = 'Please confirm the funding statement.';
        const TAKE_OVER = 'Please take over the reference checks.';
        const COMPARE = 'Compare the two reference lists.';
        const p = await seedPress(
            ompApi,
            tag,
            {
                mgr: ['Mira', 'Manager', ['manager']],
                sa: ['Sam', 'Series', ['sectionEditor']],
                sb: ['Sue', 'Second', ['sectionEditor'], {notifications: {notificationNewQuery: {enabled: false}}}],
                sc: ['Tom', 'Third', ['sectionEditor']],
                au: ['Ava', 'Author', ['author']],
            },
            {extra: {emailTemplates: [{alternateTo: 'DISCUSSION_NOTIFICATION_SUBMISSION', ...REFERENCE}]}}
        );
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title,
            participants: [part(p.sa, 'sectionEditor'), part(p.sb, 'sectionEditor')],
        });
        const mailsToFirst = () => pkpMail.count({to: p.sa.email, subject});

        // The "Notify" window.
        const page = await pageFor(asUser, p.mgr.username);
        const dialogs = new LeavePageDialogs(page);
        const panel = panelOn(page, tag);
        await panel.goto(submissionId, {menuKey: STAGE_KEY.submission});
        let win = await panel.openNotify(p.sa.name);
        await expect(win.title()).toHaveText('Notify');
        await expect(win.startDiscussionHeading()).toBeVisible();
        await expect(win.sentence(p.sa.name)).toBeVisible();
        await expect(win.templateLabel()).toBeVisible();
        await expect(win.root.getByText(/^\s*Message\*?\s*$/)).toBeVisible();
        await expect(win.notifyButton()).toBeVisible();
        await expect(win.cancelControls()).toHaveCount(0);

        // "Message" empty: the window stays, with the warning. That no
        // discussion was added is read with the first one sent, below.
        await win.pressNotify();
        await expect(notice(page, NOTICES.notifyRefused)).toBeVisible();
        await legacyAnswerApplied(page, 'notifyForm');
        await expect(win.notifyButton()).toBeVisible();

        // A predefined message, its text replaced.
        await win.chooseTemplate(DISCUSSION);
        expect(flat(await win.messageText())).toBe(PLACEHOLDER);
        await win.typeMessage(message);
        await sendAndRead(page, () => win.send());

        // The first Series editor's mailbox.
        const mail = await readMail(pkpMail, p.sa, subject);
        expect(mail.from.Address).toBe(p.mgr.email);
        expectBody(mail, message);
        expect(pkpMail.extractLink(mail.html, 'unsubscribe')).toMatch(/\/notification\/unsubscribe\?/);

        // The discussion, the stage opened again with no page load: the only
        // one of the list (the empty "Notify" added none), the sender's
        // username under "From".
        let list = await discussionsAgain(panel);
        await list.expectNames([subject]);
        let discussion = await list.openDiscussion(subject);
        await discussion.expectParticipants([p.sa, p.mgr].map(listed));
        await expect(discussion.note(discussion.messages().first())).toHaveText(message);
        await discussion.close();
        await list.expectRow(subject, {from: p.mgr.username});

        // The first Series editor's Tasks panel.
        const task = DISCUSSION_TASK({creatorName: p.mgr.name, name: subject, message});
        const saPage = await pageFor(asUser, p.sa.username);
        const saTasks = await openTasks(saPage, tag);
        await expect(saTasks.row(task).filter({hasText: title})).toHaveCount(1);

        // The Activity Log.
        await panel.reland();
        await panel.frame.openActivityLog();
        await expect(panel.frame.activityLogRow('Notification sent to users.').filter({hasText: p.mgr.name})).toHaveCount(1);
        const emailRow = panel.frame.activityLogRow(`An email has been sent: ${subject}`);
        await expect(emailRow).toHaveCount(1);
        await expect(await panel.revealViewEmailLink(emailRow)).toBeVisible();
        await panel.frame.closeActivityLog();

        // "Notify" to the second Series editor: sent, a second discussion.
        await panel.reland();
        win = await panel.openNotify(p.sb.name);
        await win.chooseTemplate(DISCUSSION);
        await win.typeMessage(message);
        await sendAndRead(page, () => win.send());
        list = await discussionsAgain(panel);
        await list.expectNames([subject, subject]);

        // Their mailbox and Tasks panel have nothing of it; control: the
        // first one's email and row, sent and read the same way.
        await pkpMail.expectNone({to: p.sb.email, subject, afterControl: {to: p.sa.email, subject}});
        const sbTasks = await openTasks(await pageFor(asUser, p.sb.username), tag);
        await expect(sbTasks.rows().filter({hasText: 'started a discussion'})).toHaveCount(0);

        // The close control. With the list untouched the window closes at
        // once, the typed message with it.
        await panel.goto(submissionId, {menuKey: STAGE_KEY.submission});
        win = await panel.openNotify(p.sa.name);
        await win.typeMessage(DRAFT);
        await win.closeControl().click();
        await win.expectClosed();
        expect(dialogs.count()).toBe(0);
        // With a predefined message chosen it asks: the box's "Cancel" keeps
        // the window as filled, "OK" closes it.
        win = await panel.openNotify(p.sa.name);
        await win.chooseTemplate(DISCUSSION);
        await expectAsked(dialogs, 'dismiss', () => win.closeControl().click(), CONFIRM);
        await expect(win.notifyButton()).toBeVisible();
        expect(flat(await win.messageText())).toBe(PLACEHOLDER);
        await expectAsked(dialogs, 'accept', () => win.closeControl().click(), CONFIRM);
        await win.expectClosed();
        // No discussion added, and no email (read again once the next one
        // sent has arrived, below).
        list = await discussionsAgain(panel);
        await list.expectNames([subject, subject]);
        expect(await mailsToFirst()).toBe(1);

        // Escape with a predefined message chosen, from the list: the same
        // question; "OK" closes the window and leaves the workflow open.
        win = await panel.openNotify(p.sa.name);
        await win.chooseTemplate(DISCUSSION);
        await win.templateSelect().focus();
        await expectAsked(
            dialogs,
            'accept',
            // lint-ok: escape Rule 11d claims the key; the focus is on the window's list and the window is the top layer
            () => page.keyboard.press('Escape'),
            CONFIRM
        );
        await win.expectClosed();
        await expect(panel.heading()).toBeVisible();
        // A reload with one chosen: the leave-page box; no discussion after.
        win = await panel.openNotify(p.sa.name);
        await win.chooseTemplate(DISCUSSION);
        await expectAsked(dialogs, 'accept', () => reloadWorkflow(page, panel, submissionId), LEAVE_PAGE);
        list = panel.discussions(PRE_REVIEW);
        await list.expectOpen();
        await list.expectNames([subject, subject]);
        expect(await mailsToFirst()).toBe(1);

        // Only a typed message: Escape with the caret in the box does
        // nothing, and a reload asks nothing (the two before are the
        // controls).
        const asked = dialogs.count();
        win = await panel.openNotify(p.sa.name);
        await win.typeMessage(DRAFT);
        await pressEscapeInMessage(page, win);
        await expect(win.notifyButton()).toBeVisible();
        expect(flat(await win.messageText())).toBe(DRAFT);
        expect(dialogs.count()).toBe(asked);
        await reloadWorkflow(page, panel, submissionId);
        await win.expectClosed();
        expect(dialogs.count()).toBe(asked);
        await list.expectOpen();
        await list.expectNames([subject, subject]);
        expect(await mailsToFirst()).toBe(1);

        // Back to the blank entry: "Message" keeps its text; the text typed
        // over it goes out under the stage's "Discussion (…)" subject.
        win = await panel.openNotify(p.sa.name);
        await win.chooseTemplate(DISCUSSION);
        expect(flat(await win.messageText())).toBe(PLACEHOLDER);
        await win.chooseBlankTemplate();
        await expect(win.templateSelect()).toHaveValue('');
        expect(flat(await win.messageText())).toBe(PLACEHOLDER);
        await win.typeMessage(FUNDING);
        await sendAndRead(page, () => win.send());
        const funding = await readMail(pkpMail, p.sa, subject, FUNDING);
        expect(funding.from.Address).toBe(p.mgr.email);
        expectBody(funding, FUNDING);
        // The second email of that subject: the windows left above sent none.
        expect(await mailsToFirst()).toBe(2);
        list = await discussionsAgain(panel);
        await list.expectNames([subject, subject, subject]);

        // The message added on "Manage Emails": offered under its name, sent
        // under its subject.
        win = await panel.openNotify(p.sa.name);
        await expectTemplates(win, [DISCUSSION, ASSIGN_EDITOR, REFERENCE.name]);
        await win.chooseTemplate(REFERENCE.name);
        expect(flat(await win.messageText())).toBe(REFERENCE.body);
        await sendAndRead(page, () => win.send());
        const reference = await readMail(pkpMail, p.sa, REFERENCE.subject);
        expect(reference.from.Address).toBe(p.mgr.email);
        expectBody(reference, REFERENCE.body);
        list = await discussionsAgain(panel);
        await expect(list.row(REFERENCE.subject)).toHaveCount(1);

        // "Assign" cancelled, then a reload: nothing asked either time, and
        // no row for the third Series editor.
        win = await panel.openAssign();
        await win.chooseRole(ROLE.sectionEditor);
        await win.search();
        await win.choosePerson(p.sc.name);
        await win.cancel();
        expect(dialogs.count()).toBe(asked);
        await reloadWorkflow(page, panel, submissionId);
        expect(dialogs.count()).toBe(asked);
        await expect
            .poll(async () => unordered((await panel.rowLines()).map((lines) => lines[1])))
            .toEqual(unordered([p.au.name, p.sa.name, p.sb.name]));

        // "Assign" with a typed message, the list on its blank entry.
        win = await panel.openAssign();
        await win.chooseRole(ROLE.sectionEditor);
        await win.search();
        await win.choosePerson(p.sc.name);
        await expect(win.templateSelect()).toHaveValue('');
        await win.typeMessage(TAKE_OVER);
        await sendAndRead(page, () => win.ok(), NOTICES.added);
        await expect(panel.row(p.sc.name, ROLE.sectionEditor)).toHaveCount(1);
        const takeOver = await readMail(pkpMail, p.sc, subject);
        expect(takeOver.from.Address).toBe(p.mgr.email);
        expectBody(takeOver, TAKE_OVER);
        list = await discussionsAgain(panel);
        await expect(list.row(subject)).toHaveCount(4);

        // A message of only spaces is sent, blank.
        win = await panel.openNotify(p.sa.name);
        await win.typeMessage('   ');
        await sendAndRead(page, () => win.send());
        await expect.poll(mailsToFirst, {timeout: 20_000}).toBe(3);
        expectBody(await readMail(pkpMail, p.sa, subject), '');
        list = await discussionsAgain(panel);
        discussion = await openNewestDiscussion(panel, list, subject, 5);
        await expect(discussion.messages()).toHaveCount(1);
        await expect(discussion.note(discussion.messages().first())).toHaveText(/^\s*$/);
        await discussion.close();

        // "Notify" on one's own row: the email and the discussion go to
        // oneself, with no other participant.
        const sa = panelOn(saPage, tag);
        await sa.goto(submissionId, {menuKey: STAGE_KEY.submission});
        win = await sa.openNotify(p.sa.name);
        await expect(win.sentence(p.sa.name)).toBeVisible();
        await expectTemplates(win, [DISCUSSION, ASSIGN_EDITOR, REFERENCE.name]);
        await win.typeMessage(COMPARE);
        await sendAndRead(saPage, () => win.send());
        const own = await readMail(pkpMail, p.sa, subject, COMPARE);
        expect(own.from.Address).toBe(p.sa.email);
        expectBody(own, COMPARE);
        const ownList = await discussionsAgain(sa);
        discussion = await openNewestDiscussion(sa, ownList, subject, 4);
        await expect(discussion.note(discussion.messages().first())).toHaveText(COMPARE);
        await discussion.expectParticipants([listed(p.sa)]);
        await discussion.close();
    });

    test("S7: a role's options: recommend only, and no metadata permission", async ({asUser, ompApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s7', testInfo);
        const p = await seedPress(
            ompApi,
            tag,
            {
                mgr: ['Mira', 'Manager', ['manager']],
                sa: ['Sam', 'Series', ['sectionEditor']],
                sb: ['Sue', 'Second', ['sectionEditor', 'reader']],
                sc: ['Tia', 'Third', ['sectionEditor']],
                sd: ['Finn', 'Fourth', ['sectionEditor'], {series: ['reviews']}],
                ed: ['Erin', 'Editor', ['editor']],
                au: ['Ava', 'Author', ['author']],
            },
            {
                extra: {
                    series: [
                        {path: 'monographs', title: 'Monographs'},
                        {path: 'reviews', title: 'Reviews'},
                    ],
                },
            }
        );
        const seed = (suffix, title, more) =>
            ompApi.createSubmission({tag: `${tag}${suffix}`, context: tag, submitter: p.au.username, title: `${title} ${tag}`, ...more});
        const first = await seed('a', 'First', {participants: [part(p.sa, 'sectionEditor')]});
        const second = await seed('b', 'Second', {participants: [part(p.sb, 'sectionEditor')]});
        const draft = await seed('c', 'Draft', {submitted: false, series: 'reviews', files: [{file: 'article.pdf'}]});

        const page = await pageFor(asUser, p.mgr.username);
        const panel = panelOn(page, tag);
        /** A submission's row "Edit" opens on these boxes; "Cancel". */
        const expectAssignment = async (submission, person, {recommendOnly, metadata}) => {
            await panel.goto(submission.submissionId, {menuKey: STAGE_KEY.submission});
            const win = await panel.openEdit(person.name);
            await expect(win.recommendOnlyBox()).toBeChecked({checked: recommendOnly});
            await expect(win.metadataBox()).toBeChecked({checked: metadata});
            await win.cancel();
            await expect
                .poll(() => linesOf(panel, person))
                .toEqual(ParticipantsPanel.lines(person, ROLE.sectionEditor, {recommendOnly}));
        };

        // An assignment before the change.
        await expectAssignment(first, p.sa, {recommendOnly: false, metadata: true});

        // The Role Options of the Series editor role.
        const roles = new RoleOptionsForm(page, tag);
        await roles.gotoRoles();
        await roles.openRole(ROLE.sectionEditor);
        await expect(roles.roleOptionsHeading()).toBeVisible();
        await roles.recommendOnlyBox().check();
        await roles.permitMetadataEditBox().uncheck();
        await roles.save();

        // The existing assignments: the permission withdrawn, the limit not
        // set, no third line.
        await expectAssignment(first, p.sa, {recommendOnly: false, metadata: false});
        await expectAssignment(second, p.sb, {recommendOnly: false, metadata: false});

        // A new assignment starts from the role's options.
        await panel.goto(first.submissionId, {menuKey: STAGE_KEY.submission});
        let assign = await panel.openAssign();
        await assign.chooseRole(ROLE.sectionEditor);
        await assign.search();
        await assign.choosePerson(p.sc.name);
        await expect(assign.recommendOnlyBox()).toBeVisible();
        await expect(assign.recommendOnlyBox()).toBeChecked();
        await expect(assign.metadataBox()).toBeVisible();
        await expect(assign.metadataBox()).not.toBeChecked();
        await assign.ok();
        await expect
            .poll(() => linesOf(panel, p.sc))
            .toEqual(ParticipantsPanel.lines(p.sc, ROLE.sectionEditor, {recommendOnly: true}));

        // An automatic assignment, the Author's draft submitted in the
        // series: limited from the start.
        const authorPage = await pageFor(asUser, p.au.username);
        await authorPage.goto(wizardUrl(tag, draft.submissionId));
        await expectWizardOpen(authorPage);
        await completeAndSubmitDraft(authorPage, null);
        await expectAssignment(draft, p.sd, {recommendOnly: true, metadata: false});

        // One of two roles ended: the row stays with its whole menu, and the
        // person no longer opens the submission.
        const access = new UsersAccessPage(page, tag);
        await access.goto();
        await access.openUserEdit(p.sb.givenName);
        const member = new SendInvitationWizard(page);
        await member.pressRemoveRole(ROLE.sectionEditor);
        await member.confirmRemoveRole(ROLE.sectionEditor);
        await panel.goto(second.submissionId, {menuKey: STAGE_KEY.submission});
        await expect(panel.row(p.sb.name, ROLE.sectionEditor)).toHaveCount(1);
        await panel.expectMenu(p.sb.name, FULL_MENU);
        const sb = panelOn(await pageFor(asUser, p.sb.username), tag);
        await sb.frame.expectAccessDeniedPage(sb.frame.editorialUrl(second.submissionId), ACCESS_DENIED.role);

        // Control: the Press editor role, left as it was.
        await panel.goto(first.submissionId, {menuKey: STAGE_KEY.submission});
        assign = await panel.openAssign();
        expect(await assign.selectedRole()).toBe(ROLE.editor);
        await assign.choosePerson(p.ed.name);
        await expect(assign.recommendOnlyBox()).toBeVisible();
        await expect(assign.recommendOnlyBox()).not.toBeChecked();
        await expect(assign.metadataBox()).toBeHidden();
        await expect(assign.boxHeading('Permissions')).toBeHidden();
        await assign.cancel();
    });

    test('S8: the automatic "Editor Assigned (Auto)" email', async ({asUser, ompApi, pkpMail}, testInfo) => {
        test.setTimeout(420_000);
        const tag = makeTag('s8', testInfo);
        const title = `Submission ${tag}`;
        const ownTitle = `Own ${tag}`;
        const subject = assignedSubject(tag);
        const contact = {contactName: 'Jo Contact', contactEmail: `contact${tag}@mail.test`};
        const p = await seedPress(
            ompApi,
            tag,
            {
                au: ['Ava', 'Author', ['author']],
                ed: ['Erin', 'Editor', ['editor']],
                sa: ['Sam', 'Series', ['sectionEditor']],
                op: ['Otto', 'Optout', ['sectionEditor'], {notifications: {notificationSubmissionSubmitted: {email: false}}}],
                du: ['Dana', 'Dual', ['editor', 'sectionEditor']],
                pe: ['Pat', 'Production', ['productionEditor']],
                fc: ['Fay', 'Funding', ['funding']],
                e2: ['Edna', 'Submitter', ['editor', 'author']],
            },
            {context: contact}
        );
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title,
            submitted: false,
            participants: [
                part(p.ed, 'editor'),
                part(p.sa, 'sectionEditor'),
                part(p.op, 'sectionEditor'),
                part(p.du, 'editor'),
                part(p.du, 'sectionEditor'),
                part(p.pe, 'productionEditor'),
                part(p.fc, 'funding'),
            ],
        });

        // "Submit": the Author finishes the draft in the wizard.
        const authorPage = await pageFor(asUser, p.au.username);
        await authorPage.goto(wizardUrl(tag, submissionId));
        await expectWizardOpen(authorPage);
        await completeAndSubmitDraft(authorPage, `u35s8${tag}.txt`);

        // The editors' mailboxes: one email each, from the press's contact,
        // with the link, title, author and abstract, asking to send the
        // submission for review or decline it.
        let link = null;
        for (const person of [p.ed, p.sa, p.du]) {
            const mail = await readMail(pkpMail, person, subject);
            expect(await pkpMail.count({to: person.email, subject})).toBe(1);
            expect(mail.from).toEqual({Name: contact.contactName, Address: contact.contactEmail});
            for (const text of [
                title,
                p.au.name,
                'Abstract',
                `Seeded abstract for ${tag}.`,
                'please forward the submission to the review stage',
                'please decline the submission',
            ]) {
                expect(mail.text).toContain(text);
            }
            const href = pkpMail.extractLink(mail.html, title);
            expect(href).toContain(`workflowSubmissionId=${submissionId}`);
            if (person === p.ed) {
                link = new URL(href);
            }
        }

        // The link: the Press editor lands on the submission's workflow.
        const edPage = await pageFor(asUser, p.ed.username);
        const panel = panelOn(edPage, tag);
        await edPage.goto(link.pathname + link.search);
        await panel.frame.expectOpen(submissionId);
        await expect(panel.heading()).toBeVisible({timeout: 30_000});

        // The Activity Log: one line per person emailed.
        await panel.frame.openActivityLog();
        await expect(panel.frame.activityLogRow(`An email has been sent: ${subject}`)).toHaveCount(3);
        await panel.frame.closeActivityLog();

        // An editor's own submission, sent as "Press editor".
        const e2Page = await pageFor(asUser, p.e2.username);
        await e2Page.goto(startUrl(tag));
        await fillStartForm(e2Page, {title: ownTitle});
        await e2Page.getByRole('group', {name: /^Submit As/}).getByRole('radio', {name: ROLE.editor, exact: true}).check();
        await beginButton(e2Page).click();
        await e2Page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 30_000});
        await expectWizardOpen(e2Page);
        await completeAndSubmitDraft(e2Page, `u35s8own${tag}.txt`);
        await readMail(pkpMail, p.e2, subject, ownTitle);

        // Control: no such email to the opted-out Series editor, the
        // Production editor or the Funding coordinator, while the first
        // Series editor's arrived from the same "Submit".
        for (const person of [p.op, p.pe, p.fc]) {
            await pkpMail.expectNone({to: person.email, subject, afterControl: {to: p.sa.email, subject}});
        }
    });
});
