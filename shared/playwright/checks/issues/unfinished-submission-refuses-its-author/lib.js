// Helpers of draft33.js, carry.js and walk.js (docs/issues/pkp-lib-12030-*.md).
// Requiring this file runs nothing. The wizard helpers are copied from
// checks/issues/wizard-refused-save-hangs-saving/lib.js and wizard-reload-opens-first-step/lib.js.
const path = require('path');
const {idle, sql} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const TAG = 'lt23b';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const PDF = path.join(__dirname, '../../../../../apps/ojs/playwright/fixtures/files/article.pdf');

/** Per-app words: the author, the main file's type, an author of a submission already sent in, the author's own page. */
const WORDS = {
    ojs: {author: 'ccorino', section: 'Articles', genre: 'Article Text', sent: {user: 'cmontgomerie', id: 4}},
    omp: {author: 'aclark', section: null, genre: 'Book Manuscript', sent: {user: 'bbarnetson', id: 3}},
    ops: {author: 'ckwantes', section: 'Preprints', genre: null, sent: {user: 'ccorino', id: 1}},
};
const TITLE = {upgrade: `Unfinished ${TAG} upgrade`, role: `Unfinished ${TAG} role`};

const footer = (page) => page.locator('.submissionWizard__footer');
const current = (page) => page.locator('.pkpSteps__step__label--current');
const currentStep = async (page) => flat(await current(page).innerText({timeout: 5000}).catch(() => ''), 80);

/** Type into a rich-text box by its control id, replacing what it holds. */
async function typeRich(page, id, text) {
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text);
}

/** "Make a Submission": title, section, boxes, "Begin Submission". Returns the id. */
async function beginSubmission(page, app, title) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/submission`));
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await typeRich(page, 'startSubmission-title-control', title);
    for (const name of [WORDS[app.name].section, 'English']) {
        const r = name && page.getByRole('radio', {name, exact: true});
        if (r && (await r.count())) await r.check();
    }
    const type = page.getByRole('radio', {name: /^Monograph/});
    if (await type.count()) await type.first().check();
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name});
        if (await b.count()) await b.check();
    }
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000});
    await current(page).waitFor({timeout: T});
    await idle(page);
    return Number(new URL(page.url()).searchParams.get('id'));
}

/** "My Submissions", the draft's row, "Complete submission". */
async function completeSubmission(page, app, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/mySubmissions`));
    await idle(page);
    const row = page.getByRole('row').filter({has: page.getByRole('cell', {name: String(id), exact: true})});
    await row.first().waitFor({timeout: T});
    const rowText = flat(await row.first().innerText(), 200);
    await row.first().getByRole('button', {name: 'Complete submission', exact: true}).click({timeout: 10_000});
    await page.waitForURL(/\/submission\?id=\d+/, {timeout: T});
    await current(page).waitFor({timeout: T});
    await idle(page);
    return {rowText, step: await currentStep(page)};
}

/** Press a rail step already reached, showing the hidden ones first when the rail is collapsed. */
async function railTo(page, name) {
    const controls = page.locator('.pkpSteps--collapsed .pkpSteps__controls button');
    if (await controls.count()) await controls.first().click().catch(() => {});
    const pill = page.locator('button.pkpSteps__step__label').filter({hasText: new RegExp(`${esc(name)}\\s*$`)});
    if (await pill.count()) await pill.first().click({timeout: 5000}).catch(() => {});
    await sleep(500);
    return currentStep(page);
}

/** Get to the step by its rail pill, or by "Continue" when it is not reached yet. */
async function gotoStep(page, name) {
    const at = async () => new RegExp(`${esc(name)}$`).test(await currentStep(page));
    if (await at()) return currentStep(page);
    await railTo(page, name);
    for (let i = 0; i < 5 && !(await at()); i++) {
        await footer(page).getByRole('button', {name: 'Continue', exact: true}).click({timeout: 10_000}).catch(() => {});
        await sleep(1500);
    }
    return currentStep(page);
}

/** Press "Continue", then what the page says: footer line, notices, open dialogs. */
async function pressContinue(page) {
    await footer(page).getByRole('button', {name: 'Continue', exact: true}).click({timeout: 10_000});
    await sleep(4000);
    return readPage(page);
}

/** "Upload Files": the PDF under the main file type (a press or journal; a preprint server has no such list). */
async function uploadFile(page, app) {
    const genre = WORDS[app.name].genre;
    if (!genre) return null;
    await gotoStep(page, 'Upload Files');
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByRole('button', {name: 'Add File', exact: true}).click()]);
    await chooser.setFiles(PDF);
    await page.getByRole('button', {name: genre, exact: true}).click({timeout: T});
    const row = page.locator('.listPanel__item--submissionFile').first();
    await row.getByText(genre).waitFor({timeout: T});
    await idle(page);
    return flat(await row.innerText(), 120);
}

/** "Submit" and its confirmation; returns the heading the page ends on. */
async function submit(page) {
    const agree = page.getByRole('checkbox', {name: /I agree to the copyright statement/});
    if (await agree.count()) await agree.check();
    await footer(page).getByRole('button', {name: 'Submit', exact: true}).click({timeout: 10_000});
    const dialog = page.getByRole('dialog').filter({hasText: 'will be submitted to'});
    await dialog.getByRole('button', {name: 'Submit', exact: true}).click({timeout: T});
    await page.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: 45_000});
    return 'Submission complete';
}

/** The author's own "Title & Abstract" page of a submission already sent in: is there a "Save", can it be pressed? */
async function readSent(page, app, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/mySubmissions?workflowSubmissionId=${id}`));
    await idle(page);
    const dialog = page.getByRole('dialog').first();
    await dialog.waitFor({timeout: T});
    await dialog.getByText('Title & Abstract', {exact: true}).first().click({timeout: T});
    await page.locator('[id^="titleAbstract-abstract-control-en"]').first().waitFor({state: 'attached', timeout: T});
    await idle(page);
    await sleep(2000);
    const save = dialog.getByRole('button', {name: 'Save', exact: true});
    return {id, stored: flag(app, id), saveButtons: await save.count(), enabled: (await save.count()) ? await save.first().isEnabled() : null};
}

async function readPage(page) {
    return {
        step: await currentStep(page),
        footer: flat(await page.locator('.submissionWizard__lastSaved').innerText({timeout: 1500}).catch(() => null), 120),
        dialogs: (await page.getByRole('dialog').allInnerTexts().catch(() => [])).map((t) => flat(t, 300)),
        notices: (await page.locator('.app__notifications .pkpNotification').allInnerTexts().catch(() => [])).map((t) => flat(t, 200)),
    };
}

/** Answer the wizard's "Error" window. */
async function closeError(page) {
    const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true});
    if (await ok.count()) await ok.last().click({timeout: 5000}).catch(() => {});
    await sleep(700);
}

/** As a manager: Settings › Users & Roles › "Roles" › "Author" › "Edit", set the metadata box, "OK". */
async function setAuthorBox(page, app, on) {
    const {RoleOptionsForm} = require('../../../pages/StageParticipantsPages.js');
    const form = new RoleOptionsForm(page, app.contextPath);
    await form.gotoRoles();
    // the row whose role name is "Author" (its permission level reads "Author" on other rows too)
    const row = page.locator('#roleGridContainer tbody tr.gridRow').filter({has: page.locator('[id$="-name"] .label', {hasText: /^\s*Author\s*$/})});
    await row.locator('a.show_extras').click({timeout: T});
    const rowId = await row.getAttribute('id');
    await page.locator(`tr[id="${rowId}"] + tr.row_controls, tr[id="${rowId}-control-row"]`).first().getByRole('link', {name: 'Edit', exact: true}).click({timeout: T});
    await form.permitMetadataEditBox().waitFor({state: 'attached', timeout: T});
    await idle(page);
    const was = await form.permitMetadataEditBox().isChecked();
    if (was !== on) await form.permitMetadataEditBox().setChecked(on);
    await form.save();
    return {was, now: on};
}

/** The author's stored assignment on a submission, for Evidence. */
const flag = (app, id) => sql(app, `select sa.can_change_metadata || '|' || s.submission_progress from stage_assignments sa join submissions s on s.submission_id = sa.submission_id join user_groups ug on ug.user_group_id = sa.user_group_id where ug.role_id = 65536 and s.submission_id = ${Number(id)}`);

module.exports = {uploadFile, submit, readSent, T, TAG, PDF, WORDS, TITLE, sleep, flat, footer, currentStep, typeRich, beginSubmission, completeSubmission, gotoStep, railTo, pressContinue, readPage, closeError, setAuthorBox, flag};
