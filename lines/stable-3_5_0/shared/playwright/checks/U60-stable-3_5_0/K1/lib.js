// Helpers of k1.js here (U60 on stable-3_5_0, claim check, chunk K1). Requiring this file runs nothing.
const path = require('path');
const {spawn} = require('child_process');
const kit = require('../../../probe');
const {launch, signIn, screen, shot, record, idle, sql, ownServer} = kit;

const T = 30_000;
const ROOT = path.resolve(__dirname, '../../../../../../..');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? s : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const strip = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/confirm=[^&]+/, 'confirm=…').replace(/key=[^&#]+/, 'key=…');

/** The app's shared lock, held by the script for its seeding and the copy alone. */
function takeLock(app) {
    return new Promise((resolve, reject) => {
        const h = spawn('bin/app-lock.sh', ['shared', app.name, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: ROOT, stdio: ['pipe', 'pipe', 'ignore']});
        h.on('error', reject);
        h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) resolve(() => new Promise((done) => { h.on('exit', () => done()); h.stdin.end(); })); });
    });
}

/** Seed on the fleet, copy it, put the copy's site record in its installed state; then the lock goes. */
async function copyOf(fleet, seed, {config = []} = {}) {
    const give = await takeLock(fleet);
    try {
        const S = await seed(fleet.api);
        const own = await ownServer(fleet, {config});
        const q = (x) => sql(own.app, x);
        q(`delete from site_settings where setting_name in ('title', 'pageHeaderTitleImage', 'about', 'pageFooter', 'privacyStatement', 'disableSharedReviewerStatistics')`);
        q('update site set redirect_context_id = null, min_password_length = 6');
        return {S, own, app: own.app, q};
    } finally { await give(); }
}

/** One part's recorder: numbered-by-name snapshots, facts, steps that never throw, browsers that end with it. */
function bench(app, part) {
    const F = {}, browsers = [];
    const save = () => record(`facts-${part}`, F);
    const snap = async (page, name) => {
        const s = await screen(page).catch((e) => ({url: page.url(), title: null, error: flat(e.message, 200), text: {}, notices: []}));
        record(`${part}-${name}`, s);
        await shot(page, `${part}-${name}`, {viewport: true}).catch(() => {});
        return s;
    };
    const step = async (name, fn) => {
        const t0 = Date.now();
        try { const r = await fn(); F[name] = r === undefined ? 'done' : r; } catch (e) {
            F[name] = {FAILED: flat(e.stack || e.message, 900)};
            console.log(`[k1] ${app.name} ${part} ${name} FAILED ${String(e.message).split('\n')[0].slice(0, 200)}`);
        }
        save();
        console.log(`[k1] ${app.name} ${part} ${name} ${Math.round((Date.now() - t0) / 1000)} s`);
        return F[name];
    };
    /** A browser of its own on `on`; `ev` lists its dialogs, site saves and refusals. */
    const open = async (who, {ctx, password, on = app, locale} = {}) => {
        const b = await launch(on, locale ? {locale} : {});
        browsers.push(b);
        const ev = {dialogs: [], saves: [], bad: []};
        b.page.on('dialog', (d) => { ev.dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); d.accept().catch(() => {}); });
        b.page.on('request', (r) => { if (/\/api\/v1\/site/.test(r.url()) && r.method() !== 'GET') ev.saves.push(`${r.method()}(${r.headers()['x-http-method-override'] || ''}) ${strip(r.url())} ${decodeURIComponent((r.postData() || '').replace(/\+/g, ' ')).slice(0, 500)}`); });
        b.page.on('response', (r) => { if (r.status() >= 400 && !/plugin-gallery-grid/.test(r.url())) ev.bad.push(`${r.status()} ${r.request().method()} ${strip(r.url()).slice(0, 160)}`); });
        if (who) { await signIn(b.page, who, {...(ctx ? {contextPath: ctx} : {}), ...(password ? {password} : {})}); await idle(b.page).catch(() => {}); }
        return {page: b.page, ev, done: async () => { browsers.splice(browsers.indexOf(b), 1); await b.close(); }};
    };
    const visitor = async (who, fn, opts) => { const b = await open(who, opts); try { return await fn(b.page, b.ev); } finally { await b.done(); } };
    return {F, snap, step, open, visitor, closeAll: async () => { for (const b of [...browsers]) await b.close().catch(() => {}); }};
}

// ── Administration › Site Settings ─────────────────────────────────────────────────────────────
const TITLE = '[id="siteConfig-title-control-en"]', REDIRECT = '#siteConfig-redirectContextId-control', MIN = '#siteConfig-minPasswordLength-control';
const STATS = 'input[name="disableSharedReviewerStatistics"]';
async function siteTab(page, app, sub = 'settings', {loc = 'en', top = 'setup'} = {}) {
    await page.goto('about:blank'); // never a same-document hash change
    await page.goto(app.url(`/index.php/index/${loc}/admin/settings`));
    await idle(page);
    await page.locator(`#${top}-button`).first().click().catch(() => {});
    await page.locator(`#${sub}-button`).first().click();
    const panel = page.locator(`[role="tabpanel"]#${sub}`).first();
    await panel.getByRole('button', {name: /^(Save|Enregistrer)$/}).first().waitFor({timeout: T});
    await idle(page); await sleep(300);
    return panel;
}
const readForm = (panel) => panel.evaluate((p) => {
    const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null), vis = (e) => !!e.getClientRects().length;
    return {
        fields: [...p.querySelectorAll('.pkpFormField')].filter(vis).map((f) => {
            const c = f.querySelector('select, input:not([type=submit])');
            return {
                label: txt(f.querySelector('.pkpFormFieldLabel, legend, label')), desc: txt(f.querySelector('.pkpFormField__description')) || undefined,
                control: c ? `${c.tagName.toLowerCase()}:${c.type}` : null, value: c ? (c.type === 'checkbox' ? c.checked : c.value) : null,
                boxes: [...f.querySelectorAll('input[type=checkbox]')].map((b) => `${txt(b.closest('label'))}=${b.checked}`),
                errors: [...f.querySelectorAll('.pkpFieldError')].filter(vis).map(txt),
            };
        }),
        foot: txt(p.querySelector('.pkpFormPage__footer')), save: [...p.querySelectorAll('button')].filter((b) => /^(Save|Enregistrer)$/.test(b.innerText.trim())).map((b) => !b.disabled),
    };
});
const options = (panel) => panel.locator(`${REDIRECT} option`).evaluateAll((os) => os.map((o) => ({v: o.value, t: o.textContent.trim(), sel: o.selected})));
/** "Save" alone is pressed: what went out, what came back, what the tab then shows. */
async function save(page, ev, panel) {
    const from = ev.saves.length;
    const answer = page.waitForResponse((r) => /\/api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET', {timeout: 6000}).catch(() => null);
    await panel.getByRole('button', {name: 'Save', exact: true}).first().click({timeout: 8000});
    const r = await answer;
    const body = r ? await r.json().catch(() => null) : null;
    if (r && r.status() < 300) await panel.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).catch(() => {});
    await sleep(400);
    const f = await readForm(panel);
    return {sent: ev.saves.slice(from), status: r ? r.status() : null, answer: r && r.status() >= 400 ? body : undefined, errors: f.fields.filter((x) => x.errors.length).map((x) => `${x.label} > ${x.errors.join(' / ')}`), foot: f.foot, saveEnabled: f.save};
}
const siteRow = (q) => ({
    redirect_min: q('select redirect_context_id, min_password_length from site'),
    rows: q(`select setting_name || '[' || coalesce(locale, '') || ']=' || coalesce(setting_value, '(null)') from site_settings where setting_name in ('title', 'contactName', 'contactEmail', 'disableSharedReviewerStatistics') order by 1`).split('\n').filter(Boolean),
});
async function setMin(page, ev, app, v) {
    const panel = await siteTab(page, app);
    if (!(await panel.locator(TITLE).inputValue())) await panel.locator(TITLE).fill('K1 Site');
    await panel.locator(MIN).fill(String(v));
    return save(page, ev, panel);
}

// ── public pages and mail ───────────────────────────────────────────────────────────────────────
async function land(page, app, address, name, snap) {
    const r = await page.goto(app.url(address)).catch((e) => ({error: flat(e.message, 200)}));
    await idle(page).catch(() => {});
    const s = await snap(page, name);
    return {asked: address, status: r && r.status ? r.status() : r, url: strip(page.url()), title: s.title, h1: flat(await page.locator('h1').first().innerText().catch(() => null), 100), login: await page.locator('form#login').count()};
}
/** Type into the Login page that is open and press "Login". */
async function typeLogin(page, username, password) {
    await page.locator('form#login input#username').fill(username);
    await page.locator('form#login input#password').evaluate((el) => el.removeAttribute('maxlength'));
    await page.locator('form#login input#password').fill(password);
    await Promise.all([page.waitForNavigation({timeout: T}).catch(() => {}), page.locator('form#login button[type="submit"]').click()]);
    await page.waitForLoadState('load').catch(() => {});
    await idle(page).catch(() => {});
}
/** "Reset Password" asked for on `where`; the email, its link kept apart. */
async function askReset(page, app, email, where = 'index') {
    await page.goto(app.url(`/index.php/${where}/en/login/lostPassword`)); await idle(page);
    const since = new Date();
    await page.locator('input#email').fill(email);
    const [r] = await Promise.all([page.waitForResponse((x) => /requestResetPassword/.test(x.url()), {timeout: T}).catch(() => null), page.locator('form#lostPasswordForm button[type="submit"]').click()]);
    await page.waitForLoadState('load').catch(() => {}); await idle(page).catch(() => {});
    return {since, status: r ? r.status() : null, url: strip(page.url()), text: flat(await page.locator('body').innerText().catch(() => ''), 500)};
}
async function mailTo(app, to, since, timeoutMs = 15_000) {
    const m = await app.mail.find({to, since, timeoutMs}).catch(() => null);
    if (!m) return null;
    const full = await app.mail.fullMessage(m.ID);
    const links = ((full.HTML || '').match(/https?:\/\/[^"'\s<>]+/g) || []).map((x) => x.replace(/&amp;/g, '&'));
    return {subject: full.Subject, from: full.From, text: flat(full.Text, 900), reset: links.find((l) => /resetPassword/.test(l)), html: full.HTML};
}
/** Red reasons a form or page shows now. */
const reasons = async (scope) => [...new Set((await scope.locator('label.error:visible, .error:visible, #formErrors li:visible, .pkp_form_error:visible, .pkpFieldError:visible, .pkp_notification:visible').allInnerTexts()).map((x) => flat(x, 300)).filter(Boolean))];
const twice = async (form, values) => { for (const [n, v] of Object.entries(values)) { const b = form.locator(`input[name="${n}"]`).first(); await b.evaluate((el) => el.removeAttribute('maxlength')); await b.fill(v); } };

// ── the Settings Wizard's "Users" tab ───────────────────────────────────────────────────────────
async function wizardUsers(page, app, id) {
    await page.goto('about:blank');
    await page.goto(app.url(`/index.php/index/en/admin/wizard/${id}`)); await idle(page);
    await page.getByRole('tab', {name: 'Users', exact: true}).first().click();
    const p = page.locator('[role="tabpanel"]:visible').filter({has: page.locator('.pkp_controllers_grid')}).last();
    await p.locator('tr.gridRow').first().waitFor({timeout: T}); await idle(page); await sleep(400);
    return p;
}
async function userForm(page) { const f = page.locator('form#userDetailsForm').last(); await f.waitFor({timeout: T}); await idle(page); await sleep(600); return f; }
async function openAdd(page, app, id) { const p = await wizardUsers(page, app, id); await p.locator('a').filter({hasText: /^\s*Add User\s*$/}).first().click(); return userForm(page); }
async function openEdit(page, app, id, username) {
    const p = await wizardUsers(page, app, id);
    const row = p.locator('tr.gridRow').filter({hasText: username}).first();
    const link = row.locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: /^\s*Edit User\s*$/}).first();
    if (!(await link.isVisible().catch(() => false))) await row.locator('a.show_extras').click();
    await link.click();
    return userForm(page);
}
const pressOK = async (page, form) => { await form.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(1300); await idle(page).catch(() => {}); };

/** "Invite to a role" as the page's manager; the emailed accept link. */
async function invite(app, page, ctxPath, {to, role}) {
    await page.goto(app.url(`/index.php/${ctxPath}/en/management/settings/access`)); await idle(page);
    await page.getByRole('button', {name: 'Invite to a role'}).click();
    await page.getByLabel(/Search for a user by email address/).fill(to);
    await page.getByRole('button', {name: 'Search User', exact: true}).click();
    await page.getByRole('heading', {name: /Enter details/}).waitFor({timeout: T}); await idle(page);
    await page.getByLabel(/^Given Name/).first().fill('Inva');
    const rows = page.getByRole('row').filter({has: page.locator('select[name="userGroupId"]')});
    if (!(await rows.count())) await page.getByRole('button', {name: 'Add Another Role'}).click();
    const row = rows.last();
    await row.locator('select[name="userGroupId"]').selectOption({label: role});
    await row.locator('input[name="dateStart"]').fill(new Date().toISOString().slice(0, 10));
    const ms = row.locator('select[name="masthead"]');
    if (await ms.count()) await ms.selectOption({label: 'Does not appear on the masthead'});
    await page.getByRole('button', {name: 'Save And Continue'}).click();
    const subject = page.getByLabel(/^Subject/);
    await subject.waitFor({timeout: T});
    for (let i = 0; i < 60 && !(await subject.inputValue()); i++) await sleep(250);
    await page.locator('.composer__loadingTemplateMask').waitFor({state: 'detached', timeout: T}).catch(() => {});
    await idle(page);
    const since = new Date();
    await page.getByRole('button', {name: 'Invite user to the role'}).click();
    await page.getByRole('dialog').filter({hasText: 'Invitation Sent'}).waitFor({timeout: T});
    const m = await mailTo(app, to, since, T);
    return ((m.html || '').match(/href=['"]([^'"]*\/invitation\/accept\?[^'"]+)['"]/i) || [])[1].replace(/&amp;/g, '&');
}

module.exports = {kit, T, sleep, flat, strip, copyOf, bench, TITLE, REDIRECT, MIN, STATS, siteTab, readForm, options, save, siteRow, setMin, land, typeLogin, askReset, mailTo, reasons, twice, openAdd, openEdit, pressOK, invite};
