// Helpers of walk.js (issue report docs/issues/pkp-lib-13765-closed-window-editor-resize-error.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses.
const {expect} = require('@playwright/test');
const {idle} = require('../../../probe');
const {ParticipantsPanel, AssignParticipantWindow} = require('../../../pages/StageParticipantsPages.js');

const T = 60_000;
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per app, on PKP's default test dataset (docs/process/dataset.md). */
const CASES = {
    ojs: {id: 10, menuKey: null, review: true},
    omp: {id: 16, menuKey: null, review: true},
    ops: {id: 1, menuKey: 'workflow_5', review: false},
};

/** Open the submission's workflow by its address; returns the Participants panel. */
async function openWorkflow(page, app) {
    const c = CASES[app.name];
    const panel = new ParticipantsPanel(page, app.contextPath);
    await page.goto('about:blank');
    await panel.goto(c.id, c.menuKey ? {menuKey: c.menuKey} : {});
    await idle(page);
    return panel;
}

/** The developer tools' Network settings: "Disable cache" with "3G" (true) or "No throttling" (false). */
async function throttle(page, cdp, on) {
    await cdp.send('Network.enable');
    await cdp.send('Network.setCacheDisabled', {cacheDisabled: on});
    await cdp.send(
        'Network.emulateNetworkConditions',
        on
            ? {offline: false, latency: 2000, downloadThroughput: 50_000, uploadThroughput: 50_000}
            : {offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1}
    );
}

/** Every editor TinyMCE holds on the page: whether its field is still in the page, and its state. */
function editors(page) {
    return page.evaluate(() =>
        (window.tinymce ? window.tinymce.get() : []).map((e) => ({
            field: e.id.replace(/-[0-9a-f]{10,}$/, ''),
            inPage: !!(e.getElement() && e.getElement().isConnected),
            initialized: !!e.initialized,
            hasWindow: e.iframeElement ? !!e.getWin() : null,
        }))
    );
}

/** Wait until a rich text field of this name is in the page, whether or not its editor has loaded. */
async function fieldShown(page, name) {
    await page.waitForFunction((n) => !!document.querySelector(`textarea.richContent[name="${n}"]`), name, {timeout: T});
}

/** Wait until every rich text field in the page has a loaded editor. */
async function editorsReady(page) {
    await page.waitForFunction(
        () => {
            const fields = [...document.querySelectorAll('textarea.richContent')];
            return fields.length && fields.every((f) => window.tinymce.get(f.id)?.initialized);
        },
        null,
        {timeout: T}
    );
}

/**
 * Wait until TinyMCE has done all it will do with the editors it holds: each one is loaded, or has
 * built its frame outside the page, or none is left. True for the unpatched and the patched code.
 */
async function editorsAtRest(page) {
    await idle(page);
    await page.waitForFunction(
        () =>
            window.tinymce.get().every((e) => {
                const inPage = e.getElement() && e.getElement().isConnected;
                return inPage ? e.initialized : !!e.iframeElement;
            }),
        null,
        {timeout: T}
    );
    await idle(page);
}

/** Give the browser window this width, and wait until the page has handled its resize. */
async function resizeTo(page, width) {
    await page.setViewportSize({width, height: 900});
    await page.waitForFunction((w) => window.innerWidth === w, width);
    // the resize event is dispatched with the next frame
    await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 100)))));
}

/** Make the browser window narrower, then wider; returns the page's script errors meanwhile. */
async function resizeTwice(page, errors) {
    const from = errors.length;
    const sizes = [];
    for (const width of [1000, 1280]) {
        await resizeTo(page, width);
        sizes.push({width, errors: errors.slice(from).length});
    }
    return {sizes, errors: errors.slice(from)};
}

/** "Participants" › "Assign": press it, without waiting for the form's editor. */
async function pressAssign(page) {
    await page.locator('[data-cy="workflow-secondary-items"] button').filter({hasText: /^\s*Assign\s*$/}).first().click();
    return new AssignParticipantWindow(page);
}

/** The Assign Participant window by its title: its form, and so its role list, may not have loaded yet. */
function assignDialog(page) {
    return page.getByRole('dialog', {name: 'Assign Participant'}).last();
}

/** Press the Assign Participant window's "<" (named "Close") and wait for the window to go. */
async function closeAssign(page) {
    await assignDialog(page).getByRole('button', {name: 'Close', exact: true}).first().click();
    await expect(assignDialog(page)).toHaveCount(0, {timeout: T});
}

/** "Reviewers" › "Add Reviewer": press it, without waiting for the form's editor. */
async function pressAddReviewer(page) {
    await page.locator('[data-cy="reviewer-manager"]').getByRole('button', {name: 'Add Reviewer', exact: true}).click();
}

/** The Add Reviewer window's "Create New Reviewer" link; waits for that form's boxes. */
async function pressCreateNewReviewer(page) {
    await page.locator('a, button').filter({hasText: /^\s*Create New Reviewer\s*$/}).first().click();
    await page.locator('input[name="username"]').waitFor({timeout: T});
}

/** The text of the one editor whose field has this name and is in the page. */
function editorText(page, name) {
    return page.evaluate((n) => {
        const f = document.querySelector(`textarea.richContent[name="${n}"]`);
        const e = f && window.tinymce.get(f.id);
        return e ? e.getContent({format: 'text'}).trim() : null;
    }, name);
}

/** Type at the end of that editor. */
async function typeInEditor(page, name, text) {
    const id = await page.locator(`textarea.richContent[name="${name}"]`).first().getAttribute('id');
    const body = page.frameLocator(`[id="${id}_ifr"]`).locator('body');
    await body.click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type(text);
    await expect(body).toContainText(text);
}

module.exports = {T, CASES, flat, openWorkflow, throttle, editors, fieldShown, editorsReady, editorsAtRest, resizeTo, resizeTwice, pressAssign, closeAssign, pressAddReviewer, pressCreateNewReviewer, editorText, typeInEditor};
