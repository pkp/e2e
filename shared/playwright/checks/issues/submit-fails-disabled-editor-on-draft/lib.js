// Helpers of the walk for docs/issues/U21-A34-submit-fails-disabled-editor-on-draft.md (spec U21, register A34).
// Requiring this file runs nothing. Every helper drives the screens a person uses: the start form and the
// submission wizard, the dashboard's lists, the workflow's Participants "Assign" window, Settings › Users &
// Roles › "Disable User", the "Activity Log", the "Tasks" window; plus the read of a mailbox.
// Copied, with small changes: the participants helpers from ../typed-participant-message-not-sent/lib.js,
// `disableUser` from the walk of the closed pkp-e2e#1251, the wizard's helpers
// from checks/U21/I1-1223/i1.js, `setCopyrightNotice` from ../copyright-agreed-log-raw-placeholder/lib.js.
const path = require('path');
const {idle, screen} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 45_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per-app words and dataset users (docs/process/dataset.md). */
const WORDS = {
    ojs: {author: 'ccorino', section: 'Articles', role: 'Section editor', submission: 'workflow_1'},
    omp: {author: 'aclark', section: null, role: 'Series editor', submission: 'workflow_1'},
    ops: {author: 'ccorino', section: null, role: 'Moderator', submission: 'workflow_5'},
};
const COMMENTS = 'commentsForTheEditors-commentsForTheEditors-control';
const base = (app) => `/index.php/${app.contextPath}/en`;
const wiz = (app) => require(path.join(app.suiteDir, 'pages', app.name === 'ojs' ? 'SubmissionWizardPage.js' : 'SubmissionWizardPages.js'));

const footer = (page) => page.locator('.submissionWizard__footer');
const currentStep = async (page) => flat(await page.locator('.pkpSteps__step__label--current').innerText().catch(() => ''), 80).replace(/^\d+\s*/, '');
const footerButtons = (page) => footer(page).locator('button').evaluateAll((bs) => bs.map((b) => `${b.innerText.trim()}${b.disabled ? ' (disabled)' : ''}`)).catch(() => []);
const problems = async (page) => flat(await page.locator('.submissionWizard__review_errors').innerText({timeout: 2000}).catch(() => ''), 300);

async function typeRich(page, id, text) {
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text);
}

/** "Make a Submission": the title, the section, English, the boxes, "Begin Submission", then "Save for Later". Returns the id. */
async function beginAndLeave(page, app, title) {
    await page.goto(app.url(`${base(app)}/submission`));
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await typeRich(page, 'startSubmission-title-control', title);
    for (const name of ['English', WORDS[app.name].section].filter(Boolean)) {
        const r = page.getByRole('radio', {name, exact: true});
        if (await r.count()) await r.check();
    }
    for (const name of [/meets all of these requirements/, /agree to have my data collected/]) {
        const b = page.getByRole('checkbox', {name});
        if (await b.count()) await b.check();
    }
    const monograph = page.getByRole('radio', {name: /^Monograph/});
    if ((await monograph.count()) && !(await monograph.isChecked())) await monograph.check();
    await page.getByRole('button', {name: 'Begin Submission'}).click();
    await page.waitForURL(/[?&]id=\d+/, {waitUntil: 'commit', timeout: T});
    await page.locator('.pkpSteps__step__label--current').waitFor({timeout: T});
    await idle(page);
    const id = Number(new URL(page.url()).searchParams.get('id'));
    await page.getByRole('button', {name: 'Save for Later', exact: true}).last().click();
    await page.getByRole('heading', {name: 'Saved for Later'}).waitFor({timeout: T});
    return id;
}

const rows = (page, title) => page.getByRole('row').filter({hasText: title});

/** A view of the editorial dashboard, or of My Submissions, searched by the title. Returns the row's text or null. */
async function findRow(page, app, list, title) {
    await page.goto('about:blank');
    await page.goto(app.url(`${base(app)}/dashboard/${list}`));
    await idle(page);
    const box = page.getByRole('searchbox').or(page.getByPlaceholder(/Search submissions/)).last();
    await box.fill(title);
    await box.press('Enter');
    await sleep(1500);
    await idle(page);
    await sleep(700);
    return (await rows(page, title).count()) ? flat(await rows(page, title).first().innerText(), 300) : null;
}

/** From My Submissions (or the list named), the row's "Complete submission"; the wizard, on its first step. */
async function resumeDraft(page, app, title, list = 'mySubmissions?currentViewId=active') {
    const row = await findRow(page, app, list, title);
    const press = rows(page, title).first().getByRole('button', {name: 'Complete submission'}).or(rows(page, title).first().getByRole('link', {name: 'Complete submission'}));
    await press.first().click();
    await page.locator('.pkpSteps__step__label--current').waitFor({timeout: T});
    await idle(page);
    return row;
}

/** Every step of the wizard to "Review": a file, an abstract, the comments, a preprint's relation status. */
async function fillToReview(page, app, comments) {
    const X = wiz(app), out = {steps: []};
    for (let i = 0; i < 9; i++) {
        const step = await currentStep(page);
        out.steps.push(step);
        if (/(^|\s)Review$/.test(step)) break;
        if (await page.locator('#titleAbstract-abstract-control-en_ifr').isVisible().catch(() => false)) await typeRich(page, 'titleAbstract-abstract-control-en', 'An abstract.');
        if (step === 'Upload Files') {
            if (app.name === 'ojs') await new X.SubmissionWizardPage(page, app.contextPath).uploadFile();
            else if (app.name === 'omp') await X.uploadWizardFile(page, 'manuscript.txt');
            else await X.addGalleyFile(page, {label: 'PDF'});
        }
        if (await page.locator(`#${COMMENTS}_ifr`).isVisible().catch(() => false)) {
            out.commentStep = step;
            out.commentLabel = flat(await page.locator(`label[for="${COMMENTS}"], #commentsForTheEditors-commentsForTheEditors-label`).first().innerText().catch(() => null), 100);
            await typeRich(page, COMMENTS, comments);
        }
        const relation = page.getByRole('radio', {name: 'This preprint has not been published elsewhere.'});
        if (app.name === 'ops' && (await relation.isVisible().catch(() => false))) await relation.check();
        await footer(page).getByRole('button', {name: 'Continue', exact: true}).click();
        await sleep(1200);
        await idle(page);
    }
    await page.locator('.submissionWizard__loadingReview').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    out.problems = await problems(page);
    return out;
}

/** "Submit", then "Submit" in the question: the answer of the request, and what the page shows. */
async function submit(page) {
    const out = {};
    await footer(page).getByRole('button', {name: 'Submit', exact: true}).click();
    const dlg = page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Submit', exact: true})}).last();
    await dlg.waitFor({timeout: 20_000});
    out.question = flat(await dlg.innerText(), 300);
    const answer = page.waitForResponse((r) => /\/submissions\/\d+\/submit/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null);
    await dlg.getByRole('button', {name: 'Submit', exact: true}).click();
    const r = await answer;
    out.request = r && `${r.request().method()} ${new URL(r.url()).pathname}`;
    out.status = r && r.status();
    if (r && r.status() >= 400) out.answer = flat(await r.text().catch(() => null), 500);
    await page.getByRole('heading', {name: 'Submission complete'}).waitFor({timeout: 10_000}).catch(() => {});
    await idle(page);
    out.complete = (await page.getByRole('heading', {name: 'Submission complete'}).count()) > 0;
    out.step = await currentStep(page);
    out.problems = await problems(page);
    out.footer = await footerButtons(page);
    return out;
}

// ---- the workflow and its Participants panel
const column = (page) => page.locator('[data-cy="workflow-secondary-items"]');
const assignWin = (page) => page.getByRole('dialog').filter({has: page.locator('select[name="filterUserGroupId"]')}).last();

/** The workflow by its address, on the stage. */
async function openWorkflow(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`${base(app)}/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=${WORDS[app.name].submission}`));
    await idle(page);
    await column(page).waitFor({timeout: 30_000});
    await idle(page);
    await sleep(800);
}

/** The "Participants" rows as text. */
const participants = (page) => column(page).locator('li').filter({has: page.locator('button')})
    .evaluateAll((items) => items.map((li) => li.innerText.split('\n').map((s) => s.trim()).filter((s) => s && !/More Actions$/.test(s)).join(' | ')));

/** The stage's discussions panel, as text. */
async function discussions(page) {
    const text = flat((await screen(page)).text.dialog, 4000) || '';
    const i = text.search(/Discussions/);
    return i < 0 ? null : text.slice(i, i + 600);
}

/** On the open workflow, "Assign": the role, "Search", the person, "OK". */
async function assign(page, role, person) {
    await column(page).getByRole('button', {name: 'Assign', exact: true}).click();
    const win = assignWin(page);
    await win.locator('select[name="filterUserGroupId"]').waitFor({timeout: 30_000});
    await idle(page);
    await win.locator('input[name="userId"]').first().waitFor({timeout: 20_000}).catch(() => {});
    await win.locator('select[name="filterUserGroupId"]').selectOption({label: role});
    await idle(page);
    const listed = page.waitForResponse((r) => /fetchGrid|fetch-grid/i.test(r.url()), {timeout: 15_000}).catch(() => null);
    await win.getByRole('button', {name: 'Search', exact: true}).click();
    await listed;
    await idle(page);
    await sleep(400);
    await win.getByRole('row').filter({hasText: person}).locator('input[name="userId"]').first().check();
    await idle(page);
    await sleep(400);
    const saved = page.waitForResponse((r) => /save-?participant/i.test(r.url()), {timeout: 30_000}).catch(() => null);
    await win.locator('form').getByRole('button', {name: 'OK', exact: true}).last().click();
    const r = await saved;
    await win.waitFor({state: 'detached', timeout: 8000}).catch(() => {});
    await idle(page);
    return r && r.status();
}

/** Settings › Users & Roles › "Users": the person's menu, "Disable User", "OK". */
async function disableUser(page, app, name) {
    const {UsersListPage, DisableUserWindow, afterWindowClose} = require('../../../pages/UsersManagementPages.js');
    const list = new UsersListPage(page, app.contextPath);
    await list.goto();
    await list.search(name);
    const row = list.row(name).first();
    await row.waitFor({timeout: T});
    await list.chooseAction(row, 'Disable User');
    const win = new DisableUserWindow(page, `Disable ${name}`);
    await win.expectForm();
    await win.ok();
    await afterWindowClose(page);
    await idle(page).catch(() => {});
    return {disabledIcon: await list.disabledIcon(list.row(name).first()).count()};
}

/** The same list: the person's menu, "Enable User", "OK". */
async function enableUser(page, app, name) {
    const {UsersListPage, afterWindowClose} = require('../../../pages/UsersManagementPages.js');
    const list = new UsersListPage(page, app.contextPath);
    await list.goto();
    await list.search(name);
    const row = list.row(name).first();
    await row.waitFor({timeout: T});
    if (!(await list.disabledIcon(row).count())) return {already: true};
    await list.chooseAction(row, 'Enable User');
    const win = page.getByRole('dialog', {name: /^Enable/}).last();
    await win.getByRole('button', {name: 'OK', exact: true}).click();
    await win.waitFor({state: 'detached', timeout: T}).catch(() => {});
    await afterWindowClose(page);
    await idle(page).catch(() => {});
    return {disabledIcon: await list.disabledIcon(list.row(name).first()).count()};
}

/** As the signed-in manager: Settings › Workflow › "Submission" › "Author Guidance", the "Copyright Notice", "Save". */
async function setCopyrightNotice(page, app, text) {
    const {WorkflowSubmissionSettings} = require('../../../pages/SubmissionIntakePages.js');
    const p = new WorkflowSubmissionSettings(page, app.contextPath, {locale: 'en'});
    await p.goto('Author Guidance');
    await p.guidance.type('Copyright Notice', text);
    await p.guidance.pressSave();
    await p.guidance.savedStatus.waitFor({timeout: T});
    await idle(page);
    return p.guidance.text('Copyright Notice');
}

/** The open workflow's "Activity Log": the text of its rows. */
async function activityLog(page) {
    await page.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
    await sleep(2500);
    await idle(page);
    const text = flat((await screen(page)).text.dialog, 4000) || '';
    return text.slice(text.search(/Date User Event|DATE USER EVENT/i));
}

/** The "Tasks" window's rows that hold `words`. */
async function tasks(page, words) {
    const {TasksPanel} = require('../../../pages/NotificationsPages.js');
    const p = new TasksPanel(page);
    await p.open();
    await sleep(800);
    return (await p.rowTexts()).map((x) => flat(x, 300)).filter((x) => words.some((w) => x.includes(w)));
}

/** Every email since `since` to a dataset user that holds one of `words` or names this install: [{subject, from, start}]. */
async function mails(app, username, since, words) {
    const res = await app.mail._search({to: `${username}@mailinator.com`, since}).catch(() => ({messages: []}));
    const out = [];
    for (const m of (res.messages || []).slice().reverse()) {
        const full = await app.mail.fullMessage(m.ID);
        const body = `${full.Text || ''} ${full.HTML || ''}`;
        if (words.some((w) => body.includes(w) || (m.Subject || '').includes(w)) || body.includes(new URL(app.baseURL).host)) out.push({subject: m.Subject, from: m.From && m.From.Name, start: flat(full.Text, 140)});
    }
    return out;
}

module.exports = {WORDS, T, sleep, flat, base, beginAndLeave, findRow, resumeDraft, rows, fillToReview, submit, problems, footer, footerButtons, currentStep, openWorkflow, participants, discussions, assign, disableUser, enableUser, setCopyrightNotice, activityLog, tasks, mails};
