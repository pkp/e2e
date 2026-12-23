// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/tests/serial/U08-navigation-menus-and-site-chrome.spec.js
 *
 * Navigation menus & site chrome — the OPS suite of stable-3_5_0, the
 * serial part: S8 (the site's own Navigation tab). The other scenarios and
 * the suite's coverage boundaries are in
 * `../U08-navigation-menus-and-site-chrome.spec.js`.
 * Spec: lines/stable-3_5_0/docs/specs/U08-navigation-menus-and-site-chrome.md
 *
 * Serial project, alone (PRINCIPLES A7, A9): the scenario adds a menu and
 * an item to the site's own menus and renames the site's "Login" item,
 * which every test reading a site page would see, so it carries `@solo` and
 * runs by itself in the `ops-solo` project after the serial one. It removes
 * "Site links" and "PKP" and puts "Login" back as its own steps; the same
 * restore runs before it starts, should an earlier run have died between
 * them, and in a `finally`.
 *
 * Deliberately NOT covered here (register IDs): ❓ and 🐞 A14, A27.
 *
 * Seeding: a scratch server (the site offers the tab only with two or more
 * servers, Rule 1b) and the site's "Site Name" emptied through `POST site`,
 * the state S8's given names ("a site with no name") and a fresh install's.
 * The visitor is a browser context with an empty storage state (patterns.md,
 * parallel lesson 8).
 */
const {test: base, expect} = require('../../support/fixtures.js');
const {PagePrompts} = require('../../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {NavigationTab, PublicChrome, EditorialChrome, whole} = require('../../../../../shared/playwright/pages/NavigationChromePages.js');

const SITE = 'index';
const T = 30_000;
const REMOVE_QUESTION = 'Are you sure you wish to delete this item? This action cannot be undone.';
const ITEM_ADDED = 'Navigation menu item was successfully added';
const ITEM_UPDATED = 'Navigation menu item was successfully updated';
const ITEM_REMOVED = 'Navigation menu item was successfully removed';
const MENU_ADDED = 'Navigation menu was successfully added';
const MENU_REMOVED = 'Navigation menu was successfully removed';
const SITE_MENU = 'Site links';
const SITE_ITEMS = ['Register', 'Login', 'admin', 'Dashboard', 'View Profile', 'Administration', 'Logout'];
const APP_NAME = 'Open Preprint Systems';

const sorted = (list) => [...list].sort();

/** A visitor's page: a second browser context with no session at all (parallel lesson 8). */
const test = base.extend({
    visitor: async ({browser, baseURL}, use) => {
        const context = await browser.newContext({
            baseURL,
            storageState: {cookies: [], origins: []},
            reducedMotion: 'reduce',
        });
        const page = await context.newPage();
        await use(page);
        await context.close();
    },
});

/** Unique per-run tag: single alphanumeric token, feature + scenario + app + worker. */
function makeTag(scenario, testInfo) {
    return `u8${scenario}opw${testInfo.parallelIndex}${Math.random().toString(36).slice(2, 8)}`;
}

/** Rename an item of the tab through its "Edit" window; the notice says so. */
async function renameItem(nav, from, to) {
    const item = await nav.editItem(from);
    await expect(item.heading).toHaveText(whole('Edit'));
    await item.titleInput().fill(to);
    await nav.noticeDuring(ITEM_UPDATED, async () => {
        const answer = await item.save();
        expect(answer.body && answer.body.status).toBe(true);
        await item.expectClosed();
    });
}

/** Put the site's menus and items back as installed: no "Site links", "Login" titled "Login", no "PKP" (PRINCIPLES A7). */
async function restoreSite(nav) {
    await nav.goto();
    if (await nav.row('menus', SITE_MENU).count()) {
        await nav.openRemove('menus', SITE_MENU);
        await nav.noticeDuring(MENU_REMOVED, () => nav.removeDialogButton('OK').click());
    }
    if (await nav.row('items', 'Sign in').count()) {
        await renameItem(nav, 'Sign in', 'Login');
    }
    if (await nav.row('items', 'PKP').count()) {
        await nav.openRemove('items', 'PKP');
        await nav.noticeDuring(ITEM_REMOVED, () => nav.removeDialogButton('OK').click());
    }
}

test.describe('navigation menus & site chrome (the site)', () => {
    test("S8: the site's own Navigation tab @solo", async ({asUser, opsApi, visitor}, testInfo) => {
        test.slow();
        await opsApi.createContext({tag: makeTag('8', testInfo)});
        await opsApi.setSite({title: ''});
        const page = await (await asUser('admin')).newPage();
        const prompts = new PagePrompts(page);
        const nav = new NavigationTab(page, SITE, {locale: 'en'});
        const site = new PublicChrome(visitor, SITE, {locale: 'en'});

        await restoreSite(nav);
        await site.goto();
        await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Login')]);
        try {
            // The tab: the same two tables; "User Navigation Menu" alone and
            // its seven items, no "Search" (Rules 1b, 2, 10).
            await nav.goto();
            await expect(nav.tableHeading('menus')).toHaveText(whole('Navigation'));
            await expect(nav.tableHeading('items')).toHaveText(whole('Navigation Menu Items'));
            await expect(nav.addMenuLink).toBeVisible();
            await expect(nav.addItemLink).toBeVisible();
            await expect.poll(() => nav.rowTitles('menus')).toEqual(['User Navigation Menu']);
            await expect.poll(async () => sorted(await nav.rowTitles('items'))).toEqual(sorted(SITE_ITEMS));
            await expect(nav.row('items', 'Search')).toHaveCount(0);

            // The dark bar of a site with no name: "Open Preprint Systems" at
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
            // "primary" and "user", "Assigned Menu Items" blank, the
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
            expect(await win.read('assigned')).toEqual({items: [], text: ''});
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
            await expect.poll(async () => sorted(await nav.rowTitles('menus'))).toEqual(sorted([SITE_MENU, 'User Navigation Menu']));

            // The installed menu's "Edit": "Edit", its title, the seven items
            // assigned, "Unassigned Menu Items" blank; "Cancel" closes it at
            // once, with no question (Rules 1b, 6a).
            const edited = await nav.editMenu('User Navigation Menu');
            await expect(edited.heading).toHaveText(whole('Edit'));
            await expect(edited.titleInput).toHaveValue('User Navigation Menu');
            await expect.poll(async () => sorted(await edited.titles('assigned'))).toEqual(sorted(SITE_ITEMS));
            expect(await edited.read('unassigned')).toEqual({items: [], text: ''});
            await edited.cancel();
            expect(prompts.seen).toEqual([]);

            // The site menu removed: "Remove", "OK"; the notice, "User
            // Navigation Menu" alone again (Rules 1b, 9).
            await nav.openRemove('menus', SITE_MENU);
            await nav.noticeDuring(MENU_REMOVED, () => nav.removeDialogButton('OK').click());
            await expect(nav.row('menus', SITE_MENU)).toHaveCount(0);
            await expect.poll(() => nav.rowTitles('menus')).toEqual(['User Navigation Menu']);

            // An item added: "PKP", "Remote URL", https://pkp.sfu.ca; the
            // notice, "PKP" listed (Rules 1b, 11; A14 not read).
            const item = await nav.addItem();
            await expect(item.heading).toHaveText(whole('Add item'));
            await item.titleInput().fill('PKP');
            await item.chooseType('Remote URL');
            await item.urlInput().fill('https://pkp.sfu.ca');
            await nav.noticeDuring(ITEM_ADDED, async () => {
                const saved = await item.save();
                expect(saved.body && saved.body.status).toBe(true);
                await item.expectClosed();
            });
            await expect(nav.row('items', 'PKP')).toHaveCount(1);

            // Control, while "PKP" exists: the site's home page shows no
            // "PKP" link, the item belonging to no menu, and no primary menu
            // (Rules 2, 11).
            await site.reload();
            await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Login')]);
            await expect(site.header.getByRole('link', {name: 'PKP', exact: true})).toHaveCount(0);
            await expect(site.primaryTopLinks).toHaveCount(0);

            // An item renamed: "Login" to "Sign in"; the visitor's site home
            // page shows "Sign in" where "Login" was (Rules 11, 18).
            await renameItem(nav, 'Login', 'Sign in');
            await site.reload();
            await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Sign in')]);

            // "Login" put back the same way.
            await renameItem(nav, 'Sign in', 'Login');
            await site.reload();
            await expect(site.userTopLinks).toHaveText([whole('Register'), whole('Login')]);

            // An item removed: "PKP", "Remove", "OK"; the notice, "PKP" gone (Rule 13).
            await nav.openRemove('items', 'PKP');
            await nav.noticeDuring(ITEM_REMOVED, () => nav.removeDialogButton('OK').click());
            await expect(nav.row('items', 'PKP')).toHaveCount(0);
            await expect.poll(async () => sorted(await nav.rowTitles('items'))).toEqual(sorted(SITE_ITEMS));

            // The Site Administrator on the site's home page, a wide window:
            // the username carries no number; its list opens, and
            // "Dashboard" in it carries none either (Rules 19b, 19c).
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
        } finally {
            await restoreSite(nav);
        }
    });
});
