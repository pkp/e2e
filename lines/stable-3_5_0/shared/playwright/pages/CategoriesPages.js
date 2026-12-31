// @ts-check
/**
 * @file shared/playwright/pages/CategoriesPages.js
 *
 * Page objects for U16 "Categories" on stable-3_5_0
 * (lines/stable-3_5_0/docs/specs/U16-categories.md), shared by the OJS, OMP
 * and OPS suites. App-neutral: every on-screen word that differs per app
 * (the address word "catalog" / "preprints", the publication page that
 * holds the picker, the role names under "Editorial Assignments") is passed
 * in by the suite.
 *
 * Surfaces:
 * - CategoriesTab — Settings › Journal (Press, Server) › "Categories": the
 *   list, its rows in order ("— " before a sub-category), a top-level
 *   name's link, a row's arrow and the strip of links under it, the "No
 *   Items" lines, "Add Category", and "Order" with its dragging, "Done"
 *   and "Cancel ordering".
 * - CategoryWindow — the window headed "Category Details": its boxes per
 *   language, "Parent Category", "Path", "Order of …", the "Cover Image"
 *   upload and the saved picture, the "Description" editor, the "Editorial
 *   Assignments" boxes, "OK" (saved, refused by the server, refused in the
 *   browser), and the ways out ("Cancel", "Close", Escape) with the
 *   browser's question.
 * - QuestionWindow — "Delete" / "Confirm" (a row's "Remove", the picture's
 *   "Delete"): its sentence, "OK" and "Cancel".
 * - CategoryPicker — the "Categories" field of a publication page, the
 *   wizard's step and the lists' "Filters" window: tick boxes, or a typing
 *   box with suggestions and chips.
 * - CategoryPage — a category's public page: breadcrumb, heading, count,
 *   picture, description, "Subcategories", the list, its heading and its
 *   paging, and the bare "404 Not Found" page.
 * - BrowseBlock — the sidebar's "Browse" block: the line "Categories", its
 *   links as one flat list, each with its indent and its mark.
 * - BrowseBlockSettings — {OMP} the block's "Settings" window (Settings ›
 *   Website › "Plugins").
 * - PublicationEntryPage — the workflow's page that holds the picker
 *   ("Issue", "Catalog Entry", "Preprint entry"; passed in) and its "Save".
 *
 * DOM shapes from the claim check's kept scripts
 * (lines/stable-3_5_0/shared/playwright/checks/U16-stable-3_5_0/) and
 * .reports/U16-stable-3_5_0/screen-notes.md, 2026-12-27. The older window
 * keeps requests open: nothing here waits for "networkidle".
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('./BasePage.js');
const {workflowAddress} = require('../support/workflow-address.js');
const {
    waitForJQueryIdle,
    waitForLegacyFormSettled,
    legacyAnswerApplied,
    pastLegacyModalCleanup,
} = require('../support/legacy.js');

const T = 30_000;

/** Text with runs of white space collapsed. */
function flat(text) {
    return String(text || '').replace(/\s+/g, ' ').trim();
}

/** Escape a string for a RegExp. */
function esc(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** A whole-text matcher (trimmed), for `filter({hasText})`. */
function whole(text) {
    return new RegExp(`^\\s*${esc(text)}\\s*$`);
}

/** A context-relative address: '/index.php/<path>[/<locale>]<pathname>'. */
function contextAddress(contextPath, locale, pathname = '') {
    return `/index.php/${contextPath}${locale ? `/${locale}` : ''}${pathname}`;
}

/** An operation of the categories list (`update-category`, `delete-category`, `save-sequence`, `upload-image`). */
function gridOp(op) {
    return (r) => new RegExp(`/category-category-grid/${op}\\b`).test(r.url());
}

// ---------------------------------------------------------------------------
// Settings › Journal › "Categories"
// ---------------------------------------------------------------------------

class CategoriesTab extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {{locale?: string}} [options]
     */
    constructor(page, contextPath, {locale = ''} = {}) {
        super(page);
        this.contextPath = contextPath;
        this.locale = locale;
    }

    url() {
        return contextAddress(this.contextPath, this.locale, '/management/settings/context');
    }

    /** The "Categories" tab button of Settings › Journal (Press, Server). */
    tabButton() {
        return this.page.locator('#categories-button');
    }

    /** Open the settings page on the "Categories" tab and wait for its list. */
    async goto() {
        await this.page.goto(this.url());
        await this.openTab();
    }

    /** Reload the page and reopen the tab. */
    async reload() {
        await this.page.reload();
        await this.openTab();
    }

    /** Press the tab (the page is open) and wait until the list is drawn. */
    async openTab() {
        await this.tabButton().click();
        await expect(this.addLink()).toBeVisible({timeout: T});
        await expect(this.grid().locator('tr.gridRow, tbody.empty').first()).toBeAttached({timeout: T});
        await waitForLegacyFormSettled(this.page);
    }

    /** Press another tab of the page by its name ("Masthead"): the list goes out of sight. */
    async leaveFor(name) {
        await this.page.getByRole('tab', {name, exact: true}).click();
        await expect(this.grid()).toBeHidden({timeout: T});
    }

    /** The list's container. */
    grid() {
        return this.page.locator('#categoriesContainer');
    }

    /** The list's heading "Categories". */
    heading() {
        return this.grid().getByRole('heading', {name: 'Categories', exact: true});
    }

    /** "Add Category" at the list's top right. */
    addLink() {
        return this.grid().getByRole('link', {name: 'Add Category', exact: true});
    }

    /** "Order" at the list's top right (in the page but hidden until the list holds two categories). */
    orderLink() {
        return this.grid().locator('a.pkp_linkaction_orderItems');
    }

    /** Every category row, top to bottom. */
    rows() {
        return this.grid().locator('tr.gridRow');
    }

    /** Rows narrowed to the one whose name cell reads `name`. */
    named(rows, name) {
        return rows.filter({has: this.page.locator('.gridCellContainer').filter({hasText: whole(name)})});
    }

    /** A category's row by its name. */
    row(name) {
        return this.named(this.rows(), name);
    }

    /** A top-level category's row. */
    topRow(name) {
        return this.named(this.grid().locator('tr.gridRow.category'), name);
    }

    /** A sub-category's row. */
    subRow(name) {
        return this.named(this.grid().locator('tr.gridRow:not(.category)'), name);
    }

    /** A category's name as a link (a top-level one's; none on a sub-category). */
    nameLink(name) {
        return this.row(name).locator('.gridCellContainer').getByRole('link', {name, exact: true});
    }

    /** The rows as they stand, top to bottom: "Science", then "— Physics" for a sub-category. One read. */
    async rowNames() {
        return this.rows().evaluateAll((trs) =>
            trs
                .filter((tr) => !tr.closest('.ui-sortable-helper'))
                .map((tr) => {
                    const cell = /** @type {HTMLElement} */ (tr.querySelector('.gridCellContainer') || tr);
                    return `${tr.classList.contains('category') ? '' : '— '}${cell.innerText.replace(/\s+/g, ' ').trim()}`;
                })
        );
    }

    /** The rows read exactly `names`, in that order ("— " before a sub-category). */
    async expectRows(names) {
        await expect.poll(() => this.rowNames(), {message: 'the rows of the "Categories" tab', timeout: T}).toEqual(names);
    }

    /** The rows are `names` in whatever order. */
    async expectRowsAnyOrder(names) {
        await expect
            .poll(async () => (await this.rowNames()).sort(), {message: 'the rows of the "Categories" tab, any order', timeout: T})
            .toEqual([...names].sort());
    }

    /** The last row reads `name` ("— Chemistry" for a sub-category). */
    async expectLast(name) {
        await expect.poll(async () => (await this.rowNames()).pop(), {message: 'the last row of the "Categories" tab', timeout: T}).toBe(name);
    }

    /** The sub-categories standing right under a top-level category read exactly `names`, in that order. */
    async expectUnder(parent, names) {
        await expect
            .poll(
                async () => {
                    const rows = await this.rowNames();
                    const from = rows.indexOf(parent);
                    if (from < 0) return `no row "${parent}"`;
                    const next = rows.findIndex((row, i) => i > from && !row.startsWith('— '));
                    return rows.slice(from + 1, next < 0 ? undefined : next).map((row) => row.replace(/^— /, ''));
                },
                {message: `the sub-categories under "${parent}"`, timeout: T}
            )
            .toEqual(names);
    }

    /** The "No Items" line of a list with no category at all. */
    emptyLine() {
        return this.grid().locator('tbody.empty:not(.category_placeholder)');
    }

    /** The "No Items" line under a top-level category (in the page but hidden while it has sub-categories). */
    noItemsUnder(name) {
        return this.topRow(name).locator(
            'xpath=ancestor::tbody[1]/following-sibling::tbody[1][contains(concat(" ", normalize-space(@class), " "), " category_placeholder ")]'
        );
    }

    /** The messages at the top right of the page (a refused save shows its reason there too). */
    notices() {
        return this.page.locator('.app__notifications .pkpNotification');
    }

    /** Press Tab until `target` has the focus (`presses` at most), from where the focus stands. */
    async tabTo(target, presses = 60) {
        for (let i = 0; i < presses; i++) {
            await this.page.keyboard.press('Tab');
            if (await target.evaluate((el) => el === document.activeElement)) return;
        }
        throw new Error(`tabTo: ${target} did not get the focus in ${presses} presses of Tab`);
    }

    /** A row's arrow (none on a top-level category that has sub-categories). */
    arrow(name) {
        return this.row(name).locator('a.show_extras, a.hide_extras');
    }

    /** The strip of links under a row. */
    strip(name) {
        return this.row(name).locator('xpath=following-sibling::tr[1][contains(@class,"row_controls")]');
    }

    /** The links showing in a row's strip. */
    stripLinks(name) {
        return this.strip(name).getByRole('link');
    }

    /**
     * Press a row's arrow and wait for its links. A press that lands before
     * the list's handlers are bound opens nothing, so it is repeated
     * (patterns.md, pitfall 10).
     */
    async openStrip(name) {
        for (let attempt = 0; ; attempt++) {
            const closed = this.row(name).locator('a.show_extras');
            if (await closed.count()) await closed.click();
            try {
                await expect(this.stripLinks(name).first()).toBeVisible({timeout: attempt < 2 ? 5_000 : T});
                return this.strip(name);
            } catch (error) {
                if (attempt >= 2) throw error;
            }
        }
    }

    /** Press an open row's arrow again and wait until its links are gone. */
    async closeStrip(name) {
        await this.row(name).locator('a.hide_extras').click();
        await expect(this.strip(name)).toBeHidden({timeout: T});
    }

    /** Press "Add Category" and wait for the window. */
    async openAdd() {
        await this.addLink().click();
        const window = new CategoryWindow(this.page);
        await window.expectOpen();
        return window;
    }

    /** Open a category's window: a top-level one's by its name, a sub-category's by its arrow and "Edit". */
    async openEdit(name) {
        await expect(this.row(name)).toHaveCount(1, {timeout: T});
        if (await this.topRow(name).count()) {
            await this.nameLink(name).click();
        } else {
            const strip = await this.openStrip(name);
            await strip.getByRole('link', {name: 'Edit', exact: true}).click();
        }
        const window = new CategoryWindow(this.page);
        await window.expectOpen();
        await expect(window.pathBox()).not.toHaveValue('', {timeout: T});
        return window;
    }

    /**
     * A row's arrow, then "Remove": the question, headed "Delete" for a
     * top-level category and "Confirm" for a sub-category.
     */
    async openRemove(name, heading) {
        const strip = await this.openStrip(name);
        await strip.getByRole('link', {name: 'Remove', exact: true}).click();
        const question = new QuestionWindow(this.page, heading);
        await expect(question.root()).toBeVisible({timeout: T});
        return question;
    }

    /** Answer an open "Remove" question with "OK": the category's row leaves the list. */
    async confirmRemove(question, name) {
        const answered = this.page.waitForResponse(gridOp('delete-category'), {timeout: T});
        await question.answer('OK');
        expect((await answered).ok(), 'the removal').toBe(true);
        await expect(this.row(name)).toHaveCount(0, {timeout: T});
        await waitForJQueryIdle(this.page);
    }

    // ---- "Order"

    /** "Done" under the list while ordering. */
    doneLink() {
        return this.grid().getByRole('link', {name: 'Done', exact: true});
    }

    /** "Cancel ordering" under the list while ordering. */
    cancelOrderingLink() {
        return this.grid().getByRole('link', {name: 'Cancel ordering', exact: true});
    }

    /** Press "Order": "Done" and "Cancel ordering" show. */
    async startOrdering() {
        await this.orderLink().click();
        await expect(this.doneLink()).toBeVisible({timeout: T});
        await expect(this.cancelOrderingLink()).toBeVisible({timeout: T});
    }

    /**
     * Drag a row above another with the mouse, held at its name, and let go
     * a little inside the target's top edge (the older list's sorting needs
     * a real press, a few steps of move and a release). Read the result
     * with `expectRows()`.
     */
    async drag(from, to) {
        const source = this.row(from);
        const target = this.row(to);
        await source.scrollIntoViewIfNeeded();
        const a = await source.boundingBox();
        const b = await target.boundingBox();
        if (!a || !b) throw new Error(`drag: no box for "${from}" or "${to}"`);
        const {mouse} = this.page;
        const x = a.x + 60;
        const up = b.y < a.y;
        await mouse.move(x, a.y + a.height / 2);
        await mouse.down();
        await mouse.move(x, a.y + a.height / 2 + (up ? -8 : 8), {steps: 5});
        await expect(this.page.locator('.ui-sortable-helper'), `"${from}" is held`).toHaveCount(1, {timeout: 5_000});
        await mouse.move(b.x + 60, b.y + 4, {steps: 25});
        await mouse.move(b.x + 61, b.y + 3, {steps: 3});
        await mouse.up();
        await expect(this.page.locator('.ui-sortable-helper'), `"${from}" is let go`).toHaveCount(0, {timeout: 5_000});
    }

    /** Press "Done": the order is saved and the mode ends. */
    async done() {
        const saved = this.page.waitForResponse(gridOp('save-sequence'), {timeout: T});
        await this.doneLink().click();
        expect((await saved).ok(), 'the save of the order').toBe(true);
        await expect(this.doneLink()).toBeHidden({timeout: T});
        await waitForJQueryIdle(this.page);
    }

    /** Press "Cancel ordering": the mode ends. */
    async cancelOrdering() {
        await this.cancelOrderingLink().click();
        await expect(this.cancelOrderingLink()).toBeHidden({timeout: T});
    }
}

// ---------------------------------------------------------------------------
// The category window
// ---------------------------------------------------------------------------

/** The browser's question over a changed window (Fields, the category window). */
const UNSAVED_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';

class CategoryWindow extends BasePage {
    /** The form in the window. */
    form() {
        return this.page.locator('form#categoryForm').filter({visible: true});
    }

    /** The window around it. */
    root() {
        return this.page.getByRole('dialog').filter({has: this.page.locator('form#categoryForm')});
    }

    /** The heading "Category Details". */
    heading() {
        return this.form().getByRole('heading', {name: 'Category Details', exact: true});
    }

    /** Wait until the window shows its form and its editors take text. */
    async expectOpen() {
        await expect(this.nameBox()).toBeVisible({timeout: T});
        await this.editorsReady();
        await waitForLegacyFormSettled(this.page, this.form());
    }

    /** Wait until every formatted-text editor of the form is initialized (text typed earlier is wiped). */
    async editorsReady() {
        await this.page.waitForFunction(
            () => {
                const forms = [...document.querySelectorAll('form#categoryForm')].filter((f) => f.checkVisibility());
                const form = forms[forms.length - 1];
                // @ts-ignore
                const editors = window.tinymce;
                return !!form && [...form.querySelectorAll('textarea.richContent')].every((t) => editors && editors.get(t.id) && editors.get(t.id).initialized);
            },
            undefined,
            {timeout: T}
        );
    }

    /** Wait until the window is gone, past the older window's clean-up (`pastLegacyModalCleanup`). */
    async expectClosed() {
        await expect(this.form()).toHaveCount(0, {timeout: T});
        await pastLegacyModalCleanup(this.page);
        await waitForJQueryIdle(this.page);
    }

    // ---- the fields

    /** The "Name" box of a language (another form language's shows while the field has the focus). */
    nameBox(locale = 'en') {
        return this.form().locator(`[name="name[${locale}]"]`);
    }

    /** The "Path" box. */
    pathBox() {
        return this.form().locator('[name="path"]');
    }

    /** The part of the form a box stands in, by the box's form name. */
    section(name) {
        return this.form()
            .locator(`[name="${name}"]`)
            .locator('xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " section ")][1]');
    }

    /** The line under "Path" ("The category's URL will be: …", or the reason of a refusal). */
    pathLine() {
        return this.section('path').locator('.sub_label');
    }

    /** "Parent Category". */
    parentSelect() {
        return this.form().locator('select[name="parentId"]');
    }

    /** The parent chosen now (for `toHaveText`). */
    parentChosen() {
        return this.parentSelect().locator('option:checked');
    }

    /** The parents offered, in order (for `toHaveText([...])`). */
    parentOptions() {
        return this.parentSelect().locator('option');
    }

    /** "Order of articles" ("Order of monographs", "Order of preprints"). */
    orderSelect() {
        return this.form().locator('select[name="sortOption"]');
    }

    /** The order chosen now (for `toHaveText`). */
    orderChosen() {
        return this.orderSelect().locator('option:checked');
    }

    /** An "Editorial Assignments" box by its words ("Assign Eve Editor as Journal editor"). */
    editorBox(label) {
        return this.form().getByRole('checkbox', {name: label, exact: true});
    }

    /** Every "Editorial Assignments" box. */
    editorBoxes() {
        return this.form().locator('input[type="checkbox"][name^="subEditors"]');
    }

    /** The "Editorial Assignments" boxes ticked now. */
    tickedEditorBoxes() {
        return this.form().locator('input[type="checkbox"][name^="subEditors"]:checked');
    }

    /** The words of every "Editorial Assignments" box, in order. */
    async editorLabels() {
        return this.editorBoxes().evaluateAll((els) =>
            els.map((e) => {
                const box = /** @type {HTMLInputElement} */ (e);
                return box.labels && box.labels[0] ? box.labels[0].innerText.replace(/\s+/g, ' ').trim() : '';
            })
        );
    }

    /** The message shown under a box, by the box's form name ("name[en]", "path"). */
    fieldError(name) {
        return this.section(name).locator('label.error').filter({visible: true});
    }

    // ---- "Description"

    /** The "Description" editor's body for a language. */
    async descriptionBody(locale = 'en') {
        await this.editorsReady();
        const id = await this.form().locator(`textarea[name="description[${locale}]"]`).getAttribute('id');
        return this.page.frameLocator(`[id="${id}_ifr"]`).locator('body');
    }

    /** Type into "Description". */
    async typeDescription(text, locale = 'en') {
        const body = await this.descriptionBody(locale);
        await body.click();
        await body.pressSequentially(text);
        await expect(body).toHaveText(text, {timeout: T});
    }

    /** Press "Insert Tag" and wait for the one line its list holds. */
    async expectNoTags() {
        await this.insertTagButton().click();
        await expect(this.page.locator('.tox-menu').getByText('No tags are available.')).toBeVisible({timeout: T});
    }

    /** "Insert Tag" in the "Description" editor. */
    insertTagButton() {
        return this.form().getByRole('button', {name: 'Insert Tag'}).first();
    }

    // ---- "Cover Image"

    /** The upload box. */
    uploadBox() {
        return this.form().locator('#plupload');
    }

    /** The upload box's name of the file it holds. */
    uploadedFileName() {
        return this.uploadBox().locator('.pkpUploaderFilename');
    }

    /** The upload box's refusal ("File extension error."). */
    uploadError() {
        return this.uploadBox().locator('.pkpUploaderError');
    }

    /** "Change File", in place of "Upload File" once a file is in. */
    changeFileButton() {
        return this.uploadBox().getByText('Change File', {exact: true});
    }

    /**
     * Give the box a file through its "Upload File" (hidden file input).
     *
     * @param {string | {name: string, mimeType: string, buffer: Buffer}} file
     */
    async chooseCover(file) {
        await this.uploadBox().locator('input[type=file]').setInputFiles(file);
    }

    /** Give the box a picture it takes: waits for the upload's answer and the file it put in the form. */
    async uploadCover(file) {
        const uploaded = this.page.waitForResponse(gridOp('upload-image'), {timeout: T});
        await this.chooseCover(file);
        expect((await uploaded).ok(), 'the upload').toBe(true);
        await expect(this.form().locator('[name="temporaryFileId"]')).not.toHaveValue('', {timeout: T});
        await expect(this.uploadedFileName()).toHaveText(/\S/, {timeout: T});
    }

    /** The saved picture's small copy. */
    preview() {
        return this.form().locator('#coverImagePreview img');
    }

    /** "Delete" under the saved picture. */
    deletePictureLink() {
        return this.form().locator('#coverImagePreview').getByRole('link', {name: 'Delete', exact: true});
    }

    /** Press "Delete" under the saved picture: the question headed "Confirm". */
    async openDeletePicture() {
        await this.deletePictureLink().click();
        const question = new QuestionWindow(this.page, 'Confirm');
        await expect(question.root()).toBeVisible({timeout: T});
        return question;
    }

    /** Answer the picture's question with "OK": the picture leaves the window. */
    async confirmDeletePicture(question) {
        const answered = this.page.waitForResponse(gridOp('delete-image'), {timeout: T});
        await question.answer('OK');
        expect((await answered).ok(), 'the removal of the picture').toBe(true);
        await expect(this.preview()).toBeHidden({timeout: T});
        await waitForJQueryIdle(this.page);
    }

    // ---- "OK"

    okButton() {
        return this.form().getByRole('button', {name: 'OK', exact: true});
    }

    /** Press "OK" and wait for the server's answer (200 for a refused save too: read the window). */
    async pressOk() {
        await waitForLegacyFormSettled(this.page, this.form());
        const answered = this.page.waitForResponse(gridOp('update-category'), {timeout: T});
        await this.okButton().click();
        const response = await answered;
        expect(response.ok(), 'the answer to "OK"').toBe(true);
    }

    /** Press "OK" on a window that saves: it closes and the list is drawn again. */
    async save() {
        await this.pressOk();
        await this.expectClosed();
    }

    /** Press "OK" on a window the server refuses: the form comes back with the reason under "Path". */
    async saveRefused() {
        await this.pressOk();
        await legacyAnswerApplied(this.page, 'categoryForm');
        await expect(this.fieldError('path')).toBeVisible({timeout: T});
        await this.expectOpen();
    }

    /**
     * Press "OK" on a form the browser refuses before sending anything:
     * the saves fired until `refusal` shows (the bound).
     *
     * @param {import('@playwright/test').Locator} refusal
     * @returns {Promise<number>}
     */
    async saveRefusedInPlace(refusal) {
        let sent = 0;
        const isSave = gridOp('update-category');
        const onRequest = (request) => {
            if (isSave(request)) sent += 1;
        };
        this.page.on('request', onRequest);
        try {
            await this.okButton().click();
            await expect(refusal).toBeVisible({timeout: T});
            await waitForJQueryIdle(this.page);
        } finally {
            this.page.off('request', onRequest);
        }
        return sent;
    }

    // ---- the ways out

    cancelLink() {
        return this.form().getByRole('link', {name: 'Cancel', exact: true});
    }

    /** Press "Cancel": the window closes. Returns what the browser asked on the way ([] as it should be). */
    async cancel() {
        return this.leave(() => this.cancelLink().click(), 'accept');
    }

    /**
     * Press the window's "Close", answering the browser's question.
     *
     * @param {'accept'|'dismiss'} answer 'accept' ("OK": the window closes)
     *   or 'dismiss' ("Cancel": it stays)
     * @returns {Promise<string[]>} the questions asked
     */
    async close(answer) {
        return this.leave(() => this.root().getByRole('button', {name: 'Close', exact: true}).first().click(), answer);
    }

    /** Press Escape, answering the browser's question; returns the questions asked. */
    async escape(answer) {
        return this.leave(() => this.page.keyboard.press('Escape'), answer); // lint-ok: escape the scenario presses it on the window itself
    }

    /** Leave the last-typed box: a change counts once its box has lost the focus. */
    async leaveBox() {
        await this.heading().click();
    }

    /** Run a way out, answer what the browser asks, and wait for the window to go or for the question. */
    async leave(action, answer) {
        const asked = [];
        const onDialog = (dialog) => {
            asked.push(dialog.message());
            (answer === 'accept' ? dialog.accept() : dialog.dismiss()).catch(() => {});
        };
        this.page.on('dialog', onDialog);
        try {
            await action();
            if (answer === 'accept') {
                await this.expectClosed();
            } else {
                await expect.poll(() => asked.length, {message: 'the browser asks', timeout: T}).toBeGreaterThan(0);
            }
        } finally {
            this.page.off('dialog', onDialog);
        }
        return asked;
    }
}

// ---------------------------------------------------------------------------
// "Delete" and "Confirm"
// ---------------------------------------------------------------------------

class QuestionWindow extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} name the window's heading: "Delete" or "Confirm"
     */
    constructor(page, name) {
        super(page);
        this.name = name;
    }

    /** The window, by its heading. */
    root() {
        return this.page.getByRole('dialog', {name: this.name, exact: true});
    }

    button(name) {
        return this.root().getByRole('button', {name, exact: true});
    }

    /** Press "OK" or "Cancel" and wait until the window is gone, past its clean-up. */
    async answer(name) {
        await this.button(name).click();
        await expect(this.root()).toHaveCount(0, {timeout: T});
        await pastLegacyModalCleanup(this.page);
    }
}

// ---------------------------------------------------------------------------
// The category picker
// ---------------------------------------------------------------------------

class CategoryPicker extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('@playwright/test').Locator | import('@playwright/test').Page} [scope]
     *   where the field sits (the Filters window); the page when absent
     */
    constructor(page, scope) {
        super(page);
        this.scope = scope || page;
    }

    /** The field labelled "Categories", tick boxes or typing box. */
    field() {
        return this.scope
            .locator('.pkpFormField')
            .filter({has: this.page.locator('.pkpFormFieldLabel, legend, label').filter({hasText: /^\s*Categories\b/})})
            .last();
    }

    /** The line under the label. */
    description() {
        return this.field().locator('.pkpFormField__description').first();
    }

    // ---- tick boxes

    /** Every tick box. */
    boxes() {
        return this.field().locator('input[type=checkbox]');
    }

    /** A tick box by its line ("Applied Science > Engineering"). */
    box(line) {
        return this.field().getByRole('checkbox', {name: line, exact: true});
    }

    /** The tick boxes as they stand, `{line, checked}`, in order. One read. */
    async read() {
        return this.boxes().evaluateAll((els) =>
            els.map((e) => {
                const box = /** @type {HTMLInputElement} */ (e);
                const label = box.closest('label') || (box.labels && box.labels[0]);
                return {line: label ? label.innerText.replace(/\s+/g, ' ').trim() : '', checked: box.checked};
            })
        );
    }

    /** The field holds exactly these tick boxes, in this order, with exactly `checked` ticked. */
    async expectBoxes(lines, checked = []) {
        await expect
            .poll(() => this.read(), {message: 'the "Categories" tick boxes', timeout: T})
            .toEqual(lines.map((line) => ({line, checked: checked.includes(line)})));
    }

    // ---- the typing box

    /** The typing box. */
    typingBox() {
        return this.field().locator('input.pkpAutosuggest__input');
    }

    /** The suggestions offered now. */
    options() {
        return this.page.locator('.autosuggest__results-item').filter({visible: true});
    }

    /** Type into the box, replacing what is there. */
    async type(text) {
        const box = this.typingBox();
        await box.click();
        await box.fill('');
        await box.pressSequentially(text, {delay: 30});
    }

    /**
     * Choose the offered suggestion reading `line`: its chip stands in the
     * field. The box keeps no letters: some left in it would add the first
     * suggestion at the next press (A30).
     */
    async choose(line) {
        await this.options().filter({hasText: whole(line)}).click();
        await expect(this.removeButton(line)).toBeVisible({timeout: T});
        await expect(this.typingBox()).toHaveValue('', {timeout: T});
    }

    /** The chips. */
    chips() {
        return this.field().locator('.pkpAutosuggest__selection');
    }

    /** Every chip's button ("Remove {line}"). */
    removeButtons() {
        return this.field().getByRole('button', {name: /^Remove /});
    }

    /** A chip's button. */
    removeButton(line) {
        return this.field().getByRole('button', {name: `Remove ${line}`, exact: true});
    }
}

// ---------------------------------------------------------------------------
// The visitor's side: a category's page, the "Browse" block
// ---------------------------------------------------------------------------

class CategoryPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {{word?: string, locale?: string}} [options]
     *   `word` the address word before "category" ("catalog"; "preprints" on
     *   a preprint server), `locale` a language segment for every address
     */
    constructor(page, contextPath, {word = 'catalog', locale = ''} = {}) {
        super(page);
        this.contextPath = contextPath;
        this.word = word;
        this.locale = locale;
    }

    /** A category's address by its path. */
    url(path, {locale} = {}) {
        const lang = locale === undefined ? this.locale : locale;
        return contextAddress(this.contextPath, lang, `/${this.word}/category/${path}`);
    }

    /** Open a category's page and wait for its heading; returns the response. */
    async goto(path, options = {}) {
        const response = await this.page.goto(this.url(path, options));
        await expect(this.heading()).toBeVisible({timeout: T});
        return response;
    }

    /** Reload and wait for the heading. */
    async reload() {
        await this.page.reload();
        await expect(this.heading()).toBeVisible({timeout: T});
    }

    /** The page's own part (below the site header). */
    root() {
        return this.page.locator('.page_catalog_category');
    }

    heading() {
        return this.root().getByRole('heading', {level: 1});
    }

    breadcrumb() {
        return this.root().locator('.cmp_breadcrumbs');
    }

    /** The breadcrumb's steps, each without its separator. */
    async crumbs() {
        const texts = await this.breadcrumb().locator('li').allInnerTexts();
        return texts.map((t) => flat(t).replace(/\s*\/\s*$/, ''));
    }

    /** A breadcrumb link by its words. */
    crumbLink(name) {
        return this.breadcrumb().getByRole('link', {name, exact: true});
    }

    /** The breadcrumb's links, in order. */
    crumbLinks() {
        return this.breadcrumb().getByRole('link');
    }

    /** The breadcrumb's last step (the category itself). */
    currentCrumb() {
        return this.breadcrumb().locator('li[aria-current="page"]');
    }

    /** The count line ("3 Items"; "3 Titles" on a press). */
    count() {
        return this.root().locator('.article_count, .monograph_count, .preprint_count').first();
    }

    /** The category's picture. */
    picture() {
        return this.root().locator('.about_section .cover img');
    }

    /** The picture's drawn and natural size, and whether it loaded. */
    async pictureSize() {
        return this.picture().evaluate((el) => {
            const img = /** @type {HTMLImageElement} */ (el);
            return {complete: img.complete, naturalWidth: img.naturalWidth, naturalHeight: img.naturalHeight, width: img.clientWidth, height: img.clientHeight};
        });
    }

    description() {
        return this.root().locator('.about_section .description');
    }

    /** The "Subcategories" part. */
    subcategories() {
        return this.root().locator('nav.subcategories');
    }

    subcategoryLinks() {
        return this.subcategories().getByRole('link');
    }

    /** The heading over the list ("All Items"; "All Books" on a press), found also when only a screen reader hears it. */
    listHeading(name = 'All Items') {
        return this.root().getByRole('heading', {name, exact: true});
    }

    /**
     * Whether the list's heading is drawn: the theme hides it by clipping
     * it to 1 px (`pkp_screen_reader`), its box keeping its size, so
     * `toBeVisible` passes either way. Read as what the window shows at the
     * middle of its box, which a clipped heading never is.
     */
    async listHeadingDrawn(name = 'All Items') {
        return this.listHeading(name).evaluate((el) => {
            el.scrollIntoView({block: 'center', behavior: 'instant'});
            const box = el.getBoundingClientRect();
            const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
            return !!hit && el.contains(hit);
        });
    }

    /** The listed items' summaries. */
    items() {
        return this.root().locator('.obj_article_summary, .obj_preprint_summary, .obj_monograph_summary');
    }

    /** The listed items' titles. */
    itemTitles() {
        return this.items().locator('.title');
    }

    /** A listed item by its title. */
    item(title) {
        return this.items().filter({has: this.page.locator('.title', {hasText: title})});
    }

    /** The heading over the list ("All Items"; "All Books" on a press). */
    listHeading() {
        return this.root().locator('h2.title');
    }

    /**
     * Whether the heading over the list is drawn, not merely there for a
     * screen reader (in a wide window the theme clips it away and puts it
     * beside the page; read once the page's stylesheets are in).
     */
    async listHeadingDrawn() {
        await this.stylesApplied();
        return this.listHeading().evaluate((el) => {
            const box = el.getBoundingClientRect();
            const style = getComputedStyle(el);
            return box.width > 1 && box.height > 1 && box.right > 0 && style.visibility === 'visible' && !/rect\(/.test(style.clip);
        });
    }

    /** The sentence in place of the list on a category with nothing published. */
    emptyLine(text = 'Nothing has been published in this category yet.') {
        return this.root().getByText(text, {exact: true});
    }

    /** What stands under a list of several pages; absent when one page holds it. */
    paging() {
        return this.root().locator('.cmp_pagination');
    }

    /** "Previous" or "Next" under the list (its name carries an icon, so it is matched by its text). */
    pageLink(label) {
        return this.paging().locator('a').filter({hasText: label});
    }

    /**
     * Open an address expected to answer the bare not-found page: the
     * status, its "404 Not Found" heading (the positive control), and no
     * site header and no link at all.
     */
    async expectBareNotFound(path, options = {}) {
        const response = await this.page.goto(this.url(path, options));
        expect(response && response.status(), `${this.url(path, options)} answers 404`).toBe(404);
        await expect(this.page.getByRole('heading', {level: 1})).toHaveText('404 Not Found');
        await expect(this.page.locator('header, .pkp_structure_head')).toHaveCount(0);
        await expect(this.page.locator('a')).toHaveCount(0);
    }
}

class BrowseBlock extends BasePage {
    /** The block in the sidebar. */
    root() {
        return this.page.locator('.pkp_structure_sidebar .block_browse');
    }

    /** The block's heading ("Browse"). */
    title() {
        return this.root().locator('.title').first();
    }

    /** The part under the line "Categories": the line and its list. */
    categories() {
        return this.submenu('Categories');
    }

    /** The line of plain text a list opens with ("Categories", "Series") and its links. */
    submenu(label) {
        return this.root().locator('li.has_submenu').filter({hasText: new RegExp(`^\\s*${esc(label)}\\b`)});
    }

    /** The links of a list ("Categories", "Series"), in order. */
    submenuLinks(label = 'Categories') {
        return this.submenu(label).locator(':scope > ul > li > a');
    }

    /** Every link of the block. */
    links() {
        return this.root().getByRole('link');
    }

    link(name) {
        return this.root().getByRole('link', {name, exact: true});
    }

    /** How a link is drawn: its colour and its left bar (once the page's stylesheets are in). */
    async look(name) {
        await this.stylesApplied();
        return this.link(name).evaluate((a) => {
            const s = getComputedStyle(a);
            return {color: s.color, barWidth: s.borderLeftWidth, barStyle: s.borderLeftStyle, barColor: s.borderLeftColor};
        });
    }

    /**
     * The names of the links drawn with a left bar (the marked ones). The
     * mark is the theme's CSS on the server's `li.current`, so the read waits
     * for the page's stylesheets first (`stylesApplied()`): read before the
     * theme's stylesheet lands, no link has a bar and this returns `[]`.
     */
    async markedNames() {
        await this.stylesApplied();
        return this.links().evaluateAll((as) =>
            as
                .filter((a) => {
                    const s = getComputedStyle(a);
                    return s.borderLeftStyle !== 'none' && parseFloat(s.borderLeftWidth) > 0;
                })
                .map((a) => (a.textContent || '').replace(/\s+/g, ' ').trim())
        );
    }

    /**
     * The category links as drawn, `[{name, indented}]` top to bottom:
     * `indented` for one that starts further right than the first (the
     * theme's CSS: read once the page's stylesheets are in; the marked
     * link's own bar and padding stand inside it).
     */
    async entries(label = 'Categories') {
        await this.stylesApplied();
        const drawn = await this.submenuLinks(label).evaluateAll((as) =>
            as.map((a) => ({name: (a.textContent || '').replace(/\s+/g, ' ').trim(), x: Math.round(a.getBoundingClientRect().x)}))
        );
        return drawn.map(({name, x}) => ({name, indented: x > drawn[0].x}));
    }
}

// ---------------------------------------------------------------------------
// {OMP} The press's "Browse Block" "Settings" window
// ---------------------------------------------------------------------------

class BrowseBlockSettings extends BasePage {
    /** The window "Browse Block". */
    root() {
        return this.page.getByRole('dialog', {name: 'Browse Block'}).last();
    }

    /**
     * Open the window from Settings › Website › "Plugins": the "Browse
     * Block" row's arrow, then its "Settings" link; waits for the boxes.
     *
     * @param {{openControls: (id: string) => Promise<import('@playwright/test').Locator>}} pluginsTab
     *   the Plugins tab (CustomContentPages.js `PluginsTab`), already open
     */
    async open(pluginsTab) {
        const controls = await pluginsTab.openControls('browseblockplugin');
        await controls.getByRole('link', {name: 'Settings', exact: true}).click();
        await expect(this.box('Categories')).toBeVisible({timeout: T});
        return this;
    }

    /** The group "Browse Possibilities". */
    group() {
        return this.root().getByRole('group', {name: 'Browse Possibilities'});
    }

    /** A box by its words ("New releases", "Categories", "Series"). */
    box(name) {
        return this.root().getByRole('checkbox', {name, exact: true});
    }

    /** Every box of the group as `{name, checked}`, in order. */
    async boxes() {
        return this.group()
            .locator('input[type=checkbox]')
            .evaluateAll((els) =>
                els.map((e) => {
                    const box = /** @type {HTMLInputElement} */ (e);
                    return {name: box.labels && box.labels[0] ? box.labels[0].innerText.trim() : '', checked: box.checked};
                })
            );
    }

    /** Press the window's "Close" or "Cancel" and wait for it to go. */
    async leave(control) {
        const pressed = this.root().getByRole(control === 'Cancel' ? 'link' : 'button', {name: control, exact: true}).first();
        await pressed.click();
        await expect(this.root()).toHaveCount(0, {timeout: T});
        await pastLegacyModalCleanup(this.page);
    }

    /** Press "Save": waits for the plugin grid's save answer and the window to close; returns the status. */
    async save() {
        const answered = this.page.waitForResponse(
            (r) => r.request().method() === 'POST' && /settings-plugin-grid\/manage/.test(r.url()) && /save=true/.test(r.url()),
            {timeout: T}
        );
        await this.root().getByRole('button', {name: 'Save', exact: true}).click();
        const response = await answered;
        await expect(this.root()).toHaveCount(0, {timeout: T});
        return response.status();
    }
}

// ---------------------------------------------------------------------------
// The workflow page that holds the "Categories" field
// ---------------------------------------------------------------------------

class PublicationEntryPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {{entry?: string, heading?: string}} [options] `entry` the side
     *   menu's page ("Issue", "Catalog Entry", "Preprint entry"), `heading` the word before it in the page's heading
     *   ("Publication"; "Preprint" on a preprint server)
     */
    constructor(page, contextPath, {entry = 'Issue', heading = 'Publication'} = {}) {
        super(page);
        this.contextPath = contextPath;
        this.entry = entry;
        this.headingWord = heading;
    }

    /** Open a submission's workflow from the editorial dashboard and wait for the side menu's "Publication". */
    async gotoWorkflow(submissionId) {
        await this.page.goto(workflowAddress(this.contextPath, submissionId));
        await expect(this.page.getByRole('link', {name: 'Publication', exact: true})).toBeVisible({timeout: T});
    }

    /** The heading of a publication page ("Publication: Catalog Entry"). */
    heading(name = this.entry) {
        return this.page.getByRole('heading', {name: `${this.headingWord}: ${name}`});
    }

    /**
     * Open a page of the open workflow's side menu ("Title & Abstract", this
     * page by default) and wait for its heading; the "Publication" group is
     * opened first when the entry is hidden.
     */
    async openPage(name = this.entry) {
        const link = this.page.getByRole('link', {name, exact: true}).first();
        if (!(await link.isVisible())) {
            await this.page.getByRole('link', {name: 'Publication', exact: true}).click();
        }
        await link.click();
        await expect(this.heading(name)).toBeVisible({timeout: T});
    }

    /** Open the workflow and this page. */
    async goto(submissionId) {
        await this.gotoWorkflow(submissionId);
        await this.openPage();
    }

    /** The page form's "Save". */
    saveButton() {
        return this.page.getByRole('button', {name: 'Save', exact: true});
    }

    /** Press "Save": waits for the publication's write (200) and the form's "Saved"; returns the answer. */
    async save() {
        const saved = this.page.waitForResponse(
            (r) => /\/publications\/\d+/.test(r.url()) && r.request().method() === 'POST',
            {timeout: T}
        );
        await this.saveButton().click();
        const response = await saved;
        await expect(this.page.locator('.pkpFormPage__status', {hasText: 'Saved'}).first()).toBeVisible({timeout: T});
        return response;
    }
}

module.exports = {
    UNSAVED_QUESTION,
    CategoriesTab,
    CategoryWindow,
    QuestionWindow,
    CategoryPicker,
    CategoryPage,
    BrowseBlock,
    BrowseBlockSettings,
    PublicationEntryPage,
    whole,
};
