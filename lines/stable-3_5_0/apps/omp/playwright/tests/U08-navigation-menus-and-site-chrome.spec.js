// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/tests/U08-navigation-menus-and-site-chrome.spec.js
 *
 * Navigation menus & site chrome — the OMP suite of stable-3_5_0, one test
 * per canonical scenario the spec runs on a press (the common scenarios
 * 1–12 and the press's own 13), in the press's words: "Catalog" where a
 * journal has "Current" and "Archives", "About the Press", "Monographs".
 * Scenario 8 (the site's own menus and items, shared by every test on the
 * fleet) is in `serial/U08-navigation-menus-and-site-chrome.spec.js`, run
 * alone.
 * Spec: lines/stable-3_5_0/docs/specs/U08-navigation-menus-and-site-chrome.md
 *
 * Deliberately NOT covered (register IDs; the spec's Coverage section is
 * the record of everything else left out):
 * - 🐞 and ❓ A2, A3, A5, A6, A7, A8, A10, A12, A13, A14, A15, A18, A21,
 *   A22, A25, A27, A29, OPS2, OPS4. Where a scenario meets one, the test
 *   goes round it: S3 reads the opening sentence of the warning's notice
 *   alone (A13), S5 never reads the type's description line (A12) nor
 *   whether the closing after a refused save asks (A18), S4 and S7 read the
 *   "Navigation" cells only after a reload (A15), and S9 knows the
 *   access-denied page by its sentence, not by its heading (A3).
 *
 * Seeding: scenario endpoints only. S1–S3 read the seeded press
 * `publicknowledge` with roster accounts and change nothing there
 * (footnote y); every other test seeds its own scratch press with
 * throwaway accounts, through `POST scenarios/context` (`users[]`,
 * `context.enabled` for S9's third press, `plugins` for S11, `series[]` for
 * S13), and S10 its three books through `POST scenarios/submission`
 * (`published: true`, one with `publicationFormats[]`). S10's "Items per
 * page" and S11's "Sidebar" placing are saved on screen, and S13's series
 * deleted there, as the scenarios' actions (Settings bullets 13, 14; Rule
 * 14c). S2's French is chosen in the initials menu and English chosen back,
 * in the test's own session. S12 opens "Make a Submission" as its own
 * Reader, never as `reader.rosa`. Signed-out reads run in a browser context
 * with an empty storage state (patterns.md, parallel lesson 8); S9's
 * visitor signs in there as the scratch Author through the site's Login
 * page, the step under test (Rule 26c); each actor gets its own `asUser`
 * context. Addresses outside the install (the Remote URL item's
 * https://pkp.sfu.ca, the help link's documentation) are answered by a
 * route stub in the browser context, so a press follows the link without
 * the test leaving the machine. The browser's own boxes are recorded and
 * answered by `PagePrompts`.
 */
const {test: base, expect} = require('../support/fixtures.js');
const {
    CHANGED_QUESTION,
    NavigationTab,
    PublicChrome,
    FileViewer,
    EditorialChrome,
    StartSubmissionForm,
    whole,
} = require('../../../../shared/playwright/pages/NavigationChromePages.js');
const {WebsiteSettings} = require('../../../../shared/playwright/pages/AppearancePages.js');
const {PagePrompts} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {waitForJQueryIdle} = require('../../../../shared/playwright/support/legacy.js');
const {closeTab} = require('../../../../shared/playwright/support/tabs.js');
const {LoginPage} = require('../../../../shared/playwright/pages/LoginPage.js');
const {getPassword} = require('../../../../shared/playwright/data/users.js');

const PRESS = 'publicknowledge';
const PRESS_NAME = 'Public Knowledge Press';
const T = 30_000;

const HELP_URL = 'https://docs.pkp.sfu.ca/learning-omp/en/';
const PKP_URL = 'https://pkp.sfu.ca/';
const BRAND_ALT = 'More information about the publishing system, Platform and Workflow by OMP/PKP.';
const APP_NAME = 'Open Monograph Press';
const DEVELOPED_BY = '"Developed By" Block';

const REQUIRED = 'This field is required.';
const REMOVE_QUESTION = 'Are you sure you wish to delete this item? This action cannot be undone.';
const ITEM_ADDED = 'Navigation menu item was successfully added';
const ITEM_UPDATED = 'Navigation menu item was successfully updated';
const ITEM_REMOVED = 'Navigation menu item was successfully removed';
const MENU_ADDED = 'Navigation menu was successfully added';
const MENU_UPDATED = 'Navigation menu was successfully updated';
const MENU_REMOVED = 'Navigation menu was successfully removed';
const MENU_TITLE_BLANK = 'The title is required';
const MENU_TITLE_USED = 'This title already exists for another navigation menu.';
const AREA_USED = 'A navigation menu is already assigned to this area.';
const ANNOUNCEMENTS_NOTICE = 'This link will only be displayed if you have enabled announcements under Settings > Website.';
const ITEM_TITLE_BLANK = 'The menu item title is required. (English)';
const NO_TYPE = 'Please select a navigation menu type.';
const NO_URL = 'A URL must be provided';
const BAD_PATH = "The path field must contain only alphanumeric characters plus '.', '/', '-', and '_'.";
const PATH_USED = 'This path already exists for another navigation menu item.';
const NO_CONTEXT = 'No press was found that matched your request.';
const NO_ACCESS = 'The current role does not have access to this operation.';
/** The warning notice's opening sentence (the rest speaks of a journal on a press: A13). */
const WARNING_NOTICE_START = "When a menu item opens a submenu, it's link can not be followed on all devices.";

/** The installed items of a press (Rule 2): the primary menu, the user menu, "Search". */
const ABOUT_CHILDREN = ['About the Press', 'Submissions', 'Editorial Masthead', 'Privacy Statement', 'Contact'];
const PRIMARY_TOP = ['Catalog', 'Announcements', 'About'];
const PRIMARY_OUTLINE = [...PRIMARY_TOP, ...ABOUT_CHILDREN.map((t) => `  ${t}`)];
const USERNAME_CHILDREN = ['Dashboard', 'View Profile', 'Administration', 'Logout'];
const userItems = (username) => ['Register', 'Login', username, ...USERNAME_CHILDREN];
const allItems = (username) => [...PRIMARY_TOP, ...ABOUT_CHILDREN, ...userItems(username), 'Search'];
/** The visitor's primary menu on a press with announcements off. */
const VISITOR_PRIMARY = ['Catalog', 'About'];

/** The Press Manager's side menu on the seeded press (Rule 30). */
const MANAGER_SIDE = ['Editor Dashboard', 'Catalog', 'DOIs', 'Settings', 'Statistics', 'Tools'];
const SETTINGS = ['Press', 'Website', 'Workflow', 'Distribution', 'Users & Roles'];
const STATISTICS = ['Monographs', 'Press', 'Editorial Activity', 'Users', 'Counter R5', 'Reports'];

const START_NEW = 'Start A New Submission';
/** A window in which the menus fold behind "Open Menu" (Rule 15b). */
const NARROW = {width: 375, height: 812};

const sorted = (list) => [...list].sort();

/** A visitor's page: a second browser context with no session at all (parallel lesson 8). */
const test = base.extend({
    visitor: async ({browser, baseURL}, use) => {
        const context = await browser.newContext({
            baseURL,
            storageState: {cookies: [], origins: []},
            reducedMotion: 'reduce',
        });
        await stubOutside(context);
        const page = await context.newPage();
        await use(page);
        await context.close();
    },
});

/** Answer the addresses outside the install a press follows (the Remote URL item, the help link). */
async function stubOutside(context) {
    await context.route(/^https:\/\/(docs\.)?pkp\.sfu\.ca\//, (route) =>
        route.fulfill({status: 200, contentType: 'text/html', body: '<html><head><title>stub</title></head><body>stub</body></html>'})
    );
}

/** An `asUser` page with the outside addresses stubbed. */
async function actorPage(asUser, username) {
    const context = await asUser(username);
    await stubOutside(context);
    return context.newPage();
}

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u8${scenario}omw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** A scratch press with a throwaway Press Manager (and any further users and keys). */
async function seedPress(ompApi, tag, extra = {}) {
    const {users = [], ...rest} = extra;
    await ompApi.createContext({
        tag,
        users: [{username: `${tag}mg`, givenName: 'Mona', familyName: 'Manager', email: `${tag}mg@mail.test`, roles: ['manager']}, ...users],
        ...rest,
    });
    return `${tag}mg`;
}

/** An address's path, for URL assertions on a context-relative page. */
function pathOf(page) {
    return new URL(page.url()).pathname;
}

/** A press's address with "index" in place of its path: the same page at the site's level (Rule 26c). */
function atSiteLevel(page, contextPath) {
    const url = new URL(page.url());
    url.pathname = url.pathname.replace(`/index.php/${contextPath}/`, '/index.php/index/');
    return url.toString();
}

/**
 * The access-denied page at the site's level reading "No press was found
 * that matched your request." in place of the role sentence (Rule 26c); the
 * sentence shown is the positive control for the one absent. The page's
 * heading is not read (A3).
 */
async function expectNoContextPage(page, what) {
    await expect(page, `${what}: the access-denied page`).toHaveURL(/\/index\.php\/index(\/en)?\/user\/authorizationDenied/, {timeout: T});
    await expect(page.getByText(NO_CONTEXT, {exact: true}), `${what}: its sentence`).toBeVisible({timeout: T});
    await expect(page.getByText(NO_ACCESS), `${what}: not the role sentence`).toHaveCount(0);
}

/** A username at the top right, with a number after it or not. */
const userTop = (username) => new RegExp(`^\\s*${username.replace('.', '\\.')}(\\s+\\d+)?\\s*$`);

/** Open the press's home page, press the username and return the links of the list that opens. */
async function openUserList(chrome, username) {
    const top = userTop(username);
    await chrome.goto();
    await chrome.pressTop('user', top);
    await expect(chrome.submenu('user', top)).toBeVisible();
    return chrome.submenuLinks('user', top);
}

/** The same, then "Dashboard" in the list; `landing` is the address it opens. */
async function openPublicDashboard(chrome, username, landing) {
    const links = await openUserList(chrome, username);
    await expect(links).toHaveText([/^\s*Dashboard\b/, whole('View Profile'), whole('Logout')]);
    const listed = await links.allInnerTexts();
    await links.first().click();
    await expect(chrome.page).toHaveURL(landing, {timeout: T});
    return listed.map((text) => text.trim());
}

/** What the side menu highlights and which groups are open. */
async function sideState(ed) {
    const side = await ed.sideMenu();
    return {
        highlighted: side.flatMap((e) => [...(e.selected ? [e.label] : []), ...e.items.filter((i) => i.selected).map((i) => i.label)]),
        open: side.filter((e) => e.open && e.items.length).map((e) => e.label),
    };
}

/**
 * Mark the document shown, so that a press meant to open no page can be
 * judged later: `expectSamePage()` finds the mark gone after any load, the
 * page's own address included.
 */
async function markPage(page) {
    await page.evaluate(() => { window.pkpE2eStay = window.location.pathname; });
}

/** The document `markPage()` marked is still the one shown. */
async function expectSamePage(page) {
    expect(await page.evaluate(() => window.pkpE2eStay === window.location.pathname), 'the page stayed as it was').toBe(true);
}

/** The header's name, primary menu and user menu, as read. */
async function frameOf(chrome) {
    return {name: await chrome.siteNameLink.innerText(), primary: await chrome.topTitles('primary'), user: await chrome.topTitles('user')};
}

/** The list of series in the item window (type "Series"). */
function seriesSelect(item) {
    return item.form.locator('select[name="relatedSeriesId"]');
}

/** Settings › Press › "Series": a series' arrow, "Delete", "OK"; its row goes and `kept`'s stays. */
async function deleteSeries(page, contextPath, title, kept) {
    await page.goto(`/index.php/${contextPath}/management/settings/context`);
    await page.getByRole('tab', {name: 'Series', exact: true}).click();
    const rows = page.locator('table[id^="component-grid-settings-series-"] tr.gridRow');
    const row = rows.filter({hasText: title});
    await expect(row).toHaveCount(1, {timeout: T});
    await waitForJQueryIdle(page);
    const controls = page.locator(`[id="${await row.getAttribute('id')}-control-row"]`);
    await row.locator('a.show_extras').click();
    await controls.getByRole('link', {name: 'Delete', exact: true}).click();
    await page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).click();
    await expect(row).toHaveCount(0, {timeout: T});
    await expect(rows.filter({hasText: kept})).toHaveCount(1);
    await waitForJQueryIdle(page);
}

test.describe('navigation menus & site chrome', () => {
    test('S1: a visitor moves around the seeded press', {tag: '@smoke'}, async ({visitor}) => {
        test.slow();
        const chrome = new PublicChrome(visitor, PRESS, {locale: 'en'});
        await chrome.goto();

        // The header, left to right: the name as a text link home, the
        // primary menu "Catalog", "About" without "Announcements",
        // "Search", then "Register" and "Login" (Rules 2, 15, 15a, 17, 18).
        await expect(chrome.siteNameLink).toHaveText(whole(PRESS_NAME));
        await expect(chrome.siteNameLink).toHaveClass(/is_text/);
        await expect(chrome.siteNameLink).toHaveAttribute('href', new RegExp(`/index\\.php/${PRESS}/en/index\\s*$`));
        await expect(chrome.primaryTopLinks).toHaveText(VISITOR_PRIMARY.map(whole));
        await expect(chrome.topLink('primary', 'Announcements')).toHaveCount(0);
        await expect(chrome.searchLink).toHaveText(whole('Search'));
        await expect(chrome.userTopLinks).toHaveText([whole('Register'), whole('Login')]);
        const order = await visitor.evaluate(() => {
            const parts = ['.pkp_site_name a', '#navigationPrimary', '.pkp_navigation_search_wrapper a', '#navigationUser'].map((s) => document.querySelector(s));
            return parts.every((p, i) => i === 0 || !!(parts[i - 1].compareDocumentPosition(p) & Node.DOCUMENT_POSITION_FOLLOWING));
        });
        expect(order).toBe(true);
        const home = await frameOf(chrome);

        // The "About" list, with the mouse: pointed at, it opens with the
        // five entries and closes with the pointer; pressed, it stays open
        // once the pointer has left, and Escape closes it; pressed twice, it
        // goes on showing under the pointer and closes with it (Rules 2, 16).
        const aboutList = chrome.submenu('primary', 'About');
        await markPage(visitor);
        await chrome.pointAt('primary', 'About');
        await expect(aboutList).toBeVisible();
        await expect(chrome.submenuLinks('primary', 'About')).toHaveText(ABOUT_CHILDREN.map(whole));
        await chrome.pointAway();
        await expect(aboutList).toBeHidden();
        await chrome.pressTop('primary', 'About');
        await chrome.pointAway();
        await expect(aboutList).toBeVisible();
        // lint-ok: escape Rule 16 claims the key; the theme's list (no window around it) takes it on the page
        await visitor.keyboard.press('Escape');
        await expect(aboutList).toBeHidden();
        await chrome.pressTop('primary', 'About');
        await chrome.pressTop('primary', 'About');
        await expect(aboutList).toBeVisible();
        await chrome.pointAway();
        await expect(aboutList).toBeHidden();
        await expectSamePage(visitor);

        // The same list with the keyboard: the focus alone opens nothing,
        // Enter opens it, and Tab past "Contact" closes it (Rule 16).
        await chrome.goto();
        await chrome.pointAway();
        const about = await chrome.toggleReady('primary', 'About');
        await chrome.tabTo(about);
        await expect(about).toBeFocused();
        await expect(aboutList).toBeHidden();
        await visitor.keyboard.press('Enter');
        await expect(aboutList).toBeVisible();
        await chrome.tabTo(chrome.submenuLink('primary', 'About', 'Contact'));
        await expect(aboutList).toBeVisible();
        await visitor.keyboard.press('Tab');
        await expect(aboutList).toBeHidden();

        // A page and its trail: "Home / About the Press", the last step
        // not a link (Rule 23).
        await chrome.pointAt('primary', 'About');
        await chrome.submenuLink('primary', 'About', 'About the Press').click();
        await expect(chrome.heading).toHaveText(whole('About the Press'));
        expect(await chrome.trail()).toEqual(['Home', 'About the Press']);
        await expect(chrome.currentCrumb).toHaveText(whole('About the Press'));
        await expect(chrome.breadcrumbs.getByRole('link', {name: 'About the Press'})).toHaveCount(0);
        await expect(chrome.crumbLink('Home')).toBeVisible();
        // No link of the header is marked as the page shown: none for a
        // screen reader (the trail's last step, just read, is), and each is
        // drawn as the others of its level (Rule 15c).
        await expect(chrome.header.locator('[aria-current]')).toHaveCount(0);
        await chrome.pointAway();
        const looks = await chrome.linkLooks();
        expect(looks.map((l) => l.text)).toEqual([...VISITOR_PRIMARY, ...ABOUT_CHILDREN]);
        for (const level of [0, 1]) {
            expect(new Set(looks.filter((l) => l.level === level).map((l) => l.look)).size, `one look at level ${level}`).toBe(1);
        }
        const aboutPage = await frameOf(chrome);
        // "Home" in the trail leads to the home page, which has no trail.
        await chrome.crumbLink('Home').click();
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${PRESS}/en/index$`), {timeout: T});
        await expect(chrome.main).toBeVisible();
        await expect(chrome.breadcrumbs).toHaveCount(0);

        // A narrow window: "Open Menu" in the header and no menu; pressed,
        // the menus show, "About" with its list open; "About" pressed opens
        // no page; "Open Menu" again hides the menus (Rules 15b, 16).
        const wideWindow = visitor.viewportSize();
        await visitor.setViewportSize(NARROW);
        await chrome.goto();
        await expect(chrome.openMenuButton).toBeVisible();
        await expect(chrome.primaryMenu).toBeHidden();
        await expect(chrome.userMenu).toBeHidden();
        await chrome.openMenuButton.click();
        await expect(chrome.primaryTopLinks).toHaveText(VISITOR_PRIMARY.map(whole));
        await expect(chrome.primaryMenu).toBeVisible();
        await expect(chrome.userMenu).toBeVisible();
        await expect(aboutList).toBeVisible();
        await markPage(visitor);
        await chrome.topLink('primary', 'About').click();
        await expect(aboutList).toBeVisible();
        await chrome.openMenuButton.click();
        await expect(chrome.primaryMenu).toBeHidden();
        await expect(chrome.userMenu).toBeHidden();
        await expectSamePage(visitor);
        await visitor.setViewportSize(wideWindow);

        // The skip links, on "About the Press": Tab shows each in turn;
        // Enter on "Skip to site footer", then Tab: the focus is in the
        // footer (Rule 22).
        await chrome.goto('/about');
        await expect(chrome.heading).toHaveText(whole('About the Press'));
        const skip = (label) => chrome.skipLinks.filter({hasText: whole(label)});
        await visitor.keyboard.press('Tab');
        await expect(skip('Skip to main content')).toBeFocused();
        await expect(skip('Skip to main content')).toBeVisible();
        await visitor.keyboard.press('Tab');
        await expect(skip('Skip to main navigation menu')).toBeFocused();
        await expect(skip('Skip to main navigation menu')).toBeVisible();
        await visitor.keyboard.press('Tab');
        await expect(skip('Skip to site footer')).toBeFocused();
        await expect(skip('Skip to site footer')).toBeVisible();
        await visitor.keyboard.press('Enter');
        await visitor.keyboard.press('Tab');
        await expect.poll(async () => (await chrome.focused()).inFooter).toBe(true);
        await expect(chrome.footerBrandLink).toBeFocused();

        // The footer: the application's logo, read as the OMP sentence; it
        // opens the page about the publishing software (Rule 20).
        await expect(chrome.footerBrandImage).toHaveAttribute('alt', BRAND_ALT);
        await expect(chrome.footerBrandLink).toHaveAccessibleName(BRAND_ALT);
        await chrome.footerBrandLink.click();
        await expect(chrome.heading).toHaveText(whole('About Open Monograph Press'));
        expect(pathOf(visitor)).toBe(`/index.php/${PRESS}/en/about/aboutThisPublishingSystem`);

        // "Search": the Search page, whose header has no "Search" link
        // (Rule 17).
        await chrome.searchLink.click();
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${PRESS}/en/search`));
        await expect(chrome.heading).toBeVisible();
        await expect(chrome.searchLink).toHaveCount(0);
        await expect(chrome.primaryTopLinks).toHaveText(VISITOR_PRIMARY.map(whole));
        const searchPage = await frameOf(chrome);

        // Control: the same name, primary menu and user menu on the three
        // pages (Rule 15).
        expect(aboutPage).toEqual(home);
        expect(searchPage).toEqual(home);

        // An address with no page, and the Announcements page while
        // announcements are off: the bare "404 Not Found" page (Rule 26b).
        await chrome.expectNoPage('/no-such-page');
        await chrome.expectNoPage('/announcement');
    });

    test('S2: each role\'s user menu, "Dashboard" and side menu', async ({asUser}) => {
        test.slow();
        test.setTimeout(300_000);
        const seenUserLists = {};
        const seenSides = {};

        await test.step('the Press Manager', async () => {
            const page = await actorPage(asUser, 'manager.maya');
            const chrome = new PublicChrome(page, PRESS, {locale: 'en'});
            const ed = new EditorialChrome(page);

            // The user menu. The press's name in the editorial header
            // opens its home page (Rule 27a); the header shows the username,
            // then a number; pressing it opens "Dashboard", "View Profile",
            // "Logout" and the page stays (Rules 18, 19b); "Dashboard" opens
            // the Dashboard (Rule 19a).
            await page.goto(`/index.php/${PRESS}/en/submissions`);
            await ed.waitReady();
            await expect(ed.contextTitle).toHaveText(whole(PRESS_NAME));
            await ed.contextTitle.click();
            await expect(chrome.header).toBeVisible({timeout: T});
            expect(pathOf(page)).toMatch(new RegExp(`/index\\.php/${PRESS}/en/index$`));
            const top = userTop('manager.maya');
            const username = chrome.topLink('user', top);
            await expect(chrome.userTopLinks).toHaveCount(1);
            await expect(username).toHaveText(/^\s*manager\.maya\s+\d+\s*$/);
            await expect(chrome.taskCount(username)).toHaveText(/^\s*\d+\s*$/);
            let listedTasks = Number((await chrome.taskCount(username).textContent()).trim());
            await markPage(page);
            await chrome.pressTop('user', top);
            await expect(chrome.submenu('user', top)).toBeVisible();
            await expect(chrome.submenuLinks('user', top)).toHaveText([/^\s*Dashboard\b/, whole('View Profile'), whole('Logout')]);
            await expectSamePage(page);
            seenUserLists.manager = await chrome.submenuLinks('user', top).allInnerTexts();
            await chrome.submenuLink('user', top, /^\s*Dashboard\b/).click();
            await expect(page).toHaveURL(/\/dashboard\/editorial/);

            // The narrow window: after "Open Menu" the username carries no
            // number and "Dashboard", in the list open under it, carries it;
            // the username opens no page, "Dashboard" the Dashboard (Rules
            // 16, 19a, 19b). The hidden number beside the username is the
            // same load's, so the two are compared, not an earlier read.
            const wideS2 = page.viewportSize();
            await page.setViewportSize(NARROW);
            await chrome.goto();
            await chrome.openMenuButton.click();
            await expect(username).toBeVisible();
            await expect(chrome.taskCount(username)).toBeHidden();
            await expect.poll(async () => (await username.innerText()).trim()).toBe('manager.maya');
            const narrowDashboard = chrome.submenuLink('user', top, /^\s*Dashboard\b/);
            await expect(narrowDashboard).toBeVisible();
            await expect(chrome.taskCount(narrowDashboard)).toBeVisible();
            const hiddenNumber = (await chrome.taskCount(username).textContent()).trim();
            await expect.poll(async () => (await narrowDashboard.innerText()).replace(/\s+/g, ' ').trim()).toBe(`Dashboard ${hiddenNumber}`);
            await markPage(page);
            await username.click();
            await expect(narrowDashboard).toBeVisible();
            await expectSamePage(page);
            await narrowDashboard.click();
            await expect(page).toHaveURL(/\/dashboard\/editorial/);
            await page.setViewportSize(wideS2);
            await page.reload();

            // The editorial header: the first Tab shows the two skip links;
            // the press's name at the left; the "i" icon, Tasks and the
            // initials at the right; the "i" icon opens "Learning OMP" in a
            // new tab (its name "Help" not read); the initials open "Change Language" with
            // English ticked and français, then "Edit Profile" and "Logout"
            // (Rules 27, 27a–27c, 28; Settings bullet 11).
            await ed.waitReady();
            await page.keyboard.press('Tab');
            await expect(ed.skipButtons.first()).toBeFocused();
            await expect(ed.skipButtons).toHaveText([whole('Skip to main content'), whole('Skip to main navigation menu')]);
            await expect(ed.skipButtons.nth(0)).toBeVisible();
            await expect(ed.skipButtons.nth(1)).toBeVisible();
            await expect(ed.contextTitle).toHaveText(whole(PRESS_NAME));
            await expect(ed.helpLink).toBeVisible();
            await expect(ed.tasksButton).toBeVisible();
            await expect(ed.initialsButton).toBeVisible();
            // The number after the username is the Tasks bell's number, a
            // "0" being a bell with no badge (Rule 19b). Other suites raise
            // and clear the Press Manager's tasks on the seeded press while
            // this test runs, so a difference is read again on both pages,
            // the home page in a second tab of the session.
            await expect(async () => {
                if ((await ed.tasksNumber('Tasks')) === listedTasks) return;
                const tab = await page.context().newPage();
                try {
                    const again = new PublicChrome(tab, PRESS, {locale: 'en'});
                    await again.goto();
                    listedTasks = Number((await again.taskCount(again.topLink('user', top)).textContent()).trim());
                } finally {
                    await closeTab(tab);
                }
                await page.reload();
                await ed.waitReady();
                expect(await ed.tasksNumber('Tasks'), 'the Tasks bell against the number after the username').toBe(listedTasks);
            }).toPass({timeout: 60_000});
            await expect(ed.helpLink).toHaveAttribute('target', '_blank');
            const popupPromise = page.context().waitForEvent('page');
            await ed.helpLink.click();
            const popup = await popupPromise;
            await popup.waitForURL(HELP_URL, {waitUntil: 'commit'});
            expect(popup.url()).toBe(HELP_URL);
            await closeTab(popup);
            await ed.openUserMenu();
            expect(await ed.userMenuLines()).toEqual(['Change Language', 'English', 'français', 'Edit Profile', 'Logout']);
            await expect(ed.userMenuLink('English').locator('svg')).toHaveCount(1);
            await expect(ed.userMenuLink('français').locator('svg')).toHaveCount(0);
            await ed.closeUserMenu();

            // The side menu: its entries top to bottom, "Editor Dashboard"
            // ending with "Start A New Submission", and the lines of
            // "Settings" and "Statistics" (Rule 30).
            await expect.poll(() => ed.sideLabels()).toEqual(MANAGER_SIDE);
            const side = await ed.sideMenu();
            const linesOf = (label) => side.find((e) => e.label === label).items.map((i) => i.label);
            expect(linesOf('Editor Dashboard').at(-1)).toBe(START_NEW);
            expect(linesOf('Settings')).toEqual(SETTINGS);
            expect(linesOf('Statistics')).toEqual(STATISTICS);
            for (const absent of ['Announcements', 'Institutions', 'Payments', 'Administration']) {
                expect(side.map((e) => e.label)).not.toContain(absent);
            }
            seenSides.manager = side.map((e) => e.label);

            // What it highlights: on "Settings" › "Website" the group is open
            // and the entry highlighted; on the Profile page, opened from the
            // initials, nothing is highlighted and no group is open (Rule 30).
            await ed.chooseSideEntry('Settings', 'Website');
            await expect(page).toHaveURL(/\/management\/settings\/website/);
            await ed.waitReady();
            await expect.poll(() => sideState(ed)).toEqual({highlighted: ['Website'], open: ['Settings']});
            await ed.openUserMenu();
            await ed.userMenuLink('Edit Profile').click();
            await expect(page).toHaveURL(/\/user\/profile/);
            await expect(page.getByRole('heading', {level: 1, name: 'Profile'})).toBeVisible({timeout: T});
            await ed.waitReady();
            await ed.waitSideMenu();
            await expect.poll(() => ed.sideLabels()).toEqual(MANAGER_SIDE);
            await expect.poll(() => sideState(ed)).toEqual({highlighted: [], open: []});
            await page.goto(`/index.php/${PRESS}/en/management/settings/website`);
            await ed.waitReady();

            // The "i" icon's name, in English and in French: on Settings ›
            // "Website" it shows no text and no tooltip, and is named "Help"
            // in the dark bar and in the Tasks window's strip; with French
            // chosen in the initials menu, "Aide" in both; English chosen
            // back (Rule 27b).
            await expect(ed.helpLink).toHaveAccessibleName('Help');
            expect(await ed.helpShownText()).toBe('');
            await expect(ed.helpLink).not.toHaveAttribute('title');
            let tasks = await ed.openTasks('Tasks');
            await expect(ed.stripHelpLink(tasks)).toHaveAccessibleName('Help');
            expect(await ed.helpShownText(ed.stripHelpLink(tasks))).toBe('');
            await page.reload();
            await ed.waitReady();
            await ed.openUserMenu();
            await ed.userMenuLink('français').click();
            await expect(page).toHaveURL(new RegExp(`/index\\.php/${PRESS}/fr_CA/management/settings/website`), {timeout: T});
            await ed.waitReady();
            await expect(ed.tasksBell('Tâches')).toBeVisible();
            await expect(ed.helpLink).toHaveAccessibleName('Aide');
            expect(await ed.helpShownText()).toBe('');
            tasks = await ed.openTasks('Tâches');
            await expect(ed.stripHelpLink(tasks)).toHaveAccessibleName('Aide');
            await page.reload();
            await ed.waitReady();
            await ed.openUserMenu();
            await ed.userMenuLink('English').click();
            await expect(page).toHaveURL(new RegExp(`/index\\.php/${PRESS}/en/management/settings/website`), {timeout: T});
            await ed.waitReady();
            await expect(ed.helpLink).toHaveAccessibleName('Help');
        });

        /** A role that opens the press's home page, presses the username and then "Dashboard". */
        async function viaPublicDashboard(username, landing) {
            const page = await actorPage(asUser, username);
            const chrome = new PublicChrome(page, PRESS, {locale: 'en'});
            seenUserLists[username] = await openPublicDashboard(chrome, username, landing);
            return new EditorialChrome(page);
        }

        await test.step('the Funding Coordinator (assistant)', async () => {
            const ed = await viaPublicDashboard('assistant.rita', /\/dashboard\/editorial/);
            await expect.poll(() => ed.sideLabels()).toEqual(['Editor Dashboard']);
            expect((await ed.sideGroupItems('Editor Dashboard')).at(-1)).toBe(START_NEW);
            seenSides.assistant = await ed.sideLabels();
        });

        await test.step('the Series Editor', async () => {
            // Signing in lands on the Dashboard (the landing of U22).
            const page = await actorPage(asUser, 'sectioneditor.ana');
            await page.goto(`/index.php/${PRESS}/en/submissions`);
            await expect(page).toHaveURL(/\/dashboard\/editorial/);
            const ed = new EditorialChrome(page);
            await expect.poll(() => ed.sideLabels()).toEqual(['Editor Dashboard', 'Statistics']);
            expect((await ed.sideGroupItems('Editor Dashboard')).at(-1)).toBe(START_NEW);
            expect(await ed.sideGroupItems('Statistics')).toEqual(STATISTICS.filter((s) => s !== 'Reports'));
            seenSides.sectionEditor = await ed.sideLabels();
        });

        await test.step('the Author', async () => {
            const ed = await viaPublicDashboard('author.alex', /\/dashboard\/mySubmissions/);
            await expect.poll(() => ed.sideLabels()).toEqual(['My Submissions as Author']);
            expect((await ed.sideGroupItems('My Submissions as Author')).at(-1)).toBe(START_NEW);
            seenSides.author = await ed.sideLabels();
        });

        await test.step('the Reviewer', async () => {
            const ed = await viaPublicDashboard('reviewer.julia', /\/dashboard\/reviewAssignments/);
            await expect.poll(() => ed.sideLabels()).toEqual(['My Assignments as Reviewer']);
            const lines = await ed.sideGroupItems('My Assignments as Reviewer');
            expect(lines).toContain('All assignments');
            expect(lines).not.toContain(START_NEW);
            seenSides.reviewer = await ed.sideLabels();
        });

        await test.step('the Reader', async () => {
            const ed = await viaPublicDashboard('reader.rosa', /\/user\/profile/);
            await expect.poll(() => ed.sideLabels()).toEqual(['New Submission']);
            expect(await ed.sideGroupItems('New Submission')).toEqual([]);
            seenSides.reader = await ed.sideLabels();
        });

        // Control: no username list held "Administration"; only the
        // Press Manager's side menu held "Settings", "DOIs" and "Tools"
        // (Rules 18, 30).
        for (const [who, list] of Object.entries(seenUserLists)) {
            expect(list.map((s) => s.trim()), who).not.toContain('Administration');
            expect(list.length, who).toBe(3);
        }
        for (const [who, labels] of Object.entries(seenSides)) {
            for (const entry of ['Settings', 'DOIs', 'Tools']) {
                if (who === 'manager') expect(labels, who).toContain(entry);
                else expect(labels, who).not.toContain(entry);
            }
        }
    });

    test("S3: the seeded press's Navigation tab", async ({asUser}) => {
        test.slow();
        const page = await actorPage(asUser, 'manager.maya');
        const prompts = new PagePrompts(page);
        const nav = new NavigationTab(page, PRESS, {locale: 'en'});
        await nav.goto();
        /** Both tables as installed, in no fixed order. */
        const expectTables = async () => {
            await expect.poll(async () => sorted(await nav.rowTitles('menus'))).toEqual(['Primary Navigation Menu', 'User Navigation Menu']);
            expect(await nav.menuItemsSet('Primary Navigation Menu')).toEqual(sorted([...PRIMARY_TOP, ...ABOUT_CHILDREN]));
            expect(await nav.menuItemsSet('User Navigation Menu')).toEqual(sorted(userItems('manager.maya')));
            await expect.poll(async () => sorted(await nav.rowTitles('items'))).toEqual(sorted(allItems('manager.maya')));
        };

        // The menus table: "Navigation" with "Add Menu", the two installed
        // menus and their items cells (Rules 2, 3, 3a). The items table:
        // "Navigation Menu Items" with "Add item", sixteen items: those of
        // both menus, the username item under the manager's username, and
        // "Search" (Rules 2, 10).
        await expect(nav.tableHeading('menus')).toHaveText(whole('Navigation'));
        await expect(nav.addMenuLink).toBeVisible();
        await expect(nav.tableHeading('items')).toHaveText(whole('Navigation Menu Items'));
        await expect(nav.addItemLink).toBeVisible();
        expect(allItems('manager.maya')).toHaveLength(16);
        await expectTables();

        // A row's arrow: "Edit" and "Remove" under the row (Fields).
        const controls = await nav.openRowControls('menus', 'Primary Navigation Menu');
        await expect(controls.getByRole('link', {name: 'Edit', exact: true})).toBeVisible();
        await expect(controls.getByRole('link', {name: 'Remove', exact: true})).toBeVisible();

        // The menu window: "Edit", the strip atop it, "Title", the area, the
        // two panels (Rules 2, 4, 27).
        let win = await nav.openMenu('Primary Navigation Menu');
        await expect(win.heading).toHaveText(whole('Edit'));
        await expect(win.stripHelpLink).toBeVisible();
        await expect(win.stripTasksButton).toBeVisible();
        await expect(win.stripInitialsButton).toBeVisible();
        await expect(win.titleInput).toHaveValue('Primary Navigation Menu');
        await expect(win.areaSelect.locator('option:checked')).toHaveText(whole('primary'));
        await expect(win.panelTitle('assigned')).toHaveText(whole('Assigned Menu Items'));
        await expect(win.panelTitle('unassigned')).toHaveText(whole('Unassigned Menu Items'));
        await expect.poll(() => win.outline('assigned')).toEqual(PRIMARY_OUTLINE);
        expect(sorted(await win.outline('unassigned'))).toEqual(sorted(userItems('manager.maya').concat('Search')));

        // The eye: on every item with a condition, on none of the others;
        // its notice for "Announcements" (Rules 7, 7a; item types table).
        const withEye = [...(await win.titlesWithIcon('assigned', 'eye')), ...(await win.titlesWithIcon('unassigned', 'eye'))];
        expect(sorted(withEye)).toEqual(
            sorted(['Announcements', 'About', 'About the Press', 'Privacy Statement', 'Contact', ...userItems('manager.maya')])
        );
        const eyeNotice = await win.openNotice('assigned', 'Announcements', 'eye');
        await expect(eyeNotice.getByRole('heading', {name: 'Notice', exact: true})).toBeVisible();
        await expect(eyeNotice).toContainText(ANNOUNCEMENTS_NOTICE);
        await win.closeNotice();

        // The warning: on "About", beside its eye; the username item, not in
        // this menu, carries the eye alone; its notice (Rule 7b; A13 not read).
        const withWarning = [...(await win.titlesWithIcon('assigned', 'warning')), ...(await win.titlesWithIcon('unassigned', 'warning'))];
        expect(withWarning).toEqual(['About']);
        expect(withEye).toContain('About');
        const warnNotice = await win.openNotice('assigned', 'About', 'warning');
        await expect(warnNotice.getByRole('heading', {name: 'Notice', exact: true})).toBeVisible();
        await expect(warnNotice).toContainText(WARNING_NOTICE_START);
        await win.closeNotice();

        // Unassigned, neither the username nor "Dashboard" shows a number.
        expect(await win.numberAfter('unassigned', 'manager.maya')).toBeNull();
        expect(await win.numberAfter('unassigned', 'Dashboard')).toBeNull();
        await win.cancel();

        // The user menu's window: the username item with four items under it,
        // it and "Dashboard" followed by the manager's number of unread
        // tasks, the username carrying the warning beside its eye (Rules 2,
        // 4, 4a, 7b). The number is the strip's Tasks bell's; another test
        // may give the roster's manager a task between the two reads, so a
        // difference is read again on a fresh load.
        await expect(async () => {
            await nav.goto();
            win = await nav.openMenu('User Navigation Menu');
            const bell = Number(((await win.stripTasksButton.textContent()).match(/\d+/) || ['0'])[0]);
            expect(await win.numberAfter('assigned', 'manager.maya')).toBe(bell);
            expect(await win.numberAfter('assigned', 'Dashboard')).toBe(bell);
        }).toPass({timeout: 90_000});
        expect(await win.outline('assigned')).toEqual(['Register', 'Login', 'manager.maya', ...USERNAME_CHILDREN.map((t) => `  ${t}`)]);
        expect(sorted(await win.titles('unassigned'))).toEqual(sorted([...PRIMARY_TOP, ...ABOUT_CHILDREN, 'Search']));
        expect(await win.titlesWithIcon('assigned', 'warning')).toEqual(['manager.maya']);
        expect(await win.titlesWithIcon('assigned', 'eye')).toEqual(userItems('manager.maya'));

        // Control: "Cancel" closes the window at once, with no question, and
        // both tables read as before (Rule 6a).
        await win.cancel();
        expect(prompts.seen).toEqual([]);
        await expectTables();
    });

    test('S4: put a new link in the primary menu', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('4', testInfo);
        const manager = await seedPress(ompApi, tag);
        const page = await actorPage(asUser, manager);
        const prompts = new PagePrompts(page);
        const nav = new NavigationTab(page, tag);
        const home = new PublicChrome(visitor, tag);
        await home.goto();
        await nav.goto();

        // The item: "Add item", "Save" and no "Cancel"; "Our news", "Remote
        // URL", https://pkp.sfu.ca; saved (Fields; Rule 11).
        const item = await nav.addItem();
        await expect(item.heading).toHaveText(whole('Add item'));
        await expect(item.saveButton).toBeVisible();
        await expect(item.cancelButton).toHaveCount(0);
        await item.titleInput().fill('Our news');
        await item.chooseType('Remote URL');
        await item.urlInput().fill('https://pkp.sfu.ca');
        await nav.noticeDuring(ITEM_ADDED, async () => {
            const saved = await item.save();
            expect(saved.body && saved.body.status).toBe(true);
            await item.expectClosed();
        });
        await expect(nav.row('items', 'Our news')).toHaveCount(1);

        // Outside every menu: "Our news" waits in "Unassigned Menu Items" (Rule 11).
        let win = await nav.openMenu('Primary Navigation Menu');
        await expect.poll(() => win.titles('unassigned')).toContain('Our news');
        expect(await win.titles('assigned')).not.toContain('Our news');

        // Under another item: held over "Assigned Menu Items", an empty slot
        // shows below "Catalog"; dropped there, "Our news" sits under it and
        // "Catalog" gains the red warning at once (Rules 5, 7b).
        expect(await win.titlesWithIcon('assigned', 'warning')).toEqual(['About']);
        let slots = await win.drag('unassigned', 'Our news', {slot: 'Catalog'});
        expect(slots).toEqual(['Catalog', 'Announcements']);
        await expect.poll(() => win.outline('assigned')).toEqual(['Catalog', '  Our news', ...PRIMARY_OUTLINE.slice(1)]);
        await expect(win.warningIcon('assigned', 'Catalog')).toBeVisible();

        // Two levels at most: with "Search" held, "Our news" shows no slot,
        // the top items with nothing under them do; dropped above the first
        // item, "Search" is under no other. "About" dropped in the slot of
        // "Search": its five items stand beside it, nothing under it (Rules
        // 5, 5a). "Search" first, so that "About" passes other items (Rule 5d).
        slots = await win.drag('unassigned', 'Search', {before: 'Catalog'});
        expect(slots).toEqual(['Announcements']);
        await expect.poll(async () => (await win.outline('assigned')).slice(0, 3)).toEqual(['Search', 'Catalog', '  Our news']);
        await win.drag('assigned', 'About', {slot: 'Search'});
        await expect
            .poll(() => win.outline('assigned'))
            .toEqual(['Search', '  About', ...ABOUT_CHILDREN.map((t) => `  ${t}`), 'Catalog', '  Our news', 'Announcements']);

        // Discarded with "Cancel": the window closes at once, with no
        // question, and Settings › "Workflow" in the side menu opens with no
        // leave question; back on "Navigation", the menu reads as before the
        // drags (Rules 6, 6a).
        await win.cancel();
        await new EditorialChrome(page).chooseSideEntry('Settings', 'Workflow');
        await expect(page).toHaveURL(new RegExp(`/index\\.php/${tag}/management/settings/workflow`), {timeout: T});
        await expect(page.locator('main h1, .app__page h1').first()).toBeVisible({timeout: T});
        expect(prompts.seen).toEqual([]);
        await nav.goto();
        win = await nav.openMenu('Primary Navigation Menu');
        await expect.poll(() => win.outline('assigned')).toEqual(PRIMARY_OUTLINE);
        expect(await win.titles('unassigned')).toEqual(expect.arrayContaining(['Our news', 'Search']));

        // Asked, then kept: "Our news" dragged again and the area set to
        // "None", the back arrow raises the browser's own box; "Cancel" in it
        // keeps the window as it was (Rule 6a). "primary" chosen again.
        await win.drag('unassigned', 'Our news', {slot: 'Catalog'});
        await win.areaSelect.selectOption({label: 'None'});
        prompts.dismissNext();
        await win.closeButton.click();
        await prompts.expectLast(1, {type: 'confirm', message: CHANGED_QUESTION});
        await expect(win.titleInput).toHaveValue('Primary Navigation Menu');
        await expect(win.areaSelect.locator('option:checked')).toHaveText(whole('None'));
        expect(await win.outline('assigned')).toEqual(['Catalog', '  Our news', ...PRIMARY_OUTLINE.slice(1)]);
        await win.areaSelect.selectOption({label: 'primary'});

        // Control, before "Save": the visitor's reloaded home page shows
        // "Catalog" with no list and no "Our news" (Rule 6).
        await home.reload();
        await expect(home.topLink('primary', 'Catalog')).toBeVisible();
        await expect(home.submenu('primary', 'Catalog')).toHaveCount(0);
        await expect(home.submenu('primary', 'About')).toHaveCount(1);
        await expect(home.header.getByRole('link', {name: 'Our news'})).toHaveCount(0);

        // Saved: the notice, the primary menu's cell names "Our news";
        // reopened, "Our news" is under "Catalog", which carries the red
        // warning (Rules 4, 6, 7b).
        await nav.noticeDuring(MENU_UPDATED, () => win.save());
        await expect.poll(async () => (await nav.menuItemsCell('Primary Navigation Menu')).split(', ')).toContain('Our news');
        win = await nav.openMenu('Primary Navigation Menu');
        await expect.poll(() => win.outline('assigned')).toEqual(['Catalog', '  Our news', ...PRIMARY_OUTLINE.slice(1)]);
        await expect(win.warningIcon('assigned', 'Catalog')).toBeVisible();
        await win.cancel();

        // The visitor's header: pointing at "Catalog" opens a list with
        // "Our news"; pressing "Catalog" opens no page; "Our news" leaves,
        // in the same tab, for https://pkp.sfu.ca (Rules 11, 16; item types
        // table).
        await home.reload();
        await home.pointAt('primary', 'Catalog');
        await expect(home.submenu('primary', 'Catalog')).toBeVisible();
        await expect(home.submenuLinks('primary', 'Catalog')).toHaveText([whole('Our news')]);
        await markPage(visitor);
        await home.pressTop('primary', 'Catalog');
        await home.pointAway();
        await expect(home.submenu('primary', 'Catalog')).toBeVisible();
        await expectSamePage(visitor);
        const pagesBefore = visitor.context().pages().length;
        await home.submenuLink('primary', 'Catalog', 'Our news').click();
        await visitor.waitForURL(PKP_URL, {waitUntil: 'commit'});
        expect(visitor.url()).toBe(PKP_URL);
        expect(visitor.context().pages().length).toBe(pagesBefore);

        // Edited: "Edit" window, "PKP news", saved; "Navigation Menu Items"
        // lists "PKP news" once and no longer "Our news", in no fixed place
        // (Rules 10, 11). The visitor's list holds "PKP news" after a reload
        // (Rule 11).
        const edit = await nav.editItem('Our news');
        await expect(edit.heading).toHaveText(whole('Edit'));
        await expect(edit.titleInput()).toHaveValue('Our news');
        await edit.titleInput().fill('PKP news');
        await nav.noticeDuring(ITEM_UPDATED, async () => {
            const renamed = await edit.save();
            expect(renamed.body && renamed.body.status).toBe(true);
            await edit.expectClosed();
        });
        await expect(nav.row('items', 'PKP news')).toHaveCount(1);
        await expect(nav.row('items', 'Our news')).toHaveCount(0);
        await home.goto();
        await home.pointAt('primary', 'Catalog');
        await expect(home.submenuLinks('primary', 'Catalog')).toHaveText([whole('PKP news')]);
        // The "Navigation" cell, read after a reload (A15 before it).
        await nav.goto();
        const cell = (await nav.menuItemsCell('Primary Navigation Menu')).split(', ');
        expect(cell).toContain('PKP news');
        expect(cell).not.toContain('Our news');
    });

    test('S5: the item window refuses a save', async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('5', testInfo);
        const manager = await seedPress(ompApi, tag);
        const page = await actorPage(asUser, manager);
        const prompts = new PagePrompts(page);
        const nav = new NavigationTab(page, tag);
        await nav.goto();
        const before = await nav.rowTitles('items');

        /** "Save" refused by the server: its reason at the top right, the window still open. */
        const refused = async (reason) => {
            await nav.noticeDuring(reason, async () => {
                const answer = await item.save();
                expect(answer.body && answer.body.status, reason).toBe(false);
            });
            await expect(item.form).toBeVisible();
        };

        // No title: "This field is required." under "Title", the window
        // stays; the back arrow asks in the browser's own box, and "Cancel"
        // there keeps the window and its "URL" (Fields; Rule 11a).
        let item = await nav.addItem();
        await item.chooseType('Remote URL');
        await item.urlInput().fill('https://pkp.sfu.ca');
        await item.saveButton.click();
        await expect(item.fieldErrorFor('title')).toHaveText(whole(REQUIRED));
        await expect(item.form).toBeVisible();
        prompts.dismissNext();
        await item.closeButton.click();
        await prompts.expectLast(1, {type: 'confirm', message: CHANGED_QUESTION});
        await expect(item.form).toBeVisible();
        await expect(item.urlInput()).toHaveValue('https://pkp.sfu.ca');

        // A title of spaces (Fields).
        await item.titleInput().fill('   ');
        await refused(ITEM_TITLE_BLANK);

        // No type (Fields; A12 not read).
        await item.titleInput().fill('Our page');
        await item.chooseType('Choose a type...');
        await refused(NO_TYPE);

        // No address: "This field is required." under "URL" (Fields).
        await item.chooseType('Remote URL');
        await item.urlInput().fill('');
        await item.saveButton.click();
        await expect(item.fieldErrorFor('remoteUrl')).toHaveText(whole(REQUIRED));
        await expect(item.form).toBeVisible();

        // Not a web address (Fields).
        await item.urlInput().fill('pkp.sfu.ca');
        await refused(NO_URL);

        // No path: "This field is required." under "Path" (Fields).
        await item.chooseType('Custom Page');
        await expect(item.pathInput).toHaveValue('');
        await item.saveButton.click();
        await expect(item.fieldErrorFor('path')).toHaveText(whole(REQUIRED));
        await expect(item.form).toBeVisible();

        // A path with other characters (Fields).
        await item.pathInput.fill('my page');
        await refused(BAD_PATH);

        // A path accepted, saved with Enter in "Path": the window closes, the
        // notice, "Our page" listed (Fields; Rule 11).
        await item.pathInput.fill('our-page');
        await nav.noticeDuring(ITEM_ADDED, async () => {
            const answer = await item.saveWithEnter(item.pathInput);
            expect(answer.body && answer.body.status).toBe(true);
            await item.expectClosed();
        });
        await expect(nav.row('items', 'Our page')).toHaveCount(1);

        // A path already used; the back arrow then closes the window
        // (Fields; Rule 11a). Whether the browser asks first is A18's, so a
        // box would be answered "OK" and is not counted.
        item = await nav.addItem();
        await item.titleInput().fill('Second page');
        await item.chooseType('Custom Page');
        await item.pathInput.fill('our-page');
        await refused(PATH_USED);
        await item.closeButton.click();
        await item.expectClosed();

        // Control: "Our page" once, no "Second page": no refused save
        // stored anything (Fields).
        await nav.goto();
        await expect.poll(async () => sorted(await nav.rowTitles('items'))).toEqual(sorted([...before, 'Our page']));
    });

    test('S6: add a menu, remove the primary one, and fill its area', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('6', testInfo);
        const manager = await seedPress(ompApi, tag);
        const page = await actorPage(asUser, manager);
        const prompts = new PagePrompts(page);
        const nav = new NavigationTab(page, tag);
        const home = new PublicChrome(visitor, tag);
        await home.goto();
        await nav.goto();

        // The new window: "Add Menu", area "None", every item of the press
        // unassigned, "Assigned Menu Items" blank (Fields; Rule 4).
        let win = await nav.addMenu();
        await expect(win.heading).toHaveText(whole('Add Menu'));
        await expect(win.areaSelect.locator('option:checked')).toHaveText(whole('None'));
        await expect.poll(async () => sorted(await win.titles('unassigned'))).toEqual(sorted(allItems(manager)));
        expect(await win.read('assigned')).toEqual({items: [], text: ''});

        /** "Save" refused by the server: its reason, one notice, at the top right, the window still open. */
        const refused = async (reason) => {
            await nav.noticeDuring(reason, async () => {
                const answer = await win.pressSave();
                expect(answer.body && answer.body.status, reason).toBe(false);
            });
            await expect(win.form).toBeVisible();
        };

        // No title: the message under "Title"; a title of spaces: a notice
        // (Fields).
        await win.saveButton.click();
        await expect(win.fieldErrorFor('title')).toHaveText(whole(REQUIRED));
        await expect(win.form).toBeVisible();
        await win.titleInput.fill('   ');
        await refused(MENU_TITLE_BLANK);

        // A title in use, then a title and an area in use, both reasons in
        // one notice (Fields).
        await win.titleInput.fill('Primary Navigation Menu');
        await refused(MENU_TITLE_USED);
        await win.areaSelect.selectOption({label: 'primary'});
        await refused(`${MENU_TITLE_USED} ${AREA_USED}`);

        // Asked again before closing: with the title changed and its box
        // left, the back arrow raises the browser's own box; "Cancel" in it
        // keeps the window (Rule 6a).
        await win.titleInput.fill('Footer links');
        await win.titleInput.press('Tab');
        prompts.dismissNext();
        await win.closeButton.click();
        await prompts.expectLast(1, {type: 'confirm', message: CHANGED_QUESTION});
        await expect(win.form).toBeVisible();
        await expect(win.titleInput).toHaveValue('Footer links');

        // An area in use (Fields).
        await refused(AREA_USED);

        // Saved at "None" with "Search", then "Dashboard" below it, which
        // shows its title with no number (Rule 4a): the notice, the row
        // "Footer links" reading "Search, Dashboard"; the visitor's header
        // unchanged, one "Search" (Rules 3a, 6, 8, 17).
        await win.areaSelect.selectOption({label: 'None'});
        await win.drag('unassigned', 'Search', {end: 'assigned'});
        await expect.poll(() => win.outline('assigned')).toEqual(['Search']);
        await win.drag('unassigned', 'Dashboard', {end: 'assigned'});
        await expect.poll(() => win.outline('assigned')).toEqual(['Search', 'Dashboard']);
        expect(await win.numberAfter('assigned', 'Dashboard')).toBeNull();
        await nav.noticeDuring(MENU_ADDED, () => win.save());
        await expect.poll(async () => sorted(await nav.rowTitles('menus'))).toEqual(['Footer links', 'Primary Navigation Menu', 'User Navigation Menu']);
        expect(await nav.menuItemsCell('Footer links')).toBe('Search, Dashboard');
        await home.reload();
        await expect(home.primaryTopLinks).toHaveText(VISITOR_PRIMARY.map(whole));
        await expect(home.header.getByRole('link', {name: 'Search'})).toHaveCount(1);
        await expect(home.searchLink).toBeVisible();

        // "Remove", then "Cancel": the window's question; the row stays (Rule 9).
        await nav.openRemove('menus', 'Primary Navigation Menu');
        await expect(nav.removeDialog().getByRole('heading', {name: 'Remove', exact: true})).toBeVisible();
        await expect(nav.removeDialog()).toContainText(REMOVE_QUESTION);
        await expect(nav.removeDialogButton('OK')).toBeVisible();
        await nav.removeDialogButton('Cancel').click();
        await expect(nav.removeDialog()).toHaveCount(0);
        await expect(nav.row('menus', 'Primary Navigation Menu')).toHaveCount(1);

        // Removed: the notice, the row gone, "Catalog" and "About" kept
        // as items; the visitor's header has no primary links
        // and nothing in their place, and keeps "Search" and the user menu
        // (Rules 8, 9, 15).
        await nav.openRemove('menus', 'Primary Navigation Menu');
        await nav.noticeDuring(MENU_REMOVED, () => nav.removeDialogButton('OK').click());
        await expect(nav.row('menus', 'Primary Navigation Menu')).toHaveCount(0);
        await expect.poll(async () => sorted(await nav.rowTitles('menus'))).toEqual(['Footer links', 'User Navigation Menu']);
        const items = await nav.rowTitles('items');
        for (const kept of VISITOR_PRIMARY) expect(items).toContain(kept);
        const rowLinks = home.header.locator('.pkp_navigation_primary_wrapper a');
        await home.reload();
        await expect(home.searchLink).toBeVisible();
        await expect(home.primaryTopLinks).toHaveCount(0);
        await expect(rowLinks).toHaveText([whole('Search')]);
        await expect(home.userTopLinks).toHaveText([whole('Register'), whole('Login')]);

        // The area filled again: "Footer links", opened again, shows
        // "Dashboard 0" (Rule 4a); in "primary" it stands where the primary
        // menu was: the visitor sees its "Search", then the header's own, and
        // no "Dashboard" (Rules 8, 17; item types table).
        win = await nav.openMenu('Footer links');
        await expect.poll(() => win.outline('assigned')).toEqual(['Search', 'Dashboard']);
        expect(await win.numberAfter('assigned', 'Dashboard')).toBe(0);
        await win.areaSelect.selectOption({label: 'primary'});
        await nav.noticeDuring(MENU_UPDATED, () => win.save());
        await home.reload();
        await expect(home.primaryTopLinks).toHaveText([whole('Search')]);
        await expect(rowLinks).toHaveText([whole('Search'), whole('Search')]);
        await expect(rowLinks.last()).toHaveClass(/pkp_search/);
        await expect(home.header.getByRole('link', {name: 'Dashboard'})).toHaveCount(0);

        // The Press Manager's header: from the press's name in the dark
        // bar, the primary menu reads "Search" and "Dashboard 0" in a wide
        // window (Rules 8, 19b).
        const own = new PublicChrome(page, tag);
        await new EditorialChrome(page).contextTitle.click();
        await expect(own.header).toBeVisible({timeout: T});
        await expect(own.primaryTopLinks).toHaveText([whole('Search'), /^\s*Dashboard\s+0\s*$/]);
        await expect(own.taskCount(own.topLink('primary', /^\s*Dashboard\b/))).toBeVisible();

        // Control: the seeded press's home page still shows its primary menu (Rule 1).
        const seeded = new PublicChrome(visitor, PRESS, {locale: 'en'});
        await seeded.goto();
        await expect(seeded.primaryTopLinks).toHaveText(VISITOR_PRIMARY.map(whole));
        // The back arrow's box is the only one the page raised.
        expect(prompts.count()).toBe(1);
    });

    test('S7: remove an item that has items under it', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('7', testInfo);
        const manager = await seedPress(ompApi, tag);
        const page = await actorPage(asUser, manager);
        const nav = new NavigationTab(page, tag);
        const home = new PublicChrome(visitor, tag);
        await home.goto();
        await home.pointAt('primary', 'About');
        await expect(home.submenuLinks('primary', 'About')).toHaveText(ABOUT_CHILDREN.map(whole));
        await nav.goto();

        // Removed: the question, "OK", the notice, "About" out of the table (Rule 13).
        await nav.openRemove('items', 'About');
        await expect(nav.removeDialog()).toContainText(REMOVE_QUESTION);
        await nav.noticeDuring(ITEM_REMOVED, () => nav.removeDialogButton('OK').click());
        await expect(nav.row('items', 'About')).toHaveCount(0);

        // The menu window: "Catalog" and "Announcements"
        // assigned; the five former sub-items among the unassigned (Rule 13).
        const win = await nav.openMenu('Primary Navigation Menu');
        await expect.poll(() => win.outline('assigned')).toEqual(['Catalog', 'Announcements']);
        const unassigned = await win.titles('unassigned');
        for (const child of ABOUT_CHILDREN) expect(unassigned).toContain(child);
        await win.cancel();

        // The visitor's header: "Catalog" alone, no "About", no
        // list (Rule 13).
        await home.reload();
        await expect(home.primaryTopLinks).toHaveText([whole('Catalog')]);
        await expect(home.topLink('primary', 'About')).toHaveCount(0);
        await expect(home.primaryMenu.locator('ul')).toHaveCount(0);

        // Control: the other items stay, "About the Press" and "Contact"
        // among them (Rule 13).
        const items = await nav.rowTitles('items');
        expect(sorted(items)).toEqual(sorted(allItems(manager).filter((t) => t !== 'About')));
        expect(items).toContain('About the Press');
        expect(items).toContain('Contact');

        // The "Navigation" cell, read after a reload (A15 before it).
        await nav.goto();
        expect(await nav.menuItemsSet('Primary Navigation Menu')).toEqual(['Announcements', 'Catalog']);
    });

    test('S9: the presses switcher, and a press where the user holds no role', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('9', testInfo);
        const first = `${tag}a`;
        const second = `${tag}b`;
        const third = `${tag}c`;
        const firstName = `First press ${tag}`;
        const secondName = `Second press ${tag}`;
        const thirdName = `Third press ${tag}`;
        const author = `${tag}au`;
        const thirdManager = `${tag}mg`;
        const enrol = (username, givenName, role) => ({username, givenName, familyName: 'Nine', email: `${username}@mail.test`, roles: [role]});
        await ompApi.createContext({
            tag: first,
            context: {name: {en: firstName}},
            users: [enrol(author, 'Ada', 'author'), enrol(thirdManager, 'Mona', 'author')],
        });
        await ompApi.createContext({tag: second, context: {name: {en: secondName}}});
        await ompApi.createContext({
            tag: third,
            context: {name: {en: thirdName}, enabled: false},
            users: [enrol(author, 'Ada', 'author'), enrol(thirdManager, 'Mona', 'manager')],
        });

        // No role in the second press: "View Profile" from its header
        // opens the Profile page with the editorial header and no side
        // menu; the bar: the sitemap icon, the press's name linking home,
        // the "i" icon, Tasks, the initials with "Edit Profile" and
        // "Logout" alone (Actors rows 6, 8; Rules 27, 27a, 27b, 28).
        const page = await actorPage(asUser, author);
        const pub = new PublicChrome(page, second);
        const ed = new EditorialChrome(page);
        await (await openUserList(pub, author)).filter({hasText: whole('View Profile')}).click();
        await expect(page).toHaveURL(new RegExp(`/index\\.php/${second}/user/profile`));
        await ed.waitReady();
        await expect(ed.sideNav).toHaveCount(0);
        await expect(ed.switcherButton).toBeVisible();
        await expect(ed.contextTitle).toHaveText(whole(secondName));
        await expect(ed.contextTitle).toHaveAttribute('href', new RegExp(`/index\\.php/${second}/index$`));
        await expect(ed.helpLink).toBeVisible();
        await expect(ed.tasksButton).toBeVisible();
        await ed.openUserMenu();
        expect(await ed.userMenuLines()).toEqual(['Edit Profile', 'Logout']);
        await ed.closeUserMenu();

        // The Author's switcher: the first press alone, by name, and not
        // the third, where the Author is no manager; it opens the first
        // press's My Submissions (Actors row 7; Rules 29, 29a).
        await ed.openSwitcher();
        expect(await ed.switcherNames()).toEqual([firstName]);
        await ed.switcherLink(firstName).click();
        await expect(page).toHaveURL(new RegExp(`/index\\.php/${first}/dashboard/mySubmissions`));

        // Nothing to switch to: no sitemap icon on the first press's My
        // Submissions, the Author's one other press being the third
        // (Actors row 7); control: the side menu there (Rule 30).
        await ed.waitReady();
        await expect(ed.contextTitle).toHaveText(whole(firstName));
        await expect(ed.switcher).toHaveCount(0);
        await expect.poll(() => ed.sideLabels()).toEqual(['My Submissions as Author']);
        expect((await ed.sideGroupItems('My Submissions as Author')).at(-1)).toBe(START_NEW);

        // The third press's own manager, an Author of the first: from the
        // first press's My Submissions the list holds the third alone, and
        // opens its Dashboard (Actors row 7; Rules 19a, 29a).
        const managerPage = await actorPage(asUser, thirdManager);
        const med = new EditorialChrome(managerPage);
        await openPublicDashboard(new PublicChrome(managerPage, first), thirdManager, new RegExp(`/index\\.php/${first}(/en)?/dashboard/mySubmissions`));
        await med.waitReady();
        await med.openSwitcher();
        expect(await med.switcherNames()).toEqual([thirdName]);
        await med.switcherLink(thirdName).click();
        await expect(managerPage).toHaveURL(new RegExp(`/index\\.php/${third}(/en)?/dashboard/editorial`), {timeout: T});
        await med.waitReady();
        await expect(med.contextTitle).toHaveText(whole(thirdName));

        // The Site Administrator's switcher on the first press's Settings
        // › Website: the second, the third and the seeded press, not the
        // first; the second's Settings › Website opens. From "Edit
        // Profile", the first press in the list opens its Dashboard
        // (Actors row 7; Rules 29, 29a).
        const admin = await actorPage(asUser, 'admin');
        const aed = new EditorialChrome(admin);
        /** Choose a press in the sitemap list and wait for its page at `address`. */
        const switchTo = async (path, name, address) => {
            await aed.waitReady();
            await aed.openSwitcher();
            await aed.switcherLink(name).click();
            await expect(admin).toHaveURL(new RegExp(`/index\\.php/${path}(/en)?${address}`), {timeout: T});
            await aed.waitReady();
            await expect(aed.contextTitle).toHaveText(whole(name));
        };
        await admin.goto(`/index.php/${first}/management/settings/website`);
        await aed.waitReady();
        await aed.openSwitcher();
        const names = await aed.switcherNames();
        expect(names).toEqual(expect.arrayContaining([secondName, thirdName, PRESS_NAME]));
        expect(names).not.toContain(firstName);
        await aed.switcherLink(secondName).click();
        await expect(admin).toHaveURL(new RegExp(`/index\\.php/${second}(/en)?/management/settings/website`), {timeout: T});
        await aed.waitReady();
        await expect(aed.contextTitle).toHaveText(whole(secondName));
        await aed.openUserMenu();
        await aed.userMenuLink('Edit Profile').click();
        await expect(admin).toHaveURL(/\/user\/profile/, {timeout: T});
        await switchTo(first, firstName, '/dashboard/editorial');

        // From "Tools": the second press's "Tools" (Rule 29a).
        await aed.openSideEntry('Tools');
        await expect(admin).toHaveURL(new RegExp(`/index\\.php/${first}(/en)?/management/tools`), {timeout: T});
        await switchTo(second, secondName, '/management/tools');
        await expect(admin.getByRole('heading', {level: 1, name: 'Tools', exact: true})).toBeVisible({timeout: T});

        // From another list of the Dashboard: the second press's "Active
        // submissions", then the first press, whose Dashboard opens at
        // "Assigned to me" (Rule 29a).
        await aed.chooseSideEntry('Editor Dashboard', 'Active submissions');
        await expect(admin).toHaveURL(new RegExp(`/index\\.php/${second}(/en)?/dashboard/editorial\\?currentViewId=active`), {timeout: T});
        await expect.poll(async () => (await sideState(aed)).highlighted).toEqual(['Active submissions']);
        await switchTo(first, firstName, '/dashboard/editorial\\?currentViewId=assigned-to-me');
        await expect.poll(async () => (await sideState(aed)).highlighted).toEqual(['Assigned to me']);

        // "Administration": the Site Administrator's username list on the
        // first press holds it; it opens the Administration page (Rule 18).
        const apub = new PublicChrome(admin, first);
        const adminList = await openUserList(apub, 'admin');
        await expect(adminList).toHaveText([/^\s*Dashboard\b/, whole('View Profile'), whole('Administration'), whole('Logout')]);
        await adminList.filter({hasText: whole('Administration')}).click();
        await expect(admin).toHaveURL(/\/index\.php\/index(\/en)?\/admin/);
        await expect(admin.locator('main h1, .app__page h1').first()).toHaveText(whole('Administration'));

        // A press's settings address at the site's level {OJS OMP}: the
        // first press's Settings › Website with "index" in place of its
        // path gives the Site Administrator the access-denied page reading
        // "No press was found that matched your request." (Rules 26a,
        // 26c); control: the press's own address opens Settings › Website.
        await admin.goto(`/index.php/${first}/management/settings/website`);
        await aed.waitReady();
        await expect(aed.contextTitle).toHaveText(whole(firstName));
        await expect(admin).toHaveURL(new RegExp(`/index\\.php/${first}/management/settings/website`));
        const siteLevel = atSiteLevel(admin, first);
        expect(new URL(siteLevel).pathname).toBe('/index.php/index/management/settings/website');
        await admin.goto(siteLevel);
        await expectNoContextPage(admin, 'Site Administrator');

        // The visitor opening the same address gets the site's Login page;
        // signing in there as the Author leads to the same page (Rule 26c).
        await visitor.goto(siteLevel);
        await expect(visitor).toHaveURL(/\/index\.php\/index(\/en)?\/login\b/, {timeout: T});
        const login = new LoginPage(visitor);
        await login.expectForm();
        await login.signIn(author, getPassword(author));
        await expectNoContextPage(visitor, 'Author signed in from the site\'s Login page');
    });

    test('S10: page links on a list longer than a page', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('10', testInfo);
        const author = `${tag}au`;
        const title = `Book with a PDF ${tag}`;
        const manager = await seedPress(ompApi, tag, {
            users: [{username: author, givenName: 'Ada', familyName: 'Author', email: `${author}@mail.test`, roles: ['author']}],
        });
        const book = (n, extra) => ompApi.createSubmission({tag: `${tag}b${n}`, context: tag, submitter: author, published: true, ...extra});
        await book(1, {title: `First book ${tag}`});
        await book(2, {title, publicationFormats: [{name: 'PDF', file: 'article.pdf'}]});
        await book(3, {title: `Third book ${tag}`});
        const home = new PublicChrome(visitor, tag);
        const books = visitor.locator('.cmp_monographs_list .obj_monograph_summary');

        // Control, at 25: "Catalog" lists the three books on one page,
        // with no "Previous", no "Next" and no count (Rule 24).
        await home.goto();
        await home.topLink('primary', 'Catalog').click();
        await expect(home.heading).toHaveText(whole('Catalog'));
        await expect(books).toHaveCount(3);
        await expect(home.pagination).toHaveCount(0);
        await expect(visitor.getByRole('link', {name: 'Next', exact: true})).toHaveCount(0);
        await expect(visitor.getByRole('link', {name: 'Previous', exact: true})).toHaveCount(0);

        // "Items per page" 25 and "Page links" 10 on "Lists"; 1 saved
        // (Settings bullet 14).
        const page = await actorPage(asUser, manager);
        await page.goto(`/index.php/${tag}/management/settings/website`);
        await page.locator('#setup-button').first().click();
        await page.getByRole('tab', {name: 'Lists', exact: true}).filter({visible: true}).first().click();
        const perPage = page.locator('input[name="itemsPerPage"]:visible').first();
        const pageLinks = page.locator('input[name="numPageLinks"]:visible').first();
        await expect(perPage).toHaveValue('25');
        await expect(pageLinks).toHaveValue('10');
        await perPage.fill('1');
        const form = page.locator('form').filter({has: perPage}).first();
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(form.locator('[role="status"]').filter({hasText: whole('Saved')})).toBeVisible();

        // Page by page: one book, "1-1 of 3" and "Next"; "Next":
        // "Previous", "2-2 of 3", "Next"; "Next": "Previous", "3-3 of 3";
        // "Previous": "2-2 of 3" again (Rule 24).
        await home.goto();
        await home.topLink('primary', 'Catalog').click();
        await expect(books).toHaveCount(1);
        await expect(home.pageCount()).toHaveText(whole('1-1 of 3'));
        await expect(home.nextLink).toHaveText(whole('Next'));
        await expect(home.previousLink).toHaveCount(0);
        await home.nextLink.click();
        await expect(home.pageCount()).toHaveText(whole('2-2 of 3'));
        await expect(books).toHaveCount(1);
        await expect(home.previousLink).toHaveText(whole('Previous'));
        await expect(home.nextLink).toHaveText(whole('Next'));
        await home.nextLink.click();
        await expect(home.pageCount()).toHaveText(whole('3-3 of 3'));
        await expect(books).toHaveCount(1);
        await expect(home.previousLink).toBeVisible();
        await expect(home.nextLink).toHaveCount(0);
        await home.previousLink.click();
        await expect(home.pageCount()).toHaveText(whole('2-2 of 3'));
        await expect(home.previousLink).toBeVisible();
        await expect(home.nextLink).toBeVisible();

        // The published item's page: the book, from the page of the list that
        // holds it (the list's order is not the scenario's); it has no trail,
        // where "Catalog", left a press ago, has one (Rule 23).
        await home.previousLink.click();
        await expect(home.pageCount()).toHaveText(whole('1-1 of 3'));
        const bookLink = books.getByRole('link', {name: title, exact: true});
        for (const count of ['2-2 of 3', '3-3 of 3']) {
            if (await bookLink.count()) break;
            await home.nextLink.click();
            await expect(home.pageCount()).toHaveText(whole(count));
        }
        await expect(home.breadcrumbs).toBeVisible();
        await bookLink.click();
        await expect(home.heading).toHaveText(whole(title));
        await expect(home.breadcrumbs).toHaveCount(0);

        // The PDF's page: a bar with a return arrow, the title and
        // "Download", and nothing of the frame, which the book's page, left a
        // press ago, had (Rule 15d). The bar's title is the file's name
        // (T-omp-1).
        await expect(home.header).toBeVisible();
        await home.main.locator('a.cmp_download_link').filter({hasText: whole('PDF')}).click();
        const viewer = new FileViewer(visitor);
        await expect(viewer.bar).toBeVisible({timeout: T});
        await expect(viewer.returnArrow).toBeVisible();
        await expect(viewer.title).toHaveText(whole('article.pdf'));
        await expect(viewer.download).toContainText('Download');
        await home.expectNoFrame("the PDF's page");
    });

    test('S11: the "Developed By" block', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        const tag = makeTag('11', testInfo);
        const manager = await seedPress(ompApi, tag, {plugins: {developedbyblockplugin: {enabled: true}}});

        // Control, before the save: the plugin enabled alone puts no "Open
        // Monograph Press" link in the sidebar (Rule 21).
        const chrome = new PublicChrome(visitor, tag);
        await chrome.goto();
        await expect(chrome.footerBrandLink).toBeVisible();
        await expect(chrome.developedByLink(APP_NAME)).toHaveCount(0);
        await expect(visitor.locator('.block_developed_by')).toHaveCount(0);

        // Placed: Settings › Website › "Appearance" › "Setup", the block
        // ticked in the "Sidebar" list, "Save" (Settings bullet 13).
        const page = await actorPage(asUser, manager);
        const settings = new WebsiteSettings(page, tag);
        await settings.goto();
        const setup = await settings.open('appearance-setup');
        await expect(setup.sidebar.box(DEVELOPED_BY)).not.toBeChecked();
        await setup.sidebar.box(DEVELOPED_BY).check();
        await setup.save();

        // Every page: the visitor reloads; the sidebar holds the link to
        // PKP's page about the application after the hidden heading
        // "Developed By", on the home page, "About the Press" and the
        // Search page (Rule 21).
        for (const [where, path] of [['home', ''], ['About the Press', '/about'], ['Search', '/search']]) {
            await test.step(where, async () => {
                if (path) await chrome.goto(path);
                else await chrome.reload();
                const block = chrome.sidebar.locator('.block_developed_by');
                await expect(block).toHaveCount(1);
                const link = chrome.developedByLink(APP_NAME);
                await expect(link).toBeVisible();
                await expect(link).toHaveAttribute('href', 'https://pkp.sfu.ca/omp/');
                const heading = block.getByRole('heading', {name: 'Developed By', exact: true});
                await expect(heading).toHaveCount(1);
                await expect(heading).toHaveClass(/pkp_screen_reader/);
                expect(await block.evaluate((b) => {
                    const h = b.querySelector('h2');
                    const a = b.querySelector('a');
                    return !!(h.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING);
                })).toBe(true);
            });
        }
    });

    test("S12: a Reader's first submission changes the side menu", async ({asUser, ompApi}, testInfo) => {
        test.slow();
        const tag = makeTag('12', testInfo);
        const reader = `${tag}rd`;
        await ompApi.createContext({
            tag,
            users: [{username: reader, givenName: 'Rita', familyName: 'Reader', email: `${reader}@mail.test`, roles: ['reader']}],
        });
        const page = await actorPage(asUser, reader);
        const chrome = new PublicChrome(page, tag);
        const ed = new EditorialChrome(page);

        // Before: "Dashboard" opens the Profile page, whose side menu holds
        // "New Submission" alone, not highlighted (Rules 19a, 30).
        await openPublicDashboard(chrome, reader, /\/user\/profile/);
        await ed.waitSideMenu();
        await expect.poll(() => ed.sideLabels()).toEqual(['New Submission']);
        await expect.poll(async () => (await sideState(ed)).highlighted).toEqual([]);

        // "Make a Submission": "New Submission" highlighted (Rule 30).
        await ed.openSideEntry('New Submission');
        const start = new StartSubmissionForm(page);
        await expect(start.heading).toBeVisible({timeout: T});
        await ed.waitSideMenu();
        await expect.poll(async () => (await sideState(ed)).highlighted).toEqual(['New Submission']);

        // After "Begin Submission": "My Submissions as Author", ending with
        // "Start A New Submission", in place of "New Submission", nothing
        // highlighted (Rule 30).
        await start.fill('First draft');
        await start.begin();
        await expect(page.getByRole('heading', {level: 1, name: 'Make a Submission: Details'})).toBeVisible({timeout: T});
        await ed.waitSideMenu();
        await expect.poll(() => ed.sideLabels()).toEqual(['My Submissions as Author']);
        expect((await ed.sideGroupItems('My Submissions as Author')).at(-1)).toBe(START_NEW);
        await expect.poll(async () => (await sideState(ed)).highlighted).toEqual([]);

        // "Dashboard" from now on: My Submissions; control: before "Begin
        // Submission" the same press opened the Profile page (Rule 19a).
        await openPublicDashboard(chrome, reader, /\/dashboard\/mySubmissions/);
    });

    test('S13: a menu item that leads to a series', async ({asUser, ompApi, visitor}, testInfo) => {
        test.slow();
        test.setTimeout(240_000);
        const tag = makeTag('13', testInfo);
        const bare = `${tag}b`;
        const manager = await seedPress(ompApi, tag, {
            series: [{path: 'field-guides', title: 'Field Guides'}, {path: 'lab-manuals', title: 'Lab Manuals'}],
        });
        await ompApi.createContext({
            tag: bare,
            users: [{username: manager, givenName: 'Mona', familyName: 'Manager', email: `${manager}@mail.test`, roles: ['manager']}],
        });
        const page = await actorPage(asUser, manager);
        const nav = new NavigationTab(page, tag);
        const home = new PublicChrome(visitor, tag);
        await home.goto();
        await expect(home.primaryTopLinks).toHaveText(VISITOR_PRIMARY.map(whole));
        await nav.goto();

        // The item: the type "Series" shows "Select Series", its words and
        // the press's two series; "Lab Manuals" saved (Fields; Rule 11).
        const item = await nav.addItem();
        await item.titleInput().fill('Our manuals');
        await expect(seriesSelect(item)).toBeHidden();
        await item.chooseType('Series');
        await expect(seriesSelect(item)).toBeVisible();
        await expect(item.form.getByText('Select Series', {exact: true})).toBeVisible();
        await expect(item.form.getByText('Please select the series to which you would like this menu item to link.')).toBeVisible();
        const offered = await seriesSelect(item).locator('option').allTextContents();
        expect(sorted(offered.map((text) => text.trim()))).toEqual(['Field Guides', 'Lab Manuals']);
        await seriesSelect(item).selectOption({label: 'Lab Manuals'});
        await nav.noticeDuring(ITEM_ADDED, async () => {
            const saved = await item.save();
            expect(saved.body && saved.body.status).toBe(true);
            await item.expectClosed();
        });
        await expect(nav.row('items', 'Our manuals')).toHaveCount(1);

        // In the menu: between "Catalog" and "Announcements", under neither
        // (Rules 5, 6).
        const win = await nav.openMenu('Primary Navigation Menu');
        await expect.poll(() => win.titles('unassigned')).toContain('Our manuals');
        await win.drag('unassigned', 'Our manuals', {before: 'Announcements'});
        await expect.poll(() => win.outline('assigned')).toEqual(['Catalog', 'Our manuals', ...PRIMARY_OUTLINE.slice(1)]);
        await nav.noticeDuring(MENU_UPDATED, () => win.save());

        // The visitor's header: "Catalog", "Our manuals", "About"; pressed,
        // the page of the series "Lab Manuals" (item types table).
        await home.reload();
        await expect(home.primaryTopLinks).toHaveText([whole('Catalog'), whole('Our manuals'), whole('About')]);
        await home.topLink('primary', 'Our manuals').click();
        await expect(visitor).toHaveURL(new RegExp(`/index\\.php/${tag}/catalog/series/lab-manuals$`), {timeout: T});
        await expect(home.heading).toHaveText(whole('Lab Manuals'));

        // The series deleted: the visitor's header loses "Our manuals"; the
        // items table keeps it (Rule 14c).
        await deleteSeries(page, tag, 'Lab Manuals', 'Field Guides');
        await home.goto();
        await expect(home.primaryTopLinks).toHaveText(VISITOR_PRIMARY.map(whole));
        await nav.goto();
        await expect.poll(async () => sorted(await nav.rowTitles('items'))).toEqual(sorted([...allItems(manager), 'Our manuals']));

        // Control: a press with no series and no category offers neither
        // type, where the first press, a series left, offers "Series" (item
        // types table).
        const types = async (tab) => {
            const win = await tab.addItem();
            return (await win.typeSelect.locator('option').allTextContents()).map((text) => text.trim());
        };
        const withSeries = await types(nav);
        expect(withSeries).toContain('Series');
        const bareTab = new NavigationTab(page, bare);
        await bareTab.goto();
        const without = await types(bareTab);
        expect(without).toContain('New Releases');
        expect(without).not.toContain('Series');
        expect(without).not.toContain('Category');
    });
});
