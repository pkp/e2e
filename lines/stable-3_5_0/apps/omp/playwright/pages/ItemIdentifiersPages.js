// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/pages/ItemIdentifiersPages.js
 *
 * The press's own half of the Identifiers feature (spec:
 * lines/stable-3_5_0/docs/specs/U44-identifiers.md): the windows of a
 * chapter, a publication format and a format's file, whose "Identifiers" tab
 * is the shared `LegacyIdentifiersWindow` (IdentifiersPages.js), and the
 * windows that approve a format or a file.
 *
 * - ItemWindows: opens those windows from the workflow's "Chapters" and
 *   "Publication Formats" pages, and the approval windows from the rows.
 * - ApprovalWindow: "Format Approval" / "Approve Proof" with its URN area.
 * - urnTable: the confirmation window's table as data.
 * - bookFormatBlocks: the book page's lines about its publication formats.
 *
 * A window is left by its own "Save", "Cancel" or "OK" and the list under it
 * is then drawn again; every opener waits for the list to come to rest first.
 *
 * DOM facts: the claim check of 2026-12-30 (K1/lib.js, K4/k4.js under
 * shared/playwright/checks/U44-stable-3_5_0/).
 */
const {expect} = require('@playwright/test');
const {waitForJQueryIdle, waitForLegacyFormSettled} = require('../../../../shared/playwright/support/legacy.js');
const {
    LegacyIdentifiersWindow,
    pastCloseWindow,
    publishUrnTable,
} = require('../../../../shared/playwright/pages/IdentifiersPages.js');
const {ChapterList, ChapterWindow} = require('./ChapterPages.js');
const {PublicationFormatsPage, StatusWindow, TEXT} = require('./PublicationFormatPages.js');

const T = 30_000;

/** The workflow pages that list the items, by their menu label, with their address key. */
const PAGE_KEYS = {
    Chapters: 'publication_chapters',
    'Publication Formats': 'publication_publicationFormats',
};

/** The request "OK" sends, by the approval window's title. */
const APPROVAL_REQUEST = {
    'Format Approval': /set-approved/,
    'Format Availability': /set-available/,
    'Approve Proof': /set-proof-file-completion/,
};

class ItemWindows {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('../../../../shared/playwright/pages/WorkflowPage.js').WorkflowPage} frame the workflow panel
     */
    constructor(page, frame) {
        this.page = page;
        this.frame = frame;
        this.chapters = new ChapterList(page);
        this.formats = new PublicationFormatsPage(page, frame.contextPath);
    }

    // --- the two pages ------------------------------------------------------

    /**
     * Open a monograph's "Chapters" or "Publication Formats" page by its
     * address (the newest version's).
     *
     * @param {number} submissionId
     * @param {'Chapters'|'Publication Formats'} label
     */
    async open(submissionId, label) {
        await this.frame.gotoEditorial(submissionId, {menuKey: PAGE_KEYS[label]});
        await this.frame.expectPageHeading(label);
        await this.listAtRest(label);
    }

    /** On the open workflow, choose the page in the side menu unless it is the one shown. */
    async show(label) {
        const heading = (await this.frame.heading().innerText()).trim();
        if (heading !== `Publication: ${label}`) {
            await this.frame.selectPage(label);
        }
        await this.listAtRest(label);
    }

    /** The page's list is drawn and asks for nothing more. */
    async listAtRest(label) {
        if (label === 'Chapters') {
            await expect(this.chapters.grid()).toBeVisible({timeout: T});
        } else {
            await this.formats.expectLoaded();
        }
        await waitForJQueryIdle(this.page);
    }

    // --- an item's window -----------------------------------------------------

    /** The open tabbed window, by its title. */
    window(title) {
        return this.page.getByRole('dialog', {name: title, exact: true});
    }

    /**
     * Open the window of a chapter (by title), a format (by name) or a
     * format's file (by the format's name), on its first tab, that tab
     * loaded.
     *
     * @param {'chapter'|'format'|'file'} kind
     * @param {string} name
     */
    async openWindow(kind, name) {
        let title;
        if (kind === 'chapter') {
            await this.show('Chapters');
            await this.chapters.titleLink(name).click();
            title = 'Edit Chapter';
        } else {
            await this.show('Publication Formats');
            const row = kind === 'format' ? this.formats.formatRow(name) : this.fileRow(name);
            await this.formats.pressRowEntry(row, 'Edit');
            title = kind === 'format' ? 'Edit' : 'Edit a file';
        }
        const win = new LegacyIdentifiersWindow(this.page, this.window(title));
        await win.currentTabLoaded();
        return win;
    }

    /** Open an item's window, then its "Identifiers" tab. */
    async openIdentifiers(kind, name) {
        const win = await this.openWindow(kind, name);
        await win.openIdentifiersTab();
        return win;
    }

    /** The one file under a format. */
    fileRow(format) {
        return this.formats.fileRows(format);
    }

    /** Press "Add Chapter"; returns the window, its form drawn. */
    async openAddChapter() {
        await this.show('Chapters');
        await this.chapters.grid().getByRole('link', {name: 'Add Chapter', exact: true}).click();
        const form = new ChapterWindow(this.page, 'Add Chapter');
        await form.expectOpen();
        return new LegacyIdentifiersWindow(this.page, form.dialog());
    }

    /** Press "Add publication format"; returns the window, its form drawn. */
    async openAddFormat() {
        await this.show('Publication Formats');
        const form = await this.formats.openAdd();
        const win = new LegacyIdentifiersWindow(this.page, this.window(TEXT.add));
        await waitForLegacyFormSettled(this.page, form.dialog());
        return win;
    }

    /** Leave a window from its first tab with that form's "Cancel". */
    async cancelWindow(win) {
        await win.dialog.getByRole('link', {name: 'Cancel', exact: true}).filter({visible: true}).click();
        await win.expectClosed();
    }

    // --- approving --------------------------------------------------------------

    /**
     * Press a status link in a format's or its file's row and return the
     * window it opens.
     *
     * @param {'format'|'file'} kind
     * @param {string} name the format's name
     * @param {string} [link] "Awaiting Approval", "Approved" or "Not Available"
     */
    async openApproval(kind, name, link = 'Awaiting Approval') {
        await this.show('Publication Formats');
        const title = kind === 'file' ? 'Approve Proof' : link === 'Not Available' ? 'Format Availability' : 'Format Approval';
        await this.formats.rowLink(this.approvalRow(kind, name), link).click();
        const win = new ApprovalWindow(this.page, title);
        await win.expectOpen();
        await waitForLegacyFormSettled(this.page, win.dialog());
        return win;
    }

    approvalRow(kind, name) {
        return kind === 'file' ? this.fileRow(name) : this.formats.formatRow(name);
    }

    /** A format's or its file's row reads `status` ("Approved", "Available", …). */
    async expectStatus(kind, name, status) {
        await expect(this.formats.rowLink(this.approvalRow(kind, name), status)).toBeVisible({timeout: T});
    }
}

class ApprovalWindow extends StatusWindow {
    /** The window's area headed "URN". */
    urnArea() {
        return this.dialog().locator('[id^="pubIdURNFormArea"]');
    }

    /** The box that assigns the URN on "OK". */
    assignBox() {
        return this.dialog().locator('input[name="assignURN"]');
    }

    /** "OK": the approval answers, the window closes and the row is drawn again. */
    async ok() {
        const answered = this.page.waitForResponse(
            (r) => APPROVAL_REQUEST[this.title].test(r.url()) && r.request().method() === 'POST',
            {timeout: T}
        );
        await this.okButton().click();
        expect((await answered).ok(), `"${this.title}" answers`).toBe(true);
        await this.expectClosed();
    }

    async expectClosed() {
        await expect(this.dialog()).toHaveCount(0, {timeout: T});
        await waitForJQueryIdle(this.page);
        await pastCloseWindow(this.page);
    }
}

/**
 * The confirmation window's table as `{item, urn, warned}` rows, sorted by
 * item and URN: the app orders formats and files differently from run to run.
 *
 * @param {import('@playwright/test').Locator} dialog
 */
async function urnTable(dialog) {
    const rows = await publishUrnTable(dialog)
        .locator('tbody tr')
        .evaluateAll((trs) =>
            trs.map((tr) => {
                const cells = [...tr.querySelectorAll('td')];
                const text = (td) => ((td && td.textContent) || '').replace(/\s+/g, ' ').trim();
                return {item: text(cells[1]), urn: text(cells[0]), warned: !!tr.querySelector('.fa-exclamation-triangle')};
            })
        );
    return sortedRows(rows);
}

/** Rows of that table in the order `urnTable()` returns them. */
function sortedRows(rows) {
    const key = (r) => `${r.item} ${r.urn}`;
    return [...rows].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0));
}

/** The book page's blocks about its publication formats, one per format shown. */
function bookFormatBlocks(page) {
    return page.locator('.obj_monograph_full .item.publication_format');
}

module.exports = {ItemWindows, ApprovalWindow, urnTable, sortedRows, bookFormatBlocks};
