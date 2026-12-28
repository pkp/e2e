// Helpers of walk.js's MODE=form, round and copyright: the other places that print formatted text.
// Requiring this file runs nothing. Copied from the kept folders named at each helper, so that this
// folder stays whole when theirs goes.
const {idle} = require('../../../probe');
const L = require('./lib.js');

const {T, flat, sleep} = L;
/** The list a box without list buttons gets by a paste, as from a word processor. */
const PASTED = '<p>lr1228d pasted intro</p><ul><li>lr1228d pasted bullet</li></ul><ol><li>lr1228d pasted number</li></ol><p>lr1228d pasted end</p>';
const R = () => require('../../../../../apps/ojs/playwright/pages/ReviewStagePages.js');

/** Paste PASTED into a legacy form's rich-text box; the names of the box's toolbar buttons. */
async function pasteInto(page, formSelector, prefix) {
    const frame = page.locator(`${formSelector} iframe[id^="${prefix}"]`).first();
    await frame.waitFor({state: 'visible', timeout: T});
    const id = (await frame.getAttribute('id')).replace(/_ifr$/, '');
    await page.waitForFunction((i) => ((window.tinyMCE || window.tinymce)?.get(i) || {}).initialized, id, {timeout: T});
    const body = frame.contentFrame().locator('body');
    await body.click();
    await body.evaluate((el, html) => {
        const dt = new DataTransfer();
        dt.setData('text/html', html);
        dt.setData('text/plain', 'lr1228d pasted');
        el.dispatchEvent(new ClipboardEvent('paste', {clipboardData: dt, bubbles: true, cancelable: true}));
    }, PASTED);
    await sleep(500);
    const buttons = await frame.evaluate((f) =>
        [...f.closest('.tox-tinymce').querySelectorAll('.tox-toolbar button, .tox-toolbar__primary button, .tox-toolbar-overlord button')].map((b) => b.getAttribute('aria-label')));
    return {buttons: [...new Set(buttons)], html: await body.evaluate((el) => el.innerHTML)};
}

/**
 * "Review Forms": create a form whose description holds the list, one "Extended text box" item whose
 * description holds it too, read the form's "Preview", tick "Active". After
 * review-form-save-for-later-required-fields/lib.js createActiveReviewForm().
 */
async function createReviewForm(page, app, title) {
    const {ReviewSettingsPage} = require('../../../pages/ReviewSettingsPages.js');
    const settings = new ReviewSettingsPage(page, app.contextPath);
    const forms = settings.forms;
    const out = {};
    await settings.goto('Review Forms');
    await idle(page);
    await forms.openCreateForm();
    out.formBox = await pasteInto(page, 'form#reviewFormForm', 'description');
    await forms.saveOpenForm(title);
    let controls = await forms.rowControls(forms.row(title).first());
    await forms.control(controls, 'Edit').click();
    await forms.windowHeading().waitFor({timeout: T});
    await forms.openWindowTab('Form Items');
    await forms.openCreateItem();
    await forms.awaitItemWindowReady();
    out.itemBox = await pasteInto(page, 'form#reviewFormElementForm', 'description');
    await forms.saveItem({question: 'lr1228d question', type: 'Extended text box'});
    await forms.closeWindow();
    await settings.goto('Review Forms');
    await idle(page);
    await forms.activeBox(forms.row(title).first()).click();
    await forms.answerConfirm(/activate this review form/i, 'OK');
    await idle(page);
    controls = await forms.rowControls(forms.row(title).first());
    await forms.control(controls, 'Preview').click();
    const preview = page.locator('form#previewReviewForm');
    await preview.waitFor({timeout: T});
    await idle(page);
    out.preview = (await L.drawn(preview)).filter((d) => d.text.includes('pasted'));
    return out;
}

/** The editor's workflow of the submission. After the same file's openWorkflow(). */
async function openWorkflow(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    const modal = page.locator('[data-cy="active-modal"]').first();
    await modal.locator('[data-cy="reviewer-manager"]').waitFor({timeout: T});
    await idle(page);
    return modal;
}

/** A reviewer row's "Edit": choose the review form, "OK". After the same file's giveReviewForm(). */
async function giveReviewForm(page, app, id, name, title) {
    const modal = await openWorkflow(page, app, id);
    const row = modal.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name}).first();
    await row.waitFor({timeout: T});
    await R().clickRowAction(page, row, 'Edit');
    const edit = R().legacyModal(page, 'editReviewForm');
    const select = edit.locator('select[name="reviewFormId"]');
    await select.waitFor({timeout: T});
    await idle(page);
    await select.selectOption({label: title});
    const saved = page.waitForResponse((r) => /update-review|updateReview/i.test(r.url()) && r.request().method() === 'POST', {timeout: T});
    await edit.getByRole('button', {name: 'OK', exact: true}).click();
    const status = (await saved).status();
    await edit.locator('form#editReviewForm').waitFor({state: 'hidden', timeout: T});
    await idle(page);
    return {status};
}

/** "Create New Review Round" to "Record Decision", then "Add Reviewer" for the same person. After reviewer-own-round-listed-under-previous-reviews/lib.js. */
async function askAgain(page, app, id, {search, name}) {
    let modal = await openWorkflow(page, app, id);
    await modal.locator('[data-cy="workflow-action-items"]').getByRole('button', {name: 'Create New Review Round', exact: true}).click();
    await page.getByRole('heading', {level: 1}).filter({hasText: /Review/}).first().waitFor({timeout: T});
    await require('../../../../../apps/omp/playwright/pages/ReviewStagePages.js').walkDecisionWizard(page);
    modal = await openWorkflow(page, app, id);
    await modal.locator('[data-cy="reviewer-manager"]').getByRole('button', {name: 'Add Reviewer', exact: true}).click();
    const win = page.getByRole('dialog').filter({has: page.locator('.listPanel--selectReviewer')});
    const box = win.locator('.listPanel--selectReviewer input.pkpSearch__input');
    await box.waitFor({timeout: T});
    await box.fill(search);
    await box.press('Enter');
    const item = win.locator('.listPanel--selectReviewer .listPanel__item').filter({hasText: name});
    await item.waitFor({timeout: T});
    await idle(page);
    const pick = item.getByRole('button', {name: new RegExp(`^(Select|Reassign) ${name}`)}).first();
    for (let i = 0; i < 6 && !(await win.locator('#regularReviewerForm').isVisible().catch(() => false)); i++) {
        await pick.click({timeout: 5000}).catch(() => {});
        await win.locator('#regularReviewerForm').waitFor({timeout: 3000}).catch(() => {});
    }
    const letter = win.frameLocator('iframe[id^="personalMessage"]').last().locator('body');
    for (let i = 0; i < 60 && !((await letter.innerText().catch(() => '')).trim()); i++) await sleep(500); // the letter arrives by AJAX
    await idle(page);
    const saved = page.waitForResponse((r) => /update-reviewer|updateReviewer/i.test(r.url()), {timeout: T});
    await win.getByRole('button', {name: 'Add Reviewer', exact: true}).click();
    return {status: (await saved).status()};
}

/** The reviewer's page: "Read Round 1 Review"; the window. */
async function openRoundOne(page, app, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/reviewer/submission/${id}`));
    await page.getByRole('button', {name: 'Read Round 1 Review'}).click({timeout: T});
    const dialog = page.getByRole('dialog').last();
    await dialog.getByText(L.LINES.intro).waitFor({timeout: T});
    await idle(page);
    return dialog;
}

/** A new submission's wizard, "Continue" pressed until its last step. After wizard-refused-save-hangs-saving/lib.js. */
async function openLastWizardStep(page, app, title, section) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/submission`));
    const frame = page.locator('#startSubmission-title-control_ifr');
    await frame.waitFor({state: 'visible', timeout: T});
    await require('../../../support/richtext.js').waitForEditorReady(page, 'startSubmission-title-control');
    await frame.contentFrame().locator('body').click();
    await page.keyboard.type(title);
    for (const name of [section, 'English'].filter(Boolean)) {
        const r = page.getByRole('radio', {name, exact: true});
        if (await r.count()) await r.check();
    }
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name});
        if (await b.count()) await b.check();
    }
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000});
    const labels = page.locator('.pkpSteps__step__label');
    await labels.first().waitFor({timeout: T});
    await idle(page);
    const steps = await labels.count();
    for (let i = 1; i < steps; i++) {
        await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click({timeout: 10_000});
        await page.waitForFunction((k) => document.querySelectorAll('.pkpSteps__step__label')[k]?.classList.contains('pkpSteps__step__label--current'), i, {timeout: T});
        await idle(page);
    }
    return flat(await page.locator('.pkpSteps__step__label--current').innerText());
}

module.exports = {createReviewForm, giveReviewForm, askAgain, openRoundOne, openLastWizardStep};
