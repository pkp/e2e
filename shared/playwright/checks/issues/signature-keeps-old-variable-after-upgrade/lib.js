// Helpers of sign34.js and walk.js (issue report docs/issues/pkp-lib-13356-signature-variable-raw-after-upgrade.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses, or reads a mailbox.
// The participant and wizard helpers are copies of ../typed-participant-message-not-sent/lib.js,
// ../section-editors-not-assigned-second-journal/lib.js and ../wizard-refused-save-hangs-saving/lib.js.
const path = require('path');
const {idle, screen, record, shot} = require('../../../probe');
const {waitForEditorReady} = require('../../../support/richtext.js');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const old34 = (app) => !!(app.line && /3_[34]/.test(app.line));
const SIGNATURE = 'emailSetup-emailSignature-control';

/** Per-app names of the steps: the old variable, the dataset's users, submissions and screen words. */
const WORDS = {
    ojs: {old: '{$journalName}', role: 'Section editor', id: 4, stage: 'workflow_1', title: 'Computer Skill Requirements', author: 'ccorino', section: 'Articles', series: null},
    omp: {old: '{$pressName}', role: 'Series editor', id: 3, stage: 'workflow_1', title: 'The Political Economy of Workplace Injury', author: 'aclark', section: null, series: 'Library & Information Studies'},
    ops: {old: '{$serverName}', role: 'Moderator', id: 1, stage: 'workflow_5', title: 'The influence of lactation', author: 'ccorino', section: 'Preprints', series: null},
};
const PERSON = 'Minoti Inoue';

/** Settings › Workflow › "Emails", with the "Signature" box ready. */
async function openSignature(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}${old34(app) ? '' : '/en'}/management/settings/workflow`));
    await idle(page);
    await page.locator('#emails-button').click();
    await waitForEditorReady(page, SIGNATURE);
    await idle(page);
}

/** The "Signature" box: its text as shown and its HTML. */
async function readSignature(page) {
    return page.evaluate((id) => {
        const e = window.tinymce.get(id);
        return {shown: e.getBody().innerText.replace(/\s+/g, ' ').trim(), html: e.getContent()};
    }, SIGNATURE);
}

/** The codes "Insert Content" offers beside "Signature"; the window is left open. */
async function openInsert(page) {
    await page.locator('#emails').getByRole('button', {name: 'Insert Content'}).first().click();
    const rows = page.locator('.insertContent__item:visible');
    await rows.first().waitFor({timeout: T});
    return rows;
}

/** "Insert Content", then "Insert" beside `code`. Returns the row's text. */
async function insertCode(page, code) {
    const rows = await openInsert(page);
    const row = rows.filter({hasText: code}).first();
    const text = flat(await row.innerText());
    await row.getByRole('button').first().click();
    await rows.first().waitFor({state: 'hidden', timeout: T});
    await sleep(600);
    return text;
}

/** "Signature" replaced by "lr0101a editorial office, <name code>, contact: {$contactName}", then "Save". */
async function writeSignature(page, app, code = WORDS[app.name].old) {
    const body = page.frameLocator(`#${SIGNATURE}_ifr`).locator('body');
    await body.click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type('lr0101a editorial office, ');
    const rows = [await insertCode(page, code)];
    await body.click();
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.type(', contact: ');
    rows.push(await insertCode(page, '{$contactName}'));
    const saved = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await page.locator('#emails').getByRole('button', {name: 'Save', exact: true}).click();
    const status = (await saved).status();
    await page.locator('#emails').getByText('Saved', {exact: true}).first().waitFor({timeout: T}).catch(() => {});
    return {rows, status, ...(await readSignature(page))};
}

// ---- "Participants" › "Assign"
const assignWin = (page) => page.getByRole('dialog').filter({has: page.locator('select[name="filterUserGroupId"]')}).last();

/** Open the submission's workflow on its stage and press "Assign": the window, its list ready. */
async function openAssign(page, app) {
    const w = WORDS[app.name];
    await page.goto(app.url(`/index.php/${app.contextPath}/dashboard/editorial?workflowSubmissionId=${w.id}&workflowMenuKey=${w.stage}`));
    const column = page.locator('[data-cy="workflow-secondary-items"]');
    await column.waitFor({timeout: T});
    await idle(page);
    await column.getByRole('button', {name: 'Assign', exact: true}).click();
    const win = assignWin(page);
    await win.locator('select[name="filterUserGroupId"]').waitFor({timeout: T});
    await idle(page);
    return win;
}

/** In the window: the role, "Search", the person, the predefined message; "Message" as it is filled. */
async function fillAssign(page, app, win) {
    await win.locator('select[name="filterUserGroupId"]').selectOption({label: WORDS[app.name].role});
    await idle(page);
    await win.getByRole('button', {name: 'Search', exact: true}).click();
    await sleep(800);
    await idle(page);
    await win.getByRole('row').filter({hasText: PERSON}).locator('input[name="userId"]').first().check();
    await idle(page);
    await sleep(400);
    const select = win.locator('select[name="template"]');
    const options = (await select.locator('option').allTextContents()).map((s) => s.trim());
    const label = options.find((o) => /^(Assign Editor|Editor Assigned)$/.test(o));
    if (!label) return {options, failed: 'no "Assign Editor" entry'};
    const fetched = page.waitForResponse((r) => /fetch-?template-?body/i.test(r.url()), {timeout: 15_000}).catch(() => null);
    await select.selectOption({label});
    const r = await fetched;
    await idle(page);
    await sleep(800);
    const id = await win.locator('textarea[name="message"]').getAttribute('id');
    const message = await page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}), id);
    return {label, status: r && r.status(), messageEnd: message.split('\n').map((s) => s.trim()).filter(Boolean).slice(-3)};
}

/** Steps 5 and 6's presses: the window filled, "OK". */
async function assign(page, app) {
    const win = await openAssign(page, app);
    const out = await fillAssign(page, app, win);
    record('assign-filled', {...(await screen(page)), out});
    await shot(page, 'assign-filled', {viewport: true}).catch(() => {});
    if (out.failed) return out;
    await win.locator('form').getByRole('button', {name: 'OK', exact: true}).last().click();
    await win.waitFor({state: 'detached', timeout: 15_000}).catch(() => {});
    await idle(page);
    out.windowOpen = await win.isVisible().catch(() => false);
    out.notices = (await screen(page)).notices;
    return out;
}

// ---- the submission wizard
async function typeRich(page, id, text) {
    await page.locator(`#${id}_ifr`).waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, id);
    await page.frameLocator(`#${id}_ifr`).locator('body').click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.press('Delete');
    await page.keyboard.type(text);
}
const currentStep = async (page) => flat(await page.locator('.pkpSteps__step__label--current').innerText().catch(() => ''), 80).replace(/^\d+\s*/, '');

/** "New Submission" as the signed-in author, every step filled, "Submit". Returns {id, problems, complete}. */
async function submit(page, app, title) {
    const w = WORDS[app.name];
    const {expect} = require('@playwright/test');
    const ojs = app.name === 'ojs';
    const W = ojs ? null : require(path.join(app.suiteDir, 'pages', 'SubmissionWizardPages.js'));
    const O = ojs ? new (require(path.join(app.suiteDir, 'pages', 'SubmissionWizardPage.js')).SubmissionWizardPage)(page, app.contextPath) : null;
    await page.goto(app.url(`/index.php/${app.contextPath}${old34(app) ? '' : '/en'}/submission`));
    await page.getByRole('heading', {name: /Make a Submission/}).first().waitFor({timeout: T});
    await typeRich(page, 'startSubmission-title-control', title);
    if (w.section) {
        const r = page.getByRole('radio', {name: w.section, exact: true});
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
    const id = Number(new URL(page.url()).searchParams.get('id'));
    const done = new Set();
    for (let i = 0; i < 10; i++) {
        const step = await currentStep(page);
        if (/(^|\s)Review$/.test(step)) break;
        if (!done.has(step)) {
            done.add(step);
            if (step === 'Upload Files') {
                if (ojs) await O.uploadFile();
                else if (app.name === 'omp') await W.uploadWizardFile(page, 'lr0101a-manuscript.txt');
                else await W.addGalleyFile(page, {label: 'PDF'});
            } else if (step === 'Details') {
                if (await page.locator('#titleAbstract-abstract-control-en_ifr').count()) await typeRich(page, 'titleAbstract-abstract-control-en', 'An abstract for the lr0101a walk.');
            } else if (step === 'For the Editors' && w.series) {
                await page.getByRole('radio', {name: w.series, exact: true}).check();
                await idle(page);
            } else if (step === 'For Readers' && app.name === 'ops') {
                await W.setRelationStatus(page);
            }
        }
        await page.locator('.submissionWizard__footer').getByRole('button', {name: 'Continue', exact: true}).click({timeout: 10_000});
        await idle(page);
        await sleep(700);
    }
    await page.locator('.submissionWizard__loadingReview').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    const problems = flat(await page.locator('.submissionWizard__review_errors').innerText({timeout: 3000}).catch(() => ''));
    if (problems) return {id, problems};
    if (ojs) await O.submitAndConfirm();
    else if (app.name === 'ops') await W.confirmSubmit(page, {message: ''});
    else await W.confirmSubmit(page);
    await expect(page.getByRole('heading', {name: 'Submission complete'})).toBeVisible({timeout: T});
    return {id, complete: true};
}

/** The messages to `to` that name `words` and came after `since`: [{subject, from, end}], `end` the last 260 characters. */
async function letters(page, app, to, words, since, ms = 30_000) {
    const until = Date.now() + ms;
    for (;;) {
        const r = await app.mail._search({to, contains: words}).catch(() => ({messages: []}));
        const fresh = (r.messages || []).filter((m) => new Date(m.Created).getTime() >= since);
        if (fresh.length || Date.now() > until) {
            const out = [];
            for (const m of fresh) {
                const full = await app.mail.fullMessage(m.ID).catch(() => null);
                const text = flat(full ? full.Text || '' : '', 20_000);
                const at = text.indexOf('lr0101a editorial office');
                out.push({subject: m.Subject, from: m.From && `${m.From.Name} <${m.From.Address}>`, signature: at < 0 ? null : text.slice(at, at + 120), end: text.slice(-260)});
            }
            return out;
        }
        await page.goto(app.url(`/index.php/${app.contextPath}`)).catch(() => {}); // the dataset runs queued jobs on page loads
        await idle(page).catch(() => {});
        await sleep(1500);
    }
}

module.exports = {T, sleep, flat, WORDS, PERSON, SIGNATURE, openSignature, readSignature, openInsert, insertCode, writeSignature, openAssign, fillAssign, assign, submit, letters};
