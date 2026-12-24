// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U49-publish-schedule-and-versions.spec.js
 *
 * Publish, schedule & versions: the OJS suite of stable-3_5_0, one test per
 * canonical scenario the spec runs on OJS (S1 to S7, S9, S10, S19 and S21
 * common; S8, S17 and S18 OJS/OMP; S11, S12, S13 and S20 OJS alone; 14 is
 * OMP's, 15 and 16 are OPS's), and one `test.fixme` under S12.
 * Spec: lines/stable-3_5_0/docs/specs/U49-publish-schedule-and-versions.md
 *
 * Deliberately NOT covered (register IDs; OMP* and OPS* are the press's and
 * the server's; the spec's Coverage section is the record of everything else
 * left out): A1, A2, A6, A10, A12, A13, A15, A16, A18, A19.
 *
 * Seeding: scenario endpoints only. publicknowledge and the seeded roster are
 * read-only (A1, A7): S2, S6, S7, S9, S10, S17, S18 and S21 seed their own
 * submissions there with unique tags (M5); S9's goes into the seeded, never
 * published issue Vol. 2 No. 1 (2015). Every other test has a scratch journal
 * with throwaway accounts: S11, S12, S13, S19 and S20 for their own issues and
 * settings; S1, S3, S4 and S5 because a mailbox and a Tasks list are read for
 * silence (A8); S8 because the seeded journal's Editor is assigned to each new
 * submission as its Section Editor, beside the limited assignment the scenario
 * gives. An unpublished article's issue has no seed key and is chosen on
 * screen, as is every schedule S12 reads a date of (a seeded one stamps its
 * own).
 *
 * Each silence in a mailbox is a count on a throwaway address, bounded by the
 * email a new version sends the same Author (A8, M6); each silence in Tasks is
 * read in a window that has drawn its list. Every "404" is paired with the
 * same address live. Waits are web-first (A5). Everything runs in the parallel
 * `ojs` project.
 */
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {PublishScreen, IssuesScreen, ReaderArticle} = require('../pages/PublishSchedulePages.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {TasksPanel} = require('../../../../shared/playwright/pages/NotificationsPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');

const JOURNAL = 'publicknowledge';
/** The seeded journal has several languages, so its reader addresses name one. */
const JOURNAL_READER = 'publicknowledge/en';
const FILES = path.join(__dirname, '..', 'fixtures', 'files');

/** The seeded journal's published issue and the one to come (seed-facts.md). */
const PUBLISHED_ISSUE = {volume: 1, number: 2, year: 2014};
const PUBLISHED_LABEL = 'Vol. 1 No. 2 (2014)';
const FUTURE_ISSUE = {volume: 2, number: 1, year: 2015};

/** A scratch journal's issues. */
const BACK = {volume: 1, number: 1, year: 2020};
const BACK_LABEL = 'Vol. 1 No. 1 (2020)';
const NEXT = {volume: 2, number: 1, year: 2030};
const NEXT_LABEL = 'Vol. 2 No. 1 (2030)';
const LATER = {volume: 3, number: 1, year: 2031};
const LATER_LABEL = 'Vol. 3 No. 1 (2031)';
const FUTURE_HEADING = '--- Future Issues ---';
const BACK_HEADING = '--- Back Issues ---';

/** A submission that skipped review and stands in Production. */
const IN_PRODUCTION = {decisions: ['skipExternalReview', 'sendToProduction']};
/** The day the older versions carry. */
const OLD_DATE = '2025-03-15';
/** ORCID's own example iD (spec fn-s19). */
const EXAMPLE_ORCID = '0000-0002-1825-0097';

const NOT_ASSIGNED = 'This has not been scheduled for publication in an issue.';
const NOT_IN_PRODUCTION =
    'The submission must be in the Copyediting or Production stages before it can be published.';
const DECLINED_REFUSED = 'A declined submission can not be published.';
const ISSUE_NOT_FOUND = 'The issue for this publication could not be found.';
const ORCID_WARNING = 'Unauthenticated ORCiDs for contributors detected.';
const DATE_FORMAT = 'The date must be in the format YYYY-MM-DD, such as 2019-01-01.';
const PATH_CHARACTERS = 'This may only contain letters, numbers, dashes, underscores and periods.';
const NEW_VERSION_NOTICE = 'A new version of a submission was created';
const NEW_VERSION_SUBJECT = 'A new version was created for';
/** What offers to publish or to take back, wherever it stands. */
const PUBLISHING_BUTTONS = /^(Schedule For Publication|Publish|Unpublish|Unschedule|Create New Version)$/;

const assignedTo = (issue) => `This has been assigned to ${issue} but it has not been scheduled for publication.`;
const scheduledIn = (issue) => `Scheduled for publication in ${issue}.`;
const publishedIn = (issue) => `Published in ${issue}.`;
const publishesNow = (issue) =>
    `This will be published immediately in ${issue}. Are you sure you want to publish this?`;
const publishesWith = (issue) =>
    `This will be published when ${issue} is published. Are you sure you want to schedule this for publication?`;

/** Unique per-run tag: single alphanumeric token, feature + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u49${scenario}w${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Today as the app stamps it: the servers run in UTC. */
function today() {
    return new Date().toISOString().slice(0, 10);
}

/** The throwaway accounts a scratch journal can take: the suffix of the username and the account. */
const PEOPLE = {
    manager: {suffix: 'mg', givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
    author: {suffix: 'au', givenName: 'Ada', familyName: 'Author', roles: ['author']},
    editor: {suffix: 'ed', givenName: 'Edna', familyName: 'Editor', roles: ['editor']},
    sectionEditor: {suffix: 'se', givenName: 'Sena', familyName: 'Section', roles: ['sectionEditor']},
    layoutEditor: {suffix: 'le', givenName: 'Lena', familyName: 'Layout', roles: ['layoutEditor']},
    copyeditor: {suffix: 'ce', givenName: 'Cora', familyName: 'Copy', roles: ['copyeditor']},
    reviewer: {suffix: 'rv', givenName: 'Rita', familyName: 'Reviewer', roles: ['externalReviewer']},
    reader: {suffix: 'rd', givenName: 'Rhea', familyName: 'Reader', roles: ['reader']},
    editorAuthor: {suffix: 'ea', givenName: 'Eve', familyName: 'Both', roles: ['author', 'editor']},
};

/**
 * A scratch journal named after `tag` with a manager, an author and the
 * people asked for; returns the usernames by the keys of `PEOPLE` (each
 * mailbox is `{username}@mail.test`).
 */
async function seedJournal(ojsApi, tag, {people = [], ...contextKeys} = {}) {
    const names = {};
    const users = ['manager', 'author', ...people].map((key) => {
        const {suffix, ...person} = PEOPLE[key];
        names[key] = `${tag}${suffix}`;
        return {username: names[key], email: `${names[key]}@mail.test`, ...person};
    });
    await ojsApi.createContext({tag, users, ...contextKeys});
    return names;
}

/** Seed a submission titled `Submission {tag}`; returns its number and title. */
async function seed(ojsApi, tag, {context = JOURNAL, submitter = 'author.alex', ...keys} = {}) {
    const title = `Submission ${tag}`;
    const {submissionId} = await ojsApi.createSubmission({tag, context, submitter, title, ...keys});
    return {id: submissionId, title};
}

/** A page as a given user, plus this feature's page object for it. */
async function screenAs(asUser, appContext, username, contextPath = JOURNAL) {
    const page = await (await asUser(username)).newPage();
    return {page, screen: new PublishScreen(page, contextPath, {appContext})};
}

/** Open a submission's workflow on its "Title & Abstract". */
async function openTitlePage(screen, submissionId) {
    await screen.gotoEditorial(submissionId);
    await screen.selectPage('Title & Abstract');
}

/** The Activity Log holds a row for each of these sentences; it is closed again. */
async function expectLogged(screen, sentences) {
    await screen.openActivityLog();
    for (const sentence of sentences) {
        await expect(screen.activityLogRow(sentence).first()).toBeVisible({timeout: 30_000});
    }
    await screen.closeActivityLog();
}

/** An account's Tasks, read on its own dashboard: opened there and left open. */
async function openTasksOf(page, contextPath, dashboard = 'mySubmissions') {
    await page.goto(`/index.php/${contextPath}/dashboard/${dashboard}`);
    const tasks = new TasksPanel(page);
    await tasks.open();
    return tasks;
}

/**
 * The control that bounds an Author's silence: the manager makes a new
 * version of a published submission of the same Author, whose email arrives
 * and whose notice shows, and nothing else has reached them since the counts
 * in `before`.
 */
async function expectAuthorHeardOnlyOf(submission, {screen, authorPage, author, contextPath, pkpMail, before}) {
    await openTitlePage(screen, submission.id);
    await screen.createNewVersion();
    const to = `${author}@mail.test`;
    await pkpMail.find({to, subject: NEW_VERSION_SUBJECT, contains: submission.title});
    expect(await pkpMail.count({to}), 'emails to the Author').toBe(before.emails + 1);
    const tasks = await openTasksOf(authorPage, contextPath);
    await expect(tasks.row(NEW_VERSION_NOTICE).filter({hasText: submission.title})).toHaveCount(1, {timeout: 30_000});
    await expect(tasks.rows()).toHaveCount(before.tasks + 1);
    await tasks.close();
}

test.describe('publish, schedule & versions', () => {
    test('S1: publish a submission and see it live', {tag: '@smoke'}, async ({asUser, ojsApi, appContext, page, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const names = await seedJournal(ojsApi, tag, {issues: [{...BACK, published: true}]});
        const article = await seed(ojsApi, `${tag}s`, {context: tag, submitter: names.author, ...IN_PRODUCTION});
        const reader = new ReaderArticle(page, tag);
        const manager = await screenAs(asUser, appContext, names.manager, tag);
        const {screen} = manager;
        const before = {emails: await pkpMail.count({to: `${names.author}@mail.test`}), tasks: 0};

        // Control: before the confirmation the reader page is not there (Rule 8).
        await reader.expectNotFound(reader.url(article.id));

        // The head of the Publication area (Rule 1).
        await openTitlePage(screen, article.id);
        await screen.expectPublicationStatus('Unscheduled');

        // "Schedule For Publication" asks for the issue: one field with
        // nothing chosen, and "Save" (Rule 3).
        await screen.pressPublishForIssue();
        await expect(screen.issueWindow().locator('.pkpFormField')).toHaveCount(1);
        await expect(screen.issueWindow().locator('.pkpFormField')).toContainText('Issue');
        await expect(screen.issueSelect()).toHaveJSProperty('selectedIndex', -1);
        await expect(screen.issueWindowSave()).toBeEnabled();

        // Closed without choosing: nothing follows, and it opens again
        // (Rule 3d).
        await screen.closeIssueWindow();
        await screen.expectPublicationStatus('Unscheduled');
        await expect(screen.publishWindow()).toHaveCount(0);
        await expect(screen.notices()).toHaveText('');
        await screen.pressPublishForIssue();

        // An untouched "Save" is refused in the window (Rule 3c).
        await screen.saveIssueWindowRefused();
        await expect(screen.formNotSavedNotice()).toBeVisible();
        await expect(screen.issueWindowFieldError()).toContainText(ISSUE_NOT_FOUND);
        await expect(screen.issueWindow()).toContainText('Please correct one error.');
        await expect(screen.issueWindowSave()).toBeDisabled();

        // The issue picked, "Save" can be pressed again; the confirmation
        // window follows by itself (Rules 3, 3c, 4, 5).
        await screen.pickIssue(BACK_LABEL);
        await expect(screen.issueWindowSave()).toBeEnabled();
        await screen.saveIssueWindow();
        await screen.expectConfirmation({sentence: publishesNow(BACK_LABEL), button: 'Publish'});

        // Confirmed: the head changes on the page that was open, and the
        // reader page is live (Rules 4, 8).
        await manager.page.evaluate(() => document.body.setAttribute('data-same-page', '1'));
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);
        await expect(manager.page.locator('body[data-same-page]')).toHaveCount(1);
        await reader.expectLive(reader.url(article.id), article.title);

        // The "Issue" page: today's date, the issue named and no button; the
        // name leads to the issue in the same tab (Rules 8, 14).
        await screen.openIssuePage();
        await expect(screen.entryBox('datePublished')).toHaveValue(today());
        await screen.expectIssueSentence(publishedIn(BACK_LABEL));
        await screen.issueField().getByText(BACK_LABEL, {exact: true}).click();
        await expect(manager.page).toHaveURL(/\/issue\/view\/\d+$/, {timeout: 30_000});
        await expect(manager.page.getByRole('heading', {level: 1})).toContainText(BACK_LABEL);

        // The Activity Log (Side effects).
        await screen.gotoEditorial(article.id);
        await expectLogged(screen, ['The submission was published.', 'Submission metadata updated']);

        // The Author's side: nothing about the publication; the control is
        // the email and the notice of a new version (Side effects).
        const author = await screenAs(asUser, appContext, names.author, tag);
        const tasks = await openTasksOf(author.page, tag);
        await expect(tasks.noItems()).toBeVisible();
        await expect(tasks.rows()).toHaveCount(0);
        await expectAuthorHeardOnlyOf(article, {
            screen, authorPage: author.page, author: names.author, contextPath: tag, pkpMail, before,
        });
    });

    test('S2: a declined submission cannot be published', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const declined = await seed(ojsApi, tag, {decisions: ['initialDecline']});
        const undeclined = await seed(ojsApi, `${tag}c`, IN_PRODUCTION);
        const {screen} = await screenAs(asUser, appContext, 'manager.maya');

        // The issue is asked for first, then the window refuses with both
        // sentences and no confirm button (Rules 3, 4, 7).
        await openTitlePage(screen, declined.id);
        await screen.pressPublishAndPickIssue(PUBLISHED_LABEL);
        await screen.expectRefusal([DECLINED_REFUSED, NOT_IN_PRODUCTION]);

        // Closed: neither published nor scheduled (Rule 1).
        await screen.closePublishWindow();
        await screen.expectPublicationStatus('Unscheduled');

        // Control: an undeclined submission reaches its confirm button
        // (Rule 4).
        await openTitlePage(screen, undeclined.id);
        await screen.pressPublishAndPickIssue(PUBLISHED_LABEL);
        await screen.expectConfirmation({sentence: publishesNow(PUBLISHED_LABEL), button: 'Publish'});
        await screen.closePublishWindow();
    });

    test('S3: unpublish', async ({asUser, ojsApi, appContext, page, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const names = await seedJournal(ojsApi, tag, {issues: [{...BACK, published: true}]});
        const published = {
            context: tag, submitter: names.author, ...IN_PRODUCTION, published: true, issue: BACK, datePublished: OLD_DATE,
        };
        const first = await seed(ojsApi, `${tag}a`, published);
        const second = await seed(ojsApi, `${tag}b`, published);
        const control = await seed(ojsApi, `${tag}c`, published);
        const authorEmail = `${names.author}@mail.test`;
        const reader = new ReaderArticle(page, tag);
        const {screen} = await screenAs(asUser, appContext, names.manager, tag);
        const author = await screenAs(asUser, appContext, names.author, tag);

        // The given's second submission: version 2, its title its own, made
        // and published on screen (no seed key makes a second version).
        await openTitlePage(screen, second.id);
        await screen.createNewVersion();
        await screen.expectVersion(2);
        await screen.saveTitle(`${second.title} (second)`);
        await screen.pressPublishDirect('Publish');
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');

        // Control: the first is live, the second lists both versions
        // (Rules 8, 11a).
        await reader.expectLive(reader.url(first.id), first.title);
        await reader.expectLive(reader.url(second.id), `${second.title} (second)`);
        await expect(reader.versionLines()).toHaveText([`${today()} (2)`, `${OLD_DATE} (1)`]);

        // What the Author holds before anything is taken back.
        await pkpMail.find({to: authorEmail, subject: NEW_VERSION_SUBJECT, contains: second.title});
        const tasks = await openTasksOf(author.page, tag);
        await expect(tasks.rows()).toHaveCount(1, {timeout: 30_000});
        const before = {emails: await pkpMail.count({to: authorEmail}), tasks: 1};

        // "Unpublish": the red dialog, the head, the reader page and the log
        // (Rules 9, 9a; Side effects).
        await openTitlePage(screen, first.id);
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);
        const dialog = await screen.openTakeBackDialog('Unpublish');
        await screen.confirmTakeBack(dialog, 'Unpublish');
        await screen.expectPublicationStatus('Unscheduled');
        await reader.expectNotFound(reader.url(first.id));
        await expectLogged(screen, ['The submission was unpublished.']);

        // The earlier of two published versions: that version alone changes,
        // and the page stays live as version 2 (Rule 9a).
        await openTitlePage(screen, second.id);
        await screen.chooseVersion(1);
        await screen.expectPublicationStatus('Published');
        await screen.confirmTakeBack(await screen.openTakeBackDialog('Unpublish'), 'Unpublish');
        await screen.expectVersion(1);
        await screen.expectPublicationStatus('Unpublished');
        await screen.expectPublishingControls(['Preview', 'Publish']);
        await screen.chooseVersion(2);
        await screen.expectPublicationStatus('Published');
        await reader.expectLive(reader.url(second.id), `${second.title} (second)`);
        await reader.expectNoVersionsList();

        // The Author heard of neither; the control is a new version's email
        // and notice (Side effects).
        await expectAuthorHeardOnlyOf(control, {
            screen, authorPage: author.page, author: names.author, contextPath: tag, pkpMail, before,
        });
    });

    test('S4: create a new version', {tag: '@smoke'}, async ({asUser, ojsApi, appContext, page, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const names = await seedJournal(ojsApi, tag, {
            people: ['sectionEditor', 'reviewer', 'reader'],
            issues: [{...BACK, published: true}],
            context: {contactName: 'Pat Principal', contactEmail: `${tag}pc@mail.test`},
        });
        const published = {context: tag, submitter: names.author, published: true, issue: BACK, datePublished: OLD_DATE};
        const article = await seed(ojsApi, `${tag}s`, {
            ...published,
            decisions: ['sendExternalReview', 'accept', 'sendToProduction'],
            reviewRounds: [{reviewers: [{username: names.reviewer, status: 'accepted'}]}],
            participants: [{username: names.sectionEditor, role: 'sectionEditor'}],
        });
        const other = await seed(ojsApi, `${tag}o`, {...published, ...IN_PRODUCTION});
        const revised = `${article.title} (revised)`;

        const manager = await screenAs(asUser, appContext, names.manager, tag);
        const {screen} = manager;
        const readerPage = await (await asUser(names.reader)).newPage();
        const reader = new ReaderArticle(readerPage, tag);

        // Control: one published version (Actors row 8; Rule 11a).
        await openTitlePage(screen, article.id);
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`]);

        // The dialog asks "Yes" or "No" and nothing else; "No" changes
        // nothing (Rules 11, 11c).
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);
        await screen.declineVersionDialog(await screen.openVersionDialog());
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`]);
        await screen.expectVersion(1);

        // "Yes": the new version's "Title & Abstract", with the copied title
        // (Rules 11, 11a).
        await screen.createNewVersion();
        await screen.expectVersion(2);
        await screen.expectPageHeading('Title & Abstract');
        await screen.expectPublicationStatus('Unpublished');
        await expect(screen.titleLine()).toHaveText(article.title);
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`, 'Version 2: Unpublished']);
        await screen.openIssuePage();
        await expect(screen.entryBox('datePublished')).toHaveValue('');
        await screen.expectIssueSentence(assignedTo(BACK_LABEL), 'Change Issue');

        // The draft's title changed, the reader page still serves the old
        // version and lists no versions (Rules 11, 11a).
        await screen.selectPage('Title & Abstract');
        await screen.saveTitle(revised);
        await reader.expectLive(reader.url(article.id), article.title);
        await reader.expectNoVersionsList();

        // The draft's own address, from its "Preview": the version's internal
        // number, which nobody signed out can open (Actors row 4; Rule 11).
        const draftUrl = await screen.pressPreview();
        const draft = draftUrl.match(/\/article\/view\/(\d+)\/version\/(\d+)$/);
        expect(draft?.[1]).toBe(String(article.id));
        const draftId = draft?.[2];
        expect(draftId).not.toBe('2');
        const managerReader = new ReaderArticle(manager.page, tag);
        await expect(managerReader.title()).toHaveText(revised);
        const visitor = new ReaderArticle(page, tag);
        await visitor.expectNotFound(draftUrl);

        // Letters after the number open the draft all the same (Rule 11).
        await managerReader.expectLive(`${draftUrl}abc`, revised);

        // Addresses that name no version of this article (Rule 11).
        await reader.expectNotFound(reader.url(article.id, '999999'));
        await reader.expectNotFound(reader.url(article.id, 'abc'));
        await reader.expectLive(reader.url(other.id), other.title);
        await reader.expectNotFound(reader.url(other.id, draftId));

        // The new version's button is "Publish": no issue is asked for; the
        // window closed, nothing is published (Rules 2, 3b, 5).
        await openTitlePage(screen, article.id);
        await screen.expectVersion(2);
        await screen.expectPublishingControls(['Preview', 'Publish']);
        await screen.pressPublishDirect('Publish');
        await screen.expectConfirmation({sentence: publishesNow(BACK_LABEL), button: 'Publish'});
        await screen.closePublishWindow();
        await screen.expectPublicationStatus('Unpublished');

        // The Activity Log (Side effects).
        await expectLogged(screen, ['A new version was created.']);

        // The emails: the Author's and the Section Editor's, from the
        // journal's principal contact; none to the reviewer or to the manager,
        // who acted without an assignment (Side effects).
        const version = {subject: NEW_VERSION_SUBJECT, contains: article.title};
        const authorMail = await pkpMail.find({to: `${names.author}@mail.test`, ...version});
        const editorMail = await pkpMail.find({to: `${names.sectionEditor}@mail.test`, ...version});
        for (const mail of [authorMail, editorMail]) {
            expect(mail.Subject).toBe(`A new version was created for "${article.title}"`);
            expect(mail.From).toMatchObject({Name: 'Pat Principal', Address: `${tag}pc@mail.test`});
        }
        for (const silent of [names.reviewer, names.manager]) {
            await pkpMail.expectNone({
                to: `${silent}@mail.test`,
                subject: NEW_VERSION_SUBJECT,
                afterControl: {to: `${names.sectionEditor}@mail.test`, ...version},
            });
        }

        // The task notices, for the same two and not for the others, whose
        // lists hold other rows (Side effects).
        const sectionEditor = await screenAs(asUser, appContext, names.sectionEditor, tag);
        const editorTasks = await openTasksOf(sectionEditor.page, tag, 'editorial');
        await expect(editorTasks.row(NEW_VERSION_NOTICE).filter({hasText: article.title})).toHaveCount(1, {timeout: 30_000});
        const managerTasks = await openTasksOf(manager.page, tag, 'editorial');
        await expect(managerTasks.rows().first()).toBeVisible({timeout: 30_000});
        await expect(managerTasks.row(NEW_VERSION_NOTICE)).toHaveCount(0);
        const reviewerPage = await (await asUser(names.reviewer)).newPage();
        const reviewerTasks = await openTasksOf(reviewerPage, tag, 'reviewAssignments');
        await expect(reviewerTasks.rows().first()).toBeVisible({timeout: 30_000});
        await expect(reviewerTasks.row(NEW_VERSION_NOTICE)).toHaveCount(0);

        // Where they lead: the Section Editor's link and the Author's notice
        // both open the submission on the new version (Side effects).
        const link = pkpMail.extractLink((await pkpMail.fullMessage(editorMail.ID)).HTML, article.title);
        expect(link, 'the email links the title').toBeTruthy();
        await sectionEditor.page.goto(String(link).replace(/&amp;/g, '&'));
        await sectionEditor.screen.expectOpen(article.id);
        await sectionEditor.screen.expectVersion(2);
        await sectionEditor.screen.expectPublicationStatus('Unpublished');

        const author = await screenAs(asUser, appContext, names.author, tag);
        const authorTasks = await openTasksOf(author.page, tag);
        const notice = authorTasks.row(NEW_VERSION_NOTICE).filter({hasText: article.title});
        await expect(notice).toHaveCount(1, {timeout: 30_000});
        await authorTasks.openTask(notice);
        await expect(author.page).toHaveURL(/\/dashboard\/mySubmissions\?/, {timeout: 30_000});
        await author.screen.expectOpen(article.id);
        await author.screen.expectVersion(2);
        await author.screen.expectPublicationStatus('Unpublished');
    });

    test('S5: publish the new version', async ({asUser, ojsApi, appContext, page, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const names = await seedJournal(ojsApi, tag, {issues: [{...BACK, published: true}]});
        const published = {
            context: tag, submitter: names.author, ...IN_PRODUCTION, published: true, issue: BACK, datePublished: OLD_DATE,
        };
        const article = await seed(ojsApi, `${tag}s`, published);
        const control = await seed(ojsApi, `${tag}c`, published);
        const revised = `${article.title} (revised)`;
        const authorEmail = `${names.author}@mail.test`;
        const reader = new ReaderArticle(page, tag);
        const {screen} = await screenAs(asUser, appContext, names.manager, tag);
        const author = await screenAs(asUser, appContext, names.author, tag);

        // The given's version 2 with its revised title, made on screen.
        await openTitlePage(screen, article.id);
        await screen.createNewVersion();
        await screen.expectVersion(2);
        await screen.saveTitle(revised);

        // Control: the reader page before the publish (Rules 11, 11a).
        await reader.expectLive(reader.url(article.id), article.title);
        await reader.expectNoVersionsList();

        // The "Issue" page has no box for what the version changes: its boxes
        // are these and no others (Rule 13).
        await screen.openIssuePage();
        const boxes = await screen.entryControlNames();
        expect(boxes).toEqual(expect.arrayContaining(['pages', 'urlPath', 'datePublished']));
        expect(boxes.filter((name) => /summary|change|update|reason|minor|stage/i.test(name || ''))).toEqual([]);
        await expect(screen.primaryColumn().getByText(/summary of changes|update type|reason/i)).toHaveCount(0);

        // What the Author holds before the publish: the new version's own.
        await pkpMail.find({to: authorEmail, subject: NEW_VERSION_SUBJECT, contains: article.title});
        const tasks = await openTasksOf(author.page, tag);
        await expect(tasks.rows()).toHaveCount(1, {timeout: 30_000});
        const before = {emails: await pkpMail.count({to: authorEmail}), tasks: 1};

        // Published: "Create New Version" stands on version 2 alone
        // (Rules 4, 8; Actors row 5).
        await screen.pressPublishDirect('Publish');
        await screen.expectConfirmation({sentence: publishesNow(BACK_LABEL), button: 'Publish'});
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);
        await screen.chooseVersion(1);
        await screen.expectPublicationStatus('Published');
        await screen.expectPublishingControls(['Unpublish']);

        // The reader page: the title, the date line and "Versions"
        // (Rules 11, 11a, 13).
        const day = today();
        await reader.expectLive(reader.url(article.id), revised);
        await expect(reader.dateLine()).toHaveText(`${OLD_DATE} — Updated on ${day}`);
        await expect(reader.versionLines()).toHaveText([`${day} (2)`, `${OLD_DATE} (1)`]);

        // Version 1 from that list (Rule 13).
        await reader.versionLines().getByRole('link', {name: `${OLD_DATE} (1)`, exact: true}).click();
        await expect(reader.notice()).toHaveText(
            `This is an outdated version published on ${OLD_DATE}. Read the most recent version.`,
            {timeout: 30_000}
        );
        await expect(reader.title()).toHaveText(article.title);
        await expect(reader.dateLine()).toHaveText(OLD_DATE);

        // The Activity Log and the Author's side (Side effects).
        await expectLogged(screen, ['A new version was published.']);
        await expectAuthorHeardOnlyOf(control, {
            screen, authorPage: author.page, author: names.author, contextPath: tag, pkpMail, before,
        });

        // The new version unpublished: the page goes back to version 1
        // (Rules 9, 9a, 11a; Side effects).
        await openTitlePage(screen, article.id);
        await screen.expectVersion(2);
        await screen.confirmTakeBack(await screen.openTakeBackDialog('Unpublish'), 'Unpublish');
        await screen.expectPublicationStatus('Unpublished');
        await reader.expectLive(reader.url(article.id), article.title);
        await reader.expectNoVersionsList();
        await expectLogged(screen, ['A version was removed from publication.']);
    });

    test('S6: versions count 1, 2, 3', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const article = await seed(ojsApi, tag, {
            ...IN_PRODUCTION, published: true, issue: PUBLISHED_ISSUE, datePublished: OLD_DATE,
        });
        const {screen} = await screenAs(asUser, appContext, 'manager.maya');

        // Control: one published version, offering the button (Actors rows
        // 5, 8).
        await openTitlePage(screen, article.id);
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`]);
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);

        // Version 2, made and published (Rules 11, 11a, 12).
        await screen.createNewVersion();
        await screen.expectVersion(2);
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`, 'Version 2: Unpublished']);
        await screen.pressPublishDirect('Publish');
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');
        const day = today();
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`, `Version 2: ${day}`]);

        // Version 3 (Rules 11a, 12).
        await screen.createNewVersion();
        await screen.expectVersion(3);
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`, `Version 2: ${day}`, 'Version 3: Unpublished']);

        // No further version while one waits (Rule 12; Actors row 5).
        await screen.expectPublishingControls(['Preview', 'Publish']);
        for (const number of [2, 1]) {
            await screen.chooseVersion(number);
            await screen.expectPublicationStatus('Published');
            await screen.expectPublishingControls(['Unpublish']);
        }

        // An earlier version unpublished keeps its number (Rules 9, 12).
        await screen.chooseVersion(2);
        await screen.confirmTakeBack(await screen.openTakeBackDialog('Unpublish'), 'Unpublish');
        await screen.expectVersion(2);
        await screen.expectPublicationStatus('Unpublished');
        await screen.expectAllVersions([
            `Version 1: ${OLD_DATE}`,
            'Version 2: Unpublished',
            'Version 3: Unpublished',
        ]);
    });

    test('S7: the version list and the author\'s view', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const article = await seed(ojsApi, tag, {
            ...IN_PRODUCTION, published: true, issue: PUBLISHED_ISSUE, datePublished: OLD_DATE,
        });
        const manager = await screenAs(asUser, appContext, 'manager.maya');
        const author = await screenAs(asUser, appContext, 'author.alex');

        // The given's version 2, made on screen; control: what the manager is
        // offered on each version (Actors rows 1, 3).
        await openTitlePage(manager.screen, article.id);
        await manager.screen.createNewVersion();
        await manager.screen.expectVersion(2);
        await manager.screen.expectPublishingControls(['Preview', 'Publish']);
        await manager.screen.chooseVersion(1);
        await manager.screen.expectPublishingControls(['Unpublish']);

        // The Author's tracking view: every page has the head, none a
        // publishing control (Actors; Rules 1, 11a).
        const mine = new MySubmissionsPage(author.page, JOURNAL);
        await mine.goto();
        await mine.openView('Published');
        await author.screen.openFromRow(await mine.findRowByTag(tag), article.id);
        const {screen} = author;
        const pages = await screen.publicationPages();
        expect(pages).toContain('Title & Abstract');
        for (const label of pages) {
            await screen.selectPage(label);
            await screen.expectPublicationStatus('Unpublished');
            await screen.expectVersion(2);
            await expect(screen.allVersionsButton()).toBeVisible();
            await expect(screen.dialog().getByRole('button', {name: PUBLISHING_BUTTONS})).toHaveCount(0);
        }
        await screen.selectPage('Title & Abstract');
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`, 'Version 2: Unpublished']);
        await expect(screen.controlsRight()).toHaveCount(0);

        // The published version and the later one: "Save" is greyed out on
        // both (Rule 8a).
        const published = screen.dialog().getByText('This version has been published and can not be edited.');
        await expect(published).toHaveCount(0);
        await expect(screen.pageSave()).toBeDisabled();
        await screen.chooseVersion(1);
        await screen.expectPublicationStatus('Published');
        await expect(published).toBeVisible();
        await expect(screen.pageSave()).toBeDisabled();
        await expect(screen.controlsRight()).toHaveCount(0);
        await screen.chooseVersion(2);
        await expect(screen.pageSave()).toBeDisabled();

        // Version 1 unpublished: the Author's "Save" stays greyed out
        // (Rule 8a).
        await manager.screen.confirmTakeBack(await manager.screen.openTakeBackDialog('Unpublish'), 'Unpublish');
        await manager.screen.expectPublicationStatus('Unpublished');
        await screen.gotoAuthor(article.id);
        await screen.selectPage('Title & Abstract');
        await screen.expectVersion(2);
        await expect(screen.pageSave()).toBeVisible();
        await expect(screen.pageSave()).toBeDisabled();

        // The permission given back by the manager: the Author's change is
        // saved and stands after a reload (Rule 8a).
        const participants = new ParticipantsPanel(manager.page, JOURNAL, {appContext});
        await participants.goto(article.id, {menuKey: 'workflow_5'});
        const assignment = await participants.openEdit('Alex Author');
        await expect(assignment.metadataBox()).not.toBeChecked();
        await assignment.metadataBox().check();
        await assignment.ok();

        const changed = `${article.title} (mine)`;
        await screen.gotoAuthor(article.id);
        await screen.selectPage('Title & Abstract');
        await screen.expectVersion(2);
        await expect(screen.pageSave()).toBeEnabled({timeout: 30_000});
        await screen.saveTitle(changed);
        await author.page.reload();
        await screen.expectOpen(article.id);
        await screen.expectVersion(2);
        await expect(screen.titleLine()).toHaveText(changed, {timeout: 30_000});
    });

    test('S8: roles without the controls', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const names = await seedJournal(ojsApi, tag, {
            people: ['sectionEditor', 'editor', 'layoutEditor', 'copyeditor', 'editorAuthor'],
            issues: [{...BACK, published: true}],
        });
        const three = [
            {username: names.sectionEditor, role: 'sectionEditor', recommendOnly: true, canChangeMetadata: true},
            {username: names.editor, role: 'editor', recommendOnly: true},
            {username: names.layoutEditor, role: 'layoutEditor'},
        ];
        const unpublished = await seed(ojsApi, `${tag}u`, {
            context: tag, submitter: names.author, ...IN_PRODUCTION,
            participants: [...three, {username: names.copyeditor, role: 'copyeditor'}],
        });
        const published = await seed(ojsApi, `${tag}p`, {
            context: tag, submitter: names.author, ...IN_PRODUCTION, participants: three, published: true, issue: BACK,
        });
        const own = await seed(ojsApi, `${tag}o`, {
            context: tag, submitter: names.editorAuthor, ...IN_PRODUCTION,
            participants: [{username: names.editorAuthor, role: 'editor'}],
        });

        // Control: the Journal Manager is offered them all (Actors rows 1,
        // 3, 5).
        const manager = await screenAs(asUser, appContext, names.manager, tag);
        await openTitlePage(manager.screen, unpublished.id);
        await manager.screen.expectPublishingControls(['Preview', 'Schedule For Publication']);
        await openTitlePage(manager.screen, published.id);
        await manager.screen.expectPublishingControls(['Unpublish', 'Create New Version']);

        for (const role of ['sectionEditor', 'editor', 'layoutEditor']) {
            await test.step(role, async () => {
                const {screen} = await screenAs(asUser, appContext, names[role], tag);

                // The publication pages are there, the controls are not
                // (Actors).
                for (const [item, state] of [[published, 'Published'], [unpublished, 'Unscheduled']]) {
                    await openTitlePage(screen, item.id);
                    await screen.expectPublicationStatus(state);
                    await expect(screen.allVersionsButton()).toBeVisible();
                    await expect(screen.controlsRight().getByRole('button', {name: PUBLISHING_BUTTONS})).toHaveCount(0);
                }

                // The Production stage's button only leads to "Title &
                // Abstract", where nothing more is offered (Rule 2).
                await screen.selectStage('Production');
                await screen.pressShortcutToPage('Schedule For Publication', 'Title & Abstract');
                await screen.expectPublicationStatus('Unscheduled');
                await expect(screen.controlsRight().getByRole('button', {name: PUBLISHING_BUTTONS})).toHaveCount(0);
                await expect(screen.issueWindow()).toHaveCount(0);

                // The Section Editor chooses the issue on the "Issue" page
                // (Actors row 6; Rule 14).
                if (role === 'sectionEditor') {
                    await screen.openIssuePage();
                    await screen.assignIssueOnPage('Assign to Issue', BACK_LABEL);
                    await screen.expectIssueSentence(assignedTo(BACK_LABEL), 'Change Issue');
                }
            });
        }

        // The Copyeditor's side menu has no "Issue" page: the submission has
        // left their stage, so there is no "Publication" group at all; the
        // stages it does list are the control (Actors row 6).
        const copyeditor = await screenAs(asUser, appContext, names.copyeditor, tag);
        await copyeditor.screen.gotoEditorial(unpublished.id);
        await copyeditor.screen.expectNoPublicationGroup();
        expect(await copyeditor.screen.stageLabels()).toContain('Production');
        await expect(copyeditor.screen.pageLink('Issue')).toHaveCount(0);

        // An Editor's own submission: nothing stands in the way (Actors
        // row 1).
        const {screen} = await screenAs(asUser, appContext, names.editorAuthor, tag);
        await openTitlePage(screen, own.id);
        await screen.pressPublishAndPickIssue(BACK_LABEL);
        await screen.expectConfirmation({sentence: publishesNow(BACK_LABEL), button: 'Publish'});
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');
    });

    test('S9: unschedule', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const scheduled = await seed(ojsApi, tag, {...IN_PRODUCTION, published: true, issue: FUTURE_ISSUE});
        const published = await seed(ojsApi, `${tag}p`, {...IN_PRODUCTION, published: true, issue: PUBLISHED_ISSUE});
        const {screen} = await screenAs(asUser, appContext, 'manager.maya');

        // "Unschedule" and its red dialog (Rule 9; Actors rows 2, 4).
        await openTitlePage(screen, scheduled.id);
        await screen.expectPublicationStatus('Scheduled');
        await screen.expectPublishingControls(['Preview', 'Unschedule']);
        await screen.confirmTakeBack(await screen.openTakeBackDialog('Unschedule'), 'Unschedule');
        await screen.expectPublicationStatus('Unscheduled');

        // The Activity Log (Side effects).
        await expectLogged(screen, ['The submission was unpublished.']);

        // Control: a published version offers "Unpublish" instead (Rule 9).
        await openTitlePage(screen, published.id);
        await screen.expectPublicationStatus('Published');
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);
    });

    test('S10: republish with what was kept', async ({asUser, ojsApi, appContext, page}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const article = await seed(ojsApi, tag, {
            ...IN_PRODUCTION, published: true, issue: PUBLISHED_ISSUE, datePublished: OLD_DATE,
        });
        const withoutIssue = await seed(ojsApi, `${tag}n`, IN_PRODUCTION);
        const reader = new ReaderArticle(page, JOURNAL_READER);
        const {screen} = await screenAs(asUser, appContext, 'manager.maya');

        // Unpublished, the "Issue" page keeps the date and the issue
        // (Rules 9, 14).
        await openTitlePage(screen, article.id);
        await screen.confirmTakeBack(await screen.openTakeBackDialog('Unpublish'), 'Unpublish');
        await screen.expectPublicationStatus('Unscheduled');
        await reader.expectNotFound(reader.url(article.id));
        await screen.openIssuePage();
        await expect(screen.entryBox('datePublished')).toHaveValue(OLD_DATE);
        await screen.expectIssueSentence(assignedTo(PUBLISHED_LABEL), 'Change Issue');

        // A date in another form is refused, and the kept one stands
        // (Fields).
        await screen.saveEntryRefused('datePublished', '2030/01/01', DATE_FORMAT);
        await screen.selectPage('Title & Abstract');
        await screen.openIssuePage();
        await expect(screen.entryBox('datePublished')).toHaveValue(OLD_DATE);

        // Published again: no issue is asked for, and the kept date decides
        // (Rules 3, 5, 10).
        await screen.pressPublishDirect();
        await screen.expectConfirmation({
            sentence:
                'This will be published immediately because the date of publication has been set to March 15, 2025. Are you sure you want to publish this?',
            button: 'Publish',
        });
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');
        await reader.expectLive(reader.url(article.id), article.title);
        await screen.openIssuePage();
        await expect(screen.entryBox('datePublished')).toHaveValue(OLD_DATE);

        // Control: an article without an issue is asked for one (Rule 3).
        await openTitlePage(screen, withoutIssue.id);
        await screen.pressPublishForIssue();
        await screen.closeIssueWindow();
    });

    test('S11: schedule into a future issue', async ({asUser, ojsApi, appContext, page, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const names = await seedJournal(ojsApi, tag, {issues: [{...BACK, published: true}, NEXT]});
        const article = await seed(ojsApi, `${tag}s`, {context: tag, submitter: names.author, ...IN_PRODUCTION});
        const control = await seed(ojsApi, `${tag}c`, {
            context: tag, submitter: names.author, ...IN_PRODUCTION, published: true, issue: BACK,
        });
        const reader = new ReaderArticle(page, tag);
        const manager = await screenAs(asUser, appContext, names.manager, tag);
        const {screen} = manager;
        const before = {emails: await pkpMail.count({to: `${names.author}@mail.test`}), tasks: 0};

        // The "Issue" page: "Pages" saved, then the issue assigned; no
        // confirmation follows and the head stays (Rules 1, 14; Fields).
        await openTitlePage(screen, article.id);
        await screen.openIssuePage();
        await screen.expectIssueSentence(NOT_ASSIGNED, 'Assign to Issue');
        await screen.saveEntry('pages', '11-22');
        await screen.assignIssueOnPage('Assign to Issue', NEXT_LABEL);
        await screen.expectIssueSentence(assignedTo(NEXT_LABEL), 'Change Issue');
        await expect(screen.publishWindow()).toHaveCount(0);
        await screen.expectPublicationStatus('Unscheduled');

        // Scheduled (Rules 3, 4, 5).
        await screen.pressPublishDirect();
        await screen.expectConfirmation({sentence: publishesWith(NEXT_LABEL), button: 'Schedule For Publication'});
        await screen.confirmPublishing('Schedule For Publication');
        await screen.expectPublicationStatus('Scheduled');
        await screen.expectPublishingControls(['Preview', 'Unschedule']);
        await reader.expectNotFound(reader.url(article.id));

        // The "Issue" page once scheduled: no date yet (Rules 8, 14). It is
        // left and opened again, because an open "Issue" page keeps the
        // sentence it had when the article was scheduled over it.
        await screen.selectPage('Title & Abstract');
        await screen.openIssuePage();
        await screen.expectIssueSentence(scheduledIn(NEXT_LABEL), 'Change Issue');
        await expect(screen.entryBox('datePublished')).toHaveValue('');
        await expect(screen.entryBox('pages')).toHaveValue('11-22');

        // The Activity Log (Side effects).
        await expectLogged(screen, ['The submission was scheduled for publication.']);

        // The dashboard's list (Rule 5).
        const dash = new EditorialDashboardPage(manager.page, tag);
        await dash.goto();
        await dash.openView('Scheduled for publication');
        await dash.findRowByTag(article.title);

        // Control: an article in a published issue is live (Rules 5, 8).
        await reader.expectLive(reader.url(control.id), control.title);

        // Nothing sent (Side effects).
        const author = await screenAs(asUser, appContext, names.author, tag);
        const tasks = await openTasksOf(author.page, tag);
        await expect(tasks.noItems()).toBeVisible();
        await expect(tasks.rows()).toHaveCount(0);
        await expectAuthorHeardOnlyOf(control, {
            screen, authorPage: author.page, author: names.author, contextPath: tag, pkpMail, before,
        });
    });

    test('S12: an article is published in an issue, and goes live with it', async ({asUser, ojsApi, appContext, page}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const names = await seedJournal(ojsApi, tag, {issues: [{...BACK, published: true}, NEXT, LATER]});
        const keys = {context: tag, submitter: names.author, ...IN_PRODUCTION};
        const scheduled = await seed(ojsApi, `${tag}a`, keys);
        const assigned = await seed(ojsApi, `${tag}b`, keys);
        const withoutIssue = await seed(ojsApi, `${tag}c`, keys);
        const moved = await seed(ojsApi, `${tag}d`, keys);
        const versioned = await seed(ojsApi, `${tag}e`, {...keys, published: true, issue: BACK, datePublished: OLD_DATE});
        const secondTitle = `${versioned.title} (second)`;
        const reader = new ReaderArticle(page, tag);
        const manager = await screenAs(asUser, appContext, names.manager, tag);
        const {screen} = manager;
        const issues = new IssuesScreen(await manager.page.context().newPage(), tag);

        // The given: scenario 11's article with its "Pages" and another one,
        // both scheduled on screen; version 2 of the published one.
        await openTitlePage(screen, scheduled.id);
        await screen.openIssuePage();
        await screen.saveEntry('pages', '11-22');
        for (const item of [scheduled, moved]) {
            await openTitlePage(screen, item.id);
            await screen.pressPublishAndPickIssue(NEXT_LABEL);
            await screen.expectConfirmation({sentence: publishesWith(NEXT_LABEL), button: 'Schedule For Publication'});
            await screen.confirmPublishing('Schedule For Publication');
            await screen.expectPublicationStatus('Scheduled');
        }
        await openTitlePage(screen, versioned.id);
        await screen.createNewVersion();
        await screen.expectVersion(2);
        await screen.saveTitle(secondTitle);

        // No way round the issue: one field, "Save", and a list of a blank
        // line and the two groups (Rule 5; Fields).
        await openTitlePage(screen, assigned.id);
        await screen.pressPublishForIssue();
        await expect(screen.issueWindow().locator('.pkpFormField')).toHaveCount(1);
        await expect(screen.issueWindow().locator('.pkpFormField')).toContainText('Issue');
        await expect(screen.issueWindow().locator('form').getByRole('button')).toHaveText(['Save']);
        const options = await screen.issueOptions();
        expect(options[0]).toBe('');
        expect(options[1]).toBe(FUTURE_HEADING);
        expect(options.slice(2, 4).sort()).toEqual([NEXT_LABEL, LATER_LABEL]);
        expect(options.slice(4)).toEqual([BACK_HEADING, BACK_LABEL]);

        // The issue saved and the confirmation closed: the issue stays, the
        // article is not scheduled (Rule 3a).
        await screen.pickIssue(NEXT_LABEL);
        await screen.saveIssueWindow();
        await expect(screen.publishWindow()).toBeVisible({timeout: 30_000});
        await screen.closePublishWindow();
        await screen.expectPublicationStatus('Unscheduled');
        await screen.openIssuePage();
        await screen.expectIssueSentence(assignedTo(NEXT_LABEL), 'Change Issue');

        // A new version scheduled beside a published one (Rules 3b, 8, 11a).
        await openTitlePage(screen, versioned.id);
        await screen.expectVersion(2);
        await screen.openIssuePage();
        await screen.assignIssueOnPage('Change Issue', NEXT_LABEL);
        await screen.expectIssueSentence(assignedTo(NEXT_LABEL), 'Change Issue');
        await screen.pressPublishDirect('Publish');
        await screen.expectConfirmation({sentence: publishesWith(NEXT_LABEL), button: 'Schedule For Publication'});
        await screen.confirmPublishing('Schedule For Publication');
        await screen.expectPublicationStatus('Scheduled');
        await screen.expectAllVersions([`Version 1: ${OLD_DATE}`, 'Version 2: Scheduled']);
        await screen.expectStage('Published');
        await reader.expectLive(reader.url(versioned.id), versioned.title);
        const dash = new EditorialDashboardPage(manager.page, tag);
        await dash.goto();
        await dash.openView('Published');
        await dash.findRowByTag(`${tag}e`);
        const authorPage = await (await asUser(names.author)).newPage();
        const mine = new MySubmissionsPage(authorPage, tag);
        await mine.goto();
        await mine.openView('Published');
        await mine.findRowByTag(`${tag}e`);

        // Moved to another future issue (Rules 14, 14b).
        await openTitlePage(screen, moved.id);
        await screen.openIssuePage();
        await screen.assignIssueOnPage('Change Issue', LATER_LABEL);
        await screen.expectIssueSentence(scheduledIn(LATER_LABEL), 'Change Issue');
        await screen.expectPublicationStatus('Scheduled');

        // Control: the scheduled article is not there yet (Rule 5).
        await reader.expectNotFound(reader.url(scheduled.id));

        // "Publish Issue": the articles scheduled in it go live, the others
        // do not (Rules 5a, 14b).
        await issues.publish(NEXT_LABEL);
        const day = today();
        await openTitlePage(screen, scheduled.id);
        await screen.expectPublicationStatus('Published');
        await screen.openIssuePage();
        await expect(screen.entryBox('datePublished')).toHaveValue(day);
        await reader.expectLive(reader.url(scheduled.id), scheduled.title);
        await openTitlePage(screen, versioned.id);
        await screen.expectVersion(2);
        await screen.expectPublicationStatus('Published');
        await reader.expectLive(reader.url(versioned.id), secondTitle);
        await openTitlePage(screen, moved.id);
        await screen.expectPublicationStatus('Scheduled');
        await openTitlePage(screen, assigned.id);
        await screen.expectPublicationStatus('Unscheduled');

        // "Pages": beside the article in the issue's table of contents, not
        // on the article's own page (Fields).
        await reader.expectLive(reader.url(scheduled.id), scheduled.title);
        await expect(page.locator('body')).not.toContainText('11-22');
        await page.locator('.item.issue').getByRole('link', {name: NEXT_LABEL}).click();
        const listed = page.locator('.obj_article_summary').filter({hasText: scheduled.title});
        await expect(listed.locator('.pages')).toHaveText('11-22', {timeout: 30_000});

        // The second issue published: the moved article goes live with it
        // (Rules 5a, 14b).
        await issues.publish(LATER_LABEL);
        await openTitlePage(screen, moved.id);
        await screen.expectPublicationStatus('Published');

        // No future issue left (Fields).
        await openTitlePage(screen, withoutIssue.id);
        await screen.pressPublishForIssue();
        const backOnly = await screen.issueOptions();
        expect(backOnly.slice(0, 2)).toEqual(['', BACK_HEADING]);
        expect(backOnly.slice(2).sort()).toEqual([BACK_LABEL, NEXT_LABEL, LATER_LABEL]);
        await screen.closeIssueWindow();

        // "Unpublish Issue": scheduled again, the date kept (Rule 5a).
        await issues.unpublish(NEXT_LABEL);
        await openTitlePage(screen, scheduled.id);
        await screen.expectPublicationStatus('Scheduled');
        await reader.expectNotFound(reader.url(scheduled.id));
        await screen.openIssuePage();
        await expect(screen.entryBox('datePublished')).toHaveValue(day);

        // The issue deleted: neither article has it any more (Rules 5a, 14).
        await issues.deleteFuture(NEXT_LABEL);
        await openTitlePage(screen, scheduled.id);
        await screen.expectPublicationStatus('Unscheduled');
        await screen.openIssuePage();
        await screen.expectIssueSentence(NOT_ASSIGNED, 'Assign to Issue');
        await expect(screen.entryBox('datePublished')).toHaveValue(day);
        await openTitlePage(screen, assigned.id);
        await screen.expectPublicationStatus('Unscheduled');
        await screen.openIssuePage();
        await screen.expectIssueSentence(NOT_ASSIGNED, 'Assign to Issue');
    });

    // The app's fault, stated in Rule 14b: moved to an issue that is already
    // published, a scheduled article stays "Scheduled" with no issue left
    // that would publish it, and its page answers "404 Not Found". Enabled
    // when it goes live with the move.
    test.fixme('S12: a scheduled article moved with "Change Issue" to an issue already published goes live (Rule 14b: it stays scheduled, and nothing publishes it)', async ({asUser, ojsApi, appContext, page}, testInfo) => {
        const tag = makeTag('s12f', testInfo);
        const names = await seedJournal(ojsApi, tag, {issues: [{...BACK, published: true}, NEXT]});
        const article = await seed(ojsApi, `${tag}s`, {context: tag, submitter: names.author, ...IN_PRODUCTION});
        const reader = new ReaderArticle(page, tag);
        const {screen} = await screenAs(asUser, appContext, names.manager, tag);

        await openTitlePage(screen, article.id);
        await screen.pressPublishAndPickIssue(NEXT_LABEL);
        await screen.confirmPublishing('Schedule For Publication');
        await screen.expectPublicationStatus('Scheduled');
        await screen.openIssuePage();
        await screen.assignIssueOnPage('Change Issue', BACK_LABEL);
        await screen.expectPublicationStatus('Published');
        await reader.expectLive(reader.url(article.id), article.title);
    });

    test('S13: no issue, nothing published', async ({asUser, ojsApi, appContext, page}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        const names = await seedJournal(ojsApi, tag, {issues: [NEXT]});
        const article = await seed(ojsApi, `${tag}s`, {context: tag, submitter: names.author, ...IN_PRODUCTION});
        const reader = new ReaderArticle(page, tag);
        const manager = await screenAs(asUser, appContext, names.manager, tag);
        const {screen} = manager;

        // The given: the one issue assigned on the "Issue" page.
        await openTitlePage(screen, article.id);
        await screen.openIssuePage();
        await screen.assignIssueOnPage('Assign to Issue', NEXT_LABEL);
        await screen.expectIssueSentence(assignedTo(NEXT_LABEL), 'Change Issue');

        // The issue deleted in a second tab under the open workflow: the
        // window refuses (Rules 4, 7).
        await openTitlePage(screen, article.id);
        await screen.expectPublicationStatus('Unscheduled');
        const tab = await manager.page.context().newPage();
        await new IssuesScreen(tab, tag).deleteFuture(NEXT_LABEL);
        await tab.close();
        await screen.pressPublishDirect();
        await screen.expectRefusal(['The publication must be assigned to an issue before it can be published.']);
        await screen.closePublishWindow();

        // The workflow opened again: the issue is asked for, and the list is
        // the blank line alone (Rules 7, 15; Fields).
        await screen.close();
        const dash = new EditorialDashboardPage(manager.page, tag);
        await dash.openView('Active submissions');
        await screen.openFromRow(await dash.findRowByTag(article.title), article.id);
        await screen.selectPage('Title & Abstract');
        await screen.pressPublishForIssue();
        await expect.poll(() => screen.issueOptions(), {timeout: 30_000}).toEqual(['']);

        // An untouched "Save" is refused; closed, nothing is published
        // (Rules 3c, 3d, 8, 15).
        await screen.saveIssueWindowRefused();
        await expect(screen.issueWindowFieldError()).toContainText(ISSUE_NOT_FOUND);
        await screen.closeIssueWindow();
        await screen.expectPublicationStatus('Unscheduled');
        await reader.expectNotFound(reader.url(article.id));
    });

    test('S17: a submission still in Review already offers the publish button', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s17', testInfo);
        const inReview = await seed(ojsApi, tag, {
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: 'reviewer.julia', status: 'accepted'}]}],
        });
        const inProduction = await seed(ojsApi, `${tag}c`, IN_PRODUCTION);
        const {page, screen} = await screenAs(asUser, appContext, 'manager.maya');

        // Control: in Production the publish button has "Preview" beside it,
        // and the header a Preview of its own (Actors row 4).
        await openTitlePage(screen, inProduction.id);
        await screen.expectPublishingControls(['Preview', 'Schedule For Publication']);
        await expect(screen.headerButton('Preview')).toBeVisible();

        // In Review the button is there, no "Preview" in either place
        // (Rule 2; Actors row 4).
        await openTitlePage(screen, inReview.id);
        await screen.expectStage('Review (Round 1)');
        await screen.expectPublishingControls(['Schedule For Publication']);
        await screen.expectHeaderButtons(['Activity Log', 'Library']);

        // The refusal (Rules 2, 4, 7).
        await screen.pressPublishAndPickIssue(PUBLISHED_LABEL);
        await screen.expectRefusal([NOT_IN_PRODUCTION]);
        await screen.closePublishWindow();
        await screen.expectPublicationStatus('Unscheduled');

        // The issue stays, so the refusal comes at once (Rule 3a).
        await screen.openIssuePage();
        await screen.expectIssueSentence(assignedTo(PUBLISHED_LABEL), 'Change Issue');
        await screen.pressPublishDirect();
        await screen.expectRefusal([NOT_IN_PRODUCTION]);
        await screen.closePublishWindow();

        // The issue taken off with the blank line; the sentence follows after
        // a reload, and the issue is asked for again (Rules 3a, 14, 14a).
        await screen.issueButton('Change Issue').click();
        await screen.expectIssueWindow();
        await screen.pickNoIssue();
        await screen.saveIssueWindow();
        await page.reload();
        await screen.expectOpen(inReview.id);
        await screen.openIssuePage();
        await screen.expectIssueSentence(NOT_ASSIGNED, 'Assign to Issue');
        await screen.pressPublishForIssue();
        await screen.closeIssueWindow();
    });

    test('S18: no file is sent from the Production stage into a version', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s18', testInfo);
        const article = await seed(ojsApi, tag, IN_PRODUCTION);
        const {screen} = await screenAs(asUser, appContext, 'manager.maya');

        await screen.gotoEditorial(article.id);
        await screen.selectStage('Production');
        const files = ['article.docx', 'notes.md'];
        for (const file of files) {
            await screen.uploadProductionReadyFile(path.join(FILES, file), file);
        }

        // Each row's whole menu: nothing in it sends the file to a version
        // (Rule 11e).
        for (const file of files) {
            await screen.expectProductionReadyFileMenu(file, ['Edit', 'More Information', 'Delete']);
        }
    });

    test('S19: an unauthenticated ORCID iD warns, and the publish goes through', async ({asUser, ojsApi, appContext, page}, testInfo) => {
        test.slow();
        const tag = makeTag('s19', testInfo);
        const names = await seedJournal(ojsApi, tag, {
            orcid: {enabled: true},
            issues: [{...BACK, published: true}],
        });
        const keys = {context: tag, submitter: names.author};
        const unauthenticated = {orcid: EXAMPLE_ORCID, orcidIsVerified: false};
        const warned = await seed(ojsApi, `${tag}a`, {...keys, ...IN_PRODUCTION, author: unauthenticated});
        const without = await seed(ojsApi, `${tag}b`, {...keys, ...IN_PRODUCTION});
        const declined = await seed(ojsApi, `${tag}c`, {...keys, decisions: ['initialDecline'], author: unauthenticated});
        const reader = new ReaderArticle(page, tag);
        const manager = await screenAs(asUser, appContext, names.manager, tag);
        const {screen} = manager;

        // Control: without an iD there is no warning (Rule 4).
        await openTitlePage(screen, without.id);
        await screen.pressPublishAndPickIssue(BACK_LABEL);
        await screen.expectConfirmation({sentence: publishesNow(BACK_LABEL), button: 'Publish'});
        await screen.closePublishWindow();

        // The warning stands over the go-ahead (Rules 3, 4).
        await openTitlePage(screen, warned.id);
        await screen.pressPublishAndPickIssue(BACK_LABEL);
        await screen.expectConfirmation({
            sentence: publishesNow(BACK_LABEL),
            button: 'Publish',
            warnings: [ORCID_WARNING],
        });

        // Published, and nothing repeats the warning (Rule 4).
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);
        await expect(manager.page.getByText(ORCID_WARNING)).toHaveCount(0);
        await reader.expectLive(reader.url(warned.id), warned.title);

        // Over a refusal the same warning comes first (Rules 4, 7).
        await openTitlePage(screen, declined.id);
        await screen.pressPublishAndPickIssue(BACK_LABEL);
        await screen.expectRefusal([ORCID_WARNING, DECLINED_REFUSED, NOT_IN_PRODUCTION]);
        await expect(screen.confirmationBody()).toHaveText(
            /The following issues were found, but will not prevent publishing.*Unauthenticated ORCiDs.*The following requirements must be met before this can be published\..*A declined submission/s
        );
        await screen.closePublishWindow();
    });

    test('S20: a verified ORCID iD on a member-API journal, published in an issue', async ({asUser, ojsApi, appContext, page, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s20', testInfo);
        const names = await seedJournal(ojsApi, tag, {
            orcid: {apiType: 'memberSandbox'},
            issues: [{...BACK, published: true}],
        });
        const article = await seed(ojsApi, `${tag}s`, {
            context: tag, submitter: names.author, ...IN_PRODUCTION,
            author: {orcid: EXAMPLE_ORCID, orcidIsVerified: true},
        });
        const reader = new ReaderArticle(page, tag);
        const {screen} = await screenAs(asUser, appContext, names.manager, tag);
        const to = `${names.author}@mail.test`;
        const emails = await pkpMail.count({to});

        // The window warns of nothing (Rules 4, 5; scenario 19 is the
        // control for the list).
        await openTitlePage(screen, article.id);
        await screen.pressPublishAndPickIssue(BACK_LABEL);
        await screen.expectConfirmation({sentence: publishesNow(BACK_LABEL), button: 'Publish'});

        // Published (Rules 4, 8).
        await screen.confirmPublishing('Publish');
        await screen.expectPublicationStatus('Published');
        await screen.expectPublishingControls(['Unpublish', 'Create New Version']);
        await reader.expectLive(reader.url(article.id), article.title);

        // No email about it: a new version's is the first to arrive (Side
        // effects).
        await screen.createNewVersion();
        await pkpMail.find({to, subject: NEW_VERSION_SUBJECT, contains: article.title});
        expect(await pkpMail.count({to}), 'emails to the Author').toBe(emails + 1);
    });

    test('S21: what the "Issue" page refuses', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s21', testInfo);
        // The limited assignment goes to the Section Editor of the other
        // section: the article's own is assigned as it is submitted, with the
        // role's defaults, and a second row for them is dropped.
        // A path is unique in the journal, so the scenario's words carry the tag.
        const firstPath = `first-path-${tag}`;
        const secondPath = `second-path-${tag}`;
        const takenPath = `taken-path-${tag}`;
        const article = await seed(ojsApi, tag, {
            ...IN_PRODUCTION, published: true, issue: PUBLISHED_ISSUE, urlPath: firstPath,
            participants: [{username: 'sectioneditor.ravi', role: 'sectionEditor', canChangeMetadata: false}],
        });
        await seed(ojsApi, `${tag}t`, {...IN_PRODUCTION, urlPath: takenPath});
        const {page, screen} = await screenAs(asUser, appContext, 'manager.maya');

        await openTitlePage(screen, article.id);
        await screen.createNewVersion();
        await screen.expectVersion(2);
        await screen.openIssuePage();

        // A day the calendar does not have: the mark, the notice, the foot
        // and the greyed "Save" (Fields).
        await screen.entryBox('datePublished').fill('2030-02-30');
        await screen.pressEntrySave(false);
        await expect(screen.formNotSavedNotice()).toBeVisible();
        await expect(screen.entryFieldError('datePublished')).toContainText(DATE_FORMAT);
        await expect(screen.primaryColumn()).toContainText('Please correct one error.');
        await expect(screen.primaryColumn().getByRole('button', {name: 'Jump to next error'})).toBeVisible();
        await expect(screen.pageSave()).toBeDisabled();

        // The box emptied is taken, and stays empty (Fields).
        await screen.saveEntry('datePublished', '');
        await page.reload();
        await screen.expectOpen(article.id);
        await screen.openIssuePage();
        await screen.expectVersion(2);
        await expect(screen.entryBox('datePublished')).toHaveValue('');

        // The paths it refuses (Fields).
        await screen.saveEntryRefused(
            'urlPath', takenPath, 'The URL path has already been used and can not be used again.'
        );
        await screen.saveEntryRefused('urlPath', '12', 'The URL path can not be a number.');
        await screen.saveEntryRefused('urlPath', 'a b', PATH_CHARACTERS);
        await screen.saveEntryRefused('urlPath', '-lead', PATH_CHARACTERS);

        // The path of the item's other version is taken (Fields).
        await screen.saveEntry('urlPath', secondPath);
        await screen.saveEntry('urlPath', firstPath);
        await page.reload();
        await screen.expectOpen(article.id);
        await screen.openIssuePage();
        await screen.expectVersion(2);
        await expect(screen.entryBox('urlPath')).toHaveValue(firstPath);

        // Without the right to change the publication: the boxes take text,
        // "Save" is greyed out; the manager's saves above are the control
        // (Actors row 7).
        const sectionEditor = await screenAs(asUser, appContext, 'sectioneditor.ravi');
        await openTitlePage(sectionEditor.screen, article.id);
        await sectionEditor.screen.openIssuePage();
        await sectionEditor.screen.expectVersion(2);
        await sectionEditor.screen.entryBox('pages').fill('33');
        await expect(sectionEditor.screen.entryBox('pages')).toHaveValue('33');
        await expect(sectionEditor.screen.pageSave()).toBeVisible();
        await expect(sectionEditor.screen.pageSave()).toBeDisabled();
    });
});
