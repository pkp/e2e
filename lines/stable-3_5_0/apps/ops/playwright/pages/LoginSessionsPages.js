// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/pages/LoginSessionsPages.js
 *
 * OPS-local page objects for the Login & sessions suite (U01): the top-right
 * user menu and its "Logout" / "Logout as" entries, the Login As
 * confirmation dialog, the Users & Roles table's columns and row menu, the
 * lost-password, "Reset Password" and "Change Password" pages (their
 * refusals and the question about leaving them half filled), the Login
 * form's two refusal sentences (generic, disabled account), the
 * reader-facing header's user menu, the Site Administrator's "Settings
 * wizard" › "Users" list, the refusal pages of a hand-built Login As
 * address (OPS wording: "servers you do not manage"), and the session
 * helpers (an anonymous context, a fresh UI sign-in, a "browser restart"
 * that carries only the expiry-dated cookies).
 *
 * The Login form itself is the shared `LoginPage`; the Users & Roles page
 * (its navigation and search) is `UserInvitationPages.UsersRolesPage`; the
 * workflow's Participants panel is read through `[data-cy="participant-manager"]`
 * in the suite.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');
const {HostedJournalsPage} = require('../../../../shared/playwright/pages/HostedJournalsPages.js');
const {
    HostedContextsPage,
    MergeUserWindow,
    UserDetailsWindow,
    UserGrid,
} = require('../../../../shared/playwright/pages/UsersManagementPages.js');
const {legacyAnswerApplied} = require('../support/legacy.js');

const LOGIN_AS_CONFIRM =
    'Log in as this user? All actions you perform will be attributed to this user.';
const LOGGED_IN_AS = 'You are currently logged in as';

/** Escape a string for a RegExp. */
function esc(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * A password form of the back office's look ("Reset Password", "Change
 * Password"): an empty box is refused in the browser ("This field is
 * required." under it, nothing sent), the site's refusals stand in the list
 * headed "Errors occurred processing this form:" at the top of the page.
 * After a refusal the site answers with the form again, at another address.
 */
class PasswordFormPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {{formId: string, button: string, address: RegExp}} facts the
     *   form's id, its button's label, and the address its submit posts to
     */
    constructor(page, {formId, button, address}) {
        super(page);
        this.formId = formId;
        this.postAddress = address;
        this.form = page.locator(`form#${formId}`);
        this.passwordInput = this.form.locator('input[name="password"]');
        this.password2Input = this.form.locator('input[name="password2"]');
        this.submitButton = this.form.getByRole('button', {name: button, exact: true});
        /** "This field is required." under each empty box. */
        this.requiredErrors = this.form.locator('label.error').filter({hasText: 'This field is required.'});
        this.errors = page.locator('#formErrors');
    }

    /** The form is up and its script has bound (before that the browser's own refusal answers). */
    async ready() {
        await expect(this.form).toBeVisible();
        await legacyAnswerApplied(this.page, this.formId);
    }

    /**
     * Press the button with every box empty: "This field is required."
     * under each, the page stays, nothing is sent.
     *
     * @param {number} boxes how many boxes are empty
     */
    async expectEmptyRefused(boxes) {
        await this.ready();
        const address = this.page.url();
        const posts = [];
        const onRequest = (request) => {
            if (request.method() === 'POST' && this.postAddress.test(request.url())) posts.push(request.url());
        };
        this.page.on('request', onRequest);
        try {
            await this.submitButton.click();
            await expect(this.requiredErrors).toHaveCount(boxes);
            await expect(this.form).toBeVisible();
            expect(posts, 'nothing is sent').toEqual([]);
            expect(this.page.url()).toBe(address);
        } finally {
            this.page.off('request', onRequest);
        }
    }

    /**
     * The site's refusal: the sentence under "Errors occurred processing
     * this form:" at the top of the page, alone there, the form still up.
     */
    async expectRefusal(sentence) {
        await expect(this.errors.locator('li')).toHaveText([sentence]);
        await expect(this.errors).toContainText('Errors occurred processing this form:');
        await expect(this.form).toBeVisible();
    }

    /**
     * Type in "New password", leave the box, and open another address: the
     * browser asks its own question about leaving, answered "leave". Fails
     * when it does not ask, or asks anything else.
     */
    async leaveHalfFilled(text, address) {
        await this.ready();
        const asked = [];
        const onDialog = (dialog) => {
            asked.push(dialog.type());
            dialog.accept().catch(() => {});
        };
        this.page.on('dialog', onDialog);
        try {
            await this.passwordInput.pressSequentially(text);
            await this.passwordInput.press('Tab');
            await this.page.goto(address);
        } finally {
            this.page.off('dialog', onDialog);
        }
        expect(asked, "the browser's own question about leaving").toEqual(['beforeunload']);
    }
}

/**
 * The top-right user menu (initials button + its dropdown). While
 * impersonating, the button carries both usernames and two initials badges
 * (the impersonator's own, muted, with the impersonated account's overlaid
 * in a warning color), and the dropdown reads "You are currently logged in
 * as {username}" with "Logout as {username}" links (two: one in that
 * sentence, one in the entry list after "Edit Profile", where "Logout"
 * stood) and no plain "Logout" (Rules 6, 13).
 */
exports.UserMenu = class UserMenu extends BasePage {
    constructor(page) {
        super(page);
        this.root = page.locator('[data-cy="app-user-nav"]');
        this.button = this.root.getByRole('button').first();
        this.logoutLink = this.root.getByRole('link', {name: 'Logout', exact: true});
        this.loggedInAsLine = this.root.getByText(LOGGED_IN_AS);
        // The initials badges on the button: one outside an impersonation,
        // two during one (the button holds no other block element).
        this.initials = this.button.locator('div');
        // The menu's own entries, under the language list when the site
        // has more than one language: "Edit Profile", then the way out.
        this.entries = this.root.locator('nav ul').last().getByRole('listitem');
    }

    /** "Logout as {username}" (the first of the two identical links). */
    logoutAsLink(username) {
        return this.root.getByRole('link', {name: `Logout as ${username}`}).first();
    }

    /** The second "Logout as {username}": the entry after "Edit Profile". */
    logoutAsEntry(username) {
        return this.entries.getByRole('link', {name: `Logout as ${username}`});
    }

    async open() {
        await this.button.click();
        await expect(this.root.getByRole('link', {name: 'Edit Profile'})).toBeVisible();
    }

    /**
     * Close the dropdown by toggling its button again (the component closes
     * on blur/toggle, not on Escape); open, it covers controls beneath it.
     */
    async close() {
        await this.button.click();
        await expect(this.root.getByRole('link', {name: 'Edit Profile'})).toHaveCount(0);
    }

    /** Open the menu, read the href behind "Logout", close it (Rule 15). */
    async captureLogoutHref() {
        await this.open();
        const href = await this.logoutLink.getAttribute('href');
        await this.close();
        expect(href, 'the href behind "Logout"').toBeTruthy();
        return /** @type {string} */ (href);
    }

    /** Press "Edit Profile" and wait for the profile's address. */
    async openProfile() {
        await this.open();
        await this.root.getByRole('link', {name: 'Edit Profile', exact: true}).click();
        await this.page.waitForURL(/\/user\/profile/, {waitUntil: 'commit', timeout: 15_000});
    }

    /** Press "Logout" and wait for the Login page (Rule 6). */
    async logout() {
        await this.open();
        await this.logoutLink.click();
        await this.page.waitForURL(/\/login/, {waitUntil: 'commit', timeout: 15_000});
    }

    /**
     * Press "Logout as {username}" and wait to land away from /login
     * (Rule 15): the link in the "You are currently logged in as" sentence,
     * or with `entry` the one after "Edit Profile".
     *
     * @param {string} username
     * @param {{entry?: boolean}} [options]
     */
    async logoutAs(username, {entry = false} = {}) {
        await this.open();
        await (entry ? this.logoutAsEntry(username) : this.logoutAsLink(username)).click();
        await this.page.waitForURL((url) => !url.pathname.includes('/login'), {
            waitUntil: 'commit',
            timeout: 30_000,
        });
    }

    /**
     * The menu carries no impersonation line and offers the plain "Logout"
     * (the positive control of the same read). Leaves the menu closed.
     */
    async expectOwnSession() {
        await this.open();
        await expect(this.logoutLink).toBeVisible();
        await expect(this.loggedInAsLine).toHaveCount(0);
        await this.close();
    }

    /**
     * The menu says "You are currently logged in as {username}", offers
     * "Logout as {username}" and no plain "Logout". Leaves the menu closed.
     */
    async expectImpersonating(username) {
        await expect(this.button).toContainText(username);
        await this.open();
        await expect(this.root.getByText(`${LOGGED_IN_AS} ${username}`)).toBeVisible();
        await expect(this.logoutAsLink(username)).toBeVisible();
        await expect(this.logoutLink).toHaveCount(0);
        await this.close();
    }

    /**
     * The menu's own entries, in order, read with the menu open (a full
     * match per entry). Leaves the menu closed.
     *
     * @param {string[]} labels e.g. ['Edit Profile', 'Logout']
     */
    async expectEntries(labels) {
        await this.open();
        await expect(this.entries).toHaveText(labels);
        await this.close();
    }

    /**
     * While impersonating, the menu shows "Logout as {username}" twice: in
     * the "You are currently logged in as" sentence, and as the entry after
     * "Edit Profile", where "Logout" stood; both are the same link
     * (Rule 13). Leaves the menu closed.
     */
    async expectLogoutAsTwice(username) {
        const name = `Logout as ${username}`;
        await this.open();
        await expect(this.entries).toHaveText(['Edit Profile', name]);
        await expect(this.root.getByRole('link', {name})).toHaveCount(2);
        const inSentence = this.loggedInAsLine.getByRole('link', {name});
        await expect(inSentence).toBeVisible();
        const address = await inSentence.getAttribute('href');
        expect(address, 'the address behind "Logout as"').toBeTruthy();
        await expect(this.logoutAsEntry(username)).toBeVisible();
        await expect(this.logoutAsEntry(username)).toHaveAttribute('href', /** @type {string} */ (address));
        await this.close();
    }

    /**
     * Outside an impersonation the top bar shows one initials badge, in the
     * menu's ordinary color. Returns that text color as the browser
     * computed it: the control the muted read is compared with.
     *
     * @param {string} initials e.g. 'AA'
     */
    async expectOwnInitials(initials) {
        await expect(this.initials).toHaveText([initials]);
        await expect(this.initials.first()).toHaveClass(/(^|\s)text-primary(\s|$)/);
        return this.initials.first().evaluate((el) => getComputedStyle(el).color);
    }

    /**
     * While impersonating, the top bar shows the impersonator's own
     * initials, muted, with the impersonated account's overlaid in a
     * warning color (Rule 13): two badges in that order; the first no
     * longer in the ordinary color (`ownColor`, read by
     * `expectOwnInitials` before the impersonation) but in the disabled
     * one; the second on the warning background, positioned over the
     * first.
     *
     * @param {{own: string, target: string, ownColor: string}} facts
     */
    async expectImpersonationInitials({own, target, ownColor}) {
        await expect(this.initials).toHaveText([own, target]);
        const base = this.initials.first();
        const overlay = this.initials.nth(1);
        await expect(base).toHaveClass(/(^|\s)text-disabled(\s|$)/);
        await expect(base).not.toHaveClass(/(^|\s)text-primary(\s|$)/);
        await expect(overlay).toHaveClass(/(^|\s)bg-negative(\s|$)/);
        await expect(overlay).toHaveCSS('position', 'absolute');
        const paint = (el) => {
            const style = getComputedStyle(el);
            const box = el.getBoundingClientRect();
            return {
                color: style.color,
                background: style.backgroundColor,
                left: box.left,
                right: box.right,
                top: box.top,
                bottom: box.bottom,
            };
        };
        const muted = await base.evaluate(paint);
        const warning = await overlay.evaluate(paint);
        expect(muted.color, "the impersonator's initials are no longer in the ordinary color").not.toBe(ownColor);
        expect(warning.background, "the overlaid badge's background differs from the muted badge's").not.toBe(
            muted.background
        );
        expect(
            warning.left < muted.right && warning.right > muted.left && warning.top < muted.bottom && warning.bottom > muted.top,
            'the second badge lies over the first'
        ).toBe(true);
    }
};

/** The Login As confirmation dialog (Rule 12): a page dialog of the app. */
exports.LoginAsDialog = class LoginAsDialog extends BasePage {
    constructor(page) {
        super(page);
        this.dialog = page.getByRole('dialog').filter({hasText: LOGIN_AS_CONFIRM});
        this.okButton = this.dialog.getByRole('button', {name: 'OK', exact: true});
        this.cancelButton = this.dialog.getByRole('button', {name: 'Cancel', exact: true});
    }

    async expectOpen() {
        await expect(this.dialog).toBeVisible();
        await expect(this.dialog.getByText(LOGIN_AS_CONFIRM)).toBeVisible();
        await expect(this.okButton).toBeVisible();
        await expect(this.cancelButton).toBeVisible();
    }

    async cancel() {
        await this.cancelButton.click();
        await expect(this.dialog).toHaveCount(0);
    }

    /**
     * Press OK and return the address the browser visited for it
     * (`…/login/signInAsUser/{id}`, a GET that 302s on, so the history never
     * holds it; the request is the only place to copy it from).
     */
    async ok() {
        const request = this.page.waitForRequest((req) => req.url().includes('/login/signInAsUser/'));
        await this.okButton.click();
        return (await request).url();
    }
};

/**
 * The Users & Roles "Current Users" table and its row menu (a headlessui
 * menu): the column headers, a row by its text, open a row's menu, read its
 * items, close it, or choose one.
 */
exports.UsersRolesTable = class UsersRolesTable extends BasePage {
    constructor(page) {
        super(page);
        this.pageHeading = page.getByRole('heading', {name: 'Users & Roles'});
        this.table = page.getByRole('table', {name: /Current Users \(/});
        this.columnHeaders = this.table.getByRole('columnheader');
        this.items = page.getByRole('menuitem');
    }

    /** A Current Users row carrying the given text (an email address is unique). */
    row(text) {
        return this.table.getByRole('row').filter({hasText: text});
    }

    menuItem(name) {
        return this.items.filter({hasText: name});
    }

    /** @param {import('@playwright/test').Locator} row */
    async openMenu(row) {
        await row.getByRole('button', {name: /^Options$|management.options|^More Actions$/i}).click();
        await expect(this.items.first()).toBeVisible();
    }

    async closeMenu() {
        // headlessui moves focus into the menu a frame after the button's
        // click and handles Escape only there; an Escape sent to the page
        // in that frame hits the button and is ignored (ci-triage, U01 S7,
        // 2026-09-13). Pressing it on the menu itself focuses it first.
        await this.items.first().locator('xpath=ancestor::*[@role="menu"][1]').press('Escape');
        await expect(this.items).toHaveCount(0);
    }

    /**
     * Open a row's menu and choose one item.
     *
     * @param {import('@playwright/test').Locator} row
     * @param {string} itemLabel
     */
    async rowAction(row, itemLabel) {
        await this.openMenu(row);
        await this.page.getByRole('menuitem', {name: itemLabel, exact: true}).click();
    }
};

/** "Forgot your password?" → the lost-password form (title "Reset Password"). */
exports.LostPasswordPage = class LostPasswordPage extends BasePage {
    constructor(page) {
        super(page);
        this.heading = page.getByRole('heading', {name: 'Reset Password'});
        this.instruction = page.getByText(
            'Enter your account email address below and an email will be sent with instructions on how to reset your password.'
        );
        this.form = page.locator('form#lostPasswordForm');
        this.emailInput = page.locator('input#email');
        this.emailBox = this.form.getByLabel("Registered user's email");
        this.submitButton = this.form.locator('button[type="submit"]');
        this.confirmation = page.getByText(
            'A confirmation has been sent to your email address if a matching account was found. Please follow the instructions in the email to reset your password.'
        );
        // Scoped to the message body: the site nav carries its own Login link.
        this.loginLink = page.getByRole('main').getByRole('link', {name: 'Login', exact: true});
        this.forgotLink = page.getByRole('link', {name: 'Forgot your password?'});
    }

    /** From the Login page, press "Forgot your password?" (Rule 7). */
    async openFromLogin() {
        await this.forgotLink.click();
        await expect(this.heading).toBeVisible();
        await expect(this.instruction).toBeVisible();
    }

    /**
     * The lost-password page is on screen: its address, heading and
     * instruction, and the form asking for "Registered user's email".
     */
    async expectForm() {
        await expect(this.page).toHaveURL(/\/login\/lostPassword/);
        await expect(this.heading).toBeVisible();
        await expect(this.instruction).toBeVisible();
        await expect(this.form).toBeVisible();
        await expect(this.emailBox).toBeVisible();
    }

    /** Type an address and submit; the generic answer with its Login link. */
    async request(email) {
        await this.emailInput.fill(email);
        await this.submitButton.click();
        await expect(this.confirmation).toBeVisible();
        await expect(this.loginLink).toBeVisible();
    }
};

/** The set-a-new-password form the emailed link opens (Rule 9). */
exports.ResetPasswordPage = class ResetPasswordPage extends PasswordFormPage {
    constructor(page) {
        super(page, {formId: 'updateResetPassword', button: 'Save', address: /\/login\/updateResetPassword/});
        this.heading = page.getByRole('heading', {name: 'Reset Password'});
        this.updated = page.getByText(
            'Password has been updated successfully. Please login with updated password.'
        );
        this.loginLink = page.getByRole('main').getByRole('link', {name: 'Login', exact: true});
        this.deadLink = page.getByText(
            'Sorry, the link you clicked on has expired or is not valid. Please try resetting your password again.'
        );
        this.deadLinkBack = page.getByRole('main').getByRole('link', {name: 'Reset Password', exact: true});
    }

    async expectForm() {
        await expect(this.heading).toBeVisible();
        await expect(this.passwordInput).toBeVisible();
    }

    /** Type the two entries and press "Save" (no wait for the answer). */
    async save(password, repeated = password) {
        await this.ready();
        await this.passwordInput.fill(password);
        await this.password2Input.fill(repeated);
        await this.submitButton.click();
    }

    /**
     * "Save" a password the site takes: the success sentence with its
     * "Login" link. The heading is not read here: a refusal before it
     * drops it (A11).
     */
    async setPassword(password) {
        await this.save(password);
        await expect(this.updated).toBeVisible();
        await expect(this.loginLink).toBeVisible();
    }

    /**
     * The form's browser tab: "Reset Password | {server name}" (Fields).
     *
     * @param {string} contextName the server's name
     */
    async expectTab(contextName) {
        await expect(this.page).toHaveTitle(`Reset Password | ${contextName}`);
    }

    async expectDeadLink() {
        await expect(this.deadLink).toBeVisible();
        await expect(this.deadLinkBack).toBeVisible();
        await expect(this.passwordInput).toHaveCount(0);
    }

    /** Press the refused link's "Reset Password" link (Rule 10). */
    async followDeadLinkBack() {
        await this.deadLinkBack.click();
    }
};

/**
 * The "Change Password" form a flagged account's sign-in diverts to
 * (Rule 11): "Login" prefilled, "Current password", "New password" and
 * "Repeat new password", then "OK".
 */
exports.ChangePasswordPage = class ChangePasswordPage extends PasswordFormPage {
    constructor(page) {
        super(page, {formId: 'loginChangePassword', button: 'OK', address: /\/login\/savePassword/});
        this.heading = page.getByRole('heading', {name: 'Change Password'});
        this.explanation = page.getByText('You must choose a new password before you can log in to this site.');
        this.usernameInput = this.form.locator('input[name="username"]');
        this.currentPasswordInput = this.form.locator('input[name="oldPassword"]');
    }

    /** The form took the place of a landing; the username arrives prefilled. */
    async expectForm(username) {
        await this.page.waitForURL(/\/login\/changePassword/, {waitUntil: 'commit', timeout: 15_000});
        await expect(this.heading).toBeVisible();
        await expect(this.explanation).toBeVisible();
        await expect(this.usernameInput).toHaveValue(username);
    }

    /**
     * The form's browser tab: "Change Password | {server name}" (Fields).
     *
     * @param {string} contextName the server's name
     */
    async expectTab(contextName) {
        await expect(this.page).toHaveTitle(`Change Password | ${contextName}`);
    }

    /** Type the current password and the two new entries, press "OK" (no wait for the landing). */
    async change(currentPassword, newPassword, repeated = newPassword) {
        await this.ready();
        await this.currentPasswordInput.fill(currentPassword);
        await this.passwordInput.fill(newPassword);
        await this.password2Input.fill(repeated);
        await this.submitButton.click();
    }
};

/**
 * The two answers a refused sign-in shows above the Login form (Rule 2):
 * the one generic sentence, and a disabled account's own sentence when no
 * reason was recorded. Each read waits for its sentence and takes the other
 * as the settled absence, so a refusal is always one of the two.
 */
exports.LoginRefusals = class LoginRefusals extends BasePage {
    constructor(page) {
        super(page);
        this.generic = page.getByText('Invalid username/email or password. Please try again.');
        this.disabled = page.getByText(
            'Your account has been disabled. Please contact the administrator for more information.'
        );
        this.form = page.locator('form#login');
    }

    /** The disabled sentence over the form, and not the generic one. */
    async expectDisabled() {
        await expect(this.disabled).toBeVisible();
        await expect(this.form).toBeVisible();
        await expect(this.generic).toHaveCount(0);
    }

    /** The generic sentence over the form, and not the disabled one. */
    async expectGeneric() {
        await expect(this.generic).toBeVisible();
        await expect(this.form).toBeVisible();
        await expect(this.disabled).toHaveCount(0);
    }
};

/**
 * The reader-facing header's user menu (`#navigationUser`, the theme's
 * `frontend/components/header.tpl`): the signed-in username as a top
 * item whose list holds "Logout". It is the menu the site home page and a
 * server's public pages show, where the back office's `app-user-nav` is
 * not rendered.
 */
exports.PublicUserMenu = class PublicUserMenu extends BasePage {
    constructor(page) {
        super(page);
        this.root = page.locator('#navigationUser');
        this.topItems = this.root.locator('> li > :is(a, button)');
        this.loggedInAsLine = page.getByText(LOGGED_IN_AS);
    }

    /** The username's top item (its count badge, if any, after it). */
    userItem(username) {
        return this.topItems.filter({hasText: new RegExp(`^\\s*${esc(username)}\\b`)});
    }

    /** The list under the username. */
    entries(username) {
        return this.userItem(username).locator('xpath=following-sibling::ul[1]').getByRole('link');
    }

    /** The header names this account and nobody else. */
    async expectOnlyUser(username) {
        await expect(this.topItems).toHaveText([new RegExp(`^\\s*${esc(username)}(\\s+\\d+)?\\s*$`)]);
    }

    /**
     * Press the username: its list opens. The theme's script makes the
     * item a toggle; a press before that follows the address.
     */
    async open(username) {
        const item = this.userItem(username);
        await expect(item).toHaveAttribute('data-toggle', 'dropdown');
        await item.click();
        await expect(this.entries(username).first()).toBeVisible();
    }

    /** Press the username, then "Logout" in its list, and wait for the Login page (Rule 6). */
    async logout(username) {
        await this.open(username);
        await this.entries(username).filter({hasText: /^\s*Logout\s*$/}).click();
        await this.page.waitForURL(/\/login/, {waitUntil: 'commit', timeout: 15_000});
    }

    /**
     * An impersonation on the public pages (Rule 13a): the header shows only
     * the impersonated username; the menu under it, opened here and left
     * open, reads "Dashboard", "View Profile" and "Logout as {username}",
     * with no "You are currently logged in as".
     */
    async openImpersonating(username) {
        await this.expectOnlyUser(username);
        await this.open(username);
        await expect(this.entries(username)).toHaveText([
            /^\s*Dashboard(\s+\d+)?\s*$/,
            /^\s*View Profile\s*$/,
            new RegExp(`^\\s*Logout as\\s+${esc(username)}\\s*$`),
        ]);
        await expect(this.loggedInAsLine).toHaveCount(0);
    }

    /** With the menu open, press "Logout as {username}" (Rule 15; the caller reads the landing). */
    async pressLogoutAs(username) {
        await this.entries(username).filter({hasText: /^\s*Logout as\s/}).click();
    }
};

/**
 * The older users list a Site Administrator opens from Administration ›
 * "Hosted Servers": the server's row, the arrow at its start, "Settings
 * wizard", the tab "Users" (Rule 11a). Rows are found by username.
 */
exports.WizardUsersList = class WizardUsersList extends BasePage {
    /** @param {import('@playwright/test').Page} page the administrator's page */
    constructor(page) {
        super(page);
        this.hosted = new HostedJournalsPage(page, {hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'});
        this.wizard = new HostedContextsPage(page, {hostedLabel: 'Hosted Servers'});
        /** @type {import('../../../../shared/playwright/pages/UsersManagementPages.js').UserGrid} */
        this.grid = new UserGrid(page, this.wizard.wizardGridPanel());
    }

    /** From Administration, all the way to a server's list. */
    async openFor(contextPath) {
        await this.hosted.gotoFromAdministration();
        const controls = await this.hosted.rowControls(contextPath);
        await controls.getByRole('link', {name: 'Settings wizard', exact: true}).click();
        await this.page.waitForURL(/\/admin\/wizard\/\d+/, {waitUntil: 'commit', timeout: 30_000});
        await this.wizard.openWizardTab('Users');
    }

    /** "Edit User" on a row, "Change Password" ticked, "OK": the window closes. */
    async requirePasswordChange(username) {
        await this.grid.chooseAction(username, 'Edit User');
        const win = new UserDetailsWindow(this.page, 'Edit User');
        await win.expectOpen();
        await expect(win.form.getByText('User must change password on next log in.')).toBeVisible();
        await win.mustChangePassword.check();
        await expect(win.mustChangePassword).toBeChecked();
        const saved = this.page.waitForResponse(
            (r) => r.request().method() === 'POST' && /update-user/.test(r.url()),
            {timeout: 30_000}
        );
        await win.pressOk();
        expect((await (await saved).json()).status, `"Edit User" of ${username} is saved`).toBe(true);
        await win.expectClosed();
    }

    /** "Login As" on a row: its dialog, for the caller to answer. */
    async loginAs(username) {
        await this.grid.chooseAction(username, 'Login As');
        const dialog = new exports.LoginAsDialog(this.page);
        await dialog.expectOpen();
        return dialog;
    }

    /**
     * "Merge User" on a row, "Merge into this User" on the other account's
     * and "OK": the first account is gone from the list, the second stays.
     */
    async mergeUser(username, intoUsername) {
        await this.grid.chooseAction(username, 'Merge User');
        // Headed "Merge User" from this list ("Merge user" from Users & Roles).
        const win = new MergeUserWindow(this.page, {title: 'Merge User'});
        await win.expectOpen();
        await win.grid.chooseAction(intoUsername, 'Merge into this User');
        await expect(win.confirmDialog).toContainText(
            `merge the account with the username "${username}" into the account with the username "${intoUsername}"`
        );
        expect((await win.confirm()).ok()).toBe(true);
        await this.wizard.reloadWizardTab('Users');
        await expect(this.grid.row(intoUsername)).toHaveCount(1);
        await expect(this.grid.row(username)).toHaveCount(0);
    }
};

/**
 * The two refusal pages of a hand-built `login/signInAsUser/{id}` address
 * (Rules 14, 17): the role gate's access-denied page, and the reach
 * refusal a Preprint Server Manager gets for an out-of-reach user.
 */
exports.LoginAsRefusalPage = class LoginAsRefusalPage extends BasePage {
    constructor(page) {
        super(page);
        this.accessDenied = page.getByText('The current role does not have access to this operation.');
        /** Administration typed under a server's address (Rule 16). */
        this.siteOnly = page.getByText('Access denied.', {exact: true});
        this.outOfReach = page.getByText(
            'Sorry, you do not have administrative rights over this user. This may be because:'
        );
        this.causes = [
            page.getByText('The user is a site administrator'),
            page.getByText('The user is active in servers you do not manage'),
            page.getByText('This task must be performed by a site administrator.'),
        ];
        this.usersListLink = page.getByRole('link', {name: 'All Enrolled Users'});
    }

    async gotoSignInAs(contextPath, userId) {
        await this.page.goto(this.contextUrl(contextPath, `/login/signInAsUser/${userId}`));
    }
};

/**
 * Login As from a "Current Users" row of Users & Roles, confirmed with OK
 * (U03 S11's given): the row's menu, "Login As", the dialog's OK, then the
 * impersonated user's own landing (an Author's My Submissions). Returns the
 * `login/signInAsUser/{id}` address the browser visited.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} row
 */
exports.loginAsFromUsersRow = async function loginAsFromUsersRow(page, row) {
    const usersTable = new exports.UsersRolesTable(page);
    const dialog = new exports.LoginAsDialog(page);
    await usersTable.rowAction(row, 'Login As');
    await dialog.expectOpen();
    const address = await dialog.ok();
    await page.waitForURL(/\/dashboard\//, {waitUntil: 'commit', timeout: 30_000});
    return address;
};

/**
 * A fresh, explicitly-anonymous context (never inherits cached storage
 * state; parallel lesson 8). Callers close it themselves.
 */
exports.anonContext = async function anonContext(browser, baseURL) {
    return browser.newContext({baseURL, storageState: {cookies: [], origins: []}});
};

/**
 * A fresh UI sign-in in its own context, on the site-level Login page or a
 * server's, for every flow that will end or migrate its session (sign-out,
 * impersonation, a reset), so the shared .auth cache is never poisoned.
 */
exports.freshLogin = async function freshLogin(
    browser,
    baseURL,
    username,
    {password = getPassword(username), contextPath = null} = {}
) {
    const context = await exports.anonContext(browser, baseURL);
    const page = await context.newPage();
    const loginPage = new LoginPage(page);
    if (contextPath) {
        await loginPage.gotoContext(contextPath);
    } else {
        await loginPage.goto();
    }
    await loginPage.signIn(username, password);
    return {context, page};
};

/**
 * "Close the browser and open it again": a new context seeded with only the
 * signed-in context's cookies that carry an expiry date (a session cookie
 * with `expires: -1` dies with the browser, as it would on a real restart).
 * Returns the context and the names of the cookies carried over.
 */
exports.restartedContext = async function restartedContext(browser, baseURL, signedInContext) {
    const persistent = (await signedInContext.cookies()).filter((cookie) => cookie.expires > 0);
    const context = await exports.anonContext(browser, baseURL);
    await context.addCookies(persistent);
    return {context, carried: persistent.map((cookie) => cookie.name)};
};

exports.LOGIN_AS_CONFIRM = LOGIN_AS_CONFIRM;
