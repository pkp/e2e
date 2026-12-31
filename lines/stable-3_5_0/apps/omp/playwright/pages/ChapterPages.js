// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/pages/ChapterPages.js
 *
 * A book's "Chapters" page in the workflow and a chapter's "Add Chapter" /
 * "Edit Chapter" window, as far as two suites use them: search-engine
 * metadata (spec:
 * lines/stable-3_5_0/docs/specs/U20-search-engine-metadata-and-analytics.md,
 * scenario 9) and DOIs (lines/stable-3_5_0/docs/specs/U45-dois.md,
 * scenarios 4, 5, 10 and 20). The names are those of `main`'s
 * apps/omp/playwright/pages/ChapterPages.js, the page object of Chapters &
 * work type, whose build on this version replaces this file with the whole
 * one.
 *
 * - ChaptersPage: the page itself, opened from the workflow's side menu (it
 *   shows the newest version, as the workflow does when it is opened).
 * - ChapterList: the older grid of chapters; a chapter's title is the link
 *   that opens its window, "Add Chapter" above the list opens an empty one.
 * - ChapterWindow: the window, its "Title" and "Chapter Page" boxes with
 *   the note a chapter with a DOI has, and "Save".
 *
 * DOM facts from the claim checks K4 of 2026-12-28 and K6 of 2026-12-30.
 */
const {expect} = require('@playwright/test');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {waitForLegacyFormSettled} = require('../../../../shared/playwright/support/legacy.js');

const T = 30_000;

const TEXT = {
    chapterPage: "Show this chapter on its own page and link to that page from the book's table of contents.",
    doiNote: '(This chapter will always be shown on its own page because it has a DOI.)',
};

/** A regex matching `text` exactly, whitespace around it allowed. */
function exactly(text) {
    return new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
}

class ChapterList {
    /** @param {import('@playwright/test').Page} page the workflow, open on "Chapters" */
    constructor(page) {
        this.page = page;
    }

    grid() {
        return this.page.locator('[id^="component-grid-users-chapter-chaptergrid"]').first();
    }

    /** Wait until the list has drawn (its heading is on screen). */
    async expectLoaded() {
        await expect(this.grid().locator('.header h4')).toHaveText(exactly('Chapters'), {timeout: T});
    }

    addChapterLink() {
        return this.grid().locator('.header a.pkp_linkaction_addChapter:visible');
    }

    /** Press "Add Chapter" and return its window, loaded and at rest. */
    async openAdd() {
        await this.addChapterLink().click();
        const window = new ChapterWindow(this.page, 'Add Chapter');
        await window.expectOpen();
        return window;
    }

    /** A chapter's title, the link that opens its window. */
    titleLink(title) {
        return this.grid().locator('a.pkp_linkaction_editChapter').filter({hasText: exactly(title)});
    }

    /** Press a chapter's title and return its window, loaded and at rest. */
    async openEdit(title) {
        await this.titleLink(title).click();
        const window = new ChapterWindow(this.page, 'Edit Chapter');
        await window.expectOpen();
        return window;
    }
}

class ChapterWindow {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} heading
     */
    constructor(page, heading) {
        this.page = page;
        this.heading = heading;
    }

    dialog() {
        return this.page.getByRole('dialog', {name: this.heading, exact: true});
    }

    form() {
        return this.dialog().locator('form#editChapterForm');
    }

    titleBox(locale = 'en') {
        return this.form().locator(`input[name="title[${locale}]"]`);
    }

    chapterPageBox() {
        return this.form().getByRole('checkbox', {name: TEXT.chapterPage, exact: true});
    }

    /** The sentence beside the "Chapter Page" box of a chapter that has a DOI. */
    doiNote() {
        return this.form().getByText(TEXT.doiNote, {exact: true});
    }

    saveButton() {
        return this.form().getByRole('button', {name: 'Save', exact: true});
    }

    /** The window has loaded its form, and nothing in it moves any more. */
    async expectOpen() {
        await expect(this.titleBox()).toBeVisible({timeout: T});
        await expect(this.saveButton()).toBeVisible({timeout: T});
        await waitForLegacyFormSettled(this.page, this.dialog());
    }

    /**
     * Press "Save": the chapter's write answers, the list draws the chapter
     * again (a press on the old row would be lost) and the window goes, its
     * 450 ms close slot waited out so that the next press opens a window.
     */
    async save() {
        const saved = this.page.waitForResponse(
            (r) => /update-chapter/i.test(r.url()) && r.request().method() === 'POST',
            {timeout: T}
        );
        const redrawn = this.page.waitForResponse((r) => /chapter-grid\/fetch-(grid|category)/i.test(r.url()), {timeout: T});
        await this.saveButton().click();
        expect((await saved).ok(), "the chapter's save").toBe(true);
        await redrawn;
        await expect(this.dialog()).toHaveCount(0, {timeout: T});
        await this.page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 500)));
    }
}

class ChaptersPage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {{appContext?: any}} [options]
     */
    constructor(page, contextPath, options = {}) {
        this.page = page;
        this.frame = new WorkflowPage(page, contextPath, options);
        this.list = new ChapterList(page);
    }

    /** Open the book's workflow and, in its side menu, "Chapters" (the newest version's). */
    async gotoEditorial(submissionId) {
        await this.frame.gotoEditorial(submissionId);
        await this.openFromMenu();
    }

    /** From an open workflow: "Publication" › "Chapters". */
    async openFromMenu() {
        await this.frame.selectPage('Chapters');
        await this.list.expectLoaded();
    }

    /** Add a chapter through "Add Chapter", its "Chapter Page" ticked or not, and wait for its line. */
    async addChapter(title, {chapterPage = false} = {}) {
        const window = await this.list.openAdd();
        await window.titleBox().fill(title);
        await window.chapterPageBox().setChecked(chapterPage);
        await window.save();
        await expect(this.list.titleLink(title)).toHaveCount(1, {timeout: T});
    }

    /** Tick a chapter's "Chapter Page", unticked until now, in its "Edit Chapter" window and save it. */
    async tickChapterPage(title) {
        const window = await this.list.openEdit(title);
        await expect(window.chapterPageBox()).not.toBeChecked();
        await window.chapterPageBox().check();
        await window.save();
    }
}

module.exports = {ChaptersPage, ChapterList, ChapterWindow, CHAPTER_TEXT: TEXT};
