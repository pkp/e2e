// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/U03-user-profile.spec.js
 *
 * User profile — the OPS suite of stable-3_5_0, one test per canonical
 * scenario (1 to 15, all common), read with the spec's server vocabulary:
 * "server" for "journal", Preprint Server Manager for Journal Manager,
 * Moderator for Section Editor.
 * Spec: lines/stable-3_5_0/docs/specs/U03-user-profile.md
 *
 * OPS form of scenario 6 (register OPS1 ✅, an intended difference): a
 * preprint server's Roles tab offers "Reader" and "Author" and no reviewer
 * box, above the "Reviewing interests" box every app has. The fold reads
 * "Register with other servers" / "Hide other servers".
 *
 * Not covered (register IDs; PRINCIPLES M3): A2, A4, A5, A6, A7, A8, A9,
 * A10, A11, A12, A14, A17, A18, A19, A20, A21, A22, A23, A25, A27, A28,
 * OPS2. A13 is passed by S12, which reads the first contributor's name as
 * today's screen shows it.
 *
 * Where a message shows (Rule 2a) goes by the window's height, so every
 * test that reads the place sets it: `ORDINARY_WINDOW` (Identity answers in
 * the tab, Contact at the top right) or `TALL_WINDOW` (both in the tab).
 *
 * Isolation: every account that changes is a throwaway user in a scratch
 * server seeded through the scenario endpoint (unique tags naming the app;
 * the scenario API rejects reviewer roles on OPS, and none is asked for);
 * the roster and `publicknowledge` are only read (S1), and so are the site's
 * settings (S13). Scenario 10 runs as a scratch server's own Preprint Server
 * Manager rather than `manager.maya`, so no seeded user's notification
 * choices are touched (PRINCIPLES A7). The interests S6 stores are kept for
 * the whole site, so each carries the run's own suffix. S15 closes its own
 * scratch server to registrations last and never saves the Roles tab after
 * it (A4).
 * Every sign-in that a scenario may end (sign-out, password change,
 * impersonation) or move into French (S2's manager reads Users & Roles in
 * French, which flips that session's language) happens in the test's own
 * fresh browser context through the real Login form, never through the
 * shared .auth cache; the cached identities used are `reader.rosa` (S1's
 * control read), `admin` (S13, reading only) and the scratch managers of S6
 * and S15. Mailpit reads are scoped by the throwaway recipient (PRINCIPLES
 * A8) and every silence claim is bounded by a message the test itself
 * triggers. The browser's own dialogs are recorded where a scenario meets
 * them: the leave-page question (S3's link, S7's upload), a refused image's
 * alert (S7), the alert of S4's third browser; S3 answers the
 * unsaved-changes question itself; S9 answers the delete question. S9's
 * "application" is a request the test sends itself from a cookie-less
 * request context, `GET {server}/api/v1/submissions` with the key as a
 * bearer token, the direct call the scenario names (footnote s). S5 makes
 * the French "Signature" box slow to start with the A24 report's init
 * script (footnote s) and, instead of the footnote's "about 4 seconds",
 * waits for that box's editor to come up after each step: the marker check
 * that failed under A24 runs 500 ms after the form is built, so it has run
 * by then. No hard-coded waits.
 */
const path = require('path');
const {test, expect} = require('../support/fixtures.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {MySubmissionsPage} = require('../../../../shared/playwright/pages/MySubmissionsPage.js');
const {
    ProfilePage,
    SAVED_MESSAGE,
    REFUSED_HEADING,
    ORDINARY_WINDOW,
    TALL_WINDOW,
    userNav,
    openUserNav,
} = require('../../../../shared/playwright/pages/ProfilePage.js');
const {UsersRolesPage} = require('../pages/UserInvitationPages.js');
const {UserMenu, loginAsFromUsersRow} = require('../pages/LoginSessionsPages.js');
const wizard = require('../pages/SubmissionWizardPages.js');
const {RolesTab, SiteAccessTab, replayWhenFirstRow} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {SiteSettingsPage} = require('../../../../shared/playwright/pages/SiteSettingsPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {getPassword, getEmail} = require('../../../../shared/playwright/data/users.js');

const SERVER = 'publicknowledge';
const REQUIRED = 'This field is required.';
const GIVEN_NAME_REQUIRED = 'A given name is required. (English)';
const FAMILY_WITHOUT_GIVEN =
    'You have added a family name for a language that is missing the given name. Please add a given name for this language.';
const EMAIL_INVALID = 'A valid email address is required.';
const EMAIL_TAKEN = 'The selected email address is already in use by another user.';
const URL_INVALID = 'Please enter a valid URL.';
const UPLOAD_REFUSED = 'The file could not be uploaded or revised.';
const UNSAVED_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';
const CURRENT_PASSWORD_WRONG = 'The current password you entered was incorrect.';
const PASSWORDS_MISMATCH = 'The passwords do not match.';
const PASSWORD_SAME_AS_OLD = 'Your new password is the same as your old password.';
const PASSWORD_TOO_SHORT = 'The password must be at least 6 characters.';
const LOGIN_ERROR = 'Invalid username/email or password. Please try again.';
const LOGIN_REQUIRED = 'Login required.';
const CHANGE_EMAIL_SUBJECT = 'Confirm account contact email change request';
const OTHER_SERVERS = 'Register with other servers';
const HIDE_OTHER_SERVERS = 'Hide other servers';
/** The preprint server's self-service boxes, in the tab's order (Rule 8a, OPS1). */
const SERVER_ROLE_BOXES = ['Reader', 'Author'];
const NOTIFICATIONS_INTRO =
    'Select the system events that you wish to be notified about. Unchecking an item will prevent notifications of the event from showing up in the system and also from being emailed to you. Checked events will appear in the system and you have an extra option to receive or not the same notification by email.';
const NOTIFICATION_GROUPS = ['Public Announcements', 'Submission Events', 'Reviewing Events', 'Editors'];
const API_KEY_GENERATE_NOTE = 'Generating a new API key will invalidate any existing key for this user.';
const API_KEY_REMOVE_NOTE = 'Deleting a key will revoke access to any application that uses it.';
const API_NO_ROLE = 'The current role does not have access to this operation.';
const API_UNAUTHORIZED = 'You are not authorized to access the requested resource.';
const FLAT_IMAGE_FIXTURE = path.resolve(__dirname, '../fixtures/files/profile-image-400x100.png');
const TEXT_FIXTURE = path.resolve(__dirname, '../fixtures/files/not-an-image.txt');
const TEXT_AS_IMAGE_FIXTURE = path.resolve(__dirname, '../fixtures/files/not-an-image.png');
const TEST_ORCID = 'https://orcid.org/0000-0002-1825-0097';
/** Scenario 13's leaked password and its different repeat (footnote s). */
const LEAKED_PASSWORD = 'qwerty123456';
const LEAKED_REPEAT_MISMATCH = 'qwerty654321';
/** Scenario 15's role, its option and the Site Access choice that closes a server. */
const CUSTOM_ROLE = 'Field Correspondent';
const SELF_REGISTRATION = 'Allow user self-registration';
const CLOSED_TO_REGISTRATIONS = 'The Server Manager will register all user accounts.';

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u03${scenario}opsw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A fresh, explicitly-anonymous context (never inherits cached storage state). */
async function anonContext(browser, baseURL) {
    return browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
}

/**
 * Fresh UI login on a server's Login page, in its own context. Used for
 * every actor whose session this suite may end (sign-out, password change,
 * impersonation) or move into another language, so the shared .auth cache
 * is never poisoned.
 */
async function freshLogin(browser, baseURL, contextPath, username, password = getPassword(username)) {
    const context = await anonContext(browser, baseURL);
    const page = await context.newPage();
    await page.goto(`/index.php/${contextPath}/login`);
    const loginPage = new LoginPage(page);
    await loginPage.signIn(username, password);
    return {context, page};
}

/**
 * `freshLogin()` with "Keep me logged in" ticked or unticked on the Login
 * page (`LoginPage.signInRemembered`), for a browser whose fate after
 * another browser's save depends on the box (Rule 6a).
 */
async function rememberedLogin(browser, baseURL, contextPath, username, remember) {
    const context = await anonContext(browser, baseURL);
    const page = await context.newPage();
    await page.goto(`/index.php/${contextPath}/login`);
    await new LoginPage(page).signInRemembered(username, getPassword(username), remember);
    return {context, page};
}

/** Sign out through the user menu's "Logout" and wait for the Login page. */
async function signOut(page) {
    await openUserNav(page);
    await userNav(page).getByRole('link', {name: 'Logout', exact: true}).click();
    await page.waitForURL(/\/login/, {waitUntil: 'commit', timeout: 30_000});
    await expect(page.locator('form#login')).toBeVisible();
}

/** Attempt a sign-in on a server's Login page and expect the generic refusal. */
async function expectSignInRefused(browser, baseURL, contextPath, username, password) {
    const context = await anonContext(browser, baseURL);
    try {
        const page = await context.newPage();
        await page.goto(`/index.php/${contextPath}/login`);
        const loginPage = new LoginPage(page);
        await loginPage.usernameInput.fill(username);
        await loginPage.fillPassword(password);
        await loginPage.submitButton.click();
        await expect(page.getByText(LOGIN_ERROR)).toBeVisible();
    } finally {
        await context.close();
    }
}

/**
 * Count the POSTs matching `pattern` a page sends from now on: the "nothing
 * is sent" claims of a browser-side refusal read this after the refusal
 * shows, and the same test's later accepted request is the positive
 * control.
 */
function countPosts(page, pattern) {
    const counter = {count: 0};
    page.on('request', (request) => {
        if (request.method() === 'POST' && pattern.test(request.url())) {
            counter.count += 1;
        }
    });
    return counter;
}

/** The profile tabs' save POSTs. */
function countSaves(page) {
    return countPosts(page, /\/profile-tab\/save-/);
}

/**
 * Users & Roles (Users tab) of a scratch server, as a manager of it, in the
 * language the address names (none: the session's own). The search is
 * bounded by the list's own response to the username, so the row read
 * after it is current (PRINCIPLES M4); the row is found by the account's
 * email address, which no language changes.
 */
async function usersRolesRow(managerPage, contextPath, username, email, {locale = null} = {}) {
    const usersRoles = new UsersRolesPage(managerPage, contextPath);
    await usersRoles.goto({locale});
    if (locale) {
        await usersRoles.searchUsersInAnyLanguage(username, email);
    } else {
        await usersRoles.searchUsers(username);
    }
    const row = usersRoles.userRow(email);
    await expect(row).toBeVisible({timeout: 30_000});
    return row;
}

/**
 * The server's public "Editorial Masthead" page, read for the absence of a
 * name: the heading and the page's own "Editorial History" link are the
 * positive control that the page rendered its content.
 */
async function expectMastheadWithout(page, contextPath, name) {
    await page.goto(`/index.php/${contextPath}/about/editorialMasthead`);
    await expect(page.getByRole('heading', {name: 'Editorial Masthead'})).toBeVisible();
    await expect(page.getByRole('link', {name: 'Editorial History', exact: true})).toBeVisible();
    await expect(page.getByRole('main')).not.toContainText(name);
}

/** Pull the emailed "confirm" and "reject" links out of one change-email message. */
async function changeEmailLinks(pkpMail, summary) {
    const full = await pkpMail.fullMessage(summary.ID);
    const confirm = pkpMail.extractLink(full.HTML, /confirm/i);
    const reject = pkpMail.extractLink(full.HTML, /reject/i);
    expect(confirm, 'confirm link present in the email').toBeTruthy();
    expect(reject, 'reject link present in the email').toBeTruthy();
    return {full, confirm, reject};
}

/** Request an email change on the open Contact tab (Country chosen first: seed-facts). */
async function requestEmailChange(profile, newEmail) {
    await profile.country().selectOption({label: 'Canada'});
    await profile.email().fill(newEmail);
    await profile.save();
    await expect(profile.pendingEmailNotice()).toBeVisible();
    await expect(profile.email()).toHaveAttribute('readonly', /.*/);
}

/** Open the user menu's "Edit Profile" and wait for the Identity tab. */
async function openEditProfile(page, contextPath) {
    await openUserNav(page);
    await userNav(page).getByRole('link', {name: 'Edit Profile', exact: true}).click();
    const profile = new ProfilePage(page, contextPath);
    await profile.expectOpen('identity');
    return profile;
}

/** The user menu's button carrying the signed-in username. */
function userNavName(page, username) {
    return userNav(page).getByRole('button', {name: new RegExp(username)}).first();
}

/**
 * A new submission begun on screen from My Submissions › "Start A New
 * Submission" and walked to the wizard's Contributors step, no further
 * (Details, Upload Files, Contributors). Returns the My Submissions page.
 */
async function startSubmission(page, contextPath, title) {
    const mine = new MySubmissionsPage(page, contextPath);
    await mine.goto();
    await page.getByRole('link', {name: 'Start A New Submission'}).click();
    await wizard.beginSubmission(page, {title});
    await wizard.continueTo(page, wizard.STEPS.files);
    await wizard.continueTo(page, wizard.STEPS.contributors);
    return mine;
}

/** The "ORCID iD" field of a contributor's "Edit" dialog (`FieldOrcid.vue`). */
function orcidField(modal) {
    return modal.locator('.pkpFormField').filter({has: modal.page().getByText('ORCID iD', {exact: true})});
}

/**
 * The three interests of scenario 6 on a Roles tab opened again, as a set:
 * a preprint server gives them back in another order (screen notes, ccK3).
 */
async function expectInterests(profile, words) {
    await expect
        .poll(async () => (await profile.interestChips().allInnerTexts()).map((word) => word.trim()).sort())
        .toEqual([...words].sort());
}

/**
 * The "application" of scenario 9: the server's API asked with a key as a
 * bearer token from a request context that carries no session (footnote s).
 */
async function applicationRequest(appContext, contextPath, key) {
    return appContext.get(`/index.php/${contextPath}/api/v1/submissions`, {
        headers: {Authorization: `Bearer ${key}`},
    });
}

/**
 * The A24 report's snippet (footnote s), added as an init script: it holds
 * the `load` listeners of every formatted-text frame whose id holds
 * `-fr_CA-` for 3 seconds, as on a busy computer. It changes nothing else;
 * `window.__u03HeldFrames` counts the frames it held, the positive control
 * that the slow start was in force.
 */
function slowFrenchFrames() {
    const add = EventTarget.prototype.addEventListener;
    EventTarget.prototype.addEventListener = function (type, fn, opts) {
        if (type === 'load' && this instanceof HTMLIFrameElement && /-fr_CA-/.test(this.id) && typeof fn === 'function') {
            const frame = this;
            window.__u03HeldFrames = (window.__u03HeldFrames || 0) + 1;
            return add.call(
                this,
                type,
                (event) => {
                    const late = new Proxy(event, {
                        get: (e, k) =>
                            k === 'composedPath'
                                ? () => [frame]
                                : k === 'target' || k === 'currentTarget'
                                  ? frame
                                  : typeof e[k] === 'function'
                                    ? e[k].bind(e)
                                    : e[k],
                    });
                    setTimeout(() => fn.call(frame, late), 3000);
                },
                opts
            );
        }
        return add.call(this, type, fn, opts);
    };
}

/** How many French frames the slow-start script has held so far. */
async function heldFrenchFrames(page) {
    return page.evaluate(() => window.__u03HeldFrames || 0);
}

/**
 * Wait until the live Contact form's French "Signature" editor is up (its
 * held frame loaded, 3 s after it was built): every marker check the form
 * runs while that box is slow has run by then.
 */
async function waitForFrenchSignature(profile) {
    const textarea = profile.form('contact').locator('textarea[name="signature[fr_CA]"]');
    await expect(textarea).toHaveCount(1);
    const id = await textarea.getAttribute('id');
    await profile.page.waitForFunction(
        (editorId) => {
            const editor = window.tinymce && window.tinymce.get(editorId);
            return Boolean(editor && editor.initialized);
        },
        id,
        {timeout: 30_000}
    );
}

test.describe('user profile', () => {
    test('S1: reach the profile and its tabs', {tag: '@smoke'}, async ({browser, baseURL, asUser}) => {
        test.slow();
        // Fresh session: the scenario ends with a sign-out, which would kill a
        // cached session for parallel tests.
        const {context, page} = await freshLogin(browser, baseURL, SERVER, 'author.alex');
        try {
            // On an editorial screen, the user menu's "Edit Profile" (Rule 1).
            await page.goto(`/index.php/${SERVER}/dashboard/mySubmissions`);
            const profile = await openEditProfile(page, SERVER);
            await expect(page).toHaveURL(/\/user\/profile/);
            await profile.expectSelectedTab('identity');
            await expect(profile.tabs.getByRole('tab')).toHaveText([
                'Identity',
                'Contact',
                'Roles',
                'Public',
                'Password',
                'Notifications',
                'API Key',
            ]);

            // Identity: the username as plain text, the names filled.
            await expect(profile.usernameText()).toContainText('author.alex');
            await expect(profile.givenName()).toHaveValue('Alex');
            await expect(profile.familyName()).toHaveValue('Author');
            await expect(profile.saveButton()).toBeVisible();
            await expect(profile.privacySentence()).toBeVisible();
            await expect(profile.privacyLink()).toBeVisible();

            // Each other tab opens with "Save" and ends with the privacy
            // sentence; the API Key tab has its own button instead.
            for (const tab of ['contact', 'roles', 'public', 'password', 'notifications']) {
                await profile.open(tab);
                await profile.expectSelectedTab(tab);
                await expect(profile.saveButton()).toBeVisible();
                await expect(profile.privacySentence()).toBeVisible();
                await expect(profile.privacyLink()).toBeVisible();
            }
            await profile.open('apiKey');
            await profile.expectSelectedTab('apiKey');
            await expect(profile.saveButton()).toHaveCount(0);
            await expect(
                profile.form('apiKey').getByRole('button', {name: /^(Create API Key|Delete)$/})
            ).toBeVisible();
            await expect(profile.privacySentence()).toBeVisible();
            await expect(profile.privacyLink()).toBeVisible();

            // The privacy link opens the server's Privacy Statement in a new
            // browser tab (Rule 14).
            const [privacyTab] = await Promise.all([
                context.waitForEvent('page'),
                profile.privacyLink().click(),
            ]);
            await privacyTab.waitForLoadState();
            await expect(privacyTab).toHaveURL(new RegExp(`/${SERVER}/(en/)?about/privacy`));
            await expect(privacyTab.getByRole('heading', {name: 'Privacy Statement'})).toBeVisible();
            await privacyTab.close();

            // The copied address with a tab named after "profile": a known
            // name opens that tab, an unknown one opens Identity (Rule 2).
            const address = page.url().replace(/[#?].*$/, '');
            expect(address).toMatch(/\/user\/profile$/);
            await page.goto(`${address}/contact`);
            await profile.expectOpen('contact');
            await profile.expectSelectedTab('contact');
            await page.goto(`${address}/nowhere`);
            await profile.expectOpen('identity');
            await profile.expectSelectedTab('identity');
            await expect(profile.tabs.getByRole('tab', {selected: true})).toHaveCount(1);

            // Control: the Reader, in a second browser, at the same address
            // sees their own profile, never the Author's (Actors).
            const readerPage = await (await asUser('reader.rosa')).newPage();
            await readerPage.goto(address);
            const readerProfile = new ProfilePage(readerPage, SERVER);
            await readerProfile.expectOpen('identity');
            await expect(readerProfile.usernameText()).toContainText('reader.rosa');
            await expect(readerProfile.usernameText()).not.toContainText('author.alex');

            // Sign out, paste the address back: the Login page, and signing
            // in continues to the profile (Actors row 1).
            await signOut(page);
            await page.goto(address);
            const loginPage = new LoginPage(page);
            await expect(page.locator('form#login')).toBeVisible();
            await loginPage.signIn('author.alex', getPassword('author.alex'));
            await page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 30_000});
            await profile.expectOpen('identity');
        } finally {
            await context.close();
        }
    });

    test('S2: rename yourself and change your initials', async ({browser, baseURL, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const username = `${tag}au`;
        const manager = `${tag}mg`;
        const email = `${username}@mail.test`;
        const preferredName = `Dr. Pat Profile ${tag}`;
        // French among the server's languages, so its French listing address
        // works, and among its form languages, so the multilingual boxes
        // carry the French pop-up panel (fn-s).
        await opsApi.createContext({
            tag,
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            users: [
                {username, givenName: 'Ulla', familyName: 'Bergmann', roles: ['author']},
                {username: manager, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
            ],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        // The Preprint Server Manager's session is fresh: its French read
        // flips the session's language, which a cached state would leak.
        const managerSession = await freshLogin(browser, baseURL, tag, manager);
        try {
            // The window every save below is made in: the top of the Identity
            // tab stays on screen, so it answers in the tab (Rule 2a).
            await page.setViewportSize(ORDINARY_WINDOW);
            const profile = new ProfilePage(page, tag);
            await profile.goto('identity');
            const saves = countSaves(page);

            // An empty given name is refused in the browser: the sentence
            // under the box and nothing sent (Fields Identity).
            await profile.givenName().fill('');
            await profile.saveButton().click();
            await expect(profile.fieldError(REQUIRED)).toBeVisible();
            expect(saves.count).toBe(0);

            // Name back, a display name, two lowercase letters that turn into
            // capitals; a third is not accepted (Rule 5).
            await profile.givenName().fill('Ulla');
            await profile.preferredPublicName().fill(preferredName);
            await profile.avatarInitials().fill('');
            await profile.avatarInitials().pressSequentially('zqx');
            await expect(profile.avatarInitials()).toHaveValue('ZQ');
            await profile.save();
            expect(saves.count).toBe(1);

            // Saved inside the tab only, nothing at the top right (Rule 2a).
            await profile.expectSavedInTab('identity');

            // After a reload the avatar shows the capitals and the top bar
            // still the username, never the preferred name (Rules 4–5).
            await page.reload();
            await profile.expectOpen('identity');
            const avatar = userNav(page).getByRole('button', {name: /^ZQ /});
            await expect(avatar).toBeVisible();
            await expect(avatar).toContainText(username);
            await expect(avatar).not.toContainText(preferredName);

            // The French boxes: a click into "Given Name", "Affiliation" and
            // "Bio Statement" opens each box's own panel named for French
            // with a second box; hidden before the click (the control), shown
            // after, and closed again by a click elsewhere on the tab (Fields
            // & validation, the multilingual fields).
            const givenPanel = profile.localePopover('identity', 'givenName');
            await expect(givenPanel).toBeHidden();
            await profile.givenName().click();
            await expect(givenPanel).toBeVisible();
            await expect(givenPanel.locator('label')).toHaveText(/French/);
            await expect(givenPanel.locator('input[name="givenName[fr_CA]"]')).toBeVisible();
            await expect(profile.form('identity').locator('input[name^="givenName["]')).toHaveCount(2);
            await profile.usernameText().click();
            await expect(givenPanel).toBeHidden();

            await profile.open('contact');
            const affiliationPanel = profile.localePopover('contact', 'affiliation');
            await expect(affiliationPanel).toBeHidden();
            await profile.affiliation().click();
            await expect(affiliationPanel).toBeVisible();
            await expect(affiliationPanel.locator('label')).toHaveText(/French/);
            await expect(affiliationPanel.locator('input[name="affiliation[fr_CA]"]')).toBeVisible();
            await profile.email().click();
            await expect(affiliationPanel).toBeHidden();

            await profile.open('public');
            await profile.expectBioEditorReady();
            const bioPanel = profile.localePopover('public', 'biography');
            await expect(bioPanel).toBeHidden();
            await profile.bioEditorBody('en').click();
            await expect(bioPanel).toBeVisible();
            await expect(bioPanel.locator('label')).toHaveText(/French/);
            await expect(bioPanel.locator('iframe[id^="biography-fr_CA-"]')).toBeVisible();
            await profile.form('public').getByText('Profile Image', {exact: true}).first().click();
            await expect(bioPanel).toBeHidden();
            await profile.open('identity');

            // A French family name without a French given name: refused by
            // the server inside the tab, the sentence standing where the
            // label "Family Name" was (its own words before, the control);
            // nothing is saved, the French box empty after a reload beside
            // the English name that is still there (Rule 2b).
            const familyPanel = profile.localePopover('identity', 'familyName');
            await expect(profile.boxLabel('identity', 'familyName')).toContainText('Family Name');
            await profile.familyName().click();
            await expect(familyPanel).toBeVisible();
            await profile.familyName('fr_CA').fill('Profil');
            await profile.save();
            await profile.expectRefusedInTab('identity', FAMILY_WITHOUT_GIVEN);
            await expect(profile.boxLabel('identity', 'familyName')).toContainText(FAMILY_WITHOUT_GIVEN);
            await expect(profile.boxLabel('identity', 'familyName')).not.toContainText('Family Name');
            await expect(profile.boxLabel('identity', 'givenName')).toContainText('Given Name');
            await page.reload();
            await profile.expectOpen('identity');
            await expect(profile.familyName()).toHaveValue('Bergmann');
            await expect(profile.familyName('fr_CA')).toHaveValue('');

            // "Given Name" filled with three spaces: sent and refused, the
            // sentence also where the label "Given Name" was; the name is
            // back after a reload (Rule 2b).
            await expect(profile.boxLabel('identity', 'givenName')).toContainText('Given Name');
            const savesBefore = saves.count;
            await profile.givenName().fill('   ');
            await profile.save();
            expect(saves.count).toBe(savesBefore + 1);
            await profile.expectRefusedInTab('identity', GIVEN_NAME_REQUIRED);
            await expect(profile.boxLabel('identity', 'givenName')).toContainText(GIVEN_NAME_REQUIRED);
            await expect(profile.boxLabel('identity', 'givenName')).not.toContainText('Given Name');
            await page.reload();
            await profile.expectOpen('identity');
            await expect(profile.givenName()).toHaveValue('Ulla');
            await expect(profile.preferredPublicName()).toHaveValue(preferredName);

            // The Preprint Server Manager's Users & Roles lists the preferred
            // name (Rule 4).
            const row = await usersRolesRow(managerSession.page, tag, username, email);
            await expect(row).toContainText(preferredName);

            // The same list in French lists the given and family name: a
            // preferred name typed in English does not carry (Rule 4; the
            // row's presence is the control).
            const frenchRow = await usersRolesRow(managerSession.page, tag, username, email, {locale: 'fr_CA'});
            await expect(managerSession.page).toHaveURL(/\/fr_CA\//);
            await expect(frenchRow).toContainText('Ulla Bergmann');
            await expect(frenchRow).not.toContainText(preferredName);

            // The site-level address forwards a one-server user to the
            // server's own profile (Rule 3).
            await page.goto('/index.php/index/user/profile');
            await expect(page).toHaveURL(new RegExp(`/${tag}/(en/)?user/profile`));
            await profile.expectOpen('identity');

            // Cleared again: the avatar returns to the name's initials.
            await profile.preferredPublicName().fill('');
            await profile.avatarInitials().fill('');
            await profile.save();
            await expect(profile.inTabNotice('identity')).toContainText(SAVED_MESSAGE);
            await page.reload();
            await profile.expectOpen('identity');
            const initials = userNav(page).getByRole('button', {name: /^UB /});
            await expect(initials).toBeVisible();
            await expect(initials).toContainText(username);
            await expect(initials).not.toContainText(preferredName);
            // (The French read flipped the manager's session language, so
            // the English list is opened by its own address from here on.)
            const rowAgain = await usersRolesRow(managerSession.page, tag, username, email, {locale: 'en'});
            await expect(rowAgain).toContainText('Ulla Bergmann');
            await expect(rowAgain).not.toContainText(preferredName);

            // The family name cleared as well: the given name's first letter
            // alone (Rule 5).
            await profile.familyName().fill('');
            await profile.save();
            await expect(profile.inTabNotice('identity')).toContainText(SAVED_MESSAGE);
            await page.reload();
            await profile.expectOpen('identity');
            const letter = userNav(page).getByRole('button', {name: /^U /});
            await expect(letter).toBeVisible();
            await expect(letter).toContainText(username);
            await expect(letter).not.toContainText(preferredName);

            // Control: the server's public homepage shows the username in
            // its header as well, as the link that opens the user menu
            // (Rule 4).
            await page.goto(`/index.php/${tag}`);
            await expect(
                page.getByRole('banner').getByRole('link', {name: new RegExp(`^${username}`)})
            ).toBeVisible();
            await expect(page.getByRole('banner')).not.toContainText(preferredName);
        } finally {
            await context.close();
            await managerSession.context.close();
        }
    });

    test('S3: update contact details', async ({browser, baseURL, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const username = `${tag}au`;
        const email = `${username}@mail.test`;
        await opsApi.createContext({
            tag,
            users: [{username, givenName: 'Cora', familyName: 'Contact', roles: ['author']}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        try {
            // At this height the top of the Contact tab is scrolled out of
            // view when "Save", at its foot, is pressed (Rule 2a).
            await page.setViewportSize(ORDINARY_WINDOW);
            const profile = new ProfilePage(page, tag);
            await profile.goto('contact');
            const saves = countSaves(page);

            // A blank Country is refused in the browser; nothing is saved
            // (Fields Contact; a seeded user has no country, seed-facts).
            await profile.country().selectOption({value: ''});
            await profile.phone().fill('555 0100');
            await profile.saveButton().click();
            await expect(profile.fieldError(REQUIRED)).toBeVisible();
            expect(saves.count).toBe(0);

            // Another tab, the change unsent: the browser's own question;
            // Cancel keeps the Contact tab with the phone still typed, OK
            // opens Identity and Contact reopens with Phone as it was (Rule 2).
            const question = await profile.openAnswering('identity', {proceed: false});
            expect(question).toBe(UNSAVED_QUESTION);
            await profile.expectSelectedTab('contact');
            await expect(profile.phone()).toHaveValue('555 0100');
            await profile.openAnswering('identity', {proceed: true});
            await profile.expectSelectedTab('identity');
            await profile.open('contact');
            await expect(profile.phone()).toHaveValue('');
            expect(saves.count).toBe(0);

            // A link, the change unsent: the server's name at the top left
            // raises the browser's own leave-page question (a `beforeunload`
            // dialog, whose wording is the browser's); leaving opens the
            // server's page, and Contact opened again has Phone as it was
            // (Rule 2e). The recorder is armed before the press.
            await profile.phone().fill('555 0100');
            await profile.country().focus();
            await expect(profile.contextTitle).toHaveText(`Scratch context ${tag}`);
            const leaving = recordBrowserDialogs(page, {fallback: 'accept'});
            try {
                await profile.contextTitle.click();
                await page.waitForURL((url) => !/\/user\/profile/.test(url.pathname), {waitUntil: 'commit', timeout: 30_000});
                expect(leaving.types).toEqual(['beforeunload']);
            } finally {
                leaving.stop();
            }
            await profile.goto('contact');
            await expect(profile.phone()).toHaveValue('');
            expect(saves.count).toBe(0);

            // Country, phone and affiliation save, answered at the top right;
            // reopening shows them (Rules 2a, 7).
            await profile.country().selectOption({label: 'Canada'});
            await profile.phone().fill('555 0100');
            await profile.affiliation().fill('Contact Institute');
            await profile.save();
            expect(saves.count).toBe(1);
            await profile.expectSavedAtTopRight('contact');
            await profile.open('identity');
            await profile.open('contact');
            await expect(profile.phone()).toHaveValue('555 0100');
            await expect(profile.affiliation()).toHaveValue('Contact Institute');
            await expect(profile.country()).toHaveValue('CA');

            // One box per field: the server takes English alone on its forms,
            // so a click into "Affiliation" opens no pop-up panel and each
            // multilingual field has one box (Fields & validation; the
            // focused English box is the control that the click landed).
            await profile.affiliation().click();
            await expect(profile.affiliation()).toBeFocused();
            await expect(profile.form('contact').locator('.localization_popover')).toHaveCount(0);
            await expect(profile.form('contact').locator('input[name^="affiliation["]')).toHaveCount(1);
            await expect(profile.form('contact').locator('textarea[name^="signature["]')).toHaveCount(1);

            // "Working Languages": one box per site language; the second
            // ticked and saved with the whole tab on screen, so the message
            // now shows inside the tab (Rule 2a); the first save's own, at
            // the top right, is gone first, so it is not read again here.
            // The tick is held on reopening, the site still shown in English
            // (Rule 7).
            await expect(profile.workingLanguageBoxes()).toHaveCount(2);
            await expect(profile.workingLanguageBox('en')).toBeVisible();
            await expect(profile.toast).not.toContainText(SAVED_MESSAGE);
            await page.setViewportSize(TALL_WINDOW);
            await profile.workingLanguageBox('fr_CA').check();
            await profile.save();
            expect(saves.count).toBe(2);
            await profile.expectSavedInTab('contact');
            await profile.open('identity');
            await profile.open('contact');
            await expect(profile.workingLanguageBox('fr_CA')).toBeChecked();
            await expect(profile.heading).toBeVisible();
            await expect(profile.tabEntry('contact')).toBeVisible();
            await expect(profile.saveButton()).toBeVisible();

            // The window as before. An address with two dots together: sent,
            // refused by the server at the top right and in place of the
            // box's label (its own words before, the control), with no
            // request started (Rule 2b; S4's notice is the control).
            await page.setViewportSize(ORDINARY_WINDOW);
            await expect(profile.emailLabel()).toContainText('Email address');
            await profile.email().fill('name..name@example.org');
            await profile.save();
            expect(saves.count).toBe(3);
            await profile.expectRefusedAtTopRight('contact', EMAIL_INVALID);
            await expect(profile.emailLabel()).toContainText(EMAIL_INVALID);
            await expect(profile.emailLabel()).not.toContainText('Email address');
            await expect(profile.pendingEmailNotice()).toHaveCount(0);
            await expect(profile.email()).toBeEditable();

            // Another account's address: refused by the server at the top
            // right and in the box's label.
            await profile.email().fill(getEmail('author.alex'));
            await profile.phone().fill('555 0199');
            await profile.save();
            expect(saves.count).toBe(4);
            await profile.expectRefusedAtTopRight('contact', EMAIL_TAKEN);
            await expect(profile.emailLabel()).toContainText(EMAIL_TAKEN);

            // Another tab after the refused save: Identity opens (the tab
            // handler's question, asked or not, is A17's own claim and is
            // answered OK if it comes, never asserted either way).
            await profile.open('identity');
            await profile.expectSelectedTab('identity');

            // Control: Contact again: the address unchanged, the phone as
            // saved; the refused save saved none of the tab's other changes.
            await profile.open('contact');
            await expect(profile.email()).toHaveValue(email);
            await expect(profile.phone()).toHaveValue('555 0100');
            await expect(profile.affiliation()).toHaveValue('Contact Institute');
        } finally {
            await context.close();
        }
    });

    test('S4: change the email address by confirming the emailed link', async ({browser, baseURL, opsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(180_000);
        const tag = makeTag('s4', testInfo);
        const username = `${tag}au`;
        const oldEmail = `${username}@mail.test`;
        const newEmail = `${username}new@mail.test`;
        const controlEmail = `${username}ctl@mail.test`;
        await opsApi.createContext({
            tag,
            users: [{username, givenName: 'Dee', familyName: 'Probe', roles: ['author']}],
        });

        // Three browsers signed in as the same account; the second (with
        // "Keep me logged in" left as the Login page shows it) and the
        // third (with the box unticked) parked on the profile's Contact tab.
        // The third opens "Identity" first and then presses "Contact", so
        // its Identity panel holds what it last showed there (the account's
        // names), the content the tab press below is read against.
        const first = await freshLogin(browser, baseURL, tag, username);
        const second = await freshLogin(browser, baseURL, tag, username);
        const third = await rememberedLogin(browser, baseURL, tag, username, false);
        try {
            const otherProfile = new ProfilePage(second.page, tag);
            await otherProfile.goto('contact');
            const thirdProfile = new ProfilePage(third.page, tag);
            const thirdLogin = new LoginPage(third.page);
            await thirdProfile.goto('identity');
            await expect(thirdProfile.givenName()).toHaveValue('Dee');
            await thirdProfile.open('contact');
            await thirdProfile.expectSelectedTab('contact');
            await expect(thirdProfile.heading).toBeVisible();
            await expect(userNav(third.page)).toBeVisible();

            const profile = new ProfilePage(first.page, tag);
            await profile.goto('contact');
            await requestEmailChange(profile, newEmail);

            // The pending notice, "Cancel", the old address read-only (Rule 6a).
            await expect(profile.pendingEmailNotice()).toContainText(
                `You have requested a change of your email to "${newEmail}". We have already sent you an email with directions on how to validate the changed email.`
            );
            await expect(profile.cancelPendingEmailButton()).toBeVisible();
            await expect(profile.email()).toHaveValue(oldEmail);
            await expect(profile.email()).not.toBeEditable();

            // The second browser: "Identity" opens with the account's names;
            // the save ended its session and "Keep me logged in", ticked as
            // the Login page shows it, signed it straight back in (Rule 6a).
            await otherProfile.open('identity');
            await expect(otherProfile.givenName()).toHaveValue('Dee');
            await expect(otherProfile.familyName()).toHaveValue('Probe');
            await expect(otherProfile.usernameText()).toContainText(username);

            // The third browser, signed in with the box unticked, a tab
            // press: "Identity" raises the browser alert "Login required."
            // (the guard of the retired A26, whose alert read a raw key);
            // after OK the tab is marked open on what it last showed there,
            // the account's names, and no fresh Identity form was drawn
            // (Rule 6a). The recorder is armed before the press and the read
            // is bounded by the tab's own answer; the second browser's
            // Identity press above, which raised no alert and drew the
            // form, is the control.
            const thirdDialogs = recordBrowserDialogs(third.page);
            try {
                const identityAnswer = third.page.waitForResponse((response) => /\/profile-tab\/identity/.test(response.url()), {
                    timeout: 30_000,
                });
                await thirdProfile.tabLink('identity').click();
                const answer = await identityAnswer;
                expect(answer.status()).toBe(200);
                await expect.poll(() => thirdDialogs.messages.length, {message: 'the tab press raised a dialog'}).toBe(1);
                expect(thirdDialogs.types).toEqual(['alert']);
                expect(thirdDialogs.messages).toEqual([LOGIN_REQUIRED]);
                await thirdProfile.expectSelectedTab('identity');
                await expect(thirdProfile.tabEntry('contact')).toHaveAttribute('aria-selected', 'false');
                await expect(thirdProfile.panel()).toHaveCount(1);
                await expect(thirdProfile.panel().locator('form#identityForm')).toBeVisible();
                await expect(thirdProfile.givenName()).toHaveValue('Dee');
                await expect(thirdProfile.familyName()).toHaveValue('Probe');
                await expect(thirdProfile.form('identity')).toHaveCount(1);
                await expect(thirdProfile.form('contact')).toBeHidden();
                expect(thirdDialogs.messages).toEqual([LOGIN_REQUIRED]);
            } finally {
                thirdDialogs.stop();
            }

            // The third browser, a reload: a full reload lands on the Login
            // page; the save signed it out (Rule 6a). The profile and the
            // user menu it showed before the save are the positive control
            // for their absence now.
            await third.page.reload();
            await third.page.waitForURL(/\/login/, {waitUntil: 'commit', timeout: 30_000});
            await thirdLogin.expectForm();
            await expect(thirdProfile.heading).toHaveCount(0);
            await expect(userNav(third.page)).toHaveCount(0);

            // One message to the OLD address from the account holder's own
            // name, naming the new address; nothing to the new address (Rule
            // 6b; the control is the message that did arrive). A preprint
            // server sends this message exactly as a journal does (OPS2 is
            // about the emails list, not the sending).
            const summary = await pkpMail.find({to: oldEmail, subject: CHANGE_EMAIL_SUBJECT});
            expect(summary.From.Name).toBe('Dee Probe');
            expect(summary.From.Address).toBe(oldEmail);
            await pkpMail.expectNone({
                to: newEmail,
                subject: CHANGE_EMAIL_SUBJECT,
                afterControl: {to: oldEmail, subject: CHANGE_EMAIL_SUBJECT},
            });
            const {full, confirm} = await changeEmailLinks(pkpMail, summary);
            expect(full.Text || full.HTML).toContain(newEmail);

            // "confirm", still signed in: the Contact tab with the new
            // address, editable (Rule 6c).
            await first.page.goto(confirm);
            await first.page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 30_000});
            await profile.expectOpen('contact');
            await expect(profile.email()).toHaveValue(newEmail);
            await expect(profile.email()).toBeEditable();
            await expect(profile.pendingEmailNotice()).toHaveCount(0);
            await expect(profile.toast).toContainText(SAVED_MESSAGE);

            // Sign out; the new address signs in with the unchanged password.
            await signOut(first.page);
            const loginPage = new LoginPage(first.page);
            await loginPage.signIn(newEmail, getPassword(username));
            await expect(first.page).not.toHaveURL(/\/login/);

            // No further email after the confirm (Side effects): a later
            // request, made now, goes to the address current by then (Rule
            // 6b) and bounds the read; until it arrived the old address
            // held its one request and the new address nothing.
            await profile.goto('contact');
            await requestEmailChange(profile, controlEmail);
            await pkpMail.find({to: newEmail, subject: CHANGE_EMAIL_SUBJECT, contains: controlEmail});
            expect(await pkpMail.count({to: oldEmail})).toBe(1);
            expect(await pkpMail.count({to: newEmail})).toBe(1);
            expect(await pkpMail.count({to: controlEmail})).toBe(0);

            // The old address is refused.
            await expectSignInRefused(browser, baseURL, tag, oldEmail, getPassword(username));
        } finally {
            await first.context.close();
            await second.context.close();
            await third.context.close();
        }
    });

    test('S5: cancel, and reject, an email change', async ({browser, baseURL, opsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(180_000);
        const tag = makeTag('s5', testInfo);
        const username = `${tag}au`;
        const oldEmail = `${username}@mail.test`;
        const firstNew = `${username}one@mail.test`;
        const secondNew = `${username}two@mail.test`;
        const thirdNew = `${username}three@mail.test`;
        // French among the server's languages and its form languages, so
        // "Signature" has a French box (footnote s).
        await opsApi.createContext({
            tag,
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            users: [{username, givenName: 'Cal', familyName: 'Probe', roles: ['author']}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        const second = await anonContext(browser, baseURL);
        try {
            // The French "Signature" box made slow to start in this browser,
            // and every uncaught script error recorded from here on.
            await context.addInitScript(slowFrenchFrames);
            const scriptErrors = [];
            page.on('pageerror', (error) => scriptErrors.push(error.message));

            const profile = new ProfilePage(page, tag);
            await profile.goto('contact');
            await waitForFrenchSignature(profile);
            const heldOnOpening = await heldFrenchFrames(page);

            // Request, then the tab's "Cancel": saved inside the tab, the
            // notice gone, the old address editable (Rule 6e).
            await requestEmailChange(profile, firstNew);
            await waitForFrenchSignature(profile);
            const heldOnSave = await heldFrenchFrames(page);
            const firstMessage = await pkpMail.find({
                to: oldEmail,
                subject: CHANGE_EMAIL_SUBJECT,
                contains: firstNew,
            });
            const firstLinks = await changeEmailLinks(pkpMail, firstMessage);
            await profile.cancelPendingEmail();
            await expect(profile.inTabNotice('contact')).toContainText(SAVED_MESSAGE);
            await expect(profile.pendingEmailNotice()).toHaveCount(0);
            await expect(profile.email()).toHaveValue(oldEmail);
            await expect(profile.email()).toBeEditable();
            await waitForFrenchSignature(profile);
            const heldOnCancel = await heldFrenchFrames(page);

            // No script error while "Signature" was slow, from the tab's
            // opening through the request's save and its "Cancel" (the guard
            // of the retired A24). The control: each of the three steps
            // built a French "Signature" box that the slow start held.
            expect(heldOnOpening, 'the opened tab held a French frame').toBeGreaterThan(0);
            expect(heldOnSave, 'the saved tab held a new French frame').toBeGreaterThan(heldOnOpening);
            expect(heldOnCancel, 'the cancelled tab held a new French frame').toBeGreaterThan(heldOnSave);
            // No script error through all three (the retired A24's guard,
            // pkp/pkp-lib#13381, served since the bundle rebuild of
            // pkp/pkp-lib#13933, 2026-12-03).
            expect(scriptErrors, 'no script error on Contact while "Signature" was slow').toEqual([]);

            // The cancelled message's "confirm" link is dead (Rule 6f).
            await page.goto(firstLinks.confirm);
            await expect(page.getByRole('heading', {name: 'Invitation Unavailable'})).toBeVisible();

            // A second request; its "reject" link asks, then discards (Rule 6d).
            await profile.goto('contact');
            await requestEmailChange(profile, secondNew);
            const secondMessage = await pkpMail.find({
                to: oldEmail,
                subject: CHANGE_EMAIL_SUBJECT,
                contains: secondNew,
            });
            const secondLinks = await changeEmailLinks(pkpMail, secondMessage);
            await page.goto(secondLinks.reject);
            await expect(page.getByRole('heading', {name: 'Decline Invitation'})).toBeVisible();
            await expect(
                page.getByText(
                    'Are you sure you want to decline this invitation? Confirm the decline by clicking the button below.'
                )
            ).toBeVisible();
            await page.getByRole('button', {name: 'Confirm Decline Invitation', exact: true}).click();
            await page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 30_000});
            await profile.expectOpen('contact');
            await expect(profile.email()).toHaveValue(oldEmail);
            await expect(profile.email()).toBeEditable();
            await expect(profile.pendingEmailNotice()).toHaveCount(0);
            await expect(profile.toast).toContainText(SAVED_MESSAGE);

            // That message's "confirm" link is now dead too.
            await page.goto(secondLinks.confirm);
            await expect(page.getByRole('heading', {name: 'Invitation Unavailable'})).toBeVisible();

            // A third request; its "confirm" link in the signed-out second
            // browser: the Login page first, and after the sign-in the
            // Contact tab with the third address, already in force (Rule 6c).
            await profile.goto('contact');
            await requestEmailChange(profile, thirdNew);
            const thirdMessage = await pkpMail.find({
                to: oldEmail,
                subject: CHANGE_EMAIL_SUBJECT,
                contains: thirdNew,
            });
            const thirdLinks = await changeEmailLinks(pkpMail, thirdMessage);
            const secondPage = await second.newPage();
            await secondPage.goto(thirdLinks.confirm);
            await expect(secondPage.locator('form#login')).toBeVisible();
            await new LoginPage(secondPage).signIn(username, getPassword(username));
            await secondPage.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 30_000});
            const secondProfile = new ProfilePage(secondPage, tag);
            await secondProfile.expectOpen('contact');
            await expect(secondProfile.email()).toHaveValue(thirdNew);
            await expect(secondProfile.email()).toBeEditable();
            await expect(secondProfile.pendingEmailNotice()).toHaveCount(0);

            // Control: the old address's mailbox holds the three requests
            // and nothing else; "Cancel" sent no email (Rule 6e).
            expect(await pkpMail.count({to: oldEmail, subject: CHANGE_EMAIL_SUBJECT})).toBe(3);
            expect(await pkpMail.count({to: oldEmail})).toBe(3);
        } finally {
            await context.close();
            await second.close();
        }
    });

    test('S6: take a role and give it up', async ({browser, baseURL, opsApi, asUser}, testInfo) => {
        test.slow();
        test.setTimeout(180_000);
        const tag = makeTag('s6', testInfo);
        const tagB = makeTag('s6b', testInfo);
        const tagC = makeTag('s6c', testInfo);
        const username = `${tag}rd`;
        const manager = `${tag}mg`;
        const email = `${username}@mail.test`;
        const name = 'Rae Scratch';
        const contextName = `Scratch context ${tag}`;
        const contextNameB = `Scratch context ${tagB}`;
        const contextNameC = `Scratch context ${tagC}`;
        // Stored for the whole site, so each word is this run's own. Short,
        // so the three leave room on the box's one line: where the half-typed
        // word's tag fills it, the box grows a line, "Save" moves from under
        // the pointer and the press sends nothing (T-ops-1 of the 2026-12-24
        // run).
        const own = tag.slice(-5);
        const interest = `glaciology${own}`;
        const interests = [interest, `ethnobotany${own}`, `palynology${own}`];
        // A Reader who holds no other role (the scenario API has no reviewer
        // key on OPS, and none is needed), the same Reader (and the same
        // manager) enrolled in a second scratch server by naming the
        // username again, and a third one the site does not show to the
        // public, where nobody of theirs is enrolled (fn-s).
        await opsApi.createContext({
            tag,
            users: [
                {username, givenName: 'Rae', familyName: 'Scratch', roles: ['reader']},
                {username: manager, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
            ],
        });
        await opsApi.createContext({
            tag: tagB,
            users: [
                {username, givenName: 'Rae', familyName: 'Scratch', roles: ['reader']},
                {username: manager, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
            ],
        });
        await opsApi.createContext({tag: tagC, context: {enabled: false}});

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        try {
            const profile = new ProfilePage(page, tag);
            await profile.goto('roles');

            // Under "Roles": exactly Reader (ticked) and Author on a preprint
            // server (OPS1); no reviewer box and no editorial box; the server
            // not named; a closed fold reading "Register with other servers"
            // (Rules 8a, 8c). The two boxes offered are the positive control
            // for the absent third one, read from the same list.
            await expect(profile.rolesHeading()).toBeVisible();
            expect(await profile.currentContextRoleLabels()).toEqual(SERVER_ROLE_BOXES);
            await expect(profile.roleBox('Reader')).toBeChecked();
            await expect(profile.roleBox('Author')).not.toBeChecked();
            await expect(profile.currentContextSection().getByRole('checkbox', {name: /Reviewer/})).toHaveCount(0);
            await expect(profile.form('roles').getByRole('checkbox', {name: /Reviewer/})).toHaveCount(0);
            await expect(profile.currentContextSection()).not.toContainText(contextName);
            await expect(profile.otherContextsLinkText()).toHaveText(OTHER_SERVERS);
            expect(await profile.isOtherContextsOpen()).toBe(false);

            // Tick Author, save, reload: held; Users & Roles lists both roles;
            // the public masthead does not list the account (Rule 8b, Side
            // effects).
            await profile.roleBox('Author').check();
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            // (The address names the tab, so the reload reopens Roles.)
            await page.reload();
            await profile.expectOpen('roles');
            await expect(profile.roleBox('Author')).toBeChecked();
            const managerPage = await (await asUser(manager)).newPage();
            let row = await usersRolesRow(managerPage, tag, username, email);
            await expect(row).toContainText('Reader');
            await expect(row).toContainText('Author');
            await expectMastheadWithout(managerPage, tag, name);

            // Untick Author, save: the role is gone from that list; the
            // masthead still does not list the account.
            await profile.roleBox('Author').uncheck();
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            row = await usersRolesRow(managerPage, tag, username, email);
            await expect(row).toContainText('Reader');
            await expect(row).not.toContainText('Author');
            await expectMastheadWithout(managerPage, tag, name);

            // A role in the other server: the fold opened reads "Hide other
            // servers" and names the second server with its own boxes,
            // Reader ticked, and does not name the third, not public on the
            // site; Author ticked under the second and saved is listed on
            // that server's Users & Roles (Rule 8c).
            await profile.toggleOtherContexts();
            await expect(profile.otherContextsLinkText()).toHaveText(HIDE_OTHER_SERVERS);
            expect(await profile.isOtherContextsOpen()).toBe(true);
            await expect(profile.contextSection(contextNameB)).toBeVisible();
            await expect(profile.contextRoleBox(contextNameB, 'Reader')).toBeChecked();
            await expect(profile.contextRoleBox(contextNameB, 'Author')).not.toBeChecked();
            await expect(profile.contextSection(contextNameB).getByRole('checkbox', {name: /Reviewer/})).toHaveCount(0);
            await expect(profile.form('roles')).toContainText(contextNameB);
            await expect(profile.form('roles')).not.toContainText(contextNameC);
            await profile.contextRoleBox(contextNameB, 'Author').check();
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            const rowB = await usersRolesRow(managerPage, tagB, username, email);
            await expect(rowB).toContainText('Reader');
            await expect(rowB).toContainText('Author');

            // "Reviewing interests": one ended with Enter, one with a comma,
            // one left as typed; all three are listed on reopening (Rule 8d).
            await profile.goto('roles');
            await expect(profile.interestChips()).toHaveCount(0);
            await profile.addInterest(interests[0]);
            await profile.addInterest(interests[1], {terminator: ','});
            await profile.interestsInput().pressSequentially(interests[2]);
            await expect(profile.interestChips()).toHaveCount(2);
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await profile.goto('roles');
            await expectInterests(profile, interests);

            // "Save" with nothing changed: the three are still listed.
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await profile.goto('roles');
            await expectInterests(profile, interests);

            // An interest suggested to another user: the Preprint Server
            // Manager, on their own Roles tab, types "glac" and is offered
            // nothing; typed on to the whole word, it is suggested (Rule 8d).
            // Each read is bounded by the lookup's own answer to what the
            // box holds, the second being the control for the first.
            const managerProfile = new ProfilePage(managerPage, tag);
            await managerProfile.goto('roles');
            const suggestions = managerProfile.interestSuggestions().filter({visible: true});
            expect(await managerProfile.typeInterest(interest.slice(0, 4))).toEqual([]);
            await expect(suggestions).toHaveCount(0);
            expect(await managerProfile.typeInterest(interest.slice(4))).toEqual([interest]);
            await expect(suggestions).toHaveText([interest]);
            // (Escape first: with the list open, emptying the box alone puts
            // the word back; screen notes, ccK3.)
            await managerProfile.interestsInput().press('Escape');
            await managerProfile.interestsInput().fill('');

            // The site-level Roles tab: the account holding a role in two
            // servers, the page stays at the site level and lists both
            // servers inline, each under its own name, with no fold link
            // (Rule 3; the server-level link above is the control), and does
            // not name the third (Rule 8c).
            const site = new ProfilePage(page, null);
            await site.goto('identity');
            await expect(page).toHaveURL(/\/index\/(en\/)?user\/profile/);
            await site.open('roles');
            await expect(site.contextSection(contextName)).toBeVisible();
            await expect(site.contextRoleBox(contextName, 'Reader')).toBeChecked();
            await expect(site.contextRoleBox(contextName, 'Author')).not.toBeChecked();
            await expect(site.contextSection(contextNameB)).toBeVisible();
            await expect(site.contextRoleBox(contextNameB, 'Reader')).toBeChecked();
            await expect(site.contextRoleBox(contextNameB, 'Author')).toBeChecked();
            await expect(site.otherContextsLink()).toHaveCount(0);
            await expect(site.form('roles')).not.toContainText(OTHER_SERVERS);
            await expect(site.form('roles')).not.toContainText(contextNameC);

            // The site-level Notifications tab: the first row's "Enable…"
            // box unticked and saved; the first server's own tab shows the
            // box still ticked (Rule 11). Restored afterwards (fn-s).
            await site.open('notifications');
            const sitePair = site.notificationPair('notificationNewAnnouncement');
            await expect(sitePair.allow).toBeChecked();
            await sitePair.allow.uncheck();
            await site.save();
            await expect(site.toast).toContainText(SAVED_MESSAGE);
            await site.open('identity');
            await site.open('notifications');
            await expect(sitePair.allow).not.toBeChecked();
            await profile.goto('notifications');
            await expect(profile.notificationPair('notificationNewAnnouncement').allow).toBeChecked();
            await site.goto('identity');
            await site.open('notifications');
            await sitePair.allow.check();
            await site.save();
            await expect(site.toast).toContainText(SAVED_MESSAGE);

            // Control: the Preprint Server Manager's own Roles tab shows the
            // same boxes, with no "Preprint Server Manager" box (Rule 8a).
            expect(await managerProfile.currentContextRoleLabels()).toEqual(SERVER_ROLE_BOXES);
            await expect(managerProfile.roleBox('Preprint Server Manager')).toHaveCount(0);
            await expect(managerProfile.form('roles').getByText(/Preprint Server manager/i)).toHaveCount(0);
        } finally {
            await context.close();
        }
    });

    test('S7: set a profile image, then remove it', async ({browser, baseURL, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const username = `${tag}au`;
        await opsApi.createContext({
            tag,
            users: [{username, givenName: 'Pia', familyName: 'Public', roles: ['author']}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        try {
            // A refused upload raises a browser alert (Rule 9a), and one over
            // unsaved texts the leave-page question: every dialog is recorded
            // and accepted from here on, so it is read instead of hanging
            // the test.
            const dialogs = recordBrowserDialogs(page, {fallback: 'accept'});
            const profile = new ProfilePage(page, tag);
            await profile.goto('public');
            await expect(profile.form('public').getByRole('button', {name: 'Upload File'})).toBeVisible();
            await expect(profile.deleteImageButton()).toHaveCount(0);

            // A .png of 400 × 100: the page reloads on the Public tab with
            // "Delete" under "Profile Image", the picture now 150 × 100, only
            // the side over 150 cut (Rule 9a).
            await profile.uploadImage(FLAT_IMAGE_FIXTURE);
            await profile.expectSelectedTab('public');
            await expect(profile.deleteImageButton()).toBeVisible();
            await profile.expectProfileImageSize({width: 150, height: 100});
            expect(dialogs.messages).toEqual([]);

            // A file that is not an image (Rule 9a). A plain-text file by its
            // own name: the uploader refuses it before anything is sent, with
            // "File extension error." inside the upload area, no alert and no
            // page reload (T-ops-1 of the 2026-09-13 run, as T-ojs-1 and
            // T-omp-1: the spec's sentence is the server's, see below). The
            // reload that the accepted .png caused above is the control for
            // "no page reload"; the alert of the second refusal below is the
            // control for "no alert".
            let reloaded = false;
            page.once('load', () => {
                reloaded = true;
            });
            const uploads = countPosts(page, /upload-profile-image/);
            await profile.chooseImageFile(TEXT_FIXTURE);
            await expect(profile.uploaderError()).toHaveText('File extension error.');
            expect(uploads.count).toBe(0);
            expect(reloaded).toBe(false);
            expect(dialogs.messages).toEqual([]);
            await expect(profile.deleteImageButton()).toBeVisible();

            // The same text under an image's name: sent, refused by the
            // server with "The file could not be uploaded or revised." inside
            // the upload area and as a browser alert, with no page reload;
            // after a reload the "Delete" button is still there, the existing
            // image survives (Rule 9a).
            await profile.chooseImageFile(TEXT_AS_IMAGE_FIXTURE);
            await expect(profile.uploaderError()).toHaveText(UPLOAD_REFUSED);
            await expect.poll(() => dialogs.messages).toEqual([UPLOAD_REFUSED]);
            expect(dialogs.types).toEqual(['alert']);
            await expect.poll(() => uploads.count).toBe(1);
            expect(reloaded).toBe(false);
            await expect(profile.deleteImageButton()).toBeVisible();
            await page.reload();
            await profile.expectOpen('public');
            await profile.expectSelectedTab('public');
            await expect(profile.deleteImageButton()).toBeVisible();
            // (The error line is an always-present box; the reload empties it.)
            await expect(profile.uploaderError()).toHaveText('');

            // An upload with texts not saved: the browser asks its own
            // leave-page question, and leaving reloads the tab with "Delete"
            // under the image and both boxes empty; the texts, in their boxes
            // just before (the control), are lost, and nothing was saved
            // (Rule 9a).
            const draftSaves = countSaves(page);
            await profile.expectBioEditorReady();
            await profile.bioEditorBody().click();
            await profile.bioEditorBody().fill('Draft bio.');
            await profile.typeHomepage('https://example.org/draft');
            await expect(profile.bioEditorBody()).toHaveText('Draft bio.');
            await expect(profile.homepage()).toHaveValue('https://example.org/draft');
            await profile.uploadImage(FLAT_IMAGE_FIXTURE);
            expect(dialogs.types).toEqual(['alert', 'beforeunload']);
            await profile.expectSelectedTab('public');
            await expect(profile.deleteImageButton()).toBeVisible();
            await expect(profile.homepage()).toHaveValue('');
            await profile.expectBioEditorReady();
            await expect(profile.bioEditorBody()).toHaveText('');
            expect(draftSaves.count).toBe(0);

            // A bio and a homepage without "http://": refused in the browser,
            // nothing sent, the bio stays (Rule 9c).
            const saves = countSaves(page);
            const bio = `Bio statement ${tag}`;
            await profile.expectBioEditorReady();
            await profile.bioEditorBody().click();
            await profile.bioEditorBody().fill(bio);
            await profile.homepage().fill('example.org/home');
            await profile.saveButton().click();
            await expect(profile.fieldError(URL_INVALID)).toBeVisible();
            expect(saves.count).toBe(0);
            await expect(profile.bioEditorBody()).toContainText(bio);

            // Corrected, typed as a person types it: the sentence goes from
            // under the box before any save (its presence just above is the
            // control); saved at the top right alone, and the sentence still
            // not under the box (Rule 9c).
            await profile.typeHomepage('https://example.org/home');
            await expect(profile.fieldError(URL_INVALID)).toHaveCount(0);
            expect(saves.count).toBe(0);
            await profile.save();
            expect(saves.count).toBe(1);
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await expect(profile.toast).not.toContainText(URL_INVALID);
            await expect(profile.fieldError(URL_INVALID)).toHaveCount(0);
            await expect(profile.homepage()).toHaveValue('https://example.org/home');

            // "Delete": the page reloads without the button; the bio and the
            // homepage stay (Rule 9b).
            await profile.deleteImage();
            await profile.expectSelectedTab('public');
            await expect(profile.form('public').getByRole('button', {name: 'Upload File'})).toBeVisible();
            await expect(profile.deleteImageButton()).toHaveCount(0);
            await expect(profile.homepage()).toHaveValue('https://example.org/home');
            await profile.expectBioEditorReady();
            await expect(profile.bioEditorBody()).toContainText(bio);
        } finally {
            await context.close();
        }
    });

    test('S8: change the password', async ({browser, baseURL, opsApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(180_000);
        const tag = makeTag('s8', testInfo);
        const username = `${tag}au`;
        const email = `${username}@mail.test`;
        const controlEmail = `${username}ctl@mail.test`;
        // Short passwords on purpose: the boxes cut input at 32 characters (A7).
        const current = `pw${tag}`;
        const next = `new${tag}`;
        await opsApi.createContext({
            tag,
            users: [{username, givenName: 'Pat', familyName: 'Password', roles: ['author'], password: current}],
        });

        // Two browsers signed in as the same account.
        const first = await freshLogin(browser, baseURL, tag, username, current);
        const second = await freshLogin(browser, baseURL, tag, username, current);
        try {
            const other = new ProfilePage(second.page, tag);
            await other.goto('identity');

            const profile = new ProfilePage(first.page, tag);
            await profile.goto('password');
            await expect(profile.form('password').getByText(PASSWORD_TOO_SHORT)).toBeVisible();

            // All three boxes empty: the browser stops the save, "This field
            // is required." under "Current password" and "New password", not
            // under "Repeat new password", no notice and nothing sent (Fields,
            // Password tab; the two sentences shown are the control for the
            // third's absence, the accepted saves below for "nothing sent").
            const saves = countSaves(first.page);
            await profile.saveButton().click();
            const passwordForm = profile.form('password');
            await expect(passwordForm.locator('input[name="oldPassword"] + label.error')).toHaveText(REQUIRED);
            await expect(passwordForm.locator('input[name="password"] + label.error')).toHaveText(REQUIRED);
            await expect(passwordForm.locator('label.error', {hasText: REQUIRED})).toHaveCount(2);
            await expect(passwordForm.locator('input[name="password2"] + label.error')).toHaveCount(0);
            await expect(profile.passwordErrorNotice()).toHaveCount(0);
            expect(saves.count).toBe(0);

            // One box empty. "New password": stopped in the browser too, the
            // sentence under that box alone, no notice, and the two typed
            // passwords still in their boxes.
            await profile.fillPasswords({current, next: '', repeat: next});
            await profile.saveButton().click();
            await expect(profile.passwordBoxError('new')).toHaveText(REQUIRED);
            await expect(profile.passwordBoxError('new')).toBeVisible();
            await expect(passwordForm.locator('label.error').filter({visible: true})).toHaveCount(1);
            await expect(profile.passwordErrorNotice()).toHaveCount(0);
            await expect(profile.currentPassword()).toHaveValue(current);
            await expect(profile.repeatPassword()).toHaveValue(next);
            expect(saves.count).toBe(0);

            // "Repeat new password": sent, and refused in the notice with the
            // mismatch, the three boxes emptied.
            await profile.fillPasswords({current, next, repeat: ''});
            await profile.save();
            expect(saves.count).toBe(1);
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORDS_MISMATCH);
            await expect(profile.currentPassword()).toHaveValue('');
            await expect(profile.newPassword()).toHaveValue('');
            await expect(profile.repeatPassword()).toHaveValue('');

            // A wrong current password: the notice with that sentence, the
            // three boxes emptied (Rule 10a).
            await profile.fillPasswords({current: `wrong${tag}`, next});
            await profile.save();
            expect(saves.count).toBe(2);
            await expect(profile.passwordErrorNotice()).toContainText(REFUSED_HEADING);
            await expect(profile.passwordErrorNotice()).toContainText(CURRENT_PASSWORD_WRONG);
            await expect(profile.currentPassword()).toHaveValue('');
            await expect(profile.newPassword()).toHaveValue('');
            await expect(profile.repeatPassword()).toHaveValue('');

            // Two different new passwords: "do not match" in the notice and
            // under "New password"; the current-password sentence is gone.
            await profile.fillPasswords({current, next, repeat: `${next}x`});
            await profile.save();
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORDS_MISMATCH);
            await expect(profile.passwordErrorNotice()).not.toContainText(CURRENT_PASSWORD_WRONG);
            await expect(profile.newPasswordSubLabel()).toHaveText(PASSWORDS_MISMATCH);

            // The current password as the new one.
            await profile.fillPasswords({current, next: current});
            await profile.save();
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORD_SAME_AS_OLD);
            await expect(profile.newPassword()).toHaveValue('');

            // Five letters and a space: refused as too short, so the space
            // does not count (Rule 10a; the save with spaces around a long
            // enough password below is the control).
            await profile.fillPasswords({current, next: 'abcde '});
            await profile.save();
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORD_TOO_SHORT);
            await expect(profile.passwordErrorNotice()).not.toContainText(PASSWORD_SAME_AS_OLD);
            await expect(profile.newPassword()).toHaveValue('');

            // A new password under the minimum: the too-short sentence in the
            // notice and under "New password", in place of the hint (Rule 10a).
            await profile.fillPasswords({current, next: 'np1'});
            await profile.save();
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORD_TOO_SHORT);
            await expect(profile.newPasswordSubLabel()).toHaveText(PASSWORD_TOO_SHORT);
            await expect(profile.form('password').getByText(PASSWORD_TOO_SHORT)).toHaveCount(2);

            // A valid new password, typed with a space before and after it
            // (the sign-in below leaves them out, Rule 10a): saved at the top right, and the "np1"
            // attempt's notice, visible just above (the positive control), is
            // gone (Rule 10b). The notice stays up beside the toast for a
            // while: it is a trivial notification that fades about 6 s after
            // it appeared (probe 2026-10-06), so the wait covers that. The
            // boxes left filled and the empty line under "New password" are
            // A11's and are not asserted.
            await profile.fillPasswords({current, next: ` ${next} `});
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await expect(profile.passwordErrorNotice()).toHaveCount(0, {timeout: 20_000});

            // The other browser's full reload lands on the Login page.
            await second.page.goto(other.url('identity'));
            await expect(second.page.locator('form#login')).toBeVisible();
            await expect(second.page).toHaveURL(/\/login/);

            // The mailbox: no email on a password change (Side effects). The
            // read is bounded by a message the test triggers to the same
            // address afterwards, an email-change request from the session
            // that stays signed in (fn-s): once that arrived, it is the
            // address's only message.
            await profile.open('contact');
            await requestEmailChange(profile, controlEmail);
            await pkpMail.find({to: email, subject: CHANGE_EMAIL_SUBJECT, contains: controlEmail});
            expect(await pkpMail.count({to: email})).toBe(1);

            // The session that changed it stays signed in; after a sign-out
            // the new password, without the spaces, works and the old one is
            // refused.
            await signOut(first.page);
            const loginPage = new LoginPage(first.page);
            await loginPage.signIn(username, next);
            await expect(first.page).not.toHaveURL(/\/login/);
            await expectSignInRefused(browser, baseURL, tag, username, current);
        } finally {
            await first.context.close();
            await second.context.close();
        }
    });

    test('S9: create and delete an API key', async ({browser, baseURL, opsApi, playwright}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const tagB = makeTag('s9b', testInfo);
        const username = `${tag}au`;
        const noRole = `${tag}no`;
        // An Author of two servers (named again in the second), and an
        // account whose one role has ended, so it holds none (fn-s).
        await opsApi.createContext({
            tag,
            users: [
                {username, givenName: 'Kay', familyName: 'Api', roles: ['author']},
                {username: noRole, givenName: 'Nora', familyName: 'Norole', roles: [], pastRoles: [{role: 'reader'}]},
            ],
        });
        await opsApi.createContext({
            tag: tagB,
            users: [{username, givenName: 'Kay', familyName: 'Api', roles: ['author']}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        const second = await freshLogin(browser, baseURL, tag, noRole);
        // The application: a request context with no session of its own (fn-s).
        const application = await playwright.request.newContext({baseURL});
        try {
            const profile = new ProfilePage(page, tag);
            await profile.goto('apiKey');
            const saves = countSaves(page);

            // "None" beside "Create API Key" and the generate note (Rule 12a).
            await expect(profile.apiKeyBox()).toHaveValue('None');
            await expect(profile.createApiKeyButton()).toBeVisible();
            await expect(profile.deleteApiKeyButton()).toHaveCount(0);
            await expect(profile.apiKeyNote()).toHaveText(API_KEY_GENERATE_NOTE);

            // Create: a long key replaces "None", "Delete" and the remove
            // note appear, saved inside the tab (Rule 12b).
            await profile.createApiKey();
            expect(saves.count).toBe(1);
            await expect(profile.apiKeyBox()).toHaveValue(/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/);
            const key = await profile.apiKeyBox().inputValue();
            expect(key.length).toBeGreaterThan(100);
            await expect(profile.deleteApiKeyButton()).toBeVisible();
            await expect(profile.createApiKeyButton()).toHaveCount(0);
            await expect(profile.apiKeyNote()).toHaveText(API_KEY_REMOVE_NOTE);
            await profile.expectSavedInTab('apiKey');

            // Reloaded: the same key.
            await profile.goto('apiKey');
            await expect(profile.apiKeyBox()).toHaveValue(key);

            // The application given the key: its request is answered.
            let answer = await applicationRequest(application, tag, key);
            expect(answer.status()).toBe(200);
            expect(await answer.json()).toHaveProperty('items');

            // The same key in the other server and at the site level (the
            // account holds a role in two servers, so the page stays there),
            // and the application's request to the second server is answered
            // too (Rule 12). Then back to the first server's tab.
            const profileB = new ProfilePage(page, tagB);
            await profileB.goto('apiKey');
            await expect(page).toHaveURL(new RegExp(`/${tagB}/(en/)?user/profile`));
            await expect(profileB.apiKeyBox()).toHaveValue(key);
            const site = new ProfilePage(page, null);
            await site.goto('apiKey');
            await expect(page).toHaveURL(/\/index\/(en\/)?user\/profile/);
            await expect(site.apiKeyBox()).toHaveValue(key);
            answer = await applicationRequest(application, tagB, key);
            expect(answer.status()).toBe(200);
            expect(await answer.json()).toHaveProperty('items');
            await profile.goto('apiKey');
            await expect(profile.apiKeyBox()).toHaveValue(key);

            // "Delete" then Cancel in the browser's dialog: the key stays and
            // nothing is sent (Rule 12c; the OK press below is the control).
            await profile.deleteApiKey({confirm: false});
            await expect(profile.apiKeyBox()).toHaveValue(key);
            await expect(profile.deleteApiKeyButton()).toBeVisible();
            expect(saves.count).toBe(1);
            // The application's request, sent again, is still answered.
            answer = await applicationRequest(application, tag, key);
            expect(answer.status()).toBe(200);
            expect(await answer.json()).toHaveProperty('items');

            // "Delete" then OK: back to "None" with "Create API Key", saved
            // inside the tab.
            await profile.deleteApiKey({confirm: true});
            expect(saves.count).toBe(2);
            await expect(profile.apiKeyBox()).toHaveValue('None');
            await expect(profile.createApiKeyButton()).toBeVisible();
            await expect(profile.deleteApiKeyButton()).toHaveCount(0);
            await profile.expectSavedInTab('apiKey');
            // The application's request with the deleted key is refused at
            // once (Side effects, "On deleting an API key"; the two answered
            // requests above are the control).
            answer = await applicationRequest(application, tag, key);
            expect(answer.status()).toBe(401);
            expect((await answer.json()).error).toBe(API_UNAUTHORIZED);

            // A second key differs from the deleted one (Rule 12b).
            await profile.createApiKey();
            expect(saves.count).toBe(3);
            await expect(profile.apiKeyBox()).toHaveValue(/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/);
            const secondKey = await profile.apiKeyBox().inputValue();
            expect(secondKey).not.toBe(key);
            await expect(profile.deleteApiKeyButton()).toBeVisible();
            // Control: throughout, no message at the top right: here and at
            // each change above the tab answers inside itself (Rule 2a).
            await profile.expectSavedInTab('apiKey');

            // An account with no role: it makes a key on the first server's
            // tab, and the application's request with that key is refused
            // for the role (Rule 12; the Author's answered requests above are
            // the control).
            const noRoleProfile = new ProfilePage(second.page, tag);
            await noRoleProfile.goto('apiKey');
            await expect(second.page).toHaveURL(new RegExp(`/${tag}/(en/)?user/profile`));
            await expect(noRoleProfile.apiKeyBox()).toHaveValue('None');
            await noRoleProfile.createApiKey();
            await expect(noRoleProfile.apiKeyBox()).toHaveValue(/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/);
            await noRoleProfile.expectSavedInTab('apiKey');
            const noRoleKey = await noRoleProfile.apiKeyBox().inputValue();
            expect(noRoleKey).not.toBe(secondKey);
            answer = await applicationRequest(application, tag, noRoleKey);
            expect(answer.status()).toBe(401);
            expect((await answer.json()).errorMessage).toBe(API_NO_ROLE);
        } finally {
            await context.close();
            await second.context.close();
            await application.dispose();
        }
    });

    test('S10: the Notifications tab is a form of paired boxes', async ({browser, baseURL, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const username = `${tag}mg`;
        const email = `${username}@mail.test`;
        // A scratch server's own Preprint Server Manager, so no seeded
        // account's choices change (PRINCIPLES A7).
        await opsApi.createContext({
            tag,
            users: [{username, givenName: 'Mona', familyName: 'Manager', roles: ['manager']}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        try {
            const profile = new ProfilePage(page, tag);
            await profile.goto('notifications');

            // The description, the same four groups as a journal, one pair of
            // boxes per row, "Save" (Rule 11).
            await expect(profile.form('notifications').getByText(NOTIFICATIONS_INTRO)).toBeVisible();
            await expect(profile.notificationGroups()).toHaveText(NOTIFICATION_GROUPS);
            const rows = await profile.allowBoxes().count();
            expect(rows).toBeGreaterThan(0);
            await expect(profile.emailBoxes()).toHaveCount(rows);
            await expect(profile.saveButton()).toBeVisible();

            // Unticking an "Enable…" box greys out its email box, unticked.
            const pair = profile.notificationPair('notificationNewAnnouncement');
            await expect(pair.allow).toBeChecked();
            await expect(pair.email).toBeEnabled();
            await pair.allow.uncheck();
            await expect(pair.email).toBeDisabled();
            await expect(pair.email).not.toBeChecked();

            // Save, reopen: still unticked, the pairing applied again.
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await profile.open('identity');
            await profile.open('notifications');
            await expect(pair.allow).not.toBeChecked();
            await expect(pair.email).toBeDisabled();

            // Tick it again and save to restore.
            await pair.allow.check();
            await expect(pair.email).toBeEnabled();
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);

            // The second row, its "Enable…" box ticked again before the save:
            // unticked, it greys the ticked email box out, tick kept; ticked
            // again, the email box is back with its tick, and both ticks are
            // held on reopening (Rule 11).
            await profile.goto('notifications');
            const secondRow = {allow: profile.allowBoxes().nth(1), email: profile.emailBoxes().nth(1)};
            await expect(secondRow.allow).toBeChecked();
            await expect(secondRow.email).not.toBeChecked();
            await secondRow.email.check();
            await secondRow.allow.uncheck();
            await expect(secondRow.email).toBeDisabled();
            await expect(secondRow.email).toBeChecked();
            await secondRow.allow.check();
            await expect(secondRow.email).toBeEnabled();
            await expect(secondRow.email).toBeChecked();
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await profile.open('identity');
            await profile.open('notifications');
            await expect(secondRow.allow).toBeChecked();
            await expect(secondRow.email).toBeChecked();
            await expect(secondRow.email).toBeEnabled();

            // "Save" on the Roles tab with nothing changed: saved, the ticks
            // as they were, and Users & Roles still lists the Preprint Server
            // Manager role the tab never shows (Rule 8b).
            await profile.open('roles');
            expect(await profile.currentContextRoleLabels()).toEqual(SERVER_ROLE_BOXES);
            const ticksBefore = await profile.currentContextSection().getByRole('checkbox').evaluateAll(
                (boxes) => boxes.map((box) => /** @type {HTMLInputElement} */ (box).checked)
            );
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await profile.open('identity');
            await profile.open('roles');
            const ticksAfter = await profile.currentContextSection().getByRole('checkbox').evaluateAll(
                (boxes) => boxes.map((box) => /** @type {HTMLInputElement} */ (box).checked)
            );
            expect(ticksAfter).toEqual(ticksBefore);
            // (The role reads "Preprint Server manager" on the screen,
            // lowercase m: T-ops-2 of the 2026-09-13 run, as T-ojs-2 and
            // T-omp-2 on a journal and a press.)
            const row = await usersRolesRow(page, tag, username, email);
            await expect(row).toContainText('Preprint Server manager');

            // Control: reopen "Notifications" after the restore: the box is
            // ticked and its email box no longer greyed out (Rule 11).
            await profile.goto('notifications');
            await expect(pair.allow).toBeChecked();
            await expect(pair.email).toBeEnabled();
        } finally {
            await context.close();
        }
    });

    test('S11: a profile edited while impersonating is the impersonated user\'s', async ({browser, baseURL, opsApi}, testInfo) => {
        test.slow();
        test.setTimeout(180_000);
        const tag = makeTag('s11', testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        const authorEmail = `${author}@mail.test`;
        await opsApi.createContext({
            tag,
            users: [
                {username: manager, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
                {username: author, givenName: 'Ann', familyName: 'Impersonated', roles: ['author']},
            ],
        });

        // Fresh sessions: Login As migrates the manager's session (U01), and
        // the Author's own browser only reads.
        const managerSession = await freshLogin(browser, baseURL, tag, manager);
        const authorSession = await freshLogin(browser, baseURL, tag, author);
        try {
            const page = managerSession.page;
            const userMenu = new UserMenu(page);

            // The given: the Preprint Server Manager impersonates the Author
            // through Users & Roles › "Login As" and its dialog's OK (fn-s;
            // U01).
            const usersRoles = new UsersRolesPage(page, tag);
            await usersRoles.goto();
            await usersRoles.searchUsers(author);
            const row = usersRoles.userRow(authorEmail);
            await expect(row).toBeVisible({timeout: 30_000});
            await loginAsFromUsersRow(page, row);
            await userMenu.expectImpersonating(author);

            // "Edit Profile" while impersonating: the Author's username as
            // plain text (Actors).
            const profile = await openEditProfile(page, tag);
            await expect(profile.usernameText()).toContainText(author);
            await expect(profile.usernameText()).not.toContainText(manager);
            await expect(profile.givenName()).toHaveValue('Ann');

            // The Author's Contact tab saved while impersonating, the top of
            // the tab out of view, so answered at the top right (Rule 2a).
            await page.setViewportSize(ORDINARY_WINDOW);
            await profile.open('contact');
            await profile.country().selectOption({label: 'Canada'});
            await profile.affiliation().fill('Impersonated Institute');
            await profile.save();
            await profile.expectSavedAtTopRight('contact');

            // The Author, in the second browser, reads the change.
            const authorProfile = await openEditProfile(authorSession.page, tag);
            await expect(authorProfile.usernameText()).toContainText(author);
            await authorProfile.open('contact');
            await expect(authorProfile.affiliation()).toHaveValue('Impersonated Institute');
            await expect(authorProfile.country()).toHaveValue('CA');

            // Control: the Preprint Server Manager, back in their own account
            // through "Logout as {username}", reads their own Affiliation
            // unchanged (the seeded account has none; the Author's value is
            // not there).
            await userMenu.logoutAs(author);
            await page.goto(`/index.php/${tag}/dashboard/editorial`);
            await userMenu.expectOwnSession();
            const ownProfile = await openEditProfile(page, tag);
            await expect(ownProfile.usernameText()).toContainText(manager);
            await expect(ownProfile.usernameText()).not.toContainText(author);
            await ownProfile.open('contact');
            await expect(ownProfile.affiliation()).toHaveValue('');
            await expect(ownProfile.affiliation()).not.toHaveValue('Impersonated Institute');
        } finally {
            await managerSession.context.close();
            await authorSession.context.close();
        }
    });

    test('S12: the profile is copied into a new submission\'s first contributor', async ({browser, baseURL, opsApi}, testInfo) => {
        test.slow();
        test.setTimeout(180_000);
        const tag = makeTag('s12', testInfo);
        const username = `${tag}au`;
        const email = `${username}@mail.test`;
        const otherAuthor = `${tag}a2`;
        // ORCID enabled on the server, a verified iD on the first Author's
        // account and none on the second's (fn-s).
        await opsApi.createContext({
            tag,
            orcid: {enabled: true},
            users: [
                {
                    username,
                    givenName: 'Pat',
                    familyName: 'Profile',
                    roles: ['author'],
                    orcid: TEST_ORCID,
                    orcidIsVerified: true,
                },
                {username: otherAuthor, givenName: 'Oona', familyName: 'Without', roles: ['author']},
            ],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        const second = await freshLogin(browser, baseURL, tag, otherAuthor);
        try {
            // At this height the Identity tab's top is on screen at its save
            // and the Contact tab's is not (Rule 2a).
            await page.setViewportSize(ORDINARY_WINDOW);
            const profile = new ProfilePage(page, tag);
            await profile.goto('identity');

            // "Preferred Public Name": saved inside the tab.
            await profile.preferredPublicName().fill('Dr. Pat Profile');
            await profile.save();
            await profile.expectSavedInTab('identity');

            // The Contact tab: a country and an affiliation, saved at the top right.
            await profile.open('contact');
            await profile.country().selectOption({label: 'Canada'});
            await profile.affiliation().fill('Profile Institute');
            await profile.save();
            await profile.expectSavedAtTopRight('contact');

            // The Public tab: a bio and a homepage, saved at the top right.
            await profile.open('public');
            await profile.expectBioEditorReady();
            await profile.bioEditorBody().click();
            await profile.bioEditorBody().fill('Profile bio.');
            await profile.homepage().fill('https://example.org/profile');
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);

            // A new submission started on screen from My Submissions, the
            // wizard walked to its Contributors step and no further (fn-s).
            const mine = await startSubmission(page, tag, `Submission ${tag}`);

            // The first contributor's "Edit" dialog carries the profile's
            // email, country, affiliation, bio statement and homepage (Rule 7).
            await expect(wizard.contributorItem(page, 'Pat Profile')).toBeVisible();
            let modal = await wizard.openContributorEdit(page, 'Pat Profile');
            await expect(wizard.contributorInput(modal, 'email')).toHaveValue(email);
            await expect(wizard.contributorCountry(modal)).toHaveValue('CA');
            await expect(wizard.contributorAffiliations(modal)).toContainText('Profile Institute');
            await expect(wizard.contributorBioBody(modal)).toHaveText('Profile bio.');
            await expect(wizard.contributorInput(modal, 'url')).toHaveValue('https://example.org/profile');

            // The name and the ORCID: the given and family name with an empty
            // preferred-name box although the profile's "Preferred Public
            // Name" is set (A13: a record of today's screen, never a pass of
            // the hint's promise); the profile's iD with "Delete" beside it
            // and no "Request verification" (Rule 7; the second Author's
            // dialog below is the control).
            await expect(wizard.contributorInput(modal, 'givenName-en')).toHaveValue('Pat');
            await expect(wizard.contributorInput(modal, 'familyName-en')).toHaveValue('Profile');
            await expect(wizard.contributorInput(modal, 'preferredPublicName-en')).toHaveValue('');
            await expect(wizard.contributorItem(page, 'Pat Profile')).not.toContainText('Dr. Pat Profile');
            await expect(orcidField(modal)).toContainText(TEST_ORCID);
            await expect(orcidField(modal).getByRole('button', {name: 'Delete', exact: true})).toBeVisible();
            await expect(wizard.contributorRequestVerificationButton(modal)).toHaveCount(0);
            await wizard.closeContributorEdit(modal);

            // A profile without an ORCID iD: the second Author's own new
            // submission, whose first contributor has no iD, no "Delete"
            // beside one, and "Request verification" (Rule 7; the first
            // Author's dialog above is the control).
            await startSubmission(second.page, tag, `Second submission ${tag}`);
            const otherModal = await wizard.openContributorEdit(second.page, 'Oona Without');
            await expect(wizard.contributorInput(otherModal, 'email')).toHaveValue(`${otherAuthor}@mail.test`);
            await expect(wizard.contributorRequestVerificationButton(otherModal)).toBeVisible();
            await expect(orcidField(otherModal).getByRole('button', {name: 'Delete', exact: true})).toHaveCount(0);
            await expect(orcidField(otherModal)).not.toContainText(/orcid\.org\/\d/);
            await wizard.closeContributorEdit(otherModal);

            // Control: the profile's Affiliation changed afterwards; the draft
            // reopened from My Submissions still carries the copied one
            // (Cross-feature interactions). A preprint server lists its
            // drafts under "Active submissions" with "Complete submission"
            // (My Submissions OPS1), not under an "Incomplete" view.
            await profile.goto('contact');
            await profile.affiliation().fill('Later Institute');
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await profile.open('identity');
            await profile.open('contact');
            await expect(profile.affiliation()).toHaveValue('Later Institute');
            await mine.goto();
            await mine.expectViewHeading('Active submissions');
            const row = await mine.findRowByTag(tag);
            await mine.completeSubmissionButton(row).click();
            await wizard.expectWizardOpen(page);
            // The reopened draft starts again at "Details", the later rail
            // entries unreached, so Continue is the way to Contributors.
            await wizard.expectStep(page, wizard.STEPS.details);
            await wizard.continueTo(page, wizard.STEPS.files);
            await wizard.continueTo(page, wizard.STEPS.contributors);
            modal = await wizard.openContributorEdit(page, 'Pat Profile');
            await expect(wizard.contributorAffiliations(modal)).toContainText('Profile Institute');
            await expect(wizard.contributorAffiliations(modal)).not.toContainText('Later Institute');
            await wizard.closeContributorEdit(modal);
        } finally {
            await context.close();
            await second.context.close();
        }
    });

    test('S13: a leaked password accepted on the Password tab', async ({browser, baseURL, opsApi, asUser}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        const username = `${tag}au`;
        // A short password on purpose: the boxes cut input at 32 characters (A7).
        const current = `pw${tag}`;
        await opsApi.createContext({
            tag,
            users: [{username, givenName: 'Lee', familyName: 'Leaked', roles: ['author'], password: current}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username, current);
        try {
            // The site's password setting, read and left as it is: "Minimum
            // password length (characters)", 6, is the only box about
            // passwords on Site Setup › "Settings", none concerns leaked
            // ones, and Site Setup has no side tab for more (Settings, "Site
            // password policy"). The box found is the control for the words
            // not found in the same form.
            const site = new SiteSettingsPage(await (await asUser('admin')).newPage());
            await site.goto();
            const settings = await site.settings();
            await expect(settings.minPasswordLength).toHaveValue('6');
            await expect(settings.form.locator('.pkpFormField').filter({hasText: /password/i})).toHaveCount(1);
            await expect(settings.form).not.toContainText(/leak|compromised/i);
            await expect(site.sideTab('Site Setup', 'Settings')).toHaveCount(1);
            await expect(site.sideTab('Site Setup', 'Security')).toHaveCount(0);

            // The leaked password with a different repeat: the mismatch in
            // the notice and under "New password", the boxes emptied (Rule
            // 10a); the refusal is the control for the save below.
            const profile = new ProfilePage(page, tag);
            await profile.goto('password');
            await profile.fillPasswords({current, next: LEAKED_PASSWORD, repeat: LEAKED_REPEAT_MISMATCH});
            await profile.save();
            await expect(profile.passwordErrorNotice()).toContainText(REFUSED_HEADING);
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORDS_MISMATCH);
            await expect(profile.newPasswordSubLabel()).toHaveText(PASSWORDS_MISMATCH);
            await expect(profile.newPassword()).toHaveValue('');
            await expect(profile.toast).not.toContainText(SAVED_MESSAGE);

            // Typed twice, it goes through, at the top right (Rule 10a).
            await profile.fillPasswords({current, next: LEAKED_PASSWORD});
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);

            // Control: signed out, the leaked password signs in, and the old
            // one no longer does: the password was changed.
            await signOut(page);
            await new LoginPage(page).signIn(username, LEAKED_PASSWORD);
            await expect(page).not.toHaveURL(/\/login/);
            await expect(userNavName(page, username)).toBeVisible();
            await expectSignInRefused(browser, baseURL, tag, username, current);
        } finally {
            await context.close();
        }
    });

    test('S14: names on a server whose language is not the site\'s', async ({browser, baseURL, opsApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s14', testInfo);
        const username = `${tag}au`;
        // French first, and alone on the forms; English for the screens. The
        // Author has an English given name and nothing else (fn-s).
        await opsApi.createContext({
            tag,
            context: {
                name: {en: `Scratch context ${tag}`, fr_CA: `Contexte ${tag}`},
                primaryLocale: 'fr_CA',
                supportedLocales: ['fr_CA', 'en'],
                supportedFormLocales: ['fr_CA'],
            },
            users: [{username, givenName: {en: 'Edward'}, roles: ['author']}],
        });

        // The English screens, by the language in the address.
        const {context, page} = await freshLogin(browser, baseURL, `${tag}/en`, username);
        try {
            await page.setViewportSize(ORDINARY_WINDOW);
            const profile = new ProfilePage(page, `${tag}/en`);
            await profile.goto('identity');
            const saves = countSaves(page);

            // The two "Given Name" boxes: the French one, empty; a click into
            // it opens the panel named for English with the English name
            // (Fields & validation, the multilingual fields).
            const givenPanel = profile.localePopover('identity', 'givenName');
            await expect(profile.givenName('fr_CA')).toBeVisible();
            await expect(profile.givenName('fr_CA')).toHaveValue('');
            await expect(givenPanel).toBeHidden();
            await profile.givenName('fr_CA').click();
            await expect(givenPanel).toBeVisible();
            await expect(profile.localePopoverLabel('identity', 'givenName')).toHaveText(/English/);
            await expect(profile.localePopoverBox('identity', 'givenName', 'en')).toBeVisible();
            await expect(profile.localePopoverBox('identity', 'givenName', 'en')).toHaveValue('Edward');

            // The French name empty: stopped in the browser, the sentence
            // under "Given Name", nothing sent, the initials included (the
            // saves below are the control).
            await profile.avatarInitials().pressSequentially('zq');
            await expect(profile.avatarInitials()).toHaveValue('ZQ');
            await profile.saveButton().click();
            await expect(profile.fieldError(REQUIRED)).toBeVisible();
            await expect(profile.fieldError(REQUIRED)).toHaveAttribute('for', /^givenName-fr_CA-/);
            expect(saves.count).toBe(0);

            // The English name emptied: sent, and refused by the server in
            // the tab and in place of the label "Given Name" (Rule 2b).
            await expect(profile.boxLabel('identity', 'givenName')).toContainText('Given Name');
            await profile.givenName('fr_CA').fill('Édouard');
            await expect(profile.givenName('en')).toBeVisible();
            await profile.givenName('en').fill('');
            await profile.save();
            expect(saves.count).toBe(1);
            await profile.expectRefusedInTab('identity', GIVEN_NAME_REQUIRED);
            await expect(profile.boxLabel('identity', 'givenName')).toContainText(GIVEN_NAME_REQUIRED);
            await expect(profile.boxLabel('identity', 'givenName')).not.toContainText('Given Name');

            // Both names filled: saved; a reload keeps both, and the avatar
            // shows the initials (Rule 5).
            await expect(profile.givenName('fr_CA')).toHaveValue('Édouard');
            await profile.givenName('fr_CA').click();
            await expect(profile.givenName('en')).toBeVisible();
            await profile.givenName('en').fill('Edward');
            await profile.save();
            expect(saves.count).toBe(2);
            await profile.expectSavedInTab('identity');
            await page.reload();
            await profile.expectOpen('identity');
            await expect(profile.givenName('fr_CA')).toHaveValue('Édouard');
            await expect(profile.givenName('en')).toHaveValue('Edward');
            await expect(userNav(page).getByRole('button', {name: /^ZQ /})).toBeVisible();

            // Control: "Contact" has a box for the server's language alone,
            // so a click into "Affiliation" opens no panel (the focused box
            // is the control that the click landed).
            await profile.open('contact');
            await profile.affiliation('fr_CA').click();
            await expect(profile.affiliation('fr_CA')).toBeFocused();
            await expect(profile.localePopovers('contact')).toHaveCount(0);
            await expect(profile.form('contact').locator('input[name^="affiliation["]')).toHaveCount(1);
        } finally {
            await context.close();
        }
    });

    test('S15: the Preprint Server Manager decides which roles a user may take', async ({browser, baseURL, opsApi, asUser}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        // The Roles list has no fixed order and its first row has no
        // "Settings" arrow (U54), so a run in which a role this scenario
        // opens landed first is taken again on a fresh server.
        await replayWhenFirstRow(testInfo, async () => {
            const tag = makeTag('s15', testInfo);
            const username = `${tag}rd`;
            const manager = `${tag}mg`;
            const email = `${username}@mail.test`;
            // The server's own role, level Author, its "Role Options" boxes
            // as the window leaves them: self-registration not ticked (fn-s).
            await opsApi.createContext({
                tag,
                customRoles: [{key: 'correspondent', level: 'author', name: CUSTOM_ROLE, abbrev: 'FC'}],
                users: [
                    {username, givenName: 'Rae', familyName: 'Scratch', roles: ['reader']},
                    {username: manager, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
                ],
            });

            const {context, page} = await freshLogin(browser, baseURL, tag, username);
            try {
                // No box for the role (Rule 8a).
                const profile = new ProfilePage(page, tag);
                await profile.goto('roles');
                expect(await profile.currentContextRoleLabels()).toEqual(SERVER_ROLE_BOXES);
                await expect(profile.roleBox('Reader')).toBeChecked();
                await expect(profile.roleBox(CUSTOM_ROLE)).toHaveCount(0);

                // An editorial role's window: the option greyed out (Rule 8a;
                // enabled in the next window, the control). "Cancel" closes it.
                const managerPage = await (await asUser(manager)).newPage();
                const rolesTab = new RolesTab(managerPage, tag, {stages: []});
                await rolesTab.goto();
                let roleWindow = await rolesTab.openEdit('Moderator');
                await expect(roleWindow.optionBox(SELF_REGISTRATION)).toBeVisible();
                await expect(roleWindow.optionBox(SELF_REGISTRATION)).toBeDisabled();
                await roleWindow.cancel();

                // The role opened to users: a box for it, unticked, on the
                // Reader's tab; taken, both roles are listed on Users & Roles
                // (Rule 8b).
                roleWindow = await rolesTab.openEdit(CUSTOM_ROLE);
                await expect(roleWindow.optionBox(SELF_REGISTRATION)).toBeEnabled();
                await expect(roleWindow.optionBox(SELF_REGISTRATION)).not.toBeChecked();
                await roleWindow.optionBox(SELF_REGISTRATION).check();
                expect((await roleWindow.save()).status()).toBe(200);
                await page.reload();
                await profile.expectOpen('roles');
                await expect(profile.roleBox(CUSTOM_ROLE)).toBeVisible();
                await expect(profile.roleBox(CUSTOM_ROLE)).not.toBeChecked();
                const customBoxName = await profile.roleBox(CUSTOM_ROLE).getAttribute('name');
                await profile.roleBox(CUSTOM_ROLE).check();
                await profile.save();
                await expect(profile.toast).toContainText(SAVED_MESSAGE);
                let row = await usersRolesRow(managerPage, tag, username, email);
                await expect(row).toContainText('Reader');
                await expect(row).toContainText(CUSTOM_ROLE);

                // The role closed again: its box is gone, and "Save" leaves
                // the account both roles (Rule 8b).
                await rolesTab.goto();
                roleWindow = await rolesTab.openEdit(CUSTOM_ROLE);
                await expect(roleWindow.optionBox(SELF_REGISTRATION)).toBeChecked();
                await roleWindow.optionBox(SELF_REGISTRATION).uncheck();
                expect((await roleWindow.save()).status()).toBe(200);
                await page.reload();
                await profile.expectOpen('roles');
                expect(await profile.currentContextRoleLabels()).toEqual(SERVER_ROLE_BOXES);
                await expect(profile.roleBox('Reader')).toBeChecked();
                await expect(profile.roleBox(CUSTOM_ROLE)).toHaveCount(0);
                await expect(profile.form('roles').locator(`input[name="${customBoxName}"]`)).toHaveCount(0);
                await profile.save();
                await expect(profile.toast).toContainText(SAVED_MESSAGE);
                row = await usersRolesRow(managerPage, tag, username, email);
                await expect(row).toContainText('Reader');
                await expect(row).toContainText(CUSTOM_ROLE);

                // The server closed to registrations: after a reload none of
                // its roles has a box (the two boxes there just before are
                // the control), under the "Roles" heading and above the
                // "Reviewing interests" box, which stay (Rules 8a, 8d). The
                // tab is not saved from here on (A4).
                const boxNames = await profile
                    .roleBoxes()
                    .evaluateAll((boxes) => boxes.map((box) => /** @type {HTMLInputElement} */ (box).name));
                expect(boxNames).toHaveLength(SERVER_ROLE_BOXES.length);
                const access = new SiteAccessTab(managerPage, tag);
                await access.goto();
                await access.radio(CLOSED_TO_REGISTRATIONS).check();
                expect((await access.save()).status()).toBe(200);
                await page.reload();
                await profile.expectOpen('roles');
                await expect(profile.rolesHeading()).toBeVisible();
                await expect(profile.interestsInput()).toBeVisible();
                await expect(profile.form('roles').getByText('Reviewing interests')).toBeVisible();
                await expect(profile.roleBoxes()).toHaveCount(0);
                for (const name of [...boxNames, customBoxName]) {
                    await expect(profile.form('roles').locator(`input[name="${name}"]`)).toHaveCount(0);
                }
            } finally {
                await context.close();
            }
        });
    });
});
