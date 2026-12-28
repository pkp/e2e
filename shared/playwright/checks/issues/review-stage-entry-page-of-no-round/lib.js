// Helpers of walk.js (U71 OMP7 with U24 A6: the review stage's own side-menu entry opens a page
// that belongs to no round; docs/issues/U71-OMP7-review-stage-entry-page-of-no-round.md).
// Requiring this file runs nothing. Self-contained: `flat` and `openWorkflow` were copied from
// ../change-file-keeps-first-upload/lib.js, `workflowHeading` from
// ../author-revision-filed-on-earlier-internal-round/lib.js.
const {idle, sql, settled} = require('../../../probe');

const T = 60_000;

/** One line of text, at most `n` characters. */
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const W = {flat};

/** Open a submission's workflow by address (the dashboard's "View"), optionally on a side-menu page. */
async function openWorkflow(page, app, id, menuKey, view = 'editorial') {
    const locale = app.line === 'stable-3_4_0' || app.line === 'stable-3_3_0' ? '' : '/en';
    await page.goto(app.url(`/index.php/${app.contextPath}${locale}/dashboard/${view}?workflowSubmissionId=${id}${menuKey ? `&workflowMenuKey=${menuKey}` : ''}`));
    await idle(page);
}

/** The open workflow's "Workflow: …" heading. */
const workflowHeading = async (page) => {
    const h = page.locator('[role="dialog"]:visible').first().getByRole('heading', {name: /^Workflow:/}).first();
    return flat(await h.innerText().catch(() => null), 120);
};

/** Collect the page's console errors and uncaught errors; `take()` returns those since the last take. */
function watchErrors(page) {
    let seen = [];
    page.on('console', (m) => { if (m.type() === 'error') seen.push(W.flat(m.text(), 2000)); });
    page.on('pageerror', (e) => seen.push(`pageerror: ${W.flat(e.stack || e.message, 2000)}`));
    return {take: () => { const out = seen; seen = []; return out; }};
}

/** Open the submission's workflow from the dashboard's address ("My Submissions" for an author), on `key` when given. */
async function open(page, app, id, {author = false, key} = {}) {
    await page.goto('about:blank');
    await openWorkflow(page, app, id, key, author ? 'mySubmissions' : 'editorial');
    await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
    await idle(page);
    await page.waitForTimeout(700);
    await idle(page);
}

/** Reload the page as it stands and wait for the workflow window. */
async function reload(page) {
    await page.reload();
    await page.locator('[data-cy="sidemodal-header"]').first().waitFor({timeout: T});
    await idle(page);
    await page.waitForTimeout(700);
    await idle(page);
}

/** The workflow's side-menu entries, top to bottom: label, whether it is the selected one, aria-expanded. */
const menu = (page) => page.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    const root = [...document.querySelectorAll('[role=dialog]')].filter(vis)[0] || document.body;
    return [...root.querySelectorAll('.p-panelmenu a, [data-pc-name="panelmenu"] a')].filter(vis).map((a) => {
        const holder = a.closest('[aria-expanded]');
        return {
            label: a.innerText.replace(/\s+/g, ' ').trim(),
            selected: /bg-selection-dark/.test(a.className),
            expanded: holder ? holder.getAttribute('aria-expanded') : null,
        };
    });
});

/** Press the side-menu entry whose label is exactly `label` (the first such). Returns whether it was there. */
async function pressEntry(page, label) {
    const found = await page.evaluate((label) => {
        const vis = (e) => e.getClientRects().length > 0;
        const root = [...document.querySelectorAll('[role=dialog]')].filter(vis)[0] || document.body;
        document.querySelectorAll('[data-u71c-entry]').forEach((e) => e.removeAttribute('data-u71c-entry'));
        const hit = [...root.querySelectorAll('.p-panelmenu a, [data-pc-name="panelmenu"] a')].filter(vis)
            .find((a) => a.innerText.replace(/\s+/g, ' ').trim() === label);
        if (hit) hit.setAttribute('data-u71c-entry', '1');
        return !!hit;
    }, label);
    if (!found) return false;
    await page.locator('[data-u71c-entry="1"]').first().click();
    await idle(page);
    await page.waitForTimeout(700);
    await idle(page);
    return true;
}

/** The rounds in view right under the stage's entry `entry`, from what `menu()` read. */
function roundsUnder(items, entry) {
    const at = items.findIndex((m) => m.label === entry);
    if (at < 0) return null;
    const out = [];
    for (let i = at + 1; i < items.length && /^Review Round \d+$/.test(items[i].label); i++) out.push(items[i].label);
    return out;
}

/** Press the stage's entry (`label` null) or the round `label` when it is in view under that entry. */
async function pressUnder(page, entry, label) {
    if (label && !(roundsUnder(await menu(page), entry) || []).includes(label)) return 'not in view';
    return pressEntry(page, label || entry);
}

/** Rows of the workflow's table named `name` (null when the page has no such table). */
async function rows(page, name) {
    const table = page.getByRole('table', {name, exact: true}).first();
    if (!(await table.count()) || !(await table.isVisible().catch(() => false))) return null;
    return (await table.locator('tbody tr').allInnerTexts()).map((t) => W.flat(t, 160));
}

/**
 * What the open workflow shows: its heading, the address's menu key, the status box (heading and
 * first line), the panels of the main and right-hand columns, the decision buttons, the
 * "Reviewers" rows and the side menu.
 */
async function state(page) {
    const win = page.locator('[role="dialog"]:visible').first();
    const texts = async (sel) => (await win.locator(sel).allInnerTexts().catch(() => [])).map((x) => W.flat(x, 80)).filter(Boolean);
    const primary = W.flat(await win.locator('[data-cy="workflow-primary-items"]').first().innerText().catch(() => null), 4000);
    const lines = (await win.locator('[data-cy="workflow-primary-items"]').first().innerText().catch(() => '')).split('\n').map((l) => l.trim()).filter(Boolean);
    const at = lines.findIndex((l) => /^(round \d+ )?status$/i.test(l));
    return {
        heading: await workflowHeading(page),
        key: new URL(page.url()).searchParams.get('workflowMenuKey'),
        status: at < 0 ? null : `${lines[at]} / ${lines[at + 1] || ''}`,
        panels: await texts('[data-cy="workflow-primary-items"] h3:visible'),
        right: await texts('[data-cy="workflow-secondary-items"] h3:visible, [data-cy="workflow-secondary-items"] h2:visible'),
        buttons: await texts('[data-cy="workflow-action-items"] button:visible'),
        reviewers: await rows(page, 'Reviewers'),
        primaryLength: primary ? primary.length : 0,
        menu: await menu(page),
    };
}

/** Press "Add Reviewer" and read the window it opens: its title and text, and the legacy request behind it. Closes it. */
async function addReviewer(page) {
    const button = page.locator('[role="dialog"]:visible').first().getByRole('button', {name: 'Add Reviewer', exact: true}).first();
    if (!(await button.count())) return {offered: false};
    const requests = [];
    const onResponse = (r) => { if (/reviewer-grid|reviewer\/reviewer/.test(r.url())) requests.push(`${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 260)}`); };
    page.on('response', onResponse);
    await button.click();
    const win = page.getByRole('dialog', {name: /Add Reviewer/i}).last();
    await win.waitFor({timeout: T});
    await idle(page);
    const text = await settled(page, win);
    page.off('response', onResponse);
    const out = {offered: true, window: W.flat(text, 400), requests};
    const close = win.getByRole('button', {name: /^(Close|Cancel)/}).first();
    if (await close.count()) { await close.click().catch(() => {}); await page.waitForTimeout(1500); }
    return out;
}

/**
 * Press the main column's file button `label` ("Upload" beside "Revisions Uploaded",
 * "Upload/Select Files" beside "Files for Review") and read the window it opens: its title, its
 * text and the request behind it. Closes it. Records, never throws, when the button is not there.
 */
async function fileWindow(page, label) {
    const visible = page.locator('[role="dialog"]:visible');
    const button = visible.first().locator('[data-cy="workflow-primary-items"]').getByRole('button', {name: label, exact: true}).first();
    if (!(await button.count())) return {offered: false};
    const before = await visible.count();
    const requests = [];
    const onResponse = (r) => { if (/\$\$\$call\$\$\$/.test(r.url())) requests.push(`${r.status()} ${r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 320)}`); };
    page.on('response', onResponse);
    await button.click();
    await page.waitForFunction((n) => [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length).length > n, before, {timeout: T});
    await idle(page);
    const win = visible.last();
    const text = await settled(page, win);
    page.off('response', onResponse);
    const out = {
        offered: true,
        title: W.flat(await win.locator('h1, h2').first().innerText().catch(() => null), 160),
        window: W.flat(text, 400),
        requests,
    };
    await win.getByRole('button', {name: /^(Close|Cancel)/}).first().click({timeout: 8000}).catch(() => {});
    await page.waitForTimeout(1500);
    out.closed = (await visible.count()) <= before;
    return out;
}

/** The submission's review rounds as stored: {id, stageId, round}, oldest first. */
function rounds(app, submissionId) {
    const out = sql(app, `select review_round_id, stage_id, round from review_rounds where submission_id = ${Number(submissionId)} order by stage_id, round`);
    return out ? out.split('\n').map((l) => { const [id, stageId, round] = l.split('|').map(Number); return {id, stageId, round}; }) : [];
}

module.exports = {T, flat, openWorkflow, workflowHeading, watchErrors, open, reload, menu, pressEntry, roundsUnder, pressUnder, rows, state, addReviewer, fileWindow, rounds};
