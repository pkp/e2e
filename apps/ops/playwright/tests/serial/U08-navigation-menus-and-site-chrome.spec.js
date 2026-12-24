// @ts-check
/**
 * @file playwright/tests/serial/U08-navigation-menus-and-site-chrome.spec.js
 *
 * Navigation menus & site chrome — the scenario that cannot run beside the
 * parallel OPS suite: S8 (the site's own Navigation tab) adds a site menu
 * and two site items, puts them in the site's header, removes them again
 * and renames the site's "Login" item, and the site's menus and header are
 * shared by every test that reads a site page (PRINCIPLES A7, A9). It
 * carries `@solo` and runs alone in the `ops-solo` project. It removes
 * "Site links", puts "Login" back and removes "PKP" and "Our page" before
 * it returns; the `siteNav` fixture does the same in its teardown, which
 * runs however the test ends, a timeout included (and before the test,
 * should an earlier run have been killed).
 * Spec: docs/specs/U08-navigation-menus-and-site-chrome.md
 *
 * Coverage boundaries are declared in the parallel suite's header
 * (playwright/tests/U08-navigation-menus-and-site-chrome.spec.js); this
 * file adds only:
 * - A14 🐞: the site's "Navigation Menu Type" list is not read and no item
 *   of a type with no site page is added.
 * - A27 ❓: the site's home page is read in a wide window only.
 *
 * Seeding: a scratch server (the site's pages need two contexts) and the
 * site's "Site Name" emptied through `POST site` `title: ''`, the install
 * state S8's given names ("a site with no name"). In the visitor's browser
 * context https://pkp.sfu.ca is answered by a local stub, so the press
 * follows the link and no test depends on an external service.
 */
const {test: base, expect} = require('../../support/fixtures.js');
const {whole, PublicChrome, EditorialChrome, NavigationTab} = require('../../../../../shared/playwright/pages/NavigationChromePages.js');
const {CustomPageWindow} = require('../../../../../shared/playwright/pages/CustomContentPages.js');

const T = 30_000;

const SITE = 'index';
const REMOVE_TEXT = 'Are you sure you wish to delete this item? This action cannot be undone.';
const SITE_MENU = 'Site links';
const MENU_REMOVED = 'Navigation menu was successfully removed';
const ITEM_ADDED = 'Navigation menu item was successfully added';
const ITEM_REMOVED = 'Navigation menu item was successfully removed';
const PKP = 'https://pkp.sfu.ca/';
const PAGE_TEXT = 'Welcome to our site.';
/** The site's seven installed items, the username item as "admin". */
const SITE_ITEMS = ['Register', 'Login', 'admin', 'Dashboard', 'View Profile', 'Administration', 'Logout'];

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u8${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** The user menu's top-level entry of a signed-in user. */
function userTop(username) {
    return new RegExp(`^\\s*${username.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`);
}

/** Rename an item of the tab through its "Edit" window; waits for the notice. */
async function renameItem(tab, from, to) {
    const item = await tab.editItem(from);
    await item.titleInput().fill(to);
    await tab.noticeDuring('Navigation menu item was successfully updated', () => item.save());
    await expect(item.form).toHaveCount(0);
}

/** Remove a row of the tab: "Remove", then "OK"; waits for the notice `notice`. */
async function removeRow(tab, which, title, notice) {
    await tab.openRemove(which, title);
    await tab.noticeDuring(notice, () => tab.removeDialogButton('OK').click({timeout: T}));
    await expect(tab.row(which, title)).toHaveCount(0, {timeout: T});
}

/**
 * Put the site's menus and items back as installed: no "Site links",
 * "Login" titled "Login", no "PKP", no "Our page" (PRINCIPLES A7). Each
 * step is tried whatever became of the one before; then the two tables are
 * held to the installed ones, so a site left changed is reported here and
 * not by the next test that reads it.
 */
async function restoreSite(tab) {
    const listed = async (which, title) => (await tab.row(which, title).count()) > 0;
    await tab.goto();
    if (await listed('menus', SITE_MENU)) {
        await removeRow(tab, 'menus', SITE_MENU, MENU_REMOVED).catch(() => {});
    }
    if (await listed('items', 'Sign in')) {
        await renameItem(tab, 'Sign in', 'Login').catch(() => {});
    }
    for (const title of ['PKP', 'Our page']) {
        if (await listed('items', title)) {
            await removeRow(tab, 'items', title, ITEM_REMOVED).catch(() => {});
        }
    }
    await expect.poll(() => tab.rowTitles('menus'), {message: "the site's menus put back"}).toEqual(['User Navigation Menu']);
    await expect
        .poll(async () => (await tab.rowTitles('items')).sort(), {message: "the site's items put back"})
        .toEqual([...SITE_ITEMS].sort());
}

/**
 * `visitor`: a signed-out browser page (no inherited storage state), where
 * https://pkp.sfu.ca is a local stub. `siteNav`: the site's Navigation tab
 * as the Site Administrator, once a scratch server is seeded, so that the
 * site hosts two or more contexts and offers the tab (Rule 1b); its
 * teardown puts the site back, on a page of its own.
 */
const test = base.extend({
    visitor: async ({browser, baseURL}, use) => {
        const context = await browser.newContext({baseURL, storageState: {cookies: [], origins: []}, reducedMotion: 'reduce'});
        await context.route(/^https:\/\/pkp\.sfu\.ca\//, (route) =>
            route.fulfill({status: 200, contentType: 'text/html', body: '<html><body><h1>stub</h1></body></html>'})
        );
        await use(await context.newPage());
        await context.close();
    },
    siteNav: async ({asUser, opsApi}, use, testInfo) => {
        await opsApi.createContext({tag: makeTag('s8', testInfo)});
        const context = await asUser('admin');
        await restoreSite(new NavigationTab(await context.newPage(), SITE));
        await use(new NavigationTab(await context.newPage(), SITE));
        await restoreSite(new NavigationTab(await context.newPage(), SITE));
    },
});

test.describe('navigation menus & site chrome (the site)', () => {
    test("S8: the site's own Navigation tab @solo", async ({siteNav: tab, opsApi, visitor}) => {
        test.slow();
        await opsApi.setSite({title: ''});
        const page = tab.page;
        const siteHeader = new PublicChrome(visitor, SITE, {locale: 'en'});

        // The tab: the same two tables; "User Navigation Menu" alone and
        // its seven items, the username item as "admin", no "Search"
        // (Rules 1b, 2, 10).
        await tab.goto();
        await expect(tab.tableHeading('menus')).toHaveText(whole('Navigation'));
        await expect(tab.tableHeading('items')).toHaveText(whole('Navigation Menu Items'));
        await expect(tab.addMenuLink).toBeVisible();
        await expect(tab.addItemLink).toBeVisible();
        await expect(tab.rows('menus')).toHaveCount(1);
        expect((await tab.menus()).map((m) => m.title)).toEqual(['User Navigation Menu']);
        await expect(tab.rows('items')).toHaveCount(7);
        expect((await tab.rowTitles('items')).sort()).toEqual([...SITE_ITEMS].sort());
        await expect(tab.row('items', 'Search')).toHaveCount(0);

        // The dark bar of a site with no name: at its left "Open
        // Preprint Systems" as plain text, not a link; the bar's
        // right-hand part is there (Rule 27a).
        const ed = new EditorialChrome(page);
        const barName = ed.bar.locator('.app__contextTitle');
        await expect(barName).toHaveText(whole('Open Preprint Systems'));
        expect(await barName.evaluate((e) => !!e.closest('a') || !!e.querySelector('a'))).toBe(false);
        await expect(ed.bar.getByRole('link', {name: 'Open Preprint Systems', exact: true})).toHaveCount(0);
        await expect(ed.contextTitle).toHaveCount(0);
        await expect(ed.helpLink).toBeVisible();
        await expect(ed.initialsButton).toBeVisible();

        // The menu kept: "Remove" asks; "Cancel": the row stays (Rules 1b, 9).
        const dialog = await tab.openRemove('menus', 'User Navigation Menu');
        await expect(dialog).toContainText(REMOVE_TEXT);
        await expect(dialog.getByRole('button', {name: 'OK', exact: true})).toBeVisible();
        await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        await expect(tab.removeDialog()).toHaveCount(0);
        await expect(tab.row('menus', 'User Navigation Menu')).toHaveCount(1);

        // The "Add Menu" window: headed "Add Menu", an empty "Title",
        // the area at "None" offering "primary" and "user", the
        // assigned panel's sentence, the seven items unassigned,
        // "Cancel" and "Save" (Rule 1b; Fields; the guard of the
        // retired A4).
        const add = await tab.addMenu();
        await expect(add.heading).toHaveText(whole('Add Menu'));
        await expect(add.titleInput).toBeVisible();
        await expect(add.titleInput).toHaveValue('');
        await expect(add.areaSelect.locator('option:checked')).toHaveText(whole('None'));
        await expect(add.areaSelect.locator('option')).toHaveText([whole('None'), whole('primary'), whole('user')]);
        await expect(add.panel('assigned')).toHaveText(whole('No items assigned to this menu. Drag items from Unassigned Menu Items.'));
        expect(await add.titles('assigned')).toEqual([]);
        await expect.poll(async () => (await add.titles('unassigned')).sort()).toEqual([...SITE_ITEMS].sort());
        await expect(add.cancelButton).toBeVisible();
        await expect(add.saveButton).toBeVisible();

        // A site menu added: "Site links" saved: the window closes, the
        // notice, "Navigation" lists it beside "User Navigation Menu"
        // (Rule 1b).
        await add.titleInput.fill(SITE_MENU);
        await tab.noticeDuring('Navigation menu was successfully added', () => add.save());
        await expect(add.editor).toHaveCount(0);
        await expect(tab.row('menus', SITE_MENU)).toHaveCount(1, {timeout: T});
        await expect(tab.rows('menus')).toHaveCount(2);
        expect((await tab.menus()).map((m) => m.title).sort()).toEqual([SITE_MENU, 'User Navigation Menu'].sort());

        // The installed menu's "Edit": headed "Edit", its title, the
        // seven items assigned and none unassigned; "Cancel" closes it
        // at once, no leave-page question (Rules 1b, 6).
        const controls = await tab.openRowControls('menus', 'User Navigation Menu');
        const edit = await tab.openMenuWindowBy(controls.getByRole('link', {name: 'Edit', exact: true}));
        await expect(edit.heading).toHaveText(whole('Edit'));
        await expect(edit.titleInput).toHaveValue('User Navigation Menu');
        await expect.poll(async () => (await edit.titles('assigned')).sort()).toEqual([...SITE_ITEMS].sort());
        await expect(edit.panel('unassigned')).toHaveText(whole('All items have been assigned.'));
        expect(await edit.titles('unassigned')).toEqual([]);
        await edit.cancelButton.click();
        await expect(edit.warningDialog).toHaveCount(0);
        await expect(edit.editor).toHaveCount(0);

        // An item added: "PKP", "Remote URL", https://pkp.sfu.ca: the
        // notice and the row (Rules 1b, 11; A14 not read).
        const item = await tab.addItem();
        await expect(item.heading).toHaveText(whole('Add item'));
        await item.titleInput().fill('PKP');
        await item.chooseType('Remote URL');
        await item.urlInput().fill('https://pkp.sfu.ca');
        await tab.noticeDuring(ITEM_ADDED, () => item.save());
        await expect(item.form).toHaveCount(0);
        await expect(tab.row('items', 'PKP')).toHaveCount(1);

        // Control, "PKP" saved and "Site links" not holding it yet: the
        // visitor's site home page has no "PKP" link and no primary menu
        // (Rules 2, 11).
        await siteHeader.goto();
        await expect(siteHeader.userTopLinks).toHaveText([whole('Register'), whole('Login')]);
        await expect(visitor.getByRole('link', {name: 'PKP', exact: true})).toHaveCount(0);
        await expect(siteHeader.primaryTopLinks).toHaveCount(0);

        // A page added: "Our page", "Custom Page", "our-page", its content:
        // the notice and the row (Rules 1b, 11; Fields).
        await tab.addItem();
        const custom = new CustomPageWindow(page);
        await custom.titleInput().fill('Our page');
        await custom.chooseType('Custom Page');
        await custom.pathInput.fill('our-page');
        await custom.content().type(PAGE_TEXT);
        await custom.blur(); // the French "Content" box, open over "Save", closes
        await expect(tab.notice(ITEM_ADDED)).toBeHidden(); // the one of "PKP"
        await tab.noticeDuring(ITEM_ADDED, () => custom.save());
        await expect(custom.form).toHaveCount(0);
        await expect(tab.row('items', 'Our page')).toHaveCount(1);

        // Both put in the site's header: "Site links" › "Edit", "primary",
        // the two dragged into "Assigned Menu Items", saved: the notice
        // (Rules 1b, 5, 6).
        const links = await tab.editMenu(SITE_MENU);
        await links.areaSelect.selectOption({label: 'primary'});
        await expect.poll(() => links.titles('unassigned')).toEqual(expect.arrayContaining(['PKP', 'Our page']));
        await links.drag('unassigned', 'PKP', {panel: 'assigned'});
        await expect.poll(() => links.outline('assigned')).toEqual(['PKP']);
        await links.drag('unassigned', 'Our page', {panel: 'assigned', item: 'PKP', where: 'top'});
        await expect.poll(async () => (await links.outline('assigned')).sort()).toEqual(['Our page', 'PKP']);
        await tab.noticeDuring('Navigation menu was successfully updated', () => links.save());

        // The visitor follows them: both in the row across the top; "Our
        // page" opens a page at "/our-page" with its text; back on the home
        // page, "PKP" leaves for https://pkp.sfu.ca in the same browser tab
        // (Rules 1b, 8; item types table).
        await siteHeader.reload();
        await expect(siteHeader.primaryTopLinks).toHaveCount(2);
        await expect(siteHeader.topLink('primary', 'PKP')).toBeVisible();
        await expect(siteHeader.topLink('primary', 'Our page')).toBeVisible();
        await siteHeader.topLink('primary', 'Our page').click();
        await expect(visitor).toHaveURL(/\/our-page$/, {timeout: T});
        await expect(siteHeader.main.getByText(PAGE_TEXT, {exact: true})).toBeVisible();
        await siteHeader.goto();
        const tabs = visitor.context().pages().length;
        await siteHeader.topLink('primary', 'PKP').click();
        await visitor.waitForURL(PKP, {waitUntil: 'commit'});
        expect(visitor.url()).toBe(PKP);
        expect(visitor.context().pages()).toHaveLength(tabs);

        // The site menu removed: "Remove" and "OK": the notice, and
        // "Navigation" lists "User Navigation Menu" alone again (Rules 1b,
        // 9); the visitor's site home page has neither link in its header
        // (Rule 8).
        await removeRow(tab, 'menus', SITE_MENU, MENU_REMOVED);
        await expect(tab.rows('menus')).toHaveCount(1);
        expect((await tab.menus()).map((m) => m.title)).toEqual(['User Navigation Menu']);
        await siteHeader.goto();
        await expect(siteHeader.userTopLinks).toHaveText([whole('Register'), whole('Login')]);
        await expect(siteHeader.header.getByRole('link', {name: 'PKP', exact: true})).toHaveCount(0);
        await expect(siteHeader.header.getByRole('link', {name: 'Our page', exact: true})).toHaveCount(0);
        await expect(siteHeader.primaryTopLinks).toHaveCount(0);

        // An item renamed: "Login" to "Sign in": the notice; the
        // visitor's site home page shows "Sign in" where "Login" was;
        // put back the same way (Rules 11, 18).
        await renameItem(tab, 'Login', 'Sign in');
        await siteHeader.goto();
        await expect(siteHeader.userTopLinks).toHaveText([whole('Register'), whole('Sign in')]);
        await renameItem(tab, 'Sign in', 'Login');
        await siteHeader.goto();
        await expect(siteHeader.userTopLinks).toHaveText([whole('Register'), whole('Login')]);

        // An item removed: "PKP": the notice, and it leaves the table; "Our
        // page" the same way (Rule 13).
        await removeRow(tab, 'items', 'PKP', ITEM_REMOVED);
        await expect(tab.row('items', 'Our page')).toHaveCount(1);
        await expect(tab.notice(ITEM_REMOVED)).toBeHidden(); // the one of "PKP"
        await removeRow(tab, 'items', 'Our page', ITEM_REMOVED);
        await expect(tab.rows('items')).toHaveCount(7);
        expect((await tab.rowTitles('items')).sort()).toEqual([...SITE_ITEMS].sort());

        // The Site Administrator on the site's home page, in a wide
        // window: the username at the top right carries no number;
        // pressed, its list opens, and "Dashboard" in it shows no
        // number either; the list's four entries are the control
        // (Rule 19c).
        expect((page.viewportSize() || {width: 0}).width).toBeGreaterThanOrEqual(1024);
        const adminSite = new PublicChrome(page, SITE, {locale: 'en'});
        await adminSite.goto();
        const username = adminSite.topLink('user', userTop('admin'));
        await expect(username).toHaveText(whole('admin'), {useInnerText: true});
        await expect(adminSite.taskCount(username)).toHaveCount(0);
        await adminSite.pressTop('user', userTop('admin'));
        const list = adminSite.submenuLinks('user', userTop('admin'));
        await expect(list).toHaveText([whole('Dashboard'), whole('View Profile'), whole('Administration'), whole('Logout')], {
            useInnerText: true,
        });
        const dashboard = list.filter({hasText: /^\s*Dashboard\b/});
        await expect(dashboard).toBeVisible();
        await expect(adminSite.taskCount(dashboard)).toBeHidden();
    });
});
