/**
 * @file lines/stable-3_5_0/shared/playwright/pages/EditorialDashboardPage.js
 *
 * The editorial submissions dashboard (dashboard/editorial) — the same
 * ui-library DashboardPage that serves the author's list, so the list
 * mechanics (heading, sidebar views, search box, rows, workflow panel, bulk
 * delete) are inherited from MySubmissionsPage. This subclass rebinds the
 * sidebar to the "Editor Dashboard" group (view links are told apart by
 * their dashboard/editorial href: an account holding Author too has a
 * second group with colliding view names) and adds the editorial-only
 * surfaces. App differences are WHICH views and filters exist (spec U23
 * Rule 2 and the Fields table) and each app's vocabulary; per-app suites
 * pass their own names. The one app divergence is OPS's workflow panel (no
 * "Workflow:" heading), carried by
 * apps/ops/playwright/pages/EditorialDashboardPage.js.
 * Feature spec: lines/stable-3_5_0/docs/specs/U23-submissions-dashboard.md.
 *
 * Surfaces covered:
 * - the search box, which narrows the view as keys are typed, with no Enter
 *   and no chip (`typeSearch`, `typeMoreSearch`, `clearSearch`; Rule 6), and
 *   every search box on the page, for "the sidebar has none" (Rule 7);
 * - the filter chips above the table and their clear controls (Rule 8);
 * - the Filters side panel's fields: the days slider and the box that only
 *   shows its value, tick boxes (sections, up to seven categories), the
 *   suggest lists ("Assigned To Editor", "Issues") and their picks;
 * - the heading's count (`expectViewHeading`) and the sidebar badge
 *   (`expectViewCount`), read apart: the heading follows the list at once,
 *   the badge within some seconds (Rule 13); a badge's color (Rule 1);
 * - the column headers, sort buttons, the "Showing …" line and the pager
 *   (Rules 4, 5), a row's Stage, Days and Editorial Activity cells;
 * - activity-cell buttons ("Assign Editor", "Assign Reviewers") and the
 *   per-reviewer indicators with their popovers (Rules 9, 10);
 * - the return from a decision's own page (`viewSubmissionSummary`): "View
 *   Submission Summary" brings the dashboard back with the panel open;
 * - the "More Actions" menu's grayed state and selection mode's "Cancel"
 *   (Rule 12);
 * - a view's row found by a searched seed tag (`rowInView`).
 */
const {expect} = require('@playwright/test');
const {MySubmissionsPage} = require('./MySubmissionsPage.js');

exports.EditorialDashboardPage = class EditorialDashboardPage extends MySubmissionsPage {
    async goto(query = '') {
        await this.page.goto(this.url(query));
        await expect(this.heading()).toBeVisible({timeout: 30_000});
    }

    /**
     * The dashboard's own address, `{context}/dashboard/editorial` (plus an
     * optional query): the landing of an account holding an editorial role
     * (U22 Rule 3, scenario 5), which the inherited `url()` would otherwise
     * misreport as the author list's.
     */
    url(query = '') {
        return this.contextUrl(this.contextPath, `/dashboard/editorial${query}`);
    }

    /**
     * The landing an editorial account gets from the context's login or the
     * retired list address (U22 Rule 3, fn-s5): the "Assigned to me" view
     * at this address, with the "Editor Dashboard" group in the sidebar.
     * Pass a count to pin the heading's total.
     */
    async expectLanded(count = null) {
        await expect(this.page).toHaveURL(/\/dashboard\/editorial/, {timeout: 30_000});
        await this.expectViewHeading('Assigned to me', count);
        await expect(this.menuGroupLink()).toBeVisible({timeout: 30_000});
    }

    /** Open the dashboard directly on a view by its address (Rule 4). */
    async gotoView(viewId) {
        await this.goto(`?currentViewId=${viewId}`);
    }

    /** The content area (everything that is not the backend sidebar). */
    contentArea() {
        return this.page.locator('#app-main');
    }

    /** The "Editor Dashboard" sidebar menu group entry. */
    menuGroupLink() {
        return this.sideNav()
            .locator('a')
            .filter({has: this.page.getByText('Editor Dashboard', {exact: true})});
    }

    /**
     * The entries of the "Editor Dashboard" group in their order: one per
     * view, its badge's number before its name, then "Start A New
     * Submission" (U23 Rule 1).
     */
    menuGroupEntries() {
        return this.sideNav().getByRole('region', {name: 'Editor Dashboard', exact: true}).locator('a');
    }

    /**
     * A view entry in the editorial sidebar group. Scoped by the entry's
     * dashboard/editorial href so an Author-holding account's identically
     * named "My Submissions as Author" entries never match.
     */
    viewLink(name) {
        return this.sideNav()
            .locator('a[href*="dashboard/editorial"]')
            .filter({has: this.page.getByText(name, {exact: true})});
    }

    /**
     * A view entry's count badge (the `<Badge>` beside the label). Its
     * classes carry the color variant: `bg-attention` on the entries the
     * sidebar flags for attention ("Reviews overdue", whatever it counts),
     * `bg-secondary` with `text-primary` on the plain ones (U23 Rule 1).
     */
    viewBadge(name) {
        return this.viewLink(name)
            .locator('span')
            .filter({hasText: /^\s*\d+\s*$/})
            .first();
    }

    /** The number a view entry's badge reads right now (U23 Rule 5: the
     * heading's total is expected to match it). */
    async readViewCount(name) {
        const text = await this.viewBadge(name).innerText();
        return Number(text.trim());
    }

    /**
     * Every search box of the page. The one above the list is the only one:
     * the sidebar has none (U23 Rule 7), so `toHaveCount(1)` here beside
     * `searchBox()` visible is that absence with its control.
     */
    allSearchBoxes() {
        return this.page.getByRole('searchbox');
    }

    /**
     * Arm a wait for the list's answer to exactly this phrase (`''` for the
     * list without one): the box searches 250 ms after the last key, so an
     * answer for a phrase half typed is not it.
     */
    searchAnswer(phrase) {
        return this.page.waitForResponse(
            (r) =>
                r.request().method() === 'GET' &&
                /\/_submissions(\/assigned|\/reviews)?\?/.test(r.url()) &&
                (new URL(r.url()).searchParams.get('searchPhrase') || '') === phrase,
            {timeout: 30_000}
        );
    }

    /**
     * Type a phrase in place of what the box holds, key by key and with no
     * Enter, and return once the list has answered to it (U23 Rule 6). Read
     * the heading's count next: the rows are drawn after the answer.
     */
    async typeSearch(phrase) {
        const box = this.searchBox();
        await expect(box).toBeVisible({timeout: 30_000});
        const answered = this.searchAnswer(phrase);
        await box.click();
        await box.press('ControlOrMeta+a');
        await box.pressSequentially(phrase, {delay: 25});
        expect((await answered).ok()).toBe(true);
        await expect(box).toHaveValue(phrase);
    }

    /** Type on after what the box holds, up to the whole phrase (U23 Rule 6). */
    async typeMoreSearch(phrase) {
        const box = this.searchBox();
        const held = await box.inputValue();
        expect(phrase.startsWith(held)).toBe(true);
        const answered = this.searchAnswer(phrase);
        await box.click();
        await box.press('End');
        await box.pressSequentially(phrase.slice(held.length), {delay: 25});
        expect((await answered).ok()).toBe(true);
        await expect(box).toHaveValue(phrase);
    }

    /** The X in the search box ("Clear search phrase" to a screen reader). */
    clearSearchButton() {
        return this.contentArea().getByRole('button', {name: 'Clear search phrase', exact: true});
    }

    /** Press the X in the search box: the box empties and the list answers without a phrase. */
    async clearSearch() {
        const answered = this.searchAnswer('');
        await this.clearSearchButton().click();
        expect((await answered).ok()).toBe(true);
        await expect(this.searchBox()).toHaveValue('');
    }

    /** Every chip above the table: one per applied filter value, none for a search phrase (U23 Rules 6, 8a). */
    chips() {
        return this.contentArea().locator('div.bg-selection-light');
    }

    /** A filter chip above the table, matched by its "{field}: {value}" text. */
    filterChip(text) {
        return this.page.locator('div.bg-selection-light').filter({hasText: text});
    }

    /**
     * A filter chip's remove button — its accessible name is
     * "Clear filter: {field}: {value}", so the name doubles as the chip
     * presence assertion.
     */
    filterChipButton(text) {
        return this.page.getByRole('button', {
            name: new RegExp(`^Clear filter: ${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
        });
    }

    /** The chips row's "Clear Filters" button (exists while filters are
     * active). Scoped to the content area: the open Filters panel has a
     * button of the same name. */
    clearFiltersButton() {
        return this.contentArea().getByRole('button', {name: 'Clear Filters', exact: true});
    }

    /**
     * Set the "Days since last activity" slider (PrimeVue slider — keyboard
     * driven, one day per arrow key; Home first, so an applied value is no
     * start).
     */
    async setDaysSinceLastActivity(days) {
        // Keyboard-driven (a track click would jump to the pointer position).
        const slider = this.filtersModal().getByRole('slider');
        await slider.focus();
        await slider.press('Home');
        for (let i = 0; i < days; i++) {
            await slider.press('ArrowRight');
        }
        await expect(slider).toHaveAttribute('aria-valuenow', String(days));
    }

    /** The "Days since last activity" slider's handle in the open Filters panel. */
    daysSlider() {
        return this.filtersModal().getByRole('slider', {name: 'Days since last activity', exact: true});
    }

    /**
     * The box beside the "Days since last activity" slider. It is no input:
     * it only shows the slider's value (U23 Fields table, fn-v7).
     */
    daysBox() {
        return this.filtersModal().locator('div:has(> div [role="slider"]) > div.border-form-fields');
    }

    /** The open Filters panel's days field reads this value, box and slider alike. */
    async expectDays(value) {
        await expect(this.daysSlider()).toHaveAttribute('aria-valuenow', String(value));
        await expect(this.daysBox()).toHaveText(new RegExp(`^\\s*${value}\\s*$`));
    }

    /** Apply the open Filters panel and wait for it to close. */
    async applyFilters() {
        await this.filtersModal()
            .getByRole('button', {name: 'Apply Filters', exact: true})
            .click();
        await expect(this.filtersModal()).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * A column header by its label ('ID', 'Submissions', 'Stage', 'Days',
     * 'Editorial Activity', 'Actions'). The sortable ones carry a
     * screen-reader "Sort" after the label and CSS upper-cases every
     * header, so the match is a case-insensitive word-anchored prefix.
     */
    columnHeader(name) {
        return this.page.getByRole('columnheader', {
            name: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i'),
        });
    }

    /** The small colored dot beside the Stage cell's text (`bg-stage-*`). */
    stageDot(row) {
        return row.locator('[class*="bg-stage-"]');
    }

    /**
     * A suggest-list field of the open Filters panel by its label
     * ("Assigned To Editor"; "Assigned to Moderator" on a preprint server —
     * the suite passes its app's label). Its options render only after a
     * name is typed; read them with `suggestOptions()`.
     */
    filterSuggestField(label) {
        return this.filtersModal().getByRole('combobox', {name: label});
    }

    /** The options a suggest-list field currently offers. */
    suggestOptions() {
        return this.page.locator('.autosuggest__results-item:visible');
    }

    /** Pick a suggest-list option by its text ("Sela Sectioneditor"); the
     * field then holds the pick and the list closes. */
    async pickSuggestOption(text) {
        const option = this.suggestOptions().filter({hasText: text});
        await expect(option).toBeVisible({timeout: 30_000});
        await option.click();
        await expect(this.suggestOptions()).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * A checkbox option of the open Filters panel by its label: the
     * "Section" field's sections on a journal or preprint server (a press has
     * no such field) and "Categories" up to seven (U23 Fields table).
     */
    filterCheckbox(label) {
        return this.filtersModal().getByRole('checkbox', {name: label, exact: true});
    }

    /**
     * Type into a suggest-list field of the open Filters panel in place of
     * what is typed there, key by key, and return the items the field's list
     * answered with for the whole text. The list also answers to the text
     * half typed, so `suggestOptions()` read before that answer can hold
     * other suggestions. ("Assigned To Editor" and "Issues"; the long
     * "Categories" list asks the server nothing.)
     */
    async typeInSuggestField(label, text) {
        const field = this.filterSuggestField(label);
        const answered = this.page.waitForResponse(
            (r) =>
                r.request().method() === 'GET' &&
                /\/(users|issues)[/?]/.test(r.url()) &&
                new URL(r.url()).searchParams.get('searchPhrase') === text,
            {timeout: 30_000}
        );
        await field.click();
        await field.press('ControlOrMeta+a');
        await field.pressSequentially(text, {delay: 25});
        const answer = await answered;
        expect(answer.ok()).toBe(true);
        await expect(field).toHaveValue(text);
        return (await answer.json()).items;
    }

    /** A suggest-list field's chosen value inside the open Filters panel,
     * by its "Remove {name}" button. */
    filterChoice(name) {
        return this.filtersModal().getByRole('button', {
            name: new RegExp(`^Remove ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`),
        });
    }

    /** The empty list's single "No Items" row (U23 Rule 5). Read beside
     * `dataRows()` for "a single row". */
    noItemsRow() {
        return this.dataRows().filter({hasText: 'No Items'});
    }

    /**
     * Every button of a row's Editorial Activity cell: its action
     * ("Assign Editor", "Assign Reviewers", "Complete submission") and its
     * per-reviewer indicators. Count 0 is a cell offering neither (U23 Rule
     * 9f's sentence). Read with every popover of the row closed: an open
     * one renders its own buttons inside the cell.
     */
    activityCellButtons(row) {
        return this.activityCell(row).getByRole('button');
    }

    /** A reviewer indicator's day count, the number inside a countdown ring
     * (U23 Rule 10); an outcome icon has none. */
    indicatorRingDays(indicator) {
        return indicator.locator('span[aria-hidden="true"]');
    }

    /** A reviewer indicator's outcome icon (submitted, confirmed, declined,
     * cancelled; U23 Rule 10); a countdown ring has none. */
    indicatorIcon(indicator) {
        return indicator.locator('span.absolute:has(svg)');
    }

    /** The attention color a countdown ring takes when overdue (a request's
     * ring `stroke-attention`, a review's `fill-attention`; U23 Rule 10).
     * Count 0 on a ring still in time. */
    indicatorOverdueColor(indicator) {
        return indicator.locator('[class*="stroke-attention"], [class*="fill-attention"]');
    }

    /** An overdue request's ring, drawn in the attention color (U23 Rule 10). */
    indicatorOverdueRing(indicator) {
        return indicator.locator('[class*="stroke-attention"]');
    }

    /** An overdue review's disc, filled with the attention color, its days
     * inside, and no ring drawn in that color (U23 Rule 10). */
    indicatorOverdueDisc(indicator) {
        return indicator.locator('[class*="fill-attention"]');
    }

    /** The selection mode's "Cancel" above the list (U23 Rule 12), read by
     * name inside the content area: count 0 once selection mode has ended. */
    selectionCancelButton() {
        return this.contentArea().getByRole('button', {name: 'Cancel', exact: true});
    }

    /** The "Showing {first} to {last} of {total}" line under the list (U23 Rule 5). */
    showingLine() {
        return this.contentArea().getByText(/^\s*Showing \d+ to \d+ of \d+\s*$/);
    }

    /** The rows' "Days" cells: the fourth column, the title's row header counted (U23 Rule 5). */
    daysCells() {
        return this.dataRows().locator(':scope > :nth-child(4)');
    }

    /** The pager's button for page `n` (accessible name "Go to Page n"). */
    pagerPageButton(n) {
        return this.pager().getByRole('button', {name: new RegExp(`Page ${n}$`)});
    }

    /**
     * Open the "More Actions" menu and return its "Delete Incomplete
     * Submissions" entry, which is grayed (`aria-disabled`) while the
     * current page of the list has no incomplete row (U23 Rule 12). Close
     * the menu again with `closeMoreActions()`.
     */
    async openMoreActions() {
        await this.moreActionsButton().click();
        const item = this.bulkDeleteMenuItem();
        await expect(item).toBeVisible({timeout: 30_000});
        return item;
    }

    /** Close an open "More Actions" menu without choosing an entry: a second
     * press on the button toggles the menu shut (Escape leaves a menu whose
     * only entry is grayed open, since nothing in it can take focus). */
    async closeMoreActions() {
        await this.moreActionsButton().click();
        await expect(this.bulkDeleteMenuItem()).toBeHidden({timeout: 30_000});
    }

    /** All data rows of the submissions table (header row excluded). */
    dataRows() {
        return this.page.locator('table tbody tr');
    }

    /** The topmost submission row of the table (order assertions). */
    firstDataRow() {
        return this.dataRows().first();
    }

    /** The pager under the table (nav "View additional pages"). */
    pager() {
        return this.page.getByRole('navigation', {name: 'View additional pages'});
    }

    /** A row's "Assign Editor" activity-cell button (U23 Rule 9d). */
    assignEditorButton(row) {
        return row.getByRole('button', {name: 'Assign Editor', exact: true});
    }

    /** A row's "Assign Reviewers" activity-cell button (U23 Rule 9e). */
    assignReviewersButton(row) {
        return row.getByRole('button', {name: 'Assign Reviewers', exact: true});
    }

    /**
     * A row's per-reviewer activity indicators (U23 Rule 10). The indicator
     * button's accessible name carries the status headline ("Awaiting
     * Response from the reviewer", "Review completed on {date}", …).
     */
    activityIndicator(row, statusPattern) {
        return row.getByRole('button', {name: statusPattern});
    }

    /**
     * Open the popover of the row's indicator that belongs to a named
     * reviewer and return it. The indicator's accessible name carries only
     * the status headline; the reviewer's name is rendered inside the
     * popover, and a submission's review assignments arrive unordered
     * (Postgres, no ORDER BY), so a positional pick among same-status
     * indicators opens either reviewer. This waits for the row's expected
     * number of `statusPattern` indicators (`count`, when given), then
     * opens each in turn until the popover names `reviewerName`, closing
     * the others.
     */
    async openActivityPopoverFor(row, statusPattern, reviewerName, {count = null} = {}) {
        const indicators = this.activityIndicator(row, statusPattern);
        if (count !== null) {
            await expect(indicators).toHaveCount(count, {timeout: 30_000});
        }
        const total = await indicators.count();
        const panel = this.activityPopover(row);
        for (let i = 0; i < total; i++) {
            await indicators.nth(i).click();
            await expect(panel).toBeVisible({timeout: 30_000});
            if ((await panel.innerText()).includes(reviewerName)) {
                return panel;
            }
            await this.closeActivityPopover(row);
        }
        throw new Error(
            `No ${statusPattern} indicator of the row names "${reviewerName}" (${total} checked)`
        );
    }

    /**
     * A row's open indicator popover. The review type inside it opens a
     * small box of its own (`reviewTypeBox`), so this is the outer one.
     */
    activityPopover(row) {
        return super.activityPopover(row).first();
    }

    /**
     * The review type in an open popover: a pair of icons that is a button,
     * whose name ("Anonymous Reviewer/Anonymous Author") only a screen
     * reader hears until it is pressed (U23 Rule 10).
     */
    reviewTypeButton(popover) {
        return popover.getByRole('button').first();
    }

    /** The small box the review type's icons open, holding its name. */
    reviewTypeBox(popover) {
        return popover.locator('[id^="headlessui-popover-panel"]');
    }

    /**
     * An open popover's action buttons, the review type's icons left out
     * (they are its first button): assert the whole list to read "with X, Y
     * and Z" and "its only action".
     */
    async expectPopoverActions(popover, names) {
        await expect(popover.getByRole('button')).toHaveText([
            /\S/,
            ...names.map((name) => new RegExp(`^\\s*${name}\\s*$`)),
        ]);
    }

    /** A row's Editorial Activity cell (fifth column, U23 Rule 9); empty
     * once a Submission-stage row has its editor (Rule 9i). The ID column
     * is the row's header (`th`) and the editorial list has a "Days"
     * column, so among the row's `cell`s it is the fourth (the fifth is
     * "Actions", whose text reads "View"). */
    activityCell(row) {
        return row.getByRole('cell').nth(3);
    }

    /**
     * Open a view by its address, search it for a single-token phrase (a
     * seed tag) and return the row whose text holds `rowText`, read after
     * the list's own filtered answer (`…/_submissions[/assigned]?…
     * searchPhrase={phrase}`), so an absence read in its cells is settled.
     */
    async rowInView(viewId, phrase, rowText = phrase) {
        await this.gotoView(viewId);
        await this.typeSearch(phrase);
        const row = this.row(rowText);
        await expect(row).toBeVisible({timeout: 30_000});
        return row;
    }

    /** The "Review Details: {title}" window a popover's "View details"
     * opens — the same window the workflow's Reviewers panel opens (U23
     * Rule 10). Close it with its own "Close" button. */
    reviewDetailsDialog() {
        return this.page.getByRole('dialog', {name: /^Review Details:/});
    }

    /**
     * The list's heading while a panel or a side window is open over it: the
     * window's own title then answers the page's heading role.
     */
    headingBehindPanel() {
        return this.page.locator('#app-main h1');
    }

    /** `expectViewHeading` for the list behind an open panel or side window. */
    async expectHeadingBehindPanel(name, count) {
        const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        await expect(this.headingBehindPanel()).toHaveText(
            new RegExp(`^\\s*${escaped} \\(${count}\\)\\s*$`),
            {timeout: 30_000}
        );
    }

    /**
     * Leave a recorded decision's page through "View Submission Summary" in
     * the window that closes it: the dashboard loads anew with the
     * submission's panel open over the list (U23 Rule 13). Read the list
     * behind it with `expectHeadingBehindPanel` and `expectViewCount`.
     */
    async viewSubmissionSummary() {
        const link = this.page.getByRole('link', {name: 'View Submission Summary', exact: true});
        await expect(link).toBeVisible({timeout: 60_000});
        await link.click();
        await expect(this.page).toHaveURL(/\/dashboard\/editorial\?.*workflowSubmissionId=\d+/, {timeout: 30_000});
        await this.expectWorkflowOpen();
    }

    /** Arm a wait for the list's next reload (its submissions fetch — the
     * "Assigned to me" view fetches `_submissions/assigned`, the review
     * views `_submissions/reviews`, the others `_submissions`); call before
     * the action that should reload the list and await the promise after it. */
    listReload() {
        return this.page.waitForResponse(
            (r) => r.request().method() === 'GET' && /\/_submissions(\/assigned|\/reviews)?\?/.test(r.url()),
            {timeout: 30_000}
        );
    }
};
