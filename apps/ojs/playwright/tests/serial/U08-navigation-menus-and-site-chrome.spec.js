// @ts-check
/**
 * @file playwright/tests/serial/U08-navigation-menus-and-site-chrome.spec.js
 *
 * Navigation menus & site chrome — OJS suite, the serial part: S8 (the
 * site's own Navigation tab). The other scenarios and the suite's coverage
 * boundaries are in `../U08-navigation-menus-and-site-chrome.spec.js`.
 * Spec: docs/specs/U08-navigation-menus-and-site-chrome.md
 *
 * Serial project, alone (PRINCIPLES A7, A9): the scenario adds a menu and
 * two items to the site's own, puts them in the site's header and renames
 * the site's "Login" item,
 * fleet-global state every test reading a site page (the site's home,
 * Login and Register pages) would see, so it carries `@solo` and runs by
 * itself in the `ojs-solo` project after the serial one (harness.md
 * "Project chain"). It removes its "Site links" menu, puts "Login" back
 * and removes its "PKP" and "Our page" items before it returns; the
 * `siteNav` fixture does the same in its teardown, which runs however the
 * test ends, a timeout included (spec footnote y).
 *
 * Not asserted here, by register ID: A14 🐞 (the types with no site page
 * are neither read in the list nor added), A27 ❓.
 *
 * Seeding: one scratch journal through `POST scenarios/context`, so the site
 * hosts two or more journals and offers the "Navigation" side tab (Rule 1b)
 * whatever else the install holds. The visitor is a browser context with
 * an empty storage state (patterns.md, parallel lesson 8), where
 * https://pkp.sfu.ca is answered by a route stub, so a press follows the
 * link without the test leaving the machine.
 */
const {test: base, expect} = require('../../support/fixtures.js');
const {NavigationTab, PublicChrome, EditorialChrome, whole} = require('../../../../../shared/playwright/pages/NavigationChromePages.js');
const {CustomPageWindow} = require('../../../../../shared/playwright/pages/CustomContentPages.js');

const SITE = 'index';
const T = 30_000;
const REMOVE_QUESTION = 'Are you sure you wish to delete this item? This action cannot be undone.';
const ITEM_ADDED = 'Navigation menu item was successfully added';
const ITEM_UPDATED = 'Navigation menu item was successfully updated';
const ITEM_REMOVED = 'Navigation menu item was successfully removed';
const MENU_ADDED = 'Navigation menu was successfully added';
const MENU_UPDATED = 'Navigation menu was successfully updated';
const MENU_REMOVED = 'Navigation menu was successfully removed';
const NO_ITEMS_ASSIGNED = 'No items assigned to this menu. Drag items from Unassigned Menu Items.';
const ALL_ASSIGNED = 'All items have been assigned.';
const PKP_URL = 'https://pkp.sfu.ca/';
const PAGE_TEXT = 'Welcome to our site.';
const SITE_MENU = 'Site links';
const SITE_ITEMS = ['Register', 'Login', 'admin', 'Dashboard', 'View Profile', 'Administration', 'Logout'];
const APP_NAME = 'Open Journal Systems';

const sorted = (list) => [...list].sort();

/** Remove an item of the site: "Remove", then "OK". */
async function removeItem(nav, title) {
    await nav.openRemove('items', title);
    await nav.removeDialogButton('OK').click({timeout: T});
}

/**
 * Put the site's menus and items back where a failed test left them
 * changed, then hold the two tables to the installed ones, so a site left
 * changed is reported here and not by the next test that reads it.
 */
async function restoreSite(nav) {
    const listed = async (which, title) => (await nav.row(which, title).count()) > 0;
    await nav.goto();
    if (await listed('menus', SITE_MENU)) {
        await nav.openRemove('menus', SITE_MENU).catch(() => {});
        await nav.removeDialogButton('OK').click({timeout: T}).catch(() => {});
        await expect(nav.row('menus', SITE_MENU)).toHaveCount(0, {timeout: T}).catch(() => {});
    }
    if (await listed('items', 'Sign in')) {
        await renameItem(nav, 'Sign in', 'Login').catch(() => {});
    }
    for (const title of ['PKP', 'Our page']) {
        if (await listed('items', title)) {
            await removeItem(nav, title).catch(() => {});
            await expect(nav.row('items', title)).toHaveCount(0, {timeout: T}).catch(() => {});
        }
    }
    await expect.poll(() => nav.rowTitles('menus'), {message: "the site's menus put back"}).toEqual(['User Navigation Menu']);
    await expect.poll(async () => sorted(await nav.rowTitles('items')), {message: "the site's items put back"}).toEqual(sorted(SITE_ITEMS));
}

/** Rename a site item back. */
async function renameItem(nav, from, to) {
    const item = await nav.editItem(from);
    await item.titleInput().fill(to);
    const saved = await item.save();
    await expect(item.form).toBeHidden();
    return saved;
}

/**
 * `visitor`: a visitor's page, a second browser context with no session at
 * all (parallel lesson 8). `siteNav`: the site's Navigation tab as the Site
 * Administrator; its teardown puts the site back, on a page of its own.
 */
const test = base.extend({
    visitor: async ({browser, baseURL}, use) => {
        const context = await browser.newContext({
            baseURL,
            storageState: {cookies: [], origins: []},
            reducedMotion: 'reduce',
        });
        await context.route(/^https:\/\/pkp\.sfu\.ca\//, (route) =>
            route.fulfill({status: 200, contentType: 'text/html', body: '<html><head><title>stub</title></head><body>stub</body></html>'})
        );
        const page = await context.newPage();
        await use(page);
        await context.close();
    },
    siteNav: async ({asUser}, use) => {
        const context = await asUser('admin');
        await use(new NavigationTab(await context.newPage(), SITE, {locale: 'en'}));
        await restoreSite(new NavigationTab(await context.newPage(), SITE, {locale: 'en'}));
    },
});

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u8${scenario}ojw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

test.describe('navigation menus & site chrome (the site)', () => {
    test("S8: the site's own Navigation tab @solo", async ({siteNav: nav, ojsApi, visitor}, testInfo) => {
        test.slow();
        await ojsApi.createContext({tag: makeTag('8', testInfo)});
        const page = nav.page;
        const site = new PublicChrome(visitor, SITE, {locale: 'en'});
        await site.goto();
        await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Login')]);

        // The tab: the same two tables; "User Navigation Menu" alone and
        // its seven items, no "Search" (Rules 1b, 2, 10).
        await nav.goto();
        await expect(nav.tableHeading('menus')).toHaveText(whole('Navigation'));
        await expect(nav.tableHeading('items')).toHaveText(whole('Navigation Menu Items'));
        await expect.poll(() => nav.rowTitles('menus')).toEqual(['User Navigation Menu']);
        await expect.poll(async () => sorted(await nav.rowTitles('items'))).toEqual(sorted(SITE_ITEMS));
        await expect(nav.row('items', 'Search')).toHaveCount(0);

        // The dark bar of a site with no name: "Open Journal Systems" at
        // its left as plain text, not a link; control: the "i" icon
        // beside it is a link (Rule 27a).
        const ed = new EditorialChrome(page);
        await ed.waitReady();
        await expect(ed.contextName).toHaveText(whole(APP_NAME));
        expect(await ed.contextNameIsLink()).toBe(false);
        await expect(ed.bar.getByRole('link', {name: APP_NAME})).toHaveCount(0);
        await expect(ed.helpLink).toHaveAccessibleName('Help');
        expect(await ed.contextName.evaluate((name, help) => !!(name.compareDocumentPosition(help) & Node.DOCUMENT_POSITION_FOLLOWING), await ed.helpLink.elementHandle())).toBe(true);

        // The menu kept: "Remove" asks; "Cancel": the row stays (Rules 1b, 9).
        await nav.openRemove('menus', 'User Navigation Menu');
        await expect(nav.removeDialog()).toContainText(REMOVE_QUESTION);
        await nav.removeDialogButton('Cancel').click();
        await expect(nav.removeDialog()).toHaveCount(0);
        await expect(nav.row('menus', 'User Navigation Menu')).toHaveCount(1);

        // The "Add Menu" window: "Title", the area at "None" offering
        // "primary" and "user", the assigned panel's sentence, the
        // site's seven items unassigned, "Cancel" and "Save" at its
        // foot (Rule 1b; Fields).
        const win = await nav.addMenu();
        await expect(win.heading).toHaveText(whole('Add Menu'));
        await expect(win.fieldLabel('Title')).toBeVisible();
        await expect(win.titleInput).toHaveValue('');
        await expect(win.fieldLabel('Active Theme Navigation Areas')).toBeVisible();
        await expect(win.areaSelect.locator('option:checked')).toHaveText(whole('None'));
        await expect(win.areaSelect.locator('option')).toHaveText([whole('None'), whole('primary'), whole('user')]);
        await expect(win.panelTitle('assigned')).toHaveText(whole('Assigned Menu Items'));
        await expect(win.panelTitle('unassigned')).toHaveText(whole('Unassigned Menu Items'));
        await expect.poll(async () => sorted(await win.titles('unassigned'))).toEqual(sorted(SITE_ITEMS));
        expect(await win.read('assigned')).toEqual({items: [], text: NO_ITEMS_ASSIGNED});
        await expect(win.cancelButton).toBeVisible();
        await expect(win.saveButton).toBeVisible();
        const footFollows = (a, b) => a.evaluate((x, y) => !!(x.compareDocumentPosition(y) & Node.DOCUMENT_POSITION_FOLLOWING), b);
        expect(await footFollows(win.editor, await win.cancelButton.elementHandle())).toBe(true);
        expect(await footFollows(win.cancelButton, await win.saveButton.elementHandle())).toBe(true);

        // A site menu added: "Site links" saved; the window closes, the
        // notice, "Navigation" lists it beside "User Navigation Menu"
        // (Rule 1b).
        await win.titleInput.fill(SITE_MENU);
        await nav.noticeDuring(MENU_ADDED, () => win.save());
        await expect(win.editor).toBeHidden();
        await expect.poll(async () => sorted(await nav.rowTitles('menus'))).toEqual(sorted([SITE_MENU, 'User Navigation Menu']));

        // The installed menu's "Edit": "Edit", its title, the seven items
        // assigned, the unassigned panel's sentence; "Cancel" closes it
        // at once (Rules 1b, 6).
        const edited = await nav.editMenu('User Navigation Menu');
        await expect(edited.heading).toHaveText(whole('Edit'));
        await expect(edited.titleInput).toHaveValue('User Navigation Menu');
        await expect.poll(async () => sorted(await edited.titles('assigned'))).toEqual(sorted(SITE_ITEMS));
        expect(await edited.read('unassigned')).toEqual({items: [], text: ALL_ASSIGNED});
        await edited.cancelButton.click();
        await expect(edited.editor).toBeHidden();
        await expect(edited.warningDialog).toHaveCount(0);

        // An item added: "PKP", "Remote URL", https://pkp.sfu.ca; the
        // notice, "PKP" listed (Rules 1b, 11; A14 not read).
        const item = await nav.addItem();
        await expect(item.heading).toHaveText(whole('Add item'));
        await item.titleInput().fill('PKP');
        await item.chooseType('Remote URL');
        await item.urlInput().fill('https://pkp.sfu.ca');
        const saved = await item.save();
        expect(saved.body && saved.body.status).toBe(true);
        await expect(item.form).toBeHidden();
        await expect(nav.notice(ITEM_ADDED)).toBeVisible();
        await expect(nav.row('items', 'PKP')).toHaveCount(1);

        // Control, "PKP" saved and "Site links" not holding it yet: the
        // site's home page shows no "PKP" link and no primary menu
        // (Rules 2, 11).
        await site.reload();
        await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Login')]);
        await expect(site.header.getByRole('link', {name: 'PKP', exact: true})).toHaveCount(0);
        await expect(site.primaryTopLinks).toHaveCount(0);

        // A page added: "Our page", "Custom Page", "our-page", its
        // content; the notice, "Our page" listed (Rules 1b, 11; Fields).
        await nav.addItem();
        const custom = new CustomPageWindow(page);
        await custom.titleInput().fill('Our page');
        await custom.chooseType('Custom Page');
        await custom.pathInput.fill('our-page');
        await custom.content().type(PAGE_TEXT);
        await custom.blur(); // the French "Content" box, open over "Save", closes
        await expect(nav.notice(ITEM_ADDED)).toBeHidden(); // the one of "PKP"
        await nav.noticeDuring(ITEM_ADDED, async () => {
            const pageSaved = await custom.save();
            expect(pageSaved.body && pageSaved.body.status).toBe(true);
        });
        await expect(custom.form).toBeHidden();
        await expect(nav.row('items', 'Our page')).toHaveCount(1);

        // Both put in the site's header: "Site links" › "Edit",
        // "primary", the two dragged into "Assigned Menu Items", saved;
        // the notice (Rules 1b, 5, 6).
        const links = await nav.editMenu(SITE_MENU);
        await links.areaSelect.selectOption({label: 'primary'});
        await expect.poll(() => links.titles('unassigned')).toEqual(expect.arrayContaining(['PKP', 'Our page']));
        await links.drag('unassigned', 'PKP', {panel: 'assigned'});
        await expect.poll(() => links.outline('assigned')).toEqual(['PKP']);
        await links.drag('unassigned', 'Our page', {panel: 'assigned', item: 'PKP', where: 'top'});
        await expect.poll(async () => sorted(await links.outline('assigned'))).toEqual(sorted(['PKP', 'Our page']));
        await nav.noticeDuring(MENU_UPDATED, () => links.save());

        // The visitor follows them: both in the row across the top;
        // "Our page" opens a page at "/our-page" with its text; back on
        // the home page, "PKP" leaves for https://pkp.sfu.ca in the same
        // tab (Rules 1b, 8; item types table).
        await site.reload();
        await expect(site.primaryTopLinks).toHaveCount(2);
        await expect(site.topLink('primary', 'PKP')).toBeVisible();
        await expect(site.topLink('primary', 'Our page')).toBeVisible();
        await site.topLink('primary', 'Our page').click();
        await expect(visitor).toHaveURL(/\/our-page$/, {timeout: T});
        await expect(site.main.getByText(PAGE_TEXT, {exact: true})).toBeVisible();
        await site.goto();
        const tabs = visitor.context().pages().length;
        await site.topLink('primary', 'PKP').click();
        await visitor.waitForURL(PKP_URL, {waitUntil: 'commit'});
        expect(visitor.url()).toBe(PKP_URL);
        expect(visitor.context().pages()).toHaveLength(tabs);

        // The site menu removed: "Remove", "OK"; the notice, "User
        // Navigation Menu" alone again (Rules 1b, 9); the visitor's site
        // home page has neither link in its header (Rule 8).
        await nav.openRemove('menus', SITE_MENU);
        await nav.noticeDuring(MENU_REMOVED, () => nav.removeDialogButton('OK').click());
        await expect(nav.row('menus', SITE_MENU)).toHaveCount(0);
        await expect.poll(() => nav.rowTitles('menus')).toEqual(['User Navigation Menu']);
        await site.goto();
        await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Login')]);
        await expect(site.header.getByRole('link', {name: 'PKP', exact: true})).toHaveCount(0);
        await expect(site.header.getByRole('link', {name: 'Our page', exact: true})).toHaveCount(0);
        await expect(site.primaryTopLinks).toHaveCount(0);

        // An item renamed: "Login" to "Sign in"; the visitor's site home
        // page shows "Sign in" where "Login" was (Rules 11, 18).
        const edit = await nav.editItem('Login');
        await expect(edit.heading).toHaveText(whole('Edit'));
        await edit.titleInput().fill('Sign in');
        const renamedAnswer = await edit.save();
        expect(renamedAnswer.body && renamedAnswer.body.status).toBe(true);
        await expect(edit.form).toBeHidden();
        await expect(nav.notice(ITEM_UPDATED)).toBeVisible();
        await site.reload();
        await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Sign in')]);

        // "Login" put back the same way.
        const back = await renameItem(nav, 'Sign in', 'Login');
        expect(back.body && back.body.status).toBe(true);
        await site.reload();
        await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Login')]);

        // An item removed: "PKP", "Remove", "OK"; the notice, "PKP"
        // gone; "Our page" the same way (Rule 13).
        await nav.noticeDuring(ITEM_REMOVED, () => removeItem(nav, 'PKP'));
        await expect(nav.row('items', 'PKP')).toHaveCount(0);
        await expect(nav.row('items', 'Our page')).toHaveCount(1);
        await expect(nav.notice(ITEM_REMOVED)).toBeHidden(); // the one of "PKP"
        await nav.noticeDuring(ITEM_REMOVED, () => removeItem(nav, 'Our page'));
        await expect(nav.row('items', 'Our page')).toHaveCount(0);
        await expect.poll(async () => sorted(await nav.rowTitles('items'))).toEqual(sorted(SITE_ITEMS));

        // The Site Administrator on the site's home page, a wide window:
        // the username carries no number; its list opens, and
        // "Dashboard" in it carries none either (Rule 19c).
        expect(page.viewportSize().width).toBeGreaterThanOrEqual(992);
        const own = new PublicChrome(page, SITE, {locale: 'en'});
        await own.goto();
        const adminTop = /^\s*admin\b/;
        const username = own.topLink('user', adminTop);
        await expect(own.userTopLinks).toHaveCount(1);
        await expect(username).toHaveText(whole('admin'));
        await expect(own.taskCount(username)).toHaveCount(0);
        await own.pressTop('user', adminTop);
        await expect(own.submenu('user', adminTop)).toBeVisible();
        const dashboard = own.submenuLink('user', adminTop, /^\s*Dashboard\b/);
        await expect(dashboard).toBeVisible();
        await expect(own.taskCount(dashboard)).toBeHidden();
        await expect.poll(async () => (await dashboard.innerText()).trim()).toBe('Dashboard');
        await expect.poll(async () => (await own.submenuLink('user', adminTop, 'View Profile').innerText()).trim()).toBe('View Profile');
    });
});
