// @ts-check
/**
 * @file lines/stable-3_5_0/shared/playwright/pages/GalleysPages.js
 *
 * The workflow's "Galleys" page on stable-3_5_0 (`[data-cy="galley-manager"]`),
 * shared by the OJS and OPS suites (a press has "Publication Formats"
 * instead), as far as U15 scenario 14 needs it: a row's "More Actions" ›
 * "Change File" with the upload wizard walked to its end, and "Delete" with
 * its dialog. Cut from `main`'s file of the same name; the rest comes with
 * the build of Galleys.
 *
 * App-neutral (PRINCIPLES M2): the strings are lib/pkp's and the
 * ui-library's. Rows are read with CSS inside the table, not role queries,
 * because the workflow dialog stays aria-hidden for a moment after a window
 * closes (patterns.md pitfall 4), and an absence read there would pass
 * falsely.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('./BasePage.js');
const {pastCloseWindow} = require('./HostedJournalsPages.js');
const {UploadWizard} = require('./SubmissionFilesPages.js');

/** The upload wizard's title when "Change File" opens it. */
const UPLOAD_TITLE = 'Upload a File Ready for Publication';

/** The "Delete" dialog's question. */
const DELETE_QUESTION = 'Are you sure you wish to delete this item? This action cannot be undone.';

/** The workflow's read of the version shown, whose answer holds the galleys the list draws. */
const VERSION_READ = /\/api\/v1\/submissions\/\d+\/publications\/\d+(\?|$)/;

/** A whole-text matcher (ignores the padding around it). */
function whole(text) {
    return new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\s*$`);
}

exports.GalleyManager = class GalleyManager extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('./WorkflowPage.js').WorkflowPage} frame
     */
    constructor(page, frame) {
        super(page);
        this.frame = frame;
    }

    /** Open a submission's "Galleys" page (editorial view). */
    async open(submissionId) {
        await this.frame.gotoEditorial(submissionId);
        await this.frame.selectPage('Galleys');
        await expect(this.table()).toBeVisible({timeout: 30_000});
        await expect(this.table().locator('tbody tr').first()).toBeVisible({timeout: 30_000});
    }

    table() {
        return this.frame.dialog().locator('[data-cy="galley-manager"]').first().locator('table');
    }

    /** The galley rows (the empty list's row is a single spanning cell). */
    rows() {
        return this.table().locator('tbody tr').filter({hasNot: this.page.locator('td[colspan]')});
    }

    /** A galley's row by its whole label ("PDF" never matches "PDF2"). */
    row(label) {
        return this.rows().filter({has: this.page.locator('td').first().filter({hasText: whole(label)})});
    }

    /** Assert the labels the list shows, in any order (seeded galleys share one position). */
    async expectLabels(labels) {
        await expect(this.rows()).toHaveCount(labels.length, {timeout: 30_000});
        for (const label of labels) {
            await expect(this.row(label)).toHaveCount(1);
        }
    }

    /** Pick an item of a row's "More Actions". */
    async choose(label, item) {
        await this.row(label).locator('button[aria-label="More Actions"], button').filter({visible: true}).last().click();
        await this.page.getByRole('menuitem', {name: item, exact: true}).click();
    }

    /**
     * Run `close`, which closes the upload wizard, and return once the list
     * shows what the closing reloaded: the workflow then reads the version
     * again, with nothing on screen that marks it.
     *
     * @param {() => Promise<void>} close
     */
    async listReloadedAfter(close) {
        /** @type {import('@playwright/test').Request[]} */
        const reloads = [];
        const note = (/** @type {import('@playwright/test').Request} */ r) => {
            if (r.method() === 'GET' && VERSION_READ.test(r.url())) reloads.push(r);
        };
        this.page.on('request', note);
        try {
            await close();
            await expect
                .poll(() => reloads.length, {message: 'the closed wizard has the version read again', timeout: 30_000})
                .toBeGreaterThan(0);
        } finally {
            this.page.off('request', note);
        }
        const response = await reloads[reloads.length - 1].response();
        await response?.finished();
        await pastCloseWindow(this.page);
    }

    /**
     * A row's "Change File": the wizard's three steps with `file`, "Complete".
     *
     * @param {string} label the galley
     * @param {{name: string, mimeType: string, buffer: Buffer}} file
     */
    async changeFile(label, file) {
        await this.choose(label, 'Change File');
        const wizard = new UploadWizard(this.page, UPLOAD_TITLE);
        await wizard.expectOpen();
        await this.listReloadedAfter(() => wizard.uploadOne({file, name: file.name}));
    }

    /** A row's "Delete", confirmed with "OK": the call answers and the row goes. */
    async deleteGalley(label) {
        await this.choose(label, 'Delete');
        const dialog = this.page.getByRole('dialog', {name: 'Delete', exact: true});
        await expect(dialog).toContainText(DELETE_QUESTION, {timeout: 30_000});
        const answered = this.page.waitForResponse(
            (r) => r.url().includes('delete-galley') && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await dialog.getByRole('button', {name: 'OK', exact: true}).click();
        expect((await answered).ok(), 'the galley\'s delete').toBe(true);
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await expect(this.row(label)).toHaveCount(0, {timeout: 30_000});
    }
};
