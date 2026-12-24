// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U49-publish-schedule-and-versions.spec.js
 *
 * Publish, schedule & versions — the OMP suite of stable-3_5_0, one test per
 * canonical scenario the spec runs on a press, in the press's own words (Press
 * Manager, monograph, the book's catalog page, the "Publish" button whose
 * window is titled "Schedule For Publication", the "Catalog Entry" page): the
 * common S1 to S7, S9, S10, S19 and S21, and the journal-and-press S8, S17 and
 * S18. The press's own S14 runs the install's daily check, so it is in
 * `serial/U49-publish-schedule-and-versions.spec.js`. Scenarios 11 to 13 and
 * 20 are a journal's, 15 and 16 a preprint server's; a bullet badged {OJS},
 * {OPS} or {OJS OPS} inside a common one is not run here.
 * Spec: lines/stable-3_5_0/docs/specs/U49-publish-schedule-and-versions.md
 *
 * Deliberately NOT covered (register IDs; PRINCIPLES M3; OPS* are the preprint
 * server's; the spec's Coverage section is the record of everything else left
 * out): A1, A2, A6, A10, A12, A13, A15, A16, A18, A19, OMP1.
 *
 * Seeding: scenario endpoints only. publicknowledge and the seeded roster are
 * read-only (A1, A7): S2, S6 to S10, S17, S18 and S21 seed their own books
 * there with unique tags (M5), in no series, so that no series editor is
 * assigned beside `participants[]`. S1, S3, S4 and S5 have a scratch press
 * with throwaway accounts because a mailbox and a Tasks list are read for
 * silence (A8), S8's Editor who is the book's Author because the account holds
 * both roles, and S19 for its ORCID setting. Second versions are made on
 * screen (no key makes one).
 *
 * Each silence in a mailbox is a count on a throwaway address, bounded by the
 * email a new version sends the same Author afterwards; each silence in Tasks
 * is read in a window that holds that new version's row. Every "404" is paired
 * with a live read of the same kind. Waits are web-first (A5). Everything here
 * runs in the parallel `omp` project.
 */
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {PublishScreen, ReaderBook, ENTRY_PAGE, dateInWords} = require('../pages/PublishSchedulePages.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {TasksPanel, toasts} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {ParticipantsPanel, RECOMMEND_ONLY_LINE} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');

const PRESS = 'publicknowledge';
/** The seeded press has several languages, so its reader addresses name one. */
const PRESS_READER = 'publicknowledge/en';
const FILES = path.join(__dirname, '..', 'fixtures', 'files');

/** The day the older versions carry. */
const OLD_DATE = '2025-03-15';
/** The "Date Published" that schedules. */
const FUTURE = '2030-01-01';
/** A book that skipped review and stands in Production. */
const IN_PRODUCTION = {decisions: ['skipExternalReview', 'sendToProduction']};
/** ORCID's own example iD, typed in and never authenticated (spec fn-s19). */
const UNAUTHENTICATED = {orcid: '0000-0002-1825-0097', orcidIsVerified: false};

const NOT_IN_PRODUCTION =
    'The submission must be in the Copyediting or Production stages before it can be published.';
const DECLINED = 'A declined submission can not be published.';
const ORCID_WARNING = 'Unauthenticated ORCiDs for contributors detected.';
const LOCKED_LINE = 'This version has been published and can not be edited.';
const NOT_LISTED = /The monograph will not be listed in the catalog until it has been published\./;

const DATE_REFUSED = 'The date must be in the format YYYY-MM-DD, such as 2019-01-01.';
const PATH_TAKEN = 'The URL path has already been used and can not be used again.';
const PATH_NUMBER = 'The URL path can not be a number.';
const PATH_CHARACTERS = 'This may only contain letters, numbers, dashes, underscores and periods.';
const NOT_SAVED =
    'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.';

const NEW_VERSION_TASK = 'A new version of a submission was created';
const NEW_VERSION_MAIL = 'A new version was created';
/** What offers to publish, to take back or to start a version, wherever it stands. */
const PUBLISHING_BUTTONS = /^(Schedule For Publication|Publish|Unpublish|Unschedule|Create New Version)$/;

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u49${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Today as the app stamps it: the servers run in UTC. */
function today() {
    return new Date().toISOString().slice(0, 10);
}

/** A throwaway account's address. */
function mailOf(username) {
    return `${username}@mail.test`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: mailOf(username), roles};
}

/**
 * A scratch press at the path `tag` with a manager and an Author (`{tag}mg`,
 * `{tag}au`) and the accounts of `more`.
 */
async function scratchPress(ompApi, tag, more = [], extra = {}) {
    const manager = `${tag}mg`;
    const author = `${tag}au`;
    await ompApi.createContext({
        tag,
        users: [user(manager, 'Mona', 'Manager', ['manager']), user(author, 'Ada', 'Author', ['author']), ...more],
        ...extra,
    });
    return {manager, author};
}

/** Seed a book titled `Book {tag}`, on the seeded press by default; returns its number and title. */
async function seed(ompApi, tag, {context = PRESS, submitter = 'author.alex', ...keys} = {}) {
    const title = `Book ${tag}`;
    const {submissionId} = await ompApi.createSubmission({tag, context, submitter, title, ...keys});
    return {id: submissionId, title};
}

/** A page as a given user, plus this feature's page object for it. */
async function screenAs(asUser, appContext, username, contextPath = PRESS) {
    const page = await (await asUser(username)).newPage();
    return {page, screen: new PublishScreen(page, contextPath, {appContext})};
}

/** Open a book's workflow on its "Title & Abstract" (the newest version). */
async function openTitlePage(screen, submissionId, {author = false} = {}) {
    await (author ? screen.gotoAuthor(submissionId) : screen.gotoEditorial(submissionId));
    await screen.selectPage('Title & Abstract');
}

/** The Activity Log holds each sentence once; it is closed again. */
async function expectLogged(screen, ...sentences) {
    await screen.openActivityLog();
    for (const sentence of sentences) {
        await expect(screen.activityLogRow(sentence), sentence).toHaveCount(1, {timeout: 30_000});
    }
    await screen.closeActivityLog();
}

/**
 * An account's Tasks, opened on the page the press's own link sends the
 * account to (`/submissions` forwards each role to its dashboard).
 */
async function openTasks(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/submissions`);
    const tasks = new TasksPanel(page);
    await tasks.open();
    return tasks;
}

/** "Date Published" on "Catalog Entry" reads today's date, which is returned. */
async function readStampedToday(screen) {
    const days = [today()];
    await expect(screen.entryBox('datePublished')).toHaveValue(/^\d{4}-\d{2}-\d{2}$/, {timeout: 30_000});
    const stamped = await screen.entryBox('datePublished').inputValue();
    // The day may turn between the publish and this read.
    days.push(new Date(Date.now() - 600_000).toISOString().slice(0, 10));
    expect(days).toContain(stamped);
    return stamped;
}

test.describe('Publish, schedule & versions (U49)', () => {
    test('S1: publish a submission and see it live', {tag: '@smoke'}, async ({asUser, ompApi, appContext, page: visitor, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {manager, author} = await scratchPress(ompApi, tag);
        const own = {context: tag, submitter: author};
        const [book, copyediting] = await Promise.all([
            seed(ompApi, `${tag}a`, {...own, ...IN_PRODUCTION}),
            seed(ompApi, `${tag}b`, {...own, decisions: ['skipExternalReview']}),
        ]);
        const reader = new ReaderBook(visitor, tag);

        // Control (Rule 8): before the confirmation, signed out, the address
        // is not there.
        await reader.expectNotFound(reader.url(book.id));

        // A book in Copyediting (Rule 17a): the "not yet initiated" box and
        // neither notice.
        const {page, screen} = await screenAs(asUser, appContext, manager, tag);
        await screen.gotoEditorial(copyediting.id);
        await screen.selectStage('Production');
        await screen.expectStatus('The Production stage has not yet been initiated.');
        await screen.expectPanelHeadings(['Status', 'Participants']);
        await expect(screen.awaitingApproval()).toHaveCount(0);
        await expect(screen.catalogNotice()).toHaveCount(0);

        // The Production stage's banner (Rule 17).
        await screen.gotoEditorial(book.id);
        await screen.selectStage('Production');
        await expect(screen.awaitingApproval()).toBeVisible({timeout: 30_000});
        await expect(screen.primaryColumn().getByText(NOT_LISTED)).toBeVisible();
        await expect(screen.catalogNotice()).toHaveCount(0);

        // The Publication area (Rule 1), and the confirmation window, which
        // "Publish" opens directly (Rules 2, 4).
        await screen.selectPage('Title & Abstract');
        await screen.expectPublicationStatus('Unscheduled');
        await screen.expectPublishingControls(['Preview', 'Publish']);
        await screen.pressPublish();
        await screen.expectConfirmation();

        // Published (Rules 4, 8): with no page reload (a mark set on the page
        // is still there) the head and the controls change, and the book's
        // page is live.
        await page.evaluate(() => document.body.setAttribute('data-e2e-same-page', 'yes'));
        await screen.confirmPublishing();
        await screen.expectPublicationStatus('Published');
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);
        await expect(page.locator('body')).toHaveAttribute('data-e2e-same-page', 'yes');
        await reader.expectLive(reader.url(book.id), book.title);

        // The entry page (Rule 8).
        await screen.openEntryPage();
        await expect(screen.primaryColumn().getByText('Date Published', {exact: true})).toBeVisible();
        await readStampedToday(screen);

        // The notices (Rule 17): the two, stacked, in the banner's place.
        await screen.selectStage('Production');
        await screen.expectStatus('Submission published.');
        await expect(screen.catalogNotice()).toBeVisible({timeout: 30_000});
        expect((await screen.panelHeadingLabels()).slice(0, 2)).toEqual(['Status', 'Catalog Management']);
        await expect(screen.awaitingApproval()).toHaveCount(0);
        await expect(screen.primaryColumn().getByText(NOT_LISTED)).toHaveCount(0);

        // The Activity Log (Side effects).
        await expectLogged(screen, 'The submission was published.');

        // The Author's side, and its control (Side effects): the email and
        // the task a new version brings the same Author afterwards are the
        // only ones they have, so the publish sent and filed nothing.
        await screen.selectPage('Title & Abstract');
        await screen.addVersion(2);
        await pkpMail.find({to: mailOf(author), subject: NEW_VERSION_MAIL, contains: book.title});
        expect(await pkpMail.count({to: mailOf(author)})).toBe(1);
        const tasks = await openTasks(await (await asUser(author)).newPage(), tag);
        await expect(tasks.row(book.title)).toHaveCount(1, {timeout: 30_000});
        await expect(tasks.row(book.title)).toContainText(NEW_VERSION_TASK);
    });

    test('S2: a declined submission cannot be published', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const [declined, control] = await Promise.all([
            seed(ompApi, `${tag}a`, {decisions: ['initialDecline']}),
            seed(ompApi, `${tag}b`, IN_PRODUCTION),
        ]);

        // The window (Rules 4, 7): "Publish" opens it directly, with both
        // requirements and no confirm button.
        const {screen} = await screenAs(asUser, appContext, 'manager.maya');
        await openTitlePage(screen, declined.id);
        await screen.expectPublicationStatus('Unscheduled');
        await screen.pressPublish();
        await screen.expectRefusal([DECLINED, NOT_IN_PRODUCTION]);

        // Close (Rule 1): neither published nor scheduled.
        await screen.closePublishWindow();
        await screen.expectPublicationStatus('Unscheduled');
        await screen.expectPublishingControls(['Publish']);

        // Control (Rule 4): the undeclined book's window, opened the same
        // way, has its all-met text and its button.
        await openTitlePage(screen, control.id);
        await screen.pressPublish();
        await screen.expectConfirmation();
    });

    test('S3: unpublish, and the earlier of two published versions', async ({asUser, ompApi, appContext, page: visitor, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {manager, author} = await scratchPress(ompApi, tag);
        const own = {context: tag, submitter: author, ...IN_PRODUCTION, published: true};
        const [first, second] = await Promise.all([
            seed(ompApi, `${tag}a`, own),
            seed(ompApi, `${tag}b`, {...own, datePublished: OLD_DATE}),
        ]);
        const reader = new ReaderBook(visitor, tag);

        // Control (Rule 8): the first book's page is live.
        await reader.expectLive(reader.url(first.id), first.title);

        // "Unpublish" (Rules 9, 9a): the red dialog (read inside
        // `takeBack`); then the head reads "Unscheduled" and the page is gone.
        const {screen} = await screenAs(asUser, appContext, manager, tag);
        await openTitlePage(screen, first.id);
        await screen.expectPublicationStatus('Published');
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);
        await screen.takeBack('Unpublish');
        await screen.expectPublicationStatus('Unscheduled');
        await reader.expectNotFound(reader.url(first.id));

        // The Activity Log (Side effects).
        await expectLogged(screen, 'The submission was unpublished.');

        // The second book's version 2, made and retitled on screen (its
        // Given), so that the book's page tells the versions apart.
        await openTitlePage(screen, second.id);
        await screen.addVersion(2);

        // The Author's side (Side effects): the new version's email is the
        // only one the Author has and its task the only one, so the unpublish
        // sent and filed nothing.
        await pkpMail.find({to: mailOf(author), subject: NEW_VERSION_MAIL, contains: second.title});
        expect(await pkpMail.count({to: mailOf(author)})).toBe(1);
        const tasks = await openTasks(await (await asUser(author)).newPage(), tag);
        await expect(tasks.row(second.title)).toHaveCount(1, {timeout: 30_000});
        await expect(tasks.row(second.title)).toContainText(NEW_VERSION_TASK);
        await expect(tasks.row(first.title)).toHaveCount(0);

        const later = `${second.title} v2`;
        await screen.saveTitle(later);
        await screen.publish();

        // Control (Rule 11a): both versions stand under "Versions".
        await reader.expectLive(reader.url(second.id), later);
        await expect(reader.versionLines()).toHaveText([/^\s*\d{4}-\d{2}-\d{2} \(2\)\s*$/, `${OLD_DATE} (1)`]);

        // The earlier of two published versions (Rule 9a): version 1, chosen
        // in "All Versions", is set back alone.
        await screen.chooseVersion(1);
        await screen.expectPublicationStatus('Published');
        await screen.takeBack('Unpublish');
        await screen.expectVersion(1);
        await screen.expectPublicationStatus('Unpublished');
        await screen.expectPublishingControls(['Preview', 'Publish']);
        await screen.chooseVersion(2);
        await screen.expectPublicationStatus('Published');
        await reader.expectLive(reader.url(second.id), later);
        await reader.expectNoVersionsList();
    });

    test('S4: create a new version', {tag: '@smoke'}, async ({asUser, ompApi, appContext, page: visitor, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s4', testInfo);
        const seriesEditor = `${tag}se`;
        const reviewer = `${tag}rv`;
        const readerName = `${tag}rd`;
        const {manager, author} = await scratchPress(ompApi, tag, [
            user(seriesEditor, 'Sena', 'Series', ['sectionEditor']),
            user(reviewer, 'Rita', 'Reviewer', ['externalReviewer']),
            user(readerName, 'Rosa', 'Reader', ['reader']),
        ]);
        const own = {context: tag, submitter: author, published: true};
        const [book, second] = await Promise.all([
            seed(ompApi, `${tag}a`, {
                ...own,
                decisions: ['sendExternalReview', 'accept', 'sendToProduction'],
                reviewRounds: [{stage: 'external', reviewers: [{username: reviewer, status: 'accepted'}]}],
                participants: [{username: seriesEditor, role: 'sectionEditor'}],
                datePublished: OLD_DATE,
            }),
            seed(ompApi, `${tag}b`, {...own, ...IN_PRODUCTION}),
        ]);
        const revised = `${book.title} (revised)`;

        // Control (Actors row 8; Rule 11a): "All Versions" lists the one
        // published version.
        const {page, screen} = await screenAs(asUser, appContext, manager, tag);
        await openTitlePage(screen, book.id);
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`]);

        // "Create New Version" and "No" (Rules 11, 11c): the question with
        // "Yes" and "No" and nothing to fill in (read inside
        // `openVersionDialog`); "No" leaves one version.
        await screen.declineVersionDialog(await screen.openVersionDialog());
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`]);

        // "Yes" (Rules 11, 11a): the new version's "Title & Abstract" with
        // the copied title, both versions listed, "Date Published" empty.
        await screen.addVersion(2);
        await expect(screen.titleLine()).toHaveText(book.title, {timeout: 30_000});
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`, 'Version 2: Unpublished']);
        await screen.openEntryPage();
        await screen.expectVersion(2);
        await expect(screen.entryBox('datePublished')).toHaveValue('');

        // The reader page (Rules 11, 11a): with the draft retitled, a Reader
        // gets the old version and no "Versions" list. Its date line is A6's.
        await screen.selectPage('Title & Abstract');
        await screen.saveTitle(revised);
        const reader = new ReaderBook(await (await asUser(readerName)).newPage(), tag);
        await reader.expectLive(reader.url(book.id), book.title);
        await reader.expectNoVersionsList();

        // The draft by address (Rule 11; Actors row 4): "Preview" opens the
        // book's address with the draft's internal number, not the "2"; signed
        // out it is not there.
        const draftUrl = await screen.pressPreview();
        const draft = Number(draftUrl.split('/').pop());
        expect(draftUrl).toBe(reader.url(book.id, draft));
        expect(draft).not.toBe(2);
        await expect(new ReaderBook(page, tag).title()).toHaveText(revised);
        await new ReaderBook(visitor, tag).expectNotFound(draftUrl);

        // A version address naming no version (Rule 11).
        await reader.expectNotFound(reader.url(book.id, 999999));
        await reader.expectNotFound(reader.url(book.id, 'abc'));
        await reader.expectNotFound(reader.url(second.id, draft));

        // The emails (Side effects): the Author and the assigned Series
        // Editor get it, from the press's principal contact; the reviewer and
        // the manager, on the book without a stage assignment, do not.
        const versionMail = {subject: NEW_VERSION_MAIL, contains: book.title};
        const editorMail = await pkpMail.find({to: mailOf(seriesEditor), ...versionMail});
        const authorMail = await pkpMail.find({to: mailOf(author), ...versionMail});
        for (const mail of [editorMail, authorMail]) {
            expect(mail.Subject).toBe(`A new version was created for "${book.title}"`);
            expect(mail.From.Address).toBe('admin@mail.test');
        }
        for (const silent of [reviewer, manager]) {
            await pkpMail.expectNone({
                to: mailOf(silent), subject: NEW_VERSION_MAIL, afterControl: {to: mailOf(author), ...versionMail},
            });
        }

        // The task notices, read the same way for the four.
        const editorAs = await screenAs(asUser, appContext, seriesEditor, tag);
        const authorAs = await screenAs(asUser, appContext, author, tag);
        const editorTasks = await openTasks(editorAs.page, tag);
        await expect(editorTasks.row(NEW_VERSION_TASK)).toHaveCount(1, {timeout: 30_000});
        const authorTasks = await openTasks(authorAs.page, tag);
        const authorTask = authorTasks.row(NEW_VERSION_TASK);
        await expect(authorTask).toHaveCount(1, {timeout: 30_000});
        await expect(authorTask).toContainText(book.title);
        const reviewerTasks = await openTasks(await (await asUser(reviewer)).newPage(), tag);
        await expect(reviewerTasks.row(NEW_VERSION_TASK)).toHaveCount(0);
        const managerTasks = await openTasks(page, tag);
        await expect(managerTasks.row(NEW_VERSION_TASK)).toHaveCount(0);

        // Where they lead (Side effects): the Series Editor's email link and
        // the Author's task both open the book on the new version.
        const {HTML: body} = await pkpMail.fullMessage(editorMail.ID);
        const link = /href=["']([^"']*\/dashboard\/editorial\?workflowSubmissionId=\d+)["']/.exec(body)?.[1];
        expect(link, 'the email\'s link to the dashboard').toBeTruthy();
        await editorAs.page.goto(/** @type {string} */ (link));
        await authorTasks.link(authorTask).click();
        for (const {screen: landed} of [editorAs, authorAs]) {
            await landed.expectOpen(book.id);
            await landed.expectPageHeading('Title & Abstract');
            await landed.expectVersion(2);
            await landed.expectPublicationStatus('Unpublished');
        }

        // The Activity Log (Side effects; the upload lines are A18's).
        await openTitlePage(screen, book.id);
        await expectLogged(screen, 'A new version was created.');
    });

    test('S5: publish the new version', async ({asUser, ompApi, appContext, page: visitor, pkpMail}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s5', testInfo);
        const {manager, author} = await scratchPress(ompApi, tag);
        const own = {context: tag, submitter: author, ...IN_PRODUCTION, published: true, datePublished: OLD_DATE};
        const [book, bound] = await Promise.all([seed(ompApi, `${tag}a`, own), seed(ompApi, `${tag}b`, own)]);
        const revised = `${book.title} (revised)`;
        const reader = new ReaderBook(visitor, tag);

        // Given: version 2, retitled. Control (Rules 11, 11a): the book's page
        // before the publish.
        const {screen} = await screenAs(asUser, appContext, manager, tag);
        await openTitlePage(screen, book.id);
        await screen.addVersion(2);
        await screen.saveTitle(revised);
        await reader.expectLive(reader.url(book.id), book.title);
        await reader.expectNoVersionsList();

        // Nowhere to say what changed (Rule 13): version 2's entry page has
        // these boxes and no other.
        await screen.openEntryPage();
        await screen.expectVersion(2);
        await screen.expectEntryLabels(['Date Published', 'Series', 'Series Position', 'URL Path', 'Cover Image']);

        // Publish (Rules 4, 8; Actors row 5): the window opens directly;
        // "Create New Version" is on version 2 and not on version 1.
        await screen.publish();
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);
        await screen.reopenPage(ENTRY_PAGE);
        await screen.expectVersion(2);
        const published = await readStampedToday(screen);
        await screen.chooseVersion(1);
        await screen.expectPublicationStatus('Published');
        await screen.expectPublishingControls(['Unpublish']);

        // The reader page (Rules 11, 11a, 13); a press prints the date line in
        // words.
        await reader.expectLive(reader.url(book.id), revised);
        await expect(reader.dateLine()).toHaveText(`${dateInWords(OLD_DATE)} — Updated on ${dateInWords(published)}`);
        await expect(reader.versionLines()).toHaveText([`${published} (2)`, `${OLD_DATE} (1)`]);

        // The older version's page (Rule 13).
        await expect(reader.outdatedNotice()).toHaveCount(0);
        await reader.versionLines().getByRole('link', {name: `${OLD_DATE} (1)`}).click();
        await expect(reader.outdatedNotice()).toHaveText(
            `This is an outdated version published on ${OLD_DATE}. Read the most recent version.`,
            {timeout: 30_000}
        );
        await expect(reader.title()).toHaveText(book.title);
        await expect(reader.dateLine()).toHaveText(dateInWords(OLD_DATE));

        // The Activity Log (Side effects).
        await expectLogged(screen, 'A new version was published.');

        // The Author's side (Side effects): bounded by a second book's new
        // version, made after the publish. The Author's emails are the two
        // versions' and no more, and the first book's one task is its new
        // version's.
        await openTitlePage(screen, bound.id);
        await screen.addVersion(2);
        await pkpMail.find({to: mailOf(author), subject: NEW_VERSION_MAIL, contains: bound.title});
        expect(await pkpMail.count({to: mailOf(author), subject: NEW_VERSION_MAIL})).toBe(2);
        expect(await pkpMail.count({to: mailOf(author)})).toBe(2);
        const tasks = await openTasks(await (await asUser(author)).newPage(), tag);
        await expect(tasks.row(bound.title)).toHaveCount(1, {timeout: 30_000});
        await expect(tasks.row(book.title)).toHaveCount(1);
        await expect(tasks.row(book.title)).toContainText(NEW_VERSION_TASK);

        // Unpublish the new version (Rules 9, 9a, 11a; Side effects).
        await openTitlePage(screen, book.id);
        await screen.expectVersion(2);
        await screen.takeBack('Unpublish');
        await screen.expectVersion(2);
        await screen.expectPublicationStatus('Unpublished');
        await reader.expectLive(reader.url(book.id), book.title);
        await reader.expectNoVersionsList();
        await expectLogged(screen, 'A version was removed from publication.');
    });

    test('S6: versions count 1, 2, 3', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const book = await seed(ompApi, tag, {...IN_PRODUCTION, published: true, datePublished: OLD_DATE});
        const v1 = `Version 1: ${OLD_DATE}`;

        // Control (Actors rows 5, 8): one published version, which offers the
        // button.
        const {screen} = await screenAs(asUser, appContext, 'manager.maya');
        await openTitlePage(screen, book.id);
        await screen.expectAllVersions([v1]);
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);

        // Version 2 (Rules 11, 11a, 12).
        await screen.addVersion(2);
        await screen.expectAllVersions([v1, 'Version 2: Unpublished']);
        await screen.publish();
        await screen.openEntryPage();
        const v2 = `Version 2: ${await readStampedToday(screen)}`;
        await screen.expectAllVersions([v1, v2]);

        // Version 3 (Rules 11a, 12).
        await screen.addVersion(3);
        await screen.expectAllVersions([v1, v2, 'Version 3: Unpublished']);

        // No further version while one waits (Rule 12; Actors row 5).
        await screen.expectPublishingControls(['Preview', 'Publish']);
        for (const number of [2, 1]) {
            await screen.chooseVersion(number);
            await screen.expectPublicationStatus('Published');
            await screen.expectPublishingControls(['Unpublish']);
        }

        // An earlier number kept (Rules 9, 12).
        await screen.chooseVersion(2);
        await screen.takeBack('Unpublish');
        await screen.expectPublicationStatus('Unpublished');
        await screen.expectAllVersions([v1, 'Version 2: Unpublished', 'Version 3: Unpublished']);
    });

    test('S7: the version list and the author\'s view', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const book = await seed(ompApi, tag, {...IN_PRODUCTION, published: true, datePublished: OLD_DATE});

        // Given: version 2, made on screen. Control (Actors rows 1, 3): what
        // the manager is offered on each version.
        const {page: managerPage, screen: manager} = await screenAs(asUser, appContext, 'manager.maya');
        await openTitlePage(manager, book.id);
        await manager.addVersion(2);
        await manager.expectPublishingControls(['Preview', 'Publish']);
        await manager.chooseVersion(1);
        await manager.expectPublishingControls(['Unpublish']);

        // The tracking view (Actors row 8; Rules 1, 11a), from My
        // Submissions, and the controls (Actors): on every page of each
        // version the three readouts, and no publishing control.
        const {page, screen} = await screenAs(asUser, appContext, 'author.alex');
        const mySubmissions = new MySubmissionsPage(page, PRESS);
        await mySubmissions.goto();
        await mySubmissions.openView('Published');
        await screen.openFromRow(await mySubmissions.findRowByTag(tag), book.id);
        const pages = await screen.publicationPages();
        expect(pages).toContain('Title & Abstract');
        await screen.selectPage('Title & Abstract');
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`, 'Version 2: Unpublished']);
        for (const [version, state] of /** @type {[number, string][]} */ ([[2, 'Unpublished'], [1, 'Published']])) {
            await screen.chooseVersion(version);
            for (const label of pages) {
                await screen.selectPage(label);
                await screen.expectPublicationStatus(state);
                await screen.expectVersion(version);
                await expect(screen.allVersionsButton()).toBeVisible();
                await expect(screen.controlsRight()).toHaveCount(0);
                await expect(screen.dialog().getByRole('button', {name: PUBLISHING_BUTTONS})).toHaveCount(0);
            }
        }

        // The published version (Rule 8a): the sentence, and "Save" greyed
        // out.
        await screen.selectPage('Title & Abstract');
        await screen.expectVersion(1);
        await expect(screen.dialog().getByText(LOCKED_LINE, {exact: true})).toBeVisible({timeout: 30_000});
        await expect(screen.pageSave()).toBeDisabled({timeout: 30_000});

        // The later version (Rule 8a).
        await screen.chooseVersion(2);
        await expect(screen.dialog().getByText(LOCKED_LINE, {exact: true})).toHaveCount(0);
        await expect(screen.pageSave()).toBeDisabled({timeout: 30_000});

        // After "Unpublish" (Rule 8a).
        await manager.takeBack('Unpublish');
        await openTitlePage(screen, book.id, {author: true});
        await screen.expectVersion(2);
        await screen.expectPublicationStatus('Unscheduled');
        await expect(screen.pageSave()).toBeDisabled({timeout: 30_000});

        // The permission given back (Rule 8a): the Author's title is saved,
        // and still there after a reload.
        const participants = new ParticipantsPanel(managerPage, PRESS, {appContext});
        await participants.goto(book.id, {menuKey: 'workflow_5'});
        const assignment = await participants.openEdit('Alex Author');
        await expect(assignment.metadataBox()).not.toBeChecked();
        await assignment.metadataBox().check();
        await assignment.ok();
        const mine = `${book.title} (mine)`;
        await openTitlePage(screen, book.id, {author: true});
        await screen.expectVersion(2);
        await expect(screen.pageSave()).toBeEnabled({timeout: 30_000});
        await screen.saveTitle(mine);
        await page.reload();
        await screen.expectOpen(book.id);
        await screen.expectVersion(2);
        await expect(screen.titleLine()).toHaveText(mine, {timeout: 30_000});
    });

    test('S8: roles without the controls', async ({asUser, ompApi, appContext}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s8', testInfo);
        const own = `${tag}ea`;
        const participants = [
            {username: 'sectioneditor.omar', role: 'sectionEditor', recommendOnly: true, canChangeMetadata: true},
            {username: 'editor.diana', role: 'editor', recommendOnly: true},
            {username: 'layouteditor.leo', role: 'layoutEditor'},
        ];
        await scratchPress(ompApi, tag, [user(own, 'Eve', 'Both', ['author', 'editor'])]);
        const [unpublished, published, ownBook] = await Promise.all([
            seed(ompApi, `${tag}a`, {...IN_PRODUCTION, participants}),
            seed(ompApi, `${tag}b`, {...IN_PRODUCTION, participants, published: true}),
            seed(ompApi, `${tag}c`, {
                context: tag, submitter: own, ...IN_PRODUCTION, participants: [{username: own, role: 'editor'}],
            }),
        ]);

        // Given: the two limited assignments, read on the Participants list.
        const {page: managerPage, screen: manager} = await screenAs(asUser, appContext, 'manager.maya');
        const panel = new ParticipantsPanel(managerPage, PRESS, {appContext});
        await panel.goto(unpublished.id, {menuKey: 'workflow_5'});
        for (const name of ['Omar Section Editor', 'Diana Editor']) {
            await expect(panel.row(name)).toHaveCount(1);
            await expect(panel.row(name)).toContainText(RECOMMEND_ONLY_LINE);
        }

        // Control (Actors rows 1, 3, 5): the manager is offered them all.
        await openTitlePage(manager, published.id);
        await manager.expectPublishingControls(['Unpublish', 'Create New Version']);
        await openTitlePage(manager, unpublished.id);
        await manager.expectPublishingControls(['Preview', 'Publish']);
        const pages = await manager.publicationPages();
        expect(pages).toContain(ENTRY_PAGE);

        for (const username of ['sectioneditor.omar', 'editor.diana', 'layouteditor.leo']) {
            await test.step(username, async () => {
                const {screen} = await screenAs(asUser, appContext, username);

                // The Publication area (Actors): the pages are there, the
                // controls are not.
                for (const [book, state] of /** @type {[{id: number}, string][]} */ ([
                    [published, 'Published'],
                    [unpublished, 'Unscheduled'],
                ])) {
                    await openTitlePage(screen, book.id);
                    await screen.expectPublicationStatus(state);
                    expect(await screen.publicationPages()).toEqual(pages);
                    await expect(screen.allVersionsButton()).toBeVisible();
                    await expect(screen.dialog().getByRole('button', {name: PUBLISHING_BUTTONS})).toHaveCount(0);
                }

                // The Production stage's button (Rule 2): it only leads to
                // "Title & Abstract", where nothing more is offered.
                await screen.selectStage('Production');
                await screen.pressShortcutToPage('Schedule For Publication', 'Title & Abstract');
                await screen.expectPublicationStatus('Unscheduled');
                await expect(screen.dialog().getByRole('button', {name: PUBLISHING_BUTTONS})).toHaveCount(0);
                await expect(screen.publishWindow()).toHaveCount(0);
            });
        }

        // An Editor's own submission (Actors row 1): the window lists no
        // unmet requirement (read inside `publish`), and it is published.
        const {screen: editor} = await screenAs(asUser, appContext, own, tag);
        await openTitlePage(editor, ownBook.id);
        await editor.publish();
    });

    test('S9: unschedule', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const [book, live] = await Promise.all([
            seed(ompApi, `${tag}a`, IN_PRODUCTION),
            seed(ompApi, `${tag}b`, {...IN_PRODUCTION, published: true}),
        ]);

        // Given: scheduled, as in scenario 14.
        const {screen} = await screenAs(asUser, appContext, 'manager.maya');
        await screen.gotoEditorial(book.id);
        await screen.openEntryPage();
        await screen.saveEntry('datePublished', FUTURE);
        await screen.publish('Scheduled');

        // "Unschedule" (Rule 9; Actors rows 2, 4): the two buttons, the red
        // dialog (read inside `takeBack`), and back to "Unscheduled".
        await screen.expectPublishingControls(['Preview', 'Unschedule']);
        await screen.takeBack('Unschedule');
        await screen.expectPublicationStatus('Unscheduled');
        await screen.expectPublishingControls(['Preview', 'Publish']);

        // The Activity Log (Side effects).
        await expectLogged(screen, 'The submission was unpublished.');

        // Control (Rule 9): on a published version the same place has
        // "Unpublish".
        await openTitlePage(screen, live.id);
        await screen.expectPublicationStatus('Published');
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);
    });

    test('S10: republish with what was kept', async ({asUser, ompApi, appContext, page: visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const book = await seed(ompApi, tag, {...IN_PRODUCTION, published: true, datePublished: OLD_DATE});
        const reader = new ReaderBook(visitor, PRESS_READER);

        // "Unpublish" (Rule 9).
        const {screen} = await screenAs(asUser, appContext, 'manager.maya');
        await openTitlePage(screen, book.id);
        await screen.takeBack('Unpublish');
        await screen.expectPublicationStatus('Unscheduled');
        await reader.expectNotFound(reader.url(book.id));

        // The entry page (Rule 9): the date is kept.
        await screen.openEntryPage();
        await expect(screen.entryBox('datePublished')).toHaveValue(OLD_DATE, {timeout: 30_000});

        // A date in another form (Fields): refused, and the kept date stands.
        await screen.saveEntryRefused('datePublished', '2030/01/01', DATE_REFUSED);
        await screen.reopenPage(ENTRY_PAGE);
        await expect(screen.entryBox('datePublished')).toHaveValue(OLD_DATE, {timeout: 30_000});

        // The publish button again (Rules 3, 10): the window directly, live
        // at once with the original date.
        await screen.publish();
        await reader.expectLive(reader.url(book.id), book.title);
        await expect(reader.dateLine()).toHaveText(dateInWords(OLD_DATE));
        await screen.reopenPage(ENTRY_PAGE);
        await expect(screen.entryBox('datePublished')).toHaveValue(OLD_DATE, {timeout: 30_000});
    });

    test('S17: a submission still in Review already offers the publish button', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s17', testInfo);
        const [inReview, inProduction] = await Promise.all([
            seed(ompApi, `${tag}a`, {decisions: ['sendExternalReview']}),
            seed(ompApi, `${tag}b`, IN_PRODUCTION),
        ]);

        // The Publication area in Review (Rule 2; Actors row 4): "Publish",
        // and no "Preview" beside it or in the window's header.
        const {screen} = await screenAs(asUser, appContext, 'manager.maya');
        await openTitlePage(screen, inReview.id);
        await screen.expectStage('External Review (Round 1)');
        await screen.expectPublicationStatus('Unscheduled');
        await screen.expectPublishingControls(['Publish']);
        await screen.expectHeaderButtons(['Activity Log', 'Library', 'Monograph']);

        // The refusal (Rules 2, 4, 7).
        await screen.pressPublish();
        await screen.expectRefusal([NOT_IN_PRODUCTION]);
        await screen.closePublishWindow();
        await screen.expectPublicationStatus('Unscheduled');

        // Control (Actors row 4): in Production the same button, "Preview"
        // beside it, and the header's own Preview.
        await openTitlePage(screen, inProduction.id);
        await screen.expectPublishingControls(['Preview', 'Publish']);
        await screen.expectHeaderButtons(['Preview', 'Activity Log', 'Library', 'Monograph']);
    });

    test('S18: no file is sent from the Production stage into a version', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s18', testInfo);
        const book = await seed(ompApi, tag, IN_PRODUCTION);
        const {screen} = await screenAs(asUser, appContext, 'manager.maya');

        // Given: both files, through the list's own "Upload".
        await screen.gotoEditorial(book.id);
        await screen.selectStage('Production');
        const files = ['article.docx', 'notes.md'];
        for (const file of files) {
            await screen.uploadProductionReadyFile(path.join(FILES, file));
        }

        // The Word row and the Markdown row (Rule 11e): each menu opens and
        // holds these three alone, so nothing in it sends the file to a
        // version.
        for (const file of files) {
            await screen.expectProductionReadyFileMenu(file, ['Edit', 'More Information', 'Delete']);
        }
    });

    test('S19: an unauthenticated ORCID iD warns, and the publish goes through', async ({asUser, ompApi, appContext, page: visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s19', testInfo);
        const {manager, author} = await scratchPress(ompApi, tag, [], {orcid: {enabled: true}});
        const own = {context: tag, submitter: author};
        const [book, plain, declined] = await Promise.all([
            seed(ompApi, `${tag}a`, {...own, ...IN_PRODUCTION, author: UNAUTHENTICATED}),
            seed(ompApi, `${tag}b`, {...own, ...IN_PRODUCTION}),
            seed(ompApi, `${tag}c`, {...own, decisions: ['initialDecline'], author: UNAUTHENTICATED}),
        ]);

        // The warning (Rule 4): the list, and under it the all-met text and
        // the button.
        const {page, screen} = await screenAs(asUser, appContext, manager, tag);
        await openTitlePage(screen, book.id);
        await screen.pressPublish();
        await screen.expectConfirmation({warnings: [ORCID_WARNING]});

        // Published (Rule 4): nothing repeats the warning, and the page is
        // live.
        await screen.confirmPublishing();
        await screen.expectPublicationStatus('Published');
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);
        await expect(page.getByText(ORCID_WARNING)).toHaveCount(0);
        const reader = new ReaderBook(visitor, tag);
        await reader.expectLive(reader.url(book.id), book.title);

        // Over a refusal (Rules 4, 7): the warning list above the
        // requirements, and no button. Declined before Copyediting, the book
        // gets Rule 7's second sentence too.
        await openTitlePage(screen, declined.id);
        await screen.pressPublish();
        await screen.expectRefusal([DECLINED, NOT_IN_PRODUCTION], {warnings: [ORCID_WARNING]});

        // Control (Rule 4): the second book's window has no warning list
        // (read inside `expectConfirmation`).
        await openTitlePage(screen, plain.id);
        await screen.pressPublish();
        await screen.expectConfirmation();
    });

    test('S21: what the entry page refuses', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s21', testInfo);
        // A path is unique in the press, so the scenario's words carry the tag.
        const firstPath = `first-path-${tag}`;
        const secondPath = `second-path-${tag}`;
        const takenPath = `taken-path-${tag}`;
        const [book] = await Promise.all([
            seed(ompApi, `${tag}a`, {
                ...IN_PRODUCTION, published: true, urlPath: firstPath,
                participants: [{username: 'sectioneditor.ana', role: 'sectionEditor', canChangeMetadata: false}],
            }),
            seed(ompApi, `${tag}b`, {...IN_PRODUCTION, urlPath: takenPath}),
        ]);
        const {page, screen} = await screenAs(asUser, appContext, 'manager.maya');
        await openTitlePage(screen, book.id);
        await screen.addVersion(2);
        await screen.openEntryPage();
        await screen.expectVersion(2);
        /** Reload: the page opens on version 2's entry page again. */
        const reload = async () => {
            await page.reload();
            await screen.expectPageHeading(ENTRY_PAGE);
            await screen.expectVersion(2);
            await expect(screen.entryBox('datePublished')).toBeVisible({timeout: 30_000});
        };

        // A day the calendar does not have (Fields): the message at the box,
        // the notice (it goes by itself, so its wait is armed first), the
        // foot, and "Save" greyed out.
        const notice = expect(toasts(page).filter({hasText: NOT_SAVED})).toBeVisible({timeout: 30_000});
        await Promise.all([notice, screen.saveEntryRefused('datePublished', '2030-02-30', DATE_REFUSED)]);
        await expect(screen.errorSummary()).toContainText('Please correct one error.');
        await expect(
            screen.primaryColumn().getByRole('button', {name: 'Jump to next error', exact: true})
        ).toBeVisible();

        // The box emptied (Fields).
        await screen.saveEntry('datePublished', '');
        await reload();
        await expect(screen.entryBox('datePublished')).toHaveValue('');

        // A path in use, a number, characters a path cannot have (Fields).
        await screen.saveEntryRefused('urlPath', takenPath, PATH_TAKEN);
        await screen.saveEntryRefused('urlPath', '12', PATH_NUMBER);
        await screen.saveEntryRefused('urlPath', 'a b', PATH_CHARACTERS);
        await screen.saveEntryRefused('urlPath', '-lead', PATH_CHARACTERS);

        // The path of the book's other version, and Control (Fields; Actors
        // row 7): both saves go through.
        await screen.saveEntry('urlPath', secondPath);
        await screen.saveEntry('urlPath', firstPath);
        await reload();
        await expect(screen.entryBox('urlPath')).toHaveValue(firstPath, {timeout: 30_000});

        // Without the right to change the publication (Actors row 7).
        const {screen: seriesEditor} = await screenAs(asUser, appContext, 'sectioneditor.ana');
        await seriesEditor.gotoEditorial(book.id);
        await seriesEditor.openEntryPage();
        await seriesEditor.expectVersion(2);
        for (const [name, value] of [['urlPath', 'typed-path'], ['datePublished', '2024-01-01']]) {
            await seriesEditor.entryBox(name).fill(value);
            await expect(seriesEditor.entryBox(name)).toHaveValue(value);
        }
        await expect(seriesEditor.pageSave()).toBeDisabled({timeout: 30_000});
    });
});
