// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/pages/ProductionStagePages.js
 *
 * The Production stage entry on a preprint server of stable-3_5_0 (feature
 * U33, spec lines/stable-3_5_0/docs/specs/U33-production-stage.md), OPS-only
 * by design (PRINCIPLES M1): what the "Production" entry shows once open, on
 * top of the shared `WorkflowPage` frame, plus the same discussions list on
 * the last page of the Author's "Preprint" group.
 *
 * Surfaces:
 * - the main column: the language line, then the "Discussions" list (the
 *   shared `DiscussionList`); the right-hand column: the stage's buttons
 *   ("Post the preprint", "Decline Submission", "Revert Decline", "Delete")
 *   above "Participants";
 * - what a journal or press has and a preprint server never shows (register
 *   OPS1), read for the absences: the "Production Ready Files" list with its
 *   "Upload", and the galley and press notices;
 * - a participant's row on "Participants" with its "Only allowed to recommend
 *   an editorial decision" mark, and its "Edit Assignment" window;
 * - for *Editorial decision recording* (U34) and *Submission files* (U36),
 *   whose suites use this file too: the discussions panel and its "Add
 *   discussion", the "Notifications" list, a letter's text and the
 *   "Recommendation" box, named as in `main`'s file.
 *
 * DOM facts (.reports/U33-stable-3_5_0/screen-notes.md): the highlighted
 * button carries `bg-primary`; the discussions list is an older grid under a
 * level-4 heading, loaded after the page, so what a stage shows is read with
 * `WorkflowPage.expectStagePanels()`, which waits for it.
 */
const {expect} = require('@playwright/test');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {DiscussionList} = require('../../../../shared/playwright/pages/TasksDiscussionsPages.js');
const {waitForJQueryIdle, waitForLegacyFormSettled} = require('../support/legacy.js');

/** The preprint server's Production-stage `workflowMenuKey`. */
const PRODUCTION_MENU_KEY = 'workflow_5';

/** The discussions list's heading, and the name of the Author's page that holds it. */
const DISCUSSIONS_PANEL = 'Discussions';

/** The right-hand column's heading. */
const PARTICIPANTS_PANEL = 'Participants';

/** What a journal's or a press's Production entry reads and this one never does (Rules 1, 3e; OPS1). */
const JOURNAL_TEXTS = [
    'Production Ready Files',
    'These are the files that will be sent for publication',
    'Assign a user to create galleys using the Assign link in the Participants list.',
    'Awaiting Galleys.',
    'Awaiting approval.',
    'Catalog Management',
];

/** The participant row's mark of an assignment limited to recommendations. */
const RECOMMEND_ONLY_MARK = 'Only allowed to recommend an editorial decision';

exports.PRODUCTION_MENU_KEY = PRODUCTION_MENU_KEY;
exports.DISCUSSIONS_PANEL = DISCUSSIONS_PANEL;
exports.PARTICIPANTS_PANEL = PARTICIPANTS_PANEL;

exports.ProductionStagePage = class ProductionStagePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {{appContext?: any}} [options]
     */
    constructor(page, contextPath, options = {}) {
        this.page = page;
        /** The shared workflow frame, with the preprint server's "Preprint" group label. */
        this.frame = new WorkflowPage(page, contextPath, {
            appContext: options.appContext,
            labels: {publicationGroup: 'Preprint'},
        });
        /** The stage's discussions list, read where the page stands. */
        this.discussions = new DiscussionList(page, contextPath, {heading: DISCUSSIONS_PANEL});
    }

    /** Open the editorial view straight at the "Production" entry. */
    async gotoProduction(submissionId) {
        await this.frame.gotoEditorial(submissionId, {menuKey: PRODUCTION_MENU_KEY});
        await this.frame.expectStageHeading('Production');
    }

    // ---------------------------------------------------------------------
    // The panels (Rules 1, 3e, 8c; OPS1)
    // ---------------------------------------------------------------------

    /** The main column opens with "Current Submission Language: {language}" (Rule 1). */
    async expectLanguageLineFirst(language) {
        await expect(this.frame.primaryColumn().locator(':scope > *').first()).toHaveText(
            new RegExp(`^\\s*Current Submission Language:\\s*${language}\\s*$`),
            {timeout: 30_000}
        );
    }

    /**
     * The entry shows "Discussions", loaded, and "Participants", preceded by
     * `above` ("Status" on a posted preprint), and no other panel or box.
     */
    async expectPanels(above = []) {
        await this.discussions.expectOpen();
        await this.frame.expectStagePanels([...above, DISCUSSIONS_PANEL, PARTICIPANTS_PANEL]);
    }

    /**
     * The "Discussions" panel (main column, or the Author's page): an older
     * grid with no table name, found by its frame. `discussions.expectOpen()`
     * also waits for its heading and its rows.
     */
    discussionsPanel() {
        return this.discussions.root();
    }

    /** The panel's "Add discussion", a link on this version. */
    discussionsAddButton() {
        return this.discussions.addLink();
    }

    /**
     * The "Notifications" list a journal's Author reads the decision
     * letters on (U34 Side effects), found by its heading at any level: an
     * absence read on a preprint server, whose Author pages list no letter.
     * `main`'s body: no 3.5 suite has run it yet.
     */
    notificationsHeading() {
        return this.frame.dialog().getByRole('heading', {name: 'Notifications', exact: true});
    }

    /**
     * Any text in the panel carrying a letter's subject (an absence read
     * here). `main`'s body: no 3.5 suite has run it yet.
     */
    letterText(subject) {
        return this.frame.dialog().getByText(subject);
    }

    /**
     * No file list, no "Upload" and none of the journal's or press's notices.
     * An absence read: call it after `expectPanels()`, which waits for the
     * entry's last panel.
     */
    async expectNoJournalSurfaces() {
        for (const text of JOURNAL_TEXTS) {
            await expect(this.frame.dialog().getByText(text)).toHaveCount(0);
        }
        await expect(this.frame.primaryColumn().getByRole('button', {name: 'Upload'})).toHaveCount(0);
    }

    // ---------------------------------------------------------------------
    // The buttons (Rules 1, 6, 8c, 9–11)
    // ---------------------------------------------------------------------

    /** One of the stage's buttons by its exact label. */
    decisionButton(label) {
        return this.frame.actionButton(label);
    }

    /** The stage's buttons are exactly these, in this order, above "Participants" (auto-waited). */
    async expectDecisionButtons(labels) {
        await expect.poll(() => this.frame.actionButtonLabels(), {timeout: 30_000}).toEqual(labels);
        await this.frame.expectButtonsAboveParticipants(labels);
    }

    /** The highlighted button (class `bg-primary`). */
    async expectHighlighted(label) {
        await expect(this.decisionButton(label)).toHaveClass(/\bbg-primary\b/, {timeout: 30_000});
    }

    async expectNotHighlighted(label) {
        await expect(this.decisionButton(label)).not.toHaveClass(/\bbg-primary\b/, {timeout: 30_000});
    }

    /** Any recommendation control on the panel, button or link (an absence read; register A1). */
    recommendationControls() {
        return this.frame.dialog().locator('button, a').filter({hasText: /recommend/i});
    }

    /**
     * The "Recommendation" box a journal's review round shows a recommending
     * editor (an absence read here: a preprint server records no
     * recommendations), found by its heading at any level. `main`'s body: no
     * 3.5 suite has run it yet.
     */
    recommendationBox() {
        return this.frame.dialog().getByRole('heading', {name: /^Recommendation$/i});
    }

    /**
     * Press "Post the preprint": the newest version's "Title & Abstract"
     * page opens under the "Preprint" group (Rule 6).
     */
    async pressPostThePreprint() {
        await this.frame.pressShortcutToPage('Post the preprint', 'Title & Abstract');
    }

    // ---------------------------------------------------------------------
    // The "Participants" panel's rows
    // ---------------------------------------------------------------------

    /** A participant's row on the "Participants" panel by the name it shows. */
    participantRow(name) {
        return this.frame.secondaryColumn().getByRole('listitem').filter({hasText: name});
    }

    /** The row's mark of an assignment limited to recommendations. */
    recommendOnlyMark(name) {
        return this.participantRow(name).getByText(RECOMMEND_ONLY_MARK);
    }

    /**
     * Participants row › "More Actions" › "Edit" › tick "This participant is
     * only allowed to recommend an editorial decision…" › "OK": the
     * assignment becomes a recommending one. "Edit Assignment" is an older
     * window whose form comes after it, so the wait is on the box, never on a
     * button. Bounded by the window closing and the row's mark appearing. A
     * test that only needs the state seeds it (`participants[].recommendOnly`).
     */
    async setRecommendOnly(name) {
        const row = this.participantRow(name);
        await expect(row).toBeVisible({timeout: 30_000});
        await row.getByRole('button', {name: `${name} More Actions`}).click();
        await this.page.getByRole('menuitem', {name: 'Edit', exact: true}).click();
        const form = this.page
            .getByRole('dialog')
            .filter({has: this.page.locator('input[name="recommendOnly"]')});
        const box = form.locator('input[name="recommendOnly"]');
        await expect(box).toBeVisible({timeout: 30_000});
        await waitForLegacyFormSettled(this.page, form);
        await box.check();
        await form.getByRole('button', {name: 'OK', exact: true}).click();
        await expect(form).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(this.page);
        await expect(this.recommendOnlyMark(name)).toBeVisible({timeout: 30_000});
    }
};
