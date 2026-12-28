// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U22-my-submissions.spec.js
 *
 * My Submissions (author dashboard) — the OMP suite of stable-3_5_0, one
 * test per canonical scenario of the spec, all five, in the press's words
 * (press, monograph, series, Press Manager, Series Editor): the common 1–3
 * and 5, and the journal-and-press 4 with its {OMP} bullet (the Internal
 * Review round). A press schedules by a future "Date Published" on the
 * "Catalog Entry" page, which S3's Press Manager saves before "Publish".
 * Spec: lines/stable-3_5_0/docs/specs/U22-my-submissions.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): 🐞 A7, A9, A10, A11, OMP2; ❓ A2, A4,
 * A5. A1 and OMP1 are read only as scenarios 4 and 3 state them.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only. S1 rides publicknowledge as author.alex (with author.bea
 * and manager.maya for its refusals); S2–S5 have scratch presses with
 * throwaway accounts, because badge counts and landings need a list only
 * the test controls. S2 saves its first draft on "Contributors" in the
 * wizard itself, since no seed key does (fn-s2). A sign-in whose landing is
 * read (S1, all of S5) goes through the press's own login page in a fresh
 * browser context; the other accounts come signed in from `asUser`. S5's
 * no-role account is minted in a second press and never enrolled in the
 * first (fn-s5).
 *
 * Mail is read by the throwaway author's address (PRINCIPLES A8): S2 by the
 * deleted draft's title, after the third draft's acknowledgement has
 * arrived; S3 as a count before and after the walk. Every absence is read
 * settled and paired with a positive control taken the same way (M4, M6).
 * A submitted row holds a disabled checkbox in selection mode, hidden from
 * view, so "no checkbox" is read as no enabled one (fn-v8). A sidebar badge
 * may follow the rows by five seconds; its reads wait. No sleeps.
 */
const {test, expect} = require('../support/fixtures.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {EditorialDashboardPage} = require('../../../../shared/playwright/pages/EditorialDashboardPage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');
const {
    STEPS,
    wizardUrl,
    expectWizardOpen,
    expectStep,
    continueUntil,
    saveForLater,
    completeAndSubmitDraft,
} = require('../pages/SubmissionWizardPages.js');
const {
    standaloneUploadWizard,
    attachInStandaloneUploadWizard,
    cancelStandaloneUploadWizard,
    completeStandaloneUploadWizard,
    closeUploadWizard,
    openEditorial,
    confirmReviewAsEditor,
} = require('../pages/ReviewStagePages.js');
const {PublishScreen} = require('../pages/PublishSchedulePages.js');
const {publicUserMenu} = require('../pages/LoginSessionsPages.js');

const PRESS = 'publicknowledge';
const DAYS_FILTER = 'Days since last activity';
const EDITOR_FILTER = 'Assigned To Editor';
const UNSAVED_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';
const VIEWS = [
    'Active submissions',
    'Revisions requested',
    'Revisions submitted',
    'Incomplete submissions',
    'Scheduled for publication',
    'Published',
    'Declined',
];
const EMPTY = /^\s*$/;

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u22${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway user spec for the context scenario. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

/**
 * Sign in on a press's own login page in a fresh, state-less browser
 * context (Rule 3: that page decides the landing), hand the page to `walk`
 * once the browser has left /login, and close the context.
 */
async function signedInOnPressLogin(browser, baseURL, contextPath, username, walk) {
    const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
    try {
        const page = await context.newPage();
        const login = new LoginPage(page);
        await login.gotoContext(contextPath);
        await login.signIn(username, getPassword(username));
        await walk(page);
    } finally {
        await context.close();
    }
}

/**
 * The press's public home page `{press}/index`, signed in: the press name
 * as the page heading and the account named in the header, and no backend
 * sidebar.
 */
async function expectPressHome(page, contextPath, username) {
    await expect(page).toHaveURL(new RegExp(`/index\\.php/${contextPath}/index$`), {timeout: 30_000});
    await expect(page.getByRole('heading', {level: 1, name: `Scratch context ${contextPath}`})).toBeVisible({
        timeout: 30_000,
    });
    await expect(publicUserMenu(page)).toContainText(username);
    await expect(page.locator('#app-nav')).toHaveCount(0);
}

/** The access-denied page with the given sentence: no list, no backend sidebar, no workflow panel. */
async function expectAccessDenied(page, sentence) {
    await expect(sentence).toBeVisible({timeout: 30_000});
    await expect(page).toHaveURL(/\/user\/authorizationDenied/);
    await expect(page.locator('#app-nav')).toHaveCount(0);
    await expect(page.getByRole('heading', {name: /^Workflow:/})).toHaveCount(0);
    await expect(page.getByRole('heading', {name: /^Active submissions/})).toHaveCount(0);
}

/**
 * Search the open view for one submission. Its row can stand in the list
 * before the search is answered, so the address is waited for too: it
 * carries the phrase from then on.
 */
async function searchedRow(mySub, tag) {
    const row = await mySub.findRowByTag(tag);
    await expect(mySub.page).toHaveURL((url) => url.searchParams.get('searchPhrase') === tag);
    return row;
}

/**
 * The list's next answer, whichever view is open (`_submissions/assigned`,
 * `_submissions/reviews`; the badges' `viewsCount` aside). Armed before the
 * press that loads the list again, it bounds a "nothing changed".
 */
function nextListAnswer(page) {
    return page.waitForResponse((r) => /\/_submissions\b(?!\/viewsCount)/.test(r.url()), {timeout: 60_000});
}

/** A row whose round awaits the author's revisions (Rule 7a). */
async function expectRevisionRequested(mySub, row, stage) {
    await expect(row).toBeVisible();
    await expect(mySub.stageCell(row)).toHaveText(stage);
    await expect(mySub.activityCell(row)).toContainText('Revision requested');
    await expect(mySub.reviewCounter(row)).toHaveCount(0);
    await expect(mySub.submitRevisionsButton(row)).toBeVisible();
}

/** A row whose revisions were delivered: the counter alone, no message and no button (Rules 7a, 7b; the control). */
async function expectDelivered(mySub, row, counter) {
    await expect(row).toBeVisible();
    await expect(mySub.activityCell(row)).toHaveText(counter);
    await expect(mySub.submitRevisionsButton(row)).toHaveCount(0);
    await expect(mySub.actionsCell(row)).toHaveText('View');
}

test.describe('My submissions (U22)', () => {
    test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(300_000));

    test('S1: track and open a submission', {tag: '@smoke'}, async ({browser, baseURL, asUser, ompApi}, testInfo) => {
        const tag = makeTag('s1', testInfo);
        // The title avoids the word "Submission", the stage bubble's label.
        const {submissionId} = await ompApi.createSubmission({
            tag,
            context: PRESS,
            submitter: 'author.alex',
            title: `arta${tag}`,
        });

        await signedInOnPressLogin(browser, baseURL, PRESS, 'author.alex', async (page) => {
            const mySub = new MySubmissionsPage(page, PRESS);

            // Signed in on the press's own login page: My Submissions, "Active
            // submissions", with the sidebar group (Rules 1, 3).
            await mySub.expectLanded();

            // The retired submission-list address forwards to the same list
            // (Rule 3).
            await mySub.gotoRetiredListAddress();
            await mySub.expectLanded();

            // The row: ID, authors and title, stage bubble; the Editorial
            // Activity cell is empty (Rules 4, 7e; the bubble is the
            // non-empty control).
            const row = await searchedRow(mySub, tag);
            await expect(row.getByRole('cell').first()).toHaveText(String(submissionId));
            await expect(row.getByRole('rowheader')).toContainText('Author');
            await expect(row.getByRole('rowheader')).toContainText(`arta${tag}`);
            await expect(mySub.stageCell(row)).toHaveText('Submission');
            await expect(mySub.activityCell(row)).toHaveText(EMPTY);
            await expect(mySub.actionsCell(row)).toHaveText('View');

            // "View": a panel over the list; the address records which
            // submission is open (Rule 8).
            const workflow = new WorkflowPage(page, PRESS);
            const urlBefore = page.url();
            await workflow.openFromRow(row, submissionId);
            await mySub.expectWorkflowOpen();
            await expect(page).toHaveURL((url) => url.searchParams.get('workflowSubmissionId') === String(submissionId));

            // "Close": the list, at the exact address it left.
            await mySub.closeWorkflow();
            await expect(row).toBeVisible();
            await expect(page).toHaveURL(urlBefore);

            // The browser's Back button closes the panel by leaving the list:
            // it goes to the page loaded before the list, here the profile,
            // whatever views were opened on the list since (Rule 8, finding
            // T-omp-1).
            await page.goto(`/index.php/${PRESS}/user/profile`);
            await expect(page.getByRole('heading', {level: 1, name: 'Profile'})).toBeVisible({timeout: 30_000});
            await mySub.goto();
            await mySub.openView('Declined');
            await mySub.openView('Active submissions');
            await workflow.openFromRow(await searchedRow(mySub, tag), submissionId);
            await mySub.goBackFromWorkflow();
            await expect(page).toHaveURL(/\/user\/profile/, {timeout: 30_000});
            await expect(page.getByRole('heading', {level: 1, name: 'Profile'})).toBeVisible({timeout: 30_000});

            // The old author-dashboard link: My Submissions with that
            // monograph's panel already open (Rule 3).
            await mySub.gotoOldAuthorDashboardLink(submissionId);
            await mySub.expectForwardedToPanel(submissionId);
            await workflow.expectOpen(submissionId);
        });

        // The same link in a second author's browser: the stage refusal
        // (Rule 3).
        const beaPage = await (await asUser('author.bea')).newPage();
        const bea = new MySubmissionsPage(beaPage, PRESS);
        await bea.gotoOldAuthorDashboardLink(submissionId);
        await expectAccessDenied(beaPage, bea.workflowAccessDenied());
        await expect(bea.authorRoleMissing()).toHaveCount(0);

        // The same link for a Press Manager who does not author: the
        // missing-role refusal (Rule 3).
        const managerPage = await (await asUser('manager.maya')).newPage();
        const manager = new MySubmissionsPage(managerPage, PRESS);
        await manager.gotoOldAuthorDashboardLink(submissionId);
        await expectAccessDenied(managerPage, manager.authorRoleMissing());
        await expect(manager.workflowAccessDenied()).toHaveCount(0);

        // Control: the same Press Manager types the list's address
        // (Actors row 1).
        await managerPage.goto(manager.url());
        await expectAccessDenied(managerPage, manager.accessDenied());
    });

    test('S2: resume and clean up drafts', async ({asUser, ompApi, pkpMail}, testInfo) => {
        const tag = makeTag('s2', testInfo);
        const author = `${tag}au`;
        const authorEmail = `${author}@mail.test`;
        await ompApi.createContext({tag, users: [user(author, 'Ada', 'Author', ['author'])]});
        const seedDraft = (title, extra = {}) =>
            ompApi.createSubmission({tag, context: tag, submitter: author, title: `${title}${tag}`, submitted: false, ...extra});
        const first = await seedDraft('drafta');
        const second = await seedDraft('draftb');
        const third = await seedDraft('draftc', {files: [{file: 'article.pdf'}]});
        await ompApi.createSubmission({tag, context: tag, submitter: author, title: `subm${tag}`});

        // Given: the first draft saved on "Contributors" with "Save for
        // Later" (fn-s2: no seed key does it).
        const context = await asUser(author);
        const page = await context.newPage();
        await page.goto(wizardUrl(tag, first.submissionId));
        await expectWizardOpen(page);
        await expectStep(page, STEPS.details);
        await continueUntil(page, STEPS.contributors);
        await saveForLater(page);

        const mySub = new MySubmissionsPage(page, tag);
        const firstRow = mySub.row(`drafta${tag}`);
        const secondRow = mySub.row(`draftb${tag}`);
        const thirdRow = mySub.row(`draftc${tag}`);
        const submittedRow = mySub.row(`subm${tag}`);

        // "Incomplete submissions": the drafts and not the submitted
        // monograph; each draft has the "Incomplete" bubble, "Complete
        // submission" and no "View" (Rules 2, 4, 6; the submitted row's
        // "View" below is the control).
        await mySub.goto();
        await mySub.openView('Incomplete submissions');
        await mySub.expectViewHeading('Incomplete submissions', 3);
        for (const row of [firstRow, secondRow, thirdRow]) {
            await expect(row).toBeVisible();
            await expect(mySub.stageCell(row)).toHaveText('Incomplete');
            await expect(mySub.completeSubmissionButton(row)).toBeVisible();
            await expect(mySub.viewButton(row)).toHaveCount(0);
            await expect(mySub.actionsCell(row)).toHaveText(EMPTY);
        }
        await expect(submittedRow).toHaveCount(0);

        // "Complete submission" on the first draft: the wizard reopens at
        // "Contributors", the step it was saved on (Rule 6).
        await mySub.completeSubmissionButton(firstRow).click();
        await expectWizardOpen(page);
        await expect(page).toHaveURL((url) => url.searchParams.get('id') === String(first.submissionId));
        await expectStep(page, STEPS.contributors);

        // On the second draft: the first step, "Details" (Rule 6). Its
        // address is kept for the read after the deletion.
        await mySub.goto();
        await mySub.openView('Incomplete submissions');
        await mySub.completeSubmissionButton(secondRow).click();
        await expectWizardOpen(page);
        await expectStep(page, STEPS.details);
        await expect(page).toHaveURL((url) => url.searchParams.get('id') === String(second.submissionId));
        const secondWizardAddress = page.url();

        // "Active submissions": drafts and submitted together, the drafts
        // here as well as under "Incomplete submissions" (Rule 2).
        await mySub.goto();
        await mySub.expectViewHeading('Active submissions', 4);
        for (const row of [firstRow, secondRow, thirdRow, submittedRow]) {
            await expect(row).toBeVisible();
        }
        await expect(mySub.viewButton(submittedRow)).toBeVisible();

        // "More Actions" → "Delete Incomplete Submissions": a checkbox on
        // each draft row and none on the submitted one (Rule 9a). Tick the
        // second draft.
        await mySub.enterBulkDeleteSelection();
        for (const row of [firstRow, secondRow, thirdRow]) {
            await mySub.expectRowTicked(row, false);
        }
        await mySub.expectNoCheckbox(submittedRow);
        await expect(mySub.bulkDeleteButton()).toBeDisabled();
        await mySub.checkRowCheckbox(secondRow);
        await expect(mySub.bulkDeleteButton()).toBeEnabled();

        // What keeps the tick (Rule 9e): Escape in the confirm dialog, a
        // panel opened and closed, the open view's own sidebar entry.
        const dialog = await mySub.openBulkDeleteConfirm();
        await expect(dialog).toContainText(
            'Are you sure you want to delete the selected items? This action cannot be undone.'
        );
        await expect(dialog.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        await mySub.escapeBulkDeleteConfirm();
        const secondAloneTicked = async () => {
            await mySub.expectRowTicked(secondRow);
            await mySub.expectRowTicked(firstRow, false);
            await mySub.expectRowTicked(thirdRow, false);
        };
        await secondAloneTicked();
        await mySub.viewButton(submittedRow).click();
        await mySub.expectWorkflowOpen();
        const relisted = nextListAnswer(page);
        await mySub.closeWorkflow();
        await relisted;
        await secondAloneTicked();
        await mySub.openView('Active submissions');
        await secondAloneTicked();

        // What drops the tick (Rule 9d): a sort, then a reload. Selection
        // mode ends, and entered again it has no draft ticked.
        const noneTicked = async () => {
            for (const row of [firstRow, secondRow, thirdRow]) {
                await mySub.expectRowTicked(row, false);
            }
            await expect(mySub.bulkDeleteButton()).toBeDisabled();
        };
        await mySub.sortBy('ID');
        await mySub.expectSelectionModeOff(secondRow);
        await mySub.enterBulkDeleteSelection();
        await noneTicked();
        await mySub.checkRowCheckbox(secondRow);
        await mySub.expectRowTicked(secondRow);
        await page.reload();
        await mySub.expectSelectionModeOff(secondRow);
        await mySub.enterBulkDeleteSelection();
        await noneTicked();

        // A ticked draft submitted meanwhile (Rules 6, 9c): the second and
        // the third draft are ticked, the third is submitted in a second tab
        // of the same session, and "Confirm" in the first tab is refused.
        await mySub.checkRowCheckbox(secondRow);
        await mySub.checkRowCheckbox(thirdRow);
        await mySub.expectRowTicked(secondRow);
        await mySub.expectRowTicked(thirdRow);
        const tab = await context.newPage();
        const tabSub = new MySubmissionsPage(tab, tag);
        await tabSub.goto();
        await tabSub.completeSubmissionButton(tabSub.row(`draftc${tag}`)).click();
        await expectWizardOpen(tab);
        await expect(tab).toHaveURL((url) => url.searchParams.get('id') === String(third.submissionId));
        await completeAndSubmitDraft(tab, null);
        await tab.close();

        await mySub.openBulkDeleteConfirm();
        await mySub.confirmBulkDelete();
        await expect(mySub.errorWindow()).toBeVisible({timeout: 30_000});
        await expect(mySub.errorWindow()).toContainText('The requested resource was not found.');
        await mySub.closeErrorWindow();
        await expect(mySub.viewButton(thirdRow)).toBeVisible({timeout: 30_000});
        await expect(mySub.completeSubmissionButton(thirdRow)).toHaveCount(0);
        await expect(secondRow).toBeVisible();
        await expect(mySub.completeSubmissionButton(secondRow)).toBeVisible();
        await mySub.expectViewHeading('Active submissions', 4);
        await expect(page.getByRole('table').getByRole('checkbox', {checked: true})).toHaveCount(0);

        // "Delete Incomplete Submissions", then "Confirm", with the second
        // draft alone ticked: it is gone at once, and the badges follow,
        // without a reload (Rules 9b, 10).
        await page.reload();
        await mySub.expectViewHeading('Active submissions', 4);
        await mySub.expectViewCount('Active submissions', 4);
        await mySub.expectViewCount('Incomplete submissions', 2);
        await mySub.enterBulkDeleteSelection();
        await mySub.expectNoCheckbox(submittedRow);
        await mySub.expectNoCheckbox(thirdRow);
        await mySub.checkRowCheckbox(secondRow);
        await mySub.openBulkDeleteConfirm();
        expect((await mySub.confirmBulkDelete()).ok(), 'the deletion').toBe(true);
        await expect(secondRow).toHaveCount(0, {timeout: 30_000});
        await expect(mySub.bulkDeleteConfirmDialog()).toHaveCount(0, {timeout: 30_000});
        await mySub.expectViewHeading('Active submissions', 3);
        await expect(firstRow).toBeVisible();
        await mySub.expectViewCount('Active submissions', 3);
        await mySub.expectViewCount('Incomplete submissions', 1);

        // The deleted draft (Side effects): under neither view, and nothing
        // on the list offers to restore it (the "More Actions" menu's own
        // entry is the control).
        await mySub.openView('Incomplete submissions');
        await mySub.expectViewHeading('Incomplete submissions', 1);
        await expect(firstRow).toBeVisible();
        await expect(secondRow).toHaveCount(0);
        await mySub.openView('Active submissions');
        await mySub.expectViewHeading('Active submissions', 3);
        await expect(firstRow).toBeVisible();
        await expect(secondRow).toHaveCount(0);
        await mySub.moreActionsButton().click();
        await expect(mySub.bulkDeleteMenuItem()).toBeVisible({timeout: 30_000});
        await expect(page.getByRole('menuitem')).toHaveCount(1);
        // A press outside closes the menu (Escape does not while the focus
        // is on its button).
        await mySub.heading().click();
        await expect(mySub.bulkDeleteMenuItem()).toBeHidden({timeout: 30_000});
        await expect(page.getByRole('button', {name: /restore|undo/i})).toHaveCount(0);

        // No email about it: the third draft's acknowledgement, to the same
        // address, is the control that mail arrives.
        await pkpMail.expectNone({
            to: authorEmail,
            contains: `draftb${tag}`,
            afterControl: {to: authorEmail, contains: `draftc${tag}`},
        });

        // Control: the submitted monograph, which had no checkbox, is still
        // listed (Actors row 6, Rule 9a).
        await expect(submittedRow).toBeVisible();
        await expect(mySub.viewButton(submittedRow)).toBeVisible();

        // The deleted draft's wizard address, which opened the wizard above
        // (Side effects).
        const gone = await page.goto(secondWizardAddress);
        expect(gone?.status(), 'the deleted draft\'s wizard address').toBe(404);
        await expect(page.getByText('404 Not Found').first()).toBeVisible();
        await expect(page.locator('.pkpSteps__buttons')).toHaveCount(0);
    });

    test('S3: browse the views and search', async ({asUser, ompApi, pkpMail, appContext}, testInfo) => {
        const tag = makeTag('s3', testInfo);
        // A scratch press, which holds no categories (fn-s3). No two titles
        // share a word: the tag is glued to each word of a title.
        const author = `${tag}au`;
        const authorEmail = `${author}@mail.test`;
        const other = `${tag}bu`;
        const manager = `${tag}mg`;
        const words = (title) => title.split(' ').map((word) => `${word}${tag}`).join(' ');
        const quokka = words('Quokka habitat survey');
        const lichen = words('Lichen growth record');
        await ompApi.createContext({
            tag,
            users: [
                user(author, 'Vera', 'Views', ['author']),
                user(other, 'Otto', 'Other', ['author']),
                user(manager, 'Mona', 'Manager', ['manager']),
            ],
        });
        const seed = (title, extra = {}) =>
            ompApi.createSubmission({tag, context: tag, submitter: author, title, ...extra});
        const toProduction = ['skipExternalReview', 'sendToProduction'];
        await seed(quokka, {decisions: toProduction, published: true});
        await seed(lichen, {decisions: ['skipExternalReview'], published: true});
        await seed(`decl${tag}`, {decisions: ['initialDecline']});
        await seed(`copy${tag}`, {decisions: ['skipExternalReview']});
        const {submissionId: prodId} = await seed(`prod${tag}`, {decisions: toProduction});
        await seed(`other${tag}`, {submitter: other});

        const mailBefore = await pkpMail.count({to: authorEmail});
        const page = await (await asUser(author)).newPage();
        const mySub = new MySubmissionsPage(page, tag);
        const quokkaRow = mySub.row(`Quokka${tag}`);
        const lichenRow = mySub.row(`Lichen${tag}`);
        await mySub.goto();

        // The sidebar's view entries: each opens the list under its own
        // heading with its count, the badge carrying the same number
        // (Rules 1, 2). The other author's monograph is in none of them
        // (Actors row 2; the counts leave no row over for it).
        const expectedCounts = {
            'Active submissions': 2,
            'Revisions requested': 0,
            'Revisions submitted': 0,
            'Incomplete submissions': 0,
            'Scheduled for publication': 0,
            'Published': 2,
            'Declined': 1,
        };
        for (const name of VIEWS) {
            await mySub.openView(name);
            await mySub.expectViewHeading(name, expectedCounts[name]);
            await mySub.expectViewCount(name, expectedCounts[name]);
            await expect(mySub.viewButton(page)).toHaveCount(expectedCounts[name]);
            await expect(mySub.row(`other${tag}`)).toHaveCount(0);
        }

        // "Active submissions": the monograph in Copyediting (Rules 2, 7c).
        await mySub.openView('Active submissions');
        const copyRow = mySub.row(`copy${tag}`);
        await expect(copyRow).toBeVisible();
        await expect(mySub.stageCell(copyRow)).toHaveText('Copyediting');
        await expect(mySub.activityCell(copyRow)).toHaveText('Copyedited Files Uploaded: 0');

        // "Published": both published monographs; the one published from
        // Production has an empty cell, the one published from Copyediting
        // the copyedited-files count (Rules 2, 7c, 7e).
        await mySub.openView('Published');
        await mySub.expectViewHeading('Published', 2);
        await expect(mySub.stageCell(quokkaRow)).toHaveText('Published');
        await expect(mySub.activityCell(quokkaRow)).toHaveText(EMPTY);
        await expect(mySub.stageCell(lichenRow)).toHaveText('Published');
        await expect(mySub.activityCell(lichenRow)).toHaveText('Copyedited Files Uploaded: 0');

        // "Declined": the "Declined" bubble and an empty cell (Rules 2, 4, 7e).
        await mySub.openView('Declined');
        await mySub.expectViewHeading('Declined', 1);
        const declRow = mySub.row(`decl${tag}`);
        await expect(mySub.stageCell(declRow)).toHaveText('Declined');
        await expect(mySub.activityCell(declRow)).toHaveText(EMPTY);

        // A view holding nothing (Rule 4; on a press "Revisions requested").
        await mySub.openView('Revisions requested');
        await mySub.expectViewHeading('Revisions requested', 0);
        await expect(mySub.emptyState()).toBeVisible();

        // The search box on "Published": one title narrows the list to its
        // monograph, the heading count follows and the badge does not
        // (Rule 5).
        await mySub.openView('Published');
        await mySub.expectViewHeading('Published', 2);
        await mySub.searchFor(quokka);
        await mySub.expectViewHeading('Published', 1);
        await expect(quokkaRow).toBeVisible();
        await expect(lichenRow).toHaveCount(0);
        await mySub.expectViewCount('Published', 2);

        // One word of each title: both monographs, each matching one of the
        // two words (Rule 5).
        await mySub.searchFor(`habitat${tag} Lichen${tag}`);
        await mySub.expectViewHeading('Published', 2);
        await expect(quokkaRow).toBeVisible();
        await expect(lichenRow).toBeVisible();

        // "Filters" on a press: "Days since last activity" alone (Rule 5,
        // OMP1). The panel's field labels are read whole, so any other field
        // would show in the list.
        const filters = await mySub.openFilters();
        await expect(filters.getByRole('slider', {name: DAYS_FILTER})).toBeVisible();
        await expect(filters.locator('legend, label, .pkpFormFieldLabel').filter({visible: true})).toHaveText([DAYS_FILTER]);
        await expect(filters.locator('input[type="checkbox"], .pkpAutosuggest__input, [role="combobox"]')).toHaveCount(0);
        for (const absent of ['Section', 'Series', 'Issues', 'Categories', EDITOR_FILTER]) {
            await expect(mySub.filterField(absent)).toHaveCount(0);
        }
        await mySub.closeFilters();

        // The author's mailbox: nothing has arrived (Side effects; read
        // after the walk's own list answers).
        expect(await pkpMail.count({to: authorEmail})).toBe(mailBefore);

        // The submission at Production: under "Active submissions" with the
        // "Production" bubble (Rules 2, 4).
        await mySub.goto();
        await mySub.expectViewHeading('Active submissions', 2);
        const prodRow = mySub.row(`prod${tag}`);
        await expect(prodRow).toBeVisible();
        await expect(mySub.stageCell(prodRow)).toHaveText('Production');

        // The Press Manager schedules it, from the Dashboard: "Date
        // Published" 2030-01-01 saved on "Catalog Entry", then "Publish"
        // confirmed in the window that opens.
        const managerPage = await (await asUser(manager)).newPage();
        const dashboard = new EditorialDashboardPage(managerPage, tag);
        await dashboard.gotoView('active');
        const screen = new PublishScreen(managerPage, tag, {appContext});
        await screen.openFromRow(await dashboard.findRowByTag(`prod${tag}`), prodId);
        await screen.openEntryPage();
        await screen.saveEntry('datePublished', '2030-01-01');
        await screen.publish('Scheduled');

        // After the author's reload: under "Scheduled for publication" with
        // the "Scheduled" bubble and an empty cell, and no longer under
        // "Active submissions" (Rules 2, 10; the Copyediting row there is
        // the control).
        await page.reload();
        await mySub.expectViewHeading('Active submissions', 1);
        await expect(copyRow).toBeVisible();
        await expect(prodRow).toHaveCount(0);
        await mySub.expectViewCount('Active submissions', 1);
        await mySub.expectViewCount('Scheduled for publication', 1);
        await mySub.openView('Scheduled for publication');
        await mySub.expectViewHeading('Scheduled for publication', 1);
        await expect(prodRow).toBeVisible();
        await expect(mySub.stageCell(prodRow)).toHaveText('Scheduled');
        await expect(mySub.activityCell(prodRow)).toHaveText(EMPTY);

        // Control: searching the other author's title on "Active
        // submissions" finds no row (Actors row 2, Rule 5); the author's own
        // title, searched the same way, does.
        await mySub.openView('Active submissions');
        await searchedRow(mySub, `copy${tag}`);
        await mySub.expectNoRowFor(`other${tag}`);
        await mySub.expectViewHeading('Active submissions', 0);
        await expect(mySub.emptyState()).toBeVisible();
    });

    test('S4: act on a revision request', async ({asUser, ompApi}, testInfo) => {
        const tag = makeTag('s4', testInfo);
        const EXTERNAL = 'External Review (Round 1)';
        const INTERNAL = 'Internal Review (Round 1)';
        // The first scratch press, at the default review type (fn-s4).
        const author = `${tag}au`;
        const [revA, revB, revC, revInt] = ['ra', 'rb', 'rc', 'ri'].map((key) => `${tag}${key}`);
        await ompApi.createContext({
            tag,
            users: [
                user(author, 'Ada', 'Author', ['author']),
                user(revA, 'Rex', 'Reviewer', ['externalReviewer']),
                user(revB, 'Rita', 'Reviewer', ['externalReviewer']),
                user(revC, 'Rolf', 'Reviewer', ['externalReviewer']),
                user(revInt, 'Ira', 'Internal', ['internalReviewer']),
            ],
        });
        const seed = (title, decisions, reviewers = null, stage = 'external') =>
            ompApi.createSubmission({
                tag, context: tag, submitter: author, title: `${title}${tag}`, decisions,
                ...(reviewers ? {reviewRounds: [{stage, reviewers}]} : {}),
            });
        const accepted = (username) => ({username, status: 'accepted'});
        const completed = (username) => ({username, status: 'completed'});
        const declined = (username) => ({username, status: 'declined'});
        await seed('one', ['skipInternalReview', 'requestRevisions'], [accepted(revA)]);
        await seed('two', ['skipInternalReview', 'requestRevisions'], [accepted(revA)]);
        await seed('intl', ['sendInternalReview', 'requestRevisionsInternal'], [accepted(revInt)], 'internal');
        await seed('under', ['skipInternalReview'], [accepted(revA), completed(revB), declined(revC)]);
        await seed('fresh', ['skipInternalReview']);
        await seed('resub', ['skipInternalReview', 'resubmit'], [completed(revB)]);

        // The second scratch press, default review type "Open".
        const openTag = `${tag}o`;
        const openAuthor = `${openTag}au`;
        const openReviewer = `${openTag}rv`;
        const openEditor = `${openTag}ed`;
        await ompApi.createContext({
            tag: openTag,
            review: {defaultReviewMode: 'open'},
            users: [
                user(openAuthor, 'Olga', 'Open', ['author']),
                user(openReviewer, 'Omar', 'Openreviewer', ['externalReviewer']),
                user(openEditor, 'Oren', 'Editor', ['editor']),
            ],
        });
        const seedOpen = (title, status, extra = {}) =>
            ompApi.createSubmission({
                tag: openTag, context: openTag, submitter: openAuthor, title: `${title}${openTag}`,
                decisions: ['skipInternalReview'],
                reviewRounds: [{stage: 'external', reviewers: [{username: openReviewer, status}]}],
                ...extra,
            });
        const {submissionId: openId} = await seedOpen('read', 'completed', {
            participants: [{username: openEditor, role: 'editor'}],
        });
        await seedOpen('wait', 'accepted');

        const page = await (await asUser(author)).newPage();
        const mySub = new MySubmissionsPage(page, tag);
        const row = (title) => mySub.row(`${title}${tag}`);
        await mySub.goto();

        // "Revisions requested" and the Stage bubble (Rules 2, 4, 7a).
        await mySub.expectViewCount('Revisions requested', 4);
        await mySub.expectViewCount('Revisions submitted', 0);
        await mySub.openView('Revisions requested');
        await mySub.expectViewHeading('Revisions requested', 4);
        await expectRevisionRequested(mySub, row('one'), EXTERNAL);

        // The dialog cancelled with nothing attached: still listed, the cell
        // unchanged (Rule 7a). Closing the dialog loads the list again, and
        // that answer bounds the read.
        await mySub.submitRevisionsButton(row('one')).click();
        const relisted = nextListAnswer(page);
        await cancelStandaloneUploadWizard(page);
        expect((await relisted).ok(), 'the list loaded again').toBe(true);
        await mySub.expectViewHeading('Revisions requested', 4);
        await expectRevisionRequested(mySub, row('one'), EXTERNAL);

        // "Submit revisions": the dialog opens directly, with three steps
        // and no title of its own (its heading is empty); a file goes
        // through them (Rule 7a).
        await mySub.submitRevisionsButton(row('one')).click();
        const dialog = standaloneUploadWizard(page);
        await expect(dialog.getByRole('tab')).toHaveText(['1. Upload File', '2. Review Details', '3. Confirm'], {
            timeout: 20_000,
        });
        await expect(dialog.getByRole('heading', {level: 1, includeHidden: true})).toHaveText([EMPTY]);
        await completeStandaloneUploadWizard(page, `one-${tag}.txt`);

        // Back on the list: under "Revisions submitted", the badges moved
        // without a reload, the counter and no message in the cell, no
        // "Submit revisions" (Rules 7a, 7b, 10; the control; A1 as the
        // scenario states it).
        await mySub.expectViewHeading('Revisions requested', 3);
        await expect(row('one')).toHaveCount(0);
        await mySub.expectViewCount('Revisions requested', 3);
        await mySub.expectViewCount('Revisions submitted', 1);
        await mySub.openView('Revisions submitted');
        await mySub.expectViewHeading('Revisions submitted', 1);
        await expectDelivered(mySub, row('one'), 'Review update 0/1');

        // The dialog closed after a file is attached: the browser asks, and
        // the file counts as delivered all the same (Rules 7a, 7b).
        await mySub.openView('Revisions requested');
        await expectRevisionRequested(mySub, row('two'), EXTERNAL);
        await mySub.submitRevisionsButton(row('two')).click();
        const attached = await attachInStandaloneUploadWizard(page, `two-${tag}.txt`);
        expect(await closeUploadWizard(page, attached)).toBe(UNSAVED_QUESTION);
        await mySub.expectViewHeading('Revisions requested', 2);
        await expect(row('two')).toHaveCount(0);
        await mySub.openView('Revisions submitted');
        await mySub.expectViewHeading('Revisions submitted', 2);
        await expectDelivered(mySub, row('two'), 'Review update 0/1');

        // A press's Internal Review round: the same cell, button and
        // outcome (Rules 4, 7a).
        await mySub.openView('Revisions requested');
        await expectRevisionRequested(mySub, row('intl'), INTERNAL);
        await mySub.submitRevisionsButton(row('intl')).click();
        await completeStandaloneUploadWizard(page, `intl-${tag}.txt`);
        await mySub.expectViewHeading('Revisions requested', 1);
        await expect(row('intl')).toHaveCount(0);
        await mySub.openView('Revisions submitted');
        await mySub.expectViewHeading('Revisions submitted', 3);
        await expectDelivered(mySub, row('intl'), 'Review update 0/1');

        // A request toward a new round: the same cell and button; the upload
        // takes it out of "Revisions requested", and it is then under
        // "Active submissions" and not "Revisions submitted" (Rules 7a, 7b).
        await mySub.openView('Revisions requested');
        await expectRevisionRequested(mySub, row('resub'), EXTERNAL);
        await mySub.submitRevisionsButton(row('resub')).click();
        await completeStandaloneUploadWizard(page, `resub-${tag}.txt`);
        await mySub.expectViewHeading('Revisions requested', 0);
        await expect(mySub.emptyState()).toBeVisible();
        await mySub.expectViewCount('Revisions requested', 0);
        await mySub.openView('Revisions submitted');
        await mySub.expectViewHeading('Revisions submitted', 3);
        await expect(row('one')).toBeVisible();
        await expect(row('resub')).toHaveCount(0);
        await mySub.expectViewCount('Revisions submitted', 3);
        await mySub.openView('Active submissions');
        await mySub.expectViewHeading('Active submissions', 6);
        await expectDelivered(mySub, row('resub'), 'Review update 1/1');

        // Under review, nothing asked: the declined reviewer is not counted,
        // and a review that is not open shows no reviewer (Rules 4, 7b; the
        // Open press below is the control).
        await expect(mySub.stageCell(row('under'))).toHaveText(EXTERNAL);
        await expect(mySub.activityCell(row('under'))).toHaveText('Review update 1/2');
        await expect(mySub.reviewersAssignedLabel(row('under'))).toHaveCount(0);
        await expect(mySub.reviewerAvatars(row('under'))).toHaveCount(0);

        // A round with no reviewer yet (Rule 7b).
        await expect(mySub.stageCell(row('fresh'))).toHaveText(EXTERNAL);
        await expect(mySub.activityCell(row('fresh'))).toHaveText('Review update 0/0');

        // A submitted open review, no editor having confirmed it: the
        // counter and one avatar, whose popover names the reviewer and, in a
        // label of its own, the review type (Rule 7b).
        const openPage = await (await asUser(openAuthor)).newPage();
        const openSub = new MySubmissionsPage(openPage, openTag);
        const readRow = openSub.row(`read${openTag}`);
        const waitRow = openSub.row(`wait${openTag}`);
        const expectOneAvatar = async () => {
            await expect(openSub.reviewCounter(readRow)).toHaveText('Review update 1/1');
            await expect(openSub.reviewersAssignedLabel(readRow)).toBeVisible();
            await expect(openSub.reviewerAvatars(readRow)).toHaveCount(1);
        };
        await openSub.goto();
        await expectOneAvatar();
        const popover = await openSub.openReviewerPopover(readRow);
        await expect(popover).toContainText('Omar Openreviewer');
        await expect(popover.getByText('Open', {exact: true})).toHaveCount(1);
        await expect(popover.getByText('Open', {exact: true})).toBeVisible();
        await openSub.closeActivityPopover(readRow);

        // An open review not yet submitted: the counter alone (Rule 7b).
        await expect(openSub.activityCell(waitRow)).toHaveText('Review update 0/1');
        await expect(openSub.reviewersAssignedLabel(waitRow)).toHaveCount(0);
        await expect(openSub.reviewerAvatars(waitRow)).toHaveCount(0);

        // The Editor confirms the open review ("Read Review" › "Confirm"):
        // the author's cell reads the same after a reload (Rules 7b, 10).
        const editorPage = await (await asUser(openEditor)).newPage();
        await confirmReviewAsEditor(editorPage, await openEditorial(editorPage, openTag, openId), 'Omar Openreviewer');
        await openPage.reload();
        await expectOneAvatar();
    });

    test('S5: landing for an account holding other roles too', async ({ompApi, browser, baseURL}, testInfo) => {
        const tag = makeTag('s5', testInfo);
        const name = (key) => `${tag}${key}`;
        const accounts = {
            authorReviewer: user(name('ar'), 'Ann', 'Authrev', ['author', 'externalReviewer']),
            authorEditor: user(name('as'), 'Bo', 'Authed', ['author', 'sectionEditor']),
            editorReviewer: user(name('sr'), 'Cy', 'Edrev', ['sectionEditor', 'externalReviewer']),
            managerAuthor: user(name('ma'), 'Gil', 'Manauth', ['manager', 'author']),
            authorReader: user(name('ad'), 'Hal', 'Authread', ['author', 'reader']),
            translator: user(name('tr'), 'Ines', 'Translates', ['translator']),
            volumeEditor: user(name('ve'), 'Jon', 'Volumes', ['volumeEditor']),
            chapterAuthor: user(name('ca'), 'Kim', 'Chapters', ['chapterAuthor']),
            readerOnly: user(name('rd'), 'Ed', 'Readonly', ['reader']),
            authorOnly: user(name('ao'), 'Di', 'Authonly', ['author']),
        };
        await ompApi.createContext({tag, users: Object.values(accounts)});
        // The no-role account: a Reader in a helper press, never enrolled in
        // the scratch one (fn-s5).
        const noRole = name('nr');
        await ompApi.createContext({tag: `${tag}h`, users: [user(noRole, 'Flo', 'Norole', ['reader'])]});
        // The Author-only account's two monographs; the Author and Series
        // Editor account is assigned to the second as its Series Editor.
        const submitted = (title, extra = {}) =>
            ompApi.createSubmission({
                tag, context: tag, submitter: accounts.authorOnly.username, title: `${title}${tag}`, ...extra,
            });
        const {submissionId: firstId} = await submitted('ctrla');
        const {submissionId: secondId} = await submitted('ctrlb', {
            participants: [{username: accounts.authorEditor.username, role: 'sectionEditor'}],
        });

        /** Sign in on the press's own login page and walk on from the landing. */
        const signIn = (username, walk) =>
            signedInOnPressLogin(browser, baseURL, tag, username, (page) => walk(page, new MySubmissionsPage(page, tag)));

        // Author and Reviewer: the reviewer dashboard, the author group
        // still in the sidebar (Rule 3).
        await signIn(accounts.authorReviewer.username, async (page, mySub) => {
            await expect(page).toHaveURL(/\/dashboard\/reviewAssignments/, {timeout: 30_000});
            await expect(mySub.heading()).toHaveText(/^\s*Action Required by me \(\d+\)/, {timeout: 30_000});
            await expect(mySub.sideNav()).toContainText('My Assignments as Reviewer');
            await expect(mySub.menuGroupLink()).toBeVisible();
        });

        await signIn(accounts.authorEditor.username, async (page, mySub) => {
            // Author and Series Editor: the Dashboard, the author group
            // still in the sidebar (Rule 3).
            await new EditorialDashboardPage(page, tag).expectLanded();
            // The author group is folded there: pressed, it shows its views,
            // and "Active submissions" opens My Submissions (Rule 3).
            await mySub.unfoldAuthorGroup('Active submissions');
            await mySub.openAuthorGroupView('Active submissions');
            // The old author-dashboard link: refused for the first
            // monograph, which the account is not assigned to; for the
            // second, its own My Submissions with that panel open (Rule 3).
            await mySub.gotoOldAuthorDashboardLink(firstId);
            await expectAccessDenied(page, mySub.workflowAccessDenied());
            await mySub.gotoOldAuthorDashboardLink(secondId);
            await mySub.expectForwardedToPanel(secondId);
            await new WorkflowPage(page, tag).expectOpen(secondId);
            await mySub.closeWorkflow();
            await mySub.expectViewHeading('Active submissions', 0);
        });

        // Series Editor and Reviewer: the Dashboard, and with no Author role
        // no author group (Rule 3; the other groups are the control).
        await signIn(accounts.editorReviewer.username, async (page, mySub) => {
            await new EditorialDashboardPage(page, tag).expectLanded();
            await expect(mySub.sideNav()).toContainText('My Assignments as Reviewer');
            await expect(mySub.menuGroupLink()).toHaveCount(0);
        });

        // Author and Reader, then the accounts holding only Translator,
        // Volume editor or Chapter Author: My Submissions, with the author
        // group in the sidebar (Rules 1, 3).
        for (const key of ['authorReader', 'translator', 'volumeEditor', 'chapterAuthor']) {
            await test.step(key, () =>
                signIn(accounts[key].username, async (page, mySub) => mySub.expectLanded(0))
            );
        }

        // Reader only, then no role in the press: the press's home page; the
        // retired list address then gives the access-denied page (Rule 3).
        for (const username of [accounts.readerOnly.username, noRole]) {
            await signIn(username, async (page, mySub) => {
                await expectPressHome(page, tag, username);
                await page.goto(mySub.retiredListUrl());
                await expectAccessDenied(page, mySub.accessDenied());
                await expect(publicUserMenu(page)).toContainText(username);
            });
        }

        // Press Manager and Author, the old author-dashboard link: its own
        // My Submissions with the first monograph's panel open, though it is
        // not its author (Rule 3): the list behind the panel does not hold
        // that monograph, as the control's below does.
        await signIn(accounts.managerAuthor.username, async (page, mySub) => {
            await new EditorialDashboardPage(page, tag).expectLanded();
            await mySub.gotoOldAuthorDashboardLink(firstId);
            await mySub.expectForwardedToPanel(firstId);
            await new WorkflowPage(page, tag).expectOpen(firstId);
            await mySub.closeWorkflow();
            await mySub.expectViewHeading('Active submissions', 0);
            await expect(mySub.row(`ctrla${tag}`)).toHaveCount(0);
        });

        // Control: the Author-only account lands on My Submissions (Rule 3).
        await signIn(accounts.authorOnly.username, async (page, mySub) => {
            await mySub.expectLanded(2);
            await expect(mySub.row(`ctrla${tag}`)).toBeVisible();
            await expect(mySub.row(`ctrlb${tag}`)).toBeVisible();
            await expect(mySub.sideNav()).not.toContainText('Editor Dashboard');
            await expect(mySub.sideNav()).not.toContainText('My Assignments as Reviewer');
        });
    });
});
