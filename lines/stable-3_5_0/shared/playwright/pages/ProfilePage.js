// @ts-check
/**
 * @file lines/stable-3_5_0/shared/playwright/pages/ProfilePage.js
 *
 * The Profile page (`{context}/user/profile`, site level `index/user/profile`)
 * and its seven tabs: Identity, Contact, Roles, Public, Password,
 * Notifications and API Key. One shared surface in all three apps
 * (`lib/pkp/templates/user/*.tpl`, `PKP\controllers\tab\user\ProfileTabHandler`,
 * no app override), so the mechanics live here.
 * Feature spec: lines/stable-3_5_0/docs/specs/U03-user-profile.md.
 *
 * App neutrality (PRINCIPLES M2): nothing here gates on an app name and no
 * app-specific string is hard-coded. What differs per app is passed in by
 * the suite:
 * - the Roles tab's box names ("Reviewer" / "External Reviewer" / none) are
 *   arguments of `roleBox()` and `currentContextRoleLabels()`;
 * - the other-contexts fold's link text ("Register with other journals" /
 *   "… presses" / "… servers", and the "Hide …" twin) is judged by the suite
 *   from `otherContextsLink()`; the POM only knows the mechanism
 *   (`isOtherContextsOpen()` reads which of the two spans is shown, because a
 *   collapsed fold still reports its contents visible to `isVisible`).
 *
 * DOM facts the locators rely on (probed live 2026-09-03/04, all three apps,
 * `.reports/U03/pA`, `pB`, `pD`, `pE`, `pF`, `pG`, `pH`):
 * - the page is `layouts/backend.tpl`: `h1.app__pageHeading` "Profile",
 *   `#profileTabs` is a jQuery UI tab set whose links are
 *   `#profileTabs > ul > li > a[name="{anchor}"]` (anchors `identity`,
 *   `contact`, `roles`, `publicProfile`, `changePassword`,
 *   `notificationSettings`, `apiSettings`; the same names open a tab from
 *   the address, `…/user/profile/{anchor}`); the open panel is
 *   `#profileTabs .ui-tabs-panel:visible`;
 * - every tab is one legacy form (`form#identityForm`, `#contactForm`,
 *   `#rolesForm`, `#publicProfileForm`, `#changePasswordForm`,
 *   `#notificationSettingsForm`, `#apiProfileForm`) saved by an
 *   `AjaxFormHandler` POST to `…/profile-tab/save-{op}`; a success answers a
 *   content-less JSON and "Your changes have been saved."; a refusal
 *   re-renders the form in place;
 * - a message shows in one of two places (Rule 2a, 2b): the tab's in-place
 *   block (`#identityFormNotification`, …, `inTabNotice()`) or the page's
 *   `[role="status"].app__notifications` at the top right (`toast`). API Key
 *   always answers in the tab, Password's refusals too; Roles, Public,
 *   Notifications and a saved password always at the top right; Identity
 *   and Contact in the tab while its top is in the window, else at the top
 *   right. "Save" sits at the form's foot, so the window's height decides
 *   it: at `ORDINARY_WINDOW` (720 high) Identity answers in the tab and
 *   Contact at the top right, at `TALL_WINDOW` both in the tab. The in-tab
 *   one stays about 6 s, the other about 5 s;
 * - a refusal on Identity and Contact also takes the place of a label
 *   (`boxLabel()`), the asterisk of a required box kept;
 * - the multilingual name boxes carry no accessible label
 *   (`input[name="givenName[en]"]`-style names are the anchor); the API key
 *   box is `input[name="apiKey"]`; the homepage box `input[name="userUrl"]`;
 *   the interests box, on every app's Roles tab, is jQuery tag-it
 *   (`#interests ul.tagit li.tagit-new input`, chips `.tagit-label`), its
 *   suggestions looked up at `user/get-interests?term=` about 300 ms after
 *   the last key;
 * - a browser-side refusal puts `label.error` directly under the box and
 *   sends nothing;
 * - the Public tab's uploader is plupload: `#plupload input[type=file]`
 *   accepts `setInputFiles()`; a success reloads the whole page at
 *   `…/user/profile?uniq=…#publicProfile`; a refusal raises a browser
 *   `alert()` (register a dialog handler first) and writes the sentence
 *   into `#plupload .pkpUploaderError`;
 * - the Password tab's three boxes are `input[name="oldPassword"|"password"|
 *   "password2"]`; its refusal notice is the in-tab `.pkp_notification`
 *   headed "Errors occurred processing this form";
 * - leaving a tab whose form has unsaved changes raises the browser's own
 *   confirm (`TabHandler.tabsBeforeActivate`, `form.dataHasChanged`);
 *   `open()` answers it OK;
 * - the Notifications tab pairs `#{settingName}` (allow) with
 *   `#email{SettingName}` (email) and disables the second while the first is
 *   unticked; groups are `h4` elements inside the form.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('./BasePage.js');
const {waitForJQueryIdle} = require('../support/legacy.js');

/** Tab name → address anchor (also the `a[name]` of the tab link). */
const TAB_ANCHORS = {
    identity: 'identity',
    contact: 'contact',
    roles: 'roles',
    public: 'publicProfile',
    password: 'changePassword',
    notifications: 'notificationSettings',
    apiKey: 'apiSettings',
};

/** Tab name → its form id. */
const TAB_FORMS = {
    identity: 'identityForm',
    contact: 'contactForm',
    roles: 'rolesForm',
    public: 'publicProfileForm',
    password: 'changePasswordForm',
    notifications: 'notificationSettingsForm',
    apiKey: 'apiProfileForm',
};

/** Tab name → the in-place notification block's id (`inPlaceNotification.tpl`). */
const TAB_NOTICES = {
    identity: 'identityFormNotification',
    contact: 'contactFormNotification',
    roles: 'rolesFormNotification',
    public: 'publicProfileNotification',
    password: 'changePasswordFormNotification',
    notifications: 'notificationSettingsFormNotification',
    apiKey: 'apiProfileNotification',
};

/** Tab name → the tab's accessible name in the tab bar. */
const TAB_LABELS = {
    identity: 'Identity',
    contact: 'Contact',
    roles: 'Roles',
    public: 'Public',
    password: 'Password',
    notifications: 'Notifications',
    apiKey: 'API Key',
};

// A message fades after about five seconds, so "not there" is read within one:
// a longer retry would pass on a message that did show and went.
const AT_ONCE = {timeout: 1000};
/** The saved message, verbatim (`common.changesSaved`). */
const SAVED_MESSAGE = 'Your changes have been saved.';

/** The heading of a server refusal shown in the tab, verbatim (Rule 2b, 10a). */
const REFUSED_HEADING = 'Errors occurred processing this form';

/** The suites' own window: Identity answers a "Save" in the tab, Contact at the top right (Rule 2a). */
const ORDINARY_WINDOW = {width: 1280, height: 720};

/** A window the whole Contact tab fits in: its "Save" answers in the tab (Rule 2a). */
const TALL_WINDOW = {width: 1280, height: 2400};

/** The top-right user menu of the editorial layout (`TopNavActions.vue`). */
function userNav(page) {
    return page.locator('[data-cy="app-user-nav"]');
}

/** The user menu's toggle: the avatar button (its accessible name starts with the initials). */
function userNavButton(page) {
    return userNav(page).getByRole('button').first();
}

/** Open the user menu (a Dropdown that toggles on its button). */
async function openUserNav(page) {
    await userNavButton(page).click();
    await expect(userNav(page).getByRole('link', {name: 'Edit Profile', exact: true})).toBeVisible();
}

/**
 * Arm a wait for the answer to the request `matches` picks, one the caller's
 * next press sends, and resolve with its response. It fails with the
 * request's fate instead of a bare timeout, so the error context tells the
 * three reds apart: the request left and failed in the browser (fails at
 * once with the network error: the worker's `php -S` died serving it, read
 * the `server-crash` annotation; never retried), it left and got no answer
 * in 30 s, or nothing matching left at all (the press sent nothing). CI
 * pkp/ojs 36429431746, U03 S5 at the notice's "Cancel": a bare
 * "waitForResponse: Timeout 30000ms" 12 s into the app pass
 * (`.reports/flake-0930/u03s5/diagnosis.md`). The caller awaits the promise
 * after its click; an early failure is held for it, never unhandled.
 *
 * @param {import('@playwright/test').Page} page
 * @param {(request: import('@playwright/test').Request) => boolean} matches
 * @param {string} what how the error names the request
 * @returns {Promise<import('@playwright/test').Response>}
 */
function waitForAnswer(page, matches, what, timeout = 30_000) {
    const armedAt = Date.now();
    const sent = [];
    let onRequest;
    let onFailed;
    let onClose;
    let timer;
    const answered = new Promise((resolve, reject) => {
        onRequest = (request) => {
            if (matches(request)) {
                sent.push({url: request.url(), at: Date.now() - armedAt});
                request.response().then((response) => response && resolve(response), () => {});
            }
        };
        onFailed = (request) => {
            if (matches(request)) {
                const error = (request.failure() || {}).errorText || 'no answer';
                reject(
                    new Error(
                        `The ${what} ${request.url()} failed in the browser after ${Date.now() - armedAt} ms: ${error}. ` +
                            'The server sent no answer; when the worker server died serving it, the test carries a ' +
                            'server-crash annotation (php -S exit 139). Not retried.'
                    )
                );
            }
        };
        timer = setTimeout(() => {
            reject(
                new Error(
                    sent.length
                        ? `The ${what} was sent (${sent.map((s) => `${s.url} at +${s.at} ms`).join(', ')}) and not answered in ${timeout} ms.`
                        : `No ${what} was sent in ${timeout} ms after the wait was armed: the press sent nothing.`
                )
            );
        }, timeout);
        onClose = () => reject(new Error(`The page closed while waiting for the ${what}.`));
        page.on('request', onRequest);
        page.on('requestfailed', onFailed);
        page.on('close', onClose);
    });
    const out = answered.finally(() => {
        clearTimeout(timer);
        page.off('request', onRequest);
        page.off('requestfailed', onFailed);
        page.off('close', onClose);
    });
    out.catch(() => {});
    return out;
}

/** The browser's errors for a request its server dropped or refused (a `php -S` death, its restart gap). */
const DROPPED_ERRORS = /ERR_EMPTY_RESPONSE|ERR_CONNECTION_RESET|ERR_CONNECTION_CLOSED|ERR_CONNECTION_REFUSED/;

/**
 * Watch `page` for a request to the worker server that gets no answer (a
 * dropped or refused connection: the worker's `php -S` died serving it) or
 * a navigation to the browser's own error page, from now until `until()`'s
 * wait ends. `until(waiting)` resolves with the wait, or fails at once with
 * the request and its error instead of the wait's bare 30 s timeout. The
 * tab and page waits of this page object wait on a form that a dead
 * request never brings (CI 2026-09-30/10-01: OJS U03 S4 `open()`, OMP U03
 * S10 `expectOpen()`, each a 30 s timeout over an exit-139 death;
 * `.reports/flake-1002/segv/diagnosis.md`), the way `waitForAnswer()`
 * already fails a save. Aborted requests (a tab left mid-load) are not
 * drops.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} what how the error names the wait
 */
function failOnDroppedRequest(page, what) {
    let onFailed;
    let onNavigated;
    const failed = new Promise((resolve, reject) => {
        const fail = (detail) =>
            reject(
                new Error(
                    `${what}: ${detail}. The server sent no answer; when the worker server died serving it, the test ` +
                        'carries a server-crash annotation (php -S exit 139). Not retried.'
                )
            );
        onFailed = (request) => {
            const error = (request.failure() || {}).errorText || '';
            if (DROPPED_ERRORS.test(error) && /^https?:\/\/127\.0\.0\.1:/.test(request.url())) {
                fail(`${request.method()} ${request.url()} failed in the browser with ${error}`);
            }
        };
        onNavigated = (frame) => {
            if (frame === page.mainFrame() && frame.url().startsWith('chrome-error://')) {
                fail("the page went to the browser's own error page (its load got no answer)");
            }
        };
        page.on('requestfailed', onFailed);
        page.on('framenavigated', onNavigated);
        if (page.url().startsWith('chrome-error://')) {
            fail("the page is the browser's own error page (its load got no answer)");
        }
    });
    failed.catch(() => {});
    const dispose = () => {
        page.off('requestfailed', onFailed);
        page.off('framenavigated', onNavigated);
    };
    return {
        /** @template T @param {Promise<T>} waiting @returns {Promise<T>} */
        async until(waiting) {
            try {
                return await Promise.race([waiting, failed]);
            } finally {
                dispose();
            }
        },
        dispose,
    };
}

exports.SAVED_MESSAGE = SAVED_MESSAGE;
exports.REFUSED_HEADING = REFUSED_HEADING;
exports.ORDINARY_WINDOW = ORDINARY_WINDOW;
exports.TALL_WINDOW = TALL_WINDOW;
exports.userNav = userNav;
exports.openUserNav = openUserNav;

exports.ProfilePage = class ProfilePage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string|null} contextPath the journal/press/server path, or null for the site-level profile
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
        this.heading = page.getByRole('heading', {name: 'Profile', exact: true});
        this.tabs = page.locator('#profileTabs');
        /** The page's messages at the top right, outside the tab. */
        this.toast = page.locator('[role="status"].app__notifications');
        /** The context's name at the top left of the page, a link out of it (Rule 2e). */
        this.contextTitle = page.locator('a.app__contextTitle');
    }

    // ---------------------------------------------------------------------
    // Opening the page and its tabs (Rules 1–2)
    // ---------------------------------------------------------------------

    /** The page's address, optionally naming a tab (`…/user/profile/{anchor}`). */
    url(tab = null) {
        const suffix = tab ? `/${TAB_ANCHORS[tab]}` : '';
        return this.contextPath
            ? this.contextUrl(this.contextPath, `/user/profile${suffix}`)
            : this.siteUrl(`/user/profile${suffix}`);
    }

    /** Type the address and wait for that tab's form. */
    async goto(tab = 'identity') {
        // Armed before the load: the tab's own fetch follows it at once.
        const watch = failOnDroppedRequest(this.page, `The Profile page's ${tab} tab never loaded`);
        try {
            await this.page.goto(this.url(tab));
        } catch (error) {
            watch.dispose();
            throw error;
        }
        await this.expectOpen(tab, watch);
    }

    /**
     * The page is up with the named tab's form loaded. Fails at once when a
     * request of the page dies on the way (`failOnDroppedRequest`), from the
     * moment it is called (`goto()` arms it before the load).
     */
    async expectOpen(tab = 'identity', watch = failOnDroppedRequest(this.page, `The Profile page's ${tab} tab never loaded`)) {
        await watch.until(
            (async () => {
                await expect(this.heading).toBeVisible({timeout: 30_000});
                await expect(this.form(tab)).toBeVisible({timeout: 30_000});
            })()
        );
    }

    /** A tab's link in the tab bar. */
    tabLink(tab) {
        return this.tabs.locator(`> ul > li > a[name="${TAB_ANCHORS[tab]}"]`);
    }

    /**
     * Press a tab and wait for its form (each tab reloads its content when
     * opened). When the tab being left holds unsaved changes, the tab handler
     * first asks the browser's own confirm ("The data on this form has
     * changed. Do you wish to continue without saving?", `form.dataHasChanged`); pressing OK there is what a user
     * does to move on, so it is answered OK here. The one-shot handler is
     * removed again so it never answers a later dialog of the test's own.
     */
    async open(tab) {
        const proceed = (dialog) => dialog.accept();
        this.page.once('dialog', proceed);
        const watch = failOnDroppedRequest(this.page, `The Profile page's ${tab} tab never loaded`);
        try {
            await watch.until(
                (async () => {
                    await this.tabLink(tab).click();
                    await waitForJQueryIdle(this.page);
                    await expect(this.form(tab)).toBeVisible({timeout: 30_000});
                })()
            );
        } finally {
            this.page.off('dialog', proceed);
        }
    }

    /**
     * Press a tab while the open tab holds changes that were never sent, and
     * answer the browser's own question ("The data on this form has changed.
     * Do you wish to continue without saving?", Rule 2) yourself: `proceed:
     * false` presses Cancel and leaves the open tab as it is; `proceed: true`
     * presses OK and waits for the pressed tab's form. Returns the question
     * as the browser showed it. Fails when no question comes.
     */
    async openAnswering(tab, {proceed}) {
        // The question blocks the page until it is answered, and the click
        // does not return before then, so the answer is armed first.
        let message = null;
        const answered = this.page.waitForEvent('dialog', {timeout: 30_000}).then(async (dialog) => {
            message = dialog.message();
            if (proceed) {
                await dialog.accept();
            } else {
                await dialog.dismiss();
            }
        });
        await this.tabLink(tab).click();
        await answered;
        if (proceed) {
            // Armed after the answer: the tab's fetch leaves on the OK.
            await failOnDroppedRequest(this.page, `The Profile page's ${tab} tab never loaded`).until(
                (async () => {
                    await waitForJQueryIdle(this.page);
                    await expect(this.form(tab)).toBeVisible({timeout: 30_000});
                })()
            );
        }
        return message;
    }

    /** The context's name in the top bar, a link to its homepage. */
    contextNameLink() {
        return this.page.locator('a.app__contextTitle').first();
    }

    /**
     * Press the context's name in the top bar while the open tab holds an
     * unsent change, choose to leave in the browser's own leave-page question
     * (Rule 2e), and wait for the page to be left. Returns the question's
     * type (`beforeunload`; the browser words it itself, so Playwright gets
     * no message). Fails when no question comes. A test that answers every
     * dialog with a handler of its own does not call this.
     */
    async leaveByContextName() {
        let type = null;
        const answered = this.page.waitForEvent('dialog', {timeout: 30_000}).then(async (dialog) => {
            type = dialog.type();
            await dialog.accept();
        });
        await this.contextNameLink().click();
        await answered;
        await this.page.waitForURL((url) => !/\/user\/profile/.test(url.pathname), {timeout: 30_000});
        return type;
    }

    /** The currently visible tab panel. */
    panel() {
        return this.tabs.locator('.ui-tabs-panel:visible');
    }

    /** A tab's form (present only while that tab is loaded). */
    form(tab) {
        return this.page.locator(`form#${TAB_FORMS[tab]}`);
    }

    /** The visible panel's "Save" button. */
    saveButton() {
        return this.panel().getByRole('button', {name: 'Save', exact: true});
    }

    /**
     * Press "Save" on the visible tab and wait for the write (the
     * `…/profile-tab/save-…` POST) and for jQuery to settle. The caller then
     * asserts the feedback it expects (toast, in-tab block or refusal).
     */
    async save() {
        // The message of an earlier save stays about five seconds: it is gone
        // before the next press, so what is read after it is this save's.
        await expect(this.toast).not.toContainText(SAVED_MESSAGE);
        const saved = this.waitForSave();
        await this.saveButton().click();
        await saved;
        await waitForJQueryIdle(this.page);
    }

    /**
     * Press "Save" again at once, while the message of the save before still
     * stands at the top right (U05 S3: the second message stacks under the
     * first, which `save()` waits out).
     */
    async saveAgainAtOnce() {
        await expect(this.toast).toContainText(SAVED_MESSAGE);
        const saved = this.waitForSave();
        await this.saveButton().click();
        await saved;
        await waitForJQueryIdle(this.page);
    }

    /** Arm a wait for the tab's save POST (any tab); see `waitForAnswer()`. */
    waitForSave() {
        return waitForAnswer(
            this.page,
            (request) => request.method() === 'POST' && /\/profile-tab\/save-/.test(request.url()),
            'profile save POST'
        );
    }

    /** The in-place notification block of a tab (`#identityFormNotification` etc.). */
    inTabNotice(tab) {
        return this.form(tab).locator(`#${TAB_NOTICES[tab]}`);
    }

    /**
     * "Your changes have been saved." inside the tab, and not at the top
     * right (Rule 2a). The first read finds the message, which bounds the
     * second.
     */
    async expectSavedInTab(tab) {
        await expect(this.inTabNotice(tab)).toContainText(SAVED_MESSAGE);
        await expect(this.toast).not.toContainText(SAVED_MESSAGE, AT_ONCE);
    }

    /** "Your changes have been saved." at the top right, and not inside the tab (Rule 2a). */
    async expectSavedAtTopRight(tab) {
        await expect(this.toast).toContainText(SAVED_MESSAGE);
        await expect(this.inTabNotice(tab)).not.toContainText(SAVED_MESSAGE, AT_ONCE);
    }

    /**
     * A server's refusal inside the tab: the heading "Errors occurred
     * processing this form" and the sentence, nothing at the top right
     * (Rule 2b).
     */
    async expectRefusedInTab(tab, sentence) {
        await expect(this.inTabNotice(tab)).toContainText(REFUSED_HEADING);
        await expect(this.inTabNotice(tab)).toContainText(sentence);
        await expect(this.toast).not.toContainText(sentence, AT_ONCE);
    }

    /** A server's refusal at the top right, and not inside the tab (Rule 2b). */
    async expectRefusedAtTopRight(tab, sentence) {
        await expect(this.toast).toContainText(sentence);
        await expect(this.inTabNotice(tab)).not.toContainText(sentence, AT_ONCE);
    }

    /**
     * The label of a box on Identity or Contact, by the box's name without
     * its language (`givenName`, `familyName`, `email`, …): the box's own
     * words, or the refusal that stands in their place (Rule 2b). The
     * labels of the pop-up panel's boxes are not matched.
     */
    boxLabel(tab, field) {
        return this.form(tab).locator(`label.sub_label[for^="${field}-"]`);
    }

    /** The tab bar's entry for a tab (role `tab`, named by its label). */
    tabEntry(tab) {
        return this.tabs.getByRole('tab', {name: TAB_LABELS[tab], exact: true});
    }

    /** The named tab is the selected one. */
    async expectSelectedTab(tab) {
        await expect(this.tabEntry(tab)).toHaveAttribute('aria-selected', 'true');
    }

    /** A browser-side refusal under a box: `label.error` carrying the sentence. */
    fieldError(text) {
        return this.panel().locator('label.error', {hasText: text});
    }

    /** The closing sentence's link on the visible tab (Rule 14). */
    privacyLink() {
        return this.panel().getByRole('link', {name: 'privacy statement'});
    }

    /** The closing sentence on the visible tab. */
    privacySentence() {
        return this.panel().getByText('Your data is stored in accordance with our');
    }

    // ---------------------------------------------------------------------
    // Multilingual fields (Fields & validation, the multilingual fields)
    // ---------------------------------------------------------------------

    /**
     * The small pop-up panel of a multilingual field on a tab, holding the
     * other form languages' boxes (`form/textInput.tpl`, `textarea.tpl`:
     * `#{field}-localization-popover-container… .localization_popover`).
     * Hidden until the first box is focused; absent altogether when the
     * journal has one form language. Its label names the language:
     * "(French)" on a text box, "French" on a rich-text one (probed
     * 2026-10-16, `.reports/U03/screen-notes.md`).
     *
     * @param {keyof typeof TAB_FORMS} tab
     * @param {string} field the box's name without the locale (`givenName`, `affiliation`, `biography`)
     */
    localePopover(tab, field) {
        return this.form(tab).locator(`[id^="${field}-localization-popover-container"] .localization_popover`);
    }

    /** Every multilingual pop-up panel on a tab (none on a one-form-language journal). */
    localePopovers(tab) {
        return this.form(tab).locator('.localization_popover');
    }

    /** A field's box for one language inside its pop-up panel. */
    localePopoverBox(tab, field, locale) {
        return this.localePopover(tab, field).locator(`[name="${field}[${locale}]"]`);
    }

    /** The pop-up panel's language label ("(French)", or "French" on a rich-text box). */
    localePopoverLabel(tab, field) {
        return this.localePopover(tab, field).locator('label');
    }

    // ---------------------------------------------------------------------
    // Identity (Rules 4–5)
    // ---------------------------------------------------------------------

    /** The username, shown as plain text. */
    usernameText() {
        return this.form('identity').locator('#userNameInfo');
    }

    givenName(locale = 'en') {
        return this.form('identity').locator(`input[name="givenName[${locale}]"]`);
    }

    familyName(locale = 'en') {
        return this.form('identity').locator(`input[name="familyName[${locale}]"]`);
    }

    preferredPublicName(locale = 'en') {
        return this.form('identity').locator(`input[name="preferredPublicName[${locale}]"]`);
    }

    avatarInitials() {
        return this.form('identity').locator('input[name="preferredAvatarInitials"]');
    }

    // ---------------------------------------------------------------------
    // Contact (Rules 6–7)
    // ---------------------------------------------------------------------

    email() {
        return this.form('contact').locator('input[name="email"]');
    }

    /** The Email box's label (it carries the server's refusal text, Rule 2b). */
    emailLabel() {
        return this.boxLabel('contact', 'email');
    }

    phone() {
        return this.form('contact').getByLabel('Phone');
    }

    affiliation(locale = 'en') {
        return this.form('contact').locator(`input[name="affiliation[${locale}]"]`);
    }

    country() {
        return this.form('contact').locator('select[name="country"]');
    }

    /** The "Working Languages" boxes, one per site language (Rule 7). */
    workingLanguageBoxes() {
        return this.form('contact').locator('input[name="locales[]"]');
    }

    /** One "Working Languages" box by its locale key (`en`, `fr_CA`). */
    workingLanguageBox(locale) {
        return this.form('contact').locator(`input[name="locales[]"][value="${locale}"]`);
    }

    /** The pending-change notice (Rule 6a), with its "Cancel" button. */
    pendingEmailNotice() {
        return this.form('contact').getByText('You have requested a change of your email to');
    }

    cancelPendingEmailButton() {
        return this.form('contact').locator('button[name="action"][value="cancelPendingEmail"]');
    }

    /** Press the notice's "Cancel" (it posts the same save op) and wait for the tab (Rule 6e). */
    async cancelPendingEmail() {
        const saved = this.waitForSave();
        await this.cancelPendingEmailButton().click();
        await saved;
        await waitForJQueryIdle(this.page);
    }

    // ---------------------------------------------------------------------
    // Roles (Rule 8)
    // ---------------------------------------------------------------------

    /**
     * The first section of the Roles tab: the boxes of the context the page
     * was opened in (journal-level profile only; the site-level page lists
     * every context by name instead — `contextSection()`).
     */
    currentContextSection() {
        return this.form('roles').locator('#userGroups .section').first();
    }

    /** The labels of the current context's boxes, in order. */
    async currentContextRoleLabels() {
        const labels = await this.currentContextSection()
            .locator('ul.checkbox_and_radiobutton > li')
            .allInnerTexts();
        return labels.map((label) => label.trim());
    }

    /** A role box of the current context, by its label. */
    roleBox(name) {
        return this.currentContextSection().getByRole('checkbox', {name, exact: true});
    }

    /** Every role box of the current context (none on one closed to registrations, Rule 8a). */
    roleBoxes() {
        return this.currentContextSection().getByRole('checkbox');
    }

    /** The heading "Roles" over the boxes. */
    rolesHeading() {
        return this.form('roles').locator('#userGroups > legend').filter({hasText: /^\s*Roles\s*$/});
    }

    /**
     * A named context's box list (the other-contexts fold, or the site-level
     * list): the `ul.checkbox_and_radiobutton` whose own label is the
     * context's name (the `.section` around it nests inside the fold's
     * section, so the list, never the section, is the anchor).
     */
    contextSection(contextName) {
        return this.form('roles').locator('ul.checkbox_and_radiobutton').filter({
            has: this.page.locator('label', {hasText: contextName}),
        });
    }

    /** A role box under a named context's section (the fold, or the site-level list). */
    contextRoleBox(contextName, name) {
        return this.contextSection(contextName).getByRole('checkbox', {name, exact: true});
    }

    /** The fold's toggle link ("Register with other …" / "Hide other …"). */
    otherContextsLink() {
        return this.form('roles').locator('#userGroupExtras a.toggleExtras');
    }

    /** Press the fold's link (open it, or close it again). */
    async toggleOtherContexts() {
        await this.otherContextsLink().click();
    }

    /**
     * Whether the fold is open. A collapsed fold still reports its contents
     * visible to `isVisible`, so the state is read from which of the link's
     * two spans is shown (`toggleExtras-active` = open).
     */
    async isOtherContextsOpen() {
        return this.otherContextsLink().locator('.toggleExtras-active').isVisible();
    }

    /** The visible text of the fold's link (its inactive or active span). */
    otherContextsLinkText() {
        return this.otherContextsLink().locator(
            '.toggleExtras-inactive:visible, .toggleExtras-active:visible'
        );
    }

    /** The "Reviewing interests" typing box. */
    interestsInput() {
        return this.form('roles').locator('#interests ul.tagit li.tagit-new input');
    }

    /** The saved interest chips, in order. */
    interestChips() {
        return this.form('roles').locator('#interests ul.tagit .tagit-label');
    }

    /**
     * The words offered while typing an interest (the jQuery UI autocomplete
     * menu tag-it opens under the box; Rule 8d).
     */
    interestSuggestions() {
        return this.page.locator('ul.tagit-autocomplete .ui-menu-item-wrapper');
    }

    /**
     * Type into the interests box after what it holds, without ending the
     * word, and wait for the answer to the lookup of all the box then holds
     * (sent about 300 ms after the last key), which is what a "nothing is
     * suggested" is read from. Returns the words the site answered with
     * (Rule 8d).
     *
     * @param {string} text
     * @returns {Promise<string[]>}
     */
    async typeInterest(text) {
        const input = this.interestsInput();
        await input.click();
        const word = (await input.inputValue()) + text;
        const answered = waitForAnswer(
            this.page,
            (request) =>
                /\/get-?interests/i.test(request.url()) && new URL(request.url()).searchParams.get('term') === word,
            `lookup of the interest "${word}"`
        );
        await input.pressSequentially(text);
        const response = await answered;
        const {content} = await response.json();
        return Object.values(content || {});
    }

    /**
     * Type an interest and leave it unended, with nothing suggested for it:
     * the lookup of the whole word is answered and no suggestion stands, so a
     * "Save" pressed next takes the word (Rule 8d; A33 is the suggested
     * case). Give a word with a random ending, short enough to leave room on
     * its line (A32).
     */
    async typeInterestUnsuggested(text) {
        const looked = this.page.waitForResponse(
            (response) => /\/vocabs\/interests/.test(response.url()) && new URL(response.url()).searchParams.get('term') === text,
            {timeout: 30_000}
        );
        await this.typeInterest(text);
        await looked;
        await waitForJQueryIdle(this.page);
        await expect(this.interestSuggestions().filter({visible: true})).toHaveCount(0);
        await expect(this.interestsInput()).toHaveValue(text);
    }

    /**
     * Type one interest and end it with Enter or a comma (both add a chip).
     *
     * @param {string} text
     * @param {{terminator?: 'Enter'|','}} [options]
     */
    async addInterest(text, {terminator = 'Enter'} = {}) {
        const input = this.interestsInput();
        await input.click();
        await input.pressSequentially(text);
        if (terminator === 'Enter') {
            await input.press('Enter');
        } else {
            await input.pressSequentially(',');
        }
        await expect(this.interestChips().filter({hasText: text})).toHaveCount(1);
    }

    // ---------------------------------------------------------------------
    // Public (Rule 9)
    // ---------------------------------------------------------------------

    /** The uploader's hidden file input. */
    imageFileInput() {
        return this.form('public').locator('#plupload input[type="file"]');
    }

    /** The picture under "Profile Image" (absent without one). */
    profileImage() {
        return this.form('public').getByRole('img', {name: 'Profile Image', exact: true});
    }

    /** The picture's own size, in pixels, once it has loaded (Rule 9a). */
    async expectProfileImageSize({width, height}) {
        await expect
            .poll(
                () =>
                    this.profileImage().evaluate((img) => ({
                        width: /** @type {HTMLImageElement} */ (img).naturalWidth,
                        height: /** @type {HTMLImageElement} */ (img).naturalHeight,
                    })),
                {message: 'the size of the picture under "Profile Image"', timeout: 30_000}
            )
            .toEqual({width, height});
    }

    /** The uploader's error line (a refused file's sentence). */
    uploaderError() {
        return this.form('public').locator('#plupload .pkpUploaderError');
    }

    /** The stored picture under "Profile Image" (absent without one). */
    profileImage() {
        return this.form('public').getByRole('img', {name: 'Profile Image', exact: true});
    }

    /** The stored picture has loaded and is `width` × `height` pixels itself (Rule 9a). */
    async expectProfileImageSize(width, height) {
        await expect(this.profileImage()).toBeVisible();
        await expect
            .poll(
                () => this.profileImage().evaluate((img) => (img.complete ? [img.naturalWidth, img.naturalHeight] : null)),
                {message: "the stored profile image's own size", timeout: 30_000}
            )
            .toEqual([width, height]);
    }

    /** The "Delete" button under an existing image (absent without one). */
    deleteImageButton() {
        return this.form('public').getByRole('button', {name: 'Delete', exact: true});
    }

    /**
     * Choose an image file. A success reloads the whole page on the Public
     * tab (`?uniq=…#publicProfile`); this waits for that reload and the tab.
     * Register a dialog handler before calling this: a refused file raises a
     * browser alert, and with "Homepage URL" typed and not saved the reload
     * asks the browser's leave-page question first (a `beforeunload` dialog;
     * accepted, the page reloads).
     */
    async uploadImage(filePath) {
        // The success path is a JavaScript redirect to `?uniq=…#publicProfile`:
        // a full page load, awaited as such (the current address may already
        // carry the anchor, so a URL wait would resolve too early).
        const uploaded = waitForAnswer(this.page, (request) => /upload-profile-image/.test(request.url()), 'profile image upload');
        const reloaded = this.page.waitForEvent('load', {timeout: 30_000});
        await this.leaveTheBox();
        await this.imageFileInput().setInputFiles(filePath);
        await uploaded;
        await reloaded;
        await this.expectOpen('public');
    }

    /**
     * Take the cursor out of the box it is in, as a press on "Upload File"
     * does and `setInputFiles()` does not: the form counts a typed homepage
     * as unsent only once its box is left.
     */
    async leaveTheBox() {
        await this.page.evaluate(() => {
            if (document.activeElement instanceof HTMLElement) {
                document.activeElement.blur();
            }
        });
    }

    /**
     * Choose a file and wait for nothing: the refusal paths (Rule 9a), where
     * the caller reads `uploaderError()`, the browser alert it registered a
     * handler for, and the absence of a reload.
     */
    async chooseImageFile(filePath) {
        await this.imageFileInput().setInputFiles(filePath);
    }

    /** Press "Delete" under the image; the page reloads on the Public tab. */
    async deleteImage() {
        const deleted = waitForAnswer(this.page, (request) => /delete-profile-image/.test(request.url()), 'profile image delete');
        const reloaded = this.page.waitForEvent('load', {timeout: 30_000});
        await this.deleteImageButton().click();
        await deleted;
        await reloaded;
        await this.expectOpen('public');
    }

    /**
     * The bio statement's rich-text editor body (one per form language).
     * With two form languages the editors' frames are
     * `biography-{locale}-{uniq}_ifr`, the primary language's first; with one
     * there is a single `biography-{uniq}_ifr` naming no language. So `en`
     * (the fleets' primary language) takes the first bio frame, which is
     * either, and another locale its own frame alone.
     */
    bioEditorBody(locale = 'en') {
        const own = `iframe[id^="biography-${locale}-"]`;
        const frame =
            locale === 'en'
                ? this.form('public').locator(`${own}, iframe[id^="biography"]`).first()
                : this.form('public').locator(own);
        return frame.contentFrame().locator('body');
    }

    /** Wait for the bio editor to be ready before typing into it. */
    async expectBioEditorReady() {
        await expect(this.form('public').locator('iframe[id^="biography"]').first()).toBeVisible({
            timeout: 30_000,
        });
        await this.page.waitForFunction(
            () => {
                const editors = (window.tinymce && window.tinymce.get()) || [];
                return editors.some((editor) => /^biography/.test(editor.id) && editor.initialized);
            },
            undefined,
            {timeout: 30_000}
        );
    }

    /** Click into the bio statement's editor (a multilingual box: its pop-up panel opens). */
    async focusBio(locale = 'en') {
        await this.expectBioEditorReady();
        await this.bioEditorBody(locale).click();
    }

    homepage() {
        return this.form('public').locator('input[name="userUrl"]');
    }

    /**
     * The browser-side refusal line under "Homepage URL" (`label.error` for
     * the box). It stays in the page once raised, emptied and hidden when a
     * keystroke makes the address valid (jQuery validate on keyup; a
     * Playwright `fill()` sends no keystroke), so read it with `toBeHidden()`.
     */
    homepageError() {
        return this.form('public').locator('label.error[for^="userUrl-"]');
    }

    /** Type a homepage the way a user does, key by key, after emptying the box. */
    async typeHomepage(address) {
        await this.homepage().fill('');
        await this.homepage().pressSequentially(address);
    }

    // ---------------------------------------------------------------------
    // Password (Rule 10)
    // ---------------------------------------------------------------------

    currentPassword() {
        return this.form('password').locator('input[name="oldPassword"]');
    }

    newPassword() {
        return this.form('password').locator('input[name="password"]');
    }

    repeatPassword() {
        return this.form('password').locator('input[name="password2"]');
    }

    /** The in-tab refusal notice headed "Errors occurred processing this form"; it fades about 6 s after it came. */
    passwordErrorNotice() {
        return this.form('password').locator('.pkp_notification', {
            hasText: REFUSED_HEADING,
        });
    }

    /** The sentence shown under "New password" in place of its hint. */
    newPasswordSubLabel() {
        return this.form('password').locator('label[for^="password-"], label.sub_label[for^="password"]').first();
    }

    /**
     * The browser-side refusal line under one of the three boxes
     * (`label.error` for `oldPassword-…`, `password-…` or `password2-…`),
     * e.g. "This field is required." after a "Save" with the boxes empty.
     *
     * @param {'current'|'new'|'repeat'} box
     */
    passwordBoxError(box) {
        const name = {current: 'oldPassword', new: 'password', repeat: 'password2'}[box];
        return this.form('password').locator(`label.error[for^="${name}-"]`);
    }

    /** Fill the three boxes ('' empties one; spaces around a password are kept as typed). */
    async fillPasswords({current, next, repeat = next}) {
        await this.currentPassword().fill(current);
        await this.newPassword().fill(next);
        await this.repeatPassword().fill(repeat);
    }

    // ---------------------------------------------------------------------
    // Notifications (Rule 11)
    // ---------------------------------------------------------------------

    /** The tab's opening sentence (`notification.settingsDescription`). */
    notificationsIntro() {
        return this.form('notifications').locator('p').first();
    }

    /** The tab's group headings, in order. */
    notificationGroups() {
        return this.form('notifications').locator('h4');
    }

    /**
     * The tab as data: `[{group, rows: [sentence, …]}, …]` in screen order
     * (the `h4` headings and the `.section` rows are siblings inside
     * `#notificationSettings`, so the grouping is read from the DOM order).
     */
    async notificationTable() {
        return this.form('notifications').evaluate((form) => {
            const groups = [];
            for (const node of form.querySelectorAll('#notificationSettings > h4, #notificationSettings > .section')) {
                if (node.tagName === 'H4') {
                    groups.push({group: node.textContent.trim(), rows: []});
                    continue;
                }
                const label = node.querySelector('ul.checkbox_and_radiobutton > label');
                if (label && groups.length) {
                    groups[groups.length - 1].rows.push(label.textContent.trim());
                }
            }
            return groups;
        });
    }

    /** Every row's sentence, in screen order, groups flattened. */
    async notificationSentences() {
        const table = await this.notificationTable();
        return table.flatMap((entry) => entry.rows);
    }

    /** All "Enable these types of notifications." boxes. */
    allowBoxes() {
        return this.form('notifications').getByRole('checkbox', {
            name: 'Enable these types of notifications.',
            exact: true,
        });
    }

    /** All "Do not send me an email for these types of notifications." boxes. */
    emailBoxes() {
        return this.form('notifications').getByRole('checkbox', {
            name: 'Do not send me an email for these types of notifications.',
            exact: true,
        });
    }

    /** One row's pair, by its setting name (e.g. `notificationNewAnnouncement`). */
    notificationPair(settingName) {
        const emailName = `email${settingName.charAt(0).toUpperCase()}${settingName.slice(1)}`;
        return {
            allow: this.form('notifications').locator(`input#${settingName}`),
            email: this.form('notifications').locator(`input#${emailName}`),
        };
    }

    // ---------------------------------------------------------------------
    // API Key (Rule 12)
    // ---------------------------------------------------------------------

    apiKeyBox() {
        return this.form('apiKey').locator('input[name="apiKey"]');
    }

    createApiKeyButton() {
        return this.form('apiKey').getByRole('button', {name: 'Create API Key', exact: true});
    }

    deleteApiKeyButton() {
        return this.form('apiKey').getByRole('button', {name: 'Delete', exact: true});
    }

    /** The note under the button (generate warning or remove warning). */
    apiKeyNote() {
        return this.form('apiKey').locator('p').first();
    }

    /** Press "Create API Key" (no confirmation) and wait for the tab to re-render. */
    async createApiKey() {
        const saved = this.waitForSave();
        await this.createApiKeyButton().click();
        await saved;
        await waitForJQueryIdle(this.page);
    }

    /**
     * Press "Delete". It raises the browser's own `confirm()`: with
     * `confirm: true` OK is pressed and the re-render awaited; with
     * `confirm: false` Cancel is pressed, nothing is sent and nothing is
     * awaited (the caller pairs that with its own positive control).
     */
    async deleteApiKey({confirm = true} = {}) {
        const answered = this.page.waitForEvent('dialog', {timeout: 30_000}).then((dialog) =>
            confirm ? dialog.accept() : dialog.dismiss()
        );
        if (!confirm) {
            await this.deleteApiKeyButton().click();
            await answered;
            return;
        }
        const saved = this.waitForSave();
        await this.deleteApiKeyButton().click();
        await answered;
        await saved;
        await waitForJQueryIdle(this.page);
    }
};
