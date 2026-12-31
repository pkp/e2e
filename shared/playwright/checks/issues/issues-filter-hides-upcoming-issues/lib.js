// Helpers for walk.js (pkp/pkp-lib#13234: section editors and assistants are offered no unpublished
// issue). Requiring this file runs nothing. Page objects are required inside the functions (probe
// kit: a suite page object is required inside forEachApp's callback).
const {idle, screen, record, shot, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const BACK = 'Vol. 1 No. 2 (2014)';
const FUTURE = 'Vol. 2 No. 1 (2015)';
const SCHEDULE_ONLY = 'Assign To Future Issue and Schedule Only';
/** The page of the Publication menu that holds the issue: "Publication Settings", on 3.5 "Issue". */
const ISSUE_PAGE = /^(Publication Settings|Issue)$/;

const isIssuesCall = (r) => /\/api\/v1\/issues$/.test(new URL(r.url()).pathname);

/** Every answer of the issues list the page itself asked for, kept on `log`. */
function watchIssues(page, log) {
    page.on('response', async (r) => {
        if (!isIssuesCall(r)) return;
        const body = await r.json().catch(() => null);
        log.push({
            query: new URL(r.url()).search,
            status: r.status(),
            offered: body && body.items ? body.items.map((i) => i.identification) : body,
        });
    });
}

/** The dashboard `kind` of a role (editorial, mySubmissions, reviewAssignments), its "Filters" window open. */
async function openFilters(page, app, kind) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/${kind}${kind === 'editorial' ? '?currentViewId=active' : ''}`));
    const button = page.getByRole('button', {name: 'Filters', exact: true});
    await button.waitFor({state: 'visible', timeout: T});
    await idle(page).catch(() => {});
    await button.click();
    const modal = page.locator('[data-cy="active-modal"]').filter({has: page.getByRole('button', {name: 'Apply Filters', exact: true})});
    await modal.getByRole('button', {name: 'Apply Filters', exact: true}).waitFor({state: 'visible', timeout: T});
    return modal;
}

/** `phrase` typed in the window's "Issues" box: what the box offers once the server answered. */
async function typeIssue(page, modal, phrase) {
    const box = modal.getByRole('combobox', {name: 'Issues'});
    await box.click();
    await box.fill('');
    const answered = page.waitForResponse((r) => isIssuesCall(r) && new URL(r.url()).searchParams.get('searchPhrase') === phrase, {timeout: T});
    await box.pressSequentially(phrase, {delay: 25});
    const r = await answered;
    const items = ((await r.json().catch(() => ({}))).items || []).length;
    const options = page.locator('[role="listbox"]:visible [role="option"]');
    if (items) await options.first().waitFor({state: 'visible', timeout: T});
    else await sleep(1000);
    return {status: r.status(), options: (await options.allInnerTexts()).map((s) => flat(s))};
}

/** Pick the offered issue, press "Apply Filters": the list's heading and rows. */
async function pickAndApply(page, modal, name) {
    await page.locator('[role="listbox"]:visible [role="option"]').filter({hasText: name}).first().click();
    const listed = page.waitForResponse((r) => /\/_submissions(\/assigned)?$/.test(new URL(r.url()).pathname) && /issueIds/.test(r.url()), {timeout: T});
    await modal.getByRole('button', {name: 'Apply Filters', exact: true}).click();
    await listed;
    await idle(page).catch(() => {});
    await sleep(800);
    return {
        heading: flat(await page.locator('#app-main h1').first().innerText().catch(() => null)),
        rows: (await page.locator('table tbody tr').allInnerTexts()).map((s) => flat(s, 160)),
    };
}

/** The filter as one role meets it: "2014", then "2015"; with `apply` the future issue, where offered, is chosen and applied. */
async function readFilter(page, app, {who, kind, apply = false}) {
    const out = {};
    const modal = await openFilters(page, app, kind);
    out.back = await typeIssue(page, modal, '2014');
    out.future = await typeIssue(page, modal, '2015');
    record(`${who}-filter-2015`, await screen(page));
    await shot(page, `${who}-filter-2015`);
    if (apply && out.future.options.includes(FUTURE)) {
        out.applied = await pickAndApply(page, modal, FUTURE);
        record(`${who}-filter-applied`, await screen(page));
    }
    return out;
}

/** The submission's issue page, its form settled ("Pages" is on it on both versions). */
async function openIssuePage(page, app, sid) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${sid}`));
    const group = page.getByRole('link', {name: 'Publication', exact: true});
    await group.waitFor({state: 'visible', timeout: T});
    await idle(page).catch(() => {});
    const entry = page.getByRole('link', {name: ISSUE_PAGE}).last();
    if (!(await entry.isVisible().catch(() => false))) await group.click();
    await entry.waitFor({state: 'visible', timeout: T});
    await entry.click();
    const pages = page.locator('input[name="pages"]').first();
    await pages.waitFor({state: 'attached', timeout: T});
    await idle(page).catch(() => {});
    await sleep(2000);
    return page.locator('form').filter({has: page.locator('input[name="pages"]')}).last();
}

/** The app's own error window, if it is up: its text, then "OK". */
async function errorWindow(page) {
    const title = page.getByRole('heading', {name: 'Error', exact: true});
    if (!(await title.isVisible().catch(() => false))) return null;
    const win = page.getByRole('dialog').filter({has: title}).last();
    const text = flat(await win.innerText(), 300);
    await win.getByRole('button', {name: 'OK', exact: true}).click();
    await sleep(800);
    return text;
}

/** What "Issue" lists and holds in `scope`. */
async function readIssue(scope) {
    const select = scope.locator('select[name="issueId"]');
    if (!(await select.count())) return {issues: null, chosen: null};
    return {
        issues: (await select.locator('option').allInnerTexts()).map((s) => flat(s)).filter(Boolean),
        chosen: flat(await select.evaluate((el) => (el.selectedIndex < 0 ? null : el.options[el.selectedIndex].text))),
    };
}

/**
 * On the issue page, go to choose a future issue: on `main` the choice "Assign To Future Issue and
 * Schedule Only", on 3.5 the button "Assign to Issue", which opens a window. `scope` holds the list.
 */
async function chooseFuture(page, form, name) {
    const radio = form.getByRole('radio', {name: SCHEDULE_ONLY, exact: true});
    let scope = form;
    const out = {};
    if (await radio.count()) {
        const answered = page.waitForResponse((r) => isIssuesCall(r) && /isPublished=0/.test(r.url()), {timeout: T}).catch(() => null);
        await radio.check();
        const r = await answered;
        out.status = r ? r.status() : null;
    } else {
        await form.getByRole('button', {name: /^(Assign to Issue|Change Issue)$/}).click();
        scope = page.getByRole('dialog').filter({has: page.locator('select[name="issueId"]')}).last();
        await scope.locator('select[name="issueId"]').waitFor({state: 'visible', timeout: T});
    }
    await sleep(1500);
    record(name, await screen(page));
    await shot(page, name);
    out.error = await errorWindow(page);
    Object.assign(out, await readIssue(scope));
    return {out, scope};
}

/** The future issue chosen in "Issue", where it is listed, and "Save" pressed: the answer's status. */
async function saveFuture(page, scope) {
    const select = scope.locator('select[name="issueId"]');
    const option = select.locator('option').filter({hasText: FUTURE});
    if (!(await option.count())) return 'nothing to choose';
    await select.selectOption(await option.first().getAttribute('value'));
    return pressSave(page, scope);
}

async function pressSave(page, scope) {
    const answered = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 8000}).catch(() => null);
    await scope.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await answered;
    await idle(page).catch(() => {});
    await sleep(1000);
    return r ? r.status() : 'no request sent';
}

/** An article already scheduled into the future issue: its issue page as it opens; `pages` types "Pages" and saves. */
async function openScheduled(page, app, sid, name, {pages = null} = {}) {
    const form = await openIssuePage(page, app, sid);
    record(name, await screen(page));
    await shot(page, name);
    const out = {error: await errorWindow(page), ...(await readIssue(form)), notice: flat(await form.locator('.pkpFormField--selectIssue').innerText().catch(() => null))};
    if (pages) {
        await form.locator('input[name="pages"]').fill(pages);
        out.saved = await pressSave(page, form);
        out.errorAfterSave = await errorWindow(page);
        out.formErrors = (await form.locator('.pkpFormError, .pkpFieldError').allInnerTexts()).map((s) => flat(s)).filter(Boolean);
        record(`${name}-saved`, await screen(page));
        out.stored = sql(app, `select issue_id, status from publications where submission_id = ${sid}`);
    }
    return out;
}

/** What the page's or window's "Save" is to this user: absent, disabled, or pressed and answered. */
async function trySave(page, scope) {
    const save = scope.getByRole('button', {name: 'Save', exact: true});
    if (!(await save.count())) return 'no "Save"';
    if (!(await save.first().isEnabled())) return '"Save" disabled';
    const status = await pressSave(page, scope);
    return {status, error: await errorWindow(page)};
}

/** `main`: "Schedule For Publication" on the article's Publication page: its window's issue list, then "Cancel". */
async function readScheduleWindow(page, app, sid, name) {
    await openIssuePage(page, app, sid);
    const button = page.locator('[data-cy="workflow-controls-right"]').getByRole('button', {name: 'Schedule For Publication', exact: true});
    if (!(await button.count())) return 'no button';
    await button.click();
    const win = page.getByRole('dialog').filter({has: page.getByRole('button', {name: 'Confirm', exact: true})}).last();
    const radio = win.getByRole('radio', {name: SCHEDULE_ONLY, exact: true});
    await radio.waitFor({state: 'visible', timeout: T});
    await sleep(1500);
    await radio.check();
    await sleep(2000);
    record(name, await screen(page));
    const out = {error: await errorWindow(page), ...(await readIssue(win))};
    await win.getByRole('button', {name: 'Cancel', exact: true}).click();
    return out;
}

module.exports = {T, flat, BACK, FUTURE, watchIssues, readFilter, openIssuePage, chooseFuture, saveFuture, openScheduled, trySave, readScheduleWindow};
