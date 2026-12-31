// Issue report docs/issues/U09-A10-static-page-dot-path-not-found.md (U09 A10):
// the report's Steps to reproduce, walked through the screens on PKP's
// default test dataset (a dataset fleet, harness.md "Dataset fleets").
// Static pages on OJS and OMP (OPS ships no Static Pages plugin); custom
// pages and the site's items on all three apps. The kit builds nothing.
// Fact keys follow the report's steps:
//   1–3.   `dbarnes` ticks "Static Pages Plugin", opens the "Static Pages" tab
//   4–6.   "Add Static Page" at `dot.only`, `deep/Mixed_1.x`, `one/two/three.x`
//   7.     the same at `/lead`, `trail/`, `a//b`, `/` and `.`
//   8–9.   each page's "Path" link in the list, pressed
//   10–12. "Custom Page" items at `nav.dot`, `/nav-lead`, `nav-trail/`, `nav//two`, each address typed
// `site` as the script's argument, after those steps or alone on a fresh reset:
//   13.    `admin` adds a second journal (press, server): with one alone the site has no "Navigation" tab
//   14–15. Administration › "Site Settings" › "Site Setup" › "Navigation": items at `site.dot`, `/site-lead`,
//          `site-trail/`, `site//two` and the control `site-plain`, each address typed
// `bare` as the script's argument, alone on a fresh reset: "Custom Page" items at `/` and `.`, the journal's
//          (`bare-…`) and the site's (`bare-site-…`), each address typed; a plain item of the same window as the control
// `neighbour`, alone on a fresh reset (what the fix must leave alone):
//   n1.    `ab.out`, which no page holds: the router still opens "About the Journal" (the cleaned "about")
//   n2.    a built-in page, `about/editorialMasthead`, and an unknown `no.such/page`
//   n3.    ordinary paths in both windows, saved as typed and opened, with and without "/en/"
//   n4.    a "Remote URL" item, saved and opened again
//
// Reset first:  npm run fleet-prep -- --feature <feature> --dataset <n> --reset
// Run (main):   PROBE_FEATURE=<feature> PROBE_AGENT=<id> node bin/probe.js all shared/playwright/checks/issues/static-page-dot-path-not-found/walk.js [site|bare|neighbour]
// Run (3.5):    the same with PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 in front
// Facts: .reports/<feature>/<id>/walk-facts[-<run>]-<app>.json
const {forEachApp, launch, signIn, screen, shot, record, idle} = require('../../../probe');
const L = require('./lib');

const SP = 'staticpagesplugin';
const MODE = process.argv[2] || 'steps';
const NEIGHBOUR = MODE === 'neighbour';
const {T, sleep, flat} = L;

const PAGES = [
    ['dot.only', 'u09ir8 dot only'], ['deep/Mixed_1.x', 'u09ir8 deep'], ['one/two/three.x', 'u09ir8 third'],
    ['/lead', 'ir1231d lead'], ['trail/', 'ir1231d trail'], ['a//b', 'ir1231d double'],
    ['/', 'ir1231d slash'], ['.', 'ir1231d point'],
];
const ITEMS = [['nav.dot', 'u09ir8 nav dot'], ['/nav-lead', 'ir1231d nav lead'], ['nav-trail/', 'ir1231d nav trail'], ['nav//two', 'ir1231d nav double']];
const SITE = [['site.dot', 'ir1231d site dot'], ['/site-lead', 'ir1231d site lead'], ['site-trail/', 'ir1231d site trail'], ['site//two', 'ir1231d site double'], ['site-plain', 'ir1231d site plain']];

/** What a page shows: its answer's status, the browser title, the main heading, the start of its text. */
async function reading(page, status) {
    const h1 = await page.locator('h1').first().innerText({timeout: 2000}).catch(() => null);
    const main = await page.locator('.pkp_structure_main').first().innerText({timeout: 2000}).catch(() => null);
    return {status, url: page.url().replace(/^https?:\/\/[^/]+/, ''), title: await page.title(), h1: flat(h1, 120),
        text: flat(main ?? await page.locator('body').innerText().catch(() => ''), 160)};
}

/** Type an address (with a language part when given) and read the page. */
async function open(app, page, rel, {locale = '', ctx = app.contextPath} = {}) {
    const r = await page.goto(app.url(`/index.php/${ctx}${locale ? `/${locale}` : ''}/${rel}`));
    await idle(page).catch(() => {});
    return reading(page, r ? r.status() : null);
}

forEachApp(async (app) => {
    const {StaticPagesTab, CustomPageWindow} = require('../../../pages/CustomContentPages.js');
    const {NavigationTab} = require('../../../pages/NavigationChromePages.js');
    const file = {neighbour: 'neighbour-facts', site: 'site-facts', bare: 'bare-facts'}[MODE] || 'walk-facts';
    const fact = (k, v) => { record(file, {[k]: v}, {merge: true}); console.log('[walk]', app.name, k, JSON.stringify(v).slice(0, 500)); };
    const snap = async (page, name) => { record(name, await screen(page)); await shot(page, name).catch(() => {}); };
    const {page} = await launch(app);
    const errs = L.scriptErrors(page);
    const log = L.serverLog(app);
    const hasStatic = app.name !== 'ops';
    const messages = (form) => form.locator('label.error:visible, .pkp_form_error:visible, .error:visible').allInnerTexts().then((a) => [...new Set(a.map((x) => flat(x, 200)).filter(Boolean))]).catch(() => null);

    let tab;
    /** "Static Pages Plugin" ticked, the "Static Pages" tab open. */
    async function staticTab() {
        await L.openPlugins(app, page);
        const enabled = await L.setPluginEnabled(page, SP, true);
        tab = new StaticPagesTab(page, app.contextPath);
        await tab.goto();
        await tab.tabButton.click();
        await tab.waitList();
        return enabled;
    }
    /** "Add Static Page", "Save"; a refusal's message is read and the window closed. */
    async function addStatic(path, title) {
        const win = await tab.addPage();
        await win.pathInput.fill(path);
        await win.titleInput('en').fill(title);
        await win.content('en').type(`${title} text`);
        const saved = await win.save();
        await win.form.waitFor({state: 'hidden', timeout: 5000}).catch(() => {});
        const o = {...saved, windowOpen: await win.form.isVisible()};
        if (o.windowOpen) {
            o.messages = await messages(win.form);
            o.pathBox = await win.pathInput.inputValue();
            const leave = (d) => d.accept();
            page.on('dialog', leave);
            await win.closeButton.first().click();
            await win.form.waitFor({state: 'hidden', timeout: T}).catch(() => {});
            page.off('dialog', leave);
        }
        await sleep(400);
        return o;
    }
    /** "Add item", "Custom Page" at `path`, "Save". `ctx` 'index' is the site's own "Navigation". */
    async function addItem(nav, path, title) {
        await nav.goto();
        await nav.addItem();
        const win = new CustomPageWindow(page);
        await win.waitOpen();
        await win.chooseType('Custom Page');
        await win.pathInput.waitFor({timeout: T});
        await win.pathInput.fill(path);
        await win.typeTitle('en', title);
        await win.blur();
        const s = await win.save();
        await sleep(500);
        const o = {status: s.status, ok: s.body ? s.body.status : null, windowOpen: await win.form.isVisible()};
        if (o.windowOpen) {                                                          // the refusal is a notice at the top right
            const notice = page.getByText('The path field must contain only').first();
            await notice.waitFor({timeout: 5000}).catch(() => {});
            Object.assign(o, {notice: flat(await notice.innerText({timeout: 1000}).catch(() => null), 200), pathBox: await win.pathInput.inputValue()});
        }
        return o;
    }
    /** The items' titles and stored paths are not in the table: read a path in the item's own window. */
    async function itemPath(nav, title) {
        await nav.goto();
        await nav.editItem(title);
        const win = new CustomPageWindow(page);
        await win.waitOpen();
        return {type: await win.typeSelect.evaluate((e) => e.selectedOptions[0].text), path: await win.pathInput.inputValue()};
    }

    if (MODE === 'site') {
        await signIn(page, 'admin');                                                 // 13
        fact('13-second', {status: await L.createContext(page, app, {name: 'ir1231d Second', initials: 'IRD', path: 'ir1231dsecond', email: 'ir1231d@mailinator.com'}), at: page.url().replace(/^https?:\/\/[^/]+/, '')});
        const siteNav = new NavigationTab(page, 'index');
        for (const [path, title] of SITE) {                                          // 14–15
            fact(`14-save-${path}`, await addItem(siteNav, path, title));
            fact(`15-typed-${path}`, await open(app, page, path, {ctx: 'index'}));
            if (path === 'site.dot') await snap(page, 'a10-15-site-dot');
        }
        fact('15-typed-en-site.dot', await open(app, page, 'site.dot', {ctx: 'index', locale: 'en'}));
        fact('15-path-again', await itemPath(siteNav, 'ir1231d site lead'));
        fact('scriptErrors-all', errs);
        return;
    }

    if (MODE === 'bare') {
        await signIn(page, 'admin');
        const second = await L.createContext(page, app, {name: 'ir1231d Second', initials: 'IRD', path: 'ir1231dsecond', email: 'ir1231d@mailinator.com'});
        fact('bare-second', second);
        for (const [k, ctx] of [['bare', app.contextPath], ['bare-site', 'index']]) {
            const at = new NavigationTab(page, ctx);
            fact(`${k}-home`, await open(app, page, '', {ctx}));
            for (const [path, title] of [['/', 'ir1231d item slash'], ['.', 'ir1231d item point'], [`${k}-plain`, 'ir1231d item plain']]) {
                const saved = await addItem(at, path, title);
                fact(`${k}-save-${path}`, saved);
                if (saved.windowOpen) continue;
                fact(`${k}-typed-${path}`, await open(app, page, path, {ctx}));
                fact(`${k}-again-${path}`, await itemPath(at, title));
            }
        }
        fact('scriptErrors-all', errs);
        return;
    }

    await signIn(page, 'dbarnes');                                                   // 1
    const nav = new NavigationTab(page, app.contextPath);

    if (NEIGHBOUR) {
        fact('n1-ab.out', await open(app, page, 'ab.out'));
        fact('n2-masthead', await open(app, page, 'about/editorialMasthead'));
        fact('n2-unknown', await open(app, page, 'no.such/page'));
        if (hasStatic) {
            await staticTab();
            for (const [p, t] of [['about-us', 'ir1231d about'], ['0', 'ir1231d zero'], ['good/deep', 'ir1231d deep']]) fact(`n3-save-${p}`, await addStatic(p, t));
            fact('n3-list', await tab.rowCells());
            for (const p of ['about-us', '0', 'good/deep']) fact(`n3-open-${p}`, await open(app, page, p));
            fact('n3-open-en-about-us', await open(app, page, 'about-us', {locale: 'en'}));
        }
        fact('n3-item-save', await addItem(nav, 'nav/one/two-x', 'ir1231d nav plain'));
        fact('n3-item-open', await open(app, page, 'nav/one/two-x'));
        fact('n3-item-path', await itemPath(nav, 'ir1231d nav plain'));
        await nav.goto();                                                            // n4
        await nav.addItem();
        const win = new CustomPageWindow(page);
        await win.waitOpen();
        await win.chooseType('Remote URL');
        await win.form.locator('input[name="remoteUrl[en]"]').waitFor({timeout: T});
        await win.typeTitle('en', 'ir1231d remote');
        await win.form.locator('input[name="remoteUrl[en]"]').fill('https://example.org//a/./b/');
        await win.heading.click();
        const s = await win.save();
        fact('n4-remote-save', {status: s.status, ok: s.body ? s.body.status : null, windowOpen: await win.form.isVisible()});
        await nav.goto();
        await nav.editItem('ir1231d remote');
        await win.waitOpen();
        fact('n4-remote-again', await win.form.locator('input[name="remoteUrl[en]"]').inputValue());
        fact('scriptErrors-all', errs);
        return;
    }

    let from;
    if (hasStatic) {
        fact('2-enable', await staticTab());                                         // 2–3
        for (const [path, title] of PAGES) fact(`save-${path}`, await addStatic(path, title));   // 4–7
        fact('7-list', await tab.rowCells());
        await snap(page, 'a10-7-list');
        from = log.size();
        for (const [path, title] of PAGES) {                                         // 8–9: the list's own "Path" link, in its new tab
            const link = tab.pathLink(title);
            if (!(await link.count())) { fact(`8-link-${path}`, 'not in the list'); continue; }
            const answers = [];
            const on = (r) => { if (r.request().resourceType() === 'document') answers.push(r.status()); };
            page.context().on('response', on);
            const [popup] = await Promise.all([page.context().waitForEvent('page', {timeout: T}), link.click()]);
            await popup.waitForLoadState('load');
            await sleep(300);
            page.context().off('response', on);
            fact(`8-link-${path}`, {words: flat(await link.innerText()), ...(await reading(popup, answers.at(-1) ?? null))});
            if (['dot.only', '/lead', '/'].includes(path)) await snap(popup, `a10-8-link-${path.replace(/\W/g, '_')}`);
            await popup.close();
        }
        fact('8-typed-en-dot.only', await open(app, page, 'dot.only', {locale: 'en'}));
        fact('8-typed-en-lead', await open(app, page, '/lead', {locale: 'en'}));
        fact('8-typed-lead-without-the-slash', await open(app, page, 'lead'));
        fact('8-server-log', log.since(from, /error|exception|Stack|#0 /i).slice(0, 6));
    }

    from = log.size();
    for (const [path, title] of ITEMS) {                                             // 10–12
        fact(`10-save-${path}`, await addItem(nav, path, title));
        fact(`11-typed-${path}`, await open(app, page, path));
    }
    fact('11-typed-en-nav.dot', await open(app, page, 'nav.dot', {locale: 'en'}));
    fact('11-path-again', await itemPath(nav, 'ir1231d nav lead'));
    fact('11-server-log', log.since(from, /error|exception|Stack|#0 /i).slice(0, 6));

    fact('scriptErrors-all', errs);
});
