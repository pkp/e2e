// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U35-stage-participants.spec.js
 *
 * Stage participants — the OPS suite of stable-3_5_0 (spec:
 * lines/stable-3_5_0/docs/specs/U35-stage-participants.md). One test per
 * canonical scenario the spec runs on a preprint server, in the server's own
 * words (Preprint Server manager, Moderator, the one Production entry): the
 * common scenarios 3–7 without their {OJS OMP} bullets, and the server's own
 * scenario 9. Scenarios 1, 2 and 8 are the journal's and the press's.
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out): A1, A2, A4, A6, A7, A8, A9, A11, A12, A14, A15,
 * A16, A18, A19, A20, A21, A22, A23, OPS3, OPS4. Where a scenario passes one
 * of them the test stays silent: the Activity Log's assignment and removal
 * lines are read without the "User" cell (A14); every predefined message is
 * chosen once "Message" has loaded (A20); S9 reads the opening of "Editor
 * Assigned", not how it ends (A15); "Notification sent to users." is accepted
 * in the Production entry's "Notification" box or at the top right (OPS4,
 * `sentNotice`). OPS1 is read as the spec's current text (S9).
 *
 * Seeding: scenario endpoints only, nothing set on screen but S7's Role
 * Options and ended role, which are the scenario. Every test runs on a
 * scratch preprint server with throwaway accounts, because it reads a mailbox
 * (Mailpit is shared: every mail claim is scoped by a recipient naming app
 * and test, A8), needs a second manager, changes a role's options or reads a
 * notice, which any concurrent session of a shared account can take
 * (patterns.md parallel lesson 2). A person a scenario assigns on screen is
 * seeded in the server only. Every absence is a settled read paired with a
 * positive control taken the same way (M4, M6). Everything runs in the
 * parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {unordered} = require('../../../../shared/playwright/support/order.js');
const {legacyAnswerApplied, legacyLoadsSettled} = require('../../../../shared/playwright/support/legacy.js');
const {TasksPanel, DISCUSSION_TASK} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {ACCESS_DENIED} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {
    ParticipantsPanel,
    LeavePageDialogs,
    RoleOptionsForm,
    RemoveParticipantDialog,
    notice,
    stageNotice,
    NOTICES,
    BOX_LABELS,
    TEMPLATE_LABEL,
    UNSAVED_QUESTION,
    REMOVE_SENTENCE,
} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {UsersRolesPage, SendInvitationWizard} = require('../pages/UserInvitationPages.js');
const {wizardUrl, expectWizardOpen, completeAndSubmitDraft} = require('../pages/SubmissionWizardPages.js');
const appContext = require('../support/app.context.js');

/** OPS's role names as the screens spell them. */
const ROLE = {
    manager: 'Preprint Server manager',
    moderator: 'Moderator',
    author: 'Author',
};

/** The one stage entry: its name, its menu key, its list of discussions. */
const PRODUCTION = 'Production';
const PRODUCTION_KEY = 'workflow_5';
const DISCUSSIONS = 'Discussions';

/** The stage's predefined messages, and the text of its "Discussion (…)". */
const DISCUSSION = 'Discussion (Production)';
const EDITOR_ASSIGNED = 'Editor Assigned';
const PLACEHOLDER = 'Please enter your message.';

/** The row menu's four items, in order (Rule 1). */
const FULL_MENU = ['Edit', 'Notify', 'Login As', 'Remove'];

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u35${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A text with its whitespace folded, for sentence matching. */
const flat = (text) => (text || '').replace(/\s+/g, ' ').trim();

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** A scratch server's name, and the subject that carries it (Rule 5's second table). */
const serverName = (tag) => `Server ${tag}`;
const regarding = (tag) => `A message regarding ${serverName(tag)}`;

/**
 * A scratch preprint server holding the given throwaway accounts, each
 * `{key: [givenName, familyName, roles, more keys of the account]}`; returns
 * them by key with `username`, `name` (the full name) and `email`. `extra`
 * holds further keys of the seed.
 */
async function seedServer(opsApi, tag, accounts, {extra = {}} = {}) {
    const people = {};
    const users = [];
    for (const [key, [givenName, familyName, roles, more = {}]] of Object.entries(accounts)) {
        const username = `${key}${tag}`;
        people[key] = {username, givenName, familyName, name: `${givenName} ${familyName}`, email: `${username}@mail.test`};
        users.push({username, givenName, familyName, roles, ...more});
    }
    await opsApi.createContext({tag, context: {name: serverName(tag)}, users, ...extra});
    return people;
}

/** A participants[] entry for a seeded account. */
const part = (person, role, extra = {}) => ({username: person.username, role, ...extra});

/** A person as a discussion's window lists them (`expectParticipants`). */
const listed = (person) => [person.name, person.username];

/** A window's predefined messages are the blank entry, first, and exactly `names` (in no fixed order). */
async function expectTemplates(win, names) {
    const options = await win.templateOptions();
    expect(options[0]).toBe('');
    expect(unordered(options.slice(1))).toEqual(unordered(names));
}

/** Open a signed-in page for `username` (every actor goes through `asUser`). */
async function pageFor(asUser, username) {
    return (await asUser(username)).newPage();
}

/** The Participants panel of a preprint server's workflow. */
const panelOn = (page, contextPath) => new ParticipantsPanel(page, contextPath, {appContext});

/** The lines of the person's row on the panel, the initials badge first (undefined with no row). */
const linesOf = async (panel, person) => (await panel.rowLines()).find((lines) => lines[1] === person.name);

/** Open the header's Tasks panel on a server's editorial dashboard and return it, its list loaded. */
async function openTasks(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/dashboard/editorial`);
    const tasks = new TasksPanel(page);
    await expect(tasks.bell()).toBeVisible({timeout: 30_000});
    await tasks.open();
    await tasks.expectSettled();
    return tasks;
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
 * "Notification sent to users." wherever the server shows it: in the
 * Production entry's own "Notification" box or at the top right (OPS4; both
 * accepted, neither asserted as the contract).
 */
const sentNotice = (page) => stageNotice(page, NOTICES.notified).or(notice(page, NOTICES.notified));

/**
 * Do `press` and read the notice it raises. The same notice of the press
 * before is waited out first (a toast stands five seconds, the stage's box
 * until the entry is opened again), so the one read is this press's.
 */
async function pressAndRead(shown, press) {
    await expect(shown).toHaveCount(0, {timeout: 15_000});
    await press();
    await expect(shown.first()).toBeVisible();
}

/** The Production entry's discussions, read again through the workflow menu with no page load (Side effects). */
async function discussionsAgain(panel) {
    await panel.reopenStage(PRODUCTION);
    const list = panel.discussions(DISCUSSIONS);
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
    test('S3: change an assignment with "Edit"', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s3', testInfo);
        const p = await seedServer(opsApi, tag, {
            mgr: ['Mira', 'Manager', ['manager']],
            sa: ['Sam', 'Moderator', ['sectionEditor']],
            sb: ['Sue', 'Second', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title: `Preprint ${tag}`,
            participants: [part(p.sa, 'sectionEditor'), part(p.sb, 'sectionEditor')],
        });

        const page = await pageFor(asUser, p.mgr.username);
        const dialogs = new LeavePageDialogs(page);
        const panel = panelOn(page, tag);
        await panel.goto(submissionId, {menuKey: PRODUCTION_KEY});
        /** The row reads the name and the role, with the limit's third line or without it. */
        const expectRow = (person, {limited}) =>
            expect
                .poll(() => linesOf(panel, person))
                .toEqual(ParticipantsPanel.lines(person, ROLE.moderator, {recommendOnly: limited}));
        await expectRow(p.sa, {limited: false});
        await expectRow(p.sb, {limited: false});

        // "Edit Assignment": the participant in bold with the role, the boxes
        // as the assignment stands, and no message box.
        let win = await panel.openEdit(p.sa.name, ROLE.moderator);
        await expect(win.title()).toHaveText('Edit Assignment');
        await expect(win.form()).toContainText('Participant');
        await expect(win.form()).toContainText(`${p.sa.name} (${ROLE.moderator})`);
        await expect(win.boldName(p.sa.name)).toBeVisible();
        await expect(win.recommendOnlyBox()).not.toBeChecked();
        await expect(win.metadataBox()).toBeChecked();
        await expect(win.messageFields()).toHaveCount(0);

        // Both boxes changed: the row gains the third line, the other's none.
        await win.recommendOnlyBox().check();
        await win.metadataBox().uncheck();
        await pressAndRead(notice(page, NOTICES.changed), () => win.ok());
        await expectRow(p.sa, {limited: true});
        await expectRow(p.sb, {limited: false});

        // "Edit" again: the boxes as saved; "Cancel" closes.
        win = await panel.openEdit(p.sa.name, ROLE.moderator);
        await expect(win.recommendOnlyBox()).toBeChecked();
        await expect(win.metadataBox()).not.toBeChecked();
        await win.cancel();
        expect(dialogs.count()).toBe(0);

        // Escape with a box changed: the question; its "Cancel" keeps the
        // window, its "OK" closes it and leaves the workflow open.
        win = await panel.openEdit(p.sa.name, ROLE.moderator);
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
        win = await panel.openEdit(p.sa.name, ROLE.moderator);
        await win.recommendOnlyBox().uncheck();
        await expectAsked(dialogs, 'accept', () => reloadWorkflow(page, panel, submissionId), LEAVE_PAGE);
        await win.expectClosed();
        await expectRow(p.sa, {limited: true});

        // ("Another stage" is {OJS OMP}: Production is the server's only entry.)

        // Back to the start: the third line gone. Control: the second
        // Moderator's row never changed.
        win = await panel.openEdit(p.sa.name, ROLE.moderator);
        await win.recommendOnlyBox().uncheck();
        await win.metadataBox().check();
        await pressAndRead(notice(page, NOTICES.changed), () => win.ok());
        await expectRow(p.sa, {limited: false});
        await expectRow(p.sb, {limited: false});
    });

    test('S4: what an assigned editor may change on the panel', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const p = await seedServer(opsApi, tag, {
            sa: ['Sam', 'Moderator', ['sectionEditor']],
            sb: ['Sue', 'Second', ['sectionEditor']],
            ed: ['Erin', 'Recommending', ['manager']],
            m1: ['Mira', 'Manager', ['manager']],
            m2: ['Max', 'Twofold', ['manager', 'author']],
            au: ['Ava', 'Author', ['author']],
        });
        const first = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title: `First ${tag}`,
            participants: [
                part(p.sa, 'sectionEditor'),
                part(p.sb, 'sectionEditor', {recommendOnly: true}),
                part(p.ed, 'manager', {recommendOnly: true}),
            ],
        });
        const second = await opsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: p.m2.username,
            title: `Second ${tag}`,
            participants: [part(p.sa, 'sectionEditor')],
        });

        // The deciding Moderator: no "Edit" on their own row nor on the
        // Preprint Server manager's; the second Moderator's opens both
        // boxes, ticked.
        const saPage = await pageFor(asUser, p.sa.username);
        const saDialogs = new LeavePageDialogs(saPage);
        const sa = panelOn(saPage, tag);
        await sa.goto(first.submissionId);
        await expect(sa.assignButton()).toBeVisible();
        await sa.expectMenu(p.sa.name, ['Notify', 'Remove']);
        await sa.expectMenu(p.ed.name, ['Notify', 'Remove']);
        let win = await sa.openEdit(p.sb.name);
        await expect(win.title()).toHaveText('Edit Assignment');
        await expect(win.recommendOnlyBox()).toBeChecked();
        await expect(win.metadataBox()).toBeChecked();
        await win.cancel();
        expect(saDialogs.count()).toBe(0);

        // The recommending Moderator: no "Edit" on the deciding one's row;
        // the Author's opens "Permissions" alone.
        const sb = panelOn(await pageFor(asUser, p.sb.username), tag);
        await sb.goto(first.submissionId);
        await expect(sb.assignButton()).toBeVisible();
        await sb.expectMenu(p.sa.name, ['Notify', 'Remove']);
        win = await sb.openEdit(p.au.name);
        await expect(win.title()).toHaveText('Edit Assignment');
        await expect(win.metadataBox()).toBeVisible();
        await expect(win.recommendOnlyBox()).toHaveCount(0);
        await win.cancel();

        // The recommending Preprint Server manager: "Permissions" alone on
        // the deciding Moderator's row.
        const ed = panelOn(await pageFor(asUser, p.ed.username), tag);
        await ed.goto(first.submissionId);
        win = await ed.openEdit(p.sa.name);
        await expect(win.title()).toHaveText('Edit Assignment');
        await expect(win.metadataBox()).toBeVisible();
        await expect(win.recommendOnlyBox()).toHaveCount(0);
        await win.cancel();

        // (The Production editor, the Copyeditor and the reviewing manager
        // are {OJS OMP}.)

        // The Preprint Server manager who is the second submission's Author,
        // on the editorial dashboard: the panel, with nothing of a manager's
        // in it.
        const m2 = panelOn(await pageFor(asUser, p.m2.username), tag);
        await m2.goto(second.submissionId, {menuKey: PRODUCTION_KEY});
        await expect(m2.row(p.sa.name, ROLE.moderator)).toHaveCount(1);
        await expect(m2.assignButton()).toHaveCount(0);
        await m2.expectMenu(p.sa.name, ['Notify', 'Login As']);

        // Control: the manager on neither submission has "Assign", and
        // "Edit" on the two rows where the deciding Moderator had none.
        const m1 = panelOn(await pageFor(asUser, p.m1.username), tag);
        await m1.goto(first.submissionId);
        await expect(m1.assignButton()).toBeVisible();
        for (const person of [p.sa, p.ed]) {
            await m1.expectMenu(person.name, FULL_MENU);
        }
        await m1.goto(second.submissionId, {menuKey: PRODUCTION_KEY});
        await expect(m1.assignButton()).toBeVisible();
        await m1.expectMenu(p.sa.name, FULL_MENU);
    });

    test('S5: remove a participant', async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s5', testInfo);
        const p = await seedServer(opsApi, tag, {
            mgr: ['Mira', 'Manager', ['manager']],
            m2: ['Max', 'Another', ['manager']],
            mo: ['Moe', 'Moderator', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const first = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title: `First ${tag}`,
            participants: [part(p.mo, 'sectionEditor')],
        });
        const second = await opsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: p.au.username,
            title: `Second ${tag}`,
            participants: [part(p.m2, 'manager')],
        });
        const author = ParticipantsPanel.lines(p.au, ROLE.author);

        // Control, before "OK": the panel lists the Moderator's row.
        const page = await pageFor(asUser, p.mgr.username);
        const panel = panelOn(page, tag);
        await panel.goto(first.submissionId, {menuKey: PRODUCTION_KEY});
        await panel.expectRows([ParticipantsPanel.lines(p.mo, ROLE.moderator), author]);

        // The dialog: "Remove" in red, the sentence, "OK" in red and
        // "Cancel"; "Cancel" keeps the row.
        await panel.openMenu(p.mo.name, ROLE.moderator);
        await expect(panel.menuItem('Remove')).toHaveClass(/text-negative/);
        await panel.menuItem('Remove').click();
        let dialog = new RemoveParticipantDialog(page);
        await dialog.expectOpen();
        await expect(dialog.title()).toBeVisible();
        await expect(dialog.root).toContainText(REMOVE_SENTENCE);
        await expect(dialog.okButton()).toHaveClass(/text-negative/);
        await expect(dialog.cancelButton()).toBeVisible();
        await dialog.cancel();
        await panel.expectRows([ParticipantsPanel.lines(p.mo, ROLE.moderator), author]);

        // "OK": the Moderator's row is gone (the Author's stays).
        dialog = await panel.openRemove(p.mo.name, ROLE.moderator);
        await dialog.ok();
        await panel.expectRows([author]);

        // ("The other stages", "The dashboard" and the "Needs editor" view
        // are {OJS OMP}.)

        // The Activity Log.
        await panel.reland();
        await panel.frame.openActivityLog();
        await expect(
            panel.frame.activityLogRow(`"${p.mo.name}" (${p.mo.username}) is removed as a ${ROLE.moderator}.`)
        ).toHaveCount(1);
        await panel.frame.closeActivityLog();

        // The second Preprint Server manager's own row: removed, with no
        // "Error" window; the submission stays open with "Assign", and opens
        // the same way again.
        const m2Page = await pageFor(asUser, p.m2.username);
        const m2 = panelOn(m2Page, tag);
        await m2.goto(second.submissionId, {menuKey: PRODUCTION_KEY});
        await m2.expectRows([ParticipantsPanel.lines(p.m2, ROLE.manager), author]);
        dialog = await m2.openRemove(p.m2.name, ROLE.manager);
        await dialog.ok();
        const stillOpen = async () => {
            await m2.expectRows([author]);
            await legacyLoadsSettled(m2Page);
            await expect(m2.assignButton()).toBeVisible();
            await m2.frame.expectOpen(second.submissionId);
            await expect(m2.frame.errorDialog()).toHaveCount(0);
        };
        await stillOpen();
        await reloadWorkflow(m2Page, m2, second.submissionId);
        await stillOpen();
    });

    test('S6: notify a participant', async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.setTimeout(600_000);
        const tag = makeTag('s6', testInfo);
        const title = `Preprint ${tag}`;
        const subject = regarding(tag);
        const message = 'Please check the reference list.';
        const REFERENCE = {name: 'Reference check', subject: 'Citations to check', body: 'Please check the citations.'};
        const DRAFT = 'Draft note.';
        const FUNDING = 'Please confirm the funding statement.';
        const TAKE_OVER = 'Please take over the reference checks.';
        const COMPARE = 'Compare the two reference lists.';
        const p = await seedServer(
            opsApi,
            tag,
            {
                mgr: ['Mira', 'Manager', ['manager']],
                sa: ['Sam', 'Moderator', ['sectionEditor']],
                sb: ['Sue', 'Second', ['sectionEditor'], {notifications: {notificationNewQuery: {enabled: false}}}],
                sc: ['Tom', 'Third', ['sectionEditor']],
                au: ['Ava', 'Author', ['author']],
            },
            {extra: {emailTemplates: [{alternateTo: 'DISCUSSION_NOTIFICATION_PRODUCTION', ...REFERENCE}]}}
        );
        const {submissionId} = await opsApi.createSubmission({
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
        await panel.goto(submissionId, {menuKey: PRODUCTION_KEY});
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
        await pressAndRead(sentNotice(page), () => win.send());

        // The first Moderator's mailbox.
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

        // The first Moderator's Tasks panel.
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

        // "Notify" to the second Moderator: sent, a second discussion.
        await panel.reland();
        win = await panel.openNotify(p.sb.name);
        await win.chooseTemplate(DISCUSSION);
        await win.typeMessage(message);
        await pressAndRead(sentNotice(page), () => win.send());
        list = await discussionsAgain(panel);
        await list.expectNames([subject, subject]);

        // Their mailbox and Tasks panel have nothing of it; control: the
        // first one's email and row, sent and read the same way.
        await pkpMail.expectNone({to: p.sb.email, subject, afterControl: {to: p.sa.email, subject}});
        const sbTasks = await openTasks(await pageFor(asUser, p.sb.username), tag);
        await expect(sbTasks.rows().filter({hasText: 'started a discussion'})).toHaveCount(0);

        // The close control. With the list untouched the window closes at
        // once, the typed message with it.
        await panel.goto(submissionId, {menuKey: PRODUCTION_KEY});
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
        list = panel.discussions(DISCUSSIONS);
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
        await pressAndRead(sentNotice(page), () => win.send());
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
        await expectTemplates(win, [DISCUSSION, EDITOR_ASSIGNED, REFERENCE.name]);
        await win.chooseTemplate(REFERENCE.name);
        expect(flat(await win.messageText())).toBe(REFERENCE.body);
        await pressAndRead(sentNotice(page), () => win.send());
        const reference = await readMail(pkpMail, p.sa, REFERENCE.subject);
        expect(reference.from.Address).toBe(p.mgr.email);
        expectBody(reference, REFERENCE.body);
        list = await discussionsAgain(panel);
        await expect(list.row(REFERENCE.subject)).toHaveCount(1);

        // "Assign" cancelled, then a reload: nothing asked either time, and
        // no row for the third Moderator.
        win = await panel.openAssign();
        await win.chooseRole(ROLE.moderator);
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
        await win.chooseRole(ROLE.moderator);
        await win.search();
        await win.choosePerson(p.sc.name);
        await expect(win.templateSelect()).toHaveValue('');
        await win.typeMessage(TAKE_OVER);
        await pressAndRead(notice(page, NOTICES.added), () => win.ok());
        await expect(panel.row(p.sc.name, ROLE.moderator)).toHaveCount(1);
        const takeOver = await readMail(pkpMail, p.sc, subject);
        expect(takeOver.from.Address).toBe(p.mgr.email);
        expectBody(takeOver, TAKE_OVER);
        list = await discussionsAgain(panel);
        await expect(list.row(subject)).toHaveCount(4);

        // A message of only spaces is sent, blank.
        win = await panel.openNotify(p.sa.name);
        await win.typeMessage('   ');
        await pressAndRead(sentNotice(page), () => win.send());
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
        await sa.goto(submissionId, {menuKey: PRODUCTION_KEY});
        win = await sa.openNotify(p.sa.name);
        await expect(win.sentence(p.sa.name)).toBeVisible();
        await expectTemplates(win, [DISCUSSION, EDITOR_ASSIGNED, REFERENCE.name]);
        await win.typeMessage(COMPARE);
        await pressAndRead(sentNotice(saPage), () => win.send());
        const own = await readMail(pkpMail, p.sa, subject, COMPARE);
        expect(own.from.Address).toBe(p.sa.email);
        expectBody(own, COMPARE);
        const ownList = await discussionsAgain(sa);
        discussion = await openNewestDiscussion(sa, ownList, subject, 4);
        await expect(discussion.note(discussion.messages().first())).toHaveText(COMPARE);
        await discussion.expectParticipants([listed(p.sa)]);
        await discussion.close();
    });

    test("S7: a role's options: recommend only, and no metadata permission", async ({asUser, opsApi}, testInfo) => {
        test.setTimeout(360_000);
        const tag = makeTag('s7', testInfo);
        const p = await seedServer(
            opsApi,
            tag,
            {
                mgr: ['Mira', 'Manager', ['manager']],
                sa: ['Sam', 'Moderator', ['sectionEditor']],
                sb: ['Sue', 'Second', ['sectionEditor', 'reader']],
                sc: ['Tia', 'Third', ['sectionEditor']],
                sd: ['Finn', 'Fourth', ['sectionEditor'], {sections: ['REV']}],
                m2: ['Max', 'Another', ['manager']],
                au: ['Ava', 'Author', ['author']],
            },
            {
                extra: {
                    sections: [
                        {abbrev: 'PRE', title: 'Preprints', wordCount: 0},
                        {abbrev: 'REV', title: 'Reviews', wordCount: 0},
                    ],
                },
            }
        );
        const seed = (suffix, title, more) =>
            opsApi.createSubmission({tag: `${tag}${suffix}`, context: tag, submitter: p.au.username, title: `${title} ${tag}`, ...more});
        const first = await seed('a', 'First', {section: 'PRE', participants: [part(p.sa, 'sectionEditor')]});
        const second = await seed('b', 'Second', {section: 'PRE', participants: [part(p.sb, 'sectionEditor')]});
        const draft = await seed('c', 'Draft', {submitted: false, section: 'REV', galleys: [{label: 'PDF', file: 'preprint.pdf'}]});

        const page = await pageFor(asUser, p.mgr.username);
        const panel = panelOn(page, tag);
        /** A submission's row "Edit" opens on these boxes; "Cancel". */
        const expectAssignment = async (submission, person, {recommendOnly, metadata}) => {
            await panel.goto(submission.submissionId, {menuKey: PRODUCTION_KEY});
            const win = await panel.openEdit(person.name);
            await expect(win.recommendOnlyBox()).toBeChecked({checked: recommendOnly});
            await expect(win.metadataBox()).toBeChecked({checked: metadata});
            await win.cancel();
            await expect
                .poll(() => linesOf(panel, person))
                .toEqual(ParticipantsPanel.lines(person, ROLE.moderator, {recommendOnly}));
        };

        // An assignment before the change.
        await expectAssignment(first, p.sa, {recommendOnly: false, metadata: true});

        // The Role Options of the Moderator role.
        const roles = new RoleOptionsForm(page, tag);
        await roles.gotoRoles();
        await roles.openRole(ROLE.moderator);
        await expect(roles.roleOptionsHeading()).toBeVisible();
        await roles.recommendOnlyBox().check();
        await roles.permitMetadataEditBox().uncheck();
        await roles.save();

        // The existing assignments: the permission withdrawn, the limit not
        // set, no third line.
        await expectAssignment(first, p.sa, {recommendOnly: false, metadata: false});
        await expectAssignment(second, p.sb, {recommendOnly: false, metadata: false});

        // A new assignment starts from the role's options.
        await panel.goto(first.submissionId, {menuKey: PRODUCTION_KEY});
        let assign = await panel.openAssign();
        await assign.chooseRole(ROLE.moderator);
        await assign.search();
        await assign.choosePerson(p.sc.name);
        await expect(assign.recommendOnlyBox()).toBeVisible();
        await expect(assign.recommendOnlyBox()).toBeChecked();
        await expect(assign.metadataBox()).toBeVisible();
        await expect(assign.metadataBox()).not.toBeChecked();
        await assign.ok();
        await expect
            .poll(() => linesOf(panel, p.sc))
            .toEqual(ParticipantsPanel.lines(p.sc, ROLE.moderator, {recommendOnly: true}));

        // An automatic assignment, the Author's draft submitted in the
        // section "Reviews": limited from the start.
        const authorPage = await pageFor(asUser, p.au.username);
        await authorPage.goto(wizardUrl(tag, draft.submissionId));
        await expectWizardOpen(authorPage);
        await completeAndSubmitDraft(authorPage);
        await expectAssignment(draft, p.sd, {recommendOnly: true, metadata: false});

        // One of two roles ended. Before it the second submission opens for
        // its Moderator (the control); after it the row stays with its whole
        // menu, and the same address is refused.
        const sb = panelOn(await pageFor(asUser, p.sb.username), tag);
        await sb.goto(second.submissionId, {menuKey: PRODUCTION_KEY});
        const access = new UsersRolesPage(page, tag);
        await access.goto();
        await access.openUserEdit(p.sb.givenName);
        const member = new SendInvitationWizard(page);
        await member.pressRemoveRole(member.activeRow(ROLE.moderator));
        await member.confirmRemoveRole(ROLE.moderator);
        await panel.goto(second.submissionId, {menuKey: PRODUCTION_KEY});
        await expect(panel.row(p.sb.name, ROLE.moderator)).toHaveCount(1);
        await panel.expectMenu(p.sb.name, FULL_MENU);
        await sb.frame.expectAccessDeniedPage(sb.frame.editorialUrl(second.submissionId), ACCESS_DENIED.role);

        // Control: the Preprint Server manager role, left as it was.
        await panel.goto(first.submissionId, {menuKey: PRODUCTION_KEY});
        assign = await panel.openAssign();
        expect(await assign.selectedRole()).toBe(ROLE.manager);
        await assign.choosePerson(p.m2.name);
        await expect(assign.recommendOnlyBox()).toBeVisible();
        await expect(assign.recommendOnlyBox()).not.toBeChecked();
        await expect(assign.metadataBox()).toBeHidden();
        await expect(assign.boxHeading('Permissions')).toBeHidden();
        await assign.cancel();
    });

    test('S9: assign a Moderator on a preprint server', {tag: '@smoke'}, async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.setTimeout(240_000);
        const tag = makeTag('s9', testInfo);
        const message = 'Please moderate this preprint.';
        const p = await seedServer(opsApi, tag, {
            mgr: ['Mira', 'Manager', ['manager']],
            m2: ['Max', 'Another', ['manager']],
            mo: ['Moe', 'Moderator', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
            a2: ['Abe', 'Second', ['author']],
        });
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title: `Preprint ${tag}`,
        });
        const author = ParticipantsPanel.lines(p.au, ROLE.author);

        // The role list, the manager role preselected; no box shows before a
        // person is chosen.
        const page = await pageFor(asUser, p.mgr.username);
        const panel = panelOn(page, tag);
        await panel.goto(submissionId, {menuKey: PRODUCTION_KEY});
        await panel.expectRows([author]);
        let win = await panel.openAssign();
        await expect(win.title()).toHaveText('Assign Participant');
        expect(await win.roleOptions()).toEqual([ROLE.manager, ROLE.moderator, ROLE.author]);
        expect(await win.selectedRole()).toBe(ROLE.manager);
        await expect(win.recommendOnlyBox()).toBeHidden();
        await expect(win.metadataBox()).toBeHidden();

        // "Moderator": "Assignment privileges" unticked, "Permissions" ticked.
        await win.chooseRole(ROLE.moderator);
        await win.search();
        await win.expectPeople([p.mo.name]);
        await win.choosePerson(p.mo.name);
        await expect(win.boxHeading('Assignment privileges')).toBeVisible();
        await expect(win.recommendOnlyBox()).toBeVisible();
        await expect(win.recommendOnlyBox()).not.toBeChecked();
        await expect(win.boxHeading('Permissions')).toBeVisible();
        await expect(win.metadataBox()).toBeVisible();
        await expect(win.metadataBox()).toBeChecked();
        await expect(win.root.getByText(BOX_LABELS.recommendOnly)).toBeVisible();
        await expect(win.root.getByText(BOX_LABELS.canChangeMetadata)).toBeVisible();

        // The predefined messages: the blank entry is the one chosen; the
        // letter fills "Message" with the recipient's name as a tag, and
        // "Discussion (Production)" takes its place.
        await expect(win.root.getByText(TEMPLATE_LABEL, {exact: true})).toBeVisible();
        await expect(win.templateSelect()).toHaveValue('');
        await expectTemplates(win, [DISCUSSION, EDITOR_ASSIGNED]);
        await win.chooseTemplate(EDITOR_ASSIGNED);
        expect(flat(await win.messageText())).toMatch(/^Dear NAME,/);
        await win.chooseTemplate(DISCUSSION);
        expect(flat(await win.messageText())).toBe(PLACEHOLDER);
        await win.typeMessage(message);
        await pressAndRead(notice(page, NOTICES.added), () => win.ok());
        const assigned = [ParticipantsPanel.lines(p.mo, ROLE.moderator), author];
        await panel.expectRows(assigned);

        // The Moderator's mailbox: from the manager, the message, the
        // discussion footer and its unsubscribe link.
        const mail = await readMail(pkpMail, p.mo, regarding(tag));
        expect(mail.from.Address).toBe(p.mgr.email);
        expectBody(mail, message);
        expect(pkpMail.extractLink(mail.html, 'unsubscribe')).toMatch(/\/notification\/unsubscribe\?/);

        // The Activity Log.
        await panel.reland();
        await panel.frame.openActivityLog();
        await expect(
            panel.frame.activityLogRow(`${p.mo.name} (${p.mo.username}) was assigned to this submission as a ${ROLE.moderator}.`)
        ).toHaveCount(1);
        await panel.frame.closeActivityLog();

        // "Author": "Permissions" ticked, no "Assignment privileges"; "Cancel".
        await panel.reland();
        win = await panel.openAssign();
        await win.chooseRole(ROLE.author);
        await win.search();
        await win.choosePerson(p.a2.name);
        await expect(win.metadataBox()).toBeVisible();
        await expect(win.metadataBox()).toBeChecked();
        await expect(win.recommendOnlyBox()).toBeHidden();
        await expect(win.boxHeading('Assignment privileges')).toBeHidden();
        await win.cancel();

        // Control: the second Preprint Server manager, from the preselected
        // role's list: "Assignment privileges" appears, no "Permissions".
        win = await panel.openAssign();
        expect(await win.selectedRole()).toBe(ROLE.manager);
        await win.choosePerson(p.m2.name);
        await expect(win.recommendOnlyBox()).toBeVisible();
        await expect(win.boxHeading('Assignment privileges')).toBeVisible();
        await expect(win.metadataBox()).toBeHidden();
        await expect(win.boxHeading('Permissions')).toBeHidden();
        await win.cancel();
        await panel.expectRows(assigned);
    });
});
