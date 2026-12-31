// Helpers for the U09 A10 walk (static-page-dot-path-not-found). Self-contained:
// the plugin switching, the server log and the script-error tally are copied
// from the U09 A15 and A4/A13 walks' libs, the second journal
// (press, server) from the U66 A2 walk's. Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {idle} = require('../../../probe');

const T = 20_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

const rowOf = (page, plugin) => page.locator(`tr.gridRow[id$="-row-${plugin}"]`).first();

/** Settings › Website in a given interface language (`en`, `fr_CA`), on its "Plugins" tab. */
async function openPlugins(app, page, locale = 'en') {
    await page.goto(app.url(`/index.php/${app.contextPath}/${locale}/management/settings/website`));
    await idle(page);
    await page.locator('#plugins-button').first().click();
    await idle(page);
}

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

/** This dataset fleet's server log, and the lines written to it since `from` (a byte offset). */
function serverLog(app) {
    const file = path.resolve(__dirname, '../../../../../apps', app.name, 'playwright/.server-logs',
        `server-${app.port}-ds${app.dataset}.log`);
    const size = () => (fs.existsSync(file) ? fs.statSync(file).size : 0);
    const since = (from, re) => {
        if (!fs.existsSync(file)) return [];
        const fd = fs.openSync(file, 'r');
        const len = size() - from;
        const buf = Buffer.alloc(Math.max(0, len));
        fs.readSync(fd, buf, 0, buf.length, from);
        fs.closeSync(fd);
        return buf.toString('utf8').split('\n').filter((l) => re.test(l)).map((l) => flat(l, 400));
    };
    return {file, size, since};
}

/** Script errors the page raises from now on, caught or not (page errors and console errors). */
function scriptErrors(page) {
    const errs = [];
    page.on('pageerror', (e) => errs.push(flat(e.message, 300)));
    page.on('console', (m) => { if (m.type() === 'error') errs.push(flat(m.text(), 300)); });
    return errs;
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

module.exports = {createContext, T, sleep, flat, openPlugins, setPluginEnabled, serverLog, scriptErrors};
