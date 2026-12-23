// Helpers of walk.js (docs/issues/pkp-lib-12035-recommending-editor-cannot-open-round.md).
// Requiring this file runs nothing. Each helper presses what a person presses or types an address,
// records what it meets and does not throw on a missing control, so the same walk runs with a fix
// in or out.
const {idle, sql} = require('../../../probe');

const T = 30_000;
const SHORT = {timeout: 2_000}; // for a read of an element the page may not have, once idle() has run
const flat = (s, n = 400) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** The submission's review rounds as stored, oldest first (read only, to compare with the screen). */
function rounds(app, submissionId) {
    const rows = sql(app, `select review_round_id, stage_id, round from review_rounds where submission_id = ${Number(submissionId)} order by 1`);
    return rows ? rows.split('\n').map((l) => { const [id, stageId, round] = l.split('|').map(Number); return {id, stageId, round}; }) : [];
}

/** Open a submission's workflow by its address, on the page it opens on by itself. */
async function openWorkflow(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await idle(page);
    await page.locator('[role="dialog"]:visible').first().waitFor({timeout: T}).catch(() => {});
    await page.waitForFunction(() => !document.body.innerText.includes('Loading'), null, {timeout: 15_000}).catch(() => {});
    await idle(page);
    await page.waitForTimeout(800);
}

/** The open workflow page: its heading, status, right-hand actions (text and buttons) and header buttons. */
const readWorkflow = (page) => page.evaluate(() => {
    const vis = (e) => e.getClientRects().length > 0;
    const txt = (e) => e.innerText.replace(/\s+/g, ' ').trim();
    const root = [...document.querySelectorAll('[role=dialog]')].filter(vis)[0];
    if (!root) return {noWorkflow: true, text: document.body.innerText.replace(/\s+/g, ' ').trim().slice(0, 300)};
    const actions = root.querySelector('[data-cy="workflow-action-items"]');
    const heads = [...root.querySelectorAll('h1,h2,h3')].filter(vis);
    const status = heads.find((x) => /Status$/i.test(txt(x)));
    const header = root.querySelector('[data-cy="sidemodal-header"]');
    return {
        headings: heads.map(txt).slice(0, 4),
        status: status ? txt(status.parentElement).slice(0, 300) : null,
        actionsText: actions ? txt(actions).slice(0, 400) : null,
        buttons: actions ? [...actions.querySelectorAll('button, a')].filter(vis).map(txt).filter(Boolean) : [],
        headerButtons: header ? [...header.querySelectorAll('button, a')].filter(vis).map(txt).filter(Boolean) : null,
        roundsInMenu: [...root.querySelectorAll('nav a, nav button, [role=menuitem], [role=treeitem]')].map(txt).filter((t) => /^(Review )?Round \d+$/.test(t)),
    };
});

const onWizard = (page) => /\/decision\/record\//.test(page.url());

/** Press the action `name` on the open workflow, answering a window that asks first. {absent: true} when it is not offered. */
async function pressDecision(page, name) {
    const btn = page.locator('[role="dialog"]:visible').first().locator('[data-cy="workflow-action-items"]').getByRole('button', {name, exact: true}).first();
    if (!(await btn.count())) return {absent: true};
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
    await idle(page);
    return {windows, onWizard: onWizard(page), address: page.url().replace(/^https?:\/\/[^/]+/, '')};
}

/** What an address of a decision's page shows. */
async function readDecisionAddress(page, app, address) {
    await page.goto('about:blank');
    const r = await page.goto(app.url(address));
    await idle(page).catch(() => {});
    await page.waitForTimeout(500);
    return {address, status: r && r.status(), landed: page.url().replace(/^https?:\/\/[^/]+/, ''), h1: flat(await page.locator('h1').last().innerText(SHORT).catch(() => null)), main: flat(await page.locator('main').first().innerText(SHORT).catch(() => page.locator('body').innerText()), 300)};
}

/** "Continue" through the decision's pages, "Record Decision": the headings, the request's status, the window that follows. */
async function throughWizard(page) {
    const rec = page.getByRole('button', {name: 'Record Decision', exact: true}).first();
    const pages = [];
    for (let n = 1; n < 8; n++) {
        await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: T}).catch(() => {});
        await idle(page);
        await page.waitForTimeout(500);
        pages.push(flat(await page.locator('main h1').first().innerText(SHORT).catch(() => null), 120));
        if (await rec.isVisible().catch(() => false)) break;
        const cont = page.getByRole('button', {name: 'Continue', exact: true}).first();
        if (!(await cont.isVisible().catch(() => false))) break;
        await cont.click();
        await idle(page);
    }
    if (!(await rec.isVisible().catch(() => false))) return {pages, noRecordButton: true};
    const requests = [];
    const listen = (r) => { if (/\/submissions\/\d+\/decisions/.test(r.url()) && r.request().method() !== 'GET') requests.push({path: new URL(r.url()).pathname, status: r.status()}); };
    page.on('response', listen);
    await rec.click();
    await idle(page);
    await page.waitForFunction(() => [...document.querySelectorAll('[role=dialog]')].some((e) => e.getClientRects().length), null, {timeout: T}).catch(() => {});
    await page.waitForTimeout(800);
    page.off('response', listen);
    return {pages, requests, done: flat(await page.locator('[role="dialog"]:visible').last().innerText(SHORT).catch(() => null))};
}

/** Participants › "Assign": the role, "Search", the person, "Only allowed to recommend" ticked, "OK". */
async function assignLimited(page, app, id, role, person) {
    const {ParticipantsPanel} = require('../../../pages/StageParticipantsPages.js');
    const panel = new ParticipantsPanel(page, app.contextPath);
    await openWorkflow(page, app, id);
    const win = await panel.openAssign();
    await idle(page);
    await win.chooseRole(role);
    await win.search();
    await win.choosePerson(person);
    await win.recommendOnlyBox().waitFor({state: 'visible', timeout: T});
    await win.recommendOnlyBox().check();
    await win.ok();
    await openWorkflow(page, app, id);
    return (await panel.rowLines()).find((l) => l.includes(person)) || null;
}

module.exports = {flat, rounds, openWorkflow, readWorkflow, pressDecision, readDecisionAddress, throughWizard, assignLimited};
