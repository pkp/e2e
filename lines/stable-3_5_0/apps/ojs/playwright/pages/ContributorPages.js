// @ts-check
/**
 * @file playwright/pages/ContributorPages.js
 *
 * OJS-local Page Objects for the Contributors & affiliations feature on
 * stable-3_5_0 (spec: lines/stable-3_5_0/docs/specs/
 * U41-contributors-and-affiliations.md).
 *
 * ContributorsPanel is the workflow's "Publication: Contributors" list
 * (`.listPanel--contributor`), the same list on the submission wizard's
 * Contributors step, and what it opens: the rows (li.listPanel__item) with
 * their role badges, the Order / Preview / Add Contributor buttons,
 * ordering mode's screen-reader-named arrows, the Add/Edit side panel
 * (ContributorForm, form id `contributor`; the edit panel's accessible name
 * is just "Edit"), its Affiliations field with the registry search, its
 * "CRediT Roles" boxes (the "CRediT Plugin" ticked), the "List of
 * Contributors" preview and the "Delete Contributor" confirmation. The
 * journal's roles are another screen, Settings › Users & Roles › "Roles"
 * (RolesConfigurationPages.js).
 *
 * stubRegistryRecords answers the browser's search in the ROR registry
 * (api.ror.org) with given records, with none, or with a failure.
 * requestInSession sends a program's request in the page user's signed-in
 * session (spec Rule 4a).
 *
 * Labels are the live locale strings (lib/pkp/locale/en/*.po); DOM shapes
 * from lib/ui-library src/components/ListPanel/contributors/* and
 * src/components/Form/fields/FieldAffiliations*.vue, walked on 3.5 by the
 * claim check (.reports/U41-stable-3_5_0/screen-notes.md, 2026-12-30).
 */
const {expect} = require('@playwright/test');
const {pastSideModalCloseWindow} = require('../../../../shared/playwright/pages/EmailsPages.js');

exports.ContributorsPanel = class ContributorsPanel {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        this.page = page;
    }

    /** The contributors list panel. */
    panel() {
        return this.page.locator('.listPanel--contributor');
    }

    /** The contributor rows, in display order. */
    rows() {
        return this.panel().locator('li.listPanel__item');
    }

    /** The row carrying the given text (name). */
    row(text) {
        return this.rows().filter({hasText: text});
    }

    /** A badge on a row (role badges and the "Primary Contact" badge). */
    badge(rowText, badgeText) {
        return this.row(rowText).locator('.pkpBadge').filter({hasText: badgeText});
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

    addButton() {
        return this.panel().getByRole('button', {name: 'Add Contributor', exact: true});
    }

    /** A row's "Set Primary Contact" button (absent on the primary's row). */
    setPrimaryContactButton(rowText) {
        return this.row(rowText).getByRole('button', {
            name: 'Set Primary Contact',
            exact: true,
        });
    }

    /**
     * Press a row's "Set Primary Contact" and wait for the publication PUT
     * (the badge moves with no confirmation dialog).
     */
    async setPrimaryContact(rowText) {
        const saved = this.page.waitForResponse(
            (r) =>
                r.url().includes('/publications/') &&
                r.request().method() === 'POST' &&
                r.ok(),
            {timeout: 30_000}
        );
        await this.setPrimaryContactButton(rowText).click();
        await saved;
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

    /** The Add Contributor side panel (a dialog named by its title). */
    addDialog() {
        return this.page.getByRole('dialog', {name: 'Add Contributor'});
    }

    /** The Edit side panel — its accessible name is just "Edit". */
    editDialog() {
        return this.page.getByRole('dialog', {name: 'Edit', exact: true});
    }

    /** Open the Add Contributor panel. */
    async openAdd() {
        await this.addButton().click();
        const dialog = this.addDialog();
        await expect(dialog).toBeVisible({timeout: 30_000});
        return dialog;
    }

    /** Open a row's Edit panel. */
    async openEdit(rowText) {
        await this.row(rowText)
            .getByRole('button', {name: 'Edit', exact: true})
            .click();
        const dialog = this.editDialog();
        await expect(dialog).toBeVisible({timeout: 30_000});
        return dialog;
    }

    /**
     * Fill the person fields (any subset). Multilingual inputs carry the
     * primary-locale suffix (givenName-en); email is not multilingual;
     * country is a native select picked by label. `preferred` is the
     * "Preferred Public Name" box (preferredPublicName-en; U15 S5).
     *
     * @param {import('@playwright/test').Locator} dialog
     * @param {{given?: string, family?: string, preferred?: string, email?: string, country?: string}} fields
     */
    async fillPerson(dialog, {given, family, preferred, email, country} = {}) {
        if (given !== undefined) {
            await dialog.locator('input[name="givenName-en"]').fill(given);
        }
        if (family !== undefined) {
            await dialog.locator('input[name="familyName-en"]').fill(family);
        }
        if (preferred !== undefined) {
            await dialog.locator('input[name="preferredPublicName-en"]').fill(preferred);
        }
        if (email !== undefined) {
            await dialog.locator('input[name="email"]').fill(email);
        }
        if (country !== undefined) {
            await dialog.locator('select[name="country"]').selectOption({label: country});
        }
    }

    /** Pick a role under "Contributor's role", one group of round buttons. */
    async pickRole(dialog, roleName) {
        await dialog.getByRole('radio', {name: roleName, exact: true}).check();
    }

    /**
     * Add a contributor through "Add Contributor": the person, the role and
     * "Save" (saveContributor), so that the next press on "Add Contributor"
     * opens its window.
     *
     * @param {{given: string, family?: string, email: string, country: string, role: string}} person
     */
    async addContributor({given, family, email, country, role}) {
        const dialog = await this.openAdd();
        await this.fillPerson(dialog, {given, family, email, country});
        await this.pickRole(dialog, role);
        await this.saveContributor(dialog);
        await expect(this.row(family ? `${given} ${family}` : given)).toBeVisible({timeout: 30_000});
    }

    /**
     * Press an open panel's "Save" and return once the list behind it stands
     * still: the panel gone, the version read again, which the closed window
     * sets off, and the window's close slot past (patterns.md pitfall 4f).
     *
     * @param {import('@playwright/test').Locator} dialog
     */
    async saveContributor(dialog) {
        const reread = this.page.waitForResponse(
            (r) => r.request().method() === 'GET' && /\/publications\/\d+$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        reread.catch(() => {}); // awaited below; a refused save fails in savePanel first
        await this.savePanel(dialog);
        await reread;
        await pastSideModalCloseWindow(this.page);
    }

    /**
     * Press the panel's Save, bounded by the contributors API answering OK
     * (add POSTs, edit PUTs via POST override), and wait for the panel to
     * close.
     *
     * @param {import('@playwright/test').Locator} dialog
     */
    async savePanel(dialog) {
        // The answer is matched whatever its status and a failed one fails
        // here with its status and body: a server failure (a database
        // deadlock beside another worker's write, a 500) reads as what the
        // server said, not as a 30 s wait for an OK that never comes
        // (.reports/flake-1208/omp-u41s6/diagnosis.md).
        const saved = this.page.waitForResponse(
            (r) => r.url().includes('/contributors') && r.request().method() === 'POST',
            {timeout: 30_000}
        );
        await dialog.getByRole('button', {name: 'Save', exact: true}).click();
        const response = await saved;
        if (!response.ok()) {
            const body = await response.text().catch(() => '');
            throw new Error(`The contributor save answered ${response.status()}: ${body.slice(0, 600)}`);
        }
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
    }

    /**
     * Close a side panel without saving (its "Close"); returns once the
     * window's close slot is past, so that the next press opens its window.
     */
    async closePanel(dialog) {
        await dialog.getByRole('button', {name: 'Close', exact: true}).first().click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
        await pastSideModalCloseWindow(this.page);
    }

    /**
     * "Close" a side panel that holds unsaved changes and show that no
     * question comes: no browser dialog, and the windows on screen are again
     * the ones that stood before the panel was opened.
     *
     * @param {import('@playwright/test').Locator} dialog
     * @param {number} dialogsBefore the page's dialog count before the panel opened
     */
    async closePanelUnasked(dialog, dialogsBefore) {
        const asked = [];
        const onDialog = async (d) => {
            asked.push(`${d.type()}: ${d.message()}`);
            await d.accept();
        };
        this.page.on('dialog', onDialog);
        try {
            await this.closePanel(dialog);
            await expect(this.page.getByRole('dialog')).toHaveCount(dialogsBefore);
        } finally {
            this.page.off('dialog', onDialog);
        }
        expect(asked).toEqual([]);
    }

    /** The "Family Name" box of an open form (English). */
    familyNameInput(dialog) {
        return dialog.locator('input[name="familyName-en"]');
    }

    /** The "Delete Contributor" confirmation dialog. */
    deleteDialog() {
        return this.page
            .getByRole('dialog')
            .filter({hasText: 'Are you sure you want to remove'});
    }

    /**
     * Press a row's "Delete" and confirm "Delete Contributor"; returns once
     * the row is gone and the closed dialog's slot is past (patterns.md
     * pitfall 4f).
     */
    async deleteContributor(rowText) {
        await this.row(rowText).getByRole('button', {name: 'Delete', exact: true}).click();
        const dialog = this.deleteDialog().last();
        await expect(dialog).toBeVisible({timeout: 30_000});
        await dialog.getByRole('button', {name: 'Delete Contributor', exact: true}).click();
        await expect(this.row(rowText)).toHaveCount(0, {timeout: 30_000});
        await pastSideModalCloseWindow(this.page);
    }

    /**
     * The Affiliations field inside an open Add/Edit panel.
     *
     * @param {import('@playwright/test').Locator} dialog
     */
    affiliationsField(dialog) {
        return dialog.locator('#contributor-affiliations');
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

    /** The field's "Add" button (appears enabled only after a pick). */
    affiliationAddButton(dialog) {
        return this.affiliationsField(dialog).getByRole('button', {
            name: 'Add',
            exact: true,
        });
    }

    /** An affiliation row in the field's table. */
    affiliationRow(dialog, name) {
        return this.affiliationsField(dialog).locator('tbody tr').filter({hasText: name});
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

    /** The affiliation delete confirmation ("Are you sure?" / Yes / No). */
    affiliationDeleteDialog() {
        return this.page
            .getByRole('dialog')
            .filter({hasText: 'will be deleted'});
    }

    /** Open the "List of Contributors" preview modal. */
    async openPreview() {
        await this.previewButton().click();
        const dialog = this.page.getByRole('dialog', {name: 'List of Contributors'});
        await expect(
            dialog.getByText(
                'Contributors to this publication will be identified in the following formats.'
            )
        ).toBeVisible({timeout: 30_000});
        return dialog;
    }

    /**
     * A preview row's Display cell ("Abbreviated" / "Publication Lists" /
     * "Full").
     */
    previewValue(dialog, format) {
        return dialog
            .getByRole('row')
            .filter({hasText: format})
            .locator('td')
            .nth(1);
    }

    /** The emptied list's "No items found." line under the header buttons. */
    noItemsMessage() {
        return this.panel().getByText('No items found.', {exact: true});
    }

    /** Every "Primary Contact" badge in the list (zero on a read-only list). */
    primaryContactBadges() {
        return this.rows().locator('.pkpBadge').filter({hasText: 'Primary Contact'});
    }

    /** An open panel's Save button. */
    saveButton(dialog) {
        return dialog.getByRole('button', {name: 'Save', exact: true});
    }

    /**
     * The form field (`.pkpFormField`) wrapping the given control. The
     * wrappers carry no ids except Affiliations, so a field is found by the
     * control it holds.
     *
     * @param {import('@playwright/test').Locator} dialog
     * @param {import('@playwright/test').Locator} control
     */
    fieldOf(dialog, control) {
        return dialog.locator('.pkpFormField').filter({has: control});
    }

    /** A named text box or select of the form (`givenName-en`, `email`, `url`, `country`). */
    control(dialog, name) {
        return dialog.locator(`[name="${name}"]`);
    }

    /**
     * The field wrapping a named control. The inner locator is built from
     * the page, never from the dialog: a `has` locator is resolved relative
     * to the field, and a dialog-scoped chain never matches inside it.
     */
    fieldByName(dialog, name) {
        return this.fieldOf(dialog, this.page.locator(`[name="${name}"]`));
    }

    /** The round buttons of "Contributor's role", one per Author-level role. */
    roleRadios(dialog) {
        return dialog.locator('input[type="radio"][name="userGroupId"]');
    }

    /** One of them by its role's name (their order is not fixed, spec A43). */
    roleRadio(dialog, roleName) {
        return dialog.getByRole('radio', {name: roleName, exact: true});
    }

    /**
     * A field's "* Required" mark (`.pkpFormFieldLabel__required` in its
     * label; read live 2026-11-24, `.reports/U41/screen-notes.md` ccS41).
     */
    requiredMark(field) {
        return field.locator('.pkpFormFieldLabel__required');
    }

    /** A field's inline error(s) (`.pkpFieldError`). */
    fieldError(field) {
        return field.locator('.pkpFieldError');
    }

    /** The foot's "Please correct {n} errors." / "Please correct one error." line. */
    errorSummary(dialog, count) {
        const text = count === 1 ? 'Please correct one error.' : `Please correct ${count} errors.`;
        // A substring match: the foot's line is not its element's whole text
        // (an exact match found nothing, run 1 of 2026-09-16).
        return dialog.getByText(text);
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

    /** The "Homepage URL" box. */
    async fillUrl(dialog, url) {
        await dialog.locator('input[name="url"]').fill(url);
    }

    /** The "Publication Lists" tick box. */
    publicationListsBox(dialog) {
        return dialog.getByRole('checkbox', {
            name: 'Include this contributor when identifying authors in lists of publications.',
        });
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
     * Shut an open side panel with the Escape key (Rule 4: at once, with no
     * question, nothing saved), pressed in the given box of the panel
     * (by default its first box).
     *
     * @param {import('@playwright/test').Locator} dialog
     * @param {import('@playwright/test').Locator} [target]
     */
    async closePanelByEscape(dialog, target = dialog.locator('input:visible').first()) {
        await target.press('Escape');
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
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

    /** Type an institution's name, pick the typed text and press "Add": the entry's row. */
    async addTypedInstitution(dialog, name) {
        await this.typeAndPickTypedInstitution(dialog, name);
        await expect(this.affiliationAddButton(dialog)).toBeEnabled({timeout: 30_000});
        await this.affiliationAddButton(dialog).click();
        const row = this.affiliationRow(dialog, name);
        await expect(row).toBeVisible({timeout: 30_000});
        return row;
    }

    /** The institutions listed: every row but the last, which holds the search box. */
    affiliationEntries(dialog) {
        return this.affiliationsField(dialog)
            .locator('tbody tr')
            .filter({hasNot: this.page.locator('input.pkpAutosuggest__input')});
    }

    /**
     * The open name boxes under "Edit institution name", the submission
     * language's first. Their labels are read wrongly (spec A10), so a box
     * is taken by its place.
     */
    openNameBoxes(dialog) {
        return this.affiliationsField(dialog).locator('input[name="name"]:visible');
    }

    /** The suggestions under the search box, the typed text first. */
    suggestions(dialog) {
        return this.affiliationsField(dialog).locator('li.autosuggest__results-item');
    }

    /** Take the cursor out of the institution box, onto Email: "Save" pressed with it inside is lost (spec A39). */
    async leaveInstitutionBox(dialog) {
        await this.control(dialog, 'email').click();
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
     * The foot's error list a screen reader reads (FormErrors.vue: a
     * `ul.-screenReader` of buttons named "Go to {Field}: {message}"),
     * one button per refused field.
     */
    screenReaderErrors(dialog) {
        return dialog.locator('.pkpFormErrors').getByRole('button', {name: /^Go to /});
    }

    /** One entry of that list, by its whole name (a string or a pattern). */
    screenReaderError(dialog, name) {
        return dialog
            .locator('.pkpFormErrors')
            .getByRole('button', typeof name === 'string' ? {name, exact: true} : {name});
    }

    /** The foot's "Jump to next error" button (drawn on screen). */
    jumpToNextError(dialog) {
        return dialog.getByRole('button', {name: 'Jump to next error', exact: true});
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

    /** The Affiliations search box ("Type the institution name in {language}"). */
    affiliationSearchBox(dialog) {
        return this.affiliationsField(dialog).locator('input.pkpAutosuggest__input');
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

    /** The page's notices area (the Vue notifications a save would raise). */
    notices() {
        return this.page.locator('.app__notifications .pkpNotification');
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
