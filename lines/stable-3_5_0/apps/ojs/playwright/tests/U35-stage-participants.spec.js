// @ts-check
/**
 * @file playwright/tests/U35-stage-participants.spec.js
 *
 * Stage participants — OJS suite, one test per canonical scenario the spec
 * runs on OJS (scenarios 1 to 8; scenario 9 is OPS-only).
 * Spec: docs/specs/U35-stage-participants.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A6 🐞: S1 reads the Section Editor's discussion task row and asserts
 *   nothing about a task of "Assign Editor"'s own.
 * - A14 🐞: S1 and S5 read the Activity Log's event sentences, never the
 *   "User" column of the assignment and removal lines.
 * - A15 🐞: S1 reads the "Assign Editor" email's discussion footer and its
 *   unsubscribe link, never how many footers the email carries.
 * - A18 🐞: S1 and S6 leave "Assign Participant" by "Cancel" only with
 *   "Search" pressed, never after a role chosen without it.
 * - A20 🐞: a predefined message is chosen once "Message" has loaded.
 * - OJS1 🐞: S8 reads the automatic email's request to send the submission
 *   for review or decline it, never the button name it quotes.
 * - A1 🐞, A4 🐞, A7 🐞, A9 🐞, A11 🐞, A12 🐞, A16 🐞, A19 🐞, A21 🐞,
 *   A22 🐞, A2 ❓, A8 ❓, A23 ❓.
 * - OPS1, OPS3, OPS4: another app's territory.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only (A1, A7). Every test seeds its own submission with a unique
 * tag (M5), on a scratch journal with throwaway accounts (footnote s),
 * because each reads a mailbox (Mailpit is shared, A8), reads a notice (a
 * shared account's other sessions can take it), needs a role the roster
 * lacks, or changes a role's options. A person a scenario assigns on
 * screen is seeded in the journal only (a seeded participant leaves the
 * "Assign" list). Every given is seeded, the Notifications boxes of S6 and
 * S8 (`users[].notifications`) and S6's added message (`emailTemplates[]`)
 * included. Every absence is read with a settled locator (the exact row
 * list, the exact menu, a recipient-scoped mail read after a control) and
 * paired with a positive control taken the same way (M4, M6). Waits are
 * web-first (A5). Everything runs in the parallel `ojs` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {unordered} = require('../../../../shared/playwright/support/order.js');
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
} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {StartSubmissionPage, SubmissionWizardPage, FIXTURE_PDF_NAME} = require('../pages/SubmissionWizardPage.js');
const {UsersRolesPage, SendInvitationWizard} = require('../pages/UserInvitationPages.js');

/** OJS's role names as the screens spell them. */
const ROLE = {
    editor: 'Journal editor',
    sectionEditor: 'Section editor',
    guestEditor: 'Guest editor',
    productionEditor: 'Production editor',
    copyeditor: 'Copyeditor',
    author: 'Author',
};

/** The stage entries' menu keys and the Submission stage's list of discussions (OJS). */
const STAGE_KEY = {submission: 'workflow_1', copyediting: 'workflow_4'};
const SUBMISSION_DISCUSSIONS = 'Pre-Review Discussions';

/** The Submission stage's predefined messages as installed. */
const DISCUSSION_TEMPLATE = 'Discussion (Submission)';
const ASSIGN_EDITOR = 'Assign Editor';
const TEMPLATE_TEXT = 'Please enter your message.';
const ASSIGN_EDITOR_LINE = 'The following submission has been assigned to you to see through the editorial process.';

/** The "needs an editor" task sentence of a Journal Manager's Tasks panel. */
const NEEDS_EDITOR_TASK = 'A new article has been submitted to which an editor needs to be assigned.';

/** The scratch journals' "Journal initials", which the "Request Copyedit" subject ends on. */
const INITIALS = 'U35J';

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u35${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway or roster account's address (scenarios.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A scratch journal's name, and the two subjects a stage's messages go out under (Rule 5). */
const journalNameOf = (tag) => `Journal ${tag}`;
const messageSubject = (tag) => `A message regarding ${journalNameOf(tag)}`;
const assignedSubject = (tag) => `You have been assigned as an editor on a submission to ${journalNameOf(tag)}`;

/** A mail body with its whitespace folded, for sentence matching. */
const flat = (text) => (text || '').replace(/\s+/g, ' ');

/**
 * A scratch journal holding the given throwaway accounts, each
 * `{key: [givenName, familyName, roles, {…more users[] keys}]}`; returns
 * them by key with `username`, `name` (the full name) and `email`.
 */
async function seedJournal(ojsApi, tag, accounts, {contact = false, extra = {}} = {}) {
    const people = {};
    const users = [];
    for (const [key, [givenName, familyName, roles, more = {}]] of Object.entries(accounts)) {
        const username = `${key}${tag}`;
        people[key] = {username, givenName, familyName, name: `${givenName} ${familyName}`, email: mailOf(username)};
        users.push({username, givenName, familyName, roles, ...more});
    }
    const context = {name: journalNameOf(tag), acronym: INITIALS};
    if (contact) {
        Object.assign(context, {contactName: 'Jo Contact', contactEmail: `contact${tag}@mail.test`});
    }
    await ojsApi.createContext({tag, context, users, ...extra});
    return people;
}

/** A participants[] entry for a seeded account. */
const part = (person, role, extra = {}) => ({username: person.username, role, ...extra});

/** A person as a discussion's window lists them. */
const inDiscussion = (person) => [person.name, person.username];

/**
 * Read the "Assign Participant" role list by permission level: `levels` in
 * order, the roles of one level in no fixed order (Rule 3; footnote d: the
 * options are ordered by role id alone, and several roles share one).
 */
async function expectRoleLevels(win, levels) {
    const options = await win.roleOptions();
    let at = 0;
    const shown = levels.map((level) => unordered(options.slice(at, (at += level.length))));
    expect({levels: shown, count: options.length}).toEqual({levels: levels.map(unordered), count: levels.flat().length});
}

/** Neither box of "Assign Participant" is on screen. */
async function expectNoBoxes(win) {
    await expect(win.recommendOnlyBox()).toBeHidden();
    await expect(win.metadataBox()).toBeHidden();
    await expect(win.boxHeading('Assignment privileges')).toBeHidden();
    await expect(win.boxHeading('Permissions')).toBeHidden();
}

/** Both boxes of "Assign Participant" are on screen, ticked as given. */
async function expectBoxes(win, {recommendOnly, permissions}) {
    await expect(win.boxHeading('Assignment privileges')).toBeVisible();
    await expect(win.recommendOnlyBox()).toBeVisible();
    await expect(win.recommendOnlyBox()).toBeChecked({checked: recommendOnly});
    await expect(win.boxHeading('Permissions')).toBeVisible();
    await expect(win.metadataBox()).toBeVisible();
    await expect(win.metadataBox()).toBeChecked({checked: permissions});
}

/** A person's row as its lines, the first when they hold several roles (auto-waited). */
async function expectLines(panel, person, lines) {
    await expect.poll(async () => (await panel.rowLines()).find((row) => row[1] === person.name)).toEqual(lines);
}

/** Open a signed-in page for `person` (every actor goes through `asUser`, as U32 does). */
async function pageFor(asUser, username) {
    return (await asUser(username)).newPage();
}

/** Open the header's Tasks panel on a journal's dashboard and return it, its list loaded. */
async function openTasks(page, journalPath) {
    await page.goto(`/index.php/${journalPath}/dashboard/editorial`);
    const tasks = new TasksPanel(page);
    await expect(tasks.bell()).toBeVisible({timeout: 30_000});
    await tasks.open();
    await tasks.expectSettled();
    return tasks;
}

/** Walk a draft that has its details and file filled in through the wizard, and submit it. */
async function submitDraft(wizard, submissionId) {
    await wizard.continueTo('Contributors');
    await wizard.continueTo('For the Editors');
    await wizard.continueToReview(submissionId);
    await wizard.submitAndConfirm();
}

/** The dashboard's "Needs editor" view, loaded afresh, holding `count` submissions. */
async function openNeedsEditor(dash, count) {
    await dash.goto();
    await dash.openView('Needs editor');
    await dash.expectViewHeading('Needs editor', count);
}

test.describe('stage participants', () => {
    test('S1: assign a Section Editor with "Assign Editor"', {tag: '@smoke'}, async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s1', testInfo);
        const title = `Submission ${tag}`;
        const subject = assignedSubject(tag);
        const p = await seedJournal(ojsApi, tag, {
            ed: ['Erin', 'Editor', ['editor']],
            mgr: ['Mira', 'Manager', ['manager']],
            sa: ['Sam', 'Section', ['sectionEditor']],
            sb: ['Sue', 'Second', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await ojsApi.createSubmission({tag, context: tag, submitter: p.au.username, title});

        // Control, before "OK": the Journal Manager's Tasks panel lists the
        // needs-an-editor task and the "Needs editor" view lists the
        // submission.
        const mgrPage = await pageFor(asUser, p.mgr.username);
        let tasks = await openTasks(mgrPage, tag);
        await expect(tasks.row(NEEDS_EDITOR_TASK).filter({hasText: title})).toHaveCount(1);
        const dash = new EditorialDashboardPage(mgrPage, tag);
        await openNeedsEditor(dash, 1);
        await expect(dash.row(title)).toHaveCount(1);

        // The "Assign Participant" window: on the panel, which lists the
        // Author's row, press "Assign".
        const page = await pageFor(asUser, p.ed.username);
        const dialogs = new LeavePageDialogs(page);
        const panel = new ParticipantsPanel(page, tag);
        await panel.goto(submissionId, {menuKey: STAGE_KEY.submission});
        await panel.expectRows([ParticipantsPanel.lines(p.au, ROLE.author)]);
        let win = await panel.openAssign();
        await expect(win.title()).toHaveText('Assign Participant');
        await expect(win.locateHeading()).toBeVisible();
        await expectRoleLevels(win, [
            [ROLE.editor],
            [ROLE.sectionEditor, ROLE.guestEditor],
            ['Funding coordinator'],
            [ROLE.author, 'Translator'],
        ]);
        expect(await win.selectedRole()).toBe(ROLE.editor);
        // It opens on the first role's people; neither box shows.
        await win.expectPeople([p.ed.name]);
        await expectNoBoxes(win);

        // Another role: the people stay the previous role's until "Search".
        await win.chooseRole(ROLE.sectionEditor);
        await win.expectPeople([p.ed.name]);
        await win.search();
        await expect.poll(async () => (await win.peopleNames()).sort()).toEqual([p.sa.name, p.sb.name].sort());

        // The two boxes once a Section Editor is chosen (the positive
        // control for their absence above).
        await win.choosePerson(p.sa.name);
        await expectBoxes(win, {recommendOnly: false, permissions: true});
        await expect(win.root.getByText(BOX_LABELS.recommendOnly)).toBeVisible();
        await expect(win.root.getByText(BOX_LABELS.canChangeMetadata)).toBeVisible();

        // Another person, same role: the boxes stay as they were set.
        await win.recommendOnlyBox().check();
        await win.metadataBox().uncheck();
        await win.choosePerson(p.sb.name);
        await expectBoxes(win, {recommendOnly: true, permissions: false});
        await win.choosePerson(p.sa.name);
        await win.recommendOnlyBox().uncheck();
        await win.metadataBox().check();

        // The predefined message: a blank entry first, then "Discussion
        // (Submission)" and "Assign Editor" (their order among themselves is
        // the database's, scenarios.md); the letter fills "Message" with the
        // "NAME" tag.
        await expect(win.root.getByText(TEMPLATE_LABEL, {exact: true})).toBeVisible();
        const [blank, ...messages] = await win.templateOptions();
        expect(blank).toBe('');
        expect(messages.sort()).toEqual([DISCUSSION_TEMPLATE, ASSIGN_EDITOR].sort());
        await expect(win.templateSelect()).toHaveValue('');
        await win.chooseTemplate(ASSIGN_EDITOR);
        const letter = flat(await win.messageText());
        expect(letter).toMatch(/^\s*Dear NAME,/);
        expect(letter).toContain(ASSIGN_EDITOR_LINE);

        // "OK": the notice, and the new row above the Author's.
        await win.ok();
        await expect(notice(page, NOTICES.added)).toBeVisible();
        await panel.expectRows([
            ParticipantsPanel.lines(p.sa, ROLE.sectionEditor),
            ParticipantsPanel.lines(p.au, ROLE.author),
        ]);

        // The other stages list the Section Editor's row.
        for (const stage of ['Review', 'Copyediting', 'Production']) {
            await panel.openStage(stage);
            await expect(panel.row(p.sa.name, ROLE.sectionEditor)).toHaveCount(1);
        }

        // The Section Editor's mailbox: the letter from the Editor with
        // their name, the discussion footer and its unsubscribe link.
        const mail = await pkpMail.find({to: p.sa.email, subject});
        expect(mail.Subject).toBe(subject);
        expect(mail.From.Address).toBe(p.ed.email);
        const full = await pkpMail.fullMessage(mail.ID);
        const body = flat(full.Text);
        expect(body).toContain(`Dear ${p.sa.name},`);
        expect(body).toContain(ASSIGN_EDITOR_LINE);
        expect(body).toContain('Reply to this comment at');
        expect(body).toMatch(/or unsubscribe .*from emails sent by/);
        expect(pkpMail.extractLink(full.HTML, 'unsubscribe')).toMatch(/\/notification\/unsubscribe\?/);

        // The discussion, on the Submission entry with no page load: its
        // participants are the Section Editor and the Editor, its first
        // entry the letter.
        await panel.openStage('Submission');
        const discussions = panel.discussions(SUBMISSION_DISCUSSIONS);
        await discussions.expectOpen();
        await discussions.expectNames([subject]);
        const discussion = await discussions.openDiscussion(subject);
        await discussion.expectParticipants([inDiscussion(p.sa), inDiscussion(p.ed)]);
        await expect(discussion.note(discussion.messages().first())).toContainText(ASSIGN_EDITOR_LINE);
        await discussion.close();

        // The Section Editor's Tasks panel.
        const saPage = await pageFor(asUser, p.sa.username);
        tasks = await openTasks(saPage, tag);
        await expect(
            tasks.row(DISCUSSION_TASK({creatorName: p.ed.name, name: subject, message: `Dear ${p.sa.name},`})).filter({hasText: title})
        ).toHaveCount(1);

        // The Journal Manager's Tasks panel and dashboard after "OK": the
        // task and the "Needs editor" entry are gone (the control above
        // read both, the same way).
        tasks = await openTasks(mgrPage, tag);
        await expect(tasks.row(NEEDS_EDITOR_TASK).filter({hasText: title})).toHaveCount(0);
        await openNeedsEditor(dash, 0);
        await expect(dash.row(title)).toHaveCount(0);

        // The Activity Log.
        await panel.goto(submissionId, {menuKey: STAGE_KEY.submission});
        await panel.frame.openActivityLog();
        await expect(
            panel.frame.activityLogRow(`${p.sa.name} (${p.sa.username}) was assigned to this submission as a Section editor.`)
        ).toHaveCount(1);
        await expect(panel.frame.activityLogRow('Notification sent to users.').filter({hasText: p.ed.name})).toHaveCount(1);
        const emailRow = panel.frame.activityLogRow(`An email has been sent: ${subject}`);
        await expect(emailRow).toHaveCount(1);
        await expect(await panel.revealViewEmailLink(emailRow)).toBeVisible();
        await panel.frame.closeActivityLog();

        // "Assign" again: the Section Editor list offers the second one and
        // not the first.
        await panel.reland();
        win = await panel.openAssign();
        await win.chooseRole(ROLE.sectionEditor);
        await win.search();
        await win.expectPeople([p.sb.name]);

        // "Cancel": the window closes without a question.
        await win.choosePerson(p.sb.name);
        await win.cancel();
        expect(dialogs.count()).toBe(0);
        const oneSectionEditorRow = async () =>
            panel.expectRows([
                ParticipantsPanel.lines(p.sa, ROLE.sectionEditor),
                ParticipantsPanel.lines(p.au, ROLE.author),
            ]);
        await oneSectionEditorRow();

        // The close control asks; its box's "Cancel" keeps the window, a
        // second press and "OK" close it.
        win = await panel.openAssign();
        dialogs.answerNext('dismiss');
        await win.closeControl().click();
        await expect.poll(() => dialogs.count()).toBe(1);
        expect(dialogs.last()).toMatchObject({type: 'confirm', message: UNSAVED_QUESTION});
        await expect(win.roleSelect()).toBeVisible();
        dialogs.answerNext('accept');
        await win.closeControl().click();
        await expect.poll(() => dialogs.count()).toBe(2);
        expect(dialogs.last()).toMatchObject({type: 'confirm', message: UNSAVED_QUESTION});
        await win.expectClosed();
        await oneSectionEditorRow();

        // "Assign" and a reload: the browser's leave-page box; kept, the
        // window stays; answered to leave, the page reloads.
        win = await panel.openAssign();
        dialogs.answerNext('dismiss');
        await page.evaluate(() => window.location.reload()).catch(() => {});
        await expect.poll(() => dialogs.count()).toBe(3);
        expect(dialogs.last().type).toBe('beforeunload');
        await expect(win.roleSelect()).toBeVisible();
        dialogs.answerNext('accept');
        await page.reload();
        await expect.poll(() => dialogs.count()).toBe(4);
        expect(dialogs.last().type).toBe('beforeunload');
        await panel.frame.expectOpen(submissionId);
        await expect(panel.heading()).toBeVisible();
        await win.expectClosed();
        await oneSectionEditorRow();

        // Escape with the caret in "Message" does nothing; with the caret
        // out of it (the same press, the control) it asks, and "OK" closes
        // the window.
        win = await panel.openAssign();
        await win.focusMessage();
        await page.keyboard.press('Escape'); // lint-ok: escape the scenario presses Escape in "Message" (Rule 6c)
        await expect(win.roleSelect()).toBeVisible();
        expect(dialogs.count()).toBe(4);
        await win.pressTitle();
        expect(dialogs.count()).toBe(4);
        dialogs.answerNext('accept');
        await page.keyboard.press('Escape'); // lint-ok: escape the scenario presses Escape on "Assign Participant" (Rule 6c)
        await expect.poll(() => dialogs.count()).toBe(5);
        expect(dialogs.last()).toMatchObject({type: 'confirm', message: UNSAVED_QUESTION});
        await win.expectClosed();
        await oneSectionEditorRow();
    });

    test('S2: a Section Editor assigns a Copyeditor with "Request Copyedit"', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const title = `Submission ${tag}`;
        const accounts = {
            se: ['Sam', 'Section', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        };
        for (let i = 1; i <= 21; i++) {
            const nn = String(i).padStart(2, '0');
            accounts[`ce${nn}`] = [`Cora${nn}`, 'Copy', ['copyeditor'], i === 1 ? {affiliation: 'Harbour University'} : {}];
        }
        const p = await seedJournal(ojsApi, tag, accounts);
        const ce = p.ce01;
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title,
            decisions: ['sendExternalReview', 'accept'],
            reviewRounds: [{reviewers: []}],
            participants: [part(p.se, 'sectionEditor')],
        });
        const subject = `Submission ${submissionId} is ready to be copyedited for ${INITIALS}`;

        // The role list at Copyediting.
        const page = await pageFor(asUser, p.se.username);
        const panel = new ParticipantsPanel(page, tag);
        await panel.goto(submissionId, {menuKey: STAGE_KEY.copyediting});
        const win = await panel.openAssign();
        await expectRoleLevels(win, [
            [ROLE.editor, ROLE.productionEditor],
            [ROLE.sectionEditor, ROLE.guestEditor],
            [ROLE.copyeditor, 'Marketing and sales coordinator'],
            [ROLE.author, 'Translator'],
        ]);
        expect([ROLE.editor, ROLE.productionEditor]).toContain(await win.selectedRole());

        // "Copyeditor": the people stay as they were until "Search".
        const before = await win.peopleNames();
        await win.chooseRole(ROLE.copyeditor);
        await win.expectPeople(before);
        await win.search();
        await expect(win.people()).toHaveCount(20);
        await expect(win.itemsLine()).toHaveText(/^\s*20 of 21 items\s*$/);
        await expect(win.loadMoreLink()).toBeVisible();
        // Scrolling to the list's end loads nothing; "Load more" shows all.
        await win.people().last().scrollIntoViewIfNeeded();
        await page.mouse.wheel(0, 2000);
        await expect(win.people()).toHaveCount(20);
        await win.loadMoreLink().click();
        await expect(win.people()).toHaveCount(21);
        const everyCopyeditor = Object.keys(accounts).filter((key) => key.startsWith('ce')).map((key) => p[key].name);
        await expect.poll(async () => (await win.peopleNames()).sort()).toEqual(everyCopyeditor.sort());

        // "Search User By Name": the username, the email address and the
        // affiliation in small letters each leave the first Copyeditor alone;
        // the whole list between them shows that each search ran.
        for (const text of [ce.username, ce.email, 'harbour university']) {
            await win.search(text);
            await win.expectPeople([ce.name]);
            if (text !== 'harbour university') {
                await win.search('');
                await expect(win.people()).toHaveCount(20);
            }
        }

        // The box: "Permissions" unticked, no "Assignment privileges".
        await win.choosePerson(ce.name);
        await expect(win.metadataBox()).toBeVisible();
        await expect(win.metadataBox()).not.toBeChecked();
        await expect(win.recommendOnlyBox()).toBeHidden();
        await expect(win.boxHeading('Assignment privileges')).toBeHidden();

        // "Request Copyedit": the letter with the "NAME" tag; "OK".
        const [blank, ...messages] = await win.templateOptions();
        expect(blank).toBe('');
        expect(messages.sort()).toEqual(['Discussion (Copyediting)', 'Request Copyedit'].sort()); // the order is the database's (scenarios.md)
        await win.chooseTemplate('Request Copyedit');
        const letter = flat(await win.messageText());
        expect(letter).toMatch(/^\s*Dear NAME,/);
        expect(letter).toContain('A new submission is ready to be copyedited:');
        await win.ok();
        await expect(notice(page, NOTICES.added)).toBeVisible();
        await panel.expectRows([
            ParticipantsPanel.lines(p.se, ROLE.sectionEditor),
            ParticipantsPanel.lines(ce, ROLE.copyeditor),
            ParticipantsPanel.lines(p.au, ROLE.author),
        ]);

        // The Production entry lists no Copyeditor row.
        await panel.openStage('Production');
        await panel.expectRows([
            ParticipantsPanel.lines(p.se, ROLE.sectionEditor),
            ParticipantsPanel.lines(p.au, ROLE.author),
        ]);

        // The Copyeditor's mailbox: the letter with their name, ending with
        // the Section Editor's full name above the discussion footer.
        const mail = await pkpMail.find({to: ce.email, subject});
        expect(mail.Subject).toBe(subject);
        expect(mail.From.Address).toBe(p.se.email);
        const body = flat((await pkpMail.fullMessage(mail.ID)).Text);
        expect(body).toContain(`Dear ${ce.name},`);
        expect(body).toContain('A new submission is ready to be copyedited:');
        expect(body).toMatch(new RegExp(`${p.se.name}\\s*—\\s*Reply to this comment at`));

        // The Copyeditor's screen: no "Assign", "Notify" alone in every row's
        // menu, and the discussion's task row.
        const cePage = await pageFor(asUser, ce.username);
        const cePanel = new ParticipantsPanel(cePage, tag);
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
        await expect(
            tasks.row(DISCUSSION_TASK({creatorName: p.se.name, name: subject, message: `Dear ${ce.name},`})).filter({hasText: title})
        ).toHaveCount(1);

        // Control: the Section Editor's panel offers "Assign", and "Edit" and
        // "Remove" in the Copyeditor's row.
        await panel.goto(submissionId, {menuKey: STAGE_KEY.copyediting});
        await expect(panel.assignButton()).toBeVisible();
        await panel.expectMenu(ce.name, ['Edit', 'Notify', 'Remove']);
    });

    test('S3: change an assignment with "Edit"', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const p = await seedJournal(ojsApi, tag, {
            mgr: ['Mira', 'Manager', ['manager']],
            sa: ['Sam', 'Section', ['sectionEditor']],
            sb: ['Sue', 'Second', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title: `Submission ${tag}`,
            participants: [part(p.sa, 'sectionEditor'), part(p.sb, 'sectionEditor')],
        });

        const page = await pageFor(asUser, p.mgr.username);
        const dialogs = new LeavePageDialogs(page);
        const panel = new ParticipantsPanel(page, tag);
        await panel.goto(submissionId, {menuKey: STAGE_KEY.submission});
        /** "OK" on "Edit Assignment": the window closes with the notice (an earlier one's gone first). */
        const okChanged = async (editWindow) => {
            await expect(notice(page, NOTICES.changed)).toHaveCount(0, {timeout: 15_000});
            await editWindow.ok();
            await expect(notice(page, NOTICES.changed)).toBeVisible();
        };
        /** The row reads the name and the role, with the limit's third line or without it. */
        const expectRow = (person, {limited}) =>
            expectLines(panel, person, ParticipantsPanel.lines(person, ROLE.sectionEditor, {recommendOnly: limited}));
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

        // Both boxes changed: the third line.
        await win.recommendOnlyBox().check();
        await win.metadataBox().uncheck();
        await okChanged(win);
        await expectRow(p.sa, {limited: true});
        await expectRow(p.sb, {limited: false});

        // "Edit" again: the boxes as saved; "Cancel" closes.
        win = await panel.openEdit(p.sa.name, ROLE.sectionEditor);
        await expect(win.recommendOnlyBox()).toBeChecked();
        await expect(win.metadataBox()).not.toBeChecked();
        await win.cancel();
        expect(dialogs.count()).toBe(0);

        // Escape with a box changed asks; the box's "Cancel" keeps the
        // window, a second Escape and "OK" close it, the workflow stays.
        win = await panel.openEdit(p.sa.name, ROLE.sectionEditor);
        await win.recommendOnlyBox().uncheck();
        dialogs.answerNext('dismiss');
        await page.keyboard.press('Escape'); // lint-ok: escape the scenario presses Escape on "Edit Assignment" (Rule 8f)
        await expect.poll(() => dialogs.count()).toBe(1);
        expect(dialogs.last()).toMatchObject({type: 'confirm', message: UNSAVED_QUESTION});
        await expect(win.okButton()).toBeVisible();
        await expect(win.recommendOnlyBox()).not.toBeChecked();
        dialogs.answerNext('accept');
        await page.keyboard.press('Escape'); // lint-ok: escape the scenario presses Escape on "Edit Assignment" (Rule 8f)
        await expect.poll(() => dialogs.count()).toBe(2);
        expect(dialogs.last()).toMatchObject({type: 'confirm', message: UNSAVED_QUESTION});
        await win.expectClosed();
        await expect(panel.heading()).toBeVisible();

        // A reload with a box changed: the leave-page box; confirmed, the
        // page reloads and nothing was saved.
        win = await panel.openEdit(p.sa.name, ROLE.sectionEditor);
        await expect(win.recommendOnlyBox()).toBeChecked();
        await win.recommendOnlyBox().uncheck();
        dialogs.answerNext('accept');
        await page.reload();
        await expect.poll(() => dialogs.count()).toBe(3);
        expect(dialogs.last().type).toBe('beforeunload');
        await panel.frame.expectOpen(submissionId);
        await expectRow(p.sa, {limited: true});
        await expectRow(p.sb, {limited: false});

        // Another stage: the Production entry's row reads the limit too.
        await panel.openStage('Production');
        await expectRow(p.sa, {limited: true});
        await expectRow(p.sb, {limited: false});

        // Back to the start: the third line gone.
        await panel.goto(submissionId, {menuKey: STAGE_KEY.submission});
        win = await panel.openEdit(p.sa.name, ROLE.sectionEditor);
        await win.recommendOnlyBox().uncheck();
        await win.metadataBox().check();
        await okChanged(win);
        await expectRow(p.sa, {limited: false});

        // Control: the second Section Editor's row never changed.
        await expectRow(p.sb, {limited: false});
    });

    test('S4: what an assigned editor may change on the panel', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s4', testInfo);
        const p = await seedJournal(ojsApi, tag, {
            sa: ['Sam', 'Section', ['sectionEditor']],
            sb: ['Sue', 'Second', ['sectionEditor']],
            ed: ['Erin', 'Editor', ['editor']],
            pe: ['Pat', 'Production', ['productionEditor']],
            m1: ['Mira', 'Manager', ['manager']],
            m2: ['Max', 'Manyroles', ['manager', 'author', 'copyeditor']],
            m3: ['Mona', 'Reviewing', ['manager', 'externalReviewer']],
            au: ['Ava', 'Author', ['author']],
        });
        const first = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title: `First ${tag}`,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: p.m3.username}]}],
            participants: [
                part(p.sa, 'sectionEditor'),
                part(p.sb, 'sectionEditor', {recommendOnly: true}),
                part(p.ed, 'editor', {recommendOnly: true}),
                part(p.m2, 'copyeditor'),
            ],
        });
        const second = await ojsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: p.m2.username,
            title: `Second ${tag}`,
            participants: [part(p.sa, 'sectionEditor')],
        });
        /** The people of the first submission's panel, on every stage but Copyediting. */
        const everyone = [p.ed, p.sa, p.sb, p.au];
        const expectPeopleOn = async (panel, people) =>
            expect
                .poll(async () => (await panel.rowLines()).map((lines) => lines[1]).sort(), {timeout: 30_000})
                .toEqual(people.map((person) => person.name).sort());

        // The deciding Section Editor.
        const saPage = await pageFor(asUser, p.sa.username);
        const saDialogs = new LeavePageDialogs(saPage);
        const sa = new ParticipantsPanel(saPage, tag);
        await sa.goto(first.submissionId);
        await expectPeopleOn(sa, everyone);
        await expect(sa.assignButton()).toBeVisible();
        await sa.expectMenu(p.sa.name, ['Notify', 'Remove']);
        await sa.expectMenu(p.ed.name, ['Notify', 'Remove']);
        let win = await sa.openEdit(p.sb.name);
        await expect(win.title()).toHaveText('Edit Assignment');
        await expect(win.recommendOnlyBox()).toBeChecked();
        await expect(win.metadataBox()).toBeChecked();
        await win.cancel();
        expect(saDialogs.count()).toBe(0);

        // The recommending Section Editor.
        const sbPage = await pageFor(asUser, p.sb.username);
        const sb = new ParticipantsPanel(sbPage, tag);
        await sb.goto(first.submissionId);
        await expect(sb.assignButton()).toBeVisible();
        await sb.expectMenu(p.sa.name, ['Notify', 'Remove']);
        win = await sb.openEdit(p.au.name);
        await expect(win.metadataBox()).toBeVisible();
        await expect(win.recommendOnlyBox()).toHaveCount(0);
        await win.cancel();

        // The recommending Editor.
        const edPage = await pageFor(asUser, p.ed.username);
        const ed = new ParticipantsPanel(edPage, tag);
        await ed.goto(first.submissionId);
        win = await ed.openEdit(p.sa.name);
        await expect(win.metadataBox()).toBeVisible();
        await expect(win.recommendOnlyBox()).toHaveCount(0);
        await win.cancel();

        // The Production editor, not assigned: "Assign" and "Edit" on every
        // row, the Editor's included, and the panel with "Assign" on the
        // other stages (Copyediting lists the Copyeditor too).
        const pePage = await pageFor(asUser, p.pe.username);
        const pe = new ParticipantsPanel(pePage, tag);
        await pe.goto(first.submissionId);
        await expect(pe.assignButton()).toBeVisible();
        await expectPeopleOn(pe, everyone);
        for (const person of everyone) {
            await pe.openMenu(person.name);
            await expect(pe.menuItem('Edit')).toBeVisible();
            await pe.closeMenu(person.name);
        }
        for (const [stage, people] of [
            ['Submission', everyone],
            ['Copyediting', [...everyone, p.m2]],
            ['Production', everyone],
        ]) {
            await pe.openStage(stage);
            await expect(pe.assignButton()).toBeVisible();
            await expectPeopleOn(pe, people);
        }

        // The second Journal Manager, the first submission's Copyeditor: the
        // panel on Copyediting alone, without "Assign".
        const m2Page = await pageFor(asUser, p.m2.username);
        const m2 = new ParticipantsPanel(m2Page, tag);
        await m2.frame.gotoEditorial(first.submissionId);
        const expectNoPanel = async (panel) => {
            await expect(panel.frame.noAccessBox()).toBeVisible({timeout: 30_000});
            await expect(panel.heading()).toHaveCount(0);
        };
        for (const stage of ['Submission', 'Production']) {
            await m2.pressMenuEntry(stage);
            await expectNoPanel(m2);
        }
        await m2.openStage('Copyediting');
        await expectPeopleOn(m2, [...everyone, p.m2]);
        await expect(m2.assignButton()).toHaveCount(0);
        await m2.expectMenu(p.sa.name, ['Notify', 'Login As']);

        // The same person on the second submission, as its Author, opened by
        // the address: the dashboard's row offers them no "View" (U23 Rule
        // 9a), nor the reviewing manager below.
        await m2.frame.gotoEditorial(second.submissionId);
        await expect(m2.heading()).toBeVisible({timeout: 30_000});
        await expectPeopleOn(m2, [p.sa, p.m2]);
        await expect(m2.assignButton()).toHaveCount(0);
        await m2.expectMenu(p.sa.name, ['Notify', 'Login As']);

        // The third Journal Manager, reviewing the first submission: no panel
        // on the stage it opens on nor on any other.
        const m3Page = await pageFor(asUser, p.m3.username);
        const m3 = new ParticipantsPanel(m3Page, tag);
        await m3.frame.gotoEditorial(first.submissionId);
        await expectNoPanel(m3);
        for (const stage of ['Submission', 'Copyediting', 'Production']) {
            await m3.pressMenuEntry(stage);
            await expectNoPanel(m3);
        }

        // Control: the first Journal Manager, not assigned, has "Assign" on
        // both, "Edit" on the two rows where the deciding Section Editor had
        // none, and "Edit" and "Remove" on the second one's Section Editor.
        const m1Page = await pageFor(asUser, p.m1.username);
        const m1 = new ParticipantsPanel(m1Page, tag);
        await m1.goto(first.submissionId);
        await expect(m1.assignButton()).toBeVisible();
        for (const person of [p.sa, p.ed]) {
            await m1.openMenu(person.name);
            await expect(m1.menuItem('Edit')).toBeVisible();
            await m1.closeMenu(person.name);
        }
        await m1.goto(second.submissionId);
        await expect(m1.assignButton()).toBeVisible();
        await m1.expectMenu(p.sa.name, ['Edit', 'Notify', 'Login As', 'Remove']);
    });

    test('S5: remove a participant', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const firstTitle = `First ${tag}`;
        const secondTitle = `Second ${tag}`;
        const p = await seedJournal(ojsApi, tag, {
            mgr: ['Mira', 'Manager', ['manager']],
            du: ['Dana', 'Dual', ['sectionEditor', 'copyeditor']],
            ed: ['Erin', 'Editor', ['editor']],
            sb: ['Sue', 'Second', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const first = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title: firstTitle,
            participants: [part(p.du, 'sectionEditor'), part(p.du, 'copyeditor')],
        });
        const second = await ojsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: p.au.username,
            title: secondTitle,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: []}],
            participants: [part(p.ed, 'editor'), part(p.sb, 'sectionEditor', {recommendOnly: true})],
        });

        // Control, before "OK": the "Needs editor" view lists neither
        // submission, and the panel lists the Section editor row.
        const page = await pageFor(asUser, p.mgr.username);
        const dash = new EditorialDashboardPage(page, tag);
        await openNeedsEditor(dash, 0);
        await expect(dash.row(firstTitle)).toHaveCount(0);
        const panel = new ParticipantsPanel(page, tag);
        await panel.goto(first.submissionId, {menuKey: STAGE_KEY.submission});
        await panel.expectRows([
            ParticipantsPanel.lines(p.du, ROLE.sectionEditor),
            ParticipantsPanel.lines(p.au, ROLE.author),
        ]);

        // The dialog: "Remove" in red, the question, "OK" in red and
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

        // "OK": the Section editor row is gone (the Author's stays).
        dialog = await panel.openRemove(p.du.name, ROLE.sectionEditor);
        await dialog.ok();
        await panel.expectRows([ParticipantsPanel.lines(p.au, ROLE.author)]);

        // The other stages: no Section editor row for the person;
        // Copyediting still lists their Copyeditor row.
        const authorLines = ParticipantsPanel.lines(p.au, ROLE.author);
        for (const [stage, rows] of [
            ['Review', [authorLines]],
            ['Copyediting', [ParticipantsPanel.lines(p.du, ROLE.copyeditor), authorLines]],
            ['Production', [authorLines]],
        ]) {
            await panel.openStage(stage);
            await panel.expectRows(rows);
        }

        // The Activity Log.
        await panel.goto(first.submissionId, {menuKey: STAGE_KEY.submission});
        await panel.frame.openActivityLog();
        await expect(
            panel.frame.activityLogRow(`"${p.du.name}" (${p.du.username}) is removed as a Section editor.`)
        ).toHaveCount(1);
        await panel.frame.closeActivityLog();

        // The dashboard: "Needs editor" lists the submission again, with
        // "Assign Editor".
        await openNeedsEditor(dash, 1);
        await expect(dash.row(firstTitle)).toHaveCount(1);
        await expect(dash.assignEditorButton(dash.row(firstTitle))).toBeVisible();

        // An Editor's own row, on the second submission: gone, no "Error"
        // window, and the submission stays open, "Assign" included, also
        // after a page load.
        const edPage = await pageFor(asUser, p.ed.username);
        const ed = new ParticipantsPanel(edPage, tag);
        await ed.goto(second.submissionId);
        dialog = await ed.openRemove(p.ed.name);
        await dialog.ok();
        const left = [ParticipantsPanel.lines(p.sb, ROLE.sectionEditor, {recommendOnly: true}), authorLines];
        const expectStillOpen = async () => {
            await ed.expectRows(left);
            await expect(ed.assignButton()).toBeVisible();
            await expect(ed.frame.errorDialog()).toHaveCount(0);
        };
        await expectStillOpen();
        await edPage.reload();
        await ed.frame.expectOpen(second.submissionId);
        await expectStillOpen();

        // Only a recommending editor left: "Needs editor" lists the first
        // submission still and not the second.
        await openNeedsEditor(dash, 1);
        await expect(dash.row(firstTitle)).toHaveCount(1);
        await expect(dash.row(secondTitle)).toHaveCount(0);

        // The last editor removed on Review: the second submission listed
        // too, without the "Assign Editor" the first one's row has.
        await panel.goto(second.submissionId);
        dialog = await panel.openRemove(p.sb.name);
        await dialog.ok();
        await panel.expectRows([authorLines]);
        await openNeedsEditor(dash, 2);
        await expect(dash.row(secondTitle)).toHaveCount(1);
        await expect(dash.assignEditorButton(dash.row(firstTitle))).toBeVisible();
        await expect(dash.assignEditorButton(dash.row(secondTitle))).toHaveCount(0);
    });

    test('S6: notify a participant', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(540_000);
        const tag = makeTag('s6', testInfo);
        const title = `Submission ${tag}`;
        const message = 'Please check the reference list.';
        const DRAFT = 'Draft note.';
        const SUBJECT = messageSubject(tag);
        const REFERENCE = {name: 'Reference check', subject: 'Citations to check', text: 'Please check the citations.'};
        const p = await seedJournal(
            ojsApi,
            tag,
            {
                mgr: ['Mira', 'Manager', ['manager']],
                sa: ['Sam', 'Section', ['sectionEditor']],
                sb: ['Sue', 'Second', ['sectionEditor'], {notifications: {notificationNewQuery: {enabled: false}}}],
                sc: ['Sid', 'Third', ['sectionEditor']],
                au: ['Ava', 'Author', ['author']],
            },
            {
                extra: {
                    emailTemplates: [
                        {
                            alternateTo: 'DISCUSSION_NOTIFICATION_SUBMISSION',
                            name: REFERENCE.name,
                            subject: REFERENCE.subject,
                            body: REFERENCE.text,
                        },
                    ],
                },
            }
        );
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title,
            participants: [part(p.sa, 'sectionEditor'), part(p.sb, 'sectionEditor')],
        });

        const page = await pageFor(asUser, p.mgr.username);
        const dialogs = new LeavePageDialogs(page);
        const panel = new ParticipantsPanel(page, tag);
        const list = panel.discussions(SUBMISSION_DISCUSSIONS);
        /** The stage's discussions, read after leaving the entry and coming back, no page load. */
        const expectDiscussions = async (names) => {
            await panel.reopenStage('Submission');
            await list.expectOpen();
            await list.expectNames(names);
        };
        /** "Notify": the window closes with the notice (an earlier send's gone first). */
        const sendNotified = async (notifyWindow, on = page) => {
            await expect(notice(on, NOTICES.notified)).toHaveCount(0, {timeout: 15_000});
            await notifyWindow.send();
            await expect(notice(on, NOTICES.notified)).toBeVisible();
        };
        /** The one email to `to` that holds `text`: its subject, sender and body's start. */
        const expectMail = async (to, text, {subject, from}) => {
            const mail = await pkpMail.find({to: to.email, contains: text});
            expect(mail.Subject).toBe(subject);
            expect(mail.From.Address).toBe(from.email);
            const full = await pkpMail.fullMessage(mail.ID);
            expect(flat(full.Text).trim().startsWith(text)).toBe(true);
            return full;
        };
        /** How many "A message regarding…" emails the first Section Editor holds. */
        const mailsToFirst = () => pkpMail.count({to: p.sa.email, subject: SUBJECT});

        // The "Notify" window.
        await panel.goto(submissionId, {menuKey: STAGE_KEY.submission});
        let win = await panel.openNotify(p.sa.name);
        await expect(win.title()).toHaveText('Notify');
        await expect(win.startDiscussionHeading()).toBeVisible();
        await expect(win.sentence(p.sa.name)).toBeVisible();
        await expect(win.templateLabel()).toBeVisible();
        await expect(win.templateSelect()).toBeVisible();
        await expect(win.root.getByText(/^\s*Message\s*\*?\s*$/)).toBeVisible();
        await expect(win.notifyButton()).toBeVisible();
        await expect(win.cancelControls()).toHaveCount(0);

        // "Message" empty: the window stays, with the warning; that no
        // discussion was added is read after the first send below, whose own
        // is then the only one.
        await win.pressNotify();
        await expect(notice(page, NOTICES.notifyRefused)).toBeVisible();
        await expect(win.notifyButton()).toBeVisible();

        // A predefined message, replaced by the Journal Manager's text.
        await win.chooseTemplate(DISCUSSION_TEMPLATE);
        expect(flat(await win.messageText()).trim()).toBe(TEMPLATE_TEXT);
        await win.typeMessage(message);
        await sendNotified(win);

        // The first Section Editor's mailbox.
        const full = await expectMail(p.sa, message, {subject: SUBJECT, from: p.mgr});
        expect(flat(full.Text)).toMatch(new RegExp(`^\\s*${message.replace('.', '\\.')}\\s*—\\s*Reply to this comment at`));
        expect(pkpMail.extractLink(full.HTML, 'unsubscribe')).toMatch(/\/notification\/unsubscribe\?/);

        // The discussion: one alone (the empty "Notify" added none), its
        // participants and first entry; its row names the sender under
        // "From".
        await expectDiscussions([SUBJECT]);
        let discussion = await list.openDiscussion(SUBJECT);
        await discussion.expectParticipants([inDiscussion(p.sa), inDiscussion(p.mgr)]);
        await expect(discussion.note(discussion.messages().first())).toHaveText(message);
        await discussion.close();
        await expectDiscussions([SUBJECT]);
        await list.expectRow(SUBJECT, {from: p.mgr.username});

        // The first Section Editor's Tasks panel.
        const saPage = await pageFor(asUser, p.sa.username);
        const saTasks = await openTasks(saPage, tag);
        await expect(
            saTasks.row(DISCUSSION_TASK({creatorName: p.mgr.name, name: SUBJECT, message})).filter({hasText: title})
        ).toHaveCount(1);

        // The Activity Log.
        await panel.reland();
        await panel.frame.openActivityLog();
        await expect(panel.frame.activityLogRow('Notification sent to users.').filter({hasText: p.mgr.name})).toHaveCount(1);
        const emailRow = panel.frame.activityLogRow(`An email has been sent: ${SUBJECT}`);
        await expect(emailRow).toHaveCount(1);
        await expect(await panel.revealViewEmailLink(emailRow)).toBeVisible();
        await panel.frame.closeActivityLog();

        // "Notify" to the second Section Editor: sent, a second discussion.
        await panel.reland();
        win = await panel.openNotify(p.sb.name);
        await win.chooseTemplate(DISCUSSION_TEMPLATE);
        await win.typeMessage(message);
        await sendNotified(win);
        await expectDiscussions([SUBJECT, SUBJECT]);

        // The second Section Editor's mailbox and Tasks panel stay empty of
        // it; control: the first one's email, sent the same way, arrived,
        // and their Tasks panel, read the same way, listed the row.
        await pkpMail.expectNone({to: p.sb.email, subject: SUBJECT, afterControl: {to: p.sa.email, subject: SUBJECT}});
        const sbPage = await pageFor(asUser, p.sb.username);
        const sbTasks = await openTasks(sbPage, tag);
        await expect(sbTasks.rows().filter({hasText: SUBJECT})).toHaveCount(0);

        // The close control: with only a typed message, the list untouched,
        // "<" closes the window at once, without a question.
        await panel.goto(submissionId, {menuKey: STAGE_KEY.submission});
        win = await panel.openNotify(p.sa.name);
        await win.typeMessage(DRAFT);
        await win.closeControl().click();
        await win.expectClosed();
        expect(dialogs.count()).toBe(0);

        // With a predefined message chosen, "<" asks; the box's "Cancel"
        // keeps the window as filled, a second "<" and "OK" close it.
        win = await panel.openNotify(p.sa.name);
        await win.chooseTemplate(DISCUSSION_TEMPLATE);
        dialogs.answerNext('dismiss');
        await win.closeControl().click();
        await expect.poll(() => dialogs.count()).toBe(1);
        expect(dialogs.last()).toMatchObject({type: 'confirm', message: UNSAVED_QUESTION});
        await expect(win.notifyButton()).toBeVisible();
        expect(flat(await win.messageText()).trim()).toBe(TEMPLATE_TEXT);
        dialogs.answerNext('accept');
        await win.closeControl().click();
        await expect.poll(() => dialogs.count()).toBe(2);
        expect(dialogs.last()).toMatchObject({type: 'confirm', message: UNSAVED_QUESTION});
        await win.expectClosed();
        await expectDiscussions([SUBJECT, SUBJECT]);

        // Escape with a predefined message chosen asks the same, its "OK"
        // closes the "Notify" window and the workflow stays open.
        win = await panel.openNotify(p.sa.name);
        await win.chooseTemplate(DISCUSSION_TEMPLATE);
        await win.templateSelect().focus();
        dialogs.answerNext('accept');
        await page.keyboard.press('Escape'); // lint-ok: escape the scenario presses Escape on the Notify window (Rule 11d)
        await expect.poll(() => dialogs.count()).toBe(3);
        expect(dialogs.last()).toMatchObject({type: 'confirm', message: UNSAVED_QUESTION});
        await win.expectClosed();
        await expect(panel.heading()).toBeVisible();
        // A reload with a predefined message chosen: the leave-page box;
        // confirmed, the page reloads.
        win = await panel.openNotify(p.sa.name);
        await win.chooseTemplate(DISCUSSION_TEMPLATE);
        dialogs.answerNext('accept');
        await page.reload();
        await expect.poll(() => dialogs.count()).toBe(4);
        expect(dialogs.last().type).toBe('beforeunload');
        await panel.frame.expectOpen(submissionId);
        await expect(panel.heading()).toBeVisible();
        await expectDiscussions([SUBJECT, SUBJECT]);

        // Only a typed message: Escape with the caret in the box does
        // nothing (the Escape above, the control, asked), and a reload goes
        // through with no box (the one above raised it).
        win = await panel.openNotify(p.sa.name);
        await win.typeMessage(DRAFT);
        await page.keyboard.press('Escape'); // lint-ok: escape the scenario presses Escape in "Message" (Rule 11d)
        await expect(win.notifyButton()).toBeVisible();
        expect(await win.messageText()).toBe(DRAFT);
        expect(dialogs.count()).toBe(4);
        dialogs.answerNext('accept'); // only so that a box, if one came, would not stall the reload
        await page.reload();
        await panel.frame.expectOpen(submissionId);
        await win.expectClosed();
        expect(dialogs.count()).toBe(4);
        dialogs.queue.length = 0;
        await expectDiscussions([SUBJECT, SUBJECT]);

        // Back to the blank entry: "Message" keeps the text; a typed message
        // goes out under the stage's "Discussion (…)" subject.
        const funding = 'Please confirm the funding statement.';
        win = await panel.openNotify(p.sa.name);
        await win.chooseTemplate(DISCUSSION_TEMPLATE);
        expect(flat(await win.messageText()).trim()).toBe(TEMPLATE_TEXT);
        await win.chooseBlankTemplate();
        await expect(win.templateSelect()).toHaveValue('');
        expect(flat(await win.messageText()).trim()).toBe(TEMPLATE_TEXT);
        await win.typeMessage(funding);
        await sendNotified(win);
        await expectMail(p.sa, funding, {subject: SUBJECT, from: p.mgr});
        // The first Section Editor holds exactly the two sent emails: none
        // from the close control, Escape or the reloads (bounded by the
        // email just found).
        expect(await mailsToFirst()).toBe(2);
        await pkpMail.expectNone({to: p.sa.email, contains: DRAFT, afterControl: {to: p.sa.email, contains: funding}});
        await expectDiscussions([SUBJECT, SUBJECT, SUBJECT]);

        // The message added on "Manage Emails": offered by its name, sent
        // under its subject.
        win = await panel.openNotify(p.sa.name);
        expect((await win.templateOptions()).sort()).toEqual(['', DISCUSSION_TEMPLATE, ASSIGN_EDITOR, REFERENCE.name].sort());
        await win.chooseTemplate(REFERENCE.name);
        expect(flat(await win.messageText()).trim()).toBe(REFERENCE.text);
        await sendNotified(win);
        await expectMail(p.sa, REFERENCE.text, {subject: REFERENCE.subject, from: p.mgr});
        const sent = [SUBJECT, SUBJECT, SUBJECT, REFERENCE.subject];
        await expectDiscussions(sent);

        // "Assign" cancelled, then a reload: no question, no leave-page box
        // (the reload above, read the same way, raised one), and no row for
        // the third Section Editor.
        let assign = await panel.openAssign();
        await assign.chooseRole(ROLE.sectionEditor);
        await assign.search();
        await assign.choosePerson(p.sc.name);
        await assign.cancel();
        expect(dialogs.count()).toBe(4);
        dialogs.answerNext('accept'); // as above
        await page.reload();
        await panel.frame.expectOpen(submissionId);
        await expect(panel.heading()).toBeVisible();
        expect(dialogs.count()).toBe(4);
        dialogs.queue.length = 0;
        const panelNames = async () => (await panel.rowLines()).map((lines) => lines[1]).sort();
        await expect.poll(panelNames).toEqual([p.au.name, p.sa.name, p.sb.name].sort());

        // "Assign" with a typed message and the list on its blank entry.
        const takeOver = 'Please take over the reference checks.';
        assign = await panel.openAssign();
        await assign.chooseRole(ROLE.sectionEditor);
        await assign.search();
        await assign.choosePerson(p.sc.name);
        await expect(assign.templateSelect()).toHaveValue('');
        await assign.typeMessage(takeOver);
        await assign.ok();
        await expect(notice(page, NOTICES.added)).toBeVisible();
        await expect(panel.row(p.sc.name, ROLE.sectionEditor)).toHaveCount(1);
        await expectMail(p.sc, takeOver, {subject: SUBJECT, from: p.mgr});
        sent.push(SUBJECT);
        await expectDiscussions(sent);

        // A message of only spaces: a third email to the first Section
        // Editor with nothing above the footer, and a fifth discussion of
        // the name, the last one listed, whose first entry is blank.
        win = await panel.openNotify(p.sa.name);
        await win.typeMessage('   ');
        await sendNotified(win);
        await expect.poll(mailsToFirst, {timeout: 20_000}).toBe(3);
        const spaces = await pkpMail.find({to: p.sa.email, subject: SUBJECT});
        expect(flat((await pkpMail.fullMessage(spaces.ID)).Text)).toMatch(/^\s*—\s*Reply to this comment at/);
        sent.push(SUBJECT);
        await expectDiscussions(sent);
        discussion = await panel.openDiscussionAt(list, SUBJECT, 4);
        await discussion.expectParticipants([inDiscussion(p.sa), inDiscussion(p.mgr)]);
        await expect(discussion.messages()).toHaveCount(1);
        await expect(discussion.note(discussion.messages().first())).toHaveText(/^\s*$/);
        await discussion.close();

        // "Notify" on one's own row: the first Section Editor to themselves.
        const compare = 'Compare the two reference lists.';
        const saPanel = new ParticipantsPanel(saPage, tag);
        await saPanel.goto(submissionId, {menuKey: STAGE_KEY.submission});
        win = await saPanel.openNotify(p.sa.name);
        await expect(win.sentence(p.sa.name)).toBeVisible();
        expect(await win.templateOptions()).toContain(REFERENCE.name);
        await win.typeMessage(compare);
        await sendNotified(win, saPage);
        await expectMail(p.sa, compare, {subject: SUBJECT, from: p.sa});
        await saPanel.reopenStage('Submission');
        const saList = saPanel.discussions(SUBMISSION_DISCUSSIONS);
        await saList.expectOpen();
        const own = await saPanel.openDiscussionAt(saList, SUBJECT, (await saList.row(SUBJECT).count()) - 1);
        await expect(own.note(own.messages().first())).toHaveText(compare);
        await own.expectParticipants([inDiscussion(p.sa)]);
    });

    test("S7: a role's options: recommend only, and no metadata permission", async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(360_000);
        const tag = makeTag('s7', testInfo);
        const p = await seedJournal(
            ojsApi,
            tag,
            {
                mgr: ['Mira', 'Manager', ['manager']],
                sa: ['Sam', 'Section', ['sectionEditor']],
                sb: ['Sue', 'Second', ['sectionEditor', 'reader']],
                sc: ['Tia', 'Third', ['sectionEditor']],
                sd: ['Finn', 'Fourth', ['sectionEditor'], {sections: ['REV']}],
                ed: ['Erin', 'Editor', ['editor']],
                au: ['Ava', 'Author', ['author']],
            },
            {extra: {sections: [{abbrev: 'ART', title: 'Articles'}, {abbrev: 'REV', title: 'Reviews'}]}}
        );
        const first = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: p.au.username,
            title: `First ${tag}`,
            section: 'ART',
            participants: [part(p.sa, 'sectionEditor')],
        });
        const second = await ojsApi.createSubmission({
            tag: `${tag}b`,
            context: tag,
            submitter: p.au.username,
            title: `Second ${tag}`,
            section: 'ART',
            participants: [part(p.sb, 'sectionEditor')],
        });
        const draft = await ojsApi.createSubmission({
            tag: `${tag}c`,
            context: tag,
            submitter: p.au.username,
            title: `Draft ${tag}`,
            section: 'REV',
            submitted: false,
            files: [{file: FIXTURE_PDF_NAME}],
        });

        // An assignment before the change.
        const page = await pageFor(asUser, p.mgr.username);
        const panel = new ParticipantsPanel(page, tag);
        await panel.goto(first.submissionId, {menuKey: STAGE_KEY.submission});
        let win = await panel.openEdit(p.sa.name);
        await expect(win.recommendOnlyBox()).not.toBeChecked();
        await expect(win.metadataBox()).toBeChecked();
        await win.cancel();

        // The Role Options of the Section editor role.
        const roles = new RoleOptionsForm(page, tag);
        await roles.gotoRoles();
        await roles.openRole(ROLE.sectionEditor);
        await expect(roles.roleOptionsHeading()).toBeVisible();
        await expect(roles.recommendOnlyBox()).not.toBeChecked();
        await expect(roles.permitMetadataEditBox()).toBeChecked();
        await roles.recommendOnlyBox().check();
        await roles.permitMetadataEditBox().uncheck();
        await roles.save();

        // The existing assignments: the permission withdrawn, the limit not
        // set, no third line.
        for (const [submission, person] of [
            [first, p.sa],
            [second, p.sb],
        ]) {
            await panel.goto(submission.submissionId, {menuKey: STAGE_KEY.submission});
            win = await panel.openEdit(person.name);
            await expect(win.metadataBox()).not.toBeChecked();
            await expect(win.recommendOnlyBox()).not.toBeChecked();
            await win.cancel();
            await expectLines(panel, person, ParticipantsPanel.lines(person, ROLE.sectionEditor));
        }

        // A new assignment starts from the role's options.
        await panel.goto(first.submissionId, {menuKey: STAGE_KEY.submission});
        let assign = await panel.openAssign();
        await assign.chooseRole(ROLE.sectionEditor);
        await assign.search();
        await assign.choosePerson(p.sc.name);
        await expectBoxes(assign, {recommendOnly: true, permissions: false});
        await assign.ok();
        await expectLines(panel, p.sc, ParticipantsPanel.lines(p.sc, ROLE.sectionEditor, {recommendOnly: true}));

        // An automatic assignment: the Author submits to "Reviews", and its
        // Section Editor is a recommending editor from the start.
        const wizard = new SubmissionWizardPage(await pageFor(asUser, p.au.username), tag);
        await wizard.goto(draft.submissionId);
        await wizard.expectStep('Details');
        await wizard.continueTo('Upload Files');
        await submitDraft(wizard, draft.submissionId);
        await panel.goto(draft.submissionId, {menuKey: STAGE_KEY.submission});
        await panel.expectRows([
            ParticipantsPanel.lines(p.sd, ROLE.sectionEditor, {recommendOnly: true}),
            ParticipantsPanel.lines(p.au, ROLE.author),
        ]);
        win = await panel.openEdit(p.sd.name);
        await expect(win.recommendOnlyBox()).toBeChecked();
        await expect(win.metadataBox()).not.toBeChecked();
        await win.cancel();

        // One of two roles ended. Before it, the second submission opens for
        // its Section Editor (the control); after it, the row is still there
        // with the whole menu, and the same address is refused.
        const sbPage = await pageFor(asUser, p.sb.username);
        const sb = new ParticipantsPanel(sbPage, tag);
        await sb.goto(second.submissionId);
        const usersRoles = new UsersRolesPage(page, tag);
        await usersRoles.goto();
        await usersRoles.editUser(p.sb.email);
        const member = new SendInvitationWizard(page);
        await member.openRemoveRole(member.currentRoleRow(ROLE.sectionEditor));
        await member.confirmRemoveRole();
        await panel.goto(second.submissionId, {menuKey: STAGE_KEY.submission});
        await expectLines(panel, p.sb, ParticipantsPanel.lines(p.sb, ROLE.sectionEditor));
        await panel.expectMenu(p.sb.name, ['Edit', 'Notify', 'Login As', 'Remove']);
        await sb.frame.expectAccessDeniedPage(sb.frame.editorialUrl(second.submissionId), ACCESS_DENIED.role);

        // Control: the Journal editor role, left as it was.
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

    test('S8: the automatic "Editor Assigned (Auto)" email', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(420_000);
        const tag = makeTag('s8', testInfo);
        const title = `Submission ${tag}`;
        const ownTitle = `Own ${tag}`;
        const subject = assignedSubject(tag);
        const p = await seedJournal(
            ojsApi,
            tag,
            {
                au: ['Ava', 'Author', ['author']],
                ed: ['Erin', 'Editor', ['editor']],
                sa: ['Sam', 'Section', ['sectionEditor']],
                op: ['Otto', 'Optout', ['sectionEditor'], {notifications: {notificationSubmissionSubmitted: {email: false}}}],
                du: ['Dana', 'Dual', ['editor', 'sectionEditor']],
                pe: ['Pat', 'Production', ['productionEditor']],
                fc: ['Fay', 'Funding', ['funding']],
                e2: ['Edna', 'Submitter', ['editor', 'author']],
            },
            {contact: true}
        );
        const {submissionId} = await ojsApi.createSubmission({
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
        const wizard = new SubmissionWizardPage(await pageFor(asUser, p.au.username), tag);
        await wizard.goto(submissionId);
        await wizard.expectStep('Details');
        await wizard.continueTo('Upload Files');
        await wizard.uploadFile();
        await submitDraft(wizard, submissionId);

        // The editors' mailboxes: one email each, from the journal's contact,
        // with the link, title, author and abstract, asking to send the
        // submission for review or decline it.
        const emailed = [p.ed, p.sa, p.du];
        let link = null;
        for (const person of emailed) {
            const mail = await pkpMail.find({to: person.email, subject});
            expect(mail.From.Address).toBe(`contact${tag}@mail.test`);
            expect(mail.From.Name).toBe('Jo Contact');
            const full = await pkpMail.fullMessage(mail.ID);
            const body = flat(full.Text);
            expect(body).toContain(title);
            expect(body).toContain(p.au.name);
            expect(body).toContain('Abstract');
            expect(body).toContain(`Seeded abstract for ${tag}.`);
            expect(body).toContain('please forward the submission to the review stage');
            expect(body).toContain('please decline the submission');
            const href = pkpMail.extractLink(full.HTML, title);
            expect(href).toContain(`workflowSubmissionId=${submissionId}`);
            if (person === p.ed) {
                link = href;
            }
        }

        // The link: the Editor lands on the submission's workflow.
        const edPage = await pageFor(asUser, p.ed.username);
        const panel = new ParticipantsPanel(edPage, tag);
        await edPage.goto(new URL(link).pathname + new URL(link).search);
        await panel.frame.expectOpen(submissionId);

        // The Activity Log: one line per person emailed.
        await panel.frame.openActivityLog();
        await expect(panel.frame.activityLogRow(`An email has been sent: ${subject}`)).toHaveCount(emailed.length);
        await panel.frame.closeActivityLog();

        // An editor's own submission, sent as "Journal editor".
        const e2Page = await pageFor(asUser, p.e2.username);
        const start = new StartSubmissionPage(e2Page, tag);
        await start.goto();
        await expect(start.heading()).toBeVisible();
        await start.fillTitle(ownTitle);
        if (await start.checklistBox().count()) {
            await start.checklistBox().check();
        }
        await start.privacyBox().check();
        await e2Page.getByRole('radio', {name: ROLE.editor, exact: true}).check();
        await start.begin();
        const ownId = Number(new URL(e2Page.url()).searchParams.get('id'));
        const ownWizard = new SubmissionWizardPage(e2Page, tag);
        await ownWizard.expectLoaded();
        await ownWizard.expectStep('Details');
        await ownWizard.fillRichText('titleAbstract-abstract-control-en', `Abstract of ${ownTitle}.`);
        await ownWizard.continueTo('Upload Files');
        await ownWizard.uploadFile();
        await submitDraft(ownWizard, ownId);
        await pkpMail.find({to: p.e2.email, subject, contains: ownTitle});

        // One email each and no more, read once the later submit's own has
        // arrived.
        for (const person of emailed) {
            expect(await pkpMail.count({to: person.email, subject})).toBe(1);
        }

        // Control: no such email to the opted-out Section Editor, the
        // Production editor or the Funding coordinator, while the first
        // Section Editor's arrived from the same "Submit".
        for (const person of [p.op, p.pe, p.fc]) {
            await pkpMail.expectNone({to: person.email, subject, afterControl: {to: p.sa.email, subject}});
        }
    });
});
