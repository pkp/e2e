// Helpers of walk.js here (issue report docs/issues/pkp-lib-13182-journal-switch-changes-reading-language.md).
// Requiring this file runs nothing. createContext is copied from ../remembered-language-logs-error-every-request/lib.js,
// giveRole from ../section-editors-not-assigned-second-journal/lib.js.
const {idle} = require('../../../probe');

const T = 30_000;
const flat = (s, n = 300) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));

/** Per-app screen words. */
const WORDS = {
    ojs: {noun: 'Journal', hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal', editor: 'Journal editor'},
    omp: {noun: 'Press', hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press', editor: 'Press editor'},
    ops: {noun: 'Server', hosted: 'Hosted Servers', table: 'Servers', create: 'Create Server', editor: 'Moderator'},
};

/** Administration › "Hosted Journals" › "Create …", the languages given ticked and no other, enabled, saved. Returns the save's status. */
async function createContext(page, app, {name, initials, path: urlPath, email, languages = ['en'], primary = 'en'}) {
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
    const hosted = new HostedJournalsPage(page, WORDS[app.name]);
    await hosted.goto();
    const win = await hosted.openCreate();
    await win.type(win.title('en'), name);
    await win.type(win.initials('en'), initials);
    await win.type(win.contactName, name);
    await win.type(win.contactEmail, email);
    await win.country.selectOption({label: 'Canada'});
    await win.type(win.path, urlPath);
    for (const code of await win.languageBoxes.evaluateAll((boxes) => boxes.map((b) => b.value))) {
        await win.setBox(win.languageBox(code), languages.includes(code));
    }
    await win.setBox(win.primaryChoice(primary), true);
    await win.setBox(win.enableBox, true);
    const r = await win.pressSave();
    await page.waitForURL(/\/admin\/wizard\/\d+/, {timeout: T}).catch(() => {});
    await idle(page).catch(() => {});
    return r.status();
}

/** On the context's "Settings wizard" (open), "Users" tab: "Edit User", tick the role, "OK". */
async function giveRole(page, app, {username, role}) {
    const {HostedContextsPage, UserDetailsWindow} = require('../../../pages/UsersManagementPages.js');
    const hosted = new HostedContextsPage(page, {hostedLabel: WORDS[app.name].hosted});
    const grid = await hosted.openWizardTab('Users');
    await grid.search({text: username, includeNoRole: true});
    await grid.chooseAction(username, 'Edit User');
    const win = new UserDetailsWindow(page, 'Edit User');
    await win.expectOpen();
    await win.roleBox(role).check();
    await win.pressOk();
    await win.expectClosed();
    await idle(page).catch(() => {});
}

/** The language the browser's `currentLocale` cookie holds. */
const remembered = async (page) => ((await page.context().cookies()).find((c) => c.name === 'currentLocale') || {}).value || null;

/** Do `act` and return the pages the browser asked for on the way, where it ended and in which language. */
async function trip(page, app, act) {
    const chain = [];
    const on = (r) => {
        if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${r.url().replace(app.baseURL, '')}`);
    };
    page.on('response', on);
    let error = null;
    await act().catch((e) => { error = flat(e.message); });
    await idle(page).catch(() => {});
    page.off('response', on);
    return {
        ...(error ? {error} : {}),
        chain,
        url: page.url().replace(app.baseURL, ''),
        lang: await page.locator('html').getAttribute('lang').catch(() => null),
        title: await page.title().catch(() => null),
        remembered: await remembered(page),
    };
}

/** The header's journals button: open it, read its links, and press the one of the context at `path`. */
async function switchTo(page, app, path) {
    const button = page.locator('.app__contexts button').first();
    await button.waitFor({timeout: T});
    const label = flat(await button.innerText());
    await button.click();
    const link = page.locator(`.app__contexts a[href*="/index.php/${path}"]`).first();
    await link.waitFor({state: 'visible', timeout: T});
    const links = await page.locator('.app__contexts a').evaluateAll((as) => as.map((a) => `${a.textContent.trim()} -> ${a.getAttribute('href')}`));
    const res = await trip(page, app, async () => {
        await Promise.all([page.waitForURL((u) => u.pathname.includes(`/index.php/${path}`), {timeout: 90_000, waitUntil: 'load'}), link.click()]);
    });
    return {button: label, links: links.map((l) => l.replace(app.baseURL, '')), ...res};
}

module.exports = {T, flat, WORDS, createContext, giveRole, remembered, trip, switchTo};
