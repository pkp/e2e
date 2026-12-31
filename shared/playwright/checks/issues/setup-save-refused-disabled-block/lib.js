// Helpers for the U09 A15 / U10 A4 walk (setup-save-refused-disabled-block).
// The custom block window and the "Sidebar" basics are in customblock.js beside it; the second
// journal (press, server) is copied from the U66 A2 walk's lib. Requiring this file runs nothing.
const {idle} = require('../../../probe');
const C = require('./customblock');

const {T, sleep} = C;

const rowOf = (page, plugin) => page.locator(`tr.gridRow[id$="-row-${plugin}"]`).first();

/**
 * On "Plugins" (already open): tick or untick a plugin's box, answering
 * "OK" when unticking asks. Returns the grid's answer and the box's state.
 */
async function setPluginEnabled(page, plugin, on) {
    const row = rowOf(page, plugin);
    await row.waitFor({timeout: T});
    const box = row.getByRole('checkbox').first();
    if ((await box.isChecked()) === on) return {already: on};
    const answered = page.waitForResponse((r) => /plugin-grid\/(enable|disable)/.test(r.url()), {timeout: T});
    await box.click();
    let asked = null;
    if (!on) {
        const ask = page.locator('[role="dialog"]:visible').filter({hasText: 'Are you sure you want to disable this plugin?'}).last();
        await ask.waitFor({timeout: T});
        asked = (await ask.innerText()).replace(/\s+/g, ' ').trim();
        await ask.getByRole('button', {name: 'OK', exact: true}).click();
    }
    const r = await answered;
    await idle(page);
    await sleep(500);
    return {asked, status: r.status(), now: await rowOf(page, plugin).getByRole('checkbox').first().isChecked()};
}

/** The "Appearance" › "Setup" form (already open). */
const setupForm = (page) => page.locator('form').filter({has: page.locator('input[name="sidebar"]')}).first();

/** The English "Page Footer" editor's id on "Appearance" › "Setup". */
async function footerEditorId(page) {
    const id = await setupForm(page).locator('textarea[id*="pageFooter"][id$="-en"]').first().getAttribute('id', {timeout: T});
    await page.waitForFunction((x) => window.tinymce && window.tinymce.get(x) && window.tinymce.get(x).initialized, id, {timeout: T});
    return id;
}

/** Type text at the end of the English "Page Footer". */
async function typeFooter(page, text) {
    const id = await footerEditorId(page);
    await page.locator(`[id="${id}_ifr"]`).contentFrame().locator('body').click();
    await page.keyboard.press('ControlOrMeta+End');
    await page.keyboard.type(text);
    await setupForm(page).locator('legend, label').first().click().catch(() => {});
    await sleep(300);
}

/** The English "Page Footer" as its editor holds it. */
async function footerText(page) {
    const id = await footerEditorId(page);
    return page.evaluate((x) => window.tinymce.get(x).getContent({format: 'text'}).trim(), id);
}

/**
 * "Save" on "Appearance" › "Setup"; returns the request, its answer, whether
 * "Saved" showed, the messages under the fields and the form's foot.
 */
async function saveSetup(page) {
    const form = setupForm(page);
    const answered = page.waitForResponse((r) => /\/api\/v1\/(contexts\/\d+|site)(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: T});
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await answered;
    let posted = null;
    try { posted = JSON.parse(r.request().postData() || 'null'); } catch { posted = null; }
    const saved = r.ok() && await page.locator('[role="status"]:has-text("Saved")').first().waitFor({timeout: 5000}).then(() => true).catch(() => false);
    await sleep(500);
    const errors = await form.locator('.pkpFieldError__message').evaluateAll((els) => [...new Set(els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean))]);
    const foot = await form.locator('.pkpFormPage__footer, .pkpFormPage__status, .pkpFormErrors').first().innerText().catch(() => null);
    let body = null;
    try { body = await r.json(); } catch { body = null; }
    return {
        request: `${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '')}`,
        override: r.request().headers()['x-http-method-override'] || null,
        postedSidebar: posted ? posted.sidebar : undefined,
        status: r.status(), body: r.ok() ? undefined : body, saved, errors,
        foot: foot ? foot.replace(/\s+/g, ' ').trim().slice(0, 300) : null,
    };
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

module.exports = {...C, createContext, setPluginEnabled, setupForm, footerEditorId, typeFooter, footerText, saveSetup};
