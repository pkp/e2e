// @ts-check
/**
 * @file lines/stable-3_5_0/shared/playwright/pages/PublicationMetadataPages.js
 *
 * The parts of the Publication metadata feature that are one screen in the
 * three apps (spec: lines/stable-3_5_0/docs/specs/U40-publication-metadata.md):
 *
 * - `withPublicationForms(Base)`: the publication area's three forms ("Title
 *   & Abstract", "Metadata", "Permissions & Disclosure") and the side panel
 *   "Change Submission Language For", added to an app's own publishing page
 *   object (a `WorkflowPage` or a class that extends it, `PublishScreen`), so
 *   that one object opens, edits and publishes.
 * - `MetadataSettings`: Settings › Workflow › Submission › "Metadata".
 * - `LicenseSettings`: Settings › Distribution › "License".
 * - `SubmissionLanguages`: Settings › Website › "Setup" › "Languages".
 * - `PermissionsTool`: Tools › "Permissions".
 *
 * App neutrality (PRINCIPLES M2): the labels that differ per app (the reset
 * button and its message, the entries' names) are passed in by the caller.
 *
 * DOM facts the locators rely on (this version, claim check 2026-12-30):
 * - a form control's id is `{form}-{field}-control[-{locale}]`, the forms
 *   being `titleAbstract`, `metadata` and `publicationLicense`; a rich-text
 *   box is an iframe `{id}_ifr` beside it;
 * - every language's copy of a box is in the page; only the submission
 *   language's and the pressed language's are drawn
 *   (`.pkpFormGroup__locale--isVisible`);
 * - "Metadata" closes the second language's column at "Save", "Title &
 *   Abstract" keeps it;
 * - a term list's suggestions come a quarter of a second after typing stops
 *   and are applied a quarter of a second after the answer;
 * - a locked field is a disabled box with an "Override" button beside it;
 * - "Other license URL" is chosen by the focus in its address box, so the
 *   license is always set by its radio button, last;
 * - the language panel loads the version in the background: its title under
 *   the heading is the sign that a language can be picked, and a box's
 *   "Formatting" button that it can be typed in.
 */
const {expect} = require('@playwright/test');
const {BasePage} = require('./BasePage.js');
const {waitForJQueryIdle} = require('../support/legacy.js');
const {withLocaleInstall} = require('../support/locale-install.js');
const {waitForEditorReady} = require('../support/richtext.js');
const {termSuggestionsApplied} = require('../support/term-suggestions.js');

const T = 30_000;

/** The refusals a form shows under a field and at its foot (Fields; Rule 4). */
const FORM_TEXT = {
    required: 'This field is required.',
    oneError: 'Please correct one error.',
    jump: 'Jump to next error',
    badUrl: 'This is not a valid URL.',
    badInteger: 'This is not a valid integer.',
    notSaved:
        'The form was not saved because 1 error(s) were encountered. Please correct these errors and try again.',
};

/** The version's own write, which every publication form's "Save" sends. */
function isVersionWrite(request) {
    return (
        request.method() !== 'GET' &&
        /\/submissions\/\d+\/publications\/\d+$/.test(new URL(request.url()).pathname)
    );
}

/** A context's settings write (a PUT that rides a POST). */
function contextSaved(page) {
    return page.waitForResponse(
        (r) => /\/api\/v1\/contexts\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET',
        {timeout: T}
    );
}

/** "Saved" beside a form's button ("Saving" fades out over it, so the words tell them apart). */
function savedStatus(scope) {
    return scope.locator('.pkpFormPage__status').filter({hasText: 'Saved'});
}

/** Type over a rich-text box with the keyboard, as a person does; '' empties it. */
async function typeRichText(page, editorId, text) {
    await waitForEditorReady(page, editorId);
    const body = page.frameLocator(`[id="${editorId}_ifr"]`).locator('body');
    await body.click();
    await body.press('ControlOrMeta+a');
    await body.press('Delete');
    if (text) {
        await body.pressSequentially(text);
    }
    await expect(body).toHaveText(text);
}

/** What a rich-text box holds, as the editor's own HTML. */
async function readRichText(page, editorId) {
    await waitForEditorReady(page, editorId);
    // @ts-ignore tinymce is the page's global
    return page.evaluate((id) => window.tinymce.get(id).getContent(), editorId);
}

/** A field of a form, found by a control inside it (a locator of its own, not one of the scope's). */
function fieldOf(scope, control) {
    return scope.locator('.pkpFormField').filter({has: control});
}

/**
 * The publication forms and the language panel, on top of a page object of
 * the workflow panel.
 *
 * @template {new (...args: any[]) => import('./WorkflowPage.js').WorkflowPage} TBase
 * @param {TBase} Base
 */
function withPublicationForms(Base) {
    return class PublicationForms extends Base {
        // -----------------------------------------------------------------
        // Opening
        // -----------------------------------------------------------------

        /** Open one of a submission's publication pages afresh, the way a reload does. */
        async openPublicationPage(submissionId, label, {author = false} = {}) {
            await (author ? this.gotoAuthor(submissionId) : this.gotoEditorial(submissionId));
            await this.selectPage(label);
        }

        /** The open page's "Save". */
        formSave() {
            return this.primaryColumn().getByRole('button', {name: 'Save', exact: true});
        }

        /** "Saved" beside the open form's button. */
        formStatus() {
            return savedStatus(this.primaryColumn());
        }

        /** Press "Save": the version is written and "Saved" shows beside the button (Rule 4). */
        async saveForm() {
            const written = this.page.waitForResponse((r) => isVersionWrite(r.request()), {timeout: T});
            await this.formSave().click();
            expect((await written).ok(), 'the form\'s save').toBe(true);
            await expect(this.formStatus()).toBeVisible({timeout: T});
        }

        /**
         * Press "Save" on a form the browser refuses: the message shows and no
         * write has left the page by then.
         *
         * @param {import('@playwright/test').Locator} message what bounds the wait
         */
        async saveFormRefusedInBrowser(message) {
            let sent = 0;
            const count = (request) => {
                sent += isVersionWrite(request) ? 1 : 0;
            };
            this.page.on('request', count);
            try {
                await this.formSave().click();
                await expect(message).toBeVisible({timeout: T});
                await this.expectOneError();
            } finally {
                this.page.off('request', count);
            }
            expect(sent, 'writes sent by the refused "Save"').toBe(0);
        }

        /** Press "Save" on a form the server refuses: a 400, and the message under its field. */
        async saveFormRefusedByServer(message) {
            const written = this.page.waitForResponse((r) => isVersionWrite(r.request()), {timeout: T});
            await this.formSave().click();
            expect((await written).status(), 'the refused save').toBe(400);
            await expect(message).toBeVisible({timeout: T});
            await this.expectOneError();
        }

        /** The foot of a refused form: the summary, its button, and "Save" greyed out. */
        async expectOneError() {
            await expect(this.primaryColumn().getByText(FORM_TEXT.oneError)).toBeVisible({timeout: T});
            await expect(this.primaryColumn().getByRole('button', {name: FORM_TEXT.jump})).toBeVisible();
            await expect(this.formSave()).toBeDisabled();
        }

        /** The message under the field that holds a control, by the control's id. */
        fieldMessage(controlId, text) {
            return fieldOf(this.primaryColumn(), this.page.locator(`[id="${controlId}"]`))
                .locator('.pkpFieldError')
                .filter({hasText: text});
        }

        // -----------------------------------------------------------------
        // The boxes, by the control's id
        // -----------------------------------------------------------------

        /** A plain box of the open form ("titleAbstract-prefix-control-en"). */
        box(controlId) {
            return this.primaryColumn().locator(`[id="${controlId}"]`);
        }

        /** "Prefix" in a language. */
        prefix(locale = 'en') {
            return this.box(`titleAbstract-prefix-control-${locale}`);
        }

        /** Type "Title", "Subtitle" or "Abstract" (`title`, `subtitle`, `abstract`) over what is there. */
        async typeInto(field, text, locale = 'en') {
            await typeRichText(this.page, `titleAbstract-${field}-control-${locale}`, text);
        }

        /** "Title", "Subtitle" or "Abstract" holds exactly this HTML, or matches it. */
        async expectHolds(field, content, locale = 'en') {
            const read = expect.poll(() => readRichText(this.page, `titleAbstract-${field}-control-${locale}`), {timeout: T});
            await (content instanceof RegExp ? read.toMatch(content) : read.toBe(content));
        }

        /**
         * Make the last word of "Title" italic with the box's "Formatting"
         * menu: click into the box, select the word, open the menu, pick
         * "Italic". The next click in this box is lost to the menu, so a
         * test's next step is in another box.
         */
        async italicizeLastTitleWord(word, locale = 'en') {
            const id = `titleAbstract-title-control-${locale}`;
            await waitForEditorReady(this.page, id);
            const body = this.page.frameLocator(`[id="${id}_ifr"]`).locator('body');
            await body.click();
            await body.press('ControlOrMeta+End');
            await body.press('ControlOrMeta+Shift+ArrowLeft');
            await expect
                // @ts-ignore tinymce is the page's global
                .poll(() => this.page.evaluate((e) => window.tinymce.get(e).selection.getContent({format: 'text'}), id), {timeout: T})
                .toBe(word);
            await this.page.getByRole('button', {name: 'Formatting'}).filter({visible: true}).click();
            const menu = this.page.locator('.tox-toolbar__overflow');
            await menu.getByRole('button', {name: 'Italic', exact: true}).click();
            await expect.poll(() => readRichText(this.page, id), {timeout: T}).toMatch(new RegExp(`<(em|i)>${word}</\\1>$`));
        }

        /**
         * Give one word of the title a format from the box's "Formatting"
         * menu ("Underline", "Superscript", "Subscript"), with the keyboard
         * and the button. The subtitle's box is clicked first: the click
         * after a use of the menu is lost to it.
         *
         * @param {string} word the word's first place in the title is taken
         * @param {'Bold'|'Italic'|'Underline'|'Superscript'|'Subscript'} format
         */
        async formatTitleWord(word, format, locale = 'en') {
            const id = `titleAbstract-title-control-${locale}`;
            await waitForEditorReady(this.page, id);
            const body = this.page.frameLocator(`[id="${id}_ifr"]`).locator('body');
            const at = (await body.innerText()).replace(/\u00a0/g, ' ').indexOf(word);
            if (at < 0) throw new Error(`formatTitleWord: no "${word}" in the title`);
            await this.page.frameLocator(`[id="titleAbstract-subtitle-control-${locale}_ifr"]`).locator('body').click();
            await body.click();
            await body.press('ControlOrMeta+Home');
            for (let i = 0; i < at; i++) await body.press('ArrowRight');
            for (let i = 0; i < word.length; i++) await body.press('Shift+ArrowRight');
            await expect
                // @ts-ignore tinymce is the page's global
                .poll(() => this.page.evaluate((e) => window.tinymce.get(e).selection.getContent({format: 'text'}), id), {timeout: T})
                .toBe(word);
            const before = await readRichText(this.page, id);
            await this.page.getByRole('button', {name: 'Formatting'}).filter({visible: true}).click();
            await this.page.locator('.tox-toolbar__overflow').getByRole('button', {name: format, exact: true}).click();
            await expect.poll(() => readRichText(this.page, id), {timeout: T}).not.toBe(before);
        }

        /** The labels of the boxes on screen, top to bottom, as a sighted reader meets them. */
        async expectFields(labels) {
            const read = async () =>
                (await this.primaryColumn().locator('.pkpFormField .pkpFormFieldLabel').filter({visible: true}).allInnerTexts())
                    .map((t) => t.replace(/\s+/g, ' ').replace(/ \* Required$/, '').trim());
            await expect.poll(read, {timeout: T}).toEqual(labels);
        }

        /** The "Word Count: {n}/{limit}" line of "Abstract". */
        wordCount(locale = 'en') {
            return fieldOf(this.primaryColumn(), this.page.locator(`[id="titleAbstract-abstract-control-${locale}"]`))
                .locator('.pkpFormField--richTextarea__wordLimit');
        }

        /** The red error mark the counter gains over the limit. */
        wordCountMark(locale = 'en') {
            return this.wordCount(locale).locator('.text-negative');
        }

        // -----------------------------------------------------------------
        // The language bar and the second column (Rule 3)
        // -----------------------------------------------------------------

        languageBar() {
            return this.primaryColumn().locator('.pkpFormLocales');
        }

        /** The bar's button of another language ("French (Canada)"). */
        languageButton(name) {
            return this.languageBar().getByRole('button', {name, exact: true});
        }

        /** The boxes of a language's column that are on screen. */
        columnBoxes(locale) {
            return this.primaryColumn()
                .locator('.pkpFormGroup__locale--isVisible .pkpFormField')
                .filter({has: this.page.locator(`[id$="-control-${locale}"]`)});
        }

        /** Press a language's button: its column opens. */
        async openColumn(name, locale) {
            await expect(this.columnBoxes(locale)).toHaveCount(0);
            await this.languageButton(name).click();
            await expect(this.columnBoxes(locale).first()).toBeVisible({timeout: T});
        }

        /** Press the button of a language whose column is open: it closes. */
        async closeColumn(name, locale) {
            await expect(this.columnBoxes(locale).first()).toBeVisible();
            await this.languageButton(name).click();
            await expect(this.columnBoxes(locale)).toHaveCount(0, {timeout: T});
        }

        /** Rest the pointer on the globe icon of a box: what it says. */
        async expectGlobe(controlId, text) {
            const tip = this.page.locator('.v-popper__popper').filter({visible: true});
            await this.heading().hover();
            await expect(tip).toHaveCount(0, {timeout: T});
            await fieldOf(this.primaryColumn(), this.page.locator(`[id="${controlId}"]`))
                .locator('.multilingualProgress button')
                .hover();
            await expect(tip).toHaveText(text, {timeout: T});
        }

        // -----------------------------------------------------------------
        // The term lists of "Metadata" (Rules 7a, 7b)
        // -----------------------------------------------------------------

        /** A term field's box: `keywords`, `subjects`, `disciplines` or `supportingAgencies`. */
        termBox(item, locale = 'en') {
            return this.primaryColumn().locator(`[id="metadata-${item}-control-${locale}"]`);
        }

        /** A chip's "Remove {term}" button in a term field. */
        termChip(item, term, locale = 'en') {
            return this.termChips(item, locale).and(this.page.getByRole('button', {name: `Remove ${term}`, exact: true}));
        }

        /** Every chip's button in a term field. */
        termChips(item, locale = 'en') {
            return fieldOf(this.primaryColumn(), this.page.locator(`[id="metadata-${item}-control-${locale}"]`))
                .getByRole('button', {name: /^Remove /});
        }

        /** The open list's entries, the typed text first. */
        termOptions() {
            return this.page.getByRole('listbox').getByRole('option');
        }

        /**
         * Type into an empty term field without pressing Enter, and return
         * once the page has applied the answer to that very text.
         */
        async typeTerm(item, term, locale = 'en') {
            const answered = this.page.waitForResponse(
                (r) => r.url().includes('/vocabs?') && new URL(r.url()).searchParams.get('term') === term,
                {timeout: T}
            );
            await this.termBox(item, locale).click();
            // One input event, so one lookup: a late answer to a shorter text
            // would fill the list again after clearTerm() (A23).
            await this.termBox(item, locale).fill(term);
            expect((await answered).ok(), 'the suggestion lookup').toBe(true);
            await termSuggestionsApplied(this.page);
        }

        /** The list holds exactly these entries, in this order. */
        async expectTermOptions(terms) {
            await expect(this.termOptions()).toHaveText(terms, {timeout: T});
        }

        /** Empty the field again, no chip added: the list closes. */
        async clearTerm(item, locale = 'en') {
            await this.termBox(item, locale).fill('');
            await expect(this.termBox(item, locale)).toHaveValue('');
            await expect(this.termOptions()).toHaveCount(0, {timeout: T});
        }

        /** Type a term and press Enter: it becomes a chip. */
        async enterTerm(item, term, locale = 'en') {
            await this.typeTerm(item, term, locale);
            await this.termBox(item, locale).press('Enter');
            await expect(this.termChip(item, term, locale)).toHaveCount(1, {timeout: T});
        }

        /** The "Data Availability Statement" box's control id. */
        statementId(locale = 'en') {
            return `metadata-dataAvailability-control-${locale}`;
        }

        /** Type the statement over what is there. */
        async typeStatement(text, locale = 'en') {
            await typeRichText(this.page, this.statementId(locale), text);
        }

        async expectStatement(content, locale = 'en') {
            await expect.poll(() => readRichText(this.page, this.statementId(locale)), {timeout: T}).toBe(content);
        }

        // -----------------------------------------------------------------
        // "Permissions & Disclosure" (Rule 11)
        // -----------------------------------------------------------------

        /** A field's box: `copyrightHolder` (by language), `copyrightYear`, `licenseUrl`, a press's `chapterLicenseUrl`. */
        permissionBox(name, locale = 'en') {
            return this.permissionField(name, locale).locator('input');
        }

        permissionField(name, locale = 'en') {
            const input = name === 'copyrightHolder' ? `${name}-${locale}` : name;
            return fieldOf(this.primaryColumn(), this.page.locator(`input[name="${input}"]`));
        }

        overrideButton(name, locale = 'en') {
            return this.permissionField(name, locale).getByRole('button', {name: 'Override', exact: true});
        }

        /** The sentence that says what will be filled in. */
        permissionSentence(name, locale = 'en') {
            return this.permissionField(name, locale).locator('.pkpFormField__description');
        }

        /** A field is empty and locked, with its sentence and "Override" (Rule 11). */
        async expectLocked(name, sentence) {
            await expect(this.permissionBox(name)).toBeDisabled({timeout: T});
            await expect(this.permissionBox(name)).toHaveValue('');
            await expect(this.permissionSentence(name)).toHaveText(sentence);
            await expect(this.overrideButton(name)).toBeVisible();
        }

        /** A field holds a value (a pattern matches part of it) and can be edited at once: no "Override". */
        async expectOpenWith(name, value, locale = 'en') {
            await expect(this.permissionBox(name, locale)).toHaveValue(value, {timeout: T});
            await expect(this.permissionBox(name, locale)).toBeEnabled();
            await expect(this.overrideButton(name, locale)).toHaveCount(0);
        }

        /** Press "Override" beside a locked field and type its own value. */
        async override(name, value) {
            await this.overrideButton(name).click();
            await expect(this.permissionBox(name)).toBeEnabled();
            await this.permissionBox(name).fill(value);
        }

        /** Type over an open field's value ('' empties it) and save. */
        async savePermission(name, value) {
            await this.permissionBox(name).fill(value);
            await this.saveForm();
        }

        /** The message under a field of the page. */
        permissionMessage(name, text) {
            return this.permissionField(name).locator('.pkpFieldError').filter({hasText: text});
        }

        // -----------------------------------------------------------------
        // The readout and "Change Submission Language For" (Rule 13)
        // -----------------------------------------------------------------

        /** The words "Current Submission Language:", wherever the panel shows them. */
        languageReadout() {
            return this.dialog().getByText('Current Submission Language:', {exact: true});
        }

        /** The readout names a language, with "Change" after it or nothing (Rule 13a). */
        async expectLanguage(language, {change}) {
            await expect(this.languageLine()).toHaveText(
                new RegExp(`^\\s*Current Submission Language:\\s*${language.replace(/[()]/g, '\\$&')}\\s*${change ? 'Change' : ''}\\s*$`),
                {timeout: T}
            );
            await expect(this.dialog().getByRole('button', {name: 'Change', exact: true})).toHaveCount(change ? 1 : 0);
        }

        /** Neither readout nor "Change" on the open page; the head's "Version:", where they would stand, is the control. */
        async expectNoLanguage() {
            await this.expectVersionLoaded();
            await expect(this.controlsLeft()).toContainText('Version:', {timeout: T});
            await expect(this.languageReadout()).toHaveCount(0);
            await expect(this.dialog().getByRole('button', {name: 'Change', exact: true})).toHaveCount(0);
        }

        languagePanel() {
            return this.page.getByRole('dialog', {name: /Change Submission Language For/});
        }

        /** Press "Change": the panel, returned once it names the item and its languages. */
        async openLanguagePanel(title) {
            await this.changeLanguageLink().click();
            await expect(this.languagePanel().getByRole('radio').first()).toBeVisible({timeout: T});
            await expect(this.languagePanel()).toHaveAccessibleDescription(title, {timeout: T});
            await waitForJQueryIdle(this.page);
        }

        /** The panel's languages are exactly these, `chosen` ticked. */
        async expectPanelLanguages(names, chosen) {
            const labels = this.languagePanel().locator('label').filter({has: this.page.locator('input[type="radio"]')});
            await expect(labels).toHaveText(names, {timeout: T});
            await expect(this.panelLanguage(chosen)).toBeChecked();
        }

        panelLanguage(name) {
            return this.languagePanel().getByRole('radio', {name, exact: true});
        }

        /** Pick another language: its boxes show, ready to be read and typed in. */
        async pickPanelLanguage(name) {
            await this.panelLanguage(name).check();
            await expect(this.languagePanel().getByText(`Enter submission title here in ${name}`)).toBeVisible({timeout: T});
            const boxes = this.languagePanel().locator('iframe');
            await expect(boxes.first()).toBeVisible({timeout: T});
            for (const box of await boxes.all()) {
                await waitForEditorReady(this.page, String(await box.getAttribute('id')).replace(/_ifr$/, ''));
            }
        }

        /** A box of the panel: `title` or `abstract`. */
        panelFrame(field) {
            return this.page.locator(`[id="changeSubmissionLanguageMetadata-${field}-control_ifr"]`);
        }

        panelField(field) {
            return fieldOf(this.languagePanel(), this.panelFrame(field));
        }

        /** What a box of the panel holds. */
        async expectPanelHolds(field, content) {
            const read = expect.poll(() => readRichText(this.page, `changeSubmissionLanguageMetadata-${field}-control`), {timeout: T});
            await (content instanceof RegExp ? read.toMatch(content) : read.toBe(content));
        }

        /** Type a box of the panel; "Title" only once its "Formatting" button shows. */
        async typeInPanel(field, text) {
            if (field === 'title') {
                await this.page.frameLocator(`[id="changeSubmissionLanguageMetadata-title-control_ifr"]`).locator('body').click();
                await expect(this.page.getByRole('button', {name: 'Formatting'}).filter({visible: true})).toBeVisible({timeout: T});
            }
            await typeRichText(this.page, `changeSubmissionLanguageMetadata-${field}-control`, text);
        }

        panelButton(label) {
            return this.languagePanel().getByRole('button', {name: label, exact: true});
        }

        async cancelLanguagePanel() {
            await this.panelButton('Cancel').click();
            await expect(this.languagePanel()).toHaveCount(0, {timeout: T});
        }

        /**
         * Press "Confirm" on boxes the panel refuses; returns how many
         * changes were sent. The browser's refusal shows under the box; the
         * server's (an abstract over the limit) stands in the foot's list
         * for screen readers alone (`underField: false`).
         */
        async confirmLanguageRefused(field, message, {underField = true} = {}) {
            const shown = underField
                ? this.panelField(field).locator('.pkpFieldError')
                : this.languagePanel().locator('.pkpFormErrors').getByRole('button', {name: /^Go to /});
            let sent = 0;
            const count = (request) => {
                sent += /\/changeLocale$/.test(new URL(request.url()).pathname) ? 1 : 0;
            };
            this.page.on('request', count);
            try {
                await this.panelButton('Confirm').click();
                await expect(shown).toContainText(message, {timeout: T});
                await expect(this.languagePanel().getByText(FORM_TEXT.oneError)).toBeVisible();
            } finally {
                this.page.off('request', count);
            }
            return sent;
        }

        /** Press "Confirm": the change answers and the page loads again, on the publication page named. */
        async confirmLanguage(label) {
            const changed = this.page.waitForResponse((r) => /\/changeLocale$/.test(new URL(r.url()).pathname), {timeout: T});
            const loaded = this.page.waitForEvent('load', {timeout: 60_000});
            await this.panelButton('Confirm').click();
            expect((await changed).ok(), 'the language change').toBe(true);
            await loaded;
            await this.expectPageHeading(label);
            await expect(this.languagePanel()).toHaveCount(0);
        }
    };
}

/** Settings › Workflow › Submission › "Metadata" (Settings; Rules 6, 16). */
class MetadataSettings extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
    }

    form() {
        return this.page
            .locator('form')
            .filter({has: this.page.getByRole('checkbox', {name: 'Enable keyword metadata', exact: true})});
    }

    /** A box by its label ("Enable coverage metadata", "Enable for Publications"). */
    checkbox(label) {
        return this.form().getByRole('checkbox', {name: label, exact: true});
    }

    /** Every "Enable … metadata" box. */
    enableBoxes() {
        return this.form().getByRole('checkbox', {name: /^Enable .* metadata$/});
    }

    radio(label) {
        return this.form().getByRole('radio', {name: label, exact: true});
    }

    async open() {
        await this.page.goto(this.contextUrl(this.contextPath, '/management/settings/workflow'));
        await this.page.locator('#metadata-button').click();
        await expect(this.checkbox('Enable keyword metadata')).toBeVisible({timeout: T});
    }

    /** The labels of the ticked "Enable … metadata" boxes, top to bottom. */
    async tickedItems() {
        return this.enableBoxes().evaluateAll((boxes) =>
            boxes
                .filter((b) => /** @type {HTMLInputElement} */ (b).checked)
                .map((b) => (b.closest('label')?.textContent || '').replace(/\s+/g, ' ').trim())
        );
    }

    /** Press "Save": the settings are written and "Saved" shows. */
    async save() {
        const saved = contextSaved(this.page);
        await this.form().getByRole('button', {name: 'Save', exact: true}).click();
        expect((await saved).ok(), 'the "Metadata" settings save').toBe(true);
        await expect(savedStatus(this.form())).toBeVisible({timeout: T});
    }

    /** Open the tab, set the boxes named ({label: ticked}) and save. */
    async set(boxes) {
        await this.open();
        for (const [label, ticked] of Object.entries(boxes)) {
            await this.checkbox(label).setChecked(ticked);
        }
        await this.save();
    }

    /** Open the tab, untick every "Enable … metadata" box and save. */
    async untickEveryItem() {
        await this.open();
        for (const box of await this.enableBoxes().all()) {
            await box.uncheck();
        }
        await this.save();
    }
}

/** Settings › Distribution › "License" (Settings; Rule 12). */
class LicenseSettings extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
    }

    form() {
        return this.page.locator('form').filter({has: this.page.locator('input[name="copyrightHolderType"]')});
    }

    radio(label) {
        return this.form().getByRole('radio', {name: label, exact: true});
    }

    async open() {
        await this.page.goto(this.contextUrl(this.contextPath, '/management/settings/distribution'));
        await this.page.locator('#license-button').click();
        await expect(this.radio('CC Attribution 4.0')).toBeVisible({timeout: T});
    }

    /** The address box of "Other license URL", which has no name of its own. */
    otherAddress() {
        return this.form().locator('label').filter({hasText: 'Other license URL'}).locator('input[type="text"]');
    }

    /** The message under the "License" choices. */
    licenseMessage(text) {
        return this.form()
            .locator('.pkpFormField')
            .filter({hasText: 'Other license URL'})
            .locator('.pkpFieldError')
            .filter({hasText: text});
    }

    /**
     * Open the tab, fill in what is given and save. The license comes last:
     * the focus in the address box would choose "Other license URL".
     *
     * @param {{holder?: string, yearBasis?: string, terms?: string, license?: string}} values
     */
    async set({holder, yearBasis, terms, license}) {
        await this.open();
        if (terms !== undefined) {
            await typeRichText(this.page, 'license-licenseTerms-control-en', terms);
        }
        for (const label of [holder, yearBasis, license]) {
            if (label) {
                await this.radio(label).check();
            }
        }
        const saved = contextSaved(this.page);
        await this.form().getByRole('button', {name: 'Save', exact: true}).click();
        expect((await saved).ok(), 'the "License" settings save').toBe(true);
        await expect(savedStatus(this.form())).toBeVisible({timeout: T});
    }

    /** Type an address the tab refuses for "Other license URL" and press "Save". */
    async saveOtherAddressRefused(address, message) {
        await this.otherAddress().fill(address);
        await expect(
            this.form().locator('label').filter({hasText: 'Other license URL'}).locator('input[type="radio"]')
        ).toBeChecked();
        const answered = contextSaved(this.page);
        await this.form().getByRole('button', {name: 'Save', exact: true}).click();
        expect((await answered).status(), 'the refused "License" save').toBe(400);
        await expect(this.licenseMessage(message)).toBeVisible({timeout: T});
    }
}

/** Settings › Website › "Setup" › "Languages": the submission languages' list. */
class SubmissionLanguages extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
    }

    grid() {
        return this.page.locator('#submissionLanguageGridContainer');
    }

    async open() {
        await this.page.goto(this.contextUrl(this.contextPath, '/management/settings/website'));
        await this.page.locator('#setup-button').click();
        await this.page.getByRole('tab', {name: 'Languages', exact: true}).click();
        await expect(this.grid().locator('tr.gridRow').first()).toBeVisible({timeout: T});
        await waitForJQueryIdle(this.page);
    }

    /** A language's box under a column ("Submissions", "Metadata"). */
    async columnBox(language, column) {
        const heads = (await this.grid().locator('thead th').allInnerTexts()).map((t) => t.trim());
        const at = heads.findIndex((t) => t.toLowerCase() === column.toLowerCase());
        expect(at, `the "${column}" column`).toBeGreaterThan(-1);
        return this.grid().locator('tr.gridRow').filter({hasText: language}).locator('td').nth(at).locator('input[type="checkbox"]');
    }

    /** Open the list and tick or untick a box, which saves by itself. */
    async set(language, column, ticked) {
        await this.open();
        const box = await this.columnBox(language, column);
        await expect(box).toBeChecked({checked: !ticked});
        await withLocaleInstall(async () => {
            const saved = this.page.waitForResponse((r) => /save-language-setting/.test(r.url()), {timeout: T});
            await box.click();
            expect((await saved).ok(), `"${column}" for ${language}`).toBe(true);
            await waitForJQueryIdle(this.page);
        });
        await expect(await this.columnBox(language, column)).toBeChecked({checked: ticked, timeout: T});
    }
}

/** Tools › "Permissions" (Rule 14). */
class PermissionsTool extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     * @param {{button: string, done: string}} texts the button's label and the message of a finished reset
     */
    constructor(page, contextPath, texts) {
        super(page);
        this.contextPath = contextPath;
        this.texts = texts;
    }

    button() {
        return this.page.locator('form#resetPermissionsForm').getByRole('button', {name: this.texts.button, exact: true});
    }

    async open() {
        await this.page.goto(this.contextUrl(this.contextPath, '/management/tools'));
        await this.page.locator('#managementTabs').getByRole('tab', {name: 'Permissions', exact: true}).click();
        await expect(this.button()).toBeEnabled({timeout: T});
        await waitForJQueryIdle(this.page);
    }

    /**
     * Open the tab, press the button and answer the browser's own box, whose
     * sentence is returned. OK waits for the reset and its message; Cancel
     * sends nothing, which the closing wait for the page's own timers bounds.
     *
     * @param {'accept' | 'dismiss'} answer
     */
    async press(answer) {
        await this.open();
        let sent = 0;
        const count = (request) => {
            sent += /resetPermissions/.test(request.url()) ? 1 : 0;
        };
        const asked = this.page.waitForEvent('dialog', {timeout: T}).then(async (dialog) => {
            const message = dialog.message();
            await dialog[answer]();
            return message;
        });
        this.page.on('request', count);
        try {
            const answered =
                answer === 'accept'
                    ? this.page.waitForResponse((r) => /resetPermissions/.test(r.url()), {timeout: 60_000})
                    : null;
            await this.button().click();
            const message = await asked;
            if (answered) {
                expect((await answered).ok(), 'the reset').toBe(true);
                await expect(this.page.getByText(this.texts.done)).toBeVisible({timeout: T});
            } else {
                await waitForJQueryIdle(this.page);
                expect(sent, 'resets sent after "Cancel"').toBe(0);
            }
            return message;
        } finally {
            this.page.off('request', count);
        }
    }
}

module.exports = {
    FORM_TEXT,
    withPublicationForms,
    typeRichText,
    readRichText,
    MetadataSettings,
    LicenseSettings,
    SubmissionLanguages,
    PermissionsTool,
};
