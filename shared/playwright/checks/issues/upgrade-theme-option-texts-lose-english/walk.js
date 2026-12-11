// Issue report pkp-lib-12129 (docs/issues/pkp-lib-12129-upgrade-theme-option-texts-lose-english.md):
// after an upgrade from 3.3, a multilingual theme option's English text is kept under the old
// locale key en_US, so the theme's settings form shows the English box empty, and the next "Save"
// writes the empty English box over it.
// The Steps, per app:
//   precondition: the stable-3_3_0 default dataset's dump, files and config loaded (lib.js load33; no 3.3
//     code runs), with the
//     row 3.3 writes when a manager saves a multilingual theme option "tagline" in English and French
//     (lib.js insertOption; no theme bundled with 3.3 offers such an option). OJS: the row of the theme
//     main bundles with a multilingual "Tagline", Eidos (`eidostheme`); OMP, OPS: no theme on main or
//     3.5 has one, so the row is the origin issue's own case, the default theme's (`defaultthemeplugin`),
//     and is read in the database only.
//   1. php tools/upgrade.php upgrade (the install's config kept).
//   2-6 (OJS on main): sign in as dbarnes; Settings > Website > "Plugins": Eidos ticked when it is not;
//     "Appearance" > "Theme": choose "Eidos", read the "Tagline" English box and the "languages completed"
//     line, press the form's "French" toggle, read the French box; "Save"; reload, read them again the
//     same way; the row read after each.
// LT_MODE=nb is the neighbour check, which runs alone: the 3.3 dataset with two rows a key rename must
// leave alone (lt11dneighbourplugin: an object keyed by en_US and a non-locale key; a value keyed fr_CA
// and es), upgraded, and every plugin_settings row read with a digest. The fix in and out must read the same.
//
// Before each run reset the fleet (it writes the fleet's config; the script reloads the 3.3 dump
// itself), then run under the slot's lock on the app checkouts:
//   PKP_E2E_DATASET_BRANCH=stable-3_3_0 npm run fleet-prep -- --feature issues-lt11d --dataset 2 --reset
//   bin/app-lock.sh shared ojs,omp,ops -- env PROBE_FEATURE=issues-lt11d PROBE_AGENT=lt11d \
//     node bin/probe.js all shared/playwright/checks/issues/upgrade-theme-option-texts-lose-english/walk.js
// On 3.5: PKP_E2E_LINE=stable-3_5_0 in front of both, feature issues-lt11d-3_5, PROBE_RUN=r35.
// The fix trial: PROBE_RUN=fix (walk), nb-in and nb-out (LT_MODE=nb), harness.md "Trying a fix".
// Records: walk[-<run>]-<app> or nb[-<run>]-<app>, the upgrade logs beside them.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, idle, screen, record, outFile, serverLog} = require('../../../probe');
const L = require('./lib');

const MODE = process.env.LT_MODE === 'nb' ? 'nb' : 'walk';
const SETTING = 'tagline';
const VALUES = {en_US: 'lt11d English tagline', fr_CA: 'lt11d slogan français'};
const NB_PLUGIN = 'lt11dneighbourplugin';
const NEIGHBOURS = {mixed: {en_US: 'lt11d kept', label: 'lt11d not a locale'}, current: {fr_CA: 'lt11d déjà', es: 'lt11d ya'}};
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (t, n = 300) => (t == null ? t : String(t).replace(/\s+/g, ' ').trim().slice(0, n));
const log = (...a) => console.log('[lt11d]', new Date().toISOString().slice(11, 19), ...a);

/** Settings > Website > "Appearance" > "Theme", "Eidos" chosen; the select and the "Tagline" boxes. */
async function openTheme(page, app, choose) {
    const o = {};
    const r = await page.goto(app.url(`/index.php/${app.contextPath}/management/settings/website`)).catch(() => null);
    o.status = r && r.status();
    await idle(page).catch(() => {});
    await page.locator('#appearance-button').first().click().catch(() => {});
    await idle(page).catch(() => {});
    await page.locator('#theme-button').first().click().catch(() => {});
    await idle(page).catch(() => {});
    await sleep(500);
    const panel = page.locator('[role="tabpanel"]#theme').first();
    const sel = panel.locator('select').first();
    o.options = await sel.evaluate((s) => [...s.options].map((x) => `${x.value}=${x.text.trim()}`)).catch((e) => flat(e.message));
    o.before = await sel.evaluate((s) => s.value).catch(() => null);
    if (choose) {
        o.choose = await sel.selectOption({label: choose}).then(() => 'ok').catch((e) => `select failed: ${flat(e.message, 150)}`);
        await idle(page).catch(() => {});
        await sleep(500);
    }
    o.boxes = await boxes(panel);
    o.counter = await panel.locator(`[id*="-${SETTING}-"]`).first().locator('xpath=ancestor::*[contains(@class,"pkpFormField")][1]')
        .innerText().then((t) => (t.match(/\d+\/\d+ languages completed/) || [null])[0]).catch(() => null);
    // The form's language toggle: "French" shows the French boxes beside the English ones.
    const toggle = panel.getByRole('button', {name: 'French', exact: true}).first();
    o.frenchToggle = await toggle.click({timeout: 10_000}).then(() => 'clicked').catch((e) => `not clicked: ${flat(e.message, 120)}`);
    await sleep(400);
    o.boxesWithFrench = await boxes(panel);
    return {o, panel};
}

/** The "Tagline" field: its label and each language box's value, as on screen. */
async function boxes(panel) {
    return panel.locator(`input[id*="-${SETTING}-control-"]`).evaluateAll((els) =>
        els.map((e) => ({id: e.id, visible: !!(e.offsetWidth || e.offsetHeight), value: e.value})),
    ).catch((e) => String(e.message).slice(0, 200));
}

forEachApp(async (app) => {
    const R = `${MODE}`;
    const fact = (k, v) => {
        record(R, {[k]: v}, {merge: true});
        log(app.name, app.line || 'main', k, JSON.stringify(v).slice(0, 600));
    };
    const f = L.fleet33(app.name, app.dataset);
    // Eidos (OJS main only) is the bundled theme with a multilingual "Tagline"; elsewhere the origin issue's own case.
    const plugin = fs.existsSync(path.join(app.root, 'plugins/themes/eidos')) ? 'eidostheme' : 'defaultthemeplugin';
    fact('mode', {mode: MODE, plugin, setting: SETTING, line: app.line || 'main', db: f.db});

    // The 3.3 install.
    fact('load33', {version: L.load33(f)});
    if (MODE === 'walk') {
        fact('pre.stored', L.insertOption(f, plugin, SETTING, VALUES));
        fact('pre.row', L.readOption(f, plugin, SETTING));
    } else {
        // Neighbours a key rename must leave alone: an object whose keys are not all locales, and a
        // multilingual value keyed by locales the install has (no old locale in it).
        for (const [s, v] of Object.entries(NEIGHBOURS)) L.insertOption(f, NB_PLUGIN, s, v);
    }

    // Step 1: the upgrade.
    const up = L.upgrade(f, {logFile: outFile(`upgrade-${MODE}`).replace(/\.json$/, '') + '.log'});
    fact('s1.upgrade', up);
    if (up.exit !== 0) return;

    if (MODE === 'nb') {
        for (const s of Object.keys(NEIGHBOURS)) fact(`nb.${s}`, L.readOption(f, NB_PLUGIN, s));
        fact('nb.digest', L.pluginSettingsDigest(f));
        return;
    }
    fact('s1.row', L.readOption(f, plugin, SETTING));
    if (plugin !== 'eidostheme') return; // OMP, OPS, OJS 3.5: no theme with a multilingual option to show it

    // Steps 2-6 (OJS main): the theme form.
    fact('s1.eidos', L.pluginState(f, 'eidostheme', 'eidos'));
    const slog = serverLog(app);
    const from = slog.mark();
    const {page} = await launch(app);
    page.on('dialog', (d) => d.accept().catch(() => {}));
    try {
        await signIn(page, 'dbarnes', {contextPath: app.contextPath});
        let {o} = await openTheme(page, app, null);
        fact('s3.themeSelect', o);
        if (!String(o.options).includes('eidos=')) {
            // Settings > Website > "Plugins": tick "Eidos".
            const {WebsitePluginsPage} = require('../../../pages/PluginsPages.js');
            const w = new WebsitePluginsPage(page, app.contextPath);
            await w.goto();
            const t = {};
            try {
                t.status = (await w.list.tick('eidostheme')).status();
            } catch (e) {
                t.error = flat(e.message);
            }
            fact('s2.tickEidos', t);
        }
        // Step 4-5: "Appearance" > "Theme", choose "Eidos", read "Tagline".
        let r = await openTheme(page, app, 'Eidos');
        fact('s5.boxes', r.o);
        await r.panel.locator(`[id*="-${SETTING}-"]`).first().scrollIntoViewIfNeeded().catch(() => {});
        fact('s5.screen', await screen(page));
        // Step 6: "Save" with nothing changed.
        const save = {};
        const onResp = (x) => {
            if (/\/theme(\?|$)/.test(x.url()) && x.request().method() !== 'GET') save.request = `${x.request().headers()['x-http-method-override'] || x.request().method()} ${x.url().replace(/^https?:\/\/[^/]+/, '')} ${x.status()}`;
        };
        page.on('response', onResp);
        await r.panel.getByRole('button', {name: 'Save', exact: true}).first().click().catch((e) => (save.error = flat(e.message)));
        save.saved = await page.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: T}).then(() => true).catch(() => false);
        await idle(page).catch(() => {});
        await sleep(800);
        page.off('response', onResp);
        fact('s6.save', save);
        fact('s6.row', L.readOption(f, plugin, SETTING));
        // Reload, choose "Eidos" (selected now), read again.
        r = await openTheme(page, app, null);
        fact('s6.reload', r.o);
        fact('s6.screen', await screen(page));
    } finally {
        fact('serverLog', slog.since(from));
    }
});
