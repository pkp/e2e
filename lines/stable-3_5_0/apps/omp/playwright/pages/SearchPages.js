// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/pages/SearchPages.js
 *
 * The press's Search page (U15, OMP2): heading "Search", the count line
 * "{N} Titles" (always there, "0 Titles" on the bare page), after a search
 * the found / not-found sentence with its "Search again" link, the book
 * summaries two to a row, "{from} - {to} of {total} items" and the page
 * links and, at the FOOT of the page, one search box (read out as "Search
 * Query") and a "Search" button. No Advanced filters.
 * Spec: lines/stable-3_5_0/docs/specs/U15-search.md (Rules 1, 5 to 8).
 *
 * Also what the scenarios drive on the workflow and no other page object
 * has: a stage's decision walked to its end (`recordStageDecision`, S12)
 * and the files of a publication format (`FormatFiles`, S14); and the
 * book's catalog page as a visitor reads it (`CatalogBookPage`). Publishing,
 * unpublishing, new versions and the publication pages' saves are
 * `PublishScreen` (PublishSchedulePages.js) and the shared `WorkflowPage`.
 *
 * DOM facts (confirmed on this version 2026-12-27):
 * - the form is `form.pkp_search[role=search]` labelled "Book Search",
 *   `input[name=query]` is `type=search` with the `aria-label` "Search
 *   Query" (no visible label, no placeholder); the form follows the results
 *   in DOM order, after the named anchor `search-form`;
 * - count line `.monograph_count`; the sentence sits in
 *   `.search_results[role=status]` together with the "Search again" link
 *   (`href="#search-form"`), and the block is absent for an empty search;
 * - each hit is `.obj_monograph_summary` (cover link `a.cover > img`,
 *   `.seriesPosition`, `h2` title link to `catalog/book/{id}`, `.author`,
 *   `.date`); the title carries the subtitle after a colon;
 * - paging is `.cmp_pagination`: `{page_info}` text plus links, the current
 *   page as `<strong>`;
 * - in the format grid each format is a `tbody.category_grid_body`, its own
 *   row first ("{name}Digital (on physical carrier) (DA)" in one cell, "Change
 *   File" beside it), then a row per file, newest first; "Change File" adds
 *   a file and replaces none.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');
const {
    waitForJQueryIdle,
    legacyTabLoaded,
    pastLegacyModalCleanup,
} = require('../../../../shared/playwright/support/legacy.js');
const {walkDecisionWizard} = require('./ReviewStagePages.js');

const T = 30_000;

/** The press's three result sentences, verbatim (locale.po catalog.*). */
const SENTENCES = {
    one: (words) => `One title was found which matched your search for "${words}".`,
    many: (n, words) => `${n} titles were found which matched your search for "${words}".`,
    none: (words) => `No titles were found which matched your search for "${words}".`,
};

exports.SENTENCES = SENTENCES;

/** The page's own words, per language the site is read in. */
const WORDS = {
    en: {heading: 'Search', box: 'Search Query', button: 'Search'},
    fr_CA: {heading: 'Rechercher', box: 'Requête', button: 'Rechercher'},
};

exports.PressSearchPage = class PressSearchPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {{locale?: 'en' | 'fr_CA'}} options `locale`: the language to
     *   read the page in, put in its address (a press in several languages);
     *   without it the bare address is opened
     */
    constructor(page, contextPath, {locale} = {}) {
        super(page);
        this.contextPath = contextPath;
        this.locale = locale;
        const words = WORDS[locale || 'en'];
        this.heading = page.getByRole('heading', {level: 1, name: words.heading, exact: true});
        this.form = page.locator('.page_search').getByRole('search');
        this.box = this.form.getByRole('searchbox', {name: words.box, exact: true});
        this.searchButton = this.form.getByRole('button', {name: words.button, exact: true});
        this.countLine = page.locator('.page_search .monograph_count');
        this.statusLine = page.locator('.page_search .search_results[role="status"]');
        this.searchAgainLink = this.statusLine.getByRole('link', {name: 'Search again', exact: true});
        this.results = page.locator('.page_search .obj_monograph_summary');
        this.pagination = page.locator('.page_search .cmp_pagination');
        // The journal/server page's filter furniture, absent on a press (S7).
        this.advancedFilters = page.locator('.page_search').getByText('Advanced filters');
        this.dateSelects = page.locator('.page_search select');
        this.dateLegends = page.locator('.page_search').getByText(/^(Published After|Published Before)$/);
    }

    /** The press's home page. */
    homeUrl() {
        return this.contextUrl(this.contextPath, '');
    }

    /** The bare Search page address. */
    url() {
        return this.contextUrl(this.contextPath, `${this.locale ? `/${this.locale}` : ''}/search`);
    }

    /** The header's "Search" link (site chrome, Rule 1). */
    headerSearchLink() {
        return this.page.locator('header').getByRole('link', {name: 'Search', exact: true});
    }

    /** The header's menu button, there only in a window narrower than 992 px (Rule 1). */
    menuButton() {
        return this.page.locator('header').getByRole('button', {name: 'Open Menu', exact: true});
    }

    /** The header's two menus, folded behind the menu button in a narrow window: the primary one and the user one. */
    menus() {
        return this.page.locator('header').locator('#navigationPrimary, #navigationUser');
    }

    /**
     * The header of a page just opened in a narrow window: the menu button
     * shows, "Search" and the menus do not. "Search" is in the markup all
     * along, so this reads whether it shows (Rule 1).
     */
    async expectSearchFolded() {
        await this.stylesApplied();
        await expect(this.menuButton()).toBeVisible();
        await expect(this.menus()).toHaveCount(2);
        for (const menu of await this.menus().all()) {
            await expect(menu).toBeHidden();
        }
        await expect(this.headerSearchLink()).toBeHidden();
    }

    /** Press the menu button: "Search" shows with the menus. */
    async openMenus() {
        await this.menuButton().click();
        for (const menu of await this.menus().all()) {
            await expect(menu).toBeVisible();
        }
        await expect(this.headerSearchLink()).toBeVisible();
    }

    /** Press the header's "Search" link and wait for the page. */
    async openFromHeader() {
        await this.headerSearchLink().click();
        await expect(this.heading).toBeVisible();
    }

    /** Open the press's home page and press "Search" in the header. */
    async openFromHome() {
        await this.page.goto(this.homeUrl());
        await this.openFromHeader();
    }

    /** Open the bare Search page by address. */
    async goto() {
        await this.page.goto(this.url());
        await expect(this.heading).toBeVisible();
    }

    /**
     * Run `press` and wait for the results page it loads (`search/search`):
     * its document is in place, so no later read sees the page before it,
     * which can look the same.
     */
    async nextDocument(press) {
        const arrived = this.page.waitForResponse(
            (response) =>
                response.request().resourceType() === 'document' &&
                response.url().includes('/search/search')
        );
        const parsed = this.page.waitForEvent('domcontentloaded');
        await press();
        expect((await arrived).ok(), 'the results page').toBe(true);
        await parsed;
    }

    /**
     * Type into the page's own box and press its "Search" button; the form
     * is a GET to `search/search`, so the results page is the next document.
     *
     * @param {string} words
     * @param {string} kept what the box holds on the results page (the
     *   words, without the spaces around them)
     */
    async submit(words, kept = words.trim()) {
        await this.box.fill(words);
        await this.nextDocument(() => this.searchButton.click());
        await expect(this.heading).toBeVisible();
        await expect(this.box).toHaveValue(kept);
    }

    /** A fresh visit: open the bare page, then search. */
    async search(words) {
        await this.goto();
        await this.submit(words);
    }

    /** A hit by its title. */
    result(title) {
        return this.results.filter({has: this.page.getByRole('heading', {level: 2, name: title, exact: true})});
    }

    /** A hit's parts. */
    static parts(result) {
        return {
            cover: result.locator('a.cover img'),
            seriesPosition: result.locator('.seriesPosition'),
            titleLink: result.getByRole('heading', {level: 2}).getByRole('link'),
            author: result.locator('.author'),
            date: result.locator('.date'),
            galleyLinks: result.locator('.galleys_links, .obj_galley_link'),
        };
    }

    /** Exactly the one book with this title is listed. */
    async expectOnly(title) {
        await expect(this.results).toHaveCount(1);
        await expect(this.result(title)).toHaveCount(1);
    }

    /** Exactly the books with these titles are listed, in whatever order (equal counts have none, Rule 11). */
    async expectTitles(titles) {
        await expect
            .poll(async () => (await this.results.getByRole('heading', {level: 2}).allInnerTexts()).map((t) => t.trim()).sort())
            .toEqual([...titles].sort());
        await expect(this.results).toHaveCount(titles.length);
    }

    /** The empty result: "0 Titles", the not-found sentence, "Search again", no list. */
    async expectNone(words) {
        await expect(this.countLine).toHaveText('0 Titles');
        await expect(this.statusLine).toHaveText(`${SENTENCES.none(words)} Search again`);
        await expect(this.searchAgainLink).toBeVisible();
        await expect(this.results).toHaveCount(0);
    }

    /** Nothing searched for: "0 Titles", no sentence and no list, the box empty (Rule 5). */
    async expectBare() {
        await expect(this.countLine).toHaveText('0 Titles');
        await expect(this.box).toHaveValue('');
        await expect(this.statusLine).toHaveCount(0);
        await expect(this.results).toHaveCount(0);
    }

    /** A book by its title is absent from the list (the results block settled). */
    async expectAbsent(title) {
        await expect(this.result(title)).toHaveCount(0);
    }

    /** A page link ("2", ">", ">>", "<<", "<", "1"). */
    pageLink(name) {
        return this.pagination.getByRole('link', {name, exact: true});
    }

    /** Every page link under the list (none on a single page). */
    pageLinks() {
        return this.pagination.getByRole('link');
    }

    /** The current page's number, plain text among the links. */
    currentPageNumber() {
        return this.pagination.locator('strong');
    }

    /**
     * What stands under the list after the "{from} - {to} of {total} items"
     * line, in order: every page link and the current page's plain number.
     */
    pageEntries() {
        return this.pagination.locator('a, strong');
    }

    /** Press a page link and wait for the next page of results. */
    async gotoPage(name) {
        await this.nextDocument(() => this.pageLink(name).click());
        await expect(this.heading).toBeVisible();
    }

    /** True when the form sits after the results block in the document. */
    async formIsBelowResults() {
        return this.form.evaluate((form) => {
            const list = document.querySelector('.page_search .cmp_monographs_list');
            return !!list && !!(form.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_PRECEDING);
        });
    }

    /** True when the form comes right after the count line, no text between the two (the bare page, S11). */
    async formIsBelowCount() {
        return this.form.evaluate((form) => {
            const count = document.querySelector('.page_search .monograph_count');
            let next = count && count.nextElementSibling;
            // The named anchor "search-form" stands between them, empty.
            while (next && next !== form && !(next.textContent || '').trim()) next = next.nextElementSibling;
            return !!count && next === form;
        });
    }

    /** True when the form sits after the heading in the document. */
    async formIsBelowHeading() {
        return this.form.evaluate((form) => {
            const h1 = document.querySelector('.page_search h1');
            return !!h1 && !!(form.compareDocumentPosition(h1) & Node.DOCUMENT_POSITION_PRECEDING);
        });
    }

    /** Press "Search again": the address gains the anchor and the box is in view. */
    async searchAgain() {
        await this.searchAgainLink.click();
        await expect(this.page).toHaveURL(/#search-form$/);
        await expect(this.box).toBeInViewport();
    }
};

/**
 * Press a decision among the open stage's action buttons and walk its page
 * to the end ("Record Decision", the emails left as they arrive). The page
 * that closes it is headed `done`. The caller reopens the workflow.
 *
 * @param {import('../../../../shared/playwright/pages/WorkflowPage.js').WorkflowPage} workflow
 * @param {string} decision the button ("Cancel Copyediting", "Decline Submission")
 * @param {string} done the closing page's heading ("Submission Declined")
 */
exports.recordStageDecision = async function recordStageDecision(workflow, decision, done) {
    const page = workflow.page;
    await workflow.actionButton(decision).click();
    await expect(page.getByRole('heading', {level: 1, name: new RegExp(decision)})).toBeVisible({timeout: T});
    await walkDecisionWizard(page);
    await expect(page.getByRole('heading', {name: done, exact: true})).toBeVisible({timeout: T});
};

/** The files of a book's publication formats, on the workflow's "Publication Formats" page (S14). */
exports.FormatFiles = class FormatFiles {
    /**
     * @param {import('../../../../shared/playwright/pages/WorkflowPage.js').WorkflowPage} workflow
     *   showing the "Publication Formats" page
     */
    constructor(workflow) {
        this.workflow = workflow;
        this.page = workflow.page;
        this.grid = workflow
            .primaryColumn()
            .locator('[id^="component-grid-catalogentry-publicationformatgrid"]')
            .first();
    }

    /** A format's block of the grid: its own row and its files'. */
    format(name) {
        return this.grid.locator('tbody.category_grid_body').filter({
            has: this.page.locator('tr.gridRow span.label', {hasText: new RegExp(`^\\s*${name}\\s*Digital`)}),
        });
    }

    /** The format's own row. */
    formatRow(name) {
        return this.format(name).locator('tr.gridRow').filter({has: this.page.locator('.onix_code')});
    }

    /** A file's row under a format. */
    fileRow(name, fileName) {
        return this.format(name)
            .locator('tr.gridRow')
            .filter({has: this.page.locator('a.pkp_linkaction_downloadFile', {hasText: fileName})});
    }

    /** The names of a format's files, in whatever order. */
    async expectFiles(name, fileNames) {
        await expect
            .poll(
                async () =>
                    (await this.format(name).locator('a.pkp_linkaction_downloadFile').allInnerTexts())
                        .map((t) => t.trim())
                        .sort(),
                {timeout: T}
            )
            .toEqual([...fileNames].sort());
    }

    /**
     * A format's "Change File", walked through the upload window's three
     * steps, then the file's "Set Terms" › "Open Access", so that the format
     * is complete: approved, available, its file with terms.
     *
     * @param {string} name the format
     * @param {{name: string, mimeType: string, buffer: Buffer}} file
     */
    async addFile(name, file) {
        await expect(this.formatRow(name)).toContainText(/Approved\s+Available/, {timeout: T, useInnerText: true});
        await this.formatRow(name).getByRole('link', {name: 'Change File', exact: true}).click();
        const wizard = this.page
            .getByRole('dialog')
            .filter({has: this.page.locator('div[id^="fileUploadWizard"]')})
            .last();
        const component = wizard.locator('select[id^="genreId"]');
        await expect(component).toBeVisible({timeout: T});
        await component.selectOption({label: 'Book Manuscript'});
        await wizard.locator('input[type="file"]').setInputFiles(file);
        await expect(wizard.getByRole('button', {name: /Change File/})).toBeVisible({timeout: T});
        const next = wizard.getByRole('button', {name: 'Continue', exact: true});
        await next.click();
        // A step's panel pushes the footer button down when it lands (legacyTabLoaded).
        await legacyTabLoaded(wizard, /^2\./);
        await next.click();
        await legacyTabLoaded(wizard, /^3\./);
        await wizard.getByRole('button', {name: 'Complete', exact: true}).click();
        await expect(wizard).toHaveCount(0, {timeout: T});
        await expect(this.fileRow(name, file.name)).toBeVisible({timeout: T});
        await waitForJQueryIdle(this.page);
        await pastLegacyModalCleanup(this.page);

        await this.fileRow(name, file.name).getByRole('link', {name: 'Set Terms', exact: true}).click();
        const terms = this.page.locator('form#approvedProofForm');
        await expect(terms).toBeVisible({timeout: T});
        await terms.locator('input[name="salesType"][value="openAccess"]').check();
        await terms.getByRole('button', {name: 'Save', exact: true}).click();
        await expect(terms).toHaveCount(0, {timeout: T});
        await expect(
            this.fileRow(name, file.name).getByRole('link', {name: 'Open Access', exact: true})
        ).toBeVisible({timeout: T});
        await waitForJQueryIdle(this.page);
        await pastLegacyModalCleanup(this.page);
    }
};

/**
 * A book's catalog page (`catalog/book/{id}`), as a visitor reads it: the
 * positive control of what a search does not find (S2's subtitle, series
 * and dropped words, S14's PDF).
 * DOM (monograph_full.tpl): the title with its subtitle in the `h1`,
 * `.item.abstract .value`, `.item.series` with `h2` "Series" and a link to
 * `catalog/series/{path}`, a `a.cmp_download_link` per format.
 */
exports.CatalogBookPage = class CatalogBookPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        super(page);
        this.abstract = page.locator('.item.abstract .value');
        this.seriesItem = page.locator('.item.series');
        this.seriesLabel = this.seriesItem.getByRole('heading', {level: 2, name: 'Series', exact: true});
        this.formatLinks = page.locator('.item.files a.cmp_download_link');
    }

    /** The book's title, the page's heading. */
    heading(title) {
        return this.page.getByRole('heading', {level: 1, name: title, exact: true});
    }

    /** The "Series" item's link, by the series title. */
    seriesLink(title) {
        return this.seriesItem.getByRole('link', {name: title, exact: true});
    }
};
