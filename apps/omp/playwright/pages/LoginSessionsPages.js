// @ts-check
/**
 * @file playwright/pages/LoginSessionsPages.js
 *
 * U01 — Login & sessions, the OMP-side locators the suite needs beyond the
 * shared `LoginPage` (owned elsewhere): the Login page's "Keep me logged
 * in" box, the site-level Login page and site home, the Users & Roles
 * "Current Users" table (a Vue `<user-access-manager>`: search box, rows,
 * the per-row "More Actions" menu), the "Login As" page dialog, the
 * `login/signInAsUser/{id}` address and the two refusal pages it answers
 * with, the cookie filter that plays a browser restart (spec fn-s), the
 * user menu's impersonation reads and "Logout as {username}" (shared with
 * U03's S11), the top bar's initials (Rule 13), the Login page's own
 * region, the lost-password page's box and the public pages' user menu,
 * the disabled account's refusal (Rule 2) and the site-level Login page
 * reached from the site's own homepage (Rule 1), the two password forms'
 * refusals and unsaved leave (Fields), the public menu's "Logout as"
 * (Rule 15), the number that ends a users row's "Edit" address (Rule 14b)
 * and the ended session of S11 and S12 (Rule 5a). S10's "Confirm Access"
 * form is the shared `ConfirmAccessPage` (AdminPages.js).
 *
 * Function exports, the shape of `ReviewStagePages.js`; every function
 * takes the page (or a locator) it works on.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');

const MSG = {
    accessDenied: 'The current role does not have access to this operation.',
    noAdminRights: 'Sorry, you do not have administrative rights over this user.',
    noAdminRightsCause: 'The user is active in presses you do not manage',
    /** The refusal's opening sentence whole, its listed causes and its closing line. */
    noAdminRightsLead:
        'Sorry, you do not have administrative rights over this user. This may be because:',
    noAdminRightsCauses: [
        'The user is a site administrator',
        'The user is active in presses you do not manage',
    ],
    noAdminRightsRemedy: 'This task must be performed by a site administrator.',
    lostPasswordInstruction:
        'Enter your account email address below and an email will be sent with instructions on how to reset your password.',
    confirmLoginAs:
        'Log in as this user? All actions you perform will be attributed to this user.',
    /** A disabled account's correct password, no reason recorded (Rule 2). */
    accountDisabled:
        'Your account has been disabled. Please contact the administrator for more information.',
    /** The password forms' own checks (Fields): the browser's, then the site's. */
    fieldRequired: 'This field is required.',
    passwordTooShort: /^The password must be at least \d+ characters\.$/,
    passwordsDiffer: 'The passwords do not match.',
};

/** The site's own home page (the press list) and its Login page. */
const siteHomeUrl = () => '/index.php/index';
const siteLoginUrl = () => '/index.php/index/en/login';

/** A press's Users & Roles screen. */
const usersScreenUrl = (contextPath) => `/index.php/${contextPath}/management/settings/access`;

/** The Login As address (Rule 14b): what a users row opens, and what one builds by hand. */
const signInAsUserUrl = (contextPath, userId) =>
    `/index.php/${contextPath}/login/signInAsUser/${userId}`;

/**
 * Open the site's own homepage and press "Login" at its top right: the
 * site-level Login page (Rule 1), its form shown.
 */
async function openSiteLogin(page) {
    await page.goto(siteHomeUrl());
    await page.getByRole('link', {name: 'Login', exact: true}).first().click();
    await expect(page).toHaveURL(new RegExp(`${siteLoginUrl()}$`));
    await expect(page.locator('form#login')).toBeVisible();
}

/** The Login page's answer to a disabled account's correct password (Rule 2). */
const accountDisabledMessage = (page) => page.getByText(MSG.accountDisabled);

/** The Login page's "Keep me logged in" box. */
const keepMeLoggedIn = (page) => page.getByLabel('Keep me logged in');

/**
 * The Login page's own region (the theme's `.page_login`: breadcrumb,
 * heading, any sentence above the form, the form), for reading whether a
 * held address added anything to the plain form (Rule 4).
 */
const loginPageBody = (page) => page.locator('.page_login');

/** The lost-password page's one box, by its label. */
const lostPasswordEmail = (page) => page.getByLabel("Registered user's email");

/** The forced "Change Password" form (Rule 11). */
const changePasswordForm = (page) => page.locator('form#loginChangePassword');

/** The set-a-new-password form the emailed link opens (Rule 9). */
const resetPasswordForm = (page) => page.locator('form#updateResetPassword');

/** The red "This field is required." lines showing in a password form (the browser's own check). */
const requiredLines = (form) => form.getByText(MSG.fieldRequired, {exact: true}).filter({visible: true});

/** A line of the list the site's refusal puts above a password form. */
const formRefusal = (page, text) => page.locator('#formErrors li').filter({hasText: text});

/**
 * The addresses of the forms the page sends from now on, those matching
 * `pattern`, as a list that grows: empty after a press the browser refused,
 * one longer after a press that reached the site.
 */
function watchSends(page, pattern) {
    const sent = [];
    page.on('request', (request) => {
        if (request.method() === 'POST' && pattern.test(request.url())) {
            sent.push(request.url());
        }
    });
    return sent;
}

/**
 * Type into a box as a person does, key by key, and leave it: the form then
 * holds something unsaved. The page is loaded first: the form's script, put
 * on by then, is what notices the typing, and a refusal's page shows before.
 */
async function typeUnsaved(box, text) {
    await box.page().waitForLoadState('load');
    await box.click();
    await box.pressSequentially(text);
    await box.press('Tab');
}

/**
 * Open `address` from a page holding something typed and not saved, and
 * answer the browser's own question with "Leave". Returns the kinds of the
 * browser boxes that came up (`beforeunload` is that question).
 */
async function leaveUnsaved(page, address) {
    const asked = [];
    const answer = async (dialog) => {
        asked.push(dialog.type());
        await dialog.accept();
    };
    page.on('dialog', answer);
    try {
        await page.goto(address);
    } finally {
        page.off('dialog', answer);
    }
    return asked;
}

/**
 * The public pages' user menu (the theme's, top right of the site and press
 * home pages): the signed-in username, a drop-down under it.
 */
const publicUserMenu = (page) => page.locator('#navigationUser');

/**
 * Press "Logout" in the public pages' user menu: the Login page, signed out.
 * The name is a plain link until the theme's script swaps it for a
 * drop-down button (`data-toggle="dropdown"`, default theme `js/main.js`,
 * pkp-lib#12654); a press before that follows the link and the menu never
 * opens (CI 37724191553), so the press waits for the button.
 */
async function logoutFromPublicMenu(page, username) {
    const menu = publicUserMenu(page);
    const name = menu.getByRole('button', {name: new RegExp(`^${username}`)}).first();
    await expect(name).toHaveAttribute('data-toggle', 'dropdown');
    await name.click();
    await menu.getByRole('link', {name: 'Logout', exact: true}).click();
    await page.waitForURL(/\/login/, {timeout: 15_000});
    await expect(page.locator('form#login')).toBeVisible();
}

/**
 * Open the public pages' user menu while impersonating `username`: it offers
 * "Logout as {username}" and no plain "Logout" (Rule 6). Returns the
 * "Logout as" link. The wait for the button is `logoutFromPublicMenu`'s.
 */
async function openPublicMenuImpersonating(page, username) {
    const menu = publicUserMenu(page);
    const name = menu.getByRole('button', {name: new RegExp(`^${username}`)}).first();
    await expect(name).toHaveAttribute('data-toggle', 'dropdown');
    await name.click();
    const exit = menu.getByRole('link', {name: `Logout as ${username}`, exact: true});
    await expect(exit).toBeVisible();
    await expect(menu.getByRole('link', {name: 'Logout', exact: true})).toHaveCount(0);
    return exit;
}

/** The "Current Users" table of Users & Roles. */
const usersTable = (page) => page.getByRole('table', {name: /Current Users/});

/** The "Current Users" table's column headers, in order. */
const usersColumnHeaders = (page) => usersTable(page).getByRole('columnheader');

/**
 * Search the "Current Users" list (Enter commits) and wait for the list's
 * own response, so a row read afterwards is settled.
 * @returns {Promise<import('@playwright/test').Response>} the users API response
 */
async function searchUsers(page, phrase) {
    const box = page.getByRole('searchbox').first();
    await box.click();
    await box.fill('');
    await box.pressSequentially(phrase);
    const settled = page.waitForResponse((response) =>
        decodeURIComponent(response.url()).includes(`searchPhrase=${phrase}`)
    );
    await box.press('Enter');
    const response = await settled;
    await expect(usersTable(page)).toBeVisible();
    return response;
}

/** A "Current Users" row by a text it carries (a name or an address). */
const userRow = (page, text) => usersTable(page).getByRole('row').filter({hasText: text}).first();

/** Open a users row's "More Actions" menu; the items portal to the page. */
async function openUserRowMenu(page, row) {
    await row.getByRole('button', {name: /^Options$|management[. ]options|^More Actions$/i}).click();
    await expect(page.getByRole('menuitem').first()).toBeVisible();
    return page.getByRole('menuitem');
}

/** Close an open row menu by pressing its button again (never Escape near a workflow dialog). */
async function closeUserRowMenu(row) {
    await row.getByRole('button', {name: /^Options$|management[. ]options|^More Actions$/i}).click();
}

/**
 * Choose "Edit" in a users row's menu and return the number its page's
 * address ends in: the user's own, for a hand-built address (Rule 14b).
 */
async function editPageNumber(page, row) {
    await (await openUserRowMenu(page, row)).filter({hasText: /^\s*Edit\s*$/}).click();
    await page.waitForURL(/\/management\/settings\/user\/\d+$/, {waitUntil: 'commit', timeout: 30_000});
    return Number(new URL(page.url()).pathname.match(/\/(\d+)$/)[1]);
}

/** The "Login As" confirmation, a page dialog of the app (not a browser dialog). */
const loginAsDialog = (page) => page.locator('[data-cy="dialog"]').filter({hasText: 'Login As'});

/** The access-denied sentence of Rule 17 (the `user/authorizationDenied` page). */
const accessDeniedMessage = (page) => page.getByText(MSG.accessDenied);

/** The Rule 14 refusal for an out-of-reach user, its causes list and its way back. */
const noAdminRightsMessage = (page) => page.getByText(MSG.noAdminRights);
const noAdminRightsCause = (page) => page.getByText(MSG.noAdminRightsCause);
const usersListLink = (page) => page.getByRole('link', {name: 'All Enrolled Users'});
/** The refusal's opening sentence, its list of possible causes and its closing line. */
const noAdminRightsLead = (page) => page.getByText(MSG.noAdminRightsLead);
const noAdminRightsCauses = (page) => page.locator('.page_error .description li');
const noAdminRightsRemedy = (page) => page.getByText(MSG.noAdminRightsRemedy);

/**
 * The cookies a browser restart keeps: those carrying an expiry date. A
 * session-only cookie (`expires: -1`) dies with the browser.
 */
async function persistentCookies(context) {
    const cookies = await context.cookies();
    return cookies.filter((cookie) => cookie.expires > 0);
}

/**
 * End the browser's session as the idle limit does (spec fn-s, scenarios
 * 11 and 12), by the shared `LoginPage.endSession()`. Returns whether a
 * "Keep me logged in" cookie (`remember_web_…`) is still held, for the
 * caller to read against the box it signed in with.
 */
async function endSession(page) {
    const ended = await new LoginPage(page).endSession();
    expect(ended.session, 'the browser had a session to end').toBeTruthy();
    return ended.remember !== null;
}

/**
 * When the browser's "Keep me logged in" cookie (`remember_web_…`) ends, in
 * seconds since 1970, from the browser's own list of the site's cookies.
 */
async function rememberCookieEnd(context) {
    const kept = (await context.cookies()).filter((cookie) => /^remember_web_/.test(cookie.name));
    expect(kept.length, 'the browser holds one "Keep me logged in" cookie').toBe(1);
    return kept[0].expires;
}

/**
 * The top-nav user menu (`TopNavActions.vue`). `.last()`: the workflow side
 * modal renders its own copy of the top nav above the page's, and the last
 * one is the interactive one.
 */
const userNav = (page) => page.locator('[data-cy="app-user-nav"]').last();

/**
 * The initials in the top bar's user button (`InitialsAvatar`): one, the
 * account's own; while impersonating two, the impersonator's own first and
 * the impersonated account's laid over it (Rule 13).
 */
const userNavAvatars = (page) => userNav(page).locator('> button > div');

/**
 * What tells the two initials apart while impersonating: the base one's
 * muted text (`text-disabled`) and the overlaid one's warning background
 * (`bg-negative`), the design system's own tokens.
 */
const AVATAR = {muted: /(^|\s)text-disabled(\s|$)/, warning: /(^|\s)bg-negative(\s|$)/};

/** The computed text and background colours of an avatar, and its box. */
async function avatarLook(avatar) {
    return avatar.evaluate((el) => {
        const style = getComputedStyle(el);
        const box = el.getBoundingClientRect();
        return {
            color: style.color,
            background: style.backgroundColor,
            position: style.position,
            left: box.left,
            right: box.right,
            top: box.top,
            bottom: box.bottom,
        };
    });
}

/**
 * The entries of the open user menu's own list (after the language list
 * and the impersonation line): "Edit Profile", then "Logout" or, while
 * impersonating, "Logout as {username}".
 */
const userMenuEntries = (nav) => nav.locator('ul').last().getByRole('link');

/** Open the user menu and return its nav element. */
async function openUserMenu(page) {
    await userNav(page).locator('> button').click();
    const nav = userNav(page).locator('nav');
    await expect(nav).toBeVisible();
    return nav;
}

/** Close the user menu by toggling its button (never Escape near a workflow dialog). */
async function closeUserMenu(page) {
    await userNav(page).locator('> button').click();
}

/** The user menu's plain "Logout" entry (absent while impersonating). */
const logoutLink = (nav) => nav.getByRole('link', {name: 'Logout', exact: true});

/**
 * The user menu holds no "You are currently logged in as" line: the
 * session is the account's own. The plain "Logout" entry is the positive
 * control (the menu rendered). Leaves the menu closed.
 */
async function expectOwnSession(page) {
    const nav = await openUserMenu(page);
    await expect(logoutLink(nav)).toBeVisible();
    await expect(nav.getByText(/logged in as/)).toHaveCount(0);
    await closeUserMenu(page);
}

/**
 * The user menu while impersonating `username`: the "You are currently
 * logged in as" line, "Logout as {username}", no plain "Logout". Leaves the
 * menu closed.
 */
async function expectImpersonating(page, username) {
    const nav = await openUserMenu(page);
    await expect(nav.getByText(`You are currently logged in as ${username}`)).toBeVisible();
    await expect(nav.getByRole('link', {name: `Logout as ${username}`}).first()).toBeVisible();
    await expect(logoutLink(nav)).toHaveCount(0);
    await closeUserMenu(page);
}

/** Confirm the "Login As" dialog with OK (the dialog must be open). */
async function confirmLoginAsDialog(page) {
    const dialog = loginAsDialog(page);
    await expect(dialog.getByText(MSG.confirmLoginAs)).toBeVisible();
    await dialog.getByRole('button', {name: 'OK'}).click();
}

/**
 * Login As from a "Current Users" row of Users & Roles, confirmed with OK:
 * the browser visits `login/signInAsUser/{id}` (returned) and lands on the
 * impersonated user's own home (an Author's My Submissions).
 */
async function loginAsFromUsersRow(page, row) {
    await (await openUserRowMenu(page, row)).filter({hasText: 'Login As'}).click();
    const visited = page.waitForRequest(/\/login\/signInAsUser\/\d+$/);
    await confirmLoginAsDialog(page);
    const request = await visited;
    await page.waitForURL(/\/dashboard\//, {waitUntil: 'commit', timeout: 30_000});
    return request.url();
}

/**
 * Press the user menu's "Logout as {username}": the impersonator's own
 * session is back, no password asked; waits to land on their Dashboard.
 */
async function logoutAs(page, username) {
    const nav = await openUserMenu(page);
    await nav.getByRole('link', {name: `Logout as ${username}`}).first().click();
    await page.waitForURL(/\/dashboard\//, {waitUntil: 'commit', timeout: 30_000});
}

/**
 * The "Change Password" form a flagged account's sign-in diverts to
 * (Rule 11): "Login" prefilled, "Current password", "New password" and
 * "Repeat new password", then "OK".
 */
class ChangePasswordPage extends BasePage {
    constructor(page) {
        super(page);
        this.heading = page.getByRole('heading', {name: 'Change Password'});
        this.explanation = page.getByText('You must choose a new password before you can log in to this site.');
        this.form = changePasswordForm(page);
        this.usernameInput = this.form.locator('input[name="username"]');
        this.currentPasswordInput = this.form.locator('input[name="oldPassword"]');
        this.passwordInput = this.form.locator('input[name="password"]');
        this.password2Input = this.form.locator('input[name="password2"]');
        this.okButton = this.form.getByRole('button', {name: 'OK', exact: true});
    }

    /** The form took the place of a landing; the username arrives prefilled. */
    async expectForm(username) {
        await this.page.waitForURL(/\/login\/changePassword/, {waitUntil: 'commit', timeout: 15_000});
        await expect(this.heading).toBeVisible();
        await expect(this.explanation).toBeVisible();
        await expect(this.usernameInput).toHaveValue(username);
    }

    /** Type the current password and the new one twice, press "OK" (no wait for the landing). */
    async change(currentPassword, newPassword) {
        await this.currentPasswordInput.fill(currentPassword);
        await this.passwordInput.fill(newPassword);
        await this.password2Input.fill(newPassword);
        await this.okButton.click();
    }

    /** A refusal in the list above the form ("Errors occurred processing this form:"). */
    refusal(text) {
        return this.page.getByRole('main').getByRole('link', {name: text, exact: true});
    }
}

module.exports = {
    MSG,
    siteHomeUrl,
    siteLoginUrl,
    usersScreenUrl,
    signInAsUserUrl,
    openSiteLogin,
    accountDisabledMessage,
    keepMeLoggedIn,
    loginPageBody,
    lostPasswordEmail,
    changePasswordForm,
    resetPasswordForm,
    requiredLines,
    formRefusal,
    watchSends,
    typeUnsaved,
    leaveUnsaved,
    ChangePasswordPage,
    publicUserMenu,
    logoutFromPublicMenu,
    openPublicMenuImpersonating,
    usersTable,
    usersColumnHeaders,
    searchUsers,
    userRow,
    openUserRowMenu,
    closeUserRowMenu,
    editPageNumber,
    loginAsDialog,
    accessDeniedMessage,
    noAdminRightsMessage,
    noAdminRightsCause,
    usersListLink,
    noAdminRightsLead,
    noAdminRightsCauses,
    noAdminRightsRemedy,
    persistentCookies,
    rememberCookieEnd,
    endSession,
    userNav,
    userNavAvatars,
    AVATAR,
    avatarLook,
    userMenuEntries,
    openUserMenu,
    closeUserMenu,
    expectOwnSession,
    expectImpersonating,
    confirmLoginAsDialog,
    loginAsFromUsersRow,
    logoutAs,
};
