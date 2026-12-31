// U51 on stable-3_5_0, claim check chunk K2: who may open restricted content, the fees, partial expiry
// (lines/stable-3_5_0/docs/specs/U51-subscriptions.md: the definitions above the Actors table and its row "Open a restricted
// galley"; Rules 11, 11a, 12, 13 and 23; Settings bullets 3, 5, 6, 7; register A5, A6, A7, A14, A20, A33).
//
// Parts (PART=…, comma separated; default all of the app's). Each seeds its own scratch journals and keeps them in
// outFile('k2-state-<part>.json'); the parts that save settings or plant rows (reg, buy, policy, stage, settings, noadmin)
// want a new PROBE_RUN, or their state file deleted, to run again.
//   OJS  intro     the accounts and roles the Actors intro names; "Subscription Manager" on Users & Roles
//        who       every role on a journal with payments set up and both fees: the galleys, the locks, the home page
//        noadmin   the Site Administrator with no role in the journal (the kit's sql() deletes the scratch role row)
//        subs      one reader per kind of individual subscription: active, non-expiring, print, waiting, future, ended
//        inst      an institution covering 127.0.0.1, and one that does not
//        reg       "Users must be registered…": as it arrives, ticked on screen; four journals
//        pay       Rule 12 per payment state: the visitor's message, signing in there, the Reader's landing
//        buy       A6, A20, A33: the manual method's notification, the manager's pages; planted purchases (sql) and the fees emptied
//        policy    Rule 23, A7: "Full expiry", "Partial expiry" chosen on screen, back; individual and institutional; a second version
//        stage     an article published from Production and one from Copyediting: who opens them, and that neither can be sent back
//        settings  "Payment Types" and "Site Access Options" as they arrive (seeded, and on "Create Journal"); A14 on screen
//   OMP, OPS  absence   the addresses, the tabs, a file opened by a visitor and a Reader
//
// Run, per app, twice (PROBE_RUN=s1, then s2), parts side by side through bin/par.sh. The script takes the app's shared lock
// itself and gives it up between screens every HOLD seconds, so it is not run under a bin/app-lock.sh of the caller:
//   PKP_E2E_LINE=stable-3_5_0 PART=who PROBE_RUN=s1 PROBE_FEATURE=U51-stable-3_5_0 PROBE_AGENT=ccK2 \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U51-stable-3_5_0/K2/k2.js
// Facts: k2-facts-<part>-<run>-<app>.json (a step that stopped has a "<step>.FAILED" fact); screens <part>-….json / .png.
// STEPS=a,b narrows a part to the steps named (its seed always runs). No other script. No assertions: the reader judges.
const fs = require('fs');
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {forEachApp, launch, signIn, signOut, shot, record, loc, idle, tag, outFile, users, sql} = kit;

const HOLD = 150;
let holder = null, heldSince = 0, appName = null;
const take = () => new Promise((resolve, reject) => {
    const h = spawn('bin/app-lock.sh', ['shared', appName, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: path.resolve(__dirname, '../../../../../../..'), stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const screen = async (...a) => { const s = await kit.screen(...a); if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } return s; };

const T = 30_000;
const PARTS_OF = {ojs: ['intro', 'who', 'noadmin', 'subs', 'inst', 'reg', 'pay', 'buy', 'policy', 'stage', 'settings'], omp: ['absence'], ops: ['absence']};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 1500) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const YEAR = new Date().getFullYear();
const day = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const PDF = {label: 'PDF', file: 'article.pdf'}, HTML = {label: 'HTML', file: 'article.html'}, DATA = {label: 'Data', file: 'notes.md', genre: 'Data Set'};
const PAY = {currency: 'USD', paymentPluginName: 'ManualPayment', manualInstructions: 'Send a cheque to K2.'};
const FEES = {purchaseArticleFee: 5, purchaseIssueFee: 20};
const INDIV = {name: 'K2 Individual', cost: 10, currency: 'USD', duration: 12};
const INST = {name: 'K2 Institutional', cost: 100, currency: 'USD', duration: 12, institutional: true};
const DESK = {subscriptionName: 'K2 Desk', subscriptionEmail: 'k2desk@mail.test', subscriptionMailingAddress: '1 Desk Street'};
const ROLES = {mg: 'manager', ed: 'editor', pe: 'productionEditor', se: 'sectionEditor', ge: 'guestEditor', ce: 'copyeditor', ds: 'designer', fc: 'funding', ix: 'indexer', le: 'layoutEditor',
    mk: 'marketing', pr: 'proofreader', eb: 'editorialBoardMember', sm: 'subscriptionManager', au: 'author', au2: 'author', tr: 'translator', rv: 'externalReviewer'};
const I = (v, n, y, extra = {}) => ({volume: v, number: n, year: y, published: true, ...extra});

forEachApp(async (app) => {
    appName = app.name; await take();
    const parts = (process.env.PART ? process.env.PART.split(',') : PARTS_OF[app.name]).filter((p) => PARTS_OF[app.name].includes(p));
    let part = null, S = null;
    const save = () => fs.writeFileSync(outFile(`k2-state-${part}.json`), JSON.stringify(S, null, 1));
    const fact = (k, v) => { record(`k2-facts-${part}`, {[k]: v}, {merge: true}); console.log(`[k2 ${app.name} ${part} ${k}]`, JSON.stringify(v).slice(0, 1500)); };

    // ------------------------------------------------------------------ seeds
    /** A scratch journal, press or server; a key ROLES does not know is a Reader. */
    async function ctx(key, people, spec = {}) {
        if (!S.C[key]) {
            const p = tag(`u51vk2${key}`);
            const r = await app.api.createContext({tag: p, ...spec, context: {name: `U51 K2 ${key}`, acronym: 'KTWO', contactName: 'K2 Principal', contactEmail: `${p}pc@mail.test`},
                users: people.map((k) => ({username: `${p}${k}`, roles: [ROLES[k] || 'reader'], givenName: k.toUpperCase(), familyName: `Ktwo${k}`})),
                ...(spec.subscriptions ? {subscriptions: spec.subscriptions.map((s) => ({...s, user: `${p}${s.user}`}))} : {})});
            S.C[key] = {path: r.path || p, p, issues: r.issues || [], id: r.contextId, users: Object.fromEntries((r.users || []).map((u) => [u.username.slice(p.length), u.id]))}; save();
            console.log('[k2] seeded', key, S.C[key].path);
        }
        const c = S.C[key];
        return {...c, at: `/index.php/${c.path}`, u: (k) => (k === 'admin' ? 'admin' : `${c.p}${k}`), issue: (v, n, y) => (c.issues.find((i) => String(i.volume) === String(v) && String(i.number) === String(n) && String(i.year) === String(y)) || {}).id};
    }
    async function sub(c, key, k, spec, by = 'au') {
        const id = `${key}.${k}`;
        if (!S.s[id]) {
            const title = `Merlin ${k} ${c.p}`;
            const r = await app.api.createSubmission({tag: `${c.p}${k}`, context: c.path, submitter: c.u(by), title, ...spec});
            S.s[id] = {id: r.submissionId, pub: r.publicationId, title}; save();
        }
        return S.s[id];
    }
    const pubIn = (v, n, y, extra = {}) => ({published: true, issue: {volume: v, number: n, year: y}, ...extra});

    // ------------------------------------------------------------------ a browser
    const {page, close} = await launch(app);
    const dialogs = [], downloads = []; let who = 'visitor', confirmOk = false;
    page.on('dialog', async (d) => {
        const ok = d.type() === 'beforeunload' || confirmOk; dialogs.push({type: d.type(), message: d.message(), answered: ok ? 'OK' : 'Cancel', url: page.url().replace(app.baseURL, '')});
        await (ok ? d.accept() : d.dismiss()).catch(() => {});
    });
    page.on('download', (d) => downloads.push(d.suggestedFilename()));
    const files = []; // what the browser fetched under a download address, the viewer's own requests included
    page.on('response', (r) => { if (/\/(article|issue|preprint|catalog)\/download\//.test(r.url())) files.push(`${r.status()} ${(r.headers()['content-type'] || '').split(';')[0]}`); });
    const rel = () => page.url().replace(app.baseURL, '');

    async function snap(name, extra = {}) {
        let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), screenError: flat(e.message, 300)}; }
        Object.assign(s, extra, {who}); record(`${part}-${name}`, s); await shot(page, `${part}-${name}`).catch(() => {}); return s;
    }
    async function sect(name, fn) {
        if (process.env.STEPS && !name.startsWith('part-') && !process.env.STEPS.split(',').includes(name)) return null;
        console.log(`[k2] --- ${name}`);
        try { return await fn(); } catch (e) { fact(`${name}.FAILED`, flat(e.stack || e.message, 1200)); confirmOk = true; await snap(`zz-failed-${name}`).catch(() => {}); confirmOk = false; return null; }
    }
    const enter = async (c, k) => {
        if (k === 'visitor') { await signOut(page).catch(() => {}); who = 'visitor'; return; }
        await signIn(page, c.u(k), {contextPath: c.path}).catch((e) => console.log('[k2] signIn slow', k, flat(e.message, 120))); await idle(page).catch(() => {}); who = c.u(k);
    };
    /** What a reader page shows, read in the page. */
    const facts = () => page.evaluate(() => {
        const t = (s) => (s || '').replace(/\s+/g, ' ').trim(), vis = (e) => e.getClientRects().length > 0;
        const main = document.querySelector('.pkp_structure_main') || document.body, body = document.body ? document.body.innerText : '';
        const glyph = (a) => { for (const p of ['::before', '::after']) { const m = /[\ue000-\uf8ff]/.exec(getComputedStyle(a, p).content); if (m) return {f023: 'padlock', f1c1: 'pdf icon', f0f6: 'file icon'}[m[0].charCodeAt(0).toString(16)] || m[0].charCodeAt(0).toString(16); } return null; };
        return {
            title: document.title, h1: [...document.querySelectorAll('h1')].filter(vis).map((e) => t(e.innerText)).filter(Boolean), main: t(main.innerText).slice(0, 1500),
            galleyView: !!document.querySelector('header.header_view'), denied: /does not have access to this operation/i.test(body), login: !!document.querySelector('form.cmp_form.login, form#login, .page_login form'),
            notices: [...document.querySelectorAll('.pkp_notification, .cmp_notification, [role=alert], .pkp_form_error')].filter(vis).map((e) => t(e.innerText)).filter(Boolean),
            galleys: [...document.querySelectorAll('a.obj_galley_link, a.obj_galley_link_supplementary')].filter(vis).map((a) => {
                const art = a.closest('.obj_article_summary');
                return {where: art ? `toc ${t((art.querySelector('.title') || {}).innerText).split(' ').slice(0, 2).join(' ')}` : a.closest('.obj_issue_toc') ? 'full' : a.classList.contains('obj_galley_link_supplementary') ? 'extra' : 'article',
                    label: t(a.innerText), locked: /restricted/.test(a.className), icon: glyph(a), href: a.href.replace(location.origin, '')};
            }),
        };
    }).catch((e) => ({err: String(e.message).slice(0, 200)}));
    /** One word for where a press or an address led, then the words that matter there. */
    function outcome(f, c) {
        const u = f.url, d = f.download && f.download.length;
        if (d) return `OPENS (downloads ${f.download.join(', ')})`;
        if (f.login) return `LOGIN: ${flat((f.main.match(/(Subscription (?:or \w+ purchase )?required.*?journal\.)/) || [])[1] || 'no message', 300)}`;
        if (f.denied) return 'DENIED';
        if (/Manual Fee Payment/.test(f.title + f.h1.join(' '))) return `PAYMENT: ${flat(f.main.replace(/^.*?Manual Fee Payment/, ''), 260)}`;
        if (f.galleyView) return `OPENS (viewer${f.files.length ? `; ${[...new Set(f.files)].join(', ')}` : ''})`;
        if (/\/about\/subscriptions/.test(u)) return 'SUBSCRIPTIONS page';
        if (new RegExp(`/${c.path}(/index)?/?$`).test(u)) return `HOME${f.notices.length ? ` notices ${f.notices.join(' / ')}` : ', no message'}`;
        return `OTHER ${u} "${flat(f.h1.join(' / ') || f.title, 100)}"`;
    }
    const locks = (f) => (f.galleys || []).map((g) => `${g.where}: ${g.label} [${g.locked ? 'locked' : 'not locked'}, ${g.icon}]`);
    async function watched(act) {
        const chain = [], d0 = downloads.length, f0 = files.length;
        const onResp = (r) => { try { if (r.request().isNavigationRequest() && r.frame() === page.mainFrame()) chain.push(`${r.status()} ${r.url().replace(app.baseURL, '')}`); } catch (e) { /* none */ } };
        page.on('response', onResp); const kind = await act(); await page.waitForLoadState('load').catch(() => {}); await idle(page).catch(() => {}); await sleep(250); page.off('response', onResp);
        const f = await facts(); Object.assign(f, {url: rel(), chain, kind, download: downloads.slice(d0), files: files.slice(f0)}); return f;
    }
    /** Land on an address (typed), record the screen. */
    async function land(p, name) {
        const f = await watched(async () => { await page.goto(app.url(p)).catch((e) => { if (!/Download is starting/.test(e.message)) console.log('[k2] goto', flat(e.message, 120)); }); return 'typed'; });
        await snap(name, {landing: f}); return f;
    }
    /** Press a link on the current page and follow it. */
    async function press(a, name) {
        if (!(await a.count())) { await snap(name, {press: 'no such link'}); return null; }
        const f = await watched(async () => {
            const done = new Promise((res) => { const timer = setTimeout(() => res('nothing in 12 s'), 12_000); const nav = (fr) => { if (fr === page.mainFrame()) { clearTimeout(timer); page.off('framenavigated', nav); res('nav'); } }; page.on('framenavigated', nav); page.once('download', () => { clearTimeout(timer); res('download'); }); });
            await a.click(); return done;
        });
        await snap(name, {press: f}); return f;
    }
    const link = {
        art: (label) => page.locator('.item.galleys a.obj_galley_link').filter({hasText: new RegExp(`${label}\\s*(\\(|$)`)}).first(),
        extra: (label) => page.locator('a.obj_galley_link_supplementary').filter({hasText: label}).first(),
        full: (label) => page.locator('.obj_issue_toc > .galleys a.obj_galley_link, .obj_issue_toc .heading ~ .galleys a.obj_galley_link').filter({hasText: label}).first(),
        toc: (title, label) => page.locator('.obj_article_summary').filter({hasText: title}).locator('a.obj_galley_link').filter({hasText: label}).first(),
    };
    /** Read the article's page (or the issue's) and press the galleys named, each from the page opened fresh. */
    async function read(c, {arts = {}, issues = {}, n}) {
        const o = {};
        for (const [k, a] of Object.entries(arts)) {
            const url = `${c.at}/article/view/${a.sub.id}`; let first = true;
            for (const g of a.press || ['PDF']) {
                const f = await land(url, `${n}-${k}-page`); if (first) { o[`${k} links`] = locks(f); first = false; }
                const r = await press(g === 'Data' ? link.extra('Data') : link.art(g), `${n}-${k}-${g}`); o[`${k} ${g}`] = r ? outcome(r, c) : 'no link';
            }
        }
        for (const [k, i] of Object.entries(issues)) {
            const url = `${c.at}/issue/view/${i.id}`; let first = true;
            for (const g of i.press || ['PDF']) {
                const f = await land(url, `${n}-${k}-issue`); if (first) { o[`${k} links`] = locks(f); first = false; }
                const r = await press(link.full(g), `${n}-${k}-full-${g}`); o[`${k} full ${g}`] = r ? outcome(r, c) : 'no link';
            }
            for (const [t, s] of Object.entries(i.toc || {})) { await land(url, `${n}-${k}-issue`); const r = await press(link.toc(s.title, 'PDF'), `${n}-${k}-toc-${t}`); o[`${k} toc ${t} PDF`] = r ? outcome(r, c) : 'no link'; }
        }
        return o;
    }
    /** Sign in on the Login page the browser stands on. */
    async function signInHere(c, k, name) {
        await page.locator('input[name=username]').fill(c.u(k)); await page.locator('input[name=password]').evaluate((e) => e.removeAttribute('maxlength')); await page.locator('input[name=password]').fill(users.getPassword(c.u(k)));
        const f = await watched(async () => { await page.locator('form.cmp_form.login button[type=submit], .page_login button[type=submit]').first().click(); await page.waitForURL((u) => !u.pathname.includes('/login'), {timeout: 20_000, waitUntil: 'commit'}).catch(() => {}); return 'signed in'; });
        who = c.u(k); await snap(name, {press: f}); return outcome(f, c);
    }

    // ------------------------------------------------------------------ the manager's pages
    async function paymentsTab(c, name) {
        await page.goto(app.url(`${c.at}/payments`)); await idle(page); await page.getByRole('main').getByRole('tab', {name, exact: true}).click(); await idle(page); await sleep(700);
        const p = page.getByRole('tabpanel', {name, exact: true}); await p.locator('table, form').first().waitFor({timeout: T}).catch(() => {}); await idle(page); return p;
    }
    const boxes = (p) => p.locator('input:not([type=hidden]), select').evaluateAll((els) => els.map((e) => `${((e.closest('label') || document.querySelector(`label[for="${e.id}"]`) || {}).innerText || e.name).replace(/\s+/g, ' ').trim()} = ${/checkbox|radio/.test(e.type) ? e.checked : JSON.stringify(e.value)}${e.disabled ? ' (greyed)' : ''}`));
    /** "Payment Types": type fees, tick or untick the PDF box, "Save". */
    async function saveFees(c, set, name) {
        const p = await paymentsTab(c, 'Payment Types'), form = p.locator('#paymentTypesForm');
        for (const [k, v] of Object.entries(set)) { const b = form.locator(`input[name="${k}"]`); if (typeof v === 'boolean') await b.setChecked(v); else await b.fill(String(v)); }
        const w = page.waitForResponse((r) => r.request().method() === 'POST' && /savePaymentTypes/i.test(r.url()), {timeout: T}).catch(() => null);
        await form.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(500); const s = await snap(name);
        const p2 = await paymentsTab(c, 'Payment Types'); const o = {status: r && r.status(), notices: s.notices, reloaded: await boxes(p2)}; await snap(`${name}-reloaded`); return o;
    }
    async function saveExpiry(c, label, name) {
        const p = await paymentsTab(c, 'Subscription Policies'); const before = (await boxes(p)).filter((x) => /expiry =/.test(x));
        await p.getByRole('radio', {name: label, exact: true}).check(); const w = page.waitForResponse((r) => r.request().method() === 'POST' && /saveSubscriptionPolicies/i.test(r.url()), {timeout: T}).catch(() => null);
        await p.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(500); const s = await snap(name);
        const p2 = await paymentsTab(c, 'Subscription Policies'); return {before, status: r && r.status(), notices: s.notices, reloaded: (await boxes(p2)).filter((x) => /expiry =/.test(x))};
    }
    async function siteAccess(c) {
        await page.goto(app.url(`${c.at}/management/settings/access`)); await idle(page); await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); await idle(page); await sleep(500);
        const p = page.getByRole('tabpanel', {name: 'Site Access Options', exact: true}); await p.locator('form').first().waitFor({timeout: T}); return p;
    }
    const sqlUser = (k) => `(select user_id from users where username='${k}')`;

    const P = {};

    // ================================================================== intro: the Actors intro
    P.intro = async () => {
        await sect('roster', async () => fact('roster', {
            subscriptionManagersOnTheSeededJournal: sql(app, `select u.username from users u join user_user_groups x on x.user_id=u.user_id join user_groups g on g.user_group_id=x.user_group_id join journals j on j.journal_id=g.context_id where g.role_id=2097152 and j.path='${app.contextPath}'`) || 'none',
            journalsWhereAdminHoldsAManagerRole: sql(app, `select count(distinct g.context_id) from user_user_groups x join user_groups g on g.user_group_id=x.user_group_id where x.user_id=1 and g.role_id=16`), journals: sql(app, 'select count(*) from journals'),
            adminOnTheSeededJournal: sql(app, `select g.role_id from user_user_groups x join user_groups g on g.user_group_id=x.user_group_id join journals j on j.journal_id=g.context_id where x.user_id=1 and j.path='${app.contextPath}'`),
        }));
        await sect('users', async () => {
            const c = await ctx('in', ['mg', 'rd'], {publishingMode: 'subscription'}); await enter(c, 'mg'); const o = {};
            await page.goto(app.url(`${c.at}/management/settings/access`)); await idle(page); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page); await sleep(800);
            o.rolesTab = (await page.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 90)).filter((x) => /subscription/i.test(x)); await snap('roles-tab');
            const {UsersRolesPage} = require(path.join(app.suiteDir, 'pages', 'UserInvitationPages.js')); const u = new UsersRolesPage(page, c.path); await u.goto(); await idle(page); await u.openInvite();
            await page.getByRole('textbox').first().fill(`${c.u('rd')}@mail.test`); await page.getByRole('button', {name: /Search User|Continue/}).last().click(); await page.locator('select[name="userGroupId"]').last().waitFor({timeout: T}); await idle(page);
            o.inviteRoles = (await page.locator('select[name="userGroupId"]').last().locator('option').allInnerTexts()).map((x) => flat(x, 60)); await page.locator('select[name="userGroupId"]').last().selectOption({label: 'Subscription Manager'}); await sleep(300); await snap('invite-roles');
            fact('users', o);
        });
    };

    // ================================================================== who: every role (Rules 11, 11a, 12; A7)
    P.who = async () => {
        const all = [...Object.keys(ROLES), 'rd', 'sb'];
        const c = await ctx('who', all, {publishingMode: 'subscription', payments: {...PAY, ...FEES}, subscriptionTypes: [INDIV], subscriptions: [{user: 'sb', type: INDIV.name}], issues: [I(1, 1, YEAR, {galleys: [PDF, HTML]})]});
        const R = await sub(c, 'who', 'R', pubIn(1, 1, YEAR, {galleys: [PDF, HTML, DATA]})), X = await sub(c, 'who', 'X', pubIn(1, 1, YEAR, {galleys: [PDF]}), 'au2');
        for (const k of [...all, 'admin', 'visitor']) await sect(`role-${k}`, async () => {
            await enter(c, k);
            const o = await read(c, {n: k, arts: {R: {sub: R, press: ['PDF', 'HTML', 'Data']}}, issues: {I1: {id: c.issue(1, 1, YEAR), press: ['PDF', 'HTML'], toc: {R, X}}}});
            const f = await land(c.at, `${k}-home`); o.home = locks(f); fact(k, o);
        });
    };

    P.noadmin = async () => {
        const c = await ctx('na', ['mg', 'au', 'rd'], {publishingMode: 'subscription', issues: [I(1, 1, YEAR, {galleys: [PDF]})]});
        const R = await sub(c, 'na', 'R', pubIn(1, 1, YEAR, {galleys: [PDF, DATA]})), all = {arts: {R: {sub: R, press: ['PDF', 'Data']}}, issues: {I1: {id: c.issue(1, 1, YEAR)}}};
        await sect('with', async () => { await enter(c, 'admin'); fact('with', await read(c, {n: 'with', ...all})); });
        sql(app, `delete from user_user_groups where user_id=1 and user_group_id in (select user_group_id from user_groups where context_id=${c.id})`);
        await sect('without', async () => { await enter(c, 'admin'); fact('without', await read(c, {n: 'without', ...all})); });
    };

    // ================================================================== subs: the kinds of individual subscription (Rule 11's first and last points)
    P.subs = async () => {
        const T2 = [INDIV, {name: 'K2 Forever', cost: 10, currency: 'USD'}, {name: 'K2 Paper', cost: 10, currency: 'USD', duration: 12, format: 'print'}, {name: 'K2 Both', cost: 10, currency: 'USD', duration: 12, format: 'printOnline'}];
        const kinds = {sb: {type: INDIV.name}, nx: {type: 'K2 Forever'}, bo: {type: 'K2 Both'}, pp: {type: 'K2 Paper'}, na: {type: INDIV.name, status: 'needsApproval'}, am: {type: INDIV.name, status: 'awaitingManualPayment'}, ot: {type: INDIV.name, status: 'other'},
            fu: {type: INDIV.name, dateStart: day(10), dateEnd: day(300)}, ex: {type: INDIV.name, dateStart: day(-400), dateEnd: day(-1)}, la: {type: INDIV.name, dateStart: day(-300), dateEnd: day(0)}};
        const c = await ctx('su', ['mg', 'au', 'rd', ...Object.keys(kinds)], {publishingMode: 'subscription', payments: PAY, subscriptionTypes: T2, subscriptions: Object.entries(kinds).map(([user, s]) => ({user, ...s})), issues: [I(1, 1, YEAR, {galleys: [PDF]})]});
        const R = await sub(c, 'su', 'R', pubIn(1, 1, YEAR, {galleys: [PDF, HTML, DATA]}));
        for (const k of [...Object.keys(kinds), 'rd']) await sect(k, async () => { await enter(c, k); fact(k, await read(c, {n: k, arts: {R: {sub: R, press: k === 'sb' ? ['PDF', 'HTML', 'Data'] : ['PDF']}}, issues: {I1: {id: c.issue(1, 1, YEAR)}}})); });
    };

    // ================================================================== inst: the institution's addresses (Rules 11, 13)
    P.inst = async () => {
        for (const [key, ip, extra] of [['on', '127.0.0.1', {payments: {...PAY, ...FEES}}], ['off', '10.0.0.0/8', {payments: {...PAY, ...FEES}}], ['onreg', '127.0.0.1', {restrictArticleAccess: true}]]) await sect(key, async () => {
            const c = await ctx(`in${key}`, ['mg', 'au', 'rd', 'co'], {publishingMode: 'subscription', institutions: [{name: 'K2 University', ipRanges: [ip]}], subscriptionTypes: [INST], subscriptions: [{user: 'co', type: INST.name, institution: 'K2 University'}], issues: [I(1, 1, YEAR, {galleys: [PDF, HTML]})], ...extra});
            const R = await sub(c, key, 'R', pubIn(1, 1, YEAR, {galleys: [PDF, HTML, DATA]})), O = await sub(c, key, 'O', pubIn(1, 1, YEAR, {galleys: [PDF], accessStatus: 'open'})), o = {};
            for (const k of ['visitor', 'rd', 'co']) { await enter(c, k); o[k] = await read(c, {n: `${key}-${k}`, arts: {R: {sub: R, press: ['PDF', 'HTML', 'Data']}, O: {sub: O}}, issues: {I1: {id: c.issue(1, 1, YEAR), press: ['PDF', 'HTML'], toc: {R}}}}); }
            fact(key, o);
        });
    };

    // ================================================================== reg: "Users must be registered and log in to view open access content." (Rule 13; Settings bullet 3)
    P.reg = async () => {
        const twoIssues = [I(1, 2, YEAR, {accessStatus: 'open', galleys: [PDF]}), I(1, 1, YEAR, {galleys: [PDF]})];
        const mk = {sub: {publishingMode: 'subscription', issues: twoIssues}, fees: {publishingMode: 'subscription', payments: {...PAY, ...FEES}, issues: twoIssues}, open: {issues: [I(1, 1, YEAR, {galleys: [PDF]})]}};
        for (const [key, spec] of Object.entries(mk)) await sect(key, async () => {
            const c = await ctx(`rg${key}`, ['mg', 'au', 'rd'], spec), o = {}, open = key === 'open';
            const R = await sub(c, key, 'R', pubIn(1, 1, YEAR, {galleys: [PDF, HTML, DATA]})), arts = {R: {sub: R, press: ['PDF', 'HTML', 'Data']}}, issues = {I1: {id: c.issue(1, 1, YEAR)}};
            if (!open) { arts.O = {sub: await sub(c, key, 'O', pubIn(1, 1, YEAR, {galleys: [PDF], accessStatus: 'open'}))}; arts.P = {sub: await sub(c, key, 'P', pubIn(1, 2, YEAR, {galleys: [PDF]}))}; issues.I2 = {id: c.issue(1, 2, YEAR)}; }
            await enter(c, 'visitor'); o.before = await read(c, {n: `${key}-before-visitor`, arts, issues});
            await enter(c, 'mg'); let p = await siteAccess(c); o.arrives = {boxes: await boxes(p), text: flat(await p.innerText(), 900)}; await snap(`${key}-tab`);
            const box = p.locator('input[name="restrictArticleAccess"]'); await loc(page, 'Users & Roles › Site Access Options: "View Article Content"', box); await box.check();
            await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page); await page.getByRole('tab', {name: 'Site Access Options', exact: true}).click(); await idle(page); o.unsavedAfterAnotherTab = await box.isChecked();
            const w = page.waitForResponse((r) => /\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}).catch(() => null); await p.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(500);
            o.save = {status: r && r.status(), says: await p.locator('[role=status]').allInnerTexts().catch(() => [])}; await snap(`${key}-tab-saved`); p = await siteAccess(c); o.reloaded = await boxes(p);
            for (const k of ['visitor', 'rd']) { await enter(c, k); o[k] = await read(c, {n: `${key}-${k}`, arts, issues}); }
            await enter(c, 'visitor'); o.pages = {}; for (const [n, x] of [['article', `/article/view/${R.id}`], ['issue', `/issue/view/${c.issue(1, 1, YEAR)}`], ['current', '/issue/current'], ['archives', '/issue/archive']]) { const f = await land(c.at + x, `${key}-visitor-${n}`); o.pages[n] = f.login ? 'LOGIN' : f.h1.join(' / '); }
            for (const a of open ? ['R'] : ['R', 'O']) { await enter(c, 'visitor'); await land(`${c.at}/article/view/${arts[a].sub.id}`, `${key}-li-${a}-page`); const l = await press(link.art('PDF'), `${key}-li-${a}-login`); o[`signed in there ${a}`] = l && l.login ? await signInHere(c, 'rd', `${key}-li-${a}-after`) : 'no Login page'; }
            fact(key, o);
        });
    };

    // ================================================================== pay: Rule 12 per payment state (A5, A20)
    P.pay = async () => {
        const list = {off: {...PAY, enabled: false}, noInstructions: {currency: 'USD', paymentPluginName: 'ManualPayment'}, noFee: PAY, article: {...PAY, purchaseArticleFee: 5}, issue: {...PAY, purchaseIssueFee: 20}, both: {...PAY, ...FEES}, member: {...PAY, membershipFee: 7}};
        for (const [key, payments] of Object.entries(list)) await sect(key, async () => {
            const c = await ctx(`p${key.slice(0, 5).toLowerCase()}`, ['mg', 'au', 'rd', 'sb'], {publishingMode: 'subscription', payments, ...DESK, subscriptionTypes: [INDIV], subscriptions: [{user: 'sb', type: INDIV.name}], issues: [I(1, 1, YEAR, {galleys: [PDF, HTML]})]});
            const R = await sub(c, key, 'R', pubIn(1, 1, YEAR, {galleys: [PDF, HTML, DATA]})), i = c.issue(1, 1, YEAR), o = {};
            for (const k of ['visitor', 'rd', 'sb']) { await enter(c, k); o[k] = await read(c, {n: `${key}-${k}`, arts: {R: {sub: R, press: ['PDF', 'HTML', 'Data']}}, issues: {I1: {id: i, press: ['PDF', 'HTML'], toc: {R}}}}); }
            for (const k of ['sb', 'rd']) for (const [w, url, l] of [['article', `/article/view/${R.id}`, () => link.art('PDF')], ['full', `/issue/view/${i}`, () => link.full('PDF')]]) {
                await enter(c, 'visitor'); await land(c.at + url, `${key}-li-${k}-${w}-page`); const x = await press(l(), `${key}-li-${k}-${w}-login`); o[`signed in there: ${k} ${w}`] = x && x.login ? await signInHere(c, k, `${key}-li-${k}-${w}-after`) : 'no Login page';
            }
            // the viewer's own download addresses, typed
            const g = {}; await enter(c, 'sb'); g.a = (await land(`${c.at}/article/view/${R.id}`, `${key}-dl-a`)).galleys.find((x) => x.label === 'PDF'); g.f = (await land(`${c.at}/issue/view/${i}`, `${key}-dl-f`)).galleys.find((x) => x.where === 'full' && x.label === 'PDF');
            for (const k of ['visitor', 'rd']) { await enter(c, k); for (const [n, x] of Object.entries(g)) if (x) o[`download address: ${k} ${n === 'a' ? 'article' : 'full'}`] = outcome(await land(x.href.replace('/view/', '/download/'), `${key}-dl-${k}-${n}`), c); }
            fact(key, o);
        });
    };

    // ================================================================== buy: the manual method, the planted purchases, the membership (A6, A20, A33)
    P.buy = async () => {
        const people = ['mg', 'sm', 'au', 'rd', 'r2', 'b1', 'b2', 'mb', 'pl'], base = {publishingMode: 'subscription', ...DESK, subscriptionTypes: [INDIV], issues: [I(1, 1, YEAR, {galleys: [PDF]})]};
        const c = await ctx('bfees', people, {...base, payments: {...PAY, ...FEES}}), m = await ctx('bmember', people, {...base, payments: {...PAY, membershipFee: 7}});
        const R = await sub(c, 'c', 'R', pubIn(1, 1, YEAR, {galleys: [PDF, HTML, DATA]})), X = await sub(c, 'c', 'X', pubIn(1, 1, YEAR, {galleys: [PDF]})), M = await sub(m, 'm', 'R', pubIn(1, 1, YEAR, {galleys: [PDF]}));
        const notify = async (j, open, name) => {
            const o = {page: outcome(await open(), j)}, since = new Date(Date.now() - 1000); const b = page.getByRole('link', {name: 'Send notification of payment'});
            await loc(page, 'Manual Fee Payment: "Send notification of payment"', b); const f = await press(b, `${name}-notified`); o.after = f && {url: f.url, says: flat(f.main, 400)};
            const mail = await app.mail.find({to: `${j.p}pc@mail.test`, since, timeoutMs: 20_000}).catch((e) => ({none: flat(e.message, 120)})); o.mail = mail.none ? mail : {subject: mail.Subject, text: flat((await app.mail.fullMessage(mail.ID)).Text, 700)};
            const k = await press(page.locator('.pkp_structure_main a').filter({hasText: 'Continue'}).first(), `${name}-continue`); o.continue = k ? outcome(k, j) : 'no link'; return o;
        };
        const manager = async (j, name) => { const o = {}; for (const k of ['mg', 'sm']) { await enter(j, k); let p = await paymentsTab(j, 'Payments'); o[`${k} Payments`] = flat(await p.innerText(), 400); await snap(`${name}-${k}-payments`); p = await paymentsTab(j, 'Individual Subscriptions'); o[`${k} Individual`] = flat(await p.locator('table').first().innerText(), 300); await snap(`${name}-${k}-individual`); } o.completed = sql(app, `select count(*) from completed_payments where context_id=${j.id}`); return o; };
        const cAll = {arts: {R: {sub: R, press: ['PDF', 'HTML', 'Data']}, X: {sub: X}}, issues: {I1: {id: c.issue(1, 1, YEAR), toc: {R}}}}, mAll = {arts: {R: {sub: M}}, issues: {I1: {id: m.issue(1, 1, YEAR)}}};
        await sect('notify', async () => {
            await enter(c, 'rd'); const o = {};
            o.article = await notify(c, async () => { await land(`${c.at}/article/view/${R.id}`, 'nt-article'); return press(link.art('PDF'), 'nt-article-pdf'); }, 'nt-article');
            o.issue = await notify(c, async () => { await land(`${c.at}/issue/view/${c.issue(1, 1, YEAR)}`, 'nt-issue'); return press(link.full('PDF'), 'nt-issue-pdf'); }, 'nt-issue');
            o.pressedAgain = await read(c, {n: 'nt-again', ...cAll}); const f = await land(`${c.at}/user/subscriptions`, 'nt-my-subscriptions'); o.mySubscriptions = flat(f.main, 500);
            o.manager = await manager(c, 'nt'); await enter(c, 'rd'); o.nextVisit = await read(c, {n: 'nt-next', ...cAll}); fact('notify', o);
        });
        await sect('member', async () => {
            await enter(m, 'mb'); const o = {before: await read(m, {n: 'mb-before', ...mAll})};
            o.issue = await notify(m, async () => { await land(`${m.at}/issue/view/${m.issue(1, 1, YEAR)}`, 'mb-issue'); return press(link.full('PDF'), 'mb-issue-pdf'); }, 'mb-issue');
            o.membership = await notify(m, () => land(`${m.at}/user/payMembership`, 'mb-membership'), 'mb-membership'); o.after = await read(m, {n: 'mb-after', ...mAll});
            o.linksToIt = {}; for (const x of ['', '/about/subscriptions', '/user/subscriptions', '/user/profile', '/about']) { await land(m.at + x, `mb-links${x.replace(/\W/g, '-')}`); o.linksToIt[x || 'home'] = await page.locator('a[href*="payMembership"]').count(); }
            o.manager = await manager(m, 'mb'); o.settings = sql(app, `select count(*) from user_settings where user_id=${sqlUser(m.u('mb'))} and setting_name ilike '%member%'`);
            sql(app, `insert into user_settings (user_id, locale, setting_name, setting_value) values (${sqlUser(m.u('pl'))}, '', 'dateEndMembership', '${Math.floor(Date.now() / 1000) + 300 * 86400}')`);
            await enter(m, 'pl'); o.planted = await read(m, {n: 'pl', ...mAll}); fact('member', o);
        });
        await sect('planted', async () => {
            // PayPal's completed payment cannot be made here: the row it leaves is written by hand (payment type 3 an article, 9 an issue)
            const o = {}, put = (k, t, id, a) => sql(app, `insert into completed_payments (timestamp, payment_type, context_id, user_id, assoc_id, amount, currency_code_alpha, payment_method_plugin_name) values (now(), ${t}, ${c.id}, ${sqlUser(c.u(k))}, ${id}, ${a}, 'USD', 'PaypalPayment')`);
            put('b1', 3, R.id, 5); put('b2', 9, c.issue(1, 1, YEAR), 20);
            const both = async (n) => { const x = {}; for (const k of ['b1', 'b2']) { await enter(c, k); x[k] = await read(c, {n: `${n}-${k}`, ...cAll}); } return x; };
            o.bothFees = await both('pl-both'); await enter(c, 'mg'); { const p = await paymentsTab(c, 'Payments'); o.managerSees = flat(await p.innerText(), 400); await snap('pl-manager'); }
            for (const [n, set] of [['articleFeeOnly', {purchaseArticleFee: 5, purchaseIssueFee: ''}], ['issueFeeOnly', {purchaseArticleFee: '', purchaseIssueFee: 20}], ['noFee', {purchaseArticleFee: '', purchaseIssueFee: ''}]]) { await enter(c, 'mg'); o[n] = {save: await saveFees(c, set, `pl-${n}-saved`), ...(await both(`pl-${n}`))}; }
            fact('planted', o);
        });
    };

    // ================================================================== policy: "Partial expiry" (Rule 23; A7)
    P.policy = async () => {
        const Y = YEAR, start = `${Y}-01-01`, end = `${Y}-06-30`, people = ['mg', 'au', 'rd', 'ex', 'ot'];
        const issues = [I(1, 1, Y - 1, {datePublished: `${Y - 1}-03-01`, galleys: [PDF]}), I(1, 2, Y, {datePublished: `${Y}-03-01`, galleys: [PDF]}), I(1, 3, Y, {datePublished: end, galleys: [PDF]}), I(2, 1, Y, {datePublished: `${Y}-09-01`, galleys: [PDF]})];
        const at = {A1: [1, 1, Y - 1, `${Y - 1}-03-01`], B1: [1, 2, Y, `${Y}-03-01`], B2: [1, 2, Y, null], B3: [1, 2, Y, end], B4: [1, 2, Y, `${Y}-07-01`], C1: [2, 1, Y, `${Y}-03-15`], C2: [2, 1, Y, `${Y}-09-01`], V: [2, 1, Y, `${Y}-03-20`]};
        const build = async (key, spec) => { const c = await ctx(`po${key}`, people, {publishingMode: 'subscription', payments: PAY, ...DESK, issues, ...spec}); const arts = {}; for (const [k, [v, n, y, d]] of Object.entries(at)) arts[k] = {sub: await sub(c, key, k, pubIn(v, n, y, {galleys: [PDF], ...(d ? {datePublished: d} : {})}))}; return {c, arts, issues: {'before start': {id: c.issue(1, 1, Y - 1)}, 'in time': {id: c.issue(1, 2, Y), toc: {B1: arts.B1.sub, B2: arts.B2.sub}}, 'last day': {id: c.issue(1, 3, Y)}, later: {id: c.issue(2, 1, Y), toc: {C1: arts.C1.sub}}}}; };
        const ind = await build('ind', {subscriptionTypes: [INDIV], subscriptions: [{user: 'ex', type: INDIV.name, dateStart: start, dateEnd: end}, {user: 'ot', type: INDIV.name, status: 'other', dateStart: start, dateEnd: end}]});
        const ins = await build('ins', {institutions: [{name: 'K2 University', ipRanges: ['127.0.0.1']}], subscriptionTypes: [INST], subscriptions: [{user: 'ot', type: INST.name, institution: 'K2 University', dateStart: start, dateEnd: end}]});
        const {PublishScreen} = require(path.join(app.suiteDir, 'pages', 'PublishSchedulePages.js')); const ps = new PublishScreen(page, app.contextPath);
        const readers = [['individual', ind, 'ex'], ['individual', ind, 'ot'], ['institution', ins, 'visitor']];
        const round = async (n, list = readers) => { const o = {}; for (const [w, J, k] of list) { await enter(J.c, k); o[`${w} ${k}`] = await read(J.c, {n: `${n}-${w.slice(0, 3)}-${k}`, arts: J.arts, issues: J.issues}); } return o; };
        await sect('full', async () => fact('full', await round('full')));
        await sect('partial', async () => { const o = {}; for (const [w, J] of [['individual', ind], ['institution', ins]]) { await enter(J.c, 'mg'); o[`save ${w}`] = await saveExpiry(J.c, 'Partial expiry', `partial-saved-${w}`); } Object.assign(o, await round('partial')); await enter(ind.c, 'rd'); o['individual rd'] = await read(ind.c, {n: 'partial-ind-rd', arts: {B1: ind.arts.B1}, issues: {'in time': ind.issues['in time']}}); fact('partial', o); });
        await sect('version', async () => {
            const o = {};
            for (const [w, J, k] of [['individual', ind, 'ex'], ['institution', ins, 'visitor']]) {
                const V = J.arts.V.sub; await enter(J.c, 'mg'); await page.goto(app.url(`${J.c.at}/dashboard/editorial?workflowSubmissionId=${V.id}&workflowMenuKey=publication_titleAbstract`)); await idle(page); await sleep(1500);
                await ps.selectPage('Title & Abstract').catch(() => {}); await sleep(800); await ps.createNewVersion(); await idle(page); await sleep(1500); await snap(`version-${w}-made`);
                await enter(J.c, k); const x = o[`${w}: second version made, not published`] = await read(J.c, {n: `version-draft-${w}`, arts: {V: J.arts.V}});
                await enter(J.c, 'mg'); await page.goto(app.url(`${J.c.at}/dashboard/editorial?workflowSubmissionId=${V.id}&workflowMenuKey=publication_titleAbstract`)); await idle(page); await sleep(1500); await ps.selectPage('Title & Abstract').catch(() => {}); await sleep(800);
                await ps.publishingControl('Publish').click(); await sleep(1500); await idle(page); await snap(`version-${w}-publish-window`);
                if (await ps.issueWindow().count()) { await ps.pickIssue(`Vol. 2 No. 1 (${Y})`).catch(() => {}); await ps.saveIssueWindow(); }
                await ps.publishWindow().waitFor({timeout: T}); await idle(page); await sleep(500); await ps.confirmPublishing('Publish'); await idle(page); await sleep(800); await snap(`version-${w}-published`);
                o[`${w} dates`] = sql(app, `select version, status, date_published from publications where submission_id=${V.id} order by version`).split('\n');
                await enter(J.c, k); o[`${w}: second version published today`] = await read(J.c, {n: `version-new-${w}`, arts: {V: J.arts.V}, issues: {later: {...J.issues.later, toc: {V}}}});
                const old = await land(`${J.c.at}/article/view/${V.id}/version/${V.pub}`, `version-old-${w}`); o[`${w}: first version's page`] = locks(old); const g = await press(link.art('PDF'), `version-old-${w}-pdf`); o[`${w}: first version's PDF`] = g ? outcome(g, J.c) : 'no link'; void x;
            }
            fact('version', o);
        });
        await sect('fullAgain', async () => { const o = {}; for (const [w, J] of [['individual', ind], ['institution', ins]]) { await enter(J.c, 'mg'); o[`save ${w}`] = await saveExpiry(J.c, 'Full expiry', `full-saved-${w}`); } fact('fullAgain', {...o, ...(await round('again'))}); });
    };

    // ================================================================== stage: published from Production and from Copyediting (Rule 11a's "every restricted galley"; note e)
    P.stage = async () => {
        const who1 = ['mg', 'se', 'ce', 'sm', 'au', 'rd'];
        const c = await ctx('st', who1, {publishingMode: 'subscription', issues: [I(1, 1, YEAR, {galleys: [PDF]})]});
        const arts = {production: {sub: await sub(c, 'st', 'R', {decisions: ['skipExternalReview', 'sendToProduction'], ...pubIn(1, 1, YEAR, {galleys: [PDF]})})}, copyediting: {sub: await sub(c, 'st', 'E', {decisions: ['skipExternalReview'], ...pubIn(1, 1, YEAR, {galleys: [PDF]})})}};
        await sect('round', async () => {
            const o = {}; for (const [k, a] of Object.entries(arts)) o[`${k} status|stage`] = sql(app, `select status, stage_id from submissions where submission_id=${a.sub.id}`);
            for (const k of who1) { await enter(c, k); o[k] = await read(c, {n: k, arts}); } fact('round', o);
        });
        await sect('sentBack', async () => {
            // a stage's buttons on a published article: is there a way out of the two stages the reading roles' access rests on?
            const o = {}; await enter(c, 'mg');
            for (const [k, a] of Object.entries(arts)) {
                await page.goto(app.url(`${c.at}/dashboard/editorial?workflowSubmissionId=${a.sub.id}`)); await idle(page); await sleep(1500); await snap(`${k}-stage`);
                o[k] = (await page.getByRole('dialog').last().getByRole('button').allInnerTexts()).map((x) => flat(x, 50)).filter(Boolean); const b = page.getByRole('button', {name: 'Cancel Copyediting', exact: true});
                if (await b.count()) { await b.first().click(); await sleep(2500); await idle(page); for (let i = 0; i < 5; i++) { let c1 = null; for (const nm of ['Record Decision', 'Skip this email', 'Continue']) { const x = page.getByRole('button', {name: nm, exact: true}); if (await x.count() && await x.first().isVisible()) { c1 = [nm, x.first()]; break; } } if (!c1) break; await c1[1].click(); await sleep(2000); if (c1[0] === 'Record Decision') break; } await idle(page); await snap(`${k}-cancelled`); o[`${k}: "Cancel Copyediting" answers`] = flat(await page.getByRole('dialog').last().innerText().catch(() => null), 300); o[`${k} status|stage after`] = sql(app, `select status, stage_id from submissions where submission_id=${a.sub.id}`); }
            }
            fact('sentBack', o);
        });
    };

    // ================================================================== settings: the tabs as they arrive, A14 on screen (Settings bullets 3, 5, 6, 7)
    P.settings = async () => {
        const c = await ctx('se', ['mg', 'au', 'rd'], {publishingMode: 'subscription', subscriptionTypes: [INDIV], issues: [I(1, 1, YEAR, {galleys: [PDF, HTML]})]}), d = await ctx('sd', ['mg', 'au', 'rd'], {publishingMode: 'subscription', payments: PAY, subscriptionTypes: [INDIV], issues: [I(1, 1, YEAR, {galleys: [PDF, HTML]})]});
        const all = async (j, k1, n, ks = ['visitor', 'rd']) => { const R = await sub(j, k1, 'R', pubIn(1, 1, YEAR, {galleys: [PDF, HTML, DATA]})), o = {}; for (const k of ks) { await enter(j, k); o[k] = await read(j, {n: `${n}-${k}`, arts: {R: {sub: R, press: ['PDF', 'HTML', 'Data']}}, issues: {I1: {id: j.issue(1, 1, YEAR), press: ['PDF', 'HTML'], toc: {R}}}}); } return o; };
        const tabs = async (j, n) => { const o = {}; let p = await paymentsTab(j, 'Payment Types'); o.paymentTypes = {boxes: await boxes(p), text: flat(await p.innerText(), 1200)}; await snap(`${n}-payment-types`); p = await siteAccess(j); o.siteAccess = {boxes: await boxes(p), text: flat(await p.innerText(), 700)}; await snap(`${n}-site-access`); return o; };
        await sect('seeded', async () => { await enter(c, 'mg'); fact('seeded', await tabs(c, 'seeded')); });
        await sect('created', async () => {
            const p = tag('u51vk2cj'); await signIn(page, 'admin', {contextPath: app.contextPath}); who = 'admin'; await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); await page.getByRole('link', {name: 'Create Journal', exact: true}).click();
            await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500); const f = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
            for (const [k, v] of [['name', `K2 made ${p}`], ['acronym', 'KTM'], ['urlPath', p], ['contactName', 'Cora Create'], ['contactEmail', `${p}@mail.test`]]) await f.locator(`[id^="context-${k}-control"]`).first().fill(v);
            await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); const status = (await w).status(); await sleep(2000); await idle(page);
            fact('created', {status, ...(await tabs({path: p, at: `/index.php/${p}`}, 'created')), adminRole: sql(app, `select g.role_id from user_user_groups x join user_groups g on g.user_group_id=x.user_group_id join journals j on j.journal_id=g.context_id where x.user_id=1 and j.path='${p}'`)});
        });
        await sect('leaving', async () => {
            await enter(c, 'mg'); const o = {}, fee = () => page.locator('#paymentTypesForm input[name="purchaseArticleFee"]'); let p = await paymentsTab(c, 'Payment Types');
            for (const [n, blur, ok] of [['caret in the box, Cancel', false, false], ['caret out of it, Cancel', true, false], ['caret out of it, OK', true, true]]) {
                await fee().fill('9'); if (blur) await fee().blur(); else await fee().focus(); confirmOk = ok; const d0 = dialogs.length; await page.getByRole('main').getByRole('tab', {name: 'Payments', exact: true}).click(); await idle(page); await sleep(700);
                o[n] = {asked: dialogs.slice(d0).map((x) => x.message), tab: await page.locator('[role=tab][aria-selected=true]').allInnerTexts(), fee: await fee().inputValue().catch(() => 'form gone')}; await snap(`leaving-${n.replace(/\W+/g, '-')}`); confirmOk = false;
                if (!(await fee().isVisible().catch(() => false))) p = await paymentsTab(c, 'Payment Types');
            }
            await fee().fill('9'); await fee().blur(); const d1 = dialogs.length; await page.goto(app.url(c.at)); await idle(page); o.leavingThePage = dialogs.slice(d1).map((x) => x.type); p = await paymentsTab(c, 'Payment Types'); o.stored = await boxes(p); fact('leaving', o);
        });
        await sect('paymentsOff', async () => { await enter(c, 'mg'); const s = await saveFees(c, {purchaseArticleFee: 5, purchaseIssueFee: 20, restrictOnlyPdf: true}, 'off-saved'); fact('paymentsOff', {save: s, ...(await all(c, 'c', 'off'))}); });
        for (const [n, set] of [['pdfOnly', {restrictOnlyPdf: true}], ['plusArticle', {purchaseArticleFee: 5}], ['plusIssue', {purchaseArticleFee: '', purchaseIssueFee: 20}], ['plusMembership', {purchaseIssueFee: '', membershipFee: 7}], ['notPdfOnly', {restrictOnlyPdf: false}]])
            await sect(n, async () => { await enter(d, 'mg'); const s = await saveFees(d, set, `${n}-saved`); fact(n, {save: s, ...(await all(d, 'd', n))}); });
    };

    // ================================================================== absence: a press and a preprint server have none of it
    P.absence = async () => {
        const omp = app.name === 'omp', c = await ctx('ab', ['mg', 'au', 'rd']), o = {}; let file = null;
        const s = await sub(c, 'ab', 'R', omp ? {published: true, publicationFormats: [{name: 'PDF', file: 'article.pdf', genre: 'Book Manuscript'}]} : {published: true, galleys: [{label: 'PDF', file: 'preprint.pdf'}]}).catch((e) => ({err: flat(e.message, 500)})); o.seed = s;
        for (const k of ['visitor', 'rd', 'mg']) {
            await enter(c, k); const x = o[k] = {};
            for (const p of ['/payments', '/about/subscriptions', '/user/subscriptions', '/user/payMembership', '/user/purchaseSubscription/individual']) { const f = await land(c.at + p, `${k}${p.replace(/\W/g, '-')}`); x[p] = `${(f.chain || []).map((y) => y.slice(0, 3)).join('>')} ${f.url.replace(c.at, '')} "${flat(f.h1.join(' / ') || f.title, 80)}"`; }
            if (s.id) { const f = await land(`${c.at}/${omp ? 'catalog/book' : 'preprint/view'}/${s.id}`, `${k}-item`); x.links = await page.locator('a.cmp_download_link, a.obj_galley_link').allInnerTexts(); x.item = f.h1; file = page.locator('a.cmp_download_link, a.obj_galley_link').first(); const r = await press(file, `${k}-file`); x.file = r && {url: r.url, galleyView: r.galleyView, files: [...new Set(r.files)], download: r.download, login: r.login}; }
        }
        await enter(c, 'mg'); await page.goto(app.url(`${c.at}/management/settings/distribution`)); await idle(page); o.distributionTabs = (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 40)); await snap('distribution');
        const p = await siteAccess(c); o.siteAccess = flat(await p.innerText(), 600); await snap('site-access');
        await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page); await sleep(700); o.roles = (await page.locator('tr.gridRow').allInnerTexts()).map((x) => flat(x, 60)); await snap('roles'); fact('absence', o);
    };

    try {
        for (part of parts) {
            const f = outFile(`k2-state-${part}.json`); S = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : {C: {}, s: {}};
            await sect(`part-${part}`, P[part]);
        }
    } finally { record(`k2-dialogs-${parts.join('-').slice(0, 60)}`, dialogs); await close(); await give(); }
});
