// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/tests/U01-login-and-sessions.spec.js
 *
 * Login & sessions: the OJS suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on OJS (S1 to S13; S6 is OJS and OMP's, the rest
 * common, minus the parts marked {OPS}).
 * Spec: lines/stable-3_5_0/docs/specs/U01-login-and-sessions.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): A1, A2, A4, A5, A9, A10, A11, A15,
 * A16, A18, A19, A20, A21, A22, A23, A24, A25.
 *
 * Session hygiene: every sign-in, sign-out, forced-change and impersonation
 * flow runs in a FRESH browser context with a fresh UI login — never through
 * the shared .auth storage-state cache, whose session rows signOut/signInAs
 * would destroy for parallel tests (the cached contexts, S1's and S10's
 * Journal Manager, only read a screen). Password mutations happen only on
 * throwaway users in scratch journals (the roster's passwords are never
 * touched). S11 and S12's remembered sign-ins are throwaway accounts of
 * their own scratch journal, each browser its own context, and "the session
 * ended" is the session cookie removed with the "Keep me logged in" cookie
 * kept (`LoginPage.endSession`, fn-s).
 * Mailpit assertions are scoped by unique throwaway recipient addresses
 * carrying app + test in the local part; nobody@mail.test holds no account
 * on any install, so its silence is read as a count after the account's own
 * email arrived (PRINCIPLES A8). Waits are event-based — no hard-coded sleeps.
 * The accounts S6 flags are reviewers the test itself creates on its
 * scratch journal, S13's two throwaway Authors the administrator flags on
 * screen (no seed key flags an account); S7's badge colors are read as the
 * browser paints them, against the administrator's own-session badge read
 * the same way.
 */
const {test, expect} = require('../support/fixtures.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');
const {
    WorkflowPage,
    waitForJQueryIdle,
} = require('../pages/ReviewStagePages.js');
const {UsersRolesPage} = require('../pages/UserInvitationPages.js');
const {ReviewerAssignmentsPage} = require('../../../../shared/playwright/pages/ReviewerPages.js');
const {ProfilePage, SAVED_MESSAGE} = require('../../../../shared/playwright/pages/ProfilePage.js');
const {
    UsersListPage,
    DisableUserWindow,
    HostedContextsPage,
    MergeUserWindow,
    UserDetailsWindow,
} = require('../../../../shared/playwright/pages/UsersManagementPages.js');
const {AdministrationPage} = require('../../../../shared/playwright/pages/AdminPages.js');
const {HostedJournalsPage} = require('../../../../shared/playwright/pages/HostedJournalsPages.js');
const {SiteSettingsPage} = require('../../../../shared/playwright/pages/SiteSettingsPages.js');
const {
    UserMenu,
    SiteUserMenu,
    LoginAsDialog,
    UsersRolesMenu,
    LostPasswordPage,
    ResetPasswordPage,
    ChangePasswordPage,
    CreateReviewerWindow,
    LoginAsRefusalPage,
    LoginRefusal,
    anonContext,
    freshLogin,
    restartedContext,
} = require('../pages/LoginSessionsPages.js');

const JOURNAL = 'publicknowledge';
const GENERIC_ERROR = 'Invalid username/email or password. Please try again.';
const NOBODY = 'nobody@mail.test';
const SEEDED_JOURNAL_NAME = 'Journal of Public Knowledge';
const RESET_SUBJECT = 'Password Reset Confirmation';
const TOO_SHORT = 'The password must be at least 6 characters.';
const NO_MATCH = 'The passwords do not match.';
/** Administration › "Hosted Journals" as this app names it. */
const HOSTED = {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'};
/** S7's two accounts as the user menu's button shows them. */
const ADMIN = {initials: 'AA', username: 'admin'};
const BEA = {initials: 'BA', username: 'author.bea'};

/** Unique per-run tag: single alphanumeric token, app + scenario + worker. */
function makeTag(scenario, testInfo) {
    return `u1${scenario}ojsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** The Dashboard address of a signed-in Editor on the seeded journal. */
const EDITORIAL = `/index.php/${JOURNAL}/dashboard/editorial`;

/**
 * Drive the lost-password flow for `email` on the given journal and return
 * the emailed reset link and the message summary (Rules 7–8). Starts from
 * the journal's Login page, or with `contextPath` null from the Login page
 * already open. `nth` is which request of the test this is for
 * that address: an earlier request's message stays in the mailbox, so the
 * newest is read only once the mailbox holds that many.
 */
async function requestResetLink(page, pkpMail, contextPath, email, {nth = 1} = {}) {
    const loginPage = new LoginPage(page);
    const lost = new LostPasswordPage(page);
    if (contextPath) {
        await loginPage.gotoContext(contextPath);
    }
    await lost.openFromLogin();
    await lost.request(email);

    // One "Password Reset Confirmation" email with the single link (Rule 8).
    await expect
        .poll(() => pkpMail.count({to: email, subject: RESET_SUBJECT}), {
            message: `"${RESET_SUBJECT}" number ${nth} for ${email}`,
            timeout: 20_000,
        })
        .toBe(nth);
    const summary = await pkpMail.find({to: email, subject: RESET_SUBJECT});
    const full = await pkpMail.fullMessage(summary.ID);
    const match = (full.HTML || full.Text).match(
        /https?:\/\/[^\s<>"']+\/login\/resetPassword\/[^\s<>"']+/
    );
    expect(match, 'reset link present in the email').toBeTruthy();
    return {link: match[0].replace(/&amp;/g, '&'), summary};
}

/**
 * Administration › "Hosted Journals", the arrow at the start of a journal's
 * row, "Settings wizard", the tab "Users": the Site Administrator's older
 * users list (Rule 11a).
 */
async function openWizardUsers(page, contextPath) {
    const hosted = new HostedJournalsPage(page, HOSTED);
    await hosted.gotoFromAdministration();
    await hosted.openWizard(contextPath);
    return new HostedContextsPage(page, {hostedLabel: HOSTED.hosted}).openWizardTab('Users');
}

/** The browser lands on a journal's Dashboard ("editorial" for its staff, "mySubmissions" for an Author, …). */
async function landsOnDashboard(page, contextPath, list = 'editorial') {
    await page.waitForURL(
        (url) => url.pathname.includes(`/${contextPath}/`) && url.pathname.endsWith(`/dashboard/${list}`),
        {waitUntil: 'commit', timeout: 30_000}
    );
}

/**
 * The username and generated password a "Create New Reviewer" registration
 * email delivers (Rule 11a), read from the reviewer's own throwaway mailbox.
 */
async function emailedCredentials(pkpMail, email, journalName) {
    const summary = await pkpMail.find({to: email, subject: 'Registration as Reviewer'});
    expect(summary.Subject).toBe(`Registration as Reviewer with ${journalName}`);
    const full = await pkpMail.fullMessage(summary.ID);
    const credentials = (full.HTML || '').match(
        /Username:\s*([^<\s]+)\s*<br\s*\/?>\s*Password:\s*([^<\s]+)/i
    );
    expect(credentials, `emailed username and password for ${email}`).toBeTruthy();
    return {username: credentials[1], password: credentials[2]};
}

test.describe('login & sessions', () => {
    test('S1: sign in and land on the Dashboard', {tag: '@smoke'}, async ({browser, baseURL, ojsApi, asUser}, testInfo) => {
        test.slow();
        // A site that also hosts a second journal: the site-level landing
        // (Rule 3) needs more than one journal to be unable to aim at.
        const tag = makeTag('s1', testInfo);
        await ojsApi.createContext({tag});

        const context = await anonContext(browser, baseURL);
        try {
            const page = await context.newPage();
            const loginPage = new LoginPage(page);
            const userMenu = new UserMenu(page);

            // The journal's Login page (Rule 1).
            await loginPage.gotoContext(JOURNAL);
            await loginPage.expectForm();
            const loginUrl = page.url();

            // An empty box: the browser's own required-field refusal.
            // Nothing reaches the site (no sign-in request is sent, the
            // address stays), and the box is `required` (Rule 2). The wrong
            // password below is the positive control: that submission does
            // reach the site.
            const signInPosts = [];
            page.on('request', (request) => {
                if (request.method() === 'POST' && request.url().includes('/login/signIn')) {
                    signInPosts.push(request.url());
                }
            });
            await loginPage.usernameInput.fill('editor.diana');
            await expect(loginPage.passwordInput).toHaveAttribute('required', '');
            await loginPage.submitButton.click();
            await expect(loginPage.passwordInput).toBeFocused();
            expect(await loginPage.passwordInput.evaluate((el) => el.validity.valueMissing)).toBe(true);
            expect(page.url()).toBe(loginUrl);
            expect(signInPosts).toHaveLength(0);

            // A wrong password: the generic failure, the username kept
            // (Rule 2).
            await loginPage.fillPassword('definitely-not-the-password');
            await loginPage.submitButton.click();
            await expect(page.getByText(GENERIC_ERROR)).toBeVisible();
            await expect(loginPage.usernameInput).toHaveValue('editor.diana');
            expect(signInPosts).toHaveLength(1);

            // The correct password, "Keep me logged in" unticked first,
            // lands on the Dashboard (Rule 3).
            await loginPage.setRememberMe(false);
            await expect(loginPage.rememberMeCheckbox).not.toBeChecked();
            await loginPage.fillPassword(getPassword('editor.diana'));
            await loginPage.submitButton.click();
            await page.waitForURL(/\/dashboard\/editorial/, {waitUntil: 'commit', timeout: 15_000});
            await expect(userMenu.root).toBeVisible();

            // The Login page while signed in: the Dashboard instead of the
            // form (Rule 1).
            await loginPage.gotoContext(JOURNAL);
            await page.waitForURL(/\/dashboard\/editorial/, {waitUntil: 'commit', timeout: 15_000});
            await expect(userMenu.root).toBeVisible();
            await expect(loginPage.form).toHaveCount(0);

            // A browser restart: a fresh context carrying only the cookies
            // that hold an expiry date opens the Dashboard still signed in,
            // the box having been unticked (Rule 5).
            const restarted = await restartedContext(browser, baseURL, context);
            try {
                expect(restarted.carried.length, 'an expiry-dated session cookie carried over').toBeGreaterThan(0);
                const restartedPage = await restarted.context.newPage();
                await restartedPage.goto(EDITORIAL);
                await expect(new UserMenu(restartedPage).root).toBeVisible();
                await expect(new UserMenu(restartedPage).button).toContainText('editor.diana');
                await expect(restartedPage.locator('form#login')).toHaveCount(0);
            } finally {
                await restarted.context.close();
            }

            // The last-login date: the Journal Manager, on a users-management
            // screen, reads the Editor's account (Side effects). Users &
            // Roles is the users-management screen a Journal Manager has;
            // its "Current Users" table shows Name, Email, Roles, Start Date
            // and Affiliation, and no last-login column, so the Editor's
            // row is read under the six column headers, none of them a
            // last-login date (A9 ❓ asks whether one should be).
            const managerContext = await asUser('manager.maya');
            const managerPage = await managerContext.newPage();
            const usersRoles = new UsersRolesPage(managerPage, JOURNAL);
            await usersRoles.goto();
            const usersMenu = new UsersRolesMenu(managerPage);
            await usersMenu.search('Diana');
            const editorRow = usersRoles.userRow('editor.diana@mail.test');
            await expect(editorRow).toBeVisible();
            await expect(editorRow).toContainText('Diana Editor');
            await expect(editorRow).toContainText('Journal editor');
            await expect(usersRoles.usersTable.getByRole('columnheader')).toHaveText([
                'Name',
                'Email',
                'Roles',
                'Start Date',
                'Affiliation',
                'More Actions',
            ]);

            // The site-level Login page: sign out, open the site's own
            // homepage and press "Login" at its top right: the same form;
            // signing in lands on the site home page, not the Dashboard
            // (Rules 1, 3).
            await page.goto(EDITORIAL);
            await userMenu.logout();
            await loginPage.expectForm();
            await loginPage.openFromSiteHome();
            await loginPage.signIn('editor.diana', getPassword('editor.diana'));
            await page.waitForURL(/\/index\/en\/index$/, {waitUntil: 'commit', timeout: 15_000});
            await expect(page.getByText(SEEDED_JOURNAL_NAME).first()).toBeVisible();
            await expect(page.getByText(`Scratch context ${tag}`)).toBeVisible();
            expect(page.url()).not.toMatch(/\/dashboard/);

            // Control: sign out, open the journal's Login page and sign in
            // as the Reader: the journal home page, not the Dashboard
            // (Rule 3).
            await page.goto('/index.php/index/login/signOut');
            await loginPage.expectForm();
            await loginPage.gotoContext(JOURNAL);
            await loginPage.signIn('reader.rosa', getPassword('reader.rosa'));
            await page.waitForURL(/\/publicknowledge\/en\/index$/, {waitUntil: 'commit', timeout: 15_000});
            await expect(page.getByText('Current Issue').first()).toBeVisible();
            await expect(page.getByText('reader.rosa').first()).toBeVisible();
            expect(page.url()).not.toMatch(/\/dashboard/);
        } finally {
            await context.close();
        }
    });

    test('S2: sign out', async ({browser, baseURL}) => {
        // Fresh sessions (signing out would kill a cached one for other
        // tests): the same account in two browsers, and a Reader in a
        // third, signed in on the journal's Login page.
        const first = await freshLogin(browser, baseURL, 'editor.diana');
        const second = await freshLogin(browser, baseURL, 'editor.diana');
        const third = await freshLogin(browser, baseURL, 'reader.rosa', {contextPath: JOURNAL});
        try {
            const {page} = first;
            const userMenu = new UserMenu(page);
            await page.goto(EDITORIAL);
            await expect(userMenu.root).toBeVisible();

            // The user menu offers "Logout" (Rule 6).
            await userMenu.logout();

            // Back on the Login page, with the departed account's EMAIL
            // prefilled — the email even though sign-in used the username.
            const loginPage = new LoginPage(page);
            await loginPage.expectForm();
            await expect(loginPage.usernameInput).toHaveValue('editor.diana@mail.test');

            // The second browser: the Dashboard shows, the account still
            // signed in there (Rule 6).
            await second.page.goto(EDITORIAL);
            const secondMenu = new UserMenu(second.page);
            await expect(secondMenu.root).toBeVisible();
            await expect(secondMenu.button).toContainText('editor.diana');
            await expect(second.page.locator('form#login')).toHaveCount(0);

            // The public header's "Logout", a Reader: the third browser is
            // on the journal home page, the Reader's username at the top
            // right; its menu's "Logout" lands on the Login page, signed
            // out, the Reader's email prefilled: the same way as the
            // editorial menu's (Rule 6).
            const readerMenu = new SiteUserMenu(third.page);
            const readerLogin = new LoginPage(third.page);
            await third.page.waitForURL(/\/publicknowledge\/en\/index$/, {waitUntil: 'commit', timeout: 15_000});
            await expect(readerMenu.toggle('reader.rosa')).toBeVisible();
            await readerMenu.logout('reader.rosa');
            expect(new URL(third.page.url()).pathname).toMatch(/\/publicknowledge\/en\/login$/);
            await readerLogin.expectForm();
            await expect(readerLogin.usernameInput).toHaveValue('reader.rosa@mail.test');
            // Signed out: the same header now offers "Login" (the positive
            // control) and no longer the Reader's username.
            await expect(readerMenu.root.getByRole('link', {name: 'Login', exact: true})).toBeVisible();
            await expect(readerMenu.toggle('reader.rosa')).toHaveCount(0);

            // Control: in the first browser a dashboard address now shows
            // the Login page, not the dashboard.
            await page.goto(EDITORIAL);
            await loginPage.expectForm();
            await expect(userMenu.root).toHaveCount(0);
        } finally {
            await first.context.close();
            await second.context.close();
            await third.context.close();
        }
    });

    test('S3: a bookmarked private page waits for sign-in', async ({page, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: JOURNAL,
            submitter: 'author.alex',
            title: `Submission ${tag}`,
        });

        // Signed out, the workflow address shows the plain Login page (Rule 4).
        const workflowPath = `/index.php/${JOURNAL}/dashboard/editorial?workflowSubmissionId=${submissionId}`;
        await page.goto(workflowPath);
        const loginPage = new LoginPage(page);
        await loginPage.expectForm();
        // Control: nothing on the form names the submission being held.
        await expect(page.getByRole('main')).not.toContainText(`Submission ${tag}`);
        await expect(page.getByRole('main')).not.toContainText(String(submissionId));

        // Signing in continues straight to the held submission, not the
        // Dashboard.
        await loginPage.usernameInput.fill('editor.diana');
        await loginPage.fillPassword(getPassword('editor.diana'));
        await loginPage.submitButton.click();
        await page.waitForURL((url) => url.search.includes(`workflowSubmissionId=${submissionId}`), {
            waitUntil: 'commit',
            timeout: 15_000,
        });
        const workflow = new WorkflowPage(page, JOURNAL);
        await workflow.expectOpen();

        // The Dashboard address: "Logout" in the user menu, then the
        // journal's Dashboard address that ends at the word "dashboard"
        // (the monthly "Outstanding editorial tasks" email's link): the
        // Login page; signing in there lands on the Dashboard (Rule 4).
        // The user menu, absent while signed out, is read the same way
        // signed in (its positive control).
        const userMenu = new UserMenu(page);
        await expect(userMenu.button).toContainText('editor.diana');
        await userMenu.logout();
        await loginPage.expectForm();
        await page.goto(`/index.php/${JOURNAL}/dashboard`);
        await loginPage.expectForm();
        expect(new URL(page.url()).pathname).toMatch(/\/login$/);
        await expect(userMenu.root).toHaveCount(0);
        await loginPage.signIn('editor.diana', getPassword('editor.diana'));
        await page.waitForURL(/\/dashboard\/editorial/, {waitUntil: 'commit', timeout: 15_000});
        await expect(userMenu.button).toContainText('editor.diana');
        await expect(loginPage.form).toHaveCount(0);

        // The same address, other roles: each signs in on the Login page the
        // Dashboard address brings up, and lands where the role points: an
        // Author on My Submissions, a Reviewer on Review Assignments, a
        // Reader on the journal home page (Rule 4).
        const siteMenu = new SiteUserMenu(page);
        for (const [username, list] of [['author.alex', 'mySubmissions'], ['reviewer.julia', 'reviewAssignments']]) {
            await userMenu.logout();
            await loginPage.expectForm();
            await page.goto(`/index.php/${JOURNAL}/dashboard`);
            await loginPage.expectForm();
            await loginPage.signIn(username, getPassword(username));
            await landsOnDashboard(page, JOURNAL, list);
            await expect(userMenu.button).toContainText(username);
        }
        await userMenu.logout();
        await loginPage.expectForm();
        await page.goto(`/index.php/${JOURNAL}/dashboard`);
        await loginPage.expectForm();
        await loginPage.signIn('reader.rosa', getPassword('reader.rosa'));
        await page.waitForURL(/\/publicknowledge\/en\/index$/, {waitUntil: 'commit', timeout: 15_000});
        await expect(siteMenu.toggle('reader.rosa')).toBeVisible();
        await expect(userMenu.root).toHaveCount(0);

        // The address of a tab inside a settings page: signed out, the Login
        // page; the Journal Manager signs in and Settings › Website opens on
        // its first tab, not on "Setup" (Rule 4).
        await siteMenu.logout('reader.rosa');
        await loginPage.expectForm();
        await page.goto(`/index.php/${JOURNAL}/management/settings/website#setup/privacy`);
        await loginPage.expectForm();
        await loginPage.signIn('manager.maya', getPassword('manager.maya'));
        await page.waitForURL(/\/management\/settings\/website/, {waitUntil: 'commit', timeout: 15_000});
        await expect(page.getByRole('heading', {name: 'Website Settings', level: 1})).toBeVisible();
        const websiteTabs = page.getByRole('main').getByRole('tablist').first().getByRole('tab');
        await expect(websiteTabs).toHaveText([/^\s*Appearance\s*$/, /^\s*Setup\s*$/, /^\s*Plugins\s*$/]);
        await expect(websiteTabs.nth(0)).toHaveAttribute('aria-selected', 'true');
        await expect(websiteTabs.nth(1)).toHaveAttribute('aria-selected', 'false');

        // The address behind "Logout as" (`…/login/signOutAsUser`), typed
        // signed out after a "Logout": the Login page shows (Rule 15).
        await userMenu.logout();
        await loginPage.expectForm();
        await page.goto(`/index.php/${JOURNAL}/login/signOutAsUser`);
        await loginPage.expectForm();
        expect(new URL(page.url()).pathname).toMatch(/\/login$/);
        await expect(userMenu.root).toHaveCount(0);
    });

    test('S4: recover a forgotten password', {tag: '@smoke'}, async ({page, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const username = `au${tag}`;
        const email = `${username}@mail.test`;
        const reader = `rd${tag}`;
        const oldPassword = username + username;
        // The body's Recovered1 and Recovered2, tagged per run.
        const newPassword = `Recovered1${tag}`;
        const otherPassword = `Recovered2${tag}`;
        // A scratch journal with the throwaway Author and a Reader to be
        // "another account" for the hand-built Login As address (fn-s).
        const seeded = await ojsApi.createContext({
            tag,
            users: [
                {username, roles: ['author']},
                {username: reader, roles: ['reader']},
            ],
        });
        const readerId = seeded.users.find((user) => user.username === reader).id;

        // The second browser: the same account signed in before the reset
        // is saved; My Submissions opens there (the positive control of the
        // read after the reset).
        const second = await freshLogin(browser, baseURL, username, {contextPath: tag});
        try {
            const mySubmissions = `/index.php/${tag}/dashboard/mySubmissions`;
            await second.page.goto(mySubmissions);
            await expect(new UserMenu(second.page).root).toBeVisible();

            const loginPage = new LoginPage(page);
            const lost = new LostPasswordPage(page);

            // An address no account holds: the generic answer with a "Login"
            // link back (Rule 7).
            await loginPage.gotoContext(tag);
            await lost.openFromLogin();
            await lost.request(NOBODY);

            // The account's address: "Login", "Forgot your password?" again,
            // the same answer; the email arrives from the site's contact
            // address, and nothing for nobody@mail.test, read after it.
            await lost.loginLink.click();
            await loginPage.expectForm();
            const {link: resetLink, summary} = await requestResetLink(page, pkpMail, tag, email);
            expect(summary.From.Address).toBe('admin@mail.test');
            expect(await pkpMail.count({to: NOBODY})).toBe(0);

            // "Reset Password": the form opens, its browser tab reading
            // "Reset Password | {journal name}" (Fields), the journal being
            // the scratch one.
            await page.goto(resetLink);
            const reset = new ResetPasswordPage(page);
            await reset.expectForm();
            await expect(page).toHaveTitle(`Reset Password | Scratch context ${tag}`);

            // Leaving the form half filled: the browser's own question about
            // leaving; left, the Login page shows; the emailed link opens
            // the form again (Fields).
            await reset.leaveHalfFilled(newPassword, `/index.php/${tag}/login`);
            await loginPage.expectForm();
            await page.goto(resetLink);
            await reset.expectForm();

            // Passwords the form refuses: both boxes empty, in the browser,
            // nothing sent; a password under the minimum and two different
            // entries, by the site (Fields). The tab's name and the heading
            // after those two are A11's, not read here. Each of the two
            // reaches the site once, the positive control of "nothing sent".
            expect(await reset.saveEmpty()).toEqual([]);
            const resetPosts = [];
            const countReset = (request) => {
                if (request.method() === 'POST' && request.url().includes('/login/updateResetPassword')) {
                    resetPosts.push(request.url());
                }
            };
            page.on('request', countReset);
            await reset.save('Ab-12');
            await reset.expectRefused(TOO_SHORT);
            expect(resetPosts).toHaveLength(1);
            await reset.save(newPassword, otherPassword);
            await reset.expectRefused(NO_MATCH);
            expect(resetPosts).toHaveLength(2);
            page.off('request', countReset);

            // The new password saved: "Password has been updated
            // successfully…"; its "Login" link opens the Login page, so the
            // browser is still signed out (Rule 9).
            await reset.save(newPassword);
            await reset.expectUpdated();
            await reset.loginLink.click();
            await loginPage.expectForm();
            expect(new URL(page.url()).pathname).toContain(`/${tag}/`);

            // The second browser: My Submissions now shows the Login page;
            // that session ended when the new password was saved (Rule 9).
            await second.page.goto(mySubmissions);
            await expect(second.page.locator('form#login')).toBeVisible();
            await expect(new UserMenu(second.page).root).toHaveCount(0);

            // The new password: a real sign-in lands where an ordinary
            // sign-in would (Rule 3): the author's My Submissions.
            await loginPage.signIn(username, newPassword);
            await page.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit', timeout: 15_000});
            const userMenu = new UserMenu(page);
            await expect(userMenu.root).toBeVisible();
            await expect(userMenu.button).toContainText(username);

            // Login As by address, as an Author: the access-denied page, and
            // nothing of the refused screen (Rule 17): the session is still
            // the author's own, the Reader's name nowhere on the page.
            const refusal = new LoginAsRefusalPage(page);
            await refusal.gotoSignInAs(tag, readerId);
            await expect(refusal.accessDenied).toBeVisible();
            await expect(page.getByText(username).first()).toBeVisible();
            await expect(page.getByText(reader)).toHaveCount(0);
            await expect(userMenu.root).toHaveCount(0);

            // The same address, signed out: "Logout" in the user menu, then
            // the address again: the Login page instead (Rule 17).
            await page.goto(mySubmissions);
            await userMenu.logout();
            await refusal.gotoSignInAs(tag, readerId);
            await loginPage.expectForm();
            await expect(refusal.accessDenied).toHaveCount(0);

            // Control: on that Login page the old password now fails.
            await loginPage.submitCredentials(username, oldPassword);
            await expect(page.getByText(GENERIC_ERROR)).toBeVisible();
            await loginPage.expectForm();
        } finally {
            await second.context.close();
        }
    });

    test('S5: a stale or altered reset link is refused', async ({page, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const username = `au${tag}`;
        const email = `${username}@mail.test`;
        const newPassword = `Reset${tag}`;
        // The second Author, and the account the administrator merges it into.
        const gone = `gone${tag}`;
        const kept = `kept${tag}`;
        await ojsApi.createContext({
            tag,
            users: [
                {username, roles: ['author']},
                {username: gone, roles: ['author']},
                {username: kept, roles: ['author']},
            ],
        });

        const {link: resetLink} = await requestResetLink(page, pkpMail, tag, email);

        // The second Author's emailed link opens the form while the account
        // stands; then the Site Administrator merges the account into
        // another ("Merge User" in the "Settings wizard" › "Users" list), so
        // that its username no longer exists (Given).
        const lost = new LostPasswordPage(page);
        const {link: goneLink} = await requestResetLink(page, pkpMail, tag, `${gone}@mail.test`);
        await page.goto(goneLink);
        await new ResetPasswordPage(page).expectForm();
        const admin = await freshLogin(browser, baseURL, 'admin');
        try {
            const users = await openWizardUsers(admin.page, tag);
            await users.chooseAction(gone, 'Merge User');
            const merge = new MergeUserWindow(admin.page, {title: 'Merge User'});
            await merge.expectOpen();
            await merge.mergeInto(kept);
            expect((await merge.confirm()).ok()).toBe(true);
            await merge.expectClosed();
            await expect(users.row(gone)).toHaveCount(0);
            await expect(users.row(kept)).toHaveCount(1);
        } finally {
            await admin.context.close();
        }

        // Use the link once (the password changes), then sign in with the
        // new password (Rule 8's two early deaths).
        await page.goto(resetLink);
        const reset = new ResetPasswordPage(page);
        await reset.setPassword(newPassword);
        const loginPage = new LoginPage(page);
        await loginPage.gotoContext(tag);
        await loginPage.signIn(username, newPassword);
        await page.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit', timeout: 15_000});
        const userMenu = new UserMenu(page);
        await expect(userMenu.root).toBeVisible();

        // The link while signed in: the Author's home instead of the form
        // (Rule 1).
        await page.goto(resetLink);
        await page.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit', timeout: 15_000});
        await expect(userMenu.root).toBeVisible();
        await expect(reset.heading).toHaveCount(0);
        await expect(reset.passwordInput).toHaveCount(0);

        // The link after the change: "Logout", then the used link answers
        // the dead-link page with a "Reset Password" link back (Rule 10),
        // and no form to set a password on.
        await userMenu.logout();
        await page.goto(resetLink);
        await reset.expectDeadLink();
        await expect(reset.passwordInput).toHaveCount(0);

        // Pressed, the link opens the lost-password page, asking for
        // "Registered user's email" (Rule 10).
        await reset.deadLinkBack.click();
        await lost.expectForm();
        await expect(reset.deadLink).toHaveCount(0);

        // A mangled code answers the same.
        const mangled = new URL(resetLink);
        const confirm = mangled.searchParams.get('confirm') || '';
        mangled.searchParams.set('confirm', `deadbeef${confirm.slice(8)}`);
        await page.goto(mangled.toString());
        await reset.expectDeadLink();
        await expect(reset.passwordInput).toHaveCount(0);

        // A username that no longer exists: the lost-password page opens
        // directly, not the dead-link page the mangled code just showed
        // (Rule 10).
        await page.goto(goneLink);
        await lost.expectForm();
        await expect(reset.deadLink).toHaveCount(0);
        await expect(reset.passwordInput).toHaveCount(0);

        // Control: a fresh request's link opens the "Reset Password" form
        // (Rule 9); the refusal is the stale link's own.
        const fresh = await requestResetLink(page, pkpMail, tag, email, {nth: 2});
        expect(fresh.link).not.toBe(resetLink);
        await page.goto(fresh.link);
        await reset.expectForm();
        await expect(reset.deadLink).toHaveCount(0);
    });

    test('S6: forced password change at first sign-in', async ({page, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const editor = `edi${tag}`;
        const author = `au${tag}`;
        // The body's nova, orin and pell, Changed1 and Changed2, tagged per run.
        const nova = {givenName: 'Nova', familyName: 'Tester', username: `nova${tag}`, email: `nova${tag}@mail.test`};
        const orin = {givenName: 'Orin', familyName: 'Tester', username: `orin${tag}`, email: `orin${tag}@mail.test`};
        const pell = {
            givenName: 'Pell',
            familyName: 'Tester',
            username: `pell${tag}`,
            email: `pell${tag}@mail.test`,
            skipEmail: true,
        };
        const changed1 = `Changed1${tag}`;
        const changed2 = `Changed2${tag}`;
        // Scratch journal: the flagged accounts are throwaways (never flag
        // a roster account) and the registration emails land in throwaway
        // mailboxes. Beside the seeded journal it makes the site
        // multi-journal, which the site-level landing needs (Rule 3).
        await ojsApi.createContext({
            tag,
            users: [
                {username: editor, roles: ['editor']},
                {username: author, roles: ['author']},
            ],
        });
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: tag,
            submitter: author,
            title: `Submission ${tag}`,
            decisions: ['sendExternalReview'],
        });

        // "Create New Reviewer": the editor creates the three reviewers, one
        // after the other, through Add Reviewer → "Create New Reviewer"
        // (Rule 11a), the third with "Do not send email to Reviewer."
        // ticked; each is listed under Reviewers.
        const editorCtx = await freshLogin(browser, baseURL, editor);
        try {
            const workflow = new WorkflowPage(editorCtx.page, tag);
            await workflow.gotoEditorial(submissionId);
            const createWindow = new CreateReviewerWindow(editorCtx.page);
            for (const reviewer of [nova, orin, pell]) {
                await createWindow.create(reviewer);
                await waitForJQueryIdle(editorCtx.page);
                await expect(
                    workflow.panelRow('Reviewers', `${reviewer.givenName} ${reviewer.familyName}`)
                ).toBeVisible({timeout: 30_000});
            }
        } finally {
            await editorCtx.context.close();
        }

        // The registration email: nova's and orin's each deliver a username
        // and a generated password; none arrives for pell (Rule 11a), read
        // here after the other two and once more at the test's end.
        const journalName = `Scratch context ${tag}`;
        const novaMail = await emailedCredentials(pkpMail, nova.email, journalName);
        expect(novaMail.username).toBe(nova.username);
        const orinMail = await emailedCredentials(pkpMail, orin.email, journalName);
        expect(orinMail.username).toBe(orin.username);
        expect(orinMail.password, 'each reviewer gets a password of their own').not.toBe(novaMail.password);
        expect(await pkpMail.count({to: pell.email})).toBe(0);

        // Signing in with them: on the journal's Login page nova's sign-in
        // diverts to "Change Password" instead of landing anywhere; the
        // username arrives prefilled and no signed-in screen shows.
        const loginPage = new LoginPage(page);
        const change = new ChangePasswordPage(page);
        const userMenu = new UserMenu(page);
        await loginPage.gotoContext(tag);
        await loginPage.submitCredentials(novaMail.username, novaMail.password);
        await change.expectForm(nova.username);
        expect(new URL(page.url()).pathname).toContain(`/${tag}/`);
        await expect(userMenu.root).toHaveCount(0);

        // "Change Password": the emailed password as the current one,
        // Changed1 twice, "OK": signed in, on the Dashboard's "Action
        // Required by me" view, the landing a reviewer's role earns
        // (Rules 3, 11), holding the one review request.
        await change.change(novaMail.password, changed1);
        await page.waitForURL(
            (url) =>
                url.pathname.includes(`/${tag}/`) &&
                url.pathname.endsWith('/dashboard/reviewAssignments') &&
                url.searchParams.get('currentViewId') === 'reviewer-action-required',
            {waitUntil: 'commit', timeout: 15_000}
        );
        const reviewerDashboard = new ReviewerAssignmentsPage(page, tag);
        await expect(reviewerDashboard.heading()).toHaveText(/^\s*Action Required by me \(1\)\s*$/, {
            timeout: 30_000,
        });
        await expect(userMenu.root).toBeVisible();
        await expect(userMenu.button).toContainText(nova.username);
        await expect(change.form).toHaveCount(0);

        // The site-level Login page, the second reviewer: "Logout", the
        // site's own homepage, "Login" at its top right; orin's emailed
        // username and password: "Change Password" appears there too,
        // outside any journal.
        await userMenu.logout();
        await loginPage.expectForm();
        await loginPage.openFromSiteHome();
        await loginPage.submitCredentials(orinMail.username, orinMail.password);
        await change.expectForm(orin.username);
        expect(new URL(page.url()).pathname).toMatch(/\/index\.php\/index\//);
        await expect(userMenu.root).toHaveCount(0);

        // The emailed password, Changed2 twice, "OK": signed in, on the
        // site home page, not the Dashboard (Rule 11): the page lists the
        // site's journals and carries the reader-facing user menu.
        const siteMenu = new SiteUserMenu(page);
        await change.change(orinMail.password, changed2);
        await page.waitForURL(/\/index\/en\/index$/, {waitUntil: 'commit', timeout: 15_000});
        await expect(page.getByRole('heading', {name: 'Journals', exact: true})).toBeVisible();
        await expect(page.getByText(SEEDED_JOURNAL_NAME).first()).toBeVisible();
        await expect(page.getByText(`Scratch context ${tag}`)).toBeVisible();
        await expect(siteMenu.toggle(orin.username)).toBeVisible();
        await expect(change.form).toHaveCount(0);
        await expect(userMenu.root).toHaveCount(0);
        expect(page.url()).not.toMatch(/\/dashboard/);

        // Control: "Logout" in the user menu, and on the journal's Login
        // page nova with Changed1: the sign-in is normal: the Dashboard,
        // no "Change Password" form.
        await siteMenu.logout(orin.username);
        await loginPage.expectForm();
        await loginPage.gotoContext(tag);
        await loginPage.signIn(nova.username, changed1);
        await page.waitForURL(
            (url) => url.pathname.includes(`/${tag}/`) && url.pathname.includes('/dashboard/'),
            {waitUntil: 'commit', timeout: 15_000}
        );
        await expect(reviewerDashboard.heading()).toHaveText(/^\s*Action Required by me \(1\)\s*$/, {
            timeout: 30_000,
        });
        await expect(userMenu.root).toBeVisible();
        await expect(userMenu.button).toContainText(nova.username);
        await expect(change.heading).toHaveCount(0);
        await expect(change.form).toHaveCount(0);
        expect(await pkpMail.count({to: pell.email})).toBe(0);
    });

    test('S7: administrator impersonates a user and returns', {tag: '@smoke'}, async ({browser, baseURL}) => {
        test.slow();
        // Fresh admin session: signInAs migrates the session, which would
        // destroy the cached admin storage state for parallel tests. The
        // Author is author.bea, whose initials ("BA") differ from the
        // administrator's ("AA"), so the top bar's two badges are told
        // apart by what they print (author.alex prints "AA" too).
        const {context, page} = await freshLogin(browser, baseURL, 'admin');
        try {
            const userMenu = new UserMenu(page);
            const usersRoles = new UsersRolesPage(page, JOURNAL);
            const usersMenu = new UsersRolesMenu(page);
            const dialog = new LoginAsDialog(page);

            // The user menu before impersonating offers "Logout"; the link
            // behind it is copied now, because the menu no longer offers it
            // while impersonating (Rule 15).
            await page.goto(EDITORIAL);
            const signOutAddress = await userMenu.captureLogoutHref();
            expect(signOutAddress).toMatch(/\/login\/signOut$/);
            // The administrator's own session, read now as the reference
            // for the impersonation's top bar and menu: one initials
            // badge, and the entries "Edit Profile", "Logout".
            const ownBadge = await userMenu.expectOwnBadge(ADMIN);
            await userMenu.expectOwnEntries();

            // The administrator's own row offers no "Login As" (Rule 14);
            // its menu does open ("Edit" is the positive control).
            await usersRoles.goto();
            await usersMenu.search('admin');
            const adminRow = usersRoles.userRow('admin@mail.test');
            await expect(adminRow).toBeVisible();
            await usersMenu.open(adminRow);
            await expect(usersMenu.menuItem('Edit')).toBeVisible();
            await expect(usersMenu.menuItem('Login As')).toHaveCount(0);
            await usersMenu.close();

            // "Login As" on an Author's row: the confirmation dialog warns
            // about attribution, with OK and Cancel (Rule 12).
            await usersMenu.search('Bea');
            const row = usersRoles.userRow('author.bea@mail.test');
            await expect(row).toBeVisible();
            await usersRoles.rowAction(row, 'Login As');
            await dialog.expectOpen();

            // Cancel: the dialog closes and the session is still the
            // administrator's own; no "You are currently logged in as" line
            // (Rule 13).
            await dialog.cancel();
            await expect(usersRoles.pageHeading).toBeVisible();
            await userMenu.expectOwnSession();

            // OK: the browser is now the Author's session: their My
            // Submissions. The top bar shows the administrator's initials,
            // muted, with the Author's overlaid in a warning color. The
            // menu reads "You are currently logged in as author.bea" with
            // a "Logout as author.bea" link, shows the same link a second
            // time after "Edit Profile", where "Logout" stood (Rule 13),
            // and offers no plain Logout (Rule 6).
            await usersRoles.rowAction(row, 'Login As');
            await dialog.expectOpen();
            const loginAsAddress = await dialog.ok();
            expect(loginAsAddress).toMatch(/\/login\/signInAsUser\/\d+$/);
            await page.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit', timeout: 30_000});
            await expect(userMenu.root).toBeVisible();
            await userMenu.expectImpersonationBadges(ADMIN, BEA, ownBadge);
            await userMenu.expectImpersonating('author.bea');
            await userMenu.expectLogoutAsTwice('author.bea');

            // "Logout as author.bea" restores the administrator, no password
            // asked (Rule 15): their own Dashboard, no Login form, one badge
            // again in its own-session colors, "Logout" back in its place.
            await userMenu.logoutAs('author.bea');
            await landsOnDashboard(page, JOURNAL);
            await expect(userMenu.root).toBeVisible();
            await expect(page.locator('form#login')).toHaveCount(0);
            await expect(userMenu.button).not.toContainText('author.bea');
            expect(await userMenu.expectOwnBadge(ADMIN)).toEqual(ownBadge);
            await userMenu.expectOwnSession();
            await userMenu.expectOwnEntries();

            // "Logout as" from the profile: the Author again, "Edit Profile"
            // in the user menu, then "Logout as author.bea" there: the
            // administrator's own Dashboard (Rule 15).
            await usersRoles.goto();
            await usersMenu.search('Bea');
            await usersRoles.rowAction(row, 'Login As');
            await dialog.expectOpen();
            await dialog.ok();
            await landsOnDashboard(page, JOURNAL, 'mySubmissions');
            await userMenu.editProfile();
            const profile = new ProfilePage(page, JOURNAL);
            await profile.expectOpen('identity');
            await expect(profile.usernameText()).toContainText('author.bea');
            await userMenu.logoutAs('author.bea');
            await landsOnDashboard(page, JOURNAL);
            await expect(userMenu.button).toContainText('admin');
            await userMenu.expectOwnSession();

            // A Reader, on the public pages: "Login As" lands on the journal
            // home page (Rule 3); its header shows only the Reader's
            // username, the menu under it "Dashboard", "View Profile" and
            // "Logout as reader.rosa", with no "You are currently logged in
            // as" (Rule 13a). "Logout as reader.rosa" opens the
            // administrator's own Dashboard (Rule 15).
            const siteMenu = new SiteUserMenu(page);
            await usersRoles.goto();
            await usersMenu.search('Rosa');
            await usersRoles.rowAction(usersRoles.userRow('reader.rosa@mail.test'), 'Login As');
            await dialog.expectOpen();
            await dialog.ok();
            await page.waitForURL(/\/publicknowledge\/(en\/)?index$/, {waitUntil: 'commit', timeout: 30_000});
            await siteMenu.expectWearing('reader.rosa', 'admin');
            await expect(userMenu.root).toHaveCount(0);
            await siteMenu.logoutAs('reader.rosa');
            await landsOnDashboard(page, JOURNAL);
            await expect(userMenu.button).toContainText('admin');
            await userMenu.expectOwnSession();

            // Control: impersonate the Author again the same way and type
            // the copied sign-out address instead: the Login page, the
            // browser signed out of both identities; Users & Roles then
            // shows the Login page too (Rules 4, 15).
            await usersRoles.goto();
            await usersMenu.search('Bea');
            await usersRoles.rowAction(row, 'Login As');
            await dialog.expectOpen();
            await dialog.ok();
            await page.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit', timeout: 30_000});
            await expect(userMenu.button).toContainText('author.bea');
            await page.goto(signOutAddress);
            const loginPage = new LoginPage(page);
            await loginPage.expectForm();
            await expect(userMenu.root).toHaveCount(0);
            await page.goto(`/index.php/${JOURNAL}/management/settings/access`);
            await loginPage.expectForm();
            await expect(usersRoles.pageHeading).toHaveCount(0);
        } finally {
            await context.close();
        }
    });

    test('S8: editor impersonates a participant from the Participants panel', async ({browser, baseURL, ojsApi}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s8', testInfo);
        // A seeded ART submission auto-assigns the section's editors (Diana,
        // Ana, Omar) as participants; the accepted reviewer feeds the
        // Reviewers-table offering check.
        const {submissionId} = await ojsApi.createSubmission({
            tag,
            context: JOURNAL,
            submitter: 'author.alex',
            title: `Submission ${tag}`,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: 'reviewer.julia', status: 'accepted'}]}],
        });
        // The out-of-reach account for the Journal Manager's case: a
        // throwaway holding a role only on a scratch journal (fn-s).
        const scratch = await ojsApi.createContext({
            tag,
            users: [{username: `rd${tag}`, roles: ['reader']}],
        });
        const outOfReachId = scratch.users.find((user) => user.username === `rd${tag}`).id;

        // Fresh editor session (impersonation migrates it).
        const {context, page} = await freshLogin(browser, baseURL, 'editor.diana');
        try {
            const workflow = new WorkflowPage(page, JOURNAL);
            const userMenu = new UserMenu(page);
            const dialog = new LoginAsDialog(page);
            await workflow.gotoEditorial(submissionId);
            const participants = page.locator('[data-cy="participant-manager"]');

            // The Editor's own row offers no Login As (Rule 14), while
            // another participant's row does (positive control). Each menu
            // is toggled closed again — the headlessui items render inline
            // and would otherwise satisfy later menuitem lookups.
            await workflow.participantMoreActions('Diana Editor').first().click();
            await expect(participants.getByRole('menuitem').first()).toBeVisible();
            await expect(participants.getByRole('menuitem', {name: 'Login As'})).toHaveCount(0);
            await workflow.participantMoreActions('Diana Editor').first().click();
            await expect(participants.getByRole('menuitem')).toHaveCount(0);

            // The Reviewers table offers the same row action (scenario 8's
            // OJS leg — offering asserted, not driven).
            const juliaMenuButton = workflow
                .panelRow('Reviewers', 'Julia Reviewer')
                .getByRole('button', {name: /More Actions/});
            await juliaMenuButton.click();
            await expect(page.getByRole('menuitem', {name: 'Login As'})).toBeVisible();
            await juliaMenuButton.click();
            await expect(page.getByRole('menuitem', {name: 'Login As'})).toHaveCount(0);

            // Impersonate the Section Editor participant.
            await workflow.participantMoreActions('Ana Section Editor').first().click();
            await participants.getByRole('menuitem', {name: 'Login As'}).click();
            await dialog.expectOpen();
            await dialog.ok();
            await page.waitForURL(
                (url) =>
                    url.pathname.includes('/dashboard/editorial') &&
                    url.search.includes(`workflowSubmissionId=${submissionId}`),
                {waitUntil: 'commit', timeout: 30_000}
            );

            // Same submission, as that participant; the Participants panel
            // now opens with "Logout as {participant}" (Rule 13).
            await workflow.expectOpen();
            const logoutAsAna = page.getByRole('button', {name: 'Logout as Ana Section Editor'});
            await expect(logoutAsAna).toBeVisible();

            // Pressing it returns to the editor's view of the same submission
            // (Rule 15).
            await logoutAsAna.click();
            await page.waitForURL(
                (url) => url.search.includes(`workflowSubmissionId=${submissionId}`),
                {waitUntil: 'commit', timeout: 30_000}
            );
            await workflow.expectOpen();
            await expect(
                page.getByRole('button', {name: 'Logout as Ana Section Editor'})
            ).toHaveCount(0);
            await userMenu.expectOwnSession();

            // Impersonating the Author instead lands on the author's own My
            // Submissions view, which shows no Participants panel — the way
            // back is the user menu's "Logout as author.alex" entry; chosen,
            // the Editor is back in their own session, on the same
            // submission, with no password asked (Rule 15).
            await workflow.participantMoreActions('Alex Author').first().click();
            await participants.getByRole('menuitem', {name: 'Login As'}).click();
            await dialog.expectOpen();
            await dialog.ok();
            await page.waitForURL(
                (url) =>
                    url.pathname.includes('/dashboard/mySubmissions') &&
                    url.search.includes(`workflowSubmissionId=${submissionId}`),
                {waitUntil: 'commit', timeout: 30_000}
            );
            await workflow.expectOpen();
            await expect(page.locator('[data-cy="participant-manager"]')).toHaveCount(0);
            await userMenu.expectImpersonating('author.alex');

            await userMenu.logoutAs('author.alex', {entry: true});
            await page.waitForURL(
                (url) =>
                    url.pathname.includes('/dashboard/editorial') &&
                    url.search.includes(`workflowSubmissionId=${submissionId}`),
                {waitUntil: 'commit', timeout: 30_000}
            );
            await expect(page.locator('form#login')).toHaveCount(0);
            await workflow.expectOpen();
            await expect(participants).toBeVisible();
            await expect(userMenu.button).toContainText('editor.diana');
            await expect(userMenu.button).not.toContainText('author.alex');
            await userMenu.expectOwnSession();
        } finally {
            await context.close();
        }

        // Journal Manager, a hand-built address to an out-of-reach user
        // (Rule 14b): the journal's Login As address with the scratch
        // journal's account's number.
        const manager = await freshLogin(browser, baseURL, 'manager.maya');
        try {
            const managerPage = manager.page;
            const userMenu = new UserMenu(managerPage);
            const usersRoles = new UsersRolesPage(managerPage, JOURNAL);
            const usersMenu = new UsersRolesMenu(managerPage);
            const refusal = new LoginAsRefusalPage(managerPage);
            await refusal.gotoSignInAs(JOURNAL, outOfReachId);
            await expect(refusal.outOfReach).toBeVisible();
            for (const cause of refusal.causes) {
                await expect(cause).toBeVisible();
            }
            await expect(refusal.usersListLink).toBeVisible();
            await expect(userMenu.root).toHaveCount(0);

            // Control: "Edit" on the Author's row, the number its address
            // ends in, and the same address with that number: it impersonates
            // the Author, and "Logout as" returns the Journal Manager
            // (Rules 14, 15); the refusal is the out-of-reach account's alone.
            await usersRoles.goto();
            await usersMenu.search('Alex');
            const authorId = await usersRoles.editAddressNumber(usersRoles.userRow('author.alex@mail.test'));
            expect(authorId).not.toBe(outOfReachId);
            await refusal.gotoSignInAs(JOURNAL, authorId);
            await landsOnDashboard(managerPage, JOURNAL, 'mySubmissions');
            await expect(refusal.outOfReach).toHaveCount(0);
            await userMenu.expectImpersonating('author.alex');
            await userMenu.logoutAs('author.alex');
            await landsOnDashboard(managerPage, JOURNAL);
            await expect(userMenu.button).toContainText('manager.maya');
            await userMenu.expectOwnSession();
        } finally {
            await manager.context.close();
        }
    });

    test('S9: a disabled account is refused at sign-in', async ({browser, baseURL, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const disabled = `dis${tag}`;
        const other = `au${tag}`;
        const manager = `mg${tag}`;
        const ended = `past${tag}`;
        // A scratch journal beside the seeded one (the site is multi-journal,
        // Rule 3) with two throwaway Authors, the first disabled with no
        // reason recorded (fn-s: `disabled: true` as "Disable User" with the
        // reason box left empty), its Journal Manager, and an account whose
        // only role there has ended.
        await ojsApi.createContext({
            tag,
            users: [
                {username: disabled, roles: ['author'], disabled: true},
                {username: other, roles: ['author']},
                {username: manager, roles: ['manager']},
                {username: ended, roles: [], pastRoles: [{role: 'author'}]},
            ],
        });
        const journalName = `Scratch context ${tag}`;

        // One browser, signed out, for every sign-in and sign-out below; the
        // Journal Manager signed in in a second.
        const jm = await freshLogin(browser, baseURL, manager, {contextPath: tag});
        const context = await anonContext(browser, baseURL);
        try {
            const page = await context.newPage();
            const loginPage = new LoginPage(page);
            const refusal = new LoginRefusal(page);
            const userMenu = new UserMenu(page);
            const siteMenu = new SiteUserMenu(page);
            // Every page the browser commits to, to read that a sign-in
            // lands "at once": no Login page between the press and the
            // landing.
            const committed = [];
            page.on('framenavigated', (frame) => {
                if (frame === page.mainFrame()) {
                    committed.push(new URL(frame.url()).pathname);
                }
            });
            const committedSince = (mark) => committed.slice(mark);

            await loginPage.gotoContext(tag);
            await loginPage.expectForm();

            // The disabled Author's correct password: the disabled sentence,
            // not the generic failure; still on the Login page, signed out
            // (Rule 2).
            await loginPage.submitCredentials(disabled, disabled + disabled);
            await refusal.expectDisabled(disabled);
            expect(new URL(page.url()).pathname).toContain(`/${tag}/`);

            // The other Author, next, in the same browser: lands at once on
            // My Submissions, not back on the Login page (Rules 2, 3).
            let mark = committed.length;
            await loginPage.submitCredentials(other, other + other);
            await page.waitForURL(
                (url) => url.pathname.includes(`/${tag}/`) && url.pathname.endsWith('/dashboard/mySubmissions'),
                {waitUntil: 'commit', timeout: 15_000}
            );
            await expect(userMenu.root).toBeVisible();
            await expect(userMenu.button).toContainText(other);
            await expect(loginPage.form).toHaveCount(0);
            expect(committedSince(mark).filter((path) => /\/login(\/|$)/.test(path))).toEqual([]);
            expect(committedSince(mark).length, 'the landing is a committed page').toBeGreaterThan(0);

            // The site-level Login page: "Logout" in the top-right user menu,
            // then the site's own homepage and "Login" at its top right; the
            // disabled Author's correct password: the same sentence (Rule 2).
            await userMenu.logout();
            await loginPage.expectForm();
            await loginPage.openFromSiteHome();
            await loginPage.submitCredentials(disabled, disabled + disabled);
            await refusal.expectDisabled(disabled);
            expect(new URL(page.url()).pathname).toMatch(/\/index\.php\/index\//);

            // Then the other Author: lands at once on the site home page,
            // not back on the Login page and not on My Submissions (Rules 2,
            // 3): the page lists the site's journals and carries the
            // reader-facing user menu with the Author's name.
            mark = committed.length;
            await loginPage.submitCredentials(other, other + other);
            await page.waitForURL(/\/index\.php\/index\/en\/index$/, {waitUntil: 'commit', timeout: 15_000});
            await expect(page.getByRole('heading', {name: 'Journals', exact: true})).toBeVisible();
            await expect(page.getByText(SEEDED_JOURNAL_NAME).first()).toBeVisible();
            await expect(page.getByText(journalName)).toBeVisible();
            await expect(siteMenu.toggle(other)).toBeVisible();
            await expect(loginPage.form).toHaveCount(0);
            expect(committedSince(mark).filter((path) => /\/login(\/|$)|\/dashboard/.test(path))).toEqual([]);
            expect(committedSince(mark).length, 'the landing is a committed page').toBeGreaterThan(0);

            // "Login As" on the disabled Author's row: the Journal Manager,
            // in the second browser, gets the Author's session on their My
            // Submissions, though the account cannot sign in itself
            // (Rule 14); "Logout as" opens the manager's own Dashboard
            // (Rule 15).
            const jmMenu = new UserMenu(jm.page);
            const jmSiteMenu = new SiteUserMenu(jm.page);
            const usersRoles = new UsersRolesPage(jm.page, tag);
            const dialog = new LoginAsDialog(jm.page);
            await usersRoles.goto();
            await usersRoles.rowAction(usersRoles.userRow(`${disabled}@mail.test`), 'Login As');
            await dialog.expectOpen();
            await dialog.ok();
            await landsOnDashboard(jm.page, tag, 'mySubmissions');
            await jmMenu.expectImpersonating(disabled);
            await jmMenu.logoutAs(disabled);
            await landsOnDashboard(jm.page, tag);
            await expect(jmMenu.button).toContainText(manager);
            await jmMenu.expectOwnSession();

            // "Login As" on an account with no current role: the journal
            // home page opens, its header showing only that account's
            // username (Rules 3, 13a, 14); "Logout as" in the menu under it
            // opens the manager's own Dashboard (Rule 15).
            await usersRoles.goto();
            await usersRoles.rowAction(usersRoles.userRow(`${ended}@mail.test`), 'Login As');
            await dialog.expectOpen();
            await dialog.ok();
            await jm.page.waitForURL((url) => /\/(en\/)?index$/.test(url.pathname) && url.pathname.includes(`/${tag}/`), {
                waitUntil: 'commit',
                timeout: 30_000,
            });
            await jmSiteMenu.expectWearing(ended, manager);
            await expect(jmMenu.root).toHaveCount(0);
            await jmSiteMenu.logoutAs(ended);
            await landsOnDashboard(jm.page, tag);
            await expect(jmMenu.button).toContainText(manager);
            await jmMenu.expectOwnSession();

            // Control: "Logout" in the user menu, the journal's Login page,
            // the disabled Author with not-the-password: the generic
            // failure, not the disabled sentence, which the correct password
            // alone earns (Rule 2).
            await siteMenu.logout(other);
            await loginPage.expectForm();
            await loginPage.gotoContext(tag);
            await loginPage.expectForm();
            await loginPage.submitCredentials(disabled, 'definitely-not-the-password');
            await refusal.expectGeneric(disabled);
            await expect(page.getByText(GENERIC_ERROR)).toBeVisible();
        } finally {
            await context.close();
            await jm.context.close();
        }
    });

    test('S10: Administration opens with no second password', async ({browser, baseURL, ojsApi, asUser}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        // A scratch journal hosted beside the seeded one (Given).
        await ojsApi.createContext({tag});

        // A fresh administrator session, signed in on the seeded journal
        // (the control signs it out).
        const {context, page} = await freshLogin(browser, baseURL, 'admin', {contextPath: JOURNAL});
        try {
            const loginPage = new LoginPage(page);
            const userMenu = new UserMenu(page);
            const administration = new AdministrationPage(page);
            const passwordBoxes = page.locator('input[type="password"]');
            await landsOnDashboard(page, JOURNAL);
            await administration.goto();
            const adminAddress = page.url();
            await expect(passwordBoxes).toHaveCount(0);

            // "Hosted Journals": the list opens at once, no password asked,
            // holding the seeded journal and the scratch journal (Rule 16).
            const hosted = new HostedJournalsPage(page, HOSTED);
            await hosted.gotoFromAdministration();
            await expect(hosted.row(JOURNAL)).toHaveCount(1);
            await expect(hosted.row(tag)).toHaveCount(1);
            expect(new URL(page.url()).pathname).toMatch(/\/index\/en\/admin\/contexts$/);
            await expect(passwordBoxes).toHaveCount(0);

            // "Site Settings" › "Site Setup" › "Settings": the form opens, no
            // password asked, with "Minimum password length (characters)"
            // on it (Rule 16).
            const siteSettings = new SiteSettingsPage(page);
            await siteSettings.gotoFromAdministration();
            const settingsForm = await siteSettings.settings();
            await expect(settingsForm.minPasswordLength).toBeVisible();
            await expect(passwordBoxes).toHaveCount(0);

            // Administration under a journal's address: "Access denied.", to
            // the Site Administrator too (Rule 16).
            const refusal = new LoginAsRefusalPage(page);
            await page.goto(`/index.php/${JOURNAL}/admin`);
            await expect(refusal.accessDeniedUnderJournal).toBeVisible();
            await expect(administration.panels).toHaveCount(0);

            // A Journal Manager, in the second browser, at the copied
            // address: the access-denied page (Rules 16, 17).
            const managerContext = await asUser('manager.maya');
            const managerPage = await managerContext.newPage();
            await managerPage.goto(adminAddress);
            await expect(new LoginAsRefusalPage(managerPage).accessDenied).toBeVisible();
            await expect(new SiteUserMenu(managerPage).toggle('manager.maya')).toBeVisible();
            await expect(new AdministrationPage(managerPage).panels).toHaveCount(0);

            // Control: the seeded journal's Dashboard, "Logout", the copied
            // address: the Login page, where the password is asked; signed
            // in, Administration opens with no password asked again
            // (Rules 4, 16).
            await page.goto(EDITORIAL);
            await userMenu.logout();
            await loginPage.expectForm();
            await page.goto(adminAddress);
            await loginPage.expectForm();
            await expect(passwordBoxes).toHaveCount(1);
            await expect(administration.panels).toHaveCount(0);
            await loginPage.signIn('admin', getPassword('admin'));
            await administration.expectOpen();
            expect(page.url()).toBe(adminAddress);
            await expect(passwordBoxes).toHaveCount(0);
        } finally {
            await context.close();
        }
    });

    test('S11: back after the session ended, kept signed in by "Keep me logged in"', async ({browser, baseURL, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s11', testInfo);
        const manager = `mg${tag}`;
        const author = `au${tag}`;
        // A scratch journal's throwaway Journal Manager and Author (fn-s:
        // a remembered sign-in and its ending are the account's own, never
        // a roster account's).
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, roles: ['author']},
            ],
        });
        const dashboard = `/index.php/${tag}/dashboard/editorial`;

        // The Journal Manager signed in on the scratch journal's Login page
        // with "Keep me logged in" ticked in one browser and unticked in a
        // second (the first sign-in goes first: it re-saves the seeded
        // password, which would end a session opened before it; seed-facts).
        const ticked = await freshLogin(browser, baseURL, manager, {contextPath: tag, remember: true});
        const unticked = await freshLogin(browser, baseURL, manager, {contextPath: tag, remember: false});
        try {
            const {page} = ticked;
            const userMenu = new UserMenu(page);
            const loginPage = new LoginPage(page);
            await page.waitForURL(/\/dashboard\/editorial/, {waitUntil: 'commit', timeout: 15_000});
            await expect(userMenu.button).toContainText(manager);
            await unticked.page.waitForURL(/\/dashboard\/editorial/, {waitUntil: 'commit', timeout: 15_000});
            await expect(new UserMenu(unticked.page).button).toContainText(manager);

            // In both browsers the session ends as the idle limit ends it
            // (Rule 5): the session cookie removed, the "Keep me logged in"
            // one kept (fn-s). Only the ticked sign-in holds one.
            const tickedEnd = await loginPage.endSession();
            expect(tickedEnd.session, 'the ticked browser had a session to end').toBeTruthy();
            expect(tickedEnd.remember, 'the ticked sign-in keeps its "Keep me logged in" cookie').toBeTruthy();
            const untickedEnd = await new LoginPage(unticked.page).endSession();
            expect(untickedEnd.session, 'the unticked browser had a session to end').toBeTruthy();

            // The Dashboard, the session ended: it opens, not the Login page
            // (Rule 5a).
            await page.goto(dashboard);
            await expect(userMenu.button).toContainText(manager);
            await expect(loginPage.form).toHaveCount(0);
            expect(new URL(page.url()).pathname).toMatch(/\/dashboard\/editorial$/);

            // "Edit Profile" in the top-right user menu: the profile opens.
            await userMenu.open();
            await userMenu.root.getByRole('link', {name: 'Edit Profile'}).click();
            await page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 15_000});
            const profile = new ProfilePage(page, tag);
            await profile.expectOpen('identity');
            await expect(profile.usernameText()).toContainText(manager);
            await expect(loginPage.form).toHaveCount(0);

            // Settings › Users & Roles opens too (Rule 5a).
            const usersRoles = new UsersRolesPage(page, tag);
            await usersRoles.goto();
            await expect(usersRoles.userRow(`${author}@mail.test`)).toBeVisible();
            await expect(loginPage.form).toHaveCount(0);

            // The journal's public header shows the Journal Manager's
            // username, not "Register" and "Login" (Rule 5a); the username
            // link is the positive control of the two absences, read in the
            // same header.
            const siteMenu = new SiteUserMenu(page);
            await page.goto(`/index.php/${tag}`);
            await expect(siteMenu.toggle(manager)).toBeVisible();
            await expect(siteMenu.root.getByRole('link', {name: 'Register', exact: true})).toHaveCount(0);
            await expect(siteMenu.root.getByRole('link', {name: 'Login', exact: true})).toHaveCount(0);

            // The Login page's address: the Dashboard shows instead of the
            // form (Rule 1).
            await loginPage.gotoContext(tag);
            await page.waitForURL(/\/dashboard\/editorial/, {waitUntil: 'commit', timeout: 15_000});
            await expect(userMenu.button).toContainText(manager);
            await expect(loginPage.form).toHaveCount(0);

            // "Login As" on the Author's row, OK in its dialog: the Author's
            // session, on their My Submissions; the user menu reads "You are
            // currently logged in as {author}" (Rules 12, 13, 14).
            const dialog = new LoginAsDialog(page);
            await usersRoles.goto();
            const authorRow = usersRoles.userRow(`${author}@mail.test`);
            await expect(authorRow).toBeVisible();
            await usersRoles.rowAction(authorRow, 'Login As');
            await dialog.expectOpen();
            expect(await dialog.ok()).toMatch(/\/login\/signInAsUser\/\d+$/);
            await page.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit', timeout: 30_000});
            await userMenu.expectImpersonating(author);
            await expect(loginPage.form).toHaveCount(0);

            // Control: in the second browser, unticked, the Dashboard: the
            // Login page shows (Rule 5a), read as the ticked browser's
            // Dashboard was.
            const untickedMenu = new UserMenu(unticked.page);
            const untickedLogin = new LoginPage(unticked.page);
            await unticked.page.goto(dashboard);
            await untickedLogin.expectForm();
            expect(new URL(unticked.page.url()).pathname).toMatch(/\/login$/);
            await expect(untickedMenu.root).toHaveCount(0);
        } finally {
            await ticked.context.close();
            await unticked.context.close();
        }
    });

    test('S12: what ends a sign-in kept by "Keep me logged in"', async ({browser, baseURL, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s12', testInfo);
        const manager = `mg${tag}`;
        const author = `au${tag}`;
        // The tagged stand-ins for the body's kept.author@mail.test and
        // Remembered1 (fn-s). The Author's own password is short enough
        // for the Profile's password boxes.
        const password = `Kept${tag}`;
        const newPassword = `Remembered${tag}`;
        const newEmail = `kept${tag}@mail.test`;
        const email = `${author}@mail.test`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: manager, roles: ['manager']},
                {username: author, givenName: 'Kim', familyName: 'Kept', password, roles: ['author']},
            ],
        });

        // The Author signed in with "Keep me logged in" ticked in two
        // browsers, on "Edit Profile" in both; the Journal Manager in a
        // third.
        const first = await freshLogin(browser, baseURL, author, {password, contextPath: tag, remember: true});
        const second = await freshLogin(browser, baseURL, author, {password, contextPath: tag, remember: true});
        const jm = await freshLogin(browser, baseURL, manager, {contextPath: tag});
        try {
            const firstProfile = new ProfilePage(first.page, tag);
            const secondProfile = new ProfilePage(second.page, tag);
            const firstLogin = new LoginPage(first.page);
            const secondLogin = new LoginPage(second.page);
            const firstMenu = new UserMenu(first.page);
            const secondMenu = new UserMenu(second.page);
            await firstProfile.goto('contact');
            await secondProfile.goto('identity');
            await expect(secondProfile.usernameText()).toContainText(author);

            // Saving a new email address on the "Contact" tab (U03 Rule 6a:
            // the save is the pending request); then this browser's session
            // ends as the idle limit ends it, and a reload opens the profile,
            // not the Login page (Rule 5a).
            await firstProfile.country().selectOption({label: 'Canada'});
            await firstProfile.email().fill(newEmail);
            await firstProfile.save();
            await expect(firstProfile.pendingEmailNotice()).toBeVisible();
            let ended = await firstLogin.endSession();
            expect(ended.session, 'the first browser had a session to end').toBeTruthy();
            expect(ended.remember, 'the "Keep me logged in" cookie stays').toBeTruthy();
            await first.page.reload();
            await firstProfile.expectOpen('contact');
            await expect(firstMenu.button).toContainText(author);
            await expect(firstLogin.form).toHaveCount(0);

            // Changing the password in this browser on the "Password" tab
            // (U03 Rule 10b); its session ended again, a reload opens the
            // profile, still signed in (Rule 5a).
            await firstProfile.open('password');
            await firstProfile.fillPasswords({current: password, next: newPassword});
            await firstProfile.save();
            await expect(firstProfile.toast).toContainText(SAVED_MESSAGE);
            ended = await firstLogin.endSession();
            expect(ended.session, 'the first browser had a session to end').toBeTruthy();
            await first.page.reload();
            await firstProfile.expectOpen('contact');
            await expect(firstMenu.button).toContainText(author);
            await expect(firstLogin.form).toHaveCount(0);

            // The other browser of that password change: a reload shows the
            // Login page (Rule 5a), read as the first browser's reload was.
            await second.page.reload();
            await secondLogin.expectForm();
            expect(new URL(second.page.url()).pathname).toMatch(/\/login$/);
            await expect(secondMenu.root).toHaveCount(0);

            // On that Login page the Author signs in with the new password,
            // the box ticked: the profile opens (Rule 4).
            await secondLogin.signInRemembered(author, newPassword, true);
            await second.page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 15_000});
            await secondProfile.expectOpen('identity');
            await expect(secondMenu.button).toContainText(author);

            // "Logout" in the first browser; its session ended, the profile's
            // address shows the Login page (Rules 5a, 6).
            await firstMenu.logout();
            await firstLogin.expectForm();
            await firstLogin.endSession();
            await first.page.goto(firstProfile.url());
            await firstLogin.expectForm();
            expect(new URL(first.page.url()).pathname).toMatch(/\/login$/);
            await expect(firstMenu.root).toHaveCount(0);

            // The other browser of that "Logout": the second browser's
            // session ended, a reload shows the Login page, though its own
            // sign-in had the box ticked, its cookie is still held and nobody
            // pressed "Logout" there (Rules 5a, 6).
            ended = await secondLogin.endSession();
            expect(ended.session, 'the second browser had a session to end').toBeTruthy();
            expect(ended.remember, 'the "Keep me logged in" cookie stays').toBeTruthy();
            await second.page.reload();
            await secondLogin.expectForm();
            expect(new URL(second.page.url()).pathname).toMatch(/\/login$/);
            await expect(secondMenu.root).toHaveCount(0);

            // Disabling the account: in the second browser, on that Login
            // page, the Author signs in with the new password, the box
            // ticked: the profile opens (Rule 4).
            await secondLogin.signInRemembered(author, newPassword, true);
            await second.page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 15_000});
            await secondProfile.expectOpen('identity');
            await expect(secondMenu.button).toContainText(author);

            // The Journal Manager: "Disable User" in the Author's row menu,
            // "OK" with no reason typed (U53 Rule 10).
            const list = new UsersListPage(jm.page, tag);
            await list.goto();
            const authorRow = list.row(email);
            await expect(list.disabledIcon(authorRow)).toHaveCount(0);
            const disable = new DisableUserWindow(jm.page, 'Disable Kim Kept');
            await list.chooseAction(authorRow, 'Disable User');
            await disable.expectForm();
            await expect(disable.reason).toHaveValue('');
            await disable.ok();
            await expect(list.disabledIcon(authorRow)).toHaveCount(1);

            // In the second browser, its session ended, a reload shows the
            // Login page (Rule 5a), the profile having opened there before.
            ended = await secondLogin.endSession();
            expect(ended.session, 'the second browser had a session to end').toBeTruthy();
            expect(ended.remember, 'the "Keep me logged in" cookie stays').toBeTruthy();
            await second.page.reload();
            await secondLogin.expectForm();
            expect(new URL(second.page.url()).pathname).toMatch(/\/login$/);
            await expect(secondMenu.root).toHaveCount(0);

            // Control: on that Login page the Author with the new password:
            // "Your account has been disabled. Please contact the
            // administrator for more information." (Rule 2).
            await secondLogin.submitCredentials(author, newPassword);
            await new LoginRefusal(second.page).expectDisabled(author);
        } finally {
            await first.context.close();
            await second.context.close();
            await jm.context.close();
        }
    });

    test('S13: the Site Administrator requires a password change with "Edit User"', async ({browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('s13', testInfo);
        const first = `fa${tag}`;
        const second = `sa${tag}`;
        // Short enough for the forced form's "Current password" box; the
        // body's Changed3, Changed4 and Recovered3, tagged per run.
        const password = `Old${tag}`;
        const changed3 = `Changed3${tag}`;
        const changed4 = `Changed4${tag}`;
        const recovered3 = `Recovered3${tag}`;
        const journalName = `Scratch context ${tag}`;
        const mySubmissions = `/index.php/${tag}/dashboard/mySubmissions`;
        const administration = '/index.php/index/en/admin';
        await ojsApi.createContext({
            tag,
            users: [
                {username: first, password, roles: ['author']},
                {username: second, password, roles: ['author']},
            ],
        });

        // The first Author signed in in a second browser, on My Submissions,
        // before the flag (fn-s: the account's first sign-in).
        const earlier = await freshLogin(browser, baseURL, first, {password, contextPath: tag});
        const admin = await freshLogin(browser, baseURL, 'admin');
        const third = await anonContext(browser, baseURL);
        try {
            const earlierMenu = new UserMenu(earlier.page);
            await landsOnDashboard(earlier.page, tag, 'mySubmissions');
            await expect(earlierMenu.button).toContainText(first);

            // "Edit User": both Authors flagged in the "Settings wizard" ›
            // "Users" list, "Change Password" ticked, "OK" (Rule 11a).
            const users = await openWizardUsers(admin.page, tag);
            const editUser = new UserDetailsWindow(admin.page, 'Edit User');
            for (const author of [first, second]) {
                await users.chooseAction(author, 'Edit User');
                await editUser.expectOpen();
                // A seeded account's given name is its username.
                await expect(editUser.givenName).toHaveValue(author);
                await expect(
                    editUser.form.getByRole('checkbox', {name: 'User must change password on next log in.'})
                ).toHaveAttribute('name', 'mustChangePassword');
                await editUser.mustChangePassword.check();
                await editUser.pressOk();
                await editUser.expectClosed();
            }

            // "Login As" from that list, on the flagged Author: their My
            // Submissions opens, with no "Change Password" page (Rule 14).
            const adminMenu = new UserMenu(admin.page);
            const dialog = new LoginAsDialog(admin.page);
            await users.chooseAction(first, 'Login As');
            await dialog.expectOpen();
            await dialog.ok();
            await landsOnDashboard(admin.page, tag, 'mySubmissions');
            await adminMenu.expectImpersonating(first);
            await expect(new ChangePasswordPage(admin.page).form).toHaveCount(0);

            // Administration's address answers with the access-denied page;
            // back on My Submissions, "Logout as" opens the scratch
            // journal's Dashboard, in the administrator's own session, not
            // Administration (Rule 15).
            await admin.page.goto(administration);
            await expect(new LoginAsRefusalPage(admin.page).accessDenied).toBeVisible();
            await admin.page.goto(mySubmissions);
            await adminMenu.logoutAs(first);
            await landsOnDashboard(admin.page, tag);
            await expect(adminMenu.button).toContainText('admin');
            await expect(adminMenu.button).not.toContainText(first);
            await adminMenu.expectOwnSession();

            // The second browser, the account flagged: a reload shows My
            // Submissions, still signed in (Rule 11).
            await earlier.page.reload();
            await expect(earlierMenu.button).toContainText(first);
            expect(new URL(earlier.page.url()).pathname).toMatch(/\/dashboard\/mySubmissions$/);
            await expect(earlier.page.locator('form#login')).toHaveCount(0);

            // Signing in, in a third browser: "Change Password" instead of
            // My Submissions, its browser tab "Change Password | {journal
            // name}", its "Login" box holding the username (Rule 11, Fields).
            const page = await third.newPage();
            const loginPage = new LoginPage(page);
            const change = new ChangePasswordPage(page);
            const userMenu = new UserMenu(page);
            await loginPage.gotoContext(tag);
            await loginPage.submitCredentials(first, password);
            await change.expectForm(first);
            await expect(page).toHaveTitle(`Change Password | ${journalName}`);
            await expect(userMenu.root).toHaveCount(0);

            // Leaving the form half filled: the browser's own question about
            // leaving; left, the Login page shows; signed in again, the form
            // appears again (Fields).
            await change.leaveHalfFilled(changed3, `/index.php/${tag}/login`);
            await loginPage.expectForm();
            await loginPage.submitCredentials(first, password);
            await change.expectForm(first);

            // What the form refuses: the three boxes empty, in the browser,
            // nothing sent; then, by the site, a wrong current password, one
            // under the minimum and two different entries (Fields). The
            // tab's name after those is A11's, not read here. Each of the
            // three reaches the site once, the positive control of "nothing
            // sent".
            expect(await change.pressOkEmpty()).toEqual([]);
            const changePosts = [];
            const countChange = (request) => {
                if (request.method() === 'POST' && request.url().includes('/login/savePassword')) {
                    changePosts.push(request.url());
                }
            };
            page.on('request', countChange);
            await change.change('not-the-password', changed3);
            await change.expectRefused('The current password you entered was incorrect.');
            expect(changePosts).toHaveLength(1);
            await change.change(password, 'Ab-12');
            await change.expectRefused(TOO_SHORT);
            expect(changePosts).toHaveLength(2);
            await change.change(password, changed3, changed4);
            await change.expectRefused(NO_MATCH);
            expect(changePosts).toHaveLength(3);
            page.off('request', countChange);

            // The password changed: signed in, on My Submissions (Rules 3, 11).
            await change.change(password, changed3);
            await landsOnDashboard(page, tag, 'mySubmissions');
            await expect(userMenu.button).toContainText(first);
            await expect(change.form).toHaveCount(0);

            // The second browser, the password changed: a reload shows the
            // Login page; that session ended with the change (Rule 11).
            await earlier.page.reload();
            await expect(earlier.page.locator('form#login')).toBeVisible();
            await expect(earlierMenu.root).toHaveCount(0);

            // The emailed link instead, the second Author: "Logout", "Forgot
            // your password?" on the Login page, the emailed link,
            // Recovered3 saved, "Login": My Submissions opens at once, with
            // no "Change Password" form (Rules 9, 11).
            await userMenu.logout();
            await loginPage.expectForm();
            const {link} = await requestResetLink(page, pkpMail, null, `${second}@mail.test`);
            await page.goto(link);
            const reset = new ResetPasswordPage(page);
            await reset.setPassword(recovered3);
            await reset.loginLink.click();
            await loginPage.expectForm();
            await loginPage.submitCredentials(second, recovered3);
            await landsOnDashboard(page, tag, 'mySubmissions');
            await expect(userMenu.button).toContainText(second);
            await expect(change.form).toHaveCount(0);

            // Control: "Logout", the journal's Login page, the first Author
            // with Changed3: My Submissions at once, no "Change Password"
            // form (Rule 11).
            await userMenu.logout();
            await loginPage.gotoContext(tag);
            await loginPage.submitCredentials(first, changed3);
            await landsOnDashboard(page, tag, 'mySubmissions');
            await expect(userMenu.button).toContainText(first);
            await expect(change.form).toHaveCount(0);
        } finally {
            await earlier.context.close();
            await admin.context.close();
            await third.close();
        }
    });
});
