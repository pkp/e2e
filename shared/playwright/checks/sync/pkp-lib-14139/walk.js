// PR review of pkp/pkp-lib#12694 (pkp/pkp-lib#14139, pkp/ojs#6340, pkp/omp#2702, pkp/ops#1634):
// the public header's menu button in a narrow window. Signed out, on PKP's test dataset, in English
// and French: its name and state for assistive technology, touch, keyboard, Escape from the button
// and from inside the menu, a resize while the menu is open, and the site's own pages.
//
// Reset first:  npm run fleet-prep -- --feature sync-a11y --dataset 7 --reset
// Run:          PROBE_FEATURE=sync-a11y PROBE_AGENT=menu PROBE_RUN=<base|head> node bin/probe.js all shared/playwright/checks/sync/pkp-lib-14139/walk.js
const {forEachApp, launch, record, shot, idle} = require('../../../probe');

const NARROW = {width: 375, height: 800};
const WIDE = {width: 1280, height: 900};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const state = (page) => page.evaluate(() => {
    const b = document.querySelector('.pkp_site_nav_toggle');
    const m = document.querySelector('.pkp_site_nav_menu');
    const a = document.activeElement;
    const controls = b.getAttribute('aria-controls');
    return {
        name: b.textContent.trim(), expanded: b.getAttribute('aria-expanded'), controls,
        controlsMenu: !!controls && document.getElementById(controls) === m,
        ids: controls ? document.querySelectorAll(`[id="${controls}"]`).length : 0,
        buttonShown: getComputedStyle(b).display !== 'none', cross: b.classList.contains('pkp_site_nav_toggle--transform'),
        menuShown: getComputedStyle(m).display !== 'none',
        focus: a === document.body ? 'body' : `${a.tagName.toLowerCase()} "${a.textContent.replace(/\s+/g, ' ').trim().slice(0, 30)}"`,
        overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    };
});

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    const facts = {};
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const fact = async (k) => {
        facts[k] = await state(page);
        const s = facts[k];
        console.log(`${app.name} ${k}: "${s.name}" expanded=${s.expanded} menu=${s.menuShown} cross=${s.cross} controls=${s.controlsMenu}/${s.ids} button=${s.buttonShown} focus=${s.focus} overflowX=${s.overflowX}`);
    };
    const toggle = page.locator('.pkp_site_nav_toggle');
    const open = async (p, size = NARROW) => {
        await page.setViewportSize(size);
        await page.goto(app.url(p));
        await idle(page);
    };
    try {
        for (const locale of ['en', 'fr_CA']) {
            await open(`/index.php/${app.contextPath}/${locale}`);
            await fact(`${locale} load`);
            facts[`${locale} aria`] = await toggle.ariaSnapshot();
            await toggle.click(); await sleep(200);
            await fact(`${locale} click`);
            facts[`${locale} aria open`] = await toggle.ariaSnapshot();
            console.log(`${app.name} ${locale} aria: ${facts[`${locale} aria`]} -> ${facts[`${locale} aria open`]}`);
            await shot(page, `${locale}-open-${process.env.PROBE_RUN}`).catch(() => {});
            await toggle.click(); await sleep(200);
            await fact(`${locale} click again`);
        }
        await open(`/index.php/${app.contextPath}/en`);
        await toggle.focus();
        await page.keyboard.press('Enter'); await sleep(200);
        await fact('Enter');
        await page.keyboard.press('Escape'); await sleep(200);
        await fact('Escape on the button');
        if (!facts['Escape on the button'].menuShown) await page.keyboard.press('Space');
        await sleep(200);
        await fact('Space');
        // Tab until the focus is inside the menu.
        for (let i = 0; i < 6; i++) {
            await page.keyboard.press('Tab');
            if (await page.evaluate(() => !!document.activeElement.closest('.pkp_site_nav_menu'))) break;
        }
        await fact('Tab into the menu');
        await page.keyboard.press('Escape'); await sleep(200);
        await fact('Escape in the menu');
        // Open, widen, Escape in the wide menu, narrow again.
        if (!facts['Escape in the menu'].menuShown) await toggle.click();
        await page.setViewportSize(WIDE); await sleep(500);
        await fact('open, then wide');
        await page.locator('.pkp_navigation_primary a, .pkp_navigation_primary button').first().focus();
        await page.keyboard.press('Escape'); await sleep(200);
        await fact('wide, Escape');
        await page.setViewportSize(NARROW); await sleep(500);
        await fact('narrow again');
        // The site's own page and the login page carry the same header.
        await open('/index.php/index/en');
        await fact('site load');
        await toggle.click(); await sleep(200);
        await fact('site click');
        await open(`/index.php/${app.contextPath}/en/login`);
        await toggle.click(); await sleep(200);
        await fact('login click');
        facts.errors = errors;
        console.log(`${app.name} page errors: ${JSON.stringify(errors)}`);
    } finally {
        record(`facts-${process.env.PROBE_RUN || 'run'}`, facts);
        await close();
    }
});
