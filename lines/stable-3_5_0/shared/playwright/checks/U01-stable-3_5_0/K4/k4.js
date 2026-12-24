// U01 on stable-3_5_0, claim check K4 (build-out 2026-12-24): how a sign-in lasts and ends, Administration, the keys of the
// configuration file. Spec: lines/stable-3_5_0/docs/specs/U01-login-and-sessions.md — Rules 5, 5a, 16, 18; Settings
// "Configuration file, security section" and "Idle session lifetime"; Cross-feature "System administration",
// "Invitations & one-click links", "Plugins management"; register A16, A2 (what the tick costs), retired A6, A8, A13, A14,
// A17; td1, td8, td9.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U01-stable-3_5_0 PROBE_AGENT=ccK4 PROBE_RUN=s1 PART=<part> [STEPS=<regex>] \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U01-stable-3_5_0/K4/k4.js
//   One part per call (each has ports and a database copy of its own, so parts may run side by side); PROBE_RUN=s2 for the
//   second run. PART=caches runs under `bin/app-lock.sh exclusive`: it empties the checkout's compiled templates.
//   Needs lib.js beside it (ownServer(): the copied database, the configuration, the relay), openssl and psql.
//
// Parts:
//   idle     a server with PKP's own values (session_lifetime 7, remember_me_lifetime 30): the box and the cookies at
//            sign-in; per level, ticked and unticked, 6.9 and 8 days without a visit (the session row's last activity moved
//            back; past 7 days the browser's session cookie dropped too, as the browser does); "Login As" on the return, from
//            a fresh page and from one left open; what ends a ticked sign-in; both keys absent from the file.
//   clock    the same with real waiting: session_lifetime one minute, remember_me_lifetime four; a ticked sign-in visited all
//            along, and one returned to shortly before the four minutes end, both read past them.
//   search   A16: a search, a second one, a side-menu link and a reload on Users & Roles, the Dashboards and Plugins left open
//            after each end of the session (idle unticked, idle ticked, "Expire User Sessions", cookies cleared), with the
//            session alive as the control; a Profile page left open over a password change in another browser.
//   close    a browser really closed and started again on the same profile, session_expire_on_close Off and On.
//   address  the visitor's network address changes mid-visit, session_check_ip On and Off.
//   ssl      force_login_ssl and force_ssl, over http and https; addresses with a query, and a reset link mailed over http.
//   keys     salt (a link asked for before it changed), plugin_gallery_urls (a list served by the script), allowed_html and
//            allowed_title_html on a public article, book or preprint page {OPS: preprint}.
//   admin    td1: every Administration screen, a save, the addresses typed by each level, on PKP's own values and with
//            password_timeout = 1 after more than a minute; admin/confirmAccess.
//   caches   td1: "Delete Data Caches", "Delete Template Cache", "Delete Task Logs" pressed on such a server.
//   log      td8: the server's log over a sign-in, a refused one, a sign-out; the default file, then log_audit = On;
//            retired A6: twelve refused sign-ins in a row, then the right password.
//   oneclick {OJS OMP} the reviewer's one-click link from the request email, opened signed out.
// The fleet's own data: scratch contexts only. No assertions: the script records, the reader judges (k4-<part>-facts).
const {chromium} = require('@playwright/test');
const {forEachApp, tag, outFile} = require('../../../probe');
const {T, DAY, sleep, flat, strip, pw, ownServer, toolkit, fs, path, http} = require('./lib.js');

const PART = process.env.PART || '';
const N = {idle: 0, clock: 1, search: 2, close: 3, address: 4, ssl: 0, keys: 1, admin: 2, caches: 3, log: 4, oneclick: 0}[PART];
if (N === undefined) throw new Error('PART=idle|clock|search|close|address|ssl|keys|admin|caches|log|oneclick');
/** PKP's own values, as config.TEMPLATE.inc.php ships them; the fleet's file differs in session_lifetime. */
const SHIPPED = [['general', 'session_lifetime', '7'], ['security', 'remember_me_lifetime', '30'], ['security', 'session_expire_on_close', 'Off'], ['security', 'session_check_ip', 'On']];
const DASH = {mg: 'dashboard/editorial', se: 'dashboard/editorial', as: 'dashboard/editorial', au: 'dashboard/mySubmissions', rv: 'dashboard/reviewAssignments', rd: null};

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOPS = app.name === 'ops';
    const t = tag('u01k4'), un = (k) => (k === 'admin' ? 'admin' : `${t}${k}`), em = (k) => `${t}${k}@mail.test`;
    const U = (k, roles, g, f) => ({username: un(k), roles, givenName: g, familyName: f});
    const levels = ['mg', ...(isOPS ? [] : ['ed', 'pe']), 'se', 'as', ...(isOPS ? [] : ['rv']), 'au', 'rd'];
    const people = [U('mg', ['manager'], 'Mona', 'Manager'), U('se', ['sectionEditor'], 'Sid', 'Sectioned'), U('as', [isOPS ? 'editorialBoardMember' : 'copyeditor'], 'Asa', 'Assistant'),
        U('au', ['author'], 'Ava', 'Authored'), U('rd', ['reader'], 'Rae', 'Readonly'),
        ...(isOPS ? [] : [U('ed', ['editor'], 'Edie', 'Editor'), U('pe', ['productionEditor'], 'Pia', 'Production'), U('rv', ['externalReviewer'], 'Rita', 'Reviewer')])];
    if (PART === 'idle') people.push(...['xo', 'xp', 'xq', 'xd', 'xe', 'tg'].map((k) => U(k, ['author'], `Xan${k}`, 'Target')));
    if (PART === 'search') people.push(U('xm', ['manager'], 'Max', 'Manager'));
    const sec = isOJS ? {sections: [{abbrev: 'ART', title: 'Articles'}], issues: [{volume: 1, number: 1, year: 2026, published: true}]} : isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints'}]} : {};
    await app.api.createContext({tag: t, context: {name: `U01 K4 ${t}`, acronym: 'UK4', contactName: 'K4 Contact', contactEmail: `${t}@mail.test`}, ...sec, users: people,
        ...(PART === 'oneclick' ? {review: {reviewerAccessKeysEnabled: true}} : {})});
    const J = t, P = (p) => `/index.php/${J}/en/${p}`, HOME = `/index.php/${J}/en/index`;
    const pages = (f) => require(path.join(__dirname, '../../../pages', f)), rootPages = (f) => require(path.join(__dirname, '../../../../../../../shared/playwright/pages', f));
    const {UsersListPage, DisableUserWindow} = pages('UsersManagementPages.js');
    let failedJob = null, submission = null;
    if (PART === 'admin') failedJob = await app.api.createJob({state: 'failed'}).then((j) => j.id, (e) => `error ${flat(e.message)}`);
    if (PART === 'keys' || PART === 'ssl') submission = (await app.api.createSubmission({tag: `${t}s`, context: J, submitter: un('au'), title: 'K4 <i>Slanted</i> title', abstract: '<p>Plain <strong>bold-k4</strong> words</p>', published: true,
        ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}} : {})})).submissionId;

    const K = toolkit(app, PART);
    const {step, fact, browser, go, press, signOn, look, settle, cookies} = K;
    fact('seed', {t, failedJob, submission, node: new Date().toISOString()});

    if (PART === 'oneclick') { await oneclick(); return; }
    const own = await ownServer(app, PART, N);
    const A = own.app;
    try { await {idle, clock, search, close, address, ssl, keys, admin, caches, log}[PART](); } finally {
        fact('crashes.all', K.crashes); fact('server.log', own.since(0).filter((l) => !/Development Server|\[php\]/.test(l)).slice(-60)); await own.close();
    }

    // ── shared steps ─────────────────────────────────────────────────────────
    function uid(k) { return own.psql(`select user_id from users where username = '${un(k)}'`); }
    /** `days` without a visit: the account's sessions last active that much earlier; `drop`: the browser's own session cookie past its date. */
    async function lapse(b, k, days, {drop = true} = {}) {
        const rows = own.psql(`update sessions set last_activity = last_activity - ${Math.round(days * DAY)} where user_id = ${uid(k)}; select count(*) from sessions where user_id = ${uid(k)}`);
        if (drop) await b.context.clearCookies({name: /SID$/});
        return rows;
    }
    /** A seeded account's first sign-in stores its password anew and ends its other sessions: done once, before anything is read. */
    async function warm(...ks) { for (const k of ks) { const b = await browser(A); await signOn(b, J, un(k)); await b.close(); } }
    async function users(b, page = b.page) { const list = new UsersListPage(page, J); await page.goto(A.url(P('management/settings/access'))); await list.table.locator('tbody tr').first().waitFor({timeout: T}); await settle(page); return list; }
    async function loginAs(b, list, k, name) {
        const d0 = b.docs.length, page = b.page;
        await list.chooseAction(list.row(em(k)), 'Login As');
        const ok = page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).last();
        await ok.waitFor({timeout: T});
        const asked = await K.windowText(page);
        await Promise.all([page.waitForURL((u) => !/settings\/access/.test(u.pathname), {timeout: T}).catch(() => {}), ok.click()]);
        await settle(page);
        return {asked, ...(await look(page, name)), docs: b.docs.slice(d0)};
    }

    // the emailed reset link: asked for and opened (keys, ssl)
    async function ask(k, opts) {
        const b = await browser(A, opts), since = new Date();
        await go(b, P('login/lostPassword'));
        await b.page.locator('form#lostPasswordForm input[name="email"]').fill(em(k));
        await press(b, b.page.locator('form#lostPasswordForm button[type="submit"]'));
        const m = await app.mail.find({to: em(k), since}), full = await app.mail.fullMessage(m.ID);
        return ((full.HTML || '').match(/https?:\/\/[^\s"'<>]*resetPassword[^\s"'<>]*/) || [''])[0].replace(/&amp;/g, '&').replace(/^https?:\/\/[^/]+/, '');
    }
    async function openReset(p, n, opts) { const b = await browser(A, opts), r = await go(b, p, n); return {url: r.url.replace(/confirm=[^&#]+/, 'confirm=…'), h1: r.h1, text: r.text, form: await b.page.locator('form#updateResetPassword').count()}; }
    /** The lists a page left open can search: how it is opened, searched and counted. */
    function lists() {
        const {WebsitePluginsPage} = rootPages('PluginsPages.js');
        return {
            users: {who: 'mg', url: 'management/settings/access', open: (b, p) => users(b, p), find: async (p, x) => { const s = p.getByRole('searchbox', {name: /Enter a user's name/}); await s.fill(x, {timeout: 8000}); await s.press('Enter'); }, rows: 'main table tbody tr', term: 'Authored'},
            plugins: {who: 'mg', url: 'management/settings/website', open: async (b, p) => { const w = new WebsitePluginsPage(p, J); await w.goto(); await settle(p); }, find: async (p, x) => { const w = new WebsitePluginsPage(p, J); if (!(await w.list.filterForm.isVisible())) await w.list.searchLink.click({timeout: 8000}); await w.list.nameBox.fill(x, {timeout: 8000}); await w.list.filterButton.click({timeout: 8000}); }, rows: '[id^="component-grid-settings-plugins-settingsplugingrid"] tr.gridRow:visible', term: 'DOI'},
            ...Object.fromEntries(['mg', 'se', 'as', 'au', ...(isOPS ? [] : ['rv'])].map((k) => [`dash-${k}`, {who: k, url: DASH[k], open: async (b, p) => { await p.goto(A.url(P(DASH[k]))); await settle(p); await p.getByRole('searchbox', {name: /^Search submissions/}).first().waitFor({timeout: T}); await sleep(6000); },
                find: async (p, x) => { const s = p.getByRole('searchbox', {name: /^Search submissions/}).first(); await s.fill(x, {timeout: 8000}); await s.press('Enter'); }, rows: 'main table tbody tr', term: 'k4nothing'}])),
        };
    }
    /** One search on an open page, by itself: what it sent, what came back, what the page shows. */
    async function find(b, L, x, name, page = b.page) {
        const c0 = b.calls.length, d0 = b.dialogs.length, e0 = b.errors.length;
        let error = null;
        await L.find(page, x).catch((e) => { error = flat(e.message, 200); });
        await sleep(5000);
        const l = await Promise.race([look(page, name), sleep(25_000).then(() => ({url: strip(page.url()), timedOut: true}))]);
        return {...l, error, dialogs: b.dialogs.slice(d0), calls: b.calls.slice(c0), errors: b.errors.slice(e0), rows: await page.locator(L.rows).count(), spinner: await page.locator('main .pkp_spinner:visible, main .pkpSpinner:visible').count(),
            headings: (await K.vis(page, 'main h2, main h3, main h4')).slice(0, 6)};
    }

    // ── idle ─────────────────────────────────────────────────────────────────
    async function idle() {
        await own.start(SHIPPED);
        await step('warm', () => warm('mg', 'se', 'as', 'au', 'rd', 'xo', 'xp', 'xq', 'xd', 'xe', 'tg', ...(isOPS ? [] : ['rv'])));
        await step('cookies', async () => {
            const o = {};
            for (const [k, remember] of [['asShown', undefined], ['unticked', false]]) {
                const b = await browser(A);
                o[k] = await signOn(b, J, un('mg'), {remember, name: `cookies-${k}`});
                await sleep(3000);
                o[`${k}Later`] = {page: (await go(b, P('user/profile'))).url, cookies: await cookies(b.context)};
            }
            return o;
        });
        const targets = (k) => [...(DASH[k] ? [['dash', P(DASH[k])]] : []), ['profile', P('user/profile')], ...(k === 'mg' ? [['access', P('management/settings/access')]] : []), ['home', HOME], ['login', P('login')],
            ...(k === 'admin' ? [['administration', '/index.php/index/en/admin'], ['sitehome', '/index.php/index/en/index']] : [])];
        for (const k of ['mg', 'se', 'as', ...(isOPS ? [] : ['rv']), 'au', 'rd', 'admin']) {
            for (const ticked of [true, false]) {
                await step(`return.${k}.${ticked ? 'ticked' : 'unticked'}`, async () => {
                    const b = await browser(A), o = {};
                    const n = `return-${k}-${ticked ? 't' : 'u'}`;
                    o.signin = await signOn(b, J, un(k), {remember: ticked});
                    await lapse(b, k, 6.9, {drop: false});
                    o.within = await go(b, P('user/profile'), `${n}-6d9`);
                    for (const [name, url] of targets(k)) {
                        await lapse(b, k, 8);
                        o[name] = await go(b, url, `${n}-${name}`);
                    }
                    o.cookies = await cookies(b.context);
                    if (k === 'mg' && !ticked) { await signOn(b, J, un(k), {remember: false}); await lapse(b, k, 8, {drop: false}); o.cookieKept = await go(b, P(DASH.mg), `${n}-cookiekept`); }
                    if (k === 'mg' && ticked) { await lapse(b, k, 8, {drop: false}); o.cookieKept = await go(b, P(DASH.mg), `${n}-cookiekept`); }
                    return o;
                });
            }
        }
        await step('loginas.fresh', async () => {
            const b = await browser(A), o = {};
            await signOn(b, J, un('mg'));
            await lapse(b, 'mg', 8);
            const list = await users(b);
            o.as = await loginAs(b, list, 'tg', 'loginas-fresh');
            o.home = await go(b, HOME, 'loginas-fresh-home');
            o.login = await go(b, P('login'), 'loginas-fresh-login');
            const nav = b.page.locator('[data-cy="app-user-nav"]').last();
            await nav.locator('> button').click(); await nav.locator('nav').waitFor(); await sleep(300);
            o.menu = await nav.locator('nav a').allInnerTexts();
            o.back = await press(b, nav.locator('nav a').filter({hasText: /Logout as/}).first(), 'loginas-fresh-back');
            return o;
        });
        await step('loginas.openTab', async () => {
            const b = await browser(A);
            await signOn(b, J, un('mg'));
            const list = await users(b);
            await lapse(b, 'mg', 8);
            return loginAs(b, list, 'tg', 'loginas-opentab');
        });
        // What ends a ticked sign-in, and what does not: each change while signed in, then eight days, then the Dashboard.
        const back = async (b, k, name) => { await lapse(b, k, 8); return {...(await go(b, P(DASH.au), name)), cookies: await cookies(b.context)}; };
        const {ProfilePage} = pages('ProfilePage.js');
        await step('end.logout', async () => {
            const b = await browser(A), c = await browser(A), o = {};
            await signOn(b, J, un('xo')); await signOn(c, J, un('xo'));
            const nav = b.page.locator('[data-cy="app-user-nav"]').last();
            await nav.locator('> button').click(); await nav.locator('nav').waitFor();
            o.logout = await press(b, nav.getByRole('link', {name: 'Logout', exact: true}), 'end-logout');
            o.cookiesAfter = await cookies(b.context);
            o.return = await back(b, 'xo', 'end-logout-return');
            o.otherBrowser = await back(c, 'xo', 'end-logout-other');
            return o;
        });
        await step('end.password', async () => {
            const b = await browser(A), c = await browser(A), u = await browser(A), o = {};
            await signOn(b, J, un('xp')); await signOn(c, J, un('xp'));
            const p = new ProfilePage(b.page, J);
            await p.goto('password'); await settle(b.page);
            o.cookiesBefore = await cookies(b.context); await sleep(8000); // does the change set the remember cookie's 30 days anew?
            for (const [box, v] of [[p.currentPassword(), pw(un('xp'))], [p.newPassword(), 'K4-changed-pw'], [p.repeatPassword(), 'K4-changed-pw']]) { await box.evaluate((e) => e.removeAttribute('maxlength')); await box.fill(v); }
            await p.save(); await settle(b.page);
            o.saved = await look(b.page, 'end-password-saved');
            o.cookiesAfter = await cookies(b.context);
            o.thisBrowser = await back(b, 'xp', 'end-password-this');
            o.otherBrowser = await back(c, 'xp', 'end-password-other');
            o.signInAgain = (await signOn(u, J, un('xp'), {password: 'K4-changed-pw'})).url;
            return o;
        });
        await step('end.passwordOtherAtOnce', async () => {
            const b = await browser(A), c = await browser(A), o = {};
            await signOn(b, J, un('xq')); await signOn(c, J, un('xq'));
            const p = new ProfilePage(b.page, J);
            await p.goto('password'); await settle(b.page);
            for (const [box, v] of [[p.currentPassword(), pw(un('xq'))], [p.newPassword(), 'K4-changed-pw'], [p.repeatPassword(), 'K4-changed-pw']]) { await box.evaluate((e) => e.removeAttribute('maxlength')); await box.fill(v); }
            await p.save();
            o.otherNextPage = await go(c, P('user/profile'), 'end-password-other-next');
            o.thisNextPage = await go(b, P('user/profile'), 'end-password-this-next');
            return o;
        });
        await step('end.disabled', async () => {
            const b = await browser(A), m = await browser(A), o = {};
            await signOn(b, J, un('xd')); await signOn(m, J, un('mg'));
            const list = await users(m);
            await list.chooseAction(list.row(em('xd')), 'Disable User');
            const w = new DisableUserWindow(m.page, 'Disable Xanxd Target');
            await w.expectForm(); await w.ok(); await settle(m.page);
            o.db = own.psql(`select disabled from users where username = '${un('xd')}'`);
            o.return = await back(b, 'xd', 'end-disabled-return');
            return o;
        });
        await step('keep.email', async () => {
            const b = await browser(A), c = await browser(A), u = await browser(A), o = {};
            await signOn(b, J, un('xe')); await signOn(c, J, un('xe')); await signOn(u, J, un('xe'), {remember: false});
            const p = new ProfilePage(b.page, J);
            await p.goto('contact'); await settle(b.page);
            await p.email().fill(`${t}new@mail.test`); await p.country().selectOption({label: 'Canada'});
            await p.save(); await settle(b.page);
            o.saved = await look(b.page, 'keep-email-saved');
            o.db = own.psql(`select email from users where username = '${un('xe')}'`);
            o.cookiesAfter = await cookies(b.context);
            o.otherTicked = await go(c, P('user/profile'), 'keep-email-other-ticked');
            o.otherUnticked = await go(u, P('user/profile'), 'keep-email-other-unticked');
            o.thisReturn = await back(b, 'xe', 'keep-email-this');
            o.otherReturn = await back(c, 'xe', 'keep-email-other');
            return o;
        });
        await step('keysAbsent', async () => {
            await own.start([['general', 'session_lifetime', null], ['security', 'remember_me_lifetime', null]]);
            const b = await browser(A);
            return signOn(b, J, un('mg'));
        });
    }

    // ── clock ────────────────────────────────────────────────────────────────
    async function clock() {
        await own.start([['general', 'session_lifetime', '0.0007'], ['security', 'remember_me_lifetime', '0.0028'], ['security', 'session_expire_on_close', 'Off']]);
        await step('warm', () => warm('mg', 'au', 'rd'));
        await step('visits', async () => { // unticked: a visit every 25 s keeps a one-minute sign-in; then 75 s without one
            const b = await browser(A), o = {visits: []};
            o.signin = await signOn(b, J, un('rd'), {remember: false});
            const t0 = Date.now();
            for (let i = 0; i < 5; i++) { await sleep(25_000); const r = await go(b, P('user/profile')); o.visits.push({at: Math.round((Date.now() - t0) / 1000), login: r.login, cookie: (await cookies(b.context)).map((c) => `${c.name} ${c.ends && c.ends - Math.round(Date.now() / 1000)} s`)}); }
            await sleep(75_000);
            o.after = await go(b, P('user/profile'), 'visits-after');
            return o;
        });
        await step('window', async () => { // ticked and unticked side by side, one minute's idle limit, four minutes' window
            const b = await browser(A), u = await browser(A), o = {};
            const secs = async (x) => (await cookies(x.context)).map((c) => `${c.name} ends +${c.ends && c.ends - T0} s`);
            const T0 = Math.round(Date.now() / 1000), at = () => Math.round(Date.now() / 1000) - T0;
            o.ticked = {url: (await signOn(b, J, un('mg'), {remember: true})).url, cookies: await secs(b)};
            o.unticked = {url: (await signOn(u, J, un('au'), {remember: false})).url, cookies: await secs(u)};
            await sleep(75_000);
            o.first = {at: at(), held: await secs(b), ticked: await go(b, P(DASH.mg), 'window-first-ticked'), unticked: await go(u, P(DASH.au), 'window-first-unticked'), after: await secs(b)};
            await sleep(75_000);
            o.second = {at: at(), held: await secs(b), ticked: await go(b, P('user/profile'), 'window-second-ticked'), after: await secs(b)};
            while (at() < 255) await sleep(1000);
            o.third = {at: at(), held: await secs(b), ticked: await go(b, P(DASH.mg), 'window-third-ticked')};
            return o;
        });
        await step('pastWindow', async () => { // ticked, past the four minutes: visited all along; returned to shortly before their end
            const b = await browser(A), c = await browser(A), o = {visited: []}, t0 = Date.now(), at = () => Math.round((Date.now() - t0) / 1000);
            const held = async (x) => (await cookies(x.context)).map((k) => k.name);
            await signOn(b, J, un('mg'), {remember: true}); await signOn(c, J, un('au'), {remember: true});
            const see = async (x) => { const h = await held(x), t = at(), r = await go(x, P('user/profile')); return {at: t, held: h, login: r.login, initials: !!r.initials}; };
            for (let next = 30; next <= 300; next += 30) {
                while (at() < next) await sleep(500);
                o.visited.push(await see(b));
                if (next === 210) o.returned = await see(c); // its session ended at about 60 s; the remember cookie ends at about 245 s
                if (next === 240 || next === 270) (o.afterReturn ??= []).push(await see(c));
            }
            o.landed = await go(b, P(DASH.mg), 'pastwindow-visited');
            o.returnedLate = await go(c, P(DASH.au), 'pastwindow-returned');
            return o;
        });
        for (const ticked of [true, false]) await step(`tab.${ticked ? 'ticked' : 'unticked'}`, async () => {
            const b = await browser(A), o = {};
            await signOn(b, J, un('mg'), {remember: ticked});
            const list = await users(b);
            await sleep(75_000);
            o.held = await cookies(b.context);
            const c0 = b.calls.length;
            await list.searchBox.fill('Authored'); await list.searchBox.press('Enter'); await sleep(4000);
            o.search = {...(await look(b.page, `tab-${ticked ? 't' : 'u'}-search`)), calls: b.calls.slice(c0)};
            o.ok = await K.pressOk(b.page);
            await b.page.reload(); await settle(b.page);
            o.reload = await look(b.page, `tab-${ticked ? 't' : 'u'}-reload`);
            return o;
        });
    }

    // ── search ───────────────────────────────────────────────────────────────
    async function search() {
        await own.start(SHIPPED);
        const {WebsitePluginsPage} = rootPages('PluginsPages.js');
        await step('warm', () => warm('mg', 'se', 'as', 'au', 'xm', ...(isOPS ? [] : ['rv'])));
        const kinds = lists();
        const ends = {
            alive: {ticked: false, do: async () => 'nothing'},
            idle: {ticked: false, do: (b, k) => lapse(b, k, 8, {drop: false})},
            idleTicked: {ticked: true, do: (b, k) => lapse(b, k, 8, {drop: false})},
            cookies: {ticked: false, do: async (b) => { await b.context.clearCookies(); return (await b.context.cookies()).length; }},
            expire: {ticked: false, do: async (b, k, name) => {
                const c = await browser(A), o = {};
                await signOn(c, 'index', 'admin', {remember: false});
                await go(c, '/index.php/index/en/admin');
                const rows = () => own.psql('select count(*) from sessions where user_id is not null');
                o.before = rows();
                o.landed = await press(c, c.page.getByRole('button', {name: 'Expire User Sessions', exact: true}), `${name}-admin-after`);
                o.asked = c.dialogs.slice(); o.after = rows();
                o.adminNext = (await go(c, '/index.php/index/en/admin')).url;
                return o;
            }},
        };
        let word = pw(un('xm'));
        ends.password = {ticked: false, who: 'xm', do: async () => {
            const {ProfilePage} = pages('ProfilePage.js'), a = await browser(A), here = new ProfilePage(a.page, J), next = `K4-pw-${Math.random().toString(36).slice(2, 8)}`;
            await signOn(a, J, un('xm'), {password: word});
            await here.goto('password'); await settle(a.page);
            for (const [box, v] of [[here.currentPassword(), word], [here.newPassword(), next], [here.repeatPassword(), next]]) { await box.evaluate((e) => e.removeAttribute('maxlength')); await box.fill(v); }
            await here.save(); word = next; return 'changed';
        }};
        for (const [kind, S] of Object.entries(kinds)) for (const [end, E] of Object.entries(ends)) {
            if (kind.startsWith('dash-') && !['mg'].includes(S.who) && !['idle', 'idleTicked', 'alive'].includes(end)) continue;
            await step(`${kind}.${end}`, async () => {
                const b = await browser(A), o = {}, n = `${kind}-${end}`, k = E.who || S.who;
                await signOn(b, J, un(k), {remember: E.ticked, ...(k === 'xm' ? {password: word} : {})});
                const one = b.page, two = await b.context.newPage();
                await S.open(b, two); await S.open(b, one); await one.bringToFront();
                o.rowsBefore = await one.locator(S.rows).count();
                o.end = await E.do(b, k, n);
                await sleep(1500);
                o.untouched = {window: await K.windowText(one), url: strip(one.url())};
                o.first = await find(b, S, S.term, `${n}-1`, one);
                o.okPressed = await K.pressOk(one).catch((e) => flat(e.message, 200));
                o.afterOk = {url: strip(one.url()), login: await one.locator('form#login').count()};
                if (end !== 'idleTicked') { await sleep(500); o.second = await find(b, S, `${S.term}x`, `${n}-2`, one); await K.pressOk(one).catch(() => {}); }
                // the next page: a link of the side menu here, a reload in the other tab
                const link = one.locator('nav#app-nav a[href*="/user/profile"], nav a[href*="/management/settings/workflow"], nav a[href*="/dashboard/"]').first();
                if (end === 'idleTicked') { await one.reload(); await settle(one); o.reload = await look(one, `${n}-reload`); if (!o.reload.login) { if (kind === 'plugins') await S.open(b, one); await one.locator(S.rows).first().waitFor({timeout: T}).catch(() => {}); o.afterReload = await find(b, S, `${S.term}y`, `${n}-after-reload`, one); } } else {
                    if (await link.count()) { const href = strip(await link.getAttribute('href')); await one.goto('about:blank').catch(() => {}); await go(b, href, null, one); o.link = {href, ...(await look(one, `${n}-link`))}; }
                    await two.bringToFront(); await two.reload().catch(() => {}); await settle(two); o.reload = await look(two, `${n}-reload`);
                }
                return o;
            });
        }
        await step('users.link', async () => { // the side menu's own link pressed, not its address
            const b = await browser(A);
            await signOn(b, J, un('mg'), {remember: false});
            await users(b); await lapse(b, 'mg', 8, {drop: false});
            const nav = b.page.locator('nav').filter({hasText: 'Settings'}).first();
            const link = nav.getByRole('link', {name: 'Workflow', exact: true}).first();
            if (!(await link.isVisible())) await nav.getByText('Settings', {exact: true}).first().click();
            return press(b, link, 'users-link-pressed');
        });
        await step('profile.password', async () => { // A16's pointer: a Profile page open here, the password changed elsewhere
            const {ProfilePage} = pages('ProfilePage.js');
            const a = await browser(A), b = await browser(A), o = {};
            await signOn(a, J, un('xm'), {password: word}); await signOn(b, J, un('xm'), {password: word});
            const there = new ProfilePage(b.page, J), here = new ProfilePage(a.page, J), plug = await b.context.newPage(), list = await b.context.newPage();
            const w = new WebsitePluginsPage(plug, J); await w.goto(); await settle(plug);
            await users(b, list);
            await there.goto('identity'); await settle(b.page);
            await here.goto('password'); await settle(a.page);
            for (const [box, v] of [[here.currentPassword(), word], [here.newPassword(), 'K4-changed-pw'], [here.repeatPassword(), 'K4-changed-pw']]) { await box.evaluate((e) => e.removeAttribute('maxlength')); await box.fill(v); }
            await here.save();
            const act = async (name, fn, p = b.page) => {
                const c0 = b.calls.length, d0 = b.dialogs.length, e0 = b.errors.length; let error = null;
                await p.bringToFront(); await fn().catch((e) => { error = flat(e.message, 160); }); await sleep(4000);
                return {error, calls: b.calls.slice(c0), dialogs: b.dialogs.slice(d0), errors: b.errors.slice(e0), ...(await look(p, `profile-password-${name}`))};
            };
            o.tab1 = await act('tab1', () => there.tabLink('contact').click({timeout: 8000}));
            o.tab2 = await act('tab2', () => there.tabLink('public').click({timeout: 8000}));
            o.save = await act('save', () => b.page.locator('#profileTabs').getByRole('button', {name: 'Save', exact: true}).first().click({timeout: 8000}));
            o.plugins = await act('plugins', () => kinds.plugins.find(plug, 'DOI'), plug);
            o.users = await act('users', () => kinds.users.find(list, 'Authored'), list);
            await K.pressOk(list).catch(() => {});
            o.reload = await go(b, P('user/profile'), 'profile-password-reload');
            return o;
        });
    }

    // ── close ────────────────────────────────────────────────────────────────
    async function close() {
        await own.start(SHIPPED);
        await step('warm', () => warm('mg', 'au'));
        /** One browser with a profile folder of its own: signed in, closed, started again. */
        const cycle = async (k, remember, name, urls) => {
            const dir = outFile(`k4-close-${name}.profile`);
            fs.rmSync(dir, {recursive: true, force: true});
            const start = async () => { const c = await chromium.launchPersistentContext(dir, {headless: true, baseURL: own.origin, viewport: {width: 1280, height: 900}}); return {c, b: K.watch(c, c.pages()[0] || await c.newPage(), A)}; };
            const o = {};
            let s = await start();
            try {
                o.signin = await signOn(s.b, J, un(k), {remember, name: `${name}-signin`});
                for (const [label, url] of urls) {
                    await sleep(1000); await s.c.close(); s = await start();
                    o[label] = {held: (await cookies(s.c)).map((c) => c.name), ...(await go(s.b, url, `${name}-${label}`))};
                    if (o[label].login && label !== 'login') { o.stopped = `signed out at ${label}`; const h = await go(s.b, HOME, `${name}-home-out`); o.homeOut = h.publicUser; break; }
                }
            } finally { await s.c.close().catch(() => {}); fs.rmSync(dir, {recursive: true, force: true}); }
            return o;
        };
        const urls = (k) => [['dash', P(DASH[k])], ['profile', P('user/profile')], ...(k === 'mg' ? [['access', P('management/settings/access')]] : []), ['home', HOME], ['login', P('login')]];
        for (const onClose of ['Off', 'On']) {
            await own.start([...SHIPPED.filter(([, k]) => k !== 'session_expire_on_close'), ['security', 'session_expire_on_close', onClose]]);
            for (const k of ['mg', 'au']) for (const ticked of [true, false]) await step(`${onClose}.${k}.${ticked ? 'ticked' : 'unticked'}`, () => cycle(k, ticked, `${onClose}-${k}-${ticked ? 't' : 'u'}`, urls(k)));
        }
        await step('On.unticked.sameBrowser', async () => { // control: with the browser left open the unticked sign-in holds
            const b = await browser(A);
            await signOn(b, J, un('au'), {remember: false});
            return {cookies: await cookies(b.context), next: await go(b, P('user/profile'))};
        });
        await step('On.ticked.loginAs', async () => { // "Login As" on the return under this setting (Rules 5a, 14)
            const b = await browser(A);
            await signOn(b, J, un('mg'));
            await b.context.clearCookies({name: /SID$/});
            return loginAs(b, await users(b), 'au', 'On-loginas');
        });
    }

    // ── address ──────────────────────────────────────────────────────────────
    async function address() {
        await own.start(SHIPPED);
        await step('warm', () => warm('mg'));
        for (const check of ['On', 'Off']) {
            await own.start([...SHIPPED.filter(([, k]) => k !== 'session_check_ip'), ['security', 'session_check_ip', check]]);
            for (const ticked of [false, true]) for (const next of ['page', 'search', 'dashsearch', 'pluginsearch', 'reload', 'link']) await step(`${check}.${ticked ? 'ticked' : 'unticked'}.${next}`, async () => {
                own.from('127.0.0.1');
                const b = await browser(A), o = {}, n = `${check}-${ticked ? 't' : 'u'}-${next}`;
                await signOn(b, J, un('mg'), {remember: ticked});
                const kind = {dashsearch: 'dash-mg', pluginsearch: 'plugins'}[next] || 'users', L = lists()[kind];
                await L.open(b, b.page);
                own.from('127.0.0.9');
                try {
                    if (/search$/.test(next)) {
                        o.first = await find(b, L, L.term, `${n}-1`); await K.pressOk(b.page).catch(() => {});
                        o.second = await find(b, L, `${L.term}x`, `${n}-2`); await K.pressOk(b.page).catch(() => {});
                        o.next = await go(b, P('user/profile'), `${n}-next`);
                    } else if (next === 'reload') { const d0 = b.docs.length; await b.page.reload(); await settle(b.page); o.next = {...(await look(b.page, n)), docs: b.docs.slice(d0)}; } else if (next === 'link') {
                        const nav = b.page.locator('nav').filter({hasText: 'Settings'}).first(), link = nav.getByRole('link', {name: 'Workflow', exact: true}).first();
                        if (!(await link.isVisible())) await nav.getByText('Settings', {exact: true}).first().click();
                        o.next = await press(b, link, n);
                    } else o.next = await go(b, P(DASH.mg), n);
                    o.cookies = (await cookies(b.context)).map((c) => c.name);
                    if (check === 'On' && next === 'page') { o.signInHere = (await signOn(b, J, un('mg'), {remember: ticked})).url; o.stays = (await go(b, P('user/profile'))).url; }
                } finally { own.from('127.0.0.1'); }
                return o;
            });
        }
    }

    // ── ssl ──────────────────────────────────────────────────────────────────
    async function ssl() {
        const S = (p) => own.origin.replace('http:', 'https:') + p;
        const opts = {args: ['--ignore-certificate-errors']};
        const walk = async (n) => {
            const b = await browser(A, opts), o = {};
            o.home = await go(b, HOME, `${n}-home`);
            const link = b.page.locator('#navigationUser a').filter({hasText: 'Login'}).first();
            o.loginPressed = (await link.count()) ? await press(b, link, `${n}-login`) : null;
            o.form = strip(await b.page.locator('form#login').getAttribute('action').catch(() => null));
            const d0 = b.docs.length;
            o.signedIn = {...(await signOn(b, J, un('mg'), {opened: true, name: `${n}-signedin`})), docs: b.docs.slice(d0)};
            o.homeAfter = await go(b, HOME, `${n}-home-after`);
            o.profile = await go(b, P('user/profile'), `${n}-profile`);
            const r = await browser(A, opts);
            o.register = await go(r, P('user/register'), `${n}-register`);
            o.site = await go(r, '/index.php/index/en/login');
            o.httpsHome = await go(r, S(HOME));
            const f = await browser(A, opts);
            o.held = await go(f, P('management/settings/access'));
            o.heldSignedIn = f.page.url().includes('/login') ? await signOn(f, J, un('mg'), {opened: true}) : null;
            const q = await browser(A, opts); // addresses with a query of their own, as an email's or a bookmark's
            o.queryHeld = await go(q, P(`dashboard/editorial?workflowSubmissionId=${submission}`), `${n}-query-held`);
            if (o.queryHeld.login) { const d1 = q.docs.length; o.querySignedIn = {...(await signOn(q, J, un('mg'), {opened: true})), docs: q.docs.slice(d1)}; await sleep(4000); o.queryLanded = await look(q.page, `${n}-query-landed`); o.queryDialogs = await q.page.locator('[role=dialog]:visible').evaluateAll((ds) => ds.map((d) => d.innerText.replace(/\s+/g, ' ').trim().slice(0, 200))); }
            const z = await browser(A, opts);
            o.search = await go(z, P('search?query=Slanted'), `${n}-search`);
            o.searchBox = await z.page.locator('main input[name="query"], .page_search input[name="query"]').first().inputValue().catch(() => null);
            return o;
        };
        await own.start(SHIPPED);
        await step('warm', () => warm('mg'));
        await step('off', () => walk('off'));
        await own.start([...SHIPPED, ['security', 'force_login_ssl', 'On']]);
        await step('login', () => walk('login'));
        await own.start([...SHIPPED, ['security', 'force_ssl', 'On']]);
        await step('site', () => walk('site'));
        await step('oldlink', async () => { // a reset link mailed over http, opened after the whole site was put on https
            const o = {};
            await own.start(SHIPPED); const link = await ask('rd', opts);
            o.before = await openReset(link, 'oldlink-before', opts);
            await own.start([...SHIPPED, ['security', 'force_ssl', 'On']]);
            o.httpLink = await openReset(link, 'oldlink-http', opts);
            o.sameOverHttps = await openReset(S(link), 'oldlink-https', opts);
            return o;
        });
    }

    // ── keys ─────────────────────────────────────────────────────────────────
    async function keys() {
        const A1 = ['security', 'salt', '"k4-first"'], A2 = ['security', 'salt', '"k4-second"'];
        await step('salt', async () => {
            const o = {};
            await own.start([...SHIPPED, A1]); const link = await ask('rd');
            o.same = await openReset(link, 'salt-same');
            await own.start([...SHIPPED, A2]); o.changed = await openReset(link, 'salt-changed');
            await own.start([...SHIPPED, A1]); o.backAgain = await openReset(link, 'salt-back');
            return o;
        });
        await step('gallery', async () => {
            const asked = [];
            const [ver, product] = own.psql("select major||'.'||minor||'.'||revision||'.'||build, product from versions where current = 1 and product_type = 'core'").split('|');
            const xml = `<?xml version="1.0" encoding="UTF-8"?><plugins xmlns="http://pkp.sfu.ca"><plugin category="generic" product="k4listed"><name locale="en">K4 Listed Plugin</name><homepage>http://127.0.0.1/</homepage><summary locale="en">Listed by the K4 script.</summary><description locale="en">d</description><maintainer><name>K4</name><institution>K4</institution><email>k4@mail.test</email></maintainer><release date="2026-01-01" version="1.0.0.0" md5="0"><package>http://127.0.0.1/x.tar.gz</package><compatibility application="${product}"><version>${ver}</version></compatibility><description locale="en">r</description></release></plugin></plugins>`;
            const stub = http.createServer((q, r) => { asked.push(q.url); r.writeHead(200, {'content-type': 'text/xml'}); r.end(xml); });
            await new Promise((ok) => stub.listen(0, '127.0.0.1', ok));
            try {
                await own.start([...SHIPPED, ['proxy', 'http_proxy', null], ['proxy', 'https_proxy', null], ['security', 'plugin_gallery_urls', `'["http://127.0.0.1:${stub.address().port}/k4-list.xml"]'`]]);
                const b = await browser(A);
                await signOn(b, J, un('mg'));
                const {WebsitePluginsPage} = rootPages('PluginsPages.js'), w = new WebsitePluginsPage(b.page, J);
                await w.goto(); await w.galleryTab.click(); await settle(b.page); await sleep(3000); await settle(b.page);
                return {ver, product, asked, ...(await look(b.page, 'gallery')), listed: await b.page.getByText('K4 Listed Plugin').count()};
            } finally { stub.close(); }
        });
        await step('html', async () => {
            const o = {submission}, p = P(isOJS ? `article/view/${submission}` : isOPS ? `preprint/view/${submission}` : `catalog/book/${submission}`);
            for (const [k, v] of [['shipped', []], ['narrow', [['security', 'allowed_html', '"p"'], ['security', 'allowed_title_html', '"b"']]]]) {
                await own.start([...SHIPPED, ...v]);
                const b = await browser(A), r = await go(b, p, `html-${k}`);
                o[k] = {url: r.url, h1: r.h1, titleHtml: await b.page.locator('h1.page_title, h1.title').first().innerHTML().then((x) => flat(x, 200), () => null), bold: await b.page.locator('strong', {hasText: 'bold-k4'}).count(), words: await b.page.getByText('bold-k4').count()};
            }
            return o;
        });
    }

    // ── admin ────────────────────────────────────────────────────────────────
    async function admin() {
        const asks = (page) => page.locator('main input[type="password"]:visible').count();
        const S = (p) => `/index.php/index/en/${p}`;
        const {SiteSettingsPage} = pages('SiteSettingsPages.js');
        const ctxId = own.psql(`select ${app.contextTables.id} from ${app.contextTables.table} where path = '${J}'`);
        for (const [label, keysOf] of [['shipped', SHIPPED], ['timeout', [...SHIPPED, ['security', 'password_timeout', '1']]]]) {
            await own.start(keysOf);
            const wait = async () => { if (label === 'timeout') await sleep(70_000); };
            await step(`${label}.walk`, async (o) => {
                const b = await browser(A), p = b.page;
                o.signin = await signOn(b, 'index', 'admin', {name: `${label}-signedin`});
                const see = async (name, r) => { o[name] = {url: r.url, h1: r.h1, title: r.title, asks: await asks(p), docs: r.docs}; };
                const pub = p.locator('#navigationUser > li > a').first();
                if (await pub.isVisible()) { await pub.click(); await sleep(400); await see('fromMenu', await press(b, p.locator('#navigationUser li li a').filter({hasText: 'Administration'}).first(), `${label}-menu`)); } else await see('typed', await go(b, S('admin'), `${label}-admin`));
                o.panels = await p.locator('main .actionPanel').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
                await wait();
                const link = (name) => p.locator('main').getByRole('link', {name, exact: true});
                const home = () => go(b, S('admin'));
                const names = (await p.locator('main .actionPanel a').allInnerTexts()).map((x) => x.trim());
                for (const name of names) { await see(`link ${name}`, await press(b, link(name), `${label}-${name.replace(/\W+/g, '-')}`)); if (/^View System|^View Info/i.test(name)) o.systemLinks = await p.locator('main a').allInnerTexts(); await home(); }
                await see('phpinfo', await go(b, S('admin/phpinfo'))); await see('failedJob', await go(b, S(`admin/failedJobDetails/${failedJob}`), `${label}-failedjob`));
                await see('wizard', await go(b, S(`admin/wizard/${ctxId}`), `${label}-wizard`));
                await go(b, S('admin/contexts'));
                const row = p.locator('tr.gridRow').filter({hasText: J}).first();
                await row.locator('a.show_extras').click(); await sleep(600);
                const wiz = p.locator('a').filter({hasText: /^\s*Settings wizard\s*$/i}).filter({visible: true}).first();
                await wiz.waitFor(); await wait();
                await see('wizardPressed', await press(b, wiz, `${label}-wizard-pressed`));
                const sp = new SiteSettingsPage(p); await sp.goto(); await settle(p);
                o.tabs = {};
                for (const top of (await sp.topTabs.allInnerTexts()).map((x) => x.trim()).filter(Boolean)) {
                    await sp.topTab(top).click(); await settle(p);
                    o.tabs[top] = {}; const sides = sp.sideTabs(top);
                    const list = (await sides.count()) ? (await sides.allInnerTexts()).map((x) => x.trim()) : [''];
                    for (const side of list) { if (side) { await sp.sideTab(top, side).click(); await settle(p); } const s = await K.snap(p, `${label}-settings-${top}-${side}`.replace(/\W+/g, '-')); o.tabs[top][side || '-'] = {password: await asks(p), says: ((s.text && s.text.main) || '').split('\n').filter((l) => /password|confirm/i.test(l)).slice(0, 8)}; }
                }
                await sp.goto(); const form = await sp.settings(); await wait();
                await form.siteName('en').fill(`K4 site ${label}`);
                const fr = form.form.locator('.pkpFormLocales button').filter({hasText: 'French'}); if (await fr.count()) { await fr.first().click(); await sleep(500); if (await form.siteName('fr_CA').isVisible().catch(() => false)) await form.siteName('fr_CA').fill(`K4 site ${label}`); }
                const c0 = b.calls.length;
                await form.form.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(4000);
                o.save = {...(await look(p, `${label}-saved`)), calls: b.calls.slice(c0), stored: own.psql("select locale||'='||setting_value from site_settings where setting_name = 'title' order by locale"), asks: await asks(p)};
                await wait();
                const c1 = b.calls.length;
                o.confirmAccess = await go(b, S('admin/confirmAccess'), `${label}-confirmaccess`);
                o.confirmAccessCalls = b.calls.slice(c1); o.confirmHttp = (await b.context.request.get(A.url(S('admin/confirmAccess')), {maxRedirects: 0})).status();
                await see('afterConfirm', await go(b, S('admin')));
                await see('underJournal', await go(b, P('admin'), `${label}-under-journal`));
                return o;
            });
        }
        await own.start(SHIPPED);
        for (const k of levels) await step(`denied.${k}`, async () => {
            const b = await browser(A), o = {};
            await signOn(b, J, un(k));
            for (const x of ['admin', 'admin/contexts', 'admin/settings', 'admin/systemInfo', 'admin/jobs', 'admin/confirmAccess']) { const r = await go(b, S(x), k === 'mg' || x === 'admin' ? `denied-${k}-${x.replace('/', '-')}` : null); o[x] = {url: r.url, text: await b.page.locator('.page_message .description').innerText().catch(() => null), login: r.login, h1: r.h1, docs: r.docs}; }
            return o;
        });
        await step('signedOut', async () => { const b = await browser(A); return {admin: await go(b, S('admin'), 'signedout-admin'), settings: await go(b, S('admin/settings'))}; });
    }

    async function caches() {
        await own.start([...SHIPPED, ['security', 'password_timeout', '1']]);
        await step('press', async () => {
            const b = await browser(A), o = {};
            await signOn(b, 'index', 'admin');
            await go(b, '/index.php/index/en/admin'); await sleep(70_000);
            for (const name of ['Delete Data Caches', 'Delete Template Cache', 'Delete Task Logs']) {
                const button = b.page.locator('main').getByRole('button', {name, exact: true});
                if (!(await button.count())) { o[name] = {absent: await b.page.locator('main button').allInnerTexts()}; continue; }
                const d0 = b.dialogs.length;
                o[name] = {...(await press(b, button, `press-${name.replace(/\W+/g, '-')}`)), asked: b.dialogs.slice(d0), passwordBoxes: await b.page.locator('main input[type="password"]').count()};
            }
            return o;
        });
    }

    // ── log ──────────────────────────────────────────────────────────────────
    async function log() {
        const quiet = (ls) => ls.filter((l) => !/Development Server/.test(l));
        for (const [label, keysOf] of [['shipped', SHIPPED], ['audit', [...SHIPPED, ['logs', 'log_audit', 'On']]]]) {
            await own.start(keysOf);
            await step(label, async () => {
                const o = {logsSection: label === 'audit' ? 'log_audit = On' : null};
                const b = await browser(A);
                await go(b, P('login'));
                const during = async (name, fn) => { const m = own.mark(); const r = await fn(); await sleep(800); o[name] = {at: r && r.url, server: quiet(own.since(m))}; };
                await during('refused', () => signOn(b, J, un('au'), {password: 'not-the-password'}));
                await during('unknown', () => signOn(b, J, `${t}nobody`, {password: 'not-the-password'}));
                await during('signin', () => signOn(b, J, un('au')));
                await during('signout', async () => { const nav = b.page.locator('[data-cy="app-user-nav"]').last(); await nav.locator('> button').click(); await nav.locator('nav').waitFor(); return press(b, nav.getByRole('link', {name: 'Logout', exact: true})); });
                await during('addressChange', async () => { await signOn(b, J, un('au'), {remember: false}); own.from('127.0.0.9'); try { return await go(b, P('user/profile')); } finally { own.from('127.0.0.1'); } });
                return o;
            });
        }
        await step('many', async () => { // retired A6: twelve refusals in a row, then the right password at once
            const b = await browser(A), o = {said: []};
            for (let i = 0; i < 12; i++) { await signOn(b, J, un('rd'), {password: `not-the-password-${i}`}); o.said.push(flat(await b.page.locator('form#login .pkp_form_error').first().innerText().catch(() => null), 160)); }
            o.right = await signOn(b, J, un('rd'), {name: 'many-right'});
            return o;
        });
        await step('files', async () => { // did any of it reach a file of the installation?
            const dir = (fs.readFileSync(path.resolve(__dirname, '../../../../../../..', app.configFile), 'utf8').match(/^files_dir = "?([^"\n]+)/m) || [])[1];
            return {logFolders: fs.readdirSync(dir).filter((x) => /log/i.test(x)).map((x) => `${x}: ${fs.readdirSync(path.join(dir, x)).length}`), tables: own.psql("select table_name from information_schema.tables where table_schema = 'public' and (table_name like '%log%' or table_name like '%audit%' or table_name like '%session%') order by 1").split('\n')};
        });
        await step('screens', async () => {
            const b = await browser(A), o = {};
            await signOn(b, 'index', 'admin');
            await go(b, '/index.php/index/en/admin', 'admin-screens');
            o.controls = await b.page.locator('main a, main button').allInnerTexts();
            const r = await go(b, '/index.php/index/en/admin/systemInfo', 'admin-systeminfo');
            o.system = {h1: r.h1, links: await b.page.locator('main a').allInnerTexts(), security: (await b.page.locator('main table').last().innerText()).split('\n').filter((l) => /session|remember|ssl|salt|reset|password|audit|gallery|allowed/i.test(l)).map((l) => l.replace(/\t/g, ' = ').replace(/(salt|secret)\s*=\s*.*/i, '$1 = …')).slice(0, 30)};
            return o;
        });
    }

    // ── oneclick ─────────────────────────────────────────────────────────────
    async function oneclick() {
        if (isOPS) { fact('oneclick', 'a preprint server has no reviewers'); return; }
        const R = require('../../../../../../../shared/playwright/checks/issues/reviewer-link-dead-after-second-request/lib.js');
        const bag = {...app, contextPath: J};
        const sub = await app.api.createSubmission({tag: `${t}r`, context: J, submitter: un('au'), title: `K4 Review ${t}`, abstract: 'Abstract.', decisions: ['sendExternalReview'], ...(isOJS ? {} : {})});
        const b = await browser(app), since = new Date();
        await step('request', async () => {
            const m = await browser(app);
            await signOn(m, J, un('mg'));
            const modal = await R.openWorkflow(m.page, bag, sub.submissionId);
            return R.addReviewer(m.page, modal, 'Rita Reviewer');
        });
        let link = null;
        await step('mail', async () => { const ms = await R.mailsTo(app, em('rv'), since); link = ms.length && ms[0].link; return ms.map((m) => ({subject: m.subject, link: strip(m.link).replace(/(key|invitationKey|id)=[^&]+/g, '$1=…')})); });
        await b.close();
        await step('opened', async () => {
            const c = await browser(app);
            const r = await go(c, link, 'oneclick-opened');
            return {...r, url: r.url.replace(/(key)=[^&]+/g, '$1=…'), docs: r.docs.map((d) => d.replace(/(key)=[^&\s]+/g, '$1=…')), cookies: await cookies(c.context), profile: (await go(c, P('user/profile'))).url};
        });
        await step('noKey', async () => { const c = await browser(app); return go(c, P(`reviewer/submission/${sub.submissionId}`)); });
    }
});
