// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/pages/AnnouncementsPages.js
 *
 * OPS-local Page Objects and flow helpers for the Announcements feature of
 * stable-3_5_0 (spec: lines/stable-3_5_0/docs/specs/U12-announcements.md),
 * as a preprint server shows it:
 * the settings sentence names "server news and events", the header's
 * "Announcements" item comes first, the stored picture lives under
 * `public/contexts/<id>/announcements/`, and no feed plugin is installed.
 *
 * Surfaces:
 * - AnnouncementsSettingsTab — Settings › Website › Setup › Announcements:
 *   "Enable announcements", "Introduction" (TinyMCE, per language) and
 *   "Display on Homepage", the footer's error summary and "Save".
 * - SiteAnnouncementsTab — Administration › Site Settings › Announcements:
 *   the side tabs "Settings", "Announcements" and "Announcement Types", the
 *   same settings form, the site's list panel and types grid.
 * - SideMenu — the editorial layout's "Site Navigation" panelmenu: its
 *   top-level entries in order ("Announcements" sits among them), with
 *   their icons (`topLevelIcons`).
 * - AnnouncementsPage — the server's Announcements page
 *   (`management/settings/announcements`): the "Announcements" tab's list
 *   panel (search, filtered by the keys typed alone, "Clear search
 *   phrase", rows, "View" / "Edit" / "Delete", "Add Announcement",
 *   the "Delete Announcement" dialog) and the "Announcement Types" tab's
 *   legacy grid (rows, the arrow, "Edit" / "Remove", the "Add Announcement
 *   Type" window and the remove confirm).
 * - AnnouncementPanel — the "Add Announcement" / "Edit Announcement" side
 *   panel: "Title" (one input per form language), the TinyMCE "Short
 *   Description" and "Announcement", the "Image" dropzone with its preview,
 *   "Alternate text", "Remove" and "Restore Original", "Expiry Date", the
 *   "Announcement Type" radios, "Send Email", the language buttons, the
 *   error summary and "Save"; a file the box lets in whatever its content
 *   (`chooseFile`) and a "Save" the server refuses (`saveRefusedByServer`,
 *   S8).
 * - PublicAnnouncements / AnnouncementView / homeBlock / primaryNavItems —
 *   the reader's side: the Announcements page, an announcement's page, the
 *   home page block (its heading for a screen reader only, its two halves
 *   side by side or one under the other) and skip link, the header's
 *   primary navigation; expectLoginPage — the Login page a server closed to
 *   visitors sends a signed-out one to.
 * - expectScreenReaderOnly / expectPictureDrawn — a part clipped to a pixel
 *   for a screen reader, which `toBeVisible()` passes on; a picture the
 *   browser loaded.
 * - pluginRows / sidebarField / feedUrl — the S7 absence: the Plugins grid's
 *   rows, the Appearance › Setup "Sidebar" list and the feed addresses a
 *   journal's plugin would answer.
 *
 * Labels are the live locale strings; DOM shapes confirmed against the
 * running stable-3_5_0 OPS app by the claim check (the kept scripts under
 * lines/stable-3_5_0/shared/playwright/checks/U12-stable-3_5_0/, 2026-12-25)
 * and while this suite was run.
 */
const {expect} = require('@playwright/test');
const {waitForEditorReady, editorIdOf} = require('../../../../shared/playwright/support/richtext.js');
const {tabAddressWritten} = require('../../../../shared/playwright/support/vue-tabs.js');

const T = 30_000;

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The part is on the page for a screen reader only: clipped to a pixel or
 * nothing. `toBeVisible()` passes on it (lines/stable-3_5_0/NOTES.md), so
 * its clipping is read, once the page's style sheets are in (parallel
 * lesson 16).
 *
 * @param {import('@playwright/test').Locator} locator one element
 * @param {string} what the part, for the message
 */
async function expectScreenReaderOnly(locator, what) {
    await expect(locator, `${what} is on the page`).toHaveCount(1, {timeout: T});
    await locator.page().waitForLoadState('load');
    await expect
        .poll(
            () =>
                locator.evaluate((el) => {
                    // The clipped box is the element or one it sits in.
                    for (let e = el; e && e !== document.body; e = e.parentElement) {
                        const box = e.getBoundingClientRect();
                        const style = getComputedStyle(e);
                        // The back office shrinks the part to a pixel; the
                        // reader's pages clip it to nothing, off the window.
                        if (style.overflow === 'hidden' && box.width <= 1 && box.height <= 1) {
                            return 'clipped';
                        }
                        if (style.position === 'absolute' && /^rect\(1px,? 1px,? 1px,? 1px\)$/.test(style.clip)) {
                            return 'clipped';
                        }
                    }
                    const box = el.getBoundingClientRect();
                    return `drawn ${Math.round(box.width)}x${Math.round(box.height)}`;
                }),
            {message: `${what} is for a screen reader only`, timeout: T}
        )
        .toBe('clipped');
}
exports.expectScreenReaderOnly = expectScreenReaderOnly;

/** The picture is on screen and the browser has loaded its file. */
exports.expectPictureDrawn = async function expectPictureDrawn(image, what = 'the picture') {
    await expect(image, `${what} is on screen`).toBeVisible({timeout: T});
    await expect
        .poll(() => image.evaluate((img) => (img.complete ? img.naturalWidth : 0)), {message: `${what} is loaded`, timeout: T})
        .toBeGreaterThan(0);
};

/**
 * A form's error count stands at the foot to the left of "Save", on the
 * same line (Fields).
 */
async function expectLeftOfSave(summary, save) {
    await summary.page().waitForLoadState('load');
    await expect
        .poll(
            async () => {
                const [a, b] = [await summary.boundingBox(), await save.boundingBox()];
                if (!a || !b) return 'not drawn';
                return a.x + a.width <= b.x && a.y < b.y + b.height && b.y < a.y + a.height ? 'left of Save' : JSON.stringify({a, b});
            },
            {message: 'the error count stands to the left of "Save"', timeout: T}
        )
        .toBe('left of Save');
}

// -------------------------------------------------------------------------
// Settings › Website › Setup › Announcements (Rule 2; Fields)
// -------------------------------------------------------------------------

/**
 * The three-field settings form, shared by the server's tab and the site's
 * "Settings" side tab: the same Vue form with the same field names.
 */
class AnnouncementsSettingsForm {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Locator} panel the visible tabpanel holding the form
     */
    constructor(page, panel) {
        this.page = page;
        this.panel = panel;
    }

    enableBox() {
        return this.panel.getByRole('checkbox', {name: 'Enable announcements', exact: true});
    }

    /** The field wrapper holding the given control (`.pkpFormField`). */
    fieldOf(controlSelector) {
        return this.panel.locator('.pkpFormField').filter({has: this.page.locator(controlSelector)});
    }

    enableField() {
        return this.fieldOf('input[type=checkbox][name=enableAnnouncements]');
    }

    /** "Introduction": the TinyMCE box of the given language. */
    introductionField(locale = 'en') {
        return this.panel
            .locator('.pkpFormField')
            .filter({has: this.page.locator(`iframe[id*="announcementsIntroduction"][id$="-${locale}_ifr"]`)});
    }

    countField() {
        return this.fieldOf('input[name=numAnnouncementsHomepage]');
    }

    countInput() {
        return this.panel.locator('input[name=numAnnouncementsHomepage]');
    }

    /** A field's label element. */
    label(field) {
        return field.locator('label.pkpFormFieldLabel').first();
    }

    /** The field's message under its box (`.pkpFieldError`). */
    fieldError(field) {
        return field.locator('.pkpFieldError');
    }

    /** The footer's summary ("Please correct one error." with "Jump to next error"). */
    errorSummary() {
        return this.panel.locator('.pkpFormPage__footer .pkpFormErrors');
    }

    /** "Jump to next error", drawn beside the error count. */
    jumpButton() {
        return this.errorSummary().getByRole('button', {name: 'Jump to next error', exact: true});
    }

    /** A rich-text box's editable body once TinyMCE has made it editable. */
    async richBody(field) {
        const frame = field.locator('iframe').first();
        await expect(frame).toBeVisible({timeout: T});
        // contenteditable comes before the editor's init, which wipes what
        // was typed earlier: wait for `initialized` (shared/playwright/support/richtext.js).
        await waitForEditorReady(this.page, await editorIdOf(frame));
        const body = frame.contentFrame().locator('body');
        await expect(body).toHaveAttribute('contenteditable', 'true', {timeout: T});
        return body;
    }

    /** Replace a rich-text box's content with `text` (empty clears it). */
    async setRich(field, text) {
        const body = await this.richBody(field);
        await body.click();
        await this.page.keyboard.press('ControlOrMeta+A');
        await this.page.keyboard.press('Delete');
        if (text) {
            await body.pressSequentially(text);
        }
        await expect(body).toHaveText(text ? text : '', {timeout: T});
    }

    async typeIntroduction(text, locale = 'en') {
        await this.setRich(this.introductionField(locale), text);
    }

    saveButton() {
        return this.panel.getByRole('button', {name: 'Save', exact: true});
    }

    /** The inline "Saved" status the form shows after a successful save (patterns.md pitfall 14). */
    savedStatus() {
        return this.panel.locator('[role="status"]').filter({hasText: 'Saved'});
    }

    /** Press "Save" and wait for the "Saved" status. */
    async save() {
        // "Saved" stays up for five seconds, so a second save within them needs the save's own answer.
        const saved = this.page.waitForResponse(
            (r) => /\/api\/v1\/(contexts\/\d+|site)$/.test(r.url()) && r.request().method() === 'POST' && r.ok(),
            {timeout: T}
        );
        await this.saveButton().click();
        await saved;
        await expect(this.savedStatus()).toBeVisible({timeout: T});
    }

    /**
     * Press "Save" on a form the app refuses in place: the summary reads
     * `summary`, and "Save" is grayed out until the value changes (Fields).
     */
    async saveRefused(summary = 'Please correct one error.') {
        await this.saveButton().click();
        await expect(this.errorSummary()).toContainText(summary, {timeout: T});
        await expect(this.saveButton()).toBeDisabled();
    }
}
exports.AnnouncementsSettingsForm = AnnouncementsSettingsForm;

exports.AnnouncementsSettingsTab = class AnnouncementsSettingsTab extends AnnouncementsSettingsForm {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath the server's url path
     */
    constructor(page, contextPath) {
        super(page, page.locator('#setup').first().locator('[role="tabpanel"]:visible').first());
        this.contextPath = contextPath;
    }

    /**
     * Open Settings › Website, select the outer "Setup" tab when it is not
     * current, then the "Announcements" side tab, and wait for the box.
     */
    async goto() {
        await this.page.goto(`/index.php/${this.contextPath}/en/management/settings/website`);
        const setupTab = this.page.locator('#setup-button').first();
        await expect(setupTab).toBeVisible({timeout: T});
        if ((await setupTab.getAttribute('aria-selected')) !== 'true') {
            await setupTab.click();
        }
        await this.page.locator('#setup').first().getByRole('tab', {name: 'Announcements', exact: true}).click();
        await expect(this.enableBox()).toBeVisible({timeout: T});
    }
};

// -------------------------------------------------------------------------
// Administration › Site Settings › Announcements (Rule 16)
// -------------------------------------------------------------------------

exports.SiteAnnouncementsTab = class SiteAnnouncementsTab {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        this.page = page;
        this.tab = page.locator('#announcements').first();
    }

    /** Open the Site Settings and press the "Announcements" top tab. */
    async goto() {
        await this.page.goto('/index.php/index/en/admin/settings');
        const topTab = this.page.locator('#announcements-button').first();
        await expect(topTab).toBeVisible({timeout: T});
        await topTab.click();
        await expect(this.sideTab('settings')).toBeVisible({timeout: T});
    }

    /** A side tab: `settings`, `items` or `types`. */
    sideTab(name) {
        return this.tab.locator(`#announcement-${name}-button`).first();
    }

    /** The side tab's visible panel. */
    sidePanel() {
        return this.tab.locator('[role="tabpanel"]:visible').first();
    }

    /** Select a side tab; returns once the address names it too, so the "enable announcements" link's own address change is not undone. */
    async openSideTab(name) {
        await this.sideTab(name).click();
        await expect(this.sideTab(name)).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await tabAddressWritten(this.page, `announcement-${name}`);
    }

    /** The "Settings" side tab's form. */
    settingsForm() {
        return new AnnouncementsSettingsForm(this.page, this.sidePanel());
    }

    /** The "You must enable announcements." sentence of a side tab while the box is unticked. */
    mustEnableText() {
        return this.sidePanel().getByText('You must enable announcements.', {exact: false});
    }

    /** Its "enable announcements" link. */
    mustEnableLink() {
        return this.sidePanel().getByRole('link', {name: 'enable announcements', exact: true});
    }

    /** The site's list panel on the "Announcements" side tab. */
    list() {
        return new AnnouncementsList(this.page, this.sidePanel().locator('.listPanel').first());
    }

    /** The site's types grid on the "Announcement Types" side tab (three nested matches: the first). */
    types() {
        return new AnnouncementTypesGrid(
            this.page,
            this.page.locator('[id^="component-grid-announcements-announcementtypegrid"]:visible').first()
        );
    }
};

// -------------------------------------------------------------------------
// The editorial side menu (Rules 2, 3)
// -------------------------------------------------------------------------

exports.SideMenu = class SideMenu {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        this.page = page;
    }

    nav() {
        return this.page.getByRole('navigation', {name: 'Site Navigation'});
    }

    /**
     * The top-level entries' labels in DOM order: every `[role="button"]`
     * of the panelmenu that sits in no group's region (the groups' own
     * headers included), read from the DOM whether open or closed.
     */
    async topLevelLabels() {
        await expect(this.nav()).toBeVisible({timeout: T});
        return this.nav().evaluate((nav) =>
            [...nav.querySelectorAll('[role="button"]')]
                .filter((el) => !el.closest('[role="region"]'))
                .map((el) => el.getAttribute('aria-label') || (el.textContent || '').replace(/\s+/g, ' ').trim())
        );
    }

    /** The "Announcements" entry. */
    announcementsEntry() {
        return this.nav().locator('[role="button"]').filter({hasText: /^\s*Announcements\s*$/}).first();
    }

    /**
     * Each top-level entry's label with its icon's drawing (the `d` of the
     * entry's `svg path`s, joined; '' for an entry with no icon), in DOM
     * order, read like `topLevelLabels()`.
     */
    async topLevelIcons() {
        await expect(this.nav()).toBeVisible({timeout: T});
        return this.nav().evaluate((nav) =>
            [...nav.querySelectorAll('[role="button"]')]
                .filter((el) => !el.closest('[role="region"]'))
                .map((el) => ({
                    label: el.getAttribute('aria-label') || (el.textContent || '').replace(/\s+/g, ' ').trim(),
                    icons: el.querySelectorAll('svg').length,
                    drawing: [...el.querySelectorAll('svg path')].map((p) => p.getAttribute('d') || '').join(' '),
                }))
        );
    }
};

// -------------------------------------------------------------------------
// The Announcements page: the list panel (Rules 3–7)
// -------------------------------------------------------------------------

/** A list panel of announcements: the server's tab or the site's side tab. */
class AnnouncementsList {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Locator} panel the `.listPanel`
     */
    constructor(page, panel) {
        this.page = page;
        this.panel = panel;
    }

    rows() {
        return this.panel.locator('.listPanel__item');
    }

    /** The row whose title reads exactly `title` ("Notice 1" is not "Notice 1 revised"). */
    row(title) {
        return this.rows().filter({
            has: this.page.locator('.listPanel__itemTitle', {hasText: new RegExp(`^\\s*${escapeRe(title)}\\s*$`)}),
        });
    }

    async rowTitles() {
        return this.rows().locator('.listPanel__itemTitle').allInnerTexts();
    }

    emptyMessage() {
        return this.panel.getByText('No items found.', {exact: true});
    }

    addButton() {
        return this.panel.getByRole('button', {name: 'Add Announcement', exact: true});
    }

    searchBox() {
        return this.panel.locator('input[type="search"]');
    }

    /** The row's "View" (a link to the announcement's public page). */
    viewLink(title) {
        return this.row(title).getByRole('link', {name: 'View', exact: true});
    }

    editButton(title) {
        return this.row(title).getByRole('button', {name: 'Edit', exact: true});
    }

    deleteButton(title) {
        return this.row(title).getByRole('button', {name: 'Delete', exact: true});
    }

    /** The announcement's number, read from the row's "View" address. */
    async idOf(title) {
        const href = await this.viewLink(title).getAttribute('href');
        const m = (href || '').match(/\/announcement\/view\/(\d+)/);
        if (!m) {
            throw new Error(`AnnouncementsList.idOf: no announcement number in "${href}"`);
        }
        return Number(m[1]);
    }

    /** "Clear search phrase", beside the box while it holds a phrase. */
    clearSearchButton() {
        return this.panel.getByRole('button', {name: 'Clear search phrase', exact: true});
    }

    /** The list's own fetch for `phrase` ('' for the whole list) answering OK. */
    fetchedFor(phrase) {
        return this.page.waitForResponse(
            (r) =>
                /\/api\/v1\/announcements\?/.test(r.url()) &&
                r.request().method() === 'GET' &&
                (new URL(r.url()).searchParams.get('searchPhrase') || '') === phrase &&
                r.ok(),
            {timeout: T}
        );
    }

    /**
     * Type `phrase` in "Search" in place of what it holds ('' empties the
     * box with the keyboard), without Enter: the list filters a moment after
     * the last key and on keys alone, so never `fill()`. Bounded by the
     * list's fetch for that very phrase (Rule 4).
     */
    async search(phrase) {
        const fetched = this.fetchedFor(phrase);
        await this.searchBox().click();
        await this.page.keyboard.press('ControlOrMeta+A');
        if (phrase) {
            await this.searchBox().pressSequentially(phrase);
        } else {
            await this.page.keyboard.press('Delete');
        }
        await expect(this.searchBox()).toHaveValue(phrase);
        await fetched;
    }

    /** Press "Clear search phrase": the box is empty and the whole list is fetched. */
    async clearSearch() {
        const fetched = this.fetchedFor('');
        await this.clearSearchButton().click();
        await fetched;
        await expect(this.searchBox()).toHaveValue('');
        await expect(this.clearSearchButton()).toHaveCount(0);
    }

    async openAdd() {
        await this.addButton().click();
        const panel = new AnnouncementPanel(this.page, 'Add Announcement');
        await panel.expectOpen();
        return panel;
    }

    async openEdit(title) {
        await this.editButton(title).click();
        const panel = new AnnouncementPanel(this.page, 'Edit Announcement');
        await panel.expectOpen();
        return panel;
    }

    /** The "Delete Announcement" dialog (Rule 7). */
    deleteDialog() {
        return this.page.getByRole('dialog').filter({hasText: 'Delete Announcement'});
    }

    /** "Yes" in the delete dialog, bounded by the delete request answering OK. */
    async confirmDelete() {
        const deleted = this.page.waitForResponse(
            (r) =>
                /\/api\/v1\/announcements\/\d+$/.test(r.url()) &&
                r.request().method() === 'POST' &&
                r.request().headers()['x-http-method-override'] === 'DELETE' &&
                r.ok(),
            {timeout: T}
        );
        await this.deleteDialog().getByRole('button', {name: 'Yes', exact: true}).click();
        await deleted;
        await expect(this.deleteDialog()).toHaveCount(0, {timeout: T});
    }

    /** "Delete" on the row, then "Yes"; the row is gone. */
    async deleteAnnouncement(title) {
        await this.deleteButton(title).click();
        await expect(this.deleteDialog()).toBeVisible({timeout: T});
        await this.confirmDelete();
        await expect(this.row(title)).toHaveCount(0, {timeout: T});
    }
}
exports.AnnouncementsList = AnnouncementsList;

// -------------------------------------------------------------------------
// The Announcements page: the types grid (Rule 13)
// -------------------------------------------------------------------------

/** The "Announcement Types" legacy grid: the server's tab or the site's side tab. */
class AnnouncementTypesGrid {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Locator} grid the grid's container
     */
    constructor(page, grid) {
        this.page = page;
        this.grid = grid;
    }

    /** "Add Announcement Type" (a link above the table). */
    addLink() {
        return this.grid.getByRole('link', {name: /Add Announcement Type/});
    }

    rows() {
        return this.grid.locator('tr.gridRow');
    }

    /** The row whose name reads `name` (the cell text reads "Settings {name}", pitfall 16). */
    row(name) {
        return this.rows().filter({hasText: new RegExp(`(^|\\s)${escapeRe(name)}\\s*$`)});
    }

    /** Every row's name in order (`innerText`: a freshly added row's `textContent` carries its inline script). */
    async rowNames() {
        return this.rows().evaluateAll((rows) =>
            rows.map((row) => (row.innerText || '').replace(/\s+/g, ' ').trim().replace(/^Settings\s+/, ''))
        );
    }

    emptyMessage() {
        return this.grid.getByText('No announcement types have been created.', {exact: true});
    }

    /** Open the row's controls (`a.show_extras`); its links live in the next `tr` (pitfall 10). */
    async openRowControls(name) {
        const row = this.row(name);
        await expect(row).toHaveCount(1, {timeout: T});
        await row.locator('a.show_extras').click();
        const controls = row.locator('xpath=following-sibling::tr[1]');
        await expect(controls.getByRole('link', {name: 'Edit', exact: true})).toBeVisible({timeout: T});
        return controls;
    }

    /** The "Add Announcement Type" / "Edit" window (the last visible dialog). */
    window() {
        return this.page.locator('[role="dialog"]:visible').last();
    }

    /** The window's "Name" box of the given language (`name[en]` / `name[fr_CA]`). */
    nameInput(locale = 'en') {
        return this.window().locator(`input[name="name[${locale}]"]`);
    }

    /**
     * The second language's box shows under the first, once that has the
     * focus, with the language's name in gray inside it (Fields).
     */
    async expectSecondNameBox(locale, language) {
        await expect(this.nameInput(locale)).toBeVisible({timeout: T});
        await expect(this.nameInput(locale)).toHaveAttribute('placeholder', language);
        await expect
            .poll(
                async () => {
                    const [a, b] = [await this.nameInput('en').boundingBox(), await this.nameInput(locale).boundingBox()];
                    if (!a || !b) return 'not drawn';
                    return b.y >= a.y + a.height - 1 ? 'under' : JSON.stringify({a, b});
                },
                {message: `the ${language} box stands under the first`, timeout: T}
            )
            .toBe('under');
    }

    async openAdd() {
        await this.addLink().click();
        await expect(this.window().getByRole('heading', {name: 'Add Announcement Type'})).toBeVisible({timeout: T});
        await expect(this.nameInput('en')).toBeVisible({timeout: T});
    }

    async openEdit(name) {
        const controls = await this.openRowControls(name);
        await controls.getByRole('link', {name: 'Edit', exact: true}).click();
        await expect(this.window().getByRole('heading', {name: 'Edit', exact: true})).toBeVisible({timeout: T});
        await expect(this.nameInput('en')).toBeVisible({timeout: T});
        await expect(this.nameInput('en')).toHaveValue(name, {timeout: T});
    }

    windowSaveButton() {
        return this.window().getByRole('button', {name: 'Save', exact: true});
    }

    /** "Cancel" is a link on this legacy form (pitfall 7). */
    windowCancelLink() {
        return this.window().getByRole('link', {name: 'Cancel', exact: true});
    }

    /** Press the window's "Save", bounded by the grid's update request. */
    async save() {
        const saved = this.page.waitForResponse(
            (r) => /update-announcement-type/.test(r.url()) && r.request().method() === 'POST' && r.ok(),
            {timeout: T}
        );
        await this.windowSaveButton().click();
        await saved;
    }

    /** The window's "This field is required." under "Name" (the browser-side refusal, `label.error`). */
    nameError() {
        return this.window().locator('label.error, .error').filter({hasText: 'This field is required.'}).first();
    }

    /** The top-right toast with the given sentence ("Announcement type added."). */
    toast(text) {
        return this.page.locator('[class*=notification]:visible').filter({hasText: text}).first();
    }

    /** The "Remove" confirmation dialog. */
    confirmDialog() {
        return this.page.locator('[role="dialog"]:visible').filter({hasText: 'Are you sure you wish to delete this item?'}).last();
    }

    /** Open the row's controls and press "Remove"; the confirm is on screen. */
    async openRemove(name) {
        const controls = await this.openRowControls(name);
        await controls.getByRole('link', {name: 'Remove', exact: true}).click();
        await expect(this.confirmDialog()).toBeVisible({timeout: T});
    }
}
exports.AnnouncementTypesGrid = AnnouncementTypesGrid;

exports.AnnouncementsPage = class AnnouncementsPage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath the server's url path
     */
    constructor(page, contextPath) {
        this.page = page;
        this.contextPath = contextPath;
    }

    /** Open the page by its address in the given interface language and wait for its heading. */
    async goto({locale = 'en'} = {}) {
        await this.page.goto(`/index.php/${this.contextPath}/${locale}/management/settings/announcements`);
        await expect(this.heading()).toBeVisible({timeout: T});
    }

    /** The page's heading, read by CSS (the panel is a sibling of the tabs). */
    heading() {
        return this.page.locator('main h1');
    }

    tab(name) {
        return this.page.locator('main').getByRole('tab', {name, exact: true});
    }

    /** The "Announcements" tab's list panel. */
    list() {
        return new AnnouncementsList(this.page, this.page.locator('main .listPanel').first());
    }

    /** The "Announcement Types" tab's grid. */
    types() {
        return new AnnouncementTypesGrid(this.page, this.page.locator('#announcementTypes:visible').first());
    }

    async openTypesTab() {
        await this.tab('Announcement Types').click();
        await expect(this.page.locator('#announcementTypes:visible').first()).toBeVisible({timeout: T});
    }

    async openAnnouncementsTab() {
        await this.tab('Announcements').click();
        await expect(this.list().panel).toBeVisible({timeout: T});
    }
};

// -------------------------------------------------------------------------
// The "Add Announcement" / "Edit Announcement" side panel (Fields)
// -------------------------------------------------------------------------

const AnnouncementPanel = class AnnouncementPanel {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {'Add Announcement' | 'Edit Announcement'} title
     */
    constructor(page, title) {
        this.page = page;
        this.title = title;
        this.dialog = page.getByRole('dialog', {name: title});
    }

    /** The panel with its footer's "Save" on screen (the form renders after the dialog). */
    async expectOpen() {
        await expect(this.dialog).toBeVisible({timeout: T});
        await expect(this.saveButton()).toBeVisible({timeout: T});
    }

    /** The field wrapper holding the given control (`.pkpFormField`). */
    fieldOf(controlSelector) {
        return this.dialog.locator('.pkpFormField').filter({has: this.page.locator(controlSelector)});
    }

    titleField(locale = 'en') {
        return this.fieldOf(`input[name="title-${locale}"]`);
    }

    titleInput(locale = 'en') {
        return this.dialog.locator(`input[name="title-${locale}"]`);
    }

    shortDescriptionField(locale = 'en') {
        return this.fieldOf(`#announcement-descriptionShort-control-${locale}_ifr`);
    }

    announcementField(locale = 'en') {
        return this.fieldOf(`#announcement-description-control-${locale}_ifr`);
    }

    imageField() {
        return this.dialog.locator('.pkpFormField--uploadImage');
    }

    expiryField() {
        return this.fieldOf('input[name="dateExpire"]');
    }

    expiryInput() {
        return this.dialog.locator('input[name="dateExpire"]');
    }

    /** The "Announcement Type" field (present only while the server has a type). */
    typeField() {
        return this.fieldOf('input[name="typeId"]');
    }

    /** The round button of the given type name. */
    typeRadio(name) {
        return this.typeField().getByRole('radio', {name, exact: true});
    }

    typeRadios() {
        return this.dialog.locator('input[name="typeId"]');
    }

    sendEmailField() {
        return this.fieldOf('input[name="sendEmail"]');
    }

    sendEmailBox() {
        return this.dialog.getByRole('checkbox', {name: 'Send an email about this to all registered users.', exact: true});
    }

    /** A field's label element. */
    label(field) {
        return field.locator('label.pkpFormFieldLabel').first();
    }

    /**
     * A second language's box stands beside the first's, labelled with the
     * language alone ("French"); a screen reader reads `spoken` ("Title in
     * French") in its place (Fields; Rule 14).
     */
    async expectSecondLanguageBox(first, second, language, spoken) {
        await expect(second).toBeVisible({timeout: T});
        await expect(this.label(second).locator('[aria-hidden="true"]').first()).toHaveText(language);
        await expect(this.label(second).locator('.-screenReader').first()).toHaveText(spoken);
        await expectScreenReaderOnly(this.label(second).locator('.-screenReader').first(), `"${spoken}"`);
        await expect
            .poll(
                async () => {
                    const [a, b] = [await first.boundingBox(), await second.boundingBox()];
                    if (!a || !b) return 'not drawn';
                    return b.x >= a.x + a.width - 1 && b.y < a.y + a.height && a.y < b.y + b.height ? 'beside' : JSON.stringify({a, b});
                },
                {message: `the box of "${spoken}" stands beside the first language's`, timeout: T}
            )
            .toBe('beside');
    }

    /** The field's message under its box (`.pkpFieldError`). */
    fieldError(field) {
        return field.locator('.pkpFieldError');
    }

    /** A rich-text box's editable body once TinyMCE has made it editable. */
    async richBody(field) {
        const frame = field.locator('iframe').first();
        await expect(frame).toBeVisible({timeout: T});
        // contenteditable comes before the editor's init, which wipes what
        // was typed earlier: wait for `initialized` (shared/playwright/support/richtext.js).
        await waitForEditorReady(this.page, await editorIdOf(frame));
        const body = frame.contentFrame().locator('body');
        await expect(body).toHaveAttribute('contenteditable', 'true', {timeout: T});
        return body;
    }

    /** Replace a rich-text box's content with `text` (empty clears it). */
    async setRich(field, text) {
        const body = await this.richBody(field);
        await body.click();
        await this.page.keyboard.press('ControlOrMeta+A');
        await this.page.keyboard.press('Delete');
        if (text) {
            await body.pressSequentially(text);
        }
        await expect(body).toHaveText(text ? text : '', {timeout: T});
    }

    async typeShortDescription(text, locale = 'en') {
        await this.setRich(this.shortDescriptionField(locale), text);
    }

    async typeAnnouncement(text, locale = 'en') {
        await this.setRich(this.announcementField(locale), text);
    }

    /** A rich-text box's text as shown. */
    async richText(field) {
        return (await this.richBody(field)).innerText();
    }

    /**
     * A rich-text box shows exactly `text`, auto-waited: the panel opened
     * for "Edit" fills its editors from the fetched announcement after they
     * start, so a read right after the editor is editable can be empty
     (.reports/flake-s26/fixC/diagnosis.md).
     */
    async expectRichText(field, text) {
        await expect(await this.richBody(field)).toHaveText(text, {timeout: T});
    }

    /** The language button at the top of a two-language panel ("French"). */
    localeButton(name) {
        return this.dialog.locator('.pkpFormLocales button').filter({hasText: name});
    }

    /** The dropzone's hidden file input (appended to the body, so the last one on the page). */
    fileInput() {
        return this.page.locator('input[type=file]').last();
    }

    /** The preview image ("Preview of the currently selected image."). */
    preview() {
        return this.imageField().locator('.pkpFormField--upload__preview img');
    }

    altTextInput() {
        return this.imageField().locator('input.pkpFormField--uploadImage__altTextInput');
    }

    removeButton() {
        return this.imageField().getByRole('button', {name: 'Remove', exact: true});
    }

    restoreButton() {
        return this.imageField().getByRole('button', {name: 'Restore Original', exact: true});
    }

    uploadFileButton() {
        return this.imageField().getByRole('button', {name: 'Upload File', exact: true});
    }

    /**
     * The drop box with its "Upload File": beside a picture it stays in the
     * page for a screen reader alone (`.-screenReader`, clipped to a pixel),
     * which Playwright still counts as visible.
     */
    dropBoxArea() {
        return this.imageField()
            .locator('.pkpFormField--upload__control > div')
            .filter({has: this.page.locator('.pkpFormField--upload__addFile')});
    }

    /** The empty drop box and "Upload File" are on screen, and no picture is. */
    async expectDropBoxShown() {
        await expect(this.preview()).toHaveCount(0);
        await expect(this.altTextInput()).toHaveCount(0);
        await expect(this.dropBoxArea()).not.toHaveClass(/-screenReader/);
        await expect(this.dropBoxArea().getByText('Drop files here to upload', {exact: true})).toBeVisible();
        await expect(this.uploadFileButton()).toBeVisible();
    }

    /** A picture and its "Alternate text" box stand in place of the drop box (Fields "Image"). */
    async expectPictureInPlaceOfDropBox() {
        await expect(this.preview()).toBeVisible();
        await expect(this.altTextInput()).toBeVisible();
        await expect(this.removeButton()).toBeVisible();
        await expect(this.dropBoxArea()).toHaveClass(/-screenReader/);
    }

    /** The upload box (the drop area with "Drop files here to upload", and "Upload File"); it stays in the page while a picture is previewed. */
    uploadBox() {
        return this.imageField().locator('.pkpFormField--upload__control > div').filter({has: this.page.locator('.pkpFormField--upload__uploadActions')});
    }

    /**
     * The upload box is off the screen: while a picture is previewed its
     * wrapper shrinks to one pixel for screen readers (`-screenReader`),
     * so its size is read, never the texts' presence (footnote s2).
     */
    async expectUploadBoxOffScreen() {
        await expect(this.uploadBox()).toHaveCount(1);
        await expect
            .poll(async () => {
                const box = await this.uploadBox().boundingBox();
                return !!box && box.width <= 1 && box.height <= 1;
            }, {message: 'the upload box is one pixel wide and high', timeout: T})
            .toBe(true);
    }

    /** The upload box is on the screen, with "Drop files here to upload" and "Upload File" inside it. */
    async expectUploadBoxOnScreen() {
        const parts = [this.uploadBox().getByText('Drop files here to upload', {exact: true}), this.uploadFileButton()];
        for (const part of parts) {
            await expect(part).toBeVisible({timeout: T});
        }
        await expect
            .poll(async () => {
                const box = await this.uploadBox().boundingBox();
                const inner = await Promise.all(parts.map((part) => part.boundingBox()));
                return !!box && inner.every((b) => !!b && b.width > 1 && b.x >= box.x && b.x + b.width <= box.x + box.width + 1 && b.y + b.height <= box.y + box.height + 1);
            }, {message: 'the upload box holds its two parts at their full size', timeout: T})
            .toBe(true);
    }

    /** The box's refusal of a file ("You can't upload files of this type."). */
    dropzoneError() {
        return this.fieldError(this.imageField());
    }

    /** The refused file's entry in the box (its name and the "REMOVE FILE" link). */
    refusedFile() {
        return this.imageField().locator('.dz-preview.dz-error');
    }

    /** The refused entry's "REMOVE FILE" link (`a.dz-remove`). */
    removeFileLink() {
        return this.refusedFile().locator('a.dz-remove');
    }

    /** Drop an image into the box, bounded by its temporary-file upload answering OK, and wait for the preview. */
    async uploadImage(filePath) {
        const uploaded = this.page.waitForResponse(
            (r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST' && r.ok(),
            {timeout: T}
        );
        await this.fileInput().setInputFiles(filePath);
        await uploaded;
        await expect(this.preview()).toBeVisible({timeout: T});
    }

    /**
     * Drop a file into the box the box lets in whatever its content (a text
     * file named ".png", footnote s8), bounded by its temporary-file upload
     * answering OK, and wait for the box's "Alternate text" and "Remove";
     * the preview is not waited for (its emptiness is Categories A17's).
     *
     * @param {string | {name: string, mimeType: string, buffer: Buffer}} file
     */
    async chooseFile(file) {
        const uploaded = this.page.waitForResponse(
            (r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST' && r.ok(),
            {timeout: T}
        );
        await this.fileInput().setInputFiles(file);
        await uploaded;
        await expect(this.altTextInput()).toBeVisible({timeout: T});
        await expect(this.removeButton()).toBeVisible({timeout: T});
    }

    /** The chosen file's name as the box lists it (`.dz-filename`). */
    chosenFileName() {
        return this.imageField().locator('.dz-filename');
    }

    /** The first message under "Image" (the clipped drop box repeats a save's refusal for a screen reader). */
    imageError() {
        return this.fieldError(this.imageField()).first();
    }

    /**
     * Press Save on a panel the server refuses (a picture "Save" turns
     * down, Fields "Image"): bounded by the announcements API answering
     * 400; the summary reads `summary` and the panel stays open. Returns
     * the refusal's body.
     */
    async saveRefusedByServer(summary = 'Please correct one error.') {
        const refused = this.page.waitForResponse(
            (r) => /\/api\/v1\/announcements(\/\d+)?$/.test(r.url()) && r.request().method() === 'POST',
            {timeout: T}
        );
        await this.saveButton().click();
        const response = await refused;
        expect(response.status(), 'the save is refused').toBe(400);
        await expect(this.errorSummary()).toContainText(summary, {timeout: T});
        await expect(this.dialog).toBeVisible();
        return response.json().catch(() => null);
    }

    saveButton() {
        return this.dialog.getByRole('button', {name: 'Save', exact: true});
    }

    /** The error summary in the footer, next to "Save" (`.pkpFormErrors`). */
    errorSummary() {
        return this.dialog.locator('.pkpFormErrors');
    }

    /** A "Go to {field}: {message}" button of the summary, for a screen reader only (`ul.-screenReader`). */
    errorLink(text) {
        return this.errorSummary().locator('ul.-screenReader').getByRole('button', {name: text, exact: true});
    }

    /** "Jump to next error", drawn beside the error count. */
    jumpButton() {
        return this.errorSummary().getByRole('button', {name: 'Jump to next error', exact: true});
    }

    /** The error count stands at the foot of the panel, to the left of "Save" (Fields). */
    async expectErrorCountLeftOfSave() {
        await expectLeftOfSave(this.errorSummary(), this.saveButton());
    }

    /**
     * Press Save, bounded by the announcements API answering OK (useFetch
     * tunnels PUT via POST, so an edit is a POST too), and wait for the
     * panel to close. Returns the saved announcement's number.
     */
    async save() {
        const saved = this.page.waitForResponse(
            (r) => /\/api\/v1\/announcements(\/\d+)?$/.test(r.url()) && r.request().method() === 'POST' && r.ok(),
            {timeout: T}
        );
        await this.saveButton().click();
        const response = await saved;
        await expect(this.dialog).toHaveCount(0, {timeout: T});
        const body = await response.json().catch(() => null);
        return body && typeof body.id === 'number' ? body.id : null;
    }

    /**
     * Press Save on a panel the form refuses in place: the summary reads
     * `summary`, the panel stays open and Save is grayed out (Fields).
     */
    async saveRefused(summary = 'Please correct one error.') {
        await this.saveButton().click();
        await expect(this.errorSummary()).toContainText(summary, {timeout: T});
        await expect(this.dialog).toBeVisible();
        await expect(this.saveButton()).toBeDisabled();
    }

    /** The panel's close control. */
    async close() {
        await this.dialog.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(this.dialog).toHaveCount(0, {timeout: T});
    }
};
exports.AnnouncementPanel = AnnouncementPanel;

// -------------------------------------------------------------------------
// The reader's side (Rules 9–12)
// -------------------------------------------------------------------------

/** The top-level items of the header's primary navigation, in order. */
exports.primaryNavItems = async function primaryNavItems(page) {
    const nav = page.locator('#navigationPrimary');
    await expect(nav).toBeVisible({timeout: T});
    return nav.locator('> li > :is(a, button)').allInnerTexts().then((items) => items.map((s) => s.replace(/\s+/g, ' ').trim()));
};

/** The header's item of the given name ("Announcements"). */
exports.primaryNavItem = function primaryNavItem(page, name) {
    return page.locator('#navigationPrimary > li > :is(a, button)').filter({hasText: new RegExp(`^\\s*${escapeRe(name)}\\s*$`)});
};

/** The "Skip to announcements" link of the skip links. */
exports.skipToAnnouncements = function skipToAnnouncements(page) {
    return page.locator('.cmp_skip_to_content a[href="#homepageAnnouncements"]');
};

/** The header's menu links by their text (the site's own header has no primary menu, only the user menu). */
exports.headerMenuLink = function headerMenuLink(page, name) {
    return page.locator('header .pkp_site_nav_menu a').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)});
};

/** Every link to the Announcements page itself (its address ends there; an announcement's page has a number after it). */
exports.announcementsPageLinks = function announcementsPageLinks(page) {
    return page.locator('a[href$="/announcement"]');
};

/**
 * A summary (`article.obj_announcement_summary`) on the Announcements page
 * or in the home page block: its parts as locators.
 */
function summaryParts(article) {
    return {
        article,
        image: article.locator('img'),
        titleLink: article.locator('.obj_announcement_summary_details h2 a, .obj_announcement_summary_details h3 a, h2 a, h3 a').first(),
        date: article.locator('.date'),
        summary: article.locator('.summary'),
        readMore: article.locator('a.read_more'),
        readMoreVisible: article.locator('a.read_more [aria-hidden]'),
        readMoreScreenReader: article.locator('a.read_more .pkp_screen_reader'),
    };
}

/** The public Announcements page (`{path}/announcement`, Rule 9). */
exports.PublicAnnouncements = class PublicAnnouncements {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath the server's url path ('index' for the site's page)
     */
    constructor(page, contextPath) {
        this.page = page;
        this.contextPath = contextPath;
    }

    url(locale = '') {
        return `/index.php/${this.contextPath}${locale ? `/${locale}` : ''}/announcement`;
    }

    /** Open the page and wait for its heading; returns the navigation response. */
    async goto(locale = '') {
        const response = await this.page.goto(this.url(locale));
        await expect(this.heading()).toBeVisible({timeout: T});
        return response;
    }

    container() {
        return this.page.locator('.page_announcements');
    }

    heading() {
        return this.container().locator('h1').first();
    }

    breadcrumb() {
        return this.container().locator('.cmp_breadcrumbs');
    }

    /** The "Edit" link a signed-in manager sees under the heading (`a.cmp_edit_link`). */
    editLink() {
        return this.container().locator('a.cmp_edit_link');
    }

    list() {
        return this.container().locator('ul.cmp_announcements');
    }

    articles() {
        return this.list().locator('> li > article');
    }

    async titles() {
        return this.articles().locator('h2 a').allInnerTexts().then((items) => items.map((s) => s.trim()));
    }

    /** The summary whose title reads `title`. */
    summary(title) {
        return summaryParts(
            this.articles().filter({has: this.page.locator('h2 a', {hasText: new RegExp(`^\\s*${escapeRe(title)}\\s*$`)})})
        );
    }
};

/** An announcement's own page (`{path}/announcement/view/{id}`, Rule 10). */
exports.AnnouncementView = class AnnouncementView {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath the server's url path
     */
    constructor(page, contextPath) {
        this.page = page;
        this.contextPath = contextPath;
    }

    url(id, locale = '') {
        return `/index.php/${this.contextPath}${locale ? `/${locale}` : ''}/announcement/view/${id}`;
    }

    /** Open the page by its address; returns the navigation response (the page may land on the list instead). */
    async goto(id, locale = '') {
        return this.page.goto(this.url(id, locale));
    }

    container() {
        return this.page.locator('.page_announcement');
    }

    article() {
        return this.container().locator('article.obj_announcement_full');
    }

    heading() {
        return this.article().locator('h1').first();
    }

    breadcrumb() {
        return this.container().locator('.cmp_breadcrumbs_announcement');
    }

    /** The breadcrumb's "Announcements" link. */
    announcementsCrumb() {
        return this.breadcrumb().getByRole('link', {name: 'Announcements', exact: true});
    }

    date() {
        return this.article().locator('.date');
    }

    image() {
        return this.article().locator('img');
    }

    description() {
        return this.article().locator('.description');
    }

    /** Every link of the page's container (the two crumbs, and nothing else). */
    links() {
        return this.container().locator('a');
    }
};

/** The home page's announcements block (`section.cmp_announcements`, Rule 11). */
exports.homeBlock = function homeBlock(page) {
    const section = page.locator('section.cmp_announcements');
    const articles = section.locator('article');
    return {
        section,
        heading: section.locator('h2').first(),
        anchor: section.locator('#homepageAnnouncements'),
        articles,
        /** The newest announcement as a full summary (the first article). */
        first: summaryParts(articles.first()),
        /** The further items (title links with their dates) under `div.more`. */
        more: section.locator('div.more article'),
        moreTitles: () => section.locator('div.more article a').allInnerTexts().then((items) => items.map((s) => s.trim())),
        moreDates: section.locator('div.more article .date'),
        /** The heading "Announcements" is read by a screen reader only (Rule 11). */
        expectHeadingForScreenReader: async () => {
            await expect(section.locator('h2').first()).toHaveText('Announcements');
            await expectScreenReaderOnly(section.locator('h2').first(), "the block's heading");
        },
        /**
         * Where the title links stand from the first summary: 'beside' it
         * (a wide window) or 'below' it (a narrow one) (Rule 11).
         */
        expectMoreStands: async (place) => {
            await page.waitForLoadState('load');
            await expect
                .poll(
                    async () => {
                        const a = await articles.first().boundingBox();
                        const b = await section.locator('div.more').boundingBox();
                        if (!a || !b) return 'not drawn';
                        if (b.x >= a.x + a.width - 2 && b.y < a.y + a.height) return 'beside';
                        return b.y >= a.y + a.height - 2 ? 'below' : JSON.stringify({a, b});
                    },
                    {message: `the title links stand ${place} the first summary`, timeout: T}
                )
                .toBe(place);
        },
    };
};

/**
 * The address sends a signed-out visitor to the Login page of a server
 * closed to visitors (Actors row 4).
 */
exports.expectLoginPage = async function expectLoginPage(page, contextPath, url) {
    await page.goto(url);
    await expect(page).toHaveURL(new RegExp(`/index\\.php/${contextPath}/(en/)?login\\?source=`));
    await expect(page.locator('form#login')).toBeVisible({timeout: T});
    await expect(page.locator('.pkp_structure_main h1').first()).toHaveText('Login');
};

/** The server's (or the site's) home page in a page, in the given language ('' for the bare address). */
exports.gotoHome = async function gotoHome(page, contextPath, locale = '') {
    const response = await page.goto(`/index.php/${contextPath}${locale ? `/${locale}` : ''}`);
    await expect(page.locator('.pkp_structure_main')).toBeVisible({timeout: T});
    return response;
};

/** The bare "404 Not Found" page the app answers for a refused public address. */
exports.expectNotFound = async function expectNotFound(page, url) {
    const response = await page.goto(url);
    expect(response && response.status(), `${url} answers 404`).toBe(404);
    await expect(page.locator('h1')).toHaveText('404 Not Found');
    await expect(page.locator('#navigationPrimary')).toHaveCount(0);
};

// -------------------------------------------------------------------------
// The S7 absence: no announcement feed plugin on a preprint server (Rule 18)
// -------------------------------------------------------------------------

/**
 * Open Settings › Website › Plugins and return the grid's rows
 * (`#pluginGridContainer tr.gridRow`), on screen once the grid has loaded.
 */
exports.pluginRows = async function pluginRows(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/en/management/settings/website`);
    const tab = page.locator('#plugins-button').first();
    await expect(tab).toBeVisible({timeout: T});
    await tab.click();
    const rows = page.locator('#pluginGridContainer tr.gridRow');
    await expect(rows.first()).toBeVisible({timeout: T});
    return rows;
};

/**
 * Open Settings › Website › Appearance › Setup and return the "Sidebar"
 * field (the list of block checkboxes).
 */
exports.sidebarField = async function sidebarField(page, contextPath) {
    await page.goto(`/index.php/${contextPath}/en/management/settings/website`);
    const tab = page.locator('#appearance-button').first();
    await expect(tab).toBeVisible({timeout: T});
    if ((await tab.getAttribute('aria-selected')) !== 'true') {
        await tab.click();
    }
    const appearance = page.locator('#appearance').first();
    await appearance.getByRole('tab', {name: 'Setup', exact: true}).click();
    const field = appearance.locator('[role="tabpanel"]:visible .pkpFormField').filter({hasText: 'Sidebar'}).first();
    await expect(field).toBeVisible({timeout: T});
    return field;
};

/** A feed's address as a journal's plugin would answer it (`gateway/plugin/AnnouncementFeedGatewayPlugin/{atom|rss2|rss}`). */
exports.feedUrl = function feedUrl(contextPath, type) {
    return `/index.php/${contextPath}/gateway/plugin/AnnouncementFeedGatewayPlugin/${type}`;
};
