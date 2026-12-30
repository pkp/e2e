// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/pages/PublicationPages.js
 *
 * OMP page objects of the Publication metadata feature
 * (spec: lines/stable-3_5_0/docs/specs/U40-publication-metadata.md).
 *
 * - `PublicationScreen`: a press's publishing screen (`PublishScreen`, U49's)
 *   with the three publication forms and the language panel the apps share
 *   (`PublicationMetadataPages.js`), and what this feature reads around them:
 *   the two banners of a published version, the pages with or without the
 *   language readout, the Activity Log's lines counted.
 * - `BookPage`: the book's public page and a chapter's, as far as the
 *   copyright line, the "License" block and the data availability statement
 *   go. A press prints the copyright line apart from the block (OMP1).
 * - `termControl()` and the helpers after it: a term field of any form (the
 *   "Metadata" page's Subjects, the wizard's "For the Editors" Subjects), its
 *   list read after its own lookup, an entry entered or picked, a chip
 *   removed, the chips read, the help tooltip hovered (the press's Thema
 *   subject categories, whose chip does not read as what was typed).
 * - `publishShownVersion()`, `saveCatalogEntryDatePublished()` and
 *   `scheduleShownVersion()`: for the kept check scripts of U22 and U28.
 */
const {expect} = require('@playwright/test');
const {withPublicationForms} = require('../../../../shared/playwright/pages/PublicationMetadataPages.js');
const {termSuggestionsApplied} = require('../../../../shared/playwright/support/term-suggestions.js');
const {WorkflowPage} = require('../../../../shared/playwright/pages/WorkflowPage.js');
const {PublishScreen, ReaderBook} = require('./PublishSchedulePages.js');

/** The banner over a published version: the editor's (Rule 8) and the Author's (Rule 9). */
const PUBLISHED_WARNING =
    'Warning: This version has been published. Editing it may impact the published content.';
const PUBLISHED_LOCK = 'This version has been published and can not be edited.';

class PublicationScreen extends withPublicationForms(PublishScreen) {
    /** The editor's banner on a published version's page. */
    publishedWarning() {
        return this.dialog().getByText(PUBLISHED_WARNING, {exact: true});
    }

    /**
     * "Title", "Subtitle" or "Abstract" holds exactly this, read again when
     * the form was replaced under the read: an unpublish draws it anew, and
     * between the old editor and the new one there is none to ask.
     */
    async expectHolds(field, content, locale = 'en') {
        await expect(() => super.expectHolds(field, content, locale)).toPass({timeout: 30_000});
    }

    /** The Author's banner on a published version's page. */
    publishedLock() {
        return this.dialog().getByText(PUBLISHED_LOCK, {exact: true});
    }

    /** Open every page of the Publication group in turn and run `read` on it, given the page's label. */
    async onEveryPublicationPage(read) {
        const labels = await this.publicationPages();
        expect(labels, 'the Publication pages').toEqual(expect.arrayContaining(['Title & Abstract', 'Metadata']));
        for (const label of labels) {
            await this.selectPage(label);
            await this.expectVersionLoaded();
            await read(label);
        }
        return labels;
    }

    /** No Publication page shows the language readout or "Change"; its heading and version are the control. */
    async expectNoLanguageOnPublicationPages() {
        await this.onEveryPublicationPage(async (label) => {
            await expect(this.languageReadout(), `the readout on "${label}"`).toHaveCount(0);
            await expect(this.dialog().getByRole('button', {name: 'Change', exact: true}), `"Change" on "${label}"`).toHaveCount(0);
        });
    }

    /** Every Publication page shows the readout with "Change" (Rule 13a). */
    async expectLanguageOnPublicationPages(language) {
        await this.onEveryPublicationPage(() => this.expectLanguage(language, {change: true}));
    }

    /** Every stage screen shows the readout without "Change" (Rule 13a). */
    async expectLanguageOnStages(language) {
        const labels = await this.stageLabels();
        expect(labels, 'the stage entries').toEqual(expect.arrayContaining(['Submission', 'Production']));
        for (const label of labels) {
            await this.selectStage(label);
            await this.expectLanguage(language, {change: false});
        }
    }

    /**
     * Open the submission afresh and its Activity Log, and count the lines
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
}

class BookPage extends ReaderBook {
    /** Open the book's page (or a version's, or a chapter's) and see its title. */
    async open(submissionId, title, {version = null, chapter = null} = {}) {
        const tail = chapter === null ? '' : `/chapter/${chapter}`;
        await this.expectLive(`${this.url(submissionId, version)}${tail}`, title);
    }

    abstract() {
        return this.page.locator('.item.abstract');
    }

    /** "Copyright (c) {year} {holder}", its own line on a press (OMP1). */
    copyrightLine() {
        return this.page.locator('.item.copyright');
    }

    /** The "License" block. */
    license() {
        return this.page.locator('.item.license');
    }

    /** The Creative Commons badge in the block. */
    badge() {
        return this.license().locator('img');
    }

    /** The block's link to an address that is no known Creative Commons license. */
    licenseLink() {
        return this.license().getByRole('link', {name: 'License', exact: true});
    }

    /** The "Data Availability Statement" block. */
    statement() {
        return this.page.locator('.item.dataAvailability');
    }

    /** The heading "Data Availability Statement", wherever it stands. */
    statementHeading() {
        return this.page.getByRole('heading', {name: 'Data Availability Statement', exact: true});
    }

    /** The addresses and lines the page gives search engines as "DC.Rights". */
    async rightsForSearchEngines() {
        return this.page
            .locator('meta[name="DC.Rights"]')
            .evaluateAll((tags) => tags.map((tag) => tag.getAttribute('content')));
    }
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
    PUBLISHED_WARNING, PUBLISHED_LOCK, PublicationScreen, BookPage, termControl, typeTerm, clearTerm, enterTerm,
    pickTerm, removeTermButton, removeTerm, expectTermChips, openTermTooltip, closeTermTooltip,
    publishShownVersion, saveCatalogEntryDatePublished, scheduleShownVersion,
};
