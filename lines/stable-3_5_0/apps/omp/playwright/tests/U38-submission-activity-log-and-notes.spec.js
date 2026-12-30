// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U38-submission-activity-log-and-notes.spec.js
 *
 * Submission activity log & notes — the OMP suite of stable-3_5_0 (spec:
 * lines/stable-3_5_0/docs/specs/U38-submission-activity-log-and-notes.md).
 * One test per canonical scenario the spec runs on a press, in the press's
 * own words (Press Manager, Series editor, "Initial submission completed.",
 * External Review): the common scenarios 1, 2 and 6 and the
 * journal-and-press scenarios 3, 4, 5, 7 and 8 with their {OMP} bullets.
 * Scenario 9 is OPS's.
 *
 * Not covered, by register ID (the spec's Coverage section is the record of
 * everything else left out): A1, A2, A3, A5, A6, A7, A8, A9, A10, A13, A14,
 * A15, OMP2. Where a scenario passes one of them the test stays silent: S1
 * closes the window with text typed only while the submission has no note
 * (A3) and finds every note by its text (A14); S4 counts the "Open" half's
 * two assignment lines without reading whose name they carry (A8). Outside
 * the register, S3 reads neither the file name a revision's line gives nor
 * what its "Download" fetches (Coverage, "Register carries it").
 *
 * Seeding: scenario endpoints only; publicknowledge and the roster are
 * read-only (A1, A7). S3, S5 and S7 run on the seeded press in series
 * `monographs`, as `manager.maya`; the others on a scratch press with
 * throwaway accounts, because they read "Note posted." and "Note deleted."
 * (which any session of the account can take, patterns.md parallel lesson
 * 2), read a mailbox, or need a role or a setting of their own. Notes,
 * declines, contributors, the revision, the deletions, the "Login As" and
 * the date forms are driven on screen. A note is typed with the keyboard:
 * `fill()` marks the form changed at once, as no person does. Lines written
 * in one second have no fixed order (Rule 2), so two reads of "History" are
 * compared as multisets; the one positional read is a "top line" a scenario
 * names, a note posted seconds after everything else. Every absence is read
 * settled and paired with a positive control (M4, M6). Every page records
 * its browser dialogs and accepts any the test did not script. Everything
 * runs in the parallel `omp` project.
 */
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {unordered} = require('../../../../shared/playwright/support/order.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {
    MENU_KEYS,
    WIZARD_STEPS,
    FileList,
    UploadWizard,
    InformationCenter,
    DeleteFileDialog,
    SelectFilesWindow,
    recordBrowserDialogs,
} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {
    ActivityLogWindow,
    ACTIVITY_LOG_TABS,
    HISTORY_COLUMNS,
    NOTES_TEXT,
} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {WebsiteSettings} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {ContributorsScreen} = require('../pages/ContributorPages.js');
const {PublicationFormatsPage} = require('../pages/PublicationFormatPages.js');
const {DecisionWizardPage, ComposerPage} = require('../pages/DecisionWizardPages.js');
const {openEditorial} = require('../pages/ReviewStagePages.js');
const {reviewerRow, openRowMenu, menuEntry} = require('../pages/ReviewerAssignmentPages.js');
const {loginAsDialog, confirmLoginAsDialog, userNav} = require('../pages/LoginSessionsPages.js');

const PRESS = 'publicknowledge';
const SERIES = 'monographs';
const MANAGER = 'manager.maya';
const MANAGER_NAME = 'Maya Manager';
const AUTHOR = 'author.alex';
const AUTHOR_NAME = 'Alex Author';
const ADMIN = 'admin';
/** The installer's account as the screens print it (users.md). */
const ADMIN_NAME = 'admin admin';

/** The press's submit line (Rule 3). */
const SUBMIT_LINE = 'Initial submission completed.';
const METADATA_LINE = 'Submission metadata updated';
const SUBMISSION_FILES = 'Submission Files';
const DRAFT_FILES = 'Draft Files';
const UPLOAD_SUBMISSION_FILE = 'Upload Submission File';
const ANONYMOUS = 'Anonymous Reviewer';
const COPYEDITING_KEY = 'workflow_4';
/** An email line's opening (Rule 7). */
const EMAIL_LINE = 'An email has been sent:';

/** "Date": a day alone, year-month-day (Settings bullet 1); a note's date and time (Settings bullet 2). */
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME = /^\s*\d{4}-\d{2}-\d{2} \d{1,2}:\d{2} [AP]M\s*$/;

/** The wordings the log uses for files and reviews (Rules 3, 6). */
const newFileLine = (name, number) => `Revision "${name}" was uploaded for file ${number}.`;
const detailsLine = (name, username) => `The metadata for file "${name}" was edited by ${username}.`;
const deletionLineOf = (name, id, username) => `A file "${name}" was deleted for submission ${id} by ${username}.`;
/** A revision's line by its opening and its ending; the file name between them is not read (S3). */
const revisionLineOf = (id, username) => new RegExp(`^A file revision .+ was uploaded for submission ${id} by ${username.replace(/\./g, '\\.')}\\.$`);
const assignedLine = (name, id) => `${name} has been assigned to review submission ${id} for review round 1.`;
const acceptedLine = (name, id) => `${name} has accepted the round 1 review for submission ${id}.`;
const declinedLine = (name, id) => `${name} has declined the round 1 review for submission ${id}.`;
const completedLine = (name, id) => `${name} has completed the review for the round 1 review for submission ${id}.`;

/** An upload fixture's path. */
const fx = (name) => path.join(__dirname, '..', 'fixtures', 'files', name);

/** An account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A text with its whitespace folded. */
const flat = (text) => (text || '').replace(/\s+/g, ' ').trim();

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u38${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Seed a monograph: on the seeded press in series `monographs`; on a scratch press (no series) as it comes. */
async function seed(ompApi, tag, {context = PRESS, submitter = AUTHOR, ...extra} = {}) {
    return await ompApi.createSubmission({
        tag,
        context,
        submitter,
        title: `Submission ${tag}`,
        ...(context === PRESS ? {series: SERIES} : {}),
        ...extra,
    });
}

/**
 * A scratch press with throwaway accounts, `{key: [givenName, familyName,
 * roles]}`; returns them by key with `username` and `name`.
 */
async function seedPress(ompApi, tag, accounts, extra = {}) {
    const people = {};
    const users = [];
    for (const [key, [givenName, familyName, roles]] of Object.entries(accounts)) {
        const username = `${tag}${key}`;
        people[key] = {username, name: `${givenName} ${familyName}`};
        users.push({username, givenName, familyName, email: mailOf(username), roles});
    }
    await ompApi.createContext({tag, context: {name: `Press ${tag}`}, users, ...extra});
    return people;
}

/**
 * A page as `username` on the submission's workflow, with the Activity Log
 * reader and a recorder of the page's browser dialogs (any the test did
 * not script is accepted, the leave-page question included).
 */
async function openWorkflow(asUser, appContext, username, submissionId, {contextPath = PRESS, menuKey = null} = {}) {
    const page = await (await asUser(username)).newPage();
    const asked = recordBrowserDialogs(page);
    const frame = new WorkflowPage(page, contextPath, {appContext});
    await frame.gotoEditorial(submissionId, {menuKey});
    return {page, frame, log: new ActivityLogWindow(page, frame), asked};
}

/**
 * Land the same address again: a closed legacy window can leave a hidden
 * shell over the workflow that hides its tables from role reads until the
 * next navigation (patterns.md locator pitfall 4).
 */
async function reland(page, frame, submissionId) {
    await page.goto(page.url());
    await frame.expectOpen(submissionId);
}

/** A notice the app shows after a legacy save ("Note posted.", "Note deleted."). */
function notice(page, text) {
    return page.getByText(text).first();
}

/** The lines as `{user, event}` pairs (the Date cell and the arrow dropped). */
const userEvents = (lines) => lines.map(({user, event}) => ({user, event}));

/** The lines `after` holds beyond `before`, and those it lost (by user and event, as multisets). */
function changed(before, after) {
    const key = (line) => JSON.stringify([line.user, line.event]);
    const rest = before.map(key);
    const gained = [];
    for (const line of after) {
        const at = rest.indexOf(key(line));
        if (at >= 0) {
            rest.splice(at, 1);
        } else {
            gained.push({user: line.user, event: line.event, arrow: line.arrow});
        }
    }
    return {gained, lost: rest};
}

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
    test('S1: a note posted, read on "History" and deleted', {tag: '@smoke'}, async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const people = await seedPress(ompApi, tag, {
            mg: ['Mira', 'Manager', ['manager']],
            se: ['Sean', 'Series', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(ompApi, `${tag}s`, {
            context: tag,
            submitter: people.au.username,
            participants: [{username: people.se.username, role: 'sectionEditor'}],
        });
        const MG = people.mg.name;
        const SE = people.se.name;

        const mg = await openWorkflow(asUser, appContext, people.mg.username, submissionId, {contextPath: tag});
        const log = mg.log;
        const address = mg.page.url();

        // The window: "History" first of "History" and "Notes"; the columns;
        // the press's submit line; every "Date" a day alone, newest first;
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

        // The Series editor's "Delete": the line and the note under the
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

        // The line kept: "History" holds the same lines as when the Series
        // editor opened it, and none for the deletion (Rule 10c; Side effects).
        await se.log.selectTab('History');
        expect(unordered(await se.log.historyLines())).toEqual(unordered(seenBySe));
        await se.log.close();

        // Under "Login As": the administrator, acting as the Series editor
        // through the Participants row's "Login As", posts a note: listed
        // under the Series editor's name; its line reads the administrator's
        // name alone (Rules 4b, 10).
        const ad = await openWorkflow(asUser, appContext, ADMIN, submissionId, {contextPath: tag});
        const participants = new ParticipantsPanel(ad.page, tag, {appContext});
        await expect(participants.heading()).toBeVisible({timeout: 30_000});
        await participants.chooseAction(SE, 'Login As');
        await expect(loginAsDialog(ad.page)).toBeVisible();
        await confirmLoginAsDialog(ad.page);
        // The page the sign-in lands on carries the acted-as username in the user menu.
        await expect(userNav(ad.page).locator('> button')).toContainText(people.se.username, {timeout: 30_000});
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

        // The manager's "Delete" on the Series editor's note: "Note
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
        // "Posted new note." line under the Series editor's name (Rules 4a,
        // 4b, 10).
        await log.selectTab('History');
        lines = await log.historyLines();
        const writers = lines.filter((l) => l.event === NOTES_TEXT.historyLine).map((l) => l.user);
        expect(unordered(writers)).toEqual(unordered([MG, MG, MG, MG, MG, ADMIN_NAME]));
        expect(writers).not.toContain(SE);
        await log.close();
    });

    test('S2: an email line and "View Email"', async ({asUser, ompApi, appContext, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const people = await seedPress(ompApi, tag, {
            mg: ['Mira', 'Manager', ['manager']],
            au: ['Ava', 'Author', ['author']],
            ab: ['Bruno', 'Author', ['author']],
        });
        const MG = people.mg.name;
        const {submissionId} = await seed(ompApi, `${tag}a`, {
            context: tag,
            submitter: people.au.username,
            participants: [{username: people.ab.username, role: 'author'}],
        });
        const {submissionId: secondId} = await seed(ompApi, `${tag}b`, {context: tag, submitter: people.au.username});
        const {page, frame, log} = await openWorkflow(asUser, appContext, people.mg.username, submissionId, {contextPath: tag});
        const wizard = new DecisionWizardPage(page);
        const composer = new ComposerPage(page);
        const contributors = new ContributorsScreen(page);

        // A contributor added, edited and moved to the top: "History" holds
        // the lines noted and no other (Rule 3).
        const noted = await readHistory(log);
        await reland(page, frame, submissionId);
        await contributors.openFromWorkflow();
        await expect(contributors.rows()).toHaveCount(1, {timeout: 30_000});
        await contributors.addContributor({given: 'Nora', family: 'Newcomer', email: 'nora.newcomer@mail.test', country: 'Canada', role: 'Author'});
        const edit = await contributors.openRowEdit('Nora Newcomer');
        await contributors.fillPersonFields(edit, {family: 'Newton'});
        await contributors.savePanel(edit);
        await expect(contributors.row('Nora Newton')).toBeVisible({timeout: 30_000});
        // The panel reads the version again after a contributor's save and
        // puts the rows back as stored: order them on a page loaded since.
        await contributors.reload();
        await expect(contributors.rows()).toContainText([people.au.name, 'Nora Newton']);
        await contributors.orderButton().click();
        await contributors.increasePositionButton('Nora Newton').click();
        await expect(contributors.rows()).toContainText(['Nora Newton', people.au.name]);
        const ordered = page.waitForResponse((r) => /\/contributors\/saveOrder/.test(r.url()), {timeout: 30_000});
        await contributors.saveOrderButton().click();
        expect((await ordered).ok(), 'the order\'s save').toBe(true);
        await expect(contributors.saveOrderButton()).toHaveCount(0, {timeout: 30_000});
        await expect(contributors.rows()).toContainText(['Nora Newton', people.au.name]);
        let lines = await readHistory(log);
        expect(unordered(lines)).toEqual(unordered(noted));

        // "Set Primary Contact": one line more, under the manager's name (Rules 3, 4a).
        const primaryLine = {user: MG, event: METADATA_LINE, arrow: false};
        await contributors.reload();
        await contributors.setPrimaryContact('Nora Newton');
        await expect(contributors.primaryContactBadge('Nora Newton')).toBeVisible({timeout: 30_000});
        let read = await readHistory(log);
        expect(changed(lines, read)).toEqual({gained: [primaryLine], lost: []});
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
        expect(changed(lines, read)).toEqual({gained: [primaryLine], lost: []});

        // The decision: "Decline Submission" recorded with its email to the
        // two Authors as the email page offers it, its "Subject:" and letter
        // noted (U34).
        await frame.gotoEditorial(submissionId, {menuKey: MENU_KEYS.submission});
        await frame.actionButton('Decline Submission').click();
        await wizard.expectTitle('Decline Submission');
        await wizard.awaitComposerLoaded();
        await composer.expectRecipients([people.au.name, people.ab.name]);
        await expect(composer.subjectInput()).not.toHaveValue('', {timeout: 30_000});
        const subject = await composer.subjectInput().inputValue();
        const letter = flat(await composer.letterText());
        await wizard.recordDecision('Submission Declined');
        await wizard.viewSubmissionSummary();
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
        await frame.gotoEditorial(secondId, {menuKey: MENU_KEYS.submission});
        await frame.actionButton('Decline Submission').click();
        await wizard.expectTitle('Decline Submission');
        await wizard.awaitComposerLoaded();
        await composer.expectRecipients([people.au.name]);
        await expect(composer.subjectInput()).not.toHaveValue('', {timeout: 30_000});
        await composer.letterText();
        await composer.subjectInput().fill(longSubject);
        await wizard.recordDecision('Submission Declined');
        await wizard.viewSubmissionSummary();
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

    test('S3: file lines and "Download"', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {submissionId} = await seed(ompApi, tag, {
            files: [{file: 'article.pdf'}],
            publicationFormats: [{name: 'EPUB', file: 'article.docx'}],
        });
        const {page, frame, log} = await openWorkflow(asUser, appContext, MANAGER, submissionId, {menuKey: MENU_KEYS.submission});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        await list.expectNames(['article.pdf']);
        const number = await list.rowNumber(list.row('article.pdf'));

        const uploadLine = newFileLine('article.pdf', number);
        const revisionLine = revisionLineOf(submissionId, MANAGER);
        const metadataLine = detailsLine('notes.md', MANAGER);
        const deletionLine = deletionLineOf('notes.md', submissionId, MANAGER);

        // The upload's line, with an arrow; its "Download": article.pdf (Rules 5, 6, 6a).
        await log.open();
        const atFirst = await log.historyLines();
        expect((await log.linesWith(uploadLine)).map((l) => l.arrow)).toEqual([true]);
        let strip = await log.openStrip(uploadLine);
        let got = await log.download(strip);
        expect(got.download.suggestedFilename()).toBe('article.pdf');
        await log.close();

        // A revision: article.pdf revised with notes.md, "Continue" on
        // "2. Review Details", "Complete"; "History" gains the revision line
        // and the details line (Rule 6).
        await reland(page, frame, submissionId);
        await list.uploadButton().click();
        const wizard = new UploadWizard(page, UPLOAD_SUBMISSION_FILE);
        await wizard.expectOpen();
        await wizard.chooseRevision('article.pdf');
        await wizard.attach(fx('notes.md'), 'notes.md');
        await wizard.continueTo(WIZARD_STEPS[1]);
        await wizard.continueTo(WIZARD_STEPS[2]);
        await wizard.complete();
        await list.expectNames(['notes.md']);
        await log.open();
        // The details line has no arrow (Rule 5; the control's first half).
        const afterRevision = changed(atFirst, await log.historyLines());
        expect(afterRevision.gained).toHaveLength(2);
        expect(afterRevision.gained).toContainEqual({user: MANAGER_NAME, event: metadataLine, arrow: false});
        const revisions = afterRevision.gained.filter((l) => revisionLine.test(l.event));
        expect(revisions.map(({user, arrow}) => ({user, arrow}))).toEqual([{user: MANAGER_NAME, arrow: true}]);
        expect(afterRevision.lost).toEqual([]);

        // The revision line's strip holds "Download", left unpressed; the
        // upload line's still fetches article.pdf, and the list's name
        // notes.md (Rules 5, 6a, 6b).
        strip = await log.openStrip(revisions[0].event);
        expect(await log.stripActions(strip)).toEqual(['Download']);
        strip = await log.openStrip(uploadLine);
        got = await log.download(strip);
        expect(got.download.suggestedFilename()).toBe('article.pdf');
        await log.close();
        await reland(page, frame, submissionId);
        got = await list.download(list.row('notes.md'));
        expect(got.download.suggestedFilename()).toBe('notes.md');

        // The file's own "History": one revision line, with its own arrow
        // and "Download", left unpressed too (Rule 6b).
        await list.choose(list.row('notes.md'), 'More Information');
        const info = new InformationCenter(page, 'notes.md');
        await info.expectOpen();
        await info.expectHistoryLoaded();
        await expect.poll(async () => (await info.historyEvents()).filter((event) => revisionLine.test(event)).length).toBe(1);
        const ownRow = info.historyRows().filter({hasText: 'A file revision'});
        await expect(ownRow).toHaveCount(1);
        await ownRow.locator('a.show_extras').click();
        await expect(ownRow.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Download', exact: true})).toBeVisible({timeout: 30_000});
        await info.close();

        // The deletion: "History" gains its line; the upload and revision
        // lines keep their text and lose their arrows; the details line
        // still has none (Rules 5, 6, 6a).
        await reland(page, frame, submissionId);
        await list.choose(list.row('notes.md'), 'Delete');
        const answer = await new DeleteFileDialog(page).confirm();
        expect(answer.status()).toBe(200);
        await expect(list.noItems()).toBeVisible({timeout: 30_000});
        await log.open();
        expect(await log.linesWith(deletionLine)).toHaveLength(1);
        expect((await log.linesWith(uploadLine)).map((l) => l.arrow)).toEqual([false]);
        expect((await log.linesWith(revisions[0].event)).map((l) => l.arrow)).toEqual([false]);
        expect((await log.linesWith(metadataLine)).map((l) => l.arrow)).toEqual([false]);
        await log.close();

        // A publication format created and deleted on screen: the list shows
        // it, then no longer does; "History" lists both lines, naming the
        // format, under the manager's name (Rules 4a, 11).
        const createdLine = 'The publication format "PDF" was created.';
        const removedLine = 'The publication format "PDF" was removed.';
        await reland(page, frame, submissionId);
        const formats = new PublicationFormatsPage(page, PRESS, {appContext});
        await formats.openFromMenu();
        const add = await formats.openAdd();
        await add.typeName('PDF');
        await add.ok();
        await expect(formats.formatRow('PDF')).toHaveCount(1, {timeout: 30_000});
        await (await formats.openDelete('PDF')).ok();
        await expect(formats.formatRow('PDF')).toHaveCount(0, {timeout: 30_000});
        await expect(formats.formatRow('EPUB')).toHaveCount(1);
        await log.open();
        expect(userEvents(await log.linesWith(createdLine))).toEqual([{user: MANAGER_NAME, event: createdLine}]);
        expect(userEvents(await log.linesWith(removedLine))).toEqual([{user: MANAGER_NAME, event: removedLine}]);
        const beforeEpub = await log.historyLines();
        await log.close();

        // A publication format deleted with its file: the removed line and
        // the file's deletion line (Rules 6, 11).
        await reland(page, frame, submissionId);
        await formats.expectLoaded();
        await (await formats.openDelete('EPUB')).ok();
        await expect(formats.emptyList()).toBeVisible({timeout: 30_000});
        await expect(formats.formatRow('EPUB')).toHaveCount(0);
        const afterEpub = changed(beforeEpub, await readHistory(log));
        expect(unordered(afterEpub.gained.map((l) => l.event))).toEqual(
            unordered(['The publication format "EPUB" was removed.', deletionLineOf('article.docx', submissionId, MANAGER)])
        );
        expect(afterEpub.lost).toEqual([]);
    });

    test('S4: an editor who is also the author', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const ACCEPTED = / has accepted the round 1 review for submission \d+\.$/;
        const DECLINED = / has declined the round 1 review for submission \d+\.$/;
        const ASSIGNED = / has been assigned to review submission \d+ for review round 1\.$/;
        const UPLOADED = /^Revision "([^"]*)" was uploaded for file (\d+)\.$/;
        const DETAILS = /^The metadata for file "[^"]*" was edited by .+\.$/;

        // Given (footnote s0): a user holding Author and Series editor who
        // submitted and is assigned as Series editor; one Reviewer accepted,
        // another declined, on the External Review round; on a press at the
        // install's review type ("Anonymous Reviewer/Anonymous Author") and on
        // one set to "Open". The Reviewer who accepted then attaches
        // "notes.md" on step 3, the review not submitted.
        const build = async (pressTag, extra = {}) => {
            const people = await seedPress(
                ompApi,
                pressTag,
                {
                    ed: ['Eve', 'Editor', ['author', 'sectionEditor']],
                    ra: ['Rita', 'Reviewer', ['externalReviewer']],
                    rd: ['Rae', 'Refuser', ['externalReviewer']],
                },
                extra
            );
            const {submissionId} = await seed(ompApi, `${pressTag}s`, {
                context: pressTag,
                submitter: people.ed.username,
                participants: [{username: people.ed.username, role: 'sectionEditor'}],
                decisions: ['sendExternalReview'],
                reviewRounds: [
                    {
                        reviewers: [
                            {username: people.ra.username, status: 'accepted'},
                            {username: people.rd.username, status: 'declined'},
                        ],
                    },
                ],
            });
            const page = await (await asUser(people.ra.username)).newPage();
            const review = new ReviewWizardPage(page, pressTag);
            await review.goto(submissionId);
            await review.accept();
            await review.continueToStep3();
            await review.expectReviewerFilesSettled();
            await review.uploadReviewerFile('notes.md');
            await expect(review.reviewerFileRows()).toHaveCount(1);
            return {pressTag, people, submissionId};
        };
        const anon = await build(`${tag}a`);
        const open = await build(`${tag}o`, {review: {defaultReviewMode: 'open'}});

        /** The review and file lines of a reader's "History". */
        const reviewLines = async (username, press) => {
            const {log} = await openWorkflow(asUser, appContext, username, press.submissionId, {contextPath: press.pressTag});
            const lines = await readHistory(log);
            const matching = (re) => lines.filter((l) => re.test(l.event)).map(({user, event, arrow}) => ({user, event, arrow}));
            return {
                accepted: userEvents(matching(ACCEPTED)),
                declined: userEvents(matching(DECLINED)),
                assigned: matching(ASSIGNED).map((l) => l.event).sort(),
                uploaded: matching(UPLOADED),
                details: matching(DETAILS),
            };
        };
        const id = anon.submissionId;
        const {ra, rd} = anon.people;

        // Control, read first for the file's number: the press's manager on
        // the first press's submission: the Reviewers named under "User" and
        // in the assignment lines; the file's lines with its name, the upload
        // line's arrow, both under the Reviewer's name (Rules 4a, 5, 6, 9).
        const manager = await reviewLines(ADMIN, anon);
        expect(manager.accepted).toEqual([{user: ra.name, event: acceptedLine(ra.name, id)}]);
        expect(manager.declined).toEqual([{user: rd.name, event: declinedLine(rd.name, id)}]);
        expect(manager.assigned).toEqual([assignedLine(rd.name, id), assignedLine(ra.name, id)].sort());
        expect(manager.uploaded).toHaveLength(1);
        const number = /** @type {RegExpMatchArray} */ (manager.uploaded[0].event.match(UPLOADED))[2];
        expect(manager.uploaded).toEqual([{user: ra.name, event: newFileLine('notes.md', number), arrow: true}]);
        expect(manager.details).toEqual([{user: ra.name, event: detailsLine('notes.md', ra.username), arrow: false}]);

        // The author-editor's "History": "Anonymous Reviewer" under "User" on
        // the acceptance and the decline, and in the assignment lines; none
        // of these lines names either Reviewer (Rule 9).
        const own = await reviewLines(anon.people.ed.username, anon);
        expect(own.accepted).toEqual([{user: ANONYMOUS, event: acceptedLine(ANONYMOUS, id)}]);
        expect(own.declined).toEqual([{user: ANONYMOUS, event: declinedLine(ANONYMOUS, id)}]);
        expect(own.assigned).toEqual([assignedLine(ANONYMOUS, id), assignedLine(ANONYMOUS, id)]);
        const theirLines = JSON.stringify([own.accepted, own.declined, own.assigned]);
        for (const name of [ra.name, rd.name, ra.username, rd.username]) {
            expect(theirLines, `none of these lines names ${name}`).not.toContain(name);
        }

        // The file's lines: no file name, "Anonymous Reviewer" under "User",
        // no arrow, so no "Download" (Rules 5, 9).
        expect(own.uploaded).toEqual([{user: ANONYMOUS, event: newFileLine('', number), arrow: false}]);
        expect(own.details).toEqual([{user: ANONYMOUS, event: detailsLine('', ANONYMOUS), arrow: false}]);

        // An "Open" review, read by its author-editor: the acceptance and the
        // decline name the Reviewer under "User"; two assignment lines (A8
        // parked: whose name they carry is not read) (Rule 9).
        const openLines = await reviewLines(open.people.ed.username, open);
        expect(openLines.accepted.map((l) => l.user)).toEqual([open.people.ra.name]);
        expect(openLines.declined.map((l) => l.user)).toEqual([open.people.rd.name]);
        expect(openLines.assigned).toHaveLength(2);
    });

    test('S5: a review\'s lines offer no action', async ({asUser, ompApi, appContext}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const REVIEWER = 'Julia Reviewer';
        // Given (footnote s0): in series `monographs`, whose Series editor
        // `sectioneditor.ana` is assigned; one completed review. A press has
        // no recommendation, so the scenario's first bullet is the journal's.
        const {submissionId} = await seed(ompApi, tag, {
            files: [{file: 'article.pdf'}],
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: 'reviewer.julia', status: 'completed'}]}],
        });
        const {page, frame, log} = await openWorkflow(asUser, appContext, MANAGER, submissionId, {menuKey: MENU_KEYS.submission});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        const number = await list.rowNumber(list.row('article.pdf'));

        // The review's lines: the assignment, the acceptance and the
        // completed review have no arrow (Rule 5).
        await log.open();
        for (const event of [
            assignedLine(REVIEWER, submissionId),
            acceptedLine(REVIEWER, submissionId),
            completedLine(REVIEWER, submissionId),
        ]) {
            expect((await log.linesWith(event)).map((l) => l.arrow), event).toEqual([false]);
        }

        // Control: in the same table the upload's line holds "Download" and
        // nothing else, the "Review accepted" email's "View Email" and
        // nothing else (Rule 5).
        const uploadLine = newFileLine('article.pdf', number);
        expect((await log.linesWith(uploadLine)).map((l) => l.arrow)).toEqual([true]);
        expect(await log.stripActions(await log.openStrip(uploadLine))).toEqual(['Download']);
        const emails = (await log.historyLines()).filter((l) => l.event.startsWith(`${EMAIL_LINE} Review accepted: `));
        expect(emails.length).toBeGreaterThan(0);
        expect(emails.map((l) => l.arrow)).toEqual(emails.map(() => true));
        expect(await log.stripActions(await log.openStrip(emails[0].event))).toEqual(['View Email']);
        await log.close();
    });

    test('S6: the press\'s date forms on "History" and "Notes"', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const people = await seedPress(ompApi, tag, {
            mg: ['Mira', 'Manager', ['manager']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(ompApi, `${tag}s`, {context: tag, submitter: people.au.username});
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

    test('S7: a file\'s copy on another list', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const {submissionId} = await seed(ompApi, tag, {
            files: [{file: 'article.pdf'}, {file: 'notes.md'}],
            decisions: ['skipExternalReview'],
        });
        const {page, frame, log} = await openWorkflow(asUser, appContext, MANAGER, submissionId, {menuKey: COPYEDITING_KEY});
        const drafts = new FileList(page, frame, DRAFT_FILES);
        const window = new SelectFilesWindow(page);
        await expect(drafts.noItems()).toBeVisible({timeout: 30_000});
        let lines = await readHistory(log);

        // The copy's line: "article.pdf" ticked under "Submission" and "OK":
        // "Draft Files" lists it and "History" gains its new-file line alone,
        // under the manager's name, with an arrow (Rules 4a, 6, 6a).
        await reland(page, frame, submissionId);
        await window.openFrom(drafts);
        await window.showAllStages();
        await window.tick('article.pdf', 'Submission');
        await window.ok();
        await drafts.expectNames(['article.pdf']);
        const copyNumber = await drafts.rowNumber(drafts.row('article.pdf'));
        let read = await readHistory(log);
        expect(changed(lines, read)).toEqual({
            gained: [{user: MANAGER_NAME, event: newFileLine('article.pdf', copyNumber), arrow: true}],
            lost: [],
        });
        lines = read;

        // "OK" with the ticks unchanged: no line (Rule 6).
        await reland(page, frame, submissionId);
        await window.openFrom(drafts);
        await window.ok();
        read = await readHistory(log);
        expect(unordered(read)).toEqual(unordered(lines));

        // "OK" with a tick changed: the box opens clear; ticked, the details
        // line alone is added (Rule 6).
        await reland(page, frame, submissionId);
        await window.openFrom(drafts);
        const row = window.rows().filter({hasText: 'article.pdf'});
        await expect(row).toHaveCount(1);
        const box = row.locator('input[type="checkbox"]');
        await expect(box).not.toBeChecked();
        await box.check();
        await window.ok();
        read = await readHistory(log);
        expect(changed(lines, read)).toEqual({
            gained: [{user: MANAGER_NAME, event: detailsLine('article.pdf', MANAGER), arrow: false}],
            lost: [],
        });

        // Control: "notes.md" has the two lines of its upload by the Author
        // and no other; "Submission Files" lists both files as before (Rule 6).
        await frame.gotoEditorial(submissionId, {menuKey: MENU_KEYS.submission});
        const submitted = new FileList(page, frame, SUBMISSION_FILES);
        await submitted.expectNames(['article.pdf', 'notes.md']);
        const notesNumber = await submitted.rowNumber(submitted.row('notes.md'));
        expect(unordered(userEvents(read.filter((l) => l.event.includes('"notes.md"'))))).toEqual(
            unordered([
                {user: AUTHOR_NAME, event: newFileLine('notes.md', notesNumber)},
                {user: AUTHOR_NAME, event: detailsLine('notes.md', AUTHOR)},
            ])
        );
    });

    test('S8: an automatic reminder and a logged response', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const people = await seedPress(
            ompApi,
            tag,
            {
                mg: ['Mira', 'Manager', ['manager']],
                se: ['Sean', 'Series', ['sectionEditor']],
                au: ['Ava', 'Author', ['author']],
                ra: ['Rita', 'Ready', ['externalReviewer']],
                rb: ['Remy', 'Reserve', ['externalReviewer']],
            },
            {
                review: {
                    numWeeksPerResponse: 1,
                    numWeeksPerReview: 1,
                    numDaysBeforeReviewResponseReminderDue: 14,
                    numDaysBeforeReviewSubmitReminderDue: 14,
                },
            }
        );
        const {ra, rb} = people;
        const MG = people.mg.name;
        const {submissionId} = await seed(ompApi, `${tag}s`, {
            context: tag,
            submitter: people.au.username,
            participants: [{username: people.se.username, role: 'sectionEditor'}],
            decisions: ['sendExternalReview'],
            reviewRounds: [
                {
                    reviewers: [
                        {username: ra.username, status: 'invited'},
                        {username: rb.username, status: 'invited'},
                    ],
                },
            ],
        });
        // The daily task for this press alone; both reminders are sent when it answers.
        const task = await ompApi.runTask({task: 'reviewReminder', context: tag});
        expect(task.reminded).toHaveLength(2);

        // The reminder's lines: for each Reviewer the event line and the
        // email line, nothing under "User" (Rules 3, 4c).
        const {page, frame, log} = await openWorkflow(asUser, appContext, people.mg.username, submissionId, {contextPath: tag});
        const reminded = await readHistory(log);
        for (const reviewer of [ra, rb]) {
            const event = `An automatic reminder email was sent to to ${reviewer.name} regarding their review assignment`;
            expect(userEvents(reminded).filter((l) => l.event === event)).toEqual([{user: '', event}]);
        }
        const request = {user: '', event: `${EMAIL_LINE} Manuscript Review Request`};
        expect(userEvents(reminded).filter((l) => l.event === request.event)).toEqual([request, request]);

        const isAcceptance = (line) => line.event.startsWith(`${EMAIL_LINE} Review accepted: `);
        expect(reminded.filter(isAcceptance)).toEqual([]);

        // "Log Response": the acceptance's line under the manager's name, the
        // email's under the first Reviewer's (Rule 4c).
        const modal = await openEditorial(page, tag, submissionId);
        const row = reviewerRow(modal, ra.name);
        await menuEntry(await openRowMenu(page, row), 'Log Response').click();
        const response = page.getByRole('dialog').filter({hasText: 'Log Response for'}).last();
        await response.getByRole('radio', {name: 'Reviewer has accepted the invitation to review'}).check();
        await response.getByRole('button', {name: 'Log Response', exact: true}).click();
        await expect(row).toContainText('Request Accepted', {timeout: 30_000});
        await frame.gotoEditorial(submissionId);
        const logged = await readHistory(log);
        const byManager = changed(reminded, logged);
        expect(byManager.lost).toEqual([]);
        expect(userEvents(byManager.gained).filter((l) => l.event === acceptedLine(ra.name, submissionId))).toEqual([
            {user: MG, event: acceptedLine(ra.name, submissionId)},
        ]);
        expect(byManager.gained.filter(isAcceptance).map((l) => l.user)).toEqual([ra.name]);

        // Control: the second Reviewer accepts for themselves: both lines
        // under their name (Rules 4a, 4c).
        const review = new ReviewWizardPage(await (await asUser(rb.username)).newPage(), tag);
        await review.goto(submissionId);
        await review.accept();
        await frame.gotoEditorial(submissionId);
        const byReviewer = changed(logged, await readHistory(log));
        expect(byReviewer.lost).toEqual([]);
        expect(userEvents(byReviewer.gained).filter((l) => l.event === acceptedLine(rb.name, submissionId))).toEqual([
            {user: rb.name, event: acceptedLine(rb.name, submissionId)},
        ]);
        expect(byReviewer.gained.filter(isAcceptance).map((l) => l.user)).toEqual([rb.name]);
    });
});
