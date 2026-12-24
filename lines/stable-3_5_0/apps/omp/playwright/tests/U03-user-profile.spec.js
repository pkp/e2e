// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U03-user-profile.spec.js
 *
 * User profile — OMP suite, one test per canonical scenario (1–15, all
 * common, read with the spec's press vocabulary; the press-specific fact
 * OMP1 is asserted inside S6, and the spec lists no OMP-only scenario).
 * Spec: lines/stable-3_5_0/docs/specs/U03-user-profile.md
 *
 * Deliberately NOT covered (register IDs): A2, A4, A5, A6, A7, A8, A9, A10,
 * A11, A12, A13, A14, A17, A18, A19, A20, A21, A22, A23, A25, A27, A28.
 *
 * Isolation: every account that changes is a throwaway user in a scratch
 * press seeded through the scenario endpoint (unique tags naming the app);
 * the roster and `publicknowledge` are only read (S1), and so are the
 * site's settings (S13), so nothing here needs the serial project. S10
 * runs as a scratch press's own Press Manager rather than `manager.maya`,
 * so no seeded user's notification choices are touched (PRINCIPLES A7).
 * Every sign-in that a scenario may end (sign-out, password change,
 * impersonation) or move into French (S2's Press Manager reads Users &
 * Roles in French, which flips that session's language; S14's press is
 * French first) happens in the test's own fresh browser context through
 * the real Login form, never through the shared .auth cache; the cached
 * identities used are `reader.rosa` (S1's control read), `admin` (S13's
 * read of Site Settings) and the scratch managers that only read (S6).
 * Mailpit reads are scoped by the throwaway recipient (PRINCIPLES A8) and
 * every silence claim is bounded by a message the test itself triggers.
 *
 * Where a "Save" answers on Identity and Contact goes by the window's
 * height (Rule 2a), so the tests that read the place set the window
 * themselves. Browser dialogs are recorded or answered by the test that
 * expects them: S3 the unsaved-changes question and the leave-page one, S4
 * its third browser's "Login required." alert, S7 the refused upload's
 * alert and the leave-page question, S9 the delete question. S5 holds its
 * French "Signature" box's start with an init script in its own browser
 * context (fn-s) and waits for that box's editor to start, never for a
 * fixed time. No hard-coded waits.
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
const {UsersAccessPage} = require('../pages/UserInvitationPages.js');
const {
    loginAsFromUsersRow,
    expectImpersonating,
    expectOwnSession,
    logoutAs,
    publicUserName,
} = require('../pages/LoginSessionsPages.js');
const wizard = require('../pages/SubmissionWizardPages.js');
const {RolesTab, SiteAccessTab, replayWhenFirstRow} = require('../../../../shared/playwright/pages/RolesConfigurationPages.js');
const {SiteSettingsPage} = require('../../../../shared/playwright/pages/SiteSettingsPages.js');
const {recordBrowserDialogs} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {getPassword, getEmail} = require('../../../../shared/playwright/data/users.js');
const {expectTextsInAnyOrder} = require('../../../../shared/playwright/support/order.js');

const PRESS = 'publicknowledge';
const REQUIRED = 'This field is required.';
const EMAIL_TAKEN = 'The selected email address is already in use by another user.';
const EMAIL_INVALID = 'A valid email address is required.';
const GIVEN_NAME_REQUIRED = 'A given name is required. (English)';
const FAMILY_WITHOUT_GIVEN =
    'You have added a family name for a language that is missing the given name. Please add a given name for this language.';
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
const OTHER_PRESSES = 'Register with other presses';
const HIDE_OTHER_PRESSES = 'Hide other presses';
/** The press's self-service boxes, in the tab's order (Rule 8a, OMP1). */
const PRESS_ROLE_BOXES = ['Reader', 'Author', 'Chapter Author', 'External Reviewer'];
const NOTIFICATIONS_INTRO =
    'Select the system events that you wish to be notified about. Unchecking an item will prevent notifications of the event from showing up in the system and also from being emailed to you. Checked events will appear in the system and you have an extra option to receive or not the same notification by email.';
const NOTIFICATION_GROUPS = ['Public Announcements', 'Submission Events', 'Reviewing Events', 'Editors'];
const API_KEY_GENERATE_NOTE = 'Generating a new API key will invalidate any existing key for this user.';
const API_KEY_REMOVE_NOTE = 'Deleting a key will revoke access to any application that uses it.';
const API_UNAUTHORIZED = 'You are not authorized to access the requested resource.';
const API_ROLE_REFUSED = 'The current role does not have access to this operation.';
const LEAKED_PASSWORD = 'qwerty123456';
const SELF_REGISTRATION = 'Allow user self-registration';
const PRESS_REGISTERS =
    'The Press Manager will register all user accounts. Editors or Section Editors may register user accounts for reviewers.';
/** 400 × 100 pixels: only its width is over 150 (Rule 9a). */
const IMAGE_FIXTURE = path.resolve(__dirname, '../fixtures/files/profile-image-400x100.png');
const TEXT_FIXTURE = path.resolve(__dirname, '../fixtures/files/not-an-image.txt');
const TEXT_AS_IMAGE_FIXTURE = path.resolve(__dirname, '../fixtures/files/not-an-image.png');
const TEST_ORCID_NUMBER = '0000-0002-1825-0097';
const TEST_ORCID = `https://orcid.org/${TEST_ORCID_NUMBER}`;

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u03${scenario}ompw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A fresh, explicitly-anonymous context (never inherits cached storage state). */
async function anonContext(browser, baseURL) {
    return browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
}

/**
 * Fresh UI login on a press's Login page, in its own context. Used for
 * every actor whose session this suite may end (sign-out, password change,
 * impersonation) or move into another language, so the shared .auth cache
 * is never poisoned. `remember` left out keeps "Keep me logged in" as the
 * Login page shows it; `false` unticks it (`signInRemembered`, S4's third
 * browser).
 */
async function freshLogin(browser, baseURL, contextPath, username, password = getPassword(username), {remember} = {}) {
    const context = await anonContext(browser, baseURL);
    const page = await context.newPage();
    await page.goto(`/index.php/${contextPath}/login`);
    const loginPage = new LoginPage(page);
    if (remember === undefined) {
        await loginPage.signIn(username, password);
    } else {
        await loginPage.signInRemembered(username, password, remember);
    }
    return {context, page};
}

/** Sign out through the user menu's "Logout" and wait for the Login page. */
async function signOut(page) {
    await openUserNav(page);
    await userNav(page).getByRole('link', {name: 'Logout', exact: true}).click();
    await page.waitForURL(/\/login/, {waitUntil: 'commit', timeout: 30_000});
    await expect(page.locator('form#login')).toBeVisible();
}

/** Attempt a sign-in on a press's Login page and expect the generic refusal. */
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

/**
 * Keep every message the pages of this browser context show at the top
 * right from now on (`.app__notifications`), across page loads: each lasts
 * about 5 s, so a claim that none came is read from this record, not from a
 * look at the moment. Call it before the page opens.
 */
async function recordTopRightMessages(context) {
    /** @type {string[]} */
    const messages = [];
    await context.exposeBinding('__u03TopRight', (_source, text) => {
        messages.push(text);
    });
    await context.addInitScript(() => {
        const selector = '.app__notifications .pkpNotification';
        new MutationObserver((records) => {
            for (const record of records) {
                for (const node of record.addedNodes) {
                    if (node instanceof Element) {
                        const shown = node.matches(selector) ? [node] : [...node.querySelectorAll(selector)];
                        // @ts-ignore the binding above
                        shown.forEach((el) => window.__u03TopRight((el.textContent || '').replace(/\s+/g, ' ').trim()));
                    }
                }
            }
        }).observe(document, {childList: true, subtree: true});
    });
    return messages;
}

/** Those of the recorded messages that say the changes were saved. */
const savedMessages = (messages) => messages.filter((text) => text.includes(SAVED_MESSAGE));

/** The profile tabs' save POSTs. */
function countSaves(page) {
    return countPosts(page, /\/profile-tab\/save-/);
}

/**
 * "The application" of scenario 9 (fn-s): a request the test sends itself,
 * `GET {press}/api/v1/submissions` from a context with no cookie, the key as
 * a bearer token. Returns the answer's status and body.
 */
async function applicationRequest(browser, baseURL, contextPath, key) {
    const context = await anonContext(browser, baseURL);
    try {
        const response = await context.request.get(`/index.php/${contextPath}/api/v1/submissions`, {
            headers: {Authorization: `Bearer ${key}`},
            maxRedirects: 0,
        });
        return {status: response.status(), body: await response.text()};
    } finally {
        await context.close();
    }
}

/**
 * Users & Roles (Users tab) of a scratch press, as a manager of it, in the
 * language the address names (none: the session's own). The search is
 * bounded by the list's own response to the username, so the row read
 * after it is current (PRINCIPLES M4); the row is found by the account's
 * email address, which no language changes.
 */
async function usersRolesRow(managerPage, contextPath, username, email, {locale = null} = {}) {
    const usersAccess = new UsersAccessPage(managerPage, contextPath);
    await usersAccess.goto({locale});
    await usersAccess.searchUsers(username);
    // The table's accessible name is translated ("Utilisateurs-trices
    // actuels-elles (1)" in French), so under a locale the row is found
    // among the page's rows by the address alone.
    const row = locale
        ? managerPage.getByRole('row').filter({hasText: email})
        : usersAccess.userRow(email);
    await expect(row).toBeVisible({timeout: 30_000});
    return row;
}

/**
 * The press's public "Editorial Masthead" page, read for the absence of a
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

/**
 * Scenario 5's slow French "Signature" (fn-s): the snippet of A24's issue
 * report, added to a browser context as an init script. It holds by 3 s
 * every `load` listener of a formatted-text frame whose id holds `-fr_CA-`,
 * as a busy computer sometimes does, and changes nothing else; it also
 * counts the held listeners it has released (`window.__u03SlowFrames`),
 * the control that the hold acted.
 */
async function slowFrenchFormattedText(context) {
    await context.addInitScript(() => {
        window.__u03SlowFrames = 0;
        // Deep enough stacks to name the PKP script a recorded error came from.
        Error.stackTraceLimit = 50;
        const add = EventTarget.prototype.addEventListener;
        EventTarget.prototype.addEventListener = function (type, fn, opts) {
            if (type === 'load' && this instanceof HTMLIFrameElement && /-fr_CA-/.test(this.id) && typeof fn === 'function') {
                const frame = this;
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
                        setTimeout(() => {
                            window.__u03SlowFrames += 1;
                            fn.call(frame, late);
                        }, 3000);
                    },
                    opts
                );
            }
            return add.call(this, type, fn, opts);
        };
    });
}

/** How many held French frame listeners the page has released so far. */
async function slowFramesReleased(page) {
    return page.evaluate(() => window.__u03SlowFrames || 0);
}

/**
 * Wait out the slow French "Signature" of the Contact form now on screen:
 * a held listener released after `releasedBefore`, and the editor bound to
 * the live form's French "Signature" box started. The form's language
 * marker timer (500 ms after the form is built) has fired by then, so a
 * script error it raises is already recorded.
 */
async function waitForSlowSignature(page, releasedBefore) {
    await expect(page.locator('form#contactForm textarea[name="signature[fr_CA]"]')).toHaveCount(1, {timeout: 30_000});
    await page.waitForFunction(
        (before) => {
            if ((window.__u03SlowFrames || 0) <= before) {
                return false;
            }
            const box = document.querySelector('form#contactForm textarea[name="signature[fr_CA]"]');
            const editor = box && window.tinymce && window.tinymce.get(box.id);
            return Boolean(editor && editor.initialized);
        },
        releasedBefore,
        {timeout: 30_000}
    );
}

/**
 * Start a new submission on screen from My Submissions and walk the wizard
 * to its Contributors step and no further (fn-s: the wizard's own copy of
 * the profile runs).
 */
async function startSubmissionToContributors(page, contextPath, title) {
    await new MySubmissionsPage(page, contextPath).goto();
    await page.getByRole('link', {name: 'Start A New Submission'}).click();
    await wizard.beginSubmission(page, {title});
    await wizard.continueUntil(page, wizard.STEPS.contributors);
}

/** The "ORCID iD" field of the contributor "Edit" dialog. */
function contributorOrcidField(modal) {
    return modal.locator('.pkpFormField').filter({has: modal.page().locator('.pkpFormFieldLabel', {hasText: 'ORCID iD'})});
}

/** Open the user menu's "Edit Profile" and wait for the Identity tab. */
async function openEditProfile(page, contextPath) {
    await openUserNav(page);
    await userNav(page).getByRole('link', {name: 'Edit Profile', exact: true}).click();
    const profile = new ProfilePage(page, contextPath);
    await profile.expectOpen('identity');
    return profile;
}

test.describe('user profile', () => {
    test('S1: reach the profile and its tabs', {tag: '@smoke'}, async ({browser, baseURL, asUser}) => {
        test.slow();
        // Fresh session: the scenario ends with a sign-out, which would kill a
        // cached session for parallel tests.
        const {context, page} = await freshLogin(browser, baseURL, PRESS, 'author.alex');
        try {
            // On an editorial screen, the user menu's "Edit Profile" (Rule 1).
            await page.goto(`/index.php/${PRESS}/dashboard/mySubmissions`);
            const profile = await openEditProfile(page, PRESS);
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

            // The privacy link opens the press's Privacy Statement in a new
            // browser tab (Rule 14).
            const [privacyTab] = await Promise.all([
                context.waitForEvent('page'),
                profile.privacyLink().click(),
            ]);
            await privacyTab.waitForLoadState();
            await expect(privacyTab).toHaveURL(new RegExp(`/${PRESS}/(en/)?about/privacy`));
            await expect(privacyTab.getByRole('heading', {name: 'Privacy Statement'})).toBeVisible();
            await privacyTab.close();

            // The copied address with a tab named after "profile": a known
            // name opens that tab, an unknown one opens Identity (Rule 2f).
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
            const readerProfile = new ProfilePage(readerPage, PRESS);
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

    test('S2: rename yourself and change your initials', async ({browser, baseURL, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s2', testInfo);
        const username = `${tag}au`;
        const manager = `${tag}mg`;
        const email = `${username}@mail.test`;
        const preferredName = `Dr. Pat Profile ${tag}`;
        // French among the press's languages, so its French listing address
        // works, and among its form languages, so the multilingual boxes
        // carry the "(French)" pop-up panel (fn-s).
        await ompApi.createContext({
            tag,
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            users: [
                {username, givenName: 'Ulla', familyName: 'Bergmann', roles: ['author']},
                {username: manager, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
            ],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        await page.setViewportSize(ORDINARY_WINDOW);
        const topRight = await recordTopRightMessages(context);
        // The Press Manager's session is fresh: its French read flips the
        // session's language, which a cached state would leak.
        const managerSession = await freshLogin(browser, baseURL, tag, manager);
        try {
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

            // The tab's top on screen: saved inside the tab, nothing at the
            // top right of the page (Rule 2a; S3's Contact saves, which do
            // answer there, are the record's control).
            await profile.expectSavedInTab('identity');
            expect(topRight).toEqual([]);

            // After a reload the avatar shows the capitals and the top bar
            // still the username, never the preferred name (Rules 4–5).
            await page.reload();
            await profile.expectOpen('identity');
            const avatar = userNav(page).getByRole('button', {name: /^ZQ /});
            await expect(avatar).toBeVisible();
            await expect(avatar).toContainText(username);
            await expect(avatar).not.toContainText(preferredName);

            // The French boxes: each multilingual field's second box sits in a
            // pop-up panel named for French, closed until the first box is
            // clicked into, and closed again by a click elsewhere on the tab
            // (Fields & validation, the multilingual fields).
            const givenPopover = profile.localePopover('identity', 'givenName');
            await expect(givenPopover).toHaveCount(1);
            await expect(givenPopover).toBeHidden();
            await profile.givenName().click();
            await expect(givenPopover).toBeVisible();
            await expect(profile.localePopoverLabel('identity', 'givenName')).toHaveText('(French)');
            await expect(profile.givenName('fr_CA')).toBeVisible();
            await profile.avatarInitials().click();
            await expect(givenPopover).toBeHidden();
            await profile.open('contact');
            const affiliationPopover = profile.localePopover('contact', 'affiliation');
            await expect(affiliationPopover).toHaveCount(1);
            await expect(affiliationPopover).toBeHidden();
            await profile.affiliation().click();
            await expect(affiliationPopover).toBeVisible();
            await expect(profile.localePopoverLabel('contact', 'affiliation')).toHaveText('(French)');
            await expect(profile.affiliation('fr_CA')).toBeVisible();
            await profile.phone().click();
            await expect(affiliationPopover).toBeHidden();
            await profile.open('public');
            const bioPopover = profile.localePopover('public', 'biography');
            await profile.expectBioEditorReady();
            await expect(bioPopover).toHaveCount(1);
            await expect(bioPopover).toBeHidden();
            await profile.focusBio();
            await expect(bioPopover).toBeVisible();
            // (A rich-text box's panel labels it without brackets.)
            await expect(bioPopover.locator('label.locale_textarea')).toHaveText('French');
            await expect(bioPopover.locator('iframe[id^="biography-fr_CA"]')).toBeVisible();
            // (The panel lies over the boxes under it: the click elsewhere
            // goes to the "Profile Image" heading above.)
            await profile.form('public').getByText('Profile Image', {exact: true}).first().click();
            await expect(bioPopover).toBeHidden();
            await profile.open('identity');

            // A French family name without a French given name: refused
            // inside the tab, the sentence where the label "Family Name"
            // stood (Rule 2b); after a reload the French box is empty.
            await expect(profile.boxLabel('identity', 'familyName')).toHaveText('Family Name');
            await profile.familyName().click();
            await expect(profile.localePopover('identity', 'familyName')).toBeVisible();
            await profile.familyName('fr_CA').fill('Profil');
            await profile.save();
            expect(saves.count).toBe(2);
            await profile.expectRefusedInTab('identity', FAMILY_WITHOUT_GIVEN);
            await expect(profile.boxLabel('identity', 'familyName')).toHaveText(FAMILY_WITHOUT_GIVEN);
            await page.reload();
            await profile.expectOpen('identity');
            await expect(profile.familyName()).toHaveValue('Bergmann');
            await expect(profile.familyName('fr_CA')).toHaveValue('');

            // "Given Name" filled with spaces: refused, the sentence where
            // the label "Given Name" stood (Rule 2b); after a reload the
            // account's name is back.
            await expect(profile.boxLabel('identity', 'givenName')).toHaveText(/^\s*Given Name\s*\*?\s*$/);
            await profile.givenName().fill('   ');
            await profile.save();
            expect(saves.count).toBe(3);
            await profile.expectRefusedInTab('identity', GIVEN_NAME_REQUIRED);
            const givenLabel = profile.boxLabel('identity', 'givenName');
            await expect(givenLabel).toContainText(GIVEN_NAME_REQUIRED);
            await expect(givenLabel).not.toContainText('Given Name');
            await page.reload();
            await profile.expectOpen('identity');
            await expect(profile.givenName()).toHaveValue('Ulla');
            await expect(profile.preferredPublicName()).toHaveValue(preferredName);

            // The Press Manager's Users & Roles lists the preferred name
            // (Rule 4).
            const row = await usersRolesRow(managerSession.page, tag, username, email);
            await expect(row).toContainText(preferredName);

            // The same list in French lists the given and family name: a
            // preferred name typed in English does not carry (Rule 4; the
            // row's presence is the control).
            const frenchRow = await usersRolesRow(managerSession.page, tag, username, email, {locale: 'fr_CA'});
            await expect(managerSession.page).toHaveURL(/\/fr_CA\//);
            await expect(frenchRow).toContainText('Ulla Bergmann');
            await expect(frenchRow).not.toContainText(preferredName);

            // The site-level address forwards a one-press user to the
            // press's own profile (Rule 3).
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

            // Control: the press's public homepage shows the username in
            // its header as well (Rule 4).
            await page.goto(`/index.php/${tag}`);
            await expect(publicUserName(page, username)).toBeVisible();
            await expect(page.getByRole('banner')).not.toContainText(preferredName);
        } finally {
            await context.close();
            await managerSession.context.close();
        }
    });

    test('S3: update contact details', async ({browser, baseURL, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s3', testInfo);
        const username = `${tag}au`;
        const email = `${username}@mail.test`;
        await ompApi.createContext({
            tag,
            users: [{username, givenName: 'Cora', familyName: 'Contact', roles: ['author']}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        await page.setViewportSize(ORDINARY_WINDOW);
        const topRight = await recordTopRightMessages(context);
        try {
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
            // opens Identity and Contact reopens with Phone as it was (Rule 2c).
            const question = await profile.openAnswering('identity', {proceed: false});
            expect(question).toBe(UNSAVED_QUESTION);
            await profile.expectSelectedTab('contact');
            await expect(profile.phone()).toHaveValue('555 0100');
            await profile.openAnswering('identity', {proceed: true});
            await profile.expectSelectedTab('identity');
            await profile.open('contact');
            await expect(profile.phone()).toHaveValue('');
            expect(saves.count).toBe(0);

            // A link, the change unsent: the press's name at the top left
            // raises the browser's own leave-page question, whose wording no
            // page sets; left, the phone is as it was before (Rule 2e).
            await profile.phone().fill('555 0100');
            const dialogs = recordBrowserDialogs(page);
            try {
                await profile.contextTitle.click();
                await page.waitForURL((url) => !url.pathname.includes('/user/profile'), {waitUntil: 'commit'});
                expect(dialogs.types).toEqual(['beforeunload']);
            } finally {
                dialogs.stop();
            }
            await profile.goto('contact');
            await expect(profile.phone()).toHaveValue('');
            expect(saves.count).toBe(0);

            // Country, phone and affiliation save, the tab's top scrolled out
            // of view: the message at the top right (Rule 2a); reopening
            // shows the values (Rule 7).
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

            // One box per field: the press takes English alone on its forms
            // (seeded with no form languages, fn-s), so a click into
            // "Affiliation" opens no pop-up panel and no field has a French
            // box (Fields & validation, the multilingual fields; S2's press
            // with French among its form languages shows the panel, and the
            // English boxes counted here are the read's control).
            await profile.affiliation().click();
            await expect(profile.affiliation()).toBeFocused();
            await expect(profile.form('contact').locator('[name$="[en]"]').first()).toBeAttached();
            await expect(profile.form('contact').locator('input[name^="affiliation["]')).toHaveCount(1);
            await expect(profile.form('contact').locator('.localization_popover')).toHaveCount(0);
            await expect(profile.form('contact').locator('[name$="[fr_CA]"]')).toHaveCount(0);

            // "Working Languages": one box per site language; the second
            // ticked and saved with the whole tab on screen, the message now
            // inside the tab and none at the top right (Rule 2a; the one of
            // the save before is the record's control), held on reopening,
            // the site still shown in English (Rule 7).
            expect(savedMessages(topRight)).toHaveLength(1);
            await expect(profile.workingLanguageBoxes()).toHaveCount(2);
            await expect(profile.workingLanguageBox('en')).toBeVisible();
            await profile.workingLanguageBox('fr_CA').check();
            await page.setViewportSize(TALL_WINDOW);
            await profile.save();
            expect(saves.count).toBe(2);
            await profile.expectSavedInTab('contact');
            expect(savedMessages(topRight)).toHaveLength(1);
            await page.setViewportSize(ORDINARY_WINDOW);
            await profile.open('identity');
            await profile.open('contact');
            await expect(profile.workingLanguageBox('fr_CA')).toBeChecked();
            await expect(profile.heading).toBeVisible();
            await expect(profile.tabEntry('contact')).toBeVisible();
            await expect(profile.saveButton()).toBeVisible();

            // An address with two dots together, the window as before:
            // refused at the top right and where the label "Email address"
            // stood (Rule 2b), with no pending-change notice (S4 reads the
            // same notice after an accepted address).
            await expect(profile.emailLabel()).toContainText('Email address');
            await profile.email().fill('name..name@example.org');
            await profile.save();
            expect(saves.count).toBe(3);
            await profile.expectRefusedAtTopRight('contact', EMAIL_INVALID);
            await expect(profile.emailLabel()).toContainText(EMAIL_INVALID);
            await expect(profile.emailLabel()).not.toContainText('Email address');
            await expect(profile.pendingEmailNotice()).toHaveCount(0);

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

    test('S4: change the email address by confirming the emailed link', async ({browser, baseURL, ompApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(180_000);
        const tag = makeTag('s4', testInfo);
        const username = `${tag}au`;
        const oldEmail = `${username}@mail.test`;
        const newEmail = `${username}new@mail.test`;
        const controlEmail = `${username}ctl@mail.test`;
        await ompApi.createContext({
            tag,
            users: [{username, givenName: 'Dee', familyName: 'Probe', roles: ['author']}],
        });

        // Three browsers signed in as the same account; the second (with
        // "Keep me logged in" as the Login page shows it, ticked) and the
        // third (with the box unticked) parked on the profile's Contact tab.
        const first = await freshLogin(browser, baseURL, tag, username);
        const second = await freshLogin(browser, baseURL, tag, username);
        const third = await freshLogin(browser, baseURL, tag, username, getPassword(username), {remember: false});
        try {
            const otherProfile = new ProfilePage(second.page, tag);
            await otherProfile.goto('contact');
            const thirdProfile = new ProfilePage(third.page, tag);
            await thirdProfile.goto('contact');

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
            // the save ended this browser's session and "Keep me logged in"
            // signed it straight back in (Rule 6a).
            await otherProfile.open('identity');
            await expect(otherProfile.givenName()).toHaveValue('Dee');
            await expect(otherProfile.familyName()).toHaveValue('Probe');
            await expect(otherProfile.usernameText()).toContainText(username);

            // The third browser, signed in with the box unticked, a tab
            // press: "Identity" raises the alert "Login required." (its type
            // and message recorded, answered OK); after OK "Identity" is
            // marked open, showing what it last showed there, which is
            // nothing, since this browser never opened it: no form in its
            // panel, and Contact's form, still loaded, is hidden (Rule 6a).
            // The second browser's "Identity" above, which opened with the
            // names, is the control; the alert bounds the reads.
            const thirdDialogs = recordBrowserDialogs(third.page);
            try {
                await thirdProfile.tabLink('identity').click();
                await expect.poll(() => thirdDialogs.messages.length, {timeout: 30_000}).toBe(1);
                expect(thirdDialogs.types).toEqual(['alert']);
                expect(thirdDialogs.messages).toEqual([LOGIN_REQUIRED]);
                await thirdProfile.expectSelectedTab('identity');
                await expect(thirdProfile.tabEntry('contact')).toHaveAttribute('aria-selected', 'false');
                const identityPanel = third.page.locator(`[id="${await thirdProfile.tabEntry('identity').getAttribute('aria-controls')}"]`);
                await expect(identityPanel).toBeEmpty();
                await expect(thirdProfile.form('identity')).toHaveCount(0);
                await expect(thirdProfile.form('contact')).toHaveCount(1);
                await expect(thirdProfile.form('contact')).toBeHidden();
            } finally {
                thirdDialogs.stop();
            }

            // The third browser, a reload: a full reload lands on the Login
            // page; the save signed this browser out (Rule 6a). The second
            // browser's open profile above is the control.
            await third.page.reload();
            await expect(third.page).toHaveURL(/\/login/);
            await expect(third.page.locator('form#login')).toBeVisible();
            await expect(thirdProfile.form('contact')).toHaveCount(0);

            // One message to the OLD address from the account holder's own
            // name, naming the new address; nothing to the new address (Rule
            // 6b; the control is the message that did arrive).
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

    test('S5: cancel, and reject, an email change', async ({browser, baseURL, ompApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(180_000);
        const tag = makeTag('s5', testInfo);
        const username = `${tag}au`;
        const oldEmail = `${username}@mail.test`;
        const firstNew = `${username}one@mail.test`;
        const secondNew = `${username}two@mail.test`;
        const thirdNew = `${username}three@mail.test`;
        // French on the press's screens and among its form languages, so
        // "Signature" has a French box (fn-s, seeded like S2).
        await ompApi.createContext({
            tag,
            context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']},
            users: [{username, givenName: 'Cal', familyName: 'Probe', roles: ['author']}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        const second = await anonContext(browser, baseURL);
        try {
            // The French "Signature" box made slow to start in this browser
            // (fn-s); every script error the page raises is recorded.
            await slowFrenchFormattedText(context);
            const scriptErrors = [];
            // Each entry: the message and the stack's first frame in PKP's
            // own scripts (`js/pkp.min.js` or `lib/pkp/js/…`), else its top frame.
            page.on('pageerror', (error) => {
                const frames = (error.stack || '').split('\n').filter((line) => /^\s+at /.test(line));
                const frame = frames.find((line) => /pkp\.min\.js|\/lib\/pkp\/js\//.test(line)) || frames[0] || '';
                scriptErrors.push(`${error.message} ${frame.trim()}`.trim());
            });

            const profile = new ProfilePage(page, tag);
            await profile.goto('contact');
            await waitForSlowSignature(page, 0);

            // Request, then the tab's "Cancel": saved inside the tab, the
            // notice gone, the old address editable (Rule 6e).
            let released = await slowFramesReleased(page);
            await requestEmailChange(profile, firstNew);
            await waitForSlowSignature(page, released);
            const firstMessage = await pkpMail.find({
                to: oldEmail,
                subject: CHANGE_EMAIL_SUBJECT,
                contains: firstNew,
            });
            const firstLinks = await changeEmailLinks(pkpMail, firstMessage);
            released = await slowFramesReleased(page);
            await profile.cancelPendingEmail();
            await expect(profile.inTabNotice('contact')).toContainText(SAVED_MESSAGE);
            await expect(profile.pendingEmailNotice()).toHaveCount(0);
            await expect(profile.email()).toHaveValue(oldEmail);
            await expect(profile.email()).toBeEditable();

            // No script error from the tab's opening through the request's
            // save and its "Cancel" while "Signature" was slow (the guard of
            // the retired A24). Control: each of the three forms' French
            // box was held and then started (`waitForSlowSignature`).
            await waitForSlowSignature(page, released);
            expect(await slowFramesReleased(page)).toBeGreaterThanOrEqual(3);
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

    test('S6: take a role and give it up', async ({browser, baseURL, ompApi, asUser}, testInfo) => {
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
        // The same Reader (and the same manager) enrolled in a second scratch
        // press by naming the username again (fn-s).
        await ompApi.createContext({
            tag,
            users: [
                {username, givenName: 'Rae', familyName: 'Scratch', roles: ['reader']},
                {username: manager, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
            ],
        });
        await ompApi.createContext({
            tag: tagB,
            users: [
                {username, givenName: 'Rae', familyName: 'Scratch', roles: ['reader']},
                {username: manager, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
            ],
        });
        // A third press that the site does not show to the public.
        await ompApi.createContext({
            tag: tagC,
            context: {enabled: false},
            users: [{username: manager, givenName: 'Mona', familyName: 'Manager', roles: ['manager']}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        try {
            const profile = new ProfilePage(page, tag);
            await profile.goto('roles');

            // Under "Roles": exactly the press's four boxes, Reader ticked,
            // the rest not; no editorial box and no "Internal Reviewer"
            // (Rule 8a, OMP1); the press not named; a closed fold reading
            // "Register with other presses" (Rule 8c).
            await expect(profile.form('roles').getByText('Roles', {exact: true})).toBeVisible();
            expect(await profile.currentContextRoleLabels()).toEqual(PRESS_ROLE_BOXES);
            await expect(profile.roleBox('Reader')).toBeChecked();
            await expect(profile.roleBox('Author')).not.toBeChecked();
            await expect(profile.roleBox('Chapter Author')).not.toBeChecked();
            await expect(profile.roleBox('External Reviewer')).not.toBeChecked();
            await expect(profile.currentContextSection()).not.toContainText(contextName);
            await expect(profile.otherContextsLinkText()).toHaveText(OTHER_PRESSES);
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

            // A role in the other press: the fold opened reads "Hide other
            // presses" and names the second press with its own boxes,
            // Reader ticked; Author ticked there and saved is listed on the
            // second press's Users & Roles. The third press, not public, is
            // not named (Rule 8c; the second one's name is the control).
            await profile.toggleOtherContexts();
            await expect(profile.otherContextsLinkText()).toHaveText(HIDE_OTHER_PRESSES);
            expect(await profile.isOtherContextsOpen()).toBe(true);
            await expect(profile.contextSection(contextNameB)).toBeVisible();
            await expect(profile.form('roles')).not.toContainText(contextNameC);
            await expect(profile.contextRoleBox(contextNameB, 'Reader')).toBeChecked();
            await expect(profile.contextRoleBox(contextNameB, 'Author')).not.toBeChecked();
            await profile.contextRoleBox(contextNameB, 'Author').check();
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            const rowB = await usersRolesRow(managerPage, tagB, username, email);
            await expect(rowB).toContainText('Reader');
            await expect(rowB).toContainText('Author');

            // Three reviewing interests (Enter, a comma, the last with
            // nothing after it) save with the tab and are listed on
            // reopening (Rule 8d; a press has the box). The words are stored
            // for the whole site, so each carries this run's own ending.
            const ending = tag.slice(-6);
            const interests = [`glaciology${ending}`, `ethnobotany${ending}`, `palynology${ending}`];
            await profile.goto('roles');
            await expect(profile.interestChips()).toHaveCount(0);
            await profile.addInterest(interests[0], {terminator: 'Enter'});
            await profile.addInterest(interests[1], {terminator: ','});
            await profile.typeInterest(interests[2]);
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await profile.open('identity');
            await profile.open('roles');
            // In any order: the interests are read with no ORDER BY.
            await expectTextsInAnyOrder(profile.interestChips(), interests);

            // "Save" with nothing changed keeps all three (Rule 8d).
            await profile.goto('roles');
            await expectTextsInAnyOrder(profile.interestChips(), interests);
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await profile.goto('roles');
            await expectTextsInAnyOrder(profile.interestChips(), interests);

            // The site-level Roles tab: the account holding a role in two
            // presses, the page stays at the site level and lists both
            // presses inline, each under its own name, with no fold link
            // (Rule 3; the press-level link above is the control).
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
            await expect(site.form('roles')).not.toContainText(OTHER_PRESSES);
            // The third press, not public, is not named (Rule 8c).
            await expect(site.form('roles')).not.toContainText(contextNameC);

            // The site-level Notifications tab: the first row's "Enable…"
            // box unticked and saved; the first press's own tab shows the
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

            // An interest suggested to another user: the Press Manager, on
            // their own Roles tab, is offered nothing at "glac" (read from
            // the lookup's own answer) and the saved word once it is typed
            // on to its end (Rule 8d; typed, never saved).
            const managerProfile = new ProfilePage(managerPage, tag);
            await managerProfile.goto('roles');
            const suggestions = managerProfile.interestSuggestions().filter({visible: true});
            expect(await managerProfile.typeInterest('glac')).toEqual([]);
            await expect(suggestions).toHaveCount(0);
            expect(await managerProfile.typeInterest(interests[0].slice('glac'.length))).toEqual([interests[0]]);
            await expect(suggestions).toHaveText([interests[0]]);

            // Control: the Press Manager's own Roles tab shows the same
            // boxes, with no "Press Manager" box (Rule 8a).
            expect(await managerProfile.currentContextRoleLabels()).toEqual(PRESS_ROLE_BOXES);
            await expect(managerProfile.roleBox('Press Manager')).toHaveCount(0);
            await expect(managerProfile.form('roles').getByText('Press Manager')).toHaveCount(0);
        } finally {
            await context.close();
        }
    });

    test('S7: set a profile image, then remove it', async ({browser, baseURL, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s7', testInfo);
        const username = `${tag}au`;
        await ompApi.createContext({
            tag,
            users: [{username, givenName: 'Pia', familyName: 'Public', roles: ['author']}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        try {
            // A refused upload raises a browser alert and an upload with
            // unsaved texts the leave-page question (Rule 9a): every dialog is
            // recorded and accepted from here on, so each is read instead of
            // hanging the test.
            const dialogs = recordBrowserDialogs(page);
            const profile = new ProfilePage(page, tag);
            await profile.goto('public');
            await expect(profile.form('public').getByRole('button', {name: 'Upload File'})).toBeVisible();
            await expect(profile.deleteImageButton()).toHaveCount(0);

            // A .png of 400 × 100: the page reloads on the Public tab with
            // "Delete" under "Profile Image", the picture now 150 × 100, only
            // the side over 150 cut (Rule 9a).
            await profile.uploadImage(IMAGE_FIXTURE);
            await profile.expectSelectedTab('public');
            await expect(profile.deleteImageButton()).toBeVisible();
            await profile.expectProfileImageSize({width: 150, height: 100});
            expect(dialogs.types).toEqual([]);

            // A file that is not an image (Rule 9a). A plain-text file by its
            // own name: the uploader refuses it before anything is sent, with
            // "File extension error." inside the upload area, no alert and no
            // page reload. The reload that
            // the accepted .png caused above is the control for "no page
            // reload"; the alert of the second refusal below is the control
            // for "no alert".
            let reloaded = false;
            page.once('load', () => {
                reloaded = true;
            });
            const uploads = countPosts(page, /upload-profile-image/);
            await profile.chooseImageFile(TEXT_FIXTURE);
            await expect(profile.uploaderError()).toHaveText('File extension error.');
            expect(uploads.count).toBe(0);
            expect(reloaded).toBe(false);
            expect(dialogs.types).toEqual([]);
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

            // An upload with a bio and a homepage typed and not saved: the
            // browser's leave-page question, answered by leaving; the Public
            // tab comes back with "Delete" and both boxes empty, the picture
            // uploaded (Rule 9a; the boxes held the texts just before).
            await profile.focusBio();
            await profile.bioEditorBody().fill('Draft bio.');
            await profile.typeHomepage('https://example.org/draft');
            await expect(profile.bioEditorBody()).toHaveText('Draft bio.');
            await expect(profile.homepage()).toHaveValue('https://example.org/draft');
            await profile.uploadImage(IMAGE_FIXTURE);
            expect(dialogs.types).toEqual(['alert', 'beforeunload']);
            await expect.poll(() => uploads.count).toBe(2);
            await profile.expectSelectedTab('public');
            await expect(profile.deleteImageButton()).toBeVisible();
            await profile.expectProfileImageSize({width: 150, height: 100});
            await expect(profile.homepage()).toHaveValue('');
            await profile.expectBioEditorReady();
            await expect(profile.bioEditorBody()).toHaveText('');

            // A bio and a homepage without "http://": refused in the browser,
            // nothing sent, the bio stays (Rule 9c).
            const saves = countSaves(page);
            const bio = 'Profile bio.';
            await profile.focusBio();
            await profile.bioEditorBody().fill(bio);
            await profile.homepage().fill('example.org/home');
            await profile.saveButton().click();
            await expect(profile.homepageError()).toHaveText(URL_INVALID);
            await expect(profile.homepageError()).toBeVisible();
            expect(saves.count).toBe(0);
            await expect(profile.bioEditorBody()).toContainText(bio);

            // Corrected: the sentence goes from under the box as soon as the
            // address is typed, before any save (the browser checks on each
            // keystroke, so the address is typed, not pasted); saved at the
            // top right alone, and the sentence still not under the box
            // (Rule 9c; visible just above, the positive control).
            await profile.typeHomepage('https://example.org/home');
            await expect(profile.homepage()).toHaveValue('https://example.org/home');
            await expect(profile.homepageError()).toBeHidden();
            expect(saves.count).toBe(0);
            await profile.save();
            expect(saves.count).toBe(1);
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            // Alone: the toast holds that one message and its close button.
            await expect(profile.toast).toHaveText(/^\s*Your changes have been saved\.\s*(×\s*Close)?\s*$/);
            await expect(profile.homepageError()).toBeHidden();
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

    test('S8: change the password', async ({browser, baseURL, ompApi, pkpMail}, testInfo) => {
        test.slow();
        test.setTimeout(180_000);
        const tag = makeTag('s8', testInfo);
        const username = `${tag}au`;
        const email = `${username}@mail.test`;
        const controlEmail = `${username}ctl@mail.test`;
        // Short passwords on purpose: the boxes cut input at 32 characters (A7).
        const current = `pw${tag}`;
        const next = 'newpass99';
        await ompApi.createContext({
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
            const saves = countSaves(first.page);

            // All three boxes empty: the browser stops the save, "This field
            // is required." under "Current password" and "New password", not
            // under "Repeat new password", and no notice (Fields, Password
            // tab). The two sentences that did appear bound the reads of the
            // third box and the notice; the later refused saves below are
            // the control that a save of this tab is counted.
            await expect(profile.currentPassword()).toHaveValue('');
            await expect(profile.newPassword()).toHaveValue('');
            await expect(profile.repeatPassword()).toHaveValue('');
            await profile.saveButton().click();
            await expect(profile.passwordBoxError('current')).toHaveText(REQUIRED);
            await expect(profile.passwordBoxError('new')).toHaveText(REQUIRED);
            await expect(profile.passwordBoxError('repeat').filter({hasText: REQUIRED})).toHaveCount(0);
            await expect(profile.form('password').locator('label.error', {hasText: REQUIRED})).toHaveCount(2);
            await expect(profile.passwordErrorNotice()).toHaveCount(0);
            await expect(profile.form('password')).not.toContainText(REFUSED_HEADING);
            expect(saves.count).toBe(0);

            // "New password" alone left empty: the browser stops this save
            // too, the sentence under that box alone, no notice, the two
            // typed passwords kept.
            await profile.fillPasswords({current, next: '', repeat: next});
            await profile.saveButton().click();
            await expect(profile.passwordBoxError('new').filter({visible: true})).toHaveText(REQUIRED);
            await expect(profile.form('password').locator('label.error', {hasText: REQUIRED}).filter({visible: true})).toHaveCount(1);
            await expect(profile.passwordErrorNotice()).toHaveCount(0);
            await expect(profile.currentPassword()).toHaveValue(current);
            await expect(profile.newPassword()).toHaveValue('');
            await expect(profile.repeatPassword()).toHaveValue(next);
            expect(saves.count).toBe(0);

            // "Repeat new password" alone left empty: sent, and refused as a
            // mismatch, the three boxes emptied.
            await profile.newPassword().fill(next);
            await profile.repeatPassword().fill('');
            await profile.save();
            expect(saves.count).toBe(1);
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORDS_MISMATCH);
            await expect(profile.currentPassword()).toHaveValue('');
            await expect(profile.newPassword()).toHaveValue('');
            await expect(profile.repeatPassword()).toHaveValue('');

            // A wrong current password: the notice with that sentence, the
            // three boxes emptied (Rule 10a).
            await profile.fillPasswords({current: 'wrongpass', next});
            await profile.save();
            expect(saves.count).toBe(2);
            await expect(profile.passwordErrorNotice()).toContainText(REFUSED_HEADING);
            await expect(profile.passwordErrorNotice()).toContainText(CURRENT_PASSWORD_WRONG);
            await expect(profile.currentPassword()).toHaveValue('');
            await expect(profile.newPassword()).toHaveValue('');
            await expect(profile.repeatPassword()).toHaveValue('');

            // Two different new passwords: "do not match" in the notice and
            // under "New password"; the current-password sentence is gone.
            await profile.fillPasswords({current, next, repeat: 'newpass98'});
            await profile.save();
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORDS_MISMATCH);
            await expect(profile.passwordErrorNotice()).not.toContainText(CURRENT_PASSWORD_WRONG);
            await expect(profile.newPasswordSubLabel()).toHaveText(PASSWORDS_MISMATCH);

            // The current password as the new one.
            await profile.fillPasswords({current, next: current});
            await profile.save();
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORD_SAME_AS_OLD);

            // Five letters and a space: the space does not count (Rule 10a).
            await profile.fillPasswords({current, next: 'abcde '});
            await expect(profile.newPassword()).toHaveValue('abcde ');
            await profile.save();
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORD_TOO_SHORT);
            await expect(profile.passwordErrorNotice()).not.toContainText(PASSWORD_SAME_AS_OLD);
            await expect(profile.newPassword()).toHaveValue('');

            // A new password under the minimum: the too-short sentence in the
            // notice and under "New password", in place of the hint (Rule 10a).
            await profile.fillPasswords({current, next: 'np1'});
            await profile.save();
            await expect(profile.passwordErrorNotice()).toBeVisible();
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORD_TOO_SHORT);
            await expect(profile.newPasswordSubLabel()).toHaveText(PASSWORD_TOO_SHORT);
            await expect(profile.form('password').getByText(PASSWORD_TOO_SHORT)).toHaveCount(2);

            // A valid new password with a space before and after it, saved
            // right after the "np1" refusal: the message at the top right,
            // the refusal's notice still beside it (it stands about 6 s, the
            // fill and the save take about one), then gone once it fades
            // (Rule 10b). The kept boxes and the empty line under "New
            // password" are A11's and are not asserted.
            await profile.fillPasswords({current, next: ` ${next} `});
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await expect(profile.passwordErrorNotice()).toBeVisible();
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORD_TOO_SHORT);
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
            // the new password works, typed without the spaces (Rule 10a),
            // and the old one is refused.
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

    test('S9: create and delete an API key', async ({browser, baseURL, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s9', testInfo);
        const tagB = makeTag('s9b', testInfo);
        const username = `${tag}au`;
        const roleless = `${tag}nr`;
        // An Author of two presses, and an account whose one role has ended
        // (fn-s).
        await ompApi.createContext({
            tag,
            users: [
                {username, givenName: 'Kay', familyName: 'Api', roles: ['author']},
                {username: roleless, givenName: 'Nora', familyName: 'Roleless', roles: [], pastRoles: [{role: 'reader'}]},
            ],
        });
        await ompApi.createContext({
            tag: tagB,
            users: [{username, givenName: 'Kay', familyName: 'Api', roles: ['author']}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        const second = await freshLogin(browser, baseURL, tag, roleless);
        const topRight = await recordTopRightMessages(context);
        const secondTopRight = await recordTopRightMessages(second.context);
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
            await expect(profile.inTabNotice('apiKey')).toContainText(SAVED_MESSAGE);

            // Reloaded: the same key.
            await profile.goto('apiKey');
            await expect(profile.apiKeyBox()).toHaveValue(key);

            // An application using the key: its request, carrying the key
            // shown, is answered rather than refused (fn-s: a request the
            // test sends itself, with no cookie; the refusal after "Delete"
            // below is the control).
            let answer = await applicationRequest(browser, baseURL, tag, key);
            expect(answer.status, answer.body).toBe(200);
            expect(answer.body).not.toContain(API_UNAUTHORIZED);

            // The same key on the profile in the second press and on the
            // site-level profile, and the application's request to the
            // second press is answered too (Rule 12); back to the first.
            const other = new ProfilePage(page, tagB);
            await other.goto('apiKey');
            await expect(page).toHaveURL(new RegExp(`/${tagB}/`));
            await expect(other.apiKeyBox()).toHaveValue(key);
            const site = new ProfilePage(page, null);
            await site.goto('apiKey');
            await expect(page).toHaveURL(/\/index\/(en\/)?user\/profile/);
            await expect(site.apiKeyBox()).toHaveValue(key);
            answer = await applicationRequest(browser, baseURL, tagB, key);
            expect(answer.status, answer.body).toBe(200);
            await profile.goto('apiKey');
            await expect(profile.apiKeyBox()).toHaveValue(key);

            // "Delete" then Cancel in the browser's dialog: the key stays and
            // nothing is sent (Rule 12c; the OK press below is the control);
            // the application's request, sent again, is still answered.
            await profile.deleteApiKey({confirm: false});
            await expect(profile.apiKeyBox()).toHaveValue(key);
            await expect(profile.deleteApiKeyButton()).toBeVisible();
            expect(saves.count).toBe(1);
            answer = await applicationRequest(browser, baseURL, tag, key);
            expect(answer.status, answer.body).toBe(200);

            // "Delete" then OK: back to "None" with "Create API Key", saved
            // inside the tab; the application's request, sent again with the
            // deleted key, is refused at once (Side effects, "On deleting an
            // API key").
            await profile.deleteApiKey({confirm: true});
            expect(saves.count).toBe(2);
            await expect(profile.apiKeyBox()).toHaveValue('None');
            await expect(profile.createApiKeyButton()).toBeVisible();
            await expect(profile.deleteApiKeyButton()).toHaveCount(0);
            await expect(profile.inTabNotice('apiKey')).toContainText(SAVED_MESSAGE);
            answer = await applicationRequest(browser, baseURL, tag, key);
            expect(answer.status, answer.body).toBe(401);
            expect(answer.body).toContain(API_UNAUTHORIZED);

            // A second key differs from the deleted one (Rule 12b).
            await profile.createApiKey();
            expect(saves.count).toBe(3);
            await expect(profile.apiKeyBox()).toHaveValue(/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/);
            const secondKey = await profile.apiKeyBox().inputValue();
            expect(secondKey).not.toBe(key);
            await expect(profile.deleteApiKeyButton()).toBeVisible();

            // An account with no role creates a key too; the application's
            // request with it is refused for the role (Rule 12; the Author's
            // answered request above is the control).
            const rolelessProfile = new ProfilePage(second.page, tag);
            await rolelessProfile.goto('apiKey');
            await expect(rolelessProfile.apiKeyBox()).toHaveValue('None');
            await rolelessProfile.createApiKey();
            await expect(rolelessProfile.apiKeyBox()).toHaveValue(/^eyJ[\w-]+\.[\w-]+\.[\w-]+$/);
            await expect(rolelessProfile.inTabNotice('apiKey')).toContainText(SAVED_MESSAGE);
            const rolelessKey = await rolelessProfile.apiKeyBox().inputValue();
            answer = await applicationRequest(browser, baseURL, tag, rolelessKey);
            expect(answer.status, answer.body).toBe(401);
            expect(answer.body).toContain(API_ROLE_REFUSED);

            // Control: throughout, no message at the top right (Rule 2a),
            // the Author's or the other account's. The record is shown to
            // work by a save of the Author's Roles tab, which does answer
            // there.
            expect(topRight).toEqual([]);
            expect(secondTopRight).toEqual([]);
            await profile.open('roles');
            await profile.save();
            await expect.poll(() => savedMessages(topRight).length).toBe(1);
        } finally {
            await context.close();
            await second.context.close();
        }
    });

    test('S10: the Notifications tab is a form of paired boxes', async ({browser, baseURL, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s10', testInfo);
        const username = `${tag}mg`;
        const email = `${username}@mail.test`;
        // A scratch press's own Press Manager, so no seeded account's choices change.
        await ompApi.createContext({
            tag,
            users: [{username, givenName: 'Mona', familyName: 'Manager', roles: ['manager']}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        try {
            const profile = new ProfilePage(page, tag);
            await profile.goto('notifications');

            // The description, the four groups (the same four on a press),
            // one pair of boxes per row, "Save" (Rule 11).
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

            // The second row: "Do not send me an email…" ticked, then
            // "Enable…" unticked: the email box greyed out, still ticked.
            // "Enable…" ticked again before the save gives it back with its
            // tick, and both are kept (Rule 11).
            const allowSecond = profile.allowBoxes().nth(1);
            const emailSecond = profile.emailBoxes().nth(1);
            await expect(allowSecond).toBeChecked();
            await expect(emailSecond).not.toBeChecked();
            await emailSecond.check();
            await allowSecond.uncheck();
            await expect(emailSecond).toBeDisabled();
            await expect(emailSecond).toBeChecked();
            await allowSecond.check();
            await expect(emailSecond).toBeEnabled();
            await expect(emailSecond).toBeChecked();
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await profile.goto('notifications');
            await expect(allowSecond).toBeChecked();
            await expect(emailSecond).toBeEnabled();
            await expect(emailSecond).toBeChecked();

            // "Save" on the Roles tab with nothing changed: saved, the ticks
            // as they were, and Users & Roles still lists the Press Manager
            // role the tab never shows (Rule 8b).
            await profile.open('roles');
            expect(await profile.currentContextRoleLabels()).toEqual(PRESS_ROLE_BOXES);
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
            const row = await usersRolesRow(page, tag, username, email);
            await expect(row).toContainText('Press manager');

            // Control: reopen "Notifications" after the restore: the box is
            // ticked and its email box no longer greyed out (Rule 11).
            await profile.goto('notifications');
            await expect(pair.allow).toBeChecked();
            await expect(pair.email).toBeEnabled();
        } finally {
            await context.close();
        }
    });

    test('S11: a profile edited while impersonating is the impersonated user\'s', async ({browser, baseURL, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(180_000);
        const tag = makeTag('s11', testInfo);
        const manager = `${tag}mg`;
        const author = `${tag}au`;
        const authorEmail = `${author}@mail.test`;
        await ompApi.createContext({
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
            await page.setViewportSize(ORDINARY_WINDOW);

            // The given: the Press Manager impersonates the Author through
            // Users & Roles › "Login As" and its dialog's OK (fn-s; U01).
            const usersAccess = new UsersAccessPage(page, tag);
            await usersAccess.goto();
            await usersAccess.searchUsers(author);
            const row = usersAccess.userRow(authorEmail);
            await expect(row).toBeVisible({timeout: 30_000});
            await loginAsFromUsersRow(page, row);
            await expectImpersonating(page, author);

            // "Edit Profile" while impersonating: the Author's username as
            // plain text (Actors).
            const profile = await openEditProfile(page, tag);
            await expect(profile.usernameText()).toContainText(author);
            await expect(profile.usernameText()).not.toContainText(manager);
            await expect(profile.givenName()).toHaveValue('Ann');

            // The Author's Contact tab saved while impersonating.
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

            // Control: the Press Manager, back in their own account through
            // "Logout as {username}", reads their own Affiliation unchanged
            // (the seeded account has none; the Author's value is not there).
            await logoutAs(page, author);
            await page.goto(`/index.php/${tag}/dashboard/editorial`);
            await expectOwnSession(page);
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

    test('S12: the profile is copied into a new submission\'s first contributor', async ({browser, baseURL, ompApi}, testInfo) => {
        test.slow();
        test.setTimeout(180_000);
        const tag = makeTag('s12', testInfo);
        const username = `${tag}au`;
        const secondAuthor = `${tag}a2`;
        const email = `${username}@mail.test`;
        // ORCID enabled on the press, a verified iD on the first account and
        // none on the second (fn-s).
        await ompApi.createContext({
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
                {username: secondAuthor, givenName: 'Sam', familyName: 'Second', roles: ['author']},
            ],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        const second = await freshLogin(browser, baseURL, tag, secondAuthor);
        await page.setViewportSize(ORDINARY_WINDOW);
        try {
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
            const mine = new MySubmissionsPage(page, tag);
            await startSubmissionToContributors(page, tag, `Submission ${tag}`);

            // The first contributor's "Edit" dialog carries the profile's
            // email, country, affiliation, bio statement and homepage (Rule 7).
            await expect(wizard.contributorItem(page, 'Pat Profile')).toBeVisible();
            let modal = await wizard.openContributorEdit(page, 'Pat Profile');
            await expect(wizard.contributorInput(modal, 'email')).toHaveValue(email);
            await expect(wizard.contributorCountry(modal)).toHaveValue('CA');
            await expect(wizard.contributorAffiliations(modal)).toContainText('Profile Institute');
            await expect(wizard.contributorBioBody(modal)).toHaveText('Profile bio.');
            await expect(wizard.contributorInput(modal, 'url')).toHaveValue('https://example.org/profile');

            // The name: the given and family name, the preferred-name box
            // empty although the profile's "Preferred Public Name" is set
            // (A13's, a record of today's screen, never a pass of the hint's
            // promise). The ORCID: the profile's iD with "Delete", and no
            // "Request verification" (Rule 7; the second Author's dialog
            // below is the control of each).
            await expect(wizard.contributorInput(modal, 'givenName-en')).toHaveValue('Pat');
            await expect(wizard.contributorInput(modal, 'familyName-en')).toHaveValue('Profile');
            await expect(wizard.contributorInput(modal, 'preferredPublicName-en')).toHaveValue('');
            await expect(wizard.contributorItem(page, 'Pat Profile')).not.toContainText('Dr. Pat Profile');
            await expect(contributorOrcidField(modal)).toContainText(TEST_ORCID_NUMBER);
            await expect(contributorOrcidField(modal).getByRole('button', {name: 'Delete', exact: true})).toBeVisible();
            await expect(wizard.contributorRequestVerificationButton(modal)).toHaveCount(0);
            await wizard.closeContributorEdit(modal);

            // A profile without an ORCID iD: the second Author's first
            // contributor shows none and no "Delete", and offers "Request
            // verification" (Rule 7).
            await startSubmissionToContributors(second.page, tag, `Second submission ${tag}`);
            const secondModal = await wizard.openContributorEdit(second.page, 'Sam Second');
            await expect(wizard.contributorRequestVerificationButton(secondModal)).toBeVisible();
            await expect(contributorOrcidField(secondModal)).toContainText('ORCID iD');
            await expect(contributorOrcidField(secondModal)).not.toContainText(/\d{4}-\d{4}-\d{4}-\d{3}[\dX]/);
            await expect(contributorOrcidField(secondModal).getByRole('button', {name: 'Delete', exact: true})).toHaveCount(0);

            // Control: the profile's Affiliation changed afterwards; the draft
            // reopened from My Submissions › "Incomplete" still carries the
            // copied one (Cross-feature interactions).
            await profile.goto('contact');
            await profile.affiliation().fill('Later Institute');
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await profile.open('identity');
            await profile.open('contact');
            await expect(profile.affiliation()).toHaveValue('Later Institute');
            await mine.goto();
            await mine.openView('Incomplete submissions');
            const row = await mine.findRowByTag(tag);
            await mine.completeSubmissionButton(row).click();
            await wizard.expectWizardOpen(page);
            // The reopened draft starts again at "Details", the later rail
            // entries unreached, so Continue is the way to Contributors.
            await wizard.expectStep(page, wizard.STEPS.details);
            await wizard.continueUntil(page, wizard.STEPS.contributors);
            modal = await wizard.openContributorEdit(page, 'Pat Profile');
            await expect(wizard.contributorAffiliations(modal)).toContainText('Profile Institute');
            await expect(wizard.contributorAffiliations(modal)).not.toContainText('Later Institute');
            await wizard.closeContributorEdit(modal);
        } finally {
            await context.close();
            await second.context.close();
        }
    });

    test('S13: a leaked password accepted on the Password tab', async ({browser, baseURL, ompApi, asUser}, testInfo) => {
        test.slow();
        const tag = makeTag('s13', testInfo);
        const username = `${tag}au`;
        // Short on purpose (A7).
        const current = `pw${tag}`;
        await ompApi.createContext({
            tag,
            users: [{username, givenName: 'Lee', familyName: 'Leak', roles: ['author'], password: current}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username, current);
        try {
            // The site's password setting: "Minimum password length
            // (characters)", 6, the only box about passwords on Site Setup ›
            // "Settings"; nothing there concerns leaked ones (Settings,
            // "Site password policy"). Read only: the site is shared by
            // every worker.
            const adminPage = await (await asUser('admin')).newPage();
            const siteSettings = new SiteSettingsPage(adminPage);
            await siteSettings.goto();
            const settings = await siteSettings.settings();
            await expect(settings.minPasswordLength).toBeVisible();
            await expect(settings.minPasswordLength).toHaveValue('6');
            const passwordFields = settings.form.locator('.pkpFormField').filter({hasText: /password/i});
            await expect(passwordFields).toHaveCount(1);
            await expect(passwordFields).toContainText('Minimum password length (characters)');
            await expect(settings.form).not.toContainText(/leak|breach|compromised/i);

            // The leaked password with a different repeat: "The passwords do
            // not match." in the notice and under "New password" (Rule 10a).
            const profile = new ProfilePage(page, tag);
            await profile.goto('password');
            await profile.fillPasswords({current, next: LEAKED_PASSWORD, repeat: 'qwerty654321'});
            await profile.save();
            await expect(profile.passwordErrorNotice()).toContainText(REFUSED_HEADING);
            await expect(profile.passwordErrorNotice()).toContainText(PASSWORDS_MISMATCH);
            await expect(profile.newPasswordSubLabel()).toHaveText(PASSWORDS_MISMATCH);

            // Typed twice: saved at the top right (Rule 10a).
            await profile.fillPasswords({current, next: LEAKED_PASSWORD});
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);

            // Control: it signs in, so the password was changed.
            await signOut(page);
            await new LoginPage(page).signIn(username, LEAKED_PASSWORD);
            await expect(page).not.toHaveURL(/\/login/);
            await profile.goto('identity');
            await expect(profile.usernameText()).toContainText(username);
        } finally {
            await context.close();
        }
    });

    test('S14: names on a press whose language is not the site\'s', async ({browser, baseURL, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('s14', testInfo);
        const username = `${tag}au`;
        // French first and alone on the press's forms; the site is English
        // first; the Author has an English given name and no family name
        // (fn-s).
        await ompApi.createContext({
            tag,
            context: {
                name: {en: `Scratch context ${tag}`, fr_CA: `Presse ${tag}`},
                primaryLocale: 'fr_CA',
                supportedLocales: ['fr_CA', 'en'],
                supportedFormLocales: ['fr_CA'],
            },
            users: [{username, givenName: {en: 'Edward'}, roles: ['author']}],
        });

        const {context, page} = await freshLogin(browser, baseURL, tag, username);
        await page.setViewportSize(ORDINARY_WINDOW);
        try {
            // The Identity tab opened in English (fn-s).
            const profile = new ProfilePage(page, `${tag}/en`);
            await profile.goto('identity');
            const saves = countSaves(page);

            // "Given Name" shows the French box, empty; clicked into, its
            // panel named for English opens with the Author's English name
            // (Fields & validation, the multilingual fields).
            const popover = profile.localePopover('identity', 'givenName');
            await expect(profile.givenName('fr_CA')).toBeVisible();
            await expect(profile.givenName('fr_CA')).toHaveValue('');
            await expect(popover).toHaveCount(1);
            await expect(popover).toBeHidden();
            await profile.givenName('fr_CA').click();
            await expect(popover).toBeVisible();
            await expect(profile.localePopoverLabel('identity', 'givenName')).toHaveText('(English)');
            await expect(profile.localePopoverBox('identity', 'givenName', 'en')).toBeVisible();
            await expect(profile.localePopoverBox('identity', 'givenName', 'en')).toHaveValue('Edward');

            // The French name empty: refused in the browser, nothing sent,
            // the initials included (Fields & validation, "Given Name"; the
            // saves below are the control).
            await profile.avatarInitials().fill('');
            await profile.avatarInitials().pressSequentially('zq');
            await expect(profile.avatarInitials()).toHaveValue('ZQ');
            await profile.saveButton().click();
            await expect(profile.fieldError(REQUIRED)).toHaveCount(1);
            await expect(profile.fieldError(REQUIRED)).toBeVisible();
            await expect(profile.fieldError(REQUIRED)).toHaveAttribute('for', /^givenName-fr_CA/);
            expect(saves.count).toBe(0);

            // The English name emptied: refused, the sentence where the label
            // "Given Name" stood (Rule 2b).
            await expect(profile.boxLabel('identity', 'givenName')).toContainText('Given Name');
            await profile.givenName('fr_CA').click();
            await profile.givenName('fr_CA').fill('Édouard');
            await expect(popover).toBeVisible();
            await profile.givenName('en').fill('');
            await profile.save();
            expect(saves.count).toBe(1);
            await profile.expectRefusedInTab('identity', GIVEN_NAME_REQUIRED);
            await expect(profile.boxLabel('identity', 'givenName')).toContainText(GIVEN_NAME_REQUIRED);
            await expect(profile.boxLabel('identity', 'givenName')).not.toContainText('Given Name');

            // Both names filled: saved; after a reload both are kept and the
            // avatar shows the initials (Rule 5).
            await expect(profile.givenName('fr_CA')).toHaveValue('Édouard');
            await profile.givenName('fr_CA').click();
            await expect(popover).toBeVisible();
            await profile.givenName('en').fill('Edward');
            await profile.save();
            expect(saves.count).toBe(2);
            await expect(profile.inTabNotice('identity')).toContainText(SAVED_MESSAGE);
            await page.reload();
            await profile.expectOpen('identity');
            await expect(profile.givenName('fr_CA')).toHaveValue('Édouard');
            await expect(profile.givenName('en')).toHaveValue('Edward');
            await expect(userNav(page).getByRole('button', {name: /^ZQ /})).toBeVisible();

            // Control: Contact has a box for the press's language alone, and
            // a click into "Affiliation" opens no panel (Fields & validation,
            // the multilingual fields; the panel above is the positive read).
            await profile.open('contact');
            await profile.affiliation('fr_CA').click();
            await expect(profile.affiliation('fr_CA')).toBeFocused();
            await expect(profile.form('contact').locator('input[name^="affiliation["]')).toHaveCount(1);
            await expect(profile.localePopovers('contact')).toHaveCount(0);
            await expect(profile.form('contact').locator('[name$="[en]"]')).toHaveCount(0);
        } finally {
            await context.close();
        }
    });

    test('S15: the Press Manager decides which roles a user may take', async ({browser, baseURL, ompApi, asUser}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        // The Roles list has no fixed order and its first row has no
        // "Settings" arrow (U54), so a run in which a role this scenario
        // opens landed first is taken again on a fresh press.
        await replayWhenFirstRow(testInfo, async () => {
            const tag = makeTag('s15', testInfo);
            const username = `${tag}rd`;
            const manager = `${tag}mg`;
            const email = `${username}@mail.test`;
            const role = 'Field Correspondent';
            // A role of the press's own, level Author, "Allow user
            // self-registration" not ticked (fn-s).
            await ompApi.createContext({
                tag,
                customRoles: [{key: 'fieldCorrespondent', level: 'author', name: role, abbrev: 'FC'}],
                users: [
                    {username, givenName: 'Rob', familyName: 'Scratch', roles: ['reader']},
                    {username: manager, givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
                ],
            });

            const {context, page} = await freshLogin(browser, baseURL, tag, username);
            try {
                // No box for the role; "Reader" and "Author" among the boxes
                // there are (Rule 8a).
                const profile = new ProfilePage(page, tag);
                await profile.goto('roles');
                expect(await profile.currentContextRoleLabels()).toEqual(PRESS_ROLE_BOXES);
                await expect(profile.roleBox('Reader')).toBeChecked();
                await expect(profile.roleBox('Author')).toBeVisible();
                await expect(profile.roleBox(role)).toHaveCount(0);

                // An editorial role's window: the option greyed out (Rule 8a; the
                // other role's window below, where it can be ticked, is the
                // control).
                const managerPage = await (await asUser(manager)).newPage();
                const roles = new RolesTab(managerPage, tag, {stages: []});
                await roles.goto();
                let roleWindow = await roles.openEdit('Series editor');
                await expect(roleWindow.optionBox(SELF_REGISTRATION)).toBeVisible();
                await expect(roleWindow.optionBox(SELF_REGISTRATION)).toBeDisabled();
                await roleWindow.cancel();

                // The role opened to users: its box is there after a reload,
                // unticked; ticked and saved, Users & Roles lists both roles
                // (Rule 8b).
                roleWindow = await roles.openEdit(role);
                await expect(roleWindow.optionBox(SELF_REGISTRATION)).toBeEnabled();
                await expect(roleWindow.optionBox(SELF_REGISTRATION)).not.toBeChecked();
                await roleWindow.optionBox(SELF_REGISTRATION).check();
                await roleWindow.save();
                await page.reload();
                await profile.expectOpen('roles');
                await expect(profile.roleBox(role)).toBeVisible();
                await expect(profile.roleBox(role)).not.toBeChecked();
                await profile.roleBox(role).check();
                await profile.save();
                await expect(profile.toast).toContainText(SAVED_MESSAGE);
                let row = await usersRolesRow(managerPage, tag, username, email);
                await expect(row).toContainText('Reader');
                await expect(row).toContainText(role);

                // The role closed again: the box is gone after a reload, and
                // "Save" leaves the role the tab does not show untouched
                // (Rule 8b).
                await roles.goto();
                roleWindow = await roles.openEdit(role);
                await expect(roleWindow.optionBox(SELF_REGISTRATION)).toBeChecked();
                await roleWindow.optionBox(SELF_REGISTRATION).uncheck();
                await roleWindow.save();
                await page.reload();
                await profile.expectOpen('roles');
                expect(await profile.currentContextRoleLabels()).toEqual(PRESS_ROLE_BOXES);
                await expect(profile.roleBox(role)).toHaveCount(0);
                await profile.save();
                await expect(profile.toast).toContainText(SAVED_MESSAGE);
                row = await usersRolesRow(managerPage, tag, username, email);
                await expect(row).toContainText('Reader');
                await expect(row).toContainText(role);

                // The press closed to registrations: after a reload none of its
                // roles has a box (Rule 8a; the four just above are the control).
                // The tab is not saved from here on (A4).
                const access = new SiteAccessTab(managerPage, tag);
                await access.goto();
                await access.radio(PRESS_REGISTERS).check();
                await access.save();
                await page.reload();
                await profile.expectOpen('roles');

                // Control: the heading "Roles" and the "Reviewing interests" box
                // are still there; only the role boxes are gone (Rule 8d).
                await expect(profile.rolesHeading()).toBeVisible();
                await expect(profile.interestsInput()).toBeVisible();
                await expect(profile.roleBoxes()).toHaveCount(0);
            } finally {
                await context.close();
            }
        });
    });
});
