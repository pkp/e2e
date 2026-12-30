// @ts-check
/**
 * @file playwright/tests/U38-submission-activity-log-and-notes.spec.js
 *
 * Submission activity log & notes — OJS suite, one test per canonical
 * scenario the spec runs on OJS (scenarios 1 to 8; scenario 9 is OPS-only).
 * Spec: docs/specs/U38-submission-activity-log-and-notes.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register;
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap; the
 * spec's Coverage section is the record of everything else left out):
 * - A3 🐞: S1 closes the window with text typed only while the submission
 *   has no note.
 * - A8 ❓: S4's "Open" half counts the two assignment lines and never reads
 *   whose name they carry.
 * - A9 🐞: every page accepts the browser's leave-page question; no test
 *   asserts whether one appears.
 * - A14 🐞: a note is found by its text; no test reads its place.
 * - A1 🐞, A2 🐞, A5 🐞, A6 🐞, A7 🐞, A10 🐞, A15 🐞, A13 ❓.
 * - OMP2: another app's territory.
 * - A revision's line (no register entry; the Coverage section has it): S3
 *   reads its opening and its ending, never the file name between them, and
 *   leaves its "Download" unpressed, here and in the file's own "History".
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only (A1, A7). Every test seeds its own submission with a unique
 * tag (M5); every note, decision, upload, answer and "Login As" of a
 * scenario's body is driven on screen, notes typed with the keyboard
 * (footnote s0). S3, S5 and S7 run on the seeded journal as the Journal
 * Manager `manager.maya`, on submissions of `author.alex` in the section
 * whose editor `sectioneditor.ana` the submit assigns. The others run on
 * scratch journals with throwaway accounts: S1 reads "Note posted." and
 * "Note deleted.", which the app queues per user and the next page fetch of
 * ANY session of that user takes (patterns.md parallel lesson 2); S2 reads
 * a mailbox; S6 changes the journal's date forms; S8 needs the journal's
 * reminder settings, its reminders run for that journal alone by the
 * scenario task. The Site Administrator of S1 and the Journal Manager of
 * S4's control is `admin`, a manager of every scratch journal (s0). Lines
 * written in the same second have no fixed order (Rule 2), so a line is
 * found by its text, and two reads are compared as counted lines
 * (`linesGained`); the positional reads are the "top line" a scenario
 * names, a note posted seconds after everything else, and S1's last read
 * of its own notes' lines, seconds apart where the names differ. Every
 * absence is read settled (the tab's own fetch answered, an exact list
 * compared) and paired with a positive control taken the same way (M4,
 * M6). The window's close question is a browser dialog: every page records
 * its browser dialogs from the start and accepts any the test did not
 * script. Downloads are read through Playwright's download event (the
 * suggested name) and compared byte for byte with the fixture. Waits are
 * web-first (A5). Everything runs in the parallel `ojs` project.
 */
const fs = require('fs');
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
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
    linesGained,
} = require('../../../../shared/playwright/pages/ActivityLogPages.js');
const {ReadReviewWindow} = require('../../../../shared/playwright/pages/ReadReviewPages.js');
const {ReviewWizardPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {WebsiteSettings} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {unordered} = require('../../../../shared/playwright/support/order.js');
const {DecisionWizardPage, ComposerPage} = require('../pages/DecisionWizardPages.js');
const {LoginAsDialog, UserMenu} = require('../pages/LoginSessionsPages.js');
const {ContributorsPanel} = require('../pages/ContributorPages.js');
const {acceptReviewRequest, clickRowAction} = require('../pages/ReviewStagePages.js');

const JOURNAL = 'publicknowledge';
const MANAGER = 'manager.maya';
const MANAGER_NAME = 'Maya Manager';
const AUTHOR = 'author.alex';
const AUTHOR_NAME = 'Alex Author';
const ADMIN = 'admin';
/** The installer's account as the log prints it (users.md). */
const ADMIN_NAME = 'admin admin';
const REVIEWER = 'reviewer.julia';
const REVIEWER_NAME = 'Julia Reviewer';

/** The journal's submit line (Rule 3; OJS's own wording). */
const SUBMIT_LINE = 'Article submitted';
const METADATA_LINE = 'Submission metadata updated';
const SUBMISSION_FILES = 'Submission Files';
const DRAFT_FILES = 'Draft Files';
const UPLOAD_SUBMISSION_FILE = 'Upload Submission File';
const ANONYMOUS = 'Anonymous Reviewer';
/** An email line's opening (Rule 7), and the one of a reviewer's acceptance. */
const EMAIL_LINE = 'An email has been sent:';
const ACCEPTED_EMAIL_LINE = `${EMAIL_LINE} Review accepted: `;
/** The automatic reminder's email line (Rule 4c). */
const REMINDER_EMAIL_LINE = `${EMAIL_LINE} Will you be able to review this for us?`;

/** "Date": a day alone, year-month-day (Settings bullet 1); a note's date and time (Settings bullet 2). */
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const DATE_TIME = /^\s*(\d{4})-(\d{2})-(\d{2}) (\d{1,2}):(\d{2}) ([AP]M)\s*$/;

/** An upload fixture's path. */
const fx = (name) => path.join(__dirname, '..', 'fixtures', 'files', name);

/** An account's address (users.md: `<username>@mail.test`). */
const mailOf = (username) => `${username}@mail.test`;

/** A text with its whitespace folded. */
const flat = (text) => (text || '').replace(/\s+/g, ' ').trim();

/** The lines of a review's life, by the name each carries (Rules 3, 9). */
const reviewAssigned = (name, id) => `${name} has been assigned to review submission ${id} for review round 1.`;
const reviewAccepted = (name, id) => `${name} has accepted the round 1 review for submission ${id}.`;

/** The lines of a file's life (Rule 6). */
const fileUploaded = (name, number) => `Revision "${name}" was uploaded for file ${number}.`;
/** A revision's line by its opening and its ending, whatever file name it gives (the header's last item). */
const fileRevised = (id, username) =>
    new RegExp(`A file revision ".*" was uploaded for submission ${id} by ${username.replace(/\./g, '\\.')}\\.`);
const fileEdited = (name, username) => `The metadata for file "${name}" was edited by ${username}.`;
const fileDeleted = (name, id, username) => `A file "${name}" was deleted for submission ${id} by ${username}.`;

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u38${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Seed a submission (on the seeded journal unless `context` is given). */
async function seed(ojsApi, tag, {context = JOURNAL, submitter = AUTHOR, ...extra} = {}) {
    return await ojsApi.createSubmission({tag, context, submitter, title: `Submission ${tag}`, ...extra});
}

/**
 * A scratch journal with throwaway accounts, `{key: [givenName, familyName,
 * roles]}`; returns them by key with `username` and `name`.
 */
async function seedJournal(ojsApi, tag, accounts, extra = {}) {
    const people = {};
    const users = [];
    for (const [key, [givenName, familyName, roles]] of Object.entries(accounts)) {
        const username = `${tag}${key}`;
        people[key] = {username, name: `${givenName} ${familyName}`};
        users.push({username, givenName, familyName, email: mailOf(username), roles});
    }
    await ojsApi.createContext({tag, context: {name: `Journal ${tag}`}, users, ...extra});
    return people;
}

/**
 * A page as `username` on the submission's workflow, with the Activity Log
 * reader and a recorder of the page's browser dialogs (any the test did
 * not script is accepted, the leave-page question included).
 */
async function openWorkflow(asUser, username, submissionId, {contextPath = JOURNAL, menuKey = null} = {}) {
    const page = await (await asUser(username)).newPage();
    const asked = recordBrowserDialogs(page);
    const frame = new WorkflowPage(page, contextPath);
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

/** A row of the workflow's "Reviewers" panel, by the reviewer's name. */
function reviewerRow(page, name) {
    return page.getByRole('table', {name: 'Reviewers', exact: true}).getByRole('row').filter({hasText: name});
}

/** The lines as `{user, event}` pairs (the Date cell and the arrow dropped). */
const userEvents = (lines) => lines.map(({user, event}) => ({user, event}));

/** A download is the named fixture, under that name. */
async function expectFixture({download}, name) {
    expect(download.suggestedFilename()).toBe(name);
    const got = fs.readFileSync(await download.path());
    expect(got.equals(fs.readFileSync(fx(name))), `the file downloaded is the fixture ${name}`).toBe(true);
}

test.describe('submission activity log & notes', () => {
    test('S1: a note posted, read on "History" and deleted', {tag: '@smoke'}, async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s1', testInfo);
        const people = await seedJournal(ojsApi, tag, {
            mg: ['Mira', 'Manager', ['manager']],
            se: ['Sean', 'Section', ['sectionEditor']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(ojsApi, `${tag}s`, {
            context: tag,
            submitter: people.au.username,
            participants: [{username: people.se.username, role: 'sectionEditor'}],
        });
        const MG = people.mg.name;
        const SE = people.se.name;

        // A page of its own before the workflow, for the browser's "Back".
        const mgPage = await (await asUser(people.mg.username)).newPage();
        const asked = recordBrowserDialogs(mgPage);
        await mgPage.setViewportSize({width: 1280, height: 720});
        const mgFrame = new WorkflowPage(mgPage, tag);
        const earlier = mgFrame.contextUrl(tag, '/user/profile');
        await mgPage.goto(earlier);
        await expect(mgPage).toHaveURL(/\/user\/profile/);
        await mgFrame.gotoEditorial(submissionId);
        const log = new ActivityLogWindow(mgPage, mgFrame);
        // The app adds the open stage to the address once it has loaded.
        await mgFrame.expectStageHeading('Submission');
        await expect(mgPage).toHaveURL(/workflowMenuKey=/);
        const address = mgPage.url();

        // The window: "History" first of "History" and "Notes"; the columns;
        // the submit line; every "Date" a day alone, newest first; Escape
        // closes it and leaves the workflow as it was (Rules 1, 2, 3).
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
        await mgFrame.expectOpen(submissionId);
        await mgFrame.expectStageHeading('Submission');
        await expect(log.button()).toBeVisible();
        expect(mgPage.url()).toBe(address);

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
        asked.answerNext('dismiss');
        await log.closeButton().click();
        await expect.poll(() => asked.messages.length).toBe(1);
        expect(asked.messages[0]).toBe(NOTES_TEXT.formChanged);
        await expect(log.dialog()).toBeVisible();
        await expect(log.noteBox()).toHaveValue('Draft remark.');
        asked.answerNext('accept');
        await log.close();
        expect(asked.messages).toEqual([NOTES_TEXT.formChanged, NOTES_TEXT.formChanged]);
        await log.open();
        await log.selectTab('Notes');
        await expect(log.noteBox()).toHaveValue('');
        await expect(log.noNotes()).toBeVisible();
        await expect(log.notes()).toHaveCount(0);

        // Posting a note: "Note posted.", the note with the writer, the date
        // and time, the text and "Delete"; the box empty (Rules 10, 10a).
        const posted = await log.addNote('Checked the figures.');
        expect(posted.status()).toBe(200);
        await expect(notice(mgPage, NOTES_TEXT.posted)).toBeVisible();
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
        expect(asked.messages).toHaveLength(2);

        // Escape after a tab: nothing right after "History" or "Notes" was
        // pressed (the next press finds the same window open); after a press
        // on the title it closes the window (Rule 1c).
        await log.expectEscapeIgnored();
        await log.selectTab('Notes');
        await log.expectEscapeIgnored();
        await log.pressTitle();
        await log.pressEscape();
        await log.expectClosed();
        await mgFrame.expectOpen(submissionId);

        // The browser's "Back" with the window open: the page opened before
        // the workflow, and no window (Rule 1c).
        await log.open();
        await mgPage.goBack({waitUntil: 'commit'});
        await expect(mgPage).toHaveURL(/\/user\/profile/);
        await expect(mgPage.getByRole('heading', {name: 'Profile', exact: true, level: 1})).toBeVisible({timeout: 30_000});
        await expect(log.dialog()).toHaveCount(0);
        await expect(mgFrame.header()).toHaveCount(0);

        // The Section Editor's "Delete": the line and the note under the
        // manager's name; "Confirm" with its question, "OK" and "Cancel";
        // "Cancel" keeps the note; "OK": "Note deleted." and the empty
        // sentence (Actors row 4; Rule 10c).
        const se = await openWorkflow(asUser, people.se.username, submissionId, {contextPath: tag});
        await se.log.open();
        const seenBySe = await se.log.historyLines();
        expect(userEvents(seenBySe).filter((l) => l.event === NOTES_TEXT.historyLine)).toEqual([
            {user: MG, event: NOTES_TEXT.historyLine},
        ]);
        await se.log.selectTab('Notes');
        const seNote = se.log.note('Checked the figures.');
        await expect(se.log.noteUser(seNote)).toHaveText(MG);
        await expect(se.log.noteDeleteButton(seNote)).toBeVisible();
        let confirm = await se.log.pressDelete(seNote);
        await expect(confirm).toContainText(NOTES_TEXT.deleteQuestion);
        await expect(confirm.getByRole('button', {name: 'OK', exact: true})).toBeVisible();
        await expect(confirm.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        await se.log.cancelDelete();
        await expect(seNote).toHaveCount(1);
        await expect(se.log.noNotes()).toHaveCount(0);
        confirm = await se.log.pressDelete(seNote);
        const deleted = await se.log.confirmDelete();
        expect(deleted.status()).toBe(200);
        await expect(notice(se.page, NOTES_TEXT.deleted)).toBeVisible();
        await expect(se.log.noNotes()).toBeVisible();
        await expect(se.log.notes()).toHaveCount(0);

        // The line kept: "History" holds the same lines as when the Section
        // Editor opened it, and none for the deletion (Rule 10c; Side effects).
        await se.log.selectTab('History');
        // Compared as a multiset: lines logged in the same second have no
        // fixed order among them (Rule 2; fix list B, flake-s26).
        expect(unordered(await se.log.historyLines())).toEqual(unordered(seenBySe));
        await se.log.close();

        // Under "Login As": the administrator, acting as the Section Editor
        // through the Participants row's "Login As", posts a note: listed
        // under the Section Editor's name; its line reads the administrator's
        // name alone under "User" (Rules 4b, 10).
        const ad = await openWorkflow(asUser, ADMIN, submissionId, {contextPath: tag});
        const participants = new ParticipantsPanel(ad.page, tag);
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
        const acting = await ad.log.addNote('Posted while acting.');
        expect(acting.status()).toBe(200);
        const actingNote = ad.log.note('Posted while acting.');
        await expect(actingNote).toHaveCount(1);
        await expect(ad.log.noteUser(actingNote)).toHaveText(SE);
        await ad.log.selectTab('History');
        lines = await ad.log.historyLines();
        expect(userEvents(lines)[0]).toEqual({user: ADMIN_NAME, event: NOTES_TEXT.historyLine});
        await ad.log.close();

        // The Journal Manager's "Delete" on the Section Editor's note: "Note
        // deleted."; "History" still lists both "Posted new note." lines
        // (Actors row 4; Rule 10c).
        await mgFrame.gotoEditorial(submissionId);
        await log.open();
        await log.selectTab('Notes');
        const theirs = log.note('Posted while acting.');
        await expect(log.noteUser(theirs)).toHaveText(SE);
        await expect(log.noteDeleteButton(theirs)).toBeVisible();
        await log.pressDelete(theirs);
        await log.confirmDelete();
        await expect(notice(mgPage, NOTES_TEXT.deleted)).toBeVisible();
        await expect(theirs).toHaveCount(0);
        await log.selectTab('History');
        lines = await log.historyLines();
        const twoNotes = [
            {user: ADMIN_NAME, event: NOTES_TEXT.historyLine},
            {user: MG, event: NOTES_TEXT.historyLine},
        ];
        expect(userEvents(lines).filter((l) => l.event === NOTES_TEXT.historyLine)).toEqual(twoNotes);

        // Angle brackets: words that are no known tag are left out, a lone
        // "<" shows as typed (Rule 10a).
        await log.selectTab('Notes');
        await log.addNote('Ask <name> about the figures');
        const bracketed = log.note('about the figures');
        await expect(log.noteText(bracketed)).toHaveText('Ask about the figures', {useInnerText: true});
        await log.addNote('The difference holds at p<0.05');
        const lone = log.note('The difference holds');
        await expect(log.noteText(lone)).toHaveText('The difference holds at p<0.05', {useInnerText: true});

        // "Read More", at 1280 pixels: a note of 1,064 characters whole and
        // with no button; one of 1,277 cut short, whole once "Read More" was
        // pressed, and the button gone (Rule 10b). The shorter note is read
        // again beside the cut one, when the list has measured both.
        const sentence = 'The reviewer remarks on the figures and the tables of this manuscript.';
        const shorter = Array(15).fill(sentence).join(' ');
        const longer = Array(18).fill(sentence).join(' ');
        expect([shorter.length, longer.length]).toEqual([1064, 1277]);
        await log.addNote(shorter);
        const whole = log.noteExactly(shorter);
        await expect(whole).toHaveCount(1);
        await log.expectNoteWhole(whole);
        await log.addNote(longer);
        const cut = log.noteExactly(longer);
        await expect(cut).toHaveCount(1);
        await log.expectNoteCut(cut);
        await log.expectNoteWhole(whole);
        await log.readMoreButton(cut).click();
        await log.expectNoteWhole(cut);
        await expect(log.noteText(cut)).toHaveText(longer, {useInnerText: true});

        // Control: on "History" the line of "Checked the figures." (the
        // oldest) reads the manager's name and the one of "Posted while
        // acting." (the next) the administrator's; the four since are the
        // manager's, and none reads the Section Editor's (Rules 4a, 4b, 10).
        await log.selectTab('History');
        lines = await log.historyLines();
        expect(userEvents(lines).filter((l) => l.event === NOTES_TEXT.historyLine)).toEqual([
            ...Array(4).fill({user: MG, event: NOTES_TEXT.historyLine}),
            ...twoNotes,
        ]);
        await log.close();
    });

    test('S2: an email line and "View Email"', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s2', testInfo);
        const people = await seedJournal(ojsApi, tag, {
            mg: ['Mira', 'Manager', ['manager']],
            au: ['Ava', 'Author', ['author']],
            sa: ['Saul', 'Second', ['author']],
        });
        const {submissionId} = await seed(ojsApi, `${tag}s`, {
            context: tag,
            submitter: people.au.username,
            participants: [{username: people.sa.username, role: 'author'}],
        });
        const second = await seed(ojsApi, `${tag}t`, {context: tag, submitter: people.au.username});
        const MG = people.mg.name;
        const AU = people.au.name;
        const {page, frame, log} = await openWorkflow(asUser, people.mg.username, submissionId, {contextPath: tag});
        const wizard = new DecisionWizardPage(page);
        const composer = new ComposerPage(page);
        const contributors = new ContributorsPanel(page);
        const metadataUpdated = {user: MG, event: METADATA_LINE};

        // A contributor added, edited and moved to the top: "History" holds
        // the lines noted and no other (Rule 3).
        await log.open();
        const noted = await log.historyLines();
        await log.close();
        await frame.selectPage('Contributors');
        await contributors.addContributor({
            given: 'Nora',
            family: 'Newcomer',
            email: 'nora.newcomer@mail.test',
            country: 'Canada',
            role: 'Author',
        });
        const edit = await contributors.openEdit('Nora Newcomer');
        await contributors.fillPerson(edit, {family: 'Newton'});
        await contributors.savePanel(edit);
        await expect(contributors.row('Nora Newton')).toBeVisible({timeout: 30_000});
        await contributors.makeFirst('Nora Newton');
        await expect(contributors.rows()).toHaveText([/Nora Newton/, new RegExp(AU)]);
        await log.open();
        expect(linesGained(noted, await log.historyLines())).toEqual({gained: [], lost: []});

        // "Set Primary Contact": one line more, the manager's (Rules 3, 4a).
        await log.close();
        await contributors.setPrimaryContact('Nora Newton');
        await expect(contributors.badge('Nora Newton', 'Primary Contact')).toBeVisible({timeout: 30_000});
        await log.open();
        expect(linesGained(noted, await log.historyLines())).toEqual({gained: [metadataUpdated], lost: []});

        // The contributor deleted: one line more, from the primary contact
        // set back on the Author, and none for the deletion (Rule 3).
        await log.close();
        await contributors.setPrimaryContact(AU);
        await expect(contributors.badge(AU, 'Primary Contact')).toBeVisible({timeout: 30_000});
        await contributors.deleteContributor('Nora Newton');
        await expect(contributors.rows()).toHaveText([new RegExp(AU)]);
        await log.open();
        expect(linesGained(noted, await log.historyLines())).toEqual({gained: [metadataUpdated, metadataUpdated], lost: []});
        await log.close();

        // The decision: "Decline Submission" recorded with its email to the
        // two Authors as the email page offers it, its "Subject:" and letter
        // noted (U34).
        await frame.selectStage('Submission');
        await frame.actionButton('Decline Submission').click();
        await wizard.expectTitle('Decline Submission');
        await wizard.awaitComposerLoaded();
        await expect(composer.subjectInput()).not.toHaveValue('', {timeout: 30_000});
        const subject = await composer.subjectInput().inputValue();
        await expect.poll(() => composer.firstParagraphText(), {timeout: 30_000}).not.toBe('');
        const letter = flat(await composer.letterText());
        await expect.poll(async () => unordered(await composer.recipientNames())).toEqual(unordered([AU, people.sa.name]));
        await wizard.recordDecision('Submission Declined');
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(submissionId);

        // The lines, the sender named, one email line for the two Authors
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
        await expect(log.arrow(log.historyRow(declineLine))).toHaveCount(0);
        let strip = await log.openStrip(emailLine);
        expect(await log.stripActions(strip)).toEqual(['View Email']);

        // "View Email": From, one To line with both Authors, Subject, then
        // the letter (Rule 7).
        let view = await log.viewEmail(strip);
        let viewLines = await view.lines();
        expect(viewLines).toContain(`From: "${MG}" <${mailOf(people.mg.username)}>`);
        const to = viewLines.filter((line) => line.startsWith('To:'));
        expect(to).toHaveLength(1);
        expect(unordered(to[0].replace(/^To: /, '').split(', '))).toEqual(
            unordered([AU, people.sa.name].map((name, i) => `"${name}" <${mailOf([people.au, people.sa][i].username)}>`))
        );
        expect(viewLines).toContain(`Subject: ${subject}`);
        const viewText = await view.text();
        expect(viewText).toContain(letter);
        expect(viewText.indexOf(letter), 'the letter under the lines').toBeGreaterThan(viewText.indexOf(`Subject: ${subject}`));
        await view.close();
        await log.close();

        // A long subject, on the second submission: cut short on the line
        // and in "View Email", whole in the Author's mailbox (Rule 7).
        const sentence = 'The editors have read your submission.';
        const longSubject = Array(8).fill(sentence).join(' ');
        expect(longSubject).toHaveLength(311);
        await frame.gotoEditorial(second.submissionId);
        await frame.actionButton('Decline Submission').click();
        await wizard.expectTitle('Decline Submission');
        await wizard.awaitComposerLoaded();
        await expect(composer.subjectInput()).not.toHaveValue('', {timeout: 30_000});
        await composer.subjectInput().fill(longSubject);
        await wizard.recordDecision('Submission Declined');
        await wizard.viewSubmissionSummary();
        await frame.expectOpen(second.submissionId);
        await log.open();
        const before = await log.historyLines();
        const longLines = before.filter((line) => line.event.startsWith(`${EMAIL_LINE} ${sentence}`));
        expect(longLines).toHaveLength(1);
        const cutSubject = longLines[0].event.slice(`${EMAIL_LINE} `.length);
        expect(cutSubject.endsWith('...'), `"${cutSubject}" ends in "..."`).toBe(true);
        expect(cutSubject.length).toBeLessThan(longSubject.length);
        expect(longSubject.startsWith(cutSubject.slice(0, -3)), 'the line holds the subject\'s start').toBe(true);
        strip = await log.openStrip(longLines[0].event);
        view = await log.viewEmail(strip);
        viewLines = await view.lines();
        expect(viewLines.filter((line) => line.startsWith('Subject:'))).toEqual([`Subject: ${cutSubject}`]);
        const mail = await pkpMail.find({to: mailOf(people.au.username), subject: sentence});
        expect(flat(mail.Subject)).toBe(longSubject);

        // Control: "View Email" closed, "Notes", then "History": the same
        // lines, none added for opening the window or "View Email" (Side
        // effects).
        await view.close();
        await log.selectTab('Notes');
        await log.selectTab('History');
        expect(linesGained(before, await log.historyLines())).toEqual({gained: [], lost: []});
        await log.close();
    });

    test('S3: file lines and "Download"', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {submissionId} = await seed(ojsApi, tag, {files: [{file: 'article.pdf'}]});
        const {page, frame, log} = await openWorkflow(asUser, MANAGER, submissionId, {menuKey: MENU_KEYS.submission});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        await list.expectNames(['article.pdf']);
        const number = await list.rowNumber(list.row('article.pdf'));

        const uploadLine = fileUploaded('article.pdf', number);
        const revision = fileRevised(submissionId, MANAGER);
        const metadataLine = fileEdited('notes.md', MANAGER);
        const deletionLine = fileDeleted('notes.md', submissionId, MANAGER);

        // The upload's line, with an arrow; its "Download": article.pdf (Rules 5, 6, 6a).
        await log.open();
        const uploads = await log.linesWith(uploadLine);
        expect(uploads.map((l) => l.arrow)).toEqual([true]);
        const uploaded = await log.historyLines();
        let strip = await log.openStrip(uploadLine);
        await expectFixture(await log.download(strip), 'article.pdf');
        await log.close();

        // A revision: article.pdf revised with notes.md, "Continue" on
        // "2. Review Details", "Complete"; "History" gains one revision
        // line and the metadata line (Rule 6).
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
        const revised = linesGained(uploaded, await log.historyLines());
        expect(revised.lost).toEqual([]);
        expect(revised.gained).toHaveLength(2);
        expect(revised.gained).toContainEqual({user: MANAGER_NAME, event: expect.stringMatching(revision)});
        expect(revised.gained).toContainEqual({user: MANAGER_NAME, event: metadataLine});
        const revisionLine = revised.gained.map((l) => l.event).filter((event) => revision.test(event))[0];
        expect((await log.linesWith(revisionLine)).map((l) => l.arrow)).toEqual([true]);
        // Control: the metadata line has no arrow (Rule 5).
        expect((await log.linesWith(metadataLine)).map((l) => l.arrow)).toEqual([false]);

        // Each line's "Download": offered on the revision line, not pressed;
        // the upload line's still downloads article.pdf; the list's name
        // "notes.md" downloads notes.md (Rules 5, 6a, 6b).
        strip = await log.openStrip(revisionLine);
        expect(await log.stripActions(strip)).toEqual(['Download']);
        strip = await log.openStrip(uploadLine);
        await expectFixture(await log.download(strip), 'article.pdf');
        await log.close();
        await reland(page, frame, submissionId);
        await expectFixture(await list.download(list.row('notes.md')), 'notes.md');

        // The file's own "History": one revision line, its own arrow and
        // "Download", not pressed either (Rule 6b).
        await list.choose(list.row('notes.md'), 'More Information');
        const info = new InformationCenter(page, 'notes.md');
        await info.expectOpen();
        await info.expectHistoryLoaded();
        const ownRow = info.historyRows().filter({hasText: revision});
        await expect(ownRow).toHaveCount(1);
        await ownRow.locator('a.show_extras').click();
        const ownStrip = ownRow.locator('xpath=following-sibling::tr[1]');
        await expect(ownStrip.getByRole('link', {name: 'Download', exact: true})).toBeVisible({timeout: 30_000});
        await info.close();

        // The deletion: "History" gains its line; the upload and revision
        // lines keep their text and lose their arrows; the metadata line
        // still has none (Rules 5, 6, 6a).
        await reland(page, frame, submissionId);
        await list.choose(list.row('notes.md'), 'Delete');
        const answer = await new DeleteFileDialog(page).confirm();
        expect(answer.status()).toBe(200);
        await expect(list.noItems()).toBeVisible({timeout: 30_000});
        await log.open();
        expect(userEvents(await log.linesWith(deletionLine))).toEqual([{user: MANAGER_NAME, event: deletionLine}]);
        expect((await log.linesWith(uploadLine)).map((l) => l.arrow)).toEqual([false]);
        expect((await log.linesWith(revisionLine)).map((l) => l.arrow)).toEqual([false]);
        expect((await log.linesWith(metadataLine)).map((l) => l.arrow)).toEqual([false]);
        await log.close();
    });

    test('S4: an editor who is also the author', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const ACCEPTED = / has accepted the round 1 review for submission \d+\.$/;
        const DECLINED = / has declined the round 1 review for submission \d+\.$/;
        const ASSIGNED = / has been assigned to review submission \d+ for review round 1\.$/;
        const UPLOADED = /^Revision "([^"]*)" was uploaded for file (\d+)\.$/;
        const EDITED = /^The metadata for file "/;

        // Given (footnote s0): a user holding Author and Section Editor who
        // submitted and is assigned as Section Editor; one Reviewer accepted,
        // another declined; on a journal at the install's review type
        // ("Anonymous Reviewer/Anonymous Author") and on one set to "Open".
        const build = async (journalTag, extra = {}) => {
            const people = await seedJournal(
                ojsApi,
                journalTag,
                {
                    ed: ['Eve', 'Editor', ['author', 'sectionEditor']],
                    ra: ['Rita', 'Reviewer', ['externalReviewer']],
                    rd: ['Rae', 'Refuser', ['externalReviewer']],
                },
                extra
            );
            const seeded = await seed(ojsApi, `${journalTag}s`, {
                context: journalTag,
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
            return {journalTag, people, submissionId: seeded.submissionId};
        };
        const anon = await build(`${tag}a`);
        const open = await build(`${tag}o`, {review: {defaultReviewMode: 'open'}});

        /** A reader's "History", its review lines and its file lines apart. */
        const read = async (username, journal) => {
            const {log} = await openWorkflow(asUser, username, journal.submissionId, {contextPath: journal.journalTag});
            await log.open();
            const all = await log.historyLines();
            await log.close();
            const matching = (re) => all.filter((l) => re.test(l.event));
            return {
                accepted: matching(ACCEPTED),
                declined: matching(DECLINED),
                assigned: matching(ASSIGNED),
                uploaded: matching(UPLOADED),
                edited: matching(EDITED),
            };
        };
        const {ra, rd} = anon.people;
        const id = anon.submissionId;

        // The Reviewer's file: step 3's "Upload File", notes.md attached and
        // finished: the file is listed; the review is not submitted.
        const reviewer = await (await asUser(ra.username)).newPage();
        const review = new ReviewWizardPage(reviewer, anon.journalTag);
        await review.goto(id);
        await review.expectStep(1);
        await review.saveAndContinueButton.click();
        await review.expectStep(2);
        await review.continueToStep3();
        await review.expectReviewerFilesSettled();
        await review.uploadReviewerFile('notes.md');
        await expect(review.reviewerFileRow('notes.md')).toHaveCount(1);

        // The author-editor's "History": "Anonymous Reviewer" under "User" on
        // the acceptance and the decline, and in the assignment lines; these
        // lines name neither Reviewer (Rule 9).
        const own = await read(anon.people.ed.username, anon);
        expect(own.accepted.map((l) => l.user)).toEqual([ANONYMOUS]);
        expect(own.declined.map((l) => l.user)).toEqual([ANONYMOUS]);
        expect(own.assigned.map((l) => l.event)).toEqual([reviewAssigned(ANONYMOUS, id), reviewAssigned(ANONYMOUS, id)]);
        for (const line of [...own.accepted, ...own.declined, ...own.assigned]) {
            for (const name of [ra.name, rd.name, ra.username, rd.username]) {
                expect(`${line.user} ${line.event}`, `"${line.event}" names no Reviewer`).not.toContain(name);
            }
        }

        // The file's lines: no name of a file, "Anonymous Reviewer" under
        // "User", no arrow (Rules 5, 9).
        expect(own.uploaded).toHaveLength(1);
        const [, ownFile, fileNumber] = own.uploaded[0].event.match(UPLOADED) || [];
        expect(ownFile).toBe('');
        expect(own.uploaded[0]).toMatchObject({user: ANONYMOUS, arrow: false});
        expect(own.edited).toHaveLength(1);
        expect(own.edited[0]).toMatchObject({user: ANONYMOUS, event: fileEdited('', ANONYMOUS), arrow: false});

        // An "Open" review, read by its author-editor: the acceptance and the
        // decline name the Reviewer under "User"; two assignment lines (A8
        // parked: whose name they carry is not read) (Rule 9).
        const openLines = await read(open.people.ed.username, open);
        expect(openLines.accepted.map((l) => l.user)).toEqual([open.people.ra.name]);
        expect(openLines.declined.map((l) => l.user)).toEqual([open.people.rd.name]);
        expect(openLines.assigned).toHaveLength(2);

        // Control: the Journal Manager on the first journal's submission: the
        // Reviewers named under "User" and in the assignment lines; the same
        // file's lines with its name, the upload's with an arrow, both under
        // the Reviewer's name (Rules 4a, 5, 6, 9).
        const manager = await read(ADMIN, anon);
        expect(manager.accepted.map((l) => l.user)).toEqual([ra.name]);
        expect(manager.declined.map((l) => l.user)).toEqual([rd.name]);
        expect(unordered(manager.assigned.map((l) => l.event))).toEqual(
            unordered([reviewAssigned(ra.name, id), reviewAssigned(rd.name, id)])
        );
        expect(manager.uploaded).toHaveLength(1);
        expect(manager.uploaded[0]).toMatchObject({user: ra.name, event: fileUploaded('notes.md', fileNumber), arrow: true});
        expect(manager.edited).toHaveLength(1);
        expect(manager.edited[0]).toMatchObject({user: ra.name, event: fileEdited('notes.md', ra.username)});

        // The review is still to be submitted: its step 3 offers "Submit Review".
        await review.goto(id, {step: 3});
        await expect(review.submitReviewButton).toBeVisible({timeout: 30_000});
    });

    test('S5: a review an editor changed: its line offers no action', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {submissionId} = await seed(ojsApi, tag, {
            section: 'ART',
            files: [{file: 'article.pdf'}],
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: REVIEWER, status: 'completed', recommendation: 'accept'}]}],
        });
        const {page, frame, log} = await openWorkflow(asUser, MANAGER, submissionId, {menuKey: MENU_KEYS.submission});
        const list = new FileList(page, frame, SUBMISSION_FILES);
        await list.expectNames(['article.pdf']);
        const number = await list.rowNumber(list.row('article.pdf'));
        await frame.gotoEditorial(submissionId);
        await log.open();
        const before = await log.historyLines();
        await log.close();

        // The changed recommendation: "Read Review", "Revisions Required",
        // "Confirm"; its line has no arrow and nothing to press (Rules 3, 5).
        await reland(page, frame, submissionId);
        const win = await new ReadReviewWindow(page).openFromRow(reviewerRow(page, REVIEWER_NAME));
        await win.expectRecommendation('Accept Submission');
        await win.chooseRecommendation('Revisions Required');
        await win.confirm();
        await reland(page, frame, submissionId);
        await log.open();
        const changeLine =
            `The recommendation for the round 1 review of submission ${submissionId} has been set by the editor, ` +
            `${MANAGER_NAME}, on behalf of the reviewer, ${REVIEWER_NAME}.`;
        const {gained, lost} = linesGained(before, await log.historyLines());
        expect(lost).toEqual([]);
        expect(gained).toContainEqual({user: MANAGER_NAME, event: changeLine});
        expect((await log.linesWith(changeLine)).map((l) => l.arrow)).toEqual([false]);
        await expect(log.historyRow(changeLine)).toHaveCount(1);
        await expect(log.historyRow(changeLine).locator('a, button')).toHaveCount(0);

        // The review's other lines: assignment, acceptance and completion,
        // no arrow either (Rule 5).
        for (const event of [
            reviewAssigned(REVIEWER_NAME, submissionId),
            reviewAccepted(REVIEWER_NAME, submissionId),
            `${REVIEWER_NAME} has completed the review for the round 1 review for submission ${submissionId}.`,
        ]) {
            expect((await log.linesWith(event)).map((l) => l.arrow), event).toEqual([false]);
        }

        // Control: the upload's line and the acceptance email's start with an
        // arrow; each strip holds its one action (Rule 5).
        const uploadLine = fileUploaded('article.pdf', number);
        expect((await log.linesWith(uploadLine)).map((l) => l.arrow)).toEqual([true]);
        expect(await log.stripActions(await log.openStrip(uploadLine))).toEqual(['Download']);
        const emails = (await log.historyLines()).filter((l) => l.event.startsWith(ACCEPTED_EMAIL_LINE));
        expect(emails.map((l) => l.arrow)).toEqual([true]);
        expect(await log.stripActions(await log.openStrip(emails[0].event))).toEqual(['View Email']);
        await log.close();
    });

    test('S6: the journal\'s date forms on "History" and "Notes"', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const people = await seedJournal(ojsApi, tag, {
            mg: ['Mira', 'Manager', ['manager']],
            au: ['Ava', 'Author', ['author']],
        });
        const {submissionId} = await seed(ojsApi, `${tag}s`, {context: tag, submitter: people.au.username});
        const {page, frame, log} = await openWorkflow(asUser, people.mg.username, submissionId, {contextPath: tag});
        const settings = new WebsiteSettings(page, tag);
        const note = log.note('Posted at the default.');

        /** Change the "Date & Time" tab through `choose` and save it. */
        const saveDates = async (choose) => {
            await settings.goto();
            const form = await settings.open('dateTime');
            await choose(form);
            await form.save();
        };
        /** "Date (Short)": the choice of a pattern ('Y-m-d', 'd.m.Y'), whose label is today's date in it. */
        const chooseShort = (pattern) => async (form) => {
            const radio = form.group('dateFormatShort').locator(`input[type="radio"][value="${pattern}"]`);
            await radio.check();
            await expect(radio).toBeChecked();
        };
        /** Every "Date" of "History", then the note's date and time on "Notes". */
        const readDates = async () => {
            await frame.gotoEditorial(submissionId);
            await log.open();
            const days = (await log.historyLines()).map((l) => l.date);
            await log.selectTab('Notes');
            await expect(note).toHaveCount(1);
            const noted = flat(await log.noteDate(note).innerText());
            await log.close();
            return {days, noted};
        };

        // At the defaults: the note's date and time in the form "2026-12-30
        // 06:30 AM" (Rule 10; Settings bullet 2).
        await log.open();
        const lineCount = (await log.historyLines()).length + 1;
        await log.selectTab('Notes');
        await log.addNote('Posted at the default.');
        await expect(note).toHaveCount(1);
        await expect(log.noteDate(note)).toHaveText(DATE_TIME);
        const [, y, m, d, hour, minute, half] = flat(await log.noteDate(note).innerText()).match(DATE_TIME) || [];
        await log.close();
        const hour24 = String((Number(hour) % 12) + (half === 'PM' ? 12 : 0)).padStart(2, '0');

        // "Date (Short)" with the day first and points: every "Date" and the
        // note follow (Rules 2, 10; Settings bullets 1, 2).
        await saveDates(chooseShort('d.m.Y'));
        const pointed = await readDates();
        expect(pointed.days).toHaveLength(lineCount);
        for (const day of pointed.days) {
            expect(day).toMatch(/^\d{2}\.\d{2}\.\d{4}$/);
        }
        expect(pointed.noted).toBe(`${d}.${m}.${y} ${hour}:${minute} ${half}`);

        // "Date & Time (Short)" with a form of its own: the note reads in it,
        // with no "AM" or "PM" (Rule 10; Settings bullet 2).
        await saveDates(async (form) => {
            await form.custom('datetimeFormatShort').check();
            await form.customBox('datetimeFormatShort').fill('d.m.Y H:i');
        });
        const custom = `${d}.${m}.${y} ${hour24}:${minute}`;
        expect((await readDates()).noted).toBe(custom);

        // Control: "Date (Short)" at its first form again: "History" follows,
        // the note keeps its own (Settings bullets 1, 2).
        await saveDates(chooseShort('Y-m-d'));
        const back = await readDates();
        expect(back.days).toHaveLength(lineCount);
        for (const day of back.days) {
            expect(day).toMatch(DAY);
        }
        expect(back.noted).toBe(custom);
    });

    test('S7: a file\'s copy on another list', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const {submissionId} = await seed(ojsApi, tag, {
            files: [{file: 'article.pdf'}, {file: 'notes.md'}],
            decisions: ['skipExternalReview'],
        });
        const {page, frame, log} = await openWorkflow(asUser, MANAGER, submissionId);
        await frame.expectStageHeading('Copyediting');
        const drafts = new FileList(page, frame, DRAFT_FILES);
        await expect(drafts.noItems()).toBeVisible({timeout: 30_000});
        /** "History" read whole, the window opened and closed, the stage landed anew. */
        const history = async () => {
            await reland(page, frame, submissionId);
            await log.open();
            const lines = await log.historyLines();
            await log.close();
            await reland(page, frame, submissionId);
            await frame.expectStageHeading('Copyediting');
            return lines;
        };
        const start = await history();

        // The copy's line: "article.pdf" ticked under "Submission": one line
        // gained, the copy's own number, the manager's name, an arrow (Rules
        // 4a, 6, 6a).
        const select = new SelectFilesWindow(page);
        await select.openFrom(drafts);
        await select.showAllStages();
        await select.tick('article.pdf', 'Submission');
        await select.ok();
        await drafts.expectNames(['article.pdf']);
        const copied = await history();
        const copyLine = fileUploaded('article.pdf', await drafts.rowNumber(drafts.row('article.pdf')));
        expect(linesGained(start, copied)).toEqual({gained: [{user: MANAGER_NAME, event: copyLine}], lost: []});
        expect(copied.filter((l) => l.event === copyLine).map((l) => l.arrow)).toEqual([true]);

        // "OK" with the ticks unchanged: no line (Rule 6).
        await select.openFrom(drafts);
        await select.ok();
        const unchanged = await history();
        expect(linesGained(copied, unchanged)).toEqual({gained: [], lost: []});

        // "OK" with a tick changed, the box having opened clear: one line, an
        // edit of the file's details (Rule 6).
        await select.openFrom(drafts);
        await expect(select.fileCheckbox('article.pdf', 'Copyediting')).not.toBeChecked();
        await select.tick('article.pdf', 'Copyediting');
        await select.ok();
        const ticked = await history();
        expect(linesGained(unchanged, ticked)).toEqual({
            gained: [{user: MANAGER_NAME, event: fileEdited('article.pdf', MANAGER)}],
            lost: [],
        });

        // Control: "notes.md" has the two lines of its upload by the Author
        // and no other, and both files are on "Submission Files" (Rule 6).
        await expect(drafts.rows()).toHaveCount(1);
        await frame.selectStage('Submission');
        const source = new FileList(page, frame, SUBMISSION_FILES);
        await source.expectNames(['article.pdf', 'notes.md']);
        const notesNumber = await source.rowNumber(source.row('notes.md'));
        expect(unordered(userEvents(ticked.filter((l) => l.event.includes('notes.md'))))).toEqual(
            unordered([
                {user: AUTHOR_NAME, event: fileUploaded('notes.md', notesNumber)},
                {user: AUTHOR_NAME, event: fileEdited('notes.md', AUTHOR)},
            ])
        );
    });

    test('S8: an automatic reminder and a logged response', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        // Given: a journal whose reminder before the response date is due at
        // once, two Reviewers who have not answered, the daily task run for
        // this journal alone.
        const people = await seedJournal(
            ojsApi,
            tag,
            {
                mg: ['Mira', 'Manager', ['manager']],
                se: ['Sean', 'Section', ['sectionEditor']],
                au: ['Ava', 'Author', ['author']],
                r1: ['Rita', 'First', ['externalReviewer']],
                r2: ['Rolf', 'Second', ['externalReviewer']],
            },
            {review: {numWeeksPerResponse: 1, numWeeksPerReview: 1, numDaysBeforeReviewResponseReminderDue: 14}}
        );
        const {r1, r2} = people;
        const MG = people.mg.name;
        const {submissionId} = await seed(ojsApi, `${tag}s`, {
            context: tag,
            submitter: people.au.username,
            participants: [{username: people.se.username, role: 'sectionEditor'}],
            decisions: ['sendExternalReview'],
            reviewRounds: [
                {
                    reviewers: [
                        {username: r1.username, status: 'invited'},
                        {username: r2.username, status: 'invited'},
                    ],
                },
            ],
        });
        await ojsApi.runTask({task: 'reviewReminder', context: tag});

        // The reminder's lines: for each Reviewer an event line and an email
        // line, nothing under "User" (Rules 3, 4c).
        const {page, frame, log} = await openWorkflow(asUser, people.mg.username, submissionId, {contextPath: tag});
        await log.open();
        const reminded = await log.historyLines();
        await log.close();
        const reminderLine = (name) => `An automatic reminder email was sent to to ${name} regarding their review assignment`;
        expect(
            unordered(
                userEvents(reminded).filter(
                    (l) => l.event.startsWith('An automatic reminder email was sent') || l.event === REMINDER_EMAIL_LINE
                )
            )
        ).toEqual(
            unordered([
                {user: '', event: reminderLine(r1.name)},
                {user: '', event: reminderLine(r2.name)},
                {user: '', event: REMINDER_EMAIL_LINE},
                {user: '', event: REMINDER_EMAIL_LINE},
            ])
        );

        /** The lines gained are one acceptance of `name`, logged by `user`, and its email, under `name`. */
        const expectAcceptance = (before, after, {name, user}) => {
            const {gained, lost} = linesGained(before, after);
            expect(lost).toEqual([]);
            expect(gained).toHaveLength(2);
            expect(gained).toContainEqual({user, event: reviewAccepted(name, submissionId)});
            expect(gained).toContainEqual({user: name, event: expect.stringMatching(new RegExp(`^${ACCEPTED_EMAIL_LINE}`))});
        };

        // "Log Response" for the first Reviewer: the event line names the
        // manager, the email's line the Reviewer (Rule 4c).
        await reland(page, frame, submissionId);
        await clickRowAction(page, reviewerRow(page, r1.name), 'Log Response');
        const response = page.getByRole('dialog').filter({hasText: 'Record the response on behalf of the reviewer'});
        await expect(response).toBeVisible({timeout: 30_000});
        await response.getByRole('radio', {name: 'Reviewer has accepted the invitation to review'}).check();
        await response.getByRole('button', {name: 'Log Response', exact: true}).click();
        await expect(response).toBeHidden({timeout: 30_000});
        await reland(page, frame, submissionId);
        await expect(reviewerRow(page, r1.name)).toContainText('Request Accepted', {timeout: 30_000});
        await log.open();
        const logged = await log.historyLines();
        await log.close();
        expectAcceptance(reminded, logged, {name: r1.name, user: MG});

        // Control: the second Reviewer accepts themselves: both lines read
        // their name under "User" (Rules 4a, 4c).
        const reviewer = await (await asUser(r2.username)).newPage();
        await acceptReviewRequest(reviewer, tag, submissionId);
        await reland(page, frame, submissionId);
        await log.open();
        expectAcceptance(logged, await log.historyLines(), {name: r2.name, user: r2.name});
        await log.close();
    });
});
