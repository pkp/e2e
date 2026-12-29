/**
 * @file shared/playwright/pages/NavigationChromePages.js
 *
 * Page objects for U08 "Navigation menus & site chrome" on stable-3_5_0
 * (lines/stable-3_5_0/docs/specs/U08-navigation-menus-and-site-chrome.md),
 * shared by the OJS, OMP and OPS suites. App-neutral: every on-screen word
 * that differs per app ("Catalog" / "Archives", "About the Press", "Learning OMP") is passed
 * in by the suite; the locators here are the markup the three apps share
 * (lib/pkp templates, the default theme and the ui-library components,
 * byte-identical in the three checkouts per the spec's footnotes).
 *
 * Surfaces:
 * - NavigationTab — Settings › Website › "Setup" › "Navigation" (and the
 *   site's Administration › "Site Settings" › "Site Setup" › "Navigation"):
 *   the "Navigation" and "Navigation Menu Items" tables, a row's "Settings"
 *   arrow and its "Edit" / "Remove", the "Remove" confirmation, the notices
 *   at the top right.
 * - MenuWindow — the menu window (legacy AjaxModal form
 *   #navigationMenuForm): "Title", "Active Theme Navigation Areas", the two
 *   panels (jQuery UI sortables) and `drag()`, the eye and warning icons with
 *   their "Notice", "Save" / "Cancel", the back arrow ("Close"), the strip
 *   atop the window.
 * - ItemWindow — the item window (legacy AjaxModal form
 *   #navigationMenuItemsForm): "Title", "Navigation Menu Type", "URL",
 *   "Path", "Save" and its back arrow ("Close"). What the browser's own box
 *   asks when either window is left is read with `PagePrompts`
 *   (TasksDiscussionsPages.js) and answered there.
 * - PublicChrome — a public page's frame: the name or logo, the primary
 *   menu and its lists, "Search", the user menu, skip links, breadcrumbs,
 *   the footer's logo, page links, the sidebar's "Developed By" block; and
 *   the bare "404 Not Found" page, which has none of it.
 * - FileViewer — the page a published PDF opens on (Rule 15d).
 * - EditorialChrome — an editorial screen's frame: the dark bar (skip
 *   links, journals switcher, journal name, the "i" help link, Tasks, the
 *   initials and their menu) and the side menu.
 * - StartSubmissionForm — "Make a Submission", filled as far as "Begin
 *   Submission" needs, whatever the context asks.
 *
 * DOM shapes confirmed against the running apps by the U08 claim check
 * (.reports/U08-stable-3_5_0/screen-notes.md, the kept scripts under
 * lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/).
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('./BasePage.js');
const {waitForJQueryIdle, waitForLegacyFormSettled, pastLegacyModalCleanup} = require('../support/legacy.js');
const {waitForEditorReady} = require('../support/richtext.js');
const {motionEnded} = require('../support/motion.js');

const T = 30_000;

/** Escape a string for a RegExp. */
function esc(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A whole-text matcher that tolerates the templates' surrounding whitespace. */
function whole(text) {
    return new RegExp(`^\\s*${esc(text)}\\s*$`);
}

/** Text with runs of white space collapsed. */
function flat(text) {
    return (text || '').replace(/\s+/g, ' ').trim();
}

/** A context-relative address: '/index.php/<path>[/<locale>]<pathname>'. */
function contextAddress(contextPath, locale, pathname = '') {
    return `/index.php/${contextPath}${locale ? `/${locale}` : ''}${pathname}`;
}

// ---------------------------------------------------------------------------
// The Navigation tab
// ---------------------------------------------------------------------------

const MENUS_GRID = 'table[id^="component-grid-navigationmenus-navigationmenusgrid-"]';
const ITEMS_GRID = 'table[id^="component-grid-navigationmenus-navigationmenuitemsgrid-"]';

class NavigationTab extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath the journal's path, or 'index' for the site's own tab
     * @param {{locale?: string}} [options] a locale segment for a multilingual context
     */
    constructor(page, contextPath, {locale = ''} = {}) {
        super(page);
        this.contextPath = contextPath;
        this.locale = locale;
        this.isSite = contextPath === 'index';
        this.menusTable = page.locator(`${MENUS_GRID}:visible`).first();
        this.itemsTable = page.locator(`${ITEMS_GRID}:visible`).first();
        this.addMenuLink = page.getByRole('link', {name: 'Add Menu', exact: true});
        this.addItemLink = page.getByRole('link', {name: 'Add item', exact: true});
    }

    /** The tab's address: the journal's Website settings, or the site's settings. */
    url() {
        return this.isSite
            ? contextAddress('index', this.locale, '/admin/settings')
            : contextAddress(this.contextPath, this.locale, '/management/settings/website#setup/navigationMenus');
    }

    /**
     * Open the tab and wait for both tables, leaving the page first: from
     * the tab itself the address differs after the "#" alone or not at all,
     * and would load nothing (patterns.md, locator pitfall 17). The site's
     * tab is reached through "Site Setup" › "Navigation" (pitfall 2).
     */
    async goto() {
        await this.page.goto('about:blank');
        await this.page.goto(this.url());
        if (this.isSite) {
            await this.page.locator('#setup-button').first().click();
            await this.page.locator('#nav-button').click();
        }
        await expect(this.menusTable).toBeVisible({timeout: T});
        await expect(this.itemsTable).toBeVisible({timeout: T});
        await waitForJQueryIdle(this.page);
    }

    /** The "Navigation" table's heading and the "Navigation Menu Items" one's, by their grid wrappers. */
    tableHeading(which) {
        const table = which === 'menus' ? this.menusTable : this.itemsTable;
        return table.locator('xpath=ancestor::div[contains(@class,"pkp_controllers_grid")][1]').locator('.header h4, h4').first();
    }

    /** A table's rows (menus or items). */
    rows(which) {
        return (which === 'menus' ? this.menusTable : this.itemsTable).locator('tr.gridRow');
    }

    /** A row by its title (the title cell, the arrow's hidden "Settings" word tolerated). */
    row(which, title) {
        const cell = this.page.locator('td').first().filter({hasText: new RegExp(`^\\s*(Settings\\s*)?${esc(title)}\\s*$`)});
        return this.rows(which).filter({has: cell});
    }

    /**
     * The rows' title cells as read, top to bottom (the arrow's word and any
     * inline script stripped). Read through `expect.poll`: the tables load
     * by XHR (patterns.md, parallel lesson 14).
     */
    async rowTitles(which) {
        return this.rows(which).evaluateAll((trs) =>
            trs.map((tr) => {
                const td = tr.querySelector('td');
                const clone = td.cloneNode(true);
                clone.querySelectorAll('a.show_extras, a.hide_extras, script, .pkp_screen_reader').forEach((n) => n.remove());
                return clone.textContent.replace(/\s+/g, ' ').trim();
            })
        );
    }

    /** The "Navigation Menu Items" cell of a menu's row, as read. */
    async menuItemsCell(title) {
        const row = this.row('menus', title);
        await expect(row).toHaveCount(1, {timeout: T});
        return row.locator('td').nth(1).evaluate((td) => {
            const clone = td.cloneNode(true);
            clone.querySelectorAll('script').forEach((n) => n.remove());
            return clone.textContent.replace(/\s+/g, ' ').trim();
        });
    }

    /**
     * The "Navigation Menu Items" cell's items, sorted. The cell lists them
     * in no fixed order: the app orders the menu's assignments by `seq`,
     * which restarts under each parent, so a top item ties with a child
     * (`NavigationMenuItemDAO::getByMenuId()`; fix list B, flake-s26).
     */
    async menuItemsSet(title) {
        return (await this.menuItemsCell(title)).split(', ').sort();
    }

    /**
     * `menus()` as a comparison without order: the rows sorted by title and
     * each items cell split and sorted (the menus grid has no ORDER BY, and
     * the cells order as `menuItemsSet` says).
     */
    async menuSets() {
        return (await this.menus())
            .map((m) => ({title: m.title, items: m.items ? m.items.split(', ').sort() : []}))
            .sort((a, b) => (a.title < b.title ? -1 : a.title > b.title ? 1 : 0));
    }

    /**
     * The "Navigation" table as data, top to bottom: each row's title (read
     * as `rowTitles` reads it) and its "Navigation Menu Items" cell (read as
     * `menuItemsCell` reads it).
     */
    async menus() {
        return this.rows('menus').evaluateAll((trs) =>
            trs.map((tr) => {
                const read = (td, strip) => {
                    if (!td) return null;
                    const clone = td.cloneNode(true);
                    clone.querySelectorAll(strip).forEach((n) => n.remove());
                    return clone.textContent.replace(/\s+/g, ' ').trim();
                };
                const tds = tr.querySelectorAll('td');
                return {
                    title: read(tds[0], 'a.show_extras, a.hide_extras, script, .pkp_screen_reader'),
                    items: read(tds[1], 'script'),
                };
            })
        );
    }

    /**
     * Run `action` with a wait for the notice `text` already armed, so a
     * notice raised during the action is caught even when the action's own
     * waits outlive it (it goes after about five seconds).
     */
    async noticeDuring(text, action, {timeout = T} = {}) {
        const seen = expect(this.notice(text)).toBeVisible({timeout});
        seen.catch(() => {});
        await action();
        await seen;
    }

    /** A menu row's title link (it opens the menu's "Edit" window). */
    menuTitleLink(title) {
        return this.row('menus', title).getByRole('link', {name: title, exact: true});
    }

    /** The "Settings" arrow at a row's left. */
    rowArrow(which, title) {
        return this.row(which, title).locator('a.show_extras');
    }

    /** The links revealed under a row by its arrow (the NEXT `tr`, patterns.md pitfall 10). */
    async rowControls(which, title) {
        const row = this.row(which, title);
        await expect(row).toHaveCount(1, {timeout: T});
        const id = await row.getAttribute('id');
        return this.page.locator(`[id="${id}-control-row"]`);
    }

    /** Press a row's arrow (once: a second press on an opened arrow hangs), then return its controls. */
    async openRowControls(which, title) {
        const controls = await this.rowControls(which, title);
        const arrow = this.rowArrow(which, title);
        if (await arrow.count()) {
            await arrow.first().click();
        }
        await expect(controls.getByRole('link', {name: 'Edit', exact: true})).toBeVisible({timeout: T});
        return controls;
    }

    /** A row's "Edit" or "Remove", arrow pressed first. */
    async rowAction(which, title, action) {
        const controls = await this.openRowControls(which, title);
        await controls.getByRole('link', {name: action, exact: true}).click();
    }

    /** The "Remove" confirmation window. */
    removeDialog() {
        return this.page
            .locator('[role="dialog"]:visible, [role="alertdialog"]:visible, [data-cy="dialog"]:visible')
            .filter({hasText: 'Are you sure you wish to delete this item?'})
            .last();
    }

    /**
     * A row's "Remove", pressed until the "Remove" window shows: right after
     * a dialog closed, the modal store still holds its slot and swallows a
     * press (patterns.md pitfall 4).
     */
    async openRemove(which, title) {
        const controls = await this.openRowControls(which, title);
        const dialog = this.removeDialog();
        await expect(async () => {
            if (!(await dialog.isVisible())) {
                await controls.getByRole('link', {name: 'Remove', exact: true}).click({timeout: 5_000});
            }
            await expect(dialog).toBeVisible({timeout: 3_000});
        }).toPass({timeout: T});
        return dialog;
    }

    /** A button ("OK", "Cancel") of the "Remove" window. */
    removeDialogButton(name) {
        const dialog = this.removeDialog();
        return dialog.getByRole('button', {name, exact: true}).or(dialog.getByRole('link', {name, exact: true})).first();
    }

    /**
     * A notice at the top right, by its whole text: a refusal of the menu
     * window with two reasons is one notice carrying both sentences, so a
     * part of it is not that reason's own notice.
     */
    notice(text) {
        const words = text.trim().split(/\s+/).map(esc).join('\\s+');
        // After the words comes the notice's own closing button ("×", "Close").
        return this.page.locator('.app__notifications .pkpNotification').filter({hasText: new RegExp(`^\\s*${words}\\s*(×|$)`)}).first();
    }

    /**
     * Press a link that opens the menu window until the window shows: right
     * after a window closed, a legacy link action can still be `disabled`
     * or its table redrawing, and the press is lost.
     */
    async openMenuWindowBy(link) {
        const win = new MenuWindow(this.page);
        await expect(async () => {
            if (!(await win.titleInput.isVisible())) {
                await link.click({timeout: 5_000});
            }
            await expect(win.titleInput).toBeVisible({timeout: 3_000});
        }).toPass({timeout: T});
        await win.waitOpen();
        return win;
    }

    /** Open a menu's "Edit" window by its title link. */
    async openMenu(title) {
        return this.openMenuWindowBy(this.menuTitleLink(title));
    }

    /** "Add Menu": the empty menu window. */
    async addMenu() {
        return this.openMenuWindowBy(this.addMenuLink);
    }

    /** A menu's "Edit" under its "Settings" arrow: the menu window. */
    async editMenu(title) {
        const controls = await this.openRowControls('menus', title);
        return this.openMenuWindowBy(controls.getByRole('link', {name: 'Edit', exact: true}));
    }

    /**
     * Press a link that opens the item window until the window shows: right
     * after a window closed, a legacy link action can still be `disabled`
     * or its table redrawing, and the press is lost.
     */
    async openItemWindowBy(link) {
        const win = new ItemWindow(this.page);
        await expect(async () => {
            if (!(await win.typeSelect.isVisible())) {
                await link.click({timeout: 5_000});
            }
            await expect(win.typeSelect).toBeVisible({timeout: 3_000});
        }).toPass({timeout: T});
        await win.waitOpen();
        return win;
    }

    /** "Add item": the item window. */
    async addItem() {
        return this.openItemWindowBy(this.addItemLink);
    }

    /** An item's "Edit": the item window. */
    async editItem(title) {
        const controls = await this.openRowControls('items', title);
        return this.openItemWindowBy(controls.getByRole('link', {name: 'Edit', exact: true}));
    }
}

// ---------------------------------------------------------------------------
// The menu window
// ---------------------------------------------------------------------------

/** The drag's window height: both panels of an installed journal fit, so nothing scrolls under the pointer. */
const DRAG_HEIGHT = 1600;

/** The browser's box when a changed window is left ("The data on this form has changed. …"). */
const CHANGED_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';

class MenuWindow extends BasePage {
    constructor(page) {
        super(page);
        this.form = page.locator('form#navigationMenuForm:visible').first();
        // The two panels' box, the window's landmark: shown while the window is open.
        this.editor = this.form.locator('#pkpNavManagement');
        this.root = page.locator('[role="dialog"]').filter({has: page.locator('form#navigationMenuForm')}).last();
        this.heading = this.root.locator('h1, h2').first();
        this.titleInput = this.form.locator('input[name="title"]');
        this.areaSelect = this.form.locator('select[name="areaName"]');
        this.assignedPanel = this.form.locator('#pkpNavAssigned');
        this.unassignedPanel = this.form.locator('#pkpNavUnassigned');
        this.saveButton = this.form.getByRole('button', {name: 'Save', exact: true});
        this.cancelButton = this.form.getByRole('link', {name: 'Cancel', exact: true});
        /** The back arrow at the window's top. */
        this.closeButton = this.root.getByRole('button', {name: 'Close', exact: true});
        // The strip atop the window (Rule 27).
        this.stripHelpLink = this.root.locator('a[target="_blank"]').first();
        this.stripTasksButton = this.root.getByRole('button', {name: /^Tasks/});
        this.stripInitialsButton = this.root.locator('[data-cy="app-user-nav"] button').first();
        // The window "Notice" an item's icon opens.
        this.noticeDialog = page.getByRole('dialog', {name: 'Notice', exact: true});
        this.noticeOk = this.noticeDialog.getByRole('button', {name: 'OK', exact: true});
    }

    async waitOpen() {
        await expect(this.titleInput).toBeVisible({timeout: T});
        await expect(this.editor).toBeVisible({timeout: T});
        await waitForLegacyFormSettled(this.page, this.root);
        // The form's script made the panels sortable: a press or a drag before that is lost.
        await expect(this.assignedPanel).toHaveClass(/\bui-sortable\b/, {timeout: T});
    }

    /** A panel's list ('assigned' | 'unassigned'). */
    panel(which) {
        return which === 'assigned' ? this.assignedPanel : this.unassignedPanel;
    }

    /** A panel's title ("Assigned Menu Items", "Unassigned Menu Items"), above its list. */
    panelTitle(which) {
        return this.panel(which).locator('xpath=preceding-sibling::*[1]');
    }

    /** A field's label in the window's form ("Title", "Active Theme Navigation Areas"), by its opening words. */
    fieldLabel(label) {
        return this.form.locator('label, legend, .label').filter({hasText: new RegExp(`^\\s*${esc(label)}`)}).first();
    }

    /** An item of a panel by its title, a number after the title (Rule 4a) or not. */
    item(which, title) {
        const words = this.page.locator(':scope > .item .item_title').filter({hasText: new RegExp(`^\\s*${esc(title)}(\\s+\\d+)?\\s*$`)});
        return this.panel(which).locator('li').filter({has: words}).last();
    }

    /** An item's crossed-out eye (its condition icon). */
    eyeIcon(which, title) {
        return this.item(which, title).locator('> .item .btnConditionalDisplay');
    }

    /** An item's red warning icon. */
    warningIcon(which, title) {
        return this.item(which, title).locator('> .item .btnSubmenuWarning');
    }

    /** Press an item's icon ('eye' | 'warning') and wait for the window "Notice". */
    async openNotice(which, title, kind) {
        await (kind === 'eye' ? this.eyeIcon(which, title) : this.warningIcon(which, title)).click();
        await expect(this.noticeDialog).toBeVisible({timeout: T});
        await expect(this.noticeOk).toBeVisible({timeout: T});
        return this.noticeDialog;
    }

    /** Press "OK" in the window "Notice" and wait until it is gone, its opener's cleanup included. */
    async closeNotice() {
        await this.noticeOk.click();
        await expect(this.noticeDialog).toHaveCount(0, {timeout: T});
        await pastLegacyModalCleanup(this.page);
    }

    /**
     * A panel as data, top to bottom: each item's `title` (its words without
     * the number after them), `number` (that number, null with none),
     * `level` (0 or 1) and `icons` ('warning' | 'eye'); `text` is the
     * panel's words when it holds no item ('' for a blank panel). Read
     * through `expect.poll`.
     */
    async read(which) {
        return this.panel(which).evaluate((panel) => {
            const items = [];
            const walk = (list, level) => {
                for (const li of list.children) {
                    const item = li.querySelector(':scope > .item');
                    if (!item) continue;
                    const words = item.querySelector('.item_title').textContent.replace(/\s+/g, ' ').trim();
                    const m = words.match(/^(.*\S) (\d+)$/);
                    items.push({
                        title: m ? m[1] : words,
                        number: m ? Number(m[2]) : null,
                        level,
                        icons: [...item.querySelectorAll('.item_buttons button')].map((b) => (b.classList.contains('btnSubmenuWarning') ? 'warning' : 'eye')),
                    });
                    const nested = li.querySelector(':scope > ul');
                    if (nested) walk(nested, level + 1);
                }
            };
            walk(panel, 0);
            return {items, text: items.length ? null : panel.innerText.replace(/\s+/g, ' ').trim()};
        });
    }

    /** A panel's items as "title" (level 0) or "  title" (level 1), top to bottom, the numbers left out. */
    async outline(which) {
        const {items} = await this.read(which);
        return items.map((i) => `${'  '.repeat(i.level)}${i.title}`);
    }

    /** A panel's item titles, in order, the numbers left out. */
    async titles(which) {
        return (await this.read(which)).items.map((i) => i.title);
    }

    /** The number after an item's title (Rule 4a), null when it shows its title alone. */
    async numberAfter(which, title) {
        const item = (await this.read(which)).items.find((i) => i.title === title);
        if (!item) throw new Error(`no item "${title}" in the ${which} panel`);
        return item.number;
    }

    /** The titles of the items carrying an icon of a kind ('eye' | 'warning') in a panel. */
    async titlesWithIcon(which, kind) {
        return (await this.read(which)).items.filter((i) => i.icons.includes(kind)).map((i) => i.title);
    }

    /**
     * The items of "Assigned Menu Items", nested ones included, that show an
     * empty dashed slot below them now (only while an item is dragged).
     */
    async slotsShown() {
        return this.assignedPanel.evaluate((panel) =>
            [...panel.querySelectorAll('li')]
                .filter((li) => {
                    const slot = li.querySelector(':scope > ul');
                    if (!li.querySelector(':scope > .item') || li.classList.contains('ui-sortable-helper') || !slot || slot.children.length) return false;
                    const css = getComputedStyle(slot);
                    return css.display !== 'none' && css.borderTopStyle === 'dashed' && slot.getBoundingClientRect().height > 0;
                })
                .map((li) => li.querySelector(':scope > .item .item_title').textContent.replace(/\s+/g, ' ').trim())
        );
    }

    /**
     * Drag an item, held by its title, and drop it:
     * `{slot: title}` in the empty slot below that item of "Assigned Menu
     * Items"; `{before: title}` above that top-level item, under no other;
     * `{end: 'assigned' | 'unassigned'}` at the end of a panel, under no
     * other. Returns the items that showed an empty slot while the item was
     * held.
     *
     * The panels are jQuery UI sortables. A drag starts only 250 ms after
     * the press, so the pointer is moved until the app has taken the item
     * up. The list then grows by its slots but is measured again only once
     * the held item has pushed another aside, so a straight move can miss a
     * slot: the pointer sweeps over the panel and aims again until the app's
     * own placeholder stands at the target, and only then lets go. The
     * window is made tall for the move, since a list that scrolls under the
     * pointer takes another item. The slot right above an item never takes
     * it (Rule 5d): this helper's sweep would hide that, so no test uses
     * such a pair.
     */
    async drag(from, title, to) {
        const {page} = this;
        const size = page.viewportSize();
        await page.setViewportSize({width: size.width, height: Math.max(size.height, DRAG_HEIGHT)});
        const words = this.item(from, title).locator('> .item .item_title');
        await words.scrollIntoViewIfNeeded();
        const start = await words.evaluate((el) => {
            const text = [...el.childNodes].filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim()).pop();
            const range = document.createRange();
            range.selectNodeContents(text);
            const box = [...range.getClientRects()].pop();
            return {x: box.x + Math.min(20, box.width / 2), y: box.y + box.height / 2};
        });
        await page.mouse.move(start.x, start.y);
        await page.mouse.down();
        try {
            const held = page.locator('#pkpNavManagement .ui-sortable-helper');
            let step = 0;
            await expect(async () => {
                step += 1;
                await page.mouse.move(start.x + 6 + (step % 2) * 3, start.y + 4 + (step % 2) * 2, {steps: 3});
                expect(await held.count(), `"${title}" is held`).toBe(1);
            }).toPass({timeout: T, intervals: [100]});
            const slots = await this.slotsShown();

            let tries = 0;
            await expect(async () => {
                if (tries) {
                    const panel = await this.panel(to.end || 'assigned').boundingBox();
                    await page.mouse.move(panel.x + panel.width / 2, panel.y + panel.height * 0.9, {steps: 12});
                    await this.painted();
                    await page.mouse.move(panel.x + panel.width / 2, panel.y + 4 + tries, {steps: 25});
                    await this.painted();
                }
                tries += 1;
                const aim = await this.dropPoint(to);
                await page.mouse.move(aim.x + tries * 3, aim.y, {steps: 16});
                await this.painted();
                // The list may have shifted under the pointer: aim once more.
                const again = await this.dropPoint(to);
                if (!again.taken) {
                    await page.mouse.move(again.x + tries * 3 + 2, again.y, {steps: 6});
                    await this.painted();
                }
                expect((await this.dropPoint(to)).taken, `"${title}" stands at ${JSON.stringify(to)}`).toBe(true);
            }).toPass({timeout: T, intervals: [100]});
            return slots;
        } finally {
            await page.mouse.up();
            await page.setViewportSize(size);
        }
    }

    /** Two frames and a task, for the sortable's own timers between two moves. */
    async painted() {
        await this.page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0)))));
    }

    /** Where a held item is let go for a target of `drag()`, and whether the app's placeholder stands there now (`taken`). */
    async dropPoint(to) {
        return this.editor.evaluate((editor, target) => {
            const placeholder = editor.querySelector('.pkp_nav_item_placeholder');
            const isHeld = (e) => e.classList.contains('ui-sortable-helper');
            const next = () => {
                let e = placeholder && placeholder.nextElementSibling;
                while (e && isHeld(e)) e = e.nextElementSibling;
                return e;
            };
            const title = (li) => li.querySelector(':scope > .item .item_title').textContent.replace(/\s+/g, ' ').trim().replace(/ \d+$/, '');
            const top = [...editor.querySelectorAll('#pkpNavAssigned > li')].filter((li) => li.querySelector(':scope > .item') && !isHeld(li));
            const find = (name) => {
                const li = top.find((e) => title(e) === name);
                if (!li) throw new Error(`no top-level item "${name}" in "Assigned Menu Items"`);
                return li;
            };
            if (target.slot) {
                const slot = find(target.slot).querySelector(':scope > ul');
                const box = slot.getBoundingClientRect();
                return {x: box.x + box.width / 2, y: box.y + box.height / 2, taken: !!placeholder && placeholder.parentElement === slot};
            }
            if (target.before) {
                const li = find(target.before);
                const box = li.querySelector(':scope > .item').getBoundingClientRect();
                return {x: box.x + box.width / 2, y: box.y + box.height * 0.1, taken: next() === li};
            }
            const list = editor.querySelector(target.end === 'assigned' ? '#pkpNavAssigned' : '#pkpNavUnassigned');
            const box = list.getBoundingClientRect();
            const last = [...list.children].filter((e) => !isHeld(e) && e !== placeholder).pop();
            return {
                x: box.x + box.width / 2,
                y: last ? last.getBoundingClientRect().bottom - 3 : box.y + Math.max(8, Math.min(20, box.height / 2)),
                taken: !!placeholder && placeholder.parentElement === list && !next(),
            };
        }, to);
    }

    /** Press "Save", which is accepted: the window closes. */
    async save() {
        const answer = await this.pressSave();
        expect(answer.body && answer.body.status, 'the menu is saved').toBe(true);
        await expect(this.form).toBeHidden({timeout: T});
        await pastLegacyModalCleanup(this.page);
        await waitForJQueryIdle(this.page);
    }

    /**
     * Press "Save" and return the server's answer, applied: `body.status`
     * false is a refusal, whose reason is a notice at the top right
     * (`NavigationTab.notice()`), the window staying open.
     */
    async pressSave() {
        const response = this.page.waitForResponse((r) => /update-navigation-menu(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
        await this.saveButton.click();
        const r = await response;
        const body = await r.json().catch(() => null);
        await waitForJQueryIdle(this.page);
        return {status: r.status(), body};
    }

    /** Press "Cancel": the window closes at once (Rule 6a). */
    async cancel() {
        await this.cancelButton.click();
        await expect(this.form).toBeHidden({timeout: T});
        await pastLegacyModalCleanup(this.page);
    }

    /** A message in the window ("This field is required."). */
    fieldError(text) {
        return this.form.getByText(text, {exact: true});
    }

    /** The red message under a box of the window ('title'), by the box's name. */
    fieldErrorFor(name) {
        return this.form.locator(`label.error[for="${name}"], label.error[for^="${name}-"]`).filter({visible: true});
    }
}

// ---------------------------------------------------------------------------
// The item window
// ---------------------------------------------------------------------------

class ItemWindow extends BasePage {
    constructor(page) {
        super(page);
        this.root = page.locator('[role="dialog"]:visible').filter({has: page.locator('form#navigationMenuItemsForm')}).first();
        this.form = this.root.locator('form#navigationMenuItemsForm');
        this.heading = this.root.locator('h1, h2').first();
        this.typeSelect = this.form.locator('select[name="menuItemType"]');
        this.pathInput = this.form.locator('input[name="path"]');
        this.saveButton = this.root.getByRole('button', {name: 'Save', exact: true});
        this.cancelButton = this.root.getByRole('button', {name: 'Cancel', exact: true}).or(this.root.getByRole('link', {name: 'Cancel', exact: true}));
        /** The back arrow at the window's top. */
        this.closeButton = this.root.getByRole('button', {name: 'Close', exact: true});
    }

    /** The window's form content loads by AJAX after it opens (patterns.md pitfall 4). */
    async waitOpen() {
        await expect(this.typeSelect).toBeVisible({timeout: T});
        await waitForLegacyFormSettled(this.page, this.root);
    }

    /** The "Title" box of a form language. */
    titleInput(locale = 'en') {
        return this.form.locator(`input[name="title[${locale}]"]`);
    }

    /** The "URL" box of a form language. */
    urlInput(locale = 'en') {
        return this.form.locator(`input[name="remoteUrl[${locale}]"]`);
    }

    /** Choose a "Navigation Menu Type" by its label. */
    async chooseType(label) {
        await this.typeSelect.selectOption({label});
    }

    /** A message in the window ("This field is required."). */
    fieldError(text) {
        return this.form.getByText(text, {exact: true});
    }

    /** The red message under a box of the window, by the box's name ('title', 'path', 'remoteUrl'). */
    fieldErrorFor(name) {
        return this.form.locator(`label.error[for="${name}"], label.error[for^="${name}-"]`).filter({visible: true});
    }

    /**
     * The message right under one box of the window (`titleInput()`,
     * `urlInput()`, `pathInput`): "Save" pressed with the box empty puts
     * it there and sends nothing.
     */
    messageUnder(input) {
        return input.locator('xpath=following-sibling::label[contains(concat(" ", normalize-space(@class), " "), " error ")]');
    }

    /**
     * Run `action`, a press that makes the browser ask with its own box
     * (Rules 11a, 11b), answer the box ("OK" for `accept`, else "Cancel")
     * and return what it was: `{type, message}`. Fails when no box comes.
     */
    async questionDuring(action, {accept}) {
        const asked = this.page.waitForEvent('dialog', {timeout: T}).then(async (dialog) => {
            const question = {type: dialog.type(), message: dialog.message()};
            if (accept) await dialog.accept();
            else await dialog.dismiss();
            return question;
        });
        asked.catch(() => {});
        await action();
        return asked;
    }

    /**
     * Press "Save" and return the save's JSON answer: `status: false` is a
     * refusal (the window stays), otherwise the window closes.
     */
    async save() {
        return this.answerOf(() => this.saveButton.click());
    }

    /** Press Enter in a box of the window ("Title", "Path", "URL"), which saves as "Save" does; returns its answer. */
    async saveWithEnter(box) {
        return this.answerOf(() => box.press('Enter'));
    }

    async answerOf(press) {
        const response = this.page.waitForResponse((r) => /update-navigation-menu-item/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
        // A press that never lands fails here, by its own words: the wait's
        // rejection, unhandled, would end the test before its cleanup.
        response.catch(() => {});
        await press();
        const r = await response;
        const body = await r.json().catch(() => null);
        await waitForJQueryIdle(this.page);
        return {status: r.status(), body};
    }

    /** Wait until the window is gone, its opener's cleanup included. */
    async expectClosed() {
        await expect(this.form).toBeHidden({timeout: T});
        await pastLegacyModalCleanup(this.page);
        await waitForJQueryIdle(this.page);
    }
}

// ---------------------------------------------------------------------------
// The public frame
// ---------------------------------------------------------------------------

class PublicChrome extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath the journal's path, or 'index' for the site
     * @param {{locale?: string}} [options] a locale segment ('en') for a
     *   multilingual context's prefixed addresses; none on a one-language
     *   scratch context (patterns.md, parallel lesson 9)
     */
    constructor(page, contextPath, {locale = ''} = {}) {
        super(page);
        this.contextPath = contextPath;
        this.locale = locale;
        this.header = page.locator('header.pkp_structure_head');
        this.siteNameLink = page.locator('.pkp_site_name a');
        /** The button "Open Menu" of a narrow window (Rule 15b). */
        this.openMenuButton = page.getByRole('button', {name: 'Open Menu', exact: true});
        this.primaryMenu = page.locator('#navigationPrimary');
        this.primaryTopLinks = page.locator('#navigationPrimary > li > :is(a, button)');
        this.userMenu = page.locator('#navigationUser');
        this.userMenuWrapper = page.locator('#navigationUserWrapper');
        this.userTopLinks = page.locator('#navigationUser > li > :is(a, button)');
        this.searchLink = page.locator('.pkp_navigation_search_wrapper a');
        this.skipLinks = page.locator('.cmp_skip_to_content a');
        this.openMenuButton = page.getByRole('button', {name: 'Open Menu', exact: true});
        this.main = page.locator('.pkp_structure_main');
        this.heading = this.main.locator('h1').first();
        this.breadcrumbs = this.main.locator('nav.cmp_breadcrumbs');
        this.currentCrumb = this.breadcrumbs.locator('[aria-current]');
        this.footer = page.locator('.pkp_structure_footer_wrapper');
        this.footerBrandLink = page.locator('.pkp_brand_footer a');
        this.footerBrandImage = this.footerBrandLink.locator('img');
        this.pagination = page.locator('.cmp_pagination');
        this.previousLink = this.pagination.locator('a.prev');
        this.nextLink = this.pagination.locator('a.next');
        this.sidebar = page.locator('.pkp_structure_sidebar');
    }

    /** An address in this context ('' is the home page). */
    url(pathname = '') {
        return contextAddress(this.contextPath, this.locale, pathname);
    }

    /** Open a page of the context and wait for the header. */
    async goto(pathname = '') {
        const response = await this.page.goto(this.url(pathname));
        await expect(this.header).toBeVisible({timeout: T});
        return response;
    }

    /** Reload the page and wait for the header. */
    async reload() {
        await this.page.reload();
        await expect(this.header).toBeVisible({timeout: T});
    }

    /** A top-level link of the primary ('primary') or user ('user') menu by its title. */
    topLink(menu, title) {
        const top = menu === 'user' ? this.userTopLinks : this.primaryTopLinks;
        return top.filter({hasText: title instanceof RegExp ? title : whole(title)});
    }

    /** The list under a top-level item. */
    submenu(menu, title) {
        return this.topLink(menu, title).locator('xpath=following-sibling::ul[1]');
    }

    /**
     * A top-level item with a list, once the theme's script has made it a
     * toggle: at desktop width it gives the served link
     * `data-toggle="dropdown"`; a press before that follows the served
     * address.
     */
    async toggleReady(menu, title) {
        const toggle = this.topLink(menu, title);
        await expect(toggle).toHaveAttribute('data-toggle', 'dropdown', {timeout: T});
        await expect(toggle).toHaveJSProperty('tagName', 'A');
        return toggle;
    }

    /** Press a top-level item that has a list (it opens or closes the list, never a page). */
    async pressTop(menu, title) {
        await (await this.toggleReady(menu, title)).click();
    }

    /** Point at a top-level item that has a list. */
    async pointAt(menu, title) {
        await (await this.toggleReady(menu, title)).hover();
    }

    /** Move the pointer off the header, to the window's bottom-left corner. */
    async pointAway() {
        const size = this.page.viewportSize() || {width: 1280, height: 720};
        await this.page.mouse.move(5, size.height - 5);
    }

    /**
     * Press Tab until the focus is on a link of the header by its words
     * (`max` presses at most).
     */
    async tabTo(link, {max = 15} = {}) {
        for (let i = 0; i < max; i++) {
            if (await link.evaluate((el) => el === document.activeElement)) return;
            await this.page.keyboard.press('Tab');
        }
        await expect(link).toBeFocused();
    }

    /**
     * How the primary menu's links are drawn now, list entries included:
     * each link's words, level (0 or 1), `aria-current` and the computed
     * style a mark would use. Move the pointer and the focus off them first.
     */
    async linkLooks() {
        await this.stylesApplied();
        return this.primaryMenu.locator('li > a').evaluateAll((links) =>
            links.map((a) => {
                const css = getComputedStyle(a);
                const row = getComputedStyle(a.parentElement);
                return {
                    text: a.textContent.replace(/\s+/g, ' ').trim(),
                    level: a.closest('ul').parentElement.closest('ul') ? 1 : 0,
                    current: a.getAttribute('aria-current'),
                    look: [css.color, css.backgroundColor, css.fontWeight, css.fontStyle, css.textDecorationLine, css.borderBottomColor, css.borderBottomWidth, row.backgroundColor, row.borderBottomWidth, a.className, a.parentElement.className].join(' | '),
                };
            })
        );
    }

    /**
     * Open an address the context has no page for: a bare page headed "404
     * Not Found", with an empty browser tab title and no header, sidebar or
     * footer (Rule 26b).
     */
    async expectNoPage(pathname) {
        const response = await this.page.goto(this.url(pathname));
        expect(response.status(), `${pathname}: the answer`).toBe(404);
        await expect(this.page.getByRole('heading', {level: 1, name: '404 Not Found', exact: true}), `${pathname}: the heading`).toBeVisible({timeout: T});
        await expect(this.page, `${pathname}: the browser tab`).toHaveTitle('');
        await expect(this.page.locator('body'), `${pathname}: nothing else on the page`).toHaveText(whole('404 Not Found'));
        await this.expectNoFrame(pathname);
    }

    /** No header, skip links, menus, "Search", sidebar or footer on the page shown (Rule 15d). */
    async expectNoFrame(what) {
        for (const [part, locator] of Object.entries({
            header: this.header,
            'skip links': this.skipLinks,
            'primary menu': this.primaryMenu,
            'user menu': this.userMenu,
            Search: this.searchLink,
            sidebar: this.sidebar,
            footer: this.footer,
        })) {
            await expect(locator, `${what}: no ${part}`).toHaveCount(0);
        }
    }

    /** The links of the list under a top-level item. */
    submenuLinks(menu, title) {
        return this.submenu(menu, title).locator('> li > a');
    }

    /** A link of the list under a top-level item. */
    submenuLink(menu, title, label) {
        return this.submenuLinks(menu, title).filter({hasText: label instanceof RegExp ? label : whole(label)});
    }

    /** The top-level titles of a menu as read (a count after the username stripped off). */
    async topTitles(menu) {
        const top = menu === 'user' ? this.userTopLinks : this.primaryTopLinks;
        return top.evaluateAll((as) =>
            as.map((a) => {
                const clone = a.cloneNode(true);
                clone.querySelectorAll('.task_count').forEach((n) => n.remove());
                return clone.textContent.replace(/\s+/g, ' ').trim();
            })
        );
    }

    /** The unread count beside a user-menu link (the username, "Dashboard"). */
    taskCount(link) {
        return link.locator('.task_count');
    }

    /** The breadcrumb's steps as read, separators left out. */
    async trail() {
        await expect(this.breadcrumbs).toBeVisible({timeout: T});
        return this.breadcrumbs.locator('li').evaluateAll((lis) =>
            lis.map((li) => {
                const clone = li.cloneNode(true);
                clone.querySelectorAll('.separator').forEach((s) => s.remove());
                return clone.textContent.replace(/\s+/g, ' ').trim();
            })
        );
    }

    /** A breadcrumb step's link by its words. */
    crumbLink(label) {
        return this.breadcrumbs.getByRole('link', {name: label, exact: true});
    }

    /** The words and address of the element holding the keyboard focus, and whether it is in the footer. */
    async focused() {
        return this.page.evaluate(() => {
            const el = document.activeElement;
            return {
                text: (el?.textContent || '').replace(/\s+/g, ' ').trim(),
                href: el?.getAttribute('href') || null,
                inFooter: !!el?.closest('.pkp_structure_footer_wrapper'),
            };
        });
    }

    /**
     * Press Tab (`back`: Shift+Tab) until `target` holds the keyboard
     * focus, at most `max` presses; the final assertion names a target the
     * key never reached.
     */
    async tabTo(target, {back = false, max = 12} = {}) {
        for (let i = 0; i < max; i++) {
            await this.page.keyboard.press(back ? 'Shift+Tab' : 'Tab');
            if (await target.evaluate((el) => el === document.activeElement)) break;
        }
        await expect(target).toBeFocused();
    }

    /** The count between the page links ("1-1 of 3"). */
    pageCount() {
        return this.pagination.locator('.current');
    }

    /** The whole page-links row, whitespace-collapsed. */
    async paginationText() {
        return flat(await this.pagination.innerText());
    }

    /** The sidebar's "Developed By" block (the plugin's block, a hidden heading and one link). */
    developedByBlock() {
        return this.sidebar.locator('.pkp_block').filter({has: this.page.locator('h2')}).filter({hasText: /Developed By/});
    }

    /** The "Developed By" block's link by the application's name. */
    developedByLink(appName) {
        return this.sidebar.getByRole('link', {name: appName, exact: true});
    }
}

/** The page a published item's PDF opens on: a bar (a press's has a class of its own) and the file under it (Rule 15d). */
class FileViewer extends BasePage {
    constructor(page) {
        super(page);
        this.bar = page.locator('header.header_view, header.header_viewable_file');
        this.returnArrow = this.bar.locator('a.return');
        this.title = this.bar.locator('.title');
        this.download = this.bar.locator('a.download');
        this.file = page.locator('#pdfCanvasContainer iframe');
    }
}

// ---------------------------------------------------------------------------
// The editorial frame
// ---------------------------------------------------------------------------

class EditorialChrome extends BasePage {
    constructor(page) {
        super(page);
        this.bar = page.locator('header.app__header');
        this.skipButtons = this.bar.getByRole('button', {name: /^Skip to/});
        this.switcher = this.bar.locator('.app__contexts');
        this.switcherButton = this.switcher.locator('button').first();
        this.switcherLinks = this.switcher.locator('a');
        this.contextTitle = this.bar.locator('a.app__contextTitle');
        // The name at the left, a link or (a site with no name) plain text.
        this.contextName = this.bar.locator('.app__contextTitle');
        // The "i" icon: the one link opening a new tab (named "Help", Rule 27b).
        this.helpLink = this.bar.locator('a[target="_blank"]').first();
        this.tasksButton = this.bar.getByRole('button', {name: /^Tasks/});
        this.initialsButton = page.locator('header.app__header [data-cy="app-user-nav"] button').first();
        // The initials menu ("User Navigation", "Navigation de l'usager"): by place, not by its translated name.
        this.userMenu = page.locator('header.app__header [data-cy="app-user-nav"] nav').first();
        this.userMenuLinks = this.userMenu.locator('a');
        this.sideNav = page.locator('nav#app-nav');
    }

    async waitReady() {
        await expect(this.bar).toBeVisible({timeout: T});
        await expect(this.initialsButton).toBeVisible({timeout: T});
    }

    /** Whether the name at the left of the dark bar is (or sits in) a link. */
    async contextNameIsLink() {
        await expect(this.contextName).toBeVisible({timeout: T});
        return this.contextName.evaluate((e) => !!e.closest('a'));
    }

    /**
     * The words an "i" icon link shows on screen: its text outside the
     * screen-reader-only span (the ui-library's `-screenReader` class), so
     * '' for an icon that shows no text.
     *
     * @param {import('@playwright/test').Locator} [link] the dark bar's by default, or a strip's
     */
    async helpShownText(link = this.helpLink) {
        await expect(link).toBeVisible({timeout: T});
        return link.evaluate((a) => {
            const clone = a.cloneNode(true);
            clone.querySelectorAll('.-screenReader, .sr-only').forEach((n) => n.remove());
            return clone.textContent.replace(/\s+/g, ' ').trim();
        });
    }

    /** The Tasks bell by its name in the interface language ("Tasks", "Tâches"), a number after it or not. */
    tasksBell(name = 'Tasks') {
        return this.bar.getByRole('button', {name: new RegExp(`^${esc(name)}(\\s+\\d+)?$`)});
    }

    /** The Tasks bell's number: the one after its name, 0 when it shows none. */
    async tasksNumber(name = 'Tasks') {
        const bell = this.tasksBell(name);
        await expect(bell).toBeVisible({timeout: T});
        const words = flat(await bell.textContent());
        const m = words.match(/(\d+)$/);
        return m ? Number(m[1]) : 0;
    }

    /** Press the Tasks bell and return its window, open (a dialog named as the bell). */
    async openTasks(name = 'Tasks') {
        await this.tasksBell(name).click();
        const win = this.page.getByRole('dialog', {name, exact: true});
        await expect(win).toBeVisible({timeout: T});
        await expect(this.stripHelpLink(win)).toBeVisible({timeout: T});
        return win;
    }

    /** The "i" icon in the strip atop a side window. */
    stripHelpLink(win) {
        return win.locator('a[target="_blank"]').first();
    }

    /** Open the initials menu. */
    async openUserMenu() {
        await this.initialsButton.click();
        await expect(this.userMenu).toBeVisible({timeout: T});
    }

    /**
     * Close the open initials menu by pressing the initials again, and wait
     * until it is gone. The menu (ui-library `Dropdown`) has no Escape
     * handler: an Escape leaves it open until the button loses the focus
     * (.reports/flake-s26/esc/diagnosis.md H3).
     */
    async closeUserMenu() {
        await this.initialsButton.click();
        await expect(this.userMenu).toBeHidden({timeout: T});
    }

    /** The initials menu's lines, top to bottom (headings and links), whitespace-collapsed. */
    async userMenuLines() {
        const text = await this.userMenu.innerText();
        return text.split('\n').map((s) => s.trim()).filter(Boolean);
    }

    /**
     * The open initials menu's lines as data, top to bottom: each line's
     * words, whether it is a heading ("Change Language"), and for a link
     * whether it carries the tick.
     */
    async userMenuItems() {
        await expect(this.userMenu).toBeVisible({timeout: T});
        return this.userMenu.evaluate((nav) =>
            [...nav.querySelectorAll('div.text-base-bold, a')].map((e) => ({
                text: e.textContent.replace(/\s+/g, ' ').trim(),
                ticked: e.tagName === 'A' ? !!e.querySelector('svg') : null,
                heading: e.tagName !== 'A',
            }))
        );
    }

    /** An initials-menu link by its words. */
    userMenuLink(label) {
        return this.userMenu.getByRole('link', {name: label, exact: true});
    }

    /** Open the journals switcher. */
    async openSwitcher() {
        await this.switcherButton.click();
        await expect(this.switcherLinks.first()).toBeVisible({timeout: T});
    }

    /** A switcher entry by the journal's name. */
    switcherLink(name) {
        return this.switcherLinks.filter({hasText: whole(name)});
    }

    /** The switcher's entries as read. */
    async switcherNames() {
        return this.switcherLinks.evaluateAll((as) => as.map((a) => a.textContent.replace(/\s+/g, ' ').trim()));
    }

    /** Wait for the side menu and its first group to render (a read right after a page opens). */
    async waitSideMenu() {
        await expect(this.sideNav).toBeVisible({timeout: T});
        await expect(this.sideNav.locator('[data-pc-section="panel"]').first()).toBeVisible({timeout: T});
    }

    /** The side menu's group headers (entries), top to bottom, by accessible name. */
    sideEntries() {
        return this.sideNav.locator('[data-pc-section="header"]');
    }

    /** A side-menu entry's header by its label. */
    sideEntry(label) {
        return this.sideNav.locator(`[data-pc-section="header"][aria-label="${label}"]`);
    }

    /**
     * The side menu as data, top to bottom: each entry's label, whether it
     * is open, whether it is highlighted, and its lines (label, highlighted,
     * the search box's placeholder). Every group's lines are in the DOM
     * whether open or closed (patterns.md, locator pitfall 2).
     */
    async sideMenu() {
        await expect(this.sideNav).toBeVisible({timeout: T});
        return this.sideNav.evaluate((nav) => {
            const selRe = /bg-selection-dark/;
            return [...nav.querySelectorAll('[data-pc-section="panel"]')].map((p) => {
                const h = p.querySelector('[data-pc-section="header"]');
                const a = h && h.querySelector('a');
                const region = p.querySelector(':scope > [data-pc-section="contentcontainer"]');
                return {
                    label: h ? h.getAttribute('aria-label') : null,
                    open: region ? getComputedStyle(region).display !== 'none' : false,
                    selected: a ? selRe.test(a.className) : false,
                    items: [...p.querySelectorAll('[role="treeitem"]')].map((li) => {
                        const la = li.querySelector('a');
                        const input = li.querySelector('input');
                        return {
                            label: li.getAttribute('aria-label'),
                            selected: la ? selRe.test(la.className) : false,
                            input: input ? input.getAttribute('placeholder') : null,
                        };
                    }),
                };
            });
        });
    }

    /** The side menu's entry labels, top to bottom. */
    async sideLabels() {
        return (await this.sideMenu()).map((e) => e.label);
    }

    /** The lines of one side-menu group, by label. */
    async sideGroupItems(label) {
        const entry = (await this.sideMenu()).find((e) => e.label === label);
        return entry ? entry.items.map((i) => i.label) : null;
    }

    /** Press a side-menu entry that opens a page itself ("Tools", "New Submission"). */
    async openSideEntry(label) {
        await this.waitSideMenu();
        await this.sideEntry(label).getByRole('link').click();
    }

    /**
     * Press a side-menu entry that lies under an open side window: a mouse
     * press on the strip of it still in sight left of the window, where the
     * window's backdrop takes the press (Rule 11b).
     *
     * @param {string} label the entry's label
     * @param {import('@playwright/test').Locator} window the open window (`ItemWindow.root`)
     */
    async pressSideEntryUnder(label, window) {
        await this.stylesApplied();
        await motionEnded(window);
        const entry = await this.sideEntry(label).boundingBox();
        const over = await window.boundingBox();
        if (!entry || !over || over.x - entry.x < 10) {
            throw new Error(`pressSideEntryUnder: no strip of "${label}" in sight beside the window`);
        }
        const right = Math.min(entry.x + entry.width, over.x);
        await this.page.mouse.click((entry.x + right) / 2, entry.y + entry.height / 2);
    }

    /** Which part of the screen holds the keyboard focus: 'content', 'side menu', or null for neither. */
    async focusPart() {
        return this.page.evaluate(() => {
            const el = document.activeElement;
            if (el?.closest('nav#app-nav')) return 'side menu';
            return el?.closest('main#app-main') ? 'content' : null;
        });
    }

    /**
     * On a page just loaded, press Tab `tabs` times, which reaches the skip
     * link `name`, press Enter on it, then Tab once more (Rule 27c); read
     * `focusPart()` after. For a screen with a side menu: without one the
     * second link keeps the focus (A31).
     */
    async followSkipLink(name, tabs) {
        const link = this.skipButtons.filter({hasText: whole(name)});
        for (let i = 0; i < tabs; i++) {
            await this.page.keyboard.press('Tab');
        }
        await expect(link).toBeFocused();
        await this.page.keyboard.press('Enter');
        await expect(link).not.toBeFocused();
        await this.page.keyboard.press('Tab');
    }

    /** Press a side-menu group's header, then one of its entries. */
    async chooseSideEntry(group, label) {
        const header = this.sideEntry(group);
        if ((await header.getAttribute('aria-expanded')) !== 'true') {
            await header.click();
            await expect(header).toHaveAttribute('aria-expanded', 'true');
        }
        const region = this.page.locator(`[id="${await header.getAttribute('aria-controls')}"]`);
        await region.getByRole('treeitem', {name: label, exact: true}).getByRole('link').click();
    }
}

// ---------------------------------------------------------------------------
// "Make a Submission"
// ---------------------------------------------------------------------------

const START_TITLE = 'startSubmission-title-control';

class StartSubmissionForm extends BasePage {
    constructor(page) {
        super(page);
        this.heading = page.getByRole('heading', {level: 1, name: 'Make a Submission', exact: true});
        this.form = page.locator('form').filter({has: page.locator(`[id="${START_TITLE}"]`)}).first();
        this.beginButton = page.getByRole('button', {name: 'Begin Submission', exact: true});
    }

    /** Type the title, then answer what else the page asks: the first choice of each group with none, and every box. */
    async fill(title) {
        await expect(this.heading).toBeVisible({timeout: T});
        await waitForEditorReady(this.page, START_TITLE);
        const body = this.page.frameLocator(`#${START_TITLE}_ifr`).locator('body');
        await body.click();
        await body.pressSequentially(title);
        await expect(body).toHaveText(title);
        for (const group of await this.form.locator('fieldset').filter({has: this.page.locator('input[type="radio"]')}).all()) {
            if (!(await group.locator('input[type="radio"]:checked').count())) await group.locator('input[type="radio"]').first().check();
        }
        for (const box of await this.form.locator('input[type="checkbox"]').all()) await box.check();
    }

    /** Press "Begin Submission" and wait for the step that opens. */
    async begin() {
        await this.beginButton.click();
        await this.page.waitForURL(/\/submission\?id=\d+/, {waitUntil: 'commit', timeout: 45_000});
    }
}

module.exports = {
    CHANGED_QUESTION,
    NavigationTab,
    MenuWindow,
    ItemWindow,
    PublicChrome,
    FileViewer,
    EditorialChrome,
    StartSubmissionForm,
    whole,
    flat,
};
