// Helpers of K2/k2.js (U08 on stable-3_5_0): the item window
// (form#navigationMenuItemsForm), the header's links with their addresses, and
// the settings pages. Not a script of its own; the tables and the menu window
// come from ../K1/lib.js.
const {screen, shot, record, idle} = require('../../../probe');
const L = require('../K1/lib.js');
const {sleep, T, ctxUrl, rowAction, timeNotices} = L;

const form = (page) => page.locator('form#navigationMenuItemsForm:visible').first();
const win = (page) => page.locator('[role="dialog"]').filter({has: page.locator('form#navigationMenuItemsForm')}).last();
const typeList = (page) => form(page).locator('select[name="menuItemType"]');
const field = (page, name) => form(page).locator(`[name="${name}"]`).first();
const saveBtn = (page) => form(page).getByRole('button', {name: 'Save', exact: true});
const backBtn = (page) => win(page).getByRole('button', {name: 'Close', exact: true});
const isOpen = (page) => form(page).isVisible().catch(() => false);

/** Open "Add item" (title null) or an item's "Edit". */
async function open(page, title = null) {
    if (title === null) await page.getByRole('link', {name: 'Add item', exact: true}).click();
    else await rowAction(page, 'items', title, 'Edit');
    await typeList(page).waitFor({timeout: T});
    await idle(page);
    await sleep(700);
}
async function setType(page, label) { await typeList(page).selectOption({label}); await sleep(700); }

/** The window as data: what is visible in it, box by box. */
async function state(page) {
    return page.evaluate(() => {
        const f = [...document.querySelectorAll('form#navigationMenuItemsForm')].filter((x) => x.offsetParent !== null).pop();
        if (!f) return null;
        const w = f.closest('[role="dialog"]') || f;
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const s = f.querySelector('select[name="menuItemType"]');
        const sec = f.querySelector('#menuItemTypeSection');
        const t = (e) => e.innerText.replace(/\s+/g, ' ').trim();
        return {
            heading: [...w.querySelectorAll('h1,h2')].filter(vis).map(t),
            type: s.options[s.selectedIndex]?.text, options: [...s.options].map((o) => o.text),
            typeTexts: [...sec.querySelectorAll('label, .label, .sub_label')].filter(vis).map(t).filter(Boolean),
            typeName: (s.labels ? [...s.labels].map((l) => l.innerText.trim()) : []),
            boxes: [...f.querySelectorAll('input[name], textarea[name], select[name]')].filter((e) => e.type !== 'hidden').filter((e) => vis(e) || (e.tagName === 'TEXTAREA' && e.parentElement && vis(e.parentElement)))
                .map((e) => ({name: e.name, value: String(e.value).slice(0, 60), length: String(e.value).length, max: e.getAttribute('maxlength'), cls: /(^|\s)error(\s|$)/.test(e.className) || undefined, color: getComputedStyle(e).backgroundColor, border: getComputedStyle(e).borderColor, invalid: e.getAttribute('aria-invalid') === 'true' || undefined})),
            langBoxes: [...f.querySelectorAll('input[name*="["], textarea[name*="["]')].map((e) => e.name),
            labels: [...f.querySelectorAll('label, .label')].filter(vis).map(t).filter(Boolean),
            errors: [...f.querySelectorAll('label.error, .pkp_form_error, .notifyFormError')].filter(vis).map((e) => ({text: t(e), for: e.getAttribute('for')})).filter((e) => e.text),
            notes: [...f.querySelectorAll('p, blockquote')].filter(vis).map(t).filter(Boolean),
            formButtons: [...f.querySelectorAll('button, a.cancelButton, input[type=submit]')].filter(vis).map((e) => ({text: t(e), disabled: !!e.disabled})).filter((b) => b.text),
            windowButtons: [...w.querySelectorAll('button')].filter((b) => !f.contains(b) && vis(b)).map((b) => t(b) || b.getAttribute('aria-label')),
        };
    });
}

/** Press "Save" alone; the answer, the notices with their times, and how the window is left. */
async function save(page, {wait = 6000, press = null} = {}) {
    const n = timeNotices(page, wait);
    let sent = 0, answer = null;
    const on = async (r) => { if (/update-navigation-menu-item/.test(r.url())) { sent++; answer = {http: r.status(), status: await r.json().then((j) => j.status).catch(() => null)}; } };
    page.on('response', on);
    await (press ? press() : saveBtn(page).click());
    await sleep(1200);
    const at = (await isOpen(page)) ? await state(page) : null;
    const notices = (await n).map((x) => ({text: x.text, from: x.from, to: x.to, rect: x.rect, top: x.top}));
    page.off('response', on);
    await idle(page);
    return {sent, answer, notices, open: await isOpen(page), errors: at?.errors, marked: at?.boxes.filter((b) => b.cls || b.invalid).map((b) => b.name), saveDisabled: at?.formButtons.find((b) => b.text === 'Save')?.disabled, state: at};
}
/** Without the long state: for the log. */
const short = (r) => ({sent: r.sent, answer: r.answer, notices: r.notices.map((n) => `${n.text} @${n.from}-${n.to}`), open: r.open, errors: r.errors?.map((e) => `${e.for}: ${e.text}`), marked: r.marked});

/** Add an item and save it (title, type, and other boxes by name). */
async function add(page, title, type, boxes = {}) {
    await open(page);
    await field(page, 'title[en]').fill(title);
    await setType(page, type);
    for (const [k, v] of Object.entries(boxes)) { const f = field(page, k); if ((await f.evaluate((e) => e.tagName)) === 'SELECT') await f.selectOption({label: v}); else await f.fill(v); }
    return save(page, {wait: 3500});
}

const WAYS = {
    back: (page) => backBtn(page).click({timeout: 8000}),
    escape: (page) => page.keyboard.press('Escape'),
    beside: (page) => page.mouse.click(30, 450),
};

/** The header's links with their addresses, top level and nested. */
async function links(page, app, ctx, locale = '', path = '') {
    const resp = await page.goto(ctx === 'index' ? app.url('/index.php/index' + (locale ? '/' + locale : '') + path) : ctxUrl(app, ctx, path, locale));
    await idle(page);
    return page.evaluate(([status]) => {
        const t = (ul) => (ul ? [...ul.children].filter((l) => l.tagName === 'LI').map((l) => { const a = l.querySelector(':scope > a'), s = l.querySelector(':scope > ul'); return {title: (a ? a.textContent : l.textContent).replace(/\s+/g, ' ').trim(), href: a && a.getAttribute('href'), target: (a && a.getAttribute('target')) || undefined, ...(s ? {under: t(s)} : {})}; }) : null);
        return {status, primary: t(document.querySelector('#navigationPrimary')), user: t(document.querySelector('#navigationUser'))};
    }, [resp ? resp.status() : null]);
}
const names = (t) => (t ? t.map((n) => n.title + (n.under ? ` > [${n.under.map((c) => c.title).join(', ')}]` : '')) : null);

async function settings(page, app, ctx, section, top, side) {
    await page.goto('about:blank');
    await page.goto(ctxUrl(app, ctx, `/management/settings/${section}`));
    await idle(page);
    if (top) { await page.locator(`[id="${top}-button"]`).first().click(); await idle(page); await sleep(500); }
    if (side) { await page.getByRole('tab', {name: side, exact: true}).filter({visible: true}).first().click(); await idle(page); await sleep(600); }
}
/** Save the Vue settings form holding `sel`. */
async function saveForm(page, sel) {
    const f = page.locator('form').filter({has: page.locator(sel)}).first();
    const w = page.waitForResponse((r) => /\/api\/v1\//.test(r.url()) && r.request().method() !== 'GET', {timeout: 8000}).then((r) => r.status()).catch(() => null);
    await f.getByRole('button', {name: 'Save', exact: true}).click();
    const status = await w;
    await page.locator('[role="status"]:has-text("Saved")').first().waitFor({timeout: 6000}).catch(() => {});
    const errors = await f.locator('.pkpFieldError').allInnerTexts().catch(() => []);
    await sleep(500);
    return {status, errors};
}
/** The page a link lands on. */
async function landing(page) {
    await page.waitForLoadState('load').catch(() => {});
    await idle(page);
    return page.evaluate(() => ({url: location.href.replace(/^https?:\/\/127\.0\.0\.1:\d+/, ''), h1: [...document.querySelectorAll('h1')].map((h) => h.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean).slice(0, 3), text: (document.querySelector('.pkp_structure_main, main') || document.body).innerText.replace(/\s+/g, ' ').trim().slice(0, 160)}));
}

module.exports = {form, win, typeList, field, saveBtn, backBtn, isOpen, open, setType, state, save, short, add, WAYS, links, names, settings, saveForm, landing, screen, shot, record};
