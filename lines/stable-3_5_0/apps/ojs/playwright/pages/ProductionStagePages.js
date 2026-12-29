// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/pages/ProductionStagePages.js
 *
 * OJS-local Page Object for the Production stage (spec:
 * lines/stable-3_5_0/docs/specs/U33-production-stage.md). The stage's main
 * column has the Copyediting stage's shape (the notice box headed
 * "Notification", a file list as a heading, a description and a table, the
 * discussions list, the buttons above "Participants" on the right), so
 * `ProductionStagePage` extends `CopyeditingStagePage`
 * (`./CopyeditingStagePages.js`) and adds what is this stage's own:
 * - the landing (menu key `workflow_5`, heading "Workflow: Production") and
 *   the presses on the menu's stage entries;
 * - the one "Production Ready Files" list with its "Upload" button, which
 *   opens the upload wizard "Upload a Production Ready File" directly (no
 *   "Upload/Select Files" window here, Rule 4), and the "Download All
 *   Files" button under the list (a zip download);
 * - `discussions`, the "Production Discussions" list (the shared
 *   `TasksDiscussionsPages.js`);
 * - the two buttons "Schedule For Publication" (a shortcut to the "Title &
 *   Abstract" page, Rule 6) and "Back To Copyediting" (a decision, Rule 7),
 *   and the stage's own status texts.
 *
 * The decision wizard's helpers (`stepItems`, `recordDecision`,
 * `leaveCompletion`) are `CopyeditingStagePages.js`'s and serve "Back To
 * Copyediting" unchanged.
 *
 * After an older window has closed over the workflow, role queries find
 * nothing in it until the next navigation. What a test reads or presses on
 * the same page then goes by CSS here: the notice box, the menu's
 * stage entries, `expectListedAtOnce()`; every other read follows
 * `reland()`.
 */
const {expect} = require('@playwright/test');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {CopyeditingStagePage} = require('./CopyeditingStagePages.js');
const {uploadWizardDialog} = require('./ReviewStagePages.js');

/** The stage's `workflowMenuKey` (WORKFLOW_STAGE_ID_PRODUCTION = 5). */
const PRODUCTION_MENU_KEY = 'workflow_5';

const NOTICE_ASSIGN_GALLEYS = 'Assign a user to create galleys using the Assign link in the Participants list.';
const NOTICE_AWAITING_GALLEYS = 'Awaiting Galleys.';
const PRODUCTION_READY_FILES = 'Production Ready Files';
const PRODUCTION_DISCUSSIONS = 'Production Discussions';
const PRODUCTION_DESCRIPTION = 'These are the files that will be sent for publication';
const SCHEDULE_FOR_PUBLICATION = 'Schedule For Publication';
const BACK_TO_COPYEDITING = 'Back To Copyediting';
const PRODUCTION_NOT_INITIATED = 'The Production stage has not yet been initiated.';
const SUBMISSION_PUBLISHED = 'Submission published.';
const UPLOAD_WIZARD_TITLE = 'Upload a Production Ready File';
const TITLE_AND_ABSTRACT = 'Title & Abstract';

exports.PRODUCTION_MENU_KEY = PRODUCTION_MENU_KEY;
exports.NOTICE_ASSIGN_GALLEYS = NOTICE_ASSIGN_GALLEYS;
exports.NOTICE_AWAITING_GALLEYS = NOTICE_AWAITING_GALLEYS;
exports.PRODUCTION_READY_FILES = PRODUCTION_READY_FILES;
exports.PRODUCTION_DISCUSSIONS = PRODUCTION_DISCUSSIONS;
exports.PRODUCTION_DESCRIPTION = PRODUCTION_DESCRIPTION;
exports.SCHEDULE_FOR_PUBLICATION = SCHEDULE_FOR_PUBLICATION;
exports.BACK_TO_COPYEDITING = BACK_TO_COPYEDITING;
exports.PRODUCTION_NOT_INITIATED = PRODUCTION_NOT_INITIATED;
exports.SUBMISSION_PUBLISHED = SUBMISSION_PUBLISHED;
exports.UPLOAD_WIZARD_TITLE = UPLOAD_WIZARD_TITLE;
exports.TITLE_AND_ABSTRACT = TITLE_AND_ABSTRACT;

exports.ProductionStagePage = class ProductionStagePage extends CopyeditingStagePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page, contextPath);
        /** The "Production Discussions" list and its windows (Rule 5). */
        this.discussions = new DiscussionList(page, contextPath, {heading: PRODUCTION_DISCUSSIONS});
    }

    // ---------------------------------------------------------------------
    // Landing
    // ---------------------------------------------------------------------

    /** Open the submission's workflow at its "Production" entry (editorial view). */
    async gotoEditorial(submissionId) {
        await this.frame.gotoEditorial(submissionId, {menuKey: PRODUCTION_MENU_KEY});
        await this.frame.expectStageHeading('Production');
    }

    /** Open the submission's workflow at its "Production" entry in the author's view (My Submissions). */
    async gotoAuthor(submissionId) {
        await this.frame.gotoAuthor(submissionId, {menuKey: PRODUCTION_MENU_KEY});
        await this.frame.expectStageHeading('Production');
    }

    /**
     * Press a stage's entry in the workflow menu and wait for its heading.
     * By CSS, so it also works after an older window has closed over the
     * workflow.
     */
    async pressStageEntry(label) {
        const panel = this.page
            .locator('[role="dialog"]')
            .filter({has: this.page.locator('[data-cy="sidemodal-header"]')})
            .first();
        await panel.locator('nav a:visible').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).click();
        await expect(panel.locator('.pkp-modal-scroll-container h2').first()).toHaveText(`Workflow: ${label}`, {timeout: 30_000});
    }

    /** Select "Production" in the workflow menu, from another entry. */
    async selectProduction() {
        await this.pressStageEntry('Production');
    }

    /**
     * Leave the "Production" entry for "Copyediting" in the workflow menu and
     * come back: the notice box is asked for again (Rule 3c). A press on the
     * entry already open asks for nothing.
     */
    async reopenProduction() {
        await this.pressStageEntry('Copyediting');
        await this.pressStageEntry('Production');
    }

    // ---------------------------------------------------------------------
    // The main column
    // ---------------------------------------------------------------------

    /** The main column holds these texts, in this order, the first at its very top. */
    async expectMainColumnInOrder(texts) {
        const escaped = texts.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+'));
        await expect(this.mainColumn()).toHaveText(new RegExp(`^\\s*${escaped.join('[\\s\\S]*')}`), {timeout: 30_000});
    }

    /** The entry of a submission that is not at Production: "The Production stage has not yet been initiated." (Rule 7b) */
    async expectNotInitiated() {
        await this.frame.expectStatus(PRODUCTION_NOT_INITIATED);
    }

    // ---------------------------------------------------------------------
    // "Production Ready Files" (Rule 4)
    // ---------------------------------------------------------------------

    /** The "Upload" button above "Production Ready Files" (the stage's only "Upload"). */
    uploadButton() {
        return this.frame.primaryColumn().getByRole('button', {name: 'Upload', exact: true});
    }

    /**
     * Press "Upload": the wizard "Upload a Production Ready File" opens on
     * its first step. Returns the wizard dialog for its title and steps.
     */
    async openUploadWizard() {
        await this.uploadButton().click();
        const wizard = uploadWizardDialog(this.page);
        await expect(wizard.getByRole('tab', {name: '1. Upload File'})).toBeVisible({timeout: 30_000});
        return wizard;
    }

    /** The finished upload is in the list on the same page, the wizard just closed (read by CSS). */
    async expectListedAtOnce(name) {
        await expect(this.mainColumn().locator('table tbody tr').filter({hasText: name})).toBeVisible({timeout: 30_000});
    }

    /** The "Download All Files" button under the list (there only while the list holds a file). */
    downloadAllButton() {
        return this.frame.primaryColumn().getByRole('button', {name: 'Download All Files', exact: true});
    }

    /**
     * Press "Download All Files": one zip downloads. Returns the download's
     * suggested file name ("<id>--production-ready-files.zip").
     */
    async downloadAll() {
        const [download] = await Promise.all([
            this.page.waitForEvent('download', {timeout: 30_000}),
            this.downloadAllButton().click(),
        ]);
        return download.suggestedFilename();
    }

    // ---------------------------------------------------------------------
    // The buttons (Rules 6–7)
    // ---------------------------------------------------------------------

    /**
     * Press "Schedule For Publication": the "Title & Abstract" page opens
     * under the workflow's "Publication" group (no decision is recorded;
     * `selectProduction()` returns to the entry).
     */
    async pressScheduleForPublication() {
        await this.frame.pressShortcutToPage(SCHEDULE_FOR_PUBLICATION, TITLE_AND_ABSTRACT);
        await this.frame.expectSelected(TITLE_AND_ABSTRACT);
    }

    /** Any recommendation control on the open entry ("Recommend…" buttons; register A1). */
    recommendationControls() {
        return this.frame.dialog().getByRole('button', {name: /^\s*recommend/i});
    }
};
