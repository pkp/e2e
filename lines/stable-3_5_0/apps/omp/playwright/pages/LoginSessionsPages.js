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
 * the disabled account's refusal (Rule 2), the site-level Login page
 * reached from the site's own homepage (Rule 1), and the two password
 * forms, "Reset Password" and "Change Password", with what they refuse
 * (Fields, Rules 9, 11).
 *
 * Function exports, the shape of `ReviewStagePages.js`; every function
 * takes the page (or a locator) it works on.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');
const {legacyAnswerApplied} = require('../../../../shared/playwright/support/legacy.js');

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
    loggedInAs: 'You are currently logged in as',
    errorsOccurred: 'Errors occurred processing this form:',
    fieldRequired: 'This field is required.',
    passwordUpdated:
        'Password has been updated successfully. Please login with updated password.',
    staleLink:
        'Sorry, the link you clicked on has expired or is not valid. Please try resetting your password again.',
    /** A disabled account's correct password, no reason recorded (Rule 2). */
    accountDisabled:
        'Your account has been disabled. Please contact the administrator for more information.',
};

/** `text` for use inside a RegExp. */
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The site's own home page (the press list) and its Login page. */
const siteHomeUrl = () => '/index.php/index';
const siteLoginUrl = () => '/index.php/index/en/login';

/** A press's Users & Roles screen. */
const usersScreenUrl = (contextPath) => `/index.php/${contextPath}/management/settings/access`;

/** The Login As address as the browser visits it from a users row. */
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

/**
 * The lost-password page is on screen, asking for "Registered user's
 * email": its address, heading, instruction and the one box, empty.
 */
async function expectLostPasswordForm(page) {
    await expect(page).toHaveURL(/\/login\/lostPassword/);
    await expect(page.getByRole('heading', {name: 'Reset Password'})).toBeVisible();
    await expect(page.getByText(MSG.lostPasswordInstruction)).toBeVisible();
    await expect(lostPasswordEmail(page)).toBeVisible();
    await expect(lostPasswordEmail(page)).toHaveValue('');
}

/** The forced "Change Password" form (Rule 11). */
const changePasswordForm = (page) => page.locator('form#loginChangePassword');

/**
 * The public pages' user menu (the theme's, top right of the site and press
 * home pages): the signed-in username, a drop-down under it.
 */
const publicUserMenu = (page) => page.locator('#navigationUser');

/**
 * The signed-in username at the top of that menu, its toggle: a link on this
 * version, followed by the count of unread tasks for an editorial role.
 */
const publicUserName = (page, username) =>
    publicUserMenu(page).getByRole('link', {name: new RegExp(`^${escapeRegExp(username)}(\\s+\\d+)?$`)});

/** The entries under the username. */
const publicUserMenuEntries = (page) => publicUserMenu(page).locator(':scope > li li a');

/**
 * Open the menu under the signed-in username. The name is a plain link until
 * the theme's script makes it the drop-down's toggle
 * (`data-toggle="dropdown"`, default theme `js/main.js`, pkp-lib#12654); a
 * press before that follows the link and the menu never opens (CI
 * 37724191553), so the press waits for it.
 */
async function openPublicUserMenu(page, username) {
    const name = publicUserName(page, username);
    await expect(name).toHaveAttribute('data-toggle', 'dropdown');
    await name.click();
    await expect(publicUserMenuEntries(page).last()).toBeVisible();
}

/** Press "Logout" in the public pages' user menu: the Login page, signed out. */
async function logoutFromPublicMenu(page, username) {
    await openPublicUserMenu(page, username);
    await publicUserMenu(page).getByRole('link', {name: 'Logout', exact: true}).click();
    await page.waitForURL(/\/login/, {timeout: 15_000});
    await expect(page.locator('form#login')).toBeVisible();
}

/**
 * A public page while impersonating (Rule 13a): its header shows only the
 * impersonated username, the menu under it "Dashboard", "View Profile" and
 * "Logout as {username}"; no "You are currently logged in as" anywhere, and
 * the impersonator named nowhere in the menu. Leaves the menu open.
 */
async function expectPublicImpersonation(page, username, impersonator) {
    await expect(publicUserMenu(page).locator(':scope > li > a')).toHaveCount(1);
    await expect(publicUserName(page, username)).toBeVisible();
    await openPublicUserMenu(page, username);
    await expect(publicUserMenuEntries(page)).toHaveText(['Dashboard', 'View Profile', `Logout as ${username}`]);
    await expect(publicUserMenu(page)).not.toContainText(impersonator);
    await expect(page.getByText(MSG.loggedInAs)).toHaveCount(0);
}

/**
 * On the menu `expectPublicImpersonation` left open, press "Logout as
 * {username}": the impersonator's own Dashboard (Rule 15).
 */
async function logoutAsFromPublicMenu(page, username) {
    await publicUserMenuEntries(page).filter({hasText: `Logout as ${username}`}).click();
    await page.waitForURL(/\/dashboard\/editorial/, {waitUntil: 'commit', timeout: 30_000});
}

/** The "Current Users" table of Users & Roles. */
const usersTable = (page) => page.getByRole('table', {name: /Current Users/});

/** The "Current Users" table's column headers, in order. */
const usersColumnHeaders = (page) => usersTable(page).getByRole('columnheader');

/**
 * Search the "Current Users" list (Enter commits) and wait until the table
 * shows the rows of the list's own response: a row sought may have been
 * listed all along, and a menu opened on it before the answer is drawn
 * closes when the rows are.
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
    const {items} = await response.json();
    await expect(usersTable(page).locator('tbody tr')).toHaveText(
        items.map((user) => new RegExp(escapeRegExp(user.email)))
    );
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
 * "Edit" on a users row, and the number its page's address ends in
 * (`management/settings/user/{number}`), which the hand-built Login As
 * address takes (Rule 14b).
 */
async function editAddressNumber(page, row) {
    await (await openUserRowMenu(page, row)).filter({hasText: /^\s*Edit\s*$/}).click();
    await page.waitForURL(/\/management\/settings\/user\/\d+$/, {waitUntil: 'commit', timeout: 30_000});
    return Number(new URL(page.url()).pathname.split('/').pop());
}

/** The "Login As" confirmation, a page dialog of the app (not a browser dialog). */
const loginAsDialog = (page) => page.locator('[data-cy="dialog"]').filter({hasText: 'Login As'});

/** The access-denied sentence of Rule 17 (the `user/authorizationDenied` page). */
const accessDeniedMessage = (page) => page.getByText(MSG.accessDenied);

/** Administration typed under a press's address: "Access denied." (Rule 16). */
const accessDeniedUnderPress = (page) => page.getByRole('main').getByText('Access denied.', {exact: true});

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
    await avatar.page().waitForLoadState('load');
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

/** Press "Edit Profile" in the user menu and wait for the profile's address. */
async function openProfileFromMenu(page) {
    const nav = await openUserMenu(page);
    await nav.getByRole('link', {name: 'Edit Profile', exact: true}).click();
    await page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 20_000});
}

/** Press the user menu's "Logout": the Login page, signed out (Rule 6). */
async function logoutFromMenu(page) {
    await logoutLink(await openUserMenu(page)).click();
    await page.waitForURL(/\/login/, {timeout: 15_000});
    await expect(page.locator('form#login')).toBeVisible();
}

/** The "Login As" dialog is open: its title and warning, "OK" and "Cancel" (Rule 12). */
async function expectLoginAsDialog(page) {
    const dialog = loginAsDialog(page);
    await expect(dialog.getByText(MSG.confirmLoginAs)).toBeVisible();
    await expect(dialog.getByRole('button', {name: 'OK'})).toBeVisible();
    await expect(dialog.getByRole('button', {name: 'Cancel'})).toBeVisible();
    return dialog;
}

/** Confirm the "Login As" dialog with OK (the dialog must be open). */
async function confirmLoginAsDialog(page) {
    const dialog = await expectLoginAsDialog(page);
    await dialog.getByRole('button', {name: 'OK'}).click();
}

/**
 * Login As from a "Current Users" row of Users & Roles, confirmed with OK:
 * the browser visits `login/signInAsUser/{id}` (returned) and goes on to the
 * impersonated user's own home, which the caller waits for (an Author's My
 * Submissions, a Reader's press home page).
 */
async function loginAsFromUsersRow(page, row) {
    await (await openUserRowMenu(page, row)).filter({hasText: 'Login As'}).click();
    const visited = page.waitForRequest(/\/login\/signInAsUser\/\d+$/);
    await confirmLoginAsDialog(page);
    return (await visited).url();
}

/**
 * Press the user menu's "Logout as {username}": the impersonator's own
 * session is back, no password asked, on their own Dashboard (Rule 15).
 */
async function logoutAs(page, username) {
    const nav = await openUserMenu(page);
    await nav.getByRole('link', {name: `Logout as ${username}`}).first().click();
    await page.waitForURL(/\/dashboard\/editorial/, {waitUntil: 'commit', timeout: 30_000});
    await expect(page.locator('form#login')).toHaveCount(0);
}

/**
 * Press a password form's button with its `boxes` password boxes empty, a
 * refusal the form's own script makes: "This field is required." under each,
 * the address unchanged. Returns the POSTs that left meanwhile (none
 * expected); the caller pairs it with a press that does send one.
 */
async function pressWithBoxesEmpty(page, form, button, boxes) {
    const address = page.url();
    const posts = [];
    const onRequest = (request) => {
        if (request.method() === 'POST') posts.push(request.url());
    };
    // Pressed before its script is bound, the empty form would go to the site.
    await legacyAnswerApplied(page, /** @type {string} */ (await form.getAttribute('id')));
    page.on('request', onRequest);
    try {
        await button.click();
        await expect(form.getByText(MSG.fieldRequired, {exact: true})).toHaveCount(boxes);
    } finally {
        page.off('request', onRequest);
    }
    expect(page.url(), 'the refused press left the page where it was').toBe(address);
    return posts;
}

/**
 * A refusal the site makes: "Errors occurred processing this form:" with
 * `sentence` as its one line, above the form's boxes.
 */
async function expectRefusedAtTop(form, sentence) {
    const errors = form.locator('#formErrors');
    await expect(errors.getByRole('listitem')).toHaveText([sentence]);
    await expect(errors.getByText(MSG.errorsOccurred, {exact: true})).toBeVisible();
    await expect(
        form.locator('#formErrors ~ *').filter({has: form.page().locator('input[name="password"]')})
    ).toHaveCount(1);
}

/**
 * Type into a password box, leave the box with Tab (which is what marks the
 * form as changed), then open `address`: the browser asks its own question
 * about leaving, once, answered "leave".
 */
async function leaveFormHalfFilled(page, form, box, text, address) {
    await legacyAnswerApplied(page, /** @type {string} */ (await form.getAttribute('id')));
    await box.pressSequentially(text);
    await box.press('Tab');
    await expect(box).toHaveValue(text);
    const asked = [];
    const leave = (dialog) => {
        asked.push(dialog.type());
        dialog.accept().catch(() => {});
    };
    page.on('dialog', leave);
    try {
        await page.goto(address);
    } finally {
        page.off('dialog', leave);
    }
    expect(asked, "the browser's own question about leaving, once").toEqual(['beforeunload']);
}

/** The "Reset Password" form the emailed link opens (Fields, Rules 9, 10). */
class ResetPasswordPage extends BasePage {
    constructor(page) {
        super(page);
        this.heading = page.getByRole('heading', {name: 'Reset Password'});
        this.form = page.locator('form#updateResetPassword');
        this.passwordInput = this.form.locator('input[name="password"]');
        this.password2Input = this.form.locator('input[name="password2"]');
        this.saveButton = this.form.getByRole('button', {name: 'Save', exact: true});
        this.updated = page.getByText(MSG.passwordUpdated);
        this.staleLink = page.getByText(MSG.staleLink);
        this.wayBack = page.getByRole('link', {name: 'Reset Password', exact: true});
        // The message's own link: the page's header carries a "Login" too.
        this.loginLink = page.getByRole('main').getByRole('link', {name: 'Login', exact: true});
    }

    /** The form is open, its browser tab reading "Reset Password | {press name}". */
    async expectForm(pressName) {
        await expect(this.heading).toBeVisible();
        await expect(this.form).toBeVisible();
        await expect(this.passwordInput).toBeVisible();
        await expect(this.form.getByText(/The password must be at least \d+ characters/)).toBeVisible();
        await expect(this.page).toHaveTitle(`Reset Password | ${pressName}`);
        await expect(this.staleLink).toHaveCount(0);
    }

    /** Type both boxes and press "Save" (no wait for the answer). */
    async save(password, repeated = password) {
        await this.passwordInput.fill(password);
        await this.password2Input.fill(repeated);
        await this.saveButton.click();
    }

    /** "Password has been updated successfully…" with its "Login" link. */
    async expectUpdated() {
        await expect(this.updated).toBeVisible();
        await expect(this.loginLink).toBeVisible();
    }

    /** "Save" with both boxes empty; the POSTs sent (none expected). */
    async saveEmpty() {
        return pressWithBoxesEmpty(this.page, this.form, this.saveButton, 2);
    }

    /** The site refused the "Save": `sentence` at the top of the form. */
    async expectRefused(sentence) {
        await expectRefusedAtTop(this.form, sentence);
    }

    /** Type in "New password", then open `address`, agreeing to leave. */
    async leaveHalfFilled(text, address) {
        await leaveFormHalfFilled(this.page, this.form, this.passwordInput, text, address);
    }

    /** The dead link's page: its sentence, the "Reset Password" link, no form (Rule 10). */
    async expectStaleLink() {
        await expect(this.staleLink).toBeVisible();
        await expect(this.wayBack).toBeVisible();
        await expect(this.passwordInput).toHaveCount(0);
    }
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
    async change(currentPassword, newPassword, repeated = newPassword) {
        await this.currentPasswordInput.fill(currentPassword);
        await this.passwordInput.fill(newPassword);
        await this.password2Input.fill(repeated);
        await this.okButton.click();
    }

    /** "OK" with the three password boxes empty; the POSTs sent (none expected). */
    async pressOkEmpty() {
        return pressWithBoxesEmpty(this.page, this.form, this.okButton, 3);
    }

    /** The site refused the "OK": `sentence` at the top of the form, still "Change Password". */
    async expectRefused(sentence) {
        await expectRefusedAtTop(this.form, sentence);
        await expect(this.heading).toBeVisible();
    }

    /** Type in "New password", then open `address`, agreeing to leave. */
    async leaveHalfFilled(text, address) {
        await leaveFormHalfFilled(this.page, this.form, this.passwordInput, text, address);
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
    expectLostPasswordForm,
    changePasswordForm,
    ResetPasswordPage,
    ChangePasswordPage,
    publicUserMenu,
    publicUserName,
    openPublicUserMenu,
    logoutFromPublicMenu,
    expectPublicImpersonation,
    logoutAsFromPublicMenu,
    usersTable,
    usersColumnHeaders,
    searchUsers,
    userRow,
    openUserRowMenu,
    closeUserRowMenu,
    editAddressNumber,
    loginAsDialog,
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
};
