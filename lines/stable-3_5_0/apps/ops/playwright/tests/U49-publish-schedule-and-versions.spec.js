// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U49-publish-schedule-and-versions.spec.js
 *
 * Publish, schedule & versions — the OPS suite of stable-3_5_0, one test per
 * canonical scenario the spec runs on a preprint server, in its own words
 * ("Post", "Unpost", "Posted", "Unposted", the window "Post the preprint"):
 * the common scenarios 1 to 7, 9, 10, 19 and 21, and the server's own 15 and
 * 16. A bullet badged {OJS}, {OMP} or {OJS OMP} inside one of them is not run
 * here. Scenarios 11 to 13 and 20 are a journal's, 14 a press's, 8, 17 and 18
 * both's, so no test stands in.
 * Spec: lines/stable-3_5_0/docs/specs/U49-publish-schedule-and-versions.md
 *
 * Deliberately NOT covered (register IDs; PRINCIPLES M3): A1, A2, A6, A10,
 * A12, A13, A15, A16, A18, OPS1, OPS3, OPS4, OPS5, OPS6. (A19 and OMP1 are
 * the other apps'.)
 *
 * Seeding: scenario endpoints only. Every test has a scratch server of its
 * own (`scratchServer()`) with throwaway accounts, also where the spec's
 * Given names the seeded one: that server's section stores no abstract word
 * limit, so its "Title & Abstract", which every posting passes, does not
 * open on this version; and the mailbox (A8) and the Tasks lists are then the
 * test's alone. Second versions, S15's contributor without an account and
 * every post, unpost and schedule are made on screen. A silence is bounded by
 * a mail or a task the same test causes for the same person afterwards. All
 * tests run in the parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {
    PublicationScreen,
    RELATIONS,
    confirmPost,
    createNewVersion,
    expectVersionHead,
    openNewVersionDialog,
    openPostWindow,
    outdatedNotice,
    postPreprint,
    postWindow,
    preprintDateLine,
    preprintVersionsList,
    pressPreview,
    saveDatePosted,
    saveRelation,
    setEditAssignmentPermission,
    unpostPreprint,
    unschedulePreprint,
} = require('../pages/PublicationPages.js');
const {EditorialDashboardPage} = require('../pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');
const {wizardUrl, expectWizardOpen, completeAndSubmitDraft} = require('../pages/SubmissionWizardPages.js');
const {TasksPanel, toasts} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');

/** The posting date of the preprints posted "before today". */
const POSTED_ON = '2025-03-15';
/** The "Date Posted" that schedules. */
const FUTURE = '2030-01-01';

const ENTRY_PAGE = 'Preprint entry';
/** The author's pages that carry a version (the "Preprint" group without "Discussions"). */
const AUTHOR_VERSION_PAGES = ['Title & Abstract', 'Contributors', 'Metadata', 'References', 'Galleys'];

const ALL_MET = 'All requirements have been met. Are you sure you want to post this?';
const REQUIREMENTS_HEAD = 'The following requirements must be met before this can be posted.';
const DECLINED_LINE = 'A declined submission can not be posted.';
const OWN_PREPRINT_LINE = 'You can not post your own preprint. It must be approved and posted by a moderator.';
const WARNING_HEAD = 'The following issues were found, but will not prevent publishing';
const ORCID_LINE = 'Unauthenticated ORCiDs for contributors detected.';
const LOCKED_LINE = 'This version has been posted and can not be edited.';

const DATE_REFUSED = 'The date must be in the format YYYY-MM-DD, such as 2019-01-01.';
const PATH_TAKEN = 'The URL path has already been used and can not be used again.';
const PATH_NUMBER = 'The URL path can not be a number.';
const PATH_CHARACTERS = 'This may only contain letters, numbers, dashes, underscores and periods.';
const NOT_SAVED =
    'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.';

const NEW_VERSION_TASK = 'A new version of a submission was created';
const NEW_VERSION_MAIL = 'A new version was created';
const ACK_FIRST = 'Preprint Posted Acknowledgement';
const ACK_VERSION = 'New Version Posted Acknowledgement';

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u49${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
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
 * A scratch preprint server at the path `tag`, its section with an abstract
 * word limit, with a manager and an Author (`{tag}mg`, `{tag}au`) and the
 * accounts of `more`.
 */
async function scratchServer(opsApi, tag, more = [], extra = {}) {
    const manager = `${tag}mg`;
    const author = `${tag}au`;
    await opsApi.createContext({
        tag,
        sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}],
        users: [user(manager, 'Mona', 'Manager', ['manager']), user(author, 'Ada', 'Author', ['author']), ...more],
        ...extra,
    });
    return {manager, author};
}

/** A page as a given user, plus the workflow page object for it. */
async function workflowAs(asUser, appContext, username, contextPath) {
    const page = await (await asUser(username)).newPage();
    return {
        page,
        workflow: new WorkflowPage(page, contextPath, {appContext, labels: {publicationGroup: 'Preprint'}}),
        screen: new PublicationScreen(page),
    };
}

/** Open a preprint's workflow on a page of its "Preprint" group. */
async function openPage(workflow, submissionId, label = 'Title & Abstract', {author = false} = {}) {
    await (author ? workflow.gotoAuthor(submissionId) : workflow.gotoEditorial(submissionId));
    await workflow.selectPage(label);
}

/** "Date Posted" on the open "Preprint entry" page. */
function datePosted(screen) {
    return screen.input('issueEntry', 'datePublished');
}

/** Today as YYYY-MM-DD, in the runner's zone and in UTC (the server stamps in its own). */
function todayCandidates() {
    const d = new Date();
    const local = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    return [...new Set([local, d.toISOString().slice(0, 10)])];
}

/** The open "Preprint entry" page's stamped date, which is today's. */
async function readStampedToday(screen) {
    await expect(datePosted(screen)).toHaveValue(/^\d{4}-\d{2}-\d{2}$/, {timeout: 30_000});
    const stamped = await datePosted(screen).inputValue();
    expect(todayCandidates()).toContain(stamped);
    return stamped;
}

/** The reader page of a preprint, `{server address}/preprint/view/{number}`. */
function readerUrl(contextPath, submissionId, version = null) {
    const base = `/index.php/${contextPath}/preprint/view/${submissionId}`;
    return version === null ? base : `${base}/version/${version}`;
}

/** The address opens the reader page of the preprint titled exactly `title`. */
async function expectReaderPage(page, url, title) {
    const response = await page.goto(url);
    expect(response?.status(), url).toBe(200);
    await expect(page.getByRole('heading', {level: 1, name: title, exact: true})).toBeVisible({timeout: 30_000});
}

/** The address answers the plain "404 Not Found" page. */
async function expectNotFound(page, url) {
    const response = await page.goto(url);
    expect(response?.status(), url).toBe(404);
    await expect(page.locator('body')).toHaveText(/^\s*404 Not Found\s*$/);
}

/** The open workflow's Activity Log holds each sentence `count` times. */
async function expectLogged(workflow, sentences, count = 1) {
    await workflow.openActivityLog();
    for (const sentence of [sentences].flat()) {
        await expect(workflow.activityLogRow(sentence), sentence).toHaveCount(count, {timeout: 30_000});
    }
    await workflow.closeActivityLog();
}

/** Open a fresh dashboard page and its Tasks window. */
async function openTasks(page, contextPath, dashboard = 'mySubmissions') {
    await page.goto(`/index.php/${contextPath}/dashboard/${dashboard}`);
    const tasks = new TasksPanel(page);
    await tasks.open();
    return tasks;
}

/** The open post window's visible text holds the parts, in this order and with nothing between them. */
async function expectWindowReads(window, ...parts) {
    const pattern = parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*');
    await expect(window.locator('.pkpWorkflow__publishModal')).toHaveText(new RegExp(pattern), {
        timeout: 30_000,
        useInnerText: true,
    });
}

/** The open post window lets the preprint be posted: its text and its "Post". */
async function expectWindowConfirms(window) {
    await expectWindowReads(window, ALL_MET);
    await expect(window.getByText(REQUIREMENTS_HEAD)).toHaveCount(0);
    await expect(window.getByRole('button', {name: 'Post', exact: true})).toBeVisible();
}

test.describe('Publish, schedule & versions (U49)', () => {
    test('S1: post a preprint and see it live', {tag: '@smoke'}, async ({asUser, opsApi, appContext, page: visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {manager, author} = await scratchServer(opsApi, tag);
        const title = `Preprint ${tag}`;
        const {submissionId} = await opsApi.createSubmission({tag: `${tag}s`, context: tag, submitter: author, title});

        // Control (Rule 8): before the post, signed out, the address is not
        // there.
        await expectNotFound(visitor, readerUrl(tag, submissionId));

        // The Publication area (Rule 1).
        const {page, workflow, screen} = await workflowAs(asUser, appContext, manager, tag);
        await openPage(workflow, submissionId);
        await workflow.expectPublicationStatus('Unposted');

        // The confirmation window (Rules 2, 4): "Post" opens it directly.
        const window = await openPostWindow(page);
        await expectWindowConfirms(window);

        // Posted (Rules 4, 8): with no page reload (a mark set on the page
        // is still there), the head reads "Posted", "Unpost" and "Create New
        // Version" stand in place of "Post", and the reader page is live.
        await page.evaluate(() => document.body.setAttribute('data-e2e-same-page', 'yes'));
        await confirmPost(page);
        await workflow.expectPublicationStatus('Posted');
        await workflow.expectPublishingControls(['Unpost', 'Create New Version']);
        await expect(page.locator('body')).toHaveAttribute('data-e2e-same-page', 'yes');
        await expectReaderPage(visitor, readerUrl(tag, submissionId), title);

        // The entry page (Rule 8): "Date Posted" reads today's date.
        await workflow.selectPage(ENTRY_PAGE);
        await expect(screen.fieldWrapper('issueEntry', 'datePublished')).toContainText('Date Posted');
        await readStampedToday(screen);

        // The Activity Log (Side effects).
        await expectLogged(workflow, 'The submission was posted.');
    });

    test('S2: a declined preprint cannot be posted', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const {manager, author} = await scratchServer(opsApi, tag);
        const [declined, control] = await Promise.all([
            opsApi.createSubmission({
                tag: `${tag}s`, context: tag, submitter: author, title: `Declined ${tag}`, decisions: ['decline'],
            }),
            opsApi.createSubmission({tag: `${tag}c`, context: tag, submitter: author, title: `Active ${tag}`}),
        ]);

        // The window (Rules 4, 7): "Post" opens it directly, with the one
        // requirement and no confirm button.
        const {page, workflow} = await workflowAs(asUser, appContext, manager, tag);
        await openPage(workflow, declined.submissionId);
        await workflow.expectPublicationStatus('Unposted');
        const refused = await openPostWindow(page);
        await expectWindowReads(refused, REQUIREMENTS_HEAD, DECLINED_LINE);
        await workflow.expectPublishRefused([DECLINED_LINE]);

        // Close (Rule 1): neither posted nor scheduled.
        await workflow.closePublishWindow();
        await workflow.expectPublicationStatus('Unposted');
        await workflow.expectPublishingControls(['Preview', 'Post']);

        // Control (Rule 4): the undeclined preprint's window, opened the
        // same way, has its all-met text and its button.
        await openPage(workflow, control.submissionId);
        await expectWindowConfirms(await openPostWindow(page));
    });

    test('S3: unpost a preprint, and the earlier of two posted versions', async ({asUser, opsApi, appContext, page: visitor, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {manager, author} = await scratchServer(opsApi, tag);
        const title = `First ${tag}`;
        const secondTitle = `Second ${tag}`;
        const [first, second] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}a`, context: tag, submitter: author, title, published: true}),
            opsApi.createSubmission({
                tag: `${tag}b`, context: tag, submitter: author, title: secondTitle,
                published: true, datePublished: POSTED_ON,
            }),
        ]);

        // Control (Rule 8): the first preprint's reader page is live.
        await expectReaderPage(visitor, readerUrl(tag, first.submissionId), title);

        // "Unpost" (Rules 9, 9a): the red dialog with its question, its
        // button and "Cancel" (read inside `unpostPreprint`); then the head
        // reads "Unposted" and the reader page is gone.
        const {page, workflow} = await workflowAs(asUser, appContext, manager, tag);
        await openPage(workflow, first.submissionId);
        await workflow.expectPublicationStatus('Posted');
        await workflow.expectPublishingControls(['Unpost', 'Create New Version']);
        await unpostPreprint(page);
        await workflow.expectPublicationStatus('Unposted');
        await expectNotFound(visitor, readerUrl(tag, first.submissionId));

        // The Activity Log (Side effects).
        await expectLogged(workflow, 'The submission was unposted.');

        // The second preprint's version 2, made and retitled on screen (its
        // Given), so that the reader page tells the versions apart.
        await openPage(workflow, second.submissionId);
        await createNewVersion(page);
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectVersion(2);

        // The Author's side (Side effects): the new version's email is the
        // first and only one the Author has, and its task the only one, so
        // the unpost sent and filed nothing.
        await pkpMail.find({to: mailOf(author), subject: NEW_VERSION_MAIL, contains: secondTitle, timeoutMs: 30_000});
        expect(await pkpMail.count({to: mailOf(author)})).toBe(1);
        const authorPage = await (await asUser(author)).newPage();
        const tasks = await openTasks(authorPage, tag);
        await expect(tasks.row(secondTitle)).toHaveCount(1, {timeout: 30_000});
        await expect(tasks.row(secondTitle)).toContainText(NEW_VERSION_TASK);
        await expect(tasks.row(title)).toHaveCount(0);

        await workflow.saveTitle(`${secondTitle} v2`);
        await postPreprint(page);

        // Control (Rule 11a): both versions stand under "Versions".
        await expectReaderPage(visitor, readerUrl(tag, second.submissionId), `${secondTitle} v2`);
        await expect(preprintVersionsList(visitor).getByRole('listitem')).toHaveText([
            /^\s*\d{4}-\d{2}-\d{2} \(2\)\s*$/,
            `${POSTED_ON} (1)`,
        ]);

        // The earlier of two posted versions (Rule 9a): version 1, chosen in
        // "All Versions", is set back alone.
        await workflow.chooseVersion(1);
        await workflow.expectPublicationStatus('Posted');
        await unpostPreprint(page);
        await workflow.expectVersion(1);
        await workflow.expectPublicationStatus('Unpublished');
        await workflow.expectPublishingControls(['Preview', 'Post']);
        await workflow.chooseVersion(2);
        await workflow.expectPublicationStatus('Posted');
        await expectReaderPage(visitor, readerUrl(tag, second.submissionId), `${secondTitle} v2`);
        await expectVersionHead(visitor, 2);
        await expect(preprintDateLine(visitor)).toBeVisible();
        await expect(preprintVersionsList(visitor)).toHaveCount(0);
    });

    test('S4: create a new version', async ({asUser, opsApi, appContext, page: visitor, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const moderator = `${tag}md`;
        const reader = `${tag}rd`;
        const {manager, author} = await scratchServer(opsApi, tag, [
            user(moderator, 'Mia', 'Moderator', ['sectionEditor']),
            user(reader, 'Rosa', 'Reader', ['reader']),
        ]);
        const title = `Preprint ${tag}`;
        const revised = `${title} (revised)`;
        const [{submissionId}, second] = await Promise.all([
            opsApi.createSubmission({
                tag: `${tag}a`, context: tag, submitter: author, title,
                published: true, datePublished: POSTED_ON,
                participants: [{username: moderator, role: 'sectionEditor'}],
            }),
            opsApi.createSubmission({
                tag: `${tag}b`, context: tag, submitter: author, title: `Second ${tag}`, published: true,
            }),
        ]);

        // Control (Actors row 8; Rule 11a): "All Versions" lists the one
        // posted version.
        const {page, workflow, screen} = await workflowAs(asUser, appContext, manager, tag);
        await openPage(workflow, submissionId);
        await workflow.expectAllVersions([`Version 1: ${POSTED_ON}`]);

        // "Create New Version" (Rules 11, 11c): the question with "Yes" and
        // "No", and no box or list to fill or choose from.
        const asked = await openNewVersionDialog(page);
        await expect(asked.getByRole('button', {name: 'Yes', exact: true})).toBeVisible();
        await expect(asked.getByRole('button', {name: 'No', exact: true})).toBeVisible();
        await expect(asked.locator('input, select, textarea, iframe')).toHaveCount(0);

        // "No" (Rule 11).
        await asked.getByRole('button', {name: 'No', exact: true}).click();
        await expect(asked).toHaveCount(0, {timeout: 30_000});
        await workflow.expectAllVersions([`Version 1: ${POSTED_ON}`]);

        // "Yes" (Rules 11, 11a): the new version's "Title & Abstract" with
        // the copied title, both versions listed, "Date Posted" empty.
        const draft = await createNewVersion(page);
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectPublicationStatus('Unpublished');
        await workflow.expectVersion(2);
        await expect(screen.richTextBody('titleAbstract', 'title', 'en')).toHaveText(title, {timeout: 30_000});
        await workflow.expectAllVersions([`Version 1: ${POSTED_ON}`, 'Version 2: Unpublished']);
        await workflow.selectPage(ENTRY_PAGE);
        await workflow.expectVersion(2);
        await expect(datePosted(screen)).toBeVisible({timeout: 30_000});
        await expect(datePosted(screen)).toHaveValue('');

        // The reader page (Rules 11, 11a): with the draft retitled, readers
        // get the old version and no "Versions" list. Its date line is A6's.
        await workflow.selectPage('Title & Abstract');
        await workflow.saveTitle(revised);
        const readerPage = await (await asUser(reader)).newPage();
        await expectReaderPage(readerPage, readerUrl(tag, submissionId), title);
        await expect(preprintDateLine(readerPage)).toBeVisible();
        await expect(preprintVersionsList(readerPage)).toHaveCount(0);

        // The draft by address (Rule 11; Actors row 4): "Preview" opens the
        // reader page's address with the draft's internal number; signed out
        // it is not there.
        const draftUrl = new URL(await pressPreview(page)).pathname;
        expect(draftUrl).toBe(readerUrl(tag, submissionId, draft.id));
        await expect(page.getByRole('heading', {level: 1, name: revised, exact: true})).toBeVisible({timeout: 30_000});
        await expectNotFound(visitor, draftUrl);

        // Letters after the number (Rule 11): it opens the draft.
        await expectReaderPage(page, `${draftUrl}abc`, revised);

        // A version address naming no version (Rule 11).
        await expectNotFound(readerPage, readerUrl(tag, submissionId, 999999));
        await expectNotFound(readerPage, readerUrl(tag, submissionId, 'abc'));
        await expectNotFound(readerPage, readerUrl(tag, second.submissionId, draft.id));

        // The emails and notices (Side effects): the Author and the assigned
        // Moderator get the email, from the server's principal contact, and
        // the task; the manager, on the preprint without an assignment, gets
        // neither.
        const versionMail = {subject: NEW_VERSION_MAIL, contains: title};
        const moderatorMail = await pkpMail.find({to: mailOf(moderator), ...versionMail, timeoutMs: 30_000});
        const authorMail = await pkpMail.find({to: mailOf(author), ...versionMail, timeoutMs: 30_000});
        for (const mail of [moderatorMail, authorMail]) {
            expect(mail.Subject).toBe(`A new version was created for "${title}"`);
            expect(mail.From.Address).toBe('admin@mail.test');
        }
        await pkpMail.expectNone({
            to: mailOf(manager), subject: NEW_VERSION_MAIL, afterControl: {to: mailOf(moderator), ...versionMail},
        });
        const moderatorAs = await workflowAs(asUser, appContext, moderator, tag);
        const authorAs = await workflowAs(asUser, appContext, author, tag);
        const moderatorTasks = await openTasks(moderatorAs.page, tag, 'editorial');
        await expect(moderatorTasks.row(NEW_VERSION_TASK)).toHaveCount(1, {timeout: 30_000});
        const authorTasks = await openTasks(authorAs.page, tag);
        const authorTask = authorTasks.row(NEW_VERSION_TASK);
        await expect(authorTask).toHaveCount(1, {timeout: 30_000});
        await expect(authorTask).toContainText(title);
        const managerTasks = await openTasks(page, tag, 'editorial');
        await expect(managerTasks.row(NEW_VERSION_TASK)).toHaveCount(0);

        // Where they lead (Side effects): the Moderator's email link and the
        // Author's task both open the preprint on the new version.
        const {HTML: body} = await pkpMail.fullMessage(moderatorMail.ID);
        const link = /href=["']([^"']*\/dashboard\/editorial\?workflowSubmissionId=\d+)["']/.exec(body)?.[1];
        expect(link, 'the email\'s link to the dashboard').toBeTruthy();
        await moderatorAs.page.goto(/** @type {string} */ (link));
        await authorTask.getByRole('link').first().click();
        for (const {workflow: landed} of [moderatorAs, authorAs]) {
            await landed.expectOpen(submissionId);
            await landed.expectPageHeading('Title & Abstract');
            await landed.expectVersion(2);
            await landed.expectPublicationStatus('Unpublished');
        }

        // The Activity Log (Side effects).
        await openPage(workflow, submissionId);
        await expectLogged(workflow, 'A new version was created.');
    });

    test('S5: post the new version', async ({asUser, opsApi, appContext, page: visitor, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {manager, author} = await scratchServer(opsApi, tag);
        const title = `Preprint ${tag}`;
        const revised = `${title} (revised)`;
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}s`, context: tag, submitter: author, title, published: true, datePublished: POSTED_ON,
        });
        const {page, workflow, screen} = await workflowAs(asUser, appContext, manager, tag);
        await openPage(workflow, submissionId);
        await createNewVersion(page);
        await workflow.expectVersion(2);
        await workflow.saveTitle(revised);

        // Control (Rules 11, 11a): the reader page before the post.
        await expectReaderPage(visitor, readerUrl(tag, submissionId), title);
        await expect(preprintDateLine(visitor)).toBeVisible();
        await expect(preprintVersionsList(visitor)).toHaveCount(0);

        // Nowhere to say what changed (Rule 13): version 2's entry page has
        // these boxes and no other.
        await workflow.selectPage(ENTRY_PAGE);
        await workflow.expectVersion(2);
        await screen.expectFieldLabels(['Section', 'Cover Image', 'URL Path', 'Date Posted']);

        // Post (Rules 4, 8; Actors row 5): the window opens directly; "Create
        // New Version" is on version 2 and not on version 1.
        await expectWindowConfirms(await openPostWindow(page));
        await confirmPost(page);
        await workflow.expectPublicationStatus('Posted');
        await workflow.expectPublishingControls(['Unpost', 'Create New Version']);
        await workflow.selectPage('Title & Abstract');
        await workflow.selectPage(ENTRY_PAGE);
        const today = await readStampedToday(screen);
        await workflow.chooseVersion(1);
        await workflow.expectPublicationStatus('Posted');
        await workflow.expectPublishingControls(['Unpost']);

        // The reader page (Rules 11, 11a, 13).
        await expectReaderPage(visitor, readerUrl(tag, submissionId), revised);
        await expectVersionHead(visitor, 2);
        await expect(preprintDateLine(visitor)).toContainText(`${POSTED_ON} — Updated on ${today}`);
        const versions = preprintVersionsList(visitor).getByRole('listitem');
        await expect(versions).toHaveText([`${today} (2)`, `${POSTED_ON} (1)`]);

        // The older version's page (Rule 13).
        await expect(outdatedNotice(visitor)).toHaveCount(0);
        await versions.getByRole('link', {name: `${POSTED_ON} (1)`}).click();
        await expect(outdatedNotice(visitor)).toHaveText(
            `This is an outdated version published on ${POSTED_ON}. Read the most recent version.`,
            {timeout: 30_000}
        );
        await expect(visitor.getByRole('heading', {level: 1, name: title, exact: true})).toBeVisible();
        await expect(preprintDateLine(visitor)).toContainText(POSTED_ON);
        await expect(preprintDateLine(visitor)).not.toContainText('Updated on');

        // The Activity Log (Side effects).
        await expectLogged(workflow, 'A new version was posted.');

        // The Author's side (Side effects).
        await pkpMail.find({to: mailOf(author), subject: ACK_VERSION, timeoutMs: 30_000});

        // Unpost the new version (Rules 9, 9a, 11a; Side effects).
        await workflow.chooseVersion(2);
        await unpostPreprint(page);
        await workflow.expectVersion(2);
        await workflow.expectPublicationStatus('Unpublished');
        await expectReaderPage(visitor, readerUrl(tag, submissionId), title);
        await expect(preprintDateLine(visitor)).toBeVisible();
        await expect(preprintVersionsList(visitor)).toHaveCount(0);
        await expectLogged(workflow, 'This version was unposted and is no longer publicly available.');
    });

    test('S6: versions count 1, 2, 3', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const {manager, author} = await scratchServer(opsApi, tag);
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}s`, context: tag, submitter: author, title: `Preprint ${tag}`,
            published: true, datePublished: POSTED_ON,
        });
        const v1 = `Version 1: ${POSTED_ON}`;

        // Control (Actors rows 5, 8): one posted version, which offers the
        // button.
        const {page, workflow, screen} = await workflowAs(asUser, appContext, manager, tag);
        await openPage(workflow, submissionId);
        await workflow.expectAllVersions([v1]);
        await workflow.expectPublishingControls(['Unpost', 'Create New Version']);

        // Version 2 (Rules 11, 11a, 12).
        await createNewVersion(page);
        await workflow.expectVersion(2);
        await workflow.expectAllVersions([v1, 'Version 2: Unpublished']);
        await postPreprint(page);
        await workflow.selectPage(ENTRY_PAGE);
        const v2 = `Version 2: ${await readStampedToday(screen)}`;
        await workflow.expectAllVersions([v1, v2]);

        // Version 3 (Rules 11a, 12).
        await createNewVersion(page);
        await workflow.expectVersion(3);
        await workflow.expectAllVersions([v1, v2, 'Version 3: Unpublished']);

        // No further version while one waits (Rule 12; Actors row 5).
        await workflow.expectPublishingControls(['Preview', 'Post']);
        for (const number of [2, 1]) {
            await workflow.chooseVersion(number);
            await workflow.expectPublicationStatus('Posted');
            await workflow.expectPublishingControls(['Unpost']);
        }

        // An earlier number kept (Rules 9, 12).
        await workflow.chooseVersion(2);
        await unpostPreprint(page);
        await workflow.expectAllVersions([v1, 'Version 2: Unpublished', 'Version 3: Unpublished']);
    });

    test('S7: the version list and the author\'s view', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const {manager, author} = await scratchServer(opsApi, tag);
        const title = `Preprint ${tag}`;
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}s`, context: tag, submitter: author, title, datePublished: POSTED_ON,
        });
        // Given: version 1 posted on screen, which is what takes the Author's
        // permission away (Rule 8a; a seeded `published: true` leaves it), and
        // version 2 made after it.
        const managerAs = await workflowAs(asUser, appContext, manager, tag);
        await openPage(managerAs.workflow, submissionId);
        await postPreprint(managerAs.page);
        await createNewVersion(managerAs.page);
        await managerAs.workflow.expectVersion(2);

        // The tracking view (Actors row 8; Rules 1, 11a), from My
        // Submissions, and the controls (Actors): on every page of each
        // version the three readouts, and no publishing control.
        const {page, workflow, screen} = await workflowAs(asUser, appContext, author, tag);
        const mySubmissions = new MySubmissionsPage(page, tag);
        await mySubmissions.goto();
        await mySubmissions.openView('Published');
        await workflow.openFromRow(await mySubmissions.findRowByTag(tag), submissionId);
        await workflow.selectPage('Title & Abstract');
        await workflow.expectAllVersions([`Version 1: ${POSTED_ON}`, 'Version 2: Unpublished']);
        for (const [version, state] of [[2, 'Unpublished'], [1, 'Posted']]) {
            await workflow.chooseVersion(version);
            for (const label of AUTHOR_VERSION_PAGES) {
                await workflow.selectPage(label);
                await workflow.expectPublicationStatus(String(state));
                await workflow.expectVersion(version);
                await expect(workflow.allVersionsButton()).toBeVisible();
                await expect(workflow.controlsRight()).toHaveCount(0);
            }
        }
        await expect(page.getByRole('button', {name: /^(Post|Post the preprint|Unpost|Create New Version)$/})).toHaveCount(0);

        // Control (Actors rows 1, 3): the manager on the same two versions.
        await managerAs.workflow.expectPublishingControls(['Preview', 'Post']);
        await managerAs.workflow.chooseVersion(1);
        await managerAs.workflow.expectPublishingControls(['Unpost']);

        // The posted version (Rule 8a): the sentence, and "Save" greyed out.
        await workflow.selectPage('Title & Abstract');
        await workflow.expectVersion(1);
        await expect(page.getByText(LOCKED_LINE, {exact: true})).toBeVisible({timeout: 30_000});
        await expect(screen.saveButton()).toBeDisabled({timeout: 30_000});

        // The later version (Rule 8a).
        await workflow.chooseVersion(2);
        await expect(screen.saveButton()).toBeDisabled({timeout: 30_000});

        // After "Unpost" (Rule 8a).
        await unpostPreprint(managerAs.page);
        await openPage(workflow, submissionId, 'Title & Abstract', {author: true});
        await workflow.expectVersion(2);
        await workflow.expectPublicationStatus('Unposted');
        await expect(screen.saveButton()).toBeDisabled({timeout: 30_000});

        // The permission given back (Rule 8a): the Author's title is saved,
        // and still there after a reload.
        await managerAs.workflow.selectStage('Production');
        await setEditAssignmentPermission(managerAs.page, 'Ada Author', true);
        await openPage(workflow, submissionId, 'Title & Abstract', {author: true});
        await workflow.expectVersion(2);
        await expect(screen.saveButton()).toBeEnabled({timeout: 30_000});
        await workflow.saveTitle(`${title} (mine)`);
        await page.reload();
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectVersion(2);
        await expect(screen.richTextBody('titleAbstract', 'title', 'en')).toHaveText(`${title} (mine)`, {timeout: 30_000});
    });

    test('S9: unschedule a future-dated preprint', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const {manager, author} = await scratchServer(opsApi, tag);
        const [{submissionId}, posted] = await Promise.all([
            opsApi.createSubmission({
                tag: `${tag}a`, context: tag, submitter: author, title: `Preprint ${tag}`, datePublished: FUTURE,
            }),
            opsApi.createSubmission({
                tag: `${tag}b`, context: tag, submitter: author, title: `Posted ${tag}`, published: true,
            }),
        ]);

        // Given: scheduled, as in scenario 15.
        const {page, workflow} = await workflowAs(asUser, appContext, manager, tag);
        await openPage(workflow, submissionId);
        await postPreprint(page, {after: 'Unschedule'});
        await workflow.expectPublicationStatus('Scheduled');

        // "Unschedule" (Rule 9; Actors rows 2, 4): the two buttons, the red
        // dialog (read inside `unschedulePreprint`), and back to "Unposted".
        await workflow.expectPublishingControls(['Preview', 'Unschedule']);
        await unschedulePreprint(page);
        await workflow.expectPublicationStatus('Unposted');

        // The Activity Log (Side effects).
        await expectLogged(workflow, 'The submission was unposted.');

        // Control (Rule 9): on a posted version the same place has "Unpost".
        await openPage(workflow, posted.submissionId);
        await workflow.expectPublicationStatus('Posted');
        await workflow.expectPublishingControls(['Unpost', 'Create New Version']);
    });

    test('S10: repost with what was kept', async ({asUser, opsApi, appContext, page: visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const {manager, author} = await scratchServer(opsApi, tag);
        const title = `Preprint ${tag}`;
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}s`, context: tag, submitter: author, title, published: true, datePublished: POSTED_ON,
        });

        // "Unpost" (Rule 9).
        const {page, workflow, screen} = await workflowAs(asUser, appContext, manager, tag);
        await openPage(workflow, submissionId);
        await unpostPreprint(page);
        await workflow.expectPublicationStatus('Unposted');
        await expectNotFound(visitor, readerUrl(tag, submissionId));

        // The entry page (Rule 9): the date is kept.
        await workflow.selectPage(ENTRY_PAGE);
        await expect(datePosted(screen)).toHaveValue(POSTED_ON, {timeout: 30_000});

        // A date in another form (Fields): refused, and the kept date stands.
        await screen.saveRefused('issueEntry', 'datePublished', '2030/01/01', DATE_REFUSED);
        await workflow.selectPage('Title & Abstract');
        await workflow.selectPage(ENTRY_PAGE);
        await expect(datePosted(screen)).toHaveValue(POSTED_ON, {timeout: 30_000});

        // "Post" again (Rules 3, 10): the window directly, live at once with
        // the original date.
        await expectWindowConfirms(await openPostWindow(page));
        await confirmPost(page);
        await workflow.expectPublicationStatus('Posted');
        await expectReaderPage(visitor, readerUrl(tag, submissionId), title);
        await expect(preprintDateLine(visitor)).toContainText(POSTED_ON);
        await workflow.selectPage('Title & Abstract');
        await workflow.selectPage(ENTRY_PAGE);
        await expect(datePosted(screen)).toHaveValue(POSTED_ON, {timeout: 30_000});
    });

    test('S15: post the preprint', async ({asUser, opsApi, appContext, page: visitor, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(300_000);
        const tag = makeTag('s15', testInfo);
        const quietTag = `${tag}q`;
        const secondAuthor = `${tag}bu`;
        const noAccount = mailOf(`${tag}nc`);
        const [{manager, author}, quiet] = await Promise.all([
            scratchServer(opsApi, tag, [user(secondAuthor, 'Bea', 'Second', ['author'])]),
            scratchServer(opsApi, quietTag, [], {postedAcknowledgement: false}),
        ]);
        const title = `First ${tag}a`;
        const datedTitle = `Dated ${tag}b`;
        const quietTitle = `Quiet ${tag}c`;
        const [first, dated, silent] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}a`, context: tag, submitter: author, title}),
            opsApi.createSubmission({
                tag: `${tag}b`, context: tag, submitter: secondAuthor, title: datedTitle, datePublished: FUTURE,
            }),
            opsApi.createSubmission({tag: `${tag}c`, context: quietTag, submitter: quiet.author, title: quietTitle}),
        ]);
        const acks = (to) => pkpMail.count({to, subject: ACK_FIRST});

        // Given: a contributor without an account on the first preprint.
        const {page, workflow, screen} = await workflowAs(asUser, appContext, manager, tag);
        await workflow.gotoEditorial(first.submissionId);
        await workflow.addContributor({givenName: 'Nora', familyName: 'Noaccount', email: noAccount});
        await workflow.selectPage('Title & Abstract');

        // The "Related Publication" line (Rule 4): it ends the window, and
        // follows what "Relations" says.
        await expectWindowReads(await openPostWindow(page), 'Related Publication', 'This preprint has not been published elsewhere.');
        await workflow.closePublishWindow();
        await saveRelation(page, RELATIONS.published, {doi: ''});
        await expectWindowReads(
            await openPostWindow(page),
            'Related Publication',
            'This preprint has been published, but no DOI is available yet.'
        );
        await workflow.closePublishWindow();
        await saveRelation(page, RELATIONS.published, {doi: 'https://doi.org/10.1234/example'});

        // "Post" (Rules 4, 8): the third line, its link, the all-met text.
        const window = await openPostWindow(page);
        await expectWindowReads(window, ALL_MET, 'Related Publication', 'This preprint has been published.');
        await expect(window.getByRole('link', {name: 'published', exact: true})).toHaveAttribute(
            'href',
            'https://doi.org/10.1234/example'
        );
        await expectWindowConfirms(window);
        await confirmPost(page);
        await workflow.expectPublicationStatus('Posted');
        await expectReaderPage(visitor, readerUrl(tag, first.submissionId), title);

        // The acknowledgement (Side effects).
        await pkpMail.find({to: mailOf(author), subject: ACK_FIRST, timeoutMs: 30_000});
        await pkpMail.find({to: noAccount, subject: ACK_FIRST, timeoutMs: 30_000});

        // The future-date leg (Rule 6): the window still asks to post; the
        // preprint is scheduled and not public; its Author is written to all
        // the same.
        await openPage(workflow, dated.submissionId, ENTRY_PAGE);
        await expect(datePosted(screen)).toHaveValue(FUTURE, {timeout: 30_000});
        await expectWindowConfirms(await openPostWindow(page));
        await confirmPost(page, {after: 'Unschedule'});
        await workflow.expectPublicationStatus('Scheduled');
        await expectNotFound(visitor, readerUrl(tag, dated.submissionId));
        await pkpMail.find({to: mailOf(secondAuthor), subject: ACK_FIRST, timeoutMs: 30_000});
        expect(await acks(mailOf(secondAuthor))).toBe(1);

        // The date moved, and "Post" again (Rules 6, 6a, 9; Side effects).
        await saveDatePosted(screen, todayCandidates()[0]);
        await workflow.expectPublicationStatus('Scheduled');
        await workflow.expectPublishingControls(['Preview', 'Unschedule']);
        await unschedulePreprint(page);
        await workflow.expectPublicationStatus('Unposted');
        await postPreprint(page);
        await workflow.expectPublicationStatus('Posted');
        await expectReaderPage(visitor, readerUrl(tag, dated.submissionId), datedTitle);
        await expect.poll(() => acks(mailOf(secondAuthor)), {timeout: 30_000}).toBe(2);

        // A new version scheduled beside a posted one (Rule 8).
        await openPage(workflow, first.submissionId, ENTRY_PAGE);
        const v1 = `Version 1: ${await readStampedToday(screen)}`;
        await createNewVersion(page);
        await workflow.expectVersion(2);
        await workflow.saveTitle(`${title} v2`);
        await workflow.selectPage(ENTRY_PAGE);
        await workflow.expectVersion(2);
        await saveDatePosted(screen, FUTURE);
        await postPreprint(page, {after: 'Unschedule'});
        await workflow.expectPublicationStatus('Scheduled');
        await workflow.expectAllVersions([v1, 'Version 2: Scheduled']);
        await expectReaderPage(visitor, readerUrl(tag, first.submissionId), title);
        await expectVersionHead(visitor, 1);
        const dashboard = new EditorialDashboardPage(page, tag);
        await dashboard.gotoView('published');
        await dashboard.findRowByTag(`${tag}a`);
        const authorPage = await (await asUser(author)).newPage();
        const mySubmissions = new MySubmissionsPage(authorPage, tag);
        await mySubmissions.goto();
        await mySubmissions.openView('Published');
        await mySubmissions.findRowByTag(`${tag}a`);

        // "Do not send an email." (Settings): the second server's post sends
        // nothing. Its Author's first email is the one a new version made
        // afterwards brings.
        const quietAs = await workflowAs(asUser, appContext, quiet.manager, quietTag);
        await openPage(quietAs.workflow, silent.submissionId);
        await postPreprint(quietAs.page);
        await quietAs.workflow.expectPublicationStatus('Posted');
        await createNewVersion(quietAs.page);
        await pkpMail.find({to: mailOf(quiet.author), subject: NEW_VERSION_MAIL, timeoutMs: 30_000});
        expect(await pkpMail.count({to: mailOf(quiet.author)})).toBe(1);
    });

    test('S16: the author cannot post', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s16', testInfo);
        const own = `${tag}ow`;
        const {manager, author} = await scratchServer(opsApi, tag, [
            user(own, 'Omar', 'Owner', ['manager', 'author']),
        ]);
        const [{submissionId}, ownPreprint] = await Promise.all([
            opsApi.createSubmission({
                tag: `${tag}a`, context: tag, submitter: author, title: `Preprint ${tag}`, submitted: false,
            }),
            opsApi.createSubmission({
                tag: `${tag}b`, context: tag, submitter: own, title: `Own ${tag}`,
                participants: [{username: own, role: 'manager'}],
            }),
        ]);

        // The page after the submission (Actors): a draft finished through
        // the wizard's steps, its file among them.
        const {page, workflow} = await workflowAs(asUser, appContext, author, tag);
        await page.goto(wizardUrl(tag, submissionId));
        await expectWizardOpen(page);
        await completeAndSubmitDraft(page, {galley: true});
        await expect(
            page.getByText(
                'Once the moderator has reviewed your submission, they will post your preprint or contact you.'
            )
        ).toBeVisible({timeout: 30_000});

        // The workflow view (Actors): from My Submissions, no "Post".
        const mySubmissions = new MySubmissionsPage(page, tag);
        await mySubmissions.goto();
        await workflow.openFromRow(await mySubmissions.findRowByTag(tag), submissionId);
        await workflow.selectPage('Title & Abstract');
        await workflow.expectPublicationStatus('Unposted');
        await expect(workflow.controlsRight()).toHaveCount(0);
        await expect(page.getByRole('button', {name: /^(Post|Post the preprint)$/})).toHaveCount(0);

        // A manager's own preprint (Actors row 1; Rules 4, 7).
        const ownAs = await workflowAs(asUser, appContext, own, tag);
        await openPage(ownAs.workflow, ownPreprint.submissionId);
        await expectWindowReads(await openPostWindow(ownAs.page), REQUIREMENTS_HEAD, OWN_PREPRINT_LINE);
        await ownAs.workflow.expectPublishRefused([OWN_PREPRINT_LINE]);

        // Control (Actors row 1; Rule 4): the manager on the Author's
        // preprint.
        const managerAs = await workflowAs(asUser, appContext, manager, tag);
        await openPage(managerAs.workflow, submissionId);
        await managerAs.workflow.expectPublishingControls(['Preview', 'Post']);
        await expectWindowConfirms(await openPostWindow(managerAs.page));
    });

    test('S19: an unauthenticated ORCID iD warns, and the post goes through', async ({asUser, opsApi, appContext, page: visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('s19', testInfo);
        const {manager, author} = await scratchServer(opsApi, tag, [], {orcid: {enabled: true}});
        const title = `Orcid ${tag}`;
        const unauthenticated = {orcid: '0000-0002-1825-0097', orcidIsVerified: false};
        const [{submissionId}, plain, declined] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}a`, context: tag, submitter: author, title, author: unauthenticated}),
            opsApi.createSubmission({tag: `${tag}b`, context: tag, submitter: author, title: `Plain ${tag}`}),
            opsApi.createSubmission({
                tag: `${tag}c`, context: tag, submitter: author, title: `Declined ${tag}`,
                author: unauthenticated, decisions: ['decline'],
            }),
        ]);

        // The warning (Rule 4): the list, and under it the all-met text and
        // the button.
        const {page, workflow} = await workflowAs(asUser, appContext, manager, tag);
        await openPage(workflow, submissionId);
        const window = await openPostWindow(page);
        await expectWindowReads(window, WARNING_HEAD, ORCID_LINE, ALL_MET);
        await expectWindowConfirms(window);

        // Posted (Rule 4): nothing repeats the warning, and the page is live.
        await confirmPost(page);
        await workflow.expectPublicationStatus('Posted');
        await workflow.expectPublishingControls(['Unpost', 'Create New Version']);
        await expect(page.getByText(ORCID_LINE)).toHaveCount(0);
        await expect(page.getByText(WARNING_HEAD)).toHaveCount(0);
        await expectReaderPage(visitor, readerUrl(tag, submissionId), title);

        // Over a refusal (Rules 4, 7): the warning list above the
        // requirement, and no button.
        await openPage(workflow, declined.submissionId);
        await expectWindowReads(await openPostWindow(page), WARNING_HEAD, ORCID_LINE, REQUIREMENTS_HEAD, DECLINED_LINE);
        await workflow.expectPublishRefused([ORCID_LINE, DECLINED_LINE]);

        // Control (Rule 4): the second preprint's window has no warning.
        await openPage(workflow, plain.submissionId);
        await expectWindowConfirms(await openPostWindow(page));
        await expect(postWindow(page).getByText(WARNING_HEAD)).toHaveCount(0);
        await expect(postWindow(page).getByText(ORCID_LINE)).toHaveCount(0);
    });

    test('S21: what the entry page refuses', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s21', testInfo);
        const moderator = `${tag}md`;
        const {manager, author} = await scratchServer(opsApi, tag, [
            user(moderator, 'Mia', 'Moderator', ['sectionEditor']),
        ]);
        const [{submissionId}] = await Promise.all([
            opsApi.createSubmission({
                tag: `${tag}a`, context: tag, submitter: author, title: `Preprint ${tag}`,
                published: true, urlPath: 'first-path',
                participants: [{username: moderator, role: 'sectionEditor', canChangeMetadata: false}],
            }),
            opsApi.createSubmission({
                tag: `${tag}b`, context: tag, submitter: author, title: `Other ${tag}`, urlPath: 'taken-path',
            }),
        ]);
        const {page, workflow, screen} = await workflowAs(asUser, appContext, manager, tag);
        await openPage(workflow, submissionId);
        await createNewVersion(page);
        await workflow.expectVersion(2);
        await workflow.selectPage(ENTRY_PAGE);
        await workflow.expectVersion(2);
        const path = screen.input('issueEntry', 'urlPath');
        /** Reload: the page opens on version 2's entry page again. */
        const reload = async () => {
            await page.reload();
            await workflow.expectPageHeading(ENTRY_PAGE);
            await workflow.expectVersion(2);
        };

        // A day the calendar does not have (Fields): the message at the box,
        // the notice (it goes by itself, so its wait is armed first), the
        // foot, and "Save" greyed out.
        const notice = expect(toasts(page).filter({hasText: NOT_SAVED})).toBeVisible({timeout: 30_000});
        await Promise.all([notice, screen.saveRefused('issueEntry', 'datePublished', '2030-02-30', DATE_REFUSED)]);
        await expect(screen.errorSummary()).toContainText('Please correct one error.');
        await expect(page.getByRole('button', {name: 'Jump to next error', exact: true})).toBeVisible();

        // The box emptied (Fields).
        await datePosted(screen).fill('');
        await expect(screen.saveButton()).toBeEnabled({timeout: 30_000});
        await screen.save();
        await expect(screen.errorSummary()).toHaveCount(0);
        await reload();
        await expect(datePosted(screen)).toBeVisible({timeout: 30_000});
        await expect(datePosted(screen)).toHaveValue('');

        // A path in use, a number, characters a path cannot have (Fields).
        await screen.saveRefused('issueEntry', 'urlPath', 'taken-path', PATH_TAKEN);
        await screen.saveRefused('issueEntry', 'urlPath', '12', PATH_NUMBER);
        await screen.saveRefused('issueEntry', 'urlPath', 'a b', PATH_CHARACTERS);
        await screen.saveRefused('issueEntry', 'urlPath', '-lead', PATH_CHARACTERS);

        // The path of the preprint's other version, and Control (Fields;
        // Actors row 7): both saves go through.
        for (const accepted of ['second-path', 'first-path']) {
            await path.fill(accepted);
            await screen.save();
            await expect(screen.errorSummary()).toHaveCount(0);
        }
        await reload();
        await expect(path).toHaveValue('first-path', {timeout: 30_000});

        // Without the right to change the publication (Actors row 7).
        const moderatorAs = await workflowAs(asUser, appContext, moderator, tag);
        await openPage(moderatorAs.workflow, submissionId, ENTRY_PAGE);
        await moderatorAs.workflow.expectVersion(2);
        for (const [name, value] of [['urlPath', 'typed-path'], ['datePublished', '2024-01-01']]) {
            const box = moderatorAs.screen.input('issueEntry', name);
            await box.fill(value);
            await expect(box).toHaveValue(value);
        }
        await expect(moderatorAs.screen.saveButton()).toBeDisabled({timeout: 30_000});
    });
});
