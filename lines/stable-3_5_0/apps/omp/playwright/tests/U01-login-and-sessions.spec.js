// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U01-login-and-sessions.spec.js
 *
 * Login & sessions: the OMP suite of stable-3_5_0, one test per canonical
 * scenario the spec runs on a press (S1 to S13, minus the parts marked {OJS}
 * or {OPS}), in the press's own words: press, Press Manager, Press editor,
 * Series Editor, "Hosted Presses".
 * Spec: lines/stable-3_5_0/docs/specs/U01-login-and-sessions.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is the
 * record of everything else left out): A1, A2, A4, A5, A9, A10, A11, A15,
 * A16, A18, A19, A20, A21, A22, A23, A24, A25.
 *
 * Seeding: scenario endpoints only. S3's and S8's monographs ride the
 * read-only `publicknowledge` press; S1 and S10 add a scratch press with no
 * users so the site hosts a second one; S4, S5, S6, S9 and S11 to S13 use
 * scratch presses with throwaway accounts, because a roster password must
 * never change and every mail assertion needs a unique throwaway recipient
 * naming app and test (Mailpit is one shared instance, never cleared; no
 * address of a test is part of another, since its search matches parts).
 * No seed key flags an account for a password change: S6's are the reviewers
 * the test creates, S13's the Authors the Site Administrator flags on
 * screen. S5's second Author is merged away on screen too.
 *
 * Every sign-in, sign-out and impersonation runs in a FRESH browser context
 * the test opens itself (`freshPage`), signed in through the Login page:
 * those flows migrate or destroy the session they run in. "A second browser"
 * is a second such context. S1's "browser restart" is a fresh context seeded
 * with the signed-in context's expiry-dated cookies; "the session ended"
 * (S11, S12) is the session cookie (`…SID`) removed and the "Keep me logged
 * in" one (`remember_web_…`) kept, as the idle limit does (spec fn-s).
 */
const {test: baseTest, expect} = require('../support/fixtures.js');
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
    MSG: SESSION_MSG,
    usersScreenUrl,
    signInAsUserUrl,
    openSiteLogin,
    accountDisabledMessage,
    keepMeLoggedIn,
    loginPageBody,
    expectLostPasswordForm,
    ResetPasswordPage,
    ChangePasswordPage,
    publicUserMenu,
    publicUserName,
    logoutFromPublicMenu,
    expectPublicImpersonation,
    logoutAsFromPublicMenu,
    usersColumnHeaders,
    searchUsers,
    userRow,
    openUserRowMenu,
    closeUserRowMenu,
    editAddressNumber,
    accessDeniedMessage,
    accessDeniedUnderPress,
    noAdminRightsMessage,
    noAdminRightsCause,
    usersListLink,
    noAdminRightsLead,
    noAdminRightsCauses,
    noAdminRightsRemedy,
    persistentCookies,
    userNav,
    userNavAvatars,
    AVATAR,
    avatarLook,
    userMenuEntries,
    openUserMenu,
    closeUserMenu,
    logoutLink,
    openProfileFromMenu,
    logoutFromMenu,
    expectOwnSession,
    expectImpersonating,
    expectLoginAsDialog,
    confirmLoginAsDialog,
    loginAsFromUsersRow,
    logoutAs,
} = require('../pages/LoginSessionsPages.js');

const PK = 'publicknowledge';
const EDITOR = {username: 'editor.diana', password: 'editor.dianaeditor.diana'};
const MANAGER = {username: 'manager.maya', password: 'manager.mayamanager.maya'};
const ADMIN = {username: 'admin', password: 'admin'};
const READER = {username: 'reader.rosa', password: 'reader.rosareader.rosa'};
const AUTHOR = {username: 'author.alex', password: 'author.alexauthor.alex'};
const REVIEWER = {username: 'reviewer.julia', password: 'reviewer.juliareviewer.julia'};
/** The seeded press's name, and Administration › "Hosted Presses" in the press's words. */
const PK_NAME = 'Public Knowledge Press';
const HOSTED = {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'};
/** The site's contact address, the sender of the reset email (Side effects). */
const SITE_CONTACT_EMAIL = 'admin@mail.test';

const MSG = {
    genericError: 'Invalid username/email or password. Please try again.',
    resetRequested:
        'A confirmation has been sent to your email address if a matching account was found. Please follow the instructions in the email to reset your password.',
    wrongCurrent: 'The current password you entered was incorrect.',
    tooShort: 'The password must be at least 6 characters.',
    noMatch: 'The passwords do not match.',
};

/** Parallel-safe unique tag: single alphanumeric token, ≤32 chars. */
function makeTag(testInfo, scenarioKey) {
    const rand = Math.random().toString(36).replace(/[^a-z0-9]/g, '').slice(0, 6);
    return `${scenarioKey}ompw${testInfo.parallelIndex}${rand}`;
}

const loginUrl = (contextPath) => `/index.php/${contextPath}/en/login`;
const editorialUrl = (contextPath) => `/index.php/${contextPath}/en/dashboard/editorial`;
const mySubmissionsUrl = (contextPath) => `/index.php/${contextPath}/en/dashboard/mySubmissions`;
/** The Dashboard address that ends at the word "dashboard" (Rule 4). */
const dashboardUrl = (contextPath) => `/index.php/${contextPath}/en/dashboard`;
/** The address behind the user menu's "Logout as" (Rule 15, spec fn-s). */
const signOutAsUserUrl = (contextPath) => `/index.php/${contextPath}/en/login/signOutAsUser`;
/** A press's own home page (its public header carries the user menu). */
const pressHomeUrl = (contextPath) => `/index.php/${contextPath}`;

/**
 * Fill and submit the login form the page is currently showing. Lifts the
 * password box's maxlength attribute first (register finding A1 — the cap is
 * a recorded bug, not something to trip over or assert).
 */
async function submitLoginForm(page, username, password) {
    await page.locator('input#username').fill(username);
    const passwordInput = page.locator('input#password');
    await passwordInput.evaluate((el) => el.removeAttribute('maxlength'));
    await passwordInput.fill(password);
    await page.locator('form#login button[type="submit"]').click();
}

/** Sign the page's context in through the press login form and land. */
async function signIn(page, {username, password, contextPath = PK}) {
    await page.goto(loginUrl(contextPath));
    await submitLoginForm(page, username, password);
    await page.waitForURL((url) => !url.pathname.includes('/login'), {
        timeout: 15_000,
        waitUntil: 'commit',
    });
}

/** The plain Login page, signed out: the form, on a `/login` address. */
async function expectLoginPage(page) {
    await expect(page).toHaveURL(/\/login/);
    await expect(page.locator('form#login')).toBeVisible();
}

/** The workflow side modal (bottom of the modal stack), awaited. */
async function awaitWorkflow(page) {
    const modal = page.locator('[data-cy="active-modal"]').first();
    await expect(
        modal.getByRole('heading', {name: /^Workflow:/}).first()
    ).toBeVisible({timeout: 20_000});
    return modal;
}

/**
 * `freshPage` opens a page in a brand-new, empty-state browser context and
 * (optionally) signs it in through the real login form. Auto-closes every
 * opened context at teardown. Used instead of `asUser` wherever the test is
 * about the session itself (sign-in, sign-out, impersonation, forced
 * change): those flows destroy or migrate the very session they run in, so
 * they must never run on the shared `.auth` storage-state cache.
 * `freshPage(null, {cookies})` seeds the new context with the given cookies
 * (S1's browser restart: the expiry-dated cookies of another context).
 */
const test = baseTest.extend({
    freshPage: async ({browser, baseURL}, use) => {
        const contexts = [];
        await use(async (credentials = null, {cookies = []} = {}) => {
            const context = await browser.newContext({
                baseURL,
                storageState: {cookies: [], origins: []},
            });
            contexts.push(context);
            if (cookies.length) {
                await context.addCookies(cookies);
            }
            const page = await context.newPage();
            if (credentials) {
                await signIn(page, credentials);
            }
            return page;
        });
        await Promise.all(contexts.map((context) => context.close().catch(() => {})));
    },
});

/** Seed a monograph on publicknowledge (series `monographs` auto-assigns
 * the seeded editors on submit: Diana Editor, Ana + Omar Section Editor). */
async function seedMonograph(ompApi, tag, extra = {}) {
    return ompApi.createSubmission({
        tag,
        context: PK,
        submitter: 'author.alex',
        series: 'monographs',
        ...extra,
    });
}

/** A scratch press's name when the seed gives none (scenarios.md). */
const scratchPressName = (tag) => `Scratch context ${tag}`;

/**
 * Scratch press with one throwaway author whose mailbox is per-test, and a
 * throwaway reader to be "another account" (the Login As address of S4).
 * The returned `readerId` is the reader's id from the context response.
 * `moreAuthors` are usernames of further throwaway Authors.
 */
async function seedResetActor(ompApi, tag, moreAuthors = []) {
    const username = `rst${tag}`;
    const email = `${username}@mail.test`;
    const readerUsername = `rdr${tag}`;
    const created = await ompApi.createContext({
        tag,
        users: [
            {
                username,
                roles: ['author'],
                givenName: `Rst${tag}`,
                familyName: 'Reset',
                email,
            },
            {
                username: readerUsername,
                roles: ['reader'],
                givenName: `Rdr${tag}`,
                familyName: 'Reader',
            },
            ...moreAuthors.map((name) => ({username: name, roles: ['author']})),
        ],
    });
    const readerId = created.users.find((user) => user.username === readerUsername).id;
    return {
        contextPath: tag,
        pressName: scratchPressName(tag),
        username,
        email,
        password: username + username,
        readerId,
    };
}

/**
 * From the Login page the page is on: press "Forgot your password?", type
 * `email` and submit; the page answers the confirmation sentence with a
 * "Login" link back (Rule 7), whether or not an account holds the address.
 */
async function requestReset(page, email) {
    await page.getByRole('link', {name: 'Forgot your password?'}).click();
    await expectLostPasswordForm(page);
    await page.locator('input[name="email"]').fill(email);
    await page.getByRole('button', {name: 'Reset Password'}).click();
    await expect(page.getByText(MSG.resetRequested)).toBeVisible();
    await expect(page.getByRole('main').getByRole('link', {name: 'Login', exact: true})).toBeVisible();
}

/**
 * Read the "Password Reset Confirmation" email of `email` (scoped read:
 * unique throwaway recipient) and return its link plus the summary. `nth` is
 * which request of the test it answers: the earlier emails stay in the
 * mailbox, so the newest is read once the mailbox holds that many.
 */
async function readResetLink(pkpMail, email, {nth = 1} = {}) {
    const subject = 'Password Reset Confirmation';
    await expect
        .poll(() => pkpMail.count({to: email, subject}), {
            message: `"${subject}" number ${nth} for ${email}`,
            timeout: 20_000,
        })
        .toBe(nth);
    const summary = await pkpMail.find({to: email, subject});
    const full = await pkpMail.fullMessage(summary.ID);
    const match = (full.Text || '').match(/https?:\/\/\S*resetPassword\S*/);
    const link = match
        ? match[0]
        : pkpMail.extractLink(full.HTML, /reset/i);
    expect(link, 'reset email carries the reset link').toBeTruthy();
    return {link, summary};
}

/** Request a reset for `email` from `contextPath`'s Login page (none given:
 * the Login page already open) and return the emailed link. */
async function requestResetLink(page, pkpMail, {contextPath = null, email, nth = 1}) {
    if (contextPath) {
        await page.goto(loginUrl(contextPath));
    }
    await requestReset(page, email);
    return (await readResetLink(pkpMail, email, {nth})).link;
}

/**
 * Set a new password on the form the emailed link opens, whose browser tab
 * reads "Reset Password | {press name}" (Fields, Rule 9).
 */
async function completeReset(page, link, newPassword, pressName) {
    await page.goto(link);
    const reset = new ResetPasswordPage(page);
    await reset.expectForm(pressName);
    await reset.save(newPassword);
    await reset.expectUpdated();
    return reset;
}

/**
 * Count the page's POSTs to an address ending in `path` from here on: the
 * positive control of "nothing is sent" on an empty form.
 */
function countPosts(page, path) {
    const posts = [];
    page.on('request', (request) => {
        if (request.method() === 'POST' && request.url().includes(path)) posts.push(request.url());
    });
    return posts;
}

/**
 * Administration › "Hosted Presses", the arrow at the start of the press's
 * row, "Settings wizard", the tab "Users": the Site Administrator's older
 * users list (Rule 11a).
 */
async function openWizardUsers(page, contextPath) {
    const hosted = new HostedJournalsPage(page, HOSTED);
    await hosted.gotoFromAdministration();
    await hosted.openWizard(contextPath);
    return new HostedContextsPage(page, {hostedLabel: HOSTED.hosted}).openWizardTab('Users');
}

/** The browser lands on an Author's My Submissions, no Login form shown. */
async function expectMySubmissions(page, username) {
    await page.waitForURL(/\/dashboard\/mySubmissions/, {timeout: 30_000, waitUntil: 'commit'});
    await expect(page.getByRole('heading', {name: /Active submissions/})).toBeVisible({timeout: 20_000});
    await expect(userNav(page).locator('> button')).toHaveAccessibleName(new RegExp(username));
    await expect(page.locator('form#login')).toHaveCount(0);
}

/** The site home page, signed in: the press list, the public header naming the account. */
async function expectSiteHome(page, username, scratchName) {
    await page.waitForURL((url) => !url.pathname.includes('/login'), {timeout: 20_000, waitUntil: 'commit'});
    await expect(page).toHaveURL(/\/index\.php\/index\/en(\/index)?$/);
    await expect(page.getByText(scratchName)).toBeVisible();
    await expect(page.getByText(PK_NAME)).toBeVisible();
    await expect(publicUserName(page, username)).toBeVisible();
    await expect(page.locator('form#login')).toHaveCount(0);
}

/**
 * "Create New Reviewer" from the review stage's "Add Reviewer" window, on
 * the open workflow `modal`: the new reviewer's row joins the Reviewers
 * table and the window is gone before the next step. `skipEmail` ticks "Do
 * not send email to Reviewer."
 */
async function createNewReviewer(page, modal, {givenName, username, email, skipEmail = false}) {
    const reviewers = modal.locator('[data-cy="reviewer-manager"]');
    await reviewers.getByRole('button', {name: 'Add Reviewer'}).click();
    const addModal = page.locator('[data-cy="active-modal"]').last();
    await addModal.getByRole('link', {name: 'Create New Reviewer'}).click();
    const form = addModal.locator('form#createReviewerForm');
    await expect(form).toBeVisible({timeout: 20_000});
    // On an external round only one reviewer group is eligible, so the
    // form carries the group as a hidden field — nothing to pick.
    await form.locator('input[name^="givenName"]').first().fill(givenName);
    await form.locator('input[name="username"]').fill(username);
    await form.locator('input[name="email"]').fill(email);
    // The message body loads by AJAX — submitting before it arrives fails
    // server-side (locator pitfall "AJAX-loaded email templates").
    await expect(
        addModal.frameLocator('iframe[id^="personalMessage"]').locator('body')
    ).toContainText(/\w/, {timeout: 20_000});
    if (skipEmail) {
        const box = form.getByRole('checkbox', {name: 'Do not send email to Reviewer.'});
        await box.check();
        await expect(box).toBeChecked();
    }
    await form.getByRole('button', {name: 'Add Reviewer'}).click();
    await expect(reviewers.getByText(givenName).first()).toBeVisible({timeout: 30_000});
    await expect(page.locator('form#createReviewerForm')).toHaveCount(0);
}

/** The username and generated password of a created reviewer's registration email. */
async function readReviewerCredentials(pkpMail, email, pressName) {
    const summary = await pkpMail.find({to: email, subject: 'Registration as Reviewer'});
    expect(summary.Subject).toBe(`Registration as Reviewer with ${pressName}`);
    const full = await pkpMail.fullMessage(summary.ID);
    return {
        username: (full.Text.match(/Username: (\S+)/) || [])[1],
        password: (full.Text.match(/Password: (\S+)/) || [])[1],
    };
}

/** A reviewer's Dashboard landing: the "Action Required by me" view. */
async function expectActionRequiredByMe(page) {
    await page.waitForURL(/\/dashboard\/reviewAssignments/, {
        timeout: 20_000,
        waitUntil: 'commit',
    });
    await expect(
        page.getByRole('heading', {name: /^Action Required by me/})
    ).toBeVisible({timeout: 20_000});
}

/**
 * Sign the page's (fresh) browser in on `contextPath`'s Login page with
 * "Keep me logged in" ticked or unticked, as asked. The box is pressed
 * only when it does not already read that way (it arrives ticked, register
 * A2, which is not asserted here), and its state is read before "Login".
 */
async function signInKept(page, {username, password, contextPath}, {remember}) {
    await page.goto(loginUrl(contextPath));
    await expect(page.locator('form#login')).toBeVisible();
    await submitKept(page, username, password, {remember});
}

/** On the Login page the page shows: the box as asked, the credentials, "Login", and away. */
async function submitKept(page, username, password, {remember}) {
    await keepMeLoggedIn(page).setChecked(remember);
    if (remember) {
        await expect(keepMeLoggedIn(page)).toBeChecked();
    } else {
        await expect(keepMeLoggedIn(page)).not.toBeChecked();
    }
    await submitLoginForm(page, username, password);
    await page.waitForURL((url) => !url.pathname.includes('/login'), {
        timeout: 15_000,
        waitUntil: 'commit',
    });
}

/**
 * End the browser's session as the idle limit does (spec fn-s, scenarios
 * 11 and 12): its session cookie (`…SID`) removed, its "Keep me logged in"
 * cookie (`remember_web_…`) kept. Returns whether a remember cookie is
 * still held, for the caller to read against the box it signed in with.
 */
async function endSession(context) {
    const before = await context.cookies();
    const session = before.filter((cookie) => /SID$/.test(cookie.name));
    expect(session.length, 'the browser holds a session cookie').toBe(1);
    await context.clearCookies({name: session[0].name});
    const after = await context.cookies();
    expect(after.map((cookie) => cookie.name)).not.toContain(session[0].name);
    return after.some((cookie) => /^remember_web_/.test(cookie.name));
}

/**
 * Collect what fails on the server (a 5xx answer) or in the page's own
 * script (an uncaught error) while the page is open; each is a finding of
 * its own, whether or not the screen shows anything.
 */
function watchFailures(page, label, failures) {
    page.on('response', (response) => {
        if (response.status() >= 500) {
            failures.push(`${label}: ${response.status()} ${response.request().method()} ${response.url()}`);
        }
    });
    page.on('pageerror', (error) => {
        failures.push(`${label}: page error ${error.message}`);
    });
    return page;
}

/** The profile is open, signed in: its heading, on a `/user/profile` address, no Login form. */
async function expectProfileOpen(page, profile) {
    await expect(profile.heading).toBeVisible({timeout: 30_000});
    await expect(page).toHaveURL(/\/user\/profile/);
    await expect(page.locator('form#login')).toHaveCount(0);
}

/** The Press Manager's Dashboard, signed in: the editorial view, no Login form. */
async function expectEditorialDashboard(page) {
    await expect(page).toHaveURL(/\/dashboard\/editorial/);
    await expect(page.getByRole('heading', {name: /Assigned to me/})).toBeVisible({timeout: 20_000});
    await expect(page.locator('form#login')).toHaveCount(0);
}

test.describe('Login & sessions (U1)', () => {
    test.beforeEach(async ({}, testInfo) => testInfo.setTimeout(180_000));

    test('S1: sign in and land on the Dashboard', async ({ompApi, freshPage}, testInfo) => {
        // A site that also hosts a second press (no users: it exists to make
        // the site multi-press, spec fn-s).
        const tag = makeTag(testInfo, 'u1s1');
        await ompApi.createContext({tag});
        const secondPressName = `Scratch context ${tag}`;

        const page = await freshPage();
        // Nothing reaches the site on a browser-refused submission: count the
        // sign-in requests; the wrong-password submission below is the
        // positive control that bounds the read (the counter then moves).
        let signInRequests = 0;
        page.on('request', (request) => {
            if (/\/login\/signIn$/.test(request.url())) signInRequests += 1;
        });
        await page.goto(loginUrl(PK));
        await expect(page.getByRole('heading', {name: 'Login'})).toBeVisible();

        // An empty box: the browser's own required-field refusal.
        const passwordInput = page.locator('input#password');
        await expect(passwordInput).toHaveAttribute('required', '');
        await page.locator('input#username').fill(EDITOR.username);
        await page.locator('form#login button[type="submit"]').click();
        await expect(page).toHaveURL(loginUrl(PK));
        expect(await passwordInput.evaluate((el) => el.validity.valueMissing)).toBe(true);
        expect(await passwordInput.evaluate((el) => el.matches(':invalid'))).toBe(true);
        await expect(page.locator('input#username')).toHaveValue(EDITOR.username);

        // Wrong password: one generic sentence, username kept.
        await submitLoginForm(page, EDITOR.username, 'not-the-password');
        await expect(page.getByText(MSG.genericError)).toBeVisible();
        await expect(page.locator('input#username')).toHaveValue(EDITOR.username);
        expect(signInRequests, 'the empty box sent nothing; the wrong password sent one').toBe(1);

        // Correct password, "Keep me logged in" unticked: lands on the
        // editorial dashboard.
        await keepMeLoggedIn(page).uncheck();
        await expect(keepMeLoggedIn(page)).not.toBeChecked();
        await passwordInput.evaluate((el) => el.removeAttribute('maxlength'));
        await passwordInput.fill(EDITOR.password);
        await page.locator('form#login button[type="submit"]').click();
        await page.waitForURL(/\/dashboard\/editorial/, {
            timeout: 15_000,
            waitUntil: 'commit',
        });
        await expect(
            page.getByRole('heading', {name: /Assigned to me/})
        ).toBeVisible({timeout: 20_000});

        // The Login page while signed in: the Dashboard instead of the form.
        await page.goto(loginUrl(PK));
        await expect(page).toHaveURL(/\/dashboard\/editorial/);
        await expect(
            page.getByRole('heading', {name: /Assigned to me/})
        ).toBeVisible({timeout: 20_000});
        await expect(page.locator('form#login')).toHaveCount(0);

        // A browser restart: a fresh context carrying only the expiry-dated
        // cookies of the signed-in one opens the Dashboard address signed in.
        const kept = await persistentCookies(page.context());
        expect(kept.length, 'the sign-in left a cookie that survives a restart').toBeGreaterThan(0);
        const restarted = await freshPage(null, {cookies: kept});
        await restarted.goto(editorialUrl(PK));
        await expect(restarted).toHaveURL(/\/dashboard\/editorial/);
        await expect(
            restarted.getByRole('heading', {name: /Assigned to me/})
        ).toBeVisible({timeout: 20_000});
        await expect(restarted.locator('form#login')).toHaveCount(0);

        // The Editor's row on Users & Roles: Press Manager, the "Current
        // Users" table searched by the Editor's name (the row settled by
        // the list's own response): the row, its "Roles" cell naming the
        // Editor's role, under six columns, none of them a last-login date
        // (Side effects).
        const managerPage = await freshPage(MANAGER);
        await managerPage.goto(usersScreenUrl(PK));
        await searchUsers(managerPage, 'Diana');
        const editorRow = userRow(managerPage, 'editor.diana@mail.test');
        await expect(editorRow).toBeVisible();
        await expect(editorRow).toContainText('Diana Editor');
        await expect(editorRow).toContainText('Press editor');
        await expect(usersColumnHeaders(managerPage)).toHaveText([
            'Name',
            'Email',
            'Roles',
            'Start Date',
            'Affiliation',
            'More Actions',
        ]);

        // The site-level Login page: sign out, the site's own homepage,
        // "Login" at its top right, the same form; sign in: the site home
        // page (the press list), not the Dashboard (Rule 3).
        await logoutFromMenu(page);
        await openSiteLogin(page);
        await submitLoginForm(page, EDITOR.username, EDITOR.password);
        await page.waitForURL((url) => !url.pathname.includes('/login'), {
            timeout: 15_000,
            waitUntil: 'commit',
        });
        await expect(page).toHaveURL(/\/index\.php\/index\/en(\/index)?$/);
        await expect(page.getByText(secondPressName)).toBeVisible();
        await expect(page).not.toHaveURL(/dashboard/);

        // Control: the Reader lands on the press home page, not the Dashboard.
        await page.goto(`/index.php/${PK}/login/signOut`);
        await page.goto(loginUrl(PK));
        await submitLoginForm(page, READER.username, READER.password);
        await page.waitForURL((url) => !url.pathname.includes('/login'), {
            timeout: 15_000,
            waitUntil: 'commit',
        });
        await expect(page).toHaveURL(new RegExp(`/index\\.php/${PK}/en(/index)?$`));
        await expect(page).toHaveTitle('Public Knowledge Press');
        await expect(page).not.toHaveURL(/dashboard/);
    });

    test('S2: sign out', async ({freshPage}) => {
        const page = await freshPage(EDITOR);
        // The same account signed in in a second browser (context).
        const secondBrowser = await freshPage(EDITOR);
        // A Reader signed in in a third browser, on the press home page,
        // the public header naming the Reader at its top right (the signed-in
        // read the signed-out one below is measured against).
        const thirdBrowser = await freshPage(READER);
        await expect(thirdBrowser).toHaveURL(new RegExp(`/index\\.php/${PK}/en(/index)?$`));
        await expect(thirdBrowser).toHaveTitle('Public Knowledge Press');
        await expect(publicUserName(thirdBrowser, READER.username)).toBeVisible();
        await expect(publicUserMenu(thirdBrowser).getByRole('link', {name: 'Login', exact: true})).toHaveCount(0);

        // User menu (top-right initials) → Logout → back on the Login page.
        const nav = await openUserMenu(page);
        await nav.getByRole('link', {name: 'Logout', exact: true}).click();
        await page.waitForURL(/\/login/, {timeout: 15_000});
        await expect(page.locator('form#login')).toBeVisible();

        // The departed account's EMAIL is prefilled — even though the sign-in
        // above used the username (Rule 6).
        await expect(page.locator('input#username')).toHaveValue(
            'editor.diana@mail.test'
        );

        // The second browser: still signed in; the sign-out ended only the
        // first browser's session (Rule 6).
        await secondBrowser.goto(editorialUrl(PK));
        await expect(secondBrowser).toHaveURL(/\/dashboard\/editorial/);
        await expect(
            secondBrowser.getByRole('heading', {name: /Assigned to me/})
        ).toBeVisible({timeout: 20_000});
        await expect(secondBrowser.locator('form#login')).toHaveCount(0);

        // The public header's "Logout", a Reader: the user menu under the
        // Reader's username → "Logout" → the Login page, "Username or Email"
        // holding the Reader's email although the sign-in used the username;
        // both menus sign out the same way (Rule 6).
        await logoutFromPublicMenu(thirdBrowser, READER.username);
        await expect(thirdBrowser).toHaveURL(/\/login/);
        await expect(thirdBrowser.getByLabel(/Username or Email/)).toHaveValue('reader.rosa@mail.test');
        // Signed out: the press home page's header now offers "Login" and
        // names no one (the username button read above is the control).
        await thirdBrowser.goto(pressHomeUrl(PK));
        await expect(publicUserMenu(thirdBrowser).getByRole('link', {name: 'Login', exact: true})).toBeVisible();
        await expect(publicUserMenu(thirdBrowser)).not.toContainText(READER.username);

        // Control: a dashboard address now shows the Login page, not the
        // dashboard (not the bare "dashboard" address, unasserted).
        await page.goto(editorialUrl(PK));
        await expectLoginPage(page);
    });

    test('S3: a bookmarked private page waits for sign-in', async ({ompApi, freshPage}, testInfo) => {
        const tag = makeTag(testInfo, 'u1s3');
        const seeded = await seedMonograph(ompApi, tag);
        const workflowPath = `/index.php/${PK}/en/dashboard/editorial?workflowSubmissionId=${seeded.submissionId}`;

        // Signed out, the workflow address shows the plain Login page instead.
        const page = await freshPage();
        await page.goto(workflowPath);
        await expect(page).toHaveURL(/\/login/);
        await expect(page.locator('form#login')).toBeVisible();

        // Control: it is the plain form; nothing on it names the submission
        // being held (Rule 4). The Login page opened by its own address in
        // another signed-out browser is the measure: the held page reads
        // the same, word for word, and carries neither the title nor the
        // submission's number.
        const plainPage = await freshPage();
        await plainPage.goto(loginUrl(PK));
        await expect(plainPage.locator('form#login')).toBeVisible();
        const plainText = await loginPageBody(plainPage).innerText();
        expect(plainText).toContain('Username or Email');
        await expect(page.getByRole('heading', {name: 'Login'})).toBeVisible();
        await expect(loginPageBody(page)).toHaveText(plainText, {useInnerText: true});
        await expect(loginPageBody(page)).not.toContainText(`Submission ${tag}`, {
            useInnerText: true,
        });
        await expect(loginPageBody(page)).not.toContainText(String(seeded.submissionId), {
            useInnerText: true,
        });

        // Signing in continues straight to the held submission, not to the
        // dashboard's default view.
        await submitLoginForm(page, EDITOR.username, EDITOR.password);
        await page.waitForURL(
            new RegExp(`workflowSubmissionId=${seeded.submissionId}`),
            {timeout: 15_000, waitUntil: 'commit'}
        );
        const modal = await awaitWorkflow(page);
        await expect(modal.getByText(`Submission ${tag}`).first()).toBeVisible();

        // The Dashboard address: "Logout" in the user menu, then the press's
        // Dashboard address that ends at the word "dashboard" (the monthly
        // "Outstanding editorial tasks" email's link): the Login page; the
        // sign-in there lands on the Dashboard (Rule 4).
        await logoutFromMenu(page);
        await page.goto(dashboardUrl(PK));
        await expectLoginPage(page);
        await submitLoginForm(page, EDITOR.username, EDITOR.password);
        await page.waitForURL(/\/dashboard\/editorial/, {timeout: 15_000, waitUntil: 'commit'});
        await expect(page.getByRole('heading', {name: /Assigned to me/})).toBeVisible({timeout: 20_000});
        await expect(page.locator('form#login')).toHaveCount(0);

        // The same address, other roles: each signs in on the Login page it
        // brings up and lands where the role points: an Author on My
        // Submissions, a Reviewer on Review Assignments, a Reader on the
        // press home page (Rule 4).
        for (const [account, list] of [[AUTHOR, 'mySubmissions'], [REVIEWER, 'reviewAssignments']]) {
            await logoutFromMenu(page);
            await page.goto(dashboardUrl(PK));
            await expectLoginPage(page);
            await submitLoginForm(page, account.username, account.password);
            await page.waitForURL(new RegExp(`/${PK}/(en/)?dashboard/${list}`), {timeout: 15_000, waitUntil: 'commit'});
            await expect(userNav(page).locator('> button')).toHaveAccessibleName(new RegExp(account.username));
            await expect(page.locator('form#login')).toHaveCount(0);
        }
        await logoutFromMenu(page);
        await page.goto(dashboardUrl(PK));
        await expectLoginPage(page);
        await submitLoginForm(page, READER.username, READER.password);
        await page.waitForURL(new RegExp(`/index\\.php/${PK}/(en/)?(index)?$`), {timeout: 15_000, waitUntil: 'commit'});
        await expect(page).toHaveTitle(PK_NAME);
        await expect(publicUserName(page, READER.username)).toBeVisible();
        await expect(userNav(page)).toHaveCount(0);

        // The address of a tab inside a settings page: signed out, the Login
        // page; the Press Manager signs in and Settings › Website opens on
        // its first tab, not on "Setup" (Rule 4).
        await logoutFromPublicMenu(page, READER.username);
        await page.goto(`/index.php/${PK}/management/settings/website#setup/privacy`);
        await expectLoginPage(page);
        await submitLoginForm(page, MANAGER.username, MANAGER.password);
        await page.waitForURL(/\/management\/settings\/website/, {timeout: 15_000, waitUntil: 'commit'});
        await expect(page.getByRole('heading', {name: 'Website Settings', level: 1})).toBeVisible({timeout: 20_000});
        const websiteTabs = page.getByRole('main').getByRole('tablist').first().getByRole('tab');
        await expect(websiteTabs).toHaveText([/^\s*Appearance\s*$/, /^\s*Setup\s*$/, /^\s*Plugins\s*$/]);
        await expect(websiteTabs.nth(0)).toHaveAttribute('aria-selected', 'true');
        await expect(websiteTabs.nth(1)).toHaveAttribute('aria-selected', 'false');

        // The address behind "Logout as", typed after a "Logout": the Login
        // page (Rule 15).
        await logoutFromMenu(page);
        await page.goto(signOutAsUserUrl(PK));
        await expectLoginPage(page);
    });

    test('S4: recover a forgotten password', async ({ompApi, pkpMail, freshPage}, testInfo) => {
        const tag = makeTag(testInfo, 'u1s4');
        const actor = await seedResetActor(ompApi, tag);
        const newPassword = 'Recovered1';
        const otherPassword = 'Recovered2';
        const loginAsAddress = signInAsUserUrl(actor.contextPath, actor.readerId);

        // The same account signed in in a second browser before the reset.
        const secondBrowser = await freshPage({
            username: actor.username,
            password: actor.password,
            contextPath: actor.contextPath,
        });
        await expect(secondBrowser).toHaveURL(/\/dashboard\/mySubmissions/);

        // An address no account holds: the same confirmation sentence.
        const page = await freshPage();
        await page.goto(loginUrl(actor.contextPath));
        await requestReset(page, 'nobody@mail.test');

        // The account's address: the same answer; the email arrives from the
        // site's contact address, and nothing for nobody@mail.test (read
        // after the account's own email arrived, which bounds the silence).
        await page.getByRole('main').getByRole('link', {name: 'Login', exact: true}).click();
        await expect(page.locator('form#login')).toBeVisible();
        await requestReset(page, actor.email);
        const {link, summary} = await readResetLink(pkpMail, actor.email);
        expect(summary.From.Address).toBe(SITE_CONTACT_EMAIL);
        await pkpMail.expectNone({
            to: 'nobody@mail.test',
            contains: tag,
            afterControl: {to: actor.email, subject: 'Password Reset Confirmation'},
        });

        // "Reset Password": the emailed link opens the form, its browser tab
        // reading "Reset Password | {press name}" (Fields).
        await page.goto(link);
        const reset = new ResetPasswordPage(page);
        await reset.expectForm(actor.pressName);

        // Leaving the form half filled: the browser's own question about
        // leaving; left, the Login page shows; the emailed link opens the
        // form again (Fields).
        await reset.leaveHalfFilled(newPassword, loginUrl(actor.contextPath));
        await expectLoginPage(page);
        await page.goto(link);
        await reset.expectForm(actor.pressName);

        // Passwords the form refuses: both boxes empty, in the browser,
        // nothing sent; one under the minimum and two different entries, by
        // the site, each sent once (the positive control). The tab's name
        // and the heading after those two are A11's, not read here.
        expect(await reset.saveEmpty(), 'the empty form sent nothing').toEqual([]);
        const resetPosts = countPosts(page, '/login/updateResetPassword');
        await reset.save('Ab-12');
        await reset.expectRefused(MSG.tooShort);
        expect(resetPosts).toHaveLength(1);
        await reset.save(newPassword, otherPassword);
        await reset.expectRefused(MSG.noMatch);
        expect(resetPosts).toHaveLength(2);

        // The new password saved; its "Login" link opens the Login page, so
        // the browser is still signed out (Rules 1, 9).
        await reset.save(newPassword);
        await reset.expectUpdated();
        await reset.loginLink.click();
        await expectLoginPage(page);

        // The second browser: its next navigation shows the Login page; that
        // session ended when the new password was saved (Rule 9).
        await secondBrowser.goto(mySubmissionsUrl(actor.contextPath));
        await expectLoginPage(secondBrowser);

        // The new password on the Login page that "Login" opened: lands where
        // an ordinary sign-in would (an author: My Submissions).
        await submitLoginForm(page, actor.username, newPassword);
        await page.waitForURL(/\/dashboard\/mySubmissions/, {timeout: 15_000, waitUntil: 'commit'});
        await expectOwnSession(page);

        // Login As by address, as an Author: the access-denied page and
        // nothing of the refused screen (the session stays the author's own).
        await page.goto(loginAsAddress);
        await expect(page).toHaveURL(/user\/authorizationDenied/);
        await expect(accessDeniedMessage(page)).toBeVisible();
        await expect(page.locator('form#login')).toHaveCount(0);
        await expect(publicUserName(page, actor.username)).toBeVisible();
        await expect(page.getByText(`rdr${tag}`)).toHaveCount(0);
        await page.goto(mySubmissionsUrl(actor.contextPath));
        await expect(page).toHaveURL(/\/dashboard\/mySubmissions/);
        await expect(userNav(page).locator('> button')).toHaveAccessibleName(new RegExp(actor.username));
        await expectOwnSession(page);

        // The same address, signed out: the Login page instead (Rule 17).
        await logoutFromMenu(page);
        await page.goto(loginAsAddress);
        await expectLoginPage(page);
        await expect(accessDeniedMessage(page)).toHaveCount(0);

        // Control: the old password now fails with the generic error.
        await submitLoginForm(page, actor.username, actor.password);
        await expect(page.getByText(MSG.genericError)).toBeVisible();
        await expectLoginPage(page);
    });

    test('S5: a stale or altered reset link is refused', async ({ompApi, pkpMail, freshPage}, testInfo) => {
        const tag = makeTag(testInfo, 'u1s5');
        // The second Author, and the account it is merged into.
        const gone = `gone${tag}`;
        const kept = `kept${tag}`;
        const actor = await seedResetActor(ompApi, tag, [gone, kept]);
        const newPassword = `newpw${tag}`;

        // The second Author's link opens the form while the account stands;
        // then the Site Administrator merges the account into another ("Merge
        // User" in the "Settings wizard" › "Users" list), so that its
        // username no longer exists (Given).
        const page = await freshPage();
        const goneLink = await requestResetLink(page, pkpMail, {contextPath: tag, email: `${gone}@mail.test`});
        await page.goto(goneLink);
        const reset = new ResetPasswordPage(page);
        await reset.expectForm(actor.pressName);
        const adminPage = await freshPage({...ADMIN, contextPath: tag});
        const users = await openWizardUsers(adminPage, tag);
        await users.chooseAction(gone, 'Merge User');
        const merge = new MergeUserWindow(adminPage, {title: 'Merge User'});
        await merge.expectOpen();
        await merge.mergeInto(kept);
        expect((await merge.confirm()).ok()).toBe(true);
        await merge.expectClosed();
        await expect(users.row(gone)).toHaveCount(0);
        await expect(users.row(kept)).toHaveCount(1);

        const link = await requestResetLink(page, pkpMail, actor);

        // Use the link once (password change), then sign in — either kills it.
        await completeReset(page, link, newPassword, actor.pressName);
        await signIn(page, {
            username: actor.username,
            password: newPassword,
            contextPath: actor.contextPath,
        });

        // The link while signed in: the Author's home instead of the form.
        await page.goto(link);
        await expectMySubmissions(page, actor.username);
        await expect(reset.heading).toHaveCount(0);
        await expect(reset.passwordInput).toHaveCount(0);

        // The link after the change: "Logout" in the user menu, then the used
        // link answers the dead-link page, with a way back.
        await logoutFromMenu(page);
        await page.goto(link);
        await reset.expectStaleLink();

        // Press it: the lost-password page, asking for "Registered user's
        // email" (Rule 10); the refusal sentence is gone.
        await reset.wayBack.click();
        await expectLostPasswordForm(page);
        await expect(reset.staleLink).toHaveCount(0);

        // A link with a mangled code answers the same.
        const mangled = link.replace(/confirm=[0-9a-f]{8}/, 'confirm=deadbeef');
        expect(mangled).not.toBe(link);
        await page.goto(mangled);
        await reset.expectStaleLink();

        // A username that no longer exists: the lost-password page directly,
        // not the page the mangled code just showed (Rule 10).
        await page.goto(goneLink);
        await expectLostPasswordForm(page);
        await expect(reset.staleLink).toHaveCount(0);
        await expect(reset.passwordInput).toHaveCount(0);

        // Control: a fresh request's link opens "Reset Password" (Rule 9);
        // the refusal was the stale link's own.
        const freshLink = await requestResetLink(page, pkpMail, {...actor, nth: 2});
        expect(freshLink).not.toBe(link);
        await page.goto(freshLink);
        await reset.expectForm(actor.pressName);
    });

    test('S6: forced password change at first sign-in', async ({ompApi, pkpMail, freshPage}, testInfo) => {
        // A scratch press with a throwaway Editor and Author and a
        // submission in review; the seeded press beside it makes the site
        // multi-press (spec fn-s). "nova", "orin" and "pell", their addresses,
        // Changed1 / Changed2 are tagged per run.
        const tag = makeTag(testInfo, 'u1s6');
        const editor = {username: `ed${tag}`, password: `ed${tag}ed${tag}`, contextPath: tag};
        const authorUsername = `au${tag}`;
        const nova = {
            givenName: `Nova${tag}`,
            username: `nova${tag}`,
            email: `nova${tag}@mail.test`,
            newPassword: `Changed1${tag}`,
        };
        const orin = {
            givenName: `Orin${tag}`,
            username: `orin${tag}`,
            email: `orin${tag}@mail.test`,
            newPassword: `Changed2${tag}`,
        };
        const pell = {
            givenName: `Pell${tag}`,
            username: `pell${tag}`,
            email: `pell${tag}@mail.test`,
            skipEmail: true,
        };
        await ompApi.createContext({
            tag,
            users: [
                {username: editor.username, roles: ['editor'], givenName: `Ed${tag}`, familyName: 'Editor'},
                {username: authorUsername, roles: ['author'], givenName: `Au${tag}`, familyName: 'Author'},
            ],
        });
        const seeded = await ompApi.createSubmission({
            tag: `${tag}s`,
            context: tag,
            submitter: authorUsername,
            decisions: ['sendExternalReview'],
        });

        // "Create New Reviewer": the Editor creates nova, orin and pell the
        // same way, each with a throwaway address, the third with "Do not
        // send email to Reviewer." ticked.
        const editorPage = await freshPage(editor);
        await editorPage.goto(
            `/index.php/${tag}/en/dashboard/editorial?workflowSubmissionId=${seeded.submissionId}`
        );
        const modal = await awaitWorkflow(editorPage);
        await createNewReviewer(editorPage, modal, nova);
        await createNewReviewer(editorPage, modal, orin);
        await createNewReviewer(editorPage, modal, pell);

        // The registration email: nova's and orin's each deliver a username
        // and a generated password; none arrives for pell (Rule 11a), read
        // after the other two and once more at the test's end.
        const novaMail = await readReviewerCredentials(pkpMail, nova.email, scratchPressName(tag));
        expect(novaMail.username).toBe(nova.username);
        expect(novaMail.password).toBeTruthy();
        const orinMail = await readReviewerCredentials(pkpMail, orin.email, scratchPressName(tag));
        expect(orinMail.username).toBe(orin.username);
        expect(orinMail.password).toBeTruthy();
        expect(orinMail.password).not.toBe(novaMail.password);
        expect(await pkpMail.count({to: pell.email})).toBe(0);

        // Signing in with them, on the press's Login page, with nova's:
        // "Change Password" instead of landing anywhere.
        const reviewerPage = await freshPage();
        await reviewerPage.goto(loginUrl(tag));
        await submitLoginForm(reviewerPage, novaMail.username, novaMail.password);
        const change = new ChangePasswordPage(reviewerPage);
        await change.expectForm(nova.username);
        await expect(reviewerPage).toHaveURL(new RegExp(`/index\\.php/${tag}/`));
        await expect(userNav(reviewerPage)).toHaveCount(0);

        // "Change Password": the emailed password as current and Changed1
        // twice, "OK": signed in, on the Dashboard's "Action Required by me"
        // view, the landing the reviewer role earns (Rules 3, 11).
        await change.change(novaMail.password, nova.newPassword);
        await expectActionRequiredByMe(reviewerPage);
        await expectOwnSession(reviewerPage);

        // The site-level Login page, the second reviewer: "Logout" in the
        // user menu, the site's own homepage, "Login" at its top right;
        // orin's emailed username and password: "Change Password" there too.
        await logoutFromMenu(reviewerPage);
        await openSiteLogin(reviewerPage);
        await submitLoginForm(reviewerPage, orinMail.username, orinMail.password);
        await change.expectForm(orin.username);
        await expect(reviewerPage).toHaveURL(/\/index\.php\/index\//);

        // The emailed password and Changed2, "OK": signed in, on the site
        // home page (the press list), not the Dashboard (Rule 11). The
        // public user menu naming orin is the signed-in read.
        await change.change(orinMail.password, orin.newPassword);
        await expectSiteHome(reviewerPage, orin.username, scratchPressName(tag));
        await expect(change.form).toHaveCount(0);

        // Control: "Logout" in the user menu, then on the press's Login
        // page nova with Changed1: a normal sign-in, the Dashboard with no
        // "Change Password" form.
        await logoutFromPublicMenu(reviewerPage, orin.username);
        await reviewerPage.goto(loginUrl(tag));
        await submitLoginForm(reviewerPage, nova.username, nova.newPassword);
        await expectActionRequiredByMe(reviewerPage);
        await expect(reviewerPage).not.toHaveURL(/changePassword/);
        await expect(change.form).toHaveCount(0);
        await expect(change.heading).toHaveCount(0);
        await expectOwnSession(reviewerPage);
        expect(await pkpMail.count({to: pell.email})).toBe(0);
    });

    test('S7: administrator impersonates a user and returns', async ({freshPage}) => {
        // The Author is Bea Author: her initials, "BA", differ from the
        // administrator's ("AA", the installer's "admin admin"; Alex
        // Author's are "AA" too), so the top bar's two sets of initials
        // can be told apart.
        const AUTHOR = {username: 'author.bea', name: 'Bea Author', given: 'Bea', initials: 'BA'};
        // Fresh sign-in: impersonation migrates the session it runs in.
        const page = await freshPage(ADMIN);

        // The user menu before impersonating: it offers "Logout"; the link
        // behind it is the sign-out address (Rule 15), copied now.
        const navBefore = await openUserMenu(page);
        const signOutAddress = await logoutLink(navBefore).getAttribute('href');
        expect(signOutAddress).toMatch(/\/login\/signOut$/);
        // The menu's own list ends "Edit Profile", "Logout"; the top bar
        // shows one set of initials, the administrator's, not muted (the
        // controls for the reads taken while impersonating).
        await expect(userMenuEntries(navBefore)).toHaveText(['Edit Profile', 'Logout']);
        await closeUserMenu(page);
        await expect(userNavAvatars(page)).toHaveCount(1);
        await expect(userNavAvatars(page).first()).not.toHaveClass(AVATAR.muted);
        const ownInitials = (await userNavAvatars(page).first().innerText()).trim();
        expect(ownInitials).toMatch(/^\S{1,3}$/);
        const ownLook = await avatarLook(userNavAvatars(page).first());

        // The administrator's own row on Users & Roles offers no "Login As";
        // "Edit" is the positive control (the menu rendered).
        await page.goto(usersScreenUrl(PK));
        await searchUsers(page, 'admin');
        const ownRow = userRow(page, 'admin@mail.test');
        await expect(ownRow).toBeVisible();
        const ownMenu = await openUserRowMenu(page, ownRow);
        await expect(ownMenu.filter({hasText: 'Edit'})).toBeVisible();
        await expect(ownMenu.filter({hasText: 'Login As'})).toHaveCount(0);
        await closeUserRowMenu(ownRow);

        // "Login As" on an Author's row: the dialog warns, verbatim, with OK
        // and Cancel.
        await searchUsers(page, AUTHOR.given);
        const row = userRow(page, AUTHOR.name);
        await expect(row).toBeVisible();
        await (await openUserRowMenu(page, row)).filter({hasText: 'Login As'}).click();
        const dialog = await expectLoginAsDialog(page);

        // Cancel: the dialog closes; still the administrator's own session.
        await dialog.getByRole('button', {name: 'Cancel'}).click();
        await expect(dialog).toHaveCount(0);
        await expect(page).toHaveURL(/management\/settings\/access/);
        await expectOwnSession(page);

        // OK: the browser is now the Author's session: their name, their My
        // Submissions; the user menu says who is being worn and offers no
        // plain "Logout", only "Logout as {author}".
        await (await openUserRowMenu(page, row)).filter({hasText: 'Login As'}).click();
        await confirmLoginAsDialog(page);
        await page.waitForURL(/\/dashboard\/mySubmissions/, {
            timeout: 20_000,
            waitUntil: 'commit',
        });
        await expect(
            page.getByRole('link', {name: 'My Submissions as Author'})
        ).toBeVisible({timeout: 20_000});
        await expect(page.getByRole('heading', {name: /Active submissions/})).toBeVisible();
        // The top bar: the administrator's initials, muted, with the
        // Author's overlaid in a warning color (Rule 13). The button names
        // both accounts, the administrator first; the first initials are
        // the ones read before, now in the muted text color; the second
        // sit over them on the warning background.
        await expect(userNav(page).locator('> button')).toHaveAccessibleName(/admin.*author\.bea/);
        const avatars = userNavAvatars(page);
        await expect(avatars).toHaveCount(2);
        await expect(avatars.nth(0)).toHaveText(ownInitials);
        await expect(avatars.nth(0)).toHaveClass(AVATAR.muted);
        await expect(avatars.nth(0)).not.toHaveClass(AVATAR.warning);
        await expect(avatars.nth(1)).toHaveText(AUTHOR.initials);
        expect(AUTHOR.initials).not.toBe(ownInitials);
        await expect(avatars.nth(1)).toHaveClass(AVATAR.warning);
        await expect(avatars.nth(1)).not.toHaveClass(AVATAR.muted);
        const mutedLook = await avatarLook(avatars.nth(0));
        const overlaidLook = await avatarLook(avatars.nth(1));
        expect(mutedLook.color, 'the administrator\'s initials changed color: muted').not.toBe(ownLook.color);
        expect(mutedLook.background).toBe(ownLook.background);
        expect(overlaidLook.background, 'the Author\'s initials stand on another color').not.toBe(mutedLook.background);
        expect(overlaidLook.position).toBe('absolute');
        expect(
            overlaidLook.left < mutedLook.right && overlaidLook.right > mutedLook.left &&
                overlaidLook.top < mutedLook.bottom && overlaidLook.bottom > mutedLook.top,
            'the Author\'s initials overlap the administrator\'s'
        ).toBe(true);

        // The user menu: "You are currently logged in as {author}" with a
        // "Logout as {author}" link, the same link a second time after
        // "Edit Profile", where "Logout" stood, and no plain "Logout".
        await expectImpersonating(page, AUTHOR.username);
        const nav = await openUserMenu(page);
        const logoutAsLinks = nav.getByRole('link', {name: `Logout as ${AUTHOR.username}`});
        await expect(logoutAsLinks).toHaveCount(2);
        await expect(userMenuEntries(nav)).toHaveText(['Edit Profile', `Logout as ${AUTHOR.username}`]);
        const firstExit = await logoutAsLinks.nth(0).getAttribute('href');
        expect(firstExit).toMatch(/\/login\/signOutAsUser$/);
        await expect(logoutAsLinks.nth(1)).toHaveAttribute('href', firstExit);

        // "Logout as {author}" restores the administrator, no password asked.
        await nav.getByRole('link', {name: `Logout as ${AUTHOR.username}`}).first().click();
        await page.waitForURL(/\/dashboard\/editorial/, {
            timeout: 20_000,
            waitUntil: 'commit',
        });
        await expect(page.locator('form#login')).toHaveCount(0);
        await expectOwnSession(page);
        // The top bar is the administrator's own again: one set of
        // initials, in the color read before impersonating.
        await expect(userNavAvatars(page)).toHaveCount(1);
        await expect(userNavAvatars(page).first()).toHaveText(ownInitials);
        await expect(userNavAvatars(page).first()).not.toHaveClass(AVATAR.muted);
        expect((await avatarLook(userNavAvatars(page).first())).color).toBe(ownLook.color);

        // "Logout as" from the profile: the Author again, "Edit Profile" in
        // the user menu, then "Logout as {author}" there: the
        // administrator's own Dashboard (Rule 15).
        await page.goto(usersScreenUrl(PK));
        await searchUsers(page, AUTHOR.given);
        await loginAsFromUsersRow(page, userRow(page, AUTHOR.name));
        await expectMySubmissions(page, AUTHOR.username);
        await openProfileFromMenu(page);
        const profile = new ProfilePage(page, PK);
        await profile.expectOpen('identity');
        await expect(profile.usernameText()).toContainText(AUTHOR.username);
        await logoutAs(page, AUTHOR.username);
        await expect(userNav(page).locator('> button')).not.toHaveAccessibleName(new RegExp(AUTHOR.username));
        await expectOwnSession(page);

        // A Reader, on the public pages: "Login As" opens the press home
        // page (Rule 3), whose header shows only the Reader's username, the
        // menu under it "Dashboard", "View Profile" and "Logout as
        // {reader}", with no "You are currently logged in as" (Rule 13a);
        // that "Logout as" opens the administrator's own Dashboard.
        await page.goto(usersScreenUrl(PK));
        await searchUsers(page, 'Rosa');
        await loginAsFromUsersRow(page, userRow(page, 'reader.rosa@mail.test'));
        await page.waitForURL(new RegExp(`/index\\.php/${PK}/(en/)?index$`), {timeout: 30_000, waitUntil: 'commit'});
        await expectPublicImpersonation(page, READER.username, ADMIN.username);
        await expect(userNav(page)).toHaveCount(0);
        await logoutAsFromPublicMenu(page, READER.username);
        await expect(userNav(page).locator('> button')).not.toHaveAccessibleName(new RegExp(READER.username));
        await expectOwnSession(page);

        // Control: impersonate the Author again and type the copied sign-out
        // address instead: the Login page, signed out of both identities;
        // Users & Roles then shows the Login page too (Rules 4, 15).
        await page.goto(usersScreenUrl(PK));
        await searchUsers(page, AUTHOR.given);
        await (await openUserRowMenu(page, userRow(page, AUTHOR.name))).filter({hasText: 'Login As'}).click();
        await confirmLoginAsDialog(page);
        await page.waitForURL(/\/dashboard\/mySubmissions/, {
            timeout: 20_000,
            waitUntil: 'commit',
        });
        await expectImpersonating(page, AUTHOR.username);
        await page.goto(signOutAddress);
        await expectLoginPage(page);
        await page.goto(editorialUrl(PK));
        await expectLoginPage(page);
        await page.goto(usersScreenUrl(PK));
        await expectLoginPage(page);
    });

    test('S8: editor impersonates a participant from the Participants panel', async ({ompApi, freshPage}, testInfo) => {
        const tag = makeTag(testInfo, 'u1s8');
        const seeded = await seedMonograph(ompApi, tag, {
            decisions: ['skipInternalReview'],
            reviewRounds: [
                {stage: 'external', reviewers: [{username: 'reviewer.julia', status: 'accepted'}]},
            ],
        });
        const editorialPath = `/index.php/${PK}/en/dashboard/editorial?workflowSubmissionId=${seeded.submissionId}`;
        // A throwaway account holding a role only on a scratch press: out of
        // the Press Manager's reach (spec fn-s).
        const scratchTag = makeTag(testInfo, 'u1s8x');
        const scratch = await ompApi.createContext({
            tag: scratchTag,
            users: [{username: `rdr${scratchTag}`, roles: ['reader']}],
        });
        const outOfReachId = scratch.users.find((user) => user.username === `rdr${scratchTag}`).id;

        // Fresh sign-in: impersonation migrates the session it runs in.
        const page = await freshPage(EDITOR);
        await page.goto(editorialPath);
        let modal = await awaitWorkflow(page);

        // The Reviewers table offers the same row action for reviewers
        // (presence only — driven via its own dialog, then cancelled).
        const reviewerRow = modal
            .locator('[data-cy="reviewer-manager"]')
            .getByRole('row')
            .filter({hasText: 'Julia Reviewer'});
        await reviewerRow.getByRole('button', {name: 'More Actions'}).click();
        await modal
            .locator('[data-cy="reviewer-manager"]')
            .getByRole('menuitem', {name: 'Login As'})
            .click();
        const reviewerDialog = await expectLoginAsDialog(page);
        await reviewerDialog.getByRole('button', {name: 'Cancel'}).click();
        await expect(reviewerDialog).toHaveCount(0);

        // The Editor's own row on the Participants panel offers no "Login As"
        // (Rule 14); the menu's other entries are the positive control.
        const participants = modal.locator('[data-cy="participant-manager"]');
        await participants
            .getByRole('button', {name: /Diana Editor More Actions/})
            .click();
        const ownMenu = participants.getByRole('menuitem');
        await expect(ownMenu.first()).toBeVisible();
        await expect(ownMenu.filter({hasText: 'Login As'})).toHaveCount(0);
        await participants
            .getByRole('button', {name: /Diana Editor More Actions/})
            .click();
        await expect(ownMenu).toHaveCount(0);

        // Participants panel → a Series Editor participant's row → Login As.
        await participants
            .getByRole('button', {name: /Ana Section Editor More Actions/})
            .click();
        await participants.getByRole('menuitem', {name: 'Login As'}).click();
        await confirmLoginAsDialog(page);

        // The browser lands on the SAME submission as that participant…
        await page.waitForURL(
            new RegExp(`dashboard/editorial\\?workflowSubmissionId=${seeded.submissionId}`),
            {timeout: 20_000, waitUntil: 'commit'}
        );
        modal = await awaitWorkflow(page);
        await expectImpersonating(page, 'sectioneditor.ana');

        // …and the Participants panel's own top entry leads back, to the
        // editor's view of the same submission.
        await modal
            .locator('[data-cy="participant-manager"]')
            .getByRole('button', {name: 'Logout as Ana Section Editor'})
            .click();
        await page.waitForURL(
            new RegExp(`dashboard/editorial\\?workflowSubmissionId=${seeded.submissionId}`),
            {timeout: 20_000, waitUntil: 'commit'}
        );
        modal = await awaitWorkflow(page);
        await expect(
            modal.locator('[data-cy="participant-manager"]').getByRole('button', {name: 'Logout as Ana Section Editor'})
        ).toHaveCount(0);
        await expectOwnSession(page);

        // Impersonating the submission's Author instead lands on the author's
        // own My Submissions view, which shows no Participants panel — the
        // way back is the user menu's "Logout as {author}" entry.
        await modal
            .locator('[data-cy="participant-manager"]')
            .getByRole('button', {name: /Alex Author More Actions/})
            .click();
        await modal
            .locator('[data-cy="participant-manager"]')
            .getByRole('menuitem', {name: 'Login As'})
            .click();
        await confirmLoginAsDialog(page);
        await page.waitForURL(
            new RegExp(`dashboard/mySubmissions\\?workflowSubmissionId=${seeded.submissionId}`),
            {timeout: 20_000, waitUntil: 'commit'}
        );
        modal = await awaitWorkflow(page); // positive control: the view renders
        await expect(modal.locator('[data-cy="participant-manager"]')).toHaveCount(0);
        await expectImpersonating(page, AUTHOR.username);
        await logoutAs(page, AUTHOR.username);
        // The Editor is back in their own session, on the same submission,
        // with no password asked (Rule 15): the editor's view of it, the
        // Participants panel there again, the user menu the Editor's own.
        await page.waitForURL(
            new RegExp(`dashboard/editorial\\?workflowSubmissionId=${seeded.submissionId}`),
            {timeout: 20_000, waitUntil: 'commit'}
        );
        modal = await awaitWorkflow(page);
        await expect(modal.getByText(`Submission ${tag}`).first()).toBeVisible();
        await expect(modal.locator('[data-cy="participant-manager"]')).toBeVisible();
        await expect(page.locator('form#login')).toHaveCount(0);
        await expect(userNav(page).locator('> button')).toHaveAccessibleName(/editor\.diana/);
        await expect(userNav(page).locator('> button')).not.toHaveAccessibleName(/author\.alex/);
        await expectOwnSession(page);

        // Press Manager, a hand-built address to an out-of-reach user: the
        // press's Login As address with the scratch reader's number: the
        // Rule 14b refusal, its causes and the link back to the users list.
        const managerPage = await freshPage(MANAGER);
        await managerPage.goto(signInAsUserUrl(PK, outOfReachId));
        await expect(noAdminRightsMessage(managerPage)).toBeVisible();
        // The possible causes, listed: the opening sentence, the two
        // causes, and who can do it instead.
        await expect(noAdminRightsLead(managerPage)).toBeVisible();
        await expect(noAdminRightsCauses(managerPage)).toHaveText(SESSION_MSG.noAdminRightsCauses);
        await expect(noAdminRightsCause(managerPage)).toBeVisible();
        await expect(noAdminRightsRemedy(managerPage)).toBeVisible();
        await expect(usersListLink(managerPage)).toBeVisible();
        await expect(usersListLink(managerPage)).toHaveAttribute(
            'href',
            new RegExp(`/index\\.php/${PK}/(en/)?management/settings/access$`)
        );
        await expect(managerPage).not.toHaveURL(/dashboard/);

        // Control: "Edit" on the Author's row, the number its address ends
        // in, and the same address with that number: it impersonates the
        // Author, and "Logout as {author}" returns the Press Manager
        // (Rules 14, 15); the refusal is the out-of-reach account's alone.
        await managerPage.goto(usersScreenUrl(PK));
        await searchUsers(managerPage, 'Alex');
        const authorId = await editAddressNumber(managerPage, userRow(managerPage, 'author.alex@mail.test'));
        expect(authorId).not.toBe(outOfReachId);
        await managerPage.goto(signInAsUserUrl(PK, authorId));
        await expectMySubmissions(managerPage, AUTHOR.username);
        await expect(noAdminRightsMessage(managerPage)).toHaveCount(0);
        await expectImpersonating(managerPage, AUTHOR.username);
        await logoutAs(managerPage, AUTHOR.username);
        await expect(userNav(managerPage).locator('> button')).toHaveAccessibleName(/manager\.maya/);
        await expectOwnSession(managerPage);
    });

    test('S9: a disabled account is refused at sign-in', async ({ompApi, freshPage}, testInfo) => {
        // Two throwaway Authors of a scratch press, the first disabled with
        // no reason recorded, and an account whose only role there has ended;
        // the seeded press beside it makes the site multi-press (spec fn-s).
        // Passwords are the usernames doubled.
        const tag = makeTag(testInfo, 'u1s9');
        const disabled = {username: `dis${tag}`, password: `dis${tag}dis${tag}`};
        const other = {username: `oth${tag}`, password: `oth${tag}oth${tag}`};
        const manager = {username: `mgr${tag}`, password: `mgr${tag}mgr${tag}`, contextPath: tag};
        const ended = `past${tag}`;
        await ompApi.createContext({
            tag,
            users: [
                {
                    username: disabled.username,
                    roles: ['author'],
                    givenName: `Dis${tag}`,
                    familyName: 'Disabled',
                    disabled: true,
                },
                {username: other.username, roles: ['author'], givenName: `Oth${tag}`, familyName: 'Author'},
                {username: manager.username, roles: ['manager'], givenName: `Mgr${tag}`, familyName: 'Manager'},
                {username: ended, roles: [], pastRoles: [{role: 'author'}]},
            ],
        });
        // The press's own Press Manager, signed in in a second browser.
        const managerPage = await freshPage(manager);

        // Every page the browser comes to rest on, in order: "lands at once"
        // means no stop on a Login page between the press and the landing.
        const page = await freshPage();
        const landings = [];
        page.on('framenavigated', (frame) => {
            if (frame === page.mainFrame()) landings.push(new URL(frame.url()).pathname);
        });
        const landingsSince = (mark) => landings.slice(mark);

        // The disabled Author's correct password, on the press's Login page:
        // the disabled sentence, not the generic one; still the Login page.
        await page.goto(loginUrl(tag));
        await expect(page.locator('form#login')).toBeVisible();
        await submitLoginForm(page, disabled.username, disabled.password);
        await expect(accountDisabledMessage(page)).toBeVisible();
        await expect(page.getByText(MSG.genericError)).toHaveCount(0);
        await expectLoginPage(page);

        // The other Author, next, in the same browser: lands at once on My
        // Submissions (an Author's Dashboard landing, Rule 3), the browser
        // never resting on a Login page on the way.
        let mark = landings.length;
        await submitLoginForm(page, other.username, other.password);
        await page.waitForURL(/\/dashboard\/mySubmissions/, {timeout: 15_000, waitUntil: 'commit'});
        await expect(page.getByRole('heading', {name: /Active submissions/})).toBeVisible({
            timeout: 20_000,
        });
        await expect(page.locator('form#login')).toHaveCount(0);
        expect(landingsSince(mark).length, 'the press came to rest somewhere').toBeGreaterThan(0);
        expect(
            landingsSince(mark).filter((path) => /\/login(\/|$)/.test(path)),
            'no Login page between the press and My Submissions'
        ).toEqual([]);
        await expectOwnSession(page);

        // The site-level Login page: "Logout" in the user menu, the site's
        // own homepage, "Login" at its top right; the disabled Author's
        // correct password gets the same answer there.
        await logoutFromMenu(page);
        await openSiteLogin(page);
        await submitLoginForm(page, disabled.username, disabled.password);
        await expect(accountDisabledMessage(page)).toBeVisible();
        await expect(page.getByText(MSG.genericError)).toHaveCount(0);
        await expect(page).toHaveURL(/\/index\.php\/index\/en\/login/);

        // Then the other Author: lands at once on the site home page (the
        // press list), not back on the Login page and not on My Submissions
        // (Rule 3); the public user menu naming the Author is the signed-in
        // read.
        mark = landings.length;
        await submitLoginForm(page, other.username, other.password);
        await expectSiteHome(page, other.username, scratchPressName(tag));
        await expect(page).not.toHaveURL(/mySubmissions|dashboard/);
        expect(
            landingsSince(mark).filter((path) => /\/login(\/|$)|dashboard/.test(path)),
            'neither a Login page nor My Submissions between the press and the site home'
        ).toEqual([]);

        // "Login As" on the disabled Author's row: the Press Manager, in the
        // second browser, gets the Author's session on their My Submissions,
        // though the account cannot sign in itself (Rule 14); "Logout as"
        // opens the manager's own Dashboard (Rule 15).
        await managerPage.goto(usersScreenUrl(tag));
        await loginAsFromUsersRow(managerPage, userRow(managerPage, `${disabled.username}@mail.test`));
        await expectMySubmissions(managerPage, disabled.username);
        await expectImpersonating(managerPage, disabled.username);
        await logoutAs(managerPage, disabled.username);
        await expect(userNav(managerPage).locator('> button')).toHaveAccessibleName(new RegExp(manager.username));
        await expectOwnSession(managerPage);

        // "Login As" on an account with no current role: the press home page
        // opens, its header showing only that account's username (Rules 3,
        // 13a, 14); "Logout as" in the menu under it opens the manager's own
        // Dashboard (Rule 15).
        await managerPage.goto(usersScreenUrl(tag));
        await loginAsFromUsersRow(managerPage, userRow(managerPage, `${ended}@mail.test`));
        await managerPage.waitForURL(new RegExp(`/index\\.php/${tag}/(en/)?index$`), {
            timeout: 30_000,
            waitUntil: 'commit',
        });
        await expectPublicImpersonation(managerPage, ended, manager.username);
        await expect(userNav(managerPage)).toHaveCount(0);
        await logoutAsFromPublicMenu(managerPage, ended);
        await expect(userNav(managerPage).locator('> button')).toHaveAccessibleName(new RegExp(manager.username));
        await expectOwnSession(managerPage);

        // Control: "Logout" in the user menu, the press's Login page, the
        // disabled Author with not-the-password: the generic sentence, not
        // the disabled one, which the correct password alone earns.
        await logoutFromPublicMenu(page, other.username);
        await page.goto(loginUrl(tag));
        await submitLoginForm(page, disabled.username, 'not-the-password');
        await expect(page.getByText(MSG.genericError)).toBeVisible();
        await expect(accountDisabledMessage(page)).toHaveCount(0);
        await expectLoginPage(page);
    });

    test('S10: Administration opens with no second password', async ({ompApi, freshPage}, testInfo) => {
        // A scratch press hosted beside the seeded one (Given).
        const tag = makeTag(testInfo, 'u1s10');
        await ompApi.createContext({tag});

        // The Site Administrator signed in on the seeded press; the address
        // Administration opens at, copied from the address bar.
        const page = await freshPage(ADMIN);
        const administration = new AdministrationPage(page);
        const passwordBoxes = page.locator('input[type="password"]');
        await administration.goto();
        const adminAddress = page.url();
        await expect(passwordBoxes).toHaveCount(0);

        // "Hosted Presses": the list opens at once, no password asked,
        // holding the seeded press and the scratch press (Rule 16).
        const hosted = new HostedJournalsPage(page, HOSTED);
        await hosted.gotoFromAdministration();
        await expect(page).toHaveURL(/\/index\/en\/admin\/contexts$/);
        await expect(hosted.row(PK)).toHaveCount(1);
        await expect(hosted.row(tag)).toHaveCount(1);
        await expect(passwordBoxes).toHaveCount(0);

        // "Site Settings" › "Site Setup" › "Settings": the form opens, no
        // password asked, "Minimum password length (characters)" on it.
        const siteSettings = new SiteSettingsPage(page);
        await siteSettings.gotoFromAdministration();
        await expect((await siteSettings.settings()).minPasswordLength).toBeVisible();
        await expect(passwordBoxes).toHaveCount(0);

        // Administration under a press's address: "Access denied.", to the
        // Site Administrator too (Rule 16).
        await page.goto(`/index.php/${PK}/admin`);
        await expect(accessDeniedUnderPress(page)).toBeVisible();
        await expect(administration.panels).toHaveCount(0);

        // A Press Manager, in the second browser, at the copied address: the
        // access-denied page, nothing of Administration on it (Rules 16, 17).
        const managerPage = await freshPage(MANAGER);
        await managerPage.goto(adminAddress);
        await expect(accessDeniedMessage(managerPage)).toBeVisible();
        await expect(publicUserName(managerPage, MANAGER.username)).toBeVisible();
        await expect(new AdministrationPage(managerPage).panels).toHaveCount(0);

        // Control: the seeded press's Dashboard, "Logout", the copied
        // address: the Login page, and here the password is asked; signed
        // in, Administration opens with no password asked again (Rules 4,
        // 16).
        await page.goto(editorialUrl(PK));
        await logoutFromMenu(page);
        await page.goto(adminAddress);
        await expectLoginPage(page);
        await expect(passwordBoxes).toHaveCount(1);
        await expect(administration.panels).toHaveCount(0);
        await submitLoginForm(page, ADMIN.username, ADMIN.password);
        await administration.expectOpen();
        expect(page.url()).toBe(adminAddress);
        await expect(passwordBoxes).toHaveCount(0);
    });

    test('S11: back after the session ended, kept signed in by "Keep me logged in"', async ({ompApi, freshPage}, testInfo) => {
        // A Press Manager and an Author of a scratch press (never a roster
        // account: a remembered sign-in and its ending are the account's
        // own, spec fn-s). Passwords are the usernames doubled.
        const tag = makeTag(testInfo, 'u1s11');
        const manager = {username: `mgr${tag}`, password: `mgr${tag}mgr${tag}`, contextPath: tag};
        const author = {username: `aut${tag}`, givenName: `Aut${tag}`, familyName: 'Author'};
        await ompApi.createContext({
            tag,
            users: [
                {username: manager.username, roles: ['manager'], givenName: `Mgr${tag}`, familyName: 'Manager'},
                {username: author.username, roles: ['author'], givenName: author.givenName, familyName: author.familyName},
            ],
        });

        // The Press Manager signed in on the press's Login page, "Keep me
        // logged in" ticked in the first browser, unticked in the second;
        // each lands on the Dashboard, settled before the session ends.
        const failures = [];
        const ticked = watchFailures(await freshPage(), 'ticked browser', failures);
        const unticked = watchFailures(await freshPage(), 'unticked browser', failures);
        await signInKept(ticked, manager, {remember: true});
        await expectEditorialDashboard(ticked);
        await signInKept(unticked, manager, {remember: false});
        await expectEditorialDashboard(unticked);

        // The Dashboard and "Edit Profile", the session ended in both
        // browsers (session cookie removed, the "Keep me logged in" one
        // kept, which only the ticked sign-in left): in the first browser
        // the Dashboard opens, not the Login page; the user menu's "Edit
        // Profile" opens the profile, and Settings › Users & Roles opens,
        // the Author's row listed (Rule 5a).
        expect(await endSession(ticked.context()), 'the ticked sign-in holds a remember cookie').toBe(true);
        expect(await endSession(unticked.context()), 'the unticked sign-in holds none').toBe(false);
        await ticked.goto(editorialUrl(tag));
        await expectEditorialDashboard(ticked);
        await openProfileFromMenu(ticked);
        const profile = new ProfilePage(ticked, tag);
        await profile.expectOpen('identity');
        await expectProfileOpen(ticked, profile);
        await ticked.goto(usersScreenUrl(tag));
        await expect(ticked).toHaveURL(/\/management\/settings\/access/);
        await expect(ticked.getByRole('heading', {name: 'Users & Roles'})).toBeVisible({timeout: 20_000});
        await searchUsers(ticked, author.givenName);
        await expect(userRow(ticked, `${author.givenName} ${author.familyName}`)).toBeVisible();
        await expect(ticked.locator('form#login')).toHaveCount(0);

        // The press's public header: the Press Manager's username, not
        // "Register" and "Login" (Rule 5a). The signed-out header read the
        // same way in the unticked browser below is the positive control.
        await ticked.goto(pressHomeUrl(tag));
        await expect(publicUserName(ticked, manager.username)).toBeVisible();
        await expect(publicUserMenu(ticked).getByRole('link', {name: 'Register', exact: true})).toHaveCount(0);
        await expect(publicUserMenu(ticked).getByRole('link', {name: 'Login', exact: true})).toHaveCount(0);

        // The Login page's address: the Dashboard instead of the form (Rule 1).
        await ticked.goto(loginUrl(tag));
        await expectEditorialDashboard(ticked);

        // "Login As" on the Author's row, OK in its dialog: the Author's
        // session, on their My Submissions; the user menu reads "You are
        // currently logged in as {author}" (Rules 12, 13, 14).
        await ticked.goto(usersScreenUrl(tag));
        await searchUsers(ticked, author.givenName);
        const visited = await loginAsFromUsersRow(ticked, userRow(ticked, `${author.givenName} ${author.familyName}`));
        expect(visited).toMatch(/\/login\/signInAsUser\/\d+$/);
        await expectMySubmissions(ticked, author.username);
        await expectImpersonating(ticked, author.username);

        // Control: the second browser, unticked: the Dashboard's address
        // shows the Login page (Rule 5a); the press's public header there
        // offers "Register" and "Login" and no username, the positive
        // control for the first browser's header.
        await unticked.goto(editorialUrl(tag));
        await expectLoginPage(unticked);
        await unticked.goto(pressHomeUrl(tag));
        await expect(publicUserMenu(unticked).getByRole('link', {name: 'Register', exact: true})).toBeVisible();
        await expect(publicUserMenu(unticked).getByRole('link', {name: 'Login', exact: true})).toBeVisible();
        await expect(publicUserMenu(unticked)).not.toContainText(manager.username);

        expect(failures, 'no request failed on the server and no page script failed').toEqual([]);
    });

    test('S12: what ends a sign-in kept by "Keep me logged in"', async ({ompApi, freshPage}, testInfo) => {
        // An Author of a scratch press and its own Press Manager (spec fn-s:
        // the body's kept.author@mail.test and Remembered1 stand for an
        // address and a password tagged per run).
        const tag = makeTag(testInfo, 'u1s12');
        const author = {
            username: `aut${tag}`,
            password: `aut${tag}aut${tag}`,
            contextPath: tag,
            givenName: `Aut${tag}`,
            familyName: 'Kept',
        };
        const manager = {username: `mgr${tag}`, password: `mgr${tag}mgr${tag}`, contextPath: tag};
        const newEmail = `kept${tag}@mail.test`;
        const newPassword = `Rem${tag}1`;
        await ompApi.createContext({
            tag,
            users: [
                {username: author.username, roles: ['author'], givenName: author.givenName, familyName: author.familyName},
                {username: manager.username, roles: ['manager'], givenName: `Mgr${tag}`, familyName: 'Manager'},
            ],
        });

        // The Author signed in with "Keep me logged in" ticked in two
        // browsers, on "Edit Profile" in both; the Press Manager signed in
        // in a third.
        const failures = [];
        const first = watchFailures(await freshPage(), 'first browser', failures);
        const second = watchFailures(await freshPage(), 'second browser', failures);
        const third = watchFailures(await freshPage(), 'manager browser', failures);
        await signInKept(first, author, {remember: true});
        await signInKept(second, author, {remember: true});
        await signInKept(third, manager, {remember: true});
        const firstProfile = new ProfilePage(first, tag);
        await firstProfile.goto('contact');
        const secondProfile = new ProfilePage(second, tag);
        await secondProfile.goto('identity');

        // Saving a new email address on the "Contact" tab (a Country picked
        // first: a seeded user has none, seed-facts): the change is
        // requested (U03 Rule 6a). The session ended and the page reloaded:
        // the profile opens, not the Login page (Rule 5a).
        await firstProfile.country().selectOption({label: 'Canada'});
        await firstProfile.email().fill(newEmail);
        await firstProfile.save();
        await expect(firstProfile.pendingEmailNotice()).toBeVisible();
        expect(await endSession(first.context()), 'the ticked sign-in holds a remember cookie').toBe(true);
        await first.reload();
        await expectProfileOpen(first, firstProfile);

        // Changing the password in this browser, on the "Password" tab
        // (U03 Rule 10b): saved; the session ended again and the page
        // reloaded: the profile opens, still signed in (Rule 5a). The
        // boxes' 32-character cap is register A1, lifted, not asserted.
        await firstProfile.open('password');
        for (const box of [firstProfile.currentPassword(), firstProfile.newPassword(), firstProfile.repeatPassword()]) {
            await box.evaluate((el) => el.removeAttribute('maxlength'));
        }
        await firstProfile.fillPasswords({current: author.password, next: newPassword});
        await firstProfile.save();
        await expect(firstProfile.toast).toContainText(SAVED_MESSAGE);
        expect(await endSession(first.context()), 'the remember cookie is still held').toBe(true);
        await first.reload();
        await expectProfileOpen(first, firstProfile);

        // The other browser of that password change: its reload shows the
        // Login page (Rule 5a); on it the Author signs in with the new
        // password, the box ticked: the profile opens (Rule 4).
        await second.reload();
        await expectLoginPage(second);
        await submitKept(second, author.username, newPassword, {remember: true});
        await expectProfileOpen(second, secondProfile);

        // "Logout" in the first browser; its session ended and the
        // profile's address opened again: the Login page (Rules 5a, 6).
        await logoutFromMenu(first);
        await endSession(first.context());
        await first.goto(firstProfile.url());
        await expectLoginPage(first);

        // The other browser of that "Logout": the second browser's session
        // ended, a reload shows the Login page, though its own sign-in had
        // the box ticked, its cookie is still held and nobody pressed
        // "Logout" there (Rules 5a, 6).
        expect(await endSession(second.context()), 'the ticked sign-in holds a remember cookie').toBe(true);
        await second.reload();
        await expectLoginPage(second);

        // Disabling the account: in the second browser, on that Login page,
        // the Author signs in with the new password, the box ticked: the
        // profile opens (Rule 4).
        await submitKept(second, author.username, newPassword, {remember: true});
        await expectProfileOpen(second, secondProfile);
        // Press Manager: Users & Roles, "Disable User" in the Author's row
        // menu, "OK" with no reason typed (U53 Rule 10): the row marked
        // disabled, "Enable User" now offered in its place.
        const list = new UsersListPage(third, tag);
        await list.goto();
        const authorRow = list.row(author.givenName);
        await expect(list.disabledIcon(authorRow)).toHaveCount(0);
        await list.chooseAction(authorRow, 'Disable User');
        const disable = new DisableUserWindow(third, `Disable ${author.givenName} ${author.familyName}`);
        await disable.expectForm();
        await expect(disable.reason).toHaveValue('');
        await disable.ok();
        await expect(list.disabledIcon(authorRow)).toHaveCount(1);
        expect(await list.menuLabels(authorRow)).toContain('Enable User');
        // In the second browser, the session ended and the page reloaded:
        // the Login page (Rule 5a).
        expect(await endSession(second.context()), 'the ticked sign-in holds a remember cookie').toBe(true);
        await second.reload();
        await expectLoginPage(second);

        // Control: on that Login page the Author's new password answers
        // the disabled sentence (Rule 2).
        await submitLoginForm(second, author.username, newPassword);
        await expect(accountDisabledMessage(second)).toBeVisible();
        await expect(second.getByText(MSG.genericError)).toHaveCount(0);
        await expectLoginPage(second);

        expect(failures, 'no request failed on the server and no page script failed').toEqual([]);
    });

    test('S13: the Site Administrator requires a password change with "Edit User"', async ({ompApi, pkpMail, freshPage}, testInfo) => {
        // Two throwaway Authors of a scratch press, the seeded press beside
        // it; Changed3, Changed4 and Recovered3 are tagged per run.
        const tag = makeTag(testInfo, 'u1s13');
        const password = `Old${tag}`;
        const first = `fst${tag}`;
        const second = `snd${tag}`;
        const changed3 = `Changed3${tag}`;
        const changed4 = `Changed4${tag}`;
        const recovered3 = `Recovered3${tag}`;
        await ompApi.createContext({
            tag,
            users: [
                {username: first, password, roles: ['author']},
                {username: second, password, roles: ['author']},
            ],
        });

        // The first Author signed in in a second browser, on My Submissions,
        // before the flag (the account's first sign-in, spec fn-s).
        const earlier = await freshPage({username: first, password, contextPath: tag});
        await expectMySubmissions(earlier, first);

        // "Edit User": both Authors, in the "Settings wizard" › "Users"
        // list, "Change Password" ("User must change password on next log
        // in.") ticked, "OK" (Rule 11a).
        const adminPage = await freshPage(ADMIN);
        const users = await openWizardUsers(adminPage, tag);
        const editUser = new UserDetailsWindow(adminPage, 'Edit User');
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
        // Submissions, with no "Change Password" page (Rule 14).
        await users.chooseAction(first, 'Login As');
        await confirmLoginAsDialog(adminPage);
        await expectMySubmissions(adminPage, first);
        await expectImpersonating(adminPage, first);
        await expect(new ChangePasswordPage(adminPage).form).toHaveCount(0);

        // Administration's address answers with the access-denied page; back
        // on My Submissions, "Logout as" opens the scratch press's
        // Dashboard, in the administrator's own session (Rule 15).
        await adminPage.goto(new AdministrationPage(adminPage).url());
        await expect(accessDeniedMessage(adminPage)).toBeVisible();
        await adminPage.goto(mySubmissionsUrl(tag));
        await logoutAs(adminPage, first);
        await expect(adminPage).toHaveURL(new RegExp(`/index\\.php/${tag}/`));
        await expect(userNav(adminPage).locator('> button')).toHaveAccessibleName(/admin/);
        await expect(userNav(adminPage).locator('> button')).not.toHaveAccessibleName(new RegExp(first));
        await expectOwnSession(adminPage);

        // The second browser, the account flagged: a reload shows My
        // Submissions, still signed in (Rule 11).
        await earlier.reload();
        await expectMySubmissions(earlier, first);

        // Signing in, in a third browser: "Change Password" instead of My
        // Submissions, its browser tab "Change Password | {press name}", its
        // "Login" box holding the username (Rule 11, Fields).
        const page = await freshPage();
        const change = new ChangePasswordPage(page);
        await page.goto(loginUrl(tag));
        await submitLoginForm(page, first, password);
        await change.expectForm(first);
        await expect(page).toHaveTitle(`Change Password | ${scratchPressName(tag)}`);
        await expect(userNav(page)).toHaveCount(0);

        // Leaving the form half filled: the browser's own question about
        // leaving; left, the Login page shows; signed in again as before,
        // the form appears again (Fields).
        await change.leaveHalfFilled(changed3, loginUrl(tag));
        await expectLoginPage(page);
        await submitLoginForm(page, first, password);
        await change.expectForm(first);

        // What the form refuses: the three boxes empty, in the browser,
        // nothing sent; a wrong current password, one under the minimum and
        // two different entries, by the site, each sent once (the positive
        // control). The tab's name after those is A11's, not read here.
        expect(await change.pressOkEmpty(), 'the empty form sent nothing').toEqual([]);
        const changePosts = countPosts(page, '/login/savePassword');
        await change.change('not-the-password', changed3);
        await change.expectRefused(MSG.wrongCurrent);
        expect(changePosts).toHaveLength(1);
        await change.change(password, 'Ab-12');
        await change.expectRefused(MSG.tooShort);
        expect(changePosts).toHaveLength(2);
        await change.change(password, changed3, changed4);
        await change.expectRefused(MSG.noMatch);
        expect(changePosts).toHaveLength(3);

        // The password changed: signed in, on My Submissions (Rules 3, 11).
        await change.change(password, changed3);
        await expectMySubmissions(page, first);
        await expect(change.form).toHaveCount(0);

        // The second browser, the password changed: a reload shows the Login
        // page; that session ended with the change (Rule 11).
        await earlier.reload();
        await expectLoginPage(earlier);
        await expect(userNav(earlier)).toHaveCount(0);

        // The emailed link instead, the second Author: "Logout", "Forgot
        // your password?" on the Login page, the emailed link, Recovered3
        // saved, "Login": My Submissions opens at once, with no "Change
        // Password" form (Rules 9, 11).
        await logoutFromMenu(page);
        const link = await requestResetLink(page, pkpMail, {email: `${second}@mail.test`});
        const reset = await completeReset(page, link, recovered3, scratchPressName(tag));
        await reset.loginLink.click();
        await expectLoginPage(page);
        await submitLoginForm(page, second, recovered3);
        await expectMySubmissions(page, second);
        await expect(change.form).toHaveCount(0);

        // Control: "Logout", the press's Login page, the first Author with
        // Changed3: My Submissions at once, no "Change Password" form.
        await logoutFromMenu(page);
        await page.goto(loginUrl(tag));
        await submitLoginForm(page, first, changed3);
        await expectMySubmissions(page, first);
        await expect(change.form).toHaveCount(0);
    });
});
