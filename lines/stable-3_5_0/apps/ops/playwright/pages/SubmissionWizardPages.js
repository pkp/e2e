// @ts-check
/**
 * @file lines/stable-3_5_0/apps/ops/playwright/pages/SubmissionWizardPages.js
 *
 * App-local helpers for the OPS submission wizard suite (U21) of
 * stable-3_5_0: the start form, the wizard's steps, its closing screens,
 * and the "DOIs" page's rows (S19). Screen shapes from
 * lib/pkp/templates/submission/{start,wizard,complete,saved,cancelled}.tpl
 * + ui-library SubmissionWizardPage[OPS].vue, confirmed by the U21 claim
 * check of 2026-12-23 (`.reports/U21-stable-3_5_0/screen-notes.md`) and this
 * suite's runs. The wizard opens on "Details". The steps rail renders
 * started steps as buttons (.pkpSteps__step__label, --current on the open
 * one) and unreached steps as plain spans; the footer's primary button reads
 * "Continue" until the last step, where it reads "Submit".
 *
 * What a preprint server has of its own (register OPS1): the Upload Files
 * step manages the preprint's galleys through the legacy "Files" grid, where
 * "Add File" asks for a Galley Label, then the legacy upload wizard demands a
 * Preprint Component before accepting the file; the fourth step is "For
 * Readers"; the submit-confirmation dialog branches on whether the user may
 * post.
 */
const path = require('path');
const {expect} = require('../support/fixtures.js');
const {waitForEditorReady, editorIdOf} = require('../../../../shared/playwright/support/richtext.js');
const {waitForJQueryIdle, legacyTabLoaded} = require('../support/legacy.js');

/** Default upload fixture (app-local). */
const FIXTURE_PDF = path.join(__dirname, '..', 'fixtures', 'files', 'preprint.pdf');

/** The preprint server wizard's step rail labels, in order. */
const STEPS = {
    details: 'Details',
    files: 'Upload Files',
    contributors: 'Contributors',
    readers: 'For Readers',
    reviewerSuggestions: 'Reviewer Suggestions', // never renders on OPS (OPS1)
    review: 'Review',
};

/** The submit-confirmation dialog's two OPS variants (Rule 14 / OPS1). */
const SUBMIT_DIALOGS = {
    moderated: /a moderator will review the preprint before posting it online/,
    canPost: /you will be able to review your submission and post it online/,
};

function startUrl(contextPath, {localePrefix = ''} = {}) {
    return `/index.php/${contextPath}${localePrefix}/submission`;
}

function wizardUrl(contextPath, submissionId, {localePrefix = ''} = {}) {
    return `/index.php/${contextPath}${localePrefix}/submission?id=${submissionId}`;
}

/** The wizard footer button row. */
function footer(page) {
    return page.locator('.submissionWizard__footer');
}

/** The "Submitting to the {section} section… Change" configuration line. */
function submittingToLine(page) {
    return page.locator('#submission-configuration');
}

/** A step's rail entry (started steps are buttons; unreached ones spans). */
function railEntry(page, label) {
    return page
        .locator('.pkpSteps__buttons .pkpSteps__step__label')
        .filter({hasText: label});
}

/**
 * A reached step's rail BUTTON (Rule 8: completed and current steps reopen
 * from the rail; an unreached step renders as a plain span, so this
 * locator counts 0 for it while `railEntry` still finds its label).
 */
function railButton(page, label) {
    return page
        .locator('.pkpSteps__buttons button.pkpSteps__step__label')
        .filter({hasText: label});
}

/** A rail entry not yet reached: a plain span, nothing to click (Rule 8). */
function railUnreached(page, label) {
    return page
        .locator('.pkpSteps__buttons span.pkpSteps__step__label')
        .filter({hasText: label});
}

/** The footer's "Back" button (absent on the first step, Rule 8). */
function backButton(page) {
    return footer(page).getByRole('button', {name: 'Back', exact: true});
}

/** Step back one step with the footer's "Back" and wait for arrival. */
async function backTo(page, label) {
    await backButton(page).click();
    await expectStep(page, label);
}

/**
 * Reopen a reached step from the rail. A click swallowed by a footer
 * re-render is retried when the rail has not moved.
 */
async function gotoStep(page, label) {
    try {
        for (let attempt = 0; ; attempt++) {
            await railButton(page, label).click();
            try {
                await expect(currentRailStep(page)).toContainText(label, {timeout: 5_000});
                return;
            } catch (error) {
                if (attempt >= 2) {
                    throw error;
                }
            }
        }
    } catch (error) {
        // A step not reached yet has a plain span for a pill: name what reaches it.
        if (await railUnreached(page, label).count().catch(() => 0)) {
            throw new Error(`gotoStep("${label}"): the step is not reached yet, so its rail pill is no button; reach it with continueTo()`, {cause: error});
        }
        throw error;
    }
}

/** The rail's current-step button. */
function currentRailStep(page) {
    return page.locator('.pkpSteps__step__label--current');
}

/** The app header around the wizard (the server's design; a bare 404 has none). */
function appBanner(page) {
    return page.getByRole('banner');
}

/** The "404 Not Found" heading of the bare page a deleted draft's address answers (Rule 16). */
function notFoundHeading(page) {
    return page.getByRole('heading', {name: '404 Not Found'});
}

/**
 * The start form's option-group legend ("Section", "Submission Language"):
 * a group is on the form only when the server leaves a choice (Rule 4).
 */
function startFormLegend(page, text) {
    return page
        .locator('legend.pkpFormField--options__legend')
        .filter({hasText: new RegExp(`^\\s*${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`)});
}

/**
 * A section's policy on the start form: an HTML field labelled with the
 * section's title, shown only while that section's radio is checked.
 */
function sectionPolicy(page, text) {
    return page.locator('.pkpFormField--html').filter({hasText: text});
}

/** Assert the rail's current step by its visible label. */
async function expectStep(page, label) {
    await expect(currentRailStep(page)).toContainText(label, {timeout: 20_000});
}

/** The line above the step rail: "{number} / {first family name} / {title}" (Rule 7). */
function submissionLine(page) {
    return page.locator('.submissionWizard__submissionDetails');
}

/** The "Section Closed" page shown instead of the wizard (Rule 17). */
function sectionClosedHeading(page) {
    return page.getByRole('heading', {name: 'Section Closed'});
}

/** The open step's level-2 headings, top to bottom (Rule 7a; a closed step is hidden from roles). */
function stepHeadings(page) {
    return page.locator('main').getByRole('heading', {level: 2});
}

/** Wait for the wizard screen itself (heading + rail). */
async function expectWizardOpen(page) {
    await expect(
        page.getByRole('heading', {name: /Make a Submission/}).first()
    ).toBeVisible({timeout: 20_000});
    await expect(page.locator('.pkpSteps__buttons')).toBeVisible();
}

/**
 * Fill the start form's one-line rich-text Title (TinyMCE renders an iframe;
 * the start screen has exactly one).
 */
async function fillStartTitle(page, title) {
    const iframe = page.locator('iframe.tox-edit-area__iframe').first();
    // Typed before its editor is initialized, the title is wiped and never
    // reaches the form (shared/playwright/support/richtext.js).
    await waitForEditorReady(page, await editorIdOf(iframe));
    const body = iframe.contentFrame().locator('body');
    await body.click();
    await body.fill(title);
    await expect(body).toContainText(title);
}

/**
 * Fill the "Make a Submission" start form without sending it: the Title,
 * a submission language, section and "Submit As" role when a label is given
 * (each list renders only when the server leaves a choice — Rules 4, 4a),
 * and whatever confirmation boxes the form offers ticked.
 */
async function fillStartForm(page, {title, section = null, language = null, submitAs = null}) {
    await expect(
        page.getByRole('heading', {name: /Make a Submission/}).first()
    ).toBeVisible({timeout: 20_000});
    await fillStartTitle(page, title);
    if (language) {
        await page.getByRole('radio', {name: language, exact: true}).check();
    }
    if (section) {
        await page.getByRole('radio', {name: section, exact: true}).check();
    }
    if (submitAs) {
        await submitAsGroup(page).getByRole('radio', {name: submitAs, exact: true}).check();
    }
    const requirements = page.getByRole('checkbox', {
        name: /meets all of these requirements/,
    });
    if (await requirements.count()) {
        await requirements.check();
    }
    const privacy = page.getByRole('checkbox', {
        name: /agree to have my data collected/,
    });
    if (await privacy.count()) {
        await privacy.check();
    }
}

/** The start form's "Submit As" group (offered with two submitting roles, Rule 4a). */
function submitAsGroup(page) {
    return page.getByRole('group', {name: /^Submit As/});
}

/**
 * Complete the "Make a Submission" start form (`fillStartForm`) and press
 * "Begin Submission". Resolves once the wizard has opened on its first step.
 */
async function beginSubmission(page, {title, section = null, language = null, submitAs = null}) {
    await fillStartForm(page, {title, section, language, submitAs});
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 30_000});
    await expectWizardOpen(page);
    await expectStep(page, STEPS.details);
}

/**
 * The start form's Title box (its one-line rich-text editor), returned once
 * the editor is initialized, so a read of an emptied box after a reload is
 * not taken before the editor could have restored anything.
 */
async function startTitleBody(page) {
    const iframe = page.locator('iframe.tox-edit-area__iframe').first();
    await waitForEditorReady(page, await editorIdOf(iframe));
    return iframe.contentFrame().locator('body');
}

/**
 * The start form's confirmation boxes (Submission Checklist, Privacy
 * Consent); each is offered only when the server's setup has it.
 */
function startFormConfirmations(page) {
    return page.getByRole('checkbox', {name: /meets all of these requirements|agree to have my data collected/});
}

/**
 * Press "Begin Submission" when the press is expected to be refused (Rule
 * 5a): no navigation follows, so the press resolves on the start form's
 * `POST submissions` answer, which it returns.
 */
async function pressBeginSubmission(page) {
    const answered = page.waitForResponse(
        (r) => /\/api\/v1\/submissions(\?|$)/.test(r.url()) && r.request().method() === 'POST',
        {timeout: 30_000}
    );
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    return answered;
}

/** A page notice at the top right (`.app__notifications`), by its text; it shows for a few seconds. */
function pageNotice(page, text) {
    return page.locator('.app__notifications .pkpNotification').filter({hasText: text});
}

/** Every field error the start form shows ("This field is required.", a section's refusal). */
function startFormFieldErrors(page) {
    return page.locator('form .pkpFieldError');
}

/** The start form's Title field: its label, editor and error. */
function startTitleField(page) {
    return page.locator('.pkpFormField').filter({has: page.locator('#startSubmission-title-control_ifr')});
}

/** A start-form option group ("Section") with its field error under the options. */
function startFormFieldError(page, legend) {
    return page
        .locator('fieldset.pkpFormField--options')
        .filter({has: startFormLegend(page, legend)})
        .locator('.pkpFieldError');
}

/**
 * The form's foot error summary ("Please correct one error."), with its
 * "Go to {field}: {message}" buttons (`formErrorGoTo`).
 */
function formErrors(page) {
    return page.locator('.pkpFormErrors');
}

/** The foot summary's "Go to {field}: …" button for one field. */
function formErrorGoTo(page, fieldLabel) {
    return formErrors(page).getByRole('button', {name: new RegExp(`^Go to ${fieldLabel}: `)});
}

/**
 * The "Categories" picker of "For Readers": up to ten categories are tick
 * boxes (Rule 7). Offered while the server lets authors pick categories and
 * has one.
 */
function categoriesField(page) {
    return page.getByRole('group', {name: /^\s*Categories/});
}

/**
 * Press a footer button until its outcome shows (ci-triage flake watch,
 * "a wizard press swallowed the instant a step becomes current"): the
 * press issued right as a step mounts occasionally fires nothing, so the
 * outcome gets a short window and the button is pressed again while it is
 * still offered, at most three presses.
 */
async function pressUntil(button, outcome) {
    for (let attempt = 0; attempt < 3; attempt++) {
        await button.click();
        try {
            await outcome(8_000);
            return;
        } catch (e) {
            if (attempt === 2 || !(await button.isVisible().catch(() => false))) {
                break;
            }
        }
    }
    await outcome(30_000);
}

/**
 * Advance one step with the footer's "Continue" and wait for arrival. The
 * footer re-renders when an autosave starts, which can swallow a click
 * (patterns.md, wizard steps rail) — so the press is retried while the
 * rail has not moved (`pressUntil`).
 */
async function continueTo(page, label) {
    await pressUntil(
        footer(page).getByRole('button', {name: 'Continue', exact: true}),
        (timeout) => expect(currentRailStep(page)).toContainText(label, {timeout})
    );
}

/**
 * Press the footer's last button (the primary one, "Continue" in the
 * interface's language) until the address's "#…" part names the step
 * (`files`, `contributors`, `editors`, `review`): the way through a wizard
 * read in another language.
 */
async function primaryTo(page, stepId) {
    await pressUntil(footer(page).getByRole('button').last(), (timeout) =>
        expect(page).toHaveURL(new RegExp(`#${stepId}$`), {timeout})
    );
}

/** The footer's autosave status ("Saving", "Last saved {when}"; Rule 9). */
function lastSavedStatus(page) {
    return page.locator('.submissionWizard__lastSaved');
}

/**
 * A pending wait for the footer's "Saving" flash, watched frame by frame in
 * the page: it lasts only as long as the save's request. Arm it before the
 * save is due.
 */
function savingFlash(page, timeout = 100_000) {
    return page.waitForFunction(
        () => /Saving/.test(document.querySelector('.submissionWizard__lastSaved')?.textContent || ''),
        null,
        {polling: 'raf', timeout}
    );
}

/**
 * Add a galley on the Upload Files step (OPS1): "Add File" asks for the
 * Galley Label; saving it auto-opens the legacy upload wizard, which demands
 * the file's Preprint Component before accepting the upload.
 */
async function addGalleyFile(page, {label = 'PDF', genre = 'Preprint Text', file = FIXTURE_PDF} = {}) {
    const labelDialog = page
        .getByRole('dialog')
        .filter({has: page.locator('#preprintGalleyForm')});
    // The grid's jQuery handlers (re)bind after refreshes — retry a click
    // that lands before binding and is silently lost.
    await waitForJQueryIdle(page);
    for (let attempt = 0; ; attempt++) {
        await page.getByRole('link', {name: 'Add File', exact: true}).click();
        try {
            await expect(labelDialog.first()).toBeVisible({timeout: 5_000});
            break;
        } catch (error) {
            if (attempt >= 2) {
                throw error;
            }
        }
    }
    // fbv ids are runtime-suffixed — select by name (patterns.md locator pitfall "fbvElement ids are runtime-suffixed").
    await labelDialog.locator('input[name="label"]').fill(label);
    await labelDialog.getByRole('button', {name: 'Save', exact: true}).click();

    const upload = page
        .getByRole('dialog')
        .filter({has: page.locator('div[id^="fileUploadWizard"]')});
    const genreSelect = upload.locator('select[name="genreId"]').first();
    await expect(genreSelect).toBeVisible({timeout: 30_000});
    await genreSelect.selectOption({label: genre});
    await upload.locator('input[type="file"]').setInputFiles(file);
    const continueButton = upload.getByRole('button', {name: 'Continue', exact: true});
    await expect(continueButton).toBeEnabled({timeout: 30_000});
    await continueButton.click();
    // Each step's panel arrives by AJAX after its tab is selected and pushes
    // the footer button down; a press before that is lost (legacyTabLoaded).
    await legacyTabLoaded(upload, '2. Review Details');
    await upload.getByRole('button', {name: 'Continue', exact: true}).click();
    await legacyTabLoaded(upload, '3. Confirm');
    await upload.getByRole('button', {name: 'Complete', exact: true}).click();
    await expect(upload).toHaveCount(0, {timeout: 30_000});
    await waitForJQueryIdle(page);
    // The step's "Files" grid lists the new galley by its label.
    await expect(
        page.locator('.submissionWizard').getByRole('link', {name: label}).first()
    ).toBeVisible({timeout: 20_000});
}

/**
 * The Upload Files step's legacy "Files" grid of galleys (OPS1): the grid
 * that carries "Add File" (and, from two galleys on, "Order").
 */
function galleyGrid(page) {
    return page
        .locator('.pkp_controllers_grid')
        .filter({has: page.getByRole('link', {name: 'Add File', exact: true})});
}

/** The galley grid's rows, in screen order. */
function galleyRows(page) {
    return galleyGrid(page).locator('tr.gridRow');
}

/** A galley grid row by its label. */
function galleyRow(page, label) {
    return galleyRows(page).filter({has: page.getByRole('link', {name: label, exact: true})});
}

/** The grid's "Order", "Done" and "Cancel ordering" links (Rule 7). */
function galleyOrderLink(page) {
    return galleyGrid(page).getByRole('link', {name: 'Order', exact: true});
}

function galleyOrderDoneLink(page) {
    return galleyGrid(page).getByRole('link', {name: 'Done', exact: true});
}

function galleyCancelOrderingLink(page) {
    return galleyGrid(page).getByRole('link', {name: 'Cancel ordering', exact: true});
}

/** The rows' drag handles, shown only while ordering. */
function galleyDragHandles(page) {
    return galleyRows(page).locator('.pkp_linkaction_moveItem:visible');
}

/** Press "Order": the mode's "Done" and "Cancel ordering" show. */
async function startGalleyOrdering(page) {
    await waitForJQueryIdle(page);
    await galleyOrderLink(page).click();
    await expect(galleyOrderDoneLink(page)).toBeVisible({timeout: 20_000});
}

/**
 * Drag the galley row `from` onto the top of the row `to` with the mouse
 * (jQuery UI sortable needs a real press, a few steps of move and a
 * release; `dragTo` is too quick for it — SectionsPages.drag), then wait
 * until `from` stands first of the two.
 */
async function dragGalley(page, from, to) {
    const source = galleyRow(page, from);
    const target = galleyRow(page, to);
    await expect(source).toHaveClass(/\bordering\b/, {timeout: 20_000});
    const sb = await source.boundingBox();
    const tb = await target.boundingBox();
    if (!sb || !tb) {
        throw new Error(`dragGalley: no box for "${from}" or "${to}"`);
    }
    await page.mouse.move(sb.x + 40, sb.y + sb.height / 2);
    await page.mouse.down();
    await page.mouse.move(sb.x + 40, sb.y + sb.height / 2 - 5, {steps: 5});
    await page.mouse.move(tb.x + 40, tb.y + 3, {steps: 20});
    await page.mouse.move(tb.x + 40, tb.y + 2, {steps: 2});
    await page.mouse.up();
    await expect(galleyRows(page).first()).toContainText(from);
}

/** "Done": waits for the order's save (`save-sequence`) and the grid's redraw. */
async function finishGalleyOrdering(page) {
    const saved = page.waitForResponse(
        (r) => r.request().method() === 'POST' && /save-sequence/.test(r.url()),
        {timeout: 30_000}
    );
    await galleyOrderDoneLink(page).click();
    const response = await saved;
    await expect(galleyOrderDoneLink(page)).toBeHidden({timeout: 20_000});
    await waitForJQueryIdle(page);
    return response;
}

/** "Cancel ordering": the mode ends and the grid redraws in its stored order. */
async function cancelGalleyOrdering(page) {
    await galleyCancelOrderingLink(page).click();
    await expect(galleyCancelOrderingLink(page)).toBeHidden({timeout: 20_000});
    await waitForJQueryIdle(page);
}

/** Answer the For Readers step's required "Relation status" question. */
async function setRelationStatus(
    page,
    label = 'This preprint has not been published elsewhere.'
) {
    await page.getByRole('radio', {name: label}).check();
}

/** The "Relation status" answer by its stored value, for a wizard in another language (`1`: not published elsewhere). */
async function setRelationStatusByValue(page, value) {
    await page.locator(`input[type="radio"][name="relationStatus"][value="${value}"]`).check();
}

/** The "Checking your submission" overlay of Review while the check runs (Rule 12). */
function checkingOverlay(page) {
    return page.locator('.submissionWizard__loadingReview');
}

/** The submission check of Review, and not the submit itself: the `_validateOnly` request to `…/submit`. */
function isSubmissionCheck(request) {
    return (
        /\/submissions\/\d+\/submit(\?|$)/.test(request.url()) &&
        request.method() === 'POST' &&
        (request.postData() || '').includes('_validateOnly')
    );
}

/**
 * Hold the submission check of the open draft until `release()`; the submit
 * itself, sent to the same address without the check's mark, passes. Arm it
 * before the press that opens Review. `asked` settles once the check's
 * request has been sent and is held.
 */
async function holdSubmissionCheck(page) {
    let release = () => {};
    const released = new Promise((resolve) => {
        release = () => resolve(undefined);
    });
    let markAsked = () => {};
    const asked = new Promise((resolve) => {
        markAsked = () => resolve(undefined);
    });
    await page.route(
        (url) => /\/submissions\/\d+\/submit$/.test(url.pathname),
        async (route) => {
            if (isSubmissionCheck(route.request())) {
                markAsked();
                await released;
            }
            await route.continue();
        }
    );
    return {asked, release};
}

/**
 * Open the Review step (via Continue or the rail) and wait for the
 * submission check to answer — the check runs every time Review opens.
 */
async function openReview(page, {viaRail = false} = {}) {
    const validated = page.waitForResponse(
        (r) => isSubmissionCheck(r.request()) && r.status() < 500
    );
    const target = viaRail
        ? railEntry(page, STEPS.review)
        : footer(page).getByRole('button', {name: 'Continue', exact: true});
    await pressUntil(target, (timeout) =>
        expect(currentRailStep(page)).toContainText(STEPS.review, {timeout})
    );
    await validated;
    await expect(checkingOverlay(page)).toHaveCount(0, {timeout: 20_000});
}

/** The Review step's problems banner. */
function problemsBanner(page) {
    return page.locator('.submissionWizard__review_errors');
}

/** A Review-step summary panel by its heading ("Files", "Details", …). */
function reviewPanel(page, heading) {
    return page
        .locator('.submissionWizard__reviewPanel')
        .filter({has: page.getByRole('heading', {name: heading, exact: true})});
}

/** Press a Review panel's "Edit"; the wizard goes back to that panel's step. */
async function editFromReviewPanel(page, heading) {
    await reviewPanel(page, heading).getByRole('button', {name: 'Edit', exact: true}).click();
}

/** Press "Submit" on Review and return its question, open (Rule 14). */
async function pressSubmit(page) {
    const dialog = page.getByRole('dialog').filter({hasText: 'Are you sure you want to submit'});
    await pressUntil(submitButton(page), (timeout) => expect(dialog).toBeVisible({timeout}));
    return dialog;
}

/** The "Submission complete" screen's heading (Rule 15). */
function completeHeading(page) {
    return page.getByRole('heading', {name: 'Submission complete'});
}

/**
 * On the Review step, press Submit, assert the confirmation dialog carries
 * the expected OPS variant message (SUBMIT_DIALOGS), confirm, and wait for
 * the "Submission complete" screen.
 */
async function confirmSubmit(page, {message = SUBMIT_DIALOGS.moderated} = {}) {
    await expect(submitButton(page)).toBeEnabled({timeout: 20_000});
    const dialog = await pressSubmit(page);
    await expect(dialog).toContainText(message);
    await dialog.getByRole('button', {name: 'Submit', exact: true}).click();
    await expect(completeHeading(page)).toBeVisible({timeout: 30_000});
}

/**
 * Press "Continue" from "Details" to a checked Review. `galley` uploads the
 * required file on "Upload Files" (a draft seeded with `galleys[]` needs
 * none); `onContributors` and `onReaders` run on their step before
 * "Continue"; the required "Relation status" is answered unless `relation`
 * is false.
 */
async function walkToReview(page, {galley = false, relation = true, onContributors = null, onReaders = null} = {}) {
    await expectStep(page, STEPS.details);
    await continueTo(page, STEPS.files);
    if (galley) {
        await addGalleyFile(page);
    }
    await continueTo(page, STEPS.contributors);
    if (onContributors) {
        await onContributors();
    }
    await continueTo(page, STEPS.readers);
    if (onReaders) {
        await onReaders();
    }
    if (relation) {
        await setRelationStatus(page);
    }
    await openReview(page);
}

/** Walk a complete draft from "Details" to "Submission complete" (`walkToReview`'s options). */
async function completeAndSubmitDraft(page, {message = SUBMIT_DIALOGS.moderated, ...walk} = {}) {
    await walkToReview(page, walk);
    await expect(problemsBanner(page)).toHaveCount(0);
    await confirmSubmit(page, {message});
}

/** Press "Save for Later" (footer) and wait for the Saved for Later screen. */
async function saveForLater(page) {
    await footer(page)
        .getByRole('button', {name: 'Save for Later', exact: true})
        .last()
        .click();
    await expect(
        page.getByRole('heading', {name: 'Saved for Later'})
    ).toBeVisible({timeout: 30_000});
}

/**
 * Continue from the open step to the named step and save there with "Save
 * for Later" (U22 fn-s2: the wizard resumes only at a SAVED step, and the
 * scenario API has no saved-step key). Resolves on the Saved for Later
 * screen.
 */
async function saveForLaterAt(page, label) {
    await continueTo(page, label);
    await saveForLater(page);
}

/** The Saved for Later screen's link back into the wizard, by its whole label (Rule 10). */
function resumeLink(page, label) {
    return page.getByRole('link', {name: label, exact: true});
}

/** Open the "Change Submission Settings" panel from the header line. */
async function openChangeSettings(page) {
    await submittingToLine(page).getByRole('button', {name: 'Change'}).click();
    const modal = page.locator('[data-cy="active-modal"]').last();
    await expect(
        modal.getByText('Change Submission Settings').first()
    ).toBeVisible({timeout: 10_000});
    return modal;
}

/** The footer's primary "Submit" button (Review step). */
function submitButton(page) {
    return footer(page).getByRole('button', {name: 'Submit', exact: true});
}

/**
 * The Review step's closing "Confirmation" section heading — present only
 * when the server has a copyright notice (Rule 12).
 */
function confirmationHeading(page) {
    return page.getByRole('heading', {name: 'Confirmation', exact: true});
}

/** The Confirmation section's copyright box (Rule 14). */
function copyrightCheckbox(page) {
    return page.getByRole('checkbox', {name: /agree to the copyright statement/});
}

/**
 * Wizard form control ids (TinyMCE renders `{id}_ifr`). The For Readers
 * step's "Comments for the Moderator" box is not multilingual, so it
 * carries no locale suffix (probe `.reports/U21/tops/readers-iframes-ops.json`).
 */
const CONTROLS = {
    title: 'titleAbstract-title-control-en',
    abstract: 'titleAbstract-abstract-control-en',
    keywords: 'titleAbstract-keywords-control-en',
    moderatorNote: 'commentsForTheEditors-commentsForTheEditors-control',
};

/**
 * Fill a wizard TinyMCE box by its control id (replaces its content), once
 * its editor is initialized: every step's editors start with the page, and
 * one typed into before its content stylesheets arrive puts the old value
 * back and never tells the form, so no autosave or save carries the text
 * (U21 S3, shared/playwright/support/richtext.js).
 */
async function fillRichText(page, controlId, text) {
    await waitForEditorReady(page, controlId);
    const body = page.frameLocator(`#${controlId}_ifr`).locator('body');
    await body.click();
    await body.fill(text);
    await expect(body).toContainText(text);
}

/**
 * The "Word Count: {n}/{limit}" line under a wizard TinyMCE box, by its
 * control id; shown where the section sets a word limit. Read it only
 * after typing: before that it can stand at 0 (U21 A42).
 */
function wordCount(page, controlId) {
    return page
        .locator('.pkpFormField')
        .filter({has: page.locator(`#${controlId}_ifr`)})
        .locator('.pkpFormField--richTextarea__wordLimit');
}

/** The warning mark (an icon with no name) beside a word count over its limit. */
function wordCountMark(page, controlId) {
    return wordCount(page, controlId).locator('svg');
}

/** The rendered text of a wizard TinyMCE box. */
function richTextBody(page, controlId) {
    return page.frameLocator(`#${controlId}_ifr`).locator('body');
}

/** A Details / For Readers form field by its label. */
function wizardField(page, labelRe) {
    return page
        .locator('.pkpFormField')
        .filter({has: page.locator('label.pkpFormFieldLabel').filter({hasText: labelRe})});
}

/**
 * A wizard form field's label element: a required field's label carries
 * the "* Required" mark ("Title * Required"), an optional one does not.
 */
function wizardFieldLabel(page, labelRe) {
    return wizardField(page, labelRe).locator('label.pkpFormFieldLabel');
}

/**
 * The Details step's "References" box (a plain textarea, shown when the
 * server asks for references: the fresh context's `request`).
 */
function referencesBox(page) {
    return page.locator('textarea[name="citationsRaw"]');
}

/** The wizard's "Error" dialog (a refused save, Rule 9c). */
function errorDialog(page) {
    return page.getByRole('dialog').filter({hasText: 'An unexpected error has occurred'});
}

/** A Review-step panel's item by its field label ("Abstract", "Keywords"…). */
function reviewItem(panel, label) {
    return panel.locator('.submissionWizard__reviewPanel__item').filter({hasText: label});
}

/** Add a keyword chip on the Details step (Enter commits the term). */
async function addKeyword(page, term) {
    const input = page.locator(`#${CONTROLS.keywords}`);
    await input.click();
    await input.fill(term);
    await input.press('Enter');
    await expect(page.getByRole('button', {name: `Remove ${term}`})).toBeVisible();
}

/** The Contributors step's list rows. */
function contributorRows(page) {
    return page.locator('.listPanel--contributor li.listPanel__item');
}

/**
 * On the Contributors step, add a contributor (the panel's own mechanics
 * belong to Contributors & affiliations). A preprint server has one author
 * role, so the window offers no role choice. Waits for the save and the row.
 */
async function addContributor(page, {givenName, familyName = 'Coauthor', email, country = 'Iceland'}) {
    await page.getByRole('button', {name: 'Add Contributor', exact: true}).click();
    const modal = page.locator('[data-cy="active-modal"]').last();
    // Required fields' accessible names carry the "* Required" suffix.
    await modal.getByRole('textbox', {name: /^Given Name/}).first().fill(givenName);
    await modal.getByRole('textbox', {name: /^Family Name/}).first().fill(familyName);
    await modal.getByRole('textbox', {name: /^Email/}).fill(email);
    await modal.getByRole('combobox', {name: /^Country/}).selectOption({label: country});
    const saved = page.waitForResponse(
        (r) => r.url().includes('/contributors') && r.request().method() === 'POST' && r.ok()
    );
    await modal.getByRole('button', {name: 'Save', exact: true}).click();
    await saved;
    await expect(contributorRows(page).filter({hasText: `${givenName} ${familyName}`})).toBeVisible({timeout: 20_000});
}

/** A Contributors-step list item by the contributor's full name. */
function contributorItem(page, name) {
    return contributorRows(page).filter({hasText: name});
}

/**
 * The contributor "Edit" side panel of the Contributors step, anchored on
 * the form's own given-name box (the wrapper reports `visibility: hidden`,
 * patterns.md locator pitfall 5). Its boxes are the contributor form's
 * (`ContributorForm.php`, U41): `givenName-en`, `familyName-en`,
 * `preferredPublicName-en`, `email`, `url` as `input[name]`, the country a
 * native `select[name="country"]`, the bio a TinyMCE editor
 * `#contributor-biography-control-{locale}_ifr`, the affiliations a table
 * under `#contributor-affiliations`, and, on a server with ORCID enabled,
 * the "ORCID iD" field with its "Request verification" button (U04).
 */
function contributorEditModal(page) {
    return page
        .locator('[data-cy="active-modal"]')
        .filter({has: page.locator('[id^="contributor-givenName"]')});
}

/** Open a Contributors-step list item's "Edit" and return its panel. */
async function openContributorEdit(page, name) {
    await contributorItem(page, name).getByRole('button', {name: 'Edit', exact: true}).click();
    const modal = contributorEditModal(page);
    // A server with two submission languages has one given-name box per language.
    await expect(modal.locator('[id^="contributor-givenName"]').first()).toBeVisible({timeout: 30_000});
    return modal;
}

/** A text box of the contributor form by its field name (`givenName-en`, `email`, `url`, …). */
function contributorInput(modal, fieldName) {
    return modal.locator(`input[name="${fieldName}"]`);
}

function contributorCountry(modal) {
    return modal.locator('select[name="country"]');
}

/** The "Affiliations" field (its table lists each affiliation by institution name). */
function contributorAffiliations(modal) {
    return modal.locator('#contributor-affiliations');
}

/** The bio statement editor's body. */
function contributorBioBody(modal, locale = 'en') {
    return modal.frameLocator(`#contributor-biography-control-${locale}_ifr`).locator('body');
}

/** The ORCID field's "Request verification" button (a contributor with no verified iD). */
function contributorRequestVerificationButton(modal) {
    return modal.getByRole('button', {name: 'Request verification'});
}

/**
 * Press the panel's "Save" and return the contributor save's response
 * (`POST …/contributors/{id}`); the panel stays open when the save is
 * refused. A form the client refuses (a required field empty) sends
 * nothing, so this times out.
 */
async function saveContributorEdit(modal, {timeout = 30_000} = {}) {
    const page = modal.page();
    const [response] = await Promise.all([
        page.waitForResponse(
            (r) => /\/contributors\/\d+/.test(r.url()) && r.request().method() !== 'GET',
            {timeout}
        ),
        modal.getByRole('button', {name: 'Save', exact: true}).click(),
    ]);
    return response;
}

/** Close the panel without saving (its "Close" button). */
async function closeContributorEdit(modal) {
    await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
    await expect(modal).toHaveCount(0, {timeout: 30_000});
}

/**
 * Press the footer's "Cancel", confirm the "Cancel submission" dialog with
 * "OK", and wait for the "Submission cancelled" screen (Rule 16; on a
 * preprint server this completes for a manager only — register OPS3).
 */
async function cancelDraft(page) {
    await page.locator('#cancelSubmission').click();
    const dialog = page.getByRole('dialog').filter({hasText: 'Cancel submission'});
    await expect(
        dialog.getByText(
            'Are you sure you wish to cancel this submission? This will delete the submission and all associated data. This action cannot be undone.'
        )
    ).toBeVisible({timeout: 10_000});
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    await expect(page.getByRole('heading', {name: 'Submission cancelled'})).toBeVisible({
        timeout: 30_000,
    });
}

/**
 * The "DOIs" page's row of one preprint, opened with "Show more details
 * about {id}": its table lists the preprint and, when galleys are to have
 * DOIs, each galley, each with a box holding the DOI (empty when it has
 * none).
 */
async function openDoiRow(page, contextPath, submissionId) {
    await page.goto(`/index.php/${contextPath}/dois`);
    const row = page.locator(`[id="list-item-submission-${submissionId}"]`);
    await expect(row).toBeVisible({timeout: 30_000});
    await row.getByRole('button', {name: `Show more details about ${submissionId}`, exact: true}).click();
    await expect(row.getByRole('columnheader', {name: 'DOIs', exact: true})).toBeVisible({timeout: 30_000});
    return row;
}

/** An open "DOIs" row's box by its type ("Preprint", a galley's label). */
function doiBox(row, type) {
    return row.getByRole('textbox', {name: type, exact: true});
}

/** Every DOI box of an open "DOIs" row. */
function doiBoxes(row) {
    return row.locator('table').getByRole('textbox');
}

/**
 * Wait for the step save that carries `text`: the wizard's own write of the
 * version (`POST …/publications/{id}` with the PUT override), accepted by
 * the server. Arm it before the press that leaves the step, then await
 * `savedShown` before a reload.
 */
function stepSaveCarrying(page, text) {
    return page.waitForResponse(
        (r) =>
            /\/publications\/\d+/.test(r.url()) &&
            ['POST', 'PUT'].includes(r.request().method()) &&
            decodeURIComponent((r.request().postData() || '').replace(/\+/g, ' ')).includes(text) &&
            r.ok(),
        {timeout: 30_000}
    );
}

/** The footer back on "Last saved…": the page has taken the save's answer. */
async function savedShown(page) {
    await expect(footer(page)).toContainText('Last saved', {timeout: 30_000});
    await expect(footer(page)).not.toContainText('Saving');
}

/** Close the "Change Submission Settings" panel with its "Close", without "Save". */
async function closeChangeSettings(page, modal) {
    await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
    await expect(
        page.getByRole('heading', {name: 'Change Submission Settings'})
    ).toHaveCount(0, {timeout: 30_000});
}

/**
 * Advance one step with the footer's last button, whatever the interface
 * language calls it ("Continuer"), and wait until the rail's current step
 * has changed.
 */
async function continueInAnyLanguage(page) {
    const before = (await currentRailStep(page).innerText()).trim();
    await pressUntil(footer(page).getByRole('button').last(), (timeout) =>
        expect(currentRailStep(page)).not.toHaveText(before, {timeout})
    );
}

/**
 * `setRelationStatus`'s "has not been published elsewhere", whatever the
 * interface language calls it (`Publication::PUBLICATION_RELATION_NONE`).
 */
async function setNoRelationInAnyLanguage(page) {
    await page.locator('input[type="radio"][name="relationStatus"][value="1"]').check();
}

/**
 * On the French wizard's last step, once the check has answered: press
 * "Soumettre", confirm its dialog the same way and wait for "Soumission
 * complète".
 */
async function confirmSubmitInFrench(page) {
    await expect(page.locator('.submissionWizard__reviewPanel').first()).toBeVisible({timeout: 30_000});
    await expect(page.locator('.submissionWizard__loadingReview')).toHaveCount(0, {timeout: 20_000});
    const submit = footer(page).getByRole('button', {name: 'Soumettre', exact: true});
    await expect(submit).toBeEnabled({timeout: 20_000});
    await expect(problemsBanner(page)).toHaveCount(0);
    const dialog = page
        .getByRole('dialog')
        .filter({hasText: 'Êtes-vous certain-e de vouloir terminer cette soumission?'});
    await pressUntil(submit, (timeout) => expect(dialog).toBeVisible({timeout}));
    await dialog.getByRole('button', {name: 'Soumettre', exact: true}).click();
    await expect(page.getByRole('heading', {name: 'Soumission complète'})).toBeVisible({timeout: 30_000});
}

module.exports = {
    FIXTURE_PDF,
    STEPS,
    SUBMIT_DIALOGS,
    CONTROLS,
    startUrl,
    wizardUrl,
    footer,
    submitButton,
    submittingToLine,
    railEntry,
    railButton,
    railUnreached,
    backButton,
    backTo,
    gotoStep,
    currentRailStep,
    submissionLine,
    sectionClosedHeading,
    stepHeadings,
    appBanner,
    notFoundHeading,
    startFormLegend,
    sectionPolicy,
    expectStep,
    expectWizardOpen,
    fillStartTitle,
    fillStartForm,
    submitAsGroup,
    beginSubmission,
    startTitleBody,
    startFormConfirmations,
    pressBeginSubmission,
    pageNotice,
    startFormFieldErrors,
    startTitleField,
    startFormFieldError,
    formErrors,
    formErrorGoTo,
    categoriesField,
    continueTo,
    primaryTo,
    lastSavedStatus,
    savingFlash,
    addGalleyFile,
    galleyGrid,
    galleyRows,
    galleyRow,
    galleyOrderLink,
    galleyOrderDoneLink,
    galleyCancelOrderingLink,
    galleyDragHandles,
    startGalleyOrdering,
    dragGalley,
    finishGalleyOrdering,
    cancelGalleyOrdering,
    setRelationStatus,
    setRelationStatusByValue,
    checkingOverlay,
    isSubmissionCheck,
    holdSubmissionCheck,
    openReview,
    walkToReview,
    pressSubmit,
    completeHeading,
    problemsBanner,
    reviewPanel,
    editFromReviewPanel,
    confirmationHeading,
    copyrightCheckbox,
    fillRichText,
    wordCount,
    wordCountMark,
    richTextBody,
    wizardField,
    wizardFieldLabel,
    referencesBox,
    errorDialog,
    reviewItem,
    addKeyword,
    contributorRows,
    contributorItem,
    contributorEditModal,
    openContributorEdit,
    contributorInput,
    contributorCountry,
    contributorAffiliations,
    contributorBioBody,
    contributorRequestVerificationButton,
    saveContributorEdit,
    closeContributorEdit,
    addContributor,
    confirmSubmit,
    completeAndSubmitDraft,
    saveForLater,
    saveForLaterAt,
    resumeLink,
    cancelDraft,
    openChangeSettings,
    openDoiRow,
    doiBox,
    doiBoxes,
    stepSaveCarrying,
    savedShown,
    closeChangeSettings,
    continueInAnyLanguage,
    setNoRelationInAnyLanguage,
    confirmSubmitInFrench,
};
