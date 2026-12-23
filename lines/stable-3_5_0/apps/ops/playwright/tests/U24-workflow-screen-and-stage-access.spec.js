// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U24-workflow-screen-and-stage-access.spec.js
 *
 * Workflow screen & stage access — the OPS suite of stable-3_5_0, one test
 * per canonical scenario the spec runs on a preprint server, in its own
 * context (one stage, the "Preprint" group, Moderator and Preprint Server
 * Manager as the editorial roles, no Editor account): the common scenarios
 * 1, 5 to 8, 11, 14, 16 to 18 and 20, and the server's own 10 and 21. A
 * bullet badged {OJS} or {OJS OMP} inside one of them is not run here.
 * Scenarios 2, 3, 4, 9, 12, 13, 15 and 19 are the other apps'; the spec
 * names their absence or analogue here (OPS1), so no test stands in.
 * Spec: lines/stable-3_5_0/docs/specs/U24-workflow-screen-and-stage-access.md
 *
 * Not covered (register IDs; PRINCIPLES M3): A1, A3, A4, A5, A6, A8, A9,
 * A11, A12, A13, A16, A17, A18, A19, OPS3, OPS4, OPS6. (OMP* are the
 * press's.)
 *
 * Seeding: scenario endpoints only. S1, S5, S11 and S16's control run on
 * the read-only `publicknowledge` server with roster accounts:
 * `manager.maya` stands in for the spec's Editor, `author.alex` is the
 * Author, `reader.rosa` the Reader, `assistant.rita` the Editorial Board
 * Member. That server's section stores no abstract word limit, so none of
 * them opens "Title & Abstract" there. Every other test has a scratch
 * server of its own (`scratchServer()`), whose section has `wordCount: 0`,
 * with throwaway accounts: S14's "Declined" count and mailbox (A8) and
 * S21's role changes are then the test's alone, and `participants[]` is the
 * whole assignment. S1's second contributor is added on the "Contributors"
 * page (no seed key adds one). All tests run in the parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage, NO_ACCESS_TEXT, ACCESS_DENIED} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {RolesTab} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {EditorialDashboardPage} = require('../pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');
const {relationsControl} = require('../pages/PublicationPages.js');

const SERVER = 'publicknowledge';

/** The preprint server's single stage entry (Rule 7, OPS1). */
const OPS_STAGES = ['Production'];

/** The editorial roster of the "Preprint" group (Rule 10). */
const EDITORIAL_PAGES = [
    'Title & Abstract',
    'Contributors',
    'Metadata',
    'References',
    'Galleys',
    'Permissions & Disclosure',
    'Preprint entry',
];

/** The author's roster on a preprint server (Rule 10, OPS1). */
const AUTHOR_PAGES = [
    'Title & Abstract',
    'Contributors',
    'Metadata',
    'References',
    'Galleys',
    'Discussions',
];

/** The language line of a page or stage, with and without its link (Rules 14, 17). */
const LANGUAGE = 'Current Submission Language: English';
const LANGUAGE_CHANGE = `${LANGUAGE} Change`;

/** The left region's status line of version `version`, whole (Rule 17). */
function statusLine(status, version = 1) {
    return `Status: ${status} Version: ${version} All Versions Relations`;
}

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u24${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A preprint of `author.alex` on the seeded server. */
async function seed(opsApi, tag, extra = {}) {
    return await opsApi.createSubmission({
        tag,
        context: SERVER,
        submitter: 'author.alex',
        title: `Preprint ${tag}`,
        ...extra,
    });
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/**
 * A scratch preprint server at the path `tag`, its section with an abstract
 * word limit (Rule 11).
 */
async function scratchServer(opsApi, tag, users, extra = {}) {
    await opsApi.createContext({
        tag,
        sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}],
        users,
        ...extra,
    });
}

/** A page as a given user, plus the workflow page object for it. */
async function workflowAs(asUser, appContext, username, contextPath = SERVER) {
    const page = await (await asUser(username)).newPage();
    return {
        page,
        workflow: new WorkflowPage(page, contextPath, {appContext, labels: {publicationGroup: 'Preprint'}}),
    };
}

/** The address carries exactly this entry (Rule 12). */
async function expectMenuKey(workflow, key) {
    await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toBe(key);
}

/** The left region's items are exactly these, top to bottom (Rule 17). */
async function expectControlsLeft(workflow, items) {
    await expect.poll(() => workflow.controlsLeftItems(), {timeout: 30_000}).toEqual(items);
}

/** The group's pages are exactly these, in order (Rule 10). */
async function expectPages(workflow, pages) {
    await expect.poll(() => workflow.publicationPages(), {timeout: 30_000}).toEqual(pages);
}

/**
 * The header's "View" or "Preview": the preprint's public page opens in the
 * same tab (Rule 6).
 */
async function openPublicPage(workflow, label, title) {
    await workflow.headerButton(label).click();
    await workflow.page.waitForURL((url) => /\/preprint\/view\/\d+/.test(url.pathname), {
        waitUntil: 'commit',
        timeout: 30_000,
    });
    await expect(workflow.page.getByRole('heading', {name: title}).first()).toBeVisible({timeout: 30_000});
}

test.describe('workflow screen & stage access', () => {
    test('S1: open a preprint\'s workflow from the editorial dashboard', {tag: '@smoke'}, async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {submissionId} = await seed(opsApi, tag);

        // Given: a second contributor, added on the "Contributors" page.
        const {page, workflow} = await workflowAs(asUser, appContext, 'manager.maya');
        await workflow.gotoEditorial(submissionId);
        await workflow.addContributor({givenName: 'Zora', familyName: 'Second', email: `${tag}z@mail.test`});

        // "View" on the row (Rules 1, 12): the panel opens over the list and
        // the address carries the preprint's number.
        const dash = new EditorialDashboardPage(page, SERVER);
        await dash.gotoView('active');
        const row = await dash.findRowByTag(tag);
        await workflow.openFromRow(row, submissionId);
        expect(workflow.submissionIdFromUrl()).toBe(String(submissionId));

        // The header (Rules 4, 5, 6): the number, one underlined line with
        // the first contributor's name and "et al.", as in the list's row,
        // the full title, the bubble "Production", and "Preview" before
        // "Activity Log" and "Library" (OPS1).
        await expect(workflow.contributorsLine()).toHaveCount(1);
        await expect(workflow.contributorsLine()).toHaveText('Author et al.');
        await expect(workflow.titleLine()).toHaveText(`Preprint ${tag}`);
        await workflow.expectStage('Production');
        await workflow.expectHeaderButtons(['Preview', 'Activity Log', 'Library']);

        // The side menu (Rules 7, 9, 10): "Workflow" with "Production"
        // alone, striped; "Preprint" with its pages straight under it and
        // no entry that names a version.
        expect(await workflow.groupLabels()).toEqual(['Workflow', 'Preprint']);
        expect(await workflow.stageLabels()).toEqual(OPS_STAGES);
        expect(await workflow.stripedLabels()).toEqual(['Production']);
        await expectPages(workflow, EDITORIAL_PAGES);
        await expect(workflow.menu().getByRole('link', {name: /version/i})).toHaveCount(0);

        // The main column (Rule 7).
        await workflow.expectStageHeading('Production');

        // A group's heading (Rule 7): pressed, the stage folds away and the
        // main column stays; pressed again, the stage is back.
        await expect(workflow.panelTables().first()).toBeVisible();
        await workflow.pressGroup('Workflow');
        await workflow.expectGroupUnfolded('Workflow', false);
        await expect(workflow.stageLink('Production')).toHaveCount(0);
        await expect(workflow.pageLink('Title & Abstract')).toBeVisible();
        await workflow.expectStageHeading('Production');
        await expect(workflow.panelTables().first()).toBeVisible();
        await workflow.pressGroup('Workflow');
        await workflow.expectGroupUnfolded('Workflow', true);
        await expect(workflow.stageLink('Production')).toBeVisible();

        // Control (Rule 1): "Close": the list is back, the panel gone, and
        // the row's authors read as the header did.
        await workflow.close();
        await expect(dash.row(tag)).toBeVisible({timeout: 30_000});
        await expect(dash.row(tag)).toContainText('Author et al.');
    });

    test('S5: deep link and reload', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {submissionId} = await seed(opsApi, tag);

        // "Contributors": the address in a new tab opens straight on the
        // page (Rule 12).
        const {page, workflow} = await workflowAs(asUser, appContext, 'manager.maya');
        await workflow.gotoEditorial(submissionId);
        await workflow.selectPage('Contributors');
        await expectMenuKey(workflow, 'publication_contributors');
        const deepLink = page.url();
        const tab = await page.context().newPage();
        const tabWorkflow = new WorkflowPage(tab, SERVER, {
            appContext,
            labels: {publicationGroup: 'Preprint'},
        });
        await tab.goto(deepLink);
        await tabWorkflow.expectOpen(submissionId);
        await tabWorkflow.expectPageHeading('Contributors');
        await tabWorkflow.expectSelected('Contributors');
        await tab.close();

        // Reload: the same (Rule 12).
        await page.reload();
        await workflow.expectOpen(submissionId);
        await workflow.expectPageHeading('Contributors');
        await workflow.expectSelected('Contributors');

        // An entry that does not exist (Rules 11, 12): `nonsense` opens the
        // panel at its landing entry, "Workflow: Production", and the
        // address is rewritten to that entry.
        await page.goto(workflow.editorialUrl(submissionId, 'nonsense'));
        await workflow.expectOpen(submissionId);
        await workflow.expectStageHeading('Production');
        await workflow.expectSelected('Production');
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toMatch(/^workflow_\d+$/);

        // The browser's "Back" (Rule 12): opening the panel and moving
        // between its entries add nothing to the history, so one "Back"
        // closes the panel and goes to the page visited before the list,
        // here the profile. The dashboard's views add nothing either, so
        // that page is never one of them.
        await workflow.close();
        const dash = new EditorialDashboardPage(page, SERVER);
        await page.goto(workflow.contextUrl(SERVER, '/user/profile'));
        await dash.goto();
        await dash.openView('Assigned to me');
        await dash.openView('Active submissions');
        await workflow.openFromRow(await dash.findRowByTag(tag), submissionId);
        await workflow.selectPage('Contributors');
        await workflow.selectPage('Metadata');
        await expectMenuKey(workflow, 'publication_metadata');
        await page.goBack();
        await expect(page).toHaveURL(/\/user\/profile$/, {timeout: 30_000});
        await expect(page.getByRole('heading', {level: 1, name: 'Profile'})).toBeVisible({timeout: 30_000});
        await workflow.expectClosed();

        // Control (Rules 1, 12): opened once more, "Close": the address
        // loses both parts and the list is back.
        await workflow.gotoEditorial(submissionId);
        await workflow.expectStageHeading('Production');
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toMatch(/^workflow_\d+$/);
        await workflow.close();
        await expect.poll(() => workflow.submissionIdFromUrl(), {timeout: 30_000}).toBeNull();
        expect(workflow.menuKeyFromUrl()).toBeNull();
        await expect(dash.heading()).toBeVisible({timeout: 30_000});
    });

    test('S6: typed addresses forward', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const [managerName, authorName, strangerName] = ['mg', 'au', 'ax'].map((k) => `${tag}${k}`);
        await scratchServer(opsApi, tag, [
            user(managerName, 'Mira', 'Manager', ['manager']),
            user(authorName, 'Ada', 'Author', ['author']),
            user(strangerName, 'Sten', 'Stranger', ['author']),
        ]);
        const draftTitle = `Draft ${tag}`;
        const [{submissionId}, draft] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}s`, context: tag, submitter: authorName, title: `Preprint ${tag}`}),
            opsApi.createSubmission({
                tag: `${tag}dr`, context: tag, submitter: authorName, title: draftTitle, submitted: false,
            }),
        ]);

        // The editorial workflow address (Rule 2a): the dashboard opens on
        // "Assigned to me" with that preprint's panel open.
        const manager = await workflowAs(asUser, appContext, managerName, tag);
        await manager.workflow.gotoForwarding(manager.workflow.workflowAccessUrl(submissionId), submissionId);
        await expect(manager.page).toHaveURL(/\/dashboard\/editorial/);
        await manager.workflow.expectStageHeading('Production');
        await expect
            .poll(() => new URL(manager.page.url()).searchParams.get('currentViewId'), {timeout: 30_000})
            .toBe('assigned-to-me');
        expect(manager.workflow.submissionIdFromUrl()).toBe(String(submissionId));

        // The dashboard address for a draft (Rule 2c): the panel opens (its
        // bubble is no part of the check on a preprint server, OPS3).
        await manager.page.goto(manager.workflow.editorialUrl(draft.submissionId));
        await manager.workflow.expectOpen(draft.submissionId);
        await expect(manager.workflow.titleLine()).toHaveText(draftTitle);
        await manager.workflow.expectStageHeading('Production');

        // The draft's "Preview" (Rule 6): the public page in the same tab,
        // with the preview notice.
        await openPublicPage(manager.workflow, 'Preview', draftTitle);
        await expect(manager.workflow.previewNotice()).toBeVisible({timeout: 30_000});

        // The old author-dashboard address (Rules 2b, 11): My Submissions
        // with the panel open on "Preprint: Title & Abstract".
        const author = await workflowAs(asUser, appContext, authorName, tag);
        await author.workflow.gotoForwarding(author.workflow.authorDashboardUrl(submissionId), submissionId);
        await expect(author.page).toHaveURL(/\/dashboard\/mySubmissions/);
        await author.workflow.expectPageHeading('Title & Abstract');

        // The Author at the editorial addresses (Rules 2a, 3): turned away
        // by the stage's sentence, then by the role's, no panel at either.
        await author.workflow.expectAccessDeniedPage(author.workflow.workflowAccessUrl(submissionId), NO_ACCESS_TEXT);
        await author.workflow.expectAccessDeniedPage(author.workflow.editorialUrl(submissionId), ACCESS_DENIED.role);

        // A stranger Author at the old author-dashboard address (Rule 2b).
        const stranger = await workflowAs(asUser, appContext, strangerName, tag);
        await stranger.workflow.expectAccessDeniedPage(
            stranger.workflow.authorDashboardUrl(submissionId),
            NO_ACCESS_TEXT
        );

        // Control (Rule 2b): the Manager at the author-dashboard address.
        await manager.workflow.expectAccessDeniedPage(
            manager.workflow.authorDashboardUrl(submissionId),
            ACCESS_DENIED.notAuthor
        );
    });

    test('S7: the author\'s view', {tag: '@smoke'}, async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const [managerName, authorName, otherName] = ['mg', 'au', 'ax'].map((k) => `${tag}${k}`);
        await scratchServer(opsApi, tag, [
            user(managerName, 'Mira', 'Manager', ['manager']),
            user(authorName, 'Ada', 'Quill', ['author']),
            user(otherName, 'Otto', 'Other', ['author']),
        ]);
        const title = `Preprint ${tag}`;
        const [{submissionId}, other] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}s`, context: tag, submitter: authorName, title}),
            opsApi.createSubmission({tag: `${tag}b`, context: tag, submitter: otherName, title: `Other ${tag}`}),
        ]);

        // "View" on the row (Rules 4, 5, 6): the Author's name alone on the
        // contributors' line, "Library" and nothing else, "Production".
        const {page, workflow} = await workflowAs(asUser, appContext, authorName, tag);
        const mySub = new MySubmissionsPage(page, tag);
        await mySub.goto();
        await workflow.openFromRow(await mySub.findRowByTag(tag), submissionId);
        await expect(workflow.contributorsLine()).toHaveText('Quill');
        await expect(workflow.headerButton('Library')).toBeVisible();
        await workflow.expectHeaderButtons(['Library']);
        await workflow.expectStage('Production');

        // No "Workflow" group; the panel lands on "Preprint: Title &
        // Abstract" (OPS1).
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectSelected('Title & Abstract');
        expect(await workflow.groupLabels()).toEqual(['Preprint']);

        // The "Preprint" group (Rules 9, 10): the author's roster whole, so
        // nothing production-only.
        await expectPages(workflow, AUTHOR_PAGES);

        // "Title & Abstract" (Rule 17): no language line; the status line
        // with "Relations" after it; no publishing controls on the right.
        await workflow.selectPage('Title & Abstract');
        await expectControlsLeft(workflow, [statusLine('Unposted')]);
        await expect(relationsControl(page)).toBeVisible();
        await expect(workflow.languageLine()).toHaveCount(0);
        await expect(workflow.controlsRight()).toHaveCount(0);

        // Control (Rules 6, 10): the Manager on the same preprint has
        // "Activity Log" and "Preview", and "Permissions & Disclosure".
        const manager = await workflowAs(asUser, appContext, managerName, tag);
        await manager.workflow.gotoEditorial(submissionId);
        await manager.workflow.expectHeaderButtons(['Preview', 'Activity Log', 'Library']);
        await expect(manager.workflow.workflowGroup()).toBeVisible();
        await manager.workflow.selectPage('Permissions & Disclosure');
        await expectMenuKey(manager.workflow, 'publication_license');

        // An entry copied from that address (Rules 11, 12), added to the
        // Author's own: the panel opens at the landing entry and the
        // address is rewritten to it.
        await page.goto(workflow.authorUrl(submissionId, manager.workflow.menuKeyFromUrl()));
        await workflow.expectOpen(submissionId);
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectSelected('Title & Abstract');
        await expectMenuKey(workflow, 'publication_titleAbstract');

        // The other Author's preprint (Rule 3): the shell with the number
        // alone and the "Error" dialog, over My Submissions.
        await page.goto(workflow.authorUrl(other.submissionId));
        await workflow.expectErrorShell(other.submissionId, ACCESS_DENIED.role);
        await expect(page).toHaveURL(/\/dashboard\/mySubmissions/);

        // Control, continued (Rule 6): "Preview" opens the public page in
        // the same tab, with the preview notice.
        await openPublicPage(manager.workflow, 'Preview', title);
        await expect(manager.workflow.previewNotice()).toBeVisible({timeout: 30_000});
    });

    test('S8: a published preprint keeps its stage', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const [managerName, moderatorName, authorName] = ['mg', 'md', 'au'].map((k) => `${tag}${k}`);
        await scratchServer(opsApi, tag, [
            user(managerName, 'Mira', 'Manager', ['manager']),
            user(moderatorName, 'Mo', 'Moderator', ['sectionEditor']),
            user(authorName, 'Ada', 'Author', ['author']),
        ]);
        const title = `Preprint ${tag}`;
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}s`, context: tag, submitter: authorName, title, published: true,
            participants: [{username: moderatorName, role: 'sectionEditor'}],
        });

        // The published preprint (Rules 5, 6, 11, 17, 17f, 18a): "Published",
        // the three header buttons and no other, "Production" striped, the
        // landing on "Preprint: Title & Abstract", which has no language
        // line, "Status: Posted" and then "Version: 1", and "Unpost" and
        // "Create New Version" on the right.
        const {page, workflow} = await workflowAs(asUser, appContext, managerName, tag);
        await workflow.gotoEditorial(submissionId);
        await workflow.expectStage('Published');
        await workflow.expectHeaderButtons(['View', 'Activity Log', 'Library']);
        expect(await workflow.stripedLabels()).toEqual(['Production']);
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectSelected('Title & Abstract');
        await expectControlsLeft(workflow, [statusLine('Posted')]);
        await expect(workflow.languageLine()).toHaveCount(0);
        await workflow.expectPublishingControls(['Unpost', 'Create New Version']);

        // "Production" (Rules 15d, 16, 18a): the box above the stage's
        // panels, and "Post the preprint" still offered.
        await workflow.selectStage('Production');
        await workflow.expectStatus('Submission published.');
        await workflow.expectStatusAbovePanels('Status');
        await expect(workflow.actionButton('Post the preprint')).toBeVisible({timeout: 30_000});

        // The assigned Moderator (Rule 6; Actors rows 6, 7): the same three
        // buttons; "View" opens the public page in the same tab.
        const moderator = await workflowAs(asUser, appContext, moderatorName, tag);
        await moderator.workflow.gotoEditorial(submissionId);
        await moderator.workflow.expectStage('Published');
        await moderator.workflow.expectHeaderButtons(['View', 'Activity Log', 'Library']);
        await openPublicPage(moderator.workflow, 'View', title);

        // Control, before "Unpost" (Rules 6, 17): the Author, from My
        // Submissions: "Library" alone; "Status: Posted" with neither
        // "Unpost" nor "Create New Version".
        const author = await workflowAs(asUser, appContext, authorName, tag);
        const mySub = new MySubmissionsPage(author.page, tag);
        await mySub.goto();
        await mySub.openView('Published');
        await author.workflow.openFromRow(await mySub.findRowByTag(tag), submissionId);
        await author.workflow.expectStage('Published');
        await expect(author.workflow.headerButton('Library')).toBeVisible();
        await author.workflow.expectHeaderButtons(['Library']);
        await author.workflow.selectPage('Title & Abstract');
        await expectControlsLeft(author.workflow, [statusLine('Posted')]);
        await expect(author.workflow.dialog().getByRole('button', {name: 'Unpost', exact: true})).toHaveCount(0);
        await expect(
            author.workflow.dialog().getByRole('button', {name: 'Create New Version', exact: true})
        ).toHaveCount(0);

        // "Unpost" (Rules 17, 17a, 17d, 18c; Side effects): the bubble reads
        // "Production", "Preview" stands in place of "View", the page has
        // its language line with "Change" and "Status: Unposted", and on the
        // right "Preview" and "Post".
        await workflow.selectPage('Title & Abstract');
        await workflow.unpublish('Unpost');
        await workflow.expectStage('Production');
        await workflow.expectHeaderButtons(['Preview', 'Activity Log', 'Library']);
        await expectControlsLeft(workflow, [LANGUAGE_CHANGE, statusLine('Unposted')]);
        await expect(workflow.changeLanguageLink()).toBeVisible();
        await workflow.expectPublishingControls(['Preview', 'Post']);

        // "Production" no longer reads "Submission published." (the
        // stage's panel is the control of the read).
        await workflow.selectStage('Production');
        await expect(workflow.panelTables().first()).toBeVisible({timeout: 30_000});
        await workflow.expectNoStatusBox();
        await expect(workflow.primaryColumn()).not.toContainText('Submission published.');

        // Closed and opened again, it lands on "Production" (Rule 11).
        await workflow.selectPage('Title & Abstract');
        await workflow.close();
        await page.goto(workflow.editorialUrl(submissionId));
        await workflow.expectOpen(submissionId);
        await workflow.expectStageHeading('Production');
        await workflow.expectSelected('Production');
    });

    test('S10: the single-stage preprint workflow', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const [moderatorName, authorName] = ['md', 'au'].map((k) => `${tag}${k}`);
        await scratchServer(opsApi, tag, [
            user(moderatorName, 'Mo', 'Moderator', ['sectionEditor']),
            user(authorName, 'Ada', 'Author', ['author']),
        ]);
        const participants = [{username: moderatorName, role: 'sectionEditor'}];
        const [queued, declined] = await Promise.all([
            opsApi.createSubmission({
                tag: `${tag}q`, context: tag, submitter: authorName, title: `Queued ${tag}`, participants,
            }),
            opsApi.createSubmission({
                tag: `${tag}d`, context: tag, submitter: authorName, title: `Declined ${tag}`, participants,
                decisions: ['decline'],
            }),
        ]);

        // The queued preprint (Rules 7, 15): "Production" alone, striped;
        // "Workflow: Production" with its panel and no status box.
        const {page, workflow} = await workflowAs(asUser, appContext, moderatorName, tag);
        await workflow.gotoEditorial(queued.submissionId);
        await workflow.expectStage('Production');
        expect(await workflow.stageLabels()).toEqual(OPS_STAGES);
        expect(await workflow.stripedLabels()).toEqual(['Production']);
        await workflow.expectSelected('Production');
        await workflow.expectStageHeading('Production');
        await expect(workflow.panelTables().first()).toBeVisible({timeout: 30_000});
        await workflow.expectNoStatusBox();

        // The "Preprint" group (Rule 10): the roster whole, "Identifiers"
        // not in it.
        await expectPages(workflow, EDITORIAL_PAGES);
        await expect(workflow.pageLink('Identifiers')).toHaveCount(0);

        // "Title & Abstract" (Rule 17): the language line with "Change",
        // the status line with "Relations", and no publishing controls.
        await workflow.selectPage('Title & Abstract');
        await expectControlsLeft(workflow, [LANGUAGE_CHANGE, statusLine('Unposted')]);
        await expect(workflow.changeLanguageLink()).toBeVisible();
        await expect(relationsControl(page)).toBeVisible();
        await expect(workflow.controlsRight()).toHaveCount(0);

        // The declined preprint (Rules 5, 11; OPS2): "Declined", landing on
        // "Preprint: Title & Abstract", not on "Production".
        await workflow.gotoEditorial(declined.submissionId);
        await workflow.expectStage('Declined');
        await workflow.expectPageHeading('Title & Abstract');
        await expect.poll(() => workflow.selectedLabels(), {timeout: 30_000}).toEqual(['Title & Abstract']);

        // Control (OPS1): "Production" on it offers the stage's own
        // buttons, "Revert Decline" among them.
        await workflow.selectStage('Production');
        await expect(workflow.actionButton('Revert Decline')).toBeVisible({timeout: 30_000});
    });

    test('S11: refused at every door', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const {submissionId} = await seed(opsApi, tag);

        // The Reader at the three addresses (Rules 3, 2a, 2b), and at the My
        // Submissions address (Rule 3): turned away at each, no panel.
        const reader = (await workflowAs(asUser, appContext, 'reader.rosa')).workflow;
        await reader.expectAccessDeniedPage(reader.editorialUrl(submissionId), ACCESS_DENIED.role);
        await reader.expectAccessDeniedPage(reader.workflowAccessUrl(submissionId), NO_ACCESS_TEXT);
        await reader.expectAccessDeniedPage(reader.authorDashboardUrl(submissionId), ACCESS_DENIED.notAuthor);
        await reader.expectAccessDeniedPage(reader.authorUrl(submissionId), ACCESS_DENIED.role);

        // The Editorial Board Member at the dashboard address (Rule 3,
        // OPS1): the panel with the number alone in its header and the
        // "Error" dialog with "OK".
        const member = (await workflowAs(asUser, appContext, 'assistant.rita')).workflow;
        await member.page.goto(member.editorialUrl(submissionId));
        await member.expectErrorShell(submissionId, ACCESS_DENIED.role);
        await expect(member.page).toHaveURL(/\/dashboard\/editorial/);

        // The Editorial Board Member at the older addresses (Rules 2a, 2b).
        await member.expectAccessDeniedPage(member.workflowAccessUrl(submissionId), NO_ACCESS_TEXT);
        await member.expectAccessDeniedPage(member.authorDashboardUrl(submissionId), ACCESS_DENIED.notAuthor);

        // Control (Rule 2c): the Manager typing the dashboard address gets
        // the panel with the preprint's header and no "Error" dialog.
        const manager = (await workflowAs(asUser, appContext, 'manager.maya')).workflow;
        await manager.page.goto(manager.editorialUrl(submissionId));
        await manager.expectOpen(submissionId);
        await expect(manager.contributorsLine()).toHaveText('Author');
        await expect(manager.titleLine()).toHaveText(`Preprint ${tag}`);
        await manager.expectStageHeading('Production');
        await expect(manager.errorDialog()).toHaveCount(0);
    });

    test('S14: delete a preprint and follow its stale addresses', async ({asUser, opsApi, appContext, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s14', testInfo);
        // A scratch preprint server the test alone feeds (the "Declined"
        // count is the side menu's): a throwaway Manager and Author, the
        // Author's declined preprint, their second, submitted one and an
        // unfinished draft of theirs.
        const managerName = `${tag}mg`;
        const authorName = `${tag}au`;
        const mailTo = `${authorName}@mail.test`;
        await scratchServer(opsApi, tag, [
            user(managerName, 'Mira', 'Manager', ['manager']),
            user(authorName, 'Ada', 'Author', ['author']),
        ]);
        const declinedTitle = `Declined ${tag}`;
        const secondTitle = `Second ${tag}`;
        const draftTitle = `Draft ${tag}`;
        const [declined, second, draft] = await Promise.all([
            opsApi.createSubmission({
                tag: `${tag}d`, context: tag, submitter: authorName, title: declinedTitle,
                decisions: ['decline'],
            }),
            opsApi.createSubmission({
                tag: `${tag}s`, context: tag, submitter: authorName, title: secondTitle,
            }),
            opsApi.createSubmission({
                tag: `${tag}dr`, context: tag, submitter: authorName, title: draftTitle,
                submitted: false,
            }),
        ]);
        const mailBefore = await pkpMail.count({to: mailTo});

        // The Manager's dashboard: "Declined" counts the one preprint.
        const manager = await workflowAs(asUser, appContext, managerName, tag);
        const dash = new EditorialDashboardPage(manager.page, tag);
        await dash.goto();
        await dash.expectViewCount('Declined', 1);

        // The declined preprint (Rules 5, 11, 12): bubble "Declined", the
        // panel landing on "Preprint: Title & Abstract" with "Production"
        // striped (OPS2); select "Production" and
        // note the address.
        await manager.workflow.gotoEditorial(declined.submissionId);
        await manager.workflow.expectStage('Declined');
        await manager.workflow.expectPageHeading('Title & Abstract');
        await manager.workflow.expectStriped('Production');
        await manager.workflow.selectStage('Production');
        await expect
            .poll(() => manager.workflow.menuKeyFromUrl(), {timeout: 30_000})
            .toMatch(/^workflow_\d+$/);
        const staleAddress = manager.page.url();
        expect(new URL(staleAddress).searchParams.get('workflowSubmissionId')).toBe(String(declined.submissionId));

        // Publishing it (Rule 18d): "Post" on "Title & Abstract" opens a
        // window that says only that a declined submission can not be
        // posted; closed, the bubble still reads "Declined".
        await manager.workflow.selectPage('Title & Abstract');
        await manager.workflow.publishingControl('Post').click();
        await manager.workflow.expectPublishRefused(['A declined submission can not be posted.']);
        await manager.workflow.closePublishWindow();
        await manager.workflow.expectStage('Declined');
        await manager.workflow.selectStage('Production');

        // "Delete", then "Cancel" (Rule 19): the dialog titled "Delete"
        // with its verbatim question, "Confirm" and then "Cancel" in red;
        // "Cancel" keeps the panel and the button.
        await manager.workflow.actionButton('Delete').click();
        const dialog = manager.workflow.confirmDialog('delete');
        await expect(dialog).toBeVisible({timeout: 30_000});
        await expect(dialog.getByRole('button')).toHaveText(['Confirm', 'Cancel']);
        await expect(dialog.getByRole('button', {name: 'Cancel', exact: true})).toHaveClass(/text-negative/);
        await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await manager.workflow.expectOpen(declined.submissionId);
        await expect(manager.workflow.actionButton('Delete')).toBeVisible();

        // "Delete", then "Confirm" (Rule 19; Side effects): the panel
        // closes, the address loses the submission part, the list is back,
        // the preprint is gone from "Declined" and the side menu's count is
        // one lower within a few seconds.
        await manager.workflow.deleteSubmission();
        expect(manager.workflow.submissionIdFromUrl()).toBeNull();
        await expect(dash.heading()).toBeVisible({timeout: 30_000});
        await dash.expectViewCount('Declined', 0);
        await dash.openView('Declined');
        await dash.expectViewHeading('Declined', 0);
        await expect(dash.emptyState()).toBeVisible({timeout: 30_000});
        await expect(dash.row(declinedTitle)).toHaveCount(0);

        // The author's mailbox (Side effects): no email has arrived (the
        // fresh recipient's count is the one taken after seeding).
        expect(await pkpMail.count({to: mailTo})).toBe(mailBefore);

        // The stale dashboard address (Rule 3): the shell with only the
        // number in its header and "Error" / "Invalid submission." with "OK".
        await manager.page.goto(staleAddress);
        await manager.workflow.expectErrorShell(declined.submissionId, ACCESS_DENIED.invalidSubmission);

        // The Author's draft (Rules 2c, 19): its dashboard address opens the
        // panel; every entry of the "Workflow" group ("Production" alone on
        // a preprint server) is selected in turn and none offers "Delete",
        // the button the declined preprint's "Production" offered above
        // (the positive control, PRINCIPLES M4). Each read settles on the
        // stage heading and the Participants list holding the Author. The
        // draft's decision buttons are A17 and are neither
        // pressed nor asserted.
        await manager.workflow.gotoEditorial(draft.submissionId);
        await manager.workflow.expectOpen(draft.submissionId);
        await expect(manager.workflow.titleLine()).toHaveText(draftTitle);
        await expect.poll(() => manager.workflow.stageLabels(), {timeout: 30_000}).toEqual(OPS_STAGES);
        for (const stage of OPS_STAGES) {
            await manager.workflow.selectStage(stage);
            await manager.workflow.expectSelected(stage);
            await expect(manager.workflow.secondaryColumn()).toContainText('Author', {timeout: 30_000});
            await expect(manager.workflow.actionButton('Delete')).toHaveCount(0);
            await expect(manager.workflow.dialog().getByRole('button', {name: 'Delete', exact: true})).toHaveCount(0);
        }

        // The Author at My Submissions for the deleted preprint (Rule 3):
        // the same shell and dialog over My Submissions.
        const author = await workflowAs(asUser, appContext, authorName, tag);
        await author.page.goto(author.workflow.authorUrl(declined.submissionId));
        await author.workflow.expectErrorShell(declined.submissionId, ACCESS_DENIED.invalidSubmission);
        await expect(author.page).toHaveURL(/\/dashboard\/mySubmissions/);

        // Control: the Author's second preprint at My Submissions opens
        // with its header (Rule 2c) and no "Error" dialog.
        await author.workflow.gotoAuthor(second.submissionId);
        await expect(author.workflow.titleLine()).toHaveText(secondTitle);
        await expect(author.workflow.contributorsLine()).toBeVisible();
        await expect(author.workflow.errorDialog()).toHaveCount(0);
    });

    test('S16: the publication pages follow the metadata options', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s16', testInfo);
        const [managerName, authorName] = ['mg', 'au'].map((k) => `${tag}${k}`);
        await scratchServer(
            opsApi,
            tag,
            [
                user(managerName, 'Mira', 'Manager', ['manager']),
                user(authorName, 'Ada', 'Author', ['author']),
            ],
            {metadata: {citations: 'off', dataAvailability: 'request'}}
        );
        const [{submissionId}, control] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}s`, context: tag, submitter: authorName, title: `Preprint ${tag}`}),
            seed(opsApi, `${tag}c`),
        ]);
        const without = (pages) => pages.filter((label) => label !== 'References');

        // The Manager's pages (Rule 10; Settings, "Workflow > Submission >
        // Metadata"): the roster without "References", and no page for the
        // option turned on.
        const manager = await workflowAs(asUser, appContext, managerName, tag);
        const dash = new EditorialDashboardPage(manager.page, tag);
        await dash.gotoView('active');
        await manager.workflow.openFromRow(await dash.findRowByTag(tag), submissionId);
        await expectPages(manager.workflow, without(EDITORIAL_PAGES));
        await expect(manager.workflow.pageLink('References')).toHaveCount(0);

        // The Author's view (Rule 10): no "References" either.
        const author = await workflowAs(asUser, appContext, authorName, tag);
        const mySub = new MySubmissionsPage(author.page, tag);
        await mySub.goto();
        await author.workflow.openFromRow(await mySub.findRowByTag(tag), submissionId);
        await expectPages(author.workflow, without(AUTHOR_PAGES));
        await expect(author.workflow.pageLink('References')).toHaveCount(0);

        // Control: on the seeded server, whose metadata options are the
        // install defaults, the Manager's group lists "References".
        const maya = await workflowAs(asUser, appContext, 'manager.maya');
        await maya.workflow.gotoEditorial(control.submissionId);
        await expectPages(maya.workflow, EDITORIAL_PAGES);
        await expect(maya.workflow.pageLink('References')).toBeVisible();
    });

    test('S17: a preprint with no editor assigned', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s17', testInfo);
        // A scratch preprint server, whose section names no Moderator: a
        // throwaway Manager assigned to neither preprint, a
        // throwaway Moderator assigned to the second alone, and the Author's
        // two queued preprints. The Moderator's bullet is {OJS OMP} (a
        // preprint server has no Copyeditor), so the Moderator only stands
        // as the second preprint's editor.
        const managerName = `${tag}mg`;
        const moderatorName = `${tag}md`;
        const authorName = `${tag}au`;
        await scratchServer(opsApi, tag, [
            user(managerName, 'Mira', 'Manager', ['manager']),
            user(moderatorName, 'Mo', 'Moderator', ['sectionEditor']),
            user(authorName, 'Ada', 'Author', ['author']),
        ]);
        const firstTitle = `First ${tag}a`;
        const secondTitle = `Second ${tag}b`;
        const [first, second] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}a`, context: tag, submitter: authorName, title: firstTitle}),
            opsApi.createSubmission({
                tag: `${tag}b`, context: tag, submitter: authorName, title: secondTitle,
                participants: [{username: moderatorName, role: 'sectionEditor'}],
            }),
        ]);
        const decisions = ['Post the preprint', 'Decline Submission'];

        // The Journal Manager on the first preprint, opened from the
        // editorial dashboard (Rules 11, 21, 21a): the panel lands on
        // "Production", whose decision area offers "Post the preprint" and
        // "Decline Submission". The Participants list holds the Author and
        // no Moderator (the given: no editor assigned).
        const manager = await workflowAs(asUser, appContext, managerName, tag);
        const dash = new EditorialDashboardPage(manager.page, tag);
        await dash.gotoView('active');
        await manager.workflow.openFromRow(await dash.findRowByTag(`${tag}a`), first.submissionId);
        await expect(manager.workflow.titleLine()).toHaveText(firstTitle);
        await manager.workflow.expectSelected('Production');
        await manager.workflow.expectStageHeading('Production');
        await expect(manager.workflow.actionButton(decisions[0])).toBeVisible({timeout: 30_000});
        await expect(manager.workflow.actionButton(decisions[1])).toBeVisible();
        await expect.poll(() => manager.workflow.actionButtonLabels(), {timeout: 30_000}).toEqual(decisions);
        await expect(manager.workflow.secondaryColumn()).toContainText('Author', {timeout: 30_000});
        await expect(manager.workflow.secondaryColumn()).not.toContainText('Moderator');

        // Control (Rule 21a): the second preprint, which has its Moderator,
        // offers the same two buttons on "Production".
        await manager.workflow.gotoEditorial(second.submissionId);
        await expect(manager.workflow.titleLine()).toHaveText(secondTitle);
        await manager.workflow.expectStageHeading('Production');
        await expect(manager.workflow.secondaryColumn()).toContainText('Moderator', {timeout: 30_000});
        await expect(manager.workflow.actionButton(decisions[0])).toBeVisible({timeout: 30_000});
        await expect(manager.workflow.actionButton(decisions[1])).toBeVisible();
        await expect.poll(() => manager.workflow.actionButtonLabels(), {timeout: 30_000}).toEqual(decisions);
    });

    test('S18: two versions of a published preprint', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s18', testInfo);
        const [managerName, authorName] = ['mg', 'au'].map((k) => `${tag}${k}`);
        await scratchServer(opsApi, tag, [
            user(managerName, 'Mira', 'Manager', ['manager']),
            user(authorName, 'Ada', 'Author', ['author']),
        ]);
        const title = `First ${tag}`;
        const secondVersionTitle = 'Second version title';
        const day = () => new Date().toISOString().slice(0, 10);
        const before = day();
        const [{submissionId}, queued] = await Promise.all([
            opsApi.createSubmission({tag: `${tag}p`, context: tag, submitter: authorName, title, published: true}),
            opsApi.createSubmission({tag: `${tag}q`, context: tag, submitter: authorName, title: `Queued ${tag}`}),
        ]);
        // The date of publishing, whichever side of midnight (UTC) it fell.
        const versionOne = new RegExp(`^Version 1: (${before}|${day()})$`);

        // "Create New Version" (Rules 5, 17, 17a, 17b, 17d, 17f): pressed on
        // "Contributors", it lands on "Preprint: Title & Abstract" of
        // version 2.
        const {page, workflow} = await workflowAs(asUser, appContext, managerName, tag);
        await workflow.gotoEditorial(submissionId);
        await workflow.expectStage('Published');
        await workflow.selectPage('Contributors');
        await workflow.createNewVersion();
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectSelected('Title & Abstract');
        await expectControlsLeft(workflow, [statusLine('Unpublished', 2)]);
        await expect(workflow.languageLine()).toHaveCount(0);
        await workflow.expectPublishingControls(['Preview', 'Post']);
        await workflow.expectStage('Published');

        // "All Versions" (Rules 4, 17a, 17b, 17c, 17f): the new title is in
        // the header; the list names both versions; version 1 reads
        // "Posted", offers "Unpost" alone and brings its own title back.
        await workflow.saveTitle(secondVersionTitle);
        await workflow.expectAllVersions([versionOne, 'Version 2: Unpublished']);
        await workflow.chooseVersion(1);
        await expectControlsLeft(workflow, [statusLine('Posted', 1)]);
        await workflow.expectPublishingControls(['Unpost']);
        await expect(workflow.titleLine()).toHaveText(title);

        // Reload on version 1 (Rule 12): the newest version again.
        await page.reload();
        await workflow.expectOpen(submissionId);
        await workflow.expectVersion(2);
        await expect(workflow.titleLine()).toHaveText(secondVersionTitle);

        // The Author's "All Versions" (Rules 17, 17c; Actors row 10): both
        // versions, and publishing controls on neither.
        const author = await workflowAs(asUser, appContext, authorName, tag);
        const mySub = new MySubmissionsPage(author.page, tag);
        await mySub.goto();
        await mySub.openView('Published');
        await author.workflow.openFromRow(mySub.row(String(submissionId)), submissionId);
        await author.workflow.selectPage('Title & Abstract');
        await author.workflow.expectVersion(2);
        await expect(author.workflow.controlsRight()).toHaveCount(0);
        await author.workflow.chooseVersion(1);
        await expect(author.workflow.titleLine()).toHaveText(title);
        await expect(author.workflow.controlsRight()).toHaveCount(0);

        // No version published any more (Rules 17, 17a, 17d, 18c): version 1
        // unposted reads "Unpublished", version 2 "Unposted" with "Preview"
        // and "Post" and still no language line; the bubble "Production".
        await workflow.chooseVersion(1);
        await workflow.unpublish('Unpost');
        await expectControlsLeft(workflow, [statusLine('Unpublished', 1)]);
        await workflow.chooseVersion(2);
        await expectControlsLeft(workflow, [statusLine('Unposted', 2)]);
        await expect(workflow.languageLine()).toHaveCount(0);
        await workflow.expectPublishingControls(['Preview', 'Post']);
        await workflow.expectStage('Production');

        // Control (Rules 17, 17a to 17c): the second preprint has its
        // language line with "Change", "Unposted", and one version.
        await workflow.gotoEditorial(queued.submissionId);
        await workflow.selectPage('Title & Abstract');
        await expectControlsLeft(workflow, [LANGUAGE_CHANGE, statusLine('Unposted', 1)]);
        await workflow.expectAllVersions([/^Version 1:/]);
    });

    test('S20: a manager\'s own declined preprint', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s20', testInfo);
        const [ownName, managerName] = ['ma', 'mg'].map((k) => `${tag}${k}`);
        await scratchServer(opsApi, tag, [
            user(ownName, 'Mara', 'Both', ['manager', 'author']),
            user(managerName, 'Mira', 'Manager', ['manager']),
        ]);
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}d`, context: tag, submitter: ownName, title: `Declined ${tag}`, decisions: ['decline'],
        });

        // Their own declined preprint (Actors row 9; Rules 9, 11, 20b): no
        // entry selected, nothing in the main column, no "Preprint" group.
        // "Production" shows its panel and the participants, and no
        // "Delete"; its decision button is A13's, left unpressed.
        const own = (await workflowAs(asUser, appContext, ownName, tag)).workflow;
        await own.page.goto(own.editorialUrl(submissionId));
        await own.expectOpen(submissionId);
        await own.expectStage('Declined');
        await own.expectNothingSelected();
        await own.expectNoPublicationGroup();
        await own.selectStage('Production');
        await expect(own.panelTables().first()).toBeVisible({timeout: 30_000});
        await expect(own.secondaryColumn()).toContainText('Author', {timeout: 30_000});
        await expect(own.dialog().getByRole('button', {name: 'Delete', exact: true})).toHaveCount(0);

        // Control (Actors, "Terms used below" and row 9; Rule 19): the other
        // manager's "Production" offers "Revert Decline" and "Delete".
        const manager = (await workflowAs(asUser, appContext, managerName, tag)).workflow;
        await manager.gotoEditorial(submissionId);
        await manager.selectStage('Production');
        await expect(manager.actionButton('Revert Decline')).toBeVisible({timeout: 30_000});
        await expect(manager.actionButton('Delete')).toBeVisible();
        await expect(manager.dialog().getByRole('button', {name: 'Delete', exact: true})).toHaveCount(1);
    });

    test('S21: a preprint server\'s roles and their "Production" box', async ({asUser, opsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s21', testInfo);
        const [managerName, moderatorName, memberName, authorName] = ['mg', 'md', 'eb', 'au'].map((k) => `${tag}${k}`);
        await scratchServer(opsApi, tag, [
            user(managerName, 'Mira', 'Manager', ['manager']),
            user(moderatorName, 'Mo', 'Moderator', ['sectionEditor']),
            user(memberName, 'Edda', 'Board', ['editorialBoardMember']),
            user(authorName, 'Ada', 'Author', ['author']),
        ]);
        const {submissionId} = await opsApi.createSubmission({
            tag: `${tag}s`, context: tag, submitter: authorName, title: `Preprint ${tag}`,
            participants: [
                {username: moderatorName, role: 'sectionEditor'},
                {username: memberName, role: 'editorialBoardMember'},
            ],
        });
        const managerPage = await (await asUser(managerName)).newPage();
        const roles = new RolesTab(managerPage, tag, {stages: OPS_STAGES});
        await roles.goto();
        /** Press a role's "Production" box: ticked before is unticked after. */
        const pressBox = async (role, ticked) => {
            await expect(roles.stageBox(role, 'Production')).toBeChecked({checked: !ticked});
            expect((await roles.pressStageBox(role, 'Production')).ok()).toBe(true);
            await expect(roles.stageBox(role, 'Production')).toBeChecked({checked: ticked});
        };

        // The Editorial Board Member by default (Actors, "Terms used below";
        // Rule 3; OPS1): the number alone under the "Error" dialog.
        const member = (await workflowAs(asUser, appContext, memberName, tag)).workflow;
        await member.page.goto(member.editorialUrl(submissionId));
        await member.expectErrorShell(submissionId, ACCESS_DENIED.role);

        // "Production" given to the Editorial Board Member (Settings, "Roles
        // configuration"; Actors rows 3, 4, 6, 7; Rules 10, 11, 16; OPS1).
        await pressBox('Editorial Board Member', true);
        await member.page.goto(member.editorialUrl(submissionId));
        await member.expectOpen(submissionId);
        await member.expectStageHeading('Production');
        await member.expectSelected('Production');
        await expect(member.actionButton('Post the preprint')).toBeVisible({timeout: 30_000});
        await member.expectHeaderButtons(['Preview', 'Library']);
        await expectPages(member, EDITORIAL_PAGES);
        await expect(member.errorDialog()).toHaveCount(0);

        // "Production" taken from the Moderator (Settings, "Roles
        // configuration").
        await pressBox('Moderator', false);
        const moderator = (await workflowAs(asUser, appContext, moderatorName, tag)).workflow;
        await moderator.page.goto(moderator.editorialUrl(submissionId));
        await moderator.expectErrorShell(submissionId, ACCESS_DENIED.role);

        // "Production" taken from the Author: the same on their own preprint.
        await pressBox('Author', false);
        const author = (await workflowAs(asUser, appContext, authorName, tag)).workflow;
        await author.page.goto(author.authorUrl(submissionId));
        await author.expectErrorShell(submissionId, ACCESS_DENIED.role);

        // Control (Rule 11): both boxes pressed again: the next opens land
        // where they do by default, with no dialog.
        await pressBox('Moderator', true);
        await pressBox('Author', true);
        await moderator.page.goto(moderator.editorialUrl(submissionId));
        await moderator.expectStageHeading('Production');
        await expect(moderator.titleLine()).toHaveText(`Preprint ${tag}`);
        await expect(moderator.errorDialog()).toHaveCount(0);
        await author.page.goto(author.authorUrl(submissionId));
        await author.expectPageHeading('Title & Abstract');
        await expect(author.titleLine()).toHaveText(`Preprint ${tag}`);
        await expect(author.errorDialog()).toHaveCount(0);
    });
});
