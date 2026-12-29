// @ts-check
/**
 * @file playwright/pages/PublicationPages.js
 *
 * OMP publication-page helpers the workflow frame's tests share: the
 * "Unpublish" dialog a press's "Title & Abstract" offers on a published
 * monograph (U49's dialog; U24 S8 drives it to watch the submission leave
 * Done by itself), and the "Permissions & Disclosure" license boxes typed
 * and saved (U72 S8's given), and "Create New Version" (U73 S9), a version retitled and a shown version
 * published (U69 S6, S7), and the "Metadata" page's Keywords box typed
 * without Enter to read its suggestion list (U40 S2), and a future "Date
 * Published" saved on "Catalog Entry" and then published, which schedules
 * the monograph (U22 S3), and a version's "Series" list saved on its "Catalog
 * Entry" page (U17 S8). The frame itself (header, menu, status box, the return
 * and delete dialogs) is the shared `WorkflowPage`. A term field of any
 * form (the "Metadata" page's Subjects or Keywords, the wizard's "For the
 * Editors" Subjects) is driven through `termControl()` and the helpers
 * after it: its list read after its own lookup, an entry entered or
 * picked, a chip removed, the chips read, the help tooltip hovered (U40
 * S13, the press's Thema subject categories).
 */
const {expect} = require('@playwright/test');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {termSuggestionsApplied} = require('../../../../shared/playwright/support/term-suggestions.js');

/** The Unpublish dialog's verbatim question (U49 Rule 9). */
const UNPUBLISH_QUESTION = "Are you sure you don't want this to be published?";

/**
 * Press "Unpublish" in the open publication page's right control region
 * and confirm its dialog. Resolves once the unpublish endpoint has
 * answered and the dialog has closed; what the panel shows next (the
 * bubble, the stripe, the header) is the caller's to assert. Live
 * 2026-09-13 (OMP): the dialog is titled "Unpublish", carries the question
 * and the buttons "Unpublish" / "Cancel".
 *
 * @param {import('@playwright/test').Page} page
 */
async function unpublishFromWorkflow(page) {
    await page
        .locator('[data-cy="workflow-controls-right"]')
        .getByRole('button', {name: 'Unpublish', exact: true})
        .click();
    const dialog = page.getByRole('dialog', {name: 'Unpublish', exact: true});
    await expect(dialog).toBeVisible({timeout: 30_000});
    await expect(dialog.getByText(UNPUBLISH_QUESTION)).toBeVisible();
    const unpublished = page.waitForResponse(
        (r) => r.url().includes('/unpublish') && r.ok(),
        {timeout: 30_000}
    );
    await dialog.getByRole('button', {name: 'Unpublish', exact: true}).click();
    await unpublished;
    await expect(dialog).toHaveCount(0, {timeout: 30_000});
}

/**
 * On the open version's "Permissions & Disclosure" page, type the given
 * boxes ("License URL", and on an Edited Volume "Default Chapter License
 * URL") and press the form's "Save", bounded by the publication PUT (POST
 * with the override header). The boxes must be open: on a press without a
 * license they are; with one they arrive greyed out behind "Override"
 * (seed-facts.md), which this helper does not press. Added for U72 S8,
 * whose scratch press has no license and whose context scenario refuses
 * `licenseUrl`.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{licenseUrl?: string, chapterLicenseUrl?: string}} fields
 */
async function saveLicenseFields(page, {licenseUrl, chapterLicenseUrl} = {}) {
    const main = page.locator('[data-cy="workflow-primary-items"]');
    const licenseBox = main.getByRole('textbox', {name: 'License URL', exact: true});
    const chapterBox = main.getByRole('textbox', {name: 'Default Chapter License URL', exact: true});
    await expect(licenseBox).toBeEditable({timeout: 30_000});
    if (licenseUrl !== undefined) {
        await licenseBox.fill(licenseUrl);
    }
    if (chapterLicenseUrl !== undefined) {
        await chapterBox.fill(chapterLicenseUrl);
    }
    const saved = page.waitForResponse(
        (r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST',
        {timeout: 30_000}
    );
    await licenseBox.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).click();
    const response = await saved;
    expect(response.ok(), `the Permissions & Disclosure save answered ${response.status()}`).toBe(true);
}

/**
 * The side menu's "Create New Version" on an open workflow, confirmed as
 * it arrives (U49 Rule 11), or with its "Revision Significance" chosen
 * first when `significance` is given ("Major Revision", "Minor
 * Revision"); resolves with the new publication's id once the version call
 * has answered and the window has closed. Added for U73 S9 (U72 S10
 * carries its own copy); `significance` for U19 S3.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{significance?: string}} [options]
 * @returns {Promise<number>}
 */
async function createNewVersion(page, {significance} = {}) {
    const frame = new WorkflowPage(page, null);
    const item = await frame.revealPublicationEntry('Create New Version');
    await frame.expectVersionLoaded();
    await item.click();
    const dialog = page.getByRole('dialog', {name: 'Create New Version'});
    await expect(dialog).toBeVisible({timeout: 30_000});
    await expect(dialog.getByLabel('Publication Stage')).toBeVisible({timeout: 30_000});
    if (significance) await dialog.getByLabel('Revision Significance').selectOption({label: significance});
    const created = page.waitForResponse(
        (r) => /\/publications\/\d+\/version/.test(r.url()) && r.request().method() === 'POST' && r.ok(),
        {timeout: 30_000}
    );
    await dialog.getByRole('button', {name: 'Confirm', exact: true}).click();
    const body = await (await created).json();
    await expect(dialog).toHaveCount(0, {timeout: 30_000});
    return body.id;
}

/**
 * On an open workflow, open a version's "Title & Abstract" by address
 * (`workflowMenuKey=publication_{id}_titleAbstract`), type `title` into
 * its "Title" box and press the form's "Save", bounded by the
 * publication's write and the footer's "Saved". The box is a TinyMCE
 * editor, waited for until initialized before the words go in (patterns.md
 * "UI realities"). Added for U69 S6 (a second version retitled; U18 S2's
 * shape).
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} contextPath
 * @param {number} submissionId
 * @param {number} publicationId
 * @param {string} title
 */
async function retitleVersion(page, contextPath, submissionId, publicationId, title) {
    const frame = new WorkflowPage(page, contextPath);
    await frame.gotoEditorial(submissionId, {menuKey: `publication_${publicationId}_titleAbstract`});
    await expect(page.getByRole('heading', {name: 'Publication: Title & Abstract'})).toBeVisible({timeout: 30_000});
    const editorId = 'titleAbstract-title-control-en';
    await page.waitForFunction((id) => !!(/** @type {any} */ (window)).tinymce?.get(id)?.initialized, editorId, {timeout: 30_000});
    await page.evaluate(
        ([id, value]) => {
            const editor = /** @type {any} */ (window).tinymce.get(id);
            editor.setContent(value);
            editor.fire('change');
        },
        [editorId, title]
    );
    const saved = page.waitForResponse(
        (r) => /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST' && r.ok(),
        {timeout: 30_000}
    );
    await page.locator('[data-cy="workflow-primary-items"]').getByRole('button', {name: 'Save', exact: true}).click();
    await saved;
    await expect(page.locator('.pkpFormPage__status', {hasText: 'Saved'})).toBeVisible({timeout: 30_000});
}

/**
 * Publish the version the open workflow shows: the header's "Publish",
 * its "Schedule For Publication" window (a press's, even for a publish
 * now) and that window's "Publish", bounded by the publish call and the
 * "Unpublish" that replaces the button. Added for U69 S6 and S7 (U18's
 * and U49's shape).
 *
 * @param {import('@playwright/test').Page} page
 */
async function publishShownVersion(page) {
    await page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Publish', exact: true}).click();
    const modal = page.getByRole('dialog', {name: /Schedule For Publication/});
    await expect(modal).toBeVisible({timeout: 30_000});
    const published = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname) && r.ok(), {timeout: 30_000});
    await modal.getByRole('button', {name: 'Publish', exact: true}).click();
    await published;
    await expect(
        page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Unpublish', exact: true})
    ).toBeVisible({timeout: 30_000});
}

/**
 * The open "Metadata" page's Keywords field (its `.pkpFormField`, found by
 * the label).
 *
 * @param {import('@playwright/test').Page} page
 */
function keywordsField(page) {
    return page
        .locator('.pkpFormField')
        .filter({has: page.locator('label.pkpFormFieldLabel').filter({hasText: /^Keywords/})});
}

/**
 * On the open "Metadata" page, type `term` into the Keywords box without
 * pressing Enter, bounded by the list's own fetch (`api/v1/vocabs?…&term=`,
 * sent a quarter of a second after the typing stops, U40 fn-e) and by
 * the page applying that answer to the list (`termSuggestionsApplied`, a
 * further quarter of a second; a box emptied before that gets the answer
 * back as a list under the empty box, flake diagnosis 2026-11-27 u40s2,
 * which `clearKeywordBox()` relies on). Resolves with the list's options (a locator inside the field, the typed text
 * first) and the terms that fetch answered with. Added for U40 S2
 * (Rule 7b).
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

/**
 * One term field's box for one language, with what hangs off it: its
 * `.pkpFormField` (the help tooltip, the error under it), its suggestion
 * list's options and its chips. The box is the form's own control id,
 * `{form}-{item}-control-{locale}` (`metadata-subjects-control-en` on the
 * "Metadata" page, `forTheEditors-subjects-control-en` on the wizard's
 * "For the Editors"); each language column is a field of its own. Added
 * for U40 S13.
 *
 * @param {import('@playwright/test').Page} page
 * @param {{form?: string, item?: string, locale?: string}} [where]
 */
function termControl(page, {form = 'metadata', item = 'subjects', locale = 'en'} = {}) {
    const box = page.locator(`[id="${form}-${item}-control-${locale}"]`);
    return {
        page,
        locale,
        box,
        field: page.locator('.pkpFormField').filter({has: box}).last(),
        options: page.locator('.pkpAutosuggest__autosuggester').filter({has: box}).getByRole('option'),
        chips: page.locator('.pkpAutosuggest__inputWrapper').filter({has: box}).locator('.pkpAutosuggest__selection'),
    };
}

/**
 * Type `term` into a term box without pressing Enter, bounded by the
 * field's own lookup for that text in that language (`api/v1/vocabs?…
 * &term=…&locale=…`, a quarter of a second after the typing stops, U40
 * fn-e) and by the page applying the answer (`termSuggestionsApplied`).
 * Resolves with the names the lookup answered; the list is
 * `control.options`, the typed text first where the field takes free text.
 *
 * @param {ReturnType<typeof termControl>} control
 * @param {string} term
 * @returns {Promise<string[]>}
 */
async function typeTerm(control, term) {
    const {page, box, locale} = control;
    const fetched = page.waitForResponse(
        (r) => {
            const url = new URL(r.url());
            return (
                url.pathname.endsWith('/vocabs') &&
                url.searchParams.get('term') === term &&
                url.searchParams.get('locale') === locale
            );
        },
        {timeout: 30_000}
    );
    await box.click();
    await box.fill(term);
    const response = await fetched;
    expect(response.ok(), `the term lookup answered ${response.status()}`).toBe(true);
    const answered = (await response.json()).map((entry) => entry.name);
    await termSuggestionsApplied(page);
    return answered;
}

/**
 * Empty a term box (nothing added), resolved once its list has closed.
 *
 * @param {ReturnType<typeof termControl>} control
 */
async function clearTerm(control) {
    await control.box.fill('');
    await expect(control.options).toHaveCount(0, {timeout: 30_000});
}

/**
 * Type `term`, let its list settle, and press Enter; resolved once the box
 * has emptied (Enter takes the list's first entry: the typed text where
 * free text is allowed, the first category where it is not, nothing when
 * the list is empty). What became a chip is the caller's to read.
 *
 * @param {ReturnType<typeof termControl>} control
 * @param {string} term
 */
async function enterTerm(control, term) {
    await typeTerm(control, term);
    await control.box.press('Enter');
    await expect(control.box).toHaveValue('', {timeout: 30_000});
}

/**
 * Type `term`, let its list settle, and click the entry whose first line
 * is `heading` (a category's heading, never typed in full: U40 OMP6);
 * resolved once its chip shows.
 *
 * @param {ReturnType<typeof termControl>} control
 * @param {string} term
 * @param {string} heading
 */
async function pickTerm(control, term, heading) {
    await typeTerm(control, term);
    const escaped = heading.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    await control.options.filter({hasText: new RegExp(`^\\s*${escaped}`)}).first().click();
    await expect(removeTermButton(control, heading)).toBeVisible({timeout: 30_000});
}

/** A chip's "Remove {label}" button. */
function removeTermButton(control, label) {
    return control.field.getByRole('button', {name: `Remove ${label}`, exact: true});
}

/** Press a chip's "Remove {label}" and wait for the chip to go. */
async function removeTerm(control, label) {
    await removeTermButton(control, label).click();
    await expect(removeTermButton(control, label)).toHaveCount(0, {timeout: 30_000});
}

/**
 * Assert the box's chips, in order, by their shown labels (the "Remove …"
 * button's screen-reader text left out), polled until they match.
 *
 * @param {ReturnType<typeof termControl>} control
 * @param {string[]} labels
 */
async function expectTermChips(control, labels) {
    await expect
        .poll(
            () =>
                control.chips.evaluateAll((els) =>
                    els.map((el) => {
                        const copy = /** @type {HTMLElement} */ (el.cloneNode(true));
                        copy.querySelectorAll('button').forEach((b) => b.remove());
                        return (copy.textContent || '').replace(/\s+/g, ' ').trim();
                    })
                ),
            {timeout: 30_000}
        )
        .toEqual(labels);
}

/**
 * Hover the field's help icon and return the tooltip it opens (a locator
 * the caller asserts on; `closeTermTooltip` moves the pointer off).
 *
 * @param {ReturnType<typeof termControl>} control
 */
async function openTermTooltip(control) {
    await control.field.locator('.tooltipButton').first().hover();
    const tip = control.page.locator('.v-popper__popper--shown .v-popper__inner').last();
    await expect(tip).toBeVisible({timeout: 30_000});
    return tip;
}

/** Move the pointer off a hovered tooltip and wait for it to close. */
async function closeTermTooltip(control) {
    await control.page.mouse.move(0, 0);
    await expect(control.page.locator('.v-popper__popper--shown')).toHaveCount(0, {timeout: 30_000});
}

/**
 * On an open workflow, open the shown version's "Catalog Entry" page from
 * the side menu, type `value` (YYYY-MM-DD) into its "Date Published" box
 * and press that form's "Save", bounded by the publication's write
 * answering OK. A future date saved here is what schedules a press item
 * when "Publish" is pressed next (U49 Rule 6). Added for U22 S3 (U49's
 * `saveDatePublished` shape, kept local there).
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} value
 */
async function saveCatalogEntryDatePublished(page, value) {
    const frame = new WorkflowPage(page, null);
    const entry = await frame.revealPublicationEntry('Catalog Entry');
    await entry.click();
    await expect(page.getByRole('heading', {name: 'Publication: Catalog Entry'})).toBeVisible({timeout: 30_000});
    const field = page
        .locator('.pkpFormField')
        .filter({has: page.locator('label.pkpFormFieldLabel').filter({hasText: /^Date Published/})});
    const box = field.locator('input').first();
    await expect(box).toBeEditable({timeout: 30_000});
    await box.fill(value);
    const saved = page.waitForResponse(
        (r) => /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST',
        {timeout: 30_000}
    );
    await field.locator('xpath=ancestor::form[1]').getByRole('button', {name: 'Save', exact: true}).click();
    const response = await saved;
    expect(response.ok(), `the Catalog Entry save answered ${response.status()}`).toBe(true);
}

/**
 * On an open workflow, open the "Catalog Entry" page under the version node
 * `versionLabel`, choose `to` in its "Series" list and press the form's
 * "Save", bounded by the publication's write answering OK and the footer's
 * "Saved"; the list still reads `to` then. The list must first read `from`:
 * the page's heading is the same for every version, the list's choice is
 * what tells the version's own form has loaded. Resolves with the write's
 * response, whose address names the version saved. Added for U17 S8.
 *
 * @param {import('@playwright/test').Page} page
 * @param {string} versionLabel e.g. "Version of Record 1.1"
 * @param {{from: string, to: string}} series
 * @returns {Promise<import('@playwright/test').Response>}
 */
async function saveCatalogEntrySeries(page, versionLabel, {from, to}) {
    const frame = new WorkflowPage(page, null);
    await frame.selectVersionPage(versionLabel, 'Catalog Entry');
    const list = frame.primaryColumn().getByRole('combobox', {name: 'Series', exact: true});
    await expect(list.locator('option:checked')).toHaveText(from, {timeout: 30_000});
    await list.selectOption({label: to});
    const form = list.locator('xpath=ancestor::form[1]');
    const saved = page.waitForResponse(
        (r) => /\/submissions\/\d+\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST',
        {timeout: 30_000}
    );
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const response = await saved;
    expect(response.ok(), `the Catalog Entry save answered ${response.status()}`).toBe(true);
    await expect(form.locator('.pkpFormPage__status', {hasText: 'Saved'})).toBeVisible({timeout: 30_000});
    await expect(list.locator('option:checked')).toHaveText(to);
    return response;
}

/**
 * Publish the shown version after a future "Date Published" was saved: the
 * header's "Publish", its "Schedule For Publication" window and that
 * window's "Publish", bounded by the publish call and the "Unschedule"
 * that replaces the button (U49 Rule 6: the status turns "Scheduled").
 * Added for U22 S3.
 *
 * @param {import('@playwright/test').Page} page
 */
async function scheduleShownVersion(page) {
    const controls = page.locator('[data-cy="workflow-controls-right"]');
    await controls.getByRole('button', {name: 'Publish', exact: true}).click();
    const modal = page.getByRole('dialog', {name: /Schedule For Publication/});
    await expect(modal).toBeVisible({timeout: 30_000});
    const published = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname), {timeout: 30_000});
    await modal.getByRole('button', {name: 'Publish', exact: true}).click();
    const response = await published;
    expect(response.ok(), `the publish call answered ${response.status()}`).toBe(true);
    await expect(controls.getByRole('button', {name: 'Unschedule', exact: true})).toBeVisible({timeout: 30_000});
}

module.exports = {
    UNPUBLISH_QUESTION, unpublishFromWorkflow, saveLicenseFields, createNewVersion, retitleVersion,
    publishShownVersion, saveCatalogEntryDatePublished, saveCatalogEntrySeries, scheduleShownVersion, keywordsField,
    typeKeywordForSuggestions, clearKeywordBox, termControl, typeTerm, clearTerm, enterTerm,
    pickTerm, removeTermButton, removeTerm, expectTermChips, openTermTooltip, closeTermTooltip,
};
