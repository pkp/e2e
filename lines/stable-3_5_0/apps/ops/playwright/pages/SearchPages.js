// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/pages/SearchPages.js
 *
 * OPS-local page objects for the Search feature (spec:
 * lines/stable-3_5_0/docs/specs/U15-search.md). App-local by design (PRINCIPLES M1): the
 * OJS/OPS Search page templates are copies, but the server's vocabulary
 * (hidden label "Search preprints for", the "Downloads: … - Submitted … -
 * Posted …" date line, the archive header's "Preprint Search" form) is its
 * own.
 *
 * Surfaces:
 * - SearchPage — the page headed "Search" inside a server
 *   (`ops/templates/frontend/pages/search.tpl`): the header's "Search" link
 *   (`lib/pkp/templates/frontend/components/header.tpl`,
 *   `.pkp_navigation_search_wrapper`), the box `input#query` with the hint
 *   text "Search" and its label "Search preprints for" drawn for a screen
 *   reader alone (`label.pkp_screen_reader`), the "Advanced filters": date
 *   selects
 *   (`PKPTemplateManager::smartyHtmlSelectDateA11y()`: `#dateFromYear`,
 *   `#dateFromMonth`, `#dateFromDay`, `#dateTo…`, each with a leading blank
 *   option) and "By Author" (`input#authors`), the "Search" button, the
 *   results `ul.search_results > li`
 *   (each a `frontend/objects/preprint_summary.tpl` block: `.cover img`
 *   where the preprint has a cover image, `.title a` with the subtitle,
 *   `.authors`, `.keywords` below them, `.details`, no `.galleys_links`
 *   when hidden), the
 *   "No Results" notice (`.cmp_notification.notice`), the pagination
 *   (`.cmp_pagination`: `{page_info}` "{from} - {to} of {total} items" and
 *   `smartyPageLinks()` links "<<", "<", numbers, ">", ">>", the current
 *   page as a plain `<strong>`; no link at all on a single page) and the
 *   screen-reader-only status line above the results
 *   (`div.pkp_screen_reader[role=status]`, "Found one item." with one hit;
 *   with more, OPS1's wrong text, never asserted), read from the element's
 *   text, never on screen.
 * - ArchiveHeaderSearch — the archive header's search form on the server's
 *   home page and its Preprints page
 *   (`ops/templates/frontend/components/searchForm_archive.tpl`:
 *   `form.pkp_search[role=search][aria-label="Preprint Search"]`, a box
 *   named "Search Query" by its `aria-label` alone, no label and no hint
 *   text on the page, a "Search" button; it submits
 *   to the Search page), inside the grey panel `section.archiveHeader`
 *   whose second part lists the server's top-level categories as links
 *   (`frontend/components/archiveHeader.tpl`, the default theme's
 *   `archiveHeader.less`: background `@bg-shade`, contents centred),
 *   above the home page's "Latest preprints" section and right under the
 *   Preprints page's heading "Archives".
 *
 * Labels are the live locale strings (ops + lib/pkp `locale/en`, and
 * `locale/fr_CA` for the page read in French), confirmed on this version's
 * OPS fleet 2026-12-27.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');
const {expectScreenReaderOnly} = require('../../../../shared/playwright/support/screen-reader.js');

/** The Search page's own words by the language it is read in. */
const WORDS = {
    en: {heading: 'Search', noResults: 'No Results'},
    fr_CA: {heading: 'Rechercher', noResults: 'Aucun résultat'},
};

/**
 * Press a control that opens the Search page anew (a form's button, a page
 * link) and wait for the new document itself: a search that finds nothing
 * after another one that found nothing looks the same, so a read before the
 * new page is in would pass on the old one.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} control
 */
async function submitAndArrive(page, control) {
    const arrived = page.waitForEvent('domcontentloaded', {timeout: 30_000});
    const answered = page.waitForResponse(
        (r) => r.request().isNavigationRequest() && r.url().includes('/search'),
        {timeout: 30_000}
    );
    await control.click();
    expect((await answered).ok(), 'the Search page answered').toBe(true);
    await arrived;
}

exports.SearchPage = class SearchPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {{locale?: 'en'|'fr_CA'}} [options] locale: the page opened
     *   under that language's address, the server then being read in it; left
     *   out, the bare address and English
     */
    constructor(page, contextPath, {locale} = {}) {
        super(page);
        this.contextPath = contextPath;
        this.locale = locale;
        this.words = WORDS[locale || 'en'];
    }

    /** The Search page's address inside the server. */
    url() {
        return this.contextUrl(this.contextPath, this.locale ? `/${this.locale}/search` : '/search');
    }

    /** Open the Search page by address (a visitor typing the URL). */
    async goto() {
        await this.page.goto(this.url());
        await this.expectOpen();
    }

    /** The page is the Search page: its "Search" heading is shown. */
    async expectOpen() {
        await expect(this.heading()).toBeVisible({timeout: 30_000});
    }

    /** The page's h1 ("Search"). */
    heading() {
        return this.page.locator('.page_search').getByRole('heading', {level: 1, name: this.words.heading, exact: true});
    }

    /** The header's "Search" link (site chrome; absent on the Search page itself). */
    headerSearchLink() {
        return this.page
            .locator('.pkp_navigation_search_wrapper')
            .getByRole('link', {name: 'Search', exact: true});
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

    /** Press the header's "Search" link and land on the Search page. */
    async openFromHeader() {
        await this.headerSearchLink().click();
        await this.expectOpen();
    }

    /** The Search page's own form (box, Advanced filters, button). */
    form() {
        return this.page.locator('.page_search form.cmp_form');
    }

    /** The search box's label ("Search preprints for"), read out and not shown. */
    queryLabel() {
        return this.form().locator('label[for="query"]');
    }

    /** The label is there for a screen reader alone: nobody sees it beside the box. */
    async expectLabelNotShown() {
        await expectScreenReaderOnly(this.queryLabel());
    }

    /** The search box. */
    queryBox() {
        return this.form().locator('input#query');
    }

    /** "By Author" under "Advanced filters". */
    authorBox() {
        return this.form().locator('fieldset.search_advanced').getByRole('textbox', {name: 'By Author', exact: true});
    }

    /** The form's own button ("Search"), its only one. */
    searchButton() {
        return this.form().locator('button[type="submit"]');
    }

    /** Press "Search" with the box and filters as they stand. */
    async submit() {
        await submitAndArrive(this.page, this.searchButton());
        await this.expectOpen();
    }

    /** Type words into the box and press "Search". */
    async search(words) {
        await this.queryBox().fill(words);
        await this.submit();
    }

    // ---------------------------------------------------------------------
    // Results
    // ---------------------------------------------------------------------

    /** Every result on the page (one `li` per preprint summary). */
    results() {
        return this.page.locator('.page_search ul.search_results > li');
    }

    /** The result whose title reads exactly `title` (a subtitle follows it after a space). */
    result(title) {
        return this.results().filter({
            has: this.page.getByRole('heading', {name: title, exact: true}),
        });
    }

    /** The result's title link (opens the preprint's landing page). */
    resultTitleLink(title) {
        return this.result(title).getByRole('link', {name: title, exact: true});
    }

    /** A result's cover image, drawn (Rule 6). */
    async expectCoverDrawn(title) {
        const image = this.result(title).locator('.cover img');
        await expect(image).toBeVisible();
        await expect
            .poll(() => image.evaluate((img) => /** @type {HTMLImageElement} */ (img).naturalWidth), 'the picture is drawn')
            .toBeGreaterThan(0);
    }

    /** The result's contributors line ("Given Family (Author)"). */
    resultAuthors(title) {
        return this.result(title).locator('.authors');
    }

    /** The result's date line ("Downloads: {n} - Submitted {date} - Posted {date}", then "Versions: {n}" from two on). */
    resultDetails(title) {
        return this.result(title).locator('.details');
    }

    /** The result's galley links (none on the Search page). */
    resultGalleyLinks(title) {
        return this.result(title).locator('.galleys_links li');
    }

    /** The result's keywords, one entry per term (`.keywords ul.keyword_links > li`, Rule 6). */
    resultKeywords(title) {
        return this.result(title).locator('.keywords ul.keyword_links > li');
    }

    /**
     * The vertical boxes ({top, bottom}) of one result's contributors line,
     * keywords and date line, read once the theme's stylesheet is in
     * (patterns.md parallel lesson 16); a part the result lacks is null.
     */
    async resultLayout(title) {
        await this.stylesApplied();
        await expect(this.result(title)).toHaveCount(1);
        return this.result(title).evaluate((li) => {
            const rect = (selector) => {
                const el = li.querySelector(selector);
                if (!el) return null;
                const b = el.getBoundingClientRect();
                return {top: b.top, bottom: b.bottom};
            };
            return {authors: rect('.authors'), keywords: rect('.keywords'), details: rect('.details')};
        });
    }

    /** The "No Results" notice shown when nothing matches, in the page's language. */
    noResultsNotice() {
        return this.page.locator('.page_search .cmp_notification.notice', {hasText: this.words.noResults});
    }

    /**
     * The status line above the results that only a screen reader (or the
     * accessibility inspector) shows: "Found one item." with one hit
     * (Rule 7). Read its text; `toBeVisible()` passes on it although nobody
     * sees it (`expectStatusLineNotShown()`).
     */
    statusLine() {
        return this.page.locator('.page_search div[role="status"].pkp_screen_reader');
    }

    /** The status line is there for a screen reader alone. */
    async expectStatusLineNotShown() {
        await expectScreenReaderOnly(this.statusLine());
    }

    /** Exactly one result, the one titled `title`; returns it. */
    async expectOnlyResult(title) {
        await expect(this.result(title)).toHaveCount(1, {timeout: 30_000});
        await expect(this.results()).toHaveCount(1);
        await expect(this.noResultsNotice()).toHaveCount(0);
        return this.result(title);
    }

    /**
     * Exactly the results with these titles, in any order (preprints with as
     * many occurrences each come in no fixed order, Rule 11).
     *
     * @param {string[]} titles
     */
    async expectTitles(titles) {
        await expect(this.results()).toHaveCount(titles.length, {timeout: 30_000});
        await expect
            .poll(async () => {
                const shown = await this.results().locator('.title a').allInnerTexts();
                return shown.map((t) => t.replace(/\s+/g, ' ').trim()).sort();
            })
            .toEqual([...titles].sort());
        await expect(this.noResultsNotice()).toHaveCount(0);
    }

    /** Nothing matched: the "No Results" notice, an empty list, no pagination. */
    async expectNoResults() {
        await expect(this.noResultsNotice()).toBeVisible({timeout: 30_000});
        await expect(this.results()).toHaveCount(0);
        await expect(this.pagination()).toHaveCount(0);
    }

    // ---------------------------------------------------------------------
    // Paging
    // ---------------------------------------------------------------------

    /** The block under the results: "{from} - {to} of {total} items" and the page links. */
    pagination() {
        return this.page.locator('.page_search .cmp_pagination');
    }

    /** Every page link under the list (none on a single page, Rule 8). */
    pageLinks() {
        return this.pagination().getByRole('link');
    }

    /** A page link by its exact text ("2", ">", ">>", "<<", "<", "1"). */
    pageLink(text) {
        return this.pagination().getByRole('link', {name: text, exact: true});
    }

    /** The current page's number, plain text among the links. */
    currentPageNumber(n) {
        return this.pagination().locator('strong', {hasText: new RegExp(`^\\s*${n}\\s*$`)});
    }

    /**
     * What stands under the list after the "{from} - {to} of {total} items"
     * line, in order: every page link and the current page's plain number.
     */
    pageEntries() {
        return this.pagination().locator('a, strong');
    }

    /** Press a page link and wait for that page of results. */
    async gotoPage(text) {
        await submitAndArrive(this.page, this.pageLink(text));
        await this.expectOpen();
    }

    // ---------------------------------------------------------------------
    // Advanced filters: Published After ("dateFrom") / Published Before ("dateTo")
    // ---------------------------------------------------------------------

    /**
     * One of the three selects of a date filter.
     *
     * @param {'dateFrom'|'dateTo'} prefix "dateFrom" = Published After, "dateTo" = Published Before
     * @param {'Year'|'Month'|'Day'} part
     */
    dateSelect(prefix, part) {
        return this.form().locator(`#${prefix}${part}`);
    }

    /** The fieldset of a date filter, by its legend. */
    dateFieldset(legend) {
        return this.form().locator('fieldset').filter({
            has: this.page.locator('legend', {hasText: legend}),
        });
    }

    /**
     * Choose the given parts of a date filter, by their visible labels
     * ("2024", "Jun", "10"; Day is not zero-padded). A part left out is not
     * touched (scenario 7's Month-and-Day-without-a-Year step leaves Year
     * blank).
     *
     * @param {'dateFrom'|'dateTo'} prefix
     * @param {{year?: string|number, month?: string, day?: string|number}} date
     */
    async setDate(prefix, {year, month, day}) {
        if (year !== undefined) {
            await this.dateSelect(prefix, 'Year').selectOption({label: String(year)});
        }
        if (month !== undefined) {
            await this.dateSelect(prefix, 'Month').selectOption({label: month});
        }
        if (day !== undefined) {
            await this.dateSelect(prefix, 'Day').selectOption({label: String(day)});
        }
    }

    /** A date filter's Year list entries (the leading blank one included). */
    yearOptions(prefix) {
        return this.dateSelect(prefix, 'Year').locator('option');
    }

    /**
     * The Year list offers only blank entries (a server on which no
     * publication date has ever been entered, Rule 9): every entry's value
     * is empty, and there is at least one.
     */
    async expectYearListBlank(prefix) {
        const values = await this.yearOptions(prefix).evaluateAll((options) =>
            options.map((option) => /** @type {HTMLOptionElement} */ (option).value)
        );
        expect(values.length).toBeGreaterThan(0);
        expect(values.every((value) => value === '')).toBe(true);
    }

    /** Put the three selects of a date filter back on their blank entries. */
    async clearDate(prefix) {
        for (const part of /** @type {const} */ (['Year', 'Month', 'Day'])) {
            await this.dateSelect(prefix, part).selectOption({index: 0});
        }
    }

    /** The visible label of the chosen option of one select ("" when blank). */
    selectedLabel(prefix, part) {
        return this.dateSelect(prefix, part).locator('option:checked');
    }

    /** The three selects show the given labels. */
    async expectDate(prefix, {year, month, day}) {
        await expect(this.selectedLabel(prefix, 'Year')).toHaveText(String(year));
        await expect(this.selectedLabel(prefix, 'Month')).toHaveText(month);
        await expect(this.selectedLabel(prefix, 'Day')).toHaveText(String(day));
    }

    /** The three selects show their blank entries. */
    async expectDateBlank(prefix) {
        for (const part of /** @type {const} */ (['Year', 'Month', 'Day'])) {
            await expect(this.selectedLabel(prefix, part)).toHaveText(/^\s*$/);
        }
    }
};

exports.ArchiveHeaderSearch = class ArchiveHeaderSearch extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
    }

    homeUrl() {
        return this.contextUrl(this.contextPath, '');
    }

    preprintsUrl() {
        return this.contextUrl(this.contextPath, '/preprints');
    }

    /** Open the server's home page (its archive header on top). */
    async gotoHome() {
        await this.page.goto(this.homeUrl());
        await expect(this.form()).toBeVisible({timeout: 30_000});
    }

    /** Open the server's Preprints page (heading "Archives", the same header). */
    async gotoPreprints() {
        await this.page.goto(this.preprintsUrl());
        await expect(this.form()).toBeVisible({timeout: 30_000});
    }

    /** The archive header's search form, read out as "Preprint Search". */
    form() {
        return this.page
            .locator('.archiveHeader_search')
            .getByRole('search', {name: 'Preprint Search', exact: true});
    }

    /** The grey panel holding the search form and the category links. */
    panel() {
        return this.page.locator('section.archiveHeader');
    }

    /** Any label of the archive box (none: the box is named for a screen reader alone). */
    queryLabel() {
        return this.form().locator('label');
    }

    /** The words "Search Query" anywhere in the panel's text (none). */
    queryNameText() {
        return this.panel().getByText('Search Query');
    }

    /** The panel's category links (top-level categories only). */
    categoryLinks() {
        return this.panel().locator('.archiveHeader_categories').getByRole('link');
    }

    /** One category link by its name. */
    categoryLink(name) {
        return this.panel()
            .locator('.archiveHeader_categories')
            .getByRole('link', {name, exact: true});
    }

    /**
     * The panel's rendered layout, read once the theme's stylesheet is in
     * (patterns.md parallel lesson 16): the panel's background colour and
     * box, and the boxes of the search box, the button and the first
     * category link ({left, right, top, bottom, centre}).
     */
    async panelLayout() {
        await this.stylesApplied();
        await expect(this.panel()).toBeVisible();
        return this.panel().evaluate((panel) => {
            /** @param {DOMRect} b */
            const box = (b) => ({
                left: b.left,
                right: b.right,
                top: b.top,
                bottom: b.bottom,
                centre: b.left + b.width / 2,
            });
            const rect = (selector) => {
                const el = panel.querySelector(selector);
                return el ? box(el.getBoundingClientRect()) : null;
            };
            return {
                background: getComputedStyle(panel).backgroundColor,
                panel: box(panel.getBoundingClientRect()),
                input: rect('.archiveHeader_search input[name="query"]'),
                button: rect('.archiveHeader_search button[type="submit"]'),
                category: rect('.archiveHeader_categories a'),
            };
        });
    }

    /** The form's box, read out as "Search Query". */
    queryBox() {
        return this.form().getByRole('textbox', {name: 'Search Query', exact: true});
    }

    searchButton() {
        return this.form().getByRole('button', {name: 'Search', exact: true});
    }

    /** Type words into the archive box and press "Search"; lands on the Search page. */
    async search(words) {
        await this.queryBox().fill(words);
        await submitAndArrive(this.page, this.searchButton());
    }

    /**
     * The browser's Back button, back onto a page carrying the archive
     * header (the home page or the Preprints page); returns once the
     * header's form is shown again.
     */
    async goBack() {
        await this.page.goBack();
        await expect(this.form()).toBeVisible({timeout: 30_000});
    }

    /** The home page's "Latest preprints" section, below the archive header. */
    latestPreprints() {
        return this.page.locator('section.homepage_latest_preprints');
    }

    /** The Preprints page's heading ("Archives"). */
    preprintsHeading() {
        return this.page.locator('.page_issue_archive').getByRole('heading', {level: 1, name: 'Archives', exact: true});
    }

    /** The Preprints page's list of preprints. */
    preprintsList() {
        return this.page.locator('.page_issue_archive ul.cmp_preprint_list');
    }

    /**
     * Where the archive header sits on the open page (Rule 17), read once
     * the theme's stylesheet is in (patterns.md parallel lesson 16): the
     * vertical boxes ({top, bottom}) of the panel, of the home page's
     * "Latest preprints" section, of the Preprints page's h1 and of its
     * list (null for a part the page lacks), and the tag and class of the
     * element right before the panel.
     */
    async placement() {
        await this.stylesApplied();
        await expect(this.panel()).toBeVisible();
        return this.page.evaluate(() => {
            const rect = (selector) => {
                const el = document.querySelector(selector);
                if (!el) return null;
                const b = el.getBoundingClientRect();
                return {top: b.top, bottom: b.bottom};
            };
            const panel = document.querySelector('section.archiveHeader');
            const before = panel ? panel.previousElementSibling : null;
            return {
                panel: rect('section.archiveHeader'),
                latest: rect('section.homepage_latest_preprints'),
                heading: rect('.page_issue_archive h1'),
                list: rect('.page_issue_archive ul.cmp_preprint_list'),
                before: before ? `${before.tagName.toLowerCase()}.${before.className}` : null,
            };
        });
    }
};
