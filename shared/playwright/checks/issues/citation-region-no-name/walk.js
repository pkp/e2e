// Issue report docs/issues/pkp-lib-13642-citation-region-no-name.md
// (pkp/pkp-lib#13642): the report's Steps to reproduce, walked through the
// screens on PKP's default test dataset (a dataset fleet, harness.md "Dataset
// fleets"), context `publicknowledge`. The kit builds nothing.
//
//   precondition: `rvaca` ticks "Citation Style Language" (Settings › Website
//      › "Plugins"), then signs out
//   steps (default): the published item's page (OJS article 17, OMP book 5, OPS
//      preprint 2): the citation box's role and name in Chromium's
//      accessibility tree, at load and after "Chicago" is chosen under "More
//      Citation Formats".
//   neighbour (MODE=nb, alone; the plugin is ticked if it is off): what the fix
//      must leave as it is: the heading's text, role, name and look, the
//      citation and its live-region attribute, the page's other landmarks,
//      ids used twice, the box's place and size; then the page in French.
//
// Reset first:  npm run fleet-prep -- --feature issues-lt30a --dataset 1 --reset
// Run (main):   PROBE_FEATURE=issues-lt30a PROBE_AGENT=lt30a node bin/probe.js all shared/playwright/checks/issues/citation-region-no-name/walk.js
// Run (3.5):    PKP_E2E_LINE=stable-3_5_0 npm run fleet-prep -- --feature issues-lt30a-3_5 --dataset 1 --reset
//               PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=r35 PROBE_FEATURE=issues-lt30a-3_5 PROBE_AGENT=lt30a node bin/probe.js all shared/playwright/checks/issues/citation-region-no-name/walk.js
// The fix: fix.diff (OJS, OMP: pkp/citationStyleLanguage#178) and fix-ops.diff
// (OPS: pkp/ops#1637), as the pull requests stood on 2026-12-30.
const {forEachApp, launch, signIn, signOut, screen, shot, record, idle} = require('../../../probe');
const {CitationStyleSettings} = require('../../../pages/ArticleLandingPages');

const T = 20_000;
const MODE = process.env.MODE || 'steps';
const OUT = '#citationOutput';
const HEADING = '.item.citation h2';
const ITEM = {ojs: 'article/view/17', omp: 'catalog/book/5', ops: 'preprint/view/2'};
const flat = (s) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim());

/** An element's role and name in Chromium's accessibility tree. */
async function ax(page, selector) {
    const cdp = await page.context().newCDPSession(page);
    try {
        const {root} = await cdp.send('DOM.getDocument', {depth: 0});
        const {nodeId} = await cdp.send('DOM.querySelector', {nodeId: root.nodeId, selector});
        const {nodes} = await cdp.send('Accessibility.getPartialAXTree', {nodeId, fetchRelatives: false});
        const n = nodes[0];
        return {ignored: n.ignored, role: n.role && n.role.value, name: flat(n.name && n.name.value) || ''};
    } finally {
        await cdp.detach().catch(() => {});
    }
}

/** Every landmark (region included) of the page in Chromium's accessibility tree. */
async function landmarks(page) {
    const cdp = await page.context().newCDPSession(page);
    try {
        const {nodes} = await cdp.send('Accessibility.getFullAXTree');
        return nodes
            .filter((n) => !n.ignored && n.role && /^(region|main|navigation|banner|contentinfo|complementary|search|form)$/.test(n.role.value))
            .map((n) => `${n.role.value} "${flat(n.name && n.name.value) || ''}"`);
    } finally {
        await cdp.detach().catch(() => {});
    }
}

const box = async (page) => ({
    ax: await ax(page, OUT),
    tag: await page.locator(OUT).evaluate((el) => el.cloneNode(false).outerHTML),
    citation: flat(await page.locator(OUT).innerText()).slice(0, 160),
});

async function open(page, app, locale) {
    await page.goto(app.url(`/index.php/${app.contextPath}/${locale ? `${locale}/` : ''}${ITEM[app.name]}`));
    await page.locator(OUT).waitFor({state: 'visible', timeout: T});
    await page.waitForLoadState('load');
    await idle(page);
}

async function choose(page, name) {
    await page.locator('button[aria-controls="cslCitationFormats"]').click();
    const answered = page.waitForResponse((r) => /citationstylelanguage\/get/i.test(r.url()), {timeout: T});
    await page.locator('#cslCitationFormats a[data-load-citation]').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).click();
    const status = (await answered).status();
    await new Promise((r) => setTimeout(r, 900));
    return status;
}

async function steps(page, app, facts) {
    await open(page, app);
    facts.heading = flat(await page.locator(HEADING).innerText());
    facts.load = await box(page);
    record('screen-load', await screen(page));
    await shot(page, 'load');
    facts.chicagoStatus = await choose(page, 'Chicago');
    facts.chosen = await box(page);
    record('screen-chicago', await screen(page));
}

async function neighbour(page, app, facts) {
    const read = async () => ({
        box: await box(page),
        headingAx: await ax(page, HEADING),
        layout: await page.evaluate(([h, o]) => [h, o].map((sel) => {
            const el = document.querySelector(sel);
            const r = el.getBoundingClientRect();
            const s = getComputedStyle(el);
            return {sel, x: r.x, y: Math.round(r.y + window.scrollY), w: r.width, h: r.height, font: s.font, color: s.color, margin: s.margin};
        }), [HEADING, OUT]),
        landmarks: await landmarks(page),
        idsTwice: await page.evaluate(() => {
            const ids = [...document.querySelectorAll('[id]')].map((e) => e.id);
            return [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))];
        }),
    });
    await open(page, app);
    facts.load = await read();
    facts.chicagoStatus = await choose(page, 'Chicago');
    facts.chosen = await read();
    await open(page, app, 'fr_CA');
    facts.french = await read();
}

forEachApp(async (app) => {
    const {page, close} = await launch(app);
    const facts = {mode: MODE, line: app.line || 'main', dataset: app.dataset, item: ITEM[app.name], pageErrors: []};
    page.on('pageerror', (e) => facts.pageErrors.push(e.message || String(e)));
    try {
        await signIn(page, 'rvaca');
        const settings = new CitationStyleSettings(page, app.contextPath);
        await settings.openPlugins();
        facts.pluginWasOn = await settings.enabledBox().isChecked();
        if (!facts.pluginWasOn) await settings.setEnabled(true);
        await idle(page);
        await signOut(page);
        await (MODE === 'nb' ? neighbour : steps)(page, app, facts);
    } finally {
        record(`facts-${MODE}`, facts);
        console.log(`${app.name} ${JSON.stringify(facts, null, 1)}`);
        await close();
    }
});
