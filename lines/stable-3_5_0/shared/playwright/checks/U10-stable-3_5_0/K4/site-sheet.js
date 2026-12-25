// U10 on stable-3_5_0, claim check K4: A5's site half. A "Site style sheet" saved and removed on Site
// Settings › "Appearance" › "Setup", and whether its file still opens at its old address.
// On an installation of the script's own (ownServer), as it is a site-wide setting; the uploaded file lands
// in the checkout's public/site, which that installation shares with the fleet and which keeps it (that is A5).
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U10-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U10-stable-3_5_0/K4/site-sheet.js
// The second run is the same under s2. No other file is needed.
const {forEachApp, launch, signIn, screen, shot, record, idle, ownServer} = require('../../../probe');
const {SiteSettingsPage} = require('../../../pages/SiteSettingsPages.js');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const bare = (u) => String(u || '').replace(/https?:\/\/[^/]+/, '');
const CSS = {name: 'k4-site.css', mimeType: 'text/css', buffer: Buffer.from('h1, h2, h3 { color: rgb(255, 0, 0); }\n')};

forEachApp(async (app) => {
    const own = await ownServer(app), me = own.app;
    const M = await launch(me), V = await launch(me);
    const o = {};
    const snap = async (p, name) => { record(name, await screen(p)); await shot(p, name).catch(() => {}); };
    try {
        const p = M.page, site = new SiteSettingsPage(p);
        await signIn(p, 'admin');
        const setup = async () => { await site.goto(); const f = await site.appearanceSetup(); await idle(p); await sleep(600); return f; };
        const read = async (f) => ({text: (await f.styleSheet.field.innerText()).replace(/\s+/g, ' ').trim(), links: (await f.styleSheet.field.locator('a[href]').evaluateAll((l) => l.map((a) => a.getAttribute('href')))).map(bare)});
        const save = async (f) => { const r = await f.pressSave(); await sleep(700); return r.status(); };
        const sheets = async () => {
            const r = await V.page.goto(me.url('/index.php/index/en')); await idle(V.page);
            return {status: r && r.status(), at: bare(V.page.url()), h1: await V.page.locator('h1').allInnerTexts(),
                links: (await V.page.locator('link[rel="stylesheet"]').evaluateAll((l) => l.map((e) => e.getAttribute('href')))).filter((h) => /styleSheet/.test(h)).map(bare)};
        };
        let f = await setup(); o.fresh = await read(f);
        const up = p.waitForResponse((r) => /temporaryFiles/.test(r.url()) && r.request().method() === 'POST', {timeout: 15_000}).catch(() => null);
        await f.styleSheet.field.locator('input[type="file"]').first().setInputFiles(CSS).catch(async () => { await p.locator('input[type="file"][accept=".css"]').last().setInputFiles(CSS); });
        const u = await up; o.upload = u ? u.status() : 'nothing sent'; await sleep(600);
        o.save = await save(f); f = await setup(); o.stored = await read(f); await snap(p, 'site-sheet-stored');
        o.pagesSet = await sheets(); await snap(V.page, 'site-sheet-home-set');
        const address = o.stored.links[0];
        await f.styleSheet.field.getByRole('button', {name: 'Remove', exact: true}).first().click(); await sleep(500);
        o.saveRemoved = await save(f); f = await setup(); o.afterRemoval = await read(f); await snap(p, 'site-sheet-removed');
        o.pagesRemoved = await sheets();
        const r = await V.page.goto(me.url(address)); o.oldAddress = {address, status: r.status(), body: (await r.text()).slice(0, 80)};
    } catch (e) { o.error = String(e.stack || e).slice(0, 600); await shot(M.page, 'site-sheet-error').catch(() => {}); } finally {
        record('site-sheet', o); console.log('[k4]', app.name, JSON.stringify(o)); await M.close(); await V.close(); await own.close();
    }
});
