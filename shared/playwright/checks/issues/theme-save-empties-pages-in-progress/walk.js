// Issue report docs/issues/U76-A76-theme-save-empties-pages-in-progress.md (U76 A76):
// a page requested while a journal's "Theme" form is saved answers an empty 500.
//
// eidos    the report's Steps 1-4 (OJS main): `rvaca` turns Eidos on, curl asks
//          for an article's page 600 times, seven at a time, while "Save" is
//          pressed about every two seconds; then a visitor's browser reloads the
//          page as "Save" is pressed until it shows the empty page, and once more.
// default  the report's Steps 5-7 (every app, 3.5 too): the Default Theme's
//          form open in four windows, each pressing "Save" whenever it can;
//          curl asks for a published item's page REQUESTS times, eight at a time.
// nb       the fix trial's neighbour: a stale compiled copy (one of Smarty's, one
//          of Blade's) goes with "Delete Template Cache", and the templates
//          are compiled again once, not on every request; on OJS a change of
//          theme still shows the other theme.
//
// The server must answer several requests at once: start the fleet with
// PHP_CLI_SERVER_WORKERS=8. The compiled templates are the whole checkout's
// (cache/t_compile), so on `main` run it under `bin/app-lock.sh exclusive <app>`.
//
//   PROBE_FEATURE=<feature> PROBE_AGENT=<agent> node bin/probe.js ojs shared/playwright/checks/issues/theme-save-empties-pages-in-progress/walk.js eidos
const fs = require('fs');
const {expect} = require('@playwright/test');
const {forEachApp, launch, signIn, screen, shot, record, idle, serverLog} = require('../../../probe');
const L = require('./lib');

const MODE = ['eidos', 'default', 'nb'].find((m) => process.argv.includes(m)) || 'eidos';
const REQUESTS = Number(process.env.REQUESTS || 1500);
const say = (app, text) => console.log(`[A76 ${MODE} ${app.name} ${app.line}] ${text}`);

/** Turn Eidos on (Settings › Website › "Plugins") and choose it on the "Theme" tab. */
async function chooseEidos(app, page) {
    const {PluginsTab} = require('../../../pages/CustomContentPages.js');
    const plugins = new PluginsTab(page, L.CTX);
    await plugins.goto();
    const box = page.locator('#pluginGridContainer tr.gridRow').filter({hasText: 'Eidos'}).getByRole('checkbox').first();
    if (!(await box.isChecked())) {
        const answer = page.waitForResponse((r) => /plugin-grid\/enable/.test(r.url()), {timeout: L.T});
        await box.click();
        await answer;
        await idle(page);
    }
    return chooseTheme(app, page, 'Eidos');
}

async function chooseTheme(app, page, label) {
    const tab = await L.openThemeTab(page, app);
    await tab.select.selectOption({label});
    return L.pressSave(page, tab);
}

async function eidos(app) {
    const out = {app: app.name, line: app.line};
    const log = serverLog(app);
    const url = app.url(L.READER_PAGE[app.name]);
    const A = await launch(app);
    const V = await launch(app);
    try {
        await signIn(A.page, 'rvaca', {contextPath: L.CTX});
        out.chosen = await chooseEidos(app, A.page);

        // 1. Settings › Website › "Appearance" › "Theme".
        const tab = await L.openThemeTab(A.page, app);
        out.theme = L.flat(await tab.select.locator('option:checked').innerText());
        record('e1-theme-tab', await screen(A.page));
        await shot(A.page, 'e1-theme-tab');

        // Control: the same requests with nobody saving.
        await V.page.goto(url);
        out.control = (await L.curlMany(url, 100, 7).done).codes;

        // 2-3. The terminal's requests, "Save" pressed about every two seconds.
        let from = log.mark();
        const run = L.curlMany(url, 600, 7);
        out.saves = [];
        while (!run.finished) {
            out.saves.push(await L.pressSave(A.page, tab));
            await L.sleep(2000);
        }
        out.curl = (await run.done).codes;
        out.errors = L.failures(log.since(from));
        say(app, `theme ${out.theme}; control ${JSON.stringify(out.control)}; ${out.saves.length} saves (${[...new Set(out.saves)]}), answers ${JSON.stringify(out.curl)}`);
        say(app, JSON.stringify(out.errors));

        // 4. A visitor's browser: reload as "Save" is pressed, until the page is empty.
        from = log.mark();
        out.browser = {tries: 0};
        for (let i = 1; i <= 60; i++) {
            const saved = L.pressSave(A.page, tab);
            await L.sleep((i % 6) * 25);
            const r = await V.page.reload({waitUntil: 'domcontentloaded'});
            await saved;
            out.browser.tries = i;
            if (r.status() >= 500) {
                out.browser.status = r.status();
                out.browser.bodyLength = (await r.body()).length;
                out.browser.shown = L.flat(await V.page.locator('body').innerText());
                await shot(V.page, 'e4-empty-page');
                break;
            }
        }
        out.browser.errors = L.failures(log.since(from));
        await L.sleep(1000);
        const again = await V.page.reload();
        out.browser.after = {status: again.status(), title: await V.page.title()};
        await shot(V.page, 'e4-reloaded');
        say(app, `browser ${JSON.stringify(out.browser)}`);
    } finally {
        record('eidos', out);
        await V.close();
        await A.close();
    }
}

async function theDefault(app) {
    const out = {app: app.name, line: app.line, requests: REQUESTS};
    const log = serverLog(app);
    const url = app.url(L.READER_PAGE[app.name]);
    const A = await launch(app);
    try {
        await signIn(A.page, 'rvaca', {contextPath: L.CTX});
        // 5. The "Theme" tab in four windows, on the Default Theme.
        const pages = [A.page];
        while (pages.length < 4) pages.push(await A.page.context().newPage());
        let saves = 0;
        const saveCodes = {};
        for (const p of pages) {
            const tab = await L.openThemeTab(p, app);
            out.theme = L.flat(await tab.select.locator('option:checked').innerText());
            p.on('response', (r) => {
                if (/\/contexts\/\d+\/theme/.test(r.url()) && r.request().method() === 'POST') {
                    saves++;
                    saveCodes[r.status()] = (saveCodes[r.status()] || 0) + 1;
                }
            });
        }
        out.control = (await L.curlMany(url, 100, 8).done).codes;
        // 6. The console line in each; 7. the terminal's requests.
        const from = log.mark();
        const t0 = Date.now();
        for (const p of pages) await p.evaluate(L.PRESSER);
        const run = L.curlMany(url, REQUESTS, 8);
        out.curl = (await run.done).codes;
        for (const p of pages) await p.evaluate(() => clearInterval(window.presser));
        out.seconds = Math.round((Date.now() - t0) / 1000);
        await L.sleep(1500);
        out.saves = saves;
        out.saveCodes = saveCodes;
        out.errors = L.failures(log.since(from));
        record('d1-theme-tab', await screen(A.page));
        say(app, `theme ${out.theme}; control ${JSON.stringify(out.control)}; ${saves} saves ${JSON.stringify(saveCodes)} in ${out.seconds} s, answers ${JSON.stringify(out.curl)}`);
        say(app, JSON.stringify(out.errors));
    } finally {
        record('default', out);
        await A.close();
    }
}

async function neighbour(app) {
    const out = {app: app.name, line: app.line};
    const {page, close} = await launch(app);
    const url = app.url(L.READER_PAGE[app.name]);
    const STALE = 'hk23b-stale-copy';
    const kinds = {
        smarty: (name) => /footer\.tpl\.php$/.test(name),
        blade: (name, code) => /svg-icon-sprite\.blade ENDPATH/.test(code),
    };
    const load = async () => (await page.goto(url), page.content());
    const times = () => Object.fromEntries(L.compiledCopies(app, () => true).map((f) => [f, fs.statSync(f).mtimeMs]));
    try {
        await load();
        await load();
        // A stale compiled copy: words the template no longer has, in each engine's compiled file.
        for (const [kind, test] of Object.entries(kinds)) {
            const files = L.compiledCopies(app, test);
            out[kind] = {copies: files.length};
            for (const f of files) fs.writeFileSync(f, `<!-- ${STALE}-${kind} -->${fs.readFileSync(f, 'utf8')}`);
        }
        await L.sleep(3000); // opcache looks at a file's time again after 2 s
        let html = await load();
        for (const kind of Object.keys(kinds)) out[kind].staleShown = html.includes(`${STALE}-${kind}`);

        // Administration › "Delete Template Cache".
        await signIn(page, 'admin');
        await page.goto(app.url('/index.php/index/admin'));
        page.once('dialog', (d) => d.accept());
        const button = page.getByRole('button', {name: 'Delete Template Cache'}).or(page.getByRole('link', {name: 'Delete Template Cache'})).first();
        await Promise.all([page.waitForResponse((r) => /clearTemplateCache/.test(r.url()), {timeout: L.T}), button.click()]);
        await page.waitForLoadState();
        html = await load();
        for (const kind of Object.keys(kinds)) out[kind].staleAfterDelete = html.includes(`${STALE}-${kind}`);

        // Compiled once: two more loads leave every compiled file's time alone.
        await load();
        await L.sleep(2100);
        await load();
        const before = times();
        await L.sleep(1100);
        await load();
        const after = times();
        out.compiledAgain = Object.keys(after).filter((f) => after[f] !== before[f]).length;
        out.compiledFiles = Object.keys(after).length;

        if (app.name === 'ojs' && app.line === 'main') {
            await signIn(page, 'rvaca', {contextPath: L.CTX});
            const seen = async () => ((await load()).includes('plugins/themes/eidos/dist') ? 'Eidos' : 'Default Theme');
            out.themes = [await seen()];
            await chooseEidos(app, page);
            out.themes.push(await seen());
            await chooseTheme(app, page, 'Default Theme');
            out.themes.push(await seen());
        }
        say(app, JSON.stringify(out));
    } finally {
        record('nb', out);
        await close();
    }
}

forEachApp(async (app) => {
    if (MODE === 'eidos' && app.name !== 'ojs') return say(app, 'no Eidos: skipped');
    expect(L.READER_PAGE[app.name]).toBeTruthy();
    return {eidos, default: theDefault, nb: neighbour}[MODE](app);
});
