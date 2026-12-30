// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/pages/SubmissionFilesPages.js
 *
 * Submission files on a preprint server of stable-3_5_0 (feature U36, spec
 * lines/stable-3_5_0/docs/specs/U36-submission-files.md), OPS-only by design
 * (PRINCIPLES M1): a preprint server has no workflow file lists (register
 * OPS1), so the feature shows only through a galley on the publication's
 * "Galleys" page and a discussion's "Attached Files". The upload wizard and
 * the "Information Center" window are the shared
 * `SubmissionFilesPages.js`', the discussion's form and its files list the
 * shared `TasksDiscussionsPages.js`'; this file carries the rest of S11.
 *
 * Surfaces:
 * - the workflow file lists and their controls a journal or press shows,
 *   read for the absence assertions: the list tables by title, "Upload" and
 *   "Upload/Select Files";
 * - the "Galleys" page, on top of the shared `GalleyManager`: "Add galley"
 *   with its window, a galley's name, pressed for its file or found to
 *   fetch none;
 * - the "Information Center" window that refuses its reader.
 *
 * DOM facts (.reports/U36-stable-3_5_0/screen-notes.md, ccK1, ccK2, tops):
 * the "Add galley" window is headed "Create New Galley" around
 * `form#preprintGalleyForm`; its "Save" closes it and the upload wizard
 * opens in its place. A galley's name is a link (`target="_blank"`) only
 * while the galley has a file, else plain text.
 */
const {expect} = require('@playwright/test');
const {GalleyManager} = require('../../../../shared/playwright/pages/GalleysPages.js');
const {captureDownload} = require('../../../../shared/playwright/pages/SubmissionFilesPages.js');
const {waitForLegacyFormSettled, legacyLoadsSettled} = require('../../../../shared/playwright/support/legacy.js');

/** Every workflow file list a journal or press shows (Rule 1; the stage specs). */
const WORKFLOW_FILE_LISTS = [
    'Submission Files',
    'Files for Review',
    'Revisions Uploaded',
    'Draft Files',
    'Copyedited Files',
    'Production Ready Files',
];

exports.WORKFLOW_FILE_LISTS = WORKFLOW_FILE_LISTS;

/** Collapse whitespace. */
function flat(text) {
    return (text || '').replace(/\s+/g, ' ').trim();
}

exports.GalleyFilesPage = class GalleyFilesPage extends GalleyManager {
    // ---------------------------------------------------------------------
    // The workflow file lists (absence reads; OPS1)
    // ---------------------------------------------------------------------

    /** A workflow file list anywhere in the panel, by its title. */
    fileList(title) {
        return this.frame.dialog().getByRole('table', {name: title, exact: true});
    }

    /** A list's "Upload" button anywhere in the panel. */
    uploadButton() {
        return this.frame.dialog().getByRole('button', {name: 'Upload', exact: true});
    }

    /**
     * No workflow file list, no "Upload" and no "Upload/Select Files" on the
     * open panel: every list title by its table and by its text. The caller
     * pairs it with the panels that did render (`expectPanels()`).
     */
    async expectNoFileLists() {
        for (const title of WORKFLOW_FILE_LISTS) {
            await expect(this.fileList(title)).toHaveCount(0);
            await expect(this.frame.dialog().getByText(title, {exact: true})).toHaveCount(0);
        }
        await expect(this.uploadButton()).toHaveCount(0);
        await expect(this.page.getByText('Upload/Select Files')).toHaveCount(0);
    }

    // ---------------------------------------------------------------------
    // The "Galleys" page (Actors row "A galley's file")
    // ---------------------------------------------------------------------

    /** Select "Galleys" in the open workflow's side menu; the list is in. */
    async select() {
        await this.frame.selectPage('Galleys');
        await expect(this.rows().first()).toBeVisible({timeout: 30_000});
    }

    /** "Add galley" above the list. */
    addButton() {
        return this.frame.dialog().locator('[data-cy="galley-manager"]').getByRole('button', {name: 'Add galley', exact: true});
    }

    /** The "Add galley" window's form. */
    galleyForm() {
        return this.page.locator('form#preprintGalleyForm');
    }

    /** "Galley Label" in that form (its section's title; the box itself is described by a hint). */
    galleyLabelBox() {
        return this.galleyForm().locator('input[name="label"]');
    }

    /**
     * Press "Add galley", type `label` in "Galley Label" and press "Save":
     * the window closes. The upload wizard that follows is the caller's.
     */
    async addGalley(label) {
        await this.addButton().click();
        await expect(this.galleyForm()).toBeVisible({timeout: 30_000});
        await waitForLegacyFormSettled(this.page, this.galleyForm());
        await expect(this.galleyForm().getByText(/^\s*Galley Label\s*\*?\s*$/).first()).toBeVisible();
        await this.galleyLabelBox().fill(label);
        await this.galleyForm().getByRole('button', {name: 'Save', exact: true}).click();
        await expect(this.galleyForm()).toHaveCount(0, {timeout: 30_000});
    }

    /** A galley's name when it links to a file. */
    nameLink(label) {
        return this.row(label).getByRole('link', {name: label, exact: true});
    }

    /** Press a galley's name: its file downloads. */
    async download(label) {
        const {download} = await captureDownload(this.page, () => this.nameLink(label).click());
        return download;
    }

    /**
     * Press `without`'s name, then `withFile`'s: one file downloads and one
     * tab opens, both the second's. Returns that download.
     */
    async expectNameFetchesNone(without, withFile) {
        const context = this.page.context();
        /** @type {string[]} */
        const opened = [];
        const note = () => opened.push('tab');
        context.on('page', note);
        try {
            await expect(this.row(without)).toBeVisible();
            await expect(this.nameLink(without)).toHaveCount(0);
            await this.row(without).getByText(without, {exact: true}).click();
            const download = await this.download(withFile);
            expect(opened, `only "${withFile}" opens a file`).toHaveLength(1);
            return download;
        } finally {
            context.off('page', note);
        }
    }

    // ---------------------------------------------------------------------
    // The refused "Information Center" (Actors row 4)
    // ---------------------------------------------------------------------

    /**
     * The window titled "Information Center: {name}" holds `sentence` and
     * nothing else: under its title the sentence is its whole text, with no
     * tab and no table. Settled: the window's own load has answered.
     */
    async expectInformationRefused(name, sentence) {
        const title = `Information Center: ${name}`;
        const win = this.page.getByRole('dialog', {name: title, exact: true});
        await expect(win.getByText(sentence, {exact: true})).toBeVisible({timeout: 30_000});
        await legacyLoadsSettled(this.page);
        await expect
            .poll(async () => flat(await win.innerText()).split(title).pop().trim(), {
                message: 'what the window holds under its title',
            })
            .toBe(sentence);
        await expect(win.getByRole('tab')).toHaveCount(0);
        await expect(win.getByRole('table')).toHaveCount(0);
    }
};
