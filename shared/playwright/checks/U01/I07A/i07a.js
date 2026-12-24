// U01 claim check I07A (housekeeping 2026-12-07, incidentals rows on U01): the PHP log a sign-out
// and a lost-password request leave, with Rule 6 (Signing out), Rule 7 (Requesting a reset), the
// lost-password Fields rows, the "On a reset request" side effect and footnotes d and e.
//
// Parts (PART=, default signout):
//   signout  shared lock. A scratch context with one account per permission level (manager,
//            section editor, reviewer {OJS OMP}, author, reader) plus `admin`. Each signs in on the
//            context's Login page by username and presses "Logout" in the user menu (the reader
//            the public pages' user menu); the author again by email address; the manager in two
//            browsers (the other one's Dashboard read after), and from the public pages' menu; the
//            manager's "Login As" the author from Users & Roles (the user menu while
//            impersonating, the public menu, "Logout as"). Every press's PHP log lines are kept.
//   lostpw   EXCLUSIVE lock (changes the site's principal contact and puts it back):
//            L0 "Forgot your password?" with nobody@mail.test and with the author's address;
//            L1 Administration › Site Settings › Site Setup › Information: the English contact
//               name emptied (refused in the browser, the page left unsaved), the French one
//               emptied and saved, a request from the French lost-password page, the French name
//               typed back and saved (read after a reload);
//            L2 no contact name in any language (a state no screen reaches: the stored values set
//               to '' through sql(), put back the same way in `finally`, the restore read on the
//               Information form), a request from the English page.
//   altcha   shared lock. The lost-password page on the default server and on the validation
//            variant (+90, ALTCHA on): the widget, a submit with the author's address, the mail.
//
// Run (main, two runs each; one process per part):
//   PROBE_FEATURE=U01 PROBE_AGENT=ccI07A PROBE_RUN=r1 PART=signout \
//     bin/app-lock.sh shared ojs,omp,ops -- node bin/probe.js all shared/playwright/checks/U01/I07A/i07a.js
//   PROBE_FEATURE=U01 PROBE_AGENT=ccI07A PROBE_RUN=r1 PART=lostpw \
//     bin/app-lock.sh exclusive ojs,omp,ops -- node bin/probe.js all shared/playwright/checks/U01/I07A/i07a.js
//   PART=altcha: as PART=signout (shared lock).
//   (PROBE_RUN=r2 for the second run; stable-3_5_0: PKP_E2E_LINE=stable-3_5_0 in front, PROBE_RUN=s1.)
// Outputs: .reports/U01/ccI07A/ (facts-<part>-<run>-<app>.json via outFile(), snapshots by name).
// The one other file: cli-request.php beside this script, which i07a.js runs (cliRequest()) to
// replay a screen's request through the app's index.php in the PHP CLI with E_ALL reported: the
// fleets' `php -S` keep the CLI php.ini's E_ALL & ~E_DEPRECATED, so a handler's "Passing null"
// deprecation never reaches their log (the plugin sandbox's php.ini reports E_ALL).
const fs = require('fs');
const {spawnSync} = require('child_process');
const path = require('path');
const {forEachApp, launch, signIn, screen, shot, record, note, idle, loc, tag, serverLog, sql, outFile} = require('../../../probe');

const PART = process.env.PART || 'signout';
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

forEachApp(async (app) => {
    const isOPS = app.name === 'ops';
    const appName = {ojs: 'Open Journal Systems', omp: 'Open Monograph Press', ops: 'Open Preprint Systems'}[app.name];
    // OMP's function-style U01 page object; its locators are the markup the three apps share (OJS and OPS have class-style ones)
    const LS = require('../../../../../apps/omp/playwright/pages/LoginSessionsPages.js');
    const facts = {part: PART, app: app.name, line: app.line || 'main', started: new Date().toISOString()};
    const factFile = outFile(`facts-${PART}.json`);
    const save = () => fs.writeFileSync(factFile, JSON.stringify(facts, null, 2));

    const REPO = path.resolve(__dirname, '../../../../..');
    /**
     * Replay a request through the app's index.php in the PHP CLI, E_ALL reported (cli-request.php):
     * the PHP messages it raises, as a server's log line reads them.
     */
    function cliRequest({method = 'GET', path: p, query = '', post, cookies}) {
        const spec = {root: path.resolve(REPO, app.root), method, path: p, query, post, cookies, host: `127.0.0.1:${app.port}`};
        const r = spawnSync('php', [path.join(__dirname, 'cli-request.php'), JSON.stringify(spec)], {
            env: {...process.env, PKP_CONFIG_FILE: path.resolve(REPO, app.configFile), TEST_API_KEY: app.testApiKey},
            encoding: 'utf8', timeout: 120_000});
        const err = String(r.stderr || '').split('\n');
        return {request: `${method} /index.php${p}${query ? `?${query}` : ''}${post ? ` ${JSON.stringify(post)}` : ''}`, signedIn: !!(cookies && Object.keys(cookies).length),
            exit: r.status, ended: err.includes('[i07a-cli] end'),
            php: err.filter((l) => /^PHP /.test(l)).map((l) => l.replace(/\s+/g, ' ').trim())};
    }
    const cookiesOf = async (page) => Object.fromEntries((await page.context().cookies()).map((c) => [c.name, c.value]));

    /** Every log line since a mark; each PHP message paired with the request line after it. */
    function logSpan() {
        const L = serverLog(app, {match: /./});
        const from = L.mark();
        return () => {
            const lines = L.since(from);
            const php = [];
            lines.forEach((ln, i) => {
                if (!/PHP (Deprecated|Warning|Notice|Fatal|Parse)/.test(ln)) return;
                const req = lines.slice(i + 1).find((x) => /\[\d{3}\]: [A-Z]+ /.test(x));
                php.push({line: ln.replace(/\s+/g, ' ').trim(), request: req ? req.replace(/^.*?(\[\d{3}\]: )/, '$1') : null});
            });
            const requests = lines.filter((x) => /\[\d{3}\]: [A-Z]+ /.test(x) && /\/login\/|\/login(\?|$)|signOut|lostPassword|requestResetPassword|signInAsUser/.test(x))
                .map((x) => x.replace(/^\[[^\]]+\] [\d.:]+ /, ''));
            return {php, requests};
        };
    }

    /** screen() + PNG, bounded (a page whose session just ended can keep idle() waiting). */
    async function snap(page, name, ms = 20_000) {
        let s = null;
        try {
            s = await Promise.race([screen(page), sleep(ms).then(() => null)]);
        } catch (e) {
            s = {error: flat(String(e), 200)};
        }
        if (!s) s = {url: page.url(), unsettled: true, text: {main: flat(await page.locator('body').innerText().catch(() => null), 3000)}};
        record(name, s);
        await shot(page, name).catch(() => {});
        return s;
    }

    const usernameBox = (page) => page.locator('input#username');

    // ── seed ───────────────────────────────────────────────────────────────
    const t = tag('u01i07a');
    const U = (k, roles) => ({username: `${t}${k}`, roles, givenName: `I07A${k}`, familyName: 'Probe'});
    const users = [U('mg', ['manager']), U('se', ['sectionEditor']), U('au', ['author']), U('rd', ['reader'])];
    if (!isOPS) users.splice(2, 0, U('rv', ['externalReviewer']));
    const body = {tag: t, context: {name: `U01 I07A ${t}`, acronym: 'I07A', contactName: 'I07A Contact', contactEmail: `${t}contact@mail.test`,
        supportedLocales: ['en', 'fr_CA']}, users};
    const ctx = await app.api.createContext(body);
    facts.seed = {t, contextId: ctx.contextId, users: (ctx.users || []).map((u) => ({username: u.username, id: u.id}))};
    const un = (k) => `${t}${k}`;
    const email = (k) => `${t}${k}@mail.test`;
    save();

    // ════════════════════════════════════════════════════════════════════════
    // signout — Rule 6, footnote d, scenario 2; incidental: LoginHandler signOut's str_replace(null)
    // ════════════════════════════════════════════════════════════════════════
    async function readUserMenu(page, name) {
        const nav = LS.userNav(page);
        if (!(await nav.count())) return {absent: true};
        const btn = nav.locator('> button');
        await btn.click();
        await nav.locator('nav').waitFor({timeout: 8000}).catch(() => {});
        await sleep(300);
        const out = {
            button: flat(await btn.getAttribute('aria-label').catch(() => null), 120),
            text: flat(await nav.locator('nav').innerText().catch(() => null), 600),
            links: await nav.locator('nav a').evaluateAll((as) => as.map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href'), visible: a.getClientRects().length > 0}))).catch(() => []),
        };
        out.plainLogout = await nav.getByRole('link', {name: 'Logout', exact: true}).count();
        await snap(page, name);
        return out;
    }

    /** Press the user menu's "Logout" (menu open), wait to land; the request it sent and the log. */
    async function pressMenuLogout(page, name) {
        const span = logSpan();
        const nav = LS.userNav(page).locator('nav');
        const link = nav.getByRole('link', {name: 'Logout', exact: true});
        const out = {count: await link.count(), href: await link.first().getAttribute('href').catch(() => null)};
        const sent = page.waitForRequest(/\/login\/signOut/, {timeout: T}).catch(() => null);
        await link.first().click();
        const req = await sent;
        out.requested = req ? strip(req.url()) : null;
        await page.waitForURL((u) => !/signOut/.test(u.pathname), {timeout: T, waitUntil: 'commit'}).catch(() => {});
        await page.waitForLoadState('load').catch(() => {});
        await sleep(800);
        const s = await snap(page, name);
        out.landed = strip(s.url);
        out.title = s.title;
        out.usernameBox = await usernameBox(page).inputValue().catch(() => null);
        out.log = span();
        return out;
    }

    async function publicMenu(page, username, name, {press = true} = {}) {
        const menu = LS.publicUserMenu(page);
        const out = {count: await menu.count()};
        if (!out.count) return out;
        const byName = {name: new RegExp(`^\\s*${username}`)}; // a link on stable-3_5_0
        const toggle = menu.getByRole('button', byName).or(menu.getByRole('link', byName)).first();
        await toggle.waitFor({timeout: T}).catch(() => {});
        out.toggle = await toggle.getAttribute('data-toggle').catch(() => null);
        await page.waitForFunction((u) => {
            const b = [...document.querySelectorAll('#navigationUser [data-toggle="dropdown"]')].find((x) => x.textContent.trim().startsWith(u));
            return !!b;
        }, username, {timeout: T}).catch(() => {});
        await toggle.click();
        await sleep(400);
        out.links = await menu.locator('a').evaluateAll((as) => as.map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href'), visible: a.getClientRects().length > 0}))).catch(() => []);
        await snap(page, `${name}-open`);
        if (!press) return out;
        const span = logSpan();
        const sent = page.waitForRequest(/\/login\/signOut/, {timeout: T}).catch(() => null);
        await menu.getByRole('link', {name: 'Logout', exact: true}).click();
        const req = await sent;
        out.requested = req ? strip(req.url()) : null;
        await page.waitForURL(/\/login/, {timeout: T}).catch(() => {});
        await sleep(800);
        const s = await snap(page, name);
        out.landed = strip(s.url);
        out.usernameBox = await usernameBox(page).inputValue().catch(() => null);
        out.log = span();
        return out;
    }

    async function section(name, fn) {
        try {
            facts[name] = await fn();
        } catch (e) {
            facts[name] = {...(facts[name] || {}), error: flat(String(e && e.stack || e), 800)};
        }
        save();
    }

    if (PART === 'signout') {
        // One account per permission level, signed in by username, "Logout" from the user menu.
        const levels = ['admin', 'mg', 'se', ...(isOPS ? [] : ['rv']), 'au'];
        facts.levels = {};
        for (const k of levels) {
            const who = k === 'admin' ? 'admin' : un(k);
            await section(`lvl-${k}`, async () => {
                const {page, close} = await launch(app);
                try {
                    await signIn(page, who, {contextPath: t});
                    await page.waitForLoadState('load'); await idle(page);
                    const landed = await snap(page, `so-${k}-landed`);
                    const R = {who, landed: strip(landed.url)};
                    R.menu = await readUserMenu(page, `so-${k}-menu`);
                    if (R.menu.absent) return R;
                    if (k === 'mg') await loc(page, 'user menu: "Logout" (open)', LS.userNav(page).locator('nav').getByRole('link', {name: 'Logout', exact: true}));
                    R.logout = await pressMenuLogout(page, `so-${k}-out`);
                    if (k === 'mg') await loc(page, 'Login page after Logout: "Username or Email" box', usernameBox(page));
                    // control: the Dashboard's address now answers the Login page
                    await page.goto(`/index.php/${t}/en/dashboard`); await page.waitForLoadState('load');
                    R.dashboardAfter = strip(page.url());
                    // the same "Logout" request replayed in the CLI with E_ALL, in a fresh signed-in session of the account
                    await signIn(page, who, {contextPath: t}); await page.waitForLoadState('load');
                    R.cliSignedInAt = strip(page.url());
                    R.cli = cliRequest({path: new URL(R.logout.href).pathname.replace(/^\/index\.php/, ''), cookies: await cookiesOf(page)});
                    await page.goto(`/index.php/${t}/en/dashboard`); await page.waitForLoadState('load');
                    R.cliDashboardAfter = strip(page.url());
                    return R;
                } finally { await close(); }
            });
        }

        await section('cli-controls', async () => ({
            loginPage: cliRequest({path: `/${t}/en/login`}),
            signOutSignedOut: cliRequest({path: `/${t}/en/login/signOut`}),
            siteSignOutSignedOut: cliRequest({path: '/index/en/login/signOut'}),
        }));

        // The reader: lands on the public pages; the public user menu's "Logout"; and the initials menu of a back-office page.
        await section('lvl-rd', async () => {
            const {page, close} = await launch(app);
            try {
                await signIn(page, un('rd'), {contextPath: t});
                await page.waitForLoadState('load'); await idle(page);
                const landed = await snap(page, 'so-rd-landed');
                const R = {landed: strip(landed.url)};
                R.publicMenu = await publicMenu(page, un('rd'), 'so-rd-public');
                // sign in again; the Profile page's initials menu
                await signIn(page, un('rd'), {contextPath: t});
                await page.waitForLoadState('load');
                await page.goto(`/index.php/${t}/en/user/profile`); await page.waitForLoadState('load'); await idle(page);
                const prof = await snap(page, 'so-rd-profile');
                R.profile = strip(prof.url);
                R.profileMenu = await readUserMenu(page, 'so-rd-profile-menu');
                if (!R.profileMenu.absent && R.profileMenu.plainLogout) R.profileLogout = await pressMenuLogout(page, 'so-rd-profile-out');
                return R;
            } finally { await close(); }
        });

        // The author signed in by email address (the other end of "even when the sign-in had used the username").
        await section('au-email', async () => {
            const {page, close} = await launch(app);
            try {
                const {LoginPage} = require('../../../pages/LoginPage.js');
                await page.goto(`/index.php/${t}/en/login`);
                await new LoginPage(page).signIn(email('au'), `${un('au')}${un('au')}`);
                await page.waitForLoadState('load'); await idle(page);
                const R = {landed: strip(page.url())};
                R.menu = await readUserMenu(page, 'so-auemail-menu');
                R.logout = await pressMenuLogout(page, 'so-auemail-out');
                return R;
            } finally { await close(); }
        });

        // The manager in two browsers: A presses "Logout"; B's Dashboard read after; A's Dashboard control.
        await section('two-browsers', async () => {
            const A = await launch(app);
            const B = await launch(app);
            try {
                await signIn(A.page, un('mg'), {contextPath: t}); await A.page.waitForLoadState('load');
                await signIn(B.page, un('mg'), {contextPath: t}); await B.page.waitForLoadState('load'); await idle(B.page);
                const R = {bBefore: strip((await snap(B.page, 'so-2b-B-before')).url)};
                await A.page.goto(`/index.php/${t}/en/dashboard`); await A.page.waitForLoadState('load'); await idle(A.page);
                R.aMenu = await readUserMenu(A.page, 'so-2b-A-menu');
                R.aLogout = await pressMenuLogout(A.page, 'so-2b-A-out');
                await B.page.goto(`/index.php/${t}/en/dashboard`); await B.page.waitForLoadState('load');
                const b = await snap(B.page, 'so-2b-B-after');
                R.bAfter = {url: strip(b.url), userNav: await LS.userNav(B.page).count(), heading: flat(b.text && b.text.main, 120)};
                await A.page.goto(`/index.php/${t}/en/dashboard`); await A.page.waitForLoadState('load');
                const a = await snap(A.page, 'so-2b-A-after');
                R.aAfter = strip(a.url);
                return R;
            } finally { await A.close(); await B.close(); }
        });

        // The manager on the public pages: the public user menu's "Logout".
        await section('mg-public', async () => {
            const {page, close} = await launch(app);
            try {
                await signIn(page, un('mg'), {contextPath: t}); await page.waitForLoadState('load');
                await page.goto(`/index.php/${t}`); await page.waitForLoadState('load'); await idle(page);
                await snap(page, 'so-mgpub-home');
                return await publicMenu(page, un('mg'), 'so-mgpub-out');
            } finally { await close(); }
        });

        // Impersonating: the manager's "Login As" the author from Users & Roles; the menus; "Logout as".
        await section('impersonate', async () => {
            const {page, close} = await launch(app);
            try {
                await signIn(page, un('mg'), {contextPath: t}); await page.waitForLoadState('load');
                await page.goto(LS.usersScreenUrl(t)); await page.waitForLoadState('load'); await idle(page);
                await LS.searchUsers(page, un('au'));
                const row = LS.userRow(page, un('au'));
                await snap(page, 'so-imp-users');
                const span = logSpan();
                const R = {};
                R.loginAs = strip(await LS.loginAsFromUsersRow(page, row));
                await page.waitForLoadState('load'); await idle(page);
                R.landed = strip((await snap(page, 'so-imp-landed')).url);
                R.loginAsLog = span();
                R.menu = await readUserMenu(page, 'so-imp-menu');
                await loc(page, 'user menu while impersonating: "Logout as {username}"', LS.userNav(page).locator('nav').getByRole('link', {name: `Logout as ${un('au')}`}));
                await LS.userNav(page).locator('> button').click().catch(() => {});
                // the public pages while impersonating: what their user menu offers
                await page.goto(`/index.php/${t}`); await page.waitForLoadState('load'); await idle(page);
                R.publicMenu = await publicMenu(page, un('au'), 'so-imp-public', {press: false});
                // back to a back-office page; "Logout as {username}" from the user menu
                await page.goto(`/index.php/${t}/en/dashboard`); await page.waitForLoadState('load'); await idle(page);
                const span2 = logSpan();
                const nav = LS.userNav(page);
                await nav.locator('> button').click();
                await nav.locator('nav').waitFor({timeout: 8000}).catch(() => {});
                const sent = page.waitForRequest(/signOutAsUser/, {timeout: T}).catch(() => null);
                await nav.locator('nav').getByRole('link', {name: `Logout as ${un('au')}`}).first().click();
                const req = await sent;
                R.logoutAsRequested = req ? strip(req.url()) : null;
                await page.waitForURL(/\/dashboard\//, {waitUntil: 'commit', timeout: T}).catch(() => {});
                await page.waitForLoadState('load'); await idle(page);
                R.back = strip((await snap(page, 'so-imp-back')).url);
                R.logoutAsLog = span2();
                R.menuBack = await readUserMenu(page, 'so-imp-back-menu');
                return R;
            } finally { await close(); }
        });
    }

    // ════════════════════════════════════════════════════════════════════════
    // lostpw — Rule 7, Fields (lost-password page), side effect "On a reset request", footnote e;
    // incidental: SiteEmailVariable's htmlspecialchars(null) with no site contact name
    // ════════════════════════════════════════════════════════════════════════
    async function lostPasswordRequest(page, {locale = 'en', address, label}) {
        await page.goto(`/index.php/${t}/${locale}/login`); await page.waitForLoadState('load'); await idle(page);
        const forgot = page.locator('form#login a[href*="lostPassword"]');
        const R = {forgotLinkText: flat(await forgot.first().innerText().catch(() => null), 80)};
        await forgot.first().click();
        await page.waitForURL(/lostPassword/, {timeout: T}); await idle(page);
        const lp = await snap(page, `${label}-page`);
        R.page = {url: strip(lp.url), title: lp.title};
        const box = page.locator('form input[name="email"]');
        R.box = {type: await box.getAttribute('type').catch(() => null), required: await box.getAttribute('required').catch(() => null),
            label: flat(await page.locator('label[for="email"]').innerText().catch(() => null), 120)};
        if (locale === 'en') await loc(page, 'lost-password page: "Registered user\'s email"', LS.lostPasswordEmail(page));
        await box.fill(address);
        const span = logSpan();
        const since = new Date(Date.now() - 1000);
        const submit = page.locator('form button[type="submit"]').first();
        R.submitText = flat(await submit.innerText().catch(() => null), 80);
        await Promise.all([page.waitForNavigation({timeout: T}).catch(() => {}), submit.click()]);
        await page.waitForLoadState('load'); await idle(page);
        const s = await snap(page, `${label}-sent`);
        R.sent = {url: strip(s.url), title: s.title, main: flat(s.text && s.text.main, 500),
            backLinks: await page.locator('main a, .page a').evaluateAll((as) => as.map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), href: a.getAttribute('href')})).filter((a) => a.text)).catch(() => [])};
        R.log = span();
        R.since = since.toISOString();
        return R;
    }

    async function mailTo(address, since, {timeoutMs = 15_000} = {}) {
        try {
            const m = await app.mail.find({to: address, since, timeoutMs});
            const full = await app.mail.fullMessage(m.ID).catch(() => null);
            return {subject: m.Subject, from: m.From, to: m.To, created: m.Created,
                text: flat(full && (full.Text || ''), 700), resetLinks: ((full && full.HTML) || '').match(/login\/resetPassword\/[^"'\s<)]+/g) || []};
        } catch (e) {
            return {none: true, error: flat(String(e), 200)};
        }
    }

    async function infoForm(page, name, {french = true} = {}) {
        const {SiteSettingsPage} = require('../../../pages/SiteSettingsPages.js');
        const sp = new SiteSettingsPage(page);
        await sp.goto();
        const form = await sp.information();
        const out = {en: await form.contactName('en').inputValue().catch(() => null)};
        out.languageButtons = await form.form.locator('.pkpFormLocales button').allInnerTexts().catch(() => []);
        if (french) {
            const fb = form.languageButton('French');
            if (await fb.count()) await fb.first().click();
            await form.contactName('fr_CA').waitFor({timeout: 10_000}).catch(() => {});
            out.fr = await form.contactName('fr_CA').inputValue().catch(() => null);
        }
        const s = await snap(page, name);
        out.url = strip(s.url);
        return {sp, form, out};
    }

    const dbContact = () => sql(app, "select locale || '=' || coalesce(setting_value,'<null>') from site_settings where setting_name='contactName' order by locale").split('\n').filter(Boolean);

    if (PART === 'lostpw') {
        // the author's first sign-in (a seeded account's rehash) is not needed: a reset request signs nobody in
        facts.dbBefore = dbContact();
        save();

        // L0 — the install's own contact name
        await section('L0', async () => {
            const {page, close} = await launch(app);
            try {
                const R = {};
                R.nobody = await lostPasswordRequest(page, {address: 'nobody@mail.test', label: 'lp-L0-nobody'});
                // "Login" back, then "Forgot your password?" again with the account's address
                const back = page.getByRole('link', {name: 'Login', exact: true});
                R.loginLinkCount = await back.count();
                R.account = await lostPasswordRequest(page, {address: email('au'), label: 'lp-L0-account'});
                R.mail = await mailTo(email('au'), new Date(R.account.since));
                R.nobodyMail = await app.mail.count({to: 'nobody@mail.test', since: new Date(R.nobody.since)}).catch((e) => String(e));
                const since = new Date(Date.now() - 1000);
                R.cli = cliRequest({method: 'POST', path: `/${t}/en/login/requestResetPassword`, post: {email: email('au')}});
                R.cliMail = await mailTo(email('au'), since);
                return R;
            } finally { await close(); }
        });

        // L1 — the contact name emptied through the screen
        const A = await launch(app);
        let frRestored = false;
        try {
            await signIn(A.page, 'admin'); await A.page.waitForLoadState('load');
            const dialogs = [];
            A.page.on('dialog', (d) => { dialogs.push({type: d.type(), message: d.message()}); d.accept().catch(() => {}); });
            await section('L1-form', async () => {
                const {form, out} = await infoForm(A.page, 'lp-L1-info');
                const R = {before: out};
                // English emptied: the browser refuses; nothing sent
                const sent = [];
                const onReq = (r) => { if (/\/index\/api\/v1\/site(\?|$)/.test(r.url()) && r.method() !== 'GET') sent.push(r.method()); };
                A.page.on('request', onReq);
                const fb = form.languageButton('English');
                if (await fb.count()) await fb.first().click().catch(() => {});
                await form.contactName('en').fill('');
                await form.saveButton.click();
                await sleep(1500);
                A.page.off('request', onReq);
                R.enEmptySave = {sent, validity: await form.contactName('en').evaluate((el) => el.validationMessage).catch(() => null),
                    fieldError: flat(await form.fieldError('siteInfo-contactName-control').allInnerTexts().catch(() => null), 200),
                    saved: await form.savedStatus.count()};
                await snap(A.page, 'lp-L1-en-refused');
                // leave the page with the change unsaved
                await A.page.goto('/index.php/index/en/admin'); await A.page.waitForLoadState('load');
                await sleep(500);
                R.leaveDialogs = dialogs.splice(0);
                R.leftTo = strip(A.page.url());
                const again = await infoForm(A.page, 'lp-L1-info-after-leave');
                R.afterLeave = again.out;
                // French emptied and saved
                const f2 = again.form;
                await f2.contactName('fr_CA').fill('');
                const resp = await Promise.all([A.page.waitForResponse((r) => /\/index\/api\/v1\/site(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null), f2.saveButton.click()]).then(([r]) => r);
                R.frSave = {status: resp ? resp.status() : null};
                await A.page.locator('.pkpFormPage__status', {hasText: 'Saved'}).first().waitFor({timeout: 10_000}).catch(() => {});
                const s1 = await snap(A.page, 'lp-L1-fr-saved');
                R.frSave.notices = s1.notices;
                R.frSave.savedStatus = await f2.savedStatus.count();
                R.frSave.frNow = await f2.contactName('fr_CA').inputValue().catch(() => null);
                const re = await infoForm(A.page, 'lp-L1-fr-reloaded');
                R.frReloaded = re.out;
                R.db = dbContact();
                return R;
            });
            // the request from the French lost-password page (and the English one), contact name empty in French
            await section('L1-request', async () => {
                const {page, close} = await launch(app);
                try {
                    const R = {};
                    R.fr = await lostPasswordRequest(page, {locale: 'fr_CA', address: email('au'), label: 'lp-L1-fr'});
                    R.frMail = await mailTo(email('au'), new Date(R.fr.since));
                    R.en = await lostPasswordRequest(page, {locale: 'en', address: email('au'), label: 'lp-L1-en'});
                    R.enMail = await mailTo(email('au'), new Date(R.en.since));
                    for (const loc of ['fr_CA', 'en']) {
                        const since = new Date(Date.now() - 1000);
                        R[`cli-${loc}`] = cliRequest({method: 'POST', path: `/${t}/${loc}/login/requestResetPassword`, post: {email: email('au')}});
                        R[`cliMail-${loc}`] = await mailTo(email('au'), since);
                    }
                    return R;
                } finally { await close(); }
            });
            // the French name typed back through the screen
            await section('L1-restore', async () => {
                const {form, out} = await infoForm(A.page, 'lp-L1-restore-before');
                await form.contactName('fr_CA').fill(appName);
                const resp = await Promise.all([A.page.waitForResponse((r) => /\/index\/api\/v1\/site(\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null), form.saveButton.click()]).then(([r]) => r);
                const re = await infoForm(A.page, 'lp-L1-restored');
                frRestored = re.out.fr === appName;
                return {before: out, status: resp ? resp.status() : null, after: re.out, db: dbContact(), restored: frRestored};
            });
        } finally {
            await A.close();
        }
        if (!frRestored) {
            // the screen did not put it back: put the install's value back directly, and say so
            sql(app, `update site_settings set setting_value='${appName}' where setting_name='contactName' and locale='fr_CA'`);
            facts.L1fallbackRestore = dbContact();
            save();
        }

        // L2 — no contact name in any language (seeded through sql(); no screen saves an empty English name)
        const before = sql(app, "select locale || '|' || setting_value from site_settings where setting_name='contactName'").split('\n').filter(Boolean).map((l) => l.split('|'));
        facts.L2before = before;
        try {
            sql(app, "update site_settings set setting_value='' where setting_name='contactName'");
            facts.L2emptied = dbContact();
            save();
            await section('L2', async () => {
                const R = {};
                const B = await launch(app);
                try {
                    await signIn(B.page, 'admin'); await B.page.waitForLoadState('load');
                    R.form = (await infoForm(B.page, 'lp-L2-info-empty')).out;
                } finally { await B.close(); }
                const {page, close} = await launch(app);
                try {
                    R.en = await lostPasswordRequest(page, {locale: 'en', address: email('au'), label: 'lp-L2-en'});
                    R.enMail = await mailTo(email('au'), new Date(R.en.since));
                    R.fr = await lostPasswordRequest(page, {locale: 'fr_CA', address: email('au'), label: 'lp-L2-fr'});
                    R.frMail = await mailTo(email('au'), new Date(R.fr.since));
                } finally { await close(); }
                for (const loc of ['en', 'fr_CA']) {
                    const since = new Date(Date.now() - 1000);
                    R[`cli-${loc}`] = cliRequest({method: 'POST', path: `/${t}/${loc}/login/requestResetPassword`, post: {email: email('au')}});
                    R[`cliMail-${loc}`] = await mailTo(email('au'), since);
                }
                // control in the same state: the lost-password page itself
                R.cliLostPasswordPage = cliRequest({path: `/${t}/en/login/lostPassword`});
                return R;
            });
        } finally {
            for (const [locale, value] of before) {
                sql(app, `update site_settings set setting_value='${String(value).replace(/'/g, "''")}' where setting_name='contactName' and locale='${locale}'`);
            }
            facts.L2restoredDb = dbContact();
            save();
        }
        await section('L2-restore-read', async () => {
            const B = await launch(app);
            try {
                await signIn(B.page, 'admin'); await B.page.waitForLoadState('load');
                const r = (await infoForm(B.page, 'lp-L2-restored')).out;
                return {...r, ok: r.en === appName && r.fr === appName};
            } finally { await B.close(); }
        });
    }

    // ════════════════════════════════════════════════════════════════════════
    // altcha — Fields "Spam check | when configured": the lost-password page on the default server
    // and on the validation variant (+90, ALTCHA on), each submitted with the author's address
    // ════════════════════════════════════════════════════════════════════════
    if (PART === 'altcha') {
        for (const [label, origin] of [['default', ''], ['validation', app.variant('validation')]]) {
            await section(`altcha-${label}`, async () => {
                const {page, close} = await launch(app);
                try {
                    await page.goto(`${origin}/index.php/${t}/en/login`); await page.waitForLoadState('load'); await idle(page);
                    const R = {loginWidgets: await page.locator('altcha-widget').count()};
                    await page.locator('form#login a[href*="lostPassword"]').first().click();
                    await page.waitForURL(/lostPassword/, {timeout: T}); await idle(page);
                    const s = await snap(page, `al-${label}-page`);
                    R.page = {url: strip(s.url), title: s.title};
                    R.widgets = await page.locator('altcha-widget').count();
                    R.widgetVisible = await page.locator('altcha-widget').first().isVisible().catch(() => false);
                    R.wrapperText = flat(await page.locator('fieldset.altcha_wrapper').first().innerText().catch(() => null), 200);
                    await page.locator('form input[name="email"]').fill(email('au'));
                    const since = new Date(Date.now() - 1000);
                    const posted = page.waitForRequest((r) => /requestResetPassword/.test(r.url()) && r.method() === 'POST', {timeout: T}).catch(() => null);
                    await Promise.all([page.waitForNavigation({timeout: 60_000}).catch(() => {}), page.locator('form button[type="submit"]').first().click()]);
                    const req = await posted;
                    R.postedAltcha = req ? /altcha/.test(req.postData() || '') : null;
                    await page.waitForLoadState('load'); await idle(page);
                    const s2 = await snap(page, `al-${label}-sent`);
                    R.sent = {url: strip(s2.url), title: s2.title, main: flat(s2.text && s2.text.main, 400)};
                    R.mail = await mailTo(email('au'), since);
                    return R;
                } finally { await close(); }
            });
        }
    }

    facts.ended = new Date().toISOString();
    save();
    if (process.env.PROBE_RUN === 'r1' && app.name === 'ojs' && PART === 'signout') note(`[all] Sign-out / lost-password PHP log: kept script shared/playwright/checks/U01/I07A/i07a.js; PHP log lines read with serverLog(app, {match: /./}) and each "PHP Deprecated" paired with the next request line (php -S is single-threaded, the message precedes its request's line).`);
});
