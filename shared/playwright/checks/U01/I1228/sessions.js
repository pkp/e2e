// U01 I1228: the parts that need an installation of their own (relayServer() of lib.js): how a sign-in lasts and ends,
// forced https, the spam check, the Language block. Loaded by i1228.js, whose header lists the parts; runs nothing itself.
const {chromium} = require('@playwright/test');
const path = require('path');
const {tag, outFile} = require('../../../probe');
const {T, DAY, sleep, flat, strip, pw, relayServer, toolkit, fs} = require('./lib.js');

/** PKP's own values, as config.TEMPLATE.inc.php ships them; the fleet's file differs in session_lifetime. */
const SHIPPED = [['general', 'session_lifetime', '7'], ['security', 'remember_me_lifetime', '30'], ['security', 'session_expire_on_close', 'Off'], ['security', 'session_check_ip', 'On']];
const DASH = {mg: 'dashboard/editorial', ed: 'dashboard/editorial', pe: 'dashboard/editorial', se: 'dashboard/editorial', as: 'dashboard/editorial', au: 'dashboard/mySubmissions', rv: 'dashboard/reviewAssignments', rd: null};
const PARTS = ['idle', 'clock', 'search', 'close', 'address', 'ssl', 'spam', 'language'];

async function run(app, PART) {
    const isOJS = app.name === 'ojs', isOPS = app.name === 'ops';
    const t = tag('u01i1228s'), un = (k) => (k === 'admin' ? 'admin' : `${t}${k}`), em = (k) => `${t}${k}@mail.test`;
    const U = (k, roles, g, f, more = {}) => ({username: un(k), roles, givenName: g, familyName: f, ...more});
    const people = [U('mg', ['manager'], 'Mona', 'Manager'), U('se', ['sectionEditor'], 'Sid', 'Sectioned'), U('as', [isOPS ? 'editorialBoardMember' : 'copyeditor'], 'Asa', 'Assistant'),
        U('au', ['author'], 'Ava', 'Authored'), U('rd', ['reader'], 'Rae', 'Readonly'),
        ...(isOPS ? [] : [U('ed', ['editor'], 'Edie', 'Editor'), U('pe', ['productionEditor'], 'Pia', 'Production'), U('rv', ['externalReviewer'], 'Rita', 'Reviewer')])];
    if (PART === 'idle') people.push(...['xo', 'xp', 'xq', 'xd', 'xe', 'tg'].map((k) => U(k, ['author'], `Xan${k}`, 'Target')));
    if (PART === 'search') people.push(U('xm', ['manager'], 'Max', 'Manager'));
    if (PART === 'language') people.push(U('dz', ['author'], 'Dora', 'Zed', {disabled: true}));
    const sec = isOJS ? {sections: [{abbrev: 'ART', title: 'Articles'}], issues: [{volume: 1, number: 1, year: 2026, published: true}]} : isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints'}]} : {};
    await app.api.createContext({tag: t, context: {name: `U01 I1228 ${t}`, acronym: 'I28', contactName: 'I1228 Contact', contactEmail: `${t}@mail.test`,
        ...(['language', 'spam'].includes(PART) ? {supportedLocales: ['en', 'fr_CA']} : {})}, ...sec, ...(PART === 'language' ? {sidebar: ['languagetoggleblockplugin']} : {}), users: people});
    const J = t, P = (p) => `/index.php/${J}/en/${p}`, HOME = `/index.php/${J}/en/index`;
    const pages = (f) => require(path.join(__dirname, '../../../pages', f));
    const {UsersListPage, DisableUserWindow} = pages('UsersManagementPages.js');
    let submission = null;
    if (['ssl', 'search', 'address'].includes(PART)) submission = (await app.api.createSubmission({tag: `${t}s`, context: J, submitter: un('au'), title: `Slanted ${t}`, abstract: '<p>Plain words</p>', published: PART === 'ssl',
        ...(isOJS && PART === 'ssl' ? {issue: {volume: 1, number: 1, year: 2026}} : {})})).submissionId;

    const K = toolkit(app, PART);
    const {step, fact, browser, go, press, signOn, look, settle, cookies} = K;
    fact('seed', {t, submission, at: new Date().toISOString()});
    const own = await relayServer(app, PART);
    const A = own.app;
    try { await {idle, clock, search, close, address, ssl, spam, language}[PART](); } finally {
        fact('crashes.all', K.crashes); fact('server.log', own.log().filter((l) => !/Development Server|\[php\]/.test(l)).slice(-60)); await own.close();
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
        const {WebsitePluginsPage} = pages('PluginsPages.js');
        return {
            users: {who: 'mg', url: 'management/settings/access', open: (b, p) => users(b, p), find: async (p, x) => { const s = p.getByRole('searchbox', {name: /Enter a user's name/}); await s.fill(x, {timeout: 8000}); await s.press('Enter'); }, rows: 'main table tbody tr', term: 'Authored'},
            plugins: {who: 'mg', url: 'management/settings/website', open: async (b, p) => { const w = new WebsitePluginsPage(p, J); await w.goto(); await settle(p); }, find: async (p, x) => { const w = new WebsitePluginsPage(p, J); if (!(await w.list.filterForm.isVisible())) await w.list.searchLink.click({timeout: 8000}); await w.list.nameBox.fill(x, {timeout: 8000}); await w.list.filterButton.click({timeout: 8000}); }, rows: '[id^="component-grid-settings-plugins-settingsplugingrid"] tr.gridRow:visible', term: 'DOI'},
            ...Object.fromEntries(['mg', 'se', 'as', 'au', ...(isOPS ? [] : ['rv'])].map((k) => [`dash-${k}`, {who: k, url: DASH[k], open: async (b, p) => { await p.goto(A.url(P(DASH[k]))); await settle(p); await p.getByRole('searchbox', {name: /^Search submissions/}).first().waitFor({timeout: T}); await sleep(6000); },
                find: async (p, x) => { const s = p.getByRole('searchbox', {name: /^Search submissions/}).first(); await s.fill(x, {timeout: 8000}); await s.press('Enter'); }, rows: 'main table tbody tr', term: 'Slanted'}])),
            'dashin-mg': {who: 'mg', url: DASH.mg, open: async (b, p) => { await p.goto(A.url(P(DASH.mg))); await settle(p); await p.getByRole('searchbox', {name: /^Search submissions, ID/}).first().waitFor({timeout: T}); await sleep(6000); },
                find: async (p, x) => { const s = p.getByRole('searchbox', {name: /^Search submissions, ID/}).first(); await s.fill(x, {timeout: 8000}); await s.press('Enter'); }, rows: 'main table tbody tr', term: 'Slanted'},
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
            for (const [box, v] of [[p.currentPassword(), pw(un('xp'))], [p.newPassword(), 'I28-changed-pw'], [p.repeatPassword(), 'I28-changed-pw']]) { await box.evaluate((e) => e.removeAttribute('maxlength')); await box.fill(v); }
            await p.save(); await settle(b.page);
            o.saved = await look(b.page, 'end-password-saved');
            o.cookiesAfter = await cookies(b.context);
            o.thisBrowser = await back(b, 'xp', 'end-password-this');
            o.otherBrowser = await back(c, 'xp', 'end-password-other');
            o.signInAgain = (await signOn(u, J, un('xp'), {password: 'I28-changed-pw'})).url;
            return o;
        });
        await step('end.passwordOtherAtOnce', async () => {
            const b = await browser(A), c = await browser(A), o = {};
            await signOn(b, J, un('xq')); await signOn(c, J, un('xq'));
            const p = new ProfilePage(b.page, J);
            await p.goto('password'); await settle(b.page);
            for (const [box, v] of [[p.currentPassword(), pw(un('xq'))], [p.newPassword(), 'I28-changed-pw'], [p.repeatPassword(), 'I28-changed-pw']]) { await box.evaluate((e) => e.removeAttribute('maxlength')); await box.fill(v); }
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
        const {WebsitePluginsPage} = pages('PluginsPages.js');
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
            const {ProfilePage} = pages('ProfilePage.js'), a = await browser(A), here = new ProfilePage(a.page, J), next = `I28-pw-${Math.random().toString(36).slice(2, 8)}`;
            await signOn(a, J, un('xm'), {password: word});
            await here.goto('password'); await settle(a.page);
            for (const [box, v] of [[here.currentPassword(), word], [here.newPassword(), next], [here.repeatPassword(), next]]) { await box.evaluate((e) => e.removeAttribute('maxlength')); await box.fill(v); }
            await here.save(); word = next; return 'changed';
        }};
        for (const [kind, S] of Object.entries(kinds)) for (const [end, E] of Object.entries(ends)) {
            if (kind.startsWith('dash-') && S.who !== 'mg' && !['idle', 'alive'].includes(end)) continue;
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
            for (const [box, v] of [[here.currentPassword(), word], [here.newPassword(), 'I28-changed-pw'], [here.repeatPassword(), 'I28-changed-pw']]) { await box.evaluate((e) => e.removeAttribute('maxlength')); await box.fill(v); }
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
            const dir = outFile(`close-${name}.profile`);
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
            for (const ticked of [false, true]) for (const next of check === 'Off' ? ['page', 'search'] : ['page', 'search', 'dashsearch', 'dashinsearch', 'pluginsearch', 'reload', 'link']) await step(`${check}.${ticked ? 'ticked' : 'unticked'}.${next}`, async () => {
                own.from('127.0.0.1');
                const b = await browser(A), o = {}, n = `${check}-${ticked ? 't' : 'u'}-${next}`;
                await signOn(b, J, un('mg'), {remember: ticked});
                const kind = {dashsearch: 'dash-mg', dashinsearch: 'dashin-mg', pluginsearch: 'plugins'}[next] || 'users', L = lists()[kind];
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

    // ── spam ─────────────────────────────────────────────────────────────────
    async function spam() {
        await own.start([...SHIPPED, ['captcha', 'altcha', 'on'], ['captcha', 'altcha_hmackey', "'i1228-key'"], ['captcha', 'altcha_on_login', 'on'], ['captcha', 'altcha_on_lost_password', 'on']]);
        const noScript = async () => {
            const b = await browser(A), c = await b.context.browser().newContext({javaScriptEnabled: false, baseURL: own.origin, viewport: {width: 1280, height: 900}});
            const n = K.watch(c, await c.newPage(), A); n.close = b.close;
            return n;
        };
        const read = async (b, name) => { // no kit screen() without scripts: the page's own text
            const o = {url: strip(b.page.url()), title: await b.page.title(), h1: flat(await b.page.locator('h1').first().innerText().catch(() => null)), error: (await b.page.locator('.pkp_form_error').allInnerTexts()).map((x) => flat(x)),
                main: flat(await b.page.locator('.pkp_structure_main, main').first().innerText().catch(() => null), 900), widget: await b.page.locator('altcha-widget').count(), widgetShows: await b.page.locator('altcha-widget').first().isVisible().catch(() => false)};
            const {record} = require('../../../probe');
            record(`spam-${name}`, o); await b.page.screenshot({path: outFile(`spam-${name}.png`), fullPage: true}).catch(() => {});
            return o;
        };
        for (const [who, make] of [['noScript', noScript], ['script', () => browser(A)]]) for (const [where, base] of [['journal', `/index.php/${J}/en`], ['french', `/index.php/${J}/fr_CA`], ['site', '/index.php/index/en']]) {
            await step(`lost.${who}.${where}`, async () => {
                const b = await make(), o = {}, n = `lost-${who}-${where}`, form = b.page.locator('form#lostPasswordForm');
                await b.page.goto(A.url(`${base}/login/lostPassword`)); if (who === 'script') await settle(b.page);
                o.page = await read(b, `${n}-page`);
                await form.locator('input[name="email"]').fill(em('au'));
                const since = new Date(); await sleep(1100);
                await Promise.all([b.page.waitForEvent('domcontentloaded', {timeout: T}).catch(() => {}), form.locator('button[type="submit"]').click()]);
                await sleep(1500);
                o.answer = await read(b, `${n}-answer`);
                o.kept = await form.locator('input[name="email"]').inputValue({timeout: 1000}).catch(() => null);
                o.mails = await app.mail.count({to: em('au'), since});
                return o;
            });
        }
        for (const [who, make] of [['noScript', noScript], ['script', () => browser(A)]]) await step(`login.${who}`, async () => {
            const b = await make(), o = {};
            await b.page.goto(A.url(P('login'))); if (who === 'script') await settle(b.page);
            o.page = await read(b, `login-${who}-page`);
            await b.page.locator('input#username').fill(un('rd')); await b.page.locator('input#password').fill(pw(un('rd')).slice(0, 32));
            await Promise.all([b.page.waitForEvent('domcontentloaded', {timeout: T}).catch(() => {}), b.page.locator('form#login button[type="submit"]').click()]);
            await sleep(1500);
            o.answer = await read(b, `login-${who}-answer`);
            return o;
        });
    }

    // ── language ─────────────────────────────────────────────────────────────
    async function language() {
        await own.start(SHIPPED);
        const held = P('management/settings/website');
        const read = async (b, r) => ({...r, error: flat(await b.page.locator('form#login .pkp_form_error').innerText({timeout: 500}).catch(() => null)), source: await b.page.locator('form#login input[name="source"]').inputValue({timeout: 500}).catch(() => null)});
        /** The Language block's own link pressed. */
        const choose = async (b, name, re = /fran/i) => { const d0 = b.docs.length; const r = await press(b, b.page.locator('.block_language a').filter({hasText: re}).first(), name); return {...(await read(b, r)), docs: b.docs.slice(d0)}; };
        const sign = async (b, k, password, name) => read(b, await signOn(b, J, un(k), {opened: true, password, name}));
        for (const [what, k, bad] of [['wrongPassword', 'mg', 'not-the-password'], ['disabled', 'dz', undefined]]) for (const [from, addr] of [['held', held], ['opened', P('login')]]) await step(`${what}.${from}`, async () => {
            const b = await browser(A), o = {}, n = `${what}-${from}`;
            o.typed = await read(b, await go(b, addr, `${n}-typed`));
            o.refused = await sign(b, k, bad, `${n}-refused`);
            o.french = await choose(b, `${n}-french`);
            o.english = await choose(b, `${n}-english`, /english/i);
            o.signedIn = await sign(b, 'mg', undefined, `${n}-signin`);
            return o;
        });
        await step('refusedThenRight', async () => { // the control: refused, then the right password with no language chosen
            const b = await browser(A); await go(b, held);
            return {refused: await sign(b, 'mg', 'not-the-password', 'control-refused'), right: await sign(b, 'mg', undefined, 'control-right')};
        });
        await step('noRefusal', async () => { // the control: the language chosen with nothing refused
            const b = await browser(A), o = {typed: await read(b, await go(b, held))};
            o.french = await choose(b, 'norefusal-french');
            o.signedIn = await sign(b, 'mg', undefined, 'norefusal-signin');
            return o;
        });
        for (const [k, f] of [['au', 'user/profile'], ['rd', 'user/profile']]) await step(`level.${k}`, async () => {
            const b = await browser(A), o = {};
            await go(b, P(f)); o.refused = await sign(b, k, 'not-the-password'); o.french = await choose(b, `level-${k}-french`); o.signedIn = await sign(b, k, undefined, `level-${k}-signin`);
            return o;
        });
    }
}

module.exports = {PARTS, run};
