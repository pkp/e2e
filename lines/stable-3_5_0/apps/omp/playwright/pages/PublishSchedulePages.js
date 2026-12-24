// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/pages/PublishSchedulePages.js
 *
 * OMP page objects of the Publish, schedule & versions feature
 * (spec: lines/stable-3_5_0/docs/specs/U49-publish-schedule-and-versions.md).
 *
 * - `PublishScreen` extends the shared `WorkflowPage` (the frame: opening,
 *   the side menu, "Status:", "Version:", "All Versions", the publishing
 *   controls) with what a press's publishing adds: the confirmation window
 *   "Schedule For Publication", the "Unpublish"/"Unschedule" and "Create New
 *   Version" dialogs read before they are answered, the "Catalog Entry"
 *   page's boxes and refusals, and the Production stage's "Production Ready
 *   Files" list.
 * - `ReaderBook`: the book's public page, its date line, its "Versions" list
 *   and the notice over an older version.
 *
 * DOM facts the locators rely on (this version, driven 2026-12-23/24):
 * - the confirmation window's `textContent` carries stray hidden text between
 *   the ORCID list and the text under it, so it is read as `innerText`;
 * - publishing changes the page without a reload, but the open page's boxes
 *   keep what they held: leave the page and come back before reading a date
 *   the publish stamped (`reopenPage`);
 * - a refused save greys "Save" out until a box is changed;
 * - a press's public page prints its dates in words ("March 15, 2025") in the
 *   date line, and as "2025-03-15" in the "Versions" list and the notice.
 */
const path = require('path');
const {expect} = require('@playwright/test');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {legacyTabLoaded} = require('../../../../shared/playwright/support/legacy.js');

const CONFIRMATION_WINDOW = 'Schedule For Publication';
/** The confirming window's whole text on a press (Rule 4). */
const ALL_MET =
    'All publication requirements have been met. Are you sure you want to make this catalog entry public?';
const REQUIREMENTS_HEAD = 'The following requirements must be met before this can be published.';
const WARNING_HEAD = 'The following issues were found, but will not prevent publishing';

/** The dialogs that take a version back: the action is the title and the confirm button's label too (Rule 9). */
const TAKE_BACK_QUESTION = {
    Unpublish: "Are you sure you don't want this to be published?",
    Unschedule: "Are you sure you don't want this scheduled for publication?",
};

/** The press's page that says when and where a version appears (Fields). */
const ENTRY_PAGE = 'Catalog Entry';

/** The version's own write (a publication page's "Save"). */
function isVersionWrite(response) {
    return (
        response.request().method() !== 'GET' &&
        /\/submissions\/\d+\/publications\/\d+$/.test(new URL(response.url()).pathname)
    );
}

function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

exports.ENTRY_PAGE = ENTRY_PAGE;

exports.PublishScreen = class PublishScreen extends WorkflowPage {
    /** Leave the open publication page and come back, so that its boxes hold what is stored now. */
    async reopenPage(label) {
        await this.selectPage(label === 'Title & Abstract' ? ENTRY_PAGE : 'Title & Abstract');
        await this.selectPage(label);
    }

    // ---------------------------------------------------------------------
    // The confirmation window (Rules 4, 6, 7)
    // ---------------------------------------------------------------------

    /** Press "Publish": a press opens the confirmation window directly, whatever its title says (Rule 2). */
    async pressPublish() {
        await this.publishingControl('Publish').click();
        await expect(this.publishWindow()).toHaveAccessibleName(CONFIRMATION_WINDOW, {timeout: 30_000});
        await expect(this.confirmationBody()).toBeVisible({timeout: 30_000});
    }

    confirmationBody() {
        return this.publishWindow().locator('.pkpWorkflow__publishModal');
    }

    confirmButton() {
        return this.confirmationBody().getByRole('button', {name: 'Publish', exact: true});
    }

    /** The window's visible text holds the parts, in this order and with nothing between them. */
    async expectWindowReads(...parts) {
        await expect(this.confirmationBody()).toHaveText(new RegExp(parts.map(escapeRegExp).join('\\s*')), {
            timeout: 30_000,
            useInnerText: true,
        });
    }

    /**
     * The window lets the publishing through: the all-met text, its "Publish",
     * no requirement, and above the text exactly these warnings (none by
     * default: no warning heading, no line). Leaves the window open.
     */
    async expectConfirmation({warnings = []} = {}) {
        await this.expectWindowReads(...(warnings.length ? [WARNING_HEAD, ...warnings] : []), ALL_MET);
        await expect(this.confirmButton()).toBeVisible();
        await expect(this.confirmationBody().getByText(REQUIREMENTS_HEAD)).toHaveCount(0);
        await expect(this.confirmationBody().getByText(WARNING_HEAD)).toHaveCount(warnings.length ? 1 : 0);
        await expect(this.confirmationBody().locator('li')).toHaveText(warnings);
    }

    /**
     * The window refuses: exactly these requirements under their heading, the
     * warnings (if any) above it, and no confirm button. Leaves the window
     * open.
     */
    async expectRefusal(requirements, {warnings = []} = {}) {
        await this.expectWindowReads(
            ...(warnings.length ? [WARNING_HEAD, ...warnings] : []),
            REQUIREMENTS_HEAD,
            ...requirements
        );
        await this.expectPublishRefused([...warnings, ...requirements]);
        await expect(this.confirmationBody().getByText(ALL_MET)).toHaveCount(0);
    }

    /** Press the window's "Publish": the call answers and the window goes. */
    async confirmPublishing() {
        const answered = this.page.waitForResponse(
            (r) => /\/publications\/\d+\/publish$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        await this.confirmButton().click();
        expect((await answered).ok(), 'the publish call').toBe(true);
        await expect(this.publishWindow()).toHaveCount(0, {timeout: 30_000});
    }

    /** "Publish", the confirming window read, its "Publish"; the head then reads `state`. */
    async publish(state = 'Published') {
        await this.pressPublish();
        await this.expectConfirmation();
        await this.confirmPublishing();
        await this.expectPublicationStatus(state);
    }

    // ---------------------------------------------------------------------
    // "Unpublish" and "Unschedule" (Rule 9)
    // ---------------------------------------------------------------------

    /**
     * Press "Unpublish" or "Unschedule", read its red dialog (the question;
     * the action's own name beside "Cancel" as the only buttons, the action's
     * in red) and confirm it: the call answers and the dialog goes.
     */
    async takeBack(label) {
        await this.publishingControl(label).click();
        const dialog = this.page.getByRole('dialog', {name: label, exact: true});
        await expect(dialog.getByText(TAKE_BACK_QUESTION[label], {exact: true})).toBeVisible({timeout: 30_000});
        await expect(dialog.getByRole('button')).toHaveText([label, 'Cancel']);
        const confirm = dialog.getByRole('button', {name: label, exact: true});
        await expect(confirm).toHaveCSS('color', 'rgb(208, 10, 108)');
        const answered = this.page.waitForResponse(
            (r) => /\/publications\/\d+\/unpublish$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        await confirm.click();
        expect((await answered).ok(), `the "${label}" call`).toBe(true);
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
    }

    // ---------------------------------------------------------------------
    // "Create New Version" and "Preview" (Rule 11; Actors row 4)
    // ---------------------------------------------------------------------

    /**
     * Press "Create New Version" and read its dialog: the question, "Yes" and
     * "No", and nothing to fill in or choose from (Rule 11c).
     */
    async openVersionDialog() {
        await this.publishingControl('Create New Version').click();
        const dialog = this.confirmDialog('createNewVersion');
        await expect(dialog).toBeVisible({timeout: 30_000});
        await expect(dialog.getByRole('button')).toHaveText(['Yes', 'No']);
        await expect(dialog.locator('input, select, textarea, [contenteditable="true"], iframe')).toHaveCount(0);
        return dialog;
    }

    /** Answer the open version dialog "No": it goes. */
    async declineVersionDialog(dialog) {
        await dialog.getByRole('button', {name: 'No', exact: true}).click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
    }

    /** "Create New Version", "Yes": the panel shows the new version, numbered `number`, on "Title & Abstract". */
    async addVersion(number) {
        await this.createNewVersion();
        await this.expectPageHeading('Title & Abstract');
        await this.expectVersion(number);
        await this.expectVersionLoaded();
        await this.expectPublicationStatus('Unpublished');
    }

    /**
     * Press "Preview" among the publishing controls: the tab goes to the
     * version's own address (`…/catalog/book/{id}/version/{version's id}`).
     *
     * @returns {Promise<string>} the address's path
     */
    async pressPreview() {
        await this.publishingControl('Preview').click();
        await this.page.waitForURL(/\/catalog\/book\/\d+\/version\/\d+$/, {timeout: 30_000});
        return new URL(this.page.url()).pathname;
    }

    // ---------------------------------------------------------------------
    // The "Catalog Entry" page (Fields)
    // ---------------------------------------------------------------------

    /** Open "Catalog Entry" and wait for its boxes. */
    async openEntryPage() {
        await this.selectPage(ENTRY_PAGE);
        await expect(this.entryBox('datePublished')).toBeVisible({timeout: 30_000});
    }

    /** A box of the page by its name: `datePublished`, `urlPath`, `seriesPosition`. */
    entryBox(name) {
        return this.primaryColumn().locator(`input[name="${name}"]`);
    }

    /** The page's box labels are exactly these, top to bottom. */
    async expectEntryLabels(labels) {
        await expect(this.primaryColumn().locator('.pkpFormFieldLabel')).toHaveText(labels, {timeout: 30_000});
    }

    /** The "Save" of the publication page being shown. */
    pageSave() {
        return this.primaryColumn().getByRole('button', {name: 'Save', exact: true});
    }

    /** The mark under a box of the page. */
    entryFieldError(name) {
        return this.primaryColumn()
            .locator('.pkpFormField')
            .filter({has: this.page.locator(`input[name="${name}"]`)})
            .locator('.pkpFieldError');
    }

    /** What the page says at its foot after a refused save ("Please correct one error."). */
    errorSummary() {
        return this.primaryColumn().getByText(/Please correct (one|\d+) errors?\./);
    }

    /** Type into a box of the page and press "Save": the version's write answers `status`. */
    async pressEntrySave(name, value, status) {
        await this.entryBox(name).fill(value);
        await expect(this.entryFieldError(name)).toHaveCount(0, {timeout: 30_000});
        await expect(this.pageSave()).toBeEnabled({timeout: 30_000});
        const written = this.page.waitForResponse(isVersionWrite, {timeout: 30_000});
        await this.pageSave().click();
        expect((await written).status(), `the save of "${value}"`).toBe(status);
    }

    /** Type into a box and save: the save goes through, nothing is marked, the box keeps the value. */
    async saveEntry(name, value) {
        await this.pressEntrySave(name, value, 200);
        await expect(this.primaryColumn().getByRole('status').filter({hasText: 'Saved'})).toBeVisible({timeout: 30_000});
        await expect(this.errorSummary()).toHaveCount(0);
        await expect(this.entryBox(name)).toHaveValue(value);
    }

    /** Type into a box and save: refused, with `message` under that box and "Save" greyed out. */
    async saveEntryRefused(name, value, message) {
        await this.pressEntrySave(name, value, 400);
        await expect(this.entryFieldError(name)).toHaveText(message, {timeout: 30_000});
        await expect(this.pageSave()).toBeDisabled();
    }

    // ---------------------------------------------------------------------
    // The Production stage (Rules 11, 17)
    // ---------------------------------------------------------------------

    /** The banner of a book in Production that was never published (Rule 17). */
    awaitingApproval() {
        return this.primaryColumn().getByRole('heading', {name: 'Awaiting approval.', exact: true});
    }

    /** The catalog notice, by its heading (its wording is Catalog management's). */
    catalogNotice() {
        return this.primaryColumn().getByRole('heading', {name: 'Catalog Management', exact: true});
    }

    /** A file's row in "Production Ready Files", by its name. */
    productionReadyFileRow(name) {
        return this.panel('Production Ready Files').getByRole('row').filter({hasText: name});
    }

    /**
     * Upload a file with the list's own "Upload" (the legacy "Upload a
     * Production Ready File" wizard) and wait for its row.
     */
    async uploadProductionReadyFile(file) {
        await this.primaryColumn().getByRole('button', {name: 'Upload', exact: true}).click();
        const wizard = this.page.getByRole('dialog', {name: 'Upload a Production Ready File'});
        const genre = wizard.locator('select[id^="genreId"]');
        await expect(genre).toBeVisible({timeout: 30_000});
        await genre.selectOption({label: 'Book Manuscript'});
        await wizard.locator('input[type="file"]').last().setInputFiles(file);
        await expect(wizard.getByRole('button', {name: /Change File/})).toBeVisible({timeout: 30_000});
        await wizard.getByRole('button', {name: 'Continue', exact: true}).click();
        // A step's panel pushes the footer button down when it lands (legacyTabLoaded).
        await legacyTabLoaded(wizard, '2. Review Details');
        await wizard.getByRole('button', {name: 'Continue', exact: true}).click();
        await legacyTabLoaded(wizard, '3. Confirm');
        await wizard.getByRole('button', {name: 'Complete', exact: true}).click();
        await expect(wizard).toHaveCount(0, {timeout: 30_000});
        await expect(this.productionReadyFileRow(path.basename(file))).toBeVisible({timeout: 30_000});
    }

    /** A file row's "More Actions" offers exactly these, in order; the menu is closed again by its own button. */
    async expectProductionReadyFileMenu(name, labels) {
        const button = this.productionReadyFileRow(name).getByRole('button', {name: /More Actions/});
        await button.click();
        await expect(this.page.getByRole('menuitem')).toHaveText(labels, {timeout: 30_000});
        await button.click();
        await expect(this.page.getByRole('menuitem')).toHaveCount(0, {timeout: 30_000});
    }
};

/** A book's public page under the default theme (Rules 8, 9a, 11, 11a, 13). */
exports.ReaderBook = class ReaderBook extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath with a language segment where the press has several languages ("publicknowledge/en")
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
    }

    /** The book's address; `version` is what stands after "/version/". */
    url(submissionId, version = null) {
        const tail = version === null ? '' : `/version/${version}`;
        return this.contextUrl(this.contextPath, `/catalog/book/${submissionId}${tail}`);
    }

    /** Open an address that shows a book: 200 and exactly this title. */
    async expectLive(url, title) {
        const response = await this.page.goto(url);
        expect(response?.status(), url).toBe(200);
        await expect(this.title()).toHaveText(title);
    }

    /** Open an address that shows nothing: the plain "404 Not Found" page. */
    async expectNotFound(url) {
        const response = await this.page.goto(url);
        expect(response?.status(), url).toBe(404);
        await expect(this.page.locator('body')).toHaveText(/^\s*404 Not Found\s*$/);
    }

    title() {
        return this.page.locator('h1.title');
    }

    /** The date line under "Published". */
    dateLine() {
        return this.page.locator('.item.date_published .sub_item:not(.versions) .value');
    }

    /** The "Versions" list's entries, newest first. */
    versionLines() {
        return this.page.locator('.item.date_published .versions li');
    }

    /** The page has a date line (the control) and no "Versions" list. */
    async expectNoVersionsList() {
        await expect(this.dateLine()).toBeVisible();
        await expect(this.page.locator('.versions')).toHaveCount(0);
    }

    /** The notice over an older version's page. */
    outdatedNotice() {
        return this.page.locator('.cmp_notification.notice');
    }
};

/** A stored date (YYYY-MM-DD) as the book page's date line prints it: "March 15, 2025". */
exports.dateInWords = function dateInWords(date) {
    return new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', {
        timeZone: 'UTC',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
    });
};
