// @ts-check
/**
 * @file shared/playwright/pages/ReviewSettingsPages.js
 *
 * Settings › Workflow › "Review" (spec
 * docs/specs/U29-review-setup-and-review-forms.md): the page with its
 * side tabs, the "Setup" and "Reviewer Guidance" forms, the "Review Forms"
 * list with its row actions and the form window's three tabs. The
 * recommendations have no side tab (Rule 17). The screen is the same
 * pkp-lib page on a journal and a press, so it lives here; the strings a
 * press words differently (the library tab, a second guideline box) are
 * passed in by the suite or read through a parameter, never hard-coded
 * from one app (PRINCIPLES M2).
 *
 * DOM facts (screen notes `.reports/U29/screen-notes.md`, confirmed live
 * 2026-09-06 on OJS):
 * - the side tabs write `#reviewSetup`, `#reviewerGuidance` and
 *   `#reviewForms` into the address and those ids are the tab panels; a reload lands on "Submission" › "Disable Submissions" whatever
 *   tab was open (register A4), so "reopen" runs the tab chain again;
 * - "Setup" and "Reviewer Guidance" are ui-library forms: a refused box's
 *   reason is `.pkpFieldError` inside its `.pkpFormField__control`, the
 *   footer summary `.pkpFormErrors`, the save status `.pkpFormPage__status`
 *   ("Saving" then "Saved", gone after about five seconds), the page notice
 *   `.pkpNotification`; the reminder sliders are PrimeVue sliders whose
 *   handle is `role=slider` named by its label, driven by keyboard, with
 *   the value text (`aria-valuetext`, and the `.w-48` box beside the
 *   track in the slider's own `div.max-w-lg`);
 * - the guidance boxes are TinyMCE iframes `iframe[id^="reviewerGuidance-
 *   <setting>-control-<locale>"]`; with two form languages the switch
 *   `.pkpFormLocales` holds the other language as a button and the main one
 *   as a span, every box has its twin in the page, shown by the switch, and
 *   a globe `.multilingualProgress` at its foot whose tooltip counts the
 *   languages filled (its text is always there for a screen reader); the
 *   anonymizing sentence's link words are a
 *   `button` inside the option label and its window has "Close" only;
 * - "Review Forms" is a legacy jQuery grid: a row's controls sit in the
 *   following `tr.row_controls` after one `a.show_extras` click; "Active"
 *   is a checkbox whose click opens a page modal "Confirm" (OK / Cancel),
 *   as do "Copy" and "Delete"; the windows are legacy modals: the form
 *   window carries `#editReviewFormTabs` (jQuery UI tabs, greyed ones
 *   `aria-disabled="true"`), the form's fields `form#reviewFormForm`, the
 *   item window `form#reviewFormElementForm` with a "Response Options"
 *   listbuilder that adds a row on mousedown of `.pkp_linkaction_addItem`
 *   (`input[name^="newRowId[possibleResponse]"]`), the preview
 *   `form#previewReviewForm`;
 * - with two form languages a legacy box carries its twin in a
 *   `.localization_popover`, shown while the caret is in either
 *   (`input[name="title[fr_CA]"]`, `iframe[id^="question-fr_CA"]`, a
 *   "Response Options" row's `newRowId[possibleResponse][fr_CA]`).
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('./BasePage.js');
const {waitForJQueryIdle, pastLegacyModalCleanup} = require('../support/legacy.js');
const {motionEnded} = require('../support/motion.js');
const {waitForEditorReady, editorIdOf} = require('../support/richtext.js');

/** The side tabs, by on-screen name, and the panel id each writes. */
const SIDE_TABS = {
    Setup: 'reviewSetup',
    'Reviewer Guidance': 'reviewerGuidance',
    'Review Forms': 'reviewForms',
};
exports.REVIEW_SIDE_TABS = SIDE_TABS;

const SAVED_NOTICE = 'Your changes have been saved.';
exports.SAVED_NOTICE = SAVED_NOTICE;

/** The refusal under an empty required box (a Vue field or a legacy form's box). */
const REQUIRED_ERROR = 'This field is required.';
exports.REQUIRED_ERROR = REQUIRED_ERROR;

/** The item window's refusal of an empty "Item" once a type is chosen (a page notice). */
const ITEM_QUESTION_REQUIRED = 'A question is required for the form item. (English)';
exports.ITEM_QUESTION_REQUIRED = ITEM_QUESTION_REQUIRED;

/** The "Form Items" row's "Delete" question (the window shows it before removing). */
const ITEM_DELETE_CONFIRM = 'Confirm delete of a published form item...';
exports.ITEM_DELETE_CONFIRM = ITEM_DELETE_CONFIRM;

/** The browser's own question when a changed legacy form or item window is left unsaved (Rules 13, 14). */
const UNSAVED_QUESTION = 'The data on this form has changed. Do you wish to continue without saving?';
exports.UNSAVED_QUESTION = UNSAVED_QUESTION;

/** The lower box starts under the upper one's foot (a form language's twin in an older window). */
exports.standsUnder = async function standsUnder(upper, lower) {
    await motionEnded(lower);
    const [a, b] = await Promise.all([upper.boundingBox(), lower.boundingBox()]);
    return !!a && !!b && b.y >= a.y + a.height - 1;
};

/** Select-all on the platform's key (TinyMCE ignores the other modifier). */
const SELECT_ALL = process.platform === 'darwin' ? 'Meta+A' : 'Control+A';

/**
 * Replace a TinyMCE box's content by typing through the editor. The caller
 * has waited for the editor's `initialized` first (`waitForEditorReady`,
 * or the item window's `awaitItemWindowReady()`): keys typed before it are
 * put back by the editor's init and never reach the form (patterns.md "UI
 * realities", every TinyMCE box ready before the first key).
 */
async function typeRichText(page, body, text) {
    await body.click();
    await page.keyboard.press(SELECT_ALL);
    await page.keyboard.press('Delete');
    await body.pressSequentially(text);
}
exports.typeRichText = typeRichText;

/**
 * Settings › Workflow › "Review": the page, its top tab and the side tabs.
 */
exports.ReviewSettingsPage = class ReviewSettingsPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
        this.heading = page.getByRole('heading', {name: 'Workflow Settings'});
        this.topTabs = page.locator('main').getByRole('tablist').first().getByRole('tab');
        this.reviewTab = page.getByRole('tab', {name: 'Review', exact: true});
        this.reviewPanel = page.getByRole('tabpanel', {name: 'Review', exact: true});
        this.setup = new SetupForm(page);
        this.guidance = new ReviewerGuidanceForm(page);
        this.forms = new ReviewFormsList(page);
    }

    /** The Workflow Settings address, optionally with a tab hash. */
    url(hash = '') {
        return this.contextUrl(this.contextPath, `/management/settings/workflow${hash}`);
    }

    /** Open Workflow Settings by address and, when named, "Review" › a side tab. */
    async goto(sideTab = null) {
        await this.page.goto(this.url());
        await expect(this.heading).toBeVisible({timeout: 30_000});
        if (sideTab) {
            await this.openReviewTab();
            await this.openSideTab(sideTab);
        }
    }

    /** Reload the page and run the tab chain again (the reload forgets the tab). */
    async reloadAndOpen(sideTab) {
        await this.page.reload();
        await expect(this.heading).toBeVisible({timeout: 30_000});
        await this.openReviewTab();
        await this.openSideTab(sideTab);
    }

    async openReviewTab() {
        await this.reviewTab.click();
        await expect(this.reviewTab).toHaveAttribute('aria-selected', 'true', {timeout: 30_000});
    }

    /** A side tab of "Review" by its on-screen name. */
    sideTab(name) {
        return this.reviewPanel.getByRole('tab', {name, exact: true});
    }

    /** Every side tab's name, in order. */
    async sideTabNames() {
        const names = await this.reviewPanel.getByRole('tablist').first().getByRole('tab').allInnerTexts();
        return names.map((s) => s.trim());
    }

    /** A side tab's panel (`#reviewSetup` and friends). */
    sidePanel(name) {
        return this.page.locator(`#${SIDE_TABS[name]}`);
    }

    /** Press a side tab and wait for its panel. */
    async openSideTab(name) {
        await this.sideTab(name).click();
        await expect(this.sidePanel(name)).toBeVisible({timeout: 30_000});
        await this.page.waitForURL((url) => url.hash.includes(SIDE_TABS[name]), {waitUntil: 'commit'});
    }

    /** A page notice (top of the page) carrying the text. */
    notice(text) {
        return this.page.locator('.pkpNotification').filter({hasText: text});
    }
};

/**
 * A ui-library settings form's shared mechanics: fields by label, the
 * footer status, the refusal markup, "Save".
 */
class VueSettingsForm extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} panelId
     */
    constructor(page, panelId) {
        super(page);
        this.form = page.locator(`#${panelId}`);
        this.saveButton = this.form.getByRole('button', {name: 'Save', exact: true});
        this.status = this.form.locator('.pkpFormPage__status');
        this.savedStatus = this.form.locator('.pkpFormPage__status', {hasText: 'Saved'});
        this.errorSummary = this.form.locator('.pkpFormErrors');
        this.jumpToErrorButton = this.form.getByRole('button', {name: 'Jump to next error'});
    }

    /** A text box by its label. */
    field(label) {
        return this.form.getByLabel(label, {exact: true});
    }

    /** The red reason under a labelled box (empty locator while none). */
    fieldError(label) {
        return this.field(label)
            .locator('xpath=ancestor::div[contains(concat(" ", normalize-space(@class), " "), " pkpFormField__control ")][1]')
            .locator('.pkpFieldError');
    }

    /** The field headings, in screen order. */
    async headings() {
        const texts = await this.form.locator('.pkpFormField__heading').allInnerTexts();
        return texts.map((s) => s.replace(/\s+/g, ' ').trim());
    }

    /** Press "Save" and wait for the footer's "Saved". */
    async save() {
        await this.saveButton.click();
        await expect(this.savedStatus).toBeVisible({timeout: 30_000});
    }
}

/**
 * The "Setup" side tab's form.
 */
class SetupForm extends VueSettingsForm {
    constructor(page) {
        super(page, SIDE_TABS.Setup);
    }

    /** A "Default Review Mode" radio by its label. */
    modeRadio(label) {
        return this.form.getByRole('radio', {name: label, exact: true});
    }

    /** A box by the sentence beside it (the public-visibility, access and suggestion boxes). */
    checkbox(label) {
        return this.form.getByRole('checkbox', {name: label});
    }

    /** Every tick box's sentence, in screen order (no one offers to show reviewer comments, Rule 4). */
    checkboxes() {
        return this.form.getByRole('checkbox');
    }

    /** A reminder slider's handle by its label. */
    slider(label) {
        return this.form.getByRole('slider', {name: label, exact: true});
    }

    /** The box beside a slider with its value ("No reminder set", "3 days before due date"). */
    sliderReadout(label) {
        return this.form
            .locator('div.max-w-lg')
            .filter({has: this.page.getByRole('slider', {name: label, exact: true})})
            .locator('.w-48');
    }

    /** Set a slider by keyboard: focus, Home, then one ArrowRight per day. */
    async setSliderByKeyboard(label, days) {
        const handle = this.slider(label);
        await handle.focus();
        await this.page.keyboard.press('Home');
        for (let i = 0; i < days; i++) {
            await this.page.keyboard.press('ArrowRight');
        }
        await expect(handle).toHaveAttribute('aria-valuenow', String(days));
    }
}
exports.SetupForm = SetupForm;

/**
 * The "Reviewer Guidance" side tab's form.
 */
class ReviewerGuidanceForm extends VueSettingsForm {
    constructor(page) {
        super(page, SIDE_TABS['Reviewer Guidance']);
        this.anonymizeBox = this.form.locator('input[name="showEnsuringLink"]');
        this.anonymizeWords = this.form.locator('label button').filter({hasText: 'how to ensure all files are anonymized'});
    }

    /**
     * A rich-text box's editable body by its setting name
     * (`reviewGuidelines`, `competingInterests`, a press's
     * `internalReviewGuidelines`).
     */
    richBody(setting, locale = null) {
        return this.richFrame(setting, locale).contentFrame().locator('body');
    }

    /**
     * A rich-text box's TinyMCE iframe (`{editor id}_ifr`) by its setting
     * name: the primary language's (the first in the page), or the named
     * form language's twin (`fr_CA`).
     */
    richFrame(setting, locale = null) {
        const control = `reviewerGuidance-${setting}-control${locale ? `-${locale}` : ''}`;
        return this.page.locator(`iframe[id^="${control}"]`).first();
    }

    // --- Two form languages (Rule 16a) ---------------------------------------

    /** The languages at the form's top, the main one among them (nothing with one form language). */
    languages() {
        return this.form.locator('.pkpFormLocales .pkpFormLocales__locale');
    }

    /** The switch of another form language, by its name ("French"). */
    languageSwitch(name) {
        return this.form.locator('.pkpFormLocales').getByRole('button', {name, exact: true});
    }

    /** Press the switch: the twins of `locale` open (`shown`) or hide. Reads its state first, so the press never closes what is open. */
    async showLanguage(name, locale, shown = true) {
        const button = this.languageSwitch(name);
        const active = /pkpFormLocales__locale--isActive/;
        const isShown = active.test((await button.getAttribute('class')) || '');
        if (isShown !== shown) {
            await button.click();
        }
        await (shown ? expect(button).toHaveClass(active) : expect(button).not.toHaveClass(active));
        const twins = this.twinBoxes(locale);
        await (shown
            ? expect(twins.first()).toBeVisible({timeout: 30_000})
            : expect(twins).toHaveCount(0, {timeout: 30_000}));
    }

    /** Every rich-text box in view, one iframe each, whatever its language. */
    richBoxes() {
        return this.form.locator('iframe[id^="reviewerGuidance-"]').filter({visible: true});
    }

    /** The boxes in view of one form language (`fr_CA`). */
    twinBoxes(locale) {
        return this.form.locator(`iframe[id*="-control-${locale}"]`).filter({visible: true});
    }

    /** A box's whole field (heading, editor, foot) in one language. */
    richField(setting, locale = null) {
        const control = `reviewerGuidance-${setting}-control${locale ? `-${locale}` : ''}`;
        // The main language's stands first.
        return this.form.locator('.pkpFormGroup__locale').filter({has: this.page.locator(`iframe[id^="${control}"]`)}).first();
    }

    /** The heading over a box; a twin's reads the language's name for the eye. */
    richHeading(setting, locale = null) {
        return this.richField(setting, locale).locator('.pkpFormField__heading');
    }

    /** The globe at a box's foot. */
    globe(setting, locale = null) {
        return this.richField(setting, locale).locator('.multilingualProgress');
    }

    /** Point at the globe: its tooltip reads `text` ("1/2 languages completed"); the pointer then leaves it. */
    async expectLanguagesCompleted(setting, text) {
        await expect(this.globe(setting).locator('.-screenReader')).toHaveText(text, {timeout: 30_000});
        await this.globe(setting).locator('button').hover();
        const tip = this.page.locator('.v-popper__popper--shown').filter({hasText: text});
        await expect(tip).toBeVisible({timeout: 30_000});
        await this.page.mouse.move(5, 5);
        await expect(tip).toBeHidden({timeout: 30_000});
    }

    /** Where a twin stands: true when it is right of its main box and level with it. */
    async twinIsRightOf(setting, locale) {
        await this.stylesApplied();
        await motionEnded(this.richFrame(setting, locale));
        const [main, twin] = await Promise.all([this.richFrame(setting).boundingBox(), this.richFrame(setting, locale).boundingBox()]);
        return !!main && !!twin && twin.x >= main.x + main.width;
    }

    /**
     * Replace a rich-text box's content, once its editor is initialized.
     * The body is visible and takes keys while the editor still loads its
     * stylesheets (about a dozen editors start with the Workflow Settings
     * page, each fetching through the worker's single-threaded server);
     * its init then puts the saved value back over what was typed and
     * binds the form only after, so "Save" posted the box unchanged (U29
     * S4's reviewer saw no guidance, `.reports/flake-1208/u29s4/diagnosis.md`).
     */
    async typeInto(setting, text, {locale = null} = {}) {
        const frame = this.richFrame(setting, locale);
        await expect(frame).toBeVisible({timeout: 30_000});
        await waitForEditorReady(this.page, await editorIdOf(frame));
        await typeRichText(this.page, this.richBody(setting, locale), text);
        await expect(this.richBody(setting, locale)).toHaveText(text);
    }

    /** A box holds this text (its editor started, so the saved value is in). */
    async expectText(setting, text, {locale = null} = {}) {
        const frame = this.richFrame(setting, locale);
        await expect(frame).toBeVisible({timeout: 30_000});
        await waitForEditorReady(this.page, await editorIdOf(frame));
        await expect(this.richBody(setting, locale)).toHaveText(text, {timeout: 30_000});
    }

    /** The instructions window the link words open. */
    instructionsWindow() {
        return this.page.getByRole('dialog').filter({hasText: 'How to ensure all files are anonymized'}).last();
    }
}
exports.ReviewerGuidanceForm = ReviewerGuidanceForm;

const ANONYMIZE_TITLE = 'How to ensure all files are anonymized';
exports.ANONYMIZE_TITLE = ANONYMIZE_TITLE;

/** The instructions' opening words, whichever window shows them. */
const ANONYMIZE_TEXT = 'To ensure the integrity of anonymous peer-review';
exports.ANONYMIZE_TEXT = ANONYMIZE_TEXT;

/**
 * Press an open upload window's "How to ensure all files are anonymized"
 * link (Rule 11): the instructions open over it, with "OK" and "Cancel";
 * "OK" closes them and the upload window is still there.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('./SubmissionFilesPages.js').UploadWizard} wizard open on step 1; its
 *   `ensuringLink()` is the link, whose absence is read once `expectOpen()` has returned
 */
exports.readAnonymizingInstructions = async function readAnonymizingInstructions(page, wizard) {
    await wizard.ensuringLink().click();
    const win = page.getByRole('dialog', {name: ANONYMIZE_TITLE, exact: true});
    await expect(win).toContainText(ANONYMIZE_TEXT, {timeout: 30_000});
    await expect(win.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
    await win.getByRole('button', {name: 'OK', exact: true}).click();
    await expect(win).toHaveCount(0, {timeout: 30_000});
    await pastLegacyModalCleanup(page);
    await expect(wizard.dialog()).toBeVisible();
};

/**
 * The "Review Forms" side tab: the list, its row actions and the windows.
 */
class ReviewFormsList extends BasePage {
    constructor(page) {
        super(page);
        this.panel = page.locator(`#${SIDE_TABS['Review Forms']}`);
        this.grid = this.panel.locator('.pkp_controllers_grid').first();
        this.createLink = this.panel.getByRole('link', {name: 'Create Review Form', exact: true});
        this.orderLink = this.grid.locator('.pkp_linkaction_orderItems');
        this.noItems = this.grid.getByText('No Items');
        // The form's fields (the "Create Review Form" window and the "Review Form" tab).
        this.formFields = page.locator('form#reviewFormForm');
        this.titleInput = this.formFields.locator('input[name^="title["]').first();
        this.formSaveButton = this.formFields.getByRole('button', {name: 'Save', exact: true});
        // The item window.
        this.itemForm = page.locator('form#reviewFormElementForm');
        this.itemQuestionBody = page.frameLocator('form#reviewFormElementForm iframe[id^="question"]').first().locator('body');
        this.itemRequiredBox = this.itemForm.locator('input[name="required"]');
        this.itemIncludedBox = this.itemForm.locator('input[name="included"]');
        this.itemTypeSelect = this.itemForm.locator('select[name="elementType"]');
        this.itemAddOptionLink = this.itemForm.locator('.pkp_linkaction_addItem').first();
        this.itemSaveButton = this.itemForm.getByRole('button', {name: 'Save', exact: true});
        // The preview.
        this.previewForm = page.locator('form#previewReviewForm');
    }

    /** The list's rows. */
    rows() {
        return this.grid.locator('tbody tr.gridRow');
    }

    /** Rows carrying a title (two after a copy). */
    row(title) {
        return this.rows().filter({hasText: title});
    }

    /**
     * A row's "In Review" and "Completed" counts.
     *
     * The grid redraws a row after every save, so this can be called while
     * the row is on screen but its cells are not in yet: a bare read of all
     * the cells then comes back short and the count is undefined. Wait on
     * the last cell the counts need, then read each one through its own
     * locator.
     */
    async rowCounts(row) {
        const cells = row.locator('td');
        await expect(cells.nth(2)).toBeVisible({timeout: 30_000});
        const inReview = await cells.nth(1).innerText();
        const completed = await cells.nth(2).innerText();
        return {inReview: Number(inReview.trim()), completed: Number(completed.trim())};
    }

    /** A row's "Active" tick. */
    activeBox(row) {
        return row.locator('input[type="checkbox"]');
    }

    /** Reveal a row's controls (behind "Settings") and return their row. */
    async rowControls(row) {
        const controls = row.locator('xpath=following-sibling::tr[contains(@class,"row_controls")][1]');
        // The expander's class flips show_extras → hide_extras once the grid's
        // handlers have bound; under load a click can land before that, so a
        // click that leaves the controls hidden is repeated (patterns.md 10).
        for (let attempt = 0; attempt < 3; attempt++) {
            const toggle = row.locator('a.show_extras');
            if (await toggle.count()) {
                await toggle.click();
            }
            try {
                await expect(controls).toBeVisible({timeout: 10_000});
                return controls;
            } catch (e) {
                if (attempt === 2) throw e;
            }
        }
        return controls;
    }

    /** A control link ("Edit", "Copy", "Preview", "Delete") in a controls row. */
    control(controls, name) {
        return controls.getByRole('link', {name, exact: true});
    }

    /** The "Confirm" window the tick, "Copy" and "Delete" open, by its question. */
    confirmWindow(question) {
        return this.page.getByRole('dialog').filter({hasText: question});
    }

    /** Answer an open "Confirm" window and wait for it to go. */
    async answerConfirm(question, button = 'OK') {
        const dialog = this.confirmWindow(question);
        await expect(dialog).toBeVisible({timeout: 30_000});
        await dialog.getByRole('button', {name: button, exact: true}).click();
        await expect(dialog).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(this.page);
    }

    /** The page notice a review-form action shows. */
    savedNotice() {
        return this.page.getByText(SAVED_NOTICE).first();
    }

    /** Every page notice on screen (a notice stays about five seconds). */
    pageNotices() {
        return this.page.locator('.pkpNotification');
    }

    /**
     * Arm a wait for the next page-notice fetch: the GET the page sends
     * after a legacy action's answer (`notifyUser`), the one way a page
     * notice reaches the screen. A window that opens sends a POST of its
     * own to the same address, which carries nothing and is not this one.
     * Arm before the press; the promise resolves to the texts of the
     * notices the answer carries (general and in-place, markup stripped).
     */
    nextNoticeFetch() {
        return this.page.waitForResponse(
            (r) => r.url().includes('/notification/fetchNotification') && r.request().method() === 'GET',
            {timeout: 30_000},
        ).then(async (response) => {
            const body = await response.json().catch(() => null);
            const content = body && typeof body.content === 'object' && body.content ? body.content : {};
            /** @type {string[]} */
            const texts = [];
            for (const notice of Object.values(content.general || {}).flatMap((level) => Object.values(level || {}))) {
                texts.push(String(notice?.text ?? ''));
            }
            for (const html of Object.values(content.inPlace || {}).flatMap((level) => Object.values(level || {}))) {
                texts.push(String(html).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim());
            }
            return texts;
        });
    }

    /** The form window (headed "Create Review Form", "Edit" or "Preview"). */
    formWindow() {
        return this.page.getByRole('dialog').filter({has: this.page.locator('#editReviewFormTabs, form#reviewFormForm')}).last();
    }

    /** A "Confirm" window's heading, by its question. */
    confirmWindowHeading(question) {
        return this.confirmWindow(question).getByRole('heading').first();
    }

    /** The window's heading. */
    windowHeading() {
        return this.formWindow().getByRole('heading').first();
    }

    /** One of the window's three tabs. */
    windowTab(name) {
        return this.formWindow().locator('#editReviewFormTabs').getByRole('tab', {name, exact: true});
    }

    /** Press a window tab and wait for it to be the selected one. */
    async openWindowTab(name) {
        await this.windowTab(name).click();
        await expect(this.windowTab(name)).toHaveAttribute('aria-selected', 'true', {timeout: 30_000});
        await waitForJQueryIdle(this.page);
    }

    /**
     * Press a greyed window tab. The press is forced (Playwright would
     * wait for the tab to take it), and a forced press does not wait for
     * the window's slide-in, so that is waited out first (motion.js).
     */
    async pressGreyedWindowTab(name) {
        await motionEnded(this.windowTab(name));
        await this.windowTab(name).click({force: true});
    }

    /** Close the form window through its "Close" control. */
    async closeWindow() {
        const window = this.formWindow();
        await window.getByRole('button', {name: /^Close/}).first().click();
        await expect(window).toBeHidden({timeout: 30_000});
        await pastLegacyModalCleanup(this.page);
    }

    /** "Create Review Form": open the window and wait for its "Title" box. */
    async openCreateForm() {
        await this.createLink.click();
        await expect(this.titleInput).toBeVisible({timeout: 30_000});
    }

    /** Press the form window's "Save" without waiting for an outcome (a refused save keeps the window). */
    async pressFormSave() {
        await this.formSaveButton.click();
    }

    /** The form window's "This field is required." reasons (under "Title" when refused empty). */
    formFieldErrors() {
        return this.formFields.getByText(REQUIRED_ERROR);
    }

    /** Type the title into the open form window and save; the window closes and the row appears. */
    async saveOpenForm(title) {
        await this.titleInput.fill(title);
        const saved = this.page.waitForResponse((r) => r.url().includes('/update-review-form') && r.request().method() === 'POST');
        await this.formSaveButton.click();
        await saved;
        await expect(this.formFields).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(this.page);
        await expect(this.row(title).first()).toBeVisible({timeout: 30_000});
    }

    /** The form window's "Title" box in another form language (`fr_CA`); in view while the caret is in either. */
    titleTwin(locale) {
        return this.formFields.locator(`input[name="title[${locale}]"]`);
    }

    /** Press the form window's "Cancel" (a link beside "Save") and wait for the window to go. */
    async cancelForm() {
        await this.formFields.getByRole('link', {name: 'Cancel', exact: true}).click();
        await expect(this.formFields).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(this.page);
        await pastLegacyModalCleanup(this.page);
    }

    /** "Create Review Form": open the window, type the title, save; the row appears. */
    async createForm(title) {
        await this.openCreateForm();
        await this.saveOpenForm(title);
    }

    /** The "Form Items" grid inside the window. */
    itemsGrid() {
        return this.formWindow().locator('.ui-tabs-panel:visible .pkp_controllers_grid').first();
    }

    itemRows() {
        return this.itemsGrid().locator('tbody tr.gridRow');
    }

    /** An item row by a plain substring of its question. */
    itemRow(text) {
        return this.itemRows().filter({hasText: text});
    }

    createItemLink() {
        return this.formWindow().getByRole('link', {name: 'Create New Item', exact: true});
    }

    /**
     * "Create New Item": open the item window. The grid redraws after a
     * save and can swallow a click on the just-replaced link, so the click
     * is retried until the window is open (never a timer).
     */
    async openCreateItem() {
        await expect(async () => {
            if (!(await this.itemForm.count())) {
                await this.createItemLink().click({timeout: 5_000});
            }
            await expect(this.itemForm).toBeVisible({timeout: 5_000});
        }).toPass({intervals: [500, 1_000, 2_000], timeout: 30_000});
    }

    /**
     * "Add Item" under "Response Options": a new editable row at the bottom,
     * filled with the text and fixed with Enter (a row still open when
     * "Save" is pressed races the save and left the window open once).
     * The row carries one box per form language; the text goes into its
     * first (the form's first language), whatever the language count.
     */
    async addResponseOption(text) {
        const inputs = this.itemForm.locator('input[name^="newRowId[possibleResponse]"]');
        const before = await inputs.count();
        await this.itemAddOptionLink.dispatchEvent('mousedown');
        await expect.poll(() => inputs.count(), {timeout: 30_000}).toBeGreaterThan(before);
        const input = inputs.nth(before);
        await input.fill(text);
        await input.press('Enter');
        await waitForJQueryIdle(this.page);
        await expect(this.responseOptionRow(text)).toBeVisible({timeout: 30_000});
    }

    /** A fixed "Response Options" row by its text (the empty "No Items" row is not a gridRow). */
    responseOptionRow(text) {
        return this.itemForm.locator('#elementOptionsListbuilderContainer tbody tr.gridRow').filter({hasText: text});
    }

    /** Every fixed "Response Options" row, top to bottom (read their texts with `useInnerText`). */
    responseOptionRows() {
        return this.itemForm.locator('#elementOptionsListbuilderContainer tbody tr.gridRow');
    }

    /**
     * A fixed "Response Options" row's red "×" at its right (the
     * listbuilder's row delete, `.pkp_linkaction_delete`, no text or title):
     * the row goes at once, with no question.
     */
    responseOptionRemove(text) {
        return this.responseOptionRow(text).locator('.pkp_linkaction_delete').first();
    }

    /** "Add Item" under "Response Options": the new row, open and empty, is left for the caller to type in. */
    async startResponseOption({locale = 'en'} = {}) {
        await this.itemAddOptionLink.dispatchEvent('mousedown');
        await expect(this.openOptionBox(locale)).toHaveValue('', {timeout: 30_000});
    }

    /** The boxes of a "Response Options" row being typed in, by form language (`en`, `fr_CA`). */
    openOptionBox(locale) {
        return this.itemForm.locator(`input[name="newRowId[possibleResponse][${locale}]"]`).filter({visible: true});
    }

    /** Press a fixed row's text: the row opens for typing, its main language's box holding the text. */
    async openResponseOption(text, {locale = 'en'} = {}) {
        await this.responseOptionRow(text).locator('.gridCellDisplay').first().click();
        await expect(this.openOptionBox(locale)).toHaveValue(text, {timeout: 30_000});
    }

    /** Press a fixed row's text, type another in its place and fix it with Enter. */
    async retypeResponseOption(text, replacement, {locale = 'en'} = {}) {
        await this.openResponseOption(text, {locale});
        await this.openOptionBox(locale).fill(replacement);
        await this.openOptionBox(locale).press('Enter');
        await waitForJQueryIdle(this.page);
        await expect(this.responseOptionRow(replacement)).toBeVisible({timeout: 30_000});
    }

    /** The item window's "Item" box in one form language (its iframe). */
    itemQuestionFrame(locale) {
        return this.itemForm.locator(`iframe[id^="question-${locale}"]`);
    }

    /** The twin's language name above it ("French"). */
    itemQuestionTwinLabel(locale) {
        return this.itemForm.locator(`label.locale_textarea[for^="question-${locale}"]`);
    }

    /** Replace the "Item" box's text in one form language, its editor started. */
    async typeItemQuestion(text, locale) {
        const frame = this.itemQuestionFrame(locale);
        await expect(frame).toBeVisible({timeout: 30_000});
        await waitForEditorReady(this.page, await editorIdOf(frame));
        await typeRichText(this.page, frame.contentFrame().locator('body'), text);
        await expect(frame.contentFrame().locator('body')).toHaveText(text);
    }

    /**
     * Press the open item window's "Save" with the window as it stands (no
     * box retyped) and wait for the window to close; throws on a refused
     * save. Arm `nextNoticeFetch()` before the call to read its notice.
     */
    async saveOpenItem() {
        await this.awaitItemWindowReady();
        const saved = this.page.waitForResponse((r) => r.url().includes('/update-review-form-element') && r.request().method() === 'POST');
        await this.itemSaveButton.click();
        const result = await (await saved).json().catch(() => null);
        if (result && result.status === false) {
            const text = String(result.content || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
            throw new Error(`The item window refused the save: ${text.slice(0, 400)}`);
        }
        await expect(this.itemForm).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(this.page);
    }

    /** The item window (headed "Create New Item" or "Edit"), as a dialog. */
    itemWindow() {
        return this.page.getByRole('dialog').filter({has: this.itemForm}).last();
    }

    /** The item window's heading. */
    itemWindowHeading() {
        return this.itemWindow().getByRole('heading').first();
    }

    /** Wait for the item window's question editor to be ready for typing. */
    async awaitItemWindowReady() {
        await expect(this.itemQuestionBody).toBeVisible({timeout: 30_000});
        // Type only once the editor is initialized: text typed before that
        // is wiped when the initialization loads the (empty) box.
        await this.page.waitForFunction(() => {
            const textarea = document.querySelector('form#reviewFormElementForm textarea[id^="question"]');
            const mce = window.tinyMCE || window.tinymce;
            return !!(textarea && mce?.get(textarea.id)?.initialized);
        }, undefined, {timeout: 30_000});
    }

    /**
     * Fill the open item window without saving: the question (when given),
     * the two boxes, the type and any response options.
     */
    async fillItem({question = null, required = false, included = true, type, options = []}) {
        await this.awaitItemWindowReady();
        if (question !== null) {
            await typeRichText(this.page, this.itemQuestionBody, question);
        }
        if (required) {
            await this.itemRequiredBox.check();
        }
        if (!included) {
            await this.itemIncludedBox.uncheck();
        }
        if (type) {
            await this.itemTypeSelect.selectOption({label: type});
        }
        for (const option of options) {
            await this.addResponseOption(option);
        }
    }

    /** Press the item window's "Save" without waiting for an outcome (a refused save keeps the window). */
    async pressItemSave() {
        await this.awaitItemWindowReady();
        await this.itemSaveButton.click();
    }

    /** The item window's "This field is required." reasons under its boxes (the type's, when refused unchosen). */
    itemFieldErrors() {
        return this.itemForm.getByText(REQUIRED_ERROR);
    }

    /** The page notice refusing an empty "Item" once a type is chosen. */
    itemQuestionNotice() {
        return this.page.getByText(ITEM_QUESTION_REQUIRED).first();
    }

    /**
     * Fill and save the open item window: the question, the two boxes, the
     * type and any response options; waits for the window to close and the
     * item's row to list.
     */
    async saveItem({question, required = false, included = true, type, options = []}) {
        await this.fillItem({question, required, included, type, options});
        const saved = this.page.waitForResponse((r) => r.url().includes('/update-review-form-element') && r.request().method() === 'POST');
        await this.itemSaveButton.click();
        const response = await saved;
        const result = await response.json().catch(() => null);
        if (result && result.status === false) {
            const text = String(result.content || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
            throw new Error(`The item window refused the save: ${text.slice(0, 400)}`);
        }
        await expect(this.itemForm).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(this.page);
        await expect(this.itemRow(question)).toBeVisible({timeout: 30_000});
    }

    /**
     * A "Form Items" row's "Delete": press it, read the question and confirm
     * with "OK"; the row is gone once the grid redraws.
     */
    async deleteItem(row) {
        const controls = await this.rowControls(row);
        await this.control(controls, 'Delete').click();
        await this.answerConfirm(ITEM_DELETE_CONFIRM, 'OK');
        await expect(row).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * A "Form Items" row's "Delete" pressed: returns the "Confirm" window,
     * open, for the caller to read and answer (`answerConfirm`).
     */
    async pressItemDelete(row) {
        const controls = await this.rowControls(row);
        await this.control(controls, 'Delete').click();
        const dialog = this.confirmWindow(ITEM_DELETE_CONFIRM);
        await expect(dialog).toBeVisible({timeout: 30_000});
        return dialog;
    }

    /**
     * The item window's "Cancel" pressed; waits for the window to go. A
     * window changed and left this way raises the browser's own question
     * (UNSAVED_QUESTION), which the caller answers with a dialog recorder
     * armed before the press (SubmissionFilesPages.js `recordBrowserDialogs`).
     */
    async cancelItemWindow() {
        await this.itemForm.getByRole('link', {name: 'Cancel', exact: true}).click();
        await expect(this.itemForm).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(this.page);
        // The closed window's ~300 ms teardown refocuses the opener; a
        // press made inside it (the next row's "Edit") can lose its click.
        await pastLegacyModalCleanup(this.page);
    }

    /**
     * The item window's own "Close" (the top control) pressed; waits for the
     * window to go. A changed window asks the browser's question here too,
     * answered by the caller's recorder.
     */
    async closeItemWindow() {
        await this.itemWindow().getByRole('button', {name: /^Close/}).first().click();
        await expect(this.itemForm).toBeHidden({timeout: 30_000});
        await waitForJQueryIdle(this.page);
        // As in cancelItemWindow: past the closed window's teardown.
        await pastLegacyModalCleanup(this.page);
    }

    /** The preview's answer control for a question: the radio/checkbox by label, or the box. */
    previewRadio(label) {
        return this.previewForm.getByRole('radio', {name: label, exact: true});
    }
}
exports.ReviewFormsList = ReviewFormsList;
