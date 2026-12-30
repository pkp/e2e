// Helpers of walk.js (issue report docs/issues/pkp-lib-6572-users-xml-drops-preferred-public-name.md).
// Requiring this file runs nothing. Every helper drives the screens a person uses. The Users XML
// Plugin helpers are copied from checks/issues/users-import-unreadable-file-empty-results/lib.js.
const fs = require('fs');
const {idle, screen, shot, record, sql, outFile} = require('../../../probe');

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Screen and picture under one name. */
async function snap(page, name) {
    record(name, await screen(page));
    await shot(page, name).catch(() => {});
}

/** Type into a multilingual box of a legacy form; another language's box is in the pop-up its first box opens. */
async function typeName(form, field, locale, value) {
    const box = form.locator(`input[name="${field}[${locale}]"]`);
    if (!(await box.isVisible())) await form.locator(`input[name^="${field}["]`).first().focus();
    await box.waitFor({state: 'visible', timeout: T});
    await box.fill(value);
}

/** Profile › "Identity": "Preferred Public Name" per language, "Save"; the notices. */
async function savePreferredName(app, page, names) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/user/profile`));
    const form = page.locator('form#identityForm');
    await form.waitFor({timeout: T});
    await idle(page);
    for (const [locale, value] of Object.entries(names)) await typeName(form, 'preferredPublicName', locale, value);
    const answered = page.waitForResponse((r) => /save-identity/.test(r.url()) && r.request().method() === 'POST', {timeout: T});
    await form.getByRole('button', {name: 'Save', exact: true}).click();
    const status = (await answered).status();
    await idle(page);
    const s = await screen(page);
    record('profile', s);
    return {status, notices: s.notices};
}

/** The reader's "Editorial Masthead" page: its headings and names. */
async function masthead(app, page, name) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/about/editorialMasthead`));
    await idle(page);
    await snap(page, name);
    const box = page.locator('.page_masthead').first();
    return {
        text: flat(await box.innerText().catch(() => null)),
        inoue: await box.locator('li').filter({hasText: /Inoue|Buskins/}).allInnerTexts().then((l) => l.map((x) => flat(x))),
    };
}

/** The left menu's "Tools", then "Users XML Plugin". */
async function openUsersTool(app, page) {
    await page.goto(app.url(`/index.php/${app.contextPath}/en/management/tools`));
    await idle(page);
    const link = page.getByRole('link', {name: 'Users XML Plugin', exact: true}).first();
    await Promise.all([page.waitForURL(/importexport\/plugin/, {timeout: T}), link.click()]);
    await page.locator('#importXmlForm').waitFor({timeout: T});
    await idle(page);
}

/** "Export Users": the user's box ticked, the button "Export Users"; the downloaded file's text. */
async function exportUser(app, page, username) {
    await openUsersTool(app, page);
    await page.locator('#importExportTabs > ul > li').getByRole('link', {name: 'Export Users', exact: true}).click();
    const row = page.locator('#usersGridContainer tr.gridRow').filter({hasText: `${username}@mailinator.com`}).first();
    await row.waitFor({timeout: T});
    await idle(page);
    await row.locator('input[name="selectedUsers[]"]').check();
    await snap(page, `export-${username}`);
    const dl = page.waitForEvent('download', {timeout: 60_000});
    await page.locator('#exportXmlForm').getByRole('button', {name: 'Export Users', exact: true}).click();
    const d = await dl;
    const xml = fs.readFileSync(await d.path(), 'utf8');
    fs.writeFileSync(outFile(`export-${username}.xml`), xml);
    return {file: d.suggestedFilename(), xml};
}

/** The exported <user>'s elements in order, names with their language, the password left out. */
function userElements(xml) {
    const user = (xml.match(/<user>[\s\S]*?<\/user>/) || [''])[0].replace(/<password[\s\S]*?<\/password>/, '');
    return [...user.matchAll(/<(\w+)(?: locale="(\w+)")?>([^<]*)(?=<)/g)].map((m) => `${m[1]}${m[2] ? `[${m[2]}]` : ''}=${flat(m[3], 80)}`);
}

/** "Import Users": the text written to a file, uploaded, the button pressed; what "Results" reads. */
async function importXml(app, page, name, xml) {
    const file = outFile(`${name}.xml`);
    fs.writeFileSync(file, xml);
    await openUsersTool(app, page);
    const uploaded = page.waitForResponse((r) => r.url().includes('uploadImportXML'), {timeout: T});
    await page.locator('#importXmlForm input[type=file]').first().setInputFiles(file);
    const upload = (await uploaded).status();
    await page.waitForFunction(() => (document.querySelector('#importXmlForm #temporaryFileId') || {}).value, null, {timeout: T});
    await idle(page);
    const answered = page.waitForResponse((r) => /UserImportExportPlugin\/import\?/.test(r.url()) && r.request().method() === 'GET', {timeout: 120_000});
    await page.locator('#importXmlForm').getByRole('button', {name: 'Import Users', exact: true}).click();
    const status = (await answered).status();
    const panel = page.locator('#importExportTabs > [role="tabpanel"]:visible').first();
    let text = '';
    for (let i = 0; i < 20; i++) {
        await sleep(500);
        text = flat(await panel.innerText().catch(() => null)) || '';
        if (text && !/Drag and drop|Change File/.test(text)) break;
    }
    await idle(page);
    await snap(page, name);
    return {upload, status, results: text};
}

/** Administration › Hosted Journals › "Settings wizard" › "Users" › "Edit User" (as `admin`): the name boxes. */
async function editUserNames(app, page, username) {
    const W = {
        ojs: {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal', settings: 'Journal Settings', journal: 'Journal'},
        omp: {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press', settings: 'Setup', journal: 'Press'},
    }[app.name];
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
    const {HostedContextsPage} = require('../../../pages/UsersManagementPages.js');
    const hosted = new HostedJournalsPage(page, W);
    await hosted.goto();
    await hosted.openWizard(app.contextPath, W);
    const grid = await new HostedContextsPage(page, {hostedLabel: W.hosted}).openWizardTab('Users');
    await grid.search({text: `${username}@`});
    await grid.chooseAction(`${username}@`, 'Edit User');
    const form = page.locator('form#userDetailsForm').last();
    await form.waitFor({timeout: T});
    await idle(page);
    await snap(page, `edit-user-${username}`);
    return form.locator('input[name^="givenName["], input[name^="familyName["], input[name^="preferredPublicName["]')
        .evaluateAll((els) => els.map((e) => `${e.name}=${e.value}`));
}

/** The names stored for a user, by language (Evidence only). */
function names(app, username) {
    return sql(app, `select s.setting_name, s.locale, s.setting_value from users u join user_settings s using (user_id) where u.username = '${username}' and s.setting_name in ('givenName', 'familyName', 'preferredPublicName') order by 1, 2`).split('\n').filter(Boolean);
}

/** Per app: the words of Administration's list of journals (presses). */
const WORDS = {
    ojs: {noun: 'Journal', hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'},
    omp: {noun: 'Press', hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'},
    ops: {noun: 'Server', hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server'},
};

/** Administration › Hosted Journals (Presses, Servers) › "Create …", filled, enabled, saved. Returns the save's status. */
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

/** The same install seen through another of its journals (presses). */
const within = (app, contextPath) => Object.create(app, {contextPath: {value: contextPath}});

module.exports = {createContext, within, T, sleep, flat, snap, savePreferredName, masthead, exportUser, userElements, importXml, editUserNames, names};
