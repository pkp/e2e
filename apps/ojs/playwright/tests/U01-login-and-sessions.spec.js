// @ts-check
/**
 * @file playwright/tests/U01-login-and-sessions.spec.js
 *
 * Login & sessions — OJS suite, one test per canonical scenario the spec runs
 * on OJS (scenarios 1–12, all common): 1–9, 11 and 12 here, 10 (the Confirm
 * Access gate on the reauth variant, `@solo`) in
 * tests/serial/U01-login-and-sessions.spec.js.
 * Spec: docs/specs/U01-login-and-sessions.md
 *
 * Deliberately NOT covered (register IDs from the spec's Findings register —
 * a 🐞 is never asserted as the contract, a ❓ is parked, not a gap): A1 🐞,
 * A2 🐞, A4 🐞, A5 ❓, A9 ❓, A10 🐞, A11 🐞, A15 🐞, A16 🐞, A17 🐞, A18 🐞,
 * A19 🐞, A20 🐞, A21 🐞, A22 🐞, A23 ❓, A24 ❓, A25 🐞. The spec's Coverage
 * section records everything else left out.
 *
 * Session hygiene: every sign-in, sign-out, forced-change and impersonation
 * flow runs in a FRESH browser context with a fresh UI login — never through
 * the shared .auth storage-state cache, whose session rows signOut/signInAs
 * would destroy for parallel tests (the two cached contexts, S1's Journal
 * Manager and S8's Site Administrator, only read a screen). Password
 * mutations happen only on throwaway users in scratch journals (the roster's
 * passwords are never touched).
 * S11 and S12's remembered sign-ins are throwaway accounts of their own
 * scratch journal, each browser its own context, and "the session ended" is
 * the session cookie removed with the "Keep me logged in" cookie kept
 * (`LoginPage.endSession`, fn-s); S12 reads the 30 days off that cookie's end.
 * Mailpit assertions are scoped by unique throwaway recipient addresses
 * carrying app + test in the local part; nobody@mail.test holds no account
 * on any install, so its silence is read as a count after the account's own
 * email arrived (PRINCIPLES A8). Waits are event-based — no hard-coded sleeps.
 * The two accounts S6 flags are reviewers the test itself creates on its
 * scratch journal; S4 and S6 read neither the browser tab nor, on the reset
 * form, the heading after a refused password (A11). S7's badge colors are
 * read as the browser paints them, against the administrator's own-session
 * badge read the same way.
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
} = require('../../../../shared/playwright/pages/UsersManagementPages.js');
const {LanguageBlock} = require('../../../../shared/playwright/pages/LanguagesPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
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
/** The site's two refusals of a new password, in the list above the form (Fields). */
const TOO_SHORT = 'The password must be at least 6 characters.';
const NO_MATCH = 'The passwords do not match.';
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
 * the journal's Login page. `nth` is which request of the test this is for
 * that address: an earlier request's message stays in the mailbox, so the
 * newest is read only once the mailbox holds that many.
 */
async function requestResetLink(page, pkpMail, contextPath, email, {nth = 1} = {}) {
    const loginPage = new LoginPage(page);
    const lost = new LostPasswordPage(page);
    await loginPage.gotoContext(contextPath);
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
 * The username and generated password a "Create New Reviewer" registration
 * email delivers (Rule 11a), read from the reviewer's own throwaway mailbox.
 */
async function emailedCredentials(pkpMail, email) {
    const summary = await pkpMail.find({to: email, subject: 'Registration as Reviewer'});
    const full = await pkpMail.fullMessage(summary.ID);
    const credentials = (full.HTML || '').match(
        /Username:\s*([^<\s]+)\s*<br\s*\/?>\s*Password:\s*([^<\s]+)/i
    );
    expect(credentials, `emailed username and password for ${email}`).toBeTruthy();
    return {username: credentials[1], password: credentials[2]};
}

/** The "Keep me logged in" cookie's end, in seconds, from the browser's own list. */
async function rememberedUntil(context) {
    const cookie = (await context.cookies()).find(({name}) => name.startsWith('remember_web_'));
    expect(cookie, 'the browser holds a "Keep me logged in" cookie').toBeTruthy();
    return cookie.expires;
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

    test('S3: a bookmarked private page waits for sign-in', async ({page, browser, baseURL, ojsApi}, testInfo) => {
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

        // The address behind "Logout as" (`…/login/signOutAsUser`), typed
        // signed out after a "Logout": the Login page shows (Rule 15).
        await userMenu.logout();
        await loginPage.expectForm();
        await page.goto(`/index.php/${JOURNAL}/login/signOutAsUser`);
        await loginPage.expectForm();
        expect(new URL(page.url()).pathname).toMatch(/\/login$/);
        await expect(userMenu.root).toHaveCount(0);

        // A link to a tab inside a settings page, still signed out: the
        // address of "Setup" › "Privacy Statement", which ends in a "#…"
        // part, brings up the Login page; the Journal Manager's sign-in
        // opens Settings › Website on its first tab (Rule 4).
        const privacyAddress = `/index.php/${JOURNAL}/management/settings/website#setup/privacy`;
        const selectedTabs = page.getByRole('main').getByRole('tab', {selected: true}).filter({visible: true});
        await page.goto(privacyAddress);
        await loginPage.expectForm();
        expect(new URL(page.url()).pathname).toMatch(/\/login$/);
        await loginPage.signIn('manager.maya', getPassword('manager.maya'));
        await page.waitForURL(/\/management\/settings\/website/, {waitUntil: 'commit', timeout: 15_000});
        await expect(page.getByRole('heading', {name: 'Website Settings'})).toBeVisible();
        await expect(selectedTabs).toHaveText([/^\s*Appearance\s*$/, /^\s*Theme\s*$/]);
        // The same address opened signed in does open "Privacy Statement":
        // the positive control of the read above. The blank page between
        // makes it a page load, not a move within the open page.
        await page.goto('about:blank');
        await page.goto(privacyAddress);
        await expect(selectedTabs).toHaveText([/^\s*Setup\s*$/, /^\s*Privacy Statement\s*$/]);

        // The Dashboard address, a Reader: "Logout", the address that ends
        // at the word "dashboard" again: the Login page; the Reader's
        // sign-in lands on the journal home page, not on a Dashboard
        // (Rule 4).
        await userMenu.logout();
        await loginPage.expectForm();
        await page.goto(`/index.php/${JOURNAL}/dashboard`);
        await loginPage.expectForm();
        await loginPage.signIn('reader.rosa', getPassword('reader.rosa'));
        await page.waitForURL(/\/publicknowledge\/en\/index$/, {waitUntil: 'commit', timeout: 15_000});
        await expect(new SiteUserMenu(page).toggle('reader.rosa')).toBeVisible();
        await expect(page.getByText('Current Issue').first()).toBeVisible();
        await expect(userMenu.root).toHaveCount(0);
        expect(page.url()).not.toMatch(/\/dashboard/);

        // Another language before signing in, in a second browser: a scratch
        // journal in English and French with the Language block in its
        // sidebar; its "Edit Profile" address brings up the Login page.
        const author = `au${tag}`;
        await ojsApi.createContext({
            tag,
            context: {supportedLocales: ['en', 'fr_CA']},
            sidebar: ['languagetoggleblockplugin'],
            users: [{username: author, roles: ['author']}],
        });
        const second = await anonContext(browser, baseURL);
        try {
            const secondPage = await second.newPage();
            const secondLogin = new LoginPage(secondPage);
            await secondPage.goto(`/index.php/${tag}/user/profile`);
            await secondLogin.expectForm();
            expect(new URL(secondPage.url()).pathname).toMatch(/\/en\/login$/);

            // French in the Language block.
            await new LanguageBlock(secondPage).choose('français');
            await secondLogin.expectForm();
            await expect(secondPage.locator('html')).toHaveAttribute('lang', /^fr/);

            // The Author's sign-in opens the profile, the page that was
            // asked for, not My Submissions (Rule 4b).
            await secondLogin.signIn(author, author + author);
            await secondPage.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 15_000});
            const profile = new ProfilePage(secondPage, tag);
            await expect(profile.usernameText()).toContainText(author);
            await expect(secondLogin.form).toHaveCount(0);
            expect(secondPage.url()).not.toMatch(/\/dashboard/);
        } finally {
            await second.close();
        }
    });

    test('S4: recover a forgotten password', {tag: '@smoke'}, async ({page, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s4', testInfo);
        const username = `au${tag}`;
        const email = `${username}@mail.test`;
        const reader = `rd${tag}`;
        const oldPassword = username + username;
        const newPassword = `Recovered${tag}`;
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
            const resetTitle = `Reset Password | Scratch context ${tag}`;
            await page.goto(resetLink);
            const reset = new ResetPasswordPage(page);
            await reset.expectForm();
            await expect(page).toHaveTitle(resetTitle);

            // An empty box: "This field is required." under both, nothing
            // sent, the tab's name kept (Fields). The refused passwords
            // below are the positive control: each of those is sent.
            const formUrl = page.url();
            const sent = reset.recordSubmissions();
            await reset.submitButton.click();
            await expect(reset.requiredMessages).toHaveCount(2);
            await expect(reset.requiredMessages.first()).toBeVisible();
            await expect(page).toHaveTitle(resetTitle);
            expect(page.url()).toBe(formUrl);
            expect(sent).toHaveLength(0);

            // Refused passwords: one shorter than the minimum stated under
            // the field, then two different entries; the form shows again
            // (Fields).
            await expect(reset.form).toContainText(TOO_SHORT);
            await reset.save('abc');
            await reset.expectRefused(TOO_SHORT);
            expect(sent).toHaveLength(1);
            await reset.save(newPassword, `Other${tag}`);
            await reset.expectRefused(NO_MATCH);
            expect(sent).toHaveLength(2);

            // Saving the new password, in the form as it stands: the answer
            // with its "Login" link; still signed out (Rule 9).
            await reset.setPassword(newPassword);
            await loginPage.gotoContext(tag);
            await loginPage.expectForm();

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

    test('S5: a stale or altered reset link is refused', async ({page, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s5', testInfo);
        const username = `au${tag}`;
        const email = `${username}@mail.test`;
        const newPassword = `Reset${tag}`;
        await ojsApi.createContext({tag, users: [{username, roles: ['author']}]});

        const {link: resetLink} = await requestResetLink(page, pkpMail, tag, email);

        // Use the link once (the password changes), then sign in with the
        // new password (Rule 8's two early deaths).
        await page.goto(resetLink);
        const reset = new ResetPasswordPage(page);
        await reset.expectForm();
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
        const lost = new LostPasswordPage(page);
        await reset.deadLinkBack.click();
        await lost.expectForm();
        await expect(reset.deadLink).toHaveCount(0);

        // A mangled code: a fresh request's link, not used yet, opened with
        // its code mangled answers the same.
        const fresh = await requestResetLink(page, pkpMail, tag, email, {nth: 2});
        expect(fresh.link).not.toBe(resetLink);
        const mangled = new URL(fresh.link);
        const confirm = mangled.searchParams.get('confirm') || '';
        mangled.searchParams.set('confirm', `${confirm.startsWith('deadbeef') ? 'beefdead' : 'deadbeef'}${confirm.slice(8)}`);
        expect(mangled.searchParams.get('confirm')).not.toBe(confirm);
        await page.goto(mangled.toString());
        await reset.expectDeadLink();
        await expect(reset.passwordInput).toHaveCount(0);

        // Leaving the form unsaved: the same link as it was sent opens the
        // form; Unsaved1 typed twice, then the journal's Login page address:
        // the browser itself asks; left, the Login page shows and the
        // password from before signs in, nothing having been stored (Fields).
        await page.goto(fresh.link);
        await reset.expectForm();
        await reset.typeUnsaved(`Unsaved${tag}`, {repeat: true});
        const dialogs = recordBrowserDialogs(page);
        await loginPage.gotoContext(tag);
        expect(dialogs.types).toEqual(['beforeunload']);
        dialogs.stop();
        await loginPage.expectForm();
        await loginPage.signIn(username, newPassword);
        await page.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit', timeout: 15_000});
        await expect(userMenu.button).toContainText(username);
        await userMenu.logout();
        await loginPage.expectForm();

        // Control: another fresh request's link (that sign-in ended the
        // last one, Rule 8) opens the "Reset Password" form (Rule 9); the
        // refusal is the stale link's own.
        const control = await requestResetLink(page, pkpMail, tag, email, {nth: 3});
        expect(control.link).not.toBe(fresh.link);
        await page.goto(control.link);
        await reset.expectForm();
        await expect(reset.deadLink).toHaveCount(0);
    });

    test('S6: forced password change at first sign-in', async ({page, browser, baseURL, ojsApi, pkpMail}, testInfo) => {
        test.slow();
        const tag = makeTag('s6', testInfo);
        const editor = `edi${tag}`;
        const author = `au${tag}`;
        // The body's nova and orin, Changed1 and Changed2, tagged per run.
        const nova = {givenName: 'Nova', familyName: 'Tester', username: `nova${tag}`, email: `nova${tag}@mail.test`};
        const orin = {givenName: 'Orin', familyName: 'Tester', username: `orin${tag}`, email: `orin${tag}@mail.test`};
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

        // "Create New Reviewer": the editor creates the two reviewers, one
        // after the other, through Add Reviewer → "Create New Reviewer"
        // (the one screen-driven path that sets the flag, Rule 11a).
        const editorCtx = await freshLogin(browser, baseURL, editor);
        try {
            const workflow = new WorkflowPage(editorCtx.page, tag);
            await workflow.gotoEditorial(submissionId);
            const createWindow = new CreateReviewerWindow(editorCtx.page);
            for (const reviewer of [nova, orin]) {
                await createWindow.create(reviewer);
                await waitForJQueryIdle(editorCtx.page);
                await expect(
                    workflow.panelRow('Reviewers', `${reviewer.givenName} ${reviewer.familyName}`)
                ).toBeVisible({timeout: 30_000});
            }
        } finally {
            await editorCtx.context.close();
        }

        // The registration email: each reviewer's delivers a username and
        // a generated password.
        const novaMail = await emailedCredentials(pkpMail, nova.email);
        expect(novaMail.username).toBe(nova.username);
        const orinMail = await emailedCredentials(pkpMail, orin.email);
        expect(orinMail.username).toBe(orin.username);
        expect(orinMail.password, 'each reviewer gets a password of their own').not.toBe(novaMail.password);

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

        // An empty box: "This field is required." under the three password
        // boxes, nothing sent, the tab's name kept (Fields). The refused
        // passwords below are the positive control: each of those is sent.
        const changeTitle = `Change Password | Scratch context ${tag}`;
        const formUrl = page.url();
        const sent = change.recordSubmissions();
        await expect(page).toHaveTitle(changeTitle);
        await change.submitButton.click();
        await expect(change.requiredMessages).toHaveCount(3);
        await expect(change.requiredMessages.first()).toBeVisible();
        await expect(page).toHaveTitle(changeTitle);
        expect(page.url()).toBe(formUrl);
        expect(sent).toHaveLength(0);

        // Refused passwords: one shorter than the site's minimum, then two
        // different entries; the "Change Password" form shows again, its
        // heading kept (Fields).
        await change.change(novaMail.password, 'abc');
        await change.expectRefused(TOO_SHORT);
        await expect(change.heading).toBeVisible();
        expect(sent).toHaveLength(1);
        await change.change(novaMail.password, changed1, `Changed3${tag}`);
        await change.expectRefused(NO_MATCH);
        await expect(change.heading).toBeVisible();
        expect(sent).toHaveLength(2);

        // Leaving the form unsaved: Unsaved1 typed, then the journal's Login
        // page address: the browser itself asks; left, nova's emailed
        // password still signs in, to the "Change Password" form (Fields).
        await change.typeUnsaved(`Unsaved${tag}`);
        const dialogs = recordBrowserDialogs(page);
        await loginPage.gotoContext(tag);
        expect(dialogs.types).toEqual(['beforeunload']);
        dialogs.stop();
        await loginPage.expectForm();
        await loginPage.submitCredentials(novaMail.username, novaMail.password);
        await change.expectForm(nova.username);
        await expect(userMenu.root).toHaveCount(0);
        expect(sent, 'nothing more was sent').toHaveLength(2);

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
    });

    test('S7: administrator impersonates a user and returns', {tag: '@smoke'}, async ({browser, baseURL, ojsApi}, testInfo) => {
        test.setTimeout(300_000);
        const tag = makeTag('s7', testInfo);
        // The scratch journal's three accounts: an Author, a disabled
        // Author, and one whose only role there has ended; the administrator
        // is a manager there (fn-s).
        const author = `au${tag}`;
        const disabled = `dis${tag}`;
        const roleless = `no${tag}`;
        await ojsApi.createContext({
            tag,
            users: [
                {username: author, roles: ['author']},
                {username: disabled, roles: ['author'], disabled: true},
                {username: roleless, roles: [], pastRoles: [{role: 'author'}]},
            ],
        });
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
            // asked (Rule 15): no Login form on the way, one badge again in
            // its own-session colors, "Logout" back in its place.
            await userMenu.logoutAs('author.bea');
            await expect(page.locator('form#login')).toHaveCount(0);
            await page.goto(EDITORIAL);
            await expect(userMenu.root).toBeVisible();
            await expect(userMenu.button).not.toContainText('author.bea');
            expect(await userMenu.expectOwnBadge(ADMIN)).toEqual(ownBadge);
            await userMenu.expectOwnSession();
            await userMenu.expectOwnEntries();

            // A disabled Author's row, on the scratch journal's Users &
            // Roles: "Login As" and OK: that Author's session, although the
            // account could not sign in itself (Rules 13, 14).
            const list = new UsersListPage(page, tag);
            const scratchUsers = new UsersRolesPage(page, tag);
            /** "Login As" in an account's row menu there, then OK. */
            const loginAsFromScratch = async (username) => {
                await scratchUsers.goto();
                const accountRow = scratchUsers.userRow(`${username}@mail.test`);
                await expect(accountRow).toBeVisible();
                await scratchUsers.rowAction(accountRow, 'Login As');
                await dialog.expectOpen();
                await dialog.ok();
            };
            /** The administrator's own Dashboard on the scratch journal (Rule 15). */
            const expectOwnDashboard = async (worn) => {
                await page.waitForURL(
                    (url) => url.pathname.includes(`/${tag}/`) && url.pathname.endsWith('/dashboard/editorial'),
                    {waitUntil: 'commit', timeout: 30_000}
                );
                await expect(userMenu.button).toContainText('admin');
                await expect(userMenu.button).not.toContainText(worn);
                await userMenu.expectOwnSession();
            };
            const scratchMySubmissions = (url) =>
                url.pathname.includes(`/${tag}/`) && url.pathname.endsWith('/dashboard/mySubmissions');
            await scratchUsers.goto();
            await expect(list.disabledIcon(list.row(`${disabled}@mail.test`))).toHaveCount(1);
            await expect(list.disabledIcon(list.row(`${author}@mail.test`))).toHaveCount(0);
            await loginAsFromScratch(disabled);
            await page.waitForURL(scratchMySubmissions, {waitUntil: 'commit', timeout: 30_000});
            await userMenu.expectImpersonating(disabled);

            // "Logout as" on the profile: "Edit Profile" in that menu, then
            // "Logout as": the administrator's own Dashboard, not the
            // profile (Rule 15).
            await userMenu.open();
            await userMenu.root.getByRole('link', {name: 'Edit Profile'}).click();
            await page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 15_000});
            await expect(new ProfilePage(page, tag).usernameText()).toContainText(disabled);
            await userMenu.logoutAs(disabled);
            await expectOwnDashboard(disabled);

            // The row of an account with no current role, and "Logout as" on
            // the journal's home page: the menu under the username offers
            // "Logout as" and no plain "Logout" (Rules 6, 14); chosen, it
            // lands on the administrator's own Dashboard (Rule 15).
            await loginAsFromScratch(roleless);
            await page.waitForURL((url) => !/\/management\/|\/login\//.test(url.pathname), {
                waitUntil: 'commit',
                timeout: 30_000,
            });
            const siteMenu = new SiteUserMenu(page);
            await page.goto(`/index.php/${tag}`);
            await siteMenu.openImpersonating(roleless);
            await siteMenu.logoutAsLink(roleless).click();
            await expectOwnDashboard(roleless);

            // "Settings wizard" › "Users": Administration › Hosted Journals,
            // the scratch journal's row, its wizard, the tab "Users", the
            // Author's row, "Login As", OK: that Author's session (Rules 13,
            // 14).
            const hosted = new HostedContextsPage(page, {hostedLabel: 'Hosted Journals'});
            await hosted.gotoFromAdministration();
            await hosted.openSettingsWizard(tag);
            const grid = await hosted.openWizardTab('Users');
            await grid.chooseAction(`${author}@mail.test`, 'Login As');
            await dialog.expectOpen();
            await dialog.ok();
            await page.waitForURL(scratchMySubmissions, {waitUntil: 'commit', timeout: 30_000});
            await userMenu.expectImpersonating(author);

            // Administration while impersonating: its address, which opened
            // for the administrator above, shows the access-denied page;
            // "Logout as" on the Author's My Submissions lands on the
            // scratch journal's Dashboard, not in Administration (Rule 15).
            await page.goto('/index.php/index/admin');
            await expect(new LoginAsRefusalPage(page).accessDenied).toBeVisible();
            await expect(page.getByRole('link', {name: 'Hosted Journals', exact: true})).toHaveCount(0);
            await page.goto(`/index.php/${tag}/dashboard/mySubmissions`);
            await userMenu.logoutAs(author);
            await expectOwnDashboard(author);

            // Control: impersonate the seeded journal's Author again the
            // same way and type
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

    test('S8: editor impersonates a participant from the Participants panel', async ({browser, baseURL, ojsApi, asUser}, testInfo) => {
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
        // throwaway holding a role only on a scratch journal (fn-s); the
        // number that ends the address of its row's "Edit" page there, read
        // by the Site Administrator, who is a manager there (Rule 14b).
        await ojsApi.createContext({
            tag,
            users: [{username: `rd${tag}`, roles: ['reader']}],
        });
        const adminPage = await (await asUser('admin')).newPage();
        const scratchUsers = new UsersRolesPage(adminPage, tag);
        await scratchUsers.goto();
        const outOfReachNumber = await new UsersRolesMenu(adminPage).editNumber(
            scratchUsers.userRow(`rd${tag}@mail.test`)
        );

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

            // Impersonating the Author instead lands on the author's own view
            // of that submission, its workflow opened over My Submissions,
            // which shows no Participants panel — the way back is the user
            // menu's "Logout as author.alex" entry; chosen, the Editor is
            // back in their own session, on the same submission, with no
            // password asked (Rule 15).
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
        // (Rule 14b): the seeded journal's `login/signInAsUser/{number}` with
        // the scratch journal's account's number.
        const manager = await freshLogin(browser, baseURL, 'manager.maya');
        try {
            const managerPage = manager.page;
            const userMenu = new UserMenu(managerPage);
            const usersRoles = new UsersRolesPage(managerPage, JOURNAL);
            const usersMenu = new UsersRolesMenu(managerPage);
            const refusal = new LoginAsRefusalPage(managerPage);
            await refusal.gotoSignInAs(JOURNAL, outOfReachNumber);
            await expect(refusal.outOfReach).toBeVisible();
            for (const cause of refusal.causes) {
                await expect(cause).toBeVisible();
            }
            await expect(refusal.usersListLink).toBeVisible();
            await expect(userMenu.root).toHaveCount(0);

            // Control: "Edit" on the Author's row of Users & Roles, the
            // number its address ends in, the same address with that number:
            // it impersonates the Author, and "Logout as" returns the
            // Journal Manager (Rules 14, 15); the refusal is the out-of-reach
            // account's alone.
            await usersRoles.goto();
            await usersMenu.search('Alex');
            const row = usersRoles.userRow('author.alex@mail.test');
            await expect(row).toBeVisible();
            const authorNumber = await usersMenu.editNumber(row);
            expect(authorNumber).not.toBe(outOfReachNumber);
            await refusal.gotoSignInAs(JOURNAL, authorNumber);
            await managerPage.waitForURL(/\/dashboard\/mySubmissions/, {waitUntil: 'commit', timeout: 30_000});
            await expect(refusal.outOfReach).toHaveCount(0);
            await userMenu.expectImpersonating('author.alex');
            await userMenu.logoutAs('author.alex');
            await managerPage.goto(EDITORIAL);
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
        // A scratch journal beside the seeded one (the site is multi-journal,
        // Rule 3) with two throwaway Authors, the first disabled with no
        // reason recorded (fn-s: `disabled: true` as "Disable User" with the
        // reason box left empty).
        await ojsApi.createContext({
            tag,
            users: [
                {username: disabled, roles: ['author'], disabled: true},
                {username: other, roles: ['author']},
            ],
        });
        const journalName = `Scratch context ${tag}`;

        // One browser, signed out, for every sign-in and sign-out below.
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
        test.setTimeout(240_000);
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
        const beforeSignIn = Date.now() / 1000;
        const first = await freshLogin(browser, baseURL, author, {password, contextPath: tag, remember: true});
        const afterSignIn = Date.now() / 1000;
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
            // The moment the first browser's "Keep me logged in" cookie ends.
            const keptUntil = await rememberedUntil(first.context);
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

            // The 30 days after the email change: the cookie ends when it
            // did after the sign-in; neither the change nor the return moved
            // it (Rule 5a).
            expect(await rememberedUntil(first.context)).toBe(keptUntil);

            // Changing the password in this browser on the "Password" tab
            // (U03 Rule 10b); its session ended again, a reload opens the
            // profile, still signed in (Rule 5a).
            await firstProfile.open('password');
            await firstProfile.fillPasswords({current: password, next: newPassword});
            const beforeChange = Date.now() / 1000;
            await firstProfile.save();
            await expect(firstProfile.toast).toContainText(SAVED_MESSAGE);
            const afterChange = Date.now() / 1000;
            ended = await firstLogin.endSession();
            expect(ended.session, 'the first browser had a session to end').toBeTruthy();
            await first.page.reload();
            await firstProfile.expectOpen('contact');
            await expect(firstMenu.button).toContainText(author);
            await expect(firstLogin.form).toHaveCount(0);

            // The 30 days after the password change: the cookie ends later,
            // by the time between the sign-in and the change (each moment
            // known to the seconds its own step took, the cookie's end to
            // the second): the 30 days started anew (Rule 5a).
            const moved = (await rememberedUntil(first.context)) - keptUntil;
            expect(moved).toBeGreaterThan(0);
            expect(moved).toBeGreaterThanOrEqual(beforeChange - afterSignIn - 1);
            expect(moved).toBeLessThanOrEqual(afterChange - beforeSignIn + 1);

            // The other browser of that password change: a reload shows the
            // Login page (Rule 5a), read as the first browser's reload was.
            await second.page.reload();
            await secondLogin.expectForm();
            expect(new URL(second.page.url()).pathname).toMatch(/\/login$/);
            await expect(secondMenu.root).toHaveCount(0);

            // "Logout" in the first browser; its session ended, the profile's
            // address shows the Login page (Rules 5a, 6).
            await firstMenu.logout();
            await firstLogin.expectForm();
            await firstLogin.endSession();
            await first.page.goto(firstProfile.url());
            await firstLogin.expectForm();
            expect(new URL(first.page.url()).pathname).toMatch(/\/login$/);
            await expect(firstMenu.root).toHaveCount(0);

            // "Logout" in the account's other browser: the Author signs in
            // with the new password on the Login page of both, the box
            // ticked, and presses "Logout" in the first.
            await secondLogin.signInRemembered(author, newPassword, true);
            await second.page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 15_000});
            await secondProfile.expectOpen('identity');
            await firstLogin.signInRemembered(author, newPassword, true);
            await first.page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 15_000});
            await expect(firstMenu.button).toContainText(author);
            await firstMenu.logout();
            await firstLogin.expectForm();

            // The second browser's reload opens the profile, still signed in
            // (Rule 6); its session ended, a reload shows the Login page: the
            // cookie is still held and no longer brings the Author back
            // (Rules 5a, 6).
            await second.page.reload();
            await secondProfile.expectOpen('identity');
            await expect(secondMenu.button).toContainText(author);
            await expect(secondLogin.form).toHaveCount(0);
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
});
