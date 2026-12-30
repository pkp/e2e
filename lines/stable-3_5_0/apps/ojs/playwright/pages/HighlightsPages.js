// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/pages/HighlightsPages.js
 *
 * OJS-local Page Object and flow helpers for the Highlights feature on
 * stable-3_5_0 (spec: lines/stable-3_5_0/docs/specs/U11-highlights.md).
 *
 * Surfaces:
 * - HighlightsTab — Settings › Website › Setup › Highlights: the list panel
 *   (`.highlightsListPanel`), its "Order" / "Save Order" + "Cancel" / "Add
 *   Highlight" header, the rows with "Edit" and "Delete", ordering mode's
 *   up and down arrows, and the "Delete Highlight" dialog.
 * - HighlightPanel — the "Add Highlight" / "Edit Highlight" side panel: the
 *   one-line TinyMCE "Title", the TinyMCE "Description", the "URL" and
 *   "Button Label" boxes (one per form language), the "Image" dropzone with
 *   its preview, "Alternate text", "Remove" and "Restore Original", the
 *   language buttons at the top, and the foot with the error summary,
 *   "Jump to next error" and "Save".
 * - SiteHighlightsTab — the same list on Administration › Site Settings ›
 *   Site Setup › Highlights (`index/admin/settings#highlights`), the Site
 *   Administrator's; its panel is the same HighlightPanel, and nothing can
 *   be saved there on this version (A5).
 * - carousel(page) — the home page's `.highlights` block: slides, arrows,
 *   dots (the journal's home page or the site's).
 * - pageNotice(page, text) — a notice of the page's own
 *   (`.app__notifications`), such as a refused save's "The form was not
 *   saved because …".
 *
 * Labels are the live locale strings; DOM shapes from lib/ui-library
 * src/components/ListPanel/highlights/*, src/components/Form/fields/
 * FieldUploadImage.vue and FieldRichText.vue, and the default theme's
 * highlights.tpl; the kept claim-check scripts under
 * lines/stable-3_5_0/shared/playwright/checks/U11-stable-3_5_0/ hold the
 * same locators.
 */
const {expect} = require('@playwright/test');
const {waitForEditorReady, editorIdOf} = require('../../../../shared/playwright/support/richtext.js');

const T = 30_000;

exports.HighlightsTab = class HighlightsTab {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath the journal's url path
     */
    constructor(page, contextPath) {
        this.page = page;
        this.contextPath = contextPath;
    }

    /**
     * Open Settings › Website in the given interface language, select the
     * outer "Setup" tab when it is not current, then the "Highlights" side
     * tab ("En vedette" in French), and wait for the panel.
     *
     * @param {{locale?: 'en' | 'fr_CA'}} options
     */
    async goto({locale = 'en'} = {}) {
        await this.page.goto(`/index.php/${this.contextPath}/${locale}/management/settings/website`);
        // The outer "Setup" tab comes first in the DOM; Appearance › Setup
        // carries the same id (patterns.md, locator pitfall 2).
        const setupTab = this.page.locator('#setup-button').first();
        await expect(setupTab).toBeVisible({timeout: T});
        if ((await setupTab.getAttribute('aria-selected')) !== 'true') {
            await setupTab.click();
        }
        await this.sideTab(locale).click();
        await expect(this.panel()).toBeVisible({timeout: T});
    }

    /**
     * The Setup side tab that opens the list: "Highlights", or "En vedette"
     * in French (scenario 4, Rule 11).
     */
    sideTab(locale = 'en') {
        return this.page
            .locator('#setup')
            .first()
            .getByRole('tab', locale === 'fr_CA'
                ? {name: 'En vedette', exact: true}
                : {name: 'Highlights', exact: true});
    }

    /** The list panel. */
    panel() {
        return this.page.locator('.highlightsListPanel');
    }

    /** The panel's rows in display order. */
    rows() {
        return this.panel().locator('.listPanel__item');
    }

    /** The row whose name reads `title`. */
    row(title) {
        return this.rows().filter({has: this.page.locator('.listPanel__itemTitle', {hasText: title})});
    }

    /** The rows' names in display order, for `toHaveText([…])`. */
    rowNames() {
        return this.rows().locator('.listPanel__itemTitle');
    }

    /** The empty list's "No items found." */
    emptyMessage() {
        return this.panel().getByText('No items found.', {exact: true});
    }

    addButton() {
        return this.panel().getByRole('button', {name: 'Add Highlight', exact: true});
    }

    orderButton() {
        return this.panel().getByRole('button', {name: 'Order', exact: true});
    }

    saveOrderButton() {
        return this.panel().getByRole('button', {name: 'Save Order', exact: true});
    }

    cancelOrderButton() {
        return this.panel().getByRole('button', {name: 'Cancel', exact: true});
    }

    editButton(title) {
        return this.row(title).getByRole('button', {name: 'Edit', exact: true});
    }

    deleteButton(title) {
        return this.row(title).getByRole('button', {name: 'Delete', exact: true});
    }

    /** Ordering mode's arrows, named for a screen reader (Rule 9). */
    upArrow(title) {
        return this.page.getByRole('button', {name: `Increase position of ${title}`, exact: true});
    }

    downArrow(title) {
        return this.page.getByRole('button', {name: `Decrease position of ${title}`, exact: true});
    }

    /** Press "Add Highlight" and wait for the panel's form. */
    async openAdd() {
        await this.addButton().click();
        const panel = new HighlightPanel(this.page, 'Add Highlight');
        await panel.expectOpen();
        return panel;
    }

    /** Press a row's "Edit" and wait for the "Edit Highlight" panel. */
    async openEdit(title) {
        await this.editButton(title).click();
        const panel = new HighlightPanel(this.page, 'Edit Highlight');
        await panel.expectOpen();
        return panel;
    }

    /**
     * Add a highlight through the panel and wait for its row (Rule 5).
     *
     * @param {{title: string, description?: string, url: string, label: string, image?: string, alt?: string}} highlight
     */
    async addHighlight({title, description, url, label, image, alt}) {
        const panel = await this.openAdd();
        await panel.typeTitle(title);
        if (description) {
            await panel.typeDescription(description);
        }
        await panel.urlInput().fill(url);
        await panel.buttonLabelInput().fill(label);
        if (image) {
            await panel.uploadImage(image);
            if (alt !== undefined) {
                await panel.altTextInput().fill(alt);
            }
        }
        await panel.save();
        await expect(this.row(title)).toBeVisible({timeout: T});
    }

    /** "Save Order", bounded by the order request answering OK (Rule 9). */
    async saveOrder() {
        const saved = this.page.waitForResponse(
            (r) => /\/highlights\/order$/.test(r.url()) && r.request().method() === 'POST' && r.ok(),
            {timeout: T}
        );
        await this.saveOrderButton().click();
        await saved;
        await expect(this.orderButton()).toBeVisible({timeout: T});
    }

    /** The "Delete Highlight" dialog (Rule 8). */
    deleteDialog() {
        return this.page.getByRole('dialog').filter({hasText: 'Delete Highlight'});
    }

    /** "Yes" in the delete dialog, bounded by the delete request answering OK. */
    async confirmDelete() {
        const deleted = this.page.waitForResponse(
            (r) =>
                /\/highlights\/\d+$/.test(r.url()) &&
                r.request().method() === 'POST' &&
                r.request().headers()['x-http-method-override'] === 'DELETE' &&
                r.ok(),
            {timeout: T}
        );
        await this.deleteDialog().getByRole('button', {name: 'Yes', exact: true}).click();
        await deleted;
        await expect(this.deleteDialog()).toHaveCount(0, {timeout: T});
    }
};

/**
 * The site's list (Site Settings › Site Setup › Highlights), the Site
 * Administrator's: the same list panel and HighlightPanel as a journal's.
 * The Site Settings carry two `#setup-button` (the outer "Site Setup" tab
 * comes first).
 */
exports.SiteHighlightsTab = class SiteHighlightsTab extends exports.HighlightsTab {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        super(page, 'index');
    }

    /** Open the Site Settings, the outer "Site Setup" tab, then "Highlights". */
    async goto({locale = 'en'} = {}) {
        await this.page.goto(`/index.php/index/${locale}/admin/settings`);
        const setupTab = this.page.locator('#setup-button').first();
        await expect(setupTab).toBeVisible({timeout: T});
        if ((await setupTab.getAttribute('aria-selected')) !== 'true') {
            await setupTab.click();
        }
        await this.sideTab().click();
        await expect(this.panel()).toBeVisible({timeout: T});
    }

    /** The "Highlights" side tab of "Site Setup". */
    sideTab() {
        return this.page.getByRole('tab', {name: 'Highlights', exact: true}).first();
    }
};

const HighlightPanel = class HighlightPanel {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {'Add Highlight' | 'Edit Highlight'} title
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
        return this.fieldOf(`#highlight-title-control-${locale}_ifr`);
    }

    descriptionField(locale = 'en') {
        return this.fieldOf(`#highlight-description-control-${locale}_ifr`);
    }

    urlField() {
        return this.fieldOf('#highlight-url-control');
    }

    buttonLabelField(locale = 'en') {
        return this.fieldOf(`#highlight-urlText-control-${locale}`);
    }

    imageField() {
        return this.dialog.locator('.pkpFormField--uploadImage');
    }

    /** What the panel scrolls in. */
    scroller() {
        return this.dialog.locator('.pkp-modal-scroll-container');
    }

    /** The panel's foot: the error summary, "Jump to next error" and "Save". */
    foot() {
        return this.dialog.locator('.pkpFormPage__footer');
    }

    /** A field's label element (its text carries "{Field} in French" on a second language). */
    label(field) {
        return field.locator('label.pkpFormFieldLabel').first();
    }

    /** The field's message under its box (`.pkpFieldError`). */
    fieldError(field) {
        return field.locator('.pkpFieldError');
    }

    urlInput() {
        return this.dialog.locator('#highlight-url-control');
    }

    buttonLabelInput(locale = 'en') {
        return this.dialog.locator(`#highlight-urlText-control-${locale}`);
    }

    /**
     * A rich-text box's editable body, once TinyMCE has made it editable
     * (text typed earlier is wiped; patterns.md "UI realities").
     */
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

    async typeTitle(text, locale = 'en') {
        await this.setRich(this.titleField(locale), text);
    }

    async typeDescription(text, locale = 'en') {
        await this.setRich(this.descriptionField(locale), text);
    }

    /** The "Title" box's text as shown. */
    async titleText(locale = 'en') {
        return (await this.richBody(this.titleField(locale))).innerText();
    }

    /**
     * The "Title" box shows exactly `text`, auto-waited: the panel opened
     * for "Edit" fills its editors from the fetched highlight after they
     * start, so a read right after the editor is editable can be empty
     (.reports/flake-s26/fixC/diagnosis.md).
     */
    async expectTitleText(text, locale = 'en') {
        await expect(await this.richBody(this.titleField(locale))).toHaveText(text, {timeout: T});
    }

    /**
     * The "{n}/2 languages completed" line under a per-language box
     * (`title`, `description` or `urlText`, the "Button Label").
     *
     * @param {'title' | 'description' | 'urlText'} name
     * @param {string} locale
     */
    languageCount(name, locale = 'en') {
        return this.dialog.locator(`#highlight-${name}-multilingualProgress-${locale}`);
    }

    /**
     * The globe icon that carries a box's language count: at the start of
     * a rich-text box, inside the left edge of a plain one; its text is the
     * screen reader's and the hover tooltip's, never printed.
     */
    languageCountIcon(name, locale = 'en') {
        return this.languageCount(name, locale).locator('button');
    }

    /** The hover tooltip reading `text` (a `v-popper` popper on the body). */
    tooltip(text) {
        return this.page.locator('.v-popper__popper').filter({hasText: text});
    }

    /** The language button at the top of a two-language panel ("French"). */
    localeButton(name) {
        return this.dialog.locator('.pkpFormLocales button').filter({hasText: name});
    }

    /**
     * The upload box with "Upload File", the refused files' names and the
     * message under them. It stays in the page while a picture shows, drawn
     * for a screen reader alone (`-screenReader`): expectUploadArea().
     */
    uploadArea() {
        return this.imageField().locator('.pkpFormField__control > div').filter({has: this.page.locator('.dropzone')});
    }

    /** The upload box is on screen, or gives its place to the picture. */
    async expectUploadArea({shown}) {
        await expect(this.uploadArea()).toHaveCount(1);
        if (shown) {
            await expect(this.uploadArea()).not.toHaveClass(/-screenReader/);
            await expect(this.uploadFileButton()).toBeVisible();
        } else {
            await expect(this.uploadArea()).toHaveClass(/-screenReader/);
        }
    }

    uploadFileButton() {
        return this.uploadArea().getByRole('button', {name: 'Upload File', exact: true});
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

    /**
     * The box's refusal of a file ("You can't upload files of this type."):
     * the Image field's own message under the box (`.pkpFieldError`; the
     * dropzone's preview template carries no `.dz-error-message`, 2026-09-17).
     */
    dropzoneError() {
        return this.fieldError(this.imageField());
    }

    /** The refused file's entry in the box (its name and a "Remove file" link). */
    refusedFile() {
        return this.imageField().locator('.dz-preview.dz-error');
    }

    /**
     * The refused file's entry while it is on the screen. While the field
     * shows a picture, the drop box, the names in it and "Upload File" stay
     * in the page in a screen-reader-only part 1px wide, where
     * `toBeVisible()` still passes; this and the two below match nothing
     * then.
     */
    refusedFileOnScreen() {
        return this.imageField().locator('.dz-preview.dz-error:not(.-screenReader *)');
    }

    /** The drop box ("Drop files here to upload") while it is on the screen. */
    dropBoxOnScreen() {
        return this.imageField().locator('.dropzone:not(.-screenReader *)');
    }

    /** "Upload File" while it is on the screen. */
    uploadButtonOnScreen() {
        return this.imageField()
            .locator('button:not(.-screenReader *)')
            .filter({hasText: /^\s*Upload File\s*$/});
    }

    /**
     * The message a picture refused at "Save" gets, under the preview (the
     * same message is also in the screen-reader-only part).
     */
    pictureError() {
        return this.imageField().locator('.pkpFieldError:not(.-screenReader *)');
    }

    /**
     * The message on screen under a chosen picture. A picture refused at
     * "Save" gets it printed one letter to a line (A11), so its letters are
     * compared with the spaces and line breaks taken out.
     */
    async expectPictureError(sentence) {
        const shown = this.imageField().locator('.pkpFormField__control > .pkpFieldError');
        await expect(shown).toBeVisible({timeout: T});
        await expect
            .poll(async () => (await shown.innerText()).replace(/\s+/g, ''), {timeout: T})
            .toBe(sentence.replace(/\s+/g, ''));
    }

    /**
     * Drop an image into the box, bounded by its temporary-file upload
     * answering OK, and wait for the preview.
     *
     * @param {string | {name: string, mimeType: string, buffer: Buffer}} filePath a file's path, or a file made in the test
     */
    async uploadImage(filePath) {
        const uploaded = this.page.waitForResponse(
            (r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST' && r.ok(),
            {timeout: T}
        );
        await this.fileInput().setInputFiles(filePath);
        await uploaded;
        await expect(this.preview()).toBeVisible({timeout: T});
    }

    saveButton() {
        return this.dialog.getByRole('button', {name: 'Save', exact: true});
    }

    /** The error summary in the panel's foot, beside "Save" (`.pkpFormErrors`). */
    errorSummary() {
        return this.foot().locator('.pkpFormErrors');
    }

    /** The "Go to {field}: {message}" buttons' list, drawn for a screen reader alone. */
    errorLinks() {
        return this.errorSummary().locator('ul.-screenReader');
    }

    jumpButton() {
        return this.errorSummary().getByRole('button', {name: 'Jump to next error', exact: true});
    }

    /**
     * Scroll the panel down until `field` is out of view, click "Jump to
     * next error" and wait for the field to be in view, whole.
     */
    async jumpToNextError(field) {
        await this.scroller().evaluate((el) => {
            el.scrollTop = el.scrollHeight;
        });
        await expect(field).not.toBeInViewport();
        await expect(this.jumpButton()).toBeInViewport();
        await this.jumpButton().click();
        await expect(field).toBeInViewport({ratio: 1, timeout: T});
    }

    /**
     * Press Save, bounded by the highlights API answering OK (useFetch
     * tunnels PUT via POST, so an edit is a POST too), and wait for the
     * panel to close.
     */
    async save() {
        const saved = this.page.waitForResponse(
            (r) => /\/api\/v1\/highlights(\/\d+)?$/.test(r.url()) && r.request().method() === 'POST' && r.ok(),
            {timeout: T}
        );
        await this.saveButton().click();
        await saved;
        await expect(this.dialog).toHaveCount(0, {timeout: T});
    }

    /**
     * Press Save on a panel the form refuses in place: the summary reads
     * `summary`, the panel stays open and Save is grayed out (Fields).
     */
    async saveRefused(summary) {
        await this.saveButton().click();
        await expect(this.errorSummary()).toContainText(summary, {timeout: T});
        await expect(this.dialog).toBeVisible();
        await expect(this.saveButton()).toBeDisabled();
    }

    /**
     * Press Save on a highlight the server refuses: bounded by the
     * highlights API's refusal; the panel stays open.
     */
    async saveRefusedByServer() {
        const answered = this.page.waitForResponse(
            (r) => /\/api\/v1\/highlights(\/\d+)?$/.test(r.url()) && r.request().method() === 'POST',
            {timeout: T}
        );
        await this.saveButton().click();
        expect((await answered).status(), 'the save is refused').toBe(400);
        await expect(this.dialog).toBeVisible();
    }

    /** The panel's close control (the button whose screen-reader text is "Close"). */
    async close() {
        await this.dialog.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(this.dialog).toHaveCount(0, {timeout: T});
    }
};
exports.HighlightPanel = HighlightPanel;

/**
 * The home page's carousel (`.highlights`, footnote j): slides in document
 * order, the active slide, the arrows and the dots.
 *
 * @param {import('@playwright/test').Page} page
 */
exports.carousel = function carousel(page) {
    const block = page.locator('.highlights');
    const slides = block.locator('li.swiper-slide');
    const slide = (n) => slides.nth(n);
    return {
        block,
        /** The screen-reader heading above the carousel. */
        heading: block.locator('h2'),
        slides,
        slide,
        activeSlide: block.locator('li.swiper-slide-active'),
        titleOf: (s) => s.locator('.swiper-slide-title'),
        descriptionOf: (s) => s.locator('.swiper-slide-desc'),
        buttonOf: (s) => s.locator('a.swiper-slide-button'),
        imageOf: (s) => s.locator('img'),
        /** The slides' headlines in document order, for `toHaveText([…])`. */
        titles: slides.locator('.swiper-slide-title'),
        prev: block.locator('.swiper-button-prev'),
        next: block.locator('.swiper-button-next'),
        dots: block.locator('.swiper-pagination-bullet'),
        activeDot: block.locator('.swiper-pagination-bullet-active'),
        /** The home page's block that holds the carousel and its siblings (`div.page_index_journal`). */
        pageBlocks: page.locator('.pkp_structure_main > div.page_index_journal > div'),
        /** The site's home page's blocks (`div.page_index_site`: the carousel, then the journals). */
        siteBlocks: page.locator('.pkp_structure_main > div.page_index_site > div'),
        /** The picture of a slide has loaded and is drawn. */
        expectPictureDrawn: async (s) => {
            await expect(s.locator('img')).toBeVisible({timeout: T});
            await expect.poll(() => s.locator('img').evaluate((img) => img.naturalWidth), {timeout: T}).toBeGreaterThan(0);
        },
    };
};

/**
 * A notice of the page's own reading `text` (`.app__notifications`): it
 * shows for a few seconds, so it is read right after the action.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} text
 */
exports.pageNotice = function pageNotice(page, text) {
    return page.locator('.app__notifications .pkpNotification').filter({hasText: text});
};
