// Issue report docs/issues/pkp-lib-14144-carousel-slide-change-not-announced.md (pkp/pkp-lib#14144): the home
// page's highlights carousel changes slide on "Next slide" and "Previous slide" and tells a screen reader nothing.
// Takes the report's Steps on PKP's default test dataset (a dataset fleet, harness.md "Dataset fleets"), context
// `publicknowledge`; the three highlights are added on screen as `rvaca`, the kit builds nothing. No screen reader
// is driven: the walk logs every change of the page's live regions, which is what one reads out.
//
// Modes (first argument):
//   (none)     the Steps on a freshly reset install, the carousel reached and used with the keyboard alone (Tab,
//              Enter), in Chromium and in Firefox; then the arrows from the first slide: with Enter, Space, the
//              mouse and a bare click event (what a screen reader sends)
//   neighbour  what a fix must leave alone, read-only, on the state the Steps leave: the page load, Tab through the
//              slides' buttons, a drag, an arrow at the end, the French page, the look after a press, a phone's
//              window, a page without a carousel
//   eidos      OJS main only, on the state the Steps leave: the Eidos theme chosen on screen (exclusive lock: a
//              theme's save empties the checkout's compiled templates), the arrows of its "highlights" carousel and,
//              with four more issues published on screen, of "Recent Issues" in a window 768 pixels wide
//
// Reset first:  npm run fleet-prep -- --feature issues-lt31e --dataset 5 --reset
// Run (main):   PROBE_FEATURE=issues-lt31e PROBE_AGENT=lt31e node bin/probe.js all shared/playwright/checks/issues/carousel-slide-change-not-announced/walk.js [mode]
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-lt31e-3_5 --dataset 5 --reset
//               PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-lt31e-3_5 PROBE_AGENT=lt31e node bin/probe.js all shared/playwright/checks/issues/carousel-slide-change-not-announced/walk.js
// The fix: fix.diff on OJS, OMP and OPS alike; fix-eidos.diff on OJS, whose theme is then built (`npx vite build` in plugins/themes/eidos).
// Facts: .reports/<feature>/<agent>/facts-<mode>[-<run>]-<app>.json
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const {firefox} = require('@playwright/test');
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle, axExposure, outFile} = require('../../../probe');
const L = require('./lib.js');

const MODE = process.argv[2] || 'steps';
const HIGHLIGHTS = ['First', 'Second', 'Third'].map((n) => ({title: `lt31e ${n}`, url: `https://example.org/${n.toLowerCase()}`, label: 'Read more'}));

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet (fleet-prep --dataset <n> --reset)');
    const facts = {mode: MODE};
    const fact = (k, v) => { facts[k] = v; console.log(`[${app.name}] ${k}: ${JSON.stringify(v)}`); };
    const home = app.url(`/index.php/${app.contextPath}/en`);
    const errors = [];
    const {page, close} = await launch(app);
    page.on('pageerror', (e) => errors.push(e.message));

    const open = async (p, url, scope = '.highlights') => {
        const r = await p.goto(url);
        await p.waitForLoadState('load');
        await p.locator(`${scope} .swiper-initialized`).waitFor({timeout: L.T});
        await L.watchLiveRegions(p);
        return r.status();
    };
    const arrows = (p, scope = '.highlights') => ({next: p.locator(`${scope} .swiper-button-next`), prev: p.locator(`${scope} .swiper-button-prev`)});
    const after = async (p, scope = '.highlights') => { await L.sleep(700); return L.read(p, scope); };
    const PRESS = {
        Enter: async (b) => { await b.focus(); await b.page().keyboard.press('Enter'); },
        Space: async (b) => { await b.focus(); await b.page().keyboard.press('Space'); },
        mouse: (b) => b.click(),
        'click event': (b) => b.evaluate((e) => e.click()),
    };
    /** Next, Next, Previous, each read: the Steps' presses by one way of pressing. */
    const threePresses = async (p, how, label, scope) => {
        const {next, prev} = arrows(p, scope);
        for (const [n, b] of [['next', next], ['next again', next], ['previous', prev]]) {
            await PRESS[how](b);
            fact(`${label}: ${n}`, await after(p, scope));
        }
    };

    try {
        if (MODE === 'steps') {
            // 1-3
            await signIn(page, 'rvaca');
            await L.openWebsite(page, app, 'setup', 'Highlights');
            for (const h of HIGHLIGHTS) fact(`2-3 ${h.title}`, await L.addHighlight(page, h));
            record('3-highlights-tab', await screen(page));
            // 4
            await signOut(page);
            fact('4 home page', await open(page, home));
            fact('4 at load', await L.read(page, '.highlights'));
            fact('4 accessibility tree', await page.locator('.highlights').ariaSnapshot());
            fact('4 exposed slides', await axExposure(page, '.highlights .swiper-wrapper'));
            record('4-home', await screen(page));
            await shot(page, '4-home');
            // 5-7
            const byTab = async (p, label) => {
                fact(`${label}5 Tab to "Previous slide"`, await L.tabTo(p, '.highlights', '.swiper-button-prev'));
                fact(`${label}5 so far`, await L.read(p, '.highlights'));
                await p.keyboard.press('Enter');
                fact(`${label}6 Enter on "Previous slide"`, await after(p));
                await p.keyboard.press('Tab');
                fact(`${label}7 Tab`, await after(p));
                await p.keyboard.press('Enter');
                fact(`${label}7 Enter on "Next slide"`, await after(p));
            };
            await byTab(page, '');
            fact('7 accessibility tree', await page.locator('.highlights').ariaSnapshot());
            fact('7 exposed slides', await axExposure(page, '.highlights .swiper-wrapper'));
            await shot(page, '7-after');
            // beyond the Steps: the other ways to press
            for (const how of ['Enter', 'Space', 'mouse', 'click event']) {
                await open(page, home);
                await threePresses(page, how, how);
            }
            const browser = await firefox.launch();
            try {
                const p = await (await browser.newContext({viewport: {width: 1280, height: 900}})).newPage();
                p.on('pageerror', (e) => errors.push(`firefox: ${e.message}`));
                await open(p, home);
                await byTab(p, 'Firefox ');
            } finally { await browser.close(); }
        }

        if (MODE === 'neighbour') {
            fact('load', [await open(page, home), await after(page)]);
            // Tab from the first slide's button into the next slides' buttons: the focus moves the carousel
            await page.locator('.highlights .swiper-slide-button').first().focus();
            for (const n of [2, 3]) {
                await page.keyboard.press('Tab');
                fact(`Tab to slide ${n}'s button`, await after(page));
            }
            // an arrow at the end, by a bare click event: a disabled button does nothing
            await PRESS['click event'](arrows(page).next);
            fact('next at the end', await after(page));
            // a drag
            await open(page, home);
            const box = await page.locator('.highlights .swiper').boundingBox();
            const y = box.y + 20;
            await page.mouse.move(box.x + box.width * 0.7, y);
            await page.mouse.down();
            await page.mouse.move(box.x + box.width * 0.1, y, {steps: 8});
            await page.mouse.up();
            fact('drag', await after(page));
            // the look after a press
            await open(page, home);
            await PRESS.mouse(arrows(page).next);
            await page.mouse.move(5, 5);
            await L.sleep(700);
            const png = await page.locator('.highlights').screenshot();
            fact('picture after a press', crypto.createHash('sha1').update(png).digest('hex'));
            await shot(page, 'nb-after-press');
            // French
            await open(page, app.url(`/index.php/${app.contextPath}/fr_CA`));
            await PRESS.Enter(arrows(page).next);
            fact('French: next', await after(page));
            // a phone's window
            await page.setViewportSize({width: 375, height: 800});
            await open(page, home);
            await PRESS.mouse(arrows(page).next);
            fact('375 px: next', await after(page));
            fact('375 px: page width', await page.evaluate(() => document.documentElement.scrollWidth));
            // no carousel
            const r = await page.goto(app.url(`/index.php/${app.contextPath}/en/about`));
            await idle(page);
            fact('About page', {status: r.status(), carousel: await page.locator('.swiper').count()});
        }

        if (MODE === 'eidos') {
            if (!fs.existsSync(path.join(app.root, 'plugins/themes/eidos'))) { fact('eidos', 'not shipped'); return; }
            await signIn(page, 'rvaca');
            fact('Eidos chosen', await L.useEidos(page, app));
            await signOut(page);
            await page.goto(home);
            await idle(page);
            const blocks = await page.evaluate(() => [...document.querySelectorAll('.swiper')].map((s) => s.closest('[class*="homepage-block-"]').className));
            fact('carousels', blocks);
            if ((await page.locator('.homepage-block-recent-issues li.swiper-slide').count()) < 5) {
                await signIn(page, 'rvaca');
                await L.addIssues(page, app);
                await signOut(page);
                await page.goto(home);
                await idle(page);
            }
            for (const name of ['highlights', 'recent-issues']) {
                if (name === 'recent-issues') await page.setViewportSize({width: 768, height: 900});
                const scope = `.homepage-block-${name}`;
                if (!(await page.locator(`${scope} .swiper`).count())) { fact(name, 'not on the home page'); continue; }
                await open(page, home, scope);
                fact(`${name}: at load`, await L.read(page, scope));
                const {next, prev} = arrows(page, scope);
                for (const [n, b] of [...(name === 'highlights' ? [1, 2] : [1, 2, 3, 4, 5]).map((i) => [`next ${i}`, next]), ['previous', prev]]) {
                    if (!(await b.isVisible()) || (await b.isDisabled())) { fact(`${name}: ${n}`, 'arrow hidden or disabled'); continue; }
                    await PRESS.Enter(b);
                    fact(`${name}: ${n}`, await after(page, scope));
                }
                await page.locator(scope).screenshot({path: outFile(`eidos-${name}.png`)}).catch((e) => fact(`${name}: picture`, e.message.slice(0, 200)));
            }
        }
    } catch (e) {
        fact('ERROR', String(e.stack || e).slice(0, 1500));
        await shot(page, 'ERROR').catch(() => {});
        throw e;
    } finally {
        fact('script errors', errors);
        record(`facts-${MODE}`, facts);
        await close();
    }
});
