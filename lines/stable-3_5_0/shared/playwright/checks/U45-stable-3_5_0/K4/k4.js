// U45 on stable-3_5_0, claim check chunk K4: the "Registration" tab, choosing and configuring an agency, Crossref's notice,
// the publish window, the plugins' own pages. Spec: lines/stable-3_5_0/docs/specs/U45-dois.md Fields (the "Registration" tab,
// the Crossref and DataCite blocks), Rules 34 to 42 and 44, Settings 7, 8, 10, 11, 13, register A5, A6, A19, A20, A21, OPS2,
// OPS3 (retired OJS3, OJS12, OJS17).
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U45-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=arrive \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> lines/stable-3_5_0/shared/playwright/checks/U45-stable-3_5_0/K4/k4.js
//   then PROBE_RUN=s2 the same. One PART per process (default: all, one after another); every part seeds scratch contexts of
//   its own (tag prefix u45k4), so parts and runs may go side by side (bin/par.sh); no file is read across parts.
//
//   arrive   the tab with no agency plugin: a seeded context, one made on "Create Journal", publicknowledge (read-only); its
//            "Save" and what the server logs (A21)
//   block    {OJS OPS} Crossref: the list, the block's fields in order, the ways out with an unsaved change, refusals and
//            limits, the valid save; {OPS} under "DOI Versioning" "Yes" and "No"; the tab as each role that may open Settings
//   refused  {OJS OPS} A5, A6: a refused block (Crossref; on a journal DataCite too), and what it leaves saved
//   notice   {OJS} Rules 36, 37: publisher and ISSNs in every combination, the notice, its links, the DOIs page's controls
//   config   {OJS OPS} Rule 36: no prefix, one depositor field, both; {OPS} "Preprints" unticked
//   off      {OJS OPS} Rule 34: one plugin on, both on, the chosen agency's plugin off and on again
//   switch   {OJS OPS} Rule 35: another agency picked over a saved one, in Chromium and Firefox; what "Save" sends
//   pick     {OJS OPS} Rule 35: an agency picked by mistake and left for another or for "None", typing with two blocks on screen
//   kinds    {OJS OPS} Rule 35, A19: the kinds ticked in several orders, then an agency; the ways back
//   wayout   {OJS OPS} A19: other ways back on screen: "Save" with nothing touched, "DOIs" off and on, a kind ticked and
//            unticked, the agency's plugin off
//   datacite {OJS} the DataCite block, its limits, "Testing", configured
//   window   {OJS OPS} Rules 38 to 40, 42: the publish window without publisher, ISSN and DOI; the article's page
//   tools    Rule 44: Tools › "Import/Export", each tool's page, the Plugins rows, the roles
//   sched    Rules 40, 41, OPS2: the install's task list; on the script's own copy of the install (ownServer) the daily
//            deposit and the other tasks run by name, "Automatic Deposit" ticked and unticked, and on a journal of A19
// Reads only: the script records, the reader judges. Facts: k4-<part>-<run>-<app>.json; snapshots <part>-NN-<name>.
const path = require('path');
const {spawnSync} = require('child_process');
const {firefox} = require('@playwright/test');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, idle, tag, sql, cli, serverLog, ownServer} = require('../../../probe');

const T = 30_000;
const PREFIX = '10.1234';
const PARTS = (process.env.PART || 'arrive,block,refused,notice,config,off,switch,pick,kinds,wayout,datacite,window,tools,sched').split(',');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const DEP = {depositorName: 'K4 Depositor', depositorEmail: 'k4dep@mail.test'};
const GAL = 'Article galleys, such as a published PDF';
const PGAL = 'Preprint galleys, such as a published PDF';

forEachApp(async (fleet) => {
    const n = fleet.name, isOJS = n === 'ojs', isOMP = n === 'omp', isOPS = n === 'ops';
    const {DoiSettings, DoisPage, recordNotices} = require('../../../pages/DoisPages.js');
    const {WorkflowPage} = require('../../../pages/WorkflowPage.js');
    let app = fleet;
    const u = (c, p = '') => app.url(`/index.php/${c.path || c}${p}`);
    const strip = (x) => String(x).replace(/^https?:\/\/[^/]+/, '').replace(/^\/index\.php/, '');
    const galley = {galleys: [{label: 'PDF', file: isOPS ? 'preprint.pdf' : 'article.pdf'}]};
    const CT = fleet.contextTables;

    // ---------------------------------------------------------------- seeding (always on the fleet)
    const mkCtx = async (key, spec = {}, people = [['mg', ['manager']], ['au', ['author']]]) => {
        const t = tag(`u45k4${key}`);
        const r = await fleet.api.createContext({tag: t, ...(isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE'}]} : {}), ...spec, context: {acronym: 'JPK', country: 'CA', ...(spec.context || {})}, users: people.map(([k, roles]) => ({username: `${t}${k}`, roles}))});
        return {path: t, id: r.contextId, u: (k) => `${t}${k}`};
    };
    let subN = 0;
    const mkSub = async (C, title, extra = {}) => {
        const full = `${title} ${C.path}`;
        const r = await fleet.api.createSubmission({context: C.path, submitter: C.u('au'), tag: `${C.path}s${++subN}`, title: full, ...extra});
        return {id: r.submissionId, pub: r.publicationId, title: full};
    };
    const plug = (...ids) => ({plugins: Object.fromEntries(ids.map((i) => [i, {enabled: true}]))});
    const xref = (settings = DEP) => ({plugins: {crossrefplugin: {enabled: true, settings}}, registrationAgency: 'crossrefplugin'});
    const identity = isOJS ? {publisherInstitution: 'K4 Publisher', onlineIssn: '0378-5955'} : {};

    for (const part of PARTS) {
        app = fleet;
        const facts = (k, v) => { record(`k4-${part}`, {[k]: v}, {merge: true}); console.log(`[${n} ${part}] ${k}: ${flat(JSON.stringify(v), 500)}`); };
        let page = null; let close = async () => {}; let snapN = 0;
        const bad = [], pageErrors = [], dialogs = [];
        const watch = async (p) => {
            await recordNotices(p);
            p.on('dialog', async (d) => { dialogs.push({type: d.type(), message: d.message(), url: strip(p.url())}); await d.accept().catch(() => {}); });
            p.on('response', (r) => { if (r.status() >= 400) bad.push(`${r.status()} ${r.request().method()} ${strip(r.url()).slice(0, 200)}`); });
            p.on('pageerror', (e) => pageErrors.push(flat(e.message, 300)));
            p.on('console', (m) => { if (m.type() === 'error' && /TypeError|ReferenceError/.test(m.text())) pageErrors.push(`console: ${flat(m.text(), 200)}`); });
        };
        const browse = async () => { ({page, close} = await launch(app)); page.setDefaultTimeout(T); await watch(page); };
        const takeNotices = () => page.evaluate(() => { const w = /** @type {any} */ (window); const s = (w.__doiNotices || []).slice(); w.__doiNotices = []; return s; }).catch(() => null);
        const snap = async (name) => {
            const s = await screen(page).catch((e) => ({url: page.url(), screenError: flat(e.message, 300), text: {}}));
            const nm = `${part}-${String(++snapN).padStart(2, '0')}-${name}`;
            record(nm, s); await shot(page, nm).catch(() => {});
            return Object.assign(s, {name: nm});
        };
        const step = async (name, fn) => {
            const b0 = bad.length, e0 = pageErrors.length, d0 = dialogs.length;
            try { facts(name, await fn()); } catch (e) { facts(`${name}.FAILED`, flat(e.stack || e, 1200)); await snap(`zz-failed-${name}`).catch(() => {}); }
            const x = {responses: bad.slice(b0).filter((r) => !/plugin-gallery-grid/.test(r)), pageErrors: pageErrors.slice(e0), dialogs: dialogs.slice(d0)};
            if (x.responses.length || x.pageErrors.length || x.dialogs.length) facts(`${name}.extra`, x);
        };
        const as = async (user, C) => {
            if (!user) { await signOut(page).catch(() => {}); return; }
            await signIn(page, user, C ? {contextPath: C.path || C} : undefined); await idle(page).catch(() => {});
        };
        const go = async (url) => { await page.goto('about:blank'); const r = await page.goto(url); await idle(page).catch(() => {}); await sleep(400); return r && r.status(); };

        // ------------------------------------------------------------ the settings forms
        /** The form as shown: every field in order with its texts, every input, the links, the errors, the footer. */
        const form = (panel) => panel.evaluate((root) => {
            const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const seen = (e) => e.getClientRects().length > 0;
            const inputs = [...root.querySelectorAll('input, select, textarea')].filter((e) => !['hidden', 'submit'].includes(e.type)).map((e) => ({
                name: e.name, type: e.type, label: f(e.labels && e.labels[0] ? e.labels[0].innerText : e.getAttribute('aria-label')), visible: seen(e),
                value: ['checkbox', 'radio'].includes(e.type) ? e.checked : e.value.length > 60 ? `${e.value.slice(0, 8)}… (${e.value.length})` : e.value, ...(e.required || e.getAttribute('aria-required') ? {required: true} : {}),
                ...(e.tagName === 'SELECT' ? {options: [...e.options].map((o) => f(o.text)), shown: f(e.options[e.selectedIndex] && e.options[e.selectedIndex].text)} : {})}));
            const errors = [...root.querySelectorAll('.pkpFieldError')].map((x) => { const w = x.closest('.pkpFormField'); const l = w && w.querySelector('label, legend'); return `${f(l && l.innerText)} → ${f(x.innerText)}`; }).filter((x) => !/→ $/.test(x));
            const foot = root.querySelector('.pkpFormPage__footer'); const save = [...root.querySelectorAll('button')].find((b) => f(b.innerText) === 'Save');
            return {fields: [...root.querySelectorAll('.pkpFormField')].filter(seen).map((x) => f(x.innerText)), inputs, errors, footer: f(foot && foot.innerText), saveDisabled: save ? save.disabled : null,
                links: [...root.querySelectorAll('a')].filter(seen).map((a) => `${f(a.innerText)} → ${a.getAttribute('href')} [${a.target}]`)};
        });
        const values = (s) => s.inputs.filter((i) => i.visible).map((i) => `${i.name}=${i.shown !== undefined ? i.shown : i.value}`);
        const agency = async (S) => ((await S.agencySelect().count()) ? S.agencySelect().evaluate((s) => ({shown: s.options[s.selectedIndex]?.text.trim() ?? null, options: [...s.options].map((o) => o.text.trim())})) : flat(await S.registration.innerText(), 400));
        const pick = async (S, label) => { await S.agencySelect().selectOption({label}); await sleep(700); };
        const save = async (S, panel = S.registration) => {
            if (await panel.getByRole('button', {name: 'Save', exact: true}).isDisabled()) { const st = await form(panel); return {saveDisabled: true, errors: st.errors, footer: st.footer}; }
            await takeNotices();
            const r = await S.pressSave(panel); await idle(page); await sleep(600);
            const st = await form(panel);
            return {status: r.status(), sent: decodeURIComponent(r.request().postData() || '').slice(0, 1200), answer: r.status() >= 400 ? flat(await r.text().catch(() => ''), 500) : undefined,
                saved: await S.savedStatus(panel).count(), errors: st.errors, footer: st.footer, saveDisabled: st.saveDisabled, notices: await takeNotices()};
        };
        const kinds = async (S) => { await S.goto('Setup'); await idle(page); const g = S.kindsGroup(); if (!(await g.isVisible().catch(() => false))) return {enable: await S.enableBox().isChecked(), group: false}; return (await S.kinds()).map((k) => `${k.label}: ${k.checked}`); };
        const stored = (C, key) => sql(app, `select setting_value from ${CT.settings} where ${CT.id}=${C.id} and setting_name='${key}'`);
        const fill = async (S, v) => { for (const [k, x] of Object.entries(v)) await S.field(k).fill(x); };

        // ------------------------------------------------------------ the DOIs page
        /** The page's agency controls: "Deposit All", the menu's items, the first item's agency panel, the rows' kinds. */
        const controls = async (C, name) => {
            const e0 = pageErrors.length; const status = await go(u(C, '/dois')); await sleep(500);
            const D = new DoisPage(page, C.path); const o = {status, heading: flat(await page.locator('main h1').first().innerText().catch(() => null), 80)};
            if (!(await page.locator('.doiListPanel:visible').count())) { const s = await snap(name); return {...o, main: flat(s.text.main || s.aria, 400), scriptErrors: pageErrors.slice(e0)}; }
            o.tabs = (await page.locator('main [role="tab"]').allInnerTexts()).map((x) => flat(x));
            o.depositAll = await page.getByRole('button', {name: 'Deposit All', exact: true}).count();
            o.menu = await D.bulkLabels().catch((e) => `ERR ${flat(e.message, 200)}`); await D.closeBulkActions().catch(() => {});
            const P = page.locator('.doiListPanel:visible').first();
            for (let i = 0; i < 8; i++) { const b = P.getByRole('button', {name: /^Show more details about/}); if (!(await b.count())) break; await b.first().click().catch(() => {}); await sleep(200); }
            await sleep(300);
            o.items = await P.locator('.listPanel__item--doi').evaluateAll((els) => els.map((e) => { const t = (x) => (x ? x.textContent.replace(/\s+/g, ' ').trim() : null); const d = e.querySelector('.doiListItem__depositorDetails');
                return {name: t(e.querySelector('.listPanel__itemTitle')), badge: t(e.querySelector('.listPanel__itemSummary .doiListItem__itemMetadata--badge')), rows: [...e.querySelectorAll('.listPanel__itemExpanded tbody tr')].map((r) => `${t(r.querySelector('label'))}: ${r.querySelector('input')?.value}`), agencyPanel: d ? t(d) : null}; }));
            const s = await snap(name); if (!o.items.length) o.main = flat(s.text.main, 400);
            return {...o, scriptErrors: pageErrors.slice(e0)};
        };
        const setPlugin = async (S, id, want, name) => {
            await S.gotoPlugins(id); const before = await S.pluginBox(id).isChecked(); await takeNotices();
            const category = await S.pluginRow(id).evaluate((tr) => { let p = tr; while (p && !/category/.test(p.className || '')) p = p.previousElementSibling || p.parentElement; return p ? p.innerText.replace(/\s+/g, ' ').trim().slice(0, 60) : null; }).catch(() => null);
            if (before !== want) await S.setPluginEnabled(id, want);
            await sleep(500); await snap(name || `${id}-${want ? 'on' : 'off'}`);
            return {before, category, row: flat(await S.pluginRow(id).innerText(), 160), notices: await takeNotices()};
        };
        const nav = () => page.evaluate(() => [...document.querySelectorAll('nav a, [role="navigation"] a, aside a')].filter((x) => x.textContent.trim() === 'DOIs').length);

        if (part !== 'sched') await browse();
        try {
            // ==================================================================== arrive
            if (part === 'arrive') {
                const C = await mkCtx('a', {doiPrefix: PREFIX}); const S = new DoiSettings(page, C.path); const slog = serverLog(app, {match: /Undefined array key|registrationAgency/});
                await step('seeded', async () => { await as(C.u('mg'), C); await S.goto('Registration'); const st = await form(S.registration); await snap('seeded-registration'); await loc(page, 'Registration tab without an agency plugin', S.registration); return st; });
                await step('save', async () => {
                    const before = stored(C, 'registrationAgency'); const m = slog.mark(); const r = await save(S); await snap('no-agency-saved');
                    const lines = slog.since(m, {only: `/${C.path}/`}).map((l) => flat(l, 300));
                    return {...r, storedBefore: before, storedAfter: stored(C, 'registrationAgency'), auto: stored(C, 'automaticDoiDeposit'), log: lines, sameTab: flat(await S.registration.innerText(), 300)};
                });
                await step('save-again', async () => { await S.goto('Registration'); const m = slog.mark(); const r = await save(S); return {status: r.status, saved: r.saved, log: slog.since(m, {only: `/${C.path}/`}).map((l) => flat(l, 300))}; });
                if (!isOMP) await step('seeded-plugin-on', async () => { const o = {plugin: await setPlugin(S, 'crossrefplugin', true, 'seeded-crossref-on')}; await S.goto('Registration'); o.form = await form(S.registration); await snap('seeded-list'); const m = slog.mark(); o.saveNone = await save(S); o.log = slog.since(m, {only: `/${C.path}/`}); await S.goto('Registration'); o.after = await agency(S); o.stored = stored(C, 'registrationAgency'); return o; });
                await step('created', async () => {
                    const c = tag('u45k4w'); await as('admin', C);
                    await go(app.url('/index.php/index/en/admin/contexts'));
                    await page.getByRole('link', {name: isOJS ? 'Create Journal' : isOMP ? 'Create Press' : 'Create Server', exact: true}).click();
                    await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
                    const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
                    await f.locator('[id^="context-name-control"]').first().fill(`K4 made ${c}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(c);
                    await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA');
                    await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
                    const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const o = {status: (await w).status()}; await sleep(2000); await idle(page);
                    const W = new DoiSettings(page, c); await W.goto('Registration'); o.registration = await agency(W); await snap('created-registration');
                    if (!isOMP) { o.plugin = await setPlugin(W, 'crossrefplugin', true, 'created-crossref-on'); if (isOJS) o.datacite = await setPlugin(W, 'dataciteplugin', true, 'created-datacite-on'); await W.goto('Registration'); o.list = await agency(W); o.values = values(await form(W.registration)); await snap('created-list'); await pick(W, 'Crossref'); o.chosen = values(await form(W.registration)); }
                    else { await go(u(c, '/management/settings/website#plugins')); await sleep(1500); o.agencyPlugins = (await page.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 80)).filter((x) => /crossref|datacite|doi/i.test(x)); await snap('created-plugins'); }
                    return o;
                });
                await step('publicknowledge', async () => { await as('manager.maya', app.contextPath); const K = new DoiSettings(page, app.contextPath); await K.goto('Registration'); const o = {registration: await agency(K)}; await snap('pk-registration');
                    await go(u(app.contextPath, '/management/settings/website#plugins')); await sleep(1500); o.plugins = await page.locator('tr.gridRow').evaluateAll((rs) => rs.map((r) => `${r.innerText.replace(/\s+/g, ' ').trim().slice(0, 110)} [${[...r.querySelectorAll('input[type=checkbox]')].map((c) => c.checked)}]`).filter((x) => /crossref|datacite|doi/i.test(x))); await snap('pk-plugins'); return o; });
            }

            // ==================================================================== block
            if (part === 'block' && !isOMP) {
                const custom = {customRoles: [{key: 'cm', level: 'manager', name: 'Custom Manager', abbrev: 'CuM'}]};
                const C = await mkCtx('b', {doiPrefix: PREFIX, ...custom, ...plug('crossrefplugin')}, [['mg', ['manager']], ['au', ['author']], ['cm', ['cm']], ...(isOJS ? [['ed', ['editor']], ['pe', ['productionEditor']]] : [])]);
                const S = new DoiSettings(page, C.path); await as(C.u('mg'), C);
                await step('chosen', async () => {
                    await S.goto('Registration'); const o = {list: await agency(S), before: await form(S.registration)}; await snap('list');
                    const reqs = []; const lis = (r) => reqs.push(`${r.method()} ${strip(r.url())}`); page.on('request', lis); await pick(S, 'Crossref'); await sleep(500); page.off('request', lis);
                    o.requestsOnChoose = reqs; o.form = await form(S.registration); o.text = await S.registration.innerText(); await snap('crossref-chosen');
                    for (const k of ['depositorName', 'depositorEmail', 'username', 'password', 'testMode', 'automaticDoiDeposit']) await loc(page, `Registration tab: ${k}`, S.registration.locator(`[name="${k}"]`));
                    await pick(S, 'None'); o.none = values(await form(S.registration)); return o;
                });
                await step('unsaved', async () => {
                    const o = {}; const top = (name) => page.getByRole('tab', {name, exact: true}).first();
                    const change = async () => { await S.goto('Registration'); await pick(S, 'Crossref'); await S.automaticDepositBox().check(); await S.field('depositorName').fill('Unsaved K4'); };
                    await change(); await S.openSideTab('Setup'); await sleep(300); await S.openSideTab('Registration'); o.afterSetup = values(await form(S.registration)); await snap('kept-over-setup');
                    await top('License').click(); await sleep(500); await S.openSideTab('Registration'); o.afterTopTab = values(await form(S.registration)); await snap('kept-over-license');
                    const back = async () => { await S.goto('Registration'); return values(await form(S.registration)); };
                    for (const [how, blur] of [['caret in', false], ['caret out', true]]) { await change(); if (blur) await S.registration.getByText('Registration Agency', {exact: true}).first().click(); const d0 = dialogs.length; await takeNotices(); await page.locator('a[href*="/management/tools"]').first().click(); await page.waitForURL(/management\/tools/, {timeout: T}).catch(() => {}); await idle(page); o[`side menu, ${how}`] = {landed: strip(page.url()), dialogs: dialogs.slice(d0), windows: await page.getByRole('dialog').count(), after: await back()}; }
                    await change(); let d0 = dialogs.length; await page.reload(); await idle(page); o.reload = {dialogs: dialogs.slice(d0), after: await back()};
                    await go(u(C, '/management/tools')); await page.locator('a[href*="/management/settings/distribution"]').first().evaluate((a) => a.click()); await page.waitForURL(/settings\/distribution/, {timeout: T}); await idle(page); await S.openSideTab('Registration'); await pick(S, 'Crossref'); await S.field('depositorName').fill('Unsaved K4');
                    d0 = dialogs.length; for (let i = 0; i < 4 && !/management\/tools/.test(page.url()); i++) { await page.goBack(); await sleep(500); } await idle(page); o.back = {landed: strip(page.url()), dialogs: dialogs.slice(d0), after: await back()}; return o;
                });
                await step('empty', async () => { await S.goto('Registration'); await pick(S, 'Crossref'); const m = []; const lis = (r) => { if (r.method() !== 'GET') m.push(strip(r.url())); }; page.on('request', lis);
                    await S.registration.getByRole('button', {name: 'Save', exact: true}).click(); await idle(page); await sleep(800); page.off('request', lis); const st = await form(S.registration); await snap('empty-refused'); await S.goto('Registration'); return {requests: m, errors: st.errors, footer: st.footer, saveDisabled: st.saveDisabled, notices: await takeNotices(), after: await agency(S)}; });
                await step('bad-email', async () => { await S.goto('Registration'); await pick(S, 'Crossref'); await fill(S, {...DEP, depositorEmail: 'not-an-email'}); const r = await save(S); await snap('bad-email'); return r; });
                await step('limits-over', async () => { await fill(S, {depositorName: 'N'.repeat(61), depositorEmail: `${'e'.repeat(60)}@${'d'.repeat(20)}.mail.test`, username: 'u'.repeat(121), password: 'p'.repeat(51)}); const r = await save(S); await snap('limits-over'); return {email: (await S.field('depositorEmail').inputValue()).length, ...r}; });
                await step('limits-at', async () => { await fill(S, {depositorName: 'N'.repeat(60), depositorEmail: `${'e'.repeat(60)}@${'d'.repeat(19)}.mail.test`, username: 'u'.repeat(120), password: 'p'.repeat(50)}); const r = await save(S); await snap('limits-at'); const len = (await S.field('depositorEmail').inputValue()).length; await S.goto('Registration'); return {email: len, ...r, after: values(await form(S.registration))}; });
                await step('valid', async () => { await fill(S, {...DEP, username: 'k4user', password: 'k4 pass<&">'}); await S.automaticDepositBox().check(); await S.testingBox('Use the Crossref test API').check(); const r = await save(S); const same = values(await form(S.registration)); await snap('valid'); await S.goto('Registration'); const f = await form(S.registration); await snap('valid-reload'); return {...r, same, after: values(f), form: f}; });
                await step('same-as-roles', async () => { const o = {}; for (const who of ['admin', ...(isOJS ? ['ed', 'pe'] : []), 'cm']) { await as(who === 'admin' ? 'admin' : C.u(who), C); await S.goto('Registration').catch(() => {}); o[who] = await S.agencySelect().count() ? values(await form(S.registration)) : flat(await page.locator('body').innerText(), 200); await snap(`as-${who}`); } await as(C.u('mg'), C); return o; });
                await step('none-saved', async () => { const o = {}; await S.goto('Registration'); await pick(S, 'None'); o.shown = values(await form(S.registration)); o.save = await save(S); await snap('none-saved'); await S.goto('Registration'); o.after = values(await form(S.registration)); o.stored = stored(C, 'registrationAgency'); o.kinds = await kinds(S); o.dois = await controls(C, 'none-dois'); await S.goto('Registration'); await pick(S, 'Crossref'); o.again = values(await form(S.registration)); await snap('none-then-crossref'); return o; });
                if (isOPS) await step('versioning', async () => { const o = {}; for (const v of ['Yes', 'No']) { await S.goto('Setup'); await S.versioningRadio(v).check(); o[`${v} saved`] = (await save(S, S.setup)).status; await S.goto('Registration'); await pick(S, 'Crossref'); const f = await form(S.registration); o[v] = {fields: f.fields, inputs: f.inputs.filter((i) => i.visible).map((i) => i.name)}; await snap(`versioning-${v}`); } return o; });
            }

            // ==================================================================== refused
            if (part === 'refused' && !isOMP) {
                for (const [label, id, bads] of [['Crossref', 'crossrefplugin', {depositorName: 'N'.repeat(61), depositorEmail: DEP.depositorEmail}], ...(isOJS ? [['DataCite', 'dataciteplugin', {username: 'x'.repeat(51)}]] : [])]) {
                    await step(`a5-${label}`, async () => {
                        const C = await mkCtx('r', {doiPrefix: PREFIX, enabledDoiTypes: ['publication', 'representation'], ...plug(id)}); await mkSub(C, 'K4 refused', {...galley, published: true}); const S = new DoiSettings(page, C.path); await as(C.u('mg'), C);
                        const o = {kindsBefore: await kinds(S), doisBefore: await controls(C, `${label}-dois-before`)}; await S.goto('Registration'); await pick(S, label); await S.automaticDepositBox().check(); await fill(S, bads); o.save = await save(S); await snap(`${label}-refused`);
                        await S.goto('Registration'); o.after = values(await form(S.registration)); await snap(`${label}-refused-reload`); o.kindsAfter = await kinds(S); await snap(`${label}-setup-after`); o.doisAfter = await controls(C, `${label}-dois-after`);
                        await S.goto('Registration'); await fill(S, label === 'Crossref' ? DEP : {username: 'ok'}); o.corrected = await save(S); o.doisCorrected = await controls(C, `${label}-dois-corrected`); return o;
                    });
                }
            }

            // ==================================================================== notice
            if (part === 'notice' && isOJS) {
                const C = await mkCtx('n', {doiPrefix: PREFIX, ...xref()}); await mkSub(C, 'K4 notice', {published: true}); const S = new DoiSettings(page, C.path); await as(C.u('mg'), C);
                const masthead = async (v) => { await go(u(C, '/management/settings/context')); for (const [k, x] of Object.entries(v)) await page.locator(`#masthead-${k}-control`).fill(x); const f = page.locator('form').filter({has: page.locator('#masthead-publisherInstitution-control')}); const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+$/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await idle(page); return {status: r.status(), labels: (await f.locator('.pkpFormField').allInnerTexts()).map((x) => flat(x, 70)).filter((x) => /ISSN|Publisher/i.test(x))}; };
                const look = async (name) => { await S.goto('Registration'); const f = await form(S.registration); const box = S.registration.locator('.pkpNotification--warning'); const o = {notice: (await box.count()) ? flat(await box.first().innerText(), 700) : null, lines: await box.locator('li').allInnerTexts(), links: f.links.filter((l) => /Journal Settings/.test(l)), first: f.fields.slice(0, 4).map((x) => x.slice(0, 200))}; await snap(`${name}-registration`); return {...o, dois: await controls(C, `${name}-dois`)}; };
                const sets = [['none', null], ['publisher only', {publisherInstitution: 'K4 Publisher'}], ['publisher and print', {printIssn: '2049-3630'}], ['publisher and online', {printIssn: '', onlineIssn: '0378-5955'}], ['publisher and both', {printIssn: '2049-3630'}], ['online only', {publisherInstitution: '', printIssn: ''}], ['print only', {onlineIssn: '', printIssn: '2049-3630'}]];
                for (const [name, v] of sets) await step(name, async () => ({...(v ? {masthead: await masthead(v)} : {}), ...(await look(name.replace(/ /g, '-')))}));
                await step('save-and-links', async () => {
                    const o = {cleared: (await masthead({printIssn: ''})).status}; await S.goto('Registration'); await S.field('username').fill('noticed'); o.save = await save(S); await snap('saved-with-notice'); const links = S.registration.getByRole('link', {name: 'Journal Settings Page'}); o.links = await links.count(); o.landed = [];
                    for (let i = 0; i < o.links; i++) { const pop = page.context().waitForEvent('page', {timeout: 5000}).catch(() => null); await links.nth(i).click(); const p = await pop; const q = p || page; await q.waitForLoadState().catch(() => {}); await sleep(1000); o.landed.push({newTab: Boolean(p), url: strip(q.url()), heading: flat(await q.locator('h1').first().innerText().catch(() => null), 80)}); if (p) await p.close(); else await S.goto('Registration'); }
                    return o;
                });
                await step('chosen-afresh', async () => { const D = await mkCtx('m', {doiPrefix: PREFIX, ...plug('crossrefplugin')}); const Q = new DoiSettings(page, D.path); await as(D.u('mg'), D); await Q.goto('Registration'); await pick(Q, 'Crossref'); const f = await form(Q.registration); await snap('afresh'); return {fields: f.fields}; });
            }

            // ==================================================================== config
            if (part === 'config' && !isOMP) {
                await step('no-prefix', async () => { const C = await mkCtx('c', {...plug('crossrefplugin', ...(isOJS ? ['dataciteplugin'] : [])), ...identity}); await mkSub(C, 'K4 no prefix', {published: true}); const S = new DoiSettings(page, C.path); await as(C.u('mg'), C); const o = {};
                    await S.goto('Registration'); await pick(S, 'Crossref'); await fill(S, DEP); o.save = await save(S); o.crossref = await controls(C, 'no-prefix-crossref'); if (isOJS) { await S.goto('Registration'); await pick(S, 'DataCite'); o.saveDatacite = await save(S); await S.goto('Registration'); o.values = values(await form(S.registration)); o.datacite = await controls(C, 'no-prefix-datacite'); await S.goto('Registration'); await pick(S, 'Crossref'); await fill(S, DEP); await save(S); }
                    await S.goto('Setup'); await S.prefixBox().fill(PREFIX); o.prefixSave = (await save(S, S.setup)).status; o.withPrefix = await controls(C, 'with-prefix'); return o; });
                await step('depositor', async () => { const C = await mkCtx('d', {doiPrefix: PREFIX, ...plug('crossrefplugin'), ...identity}); await mkSub(C, 'K4 depositor', {published: true}); const S = new DoiSettings(page, C.path); await as(C.u('mg'), C); const o = {plain: await controls(C, 'depositor-none')};
                    await S.goto('Registration'); await pick(S, 'Crossref'); await fill(S, {depositorName: DEP.depositorName, depositorEmail: 'bad'}); o.refused = await save(S); await S.goto('Registration'); o.afterRefused = values(await form(S.registration)); o.doisRefused = await controls(C, 'depositor-refused'); await S.goto('Registration'); await fill(S, DEP); o.save = (await save(S)).status; o.dois = await controls(C, 'depositor-saved');
                    if (isOPS) { o.kinds = await kinds(S); await S.kindBox('Preprints').uncheck(); o.untick = await save(S, S.setup); await snap('preprints-unticked'); o.nav = []; await go(u(C, '/management/settings/distribution')); o.nav.push(await nav()); o.doisUnticked = await controls(C, 'preprints-unticked-dois'); await S.goto('Setup'); await S.kindBox('Preprints').check(); await save(S, S.setup); await go(u(C, '/management/settings/distribution')); o.nav.push(await nav()); o.doisBack = (await controls(C, 'preprints-back-dois')).depositAll; }
                    return o; });
            }

            // ==================================================================== off
            if (part === 'off' && !isOMP) {
                const C = await mkCtx('o', {doiPrefix: PREFIX, enabledDoiTypes: ['publication', 'representation'], ...identity}); await mkSub(C, 'K4 off', {...galley, published: true}); const S = new DoiSettings(page, C.path); await as(C.u('mg'), C);
                const reg = async (name) => { await S.goto('Registration'); const o = {agency: await agency(S), values: values(await form(S.registration))}; await snap(name); return o; };
                await step('lists', async () => { const o = {}; if (isOJS) { o.datacitePlugin = await setPlugin(S, 'dataciteplugin', true); o.dataciteOnly = await reg('datacite-only'); } o.crossrefPlugin = await setPlugin(S, 'crossrefplugin', true); o.crossrefOn = await reg('crossref-on'); return o; });
                await step('choose', async () => { await pick(S, 'Crossref'); await fill(S, {...DEP, username: 'kept', password: 'keptpw'}); await S.automaticDepositBox().check(); await S.testingBox('Use the Crossref test API').check(); return {save: await save(S), after: await reg('chosen'), kinds: await kinds(S), dois: await controls(C, 'chosen-dois')}; });
                await step('question-cancelled', async () => { await S.gotoPlugins('crossrefplugin'); await S.pluginBox('crossrefplugin').click(); const d = page.locator('[role="dialog"]').filter({hasText: 'disable this plugin'}); await d.waitFor({timeout: T}); const o = {text: flat(await d.innerText(), 200)}; await snap('question'); await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(700); o.ticked = await S.pluginBox('crossrefplugin').isChecked(); o.reg = (await reg('after-cancel')).agency; return o; });
                await step('plugin-off', async () => ({plugin: await setPlugin(S, 'crossrefplugin', false), reg: await reg('after-off'), kinds: await kinds(S), dois: await controls(C, 'after-off-dois')}));
                if (isOJS) await step('no-plugin', async () => ({plugin: await setPlugin(S, 'dataciteplugin', false), reg: await reg('none-on')}));
                await step('plugin-on-again', async () => { const o = {plugin: await setPlugin(S, 'crossrefplugin', true), reg: await reg('on-again')}; await pick(S, 'Crossref'); o.chosen = values(await form(S.registration)); await snap('chosen-again'); o.save = await save(S); o.after = await reg('chosen-again-saved'); o.dois = await controls(C, 'chosen-again-dois'); return o; });
                if (isOJS) await step('datacite-off-while-chosen', async () => { const o = {on: await setPlugin(S, 'dataciteplugin', true, 'dc-on')}; await S.goto('Registration'); await pick(S, 'DataCite'); await fill(S, {username: 'dcu', testDOIPrefix: '10.5072'}); o.save = await save(S); o.off = await setPlugin(S, 'dataciteplugin', false, 'dc-off'); o.reg = await reg('dc-after-off'); await setPlugin(S, 'dataciteplugin', true, 'dc-on-again'); o.again = await reg('dc-on-again-reg'); await pick(S, 'DataCite'); o.chosen = values(await form(S.registration)); return o; });
            }

            // ==================================================================== switch
            if (part === 'switch' && !isOMP) {
                const full = {...DEP, username: 'crossuser', password: 'crosspw'}; const main = page, mainClose = close; const ff = await firefox.launch(); const ffc = await ff.newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}}); const fp = await ffc.newPage(); fp.setDefaultTimeout(T); await watch(fp);
                const seen = (S) => S.registration.evaluate((r) => { const c = {}; for (const e of r.querySelectorAll('input:not([type=hidden]):not([type=submit]), select')) if (e.getClientRects().length) c[e.name] = [...(c[e.name] || []), e.tagName === 'SELECT' ? e.options[e.selectedIndex]?.text.trim() : e.type === 'checkbox' ? e.checked : e.value]; return {boxes: c, headings: [...r.querySelectorAll('.pkpFormField--html .pkpFormFieldLabel, .pkpFormField--html label, .pkpFormField--html h3, .pkpFormField--html h4')].map((x) => x.innerText.trim()).filter(Boolean)}; });
                for (const [browser, p] of [['chromium', main], ['firefox', fp]]) {
                    page = p;
                    await step(`${browser}`, async () => {
                        const C = await mkCtx('s', {doiPrefix: PREFIX, ...plug('crossrefplugin', ...(isOJS ? ['dataciteplugin'] : [])), ...identity}); const S = new DoiSettings(page, C.path); await as(C.u('mg'), C); const o = {}; const other = isOJS ? 'DataCite' : 'None';
                        const walk = async (key, labels) => { const x = {arrive: await seen(S)}; for (const [i, l] of labels.entries()) { await pick(S, l); x[`${i + 1} ${l}`] = await seen(S); await snap(`${browser}-${key}-${i + 1}-${l}`); } return x; };
                        await S.goto('Registration'); o.nothingSaved = await walk('fresh', isOJS ? ['Crossref', 'DataCite', 'Crossref', 'None', 'DataCite'] : ['Crossref', 'None', 'Crossref']);
                        await S.goto('Registration'); await pick(S, 'Crossref'); await fill(S, full); o.save = await save(S); o.samePage = await walk('after-save', [other, 'Crossref']);
                        await S.goto('Registration'); o.crossrefSaved = await walk('saved', [other, 'Crossref']); o.crossrefSavedSave = await save(S); await snap(`${browser}-saved-save`); await S.goto('Registration'); o.crossrefSavedAfter = await seen(S);
                        await fill(S, full); await save(S); await S.goto('Registration'); o.toNone = await walk('to-none', ['None']); o.toNoneBack = await walk('none-back', ['Crossref']); 
                        await S.goto('Registration'); o.toOther = await walk('to-other', [other]); o.toOtherSave = await save(S); await snap(`${browser}-to-other-save`); await S.goto('Registration'); o.toOtherAfter = await seen(S);
                        if (isOJS) { o.dataciteSaved = await walk('datacite-saved', ['Crossref']); o.dataciteSavedSave = await save(S); await snap(`${browser}-datacite-to-crossref-save`); await S.goto('Registration'); o.dataciteSavedAfter = await seen(S); }
                        return o;
                    });
                }
                page = main; close = mainClose; await ff.close();
            }

            // ==================================================================== pick
            if (part === 'pick' && !isOMP) {
                const fresh = async () => { const C = await mkCtx('p', {doiPrefix: PREFIX, ...plug('crossrefplugin', ...(isOJS ? ['dataciteplugin'] : [])), ...identity}); const S = new DoiSettings(page, C.path); await as(C.u('mg'), C); await S.goto('Registration'); return {C, S}; };
                const boxes = (S, name) => S.registration.locator(`[name="${name}"]:visible`); const all = async (S, name) => boxes(S, name).evaluateAll((els) => els.map((e) => e.value));
                const press = async (S, name) => { const sent = []; const lis = (r) => { if (r.method() !== 'GET') sent.push(`${strip(r.url())} ${decodeURIComponent(r.postData() || '').slice(0, 600)}`); }; page.on('request', lis); await takeNotices(); const b = S.registration.getByRole('button', {name: 'Save', exact: true}); if (await b.isDisabled()) { page.off('request', lis); return {saveDisabled: true}; } await b.click(); await idle(page); await sleep(1000); page.off('request', lis); const st = await form(S.registration); await snap(name); return {sent, saved: await S.savedStatus(S.registration).count(), errors: st.errors, footer: st.footer, saveDisabled: st.saveDisabled, notices: await takeNotices()}; };
                await step('crossref then None', async () => { const {C, S} = await fresh(); await pick(S, 'Crossref'); await pick(S, 'None'); const o = {shown: values(await form(S.registration)), save: await press(S, 'then-none')}; await S.goto('Registration'); o.after = await agency(S); o.stored = stored(C, 'registrationAgency'); return o; });
                await step('twice, typed', async () => { const {S} = await fresh(); const o = {}; await pick(S, 'Crossref'); await pick(S, 'None'); await pick(S, 'Crossref'); o.blocks = await boxes(S, 'depositorName').count(); await boxes(S, 'depositorName').first().fill('Upper'); await sleep(300); o.upperTyped = await all(S, 'depositorName'); if (o.blocks > 1) { await boxes(S, 'depositorName').last().fill('Lower'); await sleep(300); o.lowerTyped = await all(S, 'depositorName'); } await boxes(S, 'depositorEmail').first().fill('bad'); await sleep(200); o.refused = await press(S, 'twice-refused'); await boxes(S, 'depositorEmail').first().fill(DEP.depositorEmail); await sleep(200); o.save = await press(S, 'twice-saved'); await S.goto('Registration'); o.after = values(await form(S.registration)); return o; });
                if (isOJS) {
                    await step('crossref then DataCite', async () => { const {C, S} = await fresh(); const o = {}; await pick(S, 'Crossref'); await pick(S, 'DataCite'); o.shown = values(await form(S.registration)); await boxes(S, 'username').last().fill('dcname'); await sleep(300); o.usernames = await all(S, 'username'); o.save = await press(S, 'mistaken-crossref'); o.reload = {}; await S.goto('Registration'); o.reload.agency = await agency(S); o.stored = stored(C, 'registrationAgency'); await pick(S, 'DataCite'); o.reload.boxes = values(await form(S.registration)); await boxes(S, 'username').last().fill('dcname'); o.reload.save = await press(S, 'straight-to-datacite'); await S.goto('Registration'); o.after = values(await form(S.registration)); return o; });
                    await step('datacite then Crossref', async () => { const {S} = await fresh(); const o = {}; await pick(S, 'DataCite'); await pick(S, 'Crossref'); await fill(S, DEP); await boxes(S, 'username').first().fill('typed-in-datacite-box'); await sleep(300); o.usernames = await all(S, 'username'); o.save = await press(S, 'datacite-then-crossref'); await S.goto('Registration'); o.after = values(await form(S.registration)); return o; });
                    await step('crossref saved without a username, then DataCite', async () => { const {S} = await fresh(); const o = {}; await pick(S, 'Crossref'); await fill(S, DEP); o.first = (await save(S)).status; await S.goto('Registration'); await pick(S, 'DataCite'); await boxes(S, 'username').last().fill('dcname'); await boxes(S, 'password').last().fill('dcpw'); await sleep(300); o.usernames = await all(S, 'username'); o.save = await press(S, 'saved-then-datacite'); await S.goto('Registration'); o.datacite = values(await form(S.registration)); await pick(S, 'None'); await S.goto('Registration'); await pick(S, 'Crossref'); o.crossrefBlock = (await form(S.registration)).fields.length; o.usernamesBack = await all(S, 'username'); return o; });
                }
            }

            // ==================================================================== kinds
            if (part === 'kinds' && !isOMP) {
                const A = isOJS ? 'Articles' : 'Preprints', G = isOJS ? GAL : PGAL;
                const cases = isOJS ? [['in order', ['+Articles', '+Issues', `+${G}`], 'Crossref'], ['Issues last', ['+Articles', `+${G}`, '+Issues'], 'Crossref'], ['Articles last', [`+${G}`, '-Articles', '+Articles'], 'Crossref'], ['galleys last', [`+${G}`], 'Crossref'], ['galleys alone', [`+${G}`, '-Articles'], 'Crossref'], ['Articles alone', [], 'Crossref'], ['Issues last, DataCite', ['+Articles', `+${G}`, '+Issues'], 'DataCite']]
                    : [['Preprints last', ['-Preprints', `+${G}`, '+Preprints'], 'Crossref'], ['galleys last', [`+${G}`], 'Crossref'], ['galleys alone', [`+${G}`, '-Preprints'], 'Crossref'], ['Preprints alone', [], 'Crossref']];
                for (const [name, presses, label] of cases) await step(name, async () => {
                    const k = name.replace(/\W+/g, '-'); const C = await mkCtx('k', {doiPrefix: PREFIX, ...plug('crossrefplugin', ...(isOJS ? ['dataciteplugin'] : [])), ...identity}); await mkSub(C, `K4 ${k}`, {...galley, published: true}); const S = new DoiSettings(page, C.path); await as(C.u('mg'), C); const o = {};
                    for (const p of presses) { await S.goto('Setup'); if ((await S.kindBox(p.slice(1)).isChecked()) !== (p[0] === '+')) { await S.kindBox(p.slice(1)).click(); if (!(p === `-${A}` && !(await S.kindsGroup().locator('input:checked').count()))) o[`setup ${p}`] = (await save(S, S.setup)).status; else { const next = presses[presses.indexOf(p) + 1]; o[`setup ${p}`] = `no kind left; saved with ${next || 'none'}: ${(await save(S, S.setup)).status}`; } } }
                    o.kindsBefore = await kinds(S); o.storedBefore = stored(C, 'enabledDoiTypes'); await S.goto('Registration'); await pick(S, label); if (label === 'Crossref') await fill(S, DEP); o.save = await save(S); await snap(`${k}-agency-saved`); o.storedAfter = stored(C, 'enabledDoiTypes');
                    await S.openSideTab('Setup'); await sleep(300); o.samePage = (await S.kinds()).map((x) => `${x.label}: ${x.checked}`); await snap(`${k}-setup-same-page`); o.kindsAfter = await kinds(S); await snap(`${k}-setup-after`); await go(u(C, '/management/settings/distribution')); o.nav = await nav(); o.dois = await controls(C, `${k}-dois`);
                    if (/ last$/.test(name) && !/galleys/.test(name)) {
                        await kinds(S); await S.kindBox(A).check(); o.retick = await save(S, S.setup); await snap(`${k}-retick`); if (isOJS) { await kinds(S); await S.kindBox('Articles').check(); await S.kindBox('Issues').check(); o.retickBoth = await save(S, S.setup); }
                        for (const l of isOJS ? ['DataCite', 'Crossref', 'None', 'Crossref'] : ['None', 'Crossref']) { await S.goto('Registration'); await pick(S, l); if (l === 'Crossref') await fill(S, DEP); const r = await save(S); o[`back ${Object.keys(o).filter((x) => /^back/.test(x)).length + 1} ${l}`] = {status: r.status, errors: r.errors, stored: stored(C, 'enabledDoiTypes'), kinds: await kinds(S)}; }
                        o.doisBack = await controls(C, `${k}-dois-back`);
                    }
                    if (name === 'galleys alone') { await kinds(S); await S.enableBox().check(); await S.kindBox(A).check(); o.retick = await save(S, S.setup); o.kindsRetick = await kinds(S); o.doisRetick = await controls(C, `${k}-dois-retick`); }
                    return o;
                });
                await step('repair before reload', async () => { const C = await mkCtx('q', {doiPrefix: PREFIX, enabledDoiTypes: isOJS ? ['publication', 'representation', 'issue'] : ['representation', 'publication'], ...plug('crossrefplugin'), ...identity}); await mkSub(C, 'K4 repair', {published: true}); const S = new DoiSettings(page, C.path); await as(C.u('mg'), C); const o = {before: stored(C, 'enabledDoiTypes')}; await S.goto('Registration'); await pick(S, 'Crossref'); await fill(S, DEP); o.save = (await save(S)).status; o.broken = stored(C, 'enabledDoiTypes'); await S.openSideTab('Setup'); o.setupSave = await save(S, S.setup); o.after = stored(C, 'enabledDoiTypes'); o.kinds = await kinds(S); o.dois = await controls(C, 'repair-dois'); return o; });
            }

            // ==================================================================== wayout
            if (part === 'wayout' && !isOMP) {
                const A = isOJS ? 'Articles' : 'Preprints';
                await step('ways', async () => {
                    const C = await mkCtx('v', {doiPrefix: PREFIX, enabledDoiTypes: isOJS ? ['publication', 'representation', 'issue'] : ['representation', 'publication'], ...plug('crossrefplugin'), ...identity}); await mkSub(C, 'K4 way out', {published: true}); const S = new DoiSettings(page, C.path); await as(C.u('mg'), C); const o = {};
                    await S.goto('Registration'); await pick(S, 'Crossref'); await fill(S, DEP); await save(S); o.broken = stored(C, 'enabledDoiTypes');
                    const look = async (r) => ({status: r.status, sent: r.sent, errors: r.errors, stored: stored(C, 'enabledDoiTypes'), kinds: await kinds(S)});
                    await S.goto('Setup'); o.untouched = await look(await save(S, S.setup)); await snap('untouched');
                    await S.goto('Setup'); await S.kindBox(A).check(); await S.kindBox(A).uncheck(); o['ticked and unticked'] = await look(await save(S, S.setup));
                    await S.goto('Setup'); await S.enableBox().uncheck(); o['DOIs off'] = await look(await save(S, S.setup)); await S.goto('Setup'); if (!(await S.enableBox().isChecked())) await S.enableBox().check(); o['DOIs on again'] = await look(await save(S, S.setup)); await snap('on-again');
                    await S.goto('Setup'); if (await S.kindsGroup().isVisible().catch(() => false)) { await S.kindBox(A).check(); o['then ticked'] = await look(await save(S, S.setup)); }
                    await S.gotoPlugins('crossrefplugin'); await S.setPluginEnabled('crossrefplugin', false); await S.goto('Setup'); await S.kindBox(A).check(); o['plugin off, ticked'] = await look(await save(S, S.setup)); o.dois = await controls(C, 'dois-end'); return o;
                });
            }

            // ==================================================================== datacite
            if (part === 'datacite' && isOJS) {
                const C = await mkCtx('t', {doiPrefix: PREFIX, enabledDoiTypes: ['publication', 'representation', 'issue'], ...plug('dataciteplugin')}); await mkSub(C, 'K4 datacite', {...galley, published: true}); const S = new DoiSettings(page, C.path); await as(C.u('mg'), C); const testing = () => S.testingBox('Use the DataCite test system');
                await step('chosen', async () => { await S.goto('Registration'); const o = {list: await agency(S)}; await pick(S, 'DataCite'); o.form = await form(S.registration); o.text = await S.registration.innerText(); await snap('chosen'); for (const k of ['username', 'password', 'testMode', 'testUsername', 'testPassword', 'testDOIPrefix']) await loc(page, `DataCite block: ${k}`, S.registration.locator(`[name="${k}"]`)); return o; });
                await step('saved-empty', async () => { const o = {save: await save(S)}; await S.goto('Registration'); o.after = values(await form(S.registration)); o.kinds = await kinds(S); o.dois = await controls(C, 'saved-empty-dois'); return o; });
                await step('limits-over', async () => { await S.goto('Registration'); for (const k of ['username', 'password', 'testUsername', 'testPassword', 'testDOIPrefix']) await S.field(k).fill('x'.repeat(51)); const r = await save(S); await snap('limits-over'); return r; });
                await step('limits-at', async () => { for (const k of ['username', 'password', 'testUsername', 'testPassword', 'testDOIPrefix']) await S.field(k).fill('x'.repeat(50)); const r = await save(S); await S.goto('Registration'); return {...r, after: values(await form(S.registration))}; });
                await step('testing-empty', async () => { await S.goto('Registration'); await testing().check(); await S.field('testDOIPrefix').fill(''); const r = await save(S); await snap('testing-empty'); return r; });
                await step('testing-odd-prefix', async () => { await S.field('testDOIPrefix').fill('not a prefix'); const r = await save(S); await snap('testing-odd'); await S.goto('Registration'); return {...r, after: values(await form(S.registration)), dois: await controls(C, 'testing-odd-dois')}; });
                await step('testing-good', async () => { await S.goto('Registration'); await S.field('testDOIPrefix').fill('10.5072'); const r = await save(S); await S.goto('Registration'); await snap('testing-good'); return {...r, after: values(await form(S.registration)), dois: await controls(C, 'testing-good-dois')}; });
                await step('testing-off', async () => { await S.goto('Registration'); await testing().uncheck(); await S.field('testDOIPrefix').fill(''); const r = await save(S); return {...r, dois: await controls(C, 'testing-off-dois')}; });
            }

            // ==================================================================== window
            if (part === 'window' && !isOMP) {
                const refs = 'Okafor, A. (2020). Puffins of the north. Journal of Birds, 3(2), 10-20.\nTanaka, B. (2021). Kiwi nights. Nature, 5(1), 1-9.';
                const issue = isOJS ? {issue: {volume: 1, number: 1, year: 2025}} : {}; const draft = {...(isOJS ? {decisions: ['skipExternalReview']} : {}), ...issue}; const issues = isOJS ? {issues: [{volume: 1, number: 1, year: 2025, published: true}]} : {}; const spec = {doiPrefix: PREFIX, doiCreationTime: 'never', ...issues};
                const W = (C) => new WorkflowPage(page, C.path); const PUB = isOPS ? 'Post' : 'Schedule For Publication';
                const openWindow = async (C, s, name) => {
                    await page.goto('about:blank'); await W(C).gotoEditorial(s.id, {menuKey: 'publication_titleAbstract'}); await idle(page); await sleep(800); const o = {controls: (await page.locator('[data-cy="workflow-controls-right"] button:visible, [data-cy="workflow-controls-right"] a:visible').allInnerTexts()).map((x) => flat(x, 40))}; await snap(`${name}-page`);
                    await W(C).publishingControl(PUB).click(); const body = page.locator('.pkpWorkflow__publishModal').filter({hasText: /Are you sure|requirements/}); const iss = page.locator('select[name="issueId"]:visible');
                    await body.or(iss).first().waitFor({timeout: T}); await idle(page); await sleep(500);
                    if (await iss.count()) { const y = await snap(`${name}-issue`); o.issueWindow = flat(y.text.dialog, 500); await iss.selectOption({label: await iss.locator('option').evaluateAll((os) => os.map((q) => q.text.trim()).find((q) => /^Vol/.test(q)))}); await page.getByRole('dialog').filter({has: iss}).getByRole('button', {name: 'Save', exact: true}).last().click(); }
                    await body.last().waitFor({timeout: T}); await idle(page); await sleep(800); const x = await snap(`${name}-window`); o.window = flat(await body.last().innerText(), 900); o.warnings = await body.last().locator('li').allInnerTexts(); o.buttons = (await body.last().getByRole('button').allInnerTexts()).map((y) => flat(y, 40)); o.dialog = flat(x.text.dialog, 900); return o;
                };
                const publish = async (C, s, name) => { const w = page.waitForResponse((r) => /\/publish$/.test(new URL(r.url()).pathname), {timeout: T}).catch(() => ({status: () => null})); await page.locator('.pkpWorkflow__publishModal').last().getByRole('button', {name: /^(Publish|Schedule For Publication|Post)$/}).click(); const r = await w; await idle(page); await sleep(1200); await snap(`${name}-published`); return {status: r.status(), controls: (await page.locator('[data-cy="workflow-controls-right"] button:visible').allInnerTexts()).map((x) => flat(x, 40))}; };
                await step('control-no-agency', async () => { const C = await mkCtx('w', spec); const s = await mkSub(C, 'K4 control', draft); await as(C.u('mg'), C); return openWindow(C, s, 'control'); });
                await step('crossref-nothing-set', async () => {
                    const C = await mkCtx('x', {...spec, ...xref()}); const s = await mkSub(C, 'K4 missing', draft); await as(C.u('mg'), C); const S = new DoiSettings(page, C.path); const o = {never: await openWindow(C, s, 'never')};
                    for (const [k, i] of [['copyediting', 0], ['publication', 1]]) { await S.goto('Setup'); await S.creationTimeSelect().selectOption({index: i}); o[`${k} saved`] = (await save(S, S.setup)).status; o[k] = await openWindow(C, s, k); }
                    await S.goto('Setup'); await S.creationTimeSelect().selectOption({index: 2}); await save(S, S.setup); o.last = await openWindow(C, s, 'last'); o.published = await publish(C, s, 'last'); await as(null); o.reader = {status: await go(u(C, `/${isOJS ? 'article' : 'preprint'}/view/${s.id}`)), title: await page.title()}; await snap('reader-no-doi'); await as(C.u('mg'), C); o.dois = await controls(C, 'published-without-dois'); return o;
                });
                await step('reader', async () => {
                    const C = await mkCtx('y', {doiPrefix: PREFIX, ...issues, ...xref(), ...identity}); const s = await mkSub(C, 'K4 reader', {published: true, ...issue, ...galley, citationsRaw: refs}).catch(async (e) => { facts('reader.seed', flat(e.message, 300)); return mkSub(C, 'K4 reader', {published: true, ...issue, ...galley}); }); await as(C.u('mg'), C);
                    const D = new DoisPage(page, C.path); await D.goto(); await D.runBulk('Mark DOIs Registered', [s.id]); const o = {dois: await controls(C, 'registered')};
                    const view = async (name) => { const reqs = []; const lis = (r) => { if (/crossref|crossmark|datacite/i.test(r.url())) reqs.push(r.url()); }; page.on('request', lis); const st = await go(u(C, `/${isOJS ? 'article' : 'preprint'}/view/${s.id}`)); page.off('request', lis); await snap(name); return {status: st, ...(await page.evaluate(() => { const t = (x) => (x ? x.textContent.replace(/\s+/g, ' ').trim() : null); const side = document.querySelector('.entry_details'); return {side: side ? [...side.children].map((c) => `${c.className}: ${t(c).slice(0, 80)}`) : null, main: [...(document.querySelector('.main_entry')?.children || [])].map((c) => `${c.className}: ${t(c).slice(0, 160)}`), doi: t(document.querySelector('.item.doi')), words: (document.body.innerHTML.match(/crossmark|cited[- ]?by|crossref/gi) || [])}; })), requests: reqs}; };
                    await as(null); o.visitor = await view('reader-visitor'); await as(C.u('mg'), C); o.manager = await view('reader-manager');
                    if (isOJS) { await page.goto('about:blank'); await W(C).gotoEditorial(s.id, {menuKey: 'publication_citations'}); await idle(page); await sleep(1200); const x = await snap('references'); o.references = flat(x.text.dialog, 900); } return o;
                });
            }

            // ==================================================================== tools
            if (part === 'tools') {
                const roster = isOPS ? [['mg', ['manager']], ['se', ['sectionEditor']], ['au', ['author']], ['rd', ['reader']], ['eb', ['editorialBoardMember']]] : [['mg', ['manager']], ['ed', ['editor']], ['pe', ['productionEditor']], ['se', ['sectionEditor']], ['ce', ['copyeditor']], ['fu', ['funding']], ['rv', ['externalReviewer']], ['au', ['author']], ['rd', ['reader']], ...(isOJS ? [['sm', ['subscriptionManager']]] : [])];
                const C = await mkCtx('l', {doiPrefix: PREFIX, customRoles: [{key: 'cm', level: 'manager', name: 'Custom Manager', abbrev: 'CuM'}]}, [...roster, ['cm', ['cm']]]).catch(async (e) => { facts('seed', flat(e.message, 300)); return mkCtx('l', {doiPrefix: PREFIX}, roster); });
                const S = new DoiSettings(page, C.path); await as(C.u('mg'), C);
                const listed = async (c, name) => { await go(u(c, '/management/tools#importexport')); await sleep(600); const l = await page.locator('main a[href*="importexport/plugin/"]').evaluateAll((as) => as.map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href').replace(/^.*\/index\.php/, ''), item: a.closest('li')?.innerText.replace(/\s+/g, ' ').trim().slice(0, 200)}))); await snap(name); return l; };
                const read = async (href, name) => { const status = await go(app.url(`/index.php${href}`)); await sleep(500); const s = await snap(name); return {status, title: await page.title(), h1: await page.locator('h1').evaluateAll((hs) => hs.filter((h) => h.getClientRects().length || h.closest('main')).map((h) => `[${h.className}] ${h.innerText.trim()}`)), crumbs: (await page.locator('.app__breadcrumbs, nav[aria-label*="readcrumb"], .pkp_breadcrumbs').allInnerTexts()).map((x) => flat(x, 150)), main: flat(s.text.main, 300), links: await page.locator('main a:visible').evaluateAll((a) => a.map((x) => `${x.innerText.trim()} → ${x.getAttribute('href')} [${x.target}]`).slice(0, 12))}; };
                const agencyTool = (l) => /Crossref|Datacite/i.test(l.href);
                let L = [];
                await step('list', async () => { L = await listed(C, 'import-export'); return L; });
                for (const l of L) await step(`page ${l.href.split('/').pop()}`, async () => { const o = await read(l.href, `page-${l.href.split('/').pop()}`); if (!agencyTool(l)) return {title: o.title, h1: o.h1, crumbs: o.crumbs}; o.follow = []; for (const a of ['DOI management', 'DOI settings']) { await go(app.url(`/index.php${l.href}`)); const k = page.locator('main').getByRole('link', {name: a, exact: true}); if (!(await k.count())) { o.follow.push(`${a}: no link`); continue; } await k.click(); await page.waitForLoadState(); await idle(page); await sleep(1500); await snap(`follow-${a}`); o.follow.push({a, url: strip(page.url()), h1: flat(await page.locator('main h1').first().innerText().catch(() => null), 60), tabs: (await page.locator('main [role="tab"][aria-selected="true"]:visible').allInnerTexts()).map((x) => flat(x, 40))}); } return o; });
                await step('plugin-rows', async () => { await go(u(C, '/management/settings/website#plugins')); await sleep(1500); const rows = page.locator('tr.gridRow').filter({hasText: /Crossref|DataCite/i}); const o = {rows: []}; const k = await rows.count(); for (let i = 0; i < k; i++) { const r = rows.nth(i); const id = await r.getAttribute('id'); const show = r.locator('a.show_extras'); const x = {text: flat(await r.innerText(), 200), checked: await r.locator('input[type=checkbox]').evaluateAll((c) => c.map((y) => `${y.checked}${y.disabled ? ' (grey)' : ''}`))}; if (await show.count()) { await show.click(); await sleep(400); x.actions = await page.locator(`tr[id="${id}-control-row"] a:visible, #${id} + tr.row_controls a:visible`).evaluateAll((a) => a.map((y) => `${y.innerText.trim()} → ${(y.getAttribute('href') || '').replace(/^.*\/index\.php/, '')}`)); } o.rows.push(x); } await snap('plugin-rows');
                    const link = page.getByRole('link', {name: 'Import/Export Data', exact: true}); o.pressed = []; const m = await link.count(); for (let i = 0; i < m; i++) { const a = link.nth(i); if (!(await a.isVisible()) || !/Crossref|Datacite/i.test((await a.getAttribute('href')) || '')) continue; const pop = page.context().waitForEvent('page', {timeout: 3000}).catch(() => null); await a.click(); const p = (await pop) || page; await p.waitForLoadState(); await sleep(800); o.pressed.push({url: strip(p.url()), main: flat(await p.locator('main').innerText().catch(() => null), 200)}); break; } return o; });
                if (!isOMP) for (const id of ['crossrefplugin', ...(isOJS ? ['dataciteplugin'] : [])]) await step(`with ${id} on`, async () => { const o = {plugin: (await setPlugin(S, id, true)).notices, list: (await listed(C, `list-${id}-on`)).map((x) => x.text)}; const l = L.find((x) => new RegExp(id.replace('plugin', ''), 'i').test(x.href)); if (l) { o.page = await read(l.href, `page-${id}-on`); await S.goto('Registration'); await pick(S, id === 'crossrefplugin' ? 'Crossref' : 'DataCite'); if (id === 'crossrefplugin') await fill(S, DEP); o.save = (await save(S)).status; o.pageChosen = await read(l.href, `page-${id}-chosen`); } return o; });
                await step('dois-off', async () => { if (isOMP) return 'no agency page'; await S.goto('Setup'); await S.enableBox().uncheck(); const o = {save: (await save(S, S.setup)).status}; const l = L.find(agencyTool); await go(app.url(`/index.php${l.href}`)); o.main = flat(await page.locator('main').innerText(), 200); await page.locator('main').getByRole('link', {name: 'DOI management', exact: true}).click(); await idle(page); await sleep(800); o.landed = strip(page.url()); o.body = flat(await page.locator('main, body').first().innerText(), 200); await snap('dois-off-link'); await S.goto('Setup'); await S.enableBox().check(); await save(S, S.setup); return o; });
                await step('roles', async () => { const o = {}; const href = isOMP ? null : L.find(agencyTool).href; for (const who of ['admin', ...roster.map((r) => r[0]), 'cm']) { try { await as(who === 'admin' ? 'admin' : C.u(who), C); } catch (e) { o[who] = 'no such user'; continue; } const st = await go(href ? app.url(`/index.php${href}`) : u(C, '/management/tools')); o[who] = {status: st, url: strip(page.url()).slice(0, 160), body: flat(await page.locator('main, body').first().innerText().catch(() => ''), 160)}; await snap(`role-${who}`); } await as(null); const st = await go(href ? app.url(`/index.php${href}`) : u(C, '/management/tools')); o.visitor = {status: st, url: strip(page.url()).slice(0, 120)}; return o; });
                await step('publicknowledge', async () => { await as('manager.maya', app.contextPath); const l = await listed(app.contextPath, 'pk-import-export'); const o = {list: l.map((x) => x.text)}; const a = l.find(agencyTool); if (a) o.page = await read(a.href, 'pk-page'); return o; });
                await step('cli', async () => { const r = cli(app, 'tools/importExport.php', ['list']); return {code: r.code, out: flat(r.stdout, 800), err: flat(r.stderr, 300)}; });
            }

            // ==================================================================== sched
            if (part === 'sched') {
                const task = (args) => { const r = spawnSync('php', ['lib/pkp/tools/scheduler.php', ...args], {cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: path.isAbsolute(app.configFile) ? app.configFile : path.resolve(process.cwd(), app.configFile), COLUMNS: '160'}, encoding: 'utf8', timeout: 180_000}); const c = (s) => flat(String(s || '').replace(/\x1b\[[0-9;]*m/g, ''), 2500); return {code: r.status, out: c(r.stdout), err: c(r.stderr).slice(0, 400)}; };
                await step('list', async () => { const r = spawnSync('php', ['lib/pkp/tools/scheduler.php', 'list'], {cwd: app.root, env: {...process.env, PKP_CONFIG_FILE: path.isAbsolute(app.configFile) ? app.configFile : path.resolve(process.cwd(), app.configFile), COLUMNS: '160'}, encoding: 'utf8'}); return {code: r.status, lines: String(r.stdout).replace(/\x1b\[[0-9;]*m/g, '').split('\n').map((l) => l.replace(/\.{2,}/g, ' ').replace(/\s+/g, ' ').trim()).filter(Boolean)}; });
                if (!isOMP) {
                    const refs = 'Okafor, A. (2020). Puffins of the north. Journal of Birds, 3(2), 10-20.\nTanaka, B. (2021). Kiwi nights. Nature, 5(1), 1-9.';
                    const mk = async (key, extra, sub = {}) => { const C = await mkCtx(key, {doiPrefix: PREFIX, ...xref(), ...identity, ...extra}); C.pub = await mkSub(C, 'K4 published', {published: true, ...sub}); C.draft = await mkSub(C, 'K4 draft', isOJS ? {decisions: ['skipExternalReview']} : {}); return C; };
                    const on = await mk('e', {automaticDoiDeposit: true}, {citationsRaw: refs}); const offC = await mk('f', {});
                    // a journal of A19: every kind reads unticked, "Automatic Deposit" on
                    const X = await mkCtx('g', {doiPrefix: PREFIX, enabledDoiTypes: isOJS ? ['publication', 'representation', 'issue'] : ['representation', 'publication'], ...plug('crossrefplugin'), ...identity}); X.pub = await mkSub(X, 'K4 broken', {published: true});
                    const own = await ownServer(fleet); app = own.app;
                    try {
                        await browse(); const status = (C) => sql(app, `select s.submission_id || ': ' || coalesce(d.doi, '-') || ' status ' || coalesce(d.status::text, '-') from submissions s join publications p on p.publication_id=s.current_publication_id left join dois d on d.doi_id=p.doi_id where s.context_id=${C.id} order by 1`).split('\n');
                        const jobs = () => sql(app, 'select count(*) from jobs');
                        await step('break', async () => { await as(X.u('mg'), X); const S = new DoiSettings(page, X.path); await S.goto('Registration'); await pick(S, 'Crossref'); await fill(S, DEP); await S.automaticDepositBox().check(); const r = await save(S); return {status: r.status, stored: stored(X, 'enabledDoiTypes'), kinds: await kinds(S), dois: await controls(X, 'broken-dois')}; });
                        await step('auto-box', async () => { await as(on.u('mg'), on); const S = new DoiSettings(page, on.path); await S.goto('Registration'); await snap('auto-ticked'); const o = {values: values(await form(S.registration)), before: await controls(on, 'auto-before')}; return o; });
                        const list = () => { const r = task(['list']); return [...new Set(r.out.match(/(?:PKP|APP)\\[A-Za-z\\]+/g) || [])]; };
                        await step('deposit-by-name', async () => { const o = {before: {on: status(on), off: status(offC), broken: status(X), jobs: jobs()}}; o.run = task(['test', '--name=PKP\\task\\DepositDois']); o.after = {on: status(on), off: status(offC), broken: status(X), jobs: jobs()}; return o; });
                        await step('after-deposit', async () => { await as(on.u('mg'), on); return controls(on, 'auto-after'); });
                        await step('other-tasks', async () => { const o = {}; for (const t of list().filter((x) => !/DepositDois|UpdateIPGeoDB|UpdateRor|StatisticsReport|Reminder|OpenAccess|Expiry/.test(x))) { const r = task(['test', `--name=${t}`]); o[t] = `${r.code} ${r.out.slice(0, 200)} ${r.err.slice(0, 160)}`; } o.after = {on: status(on), off: status(offC), broken: status(X), jobs: jobs()}; return o; });
                        await step('jobs-run', async () => { const o = {}; for (let i = 0; i < 4; i++) { const r = cli(app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); o[i] = `${r.code} ${flat(r.stdout, 500)}`; if (jobs() === '0') break; await sleep(6000); } o.after = {on: status(on), off: status(offC), broken: status(X), jobs: jobs()}; o.dois = await controls(on, 'auto-after-jobs'); return o; });
                        if (isOJS) await step('references', async () => { const o = {rows: sql(app, `select raw_citation from citations where publication_id=${on.pub.pub} order by seq`).split('\n')}; await as(null); await go(u(on, `/article/view/${on.pub.id}`)); o.page = flat(await page.locator('.item.references').innerText().catch(() => null), 500); await snap('references-reader'); return o; });
                    } finally { await close().catch(() => {}); close = async () => {}; await own.close(); app = fleet; }
                }
            }
        } finally {
            await close().catch(() => {});
        }
    }
});
