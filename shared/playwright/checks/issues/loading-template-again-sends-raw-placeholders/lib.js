// Helpers of walk.js (pkp/pkp-lib#14150: an email template loaded a second time in a decision's letter is
// posted with its placeholders unfilled, so the co-authors' copy and the recommendation letter show them raw).
// Requiring this file runs nothing. Every helper drives the screens a person uses, records what it meets
// and does not throw on a missing control, so the same walk runs with a fix in or out.
// openWorkflow() and pressDecision() are copied from ../recommending-editor-cannot-open-round/lib.js.
const {idle, screen, record, shot} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const tokens = (s) => [...new Set(String(s || '').match(/\{\$\w+\}/g) || [])];
const onWizard = (page) => /\/decision\/record\//.test(page.url());
const STEP = '.pkpStep:not([hidden])';

/** Open a submission's workflow by its address, on the page it opens on by itself. */
async function openWorkflow(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await idle(page);
    await page.locator('[role="dialog"]:visible').first().waitFor({timeout: T}).catch(() => {});
    await page.waitForFunction(() => !document.body.innerText.includes('Loading'), null, {timeout: 15_000}).catch(() => {});
    await idle(page);
    await sleep(800);
}

/** The side menu's "Contributors" › "Add Contributor": a person who is an "Author", saved. Returns the rows. */
async function addContributor(page, app, submissionId, {given, family, email, country}) {
    await openWorkflow(page, app, submissionId);
    await page.getByRole('link', {name: 'Contributors', exact: true}).first().click();
    await idle(page);
    await page.getByRole('button', {name: 'Add Contributor', exact: true}).click();
    const dialog = page.getByRole('dialog').filter({has: page.locator('input[name="givenName-en"]')}).last();
    await dialog.locator('input[name="givenName-en"]').fill(given);
    await dialog.locator('input[name="familyName-en"]').fill(family);
    await dialog.locator('input[name="email"]').fill(email);
    await dialog.locator('select[name="country"]').selectOption({label: country});
    const author = dialog.getByRole('checkbox', {name: 'Author', exact: true}).or(dialog.getByRole('radio', {name: 'Author', exact: true})).first();
    if ((await author.count()) && !(await author.isChecked())) await author.check(); // a 3.5 server offers no role
    const saved = page.waitForResponse((r) => r.url().includes('/contributors') && r.request().method() === 'POST', {timeout: T});
    await dialog.getByRole('button', {name: 'Save', exact: true}).click();
    const status = (await saved).status();
    await dialog.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    const text = await page.locator('[role="dialog"]:visible').first().innerText();
    return {status, listed: text.includes(`${given} ${family}`)};
}

const actionButtons = (page) => page.locator('[role="dialog"]:visible').first().locator('[data-cy="workflow-action-items"]').getByRole('button');

/** The decision buttons the open workflow offers. */
async function offered(page) {
    return (await actionButtons(page).allInnerTexts().catch(() => [])).map((t) => flat(t, 80)).filter(Boolean);
}

/** 3.5 folds the buttons away once a recommendation is in: press "Change decision" when it is offered. */
async function changeDecision(page) {
    const btn = actionButtons(page).filter({hasText: 'Change decision'}).first();
    if (await btn.count()) await btn.click();
    await page.waitForTimeout(500);
}

/** Press the action `name` on the open workflow, answering a window that asks first. {absent: true} when it is not offered. */
async function pressDecision(page, name) {
    const btn = actionButtons(page).filter({hasText: name}).first();
    if (!(await btn.count())) return {absent: true, offered: await offered(page)};
    await btn.click();
    const windows = [];
    for (let i = 0; i < 3; i++) {
        await page.waitForFunction(() => /decision\/record/.test(location.href) || [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).length > 1, null, {timeout: 10_000}).catch(() => {});
        if (onWizard(page)) break;
        const open = page.locator('[role="dialog"]:visible');
        if ((await open.count()) < 2) break;
        windows.push(flat(await open.last().innerText()));
        const next = open.last().getByRole('button', {name: /^(Next|Yes, Continue|Continue|OK)$/}).first();
        if (!(await next.count())) break;
        await next.click();
        await idle(page);
    }
    await page.waitForURL(/decision\/record/, {timeout: 20_000}).catch(() => {});
    await idle(page);
    return {windows, onWizard: onWizard(page)};
}

/** Wait until the page's letter has loaded: no loading mask, the editor's frame shown and holding text. */
async function letterReady(page) {
    await sleep(300);
    await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    const body = page.locator(`${STEP} iframe[id$="_ifr"]`).first().contentFrame().locator('body');
    for (let i = 0; i < 40; i++) {
        if (((await body.innerText({timeout: 2_000}).catch(() => '')) || '').trim().length > 20) break;
        await sleep(250);
    }
    await sleep(700);
    return body;
}

/** The letter as the editor sees it: its text and the placeholders left in it. */
async function readLetter(page) {
    const body = await letterReady(page);
    const text = flat(await body.innerText().catch(() => null), 3000);
    return {heading: flat(await page.locator('h1.app__pageHeading').innerText().catch(() => null), 120), text, rawOnScreen: tokens(text)};
}

/** Record the screen and a picture under `label`. */
async function snap(page, label) {
    record(label, await screen(page).catch((e) => ({error: String(e.message).slice(0, 200)})));
    await shot(page, label).catch(() => {});
}

/** Under "Email Templates", press the page's own template (the first of the list) once more. Returns its name. */
async function pressSameTemplate(page) {
    const btn = page.locator(`${STEP} button.composer__template`).first();
    if (!(await btn.count())) return {absent: true};
    const name = flat(await btn.innerText(), 120);
    await btn.click();
    return {name};
}

/** "Skip this email", back to the page when the wizard moved on, "Don't skip this email". */
async function skipAndBack(page) {
    const out = {};
    const heading = () => page.locator(`${STEP} .decision__stepHeader h2`).innerText().then((t) => t.trim()).catch(() => null);
    const here = await heading();
    await page.getByRole('button', {name: 'Skip this email', exact: true}).click();
    await idle(page);
    await sleep(500);
    out.landedOn = await heading();
    if (out.landedOn !== here) {
        await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: T}).catch(() => {});
        await page.getByRole('button', {name: 'Previous', exact: true}).click();
        await sleep(500);
    }
    out.notice = flat(await page.locator(`${STEP} .pkpNotification`).first().innerText({timeout: 5_000}).catch(() => null), 200);
    await page.locator(STEP).getByRole('button', {name: "Don't skip this email", exact: true}).click();
    return out;
}

/** Type `text` at the end of the letter's greeting line, as a person would. */
async function typeInLetter(page, text) {
    const body = await letterReady(page);
    await body.locator('p').first().click();
    await page.keyboard.press('End');
    await page.keyboard.type(text);
    await sleep(600);
}

/**
 * "Continue" through the remaining pages, "Record Decision". Returns the decision request's status, each
 * letter as the page itself posted it (placeholders left in it) and the window that follows.
 */
async function recordDecision(page) {
    const rec = page.getByRole('button', {name: 'Record Decision', exact: true}).first();
    const headings = [];
    for (let n = 0; n < 8; n++) {
        await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'detached', timeout: T}).catch(() => {});
        await idle(page);
        await sleep(500);
        headings.push(flat(await page.locator('h1.app__pageHeading').innerText().catch(() => null), 120));
        if (await rec.isVisible().catch(() => false)) break;
        await page.getByRole('button', {name: 'Continue', exact: true}).first().click();
    }
    const isDecision = (r) => /\/submissions\/\d+\/decisions/.test(r.url()) && r.method() === 'POST';
    const answered = page.waitForResponse((r) => isDecision(r.request()), {timeout: 60_000}).catch(() => null);
    await rec.click();
    const res = await answered;
    const out = {headings, status: res ? res.status() : null, posted: []};
    if (res) {
        const data = new URLSearchParams(res.request().postData() || '');
        for (let i = 0; i < 6; i++) {
            const id = data.get(`actions[${i}][id]`);
            if (!id) continue;
            out.posted.push({id, rawPosted: tokens(data.get(`actions[${i}][body]`)), body: flat(data.get(`actions[${i}][body]`), 3000)});
        }
    }
    await page.locator('[role="dialog"]:visible').last().waitFor({timeout: T}).catch(() => {});
    await idle(page);
    out.done = flat(await page.locator('[role="dialog"]:visible').last().innerText().catch(() => null), 300);
    return out;
}

/** The newest mail to `to` since `since`: subject, text and the placeholders left in it; null when none comes. */
async function readMail(app, to, since, {timeoutMs = 15_000, subject} = {}) {
    const m = await app.mail.find({to, since, subject, timeoutMs}).catch(() => null);
    if (!m) return null;
    const full = await app.mail.fullMessage(m.ID);
    const text = flat((full.HTML || '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ') || full.Text, 4000);
    return {to, subject: full.Subject, raw: tokens(text), text};
}

/** In the open workflow, press the discussion `name`; its window's text and the placeholders left in it. */
async function readDiscussion(page, name) {
    const link = page.locator('[role="dialog"]:visible').first().locator('table').getByText(name, {exact: true}).last();
    if (!(await link.count())) return {absent: true};
    await link.click();
    await idle(page);
    await sleep(2000);
    const text = flat(await page.locator('[role="dialog"]:visible').last().innerText().catch(() => null), 3000);
    return {text, raw: tokens(text)};
}

module.exports = {readDiscussion, T, sleep, flat, tokens, addContributor, openWorkflow, offered, changeDecision, pressDecision, readLetter, snap, pressSameTemplate, skipAndBack, typeInLetter, recordDecision, readMail};
