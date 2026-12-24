// @ts-check
/**
 * @file playwright/pages/PublicationPages.js
 *
 * OPS-local Page Object and flow helpers for the Publication metadata
 * feature (spec: docs/specs/U40-publication-metadata.md). App-local by
 * design (PRINCIPLES M1) — nothing here touches the shared POMs.
 *
 * Surfaces:
 * - PublicationScreen — the workflow's Publication-area pages, reached
 *   through the OPS workflow nav group labeled "Preprint" (spec Rule 1):
 *   "Title & Abstract", "Metadata", "Data", "Permissions & Disclosure",
 *   each headed "Preprint: {entry}". Carries the form-field addressing
 *   (FieldBase compileId: `{formId}-{name}-control[-{locale}]`, TinyMCE
 *   iframes at `{controlId}_ifr`), the Save flow bounded by the
 *   publications API + the "Saved" status (patterns.md locator pitfall on the "Saved" status), the
 *   locked-field "Override" affordance (Rule 11), and the "Current
 *   Submission Language" readout with its "Change" panel (Rule 13).
 * - postPreprint / unpostPreprint — the Production stage screen's "Post"
 *   (legacy "Post the preprint" modal wrapping the OPS PublishForm) and
 *   "Unpost" (confirm dialog "Are you sure you don't want this to be
 *   posted?").
 * - openPublicationPage / statusReadout / createNewVersion /
 *   openEditAssignment — a Publication page by address (workflowMenuKey),
 *   the header's "Status:" readout, the "Create New Version" button's
 *   question and a participant's "Edit Assignment" window (Rule 2's
 *   "Allow this person to make changes to the publication…" box); added
 *   2026-09-09 for scenario 3's new-version and after-unpost legs.
 * - Added 2026-09-15 (the coverage revision): the form's refusal readouts
 *   (`fieldError`, `errorSummary`, `goToErrorButton`), the Abstract's word
 *   counter (`wordLimit`, `wordLimitErrorMark`), the published-version
 *   warning (`publishedWarning`), `setEditAssignmentPermission` (Rule 2's
 *   box saved through "OK"), `watchPublicationSaves` (a request watcher for
 *   "nothing is sent" claims), `metadataUpdatedLogCount` (the Activity
 *   Log's "Submission metadata updated" lines), `addDiscussion` (the
 *   discussions panel's form, the mail the suite causes as its Mailpit
 *   positive control; `sendMailControl` opens it on a scratch server of
 *   its own, 2026-09-26), `licenseBlock` (the landing page's "License" block)
 *   and `expectPrecedes` (a DOM-order read for "in that order" claims).
 * - The preprint page's date line and "Versions" list (`preprintDateLine`,
 *   `preprintVersionsList`), its version head and outdated-version notice
 *   (`expectVersionHead`, `outdatedNotice`), for U49.
 * - Added 2026-11-12 (U40's revision): the "Metadata" page's Keywords
 *   suggestion list (`keywordsField`, `typeKeywordForSuggestions`,
 *   `clearKeywordBox`; Rule 7b), each read bounded by the list's own
 *   `api/v1/vocabs` fetch.
 * - Added 2026-11-17 (U22's revision): `saveDatePosted` ("Date Posted"
 *   on "Preprint entry", saved) and `postPreprint`'s `after` option, for
 *   the author list's scheduling leg.
 * - Added 2026-12-02 (U49's revision): `pressPreview`, the publishing
 *   controls' "Preview" pressed and the version address it opens.
 * - 2026-12-24 (U49 on this version): the "Post the preprint" window in two
 *   steps (`openPostWindow`, `confirmPost`), the red dialogs of "Unpost"
 *   and "Unschedule" (`unpostPreprint`, `unschedulePreprint`), the "Create
 *   New Version" question (`openNewVersionDialog`, `createNewVersion`),
 *   "Relations" answered (`saveRelation`) and `PublicationScreen`'s refused
 *   save (`saveRefused`) and box labels (`expectFieldLabels`).
 *
 * Labels are the live locale strings (ops + lib/pkp locale/en/*.po at the
 * pinned commits); DOM shapes from lib/ui-library WorkflowPublicationForm /
 * FieldBase / FieldText / FieldRichTextarea, confirmed against the running
 * OPS fleet while this suite was built (2026-08-28).
 */
const {expect} = require('@playwright/test');
const {waitForJQueryIdle} = require('../support/legacy.js');
const {workflowAddress} = require('../../../../shared/playwright/support/workflow-address.js');
const {waitForEditorReady} = require('../../../../shared/playwright/support/richtext.js');
const {termSuggestionsApplied} = require('../../../../shared/playwright/support/term-suggestions.js');

/**
 * Open a submission's workflow panel straight by URL (editorial or author
 * dashboard). The OPS workflow panel has no "Workflow:" heading — arrival is
 * judged on the "Preprint" nav group (apps/ops MySubmissionsPage note).
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} contextPath
 * @param {number} submissionId
 * @param {{author?: boolean}} [options]
 */
async function openWorkflow(page, contextPath, submissionId, {author = false} = {}) {
    await page.goto(workflowAddress(contextPath, submissionId, {author}));
    await expect(
        page.getByRole('link', {name: 'Preprint', exact: true})
    ).toBeVisible({timeout: 30_000});
}

exports.openWorkflow = openWorkflow;

exports.PublicationScreen = class PublicationScreen {
    /**
     * @param {import('@playwright/test').Page} page
     */
    constructor(page) {
        this.page = page;
    }

    /** A Publication-area nav entry under the "Preprint" group. */
    navLink(name) {
        return this.page.getByRole('link', {name, exact: true});
    }

    /**
     * Open a Publication page from an open workflow panel and wait for its
     * "Preprint: {entry}" heading. The "Preprint" group is expanded by
     * default — clicking it would COLLAPSE it, so it is only clicked when
     * the entry is hidden (same guard as FundingPages).
     *
     * @param {string} name nav entry ("Title & Abstract", "Metadata", …)
     */
    async openPage(name) {
        const group = this.page.getByRole('link', {name: 'Preprint', exact: true});
        await expect(group).toBeVisible({timeout: 30_000});
        const entry = this.navLink(name);
        if (!(await entry.isVisible())) {
            await group.click();
        }
        await entry.click();
        await expect(
            this.page.getByRole('heading', {name: `Preprint: ${name}`})
        ).toBeVisible({timeout: 30_000});
    }

    /** Open the workflow's Production stage screen (OPS's one stage,
     * editorial view only — the author view has none). Arrival is judged on
     * the stage's Participants panel (the OPS workflow panel carries no
     * "Workflow:" heading — apps/ops MySubmissionsPage note). */
    async openProductionStage() {
        await this.navLink('Production').click();
        await expect(
            this.page.locator('[data-cy="participant-manager"]')
        ).toBeVisible({timeout: 30_000});
    }

    /**
     * A form field's control id (FieldBase compileId): multilingual fields
     * carry the locale key.
     */
    controlId(formId, name, locale = null) {
        return locale ? `${formId}-${name}-control-${locale}` : `${formId}-${name}-control`;
    }

    /** A plain input (FieldText) by its control id. */
    input(formId, name, locale = null) {
        return this.page.locator(`#${this.controlId(formId, name, locale)}`);
    }

    /** The TinyMCE editing body of a rich-text field (iframe `{id}_ifr`). */
    richTextBody(formId, name, locale = null) {
        return this.page
            .frameLocator(`iframe#${this.controlId(formId, name, locale)}_ifr`)
            .locator('body');
    }

    /**
     * Replace a rich-text field's content by typing into its editor body,
     * once its editor is initialized (typed earlier, the text is replaced by
     * the field's old value and never reaches the form:
     * shared/playwright/support/richtext.js).
     */
    async fillRichText(formId, name, locale, text) {
        await waitForEditorReady(this.page, this.controlId(formId, name, locale));
        const body = this.richTextBody(formId, name, locale);
        await body.click();
        await body.press('ControlOrMeta+a');
        await body.press('Delete');
        if (text) {
            await body.fill(text);
            await expect(body).toContainText(text);
        }
        // Commit the editor content to the Vue form model (v-model syncs on
        // TinyMCE change events): without an explicit change, a Save racing
        // the input sync POSTs the field's stale value — 200 + "Saved"
        // toast, old content persisted (observed twice in the full-suite
        // gate on U40 S4: DB kept the seeded abstract). Same idiom as the
        // OJS setRichText helper, which has never exhibited the race.
        const id = this.controlId(formId, name, locale);
        await this.page.evaluate(
            // @ts-ignore tinymce is the page's global
            (fieldId) => window.tinymce?.get(fieldId)?.fire('change'),
            id
        );
    }

    /** Read a rich-text field's stored HTML through the TinyMCE API
     * (server-rendered values never reach the backing textarea —
     * patterns.md). */
    async readRichText(formId, name, locale = null) {
        const id = this.controlId(formId, name, locale);
        // Under load the editor can answer this read before its serializer
        // exists and getContent() throws a TypeError from inside TinyMCE
        // (ci-triage "A rich-text read thrown inside the editor under
        // load", U40 S2, three sightings): wait for the editor's
        // initialized flag and retry the read, bounded. A missing editor
        // still reads as undefined, as before.
        let lastError;
        for (let attempt = 0; attempt < 20; attempt++) {
            try {
                return await this.page.evaluate((fieldId) => {
                    // @ts-ignore tinymce is the page's global
                    const editor = window.tinymce?.get(fieldId);
                    if (!editor) return undefined;
                    if (!editor.initialized) throw new Error('editor not initialized');
                    return editor.getContent();
                }, id);
            } catch (error) {
                lastError = error;
                await this.page.waitForTimeout(500);
            }
        }
        throw lastError;
    }

    /** The field wrapper element around a control (label, description,
     * Override button live here). */
    fieldWrapper(formId, name, locale = null) {
        return this.page
            .locator('.pkpFormField')
            .filter({has: this.page.locator(`#${this.controlId(formId, name, locale)}`)});
    }

    /** A locked field's "Override" button (Rule 11). */
    overrideButton(formId, name, locale = null) {
        return this.fieldWrapper(formId, name, locale).getByRole('button', {
            name: 'Override',
            exact: true,
        });
    }

    /** The open page's Save button (one form per page — Rule 1). */
    saveButton() {
        return this.page.getByRole('button', {name: 'Save', exact: true});
    }

    /**
     * Save the open form, bounded by the publications API answering OK
     * (useFetch tunnels PUT via POST) and the "Saved" status appearing.
     */
    async save() {
        const saved = this.page.waitForResponse(
            (r) =>
                r.url().includes('/publications/') &&
                r.request().method() === 'POST' &&
                r.ok(),
            {timeout: 30_000}
        );
        await this.saveButton().click();
        const savedResponse = await saved;
        await expect(
            this.page.locator('.pkpFormPage__status', {hasText: 'Saved'}).first()
        ).toBeVisible({timeout: 30_000});
        // The saved publication JSON — callers can verify what actually
        // persisted (a late component refresh can remount the form and
        // revert an uncommitted editor value before Save serializes it,
        // making the save honestly persist the OLD content).
        return savedResponse;
    }

    /** A field's inline error ("This field is required.", "This is not a
     * valid URL.") — class `pkpFieldError` inside the field wrapper
     * (patterns.md locator pitfall 14). */
    fieldError(formId, name, locale = null) {
        return this.fieldWrapper(formId, name, locale).locator('.pkpFieldError');
    }

    /**
     * Type `value` into a plain box of the open page, press "Save" and wait
     * for the server's refusal: `message` at the box and "Save" greyed out.
     * Typing first clears what an earlier refusal left (the message gone,
     * "Save" back), so each refusal read is its own.
     */
    async saveRefused(formId, name, value, message) {
        await this.input(formId, name).fill(value);
        await expect(this.fieldError(formId, name)).toHaveCount(0, {timeout: 30_000});
        await expect(this.saveButton()).toBeEnabled({timeout: 30_000});
        const answered = this.page.waitForResponse(
            (r) => r.request().method() !== 'GET' && /\/publications\/\d+$/.test(new URL(r.url()).pathname),
            {timeout: 30_000}
        );
        await this.saveButton().click();
        expect((await answered).status(), `the save of "${value}"`).toBe(400);
        await expect(this.fieldError(formId, name)).toHaveText(message, {timeout: 30_000});
        await expect(this.saveButton()).toBeDisabled();
    }

    /** The open page's box labels are exactly these, top to bottom (auto-waited). */
    async expectFieldLabels(labels) {
        await expect(
            this.page.locator('[data-cy="workflow-primary-items"] .pkpFormFieldLabel')
        ).toHaveText(labels, {timeout: 30_000});
    }

    /** The form's error summary ("Please correct one error." / "… {n}
     * errors."), rendered under the form after a refused save. */
    errorSummary() {
        return this.page.getByText(/Please correct (one|\d+) errors?\./);
    }

    /** The summary's "Go to {Field}: {message}" button for one field. */
    goToErrorButton(fieldLabel) {
        return this.page.getByRole('button', {name: new RegExp(`^Go to ${fieldLabel}`)});
    }

    /** The rich-text field's "Word Count: {n}/{limit}" readout (present
     * only when the section sets a limit — Rule 5). */
    wordLimit(formId, name, locale = null) {
        return this.fieldWrapper(formId, name, locale).locator(
            '.pkpFormField--richTextarea__wordLimit'
        );
    }

    /** The counter's error mark, an inline icon rendered only while the
     * count is over the limit (FieldRichTextarea `icon="Error"`). */
    wordLimitErrorMark(formId, name, locale = null) {
        return this.wordLimit(formId, name, locale).locator('svg');
    }

    /** The editorial banner on a published version's pages (Rule 8; the
     * "Warning:" prefix is a sibling element, so the sentence is matched). */
    publishedWarning() {
        return this.page.getByText(
            'This version has been published. Editing it may impact the published content.'
        );
    }

    /** The "Current Submission Language: {language}" readout (Rule 13a).
     * The label and the language name are sibling spans — return their
     * wrapping element so text assertions see both. */
    languageReadout() {
        return this.page
            .getByText('Current Submission Language:')
            .locator('xpath=..');
    }

    /** The readout's "Change" button. */
    changeLanguageButton() {
        return this.page.getByRole('button', {name: 'Change', exact: true});
    }

    /** The "Change Submission Language For" side panel (Rule 13b). */
    changeLanguagePanel() {
        return this.page
            .locator('[data-cy="active-modal"]')
            .filter({has: this.page.getByText('Change Submission Language For')});
    }
};

/** The open "Post the preprint" window (a legacy window over the workflow). */
function postWindow(page) {
    return page
        .getByRole('dialog', {name: 'Post the preprint', exact: true})
        .filter({has: page.locator('.pkpWorkflow__publishModal')});
}

exports.postWindow = postWindow;

/**
 * Press "Post" and return the "Post the preprint" window with its "Related
 * Publication" line in, which ends it in the confirming and the refusing
 * form alike. From the Production stage view its "Post the preprint" button
 * is pressed first: it only leads to "Title & Abstract".
 *
 * @param {import('@playwright/test').Page} page
 */
async function openPostWindow(page) {
    const stageAction = page
        .locator('[data-cy="workflow-action-items"]')
        .getByRole('button', {name: 'Post the preprint', exact: true});
    const postControl = page
        .locator('[data-cy="workflow-controls-right"]')
        .getByRole('button', {name: 'Post', exact: true});
    await expect(stageAction.or(postControl).first()).toBeVisible({timeout: 30_000});
    if (await stageAction.isVisible()) {
        await stageAction.click();
    }
    await postControl.click();
    const window = postWindow(page);
    await expect(window.getByText('Related Publication', {exact: true})).toBeVisible({timeout: 30_000});
    return window;
}

exports.openPostWindow = openPostWindow;

/**
 * Press the open window's own "Post", bounded by the publish call answering
 * OK, the window gone and the control the post leaves on the page ("Unpost",
 * or "Unschedule" for a future "Date Posted").
 *
 * @param {import('@playwright/test').Page} page
 * @param {{after?: string}} [options]
 */
async function confirmPost(page, {after = 'Unpost'} = {}) {
    const window = postWindow(page);
    const posted = page.waitForResponse(
        (r) => /\/publications\/\d+\/publish$/.test(new URL(r.url()).pathname),
        {timeout: 30_000}
    );
    await window.getByRole('button', {name: 'Post', exact: true}).click();
    expect((await posted).ok(), 'the post\'s call').toBe(true);
    await expect(window).toHaveCount(0, {timeout: 30_000});
    await expect(
        page
            .locator('[data-cy="workflow-controls-right"]')
            .getByRole('button', {name: after, exact: true})
    ).toBeVisible({timeout: 30_000});
}

exports.confirmPost = confirmPost;

/**
 * Post the open workflow's preprint: "Post", the window's text that nothing
 * is missing, its "Post" (`openPostWindow`, `confirmPost`; `after` as there).
 *
 * @param {import('@playwright/test').Page} page
 * @param {{after?: string}} [options] the header control the post leaves
 */
async function postPreprint(page, {after = 'Unpost'} = {}) {
    const window = await openPostWindow(page);
    await expect(window).toContainText('Are you sure you want to post this?');
    await confirmPost(page, {after});
}

exports.postPreprint = postPreprint;

/**
 * Type a date into "Date Posted" on the OPEN "Preprint entry" page and
 * press its "Save" (the form is `issueEntry`; a future date is what
 * schedules the preprint once posted — Publish, schedule & versions Rule
 * 6; U22 S3). The field is read by its control id and its wrapper's label
 * is checked, so a renamed field fails here rather than saving another.
 *
 * @param {PublicationScreen} screen the open workflow's publication screen
 * @param {string} date YYYY-MM-DD
 */
async function saveDatePosted(screen, date) {
    await expect(screen.fieldWrapper('issueEntry', 'datePublished')).toContainText('Date Posted', {
        timeout: 30_000,
    });
    const input = screen.input('issueEntry', 'datePublished');
    await expect(input).toBeVisible({timeout: 30_000});
    await input.fill(date);
    await screen.save();
}

exports.saveDatePosted = saveDatePosted;

/**
 * Press "Unpost" or "Unschedule" and confirm its red dialog: titled with the
 * action, asking `question`, its confirming button the action again beside
 * "Cancel". Bounded by the unpublish call answering OK and the dialog gone.
 */
async function takeBack(page, action, question) {
    await page
        .locator('[data-cy="workflow-controls-right"]')
        .getByRole('button', {name: action, exact: true})
        .click();
    const dialog = page.getByRole('dialog', {name: action, exact: true});
    await expect(dialog.getByText(question, {exact: true})).toBeVisible({timeout: 30_000});
    await expect(dialog.getByRole('button', {name: 'Cancel', exact: true})).toBeVisible();
    const confirm = dialog.getByRole('button', {name: action, exact: true});
    // The red of the dialog is its bar, its icon and this button's text.
    await expect(confirm).toHaveCSS('color', 'rgb(208, 10, 108)');
    const answered = page.waitForResponse(
        (r) => /\/publications\/\d+\/unpublish$/.test(new URL(r.url()).pathname),
        {timeout: 30_000}
    );
    await confirm.click();
    expect((await answered).ok(), `the "${action}" call`).toBe(true);
    await expect(dialog).toHaveCount(0, {timeout: 30_000});
}

/** Unpost the shown posted version (choose it in "All Versions" first where it is not the newest). */
async function unpostPreprint(page) {
    await takeBack(page, 'Unpost', "Are you sure you don't want this to be posted?");
}

exports.unpostPreprint = unpostPreprint;

/** Unschedule the shown scheduled version. */
async function unschedulePreprint(page) {
    await takeBack(page, 'Unschedule', "Are you sure you don't want this to be scheduled to be posted?");
}

exports.unschedulePreprint = unschedulePreprint;

/**
 * Save a Settings form's tab panel, bounded by the contexts API answering
 * OK (settings forms PUT via the tunneled POST).
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} panel the tab panel holding the form
 */
async function saveSettingsPanel(page, panel) {
    const saved = page.waitForResponse(
        (r) =>
            r.url().includes('/api/v1/contexts/') &&
            r.request().method() === 'POST' &&
            r.ok(),
        {timeout: 30_000}
    );
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    await saved;
}

exports.saveSettingsPanel = saveSettingsPanel;

/** The workflow header's status readout ("Status: Posted" / "Status:
 * Unpublished" …); `toContainText` is case-sensitive, so "Posted" never
 * false-matches "Unposted". */
function statusReadout(page) {
    return page.locator('[data-cy="workflow-controls-left"]');
}

exports.statusReadout = statusReadout;

/**
 * The "Relations" dropdown that ends the publication page's left control
 * region on a preprint server (U24 Rule 17, for the Moderator and the
 * Author alike; the OPS-only item of that region). Live 2026-09-13: a
 * `button` named "Relations" under `[data-cy="workflow-controls-left"]`.
 *
 * @param {import('@playwright/test').Page} page
 */
function relationsControl(page) {
    return page
        .locator('[data-cy="workflow-controls-left"]')
        .getByRole('button', {name: 'Relations', exact: true});
}

exports.relationsControl = relationsControl;

/** The two answers of "Relations" ("Relation status"). */
const RELATIONS = {
    none: 'This preprint has not been published elsewhere.',
    published: 'This preprint has been published elsewhere.',
};

exports.RELATIONS = RELATIONS;

/**
 * Open "Relations", choose an answer (one of `RELATIONS`), type `doi` into
 * "DOI of the published preprint" (offered with the second answer only;
 * `''` empties it), press the panel's "Save" and fold it again. Bounded by
 * the publication's save answering OK.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} answer
 * @param {{doi?: string}} [options]
 */
async function saveRelation(page, answer, {doi} = {}) {
    await relationsControl(page).click();
    const panel = page.locator('.pkpWorkflow__publicationRelation .pkpDropdown__content');
    await panel.getByRole('radio', {name: answer, exact: true}).check();
    if (doi !== undefined) {
        const box = panel.getByRole('textbox', {name: 'DOI of the published preprint', exact: true});
        await box.fill(doi);
        await expect(box).toHaveValue(doi);
    }
    const saved = page.waitForResponse(
        (r) => r.request().method() !== 'GET' && /\/publications\/\d+$/.test(new URL(r.url()).pathname),
        {timeout: 30_000}
    );
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    expect((await saved).ok(), 'the "Relations" save').toBe(true);
    await expect(panel.getByRole('status')).toContainText('Saved', {timeout: 30_000});
    await relationsControl(page).click();
    await expect(panel).toBeHidden({timeout: 30_000});
}

exports.saveRelation = saveRelation;

/**
 * Press the "Preview" among the open version's publishing controls
 * (`[data-cy="workflow-controls-right"]`, beside "Post"; the workflow
 * window's header carries a separate one). Live 2026-12-02: it navigates
 * the same page to the version's reader address,
 * `…/preprint/view/{id}/version/{publicationId}`, bannered "This is a
 * preview and has not been published.". Returns that address once the
 * page has committed to it.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<string>}
 */
async function pressPreview(page) {
    await page
        .locator('[data-cy="workflow-controls-right"]')
        .getByRole('button', {name: 'Preview', exact: true})
        .click();
    await page.waitForURL(/\/preprint\/view\/\d+\/version\/\d+/, {
        timeout: 30_000,
        waitUntil: 'commit',
    });
    return page.url();
}

exports.pressPreview = pressPreview;

/**
 * Open the workflow straight onto ONE version's Publication page: the side
 * menu mirrors its selection into the `workflowMenuKey` query param
 * (useWorkflowMenu), so a specific version is reached by address without
 * walking the nested version tree. Arrival is judged on the page heading.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} contextPath
 * @param {number} submissionId
 * @param {number} publicationId the version's publication id
 * @param {{author?: boolean, entry?: string, heading?: string}} [options]
 *   `entry` is the menu key suffix (default `titleAbstract`), `heading`
 *   the page heading it opens on (default "Preprint: Title & Abstract")
 */
async function openPublicationPage(
    page,
    contextPath,
    submissionId,
    publicationId,
    {author = false, entry = 'titleAbstract', heading = 'Preprint: Title & Abstract'} = {}
) {
    await page.goto(
        workflowAddress(contextPath, submissionId, {author, menuKey: `publication_${entry}`})
    );
    await expect(page.getByRole('heading', {name: heading})).toBeVisible({
        timeout: 30_000,
    });
}

exports.openPublicationPage = openPublicationPage;

/**
 * Press "Create New Version" beside "Unpost" and return its dialog: the
 * title, the question and "Yes" / "No".
 *
 * @param {import('@playwright/test').Page} page
 */
async function openNewVersionDialog(page) {
    await page
        .locator('[data-cy="workflow-controls-right"]')
        .getByRole('button', {name: 'Create New Version', exact: true})
        .click();
    const dialog = page.getByRole('dialog', {name: 'Create New Version', exact: true});
    await expect(
        dialog.getByText('Are you sure you want to create a new version?', {exact: true})
    ).toBeVisible({timeout: 30_000});
    return dialog;
}

exports.openNewVersionDialog = openNewVersionDialog;

/**
 * "Create New Version", "Yes" (or "Yes" in the dialog `openNewVersionDialog`
 * returned, when it is open already). Bounded by the version call answering
 * OK and the dialog gone; returns the new publication's JSON (its `id` is
 * the number the version's reader address carries).
 *
 * @param {import('@playwright/test').Page} page
 * @param {{dialog?: import('@playwright/test').Locator}} [options]
 */
async function createNewVersion(page, {dialog} = {}) {
    const open = dialog ?? (await openNewVersionDialog(page));
    const created = page.waitForResponse(
        (r) => r.request().method() === 'POST' && /\/publications\/\d+\/version$/.test(new URL(r.url()).pathname),
        {timeout: 30_000}
    );
    await open.getByRole('button', {name: 'Yes', exact: true}).click();
    const response = await created;
    expect(response.ok(), 'the new version\'s call').toBe(true);
    const publication = await response.json();
    await expect(open).toHaveCount(0, {timeout: 30_000});
    return publication;
}

exports.createNewVersion = createNewVersion;

/**
 * Open a participant's "Edit Assignment" window from the open stage
 * screen's Participants panel ("{name} More Actions" › Edit). The workflow
 * panel is itself an active-modal, so the legacy window is scoped by its
 * own title text. Returns the window; its permission box is
 * `input[name="canChangeMetadata"]` ("Allow this person to make changes to
 * the publication…"), its Cancel is a link and its confirm reads "OK".
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} displayName the participant as the panel names them
 */
async function openEditAssignment(page, displayName) {
    await page.getByRole('button', {name: `${displayName} More Actions`}).click();
    await page.getByRole('menuitem', {name: 'Edit', exact: true}).click();
    const modal = page
        .locator('[data-cy="active-modal"]')
        .filter({hasText: 'Edit Assignment'});
    await expect(modal.getByText('Edit Assignment')).toBeVisible({timeout: 30_000});
    await waitForJQueryIdle(page);
    return modal;
}

exports.openEditAssignment = openEditAssignment;

/**
 * Set a participant's "Allow this person to make changes to the
 * publication…" box (Rule 2) through the open stage screen's "Edit
 * Assignment" window and press "OK". Bounded by the window closing and
 * the legacy grid settling.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} displayName the participant as the panel names them
 * @param {boolean} allowed the box's wanted state
 */
async function setEditAssignmentPermission(page, displayName, allowed) {
    const modal = await openEditAssignment(page, displayName);
    const box = modal.locator('input[name="canChangeMetadata"]');
    await expect(box).toBeVisible({timeout: 30_000});
    if (allowed) {
        await box.check();
    } else {
        await box.uncheck();
    }
    await modal.getByRole('button', {name: 'OK', exact: true}).click();
    await expect(modal).toHaveCount(0, {timeout: 30_000});
    await waitForJQueryIdle(page);
}

exports.setEditAssignmentPermission = setEditAssignmentPermission;

/**
 * Watch the page for publication saves (the tunneled PUT: a POST to
 * `…/publications/{id}`), for "nothing is sent" claims: a refusal made in
 * the browser adds no entry, and the next accepted save adds one — the
 * positive control of the same watcher. `stop()` detaches the listener.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {{seen: string[], stop: () => void}}
 */
function watchPublicationSaves(page) {
    const seen = [];
    const listener = (request) => {
        if (request.method() === 'POST' && /\/publications\/\d+/.test(request.url())) {
            seen.push(request.url());
        }
    };
    page.on('request', listener);
    return {seen, stop: () => page.off('request', listener)};
}

exports.watchPublicationSaves = watchPublicationSaves;

/**
 * Open the workflow header's "Activity Log", count its "Submission
 * metadata updated" lines and close it again (Rule 4 / Side effects: one
 * line per accepted save, none for a refusal). The grid is read once its
 * rows have landed (a seeded submission always carries its submit lines).
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<number>}
 */
async function metadataUpdatedLogCount(page) {
    await page.getByRole('button', {name: 'Activity Log', exact: true}).click();
    const logModal = page.locator('[data-cy="active-modal"]').last();
    await expect(logModal.getByText('Activity Log & Notes')).toBeVisible({timeout: 30_000});
    await waitForJQueryIdle(page);
    await expect(logModal.locator('tr.gridRow').first()).toBeVisible({timeout: 30_000});
    const count = await logModal.getByText('Submission metadata updated').count();
    await logModal.getByRole('button', {name: 'Close'}).first().click();
    // The workflow panel is itself an active-modal, so the log's closing
    // is judged on its own title leaving.
    await expect(page.getByText('Activity Log & Notes')).toHaveCount(0, {timeout: 30_000});
    return count;
}

exports.metadataUpdatedLogCount = metadataUpdatedLogCount;

/**
 * Open the workflow header's "Activity Log", read its row count and its
 * "Submission metadata updated" count, and close it again: the "no new
 * entry" reads of U41 (a contributor add, edit or delete writes nothing;
 * "Set Primary Contact" writes one "Submission metadata updated" line, the
 * positive control). Same opener as `metadataUpdatedLogCount`; added
 * 2026-09-16.
 *
 * @param {import('@playwright/test').Page} page
 * @returns {Promise<{rows: number, metadataUpdated: number}>}
 */
async function activityLogCounts(page) {
    await page.getByRole('button', {name: 'Activity Log', exact: true}).click();
    const logModal = page.locator('[data-cy="active-modal"]').last();
    await expect(logModal.getByText('Activity Log & Notes')).toBeVisible({timeout: 30_000});
    await waitForJQueryIdle(page);
    await expect(logModal.locator('tr.gridRow').first()).toBeVisible({timeout: 30_000});
    const rows = await logModal.locator('tr.gridRow').count();
    const metadataUpdated = await logModal.getByText('Submission metadata updated').count();
    await logModal.getByRole('button', {name: 'Close'}).first().click();
    await expect(page.getByText('Activity Log & Notes')).toHaveCount(0, {timeout: 30_000});
    return {rows, metadataUpdated};
}

exports.activityLogCounts = activityLogCounts;

/**
 * Add a discussion from the open stage screen's "Production Tasks &
 * Discussions" panel: a "Name", the listed participants' boxes (the
 * creator's own box arrives ticked; the form refuses a save with fewer
 * than two, "At least two participants are required for a discussion.",
 * so at least one other is named; every other participant is left as it
 * is), a message, "Save" (`POST …/submissions/{id}/tasks`). Each ticked
 * participant, the creator included, receives the discussion email, which
 * is the mail this suite causes as the positive control of its Mailpit
 * absence reads (PRINCIPLES A8; U05's form, verified there).
 *
 * @param {import('@playwright/test').Page} page
 * @param {{name: string, message: string, participants: string[]}} options
 *   `participants`: usernames whose boxes are ticked besides the creator's
 */
async function addDiscussion(page, {name, message, participants}) {
    const panel = page.locator('[data-cy="discussion-manager"]').first();
    await expect(
        panel.getByRole('heading', {name: 'Production Tasks & Discussions'})
    ).toBeVisible({timeout: 30_000});
    await panel.getByRole('button', {name: 'Add', exact: true}).click();
    const modal = page
        .locator('[data-cy="active-modal"]')
        .filter({has: page.locator('input[name="title"]')});
    await modal.locator('input[name="title"]').fill(name);
    for (const username of participants) {
        const box = modal.getByRole('checkbox', {name: new RegExp(username)});
        await expect(box).toBeVisible({timeout: 30_000});
        await box.check();
    }
    const body = modal.frameLocator('iframe').first().locator('body');
    await body.click();
    await body.fill(message);
    const saved = page.waitForResponse(
        (r) => r.request().method() === 'POST' && /\/submissions\/\d+\/tasks$/.test(r.url()),
        {timeout: 30_000}
    );
    await modal.getByRole('button', {name: 'Save', exact: true}).click();
    const response = await saved;
    expect(response.ok(), `discussion save answered ${response.status()}`).toBe(true);
    await expect(modal).toHaveCount(0, {timeout: 30_000});
}

exports.addDiscussion = addDiscussion;

/**
 * The mailbox's positive control (PRINCIPLES A8) on state no other test
 * reads: a scratch server of its own (`{tag}mc`) with a throwaway Preprint
 * Server Manager and a spare Author; the manager opens a discussion on the
 * spare's preprint with the spare's box ticked (`addDiscussion`), whose
 * copy reaches the spare. Returns the `afterControl` for
 * `pkpMail.expectNone`. The roster stays out of it on purpose: a
 * discussion leaves every ticked participant, its creator included, an
 * unread Tasks item (lib/pkp `EditorialTaskController` NEW_QUERY), and
 * *Navigation menus & site chrome* S2 reads `manager.maya`'s Tasks number
 * on the seeded server (flake-s26 fixAD).
 *
 * @param {{asUser: (username: string) => Promise<import('@playwright/test').BrowserContext>, api: any, tag: string}} options
 *   `api`: the suite's `opsApi`; `tag`: the test's own seed tag
 * @returns {Promise<{to: string, subject: string}>}
 */
async function sendMailControl({asUser, api, tag}) {
    const control = `${tag}mc`;
    const manager = `${control}mg`;
    const spare = `${control}x`;
    await api.createContext({
        tag: control,
        users: [
            {username: manager, givenName: 'Mona', familyName: 'Manager', email: `${manager}@mail.test`, roles: ['manager']},
            {username: spare, givenName: 'Xena', familyName: 'Spare', email: `${spare}@mail.test`, roles: ['author']},
        ],
    });
    const {submissionId} = await api.createSubmission({tag: control, context: control, submitter: spare, title: `Preprint ${control}`});
    const page = await (await asUser(manager)).newPage();
    const discussion = `Control ${tag}`;
    await openWorkflow(page, control, submissionId);
    await new exports.PublicationScreen(page).openProductionStage();
    await addDiscussion(page, {name: discussion, message: `Control message ${tag}.`, participants: [spare]});
    await page.close();
    return {to: `${spare}@mail.test`, subject: discussion};
}

exports.sendMailControl = sendMailControl;

/**
 * The landing page's "License" block (`.item.copyright`, Rule 15): the
 * "License" heading, then with a Creative Commons address the
 * "Copyright (c) {year} {holder}" line and the badge, with any other
 * address a link labelled with the statement (or "License"), and the
 * server's License Terms last.
 *
 * @param {import('@playwright/test').Page} page
 */
function licenseBlock(page) {
    return page.locator('.item.copyright');
}

exports.licenseBlock = licenseBlock;

/**
 * Assert `first` comes before `second` in document order (an "after
 * Abstract" field, a "Data Availability Statement" block above the
 * "Funding Statement" one). Both locators must resolve to one element.
 *
 * @param {import('@playwright/test').Locator} first
 * @param {import('@playwright/test').Locator} second
 */
async function expectPrecedes(first, second) {
    await expect(first).toBeVisible({timeout: 30_000});
    await expect(second).toBeVisible({timeout: 30_000});
    const follows = await first.evaluate(
        (a, b) => Boolean(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING),
        await second.elementHandle()
    );
    expect(follows, 'the first element precedes the second').toBe(true);
}

exports.expectPrecedes = expectPrecedes;

/**
 * The preprint page's date block ("Posted {date}"; after a later version
 * "{date} — Updated on {date}" — `submission.updatedOn`): `.item.published`
 * of templates/frontend/objects/preprint_details.tpl, rendered only once
 * the shown version carries a date. Read on a signed-out page.
 *
 * @param {import('@playwright/test').Page} page
 */
function preprintDateLine(page) {
    return page.locator('.item.published');
}

exports.preprintDateLine = preprintDateLine;

/**
 * The preprint page's "Versions" list (`.sub_item.versions` inside the
 * date block): one "{date} ({version})" entry per POSTED version, newest
 * first; an unposted draft adds nothing to it.
 *
 * @param {import('@playwright/test').Page} page
 */
function preprintVersionsList(page) {
    return page.locator('.sub_item.versions');
}

exports.preprintVersionsList = preprintVersionsList;

/**
 * The preprint page is headed with the version's number: "Preprint / Version
 * {number}", above the title.
 *
 * @param {import('@playwright/test').Page} page
 * @param {number} number
 */
async function expectVersionHead(page, number) {
    await expect(page.locator('.preprint_label')).toHaveText('Preprint', {timeout: 30_000});
    await expect(page.locator('.preprint_label + .separator')).toHaveText('/');
    await expect(page.locator('.separator + .preprint_version')).toHaveText(`Version ${number}`);
}

exports.expectVersionHead = expectVersionHead;

/** An older version's page: the notice over it that a newer one is posted. */
function outdatedNotice(page) {
    return page.locator('.cmp_notification.notice').filter({hasText: 'This is an outdated version'});
}

exports.outdatedNotice = outdatedNotice;

/**
 * The open "Metadata" page's Keywords field (label, chips, the typing box
 * and its suggestion list).
 *
 * @param {import('@playwright/test').Page} page
 */
function keywordsField(page) {
    return page
        .locator('.pkpFormField')
        .filter({has: page.locator('#metadata-keywords-control-en')});
}

exports.keywordsField = keywordsField;

/**
 * Type a term into the open "Metadata" page's Keywords box without pressing
 * Enter, resolved once the suggestion list's own fetch for that term
 * (`GET api/v1/vocabs?…&term=<term>`) has answered (Rule 7b; the list is
 * fetched a quarter of a second after typing stops) and the page has
 * applied the answer to the list (`termSuggestionsApplied`, a further
 * quarter of a second; a box emptied before that gets the answer back as
 * a list under the empty box, flake diagnosis 2026-11-27 u40s2, which
 * `clearKeywordBox()` relies on). Returns the list's
 * options (the typed text first, then the suggestions) and the names the
 * fetch answered.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} term
 * @returns {Promise<{options: import('@playwright/test').Locator, answered: string[]}>}
 */
async function typeKeywordForSuggestions(page, term) {
    const field = keywordsField(page);
    const box = field.getByRole('combobox', {name: 'Keywords'});
    const fetched = page.waitForResponse(
        (r) => {
            const url = new URL(r.url());
            return url.pathname.endsWith('/vocabs') && url.searchParams.get('term') === term;
        },
        {timeout: 30_000}
    );
    await box.click();
    await box.fill(term);
    const response = await fetched;
    expect(response.ok(), `the suggestion fetch answered ${response.status()}`).toBe(true);
    const answered = (await response.json()).map((entry) => entry.name);
    await termSuggestionsApplied(page);
    return {options: field.getByRole('option'), answered};
}

exports.typeKeywordForSuggestions = typeKeywordForSuggestions;

/**
 * Empty the open "Metadata" page's Keywords box (no chip added), resolved
 * once its suggestion list has closed.
 *
 * @param {import('@playwright/test').Page} page
 */
async function clearKeywordBox(page) {
    const field = keywordsField(page);
    await field.getByRole('combobox', {name: 'Keywords'}).fill('');
    await expect(field.getByRole('option')).toHaveCount(0, {timeout: 30_000});
}

exports.clearKeywordBox = clearKeywordBox;
