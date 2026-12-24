// Helpers of k2.js here. Requiring this file runs nothing.
const fs = require('fs');
const path = require('path');
const {spawnSync} = require('child_process');
const {launch, screen, shot, record, idle, tag, outFile} = require('../../../probe');

const REPO = path.resolve(__dirname, '../../../../../../..');
const CLI = path.join(REPO, 'shared/playwright/checks/U01/I07A/cli-request.php');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^https?:\/\/127\.0\.0\.1(:\d+)?/, '');
const pw = (u) => (u === 'admin' ? 'admin' : `${u}${u}`);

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

    /** A screen's request replayed through the app's index.php in the PHP CLI, every PHP message reported. */
    function cli({method = 'GET', path: p, query = '', post, cookies, configFile}) {
        const spec = {root: path.resolve(REPO, app.root), method, path: p, query, post, cookies, host: `127.0.0.1:${app.port}`};
        const r = spawnSync('php', [CLI, JSON.stringify(spec)], {encoding: 'utf8', timeout: 120_000, maxBuffer: 64 * 1024 * 1024,
            env: {...process.env, PKP_CONFIG_FILE: configFile || path.resolve(REPO, app.configFile), TEST_API_KEY: app.testApiKey}});
        const err = String(r.stderr || '').split('\n');
        return {exit: r.status, ended: err.includes('[i07a-cli] end'), html: r.stdout,
            php: err.filter((l) => /^PHP /.test(l)).map((l) => l.replace(/\s+/g, ' ').trim().replace(/ in \/\S*?\/(lib\/pkp\/|classes\/)/, ' in $1'))};
    }
    return {facts, save, browser, settle, snap, look, go, step, fill, press, submitLogin, login, lostForm, askReset, resetMail, pub, resetForm, saveReset, formFacts,
        changeForm, change, gridPanel, wizardUsers, rowLink, userForm, openEdit, flagBox, pressOK, cancel, flag, cli};
}

module.exports = {REPO, T, sleep, flat, strip, pw, toolkit, fs, path, tag, outFile};
