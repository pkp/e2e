// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/pages/PublicationPages.js
 *
 * OPS page objects and helpers for the pages of the workflow's "Preprint"
 * group and for posting (specs: lines/stable-3_5_0/docs/specs/
 * U40-publication-metadata.md and U49-publish-schedule-and-versions.md).
 * Some fifteen suites call this file.
 *
 * - `PreprintScreen` (U40): the shared `WorkflowPage` with the three
 *   publication forms and the language panel the apps share
 *   (`PublicationMetadataPages.js`), and what a preprint server adds around
 *   them: posting and taking back, the two banners of a posted version, the
 *   pages with or without the language readout, the Activity Log's lines
 *   counted.
 * - `PreprintPage` (U40): the preprint's public page as far as the abstract,
 *   the "License" block (which holds the copyright line too) and the data
 *   availability statement go.
 * - `PublicationScreen`: the same forms by form id and field name, for the
 *   suites that fill one box and save it; its refused save (`saveRefused`)
 *   and box labels (`expectFieldLabels`).
 * - Posting: `openPostWindow`, `confirmPost`, `postPreprint`,
 *   `unpostPreprint`, `unschedulePreprint`, `saveDatePosted`,
 *   `openNewVersionDialog`, `createNewVersion`, `pressPreview`,
 *   `saveRelation`, `statusReadout`.
 * - `openWorkflow`, `openPublicationPage`, `setEditAssignmentPermission`,
 *   `saveSettingsPanel`, `keywordsField`, and the public page's date line,
 *   "Versions" list, version head and outdated-version notice.
 */
const {expect} = require('@playwright/test');
const {waitForJQueryIdle} = require('../support/legacy.js');
const {BasePage} = require('../../../../shared/playwright/pages/BasePage.js');
const {withPublicationForms} = require('../../../../shared/playwright/pages/PublicationMetadataPages.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {workflowAddress} = require('../../../../shared/playwright/support/workflow-address.js');
const {waitForEditorReady} = require('../../../../shared/playwright/support/richtext.js');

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
     * the entry is hidden.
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

    /** The field wrapper element around a control (label, description,
     * Override button live here). */
    fieldWrapper(formId, name, locale = null) {
        return this.page
            .locator('.pkpFormField')
            .filter({has: this.page.locator(`#${this.controlId(formId, name, locale)}`)});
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
 * Assert `first` comes before `second` in document order (an "after
 * Abstract" field, a "Data Availability Statement" block above the
 * "License" one). Both locators must resolve to one element.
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

/** The banner over a posted version: the editor's (Rule 8) and the Author's (Rule 9). */
const POSTED_WARNING = 'Warning: This version has been published. Editing it may impact the published content.';
const POSTED_LOCK = 'This version has been posted and can not be edited.';

/** A preprint's workflow panel with its publication forms, posting and versions. */
exports.PreprintScreen = class PreprintScreen extends withPublicationForms(WorkflowPage) {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath
     */
    constructor(page, contextPath) {
        super(page, contextPath, {labels: {publicationGroup: 'Preprint'}});
    }

    /** "Post", its window, the window's "Post": the head then reads "Status: Posted". */
    async post() {
        await postPreprint(this.page);
        await this.expectPublicationStatus('Posted');
    }

    /** "Unpost" and its dialog; the caller reads the status, which depends on the number of versions. */
    async unpost() {
        await unpostPreprint(this.page);
    }

    /** "Post", and its window closed again without posting. */
    async openAndClosePostWindow() {
        await openPostWindow(this.page);
        await this.closePublishWindow();
    }

    /** "Create New Version", answered "No". */
    async declineNewVersion() {
        const dialog = await openNewVersionDialog(this.page);
        await dialog.getByRole('button', {name: 'No', exact: true}).click();
        await expect(dialog).toHaveCount(0, {timeout: 30_000});
    }

    /** "Create New Version", "Yes": the panel shows version `number`, unposted, on "Title & Abstract". */
    async addVersion(number) {
        await createNewVersion(this.page);
        await this.expectPageHeading('Title & Abstract');
        await this.expectVersion(number);
        await this.expectVersionLoaded();
        await this.expectPublicationStatus('Unpublished');
    }

    /** The editor's banner on a posted version's page. */
    postedWarning() {
        return this.dialog().getByText(POSTED_WARNING, {exact: true});
    }

    /** The Author's banner on a posted version's page. */
    postedLock() {
        return this.dialog().getByText(POSTED_LOCK, {exact: true});
    }

    /**
     * "Title", "Subtitle" or "Abstract" holds exactly this, read again when
     * the form was replaced under the read: "Unpost" draws it anew, and
     * between the old editor and the new one there is none to ask.
     */
    async expectHolds(field, content, locale = 'en') {
        await expect(() => super.expectHolds(field, content, locale)).toPass({timeout: 30_000});
    }

    /** Open every page of the "Preprint" group in turn and run `read` on it, given the page's label. */
    async onEveryPublicationPage(read) {
        const labels = await this.publicationPages();
        expect(labels, 'the pages of "Preprint"').toEqual(expect.arrayContaining(['Title & Abstract', 'Metadata']));
        for (const label of labels) {
            await this.selectPage(label);
            await this.expectVersionLoaded();
            await read(label);
        }
        return labels;
    }

    /** No page of "Preprint" shows the language readout or "Change"; its heading and version are the control. */
    async expectNoLanguageOnPublicationPages() {
        await this.onEveryPublicationPage(async (label) => {
            await expect(this.languageReadout(), `the readout on "${label}"`).toHaveCount(0);
            await expect(
                this.dialog().getByRole('button', {name: 'Change', exact: true}),
                `"Change" on "${label}"`
            ).toHaveCount(0);
        });
    }

    /** Every page of "Preprint" shows the readout with "Change" (Rule 13a). */
    async expectLanguageOnPublicationPages(language) {
        await this.onEveryPublicationPage(() => this.expectLanguage(language, {change: true}));
    }

    /** The one stage screen, "Production", shows the readout without "Change" (Rule 13a). */
    async expectLanguageOnStage(language) {
        expect(await this.stageLabels(), 'the stage entries').toEqual(['Production']);
        await this.selectStage('Production');
        await this.expectLanguage(language, {change: false});
    }

    /**
     * Open the preprint afresh and its Activity Log, and count the lines
     * that carry every one of `texts`. The older window it opens leaves the
     * panel hidden from role queries, so open the panel again afterwards.
     *
     * @param {number} submissionId
     * @param {...string} texts
     */
    async countLogLines(submissionId, ...texts) {
        await this.gotoEditorial(submissionId);
        await this.openActivityLog();
        let rows = this.activityLogDialog().getByRole('row');
        await expect(rows.nth(1)).toBeVisible({timeout: 30_000});
        for (const text of texts) {
            rows = rows.filter({hasText: text});
        }
        return rows.count();
    }
};

/** A preprint's public page under the default theme (Rule 15). */
exports.PreprintPage = class PreprintPage extends BasePage {
    /**
     * @param {import('@playwright/test').Page} page
     * @param {string} contextPath with a language segment where the server has several languages ("{path}/en")
     */
    constructor(page, contextPath) {
        super(page);
        this.contextPath = contextPath;
    }

    /** Open the preprint's page, or one version's by its publication id, and see exactly this title. */
    async open(submissionId, title, {version = null} = {}) {
        const tail = version === null ? '' : `/version/${version}`;
        const url = this.contextUrl(this.contextPath, `/preprint/view/${submissionId}${tail}`);
        const response = await this.page.goto(url);
        expect(response?.status(), url).toBe(200);
        await expect(this.page.getByRole('heading', {level: 1, name: title, exact: true})).toBeVisible();
    }

    abstract() {
        return this.page.locator('.item.abstract');
    }

    /** The "License" block: its heading, the copyright line and badge or the link, the terms. */
    license() {
        return this.page.locator('.item.copyright');
    }

    /** The block's text is exactly these parts, in this order. */
    async expectLicenseReads(...parts) {
        const pattern = parts.map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s*');
        await expect(this.license()).toHaveText(new RegExp(`^\\s*${pattern}\\s*$`));
    }

    /** The Creative Commons badge in the block. */
    badge() {
        return this.license().locator('img');
    }

    /** The block's link to an address that is no known Creative Commons license. */
    licenseLink() {
        return this.license().locator('a.copyright');
    }

    /** The "Data Availability Statement" block. */
    statement() {
        return this.page.locator('.item.dataAvailability');
    }

    /** The heading "Data Availability Statement", wherever it stands. */
    statementHeading() {
        return this.page.getByRole('heading', {name: 'Data Availability Statement', exact: true});
    }
};
