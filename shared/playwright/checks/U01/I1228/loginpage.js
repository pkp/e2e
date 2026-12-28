// U01 I1228: the Login page on the shared fleet: refusals, landing, the held address, registration closed, signing out.
// Loaded by i1228.js, whose header lists the parts; runs nothing itself.
const fs = require('fs');
const {launch, signIn, screen, shot, record, loc, idle, tag, outFile, sql} = require('../../../probe');
const {T, sleep, flat, pw} = require('./lib.js');
const strip = (u) => (u || '').replace(/^https?:\/\/127\.0\.0\.1:\d+/, '');
const PARTS = ['refuse', 'landing', 'held', 'regoff', 'signout'];

async function run(app, PART) {
    const isOJS = app.name === 'ojs', isOPS = app.name === 'ops';
    const T0 = Date.now(), log = (...a) => console.log(`[i1228 +${Math.round((Date.now() - T0) / 1000)}s]`, ...a);
    const statePath = outFile('login-state.json');
    const S = fs.existsSync(statePath) && process.env.RESEED !== '1' ? JSON.parse(fs.readFileSync(statePath, 'utf8')) : {};
    const save = () => fs.writeFileSync(statePath, JSON.stringify(S, null, 1));
    const fact = (k, v) => { record('login-facts', {[k]: v}, {merge: true}); log(`[${app.name} ${k}]`, JSON.stringify(v).slice(0, 700)); };
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);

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
        record(`login-${name}`, {...s, ...extra});
        await shot(page, `login-${name}`).catch(() => {});
        return s;
    }
    async function part(name, fn) {
        if (name !== PART) return;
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
        const t = tag('u01i1228l');
        const U = (k, roles, g, f, extra = {}) => ({username: `${t}${k}`, roles, givenName: g, familyName: f, ...extra});
        const users = [U('mg', ['manager'], 'Mona', 'Manager'), U('se', ['sectionEditor'], 'Sid', 'Sectioned'), U('au', ['author'], 'Ava', 'Authored'),
            U('rd', ['reader'], 'Rae', 'Readonly'), U('r2', ['reader', 'i28reader'], 'Ron', 'Tworeaders'), U('r1', ['i28reader'], 'Rob', 'Onlycustom'),
            U('as', [isOPS ? 'editorialBoardMember' : 'copyeditor'], 'Asa', 'Assistant'),
            U('dz', ['author'], 'Dora', 'Zed', {disabled: true}), U('dr', ['author'], 'Dana', 'Reason'), U('dd', ['author'], 'Dee', 'Later'),
            U('fc', ['author'], 'Fay', 'Forced'), U('rs', ['author'], 'Rex', 'Reset'),
            U('gone', [], 'Gus', 'Gone', {pastRoles: [{role: 'author'}]})];
        if (!isOPS) users.push(U('ed', ['editor'], 'Edie', 'Editor'), U('pe', ['productionEditor'], 'Pia', 'Production'), U('rv', ['externalReviewer'], 'Rita', 'Reviewer'));
        if (isOJS) users.push(U('sm', ['subscriptionManager'], 'Sue', 'Subs'));
        const sec = isOJS ? {sections: [{abbrev: 'ART', title: 'Articles'}]} : isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints'}]} : {};
        const mk = (p, name, extra) => app.api.createContext({tag: p, context: {name, acronym: 'I28', contactName: 'I1228 Contact', contactEmail: `${p}@mail.test`, ...(extra.context || {})}, ...sec, ...Object.fromEntries(Object.entries(extra).filter(([k]) => k !== 'context'))});
        const J = await mk(t, `U01 I1228 ${t}`, {context: {supportedLocales: ['en', 'fr_CA'], country: 'CA'}, customRoles: [{key: 'i28reader', level: 'reader', name: 'Second Reader', abbrev: 'SR'}], users});
        await mk(`${t}n`, `U01 I1228 N ${t}`, {users: [U('nm', ['manager'], 'Nia', 'Manager')]});
        S.t = t; S.ctxId = J.contextId;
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
        const settings = '/en/management/settings/website';
        const from = async (addr, k, name, mid) => {
            const b = await browser();
            const typed = await go(b, cu(J, addr), name ? `${name}-typed` : null);
            const between = mid ? await mid(b) : undefined;
            const then = typed.loginForm || (between && between.loginForm) ? await submit(b, un(k), pw(un(k)), name) : null;
            return {addr, typed, between, then, hash: await b.page.evaluate(() => location.hash).catch(() => null), selected: await b.page.getByRole('tab', {selected: true}).allInnerTexts().catch(() => null)};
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
        await step('held.hash.fromMail', () => from('/en/management/settings/workflow#review/reviewForms', 'mg', 'held-hash-workflow'));
        await step('held.hash.signedIn', async () => {
            const b = await browser(); await go(b, cu(J, '/en/login')); await submit(b, un('mg'), pw(un('mg')));
            const tabs = () => b.page.getByRole('tab', {selected: true}).allInnerTexts();
            const o = {setup: {...(await go(b, cu(J, `${settings}#setup/privacy`), 'held-hash-signedin')), selected: await tabs()}};
            await b.page.goto('about:blank');
            o.workflow = {...(await go(b, cu(J, '/en/management/settings/workflow#review/reviewForms'), 'held-hash-signedin-workflow')), selected: await tabs()};
            return o;
        });
        await step('held.at', () => from(`/en/management/settings/access?searchPhrase=${encodeURIComponent(em('au'))}`, 'mg', 'held-at'));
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
            for (const [n, p] of [['siteLogin', '/en/login'], ['siteLost', '/en/login/lostPassword'], ['siteRegister', '/en/user/register']]) {
                const b = await browser();
                out[n] = await go(b, cu('index', p), `regoff-${label}-${n}`);
                out[n].links = await link(b.page, '.page a, #navigationUser a');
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
        await step('regoff.siteRegisterPressed', async () => { // "Register" pressed on the site-level Login page
            const b = await browser(); await go(b, cu('index', '/en/login'));
            const r = await press(b, b.page.locator('form#login a.register'), 'regoff-site-register-pressed');
            return {...r, contexts: (await b.page.locator('form#register fieldset.context_optin li.context > *:first-child, form#register .context_optin .context').allInnerTexts().catch(() => [])).map((x) => flat(x, 80)).filter((x) => x.includes(t))};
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
}

module.exports = {PARTS, run};
