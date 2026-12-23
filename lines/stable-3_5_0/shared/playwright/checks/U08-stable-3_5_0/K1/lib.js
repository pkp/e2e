// Helpers of K1/k1.js (U08 on stable-3_5_0): the Navigation tab's two tables,
// the menu window (form#navigationMenuForm, two jQuery UI sortable panels) and
// the item window. Not a script of its own.
const {signIn, screen, shot, record, idle} = require('../../../probe');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T = 20_000;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ctxUrl = (app, ctx, p = '', locale = '') => app.url(`/index.php/${ctx}${locale ? '/' + locale : ''}${p}`);

async function snap(page, name, extra = {}) {
    const s = await screen(page);
    record(name, {...s, ...extra});
    await shot(page, name, {viewport: true}).catch(() => {});
    return s;
}
async function as(page, user, ctx) { await signIn(page, user, ctx ? {contextPath: ctx} : undefined); await idle(page); }

/** The browser's own boxes, answered as `d.answer` says; a page-leave question is always accepted. */
function watchDialogs(page) {
    const d = {answer: 'dismiss', seen: []};
    page.on('dialog', async (x) => {
        d.seen.push({type: x.type(), message: x.message(), answered: x.type() === 'beforeunload' ? 'accept' : d.answer});
        if (x.type() === 'beforeunload' || d.answer === 'accept') await x.accept().catch(() => {}); else await x.dismiss().catch(() => {});
    });
    d.take = () => d.seen.splice(0);
    return d;
}

const menusTable = (page) => page.locator('table[id^="component-grid-navigationmenus-navigationmenusgrid-"]').first();
const itemsTable = (page) => page.locator('table[id^="component-grid-navigationmenus-navigationmenuitemsgrid-"]').first();

async function openNav(page, app, ctx, locale = '') {
    await page.goto('about:blank');
    if (ctx === 'index') {
        await page.goto(app.url('/index.php/index/admin/settings'));
        await idle(page);
        await page.locator('#setup-button').first().click();
        await page.locator('#nav-button').click();
    } else await page.goto(ctxUrl(app, ctx, '/management/settings/website#setup/navigationMenus', locale));
    await idle(page);
    await menusTable(page).waitFor({timeout: T});
    await itemsTable(page).waitFor({timeout: T});
    await idle(page);
    await sleep(300);
}

/** Both tables: the heading and link above each, columns, rows, the visible empty line. */
async function grids(page) {
    const read = (table, kind) => table.evaluate((t, kind) => {
        const rows = [...t.querySelectorAll('tr.gridRow')].map((tr) => {
            const c = [...tr.querySelectorAll('td')].map((td) => td.innerText.replace(/^\s*Settings\s*/, '').trim());
            return kind === 'menus' ? {title: c[0], items: c[1]} : c[0];
        });
        const wrap = t.closest('.pkp_controllers_grid');
        return {
            heading: wrap?.querySelector('h4')?.innerText.trim() ?? null,
            actions: [...(wrap?.querySelectorAll('.actions a') || [])].map((a) => a.innerText.trim()).filter(Boolean),
            heads: [...t.querySelectorAll('th')].map((h) => h.innerText.trim()),
            rows,
            empty: [...t.querySelectorAll('tbody.empty')].filter((e) => e.offsetParent !== null).map((e) => e.innerText.trim()).filter(Boolean),
        };
    }, kind);
    return {menus: await read(menusTable(page), 'menus'), items: await read(itemsTable(page), 'items')};
}

const gridRow = (page, which, title) => (which === 'menus' ? menusTable(page) : itemsTable(page)).locator('tr.gridRow')
    .filter({has: page.locator('td').first().filter({hasText: new RegExp(`^\\s*(Settings\\s*)?${esc(title)}\\s*$`)})}).first();

async function rowControls(page, which, title) {
    const row = gridRow(page, which, title);
    if (await row.locator('a.show_extras').count()) { await row.locator('a.show_extras').first().click(); await sleep(400); }
    const ctl = row.locator('xpath=following-sibling::tr[1]');
    const g = await row.evaluate((tr) => {
        const a = tr.querySelector('a.show_extras, a.hide_extras'), n = tr.nextElementSibling;
        const r = (e) => { const b = e.getBoundingClientRect(); return {x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height)}; };
        return {arrow: a && {text: a.innerText.trim() || a.textContent.trim(), ...r(a)}, row: r(tr), below: n && r(n)};
    });
    return {ctl, geometry: g, controls: await ctl.locator('a').evaluateAll((e) => e.filter((x) => x.offsetParent !== null).map((x) => x.innerText.trim()).filter(Boolean))};
}
async function rowAction(page, which, title, action) {
    const {ctl} = await rowControls(page, which, title);
    await ctl.getByRole('link', {name: action, exact: true}).first().click();
}

// ---- the menu window ----
const form = (page) => page.locator('form#navigationMenuForm:visible').first();
const win = (page) => page.locator('[role="dialog"]').filter({has: page.locator('form#navigationMenuForm')}).last();
const titleBox = (page) => form(page).locator('input[name="title"]');
const areaList = (page) => form(page).locator('select[name="areaName"]');

async function waitWin(page) { await titleBox(page).waitFor({timeout: T}); await idle(page); await sleep(700); }
async function openMenu(page, title, via = 'title') {
    if (title === null) await page.getByRole('link', {name: 'Add Menu', exact: true}).click();
    else if (via === 'title') await menusTable(page).getByRole('link', {name: title, exact: true}).first().click();
    else await rowAction(page, 'menus', title, 'Edit');
    await waitWin(page);
}
const isOpen = (page) => form(page).isVisible().catch(() => false);

/** Both panels as data: order, nesting, icons, the count beside a title, visible slots, what is blank. */
async function panels(page) {
    return page.evaluate(() => {
        const f = [...document.querySelectorAll('form#navigationMenuForm')].pop();
        const li = (e) => {
            const it = e.querySelector(':scope > .item');
            const ul = e.querySelector(':scope > ul');
            const r = ul && ul.getBoundingClientRect(), cs = ul && getComputedStyle(ul);
            const o = {
                title: it.querySelector('.item_title').innerText.replace(/\s+/g, ' ').trim(),
                icons: [...it.querySelectorAll('.item_buttons button')].map((b) => (b.classList.contains('btnSubmenuWarning') ? 'warning' : b.classList.contains('btnConditionalDisplay') ? 'eye' : b.className)),
                iconColors: [...it.querySelectorAll('.item_buttons .fa')].map((b) => getComputedStyle(b).color),
            };
            if (ul && ul.children.length) o.under = [...ul.children].filter((x) => x.tagName === 'LI' && !x.classList.contains('pkp_nav_item_placeholder')).map(li);
            if (ul && !ul.children.length && r.height > 4 && cs.borderTopStyle === 'dashed' && cs.display !== 'none') o.slot = true;
            return o;
        };
        const p = (id) => { const u = f.querySelector('#' + id); return {head: u.previousElementSibling.innerText.trim(), items: [...u.children].filter((x) => x.tagName === 'LI' && !x.classList.contains('pkp_nav_item_placeholder')).map(li), text: u.innerText.trim(), rect: (() => { const r = u.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); })()}; };
        return {assigned: p('pkpNavAssigned'), unassigned: p('pkpNavUnassigned')};
    });
}
const line = (i) => i.title + (i.icons.length ? ` [${i.icons.join(',')}]` : '') + (i.slot ? ' {slot}' : '');
const tree = (items, d = 0) => items.flatMap((i) => ['> '.repeat(d) + line(i), ...(i.under ? tree(i.under, d + 1) : [])]);
const brief = (p) => ({assigned: tree(p.assigned.items), assignedText: p.assigned.items.length ? undefined : p.assigned.text, unassigned: tree(p.unassigned.items), unassignedText: p.unassigned.items.length ? undefined : p.unassigned.text});

/** The window as data. */
async function winState(page) {
    return page.evaluate(() => {
        const f = [...document.querySelectorAll('form#navigationMenuForm')].filter((x) => x.offsetParent !== null).pop();
        if (!f) return null;
        const w = f.closest('[role="dialog"]');
        const vis = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden';
        const s = f.querySelector('select[name="areaName"]'), t = f.querySelector('input[name="title"]');
        return {
            headings: [...w.querySelectorAll('h1,h2,h3')].filter(vis).map((h) => h.innerText.trim()), label: w.getAttribute('aria-label'),
            title: {value: t.value, length: t.value.length, maxlength: t.getAttribute('maxlength'), cls: t.className, border: getComputedStyle(t).borderColor, ariaInvalid: t.getAttribute('aria-invalid')},
            titleBoxes: [...f.querySelectorAll('input[name^="title"]')].map((e) => e.name),
            area: {value: s.value, label: s.options[s.selectedIndex]?.text, options: [...s.options].map((o) => o.text), cls: s.className, border: getComputedStyle(s).borderColor},
            errors: [...w.querySelectorAll('label.error, .error, .pkp_form_error, .notifyFormError, .pkpFieldError, [class*="notification"]')].filter(vis).map((e) => e.innerText.trim()).filter(Boolean),
            labels: [...f.querySelectorAll('label, .pkp_nav_management_header, .formRequired')].filter(vis).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean),
            foot: [...f.querySelectorAll('.formButtons a, .formButtons button, .formButtons input')].filter(vis).map((e) => ({tag: e.tagName, text: e.innerText.trim(), disabled: !!e.disabled})),
            topButtons: [...w.querySelectorAll('button')].filter((b) => !f.contains(b) && vis(b)).map((b) => b.innerText.trim() || b.getAttribute('aria-label')),
        };
    });
}

const li = (page, title, panel) => form(page).locator(`#pkpNav${panel} li`).filter({has: page.locator(':scope > .item .item_title').filter({hasText: new RegExp(`^\\s*${esc(title)}(\\s+\\d+)?\\s*$`)})}).last();
const itemBox = (page, title, panel) => li(page, title, panel).locator(':scope > .item');

/**
 * Drag an item. to: {slot: title} | {panel: 'Assigned'|'Unassigned'} (its end) | {before: title} | {onto: title}.
 * hold: 'title' (the words) | 'sort' (the arrows icon) | 'blank' (the row's middle) | 'eye' | 'warning'.
 * Returns what the panels showed while it was held.
 */
async function drag(page, title, from, to, {hold = 'title', shotAs = null, drop = true, straight = false, slow = false} = {}) {
    const item = itemBox(page, title, from);
    await item.scrollIntoViewIfNeeded();
    const b = await item.boundingBox();
    let x, y = b.y + b.height / 2;
    if (hold === 'title') {
        const r = await item.locator('.item_title').evaluate((e) => { const n = [...e.childNodes].filter((c) => c.nodeType === 3 && c.textContent.trim()).pop() || e; const g = document.createRange(); g.selectNodeContents(n); const q = [...g.getClientRects()].pop(); return {x: q.x, y: q.y, w: q.width, h: q.height}; });
        x = r.x + Math.min(20, r.w / 2); y = r.y + r.h / 2;
    } else if (hold === 'sort') { const r = await item.locator('.fa-sort').boundingBox(); x = r.x + r.width / 2; }
    else if (hold === 'blank') x = b.x + b.width * 0.62;
    else { const r = await item.locator(hold === 'eye' ? '.btnConditionalDisplay' : '.btnSubmenuWarning').boundingBox(); x = r.x + r.width / 2; y = r.y + r.height / 2; }
    await page.mouse.move(x, y);
    await page.mouse.down();
    await sleep(350);
    await page.mouse.move(x + 6, y + 4, {steps: 4});
    await sleep(120);
    const started = await page.evaluate(() => !!document.querySelector('.ui-sortable-helper'));
    const held = await panels(page);
    const slots = held.assigned.items.flatMap((i) => [i, ...(i.under || [])]).filter((i) => i.slot).map((i) => i.title);
    const aim = async () => page.evaluate((to) => {
        const t = (e) => e.querySelector(':scope > .item .item_title').innerText.replace(/\s+/g, ' ').trim().replace(/ \d+$/, '');
        const find = (n) => [...document.querySelectorAll('#pkpNavAssigned li')].filter((e) => e.querySelector(':scope > .item') && !e.classList.contains('ui-sortable-helper') && t(e) === n)[0];
        const c = (r, fy = 0.5) => ({x: r.x + r.width / 2, y: r.y + r.height * fy});
        if (to.slot) { const u = find(to.slot)?.querySelector(':scope > ul'); if (!u) return null; const r = u.getBoundingClientRect(); return r.height ? {...c(r), ok: !!u.querySelector('.pkp_nav_item_placeholder')} : null; }
        if (to.before) { const e = find(to.before); const r = e.querySelector(':scope > .item').getBoundingClientRect(); const p = document.querySelector('.pkp_nav_item_placeholder'); let n = p && p.nextElementSibling; while (n && n.classList.contains('ui-sortable-helper')) n = n.nextElementSibling; return {...c(r, 0.1), ok: !!p && n === e}; }
        if (to.onto) { const r = find(to.onto).querySelector(':scope > .item').getBoundingClientRect(); return {...c(r), ok: true}; }
        const u = document.querySelector('#pkpNav' + to.panel), r = u.getBoundingClientRect(), k = [...u.children].filter((e) => !e.classList.contains('ui-sortable-helper') && !e.classList.contains('pkp_nav_item_placeholder')).pop(), kr = k && k.getBoundingClientRect();
        const p = document.querySelector('.pkp_nav_item_placeholder'); let n = p && p.nextElementSibling; while (n && n.classList.contains('ui-sortable-helper')) n = n.nextElementSibling;
        return {x: r.x + r.width / 2, y: kr ? kr.bottom - 3 : r.y + Math.max(8, Math.min(20, r.height / 2)), ok: !!p && p.parentElement === u && !n};
    }, to);
    // The list grows by its slots when a drag starts, and jQuery UI measures it again only
    // once the held item has pushed another aside: a first straight move can miss its slot.
    // So a miss is followed by a sweep over the panel; `tries` tells which move landed.
    let landed = false, tries = 0;
    if (started) {
        for (let i = 0; i < (straight ? 1 : 8) && !landed; i++) {
            if (i) {
                const r = await page.evaluate((to) => { const q = document.querySelector('#pkpNav' + (to.panel || 'Assigned')).getBoundingClientRect(); return {x: q.x + q.width / 2, y: q.y, h: q.height}; }, to);
                await page.mouse.move(r.x, r.y + r.h * 0.9, {steps: 12}); await sleep(120);
                await page.mouse.move(r.x, r.y + 4 + i, {steps: 25}); await sleep(150);
            }
            const a = await aim();
            if (!a) { await sleep(150); continue; }
            tries = i + 1;
            await page.mouse.move(a.x + i * 3, a.y, {steps: slow ? 80 : 16}); await sleep(slow ? 2000 : 180);
            const b2 = await aim();                       // the list may have shifted under the pointer
            if (b2 && !b2.ok) { await page.mouse.move(b2.x + i * 3 + 2, b2.y, {steps: 6}); await sleep(180); }
            landed = !!(await aim())?.ok;
        }
    }
    if (shotAs) await shot(page, shotAs, {viewport: true}).catch(() => {});
    if (drop) { await page.mouse.up(); await sleep(500); }
    return {started, slots, landed, tries};
}

const saveBtn = (page) => form(page).getByRole('button', {name: 'Save', exact: true});
const cancelLink = (page) => form(page).getByRole('link', {name: 'Cancel', exact: true}).or(form(page).getByRole('button', {name: 'Cancel', exact: true}));

/** Every page notice from now on: its text, when it came and went (ms). */
async function timeNotices(page, ms = 9000) {
    return page.evaluate((ms) => new Promise((done) => {
        const t0 = performance.now(), m = new Map();
        const iv = setInterval(() => {
            const now = Math.round(performance.now() - t0);
            const on = [...document.querySelectorAll('.app__notifications .pkpNotification')].map((e) => ({text: e.innerText.trim(), r: e.getBoundingClientRect()}));
            for (const o of on) { const k = m.get(o.text) || {text: o.text, from: now, rect: [o.r.x, o.r.y, o.r.width, o.r.height].map(Math.round), top: (() => { const e = document.elementFromPoint(o.r.x + o.r.width / 2, o.r.y + o.r.height / 2); return !!e && !!e.closest('.pkpNotification'); })()}; k.to = now; m.set(o.text, k); }
            if (now > ms || (m.size && [...m.values()].every((k) => now - k.to > 500))) { clearInterval(iv); done([...m.values()]); }
        }, 80);
    }), ms);
}
/** Press "Save" (a mouse press) and report the notices, their times and how the window is left. */
async function save(page, {wait = 9000} = {}) {
    const p = timeNotices(page, wait);
    const resp = page.waitForResponse((r) => /update-navigation-menu(\?|$)/.test(r.url()), {timeout: 4000}).then((r) => r.status()).catch(() => null);
    await saveBtn(page).click();
    const status = await resp;
    const early = await saveBtn(page).isEnabled({timeout: 300}).catch(() => null);
    for (let i = 0; i < 10 && (await isOpen(page)); i++) await sleep(200);
    const open = await isOpen(page);
    const st = open ? await winState(page) : null;
    const saveUsableAtOnce = open ? early : null;
    const notices = await p;
    await idle(page);
    return {sent: status !== null, status, open, notices, saveUsableAtOnce, state: st};
}

const WAYS = {
    cancel: async (page) => cancelLink(page).click({timeout: 8000}),
    back: async (page) => win(page).getByRole('button', {name: 'Close', exact: true}).click({timeout: 8000}),
    escape: async (page) => page.keyboard.press('Escape'),
    beside: async (page) => page.mouse.click(30, 450),
};

/** The public header as trees. */
async function header(page, app, ctx, locale = '', path = '') {
    await page.goto(ctxUrl(app, ctx, path, locale));
    await idle(page);
    return page.evaluate(() => {
        const t = (ul) => (ul ? [...ul.children].filter((l) => l.tagName === 'LI').map((l) => { const a = l.querySelector(':scope > a'), s = l.querySelector(':scope > ul'); return {title: a ? a.innerText.replace(/\s+/g, ' ').trim() || a.textContent.replace(/\s+/g, ' ').trim() : null, ...(s ? {under: t(s)} : {})}; }) : null);
        const pw = document.querySelector('.pkp_navigation_primary_wrapper'), uw = document.querySelector('#navigationUserWrapper');
        return {primary: t(document.querySelector('#navigationPrimary')), user: t(document.querySelector('#navigationUser')), row: pw && pw.innerText.replace(/\s+/g, ' ').trim(), right: uw && uw.innerText.replace(/\s+/g, ' ').trim()};
    });
}
const flat = (t) => (t ? t.map((n) => n.title + (n.under ? ` > [${n.under.map((c) => c.title).join(', ')}]` : '')) : null);
const hd = (h) => ({primary: flat(h.primary), user: flat(h.user), row: h.row, right: h.right});

/** The confirmation ("Remove") or "Notice" window on top. */
async function box(page) {
    return page.evaluate(() => {
        const vis = (e) => e.getClientRects().length > 0;
        const d = [...document.querySelectorAll('[data-cy="dialog"], [role="alertdialog"], [role="dialog"]')].filter((e) => vis(e) && !e.querySelector('form#navigationMenuForm, form#navigationMenuItemsForm'));
        return d.map((e) => ({heading: e.querySelector('h1,h2,h3')?.innerText.trim() ?? null, text: e.innerText.replace(/\s+/g, ' ').trim(), buttons: [...e.querySelectorAll('button, a')].filter(vis).map((b) => b.innerText.trim() || b.getAttribute('aria-label'))}));
    });
}
const topBox = (page) => page.locator('[data-cy="dialog"]:visible, [role="alertdialog"]:visible, [role="dialog"]:visible').last();
async function removeRow(page, which, title, answer) {
    await rowAction(page, which, title, 'Remove');
    await topBox(page).getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: T});
    await sleep(400);
    const b = await box(page);
    const n = timeNotices(page, 5000);
    await topBox(page).getByRole('button', {name: answer, exact: true}).click();
    const notices = await n;
    await idle(page); await sleep(700);
    return {box: b, notices};
}
/** Press an icon of an item and read, then answer, the "Notice" window. */
async function pressIcon(page, title, panel, kind, shotAs) {
    await itemBox(page, title, panel).locator(kind === 'eye' ? '.btnConditionalDisplay' : '.btnSubmenuWarning').click();
    const seen = await topBox(page).getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: 5000}).then(() => true).catch(() => false);
    await sleep(300);
    const b = await box(page);
    if (shotAs) await snap(page, shotAs, {box: b});
    if (seen) await topBox(page).getByRole('button', {name: 'OK', exact: true}).click();
    await sleep(700);
    return {box: b, after: {boxes: (await box(page)).length, windowOpen: await isOpen(page)}};
}

// ---- the item window ----
const itemForm = (page) => page.locator('form#navigationMenuItemsForm:visible').first();
async function saveItem(page, {title, type, url, edit}) {
    if (edit) await rowAction(page, 'items', edit, 'Edit'); else await page.getByRole('link', {name: 'Add item', exact: true}).click();
    await itemForm(page).locator('select[name="menuItemType"]').waitFor({timeout: T});
    await idle(page); await sleep(600);
    const types = await itemForm(page).locator('select[name="menuItemType"] option').allInnerTexts();
    await itemForm(page).locator('input[name="title[en]"]').fill(title);
    if (type) await itemForm(page).locator('select[name="menuItemType"]').selectOption({label: type});
    if (url) await itemForm(page).locator('input[name="remoteUrl[en]"]').fill(url);
    const n = timeNotices(page, 5000);
    await itemForm(page).getByRole('button', {name: 'Save', exact: true}).click();
    const notices = await n;
    await idle(page); await sleep(700);
    return {types, notices: notices.map((x) => x.text), open: await itemForm(page).isVisible().catch(() => false)};
}

module.exports = {sleep, T, ctxUrl, snap, as, watchDialogs, menusTable, itemsTable, openNav, grids, rowControls, rowAction, form, win, titleBox, areaList, openMenu, isOpen, panels, brief, winState, li, itemBox, drag, saveBtn, cancelLink, save, timeNotices, WAYS, header, flat, hd, box, topBox, removeRow, pressIcon, saveItem, itemForm};
