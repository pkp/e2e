// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/pages/ContributorPages.js
 *
 * The "Preprint: Contributors" screen of a preprint server on
 * stable-3_5_0 (spec: lines/stable-3_5_0/docs/specs/
 * U41-contributors-and-affiliations.md), used by the suites of U04, U13,
 * U15 and U38 too.
 *
 * - ContributorsScreen: the rows with their role and "Primary Contact"
 *   badges, the Order / Preview / Add Contributor header buttons, the "Add
 *   Contributor" and "Edit" side panels with the contributor form (control
 *   ids `contributor-{name}-control[-{locale}]`), its Affiliations field
 *   with the registry search, its "CRediT Roles" boxes (the "CRediT Plugin"
 *   ticked), the "List of Contributors" preview and the "Delete
 *   Contributor" confirmation. An optional `root` runs the same reads on
 *   the wizard's Contributors step.
 * - stubRegistryRecords answers the browser's search in the ROR registry
 *   (api.ror.org, from four typed characters) with given records, with
 *   none, or with a failure.
 * - requestInSession sends a program's request in the page user's
 *   signed-in session (spec Rule 4a).
 *
 * "Contributor's role" is a radio group the form has only while the server
 * has a second Author-level role. A contributor copied from a throwaway
 * account has no country, and "Save" sends nothing until one is chosen.
 *
 * Revised 2026-12-30: saveOrder and deleteContributor (U38 S2); the
 * affiliations, refusals, ways out and roles of U41.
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

    /** Every "Primary Contact" badge in the list (none in "Order" and on a read-only list). */
    primaryContactBadges() {
        return this.rows().getByText('Primary Contact', {exact: true});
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

    /** Ordering mode's up arrow (its accessible name — spec Rule 6). */
    moveUpButton(name) {
        return this.page.getByRole('button', {
            name: `Increase position of ${name}`,
            exact: true,
        });
    }

    /**
     * Pin a deterministic order with the named contributor first: enter
     * ordering mode, press the row's up arrow (a no-op when already
     * first) and Save Order — which persists explicit sequence numbers
     * 0..n for every row. Used for determinism: the suites' ordering
     * assertions then hold by construction instead of depending on the
     * insertion order; see the suite header.
     */
    async makeFirst(name) {
        // Content-verified pin (campaign workaround; see the app-changes
        // note): the contributors panel can remount mid-flow on the async
        // publication refresh after a contributor save — dropping Order
        // mode, swallowing clicks, or resetting the client-side rows right
        // before "Save Order" serializes them, so the saveOrder POST can
        // persist the OLD order (response ok, content wrong). Each bounded
        // attempt (re-)enters ordering, redoes the move, saves with a
        // freshly armed response wait, and passes only when the panel —
        // re-rendered from the response — shows the pinned order. Repeated
        // saveOrder POSTs are harmless (idempotent full-order persist).
        await expect(async () => {
            if (!(await this.saveOrderButton().isVisible())) {
                await this.orderButton().click({timeout: 2_000});
            }
            await this.row(name)
                .getByRole('button', {name: `Increase position of ${name}`})
                .click({timeout: 2_000});
            await expect(this.rows().first()).toContainText(name, {
                timeout: 2_000,
            });
            const saved = this.page.waitForResponse(
                (r) =>
                    r.url().includes('/contributors/saveOrder') &&
                    r.request().method() === 'POST' &&
                    r.ok(),
                {timeout: 35_000}
            );
            saved.catch(() => {}); // consumed by the await below
            await this.saveOrderButton().click({timeout: 2_000});
            await saved;
            // The success handler re-renders the rows from the response —
            // this verifies the PERSISTED order, not the client echo.
            await expect(this.rows().first()).toContainText(name, {
                timeout: 5_000,
            });
        }).toPass({intervals: [1_000, 2_000], timeout: 120_000});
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

    /** The foot's "Jump to next error" button. */
    jumpToNextErrorButton(panel) {
        return panel.getByRole('button', {name: 'Jump to next error', exact: true});
    }

    /** The foot's error list a screen reader reads: one "Go to {Field}:
     * {message}" button per error (FormErrors.vue). */
    screenReaderErrorButtons(panel) {
        return panel.getByRole('button', {name: /^Go to .+: /});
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
     * Close the open panel without saving (its "Close"); returns once the
     * window's close slot is past, so that the next press opens its window
     * (patterns.md pitfall 4f).
     */
    async closePanel(panel) {
        await panel.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(panel).toHaveCount(0, {timeout: 30_000});
        await pastSideModalCloseWindow(this.page);
    }

    /**
     * Shut the open panel with the Escape key, pressed in one of its boxes
     * (spec Rule 4: at once, with no question, nothing saved).
     *
     * @param {import('@playwright/test').Locator} panel
     * @param {import('@playwright/test').Locator} box a control inside the panel
     */
    async closePanelWithEscape(panel, box) {
        await box.press('Escape');
        await expect(panel).toHaveCount(0, {timeout: 30_000});
        await pastSideModalCloseWindow(this.page);
    }

    /**
     * Click the darkened page beside an open side panel, left of it, half
     * way down (Rule 4: the panel shuts at once, with no question).
     */
    async closePanelByClickBeside(dialog) {
        const box = await dialog.boundingBox();
        const {height} = this.page.viewportSize();
        expect(box && box.x, 'the page beside the panel is on screen').toBeGreaterThan(20);
        await this.page.mouse.click(8, Math.round(height / 2));
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await pastSideModalCloseWindow(this.page);
    }

    /** The foot's "Please correct {n} errors." / "Please correct one error." line. */
    errorSummary(panel, count) {
        return panel.getByText(count === 1 ? 'Please correct one error.' : `Please correct ${count} errors.`);
    }

    /**
     * Whether an element is drawn on screen: false when it sits in a
     * screen-reader-only box (`.-screenReader`: 1px, clipped to nothing)
     * or is itself no bigger than a pixel. Read once the element is
     * attached (the caller's assertion waits for it).
     *
     * @param {import('@playwright/test').Locator} locator
     */
    async drawnOnScreen(locator) {
        return locator.first().evaluate((el) => {
            const box = el.closest('.-screenReader') || el;
            const rect = box.getBoundingClientRect();
            const style = getComputedStyle(box);
            return rect.width > 1 && rect.height > 1 && style.clip !== 'rect(0px, 0px, 0px, 0px)';
        });
    }

    /**
     * Press Save on a panel the form or the server refuses, bounded by the
     * given refusal being on screen. Client-side refusals send nothing; the
     * server's (a bad Email or Homepage URL) answer 400 and the form shows
     * the field messages — either way the panel stays open.
     *
     * @param {import('@playwright/test').Locator} dialog
     * @param {import('@playwright/test').Locator} refusal
     */
    async saveRefused(dialog, refusal) {
        await this.saveButton(dialog).click();
        await expect(refusal).toBeVisible({timeout: 30_000});
        await expect(dialog).toBeVisible();
    }

    /** The round buttons of "Contributor's role", there only while the server has a second Author-level role. */
    roleRadios(panel) {
        return panel.locator('input[type="radio"][name="userGroupId"]');
    }

    /** One of them by its role's name (their order is not fixed, spec A43). */
    roleRadio(panel, roleName) {
        return panel.getByRole('radio', {name: roleName, exact: true});
    }

    /** The "CRediT Roles" field, there only with the "CRediT Plugin" ticked. */
    creditRolesField(dialog) {
        return dialog.getByRole('group', {name: /^CRediT Roles/});
    }

    /** The field's boxes, or one of them by its role's name. */
    creditRoleBoxes(dialog, roleName = undefined) {
        const boxes = this.creditRolesField(dialog);
        return boxes.getByRole('checkbox', roleName === undefined ? {} : {name: roleName, exact: true});
    }

    /**
     * Fill the open form's boxes; a key left out leaves its box alone.
     *
     * @param {{given?: string, family?: string, preferred?: string, email?: string, country?: string, url?: string}} fields
     */
    async fillPerson({given, family, preferred, email, country, url}) {
        if (given !== undefined) await this.input('givenName', 'en').fill(given);
        if (family !== undefined) await this.input('familyName', 'en').fill(family);
        if (preferred !== undefined) await this.input('preferredPublicName', 'en').fill(preferred);
        if (email !== undefined) await this.input('email').fill(email);
        if (country !== undefined) await this.input('country').selectOption({label: country});
        if (url !== undefined) await this.input('url').fill(url);
    }

    /**
     * Add a contributor through the panel and wait for the row. `role` is
     * for a server with a second Author-level role: with one, the form has
     * no "Contributor's role".
     *
     * @param {{given: string, family?: string, email: string, country?: string, role?: string}} fields
     */
    async addContributor({given, family, email, country = 'Canada', role}) {
        const panel = await this.openAddPanel();
        await this.fillPerson({given, family, email, country});
        if (role !== undefined) {
            await this.roleRadio(panel, role).check();
        }
        await this.saveContributor(panel);
        await expect(this.row(family ? `${given} ${family}` : given)).toBeVisible({timeout: 30_000});
    }

    /**
     * `saveForm()`, returning once the list behind the panel stands still:
     * the version read again, which the closed window sets off, and the
     * window's close slot past (patterns.md pitfall 4f).
     *
     * @param {import('@playwright/test').Locator} panel from formDialog()
     */
    async saveContributor(panel) {
        const reread = this.page.waitForResponse(
            (r) => r.request().method() === 'GET' && /\/publications\/\d+$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        reread.catch(() => {}); // awaited below; a refused save fails in saveForm first
        await this.saveForm(panel);
        await reread;
        await pastSideModalCloseWindow(this.page);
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

    /** The page's notices area (the Vue notifications a save would raise). */
    notices() {
        return this.page.locator('.app__notifications .pkpNotification');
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

    /** The Affiliations field's registry search box. */
    affiliationSearchBox(panel) {
        return this.affiliationsField(panel).locator('input.pkpAutosuggest__input');
    }

    /** The institutions listed: every row but the last, which holds the search box. */
    affiliationEntries(dialog) {
        return this.affiliationsField(dialog)
            .locator('tbody tr')
            .filter({hasNot: this.page.locator('input.pkpAutosuggest__input')});
    }

    /** The field's "Add" button (appears enabled only after a pick). */
    affiliationAddButton(dialog) {
        return this.affiliationsField(dialog).getByRole('button', {
            name: 'Add',
            exact: true,
        });
    }

    /** The suggestions under the search box, the typed text first. */
    suggestions(dialog) {
        return this.affiliationsField(dialog).locator('li.autosuggest__results-item');
    }

    /**
     * Type an institution name into the Affiliations search box and pick
     * the typed text itself from the suggestions (the manual path, with the
     * registry search answered by stubRegistryRecords).
     */
    async typeAndPickTypedInstitution(dialog, name) {
        const field = this.affiliationsField(dialog);
        const search = field.locator('input.pkpAutosuggest__input');
        await search.click();
        await search.pressSequentially(name, {delay: 15});
        await field
            .locator('li.autosuggest__results-item')
            .filter({hasText: name})
            .first()
            .click();
    }

    /** Type an institution's name, pick the typed text and press "Add": the entry's row. */
    async addTypedInstitution(dialog, name) {
        await this.typeAndPickTypedInstitution(dialog, name);
        await expect(this.affiliationAddButton(dialog)).toBeEnabled({timeout: 30_000});
        await this.affiliationAddButton(dialog).click();
        const row = this.affiliationRow(dialog, name);
        await expect(row).toBeVisible({timeout: 30_000});
        return row;
    }

    /** Take the cursor out of the institution box, onto Email: "Save" pressed with it inside is lost (spec A39). */
    async leaveInstitutionBox() {
        await this.input('email').click();
    }

    /**
     * Open an affiliation row's "Click to edit or delete" menu and return
     * its items (the menu portals, so they are looked up on the page).
     */
    async openAffiliationMenu(row) {
        await row.getByRole('button', {name: 'Click to edit or delete'}).click();
        const items = this.page.getByRole('menuitem');
        await expect(items.first()).toBeVisible({timeout: 30_000});
        return items;
    }

    /**
     * Open an affiliation row's "…" menu and press an action ("Edit
     * institution name" / "Remove institution"). The menu portals, so the
     * item is looked up on the page.
     */
    async openAffiliationAction(dialog, name, action) {
        await this.affiliationRow(dialog, name)
            .getByRole('button', {name: 'Click to edit or delete'})
            .click();
        await this.page.getByRole('menuitem', {name: action, exact: true}).click();
    }

    /**
     * The open name boxes under "Edit institution name", the submission
     * language's first. Their labels are read wrongly (spec A10), so a box
     * is taken by its place.
     */
    openNameBoxes(dialog) {
        return this.affiliationsField(dialog).locator('input[name="name"]:visible');
    }

    /**
     * Put a query into the Affiliations search box in one step, as a paste
     * does, so the registry is asked for the whole text once (fn s4).
     */
    async pasteIntoAffiliationSearch(dialog, text) {
        const search = this.affiliationSearchBox(dialog);
        await search.click();
        await search.fill(text);
    }

    /** The text picked under "Selected" in the search box (a badge with its own "Remove {text}"). */
    affiliationSelection(dialog, text) {
        return this.affiliationsField(dialog).locator('.pkpAutosuggest__selection').filter({hasText: text});
    }

    /** A picked text's "Remove {text}" button. */
    affiliationDeselectButton(dialog, text) {
        return this.affiliationsField(dialog).getByRole('button', {name: `Remove ${text}`, exact: true});
    }

    /** The registry suggestion for one ROR record (its link is the record's address). */
    registrySuggestion(dialog, ror) {
        return this.affiliationsField(dialog)
            .locator('li.autosuggest__results-item')
            .filter({has: this.page.locator(`a[href="${ror}"]`)});
    }

    /**
     * Type a query into the Affiliations search box and wait for the
     * registry's answer (the field debounces, then queries from the
     * browser); returns the suggestion for the given record.
     */
    async searchRegistry(dialog, query, ror) {
        const search = this.affiliationsField(dialog).locator('input.pkpAutosuggest__input');
        await search.click();
        const answered = this.page.waitForResponse((r) => r.url().startsWith('https://api.ror.org/'), {
            timeout: 30_000,
        });
        await search.pressSequentially(query, {delay: 15});
        await answered;
        const suggestion = this.registrySuggestion(dialog, ror);
        await expect(suggestion).toBeVisible({timeout: 30_000});
        return suggestion;
    }

    /** A registry-backed affiliation's row, by its link to the record. */
    registryAffiliationRow(dialog, ror) {
        return this.affiliationsField(dialog)
            .locator('tbody tr')
            .filter({has: this.page.locator(`a[href="${ror}"]`)});
    }

    /**
     * Press "Add" on a picked registry suggestion, bounded by the server's
     * answer to the record fetch the press makes (`POST …/rors`).
     */
    async addPickedRegistryEntry(dialog) {
        const fetched = this.page.waitForResponse(
            (r) => /\/api\/v1\/rors\/?(\?|$)/.test(r.url()) && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await this.affiliationAddButton(dialog).click();
        await fetched;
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
        return this.page.getByRole('dialog', {name: 'List of Contributors', exact: true});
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
};

/**
 * Answer the Affiliations field's registry search, which the browser itself
 * sends to api.ror.org/v2/organizations, so that no test reaches the public
 * registry: a search for the beginning of a record's display name gets that
 * record, any other an empty list; with no records every answer is empty.
 *
 * @param {import('@playwright/test').Page} page
 * @param {Array<{ror: string, name: string, country: string, lang?: string, labels?: Record<string, string>}>} [records]
 *   `name` is the registry's display name, in `lang` (`en` unless given);
 *   `labels` adds its names in other languages
 * @returns {Promise<{failWith: (status: number) => void, disconnect: () => void, answerRecords: () => void}>}
 *   switches for the later searches: a failing status, no connection, the
 *   records again (spec Fields "Affiliations"; fn s4)
 */
exports.stubRegistryRecords = async function stubRegistryRecords(page, records = []) {
    /** @type {'records' | 'offline' | number} */
    let mode = 'records';
    const answer = (route, status, body) =>
        route.fulfill({
            status,
            contentType: 'application/json',
            headers: {'Access-Control-Allow-Origin': '*'},
            body: JSON.stringify(body),
        });
    await page.route('https://api.ror.org/**', (route) => {
        if (mode === 'offline') {
            return route.abort('internetdisconnected');
        }
        if (typeof mode === 'number') {
            return answer(route, mode, {});
        }
        const query = (new URL(route.request().url()).searchParams.get('query') || '').trim().toLowerCase();
        const items = records
            .filter((record) => query && record.name.toLowerCase().startsWith(query))
            .map((record) => exports.registryRecord(record));
        return answer(route, 200, {number_of_results: items.length, items});
    });
    return {
        /** Answer every later registry query with this failing status (429, 503 or 410). */
        failWith(status) {
            mode = status;
        },
        /** Cut every later registry query off, as with no connection. */
        disconnect() {
            mode = 'offline';
        },
        /** Answer with the records again. */
        answerRecords() {
            mode = 'records';
        },
    };
};

/**
 * One institution as the registry's v2 answer gives it; the scenario
 * fixture's `POST site` `rors` takes the same shape (scenarios.md "`rors`").
 *
 * @param {{ror: string, name: string, country: string, lang?: string, labels?: Record<string, string>}} record
 */
exports.registryRecord = function registryRecord({ror, name, country, lang = 'en', labels = {}}) {
    return {
        id: ror,
        names: [
            {lang, types: ['ror_display', 'label'], value: name},
            ...Object.entries(labels).map(([code, value]) => ({lang: code, types: ['label'], value})),
        ],
        status: 'active',
        locations: [{geonames_details: {country_name: country}}],
    };
};

/**
 * Send a request to the context's REST API in the signed-in session of
 * the page's user, the way a program would send the same edit (spec Rule
 * 4a, fn o and s12): the API address and the CSRF token are read off the
 * page (`pkp.context.apiBaseUrl`, `pkp.currentUser.csrfToken`), so the
 * page must be an idle back-office page of the context. Returns
 * Playwright's APIResponse and never throws for a status.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} method GET | PUT
 * @param {string} path below the API base, e.g. 'submissions/12/publications/13/contributors/14'
 * @param {object} [body] sent as JSON
 */
exports.requestInSession = async function requestInSession(page, method, path, body) {
    await page.waitForFunction(
        () => !!(window.pkp && window.pkp.context && window.pkp.context.apiBaseUrl && window.pkp.currentUser && window.pkp.currentUser.csrfToken),
        null,
        {timeout: 30_000}
    );
    const {base, csrfToken} = await page.evaluate(() => ({
        base: window.pkp.context.apiBaseUrl,
        csrfToken: window.pkp.currentUser.csrfToken,
    }));
    return page.request.fetch(`${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`, {
        method,
        headers: {'X-Csrf-Token': csrfToken},
        ...(body === undefined ? {} : {data: body}),
        failOnStatusCode: false,
    });
};
