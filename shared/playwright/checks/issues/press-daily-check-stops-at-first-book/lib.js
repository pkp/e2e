// Helpers of walk.js (issue report U49 OMP2: a press's daily check fails at the first scheduled
// book it publishes). Requiring this file runs nothing. Copied from other reports' folders so this
// one stands alone: openWorkflow, publishOrSchedule and setBookDate from
// chapter-page-dates-and-preview-notice/lib.js, sendToProduction from overdue-task-edit-refused/lib.js,
// midnightSoon and scheduler from automatic-doi-deposit-never-runs/lib.js, recordDecision from
// internal-revisions-request-gives-author-no-task/lib.js.
const fs = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');
const {idle, sql, screen, record, settled} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../..');
const T = 45_000;
const TASK = 'PKP\\task\\PublishSubmissions';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const configPath = (app) => (path.isAbsolute(app.configFile) ? app.configFile : path.join(REPO, app.configFile));
const controls = (page) => page.locator('[data-cy="workflow-controls-right"]');

/** Set `[general] time_zone` in the install's config, as a site sets it. */
function setTimeZone(app, zone) {
    const file = configPath(app);
    const before = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, before.replace(/^time_zone\s*=.*$/m, `time_zone = "${zone}"`));
}

/** The date `days` after today in `zone`, YYYY-MM-DD. */
function dayIn(zone, days = 0) {
    return new Intl.DateTimeFormat('en-CA', {timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit'}).format(new Date(Date.now() + days * 86_400_000));
}

/** `php lib/pkp/tools/scheduler.php <args>` in the app root under the install's config. */
function scheduler(app, args) {
    const r = spawnSync('php', ['lib/pkp/tools/scheduler.php', ...args], {
        cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: configPath(app), COLUMNS: '160'}, encoding: 'utf8', timeout: 300_000,
    });
    const clean = (s) => String(s || '').replace(/\x1b\[[0-9;]*m/g, '').trim();
    return {code: r.status, out: flat(clean(r.stdout), 2500), err: flat(clean(r.stderr), 2500)};
}

/** The task's own log files (`files_dir/scheduledTaskLogs/PublishSubmissions-….log`): name and text. */
function taskLogs(app) {
    const cfg = fs.readFileSync(configPath(app), 'utf8');
    const dir = path.join((cfg.match(/^files_dir\s*=\s*"?([^"\n]+?)"?\s*$/m) || [])[1], 'scheduledTaskLogs');
    if (!fs.existsSync(dir)) return [];
    return fs.readdirSync(dir).filter((f) => f.startsWith('PublishSubmissions')).sort().map((f) => ({file: f, text: flat(fs.readFileSync(path.join(dir, f), 'utf8'), 500)}));
}

/** `main`: make the next whole minute the schedule's midnight (`[general] timezone`, the key the schedule reads). */
function midnightSoon(app) {
    const file = configPath(app);
    const before = fs.readFileSync(file, 'utf8');
    const at = new Date(Date.now() + 75_000);
    at.setUTCSeconds(0, 0);
    at.setUTCMinutes(at.getUTCMinutes() + 1);
    const pad = (n) => String(n).padStart(2, '0');
    const mins = at.getUTCHours() * 60 + at.getUTCMinutes();
    const zone = mins <= 720 ? `-${pad(Math.floor(mins / 60))}:${pad(mins % 60)}` : `+${pad(Math.floor((1440 - mins) / 60))}:${pad((1440 - mins) % 60)}`;
    fs.writeFileSync(file, before.replace(/^time_zone\s*=.*$/m, (l) => `${l}\ntimezone = "${zone}"`));
    return {at, zone, restore: () => fs.writeFileSync(file, before)};
}

/** Switch the built-in task runner (`[schedule] task_runner`) in the install's config. */
function setTaskRunner(app, value) {
    const file = configPath(app);
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replace(/^task_runner\s*=.*$/m, `task_runner = ${value}`));
}

/** The workflow of a submission by its address, optionally on one of its pages. */
async function openWorkflow(page, app, id, menuKey = null) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}${menuKey ? `&workflowMenuKey=${menuKey}` : ''}`));
    await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
    await sleep(1500);
}

const PAGES = {'Catalog Entry': 'catalogEntry', 'Title & Abstract': 'titleAbstract'};

/** A page of the book's publication: by its address on `main`; 3.5's address has no such key, so by its side-menu entry. */
async function openPublicationPage(page, app, id, label) {
    if (app.line !== 'stable-3_5_0') {
        await openWorkflow(page, app, id, `publication_${lastPublication(app, id)}_${PAGES[label]}`);
        return;
    }
    await openWorkflow(page, app, id);
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    await (await new WorkflowPage(page, app.contextPath).revealPublicationEntry(label)).click();
    await idle(page).catch(() => {});
    await sleep(1500);
}

const lastPublication = (app, id) => sql(app, `select max(publication_id) from publications where submission_id = ${Number(id)}`).trim();

/** "Send To Production", "Continue" through the steps, "Record Decision". */
async function sendToProduction(page, app, id) {
    await openWorkflow(page, app, id);
    await page.getByRole('button', {name: 'Send To Production', exact: true}).first().click();
    await page.getByRole('heading', {name: /^Send To Production(:|$)/, level: 1}).waitFor({timeout: T});
    const recordBtn = page.getByRole('button', {name: 'Record Decision', exact: true});
    for (let i = 0; i < 8; i++) {
        await page.locator('.composer__loadingTemplateMask').waitFor({state: 'detached', timeout: T}).catch(() => {});
        await idle(page);
        if (await recordBtn.isVisible()) break;
        await page.getByRole('button', {name: 'Continue', exact: true}).click();
        await sleep(800);
    }
    const posted = page.waitForResponse((r) => r.url().includes('/decisions') && r.request().method() === 'POST', {timeout: 60_000});
    await recordBtn.click();
    const r = await posted;
    await idle(page);
    return {decision: r.status()};
}

/** "Catalog Entry" of the open workflow: "Date Published" typed, "Save". */
async function setBookDate(page, date) {
    const box = page.locator('input[name="datePublished"]').last();
    await box.waitFor({state: 'visible', timeout: T});
    const before = await box.inputValue();
    await box.fill(date);
    const form = page.locator('form').filter({has: box}).last();
    const saved = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T});
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await saved;
    await idle(page).catch(() => {});
    return {before, typed: date, save: r.status()};
}

/** The header's "Publish", then whatever confirms it, until the publish call answers. */
async function publishOrSchedule(page) {
    const published = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 90_000});
    let done = false;
    published.then(() => { done = true; }).catch(() => { done = true; });
    const names = /^(Publish|Post|Schedule For Publication)$/;
    const header = controls(page).getByRole('button', {name: names}).first();
    await header.waitFor({state: 'visible', timeout: T});
    const out = {button: flat(await header.innerText()), windows: []};
    await header.click();
    for (let i = 0; i < 5 && !done; i++) {
        const btn = page.getByRole('dialog').last().getByRole('button', {name: /^(Confirm|Publish|Post|Schedule For Publication)$/}).last();
        const shown = await btn.waitFor({state: 'visible', timeout: 15_000}).then(() => true).catch(() => false);
        if (done) break;
        if (!shown) continue;
        await sleep(600);
        out.windows.push({text: flat(await page.getByRole('dialog').last().innerText().catch(() => null), 300), pressed: flat(await btn.innerText().catch(() => null))});
        await btn.click();
        await sleep(1200);
    }
    out.publish = (await published).status();
    await idle(page).catch(() => {});
    await sleep(1000);
    return out;
}

/** The header's "Unschedule" and the same word in the window that asks. */
async function unschedule(page) {
    await controls(page).getByRole('button', {name: 'Unschedule', exact: true}).click();
    const button = page.getByRole('dialog').last().getByRole('button', {name: 'Unschedule', exact: true}).last();
    await button.waitFor({state: 'visible', timeout: T});
    await sleep(600);
    const answered = page.waitForResponse((r) => /\/unpublish$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T});
    await button.click();
    const r = await answered;
    await idle(page).catch(() => {});
    await sleep(1000);
    return {status: r.status()};
}

/** The head of the publication ("Status: …") and the buttons beside it, on "Title & Abstract". */
async function readHead(page, app, id, label) {
    await openPublicationPage(page, app, id, 'Title & Abstract');
    const left = page.locator('[data-cy="workflow-controls-left"]').first();
    await left.waitFor({timeout: T}).catch(() => {});
    const out = {
        header: flat(await page.locator('[data-cy="sidemodal-header"]').first().innerText().catch(() => null), 160),
        status: flat(await left.innerText().catch(() => null), 120),
        buttons: (await controls(page).getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 40)).filter(Boolean),
    };
    record(label, await screen(page));
    return out;
}

/** The signed-in user's "Tasks" window, from "My Submissions": the button and the rows. */
async function readTasks(page, app, label) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/mySubmissions`));
    await idle(page).catch(() => {});
    const button = page.getByRole('button', {name: /^Tasks/}).first();
    const out = {button: flat(await button.innerText().catch(() => null), 30)};
    await button.click();
    await idle(page).catch(() => {});
    const panel = page.getByRole('dialog').last();
    await panel.getByRole('table').first().waitFor({state: 'visible', timeout: 20_000}).catch(() => {});
    await settled(page, panel).catch(() => {});
    out.window = flat(await panel.innerText().catch(() => null), 500);
    record(label, await screen(page));
    return out;
}

/** What the install stores for a submission (facts for Evidence, not a step). */
function stored(app, id) {
    const rows = (q) => sql(app, q).split('\n').filter(Boolean);
    return {
        submission: rows(`select status, stage_id from submissions where submission_id = ${id}`)[0],
        publications: rows(`select p.publication_id, p.status, coalesce(to_jsonb(p)->>'version_stage', '-'), p.date_published from publications p where p.submission_id = ${id} order by 1`),
        decisions: rows(`select d.decision, d.stage_id, u.username from edit_decisions d left join users u on u.user_id = d.editor_id where d.submission_id = ${id} order by d.edit_decision_id desc limit 2`),
        log: rows(`select e.message, coalesce(u.username, '-') from event_log e left join users u on u.user_id = e.user_id where e.assoc_type = 1048585 and e.assoc_id = ${id} order by e.log_id desc limit 3`),
        dois: rows(`select count(*) from publications where submission_id = ${id} and doi_id is not null`)[0],
        taskNotices: rows(`select u.username, n.type from notifications n join users u on u.user_id = n.user_id join publications p on n.assoc_id = p.publication_id where p.submission_id = ${id} and n.type = 16777263`),
    };
}

/** A decision taken from the open workflow through its steps to "Record Decision". */
async function recordDecision(page, label) {
    const out = {steps: [], status: null};
    const onResponse = (r) => { if (/\/decisions(\?|$)/.test(r.url()) && r.request().method() === 'POST') out.status = r.status(); };
    page.on('response', onResponse);
    await page.getByRole('button', {name: label, exact: true}).first().click();
    const entry = page.getByRole('dialog').filter({hasText: 'Require New Review Round'});
    const heading = page.locator('h1').filter({hasText: label});
    await entry.or(heading).first().waitFor({timeout: T});
    if (await entry.count()) await entry.getByRole('button', {name: 'Next'}).click();
    await heading.first().waitFor({timeout: T});
    const done = page.getByText('View Submission Summary');
    for (let i = 0; i < 8 && !(await done.count()); i++) {
        await idle(page);
        await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: T}).catch(() => {});
        out.steps.push(flat(await page.locator('h1').first().innerText().catch(() => null), 120));
        const rec = page.getByRole('button', {name: /^Record (Editorial )?Decision$/});
        if (await rec.count()) {
            await rec.first().click();
            await done.first().waitFor({timeout: T});
            break;
        }
        await page.getByRole('button', {name: 'Continue', exact: true}).click();
        await sleep(600);
    }
    await idle(page);
    page.off('response', onResponse);
    return out;
}

module.exports = {T, TASK, sleep, flat, setTimeZone, dayIn, scheduler, taskLogs, midnightSoon, setTaskRunner, openWorkflow, openPublicationPage, sendToProduction, setBookDate, publishOrSchedule, unschedule, readHead, readTasks, stored, recordDecision};
