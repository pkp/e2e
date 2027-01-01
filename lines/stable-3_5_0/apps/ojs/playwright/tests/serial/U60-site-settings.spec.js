// @ts-check
/**
 * @file playwright/tests/serial/U60-site-settings.spec.js
 *
 * Site settings — OJS suite: scenarios 1–11 (1–9 common, 10 {OJS OMP},
 * 11 {OJS OPS}).
 * Spec: lines/stable-3_5_0/docs/specs/U60-site-settings.md
 *
 * Serial project, alone (PRINCIPLES A7, A9): every scenario reads or
 * changes the site's settings, one record every worker, fleet page and
 * scratch journal shares (scenarios.md "`POST site`"), so each test carries
 * `@solo` and runs by itself in the `ojs-solo` project after the serial one
 * (harness.md "Project chain"). Each test puts back every site value it
 * changed in a `finally`, even when it fails midway: the Site Name through
 * `pkpApi.setSite({title: ''})` (the install state, which no screen returns
 * to), everything else through the site's own save sent from the Site
 * Administrator's page (`putSite`, spec footnote s). Scenario 7's ticked
 * journal stays ticked until the fleet is reset (footnote s).
 *
 * Not asserted here, by register ID: A3, A4, A5, A7, A8, A10, A11, A12,
 * A13, A15, A16, A18, A19, OPS1. Passed by, with the scenario that meets
 * them: A1 (S2), A6 (S11, which reads the pages' link to the removed sheet,
 * never the file), A9 (S8, whose visitor opens the site only after the
 * save), A17 (S3, which ends the redirect with the blank first choice).
 *
 * Seeding (footnote s): scratch journals from `POST scenarios/context`
 * with throwaway `users[]` (the username twice as password unless given,
 * `<username>@mail.test`); a scratch journal beside `publicknowledge` is
 * what makes the site's address open the site's home page. The Site
 * Administrator is `admin`. Every signed-in actor is opened through
 * `asUser`; a signed-out visitor is a browser context with an empty
 * storage state (patterns.md "Fixture selection", parallel lesson 8).
 * Scenario 4 makes the account Milo Bekele on "Add User", under a username
 * and an address of its own per run (footnote s). Scenarios 5 and 6 count
 * and read mail in Mailpit, scoped by the throwaway account's address
 * (PRINCIPLES A8).
 */
const zlib = require('zlib');
const {test: base, expect} = require('../../support/fixtures.js');
const {LoginPage} = require('../../../../../shared/playwright/pages/LoginPage.js');
const {ProfilePage, SAVED_MESSAGE} = require('../../../../../shared/playwright/pages/ProfilePage.js');
const {SettingsPages, ACCESS_DENIED} = require('../../../../../shared/playwright/pages/ContextIdentityPages.js');
const {PublicLook} = require('../../../../../shared/playwright/pages/AppearancePages.js');
const {
    SiteSettingsPage,
    SitePublicPage,
    SITE_INSTALL,
    putSite,
} = require('../../../../../shared/playwright/pages/SiteSettingsPages.js');
const {LanguageBlock} = require('../../../../../shared/playwright/pages/LanguagesPages.js');
const {HostedJournalsPage} = require('../../../../../shared/playwright/pages/HostedJournalsPages.js');
const {HostedContextsPage, UserDetailsWindow} = require('../../../../../shared/playwright/pages/UsersManagementPages.js');
const {ChangePasswordPage, LostPasswordPage} = require('../../pages/LoginSessionsPages.js');
const {WorkflowPage, openAddReviewerModal, searchReviewerList, closeSideWindow} = require('../../pages/ReviewStagePages.js');

const T = 30_000;

// ---- the OJS words and the install values -------------------------------------------
const APP_NAME = 'Open Journal Systems';
const REDIRECT_LABEL = 'Journal redirect';
const REDIRECT_DESCRIPTION =
    'Requests to the main site will be redirected to this journal. This may be useful if the site is hosting only a single journal, for example.';
const HOSTED = 'Hosted Journals';
const HOSTED_LABELS = {hosted: HOSTED, table: 'Journals', create: 'Create Journal'};
const ENABLE = 'Enable this journal to appear publicly on the site';
const SITE_NAME = 'Harbour Scholarly Site';
/** The fields of "Site Setup" › "Settings", top to bottom. */
const SETTINGS_FIELDS = ['Site Name', REDIRECT_LABEL, 'Minimum password length (characters)', 'Reviewer statistics'];
const BULK_END =
    'Further restrictions on this feature can be enabled for each journal by visiting its settings wizard in the list of Hosted Journals.';
const THEME_DESCRIPTION = 'New themes may be installed from the Plugins tab at the top of this page.';
/** "Appearance" › "Theme" as installed, the fields the tab's "Save" sends (seed-facts; footnote s). */
const THEME_INSTALL = {
    themePluginPath: 'default',
    typography: 'notoSans',
    baseColour: '#1E6292',
    showDescriptionInJournalIndex: 'false',
    'journalContentOrganization[]': '1',
    useHomepageImageAsHeader: 'false',
    displayStats: 'none',
};

const TOP_TABS = ['Site Setup', 'Appearance', 'Announcements', 'Plugins'];
const SIDE_TABS = {
    'Site Setup': ['Settings', 'Information', 'Languages', 'Navigation', 'Highlights', 'Bulk Emails', 'Statistics', 'ORCID'],
    Appearance: ['Theme', 'Setup'],
    Announcements: ['Settings', 'Announcements', 'Announcement Types'],
    Plugins: ['Installed Plugins', 'Plugin Gallery'],
};

const REQUIRED = 'This field is required.';
const NOT_SAVED_ONE = 'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.';
const ACCESS_DENIED_JOURNAL = 'Access denied.';
const NO_CONTEXT = 'You cannot call this operation without a context (press, journal, conference, etc).';
const LOGIN_REFUSED = 'Invalid username/email or password. Please try again.';
const TOO_SHORT = 'The password must be at least 8 characters.';
const RESET_SUBJECT = 'Password Reset Confirmation';
/** A password known from data leaks (footnote s). */
const LEAKED_PASSWORD = 'qwerty123456';
const CONSENT = 'Yes, I agree to have my data collected and stored according to the privacy statement.';
const LATO = 'Lato: A popular modern sans-serif font.';
const DARK_RED = 'rgb(139, 0, 0)';

/** The site's addresses (footnote s). */
const SITE = {
    address: '/index.php/index',
    login: '/index.php/index/login',
    about: '/index.php/index/en/about',
    privacy: '/index.php/index/en/about/privacy',
    register: '/index.php/index/en/user/register',
    frenchReset: '/index.php/index/fr_CA/login/lostPassword',
};
/** A link or address that opens the site's home page. */
const SITE_HOME = /\/index\.php\/index(\/en)?(\/index)?\/?$/;

/** A one-colour RGB PNG of w × h pixels. */
function png(w, h) {
    const crc32 = (buf) => {
        let crc = 0xffffffff;
        for (const b of buf) {
            crc ^= b;
            for (let k = 0; k < 8; k++) crc = crc & 1 ? 0xedb88320 ^ (crc >>> 1) : crc >>> 1;
        }
        return (crc ^ 0xffffffff) >>> 0;
    };
    const chunk = (type, data) => {
        const body = Buffer.concat([Buffer.from(type), data]);
        const length = Buffer.alloc(4);
        length.writeUInt32BE(data.length);
        const crc = Buffer.alloc(4);
        crc.writeUInt32BE(crc32(body));
        return Buffer.concat([length, body, crc]);
    };
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(w, 0);
    ihdr.writeUInt32BE(h, 4);
    ihdr[8] = 8;
    ihdr[9] = 2;
    const raw = Buffer.alloc((w * 3 + 1) * h, 90);
    for (let y = 0; y < h; y++) raw[y * (w * 3 + 1)] = 0;
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk('IHDR', ihdr),
        chunk('IDAT', zlib.deflateSync(raw)),
        chunk('IEND', Buffer.alloc(0)),
    ]);
}

/** The files of scenarios 9 and 11. */
const LOGO_FILE = {name: 'logo.png', mimeType: 'image/png', buffer: png(1600, 160)};
const CSS_FILE = {name: 'site.css', mimeType: 'text/css', buffer: Buffer.from('h1 { color: rgb(200, 0, 0); }\n')};

/** A signed-out visitor: a browser context with no session at all (parallel lesson 8). */
const test = base.extend({
    newVisitor: async ({browser, baseURL}, use) => {
        const made = [];
        await use(async () => {
            const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
            made.push(context);
            return context.newPage();
        });
        for (const context of made) {
            await context.close();
        }
    },
});

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u60s${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** The roster password rule for throwaway accounts. */
const password = (username) => `${username}${username}`;

/** A throwaway account for `createContext`'s `users[]`. */
function user(username, givenName, familyName, roles, more = {}) {
    return {username, givenName, familyName, roles, ...more};
}

/** The default name of a scratch journal. */
const scratchName = (tag) => `Scratch context ${tag}`;

/** A signed-in page for an actor (a fresh `asUser` context). */
async function signedIn(asUser, username) {
    return (await asUser(username)).newPage();
}

/** An address that opens a scratch journal's home page. */
const journalHome = (tag) => new RegExp(`/index\\.php/${tag}(/index)?/?$`);

/** Escape a string for a RegExp. */
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

test.describe('site settings', () => {
    test('S1: who reaches Site Settings @solo', async ({asUser, ojsApi, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(1, testInfo);
        const manager = `m${tag}`;
        await ojsApi.createContext({tag, users: [user(manager, 'Mara', 'Scratchmanager', ['manager'])]});
        const ap = await signedIn(asUser, 'admin');
        const mp = await signedIn(asUser, manager);
        const vp = await newVisitor();
        const site = new SiteSettingsPage(ap);
        try {
            // The page: its heading, top tabs and side tabs (Rule 1).
            await site.gotoFromAdministration();
            const address = ap.url();
            await expect(site.heading).toHaveText('Site Settings');
            await expect(site.topTabs).toHaveText(TOP_TABS);
            for (const [top, sides] of Object.entries(SIDE_TABS)) {
                await site.openTop(top);
                await expect(site.sideTabs(top)).toHaveText(sides);
            }

            // A reload on "Site Setup" › "Information" opens it again (Rule 1).
            await site.open('Site Setup', 'Information');
            await site.reload();
            await expect(site.sideTab('Site Setup', 'Information')).toHaveAttribute('aria-selected', 'true');
            await expect(site.sideTab('Site Setup', 'Settings')).toHaveAttribute('aria-selected', 'false');

            // Back to "Site Setup" from "Appearance": "Information", left
            // open there; a reload then opens "Settings" (Rule 1).
            await site.pressTop('Appearance');
            await site.pressTop('Site Setup');
            await expect(site.sideTab('Site Setup', 'Information')).toHaveAttribute('aria-selected', 'true');
            await expect(site.sideTab('Site Setup', 'Settings')).toHaveAttribute('aria-selected', 'false');
            await site.reload();
            await expect(site.sideTab('Site Setup', 'Settings')).toHaveAttribute('aria-selected', 'true');
            await expect(site.sideTab('Site Setup', 'Information')).toHaveAttribute('aria-selected', 'false');

            // A journal's path in the address: "Access denied." (Rule 3).
            await ap.goto(address.replace('/index.php/index/', `/index.php/${tag}/`));
            await expect(ap.getByText(ACCESS_DENIED_JOURNAL, {exact: true})).toBeVisible({timeout: T});
            await expect(ap).toHaveURL(/\/user\/authorizationDenied/);

            // The Journal Manager at the copied address (Actors row 1).
            await mp.goto(address);
            await expect(mp.getByText(ACCESS_DENIED, {exact: true})).toBeVisible({timeout: T});
            await expect(mp).toHaveURL(/\/user\/authorizationDenied/);

            // The Journal Manager's save, sent directly with their own session
            // and CSRF token: refused (Actors row 3; Rule 22).
            await mp.goto(`/index.php/${tag}/dashboard/editorial`);
            await mp.waitForFunction(() => !!(window.pkp && window.pkp.currentUser && window.pkp.currentUser.csrfToken), null, {timeout: T});
            const token = await mp.evaluate(() => window.pkp.currentUser.csrfToken);
            const direct = await mp.request.post('/index.php/index/api/v1/site', {
                headers: {'X-Csrf-Token': token, 'X-Http-Method-Override': 'PUT'},
                form: {'title[en]': 'Not the site', 'title[fr_CA]': '', redirectContextId: '', minPasswordLength: '6', disableSharedReviewerStatistics: 'false'},
            });
            expect(direct.status(), `the Journal Manager's save answers ${direct.status()} ${await direct.text()}`).toBeGreaterThanOrEqual(400);
            expect(direct.status()).toBeLessThan(500);

            // Signed out: the Login page (Actors row 1).
            await vp.goto(address);
            await expect(vp.locator('form#login')).toBeVisible({timeout: T});
            await expect(vp).toHaveURL(/\/login/);

            // Control: the Site Name is still empty (Rules 6, 22).
            await site.goto();
            const form = await site.settings();
            await expect(form.siteName()).toHaveValue('');
        } finally {
            await ojsApi.setSite({title: ''});
        }
    });

    test('S2: the Site Name @solo', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tag = makeTag(2, testInfo);
        await ojsApi.createContext({tag});
        const ap = await signedIn(asUser, 'admin');
        const site = new SiteSettingsPage(ap);
        const home = new SitePublicPage(ap);
        try {
            // Without a Site Name ⚠ A1: an empty title and hidden heading, the
            // application's logo; the editorial header in plain text (Rule 7).
            await home.goto();
            await expect(home.contextList).toBeVisible();
            await expect(ap).toHaveTitle('');
            await expect(home.hiddenHeading).toHaveText('');
            await expect(home.logo).toHaveAttribute('alt', APP_NAME);
            await expect(home.textNameLink).toHaveCount(0);
            await site.gotoFromAdministration();
            await site.expectPlainHeader(APP_NAME);
            await expect(ap).toHaveTitle(`Site Settings | ${APP_NAME}`);

            // Refused while empty: nothing sent; reloaded, the redirect is
            // blank (Rules 4a, 6).
            let form = await site.settings();
            await expect(form.siteName()).toHaveValue('');
            await form.redirect.selectOption({label: scratchName(tag)});
            expect(await form.saveRefusedInBrowser('siteConfig-title-control', REQUIRED)).toEqual([]);
            await form.expectRefusedLine();
            await site.reload();
            form = await site.settings();
            await expect(form.siteName()).toHaveValue('');
            expect(await form.redirectChosen()).toBeNull();

            // Saved; the page's own header changes only on its next load
            // (Rules 4, 7).
            await form.siteName().fill(SITE_NAME);
            await form.save();
            await site.expectPlainHeader(APP_NAME);

            // The site's home page: the title, the hidden heading, the name as
            // a link to the site's home page (Rule 7).
            await home.goto();
            await expect(ap).toHaveTitle(SITE_NAME);
            await expect(home.hiddenHeading).toHaveText(SITE_NAME);
            await expect(home.textNameLink).toHaveText(SITE_NAME);
            await expect(home.logoLink).toHaveCount(0);
            expect(await home.nameLinkHref()).toMatch(SITE_HOME);

            // The Administration screens: the header links to the site's home
            // page; the browser tab carries the name (Rule 7).
            await site.gotoFromAdministration();
            await expect(ap).toHaveTitle(`Site Settings | ${SITE_NAME}`);
            await site.expectHeaderLink(SITE_NAME);
            await site.headerLink.click();
            await expect(home.hiddenHeading).toHaveText(SITE_NAME, {timeout: T});
            await expect(home.contextList).toBeVisible();

            // The Profile page at the site's address: the same link (Rule 7).
            await new ProfilePage(ap, null).goto();
            await site.expectHeaderLink(SITE_NAME);
            await site.headerLink.click();
            await expect(home.hiddenHeading).toHaveText(SITE_NAME, {timeout: T});
            await expect(home.contextList).toBeVisible();

            // Emptied: refused; reloaded, the name stands (Rules 4a, 6).
            await site.goto();
            form = await site.settings();
            await form.siteName().fill('');
            expect(await form.saveRefusedInBrowser('siteConfig-title-control', REQUIRED)).toEqual([]);
            await site.reload();
            form = await site.settings();
            await expect(form.siteName()).toHaveValue(SITE_NAME);

            // Control: the scratch journal's header shows its own name (Rule 18).
            const journal = new PublicLook(ap, tag);
            await journal.goto();
            await expect(journal.textNameLink).toHaveText(scratchName(tag));
        } finally {
            await ojsApi.setSite({title: ''});
        }
    });

    test('S3: "Journal redirect" @solo', async ({asUser, ojsApi, newVisitor}, testInfo) => {
        test.slow();
        const tagA = makeTag('3a', testInfo);
        const tagB = makeTag('3b', testInfo);
        const tagC = makeTag('3c', testInfo);
        const reader = `r${tagA}`;
        await ojsApi.createContext({tag: tagA, users: [user(reader, 'Rosa', 'Scratchreader', ['reader'])]});
        await ojsApi.createContext({tag: tagB, context: {enabled: false}});
        await ojsApi.createContext({tag: tagC, context: {country: 'CA', acronym: 'TC'}});
        await ojsApi.setSite({title: SITE_NAME});
        const ap = await signedIn(asUser, 'admin');
        const vp = await newVisitor();
        const vp2 = await newVisitor();
        const site = new SiteSettingsPage(ap);
        const home = new SitePublicPage(vp);
        let redirected = false;
        try {
            // Before: the site's home page with its list of journals (Rule 8).
            await vp.goto(SITE.address);
            await expect(home.contextList).toBeVisible({timeout: T});
            await expect(home.contextList.getByRole('link', {name: scratchName(tagA), exact: true}).first()).toBeVisible();

            // The list: its label, the blank first choice selected, the
            // description (Fields).
            let form = await site.goto().then(() => site.settings());
            await expect(form.form.getByRole('combobox', {name: REDIRECT_LABEL, exact: true})).toHaveCount(1);
            expect(await form.redirectChosen()).toBeNull();
            expect((await form.redirectChoices())[0]).toBe('');
            await expect(form.description('siteConfig-redirectContextId-control')).toHaveText(REDIRECT_DESCRIPTION);

            // A journal chosen (Rules 4, 8).
            await form.redirect.selectOption({label: scratchName(tagA)});
            redirected = true;
            await form.save();

            // The site's address opens the first journal's home page (Rule 8).
            await vp.goto(SITE.address);
            await expect(vp).toHaveURL(journalHome(tagA));
            await expect(new PublicLook(vp, tagA).textNameLink).toHaveText(scratchName(tagA));

            // The site's Login page stays at the site's address; the Reader
            // signed in there lands on the journal's home page (Rule 8a).
            const login = new LoginPage(vp);
            await vp.goto(SITE.login);
            await login.expectForm();
            await expect(vp).toHaveURL(/\/index\.php\/index\/(en\/)?login/);
            await login.signIn(reader, password(reader));
            await expect(vp).toHaveURL(journalHome(tagA));

            // Blank again: the site's address opens the site's home page (Rule 8).
            form = await site.goto().then(() => site.settings());
            await form.redirect.selectOption('');
            await form.save();
            redirected = false;
            await vp.goto(SITE.address);
            await expect(home.contextList).toBeVisible({timeout: T});
            await expect(vp).toHaveURL(/\/index\.php\/index(\/|$)/);

            // The third journal chosen, then taken off the site: the redirect
            // holds (Rule 8b; U59 Rule 11).
            await form.redirect.selectOption({label: scratchName(tagC)});
            redirected = true;
            await form.save();
            const hosted = new HostedJournalsPage(ap, HOSTED_LABELS);
            await hosted.gotoFromAdministration();
            const edit = await hosted.openEdit(tagC);
            await expect(edit.form.getByRole('checkbox', {name: ENABLE, exact: true})).toBeChecked();
            await edit.setBox(edit.enableBox, false);
            expect((await edit.pressSave()).status()).toBe(200);
            await expect(edit.savedStatus).toBeVisible({timeout: T});
            // The third browser, signed out: that journal's Login page.
            await vp2.goto(SITE.address);
            await expect(vp2).toHaveURL(new RegExp(`/index\\.php/${tagC}/([a-z]{2}(_[A-Z]{2})?/)?login`));
            await expect(vp2.locator('form#login')).toBeVisible({timeout: T});
            // The Reader, with no role in that journal: its home page.
            await vp.goto(SITE.address);
            await expect(vp).toHaveURL(journalHome(tagC));
            await expect(new PublicLook(vp, tagC).textNameLink).toHaveText(scratchName(tagC));

            // That redirect ended: the list reads blank already ⚠ A17, its
            // blank first choice is chosen and saved (Rule 8c).
            form = await site.goto().then(() => site.settings());
            expect(await form.redirectChosen()).toBeNull();
            await form.redirect.selectOption({index: 0});
            await form.save();
            redirected = false;
            await vp2.goto(SITE.address);
            await expect(new SitePublicPage(vp2).contextList).toBeVisible({timeout: T});
            await expect(vp2).toHaveURL(SITE_HOME);

            // Control: the list offers the first journal, not the second,
            // which is not enabled publicly (Fields).
            const choices = await form.redirectChoices();
            expect(choices).toContain(scratchName(tagA));
            expect(choices).not.toContain(scratchName(tagB));
        } finally {
            if (redirected) {
                await putSite(ap, SITE_INSTALL.settings);
            }
            await ojsApi.setSite({title: ''});
        }
    });

    test('S4: the minimum password length @solo', async ({asUser, ojsApi, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(4, testInfo);
        const quinn = `q${tag}`;
        const quinnPassword = 'Kq7vz2';
        // Made on "Add User", so named for this run.
        const milo = `mbekele${tag}`;
        const miloEmail = `${milo}@mail.test`;
        await ojsApi.createContext({tag, users: [user(quinn, 'Quinn', 'Ashdown', ['reader'], {password: quinnPassword})]});
        await ojsApi.setSite({title: SITE_NAME});
        const ap = await signedIn(asUser, 'admin');
        const qp = await newVisitor();
        const site = new SiteSettingsPage(ap);
        let changed = false;
        try {
            // Numbers refused: 3, 4.5 by the server; an empty box by the page
            // (Fields; Rule 4a).
            await site.goto();
            let form = await site.settings();
            await expect(form.minPasswordLength).toHaveValue('6');
            await form.minPasswordLength.fill('3');
            let answer = await form.pressSave();
            expect(answer.status()).toBe(400);
            await expect(ap.getByText(NOT_SAVED_ONE)).toBeVisible();
            await expect(form.fieldError('siteConfig-minPasswordLength-control')).toHaveText('This must be at least 4.');
            await form.expectRefusedLine();
            await form.minPasswordLength.fill('4.5');
            answer = await form.pressSave();
            expect(answer.status()).toBe(400);
            await expect(form.fieldError('siteConfig-minPasswordLength-control')).toHaveText('This is not a valid integer.');
            await form.minPasswordLength.fill('');
            expect(await form.saveRefusedInBrowser('siteConfig-minPasswordLength-control', REQUIRED)).toEqual([]);

            // An empty number sent directly with the Site Administrator's own
            // session, a save the page does not send: refused; reloaded, the
            // box reads 6 (Rules 4a, 22).
            const sent = await putSite(ap, {'title[en]': SITE_NAME, 'title[fr_CA]': '', ...SITE_INSTALL.settings, minPasswordLength: ''});
            expect(sent).toBe(400);
            await site.reload();
            form = await site.settings();
            await expect(form.minPasswordLength).toHaveValue('6');

            // 8 saved (Rule 4).
            await form.minPasswordLength.fill('8');
            changed = true;
            await form.save();

            // A password chosen before still signs in (Rule 10).
            const login = new LoginPage(qp);
            await login.goto();
            await login.signIn(quinn, quinnPassword);
            await expect(qp).not.toHaveURL(/\/login/);

            // Too short for the new minimum (Rule 10).
            const profile = new ProfilePage(qp, tag);
            await profile.goto('password');
            await profile.fillPasswords({current: quinnPassword, next: 'abcdefg'});
            await profile.save();
            await expect(profile.passwordErrorNotice()).toContainText(TOO_SHORT);

            // "Add User": too short is refused and makes no account; eight
            // characters go on to the roles (Rule 10; U53 Rules 21-23).
            const hosted = new HostedContextsPage(ap, {hostedLabel: HOSTED});
            await hosted.gotoFromAdministration();
            await hosted.openSettingsWizard(tag);
            let grid = await hosted.openWizardTab('Users');
            await expect(grid.row(`${quinn}@mail.test`)).toHaveCount(1);
            await expect(grid.row(miloEmail)).toHaveCount(0);
            const add = new UserDetailsWindow(ap, 'Add User');
            await grid.addUserLink().click();
            await add.expectOpen();
            await add.givenName.fill('Milo');
            await add.familyName.fill('Bekele');
            await add.username.fill(milo);
            await add.email.fill(miloEmail);
            await add.fillPasswords('abcdefg');
            await expect(add.mustChangePassword).toBeChecked();
            await expect(add.notice(TOO_SHORT)).toHaveCount(0);
            await add.pressOk();
            await expect(add.notice(TOO_SHORT).first()).toBeVisible();
            await expect(add.form).toBeVisible();
            await expect(add.roleForm).toHaveCount(0);
            await add.fillPasswords('Added123');
            await expect(add.mustChangePassword).toBeChecked();
            await add.pressOk();
            await add.expectStep2('Milo Bekele');
            await add.roleBox('Author').check();
            await add.pressSave();
            await expect(add.roleForm).toHaveCount(0);
            await expect.poll(() => grid.rowCells(miloEmail)).toEqual(['Milo', 'Bekele', milo, 'Author', miloEmail]);

            // The "Change Password" page at Milo's first sign-in (Rule 10;
            // U01 Rule 11).
            const mp = await newVisitor();
            const miloLogin = new LoginPage(mp);
            await miloLogin.gotoContext(tag);
            await miloLogin.submitCredentials(milo, 'Added123');
            const change = new ChangePasswordPage(mp);
            await change.expectForm(milo);
            // (the same sentence stands under "New password" as its hint, so
            // the refusal is read in the form's error list)
            await expect(change.form.locator('#formErrors')).toHaveCount(0);
            await change.change('Added123', 'abcdefg');
            await change.expectRefused(TOO_SHORT);
            await change.change('Added123', 'Changed1');
            await mp.waitForURL((url) => url.pathname.endsWith(`/${tag}/dashboard/mySubmissions`), {waitUntil: 'commit', timeout: T});
            await expect(mp.getByRole('heading', {name: /^Active submissions/})).toBeVisible({timeout: T});

            // "Edit User", on a reloaded tab, so that the notice read is this
            // window's and not the one "Add User" left (Rule 10; U53 Rule 24).
            grid = await hosted.reloadWizardTab('Users');
            const edit = new UserDetailsWindow(ap, 'Edit User');
            await grid.chooseAction(miloEmail, 'Edit User');
            await edit.expectOpen();
            await expect(edit.notice(/\S/)).toHaveCount(0);
            await edit.fillPasswords('abcdefg');
            await edit.pressOk();
            await expect(edit.notice(TOO_SHORT).first()).toBeVisible();
            await expect(edit.form).toBeVisible();
            await expect(edit.notice('User edited.')).toHaveCount(0);
            await edit.fillPasswords('Edited12');
            await edit.pressOk();
            await expect(edit.form).toHaveCount(0);
            await expect(edit.notice('User edited.').first()).toBeVisible();
            // The password typed there is the account's.
            const again = new LoginPage(await newVisitor());
            await again.gotoContext(tag);
            await again.signIn(milo, 'Edited12');

            // A leaked password, long enough, is accepted (Rule 11; U03 Rule 10b).
            await profile.goto('password');
            await profile.fillPasswords({current: quinnPassword, next: LEAKED_PASSWORD});
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await expect(profile.passwordErrorNotice()).toHaveCount(0);

            // Control: back to 6, the password refused before is accepted
            // (Rule 10).
            await site.goto();
            form = await site.settings();
            await expect(form.minPasswordLength).toHaveValue('8');
            await form.minPasswordLength.fill('6');
            await form.save();
            changed = false;
            await profile.goto('password');
            await profile.fillPasswords({current: LEAKED_PASSWORD, next: 'abcdefg'});
            await profile.save();
            await expect(profile.toast).toContainText(SAVED_MESSAGE);
            await expect(profile.passwordErrorNotice()).toHaveCount(0);
        } finally {
            if (changed) {
                await putSite(ap, SITE_INSTALL.settings);
            }
            await ojsApi.setSite({title: ''});
        }
    });

    test('S5: no limit on failed sign-ins or reset requests @solo', async ({asUser, ojsApi, pkpMail, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(5, testInfo);
        const rui = `r${tag}`;
        const ruiEmail = `${rui}@mail.test`;
        await ojsApi.createContext({tag, users: [user(rui, 'Rui', 'Tanaka', ['reader'])]});
        const ap = await signedIn(asUser, 'admin');
        const vp = await newVisitor();
        const site = new SiteSettingsPage(ap);

        // The tab's fields, all four of them, and its one box: no limit, no
        // check for leaked passwords (Fields; Rules 11, 12).
        await site.goto();
        const form = await site.settings();
        expect(await form.fieldLabels()).toEqual(SETTINGS_FIELDS);
        await expect(form.form.getByRole('checkbox')).toHaveCount(1);
        await expect(form.reviewerStatistics).toBeVisible();

        // Six reset requests in a row: six emails (Rule 12a; U01 Rule 7).
        const login = new LoginPage(vp);
        const lost = new LostPasswordPage(vp);
        for (let n = 1; n <= 6; n++) {
            await login.goto();
            await lost.openFromLogin();
            await lost.expectForm();
            await lost.request(ruiEmail);
        }
        await expect.poll(() => pkpMail.count({to: ruiEmail, subject: RESET_SUBJECT}), {timeout: T}).toBe(6);

        // Six failed sign-ins in a row, each refused the same way (Rule 12a;
        // U01 Rule 2).
        for (let n = 1; n <= 6; n++) {
            await login.goto();
            const answered = vp.waitForResponse((r) => /\/login\/signIn/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
            await login.submitCredentials(rui, 'wrong-password');
            await answered;
            await expect(vp.getByText(LOGIN_REFUSED, {exact: true})).toBeVisible({timeout: T});
            await login.expectForm();
            await expect(vp.getByRole('navigation').getByRole('link', {name: 'Login', exact: true})).toBeVisible();
        }

        // Control: straight after the sixth, the right password signs in
        // (Rule 12a).
        await login.signIn(rui, password(rui));
        await new ProfilePage(vp, null).goto();
    });

    test("S6: the site's information @solo", async ({asUser, ojsApi, pkpMail, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(6, testInfo);
        const quinn = `q${tag}`;
        const quinnEmail = `${quinn}@mail.test`;
        await ojsApi.createContext({tag, users: [user(quinn, 'Quinn', 'Ashdown', ['reader'])]});
        const ap = await signedIn(asUser, 'admin');
        const vp = await newVisitor();
        const qp = await signedIn(asUser, quinn);
        const site = new SiteSettingsPage(ap);
        const home = new SitePublicPage(vp);
        let changed = false;
        try {
            // Refused: an empty name by the page, a bad address by the server;
            // reloaded, the contact as installed (Fields; Rule 4a).
            await site.goto();
            let form = await site.information();
            await expect(form.contactName()).toHaveValue(APP_NAME);
            await form.contactName().fill('');
            expect(await form.saveRefusedInBrowser('siteInfo-contactName-control', REQUIRED)).toEqual([]);
            await form.contactName().fill('Site Help Desk');
            await form.contactEmail().fill('not-an-address');
            const refused = await form.pressSave();
            expect(refused.status()).toBe(400);
            await expect(ap.getByText(NOT_SAVED_ONE)).toBeVisible();
            await expect(form.fieldError('siteInfo-contactEmail-control')).toHaveText('This is not a valid email address.');
            await form.expectRefusedLine();
            await site.reload();
            form = await site.information();
            await expect(form.contactName()).toHaveValue(APP_NAME);
            await expect(form.contactEmail()).toHaveValue('admin@mail.test');

            // Refused in a closed language: the line, the button and the page
            // notice, no message under any box; "Jump to next error" opens the
            // French boxes with the message (Rule 4b).
            const frenchEmail = 'siteInfo-contactEmail-control-fr_CA';
            await form.showLanguage('French', form.contactEmail('fr_CA'));
            await form.contactEmail('fr_CA').fill('not-an-address');
            await form.hideLanguage('French', form.contactEmail('fr_CA'));
            expect((await form.pressSave()).status()).toBe(400);
            await form.expectRefusedLine();
            await expect(ap.getByText(NOT_SAVED_ONE)).toBeVisible();
            await expect(form.shownReasons()).toHaveCount(0);
            await form.jumpOpens(form.contactEmail('fr_CA'));
            await expect(form.fieldError(frenchEmail)).toHaveText('This is not a valid email address.');
            await expect(form.shownReasons()).toHaveCount(1);
            await site.reload();
            form = await site.information();

            // Saved (Rule 4).
            await form.typeRich(form.aboutId(), 'Welcome to the test site.');
            await form.contactName().fill('Site Help Desk');
            await form.contactEmail().fill('helpdesk@mail.test');
            await form.typeRich(form.privacyId(), 'We keep your data private.');
            changed = true;
            await form.save();

            // The site's home page: the text above the list of journals (Rule 13).
            await home.goto();
            await expect(home.aboutSite).toHaveText('Welcome to the test site.');
            expect(await home.aboutBeforeList()).toBe(true);

            // The site's About address: the Login page signed out, the
            // access-denied page for the Site Administrator and for Quinn
            // (Rule 13).
            await vp.goto(SITE.about);
            await expect(home.loginForm).toBeVisible({timeout: T});
            await expect(vp).toHaveURL(/\/login/);
            for (const signed of [ap, qp]) {
                await signed.goto(SITE.about);
                await expect(signed.getByText(NO_CONTEXT, {exact: true})).toBeVisible({timeout: T});
            }

            // The privacy statement: the Register page's consent, the Privacy
            // Statement page (Rule 15).
            await vp.goto(SITE.register);
            await expect(vp.getByRole('checkbox', {name: CONSENT})).toBeVisible({timeout: T});
            let response = await vp.goto(SITE.privacy);
            expect(response && response.status()).toBe(200);
            await expect(vp.locator('.pkp_structure_main')).toContainText('We keep your data private.');

            // The password-reset email comes from the contact (Rule 14).
            const lost = new LostPasswordPage(vp);
            let since = new Date();
            await new LoginPage(vp).goto();
            await lost.openFromLogin();
            await lost.request(quinnEmail);
            let message = await pkpMail.fullMessage((await pkpMail.find({to: quinnEmail, subject: RESET_SUBJECT, since})).ID);
            expect(message.From).toEqual(expect.objectContaining({Name: 'Site Help Desk', Address: 'helpdesk@mail.test'}));

            // Asked for on the French page, it comes from the French contact
            // (Rule 14).
            await site.goto();
            form = await site.information();
            await form.showLanguage('French', form.contactName('fr_CA'));
            await form.contactName('fr_CA').fill('Soutien du site');
            await form.contactEmail('fr_CA').fill('soutien@mail.test');
            await form.save();
            await vp.goto(SITE.frenchReset);
            await expect(vp.locator('html')).toHaveAttribute('lang', /^fr/);
            since = new Date();
            await lost.emailInput.fill(quinnEmail);
            await lost.submitButton.click();
            message = await pkpMail.fullMessage((await pkpMail.find({to: quinnEmail, since})).ID);
            expect(message.From).toEqual(expect.objectContaining({Name: 'Soutien du site', Address: 'soutien@mail.test'}));

            // Control: emptied and put back; no text above the list, and the
            // Privacy Statement page answers 404 (Rules 13, 15).
            await form.typeRich(form.aboutId(), '');
            await form.typeRich(form.privacyId(), '');
            await form.contactName().fill(APP_NAME);
            await form.contactEmail().fill('admin@mail.test');
            await form.contactName('fr_CA').fill(APP_NAME);
            await form.contactEmail('fr_CA').fill('');
            await form.save();
            changed = false;
            await home.goto();
            await expect(home.contextList).toBeVisible();
            await expect(home.aboutSite).toHaveCount(0);
            response = await vp.goto(SITE.privacy);
            expect(response && response.status()).toBe(404);
            await expect(vp.getByText('404 Not Found').first()).toBeVisible();
        } finally {
            if (changed) {
                await putSite(ap, SITE_INSTALL.information(APP_NAME));
            }
        }
    });

    test('S7: bulk email for a journal @solo', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tagA = makeTag('7a', testInfo);
        const tagB = makeTag('7b', testInfo);
        const managerA = `m${tagA}`;
        const managerB = `m${tagB}`;
        await ojsApi.createContext({tag: tagA, users: [user(managerA, 'Mara', 'Scratchmanager', ['manager'])]});
        await ojsApi.createContext({tag: tagB, users: [user(managerB, 'Milo', 'Scratchmanager', ['manager'])]});
        const ap = await signedIn(asUser, 'admin');
        const pa = await signedIn(asUser, managerA);
        const pb = await signedIn(asUser, managerB);
        const site = new SiteSettingsPage(ap);

        // The list: a box per hosted journal, the two unticked; the
        // description ends with the "Hosted Journals" link (Fields; Rule 16).
        await site.goto();
        const form = await site.bulkEmails();
        const labels = await form.boxLabels();
        expect(labels).toEqual(expect.arrayContaining([scratchName(tagA), scratchName(tagB), 'Journal of Public Knowledge']));
        // One box per journal: each of the two appears once (the fleet repeats
        // other suites' names, and a journal another suite seeded without a
        // name in its own primary language has a blank label, Rule 16).
        expect(labels.filter((l) => l === scratchName(tagA))).toHaveLength(1);
        expect(labels.filter((l) => l === scratchName(tagB))).toHaveLength(1);
        await expect(form.box(scratchName(tagA))).not.toBeChecked();
        await expect(form.box(scratchName(tagB))).not.toBeChecked();
        await expect(form.descriptionText).toHaveText(new RegExp(`${esc(BULK_END)}\\s*$`));
        await expect(form.descriptionLink(HOSTED)).toBeVisible();

        // Ticked (Rule 4).
        await form.box(scratchName(tagA)).check();
        await form.save();

        // The first Journal Manager has "Notify" (Rule 16).
        const settingsA = new SettingsPages(pa, tagA);
        await settingsA.goto('usersRoles');
        expect(await settingsA.topTabNames()).toContain('Notify');

        // The link opens Administration › "Hosted Journals", which lists as
        // many journals as the tab has boxes (Rule 16).
        await form.descriptionLink(HOSTED).click();
        await ap.waitForURL(/\/admin\/contexts/, {timeout: T, waitUntil: 'commit'});
        await expect(ap).toHaveTitle(new RegExp(`^${HOSTED}`));
        await expect(ap.locator('tr.gridRow').first()).toBeVisible({timeout: T});
        await expect(ap.locator('tr.gridRow')).toHaveCount(labels.length);

        // Control: the second Journal Manager has no "Notify" (Rule 16).
        const settingsB = new SettingsPages(pb, tagB);
        await settingsB.goto('usersRoles');
        const tabsB = await settingsB.topTabNames();
        expect(tabsB).toContain('Roles');
        expect(tabsB).not.toContain('Notify');
    });

    test("S8: the site's theme @solo", async ({asUser, ojsApi, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(8, testInfo);
        await ojsApi.createContext({tag});
        const ap = await signedIn(asUser, 'admin');
        const site = new SiteSettingsPage(ap);
        let changed = false;
        try {
            // The tab: "Default Theme" alone, its description, the theme's own
            // fields below (Fields; Rule 17).
            await site.goto();
            const theme = await site.theme();
            expect(await theme.themeChoices()).toEqual(['Default Theme']);
            await expect(theme.themeDescription).toHaveText(THEME_DESCRIPTION);
            const labels = await theme.fieldLabels();
            expect(labels[0]).toBe('Theme');
            expect(labels.slice(1)).toEqual(expect.arrayContaining(['Typography', 'Colour']));

            // Changed (Rules 4, 17).
            await theme.choice(LATO).check();
            await theme.typeColour('#8B0000');
            changed = true;
            await theme.save();

            // The visitor's first visit: a browser that never opened the site
            // (A9) sees the dark red header and Lato on the site's home and
            // Login pages (Rules 17, 17b).
            const vp = await newVisitor();
            const home = new SitePublicPage(vp);
            for (const pathname of ['', '/login']) {
                await home.goto(pathname);
                expect((await home.headerLook()).background, `the header on "${pathname || 'home'}"`).toBe(DARK_RED);
                expect((await home.fonts()).text, `the text on "${pathname || 'home'}"`).toMatch(/^"?Lato"?(,|$)/);
            }

            // Control: the scratch journal keeps its own look (Rule 17).
            const journal = new PublicLook(vp, tag);
            await journal.goto();
            expect((await journal.headerLook()).background).not.toBe(DARK_RED);
            expect((await journal.fonts()).text).not.toMatch(/Lato/);
        } finally {
            if (changed) {
                await putSite(ap, THEME_INSTALL, {theme: true});
            }
        }
    });

    test("S9: the site's logo, footer and sidebar @solo", async ({asUser, ojsApi, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(9, testInfo);
        const FOOTER = 'Hosted by the test site.';
        await ojsApi.createContext({tag});
        const ap = await signedIn(asUser, 'admin');
        const vp = await newVisitor();
        const site = new SiteSettingsPage(ap);
        const home = new SitePublicPage(vp);
        let changed = false;
        try {
            // Set (Rules 4, 18–20).
            await site.goto();
            let setup = await site.appearanceSetup();
            const logo = setup.logo('en');
            expect(await logo.choose(LOGO_FILE)).toBe(200);
            await logo.altText.fill('Site logo');
            await setup.typeFooter(FOOTER);
            await setup.sidebar.box('Language Toggle Block').check();
            changed = true;
            await setup.save();

            // The site's pages: the logo linking home, the footer, the
            // language block (Rules 18–20).
            for (const pathname of ['', '/login']) {
                await home.goto(pathname);
                expect(await home.logoShown()).toMatchObject({height: 80, alt: 'Site logo'});
                expect(((await home.logoLink.getAttribute('href')) || '').trim()).toMatch(SITE_HOME);
                await expect(home.footerContent).toContainText(FOOTER);
                await expect(home.languageBlock).toBeVisible();
            }

            // The Administration screens: the application's name in plain text,
            // no logo, no site footer, no language block (Rules 7, 18–20).
            await site.gotoAdministration();
            await site.expectPlainHeader(APP_NAME);
            await expect(ap.getByText(FOOTER)).toHaveCount(0);
            await expect(ap.locator('.block_language')).toHaveCount(0);

            // A journal's pages: its own name, no site logo, no site footer
            // (Rules 18, 19).
            const journal = new PublicLook(vp, tag);
            await journal.goto();
            await expect(journal.textNameLink).toHaveText(scratchName(tag));
            await expect(journal.logoLink).toHaveCount(0);
            await expect(vp.getByText(FOOTER)).toHaveCount(0);

            // The site's French pages: the same logo and footer (Rule 5).
            await home.goto();
            await new LanguageBlock(vp).choose('français');
            await expect(vp.locator('html')).toHaveAttribute('lang', /^fr/, {timeout: T});
            await expect(home.logo).toHaveAttribute('alt', 'Site logo');
            await expect(home.footerContent).toContainText(FOOTER);

            // Control: removed, emptied, unticked; the site's home page shows
            // the application's logo, no footer, no language block (Rules 7,
            // 18–20).
            await site.goto();
            setup = await site.appearanceSetup();
            await setup.logo('en').removeButton.click();
            await setup.typeFooter('');
            await setup.sidebar.box('Language Toggle Block').uncheck();
            await setup.save();
            changed = false;
            await home.goto();
            await expect(home.contextList).toBeVisible();
            await expect(home.logo).toHaveAttribute('alt', APP_NAME);
            await expect(vp.getByText(FOOTER)).toHaveCount(0);
            await expect(home.languageBlock).toHaveCount(0);
        } finally {
            if (changed) {
                await putSite(ap, SITE_INSTALL.appearance);
            }
        }
    });

    test('S10: "Reviewer statistics" @solo', async ({asUser, ojsApi}, testInfo) => {
        test.slow();
        const tagA = makeTag('10a', testInfo);
        const tagB = makeTag('10b', testInfo);
        const reviewer = `rv${tagA}`;
        const reviewerFamily = `Reviewer${tagA}`;
        const authorA = `a${tagA}`;
        const authorB = `a${tagB}`;
        const manager = `m${tagB}`;
        await ojsApi.createContext({
            tag: tagA,
            users: [user(authorA, 'Ada', 'Author', ['author']), user(reviewer, 'Kayo', reviewerFamily, ['externalReviewer'])],
        });
        await ojsApi.createSubmission({
            tag: `${tagA}s`,
            context: tagA,
            submitter: authorA,
            decisions: ['sendExternalReview'],
            reviewRounds: [{reviewers: [{username: reviewer, status: 'completed'}]}],
        });
        await ojsApi.createContext({
            tag: tagB,
            users: [
                user(manager, 'Mara', 'Scratchmanager', ['manager']),
                user(authorB, 'Abe', 'Author', ['author']),
                {username: reviewer, roles: ['externalReviewer']},
            ],
        });
        const {submissionId} = await ojsApi.createSubmission({tag: `${tagB}s`, context: tagB, submitter: authorB, decisions: ['sendExternalReview']});
        await ojsApi.setSite({title: SITE_NAME});
        const ap = await signedIn(asUser, 'admin');
        const mp = await signedIn(asUser, manager);
        const site = new SiteSettingsPage(ap);
        const workflow = new WorkflowPage(mp, tagB);
        let changed = false;

        /** The Reviewer's "reviews completed" in a freshly opened "Add Reviewer". */
        const completedInAddReviewer = async () => {
            const modal = await openAddReviewerModal(mp);
            const item = await searchReviewerList(mp, modal, reviewerFamily);
            return {modal, count: item.locator('.listPanel__item--reviewer__complete')};
        };

        try {
            // Counted across journals: 1 (Rule 9).
            await workflow.gotoEditorial(submissionId);
            let open = await completedInAddReviewer();
            await expect(open.count).toHaveText(/^\s*1\s*$/);

            // Ticked (Rules 4, 9).
            await site.goto();
            const form = await site.settings();
            await expect(form.reviewerStatistics).not.toBeChecked();
            await form.reviewerStatistics.check();
            changed = true;
            await form.save();

            // This journal only: 0 (Rule 9).
            await closeSideWindow(open.modal);
            open = await completedInAddReviewer();
            await expect(open.count).toHaveText(/^\s*0\s*$/);

            // Control: unticked, 1 again (Rule 9).
            await form.reviewerStatistics.uncheck();
            await form.save();
            changed = false;
            await closeSideWindow(open.modal);
            open = await completedInAddReviewer();
            await expect(open.count).toHaveText(/^\s*1\s*$/);
        } finally {
            if (changed) {
                await putSite(ap, SITE_INSTALL.settings);
            }
            await ojsApi.setSite({title: ''});
        }
    });

    test('S11: "Site style sheet" @solo', async ({asUser, ojsApi, newVisitor}, testInfo) => {
        test.slow();
        const tag = makeTag(11, testInfo);
        await ojsApi.createContext({tag});
        const ap = await signedIn(asUser, 'admin');
        const vp = await newVisitor();
        const site = new SiteSettingsPage(ap);
        const pages = [new SitePublicPage(vp), new PublicLook(vp, tag)];
        const isSiteSheet = (href) => /\/public\/site\/styleSheet\.css/.test(href);
        const isThemeSheet = (href) => /css\?name=stylesheet/.test(href);
        let changed = false;
        try {
            // Uploaded (Rules 4, 21).
            await site.goto();
            let setup = await site.appearanceSetup();
            expect(await setup.styleSheet.choose(CSS_FILE)).toBe(200);
            changed = true;
            await setup.save();

            // The public pages load it last, after the theme's own styles (Rule 21).
            for (const pg of pages) {
                await pg.goto();
                const sheets = await pg.styleSheets();
                const theme = sheets.findIndex(isThemeSheet);
                const own = sheets.findIndex(isSiteSheet);
                expect(theme, `the theme's sheet on ${vp.url()}: ${sheets.join(' ')}`).toBeGreaterThanOrEqual(0);
                expect(own, `the site's sheet on ${vp.url()}: ${sheets.join(' ')}`).toBe(sheets.length - 1);
                expect(own).toBeGreaterThan(theme);
            }

            // The editorial screens do not load it (Rule 21).
            await site.goto();
            const adminSheets = await site.styleSheets();
            expect(adminSheets.length).toBeGreaterThan(0);
            expect(adminSheets.filter(isSiteSheet)).toEqual([]);

            // Control: removed; the two pages no longer load it ⚠ A6 (Rule 21).
            setup = await site.appearanceSetup();
            await setup.styleSheet.removeButton.click();
            await setup.save();
            changed = false;
            for (const pg of pages) {
                await pg.goto();
                const sheets = await pg.styleSheets();
                expect(sheets.filter(isThemeSheet).length, `the theme's sheet on ${vp.url()}`).toBe(1);
                expect(sheets.filter(isSiteSheet), `the site's sheet on ${vp.url()}`).toEqual([]);
            }
        } finally {
            if (changed) {
                await putSite(ap, SITE_INSTALL.appearance);
            }
        }
    });
});
