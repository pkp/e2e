// Helpers of walk.js (docs/issues/pkp-lib-14153-refused-actions-show-raw-codes.md). Requiring this file runs nothing.
const fs = require('fs');
const os = require('os');
const path = require('path');
const {execFileSync} = require('child_process');
const {idle, settled} = require('../../../probe');

const T = 60_000;
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const topWindow = (page) => page.locator('[role="dialog"]:visible').last();

/** As an editor, the submission's workflow by its dashboard address. */
async function openWorkflow(page, app, id, button) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/dashboard/editorial?workflowSubmissionId=${id}`));
    await page.getByRole('button', {name: button, exact: true}).first().waitFor({state: 'visible', timeout: T});
    await idle(page);
}

/** Press the decision `label` and take its wizard to "Record Decision"; the steps and the request's status. */
async function recordDecision(page, label) {
    const out = {steps: [], request: null};
    page.on('response', (r) => {
        if (/\/decisions(\?|$)/.test(r.url()) && r.request().method() === 'POST') out.request = r.status();
    });
    await page.getByRole('button', {name: label, exact: true}).first().click();
    await page.locator('h1').filter({hasText: label}).first().waitFor({timeout: T});
    const done = page.getByText('View Submission Summary');
    for (let i = 0; i < 8 && !(await done.count()); i++) {
        await idle(page);
        if (await page.getByText('Email Templates').count()) {
            await page.locator('.composer__loadingTemplateMask').waitFor({state: 'hidden', timeout: 30_000}).catch(() => {});
            await settled(page, page.frameLocator('iframe.tox-edit-area__iframe').last().locator('body'));
        }
        out.steps.push(flat(await page.locator('h1').first().innerText().catch(() => null), 120));
        const record = page.getByRole('button', {name: /^Record (Editorial )?Decision$/});
        if (await record.count()) {
            await record.first().click();
            await done.first().waitFor({timeout: T});
            break;
        }
        await page.getByRole('button', {name: 'Continue', exact: true}).click();
        await sleep(400);
    }
    await idle(page);
    return out;
}

/** What the review page's "Add" (3.5: "Add discussion") opens: the windows' text and the refused requests. */
async function pressAdd(page) {
    const requests = [];
    const on = async (r) => {
        if (/\/participants|queries-grid|add-query|read-query/.test(r.url())) {
            requests.push({status: r.status(), path: r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 200), body: r.status() >= 400 ? flat(await r.text().catch(() => null), 300) : undefined});
        }
    };
    page.on('response', on);
    const add = page.locator('[data-cy="discussion-manager"]').getByRole('button', {name: 'Add', exact: true})
        .or(page.getByRole('link', {name: 'Add discussion', exact: true}));
    await add.first().waitFor({state: 'visible', timeout: T});
    await add.first().click();
    await topWindow(page).waitFor({timeout: T});
    await idle(page);
    await sleep(1500);
    const windows = (await page.locator('[role="dialog"]:visible').allInnerTexts()).map((t) => flat(t, 900));
    page.off('response', on);
    return {requests, windows};
}

/** `allow_plugin_install` in the install's config.inc.php set to `value`. */
function setInstallPolicy(app, value) {
    const text = fs.readFileSync(app.configFile, 'utf8');
    const next = text.replace(/^allow_plugin_install\s*=.*$/m, `allow_plugin_install = ${value}`);
    if (!/^allow_plugin_install\s*=/m.test(next)) throw new Error('no allow_plugin_install line');
    fs.writeFileSync(app.configFile, next);
}

/** The app's own plugins/generic/webFeed packed as webFeed.tar.gz, outside the checkout. */
function packWebFeed(app) {
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'webfeed-')), 'webFeed.tar.gz');
    execFileSync('tar', ['-czf', file, '-C', path.join(app.root, 'plugins/generic'), 'webFeed']);
    return file;
}

module.exports = {T, flat, sleep, topWindow, openWorkflow, recordDecision, pressAdd, setInstallPolicy, packWebFeed};
