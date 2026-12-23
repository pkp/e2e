// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U24-workflow-screen-and-stage-access.spec.js
 *
 * Workflow screen & stage access — the OMP suite of stable-3_5_0, one test
 * per canonical scenario the spec runs on a press, in the press's own
 * context (Press Editor, monograph, series, the five-stage menu with
 * "Internal Review" skipped, the "Marketing" group, the press's page roster
 * and the header's "Monograph" work-type control): the common S1, S5–S8,
 * S11, S14, S16–S18 and S20, the journal-and-press S2–S4, S12, S13 and S19,
 * and the press's own S9. Scenarios 10 and 21 are a preprint server's, 15
 * a journal's.
 * Spec: lines/stable-3_5_0/docs/specs/U24-workflow-screen-and-stage-access.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out):
 * - 🐞 A5, A6, A9, A12, A13, A18, A19, OMP3;
 *   ❓ A1, A3, A4, A8, A16, A17.
 * Where a scenario passes one of them (S6 A3, S14 A17, S17 A16, S20 A12 and
 * A13) the test says what it leaves unread.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only (A1, A7). Every test seeds its own monographs with unique
 * tags (M5), on the seeded press in series `monographs` (whose submit-time
 * auto-assignment enrols the seeded editors, so the Press Editor's
 * "Assigned to me" view lists them), and opens every actor through
 * `asUser`. Review seeds go straight to External Review, so Internal Review
 * is the skipped stage. One state is made on screen: S1's second
 * contributor (no seed key adds one on this version).
 *
 * Scratch presses with throwaway accounts: S3's change to the Copyeditor's
 * stages (it reaches every Copyeditor of the press at once), S11's
 * Editorial Board Member (no roster account holds the role on a press),
 * S12's and S20's manager who is also Layout Editor and Author, S13's
 * second monograph (a series' own assignment would keep its flags), S14's
 * "Declined" count and mailbox, S16's metadata options and S17's monograph
 * with no editor. A scratch press's monographs name no series, so
 * `participants[]` is the whole assignment.
 *
 * Every refusal is read at the page or in the "Error" dialog; every absence
 * is read settled and paired with a positive control taken the same way
 * (M4, M6). S14's mailbox read is a before/after count on a throwaway
 * address, the "after" taken after the response that would have carried the
 * mail (A8). Waits are web-first (A5). Everything runs in the parallel
 * `omp` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {WorkflowPage, ACCESS_DENIED} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {RolesTab} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {ParticipantsPanel} = require('../../../../shared/playwright/pages/StageParticipantsPages.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {walkDecisionWizard} = require('../pages/ReviewStagePages.js');

const PRESS = 'publicknowledge';

/** The press's stage entries in workflow order (Rule 7). */
const OMP_STAGES = ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'];

/** The press's menu groups in order (Rule 7, OMP1). */
const OMP_GROUPS = ['Workflow', 'Marketing', 'Publication'];

/** The press's menu groups for a reader with no "Publication" group (Rules 9, 20b). */
const OMP_GROUPS_NO_PUBLICATION = ['Workflow', 'Marketing'];

/** The press's pages below the production gate, the author's roster too (Rule 10). */
const PRESS_PAGES_UNGATED = [
    'Title & Abstract',
    'Contributors',
    'Chapters',
    'Metadata',
    'Publication Formats',
    'References',
];

/** The press's production-only pages (Rule 10). */
const PRODUCTION_PAGES = ['Catalog Entry', 'Permissions & Disclosure'];

/** The press's full editorial roster for a role with Production access (Rule 10). */
const PRESS_PAGES_EDITORIAL = [...PRESS_PAGES_UNGATED, ...PRODUCTION_PAGES];

/** The language line every open stage begins with (Rule 14). */
const LANGUAGE_LINE = 'Current Submission Language: English';

/**
 * The press's work-type control, a header button reading "Monograph" that
 * every editorial view carries after "Library" (Rule 6); the author's view
 * lacks it.
 */
const WORK_TYPE = 'Monograph';

/** The last window's sentences when a publishing is refused (Rule 18d). */
const REFUSED = {
    stage: 'The submission must be in the Copyediting or Production stages before it can be published.',
    declined: 'A declined submission can not be published.',
};

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u24${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** One External Review round with the default external reviewer accepted (footnote s). */
const ONE_EXTERNAL_ROUND = [{stage: 'external', reviewers: [{username: 'reviewer.julia', status: 'accepted'}]}];

/** Two external rounds: the second entry builds Round 2 (fn-s, scenario 2). */
const TWO_EXTERNAL_ROUNDS = [
    {stage: 'external', reviewers: [{username: 'reviewer.julia', status: 'accepted'}]},
    {stage: 'external', reviewers: [{username: 'reviewer.paul', status: 'accepted'}]},
];

/**
 * A monograph on the press in series `monographs`: submit-time
 * auto-assignment enrols the series' seeded editors (editor.diana among
 * them), so the Press Editor's "Assigned to me" view lists it (S1, S5).
 */
async function seed(ompApi, tag, extra = {}) {
    return await ompApi.createSubmission({
        tag,
        context: PRESS,
        submitter: 'author.alex',
        title: `Submission ${tag}`,
        series: 'monographs',
        ...extra,
    });
}

/** A monograph in External Review Round 1, Internal Review skipped (scenarios 2–4, 9, 11). */
function inExternalReview(extra = {}) {
    return {decisions: ['sendExternalReview'], reviewRounds: ONE_EXTERNAL_ROUND, ...extra};
}

/** A monograph that passed through External Review into Copyediting (scenarios 7, 8, 19). */
function inCopyediting(extra = {}) {
    return {decisions: ['sendExternalReview', 'accept'], reviewRounds: ONE_EXTERNAL_ROUND, ...extra};
}

/** A monograph that passed through External Review into Production (scenarios 8, 13, 18). */
function inProduction(extra = {}) {
    return {
        decisions: ['sendExternalReview', 'accept', 'sendToProduction'],
        reviewRounds: ONE_EXTERNAL_ROUND,
        ...extra,
    };
}

/** A throwaway user spec for the context scenario. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/** A page as a given user, plus the workflow page object for it. */
async function workflowAs(asUser, appContext, username, contextPath = PRESS) {
    const page = await (await asUser(username)).newPage();
    return {page, workflow: new WorkflowPage(page, contextPath, {appContext})};
}

/** The `currentViewId` the dashboard address carries right now, or null. */
function currentViewId(page) {
    return new URL(page.url()).searchParams.get('currentViewId');
}

/** The entries listed directly under a stage entry (its review rounds), in order. */
async function entriesUnder(workflow, stageLabel) {
    const entries = await workflow.menuEntries();
    const start = entries.findIndex((e) => e.level === 2 && e.label === stageLabel);
    if (start < 0) return [];
    const out = [];
    for (const e of entries.slice(start + 1)) {
        if (e.level <= 2) break;
        out.push(e.label);
    }
    return out;
}

/**
 * A stage open for its reader (Rules 13, 14): the main column's first item
 * is the language line, a read-out with no "Change" link, and no no-access
 * box shows (the line is the positive control for the box's absence).
 */
async function expectStageOpen(workflow) {
    await expect(workflow.languageLine()).toHaveText(LANGUAGE_LINE, {timeout: 30_000});
    await expect(workflow.primaryColumn().locator(':scope > *').first()).toHaveText(LANGUAGE_LINE);
    await expect(workflow.noAccessBox()).toHaveCount(0);
}

/**
 * A stage the submission has not reached, for an editorial reader (Rules
 * 14, 15a, 16): the language line, the "not yet been initiated" box, the
 * "Participants" list, and no panel (every heading of the panel is read).
 */
async function expectStageNotReached(workflow, stage) {
    await expectStageOpen(workflow);
    await workflow.expectStatus(`The ${stage} stage has not yet been initiated.`);
    await workflow.expectPanelHeadings(['Status', 'Participants']);
    await expect(workflow.panelTables()).toHaveCount(0);
}

/** Every stage of a monograph in External Review or later, opened in turn without the no-access box (Rule 13). */
async function expectEveryStageOpen(workflow) {
    for (const stage of ['Submission', 'Internal Review']) {
        await workflow.selectStage(stage);
        await expectStageOpen(workflow);
    }
    await workflow.selectRound(1);
    await expectStageOpen(workflow);
    for (const stage of ['Copyediting', 'Production']) {
        await workflow.selectStage(stage);
        await expectStageOpen(workflow);
    }
}

/**
 * The publication page's left region (Rules 17, 17a–17c), whole and in
 * order: the language line first where the reader and the submission's state
 * give one (`change`: with its "Change" link; `null`: no line), then the one
 * line with the status, the version and "All Versions".
 */
async function expectLeftRegion(workflow, {status, version = 1, change = null}) {
    const line = `Status: ${status} Version: ${version} All Versions`;
    const language = change === null ? [] : [change ? `${LANGUAGE_LINE} Change` : LANGUAGE_LINE];
    await expect.poll(() => workflow.controlsLeftItems(), {timeout: 30_000}).toEqual([...language, line]);
    if (change === null) {
        await expect(workflow.languageLine()).toHaveCount(0);
    } else {
        await expect(workflow.changeLanguageLink()).toHaveCount(change ? 1 : 0);
    }
}

/**
 * The author's view of the reader's own monograph (S12, Rules 6, 9, 10,
 * 20a): the header "Library" alone, the groups "Workflow" and "Publication"
 * (no "Marketing", OMP1), the latter listing the author's roster.
 */
async function expectOwnAuthorView(workflow) {
    await workflow.expectHeaderButtons(['Library']);
    expect(await workflow.groupLabels()).toEqual(['Workflow', 'Publication']);
    expect(await workflow.publicationPages()).toEqual(PRESS_PAGES_UNGATED);
}

test.describe('workflow screen & stage access', () => {
    test('S1: open a monograph\'s workflow from the editorial dashboard', {tag: '@smoke'}, async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        const {submissionId} = await seed(ompApi, tag);

        // The given's second contributor, added on the "Contributors" page.
        const {page, workflow} = await workflowAs(asUser, appContext, 'editor.diana');
        await workflow.gotoEditorial(submissionId);
        await workflow.addContributor({givenName: 'Zora', familyName: 'Second', email: `${tag}z@mail.test`});

        // "View" on the row: the panel opens over the list and the address
        // records the open submission (Rules 1, 12).
        const dash = new EditorialDashboardPage(page, PRESS);
        await dash.goto();
        const row = await dash.findRowByTag(tag);
        expect(workflow.submissionIdFromUrl()).toBeNull();
        await workflow.openFromRow(row, submissionId);
        await expect.poll(() => workflow.submissionIdFromUrl(), {timeout: 30_000}).toBe(String(submissionId));

        // The header (Rule 4): number, the first contributor with "et al.",
        // full title, the stage bubble (Rule 5), and the buttons "Activity
        // Log" and "Library" (with the press's work-type control), neither
        // "View" nor "Preview" in Submission (Rule 6).
        await expect(workflow.contributorsLine()).toHaveText('Author et al.', {timeout: 30_000});
        await expect(workflow.titleLine()).toHaveText(`Submission ${tag}`);
        await workflow.expectStage('Submission');
        await workflow.expectHeaderButtons(['Activity Log', 'Library', WORK_TYPE]);

        // The side menu (Rules 7, 9, 10): the "Workflow" group with the
        // press's five stages in order, the first striped; the
        // "Publication" group with its pages straight under the heading,
        // and no entry that names a version.
        expect(await workflow.groupLabels()).toEqual(OMP_GROUPS);
        expect(await workflow.stageLabels()).toEqual(OMP_STAGES);
        expect(await workflow.stripedLabels()).toEqual(['Submission']);
        expect((await workflow.publicationPages()).slice(0, 2)).toEqual(['Title & Abstract', 'Contributors']);
        const entries = (await workflow.menuEntries()).map((e) => e.label);
        expect(entries.filter((label) => /version/i.test(label))).toEqual([]);

        // The main column is headed "Workflow: Submission" (Rule 7).
        await workflow.expectStageHeading('Submission');

        // The heading "Workflow", pressed: the stages fold away and the
        // main column stays; pressed again: they are back (Rule 7).
        await workflow.pressGroup('Workflow');
        await workflow.expectGroupUnfolded('Workflow', false);
        expect(await workflow.stageLabels()).toEqual([]);
        await workflow.expectStageHeading('Submission');
        await expect(workflow.panel('Submission Files')).toBeVisible();
        await workflow.pressGroup('Workflow');
        await workflow.expectGroupUnfolded('Workflow', true);
        expect(await workflow.stageLabels()).toEqual(OMP_STAGES);
        await workflow.expectStageHeading('Submission');

        // Control: "Close" brings the list back, its row naming the
        // contributors as the header did, and the address forgets the panel
        // (Rules 1, 4).
        await workflow.close();
        await expect(dash.row(tag)).toBeVisible({timeout: 30_000});
        await expect(dash.row(tag)).toContainText('Author et al.');
        expect(workflow.submissionIdFromUrl()).toBeNull();
    });

    test('S2: walk the stages of a monograph in external review', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const tag2 = makeTag('s2b', testInfo);
        const [{submissionId}, {submissionId: roundTwoId}] = await Promise.all([
            seed(ompApi, tag, inExternalReview()),
            seed(ompApi, tag2, {decisions: ['sendExternalReview'], reviewRounds: TWO_EXTERNAL_ROUNDS}),
        ]);

        const {workflow} = await workflowAs(asUser, appContext, 'editor.diana');
        await workflow.gotoEditorial(submissionId);

        // Lands on Review Round 1 under External Review (Rule 11), headed
        // for the round, with the round's status box (Rule 15c); the bubble
        // reads "External Review (Round 1)" (Rule 5); the round and its
        // stage are striped (Rule 8).
        await workflow.expectStage('External Review (Round 1)');
        await workflow.expectStageHeading('External Review (Round 1)');
        await workflow.expectSelected('Review Round 1');
        await expect(workflow.statusBox('Round 1 Status')).toBeVisible();
        expect(await workflow.stripedLabels()).toEqual(['External Review', 'Review Round 1']);

        // Submission: the language line as a read-out with no "Change" link
        // (Rule 14), a stage the submission moved beyond (Rule 15b), naming
        // the press's review stage, above the stage's panels.
        await workflow.selectStage('Submission');
        await expectStageOpen(workflow);
        await expect(workflow.changeLanguageLink()).toHaveCount(0);
        await workflow.expectStatusAbovePanel(
            'The submission is currently in the External Review stage.',
            'Submission Files'
        );

        // Copyediting, then Production: not yet reached (Rules 15a, 16), the
        // "Participants" list alone, and no "Schedule For Publication".
        await workflow.selectStage('Copyediting');
        await expectStageNotReached(workflow, 'Copyediting');
        await workflow.selectStage('Production');
        await expectStageNotReached(workflow, 'Production');
        await expect(workflow.dialog().getByRole('button', {name: 'Schedule For Publication', exact: true})).toHaveCount(0);

        // Internal Review, skipped on the way to External Review: not
        // reached (Rule 15a) and nothing at all below the box (Rule 16):
        // no panels, no Participants column, no buttons.
        await workflow.selectStage('Internal Review');
        await workflow.expectStatus('The Internal Review stage has not yet been initiated.');
        await workflow.expectPanelHeadings(['Status']);
        await expect(workflow.panelTables()).toHaveCount(0);
        await expect(workflow.secondaryColumn()).toHaveCount(0);
        await expect(workflow.actionItems()).toHaveCount(0);

        // Control: on the Round 1 monograph "Review Round 1" alone sits
        // under "External Review", and its box is headed "Round 1 Status",
        // not "Status" (Rules 8, 15c).
        expect(await workflow.roundLabels()).toEqual(['Review Round 1']);
        await workflow.selectRound(1);
        await expect(workflow.statusBox('Round 1 Status')).toBeVisible();
        await expect(workflow.statusBox('Status')).toHaveCount(0);

        // The Round 2 monograph: both rounds listed in order, the panel
        // lands on Round 2, striped together with "External Review", and
        // Round 1 reads the advanced sentence (Rules 8, 11, 15c).
        await workflow.gotoEditorial(roundTwoId);
        await workflow.expectStageHeading('External Review (Round 2)');
        expect(await workflow.roundLabels()).toEqual(['Review Round 1', 'Review Round 2']);
        await workflow.expectSelected('Review Round 2');
        expect(await workflow.stripedLabels()).toEqual(['External Review', 'Review Round 2']);
        await workflow.selectRound(1);
        await expect(workflow.anyStatusBox()).toContainText(
            'The submission has been advanced to the next round of review'
        );
    });

    test('S3: a stage outside the role\'s stage set', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const tag2 = makeTag('s3b', testInfo);
        const [{submissionId}, {submissionId: otherId}] = await Promise.all([
            seed(ompApi, tag, inExternalReview({participants: [{username: 'copyeditor.carla', role: 'copyeditor'}]})),
            seed(ompApi, tag2, inExternalReview()),
        ]);

        // Control first: the Press Editor sees the round's panels and the
        // "Publication" group with its pages (the positive control for every
        // absence below, M4).
        const editor = await workflowAs(asUser, appContext, 'editor.diana');
        await editor.workflow.gotoEditorial(submissionId);
        await editor.workflow.expectStageHeading('External Review (Round 1)');
        await expect(editor.workflow.panel('Reviewers')).toBeVisible();
        expect(await editor.workflow.publicationPages()).toEqual(PRESS_PAGES_EDITORIAL);

        // The assigned Copyeditor lands on the round (Rule 11) and gets,
        // under its heading, the no-access box alone (Rule 13).
        const {page, workflow} = await workflowAs(asUser, appContext, 'copyeditor.carla');
        await workflow.gotoEditorial(submissionId);
        await workflow.expectSelected('Review Round 1');
        await workflow.expectStageHeading('External Review (Round 1)');
        await workflow.expectNoAccessOnly();

        // The side menu: every stage, and no "Publication" group, heading
        // included (Actors row 3; Rules 7, 9).
        expect(await workflow.stageLabels()).toEqual(OMP_STAGES);
        await workflow.expectNoPublicationGroup();
        expect(await workflow.groupLabels()).toEqual(OMP_GROUPS_NO_PUBLICATION);

        // Submission: the same box, under "Workflow: Submission". The
        // press's Internal Review too.
        for (const stage of ['Internal Review', 'Submission']) {
            await workflow.selectStage(stage);
            await workflow.expectSelected(stage);
            await workflow.expectNoAccessOnly();
        }

        // Reload on "Submission": the panel reopens there, the box still the
        // whole answer, the address keeping the entry (Rule 12).
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toBe('workflow_1');
        await page.reload();
        await workflow.expectOpen(submissionId);
        await workflow.expectSelected('Submission');
        await workflow.expectStageHeading('Submission');
        await workflow.expectNoAccessOnly();
        expect(workflow.menuKeyFromUrl()).toBe('workflow_1');

        // Copyediting, the one stage in the Copyeditor's set: the language
        // line and the not-yet-reached box (Rules 14, 15a), a read-only
        // Participants list, no panels; "More Actions" on their own name
        // offers "Notify" alone (Rule 16).
        await workflow.selectStage('Copyediting');
        await expectStageNotReached(workflow, 'Copyediting');
        await expect(workflow.participantsAssignButton()).toHaveCount(0);
        const participants = new ParticipantsPanel(page, PRESS, {appContext});
        await participants.expectMenu('Carla Copyeditor', ['Notify']);

        // The other monograph's dashboard address: the shell with only the
        // number and the "Error" dialog; behind it the list shows its
        // "Assigned to me" view (Rule 3).
        await page.goto(workflow.editorialUrl(otherId));
        await workflow.expectErrorShell(otherId, ACCESS_DENIED.role);
        await expect.poll(() => currentViewId(page), {timeout: 30_000}).toBe('assigned-to-me');
        const dash = new EditorialDashboardPage(page, PRESS);
        await expect(dash.contentArea().locator('h1')).toContainText('Assigned to me');

        // The other monograph's older address: an access-denied page, no
        // panel (Rule 2a; Actors row 1).
        await workflow.expectAccessDeniedPage(workflow.workflowAccessUrl(otherId), ACCESS_DENIED.stage);

        // "External Review" added to the Copyeditor's stages, then taken
        // away again (Settings, "Roles configuration"; Actors rows 2, 3): on
        // a scratch press, since the change reaches every Copyeditor of the
        // press at once. A throwaway Press Manager presses the box in the
        // "Copyeditor" row of Settings › Users & Roles › "Roles"; the
        // assigned Copyeditor's next open is read after each press.
        const press = makeTag('s3p', testInfo);
        const pressManager = `${press}mg`;
        const pressCopyeditor = `${press}ce`;
        const pressAuthor = `${press}au`;
        await ompApi.createContext({
            tag: press,
            users: [
                user(pressManager, 'Mira', 'Manager', ['manager']),
                user(pressCopyeditor, 'Cole', 'Copyeditor', ['copyeditor']),
                user(pressAuthor, 'Ada', 'Author', ['author']),
            ],
        });
        const {submissionId: scratchId} = await ompApi.createSubmission({
            tag: `${press}r`,
            context: press,
            submitter: pressAuthor,
            title: `Submission ${press}r`,
            decisions: ['sendExternalReview'],
            reviewRounds: [{stage: 'external', reviewers: []}],
            participants: [{username: pressCopyeditor, role: 'copyeditor'}],
        });

        // Before the change: the same no-access box alone on the landing
        // round, and no "Publication" group (the state the press moves).
        const scratchCe = await workflowAs(asUser, appContext, pressCopyeditor, press);
        await scratchCe.workflow.gotoEditorial(scratchId);
        await scratchCe.workflow.expectSelected('Review Round 1');
        await scratchCe.workflow.expectNoAccessOnly();
        await scratchCe.workflow.expectNoPublicationGroup();

        // The Press Manager presses the Copyeditor's "External Review" box
        // (it answers `assign-stage`).
        const managerPage = await (await asUser(pressManager)).newPage();
        const roles = new RolesTab(managerPage, press, {stages: OMP_STAGES});
        await roles.goto();
        await expect(roles.stageBox('Copyeditor', 'Copyediting')).toBeChecked();
        await expect(roles.stageBox('Copyeditor', 'External Review')).not.toBeChecked();
        const ticked = await roles.pressStageBox('Copyeditor', 'External Review');
        expect(ticked.status()).toBe(200);
        expect(ticked.url()).toMatch(/user-group-grid\/assign-stage/);

        // The Copyeditor opens the monograph again: it lands on "Review
        // Round 1", which now begins with the language line and a box
        // headed "Round 1 Status" above the round's panels; the no-access
        // box is gone, and the menu lists the "Publication" group (Rules 9,
        // 11, 13, 14, 15c).
        await scratchCe.workflow.gotoEditorial(scratchId);
        await scratchCe.workflow.expectSelected('Review Round 1');
        await scratchCe.workflow.expectStageHeading('External Review (Round 1)');
        await expectStageOpen(scratchCe.workflow);
        await scratchCe.workflow.expectStatusAbovePanels('Round 1 Status');
        await expect(scratchCe.workflow.panel('Reviewers')).toBeVisible();
        expect(await scratchCe.workflow.groupLabels()).toEqual(OMP_GROUPS);
        expect((await scratchCe.workflow.publicationPages())[0]).toBe('Title & Abstract');

        // "External Review" taken away again: the same box pressed (it
        // answers `unassign-stage`); the Copyeditor's next open is again
        // the one no-access box (Rule 13).
        await roles.goto();
        await expect(roles.stageBox('Copyeditor', 'External Review')).toBeChecked();
        const unticked = await roles.pressStageBox('Copyeditor', 'External Review');
        expect(unticked.status()).toBe(200);
        expect(unticked.url()).toMatch(/user-group-grid\/unassign-stage/);
        await scratchCe.workflow.gotoEditorial(scratchId);
        await scratchCe.workflow.expectSelected('Review Round 1');
        await scratchCe.workflow.expectNoAccessOnly();
    });

    test('S4: the production-only pages', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const {submissionId} = await seed(
            ompApi,
            tag,
            inExternalReview({participants: [{username: 'assistant.rita', role: 'funding'}]})
        );

        // The Funding Coordinator (stage set Submission + the review stages)
        // reaches the "Publication" group but not Production: no "Catalog
        // Entry" or "Permissions & Disclosure" (Actors row 4; Rule 10). The
        // header offers "Library" (with the work-type control) and no
        // "Activity Log" (Actors row 7).
        const funding = await workflowAs(asUser, appContext, 'assistant.rita');
        await funding.workflow.gotoEditorial(submissionId);
        await funding.workflow.expectStageHeading('External Review (Round 1)');
        expect(await funding.workflow.publicationPages()).toEqual(PRESS_PAGES_UNGATED);
        await funding.workflow.expectHeaderButtons(['Library', WORK_TYPE]);

        // "Title & Abstract": the language line without "Change", under it
        // the status line, no publishing controls (Rules 9, 17, 17a–17c).
        await funding.workflow.selectPage('Title & Abstract');
        await expectLeftRegion(funding.workflow, {status: 'Unscheduled', change: false});
        await expect(funding.workflow.controlsRight()).toHaveCount(0);

        // Control: the Press Manager sees the whole roster, the two
        // production-only pages last; on "Title & Abstract" the line carries
        // "Change" and the right region offers "Publish" without "Preview",
        // the monograph being in review (Rules 10, 17, 17d).
        const manager = await workflowAs(asUser, appContext, 'manager.maya');
        await manager.workflow.gotoEditorial(submissionId);
        expect(await manager.workflow.publicationPages()).toEqual(PRESS_PAGES_EDITORIAL);
        await manager.workflow.selectPage('Title & Abstract');
        await expectLeftRegion(manager.workflow, {status: 'Unscheduled', change: true});
        await manager.workflow.expectPublishingControls(['Publish']);

        // Publishing from Review: "Publish" ends on the window that refuses
        // it; closed, the bubble has not moved (Rule 18d).
        await manager.workflow.publishingControl('Publish').click();
        await manager.workflow.expectPublishRefused([REFUSED.stage]);
        await manager.workflow.closePublishWindow();
        await manager.workflow.expectStage('External Review (Round 1)');
        await manager.workflow.expectPublicationStatus('Unscheduled');
    });

    test('S5: deep link and reload', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const {submissionId} = await seed(ompApi, tag);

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
        const tabWorkflow = new WorkflowPage(tab, PRESS, {appContext});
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
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toBe('workflow_1');

        // The browser's "Back": opening the panel and moving between its
        // entries add nothing to the history, so one "Back" closes the panel
        // and goes to the page visited before the list, here the profile
        // (Rule 12). The dashboard's views add nothing either, so that page
        // is never one of them.
        await workflow.close();
        const dash = new EditorialDashboardPage(page, PRESS);
        await page.goto(workflow.contextUrl(PRESS, '/user/profile'));
        await dash.goto();
        await dash.openView('Assigned to me');
        await expect.poll(() => currentViewId(page), {timeout: 30_000}).toBe('assigned-to-me');
        await dash.openView('Active submissions');
        await expect.poll(() => currentViewId(page), {timeout: 30_000}).toBe('active');
        await workflow.openFromRow(await dash.findRowByTag(tag), submissionId);
        await workflow.selectPage('Contributors');
        await workflow.selectPage('Metadata');
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toBe('publication_metadata');
        await page.goBack();
        await expect(page).toHaveURL(/\/user\/profile$/);
        await expect(page.getByRole('heading', {level: 1, name: 'Profile', exact: true})).toBeVisible({timeout: 30_000});
        await workflow.expectClosed();

        // Control: opened once more, "Close" takes both parts out of the
        // address and the list is back (Rules 1, 12).
        await dash.openView('Assigned to me');
        await workflow.openFromRow(await dash.findRowByTag(tag), submissionId);
        await expect.poll(() => workflow.submissionIdFromUrl(), {timeout: 30_000}).toBe(String(submissionId));
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toBe('workflow_1');
        await workflow.close();
        await expect(dash.row(tag)).toBeVisible({timeout: 30_000});
        expect(workflow.submissionIdFromUrl()).toBeNull();
        expect(workflow.menuKeyFromUrl()).toBeNull();
    });

    test('S6: typed addresses forward', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const draftTag = makeTag('s6d', testInfo);
        const {submissionId} = await seed(ompApi, tag);
        const {submissionId: draftId} = await seed(ompApi, draftTag, {submitted: false});

        // The Press Editor's `workflow/access` address forwards to the
        // editorial dashboard, "Assigned to me", with the panel open (Rule 2a).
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

        // Control: the Press Editor on the author-dashboard address (Rule 2b).
        await editor.workflow.expectAccessDeniedPage(
            editor.workflow.authorDashboardUrl(submissionId),
            ACCESS_DENIED.notAuthor
        );
    });

    test('S7: the author\'s view', {tag: '@smoke'}, async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const otherTag = makeTag('s7b', testInfo);
        const [{submissionId}, {submissionId: otherId}] = await Promise.all([
            seed(ompApi, tag, inCopyediting()),
            seed(ompApi, otherTag, {submitter: 'author.bea'}),
        ]);

        const {page, workflow} = await workflowAs(asUser, appContext, 'author.alex');
        const mySub = new MySubmissionsPage(page, PRESS);
        await mySub.goto();
        const row = await mySub.findRowByTag(tag);
        await workflow.openFromRow(row, submissionId);

        // The header: the Author's name alone on the contributors' line,
        // "Library" and nothing else (no "Activity Log", no work-type
        // control); the bubble reads "Copyediting" (Rules 4, 5, 6).
        await expect(workflow.contributorsLine()).toHaveText('Author', {timeout: 30_000});
        await workflow.expectHeaderButtons(['Library']);
        await workflow.expectStage('Copyediting');

        // The Workflow group lists every press stage (Rule 7) and no
        // Marketing group (OMP1); each stage begins with the language line,
        // none with the no-access box, none with a Participants column
        // (Rules 13, 14, 16).
        expect(await workflow.stageLabels()).toEqual(OMP_STAGES);
        expect(await workflow.groupLabels()).toEqual(['Workflow', 'Publication']);
        for (const stage of ['Submission', 'Internal Review']) {
            await workflow.selectStage(stage);
            await expectStageOpen(workflow);
            await expect(workflow.secondaryColumn()).toHaveCount(0);
        }
        await workflow.selectRound(1);
        await expectStageOpen(workflow);
        await expect(workflow.secondaryColumn()).toHaveCount(0);
        for (const stage of ['Copyediting', 'Production']) {
            await workflow.selectStage(stage);
            await expectStageOpen(workflow);
            await expect(workflow.secondaryColumn()).toHaveCount(0);
        }

        // The "Publication" group lists the press's author roster and
        // nothing else (Rules 9, 10).
        expect(await workflow.publicationPages()).toEqual(PRESS_PAGES_UNGATED);

        // "Title & Abstract": no language line, the status line alone in the
        // left region; no publishing controls (Rule 17).
        await workflow.selectPage('Title & Abstract');
        await expectLeftRegion(workflow, {status: 'Unscheduled'});
        await expect(workflow.controlsRight()).toHaveCount(0);

        // Control: the Press Editor on the same monograph has "Activity Log"
        // and "Preview" in the header, the work-type control, the Marketing
        // group in the menu and "Permissions & Disclosure" in the list
        // (Rules 6, 10; OMP1); its address names that entry once selected.
        const editor = await workflowAs(asUser, appContext, 'editor.diana');
        await editor.workflow.gotoEditorial(submissionId);
        await editor.workflow.expectHeaderButtons(['Preview', 'Activity Log', 'Library', WORK_TYPE]);
        expect(await editor.workflow.groupLabels()).toEqual(OMP_GROUPS);
        await editor.workflow.selectPage('Permissions & Disclosure');
        const licenseKey = 'publication_license';
        await expect.poll(() => editor.workflow.menuKeyFromUrl(), {timeout: 30_000}).toBe(licenseKey);

        // An entry copied from the Editor's address: the Author's panel
        // opens at its landing entry, "Workflow: Copyediting", and the
        // address is rewritten (Rules 11, 12).
        await page.goto(workflow.authorUrl(submissionId, licenseKey));
        await workflow.expectOpen(submissionId);
        await workflow.expectStageHeading('Copyediting');
        await expect.poll(() => workflow.menuKeyFromUrl(), {timeout: 30_000}).toBe('workflow_4');

        // The other Author's monograph at the My Submissions address: the
        // shell and the "Error" dialog over My Submissions (Rule 3).
        await page.goto(workflow.authorUrl(otherId));
        await workflow.expectErrorShell(otherId, ACCESS_DENIED.role);
        await expect(page).toHaveURL(/\/dashboard\/mySubmissions/);

        // Control, continued: pressing "Preview" opens the monograph's
        // public catalog page in the same tab, carrying the preview notice
        // (Rule 6).
        await editor.workflow.headerButton('Preview').click();
        await expect(editor.workflow.previewNotice()).toBeVisible({timeout: 30_000});
        await expect(editor.page).toHaveURL(/\/catalog\/book\//);
        await expect(editor.page).not.toHaveURL(/\/dashboard\//);
    });

    test('S8: a published monograph keeps its stage', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s8', testInfo);
        const directTag = makeTag('s8d', testInfo);
        const [{submissionId}, {submissionId: directId}] = await Promise.all([
            seed(ompApi, tag, inProduction({
                published: true,
                participants: [
                    {username: 'sectioneditor.ana', role: 'sectionEditor'},
                    {username: 'layouteditor.leo', role: 'layoutEditor'},
                    {username: 'copyeditor.carla', role: 'copyeditor'},
                ],
            })),
            seed(ompApi, directTag, inCopyediting({published: true})),
        ]);

        // The published monograph (Rules 5, 6, 11, 17, 17f, 18a): bubble
        // "Published"; the header's buttons, none of them moving it to
        // another stage; "Production" striped; the landing on "Title &
        // Abstract" with no language line, the status line first, and
        // "Unpublish" and "Create New Version" on the right.
        const manager = await workflowAs(asUser, appContext, 'manager.maya');
        await manager.workflow.gotoEditorial(submissionId);
        await manager.workflow.expectStage('Published');
        await manager.workflow.expectHeaderButtons(['View', 'Activity Log', 'Library', WORK_TYPE]);
        expect(await manager.workflow.stripedLabels()).toEqual(['Production']);
        await manager.workflow.expectPageHeading('Title & Abstract');
        await manager.workflow.expectSelected('Title & Abstract');
        await expectLeftRegion(manager.workflow, {status: 'Published'});
        await manager.workflow.expectPublishingControls(['Unpublish', 'Create New Version']);

        // "Production": "Submission published." above the panels, and
        // "Schedule For Publication" still offered (Rules 15d, 16, 18a).
        await manager.workflow.selectStage('Production');
        await manager.workflow.expectStatus('Submission published.');
        await manager.workflow.expectPanelHeadings([
            'Status',
            'Catalog Management',
            'Production Ready Files',
            'Participants',
        ]);
        await expect(manager.workflow.actionButton('Schedule For Publication')).toBeVisible();

        // "Review Round 1", on a stage the monograph has left (Rule 15b).
        await manager.workflow.selectRound(1);
        await manager.workflow.expectStatus('The submission is currently in the Production stage.');
        await expect(manager.workflow.statusBox('Round 1 Status')).toHaveCount(0);

        // The assigned Series editor: the header, and "View" opening the
        // monograph's public page in the same tab (Rule 6; Actors rows 6, 7).
        const series = await workflowAs(asUser, appContext, 'sectioneditor.ana');
        await series.workflow.gotoEditorial(submissionId);
        await series.workflow.expectHeaderButtons(['View', 'Activity Log', 'Library', WORK_TYPE]);
        await series.workflow.headerButton('View').click();
        await expect(series.page).toHaveURL(new RegExp(`/catalog/book/${submissionId}$`), {timeout: 30_000});
        await expect(series.page.getByRole('heading', {level: 1, name: `Submission ${tag}`})).toBeVisible();
        await expect(series.workflow.previewNotice()).toHaveCount(0);

        // The assigned Layout Editor: "View" and "Library", no "Activity
        // Log", and the production-only pages listed (Actors rows 3, 4, 7;
        // Rule 10).
        const layout = await workflowAs(asUser, appContext, 'layouteditor.leo');
        await layout.workflow.gotoEditorial(submissionId);
        await layout.workflow.expectHeaderButtons(['View', 'Library', WORK_TYPE]);
        expect(await layout.workflow.publicationPages()).toEqual(PRESS_PAGES_EDITORIAL);

        // The assigned Copyeditor (Actors row 3; Rules 9, 11, 12, 15b): the
        // header and the side menu, no "Publication" group, nothing selected
        // and nothing in the main column. "Copyediting" opens as usual; an
        // unknown entry in the address selects nothing and stays there.
        const copyeditor = await workflowAs(asUser, appContext, 'copyeditor.carla');
        await copyeditor.workflow.gotoEditorial(submissionId);
        await copyeditor.workflow.expectStage('Published');
        await copyeditor.workflow.expectNothingSelected();
        await copyeditor.workflow.expectNoPublicationGroup();
        expect(await copyeditor.workflow.stageLabels()).toEqual(OMP_STAGES);
        await copyeditor.workflow.selectStage('Copyediting');
        await copyeditor.workflow.expectStatus('The submission is currently in the Production stage.');
        await copyeditor.page.goto(copyeditor.workflow.editorialUrl(submissionId, 'nonsense'));
        await copyeditor.workflow.expectOpen(submissionId);
        await copyeditor.workflow.expectStage('Published');
        await copyeditor.workflow.expectNothingSelected();
        expect(copyeditor.workflow.menuKeyFromUrl()).toBe('nonsense');

        // Control: the monograph's Author, from My Submissions, before the
        // "Unpublish": "Library" alone, the page "Published" and no
        // publishing controls (Rules 6, 17).
        const author = await workflowAs(asUser, appContext, 'author.alex');
        await author.workflow.gotoAuthor(submissionId);
        await author.workflow.expectHeaderButtons(['Library']);
        await author.workflow.selectPage('Title & Abstract');
        await expectLeftRegion(author.workflow, {status: 'Published'});
        await expect(author.workflow.controlsRight()).toHaveCount(0);

        // "Unpublish" (Rules 11, 17, 17a, 17d, 18c; Side effects): the
        // bubble names the stage, "Preview" stands in place of "View", the
        // language line is back with "Change", and the right region offers
        // "Preview" and "Publish"; "Production" has lost its box; opened
        // again, the panel lands on "Production".
        await manager.workflow.selectPage('Title & Abstract');
        await manager.workflow.unpublish();
        await manager.workflow.expectStage('Production');
        await manager.workflow.expectHeaderButtons(['Preview', 'Activity Log', 'Library', WORK_TYPE]);
        await expectLeftRegion(manager.workflow, {status: 'Unscheduled', change: true});
        await manager.workflow.expectPublishingControls(['Preview', 'Publish']);
        await manager.workflow.selectStage('Production');
        await expect(manager.workflow.panel('Production Ready Files')).toBeVisible({timeout: 30_000});
        await expect(manager.workflow.participantsHeading()).toBeVisible();
        await expect(manager.workflow.statusBox('Status')).toHaveCount(0);
        await expect(manager.workflow.dialog().getByText('Submission published.')).toHaveCount(0);
        await manager.workflow.close();
        await manager.workflow.gotoEditorial(submissionId);
        await manager.workflow.expectStageHeading('Production');
        await manager.workflow.expectSelected('Production');

        // The monograph published from Copyediting (Rules 5, 6, 11, 18b): it
        // lands on "Copyediting", striped and with no status box;
        // "Production" is not yet reached; "Create New Version" lands on
        // "Copyediting" again (Rule 17f).
        await manager.workflow.gotoEditorial(directId);
        await manager.workflow.expectStage('Published');
        await manager.workflow.expectHeaderButtons(['View', 'Activity Log', 'Library', WORK_TYPE]);
        await manager.workflow.expectStageHeading('Copyediting');
        await manager.workflow.expectSelected('Copyediting');
        expect(await manager.workflow.stripedLabels()).toEqual(['Copyediting']);
        await manager.workflow.expectPanelHeadings(['Draft Files', 'Copyedited Files', 'Participants']);
        await expect(manager.workflow.statusBox('Status')).toHaveCount(0);
        await manager.workflow.selectStage('Production');
        await manager.workflow.expectStatus('The Production stage has not yet been initiated.');
        await manager.workflow.selectPage('Title & Abstract');
        await manager.workflow.createNewVersion();
        await manager.workflow.expectStageHeading('Copyediting');
        await manager.workflow.expectSelected('Copyediting');
    });

    test('S9: the press\'s five-stage menu', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const {submissionId} = await seed(
            ompApi,
            tag,
            inExternalReview({participants: [{username: 'assistant.rita', role: 'funding'}]})
        );

        // The Press Editor: five stages in order, "Review Round 1" under
        // "External Review" (and nothing under the skipped "Internal
        // Review"), the round's heading, and a "Marketing" group between
        // "Workflow" and "Publication" (Rules 7, 8; OMP1).
        const editor = await workflowAs(asUser, appContext, 'editor.diana');
        await editor.workflow.gotoEditorial(submissionId);
        expect(await editor.workflow.stageLabels()).toEqual(OMP_STAGES);
        expect(await entriesUnder(editor.workflow, 'External Review')).toEqual(['Review Round 1']);
        expect(await entriesUnder(editor.workflow, 'Internal Review')).toEqual([]);
        await editor.workflow.expectStageHeading('External Review (Round 1)');
        expect(await editor.workflow.groupLabels()).toEqual(OMP_GROUPS);

        // The "Publication" group lists the press roster, with no "JATS XML"
        // (Rule 10, OMP1).
        const editorPages = await editor.workflow.publicationPages();
        expect(editorPages).toEqual(PRESS_PAGES_EDITORIAL);
        expect(editorPages).not.toContain('JATS XML');

        // Control: the assigned Funding Coordinator still gets the
        // "Marketing" group but not "Catalog Entry" or "Permissions &
        // Disclosure" (OMP1; Rule 10).
        const funding = await workflowAs(asUser, appContext, 'assistant.rita');
        await funding.workflow.gotoEditorial(submissionId);
        expect(await funding.workflow.groupLabels()).toEqual(OMP_GROUPS);
        expect(await funding.workflow.publicationPages()).toEqual(PRESS_PAGES_UNGATED);
    });

    test('S11: refused at every door', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const {submissionId} = await seed(ompApi, tag, inExternalReview());

        // The Reviewer (the monograph's own, accepted) and the Reader at
        // every door: the role gate at the dashboard address, the stage
        // gate at `workflow/access`, the privileges text at the
        // author-dashboard address, and the role gate again at the My
        // Submissions address (Rules 2a, 2b, 3).
        for (const username of ['reviewer.julia', 'reader.rosa']) {
            const {workflow} = await workflowAs(asUser, appContext, username);
            await workflow.expectAccessDeniedPage(workflow.editorialUrl(submissionId), ACCESS_DENIED.role);
            await workflow.expectAccessDeniedPage(workflow.workflowAccessUrl(submissionId), ACCESS_DENIED.stage);
            await workflow.expectAccessDeniedPage(workflow.authorDashboardUrl(submissionId), ACCESS_DENIED.notAuthor);
            await workflow.expectAccessDeniedPage(workflow.authorUrl(submissionId), ACCESS_DENIED.role);
        }

        // The Editorial Board Member, on a scratch press (no roster account
        // holds the role on a press; fn-s), at
        // the press's submitted monograph: the dashboard address opens the
        // panel with only the number in its header and the "Error" dialog
        // (Actors, "Terms used below"; Rule 3); the editorial workflow
        // address and the old author-dashboard address are refused at the
        // page, no panel (Rules 2a, 2b).
        const board = makeTag('s11b', testInfo);
        const boardMember = `${board}eb`;
        const boardAuthor = `${board}au`;
        await ompApi.createContext({
            tag: board,
            users: [
                user(boardMember, 'Elsa', 'Board', ['editorialBoardMember']),
                user(boardAuthor, 'Ada', 'Author', ['author']),
            ],
        });
        const {submissionId: boardSubmissionId} = await ompApi.createSubmission({
            tag: `${board}s`,
            context: board,
            submitter: boardAuthor,
            title: `Submission ${board}s`,
        });
        const member = await workflowAs(asUser, appContext, boardMember, board);
        await member.page.goto(member.workflow.editorialUrl(boardSubmissionId));
        await member.workflow.expectErrorShell(boardSubmissionId, ACCESS_DENIED.role);
        await member.workflow.expectAccessDeniedPage(
            member.workflow.workflowAccessUrl(boardSubmissionId),
            ACCESS_DENIED.stage
        );
        await member.workflow.expectAccessDeniedPage(
            member.workflow.authorDashboardUrl(boardSubmissionId),
            ACCESS_DENIED.notAuthor
        );

        // Control: the Press Editor typing the dashboard address gets the
        // panel with the monograph's header (Rule 2c).
        const editor = await workflowAs(asUser, appContext, 'editor.diana');
        await editor.workflow.gotoEditorial(submissionId);
        await expect(editor.workflow.titleLine()).toHaveText(`Submission ${tag}`);
        await expect(editor.workflow.contributorsLine()).toBeVisible();
        await expect(editor.workflow.errorDialog()).toHaveCount(0);
    });

    test('S12: a manager assigned in another role', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const threeRole = `${tag}ml`;
        const author = `${tag}au`;
        const reviewer = `${tag}rv`;
        const productionEditor = `${tag}pe`;
        // A scratch press (no `series[]`: its monographs are opened by
        // address) with a Press Manager + Layout Editor account that also
        // holds Author (an author-editor state needs the global Author role
        // and the submitter), a throwaway Author, an external reviewer for
        // the round and a Production editor, assigned as such to the first
        // monograph and to nothing else (fn-s).
        await ompApi.createContext({
            tag,
            users: [
                user(threeRole, 'Mila', 'Manager', ['manager', 'layoutEditor', 'author']),
                user(author, 'Ada', 'Author', ['author']),
                user(reviewer, 'Rex', 'Reviewer', ['externalReviewer']),
                user(productionEditor, 'Pia', 'Production', ['productionEditor']),
            ],
        });
        const round = [{stage: 'external', reviewers: [{username: reviewer, status: 'accepted'}]}];
        const seedOn = (subTag, extra = {}) =>
            ompApi.createSubmission({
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
                {username: productionEditor, role: 'productionEditor'},
            ],
        });
        const {submissionId: otherId} = await seedOn(`${tag}b`);
        // The third monograph, freshly submitted by the three-role account
        // itself and carrying no `participants`: its one assignment is the
        // automatic Author one (a scratch press auto-assigns no editor).
        // The fourth, in Production, has the account as its Layout Editor.
        const [{submissionId: ownId}, {submissionId: productionId}] = await Promise.all([
            ompApi.createSubmission({
                tag: `${tag}c`,
                context: tag,
                submitter: threeRole,
                title: `Submission ${tag}c`,
            }),
            seedOn(`${tag}d`, {
                decisions: ['sendExternalReview', 'accept', 'sendToProduction'],
                participants: [{username: threeRole, role: 'layoutEditor'}],
            }),
        ]);

        // Assigned as Layout Editor, the account is held to that role's
        // stage set (Actors rows 2, 3): the landing round shows the no-access
        // box alone and the menu has no "Publication" group; the same box
        // on "Submission", "Internal Review" and "Copyediting" (Rules 9, 11,
        // 13).
        const {page, workflow} = await workflowAs(asUser, appContext, threeRole, tag);
        await workflow.gotoEditorial(submissionId);
        await workflow.expectSelected('Review Round 1');
        await workflow.expectNoAccessOnly();
        await workflow.expectNoPublicationGroup();
        for (const stage of ['Submission', 'Internal Review', 'Copyediting']) {
            await workflow.selectStage(stage);
            await workflow.expectSelected(stage);
            await workflow.expectNoAccessOnly();
        }

        // "Production": the language line, the not-yet-reached box and the
        // "Participants" list, no panels (Rules 14, 15a, 16).
        await workflow.selectStage('Production');
        await expectStageNotReached(workflow, 'Production');

        // The header: "Library" (with the work-type control) and no
        // "Activity Log" (Actors row 7).
        await workflow.expectHeaderButtons(['Library', WORK_TYPE]);

        // Layout Editor of a monograph in Production (Actors rows 2, 3;
        // Rules 11, 17): the panel lands on "Production" with its panels;
        // "Title & Abstract" has the language line without "Change" and no
        // publishing controls.
        await workflow.gotoEditorial(productionId);
        await workflow.expectStageHeading('Production');
        await workflow.expectSelected('Production');
        await expectStageOpen(workflow);
        await expect(workflow.panelTables().first()).toBeVisible();
        await workflow.selectPage('Title & Abstract');
        await expectLeftRegion(workflow, {status: 'Unscheduled', change: false});
        await expect(workflow.controlsRight()).toHaveCount(0);

        // Their own monograph by the dashboard address: the editorial view
        // on "Submission", the language line heading the main column above
        // the stage's panels, a "Participants" column with no "Assign"; the
        // header "Library" and the work-type control, no "Activity Log"; no
        // "Publication" group, "Marketing" still listed (Actors rows 1–3;
        // Rules 9, 11, 14, 20b).
        await workflow.gotoEditorial(ownId);
        await expect(page).toHaveURL(/\/dashboard\/editorial/);
        await workflow.expectStageHeading('Submission');
        await workflow.expectSelected('Submission');
        await expectStageOpen(workflow);
        await expect(workflow.panel('Submission Files')).toBeVisible();
        await expect(workflow.participantsHeading()).toBeVisible();
        await expect(workflow.participantsAssignButton()).toHaveCount(0);
        await workflow.expectHeaderButtons(['Library', WORK_TYPE]);
        await workflow.expectNoPublicationGroup();
        expect(await workflow.groupLabels()).toEqual(OMP_GROUPS_NO_PUBLICATION);

        // Their own monograph's later stages: each with the language line,
        // its not-yet-reached box, the "Participants" column and no panels,
        // never the no-access box (Rules 13, 15a, 16, 20b).
        for (const stage of ['Copyediting', 'Production']) {
            await workflow.selectStage(stage);
            await expectStageNotReached(workflow, stage);
        }

        // Their own monograph from My Submissions: the author's view, its
        // header "Library" alone, no "Marketing" group, and the author's
        // roster, "Title & Abstract" first (Actors row 3; Rules 6, 9, 10,
        // 20a).
        await workflow.gotoAuthor(ownId);
        await expect(page).toHaveURL(/\/dashboard\/mySubmissions/);
        await expectOwnAuthorView(workflow);

        // The old author-dashboard address forwards to My Submissions with
        // the same author's view (Rules 2b, 20a).
        await workflow.gotoForwarding(workflow.authorDashboardUrl(ownId), ownId);
        await expect(page).toHaveURL(/\/dashboard\/mySubmissions/);
        await expectOwnAuthorView(workflow);

        // Their own monograph's older addresses: the editorial workflow
        // address and every stage-naming address, both shapes, the press's
        // Internal Review included, turn the account away at the page
        // (Rules 2a, 20d).
        const olderPaths = [
            `/workflow/access/${ownId}`,
            ...[1, 2, 3, 4, 5].map((n) => `/workflow/index/${ownId}/${n}`),
            ...['submission', 'internalReview', 'externalReview', 'editorial', 'production'].map(
                (shape) => `/workflow/${shape}/${ownId}`
            ),
        ];
        for (const path of olderPaths) {
            await workflow.expectAccessDeniedPage(workflow.contextUrl(tag, path), ACCESS_DENIED.stage);
        }

        // Control: the same account on the second monograph, where it is a
        // plain manager, opens every stage without the box and gets
        // "Activity Log" (Actors rows 2, 7).
        await workflow.gotoEditorial(otherId);
        await expectEveryStageOpen(workflow);
        await expect(workflow.headerButton('Activity Log')).toBeVisible();

        // Control, continued: the second monograph's editorial workflow
        // address and its Production stage address forward to the editorial
        // dashboard, "Assigned to me", with its panel open (Rules 2a, 20).
        for (const path of [`/workflow/access/${otherId}`, `/workflow/index/${otherId}/5`]) {
            await workflow.gotoForwarding(workflow.contextUrl(tag, path), otherId);
            await expect(page).toHaveURL(/\/dashboard\/editorial/);
            await expect.poll(() => currentViewId(page), {timeout: 30_000}).toBe('assigned-to-me');
            expect(workflow.submissionIdFromUrl()).toBe(String(otherId));
            await expect(workflow.titleLine()).toHaveText(`Submission ${tag}b`);
        }

        // The Production editor on the first monograph, where it is
        // assigned as Production editor: held to that role's stage set
        // (Copyediting and Production). The landing round, "Submission" and
        // "Internal Review" are the one no-access box; "Copyediting" and
        // "Production" read their not-yet-reached box beside the
        // "Participants" list, with no panels; no "Publication" group
        // (Actors, "Terms used below" and rows 2, 3; Rules 9, 11, 13, 14,
        // 15a, 16).
        const pe = await workflowAs(asUser, appContext, productionEditor, tag);
        await pe.workflow.gotoEditorial(submissionId);
        await pe.workflow.expectSelected('Review Round 1');
        await pe.workflow.expectNoAccessOnly();
        await pe.workflow.expectNoPublicationGroup();
        for (const stage of ['Submission', 'Internal Review']) {
            await pe.workflow.selectStage(stage);
            await pe.workflow.expectSelected(stage);
            await pe.workflow.expectNoAccessOnly();
        }
        for (const stage of ['Copyediting', 'Production']) {
            await pe.workflow.selectStage(stage);
            await expectStageNotReached(pe.workflow, stage);
        }

        // The Production editor on the second monograph, assigned to
        // nothing there: the Press Manager's screen. The header offers
        // "Activity Log" and "Library" (with the work-type control); every
        // stage opens without the no-access box; the "Publication" group
        // lists the production-only pages too, and "Title & Abstract"
        // offers "Publish" (Actors, "Terms used below"; Rules 9, 10, 13, 17).
        await pe.workflow.gotoEditorial(otherId);
        await pe.workflow.expectHeaderButtons(['Activity Log', 'Library', WORK_TYPE]);
        await expectEveryStageOpen(pe.workflow);
        expect(await pe.workflow.publicationPages()).toEqual(PRESS_PAGES_EDITORIAL);
        await pe.workflow.selectPage('Title & Abstract');
        await pe.workflow.expectPublishingControls(['Publish']);
    });

    test('S13: an assigned Series editor\'s header and publication controls', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        // The second monograph's four people are throwaway accounts on a
        // scratch press, where `participants[]` is the whole assignment and
        // so carries each one's right to change the publication (fn-s); a
        // press has no Guest Editor.
        const press = makeTag('s13p', testInfo);
        const people = {limited: `${press}se`, copyeditor: `${press}ce`, recommender: `${press}ed`, author: `${press}au`};
        await ompApi.createContext({
            tag: press,
            users: [
                user(people.limited, 'Sean', 'Series', ['sectionEditor']),
                user(people.copyeditor, 'Cole', 'Copyeditor', ['copyeditor']),
                user(people.recommender, 'Edda', 'Editor', ['editor']),
                user(people.author, 'Ada', 'Author', ['author']),
            ],
        });
        const [{submissionId}, {submissionId: secondId}] = await Promise.all([
            seed(ompApi, tag, inProduction({participants: [{username: 'sectioneditor.ana', role: 'sectionEditor'}]})),
            ompApi.createSubmission({
                tag: `${press}a`,
                context: press,
                submitter: people.author,
                title: `Submission ${press}a`,
                decisions: ['sendExternalReview', 'accept'],
                reviewRounds: [{stage: 'external', reviewers: []}],
                participants: [
                    {username: people.limited, role: 'sectionEditor', canChangeMetadata: false},
                    {username: people.copyeditor, role: 'copyeditor', canChangeMetadata: true},
                    {username: people.recommender, role: 'editor', recommendOnly: true},
                ],
            }),
        ]);

        // The header: "Preview", "Activity Log" and "Library" (with the
        // work-type control) (Rule 6; Actors row 7).
        const se = await workflowAs(asUser, appContext, 'sectioneditor.ana');
        await se.workflow.gotoEditorial(submissionId);
        await se.workflow.expectHeaderButtons(['Preview', 'Activity Log', 'Library', WORK_TYPE]);

        // The stages: every one begins with the language line and none
        // shows the no-access box; "Production" offers "Schedule For
        // Publication" (Actors row 2; Rules 13, 14, 16).
        await expectEveryStageOpen(se.workflow);
        await se.workflow.expectSelected('Production');
        await expect(se.workflow.actionButton('Schedule For Publication')).toBeVisible();

        // "Title & Abstract": the language line with "Change", "Status:
        // Unscheduled" under it, no publishing controls (Rule 17).
        await se.workflow.selectPage('Title & Abstract');
        await expectLeftRegion(se.workflow, {status: 'Unscheduled', change: true});
        await expect(se.workflow.controlsRight()).toHaveCount(0);

        // The second monograph's page (Rule 17): the Series editor without
        // the right has no "Change"; the Copyeditor with it and the Editor
        // limited to recommendations have it; none has publishing controls.
        for (const [username, change] of [
            [people.limited, false],
            [people.copyeditor, true],
            [people.recommender, true],
        ]) {
            const {workflow} = await workflowAs(asUser, appContext, String(username), press);
            await workflow.gotoEditorial(secondId);
            await workflow.selectPage('Title & Abstract');
            await expectLeftRegion(workflow, {status: 'Unscheduled', change: Boolean(change)});
            await expect(workflow.controlsRight()).toHaveCount(0);
        }

        // Control: the Press Manager gets, on the first monograph's "Title &
        // Abstract", the right-hand region with "Preview" and "Publish"
        // (Rules 17, 17d).
        const manager = await workflowAs(asUser, appContext, 'manager.maya');
        await manager.workflow.gotoEditorial(submissionId);
        await manager.workflow.selectPage('Title & Abstract');
        await manager.workflow.expectPublishingControls(['Preview', 'Publish']);
    });

    test('S14: delete a monograph and follow its stale addresses', async ({asUser, ompApi, appContext, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s14', testInfo);
        // A scratch press the test alone feeds (the "Declined" count is the
        // side menu's): a throwaway Press Manager and Author, the Author's
        // declined monograph, their second, submitted one and an unfinished
        // draft of theirs.
        const managerName = `${tag}mg`;
        const authorName = `${tag}au`;
        const mailTo = `${authorName}@mail.test`;
        await ompApi.createContext({
            tag,
            users: [
                user(managerName, 'Mira', 'Manager', ['manager']),
                user(authorName, 'Ada', 'Author', ['author']),
            ],
        });
        const declinedTitle = `Declined ${tag}`;
        const secondTitle = `Second ${tag}`;
        const draftTitle = `Draft ${tag}`;
        const [declined, second, draft] = await Promise.all([
            ompApi.createSubmission({
                tag: `${tag}d`, context: tag, submitter: authorName, title: declinedTitle,
                decisions: ['initialDecline'],
            }),
            ompApi.createSubmission({
                tag: `${tag}s`, context: tag, submitter: authorName, title: secondTitle,
            }),
            ompApi.createSubmission({
                tag: `${tag}r`, context: tag, submitter: authorName, title: draftTitle,
                submitted: false,
            }),
        ]);
        const mailBefore = await pkpMail.count({to: mailTo});

        // The Manager's dashboard: "Declined" counts the one monograph.
        const manager = await workflowAs(asUser, appContext, managerName, tag);
        const dash = new EditorialDashboardPage(manager.page, tag);
        await dash.goto();
        await dash.expectViewCount('Declined', 1);

        // The declined monograph: bubble "Declined", landing on
        // "Submission", striped (Rules 5, 11, 12); the address is noted.
        await manager.workflow.gotoEditorial(declined.submissionId);
        await manager.workflow.expectStage('Declined');
        await manager.workflow.expectStageHeading('Submission');
        await manager.workflow.expectSelected('Submission');
        await manager.workflow.expectStriped('Submission');
        await expect.poll(() => manager.workflow.menuKeyFromUrl(), {timeout: 30_000}).toMatch(/^workflow_/);
        const staleAddress = manager.page.url();
        expect(new URL(staleAddress).searchParams.get('workflowSubmissionId')).toBe(String(declined.submissionId));

        // Publishing it (Rule 18d): "Publish" on "Title & Abstract" ends on
        // the window that refuses it, for being declined and for its stage;
        // closed, the bubble still reads "Declined".
        await manager.workflow.selectPage('Title & Abstract');
        await manager.workflow.publishingControl('Publish').click();
        await manager.workflow.expectPublishRefused([REFUSED.declined, REFUSED.stage]);
        await manager.workflow.closePublishWindow();
        await manager.workflow.expectStage('Declined');
        await manager.workflow.selectStage('Submission');
        await expect.poll(() => manager.page.url(), {timeout: 30_000}).toBe(staleAddress);

        // "Delete", then "Cancel" (Rule 19): the dialog titled "Delete"
        // with its verbatim question, "Confirm" and then "Cancel" in red;
        // "Cancel" keeps the panel and the button.
        // The button is the panel's one "Delete": the positive control for
        // the draft's reads below, taken the same two ways (M4).
        await expect(manager.workflow.actionButton('Delete')).toBeVisible({timeout: 30_000});
        await expect(manager.workflow.dialog().getByRole('button', {name: 'Delete', exact: true})).toHaveCount(1);
        await manager.workflow.actionButton('Delete').click();
        const dialog = manager.workflow.confirmDialog('delete');
        await expect(dialog).toBeVisible({timeout: 30_000});
        await expect(dialog.getByRole('button')).toHaveText(['Confirm', 'Cancel']);
        await expect(dialog.getByRole('button', {name: 'Cancel', exact: true})).toHaveClass(/text-negative/);
        await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await manager.workflow.expectOpen(declined.submissionId);
        await expect(manager.workflow.actionButton('Delete')).toBeVisible();
        expect(manager.page.url()).toBe(staleAddress);

        // "Delete", then "Confirm" (Rule 19; Side effects): the panel
        // closes, the address loses the submission part, the list is back,
        // the monograph is gone from "Declined" and the side menu's count
        // is one lower within a few seconds.
        await manager.workflow.deleteSubmission();
        expect(manager.workflow.submissionIdFromUrl()).toBeNull();
        await expect(dash.heading()).toBeVisible({timeout: 30_000});
        await dash.expectViewCount('Declined', 0);
        await dash.openView('Declined');
        await dash.expectViewHeading('Declined', 0);
        await expect(dash.emptyState()).toBeVisible({timeout: 30_000});
        await expect(dash.row(declinedTitle)).toHaveCount(0);

        // The author's mailbox (Side effects): nothing arrived — the fresh
        // recipient's count is the one taken after seeding, read after the
        // delete's response and the list's reload (A8).
        expect(await pkpMail.count({to: mailTo})).toBe(mailBefore);

        // The stale dashboard address (Rule 3): the shell with only the
        // number in its header and "Error" / "Invalid submission." with "OK".
        await manager.page.goto(staleAddress);
        await manager.workflow.expectErrorShell(declined.submissionId, ACCESS_DENIED.invalidSubmission);

        // The Author's draft at its dashboard address (Rules 2c, 19): the
        // panel opens; every entry of the "Workflow" group, selected in
        // turn, offers no "Delete", the button the declined monograph's
        // stage offered above. Each read is settled on the stage's heading
        // and language line (Rule 14) and, on the four stages the draft has
        // not reached, the "not yet been initiated" box (Rule 15a). The
        // Submission stage's decision buttons are neither pressed nor
        // asserted (A17).
        await manager.workflow.gotoEditorial(draft.submissionId);
        await expect(manager.workflow.titleLine()).toHaveText(draftTitle);
        expect(await manager.workflow.stageLabels()).toEqual(OMP_STAGES);
        for (const stage of OMP_STAGES) {
            await manager.workflow.selectStage(stage);
            await expectStageOpen(manager.workflow);
            if (stage !== 'Submission') {
                await manager.workflow.expectStatus(`The ${stage} stage has not yet been initiated.`);
            }
            await expect(manager.workflow.actionButton('Delete')).toHaveCount(0);
            await expect(manager.workflow.dialog().getByRole('button', {name: 'Delete', exact: true})).toHaveCount(0);
        }

        // The Author at My Submissions for the deleted monograph (Rule 3):
        // the same shell and dialog over My Submissions.
        const author = await workflowAs(asUser, appContext, authorName, tag);
        await author.page.goto(author.workflow.authorUrl(declined.submissionId));
        await author.workflow.expectErrorShell(declined.submissionId, ACCESS_DENIED.invalidSubmission);
        await expect(author.page).toHaveURL(/\/dashboard\/mySubmissions/);

        // Control: the Author's second monograph at My Submissions opens
        // with its header (Rule 2c) and no "Error" dialog.
        await author.workflow.gotoAuthor(second.submissionId);
        await expect(author.workflow.titleLine()).toHaveText(secondTitle);
        await expect(author.workflow.contributorsLine()).toBeVisible();
        await expect(author.workflow.errorDialog()).toHaveCount(0);
    });

    test('S16: the publication pages follow the metadata options', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s16', testInfo);
        const controlTag = makeTag('s16c', testInfo);
        const managerName = `${tag}mg`;
        const authorName = `${tag}au`;
        // A scratch press whose metadata options (Workflow > Submission >
        // Metadata) have "References" off and "Data Availability Statement"
        // on (fn-s: the context scenario's `metadata` key), with a throwaway
        // Press Manager and the Author's submitted monograph; the control is
        // a submitted monograph on the seeded press, at the install defaults.
        await ompApi.createContext({
            tag,
            metadata: {citations: 'off', dataAvailability: 'request'},
            users: [
                user(managerName, 'Mira', 'Manager', ['manager']),
                user(authorName, 'Ada', 'Author', ['author']),
            ],
        });
        const [{submissionId}, {submissionId: controlId}] = await Promise.all([
            ompApi.createSubmission({
                tag: `${tag}s`,
                context: tag,
                submitter: authorName,
                title: `Submission ${tag}s`,
            }),
            seed(ompApi, controlTag),
        ]);
        const withoutReferences = (pages) => pages.filter((page) => page !== 'References');

        // The Press Manager's pages, on the editorial dashboard: no
        // "References", and no page added by the option turned on (Rule 10;
        // Settings, "Workflow > Submission > Metadata").
        const manager = await workflowAs(asUser, appContext, managerName, tag);
        await manager.workflow.gotoEditorial(submissionId);
        expect(await manager.workflow.publicationPages()).toEqual(withoutReferences(PRESS_PAGES_EDITORIAL));

        // The Author's view, from My Submissions: no "References" either
        // (Rule 10).
        const author = await workflowAs(asUser, appContext, authorName, tag);
        await author.workflow.gotoAuthor(submissionId);
        await expect(author.page).toHaveURL(/\/dashboard\/mySubmissions/);
        expect(await author.workflow.publicationPages()).toEqual(withoutReferences(PRESS_PAGES_UNGATED));

        // Control: on the seeded press, at the install defaults, the Press
        // Manager's group lists "References" (Settings, "Workflow >
        // Submission > Metadata"; Rule 10).
        const control = await workflowAs(asUser, appContext, 'manager.maya');
        await control.workflow.gotoEditorial(controlId);
        expect(await control.workflow.publicationPages()).toEqual(PRESS_PAGES_EDITORIAL);
    });

    test('S17: a monograph with no editor assigned', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s17', testInfo);
        const managerName = `${tag}mg`;
        const seriesEditorName = `${tag}se`;
        const authorName = `${tag}au`;
        // A scratch press (it auto-assigns no editor, so a monograph has none
        // unless `participants` gives one) with a throwaway Press Manager, a
        // Series editor who also holds Copyeditor (the given) and an Author
        // (fn-s). Two monographs in Copyediting:
        // the first with the Series editor assigned as its Copyeditor only,
        // so no editor is assigned to it; the second with the Series editor
        // assigned as its editor. The Press Manager is assigned to neither.
        await ompApi.createContext({
            tag,
            users: [
                user(managerName, 'Mira', 'Manager', ['manager']),
                user(seriesEditorName, 'Sean', 'Series', ['sectionEditor', 'copyeditor']),
                user(authorName, 'Ada', 'Author', ['author']),
            ],
        });
        const seedOn = (subTag, role) =>
            ompApi.createSubmission({
                tag: subTag,
                context: tag,
                submitter: authorName,
                title: `Submission ${subTag}`,
                decisions: ['sendExternalReview', 'accept'],
                participants: [{username: seriesEditorName, role}],
            });
        const [{submissionId: noEditorId}, {submissionId: withEditorId}] = await Promise.all([
            seedOn(`${tag}a`, 'copyeditor'),
            seedOn(`${tag}b`, 'sectionEditor'),
        ]);
        const DECISIONS = ['Send To Production', 'Cancel Copyediting'];

        /**
         * The panel landed on "Copyediting" (Rule 11) and the entry is
         * loaded: its heading, the language line and the Series editor's
         * row in "Participants" under the role they hold on this monograph
         * — the settled read every decision-area assertion below follows.
         */
        const expectCopyeditingLoaded = async (workflow, participantRole) => {
            await workflow.expectSelected('Copyediting');
            await workflow.expectStageHeading('Copyediting');
            await expectStageOpen(workflow);
            await expect(workflow.participantsHeading()).toBeVisible();
            await expect(workflow.secondaryColumn()).toContainText(participantRole);
        };

        // The Press Manager, assigned to neither monograph, on the first
        // (no editor assigned), opened at the editorial dashboard's address:
        // the panel lands on "Copyediting" and offers the decision buttons
        // "Send To Production" and "Cancel Copyediting" (Rules 11, 21, 21a).
        const manager = await workflowAs(asUser, appContext, managerName, tag);
        await manager.workflow.gotoEditorial(noEditorId);
        await expectCopyeditingLoaded(manager.workflow, 'Copyeditor');
        for (const label of DECISIONS) {
            await expect(manager.workflow.actionButton(label)).toBeVisible({timeout: 30_000});
        }

        // The Series editor, there only as its Copyeditor, on the same
        // monograph from the same address: the panel lands on "Copyediting",
        // which offers no decision button, neither "Send To Production" nor
        // "Cancel Copyediting" — the Press Manager's two buttons on this entry
        // are the positive control (Rules 11, 21b; M4). What shows in their
        // place is A16's open question and is not asserted.
        const seriesEditor = await workflowAs(asUser, appContext, seriesEditorName, tag);
        await seriesEditor.workflow.gotoEditorial(noEditorId);
        await expectCopyeditingLoaded(seriesEditor.workflow, 'Copyeditor');
        for (const label of DECISIONS) {
            await expect(seriesEditor.workflow.actionButton(label)).toHaveCount(0);
        }
        await expect(seriesEditor.workflow.actionItems().getByRole('button')).toHaveCount(0);

        // Control: the Press Manager on the second monograph, which has its
        // Series editor: "Copyediting" offers the same two buttons (Rule 21a).
        await manager.workflow.gotoEditorial(withEditorId);
        await expectCopyeditingLoaded(manager.workflow, 'Series editor');
        for (const label of DECISIONS) {
            await expect(manager.workflow.actionButton(label)).toBeVisible({timeout: 30_000});
        }
    });

    test('S18: two versions of a published monograph', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s18', testInfo);
        const secondTag = makeTag('s18b', testInfo);
        const publishedOn = '2024-03-05';
        const firstTitle = `Submission ${tag}`;
        const secondTitle = 'Second version title';
        const [{submissionId}, {submissionId: unpublishedId}] = await Promise.all([
            seed(ompApi, tag, inProduction({published: true, datePublished: publishedOn})),
            seed(ompApi, secondTag, inProduction()),
        ]);

        // "Create New Version", pressed on "Contributors" and confirmed: the
        // panel lands on the new version's "Title & Abstract", with no
        // language line, "Unpublished", version 2, and "Preview" and
        // "Publish" on the right (no "Create New Version"); the bubble still
        // reads "Published" (Rules 5, 17, 17a, 17b, 17d, 17f).
        const {page, workflow} = await workflowAs(asUser, appContext, 'manager.maya');
        await workflow.gotoEditorial(submissionId);
        await workflow.selectPage('Contributors');
        await workflow.createNewVersion();
        await workflow.expectPageHeading('Title & Abstract');
        await expectLeftRegion(workflow, {status: 'Unpublished', version: 2});
        await workflow.expectPublishingControls(['Preview', 'Publish']);
        await workflow.expectStage('Published');

        // "All Versions" (Rules 4, 17a–17c, 17f): the second version
        // retitled, the dropdown lists both, oldest first; Version 1 chosen,
        // the page and the header show the first version again, with
        // "Unpublish" and no "Create New Version".
        await workflow.saveTitle(secondTitle);
        await expect(workflow.titleLine()).toHaveText(secondTitle);
        await workflow.expectAllVersions([`Version 1: ${publishedOn}`, 'Version 2: Unpublished']);
        await workflow.chooseVersion(1);
        await expectLeftRegion(workflow, {status: 'Published', version: 1});
        await workflow.expectPublishingControls(['Unpublish']);
        await expect(workflow.titleLine()).toHaveText(firstTitle);

        // Reload on Version 1: the newest version again (Rule 12).
        await page.reload();
        await workflow.expectOpen(submissionId);
        await workflow.expectPageHeading('Title & Abstract');
        await expectLeftRegion(workflow, {status: 'Unpublished', version: 2});
        await expect(workflow.titleLine()).toHaveText(secondTitle);

        // The Author's "All Versions", from My Submissions: Version 2, then
        // Version 1, neither with publishing controls (Rules 17, 17c; Actors
        // row 10).
        const author = await workflowAs(asUser, appContext, 'author.alex');
        await author.workflow.gotoAuthor(submissionId);
        await author.workflow.selectPage('Title & Abstract');
        await expectLeftRegion(author.workflow, {status: 'Unpublished', version: 2});
        await expect(author.workflow.controlsRight()).toHaveCount(0);
        await author.workflow.chooseVersion(1);
        await expectLeftRegion(author.workflow, {status: 'Published', version: 1});
        await expect(author.workflow.controlsRight()).toHaveCount(0);

        // No version published any more (Rules 17, 17a, 17d, 18c): Version 1
        // unpublished reads "Unpublished", Version 2 "Unscheduled" with
        // "Preview" and "Publish" and still no language line; the bubble
        // names the stage.
        await workflow.chooseVersion(1);
        await workflow.unpublish();
        await expectLeftRegion(workflow, {status: 'Unpublished', version: 1});
        await workflow.chooseVersion(2);
        await expectLeftRegion(workflow, {status: 'Unscheduled', version: 2});
        await workflow.expectPublishingControls(['Preview', 'Publish']);
        await workflow.expectStage('Production');

        // Control: the second monograph, never published, has its language
        // line with "Change", version 1, and one version listed (Rules 17,
        // 17a–17c).
        await workflow.gotoEditorial(unpublishedId);
        await workflow.selectPage('Title & Abstract');
        await expectLeftRegion(workflow, {status: 'Unscheduled', version: 1, change: true});
        await workflow.expectAllVersions(['Version 1: Unscheduled']);
    });

    test('S19: a scheduled monograph moved to another stage and back', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s19', testInfo);
        const secondTag = makeTag('s19b', testInfo);
        const nextYear = new Date().getFullYear() + 1;
        const [{submissionId}, {submissionId: queuedId}] = await Promise.all([
            seed(ompApi, tag, inCopyediting({published: true, datePublished: `${nextYear}-06-15`})),
            seed(ompApi, secondTag, inCopyediting()),
        ]);
        const {page, workflow} = await workflowAs(asUser, appContext, 'manager.maya');

        /** Press a stage's decision button, walk its page to "Record Decision", and open the monograph again. */
        const recordAndReopen = async (id, decision) => {
            await workflow.actionButton(decision).click();
            await expect(page.getByRole('heading', {level: 1, name: new RegExp(`^${decision}`)})).toBeVisible({timeout: 30_000});
            await expect(page).toHaveURL(/\/decision\/record\//);
            await walkDecisionWizard(page);
            await workflow.gotoEditorial(id);
        };

        // "Send To Production" (Rules 5, 7, 11, 17e, 18f): the scheduled
        // monograph lands on "Copyediting"; recorded, it stands in
        // Production, still "Scheduled" and still with "Unschedule".
        await workflow.gotoEditorial(submissionId);
        await workflow.expectStage('Scheduled');
        await workflow.expectStageHeading('Copyediting');
        expect(await workflow.stripedLabels()).toEqual(['Copyediting']);
        await recordAndReopen(submissionId, 'Send To Production');
        await workflow.expectStage('Scheduled');
        await workflow.expectStriped('Production');
        expect(await workflow.stripedLabels()).toEqual(['Production']);
        await workflow.selectPage('Title & Abstract');
        await workflow.expectPublicationStatus('Scheduled');
        await workflow.expectPublishingControls(['Preview', 'Unschedule']);

        // "Back To Copyediting", recorded the same way (Rules 5, 7, 17e, 18f).
        await workflow.selectStage('Production');
        await recordAndReopen(submissionId, 'Back To Copyediting');
        await workflow.expectStage('Scheduled');
        await workflow.expectStriped('Copyediting');
        expect(await workflow.stripedLabels()).toEqual(['Copyediting']);
        await workflow.selectPage('Title & Abstract');
        await workflow.expectPublicationStatus('Scheduled');
        await workflow.expectPublishingControls(['Preview', 'Unschedule']);

        // Control: "Send To Production" on the monograph that is not
        // scheduled: the bubble names the stage, and the page offers
        // "Publish" and no "Unschedule" (Rules 5, 7, 17d).
        await workflow.gotoEditorial(queuedId);
        await workflow.expectStageHeading('Copyediting');
        await recordAndReopen(queuedId, 'Send To Production');
        await workflow.expectStage('Production');
        expect(await workflow.stripedLabels()).toEqual(['Production']);
        await workflow.selectPage('Title & Abstract');
        await workflow.expectPublishingControls(['Preview', 'Publish']);
    });

    test('S20: a manager\'s own monographs in review and declined', async ({asUser, ompApi, appContext}, testInfo) => {
        test.slow();
        const tag = makeTag('s20', testInfo);
        const threeRole = `${tag}ml`;
        const productionEditor = `${tag}pe`;
        const author = `${tag}au`;
        await ompApi.createContext({
            tag,
            users: [
                user(threeRole, 'Mila', 'Manager', ['manager', 'layoutEditor', 'author']),
                user(productionEditor, 'Pia', 'Production', ['productionEditor']),
                user(author, 'Ada', 'Author', ['author']),
            ],
        });
        const seedOn = (subTag, extra) =>
            ompApi.createSubmission({tag: subTag, context: tag, title: `Submission ${subTag}`, ...extra});
        const [{submissionId: ownRoundId}, {submissionId: ownDeclinedId}, {submissionId: otherDeclinedId}] =
            await Promise.all([
                seedOn(`${tag}a`, {
                    submitter: threeRole,
                    decisions: ['sendExternalReview'],
                    reviewRounds: [{stage: 'external', reviewers: []}],
                }),
                seedOn(`${tag}b`, {submitter: threeRole, decisions: ['initialDecline']}),
                seedOn(`${tag}c`, {
                    submitter: author,
                    decisions: ['initialDecline'],
                    participants: [{username: threeRole, role: 'layoutEditor'}],
                }),
            ]);

        // Control first: the Production editor, assigned to none of them,
        // finds "Revert Decline" and "Delete" on "Submission" of both
        // declined monographs (Actors, "Terms used below" and row 9; Rule
        // 19), the positive control for the "Delete" missing below (M4).
        const pe = await workflowAs(asUser, appContext, productionEditor, tag);
        for (const id of [ownDeclinedId, otherDeclinedId]) {
            await pe.workflow.gotoEditorial(id);
            await pe.workflow.expectStageHeading('Submission');
            await expect(pe.workflow.actionButton('Revert Decline')).toBeVisible({timeout: 30_000});
            await expect(pe.workflow.actionButton('Delete')).toBeVisible();
        }

        // Their own round by the dashboard address: the editorial view lands
        // on "Review Round 1" with the round's panels (Rules 11, 20b). The
        // "Error" dialog over it (A12) is answered "OK" whenever it comes and
        // not asserted; the decision buttons (A13) are neither pressed nor
        // asserted.
        const {page, workflow} = await workflowAs(asUser, appContext, threeRole, tag);
        await workflow.dismissErrorDialogsAsTheyCome();
        const openOwnRound = async () => {
            await workflow.gotoEditorial(ownRoundId);
            await workflow.expectSelected('Review Round 1');
            await workflow.expectStageHeading('External Review (Round 1)');
            await expect(workflow.panel('Reviewers')).toBeVisible({timeout: 30_000});
        };
        await openOwnRound();
        await expect(page).toHaveURL(/\/dashboard\/editorial/);
        await expect(workflow.statusBox('Round 1 Status')).toBeVisible();
        await expect(workflow.panel('Files for Review')).toBeVisible();
        await expect(workflow.noAccessBox()).toHaveCount(0);

        // What works there (Rule 20c): "Add discussion", "Notify" on a
        // participant's name and the header's "Library" each open their own
        // window. The panel is opened afresh after the first two, whose
        // forms are left unsaved.
        const discussions = new DiscussionList(page, tag, {heading: 'Review Discussions'});
        const discussionForm = await discussions.openAdd();
        await expect(discussionForm.title()).toBeVisible();
        await openOwnRound();
        const participants = new ParticipantsPanel(page, tag, {appContext});
        const notify = await participants.openNotify('Mila Manager');
        await expect(notify.sentence('Mila Manager')).toBeVisible();
        await openOwnRound();
        const library = await workflow.openLibrary();
        await expect(library).toContainText('Submission Library');
        await workflow.closeLibrary();

        // Their own declined monograph: "Submission", open with its panels,
        // offers no "Delete" (Actors row 9; Rules 11, 20b).
        await workflow.gotoEditorial(ownDeclinedId);
        await workflow.expectStage('Declined');
        await workflow.expectStageHeading('Submission');
        await expectStageOpen(workflow);
        await expect(workflow.panel('Submission Files')).toBeVisible();
        await expect(workflow.participantsHeading()).toBeVisible();
        await expect(workflow.dialog().getByRole('button', {name: 'Delete', exact: true})).toHaveCount(0);

        // Layout Editor of a declined monograph: "Submission" is the one
        // no-access box, and no "Delete" (Actors row 9; Rule 13).
        await workflow.gotoEditorial(otherDeclinedId);
        await workflow.expectStage('Declined');
        await workflow.expectStageHeading('Submission');
        await workflow.expectNoAccessOnly();
        await expect(workflow.dialog().getByRole('button', {name: 'Delete', exact: true})).toHaveCount(0);
    });
});
