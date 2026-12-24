// @ts-check
/**
 * @file lines/stable-3_5_0/apps/omp/playwright/pages/SubmissionWizardPages.js
 *
 * App-local helpers for the OMP submission wizard suite (U21): the start
 * form, the wizard's steps, its closing screens, and the settings windows
 * the scenarios change on the way (the series window, the plugins list's
 * row). The wizard opens on "Details"; the words come from `EN`, and the
 * walk of a wizard in French passes `FR`. The steps rail renders started
 * steps as buttons (.pkpSteps__step__label, --current on the open one) and
 * unreached steps as plain spans; the footer's primary button reads
 * "Continue" until the last step, where it reads "Submit".
 */
const {expect} = require('../support/fixtures.js');
const {waitForEditorReady, editorIdOf} = require('../../../../shared/playwright/support/richtext.js');
const {legacyLoadsSettled} = require('../../../../shared/playwright/support/legacy.js');

const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The press wizard's step rail labels, in order (the suggestions step only when the press asks). */
const STEPS = {
    details: 'Details',
    files: 'Upload Files',
    contributors: 'Contributors',
    editors: 'For the Editors',
    reviewerSuggestions: 'Reviewer Suggestions',
    review: 'Review',
};

/** The words the walk presses and waits for, in English (the default) and in French. */
const EN = {
    steps: STEPS,
    heading: /Make a Submission/,
    begin: 'Begin Submission',
    checklist: /meets all of these requirements/,
    privacy: /agree to have my data collected/,
    continue: 'Continue',
    submit: 'Submit',
    genre: 'Book Manuscript',
    submitQuestion: 'Are you sure you want to complete this submission?',
    complete: 'Submission complete',
};
const FR = {
    steps: {
        details: 'Détails',
        files: 'Téléverser les fichiers',
        contributors: 'Contributeurs-trices',
        editors: 'Pour les rédacteur.trice.s',
        review: 'Évaluation',
    },
    heading: /Faire une soumission/,
    begin: 'Commencer la soumission',
    checklist: /répond à toutes ces exigences/,
    privacy: /accepte que mes données soient collectées/,
    continue: 'Continuer',
    submit: 'Soumettre',
    genre: 'Manuscrit de livre',
    submitQuestion: 'vouloir terminer cette soumission',
    complete: 'Soumission complète',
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

/** The "Submitting a Monograph. Change" configuration line. */
function submittingToLine(page) {
    return page.locator('#submission-configuration');
}

/** The line above the heading: the number, the first contributor's family name and the title. */
function submissionLine(page) {
    return page.locator('.submissionWizard__submissionDetails');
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

/** The footer's "Back" button (absent on the first step, Rule 8). */
function backButton(page) {
    return footer(page).getByRole('button', {name: 'Back', exact: true});
}

/** Step back one step with the footer's "Back" and wait for arrival. */
async function backTo(page, label) {
    await backButton(page).click();
    await expectStep(page, label);
}

/** The rail's current-step button. */
function currentRailStep(page) {
    return page.locator('.pkpSteps__step__label--current');
}

/** A rail label up to its end ("5 Review", never "Reviewer Suggestions"). */
function stepPattern(label) {
    return new RegExp(`(^|\\s)${escapeRegExp(label)}\\s*$`);
}

/** Assert the rail's current step by its visible label. */
async function expectStep(page, label, {timeout = 20_000} = {}) {
    await expect(currentRailStep(page)).toHaveText(stepPattern(label), {timeout});
}

/**
 * Open a started step from the rail by its exact label (end-anchored:
 * "Review" must not land on "Reviewer Suggestions"). Handles the collapsed
 * rail («n/total steps» + "Show all steps") and a click swallowed by a
 * re-render (patterns.md "The wizard Steps rail collapses").
 */
async function gotoStep(page, label) {
    const exact = stepPattern(label);
    try {
        for (let attempt = 0; attempt < 3; attempt++) {
            if (await page.locator('.pkpSteps--collapsed').count()) {
                const controls = page.locator('.pkpSteps__controls button');
                if (await controls.count()) {
                    await controls.click();
                }
            }
            await railEntry(page, exact).click();
            try {
                await expect(currentRailStep(page)).toHaveText(exact, {timeout: 5_000});
                return;
            } catch (error) {
                if (attempt === 2) {
                    throw error;
                }
            }
        }
    } catch (error) {
        // A step not reached yet has a plain span for a pill: name what reaches it.
        if (await page.locator('.pkpSteps__buttons span.pkpSteps__step__label').filter({hasText: exact}).count().catch(() => 0)) {
            throw new Error(`gotoStep("${label}"): the step is not reached yet, so its rail pill is no button; reach it with continueTo()`, {cause: error});
        }
        throw error;
    }
}

/** Wait for the wizard screen itself (heading + rail). */
async function expectWizardOpen(page, words = EN) {
    await expect(
        page.getByRole('heading', {name: words.heading}).first()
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
 * Complete the "Make a Submission" start form without pressing "Begin
 * Submission": pick the submission language when given (a press with two
 * submission languages preselects none and refuses the form without one),
 * type the title, pick the work type when a label regex is given (Monograph
 * arrives preselected) and tick whatever confirmation boxes the form offers.
 */
async function fillStartForm(page, {title, workType = null, language = null, words = EN}) {
    await expect(
        page.getByRole('heading', {name: words.heading}).first()
    ).toBeVisible({timeout: 20_000});
    if (language) {
        await page
            .getByRole('group', {name: /^Submission Language/})
            .getByRole('radio', {name: language, exact: true})
            .check();
    }
    await fillStartTitle(page, title);
    if (workType) {
        await page.getByRole('radio', {name: workType}).check();
    }
    const requirements = startChecklistBox(page, words);
    if (await requirements.count()) {
        await requirements.check();
    }
    const privacy = startPrivacyBox(page, words);
    if (await privacy.count()) {
        await privacy.check();
    }
}

/**
 * Complete the "Make a Submission" start form (fillStartForm) and press
 * "Begin Submission". Resolves once the wizard has opened on its first
 * step, "Details", with the draft's id.
 */
async function beginSubmission(page, {title, workType = null, language = null, words = EN}) {
    await fillStartForm(page, {title, workType, language, words});
    await beginButton(page, words).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 30_000});
    await expectWizardOpen(page, words);
    await expectStep(page, words.steps.details);
    return submissionIdOf(page);
}

/** The start form's primary button. */
function beginButton(page, words = EN) {
    return page.getByRole('button', {name: words.begin, exact: true});
}

/** The open wizard's submission id, from its address. */
function submissionIdOf(page) {
    return Number(new URL(page.url()).searchParams.get('id'));
}

/**
 * The start form's Title box, settled: its editor initialized (a read
 * before that sees the empty iframe of any page load), for a read of what
 * the form holds.
 */
async function startTitleBody(page) {
    const iframe = page.locator('iframe.tox-edit-area__iframe').first();
    await waitForEditorReady(page, await editorIdOf(iframe));
    return iframe.contentFrame().locator('body');
}

/** The start form's Submission Checklist box ("…meets all of these requirements"). */
function startChecklistBox(page, words = EN) {
    return page.getByRole('checkbox', {name: words.checklist});
}

/** The start form's Privacy Consent box ("…agree to have my data collected…"). */
function startPrivacyBox(page, words = EN) {
    return page.getByRole('checkbox', {name: words.privacy});
}

/** Every reason shown under a field of the start form ("This field is required."). */
function fieldErrors(page) {
    return page.locator('.pkpFormField .pkpFieldError');
}

/** The reason under the start form's Title box. */
function startTitleError(page) {
    return page
        .locator('.pkpFormField')
        .filter({has: page.locator('label[for="startSubmission-title-control"]')})
        .locator('.pkpFieldError');
}

/**
 * Press "Begin Submission" on a start form that is expected to be
 * refused: no navigation follows a refusal, so the press waits for the
 * start form's POST submissions answer and returns it (the caller reads
 * its status and what the screen shows).
 */
async function pressBeginSubmissionRefused(page) {
    const answer = page.waitForResponse(
        (r) => /\/api\/v1\/submissions(\?|$)/.test(r.url()) && r.request().method() === 'POST',
        {timeout: 30_000}
    );
    await beginButton(page).click();
    return answer;
}

/**
 * A top-right page notice holding `text` (`.app__notifications
 * .pkpNotification`); it shows for about five seconds, so a read waits on
 * it right after the answer that raised it.
 */
function pageNotice(page, text) {
    return page.locator('.app__notifications .pkpNotification').filter({hasText: text});
}

/**
 * The For the Editors step's category picker: the "Categories" group of
 * tick boxes (up to ten categories; shown when the press lets authors pick
 * categories and has one).
 */
function categoriesField(page) {
    return page.getByRole('group', {name: /^Categories/});
}

/** A series' radio on the For the Editors step ("None" first). */
function seriesRadio(page, title) {
    return page.getByRole('radio', {name: title, exact: true});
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

/** Advance one step with the footer's "Continue" and wait for arrival. */
async function continueTo(page, label, words = EN) {
    await pressUntil(
        footer(page).getByRole('button', {name: words.continue, exact: true}),
        (timeout) => expectStep(page, label, {timeout})
    );
}

/**
 * "Continue" from the step the wizard is on to `label`, whatever the number
 * of steps between them. The steps on the way are left as they stand.
 */
async function continueUntil(page, label, words = EN) {
    const order = [
        words.steps.details,
        words.steps.files,
        words.steps.contributors,
        words.steps.editors,
    ];
    const current = (await currentRailStep(page).innerText()).trim();
    const from = order.findIndex((name) => stepPattern(name).test(current));
    const to = order.indexOf(label);
    if (from < 0 || to < 0) {
        throw new Error(`continueUntil("${label}"): no way there from "${current}"`);
    }
    for (const next of order.slice(from + 1, to + 1)) {
        await continueTo(page, next, words);
    }
}

/**
 * The answer to a step's own save (the title, the metadata or the cover
 * note: the submission's or the publication's address and nothing under
 * it), armed before the move or the wait that sends it.
 */
function stepSave(page, {timeout = 30_000} = {}) {
    return page.waitForResponse(
        (r) =>
            /\/submissions\/\d+(\/publications\/\d+)?(\?|$)/.test(r.url()) &&
            ['POST', 'PUT'].includes(r.request().method()) &&
            r.ok(),
        {timeout}
    );
}

/**
 * Count every "Saving" the footer shows from now on, with an observer in the
 * page: it stands for the length of one request, too short for a poll.
 */
async function watchSaving(page) {
    await page.evaluate(() => {
        // @ts-ignore a counter of the test's own
        window.__u21Saving = 0;
        // @ts-ignore
        window.__u21SavingObserver?.disconnect();
        // @ts-ignore
        window.__u21SavingObserver = new MutationObserver(() => {
            const el = document.querySelector('.submissionWizard__footer');
            if (/Saving/.test(el?.textContent || '')) {
                // @ts-ignore
                window.__u21Saving++;
            }
        });
        // @ts-ignore
        window.__u21SavingObserver.observe(document.querySelector('.submissionWizard'), {
            subtree: true,
            childList: true,
            characterData: true,
        });
    });
}

/** How often the footer's text changed while it read "Saving", since `watchSaving`. */
function savingSeen(page) {
    // @ts-ignore
    return page.evaluate(() => window.__u21Saving);
}

/**
 * Upload a file on the Upload Files step through the panel's hidden file
 * input, then answer the file-type prompt with the given genre button.
 */
async function uploadWizardFile(page, fileName, {genre = EN.genre} = {}) {
    await page
        .locator('.submissionFilesListPanel input[type="file"]')
        .setInputFiles({
            name: fileName,
            mimeType: 'text/plain',
            buffer: Buffer.from(`Manuscript ${fileName}`),
        });
    const genreButton = page
        .locator('.listPanel--submissionFiles__setGenre')
        .getByRole('button', {name: genre, exact: true});
    await expect(genreButton).toBeVisible({timeout: 30_000});
    const saved = page.waitForResponse(
        (r) => r.url().includes('/files/') && r.ok()
    );
    await genreButton.click();
    await saved;
    await expect(
        page.locator('.listPanel--submissionFiles__itemGenre').filter({hasText: genre}).first()
    ).toBeVisible({timeout: 20_000});
}

/**
 * Open the Review step (via Continue or the rail) and wait for the
 * submission check to answer — the check runs every time Review opens.
 */
async function openReview(page, {viaRail = false, words = EN} = {}) {
    const validated = page.waitForResponse(
        (r) =>
            r.url().includes('/submit') &&
            r.request().method() === 'POST' &&
            r.status() < 500
    );
    const target = viaRail
        ? railEntry(page, stepPattern(words.steps.review))
        : footer(page).getByRole('button', {name: words.continue, exact: true});
    await pressUntil(target, (timeout) => expectStep(page, words.steps.review, {timeout}));
    await validated;
    await expect(checkingOverlay(page)).toHaveCount(0, {timeout: 20_000});
}

/** The "Checking your submission" overlay on "Review". */
function checkingOverlay(page) {
    return page.locator('.submissionWizard__loadingReview');
}

/**
 * Open "Review" with "Continue" and hold the submission check's request, so
 * "Checking your submission" stands until `release()` lets it go. The
 * submit itself goes to the same address without `_validateOnly` and is
 * not held. `release()` resolves once the check has answered.
 */
async function openReviewHoldingCheck(page) {
    const address = /\/submissions\/\d+\/submit(\?|$)/;
    const isCheck = (request) => /_validateOnly/.test(request.postData() || '');
    let letGo;
    const gate = new Promise((resolve) => {
        letGo = resolve;
    });
    const sent = page.waitForRequest((r) => address.test(r.url()) && isCheck(r), {timeout: 30_000});
    const handler = async (route) => {
        if (isCheck(route.request())) {
            await gate;
        }
        await route.continue();
    };
    await page.route(address, handler);
    await continueTo(page, STEPS.review);
    await sent;
    await expect(checkingOverlay(page)).toContainText('Checking your submission');
    return {
        release: async () => {
            const answered = page.waitForResponse((r) => address.test(r.url()) && isCheck(r.request()), {
                timeout: 30_000,
            });
            letGo();
            await answered;
            await page.unroute(address, handler);
            await expect(checkingOverlay(page)).toHaveCount(0, {timeout: 20_000});
        },
    };
}

/**
 * On "Review", press "Submit" and confirm a submit the server refuses:
 * returns its answer, the question closed and the wizard still there.
 */
async function pressSubmitRefused(page) {
    const dialog = submitDialog(page);
    await pressUntil(submitButton(page), (timeout) => expect(dialog).toBeVisible({timeout}));
    const answered = page.waitForResponse(
        (r) =>
            /\/submissions\/\d+\/submit(\?|$)/.test(r.url()) &&
            !/_validateOnly/.test(r.request().postData() || ''),
        {timeout: 30_000}
    );
    await dialog.getByRole('button', {name: EN.submit, exact: true}).click();
    const response = await answered;
    await expect(dialog).toHaveCount(0, {timeout: 20_000});
    return response;
}

/** The Review step's problems banner. */
function problemsBanner(page) {
    return page.locator('.submissionWizard__review_errors');
}

/**
 * On the Review step, press Submit, confirm the dialog (which reads
 * `question` when given), and wait for the "Submission complete" screen.
 */
async function confirmSubmit(page, {question = null, words = EN} = {}) {
    const submit = submitButton(page, words);
    await expect(submit).toBeEnabled({timeout: 20_000});
    const dialog = submitDialog(page, words);
    await pressUntil(submit, (timeout) => expect(dialog).toBeVisible({timeout}));
    if (question) {
        await expect(dialog).toContainText(question);
    }
    await dialog.getByRole('button', {name: words.submit, exact: true}).click();
    await expect(completeHeading(page, words)).toBeVisible({timeout: 30_000});
}

/** The question "Submit" asks. */
function submitDialog(page, words = EN) {
    return page.getByRole('dialog').filter({hasText: words.submitQuestion});
}

/** The closing screen's heading, "Submission complete". */
function completeHeading(page, words = EN) {
    return page.getByRole('heading', {name: words.complete});
}

/**
 * Walk a draft to a completed submission from its first step, "Details":
 * `contributors` (each as `addContributor` takes them) added on
 * "Contributors", `category` ticked, `series` picked and `editorNote` typed
 * on "For the Editors". A file is uploaded unless `fileName` is null (the
 * draft was seeded with one). Returns after the closing screen appears.
 */
async function completeAndSubmitDraft(
    page,
    fileName,
    {contributors = [], category = null, series = null, editorNote = null, words = EN} = {}
) {
    await expectStep(page, words.steps.details);
    await continueTo(page, words.steps.files, words);
    if (fileName) {
        await uploadWizardFile(page, fileName, {genre: words.genre});
    }
    await continueTo(page, words.steps.contributors, words);
    for (const contributor of contributors) {
        await addContributor(page, contributor);
    }
    await continueTo(page, words.steps.editors, words);
    if (category) {
        await page.getByRole('checkbox', {name: category, exact: true}).check();
    }
    if (series) {
        await seriesRadio(page, series).check();
    }
    if (editorNote !== null) {
        await fillRichText(page, CONTROLS.editorNote, editorNote);
    }
    await openReview(page, {words});
    await expect(problemsBanner(page)).toHaveCount(0);
    await confirmSubmit(page, {words});
}

/** Press "Save for Later" (footer) and wait for the Saved for Later screen. */
async function saveForLater(page) {
    await footer(page)
        .getByRole('button', {name: 'Save for Later', exact: true})
        .click();
    await expect(
        page.getByRole('heading', {name: 'Saved for Later'})
    ).toBeVisible({timeout: 30_000});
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
function submitButton(page, words = EN) {
    return footer(page).getByRole('button', {name: words.submit, exact: true});
}

/**
 * A Review-step summary panel by its heading ("Files", "Details",
 * "Contributors", "For the Editors"; on a multilingual press "Details
 * (English)" and so on, hence the regex option).
 */
function reviewPanel(page, heading) {
    return page
        .locator('.submissionWizard__reviewPanel')
        .filter({has: page.getByRole('heading', {name: heading, exact: typeof heading === 'string'})});
}

/**
 * The Review step's closing "Confirmation" section heading — present only
 * when the press has a copyright notice (Rule 12).
 */
function confirmationHeading(page) {
    return page.getByRole('heading', {name: 'Confirmation', exact: true});
}

/** The Confirmation section's copyright box (Rule 14). */
function copyrightCheckbox(page) {
    return page.getByRole('checkbox', {name: /agree to the copyright statement/});
}

/**
 * Wizard form control ids (TinyMCE renders `{id}_ifr`; the For the Editors
 * note box is not multilingual on a press, so it carries no locale suffix).
 */
const CONTROLS = {
    title: 'titleAbstract-title-control-en',
    keywords: 'titleAbstract-keywords-control-en',
    abstract: 'titleAbstract-abstract-control-en',
    editorNote: 'commentsForTheEditors-commentsForTheEditors-control',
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

/** The rendered text of a wizard TinyMCE box. */
function richTextBody(page, controlId) {
    return page.frameLocator(`#${controlId}_ifr`).locator('body');
}

/** A Details / For the Editors form field by its label. */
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

/** A Review-step panel's item by its field label ("Abstract", "Keywords"…). */
function reviewItem(panel, label) {
    return panel.locator('.submissionWizard__reviewPanel__item').filter({hasText: label});
}

/**
 * The start form's radio-list legend ("Submission Type", "Submission
 * Language"; the language list shows only with two submission languages).
 */
function startFormLegend(page, text) {
    return page.locator('legend').filter({hasText: text});
}

/**
 * The Details step's "References" box (a plain textarea, its own form,
 * shown while the press asks for references: the install default).
 */
function referencesBox(page) {
    return page.getByRole('textbox', {name: 'References', exact: true});
}

/**
 * The wizard's "Error" dialog ("An unexpected error has occurred. Please
 * reload the page and try again."), which a refused step save opens.
 */
function saveErrorDialog(page) {
    return page.getByRole('dialog').filter({hasText: /An unexpected error has occurred/});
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
 * On the Contributors step, add a person contributor with the Author role
 * (the panel's own mechanics belong to Contributors & affiliations); the
 * family name is typed when given (U72 S3). Waits
 * for the save and for the row to list.
 */
async function addContributor(page, {givenName, familyName = null, email, country = 'Iceland'}) {
    await page.getByRole('button', {name: 'Add Contributor'}).click();
    const modal = page.locator('[data-cy="active-modal"]').last();
    await modal.getByRole('textbox', {name: /^Given Name/}).first().fill(givenName);
    if (familyName) {
        await modal.getByRole('textbox', {name: /^Family Name/}).first().fill(familyName);
    }
    await modal.getByRole('textbox', {name: /^Email/}).fill(email);
    await modal.getByRole('combobox', {name: /^Country/}).selectOption({label: country});
    await modal.getByRole('radio', {name: 'Author', exact: true}).check();
    const saved = page.waitForResponse(
        (r) => r.url().includes('/contributors') && r.request().method() === 'POST' && r.ok()
    );
    await modal.getByRole('button', {name: 'Save', exact: true}).click();
    await saved;
    await expect(contributorRows(page).filter({hasText: givenName})).toBeVisible({timeout: 20_000});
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
 * under `#contributor-affiliations`, and, on a press with ORCID enabled,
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
    // A multilingual press shows one given-name box per language (and a
    // progress mark per box): the first box anchors the read.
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

/** An Edited Volume's "Identify this contributor as the editor of this volume." box. */
function contributorVolumeEditorBox(modal) {
    return modal.getByRole('checkbox', {name: 'Identify this contributor as the editor of this volume.', exact: true});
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
 * Press the panel's "Save" and return the contributor save's answer (a
 * refused save leaves the panel open, so nothing else is waited for).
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
 * "OK", and wait for the "Submission cancelled" screen (Rule 16).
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

// ---------------------------------------------------------------------------
// The settings the scenarios change on the way
// ---------------------------------------------------------------------------

/** A page timer past a closed legacy window's 450 ms slot (patterns.md pitfall 4f). */
async function pastWindowClose(page) {
    await page.evaluate(() => new Promise((resolve) => setTimeout(resolve, 500)));
    await legacyLoadsSettled(page);
}

/** Settings › Press › "Series": the table's row for a series, by its whole title. */
async function openSeriesRow(page, contextPath, title) {
    await page.goto(`/index.php/${contextPath}/management/settings/context`);
    await page.getByRole('tab', {name: 'Series', exact: true}).click();
    const row = page.locator('#seriesGridContainer tbody tr.gridRow').filter({
        has: page.locator('[id$="-title"]').filter({hasText: new RegExp(`^\\s*${escapeRegExp(title)}\\s*$`)}),
    });
    await expect(row).toBeVisible({timeout: 30_000});
    await legacyLoadsSettled(page);
    return row;
}

/**
 * In the series window ("Edit"), tick or untick "Don't allow authors to
 * submit directly to this series." and "Save".
 */
async function setSeriesClosedToAuthors(page, contextPath, title, closed) {
    const row = await openSeriesRow(page, contextPath, title);
    await row.locator('a.show_extras').click();
    await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
    const form = page.locator('form#seriesForm');
    await expect(form.locator('[name="title[en]"]')).toBeVisible({timeout: 30_000});
    await legacyLoadsSettled(page);
    await form
        .getByRole('checkbox', {name: "Don't allow authors to submit directly to this series.", exact: true})
        .setChecked(closed);
    const saved = page.waitForResponse(
        (r) => r.request().method() === 'POST' && /\/update-series(\?|$)/.test(r.url()),
        {timeout: 30_000}
    );
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    expect((await saved).ok()).toBe(true);
    await expect(form).toBeHidden({timeout: 30_000});
    await pastWindowClose(page);
}

/** Tick a series' "Inactive" box and answer its "Confirm" question with "OK". */
async function deactivateSeries(page, contextPath, title) {
    const row = await openSeriesRow(page, contextPath, title);
    await row.locator('input[type="checkbox"]').click();
    const question = page.getByRole('dialog').filter({hasText: 'Are you sure you wish to deactivate this series?'});
    await expect(question).toBeVisible({timeout: 30_000});
    const saved = page.waitForResponse(
        (r) => r.request().method() === 'POST' && /\/deactivate-series(\?|$)/.test(r.url()),
        {timeout: 30_000}
    );
    await question.getByRole('button', {name: 'OK', exact: true}).click();
    expect((await saved).ok()).toBe(true);
    await expect(question).toHaveCount(0, {timeout: 30_000});
    await pastWindowClose(page);
    await expect(row.locator('input[type="checkbox"]')).toBeChecked({timeout: 30_000});
}

/** Settings › Website › "Plugins": the "Make a Submission" block's row, the list loaded. */
async function openMakeSubmissionPluginRow(page, contextPath, {localePrefix = ''} = {}) {
    await page.goto(`/index.php/${contextPath}${localePrefix}/management/settings/website`);
    await page.getByRole('tab', {name: 'Plugins', exact: true}).click();
    const row = page.locator('tr.gridRow[id$="-row-makesubmissionblockplugin"]');
    await expect(row).toBeVisible({timeout: 30_000});
    await legacyLoadsSettled(page);
    return row;
}

/**
 * Wait for the step save that carries `text`: the wizard's own write of the
 * version (`POST …/publications/{id}` with the PUT override), accepted by
 * the server. Arm it before the press that leaves the step, so a reload
 * after it finds the text stored.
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

/** Close the "Change Submission Settings" panel with its "Close", without "Save". */
async function closeChangeSettings(page, modal) {
    await modal.getByRole('button', {name: 'Close', exact: true}).first().click();
    await expect(
        page.getByRole('heading', {name: 'Change Submission Settings'})
    ).toHaveCount(0, {timeout: 30_000});
}

/** The Contributors step's line for a draft with no contributor. */
function noContributorsLine(page) {
    return page.locator('.listPanel--contributor').getByText('No items found.', {exact: true});
}

/** The For the Editors step's "Series" choice by the series' title ("None" preselected). */
function seriesRadio(page, title) {
    return page.getByRole('radio', {name: title, exact: true});
}

/**
 * On an open wizard's "Details", walk to "For the Editors", pick the
 * series and press "Continue": "Review" opens, and the step's save has
 * stored the series (its answer carries it).
 */
async function pickSeriesAndReview(page, title) {
    await continueTo(page, STEPS.files);
    await continueTo(page, STEPS.contributors);
    await continueTo(page, STEPS.editors);
    await seriesRadio(page, title).check();
    const stored = page.waitForResponse(
        (r) =>
            /\/publications\/\d+/.test(r.url()) &&
            ['POST', 'PUT'].includes(r.request().method()) &&
            /seriesId=\d+/.test(r.request().postData() || ''),
        {timeout: 30_000}
    );
    await openReview(page);
    expect((await stored).ok(), 'the series is saved').toBe(true);
}

/** The heading of the page shown instead of the wizard when the draft's series is closed. */
function sectionClosedHeading(page) {
    return page.getByRole('heading', {name: 'Section Closed', exact: true});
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
 * On the French wizard's last step, once the check has answered: press
 * "Soumettre", confirm its dialog the same way and wait for "Soumission
 * complète".
 */
async function confirmSubmitInFrench(page) {
    await expect(page.locator('.submissionWizard__reviewPanel').first()).toBeVisible({timeout: 30_000});
    await expect(page.locator('.submissionWizard__loadingReview')).toHaveCount(0, {timeout: 20_000});
    await expect(problemsBanner(page)).toHaveCount(0);
    const submit = footer(page).getByRole('button', {name: 'Soumettre', exact: true});
    await expect(submit).toBeEnabled({timeout: 20_000});
    const dialog = page
        .getByRole('dialog')
        .filter({hasText: 'Êtes-vous certain-e de vouloir terminer cette soumission?'});
    await pressUntil(submit, (timeout) => expect(dialog).toBeVisible({timeout}));
    await dialog.getByRole('button', {name: 'Soumettre', exact: true}).click();
    await expect(page.getByRole('heading', {name: 'Soumission complète'})).toBeVisible({timeout: 30_000});
}

module.exports = {
    STEPS,
    EN,
    FR,
    CONTROLS,
    startUrl,
    wizardUrl,
    footer,
    submitButton,
    submittingToLine,
    submissionLine,
    railEntry,
    railButton,
    backButton,
    backTo,
    currentRailStep,
    expectStep,
    gotoStep,
    expectWizardOpen,
    fillStartTitle,
    fillStartForm,
    beginSubmission,
    beginButton,
    submissionIdOf,
    fieldErrors,
    startTitleError,
    startTitleBody,
    startChecklistBox,
    startPrivacyBox,
    pressBeginSubmissionRefused,
    pageNotice,
    categoriesField,
    seriesRadio,
    continueTo,
    continueUntil,
    stepSave,
    watchSaving,
    savingSeen,
    uploadWizardFile,
    openReview,
    checkingOverlay,
    openReviewHoldingCheck,
    pressSubmitRefused,
    problemsBanner,
    reviewPanel,
    confirmationHeading,
    copyrightCheckbox,
    fillRichText,
    richTextBody,
    wizardField,
    wizardFieldLabel,
    reviewItem,
    startFormLegend,
    referencesBox,
    saveErrorDialog,
    addKeyword,
    contributorRows,
    contributorItem,
    contributorEditModal,
    openContributorEdit,
    contributorInput,
    contributorCountry,
    contributorAffiliations,
    contributorVolumeEditorBox,
    contributorBioBody,
    contributorRequestVerificationButton,
    saveContributorEdit,
    closeContributorEdit,
    addContributor,
    confirmSubmit,
    completeHeading,
    completeAndSubmitDraft,
    saveForLater,
    cancelDraft,
    openChangeSettings,
    setSeriesClosedToAuthors,
    deactivateSeries,
    openMakeSubmissionPluginRow,
    stepSaveCarrying,
    closeChangeSettings,
    noContributorsLine,
    seriesRadio,
    pickSeriesAndReview,
    sectionClosedHeading,
    continueInAnyLanguage,
    confirmSubmitInFrench,
};
