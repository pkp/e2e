// Helpers of I1224/i1224.js (U08 on main): the item window (form#navigationMenuItemsForm), the notices
// with their times, a public page's frame, the role window. Not a script of its own; the Navigation tab
// and the menu window come from ../K2/lib.js, the editorial chrome from ../K4/lib.js.
const {screen, shot, record, idle, signIn, signOut} = require('../../../probe');
const M = require('../K2/lib.js');

const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

/** The browser's own boxes, answered as `d.answer` says; a page-leave question is always accepted. */
function watchDialogs(page) {
    const d = {answer: 'accept', seen: []};
    page.on('dialog', async (x) => {
        d.seen.push(`${x.type()}: ${x.message()}`);
        if (x.type() === 'beforeunload' || d.answer === 'accept') await x.accept().catch(() => {}); else await x.dismiss().catch(() => {});
    });
    d.take = () => d.seen.splice(0);
    return d;
}

// ---- the item window ----
const form = (page) => page.locator('form#navigationMenuItemsForm:visible').first();
const win = (page) => page.locator('[role="dialog"]').filter({has: page.locator('form#navigationMenuItemsForm')}).last();
const typeList = (page) => form(page).locator('select[name="menuItemType"]');
const field = (page, name) => form(page).locator(`[name="${name}"]`).first();
const saveBtn = (page) => form(page).getByRole('button', {name: 'Save', exact: true});
const backBtn = (page) => win(page).getByRole('button', {name: 'Close', exact: true});
const isOpen = (page) => form(page).isVisible().catch(() => false);

async function open(page, title = null) {
    if (title === null) await page.getByRole('link', {name: 'Add item', exact: true}).click();
    else await M.rowAction(page, 'items', title, 'Edit');
    await typeList(page).waitFor({timeout: T});
    await idle(page);
    await sleep(700);
}
async function setType(page, label) { await typeList(page).selectOption({label}); await sleep(500); }

/** The window as data: the heading, the type and its texts, the visible boxes, any message or mark in it. */
async function state(page) {
    return page.evaluate(() => {
        const f = [...document.querySelectorAll('form#navigationMenuItemsForm')].filter((x) => x.offsetParent !== null).pop();
        if (!f) return null;
        const w = f.closest('[role="dialog"]') || f;
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const s = f.querySelector('select[name="menuItemType"]'), sec = f.querySelector('#menuItemTypeSection');
        const t = (e) => e.innerText.replace(/\s+/g, ' ').trim();
        return {
            heading: [...w.querySelectorAll('h1,h2')].filter(vis).map(t),
            type: s.options[s.selectedIndex]?.text, options: [...s.options].map((o) => o.text),
            typeTexts: sec ? [...sec.querySelectorAll('label, .label, .sub_label')].filter(vis).map(t).filter(Boolean) : null,
            boxes: [...f.querySelectorAll('input[name], textarea[name], select[name]')].filter((e) => e.type !== 'hidden' && vis(e))
                .map((e) => ({name: e.name, value: String(e.value).slice(0, 80), marked: /(^|\s)error(\s|$)/.test(e.className) || e.getAttribute('aria-invalid') === 'true' || undefined})),
            errors: [...f.querySelectorAll('label.error, .pkp_form_error, .notifyFormError, #navigationMenuItemFormNotification')].filter(vis).map(t).filter(Boolean),
            foot: [...f.querySelectorAll('button, a.cancelButton, input[type=submit]')].filter(vis).map((e) => ({text: t(e), disabled: !!e.disabled})).filter((b) => b.text),
        };
    });
}

/** Every page notice from now on: its text, when it came and went (ms), whether it lies on top. */
function timeNotices(page, ms = 6000) {
    return page.evaluate((ms) => new Promise((done) => {
        const t0 = performance.now(), m = new Map();
        const iv = setInterval(() => {
            const now = Math.round(performance.now() - t0);
            for (const e of document.querySelectorAll('.app__notifications .pkpNotification')) {
                const text = e.innerText.replace(/\s+/g, ' ').trim(), r = e.getBoundingClientRect();
                const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
                const k = m.get(text) || {text, from: now, onTop: !!top && e.contains(top)};
                k.to = now; m.set(text, k);
            }
            if (now > ms || (m.size && [...m.values()].every((k) => now - k.to > 500))) { clearInterval(iv); done([...m.values()]); }
        }, 80);
    }), ms);
}

/** Press "Save" alone; the answer, the notices, how the window is left. */
async function save(page, {wait = 6000} = {}) {
    const n = timeNotices(page, wait).catch((e) => [{text: `lost: ${flat(e.message, 80)}`}]);
    let sent = 0, answer = null;
    const on = async (r) => { if (/update-navigation-menu-item/.test(r.url())) { sent++; answer = {http: r.status(), status: await r.json().then((j) => j.status).catch(() => null)}; } };
    page.on('response', on);
    await saveBtn(page).click();
    await sleep(1200);
    const at = (await isOpen(page)) ? await state(page) : null;
    const notices = await n;
    page.off('response', on);
    await idle(page);
    return {sent, answer, notices, open: await isOpen(page), errors: at?.errors, marked: at?.boxes.filter((b) => b.marked).map((b) => b.name), boxes: at?.boxes.map((b) => [b.name, b.value])};
}
const short = (r) => ({sent: r.sent, answer: r.answer, notices: r.notices.map((n) => `${n.text} @${n.from}-${n.to}`), open: r.open, errors: r.errors, marked: r.marked, boxes: r.boxes});

async function add(page, title, type, boxes = {}, opts = {}) {
    await open(page);
    await field(page, 'title[en]').fill(title);
    await setType(page, type);
    for (const [k, v] of Object.entries(boxes)) await field(page, k).fill(v);
    return save(page, {wait: 3000, ...opts});
}

const WAYS = {
    back: (page) => backBtn(page).click({timeout: 8000}),
    escape: (page) => page.keyboard.press('Escape'),
    beside: (page) => page.mouse.click(30, 450),
};

/** The "Remove" of a row, answered "OK". */
async function removeRow(page, which, title) {
    await M.rowAction(page, which, title, 'Remove');
    const ok = page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible, [data-cy="dialog"]:visible').last().getByRole('button', {name: 'OK', exact: true});
    await ok.waitFor({timeout: T});
    await sleep(300);
    await ok.click();
    await idle(page); await sleep(900);
}

/** A public page as data: its header menus, title, heading, trail, message. */
async function frame(page) {
    return page.evaluate(() => {
        const t = (e) => (e ? e.textContent.replace(/\s+/g, ' ').trim() : null);
        const menu = (id) => { const ul = document.getElementById(id); return ul ? [...ul.children].map((li) => { const a = li.querySelector(':scope > a'), sub = li.querySelector(':scope > ul'); return {title: t(a), href: a && a.getAttribute('href'), ...(sub ? {under: [...sub.querySelectorAll('a')].map((x) => ({title: t(x), href: x.getAttribute('href')}))} : {})}; }) : null; };
        const main = document.querySelector('.pkp_structure_main, main');
        const toggle = document.querySelector('.pkp_site_nav_toggle');
        return {
            url: location.href.replace(/^https?:\/\/[^/]+/, ''), lang: document.documentElement.lang, title: document.title,
            header: !!document.querySelector('header.pkp_structure_head'),
            toggle: toggle ? {text: t(toggle), shown: toggle.getClientRects().length > 0} : null,
            primary: menu('navigationPrimary'), user: menu('navigationUser'),
            search: t(document.querySelector('.pkp_navigation_search_wrapper a')),
            skip: [...document.querySelectorAll('.cmp_skip_to_content a')].map(t),
            crumbs: t(document.querySelector('.cmp_breadcrumbs')),
            h1: [...document.querySelectorAll('h1')].map(t),
            main: (main || document.body).innerText.replace(/\s+/g, ' ').trim().slice(0, 400),
            links: main ? [...main.querySelectorAll('a[href]')].slice(0, 12).map((a) => `${t(a)} -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`) : [],
            sidebar: !!document.querySelector('.pkp_structure_sidebar'), footer: !!document.querySelector('.pkp_structure_footer_wrapper, .pkp_footer_content, .pkp_brand_footer'),
        };
    });
}
const names = (m) => (m ? m.map((i) => i.title + (i.under ? ` > [${i.under.map((u) => u.title).join(', ')}]` : '')) : null);

async function as(page, user, ctx) {
    if (!user) { await signOut(page).catch(() => {}); return; }
    await signIn(page, user, ctx ? {contextPath: ctx} : {});
    await idle(page).catch(() => {});
}

module.exports = {M, T, sleep, flat, rel, watchDialogs, form, win, typeList, field, saveBtn, backBtn, isOpen, open, setType, state, timeNotices, save, short, add, WAYS, removeRow, frame, names, as, screen, shot, record, idle};
