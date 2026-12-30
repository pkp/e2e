// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/pages/ContributorPages.js
 *
 * The "Preprint: Contributors" screen of a preprint server on
 * stable-3_5_0, as the ORCID integration suite drives it
 * (spec: lines/stable-3_5_0/docs/specs/U04-orcid-integration.md; the list's
 * own mechanics are Contributors & affiliations').
 *
 * - ContributorsScreen: the rows with their role and "Primary Contact"
 *   badges, the Order / Preview / Add Contributor header buttons, the "Add
 *   Contributor" and "Edit" side panels with the contributor form (control
 *   ids `contributor-{name}-control[-{locale}]`), the "List of Contributors"
 *   preview, the "Delete Contributor" confirmation and the form's
 *   Affiliations table. An optional `root` runs the same reads on the
 *   wizard's Contributors step.
 *
 * This version's form has no contributor type and no CRediT table;
 * "Contributor's role" is a radio group whose first choice, "Author", is
 * picked on a new contributor. A contributor copied from a throwaway account
 * has no country, and "Save" sends nothing until one is chosen.
 *
 * The Affiliations field queries the public ROR registry from the browser
 * (api.ror.org, from four typed characters): a test that types there stubs
 * the query.
 *
 * Revised 2026-12-30: saveOrder and deleteContributor (U38 S2).
 */
const {expect} = require('@playwright/test');
const {pastSideModalCloseWindow} = require('../../../../shared/playwright/pages/EmailsPages.js');
const {waitForEditorReady} = require('../../../../shared/playwright/support/richtext.js');

exports.ContributorsScreen = class ContributorsScreen {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page, {root = null} = {}) {
        this.page = page;
        /** @type {import('@playwright/test').Locator | null} */
        this.root = root;
    }

    /**
     * From an open workflow dialog (editorial or author view), open the
     * "Contributors" entry of the Publication-area group — labeled
     * "Preprint" on a preprint server (spec Rule 2) — and wait for the
     * screen. The group is expanded by default; clicking it would COLLAPSE
     * it, so it is only clicked when the entry is hidden (same guard as
     * FundingPages / PublicationPages).
     */
    async openFromWorkflow() {
        const preprintGroup = this.page.getByRole('link', {
            name: 'Preprint',
            exact: true,
        });
        await expect(preprintGroup).toBeVisible({timeout: 30_000});
        const entry = this.page.getByRole('link', {
            name: 'Contributors',
            exact: true,
        });
        if (!(await entry.isVisible())) {
            await preprintGroup.click();
        }
        await entry.click();
        await expect(
            this.page.getByRole('heading', {name: 'Preprint: Contributors'})
        ).toBeVisible({timeout: 30_000});
        await expect(this.panel()).toBeVisible();
    }

    /**
     * The page's own reload, back onto the screen: the workflow address
     * keeps `workflowMenuKey=publication_{id}_contributors`, so the reload
     * lands on "Preprint: Contributors" again.
     */
    async reload() {
        await this.page.reload();
        await expect(
            this.page.getByRole('heading', {name: 'Preprint: Contributors'})
        ).toBeVisible({timeout: 30_000});
        await expect(this.panel()).toBeVisible({timeout: 30_000});
        await expect(this.rows().first()).toBeVisible({timeout: 30_000});
    }

    /** The contributors list panel (ContributorManager mount), or the
     * `root` the constructor was given (the wizard step's list panel). */
    panel() {
        return this.root || this.page.locator('[data-cy="contributor-manager"]');
    }

    /** The emptied list's "No items found." line (spec Rule 5). */
    emptyMessage() {
        return this.panel().getByText('No items found.', {exact: true});
    }

    /** The list's rows, in display order. */
    rows() {
        return this.panel().locator('.listPanel__item');
    }

    /** The row carrying the given contributor name. */
    row(name) {
        return this.rows().filter({hasText: name});
    }

    /** A role badge on a row (exact text match — "Author", "Translator"). */
    roleBadge(name, role) {
        return this.row(name).getByText(role, {exact: true});
    }

    orderButton() {
        return this.panel().getByRole('button', {name: 'Order', exact: true});
    }

    saveOrderButton() {
        return this.panel().getByRole('button', {name: 'Save Order', exact: true});
    }

    cancelOrderButton() {
        return this.panel().getByRole('button', {name: 'Cancel', exact: true});
    }

    previewButton() {
        return this.panel().getByRole('button', {name: 'Preview', exact: true});
    }

    addContributorButton() {
        return this.panel().getByRole('button', {
            name: 'Add Contributor',
            exact: true,
        });
    }

    /** The "Primary Contact" badge on a row (spec Rule 10). */
    primaryContactBadge(name) {
        return this.row(name).getByText('Primary Contact', {exact: true});
    }

    /** A non-primary row's "Set Primary Contact" button. */
    setPrimaryContactButton(name) {
        return this.row(name).getByRole('button', {
            name: 'Set Primary Contact',
            exact: true,
        });
    }

    rowEditButton(name) {
        return this.row(name).getByRole('button', {name: 'Edit', exact: true});
    }

    rowDeleteButton(name) {
        return this.row(name).getByRole('button', {name: 'Delete', exact: true});
    }

    /** Ordering-mode arrows (accessible names — spec Rule 6). */
    moveUpButton(name) {
        return this.page.getByRole('button', {
            name: `Increase position of ${name}`,
            exact: true,
        });
    }

    moveDownButton(name) {
        return this.page.getByRole('button', {
            name: `Decrease position of ${name}`,
            exact: true,
        });
    }

    /** Press "Save Order", bounded by the order's own save; ordering mode ends. */
    async saveOrder() {
        const saved = this.page.waitForResponse((r) => r.url().includes('/contributors/saveOrder'), {timeout: 30_000});
        await this.saveOrderButton().click();
        expect((await saved).ok(), 'the order\'s save').toBe(true);
        await expect(this.saveOrderButton()).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * Press a row's "Delete" and confirm "Delete Contributor"; returns once
     * the row is gone and the closed dialog's slot is past (patterns.md
     * pitfall 4f).
     */
    async deleteContributor(name) {
        await this.rowDeleteButton(name).click();
        const dialog = this.page.getByRole('dialog').filter({hasText: 'Are you sure you want to remove'}).last();
        await expect(dialog).toBeVisible({timeout: 30_000});
        await dialog.getByRole('button', {name: 'Delete Contributor', exact: true}).click();
        await expect(this.row(name)).toHaveCount(0, {timeout: 30_000});
        await pastSideModalCloseWindow(this.page);
    }

    /**
     * Set the current contributor as primary contact, bounded by the
     * publication PUT (tunneled POST — the panel writes
     * `{primaryContactId}` to the publication itself, not a contributor
     * endpoint).
     */
    async setPrimaryContact(name) {
        const saved = this.page.waitForResponse(
            (r) =>
                /\/publications\/\d+$/.test(r.url().split('?')[0]) &&
                r.request().method() === 'POST' &&
                r.ok(),
            {timeout: 30_000}
        );
        await this.setPrimaryContactButton(name).click();
        await saved;
    }

    /**
     * The Add/Edit side panel — a dialog named by its title ("Add
     * Contributor" for add, "Edit" for edit; the workflow page is itself
     * a dialog, so disambiguate by name).
     *
     * @param {string} title 'Add Contributor' | 'Edit'
     */
    formDialog(title) {
        return this.page.getByRole('dialog', {name: title, exact: true});
    }

    /** Open the Add Contributor panel. */
    async openAddPanel() {
        await this.addContributorButton().click();
        const panel = this.formDialog('Add Contributor');
        await expect(panel).toBeVisible({timeout: 30_000});
        return panel;
    }

    /** Open a row's Edit panel (prefilled — spec Rule 4). */
    async openEditPanel(name) {
        await this.rowEditButton(name).click();
        const panel = this.formDialog('Edit');
        await expect(panel).toBeVisible({timeout: 30_000});
        return panel;
    }

    /** The open panel's Save button. */
    saveButton(panel) {
        return panel.getByRole('button', {name: 'Save', exact: true});
    }

    /** Close the open panel without saving (its "Close" button). */
    async closePanel(panel) {
        await panel.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(panel).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * Shut the open panel with the Escape key, pressed in one of its
     * boxes (spec Rule 4: the panel shuts at once, nothing saved).
     *
     * @param {import('@playwright/test').Locator} panel
     * @param {import('@playwright/test').Locator} box a control inside the panel
     */
    async closePanelWithEscape(panel, box) {
        await box.press('Escape');
        await expect(panel).toHaveCount(0, {timeout: 30_000});
    }

    /** A field's inline error ("This field is required."): class
     * `pkpFieldError` inside the field wrapper (patterns.md locator pitfall
     * 14). */
    fieldError(panel, name, locale = null) {
        return this.formField(panel, name, locale).locator('.pkpFieldError');
    }

    /** A field's wrapper (`.pkpFormField`) around its control, by control
     * id. */
    formField(panel, name, locale = null) {
        return panel
            .locator('.pkpFormField')
            .filter({has: this.page.locator(`#${this.controlId(name, locale)}`)});
    }

    /** A field's label, read whole: a required field's text ends with its
     * mark, "* Required". */
    fieldLabel(field) {
        return field.locator('.pkpFormFieldLabel');
    }

    /** A field's "* Required" mark inside its label. */
    requiredMark(field) {
        return field.locator('.pkpFormFieldLabel__required');
    }

    /** The form foot's summary ("Please correct one error." / "… {n}
     * errors."). */
    errorSummary(panel) {
        return panel.getByText(/Please correct (one|\d+) errors?\./);
    }

    /** The foot's "Jump to next error" button. */
    jumpToNextErrorButton(panel) {
        return panel.getByRole('button', {name: 'Jump to next error', exact: true});
    }

    /** The foot's error list a screen reader reads: one "Go to {Field}:
     * {message}" button per error (FormErrors.vue). */
    screenReaderErrorButtons(panel) {
        return panel.getByRole('button', {name: /^Go to .+: /});
    }

    /** The list holding those buttons, drawn off screen (class
     * `-screenReader`: a 1px box clipped to nothing). */
    screenReaderErrorList(panel) {
        return panel
            .locator('.pkpFormErrors ul')
            .filter({has: this.page.getByRole('button', {name: /^Go to .+: /})});
    }

    /** A form field's control id (FieldBase compileId). */
    controlId(name, locale = null) {
        return locale
            ? `contributor-${name}-control-${locale}`
            : `contributor-${name}-control`;
    }

    /** A plain input or select by its control id. */
    input(name, locale = null) {
        return this.page.locator(`#${this.controlId(name, locale)}`);
    }

    /** The TinyMCE editing body of a rich-text field. */
    richTextBody(name, locale) {
        return this.page
            .frameLocator(`iframe#${this.controlId(name, locale)}_ifr`)
            .locator('body');
    }

    /**
     * Replace a rich-text field's content by typing into its editor body,
     * once its editor is initialized (typed earlier, the text is replaced by
     * the field's old value and never reaches the form:
     * shared/playwright/support/richtext.js).
     */
    async fillRichText(name, locale, text) {
        await waitForEditorReady(this.page, this.controlId(name, locale));
        const body = this.richTextBody(name, locale);
        await body.click();
        await body.press('ControlOrMeta+a');
        await body.press('Delete');
        if (text) {
            await body.fill(text);
            await expect(body).toContainText(text);
        }
    }

    /** The "Publication Lists" tick (spec Rule 8). */
    includeInBrowseCheckbox(panel) {
        return panel.getByRole('checkbox', {
            name: 'Include this contributor when identifying authors in lists of publications.',
            exact: true,
        });
    }

    /**
     * Save the open panel, bounded by the contributors API answering OK
     * (add POSTs; edit PUTs via the tunneled POST) and the panel closing.
     *
     * @param {import('@playwright/test').Locator} panel from formDialog()
     */
    async saveForm(panel) {
        // The answer is matched whatever its status and a failed one fails
        // here with its status and body: a server failure (a database
        // deadlock beside another worker's write, a 500) reads as what the
        // server said, not as a 30 s wait for an OK that never comes
        // (.reports/flake-1208/omp-u41s6/diagnosis.md).
        const saved = this.page.waitForResponse(
            (r) => r.url().includes('/contributors') && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await panel.getByRole('button', {name: 'Save', exact: true}).click();
        const response = await saved;
        if (!response.ok()) {
            const body = await response.text().catch(() => '');
            throw new Error(`The contributor save answered ${response.status()}: ${body.slice(0, 600)}`);
        }
        await expect(panel).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * Fill the open form's boxes; a key left out leaves its box alone.
     *
     * @param {{given?: string, family?: string, email?: string, country?: string}} fields
     */
    async fillPerson({given, family, email, country}) {
        if (given !== undefined) await this.input('givenName', 'en').fill(given);
        if (family !== undefined) await this.input('familyName', 'en').fill(family);
        if (email !== undefined) await this.input('email').fill(email);
        if (country !== undefined) await this.input('country').selectOption({label: country});
    }

    /**
     * Add a contributor through the panel and wait for the row.
     *
     * @param {{given: string, family?: string, email: string, country?: string}} fields
     */
    async addContributor({given, family, email, country = 'Canada'}) {
        const panel = await this.openAddPanel();
        await this.fillPerson({given, family, email, country});
        await this.saveForm(panel);
        await expect(this.row(family || given)).toBeVisible({timeout: 30_000});
    }

    /**
     * "Close" on a form with unsaved changes, asserting that no question is
     * asked and nothing is written: the form goes, no browser dialog is
     * raised, the one window left is the workflow's own with the
     * Contributors list in it (a question would be a second), and the
     * contributor `name`, whose "Edit" is then pressed again, opens without
     * any contributor write having been sent.
     *
     * @param {import('@playwright/test').Locator} panel the open "Edit" panel
     * @param {string} name the contributor to open again
     * @returns {Promise<import('@playwright/test').Locator>} the form opened again
     */
    async closeUnsavedAndReopen(panel, name) {
        const questions = [];
        const onDialog = (dialog) => {
            questions.push(dialog.message());
            dialog.dismiss().catch(() => {});
        };
        const writes = [];
        const onRequest = (request) => {
            if (/\/contributors(\/|\?|$)/.test(request.url()) && request.method() !== 'GET') {
                writes.push(`${request.method()} ${request.url()}`);
            }
        };
        this.page.on('dialog', onDialog);
        this.page.on('request', onRequest);
        try {
            await this.closePanel(panel);
            const windows = this.page.getByRole('dialog');
            await expect(windows.getByRole('heading', {name: 'Preprint: Contributors'})).toBeVisible();
            await expect(windows).toHaveCount(1);
            const reopened = await this.openEditPanel(name);
            await expect(this.input('givenName', 'en')).toBeVisible();
            expect(questions, 'questions asked by "Close"').toEqual([]);
            expect(writes, 'contributor writes sent by "Close"').toEqual([]);
            return reopened;
        } finally {
            this.page.off('dialog', onDialog);
            this.page.off('request', onRequest);
        }
    }

    /**
     * Press the open panel's "Save" and return the contributors API's
     * answer status, whatever it is; the panel is left as the app leaves it.
     *
     * @param {import('@playwright/test').Locator} panel from formDialog()
     * @returns {Promise<number>}
     */
    async pressSave(panel) {
        const answered = this.page.waitForResponse(
            (r) => r.url().includes('/contributors') && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await this.saveButton(panel).click();
        return (await answered).status();
    }

    /** A page notice (top right) carrying `text`. */
    notice(text) {
        return this.page.locator('.app__notifications .pkpNotification').filter({hasText: text});
    }

    /**
     * The list as someone who may not edit it has it: every named
     * contributor listed (the control), and "Preview" the only button
     * anywhere in the panel, so no "Edit" on any row.
     *
     * @param {string[]} names
     */
    async expectPreviewAlone(names) {
        for (const name of names) {
            await expect(this.row(name)).toBeVisible({timeout: 30_000});
        }
        await expect(this.rows()).toHaveCount(names.length);
        await expect(this.panel().getByRole('button')).toHaveText(['Preview']);
    }

    // ------------------------------------------------------------------
    // Affiliations (FieldAffiliations — typed-name path)

    /** The Affiliations field in the open panel. */
    affiliationsField(panel) {
        return panel.locator('.pkpFormField--affiliations');
    }

    /** An affiliation row in the field's table (by institution name). */
    affiliationRow(panel, name) {
        return this.affiliationsField(panel)
            .locator('tbody tr')
            .filter({hasText: name});
    }

    /** An affiliation row by position (a row whose name box was cleared
     * no longer carries the institution name). */
    affiliationRowAt(panel, index) {
        return this.affiliationsField(panel).locator('tbody tr').nth(index);
    }

    /**
     * The row of an institution, kept by its position: a row whose name
     * box is cleared loses the name, and "Edit" may list the entries in
     * another order than they were added (screen-notes ccI07b), so the
     * position is read once the named row shows.
     */
    async affiliationRowKept(panel, name) {
        await expect(this.affiliationRow(panel, name)).toBeVisible({timeout: 30_000});
        const index = await this.affiliationsField(panel)
            .locator('tbody tr')
            .evaluateAll((rows, text) => rows.findIndex((row) => (row.textContent || '').includes(text)), name);
        expect(index).toBeGreaterThanOrEqual(0);
        return this.affiliationRowAt(panel, index);
    }

    /**
     * A typed entry's per-language name box, "Type the institution name in
     * {language}" (open behind "Edit institution name"; the accessible name
     * grows with the next box's label once a box is emptied, so it is
     * matched by prefix).
     *
     * @param {import('@playwright/test').Locator} row from affiliationRow()/affiliationRowAt()
     * @param {string} language "English", "French (Canada)"
     */
    affiliationNameBox(row, language) {
        const escaped = language.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return row.getByRole('textbox', {name: new RegExp(`^Type the institution name in ${escaped}`)});
    }

    /** A typed entry's name boxes in document order (the primary language
     * first); the boxes after the first carry no accessible name (A10), so
     * they are reached by position. */
    affiliationNameBoxes(row) {
        return row.locator('input[name="name"]');
    }

    /** The visible label above a typed entry's name box ("Type the
     * institution name in {language}", the primary language's followed by
     * its "Required" mark); the label element, not the box's accessible
     * name, which is A10's. */
    affiliationNameBoxLabel(row, language) {
        const escaped = language.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        return row
            .locator('label')
            .filter({hasText: new RegExp(`^\\s*Type the institution name in ${escaped}[\\s*]*(Required)?\\s*$`)});
    }

    /** The Affiliations field's inline error ("Please provide affiliation
     * name in the submission primary locale."). */
    affiliationError(panel) {
        return this.affiliationsField(panel).locator('.pkpFieldError');
    }

    /** The Affiliations field's registry search box. */
    affiliationSearchBox(panel) {
        return this.affiliationsField(panel).locator('input.pkpAutosuggest__input');
    }

    /** The "Remove {text}" button of a text left picked under "Selected"
     * in the Affiliations search. */
    affiliationPickRemoveButton(panel, text) {
        return this.affiliationsField(panel).getByRole('button', {name: `Remove ${text}`, exact: true});
    }

    /** The registry's error dialog ("ROR API Error", one "OK"). */
    registryErrorDialog() {
        return this.page.getByRole('dialog', {name: 'ROR API Error', exact: true});
    }

    /**
     * Make the browser-side registry search fail on demand: `fail(status)`
     * answers every registry query with that status (429, 503, 410, the
     * three the field names) until `clear()`, which passes queries on to
     * the earlier routes again. Registered after the record and empty
     * stubs, so it is asked first.
     *
     * @param {import('@playwright/test').Page} page
     * @returns {Promise<{fail: (status: number) => void, clear: () => void}>}
     */
    static async stubRegistryFailure(page) {
        let status = 0;
        await page.route('https://api.ror.org/**', (route) => {
            if (!status) {
                return route.fallback();
            }
            return route.fulfill({
                status,
                contentType: 'application/json',
                headers: {'Access-Control-Allow-Origin': '*'},
                body: '{}',
            });
        });
        return {
            fail: (code) => {
                status = code;
            },
            clear: () => {
                status = 0;
            },
        };
    }

    /**
     * Add a hand-typed institution: type the name (4+ characters fires
     * the — stubbed — registry query), pick the typed text itself from
     * the suggestions (offered as a bare label), then press "Add", which
     * only exists once a suggestion is picked (spec Fields & validation).
     */
    async addTypedAffiliation(panel, name) {
        const field = this.affiliationsField(panel);
        const search = field.locator('input.pkpAutosuggest__input');
        await search.click();
        await search.pressSequentially(name, {delay: 15});
        await field
            .locator('li.autosuggest__results-item')
            .filter({hasText: name})
            .first()
            .click();
        const addButton = field.getByRole('button', {name: 'Add', exact: true});
        await expect(addButton).toBeEnabled({timeout: 10_000});
        await addButton.click();
        await expect(this.affiliationRow(panel, name)).toBeVisible({
            timeout: 10_000,
        });
    }

    /**
     * Open an affiliation row's "…" action ("Edit institution name" /
     * "Remove institution"). The menu portals to the document root.
     */
    async openAffiliationRowAction(panel, name, action) {
        await this.affiliationRow(panel, name)
            .getByRole('button', {name: 'Click to edit or delete'})
            .click();
        await this.page.getByRole('menuitem', {name: action, exact: true}).click();
    }

    /** The items of the open affiliation-row menu, in order. */
    affiliationRowMenuItems() {
        return this.page.locator('[data-reka-menu-content][role="menu"]').getByRole('menuitem');
    }

    /**
     * Answer the browser-side registry search with one registry record for
     * the queries `match` accepts, and pass every other query on to the
     * earlier route (the empty answer `stubRegistrySearch` gives). The
     * record has the registry's v2 shape the field reads
     * (FieldAffiliationsRorAutoSuggest.vue `mapSuggestion`).
     *
     * @param {import('@playwright/test').Page} page
     * @param {{match: RegExp, ror: string, name: string, country: string}} record
     */
    static async stubRegistryRecord(page, {match, ror, name, country}) {
        await page.route('https://api.ror.org/**', (route) => {
            const query = new URL(route.request().url()).searchParams.get('query') || '';
            if (!match.test(query)) {
                return route.fallback();
            }
            return route.fulfill({
                status: 200,
                contentType: 'application/json',
                headers: {'Access-Control-Allow-Origin': '*'},
                body: JSON.stringify({
                    items: [
                        {
                            id: ror,
                            status: 'active',
                            names: [{value: name, types: ['ror_display', 'label'], lang: 'en'}],
                            locations: [{geonames_details: {country_name: country}}],
                        },
                    ],
                }),
            });
        });
    }

    /** The registry suggestion that links to the given ROR record. */
    registrySuggestion(panel, ror) {
        return this.affiliationsField(panel)
            .locator('li.autosuggest__results-item')
            .filter({has: this.page.locator(`a[href="${ror}"]`)});
    }

    /** The affiliation row that links to the given ROR record. */
    registryAffiliationRow(panel, ror) {
        return this.affiliationsField(panel)
            .locator('tbody tr')
            .filter({has: this.page.locator(`a[href="${ror}"]`)});
    }

    /**
     * Type a registry query and wait for the suggestion that links to the
     * record; returns that suggestion (not yet picked).
     */
    async searchRegistry(panel, query, ror) {
        const field = this.affiliationsField(panel);
        const search = field.locator('input.pkpAutosuggest__input');
        await search.click();
        await search.pressSequentially(query, {delay: 15});
        const suggestion = this.registrySuggestion(panel, ror);
        await expect(suggestion).toBeVisible({timeout: 15_000});
        return suggestion;
    }

    /**
     * Pick a registry suggestion and press "Add", bounded by the screen's
     * own `api/v1/rors` request (the server's fetch of the record into its
     * registry copy), whatever it answers: on a test install it fails and
     * an error dialog follows (spec Rule 16, A5), which the caller handles
     * without reading it.
     */
    async addRegistryAffiliation(panel, suggestion) {
        await suggestion.click();
        const added = this.page.waitForResponse(
            (r) => r.url().includes('/api/v1/rors') && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await this.affiliationsField(panel).getByRole('button', {name: 'Add', exact: true}).click();
        await added;
    }

    /**
     * The affiliation-delete confirmation ("Are you sure?" — spec Fields
     * & validation). Scoped by its message so the workflow dialog never
     * matches.
     */
    affiliationDeleteDialog() {
        return this.page
            .getByRole('dialog')
            .filter({hasText: 'will be deleted'});
    }

    // ------------------------------------------------------------------
    // Preview modal (spec Rule 7)

    /** Open the "List of Contributors" preview modal. */
    async openPreview() {
        await this.previewButton().click();
        const modal = this.previewModal();
        await expect(modal).toBeVisible({timeout: 30_000});
        return modal;
    }

    previewModal() {
        return this.page
            .getByRole('dialog')
            .filter({hasText: 'List of Contributors'});
    }

    /** A preview table row by its Format label (exact cell text). */
    previewRow(label) {
        return this.previewModal()
            .locator('tr')
            .filter({has: this.page.getByText(label, {exact: true})});
    }

    /** A preview row's display cell (its text; empty on an emptied list). */
    previewValue(label) {
        return this.previewRow(label).locator('td').last();
    }

    async closePreview() {
        await this.previewModal()
            .getByRole('button', {name: 'Close', exact: true})
            .first()
            .click();
        await expect(this.previewModal()).toHaveCount(0, {timeout: 30_000});
    }

    // ------------------------------------------------------------------
    // Delete (spec Rule 5)

    /**
     * The "Delete Contributor" confirmation. Scoped by its message text
     * (the confirm dialog portals to the document root, outside the
     * workflow dialog).
     */
    deleteContributorDialog() {
        return this.page
            .getByRole('dialog')
            .filter({hasText: 'as a contributor?'});
    }

    // ------------------------------------------------------------------
    // The publication header's "Post" (spec scenario 3, the preprint
    // server's publish window)

    /** The header's "Post" control (beside "Preview": never `.first()`). */
    postButton() {
        return this.page
            .locator('[data-cy="workflow-controls-right"]')
            .getByRole('button', {name: 'Post', exact: true});
    }

    /** The "Post the preprint" window "Post" opens. */
    postWindow() {
        return this.page
            .getByRole('dialog')
            .filter({hasText: 'Post the preprint'})
            .filter({hasText: 'Are you sure you want to post this?'})
            .last();
    }

    /**
     * Confirm a delete, bounded by the contributor DELETE (tunneled POST)
     * answering OK and the row leaving the list.
     */
    async confirmDelete(name) {
        const dialog = this.deleteContributorDialog();
        const deleted = this.page.waitForResponse(
            (r) =>
                r.url().includes('/contributors/') &&
                r.request().method() === 'POST' &&
                r.ok(),
            {timeout: 30_000}
        );
        await dialog
            .getByRole('button', {name: 'Delete Contributor', exact: true})
            .click();
        await deleted;
        await expect(this.row(name)).toHaveCount(0, {timeout: 30_000});
    }

    // ------------------------------------------------------------------
    // The contributor edit a program sends (spec Rule 4a, fn o)

    /**
     * Send a request to one contributor's address
     * (`api/v1/submissions/{id}/publications/{id}/contributors/{id}`) in the
     * signed-in page's own session, with its CSRF token; the page is an
     * idle back-office page of the context. Returns Playwright's
     * APIResponse, whatever its status.
     *
     * @param {'GET'|'PUT'} method
     * @param {{contextPath: string, submissionId: number, publicationId: number, contributorId: number}} address
     * @param {object} [body] sent as JSON
     */
    async contributorRequest(method, {contextPath, submissionId, publicationId, contributorId}, body) {
        await this.page.waitForFunction(
            () => Boolean(/** @type {any} */ (window).pkp?.currentUser?.csrfToken),
            null,
            {timeout: 30_000}
        );
        const token = await this.page.evaluate(() => /** @type {any} */ (window).pkp.currentUser.csrfToken);
        return await this.page.request.fetch(
            `/index.php/${contextPath}/api/v1/submissions/${submissionId}/publications/${publicationId}/contributors/${contributorId}`,
            {
                method,
                headers: {'X-Csrf-Token': token},
                ...(body === undefined ? {} : {data: body}),
                failOnStatusCode: false,
            }
        );
    }

    /** The contributor as the API gives it (a GET of its address). */
    async readContributorThroughApi(address) {
        const response = await this.contributorRequest('GET', address);
        expect(response.status()).toBe(200);
        return await response.json();
    }

    /** A program's edit of the contributor (a PUT of its address). */
    async editContributorThroughApi(address, body) {
        return await this.contributorRequest('PUT', address, body);
    }
};
