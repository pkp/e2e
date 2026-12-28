// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/pages/SeriesPages.js
 *
 * Page objects of a press's series for U17 "Sections"
 * (lines/stable-3_5_0/docs/specs/U17-sections.md), OMP only. What the
 * "Series" tab shares with a journal's "Sections" tab is in
 * shared/playwright/pages/SectionsPages.js, which the first two extend.
 *
 * - SeriesTab — Settings › Press › "Series": `SectionsTab` in the press's
 *   words, whose `openAdd` and `openEdit` return a `SeriesWindow` settled.
 * - SeriesWindow — "Add Series" / "Edit": the "ISSN" part, and "Cover
 *   Image" (the upload box, its refusal, the saved picture and its "Delete").
 * - SeriesPage — the series' public page, catalog/series/{path}.
 * - CatalogFilters — the manager's "Catalog" page: its "Filters".
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');
const {SectionsTab, SectionWindow, ConfirmWindow} = require('../../../../shared/playwright/pages/SectionsPages.js');
const {EditorialChrome} = require('../../../../shared/playwright/pages/NavigationChromePages.js');
const {
    waitForJQueryIdle,
    waitForLegacyFormSettled,
    pastLegacyModalCleanup,
} = require('../../../../shared/playwright/support/legacy.js');

const T = 30_000;

/** A whole-text matcher (trimmed). */
function whole(text) {
    return new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
}

/** The answer to one of the series table's requests ("upload-image", "delete-image"). */
function seriesOp(op) {
    return (response) => new RegExp(`/series-grid/${op}\\b`).test(response.url());
}

// ---------------------------------------------------------------------------
// Settings › Press › "Series"
// ---------------------------------------------------------------------------

class SeriesTab extends SectionsTab {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page, contextPath, {tab: 'Series', addLabel: 'Add Series'});
    }

    /** "Add Series": the window, once its boxes take typing. */
    async openAdd() {
        await super.openAdd();
        return this.settledWindow();
    }

    /** A row's arrow, then "Edit": the window, once its boxes take typing. */
    async openEdit(title) {
        await super.openEdit(title);
        return this.settledWindow();
    }

    async settledWindow() {
        const win = new SeriesWindow(this.page);
        await win.settled();
        return win;
    }
}

class SeriesWindow extends SectionWindow {
    /** @param {import('@playwright/test').Page} page */
    constructor(page) {
        super(page, {formId: 'seriesForm'});
    }

    /** Wait until the formatted-text boxes are drawn (they push the boxes under them down) and nothing moves. */
    async settled() {
        await this.page.waitForFunction(
            () => {
                const areas = [...document.querySelectorAll('form#seriesForm textarea')];
                // eslint-disable-next-line no-undef
                const mce = /** @type {any} */ (window).tinymce;
                return areas.length > 0 && areas.every((a) => mce && mce.get(a.id) && mce.get(a.id).initialized);
            },
            undefined,
            {timeout: T}
        );
        await waitForLegacyFormSettled(this.page, this.form());
    }

    /** The "ISSN" part: its label, the paragraph and the two boxes. */
    issnPart() {
        return this.form()
            .locator('div.section')
            .filter({has: this.page.locator('span.label', {hasText: /^\s*ISSN\s*$/})});
    }

    /** The paragraph under "ISSN". */
    issnParagraph() {
        return this.issnPart().locator('label.description');
    }

    // ---- "Cover Image"

    uploadBox() {
        return this.form().locator('#plupload');
    }

    /** The upload box's refusal ("File extension error."). */
    uploadError() {
        return this.uploadBox().locator('.pkpUploaderError');
    }

    /** The name of the file the upload box holds. */
    uploadedFileName() {
        return this.uploadBox().locator('.pkpUploaderFilename');
    }

    /**
     * Choose a file in "Cover Image" (its hidden file input).
     *
     * @param {string | {name: string, mimeType: string, buffer: Buffer}} file
     */
    async chooseCover(file) {
        await this.uploadBox().locator('input[type=file]').setInputFiles(file);
    }

    /** Choose a picture the box takes: waits for the upload's answer and for the form to hold the file. */
    async uploadCover(file) {
        const uploaded = this.page.waitForResponse(seriesOp('upload-image'), {timeout: T});
        await this.chooseCover(file);
        expect((await uploaded).ok(), 'the upload').toBe(true);
        await expect(this.form().locator('[name="temporaryFileId"]')).not.toHaveValue('', {timeout: T});
        await expect(this.uploadedFileName()).toHaveText(/\S/, {timeout: T});
    }

    /** The saved cover. */
    cover() {
        return this.form().locator('#coverImagePreview img');
    }

    /** "Delete" under the saved cover. */
    deleteCoverLink() {
        return this.form().locator('#coverImagePreview').getByRole('link', {name: 'Delete', exact: true});
    }

    /**
     * The saved cover as the server gives it now, past the browser's cache:
     * its bytes, so that two reads tell one picture from another.
     *
     * @returns {Promise<string>}
     */
    async coverBytes() {
        await expect(this.cover()).toBeVisible({timeout: T});
        return this.cover().evaluate(async (el) => {
            const answer = await fetch((/** @type {HTMLImageElement} */ (el)).src, {cache: 'reload'});
            if (!answer.ok) throw new Error(`the cover answers ${answer.status}`);
            const bytes = new Uint8Array(await answer.arrayBuffer());
            return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
        });
    }

    /** Press the cover's "Delete": the window headed "Confirm". */
    async openDeleteCover() {
        await this.deleteCoverLink().click();
        const question = new ConfirmWindow(this.page, 'Confirm');
        await expect(question.root()).toBeVisible({timeout: T});
        return question;
    }

    /** Answer the cover's question with "OK": the cover leaves the window, which stays open. */
    async confirmDeleteCover(question) {
        const answered = this.page.waitForResponse(seriesOp('delete-image'), {timeout: T});
        await question.answer('OK');
        expect((await answered).ok(), 'the removal of the cover').toBe(true);
        await expect(this.cover()).toBeHidden({timeout: T});
        await waitForJQueryIdle(this.page);
        await pastLegacyModalCleanup(this.page);
        await expect(this.form()).toBeVisible();
    }
}

// ---------------------------------------------------------------------------
// The series' public page
// ---------------------------------------------------------------------------

class SeriesPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath a one-language scratch press (bare addresses)
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
    }

    url(path) {
        return `/index.php/${this.contextPath}/catalog/series/${path}`;
    }

    /** Open a series' page by its address and wait for its heading. */
    async goto(path) {
        const response = await this.page.goto(this.url(path));
        await expect(this.heading()).toBeVisible({timeout: T});
        return response;
    }

    /** Reload and wait for the heading. */
    async reload() {
        await this.page.reload();
        await expect(this.heading()).toBeVisible({timeout: T});
    }

    root() {
        return this.page.locator('.page_catalog_series');
    }

    heading() {
        return this.root().getByRole('heading', {level: 1});
    }

    /** The last step of the page's trail. */
    lastCrumb() {
        return this.root().locator('.cmp_breadcrumbs li').last();
    }

    /** "3 Titles". */
    count() {
        return this.root().locator('.monograph_count');
    }

    cover() {
        return this.root().locator('.about_section .cover img');
    }

    /** The cover shows a picture (not the browser's broken-picture mark). */
    async expectCoverDrawn() {
        await expect(this.cover()).toBeVisible({timeout: T});
        await expect
            .poll(() => this.cover().evaluate((el) => (/** @type {HTMLImageElement} */ (el)).naturalWidth), {timeout: T})
            .toBeGreaterThan(0);
    }

    /** The description's element is in the page without a description too: read its text. */
    description() {
        return this.root().locator('.about_section .description');
    }

    onlineIssn() {
        return this.root().locator('.about_section .onlineISSN');
    }

    printIssn() {
        return this.root().locator('.about_section .printISSN');
    }

    /** The books' titles, in the list's order. */
    bookTitles() {
        return this.root().locator('.cmp_monographs_list .obj_monograph_summary .title');
    }

    /** Press a book's title in the list. */
    async openBook(title) {
        await this.bookTitles().filter({hasText: whole(title)}).getByRole('link').click();
    }

    /**
     * The parts under the heading, in the page's order: "count", "cover",
     * "description", "onlineISSN", "printISSN", "books" (an empty
     * description left out).
     *
     * @returns {Promise<string[]>}
     */
    async outline() {
        return this.root().evaluate((root) => {
            const parts = {
                count: '.monograph_count',
                cover: '.about_section .cover',
                description: '.about_section .description',
                onlineISSN: '.about_section .onlineISSN',
                printISSN: '.about_section .printISSN',
                books: '.cmp_monographs_list',
            };
            const heading = root.querySelector('h1');
            return Object.entries(parts)
                .flatMap(([name, css]) => [...root.querySelectorAll(css)].map((el) => ({name, el})))
                .filter(({name, el}) => name !== 'description' || (el.textContent || '').trim())
                .filter(({el}) => heading && heading.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING)
                .sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1))
                .map(({name}) => name);
        });
    }
}

// ---------------------------------------------------------------------------
// The manager's "Catalog" page
// ---------------------------------------------------------------------------

class CatalogFilters extends BasePage {
    /** Press "Catalog" in the side menu and wait for the page's list. */
    async openFromSideMenu() {
        await new EditorialChrome(this.page).openSideEntry('Catalog');
        await this.page.waitForURL(/\/manageCatalog\b/, {waitUntil: 'commit', timeout: T});
        await expect(this.page.getByRole('heading', {level: 1, name: 'Catalog', exact: true})).toBeVisible({timeout: T});
        await expect(this.filtersButton()).toBeVisible({timeout: T});
    }

    panel() {
        return this.page.locator('.listPanel--catalog');
    }

    filtersButton() {
        return this.panel().getByRole('button', {name: 'Filters', exact: true});
    }

    /** Press "Filters": its column opens. */
    async openFilters() {
        await this.filtersButton().click();
        await expect(this.panel().locator('.listPanel__sidebar h3')).toBeVisible({timeout: T});
    }

    /** The entries under one of the column's headings ("Series"), in order, each with all its words. */
    entries(heading) {
        return this.panel()
            .locator('.listPanel__block')
            .filter({has: this.page.locator('h4', {hasText: whole(heading)})})
            .locator('.pkpFilter');
    }
}

module.exports = {SeriesTab, SeriesWindow, SeriesPage, CatalogFilters};
