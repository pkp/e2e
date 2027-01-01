// Helpers of walk.js (issue report docs/issues/pkp-lib-13211-upgraded-from-ojs2-review-complete-raw-codes.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses, or reads a mailbox. Copied and cut
// from ../signature-keeps-old-variable-after-upgrade/lib.js, ../emptied-review-text-kept-after-save/lib.js and
// ../internal-round-revised-files-not-carried/lib.js.
const path = require('path');
const {idle, screen, record, shot} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const WHO = {author: 'lr0101dauthor', editor: 'lr0101deditor', reviewer: 'lr0101dreviewer'};

/** "New Submission" as the signed-in author, every step filled, "Submit". Returns the submission's id. */
async function submit(page, app, title) {
    const {expect} = require('@playwright/test');
    const O = new (require(path.join(app.suiteDir, 'pages', 'SubmissionWizardPage.js')).SubmissionWizardPage)(page, app.contextPath);
    const typeRich = async (id, text) => {
        await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
        await waitForEditorReady(page, id);
        await page.frameLocator(`#${id}_ifr`).locator('body').click();
        await page.keyboard.type(text);
    };
    await page.goto(app.url(`/index.php/${app.contextPath}/en/submission`));
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await typeRich('startSubmission-title-control', title);
    for (const name of ['Articles', 'English']) {
        const r = page.getByRole('radio', {name, exact: true});
        if (await r.count()) await r.check();
    }
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name});
        if (await b.count()) await b.check();
    }
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000});
    const current = page.locator('.pkpSteps__step__label--current');
    await current.waitFor({timeout: T});
    await idle(page);
    const id = Number(new URL(page.url()).searchParams.get('id'));
    for (let i = 0; i < 8; i++) {
        const step = flat(await current.innerText().catch(() => ''), 80).replace(/^\d+\s*/, '');
        if (/Review$/.test(step)) break;
        if (step === 'Upload Files') await O.uploadFile();
        if (step === 'Details' && (await page.locator('#titleAbstract-abstract-control-en_ifr').count())) await typeRich('titleAbstract-abstract-control-en', 'An abstract for the lr0101d walk.');
        await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click({timeout: 10_000});
        await idle(page);
        await sleep(700);
    }
    await page.locator('.submissionWizard__loadingReview').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    const problems = flat(await page.locator('.submissionWizard__review_errors').innerText({timeout: 2000}).catch(() => ''));
    if (problems) throw new Error(`the wizard's Review step: ${problems}`);
    await O.submitAndConfirm();
    await expect(page.getByRole('heading', {name: 'Submission complete'})).toBeVisible({timeout: T});
    return id;
}

/** The submission's workflow as the editor opens it, on its current stage. */
async function openWorkflow(page, app, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await page.locator('[data-cy="workflow-secondary-items"]').waitFor({timeout: T});
    await idle(page);
}

/** "Participants" › "Assign": the role, "Search", the person, "OK" (no message). */
async function assign(page, {role, person}) {
    await page.locator('[data-cy="workflow-secondary-items"]').getByRole('button', {name: 'Assign', exact: true}).click();
    const win = page.getByRole('dialog').filter({has: page.locator('select[name="filterUserGroupId"]')}).last();
    await win.locator('select[name="filterUserGroupId"]').selectOption({label: role});
    await idle(page);
    await win.getByRole('button', {name: 'Search', exact: true}).click();
    await sleep(800);
    await idle(page);
    await win.getByRole('row').filter({hasText: person}).locator('input[name="userId"]').first().check();
    await idle(page);
    await win.locator('form').getByRole('button', {name: 'OK', exact: true}).last().click();
    await win.waitFor({state: 'detached', timeout: 15_000});
    await idle(page);
}

/** "Send for Review", every page of the decision as it stands, "Record Decision". */
async function sendForReview(page) {
    await page.locator('[role="dialog"]:visible').first().locator('[data-cy="workflow-action-items"]').getByRole('button', {name: 'Send for Review', exact: true}).first().click();
    await page.waitForURL(/decision\/record/, {timeout: T});
    await idle(page);
    const rec = page.getByRole('button', {name: 'Record Decision', exact: true}).first();
    for (let n = 0; n < 6 && !(await rec.isVisible().catch(() => false)); n++) {
        await page.getByRole('button', {name: 'Continue', exact: true}).first().click();
        await idle(page);
        await sleep(600);
    }
    const done = page.waitForResponse((r) => /\/submissions\/\d+\/decisions/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await rec.click();
    return (await done).status();
}

/** "Add Reviewer", the person's "Select Reviewer", "Add Reviewer" with the window as it opens. */
async function addReviewer(page, name) {
    const {ReviewerRequestWindow, waitForRequestEditors} = require('../../../pages/ReviewerSuggestionPages.js');
    await page.locator('[data-cy="reviewer-manager"]').getByRole('button', {name: 'Add Reviewer', exact: true}).first().click();
    const panel = page.locator('.listPanel--selectReviewer').last();
    await panel.waitFor({timeout: T});
    await idle(page);
    await waitForRequestEditors(page).catch(() => {});
    await panel.locator('.listPanel__item').filter({hasText: name}).first().locator('button').filter({hasText: /Select Reviewer/}).click();
    const win = new ReviewerRequestWindow(page);
    await win.expectOpen();
    const r = await win.submit();
    await idle(page);
    return r.status();
}

/** The reviewer's whole review: "Accept Review, Continue to Step #2", "Continue to Step #3", a comment, the recommendation, "Submit Review", "OK". */
async function review(page, app, id, recommendation) {
    const {ReviewWizardPage} = require('../../../pages/ReviewerPages.js');
    const w = new ReviewWizardPage(page, app.contextPath);
    await page.goto(app.url(`/index.php/${app.contextPath}/en/reviewer/submission/${id}`));
    await w.expectOpen();
    await w.accept();
    await w.continueToStep3();
    await w.step3Form.waitFor({timeout: T});
    await page.waitForFunction(() => {
        const mce = window.tinyMCE || window.tinymce;
        return !!mce && ['comments', 'commentsPrivate'].every((n) => { const t = document.querySelector(`#reviewStep3Form textarea[name="${n}"]`); return t && mce.get(t.id) && mce.get(t.id).initialized; });
    }, undefined, {timeout: T});
    await w.typeComments('The lr0101d review.');
    const select = page.locator('#reviewStep3Form select[name="reviewerRecommendationId"], #reviewStep3Form select[name="recommendation"]').first();
    const offered = (await select.count()) ? (await select.locator('option').allTextContents()).map((s) => s.trim()) : null;
    if (offered) await select.selectOption({label: recommendation});
    await page.locator('#reviewStep3Form').getByRole('button', {name: 'Submit Review', exact: true}).click();
    await page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last().click();
    await page.getByRole('heading', {name: 'Review Submitted'}).first().waitFor({timeout: T});
    return {offered};
}

/** The messages to `to` that came after `since` and hold `words`: [{subject, from, text}]; the dataset's config runs queued jobs on page loads. */
async function letters(page, app, to, words, since, ms = 30_000) {
    for (const until = Date.now() + ms; ;) {
        const r = await app.mail._search({to, contains: words}).catch(() => ({messages: []}));
        const fresh = (r.messages || []).filter((m) => new Date(m.Created).getTime() >= since);
        if (fresh.length || Date.now() > until) {
            const out = [];
            for (const m of fresh) out.push({subject: m.Subject, from: m.From && `${m.From.Name} <${m.From.Address}>`, text: flat((await app.mail.fullMessage(m.ID)).Text, 900)});
            return out;
        }
        await page.goto(app.url(`/index.php/${app.contextPath}`)).catch(() => {});
        await idle(page).catch(() => {});
        await sleep(1500);
    }
}

/** The email's name on "Manage Emails" (`mailable.reviewCompleteNotifyEditors.name`). */
const EMAIL = 'Reviewer Commented Notify Editors';

/** Settings › Workflow › "Emails" › "Add and edit templates": the email's "Edit"; when it lists templates, the default one's "Edit". The window. */
async function openTemplate(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/manageEmails`));
    await idle(page);
    const item = page.locator('.manageEmails__listPanel .listPanel__item').filter({hasText: EMAIL}).first();
    await item.getByRole('button', {name: /^Edit/}).click();
    await idle(page);
    const dlg = page.getByRole('dialog').last();
    await dlg.waitFor({timeout: T});
    const inner = dlg.locator('.listPanel__item').first().getByRole('button', {name: /^Edit/});
    if (await inner.count()) await inner.click();
    await idle(page);
    await page.locator('iframe[id*="body-control-en"]').last().waitFor({timeout: T});
    await sleep(1200);
    return page.getByRole('dialog').last();
}

/** In the template's window: "Subject" and "Body" in English. */
async function readTemplate(page) {
    return page.evaluate(() => {
        const e = window.tinymce.get().find((x) => /body-control-en$/.test(x.id));
        const s = window.tinymce.get().find((x) => /subject-control-en$/.test(x.id)) || document.querySelector('input[name="subject-en"], [id$="subject-control-en"]');
        return {subject: s && (s.getContent ? s.getContent({format: 'text'}) : s.value), body: e && e.getContent({format: 'text'})};
    });
}

/** In the template's window: the "Body" typed anew, "Save". */
async function writeTemplate(page, text) {
    const dlg = page.getByRole('dialog').last();
    await page.frameLocator('iframe[id*="body-control-en"]').last().locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text);
    const saved = page.waitForResponse((r) => /\/emailTemplates/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await dlg.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await saved;
    await idle(page);
    return r.status();
}

module.exports = {T, sleep, flat, WHO, submit, openWorkflow, assign, sendForReview, addReviewer, review, letters, EMAIL, openTemplate, readTemplate, writeTemplate, screen, record, shot};
