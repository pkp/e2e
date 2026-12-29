// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U27-reviewer-assignment-absence.spec.js
 *
 * Reviewer assignment & management — the OPS suite of stable-3_5_0, the
 * ABSENCE test only, spec scenario 15. OPS installs no review stage and no
 * reviewer role (spec footnote p, install facts): no "Reviewers" panel on
 * any screen of a preprint's workflow, no reviewer group on Users & Roles
 * and no reviewer-flow email template. The other scenarios carry badges
 * that exclude a preprint server, so the whole feature costs this ONE test,
 * with a positive control per absence.
 * Spec: lines/stable-3_5_0/docs/specs/U27-reviewer-assignment-and-management.md
 *
 * Deliberately NOT covered: every register entry of the spec (they name
 * journal and press reviewer surfaces, which a preprint server does not
 * have). The spec's Coverage section is the record of the rest.
 *
 * Seeding: a scratch preprint server (throwaway manager/moderator/author) +
 * one submitted preprint via the scenario endpoints. `publicknowledge` and
 * the seeded roster are not touched.
 */
const {test, expect} = require('../support/fixtures.js');
const {UsersRolesPage, SendInvitationWizard} = require('../pages/UserInvitationPages.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');

/**
 * The pages of the workflow's "Preprint" group, in the menu's order, each
 * with a text its own content carries once loaded (the control per page).
 */
const PREPRINT_PAGES = [
    ['Title & Abstract', 'Subtitle'],
    ['Contributors', 'Add Contributor'],
    ['Metadata', 'Keywords'],
    ['References', 'Enter each reference on a new line'],
    ['Galleys', 'Add galley'],
    ['Permissions & Disclosure', 'Copyright Holder'],
    ['Preprint entry', 'Date Posted'],
];

/** Single hyphenless alphanumeric token — tag conventions in patterns.md. */
function makeTag(prefix) {
    return prefix + Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 7);
}

test.describe('reviewer-assignment & management (U27) — OPS absence', () => {
    test('S15 {OPS}: no reviewer surfaces on a preprint server', async ({asUser, pkpApi, appContext}) => {
        const tag = makeTag('u27s15');
        const manager = `m${tag}`;
        const moderator = `mod${tag}`;
        const moderatorName = `Mod${tag}`;
        const author = `a${tag}`;

        // Scratch preprint server with a throwaway Preprint Server Manager, a
        // Moderator (the positive control for the role reads) and an author;
        // one seeded (submitted, unposted) preprint — on OPS it lands directly
        // on the Production stage. The section names its word limit: without
        // one stored, "Title & Abstract" does not load.
        await pkpApi.createContext({
            tag,
            sections: [{title: 'Preprints', abbrev: 'PRE', wordCount: 0}],
            users: [
                {username: manager, roles: ['manager']},
                {username: moderator, roles: ['sectionEditor'], givenName: moderatorName},
                {username: author, roles: ['author']},
            ],
        });
        const seeded = await pkpApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
        });

        // ── Surface 1: the preprint workflow ────────────────────────────────
        // Preprint Server Manager opens the preprint's workflow.
        const page = await (await asUser(manager)).newPage();
        await page.goto(
            `/index.php/${tag}/dashboard/editorial?workflowSubmissionId=${seeded.submissionId}`
        );

        const workflow = page.locator('[data-cy="active-modal"]');
        const workflowPage = new WorkflowPage(page, tag, {appContext, labels: {publicationGroup: 'Preprint'}});
        // Arrival: the workflow dialog opened on the Production stage (the
        // side-modal wrapper reports visibility:hidden — anchor on inner
        // content, patterns.md pitfall 5).
        await expect(
            workflow.getByRole('heading', {name: /Workflow: Production/})
        ).toBeVisible();

        // Positive control (the workflow screen demonstrably works): the
        // Production stage's own controls render — the posting and declining
        // actions, the Discussions list (it loads last) and "Participants".
        const actionArea = workflow.locator('[data-cy="workflow-action-items"]');
        await expect(
            actionArea.getByRole('button', {name: 'Post the preprint'})
        ).toBeVisible();
        await expect(
            actionArea.getByRole('button', {name: 'Decline Submission'})
        ).toBeVisible();
        await expect(workflow.getByRole('heading', {name: 'Discussions', exact: true})).toBeVisible();
        await expect(workflow.getByRole('heading', {name: 'Participants', exact: true})).toBeVisible();

        // …and no "Reviewers" panel or reviewer control anywhere in the
        // dialog (bounded by the controls just rendered): no panel heading,
        // no Add Reviewer entry, no reviewer row machinery.
        const expectNoReviewerSurface = async () => {
            await expect(workflow.getByText('Reviewers', {exact: true})).toHaveCount(0);
            await expect(workflow.getByRole('button', {name: 'Add Reviewer'})).toHaveCount(0);
            await expect(workflow.getByText('Reviewer status')).toHaveCount(0);
        };
        await expectNoReviewerSurface();

        // Production is the only stage, and each page of the "Preprint" group
        // is opened in turn: its own content shows (the control), no reviewer
        // surface beside it.
        expect(await workflowPage.stageLabels()).toEqual(['Production']);
        expect(await workflowPage.publicationPages()).toEqual(PREPRINT_PAGES.map(([label]) => label));
        for (const [label, content] of PREPRINT_PAGES) {
            await workflowPage.selectPage(label);
            await expect(workflowPage.primaryColumn()).toContainText(content);
            await expectNoReviewerSurface();
        }

        // ── Surface 2: Users & Roles ────────────────────────────────────────
        // Users tab. Positive control: the Current Users list, unfiltered,
        // shows the throwaway Moderator holding the Moderator role — the
        // users surface and its role rendering demonstrably work.
        const users = new UsersRolesPage(page, tag);
        await users.goto();
        const moderatorRow = users.userRow(moderatorName);
        await expect(moderatorRow).toBeVisible();
        await expect(moderatorRow).toContainText('Moderator');
        // No user of this server holds any reviewer role (bounded by the same
        // table having just rendered the Moderator row).
        await expect(
            page.getByRole('row').filter({hasText: /Reviewer/})
        ).toHaveCount(0);

        // "Invite to a role", the way a role is assigned: past the search
        // step, "Select a new role" lists the server's groups (control: the
        // Moderator and the Author among them) and no reviewer group.
        const wizard = new SendInvitationWizard(page);
        await users.inviteToRoleButton.click();
        await expect(wizard.searchHeading).toBeVisible();
        await wizard.searchInAnyLanguage(`new${tag}@mail.test`);
        const roleOptions = page.getByLabel(/^Select a new role/).locator('option');
        await expect(roleOptions.filter({hasText: /^\s*Moderator\s*$/})).toHaveCount(1);
        await expect(roleOptions.filter({hasText: /^\s*Author\s*$/})).toHaveCount(1);
        await expect(roleOptions.filter({hasText: /Review/i})).toHaveCount(0);

        // Roles tab: the server's role roster offers no reviewer group.
        await users.goto();
        await page.getByRole('tab', {name: 'Roles', exact: true}).click();
        const roleRows = page.locator('#roleGridContainer tr.gridRow');
        // Positive control, taken the same way: the seeded default groups
        // list — the Moderator group's row renders.
        await expect(roleRows.filter({hasText: 'Moderator'})).toBeVisible();
        await expect(roleRows.filter({hasText: 'Preprint Server manager'})).toBeVisible();
        // …and no group row names any reviewer role (bounded by the same
        // grid's rendered rows; scoped to rows — the grid's filter select and
        // the generic "Create New Role" form carry an application-wide
        // permission-level enum that still lists "Reviewer", a recorded
        // install nuance (footnote p), not a group of this server).
        await expect(roleRows.filter({hasText: /Review/i})).toHaveCount(0);

        // ── Surface 3: the server's email templates ─────────────────────────
        // Settings › Workflow › Emails offers "Add and edit templates", which
        // opens the Manage Emails page: the list of every email the server
        // sends, one entry per email with its "Edit {name}" action.
        await page.goto(`/index.php/${tag}/management/settings/workflow#emails`);
        await page.getByRole('link', {name: 'Add and edit templates'}).click();
        await expect(page.getByRole('heading', {name: 'Manage Emails'})).toBeVisible();
        const emails = page.locator('main .listPanel__item');
        const emailTitles = page.locator('main .listPanel__itemTitle');
        // Positive control: the server's own emails list — the pending-
        // moderation acknowledgement and the moderator assignment, each with
        // its edit action.
        await expect(
            emailTitles.filter({hasText: 'Submission Acknowledgement (Pending Moderation)'})
        ).toBeVisible();
        await expect(
            emails.getByRole('button', {name: 'Edit Moderator Assigned (Auto)'})
        ).toBeVisible();
        // …and no reviewer-flow template among them (bounded by the same
        // list having just rendered): no review request, no reminder, no
        // cancel notice, nothing addressed to a reviewer. Read on the entry
        // titles, because "Reinstate Submission Declined Without Review" is
        // a decision template of the server's own.
        await expect(emailTitles.filter({hasText: /^Review /})).toHaveCount(0);
        await expect(emailTitles.filter({hasText: /Reviewer/})).toHaveCount(0);
        await expect(emailTitles.filter({hasText: /Remind/})).toHaveCount(0);
        await expect(emailTitles.filter({hasText: /Cancel/})).toHaveCount(0);
        // Nor a "Reviewer" audience: the list's "Sent From" / "Sent To"
        // filters offer the server's roles only.
        const filters = page.locator('main').getByRole('button');
        await expect(filters.filter({hasText: /^Moderator$/}).first()).toBeVisible();
        await expect(filters.filter({hasText: /^Reviewer$/})).toHaveCount(0);
    });
});
