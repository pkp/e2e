// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/pages/AnnouncementsPages.js
 *
 * OMP-local Page Objects for the Announcements feature of stable-3_5_0
 * (spec: lines/stable-3_5_0/docs/specs/U12-announcements.md). The OJS and
 * OPS suites keep their own copies (PRINCIPLES M1); the settings form, list
 * panel, side panel, types grid and public templates are lib/pkp's, so the
 * shapes match, with the press's own strings where they differ
 * ("Additional Information" for the introduction, OMP1; the "Edit" link's
 * screen-reader span "Open a new page to edit this information").
 *
 * Surfaces:
 * - AnnouncementSettingsTab — Settings › Website › Setup › Announcements
 *   (the press's form) and, through `SiteAnnouncementsTab`, the same form
 *   on Administration › Site Settings › Announcements › "Settings".
 * - AnnouncementsPage — the press's Announcements page
 *   (`management/settings/announcements`): heading, the two tabs, the
 *   list panel (`AnnouncementsList`, its "Search" filtered by the keys
 *   typed alone, "Clear search phrase") and the types grid
 *   (`AnnouncementTypesGrid`).
 * - AnnouncementPanel — the "Add Announcement" / "Edit Announcement" side
 *   panel: "Title", the two TinyMCE boxes, "Image" with its preview,
 *   "Expiry Date", "Announcement Type", "Send Email", the language button,
 *   the refusal summary, "Save" and "Close"; an "Add Announcement" save
 *   waits for a posted second of its own, so the newest row is the first.
 * - AnnouncementTypeWindow — the legacy "Add Announcement Type" / "Edit"
 *   window ("Name" per language, "Save", "Cancel").
 * - PublicAnnouncements — the visitor's side: the Announcements page, an
 *   announcement's page, the home page block (its heading for a screen
 *   reader only, its two halves side by side or one under the other), the
 *   header item, and the Login page a press closed to visitors shows
 *   instead, on a press and on the site.
 * - expectScreenReaderOnly / expectPictureDrawn — a part clipped for a
 *   screen reader, which `toBeVisible()` passes on; a picture the browser
 *   loaded.
 * - sideMenuLabels / sideMenuDrawings — the editorial side menu's entries
 *   and their icons, in order.
 *
 * Labels are the live locale strings; DOM shapes confirmed against the
 * running stable-3_5_0 OMP app by the claim check (the kept scripts under
 * lines/stable-3_5_0/shared/playwright/checks/U12-stable-3_5_0/, 2026-12-25)
 * and while this suite was run.
 */
const {expect} = require('@playwright/test');
const {waitForJQueryIdle} = require('../../../../shared/playwright/support/legacy.js');
const {tabAddressWritten} = require('../../../../shared/playwright/support/vue-tabs.js');

const T = 30_000;

/** When the last "Save" of an "Add Announcement" answered, in this worker. */
let lastAddAt = 0;

/**
 * The part is on the page for a screen reader only: `toBeVisible()` passes
 * on it (lines/stable-3_5_0/NOTES.md), so its clipping is read, once the
 * page's style sheets are in (patterns.md parallel lesson 16). The back
 * office shrinks such a part to a pixel; the reader's pages keep its box and
 * clip it (`clip: rect(1px, …)`).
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
                    for (let e = el; e && e !== document.body; e = e.parentElement) {
                        const box = e.getBoundingClientRect();
                        const style = getComputedStyle(e);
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
 * `second` stands where `place` says from `first`: 'beside' it (to its
 * right, on the same lines) or 'below' it.
 */
async function expectStands(first, second, place, message) {
    await first.page().waitForLoadState('load');
    await expect
        .poll(
            async () => {
                const [a, b] = [await first.boundingBox(), await second.boundingBox()];
                if (!a || !b) return 'not drawn';
                if (b.x >= a.x + a.width - 2 && b.y < a.y + a.height && a.y < b.y + b.height) return 'beside';
                return b.y >= a.y + a.height - 2 ? 'below' : JSON.stringify({a, b});
            },
            {message, timeout: T}
        )
        .toBe(place);
}

/** The Website settings page on a context, with the locale segment. */
function websiteSettingsUrl(contextPath, locale = 'en') {
    return `/index.php/${contextPath}/${locale}/management/settings/website`;
}
exports.websiteSettingsUrl = websiteSettingsUrl;

/** The press's Announcements page (the manager's), with the locale segment. */
function announcementsPageUrl(contextPath, locale = 'en') {
    return `/index.php/${contextPath}/${locale}/management/settings/announcements`;
}
exports.announcementsPageUrl = announcementsPageUrl;

/** The "Site Navigation" side menu's entries, in order (patterns.md pitfall 2). */
async function sideMenuLabels(page) {
    const nav = page.getByRole('navigation', {name: 'Site Navigation'});
    await expect(nav).toBeVisible({timeout: T});
    const labels = await nav.locator('[role="button"]').allInnerTexts();
    return labels.map((label) => label.replace(/\s+/g, ' ').trim());
}
exports.sideMenuLabels = sideMenuLabels;

/** The side menu's "Announcements" entry. */
function sideMenuEntry(page, label) {
    return page
        .getByRole('navigation', {name: 'Site Navigation'})
        .locator('[role="button"]')
        .filter({hasText: new RegExp(`^\\s*${label}\\s*$`)});
}
exports.sideMenuEntry = sideMenuEntry;

/**
 * Each side menu entry's icon drawing (its `svg path`s' `d`, joined; '' for
 * an entry with no icon), in the order of `sideMenuLabels`.
 */
async function sideMenuDrawings(page) {
    const nav = page.getByRole('navigation', {name: 'Site Navigation'});
    await expect(nav).toBeVisible({timeout: T});
    return nav
        .locator('[role="button"]')
        .evaluateAll((entries) =>
            entries.map((entry) => [...entry.querySelectorAll('svg path')].map((p) => p.getAttribute('d') || '').join(' '))
        );
}
exports.sideMenuDrawings = sideMenuDrawings;

/**
 * Wait until a TinyMCE editor is initialized and return its body (inside
 * the editor's iframe, `#{id}_ifr`).
 */
async function richBody(page, root, id) {
    await page.waitForFunction(
        (textareaId) => {
            // @ts-ignore TinyMCE is the app's global
            const editor = window.tinymce?.get(textareaId);
            return !!editor?.initialized;
        },
        id,
        {timeout: T}
    );
    return root.locator(`iframe#${id}_ifr`).contentFrame().locator('body');
}

/** Replace a TinyMCE editor's content by typing (empty `text` clears it). */
async function typeRich(page, root, id, text) {
    const body = await richBody(page, root, id);
    await body.click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    if (text) {
        await body.pressSequentially(text);
    }
}

/**
 * The "Announcements" settings form (`announcementSettings`): the press's
 * Setup side tab or the site's "Settings" side tab. `root` is the visible
 * tab panel holding the form.
 */
class AnnouncementSettingsForm {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Locator} root
     */
    constructor(page, root) {
        this.page = page;
        this.root = root;
    }

    /** The "Announcements" group ("Enable announcements" and its sentence). */
    enableField() {
        return this.root.locator('.pkpFormField').filter({has: this.page.locator('input[name="enableAnnouncements"]')});
    }

    /** The group's sentence under its label. */
    enableDescription() {
        return this.root.locator('#announcementSettings-enableAnnouncements-description');
    }

    /** "Enable announcements". */
    enableBox() {
        return this.root.getByRole('checkbox', {name: 'Enable announcements', exact: true});
    }

    /** The introduction field ("Additional Information" on a press, OMP1). */
    introductionField(locale = 'en') {
        return this.root
            .locator('.pkpFormField')
            .filter({has: this.page.locator(`#announcementSettings-announcementsIntroduction-control-${locale}`)});
    }

    /** The introduction's help text (a screen-reader span beside the label). */
    introductionTooltip(locale = 'en') {
        return this.root.locator(`#announcementSettings-announcementsIntroduction-tooltip-${locale}`);
    }

    /** Type the introduction (TinyMCE). */
    async typeIntroduction(text, locale = 'en') {
        await typeRich(this.page, this.root, `announcementSettings-announcementsIntroduction-control-${locale}`, text);
    }

    /** The "Display on Homepage" field. */
    countField() {
        return this.root.locator('.pkpFormField').filter({has: this.page.locator('input[name="numAnnouncementsHomepage"]')});
    }

    /** The "Display on Homepage" box. */
    countInput() {
        return this.root.locator('input[name="numAnnouncementsHomepage"]');
    }

    /** A field's label element. */
    label(field) {
        return field.locator('.pkpFormFieldLabel, legend').first();
    }

    /** A field's inline error. */
    fieldError(field) {
        return field.locator('.pkpFieldError');
    }

    /** The refusal summary in the footer ("Please correct one error." with "Jump to next error"). */
    errorSummary() {
        return this.root.locator('.pkpFormErrors');
    }

    /** "Jump to next error", drawn beside the error count. */
    jumpButton() {
        return this.errorSummary().getByRole('button', {name: 'Jump to next error', exact: true});
    }

    /** The form's "Save". */
    saveButton() {
        return this.root.getByRole('button', {name: 'Save', exact: true});
    }

    /** Press "Save" and wait for the "Saved" status (patterns.md pitfall 14). */
    async save() {
        // "Saved" stays up for five seconds, so a second save within them needs the save's own answer.
        const saved = this.page.waitForResponse(
            (r) => /\/api\/v1\/(contexts\/\d+|site)$/.test(r.url()) && r.request().method() === 'POST' && r.ok(),
            {timeout: T}
        );
        await this.saveButton().click();
        await saved;
        await expect(this.root.locator('[role="status"]').filter({hasText: 'Saved'})).toBeVisible({timeout: T});
    }

    /** Press "Save" on a form the app refuses: the summary appears and the field keeps its error. */
    async saveRefused(summaryText) {
        await this.saveButton().click();
        await expect(this.errorSummary()).toContainText(summaryText, {timeout: T});
    }
}
exports.AnnouncementSettingsForm = AnnouncementSettingsForm;

exports.AnnouncementSettingsTab = class AnnouncementSettingsTab {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        this.page = page;
    }

    /** Open Settings › Website on `contextPath`, then Setup › Announcements. */
    async goto(contextPath, {locale = 'en'} = {}) {
        await this.page.goto(websiteSettingsUrl(contextPath, locale));
        await this.openTab();
    }

    /** Select "Setup" › "Announcements" on the Website settings page already open. */
    async openTab() {
        const setupTab = this.page.locator('#setup-button');
        await expect(setupTab).toBeVisible({timeout: T});
        if ((await setupTab.getAttribute('aria-selected')) !== 'true') {
            await setupTab.click();
        }
        await this.page.locator('#setup').getByRole('tab', {name: 'Announcements', exact: true}).click();
        await expect(this.form().enableBox()).toBeVisible({timeout: T});
    }

    /** The visible tab panel under Setup. */
    panel() {
        return this.page.locator('#setup [role="tabpanel"]:visible');
    }

    /** The settings form inside it. */
    form() {
        return new AnnouncementSettingsForm(this.page, this.panel());
    }
};

exports.SiteAnnouncementsTab = class SiteAnnouncementsTab {
    /**
     * @param {import('@playwright/test').Page} page the Site Administrator's page
     */
    constructor(page) {
        this.page = page;
    }

    /** Administration › Site Settings, then the "Announcements" top tab. */
    async goto() {
        await this.page.goto('/index.php/index/admin/settings');
        await this.openTab();
    }

    /** Select the "Announcements" top tab on the Site Settings page already open. */
    async openTab() {
        const tab = this.page.locator('#announcements-button');
        await expect(tab).toBeVisible({timeout: T});
        await tab.click();
        await expect(this.sideTab('settings')).toBeVisible({timeout: T});
    }

    /** The tab's region. */
    region() {
        return this.page.locator('#announcements');
    }

    /** A side tab: `settings`, `items` or `types`. */
    sideTab(key) {
        return this.region().locator(`#announcement-${key}-button`);
    }

    /** The visible side tab panel. */
    panel() {
        return this.region().locator('[role="tabpanel"]:visible');
    }

    /** Select a side tab; returns once the address names it too, so the "enable announcements" link's own address change is not undone. */
    async openSideTab(key) {
        await this.sideTab(key).click();
        await expect(this.sideTab(key)).toHaveAttribute('aria-selected', 'true', {timeout: T});
        await tabAddressWritten(this.page, `announcement-${key}`);
    }

    /** The "You must enable announcements." sentence of a side tab, with its link. */
    notEnabledText() {
        return this.panel().getByText('You must enable announcements.', {exact: true});
    }

    /** The "enable announcements" link inside that sentence. */
    notEnabledLink() {
        return this.panel().getByRole('link', {name: 'enable announcements', exact: true});
    }

    /** The settings form on the "Settings" side tab. */
    form() {
        return new AnnouncementSettingsForm(this.page, this.panel());
    }

    /** The site's list panel on the "Announcements" side tab. */
    list() {
        return new exports.AnnouncementsList(this.page, this.panel());
    }

    /** The site's types grid on the "Announcement Types" side tab. */
    types() {
        return new exports.AnnouncementTypesGrid(
            this.page,
            this.panel().locator('[id^="component-grid-announcements-announcementtypegrid"]:visible').first()
        );
    }
};

exports.AnnouncementsPage = class AnnouncementsPage {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        this.page = page;
    }

    /** Open the press's Announcements page by its address and wait for its heading. */
    async goto(contextPath, {locale = 'en'} = {}) {
        await this.page.goto(announcementsPageUrl(contextPath, locale));
        await this.expectOpen();
    }

    /** The page's heading (read by CSS: a side panel may sit on top, pitfall 4). */
    heading() {
        return this.page.locator('main h1');
    }

    /** Wait for the page and its list panel. */
    async expectOpen() {
        await expect(this.heading()).toBeVisible({timeout: T});
        await expect(this.list().panel()).toBeVisible({timeout: T});
    }

    /** Reload the page; it opens again on the tab it was on. */
    async reload() {
        await this.page.reload();
        await expect(this.heading()).toBeVisible({timeout: T});
    }

    /** A top tab of the page: "Announcements" or "Announcement Types". */
    tab(name) {
        return this.page.getByRole('tab', {name, exact: true});
    }

    /** The list panel on the "Announcements" tab. */
    list() {
        return new exports.AnnouncementsList(this.page, this.page.locator('main'));
    }

    /** Select "Announcements" (the list). */
    async openListTab() {
        await this.tab('Announcements').click();
        await expect(this.list().panel()).toBeVisible({timeout: T});
    }

    /** Select "Announcement Types" and wait for the grid. */
    async openTypesTab() {
        await this.tab('Announcement Types').click();
        const grid = this.types();
        await expect(grid.grid()).toBeVisible({timeout: T});
        await waitForJQueryIdle(this.page);
        return grid;
    }

    /** The types grid. */
    types() {
        return new exports.AnnouncementTypesGrid(this.page, this.page.locator('#announcementTypes:visible'));
    }
};

exports.AnnouncementsList = class AnnouncementsList {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Locator} root the region holding the panel
     */
    constructor(page, root) {
        this.page = page;
        this.root = root;
    }

    /** The list panel. */
    panel() {
        return this.root.locator('.announcementsListPanel');
    }

    /** Every row, in list order. */
    rows() {
        return this.panel().locator('.listPanel__item');
    }

    /** The rows' titles, in list order. */
    titles() {
        return this.panel().locator('.listPanel__itemTitle');
    }

    /** The row whose title reads exactly `title`. */
    row(title) {
        return this.rows().filter({
            has: this.page.locator('.listPanel__itemTitle').getByText(title, {exact: true}),
        });
    }

    /** The empty list's "No items found.". */
    noItems() {
        return this.panel().getByText('No items found.', {exact: true});
    }

    /** The header's "Add Announcement". */
    addButton() {
        return this.panel().getByRole('button', {name: 'Add Announcement', exact: true});
    }

    /** The "Search" box. */
    searchBox() {
        return this.panel().locator('input[type="search"]');
    }

    /** Page controls under the list (present past 30 rows). */
    pagination() {
        return this.panel().locator('.pkpPagination');
    }

    /** "Clear search phrase", beside the box while it holds a phrase. */
    clearSearchButton() {
        return this.panel().getByRole('button', {name: 'Clear search phrase', exact: true});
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

    /** A row's "View" (a link to the public page). */
    viewLink(title) {
        return this.row(title).getByRole('link', {name: 'View', exact: true});
    }

    /** A row's "Edit". */
    editButton(title) {
        return this.row(title).getByRole('button', {name: 'Edit', exact: true});
    }

    /** A row's "Delete". */
    deleteButton(title) {
        return this.row(title).getByRole('button', {name: 'Delete', exact: true});
    }

    /** Press "Add Announcement" and wait for the "Add Announcement" panel. */
    async openAdd() {
        await this.addButton().click();
        const panel = new exports.AnnouncementPanel(this.page, 'Add Announcement');
        await panel.expectOpen();
        return panel;
    }

    /** Press a row's "Edit" and wait for the "Edit Announcement" panel. */
    async openEdit(title) {
        await this.editButton(title).click();
        const panel = new exports.AnnouncementPanel(this.page, 'Edit Announcement');
        await panel.expectOpen();
        return panel;
    }

    /**
     * Add an announcement through the panel: the fields, then "Save"; the
     * new row is the list's first (Rule 5). Returns the saved announcement (the API's
     * answer: `id` among others).
     */
    async add({title, shortDescription = null, announcement = null, dateExpire = null, sendEmail = false}) {
        const panel = await this.openAdd();
        await panel.fill({title, shortDescription, announcement, dateExpire});
        if (sendEmail) {
            await panel.sendEmailBox().check();
        }
        const saved = await panel.save();
        await this.expectFirst(title);
        return saved;
    }

    /** The row reading `title` is listed once, and first. */
    async expectFirst(title) {
        await expect(this.row(title)).toHaveCount(1, {timeout: T});
        await expect(this.titles().first()).toHaveText(title, {timeout: T});
    }

    /** The "Delete Announcement" dialog. */
    deleteDialog() {
        return this.page.getByRole('dialog').filter({
            has: this.page.getByRole('heading', {name: 'Delete Announcement'}),
        });
    }

    /** Press a row's "Delete" and wait for the dialog. */
    async openDelete(title) {
        await this.deleteButton(title).click();
        await expect(this.deleteDialog()).toBeVisible({timeout: T});
    }

    /** Answer the open dialog: "Yes" (bounded by the delete answering) or "No". */
    async answerDelete(answer) {
        const dialog = this.deleteDialog();
        if (answer === 'Yes') {
            const deleted = this.page.waitForResponse(
                (r) => /\/api\/v1\/announcements\/\d+/.test(r.url()) && r.request().method() === 'POST',
                {timeout: T}
            );
            await dialog.getByRole('button', {name: 'Yes', exact: true}).click();
            const response = await deleted;
            expect(response.ok(), `delete answered ${response.status()}`).toBe(true);
        } else {
            await dialog.getByRole('button', {name: 'No', exact: true}).click();
        }
        await expect(dialog).toHaveCount(0, {timeout: T});
    }
};

exports.AnnouncementPanel = class AnnouncementPanel {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {'Add Announcement'|'Edit Announcement'} name the panel's heading
     */
    constructor(page, name) {
        this.page = page;
        this.name = name;
    }

    /** The side panel (a dialog headed "Add Announcement" / "Edit Announcement"). */
    dialog() {
        return this.page.getByRole('dialog', {name: this.name});
    }

    /** Wait for the panel and its footer's "Save". */
    async expectOpen() {
        await expect(this.dialog()).toBeVisible({timeout: T});
        await expect(this.saveButton()).toBeVisible({timeout: T});
    }

    /** The control id of a field: `title`, `descriptionShort`, `description` (per locale), `dateExpire`, `image`. */
    static controlId(key, locale = 'en') {
        return ['dateExpire', 'image'].includes(key) ? `announcement-${key}-control` : `announcement-${key}-control-${locale}`;
    }

    /** A field's wrapper (`.pkpFormField`) by the id of its control. */
    fieldByControl(key, locale = 'en') {
        return this.dialog()
            .locator('.pkpFormField')
            .filter({has: this.page.locator(`#${AnnouncementPanel.controlId(key, locale)}`)});
    }

    /** "Title" in `locale`. */
    titleField(locale = 'en') {
        return this.fieldByControl('title', locale);
    }

    /** "Title"'s box in `locale`. */
    titleInput(locale = 'en') {
        return this.dialog().locator(`input[name="title-${locale}"]`);
    }

    /** "Short Description" (TinyMCE) in `locale`. */
    shortDescriptionField(locale = 'en') {
        return this.fieldByControl('descriptionShort', locale);
    }

    /** "Announcement" (TinyMCE) in `locale`. */
    announcementField(locale = 'en') {
        return this.fieldByControl('description', locale);
    }

    /** "Image" (the dropzone field). */
    imageField() {
        return this.dialog().locator('.pkpFormField--uploadImage');
    }

    /** "Expiry Date". */
    expiryField() {
        return this.fieldByControl('dateExpire');
    }

    /** "Expiry Date"'s box. */
    expiryInput() {
        return this.dialog().locator('input[name="dateExpire"]');
    }

    /** "Announcement Type" (present only while the press has a type). */
    typeField() {
        return this.dialog().locator('.pkpFormField').filter({has: this.page.locator('input[name="typeId"]')});
    }

    /** A type's round button, by the type's name. */
    typeRadio(name) {
        return this.typeField().getByRole('radio', {name, exact: true});
    }

    /** "Send an email about this to all registered users.". */
    sendEmailBox() {
        return this.dialog().getByRole('checkbox', {name: 'Send an email about this to all registered users.', exact: true});
    }

    /** A field's label element. */
    label(field) {
        return field.locator('.pkpFormFieldLabel, legend').first();
    }

    /**
     * A second language's box stands beside the first's, labelled with the
     * language alone ("French"); a screen reader reads `spoken` ("Title in
     * French") in its place (Fields; Rule 14).
     */
    async expectSecondLanguageBox(first, second, language, spoken) {
        await expect(second).toBeVisible({timeout: T});
        const label = this.label(second);
        await expect(label.locator('[aria-hidden="true"]').first()).toHaveText(language);
        await expect(label.locator('.-screenReader').first()).toHaveText(spoken);
        await expectScreenReaderOnly(label.locator('.-screenReader').first(), `"${spoken}"`);
        await expectStands(first, second, 'beside', `the box of "${spoken}" stands beside the first language's`);
    }

    /** A field's hint under its label. */
    description(field) {
        return field.locator('.pkpFormField__description');
    }

    /** A field's inline error. */
    fieldError(field) {
        return field.locator('.pkpFieldError');
    }

    /** The refusal summary next to "Save" ("Please correct one error." and its buttons). */
    errorSummary() {
        return this.dialog().locator('.pkpFormErrors');
    }

    /** A "Go to {field}: {message}" button of the summary, for a screen reader only. */
    errorLink(text) {
        return this.errorSummary().getByRole('button', {name: text, exact: true});
    }

    /** "Jump to next error", drawn beside the error count. */
    jumpButton() {
        return this.errorSummary().getByRole('button', {name: 'Jump to next error', exact: true});
    }

    /** The error count stands at the foot of the panel, to the left of "Save" (Fields). */
    async expectErrorCountLeftOfSave() {
        await expectStands(this.errorSummary(), this.saveButton(), 'beside', 'the error count stands to the left of "Save"');
    }

    /** The footer's "Save". */
    saveButton() {
        return this.dialog().getByRole('button', {name: 'Save', exact: true});
    }

    /** The panel's close control. */
    closeButton() {
        return this.dialog().getByRole('button', {name: 'Close', exact: true});
    }

    /** The language button at the top of the panel ("French"). */
    localeToggle(name) {
        return this.dialog().locator('.pkpFormLocales button').filter({hasText: name});
    }

    /** The TinyMCE body of a rich-text field. */
    async richBody(key, locale = 'en') {
        return richBody(this.page, this.dialog(), AnnouncementPanel.controlId(key, locale));
    }

    /** Replace a rich-text field's content by typing (empty `text` clears it). */
    async typeRich(key, text, locale = 'en') {
        await typeRich(this.page, this.dialog(), AnnouncementPanel.controlId(key, locale), text);
    }

    /** A rich-text field's text as the editor shows it. */
    async readRich(key, locale = 'en') {
        const body = await this.richBody(key, locale);
        return (await body.innerText()).trim();
    }

    /** Fill the text fields given (a null leaves the field alone). */
    async fill({title = null, shortDescription = null, announcement = null, dateExpire = null, locale = 'en'} = {}) {
        if (title !== null) {
            await this.titleInput(locale).fill(title);
        }
        if (shortDescription !== null) {
            await this.typeRich('descriptionShort', shortDescription, locale);
        }
        if (announcement !== null) {
            await this.typeRich('description', announcement, locale);
        }
        if (dateExpire !== null) {
            await this.expiryInput().fill(dateExpire);
        }
    }

    // ---- the image ----------------------------------------------------

    /** The dropzone's file input inside the panel. */
    fileInput() {
        return this.dialog().locator('input[type=file]').first();
    }

    /**
     * Drop a file the box lets in, bounded by the temporary-file upload
     * answering and the "Alternate text" box showing; the preview picture
     * is not read (a file that is no picture shows an empty one, Categories
     * A17).
     */
    async chooseImage(file) {
        const uploaded = this.page.waitForResponse(
            (r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST',
            {timeout: T}
        );
        await this.fileInput().setInputFiles(file);
        const response = await uploaded;
        expect(response.ok(), `image upload answered ${response.status()}`).toBe(true);
        await expect(this.altTextInput()).toBeVisible({timeout: T});
    }

    /** Drop a picture the box accepts: `chooseImage`, then its preview. */
    async uploadImage(file) {
        await this.chooseImage(file);
        await expect(this.preview()).toHaveCount(1, {timeout: T});
    }

    /** The chosen file's name as the box lists it (the dropzone's entry). */
    chosenFileName() {
        return this.imageField().locator('.dz-filename');
    }

    /** The message under "Image" after a refused "Save" ("There was an error uploading this image."). */
    imageError() {
        return this.imageField().locator('.pkpFieldError').first();
    }

    /** Drop a file the box refuses (client-side, nothing sent): the refusal is waited for. */
    async dropRefusedFile(file, message) {
        await this.fileInput().setInputFiles(file);
        await expect(this.fieldError(this.imageField())).toContainText(message, {timeout: T});
    }

    /** The refused file's "REMOVE FILE" link in the box. */
    removeFileLink() {
        return this.imageField().locator('a.dz-remove');
    }

    /** The box's "Upload File" button. */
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

    /** A picture, "Alternate text" and "Remove" stand in place of the drop box (Fields "Image"). */
    async expectPictureInPlaceOfDropBox() {
        await expect(this.preview()).toBeVisible();
        await expect(this.altTextInput()).toBeVisible();
        await expect(this.removeImageButton()).toBeVisible();
        await expect(this.dropBoxArea()).toHaveClass(/-screenReader/);
        await expectScreenReaderOnly(this.dropBoxArea(), 'the upload box');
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

    /** The preview picture. */
    preview() {
        return this.imageField().locator('.pkpFormField--upload__preview img');
    }

    /** The "Alternate text" box. */
    altTextInput() {
        return this.imageField().locator('input.pkpFormField--uploadImage__altTextInput');
    }

    /** The image's "Remove". */
    removeImageButton() {
        return this.imageField().getByRole('button', {name: 'Remove', exact: true});
    }

    /** The image's "Restore Original". */
    restoreImageButton() {
        return this.imageField().getByRole('button', {name: 'Restore Original', exact: true});
    }

    // ---- save / close -------------------------------------------------

    /**
     * Press "Save" and wait for the announcements API to answer OK and the
     * panel to close (Rules 5, 6). Returns the API's answer (the saved
     * announcement with its `id`). The list orders by the posted time, kept
     * to the second, so an "Add Announcement" save first waits until the
     * clock (the install's own, the same machine) has left the second the
     * one before was posted in.
     */
    async save() {
        const adding = this.name === 'Add Announcement';
        if (adding) {
            const nextSecond = Math.floor(lastAddAt / 1000) * 1000 + 1000;
            await expect.poll(() => Date.now(), {message: 'a new posted second'}).toBeGreaterThanOrEqual(nextSecond);
        }
        const saved = this.page.waitForResponse(
            (r) => /\/api\/v1\/announcements(\/\d+)?$/.test(r.url()) && r.request().method() === 'POST',
            {timeout: T}
        );
        await this.saveButton().click();
        const response = await saved;
        expect(response.ok(), `announcement save answered ${response.status()}`).toBe(true);
        if (adding) {
            lastAddAt = Date.now();
        }
        const body = await response.json();
        await expect(this.dialog()).toHaveCount(0, {timeout: T});
        return body;
    }

    /**
     * Press "Save" on a form the app refuses: the summary "Please correct
     * {n} error(s)." appears next to "Save" and the panel stays open.
     */
    async saveRefused(summaryText) {
        await this.saveButton().click();
        await expect(this.errorSummary()).toContainText(summaryText, {timeout: T});
        await expect(this.dialog()).toBeVisible();
    }

    /** Press the close control and wait for the panel to go. */
    async close() {
        await this.closeButton().click();
        await expect(this.dialog()).toHaveCount(0, {timeout: T});
    }
};

exports.AnnouncementTypesGrid = class AnnouncementTypesGrid {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Locator} grid the grid's container
     */
    constructor(page, grid) {
        this.page = page;
        this._grid = grid;
    }

    /** The grid. */
    grid() {
        return this._grid;
    }

    /** The grid's heading. */
    heading() {
        return this.grid().locator('.pkp_controllers_grid > .header h4, h4').first();
    }

    /** The "Name" column header. */
    nameColumn() {
        return this.grid().locator('th').filter({hasText: /^\s*Name\s*$/});
    }

    /** "Add Announcement Type" (a link). */
    addLink() {
        return this.grid().getByRole('link', {name: /Add Announcement Type/});
    }

    /** Every row. */
    rows() {
        return this.grid().locator('tr.gridRow');
    }

    /** The row whose name cell reads `name` (the row text is "Settings {name}"). */
    row(name) {
        return this.rows().filter({has: this.page.locator('td', {hasText: new RegExp(`(^|\\s)${name}\\s*$`)})});
    }

    /** The empty grid's sentence. */
    noneCreated() {
        return this.grid().getByText('No announcement types have been created.', {exact: true});
    }

    /** Press "Add Announcement Type" and wait for the window. */
    async openAdd() {
        await this.addLink().click();
        const window = new exports.AnnouncementTypeWindow(this.page);
        await window.expectOpen();
        return window;
    }

    /**
     * Open a row's arrow and press one of its actions ("Edit" or
     * "Remove"); the links sit in the row after it (pitfall 10).
     */
    async pressRowAction(name, action) {
        const row = this.row(name);
        await expect(row).toHaveCount(1, {timeout: T});
        await row.locator('a.show_extras').click();
        const controls = row.locator('xpath=following-sibling::tr[1]');
        const link = controls.getByRole('link', {name: action, exact: true});
        await expect(link).toBeVisible({timeout: T});
        await link.click();
    }

    /** Press a row's "Edit" and wait for the window. */
    async openEdit(name) {
        await this.pressRowAction(name, 'Edit');
        const window = new exports.AnnouncementTypeWindow(this.page);
        await window.expectOpen();
        return window;
    }

    /** The "Remove" confirmation dialog. */
    removeDialog() {
        return this.page.locator('[role="dialog"]:visible').filter({hasText: 'Are you sure you wish to delete this item?'});
    }

    /** Press a row's "Remove" and wait for the dialog. */
    async openRemove(name) {
        await this.pressRowAction(name, 'Remove');
        await expect(this.removeDialog()).toBeVisible({timeout: T});
    }

    /** Answer the open "Remove" dialog: "OK" (bounded by the delete answering) or "Cancel". */
    async answerRemove(answer) {
        const dialog = this.removeDialog();
        if (answer === 'OK') {
            const removed = this.page.waitForResponse(
                (r) => /announcement-type-grid\/delete-announcement-type/.test(r.url()) && r.request().method() === 'POST',
                {timeout: T}
            );
            await dialog.getByRole('button', {name: 'OK', exact: true}).click();
            const response = await removed;
            expect(response.ok(), `remove answered ${response.status()}`).toBe(true);
        } else {
            await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
        }
        await expect(dialog).toHaveCount(0, {timeout: T});
        await waitForJQueryIdle(this.page);
    }
};

exports.AnnouncementTypeWindow = class AnnouncementTypeWindow {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        this.page = page;
    }

    /** The window (the last visible dialog, over the page). */
    dialog() {
        return this.page.locator('[role="dialog"]:visible').filter({has: this.page.locator('form#announcementTypeForm')});
    }

    /** Wait for the window and its "Name" box. */
    async expectOpen() {
        await expect(this.dialog()).toBeVisible({timeout: T});
        await expect(this.nameInput('en')).toBeVisible({timeout: T});
        await waitForJQueryIdle(this.page);
    }

    /** "Name" in `locale` (the French twin shows once the English box is focused). */
    nameInput(locale = 'en') {
        return this.dialog().locator(`input[name="name[${locale}]"]`);
    }

    /**
     * The second language's box shows under the first, once that has the
     * focus, with the language's name in gray inside it (Fields).
     */
    async expectSecondNameBox(locale, language) {
        await expect(this.nameInput(locale)).toBeVisible({timeout: T});
        await expect(this.nameInput(locale)).toHaveAttribute('placeholder', language);
        await expectStands(this.nameInput('en'), this.nameInput(locale), 'below', `the ${language} box stands under the first`);
    }

    /** The window's heading. */
    heading() {
        return this.dialog().locator('h1, h2, h3').first();
    }

    /** The error under "Name" (the legacy form's error list). */
    nameError() {
        return this.dialog().locator('form#announcementTypeForm .error, form#announcementTypeForm .pkp_form_error, form#announcementTypeForm [class*="error"]').filter({hasText: 'This field is required.'}).first();
    }

    /** "Save". */
    saveButton() {
        return this.dialog().getByRole('button', {name: 'Save', exact: true});
    }

    /** "Cancel" (a link on the legacy form, pitfall 7). */
    cancelLink() {
        return this.dialog().getByRole('link', {name: 'Cancel', exact: true});
    }

    /** Press "Save", bounded by the grid's update answering, and wait for the window to close. */
    async save() {
        const saved = this.page.waitForResponse(
            (r) => /announcement-type-grid\/update-announcement-type/.test(r.url()) && r.request().method() === 'POST',
            {timeout: T}
        );
        await this.saveButton().click();
        const response = await saved;
        expect(response.ok(), `type save answered ${response.status()}`).toBe(true);
        await expect(this.dialog()).toHaveCount(0, {timeout: T});
        await waitForJQueryIdle(this.page);
    }

    /** Press "Save" on a name the form refuses: the message under "Name", the window open. */
    async saveRefused() {
        await this.saveButton().click();
        await expect(this.nameError()).toBeVisible({timeout: T});
        await expect(this.dialog()).toBeVisible();
    }
};

exports.PublicAnnouncements = class PublicAnnouncements {
    /**
     * @param {import('@playwright/test').Page} page a visitor's page (signed out, usually)
     */
    constructor(page) {
        this.page = page;
    }

    // ---- addresses ----------------------------------------------------

    /** A context's public address (bare on a single-language scratch press; `locale` adds the segment). */
    static contextBase(contextPath, locale = null) {
        return `/index.php/${contextPath}${locale ? `/${locale}` : ''}`;
    }

    /** The Announcements page's address. */
    static listUrl(contextPath, locale = null) {
        return `${PublicAnnouncements.contextBase(contextPath, locale)}/announcement`;
    }

    /** An announcement's page address. */
    static viewUrl(contextPath, id, locale = null) {
        return `${PublicAnnouncements.contextBase(contextPath, locale)}/announcement/view/${id}`;
    }

    /** Open the Announcements page and wait for its heading. */
    async gotoList(contextPath, {locale = null} = {}) {
        await this.page.goto(PublicAnnouncements.listUrl(contextPath, locale));
        await expect(this.heading()).toBeVisible({timeout: T});
    }

    /** Open an announcement's page (it may land on the Announcements page instead, Rule 10). */
    async gotoView(contextPath, id, {locale = null} = {}) {
        await this.page.goto(PublicAnnouncements.viewUrl(contextPath, id, locale));
        await expect(this.page.locator('.cmp_breadcrumbs, .cmp_breadcrumbs_announcement').first()).toBeVisible({timeout: T});
    }

    /** Open the home page and wait for its skip links (server-rendered, so the block read is settled). */
    async gotoHome(contextPath, {locale = null} = {}) {
        await this.page.goto(PublicAnnouncements.contextBase(contextPath, locale));
        await expect(this.skipLinks().first()).toBeAttached({timeout: T});
    }

    /**
     * Open an address the app refuses and assert the bare "404 Not Found"
     * page (HTTP 404, no header).
     */
    async expectNotFound(url) {
        const response = await this.page.goto(url);
        expect(response, 'a response').toBeTruthy();
        expect(response && response.status(), `${url} answered`).toBe(404);
        await expect(this.page.getByText('404 Not Found')).toBeVisible({timeout: T});
        await expect(this.page.locator('#navigationPrimary')).toHaveCount(0);
    }

    /**
     * The address sends a signed-out visitor to the Login page of a press
     * closed to visitors (Actors row 4).
     */
    async expectLoginPage(contextPath, url) {
        await this.page.goto(url);
        await expect(this.page).toHaveURL(new RegExp(`/index\\.php/${contextPath}/(en/)?login\\?source=`));
        await expect(this.page.locator('form#login')).toBeVisible({timeout: T});
        await expect(this.heading()).toHaveText('Login');
    }

    /** The paths every link of the page leads to (server-rendered, so settled after a navigation). */
    async linkPaths() {
        return this.page
            .locator('a[href]')
            .evaluateAll((links) => links.map((a) => /** @type {HTMLAnchorElement} */ (a).pathname));
    }

    // ---- the chrome ---------------------------------------------------

    /** The header's primary menu items, in order (top level only). */
    async headerItems() {
        const items = await this.page.locator('#navigationPrimary > li > :is(a, button)').allInnerTexts();
        return items.map((item) => item.replace(/\s+/g, ' ').trim());
    }

    /** The header's "Announcements" item. */
    headerItem(name) {
        return this.page.locator('#navigationPrimary > li > :is(a, button)').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)});
    }

    /** The header's menu links by their text (the site's own header has no primary menu, only the user menu). */
    headerMenuLink(name) {
        return this.page.locator('header .pkp_site_nav_menu a').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)});
    }

    /** Every link to the Announcements page itself (its address ends there; an announcement's page has a number after it). */
    announcementsPageLinks() {
        return this.page.locator('a[href$="/announcement"]');
    }

    /** The page's skip links. */
    skipLinks() {
        return this.page.locator('.cmp_skip_to_content a');
    }

    /** "Skip to announcements" (present only while the home block shows). */
    skipToAnnouncements() {
        return this.page.locator('.cmp_skip_to_content a[href="#homepageAnnouncements"]');
    }

    // ---- the Announcements page ---------------------------------------

    /** The breadcrumb trail, as one string. */
    breadcrumbs() {
        return this.page.locator('.cmp_breadcrumbs, .cmp_breadcrumbs_announcement').first();
    }

    /** The "Announcements" link in the breadcrumb of an announcement's page. */
    announcementsCrumb() {
        return this.breadcrumbs().getByRole('link', {name: 'Announcements', exact: true});
    }

    /** The page's heading ("Announcements", or the announcement's title). */
    heading() {
        return this.page.locator('h1').first();
    }

    /** The manager's "Edit" link under the heading. */
    editLink() {
        return this.page.locator('a.cmp_edit_link');
    }

    /** The introduction printed between the heading and the list. */
    introduction() {
        return this.page.locator('.page_announcements');
    }

    /** The list's summaries, newest first. */
    summaries() {
        return this.page.locator('ul.cmp_announcements > li > article.obj_announcement_summary');
    }

    /** The summary whose title reads `title`. */
    summary(title) {
        return this.summaries().filter({has: this.page.locator('h2, h3').getByText(title, {exact: true})});
    }

    /** The summaries' titles, in list order. */
    summaryTitles() {
        return this.summaries().locator('.obj_announcement_summary_details > h2 a, .obj_announcement_summary_details > h3 a');
    }

    /** A summary's title link. */
    titleLink(summary) {
        return summary.locator('.obj_announcement_summary_details a').first();
    }

    /** A summary's posted date. */
    date(summary) {
        return summary.locator('.date');
    }

    /** A summary's short description (the text without the "Read More" link). */
    summaryText(summary) {
        return summary.locator('.summary');
    }

    /** A summary's "Read More" link (read as "Read more about {title}"). */
    readMore(summary) {
        return summary.locator('a.read_more');
    }

    /** The words the screen shows of "Read More" (the rest is a screen reader's). */
    readMoreShown(summary) {
        return summary.locator('a.read_more [aria-hidden="true"]');
    }

    /** A summary's picture. */
    image(summary) {
        return summary.locator('img.obj_announcement_summary_image');
    }

    // ---- an announcement's page ---------------------------------------

    /** The full announcement. */
    full() {
        return this.page.locator('article.obj_announcement_full');
    }

    /** The full announcement's date. */
    fullDate() {
        return this.full().locator('.date');
    }

    /** The full announcement's picture. */
    fullImage() {
        return this.full().locator('img.obj_announcement_full_image');
    }

    /** The full announcement's text. */
    fullText() {
        return this.full().locator('.description');
    }

    /** The picture comes before the text, on the page and on screen (Rule 10). */
    async expectPictureAboveText() {
        await expectStands(this.fullImage(), this.fullText(), 'below', 'the text stands below the picture');
    }

    // ---- the home page block ------------------------------------------

    /** The block headed "Announcements" (absent without a count or a live announcement). */
    homeBlock() {
        return this.page.locator('section.cmp_announcements');
    }

    /** The block's heading. */
    homeHeading() {
        return this.homeBlock().locator('h2').first();
    }

    /** The block's heading "Announcements" is read by a screen reader only (Rule 11). */
    async expectHomeHeadingForScreenReader() {
        await expect(this.homeHeading()).toHaveText('Announcements');
        await expectScreenReaderOnly(this.homeHeading(), "the block's heading");
    }

    /**
     * Where the title links stand from the first summary: 'beside' it (a
     * wide window) or 'below' it (a narrow one) (Rule 11).
     */
    async expectHomeMoreStands(place) {
        await expectStands(
            this.homeFirst(),
            this.homeBlock().locator('div.more'),
            place,
            `the title links stand ${place} the first summary`
        );
    }

    /** The block's first item (a full summary). */
    homeFirst() {
        return this.homeBlock().locator('article.obj_announcement_summary').first();
    }

    /** The block's further items (title links with their date). */
    homeMore() {
        return this.homeBlock().locator('div.more article');
    }

    /** The further items' titles, in order. */
    homeMoreTitles() {
        return this.homeMore().locator('h4 a');
    }
};
