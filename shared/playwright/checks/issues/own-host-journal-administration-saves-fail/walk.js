// Issue report docs/issues/pkp-lib-7163-own-host-journal-administration-saves-fail.md: a journal with
// a host of its own (`base_url[<path>]`), managed from the site's Administration.
// On PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets"). Modes (argument):
//   (default)  the Steps: the site on `localhost`, the journal on `127.0.0.1`; as `admin`, Hosted
//              Journals › "Edit", then "Settings wizard": its saves and lists, and one press in each list.
//   neighbour  what the fix must leave alone: the journal's own Settings on its host; a journal address
//              on the site's host; the journal's address in the site's OAI-PMH list; a proxy that
//              hides the public host from the app; and the way round, Administration on the journal's host.
//   real       pkp-lib#7163's and #7941's configuration: bare domains, a rewriting web server,
//              `restful_urls = On`, `base_url[index]`; without and with #7163's CORS headers.
// Each mode writes the install's `base_url` lines itself, after a reset:
//   npm run fleet-prep -- --feature <f> --dataset <n> --reset
//   PROBE_FEATURE=<f> PROBE_AGENT=<a> node bin/probe.js <ojs|omp|ops|all> <this file> [neighbour|real]
// (`PKP_E2E_LINE=stable-3_5_0` in front of both for 3.5). Facts: facts-<mode>-<app>.json.
const {forEachApp, launch, signIn, screen, shot, record, idle, sql, serverLog} = require('../../../probe');
const L = require('./lib');

const MODE = process.argv[2] || 'steps';

forEachApp(async (app) => {
    const {HostedJournalsPage} = require('../../../pages/HostedJournalsPages.js');
    const W = L.WORDS[app.name];
    const CTX = app.contextPath;
    const fact = (k, v) => {
        record(`facts-${MODE}`, {[k]: v}, {merge: true});
        console.log('[lt30g]', app.name, k, JSON.stringify(v).slice(0, 1500));
    };
    const snap = async (page, name) => {
        const s = await screen(page).catch(() => null);
        if (s) record(`${MODE}-${name}`, s);
        await shot(page, `${MODE}-${name}`).catch(() => {});
        return s ? s.notices : [];
    };
    const {table, id: idCol, settings} = app.contextTables;
    const ctxId = sql(app, `SELECT ${idCol} FROM ${table} WHERE path = '${CTX}'`).split('\n')[0];
    const setting = (name) => sql(app, `SELECT setting_value FROM ${settings} WHERE ${idCol} = ${ctxId} AND setting_name = '${name}' AND locale IN ('en', '')`);
    const stored = () => ({name: setting('name'), searchDescription: setting('searchDescription').slice(0, 40)});
    const log = serverLog(app);
    const from = log.mark();
    const port = new URL(app.baseURL).port;
    const oldName = setting('name');

    // Hosted Journals on `origin`, the journal's row › "Edit", a new title, "Save".
    const editWindow = async (page, w, origin, title, key) => {
        const hosted = new HostedJournalsPage(page, W);
        await page.goto(`${origin}/index.php/index/en/admin/contexts`);
        await hosted.expectOpen();
        const win = await hosted.openEdit(CTX);
        await win.type(win.title('en'), title);
        const r = await L.saveForm(page, win.form, w);
        fact(key, {url: page.url(), ...r, notices: await snap(page, key), windowOpen: (await win.root.count()) > 0, stored: stored()});
    };
    const openWizard = async (page, origin) => {
        const hosted = new HostedJournalsPage(page, W);
        await page.goto(`${origin}/index.php/index/en/admin/contexts`);
        await hosted.expectOpen();
        const controls = await hosted.rowControls(CTX);
        await controls.getByRole('link', {name: 'Settings wizard', exact: true}).click();
        await page.waitForURL(/\/admin\/wizard\/\d+/, {timeout: L.T});
        await idle(page).catch(() => {});
    };
    const attempt = async (key, fn) => {
        try {
            await fn();
        } catch (e) {
            fact(key, {error: L.flat(e.message, 300)});
        }
    };

    if (MODE === 'steps') {
        const site = `http://localhost:${port}`;
        const journal = `http://127.0.0.1:${port}/index.php/${CTX}`;
        L.setAddresses(app, {base: site, overrides: {[CTX]: journal}, hosts: ['localhost', '127.0.0.1']});
        const {page} = await launch(app, {args: L.resolverArgs('localhost')});
        const w = L.watch(page);
        fact('setup', {site, journal, browser: page.context().browser().version(), stored: stored()});
        // 1
        await signIn(page, 'admin', {origin: site});
        await idle(page).catch(() => {});
        const signedIn = async () => page.evaluate(() => /\/login\/signOut/.test(document.body.innerHTML));
        fact('step1', {landed: page.url(), signedIn: await signedIn(), notices: await snap(page, 'step1')});
        // 2, 3
        await attempt('step3-edit', () => editWindow(page, w, site, `${oldName} lt30g`, 'step3-edit'));
        // 4
        const m = w.mark();
        await openWizard(page, site);
        fact('step4-wizard', {url: page.url(), requests: w.since(m)});
        await attempt('step5-title', async () => {
            const form = await L.openForm(page, 'context');
            await form.locator('[id="context-name-control-en"]').fill(`${oldName} lt30g wizard`);
            const r = await L.saveForm(page, form, w);
            fact('step5-title', {...r, notices: await snap(page, 'step5-title'), stored: stored()});
        });
        await attempt('step6-indexing', async () => {
            const form = await L.openForm(page, 'indexing');
            await form.locator('[id*="searchDescription-control"]').first().fill('lt30g description');
            const r = await L.saveForm(page, form, w);
            fact('step6-indexing', {...r, sitemap: L.flat(await form.innerText(), 400).match(/https?:\/\/\S*sitemap/)?.[0] ?? null, sitemapLink: await form.locator('a[href*="sitemap"]').first().getAttribute('href', {timeout: 2_000}).catch(() => null), notices: await snap(page, 'step6-indexing'), stored: stored()});
        });
        await attempt('step6-appearance', async () => {
            const form = await L.openForm(page, 'appearance');
            const r = await L.saveForm(page, form, w);
            fact('step6-appearance', {...r, notices: await snap(page, 'step6-appearance')});
        });
        // 7: the lists
        await attempt('step7-languages', async () => {
            await page.locator('#setup-button').first().click();
            await page.locator('#languages-button').first().click();
            fact('step7-languages', {...(await L.list(page, '#languageGridContainer')), submission: await L.list(page, '#submissionLanguageGridContainer'), notices: await snap(page, 'step7-languages')});
        });
        await attempt('step7-plugins', async () => {
            await page.locator('#plugins-button').first().click();
            fact('step7-plugins', {...(await L.list(page, '#pluginGridContainer')), notices: await snap(page, 'step7-plugins')});
        });
        await attempt('step7-users', async () => {
            await page.locator('#users-button').first().click();
            fact('step7-users', {...(await L.list(page, '#userGridContainer')), notices: await snap(page, 'step7-users')});
        });
        // Only where the lists drew: an action inside each (the fix's second half).
        await attempt('step7-press-plugin', async () => {
            await page.locator('#plugins-button').first().click();
            const row = page.locator('#pluginGridContainer tr.gridRow').filter({hasText: /Developed By/}).first();
            if (!(await row.count())) return fact('step7-press-plugin', {row: false});
            const box = row.locator('input[type="checkbox"]').first();
            const before = await box.isChecked();
            const mk = w.mark();
            await box.click();
            await page.waitForTimeout(1_500);
            await idle(page).catch(() => {});
            const again = page.locator('#pluginGridContainer tr.gridRow').filter({hasText: /Developed By/}).first().locator('input[type="checkbox"]').first();
            return fact('step7-press-plugin', {before, after: await again.isChecked(), requests: w.since(mk), notices: await snap(page, 'step7-press-plugin')});
        });
        await attempt('step7-press-user', async () => {
            await page.locator('#users-button').first().click();
            const link = page.locator('#userGridContainer').getByRole('link', {name: 'Add User', exact: true}).first();
            if (!(await link.count())) return fact('step7-press-user', {link: false});
            const mk = w.mark();
            await link.click();
            await page.waitForTimeout(2_000);
            await idle(page).catch(() => {});
            const dialog = page.locator('[role="dialog"]:visible').last();
            return fact('step7-press-user', {window: L.flat(await dialog.innerText().catch(() => null), 120), userForm: (await dialog.locator('input[name^="givenName"], input[name="username"]').count()) > 0, requests: w.since(mk)});
        });
    }

    if (MODE === 'neighbour') {
        const site = `http://localhost:${port}`;
        const own = `http://127.0.0.1:${port}`;
        // a. The journal's own Settings, on its host.
        await attempt('own-settings', async () => {
            L.setAddresses(app, {base: site, overrides: {[CTX]: `${own}/index.php/${CTX}`}, hosts: ['localhost', '127.0.0.1']});
            const {page, close} = await launch(app, {args: L.resolverArgs('localhost')});
            const w = L.watch(page);
            await signIn(page, 'rvaca', {origin: own, contextPath: CTX});
            await page.goto(`${own}/index.php/${CTX}/en/management/settings/context`);
            await idle(page).catch(() => {});
            const form = page.locator('form').filter({has: page.locator('[id="masthead-name-control-en"]')}).first();
            await form.locator('[id="masthead-name-control-en"]').fill(`${oldName} lt30g own`);
            const r = await L.saveForm(page, form, w);
            fact('own-settings', {url: page.url(), ...r, notices: await snap(page, 'own-settings'), stored: stored()});
            // The site's OAI-PMH list names each journal's records by the journal's own address.
            const oai = await (await page.request.get(`${own}/index.php/index/oai?verb=ListRecords&metadataPrefix=oai_dc`, {headers: {Host: `localhost:${port}`}})).text();
            const jats = await (await page.request.get(`${own}/index.php/index/oai?verb=ListRecords&metadataPrefix=jats`, {headers: {Host: `localhost:${port}`}})).text();
            const hosts = (xml, re) => [...new Set([...xml.matchAll(re)].map((x) => x[1]))];
            fact('site-oai', {dc: hosts(oai, /<dc:(?:identifier|relation)[^>]*>(https?:\/\/[^/]+\/index\.php\/[^/]+)/g), jatsApi: hosts(jats, /(https?:\/\/[^"<]*?)\/api\/v1/g), jatsStart: L.flat(jats, 200)});
            await close();
        });
        // b. A journal address of its own on the site's host.
        await attempt('same-host', async () => {
            L.setAddresses(app, {base: site, overrides: {index: `${site}/index.php/index`, [CTX]: `${site}/index.php/${CTX}`}, hosts: ['localhost', '127.0.0.1']});
            const {page, close} = await launch(app, {args: L.resolverArgs('localhost')});
            const w = L.watch(page);
            await signIn(page, 'admin', {origin: site, contextPath: CTX});
            await editWindow(page, w, site, `${oldName} lt30g same`, 'same-host');
            await close();
        });
        // c. The way round: Administration opened on the journal's host, without and with `base_url[index]`.
        await attempt('journal-host', async () => {
            const overrides = {[CTX]: `${own}/index.php/${CTX}`};
            const hosts = ['localhost', '127.0.0.1'];
            L.setAddresses(app, {base: site, overrides, hosts});
            const {page, close} = await launch(app, {args: L.resolverArgs('localhost')});
            const w = L.watch(page);
            await signIn(page, 'admin', {origin: own, contextPath: CTX});
            await editWindow(page, w, own, `${oldName} lt30g round`, 'journal-host');
            await openWizard(page, own);
            await page.locator('#users-button').first().click();
            fact('journal-host-wizard', {url: page.url(), users: await L.list(page, '#userGridContainer')});
            L.setAddresses(app, {base: site, overrides: {index: `${site}/index.php/index`, ...overrides}, hosts});
            const m = w.mark();
            await page.goto(`${own}/index.php/index/en/admin/contexts`);
            fact('journal-host-index', {...(await L.list(page, '#contextGridContainer')), requests: w.since(m)});
            await close();
        });
        // d. A proxy that hides the public host from the app: site and journal on one public name.
        await attempt('hidden-host', async () => {
            const pub = Number(port) + 20000;
            const at = `http://localhost:${pub}`;
            L.setAddresses(app, {base: at, overrides: {index: `${at}/index.php/index`, [CTX]: `${at}/index.php/${CTX}`}, hosts: ['127.0.0.1']});
            const proxy = await L.rewriteProxy(app, pub, {}, {hideHost: `127.0.0.1:${port}`});
            const {page, close} = await launch(app, {args: L.resolverArgs('localhost')});
            const w = L.watch(page);
            try {
                await page.goto(`${at}/index.php/${CTX}/en/login`);
                const jar = await page.context().cookies();
                fact('hidden-host-cookies', jar.map((c) => `${c.name} ${c.domain}`));
                // The app names its cookie after the host it sees, so the browser refuses it here: no sign-in
                // to walk; the addresses the public pages hold are read instead.
                const html = await page.content();
                fact('hidden-host', {addresses: [...new Set([...html.matchAll(/https?:\/\/[^/"' ]+/g)].map((x) => x[0]))], requests: w.since(0)});
            } finally {
                await close();
                proxy.close();
            }
        });
    }

    if (MODE === 'real') {
        const pub = Number(port) + 20000;
        const site = `http://site.test:${pub}`;
        const journal = `http://pkjournal.test:${pub}`;
        const hosts = ['site.test', 'pkjournal.test'];
        // Signed in before `base_url[index]` is written: with it, a site of two languages refuses the
        // sign-in on its own login page (pkp-lib#13713, another fault).
        L.setAddresses(app, {base: site, overrides: {[CTX]: journal}, hosts});
        const args = L.resolverArgs(...hosts);
        const {page} = await launch(app, {args});
        const w = L.watch(page);
        const map = {'site.test': 'index', 'pkjournal.test': CTX};
        let proxy = await L.rewriteProxy(app, pub, map);
        try {
            await signIn(page, 'admin', {origin: site});
            await idle(page).catch(() => {});
            L.setAddresses(app, {base: site, overrides: {index: site, [CTX]: journal}, hosts, restful: true});
            await attempt('real-edit', () => editWindow(page, w, site, `${oldName} lt30g real`, 'real-edit'));
            // By its address: the row's link meets pkp-lib#13713 too (a redirect loop over the language).
            await page.goto(`${site}/index.php/index/en/admin/wizard/${ctxId}`);
            await idle(page).catch(() => {});
            fact('real-lists', { users: await (async () => { await page.locator('#users-button').first().click(); return L.list(page, '#userGridContainer'); })()});
            await new Promise((r) => { proxy.close(r); proxy.closeAllConnections(); });
            proxy = await L.rewriteProxy(app, pub, map, {cors: true});
            await attempt('real-cors-edit', () => editWindow(page, w, site, `${oldName} lt30g cors`, 'real-cors-edit'));
        } finally {
            proxy.close();
            proxy.closeAllConnections();
        }
    }
    fact('server-log', log.since(from));
});
