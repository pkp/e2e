// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/pages/ChapterPages.js
 *
 * A book's "Chapters" page in the workflow and a chapter's "Edit Chapter"
 * window, as far as the search-engine metadata suite uses them (spec:
 * lines/stable-3_5_0/docs/specs/U20-search-engine-metadata-and-analytics.md,
 * scenario 9). The names are those of `main`'s
 * apps/omp/playwright/pages/ChapterPages.js, the page object of Chapters &
 * work type, whose build on this version replaces this file with the whole
 * one.
 *
 * - ChapterList: the older grid of chapters; a chapter's title is the link
 *   that opens its window.
 * - ChapterWindow: the "Edit Chapter" window, its "Chapter Page" box with
 *   the note a chapter with a DOI has, and "Save".
 *
 * DOM facts from the claim check K4 of 2026-12-28.
 */
const {expect} = require('@playwright/test');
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

module.exports = {ChapterList, ChapterWindow, CHAPTER_TEXT: TEXT};
