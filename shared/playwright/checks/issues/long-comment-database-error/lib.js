// Helpers of walk.js here. Requiring this file runs nothing; each helper presses or reads what a person does.
const {idle} = require('../../../probe');
const T = 60_000;
const flat = (t, n = 105) => (t == null ? null : String(t).replace(/\s+/g, ' ').trim().slice(0, n));

/** The article's page; returns its comments block. */
async function openArticle(page, app, ctx, id) {
    await page.goto(app.url(`/index.php/${ctx}/en/article/view/${id}`));
    await idle(page);
    const block = page.locator('#public-comments');
    await block.getByRole('textbox').first().waitFor({timeout: T});
    await page.waitForTimeout(800);
    return block;
}

/** Every comment on the page: the length of its text, how it starts, and whether it waits for approval. */
async function comments(block) {
    return block.locator('article').evaluateAll((all) => all.map((a) => {
        const body = a.querySelector('[class*="messageBody"]');
        const text = body ? body.textContent.trim() : '';
        return {letters: text.length, starts: text.slice(0, 30), pending: Boolean(a.querySelector('[class*="NeedsApproval"]'))};
    }));
}

/** Press `button` and read the answer of the request `pattern` names, and the "Error" window when one opens. */
async function press(page, button, pattern) {
    const answered = page.waitForResponse((r) => pattern.test(r.url()) && r.request().method() === 'POST', {timeout: T});
    await button.click();
    const answer = await answered;
    await page.waitForTimeout(1500);
    await idle(page);
    const out = {status: answer.status(), answer: answer.ok() ? 'stored' : flat(await answer.text().catch(() => null))};
    const error = page.getByRole('dialog').filter({has: page.getByRole('heading', {name: 'Error', exact: true})}).last();
    out.errorWindow = (await error.count()) && (await error.isVisible()) ? flat(await error.innerText()) : null;
    out.windows = await page.getByRole('dialog').filter({visible: true}).count();
    return out;
}

/** Close the "Error" window with its "OK", when it is open. */
async function pressOk(page) {
    const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last();
    if (!(await ok.count())) return false;
    await ok.click();
    await page.waitForTimeout(900);
    return true;
}

/** Type (paste) a comment and press "Submit"; what the box holds afterwards. */
async function comment(page, block, text) {
    const box = block.getByRole('textbox').first();
    await box.fill(text);
    const out = {typed: text.length, bytes: Buffer.byteLength(text), ...(await press(page, block.getByRole('button', {name: 'Submit', exact: true}), /\/api\/v1\/comments$/))};
    out.ok = await pressOk(page);
    out.boxAfter = (await box.inputValue()).length;
    return out;
}

/** "…" › "Report" on the comment that holds `on`, the reason typed, "Submit". */
async function report(page, block, on, text) {
    await block.locator('article').filter({hasText: on}).first().getByRole('button').first().click();
    await page.getByRole('menuitem', {name: 'Report', exact: true}).click();
    const dialog = page.getByRole('dialog').filter({hasText: 'Report Comment'}).last();
    await dialog.getByRole('textbox').fill(text);
    const out = {typed: text.length, bytes: Buffer.byteLength(text), ...(await press(page, dialog.getByRole('button', {name: 'Submit', exact: true}), /\/api\/v1\/comments\/\d+\/reports$/))};
    out.ok = await pressOk(page);
    out.reportWindowLeft = await page.getByRole('dialog').filter({hasText: 'Report Comment'}).filter({visible: true}).count();
    return out;
}

/** The Comments page: the row whose comment starts with `starts`, "…" › "View Comment"; reads the panel, presses "Approve Comment" when asked. */
async function moderate(page, app, ctx, starts, {approve = false} = {}) {
    await page.goto(app.url(`/index.php/${ctx}/en/management/settings/userComments`));
    await idle(page);
    const row = page.locator('main [role="tabpanel"]:visible tr').filter({hasText: starts}).first();
    await row.waitFor({timeout: T});
    await row.getByRole('button', {name: 'More Actions'}).click();
    await page.getByRole('menuitem', {name: 'View Comment', exact: true}).click();
    const panel = page.getByRole('dialog').last();
    await panel.getByText(starts).first().waitFor({timeout: T});
    const out = {panelLetters: (await panel.innerText()).length};
    const reports = panel.locator('table tbody tr');
    out.reportRows = await reports.count();
    if (approve) {
        const done = page.waitForResponse((r) => /\/setApproval/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
        await panel.getByRole('button', {name: 'Approve Comment', exact: true}).click();
        out.approve = (await done).status();
        await idle(page);
    }
    return out;
}

module.exports = {flat, openArticle, comments, comment, report, moderate};
