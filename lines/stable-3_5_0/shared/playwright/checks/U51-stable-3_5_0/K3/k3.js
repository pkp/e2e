// U51 claim check K3 on stable-3_5_0: the staff side of subscriptions, the "Payments" page
// (lines/stable-3_5_0/docs/specs/U51-subscriptions.md: Actors "Open the "Payments" page…" and "Sign in as the Subscription
// Manager"; Fields from the "Payments" page to "Subscription Policies"; Rules 14 to 22, 24, 25; Settings bullets 8 to 12 as
// far as the tab shows them; register A2, A3, A4, A15 (the reminder lists), A16, A21, A22, A28; notes v2, v3, v4, v7).
//
// Run (one PART per call or PART=a,b in one browserless process; every part seeds its own scratch journals; twice, s1 and s2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U51-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=lists \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U51-stable-3_5_0/K3/k3.js
//   PART=absence runs on omp and ops; every other part on ojs alone.
// The script takes the app's shared lock itself (bin/app-lock.sh) and gives it up between screens every HOLD seconds, so it
// is not run under a bin/app-lock.sh of the caller. STEPS=a,b narrows a part to the steps named (its seed always runs).
// Beside it: lib.js (the readers and savers; no run of its own). Output: facts-<part>-<run>-<app>.json and one
// <part>-<name>… snapshot per screen in .reports/<PROBE_FEATURE>/<PROBE_AGENT>/. No assertions: the reader judges.
//
//   roles     every role key, the Site Administrator with no role, a visitor: the page's address, the side menu; the Subscription
//             Manager's sign-in, "Dashboard", "Institutions", on payments off / enabled / set up; the work each may do (v2, A16)
//   institutions  "Institutions" pressed in the side menu by each manager-level role and the Subscription Manager (A16)
//   lists     the tabs, the lists, the search form, the row menus, paging, "No Items"; the ways out of a window, a tab, the page
//   types     the type window, its refusals (A2, v4), the durations, the order, "Edit", "Delete", a hidden type, two languages
//   window    the subscription window with no type or institution; every refusal of Rule 19 (A4), both tabs; "Edit"
//   dates     A21, v7 (typed dates), A28 on the run's own day and, the refused window's answer handed on with that day put in, on
//             the 5th and the 10th (a run on the 1st to the 9th of a month shows the first end by itself)
//   format    v7 where the journal's short date is "d.m.Y"; Rule 20 for ends on the 31st
//   partial   A21's last sentence: swapped dates under "Partial expiry", the start passed and still to come
//   manage    Rules 20 to 22 (A22): "Renew", "Delete", the search by every field on both lists
//   access    Rules 17, 18: each status, format and date, individual (press the PDF) and institutional
//   policies  a fresh "Subscription Policies" (seeded, and on "Create Journal"), its refusals (A3), a whole save, the payment boxes (A15)
//   absence   {OMP OPS} the address, the side menu, the roles offered
const {spawn} = require('child_process');
const path = require('path');
const kit = require('../../../probe');
const {forEachApp, idle, signIn} = kit;
const HOLD = 150;
let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: path.resolve(__dirname, '../../../../../../..'), stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const screen = async (...a) => { const s = await kit.screen(...a); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; };
const make = require('./lib.js');
const parts = {};
const PEOPLE = [['mg', 'manager'], ['ed', 'editor'], ['pe', 'productionEditor'], ['se', 'sectionEditor'], ['ge', 'guestEditor'], ['ce', 'copyeditor'], ['ds', 'designer'],
    ['fc', 'funding'], ['ix', 'indexer'], ['le', 'layoutEditor'], ['mk', 'marketing'], ['pr', 'proofreader'], ['eb', 'editorialBoardMember'], ['au', 'author'], ['tr', 'translator'],
    ['rv', 'externalReviewer'], ['rd', 'reader'], ['sm', 'subscriptionManager']];

// ================================================================================================== roles
parts.roles = async (app, L) => {
    const {step, IND, INST, TYPES, POL, PAY, TABS} = L;
    const type = {name: 'K3 Online', cost: 40, currency: 'USD', duration: 12};
    const few = [['mg', 'manager'], ['ed', 'editor'], ['pe', 'productionEditor'], ['se', 'sectionEditor'], ['sm', 'subscriptionManager'], ['rd', 'reader'], ['r2', 'reader'], ['r3', 'reader'], ['r4', 'reader'], ['r5', 'reader'], ['r6', 'reader']];
    const J = {off: await L.journal('off', {}, PEOPLE),
        ena: await L.journal('ena', {payments: {currency: 'USD', paymentPluginName: 'ManualPayment'}}, few),
        set: await L.journal('set', {payments: PAY, subscriptionTypes: [type]}, few)};
    // the Site Administrator with no role in these journals: the seeding enrols admin as a manager
    for (const c of Object.values(J)) L.sql(app, `delete from user_user_groups where user_id = (select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id=${c.id})`);
    const S = await L.session(null, J.off); const {page} = S;
    const look = async (c, k, who, name) => {
        if (who) await S.as(who, c); else await S.out();
        const r = await S.go(S.url(c, '/payments')); const o = {status: r.status, url: r.url, h1: r.h1, denied: r.denied, login: r.login};
        o.tabs = (await page.getByRole('main').getByRole('tab').allInnerTexts().catch(() => [])).map((x) => x.trim()); o.menu = await S.nav();
        await S.snap(name); return o;
    };
    try {
        await step('off', async () => { const o = {visitor: await look(J.off, null, null, 'off-visitor'), admin: await look(J.off, 'admin', 'admin', 'off-admin')}; for (const [k] of PEOPLE) o[k] = await look(J.off, k, J.off.u(k), `off-${k}`); return o; }, S);
        for (const j of ['ena', 'set']) await step(j, async () => { const o = {visitor: await look(J[j], null, null, `${j}-visitor`)}; for (const k of ['admin', 'mg', 'ed', 'pe', 'sm', 'se', 'rd']) o[k] = await look(J[j], k, J[j].u(k), `${j}-${k}`); return o; }, S);
        for (const j of ['off', 'ena', 'set']) await step(`sm-${j}`, async () => {
            const c = J[j]; const o = {}; await S.out(); await S.as(c.u('sm'), c);
            o.landing = await S.where(); o.landingMenu = await S.nav(); await S.snap(`sm-${j}-landing`);
            const un = page.locator('header, nav').getByRole('link', {name: c.u('sm')}).first(); 
            o.userMenu = (await page.locator('#navigationUser a, .pkp_nav_list a, ul[id^="navigationUser"] a').allTextContents().catch(() => [])).map((x) => L.flat(x, 60));
            await un.hover().catch(() => {}); await L.sleep(400);
            const d = page.getByRole('link', {name: 'Dashboard'}).first(); o.dashboardHref = L.strip(await d.getAttribute('href').catch(() => ''));
            await d.click({timeout: 8000}).catch((e) => { o.dashErr = String(e.message).slice(0, 120); }); await page.waitForLoadState('load'); await idle(page); o.afterDashboard = await S.where(); await S.snap(`sm-${j}-user-menu-dashboard`);
            o.dashboardEditorial = await S.go(S.url(c, '/dashboard/editorial')); o.dashMenu = await S.nav(); await S.snap(`sm-${j}-dashboard-editorial`);
            o.payments = await S.go(S.url(c, '/payments')); o.menu = await S.nav(); await S.snap(`sm-${j}-payments`);
            if (o.menu.present && (o.menu.entries || []).includes('Institutions')) {
                await page.locator('#app-nav, nav.app__nav').first().getByText('Institutions', {exact: true}).click(); await page.waitForLoadState('load'); await idle(page); o.pressedInstitutions = await S.where(); await S.snap(`sm-${j}-institutions-pressed`);
                await S.go(S.url(c, '/payments')); await page.locator('#app-nav, nav.app__nav').first().getByText('Payments', {exact: true}).click(); await page.waitForLoadState('load'); await idle(page); o.pressedPayments = await S.where();
            }
            o.institutionsByAddress = await S.go(S.url(c, '/management/settings/institutions'));
            return o;
        }, S);
        await step('mg-institutions', async () => {
            const o = {}; for (const j of ['off', 'ena', 'set']) { await S.as(J[j].u('mg'), J[j]); await S.go(S.url(J[j], '/payments')); const m = await S.nav(); o[j] = {menu: m.entries};
                if ((m.entries || []).includes('Institutions')) { await page.locator('#app-nav, nav.app__nav').first().getByText('Institutions', {exact: true}).click(); await page.waitForLoadState('load'); await idle(page); o[j].pressed = await S.where(); await S.snap(`mg-${j}-institutions`); } }
            return o;
        }, S);
        // the work itself, one account per manager-level role, the administrator and the Subscription Manager
        await step('work', async () => {
            const c = J.set; const o = {}; const rd = {mg: 'rd', ed: 'r2', pe: 'r3', sm: 'r4', admin: 'r5'};
            for (const k of ['mg', 'ed', 'pe', 'sm', 'admin']) {
                await S.as(c.u(k), c); const r = {};
                await S.create(c, TYPES); const w = S.W(); await w.locator('[name="name[en]"]').fill(`Type by ${k}`); await w.locator('[name="currency"]').selectOption('USD'); await w.locator('[name="cost"]').fill('5');
                r.type = (await S.save(`work-${k}-type`)).said;
                r.sub = (await S.attempt(c, IND, {user: rd[k], type: 'K3 Online', start: `${L.YEAR}-01-01`, end: `${L.YEAR + 1}-06-30`}, `work-${k}-sub`)).said;
                const p = await S.payments(c, POL); await p.locator('[name="subscriptionName"]').fill(`Desk by ${k}`); await p.locator('[name="subscriptionEmail"]').fill('desk@mail.test'); await p.locator('[name="subscriptionMailingAddress"]').fill('1 Street');
                await p.getByRole('button', {name: 'Save', exact: true}).click(); r.policies = await S.said(3000);
                r.name = await (await S.payments(c, POL)).locator('[name="subscriptionName"]').inputValue(); r.other = {};
                for (const t of TABS.slice(4)) { const q = await S.tab(t); r.other[t] = L.flat(await q.innerText().catch(() => null), 120); }
                r.types = await S.list(c, TYPES); r.subs = await S.list(c, IND); r.inst = await S.list(c, INST);
                if (k === 'sm') { await S.create(c, INST); r.instWindow = await S.winText(1500); await S.snap('work-sm-inst-window'); await S.closeWin(); }
                o[k] = r;
            }
            return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== lists
parts.lists = async (app, L) => {
    const {step, IND, INST, TYPES, POL, PAY, TABS} = L; const Y = L.YEAR;
    const people = [['mg', 'manager'], ['act', 'reader'], ['frv', 'reader'], ['p1', 'reader'], ['p2', 'reader'], ['p3', 'reader']];
    const spec = (p) => ({payments: PAY, institutions: [{name: 'K3 Far Library', ipRanges: ['10.0.0.0/8']}],
        subscriptionTypes: [{name: 'K3 Online', cost: 40, currency: 'USD', duration: 12}, {name: 'K3 Forever', cost: 100, currency: 'USD'}, {name: 'K3 Campus', cost: 500, currency: 'USD', duration: 18, institutional: true}],
        subscriptions: [{user: `${p}act`, type: 'K3 Online', dateStart: `${Y}-01-01`, dateEnd: `${Y}-12-31`, referenceNumber: 'REF-ACT'}, {user: `${p}frv`, type: 'K3 Forever'},
            {user: `${p}mg`, type: 'K3 Campus', institution: 'K3 Far Library', domain: 'far.example.org', referenceNumber: 'REF-CAMPUS'}]});
    const B = await L.journal('lst', spec, people);
    const N = await L.journal('emp', {}, [['mg', 'manager'], ['sm', 'subscriptionManager']]);
    const H = await L.journal('pag', (p) => ({itemsPerPage: 2, subscriptionTypes: ['T1', 'T2', 'T3'].map((n) => ({name: `K3 ${n}`, cost: 10, currency: 'USD', duration: 12})),
        subscriptions: ['p1', 'p2', 'p3'].map((k) => ({user: `${p}${k}`, type: 'K3 T1'}))}), people);
    const S = await L.session(null, B); const {page} = S;
    try {
        await S.as(B.u('mg'), B);
        await step('page', async () => {
            await S.go(S.url(B, '/dashboard/editorial')); await page.locator('#app-nav, nav.app__nav').first().getByText('Payments', {exact: true}).click(); await page.waitForLoadState('load'); await idle(page);
            const o = {...(await S.where()), tabs: (await page.getByRole('main').getByRole('tab').allInnerTexts()).map((x) => x.trim()), opensOn: await S.selectedTab()}; await S.snap('page'); return o;
        }, S);
        for (const [k, tab] of [['ind', IND], ['inst', INST], ['types', TYPES]]) await step(`list-${k}`, async () => {
            const p = await S.payments(B, tab); const o = {headings: await p.locator('h1,h2,h3,h4').allInnerTexts(), links: (await p.locator('a').filter({visible: true}).allInnerTexts()).map((x) => x.trim()).filter(Boolean), grid: await S.grid(p)};
            await S.snap(`${k}-list`); o.text = L.flat(await p.innerText(), 500);
            const boxes = p.locator('form').first(); o.searchShown = await p.locator('select[name="searchField"]').isVisible().catch(() => false);
            if (tab !== TYPES) {
                const s = p.getByRole('link', {name: 'Search'}).first(); o.searchLink = await s.count(); if (!o.searchShown && o.searchLink) { await s.click(); await L.sleep(700); }
                o.search = {visible: await p.locator('select[name="searchField"]').isVisible().catch(() => false), fields: await p.locator('select[name="searchField"] option').allInnerTexts(), match: await p.locator('select[name="searchMatch"] option').allInnerTexts(),
                    box: await p.locator('input[name="search"]').count(), button: await p.getByRole('button', {name: 'Search', exact: true}).count(), text: L.flat(await boxes.innerText().catch(() => null), 300)};
                await S.snap(`${k}-search-form`); await L.loc(page, `Payments › ${tab}: "Search" fields`, p.locator('select[name="searchField"]')).catch(() => {});
            }
            return o;
        }, S);
        await step('row-menus', async () => {
            let p = await S.payments(B, IND); const o = {expiring: await S.actions(p, 'Kthreeact')}; await S.snap('row-expiring'); p = await S.payments(B, IND); o.nonExpiring = await S.actions(p, 'Kthreefrv'); await S.snap('row-non-expiring');
            p = await S.payments(B, INST); o.institutional = await S.actions(p, 'K3 Far Library'); p = await S.payments(B, TYPES); o.type = await S.actions(p, 'K3 Online'); await S.snap('row-type'); return o;
        }, S);
        await step('empty', async () => { await S.as(N.u('mg'), N); const o = {}; for (const [k, t] of [['ind', IND], ['inst', INST], ['types', TYPES]]) { const p = await S.payments(N, t); o[k] = {grid: await S.grid(p), text: L.flat(await p.innerText(), 300)}; await S.snap(`empty-${k}`); } return o; }, S);
        await step('paging', async () => {
            await S.as(H.u('mg'), H); const o = {};
            for (const [k, t] of [['ind', IND], ['types', TYPES]]) {
                const p = await S.payments(H, t); o[k] = {rows: await S.rows(p), foot: L.flat(await p.locator('.gridPaging, .gridPagingContainer, .pkp_linkActions, .gridItemsPerPage').allInnerTexts().then((a) => a.join(' | ')), 300), text: L.flat(await p.innerText(), 500)}; await S.snap(`paging-${k}`);
                const n = p.getByRole('link', {name: /^(2|>|Next)$/}).first(); o[k].next = await n.count(); if (o[k].next) { await n.click(); await L.sleep(900); await idle(page); o[k].page2 = await S.rows(p); await S.snap(`paging-${k}-2`); }
                const ipp = p.locator('select').filter({visible: true}).last(); o[k].perPage = await ipp.locator('option').allInnerTexts().catch(() => []);
            }
            return o;
        }, S);
        // the ways out of a window, with the caret in the changed box and out of it; "Cancel" of the browser's question keeps it
        await step('ways-out', async () => {
            await S.as(B.u('mg'), B); const o = {};
            const way = async (name, tab, row, box, out, {leave, answer}) => {
                if (row) await S.edit(B, tab, row); else await S.create(B, tab);
                const w = S.W(); const b = w.locator(`[name="${box}"]`).first(); await b.click(); await page.keyboard.press('Control+A'); await page.keyboard.type('CHANGED K3'); if (leave) { await b.evaluate((e) => e.blur()); await L.sleep(200); }
                S.dialogs = []; S.answer = answer; await out(w); await L.sleep(1200); await idle(page).catch(() => {});
                const r = {asked: S.dialogs.slice(), windowOpen: await S.isOpen()}; if (r.windowOpen) r.holds = await S.W().locator(`[name="${box}"]`).first().inputValue().catch(() => null);
                await S.snap(`out-${name}`); S.answer = 'accept'; if (r.windowOpen) await S.closeWin(); if (row) r.listAfter = await S.list(B, tab); o[name] = r;
            };
            const close = (w) => w.getByRole('button', {name: 'Close', exact: true}).first().click(); const esc = () => page.keyboard.press('Escape');
            for (const leave of [true, false]) { const c = leave ? 'left' : 'in'; await way(`sub-close-${c}`, IND, 'Kthreeact', 'referenceNumber', close, {leave, answer: 'accept'}); await way(`sub-esc-${c}`, IND, 'Kthreeact', 'referenceNumber', esc, {leave, answer: 'accept'}); }
            await way('sub-close-cancel', IND, 'Kthreeact', 'referenceNumber', close, {leave: true, answer: 'dismiss'});
            await way('sub-new-close', IND, null, 'referenceNumber', close, {leave: true, answer: 'accept'});
            await way('inst-close', INST, 'K3 Far Library', 'referenceNumber', close, {leave: true, answer: 'accept'});
            await way('type-close', TYPES, 'K3 Online', 'cost', close, {leave: true, answer: 'accept'});
            await S.edit(B, IND, 'Kthreeact'); S.dialogs = []; await close(S.W()); await L.sleep(1000); o.untouched = {asked: S.dialogs.slice(), windowOpen: await S.isOpen()};
            // changed and unsaved by a choice, not a typed box
            await S.edit(B, IND, 'Kthreeact'); await S.W().locator('[name="status"]').selectOption({label: 'Needs Approval'}); S.dialogs = []; await close(S.W()); await L.sleep(1000); o['sub-status-changed'] = {asked: S.dialogs.slice(), windowOpen: await S.isOpen(), listAfter: await S.list(B, IND)};
            return o;
        }, S);
        // a press beside the window, on the shaded page, the caret in the changed box and out of it; Escape in the type window
        await step('beside', async () => {
            await S.as(B.u('mg'), B); const o = {};
            for (const [name, tab, row, box, act] of [['sub-in', IND, 'Kthreeact', 'referenceNumber', 'beside'], ['sub-left', IND, 'Kthreeact', 'referenceNumber', 'beside'], ['type-in', TYPES, 'K3 Online', 'cost', 'beside'], ['type-esc-in', TYPES, 'K3 Online', 'cost', 'escape'], ['inst-esc-in', INST, 'K3 Far Library', 'referenceNumber', 'escape']]) {
                await S.edit(B, tab, row); const b = S.W().locator(`[name="${box}"]`).first(); await b.click(); await page.keyboard.press('Control+A'); await page.keyboard.type('99 K3'); if (/left$/.test(name)) { await b.evaluate((e) => e.blur()); await L.sleep(200); }
                S.dialogs = []; if (act === 'escape') await page.keyboard.press('Escape'); else await page.mouse.click(12, 500); await L.sleep(1300); await idle(page).catch(() => {}); o[name] = {asked: S.dialogs.slice(), windowOpen: await S.isOpen()}; await S.snap(`beside-${name}`); if (o[name].windowOpen) await S.closeWin(); o[name].listAfter = await S.list(B, tab);
            }
            return o;
        }, S);
        await step('leave-tab-and-page', async () => {
            await S.as(B.u('mg'), B); const o = {}; const phone = () => S.panel(POL).locator('[name="subscriptionPhone"]');
            for (const answer of ['dismiss', 'accept']) for (const leave of [true, false]) {
                await S.payments(B, POL); await phone().click(); await page.keyboard.type('555-UNSAVED'); if (leave) await phone().evaluate((e) => e.blur()); S.dialogs = []; S.answer = answer;
                await page.getByRole('main').getByRole('tab', {name: TYPES, exact: true}).click(); await L.sleep(1200); await idle(page).catch(() => {}); S.answer = 'accept';
                const r = {asked: S.dialogs.slice(), selected: await S.selectedTab()}; await S.snap(`tab-${answer}-${leave ? 'left' : 'in'}`);
                if (r.selected === TYPES) { S.dialogs = []; await S.tab(POL); r.phoneOnReturn = await phone().inputValue().catch(() => null); }
                o[`tab-${answer}-${leave ? 'left' : 'in'}`] = r;
            }
            for (const leave of [true, false]) {
                await S.payments(B, POL); await phone().click(); await page.keyboard.type('555-PAGE'); if (leave) await phone().evaluate((e) => e.blur()); S.dialogs = [];
                await page.locator('#app-nav, nav.app__nav').first().getByText('Institutions', {exact: true}).click(); await L.sleep(1500); await idle(page).catch(() => {}); o[`page-${leave ? 'left' : 'in'}`] = {asked: S.dialogs.slice(), url: L.strip(page.url())};
            }
            // the browser's Back, arriving from another screen
            await S.go(S.url(B, '/dashboard/editorial')); await page.locator('#app-nav, nav.app__nav').first().getByText('Payments', {exact: true}).click(); await page.waitForLoadState('load'); await idle(page);
            await S.tab(POL); await phone().click(); await page.keyboard.type('555-BACK'); await phone().evaluate((e) => e.blur()); S.dialogs = []; await page.goBack().catch((e) => { o.backErr = String(e.message).slice(0, 100); }); await L.sleep(1500); await idle(page).catch(() => {}); o.back = {asked: S.dialogs.slice(), url: L.strip(page.url())};
            const p = await S.payments(B, POL); o.phoneAfterAll = await p.locator('[name="subscriptionPhone"]').inputValue();
            // a window open over the page, then the page left
            await S.edit(B, IND, 'Kthreeact'); await S.W().locator('[name="referenceNumber"]').fill('PAGE-LEFT'); await S.W().locator('[name="referenceNumber"]').evaluate((e) => e.blur()); S.dialogs = []; await S.go(S.url(B, '/dashboard/editorial')); o.windowThenPage = {asked: S.dialogs.slice(), url: L.strip(page.url())};
            return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== types
parts.types = async (app, L) => {
    const {step, IND, INST, TYPES, PAY} = L; const Y = L.YEAR;
    const J = await L.journal('typ', (p) => ({payments: PAY, issues: L.ISSUE, subscriptionTypes: [{name: 'K3 Seeded', cost: 7, currency: 'EUR', duration: 12}, {name: 'K3 Doomed', cost: 9, currency: 'USD', duration: 12}],
        subscriptions: [{user: `${p}rd`, type: 'K3 Doomed', dateStart: `${Y}-01-01`, dateEnd: `${Y + 1}-06-30`}, {user: `${p}r2`, type: 'K3 Seeded', dateStart: `${Y}-01-01`, dateEnd: `${Y + 1}-06-30`}]}),
        [['mg', 'manager'], ['au', 'author'], ['rd', 'reader'], ['r2', 'reader'], ['r3', 'reader']]);
    const art = await L.article(J);
    const FR = await L.journal('tfr', {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}}, [['mg', 'manager']]);
    const S = await L.session(null, J); const {page} = S;
    const readType = async () => S.W().evaluate((w) => { const q = (s) => [...w.querySelectorAll(s)]; const b = (e) => ({name: e.name, value: e.value, checked: e.checked, disabled: e.disabled, label: (e.closest('label') || w.querySelector(`label[for="${e.id}"]`) || {}).innerText});
        const cur = w.querySelector('[name="currency"]'), fmt = w.querySelector('[name="format"]');
        return {title: (w.querySelector('h1,h2') || {}).innerText, names: q('input[name^="name["]').map((e) => ({name: e.name, value: e.value})), descriptions: q('textarea[name^="description["]').map((e) => e.name), currency: {shown: cur.options[cur.selectedIndex]?.text, value: cur.value, first: [...cur.options].slice(0, 4).map((o) => o.text), count: cur.options.length},
            format: {shown: fmt.options[fmt.selectedIndex]?.text, options: [...fmt.options].map((o) => o.text)}, cost: w.querySelector('[name="cost"]').value, duration: w.querySelector('[name="duration"]').value, radios: q('input[type="radio"]').map(b), boxes: q('input[type="checkbox"]').map(b)}; });
    const F = (n) => S.W().locator(`[name="${n}"]`);
    try {
        await S.as(J.u('mg'), J);
        await step('window', async () => { await S.create(J, TYPES); const o = {...(await readType()), text: await S.winText()}; await S.snap('window'); await S.closeWin(); return o; }, S);
        await step('refusals', async () => {
            const o = {}; await S.create(J, TYPES); o.empty = await S.save('refuse-empty');
            await F('name[en]').fill('K3 New'); await F('cost').fill('12'); o.noCurrency = await S.save('refuse-no-currency');
            await F('currency').selectOption('USD'); await F('cost').fill(''); o.noCost = await S.save('refuse-no-cost');
            await F('cost').fill('12'); await F('name[en]').fill(''); o.noName = await S.save('refuse-no-name'); await F('name[en]').fill('K3 New');
            for (const [k, v] of [['forty', 'forty'], ['minus', '-5'], ['comma', '12,50']]) { await F('cost').fill(v); o[`cost-${k}`] = await S.save(`refuse-cost-${k}`); if (!o[`cost-${k}`].open) { await S.create(J, TYPES); await F('name[en]').fill('K3 New'); await F('currency').selectOption('USD'); } }
            await F('cost').fill('12'); for (const [k, v] of [['word', 'a'], ['minus', '-1']]) { await F('duration').fill(v); o[`duration-${k}`] = await S.save(`refuse-duration-${k}`); if (!o[`duration-${k}`].open) { await S.create(J, TYPES); await F('name[en]').fill('K3 New'); await F('currency').selectOption('USD'); await F('cost').fill('12'); } }
            await S.closeWin(); o.list = await S.list(J, TYPES); return o;
        }, S);
        const mk = async (t) => { await S.create(J, TYPES); await F('name[en]').fill(t.name); await F('currency').selectOption(t.currency || 'USD'); await F('cost').fill(t.cost ?? '10'); if (t.format) await F('format').selectOption({label: t.format}); if (t.duration !== undefined) await F('duration').fill(t.duration);
            if (t.kind !== undefined) await S.W().locator(`input[name="institutional"][value="${t.kind}"]`).check(); if (t.membership) await F('membership').check(); if (t.hidden) await F('disable_public_display').check(); const r = await S.save(`make-${t.name.replace(/\W+/g, '-')}`); if (r.open) await S.closeWin(); return {said: r.said, open: r.open}; };
        await step('make', async () => {
            const o = {}; for (const t of [{name: 'K3 A none', duration: ''}, {name: 'K3 B zero', duration: '0', cost: '0'}, {name: 'K3 C one', duration: '1', cost: '12.5'}, {name: 'K3 D six', duration: '6', cost: '3.456'}, {name: 'K3 E twelve', duration: '12', kind: 0}, {name: 'K3 F thirteen', duration: '13'}, {name: 'K3 G eighteen', duration: '18'},
                {name: 'K3 H thirty', duration: '30', format: 'Print and Online'}, {name: 'K3 I half', duration: '1.5'}, {name: 'K3 J hidden', duration: '12', hidden: true}, {name: 'K3 K member', duration: '12', membership: true}, {name: 'K3 L campus', duration: '12', kind: 1, format: 'Print'}, {name: 'K3 M campus hidden', duration: '12', kind: 1, hidden: true}]) o[t.name] = await mk(t);
            const p = await S.payments(J, TYPES); o.list = await S.grid(p); await S.snap('made-list'); o.links = (await p.locator('a').filter({visible: true}).allInnerTexts()).map((x) => x.trim()).filter(Boolean); return o;
        }, S);
        await step('membership-greyed', async () => { await S.create(J, TYPES); const m = async () => F('membership').evaluate((e) => ({checked: e.checked, disabled: e.disabled})); const o = {arrives: await m()}; await F('membership').check(); await S.W().locator('input[name="institutional"][value="1"]').check(); o.institutional = await m(); await S.snap('membership-greyed'); await S.W().locator('input[name="institutional"][value="0"]').check(); o.individual = await m(); await S.closeWin(); return o; }, S);
        await step('edit', async () => {
            const o = {}; for (const n of ['K3 Seeded', 'K3 L campus', 'K3 J hidden', 'K3 A none']) { await S.edit(J, TYPES, n); o[n] = await readType(); await S.snap(`edit-${n.replace(/\W+/g, '-')}`); await S.closeWin(); }
            await S.edit(J, TYPES, 'K3 L campus'); await F('membership').check(); o.tickMembershipOnCampus = await S.save('edit-campus-membership'); if (o.tickMembershipOnCampus.open) await S.closeWin(); await S.edit(J, TYPES, 'K3 L campus'); o.campusReopened = (await readType()).boxes; await S.closeWin();
            await S.edit(J, TYPES, 'K3 A none'); await F('name[en]').fill('K3 A renamed'); o.rename = (await S.save('edit-rename')).said; const pg = S.panel(TYPES); o.listNow = await S.rows(pg); o.listReloaded = await S.list(J, TYPES); return o;
        }, S);
        await step('hidden', async () => {
            const o = {}; await S.create(J, IND); o.windowInd = await S.W().locator('[name="typeId"] option').allInnerTexts(); await S.closeWin(); await S.create(J, INST); o.windowInst = await S.W().locator('[name="typeId"] option').allInnerTexts(); await S.snap('hidden-window-inst'); await S.closeWin();
            await S.out(); await S.go(S.url(J, '/about/subscriptions')); o.page = L.flat(await page.locator('.page, main').first().innerText().catch(() => null), 1500); await S.snap('hidden-subscriptions-page');
            await S.as(J.u('r3'), J); for (const k of ['individual', 'institutional']) { await S.go(S.url(J, `/user/purchaseSubscription/${k}`)); o[k] = await page.locator('select[name="typeId"] option').allInnerTexts(); await S.snap(`hidden-purchase-${k}`); } return o;
        }, S);
        await step('delete', async () => {
            const o = {}; await S.as(J.u('rd'), J); o.before = await S.pdf(J, art, 'delete-before'); await S.as(J.u('mg'), J);
            for (const answer of ['Cancel', 'OK']) { const p = await S.payments(J, TYPES); await S.pressAction(p, 'K3 Doomed', 'Delete'); o[answer] = {question: L.flat(await S.W().innerText(), 400), buttons: await S.W().getByRole('button').allInnerTexts()}; await S.snap(`delete-question-${answer}`); await S.W().getByRole('button', {name: answer, exact: true}).click(); o[answer].said = await S.said(3000); await idle(page); o[answer].listNow = await S.rows(S.panel(TYPES)); o[answer].types = await S.list(J, TYPES); o[answer].subs = await S.list(J, IND); }
            await S.snap('delete-subs-after'); await S.as(J.u('rd'), J); o.after = await S.pdf(J, art, 'delete-after'); await S.as(J.u('r2'), J); o.otherReader = await S.pdf(J, art); return o;
        }, S);
        await step('two-languages', async () => {
            await S.as(FR.u('mg'), FR); await S.create(FR, TYPES); const o = await readType(); await F('name[en]').click(); await L.sleep(500); await S.snap('two-languages'); o.text = await S.winText(800);
            await F('currency').selectOption('USD'); await F('cost').fill('5'); if (await F('name[fr_CA]').isVisible().catch(() => false)) await F('name[fr_CA]').fill('Type français'); o.frenchOnly = await S.save('two-languages-french-only'); if (o.frenchOnly.open) { await F('name[en]').fill('English type'); o.both = (await S.save('two-languages-both')).said; } o.list = await S.list(FR, TYPES); return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== window
parts.window = async (app, L) => {
    const {step, IND, INST, TYPES, POL, PAY} = L; const Y = L.YEAR; const D = {start: `${Y}-01-01`, end: `${Y + 1}-06-30`};
    const mg = [['mg', 'manager'], ['au', 'author'], ['r1', 'reader'], ['r2', 'reader'], ['r3', 'reader'], ['r4', 'reader'], ['r5', 'reader'], ['r6', 'reader'], ['r7', 'reader']];
    const E = await L.journal('wno', {}, [['mg', 'manager']]);
    const NI = await L.journal('wni', {subscriptionTypes: [{name: 'K3 Campus', cost: 500, currency: 'USD', duration: 12, institutional: true}]}, [['mg', 'manager']]);
    const types = [{name: 'K3 Online', cost: 40, currency: 'USD', duration: 12}, {name: 'K3 Forever', cost: 100, currency: 'USD'}, {name: 'K3 Member', cost: 20, currency: 'USD', duration: 12, membership: true}, {name: 'K3 Hidden', cost: 1.5, currency: 'EUR', duration: 18, hidden: true},
        {name: 'K3 Campus', cost: 500, currency: 'USD', duration: 12, institutional: true}, {name: 'K3 CampusPrint', cost: 400, currency: 'USD', duration: 12, institutional: true, format: 'print'}, {name: 'K3 CampusBoth', cost: 400, currency: 'USD', duration: 12, institutional: true, format: 'printOnline'}, {name: 'K3 CampusForever', cost: 400, currency: 'USD', institutional: true}];
    const institutions = [{name: 'K3 Range Library', ipRanges: ['10.1.1.1']}, {name: 'K3 Bare Library'}];
    const J = await L.journal('win', (p) => ({issues: L.ISSUE, subscriptionTypes: types, institutions, subscriptions: [{user: `${p}r1`, type: 'K3 Online', dateStart: `${Y}-01-01`, dateEnd: `${Y}-12-31`, referenceNumber: 'REF-1', notes: '<p>Note one</p>'}]}), mg);
    const NM = await L.journal('wnm', {subscriptionName: 'Only a name', subscriptionTypes: types, institutions}, mg);
    const EM = await L.journal('wem', (p) => ({subscriptionEmail: `${p}only@mail.test`, subscriptionTypes: types, institutions}), mg);
    const art = await L.article(J);
    const S = await L.session(null, J); const {page} = S; const w = () => S.W();
    const opts = async (n) => w().locator(`[name="${n}"] option`).allInnerTexts().catch(() => []);
    try {
        await step('no-type', async () => {
            const o = {}; await S.as(E.u('mg'), E);
            for (const [k, t] of [['ind', IND], ['inst', INST]]) { await S.create(E, t); o[k] = {onOpen: await S.winText(900), types: await opts('typeId')}; await S.snap(`no-type-${k}`); o[k].save = await S.save(`no-type-${k}-save`); await S.closeWin(); }
            await S.as(NI.u('mg'), NI); await S.create(NI, INST); o.noInstitution = {onOpen: await S.winText(1200), types: await opts('typeId'), institutions: await opts('institutionId')}; await S.snap('no-institution'); o.noInstitution.save = await S.save('no-institution-save'); await S.closeWin(); return o;
        }, S);
        await S.as(J.u('mg'), J);
        await step('fields', async () => {
            const read = async () => w().evaluate((d) => ({title: (d.querySelector('h1,h2') || {}).innerText, fields: [...d.querySelectorAll('#individualSubscriptionForm input, #individualSubscriptionForm select, #individualSubscriptionForm textarea, #institutionalSubscriptionForm input, #institutionalSubscriptionForm select, #institutionalSubscriptionForm textarea')].filter((e) => e.type !== 'hidden' && !e.closest('#subscriberSelectGridContainer')).map((e) => ({name: e.name, type: e.type, value: e.value, checked: e.checked, required: e.required || /required/.test(e.className), shown: e.tagName === 'SELECT' ? e.options[e.selectedIndex]?.text : undefined}))}));
            const o = {}; for (const [k, t] of [['ind', IND], ['inst', INST]]) { await S.create(J, t); o[k] = {...(await read()), types: await opts('typeId'), status: await opts('status'), institutions: await opts('institutionId'), roles: await w().locator('#subscriberSelectGridContainer select option').allInnerTexts(), radios: await w().locator('#subscriberSelectGridContainer input[type="radio"]').count(), chosen: await w().locator('#subscriberSelectGridContainer input[type="radio"]:checked').count(), text: await S.winText(3500)}; await S.snap(`fields-${k}`); await S.closeWin(); }
            await S.edit(J, IND, 'Kthreer1'); o.edit = {...(await read()), dates: await S.dates(), chosen: await w().locator('#subscriberSelectGridContainer input[type="radio"]:checked').evaluateAll((e) => e.map((x) => x.value)), wants: J.users.r1, text: await S.winText(3500)}; await S.snap('fields-edit');
            await w().locator('input[name="dateStart-removed"]').click(); await L.sleep(500); o.calendar = await page.locator('#ui-datepicker-div').isVisible(); await S.snap('fields-calendar'); await page.keyboard.press('Escape'); await L.sleep(400); await S.closeWin(); return o;
        }, S);
        const inds = [['no-user', {type: 'K3 Online', ...D}], ['existing', {user: 'r1', type: 'K3 Forever'}], ['no-dates', {user: 'r2', type: 'K3 Online'}], ['start-only', {user: 'r2', type: 'K3 Online', start: D.start}], ['end-only', {user: 'r2', type: 'K3 Online', end: D.end}],
            ['start-11-back', {user: 'r2', type: 'K3 Online', start: `${Y - 11}-06-01`, end: D.end}], ['end-11-on', {user: 'r2', type: 'K3 Online', start: D.start, end: `${Y + 11}-01-01`}], ['end-11-back', {user: 'r2', type: 'K3 Online', start: `${Y - 10}-01-01`, end: `${Y - 11}-01-01`}], ['start-11-on', {user: 'r2', type: 'K3 Online', start: `${Y + 11}-01-01`, end: `${Y + 10}-01-01`}],
            ['forever-start', {user: 'r2', type: 'K3 Forever', start: D.start}], ['forever-end', {user: 'r2', type: 'K3 Forever', end: D.end}], ['member-empty', {user: 'r2', type: 'K3 Member', ...D}], ['notify-no-contact', {user: 'r2', type: 'K3 Online', ...D, notify: true}]];
        for (const [k, s] of inds) await step(`ind-${k}`, () => S.attempt(J, IND, s, `ind-${k}`), S);
        const insts = [['no-user', {type: 'K3 Campus', institution: 'K3 Range Library', ...D}], ['no-dates', {user: 'r1', type: 'K3 Campus', institution: 'K3 Range Library'}], ['bad-domain', {user: 'r1', type: 'K3 Campus', institution: 'K3 Range Library', domain: 'not a domain', ...D}], ['localhost', {user: 'r1', type: 'K3 Campus', institution: 'K3 Range Library', domain: 'localhost', ...D}],
            ['bare-online', {user: 'r1', type: 'K3 Campus', institution: 'K3 Bare Library', ...D}], ['bare-both', {user: 'r1', type: 'K3 CampusBoth', institution: 'K3 Bare Library', ...D}], ['forever-start', {user: 'r1', type: 'K3 CampusForever', institution: 'K3 Range Library', start: D.start}], ['notify-no-contact', {user: 'r1', type: 'K3 Campus', institution: 'K3 Range Library', ...D, notify: true}]];
        for (const [k, s] of insts) await step(`inst-${k}`, () => S.attempt(J, INST, s, `inst-${k}`), S);
        await step('inst-domains', async () => { const o = {}; for (const d of ['lib.example.org', 'lib.sfu.ca', 'library.museum', 'college.academy', 'uni-lib.example.online', '*.example.org', 'https://lib.example.org']) { const r = await S.attempt(J, INST, {user: 'r3', type: 'K3 Campus', institution: 'K3 Range Library', domain: d, ...D}, `inst-domain-${d.replace(/\W+/g, '-')}`); o[d] = {said: r.said, open: r.open, top: r.top}; } return o; }, S);
        await step('inst-type-asks-membership', async () => {
            const o = {}; await S.edit(J, TYPES, 'K3 CampusForever'); await w().locator('[name="membership"]').check(); o.tick = (await S.save('inst-membership-type')).said;
            await S.create(J, INST); o.membershipBox = await w().locator('[name="membership"]').count(); await S.closeWin();
            const r = await S.attempt(J, INST, {user: 'r4', type: 'K3 CampusForever', institution: 'K3 Range Library'}, 'inst-membership-new'); o.create = {said: r.said, open: r.open, marks: r.marks, top: r.top}; o.list = await S.list(J, INST);
            await S.edit(J, TYPES, 'K3 CampusForever'); await w().locator('[name="membership"]').uncheck(); o.untick = (await S.save(null)).said; const c = await S.attempt(J, INST, {user: 'r4', type: 'K3 CampusForever', institution: 'K3 Range Library', ref: 'REF-CF'}, 'inst-membership-unticked'); o.control = {said: c.said, open: c.open};
            await S.edit(J, TYPES, 'K3 CampusForever'); await w().locator('[name="membership"]').check(); await S.save(null); await S.edit(J, INST, 'REF-CF'); await S.fill(J, {ref: 'REF-CG'}); const e = await S.save('inst-membership-edit'); o.edit = {said: e.said, open: e.open, marks: e.marks}; if (e.open) await S.closeWin();
            await S.edit(J, TYPES, 'K3 CampusForever'); await w().locator('[name="membership"]').uncheck(); await S.save(null); return o;
        }, S);
        await step('good', async () => {
            const o = {}; o.edges = await S.attempt(J, IND, {user: 'r3', type: 'K3 Hidden', start: `${Y - 10}-01-01`, end: `${Y + 10}-12-31`}, 'good-edges'); o.listNow = await S.rows(S.panel(IND)); await S.snap('good-list-now');
            o.forever = (await S.attempt(J, IND, {user: 'r4', type: 'K3 Forever'}, 'good-forever')).said; o.member = (await S.attempt(J, IND, {user: 'r5', type: 'K3 Member', ...D, membership: 'MEM-5'}, 'good-member')).said; o.membershipNotAsked = (await S.attempt(J, IND, {user: 'r6', type: 'K3 Online', ...D, membership: 'MEM-6', ref: 'REF-6'}, 'good-member-not-asked')).said;
            o.status = (await S.attempt(J, IND, {user: 'r7', type: 'K3 Online', ...D, status: 'Other, See Notes'}, 'good-other')).said; o.list = await S.grid(await S.payments(J, IND)); await S.snap('good-list');
            o.bareWithDomain = (await S.attempt(J, INST, {user: 'r1', type: 'K3 Campus', institution: 'K3 Bare Library', domain: 'lib.example.org', mailing: '1 Mail Rd', ref: 'REF-B', ...D}, 'good-inst-domain')).said; o.sameUserAgain = (await S.attempt(J, INST, {user: 'r1', type: 'K3 Campus', institution: 'K3 Range Library', ...D}, 'good-inst-again')).said; o.printBare = (await S.attempt(J, INST, {user: 'r2', type: 'K3 CampusPrint', institution: 'K3 Bare Library', ...D}, 'good-inst-print')).said;
            o.instList = await S.grid(await S.payments(J, INST)); await S.snap('good-inst-list'); await S.edit(J, INST, 'REF-B'); o.instEdit = {domain: await w().locator('[name="domain"]').inputValue(), mailing: await w().locator('[name="institutionMailingAddress"]').inputValue(), institution: await w().locator('[name="institutionId"]').evaluate((e) => e.options[e.selectedIndex]?.text)}; await S.closeWin(); return o;
        }, S);
        await step('edit-to-taken-user', async () => { await S.edit(J, IND, 'REF-6'); await S.pickUser(J, 'r1'); const o = await S.save('edit-taken'); await S.closeWin(); await S.edit(J, IND, 'REF-6'); await S.fill(J, {ref: 'REF-6B'}); const e = await S.save('edit-plain'); o.plain = {said: e.said, open: e.open}; if (e.open) await S.closeWin(); o.list = await S.list(J, IND); return o; }, S);
        await step('edit-notify', async () => { const o = {}; await S.edit(J, IND, 'Kthreer1'); await S.fill(J, {notify: true}); o.ind = await S.save('edit-notify-ind'); await S.closeWin(); await S.edit(J, INST, 'REF-B'); await S.fill(J, {notify: true}); o.inst = await S.save('edit-notify-inst'); await S.closeWin(); return o; }, S);
        for (const [k, c] of [['name-only', NM], ['email-only', EM]]) await step(`notify-${k}`, async () => { await S.as(c.u('mg'), c); return {ind: await S.attempt(c, IND, {user: 'r1', type: 'K3 Online', ...D, notify: true}, `notify-${k}`), inst: await S.attempt(c, INST, {user: 'r1', type: 'K3 Campus', institution: 'K3 Range Library', ...D, notify: true}, `notify-${k}-inst`)}; }, S);
        await step('notify-with-contact', async () => {
            await S.as(NM.u('mg'), NM); const p = await S.payments(NM, POL); await p.locator('[name="subscriptionEmail"]').fill(`${NM.p}desk@mail.test`); await p.locator('[name="subscriptionMailingAddress"]').fill('1 Street'); await p.getByRole('button', {name: 'Save', exact: true}).click(); const o = {policies: await S.said(3000)}; const since = new Date();
            o.save = await S.attempt(NM, IND, {user: 'r2', type: 'K3 Online', ...D, notify: true}, 'notify-with-contact'); await L.sleep(1500); const m = await app.mail.find({to: `${NM.p}r2@mail.test`, since}).catch((e) => String(e.message).slice(0, 200)); o.mail = m && (m.Subject || m.subject || m); return o;
        }, S);
        await step('at-once', async () => { const o = {}; await S.as(J.u('r2'), J); o.before = await S.pdf(J, art); await S.as(J.u('mg'), J); o.save = (await S.attempt(J, IND, {user: 'r2', type: 'K3 Online', ...D}, 'at-once')).said; await S.as(J.u('r2'), J); o.after = await S.pdf(J, art, 'at-once-after'); return o; }, S);
    } finally { await S.close(); }
};

// ================================================================================================== dates
parts.dates = async (app, L) => {
    const {step, IND, PAY} = L; const Y = L.YEAR; const people = [['mg', 'manager'], ['au', 'author'], ...Array.from({length: 24}, (_, i) => [`d${String(i).padStart(2, '0')}`, 'reader'])];
    const J = await L.journal('dat', {issues: L.ISSUE, subscriptionTypes: [{name: 'K3 Online', cost: 40, currency: 'USD', duration: 12}]}, people);
    const art = await L.article(J); let n = 0; const next = () => `d${String(n++).padStart(2, '0')}`; const good = {start: `${Y}-01-01`, end: `${Y + 1}-06-30`};
    const S = await L.session(null, J); const {page} = S;
    const drive = async (name, start, end, how) => {
        const u = next(); await S.create(J, IND); await S.fill(J, {user: u, type: 'K3 Online'}); const o = {typed: {start, end}};
        o.start = await S.typeDate('dateStart', start); if (how === 'pick') { const b = S.W().locator('input[name="dateEnd-removed"]'); await b.click(); await L.sleep(400); await page.locator('#ui-datepicker-div td a').filter({hasText: /^15$/}).first().click(); await L.sleep(300); o.end = (await S.dates()).dateEnd; } else o.end = await S.typeDate('dateEnd', end);
        await S.snap(`${name}-typed`); const r = await S.save(`${name}-saved`); Object.assign(o, {said: r.said, open: r.open, marks: r.marks, top: r.top, sent: r.sent.map((x) => [x.dateStart, x.dateEnd]), afterRefusal: r.dates}); if (r.open) await S.closeWin();
        o.row = (await S.list(J, IND)).find((x) => x.includes(`Kthree${u}`)) || null; if (o.row) { await S.edit(J, IND, `Kthree${u}`); o.editShows = await S.dates(); await S.closeWin(); } return {user: u, ...o};
    };
    try {
        await S.as(J.u('mg'), J);
        const CASES = {'control-typed': [good.start, good.end], 'control-picked': [good.start, null, 'pick'], 'end-feb30': [good.start, `${Y + 1}-02-30`], 'end-9999': [good.start, `${Y + 1}-99-99`], 'end-slashes': [good.start, `31/12/${Y + 1}`], 'end-dashes-dmy': [good.start, `31-12-${Y + 1}`], 'end-short': [good.start, `${Y + 1}-6-3`], 'end-words': [good.start, 'next year'],
            'start-feb30': [`${Y}-02-30`, good.end], 'start-9999': [`${Y}-99-99`, good.end], 'start-slashes': [`31/01/${Y}`, good.end], 'start-words': ['tomorrow', good.end], 'swapped': [`${Y}-12-01`, `${Y}-01-01`], 'same-day': [`${Y}-06-01`, `${Y}-06-01`]};
        for (const [k, v] of Object.entries(CASES)) await step(k, () => drive(k, ...v), S);
        await step('swapped-access', async () => { const u = next(); const o = {}; o.save = (await S.attempt(J, IND, {user: u, type: 'K3 Online', start: `${Y}-12-01`, end: `${Y}-01-01`}, 'swapped-new')).said; o.row = (await S.list(J, IND)).find((x) => x.includes(`Kthree${u}`)); const v = next(); await S.attempt(J, IND, {user: v, type: 'K3 Online', ...good}, null); await S.edit(J, IND, `Kthree${v}`); await S.fill(J, {start: `${Y + 1}-08-01`}); o.byEdit = (await S.save('swapped-edit')).said; o.editRow = (await S.list(J, IND)).find((x) => x.includes(`Kthree${v}`)); await S.as(J.u(u), J); o.reader = await S.pdf(J, art, 'swapped-reader'); await S.as(J.u('mg'), J); return o; }, S);
        // v7 on "Edit": the date typed over a saved one
        await step('edit-dates', async () => {
            const u = next(); const o = {}; await S.attempt(J, IND, {user: u, type: 'K3 Online', ...good}, null); const row = async () => (await S.list(J, IND)).find((x) => x.includes(`Kthree${u}`)); o.made = await row();
            for (const [k, box, v] of [['end-feb30', 'dateEnd', `${Y + 1}-02-30`], ['end-9999', 'dateEnd', `${Y + 1}-99-99`], ['end-slashes', 'dateEnd', `31/12/${Y + 1}`], ['end-dashes-dmy', 'dateEnd', `31-12-${Y + 1}`], ['end-words', 'dateEnd', 'next year'], ['start-9999', 'dateStart', `${Y}-99-99`], ['end-emptied', 'dateEnd', ''], ['control', 'dateEnd', `${Y + 1}-12-31`]]) {
                await S.edit(J, IND, `Kthree${u}`); const t = await S.typeDate(box, v); await S.snap(`edit-dates-${k}-typed`); const r = await S.save(`edit-dates-${k}`); o[k] = {typed: v, box: t.box, sends: t.sends, said: r.said, open: r.open, sent: r.sent.map((x) => [x.dateStart, x.dateEnd]), marks: r.marks}; if (r.open) await S.closeWin(); o[k].row = await row();
            } return o;
        }, S);
        // A28: the boxes after a refused "Save"
        for (const [k, clock] of [['a28-real-day', null], ['a28-the-5th', new Date(Y, 11, 5, 10, 0, 0)], ['a28-the-10th', new Date(Y, 11, 10, 10, 0, 0)]]) await step(k, async () => {
            const Q = clock ? await L.session(null, J, {clock}) : S; const o = {}; const t = clock || new Date(); const today = L.ymd(t); const other = L.ymd(new Date(t.getTime() + 86400000)); const u = next();
            try {
                if (clock) await Q.as(J.u('mg'), J);
                // the box's "today" is the server's: a refused window's answer is handed on with the server's day replaced by the clock's
                if (clock) await Q.page.route(/update-subscription/, async (route) => { const r = await route.fetch(); const b = (await r.text()).split(L.ymd(new Date())).join(today); await route.fulfill({response: r, body: b}); });
                await Q.create(J, IND); await Q.fill(J, {user: u, type: 'K3 Online'}); o.opens = await Q.dates(); o.first = await Q.save(`${k}-1-refused`); o.second = await Q.save(`${k}-2-refused-again`);
                await Q.fill(J, {user: u}); o.typedToday = await Q.typeDate('dateStart', today); await Q.typeDate('dateEnd', good.end); await Q.snap(`${k}-3-today-typed`); o.third = await Q.save(`${k}-4-today-saved`);
                if (o.third.open) { await Q.fill(J, {user: u}); o.typedOther = await Q.typeDate('dateStart', other); o.typedTodayAfterOther = await Q.typeDate('dateStart', today); o.endBox = (await Q.dates()).dateEnd; if (!o.endBox.sends) await Q.typeDate('dateEnd', good.end); o.fourth = await Q.save(`${k}-5-other-then-today`); }
                if (await Q.isOpen()) await Q.closeWin(); o.row = (await Q.list(J, IND)).find((x) => x.includes(`Kthree${u}`)) || null;
                for (const x of ['first', 'second', 'third', 'fourth']) if (o[x]) o[x] = {said: o[x].said, open: o[x].open, before: o[x].before, after: o[x].dates, sent: o[x].sent.map((y) => [y.dateStart, y.dateEnd, y.userId]), marks: o[x].marks};
                return {today, other, ...o};
            } finally { if (clock) await Q.close(); }
        }, S);
        await step('a28-pick-today', async () => { const u = next(); await S.create(J, IND); await S.fill(J, {user: u, type: 'K3 Online'}); await S.save(null); await S.fill(J, {user: u}); const o = {}; for (const b of ['dateStart', 'dateEnd']) { await S.W().locator(`input[name="${b}-removed"]`).click(); await L.sleep(400); o[`${b}Calendar`] = L.flat(await page.locator('#ui-datepicker-div .ui-datepicker-title').innerText().catch(() => null), 80); await page.locator('#ui-datepicker-div td a.ui-state-highlight, #ui-datepicker-div td.ui-datepicker-today a').first().click(); await L.sleep(300); } o.dates = await S.dates(); const r = await S.save('a28-picked'); o.save = {said: r.said, open: r.open}; if (r.open) await S.closeWin(); return o; }, S);
    } finally { await S.close(); }
};

// ================================================================================================== format
parts.format = async (app, L) => {
    const {step, IND, TYPES} = L; const Y = L.YEAR;
    const J = await L.journal('fmt', (p) => ({subscriptionTypes: [{name: 'K3 Online', cost: 40, currency: 'USD', duration: 12}, {name: 'K3 Six', cost: 4, currency: 'USD', duration: 6}, {name: 'K3 One', cost: 4, currency: 'USD', duration: 1}],
        subscriptions: [{user: `${p}m1`, type: 'K3 Six', dateStart: `${Y - 1}-01-01`, dateEnd: `${Y}-08-31`}, {user: `${p}m2`, type: 'K3 One', dateStart: `${Y - 1}-01-01`, dateEnd: `${Y + 1}-01-31`}, {user: `${p}m3`, type: 'K3 Six', dateStart: `${Y - 1}-01-01`, dateEnd: `${Y + 1}-08-31`}, {user: `${p}m4`, type: 'K3 Six', dateStart: `${Y - 1}-01-01`, dateEnd: `${Y + 1}-07-15`}]}),
        [['mg', 'manager'], ...['e0', 'e1', 'e2', 'e3', 'e4', 'm1', 'm2', 'm3', 'm4'].map((k) => [k, 'reader'])]);
    const S = await L.session(null, J); const {page} = S;
    try {
        await S.as(J.u('mg'), J);
        // Rule 20 at a month's end: the new "End" by the type's months from an end on the 31st, and from one in mid-month
        await step('renew-month-end', async () => { const o = {}; for (const k of ['m2', 'm3', 'm4', 'm1']) { const p = await S.payments(J, IND); const before = (await S.rows(p)).find((x) => x.includes(`Kthree${k}`)); await S.pressAction(p, `Kthree${k}`, 'Renew'); await S.W().getByRole('button', {name: 'OK', exact: true}).click(); await S.said(1500); await idle(page); o[k] = {before, after: (await S.list(J, IND)).find((x) => x.includes(`Kthree${k}`))}; } await S.snap('renew-month-end'); return o; }, S);
        await step('set-format', async () => {
            await S.go(S.url(J, '/management/settings/website')); await page.locator('#setup-button').click(); await L.sleep(400); await page.locator('#dateTime-button').click(); await idle(page); await L.sleep(500);
            const f = page.locator('[id="dateTime"] form').first(); const o = {choices: await f.locator('input[type="radio"][name="dateFormatShort-en"]').evaluateAll((e) => e.map((x) => x.value))};
            await f.locator('input[type="radio"][name="dateFormatShort-en"][value="d.m.Y"]').check(); await f.getByRole('button', {name: 'Save', exact: true}).last().click(); o.said = await S.said(3000); await idle(page); await S.snap('set'); return o;
        }, S);
        for (const [k, start, end] of [['own-format', `01.02.${Y}`, `03.06.${Y + 1}`], ['iso', `01.02.${Y}`, `${Y + 1}-06-13`], ['month-first', `01.02.${Y}`, `06.03.${Y + 1}`], ['month-first-13', `01.02.${Y}`, `06.13.${Y + 1}`], ['two-digit-year', `01.02.${Y}`, `03.06.${String(Y + 1).slice(2)}`]]) await step(`format-${k}`, async () => {
            const u = ['e0', 'e1', 'e2', 'e3', 'e4'][['own-format', 'iso', 'month-first', 'month-first-13', 'two-digit-year'].indexOf(k)]; await S.create(J, IND); await S.fill(J, {user: u, type: 'K3 Online'}); const o = {typed: end, start: await S.typeDate('dateStart', start), end: await S.typeDate('dateEnd', end)}; const r = await S.save(`format-${k}`); Object.assign(o, {said: r.said, open: r.open, marks: r.marks, after: r.dates}); if (r.open) await S.closeWin(); o.row = (await S.list(J, IND)).find((x) => x.includes(`Kthree${u}`)) || null; return o;
        }, S);
        await step('format-list', async () => { const rows = await S.list(J, IND); await S.snap('format-list'); return rows; }, S);
    } finally { await S.close(); }
};

// ================================================================================================== manage
parts.manage = async (app, L) => {
    const {step, IND, INST, TYPES, PAY} = L; const Y = L.YEAR; const P = L.addDays;
    const J = await L.journal('mng', (p) => ({issues: L.ISSUE, institutions: [{name: 'K3 Far Library', ipRanges: ['10.0.0.0/8']}, {name: 'K3 Near Library', ipRanges: ['11.0.0.0/8']}, {name: 'K3 Local Library', ipRanges: ['127.0.0.1']}],
        subscriptionTypes: [{name: 'K3 Online', cost: 40, currency: 'USD', duration: 12}, {name: 'K3 Two', cost: 4, currency: 'USD', duration: 2}, {name: 'K3 Forever', cost: 100, currency: 'USD'}, {name: 'K3 Member', cost: 20, currency: 'USD', duration: 12, membership: true}, {name: 'K3 Campus', cost: 500, currency: 'USD', duration: 12, institutional: true}],
        subscriptions: [{user: `${p}on`, type: 'K3 Online', dateStart: `${Y}-01-01`, dateEnd: P(30), referenceNumber: 'REF-ON', notes: '<p>note on</p>'}, {user: `${p}ov`, type: 'K3 Online', status: 'needsInformation', dateStart: `${Y - 1}-01-01`, dateEnd: P(-15)}, {user: `${p}tw`, type: 'K3 Two', dateStart: `${Y}-01-01`, dateEnd: P(-15)},
            {user: `${p}nx`, type: 'K3 Forever'}, {user: `${p}mb`, type: 'K3 Member', membership: 'MEM-77', dateStart: `${Y}-01-01`, dateEnd: P(60)}, {user: `${p}td`, type: 'K3 Online', dateStart: `${Y - 1}-06-01`, dateEnd: P(0)},
            {user: `${p}mg`, type: 'K3 Campus', institution: 'K3 Far Library', domain: 'far.example.org', referenceNumber: 'REF-FAR', dateStart: `${Y}-01-01`, dateEnd: P(10)}, {user: `${p}ct`, type: 'K3 Campus', institution: 'K3 Near Library', domain: 'near.example.org', referenceNumber: 'REF-NEAR', notes: '<p>note near</p>', dateStart: `${Y}-01-01`, dateEnd: P(20)}, {user: `${p}ct`, type: 'K3 Campus', institution: 'K3 Local Library', referenceNumber: 'REF-LOCAL', dateStart: `${Y}-01-01`, dateEnd: P(40)}]}),
        [['mg', 'manager'], ['au', 'author'], ...['on', 'ov', 'tw', 'nx', 'mb', 'td', 'ct'].map((k) => [k, 'reader'])]);
    const F = await L.journal('mn2', (p) => ({issues: L.ISSUE, subscriptionTypes: [{name: 'K3 Online', cost: 40, currency: 'USD', duration: 12}], subscriptions: [{user: `${p}on`, type: 'K3 Online'}]}), [['mg', 'manager'], ['au', 'author'], ['on', 'reader']]);
    const art = await L.article(J); const artF = await L.article(F);
    const S = await L.session(null, J); const {page} = S;
    try {
        await S.as(J.u('mg'), J);
        const search = async (tab, field, match, text, name) => {
            const p = await S.payments(J, tab); const sel = p.locator('select[name="searchField"]'); if (!(await sel.isVisible().catch(() => false))) { await p.getByRole('link', {name: 'Search'}).first().click(); await L.sleep(600); }
            const label = (await sel.locator('option').allInnerTexts()).find((x) => x === field || (field === 'Email' && /^Email/.test(x))); await sel.selectOption({label}); await p.locator('select[name="searchMatch"]').selectOption({label: match}); await p.locator('input[name="search"]').fill(text); const wt = S.watch(/fetch-?grid/i); await p.getByRole('button', {name: 'Search', exact: true}).click(); await L.sleep(900); await idle(page);
            const rows = ((await S.rows(p)) || []).map((r) => r.split(' | ')[0]); const sent = wt.stop().map((x) => x.body); await S.snap(`search-${name}`, {rows}); return {field: label, match, text, rows, sent};
        };
        await step('search-ind', async () => { const o = {all: (await S.list(J, IND)).map((r) => r.split(' | ')[0])}; const u = J.p;
            for (const [k, f, m, t] of [['given', 'Given Name', 'contains', 'NX'], ['given-is', 'Given Name', 'is', 'nx'], ['given-is-part', 'Given Name', 'is', 'N'], ['family', 'Family Name', 'contains', 'threemb'], ['family-is', 'Family Name', 'is', 'Kthreemb'], ['family-is-part', 'Family Name', 'is', 'threemb'], ['user', 'Username', 'contains', `${u}td`], ['user-is', 'Username', 'is', `${u}td`], ['user-is-part', 'Username', 'is', 'td'], ['email', 'Email', 'contains', `${u}ov@`], ['email-is', 'Email', 'is', `${u}ov@mail.test`], ['email-is-part', 'Email', 'is', `${u}ov`],
                ['member', 'Membership', 'contains', 'MEM-77'], ['member-is', 'Membership', 'is', 'MEM-77'], ['member-none', 'Membership', 'contains', 'nothing-like-this'], ['ref', 'Reference Number', 'contains', 'REF-ON'], ['ref-none', 'Reference Number', 'is', 'nothing-like-this'], ['notes', 'Notes', 'contains', 'note on'], ['notes-none', 'Notes', 'is', 'nothing-like-this'], ['none', 'Username', 'contains', 'nothing-like-this'], ['empty', 'Username', 'is', '']]) o[k] = await search(IND, f, m, t, `ind-${k}`); return o; }, S);
        await step('search-inst', async () => { const o = {all: (await S.list(J, INST)).map((r) => r.split(' | ')[0])};
            for (const [k, f, m, t] of [['given', 'Given Name', 'contains', 'CT'], ['family', 'Family Name', 'is', 'Kthreect'], ['user', 'Username', 'contains', `${J.p}mg`], ['email', 'Email', 'is', `${J.p}ct@mail.test`], ['name', 'Institution name', 'contains', 'Far'], ['name-none', 'Institution name', 'is', 'nothing-like-this'], ['domain', 'Domain', 'contains', 'near.example'], ['domain-none', 'Domain', 'is', 'nothing-like-this'], ['ip', 'IP ranges', 'contains', '10.0'], ['ip-none', 'IP ranges', 'is', 'nothing-like-this'], ['member', 'Membership', 'contains', 'nothing-like-this'], ['ref', 'Reference Number', 'contains', 'REF-FAR'], ['ref-none', 'Reference Number', 'is', 'nothing-like-this'], ['notes', 'Notes', 'contains', 'note near'], ['notes-none', 'Notes', 'is', 'nothing-like-this'], ['none', 'Username', 'is', 'nothing-like-this'], ['empty', 'Username', 'contains', '']]) o[k] = await search(INST, f, m, t, `inst-${k}`); return o; }, S);
        await step('renew', async () => {
            const o = {before: await S.list(J, IND), instBefore: await S.list(J, INST)};
            const renew = async (tab, row, answer, name) => { const p = await S.payments(J, tab); await S.pressAction(p, row, 'Renew'); const r = {question: L.flat(await S.W().innerText(), 300), buttons: await S.W().getByRole('button').allInnerTexts()}; await S.snap(`renew-${name}`); await S.W().getByRole('button', {name: answer, exact: true}).click(); r.said = await S.said(2500); await idle(page); r.rowNow = ((await S.rows(p)) || []).find((x) => x.includes(row)); r.rowReloaded = (await S.list(J, tab)).find((x) => x.includes(row)); return r; };
            o.cancel = await renew(IND, 'Kthreeon', 'Cancel', 'cancel'); for (const [k, r] of [['running', 'Kthreeon'], ['ended', 'Kthreeov'], ['ended-two-months', 'Kthreetw'], ['ends-today', 'Kthreetd'], ['running-again', 'Kthreeon']]) o[k] = await renew(IND, r, 'OK', k); o.inst = await renew(INST, 'REF-FAR', 'OK', 'inst'); await S.payments(J, IND); await S.snap('renew-after');
            o.nonExpiring = await S.actions(await S.payments(J, IND), 'Kthreenx'); return o;
        }, S);
        await step('delete-ind', async () => {
            const o = {}; await S.as(F.u('on'), F); o.before = await S.pdf(F, artF, 'delete-ind-before'); await S.as(F.u('mg'), F);
            for (const a of ['Cancel', 'OK']) { const p = await S.payments(F, IND); await S.pressAction(p, 'Kthreeon', 'Delete'); o[a] = {question: L.flat(await S.W().innerText(), 300), buttons: await S.W().getByRole('button').allInnerTexts()}; await S.snap(`delete-ind-${a}`); await S.W().getByRole('button', {name: a, exact: true}).click(); o[a].said = await S.said(2500); await idle(page); o[a].now = await S.rows(p); o[a].reloaded = await S.list(F, IND); }
            await S.as(F.u('on'), F); o.after = await S.pdf(F, artF, 'delete-ind-after'); return o;
        }, S);
        await step('delete-inst', async () => {
            const o = {}; await S.out(); o.before = await S.pdf(J, art, 'delete-inst-before'); await S.as(J.u('mg'), J); const p = await S.payments(J, INST); await S.pressAction(p, 'REF-LOCAL', 'Delete'); o.question = L.flat(await S.W().innerText(), 300); await S.W().getByRole('button', {name: 'OK', exact: true}).click(); o.said = await S.said(2500); o.now = await S.rows(p); o.reloaded = await S.list(J, INST); await S.out(); o.after = await S.pdf(J, art, 'delete-inst-after'); return o;
        }, S);
    } finally { await S.close(); }
};

// ================================================================================================== access
parts.access = async (app, L) => {
    const {step, IND, INST, PAY} = L; const Y = L.YEAR; const P = L.addDays;
    const st = {ni: 'needsInformation', na: 'needsApproval', amp: 'awaitingManualPayment', aop: 'awaitingOnlinePayment', oth: 'other'}; const base = {dateStart: `${Y}-01-01`, dateEnd: P(90)};
    const people = ['none', 'act', ...Object.keys(st), 'prn', 'both', 'nex', 'nexprn', 'nexna', 'fut', 'past', 'tdy', 'sttd', 'bth2'];
    const B = await L.journal('acc', (p) => ({issues: L.ISSUE, subscriptionTypes: [{name: 'Online', cost: 1, currency: 'USD', duration: 12}, {name: 'Print', cost: 1, currency: 'USD', duration: 12, format: 'print'}, {name: 'Both', cost: 1, currency: 'USD', duration: 12, format: 'printOnline'}, {name: 'Forever', cost: 1, currency: 'USD'}, {name: 'ForeverPrint', cost: 1, currency: 'USD', format: 'print'}],
        subscriptions: [{user: `${p}act`, type: 'Online', ...base}, ...Object.entries(st).map(([k, status]) => ({user: `${p}${k}`, type: 'Online', status, ...base})), {user: `${p}prn`, type: 'Print', ...base}, {user: `${p}both`, type: 'Both', ...base}, {user: `${p}nex`, type: 'Forever'}, {user: `${p}nexprn`, type: 'ForeverPrint'}, {user: `${p}nexna`, type: 'Forever', status: 'needsApproval'},
            {user: `${p}fut`, type: 'Online', dateStart: P(1), dateEnd: P(90)}, {user: `${p}past`, type: 'Online', dateStart: `${Y - 1}-01-01`, dateEnd: P(-1)}, {user: `${p}tdy`, type: 'Online', dateStart: `${Y - 1}-06-01`, dateEnd: P(0)}, {user: `${p}sttd`, type: 'Online', dateStart: P(0), dateEnd: P(90)}]}), [['mg', 'manager'], ['au', 'author'], ...people.map((k) => [k, 'reader'])]);
    const C = await L.journal('cmp', (p) => ({issues: L.ISSUE, institutions: [{name: 'K3 Local Library', ipRanges: ['127.0.0.1']}, {name: 'K3 Far Library', ipRanges: ['10.0.0.0/8']}], subscriptionTypes: [{name: 'Campus', cost: 1, currency: 'USD', duration: 12, institutional: true}, {name: 'CampusPrint', cost: 1, currency: 'USD', duration: 12, institutional: true, format: 'print'}, {name: 'CampusForever', cost: 1, currency: 'USD', institutional: true}],
        subscriptions: [{user: `${p}mg`, type: 'Campus', institution: 'K3 Local Library', ...base, referenceNumber: 'REF-C'}]}), [['mg', 'manager'], ['au', 'author'], ['rd', 'reader']]);
    const a = await L.article(B); const c = await L.article(C); const S = await L.session(null, B); const V = await L.session(null, C);
    try {
        await step('individual', async () => { const o = {visitor: await S.pdf(B, a, 'ind-visitor')}; for (const k of people.filter((x) => x !== 'bth2')) { await S.as(B.u(k), B); o[k] = await S.pdf(B, a, `ind-${k}`); } await S.as(B.u('mg'), B); o.list = await S.list(B, IND); await S.snap('ind-list'); return o; }, S);
        await step('institutional', async () => {
            await S.as(C.u('mg'), C); const o = {active: await V.pdf(C, c, 'inst-active')};
            const to = async (k, spec) => { await S.edit(C, INST, 'REF-C'); await S.fill(C, spec); const r = await S.save(`inst-edit-${k}`); if (r.open) await S.closeWin(); o[k] = {said: r.said, row: (await S.list(C, INST))[0], visitor: await V.pdf(C, c, `inst-${k}`)}; };
            for (const s of ['Needs Information', 'Needs Approval', 'Awaiting Manual Payment', 'Awaiting Online Payment', 'Other, See Notes']) await to(s.replace(/\W+/g, '-'), {status: s});
            await to('print', {status: 'Active', type: 'CampusPrint'}); await to('online-again', {type: 'Campus'}); await to('future', {start: P(1)}); await to('ended', {start: `${Y - 1}-01-01`, end: P(-1)}); await to('ends-today', {end: P(0)}); await to('elsewhere', {end: P(90), institution: 'K3 Far Library'}); return o;
        }, S);
    } finally { await S.close(); await V.close(); }
};

// ================================================================================================== policies
parts.policies = async (app, L) => {
    const {step, IND, TYPES, POL, PAY} = L;
    const N = await L.journal('pol', {}, [['mg', 'manager'], ['sm', 'subscriptionManager']]); const E = await L.journal('poe', {payments: {currency: 'USD', paymentPluginName: 'ManualPayment'}}, [['mg', 'manager']]); const B = await L.journal('pob', {payments: PAY}, [['mg', 'manager']]);
    const FR = await L.journal('pfr', {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}}, [['mg', 'manager']]);
    const S = await L.session(null, N); const {page} = S;
    const read = async (p) => { await p.locator('[name="subscriptionName"]').waitFor({timeout: L.T}); return {...(await p.evaluate((root) => { const f = root.querySelector('form'); const lab = (e) => ((f.querySelector(`label[for="${e.id}"]`) || e.closest('label') || {}).innerText || '').replace(/\s+/g, ' ').trim();
        return {fields: [...f.querySelectorAll('input, select, textarea')].filter((e) => e.type !== 'hidden').map((e) => ({name: e.name, type: e.type, label: lab(e), value: e.tagName === 'SELECT' ? e.options[e.selectedIndex]?.text : e.value, checked: /radio|checkbox/.test(e.type) ? e.checked : undefined, disabled: e.disabled || undefined, required: e.required || /required/.test(e.className) || undefined})), lists: Object.fromEntries([...f.querySelectorAll('select')].map((s) => [s.name, [...s.options].map((o) => o.text)]))}; })), text: L.flat(await p.innerText(), 5000)}; };
    const save = async (p, name) => { const wt = S.watch(/saveSubscriptionPolicies/); await p.getByRole('button', {name: 'Save', exact: true}).click(); const said = await S.said(3000); await idle(page).catch(() => {}); await S.snap(name); return {said, sent: wt.stop().length, marks: await p.locator('label.error').filter({visible: true}).evaluateAll((els) => els.map((e) => [e.getAttribute('for'), e.innerText.trim()]))}; };
    const f = (p, n) => p.locator(`[name="${n}"]`);
    try {
        await step('fresh-seeded', async () => { await S.as(N.u('mg'), N); const p = await S.payments(N, POL); const o = await read(p); await S.snap('fresh'); return o; }, S);
        await step('fresh-created', async () => {
            await S.as('admin', N); const c = `u51vk3w${Math.random().toString(36).slice(2, 8)}`; await S.go(app.url('/index.php/index/en/admin/contexts')); await page.getByRole('link', {name: 'Create Journal', exact: true}).click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: L.T}); await idle(page); await L.sleep(500);
            const g = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first(); await g.locator('[id^="context-name-control"]').first().fill(`K3 made ${c}`); await g.locator('[id^="context-acronym-control"]').first().fill('KMT'); await g.locator('[id^="context-urlPath-control"]').fill(c); await g.locator('[id^="context-contactName-control"]').fill('Cora Create'); await g.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await g.locator('select[id^="context-country-control"]').selectOption('CA'); await g.locator('input[name="supportedLocales"][value="en"]').check(); await g.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: L.T}); await g.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await L.sleep(2000); await idle(page);
            const J = {path: c}; const o = {status: r.status()}; const p = await S.payments(J, POL); Object.assign(o, await read(p)); await S.snap('fresh-created'); o.menu = (await S.nav()).entries; o.lists2 = {ind: await S.list(J, IND), types: await S.list(J, TYPES)}; return o;
        }, S);
        await step('refusals', async () => {
            await S.as(N.u('mg'), N); const o = {}; let p = await S.payments(N, POL); o.allEmpty = await save(p, 'refuse-all-empty');
            const full = {subscriptionName: 'Desk', subscriptionEmail: 'desk@mail.test', subscriptionMailingAddress: '1 Street'};
            for (const miss of Object.keys(full)) { p = await S.payments(N, POL); for (const [k, v] of Object.entries(full)) await f(p, k).fill(k === miss ? '' : v); await f(p, 'enableOpenAccessNotification').check(); o[`no-${miss}`] = await save(p, `refuse-no-${miss}`); }
            for (const [k, v] of [['sub-at', 'sub@'], ['no-at', 'sub'], ['two-at', 'sub@@x.org'], ['no-dot', 'sub@x']]) { p = await S.payments(N, POL); for (const [n, x] of Object.entries(full)) await f(p, n).fill(n === 'subscriptionEmail' ? v : x); o[k] = await save(p, `refuse-${k}`); o[k].stored = await f(await S.payments(N, POL), 'subscriptionEmail').inputValue(); }
            return o;
        }, S);
        await step('whole-save', async () => {
            await S.as(B.u('mg'), B); let p = await S.payments(B, POL); for (const [k, v] of Object.entries({subscriptionName: 'K3 Desk', subscriptionEmail: 'k3desk@mail.test', subscriptionPhone: '555-0101', subscriptionMailingAddress: '1 K3 Street'})) await f(p, k).fill(v);
            await p.locator('input[name="subscriptionExpiryPartial"][value="1"]').check(); await f(p, 'numMonthsBeforeSubscriptionExpiryReminder').selectOption({index: 12}); await f(p, 'numWeeksBeforeSubscriptionExpiryReminder').selectOption({index: 3}); await f(p, 'numMonthsAfterSubscriptionExpiryReminder').selectOption({index: 1}); await f(p, 'numWeeksAfterSubscriptionExpiryReminder').selectOption({index: 1});
            for (const x of ['PurchaseIndividual', 'PurchaseInstitutional', 'RenewIndividual', 'RenewInstitutional']) await f(p, `enableSubscriptionOnlinePaymentNotification${x}`).check(); await f(p, 'enableOpenAccessNotification').check();
            const fr = p.frameLocator('iframe[id^="subscriptionAdditionalInformation"]').first().locator('body'); await fr.click().catch(() => {}); await page.keyboard.type('K3 information text'); const o = {save: await save(p, 'whole-saved')}; o.samePage = (await read(p)).fields; p = await S.payments(B, POL); const r = await read(p); o.reloaded = r.fields; o.info = await p.locator('textarea[name^="subscriptionAdditionalInformation"]').first().inputValue().catch(() => null); await S.snap('whole-reloaded');
            await S.out(); await S.go(S.url(B, '/about/subscriptions')); o.reader = L.flat(await page.locator('.page, main').first().innerText().catch(() => null), 800); await S.snap('whole-subscriptions-page'); return o;
        }, S);
        await step('payment-boxes', async () => { const o = {}; for (const [k, j] of [['off', N], ['enabled', E], ['setup', B]]) { await S.as(j.u('mg'), j); const r = await read(await S.payments(j, POL)); o[k] = {boxes: r.fields.filter((x) => /OnlinePaymentNotification/.test(x.name)), note: (r.text.match(/Note: To enable.{0,260}/) || [null])[0]}; await S.snap(`boxes-${k}`); } return o; }, S);
        await step('sm-saves', async () => { await S.as(N.u('sm'), N); let p = await S.payments(N, POL); await f(p, 'subscriptionName').fill('By SM'); await f(p, 'subscriptionEmail').fill('sm@mail.test'); await f(p, 'subscriptionMailingAddress').fill('2 Street'); const o = {save: await save(p, 'sm-saved')}; o.stored = await f(await S.payments(N, POL), 'subscriptionName').inputValue(); return o; }, S);
        await step('two-languages', async () => { await S.as(FR.u('mg'), FR); const p = await S.payments(FR, POL); const o = {info: await p.locator('textarea[name^="subscriptionAdditionalInformation"]').evaluateAll((e) => e.map((x) => x.name))}; await S.snap('two-languages'); return o; }, S);
    } finally { await S.close(); }
};

// ================================================================================================== absence {OMP OPS}
parts.absence = async (app, L) => {
    const {step} = L; const S = await L.session(null, {path: app.contextPath}); const c = {path: app.contextPath}; const {page} = S;
    try { await step('absence', async () => { const o = {}; for (const u of [null, 'reader.rosa', 'manager.maya', 'admin']) { if (u) await S.as(u, c); else await S.out(); const k = u || 'visitor'; const r = await S.go(S.url(c, '/payments')); o[k] = {status: r.status, url: r.url, title: r.title, body: r.body}; await S.snap(`payments-${k}`); if (/maya|admin/.test(k)) { await S.go(S.url(c, '/dashboard/editorial')); o[k].menu = (await S.nav()).entries; } }
        await S.as('manager.maya', c); await S.go(S.url(c, '/management/settings/access')); await page.getByRole('tab', {name: 'Roles', exact: true}).click().catch(() => {}); await idle(page); await L.sleep(600); o.roles = L.flat(await page.getByRole('main').innerText().catch(() => null), 2500); await S.snap('roles-tab'); return o; }, S); } finally { await S.close(); }
};

// ================================================================================================== partial
parts.partial = async (app, L) => {
    const {step} = L; const Y = L.YEAR; const day = (n) => L.ymd(new Date(Date.now() + n * 86400000)); const end = day(-180);
    const J = await L.journal('par', (p) => ({issues: L.ISSUE, subscriptionExpiryPartial: true, subscriptionName: 'K3 Desk', subscriptionEmail: 'k3desk@mail.test', subscriptionMailingAddress: '1 Desk Street',
        subscriptionTypes: [{name: 'K3 Online', cost: 40, currency: 'USD', duration: 12}],
        subscriptions: [{user: `${p}past`, type: 'K3 Online', dateStart: day(-20), dateEnd: end}, {user: `${p}soon`, type: 'K3 Online', dateStart: day(20), dateEnd: end}]}),
    [['mg', 'manager'], ['au', 'author'], ['past', 'reader'], ['soon', 'reader'], ['none', 'reader']]);
    const old = await L.article(J, 'old', {datePublished: day(-300)}); const later = await L.article(J, 'later', {datePublished: day(-100)}); const S = await L.session(null, J);
    try {
        await step('partial', async () => { const o = {year: Y, end, list: null}; await S.as(J.u('mg'), J); o.list = await S.list(J, L.IND); await S.snap('partial-list');
            for (const u of ['past', 'soon', 'none']) { await S.as(J.u(u), J); o[u] = {'published before the end': await S.pdf(J, old, `partial-${u}-old`), 'published after it': await S.pdf(J, later, `partial-${u}-later`)}; } return o; }, S);
    } finally { await S.close(); }
};

// ================================================================================================== institutions
parts.institutions = async (app, L) => {
    const {step} = L; const J = await L.journal('isn', {payments: L.PAY}, [['mg', 'manager'], ['ed', 'editor'], ['pe', 'productionEditor'], ['sm', 'subscriptionManager']]); const S = await L.session(null, J); const {page} = S;
    try {
        await step('institutions', async () => { const o = {}; for (const u of ['mg', 'ed', 'pe', 'sm']) { await S.as(J.u(u), J); await S.go(S.url(J, '/payments')); await page.getByRole('navigation').getByRole('link', {name: 'Institutions', exact: true}).first().click(); await idle(page); await L.sleep(800);
            o[u] = {url: L.strip(page.url()), main: L.flat(await page.locator('main, .app__page, body').first().innerText().catch(() => null), 200), add: await page.getByRole('button', {name: 'Add Institution'}).count()}; await S.snap(`institutions-${u}`); } return o; }, S);
    } finally { await S.close(); }
};

const PARTS = (process.env.PART || '').split(',').filter(Boolean);
for (const p of PARTS) if (!parts[p]) throw new Error(`PART= one or more of ${Object.keys(parts).join(', ')}`);
if (!PARTS.length) throw new Error(`PART= one or more of ${Object.keys(parts).join(', ')}`);
forEachApp(async (app) => {
    appName = app.name; await take();
    try { for (const p of PARTS) { if ((app.name === 'ojs') === (p === 'absence')) { console.log(`[k3] ${p} is not for ${app.name}`); continue; } const L = make(app, p, screen); L.loc = kit.loc; try { await parts[p](app, L); } catch (e) { L.fact('PART.FAILED', String(e.stack || e).slice(0, 900)); } } } finally { await give(); }
});
