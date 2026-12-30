// Issue report docs/issues/pkp-lib-12694-menu-button-state-not-announced.md (pkp/pkp-lib#12694): in a
// narrow window the public header's menu button never tells assistive technology whether the menus are
// open. Takes the report's Steps on PKP's default test dataset (a dataset fleet, harness.md "Dataset
// fleets"), context `publicknowledge`, signed out. The kit builds nothing and the walk changes nothing.
//
//   steps (default), in Chromium as an Android phone and WebKit as an iPhone (by touch), and Firefox
//   in a 375 px window (by mouse):
//     (an engine that does not start on the machine is skipped and noted)
//     1. /index.php/publicknowledge/en: the menus are folded behind the button
//     2. the button's name and state (Playwright's aria snapshot, its attributes, and in Chromium the
//        accessibility tree's own properties)
//     3-5. tap it, read it, tap it again, read it; whether the menus show, where the focus is, the
//        page's live regions and every change of the button's or the menus' aria attributes
//     then: the button's bare click event (no touch), and a tap on "About" in the open menu
//     control: in a 1280 px window, "About" in the same header reports its list open and closed
//       (a button on main, a link on 3.5)
//   neighbour (MODE=nb, alone, fix in and out, Chromium): what a fix must leave as it is: the button
//     hidden and the menus shown in a wide window, "About" there by Enter and Escape, the button by
//     Enter and Space, Escape on the button and in the menus, the Tab stops with the menus open, a
//     window widened and narrowed again with the menus open, French, the journal's login page and the site's
//
// Reset first:  npm run fleet-prep -- --feature issues-lt30b --dataset 2 --reset
// Run (main):   PROBE_FEATURE=issues-lt30b PROBE_AGENT=lt30b node bin/probe.js all shared/playwright/checks/issues/menu-button-state-not-announced/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-lt30b-3_5 --dataset 2 --reset
//               PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-lt30b-3_5 PROBE_AGENT=lt30b node bin/probe.js all shared/playwright/checks/issues/menu-button-state-not-announced/walk.js
// The fix: fix-<app>.diff, pkp/pkp-lib#14139 with pkp/ojs#6340, pkp/omp#2702 and pkp/ops#1634 as they stood on 2026-12-30.
// Facts: .reports/<feature>/lt30b/facts-<steps|nb>[-<run>]-<app>.json
const {chromium, firefox, webkit, devices} = require('@playwright/test');
const {forEachApp, launch, screen, shot, record, idle} = require('../../../probe');

const MODE = process.env.MODE || 'steps';
const BUTTON = 'button.pkp_site_nav_toggle';
const MENU = '.pkp_site_nav_menu';
const NARROW = {width: 375, height: 800};
const WIDE = {width: 1280, height: 900};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** The button and the menus as the page stands. */
async function state(page) {
    const s = await page.evaluate(([b, m]) => {
        const button = document.querySelector(b);
        const menu = document.querySelector(m);
        const el = document.activeElement;
        const controls = button.getAttribute('aria-controls');
        return {
            buttonShown: button.getBoundingClientRect().width > 0 && getComputedStyle(button).display !== 'none',
            text: button.textContent.trim(),
            expanded: button.getAttribute('aria-expanded'),
            controls,
            controlsTheMenu: controls ? document.getElementById(controls) === menu : null,
            menuShown: getComputedStyle(menu).display !== 'none',
            cross: button.classList.contains('pkp_site_nav_toggle--transform'),
            focus: !el || el === document.body ? 'body' : el === button ? 'the button'
                : `${el.tagName.toLowerCase()} "${el.textContent.replace(/\s+/g, ' ').trim().slice(0, 40)}"${menu.contains(el) ? ' in the menus' : ''}`,
            liveRegions: [...document.querySelectorAll('[aria-live], [role=status], [role=alert]')]
                .map((e) => `${e.tagName.toLowerCase()}.${e.className} "${e.textContent.trim().slice(0, 40)}"`),
        };
    }, [BUTTON, MENU]);
    s.aria = s.buttonShown ? await page.locator(BUTTON).ariaSnapshot() : null;
    return s;
}

/** The button's name and properties in Chromium's own accessibility tree. */
async function axButton(page) {
    const cdp = await page.context().newCDPSession(page);
    try {
        const {root} = await cdp.send('DOM.getDocument', {depth: 0});
        const {nodeId} = await cdp.send('DOM.querySelector', {nodeId: root.nodeId, selector: BUTTON});
        const {nodes} = await cdp.send('Accessibility.getPartialAXTree', {nodeId, fetchRelatives: false});
        return {
            role: nodes[0].role && nodes[0].role.value,
            name: nodes[0].name && nodes[0].name.value,
            properties: Object.fromEntries((nodes[0].properties || []).map((p) => [p.name, p.value.value])),
        };
    } finally {
        await cdp.detach().catch(() => {});
    }
}

const ENGINES = [
    {name: 'chromium-android', type: chromium, options: devices['Pixel 5'], touch: true},
    {name: 'webkit-iphone', type: webkit, options: devices['iPhone 13'], touch: true},
    {name: 'firefox-narrow', type: firefox, options: {viewport: NARROW}, touch: false},
];

async function steps(app, fact) {
    const home = app.url(`/index.php/${app.contextPath}/en`);
    for (const {name, type, options, touch} of ENGINES) {
        let browser;
        try {
            browser = await type.launch();
        } catch (e) {
            fact(`${name} not started`, String(e).slice(0, 300));
            continue;
        }
        try {
            const page = await (await browser.newContext(options)).newPage();
            const errors = [];
            page.on('pageerror', (e) => errors.push(e.message));
            const button = page.locator(BUTTON);
            const press = async (locator) => {
                await (touch ? locator.tap() : locator.click());
                await sleep(300);
            };
            // 1, 2
            const r = await page.goto(home);
            await page.waitForLoadState('load');
            fact(`${name} 2 at load`, {status: r.status(), viewport: page.viewportSize(), ...(await state(page))});
            if (type === chromium) {
                fact(`${name} 2 accessibility tree`, await axButton(page));
                record('2-narrow', await screen(page));
            }
            await page.evaluate(([b, m]) => {
                window.ariaLog = [];
                new MutationObserver((list) => list.forEach((x) => window.ariaLog.push(`${x.target.tagName.toLowerCase()} ${x.attributeName}=${x.target.getAttribute(x.attributeName)}`)))
                    .observe(document.querySelector('header'), {attributes: true, subtree: true, attributeFilter: ['aria-expanded', 'aria-hidden', 'aria-label', 'aria-pressed', 'role']});
            }, [BUTTON, MENU]);
            // 3, 4
            await press(button);
            fact(`${name} 4 after one press`, await state(page));
            if (type === chromium) {
                fact(`${name} 4 accessibility tree`, await axButton(page));
                fact(`${name} 4 header`, await page.locator('header').first().ariaSnapshot());
                await shot(page, '4-open').catch(() => {});
            }
            // 5
            await press(button);
            fact(`${name} 5 after two presses`, await state(page));
            fact(`${name} aria changes in the header`, await page.evaluate(() => window.ariaLog));
            // The issue's claims: an activation without touch events, and "About" in the open menu
            await button.evaluate((b) => b.click());
            await sleep(300);
            fact(`${name} bare click event`, await state(page));
            const about = page.locator(`${MENU} a`).filter({hasText: /^\s*About\s*$/}).first();
            fact(`${name} About`, {count: await about.count(), href: await about.getAttribute('href').catch(() => null)});
            await Promise.all([page.waitForURL(/\/about/, {timeout: 15000}).catch(() => {}), press(about).catch((e) => fact(`${name} About error`, String(e).slice(0, 300)))]);
            fact(`${name} after About`, {url: page.url(), title: await page.title()});
            fact(`${name} page errors`, errors);
        } finally {
            await browser.close();
        }
    }
    // Control: the same header in a wide window
    const {page, close} = await launch(app);
    try {
        await page.goto(home);
        await idle(page);
        const about = page.locator('#navigationPrimary [data-toggle="dropdown"]').first();
        const before = await about.ariaSnapshot().catch((e) => String(e).slice(0, 200));
        await about.focus();
        await page.keyboard.press('Enter');
        await sleep(300);
        fact('control wide "About"', {before, after: await about.ariaSnapshot().catch((e) => String(e).slice(0, 200))});
    } finally {
        await close();
    }
}

async function neighbour(app, fact) {
    const {page, close} = await launch(app);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const button = page.locator(BUTTON);
    const open = async (path, size) => {
        await page.setViewportSize(size);
        await page.goto(app.url(path));
        await idle(page);
    };
    const key = async (k) => {
        await page.keyboard.press(k);
        await sleep(300);
    };
    const home = (locale) => `/index.php/${app.contextPath}/${locale}`;
    try {
        await open(home('en'), WIDE);
        fact('wide, load', await state(page));
        const about = page.locator('#navigationPrimary [data-toggle="dropdown"]').first();
        const list = async () => ({button: await about.ariaSnapshot().catch(() => null), focus: (await state(page)).focus,
            listShown: await about.evaluate((b) => b.parentElement.querySelector('ul').classList.contains('show')).catch(() => null)});
        await about.focus();
        await key('Enter');
        fact('wide, "About" by Enter', await list());
        await key('Escape');
        fact('wide, then Escape', await list());

        await open(home('en'), NARROW);
        await button.focus();
        await key('Enter');
        fact('narrow, Enter', await state(page));
        await key('Space');
        fact('narrow, Space', await state(page));
        await key('Escape');
        fact('narrow, Escape on the closed menus', await state(page));
        await key('Enter');
        const stops = [];
        for (let i = 0; i < 6; i++) {
            await page.keyboard.press('Tab');
            stops.push((await state(page)).focus);
        }
        fact('narrow, Tab stops with the menus open', stops);
        await key('Escape');
        fact('narrow, Escape in the menus', await state(page));
        if (!(await state(page)).menuShown) await button.click();
        await page.setViewportSize(WIDE);
        await sleep(500);
        fact('open, then widened', await state(page));
        await page.setViewportSize(NARROW);
        await sleep(500);
        fact('narrowed again', await state(page));

        for (const [name, path] of [['French', home('fr_CA')], ['login page', `${home('en')}/login`], ['site page', '/index.php/index/en/login']]) {
            await open(path, NARROW);
            const load = await state(page);
            await button.click();
            await sleep(300);
            fact(`narrow, ${name}`, {url: page.url(), load, pressed: await state(page)});
        }
        fact('page errors', errors);
    } finally {
        await close();
    }
}

forEachApp(async (app) => {
    if (!app.dataset) throw new Error('walk.js runs on a dataset fleet');
    const facts = {app: app.name, line: app.line || 'main', mode: MODE};
    const fact = (k, v) => {
        facts[k] = v;
        console.log(`[fact] ${app.name} ${k}: ${JSON.stringify(v).slice(0, 1500)}`);
    };
    try {
        await (MODE === 'nb' ? neighbour : steps)(app, fact);
    } finally {
        record(`facts-${MODE}`, facts);
    }
});
