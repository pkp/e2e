// Helpers of U51 claim check K5 on stable-3_5_0 (k5.js beside it is the run; this file has none of its own): the seeds, a
// reader's page as data, a page opened by its address or by a press, the block. Nothing asserts, the reader judges.
// The staff side (the "Payments" page's lists and windows) comes from ../K3/lib.js, the sibling chunk's helpers.
const kit = require('../../../probe');
const staff = require('../K3/lib.js');
const {record, idle, tag, sql, serverLog} = kit;

const PAY = {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Send a cheque to the K5 desk.'};
const INFO = {subscriptionName: 'K5 Subscriptions Desk', subscriptionEmail: 'k5desk@mail.test', subscriptionPhone: '+1 555 0100',
    subscriptionMailingAddress: '1 Desk Road\nTide City', subscriptionAdditionalInformation: '<p>K5 information for readers.</p>'};
const TY = {
    ind: {name: 'K5 Individual', cost: 10, currency: 'USD', duration: 12, description: '<p>One reader, one year.</p>'},
    hid: {name: 'K5 Hidden', cost: 5, currency: 'USD', duration: 12, hidden: true},
    mem: {name: 'K5 Member', cost: 7, currency: 'USD', duration: 12, membership: true},
    fev: {name: 'K5 Forever', cost: 50, currency: 'USD', format: 'printOnline'},
    prt: {name: 'K5 Paper', cost: 9, currency: 'USD', duration: 12, format: 'print'},
    ins: {name: 'K5 Institutional', cost: 100, currency: 'USD', duration: 12, institutional: true, description: '<p>A campus, a year.</p>'},
    lib: {name: 'K5 Library', cost: 200, currency: 'USD', duration: 6, institutional: true},
    ife: {name: 'K5 Campus Forever', cost: 900, currency: 'USD', institutional: true},
    ihd: {name: 'K5 Inst Hidden', cost: 90, currency: 'USD', duration: 12, institutional: true, hidden: true},
};
const NOISE = /Deprecated|Warning|Notice|Fatal|Uncaught|exception/i;

module.exports = function make(app, part, screen) {
    const L = staff(app, part, screen);
    Object.assign(L, {PAY, INFO, TY, sql: (q) => sql(app, q)});
    L.fact = (k, v) => { record(`facts-${part}`, {[k]: v}, {merge: true}); console.log(`[k5 ${part} ${k}]`, JSON.stringify(v).slice(0, 700)); };
    const {flat, sleep, strip} = L;
    const log = serverLog(app);

    /** A scratch journal, the block placed unless `sidebar` says otherwise; `people` is [[key, role], …]; a subscription's user is a key. */
    L.journal = async (key, spec = {}, people = [['mg', 'manager'], ['rd', 'reader']]) => {
        const p = tag('u51vk5') + key;
        const {subscriptions, context, ...rest} = spec;
        const r = await app.api.createContext({tag: p, publishingMode: 'subscription', sidebar: ['subscriptionblockplugin'], ...rest,
            context: {name: `U51 K5 ${key}`, acronym: 'KFIVE', contactName: 'K5 Principal', contactEmail: `${p}pc@mail.test`, ...(context || {})},
            users: people.map(([k, role]) => ({username: `${p}${k}`, roles: [].concat(role), givenName: k.toUpperCase(), familyName: `Kfive${k}`})),
            ...(subscriptions ? {subscriptions: subscriptions.map((s) => ({...s, user: s.user === 'admin' ? 'admin' : `${p}${s.user}`}))} : {})});
        const c = {key, p, path: r.path || p, id: r.contextId, users: Object.fromEntries((r.users || []).map((u) => [u.username.slice(p.length), u.id])), issues: r.issues || [], subs: r.subscriptions || []};
        c.u = (k) => (k === 'admin' ? 'admin' : `${p}${k}`);
        c.db = (k) => L.sql(`select s.status, s.date_start, s.date_end, coalesce(s.membership,''), (select setting_value from subscription_type_settings ts where ts.type_id=s.type_id and ts.setting_name='name' and ts.locale='en') from subscriptions s where s.journal_id=${c.id} and s.user_id=${c.users[k] || 1} order by s.subscription_id`);
        return c;
    };
    L.article = async (c, k = 'a') => {
        const r = await app.api.createSubmission({tag: `${c.p}${k}`, context: c.path, submitter: c.u('au'), title: `K5 article ${k} ${c.p}`,
            galleys: [{label: 'PDF', file: 'article.pdf'}], issue: {volume: 1, number: 1, year: 2026}, published: true});
        return {id: r.submissionId, pub: r.publicationId};
    };
    L.HOME = (f, c) => new RegExp(`^/index\\.php/${c.path}(/en)?(/index)?/?$`).test((f && f.url) || '');

    /** A session with the reader's side added to K3's. */
    const session = L.session;
    L.session = async (user, c, o) => {
        const S = await session(user, c, o);
        const {page} = S;
        S.read = () => page.evaluate(() => {
            const t = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const vis = (e) => e.getClientRects().length > 0;
            const main = document.querySelector('.pkp_structure_main') || document.body;
            const blk = document.querySelector('.pkp_structure_sidebar .block_subscription');
            const path = (h) => (h || '').replace(location.origin, '');
            return {
                url: location.pathname + location.search + location.hash, title: document.title,
                breadcrumb: t((main.querySelector('.cmp_breadcrumbs') || {}).innerText) || undefined,
                h1: [...main.querySelectorAll('h1')].filter(vis).map((e) => t(e.innerText)), heads: [...main.querySelectorAll('h2, h3')].filter(vis).map((e) => t(e.innerText)),
                paras: [...main.querySelectorAll('p')].filter(vis).map((e) => t(e.innerText)).filter(Boolean).slice(0, 20),
                tables: [...main.querySelectorAll('table')].filter(vis).map((tb) => [...tb.querySelectorAll('tr')].map((tr) => [...tr.children].map((x) => t(x.innerText)).join(' | '))),
                contact: main.querySelector('.cmp_subscription_contact') ? [...main.querySelectorAll('.cmp_subscription_contact > .description, .cmp_subscription_contact .contact > *')].map((d) => `${d.className || d.tagName}: ${t(d.innerText)}${d.querySelector('a') ? ` [${d.querySelector('a').getAttribute('href')}]` : ''}`) : undefined,
                links: [...main.querySelectorAll('a')].filter(vis).filter((a) => /Purchase|Renew|View Available|Send notification|Continue|Cancel/.test(a.innerText)).map((a) => `${t(a.innerText)} -> ${path(a.getAttribute('href'))}`),
                forms: [...main.querySelectorAll('form')].filter(vis).filter((f) => f.id === 'subscriptionForm').map((f) => ({action: path(f.getAttribute('action')), legend: [...f.querySelectorAll('legend')].map((l) => t(l.innerText)),
                    errors: t((f.querySelector('#formErrors, .pkp_form_error, .cmp_notification, .cmp_form_error') || {}).innerText) || null, marked: [...f.querySelectorAll('[aria-invalid="true"], .error')].map((e) => e.name || e.className),
                    fields: [...f.querySelectorAll('input:not([type=hidden]), select, textarea')].map((el) => ({name: el.name, required: el.required, label: t((el.closest('label') || {}).innerText).slice(0, 80),
                        value: el.tagName === 'SELECT' ? t(el.options[el.selectedIndex] && el.options[el.selectedIndex].text) : el.value, options: el.tagName === 'SELECT' ? [...el.options].map((x) => t(x.text)) : undefined})),
                    buttons: [...f.querySelectorAll('button, .buttons a')].filter(vis).map((b) => t(b.innerText)), text: t(f.innerText).slice(0, 1200)})),
                said: [...document.querySelectorAll('.cmp_notification, .pkp_notification, [role=alert], #formErrors, .pkp_form_error')].filter(vis).map((e) => t(e.innerText)).filter(Boolean),
                block: blk ? [...blk.querySelectorAll('h2, p')].map((e) => t(e.innerText)) : null,
                blockLinks: blk ? [...blk.querySelectorAll('a')].map((a) => `${t(a.innerText)} -> ${path(a.getAttribute('href'))}`) : undefined,
                login: !!document.querySelector('form.cmp_form.login, form#login') || undefined, pdf: !!document.querySelector('header.header_view') || undefined,
                chars: t(document.body.innerText).length, text: t(main.innerText).slice(0, 400),
            };
        }).catch((e) => ({err: flat(e.message, 200)}));
        /** What a move left behind: the answers of the main frame, the browser's questions, the server's own lines. */
        const around = async (name, fn) => {
            const chain = []; const d0 = S.dialogs.length; const from = log.mark();
            const on = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${r.request().method()} ${strip(r.url())}`); } catch (e) { /* gone */ } };
            page.on('response', on);
            await fn(); await idle(page).catch(() => {}); await sleep(150);
            page.off('response', on);
            const s = await S.snap(name); const f = await S.read();
            Object.assign(f, {chain, notices: s.notices && s.notices.length ? s.notices : undefined, asked: S.dialogs.length > d0 ? S.dialogs.slice(d0) : undefined});
            const said = log.requests(from).flatMap((r) => r.lines.filter((l) => NOISE.test(l)).map((l) => `${r.path} :: ${flat(l.replace(/^\[[^\]]*\]\s*/, ''), 260)}`));
            if (said.length) f.server = said;
            record(`${part}-${name}`, {facts: f}, {merge: true});
            return f;
        };
        S.open1 = (url, name) => around(name, () => page.goto(url).catch(() => {}));
        S.at = (ctx, p, name) => S.open1(S.url(ctx, p), name);
        S.press = async (loc, name) => {
            const n = await loc.count(); if (!n) { const f = {missing: true}; record(`${part}-${name}`, f); return f; }
            const pressed = flat(await loc.first().innerText().catch(() => ''), 80);
            const f = await around(name, async () => { const nav = page.waitForNavigation({timeout: 15_000, waitUntil: 'load'}).catch(() => null); await loc.first().click(); await nav; });
            return {pressed, ...f};
        };
        S.back = (name) => around(name, () => page.goBack().catch(() => {}));
        S.reload = (name) => around(name, () => page.reload().catch(() => {}));
        const main = page.locator('.pkp_structure_main');
        S.form = page.locator('form#subscriptionForm');
        S.submit = S.form.locator('button.submit');
        S.ind = main.locator('.my_subscription_individual'); S.inst = main.locator('.my_subscriptions_institutional');
        S.newInd = main.locator('a[href*="purchaseSubscription/individual"]').filter({hasText: 'Purchase New Subscription'});
        S.newInst = main.locator('a[href*="purchaseSubscription/institutional"]').filter({hasText: 'Purchase New Subscription'});
        S.types = main.getByRole('link', {name: 'View Available Subscription Types'});
        S.btn = (scope, text) => scope.locator('a.cmp_button').filter({hasText: new RegExp(`^\\s*${text}\\s*$`)});
        S.blockLink = (text) => page.locator('.block_subscription a').filter({hasText: text});
        S.pick = async (name) => { const o = (await S.form.locator('select[name="typeId"] option').allInnerTexts()).map((x) => x.trim()).find((x) => x.startsWith(name)); await S.form.locator('select[name="typeId"]').selectOption({label: o}); return o; };
        /** The PDF of an article, opened from its page. */
        S.galley = async (ctx, art, name) => {
            await page.goto(S.url(ctx, `/article/view/${art.id}`)); await idle(page).catch(() => {});
            const f = await S.press(page.locator('.item.galleys a.obj_galley_link'), name);
            return {opened: !!f.pdf, url: f.url, chain: f.chain, h1: f.h1};
        };
        return S;
    };
    /** The parts of a page's facts a claim reads. */
    L.short = (f) => f && Object.fromEntries(Object.entries({url: f.url, chain: f.chain, h1: f.h1, heads: f.heads, tables: f.tables, links: f.links, forms: f.forms, said: f.said, notices: f.notices, asked: f.asked, block: f.block, pdf: f.pdf, login: f.login, server: f.server, missing: f.missing, chars: f.chars < 5 ? f.chars : undefined}).filter(([, v]) => v !== undefined && v !== null && !(Array.isArray(v) && !v.length)));
    return L;
};
