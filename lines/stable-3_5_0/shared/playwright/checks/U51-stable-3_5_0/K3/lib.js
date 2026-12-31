// Helpers of U51 claim check K3 on stable-3_5_0 (k3.js beside it is the run; this file has none of its own).
// The lists and windows of the "Payments" page are read and pressed here; nothing asserts, the reader judges.
const kit = require('../../../probe');
const {launch, signIn, signOut, shot, record, loc, note, idle, tag, sql} = kit;

const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return ymd(d); };
const YEAR = new Date().getFullYear();
const TABS = ['Individual Subscriptions', 'Institutional Subscriptions', 'Subscription Types', 'Subscription Policies', 'Payment Types', 'Payments'];
const [IND, INST, TYPES, POL] = TABS;
const DENIED = /does not have access to this operation/i;
const PAY = {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Pay by cheque to K3.'};

module.exports = function make(app, part, screen) {
    const L = {app, T, sleep, flat, ymd, addDays, YEAR, TABS, IND, INST, TYPES, POL, PAY, note, tag, sql};
    const strip = (u) => String(u).replace(app.baseURL, '').replace(/^https?:\/\/[^/]+/, '');
    L.strip = strip;
    L.fact = (k, v) => { record(`facts-${part}`, {[k]: v}, {merge: true}); console.log(`[k3 ${part} ${k}]`, JSON.stringify(v).slice(0, 1500)); };

    // ------------------------------------------------------------------ seeds
    /** A scratch journal; `people` is [[key, roleKey, familyName?], …]. */
    L.journal = async (key, spec = {}, people = [['mg', 'manager']]) => {
        const p = tag('u51vk3') + key;
        const s = typeof spec === 'function' ? spec(p) : spec;
        const {context, ...rest} = s;
        const r = await app.api.createContext({tag: p, publishingMode: 'subscription', ...rest,
            context: {name: `U51 K3 ${key}`, acronym: 'KTHREE', contactName: 'K3 Principal', contactEmail: `${p}pc@mail.test`, ...(context || {})},
            users: people.map(([k, role]) => ({username: `${p}${k}`, roles: [].concat(role), givenName: k.toUpperCase(), familyName: `Kthree${k}`}))});
        const c = {key, p, path: r.path || p, id: r.contextId, users: Object.fromEntries((r.users || []).map((u) => [u.username.slice(p.length), u.id])), issues: r.issues || [], raw: r};
        c.u = (k) => (k === 'admin' ? 'admin' : `${p}${k}`);
        return c;
    };
    L.article = async (c, k = 'a', extra = {}) => {
        const r = await app.api.createSubmission({tag: `${c.p}${k}`, context: c.path, submitter: c.u('au'), title: `K3 article ${k} ${c.p}`,
            galleys: [{label: 'PDF', file: 'article.pdf'}], issue: {volume: 1, number: 1, year: 2026}, published: true, ...extra});
        return {id: r.submissionId, pub: r.publicationId};
    };
    L.ISSUE = [{volume: 1, number: 1, year: 2026, published: true}];

    // ------------------------------------------------------------------ a browser
    L.session = async (user, c, {clock} = {}) => {
        const {page, close} = await launch(app);
        const S = {page, close, who: user || 'visitor', dialogs: [], answer: 'accept'};
        if (clock) await page.clock.setFixedTime(clock);
        page.on('dialog', (d) => { S.dialogs.push({type: d.type(), message: d.message(), answered: S.answer}); (S.answer === 'accept' ? d.accept() : d.dismiss()).catch(() => {}); });
        S.url = (ctx, p) => app.url(`/index.php/${ctx.path}${p}`);
        S.snap = async (name, extra = {}) => {
            let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: String(e.message).slice(0, 200)}; }
            Object.assign(s, extra, {who: S.who, dialogs: S.dialogs.slice()});
            record(`${part}-${name}`, s); await shot(page, `${part}-${name}`).catch(() => {});
            return s;
        };
        S.as = async (u, ctx) => { await signIn(page, u, {contextPath: ctx.path}); await idle(page).catch(() => {}); S.who = u; };
        S.out = async () => { await signOut(page).catch(() => {}); S.who = 'visitor'; };
        S.where = async () => {
            const body = await page.locator('body').innerText().catch(() => '');
            return {url: strip(page.url()), title: await page.title().catch(() => null), h1: (await page.locator('h1:visible').allInnerTexts().catch(() => [])).map((x) => flat(x, 100)),
                denied: DENIED.test(body), login: /\/login(\?|$|\/)/.test(page.url()), body: flat(body, 300)};
        };
        S.go = async (url) => { const r = await page.goto(url).catch((e) => ({err: String(e.message).slice(0, 150)})); await idle(page).catch(() => {}); return {status: r && r.status ? r.status() : r && r.err, ...(await S.where())}; };
        /** The back office's side menu, every entry with whether it is on screen. */
        S.nav = async () => {
            const nav = page.locator('#app-nav, nav.app__nav').first();
            if (!(await nav.count())) return {present: false};
            return {present: true, visible: await nav.isVisible(), entries: await nav.evaluate((n) => [...new Set([...n.querySelectorAll('a')].map((a) => (a.textContent || '').replace(/\s+/g, ' ').trim()).filter(Boolean))])};
        };
        S.W = () => page.locator('[role="dialog"]:visible').last();
        S.panel = (name) => page.getByRole('tabpanel', {name, exact: true});
        S.tab = async (name) => {
            await page.getByRole('main').getByRole('tab', {name, exact: true}).click(); await idle(page); await sleep(300);
            await S.panel(name).locator('table, form').first().waitFor({timeout: T}).catch(() => {}); await idle(page);
            return S.panel(name);
        };
        S.payments = async (ctx, name) => {
            await page.goto(S.url(ctx, '/payments')); await idle(page);
            await S.panel(IND).locator('table').first().waitFor({timeout: T}).catch(() => {});
            return name && name !== IND ? S.tab(name) : S.panel(IND);
        };
        S.selectedTab = async () => flat(await page.locator('[role=tab][aria-selected="true"]').first().innerText().catch(() => null), 80);
        // ---- lists
        S.grid = async (scope) => scope.evaluate((root) => [...root.querySelectorAll('table')].filter((t) => t.getClientRects().length).map((t) => ({
            columns: [...t.querySelectorAll('thead th')].map((th) => th.innerText.trim()),
            rows: [...t.querySelectorAll('tbody tr')].filter((tr) => tr.getClientRects().length && !tr.classList.contains('row_controls')).map((tr) =>
                [...tr.querySelectorAll('td')].map((td) => { const c = td.cloneNode(true); c.querySelectorAll('a.show_extras, a.hide_extras').forEach((a) => a.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); }).join(' | ')),
        }))).catch((e) => [{err: String(e.message).slice(0, 200)}]);
        S.rows = async (scope) => { const g = await S.grid(scope); return (g.find((x) => x.rows) || {rows: null}).rows; };
        S.row = (scope, text) => scope.locator('tr.gridRow:not(.row_controls)').filter({hasText: text}).first();
        S.controls = async (scope, text) => {
            const row = S.row(scope, text); await row.waitFor({timeout: T});
            const ctl = row.locator('xpath=following-sibling::tr[contains(@class,"row_controls")][1]');
            for (let i = 0; i < 3 && !(await ctl.isVisible().catch(() => false)); i++) { await row.locator('a.show_extras').click(); await sleep(500); }
            return ctl;
        };
        S.actions = async (scope, text) => { const c = await S.controls(scope, text); return (await c.locator('a').filter({visible: true}).allInnerTexts()).map((x) => x.trim()); };
        S.pressAction = async (scope, text, link) => { const c = await S.controls(scope, text); await c.getByRole('link', {name: link, exact: true}).click(); await sleep(700); await idle(page).catch(() => {}); };
        S.list = async (ctx, tab) => { const p = await S.payments(ctx, tab); return S.rows(p); };
        // ---- notices, requests
        S.said = async (ms = 4000) => {
            const seen = new Set(); const end = Date.now() + ms;
            while (Date.now() < end) {
                for (const x of await page.evaluate(() => [...document.querySelectorAll('.pkp_notification, .pkpNotification, [role="alert"], [role="status"], .pkp_form_error, label.error')]
                    .filter((e) => e.getClientRects().length).map((e) => (e.matches('label.error') ? 'under a box: ' : '') + e.innerText.replace(/\s+/g, ' ').trim()).filter((x) => x && x !== 'under a box: ')).catch(() => [])) seen.add(x);
                await sleep(150);
            }
            return [...seen];
        };
        S.watch = (re) => {
            const sent = [];
            const h = (r) => { if (r.method() !== 'GET' && re.test(r.url())) { let body = {}; try { body = Object.fromEntries(new URLSearchParams(r.postData() || '')); delete body.csrfToken; } catch (e) { /* multipart */ } sent.push({to: r.url().replace(/^.*\$\$\$call\$\$\$/, '').replace(/^.*index\.php/, '').slice(0, 140), body}); } };
            page.on('request', h);
            return {sent, stop: () => { page.off('request', h); return sent; }};
        };
        // ---- windows
        S.settle = async () => {
            await S.W().locator('form').first().waitFor({timeout: T}).catch(() => {}); await idle(page); 
            if (await S.W().locator('#subscriberSelectGridContainer').count()) await S.W().locator('#subscriberSelectGridContainer table').first().waitFor({timeout: T}).catch(() => {});
            await idle(page); await sleep(400); return S.W();
        };
        S.open = async (link) => { await page.getByRole('main').getByRole('link', {name: link, exact: true}).filter({visible: true}).first().click(); return S.settle(); };
        S.edit = async (ctx, tab, text) => { const p = await S.payments(ctx, tab); await S.pressAction(p, text, 'Edit'); return S.settle(); };
        S.create = async (ctx, tab) => { await S.payments(ctx, tab); return S.open(tab === TYPES ? 'Create New Subscription Type' : 'Create New Subscription'); };
        S.isOpen = async () => (await S.W().count()) > 0 && (await S.W().locator('form').count()) > 0;
        S.closeWin = async () => {
            for (let i = 0; i < 2 && (await S.W().count()); i++) { const b = S.W().getByRole('button', {name: 'Close', exact: true}).first(); if (await b.count()) await b.click().catch(() => {}); await sleep(900); await idle(page).catch(() => {}); }
        };
        S.winText = async (n = 2500) => flat(await S.W().innerText().catch(() => null), n);
        S.pickUser = async (ctx, k) => {
            const w = S.W(); const id = k === 'admin' ? 1 : ctx.users[k];
            const sb = w.locator('form#userSearchForm input[name="search"]').first();
            await sb.fill(k === 'admin' ? 'admin' : ctx.u(k)); await sb.press('Enter'); await idle(page); await sleep(700);
            await w.locator(`input[type="radio"]#user_${id}, input[type="radio"][name="userId"][value="${id}"]`).first().check({timeout: 10_000});
        };
        /** Type a date the way a person does: the box emptied, the keys, then a press on the window's own heading. */
        S.typeDate = async (which, value, {leave = true} = {}) => {
            const w = S.W(); const box = w.locator(`input[name="${which}-removed"]`);
            await box.click(); await page.keyboard.press('Control+A'); await page.keyboard.press('Delete');
            if (value) await page.keyboard.type(value, {delay: 15});
            const cal = page.locator('#ui-datepicker-div'); const calShown = await cal.isVisible().catch(() => false);
            const month = calShown ? flat(await cal.locator('.ui-datepicker-title').innerText().catch(() => null), 80) : null;
            if (calShown) { await page.keyboard.press('Escape'); await sleep(350); }
            if (leave) { await box.evaluate((e) => e.blur()); await sleep(150); }
            return {calShown, month, ...(await S.dates())[which]};
        };
        S.dates = async () => S.W().evaluate((w) => Object.fromEntries(['dateStart', 'dateEnd'].map((n) => {
            const b = w.querySelector(`[name="${n}-removed"]`), h = w.querySelector(`input[name="${n}"]`); return [n, {box: b && b.value, sends: h && h.value}]; }))).catch(() => null);
        S.fill = async (ctx, s) => {
            const w = S.W();
            if (s.user) await S.pickUser(ctx, s.user);
            if (s.type) { const o = (await w.locator('[name="typeId"] option').allInnerTexts()).map((x) => x.trim()).find((x) => x.startsWith(`${s.type} - `)); await w.locator('[name="typeId"]').selectOption({label: o}); }
            if (s.status) await w.locator('[name="status"]').selectOption({label: s.status});
            if (s.institution) await w.locator('[name="institutionId"]').selectOption({label: s.institution});
            if (s.start !== undefined) await S.typeDate('dateStart', s.start);
            if (s.end !== undefined) await S.typeDate('dateEnd', s.end);
            if (s.membership !== undefined) await w.locator('[name="membership"]').fill(s.membership);
            if (s.ref !== undefined) await w.locator('[name="referenceNumber"]').fill(s.ref);
            if (s.mailing !== undefined) await w.locator('[name="institutionMailingAddress"]').fill(s.mailing);
            if (s.domain !== undefined) await w.locator('[name="domain"]').fill(s.domain);
            if (s.notify) await w.locator('[name="notifyEmail"]').check();
        };
        /** Press the window's "Save" alone and say what followed. */
        S.save = async (name, extra = {}) => {
            const w = S.W(); const before = await S.dates().catch(() => null); const wt = S.watch(/update-?subscription|saveSubscriptionPolicies/i);
            await w.getByRole('button', {name: 'Save', exact: true}).first().click();
            const said = await S.said(3500); await idle(page).catch(() => {}); await sleep(300);
            const sent = wt.stop(); const open = await S.isOpen();
            const marks = open ? (await S.W().locator('label.error').filter({visible: true}).allInnerTexts().catch(() => [])) : [];
            const r = {before, sent: sent.map((x) => x.body), said, open, marks, dates: open ? await S.dates() : null, top: open ? flat(await S.W().locator('.pkp_form_error, .pkp_notification, #formErrors').filter({visible: true}).allInnerTexts().then((a) => a.join(' // ')).catch(() => null), 600) : null};
            if (name) await S.snap(name, {save: r, ...extra});
            return r;
        };
        S.attempt = async (ctx, tab, spec, name) => { await S.create(ctx, tab); await S.fill(ctx, spec); const r = await S.save(name); if (r.open) { await S.closeWin(); } return r; };
        // ---- readers
        S.pdf = async (ctx, art, name) => {
            const r = await S.go(S.url(ctx, `/article/view/${art.id}`)); const link = page.locator('a.obj_galley_link').first();
            if (!(await link.count())) return {article: r.url, noLink: true};
            const cls = await link.getAttribute('class'); const text = flat(await link.innerText(), 120);
            await link.click(); await page.waitForLoadState('load').catch(() => {}); await sleep(300); await idle(page).catch(() => {});
            const w = await S.where();
            const o = {opened: !w.login && !w.denied && /\/view\/\d+\/\d+/.test(w.url), landed: w.url, padlock: /restricted/.test(cls || ''), link: text};
            if (name) await S.snap(name, {pdf: o});
            return o;
        };
        return S;
    };
    /** A step: its answer is a fact; a throw is a FAILED fact with a picture, and the part goes on. */
    L.step = async (name, fn, S) => {
        if (process.env.STEPS && !process.env.STEPS.split(',').includes(name)) return null;
        try { const v = await fn(); if (v !== undefined) L.fact(name, v); return v; } catch (e) {
            L.fact(`${name}.FAILED`, String(e.stack || e).split('\n').slice(0, 5).join(' | ').slice(0, 900));
            if (S) { await S.snap(`zz-failed-${name}`).catch(() => {}); S.answer = 'accept'; await S.closeWin().catch(() => {}); }
            return null;
        }
    };
    return L;
};
