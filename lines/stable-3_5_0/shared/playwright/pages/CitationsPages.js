// @ts-check
/**
 * @file lines/stable-3_5_0/shared/playwright/pages/CitationsPages.js
 *
 * Page objects for the Citations & references feature (spec:
 * lines/stable-3_5_0/docs/specs/U42-citations-and-references.md), shared by
 * the OJS, OMP and OPS suites. App-neutral (PRINCIPLES M2): the one per-app
 * string, the Publication area's name ("Publication" on a journal and a
 * press, "Preprint" on a preprint server), comes from the shared
 * `WorkflowPage` frame's `labels`, which the suite passes in.
 *
 * Surfaces:
 * - ReferencesPage — the workflow's "References" page: the box with the
 *   version's whole list, one reference per line, "Save" and its status,
 *   the line above the box of a published version, "All Versions".
 * - WizardCitations — the submission wizard's Details-step "References"
 *   box and the step's other fields, and the Review step's "References".
 * - ReferencesSettings — Settings › Workflow › Submission › "Metadata":
 *   the "References" item's box and its three choices, and the names of
 *   the screen's items.
 * - landingReferences — the published item's "References" block; with
 *   expectItalic and expectLowered, how a word of it is drawn, and
 *   opensInSameTab, where a link of it leads.
 * - expectNothingAsked — no question stands over the page.
 *
 * DOM facts (ui-library `WorkflowPublicationForm.vue`, `Form/FormPage.vue`,
 * `Form/fields/FieldTextarea.vue`, `FieldMetadataSetting.vue`; lib/pkp
 * `templates/submission/{wizard,review-details}.tpl`; driven 2026-12-30 by
 * the U42 claim check on the three apps):
 * - the box is `textarea[name="citationsRaw"]` on both screens; its
 *   required mark is `.pkpFormFieldLabel__required` in the field's label,
 *   its message `.pkpFieldError` in the field;
 * - the page's form is fetched anew each time the page is opened or a
 *   version chosen. A page left keeps its form on screen until the next
 *   one's has loaded (`WorkflowPage.leftFormGone()` waits that out); a
 *   version chosen takes the form away at once and draws a new one;
 * - "Saving" and "Saved" (`.pkpFormPage__status`) can stand together for a
 *   moment, and "Saved" stays about five seconds, so a save is bounded by
 *   its own answer first;
 * - the wizard sends a step's save up to half a second after the press that
 *   saves it, so a test arms the wait for that save before the press
 *   (`SubmissionWizardPage.armFieldSave(id, 'citationsRaw')`); every step's
 *   panel stays in the DOM, so the readers here take the visible one.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('./BasePage.js');

/** Strings the spec quotes (Fields & validation, Rules 3 and 8, Settings). */
const TEXT = {
    help: 'Enter each reference on a new line so that they can be extracted and recorded separately.',
    settingDescription:
        "Collect a submission's references in a separate field. This may be required to comply with citation-tracking services such as Crossref.",
    settingEnable: 'Enable references metadata',
    required: 'This field is required.',
    noneProvided: 'None provided',
    publishedWarning: 'Warning: This version has been published. Editing it may impact the published content.',
    logEvent: 'Submission metadata updated',
};
exports.CITATIONS_TEXT = TEXT;

/** The References setting's three choices on "Metadata" (Settings bullet 1). */
const LEVELS = {
    doNotRequest: 'Do not request references from the author during submission.',
    ask: 'Ask the author to provide references during submission.',
    require: 'Require the author to provide references before accepting their submission.',
};
exports.REFERENCES_LEVELS = LEVELS;

/** The References box, on the workflow's page and in the wizard. */
const BOX = 'textarea[name="citationsRaw"]';

/** Lines, given as a list or as the text itself, as the box's text. */
const asText = (lines) => (Array.isArray(lines) ? lines.join('\n') : lines);

/** A string for a RegExp. */
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Put the cursor at the end of a box's text and type a new last line with
 * the keyboard, as a person does.
 *
 * @param {import('@playwright/test').Locator} box
 * @param {string} text
 */
async function typeLastLine(box, text) {
    const before = await box.inputValue();
    await box.click();
    await box.press('ControlOrMeta+End');
    if (before !== '') await box.press('Enter');
    await box.pressSequentially(text);
    await expect(box).toHaveValue(before === '' ? text : `${before}\n${text}`);
}

/**
 * Assert that the given locators stand on screen in this order, top to
 * bottom (each one's top edge below the previous one's).
 *
 * @param {import('@playwright/test').Locator[]} locators
 */
async function expectTopToBottom(locators) {
    for (const locator of locators) {
        await expect(locator).toBeVisible({timeout: 30_000});
    }
    // The whole read of the boxes repeats until the order holds: a page
    // still drawing can move an element between two reads of one pass.
    await expect(async () => {
        let previous = -Infinity;
        for (const locator of locators) {
            const box = await locator.boundingBox({timeout: 2_000});
            expect(box, 'an element with a layout box').not.toBeNull();
            expect(box.y).toBeGreaterThan(previous);
            previous = box.y;
        }
    }).toPass({timeout: 30_000});
}
exports.expectTopToBottom = expectTopToBottom;

/** The app's question window ("Create New Version", a confirmation): the one kind a page asks with. */
function questionWindow(page) {
    return page.locator('[data-cy="dialog"]');
}
exports.questionWindow = questionWindow;

/**
 * Nothing was asked: the app shows no question window, and the browser none
 * of its own. Call it once the step's effect shows (the next page, "Saved"),
 * which bounds the read; `questionWindow()` is where a question that does
 * come is found ("Create New Version"), for the positive control.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{messages: string[]}} dialogs the page's `recordBrowserDialogs()` (SubmissionFilesPages.js)
 */
exports.expectNothingAsked = async function expectNothingAsked(page, dialogs) {
    await expect(questionWindow(page)).toHaveCount(0);
    expect(dialogs.messages, 'the browser asked nothing').toEqual([]);
};

// ---------------------------------------------------------------------------
// The workflow's "References" page (Rules 3–7)
// ---------------------------------------------------------------------------

exports.ReferencesPage = class ReferencesPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {import('./WorkflowPage.js').WorkflowPage} frame the open workflow panel
     */
    constructor(page, frame) {
        super(page);
        this.frame = frame;
    }

    /** The page's heading text ("Publication: References", "Preprint: References"). */
    headingText() {
        return `${this.frame.labels.publicationHeading}: References`;
    }

    /** The Publication area's "References" entry. */
    menuEntry() {
        return this.frame.pageLink('References');
    }

    /** Open "References" from the open workflow panel and wait for its box. */
    async open() {
        await this.frame.selectPage('References');
        await this.expectLoaded();
    }

    /** Leave for another page of the Publication area and open "References" again (its form is fetched anew). */
    async leaveAndReopen(otherPage = 'Title & Abstract') {
        await this.frame.selectPage(otherPage);
        await this.open();
    }

    /** The page's heading and its box show. */
    async expectLoaded() {
        await this.frame.expectHeading(this.headingText());
        await expect(this.box()).toBeVisible({timeout: 30_000});
    }

    /** The "References" box. */
    box() {
        return this.frame.primaryColumn().locator(BOX);
    }

    /** The box found by its label, as a screen reader names it. */
    labelledBox() {
        return this.frame.primaryColumn().getByRole('textbox', {name: /^References/});
    }

    /** The box's field: label, required mark, help text, message. */
    field() {
        return this.frame.primaryColumn().locator('.pkpFormField').filter({has: this.page.locator(BOX)});
    }

    /** The box's help text. */
    help() {
        return this.field().getByText(TEXT.help, {exact: true});
    }

    /** The "* Required" mark on the box's label. */
    requiredMark() {
        return this.field().locator('.pkpFormFieldLabel__required');
    }

    saveButton() {
        return this.frame.primaryColumn().getByRole('button', {name: 'Save', exact: true});
    }

    /** The status beside "Save" ("Saving", "Saved"). */
    status(text) {
        return this.frame.primaryColumn().locator('.pkpFormPage__status').filter({hasText: text});
    }

    /** The line above the box of a published version (Rule 3). */
    publishedWarning() {
        return this.frame.primaryColumn().getByText(TEXT.publishedWarning, {exact: true});
    }

    /** The box holds exactly these lines, in this order (`[]`: it is empty). */
    async expectLines(lines) {
        await expect(this.box()).toHaveValue(asText(lines), {timeout: 30_000});
    }

    /** Replace the box's whole text (`[]` empties it). */
    async fill(lines) {
        await this.box().fill(asText(lines));
    }

    /** Type a new last line. */
    async typeLastLine(text) {
        await typeLastLine(this.box(), text);
    }

    /**
     * Press "Save": its answer is OK, then "Saved" shows alone beside the
     * button. With `readSaving`, the request is held until "Saving" has
     * been read (it stands only as long as the request).
     *
     * @param {{readSaving?: boolean}} [options]
     */
    async save({readSaving = false} = {}) {
        const isSave = (/** @type {string} */ url) => /\/publications\/\d+$/.test(new URL(url).pathname);
        let release = () => {};
        const released = new Promise((resolve) => {
            release = () => resolve(undefined);
        });
        const matcher = (/** @type {URL} */ url) => isSave(url.href);
        const hold = async (/** @type {import('@playwright/test').Route} */ route) => {
            if (route.request().method() !== 'GET') await released;
            await route.continue();
        };
        if (readSaving) await this.page.route(matcher, hold);
        const answered = this.page.waitForResponse(
            (r) => isSave(r.url()) && r.request().method() !== 'GET',
            {timeout: 30_000}
        );
        await this.saveButton().click();
        if (readSaving) {
            try {
                await expect(this.status('Saving')).toBeVisible({timeout: 15_000});
            } finally {
                release();
            }
        }
        expect((await answered).ok(), 'the "Save" of the references').toBe(true);
        if (readSaving) await this.page.unroute(matcher, hold);
        await expect(this.status('Saving')).toHaveCount(0, {timeout: 30_000});
        await expect(this.status('Saved')).toBeVisible({timeout: 30_000});
    }

    /**
     * The page's content under the version and publishing controls is the
     * box with its label and help text, and "Save", and nothing else: no
     * other text and no other control (Rules 3, 6).
     */
    async expectOnlyTheBox() {
        const column = this.frame.primaryColumn();
        await expect(this.box()).toBeVisible({timeout: 30_000});
        await expect(column).toHaveText(new RegExp(`^\\s*References\\s+${escapeRegExp(TEXT.help)}\\s+Save\\s*$`), {
            useInnerText: true,
            timeout: 30_000,
        });
        await expect(
            column.locator('button, a, input:not([type="hidden"]), select, textarea, table, iframe').filter({visible: true})
        ).toHaveCount(2);
    }

    /**
     * Choose a version under "All Versions" while "References" is open and
     * wait for that version's box: the choice takes the box away and draws
     * a new one, so the old one's leaving bounds a read of two versions
     * with the same list.
     *
     * @param {number} number
     */
    async chooseVersion(number) {
        const old = await this.box().elementHandle();
        await this.frame.chooseVersion(number);
        await this.page.waitForFunction((el) => !el || !el.isConnected, old, {timeout: 30_000});
        await this.expectLoaded();
    }
};

// ---------------------------------------------------------------------------
// The submission wizard (Rule 8)
// ---------------------------------------------------------------------------

exports.WizardCitations = class WizardCitations extends BasePage {
    /** The Details step's "References" box. */
    referencesBox() {
        return this.page.locator(BOX);
    }

    /** Its field: label, required mark, help text, message. */
    referencesField() {
        return this.page.locator('.pkpFormField').filter({has: this.referencesBox()});
    }

    referencesRequiredMark() {
        return this.referencesField().locator('.pkpFormFieldLabel__required');
    }

    referencesHelp() {
        return this.referencesField().getByText(TEXT.help, {exact: true});
    }

    /** The message under the box ("This field is required."). */
    referencesError() {
        return this.referencesField().locator('.pkpFieldError');
    }

    /** The box holds exactly these lines, in this order. */
    async expectLines(lines) {
        await expect(this.referencesBox()).toHaveValue(asText(lines), {timeout: 30_000});
    }

    /** Replace the box's whole text. */
    async fill(lines) {
        await this.referencesBox().fill(asText(lines));
    }

    /** Type a new last line. */
    async typeLastLine(text) {
        await typeLastLine(this.referencesBox(), text);
    }

    /** The visible fields of the open step, top to bottom (their labels carry "* Required" where marked). */
    stepFieldLabels() {
        return this.page.locator('.submissionWizard__stepForm .pkpFormField__heading .pkpFormFieldLabel').filter({visible: true});
    }

    /** The open step's fields are exactly these, top to bottom ("Title", "Keywords", …; the required mark left out). */
    async expectStepFields(labels) {
        await expect(this.stepFieldLabels()).toHaveText(
            labels.map((label) => new RegExp(`^\\s*${escapeRegExp(label)}\\s*(\\*\\s*Required)?\\s*$`)),
            {timeout: 30_000}
        );
    }

    /**
     * The lists on the open step (a list panel or a table): none on
     * "Details" (Rule 6), one on "Upload Files" and "Contributors", the
     * positive control read the same way.
     */
    stepLists() {
        return this.page.locator('.pkpSteps').locator('.listPanel, table').filter({visible: true});
    }

    /** Review's sections by heading ("Details"; per language "Details (English)"). */
    reviewPanel(name) {
        return this.page.locator('.submissionWizard__reviewPanel').filter({
            visible: true,
            has: this.page.locator('h3', {hasText: new RegExp(`^\\s*${escapeRegExp(name)}\\s*$`)}),
        });
    }

    /** The names of a Review section's items, top to bottom ("Title", "Keywords", …; read with `toHaveText`). */
    reviewItemNames(panel) {
        return this.reviewPanel(panel).locator('h4');
    }

    /** "References" in a Review section. */
    reviewItem(panel = 'Details') {
        return this.reviewPanel(panel)
            .locator('.submissionWizard__reviewPanel__item')
            .filter({has: this.page.locator('h4', {hasText: /^\s*References\s*$/})});
    }

    /** The references Review lists, one per line (read with `toHaveText`). */
    reviewEntries(panel = 'Details') {
        return this.reviewItem(panel).locator('.submissionWizard__reviewPanel__citation');
    }

    /** Review lists exactly these references; `[]` reads "None provided". */
    async expectReviewReferences(lines, panel = 'Details') {
        if (lines.length) {
            await expect(this.reviewEntries(panel)).toHaveText(lines, {timeout: 30_000});
            return;
        }
        await expect(this.reviewItem(panel).locator('.submissionWizard__reviewPanel__item__value')).toHaveText(
            TEXT.noneProvided,
            {timeout: 30_000}
        );
        await expect(this.reviewEntries(panel)).toHaveCount(0);
    }

    /** The complaints above "References" on Review ("This field is required."). */
    reviewWarnings(panel = 'Details') {
        return this.reviewItem(panel).locator('.pkpNotification');
    }
};

// ---------------------------------------------------------------------------
// Settings › Workflow › Submission › "Metadata" (Settings bullet 1)
// ---------------------------------------------------------------------------

exports.ReferencesSettings = class ReferencesSettings extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
    }

    /** Open the screen by its address (a new load each time). */
    async open() {
        await this.page.goto(this.contextUrl(this.contextPath, '/management/settings/workflow'));
        await this.page.locator('#metadata-button').click();
        await expect(this.enableBox()).toBeVisible({timeout: 30_000});
    }

    form() {
        return this.page.locator('[id="metadata"] form');
    }

    /** The names of the screen's items that a box switches on ("Keywords", …, "References", …). */
    itemNames() {
        return this.form().locator('.pkpFormField--metadata > legend');
    }

    /** The "References" item: its name, description, box and choices. */
    item() {
        return this.form().locator('.pkpFormField--metadata').filter({has: this.enableBox()});
    }

    /** "Enable references metadata". */
    enableBox() {
        return this.page.getByRole('checkbox', {name: TEXT.settingEnable, exact: true});
    }

    /**
     * One of the three choices, there while the box is ticked.
     *
     * @param {'doNotRequest' | 'ask' | 'require'} level
     */
    choice(level) {
        return this.page.getByRole('radio', {name: LEVELS[level], exact: true});
    }

    /**
     * The box is ticked with this choice, or unticked with no choice shown.
     *
     * @param {'off' | 'doNotRequest' | 'ask' | 'require'} level
     */
    async expectLevel(level) {
        if (level === 'off') {
            await expect(this.enableBox()).not.toBeChecked({timeout: 30_000});
            await expect(this.item().getByRole('radio')).toHaveCount(0);
            return;
        }
        await expect(this.enableBox()).toBeChecked({timeout: 30_000});
        await expect(this.choice(level)).toBeChecked({timeout: 30_000});
    }

    /**
     * Under "References" stand the item's description, the box and its
     * three choices, and nothing else: no other text and no other control
     * (Rule 6: nothing about looking references up). The box is ticked.
     */
    async expectOnlyTheLevels() {
        const words = ['References', TEXT.settingDescription, TEXT.settingEnable, ...Object.values(LEVELS)];
        await expect(this.item()).toHaveText(new RegExp(`^\\s*${words.map(escapeRegExp).join('\\s+')}\\s*$`), {
            useInnerText: true,
            timeout: 30_000,
        });
        await expect(this.item().locator('input, select, textarea, button, a').filter({visible: true})).toHaveCount(
            1 + Object.keys(LEVELS).length
        );
    }

    /**
     * Tick or untick the box, pick the choice and press "Save", bounded by
     * the settings' own answer and the form's "Saved".
     *
     * @param {'off' | 'doNotRequest' | 'ask' | 'require'} level
     */
    async saveLevel(level) {
        await this.enableBox().setChecked(level !== 'off');
        if (level !== 'off') await this.choice(level).check();
        const answered = this.page.waitForResponse(
            (r) => /\/api\/v1\/contexts\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET',
            {timeout: 30_000}
        );
        await this.form().getByRole('button', {name: 'Save', exact: true}).click();
        expect((await answered).ok(), 'the "Save" of the "Metadata" settings').toBe(true);
        await expect(this.form().locator('.pkpFormPage__status').filter({hasText: 'Saved'})).toBeVisible({timeout: 30_000});
    }
};

// ---------------------------------------------------------------------------
// The published item's page (Rule 10)
// ---------------------------------------------------------------------------

/**
 * The landing page's "References" block (`.item.references`: an h2, then a
 * `.value` holding one paragraph per reference).
 *
 * @param {import('@playwright/test').Page} page
 */
exports.landingReferences = function landingReferences(page) {
    const block = page.locator('.item.references');
    return {
        block,
        heading: block.getByRole('heading', {name: 'References'}),
        paragraphs: block.locator('.value p'),
    };
};

/** A word of a published reference is drawn in italics (Rule 10b). */
exports.expectItalic = async function expectItalic(locator) {
    await expect(locator).toHaveCSS('font-style', 'italic', {timeout: 30_000});
};

/** A figure of a published reference stands lower than the text before it (Rule 10b, "H₂O"). */
exports.expectLowered = async function expectLowered(locator) {
    await locator.page().waitForLoadState('load', {timeout: 30_000});
    await expect
        .poll(
            () =>
                locator.evaluate((el) => {
                    const before = document.createRange();
                    before.selectNodeContents(/** @type {Node} */ (el.previousSibling));
                    return el.getBoundingClientRect().bottom - before.getBoundingClientRect().bottom;
                }),
            {timeout: 30_000, message: 'how far the figure hangs below the text before it, in pixels'}
        )
        .toBeGreaterThan(0);
};

/**
 * Press a link of the page: it opens `address` in the same tab. The caller
 * stubs the address's host in the page's own context first. The page the
 * link stands on is open again on return.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} link
 * @param {string} address as the address bar shows it
 */
exports.opensInSameTab = async function opensInSameTab(page, link, address) {
    const from = page.url();
    const tabs = page.context().pages().length;
    await link.click();
    await expect.poll(() => page.url(), {timeout: 30_000}).toBe(address);
    expect(page.context().pages(), 'no new tab').toHaveLength(tabs);
    await page.goto(from);
};
