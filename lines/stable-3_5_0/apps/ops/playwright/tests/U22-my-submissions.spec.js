// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U22-my-submissions.spec.js
 *
 * My Submissions (author dashboard) — the OPS suite of stable-3_5_0, one
 * test per canonical scenario the spec runs on a preprint server, in its own
 * words (preprint, Moderator, Preprint Server Manager, "Production" as every
 * live preprint's stage): the common scenarios 1 to 3 and 5, and one absence
 * test for scenario 4, which is {OJS OMP}: a preprint server has no review,
 * so its author sidebar carries four views and no row offers "Submit
 * revisions". A bullet badged {OJS}, {OMP} or {OJS OMP} inside a scenario is
 * not run here.
 * Spec: lines/stable-3_5_0/docs/specs/U22-my-submissions.md
 *
 * Deliberately NOT covered (register IDs; PRINCIPLES M3): OPS1, OPS2, A4,
 * A5, A7, A9, A11. (A1, A2, A10, OJS1, OMP1 and OMP2 are the other apps'.)
 * OPS2 ends S2's author leg at the open confirm dialog: "Confirm" is pressed
 * by the Preprint Server Manager who also authors alone.
 *
 * Seeding: scenario endpoints only. S1 and the absence test use author.alex's
 * own rows on the read-only `publicknowledge` server, found by title or tag.
 * S2, S3 and S5 have scratch servers of their own with throwaway accounts,
 * whose section has an abstract word limit stored (`SECTIONS`): without one,
 * as on the seeded server, the workflow panel opens under an "Error" window
 * (fn-s1), which `openPanelSettled()` answers in S1. S2 seeds its resume step
 * through the wizard's own "Save for Later" (fn-s2). S1's Author, and S5's
 * Author-only, Author and Reader, Reader-only and no-role accounts, sign in
 * on the server's own login page in a context of their own; the other
 * landings are read through the retired `{server}/submissions` address, which
 * forwards the same way (fn-s1, fn-s5). S3's silence is bounded by the
 * "Preprint Posted Acknowledgement" its own scheduling leg sends the same
 * author. All tests run in the parallel `ops` project.
 */
const {test, expect} = require('../support/fixtures.js');
// The OPS extension of the shared POM: same list mechanics, OPS-shaped
// workflow-panel anchors (the author panel has no "Workflow:" heading) and
// OPS's own label for the editors' assignment filter.
const {MySubmissionsPage} = require('../pages/MySubmissionsPage.js');
const {EditorialDashboardPage} = require('../pages/EditorialDashboardPage.js');
const {
    expectWizardOpen,
    expectStep,
    STEPS,
    wizardUrl,
    saveForLaterAt,
    continueTo,
} = require('../pages/SubmissionWizardPages.js');
// A fresh, unshared context signed in on a server's own login page (the
// sign-in fixture caches its sessions at the site login).
const {freshLogin} = require('../pages/LoginSessionsPages.js');
// The Preprint entry page's "Date Posted" and the "Post" window (S3's
// scheduling leg).
const {
    PublicationScreen,
    saveDatePosted,
    postPreprint,
    statusReadout,
} = require('../pages/PublicationPages.js');

const SERVER = 'publicknowledge';
const DAYS_FILTER = 'Days since last activity';

/** A scratch server's one section, its abstract word limit stored as 0 (fn-s2). */
const SECTIONS = [{title: 'Preprints', abbrev: 'PRE'}];

/** The email a posted or scheduled preprint sends its authors. */
const POSTED_MAIL = 'Preprint Posted Acknowledgement';

/** The OPS author's whole view roster (spec Rule 2), in sidebar order. */
const OPS_VIEWS = [
    'Active submissions',
    'Scheduled for publication',
    'Published',
    'Declined',
];

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u22${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles) {
    return {username, givenName, familyName, email: `${username}@mail.test`, roles};
}

test.describe('my submissions', () => {
    test('S1: track and open a preprint', {tag: '@smoke'}, async ({asUser, opsApi, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag('s1', testInfo);
        // Title deliberately avoids the word "Production" so the stage
        // bubble's label can be asserted from the row text unambiguously.
        const {submissionId} = await opsApi.createSubmission({
            tag,
            context: SERVER,
            submitter: 'author.alex',
            title: `arta${tag}`,
        });

        // The server's login page: an author-only account lands on My
        // Submissions, "Active submissions" view, with the "My Submissions
        // as Author" group in the sidebar (Rules 1, 3).
        const signedIn = await freshLogin(browser, baseURL, 'author.alex', {contextPath: SERVER});
        try {
            await new MySubmissionsPage(signedIn.page, SERVER).expectLanded();
        } finally {
            await signedIn.context.close();
        }

        // The retired submission-list address forwards to the same list
        // (Rule 3).
        const page = await (await asUser('author.alex')).newPage();
        const mySub = new MySubmissionsPage(page, SERVER);
        await mySub.gotoRetiredListAddress();
        await mySub.expectLanded();

        // The row shows the preprint's ID, the authors-and-title line, and
        // its current stage in a bubble — on a preprint server every live
        // preprint sits at Production (Rule 4, fn-d); its Editorial
        // Activity cell is empty while the preprint awaits the editorial
        // team's first move (Rule 7e; the Stage cell's text is the positive
        // control that the row's cells are being read).
        const row = await mySub.findRowByTag(tag);
        await expect(row).toContainText(String(submissionId));
        await expect(row).toContainText(`arta${tag}`);
        await expect(row).toContainText('Author');
        await expect(mySub.stageCell(row)).toHaveText(/^\s*Production\s*$/);
        await expect(mySub.activityCell(row)).toHaveText(/^\s*$/);

        // "View" opens the workflow as a panel over the list; the address
        // records which submission is open (Rule 8).
        await expect(page).toHaveURL(new RegExp(`[?&]searchPhrase=${tag}(&|$)`));
        const urlBefore = page.url();
        await mySub.openPanelSettled(() => mySub.viewButton(row).click());
        await expect(page).toHaveURL(new RegExp(`[?&]workflowSubmissionId=${submissionId}(&|$)`));

        // "Close": the list is back, at the exact address it left.
        await mySub.closeWorkflow();
        await expect(row).toBeVisible();
        await expect(page).toHaveURL(urlBefore);

        // The browser's Back button closes the panel by leaving the list: it
        // goes to the page opened before My Submissions (the profile here),
        // whatever views were opened in the sidebar since (Rule 8).
        const profileHeading = page.getByRole('heading', {level: 1, name: 'Profile', exact: true});
        await page.goto(mySub.contextUrl(SERVER, '/user/profile'));
        await expect(profileHeading).toBeVisible({timeout: 30_000});
        await mySub.goto();
        await mySub.openView('Declined');
        await mySub.openView('Active submissions');
        await mySub.findRowByTag(tag);
        await expect(page).toHaveURL(new RegExp(`[?&]searchPhrase=${tag}(&|$)`));
        await mySub.openPanelSettled(() => mySub.viewButton(row).click());
        await mySub.goBackFromWorkflow();
        await expect(page).toHaveURL(/\/user\/profile$/, {timeout: 30_000});
        await expect(profileHeading).toBeVisible({timeout: 30_000});
        await expect(mySub.workflowNavEntry()).toHaveCount(0);

        // The old author-dashboard link: My Submissions opens with that
        // preprint's workflow panel already open (Rule 3); no refusal.
        await mySub.openPanelSettled(() => mySub.gotoOldAuthorDashboardLink(submissionId));
        await mySub.expectForwardedToPanel(submissionId);
        await expect(mySub.workflowDialog()).toContainText(`arta${tag}`);
        await expect(mySub.workflowDialog()).toContainText(String(submissionId));
        await expect(mySub.workflowAccessDenied()).toHaveCount(0);
        await mySub.closeWorkflow();

        // The same link in a second author's browser: an access-denied page
        // and no workflow panel (Rule 3; the owner's open panel above is
        // the positive control).
        const beaPage = await (await asUser('author.bea')).newPage();
        const beaSub = new MySubmissionsPage(beaPage, SERVER);
        await beaSub.gotoOldAuthorDashboardLink(submissionId);
        await expect(beaSub.workflowAccessDenied()).toBeVisible({timeout: 30_000});
        await expect(beaSub.workflowNavEntry()).toHaveCount(0);
        await expect(beaPage.getByRole('dialog')).toHaveCount(0);

        // The same link for an account without the Author role: a Preprint
        // Server Manager who does not author gets the access-denied page
        // naming the missing role, and no workflow panel (Rule 3, fn-c; the
        // owner's open panel above is the positive control).
        const managerPage = await (await asUser('manager.maya')).newPage();
        const managerSub = new MySubmissionsPage(managerPage, SERVER);
        await managerSub.gotoOldAuthorDashboardLink(submissionId);
        await expect(managerSub.authorRoleMissingDenied()).toBeVisible({timeout: 30_000});
        await expect(managerSub.workflowAccessDenied()).toHaveCount(0);
        await expect(managerSub.workflowNavEntry()).toHaveCount(0);
        await expect(managerPage.getByRole('dialog')).toHaveCount(0);

        // Control: the same Preprint Server Manager types the list's
        // address: the access-denied page, no list, no sidebar (Actors row
        // 1; the author's list above is the positive control).
        await managerPage.goto(managerSub.url());
        await expect(managerSub.accessDenied()).toBeVisible({timeout: 30_000});
        await expect(managerPage.getByRole('heading', {name: /^Active submissions/})).toHaveCount(0);
        await expect(managerSub.sideNav()).toHaveCount(0);
        await expect(managerPage.getByRole('table')).toHaveCount(0);
    });

    test('S2: resume and clean up drafts', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        // A scratch preprint server so the lists and their badges hold only
        // this test's rows: the author's two drafts and one submitted
        // preprint, and the draft of a Preprint Server Manager who also
        // authors.
        const author = `${tag}au`;
        const managerAuthor = `${tag}ma`;
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [
                user(author, 'Ada', 'Author', ['author']),
                user(managerAuthor, 'Max', 'Managauth', ['manager', 'author']),
            ],
        });
        const [draftA, draftB] = [
            await opsApi.createSubmission({
                tag, context: tag, submitter: author, title: `drafta${tag}`, submitted: false,
            }),
            await opsApi.createSubmission({
                tag, context: tag, submitter: author, title: `draftb${tag}`, submitted: false,
            }),
        ];
        await opsApi.createSubmission({
            tag, context: tag, submitter: author, title: `subm${tag}`,
        });
        await opsApi.createSubmission({
            tag, context: tag, submitter: managerAuthor, title: `mgrdraft${tag}`, submitted: false,
        });

        // Given (fn-s2): the first draft is saved on "Contributors" with
        // "Save for Later"; the scenario API has no key for a saved step.
        const page = await (await asUser(author)).newPage();
        await page.goto(wizardUrl(tag, draftA.submissionId));
        await expectWizardOpen(page);
        await continueTo(page, STEPS.files);
        await saveForLaterAt(page, STEPS.contributors);

        const mySub = new MySubmissionsPage(page, tag);
        const rowA = mySub.row(`drafta${tag}`);
        const rowB = mySub.row(`draftb${tag}`);
        const rowSubmitted = mySub.row(`subm${tag}`);
        await mySub.goto();

        // There is no "Incomplete submissions" view on a preprint server
        // (the absence test's territory), so the drafts sit under "Active
        // submissions" beside the submitted row; each draft row wears the
        // "Production" bubble, offers "Complete submission" and has no
        // button in its Actions cell (Rules 2, 4, 6). The submitted row's
        // "View" is the positive control.
        await mySub.expectViewHeading('Active submissions', 3);
        await mySub.expectViewCount('Active submissions', 3);
        for (const row of [rowA, rowB]) {
            await expect(row).toBeVisible();
            await expect(mySub.stageCell(row)).toHaveText(/^\s*Production\s*$/);
            await expect(mySub.completeSubmissionButton(row)).toBeVisible();
            await expect(mySub.viewButton(row)).toHaveCount(0);
            await expect(mySub.actionsCell(row)).toHaveText(/^\s*$/);
            await expect(mySub.actionsCell(row).getByRole('button')).toHaveCount(0);
        }
        await expect(mySub.viewButton(rowSubmitted)).toBeVisible();
        await expect(mySub.completeSubmissionButton(rowSubmitted)).toHaveCount(0);

        // "Complete submission" on the first draft reopens the wizard at
        // "Contributors", the step it was saved on (Rule 6).
        await mySub.completeSubmissionButton(rowA).click();
        await expectWizardOpen(page);
        await expectStep(page, STEPS.contributors);
        expect(page.url()).toContain(`id=${draftA.submissionId}`);

        // Return to the list; on the second draft, never saved that way, the
        // wizard reopens at its first step, "Details" (Rule 6).
        await mySub.goto();
        await mySub.expectViewHeading('Active submissions', 3);
        await mySub.completeSubmissionButton(rowB).click();
        await expectWizardOpen(page);
        await expectStep(page, STEPS.details);
        expect(page.url()).toContain(`id=${draftB.submissionId}`);

        // "Active submissions": draft and submitted rows sit together
        // (Rule 2).
        await mySub.goto();
        await mySub.expectViewHeading('Active submissions', 3);
        await expect(rowA).toBeVisible();
        await expect(rowB).toBeVisible();
        await expect(rowSubmitted).toBeVisible();

        // "More Actions" → "Delete Incomplete Submissions": a checkbox on
        // each draft row, none to tick on the submitted row, and the delete
        // button disabled until a draft is ticked (Rule 9a).
        await mySub.enterBulkDeleteSelection();
        await mySub.expectRowTicked(rowA, false);
        await mySub.expectRowTicked(rowB, false);
        await mySub.expectNoCheckbox(rowSubmitted);
        await expect(mySub.bulkDeleteButton()).toBeDisabled();
        await mySub.checkRowCheckbox(rowB);
        await expect(mySub.bulkDeleteButton()).toBeEnabled();

        // What keeps the tick (Rule 9e): Escape in the confirm dialog, the
        // submitted row's panel opened and closed, and a press on the
        // sidebar entry of the view already open.
        await mySub.openBulkDeleteConfirm();
        await mySub.escapeBulkDeleteConfirm();
        await mySub.expectRowTicked(rowB);
        await mySub.expectRowTicked(rowA, false);
        await mySub.openPanelSettled(() => mySub.viewButton(rowSubmitted).click());
        await mySub.closeWorkflow();
        await mySub.expectRowTicked(rowB);
        await mySub.openView('Active submissions');
        await mySub.expectRowTicked(rowB);
        await expect(mySub.bulkDeleteButton()).toBeEnabled();

        // What drops the tick (Rule 9d): a press on the "ID" heading, and a
        // reload. After each the checkboxes are gone, and selection mode
        // entered again has no draft ticked.
        await mySub.sortBy('ID');
        await mySub.expectSelectionModeOff(rowB);
        await mySub.enterBulkDeleteSelection();
        await mySub.expectRowTicked(rowA, false);
        await mySub.expectRowTicked(rowB, false);
        await mySub.checkRowCheckbox(rowB);
        await mySub.expectRowTicked(rowB);
        await page.reload();
        await mySub.expectSelectionModeOff(rowB);
        await mySub.enterBulkDeleteSelection();
        await mySub.expectRowTicked(rowA, false);
        await mySub.expectRowTicked(rowB, false);

        // The second draft ticked alone and the button pressed: the dialog
        // asks its question and offers "Confirm" and "Cancel" (Rule 9b).
        // What "Confirm" does for this account is OPS2, so it is not
        // pressed; the dialog's "Cancel" ends selection mode with nothing
        // deleted (Rule 9d).
        await page.reload();
        await mySub.expectSelectionModeOff(rowB);
        await mySub.enterBulkDeleteSelection();
        await mySub.checkRowCheckbox(rowB);
        const dialog = await mySub.openBulkDeleteConfirm();
        await expect(dialog).toContainText(
            'Are you sure you want to delete the selected items? This action cannot be undone.'
        );
        await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await mySub.expectSelectionModeOff(rowB);
        await mySub.expectViewHeading('Active submissions', 3);

        // A Preprint Server Manager who also authors: from the Dashboard the
        // account opens "Active submissions" under "My Submissions as
        // Author", ticks its own draft and confirms: the draft is gone at
        // once, the badge following, and still gone after a reload (Rules
        // 9b, 10; the draft's row beforehand is the positive control).
        const maPage = await (await asUser(managerAuthor)).newPage();
        const maSub = new MySubmissionsPage(maPage, tag);
        await maSub.gotoRetiredListAddress();
        await maSub.unfoldAuthorGroup();
        await maSub.openAuthorGroupView('Active submissions');
        await maSub.expectViewHeading('Active submissions', 1);
        const ownDraft = maSub.row(`mgrdraft${tag}`);
        await expect(ownDraft).toBeVisible({timeout: 30_000});
        await maSub.enterBulkDeleteSelection();
        await maSub.checkRowCheckbox(ownDraft);
        await maSub.openBulkDeleteConfirm();
        expect((await maSub.confirmBulkDelete()).ok(), 'the deletion').toBe(true);
        await maSub.expectViewHeading('Active submissions', 0);
        await expect(maSub.emptyState()).toBeVisible({timeout: 30_000});
        await expect(ownDraft).toHaveCount(0);
        await expect(maSub.errorWindow()).toHaveCount(0);
        await expect(maSub.authorGroupViewLink('Active submissions')).toHaveText(
            /^\s*0\s*Active submissions\s*$/,
            {timeout: 30_000}
        );
        await maPage.reload();
        await maSub.expectViewHeading('Active submissions', 0);
        await expect(maSub.emptyState()).toBeVisible({timeout: 30_000});

        // Control: the submitted row had no checkbox and is still listed
        // after the delete, its "View" intact (Actors row 6, Rule 9a).
        await page.reload();
        await mySub.expectViewHeading('Active submissions', 3);
        await expect(rowSubmitted).toBeVisible({timeout: 30_000});
        await expect(mySub.viewButton(rowSubmitted)).toBeVisible();
    });

    test('S3: browse the views and search', async ({asUser, opsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        // A scratch preprint server (badge counts need a list only this test
        // feeds) with a throwaway author: two posted preprints, one declined
        // (the decline is the whole OPS decision roster's negative outcome;
        // continuous posting needs no issue) and one at Production, not
        // posted (a plain submitted seed: every preprint sits at
        // Production, fn-d), beside a second throwaway author's submitted
        // preprint as the control and the server's throwaway Preprint
        // Server Manager for the scheduling leg (fn-s3). The Copyediting
        // and issue-scheduled rows are {OJS OMP} / {OJS}.
        const author = `${tag}au`;
        const mailTo = `${author}@mail.test`;
        const other = `${tag}bu`;
        const manager = `${tag}mg`;
        // Titles (fn-s3): the tag is glued to each word, so no two titles
        // share one.
        const quokka = `Quokka${tag} habitat${tag} survey${tag}`;
        const lichen = `Lichen${tag} growth${tag} record${tag}`;
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [
                user(author, 'Vera', 'Views', ['author']),
                user(other, 'Otto', 'Other', ['author']),
                user(manager, 'Mona', 'Manager', ['manager']),
            ],
        });
        await opsApi.createSubmission({
            tag, context: tag, submitter: author, title: quokka, published: true,
        });
        await opsApi.createSubmission({
            tag, context: tag, submitter: author, title: lichen, published: true,
        });
        await opsApi.createSubmission({
            tag, context: tag, submitter: author, title: `decl${tag}`,
            decisions: ['decline'],
        });
        const prodTitle = `prod${tag}`;
        await opsApi.createSubmission({
            tag, context: tag, submitter: author, title: prodTitle,
        });
        const otherTitle = `other${tag}`;
        await opsApi.createSubmission({
            tag, context: tag, submitter: other, title: otherTitle,
        });

        const page = await (await asUser(author)).newPage();
        const mySub = new MySubmissionsPage(page, tag);
        await mySub.goto();

        // Walk the sidebar's view entries — OPS's four (Rules 1, 2): each
        // opens the list under that view's heading with its count (pinned
        // after the switch: the heading renames before the rows refetch),
        // and the entry's badge carries the same number. In every view the
        // other author's preprint is absent, read once the view's own rows
        // (or its "No Items") are on screen (Actors row 2).
        const views = [
            ['Active submissions', 1, prodTitle],
            ['Scheduled for publication', 0, null],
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
            await expect(mySub.row(otherTitle)).toHaveCount(0);
        }

        // The posted preprints under "Published", each with an empty
        // Editorial Activity cell (Rules 2, 7e; the Stage cell's text is the
        // positive control that the row's cells are being read).
        await mySub.openView('Published');
        await mySub.expectViewHeading('Published', 2);
        for (const title of [quokka, lichen]) {
            const posted = mySub.row(title);
            await expect(posted).toBeVisible({timeout: 30_000});
            await expect(mySub.stageCell(posted)).toHaveText(/^\s*Published\s*$/);
            await expect(mySub.activityCell(posted)).toHaveText(/^\s*$/);
        }

        // The declined one under "Declined", with its "Declined" stage
        // bubble and an empty Editorial Activity cell (Rules 2, 4, 7e; the
        // Stage cell's text is the positive control that the row's cells
        // are being read).
        await mySub.openView('Declined');
        await mySub.expectViewHeading('Declined', 1);
        const declRow = mySub.row(`decl${tag}`);
        await expect(declRow).toBeVisible();
        await expect(mySub.stageCell(declRow)).toHaveText(/^\s*Declined\s*$/);
        await expect(mySub.activityCell(declRow)).toHaveText(/^\s*$/);

        // A view holding nothing shows "No Items" (Rule 4; fn-s3 names
        // "Scheduled for publication" on a preprint server, read before the
        // scheduling leg: the preprint at Production fills "Active
        // submissions").
        await mySub.openView('Scheduled for publication');
        await mySub.expectViewHeading('Scheduled for publication', 0);
        await expect(mySub.emptyState()).toBeVisible();

        // The search box on "Published": one title typed whole narrows the
        // list to that preprint, the heading's count following and the
        // sidebar badge keeping the whole view's (Rule 5).
        await mySub.openView('Published');
        await mySub.expectViewHeading('Published', 2);
        await mySub.searchFor(quokka);
        await mySub.expectViewHeading('Published', 1);
        await expect(mySub.row(quokka)).toBeVisible({timeout: 30_000});
        await expect(mySub.row(lichen)).toHaveCount(0);
        await mySub.expectViewCount('Published', 2);

        // One word of each title in its place: both preprints are listed,
        // each matching one of the two words (Rule 5).
        await mySub.searchFor(`habitat${tag} Lichen${tag}`);
        await mySub.expectViewHeading('Published', 2);
        await expect(mySub.row(quokka)).toBeVisible({timeout: 30_000});
        await expect(mySub.row(lichen)).toBeVisible();

        // "Filters": on a scratch server (one section, no categories, no
        // issues) the panel offers the days-since-last-activity filter
        // alone; the section filter needs more than one section, and the
        // editors' assignment filter, under either of its labels, is not
        // among the fields (Rule 5; the present field is the positive
        // control).
        const filters = await mySub.openFilters();
        await expect(mySub.filterField(DAYS_FILTER)).toBeVisible();
        await expect(filters.getByRole('slider', {name: DAYS_FILTER})).toBeVisible();
        for (const label of mySub.editorAssignmentFilterLabels()) {
            await expect(mySub.filterField(label)).toHaveCount(0);
            await expect(filters.getByRole('combobox', {name: label})).toHaveCount(0);
        }
        await expect(mySub.assignedToModeratorField()).toHaveCount(0);
        await expect(mySub.filterField('Section')).toHaveCount(0);
        await expect(mySub.filterField('Categories')).toHaveCount(0);
        await expect(mySub.filterField('Issues')).toHaveCount(0);
        await expect(filters.getByRole('checkbox')).toHaveCount(0);
        await expect(filters.getByRole('combobox')).toHaveCount(0);
        await mySub.closeFilters();

        // The submission at Production: under "Active submissions" the
        // author's unposted preprint is listed with the "Production" stage
        // bubble (Rules 2, 4).
        await mySub.openView('Active submissions');
        await mySub.expectViewHeading('Active submissions', 1);
        const prodRow = mySub.row(prodTitle);
        await expect(prodRow).toBeVisible({timeout: 30_000});
        await expect(mySub.stageCell(prodRow)).toHaveText(/^\s*Production\s*$/);

        // The Preprint Server Manager schedules it: from the Dashboard's
        // "Active submissions" the preprint's workflow opens through its
        // row's "View"; on its "Preprint entry" page "Date Posted" gets
        // 2030-01-01 and "Save", then "Post" and the window's "Post"
        // (fn-s3, Rule 6 of Publish, schedule & versions): the header then
        // reads "Status: Scheduled" with "Unschedule" offered.
        const managerPage = await (await asUser(manager)).newPage();
        const dash = new EditorialDashboardPage(managerPage, tag);
        await dash.gotoView('active');
        const dashRow = await dash.findRowByTag(prodTitle);
        await dash.viewButton(dashRow).click();
        await dash.expectWorkflowOpen();
        const screen = new PublicationScreen(managerPage);
        await screen.openPage('Preprint entry');
        await saveDatePosted(screen, '2030-01-01');
        await postPreprint(managerPage, {after: 'Unschedule'});
        await expect(statusReadout(managerPage)).toContainText('Scheduled', {timeout: 30_000});

        // The author's mailbox: the walk, the searches and the panel sent
        // nothing (Side effects): the acknowledgement of the scheduling
        // above, the control that mail to this address arrives, is all the
        // address holds.
        await pkpMail.find({to: mailTo, subject: POSTED_MAIL, timeoutMs: 30_000});
        expect(await pkpMail.count({to: mailTo})).toBe(1);

        // "Scheduled for publication" after the future date: the author
        // reloads My Submissions; the preprint is listed there with the
        // "Scheduled" stage bubble and an empty Editorial Activity cell, and
        // "Active submissions" no longer lists it, its count down to 0
        // (Rules 2, 10; the stage text is the positive control for the
        // empty cell, the row's presence here for its absence there).
        await page.reload();
        await mySub.expectViewHeading('Active submissions');
        await mySub.openView('Scheduled for publication');
        await mySub.expectViewHeading('Scheduled for publication', 1);
        await mySub.expectViewCount('Scheduled for publication', 1);
        const schedRow = mySub.row(prodTitle);
        await expect(schedRow).toBeVisible({timeout: 30_000});
        await expect(mySub.stageCell(schedRow)).toHaveText(/^\s*Scheduled\s*$/);
        await expect(mySub.activityCell(schedRow)).toHaveText(/^\s*$/);
        await mySub.openView('Active submissions');
        await mySub.expectViewHeading('Active submissions', 0);
        await mySub.expectViewCount('Active submissions', 0);
        await expect(mySub.emptyState()).toBeVisible({timeout: 30_000});
        await expect(mySub.row(prodTitle)).toHaveCount(0);

        // Control: the other author's preprint is listed under none of the
        // views (the walk above), and searching its title on "Active
        // submissions" finds no row (Actors row 2, Rule 5; the search of the
        // author's own posted title above is the positive control).
        await mySub.searchFor(otherTitle);
        await mySub.expectViewHeading('Active submissions', 0);
        await expect(mySub.emptyState()).toBeVisible({timeout: 30_000});
        await expect(mySub.row(otherTitle)).toHaveCount(0);
    });

    test('S4 absence {OPS}: reduced view roster, no revisions surface', async ({asUser, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        // Scenario 4 ("Act on a revision request") is {OJS OMP} — a preprint
        // server has no review, so it has no analogue here (spec Rule 2 /
        // OPS1). One submitted preprint gives every silence its positive
        // control row.
        await opsApi.createSubmission({
            tag,
            context: SERVER,
            submitter: 'author.alex',
            title: `abs${tag}`,
        });

        const page = await (await asUser('author.alex')).newPage();
        const mySub = new MySubmissionsPage(page, SERVER);
        await mySub.goto();

        // The sidebar's author group carries exactly OPS's four views
        // (positive controls, asserted first so the absences are bounded by
        // a rendered menu)…
        await mySub.openView('Active submissions');
        for (const name of OPS_VIEWS) {
            await expect(mySub.viewLink(name)).toBeVisible();
        }
        // …and none of the three views a journal's author would have: no
        // revisions views (no review stage) and no "Incomplete submissions"
        // (OPS1 — drafts sit inside "Active submissions", S2).
        await expect(mySub.viewLink('Revisions requested')).toHaveCount(0);
        await expect(mySub.viewLink('Revisions submitted')).toHaveCount(0);
        await expect(mySub.viewLink('Incomplete submissions')).toHaveCount(0);
        await expect(mySub.authorViewLinks()).toHaveCount(OPS_VIEWS.length);

        // No row of the view offers "Submit revisions" (the rows' own "View"
        // is the positive control).
        await expect(mySub.row(`abs${tag}`)).toBeVisible({timeout: 30_000});
        await expect(mySub.viewButton(mySub.row(`abs${tag}`))).toBeVisible();
        await expect(page.getByRole('button', {name: 'Submit revisions', exact: true})).toHaveCount(0);

        // A submitted preprint's row offers "View" (positive control) and no
        // revisions affordance of any kind — no "Submit revisions" button,
        // no "Revision requested" alert (Rule 7a is {OJS OMP}).
        const row = await mySub.findRowByTag(tag);
        await expect(mySub.viewButton(row)).toBeVisible();
        await expect(mySub.submitRevisionsButton(row)).toHaveCount(0);
        await expect(row.getByText('Revision requested')).toHaveCount(0);
    });

    test('S5: landing for an account holding other roles too', async ({asUser, opsApi, browser, baseURL}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const helperTag = makeTag('s5h', testInfo);
        // A scratch preprint server with the three two-role accounts a
        // preprint server can hold: Author and Section Editor (OPS's
        // `sectionEditor` key being the Moderator group), Preprint Server
        // Manager and Author, and Author and Reader. Beside them a
        // Reader-only account and the author-only control with two submitted
        // preprints, the first account assigned to the second as its
        // Moderator. The account with no role in the server is minted with
        // `reader` in a helper server and never enrolled in this one (fn-s5;
        // the Reviewer combinations are {OJS OMP}: OPS has no reviewer key).
        const authorModerator = `${tag}am`;
        const managerAuthor = `${tag}ma`;
        const authorReader = `${tag}ar`;
        const authorOnly = `${tag}ao`;
        const readerOnly = `${tag}rd`;
        const noRole = `${helperTag}nr`;
        await opsApi.createContext({
            tag,
            sections: SECTIONS,
            users: [
                user(authorModerator, 'Abe', 'Authormod', ['author', 'sectionEditor']),
                user(managerAuthor, 'Max', 'Managauth', ['manager', 'author']),
                user(authorReader, 'Arno', 'Authread', ['author', 'reader']),
                user(authorOnly, 'Ada', 'Authonly', ['author']),
                user(readerOnly, 'Rhea', 'Readonly', ['reader']),
            ],
        });
        await opsApi.createContext({
            tag: helperTag,
            users: [user(noRole, 'Nora', 'Norole', ['reader'])],
        });
        const controlTitle = `ctl${tag}`;
        const control = await opsApi.createSubmission({
            tag, context: tag, submitter: authorOnly, title: controlTitle,
        });
        const assignedTitle = `asg${tag}`;
        const assigned = await opsApi.createSubmission({
            tag, context: tag, submitter: authorOnly, title: assignedTitle,
            participants: [{username: authorModerator, role: 'sectionEditor'}],
        });

        // Author and Section Editor (Moderator): the browser lands on the
        // Dashboard, its "Assigned to me" view under the "Editor Dashboard"
        // group, with the "My Submissions as Author" group still in the
        // sidebar (Rule 3). The fixture's session is cached at the site
        // login, so the landing is read through the retired list address,
        // which forwards the same way (fn-s5).
        const amPage = await (await asUser(authorModerator)).newPage();
        const amSub = new MySubmissionsPage(amPage, tag);
        const amDash = new EditorialDashboardPage(amPage, tag);
        await amSub.gotoRetiredListAddress();
        await amDash.expectLanded(1);
        await expect(amSub.menuGroupLink()).toBeVisible();

        // The author group on the Dashboard is folded: pressed, it shows its
        // views under it and leaves the page where it was; "Active
        // submissions" there opens My Submissions, the account's own, empty
        // list (Rule 3).
        const dashboardAddress = amPage.url();
        await amSub.unfoldAuthorGroup();
        for (const name of OPS_VIEWS) {
            await expect(amSub.authorGroupViewLink(name)).toBeVisible();
        }
        expect(amPage.url()).toBe(dashboardAddress);
        await amSub.openAuthorGroupView('Active submissions');
        await amSub.expectViewHeading('Active submissions', 0);

        // The same account and the old author-dashboard link: with the
        // preprint it is not assigned to, the access-denied page and no
        // panel; with the one it is assigned to, its own My Submissions with
        // that preprint's panel open (Rule 3).
        await amSub.gotoOldAuthorDashboardLink(control.submissionId);
        await expect(amSub.workflowAccessDenied()).toBeVisible({timeout: 30_000});
        await expect(amSub.workflowNavEntry()).toHaveCount(0);
        await expect(amPage.getByRole('dialog')).toHaveCount(0);
        await amSub.openPanelSettled(() => amSub.gotoOldAuthorDashboardLink(assigned.submissionId));
        await amSub.expectForwardedToPanel(assigned.submissionId);
        await expect(amSub.workflowDialog()).toContainText(assignedTitle);
        await expect(amSub.workflowAccessDenied()).toHaveCount(0);
        await amSub.closeWorkflow();
        await amSub.expectViewHeading('Active submissions', 0);

        // Author and Reader: signed in on the server's own login page, the
        // account lands on My Submissions (Rule 3).
        const ar = await freshLogin(browser, baseURL, authorReader, {contextPath: tag});
        try {
            await new MySubmissionsPage(ar.page, tag).expectLanded(0);
        } finally {
            await ar.context.close();
        }

        // Preprint Server Manager and Author, the old author-dashboard link
        // carrying the author-only control's preprint: the account's own My
        // Submissions opens with that preprint's workflow panel open, though
        // the account is not its author — no refusal of either kind (Rule 3,
        // fn-c). Closed, the panel leaves the account's own list: "Active
        // submissions (0)", the control's row not on it (the open panel
        // naming the preprint is the positive control).
        const maPage = await (await asUser(managerAuthor)).newPage();
        const maSub = new MySubmissionsPage(maPage, tag);
        await maSub.openPanelSettled(() => maSub.gotoOldAuthorDashboardLink(control.submissionId));
        await maSub.expectForwardedToPanel(control.submissionId);
        await expect(maSub.workflowDialog()).toContainText(controlTitle);
        await expect(maSub.workflowAccessDenied()).toHaveCount(0);
        await expect(maSub.authorRoleMissingDenied()).toHaveCount(0);
        await expect(maSub.menuGroupLink()).toBeVisible();
        await maSub.closeWorkflow();
        await maSub.expectViewHeading('Active submissions', 0);
        await expect(maSub.emptyState()).toBeVisible({timeout: 30_000});
        await expect(maSub.row(controlTitle)).toHaveCount(0);

        // Control: the author-only account, signed in on the server's own
        // login page, lands on My Submissions, as in scenario 1 (Rule 3) —
        // its sidebar carries the author group and no "Editor Dashboard"
        // group (the two-role sidebar above is the positive control for
        // that absence); its list holds its two preprints. The retired list
        // address forwards it to the same list: the positive control for
        // the two refusals below.
        const ao = await freshLogin(browser, baseURL, authorOnly, {contextPath: tag});
        try {
            const aoSub = new MySubmissionsPage(ao.page, tag);
            const aoDash = new EditorialDashboardPage(ao.page, tag);
            await aoSub.expectLanded(2);
            await expect(aoSub.row(controlTitle)).toBeVisible({timeout: 30_000});
            await expect(aoDash.menuGroupLink()).toHaveCount(0);
            await expect(aoSub.sideNav()).not.toContainText('Editor Dashboard');
            await aoSub.gotoRetiredListAddress();
            await aoSub.expectLanded(2);
            await expect(aoSub.accessDenied()).toHaveCount(0);
        } finally {
            await ao.context.close();
        }

        // Reader only, and no role in the server: signed in on the server's
        // own login page, each lands on the server's home page; the retired
        // list address `{server}/submissions` then gives the access-denied
        // page — no list, no sidebar (Rule 3; the author-only control above
        // reached the list at the same address).
        for (const username of [readerOnly, noRole]) {
            const signedIn = await freshLogin(browser, baseURL, username, {contextPath: tag});
            try {
                const sub = new MySubmissionsPage(signedIn.page, tag);
                await sub.expectServerHome(username);
                await expect(sub.sideNav()).toHaveCount(0);
                await sub.gotoRetiredListAddressRefused();
                await expect(signedIn.page.getByRole('heading', {name: /^Active submissions/})).toHaveCount(0);
                await expect(sub.sideNav()).toHaveCount(0);
                await expect(sub.menuGroupLink()).toHaveCount(0);
                await expect(signedIn.page.getByRole('table')).toHaveCount(0);
            } finally {
                await signedIn.context.close();
            }
        }
    });
});
