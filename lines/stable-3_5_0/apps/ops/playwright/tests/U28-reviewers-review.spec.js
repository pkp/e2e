// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U28-reviewers-review.spec.js
 *
 * Reviewer's review — the OPS ABSENCE test, spec scenario 17.
 * Spec: lines/stable-3_5_0/docs/specs/U28-reviewers-review.md
 *
 * OPS installs no reviewer role and no review stage (spec footnote p): no
 * installed role gets a "My Assignments as Reviewer" sidebar group, the
 * reviewer's list address shows the access-denied page, and the review
 * wizard has no page on a preprint server (a bare "404 Not Found"), for a
 * holder of a home-made "Reviewer"-level role too. Per RUNBOOK multi-app
 * rule 3 the whole feature costs this ONE absence test, with a positive
 * control per assertion (PRINCIPLES M4): the same account's own page,
 * reached the same way (a typed address), renders.
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of the rest): OPS1 (S17's home-made role: the page its holder lands
 * on after signing in, and that page's sidebar, are left unread).
 * A1, A2, A3, A4, A5, A6, A7, A9, A10, A11, A12, A13, A14, A15, A17, A18,
 * A21, A22, A23, A24, A25, A26, A27, A28, A29, A30, A31, A32, A33, OMP1,
 * OMP3, OMP6 are about journal and press screens a preprint server lacks.
 *
 * Seeding: two scratch preprint servers, each with one submitted preprint:
 * one with a throwaway Preprint Server Manager, Moderator and Author, one
 * whose home-made role would otherwise sit among the first one's installed
 * roles. `publicknowledge` and the seeded roster are not touched.
 */
const {test, expect} = require('../support/fixtures.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {ProfilePage} = require('../../../../shared/playwright/pages/ProfilePage.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');
const {UsersRolesPage} = require('../pages/UserInvitationPages.js');
const {waitForJQueryIdle} = require('../support/legacy.js');

/** Single hyphenless alphanumeric token — tag conventions in patterns.md. */
function makeTag(prefix) {
    return prefix + Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 7);
}

/** The reader-side access-denied page (the app redirects there). */
const DENIED_PATH = /user\/authorizationDenied/;
const DENIED_TEXT = 'The current role does not have access to this operation.';

/**
 * The wizard's address for a real preprint, typed: a bare "404 Not Found"
 * page with no server header (or navigation) around it, and no redirect.
 */
async function expectNoWizardPage(page, serverPath, submissionId) {
    const response = await page.goto(`/index.php/${serverPath}/reviewer/submission/${submissionId}`);
    expect(response && response.status()).toBe(404);
    expect(page.url()).toContain(`/reviewer/submission/${submissionId}`);
    await expect(page.getByRole('heading', {level: 1, name: '404 Not Found'})).toBeVisible();
    await expect(page.locator('header, [role="banner"]')).toHaveCount(0);
    await expect(page.locator('nav, [role="navigation"]')).toHaveCount(0);
}

/**
 * The two typed reviewer addresses for one signed-in account, bounded by a
 * positive control taken the same way (a typed address of the account's
 * own dashboard, asserted by the caller to have rendered with landmarks).
 */
async function expectNoReviewerPages(page, serverPath, submissionId) {
    // The reviewer's list address: the access-denied page (HTTP 200 after a
    // redirect, the reader-side layout, the one sentence).
    await page.goto(`/index.php/${serverPath}/dashboard/reviewAssignments`);
    await page.waitForURL(DENIED_PATH, {waitUntil: 'commit'});
    await expect(page.getByText(DENIED_TEXT)).toBeVisible();

    await expectNoWizardPage(page, serverPath, submissionId);
}

test.describe("reviewer's review (U28) — OPS absence", () => {
    test('S17 {OPS}: no reviewer surfaces on a preprint server', async ({
        asUser,
        browser,
        baseURL,
        pkpApi,
    }) => {
        const tag = makeTag('u28s17');
        const manager = `m${tag}`;
        const moderator = `mod${tag}`;
        const author = `a${tag}`;

        // Scratch preprint server with the three accounts the scenario names
        // (the Moderator is OPS's section-editor level); one seeded
        // (submitted, unposted) preprint, so the wizard address names a real
        // preprint (Rule 6).
        await pkpApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: moderator, roles: ['sectionEditor']},
                {username: author, roles: ['author']},
            ],
        });
        const title = `U28 s17 ${tag}`;
        const seeded = await pkpApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title,
        });

        // ── Preprint Server Manager ─────────────────────────────────────────
        const managerPage = await (await asUser(manager)).newPage();
        // Positive control, taken the same way as the typed reviewer
        // addresses below: the typed Editor Dashboard address (its "Active
        // submissions" view) answers 200, with the backend header and
        // sidebar landmarks, the "Editor Dashboard" group and the
        // submissions list showing the seeded preprint.
        const editorial = await managerPage.goto(
            `/index.php/${tag}/dashboard/editorial?currentViewId=active`
        );
        expect(editorial && editorial.status()).toBe(200);
        const managerSidebar = managerPage.getByRole('navigation', {name: 'Site Navigation'});
        await expect(managerSidebar.getByText('Editor Dashboard')).toBeVisible();
        await expect(managerPage.locator('header, [role="banner"]').first()).toBeVisible();
        await expect(
            managerPage.getByRole('table').getByRole('row').filter({hasText: title})
        ).toBeVisible();
        // …and the sidebar has no "My Assignments as Reviewer" group
        // (bounded by the same sidebar having just rendered its Editor
        // Dashboard group).
        await expect(managerSidebar.getByText('My Assignments as Reviewer')).toHaveCount(0);

        await expectNoReviewerPages(managerPage, tag, seeded.submissionId);

        // ── Moderator (sees the same) ───────────────────────────────────────
        const moderatorPage = await (await asUser(moderator)).newPage();
        const moderatorEditorial = await moderatorPage.goto(`/index.php/${tag}/dashboard/editorial`);
        expect(moderatorEditorial && moderatorEditorial.status()).toBe(200);
        const moderatorSidebar = moderatorPage.getByRole('navigation', {name: 'Site Navigation'});
        await expect(moderatorSidebar.getByText('Editor Dashboard')).toBeVisible();
        await expect(moderatorSidebar.getByText('My Assignments as Reviewer')).toHaveCount(0);

        await expectNoReviewerPages(moderatorPage, tag, seeded.submissionId);

        // ── Author (sees the same) ──────────────────────────────────────────
        // An author has no Editor Dashboard; their own dashboard is the
        // positive control: the typed My Submissions address renders the
        // sidebar with the "My Submissions as Author" group.
        const authorPage = await (await asUser(author)).newPage();
        const mySubmissions = await authorPage.goto(`/index.php/${tag}/dashboard/mySubmissions`);
        expect(mySubmissions && mySubmissions.status()).toBe(200);
        const authorSidebar = authorPage.getByRole('navigation', {name: 'Site Navigation'});
        await expect(authorSidebar.getByText('My Submissions as Author')).toBeVisible();
        await expect(authorSidebar.getByText('My Assignments as Reviewer')).toHaveCount(0);

        await expectNoReviewerPages(authorPage, tag, seeded.submissionId);

        // ── Settings › Users & Roles › Roles ────────────────────────────────
        // The server's installed roles list no reviewer group. Positive
        // control, taken the same way: the installed groups' rows render.
        const users = new UsersRolesPage(managerPage, tag);
        await users.goto();
        await users.openRolesTab();
        const roleRows = users.roleRows();
        await expect(roleRows.filter({hasText: 'Preprint Server manager'})).toBeVisible();
        await expect(roleRows.filter({hasText: 'Moderator'})).toBeVisible();
        // …and no row names any reviewer role (bounded by the same grid's
        // rendered rows; scoped to rows, because the grid's filter select
        // carries the application-wide permission-level enum, which still
        // lists "Reviewer" — the very level the window below offers).
        await expect(roleRows.filter({hasText: /Review/i})).toHaveCount(0);

        // …its "Create New Role" window still offers the "Reviewer"
        // permission level (a legacy modal; form `#userGroupForm`, a
        // "Cancel" link and an "OK" button).
        const roleForm = await users.openCreateRole();
        const level = users.permissionLevel();
        await expect(level.locator('option', {hasText: /^Reviewer$/})).toHaveCount(1);

        // ── "Create New Role" at "Reviewer" ─────────────────────────────────
        // Positive control, read the same way (a level chosen, the block's
        // 600 ms jQuery slide waited out): at a stage-taking level
        // ("Moderator") the "Stage Assignment" list shows, its "Production"
        // box offered enabled. (The window opens on "Manager",
        // which takes no stage: the block is already hidden there.)
        const stageAssignment = users.stageAssignment();
        const production = users.stageBox('Production');
        await users.choosePermissionLevel('Moderator');
        await expect(stageAssignment).toBeVisible();
        await expect(stageAssignment.getByText('Stage Assignment', {exact: true})).toBeVisible();
        await expect(production).toBeVisible();
        await expect(production).toBeEnabled();
        // …and choosing "Reviewer" hides the whole "Stage Assignment" list,
        // its "Production" box with it (bounded by the same block having
        // just shown).
        await users.choosePermissionLevel('Reviewer');
        await expect(stageAssignment).toBeHidden();
        await expect(stageAssignment.getByText('Stage Assignment', {exact: true})).toBeHidden();
        await expect(production).toBeHidden();
        // …while the role still saves: "OK" closes the window and the grid
        // lists the new role at the "Reviewer" level (the sixth row).
        const roleName = `Scratch Reviewer ${tag}`;
        await roleForm.locator('[name="name[en]"]').fill(roleName);
        await roleForm.locator('[name="abbrev[en]"]').fill('SR');
        await roleForm.getByRole('button', {name: 'OK', exact: true}).click();
        await waitForJQueryIdle(managerPage);
        await expect(roleForm).toBeHidden();
        const savedRow = roleRows.filter({hasText: roleName});
        await expect(savedRow).toBeVisible();
        await expect(savedRow).toContainText('Reviewer');
        await expect(roleRows.filter({hasText: 'Moderator'})).toBeVisible();

        // ── A home-made reviewer role ───────────────────────────────────────
        // Two holders of such a role, one of it alone and one beside Author,
        // on a server of their own (header, Seeding).
        const homeTag = makeTag('u28s17h');
        const holders = [
            {username: `only${homeTag}`, roles: ['homeReviewer']},
            {username: `both${homeTag}`, roles: ['author', 'homeReviewer']},
        ];
        await pkpApi.createContext({
            tag: homeTag,
            customRoles: [
                {key: 'homeReviewer', level: 'reviewer', name: 'Scratch Reviewer', abbrev: 'SR'},
            ],
            users: holders,
        });
        const preprint = await pkpApi.createSubmission({
            tag: homeTag,
            context: homeTag,
            submitter: holders[1].username,
            title: `U28 s17 ${homeTag}`,
        });
        for (const {username} of holders) {
            // Signed in by hand on the server's own Login page, in a browser
            // of its own. The page the sign-in lands on is OPS1's: it is
            // left at once and nothing on it is read.
            const context = await browser.newContext({
                baseURL,
                storageState: {cookies: [], origins: []},
            });
            const page = await context.newPage();
            const login = new LoginPage(page);
            await login.gotoContext(homeTag);
            await login.signIn(username, getPassword(username));
            await expectNoWizardPage(page, homeTag, preprint.submissionId);
            // Positive control, taken the same way (a typed address of the
            // same server, in the same session): the account's own profile
            // opens, so the 404 was read signed in as the role's holder.
            const profile = new ProfilePage(page, homeTag);
            await profile.goto();
            await expect(profile.usernameText()).toContainText(username);
            await context.close();
        }
    });
});
