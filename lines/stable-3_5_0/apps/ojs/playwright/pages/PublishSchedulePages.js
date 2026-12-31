// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/pages/PublishSchedulePages.js
 *
 * OJS page objects of the Publish, schedule & versions feature
 * (spec: lines/stable-3_5_0/docs/specs/U49-publish-schedule-and-versions.md).
 *
 * - `PublishScreen` extends the shared `WorkflowPage` (the frame: opening,
 *   the side menu, "Status:", "Version:", "All Versions", the publishing
 *   controls) with what a journal's publishing adds: the window "Select an
 *   issue to schedule for publication", the confirmation window "Schedule
 *   For Publication", the "Unpublish"/"Unschedule" and "Create New Version"
 *   dialogs read before they are answered, the "Issue" page with its
 *   sentence, button and boxes, and the Production stage's "Production Ready
 *   Files" list.
 * - `IssuesScreen`: the Issues page's two lists and their row actions, as far
 *   as publishing depends on them.
 * - `ReaderArticle`: the article's public page, its date line and its
 *   "Versions" list.
 *
 * DOM facts the locators rely on (this version, driven 2026-12-23/24):
 * - the issue window opens with nothing selected (`selectedIndex` -1); its
 *   two headings are ordinary options and carry the blank line's empty value,
 *   so the blank line is chosen by position;
 * - "Save" in the issue window writes the version; a refusal answers 400,
 *   leaves the window open and greys "Save" out until the select changes;
 * - a window or dialog that is closing still takes a press, so every close
 *   here waits until it is gone;
 * - the "Issue" page's sentence, link and button share one form field,
 *   `.pkpFormField--selectIssue`;
 * - the Issues page is legacy jQuery: a row's actions sit in the row below
 *   it, shown by the row's arrow.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {uploadViaWizard} = require('./ReviewStagePages.js');
const {waitForJQueryIdle, waitForLegacyFormSettled} = require('../support/legacy.js');

const ISSUE_WINDOW = 'Select an issue to schedule for publication';
const CONFIRMATION_WINDOW = 'Schedule For Publication';
const ALL_MET = 'All publication requirements have been met.';
const WARNING_HEADING = 'The following issues were found, but will not prevent publishing';
const REFUSAL_HEADING = 'The following requirements must be met before this can be published.';
const FORM_NOT_SAVED =
    'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.';

/** The dialogs that take a version back: the button's label is the title and the confirm button's label too (Rule 9). */
const TAKE_BACK_QUESTION = {
    Unpublish: "Are you sure you don't want this to be published?",
    Unschedule: "Are you sure you don't want this scheduled for publication?",
};

/** The version's own write (the issue window's "Save" and the "Issue" page's). */
function isVersionWrite(response) {
    return (
        response.request().method() !== 'GET' &&
        /\/submissions\/\d+\/publications\/\d+$/.test(new URL(response.url()).pathname)
    );
}

exports.PublishScreen = class PublishScreen extends WorkflowPage {
    // ---------------------------------------------------------------------
    // The window that asks for the issue (Rules 3, 3c, 3d; Fields)
    // ---------------------------------------------------------------------

    issueWindow() {
        return this.page.getByRole('dialog', {name: ISSUE_WINDOW, exact: true});
    }

    /** The window's one field, "Issue". */
    issueSelect() {
        return this.issueWindow().locator('select[name="issueId"]');
    }

    issueWindowSave() {
        return this.issueWindow().getByRole('button', {name: 'Save', exact: true});
    }

    async expectIssueWindow() {
        await expect(this.issueSelect()).toBeVisible({timeout: 30_000});
    }

    /** Press the publish button of a version without an issue: the issue window opens. */
    async pressPublishForIssue(label = 'Schedule For Publication') {
        await this.publishingControl(label).click();
        await this.expectIssueWindow();
    }

    /** The window's options, top to bottom, the blank line as ''. */
    async issueOptions() {
        const texts = await this.issueSelect().locator('option').allTextContents();
        return texts.map((t) => t.trim());
    }

    /** Pick an issue in the open window. */
    async pickIssue(label) {
        await this.issueSelect().selectOption({label});
        await expect(this.issueSelect().locator('option:checked')).toHaveText(label);
    }

    /** Pick the blank line, which shares its empty value with the two headings. */
    async pickNoIssue() {
        const index = (await this.issueOptions()).indexOf('');
        expect(index, 'the blank line is among the options').toBeGreaterThanOrEqual(0);
        await this.issueSelect().selectOption({index});
    }

    /** Press "Save" in the issue window: the version is written and the window closes. */
    async saveIssueWindow() {
        const written = this.page.waitForResponse(isVersionWrite, {timeout: 30_000});
        await this.issueWindowSave().click();
        expect((await written).ok(), 'the issue window\'s save').toBe(true);
        await expect(this.issueWindow()).toHaveCount(0, {timeout: 30_000});
    }

    /** Press "Save" in the untouched issue window: the server refuses it and the window stays. */
    async saveIssueWindowRefused() {
        const written = this.page.waitForResponse(isVersionWrite, {timeout: 30_000});
        await this.issueWindowSave().click();
        expect((await written).status(), 'the untouched "Save"').toBe(400);
        await this.expectIssueWindow();
    }

    /** The mark under the window's field. */
    issueWindowFieldError() {
        return this.issueWindow().locator('.pkpFormField .pkpFieldError');
    }

    /** Close the issue window with its "Close", choosing nothing (Rule 3d). */
    async closeIssueWindow() {
        await this.issueWindow().getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(this.issueWindow()).toHaveCount(0, {timeout: 30_000});
    }

    /** The publish button, the issue picked and saved: the confirmation window follows (Rule 3). */
    async pressPublishAndPickIssue(issue, label = 'Schedule For Publication') {
        await this.pressPublishForIssue(label);
        await this.pickIssue(issue);
        await this.saveIssueWindow();
        await expect(this.publishWindow()).toBeVisible({timeout: 30_000});
    }

    // ---------------------------------------------------------------------
    // The confirmation window (Rules 4, 5, 7)
    // ---------------------------------------------------------------------

    /** Press the publish button of a version with an issue: no issue is asked for (Rules 3a, 3b). */
    async pressPublishDirect(label = 'Schedule For Publication') {
        await this.publishingControl(label).click();
        await expect(this.publishWindow()).toBeVisible({timeout: 30_000});
        await expect(this.issueWindow()).toHaveCount(0);
    }

    /**
     * Close the confirmation window that followed an issue pick, ready for the
     * next press. The open workflow learns of the stored issue only from the
     * version it reads again as this window closes; a press before that answer
     * still asks for the issue (Rule 3a).
     */
    async closePublishWindowAfterPick() {
        const readAgain = this.page.waitForResponse(
            (r) =>
                r.request().method() === 'GET' &&
                /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        await this.closePublishWindow();
        const version = await (await readAgain).json();
        expect(version.issueId, 'the version read again carries the issue').toBeTruthy();
    }

    confirmationBody() {
        return this.publishWindow().locator('.pkpWorkflow__publishModal');
    }

    confirmationButton(label) {
        return this.confirmationBody().getByRole('button', {name: label, exact: true});
    }

    /**
     * The confirmation window lets the publishing through: its title, "All
     * publication requirements have been met.", the sentence that says what
     * will happen, the confirm button; and the warnings exactly as given
     * (none by default: no warning heading, no list line).
     */
    async expectConfirmation({sentence, button, warnings = []}) {
        await expect(this.publishWindow()).toHaveAccessibleName(CONFIRMATION_WINDOW, {timeout: 30_000});
        await expect(this.confirmationBody()).toContainText(ALL_MET);
        await expect(this.confirmationBody()).toContainText(sentence);
        await expect(this.confirmationButton(button)).toBeVisible();
        await expect(this.confirmationBody()).not.toContainText(REFUSAL_HEADING);
        await expect(this.confirmationBody().getByText(WARNING_HEADING)).toHaveCount(warnings.length ? 1 : 0);
        await expect(this.confirmationBody().locator('li')).toHaveText(warnings);
    }

    /**
     * The confirmation window refuses: the refusal heading over exactly these
     * sentences and no confirm button; "All publication requirements …" is
     * nowhere in it. Leaves the window open.
     */
    async expectRefusal(sentences) {
        await this.expectPublishRefused(sentences);
        await expect(this.publishWindow()).toHaveAccessibleName(CONFIRMATION_WINDOW);
        await expect(this.confirmationBody()).toContainText(REFUSAL_HEADING);
        await expect(this.confirmationBody()).not.toContainText(ALL_MET);
    }

    /** Press the confirm button ("Publish" or "Schedule For Publication"): the call answers and the window goes. */
    async confirmPublishing(button) {
        const answered = this.page.waitForResponse(
            (r) => /\/publications\/\d+\/publish$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        await this.confirmationButton(button).click();
        expect((await answered).ok(), 'the publish call').toBe(true);
        await expect(this.publishWindow()).toHaveCount(0, {timeout: 30_000});
    }

    // ---------------------------------------------------------------------
    // "Unpublish" and "Unschedule" (Rule 9)
    // ---------------------------------------------------------------------

    /**
     * Press "Unpublish" or "Unschedule" and read its red dialog: the
     * question, and the action's own name beside "Cancel" as the only
     * buttons, the action's in the warning style.
     */
    async openTakeBackDialog(label) {
        await this.publishingControl(label).click();
        const dialog = this.page.getByRole('dialog', {name: label, exact: true});
        await expect(dialog).toContainText(TAKE_BACK_QUESTION[label], {timeout: 30_000});
        await expect(dialog.getByRole('button')).toHaveText([label, 'Cancel']);
        await expect(dialog.getByRole('button', {name: label, exact: true})).toHaveClass(/text-negative/);
        return dialog;
    }

    /** Confirm the open dialog of `openTakeBackDialog()`: the call answers and the dialog goes. */
    async confirmTakeBack(dialog, label) {
        const answered = this.page.waitForResponse(
            (r) => /\/unpublish$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        await dialog.getByRole('button', {name: label, exact: true}).click();
        expect((await answered).ok(), `the ${label} call`).toBe(true);
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
    }

    // ---------------------------------------------------------------------
    // "Create New Version" (Rule 11)
    // ---------------------------------------------------------------------

    /**
     * Press "Create New Version" and read its dialog: the question, "Yes" and
     * "No", and nothing to fill in.
     */
    async openVersionDialog() {
        await this.publishingControl('Create New Version').click();
        const dialog = this.confirmDialog('createNewVersion');
        await expect(dialog).toBeVisible({timeout: 30_000});
        await expect(dialog.getByRole('button')).toHaveText(['Yes', 'No']);
        await expect(dialog.locator('input, select, textarea, [contenteditable="true"], iframe')).toHaveCount(0);
        return dialog;
    }

    /** Answer the open version dialog "No": it goes and nothing else happens. */
    async declineVersionDialog(dialog) {
        await dialog.getByRole('button', {name: 'No', exact: true}).click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * Press "Preview" among the publishing controls: the tab goes to the
     * version's own address (`…/article/view/{id}/version/{version's id}`),
     * which is returned.
     *
     * @returns {Promise<string>}
     */
    async pressPreview() {
        await this.publishingControl('Preview').click();
        await this.page.waitForURL(/\/article\/view\/\d+\/version\/\d+$/, {timeout: 30_000});
        return this.page.url();
    }

    // ---------------------------------------------------------------------
    // The "Issue" page (Rules 13, 14; Fields)
    // ---------------------------------------------------------------------

    async openIssuePage() {
        await this.selectPage('Issue');
        await expect(this.issueField()).toBeVisible({timeout: 30_000});
    }

    /** The form field that holds the sentence about the issue and its button. */
    issueField() {
        return this.primaryColumn().locator('.pkpFormField--selectIssue');
    }

    issueButton(label) {
        return this.issueField().getByRole('button', {name: label, exact: true});
    }

    /**
     * The page's sentence about the issue, and its button ("Assign to
     * Issue", "Change Issue", or none on a published version).
     */
    async expectIssueSentence(sentence, button = null) {
        await expect(this.issueField().locator('.pkpFormField__control')).toContainText(sentence, {timeout: 30_000});
        const buttons = this.issueField().locator('.pkpFormField--selectIssue__button');
        await expect(buttons).toHaveText(button ? [button] : []);
    }

    /** Press "Assign to Issue" or "Change Issue", pick an issue and save: the window closes. */
    async assignIssueOnPage(button, issue) {
        await this.issueButton(button).click();
        await this.expectIssueWindow();
        await this.pickIssue(issue);
        await this.saveIssueWindow();
    }

    /** A box of the page by its name: `pages`, `urlPath`, `datePublished`. */
    entryBox(name) {
        return this.primaryColumn().locator(`input[name="${name}"]`);
    }

    /** Every named control of the page's form, top to bottom. */
    async entryControlNames() {
        await expect(this.entryBox('datePublished')).toBeVisible({timeout: 30_000});
        return this.primaryColumn()
            .locator('input[name], select[name], textarea[name]')
            .evaluateAll((els) => els.map((e) => e.getAttribute('name')));
    }

    /** The "Save" of the publication page being shown. */
    pageSave() {
        return this.primaryColumn().getByRole('button', {name: 'Save', exact: true});
    }

    /** Type into a box of the "Issue" page and save: the save goes through and nothing is marked. */
    async saveEntry(name, value) {
        await this.entryBox(name).fill(value);
        await this.pressEntrySave(true);
        await expect(this.primaryColumn().locator('.pkpFieldError')).toHaveCount(0);
        await expect(this.entryBox(name)).toHaveValue(value);
    }

    /** Type into a box and save: refused, with `message` under that box and "Save" greyed out. */
    async saveEntryRefused(name, value, message) {
        await this.entryBox(name).fill(value);
        await this.pressEntrySave(false);
        await expect(this.entryFieldError(name)).toContainText(message, {timeout: 30_000});
        await expect(this.pageSave()).toBeDisabled();
    }

    /** Press the page's "Save" and wait for the version's write to be taken or refused. */
    async pressEntrySave(accepted) {
        await expect(this.pageSave()).toBeEnabled({timeout: 30_000});
        const written = this.page.waitForResponse(isVersionWrite, {timeout: 30_000});
        await this.pageSave().click();
        expect((await written).ok(), `the "Issue" page's save is ${accepted ? 'taken' : 'refused'}`).toBe(accepted);
    }

    /** The mark under a box of the page. */
    entryFieldError(name) {
        return this.primaryColumn()
            .locator('.pkpFormField')
            .filter({has: this.page.locator(`input[name="${name}"]`)})
            .locator('.pkpFieldError');
    }

    /** Where the page's passing notices show; empty while there is none. */
    notices() {
        return this.page.locator('.app__notifications');
    }

    /** The notice a refused save raises for one error (gone again after some seconds). */
    formNotSavedNotice() {
        return this.notices().getByText(FORM_NOT_SAVED);
    }

    // ---------------------------------------------------------------------
    // The Production stage's "Production Ready Files" (Rule 16)
    // ---------------------------------------------------------------------

    /** A file's row in the list, by its name. */
    productionReadyFileRow(name) {
        return this.panel('Production Ready Files').getByRole('row').filter({hasText: name});
    }

    /**
     * Upload a file with the list's own "Upload" (the legacy "Upload a
     * Production Ready File" wizard) and wait for its row.
     */
    async uploadProductionReadyFile(file, name) {
        await this.primaryColumn().getByRole('button', {name: 'Upload', exact: true}).click();
        await expect(this.page.getByRole('heading', {name: 'Upload a Production Ready File'})).toBeVisible({
            timeout: 30_000,
        });
        await uploadViaWizard(this.page, {genre: 'Article Text', file});
        await expect(this.productionReadyFileRow(name)).toBeVisible({timeout: 30_000});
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

/** Issues › "Future Issues" and "Back Issues", as far as publishing depends on them (Rule 5a). */
exports.IssuesScreen = class IssuesScreen extends BasePage {
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
    }

    /** Open one of the page's tabs and return its panel once its list has drawn. */
    async open(tab) {
        await this.page.goto(this.contextUrl(this.contextPath, '/manageIssues'));
        await this.page.getByRole('tab', {name: tab, exact: true}).click();
        const panel = this.page.getByRole('tabpanel', {name: tab});
        await expect(panel.locator('table tbody tr').first()).toBeVisible({timeout: 30_000});
        await waitForJQueryIdle(this.page);
        return panel;
    }

    /**
     * On a tab, open an issue's row and press one of its actions; answer the
     * window with "OK" and wait until the issue has left the tab's list.
     */
    async act(tab, issue, action) {
        const panel = await this.open(tab);
        const row = panel.locator('tr.gridRow').filter({hasText: issue});
        await row.locator('a.show_extras').click();
        await row
            .locator('xpath=following-sibling::tr[1]')
            .getByRole('link', {name: action, exact: true})
            .click();
        const ok = this.page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true});
        await expect(ok).toBeVisible({timeout: 30_000});
        await waitForJQueryIdle(this.page);
        const email = this.page.locator('input[name="sendIssueNotification"]');
        if (action === 'Publish Issue') {
            await expect(email).toBeVisible({timeout: 30_000});
            await email.uncheck();
        }
        await ok.click();
        await expect(ok).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(this.page);
        await expect(panel.locator('tr.gridRow').filter({hasText: issue})).toHaveCount(0, {timeout: 30_000});
    }

    /** "Future Issues": publish an issue, its email box unticked. */
    async publish(issue) {
        await this.act('Future Issues', issue, 'Publish Issue');
    }

    /** "Back Issues": unpublish an issue. */
    async unpublish(issue) {
        await this.act('Back Issues', issue, 'Unpublish Issue');
    }

    /**
     * "Back Issues" › an issue's title › "Issue Data": untick the box that
     * shows the "Year" and "Save"; the list then names the issue without it.
     */
    async hideYear(issue) {
        const panel = await this.open('Back Issues');
        await panel.getByRole('link', {name: issue, exact: true}).click();
        const window = this.page.getByRole('dialog', {name: /^Issue Management/});
        await window.getByRole('tab', {name: 'Issue Data', exact: true}).click();
        const form = window.locator('form#issueForm');
        const box = form.locator('input[name="showYear"]');
        await expect(box).toBeChecked({timeout: 30_000});
        await waitForLegacyFormSettled(this.page, window);
        await box.uncheck();
        const saved = this.page.waitForResponse(
            (r) => r.request().method() === 'POST' && /update-issue/.test(r.url()),
            {timeout: 30_000}
        );
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        expect((await saved).ok(), 'the "Issue Data" save').toBe(true);
        await waitForJQueryIdle(this.page);
        const list = await this.open('Back Issues');
        await expect(list.getByRole('link', {name: issue.replace(/ \(\d+\)$/, ''), exact: true})).toBeVisible({timeout: 30_000});
    }

    /**
     * "Back Issues" › the arrow on an issue's row › "Edit" › "Issue Data":
     * type a "URL Path" and "Save"; the window, opened again, holds it.
     */
    async setUrlPath(issue, urlPath) {
        const {window, box} = await this.openUrlPathBox(issue);
        await box.fill(urlPath);
        const saved = this.page.waitForResponse(
            (r) => r.request().method() === 'POST' && /update-issue/.test(r.url()),
            {timeout: 30_000}
        );
        await window.locator('form#issueForm').getByRole('button', {name: 'Save', exact: true}).click();
        expect((await saved).ok(), 'the "Issue Data" save').toBe(true);
        await waitForJQueryIdle(this.page);
        const again = await this.openUrlPathBox(issue);
        await expect(again.box).toHaveValue(urlPath, {timeout: 30_000});
    }

    /** "Back Issues" › an issue's "Edit" window on "Issue Data", with its "URL Path" box. */
    async openUrlPathBox(issue) {
        const panel = await this.open('Back Issues');
        const row = panel.locator('tr.gridRow').filter({hasText: issue});
        await row.locator('a.show_extras').click();
        await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
        const window = this.page.getByRole('dialog', {name: /^Issue Management/});
        await window.getByRole('tab', {name: 'Issue Data', exact: true}).click();
        const box = window.locator('form#issueForm input[name="urlPath"]');
        await expect(box).toBeVisible({timeout: 30_000});
        await waitForLegacyFormSettled(this.page, window);
        return {window, box};
    }

    /** "Future Issues": delete an issue. */
    async deleteFuture(issue) {
        await this.act('Future Issues', issue, 'Delete');
    }
};

/** An article's public page under the default theme (Rules 8, 11, 11a, 13). */
exports.ReaderArticle = class ReaderArticle extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath with a language segment where the journal has several languages ("publicknowledge/en")
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
    }

    /** The article's address; `version` is what stands after "/version/". */
    url(submissionId, version = null) {
        const tail = version === null ? '' : `/version/${version}`;
        return this.contextUrl(this.contextPath, `/article/view/${submissionId}${tail}`);
    }

    /** Open an address that shows an article: 200 and its title. */
    async expectLive(url, title) {
        const response = await this.page.goto(url);
        expect(response?.status(), url).toBe(200);
        await expect(this.title()).toHaveText(title);
    }

    /** Open an address that shows nothing: the plain "404 Not Found" page. */
    async expectNotFound(url) {
        const response = await this.page.goto(url);
        expect(response?.status(), url).toBe(404);
        await expect(this.page.locator('body')).toContainText('404 Not Found');
        await expect(this.title()).toHaveCount(0);
    }

    title() {
        return this.page.locator('h1.page_title');
    }

    /** The date line under "Published". */
    dateLine() {
        return this.page.locator('.item.published .sub_item:not(.versions) .value');
    }

    /** The "Versions" list's entries, newest first. */
    versionLines() {
        return this.page.locator('.item.published .versions li');
    }

    /** The page has a date line (the control) and no "Versions" list. */
    async expectNoVersionsList() {
        await expect(this.dateLine()).toBeVisible();
        await expect(this.page.locator('.versions')).toHaveCount(0);
    }

    /** The notice over an older version's page. */
    notice() {
        return this.page.locator('.cmp_notification.notice');
    }
};
