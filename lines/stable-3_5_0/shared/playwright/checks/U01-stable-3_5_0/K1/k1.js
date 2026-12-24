// U01 on stable-3_5_0, claim check K1 (build-out 2026-12-24): the Login page, refusals, landing, the held address,
// signing out, access denied. Spec: lines/stable-3_5_0/docs/specs/U01-login-and-sessions.md — Purpose, Actors rows
// "Sign in / sign out" and "See the access-denied page", the Login page's Fields, Rules 1-4a, 6, 17, "On every
// sign-in", the spam-check and registration settings, register A1, A2 (the box), A9, A18, retired A7 and A12, td3, td6.
//
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U01-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=s1 [PART=form,refuse,…] \
//     bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//     lines/stable-3_5_0/shared/playwright/checks/U01-stable-3_5_0/K1/k1.js
//   STEPS=<regex> runs only the steps of the named parts whose fact name matches (STEPS='held\\.language').
//   (PROBE_RUN=s2 for the second run. Each run seeds its own scratch contexts, kept in k1-state; RESEED=1 seeds again.)
// Sign-out from the editorial header per level, and the PHP log (Rule 6, A18), is main's kept script, run beside this one with the same PROBE_FEATURE, PROBE_AGENT, PROBE_RUN
// and PKP_E2E_LINE: PART=signout … shared/playwright/checks/U01/I07A/i07a.js (needs cli-request.php beside it).
// Leads read first: shared/playwright/checks/U01/{I29,SW,I28}.
//
// Parts (default: all):
//   form      the Login page of the scratch context, of publicknowledge and of the site: labels, boxes, links, titles;
//             the site home's "Login" link pressed; "Forgot your password?" and "Register" pressed.
//   refuse    td3 at both Login pages: a wrong password (box unticked first), an unknown username, spaces, eight wrong
//             passwords then the right one; disabled without a reason, disabled on screen with a reason holding
//             & < > ' ", each then an active account; a disabled account's wrong password; the refusal's address reopened.
//   landing   one account per level at the scratch Login; two Reader-level roles; {OJS} Subscription Manager; the site
//             Login; each then opens login, login/lostPassword and an emailed reset link while signed in (Rule 1).
//   held      signed out: a settings address and the bare Dashboard addresses, each then a sign-in; a wrong password in
//             between; an address with "@" and one with "#"; the language block pressed on the Login page, before and after a refusal; "Register"
//             pressed from it; signed in, the bare Dashboard address per level (Rule 4, A7).
//   restrict  a context closed to signed-out visitors; {OJS OMP} open-access content behind the sign-in: is there a
//             sentence above the form (Rule 4a)?
//   regoff    the manager closes registration on "Site Access Options"; Login, lost-password and register pages after.
//   denied    td6: one account per level at a settings address and at Administration; the same signed out.
//   signout   Rule 6 from the public header: its menu under the username for the Reader, the manager and (site home) the
//             admin; "Logout" pressed there, the Login page after, a second browser of the same account after; the
//             manager's "Login As" the author: both menus while impersonating, and "Logout as" pressed in the public one.
//   long      A1: a password over 32 characters at Register, in an accepted invitation, at Login, in the reset form,
//             in the forced form; the box limit on every password box met.
//   lastlogin A9: Users & Roles' columns, a row's "Edit" page, the stored date, Administration's links; the Roles list.
//   altcha    the +90 server: Login with JavaScript and without.
//   recaptcha a server of its own on base port + 95, a copy of the fleet's config with reCAPTCHA on (Google's public
//             test keys, needs the network), stopped at the end.
// publicknowledge and the roster are read only. No assertions: the script records, the reader judges (k1-facts).
const fs = require('fs');
const path = require('path');
const http = require('http');
const {spawn} = require('child_process');
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, outFile, sql} = require('../../../probe');

const T = 30_000;
const RUN = process.env.PROBE_RUN || 'r0';
const PARTS = (process.env.PART || 'form,refuse,landing,held,restrict,regoff,denied,signout,long,lastlogin,altcha,recaptcha').split(',');
const T0 = Date.now();
const log = (...a) => console.log(`[k1 ${RUN} +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => (u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '');
const REPO = path.resolve(__dirname, '../../../../../../..');
const pw = (u) => (u === 'admin' ? 'admin' : `${u}${u}`);

forEachApp(async (app) => {
    const isOJS = app.name === 'ojs', isOMP = app.name === 'omp', isOPS = app.name === 'ops';
    const statePath = outFile('k1-state.json');
    const S = fs.existsSync(statePath) && process.env.RESEED !== '1' ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
    const save = () => fs.writeFileSync(statePath, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('k1-facts', {[k]: v}, {merge: true}); log(`[${app.name} ${k}]`, JSON.stringify(v).slice(0, 700)); };
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    await app.api.bootstrapProbe(app.contextPath);

    let CUR = 'init';
    const CRASH = [], DIALOGS = [], OPEN = [];
    function watch(b) {
        b.docs = [];
        b.page.on('response', (r) => {
            if (r.status() >= 500) CRASH.push({phase: CUR, what: `server ${r.status()} ${r.request().method()} ${strip(r.url()).slice(0, 200)}`});
            if (r.request().resourceType() === 'document') b.docs.push(`${r.request().method()} ${r.status()} ${strip(r.url()).slice(0, 220)}`);
        });
        b.page.on('pageerror', (e) => CRASH.push({phase: CUR, what: `script ${String(e.message || e).slice(0, 200)}`}));
        b.page.on('dialog', (d) => { DIALOGS.push({phase: CUR, type: d.type(), message: d.message().slice(0, 300)}); d.accept().catch(() => {}); });
        OPEN.push(b);
        return b;
    }
    const browser = async (opts) => watch(await launch(app, opts));
    async function snap(page, name, extra = {}) {
        let s;
        try { s = await Promise.race([screen(page), sleep(25_000).then(() => null)]); } catch (e) { s = {url: page.url(), error: String(e.message).slice(0, 200)}; }
        if (!s) s = {url: page.url(), unsettled: true, text: {main: flat(await page.locator('body').innerText().catch(() => null), 3000)}};
        record(`k1-${name}`, {...s, ...extra});
        await shot(page, `k1-${name}`).catch(() => {});
        return s;
    }
    async function part(name, fn) {
        if (!PARTS.includes(name)) return;
        CUR = name;
        log(`== ${app.name} ${name}`);
        const c0 = CRASH.length, d0 = DIALOGS.length;
        try { await fn(); } catch (e) {
            log(`[${name} FAILED]`, String(e.stack || e).split('\n').slice(0, 5).join(' | '));
            fact(`${name}.FAILED`, String(e.stack || e).slice(0, 700));
        }
        fact(`${name}.crashes`, CRASH.slice(c0).map((c) => c.what));
        fact(`${name}.dialogs`, DIALOGS.slice(d0));
        for (const b of OPEN.splice(0)) await b.close().catch(() => {});
    }
    /** One sub-step: its failure is a fact of its own and the part goes on. */
    async function step(name, fn) {
        if (process.env.STEPS && !new RegExp(process.env.STEPS).test(name)) return null;
        try { const v = await fn(); fact(name, v === undefined ? 'done' : v); return v; } catch (e) {
            fact(`${name}.FAILED`, String(e.stack || e).slice(0, 600)); return null;
        }
    }
    const settle = async (page) => { await page.waitForLoadState('load').catch(() => {}); await idle(page).catch(() => {}); await sleep(400); };
    async function where(page) {
        const form = (await page.locator('form#login').count()) > 0;
        return page.evaluate((hasForm) => {
            const f = (s) => (s == null ? null : s.replace(/\s+/g, ' ').trim().slice(0, 500));
            const vis = (e) => e && e.getClientRects().length > 0;
            const above = [];
            if (hasForm) { let p = document.querySelector('form#login').previousElementSibling; while (p) { above.unshift(f(p.innerText)); p = p.previousElementSibling; } }
            return {
                title: document.title, h1: f((document.querySelector('main h1, h1') || {}).innerText),
                crumb: f((document.querySelector('.cmp_breadcrumbs') || {}).innerText),
                message: f((document.querySelector('.page_message .description') || {}).innerText),
                loginForm: hasForm, above,
                formError: hasForm ? f([...document.querySelectorAll('form#login .pkp_form_error')].map((e) => e.innerText).join(' | ')) : null,
                username: hasForm ? document.querySelector('input#username').value : null,
                remember: hasForm ? document.querySelector('input#remember').checked : null,
                source: hasForm ? document.querySelector('form#login input[name="source"]').value : null,
                publicUser: f((document.querySelector('#navigationUser') || {}).innerText),
                backOffice: vis(document.querySelector('[data-cy="app-user-nav"]')),
            };
        }, form).then((o) => ({url: strip(page.url()), ...o})).catch((e) => ({url: strip(page.url()), error: flat(String(e), 200)}));
    }
    async function go(b, url, name) {
        const d0 = b.docs.length;
        const r = await b.page.goto(url).catch((e) => ({err: String(e.message).slice(0, 200)}));
        await settle(b.page);
        if (name) await snap(b.page, name);
        return {status: r && r.status ? r.status() : r && r.err, ...(await where(b.page)), docs: b.docs.slice(d0)};
    }
    /** Press a control that leaves the page, and read where it lands. */
    async function press(b, locator, name) {
        const d0 = b.docs.length;
        await Promise.all([b.page.waitForNavigation({timeout: T}).catch(() => {}), locator.click()]);
        await settle(b.page);
        if (name) await snap(b.page, name);
        return {...(await where(b.page)), docs: b.docs.slice(d0)};
    }
    /** The form on the page already open; the password box's limit lifted unless `typed` (then typed key by key). */
    async function submit(b, username, password, name, {remember, typed} = {}) {
        const page = b.page;
        await page.locator('input#username').fill(username);
        const box = page.locator('input#password');
        if (typed) { await box.fill(''); await box.click(); await page.keyboard.type(password); } else {
            await box.evaluate((el) => el.removeAttribute('maxlength'));
            await box.fill(password);
        }
        if (remember !== undefined) await page.locator('input#remember').setChecked(remember);
        const kept = typed ? (await box.inputValue()).length : undefined;
        const r = await press(b, page.locator('form#login button[type="submit"]'), name);
        return typed ? {kept, ...r} : r;
    }
    /** The site's cookies: name and days until each expires (null: ends with the browser). */
    const cookies = async (page) => (await page.context().cookies()).map((c) => ({name: c.name.replace(/_[0-9a-f]{20,}$/, '_…'), days: c.expires > 0 ? Math.round((c.expires - Date.now() / 1000) / 8640) / 10 : null}));
    const link = async (page, sel) => page.locator(sel).evaluateAll((as) => as.filter((a) => a.getClientRects().length).map((a) => {
        const r = a.getBoundingClientRect();
        return {text: a.innerText.replace(/\s+/g, ' ').trim(), href: (a.getAttribute('href') || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, ''), x: Math.round(r.x), y: Math.round(r.y)};
    }));

    // ── seed ─────────────────────────────────────────────────────────────────
    if (!S.t) {
        const t = tag('u01k1');
        const U = (k, roles, g, f, extra = {}) => ({username: `${t}${k}`, roles, givenName: g, familyName: f, ...extra});
        const users = [U('mg', ['manager'], 'Mona', 'Manager'), U('se', ['sectionEditor'], 'Sid', 'Sectioned'), U('au', ['author'], 'Ava', 'Authored'),
            U('rd', ['reader'], 'Rae', 'Readonly'), U('r2', ['reader', 'k1reader'], 'Ron', 'Tworeaders'), U('r1', ['k1reader'], 'Rob', 'Onlycustom'),
            U('as', [isOPS ? 'editorialBoardMember' : 'copyeditor'], 'Asa', 'Assistant'),
            U('dz', ['author'], 'Dora', 'Zed', {disabled: true}), U('dr', ['author'], 'Dana', 'Reason'), U('dd', ['author'], 'Dee', 'Later'),
            U('fc', ['author'], 'Fay', 'Forced'), U('rs', ['author'], 'Rex', 'Reset'),
            U('gone', [], 'Gus', 'Gone', {pastRoles: [{role: 'author'}]})];
        if (!isOPS) users.push(U('ed', ['editor'], 'Edie', 'Editor'), U('pe', ['productionEditor'], 'Pia', 'Production'), U('rv', ['externalReviewer'], 'Rita', 'Reviewer'));
        if (isOJS) users.push(U('sm', ['subscriptionManager'], 'Sue', 'Subs'));
        const sec = isOJS ? {sections: [{abbrev: 'ART', title: 'Articles'}]} : isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints'}]} : {};
        const mk = (p, name, extra) => app.api.createContext({tag: p, context: {name, acronym: 'UK1', contactName: 'K1 Contact', contactEmail: `${p}@mail.test`, ...(extra.context || {})}, ...sec, ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== 'context'))});
        const J = await mk(t, `U01 K1 ${t}`, {context: {supportedLocales: ['en', 'fr_CA'], country: 'CA'}, sidebar: ['languagetoggleblockplugin'],
            customRoles: [{key: 'k1reader', level: 'reader', name: 'Second Reader', abbrev: 'SR'}], users});
        await mk(`${t}n`, `U01 K1 N ${t}`, {users: [U('nm', ['manager'], 'Nia', 'Manager')]});
        await mk(`${t}p`, `U01 K1 P ${t}`, {restrictSiteAccess: true, users: [U('pr', ['reader'], 'Pam', 'Reader')]});
        S.t = t; S.ctxId = J.contextId;
        if (!isOPS) {
            const q = `${t}q`;
            await mk(q, `U01 K1 Q ${t}`, {[isOJS ? 'restrictArticleAccess' : 'restrictMonographAccess']: true,
                users: [U('qa', ['author'], 'Quin', 'Author')], ...(isOJS ? {issues: [{volume: 1, number: 1, year: 2026, published: true}]} : {})});
            const sub = await app.api.createSubmission({tag: `${t}qs`, context: q, submitter: `${t}qa`, title: `K1 Closed ${t}`, abstract: 'Abstract.', published: true,
                ...(isOJS ? {issue: {volume: 1, number: 1, year: 2026}, galleys: [{label: 'PDF', file: 'article.pdf'}]} : {publicationFormats: [{name: 'PDF', file: 'article.pdf'}]})});
            S.qsub = sub.submissionId;
        }
        save();
        fact('seed', S);
    }
    const t = S.t, J = t;
    const un = (k) => `${t}${k}`;
    const em = (k) => `${t}${k}@mail.test`;
    const levels = ['mg', ...(isOPS ? [] : ['ed', 'pe']), 'se', 'as', ...(isOPS ? [] : ['rv']), 'au', 'rd'];

    /** The emailed reset link of an account, asked for on `ctx`'s lost-password page, on this server's address. */
    async function resetLink(email, ctx = J) {
        const b = await browser();
        const since = new Date(Date.now() - 1000);
        await go(b, cu(ctx, '/en/login/lostPassword'));
        await b.page.locator('form#lostPasswordForm input[name="email"]').fill(email);
        await press(b, b.page.locator('form#lostPasswordForm button[type="submit"]'), 'reset-request');
        const m = await app.mail.find({to: email, subject: 'Password Reset', since});
        const full = m.HTML || m.Text ? m : await app.mail.fullMessage(m.ID);
        const href = (`${full.HTML || ''} ${full.Text || ''}`.match(/https?:\/\/[^\s"'<>]*resetPassword[^\s"'<>]*/) || [])[0];
        await b.close();
        return href ? app.url(strip(href.replace(/&amp;/g, '&'))) : null;
    }

    // ── form ─────────────────────────────────────────────────────────────────
    await part('form', async () => {
        const read = (page) => page.evaluate(() => {
            const f = document.querySelector('form#login');
            const c = (e) => e.innerText.replace(/\s+/g, ' ').trim();
            const R = (e) => { const r = e.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(Math.round); };
            return {
                intro: [...document.querySelectorAll('.page_login > p')].map(c),
                boxes: [...f.querySelectorAll('input:not([type=hidden])')].map((i) => ({name: i.name, type: i.type, label: i.closest('label') ? c(i.closest('label')) : null, required: i.required, max: i.getAttribute('maxlength'), checked: i.type === 'checkbox' ? i.checked : undefined, at: R(i)})),
                controls: [...f.querySelectorAll('a, button')].filter((e) => e.getClientRects().length).map((e) => ({el: e.tagName, text: c(e), at: R(e)})),
                hiddenFields: [...f.querySelectorAll('input[type=hidden]')].map((i) => i.name), widgets: f.querySelectorAll('altcha-widget, .g-recaptcha').length,
            };
        });
        for (const [label, ctx] of [['scratch', J], ['seeded', app.contextPath], ['site', 'index']]) {
            await step(`form.${label}`, async () => {
                const b = await browser();
                const w = await go(b, cu(ctx, '/en/login'), `form-${label}`);
                const out = {...w, form: await read(b.page), header: await link(b.page, '#navigationUser a')};
                if (label === 'scratch') {
                    await loc(b.page, 'Login: "Username or Email"', b.page.getByRole('textbox', {name: /^Username or Email/}));
                    await loc(b.page, 'Login: "Keep me logged in"', b.page.getByRole('checkbox', {name: 'Keep me logged in'}));
                }
                out.forgot = await press(b, b.page.getByRole('link', {name: 'Forgot your password?', exact: true}), `form-${label}-forgot`);
                out.forgotLinks = await link(b.page, '.page_lost_password a, .page a');
                await go(b, cu(ctx, '/en/login'));
                out.register = await press(b, b.page.locator('form#login a.register'), `form-${label}-register`);
                return out;
            });
        }
        await step('form.siteHome', async () => {
            const b = await browser();
            const home = await go(b, app.url('/index.php/index/en/index'), 'form-site-home');
            const header = await link(b.page, '#navigationUser a');
            const login = await press(b, b.page.locator('#navigationUser').getByRole('link', {name: 'Login', exact: true}), 'form-site-home-login');
            return {home, header, login};
        });
    });

    // ── refuse (td3) ─────────────────────────────────────────────────────────
    const REASON = `Left & moved <on> 'as' "agreed" ${t}`;
    await part('refuse', async () => {
        if (!S.disabledOnScreen) await step('refuse.disable', async () => {
            const {UsersListPage, DisableUserWindow} = require('../../../pages/UsersManagementPages.js');
            const b = await browser();
            await signIn(b.page, un('mg'), {contextPath: J}); await settle(b.page);
            const list = new UsersListPage(b.page, J);
            await list.goto(); await list.search(un('dr')); await idle(b.page); await sleep(500);
            await list.chooseAction(list.row(em('dr')), 'Disable User');
            const win = new DisableUserWindow(b.page, 'Disable Dana Reason');
            await win.expectForm();
            await win.reason.fill(REASON);
            await snap(b.page, 'refuse-disable-window');
            await win.ok();
            S.disabledOnScreen = true; save();
            return sql(app, `select disabled, disabled_reason from users where username = '${un('dr')}'`);
        });
        for (const [label, ctx] of [['journal', J], ['site', 'index']]) {
            const k = (n) => `refuse.${label}.${n}`, f = (n) => `refuse-${label}-${n}`;
            const fresh = async () => { const b = await browser(); await go(b, cu(ctx, '/en/login')); return b; };
            await step(k('wrong'), async () => {
                const b = await fresh();
                const wrong = await submit(b, un('au'), 'not-the-password', f('wrong'), {remember: false});
                const again = await go(b, cu(ctx, '/en/login'), f('wrong-login-reopened'));
                const right = await submit(b, un('au'), pw(un('au')), f('wrong-right'));
                return {wrong, again, right, cookies: await cookies(b.page)};
            });
            await step(k('untickedSecondTry'), async () => { // A2: unticked, refused, the next try pressed without looking
                const b = await fresh();
                const wrong = await submit(b, un('au'), 'not-the-password', null, {remember: false});
                await submit(b, un('au'), pw(un('au')));
                const c = await fresh();
                await submit(c, un('au'), pw(un('au')), null, {remember: false});
                return {tickedAfterRefusal: wrong.remember, secondTry: await cookies(b.page), untickedFirstTry: await cookies(c.page)};
            });
            await step(k('address'), async () => { // Enter in the address bar after a refusal
                const b = await fresh();
                await submit(b, un('au'), 'not-the-password');
                return go(b, b.page.url(), f('address-reopened'));
            });
            await step(k('unknown'), async () => {
                const b = await fresh();
                const u = await submit(b, `${t}nobody`, 'whatever', f('unknown'));
                const e = await submit(b, `${t}nobody@mail.test`, 'whatever');
                const sp = await submit(b, '   ', 'whatever', f('spaces'));
                return {u, e, sp, right: await submit(b, un('au'), pw(un('au')), f('unknown-right'))};
            });
            await step(k('eight'), async () => {
                const b = await fresh();
                const tries = [];
                for (let i = 0; i < 8; i++) { const r = await submit(b, un('se'), `wrong-${i}`, i === 7 ? f('eight') : null); tries.push(`${r.formError} | ${r.url}`); }
                return {tries, right: await submit(b, un('se'), pw(un('se')), f('eight-right'))};
            });
            await step(k('disabled'), async () => {
                const b = await fresh();
                const dz = await submit(b, un('dz'), pw(un('dz')), f('disabled'));
                const ok = await submit(b, un('au'), pw(un('au')), f('disabled-then-active'));
                const c = await fresh();
                const dr = await submit(c, un('dr'), pw(un('dr')), f('disabled-reason'));
                const box = await c.page.locator('form#login .pkp_form_error').innerHTML().catch(() => null);
                const drWrong = await submit(c, un('dr'), 'not-the-password', f('disabled-wrong'));
                const drEmail = await submit(c, em('dr'), pw(un('dr')));
                const mg = await submit(c, un('mg'), pw(un('mg')), f('disabled-reason-then-manager'));
                return {typedReason: REASON, dz, ok, dr, errorHtml: flat(box), drWrong, drEmail, mg};
            });
        }
    });

    // ── landing, and Rule 1's bounce ─────────────────────────────────────────
    await part('landing', async () => {
        const reset = {};
        for (const k of ['au', 'rd']) reset[k] = await step(`landing.link.${k}`, () => resetLink(em(k)));
        const who = [...levels, 'r1', 'r2', 'gone', ...(isOJS ? ['sm'] : [])];
        for (const k of who) await step(`landing.${k}`, async () => {
            const b = await browser();
            await go(b, cu(J, '/en/login'));
            const land = await submit(b, un(k), pw(un(k)), `landing-${k}`);
            const login = await go(b, cu(J, '/en/login'), `landing-${k}-login`);
            const lost = await go(b, cu(J, '/en/login/lostPassword'));
            const link1 = reset.au ? await go(b, reset.au, `landing-${k}-resetlink`) : null;
            const siteLogin = await go(b, cu('index', '/en/login'));
            return {land, login, lost, resetLink: link1, siteLogin};
        });
        for (const k of ['mg', 'au', 'rd', 'r2', 'gone']) await step(`landing.site.${k}`, async () => {
            const b = await browser();
            await go(b, cu('index', '/en/login'));
            const land = await submit(b, k === 'au' ? em('au') : un(k), pw(un(k)), `landing-site-${k}`);
            return {land, lost: await go(b, cu('index', '/en/login/lostPassword'))};
        });
        await step('landing.elsewhere', async () => { // roles only in another journal
            const b = await browser();
            await go(b, cu(`${t}n`, '/en/login'));
            return submit(b, un('au'), pw(un('au')), 'landing-elsewhere');
        });
    });

    // ── held ─────────────────────────────────────────────────────────────────
    await part('held', async () => {
        // The Language block's link carries the address to come back to without the server's port (an artefact of
        // the fleets, seed-facts); with the port written in, opening it is what pressing it does on an ordinary site.
        const withPort = (href) => app.url(strip(href)).replace(/source=127\.0\.0\.1(%2F|\/)/, `source=127.0.0.1%3A${app.port}$1`);
        const settings = '/en/management/settings/website';
        const from = async (addr, k, name, mid) => {
            const b = await browser();
            const typed = await go(b, cu(J, addr), name ? `${name}-typed` : null);
            const between = mid ? await mid(b) : undefined;
            const then = typed.loginForm || (between && between.loginForm) ? await submit(b, un(k), pw(un(k)), name) : null;
            return {addr, typed, between, then, hash: await b.page.evaluate(() => location.hash).catch(() => null)};
        };
        await step('held.settings.mg', () => from(settings, 'mg', 'held-settings-mg'));
        await step('held.settings.wrongFirst', () => from(settings, 'mg', 'held-wrong-first', (b) => submit(b, un('mg'), 'not-the-password')));
        await step('held.settings.disabledFirst', () => from(settings, 'mg', 'held-disabled-first', (b) => submit(b, un('dz'), pw(un('dz')))));
        for (const k of ['rd', 'au', 'se']) await step(`held.settings.${k}`, () => from(settings, k, `held-settings-${k}`));
        for (const [n, a] of [['bare', '/dashboard'], ['bareSlash', '/dashboard/'], ['bareEn', '/en/dashboard'], ['bareEnSlash', '/en/dashboard/'], ['bareFr', '/fr_CA/dashboard']]) {
            for (const k of ['mg', 'au']) await step(`held.${n}.${k}`, () => from(a, k, `held-${n}-${k}`));
        }
        await step('held.bare.rd', () => from('/dashboard', 'rd', 'held-bare-rd'));
        await step('held.hash', () => from(`${settings}#setup/privacy`, 'mg', 'held-hash'));
        await step('held.at', () => from(`/en/management/settings/access?searchPhrase=${encodeURIComponent(em('au'))}`, 'mg', 'held-at'));
        await step('held.language', () => from(settings, 'mg', 'held-language', async (b) => {
            const l = b.page.locator('.block_language a').filter({hasText: /fran/i}).first();
            const href = await l.getAttribute('href');
            const r = await go(b, withPort(href), 'held-language-pressed');
            return {href, ...r};
        }));
        await step('held.languageAfterRefusal', async () => {
            const b = await browser();
            await go(b, cu(J, '/en/login'));
            await submit(b, un('mg'), 'not-the-password', 'held-refusal-en');
            const href = await b.page.locator('.block_language a').filter({hasText: /fran/i}).first().getAttribute('href');
            return {href, ...(await go(b, withPort(href), 'held-refusal-language'))};
        });
        await step('held.languageRefusedHeld', async () => { // the same with an address held: does it survive?
            const b = await browser();
            const typed = await go(b, cu(J, '/en/management/settings/website'));
            const refused = await submit(b, un('mg'), 'not-the-password');
            const href = await b.page.locator('.block_language a').filter({hasText: /fran/i}).first().getAttribute('href');
            const french = await go(b, withPort(href), 'held-refused-language');
            const then = await submit(b, un('mg'), pw(un('mg')), 'held-refused-language-signin');
            return {typed: typed.source, refused: refused.source, french: {url: french.url, source: french.source, error: french.formError}, then: then.url};
        });
        await step('held.registerLink', async () => {
            const b = await browser();
            await go(b, cu(J, settings));
            const r = await press(b, b.page.locator('form#login a.register'), 'held-register');
            return {...r, source: await b.page.locator('form#register input[name="source"]').getAttribute('value').catch(() => null)};
        });
        for (const k of levels) await step(`held.signedIn.${k}`, async () => {
            const b = await browser();
            await go(b, cu(J, '/en/login'));
            await submit(b, un(k), pw(un(k)));
            const bare = await go(b, cu(J, '/dashboard'), `held-signedin-${k}`);
            const slash = await go(b, cu(J, '/en/dashboard/'));
            return {bare, slash};
        });
    });

    // ── restrict (Rule 4a) ───────────────────────────────────────────────────
    await part('restrict', async () => {
        await step('restrict.site', async () => {
            const b = await browser();
            const home = await go(b, cu(`${t}p`, ''), 'restrict-site-home');
            return {home, then: home.loginForm ? await submit(b, un('pr'), pw(un('pr')), 'restrict-site-signin') : null};
        });
        if (!isOPS) await step('restrict.content', async () => {
            const b = await browser();
            const page = await go(b, cu(`${t}q`, isOJS ? `/en/article/view/${S.qsub}` : `/en/catalog/book/${S.qsub}`), 'restrict-content-page');
            const g = b.page.locator('a.obj_galley_link, a.cmp_download_link').first();
            const text = flat(await g.innerText().catch(() => null));
            const pressed = await press(b, g, 'restrict-content-pressed');
            return {page, text, pressed, then: pressed.loginForm ? await submit(b, un('qa'), pw(un('qa')), 'restrict-content-signin') : null};
        });
    });

    // ── regoff ───────────────────────────────────────────────────────────────
    await part('regoff', async () => {
        const N = `${t}n`;
        const pages = async (label) => {
            const out = {};
            for (const [n, p] of [['login', '/en/login'], ['lost', '/en/login/lostPassword'], ['register', '/en/user/register']]) {
                const b = await browser();
                out[n] = await go(b, cu(N, p), `regoff-${label}-${n}`);
                out[n].links = await link(b.page, '.page a, #navigationUser a');
                out[n].page = flat(await b.page.locator('.pkp_structure_main, main').first().innerText().catch(() => null), 400);
            }
            return out;
        };
        await step('regoff.before', () => pages('before'));
        await step('regoff.save', async () => {
            const {SiteAccessTab} = require('../../../pages/RolesConfigurationPages.js');
            const b = await browser();
            await signIn(b.page, un('nm'), {contextPath: N}); await settle(b.page);
            const tab = new SiteAccessTab(b.page, N);
            await tab.goto(); await idle(b.page);
            const radios = await tab.panel.getByRole('radio').evaluateAll((rs) => rs.map((r) => ({label: r.closest('label').innerText.replace(/\s+/g, ' ').trim(), checked: r.checked})));
            await tab.panel.getByRole('radio').last().check();
            const r = await tab.save();
            await snap(b.page, 'regoff-saved');
            return {radios, status: r.status()};
        });
        await step('regoff.after', () => pages('after'));
        await step('regoff.siteLogin', async () => { const b = await browser(); return go(b, cu('index', '/en/login')); });
    });

    // ── denied (td6) ─────────────────────────────────────────────────────────
    await part('denied', async () => {
        const addrs = [['journal', cu(J, '/en/management/settings/context')], ['users', cu(J, '/en/management/settings/access')], ['admin', cu('index', '/en/admin')],
            ['hosted', cu('index', '/en/admin/contexts')], ['stats', cu(J, '/en/stats/publications/publications')]];
        for (const k of levels) await step(`denied.${k}`, async () => {
            const b = await browser();
            await go(b, cu(J, '/en/login'));
            await submit(b, un(k), pw(un(k)));
            const out = {};
            for (const [n, a] of addrs) out[n] = await go(b, a, `denied-${k}-${n}`);
            return out;
        });
        await step('denied.signedOut', async () => {
            const out = {};
            for (const [n, a] of addrs) { const b = await browser(); out[n] = await go(b, a, `denied-out-${n}`); await b.close(); }
            return out;
        });
    });

    // ── signout ──────────────────────────────────────────────────────────────
    await part('signout', async () => {
        /** Open the public header's menu under the username (a link that opens a list) and read it. */
        const publicMenu = async (p, username, name) => {
            const nav = p.locator('#navigationUser');
            const toggle = nav.locator('> li > a, > li > button').filter({hasText: username}).first();
            await toggle.waitFor({timeout: T});
            await loc(p, "public header, the username's menu", toggle);
            await toggle.click(); await sleep(500);
            await snap(p, name);
            return {toggle: flat(await toggle.innerText()), items: await nav.locator('li li a').evaluateAll((as) => as.map((a) => ({text: a.innerText.replace(/\s+/g, ' ').trim(), shown: a.getClientRects().length > 0, href: (a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')})))};
        };
        const pub = (p, text) => p.locator('#navigationUser li li a').filter({hasText: text}).first();
        for (const [k, ctx] of [['rd', J], ['mg', J], ['admin', 'index']]) await step(`signout.public.${k}`, async () => {
            const who = k === 'admin' ? 'admin' : un(k);
            const b = await browser(), other = await browser();
            for (const x of [b, other]) { await go(x, cu(ctx, '/en/login')); await submit(x, who, pw(who)); }
            const home = await go(b, cu(ctx, '/en/index'));
            const menu = await publicMenu(b.page, who, `signout-${k}-menu`);
            const out = await press(b, pub(b.page, /^\s*Logout\s*$/), `signout-${k}-out`);
            const profile = cu(ctx === 'index' ? app.contextPath : ctx, '/en/user/profile');
            return {home: home.url, menu, out, after: await go(b, profile), other: await go(other, profile)};
        });
        await step('signout.impersonating', async () => {
            const b = await browser(), p = b.page;
            await signIn(p, un('mg'), {contextPath: J}); await settle(p);
            const {UsersListPage} = require('../../../pages/UsersManagementPages.js');
            const list = new UsersListPage(p, J);
            await list.goto(); await list.search(un('au')); await idle(p); await sleep(500);
            await list.chooseAction(list.row(em('au')), 'Login As');
            const ok = p.getByRole('dialog').getByRole('button', {name: /^(Login As|OK|Yes)$/i}).last();
            await ok.waitFor({timeout: T}); await ok.click();
            await p.waitForURL(/mySubmissions/, {timeout: T}); await settle(p);
            const landed = strip(p.url());
            const nav = p.locator('[data-cy="app-user-nav"]').last();
            await nav.locator('> button').click(); await nav.locator('nav').waitFor({timeout: T}); await sleep(300);
            await snap(p, 'signout-imp-menu');
            const editorial = await nav.locator('nav a').allInnerTexts();
            await go(b, cu(J, '/en/index'));
            const menu = await publicMenu(p, un('au'), 'signout-imp-public');
            const back = await press(b, pub(p, /Logout as/), 'signout-imp-back');
            return {landed, editorial: editorial.map((x) => flat(x)), menu, back};
        });
    });

    // ── long (A1) ────────────────────────────────────────────────────────────
    const LONG = 'Abcdefghij0123456789Klmnopqrst0123456789-x'; // 42 characters
    await part('long', async () => {
        const limits = (page) => page.locator('input[type="password"]').evaluateAll((is) => is.map((i) => `${i.name || i.id}: ${i.getAttribute('maxlength')}`));
        const loginLong = async (user, name) => { const b = await browser(); await go(b, cu(J, '/en/login')); return submit(b, user, LONG, name, {typed: true}); };
        await step('long.register', async () => {
            const b = await browser();
            const p = b.page, who = `${t}lr`;
            await go(b, cu(J, '/en/user/register'), 'long-register');
            const f = p.locator('form#register');
            await f.locator('input[name="givenName"]').fill('Lea'); await f.locator('input[name="familyName"]').fill('Registered');
            await f.locator('input[name="affiliation"]').fill('K1'); await f.locator('select[name="country"]').selectOption('CA');
            await f.locator('input[name="email"]').fill(`${who}@mail.test`); await f.locator('input[name="username"]').fill(who);
            const kept = [];
            for (const n of ['password', 'password2']) { await f.locator(`input[name="${n}"]`).click(); await p.keyboard.type(LONG); kept.push((await f.locator(`input[name="${n}"]`).inputValue()).length); }
            if (await f.locator('input[name="privacyConsent"]').count()) await f.locator('input[name="privacyConsent"]').check();
            const max = await limits(p);
            const done = await press(b, f.locator('button.submit'), 'long-register-done');
            return {max, kept, done, signIn: await loginLong(who, 'long-register-signin')};
        });
        await step('long.invitation', async () => {
            const {SendInvitationWizard, UsersRolesPage} = require('../../../../../apps/ojs/playwright/pages/UserInvitationPages.js');
            const who = `${t}li`, email = `${who}@mail.test`, A = app.name.toUpperCase();
            const b = await browser(), p = b.page;
            await signIn(p, un('mg'), {contextPath: J}); await settle(p);
            const users = new UsersRolesPage(p, J), w = new SendInvitationWizard(p);
            await users.goto(); await idle(p);
            await users.inviteButton.click();
            await w.searchAndContinue(email);
            await w.fillGivenName('Liv');
            await w.fillRoleRow({role: 'Author', startDate: new Date().toISOString().slice(0, 10)});
            await w.saveAndContinue();
            const since = new Date(Date.now() - 1000);
            await sleep(1500);
            await w.send();
            const m = await app.mail.find({to: email, since});
            const full = m.HTML ? m : await app.mail.fullMessage(m.ID);
            const href = (full.HTML.match(/href=["']([^"']*invitation\/accept[^"']*)["']/) || [])[1];
            const c = await browser(), q = c.page;
            await go(c, app.url(strip(href.replace(/&amp;/g, '&')).replace(/^https?:\/\/[^/]+/, '')), 'long-invite-account');
            await q.getByText('Loaded', {exact: true}).first().waitFor({state: 'attached', timeout: T}).catch(() => {});
            await q.getByLabel(/^Username/).fill(who);
            const box = q.getByLabel(/^Password/);
            await box.click(); await q.keyboard.type(LONG);
            const kept = (await box.inputValue()).length, max = await limits(q);
            await q.getByRole('checkbox').check();
            await snap(q, 'long-invite-typed');
            await q.getByRole('button', {name: 'Save and continue'}).click();
            await q.getByRole('heading', {name: /Enter details/}).waitFor({timeout: T});
            if (!(await q.getByLabel(/^Family Name/).first().inputValue())) await q.getByLabel(/^Family Name/).first().fill('Invited');
            await q.getByLabel(/^Country of affiliation/).selectOption({label: 'Canada'});
            await q.getByRole('button', {name: 'Save and continue'}).click();
            await q.getByRole('button', {name: `Accept And Continue to ${A}`}).click();
            await q.getByRole('button', {name: 'View All Submissions'}).waitFor({timeout: T});
            await snap(q, 'long-invite-accepted');
            const signInTyped = await loginLong(who, 'long-invite-signin');
            // the way back in: the emailed reset, the same long password typed there
            const reset = await resetLink(email);
            const d = await browser(), r = d.page;
            await go(d, reset, 'long-reset-form');
            const resetMax = await limits(r), resetKept = [];
            const boxes = r.locator('input[type="password"]');
            for (let i = 0; i < await boxes.count(); i++) { await boxes.nth(i).click(); await r.keyboard.type(LONG); resetKept.push((await boxes.nth(i).inputValue()).length); }
            const saved = await press(d, r.locator('form:has(input[type="password"]) button[type="submit"], form:has(input[type="password"]) button.submitFormButton').first(), 'long-reset-saved');
            return {kept, max, signInTyped, resetMax, resetKept, saved, signInAfterReset: await loginLong(who, 'long-reset-signin')};
        });
        await step('long.forced', async () => {
            // admin flags fc in the hosted journal's "Settings wizard" › "Users" › "Edit User" (main's SW check, phase "forced")
            const b = await browser(), p = b.page;
            await signIn(p, 'admin'); await settle(p);
            await p.goto(app.url(`/index.php/index/en/admin/wizard/${S.ctxId}`)); await idle(p);
            await p.getByRole('tab', {name: 'Users', exact: true}).first().click();
            const grid = p.locator('[role="tabpanel"]:visible').filter({has: p.locator('.pkp_controllers_grid')}).last();
            const row = grid.locator('tr.gridRow').filter({hasText: un('fc')}).first();
            await row.waitFor({timeout: T}); await idle(p); await sleep(400);
            await row.locator('a.show_extras').click();
            await row.locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: /^\s*Edit User\s*$/}).first().click();
            const form = p.locator('form#userDetailsForm').last();
            await form.waitFor({timeout: T}); await idle(p); await sleep(700);
            const editMax = await limits(p);
            await form.locator('input[name="mustChangePassword"]').check();
            await form.getByRole('button', {name: 'OK', exact: true}).click();
            await sleep(1500); await idle(p);
            const c = await browser(), q = c.page;
            await go(c, cu(J, '/en/login'));
            const divert = await submit(c, un('fc'), pw(un('fc')), 'long-forced-form');
            const max = await limits(q), kept = [];
            await q.locator('input[name="oldPassword"]').evaluate((e) => e.removeAttribute('maxlength'));
            await q.locator('input[name="oldPassword"]').fill(pw(un('fc')));
            for (const n of ['password', 'password2']) { const i = q.locator(`form#loginChangePassword input[name="${n}"]`); await i.click(); await q.keyboard.type(LONG); kept.push((await i.inputValue()).length); }
            const done = await press(c, q.locator('form#loginChangePassword').getByRole('button', {name: 'OK', exact: true}), 'long-forced-done');
            return {editMax, divert, max, kept, done, signIn: await loginLong(un('fc'), 'long-forced-signin')};
        });
        await step('long.profile', async () => {
            const b = await browser();
            await signIn(b.page, un('au'), {contextPath: J}); await settle(b.page);
            await b.page.goto(cu(J, '/en/user/profile#changePassword')); await settle(b.page);
            await b.page.getByRole('tab', {name: 'Password', exact: true}).click().catch(() => {});
            await b.page.locator('input[name="oldPassword"]').waitFor({timeout: T});
            return limits(b.page);
        });
    });

    // ── lastlogin (A9), and the Roles list's permission levels ───────────────
    await part('lastlogin', async () => {
        const read = () => sql(app, `select date_last_login from users where username = '${un('se')}'`);
        await step('lastlogin.stored', async () => {
            const before = read();
            const b = await browser();
            await go(b, cu(J, '/en/login')); await submit(b, un('se'), pw(un('se')));
            return {before, after: read()};
        });
        await step('lastlogin.users', async () => {
            const b = await browser(), p = b.page;
            await signIn(p, un('mg'), {contextPath: J}); await settle(p);
            const {UsersListPage} = require('../../../pages/UsersManagementPages.js');
            const list = new UsersListPage(p, J);
            await list.goto(); await list.search(un('se')); await idle(p); await sleep(500);
            await snap(p, 'lastlogin-users');
            const heads = (await list.table.locator('thead th').allInnerTexts()).map((x) => flat(x));
            const row = flat(await list.row(em('se')).innerText());
            await list.chooseAction(list.row(em('se')), 'Edit');
            await p.waitForURL(/settings\/user\//, {timeout: T}); await settle(p); await sleep(800);
            const s = await snap(p, 'lastlogin-edit');
            return {heads, row, edit: {url: strip(p.url()), text: flat(s.text && s.text.main, 1500)}};
        });
        await step('lastlogin.roles', async () => {
            const b = await browser(), p = b.page;
            await signIn(p, 'manager.maya', {contextPath: app.contextPath}); await settle(p);
            await p.goto(cu(app.contextPath, '/en/management/settings/access')); await settle(p);
            await p.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(p);
            await p.locator('tr.gridRow').first().waitFor({timeout: T}); await idle(p);
            await snap(p, 'roles-list');
            return p.locator('tr.gridRow').evaluateAll((rs) => rs.map((r) => [...r.querySelectorAll('td')].slice(0, 2).map((d) => d.innerText.replace(/\s+/g, ' ').trim()).join(' = ')));
        });
        await step('lastlogin.administration', async () => {
            const b = await browser(), p = b.page;
            await signIn(p, 'admin'); await settle(p);
            await go(b, cu('index', '/en/admin'), 'lastlogin-admin');
            return link(p, 'main a');
        });
    });

    // ── altcha ───────────────────────────────────────────────────────────────
    await part('altcha', async () => {
        const origin = app.variant('validation');
        await step('altcha.js', async () => {
            const b = await browser(), p = b.page;
            const page = await go(b, `${origin}/index.php/${J}/en/login`, 'altcha-login');
            const widget = await p.locator('altcha-widget').evaluateAll((ws) => ws.map((w) => { const r = w.getBoundingClientRect(); return {h: Math.round(r.height), w: Math.round(r.width), text: w.innerText.trim(), visible: !!w.checkVisibility && w.checkVisibility()}; }));
            const wrong = await submit(b, un('au'), 'not-the-password', 'altcha-wrong');
            const right = await submit(b, un('au'), pw(un('au')), 'altcha-signin');
            return {origin, page, widget, wrong, right};
        });
        await step('altcha.nojs', async () => {
            const b = await browser();
            const ctx = await b.page.context().browser().newContext({javaScriptEnabled: false});
            const p = await ctx.newPage();
            await p.goto(`${origin}/index.php/${J}/en/login`);
            await p.locator('input#username').fill(un('rd'));
            await p.locator('input#password').fill(pw(un('rd')).slice(0, 32));
            await Promise.all([p.waitForNavigation({timeout: T}).catch(() => {}), p.locator('form#login button[type="submit"]').click()]);
            await p.screenshot({path: outFile('k1-altcha-nojs.png'), fullPage: true});
            const out = {url: strip(p.url()), error: flat(await p.locator('.pkp_form_error').innerText().catch(() => null)), body: flat(await p.locator('body').innerText(), 700)};
            await ctx.close();
            return out;
        });
    });

    // ── recaptcha ────────────────────────────────────────────────────────────
    await part('recaptcha', async () => {
        const port = app.basePort + 95, url = `http://127.0.0.1:${port}`;
        const up = () => new Promise((ok) => { const r = http.get(`${url}/index.php/index`, (x) => { x.resume(); ok(true); }); r.on('error', () => ok(false)); r.setTimeout(8000, () => { r.destroy(); ok(false); }); });
        if (await up()) throw new Error(`port ${port} is taken`);
        const config = outFile('k1-config-recaptcha.inc.php');
        let text = fs.readFileSync(path.resolve(REPO, app.configFile), 'utf8');
        for (const [k, v] of [['base_url', `"${url}"`], ['recaptcha', 'on'], ['captcha_on_login', 'on'], ['recaptcha_public_key', '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI'], ['recaptcha_private_key', '6LeIxAcTAAAAAGG-vFI1TnRWxMZNFuojJ4WifJWe']]) {
            const re = new RegExp(`^${k}\\s*=.*$`, 'm');
            if (!re.test(text)) throw new Error(`no ${k} key`);
            text = text.replace(re, `${k} = ${v}`);
        }
        fs.writeFileSync(config, text);
        const root = path.resolve(REPO, app.root);
        const fd = fs.openSync(outFile('k1-server-recaptcha.log'), 'a');
        const child = spawn('php', ['-S', `127.0.0.1:${port}`, '-t', root], {cwd: root, env: {...process.env, PKP_CONFIG_FILE: config}, stdio: ['ignore', fd, fd]});
        try {
            for (let i = 0; i < 40 && !(await up()); i++) await sleep(500);
            await step('recaptcha.login', async () => {
                const b = await browser(), p = b.page;
                const page = await go(b, `${url}/index.php/${J}/en/login`);
                await p.locator('.g-recaptcha iframe').first().waitFor({timeout: 20_000}).catch(() => {});
                await sleep(1500);
                await snap(p, 'recaptcha-login');
                const widget = await p.locator('.g-recaptcha').evaluateAll((ws) => ws.map((w) => { const r = w.getBoundingClientRect(); return {w: Math.round(r.width), h: Math.round(r.height), iframes: [...w.querySelectorAll('iframe')].map((f) => f.src.slice(0, 80))}; }));
                const frame = flat(await p.frameLocator('.g-recaptcha iframe').first().locator('body').innerText({timeout: 5000}).catch(() => null), 300);
                const unticked = await submit(b, un('au'), pw(un('au')), 'recaptcha-unticked');
                return {page, widget, frame, unticked};
            });
        } finally { child.kill('SIGTERM'); await sleep(500); fact('recaptcha.stopped', !(await up())); }
    });

    fact('crashes.all', CRASH);
});
