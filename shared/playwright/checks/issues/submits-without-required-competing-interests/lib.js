// Helpers of walk.js (issue report docs/issues/pkp-lib-11847-submits-without-required-competing-interests.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses. The wizard
// helpers are copied from submits-without-required-data-citations/, double-submit-empty-problems-banner/,
// section-editors-not-assigned-second-journal/ and wizard-refused-save-hangs-saving/lib.js,
// openWorkflowContributors from contributor-rows-no-affiliation/lib.js, so this folder stands alone.
const path = require('path');
const {idle, loc} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const MANAGER = 'rvaca';
const EDITOR = 'dbarnes';
const SETTING = 'Require submitting Authors to file a Competing Interest (CI) statement with their submission.';
const STATEMENT_BOX = 'contributor-competingInterests-control-en';

/** Per app, on PKP's default test dataset: the author who submits, their family name, the section or series. */
const WORDS = {
    ojs: {author: 'ccorino', family: 'Corino', section: 'Articles', series: null},
    omp: {author: 'aclark', family: 'Clark', section: null, series: 'Library & Information Studies'},
    ops: {author: 'ccorino', family: 'Corino', section: 'Preprints', series: null},
};

/** Settings › Workflow › Submission › "Metadata": tick the "Competing Interests" box, "Save". */
async function requireStatement(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/workflow`));
    await idle(page);
    await page.locator('#metadata-button').click();
    const panel = page.locator('#metadata');
    await panel.waitFor({state: 'visible', timeout: T});
    const box = panel.getByRole('checkbox', {name: SETTING, exact: true});
    await loc(page, 'Metadata: the "Competing Interests" box', box);
    const wasTicked = await box.isChecked();
    await box.check();
    const form = panel.locator('form').first();
    const saved = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/contexts\/\d+/.test(r.url()), {timeout: T});
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await saved;
    const shown = await form.locator('.pkpFormPage__status', {hasText: 'Saved'}).waitFor({timeout: T}).then(() => 'Saved').catch(() => null);
    return {wasTicked, save: r.status(), shown, ticked: await box.isChecked()};
}

/** The answers of the Review step's check and of the final submit (`…/submissions/{id}/submit`), in order. */
function watchSubmitChecks(page) {
    const seen = [];
    page.on('response', async (r) => {
        if (!/\/submissions\/\d+\/submit(\?|$)/.test(r.url())) return;
        let body = null;
        try { body = await r.text(); } catch (e) { /* gone */ }
        seen.push({sent: flat(r.request().postData(), 200), status: r.status(), body: flat(body, 300)});
    });
    return seen;
}

/** Type into a rich-text box by its control id, replacing what it holds. */
async function typeRich(page, id, text) {
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text);
}

/** "Make a Submission": title, section when offered, the boxes, "Begin Submission". Returns the id. */
async function beginSubmission(page, app, {title, section}) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/submission`));
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await typeRich(page, 'startSubmission-title-control', title);
    if (section) {
        const r = page.getByRole('radio', {name: section, exact: true});
        if (await r.count()) await r.check();
    }
    const en = page.getByRole('radio', {name: 'English', exact: true});
    if (await en.count()) await en.check();
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name});
        if (await b.count()) await b.check();
    }
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000});
    await page.locator('.pkpSteps__step__label--current').waitFor({timeout: T});
    await idle(page);
    return Number(new URL(page.url()).searchParams.get('id'));
}

const footer = (page) => page.locator('.submissionWizard__footer');
const current = (page) => page.locator('.pkpSteps__step__label--current');
async function currentStep(page) { return flat(await current(page).innerText().catch(() => ''), 80).replace(/^\d+\s*/, ''); }

/** The footer's "Continue", then wait until the next rail step is current. */
async function pressContinue(page) {
    const labels = (await page.locator('.pkpSteps__step__label').allInnerTexts()).map((x) => flat(x).replace(/^\d+\s*/, ''));
    const next = labels[labels.indexOf(await currentStep(page)) + 1];
    await footer(page).getByRole('button', {name: 'Continue', exact: true}).click({timeout: 10_000});
    if (next) await current(page).filter({hasText: new RegExp(`${esc(next)}\\s*$`)}).waitFor({timeout: 10_000}).catch(() => {});
    await idle(page);
    await sleep(500);
}

/** Wait until "Checking your submission" has cleared on "Review". */
async function reviewChecked(page) {
    await page.locator('.submissionWizard__loadingReview').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
}

const contributorPanel = (page) => page.locator('.listPanel--contributor').first();

/** The open "Contributors" list: its rows as shown and any notice or error in the panel's step. */
async function readContributors(page) {
    await contributorPanel(page).waitFor({timeout: T});
    return {
        rows: (await contributorPanel(page).locator('li.listPanel__item').allInnerTexts()).map((x) => flat(x, 200)),
        complaints: (await page.locator('.pkpNotification:visible, .pkpFieldError:visible').allInnerTexts()).map((x) => flat(x, 200)),
    };
}

/** "Edit" on a contributor's row; returns the open window. */
async function openContributor(page, family) {
    await contributorPanel(page).locator('li.listPanel__item').filter({hasText: family}).first()
        .getByRole('button', {name: 'Edit', exact: true}).click();
    const d = page.getByRole('dialog', {name: 'Edit', exact: true}).last();
    await d.getByRole('button', {name: 'Save', exact: true}).waitFor({timeout: T});
    await page.locator(`#${STATEMENT_BOX}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, STATEMENT_BOX);
    await idle(page);
    return d;
}

/** The open contributor window's "Competing Interests" field: its text and what its box holds. */
async function readStatement(page, d) {
    const field = d.locator('.pkpFormField').filter({has: page.locator(`#${STATEMENT_BOX}_ifr`)}).first();
    return {
        field: flat(await field.innerText().catch(() => null), 400),
        box: flat(await page.frameLocator(`#${STATEMENT_BOX}_ifr`).locator('body').innerText().catch(() => null), 200),
    };
}

/** "Save" on the open contributor window: the request's status (null when none was sent), the errors, the window. */
async function saveContributor(page, d) {
    let status = null;
    const seen = (r) => { if (/\/contributors(\/\d+)?$/.test(r.url().split('?')[0]) && r.request().method() !== 'GET') status = r.status(); };
    page.on('response', seen);
    await d.getByRole('button', {name: 'Save', exact: true}).click();
    await sleep(1500);
    await idle(page).catch(() => {});
    page.off('response', seen);
    const open = await d.isVisible().catch(() => false);
    const out = {status, windowOpen: open, errors: [], foot: null};
    if (open) {
        out.errors = (await d.locator('.pkpFormField').filter({has: page.locator('.pkpFieldError')}).evaluateAll((els) => els.map((e) => `${(e.querySelector('.pkpFormFieldLabel, legend') || {}).innerText || ''} => ${(e.querySelector('.pkpFieldError') || {}).innerText || ''}`))).map((x) => flat(x, 250));
        out.foot = flat(await d.locator('.pkpFormPage__footer').last().innerText().catch(() => null), 200);
    }
    return out;
}

/**
 * From the step the wizard is on, every step as the rail orders them up to "Review" (3.5 opens on
 * "Details", main on "Upload Files"): a file, an abstract, `onContributors()` on "Contributors",
 * OMP's series, OPS's relation status. Leaves the wizard on "Review" with its check finished.
 */
async function toReview(page, app, {onContributors} = {}) {
    const w = WORDS[app.name];
    const ojs = app.name === 'ojs';
    const P = require(path.join(app.suiteDir, 'pages', ojs ? 'SubmissionWizardPage.js' : 'SubmissionWizardPages.js'));
    const out = {steps: []};
    for (let i = 0; i < 12; i++) {
        const step = await currentStep(page);
        out.steps.push(step);
        if (/(^|\s)Review$/.test(step)) break;
        if (step === 'Upload Files') {
            if (ojs) await new P.SubmissionWizardPage(page, app.contextPath).uploadFile();
            else if (app.name === 'omp') await P.uploadWizardFile(page, 'manuscript.txt');
            else await P.addGalleyFile(page, {label: 'PDF'});
        } else if (step === 'Details') {
            const id = 'titleAbstract-abstract-control-en';
            if (await page.locator(`#${id}_ifr`).count()) await typeRich(page, id, 'How dry regions use water.');
        } else if (step === 'Contributors') {
            out.contributors = await readContributors(page);
            if (onContributors) out.onContributors = await onContributors();
        } else if (step === 'For the Editors' && w.series) {
            await page.getByRole('radio', {name: w.series, exact: true}).check();
            await idle(page);
        } else if (step === 'For Readers' && app.name === 'ops') {
            await P.setRelationStatus(page);
        }
        await pressContinue(page);
    }
    await reviewChecked(page);
    return out;
}

/** "Review" as the author sees it: the problems banner, the "Contributors" panel, every complaint, "Submit". */
async function readReview(page) {
    const panel = page.locator('.submissionWizard__reviewPanel:visible').filter({has: page.locator('h3', {hasText: /^\s*Contributors\s*$/})});
    const submit = footer(page).getByRole('button', {name: 'Submit', exact: true});
    return {
        step: await currentStep(page),
        banner: flat(await page.locator('.submissionWizard__review_errors').innerText({timeout: 2000}).catch(() => null), 500),
        contributors: flat(await panel.first().innerText({timeout: 5000}).catch(() => null), 500),
        complaints: (await page.locator('.submissionWizard__reviewPanel .pkpNotification:visible, .submissionWizard__reviewPanel .pkpFieldError:visible').allInnerTexts()).map((x) => flat(x, 200)),
        submit: (await submit.count()) ? ((await submit.isEnabled()) ? 'enabled' : 'disabled') : 'absent',
    };
}

/** "Edit" on the Review step's "Contributors" panel: back to the "Contributors" step. */
async function backToContributors(page) {
    const panel = page.locator('.submissionWizard__reviewPanel:visible').filter({has: page.locator('h3', {hasText: /^\s*Contributors\s*$/})});
    await panel.first().getByRole('button', {name: 'Edit', exact: true}).click();
    await contributorPanel(page).waitFor({timeout: T});
    await idle(page);
    return currentStep(page);
}

/** The footer's "Submit" and its confirmation; when "Submit" is disabled nothing is pressed. */
async function submitIfOffered(page) {
    const submit = footer(page).getByRole('button', {name: 'Submit', exact: true});
    if (!(await submit.isEnabled({timeout: 10_000}).catch(() => false))) return {pressed: false};
    for (const b of await page.locator('.submissionWizard__stepForm input[type="checkbox"]:visible').all()) await b.check();
    await submit.click({timeout: 20_000});
    const dialog = page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Submit', exact: true})}).last();
    await dialog.waitFor({timeout: T});
    await dialog.getByRole('button', {name: 'Submit', exact: true}).click();
    const heading = page.getByRole('heading', {name: 'Submission complete'});
    const complete = await heading.waitFor({timeout: T}).then(() => true).catch(() => false);
    await idle(page);
    return {pressed: true, complete};
}

/** As an editor: the submission's workflow, Publication › "Contributors". */
async function openWorkflowContributors(page, app, id, pub) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=publication_${pub}_contributors`));
    await idle(page);
    if (!(await contributorPanel(page).isVisible().catch(() => false))) {
        const links = page.locator('[role="dialog"]:visible').first().getByRole('link', {name: 'Contributors', exact: true});
        if (await links.count()) await links.last().click();
        await contributorPanel(page).waitFor({timeout: T});
    }
    await idle(page);
    await sleep(500);
}

/**
 * As an editor: the submission's "Title & Abstract", "Schedule For Publication" (OMP "Publish", OPS "Post"). Reads what the windows say
 * before the item is published, fills the required version details and "Don't Assign To An Issue" (OJS),
 * confirms. Returns the texts and the publish request's status.
 */
async function publish(page, app, id, pub, snap) {
    const out = {windows: []};
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=publication_${pub}_titleAbstract`));
    await idle(page);
    const word = app.name === 'ops' ? 'Post' : 'Publish'; // the confirmation's button
    const button = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: /^(Schedule For Publication|Publish|Post)$/});
    await button.first().waitFor({timeout: T});
    await sleep(1500);
    await button.first().click();
    const confirm = page.getByRole('dialog').filter({hasText: /Are you sure you want to (publish this|post this|make this catalog entry public)/}).last();
    const panel = page.locator('[data-cy="active-modal"], [role=dialog]').filter({hasText: 'Review Publishing Details'}).last();
    await confirm.or(panel).first().waitFor({timeout: T});
    await idle(page);
    await sleep(2000);
    if (!(await confirm.isVisible().catch(() => false))) {
        out.windows.push(flat(await panel.innerText(), 1500));
        const stage = panel.locator('select[name="versionStage"]');
        if (await stage.count()) await stage.selectOption('VoR');
        const minor = panel.locator('select[name="versionIsMinor"]');
        if (await minor.count()) await minor.selectOption('false');
        const none = panel.getByRole('radio', {name: "Don't Assign To An Issue"});
        if (await none.count()) await none.check();
        await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
        await confirm.waitFor({timeout: T});
        await idle(page);
    }
    out.windows.push(flat(await confirm.innerText(), 1000));
    await snap('publish-window', out);
    const answered = page.waitForResponse((r) => /\/publications\/\d+\/publish/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await confirm.getByRole('button', {name: word, exact: true}).last().click();
    out.status = (await answered).status();
    await idle(page);
    return out;
}

/** The item's public page: its status, whether it mentions competing interests, its author list. */
async function readPublicPage(page, app, id) {
    const address = {ojs: 'article/view', omp: 'catalog/book', ops: 'preprint/view'}[app.name];
    const r = await page.goto(app.url(`/index.php/${app.contextPath}/${address}/${id}`));
    await idle(page);
    return {
        status: r.status(),
        title: flat(await page.title(), 120),
        mentions: /competing interest/i.test(await page.locator('body').innerText()),
        authors: flat(await page.locator('ul.authors, .authors').first().innerText().catch(() => null), 300),
    };
}

module.exports = {publish, readPublicPage, MANAGER, EDITOR, WORDS, STATEMENT_BOX, flat, requireStatement, watchSubmitChecks, typeRich, beginSubmission, toReview, readContributors, openContributor, readStatement, saveContributor, readReview, backToContributors, submitIfOffered, openWorkflowContributors};
