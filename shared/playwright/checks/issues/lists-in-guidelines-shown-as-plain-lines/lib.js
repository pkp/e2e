// Helpers of walk.js (issue report docs/issues/pkp-lib-14128-lists-in-guidelines-shown-as-plain-lines.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses.
const {idle} = require('../../../probe');
const {waitForEditorReady, editorIdOf} = require('../../../support/richtext.js');

const T = 30_000;
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** What is typed into a box: an opening line, two bullets, two numbers, a quote. */
const LINES = {
    intro: 'lr1228d Before you start:',
    bullets: ['lr1228d bullet one', 'lr1228d bullet two'],
    numbers: ['lr1228d number one', 'lr1228d number two'],
    quote: 'lr1228d a quoted line',
};

/**
 * Replace the content of one rich-text box (the first iframe whose id starts with `idPrefix`, the
 * primary language's) with LINES, pressing the box's own "Bullet list", "Numbered list" and
 * "Blockquote". Returns the buttons found, the box's HTML and how the editor itself draws it.
 */
async function typeFormatted(page, idPrefix) {
    const frame = page.locator(`iframe[id^="${idPrefix}"]`).first();
    await frame.waitFor({state: 'visible', timeout: T});
    await waitForEditorReady(page, await editorIdOf(frame));
    const field = page.locator('.pkpFormField--richTextarea').filter({has: page.locator(`iframe[id^="${idPrefix}"]`)}).first();
    const press = async (name) => {
        const b = field.locator(`button[aria-label="${name}"]`);
        const n = await b.count();
        if (n) await b.first().click();
        return n;
    };
    const body = frame.contentFrame().locator('body');
    const key = (k) => page.keyboard.press(k);
    const type = (t) => page.keyboard.type(t);
    const buttons = {};
    await body.click();
    await key('Control+A');
    await key('Delete');
    await type(LINES.intro);
    await key('Enter');
    for (const [name, items] of [['Bullet list', LINES.bullets], ['Numbered list', LINES.numbers]]) {
        buttons[name] = await press(name);
        await type(items[0]);
        await key('Enter');
        await type(items[1]);
        await key('Enter');
        await key('Enter');
    }
    buttons.Blockquote = await press('Blockquote');
    await type(LINES.quote);
    await sleep(400);
    return {buttons, html: await body.evaluate((el) => el.innerHTML), drawn: await drawn(body)};
}

/** How the browser draws the lists, quotes and paragraphs under `root`: markers and indents. */
async function drawn(root) {
    return root.evaluate((el) =>
        [...el.querySelectorAll('ul, ol, blockquote, p')]
            .filter((n) => n.textContent.trim() && n.getClientRects().length)
            .map((n) => {
                const c = getComputedStyle(n);
                return {
                    tag: n.tagName.toLowerCase(),
                    text: n.textContent.replace(/\s+/g, ' ').trim().slice(0, 60),
                    marker: /^(UL|OL)$/.test(n.tagName) ? c.listStyleType : undefined,
                    indent: `${c.paddingLeft}+${c.marginLeft}`,
                    gap: `${c.marginTop}/${c.marginBottom}`,
                };
            }));
}

/** Press "Save" of the form in `panel`; the answer's status. */
async function save(page, panel) {
    const saved = page.waitForResponse((r) => r.request().method() !== 'GET' && /\/contexts\/\d+/.test(r.url()), {timeout: T});
    await panel.getByRole('button', {name: 'Save', exact: true}).filter({visible: true}).first().click();
    const status = (await saved).status();
    await panel.locator('.pkpFormPage__status', {hasText: 'Saved'}).first().waitFor({timeout: T}).catch(() => {});
    return status;
}

/** The reviewer's review page of a submission, at step 1. */
async function openReview(page, app, id) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/reviewer/submission/${id}`));
    await page.getByRole('button', {name: /Accept Review, Continue to Step #2/}).waitFor({timeout: T});
    await idle(page);
}

/** "Accept Review, Continue to Step #2" (the consent box ticked when shown); returns step 2's form. */
async function accept(page) {
    const consent = page.locator('input[type="checkbox"][name="privacyConsent"]');
    if (await consent.count()) await consent.check();
    await page.getByRole('button', {name: /Accept Review, Continue to Step #2/}).click();
    await page.getByRole('button', {name: 'Continue to Step #3'}).waitFor({timeout: T});
    await idle(page);
    return page.locator('form#reviewStep2Form');
}

/** "Continue to Step #3", then the guidelines link there; returns {link, dialog}. */
async function openGuidelinesWindow(page) {
    await page.getByRole('button', {name: 'Continue to Step #3'}).click();
    const link = page.locator('#viewGuidelines a, #viewGuidelines button').first();
    await link.waitFor({timeout: T});
    await idle(page);
    const text = flat(await link.innerText());
    await link.click();
    const dialog = page.getByRole('dialog').filter({hasText: LINES.intro}).last();
    await dialog.waitFor({timeout: T});
    await sleep(500);
    return {link: text, dialog};
}

module.exports = {T, LINES, flat, sleep, typeFormatted, drawn, save, openReview, accept, openGuidelinesWindow};
