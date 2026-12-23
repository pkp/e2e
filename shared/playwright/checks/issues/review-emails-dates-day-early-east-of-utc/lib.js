// Helpers of walk.js here (docs/issues/pkp-lib-10579-review-emails-dates-day-early-east-of-utc.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses: the workflow's
// "Reviewers" panel ("Add Reviewer", a row's "Edit" and "Send Reminder"), the reviewer's page and the
// reviewer's mailbox. readZone()/writeZone() edit the install's config file, as an administrator would.
const fs = require('fs');
const path = require('path');
const {idle, screen, record, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per app, on PKP's default test dataset (docs/process/dataset.md). */
const CASES = {
    // id: in review round 1, Julie Janssen has not responded; add: a reviewer not on the submission `addOn`
    ojs: {id: 12, addOn: 12, add: {name: 'Aisla McCrae', user: 'amccrae'}, remind: {name: 'Julie Janssen', user: 'jjanssen'},
        nb: {id: 12, first: {name: 'Aisla McCrae', user: 'amccrae'}, second: {name: 'Adela Gallego', user: 'agallego'}}},
    omp: {id: 17, addOn: 17, add: {name: 'Aisla McCrae', user: 'amccrae'}, remind: {name: 'Julie Janssen', user: 'jjanssen'},
        nb: {id: 9, first: {name: 'Aisla McCrae', user: 'amccrae'}, second: {name: 'Paul Hudson', user: 'phudson'}}},
};

/** The journal's review page objects (the Reviewers panel and its windows are the same on a press). */
const R = () => require('../../../../../apps/ojs/playwright/pages/ReviewStagePages.js');

const configPath = (app) => (path.isAbsolute(app.configFile) ? app.configFile : path.join(app.root, app.configFile));
function readZone(app) {
    const m = fs.readFileSync(configPath(app), 'utf8').match(/^time_zone\s*=\s*(.*)$/m);
    return m ? m[1].trim() : null;
}
/** Sets `time_zone` under [general]; the next request reads it (no restart). */
function writeZone(app, value) {
    const file = configPath(app);
    const text = fs.readFileSync(file, 'utf8');
    if (!/^time_zone\s*=.*$/m.test(text)) throw new Error(`no time_zone line in ${file}`);
    fs.writeFileSync(file, text.replace(/^time_zone\s*=.*$/m, `time_zone = ${value}`));
}

/** Every Y-m-d date (or unfilled "{$…Date}" variable) of a text, each with the words before it. */
function dates(text) {
    const t = flat(text, 8000) || '';
    return [...t.matchAll(/\d{4}-\d{2}-\d{2}|\{\$\w*Date\}/g)].map((m) => ({before: t.slice(Math.max(0, m.index - 70), m.index).trim(), date: m[0]}));
}

/** The editor's workflow of the submission, its Reviewers panel on screen. */
async function openWorkflow(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    const modal = page.locator('[data-cy="active-modal"]').first();
    await modal.locator('[data-cy="reviewer-manager"]').waitFor({timeout: T});
    await idle(page);
    return modal;
}
const row = (modal, name) => modal.locator('[data-cy="reviewer-manager"]').getByRole('row').filter({hasText: name}).first();

/** The visible and the submitted value of a date box of a legacy window. */
async function dateField(win, name) {
    return {
        shown: await win.locator(`input.datepicker[id^="${name}"]`).first().inputValue().catch(() => null),
        submitted: await win.locator(`input[type="hidden"][name="${name}"], input[id^="${name}"][id$="-altField"]`).first().inputValue().catch(() => null),
    };
}
const bothDates = async (win) => ({responseDueDate: await dateField(win, 'responseDueDate'), reviewDueDate: await dateField(win, 'reviewDueDate')});

/** The text of a legacy window's message box, once it has loaded. */
async function messageText(win, idPrefix) {
    const body = win.frameLocator(`iframe[id^="${idPrefix}"]`).last().locator('body');
    for (let i = 0; i < 60 && !flat(await body.innerText().catch(() => '')); i++) await sleep(500);
    return flat(await body.innerText().catch(() => null), 3000);
}

/** "Add Reviewer", search, "Select Reviewer": the two dates as proposed; "Add Reviewer". */
async function addReviewer(page, app, id, who, label) {
    await openWorkflow(page, app, id);
    const win = await R().openAddReviewerModal(page);
    await R().selectReviewer(page, win, who.name);
    await messageText(win, 'personalMessage');
    const proposed = await bothDates(win);
    if (label) record(label, await screen(page));
    const saved = page.waitForResponse((r) => /update-reviewer|updateReviewer/i.test(r.url()), {timeout: T}).catch(() => null);
    await win.getByRole('button', {name: 'Add Reviewer', exact: true}).last().click();
    const s = await saved;
    await win.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await idle(page);
    return {proposed, status: s ? s.status() : null};
}

/** The row's "Edit": its two dates; with `response` given, that day picked as "Response Due Date" and "OK", else "Cancel". */
async function editWindow(page, app, id, who, response, label) {
    const modal = await openWorkflow(page, app, id);
    await R().clickRowAction(page, row(modal, who.name), 'Edit');
    const win = R().legacyModal(page, 'editReviewForm');
    await win.locator('input.datepicker[id^="responseDueDate"]').first().waitFor({timeout: T});
    await idle(page);
    const opened = await bothDates(win);
    if (label) record(label, await screen(page));
    if (!response) return {opened};
    await R().pickDate(page, win, 'responseDueDate', response);
    const picked = await bothDates(win);
    await R().saveEditReview(page, win);
    return {opened, picked};
}

/** The row's "Send Reminder": the window's schedule and message as it opens; `send` presses its "Send Reminder". */
async function reminderWindow(page, app, id, who, {send, label}) {
    const modal = await openWorkflow(page, app, id);
    const r = row(modal, who.name);
    const button = r.getByRole('button', {name: 'Send Reminder', exact: true});
    if (!(await button.isVisible().catch(() => false))) return {offered: false, row: flat(await r.innerText())};
    const win = await R().openSendReminder(page, r);
    const message = await messageText(win, 'message');
    const schedule = await win.locator('form#sendReminderForm input[type="text"]:visible').evaluateAll((els) =>
        els.map((e) => ({label: ((e.closest('div').querySelector('label') || {}).innerText || e.id).replace(/\s+/g, ' ').trim(), value: e.value})));
    if (label) record(label, await screen(page));
    if (send) await R().submitSendReminder(page, win);
    return {offered: true, schedule, messageDates: dates(message)};
}

/** The reviewer's page of the request: its date boxes with their labels. */
async function reviewerPage(page, app, id, label) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/reviewer/submission/${id}`));
    await page.getByRole('heading', {level: 1}).first().waitFor({timeout: T});
    await idle(page);
    await page.locator('input[id^="dateDue"]').first().waitFor({timeout: T});
    if (label) record(label, await screen(page));
    return page.locator('input[id^="dateNotified"], input[id^="responseDue"], input[id^="dateDue"]').evaluateAll((els) =>
        els.filter((e) => e.type !== 'hidden').map((e) => ({label: ((e.closest('div').querySelector('label') || {}).innerText || e.id).replace(/\s+/g, ' ').trim(), value: e.value})));
}

/** The newest email to the reviewer since `since` whose subject matches: subject, dates in the text, text. */
async function mail(app, who, since, subject) {
    const to = sql(app, `select email from users where username = '${who.user}'`).trim();
    const m = await app.fleetMail.find({to, subject, since, timeoutMs: T});
    const full = await app.mail.fullMessage(m.ID);
    return {subject: full.Subject, dates: dates(full.Text), text: flat(full.Text, 2500)};
}

/** The stored dates of the reviewer's assignment (for the record). */
const stored = (app, id, who) => sql(app, `select r.date_assigned, r.date_response_due, r.date_due from review_assignments r join users u on u.user_id = r.reviewer_id where r.submission_id = ${Number(id)} and u.username = '${who.user}'`);

/** Today plus n days, at noon. */
function day(n) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + n);
    return d;
}

module.exports = {T, sleep, flat, CASES, R, readZone, writeZone, dates, addReviewer, editWindow, reminderWindow, reviewerPage, mail, stored, day};
