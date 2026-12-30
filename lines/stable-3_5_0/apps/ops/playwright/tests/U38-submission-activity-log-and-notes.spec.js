// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U38-submission-activity-log-and-notes.spec.js
 *
 * Submission activity log & notes — the OPS suite of stable-3_5_0 (spec:
 * lines/stable-3_5_0/docs/specs/U38-submission-activity-log-and-notes.md).
 * One test per canonical scenario the spec runs on a preprint server, in
 * the server's own words (Preprint Server Manager, Moderator, "Preprint
 * submitted", Production, the server's one stage): the common scenarios 1,
 * 2 and 6 and the server's own 9. Scenarios 3, 4, 5, 7 and 8 are {OJS OMP}.
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out): A1, A2, A3, A5, A6, A7, A8, A9, A10, A13, A14,
 * A15, OMP2. Where a scenario passes one of them the test stays silent: S1
 * closes the window with text typed only while the preprint has no note
 * (A3) and finds every note by its text (A14).
 *
 * Seeding: scenario endpoints only. Every test runs on a scratch server of
 * its own with throwaway accounts, because S1 and S6 read or raise "Note
 * posted." and "Note deleted." (which any session of the account can take,
 * patterns.md parallel lesson 2), S2 reads a mailbox, S6 changes the
 * server's settings and S9 needs a manager who is an Author too; `admin` is
 * a manager of every scratch server. Notes, declines, contributors, the
 * "Login As" and the date forms are driven on screen. A note is typed with
 * the keyboard: `fill()` marks the form changed at once, as no person does.
 * Lines written in one second have no fixed order (Rule 2), so two reads of
 * "History" are compared as multisets; the one positional read is a "top
 * line" a scenario names, a note posted seconds after everything else.
 * Every absence is read settled and paired with a positive control (M4,
 * M6). Every page records its browser dialogs and accepts any the test did
 * not script. Everything runs in the parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {unordered} = require('../../../../shared/playwright/support/order.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {MENU_KEYS, recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {
    ActivityLogWindow,
    ACTIVITY_LOG_TABS,
    HISTORY_COLUMNS,
    NOTES_TEXT,
    linesGained,
} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {WebsiteSettings} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {ContributorsScreen} = require('../pages/ContributorPages.js');
const {DecisionPage} = require('../pages/DecisionPage.js');
const {ComposerPage} = require('../pages/DecisionWizardPages.js');
const {LoginAsDialog, UserMenu} = require('../pages/LoginSessionsPages.js');

const ADMIN = 'admin';
/** The installer's account as the screens print it (users.md). */
const ADMIN_NAME = 'admin admin';

/** The preprint server's submit line (Rule 3). */
const SUBMIT_LINE = 'Preprint submitted';
const METADATA_LINE = 'Submission metadata updated';
/** An email line's opening (Rule 7). */
const EMAIL_LINE = 'An email has been sent:';

/** "Date": a day alone, year-month-day (Settings bullet 1); a note's date and time (Settings bullet 2). */
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME = /^\s*\d{4}-\d{2}-\d{2} \d{1,2}:\d{2} [AP]M\s*$/;

/** An account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A text with its whitespace folded. */
const flat = (text) => (text || '').replace(/\s+/g, ' ').trim();

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u38${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Seed a submitted preprint, so at Production. */
async function seed(opsApi, tag, {context, submitter, ...extra}) {
    return await opsApi.createSubmission({tag, context, submitter, title: `Submission ${tag}`, ...extra});
}

/**
 * A scratch preprint server with throwaway accounts, `{key: [givenName,
 * familyName, roles]}`; returns them by key with `username` and `name`.
 * Its section stores an abstract word limit: without one "Title &
 * Abstract", where a declined preprint opens, fails under an "Error" window
 * (lines/stable-3_5_0/NOTES.md; pkp-e2e#1341).
 */
async function seedServer(opsApi, tag, accounts) {
    const people = {};
    const users = [];
    for (const [key, [givenName, familyName, roles]] of Object.entries(accounts)) {
        const username = `${tag}${key}`;
        people[key] = {username, name: `${givenName} ${familyName}`};
        users.push({username, givenName, familyName, email: mailOf(username), roles});
    }
    await opsApi.createContext({
        tag,
        context: {name: `Server ${tag}`},
        sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}],
        users,
    });
    return people;
}

/**
 * A page as `username` with the workflow frame, the Activity Log reader and
 * a recorder of the page's browser dialogs (any the test did not script is
 * accepted, the leave-page question included). Opens nothing.
 */
async function pageAs(asUser, appContext, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    const asked = recordBrowserDialogs(page);
    const frame = new WorkflowPage(page, contextPath, {appContext, labels: {publicationGroup: 'Preprint'}});
    return {page, frame, log: new ActivityLogWindow(page, frame), asked};
}

/** `pageAs()`, on the preprint's workflow. */
async function openWorkflow(asUser, appContext, username, submissionId, {contextPath}) {
    const opened = await pageAs(asUser, appContext, username, contextPath);
    await opened.frame.gotoEditorial(submissionId);
    return opened;
}

/** A notice the app shows after a legacy save ("Note posted.", "Note deleted."). */
function notice(page, text) {
    return page.getByText(text).first();
}

/** The lines as `{user, event}` pairs (the Date cell and the arrow dropped). */
const userEvents = (lines) => lines.map(({user, event}) => ({user, event}));

/** Open the window, read "History" and close it. */
async function readHistory(log) {
    await log.open();
    const lines = await log.historyLines();
    await log.close();
    return lines;
}

/** Post a note, typed with the keyboard; the save answers 200. */
async function postNote(log, text) {
    expect((await log.addNote(text)).status(), 'the note\'s save').toBe(200);
}

test.describe('submission activity log & notes', () => {
    test('S1: a note posted, read on "History" and deleted', {tag: '@smoke'}, async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const people = await seedServer(opsApi, tag, {
            mg: ['Mira', 'Manager', ['manager']],
            se: ['Mona', 'Moderator', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(opsApi, `${tag}s`, {
            context: tag,
            submitter: people.au.username,
            participants: [{username: people.se.username, role: 'sectionEditor'}],
        });
        const MG = people.mg.name;
        const SE = people.se.name;

        const mg = await openWorkflow(asUser, appContext, people.mg.username, submissionId, {contextPath: tag});
        const log = mg.log;
        // The panel writes its stage into the address a moment after its header shows.
        await expect(mg.page).toHaveURL(/workflowMenuKey=/);
        const address = mg.page.url();

        // The window: "History" first of "History" and "Notes"; the columns;
        // the server's submit line; every "Date" a day alone, newest first;
        // Escape closes it and leaves the workflow as it was (Rules 1, 2, 3).
        await log.open();
        await expect(log.tabs()).toHaveText(ACTIVITY_LOG_TABS);
        await log.expectTab('History');
        await expect(log.historyHeaders()).toHaveText(HISTORY_COLUMNS);
        let lines = await log.historyLines();
        expect(lines.map((l) => l.event)).toContain(SUBMIT_LINE);
        for (const line of lines) {
            expect(line.date, `the date of "${line.event}"`).toMatch(DAY);
        }
        const days = lines.map((l) => l.date);
        expect(days, 'newest first').toEqual([...days].sort().reverse());
        await log.pressEscape();
        await log.expectClosed();
        await mg.frame.expectOpen(submissionId);
        await expect(log.button()).toBeVisible();
        expect(mg.page.url()).toBe(address);

        // "Notes" with no note: the empty sentence, the box and the button (Rule 10).
        await log.open();
        await log.selectTab('Notes');
        await expect(log.noNotes()).toBeVisible();
        await expect(log.notes()).toHaveCount(0);
        await expect(log.noteBox()).toBeVisible();
        await expect(log.addNoteButton()).toBeVisible();

        // Text not added, then "Close": the question; "Cancel" keeps the
        // window and the text; "OK" closes it; the box is empty on the way
        // back and no note was added (Rules 1, 10d).
        await log.typeNote('Draft remark.');
        mg.asked.answerNext('dismiss');
        await log.closeButton().click();
        await expect.poll(() => mg.asked.messages.length).toBe(1);
        expect(mg.asked.messages[0]).toBe(NOTES_TEXT.formChanged);
        await expect(log.heading()).toBeVisible();
        await expect(log.noteBox()).toHaveValue('Draft remark.');
        mg.asked.answerNext('accept');
        await log.closeButton().click();
        await log.expectClosed();
        expect(mg.asked.messages).toEqual([NOTES_TEXT.formChanged, NOTES_TEXT.formChanged]);
        await log.open();
        await log.selectTab('Notes');
        await expect(log.noteBox()).toHaveValue('');
        await expect(log.noNotes()).toBeVisible();
        await expect(log.notes()).toHaveCount(0);

        // Posting a note: "Note posted.", the note with the writer, the date
        // and time, the text and "Delete"; the box empty (Rules 10, 10a).
        await postNote(log, 'Checked the figures.');
        await expect(notice(mg.page, NOTES_TEXT.posted)).toBeVisible();
        const first = log.note('Checked the figures.');
        await expect(first).toHaveCount(1);
        await expect(log.noteUser(first)).toHaveText(MG);
        await expect(log.noteDate(first)).toHaveText(DATE_TIME);
        await expect(log.noteText(first)).toHaveText('Checked the figures.', {useInnerText: true});
        await expect(log.noteDeleteButton(first)).toBeVisible();
        await expect(log.notes()).toHaveCount(1);
        await expect(log.noNotes()).toHaveCount(0);
        await expect(log.noteBox()).toHaveValue('');

        // The note on "History", without closing the window: the top line
        // under the writer's name; nothing asked on the way (Rules 1b, 10a).
        await log.selectTab('History');
        lines = await log.historyLines();
        expect(userEvents(lines)[0]).toEqual({user: MG, event: NOTES_TEXT.historyLine});
        expect(mg.asked.messages).toHaveLength(2);

        // Escape after a tab: nothing with "History" just pressed, nothing
        // with "Notes"; after a press on the window's title it closes (Rule 1c).
        await log.expectEscapeIgnored();
        await log.selectTab('Notes');
        await log.expectEscapeIgnored();
        await log.pressTitle();
        await log.pressEscape();
        await log.expectClosed();

        // The browser's "Back" with the window open: the page before the
        // submission's, no window on it (Rule 1c). Another page is opened
        // first, so that "Back" has one to go to (footnote s0).
        await mg.page.goto(`/index.php/${tag}/user/profile`);
        const before = mg.page.url();
        await mg.frame.gotoEditorial(submissionId);
        await log.open();
        await mg.page.goBack();
        await expect(mg.page).toHaveURL(before);
        await expect(mg.page.getByRole('tab').first()).toBeVisible({timeout: 30_000});
        await expect(log.dialog()).toHaveCount(0);
        await expect(mg.frame.header()).toHaveCount(0);

        // The Moderator's "Delete": the line and the note under the
        // manager's name; "Confirm" with its question, "OK" and "Cancel";
        // "Cancel" keeps the note; "OK": "Note deleted." and the empty
        // sentence (Actors row 4; Rule 10c).
        const se = await openWorkflow(asUser, appContext, people.se.username, submissionId, {contextPath: tag});
        await se.log.open();
        const seenBySe = await se.log.historyLines();
        expect(userEvents(seenBySe).filter((l) => l.event === NOTES_TEXT.historyLine)).toEqual([
            {user: MG, event: NOTES_TEXT.historyLine},
        ]);
        await se.log.selectTab('Notes');
        const seNote = se.log.note('Checked the figures.');
        await expect(se.log.noteUser(seNote)).toHaveText(MG);
        await expect(se.log.noteDeleteButton(seNote)).toBeVisible();
        const confirm = await se.log.pressDelete(seNote);
        await expect(confirm).toContainText(NOTES_TEXT.deleteQuestion);
        await expect(confirm.getByRole('button', {name: 'OK', exact: true})).toBeVisible();
        await expect(confirm.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        await se.log.cancelDelete();
        await expect(seNote).toHaveCount(1);
        await expect(se.log.noNotes()).toHaveCount(0);
        await se.log.pressDelete(seNote);
        const deleted = await se.log.confirmDelete();
        expect(deleted.status()).toBe(200);
        await expect(notice(se.page, NOTES_TEXT.deleted)).toBeVisible();
        await expect(se.log.noNotes()).toBeVisible();
        await expect(se.log.notes()).toHaveCount(0);

        // The line kept: "History" holds the same lines as when the Moderator
        // opened it, and none for the deletion (Rule 10c; Side effects).
        await se.log.selectTab('History');
        expect(unordered(await se.log.historyLines())).toEqual(unordered(seenBySe));
        await se.log.close();

        // Under "Login As": the administrator, acting as the Moderator
        // through the Participants row's "Login As", posts a note: listed
        // under the Moderator's name; its line reads the administrator's
        // name alone (Rules 4b, 10).
        const ad = await openWorkflow(asUser, appContext, ADMIN, submissionId, {contextPath: tag});
        const participants = new ParticipantsPanel(ad.page, tag, {appContext});
        await expect(participants.heading()).toBeVisible({timeout: 30_000});
        await participants.chooseAction(SE, 'Login As');
        const loginAs = new LoginAsDialog(ad.page);
        await loginAs.expectOpen();
        await loginAs.ok();
        // The page the sign-in lands on carries the acted-as username in the user menu.
        await expect(new UserMenu(ad.page).button).toContainText(people.se.username, {timeout: 30_000});
        await ad.frame.gotoEditorial(submissionId);
        await ad.log.open();
        await ad.log.selectTab('Notes');
        await postNote(ad.log, 'Posted while acting.');
        const actingNote = ad.log.note('Posted while acting.');
        await expect(actingNote).toHaveCount(1);
        await expect(ad.log.noteUser(actingNote)).toHaveText(SE);
        await ad.log.selectTab('History');
        lines = await ad.log.historyLines();
        expect(userEvents(lines)[0]).toEqual({user: ADMIN_NAME, event: NOTES_TEXT.historyLine});
        await ad.log.close();

        // The manager's "Delete" on the Moderator's note: "Note
        // deleted."; "History" still lists both "Posted new note." lines
        // (Actors row 4; Rule 10c), the older under the manager's name, the
        // newer under the administrator's (the control's first half).
        await mg.frame.gotoEditorial(submissionId);
        await log.open();
        await log.selectTab('Notes');
        const theirs = log.note('Posted while acting.');
        await expect(log.noteUser(theirs)).toHaveText(SE);
        await expect(log.noteDeleteButton(theirs)).toBeVisible();
        await log.pressDelete(theirs);
        await log.confirmDelete();
        await expect(notice(mg.page, NOTES_TEXT.deleted)).toBeVisible();
        await expect(theirs).toHaveCount(0);
        await log.selectTab('History');
        lines = await log.historyLines();
        expect(userEvents(lines).filter((l) => l.event === NOTES_TEXT.historyLine)).toEqual([
            {user: ADMIN_NAME, event: NOTES_TEXT.historyLine},
            {user: MG, event: NOTES_TEXT.historyLine},
        ]);

        // Angle brackets in a note: an unknown tag is left out, a lone "<"
        // shows as typed (Rule 10a).
        await log.selectTab('Notes');
        await postNote(log, 'Ask <name> about the figures');
        const tagged = log.note('about the figures');
        await expect(tagged).toHaveCount(1);
        await expect(log.noteText(tagged)).toHaveText('Ask about the figures', {useInnerText: true});
        await postNote(log, 'The difference holds at p<0.05');
        const lone = log.note('The difference holds');
        await expect(lone).toHaveCount(1);
        await expect(log.noteText(lone)).toHaveText('The difference holds at p<0.05', {useInnerText: true});

        // "Read More" at 1280 pixels: 1,064 characters show whole with no
        // button; 1,277 show cut short with the button, which shows the
        // whole note and goes (Rule 10b).
        expect(mg.page.viewportSize()?.width).toBe(1280);
        const times = (n) => Array(n).fill('The reviewer remarks on the figures and the tables of this manuscript.').join(' ');
        expect([times(15).length, times(18).length]).toEqual([1064, 1277]);
        await postNote(log, times(15));
        const short = log.noteExactly(times(15));
        await expect(short).toHaveCount(1);
        await log.expectNoteWhole(short);
        await postNote(log, times(18));
        const tall = log.noteExactly(times(18));
        await expect(tall).toHaveCount(1);
        await log.expectNoteCut(tall);
        await log.expectNoteWhole(short);
        await log.readMoreButton(tall).click();
        await log.expectNoteWhole(tall);

        // Control: the manager's five notes and the administrator's one; no
        // "Posted new note." line under the Moderator's name (Rules 4a,
        // 4b, 10).
        await log.selectTab('History');
        lines = await log.historyLines();
        const writers = lines.filter((l) => l.event === NOTES_TEXT.historyLine).map((l) => l.user);
        expect(unordered(writers)).toEqual(unordered([MG, MG, MG, MG, MG, ADMIN_NAME]));
        expect(writers).not.toContain(SE);
        await log.close();
    });

    test('S2: an email line and "View Email"', async ({asUser, opsApi, appContext, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const people = await seedServer(opsApi, tag, {
            mg: ['Mira', 'Manager', ['manager']],
            au: ['Ava', 'Author', ['author']],
            ab: ['Bruno', 'Author', ['author']],
        });
        const MG = people.mg.name;
        const {submissionId} = await seed(opsApi, `${tag}a`, {
            context: tag,
            submitter: people.au.username,
            participants: [{username: people.ab.username, role: 'author'}],
        });
        const {submissionId: secondId} = await seed(opsApi, `${tag}b`, {context: tag, submitter: people.au.username});
        const {page, frame, log} = await openWorkflow(asUser, appContext, people.mg.username, submissionId, {contextPath: tag});
        const decision = new DecisionPage(page);
        const composer = new ComposerPage(page);
        const contributors = new ContributorsScreen(page);

        // A contributor added, edited and moved to the top: "History" holds
        // the lines noted and no other (Rule 3).
        const noted = await readHistory(log);
        await contributors.openFromWorkflow();
        await expect(contributors.rows()).toHaveCount(1, {timeout: 30_000});
        await contributors.addContributor({given: 'Nora', family: 'Newcomer', email: 'nora.newcomer@mail.test', country: 'Canada'});
        await contributors.reload();
        const edit = await contributors.openEditPanel('Nora Newcomer');
        await contributors.fillPerson({family: 'Newton'});
        await contributors.saveForm(edit);
        await expect(contributors.row('Nora Newton')).toBeVisible({timeout: 30_000});
        // The panel reads the version again after a contributor's save and
        // puts the rows back as stored: order them on a page loaded since.
        await contributors.reload();
        await expect(contributors.rows()).toContainText([people.au.name, 'Nora Newton']);
        await contributors.orderButton().click();
        await contributors.moveUpButton('Nora Newton').click();
        await expect(contributors.rows()).toContainText(['Nora Newton', people.au.name]);
        await contributors.saveOrder();
        await expect(contributors.rows()).toContainText(['Nora Newton', people.au.name]);
        let lines = await readHistory(log);
        expect(unordered(lines)).toEqual(unordered(noted));

        // "Set Primary Contact": one line more, under the manager's name (Rules 3, 4a).
        const primaryLine = {user: MG, event: METADATA_LINE};
        await contributors.reload();
        await contributors.setPrimaryContact('Nora Newton');
        await expect(contributors.primaryContactBadge('Nora Newton')).toBeVisible({timeout: 30_000});
        let read = await readHistory(log);
        expect(linesGained(lines, read)).toEqual({gained: [primaryLine], lost: []});
        lines = read;

        // The contributor deleted: one line more, from the primary contact
        // given back to the Author, and none for the deletion (Rule 3).
        await contributors.reload();
        await contributors.setPrimaryContact(people.au.name);
        await expect(contributors.primaryContactBadge(people.au.name)).toBeVisible({timeout: 30_000});
        await contributors.reload();
        await contributors.deleteContributor('Nora Newton');
        await expect(contributors.rows()).toHaveCount(1);
        read = await readHistory(log);
        expect(linesGained(lines, read)).toEqual({gained: [primaryLine], lost: []});

        // The decision: "Decline Submission" recorded with its email to the
        // two Authors as the email page offers it, its "Subject:" and letter
        // noted (U34).
        await frame.gotoEditorial(submissionId, {menuKey: MENU_KEYS.production});
        await frame.actionButton('Decline Submission').click();
        await decision.expectOpen('Decline Submission');
        await decision.awaitComposerLoaded();
        await composer.expectRecipients([people.au.name, people.ab.name]);
        await expect(composer.subjectInput()).not.toHaveValue('', {timeout: 30_000});
        const subject = await composer.subjectInput().inputValue();
        const letter = flat(await composer.letterText());
        await decision.recordDecision('Submission Declined');
        await decision.viewSubmission();
        await frame.expectOpen(submissionId);

        // The lines, the sender named; one email line for the two Authors
        // (Rules 3, 4a, 4c, 7).
        const declineLine = `${MG} declined this submission.`;
        const emailLine = `${EMAIL_LINE} ${subject}`;
        await log.open();
        expect(userEvents(await log.linesWith(declineLine))).toEqual([{user: MG, event: declineLine}]);
        expect(userEvents(await log.linesWith(emailLine))).toEqual([{user: MG, event: emailLine}]);

        // The arrow: on the email line, its strip holding "View Email"; none
        // on the decision line (Rule 5).
        expect((await log.linesWith(emailLine))[0].arrow).toBe(true);
        expect((await log.linesWith(declineLine))[0].arrow).toBe(false);
        let strip = await log.openStrip(emailLine);
        expect(await log.stripActions(strip)).toEqual(['View Email']);

        // "View Email": From, one "To:" line with both Authors, Subject, then
        // the letter (Rule 7).
        let view = await log.viewEmail(strip);
        let viewLines = await view.lines();
        expect(viewLines).toContain(`From: "${MG}" <${mailOf(people.mg.username)}>`);
        const to = viewLines.filter((line) => line.startsWith('To:'));
        expect(to).toHaveLength(1);
        expect(unordered(to[0].replace(/^To:\s*/, '').split(/,\s*/))).toEqual(
            unordered([people.au, people.ab].map((p) => `"${p.name}" <${mailOf(p.username)}>`))
        );
        expect(viewLines).toContain(`Subject: ${subject}`);
        const viewText = await view.text();
        expect(viewText).toContain(letter);
        expect(viewText.indexOf(letter), 'the letter under the lines').toBeGreaterThan(viewText.indexOf(`Subject: ${subject}`));
        await view.close();
        await log.close();

        // A long subject, on the second submission: the line and "View
        // Email" show the same cut subject, the Author's email the whole one
        // (Rule 7).
        const longSubject = Array(8).fill('The editors have read your submission.').join(' ');
        expect(longSubject).toHaveLength(311);
        await frame.gotoEditorial(secondId, {menuKey: MENU_KEYS.production});
        await frame.actionButton('Decline Submission').click();
        await decision.expectOpen('Decline Submission');
        await decision.awaitComposerLoaded();
        await composer.expectRecipients([people.au.name]);
        await expect(composer.subjectInput()).not.toHaveValue('', {timeout: 30_000});
        await composer.letterText();
        await composer.subjectInput().fill(longSubject);
        await decision.recordDecision('Submission Declined');
        await decision.viewSubmission();
        await frame.expectOpen(secondId);
        await log.open();
        const held = await log.historyLines();
        const cutLines = held.filter((l) => l.event.startsWith(`${EMAIL_LINE} The editors have read your submission. `));
        expect(cutLines).toHaveLength(1);
        const cutSubject = cutLines[0].event.slice(`${EMAIL_LINE} `.length);
        expect(cutSubject).toMatch(/[^.]\.\.\.$/);
        expect(cutSubject.length).toBeLessThan(longSubject.length);
        expect(longSubject.startsWith(cutSubject.slice(0, -3)), 'the cut subject is the start of the whole one').toBe(true);
        strip = await log.openStrip(cutLines[0].event);
        view = await log.viewEmail(strip);
        viewLines = await view.lines();
        expect(viewLines.filter((line) => line.startsWith('Subject:'))).toEqual([`Subject: ${cutSubject}`]);
        const received = await pkpMail.find({to: mailOf(people.au.username), contains: 'The editors have read your submission.'});
        expect(received.Subject).toBe(longSubject);

        // Control: "Notes", then "History": the same lines, none added for
        // opening the window or "View Email" (Side effects).
        await view.close();
        await log.selectTab('Notes');
        await log.selectTab('History');
        expect(unordered(await log.historyLines())).toEqual(unordered(held));
        await log.close();
    });

    test('S6: the server\'s date forms on "History" and "Notes"', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const people = await seedServer(opsApi, tag, {
            mg: ['Mira', 'Manager', ['manager']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(opsApi, `${tag}s`, {context: tag, submitter: people.au.username});
        const {page, frame, log} = await openWorkflow(asUser, appContext, people.mg.username, submissionId, {contextPath: tag});
        const NOTE = 'Posted at the default.';
        const POINTS = /^\d{2}\.\d{2}\.\d{4}$/;

        /** The "Date" cells of "History" and the note's date and time, as the window shows them now. */
        const readDates = async () => {
            await frame.gotoEditorial(submissionId);
            await log.open();
            const days = (await log.historyLines()).map((l) => l.date);
            await log.selectTab('Notes');
            await expect(log.note(NOTE)).toHaveCount(1);
            const noteDate = flat(await log.noteDate(log.note(NOTE)).innerText());
            await log.close();
            return {days, noteDate};
        };
        /** Settings › Website › "Setup" › "Date & Time": make a choice and press "Save". */
        const setDates = async (choose) => {
            const settings = new WebsiteSettings(page, tag);
            await settings.goto();
            const form = await settings.open('dateTime');
            await choose(form);
            await form.save();
        };
        /** Choose the ready form of "Date (Short)" whose label, a day written in that form, matches `label`. */
        const chooseShort = (label) => async (form) => {
            const offered = (await form.choices('dateFormatShort')).map((c) => c.label).filter((l) => label.test(l));
            expect(offered, `one ready form reads as ${label}`).toHaveLength(1);
            await form.choice('dateFormatShort', offered[0]).check();
        };

        // At the defaults: the note reads year-month-day and a time with "AM"
        // or "PM" (Rule 10; Settings bullet 2).
        await log.open();
        await log.selectTab('Notes');
        await expect(log.noNotes()).toBeVisible();
        await postNote(log, NOTE);
        await expect(log.noteDate(log.note(NOTE))).toHaveText(DATE_TIME);
        await log.close();
        const atDefault = await readDates();
        expect(atDefault.days.length).toBeGreaterThan(0);
        for (const day of atDefault.days) {
            expect(day).toMatch(DAY);
        }
        const [, year, month, date, hour, minute, half] = /** @type {RegExpMatchArray} */ (
            atDefault.noteDate.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{1,2}):(\d{2}) ([AP]M)$/)
        );
        const pointed = (day) => day.split('-').reverse().join('.');

        // "Date (Short)" changed to the day first with points: every "Date"
        // and the note follow it (Rules 2, 10; Settings bullets 1, 2).
        await setDates(chooseShort(POINTS));
        const short = await readDates();
        for (const day of short.days) {
            expect(day).toMatch(POINTS);
        }
        expect(unordered(short.days)).toEqual(unordered(atDefault.days.map(pointed)));
        expect(short.noteDate).toBe(`${date}.${month}.${year} ${hour}:${minute} ${half}`);

        // "Date & Time (Short)" with a form of its own: the note reads in it,
        // with no "AM" or "PM" (Rule 10; Settings bullet 2).
        await setDates(async (form) => {
            await form.custom('datetimeFormatShort').check();
            await form.customBox('datetimeFormatShort').fill('d.m.Y H:i');
        });
        const own = await readDates();
        const hour24 = String((Number(hour) % 12) + (half === 'PM' ? 12 : 0)).padStart(2, '0');
        const ownForm = `${date}.${month}.${year} ${hour24}:${minute}`;
        expect(own.noteDate).toBe(ownForm);

        // Control: "Date (Short)" back at its first form: "History" follows,
        // the note keeps its own (Settings bullets 1, 2).
        await setDates(chooseShort(DAY));
        const back = await readDates();
        expect(unordered(back.days)).toEqual(unordered(atDefault.days));
        expect(back.noteDate).toBe(ownForm);
    });

    test('S9: a manager who is only the preprint\'s Author', async ({asUser, opsApi, appContext}, testInfo) => {
        const tag = makeTag('s9', testInfo);
        const people = await seedServer(opsApi, tag, {
            ma: ['Una', 'Manager', ['manager', 'author']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId: ownId} = await seed(opsApi, `${tag}a`, {context: tag, submitter: people.ma.username});
        const {submissionId: otherId} = await seed(opsApi, `${tag}b`, {context: tag, submitter: people.au.username});
        const {page, frame, log} = await pageAs(asUser, appContext, people.ma.username, tag);

        // Their own preprint, its dashboard address typed: it opens, with no
        // "Activity Log" in its header; the header's other buttons are the
        // sign that it has filled in (Actors paragraph 1, row 1).
        await page.goto(frame.editorialUrl(ownId));
        await frame.expectOpen(ownId);
        await expect(frame.headerButton('Library')).toBeVisible({timeout: 30_000});
        await expect(frame.headerButton('Preview')).toBeVisible();
        await expect(log.button()).toHaveCount(0);

        // Control: the other Author's preprint, read the same way, offers
        // "Activity Log", which opens the window on "History" (Actors row 1;
        // Rule 1).
        await page.goto(frame.editorialUrl(otherId));
        await frame.expectOpen(otherId);
        await expect(frame.headerButton('Library')).toBeVisible({timeout: 30_000});
        await expect(log.button()).toBeVisible();
        await log.open();
        await log.expectTab('History');
        expect((await log.historyLines()).map((l) => l.event)).toContain(SUBMIT_LINE);
        await log.close();
    });
});
