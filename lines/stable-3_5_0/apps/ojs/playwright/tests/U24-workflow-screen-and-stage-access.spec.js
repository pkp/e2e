// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U24-workflow-screen-and-stage-access.spec.js
 *
 * Workflow screen & stage access: the OJS suite of stable-3_5_0, one test
 * per canonical scenario the spec runs on OJS (S1, S5 to S8, S11, S14, S16
 * to S18 and S20 common; S2 to S4, S12, S13 and S19 OJS/OMP; S15 OJS alone;
 * 9 is OMP's, 10 and 21 are OPS's).
 * Spec: lines/stable-3_5_0/docs/specs/U24-workflow-screen-and-stage-access.md
 *
 * Deliberately NOT covered (register IDs; OMP* and OPS* are the press's and
 * the server's; the spec's Coverage section is the record of everything else
 * left out): A1, A3, A4, A5, A6, A8, A9, A11, A12, A13, A16, A17, A18, A19.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster are
 * read-only (A1, A7). Every test seeds its own submissions with unique tags
 * (M5) and drives roster accounts through `asUser`. Scratch journals with
 * throwaway accounts carry what the roster cannot or must not: S3's stage-set
 * change on the Roles screen (it reaches every Copyeditor of the journal at
 * once), S11's Editorial Board Member (no roster account holds it), S12's and
 * S20's manager with three roles and Production editor (A7), S13's second
 * submission (its assignments' flags must be the seed's alone), S14's
 * journal-wide "Declined" count, the settings S15 (`payments`) and S16
 * (`metadata`) seed through their passthrough keys, and S17's Section Editor
 * who also holds the Copyeditor role. Assignments are `participants[]`, the
 * row the "Assign" window writes. The one state no key reaches, S1's second
 * contributor, is added on the "Contributors" page.
 *
 * The mailbox read (S14) is a before/after count on the submitter's address
 * scoped by the seed tag, the "after" bounded by the response that would have
 * carried the mail (A8). Every refusal is read at the page or in the "Error"
 * dialog and paired with a positive control on the same page (M4, M6). Waits
 * are web-first (A5). Everything runs in the parallel `ojs` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage, ACCESS_DENIED} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {RolesTab} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {DecisionPage} = require('../pages/ReviewStagePages.js');
const {PublicationScreen} = require('../pages/PublicationMetadataPages.js');

const JOURNAL = 'publicknowledge';

/** OJS stage entries in workflow order (Rule 7). */
const OJS_STAGES = ['Submission', 'Review', 'Copyediting', 'Production'];

/** The "Publication" group without the production-only pages, and with them (Rule 10). */
const EDITORIAL_PAGES = ['Title & Abstract', 'Contributors', 'Metadata', 'References', 'JATS XML'];
const PRODUCTION_PAGES = ['Galleys', 'Permissions & Disclosure', 'Issue'];
const ALL_PAGES = [...EDITORIAL_PAGES, ...PRODUCTION_PAGES];

/** The language line every open stage begins with (Rule 14). */
const LANGUAGE_LINE = 'Current Submission Language: English';

/** The seeded journal's published issue and the one to come (seed-facts.md). */
const PUBLISHED_ISSUE = {volume: 1, number: 2, year: 2014};
const FUTURE_ISSUE = {volume: 2, number: 1, year: 2015};
const PUBLISHED_ISSUE_LABEL = 'Vol. 1 No. 2 (2014)';

/** The last window's sentences when a publishing is refused (Rule 18d). */
const NOT_IN_PRODUCTION =
    'The submission must be in the Copyediting or Production stages before it can be published.';
const DECLINED_REFUSED = 'A declined submission can not be published.';

/** Version 1's entry in "All Versions" once published: the date, whichever day it runs (Rule 17c). */
const VERSION_ONE_DATED = /^Version 1: \d{4}-\d{2}-\d{2}$/;

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u24${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** One review round with the default reviewer accepted (scenario footnote s). */
const ONE_ROUND = [{reviewers: [{username: 'reviewer.julia', status: 'accepted'}]}];

/** Two rounds: the second entry builds Round 2 (scenario 2). */
const TWO_ROUNDS = [
    {reviewers: [{username: 'reviewer.julia', status: 'accepted'}]},
    {reviewers: [{username: 'reviewer.paul', status: 'accepted'}]},
];

async function seed(ojsApi, tag, extra = {}) {
    return await ojsApi.createSubmission({
        tag,
        context: JOURNAL,
        submitter: 'author.alex',
        title: `Submission ${tag}`,
        ...extra,
    });
}

/** A submission in Review Round 1 (scenarios 2–4, 11). */
function inReview(extra = {}) {
    return {decisions: ['sendExternalReview'], reviewRounds: ONE_ROUND, ...extra};
}

/** A submission in Copyediting, or published from there with `published` (scenarios 7, 8, 19). */
function inCopyediting(extra = {}) {
    return {decisions: ['sendExternalReview', 'accept'], reviewRounds: ONE_ROUND, ...extra};
}

/** A submission that passed through Review into Production (scenarios 8, 13, 18). */
function inProduction(extra = {}) {
    return {decisions: ['sendExternalReview', 'accept', 'sendToProduction'], reviewRounds: ONE_ROUND, ...extra};
}

/** A page as a given user, plus the workflow page object for it. */
async function workflowAs(asUser, appContext, username, contextPath = JOURNAL) {
    const page = await (await asUser(username)).newPage();
    return {page, workflow: new WorkflowPage(page, contextPath, {appContext})};
}

/** The `currentViewId` the dashboard address carries right now, or null. */
function currentViewId(page) {
    return new URL(page.url()).searchParams.get('currentViewId');
}

/**
 * An open stage for a role whose stage set includes it (Rules 13, 14): the
 * language line first, no no-access box: the line is the positive control
 * for the box's absence.
 */
async function expectStageOpen(workflow) {
    await expect(workflow.languageLine()).toHaveText(LANGUAGE_LINE);
    await expect(workflow.noAccessBox()).toHaveCount(0);
}

/**
 * "Title & Abstract" as a reader without the publishing controls finds it
 * (Rule 17): the language line, with "Change" or without, and no right-hand
 * region. The line bounds the region's absence.
 */
async function expectTitlePageWithoutPublishing(workflow, {change}) {
    await workflow.selectPage('Title & Abstract');
    await expect(workflow.languageLine()).toContainText(LANGUAGE_LINE);
    await expect(workflow.changeLanguageLink()).toHaveCount(change ? 1 : 0);
    await workflow.expectPublicationStatus('Unscheduled');
    await expect(workflow.controlsRight()).toHaveCount(0);
}

/** A stage the submission has not reached, for an editorial reader: line, box, "Participants", no panels (Rules 14, 15a, 16). */
async function expectStageNotReached(workflow, stage) {
    await workflow.selectStage(stage);
    await expectStageOpen(workflow);
    await workflow.expectStatus(`The ${stage} stage has not yet been initiated.`);
    await expect(workflow.participantsHeading()).toBeVisible();
    await expect(workflow.panelTables()).toHaveCount(0);
}

test.describe('workflow screen & stage access', () => {
    test('S1: open a submission\'s workflow from the editorial dashboard', {tag: '@smoke'}, async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {submissionId} = await seed(ojsApi, tag);

        const {page, workflow} = await workflowAs(asUser, appContext, 'editor.diana');
        // The given's second contributor, on the "Contributors" page (no seed key on this version).
        await workflow.gotoEditorial(submissionId);
        await workflow.addContributor({givenName: 'Zora', familyName: 'Second', email: `${tag}z@mail.test`});

        // "View" on the row: the panel opens over the list and the address
        // names the submission (Rules 1, 12).
        const dash = new EditorialDashboardPage(page, JOURNAL);
        await dash.goto();
        const row = await dash.findRowByTag(tag);
        await expect(row).toContainText('Author et al.');
        await workflow.openFromRow(row, submissionId);
        expect(workflow.submissionIdFromUrl()).toBe(String(submissionId));

        // The header: the number (read by `openFromRow`), one underlined line
        // with the first contributor's name and "et al.", as the row has it,
        // the full title, the bubble, "Activity Log" and "Library" and neither
        // "View" nor "Preview" (Rules 4, 5, 6).
        await expect(workflow.contributorsLine()).toHaveText('Author et al.');
        await expect(workflow.titleLine()).toHaveText(`Submission ${tag}`);
        await workflow.expectStage('Submission');
        await workflow.expectHeaderButtons(['Activity Log', 'Library']);

        // The side menu: the four stages, the first striped; the pages
        // straight under "Publication", no version named (Rules 7, 9, 10).
        expect(await workflow.groupLabels()).toEqual(['Workflow', 'Publication']);
        expect(await workflow.stageLabels()).toEqual(OJS_STAGES);
        expect(await workflow.stripedLabels()).toEqual(['Submission']);
        expect(await workflow.publicationPages()).toEqual(ALL_PAGES);

        // The main column (Rule 7).
        await workflow.expectStageHeading('Submission');

        // A group's heading: pressed, the stages fold away and the main
        // column stays; pressed again, they are back (Rule 7).
        await workflow.pressGroup('Workflow');
        await workflow.expectGroupUnfolded('Workflow', false);
        await expect(workflow.stageLink('Submission')).toHaveCount(0);
        expect(await workflow.stageLabels()).toEqual([]);
        await workflow.expectStageHeading('Submission');
        await expect(workflow.panel('Submission Files')).toBeVisible();
        await workflow.pressGroup('Workflow');
        await workflow.expectGroupUnfolded('Workflow', true);
        await expect(workflow.stageLink('Submission')).toBeVisible();
        expect(await workflow.stageLabels()).toEqual(OJS_STAGES);

        // Control: "Close", and the list is back, the panel gone (Rule 1).
        await workflow.close();
        await expect(dash.row(tag)).toBeVisible({timeout: 30_000});
        expect(workflow.submissionIdFromUrl()).toBeNull();
    });

    test('S2: walk the stages of a submission in review', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const tag2 = makeTag('s2b', testInfo);
        const {submissionId} = await seed(ojsApi, tag, inReview());
        const {submissionId: roundTwoId} = await seed(ojsApi, tag2, {
            decisions: ['sendExternalReview'],
            reviewRounds: TWO_ROUNDS,
        });

        const {workflow} = await workflowAs(asUser, appContext, 'editor.diana');
        await workflow.gotoEditorial(submissionId);

        // Lands on Review Round 1 (Rule 11), headed for the round, with the
        // round's status box (Rule 15c); the bubble reads "Review (Round 1)"
        // (Rule 5); the round and its stage are striped (Rule 8).
        await workflow.expectStageHeading('Review (Round 1)');
        await workflow.expectSelected('Review Round 1');
        await expect(workflow.statusBox('Round 1 Status')).toBeVisible();
        await workflow.expectStage('Review (Round 1)');
        expect(await workflow.stripedLabels()).toEqual(['Review', 'Review Round 1']);

        // Submission: the language line as a read-out with no "Change" link
        // (Rule 14), a stage the submission moved beyond (Rule 15b), with
        // its panels below the box.
        await workflow.selectStage('Submission');
        await expect(workflow.languageLine()).toHaveText(LANGUAGE_LINE);
        await expect(workflow.changeLanguageLink()).toHaveCount(0);
        await workflow.expectStatus('The submission is currently in the Review stage.');
        await expect(workflow.panel('Submission Files')).toBeVisible();

        // Copyediting: not yet reached (Rules 15a, 16) — the same language
        // line, no panels, only the Participants list on the right.
        await workflow.selectStage('Copyediting');
        await expect(workflow.languageLine()).toHaveText(LANGUAGE_LINE);
        await workflow.expectStatus('The Copyediting stage has not yet been initiated.');
        await expect(workflow.participantsHeading()).toBeVisible();
        await expect(workflow.panelTables()).toHaveCount(0);

        // Production: the same box naming Production, the Participants list
        // alone: no panels and no "Schedule For Publication" (Rule 16).
        await workflow.selectStage('Production');
        await workflow.expectStatus('The Production stage has not yet been initiated.');
        await expect(workflow.actionButton('Schedule For Publication')).toHaveCount(0);
        await expect(workflow.participantsHeading()).toBeVisible();
        await expect(workflow.panelTables()).toHaveCount(0);

        // Control: on the Round 1 submission "Review Round 1" alone sits
        // under "Review", and its box is headed "Round 1 Status", not
        // "Status" (Rules 8, 15c).
        expect(await workflow.roundLabels()).toEqual(['Review Round 1']);
        await workflow.selectRound(1);
        await expect(workflow.statusBox('Round 1 Status')).toBeVisible();
        await expect(workflow.statusBox('Status')).toHaveCount(0);

        // The Round 2 submission: both rounds listed in order, the panel
        // lands on Round 2, striped together with "Review", and Round 1
        // reads the advanced sentence (Rules 8, 11, 15c).
        await workflow.gotoEditorial(roundTwoId);
        await workflow.expectStageHeading('Review (Round 2)');
        expect(await workflow.roundLabels()).toEqual(['Review Round 1', 'Review Round 2']);
        await workflow.expectSelected('Review Round 2');
        expect(await workflow.stripedLabels()).toEqual(['Review', 'Review Round 2']);
        await workflow.selectRound(1);
        await expect(workflow.anyStatusBox()).toContainText(
            'The submission has been advanced to the next round of review'
        );
    });

    test('S3: a stage outside the role\'s stage set', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const tag2 = makeTag('s3b', testInfo);
        const {submissionId} = await seed(
            ojsApi,
            tag,
            inReview({participants: [{username: 'copyeditor.carla', role: 'copyeditor'}]})
        );
        const {submissionId: otherId} = await seed(ojsApi, tag2, inReview());

        // Control first: the Editor sees the round's panels and the
        // "Publication" group with its pages (Rules 9, 13), the positive
        // control for every absence below (M4).
        const editor = await workflowAs(asUser, appContext, 'editor.diana');
        await editor.workflow.gotoEditorial(submissionId);
        await editor.workflow.expectStageHeading('Review (Round 1)');
        await expect(editor.workflow.panel('Reviewers')).toBeVisible();
        expect(await editor.workflow.publicationPages()).toEqual(ALL_PAGES);

        // The assigned Copyeditor lands on the round (Rule 11) and gets,
        // under its heading, the no-access box alone (Rule 13); the side menu
        // lists the stages and no "Publication" group, heading included
        // (Actors row 3; Rule 9).
        const {page, workflow} = await workflowAs(asUser, appContext, 'copyeditor.carla');
        await workflow.gotoEditorial(submissionId);
        await workflow.expectSelected('Review Round 1');
        await workflow.expectStageHeading('Review (Round 1)');
        await workflow.expectNoAccessOnly();
        expect(await workflow.stageLabels()).toEqual(OJS_STAGES);
        await workflow.expectNoPublicationGroup();

        // Submission: the same box under its own heading.
        await workflow.selectStage('Submission');
        await workflow.expectSelected('Submission');
        await workflow.expectNoAccessOnly();

        // Reload on "Submission": the panel reopens there, the box still the
        // whole answer, the address keeping the entry (Rule 12).
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toMatch(/^workflow_/);
        const submissionKey = workflow.menuKeyFromUrl();
        await page.reload();
        await workflow.expectOpen(submissionId);
        await workflow.expectSelected('Submission');
        await workflow.expectNoAccessOnly();
        expect(workflow.menuKeyFromUrl()).toBe(submissionKey);

        // Copyediting, the one stage in the Copyeditor's set: the language
        // line and the not-yet-reached box (Rules 14, 15a), a Participants
        // list without "Assign" whose menu on the Copyeditor's own name
        // offers "Notify" alone, no panels (Rule 16).
        await expectStageNotReached(workflow, 'Copyediting');
        await expect(workflow.participantsAssignButton()).toHaveCount(0);
        await new ParticipantsPanel(page, JOURNAL).expectMenu('Carla Copyeditor', ['Notify']);

        // The other submission's dashboard address: the shell with only the
        // number and the "Error" dialog; behind it the list shows its
        // "Assigned to me" view (Rule 3).
        await page.goto(workflow.editorialUrl(otherId));
        await workflow.expectErrorShell(otherId, ACCESS_DENIED.role);
        await expect.poll(() => currentViewId(page), {timeout: 30_000}).toBe('assigned-to-me');
        const dash = new EditorialDashboardPage(page, JOURNAL);
        await expect(dash.contentArea().locator('h1')).toContainText('Assigned to me');

        // The other submission's older address: an access-denied page, no
        // panel (Rule 2a; Actors row 1).
        await workflow.expectAccessDeniedPage(workflow.workflowAccessUrl(otherId), ACCESS_DENIED.stage);

        // The stage-set change and its undo run on a scratch journal: the
        // Roles screen's box reaches every Copyeditor of the journal at once.
        const ctx = `${tag}x`;
        const ctxManager = `${ctx}mg`;
        const ctxCopyeditor = `${ctx}ce`;
        await ojsApi.createContext({
            tag: ctx,
            users: [
                {username: ctxManager, roles: ['manager']},
                {username: ctxCopyeditor, roles: ['copyeditor']},
                {username: `${ctx}au`, roles: ['author']},
            ],
        });
        const {submissionId: scratchId} = await ojsApi.createSubmission({
            tag: `${ctx}a`,
            context: ctx,
            submitter: `${ctx}au`,
            title: `Submission ${ctx}a`,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: []}],
            participants: [{username: ctxCopyeditor, role: 'copyeditor'}],
        });
        const copyeditor = await workflowAs(asUser, appContext, ctxCopyeditor, ctx);
        const managerPage = await (await asUser(ctxManager)).newPage();
        const roles = new RolesTab(managerPage, ctx, {stages: OJS_STAGES});

        // Before: the scratch Copyeditor meets the same box on the round.
        await copyeditor.workflow.gotoEditorial(scratchId);
        await copyeditor.workflow.expectSelected('Review Round 1');
        await copyeditor.workflow.expectNoAccessOnly();
        await copyeditor.workflow.expectNoPublicationGroup();

        // "Review" added to the Copyeditor's stages on the Roles screen: the
        // next open lands on the round, which begins with the language line
        // and a "Round 1 Status" box above the round's panels; the no-access
        // box is gone and the "Publication" group is there (Settings, "Roles
        // configuration"; Actors rows 2, 3; Rules 9, 11, 13, 14, 15c).
        await roles.goto();
        const added = await roles.pressStageBox('Copyeditor', 'Review');
        expect(added.status(), 'assign-stage').toBe(200);
        expect(added.url()).toMatch(/\/assign-stage/);
        await copyeditor.workflow.gotoEditorial(scratchId);
        await copyeditor.workflow.expectSelected('Review Round 1');
        await copyeditor.workflow.expectStageHeading('Review (Round 1)');
        await expect(copyeditor.workflow.languageLine()).toHaveText(LANGUAGE_LINE);
        await copyeditor.workflow.expectStatusAbovePanels('Round 1 Status');
        await expect(copyeditor.workflow.noAccessBox()).toHaveCount(0);
        expect((await copyeditor.workflow.publicationPages())[0]).toBe('Title & Abstract');

        // "Review" taken away again: the next open is the one box once more
        // (Settings, "Roles configuration"; Rule 13).
        await roles.goto();
        const removed = await roles.pressStageBox('Copyeditor', 'Review');
        expect(removed.status(), 'unassign-stage').toBe(200);
        expect(removed.url()).toMatch(/\/unassign-stage/);
        await copyeditor.workflow.gotoEditorial(scratchId);
        await copyeditor.workflow.expectSelected('Review Round 1');
        await copyeditor.workflow.expectNoAccessOnly();
    });

    test('S4: the production-only pages', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const {submissionId} = await seed(
            ojsApi,
            tag,
            inReview({participants: [{username: 'assistant.rita', role: 'funding'}]})
        );

        // The Funding Coordinator (stage set Submission and Review) gets the
        // group without its production-only pages (Actors row 4; Rule 10) and
        // "Library" without "Activity Log" (Actors row 7).
        const funding = await workflowAs(asUser, appContext, 'assistant.rita');
        await funding.workflow.gotoEditorial(submissionId);
        await funding.workflow.expectStageHeading('Review (Round 1)');
        expect(await funding.workflow.publicationPages()).toEqual(EDITORIAL_PAGES);
        await funding.workflow.expectHeaderButtons(['Library']);

        // "Title & Abstract": the language line without "Change", under it
        // the status, the version and "All Versions", and no publishing
        // controls (Rules 9, 17, 17a to 17c).
        await expectTitlePageWithoutPublishing(funding.workflow, {change: false});
        expect(await funding.workflow.controlsLeftItems()).toEqual([
            LANGUAGE_LINE,
            'Status: Unscheduled Version: 1 All Versions',
        ]);

        // Control: the Journal Manager's group lists the production-only
        // pages as well; on "Title & Abstract" the line carries "Change" and
        // the right region offers "Schedule For Publication" without
        // "Preview" (Rules 10, 17, 17d).
        const manager = await workflowAs(asUser, appContext, 'manager.maya');
        await manager.workflow.gotoEditorial(submissionId);
        expect(await manager.workflow.publicationPages()).toEqual(ALL_PAGES);
        await manager.workflow.selectPage('Title & Abstract');
        await expect(manager.workflow.changeLanguageLink()).toBeVisible();
        await manager.workflow.expectPublishingControls(['Schedule For Publication']);

        // Publishing from Review: the issue window first, then the refusal;
        // the bubble stays (Rule 18d).
        await manager.workflow.publishingControl('Schedule For Publication').click();
        await new PublicationScreen(manager.page, JOURNAL).chooseIssueToSchedule(PUBLISHED_ISSUE_LABEL);
        await manager.workflow.expectPublishRefused([NOT_IN_PRODUCTION]);
        await manager.workflow.closePublishWindow();
        await manager.workflow.expectStage('Review (Round 1)');
    });

    test('S5: deep link and reload', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {submissionId} = await seed(ojsApi, tag);

        const {page, workflow} = await workflowAs(asUser, appContext, 'editor.diana');
        await workflow.gotoEditorial(submissionId);
        await workflow.selectPage('Contributors');

        // The address names the submission and the selected entry (Rule 12).
        await expect
            .poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000})
            .toBe('publication_contributors');
        const deepLink = page.url();

        // The same address in a new tab opens straight on the page.
        const tab = await page.context().newPage();
        const tabWorkflow = new WorkflowPage(tab, JOURNAL, {appContext});
        await tab.goto(deepLink);
        await tabWorkflow.expectOpen(submissionId);
        await tabWorkflow.expectPageHeading('Contributors');
        await tabWorkflow.expectSelected('Contributors');
        await tab.close();

        // Reload: the same.
        await page.reload();
        await workflow.expectOpen(submissionId);
        await workflow.expectPageHeading('Contributors');

        // An entry that does not exist: `nonsense` as the entry opens the
        // panel at its landing entry, "Workflow: Submission", and the
        // address is rewritten to that entry (Rules 11, 12).
        await page.goto(workflow.editorialUrl(submissionId, 'nonsense'));
        await workflow.expectOpen(submissionId);
        await workflow.expectStageHeading('Submission');
        await workflow.expectSelected('Submission');
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toMatch(/^workflow_\d+$/);

        // The browser's "Back": opening the panel and moving between its
        // entries add nothing to the history, so one "Back" closes the panel
        // and goes to the page visited before the list, here the profile
        // (Rule 12). The dashboard's views add nothing either, so that page
        // is never one of them.
        await workflow.close();
        const dash = new EditorialDashboardPage(page, JOURNAL);
        const before = workflow.contextUrl(JOURNAL, '/user/profile');
        await page.goto(before);
        await dash.goto();
        await dash.openView('Assigned to me');
        await dash.openView('Active submissions');
        await workflow.openFromRow(await dash.findRowByTag(tag), submissionId);
        await workflow.selectPage('Contributors');
        await workflow.selectPage('Metadata');
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toBe('publication_metadata');
        await page.goBack();
        await expect(page).toHaveURL(/\/user\/profile$/, {timeout: 30_000});
        await expect(page.getByRole('heading', {level: 1, name: 'Profile'})).toBeVisible({timeout: 30_000});
        await workflow.expectClosed();

        // Control: opened once more, "Close" takes both parts out of the
        // address and the list is back (Rules 1, 12).
        await workflow.gotoEditorial(submissionId);
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toMatch(/^workflow_\d+$/);
        await workflow.close();
        await expect(dash.heading()).toBeVisible({timeout: 30_000});
        expect(workflow.submissionIdFromUrl()).toBeNull();
        expect(workflow.menuKeyFromUrl()).toBeNull();
    });

    test('S6: typed addresses forward', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const draftTag = makeTag('s6d', testInfo);
        const {submissionId} = await seed(ojsApi, tag);
        const {submissionId: draftId} = await seed(ojsApi, draftTag, {submitted: false});

        // The Editor's `workflow/access` address forwards to the editorial
        // dashboard, "Assigned to me", with the panel open (Rule 2a).
        const editor = await workflowAs(asUser, appContext, 'editor.diana');
        await editor.workflow.gotoForwarding(editor.workflow.workflowAccessUrl(submissionId), submissionId);
        await expect(editor.page).toHaveURL(/\/dashboard\/editorial/);
        await editor.workflow.expectStageHeading('Submission');
        await expect.poll(() => currentViewId(editor.page), {timeout: 30_000}).toBe('assigned-to-me');
        expect(editor.workflow.submissionIdFromUrl()).toBe(String(submissionId));

        // The dashboard address for a draft: the panel opens, its bubble
        // reading "Incomplete" (Rules 2c, 5).
        await editor.workflow.gotoEditorial(draftId);
        await editor.workflow.expectStage('Incomplete');

        // The Author's old author-dashboard address forwards to My
        // Submissions with the panel open (Rule 2b).
        const author = await workflowAs(asUser, appContext, 'author.alex');
        await author.workflow.gotoForwarding(author.workflow.authorDashboardUrl(submissionId), submissionId);
        await expect(author.page).toHaveURL(/\/dashboard\/mySubmissions/);
        await author.workflow.expectStageHeading('Submission');

        // The Author at the editorial addresses: turned away at the page by
        // the stage gate on `workflow/access`, by the role gate on the
        // dashboard address (Rules 2a, 3).
        await author.workflow.expectAccessDeniedPage(
            author.workflow.workflowAccessUrl(submissionId),
            ACCESS_DENIED.stage
        );
        await author.workflow.expectAccessDeniedPage(
            author.workflow.editorialUrl(submissionId),
            ACCESS_DENIED.role
        );

        // A stranger Author at the old author-dashboard address (Rule 2b).
        const stranger = await workflowAs(asUser, appContext, 'author.bea');
        await stranger.workflow.expectAccessDeniedPage(
            stranger.workflow.authorDashboardUrl(submissionId),
            ACCESS_DENIED.stage
        );

        // Control: the Editor on the author-dashboard address (Rule 2b).
        await editor.workflow.expectAccessDeniedPage(
            editor.workflow.authorDashboardUrl(submissionId),
            ACCESS_DENIED.notAuthor
        );
    });

    test('S7: the author\'s view', {tag: '@smoke'}, async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const otherTag = makeTag('s7b', testInfo);
        const {submissionId} = await seed(ojsApi, tag, inCopyediting());
        const {submissionId: otherId} = await seed(ojsApi, otherTag, {submitter: 'author.bea'});

        const {page, workflow} = await workflowAs(asUser, appContext, 'author.alex');
        const mySub = new MySubmissionsPage(page, JOURNAL);
        await mySub.goto();
        const row = await mySub.findRowByTag(tag);
        await workflow.openFromRow(row, submissionId);

        // The header shows the Author's name alone, offers "Library" and
        // nothing else, and the bubble reads "Copyediting" (Rules 4, 5, 6).
        await expect(workflow.contributorsLine()).toHaveText('Author');
        await workflow.expectHeaderButtons(['Library']);
        await workflow.expectStage('Copyediting');

        // The Workflow group lists every stage (Rule 7); each opens with the
        // language line, none with the no-access box, none with a
        // Participants column (Rules 13, 14, 16).
        expect(await workflow.stageLabels()).toEqual(OJS_STAGES);
        for (const stage of ['Submission', 'Copyediting', 'Production']) {
            await workflow.selectStage(stage);
            await expectStageOpen(workflow);
            await expect(workflow.secondaryColumn()).toHaveCount(0);
        }
        await workflow.selectRound(1);
        await expectStageOpen(workflow);
        await expect(workflow.secondaryColumn()).toHaveCount(0);

        // The "Publication" group: the author's pages and nothing more
        // (Rules 9, 10).
        expect(await workflow.publicationPages()).toEqual([
            'Title & Abstract',
            'Contributors',
            'Metadata',
            'References',
            'Galleys',
        ]);

        // "Title & Abstract": no language line, the region being the status,
        // the version and "All Versions"; no publishing controls (Rule 17).
        await workflow.selectPage('Title & Abstract');
        await workflow.expectPublicationStatus('Unscheduled');
        await expect(workflow.languageLine()).toHaveCount(0);
        expect(await workflow.controlsLeftItems()).toEqual(['Status: Unscheduled Version: 1 All Versions']);
        await expect(workflow.controlsRight()).toHaveCount(0);

        // Control: the Editor on the same submission has "Activity Log" and
        // "Preview" in the header and "Permissions & Disclosure" in the
        // list (Rules 6, 10); its address names that entry once selected.
        const editor = await workflowAs(asUser, appContext, 'editor.diana');
        await editor.workflow.gotoEditorial(submissionId);
        await expect(editor.workflow.headerButton('Activity Log')).toBeVisible();
        await expect(editor.workflow.headerButton('Preview')).toBeVisible();
        await editor.workflow.selectPage('Permissions & Disclosure');
        const licenseKey = 'publication_license';
        await expect.poll(() => editor.workflow.menuKeyFromUrl(), {timeout: 30_000}).toBe(licenseKey);

        // An entry copied from the Editor's address: the Author's panel
        // opens at its landing entry, "Workflow: Copyediting", and the
        // address is rewritten (Rules 11, 12).
        await page.goto(workflow.authorUrl(submissionId, licenseKey));
        await workflow.expectOpen(submissionId);
        await workflow.expectStageHeading('Copyediting');
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toMatch(/^workflow_\d+$/);

        // The other Author's submission at the My Submissions address: the
        // shell and the "Error" dialog over My Submissions (Rule 3).
        await page.goto(workflow.authorUrl(otherId));
        await workflow.expectErrorShell(otherId, ACCESS_DENIED.role);
        await expect(page).toHaveURL(/\/dashboard\/mySubmissions/);

        // Control, continued: pressing "Preview" opens the submission's
        // public page in the same tab, carrying the preview notice (Rule 6).
        await editor.workflow.headerButton('Preview').click();
        await expect(editor.workflow.previewNotice()).toBeVisible({timeout: 30_000});
        await expect(editor.page).not.toHaveURL(/\/dashboard\//);
    });

    test('S8: a published submission keeps its stage', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const copyeditingTag = makeTag('s8c', testInfo);
        const scheduledTag = makeTag('s8s', testInfo);
        const {submissionId} = await seed(ojsApi, tag, inProduction({
            published: true,
            issue: PUBLISHED_ISSUE,
            participants: [
                {username: 'sectioneditor.ana', role: 'sectionEditor'},
                {username: 'layouteditor.leo', role: 'layoutEditor'},
                {username: 'copyeditor.carla', role: 'copyeditor'},
            ],
        }));
        const {submissionId: fromCopyeditingId} = await seed(ojsApi, copyeditingTag, inCopyediting({
            published: true,
            issue: PUBLISHED_ISSUE,
        }));
        const {submissionId: scheduledId} = await seed(ojsApi, scheduledTag, inProduction({
            published: true,
            issue: FUTURE_ISSUE,
        }));

        // The published submission: "Published", "View" and no button that
        // moves it, "Production" striped, landing on "Title & Abstract" with
        // no language line, its status and version, and "Unpublish" and
        // "Create New Version" (Rules 5, 6, 11, 17, 17f, 18a).
        const {page, workflow} = await workflowAs(asUser, appContext, 'manager.maya');
        await workflow.gotoEditorial(submissionId);
        await workflow.expectStage('Published');
        await workflow.expectHeaderButtons(['View', 'Activity Log', 'Library']);
        expect(await workflow.stripedLabels()).toEqual(['Production']);
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectPublicationStatus('Published');
        expect(await workflow.controlsLeftItems()).toEqual(['Status: Published Version: 1 All Versions']);
        await expect(workflow.languageLine()).toHaveCount(0);
        await workflow.expectPublishingControls(['Unpublish', 'Create New Version']);

        // "Production": "Submission published." above the panels, "Schedule
        // For Publication" still offered (Rules 15d, 16, 18a).
        await workflow.selectStage('Production');
        await workflow.expectStatus('Submission published.');
        await workflow.expectStatusAbovePanels('Status');
        await expect(workflow.actionButton('Schedule For Publication')).toBeVisible();

        // "Review Round 1": headed "Status", naming Production (Rule 15b).
        await workflow.selectRound(1);
        await workflow.expectStatus('The submission is currently in the Production stage.');
        await expect(workflow.statusBox('Round 1 Status')).toHaveCount(0);

        // The assigned Section Editor: "View", "Activity Log", "Library";
        // "View" opens the public page in the same tab (Rule 6; Actors rows
        // 6, 7).
        const section = await workflowAs(asUser, appContext, 'sectioneditor.ana');
        await section.workflow.gotoEditorial(submissionId);
        await section.workflow.expectHeaderButtons(['View', 'Activity Log', 'Library']);
        await section.workflow.headerButton('View').click();
        await expect(section.page.getByRole('heading', {level: 1, name: `Submission ${tag}`})).toBeVisible({timeout: 30_000});
        await expect(section.page).toHaveURL(/\/article\/view\//);

        // The assigned Layout Editor: "View" and "Library", no "Activity
        // Log"; the production-only pages too (Actors rows 3, 4, 7; Rule 10).
        const layout = await workflowAs(asUser, appContext, 'layouteditor.leo');
        await layout.workflow.gotoEditorial(submissionId);
        await layout.workflow.expectHeaderButtons(['View', 'Library']);
        expect(await layout.workflow.publicationPages()).toEqual(ALL_PAGES);

        // The assigned Copyeditor: header and side menu, no "Publication"
        // group, nothing selected, nothing in the main column; "Copyediting"
        // opens; an unknown entry in the address selects nothing and stays
        // there (Actors row 3; Rules 9, 11, 12, 15b).
        const copyeditor = await workflowAs(asUser, appContext, 'copyeditor.carla');
        await copyeditor.workflow.gotoEditorial(submissionId);
        await copyeditor.workflow.expectNoPublicationGroup();
        await copyeditor.workflow.expectNothingSelected();
        await copyeditor.workflow.selectStage('Copyediting');
        await copyeditor.workflow.expectSelected('Copyediting');
        await copyeditor.workflow.expectStatus('The submission is currently in the Production stage.');
        await copyeditor.page.goto(copyeditor.workflow.editorialUrl(submissionId, 'nonsense'));
        await copyeditor.workflow.expectOpen(submissionId);
        await copyeditor.workflow.expectNothingSelected();
        expect(copyeditor.workflow.menuKeyFromUrl()).toBe('nonsense');

        // Control, before the "Unpublish": its Author has "Library" and
        // nothing else, and "Status: Published" with no publishing control,
        // neither "Unpublish" nor "Create New Version" (Rules 6, 17).
        const author = await workflowAs(asUser, appContext, 'author.alex');
        await author.workflow.gotoAuthor(submissionId);
        await author.workflow.expectHeaderButtons(['Library']);
        await author.workflow.selectPage('Title & Abstract');
        await author.workflow.expectPublicationStatus('Published');
        await expect(author.workflow.controlsRight()).toHaveCount(0);

        // "Unpublish": the bubble names the stage, "Preview" replaces "View",
        // the page has its language line with "Change" again, "Unscheduled",
        // "Preview" and "Schedule For Publication"; "Production" loses its
        // box; reopened, the panel lands on "Production" (Rules 11, 17, 17a,
        // 17d, 18c; Side effects).
        await workflow.selectPage('Title & Abstract');
        await workflow.unpublish();
        await workflow.expectStage('Production');
        await workflow.expectHeaderButtons(['Preview', 'Activity Log', 'Library']);
        await workflow.expectPublicationStatus('Unscheduled');
        await expect(workflow.languageLine()).toContainText(LANGUAGE_LINE);
        await expect(workflow.changeLanguageLink()).toBeVisible();
        await workflow.expectPublishingControls(['Preview', 'Schedule For Publication']);
        await workflow.selectStage('Production');
        await expect(workflow.panelTables().first()).toBeVisible();
        await workflow.expectNoStatusBox();
        await workflow.close();
        const dash = new EditorialDashboardPage(page, JOURNAL);
        await dash.goto();
        await dash.openView('Active submissions');
        await workflow.openFromRow(await dash.findRowByTag(tag), submissionId);
        await workflow.expectStageHeading('Production');
        await workflow.expectSelected('Production');

        // The submission published from Copyediting: "Published" and "View",
        // but landing on "Copyediting", striped, with no status box, and
        // "Production" not yet initiated; a new version lands there again
        // (Rules 5, 6, 11, 17f, 18b).
        await workflow.gotoEditorial(fromCopyeditingId);
        await workflow.expectStage('Published');
        await workflow.expectHeaderButtons(['View', 'Activity Log', 'Library']);
        await workflow.expectStageHeading('Copyediting');
        expect(await workflow.stripedLabels()).toEqual(['Copyediting']);
        await expect(workflow.panelTables().first()).toBeVisible();
        await workflow.expectNoStatusBox();
        await workflow.selectStage('Production');
        await workflow.expectStatus('The Production stage has not yet been initiated.');
        await workflow.selectPage('Title & Abstract');
        await workflow.createNewVersion();
        await workflow.expectStageHeading('Copyediting');
        await workflow.expectSelected('Copyediting');

        // The scheduled submission: "Scheduled", "Preview", landing on "Title
        // & Abstract" with "Production" striped, "Preview" and "Unschedule"
        // (Rules 5, 6, 11, 17a, 17e).
        await workflow.gotoEditorial(scheduledId);
        await workflow.expectStage('Scheduled');
        await workflow.expectHeaderButtons(['Preview', 'Activity Log', 'Library']);
        await workflow.expectPageHeading('Title & Abstract');
        expect(await workflow.stripedLabels()).toEqual(['Production']);
        await workflow.expectPublicationStatus('Scheduled');
        await workflow.expectPublishingControls(['Preview', 'Unschedule']);
    });

    test('S11: refused at every door', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const {submissionId} = await seed(ojsApi, tag, inReview());

        // The Reviewer (the submission's own, accepted) at the three doors:
        // the role gate at the dashboard address, the stage gate at
        // `workflow/access`, the privileges text at the author-dashboard
        // address (Rules 2a, 2b, 3); the Reader's answers are the same three.
        // Neither holds the Author role, so the My Submissions address turns
        // them away as well (Rule 3).
        for (const username of ['reviewer.julia', 'reader.rosa']) {
            const {workflow} = await workflowAs(asUser, appContext, username);
            await workflow.expectAccessDeniedPage(workflow.editorialUrl(submissionId), ACCESS_DENIED.role);
            await workflow.expectAccessDeniedPage(workflow.workflowAccessUrl(submissionId), ACCESS_DENIED.stage);
            await workflow.expectAccessDeniedPage(workflow.authorDashboardUrl(submissionId), ACCESS_DENIED.notAuthor);
            await workflow.expectAccessDeniedPage(workflow.authorUrl(submissionId), ACCESS_DENIED.role);
        }

        // The Editorial Board Member, on a scratch journal (no roster account
        // holds the role on OJS): at the
        // dashboard address the panel opens with only the number and the
        // "Error" dialog (Actors, "Terms used below"; Rule 3); at
        // `workflow/access` the stage gate's page, at the author-dashboard
        // address the privileges text, neither with a panel (Rules 2a, 2b).
        const ctx = `${tag}x`;
        const board = `${ctx}eb`;
        await ojsApi.createContext({
            tag: ctx,
            users: [
                {username: board, roles: ['editorialBoardMember']},
                {username: `${ctx}au`, roles: ['author']},
            ],
        });
        const {submissionId: boardSubId} = await ojsApi.createSubmission({
            tag: `${ctx}a`,
            context: ctx,
            submitter: `${ctx}au`,
            title: `Submission ${ctx}a`,
        });
        const boardView = await workflowAs(asUser, appContext, board, ctx);
        await boardView.page.goto(boardView.workflow.editorialUrl(boardSubId));
        await boardView.workflow.expectErrorShell(boardSubId, ACCESS_DENIED.role);
        await boardView.workflow.expectAccessDeniedPage(
            boardView.workflow.workflowAccessUrl(boardSubId),
            ACCESS_DENIED.stage
        );
        await boardView.workflow.expectAccessDeniedPage(
            boardView.workflow.authorDashboardUrl(boardSubId),
            ACCESS_DENIED.notAuthor
        );

        // Control: an Editor typing the dashboard address gets the panel
        // with the submission's header (Rule 2c).
        const editor = await workflowAs(asUser, appContext, 'editor.diana');
        await editor.workflow.gotoEditorial(submissionId);
        await expect(editor.workflow.titleLine()).toHaveText(`Submission ${tag}`);
        await expect(editor.workflow.contributorsLine()).toBeVisible();
    });

    test('S12: a manager assigned in another role', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const threeRole = `${tag}ml`;
        const author = `${tag}au`;
        const reviewer = `${tag}rv`;
        const production = `${tag}pe`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: threeRole, roles: ['manager', 'layoutEditor', 'author']},
                {username: author, roles: ['author']},
                {username: reviewer, roles: ['externalReviewer']},
                // The Production editor, a manager-level group, assigned as
                // such to the first submission only.
                {username: production, roles: ['productionEditor']},
            ],
        });
        const round = [{reviewers: [{username: reviewer, status: 'accepted'}]}];
        const seedOn = (subTag, extra = {}) =>
            ojsApi.createSubmission({
                tag: subTag,
                context: tag,
                submitter: author,
                title: `Submission ${subTag}`,
                decisions: ['sendExternalReview'],
                reviewRounds: round,
                ...extra,
            });
        const {submissionId} = await seedOn(`${tag}a`, {
            participants: [
                {username: threeRole, role: 'layoutEditor'},
                {username: production, role: 'productionEditor'},
            ],
        });
        const {submissionId: otherId} = await seedOn(`${tag}b`);
        // The third: freshly submitted by the three-role account itself, its
        // one assignment the automatic Author one (a scratch journal
        // auto-assigns no editor).
        const {submissionId: ownId} = await ojsApi.createSubmission({
            tag: `${tag}c`,
            context: tag,
            submitter: threeRole,
            title: `Submission ${tag}c`,
            submitted: true,
        });
        // The fourth: in Production, the account assigned as Layout Editor.
        const {submissionId: productionId} = await seedOn(`${tag}d`, {
            decisions: ['sendExternalReview', 'accept', 'sendToProduction'],
            participants: [{username: threeRole, role: 'layoutEditor'}],
        });

        // Assigned as Layout Editor, the account is held to that role's
        // stage set (Actors row 2): the landing round shows the no-access
        // box alone, as do "Submission" and "Copyediting", and the side menu
        // has no "Publication" group (Actors row 3; Rules 9, 11, 13).
        const {workflow} = await workflowAs(asUser, appContext, threeRole, tag);
        await workflow.gotoEditorial(submissionId);
        await workflow.expectSelected('Review Round 1');
        await workflow.expectNoAccessOnly();
        await workflow.expectNoPublicationGroup();
        await workflow.select('Submission');
        await workflow.expectSelected('Submission');
        await workflow.expectNoAccessOnly();
        await workflow.select('Copyediting');
        await workflow.expectSelected('Copyediting');
        await workflow.expectNoAccessOnly();

        // "Production": the language line, the not-yet-reached box, the
        // Participants list, no panels (Rules 14, 15a, 16).
        await expectStageNotReached(workflow, 'Production');

        // The header: "Library" and no "Activity Log" (Actors row 7).
        await workflow.expectHeaderButtons(['Library']);

        // Layout Editor of a submission in Production: the panel lands there
        // with its panels; "Title & Abstract" has the language line without
        // "Change" and no publishing controls (Actors rows 2, 3; Rules 11, 17).
        await workflow.gotoEditorial(productionId);
        await workflow.expectStageHeading('Production');
        await workflow.expectSelected('Production');
        await expectStageOpen(workflow);
        await expect(workflow.panelTables().first()).toBeVisible();
        await expectTitlePageWithoutPublishing(workflow, {change: false});

        // Their own submission by the dashboard address: the editorial view
        // on "Submission", the language line above the stage's panels, a
        // Participants column without "Assign"; the header "Library" alone;
        // no "Publication" group (Actors rows 1–3; Rules 9, 11, 14, 20b).
        await workflow.gotoEditorial(ownId);
        await expect(workflow.page).toHaveURL(/\/dashboard\/editorial/);
        await workflow.expectSelected('Submission');
        await workflow.expectStageHeading('Submission');
        await expectStageOpen(workflow);
        await expect(workflow.panel('Submission Files')).toBeVisible();
        await expect(workflow.participantsHeading()).toBeVisible();
        await expect(workflow.participantsAssignButton()).toHaveCount(0);
        await workflow.expectHeaderButtons(['Library']);
        expect(await workflow.stageLabels()).toEqual(OJS_STAGES);
        await workflow.expectNoPublicationGroup();

        // Their own submission's later stages: the language line, the
        // not-yet-reached box, the Participants column, no panels and never
        // the no-access box (Rules 13, 15a, 16, 20b).
        await expectStageNotReached(workflow, 'Copyediting');
        await expectStageNotReached(workflow, 'Production');

        // Their own submission from My Submissions: the author's view, its
        // header "Library" alone, the "Publication" group with its pages; the
        // old author-dashboard address forwards to the same view (Actors row
        // 3; Rules 2b, 6, 9, 10, 20a). The group here is the positive control
        // for its absence in the editorial view above.
        for (const open of [
            () => workflow.gotoAuthor(ownId),
            () => workflow.gotoForwarding(workflow.authorDashboardUrl(ownId), ownId),
        ]) {
            await open();
            await expect(workflow.page).toHaveURL(/\/dashboard\/mySubmissions/);
            await workflow.expectHeaderButtons(['Library']);
            expect((await workflow.publicationPages())[0]).toBe('Title & Abstract');
        }

        // Their own submission's older addresses: the editorial workflow
        // address and every stage-naming address turn them away with the
        // stage gate's page (Rules 2a, 20d).
        const olderPaths = [
            `/workflow/access/${ownId}`,
            ...[1, 3, 4, 5].map((n) => `/workflow/index/${ownId}/${n}`),
            ...['submission', 'externalReview', 'editorial', 'production'].map(
                (word) => `/workflow/${word}/${ownId}`
            ),
        ];
        for (const path of olderPaths) {
            await workflow.expectAccessDeniedPage(workflow.contextUrl(tag, path), ACCESS_DENIED.stage);
        }

        // Control: the same account on the second submission, where it is a
        // plain manager, opens every stage without the box and gets
        // "Activity Log" (Actors rows 2, 7).
        await workflow.gotoEditorial(otherId);
        await workflow.selectStage('Submission');
        await expectStageOpen(workflow);
        await workflow.selectRound(1);
        await expectStageOpen(workflow);
        await workflow.selectStage('Copyediting');
        await expectStageOpen(workflow);
        await workflow.selectStage('Production');
        await expectStageOpen(workflow);
        await expect(workflow.headerButton('Activity Log')).toBeVisible();

        // Control, continued: its editorial workflow address and its
        // Production address forward to the editorial dashboard's "Assigned
        // to me" view with its panel open (Rules 2a, 20).
        for (const path of [`/workflow/access/${otherId}`, `/workflow/index/${otherId}/5`]) {
            await workflow.gotoForwarding(workflow.contextUrl(tag, path), otherId);
            await expect(workflow.page).toHaveURL(/\/dashboard\/editorial/);
            await expect.poll(() => currentViewId(workflow.page), {timeout: 30_000}).toBe('assigned-to-me');
            expect(workflow.submissionIdFromUrl()).toBe(String(otherId));
        }

        // The Production editor on the first submission, assigned as such:
        // held to that group's stage set (Actors, "Terms used below" and rows
        // 2, 3): no "Publication" group, the landing round and "Submission" the no-access box alone;
        // "Copyediting" and "Production" the language line, the
        // not-yet-reached box and the Participants list, no panels (Rules
        // 11, 13, 14, 15a, 16).
        const pe = await workflowAs(asUser, appContext, production, tag);
        await pe.workflow.gotoEditorial(submissionId);
        await pe.workflow.expectSelected('Review Round 1');
        await pe.workflow.expectNoAccessOnly();
        await pe.workflow.expectNoPublicationGroup();
        await pe.workflow.select('Submission');
        await pe.workflow.expectSelected('Submission');
        await pe.workflow.expectNoAccessOnly();
        await expectStageNotReached(pe.workflow, 'Copyediting');
        await expectStageNotReached(pe.workflow, 'Production');

        // The Production editor on the second submission, which nobody
        // assigned it to: the manager's screen, that is "Activity Log" and
        // "Library", every stage open without the box, the production-only
        // pages and the publishing controls (Actors, "Terms used below";
        // Rules 9, 10, 13, 17).
        await pe.workflow.gotoEditorial(otherId);
        await pe.workflow.expectHeaderButtons(['Activity Log', 'Library']);
        await pe.workflow.selectStage('Submission');
        await expectStageOpen(pe.workflow);
        await pe.workflow.selectRound(1);
        await expectStageOpen(pe.workflow);
        await pe.workflow.selectStage('Copyediting');
        await expectStageOpen(pe.workflow);
        await pe.workflow.selectStage('Production');
        await expectStageOpen(pe.workflow);
        expect(await pe.workflow.publicationPages()).toEqual(ALL_PAGES);
        await pe.workflow.selectPage('Title & Abstract');
        await pe.workflow.expectPublishingControls(['Schedule For Publication']);
    });

    test('S13: an assigned Section Editor\'s header and publication controls', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        const {submissionId} = await seed(
            ojsApi,
            tag,
            inProduction({participants: [{username: 'sectioneditor.ana', role: 'sectionEditor'}]})
        );

        // The header: "Preview", "Activity Log" and "Library" (Rule 6;
        // Actors row 7).
        const se = await workflowAs(asUser, appContext, 'sectioneditor.ana');
        await se.workflow.gotoEditorial(submissionId);
        await se.workflow.expectHeaderButtons(['Preview', 'Activity Log', 'Library']);

        // The stages: every one opens with the language line and none shows
        // the no-access box; "Production" offers "Schedule For Publication"
        // (Actors row 2; Rules 13, 14, 16).
        await se.workflow.selectStage('Submission');
        await expectStageOpen(se.workflow);
        await se.workflow.selectRound(1);
        await expectStageOpen(se.workflow);
        await se.workflow.selectStage('Copyediting');
        await expectStageOpen(se.workflow);
        await se.workflow.selectStage('Production');
        await expectStageOpen(se.workflow);

        await expect(se.workflow.actionButton('Schedule For Publication')).toBeVisible();

        // "Title & Abstract": the language line with "Change", "Status:
        // Unscheduled", no publishing controls (Rule 17).
        await expectTitlePageWithoutPublishing(se.workflow, {change: true});

        // The second submission, on a scratch journal: "Change" follows the
        // assignment's right to change the publication, not the role, and
        // none of the four has the publishing controls (Rule 17).
        const ctx = `${tag}x`;
        const people = [
            // The Section Editor without the right.
            {suffix: 'se', role: 'sectionEditor', flags: {canChangeMetadata: false}, change: false},
            // The Guest Editor.
            {suffix: 'ge', role: 'guestEditor', flags: {}, change: false},
            // The Copyeditor with the right.
            {suffix: 'ce', role: 'copyeditor', flags: {canChangeMetadata: true}, change: true},
            // The Editor limited to recommendations.
            {suffix: 'ed', role: 'editor', flags: {recommendOnly: true}, change: true},
        ];
        await ojsApi.createContext({
            tag: ctx,
            users: [
                ...people.map(({suffix, role}) => ({username: `${ctx}${suffix}`, roles: [role]})),
                {username: `${ctx}au`, roles: ['author']},
            ],
        });
        const {submissionId: secondId} = await ojsApi.createSubmission({
            tag: `${ctx}a`,
            context: ctx,
            submitter: `${ctx}au`,
            title: `Submission ${ctx}a`,
            decisions: ['sendExternalReview', 'accept'],
            participants: people.map(({suffix, role, flags}) => ({username: `${ctx}${suffix}`, role, ...flags})),
        });
        for (const {suffix, role, change} of people) {
            await test.step(role, async () => {
                const reader = await workflowAs(asUser, appContext, `${ctx}${suffix}`, ctx);
                await reader.workflow.gotoEditorial(secondId);
                await expectTitlePageWithoutPublishing(reader.workflow, {change});
            });
        }

        // Control: the Journal Manager on the first submission gets the
        // right-hand region, "Preview" and "Schedule For Publication" (Rules
        // 17, 17d).
        const manager = await workflowAs(asUser, appContext, 'manager.maya');
        await manager.workflow.gotoEditorial(submissionId);
        await manager.workflow.selectPage('Title & Abstract');
        await manager.workflow.expectPublishingControls(['Preview', 'Schedule For Publication']);
    });

    test('S14: delete a submission and follow its stale addresses', async ({asUser, ojsApi, appContext, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s14', testInfo);
        const secondTag = makeTag('s14b', testInfo);
        // A scratch journal: the side menu's "Declined" count read below is
        // journal-wide, and on the seeded journal other workers decline
        // submissions of their own meanwhile (ci-triage, 2026-09-15).
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        await ojsApi.createContext({
            tag,
            issues: [{...PUBLISHED_ISSUE, published: true}],
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
        });
        const seedOn = (subTag, extra = {}) =>
            ojsApi.createSubmission({
                tag: subTag,
                context: tag,
                submitter: author,
                title: `Submission ${subTag}`,
                ...extra,
            });
        const {submissionId} = await seedOn(tag, {decisions: ['initialDecline']});
        const {submissionId: secondId} = await seedOn(secondTag);
        // The same Author's unfinished draft.
        const draftTag = makeTag('s14d', testInfo);
        const {submissionId: draftId} = await seedOn(draftTag, {submitted: false});
        const authorMailbox = {to: `${author}@mail.test`, contains: tag};
        const mailBefore = await pkpMail.count(authorMailbox);

        // The declined submission: bubble "Declined", landing on
        // "Submission", striped (Rules 5, 11, 12); the address is noted.
        const {page, workflow} = await workflowAs(asUser, appContext, manager, tag);
        const dash = new EditorialDashboardPage(page, tag);
        await workflow.gotoEditorial(submissionId);
        await workflow.expectStage('Declined');
        await workflow.expectStageHeading('Submission');
        await workflow.expectSelected('Submission');
        await workflow.expectStriped('Submission');
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toMatch(/^workflow_/);
        const staleAddress = page.url();
        // The Manager's side menu: "Declined" counts the one submission.
        await dash.expectViewCount('Declined', 1);

        // Publishing it: the issue window first, then the refusal with both
        // sentences; the bubble stays (Rule 18d).
        await workflow.selectPage('Title & Abstract');
        await workflow.publishingControl('Schedule For Publication').click();
        await new PublicationScreen(page, tag).chooseIssueToSchedule(PUBLISHED_ISSUE_LABEL);
        await workflow.expectPublishRefused([DECLINED_REFUSED, NOT_IN_PRODUCTION]);
        await workflow.closePublishWindow();
        await workflow.expectStage('Declined');
        await workflow.selectStage('Submission');
        await expect.poll(() => page.url(), {timeout: 30_000}).toBe(staleAddress);

        // "Delete", then "Cancel" (Rule 19): the dialog titled "Delete"
        // with its verbatim question, "Confirm" and then "Cancel" in red;
        // "Cancel" keeps the panel and the button.
        await workflow.actionButton('Delete').click();
        const dialog = workflow.confirmDialog('delete');
        await expect(dialog).toBeVisible({timeout: 30_000});
        await expect(dialog.getByRole('button')).toHaveText(['Confirm', 'Cancel']);
        await expect(dialog.getByRole('button', {name: 'Cancel', exact: true})).toHaveClass(/text-negative/);
        await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await workflow.expectOpen(submissionId);
        await expect(workflow.actionButton('Delete')).toBeVisible();
        expect(page.url()).toBe(staleAddress);

        // "Delete", then "Confirm": the panel closes, the address loses the
        // submission part, the list is back refreshed, the submission gone
        // from "Declined", and the side menu's "Declined" count one lower
        // (Rule 19; Side effects).
        const reloaded = dash.listReload();
        await workflow.deleteSubmission();
        await reloaded;
        expect(workflow.submissionIdFromUrl()).toBeNull();
        await expect(dash.heading()).toBeVisible({timeout: 30_000});
        await dash.openView('Declined');
        await dash.searchFor(tag);
        await expect(dash.emptyState()).toBeVisible({timeout: 30_000});
        await expect(dash.row(tag)).toHaveCount(0);
        await dash.expectViewCount('Declined', 0);

        // The author's mailbox: nothing arrived — the count scoped to the
        // author's address and this seed's tag is unchanged, read after the
        // delete's response and the list's reload (Side effects, A8).
        expect(await pkpMail.count(authorMailbox)).toBe(mailBefore);

        // The stale dashboard address: the shell and "Error" / "Invalid
        // submission." (Rule 3).
        await page.goto(staleAddress);
        await workflow.expectErrorShell(submissionId, ACCESS_DENIED.invalidSubmission);

        // The Author's draft, typed at its dashboard address: the panel
        // opens; each entry of the "Workflow" group, selected in turn, is
        // open and offers no "Delete", the button the declined submission's
        // "Submission" entry offered above, read there by the same locator
        // (Rules 2c, 19; M4). The stage's decision buttons are left
        // unpressed and unasserted (A17).
        await workflow.gotoEditorial(draftId);
        await expect(workflow.titleLine()).toHaveText(`Submission ${draftTag}`);
        await expect(workflow.errorDialog()).toHaveCount(0);
        expect(await workflow.stageLabels()).toEqual(OJS_STAGES);
        for (const stage of OJS_STAGES) {
            await workflow.selectStage(stage);
            await workflow.expectSelected(stage);
            await expectStageOpen(workflow);
            await expect(workflow.actionButton('Delete')).toHaveCount(0);
        }

        // The Author at My Submissions: the same shell and dialog over My
        // Submissions (Rule 3).
        const authorView = await workflowAs(asUser, appContext, author, tag);
        await authorView.page.goto(authorView.workflow.authorUrl(submissionId));
        await authorView.workflow.expectErrorShell(submissionId, ACCESS_DENIED.invalidSubmission);
        await expect(authorView.page).toHaveURL(/\/dashboard\/mySubmissions/);

        // Control: the Author's second submission opens with its header
        // (Rule 2c).
        await authorView.workflow.gotoAuthor(secondId);
        await expect(authorView.workflow.titleLine()).toHaveText(`Submission ${secondTag}`);
        await expect(authorView.workflow.errorDialog()).toHaveCount(0);
    });

    test('S15: submission payments in the header', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s15', testInfo);

        /**
         * A scratch journal with submission payments set up (manual payment
         * with its instructions) at the given Article Processing Charge, and
         * a submission in Copyediting with its Copyeditor (scenario 15).
         */
        async function paymentsJournal(ctx, publicationFee) {
            await ojsApi.createContext({
                tag: ctx,
                payments: {
                    enabled: true,
                    currency: 'USD',
                    paymentPluginName: 'ManualPayment',
                    manualInstructions: `Pay by bank transfer, quoting ${ctx}.`,
                    publicationFee,
                },
                users: [
                    {username: `${ctx}mg`, roles: ['manager']},
                    {username: `${ctx}ce`, roles: ['copyeditor']},
                    {username: `${ctx}au`, roles: ['author']},
                ],
            });
            const {submissionId} = await ojsApi.createSubmission({
                tag: `${ctx}a`,
                context: ctx,
                submitter: `${ctx}au`,
                title: `Submission ${ctx}a`,
                decisions: ['sendExternalReview', 'accept'],
                participants: [{username: `${ctx}ce`, role: 'copyeditor'}],
            });
            return {submissionId, manager: `${ctx}mg`, copyeditor: `${ctx}ce`, author: `${ctx}au`};
        }

        const fee = `${tag}f`;
        const free = `${tag}z`;
        const charged = await paymentsJournal(fee, 50);
        const unpaid = await paymentsJournal(free, 0);

        // The Journal Manager's header: "Payments", "Preview", "Activity
        // Log", "Library", left to right (Rule 6; Settings, "Submission
        // payments").
        const manager = await workflowAs(asUser, appContext, charged.manager, fee);
        await manager.workflow.gotoEditorial(charged.submissionId);
        await manager.workflow.expectStage('Copyediting');
        await manager.workflow.expectHeaderButtons(['Payments', 'Preview', 'Activity Log', 'Library']);

        // The assigned Copyeditor's header: "Payments", "Preview", "Library",
        // no "Activity Log" (Actors rows "Payments", "View" / "Preview" and
        // "Activity Log").
        const copyeditor = await workflowAs(asUser, appContext, charged.copyeditor, fee);
        await copyeditor.workflow.gotoEditorial(charged.submissionId);
        await copyeditor.workflow.expectStage('Copyediting');
        await copyeditor.workflow.expectHeaderButtons(['Payments', 'Preview', 'Library']);

        // The Author's header from My Submissions: "Library" and nothing
        // else, no "Payments" (Actors row "Payments"; Rule 6).
        const author = await workflowAs(asUser, appContext, charged.author, fee);
        await author.workflow.gotoAuthor(charged.submissionId);
        await author.workflow.expectStage('Copyediting');
        await author.workflow.expectHeaderButtons(['Library']);

        // Control: the same set-up at an Article Processing Charge of 0 —
        // the Journal Manager's header has no "Payments" (Settings,
        // "Submission payments").
        const freeManager = await workflowAs(asUser, appContext, unpaid.manager, free);
        await freeManager.workflow.gotoEditorial(unpaid.submissionId);
        await freeManager.workflow.expectStage('Copyediting');
        await freeManager.workflow.expectHeaderButtons(['Preview', 'Activity Log', 'Library']);
    });

    test('S16: the publication pages follow the metadata options', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s16', testInfo);
        await ojsApi.createContext({
            tag,
            metadata: {citations: 'off', dataAvailability: 'request'},
            users: [
                {username: `${tag}mg`, roles: ['manager']},
                {username: `${tag}au`, roles: ['author']},
            ],
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag: `${tag}a`,
            context: tag,
            submitter: `${tag}au`,
            title: `Submission ${tag}a`,
        });
        const {submissionId: seededId} = await seed(ojsApi, `${tag}k`);

        // The Journal Manager's pages: no "References", and no page for the
        // option turned on (Rule 10; Settings, "Workflow > Submission >
        // Metadata").
        const manager = await workflowAs(asUser, appContext, `${tag}mg`, tag);
        await manager.workflow.gotoEditorial(submissionId);
        expect(await manager.workflow.publicationPages()).toEqual(ALL_PAGES.filter((p) => p !== 'References'));

        // The Author's view from My Submissions: no "References" either
        // (Rule 10).
        const author = await workflowAs(asUser, appContext, `${tag}au`, tag);
        await author.workflow.gotoAuthor(submissionId);
        expect(await author.workflow.publicationPages()).toEqual([
            'Title & Abstract',
            'Contributors',
            'Metadata',
            'Galleys',
        ]);

        // Control: on the seeded journal, at the install's metadata options,
        // the group lists "References" (Settings, "Workflow > Submission >
        // Metadata"; Rule 10).
        const seeded = await workflowAs(asUser, appContext, 'manager.maya');
        await seeded.workflow.gotoEditorial(seededId);
        expect(await seeded.workflow.publicationPages()).toEqual(ALL_PAGES);
    });

    test('S17: a submission with no editor assigned', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s17', testInfo);
        const manager = `${tag}mg`;
        const sectionEditor = `${tag}se`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: sectionEditor, roles: ['sectionEditor', 'copyeditor']},
                {username: `${tag}au`, roles: ['author']},
            ],
        });

        /** A submission in Copyediting with the Section Editor in the given role. */
        async function inCopyediting(suffix, role) {
            const {submissionId} = await ojsApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter: `${tag}au`,
                title: `Submission ${tag}${suffix}`,
                decisions: ['sendExternalReview', 'accept'],
                participants: [{username: sectionEditor, role}],
            });
            return submissionId;
        }
        // The first has its Section Editor as Copyeditor only, so no editor
        // is assigned to it; the second has the Section Editor as its editor.
        const noEditorId = await inCopyediting('a', 'copyeditor');
        const withEditorId = await inCopyediting('b', 'sectionEditor');

        /** Opened from the editorial dashboard, the panel lands on "Copyediting", open (Rules 11, 13, 14). */
        async function landsOnCopyediting(workflow, submissionId) {
            await workflow.gotoEditorial(submissionId);
            await workflow.expectSelected('Copyediting');
            await workflow.expectStageHeading('Copyediting');
            await expectStageOpen(workflow);
        }

        // The Journal Manager, assigned to neither, on the first submission:
        // "Send To Production" and "Cancel Copyediting" (Rules 11, 21, 21a).
        const mg = await workflowAs(asUser, appContext, manager, tag);
        await landsOnCopyediting(mg.workflow, noEditorId);
        await expect(mg.workflow.actionButton('Send To Production')).toBeVisible();
        await expect(mg.workflow.actionButton('Cancel Copyediting')).toBeVisible();

        // The Section Editor, assigned to the first only as its Copyeditor:
        // the same stage, open, offers no decision button, neither of the
        // two the Journal Manager found on this entry (Rules 11, 21b; the
        // sentence missing in their place is A16, not asserted).
        const se = await workflowAs(asUser, appContext, sectionEditor, tag);
        await landsOnCopyediting(se.workflow, noEditorId);
        await expect(se.workflow.actionButton('Send To Production')).toHaveCount(0);
        await expect(se.workflow.actionButton('Cancel Copyediting')).toHaveCount(0);
        await expect(se.workflow.actionItems().getByRole('button')).toHaveCount(0);

        // Control: the Journal Manager on the second submission, which has
        // its editor: "Copyediting" offers the same two buttons (Rule 21a).
        await landsOnCopyediting(mg.workflow, withEditorId);
        await expect(mg.workflow.actionButton('Send To Production')).toBeVisible();
        await expect(mg.workflow.actionButton('Cancel Copyediting')).toBeVisible();
    });

    test('S18: two versions of a published submission', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s18', testInfo);
        const secondTag = makeTag('s18b', testInfo);
        const {submissionId} = await seed(ojsApi, tag, inProduction({published: true, issue: PUBLISHED_ISSUE}));
        const {submissionId: secondId} = await seed(ojsApi, secondTag, inProduction());

        // "Create New Version", pressed on "Contributors": the panel lands on
        // "Title & Abstract" of version 2, which has no language line and
        // offers "Preview" and "Publish" and no "Create New Version"; the
        // submission is still published (Rules 5, 17, 17a, 17b, 17d, 17f).
        const {page, workflow} = await workflowAs(asUser, appContext, 'manager.maya');
        await workflow.gotoEditorial(submissionId);
        await workflow.selectPage('Contributors');
        await workflow.createNewVersion();
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectVersion(2);
        await workflow.expectPublicationStatus('Unpublished');
        await expect(workflow.languageLine()).toHaveCount(0);
        await workflow.expectPublishingControls(['Preview', 'Publish']);
        await workflow.expectStage('Published');

        // "All Versions": the new version's title shows in the header; the
        // list has both, oldest first; version 1 chosen, the page and the
        // header are version 1's (Rules 4, 17a, 17b, 17c, 17f).
        await workflow.saveTitle('Second version title');
        await workflow.expectAllVersions([VERSION_ONE_DATED, 'Version 2: Unpublished']);
        await workflow.chooseVersion(1);
        await workflow.expectPublicationStatus('Published');
        await workflow.expectPublishingControls(['Unpublish']);
        await expect(workflow.titleLine()).toHaveText(`Submission ${tag}`);

        // Reload on version 1: the newest is back (Rule 12).
        await page.reload();
        await workflow.expectOpen(submissionId);
        await workflow.expectPageHeading('Title & Abstract');
        await workflow.expectVersion(2);
        await expect(workflow.titleLine()).toHaveText('Second version title');

        // The Author's "All Versions": the newest first, version 1 by choice,
        // publishing controls on neither (Rules 17, 17c; Actors row 10).
        const author = await workflowAs(asUser, appContext, 'author.alex');
        await author.workflow.gotoAuthor(submissionId);
        await author.workflow.selectPage('Title & Abstract');
        await author.workflow.expectVersion(2);
        await expect(author.workflow.controlsRight()).toHaveCount(0);
        await author.workflow.chooseVersion(1);
        await author.workflow.expectPublicationStatus('Published');
        await expect(author.workflow.controlsRight()).toHaveCount(0);

        // No version published any more: version 1 "Unpublished", version 2
        // "Unscheduled" with "Preview" and "Schedule For Publication", still
        // without a language line; the bubble names the stage (Rules 17, 17a,
        // 17d, 18c).
        await workflow.chooseVersion(1);
        await workflow.unpublish();
        await workflow.expectVersion(1);
        await workflow.expectPublicationStatus('Unpublished');
        await workflow.chooseVersion(2);
        await workflow.expectPublicationStatus('Unscheduled');
        await workflow.expectPublishingControls(['Preview', 'Schedule For Publication']);
        await expect(workflow.languageLine()).toHaveCount(0);
        await workflow.expectStage('Production');

        // Control: the second submission, with one version, has its language
        // line with "Change" and lists that version (Rules 17, 17a to 17c).
        await workflow.gotoEditorial(secondId);
        await workflow.selectPage('Title & Abstract');
        await expect(workflow.languageLine()).toContainText(LANGUAGE_LINE);
        await expect(workflow.changeLanguageLink()).toBeVisible();
        await workflow.expectPublicationStatus('Unscheduled');
        await workflow.expectVersion(1);
        await workflow.expectAllVersions(['Version 1: Unscheduled']);
    });

    test('S19: a scheduled submission moved to another stage and back', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s19', testInfo);
        const secondTag = makeTag('s19b', testInfo);
        const {submissionId} = await seed(ojsApi, tag, inCopyediting({published: true, issue: FUTURE_ISSUE}));
        const {submissionId: secondId} = await seed(ojsApi, secondTag, inCopyediting());

        const {page, workflow} = await workflowAs(asUser, appContext, 'manager.maya');

        /** Press a decision on the open stage, walk its page to "Record Decision" and open the submission again. */
        async function recordAndReopen(id, decision) {
            await workflow.actionButton(decision).click();
            const wizard = new DecisionPage(page);
            await wizard.expectOpen(decision);
            await wizard.completeAll();
            await workflow.gotoEditorial(id);
        }

        // "Send To Production" from Copyediting: recorded; "Production" is
        // striped, the submission still scheduled, "Unschedule" still offered
        // (Rules 5, 7, 11, 17e, 18f).
        await workflow.gotoEditorial(submissionId);
        await workflow.expectStage('Scheduled');
        await workflow.expectStageHeading('Copyediting');
        await recordAndReopen(submissionId, 'Send To Production');
        await workflow.expectStage('Scheduled');
        expect(await workflow.stripedLabels()).toEqual(['Production']);
        await workflow.selectPage('Title & Abstract');
        await workflow.expectPublishingControls(['Preview', 'Unschedule']);

        // "Back To Copyediting" from Production: recorded as well (Rules 5,
        // 7, 17e, 18f).
        await workflow.selectStage('Production');
        await recordAndReopen(submissionId, 'Back To Copyediting');
        await workflow.expectStage('Scheduled');
        expect(await workflow.stripedLabels()).toEqual(['Copyediting']);
        await workflow.selectPage('Title & Abstract');
        await workflow.expectPublishingControls(['Preview', 'Unschedule']);

        // Control: the second submission, not scheduled, moves the same way
        // and offers "Schedule For Publication" (Rules 5, 7, 17d).
        await workflow.gotoEditorial(secondId);
        await workflow.expectStageHeading('Copyediting');
        await recordAndReopen(secondId, 'Send To Production');
        await workflow.expectStage('Production');
        expect(await workflow.stripedLabels()).toEqual(['Production']);
        await workflow.selectPage('Title & Abstract');
        await workflow.expectPublishingControls(['Preview', 'Schedule For Publication']);
    });

    test('S20: a manager\'s own submissions in review and declined', async ({asUser, ojsApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s20', testInfo);
        const threeRole = `${tag}ml`;
        const production = `${tag}pe`;
        await ojsApi.createContext({
            tag,
            users: [
                {
                    username: threeRole,
                    givenName: 'Mila',
                    familyName: 'Manager',
                    roles: ['manager', 'layoutEditor', 'author'],
                },
                {username: production, roles: ['productionEditor']},
                {username: `${tag}au`, roles: ['author']},
            ],
        });
        const seedOn = async (suffix, submitter, extra) => {
            const {submissionId} = await ojsApi.createSubmission({
                tag: `${tag}${suffix}`,
                context: tag,
                submitter,
                title: `Submission ${tag}${suffix}`,
                ...extra,
            });
            return submissionId;
        };
        // Both of their own: assigned as the Author alone.
        const roundId = await seedOn('r', threeRole, {
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: []}],
        });
        const declinedId = await seedOn('x', threeRole, {decisions: ['initialDecline']});
        const otherDeclinedId = await seedOn('y', `${tag}au`, {
            decisions: ['initialDecline'],
            participants: [{username: threeRole, role: 'layoutEditor'}],
        });

        // Their own round: the panel lands on it, with its panels. The
        // "Error" dialog over them (A12) is answered "OK" whenever it comes
        // and is not asserted, nor are the decision buttons (A13) (Rules 11,
        // 20b).
        const {page, workflow} = await workflowAs(asUser, appContext, threeRole, tag);
        await workflow.dismissErrorDialogsAsTheyCome();
        await workflow.gotoEditorial(roundId);
        await workflow.expectStageHeading('Review (Round 1)');
        await workflow.expectSelected('Review Round 1');
        await expectStageOpen(workflow);
        await expect(workflow.panel('Reviewers')).toBeVisible();

        // What works there: "Add discussion", a participant's "Notify" and
        // "Library" each open their own window (Rule 20c).
        const discussions = new DiscussionList(page, tag, {heading: 'Review Discussions'});
        await discussions.expectOpen();
        const discussion = await discussions.openAdd();
        await discussion.cancel();
        const notify = await new ParticipantsPanel(page, tag).openNotify('Mila Manager');
        await expect(notify.sentence('Mila Manager')).toBeVisible();
        await workflow.gotoEditorial(roundId);
        await workflow.openLibrary();
        await workflow.closeLibrary();

        // Their own declined submission: landing on "Submission" with no
        // "Delete" (Actors row 9; Rules 11, 20b). The second account below
        // finds the button with the same locator.
        await workflow.gotoEditorial(declinedId);
        await workflow.expectStage('Declined');
        await workflow.expectStageHeading('Submission');
        await expectStageOpen(workflow);
        await expect(workflow.panel('Submission Files')).toBeVisible();
        await expect(workflow.actionButton('Delete')).toHaveCount(0);

        // Layout Editor of a declined submission: the no-access box alone,
        // so no "Delete" (Actors row 9; Rule 13).
        await workflow.gotoEditorial(otherDeclinedId);
        await workflow.expectStageHeading('Submission');
        await workflow.expectNoAccessOnly();
        await expect(workflow.actionButton('Delete')).toHaveCount(0);

        // Control: the Production editor, assigned to neither, finds "Revert
        // Decline" and "Delete" on "Submission" of both (Actors, "Terms used
        // below" and row 9; Rule 19).
        const pe = await workflowAs(asUser, appContext, production, tag);
        for (const id of [declinedId, otherDeclinedId]) {
            await pe.workflow.gotoEditorial(id);
            await pe.workflow.expectStageHeading('Submission');
            await expect(pe.workflow.actionButton('Revert Decline')).toBeVisible();
            await expect(pe.workflow.actionButton('Delete')).toBeVisible();
        }
    });
});
