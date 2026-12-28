// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U22-my-submissions.spec.js
 *
 * My Submissions (author dashboard) — the OJS suite of stable-3_5_0, one test
 * per canonical scenario the spec runs on OJS (scenarios 1–3 and 5 common;
 * scenario 4 is OJS/OMP-only). Scenario 3 carries the OJS-specific
 * "Scheduled for publication" feeder (Rule 7d: issue scheduling).
 * Spec: lines/stable-3_5_0/docs/specs/U22-my-submissions.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section
 * records the rest): A2, A4, A5, A7, A9, A10, A11, OJS1, OMP1, OMP2, OPS1,
 * OPS2.
 *
 * Seeding: scenario endpoints only; publicknowledge and the seeded roster
 * are read-only. S2, S4 and S5 isolate on scratch journals with throwaway
 * users (sidebar badge counts and landings need a list only the test
 * controls); S1 runs the roster's author-only accounts and manager on
 * publicknowledge; S3 mints a throwaway author via a helper context and
 * seeds their submissions in publicknowledge (issue scheduling needs the
 * seeded issues), so every count is scoped to that author's own list. The
 * mailbox reads (S2, S3) are on the throwaway author's own address, each
 * bounded by the response that would have carried the mail. Waits are
 * event-based (auto-wait on rows, headings and badges; a badge can stand
 * five seconds behind the rows, Rule 10); no hard-coded sleeps. Everything
 * runs in the parallel `ojs` project.
 */
const {test, expect} = require('../support/fixtures.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {SubmissionWizardPage} = require('../pages/SubmissionWizardPage.js');
const {freshLogin} = require('../pages/LoginSessionsPages.js');
const {
    uploadViaWizard,
    uploadFirstStepOnly,
    cancelUploadWizard,
    uploadWizardDialog,
    uploadWizardSteps,
    uploadWizardTitles,
    inMemoryFile,
    WorkflowPage,
    openReadReview,
    confirmReview,
} = require('../pages/ReviewStagePages.js');

const JOURNAL = 'publicknowledge';
const WORKFLOW_HEADING = /^Workflow:/;

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u22${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/**
 * The list's own next answer (`_submissions…`, the badges' `viewsCount`
 * apart): armed before a press that refetches the rows, it bounds a "nothing
 * changed" read after it.
 */
function nextListAnswer(page) {
    return page.waitForResponse(
        (r) => /\/_submissions\b/.test(r.url()) && !r.url().includes('viewsCount'),
        {timeout: 30_000}
    );
}

test.describe('my submissions', () => {
    test('S1: track and open a submission', {tag: '@smoke'}, async ({asUser, browser, baseURL, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        // Title deliberately avoids the word "Submission" so the stage
        // bubble's label can be asserted from the row text unambiguously.
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: JOURNAL,
            submitter: 'author.alex',
            title: `arta${tag}`,
        });

        // The journal's login page: signing in lands on My Submissions, the
        // "Active submissions" view, with the "My Submissions as Author"
        // group in the sidebar (Rules 1, 3).
        const signedIn = await freshLogin(browser, baseURL, 'author.alex', {contextPath: JOURNAL});
        try {
            await new MySubmissionsPage(signedIn.page, JOURNAL).expectLanded();
        } finally {
            await signedIn.context.close();
        }

        // The retired submission-list address forwards to the same list
        // (Rule 3).
        const page = await (await asUser('author.alex')).newPage();
        const mySub = new MySubmissionsPage(page, JOURNAL);
        await mySub.gotoRetiredListAddress();
        await mySub.expectLanded();

        // The row shows the submission's ID, the authors-and-title line, and
        // the current stage in a bubble (Rule 4); its Editorial Activity
        // cell is empty while the submission awaits the editorial team's
        // first move (Rule 7e; the Stage cell's text is the positive control
        // that the row's cells are being read).
        const row = await mySub.findRowByTag(tag);
        await expect(row).toContainText(String(submissionId));
        await expect(row).toContainText(`arta${tag}`);
        await expect(row).toContainText('Author');
        await expect(mySub.stageCell(row)).toHaveText(/^\s*Submission\s*$/);
        await expect(mySub.activityCell(row)).toHaveText(/^\s*$/);

        // "View" opens the workflow as a panel over the list; the address
        // records which submission is open (Rule 8). The address holds the
        // search by then: the row was listed before it, so it is no sign.
        const searched = new RegExp(`[?&]searchPhrase=${tag}\\b`);
        await expect(page).toHaveURL(searched);
        const urlBefore = page.url();
        await mySub.viewButton(row).click();
        await mySub.expectWorkflowOpen();
        await expect(page).toHaveURL(new RegExp(`[?&]workflowSubmissionId=${submissionId}\\b`));

        // Close it — the list is back at the exact address it left.
        await mySub.closeWorkflow();
        await expect(row).toBeVisible();
        await expect(page).toHaveURL(urlBefore);

        // The browser's Back button closes the panel by leaving the list: it
        // goes to the page opened before My Submissions (the profile here),
        // whatever views were opened in the sidebar since, those only
        // replacing the address (Rule 8; test-run finding T-ojs-1).
        await page.goto(mySub.contextUrl(JOURNAL, '/user/profile'));
        await expect(page.getByRole('heading', {level: 1, name: 'Profile', exact: true})).toBeVisible({timeout: 30_000});
        await mySub.goto();
        await mySub.openView('Declined');
        await mySub.openView('Active submissions');
        await mySub.findRowByTag(tag);
        await expect(page).toHaveURL(searched);
        await mySub.viewButton(row).click();
        await mySub.expectWorkflowOpen();
        await mySub.goBackFromWorkflow();
        await expect(page).toHaveURL(/\/user\/profile$/);
        await expect(page.getByRole('heading', {level: 1, name: 'Profile', exact: true})).toBeVisible({timeout: 30_000});

        // The old author-dashboard link: My Submissions opens with that
        // submission's workflow panel already open (Rule 3).
        await mySub.gotoOldAuthorDashboardLink(submissionId);
        await mySub.expectForwardedToPanel(submissionId);
        await expect(mySub.workflowDialog()).toContainText(`arta${tag}`);
        await expect(mySub.workflowDialog()).toContainText(String(submissionId));
        await expect(mySub.workflowAccessDenied()).toHaveCount(0);
        await mySub.closeWorkflow();

        // The same link in a second author's browser: an access-denied page
        // and no workflow panel (Rule 3; the owner's open panel above is
        // the positive control).
        const beaPage = await (await asUser('author.bea')).newPage();
        const beaSub = new MySubmissionsPage(beaPage, JOURNAL);
        await beaSub.gotoOldAuthorDashboardLink(submissionId);
        await expect(beaSub.workflowAccessDenied()).toBeVisible({timeout: 30_000});
        await expect(beaPage.getByRole('heading', {name: WORKFLOW_HEADING})).toHaveCount(0);
        await expect(beaPage.getByRole('dialog')).toHaveCount(0);

        // The same link for an account without the Author role: a Journal
        // Manager who does not author gets the access-denied page reading
        // the author-role sentence, and no workflow panel (Rule 3; the
        // owner's open panel above is the positive control, the other
        // author's stage sentence the contrast).
        const managerPage = await (await asUser('manager.maya')).newPage();
        const managerSub = new MySubmissionsPage(managerPage, JOURNAL);
        await managerSub.gotoOldAuthorDashboardLink(submissionId);
        await expect(managerSub.authorRoleMissing()).toBeVisible({timeout: 30_000});
        await expect(managerSub.workflowAccessDenied()).toHaveCount(0);
        await expect(managerPage.getByRole('heading', {name: WORKFLOW_HEADING})).toHaveCount(0);
        await expect(managerPage.getByRole('dialog')).toHaveCount(0);

        // Control: the same Journal Manager types the list's address: the
        // access-denied page, no list, no sidebar (Actors row 1; the
        // author's list above is the positive control).
        await managerPage.goto(managerSub.url());
        await expect(managerSub.accessDenied()).toBeVisible({timeout: 30_000});
        await expect(managerPage.getByRole('heading', {name: /^Active submissions/})).toHaveCount(0);
        await expect(managerSub.sideNav()).toHaveCount(0);
        await expect(managerPage.getByRole('table')).toHaveCount(0);
    });

    test('S2: resume and clean up drafts', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        // A scratch journal so the list and its badges hold only this test's
        // rows: three drafts, the third lacking nothing but its "Submit",
        // and one submitted control (fn-s2).
        const author = `${tag}au`;
        const mailTo = `${author}@mail.test`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: author, givenName: 'Ada', familyName: 'Author', email: mailTo, roles: ['author']},
            ],
        });
        const titleA = `drafta${tag}`;
        const titleB = `draftb${tag}`;
        const titleC = `draftc${tag}`;
        const titleSubmitted = `subm${tag}`;
        const draftA = await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: titleA, submitted: false,
        });
        const draftB = await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: titleB, submitted: false,
        });
        const draftC = await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: titleC, submitted: false,
            files: [{file: 'article.pdf'}],
        });
        await ojsApi.createSubmission({
            tag, context: tag, submitter: author, title: titleSubmitted,
        });

        // fn-s2 seeding: the scenario API has no saved-step key, so the
        // first draft's wizard is walked to "Contributors" and saved there
        // with "Save for Later" before the list is opened.
        const authorContext = await asUser(author);
        const page = await authorContext.newPage();
        const wizard = new SubmissionWizardPage(page, tag);
        await wizard.goto(draftA.submissionId);
        await wizard.continueTo('Upload Files');
        await wizard.saveForLaterAt('Contributors');

        const mySub = new MySubmissionsPage(page, tag);
        const rowA = mySub.row(titleA);
        const rowB = mySub.row(titleB);
        const rowC = mySub.row(titleC);
        const submittedRow = mySub.row(titleSubmitted);
        await mySub.goto();

        // The "Incomplete submissions" view holds the drafts and not the
        // submitted submission (Rule 2); each draft row wears the
        // "Incomplete" stage bubble, offers "Complete submission" and has no
        // "View", no button at all in its Actions cell (Rules 4, 6; the
        // submitted row's "View" on the Active view below is the positive
        // control).
        await mySub.openView('Incomplete submissions');
        await mySub.expectViewHeading('Incomplete submissions', 3);
        for (const row of [rowA, rowB, rowC]) {
            await expect(row).toBeVisible();
            await expect(mySub.stageCell(row)).toHaveText(/^\s*Incomplete\s*$/);
            await expect(mySub.completeSubmissionButton(row)).toBeVisible();
            await expect(mySub.viewButton(row)).toHaveCount(0);
            await expect(mySub.actionsCell(row).getByRole('button')).toHaveCount(0);
        }
        await expect(submittedRow).toHaveCount(0);

        // "Complete submission" on the first draft reopens the wizard at
        // "Contributors", the step it was saved on (Rule 6).
        await mySub.completeSubmissionButton(rowA).click();
        await wizard.expectLoaded();
        await expect(page).toHaveURL(new RegExp(`[?&]id=${draftA.submissionId}\\b`));
        await wizard.expectStep('Contributors');

        // On the second draft, never saved that way, it reopens at the first
        // step, "Details" (Rule 6; the first draft's "Contributors" is the
        // contrast). The address it opens at is kept for the last step.
        await mySub.goto();
        await mySub.openView('Incomplete submissions');
        await mySub.completeSubmissionButton(rowB).click();
        await wizard.expectLoaded();
        await expect(page).toHaveURL(new RegExp(`[?&]id=${draftB.submissionId}\\b`));
        await wizard.expectStep('Details');
        const draftBWizardAddress = page.url();
        await mySub.goto();

        // "Active submissions" holds drafts and the submitted row together,
        // one submission appearing in several views (Rule 2).
        await mySub.expectViewHeading('Active submissions', 4);
        for (const row of [rowA, rowB, rowC, submittedRow]) {
            await expect(row).toBeVisible();
        }
        await expect(mySub.viewButton(submittedRow)).toBeVisible();
        await mySub.expectViewCount('Incomplete submissions', 3);

        // The draft-deletion selection mode: a checkbox on each draft row,
        // none a person can tick on the submitted one, and the delete button
        // disabled until something is selected (Rule 9a).
        await mySub.enterBulkDeleteSelection();
        for (const row of [rowA, rowB, rowC]) {
            await expect(mySub.rowCheckbox(row)).toBeVisible();
            await mySub.expectRowTicked(row, false);
        }
        await mySub.expectNoCheckbox(submittedRow);
        await expect(mySub.bulkDeleteButton()).toBeDisabled();
        await mySub.checkRowCheckbox(rowB);
        await expect(mySub.bulkDeleteButton()).toBeEnabled();

        // What keeps the tick (Rule 9e): Escape in the confirm dialog …
        await mySub.openBulkDeleteConfirm();
        await mySub.escapeBulkDeleteConfirm();
        await mySub.expectRowTicked(rowB);
        await mySub.expectRowTicked(rowA, false);
        // … the submitted row's panel opened and closed (closing it reloads
        // the rows, which bounds the read) …
        await mySub.viewButton(submittedRow).click();
        await mySub.expectWorkflowOpen();
        const reloaded = nextListAnswer(page);
        await mySub.closeWorkflow();
        await reloaded;
        await mySub.expectRowTicked(rowB);
        // … and the sidebar entry of the view already open.
        await mySub.openView('Active submissions');
        await mySub.expectRowTicked(rowB);
        await mySub.expectRowTicked(rowA, false);
        await expect(mySub.bulkDeleteButton()).toBeEnabled();

        // What drops it (Rule 9d): sorting by "ID" …
        await mySub.sortBy('ID');
        await mySub.expectSelectionModeOff(rowB);
        await mySub.enterBulkDeleteSelection();
        for (const row of [rowA, rowB, rowC]) {
            await mySub.expectRowTicked(row, false);
        }
        await expect(mySub.bulkDeleteButton()).toBeDisabled();
        // … and a reload.
        await mySub.checkRowCheckbox(rowB);
        await mySub.expectRowTicked(rowB);
        await page.reload();
        await mySub.expectViewHeading('Active submissions', 4);
        await mySub.expectSelectionModeOff(rowB);
        await mySub.enterBulkDeleteSelection();
        for (const row of [rowA, rowB, rowC]) {
            await mySub.expectRowTicked(row, false);
        }

        // A ticked draft submitted meanwhile: with the second and the third
        // draft ticked, the same author submits the third in a second tab …
        await mySub.checkRowCheckbox(rowB);
        await mySub.checkRowCheckbox(rowC);
        const secondTab = await authorContext.newPage();
        const tabSub = new MySubmissionsPage(secondTab, tag);
        const tabWizard = new SubmissionWizardPage(secondTab, tag);
        await tabSub.goto();
        await tabSub.completeSubmissionButton(tabSub.row(titleC)).click();
        await tabWizard.expectLoaded();
        await tabWizard.expectStep('Details');
        for (const step of ['Upload Files', 'Contributors', 'For the Editors']) {
            await tabWizard.continueTo(step);
        }
        await tabWizard.continueToReview(draftC.submissionId);
        await tabWizard.submitAndConfirm();

        // … and "Confirm" in the first tab deletes neither: the "Error"
        // window, then both still listed, the third now offering "View", and
        // nothing ticked (Rules 6, 9c). The refreshed list is read on the
        // third row's new "View".
        await mySub.expectRowTicked(rowC);
        await mySub.openBulkDeleteConfirm();
        await mySub.confirmBulkDelete();
        await expect(mySub.errorWindow()).toBeVisible({timeout: 30_000});
        await expect(mySub.errorWindow()).toContainText('The requested resource was not found.');
        await mySub.closeErrorWindow();
        await expect(mySub.viewButton(rowC)).toBeVisible({timeout: 30_000});
        await mySub.expectViewHeading('Active submissions', 4);
        await mySub.expectSelectionModeOff(rowB);
        await expect(mySub.completeSubmissionButton(rowB)).toBeVisible();

        // "Delete Incomplete Submissions", then "Confirm", on the second
        // draft alone, after a reload that finds nothing ticked.
        await page.reload();
        await mySub.expectViewHeading('Active submissions', 4);
        await mySub.expectViewCount('Active submissions', 4);
        await mySub.expectViewCount('Incomplete submissions', 2);
        await mySub.enterBulkDeleteSelection();
        await mySub.expectRowTicked(rowA, false);
        await mySub.expectRowTicked(rowB, false);
        await mySub.expectNoCheckbox(submittedRow);
        await mySub.expectNoCheckbox(rowC);
        await mySub.checkRowCheckbox(rowB);
        const dialog = await mySub.openBulkDeleteConfirm();
        await expect(dialog).toContainText(
            'Are you sure you want to delete the selected items? This action cannot be undone.'
        );
        await expect(dialog.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
        expect((await mySub.confirmBulkDelete()).ok()).toBeTruthy();

        // The draft is gone and the heading and sidebar counts drop in place
        // — no reload (Rules 9b, 10).
        await expect(rowB).toHaveCount(0, {timeout: 30_000});
        await expect(rowA).toBeVisible();
        await mySub.expectViewHeading('Active submissions', 3);
        await mySub.expectViewCount('Incomplete submissions', 1);
        await mySub.expectViewCount('Active submissions', 3);

        // The deleted draft: listed under neither "Active submissions" nor
        // "Incomplete submissions", and nothing on the list offers to restore
        // it (the surviving draft's "Complete submission" is the positive
        // control that row actions are being read).
        await expect(page.getByRole('button', {name: /restore|undo/i})).toHaveCount(0);
        await expect(mySub.completeSubmissionButton(rowA)).toBeVisible();
        await mySub.openView('Incomplete submissions');
        await mySub.expectViewHeading('Incomplete submissions', 1);
        await expect(rowA).toBeVisible();
        await expect(rowB).toHaveCount(0);
        await expect(page.getByRole('button', {name: /restore|undo/i})).toHaveCount(0);

        // No email about it: the mailbox is read after the deletion has
        // answered (the request that would have carried one), and the third
        // draft's own acknowledgement is the control that mail to this
        // address arrives (Side effects, fn-s2).
        await pkpMail.expectNone({
            to: mailTo,
            contains: titleB,
            afterControl: {to: mailTo, contains: titleC},
        });

        // Control: the submitted row had no checkbox and is still listed
        // after the delete (Actors row 6, Rule 9a).
        await mySub.openView('Active submissions');
        await mySub.expectViewHeading('Active submissions', 3);
        await expect(rowB).toHaveCount(0);
        await expect(submittedRow).toBeVisible();
        await expect(mySub.viewButton(submittedRow)).toBeVisible();

        // Its wizard address, noted above, no longer opens the wizard (Side
        // effects; the same address opened it before the delete, the
        // positive control): the bare not-found page instead.
        await page.goto(draftBWizardAddress);
        await expect(wizard.notFoundHeading()).toBeVisible({timeout: 30_000});
        await expect(page.getByRole('heading', {name: /Make a Submission/})).toHaveCount(0);
        await expect(page.locator('.pkpSteps')).toHaveCount(0);
    });

    test('S3: browse the views and search', async ({asUser, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        // A throwaway author (minted via a helper context) whose submissions
        // are seeded in publicknowledge — the per-author list scopes every
        // count, and the seeded issues feed the OJS "Scheduled for
        // publication" view (Rule 7d). The other author's submission is
        // author.alex's, on the same journal (fn-s3).
        const author = `${tag}au`;
        const mailTo = `${author}@mail.test`;
        await ojsApi.createContext({
            tag: `${tag}h`,
            users: [
                {username: author, givenName: 'Vera', familyName: 'Views', email: mailTo, roles: ['author']},
            ],
        });
        // The search matches a submission on any one typed word, so the tag
        // is glued to each word of a title and no two titles share a word.
        const quokka = `Quokka${tag} habitat${tag} survey${tag}`;
        const lichen = `Lichen${tag} growth${tag} record${tag}`;
        const toProduction = ['skipExternalReview', 'sendToProduction'];
        await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: author, title: quokka,
            decisions: toProduction, published: true,
            issue: {volume: 1, number: 2, year: 2014},
        });
        await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: author, title: lichen,
            decisions: ['skipExternalReview'], published: true,
            issue: {volume: 1, number: 2, year: 2014},
        });
        await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: author, title: `sched${tag}`,
            decisions: toProduction, published: true,
            issue: {volume: 2, number: 1, year: 2015},
        });
        await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: author, title: `decl${tag}`,
            decisions: ['initialDecline'],
        });
        await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: author, title: `copy${tag}`,
            decisions: ['skipExternalReview'],
        });
        const other = `other${tag}`;
        await ojsApi.createSubmission({
            tag, context: JOURNAL, submitter: 'author.alex', title: other,
        });

        const mailBefore = await pkpMail.count({to: mailTo});
        const page = await (await asUser(author)).newPage();
        const mySub = new MySubmissionsPage(page, JOURNAL);
        await mySub.goto();

        // Walk the sidebar's view entries: each opens the list under that
        // view's heading with its count, and the entry's badge carries the
        // same number (Rules 1, 2). In every view the other author's
        // submission is absent, read once the view's own rows (or its "No
        // Items") are on screen (Actors row 2).
        const views = [
            ['Active submissions', 1, `copy${tag}`],
            ['Revisions requested', 0, null],
            ['Revisions submitted', 0, null],
            ['Incomplete submissions', 0, null],
            ['Scheduled for publication', 1, `sched${tag}`],
            ['Published', 2, quokka],
            ['Declined', 1, `decl${tag}`],
        ];
        for (const [name, count, expectedRow] of views) {
            await mySub.openView(name);
            await mySub.expectViewHeading(name, count);
            await mySub.expectViewCount(name, count);
            if (expectedRow) {
                await expect(mySub.row(expectedRow)).toBeVisible({timeout: 30_000});
            } else {
                await expect(mySub.emptyState()).toBeVisible({timeout: 30_000});
            }
            await expect(mySub.row(other)).toHaveCount(0);
        }

        // "Active submissions": the submission in Copyediting, its activity
        // cell reading "Copyedited Files Uploaded: 0" (Rules 2, 7c).
        await mySub.openView('Active submissions');
        await mySub.expectViewHeading('Active submissions', 1);
        const copyRow = mySub.row(`copy${tag}`);
        await expect(copyRow).toBeVisible();
        await expect(mySub.stageCell(copyRow)).toHaveText(/^\s*Copyediting\s*$/);
        await expect(mySub.activityCell(copyRow)).toHaveText(/^\s*Copyedited Files Uploaded: 0\s*$/);

        // The issue-scheduled submission sits under "Scheduled for
        // publication" with its activity cell naming the issue (Rule 7d —
        // OJS-specific feeder).
        await mySub.openView('Scheduled for publication');
        await mySub.expectViewHeading('Scheduled for publication', 1);
        const schedRow = mySub.row(`sched${tag}`);
        await expect(schedRow).toBeVisible();
        await expect(mySub.stageCell(schedRow)).toHaveText(/^\s*Scheduled\s*$/);
        await expect(mySub.activityCell(schedRow)).toHaveText(
            /^\s*To be published in issue Vol\. 2 No\. 1 \(2015\)\s*$/
        );

        // The published submissions under "Published" (Rule 2): the one
        // published from Production has an empty activity cell (Rule 7e),
        // the one published from Copyediting keeps that stage's reading
        // (Rule 7c), the positive control of the empty one.
        await mySub.openView('Published');
        await mySub.expectViewHeading('Published', 2);
        const quokkaRow = mySub.row(quokka);
        const lichenRow = mySub.row(lichen);
        await expect(quokkaRow).toBeVisible();
        await expect(lichenRow).toBeVisible();
        await expect(mySub.stageCell(quokkaRow)).toHaveText(/^\s*Published\s*$/);
        await expect(mySub.activityCell(lichenRow)).toHaveText(/^\s*Copyedited Files Uploaded: 0\s*$/);
        await expect(mySub.activityCell(quokkaRow)).toHaveText(/^\s*$/);

        // The declined one under "Declined", with its "Declined" stage
        // bubble and an empty activity cell (Rules 2, 4, 7e; the scheduled
        // row's filled cell above is the positive control).
        await mySub.openView('Declined');
        await mySub.expectViewHeading('Declined', 1);
        const declRow = mySub.row(`decl${tag}`);
        await expect(declRow).toBeVisible();
        await expect(mySub.stageCell(declRow)).toHaveText(/^\s*Declined\s*$/);
        await expect(mySub.activityCell(declRow)).toHaveText(/^\s*$/);

        // A view holding nothing shows "No Items" (Rule 4; fn-s3 names
        // "Revisions requested" on OJS).
        await mySub.openView('Revisions requested');
        await mySub.expectViewHeading('Revisions requested', 0);
        await expect(mySub.emptyState()).toBeVisible();

        // Search narrows the current view to the typed title; the heading
        // keeps the view's name and its number follows, while the view's
        // badge in the sidebar keeps the whole view's count (Rule 5).
        await mySub.openView('Published');
        await mySub.expectViewHeading('Published', 2);
        await mySub.searchFor(quokka);
        await mySub.expectViewHeading('Published', 1);
        await expect(quokkaRow).toBeVisible();
        await expect(lichenRow).toHaveCount(0);
        await mySub.expectViewCount('Published', 2);

        // One word of each title: both are listed, each matching one of the
        // two words (Rule 5).
        await mySub.searchFor(`habitat${tag} Lichen${tag}`);
        await mySub.expectViewHeading('Published', 2);
        await expect(quokkaRow).toBeVisible();
        await expect(lichenRow).toBeVisible();

        // "Filters": the panel offers the days-since-last-activity filter
        // and, the seeded journal having them, the section, categories and
        // issue filters; "Assigned To Editor" is not among them (Rule 5;
        // the present fields are the positive control).
        const filters = await mySub.openFilters();
        await expect(mySub.filterField('Days since last activity')).toBeVisible();
        await expect(mySub.filterField('Section')).toBeVisible();
        await expect(mySub.filterField('Categories')).toBeVisible();
        await expect(mySub.filterField('Issues')).toBeVisible();
        await expect(filters.getByText('Assigned To Editor')).toHaveCount(0);
        await mySub.closeFilters();

        // The author's mailbox: nothing arrived through any of the above
        // (Side effects): the count is the one taken before the walk.
        expect(await pkpMail.count({to: mailTo})).toBe(mailBefore);

        // Control: searching the other author's title on "Active
        // submissions" finds no row (the list narrows to nothing), while
        // the author's own Copyediting title is found the same way (Actors
        // row 2, Rule 5).
        await mySub.openView('Active submissions');
        await mySub.searchFor(other);
        await mySub.expectViewHeading('Active submissions', 0);
        await expect(mySub.emptyState()).toBeVisible({timeout: 30_000});
        await expect(mySub.row(other)).toHaveCount(0);
        await mySub.searchFor(`copy${tag}`);
        await expect(mySub.row(`copy${tag}`)).toBeVisible({timeout: 30_000});
        await mySub.expectViewHeading('Active submissions', 1);
    });

    test('S4: act on a revision request', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        // The first scratch journal, at the default review type
        // (double-anonymous), with a throwaway author and three reviewers:
        // two revision-request submissions (round 1 revisions requested, one
        // reviewer accepted), the under-review one (three reviewers, one
        // accepted, one completed, one declined), one just sent to review
        // and the one whose round was answered "Resubmit for Review" (its
        // one reviewer completed). The second scratch journal has its
        // default review type set to Open and two submissions, the single
        // reviewer completed on one and only accepted on the other (fn-s4).
        const author = `${tag}au`;
        const reviewerOne = `${tag}rv`;
        const reviewerTwo = `${tag}rw`;
        const reviewerThree = `${tag}rx`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: author, givenName: 'Ada', familyName: 'Author', email: `${author}@mail.test`, roles: ['author']},
                {username: reviewerOne, givenName: 'Rex', familyName: 'Reviewer', email: `${reviewerOne}@mail.test`, roles: ['externalReviewer']},
                {username: reviewerTwo, givenName: 'Rita', familyName: 'Reviewer', email: `${reviewerTwo}@mail.test`, roles: ['externalReviewer']},
                {username: reviewerThree, givenName: 'Ron', familyName: 'Reviewer', email: `${reviewerThree}@mail.test`, roles: ['externalReviewer']},
            ],
        });
        for (const word of ['Revise', 'Closed']) {
            await ojsApi.createSubmission({
                tag,
                context: tag,
                submitter: author,
                title: `${word} ${tag}`,
                decisions: ['sendExternalReview', 'requestRevisions'],
                reviewRounds: [{reviewers: [{username: reviewerOne, status: 'accepted'}]}],
            });
        }
        await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Justsent ${tag}`,
            decisions: ['sendExternalReview'],
        });
        await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Underreview ${tag}`,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [
                {username: reviewerOne, status: 'accepted'},
                {username: reviewerTwo, status: 'completed'},
                {username: reviewerThree, status: 'declined'},
            ]}],
        });
        await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Resubmit ${tag}`,
            decisions: ['sendExternalReview', 'resubmit'],
            reviewRounds: [{reviewers: [{username: reviewerTwo, status: 'completed'}]}],
        });
        const openTag = `${tag}o`;
        const openAuthor = `${openTag}au`;
        const openReviewer = `${openTag}rv`;
        const openEditor = `${openTag}ed`;
        await ojsApi.createContext({
            tag: openTag,
            review: {defaultReviewMode: 'open'},
            users: [
                {username: openAuthor, givenName: 'Ola', familyName: 'Author', email: `${openAuthor}@mail.test`, roles: ['author']},
                {username: openReviewer, givenName: 'Olga', familyName: 'Reviewer', email: `${openReviewer}@mail.test`, roles: ['externalReviewer']},
                {username: openEditor, givenName: 'Oren', familyName: 'Editor', email: `${openEditor}@mail.test`, roles: ['editor']},
            ],
        });
        const {submissionId: openId} = await ojsApi.createSubmission({
            tag: openTag,
            context: openTag,
            submitter: openAuthor,
            title: `Openreview ${openTag}`,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: openReviewer, status: 'completed'}]}],
            participants: [{username: openEditor, role: 'editor'}],
        });
        await ojsApi.createSubmission({
            tag: openTag,
            context: openTag,
            submitter: openAuthor,
            title: `Openpending ${openTag}`,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: openReviewer, status: 'accepted'}]}],
        });

        const page = await (await asUser(author)).newPage();
        const mySub = new MySubmissionsPage(page, tag);
        await mySub.goto();

        // The submission lists under "Revisions requested"; its activity
        // cell reads "Revision requested" with "Submit revisions" (Rules 2,
        // 7a).
        await mySub.expectViewCount('Revisions requested', 3);
        await mySub.expectViewCount('Revisions submitted', 0);
        await mySub.openView('Revisions requested');
        await mySub.expectViewHeading('Revisions requested', 3);
        const row = mySub.row(`Revise ${tag}`);
        await expect(row).toBeVisible();
        await expect(mySub.activityCell(row)).toContainText('Revision requested');
        await expect(mySub.submitRevisionsButton(row)).toBeVisible();

        // The Stage bubble under review reads the review stage with its
        // round, "Review (Round 1)" (Rule 4); the second submission's row
        // under "Active submissions" is read the same way below.
        await expect(mySub.stageCell(row)).toHaveText(/^\s*Review \(Round 1\)\s*$/);

        // The dialog cancelled with nothing attached changes nothing: read
        // once the list has answered the closing (Rule 7a; the upload below,
        // which does move the row, is the positive control).
        await mySub.submitRevisionsButton(row).click();
        await expect(uploadWizardSteps(uploadWizardDialog(page))).toHaveCount(3);
        const afterCancel = nextListAnswer(page);
        await cancelUploadWizard(page);
        await afterCancel;
        await mySub.expectViewHeading('Revisions requested', 3);
        await expect(row).toBeVisible();
        await expect(mySub.activityCell(row)).toContainText('Revision requested');
        await expect(mySub.submitRevisionsButton(row)).toBeVisible();
        await mySub.expectViewCount('Revisions submitted', 0);

        // "Submit revisions" opens the upload dialog directly: three steps,
        // "Upload File", "Review Details" and "Confirm", and no title of its
        // own (the step tabs are the positive control that the dialog's
        // text is read); a small text file named after the run's tag goes
        // through them via the shared helper (Rule 7a).
        await mySub.submitRevisionsButton(row).click();
        const dialog = uploadWizardDialog(page);
        await expect(uploadWizardSteps(dialog)).toHaveText([
            /1\. Upload File/,
            /2\. Review Details/,
            /3\. Confirm/,
        ]);
        await expect(uploadWizardTitles(dialog)).toHaveCount(0);
        await uploadViaWizard(page, {file: inMemoryFile(`revision${tag}.txt`)});

        // Back on the list without a reload: the submission now sits under
        // "Revisions submitted", the sidebar badges have moved with it, and
        // its activity cell shows the review progress counter, "Review
        // update 0/1", not a "revisions submitted" message (Rules 7a, 7b,
        // 10; the counter is register ❓ A1, asserted as the spec's current
        // text). Control: the delivered row no longer offers "Submit
        // revisions" (Rule 7a).
        await mySub.expectViewCount('Revisions requested', 2);
        await mySub.expectViewCount('Revisions submitted', 1);
        await mySub.openView('Revisions submitted');
        const rowAfter = mySub.row(`Revise ${tag}`);
        await expect(rowAfter).toBeVisible();
        await expect(mySub.reviewCounter(rowAfter)).toHaveText(/Review update 0\/1/);
        await expect(mySub.activityCell(rowAfter)).not.toContainText(/revisions? submitted/i);
        await expect(mySub.submitRevisionsButton(rowAfter)).toHaveCount(0);
        await expect(rowAfter.getByText('Revision requested')).toHaveCount(0);

        // The dialog closed after a file is attached: on the second
        // submission "Close" on the first step raises the browser's own
        // question, "OK" answers it, and the file counts as delivered all
        // the same (Rules 7a, 7b).
        await mySub.openView('Revisions requested');
        await mySub.expectViewHeading('Revisions requested', 2);
        await mySub.submitRevisionsButton(mySub.row(`Closed ${tag}`)).click();
        const question = await uploadFirstStepOnly(page, {file: inMemoryFile(`closed${tag}.txt`)});
        expect(question, 'the browser asks before the dialog closes').not.toBeNull();
        await mySub.expectViewCount('Revisions requested', 1);
        await mySub.expectViewCount('Revisions submitted', 2);
        await mySub.openView('Revisions submitted');
        await mySub.expectViewHeading('Revisions submitted', 2);
        const closedAfter = mySub.row(`Closed ${tag}`);
        await expect(closedAfter).toBeVisible();
        await expect(mySub.reviewCounter(closedAfter)).toHaveText(/Review update 0\/1/);
        await expect(mySub.submitRevisionsButton(closedAfter)).toHaveCount(0);

        // A request toward a new round: the submission answered "Resubmit
        // for Review" is listed under "Revisions requested" with the same
        // cell and "Submit revisions"; uploading a file the same way takes it
        // out of there, "Revisions submitted" does not list it, and "Active
        // submissions" does, its cell reading "Review update 1/1" (Rules 7a,
        // 7b). Each absence is read on the settled view: "No Items" on the
        // one, the two delivered rows on the other.
        await mySub.openView('Revisions requested');
        await mySub.expectViewHeading('Revisions requested', 1);
        const resubmit = mySub.row(`Resubmit ${tag}`);
        await expect(resubmit).toBeVisible();
        await expect(mySub.activityCell(resubmit)).toContainText('Revision requested');
        await expect(mySub.submitRevisionsButton(resubmit)).toBeVisible();
        await mySub.submitRevisionsButton(resubmit).click();
        await uploadViaWizard(page, {file: inMemoryFile(`resubmit${tag}.txt`)});
        await mySub.expectViewCount('Revisions requested', 0);
        await mySub.expectViewHeading('Revisions requested', 0);
        await expect(mySub.emptyState()).toBeVisible({timeout: 30_000});
        await expect(resubmit).toHaveCount(0);
        await mySub.openView('Revisions submitted');
        await mySub.expectViewHeading('Revisions submitted', 2);
        await expect(rowAfter).toBeVisible();
        await expect(closedAfter).toBeVisible();
        await expect(resubmit).toHaveCount(0);
        await mySub.expectViewCount('Revisions submitted', 2);
        await mySub.openView('Active submissions');
        await expect(resubmit).toBeVisible();
        await expect(mySub.reviewCounter(resubmit)).toHaveText(/Review update 1\/1/);
        await expect(mySub.submitRevisionsButton(resubmit)).toHaveCount(0);
        await expect(resubmit.getByText('Revision requested')).toHaveCount(0);

        // Under review, nothing asked: the under-review submission's cell
        // reads "Review update 1/2", the reviewer who declined not counted,
        // and shows no "Reviewers assigned:" row, the reviews not being open
        // (Rule 7b; the open journal's avatar row below is the positive
        // control).
        const underReview = mySub.row(`Underreview ${tag}`);
        await expect(underReview).toBeVisible();
        await expect(mySub.stageCell(underReview)).toHaveText(/^\s*Review \(Round 1\)\s*$/);
        await expect(mySub.reviewCounter(underReview)).toHaveText(/Review update 1\/2/);
        await expect(mySub.reviewersAssignedLabel(underReview)).toHaveCount(0);
        await expect(mySub.reviewerAvatars(underReview)).toHaveCount(0);

        // A round with no reviewer yet reads "Review update 0/0" (Rule 7b).
        await expect(mySub.reviewCounter(mySub.row(`Justsent ${tag}`))).toHaveText(/Review update 0\/0/);

        // A submitted open review, no editor having confirmed it: on the
        // journal whose default review type is Open the cell reads "Review
        // update 1/1" with a "Reviewers assigned:" row of one avatar, whose
        // popover names the reviewer and, in a label of its own, the review
        // type (Rule 7b).
        const openPage = await (await asUser(openAuthor)).newPage();
        const openSub = new MySubmissionsPage(openPage, openTag);
        await openSub.goto();
        await openSub.expectViewHeading('Active submissions', 2);
        const openRow = openSub.row(`Openreview ${openTag}`);
        const expectOneAvatar = async () => {
            await expect(openRow).toBeVisible();
            await expect(openSub.reviewCounter(openRow)).toHaveText(/Review update 1\/1/);
            await expect(openSub.reviewersAssignedLabel(openRow)).toBeVisible();
            await expect(openSub.reviewerAvatars(openRow)).toHaveCount(1);
        };
        await expectOneAvatar();
        const popover = await openSub.openReviewerPopover(openRow);
        await expect(popover).toContainText('Olga Reviewer');
        await expect(popover.getByText('Open', {exact: true})).toBeVisible();
        await openSub.closeActivityPopover(openRow);

        // An open review not yet submitted: "Review update 0/1" and no
        // "Reviewers assigned:" row (Rule 7b; the row above is the positive
        // control).
        const pendingRow = openSub.row(`Openpending ${openTag}`);
        await expect(openSub.reviewCounter(pendingRow)).toHaveText(/Review update 0\/1/);
        await expect(openSub.reviewersAssignedLabel(pendingRow)).toHaveCount(0);
        await expect(openSub.reviewerAvatars(pendingRow)).toHaveCount(0);

        // The Editor confirms the open review ("Read Review" › "Confirm";
        // the round's status line shows it went in), the author reloads, and
        // the cell is unchanged (Rules 7b, 10).
        const editorPage = await (await asUser(openEditor)).newPage();
        const workflow = new WorkflowPage(editorPage, openTag);
        await workflow.gotoEditorial(openId);
        const readWindow = await openReadReview(editorPage, workflow.panelRow('Reviewers', 'Olga Reviewer'));
        await confirmReview(editorPage, readWindow);
        await editorPage.reload();
        await workflow.expectOpen();
        await workflow.expectStatus('Round 1 Status', 'All reviews are confirmed and a decision is needed.');
        await openPage.reload();
        await openSub.expectViewHeading('Active submissions', 2);
        await expectOneAvatar();
    });

    test('S5: landing for an account holding other roles too', async ({browser, baseURL, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        // A scratch journal with nine throwaway accounts: five holding two
        // roles each, one only Translator, one only Reader, and the
        // author-only control with two submitted submissions, the Author and
        // Section Editor account assigned to the second as its Section
        // Editor. The account with no role in the journal is minted with
        // Reader in a helper context and never enrolled here (fn-s5).
        const user = (key) => `${tag}${key}`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: user('ar'), givenName: 'Ann', familyName: 'Authorreviewer', roles: ['author', 'externalReviewer']},
                {username: user('ae'), givenName: 'Abe', familyName: 'Authoreditor', roles: ['author', 'sectionEditor']},
                {username: user('er'), givenName: 'Eve', familyName: 'Editorreviewer', roles: ['sectionEditor', 'externalReviewer']},
                {username: user('ma'), givenName: 'Max', familyName: 'Managerauthor', roles: ['manager', 'author']},
                {username: user('ad'), givenName: 'Art', familyName: 'Authorreader', roles: ['author', 'reader']},
                {username: user('tr'), givenName: 'Tia', familyName: 'Translator', roles: ['translator']},
                {username: user('rd'), givenName: 'Rea', familyName: 'Reader', roles: ['reader']},
                {username: user('au'), givenName: 'Ada', familyName: 'Author', roles: ['author']},
            ],
        });
        const {submissionId: firstId} = await ojsApi.createSubmission({
            tag, context: tag, submitter: user('au'), title: `first${tag}`,
        });
        const {submissionId: secondId} = await ojsApi.createSubmission({
            tag, context: tag, submitter: user('au'), title: `second${tag}`,
            participants: [{username: user('ae'), role: 'sectionEditor'}],
        });
        await ojsApi.createContext({
            tag: `${tag}h`,
            users: [
                {username: user('nr'), givenName: 'Nor', familyName: 'Ole', roles: ['reader']},
            ],
        });

        /** Sign in on the journal's own login page, run the reads, close the browser window. */
        const signedInAs = async (key, reads) => {
            const {context, page} = await freshLogin(browser, baseURL, user(key), {contextPath: tag});
            try {
                await reads(page, new MySubmissionsPage(page, tag));
            } finally {
                await context.close();
            }
        };
        const expectDashboard = async (page) => {
            await expect(page).toHaveURL(/\/dashboard\/editorial/, {timeout: 30_000});
            await expect(page.getByRole('heading', {level: 1})).toHaveText(/Assigned to me/, {timeout: 30_000});
        };

        // Author and Reviewer: the reviewer dashboard, with the "My
        // Submissions as Author" group still in the sidebar (Rule 3).
        await signedInAs('ar', async (page, sub) => {
            await expect(page).toHaveURL(/\/dashboard\/reviewAssignments/, {timeout: 30_000});
            await expect(page.getByRole('heading', {level: 1})).toHaveText(/Action Required by me/, {timeout: 30_000});
            await expect(sub.menuGroupLink()).toBeVisible();
        });

        await signedInAs('ae', async (page, sub) => {
            // Author and Section Editor: the Dashboard, with the author group
            // still in the sidebar, folded; pressing it shows its views, and
            // "Active submissions" there opens My Submissions (Rule 3).
            await expectDashboard(page);
            await sub.unfoldAuthorGroup();
            await expect(page).toHaveURL(/\/dashboard\/editorial/);
            await sub.openAuthorGroupView('Active submissions');

            // The old author-dashboard link of another author's submission:
            // refused for the one the account is not assigned to, the panel
            // over its own My Submissions for the one it is (Rule 3).
            await sub.gotoOldAuthorDashboardLink(firstId);
            await expect(sub.workflowAccessDenied()).toBeVisible({timeout: 30_000});
            await expect(page.getByRole('dialog')).toHaveCount(0);
            await sub.gotoOldAuthorDashboardLink(secondId);
            await sub.expectForwardedToPanel(secondId);
            await expect(sub.workflowDialog()).toContainText(`second${tag}`);
            await expect(sub.workflowAccessDenied()).toHaveCount(0);
        });

        // Section Editor and Reviewer: the Dashboard (Rule 3).
        await signedInAs('er', async (page) => {
            await expectDashboard(page);
        });

        // Author and Reader, then Translator only: My Submissions, with the
        // "My Submissions as Author" group in the sidebar (Rules 1, 3).
        for (const key of ['ad', 'tr']) {
            await signedInAs(key, async (page, sub) => {
                await sub.expectLanded(0);
            });
        }

        // Journal Manager and Author, the old author-dashboard link: with
        // the author-only account's submission ID, the account's own My
        // Submissions opens with that submission's workflow panel open,
        // though the account is not its author (Rule 3, fn-c); no refusal
        // sentence. Closed, the list behind it is the account's own, which
        // holds none of its rows (the author's own list below, which does,
        // is the positive control).
        await signedInAs('ma', async (page, sub) => {
            await expectDashboard(page);
            await sub.gotoOldAuthorDashboardLink(firstId);
            await sub.expectForwardedToPanel(firstId);
            await expect(sub.workflowDialog()).toContainText(`first${tag}`);
            await expect(sub.workflowDialog()).toContainText(String(firstId));
            await expect(sub.workflowAccessDenied()).toHaveCount(0);
            await expect(sub.authorRoleMissing()).toHaveCount(0);
            await sub.closeWorkflow();
            await sub.expectViewHeading('Active submissions', 0);
            await expect(sub.emptyState()).toBeVisible({timeout: 30_000});
            await expect(sub.row(`first${tag}`)).toHaveCount(0);
        });

        // Control: the author-only account lands on My Submissions, its own
        // submissions listed (Rule 3); its list and sidebar are the positive
        // control of the two refusals below.
        await signedInAs('au', async (page, sub) => {
            await sub.expectLanded(2);
            await expect(sub.row(`first${tag}`)).toBeVisible({timeout: 30_000});
            await expect(sub.row(`second${tag}`)).toBeVisible();
            await expect(sub.sideNav()).toBeVisible();
        });

        // Reader only, then no role in the journal: the browser lands on the
        // journal's home page ({journal path}/index); the retired
        // submission-list address then gives the access-denied page, with no
        // list and no sidebar (Rule 3, fn-c).
        for (const key of ['rd', 'nr']) {
            await signedInAs(key, async (page, sub) => {
                await expect(page, `${user(key)} lands on the journal's home page`).toHaveURL(
                    new RegExp(`/index\\.php/${tag}/index$`),
                    {timeout: 30_000}
                );
                await expect(page.getByRole('heading', {level: 1, name: `Scratch context ${tag}`})).toBeVisible();
                await page.goto(sub.retiredListUrl());
                await expect(sub.accessDenied()).toBeVisible({timeout: 30_000});
                await expect(page.getByRole('heading', {name: /^Active submissions/})).toHaveCount(0);
                await expect(sub.sideNav()).toHaveCount(0);
                await expect(sub.menuGroupLink()).toHaveCount(0);
            });
        }
    });
});
