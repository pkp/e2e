// Helpers of walk.js here. Requiring this file runs nothing; each helper presses or reads what a person does.
const path = require('path');
const {idle} = require('../../../probe');
const T = 30_000;
const flat = (t) => String(t).replace(/\s+/g, ' ').trim();

/** Settings › Website › "Content" › "Comments": "Enable Public Comments", "Save". */
async function enableComments(page, app) {
    const {CommentsSettingsTab} = require(path.join(app.suiteDir, 'pages', 'ReaderCommentsPages.js'));
    const tab = new CommentsSettingsTab(page, app.contextPath);
    await tab.goto();
    if (await tab.box().isChecked()) return 'already on';
    await tab.box().check();
    await tab.save();
    return 'ticked and saved';
}

/** Settings › Website › "Plugins": tick "Eidos"; "Appearance" › "Theme": choose it, "Save". */
async function useEidos(page, app) {
    const open = async (top, side) => {
        await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/website`));
        await idle(page);
        await page.locator(`#${top}-button`).first().click();
        if (side) await page.locator(`#${side}-button`).first().click();
        await idle(page);
    };
    await open('plugins');
    const box = page.locator('tr.gridRow').filter({hasText: 'Eidos'}).locator('input[type=checkbox]').first();
    await box.waitFor({timeout: T});
    if (!(await box.isChecked())) { await box.click(); await idle(page); }
    await open('appearance', 'theme');
    const panel = page.locator('#theme');
    await panel.locator('select').first().selectOption({label: 'Eidos'});
    const saved = page.waitForResponse((r) => /\/theme$/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    return (await saved).status();
}

/** An article's page, on Eidos with its "Comments" tab opened; returns the comments block. */
async function openArticle(page, app, id, eidos) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/article/view/${id}`));
    await idle(page);
    if (eidos) await page.locator('.article-tabs-list-triggers').getByRole('tab', {name: /^\s*Comments\b/}).click();
    await page.waitForTimeout(800);
    return page.locator(eidos ? '.article-tab-comments' : '#public-comments');
}

const readBlock = async (page, block) => ({
    preview: (await page.getByText('This is a preview and has not been published').count()) > 0,
    boxes: await block.getByRole('textbox').count(),
    block: (await block.count()) ? flat(await block.innerText()) : null,
});

/** Press the form's button and read the answer, the window it opens and what the box holds. */
async function submit(page, block, eidos) {
    const answered = page.waitForResponse((r) => /\/api\/v1\/comments$/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
    await block.getByRole('button', {name: eidos ? 'Submit comment' : 'Submit', exact: true}).click();
    const answer = await answered;
    await page.waitForTimeout(1200);
    const dialog = page.getByRole('dialog').last();
    const window = (await dialog.isVisible()) ? flat(await dialog.innerText()) : null;
    const read = {status: answer.status(), answer: answer.ok() ? 'stored' : await answer.json().catch(() => null), window};
    if (window) await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    read.box = await block.getByRole('textbox').first().inputValue({timeout: 5000});
    return read;
}

/** The article's workflow › "Title & Abstract" › "Unpublish", confirmed. */
async function unpublish(page, app, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await idle(page);
    const workflow = page.getByRole('dialog').first();
    const entry = workflow.getByRole('link', {name: 'Title & Abstract', exact: true}).first();
    await workflow.getByRole('link', {name: /^Publication$/}).first().waitFor({timeout: T}).catch(() => {});
    if (!(await entry.isVisible())) await workflow.getByRole('link', {name: /^Publication$/}).first().click();
    await entry.click();
    await page.getByRole('button', {name: 'Unpublish', exact: true}).click();
    const done = page.waitForResponse((r) => r.url().includes('/unpublish'), {timeout: T});
    await page.getByRole('dialog').filter({hasText: "Are you sure you don't want this to be published?"})
        .getByRole('button', {name: 'Unpublish', exact: true}).click();
    return (await done).status();
}

/** A new version of the article made from its current one and published, with the workflow's API requests. */
async function publishNewVersion(page, app, id) {
    return page.evaluate(async (base) => {
        const send = async (method, url, body) => {
            const r = await fetch(url, {method, headers: {'X-Csrf-Token': pkp.currentUser.csrfToken, 'Content-Type': 'application/json'}, body: body && JSON.stringify(body)});
            return {status: r.status, body: await r.json().catch(() => null)};
        };
        const current = (await send('GET', base)).body.currentPublicationId;
        const made = await send('POST', `${base}/publications/${current}/version`, {versionStage: 'VoR', versionIsMinor: true});
        if (made.status !== 200) return {made};
        const published = await send('PUT', `${base}/publications/${made.body.id}/publish`, {});
        return {from: current, made: made.body.id, published: published.status, ...(published.status === 200 ? {} : {answer: published.body})};
    }, app.url(`/index.php/${app.contextPath}/api/v1/submissions/${id}`));
}

module.exports = {publishNewVersion, flat, enableComments, useEidos, openArticle, readBlock, submit, unpublish};
