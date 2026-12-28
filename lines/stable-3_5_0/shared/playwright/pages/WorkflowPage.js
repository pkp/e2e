// @ts-check
/**
 * @file lines/stable-3_5_0/shared/playwright/pages/WorkflowPage.js
 *
 * The per-submission workflow panel: the side modal the editorial dashboard
 * and My Submissions open over their lists. It is one ui-library surface
 * (`pages/workflow/WorkflowPage.vue`) in all three apps, so its frame lives
 * here: opening the panel by address or from a list row, the older typed
 * addresses and their refusals, the "Error" dialog over the empty shell, the
 * header (number, contributors' line, title, stage bubble, header buttons,
 * the "Activity Log" and "Library" windows), the side menu (the group
 * headings, stage entries, the striped active entry, review-round
 * sub-entries, the publication pages straight under their group), the
 * main-column heading, the status box, the "no access" box, the publication
 * page's two control regions ("Status:", "Version:", "All Versions" on the
 * left; the publishing controls, "Create New Version" among them, on the
 * right), the window that refuses a publishing, and the "Delete" dialog.
 * Feature spec: lines/stable-3_5_0/docs/specs/U24-workflow-screen-and-stage-access.md.
 *
 * What lives elsewhere: what each stage entry shows once open (decision
 * buttons, file panels) is the stage feature's and stays in the app-side
 * page objects (`apps/<app>/playwright/pages/ReviewStagePages.js` and
 * friends); the list-side mechanics of the dashboards are
 * `EditorialDashboardPage` / `MySubmissionsPage`.
 *
 * App neutrality (PRINCIPLES M2): nothing here gates on an app name. The
 * labels that differ per app are resolved from `appContext.capabilities`
 * where a capability decides them and are otherwise passed in through the
 * `labels` option:
 * - `reviewStage`: the review stage entry's label — "Review" on a journal,
 *   "External Review" where `hasInternalReview` is set (a press);
 * - `publicationGroup`: the second menu group — "Publication" by default;
 *   a preprint server passes "Preprint";
 * - `workflowHeading` / `publicationHeading`: the main-column heading
 *   prefixes — "Workflow" and the publication group's label.
 * The panel is anchored on its header (`[data-cy="sidemodal-header"]` with
 * the submission number), never on a "Workflow:" heading, so the anchors
 * hold on a preprint server's author view too, which has no Workflow group.
 *
 * DOM facts the locators rely on (confirmed on this version 2026-12-23):
 * - the panel is a reka-ui dialog; the confirm dialogs it opens are dialogs
 *   too, named by their title (patterns.md pitfall 7);
 * - the side menu is a PrimeVue PanelMenu inside `nav`: every group, stage,
 *   round and page is an `a` (role link) whose classes carry the nesting
 *   (`!px-7`/`!px-9` level 2, `!px-10`/`!px-12` level 3), the
 *   active-stage stripe (`!border-s-8`) and the selection (`bg-selection-dark`);
 * - the main column is `[data-cy="workflow-primary-items"]`; the status
 *   box and the no-access box are both a `div.border` with a `p`, the status
 *   box additionally carrying an `h3` ("Status" / "Round N Status"); its
 *   direct children run language line, status box (when one shows), then
 *   the stage's panels, so "above Submission Files" is the box's next
 *   sibling; every panel heading in the dialog is an `h3`, the right-hand
 *   column's included (U25 probe, 2026-09-15);
 * - the action buttons sit in `[data-cy="workflow-action-items"]`, the
 *   right-hand column in `[data-cy="workflow-secondary-items"]`, and the
 *   publication pages' control regions in `[data-cy="workflow-controls-left"]`
 *   / `-right`; each of those wrappers is absent when it has nothing to show;
 * - a folded group's entries are not displayed, so role queries (every read
 *   below) see the unfolded ones only;
 * - with no entry selected the heading is an empty `h2` and the main column
 *   an empty box.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('./BasePage.js');
const {workflowAddress} = require('../support/workflow-address.js');
const {waitForEditorReady} = require('../support/richtext.js');
const {termSuggestionsApplied} = require('../support/term-suggestions.js');

/** The no-access box's whole text (Rule 13); also the stage gate's page (Rule 2a). */
const NO_ACCESS_TEXT = "You don't currently have access to that stage of the workflow.";

/**
 * The access-denied page's sentences (Rules 2–3, fn-b): the role gate
 * (the dashboard address typed by an Author, Reviewer or Reader; the
 * "Error" dialog for a refused submission), the stage gate (NO_ACCESS_TEXT
 * on the older editorial addresses), the author-dashboard address typed by
 * a non-Author (the body quotes its first sentence), and the deleted
 * submission's "Error" dialog.
 */
const ACCESS_DENIED = {
    role: 'The current role does not have access to this operation.',
    stage: NO_ACCESS_TEXT,
    notAuthor: 'You do not currently have sufficient privileges to view the submission.',
    invalidSubmission: 'Invalid submission.',
};

/** The confirm dialogs of the frame: title and body, verbatim (Rules 17f, 19). */
const DIALOGS = {
    delete: {
        title: 'Delete',
        message: 'Are you sure you want to permanently delete this submission?',
    },
    createNewVersion: {
        title: 'Create New Version',
        message: 'Are you sure you want to create a new version?',
    },
};

/**
 * The publication pages that are one form of the version, by menu label over
 * the three apps, and that form's id, which opens the id of each of its
 * controls ("catalogEntry-datePublished-control").
 */
const PAGE_FORMS = {
    'Title & Abstract': 'titleAbstract',
    Metadata: 'metadata',
    References: 'citations',
    Identifiers: 'publicationIdentifiers',
    'Permissions & Disclosure': 'publicationLicense',
    Issue: 'issueEntry',
    'Catalog Entry': 'catalogEntry',
    'Preprint entry': 'issueEntry',
};

exports.WorkflowPage = class WorkflowPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {{appContext?: any, labels?: {reviewStage?: string, publicationGroup?: string, workflowHeading?: string, publicationHeading?: string}}} [options]
     */
    constructor(page, contextPath, options = {}) {
        super(page);
        this.contextPath = contextPath;
        const capabilities = options.appContext?.capabilities || {};
        const labels = options.labels || {};
        this.labels = {
            workflowGroup: 'Workflow',
            reviewStage: labels.reviewStage || (capabilities.hasInternalReview ? 'External Review' : 'Review'),
            publicationGroup: labels.publicationGroup || 'Publication',
            workflowHeading: labels.workflowHeading || 'Workflow',
            publicationHeading: labels.publicationHeading || labels.publicationGroup || 'Publication',
        };
    }

    // ---------------------------------------------------------------------
    // Opening and closing (Rules 1, 2c, 12)
    // ---------------------------------------------------------------------

    /** The editorial dashboard address that opens the panel (Rule 2c). */
    editorialUrl(submissionId, menuKey = null) {
        const key = menuKey ? `&workflowMenuKey=${menuKey}` : '';
        return this.contextUrl(
            this.contextPath,
            `/dashboard/editorial?workflowSubmissionId=${submissionId}${key}`
        );
    }

    /** The My Submissions address that opens the author's view. */
    authorUrl(submissionId, menuKey = null) {
        const key = menuKey ? `&workflowMenuKey=${menuKey}` : '';
        return this.contextUrl(
            this.contextPath,
            `/dashboard/mySubmissions?workflowSubmissionId=${submissionId}${key}`
        );
    }

    /** The older editorial workflow address, `{context}/workflow/access/{id}` (Rule 2a). */
    workflowAccessUrl(submissionId) {
        return this.contextUrl(this.contextPath, `/workflow/access/${submissionId}`);
    }

    /** The old author-dashboard address, `{context}/authorDashboard/submission/{id}` (Rule 2b). */
    authorDashboardUrl(submissionId) {
        return this.contextUrl(this.contextPath, `/authorDashboard/submission/${submissionId}`);
    }

    /**
     * Type an older address and let it forward (Rules 2a–2b): resolves once
     * the browser is on the dashboard address (`dashboard/editorial` or
     * `dashboard/mySubmissions`) with the panel open.
     */
    async gotoForwarding(url, submissionId) {
        await this.page.goto(url);
        await this.page.waitForURL((u) => /\/dashboard\/(editorial|mySubmissions)/.test(u.pathname), {
            waitUntil: 'commit',
            timeout: 30_000,
        });
        await this.expectOpen(submissionId);
    }

    /**
     * The access-denied page's sentence (one of `ACCESS_DENIED`, or any
     * text), the answer a typed address gives at the page (Rules 2–3). A
     * substring match: the non-Author's page carries a second sentence
     * ("Please edit your profile …") in the same text node.
     */
    accessDeniedText(message) {
        return this.page.getByText(message);
    }

    /**
     * Type an address and read the refusal at the page: the sentence is
     * shown, the browser sits on the site's `authorizationDenied` page and
     * no panel is open (the positive control is the sentence itself).
     */
    async expectAccessDeniedPage(url, message) {
        await this.page.goto(url);
        await expect(this.accessDeniedText(message)).toBeVisible({timeout: 30_000});
        await expect(this.page).toHaveURL(/authorizationDenied/);
        await this.expectClosed();
    }

    /** The "Error" dialog `useFetch` raises over the shell (Rule 3, fn-c). */
    errorDialog() {
        return this.page.getByRole('dialog', {name: 'Error', exact: true});
    }

    /**
     * The empty shell of Rule 3: the panel's header holds the submission
     * number and nothing else (no contributors' line, no title), and the
     * "Error" dialog on top reads `message` with an "OK" button. Leaves the
     * dialog open; `dismissErrorDialog()` presses "OK". The shell is read
     * through CSS: behind the open "Error" dialog it is aria-hidden, so a
     * role query returns nothing (patterns.md locator pitfall 6). The
     * number is matched as the line's leading token (the shell keeps the
     * "Refreshing data" spinner's text), and the title paragraph is empty
     * (an empty `p`, on every app), never a paragraph with text.
     */
    async expectErrorShell(submissionId, message) {
        const dialog = this.errorDialog();
        await expect(dialog).toBeVisible({timeout: 30_000});
        await expect(dialog).toContainText(message);
        await expect(dialog.getByRole('button', {name: 'OK', exact: true})).toBeVisible();
        const header = this.page.locator('[data-cy="sidemodal-header"]');
        await expect(header).toBeVisible({timeout: 30_000});
        await expect(header.locator('.text-xl-medium').first()).toHaveText(
            new RegExp(`^\\s*${submissionId}\\b`),
            {timeout: 30_000}
        );
        await expect(header.locator('h1 span.underline')).toHaveCount(0);
        await expect(header.locator('p').filter({hasText: /\S/})).toHaveCount(0);
    }

    /** Press the "Error" dialog's "OK". */
    async dismissErrorDialog() {
        await this.errorDialog().getByRole('button', {name: 'OK', exact: true}).click();
        await expect(this.errorDialog()).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * From now on press "OK" in any "Error" dialog that stands in the way of
     * the next action or assertion on this page, however often it comes back
     * (the dialog over the stages of a manager who is the submission's own
     * Author, Rule 20c). It asserts nothing about the dialog; never use it
     * on a page whose test reads one.
     */
    async dismissErrorDialogsAsTheyCome() {
        const ok = this.errorDialog().getByRole('button', {name: 'OK', exact: true});
        await this.page.addLocatorHandler(ok, async () => {
            await ok.click();
        });
    }

    /** Open a submission's workflow on the editorial dashboard by address. */
    async gotoEditorial(submissionId, {menuKey = null} = {}) {
        await this.page.goto(workflowAddress(this.contextPath, submissionId, {menuKey}));
        await this.expectOpen(submissionId);
    }

    /** Open the author's view of the same workflow (My Submissions) by address. */
    async gotoAuthor(submissionId, {menuKey = null} = {}) {
        await this.page.goto(workflowAddress(this.contextPath, submissionId, {author: true, menuKey}));
        await this.expectOpen(submissionId);
    }

    /**
     * Open the panel from a list row's "View" action (the row comes from
     * `EditorialDashboardPage`/`MySubmissionsPage.findRowByTag`).
     */
    async openFromRow(row, submissionId = null) {
        await row.getByRole('button', {name: 'View', exact: true}).click();
        await this.expectOpen(submissionId);
    }

    /**
     * The panel is mounted: its header shows the submission number (the one
     * anchor every app and view shares — the error shell of Rule 3 included).
     */
    async expectOpen(submissionId = null) {
        await expect(this.header()).toBeVisible({timeout: 30_000});
        if (submissionId !== null) {
            // The line also carries the "Refreshing data" spinner's text, so
            // the number is matched as the line's leading token.
            await expect(this.submissionNumber()).toHaveText(
                new RegExp(`^\\s*${submissionId}\\b`),
                {timeout: 30_000}
            );
        }
    }

    /**
     * A link from elsewhere (an email, a task notice) opened the panel on a
     * version's page: the submission's panel, on the editorial dashboard or
     * (`author`) on My Submissions, the address naming that version's page,
     * the page's entry under the version node `versionLabel` the selected
     * one, and the page's heading showing.
     *
     * @param {{submissionId: number, publicationId: number, versionLabel: string, pageKey?: string, pageLabel?: string, author?: boolean}} landing
     */
    async expectLandedOnVersionPage({
        submissionId,
        publicationId,
        versionLabel,
        pageKey = 'titleAbstract',
        pageLabel = 'Title & Abstract',
        author = false,
    }) {
        await expect(this.page).toHaveURL(
            new RegExp(`/${this.contextPath}(/[a-z]{2}(_[A-Za-z]+)?)?/dashboard/${author ? 'mySubmissions' : 'editorial'}\\?`),
            {timeout: 30_000}
        );
        await this.expectOpen(submissionId);
        await expect
            .poll(() => this.menuKeyFromUrl(), {timeout: 30_000})
            .toBe(`publication_${publicationId}_${pageKey}`);
        await expect(
            this.versionItem(versionLabel).getByRole('link', {name: pageLabel, exact: true})
        ).toHaveClass(/bg-selection-dark/, {timeout: 30_000});
        await this.expectPageHeading(pageLabel);
    }

    /** No workflow panel is open. */
    async expectClosed() {
        await expect(this.page.locator('[data-cy="sidemodal-header"]')).toHaveCount(0, {
            timeout: 30_000,
        });
    }

    /** Close the panel through its "Close" control and wait for it to go. */
    async close() {
        await this.dialog().getByRole('button', {name: 'Close', exact: true}).first().click();
        await this.expectClosed();
    }

    /** The `workflowMenuKey` the address currently carries, or null. */
    menuKeyFromUrl() {
        return new URL(this.page.url()).searchParams.get('workflowMenuKey');
    }

    /** The `workflowSubmissionId` the address currently carries, or null. */
    submissionIdFromUrl() {
        return new URL(this.page.url()).searchParams.get('workflowSubmissionId');
    }

    // ---------------------------------------------------------------------
    // The panel and its header (Rules 4–6)
    // ---------------------------------------------------------------------

    /**
     * The workflow side modal: the dialog that carries a side-modal header.
     * Confirm dialogs stacked over it are dialogs without one.
     */
    dialog() {
        return this.page
            .getByRole('dialog')
            .filter({has: this.page.locator('[data-cy="sidemodal-header"]')})
            .first();
    }

    header() {
        return this.dialog().locator('[data-cy="sidemodal-header"]');
    }

    /** The submission number line above the title (the spinner sits inside it). */
    submissionNumber() {
        return this.header().locator('.text-xl-medium').first();
    }

    /** The contributors' short names, underlined, in the panel's h1. */
    contributorsLine() {
        return this.header().getByRole('heading', {level: 1}).locator('span.underline');
    }

    /**
     * The shown version has loaded: the store empties its selected
     * publication while another version comes in, and the contributors line
     * renders only once it is back.
     */
    async expectVersionLoaded() {
        await expect(this.contributorsLine()).toHaveCount(1, {timeout: 30_000});
    }

    /** The full title of the version being shown (the dialog description). */
    titleLine() {
        return this.header().locator('p').first();
    }

    /** The coloured stage bubble's text ("Submission", "Review (Round 1)", …). */
    stageBubble() {
        return this.header().locator('span[class*="bg-stage-"] + span');
    }

    async expectStage(label) {
        await expect(this.stageBubble()).toHaveText(label, {timeout: 30_000});
    }

    /** A header button by its exact label ("View", "Preview", "Library", …). */
    headerButton(label) {
        return this.header().getByRole('button', {name: label, exact: true});
    }

    /** Every header button's label, left to right. */
    async headerButtonLabels() {
        const labels = await this.header().getByRole('button').allInnerTexts();
        return labels.map((s) => s.trim()).filter(Boolean);
    }

    /**
     * The header offers exactly these buttons, left to right (Rule 6): an
     * auto-waited read, so a header still filling in settles first.
     */
    async expectHeaderButtons(labels) {
        await expect
            .poll(() => this.headerButtonLabels(), {timeout: 30_000})
            .toEqual(labels);
    }

    /** The "Activity Log & Notes" window the header's "Activity Log" opens. */
    activityLogDialog() {
        return this.page.getByRole('dialog').filter({hasText: 'Activity Log & Notes'});
    }

    /** Press "Activity Log" and wait for the window's log table. */
    async openActivityLog() {
        await this.headerButton('Activity Log').click();
        const dialog = this.activityLogDialog();
        await expect(dialog.getByText('Event', {exact: true})).toBeVisible({timeout: 30_000});
        return dialog;
    }

    /** A row of the open Activity Log whose text carries `text` (a log sentence). */
    activityLogRow(text) {
        return this.activityLogDialog().getByRole('row').filter({hasText: text});
    }

    /** Close the Activity Log window with its own "Close". */
    async closeActivityLog() {
        await this.activityLogDialog().getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(this.activityLogDialog()).toHaveCount(0, {timeout: 30_000});
    }

    /** The "Submission Library" window the header's "Library" opens. */
    libraryDialog() {
        return this.page.getByRole('dialog').filter({hasText: 'Submission Library'}).last();
    }

    /** Press "Library" and wait for its window's file list. */
    async openLibrary() {
        await this.headerButton('Library').click();
        const dialog = this.libraryDialog();
        await expect(dialog.getByRole('link', {name: 'Add a file', exact: true})).toBeVisible({timeout: 30_000});
        return dialog;
    }

    /** Close the "Submission Library" window with its own "Close"; the panel stays. */
    async closeLibrary() {
        await this.libraryDialog().getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(this.libraryDialog()).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * The notice on the public page "Preview" opens in the same tab (Rule
     * 6): "This is a preview and has not been published." followed by a
     * "View submission" link.
     */
    previewNotice() {
        return this.page.getByText(/This is a preview and has not been published\./);
    }

    // ---------------------------------------------------------------------
    // The side menu (Rules 7–10)
    // ---------------------------------------------------------------------

    menu() {
        return this.dialog().getByRole('navigation');
    }

    /** Any menu entry (group, stage, round or page) by label. */
    menuLink(label) {
        return this.menu().getByRole('link', {name: label, exact: true});
    }

    workflowGroup() {
        return this.menuLink(this.labels.workflowGroup);
    }

    publicationGroup() {
        return this.menuLink(this.labels.publicationGroup);
    }

    /** A group heading's own control, which carries whether the group is unfolded. */
    groupToggle(label) {
        return this.menu().getByRole('button', {name: label, exact: true});
    }

    /** Press a group's heading: its entries fold away, or come back (Rule 7). */
    async pressGroup(label) {
        await this.menuLink(label).click();
    }

    /** The group's entries are folded away (`false`) or on screen (`true`). */
    async expectGroupUnfolded(label, unfolded) {
        // Folded, the heading carries no `aria-expanded` at all; the entries
        // go a moment after it changes, so their region is waited for too.
        const toggle = expect(this.groupToggle(label));
        await (unfolded ? toggle : toggle.not).toHaveAttribute('aria-expanded', 'true', {timeout: 30_000});
        await expect(this.menu().getByRole('region', {name: label, exact: true})).toHaveCount(unfolded ? 1 : 0);
    }

    /** The group headings, top to bottom ("Workflow", …, "Publication"). */
    async groupLabels() {
        return (await this.menuEntries()).filter((e) => e.level === 1).map((e) => e.label);
    }

    /**
     * The menu has no "Publication" group, heading included (Rule 9), read
     * once the menu has drawn (its entries come in one pass).
     */
    async expectNoPublicationGroup() {
        await expect(this.workflowGroup()).toBeVisible({timeout: 30_000});
        await expect(this.publicationGroup()).toHaveCount(0);
        await expect(this.pageLink('Title & Abstract')).toHaveCount(0);
    }

    /** A stage entry ("Submission", "Review", "Copyediting", …). */
    stageLink(label) {
        return this.menuLink(label);
    }

    /**
     * A review-round sub-entry ("Review Round N"). A press lists rounds under
     * both "Internal Review" and "External Review": pass the stage's label to
     * scope it, since the bare call takes whichever stage's rounds are listed.
     */
    roundLink(round, stage) {
        const name = `Review Round ${round}`;
        if (!stage) return this.menuLink(name);
        return this.menu().getByRole('treeitem', {name: stage, exact: true}).getByRole('link', {name, exact: true});
    }

    /** A publication page entry ("Title & Abstract", "Contributors", …). */
    pageLink(label) {
        return this.menuLink(label);
    }

    /**
     * Make a page of the publication group visible ("Title & Abstract",
     * "Issue", …) and return its entry. The group header is a toggle,
     * so it is pressed only when the entry is hidden, and that is read only
     * once the menu has drawn (the entry or the header on screen): read
     * before, the entry counts as hidden and the press folds an open group
     * shut (.reports/flake-s26/fixC/diagnosis.md).
     *
     * @param {string} label
     */
    async revealPublicationEntry(label) {
        const entry = this.menuLink(label).first();
        const group = this.publicationGroup();
        await expect(entry.or(group).first()).toBeVisible({timeout: 30_000});
        if (!(await entry.isVisible())) {
            await group.click();
        }
        await expect(entry).toBeVisible({timeout: 30_000});
        return entry;
    }

    /**
     * The menu's entries in DOM order as `{label, level, striped, selected}`,
     * the level read from the PanelMenu indentation classes (1 = group,
     * 2 = stage or publication page, 3 = round).
     *
     * Read once the menu has drawn its first entry: the menu is built from
     * the submission the panel fetches after it opens, all its entries in
     * one pass (`useWorkflowMenu`), so before that the read is `[]` and a
     * list read then would fail, or an absence pass, falsely
     * (.reports/flake-s26/fixC/diagnosis.md).
     */
    async menuEntries() {
        await expect(this.menu().getByRole('link').first()).toBeVisible({timeout: 30_000});
        return this.menu().getByRole('link').evaluateAll((anchors) =>
            anchors.map((a) => {
                const cls = a.className;
                let level = 1;
                if (/!px-(7|9)\b/.test(cls)) level = 2;
                if (/!px-(10|12)\b/.test(cls)) level = 3;
                if (/!px-(14|16)\b/.test(cls)) level = 4;
                return {
                    label: (a.textContent || '').trim(),
                    level,
                    striped: /!border-s-8/.test(cls),
                    selected: /bg-selection-dark/.test(cls),
                };
            })
        );
    }

    /** The stage entries listed under the "Workflow" group, in order. */
    async stageLabels() {
        const entries = await this.menuEntries();
        const start = entries.findIndex((e) => e.level === 1 && e.label === this.labels.workflowGroup);
        if (start < 0) return [];
        const out = [];
        for (const e of entries.slice(start + 1)) {
            if (e.level === 1) break;
            if (e.level === 2) out.push(e.label);
        }
        return out;
    }

    /** The pages listed under the publication group, in order (unfolds it first; Rule 10). */
    async publicationPages() {
        await this.revealPublicationEntry('Title & Abstract');
        const entries = await this.menuEntries();
        const start = entries.findIndex((e) => e.level === 1 && e.label === this.labels.publicationGroup);
        const out = [];
        for (const e of entries.slice(start + 1)) {
            if (e.level === 1) break;
            out.push(e.label);
        }
        return out;
    }

    /** The round sub-entries listed under the review stage entry, in order (Rule 8). */
    async roundLabels() {
        const entries = await this.menuEntries();
        const start = entries.findIndex((e) => e.level === 2 && e.label === this.labels.reviewStage);
        if (start < 0) return [];
        const out = [];
        for (const e of entries.slice(start + 1)) {
            if (e.level <= 2) break;
            out.push(e.label);
        }
        return out;
    }

    /** Labels of the entries carrying the active-stage stripe. */
    async stripedLabels() {
        return (await this.menuEntries()).filter((e) => e.striped).map((e) => e.label);
    }

    async expectStriped(label) {
        await expect(this.menuLink(label)).toHaveClass(/!border-s-8/, {timeout: 30_000});
    }

    async expectSelected(label) {
        await expect(this.menuLink(label)).toHaveClass(/bg-selection-dark/, {timeout: 30_000});
    }

    /** Labels of the selected entries: one, or none (Rule 11). */
    async selectedLabels() {
        return (await this.menuEntries()).filter((e) => e.selected).map((e) => e.label);
    }

    /**
     * The panel is open with its header and side menu, no entry selected
     * and nothing in the main column (Rule 11). The bubble bounds the read:
     * the menu, the selection and the bubble come from the same answer.
     */
    async expectNothingSelected() {
        await expect(this.stageBubble()).toHaveText(/\S/, {timeout: 30_000});
        await expect(this.workflowGroup()).toBeVisible({timeout: 30_000});
        await expect(this.heading()).toHaveText('');
        await expect(this.primaryColumn().locator(':scope > *')).toHaveCount(0);
        await expect(this.actionItems()).toHaveCount(0);
        await expect(this.secondaryColumn()).toHaveCount(0);
        expect(await this.selectedLabels()).toEqual([]);
    }

    /** Select a menu entry and wait for its main-column heading. */
    async select(label, heading = null) {
        await this.menuLink(label).click();
        if (heading) {
            await this.expectHeading(heading);
        }
    }

    /** Select a stage entry: heading "Workflow: {stage}". */
    async selectStage(label) {
        await this.select(label, `${this.labels.workflowHeading}: ${label}`);
    }

    /** Select a review round: heading "Workflow: {review stage} (Round N)". */
    async selectRound(round) {
        await this.select(
            `Review Round ${round}`,
            `${this.labels.workflowHeading}: ${this.labels.reviewStage} (Round ${round})`
        );
    }

    /**
     * Select a publication page: heading "Publication: {page}", and the form
     * of the page left gone from under it.
     */
    async selectPage(label) {
        await this.revealPublicationEntry(label);
        await this.select(label, `${this.labels.publicationHeading}: ${label}`);
        await this.leftFormGone(label);
    }

    /**
     * The main column holds no other page's form. The heading changes at the
     * press, but the app keeps the form of the page left on screen, editable,
     * until the new page's form has loaded and replaces it. A test that goes
     * back before that finds the first form still there: what it reads is not
     * what is stored now, and what it types is wiped when the page's own form
     * lands, so "Save" sends the stored value again
     * (.reports/flake-1228/u49s14/diagnosis.md).
     */
    async leftFormGone(label) {
        const form = PAGE_FORMS[label];
        if (!form) return;
        await expect(
            this.primaryColumn().locator(`.pkpForm [id*="-control"]:not([id^="${form}-"])`)
        ).toHaveCount(0, {timeout: 30_000});
    }

    // ---------------------------------------------------------------------
    // The main column (Rules 13–17)
    // ---------------------------------------------------------------------

    /** The main-column heading ("Workflow: Submission", "Publication: Contributors"). */
    heading() {
        return this.dialog().locator('.pkp-modal-scroll-container h2').first();
    }

    /** `toHaveText` normalises whitespace, so the DOM's double space after the colon matches. */
    async expectHeading(text) {
        await expect(this.heading()).toHaveText(text, {timeout: 30_000});
    }

    async expectStageHeading(stage) {
        await this.expectHeading(`${this.labels.workflowHeading}: ${stage}`);
    }

    async expectPageHeading(pageLabel) {
        await this.expectHeading(`${this.labels.publicationHeading}: ${pageLabel}`);
    }

    primaryColumn() {
        return this.dialog().locator('[data-cy="workflow-primary-items"]');
    }

    /** The stage's action-button region (absent when the stage offers none). */
    actionItems() {
        return this.dialog().locator('[data-cy="workflow-action-items"]');
    }

    /** The right-hand column (the "Participants" list lives here). */
    secondaryColumn() {
        return this.dialog().locator('[data-cy="workflow-secondary-items"]');
    }

    controlsLeft() {
        return this.dialog().locator('[data-cy="workflow-controls-left"]');
    }

    controlsRight() {
        return this.dialog().locator('[data-cy="workflow-controls-right"]');
    }

    /**
     * The "Current Submission Language: {language}" line on a stage or page —
     * the wrapper of its label span and its value span (and, where offered,
     * the "Change" link), so `toHaveText` reads the whole line.
     */
    languageLine() {
        return this.dialog()
            .locator('div')
            .filter({has: this.page.getByText('Current Submission Language:', {exact: true})})
            .last();
    }

    /** The language line's "Change" link (offered to the roles U40 names). */
    changeLanguageLink() {
        return this.languageLine().getByRole('button', {name: 'Change', exact: true});
    }

    /** The left region's "Status: {state}" (Rule 17a). */
    async expectPublicationStatus(state) {
        await expect(this.controlsLeft()).toContainText(`Status: ${state}`, {timeout: 30_000});
    }

    /**
     * The left region's items' text, top to bottom (the language line, the
     * status line), so "the region's first item is Status: …" is readable.
     * On a preprint server the status line and the "Relations" dropdown
     * share one item, read as "Status: Unposted Relations"; match the
     * item's start, never its whole text.
     */
    async controlsLeftItems() {
        const texts = await this.controlsLeft().locator(':scope > *').allInnerTexts();
        return texts.map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
    }

    /** The left region's "Version: {number}", the version being shown (Rule 17b). */
    async expectVersion(number) {
        await expect(this.controlsLeft()).toContainText(new RegExp(`Version:\\s*${number}\\b`), {timeout: 30_000});
    }

    /** The left region's "All Versions" dropdown (Rule 17c). */
    allVersionsButton() {
        return this.controlsLeft().getByRole('button', {name: 'All Versions', exact: true});
    }

    /**
     * Open "All Versions", assert its entries, oldest first, and close it
     * again. Each is matched whole: a string, or a pattern where the entry
     * carries a date (`/^Version 1: \d{4}-\d{2}-\d{2}$/`).
     */
    async expectAllVersions(entries) {
        await this.allVersionsButton().click();
        const items = async () =>
            (await this.page.getByRole('menuitem').allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
        await expect
            .poll(items, {timeout: 30_000})
            .toEqual(entries.map((e) => (e instanceof RegExp ? expect.stringMatching(e) : e)));
        await this.allVersionsButton().click();
        await expect(this.page.getByRole('menuitem')).toHaveCount(0);
    }

    /**
     * Choose a version in "All Versions" and wait until the page shows it.
     * The choice is in no address: a reload or a new opening shows the
     * newest version again (Rule 12).
     */
    async chooseVersion(number) {
        await this.allVersionsButton().click();
        await this.page.getByRole('menuitem', {name: new RegExp(`^Version ${number}:`)}).click();
        await this.expectVersion(number);
        await this.expectVersionLoaded();
    }

    /** A publishing control in the right region ("Preview", "Schedule For Publication", "Unpublish", …). */
    publishingControl(label) {
        return this.controlsRight().getByRole('button', {name: label, exact: true});
    }

    /** The right region offers exactly these controls, left to right (auto-waited; Rule 17). */
    async expectPublishingControls(labels) {
        await expect(this.controlsRight().getByRole('button')).toHaveText(labels, {timeout: 30_000});
    }

    /**
     * Press "Create New Version" on a published version's page and confirm
     * its dialog with "Yes" (Rule 17f). Resolves once the version call has
     * answered and the dialog is gone; the panel then lands as when it is
     * opened, which is the caller's to assert.
     */
    async createNewVersion() {
        await this.publishingControl('Create New Version').click();
        const dialog = this.confirmDialog('createNewVersion');
        await expect(dialog).toBeVisible({timeout: 30_000});
        const created = this.page.waitForResponse(
            (r) => r.request().method() === 'POST' && /\/publications\/\d+\/version$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        await dialog.getByRole('button', {name: 'Yes', exact: true}).click();
        expect((await created).ok(), 'the new version\'s call').toBe(true);
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * Press "Unpublish" (`label`: "Unpost" on a preprint server) and confirm
     * its dialog, which carries the same title and button. Resolves once the
     * call has answered and the dialog is gone.
     */
    async unpublish(label = 'Unpublish') {
        await this.publishingControl(label).click();
        const dialog = this.page.getByRole('dialog', {name: label, exact: true});
        await expect(dialog).toBeVisible({timeout: 30_000});
        const answered = this.page.waitForResponse((r) => /\/unpublish$/.test(new URL(r.url()).pathname), {timeout: 30_000});
        await dialog.getByRole('button', {name: label, exact: true}).click();
        expect((await answered).ok(), `the ${label} call`).toBe(true);
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * The last window of a publishing: a legacy window titled per app
     * ("Schedule For Publication", "Post the preprint"), found by its body.
     */
    publishWindow() {
        return this.page.getByRole('dialog').filter({has: this.page.locator('.pkpWorkflow__publishModal')});
    }

    /**
     * The publishing is refused (Rule 18d): the last window lists exactly
     * these sentences and offers no button that publishes. Leaves the
     * window open; `closePublishWindow()` closes it.
     */
    async expectPublishRefused(sentences) {
        const body = this.publishWindow().locator('.pkpWorkflow__publishModal');
        await expect(body.locator('li')).toHaveText(sentences, {timeout: 30_000});
        await expect(body.getByRole('button', {name: /^(Schedule For Publication|Publish|Post)$/})).toHaveCount(0);
    }

    /** Close the last window of a publishing with its "Close"; the panel stays. */
    async closePublishWindow() {
        await this.publishWindow().getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(this.publishWindow()).toHaveCount(0, {timeout: 30_000});
        await this.expectOpen();
    }

    /**
     * On an open "Title & Abstract", type `title` over the title, press
     * "Save" and wait for the version's write and for the header to show it
     * (Rule 4). The box is a rich-text editor, waited for until ready.
     */
    async saveTitle(title) {
        const editorId = 'titleAbstract-title-control-en';
        await waitForEditorReady(this.page, editorId);
        const body = this.page.frameLocator(`[id="${editorId}_ifr"]`).locator('body');
        await body.click();
        await body.press('ControlOrMeta+a');
        await body.pressSequentially(title);
        await expect(body).toHaveText(title);
        const saved = this.page.waitForResponse(
            (r) => r.request().method() !== 'GET' && /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        await this.primaryColumn().getByRole('button', {name: 'Save', exact: true}).click();
        expect((await saved).ok(), 'the "Title & Abstract" save').toBe(true);
        await expect(this.titleLine()).toHaveText(title, {timeout: 30_000});
    }

    /**
     * On the publication group's "Metadata" page, replace every keyword by
     * `terms`, press "Save" and wait for the version's write. Selects the
     * page itself.
     *
     * @param {string[]} terms
     */
    async saveKeywords(terms) {
        await this.selectPage('Metadata');
        const input = this.primaryColumn().locator('#metadata-keywords-control-en');
        await expect(input).toBeVisible({timeout: 30_000});
        const field = this.primaryColumn().locator('.pkpAutosuggest').filter({has: this.page.locator('#metadata-keywords-control-en')});
        const chips = field.getByRole('button', {name: /^Remove /});
        for (let left = await chips.count(); left > 0; left--) {
            await chips.first().click();
            await expect(chips).toHaveCount(left - 1);
        }
        for (const [n, term] of terms.entries()) {
            await input.click();
            await input.pressSequentially(term, {delay: 15});
            await input.press('Enter');
            await expect(chips).toHaveCount(n + 1, {timeout: 30_000});
            await expect(field.getByRole('button', {name: `Remove ${term}`})).toBeVisible();
        }
        const saved = this.page.waitForResponse(
            (r) => r.request().method() !== 'GET' && /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        await this.primaryColumn().getByRole('button', {name: 'Save', exact: true}).click();
        expect((await saved).ok(), 'the "Metadata" save').toBe(true);
    }

    /**
     * On an open "Metadata" page, add one term to a term field ("Keywords",
     * "Supporting Agencies", …): type it, wait until the suggestion lookup
     * has answered and been applied, press Enter and see the term chosen.
     */
    async addTerm(label, term) {
        const field = this.primaryColumn()
            .locator('.pkpFormField')
            .filter({has: this.page.getByRole('combobox', {name: label, exact: true})});
        const box = field.getByRole('combobox', {name: label, exact: true});
        const looked = this.page.waitForResponse(
            (r) => r.url().includes('/vocabs?') && new URL(r.url()).searchParams.get('term') === term,
            {timeout: 30_000}
        );
        await box.click();
        await box.fill(term);
        await looked;
        await termSuggestionsApplied(this.page);
        await box.press('Enter');
        await expect(field.getByRole('button', {name: `Remove ${term}`})).toHaveCount(1, {timeout: 30_000});
    }

    /**
     * On an open "Metadata" page, add terms and fill text boxes, each by its
     * label, then press "Save" and wait for the version's write.
     *
     * @param {{terms?: Record<string, string>, boxes?: Record<string, string>}} values
     */
    async saveMetadata({terms = {}, boxes = {}}) {
        for (const [label, term] of Object.entries(terms)) {
            await this.addTerm(label, term);
        }
        for (const [label, text] of Object.entries(boxes)) {
            await this.primaryColumn().getByRole('textbox', {name: label, exact: true}).fill(text);
        }
        const saved = this.page.waitForResponse(
            (r) => r.request().method() !== 'GET' && /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        await this.primaryColumn().getByRole('button', {name: 'Save', exact: true}).click();
        expect((await saved).ok(), 'the "Metadata" save').toBe(true);
    }

    /** The status box by its heading ("Status" or "Round N Status"). */
    statusBox(heading = 'Status') {
        return this.primaryColumn()
            .locator('div.border')
            .filter({has: this.page.getByRole('heading', {name: heading, exact: true})});
    }

    async expectStatus(body, heading = 'Status') {
        await expect(this.statusBox(heading)).toContainText(body, {timeout: 30_000});
    }

    /** Any status box at all (a bordered box with an h3 heading). */
    anyStatusBox() {
        return this.primaryColumn().locator('div.border').filter({has: this.page.locator('h3')});
    }

    /**
     * No status box on the stage (Rule 15's quiet state: the active stage
     * before the submission has moved on). An absence read: pair it with a
     * bounding control on the same screen, a panel or button rendered.
     */
    async expectNoStatusBox() {
        await expect(this.anyStatusBox()).toHaveCount(0);
    }

    /**
     * The status box sits at the top of the panel column, directly above the
     * named panel: it reads `body`, and its next sibling in the main column
     * is the panel's wrapper (the language line precedes both). Confirmed
     * on the Submission stage after a move (U25 probe, 2026-09-15). The
     * sibling is the next one with text: the author's view leaves an empty,
     * unresolved `<submissionstatus>` tag between the two, which draws nothing.
     */
    async expectStatusAbovePanel(body, panelTitle, heading = 'Status') {
        await this.expectStatus(body, heading);
        const next = this.statusBox(heading).locator('xpath=following-sibling::*[normalize-space()][1]');
        await expect(next.getByRole('table', {name: panelTitle, exact: true})).toBeVisible({
            timeout: 30_000,
        });
    }

    /**
     * The status box headed `heading` shows and sits directly above the
     * stage's panels: its next sibling in the main column holds a panel
     * table (the round's "Revisions Uploaded" first, U24 S3), whatever the
     * box's sentence.
     */
    async expectStatusAbovePanels(heading = 'Status') {
        await expect(this.statusBox(heading)).toBeVisible({timeout: 30_000});
        const next = this.statusBox(heading).locator('xpath=following-sibling::*[1]');
        await expect(next.getByRole('table').first()).toBeVisible({timeout: 30_000});
    }

    /** Every level-3 heading of the open panel, top to bottom: the status box's "Status", the main-column panels, then the right-hand column's ("Participants", "Reviewers Suggested by Author"). Read as text content, so a CSS uppercase leaves it alone. */
    async panelHeadingLabels() {
        const texts = await this.dialog().locator('h3').allTextContents();
        return texts.map((t) => t.replace(/\s+/g, ' ').trim()).filter(Boolean);
    }

    /**
     * The open panel's level-3 headings are exactly these, in this order: the
     * one read that states which panels a stage shows and that nothing else
     * does (an auto-waited poll, so a column still filling in settles first).
     */
    async expectPanelHeadings(labels) {
        await expect
            .poll(() => this.panelHeadingLabels(), {timeout: 30_000})
            .toEqual(labels);
    }

    /**
     * The stage's panels are exactly these, in this order, the discussions
     * list among them ("Pre-Review Discussions" on the Submission stage; U25
     * Rules 1, 10): that list is a legacy grid headed by an h4 which comes in
     * after the page, so the h3 read above leaves it out. A status box counts
     * as "Status". Auto-waited; text content, so the CSS upper case does not
     * count.
     */
    async expectStagePanels(labels) {
        const headings = this.dialog()
            .locator('[data-cy="workflow-primary-items"], [data-cy="workflow-secondary-items"]')
            .locator('h3, h4')
            .filter({hasText: /\S/, visible: true});
        await expect(headings).toHaveText(labels, {timeout: 30_000});
    }

    /** The no-access box of Rule 13 (a bordered box with no heading). */
    noAccessBox() {
        return this.primaryColumn().locator('div.border').filter({hasText: NO_ACCESS_TEXT});
    }

    /**
     * The stage shows the no-access box and nothing else: one child in the
     * main column, no language line, no action buttons, no right-hand column.
     */
    async expectNoAccessOnly() {
        await expect(this.noAccessBox()).toBeVisible({timeout: 30_000});
        await expect(this.noAccessBox()).toHaveText(NO_ACCESS_TEXT);
        await expect(this.primaryColumn().locator(':scope > *')).toHaveCount(1);
        await expect(this.languageLine()).toHaveCount(0);
        await expect(this.actionItems()).toHaveCount(0);
        await expect(this.secondaryColumn()).toHaveCount(0);
    }

    /** The stage's own panels (every table in the main column). */
    panelTables() {
        return this.primaryColumn().getByRole('table');
    }

    /** A stage panel by its table's accessible name ("Submission Files", "Reviewers", …). */
    panel(title) {
        return this.primaryColumn().getByRole('table', {name: title, exact: true});
    }

    /** The right-hand "Participants" heading. */
    participantsHeading() {
        return this.secondaryColumn().getByRole('heading', {name: /^participants$/i});
    }

    /** The Participants list's "Assign" button. */
    participantsAssignButton() {
        return this.secondaryColumn().getByRole('button', {name: 'Assign', exact: true});
    }

    /** A stage action button by its exact label ("Schedule For Publication", "Delete", …). */
    actionButton(label) {
        return this.actionItems().getByRole('button', {name: label, exact: true});
    }

    /** Every stage action button's label, left to right ([] when the stage offers none). */
    async actionButtonLabels() {
        const labels = await this.actionItems().getByRole('button').allInnerTexts();
        return labels.map((s) => s.trim()).filter(Boolean);
    }

    /**
     * Every button and link that stands above the "Participants" heading,
     * top to bottom, beside the stage's panels: in the right-hand column,
     * or in a control region over the panels. The side menu and the panel's
     * header lie outside. `null` while the heading is not drawn, so a read
     * taken early never counts as "none".
     */
    async buttonsAboveParticipants() {
        return await this.dialog().evaluate((dialog) => {
            const heading = [...dialog.querySelectorAll('[data-cy="workflow-secondary-items"] h3')].find((h) =>
                /^\s*participants\s*$/i.test(h.textContent || '')
            );
            const primary = dialog.querySelector('[data-cy="workflow-primary-items"]');
            if (!heading || !primary) return null;
            // The box that holds both columns.
            let columns = heading.parentElement;
            while (columns && !columns.contains(primary)) columns = columns.parentElement;
            const top = heading.getBoundingClientRect().top;
            return [...columns.querySelectorAll('button, a[href]')]
                .filter((el) => !primary.contains(el))
                .filter((el) => el.getClientRects().length > 0 && el.getBoundingClientRect().bottom <= top)
                .map((el) => (el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim());
        });
    }

    /**
     * The buttons above "Participants" are exactly these, top to bottom (U25
     * Rules 1c, 7, 9): the one read that says both where the stage's buttons
     * stand and that there is no other. `[]` says there is none.
     */
    async expectButtonsAboveParticipants(labels) {
        await expect.poll(() => this.buttonsAboveParticipants(), {timeout: 30_000}).toEqual(labels);
    }

    /**
     * Press a stage action button that jumps to a publication page rather
     * than recording a decision (a journal's "Schedule For Publication" opens
     * "Title & Abstract") and wait for that page's heading. The stage entry
     * stays in the menu: `selectStage()` returns to it.
     */
    async pressShortcutToPage(label, pageLabel) {
        await this.actionButton(label).click();
        await this.expectPageHeading(pageLabel);
    }

    /**
     * Add a contributor on the publication group's "Contributors" page
     * ("Add Contributor", the four required boxes, "Save") and wait for the
     * row. Selects the page itself. A given no seed key reaches on this
     * version (`contributors[]` has nothing behind it). `role` picks one of
     * "Contributor's role"'s radios by its name; without it the form's own
     * preselected role stays.
     *
     * @param {{givenName: string, familyName: string, email: string, country?: string, role?: string|null}} contributor
     */
    async addContributor({givenName, familyName, email, country = 'CA', role = null}) {
        await this.selectPage('Contributors');
        await this.primaryColumn().getByRole('button', {name: 'Add Contributor', exact: true}).click();
        const form = this.page
            .locator('[data-cy="active-modal"]')
            .filter({has: this.page.locator('[name="givenName-en"]')});
        await expect(form.locator('[name="givenName-en"]')).toBeVisible({timeout: 30_000});
        await form.locator('[name="givenName-en"]').fill(givenName);
        await form.locator('[name="familyName-en"]').fill(familyName);
        await form.locator('[name="email"]').fill(email);
        await form.locator('select[name="country"]').selectOption(country);
        if (role !== null) {
            await form.getByRole('radio', {name: role, exact: true}).check();
        }
        const saved = this.page.waitForResponse(
            (r) => r.request().method() === 'POST' && /\/publications\/\d+\/contributors$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        await form.getByRole('button', {name: 'Save', exact: true}).click();
        expect((await saved).ok(), 'the new contributor\'s save').toBe(true);
        await expect(form).toHaveCount(0, {timeout: 30_000});
        await expect(
            this.primaryColumn().locator('.listPanel__item').filter({hasText: `${givenName} ${familyName}`})
        ).toBeVisible({timeout: 30_000});
    }

    // ---------------------------------------------------------------------
    // The frame's confirm dialogs (Rules 17f, 19)
    // ---------------------------------------------------------------------

    /** A confirm dialog by its title, verified against its verbatim body. */
    confirmDialog(kind) {
        const {title, message} = DIALOGS[kind];
        return this.page.getByRole('dialog', {name: title, exact: true}).filter({hasText: message});
    }

    /** The stage's "Delete" button and its dialog (Rule 19). */
    async deleteSubmission({confirm = true} = {}) {
        await this.actionButton('Delete').click();
        const dialog = this.confirmDialog('delete');
        await expect(dialog).toBeVisible({timeout: 30_000});
        await dialog
            .getByRole('button', {name: confirm ? 'Confirm' : 'Cancel', exact: true})
            .click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        if (confirm) {
            await this.expectClosed();
        }
    }

    /**
     * "Delete", then "Confirm", where the submission cannot be deleted (U25
     * Rule 6b): an "Error" dialog reads `message`; after "OK" the panel is
     * closed.
     */
    async deleteSubmissionRefused(message) {
        await this.actionButton('Delete').click();
        const dialog = this.confirmDialog('delete');
        await expect(dialog).toBeVisible({timeout: 30_000});
        await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
        await expect(this.errorDialog()).toBeVisible({timeout: 30_000});
        await expect(this.errorDialog().getByText(message, {exact: true})).toBeVisible();
        await this.dismissErrorDialog();
        await this.expectClosed();
    }
};

exports.NO_ACCESS_TEXT = NO_ACCESS_TEXT;
exports.ACCESS_DENIED = ACCESS_DENIED;
exports.WORKFLOW_DIALOGS = DIALOGS;
