// U01 I1228: the forced "Change Password" page and the emailed "Reset Password" page on the shared fleet.
// Loaded by i1228.js, whose header lists the parts; runs nothing itself.
const {launch, signIn, screen, shot, record, loc, idle, tag, sql} = require('../../../probe');
const {T, sleep, flat, pw} = require('./lib.js');
const strip = (u) => String(u || '').replace(/^https?:\/\/127\.0\.0\.1(:\d+)?/, '');
const PARTS = ['forced', 'refusals'];
const GOOD = 'Fine-pass-1';

function toolkit(app, part) {
    const facts = {part, app: app.name, started: new Date().toISOString(), errors: []};
    const save = () => record(`${part}-facts`, facts);
    let cur = 'init';
    const crashes = [], dialogs = [];

    async function browser(opts = {}) {
        const b = await launch(app);
        let {page} = b;
        if (opts.noScript) page = await (await b.page.context().browser().newContext({javaScriptEnabled: false, baseURL: app.baseURL, viewport: {width: 1280, height: 900}})).newPage();
        page.setDefaultTimeout(90_000);
        const docs = [];
        page.on('response', (r) => {
            if (r.status() >= 500) crashes.push(`[${cur}] server ${r.status()} ${r.request().method()} ${strip(r.url()).slice(0, 160)}`);
            if (r.request().resourceType() === 'document') docs.push(`${r.request().method()} ${r.status()} ${strip(r.url()).slice(0, 200)}`);
        });
        page.on('pageerror', (e) => crashes.push(`[${cur}] script ${flat(e.message, 200)}`));
        page.on('dialog', (d) => { dialogs.push(`[${cur}] ${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
        return {page, docs, context: page.context(), close: () => b.close()};
    }
    async function settle(page) {
        await page.waitForLoadState('load').catch(() => {});
        await Promise.race([idle(page).catch(() => {}), sleep(20_000)]);
        await sleep(400);
    }
    async function snap(page, name) {
        const file = `${part}-${name}`;
        const s = await Promise.race([screen(page).catch((e) => ({url: page.url(), error: flat(e.message)})), sleep(25_000).then(() => null)])
            || {url: page.url(), unsettled: true, text: {main: await page.locator('body').innerText().catch(() => null)}};
        record(file, s);
        await shot(page, file).catch(() => {});
        return {file, s};
    }
    /** The screen in short: address, tab title, headings, text, what is red, who is signed in. */
    async function look(page, name) {
        const {file, s} = await snap(page, name);
        const vis = (sel) => page.locator(sel).evaluateAll((els) => els.filter((e) => e.getClientRects().length).map((e) => e.innerText.replace(/\s+/g, ' ').trim()).filter(Boolean)).catch(() => []);
        return {file, url: strip(page.url()).replace(/confirm=[^&#]+/, 'confirm=…'), title: await page.title().catch(() => null), h1: await vis('h1'),
            text: flat(s.text && s.text.main, 700), red: [...new Set(await vis('label.error, #formErrors, .pkp_form_error, .pkpFieldError, .error'))].map((x) => flat(x, 300)),
            notices: s.notices, dialog: flat(s.text && s.text.dialog, 200) || undefined,
            loginForm: await page.locator('form#login').count(),
            initials: flat((await vis('[data-cy="app-user-nav"] > button'))[0], 40) || null,
            publicUser: flat((await vis('#navigationUser'))[0], 60) || null};
    }
    async function go(page, url, name) { const r = await page.goto(url); await settle(page); return {status: r && r.status(), ...(await look(page, name))}; }
    const only = process.env.STEPS ? new RegExp(`^(${process.env.STEPS})$`) : null;
    async function step(name, fn) {
        if (only && !only.test(name)) return null;
        cur = name;
        const c0 = crashes.length, d0 = dialogs.length;
        try { const out = await fn(); facts[name] = out === undefined ? 'done' : out; } catch (e) {
            facts.errors.push({step: name, error: flat(e.stack || e, 900)});
            console.log(`[${app.name} ${name}] ERROR ${flat(e.message, 400)}`);
        }
        if (crashes.length > c0) (facts.crashes = facts.crashes || {})[name] = [...new Set(crashes.slice(c0))];
        if (dialogs.length > d0) (facts.dialogs = facts.dialogs || {})[name] = dialogs.slice(d0);
        console.log(`[${app.name} ${name}] done`);
        save();
        return facts[name];
    }
    async function fill(scope, values) {
        for (const [n, v] of Object.entries(values)) {
            const box = scope.locator(`input[name="${n}"]`).first();
            await box.evaluate((el) => el.removeAttribute('maxlength'));
            await box.fill(v);
        }
    }
    /** Press a button alone; wait for the page that follows, or for nothing to follow. Says whether a POST was sent. */
    async function press(page, button) {
        const posts = [];
        let leaving = false;
        const on = (r) => {
            if (r.method() === 'POST') posts.push(strip(r.url()));
            if (r.isNavigationRequest() && r.frame() === page.mainFrame()) leaving = true;
        };
        page.on('request', on);
        const landed = page.waitForEvent('domcontentloaded', {timeout: 90_000}).catch(() => {});
        await button.click({noWaitAfter: true, timeout: 90_000});
        // a slow server answers late: once the press has sent for a page, that page is waited for
        for (let i = 0; i < 20 && !leaving; i++) await sleep(100);
        if (leaving) await landed;
        await settle(page);
        page.off('request', on);
        return posts;
    }
    async function submitLogin(page, username, password, {remember} = {}) {
        await page.locator('input#password').evaluate((el) => el.removeAttribute('maxlength'));
        await page.locator('input#username').fill(username);
        await page.locator('input#password').fill(password);
        if (remember !== undefined) await page.locator('form#login input[name="remember"]').setChecked(remember);
        await press(page, page.locator('form#login button[type="submit"]'));
    }
    async function login(b, ctx, username, password, name, opts) {
        await b.page.goto(app.url(`/index.php/${ctx}/en/login`)); await settle(b.page);
        await submitLogin(b.page, username, password, opts);
        return look(b.page, name);
    }

    // ── the emailed reset ──────────────────────────────────────────────────────
    const lostForm = (page) => page.locator('form#lostPasswordForm');
    /** "Forgot your password?" on a Login page, the address typed, the button pressed. */
    async function askReset(page, ctx, address, name, {locale = 'en', origin} = {}) {
        await page.goto(`${origin || app.baseURL}/index.php/${ctx}/${locale}/login`); await settle(page);
        await page.locator('form#login a[href*="lostPassword"]').click();
        await page.waitForURL(/lostPassword/, {timeout: T}); await settle(page);
        await sleep(1200);
        const since = new Date();
        await lostForm(page).locator('input[name="email"]').fill(address);
        await press(page, lostForm(page).locator('button[type="submit"]'));
        return {since, ...(await look(page, name))};
    }
    async function resetMail(to, since, timeoutMs = 15_000) {
        const m = await app.mail.find({to, since, timeoutMs}).catch(() => null);
        if (!m) return null;
        const full = await app.mail.fullMessage(m.ID);
        const links = [...new Set((full.HTML || '').match(/https?:\/\/[^"'\s<>)]+/g) || [])].map((x) => x.replace(/&amp;/g, '&'));
        const raw = links.find((l) => /resetPassword/.test(l));
        const expiry = raw && Number((decodeURIComponent(raw).match(/:(\d+)$/) || [])[1]);
        return {subject: m.Subject, from: m.From, count: await app.mail.count({to, since}), linkCount: links.length,
            path: raw && strip(raw).replace(/confirm=.*/, 'confirm=…'), secondsToLive: expiry && Math.round(expiry - new Date(m.Created).getTime() / 1000),
            text: flat(full.Text, 700), link: raw && raw.replace(/^https?:\/\/[^/]+/, app.baseURL)};
    }
    const pub = (m) => { if (!m) return null; const {link, ...rest} = m; return rest; };
    const resetForm = (page) => page.locator('form#updateResetPassword');
    async function saveReset(page, one, two, name) {
        await fill(resetForm(page), {password: one, password2: two});
        const posts = await press(page, resetForm(page).getByRole('button', {name: 'Save', exact: true}));
        return {sent: posts.length, ...(await look(page, name))};
    }
    const formFacts = (form) => form.evaluate((f) => ({
        boxes: [...f.querySelectorAll('input:not([type=hidden]), select, textarea')].filter((e) => e.getClientRects().length).map((e) => `${e.name}:${e.type}${e.type === 'password' ? '' : `=${e.type === 'checkbox' ? e.checked : e.value}`}${e.required ? ' required' : ''}${e.readOnly ? ' readonly' : ''} max=${e.maxLength}`),
        text: f.innerText.replace(/\s+/g, ' ').trim().slice(0, 1200),
        buttons: [...f.querySelectorAll('button, input[type=submit]')].filter((e) => e.getClientRects().length).map((e) => (e.innerText || e.value).trim()),
        links: [...f.querySelectorAll('a')].filter((e) => e.getClientRects().length).map((e) => e.innerText.trim()),
    })).catch((e) => ({error: flat(e.message)}));

    // ── the forced change ──────────────────────────────────────────────────────
    const changeForm = (page) => page.locator('form#loginChangePassword');
    async function change(page, old, one, two, name) {
        await fill(changeForm(page), {oldPassword: old, password: one, password2: two});
        const posts = await press(page, changeForm(page).getByRole('button', {name: 'OK', exact: true}));
        return {sent: posts.length, ...(await look(page, name))};
    }
    const gridPanel = (page) => page.locator('[role="tabpanel"]:visible').filter({has: page.locator('.pkp_controllers_grid')}).last();
    async function wizardUsers(page, ctxId) {
        await page.goto('about:blank');
        await page.goto(app.url(`/index.php/index/en/admin/wizard/${ctxId}`)); await settle(page);
        await page.getByRole('tab', {name: 'Users', exact: true}).first().click();
        const p = gridPanel(page);
        await p.locator('tr.gridRow').first().waitFor({timeout: T});
        await settle(page);
        return p;
    }
    async function rowLink(p, username, label) {
        const row = p.locator('tr.gridRow').filter({hasText: username}).first();
        const link = row.locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: new RegExp(`^\\s*${label}\\s*$`)}).first();
        if (!(await link.isVisible().catch(() => false))) await row.locator('a.show_extras').click();
        await link.waitFor({timeout: 10_000});
        return link;
    }
    async function userForm(page) {
        const form = page.locator('form#userDetailsForm').last();
        await form.waitFor({timeout: T}); await settle(page); await sleep(500);
        return form;
    }
    async function openEdit(page, ctxId, username, {samePage = false} = {}) {
        let p = gridPanel(page);
        if (!samePage || !(await p.isVisible().catch(() => false))) p = await wizardUsers(page, ctxId);
        await (await rowLink(p, username, 'Edit User')).click();
        return userForm(page);
    }
    const flagBox = (form) => form.locator('input[name="mustChangePassword"]');
    async function pressOK(page, form) {
        await form.getByRole('button', {name: 'OK', exact: true}).click();
        await sleep(1500); await settle(page);
        return {windowOpen: await form.isVisible().catch(() => false)};
    }
    async function cancel(page, form) {
        await form.getByRole('link', {name: 'Cancel', exact: true}).or(form.getByRole('button', {name: 'Cancel', exact: true})).first().click();
        await form.waitFor({state: 'hidden', timeout: 10_000}).catch(() => {});
        await sleep(900);
        return {windowOpen: await form.isVisible().catch(() => false)};
    }
    async function flag(page, ctxId, username, name) {
        const form = await openEdit(page, ctxId, username);
        const opens = await flagBox(form).isChecked();
        await flagBox(form).check();
        const r = await pressOK(page, form);
        return {opensTicked: opens, ...r, ...(name ? {after: await look(page, name)} : {})};
    }

    return {facts, save, browser, settle, snap, look, go, step, fill, press, submitLogin, login, lostForm, askReset, resetMail, pub, resetForm, saveReset, formFacts,
        changeForm, change, gridPanel, wizardUsers, rowLink, userForm, openEdit, flagBox, pressOK, cancel, flag};
}

async function run(app, PART) {
    const isOJS = app.name === 'ojs', isOPS = app.name === 'ops';
    const K = toolkit(app, PART), {step, facts} = K;
    const t = tag('u01i1228f'), J = t;
    const un = (k) => `${t}${k}`, mail = (k) => `${un(k)}@mail.test`;
    const at = (p) => app.url(`/index.php/${J}${p}`);
    const flagOf = (k) => sql(app, `select must_change_password from users where username='${un(k)}'`);
    const lv = [['mg', 'manager'], !isOPS && ['ed', 'editor'], !isOPS && ['pe', 'productionEditor'], ['se', 'sectionEditor'], ['as', isOPS ? 'editorialBoardMember' : 'copyeditor'], !isOPS && ['rv', 'externalReviewer'], ['au', 'author'], ['rd', 'reader']].filter(Boolean);
    const fl = lv.map(([k, r]) => [`f${k}`, r]);
    const list = PART === 'forced' ? [...fl, ['st', 'author'], ['ho', 'manager'], ['ha', 'author'], ['lt', 'author'], ['rk', 'author'], ['ok', 'author'], ['bs', 'author']] : [['f1', 'author']];
    const ctx = await app.api.createContext({tag: t, context: {name: `U01 I1228 ${t}`, acronym: 'I28', contactName: 'I1228 Contact', contactEmail: `${t}contact@mail.test`},
        ...(isOJS ? {sections: [{abbrev: 'ART', title: 'Articles'}]} : {}), ...(isOPS ? {sections: [{abbrev: 'PRE', title: 'Preprints'}]} : {}),
        users: list.map(([k, role]) => ({username: un(k), roles: [role], givenName: `I28${k}`, familyName: 'Probe'}))});
    const cid = ctx.contextId;
    facts.seed = {t, contextId: cid}; K.save();
    const withBrowser = async (fn, opts) => { const b = await K.browser(opts); try { return await fn(b); } finally { await b.close(); } };

    if (PART === 'refusals') {
        await step('refusals', () => withBrowser(async ({page}) => {
            const o = {}, a = await K.askReset(page, J, mail('f1'), 'ref-asked');
            const m = await K.resetMail(mail('f1'), a.since);
            o.first = {...(await K.go(page, m.link, 'ref-first')), form: await K.formFacts(K.resetForm(page))};
            await loc(page, 'Reset Password: "New password"', K.resetForm(page).locator('input[name="password"]'));
            for (const [k, x, y] of [['empty', '', ''], ['onlyFirst', GOOD, ''], ['five', 'Ab-12', 'Ab-12'], ['mismatch', GOOD, `${GOOD}x`]]) {
                await page.goto(m.link); await K.settle(page);
                o[k] = {...(await K.saveReset(page, x, y, `ref-${k}`)), form: await K.formFacts(K.resetForm(page))};
            }
            o.mismatchThenRight = await K.saveReset(page, 'password1', 'password1', 'ref-then-password1');
            o.password1SignsIn = await K.login({page}, J, un('f1'), 'password1', 'ref-password1-signin');
            return o;
        }));

        return;
    }

        // Each flag in a browser of its own: one page through a dozen wizard loads crashes the browser's tab.
        const flagBy = (username) => withBrowser(async ({page}) => { await signIn(page, 'admin'); await K.settle(page); return K.flag(page, cid, username); });

        // One flagged account per permission level: an earlier session, the flag, the divert, the change, the landing.
        for (const [k] of fl) await step(`level-${k}`, async () => {
            const o = {}, A = await K.browser(), B = await K.browser();
            try {
                o.earlier = await K.login(B, J, un(k), pw(un(k)), `lv-${k}-earlier`);
                o.flag = await flagBy(un(k)); o.flagStored = flagOf(k);
                o.earlierAfterFlag = await K.go(B.page, at('/en/user/profile'), `lv-${k}-earlier-after-flag`);
                const since = new Date();
                o.divert = await K.login(A, J, un(k), pw(un(k)), `lv-${k}-divert`);
                o.form = await K.formFacts(K.changeForm(A.page));
                o.typedInstead = await K.go(A.page, at('/en/user/profile'), `lv-${k}-typed-instead`);
                await K.login(A, J, un(k), pw(un(k)), `lv-${k}-divert-again`);
                if (k === 'fau') {
                    await loc(A.page, 'Change Password: "Current password"', K.changeForm(A.page).locator('input[name="oldPassword"]'));
                    const P = pw(un(k));
                    for (const [n, ...v] of [['empty', '', '', ''], ['wrongCurrent', 'not-this-one', GOOD, GOOD], ['five', P, 'Ab-12', 'Ab-12'], ['mismatch', P, GOOD, `${GOOD}x`], ['same', P, P, P]].slice(0, 4)) {
                        await K.login(A, J, un(k), P, `lv-${k}-again-${n}`);
                        o[n] = {...(await K.change(A.page, ...v, `lv-${k}-${n}`)), form: await K.formFacts(K.changeForm(A.page)), stored: flagOf(k)};
                    }
                }
                o.earlierBeforeChange = strip((await K.go(B.page, at('/en/user/profile'), `lv-${k}-earlier-before-change`)).url);
                const six = k === 'fau' ? 'Ab-123' : GOOD;
                o.done = await K.change(A.page, pw(un(k)), six, six, `lv-${k}-done`);
                o.storedAfter = flagOf(k);
                o.earlierAfterChange = await K.go(B.page, at('/en/user/profile'), `lv-${k}-earlier-after-change`);
                o.nextOrdinary = await withBrowser((b) => K.login(b, J, un(k), six, `lv-${k}-next`));
                await sleep(1500);
                o.mails = await app.mail.count({to: mail(k), since});
                return o;
            } finally { await A.close(); await B.close(); }
        });

        await step('siteLogin', async () => {
            const o = {flag: await flagBy(un('st'))};
            return withBrowser(async (b) => {
                o.divert = await K.login(b, 'index', un('st'), pw(un('st')), 'st-divert');
                o.wrongCurrent = await K.change(b.page, 'not-this-one', GOOD, GOOD, 'st-wrong');
                o.done = await K.change(b.page, pw(un('st')), GOOD, GOOD, 'st-done');
                o.nextOrdinary = await withBrowser((c) => K.login(c, 'index', un('st'), GOOD, 'st-next'));
                return o;
            });
        });
        // A held address: a private page typed signed out, then the flagged account's sign-in; the same unflagged after.
        for (const [who, addr] of [['ho', '/en/management/settings/context'], ['ha', '/en/user/profile']]) await step(`heldAddress.${who}`, async () => {
            const o = {flag: await flagBy(un(who))}, held = at(addr);
            await withBrowser(async (b) => {
                o.typed = await K.go(b.page, held, `${who}-typed`);
                await K.submitLogin(b.page, un(who), pw(un(who)));
                o.divert = await K.look(b.page, `${who}-divert`);
                o.done = await K.change(b.page, pw(un(who)), GOOD, GOOD, `${who}-done`);
            });
            await withBrowser(async (b) => { await K.go(b.page, held, `${who}-control-typed`); await K.submitLogin(b.page, un(who), GOOD); o.ordinary = await K.look(b.page, `${who}-control`); });
            return o;
        });
        // Leaving "Change Password" and "Reset Password" with a box typed and left, nothing pressed: does the browser ask?
        await step('leaveTyped', async () => {
            const o = {};
            await withBrowser(async (b) => {
                const a = await K.askReset(b.page, J, mail('lt'), 'lt-asked'), m = await K.resetMail(mail('lt'), a.since);
                const leave = async (form, name) => {
                    const asked = [], on = (d) => asked.push(d.type());
                    b.page.on('dialog', on);
                    const box = form.locator('input[name="password"]');
                    await box.pressSequentially(GOOD); await box.press('Tab'); await sleep(400);
                    const after = await K.go(b.page, at('/en/login'), name);
                    b.page.off('dialog', on);
                    return {asked: asked.length, after};
                };
                o.form = await K.go(b.page, m.link, 'lt-reset');
                o.leftReset = await leave(K.resetForm(b.page), 'lt-reset-left');
                o.flag = await flagBy(un('lt'));
                o.divert = await K.login(b, J, un('lt'), pw(un('lt')), 'lt-divert');
                o.leftChange = await leave(K.changeForm(b.page), 'lt-change-left');
            });
            return o;
        });
        // "Keep me logged in" ticked: does it outlive the forced change? The session cookie dropped, a page typed.
        await step('keepMeLoggedIn', async () => {
            const o = {flag: await flagBy(un('rk'))};
            const drop = async (b, name) => {
                const all = await b.context.cookies(), keep = all.filter((c) => /remember/i.test(c.name));
                const out = {cookies: all.map((c) => `${c.name.replace(/_[0-9a-f]{40}$/, '_…')}${c.expires > 0 ? ` ${Math.round((c.expires - Date.now() / 1000) / 3600)}h` : ' session'}`)};
                await b.context.clearCookies(); await b.context.addCookies(keep);
                out.after = await K.go(b.page, at('/en/user/profile'), name);
                return out;
            };
            await withBrowser(async (b) => { await K.login(b, J, un('rk'), pw(un('rk')), 'rk-divert', {remember: true}); o.done = await K.change(b.page, pw(un('rk')), GOOD, GOOD, 'rk-done'); o.forced = await drop(b, 'rk-forced-next'); });
            await withBrowser(async (b) => { await K.login(b, J, un('ok'), pw(un('ok')), 'ok-signin', {remember: true}); o.ordinary = await drop(b, 'rk-ordinary-next'); });
            await withBrowser(async (b) => { await K.login(b, J, un('bs'), pw(un('bs')), 'bs-signin', {remember: false}); o.unticked = await drop(b, 'rk-unticked-next'); });
            return o;
        });
}

module.exports = {PARTS, run};
