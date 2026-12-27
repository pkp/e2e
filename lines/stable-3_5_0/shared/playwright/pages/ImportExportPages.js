// @ts-check
/**
 * @file lines/stable-3_5_0/shared/playwright/pages/ImportExportPages.js
 *
 * Page objects of Tools › "Import/Export" on stable-3_5_0, shared by the
 * OJS, OMP and OPS suites: the "Native XML Plugin" page, as far as an
 * export and an import need it (U15 scenario 15; spec
 * lines/stable-3_5_0/docs/specs/U15-search.md). Cut from `main`'s file of
 * the same name to what a suite of this version runs; the rest comes with
 * the build of Import & export.
 *
 * App-neutral (PRINCIPLES M2): every on-screen word that differs per app is
 * passed in by the suite through `labels` (NativeXmlPage's constructor).
 *
 * Surfaces:
 * - ToolPage — what a tool page shows: heading, the jQuery UI tab strip,
 *   the visible panel, the upload box and its import button.
 * - SubmissionExportList — the export tab's list: a line's tick box and the
 *   export button.
 * - NativeXmlPage (a ToolPage) — "Native XML Plugin": `exportXml()` (tick
 *   one item, export, download the file as text) and `importXml()` (upload
 *   a file given as text, "Import", the results panel).
 *
 * DOM facts the locators rely on (K4's drive on the three apps, 2026-12-27):
 * - the page's tabs are jQuery UI tabs (role "tab"); a results tab loads its
 *   panel by a GET of its own address (`…/import?…`, `…/exportSubmissions?…`)
 *   and choosing it again runs that request again (an import imports the
 *   file once more), so nothing here ever presses a results tab;
 * - the upload box is `#importXmlForm`: `setInputFiles` on its file input
 *   uploads at once (`uploadImportXML`), filling `#temporaryFileId`;
 * - the export list is a Vue list panel in `#exportSubmissions-tab`; a
 *   line's label is the item's full title.
 */
const fs = require('fs');
const {expect} = require('@playwright/test');
const {BasePage} = require('./BasePage.js');
const {waitForJQueryIdle} = require('../support/legacy.js');

const T = 30_000;

/**
 * Run `press` and read the download it starts: `{name, text}`.
 *
 * @param {import('@playwright/test').Page} page
 * @param {() => Promise<unknown>} press
 */
async function downloadFrom(page, press) {
    const download = page.waitForEvent('download', {timeout: T});
    await press();
    const file = await download;
    const path = await file.path();
    return {name: file.suggestedFilename(), text: fs.readFileSync(path, 'utf8')};
}
exports.downloadFrom = downloadFrom;

/** A tool's page: its heading, its tabs and its upload box. */
class ToolPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {string} plugin the tool's class name in its address ("NativeImportExportPlugin")
     * @param {string} name the tool's name, its page heading ("Native XML Plugin")
     */
    constructor(page, contextPath, plugin, name) {
        super(page);
        this.contextPath = contextPath;
        this.plugin = plugin;
        this.name = name;
    }

    url() {
        return this.contextUrl(this.contextPath, `/management/importexport/plugin/${this.plugin}`);
    }

    /** Open the page by address and wait for its first tab. */
    async goto() {
        await this.page.goto(this.url());
        await this.expectLoaded();
    }

    /** The page is up: its heading and tab strip. */
    async expectLoaded() {
        await expect(this.heading()).toBeVisible({timeout: T});
        await expect(this.tabs().first()).toBeVisible({timeout: T});
    }

    heading() {
        return this.page.getByRole('heading', {name: this.name, exact: true, level: 1});
    }

    /** The tab strip's tabs, in order. */
    tabs() {
        return this.page.getByRole('main').getByRole('tablist').first().getByRole('tab');
    }

    /** A tab by its exact name (the last one when several share it). */
    tab(name) {
        return this.tabsNamed(name).last();
    }

    /** Every tab of that name (each run adds a results tab of the same name). */
    tabsNamed(name) {
        return this.tabs().filter({has: this.page.getByRole('link', {name, exact: true})});
    }

    /** Expect the tab `name` (the last of that name) to be the open one. */
    async expectSelected(name) {
        await expect(this.tab(name)).toHaveAttribute('aria-selected', 'true', {timeout: T});
    }

    /** Press a (non-results) tab and wait for it to open. */
    async openTab(name) {
        await this.tab(name).getByRole('link', {name, exact: true}).click();
        await this.expectSelected(name);
    }

    /** The open tab's panel. */
    visiblePanel() {
        return this.page.locator('#importExportTabs [role="tabpanel"]:visible').first();
    }

    /**
     * Press a button that adds a results tab (`tabName`) and wait for that
     * tab to open and its panel to load; returns the panel.
     *
     * @param {import('@playwright/test').Locator} button
     * @param {string} tabName
     * @param {RegExp} address what the results tab's own GET matches
     */
    async pressToResults(button, tabName, address) {
        const before = await this.tabsNamed(tabName).count();
        const answered = this.page.waitForResponse(
            (r) => address.test(r.url()) && r.request().method() === 'GET',
            {timeout: 90_000}
        );
        await button.click();
        expect((await answered).ok(), `"${tabName}" answered`).toBe(true);
        await expect(this.tabsNamed(tabName)).toHaveCount(before + 1, {timeout: T});
        await this.expectSelected(tabName);
        await waitForJQueryIdle(this.page);
        return this.visiblePanel();
    }

    // --- the upload box ---------------------------------------------------

    importForm() {
        return this.page.locator('#importXmlForm');
    }

    /**
     * Choose a file in the upload box: it goes up at once, and the form's
     * file id changes.
     *
     * @param {string | {name: string, mimeType: string, buffer: Buffer}} file a path or a payload
     */
    async upload(file) {
        const idBox = this.importForm().locator('#temporaryFileId');
        const before = await idBox.inputValue();
        const uploaded = this.page.waitForResponse(
            (r) => r.url().includes('uploadImportXML') && r.request().method() === 'POST',
            {timeout: T}
        );
        await this.importForm().locator('input[type=file]').setInputFiles(file);
        expect((await uploaded).ok(), 'the upload answered').toBe(true);
        await expect(idBox).not.toHaveValue(before, {timeout: T});
        await expect(idBox).not.toHaveValue('', {timeout: T});
    }
}
exports.ToolPage = ToolPage;

/** The export tab's list of published and unpublished items. */
class SubmissionExportList extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} buttonLabel the export button ("Export Articles", "Export Submissions", "Export Preprints")
     */
    constructor(page, buttonLabel) {
        super(page);
        this.panel = page.locator('#exportSubmissions-tab');
        this.buttonLabel = buttonLabel;
    }

    /** A line's tick box, by the item's title. */
    box(title) {
        return this.panel.getByRole('checkbox', {name: title, exact: true});
    }

    exportButton() {
        return this.panel.getByRole('button', {name: this.buttonLabel, exact: true});
    }
}
exports.SubmissionExportList = SubmissionExportList;

/** "Native XML Plugin". */
class NativeXmlPage extends ToolPage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {{exportTab: string, exportButton: string, importResults: string}} labels
     *   the app's words: the export tab "Export Articles" / "Export" /
     *   "Export Preprints", its button "Export Articles" / "Export
     *   Submissions" / "Export Preprints", the results tab "Import Results"
     *   / "Results"
     */
    constructor(page, contextPath, labels) {
        super(page, contextPath, 'NativeImportExportPlugin', 'Native XML Plugin');
        this.labels = labels;
        this.list = new SubmissionExportList(page, labels.exportButton);
    }

    /**
     * On the export tab, tick the one item titled `title`, export it and
     * download the file, returned as text.
     *
     * @param {string} title
     * @returns {Promise<string>}
     */
    async exportXml(title) {
        await this.goto();
        await this.openTab(this.labels.exportTab);
        const box = this.list.box(title);
        await expect(box).toBeVisible({timeout: T});
        await box.check();
        const panel = await this.pressToResults(this.list.exportButton(), 'Export Submissions Results', /\/exportSubmissions\?/);
        await expect(panel).toContainText('The export completed successfully.', {timeout: T});
        const download = panel.getByRole('button', {name: 'Download Exported File', exact: true});
        return (await downloadFrom(this.page, () => download.click())).text;
    }

    /**
     * Upload `xml` as a file on the "Import" tab, press "Import" and wait
     * for the results panel to say it went through and to list each title.
     *
     * @param {string} xml the file's content
     * @param {string[]} titles the items the file holds
     */
    async importXml(xml, titles) {
        await this.goto();
        await this.upload({name: 'import.xml', mimeType: 'text/xml', buffer: Buffer.from(xml)});
        const panel = await this.pressToResults(
            this.importForm().getByRole('button', {name: 'Import', exact: true}),
            this.labels.importResults,
            /\/import\?/
        );
        await expect(panel).toContainText('The import completed successfully.', {timeout: T});
        await expect(panel.getByRole('listitem').filter({hasText: /"\d+" - "/})).toHaveCount(titles.length);
        for (const title of titles) {
            await expect(panel).toContainText(`"${title}"`);
        }
        return panel;
    }
}
exports.NativeXmlPage = NativeXmlPage;
