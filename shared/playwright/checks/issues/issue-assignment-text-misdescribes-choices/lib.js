// Helpers for walk.js (pkp/pkp-lib#13134). Requiring this file runs nothing. The panel helpers are
// copied from ../future-issue-schedule-only-publishes-now/lib.js, cut to what this walk needs.
const path = require('path');
const {idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Open a submission's workflow afresh (about:blank first: the same address does not reload). */
async function openWorkflow(page, app, sid) {
    const {PublicationScreen} = require(path.join(app.suiteDir, 'pages', 'PublicationMetadataPages.js'));
    const pub = new PublicationScreen(page, app.contextPath);
    await page.goto('about:blank');
    await pub.gotoWorkflow(sid);
    await idle(page).catch(() => {});
    await sleep(800);
    return pub;
}

/** "Title & Abstract" › the publish button › "Review Publishing Details", settled. */
async function openPanel(page, app, sid) {
    const pub = await openWorkflow(page, app, sid);
    await pub.openEntry('Title & Abstract');
    const panel = await pub.pressPublish();
    await panel.locator('input[name="assignment"]').first().waitFor({state: 'visible', timeout: T});
    await sleep(1000);
    return {pub, panel};
}

/** The "Publication Settings" page's form (the one holding "Pages"), settled. */
async function openSettings(page, app, sid) {
    const pub = await openWorkflow(page, app, sid);
    await pub.openEntry('Publication Settings');
    const pages = page.locator('input[name="pages"]').first();
    await pages.waitFor({state: 'visible', timeout: T});
    const form = page.locator('form').filter({has: pages}).last();
    await form.locator('input[name="assignment"]').first().waitFor({state: 'visible', timeout: T});
    await idle(page).catch(() => {});
    await sleep(1000);
    return {pub, form};
}

/** Every field of `scope`, in order: its heading, its help sentence and, for radios, its choices. */
async function readFields(scope) {
    return scope.evaluate((root) => {
        const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : null);
        return [...root.querySelectorAll('.pkpFormField')].map((f) => ({
            heading: text(f.querySelector('legend, .pkpFormFieldLabel')),
            help: text(f.querySelector('.pkpFormField__description')),
            choices: [...f.querySelectorAll('input[type="radio"]')].map((r) => text(r.closest('label'))),
            assignment: !!f.querySelector('input[name="assignment"]'),
        }));
    });
}

/** In the open panel: "Version of Record", "Major", the choice and its issue, "Confirm". Reads the window and presses nothing in it. */
async function windowFor(page, pub, panel, choice, issue) {
    await pub.fillVersionDetails(panel);
    await panel.getByRole('radio', {name: choice, exact: true}).check();
    if (issue) await pub.selectIssueOption(panel, issue);
    await sleep(800);
    await panel.getByRole('button', {name: 'Confirm', exact: true}).click();
    const question = page.getByRole('dialog').filter({hasText: /Are you sure you want to/}).last();
    await question.waitFor({state: 'visible', timeout: T});
    const out = {
        window: flat((await question.innerText()).replace(/^[\s\S]*?Close/, '')),
        buttons: (await question.getByRole('button').allInnerTexts()).map((s) => flat(s, 40)),
    };
    return out;
}

module.exports = {T, sleep, flat, openWorkflow, openPanel, openSettings, readFields, windowFor};
