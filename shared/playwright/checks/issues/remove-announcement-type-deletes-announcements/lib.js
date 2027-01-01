// Helpers for walk.js (U12 A1: removing an announcement type deletes its announcements).
// Requiring this file runs nothing. Every helper drives the screens a person uses.
const {idle} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u ? String(u).replace(/^https?:\/\/[^/]+/, '') : u);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The management Announcements page (journal, press or server), by its address. */
async function openManagement(app, page, contextPath = app.contextPath) {
    await page.goto(app.url(`/index.php/${contextPath}/en/management/settings/announcements`));
    await idle(page).catch(() => {});
    await page.locator('main .listPanel').first().waitFor({state: 'visible', timeout: T});
}

/** One of the page's tabs: "Announcements" or "Announcement Types". */
async function openTab(page, name) {
    await page.locator('main').getByRole('tab', {name, exact: true}).click();
    if (name === 'Announcement Types') {
        await page.locator('#announcementTypes:visible').first().waitFor({state: 'visible', timeout: T});
    } else {
        await page.locator('main .listPanel').first().waitFor({state: 'visible', timeout: T});
    }
    await idle(page).catch(() => {});
}

function typesGrid(page) {
    return page.locator(siteScope ? '#announcementTypeGridContainer:visible' : '#announcementTypes:visible').first();
}

/** The types grid's row names, in order. */
async function typeNames(page) {
    return typesGrid(page).locator('tr.gridRow').evaluateAll((rows) =>
        rows.map((r) => (r.innerText || '').replace(/\s+/g, ' ').trim().replace(/^Settings\s+/, '')));
}

/** "Add Announcement Type": Name, "Save". Returns the save's status and the grid's names. */
async function addType(page, name) {
    const grid = typesGrid(page);
    await grid.getByRole('link', {name: /Add Announcement Type/}).click();
    const win = page.locator('[role="dialog"]:visible').last();
    const box = win.locator('input[name="name[en]"]');
    await box.waitFor({state: 'visible', timeout: T});
    await box.fill(name);
    const [r] = await Promise.all([
        page.waitForResponse((x) => /update-announcement-type/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null),
        win.getByRole('button', {name: 'Save', exact: true}).click(),
    ]);
    await idle(page).catch(() => {});
    await sleep(600);
    return {name, status: r ? r.status() : null, names: await typeNames(page)};
}

/**
 * The type row's arrow, then "Remove": returns the confirmation's title, text and buttons,
 * and the dialog locator, without answering it.
 */
async function openRemoveType(page, name) {
    const grid = typesGrid(page);
    const row = grid.locator('tr.gridRow').filter({hasText: new RegExp(`(^|\\s)${esc(name)}\\s*$`)});
    await row.locator('a.show_extras').click();
    const controls = row.locator('xpath=following-sibling::tr[1]');
    await controls.getByRole('link', {name: 'Remove', exact: true}).click();
    const dialog = page.locator('[role="dialog"]:visible').filter({has: page.getByRole('button', {name: 'OK', exact: true})}).last();
    await dialog.waitFor({state: 'visible', timeout: T});
    await sleep(300);
    const read = await dialog.evaluate((d) => ({
        title: (d.getAttribute('aria-label') || (d.querySelector('h1,h2,h3,.ui-dialog-title') || {}).innerText || '').trim(),
        text: (d.innerText || '').replace(/\s+/g, ' ').trim(),
        buttons: [...d.querySelectorAll('button, a.cancelButton, input[type=submit]')].map((b) => (b.innerText || b.value || '').trim()).filter(Boolean),
    }));
    return {dialog, read};
}

/** Press "OK" in the confirmation: the delete request's status. */
async function confirmOk(page, dialog) {
    const [r] = await Promise.all([
        page.waitForResponse((x) => /delete-announcement-type/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null),
        dialog.getByRole('button', {name: 'OK', exact: true}).click(),
    ]);
    await idle(page).catch(() => {});
    await sleep(600);
    return {status: r ? r.status() : null, url: r ? rel(r.url()) : null};
}

/** The "Announcements" tab's row titles. */
async function listTitles(page) {
    return listPanel(page).locator('.listPanel__itemTitle').allInnerTexts().then((a) => a.map((s) => flat(s)));
}

/**
 * "Add Announcement": Title, the "Announcement Type" radio of `type` (when given), "Save".
 * Returns the save's status, the types the panel offered and the row's number.
 */
async function addAnnouncement(page, {title, type}) {
    const list = listPanel(page);
    await list.getByRole('button', {name: 'Add Announcement', exact: true}).click();
    const dialog = page.getByRole('dialog', {name: 'Add Announcement'});
    const save = dialog.getByRole('button', {name: 'Save', exact: true});
    await save.waitFor({state: 'visible', timeout: T});
    await dialog.locator('input[name="title-en"]').fill(title);
    const offered = await dialog.locator('input[name="typeId"]').evaluateAll((els) =>
        els.map((e) => (e.closest('label') ? e.closest('label').innerText : e.value).replace(/\s+/g, ' ').trim()));
    if (type) await dialog.getByRole('radio', {name: type, exact: true}).check();
    const [r] = await Promise.all([
        page.waitForResponse((x) => /\/api\/v1\/announcements(\/\d+)?$/.test(x.url()) && x.request().method() === 'POST', {timeout: T}).catch(() => null),
        save.click(),
    ]);
    const out = {title, type: type || null, typesOffered: offered, status: r ? r.status() : null};
    if (r && r.status() >= 400) out.answer = flat(await r.text().catch(() => null), 400);
    await dialog.waitFor({state: 'detached', timeout: T}).catch(() => {});
    const row = list.locator('.listPanel__item').filter({has: page.locator('.listPanel__itemTitle', {hasText: title})});
    const href = await row.getByRole('link', {name: 'View', exact: true}).getAttribute('href', {timeout: T}).catch(() => null);
    const m = (href || '').match(/\/announcement\/view\/(\d+)/);
    out.id = m ? Number(m[1]) : null;
    out.view = href ? rel(href) : null;
    return out;
}

/** The public Announcements page: status and the titles it lists. */
async function readPublicList(app, page, contextPath = app.contextPath) {
    const res = await page.goto(app.url(`/index.php/${contextPath}/announcement`));
    await idle(page).catch(() => {});
    const titles = await page.locator('.obj_announcement_summary h2, .obj_announcement_summary h3').allInnerTexts().catch(() => []);
    return {status: res && res.status(), url: rel(page.url()), titles: titles.map((s) => flat(s))};
}

/** Open an address as a visitor: where it lands and the page's heading. */
async function follow(app, page, address) {
    const res = await page.goto(app.url(address));
    await idle(page).catch(() => {});
    const chain = [];
    for (let q = res && res.request().redirectedFrom(); q; q = q.redirectedFrom()) {
        const rr = await q.response().catch(() => null);
        chain.unshift(`${rr ? rr.status() : '?'} ${rel(q.url())}`);
    }
    const heading = await page.locator('main h1, .pkp_structure_main h1').first().innerText({timeout: 5000}).catch(() => null);
    return {address, redirects: chain, status: res && res.status(), landed: rel(page.url()), heading: flat(heading)};
}

// Copied from the walk of the U12 A12 report (announcement-image-files-left-behind/lib.js).
/**
 * Settings › Website › Setup › "Announcements": tick "Enable announcements"
 * and press "Save". Returns whether the box was ticked before, and "Saved".
 */
async function enableAnnouncements(app, page) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/settings/website`));
    await idle(page).catch(() => {});
    const setupTab = page.locator('#setup-button').first();
    await setupTab.waitFor({state: 'visible', timeout: T});
    if ((await setupTab.getAttribute('aria-selected')) !== 'true') await setupTab.click();
    await page.locator('#setup').first().getByRole('tab', {name: 'Announcements', exact: true}).click();
    const panel = page.locator('#setup').first().locator('[role="tabpanel"]:visible').first();
    const box = panel.getByRole('checkbox', {name: 'Enable announcements', exact: true});
    await box.waitFor({state: 'visible', timeout: T});
    const before = await box.isChecked();
    await box.check();
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    const saved = await panel.locator('[role="status"]').filter({hasText: 'Saved'}).first()
        .waitFor({state: 'visible', timeout: T}).then(() => true, () => false);
    return {tickedBefore: before, saved};
}

/** Per-app screen words of Administration's context list. */
const WORDS = {
    ojs: {noun: 'Journal', hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'},
    omp: {noun: 'Press', hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'},
    ops: {noun: 'Server', hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'},
};

/**
 * Administration › Hosted Journals (Presses, Servers) › "Create Journal" (…), filled and saved:
 * name, initials, contact, country Canada, path, English, enabled. Returns the save's status.
 */
async function createContext(page, app, {name, initials, path: urlPath, email}) {
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
    const hosted = new HostedJournalsPage(page, WORDS[app.name]);
    await page.goto(app.url('/index.php/index/en/admin/contexts'));
    await hosted.expectOpen();
    const win = await hosted.openCreate();
    await win.type(win.title('en'), name);
    await win.type(win.initials('en'), initials);
    await win.type(win.contactName, name);
    await win.type(win.contactEmail, email);
    await win.country.selectOption({label: 'Canada'});
    await win.type(win.path, urlPath);
    if (await win.languageBox('en').count()) {
        await win.setBox(win.languageBox('en'), true);
        await win.setBox(win.primaryChoice('en'), true);
    }
    await win.setBox(win.enableBox, true);
    const r = await win.pressSave();
    await page.waitForURL(/\/admin\/wizard\/\d+/, {timeout: T}).catch(() => {});
    return r.status();
}

/**
 * Administration › Site Settings › "Announcements" › "Settings": tick "Enable announcements" and
 * press "Save". Returns whether it was ticked before and whether "Saved" showed.
 */
async function enableSiteAnnouncements(app, page) {
    await page.goto(app.url('/index.php/index/en/admin/settings'));
    await idle(page).catch(() => {});
    const top = page.getByRole('tab', {name: 'Announcements', exact: true}).first();
    await top.waitFor({state: 'visible', timeout: T});
    await top.click();
    await page.getByRole('tab', {name: 'Settings', exact: true}).first().click();
    const panel = page.locator('#announcement-settings');
    const box = panel.getByRole('checkbox', {name: 'Enable announcements', exact: true});
    await box.waitFor({state: 'visible', timeout: T});
    const before = await box.isChecked();
    await box.check();
    await panel.getByRole('button', {name: 'Save', exact: true}).click();
    const saved = await panel.locator('[role="status"]').filter({hasText: 'Saved'}).first()
        .waitFor({state: 'visible', timeout: T}).then(() => true, () => false);
    return {tickedBefore: before, saved};
}

// The screen the helpers work in: the context's Announcements page by default; useSiteScope()
// switches to Administration › Site Settings › "Announcements".
let siteScope = false;
const useSiteScope = (on = true) => { siteScope = on; };
const listPanel = (page) => (siteScope
    ? page.locator('#announcements [role="tabpanel"]:visible .listPanel').first()
    : page.locator('main .listPanel').first());

/** Administration › Site Settings › "Announcements" › its side tab "Announcements" or "Announcement Types". */
async function openSiteTab(app, page, name, {reload = true} = {}) {
    if (reload) {
        await page.goto(app.url('/index.php/index/en/admin/settings'));
        await idle(page).catch(() => {});
        const top = page.locator('#announcements-button');
        await top.waitFor({state: 'visible', timeout: T});
        await top.click();
    }
    const side = page.locator(name === 'Announcement Types' ? '#announcements #announcement-types-button' : '#announcements #announcement-items-button');
    await side.waitFor({state: 'visible', timeout: T});
    await side.click();
    await (name === 'Announcement Types' ? typesGrid(page).getByRole('link', {name: /Add Announcement Type/}) : listPanel(page)).waitFor({state: 'visible', timeout: T});
    await idle(page).catch(() => {});
}

/** "Edit" on a row, another "Announcement Type", "Save": the save's status. */
async function changeType(page, title, type) {
    const row = listPanel(page).locator('.listPanel__item').filter({has: page.locator('.listPanel__itemTitle', {hasText: title})});
    await row.getByRole('button', {name: 'Edit', exact: true}).click();
    const dialog = page.getByRole('dialog', {name: 'Edit Announcement'});
    const save = dialog.getByRole('button', {name: 'Save', exact: true});
    await save.waitFor({state: 'visible', timeout: T});
    await dialog.getByRole('radio', {name: type, exact: true}).check();
    const [r] = await Promise.all([
        page.waitForResponse((x) => /\/api\/v1\/announcements\/\d+$/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null),
        save.click(),
    ]);
    await dialog.waitFor({state: 'detached', timeout: T}).catch(() => {});
    return {title, type, status: r ? r.status() : null};
}

/** "Edit" on a row, or "Add Announcement" when no title is given: the open dialog. */
async function openPanel(page, title = null) {
    const list = listPanel(page);
    if (title) {
        const row = list.locator('.listPanel__item').filter({has: page.locator('.listPanel__itemTitle', {hasText: title})});
        await row.getByRole('button', {name: 'Edit', exact: true}).click();
    } else {
        await list.getByRole('button', {name: 'Add Announcement', exact: true}).click();
    }
    const dialog = page.getByRole('dialog', {name: title ? 'Edit Announcement' : 'Add Announcement'});
    await dialog.getByRole('button', {name: 'Save', exact: true}).waitFor({state: 'visible', timeout: T});
    return dialog;
}

/** "Save" in that dialog: the answer, the typeId sent, whether the dialog stayed open and the reasons it shows. */
async function pressSave(page, dialog) {
    const [r] = await Promise.all([
        page.waitForResponse((x) => /\/api\/v1\/announcements(\/\d+)?$/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null),
        dialog.getByRole('button', {name: 'Save', exact: true}).click(),
    ]);
    const out = {status: r ? r.status() : null, sent: r ? ((r.request().postData() || '').match(/"?typeId"?[^,&}]*/) || [null])[0] : null};
    if (r && r.status() >= 400) out.answer = flat(await r.text().catch(() => null), 300);
    await dialog.waitFor({state: 'detached', timeout: 5000}).catch(() => {});
    out.dialogOpen = await dialog.isVisible().catch(() => false);
    if (out.dialogOpen) out.errors = [...new Set((await dialog.locator('.pkpFieldError, .pkpFormPage__status').allInnerTexts().catch(() => [])).map((s) => flat(s)).filter(Boolean))];
    return out;
}

module.exports = {
    openPanel, pressSave,
    T, sleep, flat, rel, WORDS, openManagement, openTab, typeNames, addType, openRemoveType, confirmOk, listTitles, addAnnouncement, readPublicList, follow,
    enableAnnouncements, createContext, enableSiteAnnouncements, useSiteScope, openSiteTab, changeType,
};
