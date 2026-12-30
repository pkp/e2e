// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/pages/DecisionPage.js
 *
 * The full-page decision wizard (decision/record/{id}) on a preprint server
 * of stable-3_5_0: the Production stage's "Decline Submission" and "Revert
 * Decline" (each one "Notify Authors" step and "Record Decision"), then the
 * completion dialog ("Submission Declined", "Submission Reactivated") whose
 * "View Submission Summary" link returns to the address the wizard was opened
 * from. `record()` and `completeAll()` only reach a state (U15 S12, U23);
 * the step list, the completion dialog read before it is left and the way
 * back are U33's. For *Editorial decision recording* (U34, spec
 * lines/stable-3_5_0/docs/specs/U34-editorial-decision-recording.md): the
 * address a decision is typed at (Rule 12), the heading and the sentence
 * under it, the rail a one-page wizard does not draw (Rule 1), the footer,
 * "Skip this email" and its notice (Rules 3, 10), and the "Error" window of a
 * decision on a posted preprint. The email page's own controls are in
 * `DecisionWizardPages.js`.
 *
 * DOM facts (.reports/U34-stable-3_5_0/screen-notes.md): the sentence is
 * `.app__pageDescription`, the footer `.decision__footer`; with one step the
 * whole rail is in the page for a screen reader alone
 * (`.pkpSteps__buttonWrapper.-screenReader`, 1 px), which `toBeVisible()`
 * calls visible, so whether it is drawn is read from its box.
 */
const {expect} = require('@playwright/test');

/** The step list's accessible name (lib/pkp `editor.decision.completeSteps`). */
const STEPS_LIST = 'Complete the following steps to take this decision';

/** The skipped page's notice (lib/pkp `editor.decision.emailSkipped`). */
const SKIPPED_NOTICE = 'This step has been skipped and no email will be sent.';

/** The refusal of a decision on a posted preprint (U34 Rule 10). */
const ALREADY_PUBLISHED =
    'You can not record a decision or recommend a decision for this submission because it has already been published.';

exports.SKIPPED_NOTICE = SKIPPED_NOTICE;
exports.ALREADY_PUBLISHED = ALREADY_PUBLISHED;

exports.DecisionPage = class DecisionPage {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        this.page = page;
        this.continueButton = page.getByRole('button', {name: 'Continue', exact: true});
        this.recordButton = page.getByRole('button', {name: 'Record Decision', exact: true});
        this.viewSubmissionLink = page.getByRole('link', {name: 'View Submission'});
    }

    /**
     * The wizard's address for a decision typed by hand (U34 Rule 12; its
     * footnote s1 gives the numbers).
     */
    static recordUrl(contextPath, submissionId, decision) {
        return `/index.php/${contextPath}/decision/record/${submissionId}?decision=${decision}`;
    }

    /** The page's level-1 heading. */
    heading() {
        return this.page.locator('h1.app__pageHeading');
    }

    /** The h1 reads the decision's name alone, no page name after it: a one-page wizard (U34 Rule 1). */
    async expectTitleAlone(title) {
        await expect(this.heading()).toHaveText(title, {timeout: 30_000});
    }

    /** The sentence under the heading (U34 Rule 11's table). */
    pageDescription() {
        return this.page.locator('.app__pageDescription');
    }

    /**
     * The wizard page is open under the given decision title: the h1 reads
     * "{Decision}: {Step}" on multi-step wizards and plain "{Decision}" on
     * single-step ones (templates/decision/record.tpl).
     */
    async expectOpen(title) {
        const escaped = title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        await expect(
            this.page.getByRole('heading', {name: new RegExp(`^${escaped}(:|$)`), level: 1})
        ).toBeVisible({timeout: 30_000});
    }

    /**
     * Wait for the current step's email composer to finish loading its
     * template (patterns.md pitfall 12: a submit during the load mask posts
     * an empty body that fails server-side validation).
     */
    async awaitComposerLoaded() {
        await expect(this.page.locator('.composer__loadingTemplateMask')).toHaveCount(0, {
            timeout: 30_000,
        });
    }

    /** The wizard's step rail items ("1 Notify Authors", …). */
    stepItems() {
        return this.page.getByRole('list', {name: STEPS_LIST}).getByRole('listitem');
    }

    /**
     * The rail lists exactly these steps, in order (each matched as a
     * substring, so the leading number is ignored): the one read that
     * states which pages the wizard has and that it has no other.
     */
    async expectSteps(labels) {
        await expect(this.stepItems()).toHaveText(
            labels.map((label) => new RegExp(label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))),
            {timeout: 30_000}
        );
    }

    /** The current step's level-2 heading ("Notify Authors"). */
    stepHeading(label) {
        return this.page.getByRole('heading', {name: label, exact: true, level: 2});
    }

    /**
     * A one-page wizard (U34 Rule 1): the panel `label` stands under the
     * sentence, it is the only page the wizard has, and no rail is drawn. The
     * list a screen reader gets names that page alone, which also says that
     * the rail measured is there to be measured.
     */
    async expectNoRail(label) {
        await expect(this.stepHeading(label)).toBeVisible({timeout: 30_000});
        await this.expectSteps([label]);
        await expect(this.page.locator('.pkpStep')).toHaveCount(1);
        await expect
            .poll(
                async () => {
                    const [rail, sentence, panel] = await Promise.all([
                        this.page.locator('.pkpSteps__buttonWrapper').boundingBox(),
                        this.pageDescription().boundingBox(),
                        this.stepHeading(label).boundingBox(),
                    ]);
                    if (!rail || !sentence || !panel) return 'not laid out';
                    if (rail.width > 2 || rail.height > 2) return 'a rail is drawn';
                    return panel.y >= sentence.y + sentence.height ? 'panel under the sentence' : 'panel elsewhere';
                },
                {timeout: 30_000}
            )
            .toBe('panel under the sentence');
    }

    // ---------------------------------------------------------------------
    // The footer and "Skip this email" (U34 Rules 3, 10)
    // ---------------------------------------------------------------------

    /** The footer's button labels, left to right ("Skip this email", "Cancel", …). */
    async footerLabels() {
        const labels = await this.page.locator('.decision__footer').getByRole('button').allInnerTexts();
        return labels.map((s) => s.trim()).filter(Boolean);
    }

    /** The footer holds exactly these buttons, left to right (auto-waited). */
    async expectFooter(labels) {
        await expect.poll(() => this.footerLabels(), {timeout: 30_000}).toEqual(labels);
    }

    /** The footer's "Skip this email". */
    skipButton() {
        return this.page.getByRole('button', {name: 'Skip this email', exact: true});
    }

    /** The skipped page's notice, in place of the letter. */
    skippedNotice() {
        return this.page.getByText(SKIPPED_NOTICE);
    }

    /** The notice's "Don't skip this email". */
    dontSkipButton() {
        return this.page.getByRole('button', {name: "Don't skip this email", exact: true});
    }

    /** Press "Skip this email": the notice stands in place of the letter, and the button goes. */
    async skipEmail() {
        await this.awaitComposerLoaded();
        await this.skipButton().click();
        await expect(this.skippedNotice()).toBeVisible({timeout: 30_000});
        await expect(this.dontSkipButton()).toBeVisible();
        await expect(this.skipButton()).toHaveCount(0);
    }

    /** The "Error" window of a refused recording. */
    errorDialog() {
        return this.page.getByRole('dialog', {name: 'Error', exact: true});
    }

    /**
     * Press "Record Decision" on a decision the preprint can no longer take:
     * the "Error" window reads `message` and no closing window opens (U34
     * Rule 10). Returned open.
     */
    async recordRefusedByError(message = ALREADY_PUBLISHED) {
        await this.awaitComposerLoaded();
        await this.recordButton.click();
        const dialog = this.errorDialog();
        await expect(dialog).toContainText(message, {timeout: 30_000});
        await expect(this.viewSubmissionLink).toHaveCount(0);
        return dialog;
    }

    /** The completion dialog by its exact title ("Submission Declined", "Submission Reactivated"). */
    completionDialog(title) {
        return this.page.getByRole('dialog', {name: title, exact: true});
    }

    /**
     * Press "Record Decision" and wait for the completion dialog titled
     * `title`, returned for the caller to read before it is left. The click
     * is retried while the wizard re-renders under it, but never once the
     * decisions POST is on the wire (recording twice is not idempotent; the
     * same guard as `record()`).
     */
    async recordDecision(title) {
        await this.awaitComposerLoaded();
        const dialog = this.completionDialog(title);
        let posted = false;
        this.page
            .waitForRequest((r) => r.url().includes('/decisions') && r.method() === 'POST', {
                timeout: 60_000,
            })
            .then(
                () => (posted = true),
                () => {}
            );
        await expect(async () => {
            if (!(await dialog.count()) && !posted) {
                try {
                    await this.recordButton.click({timeout: 2_000});
                } catch {
                    // retried by toPass; success is the completion dialog
                }
            }
            expect(await dialog.count()).toBeGreaterThan(0);
        }).toPass({intervals: [500, 1_000, 2_000], timeout: 60_000});
        await expect(dialog).toBeVisible();
        return dialog;
    }

    /**
     * Follow the completion dialog's "View Submission Summary" link, its
     * only control, back to the address the wizard was opened from. The
     * caller asserts the landing (the workflow panel's header).
     */
    async viewSubmission() {
        await this.viewSubmissionLink.click();
        await this.page.waitForURL((u) => /\/dashboard\/editorial/.test(u.pathname), {
            waitUntil: 'commit',
            timeout: 30_000,
        });
    }

    /**
     * Record the decision and return through "View Submission". The wizard
     * can re-render under the click (seen on the OMP twin of the OJS page
     * object), so the click is outcome-keyed and bounded: success is the
     * success dialog's "View Submission" link; no further click once the
     * decisions POST is on the wire (recording twice is not idempotent).
     */
    async record() {
        await this.awaitComposerLoaded();
        let posted = false;
        this.page
            .waitForRequest((r) => r.url().includes('/decisions') && r.method() === 'POST', {
                timeout: 60_000,
            })
            .then(
                () => (posted = true),
                () => {}
            );
        await expect(async () => {
            if (!(await this.viewSubmissionLink.count()) && !posted) {
                try {
                    await this.recordButton.click({timeout: 2_000});
                } catch {
                    // retried by toPass; success is the completion link
                }
            }
            expect(await this.viewSubmissionLink.count()).toBeGreaterThan(0);
        }).toPass({intervals: [500, 1_000, 2_000], timeout: 60_000});
        await this.viewSubmissionLink.click();
    }

    /**
     * Walk every remaining step with no per-step input: wait out composer
     * loads, "Continue" until "Record Decision" appears, record, and follow
     * "View Submission" back. The caller asserts the landing (the dashboard's
     * workflow panel, `EditorialDashboardPage.expectWorkflowOpen()`).
     */
    async completeAll({maxSteps = 6} = {}) {
        for (let i = 0; i < maxSteps; i++) {
            await this.awaitComposerLoaded();
            if (await this.recordButton.isVisible()) {
                await this.record();
                return;
            }
            await this.continueButton.click();
        }
        throw new Error(`DecisionPage.completeAll: no "Record Decision" button within ${maxSteps} steps`);
    }
};
