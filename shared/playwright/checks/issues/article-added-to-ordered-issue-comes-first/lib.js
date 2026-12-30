// Helpers of walk.js (pkp/pkp-lib#8998). Requiring this file runs nothing. Every helper drives the
// screens a person uses; `stored()` only reads the database for the Evidence. Most are copied from
// ../issue-articles-change-order-between-loads/lib.js, and openEntryPage and setSection from
// ../issue-section-order-changes-with-journal/lib.js, so this folder stands alone.
const {expect} = require('@playwright/test');
const {screen, record, shot, idle, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const controls = (page) => page.locator('[data-cy="workflow-controls-right"]');
const v35 = (app) => /3_5/.test(app.line || '');

const ISSUE = 'Vol. 1 No. 2 (2014)';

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
        const rows = await page.locator('.obj_issue_toc .sections .section').evaluateAll((sections) =>
            sections.map((s) => {
                const t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : '');
                const arts = [...s.querySelectorAll('.obj_article_summary .title a')].map((a) => `${a.href.split('/').pop()} ${t(a).slice(0, 32)}`);
                return arts.length ? `[${t(s.querySelector('h2'))}] ${arts.join(' | ')}` : '';
            }).filter(Boolean)
        );
        orders.push(rows.join(' '));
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

const articles = async (win) => (await win.tocOutline()).filter((t) => !t.startsWith('# '));

/** "Order", one article dragged above or below another (by a pattern of each title), "Done". */
async function order(page, app, moving, target, where = 'above') {
    const win = await openToc(page, app);
    const before = await win.tocOutline();
    const titles = await articles(win);
    await win.tocOrdering().start();
    await win.dragArticle(titles.find((t) => moving.test(t)), titles.find((t) => target.test(t)), where);
    await sleep(800);
    const status = (await win.tocOrdering().done()).status();
    await sleep(800);
    return {before, status, after: await win.tocOutline()};
}

/** "Remove" on an article of the "Table of Contents", answered "OK". */
async function removeArticle(page, app, title) {
    const win = await openToc(page, app);
    const dialog = await win.openRemove((await articles(win)).find((t) => title.test(t)));
    const answered = page.waitForResponse((r) => /remove-article/.test(r.url()), {timeout: T});
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    const status = (await answered).status();
    await sleep(1200);
    return {status, after: await win.tocOutline()};
}

/**
 * Open a submission's workflow from the editorial dashboard address, on its newest version's
 * "Title & Abstract" (an unpublished submission opens on its stage).
 */
async function openWorkflow(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await idle(page).catch(() => {});
    await page.getByRole('dialog').getByRole('navigation').getByRole('link', {name: 'Publication'}).first().waitFor({timeout: T});
    await sleep(1200);
    const header = controls(page).getByRole('button', {name: /^(Publish|Schedule For Publication|Unpublish|Unschedule)$/}).first();
    if (!(await header.isVisible().catch(() => false))) {
        await page.getByRole('dialog').getByRole('navigation').getByRole('link', {name: 'Title & Abstract', exact: true}).last().click();
        await header.waitFor({state: 'visible', timeout: T});
        await idle(page).catch(() => {});
        await sleep(800);
    }
}

/** The version's page holding "Section" (main: "Publication Settings"; 3.5: "Issue"). */
async function openEntryPage(page, app) {
    const entry = v35(app) ? 'Issue' : 'Publication Settings';
    const link = page.getByRole('dialog').getByRole('navigation').getByRole('link', {name: entry, exact: true}).last();
    if (!(await link.isVisible().catch(() => false))) {
        await page.getByRole('dialog').getByRole('navigation').getByRole('link', {name: 'Publication'}).first().click();
        await sleep(500);
    }
    await link.click();
    await idle(page).catch(() => {});
    await sleep(1500);
}

/** "Section" on that page set by its title, then "Save". */
async function setSection(page, app, title) {
    await openEntryPage(page, app);
    const select = page.locator('select[name="sectionId"]:visible').first();
    await expect(select).toBeVisible({timeout: T});
    await select.selectOption({label: title});
    const saved = page.waitForResponse((r) => /\/publications\/\d+$/.test(new URL(r.url()).pathname) && r.request().method() === 'POST', {timeout: T});
    await page.getByRole('button', {name: 'Save', exact: true}).last().click();
    const r = await saved;
    await idle(page).catch(() => {});
    await sleep(800);
    return {status: r.status(), sent: flat(r.request().postData(), 600)};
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

/**
 * The header's "Publish" or "Schedule For Publication", then each window until the publish call
 * answers, the issue chosen where a window asks for it. Records what each window said, and what the
 * page sent when it saved the publication.
 */
async function publish(page, name) {
    const sent = [];
    const listen = (r) => {
        if (/\/publications\/\d+(\/publish)?$/.test(new URL(r.url()).pathname) && r.method() !== 'GET') sent.push(`${r.method()} ${new URL(r.url()).pathname.split('/').slice(-4).join('/')} ${flat(r.postData(), 500) || ''}`);
    };
    page.on('request', listen);
    const published = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname) && r.request().method() !== 'GET', {timeout: 90_000});
    let done = false;
    published.then(() => { done = true; }, () => { done = true; });
    const header = controls(page).getByRole('button', {name: /^(Publish|Schedule For Publication)$/}).first();
    await header.waitFor({state: 'visible', timeout: T});
    const out = {button: flat(await header.innerText(), 60), windows: []};
    await header.click();
    for (let i = 0; i < 6 && !done; i++) {
        const dlg = page.getByRole('dialog').last();
        const btn = dlg.getByRole('button', {name: /^(Confirm|Save|Publish|Schedule For Publication)$/}).last();
        const shown = await btn.waitFor({state: 'visible', timeout: 15_000}).then(() => true).catch(() => false);
        if (done) break;
        if (!shown) continue;
        await sleep(1200);
        const w = {};
        // main asks a first version for its "Publication Stage" and "Revision Significance"
        for (const [field, label] of [['versionStage', 'Version of Record (VoR)'], ['versionIsMinor', 'Major Revision']]) {
            const box = dlg.locator(`select[name="${field}"]`);
            if (!(await box.count())) continue;
            const arrives = flat(await box.locator('option:checked').innerText().catch(() => ''), 60);
            w[field] = arrives || '(empty)';
            if (!arrives) await box.selectOption({label});
        }
        const radio = dlg.getByRole('radio', {name: 'Assign To Current/Back Issue', exact: true});
        if (await radio.count()) {
            w.arrivesAs = (await radio.isChecked().catch(() => false)) ? 'Assign To Current/Back Issue' : 'another choice';
            if (w.arrivesAs === 'another choice') await radio.check();
        }
        const select = dlg.locator('select[name="issueId"]');
        if ((await radio.count()) || (await select.count())) {
            await expect(select).toBeVisible({timeout: T});
            w.issueArrives = flat(await select.locator('option:checked').innerText().catch(() => null), 80);
            await select.selectOption((await select.locator('option').filter({hasText: ISSUE}).first().getAttribute('value')) || '');
            await sleep(400);
        }
        w.text = flat(await dlg.innerText().catch(() => null), 500);
        w.pressed = flat(await btn.innerText().catch(() => null), 60);
        out.windows.push(w);
        await snap(page, `${name}-window-${i + 1}`);
        await btn.click();
        await sleep(1500);
    }
    out.publish = (await published).status();
    await controls(page).getByRole('button', {name: /^(Unpublish|Unschedule)$/}).first().waitFor({timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
    await sleep(800);
    page.off('request', listen);
    out.sent = sent;
    return out;
}

/** What the database holds (Evidence only): every version in the issue, its section, `seq` and status. */
function stored(app) {
    return sql(app, `select submission_id, publication_id, section_id, seq, status from publications where issue_id = 1 order by section_id, seq, submission_id, publication_id`).split('\n').map((r) => {
        const [s, p, sec, seq, st] = r.split('|');
        return `article ${s} (publication ${p}) section ${sec} seq ${seq} status ${st}`;
    });
}

module.exports = {T, sleep, flat, ISSUE, snap, readIssue, openToc, order, removeArticle, openWorkflow, setSection, unpublish, publish, stored};
