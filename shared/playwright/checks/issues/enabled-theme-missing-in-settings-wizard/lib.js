// Helpers for the walk of docs/issues/pkp-lib-6277-enabled-theme-missing-in-settings-wizard.md.
// Requiring this file runs nothing.
//
// The package: ./lt30ktheme ("lt30k Theme"), a theme built on "Default Theme" with nothing of its own, for the
// apps and versions that ship "Default Theme" alone. The package builder, `createSecond`, `sendPackage`,
// `tickRow` and `freshNotices` are copied from the pkp/pkp-lib#13866 walk's lib.js
// (theme-off-in-one-journal-others-lose-theme-templates). An uploaded theme lands in the app checkout's own
// plugins/themes/lt30ktheme, which every install of the checkout serves: the caller calls `cleanup()` at its end.
const fs = require('fs');
const path = require('path');
const {execFileSync} = require('child_process');
const {idle, screen, shot, record, sql} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 400) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => (u ? String(u).replace(/^https?:\/\/[^/]+/, '') : u);

/** The theme the steps switch on: Eidos where the app ships it (OJS main), the package elsewhere. */
const EIDOS = {row: 'eidostheme', name: 'Eidos', dir: 'eidos', upload: false};
const PACKAGE = {row: 'lt30kthemeplugin', name: 'lt30k Theme', dir: 'lt30ktheme', upload: true};
const theme = (app) => (fs.existsSync(path.join(path.resolve(app.root), 'plugins/themes/eidos/version.xml')) ? EIDOS : PACKAGE);

/** Per-app screen words: Hosted Journals' page and the Settings Wizard's first top tab and side tab. */
const WORDS = {
    ojs: {noun: 'Journal', hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal', settings: 'Journal Settings', journal: 'Journal'},
    omp: {noun: 'Press', hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press', settings: 'Setup', journal: 'Press'},
    ops: {noun: 'Server', hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server', settings: 'Server Settings', journal: 'Server'},
};
const second = (app) => ({name: `lt30k Second ${WORDS[app.name].noun}`, initials: 'LT30K', path: 'lt30ksecond', email: 'lt30ksecond@mailinator.com'});

/** The package's three files (./lt30ktheme beside this one). */
const FILES = Object.fromEntries(['version.xml', 'index.php', 'Lt30kThemePlugin.php'].map((f) => [f, fs.readFileSync(path.join(__dirname, 'lt30ktheme', f), 'utf8')]));

/** The package built into `<outDir>/pkg`: the .tar.gz's absolute path. */
function buildPackage(outDir) {
    const dir = path.join(outDir, 'pkg');
    const src = path.join(dir, 'src');
    fs.rmSync(src, {recursive: true, force: true});
    fs.mkdirSync(path.join(src, 'lt30ktheme'), {recursive: true});
    for (const [r, body] of Object.entries(FILES)) fs.writeFileSync(path.join(src, 'lt30ktheme', r), body);
    const file = path.join(dir, 'lt30ktheme-1.0.0.0.tar.gz');
    execFileSync('tar', ['--format', 'ustar', '-czf', file, '-C', src, 'lt30ktheme']);
    return file;
}

/** Put the checkout back (not a step): the uploaded theme's folder removed. The install's reset puts the database back. */
function cleanup(app) {
    const dir = path.join(path.resolve(app.root), 'plugins', 'themes', 'lt30ktheme');
    const had = fs.existsSync(dir);
    fs.rmSync(dir, {recursive: true, force: true});
    return {removed: had ? 'plugins/themes/lt30ktheme' : null};
}

/** Per context: the theme stored and where the walked theme is switched on (the site's row has no context). */
function state(app) {
    const c = app.contextTables;
    const themes = sql(app, `SELECT t.path||' theme='||COALESCE((SELECT s.setting_value FROM ${c.settings} s WHERE s.${c.id}=t.${c.id} AND s.setting_name='themePluginPath'),'') FROM ${c.table} t ORDER BY t.${c.id}`);
    const on = sql(app, `SELECT COALESCE(p.context_id::text,'site')||' enabled='||p.setting_value FROM plugin_settings p WHERE p.plugin_name='${theme(app).row}' AND p.setting_name='enabled' ORDER BY 1`);
    return {themes: themes.split('\n').filter(Boolean), on: on.split('\n').filter(Boolean)};
}

async function freshNotices(page, ms = 6_000) {
    const sel = '.app__notifications .pkpNotification:not([data-seen])';
    const end = Date.now() + ms;
    while (Date.now() < end && !(await page.locator(sel).count())) await sleep(150);
    await sleep(300);
    return page.locator(sel).evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').replace(/\s*×?\s*Close\s*$/, '').trim())).catch(() => []);
}

/** "Upload A New Plugin" with `file`, "Save". */
async function sendPackage(page, list, file) {
    const P = require('../../../pages/PluginsPages.js');
    await P.markNotices(page);
    const win = await list.openUpload();
    await win.chooseFile(file);
    const status = (await win.save()).status();
    await win.dialog.waitFor({state: 'detached', timeout: T}).catch(() => {});
    await P.pastModalCloseWindow(page);
    const notices = await freshNotices(page);
    await idle(page).catch(() => {});
    return {status, notices};
}

/** Tick a plugin row's box. */
async function tickRow(page, list, row) {
    const P = require('../../../pages/PluginsPages.js');
    await P.markNotices(page);
    const status = (await list.tick(row)).status();
    return {status, notices: await freshNotices(page), ticked: await list.box(row).isChecked()};
}

/** Administration › Hosted … › "Create …", English, enabled publicly; lands on the new journal's Settings Wizard. */
async function createSecond(page, app) {
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
    const s = second(app);
    const hosted = new HostedJournalsPage(page, WORDS[app.name]);
    await hosted.goto();
    const win = await hosted.openCreate();
    await win.type(win.title('en'), s.name);
    await win.type(win.initials('en'), s.initials);
    await win.type(win.contactName, s.name);
    await win.type(win.contactEmail, s.email);
    await win.country.selectOption({label: 'Canada'});
    await win.type(win.path, s.path);
    if (await win.languageBox('en').count()) await win.setBox(win.languageBox('en'), true);
    if (await win.primaryChoice('en').count()) await win.setBox(win.primaryChoice('en'), true);
    await win.setBox(win.enableBox, true);
    const r = await win.pressSave();
    await page.waitForURL(/\/admin\/wizard\/\d+/, {timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
    return {status: r.status(), landed: rel(page.url())};
}

/** Administration › Hosted … › a row's arrow › "Settings wizard". */
async function openWizard(page, app, contextPath) {
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
    const hosted = new HostedJournalsPage(page, WORDS[app.name]);
    await hosted.goto();
    const wizard = await hosted.openWizard(contextPath, WORDS[app.name]);
    await idle(page).catch(() => {});
    return wizard;
}

/** The wizard's "Plugins" tab, its list ready. */
async function wizardPlugins(page, wizard) {
    const {PluginsList} = require('../../../pages/PluginsPages.js');
    await wizard.openTop('Plugins');
    const list = new PluginsList(page);
    await list.ready();
    return list;
}

/** The page's visible theme form: the "Theme" list as drawn, the choice shown, the labels of the fields under it. */
async function readTheme(page) {
    const form = page.locator('form:visible').filter({has: page.locator('select[name="themePluginPath"]')}).first();
    await form.waitFor({state: 'visible', timeout: T});
    await sleep(500);
    return form.evaluate((f) => {
        const s = f.querySelector('select[name="themePluginPath"]');
        const words = (e) => (e ? e.innerText.replace(/\s+/g, ' ').replace(/\s*\*?\s*(Required)?$/, '').trim() : null);
        return {
            choices: [...s.options].map((o) => o.text.trim()),
            shown: s.selectedIndex >= 0 ? s.options[s.selectedIndex].text.trim() : '',
            fields: [...f.querySelectorAll('.pkpFormField')].slice(1).map((e) => words(e.querySelector('.pkpFormFieldLabel, legend, label'))).filter(Boolean),
        };
    });
}

/** In the visible theme form: choose a theme by label (when given), press "Save"; what the form and the request answer. */
async function saveTheme(page, choose) {
    const form = page.locator('form:visible').filter({has: page.locator('select[name="themePluginPath"]')}).first();
    const out = {};
    if (choose) {
        const has = (await readTheme(page)).choices.includes(choose);
        if (!has) return {choose, offered: false};
        await form.locator('select[name="themePluginPath"]').selectOption({label: choose});
        await sleep(800);
        out.choose = choose;
        out.afterChoice = await readTheme(page);
    }
    const answered = page.waitForResponse((r) => /\/theme(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 20_000}).catch(() => null);
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const r = await answered;
    if (r) Object.assign(out, {request: rel(r.url()), status: r.status(), sent: flat(r.request().postData(), 6000), body: flat(await r.text().catch(() => ''), 300)});
    out.saved = await form.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: r && r.status() < 300 ? 8_000 : 1_500}).then(() => true).catch(() => false);
    out.errors = await form.locator('.pkpFieldError:visible, .pkpFormErrors:visible, .pkpFormPage__status:visible').allInnerTexts().then((a) => a.map((x) => flat(x)).filter(Boolean)).catch(() => []);
    return out;
}

/** Eidos's "Homepage Blocks" in the visible theme form: each entry's value, words and tick. Null when the field is not there. */
async function readBlocks(page) {
    const boxes = page.locator('input[name="homepageBlocks"]:visible');
    if (!(await boxes.count())) return null;
    return boxes.evaluateAll((els) => els.map((i) => `${i.checked ? '[x]' : '[ ]'} ${i.value} "${i.closest('label').innerText.replace(/\s+/g, ' ').trim()}"`));
}

/** Press one of its boxes; false when it is not there. */
async function toggleBlock(page, value) {
    const box = page.locator(`input[name="homepageBlocks"][value="${value}"]:visible`);
    if (!(await box.count())) return false;
    await box.click();
    await sleep(500);
    return true;
}

/** publicknowledge's stored "Homepage Blocks". */
const storedBlocks = (app) => sql(app, `SELECT setting_value FROM plugin_settings WHERE plugin_name='eidostheme' AND context_id=1 AND setting_name='homepageBlocks'`);

/** The journal's own Settings › Website › "Appearance" › "Theme". */
async function openOwnTheme(page, app, contextPath) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/${contextPath}/en/management/settings/website`));
    await idle(page).catch(() => {});
    await page.locator('#appearance-button').first().click();
    await page.locator('#theme-button').first().click();
    await idle(page).catch(() => {});
}

/** Administration › "Site Settings" › "Appearance" › "Theme" (shown once the site has two journals). */
async function openSiteTheme(page, app) {
    await page.goto('about:blank');
    await page.goto(app.url('/index.php/index/en/admin/settings'));
    await idle(page).catch(() => {});
    await page.locator('#appearance-button').first().click();
    await page.locator('#theme-button').first().click();
    await idle(page).catch(() => {});
}

/** The page's script failures from now on; `take()` empties the list. The Plugin Gallery's 500 (no network) is left out. */
function watchErrors(page) {
    let seen = [];
    page.on('pageerror', (e) => seen.push(`pageerror ${flat(e.message, 200)}`));
    page.on('response', (r) => { if (r.status() >= 400 && !/plugin-gallery-grid/.test(r.url())) seen.push(`${r.status()} ${rel(r.url())}`); });
    return {take: () => { const o = seen; seen = []; return o; }};
}

async function snap(page, name) {
    record(name, await screen(page).catch((e) => ({error: flat(e.message)})));
    await shot(page, name).catch(() => {});
}

module.exports = {T, WORDS, FILES, theme, second, sleep, flat, rel, buildPackage, cleanup, state, sendPackage, tickRow, createSecond, openWizard, wizardPlugins, readTheme, saveTheme, readBlocks, toggleBlock, storedBlocks, openOwnTheme, openSiteTheme, watchErrors, snap};
