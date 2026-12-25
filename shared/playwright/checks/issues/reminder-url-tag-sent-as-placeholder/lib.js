// Helpers of walk.js here (docs/issues/pkp-lib-10045-reminder-url-tag-sent-as-placeholder.md).
// Requiring this file runs nothing. openWorkflow, reviewerRow and makeResponseOverdue are copied from
// ../reviewer-link-dead-after-second-request/lib.js.
const {idle, screen, record, shot} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 900) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per app, on PKP's default test dataset: a submission in Review and two of its reviewers who have not answered. */
const CASES = {
    ojs: {id: 12, a: {name: 'Julie Janssen', username: 'jjanssen'}, b: {name: 'Paul Hudson', username: 'phudson'}},
    omp: {id: 2, a: {name: 'Al Zacharia', username: 'alzacharia'}, b: {name: 'Gonzalo Favio', username: 'gfavio'}},
};
const mailOf = (username) => `${username}@mailinator.com`;
const REMINDER = /^A reminder to please complete your review/;

/** The review page objects (the Reviewers panel is the same on a press). */
const R = () => require('../../../../../apps/ojs/playwright/pages/ReviewStagePages.js');

async function openWorkflow(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    const modal = page.locator('[data-cy="active-modal"]').first();
    await modal.locator('[data-cy="reviewer-manager"]').waitFor({timeout: T});
    await idle(page);
    return modal;
}

const reviewerRow = (modal, name) => modal.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name});

/** The row's "Edit": yesterday as "Response Due Date", "OK"; the workflow is opened again. */
async function makeResponseOverdue(page, app, id, name) {
    let modal = await openWorkflow(page, app, id);
    await R().clickRowAction(page, reviewerRow(modal, name), 'Edit');
    const edit = R().legacyModal(page, 'editReviewForm');
    await edit.locator('input.datepicker[id^="responseDueDate"]').waitFor({timeout: T});
    await idle(page);
    await R().pickDate(page, edit, 'responseDueDate', new Date(Date.now() - 24 * 3600 * 1000));
    await R().saveEditReview(page, edit);
    modal = await openWorkflow(page, app, id);
    const row = reviewerRow(modal, name);
    await row.getByRole('button', {name: 'Send Reminder', exact: true}).waitFor({timeout: T});
    return {modal, row: flat(await row.first().innerText(), 240)};
}

/** The letter's writing area in a legacy window. */
const letter = (win) => win.locator('iframe[id$="_ifr"]').first().contentFrame().locator('body');

async function letterReady(page, win) {
    await win.locator('.tox-tinymce').first().waitFor({timeout: T});
    for (let i = 0; i < 60 && !((await letter(win).innerText().catch(() => '')).trim()); i++) await sleep(500);
    await idle(page);
}

/** Click at the letter's end, press "Insert Tag" and read its menu; choose the first entry. Returns the entries and the letter. */
async function insertTag(page, win, label) {
    await letter(win).click();
    await page.keyboard.press('Control+End');
    let button = win.locator('.tox-tinymce').first().getByRole('button', {name: 'Insert Tag', exact: true});
    let overflow = false;
    if (!(await button.isVisible().catch(() => false))) { // a narrow bar keeps its last buttons behind its "…" button
        overflow = true;
        await win.locator('.tox-tinymce').first().getByRole('button', {name: /more|reveal/i}).last().click();
        button = page.getByRole('button', {name: 'Insert Tag', exact: true}).last();
    }
    await button.click();
    const items = page.locator('.tox-menu:visible .tox-collection__item');
    await items.first().waitFor({timeout: T});
    await items.filter({hasText: /\S/}).first().waitFor({timeout: T});
    await sleep(300); // the menu fades in
    const entries = (await items.allInnerTexts()).map((t) => flat(t));
    await shot(page, `${label}-menu`, {viewport: true});
    const none = entries.length === 1 && /No tags are available/.test(entries[0]);
    if (!none) await items.first().click();
    await sleep(300);
    const tags = await letter(win).locator('.pkpTag').evaluateAll((els) => els.map((e) => ({text: e.textContent, symbolic: e.getAttribute('data-symbolic')})));
    const text = flat(await letter(win).innerText());
    record(label, await screen(page));
    await shot(page, label, {viewport: true});
    return {overflow, entries, none, tags, letter: text};
}

/** The letter opens, and with `template` that entry of the template list is chosen and its text awaited. */
async function chooseTemplate(page, win, name, text) {
    const answered = page.waitForResponse((r) => /fetch-reviewer-action-template-body/i.test(r.url()), {timeout: T}).catch(() => null);
    await win.locator('select#template, select[id^="template"]').first().selectOption({label: name});
    const status = (await answered)?.status() ?? null;
    await letter(win).getByText(text).first().waitFor({timeout: T});
    await idle(page);
    return {status};
}

/** The first email to `to` since `since` that `match` accepts: its subject, its text, its raw placeholders and its links. */
async function waitMail(app, to, since, match) {
    const deadline = Date.now() + T;
    for (;;) {
        const found = await app.mail._search({to, since});
        for (const m of found.messages || []) {
            const full = await app.mail.fullMessage(m.ID);
            const html = full.HTML || '';
            if (!match({subject: full.Subject, html})) continue;
            const text = flat(html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&'), 2000);
            return {
                subject: full.Subject, text, end: text.slice(-260),
                raw: [...new Set(html.match(/\{\$\w+\}/g) || [])],
                review: (html.match(/href=['"]([^'"]*\/reviewer\/submission[^'"]*)['"]/) || [])[1] || null,
                lostPassword: (html.match(/https?:\/\/[^\s<"']*\/login\/lostPassword/) || [])[0] || null,
                resetHash: /resetPassword|confirm=/.test(html),
            };
        }
        if (Date.now() > deadline) throw new Error(`no such email to ${to} since ${since.toISOString()}`);
        await sleep(1000);
    }
}

module.exports = {T, sleep, flat, CASES, mailOf, REMINDER, R, openWorkflow, reviewerRow, makeResponseOverdue, letter, letterReady, insertTag, chooseTemplate, waitMail};
