// Helpers of walk.js (pkp/pkp-lib#12136). Requiring this file runs nothing. Every helper drives
// the screens a person uses; `stored()` only reads the database for the Evidence. openWorkflow
// and publish are copied from ../issue-section-order-changes-with-journal/lib.js and unpublish
// from ../rtl-toc-page-range-order/lib.js, so this folder stands alone.
const {expect} = require('@playwright/test');
const {screen, record, shot, idle, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const controls = (page) => page.locator('[data-cy="workflow-controls-right"]');

const ISSUE = 'Vol. 1 No. 2 (2014)';
const FIRST = 1; // "The Signalling Theory Dividends: …", published, with an unpublished newer version
const SECOND = 17; // "Antimicrobial, heavy metal resistance …", published

async function snap(page, name) {
    let s;
    try {
        s = await screen(page);
    } catch (e) {
        s = {url: page.url(), error: flat(e.message, 200)};
    }
    record(name, s);
    await shot(page, name).catch(() => {});
    return s;
}

/** The current issue's page as a signed-out visitor sees it, loaded `times` times: the distinct orders. */
async function readIssue(page, app, name, times = 5) {
    const orders = [];
    for (let i = 0; i < times; i++) {
        await page.goto(app.url(`/index.php/${app.contextPath}/en/issue/current`));
        const titles = await page.locator('.obj_issue_toc .obj_article_summary').evaluateAll((els) =>
            els.map((e) => {
                const a = e.querySelector('.title a');
                return `${a.href.split('/').pop()} ${a.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)}`;
            })
        );
        orders.push(titles.join(' | '));
    }
    await snap(page, name);
    return {loads: times, orders: [...new Set(orders)]};
}

/** Issues › "Back Issues" › the issue's "Edit" › "Table of Contents". */
async function openToc(page, app) {
    const {IssuesAdmin} = require('../../../pages/IssuesPages.js');
    const admin = new IssuesAdmin(page, app.contextPath);
    await admin.goto('Back Issues');
    const win = await admin.openManagement('Back Issues', ISSUE);
    await win.openTab('Table of Contents');
    return win;
}

/** Open a submission's workflow from the editorial dashboard address (it opens on the newest version). */
async function openWorkflow(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await idle(page).catch(() => {});
    await page.getByRole('dialog').getByRole('navigation').getByRole('link', {name: 'Publication'}).first().waitFor({timeout: T});
    await sleep(1200);
}

/** "Unpublish" in the header, then in the window that asks. */
async function unpublish(page) {
    await controls(page).getByRole('button', {name: 'Unpublish', exact: true}).click();
    const button = page.getByRole('dialog').filter({hasText: /Are you sure/}).last().getByRole('button', {name: 'Unpublish', exact: true});
    await button.waitFor({state: 'visible', timeout: T});
    await sleep(500);
    const answered = page.waitForResponse((r) => /\/unpublish$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: T});
    await button.click();
    const r = await answered;
    await controls(page).getByRole('button', {name: /^(Publish|Schedule For Publication)$/}).first().waitFor({timeout: T});
    await idle(page).catch(() => {});
    await sleep(800);
    return r.status();
}

/** The header's "Publish", then each window until the publish call answers, the issue kept. */
async function publish(page, issue = ISSUE) {
    const published = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 90_000});
    let done = false;
    published.then(() => { done = true; }, () => { done = true; });
    const header = controls(page).getByRole('button', {name: /^(Publish|Schedule For Publication)$/}).first();
    await header.waitFor({state: 'visible', timeout: T});
    const out = {button: flat(await header.innerText(), 60), windows: []};
    await header.click();
    for (let i = 0; i < 6 && !done; i++) {
        const dlg = page.getByRole('dialog').last();
        const btn = dlg.getByRole('button', {name: /^(Confirm|Publish|Schedule For Publication)$/}).last();
        const shown = await btn.waitFor({state: 'visible', timeout: 15_000}).then(() => true).catch(() => false);
        if (done) break;
        if (!shown) continue;
        await sleep(1200);
        const w = {};
        const assign = dlg.locator('input[name="assignment"]');
        if (await assign.count()) {
            w.arrivesAs = await assign.evaluateAll((els) => els.filter((e) => e.checked).map((e) => (e.closest('label') || e.parentElement).textContent.trim()));
            const radio = dlg.getByRole('radio', {name: 'Assign To Current/Back Issue', exact: true});
            if (!(await radio.isChecked().catch(() => false))) await radio.check();
            const select = dlg.locator('select[name="issueId"]');
            await expect(select).toBeVisible({timeout: T});
            w.issueArrives = flat(await select.locator('option:checked').innerText().catch(() => null), 80);
            const value = await select.locator('option').filter({hasText: issue}).first().getAttribute('value');
            await select.selectOption(value || '');
            await sleep(400);
        }
        w.text = flat(await dlg.innerText().catch(() => null), 500);
        out.windows.push(w);
        await btn.click();
        await sleep(1500);
    }
    out.publish = (await published).status();
    await controls(page).getByRole('button', {name: /^(Unpublish|Unschedule)$/}).first().waitFor({timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
    await sleep(800);
    return out;
}

/** What the database holds (Evidence only): each article's current version, its `seq` and its rows' places on disk. */
function stored(app) {
    return sql(app, `select s.submission_id, p.publication_id, p.seq, s.ctid as submission_row, p.ctid as publication_row from submissions s join publications p on p.publication_id = s.current_publication_id where p.issue_id is not null order by s.submission_id`).split('\n');
}

module.exports = {T, sleep, flat, ISSUE, FIRST, SECOND, snap, readIssue, openToc, openWorkflow, unpublish, publish, stored};
