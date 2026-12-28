// Helpers of walk.js beside this file. Most are copied from the issue walks
// section-editor-submit-as-refused, wizard-refused-save-hangs-saving and
// wizard-refused-file-remove-hangs so this folder stands alone. Requiring this file runs nothing;
// every helper drives the screens a person uses.
const path = require('path');
const {idle, sql} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const PDF = path.join(__dirname, '..', '..', '..', '..', '..', 'apps', 'ojs', 'playwright', 'fixtures', 'files', 'article.pdf');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const WORDS = {
    ojs: {hosted: 'Hosted Journals', section: 'Articles', kind: 'Article Text', editor: 'Journal editor'},
    omp: {hosted: 'Hosted Presses', section: null, kind: 'Book Manuscript', editor: 'Press editor'},
};

/** As `admin`: Administration › "Hosted …" › "Settings wizard" › "Users" › "Edit User": tick and untick roles, "OK". Returns the user's row. */
async function setRoles(page, app, {username, tick = [], untick = []}) {
    const {HostedContextsPage, UserDetailsWindow} = require('../../../pages/UsersManagementPages.js');
    const hosted = new HostedContextsPage(page, {hostedLabel: WORDS[app.name].hosted});
    await hosted.gotoFromAdministration();
    await hosted.openSettingsWizard(app.contextPath);
    const grid = await hosted.openWizardTab('Users');
    await grid.search({text: username, includeNoRole: true});
    await grid.chooseAction(username, 'Edit User');
    const win = new UserDetailsWindow(page, 'Edit User');
    await win.expectOpen();
    for (const role of tick) await win.roleBox(role).check();
    for (const role of untick) await win.roleBox(role).uncheck();
    await win.pressOk();
    await win.expectClosed();
    await idle(page).catch(() => {});
    return (await grid.rowCells(username).catch(() => [])).join(' | ');
}

/** Profile › "Roles": tick a role for oneself, "Save". Returns the boxes offered. */
async function tickOwnRole(page, app, role) {
    const {ProfilePage} = require('../../../pages/ProfilePage.js');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/user/profile/roles`));
    await idle(page);
    const profile = new ProfilePage(page, app.contextPath);
    const labels = await profile.currentContextRoleLabels();
    await profile.roleBox(role).check();
    await profile.save();
    await idle(page);
    return labels;
}

/** Type into a rich-text box by its control id (replacing what it holds). */
async function typeRich(page, id, text) {
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text);
}

/** "Make a Submission": what the start page offers, the form filled (`as`: the "Submit As" role chosen, when it is offered), "Begin Submission". */
async function begin(page, app, title, as = null) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/submission`));
    await idle(page);
    const out = {heading: flat(await page.locator('h1').first().innerText().catch(() => null), 100)};
    const group = page.getByRole('group', {name: /^Submit As\b/});
    out.submitAs = (await group.count()) ? await group.locator('input[type="radio"]').evaluateAll((els) => els.map((e) => `${((e.closest('label') || {}).innerText || '').trim()}${e.checked ? ' (selected)' : ''}`)) : null;
    if (as && out.submitAs) await group.getByRole('radio', {name: as, exact: true}).check();
    await typeRich(page, 'startSubmission-title-control', title);
    const {section} = WORDS[app.name];
    if (section) await page.getByRole('radio', {name: section, exact: true}).check();
    const en = page.getByRole('radio', {name: 'English', exact: true});
    if (await en.count()) await en.check();
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name});
        if (await b.count()) await b.check();
    }
    const posted = page.waitForResponse((r) => r.request().method() === 'POST' && /\/api\/v1\/submissions(\?|$)/.test(r.url()), {timeout: T});
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    const r = await posted;
    out.status = r.status();
    if (r.status() >= 400) { out.answer = await r.json().catch(() => null); return out; }
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: 45_000});
    await current(page).waitFor({timeout: T});
    await idle(page);
    out.id = Number(new URL(page.url()).searchParams.get('id'));
    out.step = await currentStep(page);
    return out;
}

const current = (page) => page.locator('.pkpSteps__step__label--current');
const currentStep = async (page) => flat(await current(page).innerText({timeout: 5000}).catch(() => ''), 80).replace(/^\d+\s*/, '');
const footer = (page) => page.locator('.submissionWizard__footer');
const panel = (page) => page.locator('.submissionFilesListPanel');

/** Press the footer's "Continue" and wait up to 10 s for another step to be current. Returns the step reached. */
async function pressContinue(page) {
    const before = await currentStep(page);
    await footer(page).getByRole('button', {name: 'Continue', exact: true}).click({timeout: 10_000});
    const until = Date.now() + 10_000;
    while (Date.now() < until && (await currentStep(page)) === before) await sleep(200);
    await idle(page).catch(() => {});
    return currentStep(page);
}

/** From wherever the wizard is: "Upload Files" (3.5 opens on "Details"). */
async function toUploadFiles(page) {
    await current(page).waitFor({timeout: T});
    for (let i = 0; i < 3 && (await currentStep(page)) !== 'Upload Files'; i++) {
        const inList = page.locator('.pkpSteps').getByRole('button', {name: /Upload Files/}).first();
        if (await inList.count()) await inList.click(); else await pressContinue(page);
        await sleep(500);
        await idle(page).catch(() => {});
    }
    await panel(page).waitFor({timeout: T});
}

/** Every window open now, its text on one line. */
const dialogs = (page) => page.evaluate(() => [...document.querySelectorAll('[role="dialog"]')]
    .filter((d) => d.getClientRects().length && getComputedStyle(d).visibility !== 'hidden')
    .map((d) => d.innerText.replace(/\s+/g, ' ').trim().slice(0, 500)).filter(Boolean)).catch(() => []);

/** Do `act`, wait, and report the API answers it brought, the windows open after it and the files panel's text. */
async function watched(page, act, ms = 3000) {
    const calls = [];
    const on = async (r) => {
        const q = r.request();
        if (!/\/api\/v1\/|\$\$\$call\$\$\$/.test(r.url())) return;
        const row = {method: q.headers()['x-http-method-override'] || q.method(), path: r.url().replace(/^https?:\/\/[^/]+/, ''), status: r.status()};
        calls.push(row);
        if (r.status() >= 400) row.body = flat(await r.text().catch(() => null), 400);
    };
    page.on('response', on);
    let threw = null;
    try { await act(); } catch (e) { threw = flat(e.message, 300); }
    await sleep(ms);
    await idle(page).catch(() => {});
    page.off('response', on);
    const p = panel(page);
    return {
        ...(threw ? {threw} : {}),
        calls: calls.filter((c) => c.method !== 'GET' || c.status >= 400),
        dialogs: await dialogs(page),
        panel: (await p.count()) && (await p.isVisible()) ? flat(await p.innerText().catch(() => null)) : null,
        footer: flat(await footer(page).innerText({timeout: 2000}).catch(() => null), 200),
    };
}

/** "Add File" with the suites' small PDF, "article.pdf". */
async function addFile(page) {
    const add = panel(page).getByRole('button', {name: 'Add File', exact: true}).first();
    const [chooser] = await Promise.all([page.waitForEvent('filechooser', {timeout: T}), add.click()]);
    await chooser.setFiles(PDF);
    await page.locator('.listPanel__item--submissionFile').first().waitFor({timeout: T});
}

const fileButton = (page, name) => page.locator('.listPanel__item--submissionFile').first().getByRole('button', {name, exact: true});

/** Close whatever windows are open by their own "OK" or "Close". */
async function closeDialogs(page) {
    for (let i = 0; i < 4 && (await dialogs(page)).length; i++) {
        const top = page.getByRole('dialog').last();
        const b = top.getByRole('button', {name: /^(OK|Close|No)$/}).first();
        if (!(await b.count())) break;
        await b.click({timeout: 5000}).catch(() => {});
        await sleep(700);
    }
}

/** From "Upload Files" on: "Continue" step by step, an abstract on "Details", OMP's first series; the Review step's problems and "Submit". */
async function toReview(page) {
    const steps = [];
    for (let i = 0; i < 9; i++) {
        const step = await currentStep(page);
        steps.push(step);
        if (step === 'Review') break;
        if (step === 'Details' && (await page.locator('#titleAbstract-abstract-control-en_ifr').count())) await typeRich(page, 'titleAbstract-abstract-control-en', 'An abstract.');
        await pressContinue(page);
        const open = await dialogs(page);
        if (open.length) { steps.push({dialogs: open}); await closeDialogs(page); }
    }
    await page.locator('.submissionWizard__loadingReview').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
    const submit = footer(page).getByRole('button', {name: 'Submit', exact: true});
    return {
        steps,
        problems: flat(await page.locator('.submissionWizard__review_errors').innerText({timeout: 3000}).catch(() => ''), 600),
        files: flat(await page.locator('.submissionWizard__reviewPanel').filter({hasText: 'Files'}).first().innerText({timeout: 3000}).catch(() => null), 500),
        submit: (await submit.count()) ? ((await submit.isDisabled()) ? 'disabled' : 'enabled') : 'absent',
    };
}

/** "Submit", then "Submit" in the question. Returns the heading reached. */
async function submit(page) {
    await footer(page).getByRole('button', {name: 'Submit', exact: true}).click({timeout: 10_000});
    await sleep(800);
    await page.getByRole('dialog').getByRole('button', {name: 'Submit', exact: true}).last().click({timeout: 10_000});
    const done = page.getByRole('heading', {name: 'Submission complete'});
    await done.waitFor({timeout: 45_000});
    return flat(await done.innerText());
}

/** Read only: the role each participant of the submission was assigned in, and the user's roles in the context. */
function stored(app, username, id) {
    const name = (col) => `(select setting_value from user_group_settings s where s.user_group_id = ${col} and s.setting_name = 'name' and s.locale = 'en')`;
    return {
        assignedAs: id ? sql(app, `select u.username || ': ' || ${name('sa.user_group_id')} from stage_assignments sa join users u on u.user_id = sa.user_id where sa.submission_id = ${Number(id)} and u.username = '${username}'`) : null,
        roles: sql(app, `select string_agg(${name('uug.user_group_id')}, ', ' order by uug.user_group_id) from user_user_groups uug join users u on u.user_id = uug.user_id where u.username = '${username}' and (uug.date_end is null or uug.date_end > now())`),
    };
}

module.exports = {T, sleep, flat, WORDS, setRoles, tickOwnRole, begin, currentStep, pressContinue, toUploadFiles, dialogs, watched, addFile, fileButton, closeDialogs, toReview, submit, stored, panel};
