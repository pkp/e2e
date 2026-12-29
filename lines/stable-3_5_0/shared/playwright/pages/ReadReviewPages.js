// @ts-check
/**
 * @file shared/playwright/pages/ReadReviewPages.js
 *
 * The editor's window on one review of `stable-3_5_0` (spec
 * docs/specs/U27-reviewer-assignment-and-management.md, Rules 14a–14d and
 * 15), shared by the OJS and OMP suites: the legacy `form#readReviewForm`,
 * titled "Review: {submission title}" from the row's "Read Review" button
 * and "Review Details: {submission title}" from the row's "More Actions" ›
 * "Review Details" and from the dashboard's popover.
 *
 * App-neutral: the recommendation (OJS alone) is read by its own locators,
 * which match nothing on a press; every per-app string is the suite's.
 *
 * DOM shapes (pkp-lib `templates/controllers/grid/users/reviewer/
 * readReview.tpl`; U27 claim check K4, 2026-12-29): the reviewer's name is
 * an `h2`; the dated line and "Recommendation: {label}" are
 * `.pkp_controllers_informationCenter_itemLastEvent`; each comment block is
 * an `h4` with a `.pkp_controllers_revealMore` after it, whose "Read More"
 * is in the DOM of a short comment too, hidden; a review form's answers are
 * read-only boxes and disabled options; "Reviewer Files" is a legacy grid
 * (`tr.gridRow`, its actions in the next row behind `a.show_extras`);
 * "Cancel" is a link and "Confirm" the form's submit.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('./BasePage.js');
const {UploadWizard, EditFileWindow, DeleteFileDialog, WIZARD_STEPS, captureDownload} = require('./SubmissionFilesPages.js');
const {waitForJQueryIdle, waitForLegacyFormSettled, pastLegacyModalCleanup} = require('../support/legacy.js');

/** The four "Download Review Form" entries, in order (Rule 15). */
exports.REVIEW_FORM_DOWNLOADS = {
    authorPdf: 'Author-Only Sections Displayed (PDF)',
    authorXml: 'Author-Only Sections Displayed (XML)',
    editorPdf: 'Editor Form Shows All Review Sections (PDF)',
    editorXml: 'Editor Form Shows All Review Sections (XML)',
};

/** The question a changed window asks on its way out (Fields). */
exports.REVIEW_WINDOW_CHANGED =
    'The data on this form has changed. Do you wish to continue without saving?';

/** Escape a string for a RegExp. */
function escapeRegExp(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * A window closed just before keeps the modal store's slot for 450 ms, and
 * an opener pressed inside it opens nothing (patterns.md pitfall 4f): a page
 * timer longer than the app's.
 *
 * @param {import('@playwright/test').Page} page
 */
async function pastCloseSlot(page) {
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 500)));
}

/** A whole-text match, whitespace around it ignored. */
function exactly(text) {
    return new RegExp(`^\\s*${escapeRegExp(text)}\\s*$`);
}

exports.ReadReviewWindow = class ReadReviewWindow extends BasePage {
    // --- The window --------------------------------------------------------

    form() {
        return this.page.locator('form#readReviewForm');
    }

    dialog() {
        return this.page.getByRole('dialog').filter({has: this.form()});
    }

    /** The window's title, whole: "Review: {title}" or "Review Details: {title}". */
    async expectTitle(title) {
        await expect(this.dialog()).toHaveAccessibleName(title, {timeout: 30_000});
    }

    /** The window is open and still: its form, its "Reviewer Files" and its download menu are in. */
    async expectLoaded() {
        await expect(this.confirmButton()).toBeVisible({timeout: 30_000});
        await expect(this.downloadButton()).toBeVisible({timeout: 30_000});
        await expect(this.filesGrid().locator('table').first()).toBeVisible({timeout: 30_000});
        await waitForLegacyFormSettled(this.page, this.dialog());
    }

    /** Press the row's "Read Review" and return this window, loaded. */
    async openFromRow(row) {
        await pastCloseSlot(this.page);
        await row.getByRole('button', {name: 'Read Review', exact: true}).click();
        await this.expectLoaded();
        return this;
    }

    /** Press the row's "More Actions" › "Review Details" and return this window, loaded. */
    async openFromMenu(row) {
        await pastCloseSlot(this.page);
        await row.getByRole('button', {name: 'More Actions'}).click();
        await this.page.getByRole('menuitem', {name: 'Review Details', exact: true}).click();
        await this.expectLoaded();
        return this;
    }

    // --- What it shows -----------------------------------------------------

    /** The reviewer's name at the top. */
    reviewerName() {
        return this.form().getByRole('heading', {level: 2});
    }

    /** The boxed lines: the dated one, then (OJS) "Recommendation: {label}". */
    infoLines() {
        return this.form().locator('.pkp_controllers_informationCenter_itemLastEvent');
    }

    /** The dated line "{step}: {date and time}" ("Notified", "Reminded", "Confirmed", "Completed"). */
    datedLine(step) {
        return this.infoLines().filter({hasText: new RegExp(`^\\s*${escapeRegExp(step)}:`)});
    }

    /** The "Recommendation: {label}" line of a submitted review (OJS). */
    recommendationLine() {
        return this.infoLines().filter({hasText: /^\s*Recommendation:/});
    }

    /** The heading "Reviewer Comments", over the comment blocks. */
    commentsHeading() {
        return this.form().getByRole('heading', {name: 'Reviewer Comments', exact: true});
    }

    /** A comment block by its heading ("For author and editor", "For editor", "For editor only"). */
    comment(heading) {
        return this.form()
            .getByRole('heading', {name: heading, exact: true})
            .locator('xpath=following-sibling::div[contains(@class, "pkp_controllers_revealMore")][1]');
    }

    /** A block's "Read More", offered under a long comment alone. */
    readMoreButton(block) {
        return block.getByRole('button', {name: 'Read More'});
    }

    /** The heading "Competing Interests", shown with a declared interest. */
    competingInterestsHeading() {
        return this.form().getByRole('heading', {name: 'Competing Interests', exact: true});
    }

    /** The declared statement under it. */
    competingInterestsStatement() {
        return this.form().locator('.review_competing_interests');
    }

    /**
     * A review form question's section, its label read whole: "Strengths*"
     * when the question is required, "Concerns" when it is not.
     *
     * @param {string} question
     */
    question(question) {
        const label = this.page.locator('label, .label').filter({
            hasText: new RegExp(`^\\s*${escapeRegExp(question)}\\s*\\*?\\s*$`),
        });
        return this.form()
            .locator('div.section')
            .filter({has: label})
            .filter({hasNot: this.page.locator('div.section')});
    }

    /** The question's own label. */
    questionLabel(question) {
        return this.question(question)
            .locator('label, .label')
            .filter({hasText: new RegExp(`^\\s*${escapeRegExp(question)}\\s*\\*?\\s*$`)})
            .first();
    }

    /** The question's description. */
    questionDescription(question) {
        return this.question(question).locator('.description');
    }

    /** A text question's answer, a read-only box: read it with `toHaveValue()`. */
    answerBox(question) {
        return this.question(question).locator('input[type="text"], textarea');
    }

    // --- What an editor sets -------------------------------------------------

    /** "Reviewer rating": the radio of N stars, 0 for "No rating". */
    star(stars) {
        return this.form().locator(`input[name="quality"][value="${stars}"]`);
    }

    async rate(stars) {
        await this.star(stars).check();
        await this.expectRating(stars);
    }

    /** N stars are chosen (0: "No rating"). */
    async expectRating(stars) {
        await expect(this.star(stars)).toBeChecked();
        await expect(this.form().locator('input[name="quality"]:checked')).toHaveCount(1);
    }

    /** The "Recommendation" select (OJS). */
    recommendationSelect() {
        return this.form().locator('select[name="recommendation"]');
    }

    /** The section around it, with "Set or adjust the reviewer recommendation.". */
    recommendationSection() {
        return this.form().locator('div.section').filter({has: this.page.locator('select[name="recommendation"]')}).last();
    }

    async chooseRecommendation(label) {
        await this.recommendationSelect().selectOption({label});
        await this.expectRecommendation(label);
    }

    /** The select reads this label ("Choose One" when nothing is picked). */
    async expectRecommendation(label) {
        await expect(this.recommendationSelect().locator('option:checked')).toHaveText(exactly(label));
    }

    // --- "Reviewer Files" ----------------------------------------------------

    filesGrid() {
        return this.form().locator('#readReviewAttachmentsGridContainer');
    }

    /** The files, one row each; read with `toHaveCount()` or `toHaveText()`. */
    fileRows() {
        return this.filesGrid().locator('tr.gridRow');
    }

    /** A file's row by its whole name. */
    fileRow(name) {
        return this.fileRows().filter({has: this.page.getByRole('link', {name, exact: true})});
    }

    /** The list holds exactly these files, in whatever order (the app orders by date alone). */
    async expectFiles(names) {
        await expect(this.fileRows()).toHaveCount(names.length, {timeout: 30_000});
        for (const name of names) {
            await expect(this.fileRow(name)).toHaveCount(1);
        }
    }

    /** Press the file's name and return the download. */
    async downloadFile(name) {
        const {download} = await captureDownload(this.page, () =>
            this.fileRow(name).getByRole('link', {name, exact: true}).click()
        );
        return download;
    }

    /** Open the row's arrow (once) and return its links' row. */
    async fileActions(name) {
        const row = this.fileRow(name);
        const arrow = row.locator('a.show_extras');
        if (await arrow.count()) {
            await arrow.click();
        }
        const controls = row.locator('xpath=following-sibling::tr[contains(@class, "row_controls")][1]');
        await expect(controls.getByRole('link').first()).toBeVisible({timeout: 30_000});
        return controls;
    }

    /**
     * Press "Upload File" above the list, attach the file and walk the
     * window's three steps to "Complete"; returns the step tabs' names as
     * the window showed them, once the list holds the file.
     *
     * @param {string | {name: string, mimeType: string, buffer: Buffer}} file a path or payload
     * @param {string} name the file's name
     * @returns {Promise<string[]>}
     */
    async uploadFile(file, name) {
        await this.filesGrid().getByRole('link', {name: 'Upload File', exact: true}).click();
        const wizard = new UploadWizard(this.page, 'Upload File');
        await wizard.expectOpen();
        await expect(wizard.steps()).toHaveCount(WIZARD_STEPS.length);
        const steps = (await wizard.steps().allInnerTexts()).map((s) => s.replace(/\s+/g, ' ').trim());
        await wizard.uploadOne({file, name});
        await expect(this.fileRow(name)).toHaveCount(1, {timeout: 30_000});
        await pastLegacyModalCleanup(this.page);
        await waitForLegacyFormSettled(this.page, this.dialog());
        return steps;
    }

    /** The row's arrow › "Edit": the window "Edit a file", open. */
    async openFileEdit(name) {
        const controls = await this.fileActions(name);
        await controls.getByRole('link', {name: 'Edit', exact: true}).click();
        const win = new EditFileWindow(this.page);
        await win.expectOpen();
        await waitForJQueryIdle(this.page);
        return win;
    }

    /** Replace the name in the window from `openFileEdit()` and press "Save"; the list then holds the new name. */
    async saveFileName(win, name) {
        await win.nameBox().fill(name);
        await win.save();
        await expect(this.fileRow(name)).toHaveCount(1, {timeout: 30_000});
        await pastLegacyModalCleanup(this.page);
        await waitForLegacyFormSettled(this.page, this.dialog());
    }

    /** The row's arrow › "Delete": the question, open (its text is the caller's to read). */
    async openFileDelete(name) {
        const controls = await this.fileActions(name);
        await controls.getByRole('link', {name: 'Delete', exact: true}).click();
        const question = new DeleteFileDialog(this.page);
        await expect(question.dialog()).toBeVisible({timeout: 30_000});
        return question;
    }

    /** Answer the question from `openFileDelete()` with "OK"; the file is gone from the list. */
    async confirmFileDelete(question, name) {
        const answer = await question.confirm();
        expect(answer.ok(), 'the delete is answered').toBeTruthy();
        await expect(this.fileRow(name)).toHaveCount(0, {timeout: 30_000});
        await pastLegacyModalCleanup(this.page);
        await waitForLegacyFormSettled(this.page, this.dialog());
    }

    // --- "Download Review Form" ------------------------------------------------

    downloadButton() {
        return this.form().getByRole('button', {name: 'Download Review Form', exact: true});
    }

    /**
     * Open the menu, press one entry and return the file, after the
     * export's own answer (a refused export opens an "Error" window and
     * sends no file; waiting on the answer first keeps a refusal from
     * costing the download timeout).
     *
     * @param {string} label one of REVIEW_FORM_DOWNLOADS
     */
    async downloadReview(label) {
        await this.downloadButton().click();
        const item = this.page.getByRole('menuitem', {name: label, exact: true});
        await expect(item).toBeVisible({timeout: 30_000});
        const answer = this.page.waitForResponse((r) => /\/export-(pdf|xml)/.test(r.url()), {timeout: 60_000});
        const download = this.page.waitForEvent('download', {timeout: 60_000});
        download.catch(() => {});
        await item.click();
        expect((await answer).status(), `${label} answers`).toBe(200);
        return download;
    }

    // --- Out of the window -------------------------------------------------------

    confirmButton() {
        return this.form().getByRole('button', {name: 'Confirm', exact: true});
    }

    cancelLink() {
        return this.form().getByRole('link', {name: 'Cancel', exact: true});
    }

    /**
     * Press "Confirm": resolves once the save has answered and the window
     * has gone. A question would keep the window (Playwright answers a
     * browser one with "Cancel"), so the window going says none was asked.
     */
    async confirm() {
        await waitForLegacyFormSettled(this.page, this.dialog());
        const saved = this.page.waitForResponse(
            (r) => r.url().includes('review-read') && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await this.confirmButton().click();
        expect((await saved).ok(), '"Confirm" is answered').toBeTruthy();
        await expect(this.form()).toHaveCount(0, {timeout: 30_000});
        await waitForJQueryIdle(this.page);
    }

    /** Press "Confirm" where the window stays (a press's "No Files Uploaded" warning). */
    async confirmRefused() {
        await waitForLegacyFormSettled(this.page, this.dialog());
        await this.confirmButton().click();
        await expect(this.noFilesWarning()).toBeVisible({timeout: 30_000});
        await waitForLegacyFormSettled(this.page, this.dialog());
    }

    /** The press's warning "No Files Uploaded". */
    noFilesWarning() {
        return this.form().locator('#noFilesWarning');
    }

    /**
     * Leave the window by one of its ways and answer the browser question
     * it may raise. Returns the question's text, or null when it closed
     * without asking. With 'accept' the window is gone on return; with
     * 'dismiss' it is still open.
     *
     * @param {'Cancel' | 'Close' | 'Escape' | 'beside'} way
     * @param {{answer?: 'accept' | 'dismiss'}} [options]
     * @returns {Promise<string | null>}
     */
    async leave(way, {answer = 'accept'} = {}) {
        /** @type {string[]} */
        const asked = [];
        const onDialog = async (/** @type {import('@playwright/test').Dialog} */ dialog) => {
            asked.push(dialog.message());
            await (answer === 'accept' ? dialog.accept() : dialog.dismiss());
        };
        this.page.on('dialog', onDialog);
        try {
            if (way === 'Cancel') {
                await this.cancelLink().click();
            } else if (way === 'Close') {
                await this.dialog().getByRole('button', {name: 'Close', exact: true}).first().click();
            } else if (way === 'Escape') {
                await this.page.keyboard.press('Escape'); // lint-ok: escape S16 presses it on the window itself
            } else {
                await this.page.mouse.click(5, 450);
            }
            await expect
                .poll(async () => asked.length > 0 || (await this.form().count()) === 0, {
                    message: 'the review window closed or asked',
                    timeout: 30_000,
                })
                .toBe(true);
            if (answer === 'accept') {
                await expect(this.form()).toHaveCount(0, {timeout: 30_000});
            } else {
                await expect(this.confirmButton()).toBeVisible();
            }
        } finally {
            this.page.off('dialog', onDialog);
        }
        await waitForJQueryIdle(this.page);
        return asked[0] ?? null;
    }

    /** Press "Cancel": the window closes at once, nothing asked. */
    async cancel() {
        expect(await this.leave('Cancel'), '"Cancel" asks nothing').toBeNull();
    }
};
