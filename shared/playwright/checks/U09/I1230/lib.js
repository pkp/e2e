// Helpers of I1230/i1230.js: the item window, the static page window, the block window, their
// TinyMCE boxes, the public page read as data (from the 3.5 claim check's K1/lib.js, driven here
// against `main`). Every record() and shot() name opens with the running part (`setPart()`), so that
// parts run side by side share no file. Not a script of its own.
const {screen, shot, record, idle, signIn} = require('../../../probe');

const T = 30_000;
let partName = '';
const setPart = (p) => { partName = p; };
const pre = (name) => `${partName}-${name}`;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const line = (t, n = 400) => String(t ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const bare = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const ctxUrl = (app, ctx, p = '', locale = '') => app.url(`/index.php/${ctx}${locale ? '/' + locale : ''}${p}`);

async function snap(page, name, extra = {}) {
    const s = await screen(page);
    record(pre(name), {...s, ...extra});
    await shot(page, pre(name), {viewport: true}).catch(() => {});
    return s;
}
async function as(page, user, ctx) { await signIn(page, user, ctx ? {contextPath: ctx} : undefined); await idle(page); }

// ---- Settings › Website › "Setup" › "Navigation" ----
const itemsTable = (page) => page.locator('table[id^="component-grid-navigationmenus-navigationmenuitemsgrid-"]').first();
async function openNav(page, app, ctx, locale = 'en') {
    await page.goto('about:blank');
    if (ctx === 'index') {
        await page.goto(app.url('/index.php/index/admin/settings'));
        await idle(page);
        await page.locator('#setup-button').first().click();
        await page.locator('#nav-button').click();
    } else await page.goto(ctxUrl(app, ctx, '/management/settings/website#setup/navigationMenus', locale));
    await idle(page);
    await itemsTable(page).waitFor({timeout: T});
    await idle(page);
    await sleep(300);
}
const itemRows = (page) => itemsTable(page).locator('tr.gridRow').evaluateAll((r) => r.map((t) => t.querySelector('td').innerText.replace(/^\s*Settings\s*/, '').trim()));
async function rowAction(page, table, title, action) {
    const row = table.locator('tr.gridRow').filter({has: page.locator('td').filter({hasText: new RegExp(`^\\s*(Settings\\s*)?${esc(title)}\\s*$`)})}).first();
    await row.waitFor({timeout: T});
    if (await row.locator('a.show_extras').count()) { await row.locator('a.show_extras').first().click(); await sleep(400); }
    await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: action, exact: true}).first().click();
}
const itemForm = (page) => page.locator('form#navigationMenuItemsForm:visible').first();
const itemWindow = (page) => page.locator('[role="dialog"]:visible').filter({has: page.locator('form#navigationMenuItemsForm')}).last();
async function openItem(page, title = null, {custom = true} = {}) {
    if (title) await rowAction(page, itemsTable(page), title, 'Edit');
    else await page.getByRole('link', {name: 'Add item', exact: true}).click();
    await itemForm(page).locator('select[name="menuItemType"]').waitFor({timeout: T});
    await idle(page); await sleep(500);
    if (!title && custom) { await itemForm(page).locator('select[name="menuItemType"]').selectOption('NMI_TYPE_CUSTOM'); await sleep(500); }
    return itemWindow(page);
}

// ---- TinyMCE ----
const boxId = (win, name) => win.locator(`textarea[name="${name}"]`).first().getAttribute('id');
const edBox = (page, id) => page.locator(`[id="${id}"] ~ .tox-tinymce`).first();
const ready = (page, id, timeout = T) => page.waitForFunction((i) => !!window.tinymce?.get(i)?.initialized, id, {timeout});
const get = (page, id) => page.evaluate((i) => window.tinymce?.get(i)?.getContent() ?? null, id).catch(() => null);
const body = (page, id) => page.frameLocator(`[id="${id}_ifr"]`).locator('body');
async function type(page, id, text) {
    await ready(page, id);
    await body(page, id).click();
    await page.keyboard.press('Control+End');
    if (text) await page.keyboard.type(text);
    await sleep(250);
    return get(page, id);
}
/** The bar as a person reads it: every button's tooltip, group by group; select boxes and menus apart. */
const bar = (page, id) => edBox(page, id).evaluate((e) => ({
    groups: [...e.querySelectorAll('.tox-toolbar__group')].map((g) => [...g.querySelectorAll('button')].map((b) => b.getAttribute('data-mce-tooltip') || b.getAttribute('title') || b.getAttribute('aria-label'))),
    selects: e.querySelectorAll('.tox-tbtn--select, .tox-tbtn--bespoke').length,
    menubar: !!e.querySelector('.tox-menubar'),
    overflow: !!e.querySelector('[data-mce-name="overflow-button"]'),
}));
const press = (page, id, name) => edBox(page, id).getByRole('button', {name, exact: true}).click({timeout: 8000});
const mceNotes = (page) => page.locator('.tox-notification:visible').evaluateAll((e) => e.map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
async function tagMenu(page, id) {
    await press(page, id, 'Insert Tag');
    await sleep(700);
    const t = await page.locator('.tox-menu:visible .tox-collection__item, .tox-menu:visible [role="menuitem"]').allInnerTexts();
    return [...new Set(t.map((s) => s.replace(/\s+/g, ' ').trim()))];
}
async function pickTag(page, id, re) {
    const list = await tagMenu(page, id);
    const item = page.locator('.tox-menu:visible .tox-collection__item').filter({hasText: re}).first();
    if (await item.count()) await item.click(); else await body(page, id).click({position: {x: 5, y: 5}}).catch(() => {});
    await sleep(400);
    return list;
}
/** Leave the boxes, so the other language's popover closes over the foot of the window. */
const blur = async (win) => { await win.locator('h1, h2').first().click().catch(() => {}); await sleep(500); };

/** Press a window's submit button and report the answer, the notices and whether the window stays. */
async function saveWindow(page, win, formSel, urlRe) {
    await blur(win);
    const w = page.waitForResponse((r) => urlRe.test(r.url()), {timeout: 12_000}).catch(() => null);
    await win.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await w;
    const answer = r ? {status: r.status(), json: await r.json().then((j) => j.status).catch(() => null)} : null;
    await idle(page); await sleep(700);
    const open = (await page.locator(`${formSel}:visible`).count()) > 0;
    const s = await screen(page);
    return {answer, open, notices: s.notices, errors: open ? (await page.locator(`${formSel} label.error:visible, ${formSel} .pkp_form_error:visible`).allInnerTexts()).map((x) => line(x)) : []};
}
/** Press the window's back arrow ("Close"); browser questions are answered by the script's listener. */
async function closeWindow(page, win) {
    await blur(win);
    await win.getByRole('button', {name: 'Close', exact: true}).first().click();
    await sleep(1000);
}
async function addItem(page, app, ctx, {title, path, text, tags = [], after = ''}) {
    await openNav(page, app, ctx);
    const win = await openItem(page);
    await win.locator('input[name="title[en]"]').fill(title);
    await win.locator('input[name="path"]').fill(path);
    const id = await boxId(win, 'content[en]');
    if (text) await type(page, id, text);
    for (const [l, re] of tags) { await page.keyboard.press('End'); await page.keyboard.type(` ${l}=`); await pickTag(page, id, re); }
    if (after) { await page.keyboard.press('End'); await page.keyboard.type(after); }
    const content = await get(page, id);
    const r = await saveWindow(page, win, 'form#navigationMenuItemsForm', /update-navigation-menu-item/);
    if (r.open) await closeWindow(page, itemWindow(page));
    return {...r, content};
}
async function removeItem(page, title) {
    await rowAction(page, itemsTable(page), title, 'Remove');
    const d = page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible, [data-cy="dialog"]:visible').filter({hasText: /Are you sure/}).last();
    await d.waitFor({timeout: T});
    const asked = line(await d.innerText());
    await d.getByRole('button', {name: 'OK', exact: true}).click();
    await idle(page); await sleep(900);
    return {asked, notices: (await screen(page)).notices, rows: await itemRows(page)};
}

// ---- static pages {OJS OMP} ----
const staticTable = (page) => page.locator('#staticPageGridContainer table').first();
async function openStaticTab(page, app, ctx) {
    await page.goto('about:blank');
    await page.goto(ctxUrl(app, ctx, '/management/settings/website', 'en'));
    await idle(page);
    await page.locator('[id="staticPages-button"]').first().click();
    await staticTable(page).waitFor({timeout: T});
    await idle(page); await sleep(400);
}
const staticWindow = (page) => page.locator('[role="dialog"]:visible').filter({has: page.locator('form#staticPageForm')}).last();
async function openStatic(page, title = null) {
    if (title) await rowAction(page, staticTable(page), title, 'Edit');
    else await page.getByRole('link', {name: 'Add Static Page', exact: true}).click();
    await page.locator('form#staticPageForm:visible').first().waitFor({timeout: T});
    await idle(page); await sleep(500);
    return staticWindow(page);
}
async function addStatic(page, app, ctx, {title, path, text, tags = [], after = ''}) {
    await openStaticTab(page, app, ctx);
    const win = await openStatic(page);
    await win.locator('input[name="path"]').fill(path);
    await win.locator('input[name="title[en]"]').fill(title);
    const id = await boxId(win, 'content[en]');
    if (text) await type(page, id, text);
    for (const [l, re] of tags) { await page.keyboard.press('End'); await page.keyboard.type(` ${l}=`); await pickTag(page, id, re); }
    if (after) { await page.keyboard.press('End'); await page.keyboard.type(after); }
    const r = await saveWindow(page, win, 'form#staticPageForm', /update-static-page/);
    return r;
}

// ---- custom blocks ----
async function openPlugins(page, app, ctx) {
    await page.goto('about:blank');
    if (ctx === 'index') await page.goto(app.url('/index.php/index/admin/settings'));
    else await page.goto(ctxUrl(app, ctx, '/management/settings/website', 'en'));
    await idle(page);
    await page.locator('#plugins-button').first().click();
    await page.locator('tr.gridRow[id$="-row-customblockmanagerplugin"]').first().waitFor({timeout: T});
    await idle(page); await sleep(500);
}
async function openAddBlock(page, app, ctx) {
    await openPlugins(page, app, ctx);
    const row = page.locator('tr.gridRow[id$="-row-customblockmanagerplugin"]').first();
    await row.locator('a.show_extras').first().click(); await sleep(400);
    await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Manage Custom Blocks', exact: true}).click();
    await page.getByRole('link', {name: 'Add Block', exact: true}).waitFor({timeout: T});
    await idle(page); await sleep(500);
    return pressAddBlock(page);
}
async function pressAddBlock(page) {
    await page.getByRole('link', {name: 'Add Block', exact: true}).click();
    await page.locator('form#customBlockForm:visible').first().waitFor({timeout: T});
    await idle(page); await sleep(500);
    return page.locator('[role="dialog"]:visible').filter({has: page.locator('form#customBlockForm')}).last();
}

// ---- the public side ----
const readPublic = (p) => p.evaluate(() => {
    const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const q = (s) => document.querySelector(s);
    const main = q('.pkp_structure_main .page') || q('.page');
    return {
        url: location.href.replace(/^https?:\/\/[^/]+/, ''), title: document.title, lang: document.documentElement.lang,
        h1s: [...document.querySelectorAll('h1')].map(t), breadcrumbs: t(q('.cmp_breadcrumbs')),
        header: !!q('.pkp_structure_head'), footer: !!q('.pkp_structure_footer'),
        sidebar: q('.pkp_structure_sidebar') ? [...document.querySelectorAll('.pkp_structure_sidebar .pkp_block')].map((b) => ({id: b.id || b.className, text: t(b).slice(0, 120)})) : null,
        menu: [...document.querySelectorAll('#navigationPrimary a')].map((a) => `${a.textContent.replace(/\s+/g, ' ').trim()} -> ${(a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`),
        text: main ? t(main).slice(0, 500) : null,
        images: main ? [...main.querySelectorAll('img')].map((i) => ({src: i.getAttribute('src'), w: i.naturalWidth})) : [],
        edit: [...document.querySelectorAll('a, button')].filter((a) => /^\s*Edit\s*$/i.test(a.innerText || '')).length,
        body: document.body ? t(document.body).slice(0, 300) : null, bodyLength: document.body ? document.body.innerHTML.length : 0,
    };
});
async function pub(page, url, name = null) {
    let err = null;
    const r = await page.goto(url).catch((e) => { err = line(e.message, 160); return null; });
    await idle(page).catch(() => {});
    const d = await readPublic(page).catch((e) => ({error: line(e.message, 160)}));
    const out = {status: r ? r.status() : null, ...(err ? {err} : {}), ...d};
    if (r) out.served = (await r.text().catch(() => '')).length;
    if (name) { record(pre(name), {...(await screen(page).catch(() => ({}))), read: out}); await shot(page, pre(name), {viewport: true}).catch(() => {}); }
    return out;
}
const short = (d) => d && ({status: d.status, url: d.url, title: d.title, h1: (d.h1s || []).join('|'), crumbs: d.breadcrumbs, frame: !!(d.header && d.footer), side: d.sidebar && d.sidebar.length, text: line(d.text ?? d.body, 200), served: d.served, edit: d.edit});

/** Press a window's own "Preview" and read the tab it opens. */
async function preview(page, win, name) {
    await blur(win);
    const [tab] = await Promise.all([page.context().waitForEvent('page', {timeout: 10_000}).catch(() => null), win.getByRole('button', {name: /^(Preview|Aperçu|Prévisualiser)$/}).click()]);
    if (!tab) return {tab: false, notices: (await screen(page)).notices};
    await tab.waitForLoadState('load').catch(() => {});
    await sleep(2000);
    const d = await readPublic(tab).catch((e) => ({error: line(e.message, 160)}));
    record(pre(name), {...(await screen(tab).catch(() => ({}))), read: d, address: tab.url()});
    await shot(tab, pre(name), {viewport: true}).catch(() => {});
    const out = {tab: true, address: tab.url(), ...short(d)};
    await tab.close();
    return out;
}

module.exports = {setPart, pre, T, sleep, line, bare, ctxUrl, snap, as, itemsTable, openNav, itemRows, rowAction, itemForm, itemWindow, openItem, boxId, edBox, ready, get, body, type, bar, press, mceNotes, tagMenu, pickTag, blur, saveWindow, closeWindow, addItem, removeItem, staticTable, openStaticTab, staticWindow, openStatic, addStatic, openPlugins, openAddBlock, pressAddBlock, readPublic, pub, short, preview};
