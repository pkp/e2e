// Issue report docs/issues/pkp-lib-12679-citation-format-choice-drops-focus.md
// (pkp/pkp-lib#12679): the report's Steps to reproduce, walked through the
// screens on PKP's default test dataset (a dataset fleet, harness.md "Dataset
// fleets"), context `publicknowledge`. The kit builds nothing.
//
//   precondition: `rvaca` ticks "Citation Style Language" (Settings › Website
//      › "Plugins"), then signs out
//   steps (default): the published item's page (OJS article 17, OMP book 5, OPS
//      preprint 2), everything by keyboard: Tab to "More Citation Formats",
//      Enter, Tab to "Chicago", Enter; where the focus is, the citation, where
//      the next Tab goes. Then the same with the RIS download, and "Chicago"
//      by mouse. Then "Chicago" by keyboard in Firefox (the Steps ran in Chromium).
//   neighbour (MODE=nb, alone): what the fix must leave as it is: the button's
//      accessible name and description at load and after a choice, opening and
//      closing with the button, moving through the open list without choosing,
//      the Tab stops after the closed list, the button's look with focus.
//
//   the key (MODE=key, alone; for the fix, which moves the focus while Enter is
//      still being handled): "Chicago" by keyboard in Chromium and in Firefox,
//      Enter tapped and Enter held for 150 ms, with every change of the
//      button's aria-expanded and every key or click the button gets logged,
//      then Tab or Shift+Tab.
//
// Reset first:  npm run fleet-prep -- --feature issues-lt25e --dataset 5 --reset
// Run (main):   PROBE_FEATURE=issues-lt25e PROBE_AGENT=lt25e node bin/probe.js all shared/playwright/checks/issues/citation-format-choice-drops-focus/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-lt25e-3_5 --dataset 5 --reset
//               PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-lt25e-3_5 PROBE_AGENT=lt25e node bin/probe.js all shared/playwright/checks/issues/citation-format-choice-drops-focus/walk.js
// The fix: fix.diff; fix-pr172.diff is pkp/citationStyleLanguage#172 as it stood on 2026-12-25 (6846fc3).
// Facts: .reports/<feature>/lt25e/facts-<steps|nb|key>[-<run>]-<app>.json
const {chromium, firefox} = require('@playwright/test');
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle} = require('../../../probe');
const {CitationStyleSettings} = require('../../../pages/ArticleLandingPages');
const {captureDownload} = require('../../../pages/SubmissionFilesPages.js');

const T = 20_000;
const MODE = process.env.MODE || 'steps';
const RIS = 'Endnote/Zotero/Mendeley (RIS)';
const BUTTON = 'button[aria-controls="cslCitationFormats"]';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim());

const ITEM = {ojs: 'article/view/17', omp: 'catalog/book/5', ops: 'preprint/view/2'};

/** The element that has the focus, and where it stands against the citation button. */
const focusOf = (page) => page.evaluate((sel) => {
    const el = document.activeElement;
    if (!el || el === document.body) return {on: 'body'};
    const button = document.querySelector(sel);
    const list = document.querySelector('#cslCitationFormats');
    const at = button.compareDocumentPosition(el);
    return {
        on: `${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim().slice(0, 60)}"`,
        href: el.getAttribute('href'),
        place: el === button ? 'the button' : list.contains(el) ? 'in the list'
            : at & Node.DOCUMENT_POSITION_PRECEDING ? 'before the button' : 'after the list',
    };
}, BUTTON);

/** The button's name and description in Chromium's accessibility tree. */
async function axButton(page) {
    const cdp = await page.context().newCDPSession(page);
    try {
        const {root} = await cdp.send('DOM.getDocument', {depth: 0});
        const {nodeId} = await cdp.send('DOM.querySelector', {nodeId: root.nodeId, selector: BUTTON});
        const {nodes} = await cdp.send('Accessibility.getPartialAXTree', {nodeId, fetchRelatives: false});
        return {name: flat(nodes[0].name && nodes[0].name.value), description: flat(nodes[0].description && nodes[0].description.value) || null};
    } finally {
        await cdp.detach().catch(() => {});
    }
}

async function state(page, {ax = true} = {}) {
    const list = page.locator('#cslCitationFormats');
    return {
        focus: await focusOf(page),
        scrollY: await page.evaluate(() => Math.round(window.scrollY)),
        ariaExpanded: await page.locator(BUTTON).getAttribute('aria-expanded'),
        listVisible: await list.isVisible(),
        ...(ax ? {button: await axButton(page)} : {}),
        marked: (await list.locator('a[aria-current]').allTextContents()).map(flat),
        citation: flat(await page.locator('#citationOutput').innerText()).slice(0, 140),
    };
}

async function open(page, app) {
    await page.goto(app.url(`/index.php/${app.contextPath}/${ITEM[app.name]}`));
    await page.locator('#citationOutput').waitFor({state: 'visible', timeout: T});
    await page.waitForLoadState('load');
}

/** Press Tab until `there(focus)` holds; the number of presses, or null. */
async function tabTo(page, there, max = 90) {
    for (let i = 1; i <= max; i++) {
        await page.keyboard.press('Tab');
        if (there(await focusOf(page))) return i;
    }
    return null;
}
const onButton = (f) => f.place === 'the button';
const onEntry = (name) => (f) => f.place === 'in the list' && f.on === `a "${name}"`;

const formatAnswer = (page) => page.waitForResponse((r) => /citationstylelanguage\/get\/chicago/.test(r.url()), {timeout: T});

/** Steps 2-4 by keyboard. */
async function chooseByKeyboard(page, opts) {
    const out = {before: await state(page, opts)};
    out.tabsToButton = await tabTo(page, onButton);
    await page.keyboard.press('Enter');
    await sleep(300);
    out.opened = await state(page, opts);
    out.tabsToChicago = await tabTo(page, onEntry('Chicago'), 20);
    const answered = formatAnswer(page);
    await page.keyboard.press('Enter');
    out.atOnce = await focusOf(page);
    out.status = (await answered).status();
    await sleep(900);
    out.chosen = await state(page, opts);
    return out;
}

async function steps(page, app, facts) {
    await open(page, app);
    facts.keyboard = await chooseByKeyboard(page);
    record('chosen-screen', await screen(page));
    await shot(page, 'chosen').catch(() => {});
    await page.keyboard.press('Tab');
    facts.keyboard.nextTab = await focusOf(page);

    // The same, then Shift+Tab: the way back to the button.
    await open(page, app);
    const again = await chooseByKeyboard(page);
    await page.keyboard.press('Shift+Tab');
    facts.keyboard.shiftTab = {from: again.chosen.focus, to: await focusOf(page)};
    // Reopened: is the chosen format marked?
    await page.locator(BUTTON).focus();
    await page.keyboard.press('Enter');
    await sleep(300);
    facts.reopened = await state(page);

    // A download from the list.
    await open(page, app);
    facts.download = {tabsToButton: await tabTo(page, onButton)};
    await page.keyboard.press('Enter');
    await sleep(300);
    facts.download.tabsToRis = await tabTo(page, onEntry(RIS), 25);
    const {download} = await captureDownload(page, () => page.keyboard.press('Enter'));
    facts.download.file = download.suggestedFilename();
    await sleep(500);
    facts.download.after = await state(page);

    // By mouse.
    await open(page, app);
    await page.locator(BUTTON).click();
    const answered = formatAnswer(page);
    await page.locator('#cslCitationFormats a[data-load-citation]').filter({hasText: /^\s*Chicago\s*$/}).click();
    await answered;
    await sleep(900);
    facts.mouse = await state(page);

    // Firefox, by keyboard.
    const browser = await firefox.launch().catch((e) => ({failed: e.message.slice(0, 200)}));
    if (browser.failed) {
        facts.firefox = browser;
        return;
    }
    try {
        const other = await (await browser.newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}})).newPage();
        await open(other, app);
        facts.firefox = await chooseByKeyboard(other, {ax: false});
        await other.keyboard.press('Tab');
        facts.firefox.nextTab = await focusOf(other);
    } catch (e) {
        facts.firefox = {...facts.firefox, failed: e.message.slice(0, 300)};
    } finally {
        await browser.close();
    }
}

async function neighbour(page, app, facts) {
    const look = () => page.locator(BUTTON).evaluate((el) => {
        const s = getComputedStyle(el);
        return {outline: `${s.outlineStyle} ${s.outlineWidth}`, boxShadow: s.boxShadow, background: s.backgroundColor, border: s.borderTopWidth, color: s.color};
    });
    await open(page, app);
    facts.load = await state(page);
    facts.lookWithout = await look();
    await tabTo(page, onButton);
    await sleep(300);
    facts.lookWith = await look();
    facts.nextStops = [];
    for (let i = 0; i < 3; i++) {
        await page.keyboard.press('Tab');
        facts.nextStops.push((await focusOf(page)).on);
    }
    for (let i = 0; i < 3; i++) await page.keyboard.press('Shift+Tab');
    facts.backOnButton = await focusOf(page);
    await page.keyboard.press('Enter');
    await sleep(300);
    facts.opened = await state(page);
    await page.keyboard.press('Enter');
    await sleep(300);
    facts.closed = await state(page);
    await page.keyboard.press('Enter');
    await tabTo(page, onEntry('ACM'), 5);
    facts.movedNotChosen = await state(page);
    await open(page, app);
    facts.chosen = (await chooseByKeyboard(page)).chosen;
}

async function key(app, facts) {
    // Every value aria-expanded takes, and every key and click event the button gets.
    const watch = (page) => page.evaluate((sel) => {
        const button = document.querySelector(sel);
        window.__log = [];
        new MutationObserver(() => window.__log.push(`expanded=${button.getAttribute('aria-expanded')}`))
            .observe(button, {attributes: true, attributeFilter: ['aria-expanded']});
        for (const type of ['keydown', 'keypress', 'keyup', 'click']) {
            button.addEventListener(type, () => window.__log.push(`button ${type}`), true);
        }
    }, BUTTON);
    for (const [name, type] of Object.entries({chromium, firefox})) {
        const browser = await type.launch();
        try {
            const page = await (await browser.newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}})).newPage();
            for (const [press, delay, then] of [['tapped', 0, 'Tab'], ['held', 150, 'Shift+Tab']]) {
                await open(page, app);
                await tabTo(page, onButton);
                await page.keyboard.press('Enter');
                await sleep(300);
                await tabTo(page, onEntry('Chicago'), 20);
                await watch(page);
                const answered = formatAnswer(page);
                await page.keyboard.press('Enter', {delay});
                await answered;
                await sleep(900);
                const out = {...await state(page, {ax: false}), log: await page.evaluate(() => window.__log)};
                await page.keyboard.press(then);
                out[then] = await focusOf(page);
                facts[`${name} ${press}`] = out;
            }
        } finally {
            await browser.close();
        }
    }
}

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    const facts = {mode: MODE, line: app.line || 'main', dataset: app.dataset, item: ITEM[app.name], pageErrors: [], console: []};
    page.on('pageerror', (e) => facts.pageErrors.push(e.message || String(e)));
    page.on('console', (m) => /aria-hidden/i.test(m.text()) && facts.console.push(m.text().slice(0, 300)));
    try {
        await signIn(page, 'rvaca');
        const settings = new CitationStyleSettings(page, app.contextPath);
        await settings.openPlugins();
        facts.pluginWasOn = await settings.enabledBox().isChecked();
        if (!facts.pluginWasOn) await settings.setEnabled(true);
        await idle(page);
        await signOut(page);
        if (MODE === 'key') await key(app, facts);
        else await (MODE === 'nb' ? neighbour : steps)(page, app, facts);
    } finally {
        record(`facts-${MODE}`, facts);
        console.log(`${app.name} ${JSON.stringify(facts, null, 1)}`);
        await close();
    }
});
