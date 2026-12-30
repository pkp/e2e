// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ojs/playwright/pages/PublicationMetadataPages.js
 *
 * OJS page objects of the Publication metadata feature
 * (spec: lines/stable-3_5_0/docs/specs/U40-publication-metadata.md). What
 * the three apps share (the publication forms, the language panel, the
 * settings tabs, Tools › "Permissions") is in
 * shared/playwright/pages/PublicationMetadataPages.js.
 *
 * - `PublicationScreen`: a journal's publishing (`PublishScreen`) with the
 *   publication forms on top, so that one object opens, edits and publishes.
 *   `gotoWorkflow()`, `openStage()` and `notifyParticipant()` are for the
 *   U42 suite.
 * - `ReaderMetadata`: the article's public page: its "License" block and its
 *   "Data Availability Statement" block.
 * - `createIssue()` and `publishIssue()`: the Issues page, for the kept check
 *   scripts of other features.
 */
const {expect} = require('@playwright/test');
const {waitForJQueryIdle} = require('../support/legacy.js');
const {waitForEditorReady} = require('../../../../shared/playwright/support/richtext.js');
const {withPublicationForms, readRichText} = require('../../../../shared/playwright/pages/PublicationMetadataPages.js');
const {workflowAddress} = require('../../../../shared/playwright/support/workflow-address.js');
const {PublishScreen, ReaderArticle} = require('./PublishSchedulePages.js');

/** The reset's button and message on a journal (Rule 14). */
exports.RESET_TEXTS = {
    button: 'Reset Article Permissions',
    done: 'Article permissions were successfully reset.',
};

/**
 * Wait for a context-settings form save (Settings › Workflow / Distribution
 * forms POST to /api/v1/contexts/{id}).
 *
 * @param {import('@playwright/test').Page} page
 */
exports.waitForContextSettingsSave = function waitForContextSettingsSave(page) {
    return page.waitForResponse(
        (r) =>
            r.url().includes('/api/v1/contexts/') &&
            r.request().method() === 'POST' &&
            r.ok(),
        {timeout: 30_000}
    );
};

exports.PublicationScreen = class PublicationScreen extends withPublicationForms(PublishScreen) {
    /** Publish the version on screen into a published issue: "Status: Published". */
    async publishInto(issue) {
        await this.pressPublishAndPickIssue(issue);
        await this.confirmPublishing('Publish');
        await this.expectPublicationStatus('Published');
    }

    /** Schedule the version on screen into an issue not yet published: "Status: Scheduled". */
    async scheduleInto(issue) {
        await this.pressPublishAndPickIssue(issue);
        await this.confirmPublishing('Schedule For Publication');
        await this.expectPublicationStatus('Scheduled');
    }

    /**
     * Set a rich-text box's content through the editor itself, for a box that
     * is not what the test is about.
     *
     * @param {string} editorId e.g. 'contributor-biography-control-en'
     * @param {string} html
     */
    async setRichText(editorId, html) {
        await waitForEditorReady(this.page, editorId);
        await this.page.evaluate(
            ([id, value]) => {
                // @ts-ignore tinymce is the page's global
                const editor = window.tinymce.get(id);
                editor.setContent(value);
                editor.fire('change');
            },
            [editorId, html]
        );
    }

    /** What a rich-text box holds. */
    async richTextContent(editorId) {
        return readRichText(this.page, editorId);
    }

    /** The first rich-text box's "Word Count: {n}/{limit}" line (the Abstract's). */
    wordLimitLine() {
        return this.page.locator('.pkpFormField--richTextarea__wordLimit').first();
    }

    /**
     * The window "Select an issue to schedule for publication", which comes
     * first when a submission without an issue is scheduled: choose the
     * issue by its label and save it. The publishing's last window follows
     * (`WorkflowPage.publishWindow()`; U24 S4, S14).
     *
     * @param {string} issueLabel e.g. "Vol. 1 No. 2 (2014)"
     */
    async chooseIssueToSchedule(issueLabel) {
        await this.expectIssueWindow();
        await this.pickIssue(issueLabel);
        await this.saveIssueWindow();
    }

    /**
     * Open a submission's workflow (editorial or author view). Waits on the
     * "Publication" menu group, not the "Workflow:" heading — a published
     * submission's workflow can open on a Publication page without it.
     */
    async gotoWorkflow(submissionId, {author = false} = {}) {
        await this.page.goto(workflowAddress(this.contextPath, submissionId, {author}));
        await expect(
            this.page.getByRole('link', {name: 'Publication', exact: true})
        ).toBeVisible({timeout: 30_000});
    }

    /**
     * Open a stage screen ("Submission", "Production", …) from the side
     * menu and wait for its "Workflow: {name}" heading. A published item's
     * workflow opens on a Publication page, so the Participants panel needs
     * this first. The menu's link is the last of that name (the header's
     * navigation carries the same word).
     */
    async openStage(name) {
        await this.page.getByRole('link', {name, exact: true}).last().click();
        await expect(
            this.page.getByRole('heading', {name: `Workflow: ${name}`})
        ).toBeVisible({timeout: 30_000});
    }

    /**
     * On a stage screen's Participants panel, open a participant's "Notify"
     * window, pick the "Discussion (Submission)" template, replace the
     * message and press "Notify": the one mail a test sends itself (the
     * positive control of a mailbox absence, PRINCIPLES A8) and one
     * discussion task for the participant. Bounded by the send answering OK.
     *
     * @param {string} displayName e.g. 'Xena Spare'
     * @param {string} message html, e.g. '<p>Control u40s1…</p>'
     */
    async notifyParticipant(displayName, message) {
        await this.page
            .getByRole('button', {name: `${displayName} More Actions`})
            .first()
            .click();
        await this.page.getByRole('menuitem', {name: 'Notify', exact: true}).click();
        const form = this.page.locator('form#notifyForm');
        const notifyButton = form.getByRole('button', {name: 'Notify', exact: true});
        await expect(notifyButton).toBeVisible({timeout: 30_000});
        // The template's body is put into the box with `setContent`, and an
        // editor still starting loads its textarea's empty value over it
        // when its content stylesheets arrive, so the choice waits for the
        // editor to be `initialized` (patterns.md "UI realities"; the
        // ci-triage classes "The Notify window's template body never
        // landing in the editor under load" and "OPS U35 S6 'Notify'
        // message read before the template fills it",
        // `.reports/flake-1209/ops-u35s6/diagnosis.md`). A closed Notify
        // window leaves its editor registered in TinyMCE, so the box is
        // the one inside the form that is on screen now.
        const id = await form.locator('textarea[name="message"]').getAttribute('id');
        await waitForEditorReady(this.page, id);
        const bodyFetched = this.page.waitForResponse(
            (r) => /fetch-template-body/.test(r.url()) && r.ok(),
            {timeout: 30_000}
        );
        await form.locator('select[name="template"]').selectOption({label: 'Discussion (Submission)'});
        await bodyFetched;
        await waitForJQueryIdle(this.page);
        // The template's body lands in the box a beat after its fetch
        // answers; a message set before that is overwritten by it. Wait for
        // the box to hold the template, then replace it and read it back.
        await expect
            .poll(() => this.page.evaluate((editor) => window.tinymce.get(editor).getContent().trim(), id), {
                timeout: 30_000,
            })
            .not.toBe('');
        await this.page.evaluate(
            ([editor, value]) => {
                const box = window.tinymce.get(editor);
                box.setContent(value);
                box.fire('change');
            },
            [id, message]
        );
        await expect
            .poll(() => this.page.evaluate((editor) => window.tinymce.get(editor).getContent(), id), {
                timeout: 30_000,
            })
            .toBe(message);
        const sent = this.page.waitForResponse(
            (r) => /send-notification/.test(r.url()) && r.ok(),
            {timeout: 30_000}
        );
        await notifyButton.click();
        await sent;
        await waitForJQueryIdle(this.page);
    }
};

/** The article's public page as far as its metadata goes (Rule 15). */
exports.ReaderMetadata = class ReaderMetadata extends ReaderArticle {
    licenseBlock() {
        return this.page.locator('.item.copyright');
    }

    statementBlock() {
        return this.page.locator('section.item.dataAvailability');
    }

    /**
     * The "License" block holds exactly this: the heading, then the
     * copyright line and the Creative Commons badge with its sentence
     * (`badge`), or a link to `link.url` labelled `link.label`, then the
     * License Terms. What is not given is not there.
     *
     * @param {{copyright?: string, badge?: string, link?: {url: string, label: string}, terms?: string}} parts
     */
    async expectLicenseBlock({copyright, badge, link, terms}) {
        const block = this.licenseBlock();
        const text = ['License', copyright, badge, link?.label, terms].filter(Boolean).join(' ');
        await expect
            .poll(async () => (await block.innerText()).replace(/\s+/g, ' ').trim(), {timeout: 30_000})
            .toBe(text);
        await expect(block.getByRole('heading', {name: 'License', exact: true})).toBeVisible();
        await expect(block.locator('img')).toHaveCount(badge ? 1 : 0);
        await expect(block.locator('a.copyright')).toHaveCount(link ? 1 : 0);
        if (link) {
            await expect(block.locator('a.copyright')).toHaveAttribute('href', link.url);
        }
    }

    /** The "Data Availability Statement" block shows this text, above the "License" block. */
    async expectStatementAboveLicense(text) {
        await expect(this.statementBlock().getByRole('heading')).toHaveText('Data Availability Statement');
        await expect(this.statementBlock()).toContainText(text);
        const statement = await this.statementBlock().boundingBox();
        const license = await this.licenseBlock().boundingBox();
        expect(statement && license && statement.y < license.y, 'the statement stands above "License"').toBe(true);
    }

    /** No "Data Availability Statement" block and no such heading. */
    async expectNoStatement() {
        await expect(this.title()).toBeVisible();
        await expect(this.statementBlock()).toHaveCount(0);
        await expect(this.page.getByText('Data Availability Statement')).toHaveCount(0);
    }
};

/**
 * Create an issue through Issues › Future Issues › "Create Issue" (legacy
 * grid). Leaves the page on /manageIssues.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} contextPath
 * @param {{volume: string, number: string, year: string, title: string}} data
 */
exports.createIssue = async function createIssue(page, contextPath, {volume, number, year, title}) {
    await page.goto(`/index.php/${contextPath}/manageIssues`);
    await page.getByRole('link', {name: 'Create Issue'}).click();
    const modal = page
        .getByRole('dialog')
        .filter({has: page.locator('input[name="volume"]')});
    await expect(modal.locator('input[name="volume"]')).toBeVisible({timeout: 30_000});
    await modal.locator('input[name="volume"]').fill(volume);
    await modal.locator('input[name="number"]').fill(number);
    await modal.locator('input[name="year"]').fill(year);
    await modal.locator('input[name="title[en]"]').fill(title);
    await modal.getByRole('button', {name: 'Save', exact: true}).click();
    await expect(modal.locator('input[name="volume"]')).toHaveCount(0, {timeout: 30_000});
    await waitForJQueryIdle(page);
};

/**
 * Publish the future issue whose row carries the given identification,
 * unticking "Send an email about this to all registered users." so the
 * shared Mailpit stays quiet. Assumes the page is on /manageIssues.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} identification e.g. 'Vol. 2 No. 1 (2025)'
 */
exports.publishIssue = async function publishIssue(page, identification) {
    const row = page.locator('tr.gridRow').filter({hasText: identification});
    await row.locator('a.show_extras').click();
    await waitForJQueryIdle(page);
    await page.getByRole('link', {name: 'Publish Issue'}).click();
    const dialog = page
        .getByRole('dialog')
        .filter({hasText: 'Are you sure you want to publish the new issue?'});
    const mailToggle = dialog.locator('input[type="checkbox"]').first();
    await expect(mailToggle).toBeVisible({timeout: 30_000});
    await mailToggle.uncheck();
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    await expect(dialog).toHaveCount(0, {timeout: 30_000});
    await waitForJQueryIdle(page);
};
