// U52 on stable-3_5_0, claim check chunk K1: Settings › Distribution › "Payments" (its boxes, what "Save" keeps, the ways out), who
// reaches it, what "set up" means on the other screens, the method serving every payment, and the absences on a press and a server
// (spec lines/stable-3_5_0/docs/specs/U52-payments-and-apcs.md: Purpose, Actors, Fields "Payments" tab, Rules 1 to 3, Settings 1 to 5
// and 10; register A5 A12 OMP1; notes v1 v5).
//
// One script, no state file: every part seeds its own scratch contexts (tag prefix u52ca). PART= one or more, comma separated
// (default: every part the app has):
//   tab     OJS OMP  Fields; Rule 1; v1, the first half of v5; A12, OMP1; unsaved changes and the ways out
//   create  OJS OMP  the tab on a journal or press made on "Create Journal" / "Create Press"
//   roles   OJS OMP  Actors rows 1 and 2, one account per role, the Site Administrator as manager, a manager-level role without
//                    "Permit changes to Settings", signed out
//   siteadmin OJS OMP  the same rows and the "Payments" menu (row 4) as the Site Administrator with Reader alone in the context
//   record  OJS      Actors rows 3, 4, 5, 7; Purpose (request, record, publish); Setting 10
//   set     OJS      Rules 2, 3; Settings 1 to 5; the second half of v5; A5: one journal walked through every state of the tab
//   stats   OJS      A12 with institutional statistics on, on a server of the script's own (kit ownServer(); the lock is held for the
//                    seeding and the copy only)
//   absent  OMP OPS  the absence paragraph
// The script takes the app's shared lock itself and gives it up between screens every HOLD seconds, so it is NOT wrapped in
// bin/app-lock.sh. Each part twice, PROBE_RUN=s1 then s2 (parts side by side through bin/par.sh):
//   PART=tab PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U52-stable-3_5_0 PROBE_AGENT=ccK1 \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U52-stable-3_5_0/K1/k1.js
// Facts: k1-facts-<part>-<run>-<app>.json; each screen k1-<part>-<label>-<run>-<app>.json / .png.
// Database reads and the two fixtures written to the script's own server are evidence only. No assertions: the script records, the reader judges.
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, signOut, shot, record, loc, note, idle, tag, sql, ownServer} = kit;

const ROOT = path.resolve(__dirname, '../../../../../../..');
const HOLD = 150;
const T = 45_000;
const RUN = process.env.PROBE_RUN || 's1';
const PARTS = process.env.PART ? process.env.PART.split(',') : null;
const HAS = {ojs: ['tab', 'create', 'roles', 'siteadmin', 'record', 'set', 'stats'], omp: ['tab', 'create', 'roles', 'siteadmin', 'absent'], ops: ['absent']};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 900) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u).replace(/^https?:\/\/[^/]+(\/index\.php)?/, '');
const PAYNAV = /^(Payments|Institutions)$/;

let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    if (holder) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
async function screen(p) { const s = await kit.screen(p); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; }

kit.forEachApp(async (fleet) => {
    appName = fleet.name; await take();
    const isOJS = fleet.name === 'ojs', isOMP = fleet.name === 'omp', isOPS = fleet.name === 'ops';
    const pages = path.join(ROOT, 'lines/stable-3_5_0/shared/playwright/pages');
    const {HostedJournalsPage} = require(path.join(pages, 'HostedJournalsPages.js'));
    const {WorkflowPaymentsMenu} = require(path.join(pages, 'PaymentsPages.js'));
    const {PublishScreen} = isOJS ? require(path.join(ROOT, 'lines/stable-3_5_0/apps/ojs/playwright/pages/PublishSchedulePages.js')) : {};

    for (const part of (PARTS || HAS[fleet.name]).filter((x) => HAS[fleet.name].includes(x))) {
        const app = {...fleet}; // `stats` points it at its own server
        let own = null, mgr = null, page = null;
        const facts = {}, dialogs = [], paths = [];
        const fact = (k, v) => { facts[k] = v; record(`k1-facts-${part}`, facts); console.log(`[k1 ${RUN} ${fleet.name} ${part}] ${k}`, JSON.stringify(v).slice(0, 400)); };
        const u = (c, p) => app.url(`/index.php/${c}${p}`);
        async function open() {
            mgr = await launch(app); page = mgr.page;
            page.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
        }
        async function snap(name) { let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), screenError: flat(e.message, 300)}; } record(`k1-${part}-${name}`, s); await shot(page, `k1-${part}-${name}`).catch(() => {}); return s; }
        async function step(name, fn) {
            const t0 = Date.now();
            try { const r = await fn(); if (r !== undefined) fact(name, r); } catch (e) { fact(`${name} FAILED`, flat(e.stack || e.message, 900)); await snap(`err-${name}`.replace(/\W+/g, '-')); }
            console.log(`[k1 ${part}] ${name}: ${Math.round((Date.now() - t0) / 1000)} s`);
        }
        let who = null;
        async function as(user, c) { if (user && who === `${user}@${c}`) return; if (user) await signIn(page, user, {contextPath: c}); else await signOut(page).catch(() => {}); await idle(page); who = user ? `${user}@${c}` : null; }
        const go = async (c, p) => { const chain = []; const f = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${rel(r.url())}`); } catch { /* a closed frame */ } }; page.on('response', f); await page.goto('about:blank'); await page.goto(u(c, p)).catch((e) => chain.push(flat(e.message, 160))); await idle(page); page.off('response', f); return chain; };
        const db = (q) => sql(app, q);
        const CT = app.contextTables;
        const ctxId = (c) => db(`select ${CT.id} from ${CT.table} where path='${c}'`).trim();
        /** The tab's rows as stored: the context's own three and the two methods'. */
        const stored = (c) => ({context: db(`select setting_name||'='||coalesce(setting_value,'NULL') from ${CT.settings} where ${CT.id}=${ctxId(c)} and setting_name in ('paymentsEnabled','currency','paymentPluginName') order by 1`).split('\n').filter(Boolean),
            methods: db(`select plugin_name||'.'||setting_name||'='||coalesce(setting_value,'NULL') from plugin_settings where context_id=${ctxId(c)} and plugin_name in ('manualpayment','paypalpayment') and setting_name in ('manualInstructions','testMode','accountName','clientId','secret') order by 1`).split('\n').filter(Boolean)});

        // ------------------------------------------------------------------------ the side menu
        const nav = () => page.evaluate(() => { const n = document.querySelector('nav[aria-label="Site Navigation"]'); return n ? [...n.querySelectorAll('a')].map((a) => a.innerText.replace(/\s+/g, ' ').trim() || a.textContent.replace(/\s+/g, ' ').trim()).filter((x) => x && !/^\d/.test(x)) : null; }).catch(() => null);
        const payNav = async () => { const n = await nav(); return n && n.filter((x) => PAYNAV.test(x)); };
        const navLink = (name) => page.getByRole('navigation', {name: 'Site Navigation'}).locator('a').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).first();

        // ------------------------------------------------------------------------ the tab
        const pane = () => page.locator('#payments').first();
        const F = {on: () => pane().locator('input[name="paymentsEnabled"]'), cur: () => pane().locator('select[name="currency"]'), plug: () => pane().locator('select[name="paymentPluginName"]'), text: () => pane().locator('textarea[name="manualInstructions"]'),
            test: () => pane().locator('input[name="testMode"]'), acc: () => pane().locator('input[name="accountName"]'), cid: () => pane().locator('input[name="clientId"]'), sec: () => pane().locator('input[name="secret"]')};
        const tabNames = () => page.locator('[role="tablist"]').first().locator('[role="tab"]').allInnerTexts().then((a) => a.map((x) => x.trim())).catch(() => []);
        async function pressTab() { const b = page.locator('#payments-button'); if (await b.count()) { await b.click(); await idle(page); await wait(500); } }
        async function openTab(c) { await go(c, '/management/settings/distribution'); const t = await tabNames(); await pressTab(); return t; }
        /** The tab as it stands: headings, each visible control with its label and value, the buttons, what it says. */
        const read = () => pane().evaluate((root) => {
            const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const vis = (e) => e.getClientRects().length > 0;
            const o = {groups: [...root.querySelectorAll('.pkpFormGroup__heading')].filter(vis).map((h) => f(h.innerText)), controls: [], text: undefined};
            for (const i of root.querySelectorAll('input:not([type=hidden]):not([type=submit]), select, textarea')) {
                if (!vis(i)) continue;
                const field = i.closest('.pkpFormField'); const l = (i.id && root.querySelector(`label[for="${i.id}"]`)) || i.closest('label'); const legend = field && field.querySelector('legend');
                const c = {name: i.name, type: i.type, label: f(l && l.innerText), legend: legend ? f(legend.innerText) : undefined, group: f((i.closest('.pkpFormGroup') || root).querySelector('.pkpFormGroup__heading')?.innerText), required: i.required || i.getAttribute('aria-required') === 'true'};
                if (i.tagName === 'SELECT') { const names = [...i.options].map((x) => f(x.textContent)); c.chosen = i.selectedIndex < 0 ? '(none)' : `${names[i.selectedIndex]} [${i.value}]`; c.options = names.length > 6 ? `${names.length}: ${names.slice(0, 3).join(', ')} … ${names.slice(-2).join(', ')}` : names; c.emptyLine = [...i.options].some((x) => !f(x.textContent) || x.value === ''); } else c.value = i.type === 'checkbox' ? i.checked : i.value;
                o.controls.push(c);
            }
            o.buttons = [...root.querySelectorAll('button')].filter(vis).map((b) => `${f(b.innerText)}${b.disabled ? ' (greyed)' : ''}`); o.status = [...root.querySelectorAll('[role=status], .pkpFormPage__status, .pkpFieldError, .pkpFormPage__error')].filter(vis).map((e) => f(e.innerText)).filter(Boolean); o.asterisk = root.innerText.includes('*');
            return o;
        }).catch((e) => ({err: flat(e.message, 200)}));
        const values = (t) => Object.fromEntries((t.controls || []).map((c) => [c.name, c.chosen !== undefined ? c.chosen : c.value]));
        async function save(name) {
            const w = page.waitForResponse((r) => /\/api\/v1\/_payments/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await pane().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w;
            const saved = await pane().locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).then(() => true, () => false);
            const o = {status: r.status(), sent: flat(r.request().postData(), 700), saved, tab: await read()}; await idle(page); o.menu = await payNav(); o.notices = (await snap(name)).notices; return o;
        }
        async function fill({on, currency, plugin, text, acc, cid, sec, test}) {
            if (on !== undefined) { if (on) await F.on().check(); else if (await F.on().isChecked()) { await F.on().uncheck(); } await wait(300); }
            if (currency) await F.cur().selectOption({label: currency}); if (plugin) await F.plug().selectOption({label: plugin}); if (text !== undefined) await F.text().fill(text);
            if (acc !== undefined) await F.acc().fill(acc); if (cid !== undefined) await F.cid().fill(cid); if (sec !== undefined) await F.sec().fill(sec); if (test !== undefined) await F.test().setChecked(test); await wait(200);
        }
        /** Fill, "Save", then read the tab again on a fresh load. */
        async function set(c, name, f) { await openTab(c); await fill({...(f.on === false ? {} : {on: true}), ...f, on: undefined, ...(f.on === false ? {} : {on: true})}); if (f.on === false) { await F.on().uncheck(); await wait(300); } const s = await save(`${name}-saved`); await openTab(c); const r = await read(); await snap(`${name}-reloaded`); return {status: s.status, saved: s.saved, menuSamePage: s.menu, afterReload: values(r), menu: await payNav(), stored: stored(c)}; }

        // ------------------------------------------------------------------------ the other screens
        async function workflow(c, id, name, {author = false} = {}) {
            await go(c, `/dashboard/${author ? 'mySubmissions' : 'editorial'}?workflowSubmissionId=${id}`);
            await page.waitForFunction(() => { const d = [...document.querySelectorAll('[role=dialog]')].filter((e) => e.getClientRects().length)[0]; return d && !/Loading/.test(d.innerText) && d.innerText.length > 80; }, null, {timeout: 15_000}).catch(() => {});
            await idle(page); await wait(600); const s = await snap(name); const h = page.locator('[data-cy="sidemodal-header"]').first();
            const o = {at: rel(page.url()).replace(/&currentViewId=.*/, '')}; o.header = (await h.locator('button:visible, a:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 60)).filter(Boolean);
            const err = page.getByRole('dialog', {name: 'Error', exact: true}); if (await err.count()) o.error = flat(await err.first().innerText(), 200); else if (!o.header.length) o.says = flat((s.text && (s.text.dialog || s.text.main)) || '', 200);
            o.payments = o.header.includes('Payments'); return o;
        }
        /** The decision buttons offered, and the first page of the named ones; nothing is recorded. */
        async function decisions(c, id, name, labels) {
            const o = {}; for (const l of labels) {
                const w = await workflow(c, id, `${name}-wf`); const b = page.locator('[role="dialog"]:visible').first().getByRole('button', {name: l, exact: true}).first();
                if (!(await b.count())) { o[l] = `no such button; header ${w.header.join(', ')}`; continue; }
                await b.click(); await page.waitForURL(/\/decision\//, {timeout: T}).catch(() => {}); await idle(page); await wait(700); await snap(`${name}-${l.replace(/\W+/g, '-')}`);
                o[l] = {h1: (await page.locator('h1:visible').allInnerTexts()).map((x) => flat(x, 120)), options: (await page.locator('main label:visible, .app__page label:visible').filter({has: page.locator('input[type=radio]')}).allInnerTexts()).map((x) => flat(x, 120))};
            } return o;
        }
        async function acceptAndRequest(c, id, button, name, choice = null) {
            await workflow(c, id, `${name}-wf`); await page.locator('[role="dialog"]:visible').first().getByRole('button', {name: button, exact: true}).first().click(); await page.waitForURL(/\/decision\//, {timeout: T}); await idle(page); await wait(700); await snap(`${name}-page1`);
            const o = {h1: flat(await page.locator('h1:visible').first().innerText()), options: (await page.locator('label:visible').filter({has: page.locator('input[type=radio]')}).allInnerTexts()).map((x) => flat(x, 120))}; if (choice) await page.getByRole('radio', {name: choice}).check();
            const rec = page.getByRole('button', {name: 'Record Decision', exact: true}); for (let i = 0; i < 6 && !(await rec.isVisible().catch(() => false)); i++) { await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: T}).catch(() => {}); await page.getByRole('button', {name: 'Continue', exact: true}).first().click(); await idle(page); await wait(900); }
            await page.locator('.composer__loadingTemplateMask').first().waitFor({state: 'hidden', timeout: T}).catch(() => {}); const w = page.waitForResponse((r) => /\/decisions/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await rec.click(); o.status = (await w).status(); await idle(page); await wait(900); o.done = flat((await snap(`${name}-recorded`)).text.dialog, 260); return o;
        }
        const mail = async (to, subject, since) => { try { const m = await app.mail.find({to, subject, since, timeoutMs: 25_000}); const x = await app.mail.fullMessage(m.ID); const link = ((x.HTML || '').match(/href="([^"]*payment\/pay\/\d+[^"]*)"/) || [])[1]; return {n: await app.mail.count({to, subject, since}), from: `${x.From.Name} <${x.From.Address}>`, to: (x.To || []).map((y) => y.Address), subject: x.Subject, text: flat(x.Text, 700), link: link && rel(link)}; } catch (e) { return {none: flat(e.message, 160)}; } };
        /** A payment page (or whatever answers its address). */
        async function pay(c, link, name) { const chain = await go(c, link.replace(`/${c}`, '')); const s = await snap(name); const body = await page.locator('body').innerText().catch(() => ''); const m = page.locator('.page, .pkp_structure_main').first(); return {chain, title: await page.title(), h1: (await page.locator('h1:visible').allInnerTexts()).map((x) => flat(x, 100)), says: flat((await m.count()) ? await m.innerText() : body, 400), send: await page.getByRole('link', {name: 'Send notification of payment'}).count() + await page.getByRole('button', {name: 'Send notification of payment'}).count(), notices: s.notices}; }
        async function paymentsPage(c, tab, name) {
            const chain = await go(c, '/payments'); const o = {chain, tabs: [...new Set((await page.locator('.ui-tabs-nav a, [role="tab"] a').allInnerTexts().catch(() => [])).map((x) => x.trim()).filter(Boolean))]};
            if (tab) { const a = page.locator(`#subscriptionsTabs a[name="${tab}"]`).first(); if (await a.count()) { await a.click(); await idle(page); await wait(900); await idle(page); } else o.noTab = tab; } const s = await snap(name); if (!o.tabs.length) o.says = flat((s.text && s.text.main) || await page.locator('body').innerText(), 200); return o;
        }
        const typesForm = () => page.locator('#paymentTypesForm').first();
        async function saveTypes(c, vals, name) { const o = await paymentsPage(c, 'paymentTypes', `${name}-before`); if (o.noTab) return o; for (const [k, v] of Object.entries(vals)) await typesForm().locator(`input[name="${k}"]`).fill(String(v)); const w = page.waitForResponse((r) => /savePaymentTypes/.test(r.url()), {timeout: T}); await typesForm().getByRole('button', {name: 'Save', exact: true}).click(); o.status = (await w).status(); await idle(page); await wait(900); o.notices = (await snap(`${name}-saved`)).notices; return o; }
        const list = async (c, name) => { await paymentsPage(c, 'payments', name); const g = page.locator('.pkp_controllers_grid:visible').filter({has: page.locator('th', {hasText: 'Payment Type'})}).last(); return (await g.locator('tbody tr:visible').allInnerTexts().catch(() => ['(no list)'])).map((x) => flat(x, 160)); };
        /** The workflow's "Payments" menu, `label` chosen and saved by its own "Save". */
        async function recordFee(label, name) {
            const m = new WorkflowPaymentsMenu(page); await m.open(); await wait(400); const o = {options: (await m.optionLabels().allInnerTexts()).map((x) => flat(x, 40)), panel: flat(await m.content().innerText(), 120)}; for (const l of ['Waived', 'Paid', 'Unpaid']) if (await m.radio(l).isChecked()) o.arrivedOn = l;
            await m.radio(label).check(); const w = page.waitForResponse((r) => /_submissions\/\d+\/payment/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await m.saveButton().click(); o.saveStatus = (await w).status(); o.says = await m.savedStatus().waitFor({timeout: 8000}).then(() => 'Saved', () => null); await snap(name); return o;
        }
        const tasks = async (c, name) => { await go(c, '/dashboard/mySubmissions'); await page.getByRole('button', {name: /^Tasks/}).first().click(); await idle(page); await wait(1200); await idle(page); const s = await snap(name); return flat(s.text.dialog, 500); };
        const EXTRA = isOPS ? {sections: [{title: 'Preprints', abbrev: 'PRE'}]} : {};
        async function context(key, spec) { const t = `${tag(`u52ca${part.slice(0, 3)}`)}${key}`; const {users = [], ...rest} = spec; const r = await fleet.api.createContext({tag: t, ...EXTRA, context: {name: `K1 ${part} ${key}`, contactName: 'Pat Principal', contactEmail: `${t}pc@mail.test`}, ...rest, users: users.map(([k, role, more]) => ({username: k === 'admin' ? 'admin' : `${t}${k}`, roles: [].concat(role), ...(k === 'admin' ? {} : {givenName: k.toUpperCase(), familyName: 'Person'}), ...(more || {})}))}); paths.push(r.path || t); return {c: r.path || t, t, u: (k) => (k === 'admin' ? 'admin' : `${t}${k}`), id: r.contextId, issues: r.issues}; }
        const sub = async (j, key, spec = {}) => { const s = {...spec}; if (s.participants) s.participants = s.participants.map(([k, role, more]) => ({username: j.u(k), role, ...(more || {})})); const r = await fleet.api.createSubmission({tag: `${j.t}${key}`, context: j.c, submitter: j.u('au'), title: `Paper ${key}`, ...s}); return r.submissionId; };
        const SETUP = {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay by transfer.'};

        try {
            if (part !== 'stats') await open();
            // ================================================================================ tab
            if (part === 'tab') {
                let j; const M = 'Manual Fee Payment', P = 'Paypal Fee Payment';
                await step('seed', async () => { j = await context('', {users: [['mg', 'manager']]}); return {c: j.c, stored: stored(j.c)}; }); await as(j.u('mg'), j.c);
                await step('as it arrives', async () => { const tabs = await openTab(j.c); const o = {tabs, menu: await payNav(), tab: await read()}; await snap('fresh'); await F.on().check(); await wait(400); o.ticked = await read(); await snap('ticked'); await F.plug().selectOption({label: P}); o.withPaypal = (await read()).groups; await F.plug().selectOption({label: M}); o.withManual = (await read()).groups; return o; });
                await step('v5: Enable alone saved', async () => { await openTab(j.c); await F.on().check(); await wait(300); const o = {save: await save('v5-saved')}; await openTab(j.c); const r = await read(); await snap('v5-reloaded'); o.reload = values(r); o.emptyLines = r.controls.filter((x) => x.emptyLine !== undefined).map((x) => `${x.label}: ${x.emptyLine}`); o.menu = await payNav(); o.stored = stored(j.c); return o; });
                if (isOJS) await step('menu entries pressed, method not set up', async () => { const o = {}; for (const n of ['Payments', 'Institutions']) { await navLink(n).click(); await page.waitForLoadState('load'); await idle(page); const s = await snap(`menu-${n}`); o[n] = {at: rel(page.url()), h1: (await page.locator('h1:visible').allInnerTexts()).map((x) => flat(x)), main: flat(s.text.main, 200)}; } return o; });
                await step('manual text saved, currency untouched', async () => { await openTab(j.c); await fill({plugin: M, text: 'Pay by transfer.\nSecond line.'}); const o = {save: await save('manual-saved')}; await openTab(j.c); o.reload = values(await read()); await snap('manual-reloaded'); o.stored = stored(j.c); return o; });
                await step('v1: PayPal boxes', async () => { await openTab(j.c); await F.acc().click(); await page.keyboard.type('acc'); await F.cid().click(); await page.keyboard.type('cid'); await F.sec().click(); await page.keyboard.type('sec'); await F.test().check(); const typed = await read(); await snap('v1-typed'); const o = {typed: typed.controls.filter((x) => /Paypal/.test(x.group)).map((x) => `${x.legend || x.label} (${x.type}) = ${x.value}`), save: await save('v1-saved')}; await openTab(j.c); const r = await read(); await snap('v1-reloaded'); o.reload = r.controls.filter((x) => /Paypal/.test(x.group)).map((x) => `${x.legend || x.label} (${x.type}) = ${x.value}`); o.groups = r.groups; o.stored = stored(j.c); return o; });
                await step('Enable unticked and ticked, nothing saved', async () => { await openTab(j.c); const o = {before: values(await read())}; await F.on().uncheck(); await wait(400); o.unticked = values(await read()); await F.on().check(); await wait(400); o.again = values(await read()); await snap('toggled'); return o; });
                await step('currency chosen and changed', async () => { await openTab(j.c); await fill({currency: 'US Dollar'}); const o = {one: (await save('usd-saved')).status}; await openTab(j.c); o.usd = await read().then((r) => r.controls.find((x) => x.name === 'currency')); await fill({currency: 'Euro'}); o.two = (await save('euro-saved')).status; await openTab(j.c); o.euro = await read().then((r) => r.controls.find((x) => x.name === 'currency')); o.stored = stored(j.c); return o; });
                await step('Enable saved unticked with the hidden boxes changed', async () => {
                    await openTab(j.c); await fill({text: 'Changed while going.', acc: 'acc2', currency: 'US Dollar', plugin: P}); await F.on().uncheck(); await wait(300); const o = {save: await save('off-saved')}; await wait(10_000); o.menuTenSecondsLater = await payNav(); await snap('off-ten-seconds');
                    if (isOJS && o.menuTenSecondsLater.includes('Institutions')) { await navLink('Institutions').click(); await page.waitForLoadState('load'); await idle(page); await snap('off-institutions'); o.pressed = {at: rel(page.url()), h1: (await page.locator('h1:visible').allInnerTexts()).map((x) => flat(x)), menu: await payNav()}; }
                    await openTab(j.c); o.afterReload = {tab: values(await read()), menu: await payNav()}; await snap('off-reloaded'); await F.on().check(); await wait(400); o.ticked = values(await read()); await snap('off-ticked-again'); o.stored = stored(j.c); return o;
                });
                await step('off a second time, then the page reloaded', async () => { await openTab(j.c); await F.on().check(); const o = {on: (await save('on2-saved')).menu}; o.fullMenuOn = await nav(); await F.on().uncheck(); o.off = (await save('off2-saved')).menu; await page.reload(); await idle(page); o.reloaded = await payNav(); await snap('off2-reloaded'); await go(j.c, '/dashboard/editorial'); o.otherPage = await payNav(); return o; });
                await step('on again', async () => (await set(j.c, 'on3', {plugin: M})));
                const dirty = async (blur) => { await openTab(j.c); await F.text().click(); await page.keyboard.press('Control+End'); await page.keyboard.type(' UNSAVED'); if (blur) await F.text().blur(); return dialogs.length; };
                const back = async (n0, name) => { await idle(page); const o = {at: rel(page.url()), asked: dialogs.slice(n0), windows: await page.locator('[role="dialog"]:visible').count()}; await snap(name); await openTab(j.c); o.text = await F.text().inputValue(); return o; };
                for (const blur of [false, true]) { const b = blur ? 'left the box' : 'caret in the box';
                    await step(`unsaved, ${b}: another tab and back`, async () => { const n = await dirty(blur); await page.locator('#license-button').click(); await idle(page); await wait(400); await snap(`unsaved-tab-${blur}`); await page.locator('#payments-button').click(); await wait(400); const stayed = await F.text().inputValue(); return {stayed, ...(await back(n, `unsaved-tab-back-${blur}`))}; });
                    await step(`unsaved, ${b}: side menu`, async () => { const n = await dirty(blur); await navLink('Website').click(); await page.waitForURL(/settings\/website/, {timeout: T}); return back(n, `unsaved-side-${blur}`); });
                    await step(`unsaved, ${b}: reload`, async () => { const n = await dirty(blur); await page.reload(); return back(n, `unsaved-reload-${blur}`); });
                    await step(`unsaved, ${b}: the browser's Back`, async () => { await go(j.c, '/management/settings/website'); await navLink('Distribution').click(); await page.waitForURL(/settings\/distribution/, {timeout: T}); await idle(page); await pressTab(); await F.text().click(); await page.keyboard.press('Control+End'); await page.keyboard.type(' UNSAVED'); if (blur) await F.text().blur(); const n = dialogs.length; const o = {first: rel(page.url())}; await page.goBack(); await idle(page); o.back1 = rel(page.url()); if (/distribution/.test(o.back1)) { await page.goBack(); await idle(page); o.back2 = rel(page.url()); } return {...o, ...(await back(n, `unsaved-back-${blur}`))}; });
                }
                await step('Enter in "Account Name"', async () => { await openTab(j.c); const sent = []; const f = (r) => { if (r.method() !== 'GET') sent.push(`${r.method()} ${rel(r.url())}`); }; page.on('request', f); await F.acc().fill('entered'); await F.acc().press('Enter'); await wait(2500); await idle(page); page.off('request', f); const r = await read(); await snap('enter'); await openTab(j.c); return {sent, status: r.status, afterReload: values(await read()).accountName}; });
                await loc(page, 'Payments tab: the tab\'s "Save"', pane().getByRole('button', {name: 'Save', exact: true})); await loc(page, 'side menu: "Distribution"', navLink('Distribution'));
            }
            // ================================================================================ create
            if (part === 'create') {
                const c = `${tag('u52cacre')}`;
                await step('created on screen', async () => { await as('admin', 'index'); const h = new HostedJournalsPage(page, isOJS ? {hosted: 'Hosted Journals', table: 'Journals', create: 'Create Journal'} : {hosted: 'Hosted Presses', table: 'Presses', create: 'Create Press'}); await h.goto(); const f = await h.openCreate(); await f.type(f.title(), `Made ${c}`); await f.type(f.initials(), 'MFK'); await f.type(f.path, c); await f.country.selectOption('CA'); await f.type(f.contactName, 'Mia Made'); await f.type(f.contactEmail, `${c}@mail.test`); await f.languageBox('en').check(); await f.primaryChoice('en').check(); const r = await f.pressSave(); await idle(page); await wait(1500); paths.push(c); return {status: r.status()}; });
                await step('the tab', async () => { const o = {tabs: await openTab(c), menu: await payNav(), arrives: values(await read()), stored: stored(c)}; await snap('fresh'); await F.on().check(); await wait(400); const t = await read(); o.ticked = values(t); o.groups = t.groups; o.emptyLines = t.controls.filter((x) => x.emptyLine !== undefined).map((x) => `${x.label}: ${x.emptyLine}`); await snap('ticked'); return o; });
                await step('Enable alone saved', async () => { const s = await save('saved'); await openTab(c); return {status: s.status, sent: s.sent, menuSamePage: s.menu, reload: values(await read()), menu: await payNav(), stored: stored(c)}; });
            }
            // ================================================================================ roles
            if (part === 'roles' || part === 'siteadmin') {
                const LEVELS = isOJS ? [['mg', 'manager'], ['ed', 'editor'], ['pe', 'productionEditor'], ['sm', 'subscriptionManager'], ['se', 'sectionEditor'], ['ge', 'guestEditor'], ['ce', 'copyeditor'], ['ds', 'designer'], ['fc', 'funding'], ['ix', 'indexer'], ['le', 'layoutEditor'], ['mk', 'marketing'], ['pr', 'proofreader'], ['eb', 'editorialBoardMember'], ['au', 'author'], ['tr', 'translator'], ['rv', 'externalReviewer'], ['rd', 'reader']]
                    : [['mg', 'manager'], ['ed', 'editor'], ['pe', 'productionEditor'], ['se', 'sectionEditor'], ['ce', 'copyeditor'], ['ds', 'designer'], ['fc', 'funding'], ['ix', 'indexer'], ['le', 'layoutEditor'], ['mk', 'marketing'], ['pr', 'proofreader'], ['eb', 'editorialBoardMember'], ['au', 'author'], ['ve', 'volumeEditor'], ['ca', 'chapterAuthor'], ['tr', 'translator'], ['rv', 'externalReviewer'], ['ir', 'internalReviewer'], ['rd', 'reader']];
                let j, a, paper; const alone = part === 'siteadmin';
                await step('seed', async () => { const custom = {customRoles: [{key: 'desk', level: 'manager', name: 'Desk Manager', abbrev: 'DM'}], payments: {...SETUP, ...(isOJS ? {publicationFee: 50} : {})}}; if (alone) { a = await context('a', {users: [['mg', 'manager'], ['au', 'author'], ['admin', 'reader']], payments: custom.payments}); paper = await sub(a, 'one'); return a.c; } j = await context('', {...custom, users: [...LEVELS, ['dm', 'desk']]}); return j.c; });
                async function row(c, user, k, {press = false} = {}) {
                    await as(user, c); const o = {}; const chain = await go(c, '/management/settings/distribution'); const tabs = await tabNames(); await pressTab(); const box = await F.on().count(); await snap(`${k}-tab`); o.tab = box ? 'opens' : `${chain.slice(-1)} — ${flat(await page.locator('.page, main, body').first().innerText(), 140)}`; if (box) { o.tabs = tabs.join(', '); o.menu = await payNav(); }
                    if (box && press) { await F.text().fill(`Saved by ${k}`); const s = await save(`${k}-tab-saved`); o.save = `${s.status}, ${s.saved ? 'Saved' : 'no "Saved"'}`; await openTab(c); o.kept = await F.text().inputValue(); }
                    const p = await paymentsPage(c, null, `${k}-page`); o.page = p.tabs.length ? `opens: ${p.tabs.join(', ')}` : `${p.chain.slice(-1)} — ${flat(p.says, 140)}`; if (p.tabs.length) { o.pageMenu = await payNav(); if (press) { const t = await saveTypes(c, {publicationFee: 51}, `${k}-types`); o.types = {status: t.status, notices: (t.notices || []).map((n) => flat(typeof n === 'string' ? n : n.text, 100))}; o.list = await list(c, `${k}-list`); } } return o;
                }
                if (!alone) for (const [k] of [...LEVELS, ['dm'], ['admin']]) await step(k, () => row(j.c, k === 'admin' ? 'admin' : j.u(k), k, {press: ['mg', 'ed', 'pe', 'sm', 'dm', 'admin'].includes(k)}));
                if (!alone) await step('signed out', () => row(j.c, null, 'visitor'));
                if (alone) await step('Site Administrator with Reader alone', async () => {
                    const held = () => db(`select g.role_id from user_user_groups x join user_groups g using (user_group_id) where g.context_id=${ctxId(a.c)} and x.user_id=(select user_id from users where username='admin') and (x.date_end is null or x.date_end>now()) order by 1`).split('\n').filter(Boolean).join(',');
                    await as('admin', a.c); const o = {before: held()}; await go(a.c, '/management/settings/access'); const r = page.locator('table tr').filter({hasText: /\badmin\b/}).first(); await r.waitFor({timeout: T}); await r.locator('button').last().click(); await page.getByRole('menuitem', {name: 'Edit', exact: true}).first().click(); await page.waitForURL(/settings\/user\/\d+/, {timeout: T});
                    const m = page.locator('tr').filter({hasText: /manager/i}).filter({has: page.getByRole('button', {name: /Remove Role/i})}).first(); await m.waitFor({timeout: T}); await m.getByRole('button', {name: /Remove Role/i}).click(); await wait(600); const w = page.waitForResponse((x) => x.request().method() !== 'GET' && /\/api\/v1\//.test(x.url()), {timeout: T}); await page.locator('[role="dialog"]:visible').filter({hasText: /Remove Role/i}).last().getByRole('button', {name: /^Remove Role$/i}).click(); o.ended = (await w).status(); await wait(1200); o.after = held(); who = null;
                    // the "Error" window an account without an editorial role gets over the back office: noted once, then closed whenever it is in the way
                    const errors = []; const error = page.getByRole('dialog', {name: 'Error', exact: true}); await page.addLocatorHandler(error, async () => { errors.push(`${rel(page.url())}: ${flat(await error.first().innerText(), 200)}`); await error.first().getByRole('button', {name: 'OK', exact: true}).click(); });
                    await as('admin', a.c); await go(a.c, '/management/settings/distribution'); await snap('landed'); Object.assign(o, await row(a.c, 'admin', 'reader-alone', {press: true}));
                    const w2 = await go(a.c, `/dashboard/editorial?workflowSubmissionId=${paper}`); await wait(1500); const s2 = await snap('reader-alone-workflow'); o.workflow = `${w2.slice(-1)} — ${flat(s2.text.dialog || s2.text.main || await page.locator('body').innerText(), 200)}; "Payments" ${await page.locator('.pkpWorkflow__submissionPayments').count()}`; o.errors = [...new Set(errors)]; return o;
                });
            }
            // ================================================================================ record
            if (part === 'record') {
                const ASSIST = [['ce', 'copyeditor'], ['ds', 'designer'], ['fc', 'funding'], ['ix', 'indexer'], ['le', 'layoutEditor'], ['mk', 'marketing'], ['pr', 'proofreader']]; let j; const S = {}; const t0 = new Date();
                await step('seed', async () => {
                    j = await context('', {users: [['mg', 'manager'], ['ed', 'editor'], ['pe', 'productionEditor'], ['se', 'sectionEditor'], ['s2', 'sectionEditor'], ['sr', 'sectionEditor'], ['ge', 'guestEditor'], ...ASSIST, ['au', 'author'], ['a2', 'author'], ['rv', 'externalReviewer'], ['rd', 'reader']], issues: [{volume: 1, number: 1, year: 2026, published: true}], payments: {...SETUP, publicationFee: 50}});
                    const ALLP = [['se', 'sectionEditor'], ['sr', 'sectionEditor', {recommendOnly: true}], ['ge', 'guestEditor'], ...ASSIST, ['a2', 'author']]; const ED = [['se', 'sectionEditor'], ['sr', 'sectionEditor', {recommendOnly: true}], ['ge', 'guestEditor'], ['a2', 'author']];
                    S.start = await sub(j, 'start', {participants: ALLP}); S.review = await sub(j, 'review', {decisions: ['sendExternalReview'], participants: ALLP}); S.copy = await sub(j, 'copy', {decisions: ['skipExternalReview'], participants: ALLP}); S.prod = await sub(j, 'prod', {decisions: ['skipExternalReview', 'sendToProduction'], participants: ALLP});
                    S.skip = await sub(j, 'skip', {participants: ED}); S.accept = await sub(j, 'accept', {decisions: ['sendExternalReview'], participants: ED}); S.contact = await sub(j, 'contact', {participants: ED}); S.pub = await sub(j, 'pub', {decisions: ['skipExternalReview', 'sendToProduction'], participants: ED}); S.wai = await sub(j, 'wai', {decisions: ['skipExternalReview', 'sendToProduction'], participants: ED}); return {c: j.c, S};
                });
                for (const k of ['mg', 'ed', 'pe', 'admin', 'se', 'ge', 'sr', 's2']) await step(`accept pages: ${k}`, async () => { await as(j.u(k), j.c); return {...(await decisions(j.c, S.skip, `acc-${k}-skip`, ['Accept and Skip Review'])), ...(await decisions(j.c, S.accept, `acc-${k}-review`, ['Accept Submission']))}; });
                let n = 0; for (const k of ['mg', 'ed', 'pe', 'admin', 'se', 'sr', 'ge', ...ASSIST.map((x) => x[0]), 's2', 'rv', 'rd']) await step(`menu: ${k}`, async () => { await as(j.u(k), j.c); const o = {}; for (const st of ['start', 'review', 'copy', 'prod']) { const w = await workflow(j.c, S[st], `menu-${k}-${st}`); o[st] = w.payments ? `offered (${w.header.join(', ')})` : `not offered; ${w.error || w.header.join(', ') || w.says}`; if (w.payments && !o.pressed) o.pressed = {stage: st, ...(await recordFee(['Paid', 'Waived'][n++ % 2], `menu-${k}-saved`))}; } return o; });
                for (const k of ['au', 'a2']) await step(`menu: ${k}`, async () => { await as(j.u(k), j.c); const o = {}; for (const st of ['start', 'review', 'copy', 'prod']) o[st] = {own: (await workflow(j.c, S[st], `menu-${k}-${st}`, {author: true})).header, editorial: await workflow(j.c, S[st], `menu-${k}-${st}-editorial`)}; return o; });
                await step('the list after these records', async () => { await as(j.u('mg'), j.c); return list(j.c, 'list-menu'); });
                let link; await step('requested by the Section Editor', async () => { await as(j.u('se'), j.c); const o = await acceptAndRequest(j.c, S.skip, 'Accept and Skip Review', 'req-se'); for (const k of ['au', 'a2']) o[`mail ${k}`] = await mail(`${j.u(k)}@mail.test`, 'Payment Request Notification', t0); link = o['mail au'].link; await as(j.u('au'), j.c); o.tasksAu = await tasks(j.c, 'tasks-au'); await as(j.u('a2'), j.c); o.tasksA2 = await tasks(j.c, 'tasks-a2'); return o; });
                await step('requested by the Journal Manager', async () => { const t1 = new Date(); await as(j.u('mg'), j.c); const o = await acceptAndRequest(j.c, S.accept, 'Accept Submission', 'req-mg'); o.mail = await mail(`${j.u('au')}@mail.test`, 'Payment Request Notification', t1); return o; });
                await step('payment page', async () => { const o = {}; await as(null); o.signedOut = await pay(j.c, link, 'pay-out'); await page.locator('input[name=username]').fill(j.u('au')); await page.evaluate(() => document.querySelectorAll('input[name=password]').forEach((i) => i.removeAttribute('maxlength'))); await page.locator('input[name=password]').fill(`${j.u('au')}${j.u('au')}`); await page.locator('form#login button[type=submit]').click(); await page.waitForLoadState('load'); await idle(page); await snap('pay-signed-in'); o.signedIn = {at: rel(page.url()), h1: await page.locator('h1:visible').allInnerTexts()}; who = `${j.u('au')}@${j.c}`; await as(j.u('a2'), j.c); o.coAuthor = await pay(j.c, link, 'pay-a2'); const t1 = new Date(); await page.getByRole('link', {name: 'Send notification of payment'}).click(); await page.waitForLoadState('load'); await idle(page); await snap('pay-sent'); o.sent = flat(await page.locator('.page').first().innerText()); o.mail = await mail(`${j.t}pc@mail.test`, 'Manual Payment Notification', t1); return o; });
                for (const [k, choice] of [['pub', 'Paid'], ['wai', 'Waived']]) await step(`publishing, then "${choice}"`, async () => {
                    await as(j.u('mg'), j.c); const w = new PublishScreen(page, j.c); const o = {}; const win = async (l) => { await wait(900); await idle(page); await snap(`publish-${k}-${l}`); return flat(await w.confirmationBody().innerText(), 500); };
                    await w.gotoEditorial(S[k]); await w.selectPage('Title & Abstract'); await w.pressPublishAndPickIssue('Vol. 1 No. 1 (2026)').catch(async (e) => { o.issueWindow = flat(e.message, 200); if (!(await w.publishWindow().count())) await w.pressPublishDirect(); }); o.unpaid = await win('unpaid'); o.unpaidButtons = await w.confirmationBody().getByRole('button').allInnerTexts();
                    await workflow(j.c, S[k], `publish-${k}-wf`); o.record = await recordFee(choice, `publish-${k}-recorded`); await w.gotoEditorial(S[k]); await w.selectPage('Title & Abstract'); await w.pressPublishDirect(); o.after = await win('after'); await w.confirmPublishing('Publish'); await idle(page); await wait(900); await snap(`publish-${k}-done`); o.status = db(`select status from submissions where submission_id=${S[k]}`).trim(); return o;
                });
                await step('Setting 10: another principal contact', async () => {
                    await as(j.u('mg'), j.c); await go(j.c, '/management/settings/context'); await page.locator('#contact-button').click(); await idle(page); await wait(500); const f = page.locator('#contact form').first(); await page.locator('#contact-contactName-control').fill('Nova Contact'); await page.locator('#contact-contactEmail-control').fill(`${j.t}nc@mail.test`); await page.locator('#contact-supportName-control').fill('Sam Support'); await page.locator('#contact-supportEmail-control').fill(`${j.t}su@mail.test`); await f.getByRole('button', {name: 'Save', exact: true}).click(); const o = {saved: await f.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: 10_000}).then(() => true, () => false)}; await snap('contact-saved');
                    const t1 = new Date(); await as(j.u('se'), j.c); await acceptAndRequest(j.c, S.contact, 'Accept and Skip Review', 'req-contact'); o.request = await mail(`${j.u('au')}@mail.test`, 'Payment Request Notification', t1); await as(j.u('au'), j.c); await pay(j.c, o.request.link, 'pay-contact'); await page.getByRole('link', {name: 'Send notification of payment'}).click(); await page.waitForLoadState('load'); await idle(page); await snap('pay-contact-sent'); o.toNew = await mail(`${j.t}nc@mail.test`, 'Manual Payment Notification', t1); o.toOld = await app.mail.count({to: `${j.t}pc@mail.test`, subject: 'Manual Payment Notification', since: t1}); return o;
                });
            }
            // ================================================================================ set
            if (part === 'set') {
                let j; const S = {}; const M = 'Manual Fee Payment', P = 'Paypal Fee Payment'; let link = null, art = null, iss = null;
                await step('seed', async () => {
                    j = await context('', {publishingMode: 'subscription', subscriptionName: 'Sub Desk', subscriptionEmail: 'desk@mail.test', users: [['mg', 'manager'], ['se', 'sectionEditor'], ['au', 'author'], ['rd', 'reader']], issues: [{volume: 1, number: 1, year: 2026, published: true, galleys: [{label: 'PDF', file: 'article.pdf'}]}], subscriptionTypes: [{name: 'Yearly', cost: 10, currency: 'USD', duration: 12}]});
                    art = await sub(j, 'read', {published: true, issue: {volume: 1, number: 1, year: 2026}, galleys: [{label: 'PDF', file: 'article.pdf'}]}); iss = j.issues && j.issues[0] && j.issues[0].id; const E = [['se', 'sectionEditor']]; S.look = await sub(j, 'look', {participants: E}); S.req = await sub(j, 'req', {participants: E}); S.prod = await sub(j, 'prod', {decisions: ['skipExternalReview', 'sendToProduction'], participants: E}); return {c: j.c, art, iss, S};
                });
                /** What the rest of the journal shows in this state: the menu, the workflow, the accept page, publishing, the policies' note, the reader's pages and the earlier request's link. */
                async function look(st) {
                    const o = {}; const c = j.c; await as(j.u('mg'), c); await go(c, '/dashboard/editorial'); o.menu = await payNav();
                    await paymentsPage(c, 'subscriptionPolicies', `${st}-policies`); o.policies = /To enable these options/.test(await page.locator('body').innerText()) ? 'note "To enable these options…", payment boxes greyed' : 'no note';
                    const w = new PublishScreen(page, c); await w.gotoEditorial(S.prod); await w.selectPage('Title & Abstract'); await w.publishingControl('Schedule For Publication').click(); await wait(1500); await idle(page); if (await w.issueWindow().count()) { await w.pickIssue('Vol. 1 No. 1 (2026)').catch(() => {}); await w.saveIssueWindow().catch((e) => { o.issueSave = flat(e.message, 160); }); await wait(1200); await idle(page); } await snap(`${st}-publish`); o.publish = /Publication Fee not paid/.test(await page.locator('body').innerText()) ? 'refused: Publication Fee not paid' : flat(await w.confirmationBody().innerText().catch(() => '(no window)'), 160);
                    await as(j.u('se'), c); const d = await decisions(c, S.look, `${st}-se`, ['Accept and Skip Review']); o.accept = d['Accept and Skip Review']; o.header = (await workflow(c, S.look, `${st}-se-wf`)).header;
                    await as(j.u('rd'), c); await go(c, `/article/view/${art}`); await snap(`${st}-rd-article`); const g = page.locator('a.obj_galley_link').first(); o.galley = flat(await g.innerText().catch(() => '(none)'), 120); o.readerMenu = [...new Set((await page.locator('header a, .pkp_navigation_user a').evaluateAll((l) => l.map((a) => a.textContent.replace(/\s+/g, ' ').trim()))).filter((x) => /ubscription/.test(x)))]; if (await g.count()) { await g.click(); await page.waitForLoadState('load'); await idle(page); await snap(`${st}-rd-galley`); o.galleyLeads = {at: rel(page.url()), title: await page.title(), text: flat(await page.locator('.page, body').first().innerText(), 160)}; }
                    await go(c, `/issue/view/${iss}`); await snap(`${st}-rd-issue`); o.issueGalleys = (await page.locator('a.obj_galley_link').allInnerTexts()).map((x) => flat(x, 80));
                    for (const [k, p] of [['mySubscriptions', '/user/subscriptions'], ['aboutSubscriptions', '/about/subscriptions']]) { const ch = await go(c, p); await snap(`${st}-rd-${k}`); o[k] = `${ch.slice(-1)} ${flat(await page.locator('.page, body').first().innerText(), 260)}`; }
                    if (link) { await as(j.u('au'), c); const x = await pay(c, link, `${st}-au-link`); o.earlierLink = {chain: x.chain.slice(-1), h1: x.h1, says: flat(x.says, 220), send: x.send}; }
                    return o;
                }
                const state = async (st, f) => step(`state ${st}`, async () => { const o = {}; if (f) { await as(j.u('mg'), j.c); o.tab = await set(j.c, st, f); } o.look = await look(st); return o; });
                await step('fees typed while payments are off', async () => { await as(j.u('mg'), j.c); return saveTypes(j.c, {publicationFee: 50, purchaseArticleFee: 5, purchaseIssueFee: 20, membershipFee: 7}, 'types'); });
                await state('0-off', null); await state('1-enable-alone', {}); await state('2-manual-empty', {plugin: M, text: ''}); await state('3-manual-spaces', {text: '   '}); await state('4-manual-no-currency', {text: 'Pay by transfer.'});
                await step('v5: requested and paid with no currency', async () => { const t1 = new Date(); await as(j.u('se'), j.c); const o = {request: await acceptAndRequest(j.c, S.req, 'Accept and Skip Review', 'v5-req')}; o.mail = await mail(`${j.u('au')}@mail.test`, 'Payment Request Notification', t1); link = o.mail.link; await as(j.u('au'), j.c); o.page = await pay(j.c, link, 'v5-pay'); await page.getByRole('link', {name: 'Send notification of payment'}).click(); await page.waitForLoadState('load'); await idle(page); o.notification = await mail(`${j.t}pc@mail.test`, 'Manual Payment Notification', t1); await as(j.u('mg'), j.c); await workflow(j.c, S.req, 'v5-wf'); o.paid = await recordFee('Paid', 'v5-paid'); o.list = await list(j.c, 'v5-list'); return o; });
                await state('5-manual-usd', {currency: 'US Dollar'});
                await step('recorded with a currency', async () => { await as(j.u('mg'), j.c); await workflow(j.c, S.req, 'usd-wf'); const o = {waived: await recordFee('Waived', 'usd-waived')}; o.listWaived = await list(j.c, 'usd-list-waived'); await workflow(j.c, S.req, 'usd-wf2'); o.paid = await recordFee('Paid', 'usd-paid'); o.listPaid = await list(j.c, 'usd-list-paid'); return o; });
                await state('6-paypal-empty', {plugin: P, acc: ''}); await state('7-paypal-account', {acc: 'test'}); await state('8-paypal-all', {acc: 'test', cid: 'cid', sec: 'sec', test: true}); await state('9-off-filled', {plugin: M, on: false}); await state('10-on-again', {}); await state('11-emptied', {text: ''});
            }
            // ================================================================================ stats
            if (part === 'stats') {
                let j; await step('seed', async () => { j = await context('', {users: [['mg', 'manager']]}); return j.c; });
                own = await ownServer(fleet); Object.assign(app, own.app); await give(); await open();
                await step('the site collects institutional statistics (fixture)', async () => { db(`delete from site_settings where setting_name='enableInstitutionUsageStats'`); db(`insert into site_settings (setting_name, locale, setting_value) values ('enableInstitutionUsageStats', '', '1')`); return db(`select setting_name||'='||setting_value from site_settings where setting_name like '%nstitution%'`); });
                await as(j.u('mg'), j.c); const box = () => page.locator('input[name="enableInstitutionUsageStats"]').first(); const statTab = async () => { await go(j.c, '/management/settings/distribution'); await page.locator('#statistics-button').click(); await idle(page); await wait(500); };
                const saveStats = async (v, name) => { await statTab(); await box().setChecked(v); const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await page.locator('#statistics form').first().getByRole('button', {name: 'Save', exact: true}).click(); const o = {status: (await w).status()}; await wait(900); o.menuSamePage = await payNav(); await snap(name); return o; };
                await step('statistics off: payments on, off', async () => { await openTab(j.c); const o = {fresh: await payNav()}; await F.on().check(); o.on = (await save('a-on')).menu; await F.on().uncheck(); o.off = (await save('a-off')).menu; await page.reload(); await idle(page); o.reloaded = await payNav(); return o; });
                await step('statistics on', async () => { const o = await saveStats(true, 'b-stats-on'); await page.reload(); await idle(page); o.reloaded = await payNav(); return o; });
                await step('statistics on: payments on, off', async () => { await openTab(j.c); const o = {before: await payNav()}; await F.on().check(); o.on = (await save('c-on')).menu; o.wholeMenu = await nav(); await F.on().uncheck(); o.off = (await save('c-off')).menu; await page.reload(); await idle(page); o.reloaded = await payNav(); await snap('c-off-reloaded'); return o; });
                await step('payments on: statistics off', async () => { await openTab(j.c); await F.on().check(); await save('d-on'); const o = await saveStats(false, 'd-stats-off'); await page.reload(); await idle(page); o.reloaded = await payNav(); return o; });
            }
            // ================================================================================ absent
            if (part === 'absent') {
                let j; const S = {}; const PK = fleet.contextPath;
                await step('seed', async () => { j = await context('', {users: [['mg', 'manager'], ['se', 'sectionEditor'], ['au', 'author'], ['rd', 'reader'], ...(isOMP ? [['ce', 'copyeditor']] : [])], ...(isOMP ? {payments: {...SETUP, manualInstructions: 'Pay the press.'}} : {})}); const E = [['se', 'sectionEditor']]; S.start = await sub(j, 'start', {participants: E}); if (isOMP) { S.internal = await sub(j, 'internal', {decisions: ['sendInternalReview'], participants: E}); S.external = await sub(j, 'external', {decisions: ['skipInternalReview'], participants: E}); S.copy = await sub(j, 'copy', {decisions: ['skipExternalReview'], participants: [...E, ['ce', 'copyeditor']]}); } return {c: j.c, S}; });
                await step('Distribution and the side menu', async () => { const o = {}; for (const [who_, c] of [[j.u('mg'), j.c], ['admin', j.c], ['manager.maya', PK]]) { await as(who_, c); const tabs = await openTab(c); const m = await nav(); await snap(`dist-${who_ === 'admin' ? 'admin' : c === PK ? 'pk' : 'mg'}`); o[`${who_} @${c}`] = {tabs, tab: values(await read()), menu: m}; } return o; });
                await step('addresses', async () => { const o = {}; for (const [k, c] of [[j.u('mg'), j.c], [j.u('rd'), j.c], ['admin', j.c], [null, j.c], ['manager.maya', PK]]) { await as(k, c); o[`${k} @${c}`] = {}; for (const p of ['/payments', '/payments/paymentTypes', ...(isOPS ? ['/payment/pay/1'] : ['/payment/pay/999999'])]) { const ch = await go(c, p); await snap(`addr-${k ? k.replace(j.t, '') : 'out'}${p.replace(/\W+/g, '-')}`); o[`${k} @${c}`][p] = `${ch.join(' > ')} — ${flat(await page.locator('body').innerText(), 100)}`; } } return o; });
                await step('workflow headers', async () => { const o = {}; for (const k of ['mg', 'admin', 'se', ...(isOMP ? ['ce'] : [])]) { await as(j.u(k), j.c); for (const st of Object.keys(S)) o[`${k} ${st}`] = (await workflow(j.c, S[st], `wf-${k}-${st}`)).header.join(', '); } await as(j.u('au'), j.c); o['au start'] = (await workflow(j.c, S.start, 'wf-au', {author: true})).header.join(', '); return o; });
                if (isOMP) await step('accept decisions', async () => { await as(j.u('mg'), j.c); const o = {}; for (const [st, l] of [['start', ['Accept and Skip Review', 'Send to Internal Review', 'Send to External Review']], ['internal', ['Accept Submission', 'Send to External Review']], ['external', ['Accept Submission']]]) o[st] = await decisions(j.c, S[st], `acc-${st}`, l); return o; });
                await step('emails that name a payment', async () => { await as(j.u('mg'), j.c); await go(j.c, '/management/settings/manageEmails'); await wait(800); const t = await page.locator('.manageEmails__listPanel').first().innerText(); await snap('emails'); return {rows: t.split('\n').map((x) => x.trim()).filter((x) => /pay|fee\b/i.test(x)), length: t.length}; });
            }
        } finally {
            fact('dialogs', dialogs);
            if (paths.length) note(`K1 [${fleet.name}] ${RUN} ${part}: scratch contexts ${paths.join(', ')}`);
            if (mgr) await mgr.close().catch(() => {});
            if (own) { own.close(); await take(); }
        }
    }
    await give();
});
