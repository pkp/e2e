// U53 on stable-3_5_0, claim check, chunk K4: the Site Administrator's older grid (Administration › Hosted Journals ›
// "Settings wizard" › "Users"), its "Add User" and "Edit User", the welcome email, "Minimum password length", "Bulk Emails".
// Spec: Actors (the older grid), Fields ("Add User", "Edit User"), Rules 19–24, Side effects (the welcome email, roles given
// or ended), Settings 1 and 2, Cross-feature (sign-in, hosted journals, reviewer search, users report); register A10, A16,
// A17, retired A13; open question td25; notes k, l, m, r, t, td11, td12, td15. Grown from main's
// shared/playwright/checks/U53/K3/k3.js. Every part seeds its own scratch contexts (tag u53vk4…); `site` changes the two
// site settings on a copy of the install (the kit's ownServer()), so nothing site-wide changes on the fleet.
//
// PART=… (default all, in this order):
//   grid     nav: the path from Administration, the heading, the search form, columns; sizes: lists of 10, 11, 25 and 26
//            users, "Items per page", the page links, and a journal whose own "Items per page" is 5
//   access   the wizard's address by one account per level, signed out, and by the Site Administrator with no role there
//   add      add1: "Add User" step 1, every refusal, "Suggest", Generate Password; order: "Homepage URL" before the others;
//            gen: a refused "OK" with Generate Password ticked; waysAdd: ten ways out; td12, leave2: step 2 left unsaved;
//            add2, round: a welcome email, every box filled and read back on "Edit User", the reviewer search; add3; add4
//   edit     edit: roles, passwords, sessions, own row; gossip: "Editorial Notes" at every end; masth: the masthead boxes;
//            refuseEdit: the refusals; waysEdit: ten ways out; a17: a role ended, the grid's refresh in the same second and later
//   rows     mknv, rows, acts: the row actions; admin2: a second Site Administrator's row, and their own; impers
//   site     bulk, minpw (td25): both ends of the two site settings, on ownServer()
//   list     a second Site Administrator's row on the Users & Roles list: "Disable User", "Enable User"
//   lang     "Given Name" on a journal whose own primary language is French, the site's being English
//   xfeat    the tabs, the roles page, the users report, the "User Created" template changed and mailed
//
// Run (per app, twice, PROBE_RUN=s1 then s2; bin/par.sh takes the parts side by side). The script takes the app's shared
// lock itself and gives it up between steps every HOLD seconds, so it is not run under bin/app-lock.sh:
//   PKP_E2E_LINE=stable-3_5_0 PART=add PROBE_RUN=s1 PROBE_FEATURE=U53-stable-3_5_0 PROBE_AGENT=ccK4 \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U53-stable-3_5_0/K4/k4.js
// STEPS=a,b narrows a part to some of its steps (under a PROBE_RUN of its own: it rewrites the facts file). The flag of "Change Password" across four saves of "Edit User" is main's
// kept shared/playwright/checks/U53/I28/i28.js, PHASES=edit, unchanged; the reason kept across disable, enable, disable on
// this grid is K2/k2.js, PART=enable. No file is passed between scripts.
// Facts: k4-<part>-<run>-<app>.json; snapshots <part>-<label>-<run>-<app>.json. Records, asserts nothing.
const {spawn} = require('child_process');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, settled, tag, sql, ownServer} = require('../../../probe');
const {ManageEmailsPage} = require('../../../pages/EmailsPages.js');

const PARTS = {
    grid: ['nav', 'sizes'],
    access: ['access'],
    add: ['add1', 'order', 'gen', 'waysAdd', 'td12', 'leave2', 'add2', 'round', 'add3', 'add4'],
    edit: ['edit', 'gossip', 'masth', 'refuseEdit', 'waysEdit', 'a17'],
    rows: ['mknv', 'rows', 'acts', 'admin2', 'impers'],
    site: ['bulk', 'minpw'],
    xfeat: ['xfeat', 'template'],
    lang: ['lang'],
    list: ['list'],
};
let PART = '', STEPS = [];
const on = (s) => STEPS.includes(s);

// ---- the lock ------------------------------------------------------------------------------------------------------
const HOLD = 150;
let holder = null, heldSince = 0, lockApp = null, free = false;
const take = () => new Promise((resolve, reject) => {
    if (holder || free) return resolve();
    const h = spawn('bin/app-lock.sh', ['shared', lockApp, '--', 'bash', '-c', 'echo HELD; cat >/dev/null'], {cwd: path.resolve(__dirname, '../../../../../../..'), stdio: ['pipe', 'pipe', 'ignore']});
    h.on('error', reject);
    h.stdout.on('data', (d) => { if (/HELD/.test(String(d))) { holder = h; heldSince = Date.now(); resolve(); } });
});
const give = () => new Promise((resolve) => { if (!holder) return resolve(); const h = holder; holder = null; h.on('exit', () => resolve()); h.stdin.end(); });
const breathe = async () => { if (holder && Date.now() - heldSince > HOLD * 1000) { await give(); await take(); } };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const T = 20_000;
const flat = (s, n = 4000) => (s || '').replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const log = (...a) => console.log('[k4]', new Date().toISOString().slice(11, 19), ...a);
const mail = (u) => `${u}@mail.test`;

let CUR = 'init', ANSWER = false;
const CRASH = {};
const DIALOGS = [];
function watch(page) {
    page.on('response', (r) => { if (r.status() >= 500) (CRASH[CUR] = CRASH[CUR] || []).push(`server ${r.status()} ${r.request().method()} ${r.url().replace(/^https?:\/\/[^/]+/, '').slice(0, 200)}`); });
    page.on('pageerror', (e) => { (CRASH[CUR] = CRASH[CUR] || []).push(`script ${String(e.message || e).slice(0, 200)}`); });
    page.on('dialog', (d) => { DIALOGS.push({phase: CUR, type: d.type(), message: d.message()}); d.type() === 'beforeunload' || ANSWER ? d.accept().catch(() => {}) : d.dismiss().catch(() => {}); });
    return page;
}
async function snap(page, label, extra = {}) {
    const name = `${PART}-${label}`;
    let s;
    try { s = await screen(page); } catch (e) { s = {url: page.url(), text: {}, notices: [], error: String(e.message).slice(0, 300)}; }
    Object.assign(s, extra);
    record(name, s);
    await shot(page, name).catch(() => {});
    return s;
}
async function notices(page) {
    return (await page.locator('.pkp_notification:visible, .ui-pnotify:visible, [role="alert"]:visible, [role="status"]:visible, [class*="pnotify"]:visible, .pkpNotification:visible')
        .allInnerTexts().catch(() => [])).map((x) => flat(x, 300)).filter(Boolean);
}

// ── the wizard and its grid ─────────────────────────────────────────────────
async function openWizardUsers(page, app, ctxId) {
    await page.goto(app.url(`/index.php/index/en/admin/wizard/${ctxId}`));
    await idle(page);
    const tab = page.getByRole('tab', {name: 'Users', exact: true}).first();
    await tab.waitFor({timeout: T});
    await tab.click();
    const panel = gridPanel(page);
    await panel.locator('tr.gridRow').first().waitFor({timeout: T});
    await idle(page); await sleep(400);
    return panel;
}
function gridPanel(page) { return page.locator('[role="tabpanel"]:visible').filter({has: page.locator('.pkp_controllers_grid')}).last(); }
async function gridRows(scope) {
    return scope.locator('tr.gridRow').evaluateAll((rows) => rows.filter((r) => r.offsetParent !== null).map((r) => ({
        cells: [...r.querySelectorAll('td')].map((td) => td.innerText.replace(/\s+/g, ' ').trim()),
        arrow: r.querySelector('a.show_extras') ? {text: r.querySelector('a.show_extras').innerText.trim(), title: r.querySelector('a.show_extras').getAttribute('title'), aria: r.querySelector('a.show_extras').getAttribute('aria-label')} : null,
    })));
}
async function gridFacts(scope) {
    return scope.evaluate((p) => {
        const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const grid = p.querySelector('.pkp_controllers_grid') || p;
        const order = [...grid.querySelectorAll('h4, .header, a, table, .gridPaging, .pkp_linkActions, .pkp_controller_grid_paging, [class*="paging"]')]
            .filter((e) => e.offsetParent !== null).map((e) => `${e.tagName.toLowerCase()}.${(e.className || '').toString().split(' ')[0]}:${txt(e).slice(0, 60)}`);
        return {
            title: [...grid.querySelectorAll('.header h4, h4')].map(txt),
            headerLinks: [...grid.querySelectorAll('.header a, .actions a')].filter((e) => e.offsetParent !== null).map(txt),
            columns: [...grid.querySelectorAll('th')].filter((e) => e.offsetParent !== null).map(txt),
            paging: [...grid.querySelectorAll('.gridPaging, [class*="paging"]')].filter((e) => e.offsetParent !== null).map(txt),
            orderSample: order.slice(0, 20).concat(order.slice(-12)),
            text: txt(grid).slice(0, 1500),
        };
    }).catch((e) => ({error: String(e.message)}));
}
async function openFilter(scope) {
    const f = scope.locator('form.filter').first();
    if (!(await f.locator('input[name="search"]').isVisible().catch(() => false))) {
        await scope.locator('a').filter({hasText: /^\s*Search\s*$/}).first().click();
        await f.locator('input[name="search"]').waitFor({state: 'visible', timeout: T});
    }
    return f;
}
async function filterRun(page, scope, {search = '', noRole = false}) {
    const f = await openFilter(scope);
    await f.locator('input[name="search"]').fill(search);
    await f.locator('select[name="userGroup"]').selectOption({index: 0});
    await f.locator('input[name="includeNoRole"]').setChecked(noRole);
    await f.getByRole('button', {name: 'Search'}).click();
    await idle(page); await sleep(700);
    return (await gridRows(scope)).map((r) => r.cells.slice(0, 5).join(' | '));
}
async function openRow(page, scope, rowText) {
    const row = scope.locator('tr.gridRow').filter({hasText: rowText}).first();
    if (!(await row.count())) return null;
    const arrow = row.locator('a.show_extras');
    if (await arrow.count()) {
        await arrow.click();
        await row.locator('xpath=following-sibling::tr[1]').getByRole('link').first().waitFor({timeout: 5000}).catch(() => {});
    }
    return row;
}
async function rowActions(page, scope, rowText) {
    const row = scope.locator('tr.gridRow').filter({hasText: rowText}).first();
    if (!(await row.count())) return {present: false};
    const a = row.locator('a.show_extras, a.hide_extras').first();
    const arrow = (await a.count()) ? await a.evaluate((e) => ({text: e.innerText.trim(), title: e.getAttribute('title'), cls: e.className})) : null;
    if (!arrow) return {present: true, arrow: null, links: []};
    if (/show_extras/.test(arrow.cls)) await a.click();
    const next = row.locator('xpath=following-sibling::tr[1]');
    await next.locator('a').first().waitFor({timeout: 5000}).catch(() => {});
    const links = (await next.locator('a').allInnerTexts()).map((t) => flat(t)).filter(Boolean);
    return {present: true, arrow, links, cells: (await row.locator('td').allInnerTexts()).map((c) => flat(c, 100))};
}
async function rowLink(page, scope, rowText, name) {
    const row = scope.locator('tr.gridRow').filter({hasText: rowText}).first();
    const next = row.locator('xpath=following-sibling::tr[1]');
    const link = next.locator('a').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).first();
    if (!(await link.isVisible().catch(() => false))) await row.locator('a.show_extras').click();
    await link.click();
}

// ── legacy windows ──────────────────────────────────────────────────────────
async function formWindow(page, sel = 'form#userDetailsForm') {
    const form = page.locator(sel).last();
    await form.waitFor({timeout: T});
    await idle(page); await sleep(500);
    return form;
}
function dlgOf(page, form) { return page.getByRole('dialog').filter({has: form}).last(); }
async function formFacts(scope) {
    return scope.evaluate((f) => {
        const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const vis = (e) => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length));
        const lab = (el) => {
            const l = (el.id && f.querySelector(`label[for="${CSS.escape(el.id)}"]`)) || el.closest('label');
            return txt(l);
        };
        const sectionOf = (el) => { const s = el.closest('.section, fieldset'); const lg = s && s.querySelector('legend, .label'); return txt(lg); };
        return {
            headings: [...f.querySelectorAll('h1,h2,h3,h4,legend')].filter(vis).map(txt),
            inputs: [...f.querySelectorAll('input:not([type=hidden]), select, textarea')].map((el) => ({
                name: el.name, type: el.type, label: lab(el), section: sectionOf(el), visible: vis(el), disabled: el.disabled,
                checked: el.type === 'checkbox' ? el.checked : undefined, value: el.type === 'password' || el.type === 'text' || el.type === 'email' ? el.value : undefined,
                maxlength: el.getAttribute('maxlength'), required: el.required || el.classList.contains('required') || null,
            })),
            descriptions: [...f.querySelectorAll('.description, .sub_label, label.sub_label, .pkp_help')].filter(vis).map(txt).filter(Boolean),
            links: [...f.querySelectorAll('a')].filter(vis).map(txt).filter(Boolean),
            buttons: [...f.querySelectorAll('button, input[type=submit]')].filter(vis).map((b) => txt(b) || b.value).filter(Boolean),
            errors: [...f.querySelectorAll('.error, label.error, #formErrors, .pkp_form_error, .formError, [class*="Error"]')].filter(vis).map(txt).filter(Boolean),
            text: txt(f).slice(0, 3000),
        };
    }).catch((e) => ({error: String(e.message)}));
}
async function closeDialog(page, dlg) {
    const c = dlg.getByRole('button', {name: /^Close/}).first();
    if (await c.count()) await c.click(); else await page.keyboard.press('Escape');
    await dlg.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await sleep(700);
}
async function cancelForm(page, form) {
    const c = form.getByRole('link', {name: 'Cancel', exact: true}).or(form.getByRole('button', {name: 'Cancel', exact: true}));
    await c.first().click();
    await form.waitFor({state: 'hidden', timeout: T}).catch(() => {});
    await sleep(700);
}
async function tryLogin(page, app, ctx, username, password, name) {
    await signOut(page).catch(() => {});
    await page.goto(app.url(`/index.php/${ctx}/en/login`));
    await page.locator('input#username').fill(username);
    await page.locator('input#password').evaluate((el) => el.removeAttribute('maxlength'));
    await page.locator('input#password').fill(password);
    await Promise.all([page.waitForLoadState('load'), page.locator('form#login button[type="submit"]').click()]);
    await page.waitForURL(() => true, {timeout: 3000}).catch(() => {});
    await idle(page).catch(() => {});
    const s = await snap(page, name);
    return {url: page.url().replace(/^https?:\/\/[^/]+/, ''), h1: flat(await page.locator('h1').first().innerText().catch(() => ''), 120), main: flat(s.text && s.text.main, 500),
        messages: (await page.locator('.pkp_form_error, .cmp_notification, [role="alert"]').allInnerTexts().catch(() => [])).map((m) => flat(m, 300))};
}
async function mailOf(app, to, {contains, timeoutMs = 15000} = {}) {
    try {
        const msg = await app.mail.find({to, contains, timeoutMs});
        const full = await app.mail.fullMessage(msg.ID);
        return {count: await app.mail.count({to}), from: full.From, to: full.To, replyTo: full.ReplyTo, subject: full.Subject, text: flat(full.Text, 1500)};
    } catch (e) { return {count: await app.mail.count({to}).catch(() => null), none: String(e.message).slice(0, 200)}; }
}

// Fill "Add User" step 1.
async function fillStep1(form, v) {
    if (v.given !== undefined) await form.locator('input[name="givenName[en]"]').fill(v.given);
    if (v.family !== undefined) await form.locator('input[name="familyName[en]"]').fill(v.family);
    if (v.username !== undefined) await form.locator('input[name="username"]').fill(v.username);
    if (v.email !== undefined) await form.locator('input[name="email"]').fill(v.email);
    if (v.password !== undefined) { await form.locator('input[name="password"]').fill(v.password); await form.locator('input[name="password2"]').fill(v.password2 !== undefined ? v.password2 : v.password); }
}
async function pressOK(page, form) {
    await form.getByRole('button', {name: 'OK', exact: true}).click();
    await sleep(1200); await idle(page);
}
async function openAddUser(page, panel) {
    await panel.locator('a').filter({hasText: /^\s*Add User\s*$/}).first().click();
    return formWindow(page);
}

// ---- additions of this chunk ---------------------------------------------------------------------------------------
const asked = (from) => DIALOGS.slice(from).map((d) => `${d.type}: ${d.message}`);
/** Role and masthead boxes of "Edit User" or step 2. */
const boxes = (form) => form.evaluate((f) => {
    const read = (n) => [...f.querySelectorAll(`input[name="${n}"]`)].map((e) => ({label: ((e.closest('label') || f.querySelector(`label[for="${CSS.escape(e.id)}"]`) || {}).innerText || '').trim(), checked: e.checked, disabled: e.disabled}));
    const r = read('userGroupIds[]'), m = read('mastheadUserGroupIds[]');
    return {n: r.length, roles: r.filter((x) => x.checked).map((x) => x.label), mastheadUnticked: m.filter((x) => !x.checked).map((x) => x.label), mastheadLocked: m.filter((x) => x.disabled).map((x) => `${x.label}${x.checked ? ' [x]' : ' [ ]'}`), labels: r.map((x) => x.label)};
});
async function boxOf(form, name, label) {
    const i = await form.locator(`input[name="${name}"]`).evaluateAll((els, l) => els.findIndex((e) => ((e.closest('label') || {}).innerText || '').trim() === l), label);
    if (i < 0) throw new Error(`no box ${name} "${label}"`);
    return form.locator(`input[name="${name}"]`).nth(i);
}
const roleBox = (form, label) => boxOf(form, 'userGroupIds[]', label);
const mastBox = (form, label) => boxOf(form, 'mastheadUserGroupIds[]', label);
/** The rich boxes of a legacy form: type into one, read them all. */
async function rich(page, form, name, text) {
    const id = await form.locator(`textarea[name="${name}"]`).first().getAttribute('id');
    await page.waitForFunction((i) => window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized, id, {timeout: T});
    if (text === undefined) return page.evaluate((i) => window.tinymce.get(i).getContent({format: 'text'}).trim(), id);
    await page.evaluate((i) => window.tinymce.get(i).focus(), id); await sleep(300); // a click is covered by the French twin of the box above
    await page.keyboard.press('Control+A'); await page.keyboard.type(text);
    return text;
}
async function editUser(page, app, id, email, {noRole = false} = {}) {
    const panel = await openWizardUsers(page, app, id);
    if (noRole) await filterRun(page, panel, {search: email.split('@')[0], noRole: true});
    await rowLink(page, panel, email, 'Edit User');
    const form = await formWindow(page); await sleep(700);
    return form;
}
const rowsOf = async (page, key) => (await gridRows(gridPanel(page))).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(key));
const uid = (app, username) => sql(app, `select user_id from users where username='${username}'`).trim();
/** The roles page of Users & Roles: role, dates, masthead choice. */
async function rolesPage(page, app, ctx, username, name) {
    await page.goto(app.url(`/index.php/${ctx}/en/management/settings/user/${uid(app, username)}`)); await page.locator('main tbody tr').first().waitFor({timeout: T}); await idle(page); await sleep(500);
    await snap(page, name);
    return page.locator('main tbody tr').evaluateAll((rs) => rs.map((r) => { const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const c = [...r.cells], s = r.querySelector('select'); return [f(c[0]?.innerText), f(c[1]?.innerText), f(c[2]?.innerText), s ? s.options[s.selectedIndex]?.text : f(c[3]?.innerText), f(c[c.length - 1]?.innerText)].join(' | '); }));
}
/** Ten ways out of a user window with a changed box, the caret in the box or out of it. */
async function ways(page, app, id, open, name) {
    const R = {};
    for (const [way, caret] of [['cancel', 'in'], ['cancel', 'out'], ['close', 'in'], ['close', 'out'], ['escape', 'in'], ['escape', 'out'], ['goto', 'in'], ['goto', 'out'], ['reload', 'out'], ['back', 'out']]) {
        await breathe();
        if (way === 'back') { await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); }
        const form = await open();
        const dlg = dlgOf(page, form), box = form.locator('input[name="familyName[en]"]');
        await box.click(); await page.keyboard.press('End'); await page.keyboard.type('Zz');
        if (caret === 'out') { await form.locator('input[name="email"]').click(); await sleep(300); }
        const from = DIALOGS.length, o = {};
        if (way === 'cancel') await cancelForm(page, form);
        if (way === 'close') await closeDialog(page, dlg);
        if (way === 'escape') { await page.keyboard.press('Escape'); await sleep(1500); }
        if (way === 'goto') { await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); }
        if (way === 'reload') { await page.reload(); await idle(page); }
        if (way === 'back') { await page.goBack().catch((e) => { o.backError = flat(e.message, 100); }); await sleep(1500); await idle(page).catch(() => {}); o.url = rel(page.url()); o.windowAfterFirst = await form.isVisible().catch(() => false); if (o.windowAfterFirst) { await page.goBack().catch((e) => { o.backError = flat(e.message, 100); }); await sleep(1500); await idle(page).catch(() => {}); o.url2 = rel(page.url()); } }
        o.asked = asked(from); o.open = await form.isVisible().catch(() => false);
        if (o.open) { o.value = await box.inputValue(); await snap(page, `${name}-${way}-${caret}-refused`); }
        if (o.open && (way === 'close' || way === 'escape')) {
            const f2 = DIALOGS.length; ANSWER = true;
            if (way === 'close') await closeDialog(page, dlg); else { await page.keyboard.press('Escape'); await sleep(1500); }
            ANSWER = false; o.accepted = {asked: asked(f2), open: await form.isVisible().catch(() => false)};
        }
        R[`${way}, caret ${caret}`] = o;
    }
    return R;
}
/** The grid's own refresh of one row after a save: when it was answered, what the row then reads. */
async function refreshed(page, key, press, delay = 0) {
    const o = {delay};
    if (delay) await page.route(/fetch-row/, async (route) => { await sleep(delay); await route.continue().catch(() => {}); });
    const w = page.waitForResponse((r) => /fetch-row/.test(r.url()), {timeout: T}).catch(() => null);
    await press();
    const r = await w;
    o.refresh = r ? new Date((await r.allHeaders()).date).toISOString().slice(11, 19) : 'no fetch-row';
    await idle(page); await sleep(300);
    o.row = await rowsOf(page, key); await sleep(2500); o.rowLater = await rowsOf(page, key);
    o.afterSearch = (await filterRun(page, gridPanel(page), {})).filter((x) => x.includes(key));
    if (delay) await page.unroute(/fetch-row/);
    return o;
}

async function gridEmail(page, panel, email, text) {
    await rowLink(page, panel, email, 'Email');
    const ef = page.locator('#sendEmailForm').last();
    await ef.waitFor({timeout: T}); await idle(page);
    await page.waitForFunction(() => ((window.tinymce && window.tinymce.get()) || []).some((e) => /^message/.test(e.id) && e.initialized), undefined, {timeout: T}).catch(() => {});
    await ef.locator('input[name="subject"]').fill(text);
    await ef.frameLocator('iframe').first().locator('body').click();
    await page.keyboard.type(text);
    await ef.getByRole('button', {name: 'Send Email'}).click();
    await sleep(1500); await idle(page);
}

// ---- the seeds, one set per part -----------------------------------------------------------------------------------
async function seed(app, t) {
    const isOjs = app.name === 'ojs', isOps = app.name === 'ops', C = `${t}c`;
    const secSpec = isOjs ? {sections: [{abbrev: 'ART', title: 'Articles'}]} : isOps ? {sections: [{abbrev: 'PRE', title: 'Preprints', wordCount: 0}]} : {};
    const u = (k, g, f, roles, extra = {}) => ({username: `${t}${k}`, givenName: g, familyName: f, roles, ...extra});
    const REVK = isOps ? [] : ['externalReviewer'];
    const st = {t, C, nameC: `K4 Journal ${t}`};
    if (PART === 'edit' && !isOps) {
        const o = await app.api.createContext({tag: `${t}o`, context: {name: `K4 Other ${t}`, acronym: 'K4O'}, ...secSpec, users: [u('rvo', 'Olga', 'Kelsewhere', REVK), {username: 'admin', roles: REVK}]});
        st.idO = o.contextId;
    }
    const base = [u('mgr', 'Mona', 'Kmanager', ['manager']), u('au', 'Ava', 'Kauthor', ['author'])];
    const more = {
        grid: [u('se', 'Sid', 'Ksection', ['sectionEditor'])],
        access: [u('se', 'Sid', 'Ksection', ['sectionEditor']), u('rd', 'Rae', 'Kreader', ['reader']), ...(isOps ? [] : [u('ed', 'Eda', 'Keditor', ['editor']), u('pe', 'Pat', 'Kproduction', ['productionEditor']), u('ce', 'Cem', 'Kcopy', ['copyeditor']), u('rv', 'Rowan', 'Kreviewer', REVK)]), ...(isOjs ? [u('sm', 'Sue', 'Ksubscription', ['subscriptionManager'])] : [])],
        add: [u('sb', 'Sam', 'Ksubmitter', ['author'])],
        edit: [u('x', 'Xander', 'Ktarget', ['author']), u('wy', 'Wyn', 'Kways', ['author']), u('ax', 'Axel', 'Kstale', ['author']), u('mo', 'Mo', 'Kmasthead', ['author', 'sectionEditor'], {masthead: {author: false}}),
            ...[1, 2, 3, 4, 5, 6].map((i) => u(`r${i}`, 'Remo', `Kremoved${i}`, ['author'])),
            ...(isOps ? [] : [u('rv', 'Rowan', 'Kreviewer', REVK), u('rvp', 'Piet', 'Kpast', ['author'], {pastRoles: [{role: 'externalReviewer'}]}), {username: `${t}rvo`, roles: ['author']}])],
        rows: [u('x', 'Xander', 'Ktarget', ['author']), u('dz', 'Dora', 'Kdisabled', ['author'], {disabled: true}), u('em', 'Emma', 'Kemail', ['author']), u('ds', 'Dean', 'Kdisable', ['author']), u('cm', 'Cora', 'Kremove', ['author']),
            u('mg1', 'Merle', 'Ksource', ['author']), u('mg2', 'Mia', 'Kchosen', ['author']), u('lg', 'Liam', 'Kloginas', ['manager']), u('sa', 'Saul', 'Kadmin', ['manager'])],
        site: [], xfeat: [], lang: [], list: [u('sa', 'Saul', 'Kadmin', ['manager'])],
    }[PART];
    const ctx = await app.api.createContext({tag: C, context: {name: st.nameC, acronym: 'K4C', contactName: 'Kay Contact', contactEmail: `contact${t}@mail.test`, supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, ...secSpec, users: [...base, ...more]});
    st.idC = ctx.contextId; st.ids = {};
    for (const x of ctx.users) st.ids[x.username.replace(t, '')] = x.id;
    if (PART === 'grid') {
        st.sizes = {};
        const many = (k, n) => Array.from({length: n}, (_, i) => ({username: `${t}${k}${String(i + 1).padStart(2, '0')}`, givenName: `Page${i + 1}`, familyName: 'Kpaging', roles: ['author']}));
        for (const [k, total, extra] of [['n10', 10], ['n11', 11], ['n25', 25], ['n26', 26], ['own5', 7, {itemsPerPage: 5}]]) {
            const c = await app.api.createContext({tag: `${t}${k}`, context: {name: `K4 ${k} ${t}`, acronym: 'K4N'}, ...(extra || {}), ...secSpec, users: many(k, total - 1)});
            st.sizes[k] = c.contextId;
        }
    }
    if (PART === 'lang') st.idF = (await app.api.createContext({tag: `${t}f`, context: {name: {en: `K4 French ${t}`, fr_CA: `K4 Francais ${t}`}, acronym: 'K4F', primaryLocale: 'fr_CA', supportedLocales: ['fr_CA', 'en'], supportedFormLocales: ['fr_CA', 'en']}, ...secSpec, users: []})).contextId;
    if (PART === 'add' && !isOps) st.s2 = (await app.api.createSubmission({tag: `${t}s2`, context: C, submitter: `${t}sb`, title: `K4 in review ${t}`, decisions: ['sendExternalReview']})).submissionId;
    st.levels = ['mgr', ...(isOps ? [] : ['ed', 'pe']), 'se', ...(isOps ? [] : ['ce', 'rv']), 'au', 'rd', ...(isOjs ? ['sm'] : []), 'anon'];
    record(`seed-${PART}`, st);
    return st;
}

// ---------------------------------------------------------------------------
async function runPart(fleet) {
    let app = fleet;
    const isOjs = app.name === 'ojs', isOmp = app.name === 'omp', isOps = app.name === 'ops';
    const SE = isOjs ? 'Section editor' : isOmp ? 'Series editor' : 'Moderator';
    const REV = isOjs ? 'Reviewer' : isOmp ? 'External Reviewer' : null;
    const F = {app: app.name, run: process.env.PROBE_RUN || null, part: PART, errors: []};
    for (const k of Object.keys(CRASH)) delete CRASH[k];
    DIALOGS.length = 0;
    const step = async (name, fn) => {
        await breathe();
        CUR = `${app.name}:${name}`; ANSWER = false;
        log(app.name, PART, 'step', name);
        F[name] = {};
        try { await fn(F[name]); } catch (e) { F.errors.push({step: name, error: String(e.message || e).slice(0, 500)}); log(app.name, 'ERROR', name, String(e.stack || e).slice(0, 700)); await snap(page, `failed-${name}`).catch(() => {}); }
        F[name].crashes = (CRASH[CUR] || []).filter((x) => !/plugin-gallery-grid/.test(x));
        F[name].dialogs = DIALOGS.filter((d) => d.phase === CUR);
        record(`k4-${PART}`, F);
    };
    const t = tag('u53vk4');
    const st = await seed(app, t), C = st.C, saveSt = () => {};
    F.t = t; log(app.name, PART, 'seeded', t);
    const U = (k) => `${t}${k}`, E = (k) => mail(U(k)), PW = (k) => `Pw-${k}-${t}`.slice(0, 30);
    let own = null;
    if (PART === 'site') { own = await ownServer(app, {config: []}); app = own.app; free = true; await give(); }
    const {page, close} = await launch(app);
    watch(page);
    const OPEN = [];
    const extra = async () => { const x = await launch(app); watch(x.page); OPEN.push(x); return x; };
    const asAdmin = () => signIn(page, 'admin');
    try {
        if (on('nav')) await step('nav', async (R) => {
            await signIn(page, 'admin');
            await page.goto(app.url('/index.php/index/en/admin'));
            await idle(page);
            await snap(page, 'n01-admin');
            R.adminLinks = (await page.locator('main a').allInnerTexts()).map((x) => flat(x, 60)).filter(Boolean).slice(0, 30);
            await page.getByRole('link', {name: /Hosted (Journals|Presses|Servers)/}).first().click();
            await page.waitForURL(/admin\/contexts/, {timeout: T});
            await idle(page); await sleep(500);
            await snap(page, 'n02-hosted');
            R.hostedHeading = flat(await page.locator('main h1, main h2, main h3, main h4').first().innerText().catch(() => ''), 80);
            const row = page.locator('tr.gridRow').filter({hasText: `K4 Journal ${t}`}).first();
            const arrow = row.locator('a.show_extras');
            R.hostedArrow = await arrow.evaluate((e) => ({text: e.innerText.trim(), title: e.getAttribute('title')})).catch(() => null);
            await arrow.click();
            const nxt = row.locator('xpath=following-sibling::tr[1]');
            await nxt.getByRole('link').first().waitFor({timeout: T});
            R.hostedRowLinks = (await nxt.getByRole('link').allInnerTexts()).map((x) => flat(x, 60));
            await snap(page, 'n03-hosted-row-open');
            await loc(page, 'Hosted Journals: a row\'s "Settings wizard" link', nxt.getByRole('link', {name: 'Settings wizard', exact: true}));
            await nxt.getByRole('link', {name: 'Settings wizard', exact: true}).click();
            await page.waitForURL(/admin\/wizard/, {timeout: T});
            await idle(page); await sleep(500);
            R.wizardUrl = page.url().replace(/^https?:\/\/[^/]+/, '');
            R.wizardH1 = flat(await page.locator('main h1, h1').first().innerText().catch(() => ''), 120);
            R.tabs = (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 60));
            await snap(page, 'n04-wizard');
            await page.getByRole('tab', {name: 'Users', exact: true}).first().click();
            const panel = gridPanel(page);
            await panel.locator('tr.gridRow').first().waitFor({timeout: T});
            await idle(page); await sleep(500);
            await snap(page, 'n05-wizard-users');
            await loc(page, 'Wizard Users tab: the grid panel', panel);
            await loc(page, 'Wizard Users grid: "Add User"', panel.getByRole('link', {name: 'Add User', exact: true}));
            R.grid = await gridFacts(panel);
            R.rows = (await gridRows(panel)).map((r) => ({cells: r.cells.slice(0, 5).join(' | '), arrow: r.arrow}));
            R.filterHidden = !(await panel.locator('form.filter input[name="search"]').isVisible().catch(() => false));
            await openFilter(panel);
            R.filterForm = flat(await panel.locator('form.filter').first().innerText(), 1500);
            await snap(page, 'n06-wizard-users-filter');
            // "Add User" above, paging below: compare positions
            R.positions = await panel.evaluate((p) => {
                const box = (e) => (e ? Math.round(e.getBoundingClientRect().top) : null);
                const add = [...p.querySelectorAll('a')].find((a) => a.innerText.trim() === 'Add User');
                const tbl = p.querySelector('table');
                const pg = [...p.querySelectorAll('.gridPaging, [class*="paging"], .pkp_linkaction_moreItems')].find((e) => e.offsetParent !== null);
                return {addUser: box(add), table: box(tbl), tableBottom: tbl ? Math.round(tbl.getBoundingClientRect().bottom) : null, paging: box(pg), pagingText: pg ? pg.innerText.replace(/\s+/g, ' ').trim() : null};
            });
            await loc(page, 'Wizard Users grid: the paging line', panel.locator('.gridPaging'));
        });

        // ── sizes: "Items per page" and the page links at their edges ─────────
        if (on('sizes')) await step('sizes', async (R) => {
            await signIn(page, 'admin');
            const read = async (p) => ({rows: (await gridRows(p)).length, under: flat((await p.locator('.gridPaging:visible').allInnerTexts())[0], 160), links: (await p.locator('.gridPaging a:visible').allInnerTexts()).map((x) => flat(x, 10)), select: await p.locator('.gridPaging select').evaluateAll((s) => s.map((x) => ({shown: x.offsetParent !== null, value: x.value, options: [...x.options].map((o) => o.text)})))});
            for (const k of ['n10', 'n11', 'n25', 'n26', 'own5']) {
                const p = await openWizardUsers(page, app, st.sizes[k]);
                R[k] = {open: await read(p)}; await snap(page, `size-${k}`);
                if (k === 'n11') {
                    await p.locator('.gridPaging select').selectOption({label: '10'}); await idle(page); await sleep(1000);
                    R[k].ten = await read(gridPanel(page)); await snap(page, 'size-n11-ten');
                    await gridPanel(page).locator('.gridPaging a').filter({hasText: /^\s*2\s*$/}).first().click(); await idle(page); await sleep(1000);
                    R[k].tenPage2 = await read(gridPanel(page));
                    R[k].tenReload = await read(await openWizardUsers(page, app, st.sizes[k]));
                }
                if (k === 'n26') { await p.locator('.gridPaging a').filter({hasText: /^\s*2\s*$/}).first().click(); await idle(page); await sleep(1000); R[k].page2 = await read(gridPanel(page)); }
            }
        });

        // ── access: the wizard's address by one account per level ─────────────
        if (on('access')) await step('access', async (R) => {
            const P = [['wizard', `/index.php/index/en/admin/wizard/${st.idC}`], ['wizardCtx', `/index.php/${C}/en/admin/wizard/${st.idC}`], ['contexts', '/index.php/index/en/admin/contexts']];
            for (const k of st.levels) {
                await signOut(page).catch(() => {});
                if (k !== 'anon') await signIn(page, U(k), {contextPath: C});
                R[k] = {};
                if (k !== 'anon') {
                    await page.goto(app.url(`/index.php/${C}/en/dashboard/mySubmissions`)); await idle(page).catch(() => {});
                    R[k].menuAdministration = await page.locator('a, button').filter({hasText: /^\s*Administration\s*$/}).count();
                }
                for (const [n, p] of P) {
                    await page.goto(app.url(p)).catch(() => null); await idle(page).catch(() => {});
                    const s = await snap(page, `a-${k}-${n}`);
                    R[k][n] = {url: rel(page.url()), h1: flat(await page.locator('h1').first().innerText().catch(() => ''), 100), says: /The current role does not have access to this operation\./.test((s.text && s.text.main) || ''), usersTab: await page.getByRole('tab', {name: 'Users', exact: true}).count()};
                }
            }
            // the Site Administrator holding no role in the journal
            await signOut(page).catch(() => {});
            R.rowsDeleted = sql(app, `delete from user_user_groups where user_id=1 and user_group_id in (select user_group_id from user_groups where context_id=${st.idC})`);
            await signIn(page, 'admin');
            const panel = await openWizardUsers(page, app, st.idC); await snap(page, 'a-adminNoRole-wizard');
            const a = {rows: (await gridRows(panel)).map((r) => r.cells.slice(0, 4).join(' | ')), own: await rowActions(page, panel, 'admin@mail.test'), other: await rowActions(page, panel, E('au'))};
            const f = await openAddUser(page, panel); a.add = (await formFacts(f)).headings; await cancelForm(page, f);
            const e = await editUser(page, app, st.idC, E('rd')); a.edit = await boxes(e); await cancelForm(page, e);
            await rowLink(page, gridPanel(page), E('au'), 'Email'); const ef = page.locator('#sendEmailForm').last(); await ef.waitFor({timeout: T}).catch(() => {}); a.email = await ef.count();
            R.adminNoRole = a;
        });

        if (on('add1')) await step('add1', async (R) => {
            await signIn(page, 'admin');
            let panel = await openWizardUsers(page, app, st.idC);
            let form = await openAddUser(page, panel);
            await snap(page, 'b01-add-step1');
            await loc(page, 'Add User: the form', form);
            await loc(page, 'Add User: "Suggest"', form.getByRole('button', {name: 'Suggest', exact: true}));
            await loc(page, 'Add User: "More User Details"', form.getByRole('link', {name: /More User Details/}));
            await loc(page, 'Add User: "OK"', form.getByRole('button', {name: 'OK', exact: true}));
            R.open = await formFacts(form);
            R.dialogTitle = flat(await dlgOf(page, form).locator('h1, h2').first().innerText().catch(() => ''), 100);
            R.emailLabel = flat(await form.locator('label[for^="email"]').first().innerText().catch(() => ''), 80);
            // French twin of the name boxes
            await form.locator('input[name="familyName[en]"]').focus(); await sleep(400);
            R.frenchFamilyVisible = await form.locator('input[name="familyName[fr_CA]"]').isVisible().catch(() => false);
            R.frenchGivenVisible = await form.locator('input[name="givenName[fr_CA]"]').isVisible().catch(() => false);
            await snap(page, 'b02-add-french-twin');
            // More User Details
            R.extrasBefore = await form.locator('.extrasContainer').first().evaluate((e) => ({display: getComputedStyle(e).display, h: e.offsetHeight})).catch(() => null);
            await form.getByRole('link', {name: /More User Details/}).click(); await sleep(800);
            R.extrasAfter = await form.locator('.extrasContainer').first().evaluate((e) => ({display: getComputedStyle(e).display, h: e.offsetHeight})).catch(() => null);
            R.toggleText = flat(await form.locator('a.toggleExtras').first().innerText().catch(() => ''), 60);
            R.more = await formFacts(form);
            await snap(page, 'b03-add-more-details');
            // empty OK
            let before = DIALOGS.length;
            await pressOK(page, form);
            R.emptyOK = {errors: (await formFacts(form)).errors, notices: await notices(page), stillOpen: await form.isVisible().catch(() => false)};
            await snap(page, 'b04-add-empty-ok');
            // Suggest with no names
            await form.getByRole('button', {name: 'Suggest', exact: true}).click(); await sleep(1200);
            R.suggestEmpty = {value: await form.locator('input[name="username"]').inputValue(), dialogs: DIALOGS.slice(before), notices: await notices(page)};
            // Suggest: given only
            await form.locator('input[name="givenName[en]"]').fill('Nova');
            await form.getByRole('button', {name: 'Suggest', exact: true}).click();
            R.suggestGiven = await settled(page, form.locator('input[name="username"]'));
            await form.locator('input[name="username"]').fill('');
            await form.locator('input[name="familyName[en]"]').fill('Quinn-O\'Brien');
            await form.getByRole('button', {name: 'Suggest', exact: true}).click();
            R.suggestFull = await settled(page, form.locator('input[name="username"]'));
            await form.locator('input[name="username"]').fill('');
            await form.locator('input[name="givenName[en]"]').fill('Al');
            await form.locator('input[name="familyName[en]"]').fill('Dmin');
            await form.getByRole('button', {name: 'Suggest', exact: true}).click();
            R.suggestTaken = await settled(page, form.locator('input[name="username"]'));
            await snap(page, 'b05-add-suggest');
            // refusals, one field at a time
            const tryRefusal = async (name, v) => {
                await fillStep1(form, {given: 'Rex', family: 'Refused', username: `${t}rf`, email: `${t}rf@mail.test`, password: 'abcdef12', ...v});
                if (v.url !== undefined) { if (!(await form.locator('input[name="userUrl"]').isVisible())) await form.getByRole('link', {name: /More User Details/}).click(); await form.locator('input[name="userUrl"]').fill(v.url); }
                if (v.frFamily !== undefined) {
                    await form.locator('input[name="familyName[en]"]').focus(); await sleep(300);
                    await form.locator('input[name="familyName[fr_CA]"]').fill(v.frFamily).catch((e) => { R[`${name}FillErr`] = String(e.message).slice(0, 120); });
                    await form.locator('input[name="givenName[fr_CA]"]').fill('').catch(() => {});
                }
                await screen(page); await pressOK(page, form);
                const ff = await formFacts(form);
                const r = {errors: ff.errors, stillOpen: await form.isVisible().catch(() => false), step2: await page.locator('form#userRoleForm').count()};
                r.notices = (await snap(page, `b06-refuse-${name}`)).notices;
                if (v.url !== undefined) await form.locator('input[name="userUrl"]').fill('');
                if (v.frFamily !== undefined) { await form.locator('input[name="familyName[en]"]').focus(); await sleep(200); await form.locator('input[name="familyName[fr_CA]"]').fill('').catch(() => {}); }
                return r;
            };
            R.refuse = {};
            R.refuse.givenEmpty = await tryRefusal('given', {given: ''});
            R.refuse.usernameUpper = await tryRefusal('upper', {username: `Rex${t}`.slice(0, 20)});
            R.refuse.usernameDot = await tryRefusal('dot', {username: `rex.${t}`.slice(0, 20)});
            R.refuse.usernameEdge = await tryRefusal('edge', {username: `_${t}rf`});
            R.refuse.usernameEnd = await tryRefusal('end', {username: `${t}-`});
            // 33 characters typed: maxlength
            await form.locator('input[name="username"]').fill('');
            await form.locator('input[name="username"]').pressSequentially('abcdefghijklmnopqrstuvwxyz0123456');
            R.username33 = await form.locator('input[name="username"]').inputValue();
            R.refuse.usernameTaken = await tryRefusal('utaken', {username: 'admin'});
            R.refuse.emailTaken = await tryRefusal('etaken', {email: 'admin@mail.test'});
            R.refuse.emailBad = await tryRefusal('ebad', {email: 'not-an-address'});
            R.refuse.pwShort = await tryRefusal('pwshort', {password: 'ab1c5'});
            R.refuse.pwLen6 = {note: 'six characters: see add3/site'};
            R.refuse.pwMismatch = await tryRefusal('pwmis', {password: 'abcdef12', password2: 'abcdef13'});
            R.refuse.pwEmpty = await tryRefusal('pwempty', {password: '', password2: ''});
            R.refuse.url = await tryRefusal('url', {url: 'not a url'});
            R.refuse.frFamily = await tryRefusal('frfam', {frFamily: 'Famillefr'});
            // Generate Password toggled (look only)
            await form.locator('input[name="generatePassword"]').check(); await sleep(500);
            R.generate = await form.evaluate((f) => ({
                pw: f.querySelector('input[name=password]').value, pwDisabled: f.querySelector('input[name=password]').disabled,
                pw2: f.querySelector('input[name=password2]').value, pw2Disabled: f.querySelector('input[name=password2]').disabled,
                notify: f.querySelector('input[name=sendNotify]').checked, notifyDisabled: f.querySelector('input[name=sendNotify]').disabled,
                change: f.querySelector('input[name=mustChangePassword]').checked,
            }));
            await snap(page, 'b07-add-generate');
            await form.locator('input[name="generatePassword"]').uncheck(); await sleep(500);
            R.generateOff = await form.evaluate((f) => ({pw: f.querySelector('input[name=password]').value, pwDisabled: f.querySelector('input[name=password]').disabled, notify: f.querySelector('input[name=sendNotify]').checked, notifyDisabled: f.querySelector('input[name=sendNotify]').disabled}));
            // leave with typed text: Cancel
            before = DIALOGS.length;
            await form.locator('input[name="givenName[en]"]').fill('Unsaved');
            await form.locator('input[name="givenName[en]"]').blur();
            await cancelForm(page, form);
            R.leaveCancel = {dialogs: DIALOGS.slice(before), stillOpen: await form.isVisible().catch(() => false)};
            await sleep(2000);
            const addLink = gridPanel(page).locator('a').filter({hasText: /^\s*Add User\s*$/}).first();
            R.addLinkAfterCancel = await addLink.evaluate((a) => ({disabled: a.getAttribute('disabled'), ariaHidden: a.getAttribute('aria-hidden')})).catch((e) => String(e.message).slice(0, 100));
            await addLink.click({timeout: 5000}).then(() => { R.addLinkClickAfterCancel = 'clicked'; }).catch((e) => { R.addLinkClickAfterCancel = String(e.message).slice(0, 80); });
            await sleep(1500);
            R.windowAfterCancelClick = await page.locator('form#userDetailsForm').count();
            await snap(page, 'b08-after-cancel-add-again');
            // leave with typed text: the window's Close (fresh page)
            if (R.windowAfterCancelClick) { await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); }
            panel = await openWizardUsers(page, app, st.idC);
            form = await openAddUser(page, panel);
            before = DIALOGS.length;
            await form.locator('input[name="givenName[en]"]').fill('Unsaved2'); await form.locator('input[name="givenName[en]"]').blur();
            const dlg = dlgOf(page, form);
            R.dialogButtons = (await dlg.getByRole('button').allInnerTexts()).map((x) => flat(x, 40));
            await closeDialog(page, dlg);
            R.leaveClose = {dialogs: DIALOGS.slice(before), stillOpen: await form.isVisible().catch(() => false)};
            await snap(page, 'b09-after-close-confirm-dismissed');
            // the same, the question accepted
            const acc = (d) => { d.accept().catch(() => {}); };
            page.prependListener('dialog', acc);
            before = DIALOGS.length;
            await closeDialog(page, dlg);
            page.off('dialog', acc);
            R.leaveCloseAccepted = {dialogs: DIALOGS.slice(before), stillOpen: await form.isVisible().catch(() => false)};
            // leave the page with the window open and typed text
            panel = await openWizardUsers(page, app, st.idC);
            form = await openAddUser(page, panel);
            before = DIALOGS.length;
            await form.locator('input[name="givenName[en]"]').fill('Unsaved3'); await form.locator('input[name="givenName[en]"]').blur();
            await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page);
            R.leaveGoto = {dialogs: DIALOGS.slice(before), url: page.url().replace(/^https?:\/\/[^/]+/, '')};
            R.rfCreated = await app.mail.count({to: `${t}rf@mail.test`});
            // did any refused attempt create the account? read the grid with no-role users
            panel = await openWizardUsers(page, app, st.idC);
            R.rfInGrid = await filterRun(page, panel, {search: `${t}rf`, noRole: true});
        });

        // ── order: the address box is checked before the others ───────────────
        if (on('order')) await step('order', async (R) => {
            await signIn(page, 'admin');
            const panel = await openWizardUsers(page, app, st.idC), form = await openAddUser(page, panel);
            const sent = []; page.on('request', (r) => { if (/update-user/.test(r.url())) sent.push(r.method()); });
            await form.getByRole('link', {name: /More User Details/}).click(); await sleep(700);
            await fillStep1(form, {given: 'Rosa', family: 'Order', username: 'admin', email: 'admin@mail.test', password: 'abc12'});
            await form.locator('input[name="userUrl"]').fill('example');
            await screen(page); await pressOK(page, form);
            let s = await snap(page, 'order-1-bad-url'); R.badUrl = {errors: (await formFacts(form)).errors, notices: s.notices, sent: sent.length};
            await form.locator('input[name="userUrl"]').fill(''); await pressOK(page, form);
            s = await snap(page, 'order-2-url-emptied'); R.emptied = {errors: (await formFacts(form)).errors, notices: s.notices, sent: sent.length};
            await fillStep1(form, {username: U('od'), email: E('od'), password: 'abc12'}); await pressOK(page, form); await sleep(3000);
            s = await snap(page, 'order-3-short-only'); R.shortOnly = {notices: s.notices, sent: sent.length};
            // both boxes at their longest
            const long = `${t}od`.padEnd(32, 'x'), pass = 'Abcdefghij0123456789Abcdefghij012345';
            await fillStep1(form, {username: long}); for (const n of ['password', 'password2']) { await form.locator(`input[name="${n}"]`).fill(''); await form.locator(`input[name="${n}"]`).pressSequentially(pass); }
            R.longest = {username: long.length, passwordKept: (await form.locator('input[name="password"]').inputValue()).length}; await form.locator('input[name="mustChangePassword"]').uncheck(); await pressOK(page, form);
            const rf = page.locator('form#userRoleForm').last(); await rf.waitFor({timeout: T}); await idle(page); await sleep(400);
            await (await roleBox(rf, 'Author')).check(); await rf.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(page); R.longest.row = await rowsOf(page, long);
            const side = await extra(); R.longest.login = (await tryLogin(side.page, app, C, long, pass.slice(0, 32), 'order-4-login')).url; R.longest.loginAsTyped = (await tryLogin(side.page, app, C, long, pass, 'order-5-login-as-typed')).url;
        });

        // ── gen: "Generate Password" and a refused "OK"; unticked again (A16) ─
        if (on('gen')) await step('gen', async (R) => {
            const pw = (form) => form.evaluate((f) => { const q = (n) => f.querySelector(`input[name=${n}]`); return {password: q('password').value, locked: q('password').disabled, repeatLocked: q('password2').disabled, generate: q('generatePassword').checked, notify: q('sendNotify').checked, notifyLocked: q('sendNotify').disabled, change: q('mustChangePassword').checked, changeLocked: q('mustChangePassword').disabled}; });
            await signIn(page, 'admin');
            let panel = await openWizardUsers(page, app, st.idC), form = await openAddUser(page, panel);
            R.opened = await pw(form);
            await fillStep1(form, {given: 'Gena', family: 'Refused', username: 'admin', email: E('gr')});
            await form.locator('input[name="generatePassword"]').check(); await sleep(400);
            R.ticked = await pw(form);
            await screen(page); await pressOK(page, form);
            const s = await snap(page, 'gen-1-refused'); R.refused = {notices: s.notices, boxes: await pw(form)};
            await form.locator('input[name="username"]').fill(U('gr'));
            if (!R.refused.boxes.locked) await fillStep1(form, {password: 'typed-after-refusal'});
            await snap(page, 'gen-2-typed'); R.beforeOk = await pw(form);
            await pressOK(page, form);
            let rf = page.locator('form#userRoleForm').last(); await rf.waitFor({timeout: T}); await idle(page); await sleep(400);
            await (await roleBox(rf, 'Reader')).check(); await rf.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(page);
            R.mail = await mailOf(app, E('gr'), {contains: U('gr')});
            const m = (R.mail.text || '').match(/Password:\s*(\S+)/i); R.mailedIsTyped = m ? m[1] === 'typed-after-refusal' : null;
            const side = await extra();
            R.loginTyped = await tryLogin(side.page, app, C, U('gr'), 'typed-after-refusal', 'gen-3-login-typed');
            // ticked, then unticked: a welcome email can no longer be chosen
            panel = await openWizardUsers(page, app, st.idC); form = await openAddUser(page, panel);
            await fillStep1(form, {given: 'Greta', family: 'Unticked', username: U('gu'), email: E('gu')});
            await form.locator('input[name="generatePassword"]').check(); await sleep(400); await form.locator('input[name="generatePassword"]').uncheck(); await sleep(400);
            R.unticked = await pw(form);
            R.notifyPress = await form.locator('input[name="sendNotify"]').click({timeout: 3000}).then(() => 'pressed').catch((e) => flat(e.message, 120));
            await snap(page, 'gen-4-unticked');
            await fillStep1(form, {password: PW('gu')}); await pressOK(page, form);
            rf = page.locator('form#userRoleForm').last(); await rf.waitFor({timeout: T}); await idle(page); await sleep(400);
            await (await roleBox(rf, 'Reader')).check(); await rf.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(page);
            R.untickedRow = await rowsOf(page, U('gu'));
            // the window opened afresh has the box back
            form = await openAddUser(page, gridPanel(page)); R.fresh = await pw(form); await cancelForm(page, form);
            R.untickedMail = await app.mail.count({to: E('gu')});
        });

        if (on('waysAdd')) await step('waysAdd', async (R) => {
            await signIn(page, 'admin');
            Object.assign(R, await ways(page, app, st.idC, async () => openAddUser(page, await openWizardUsers(page, app, st.idC)), 'waysAdd'));
        });

        if (on('td12')) await step('td12', async (R) => {
            await signIn(page, 'admin');
            let panel = await openWizardUsers(page, app, st.idC);
            let form = await openAddUser(page, panel);
            await fillStep1(form, {given: 'Nova', username: U('nv'), email: E('nv'), password: PW('nv')});
            await pressOK(page, form);
            const rf = page.locator('form#userRoleForm').last();
            await rf.waitFor({timeout: T});
            await idle(page); await sleep(500);
            await snap(page, 'c01-step2');
            await loc(page, 'Add User step 2: the form', rf);
            R.step2 = await formFacts(rf);
            R.step2Title = flat(await dlgOf(page, rf).locator('h1, h2').first().innerText().catch(() => ''), 100);
            R.step1Gone = !(await page.locator('form#userDetailsForm').isVisible().catch(() => false));
            // untick every role box (none is ticked) and Save
            await rf.getByRole('button', {name: 'Save', exact: true}).click();
            await sleep(1200); await idle(page);
            R.saveNone = {errors: (await formFacts(rf)).errors, notices: await notices(page), stillOpen: await rf.isVisible().catch(() => false)};
            await snap(page, 'c02-step2-none');
            // close without saving
            await closeDialog(page, dlgOf(page, rf));
            panel = gridPanel(page);
            R.gridAfterClose = (await gridRows(panel)).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(U('nv')));
            await snap(page, 'c03-grid-after-close');
            await page.reload(); await idle(page);
            panel = await openWizardUsers(page, app, st.idC);
            R.gridReload = (await gridRows(panel)).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(U('nv')));
            R.searchNoRoleOff = await filterRun(page, panel, {search: U('nv'), noRole: false});
            R.searchNoRoleOn = await filterRun(page, panel, {search: U('nv'), noRole: true});
            await snap(page, 'c04-grid-norole-on');
            R.nvRow = await rowActions(page, panel, U('nv'));
            await snap(page, 'c05-nv-row-open');
            // Add User again with the same username and email
            form = await openAddUser(page, gridPanel(page));
            await fillStep1(form, {given: 'Nova', username: U('nv'), email: `${t}nv2@mail.test`, password: PW('nv')});
            await pressOK(page, form);
            R.again = {errors: (await formFacts(form)).errors, notices: await notices(page), step2: await page.locator('form#userRoleForm').isVisible().catch(() => false)};
            await snap(page, 'c06-same-username');
            await cancelForm(page, form).catch(() => {});
            R.mailNv = await app.mail.count({to: E('nv')});
            // the Vue list and the no-role account signing in
            await page.goto(app.url(`/index.php/${C}/en/management/settings/access`)); await idle(page); await sleep(800);
            R.vueList = flat((await page.locator('table').first().innerText().catch(() => '')), 3000).includes(U('nv'));
            R.invitations = flat(await page.locator('main').innerText().catch(() => ''), 400);
            R.nvLogin = await tryLogin(page, app, C, U('nv'), PW('nv'), 'c07-nv-login');
            st.nv = true; saveSt();
        });

        // ── leave2: step 2 left with a role ticked and unsaved ─────────────────
        if (on('leave2')) await step('leave2', async (R) => {
            await signIn(page, 'admin');
            for (const [k, way] of [['l1', 'cancel'], ['l2', 'close'], ['l3', 'escape'], ['l4', 'goto']]) {
                await breathe();
                const panel = await openWizardUsers(page, app, st.idC), form = await openAddUser(page, panel);
                await fillStep1(form, {given: 'Lena', family: way, username: U(k), email: E(k), password: PW(k)}); await pressOK(page, form);
                const rf = page.locator('form#userRoleForm').last(); await rf.waitFor({timeout: T}); await idle(page); await sleep(400);
                const dlg = dlgOf(page, rf); await (await roleBox(rf, 'Reader')).check();
                let from = DIALOGS.length; const o = {};
                if (way === 'cancel') await cancelForm(page, rf);
                if (way === 'close') await closeDialog(page, dlg);
                if (way === 'escape') { await page.keyboard.press('Escape'); await sleep(1500); }
                if (way === 'goto') { await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page); }
                o.asked = asked(from); o.open = await rf.isVisible().catch(() => false); await snap(page, `leave2-${way}`);
                if (o.open) { from = DIALOGS.length; ANSWER = true; if (way === 'close') await closeDialog(page, dlg); else { await page.keyboard.press('Escape'); await sleep(1500); } ANSWER = false; o.accepted = {asked: asked(from), open: await rf.isVisible().catch(() => false)}; }
                if (way !== 'goto') o.gridSamePage = await rowsOf(page, U(k));
                const p2 = await openWizardUsers(page, app, st.idC); o.gridReload = await rowsOf(page, U(k));
                o.boxOff = await filterRun(page, p2, {search: U(k)}); o.boxOn = await filterRun(page, p2, {search: U(k), noRole: true});
                R[way] = o;
            }
            // the account is taken up again from its row
            await rowLink(page, gridPanel(page), U('l4'), 'Edit User'); const f = await formWindow(page); await sleep(600);
            R.pickedUp = {boxes: await boxes(f)}; await (await roleBox(f, 'Reader')).check(); await pressOK(page, f);
            await openWizardUsers(page, app, st.idC); R.pickedUp.row = await rowsOf(page, U('l4'));
        });

        if (on('add2')) await step('add2', async (R) => {
            await signIn(page, 'admin');
            const panel = await openWizardUsers(page, app, st.idC);
            const form = await openAddUser(page, panel);
            await fillStep1(form, {given: 'Quinn', family: 'Kfullname', username: U('qn'), email: E('qn'), password: PW('qn')});
            await form.locator('input[name="sendNotify"]').check();
            await form.locator('input[name="preferredPublicName[en]"]').fill('Quinny K.'); await form.locator('select[name="country"]').selectOption({label: 'Canada'});
            await form.getByRole('link', {name: /More User Details/}).click(); await sleep(700);
            await form.locator('input[name="userUrl"]').fill('https://example.org/quinn'); await form.locator('input[name="phone"]').fill('+1 604 555 0100'); await form.locator('input[name="affiliation[en]"]').fill('Harbour University');
            await form.locator('input[name="locales[]"]').first().check();
            await form.locator('.tagit-new input').first().click(); await page.keyboard.type('tides'); await page.keyboard.press('Enter');
            await rich(page, form, 'biography[en]', 'Reads tide tables'); await rich(page, form, 'mailingAddress', '1 Quay Street'); await rich(page, form, 'signature[en]', 'Kind regards, Quinn');
            R.changeDefault = await form.locator('input[name="mustChangePassword"]').isChecked();
            await snap(page, 'd01-add2-step1');
            await pressOK(page, form);
            const rf = page.locator('form#userRoleForm').last();
            await rf.waitFor({timeout: T}); await idle(page); await sleep(500);
            R.step2 = await formFacts(rf);
            await snap(page, 'd02-add2-step2');
            await rf.getByRole('checkbox', {name: 'Author', exact: true}).first().check();
            if (REV) await rf.getByRole('checkbox', {name: REV, exact: true}).first().check();
            await (await mastBox(rf, 'Author')).uncheck(); if (REV) await (await mastBox(rf, REV)).uncheck();
            R.step2Masthead = (await boxes(rf)).mastheadUnticked;
            await rf.getByRole('button', {name: 'Save', exact: true}).click();
            await sleep(1500); await idle(page);
            R.afterSave = {notices: await notices(page), windowOpen: await rf.isVisible().catch(() => false),
                row: (await gridRows(gridPanel(page))).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(U('qn')))};
            await snap(page, 'd03-add2-after-save');
            await page.reload(); await idle(page);
            const p2 = await openWizardUsers(page, app, st.idC);
            R.afterReload = (await gridRows(p2)).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(U('qn')));
            R.mail = await mailOf(app, E('qn'), {contains: U('qn')});
            R.mailAll = await app.mail.count({to: E('qn')});
            R.mailPasswordShown = R.mail.text ? R.mail.text.includes(PW('qn')) : null;
            // first sign-in
            R.login = await tryLogin(page, app, C, U('qn'), PW('qn'), 'd04-qn-first-login');
            st.qn = true; saveSt();
        });

        // ── round: every box of "Add User" read back; the reviewer search ──────
        if (on('round')) await step('round', async (R) => {
            await signIn(page, 'admin');
            const form = await editUser(page, app, st.idC, E('qn'));
            const f = await formFacts(form); R.toggle = f.links; R.usernameText = f.text.includes(U('qn')); R.usernameBox = await form.locator('input[name="username"]').count();
            await form.getByRole('link', {name: /More User Details/}).click().catch(() => {}); await sleep(700);
            R.values = Object.fromEntries((await formFacts(form)).inputs.filter((i) => i.type !== 'checkbox' && i.value).map((i) => [i.name, i.value]));
            R.phone = await form.locator('input[name="phone"]').inputValue(); R.stored = sql(app, `select g.role_id, uug.masthead from user_user_groups uug join user_groups g using (user_group_id) where uug.user_id=${uid(app, U('qn'))}`);
            R.locales = (await formFacts(form)).inputs.filter((i) => i.name === 'locales[]' && i.checked).map((i) => i.label);
            R.country = await form.locator('select[name="country"]').evaluate((s) => s.options[s.selectedIndex].text);
            R.interests = (await form.locator('.tagit-label').allInnerTexts()).map((x) => flat(x, 60));
            for (const n of ['biography[en]', 'mailingAddress', 'signature[en]']) R[n] = await rich(page, form, n);
            R.boxes = await boxes(form); await snap(page, 'round-edit-qn'); await cancelForm(page, form);
            R.rolesPage = await rolesPage(page, app, C, U('qn'), 'round-roles-page');
            if (st.s2) {
                await signIn(page, U('mgr'), {contextPath: C});
                await page.goto(app.url(`/index.php/${C}/en/dashboard/editorial?workflowSubmissionId=${st.s2}&workflowMenuKey=workflow_3_1`)); await idle(page); await sleep(1500);
                await page.getByRole('button', {name: 'Add Reviewer', exact: true}).first().click();
                const dlg = page.getByRole('dialog', {name: /Add Reviewer/i}).last(); await dlg.waitFor({timeout: 30000});
                const sbx = dlg.getByRole('searchbox').or(dlg.getByRole('textbox', {name: /Search/})).first();
                await sbx.waitFor({timeout: 30000}); await sbx.fill('Kfullname'); await sbx.press('Enter'); await idle(page); await sleep(1200);
                R.reviewerSearch = flat((await snap(page, 'round-reviewer-search')).text.dialog, 800);
            }
        });

        if (on('add3')) await step('add3', async (R) => {
            await signIn(page, 'admin');
            const panel = await openWizardUsers(page, app, st.idC);
            const form = await openAddUser(page, panel);
            await fillStep1(form, {given: 'Gene', family: 'Kgenerated', username: U('gn'), email: E('gn')});
            await form.locator('input[name="generatePassword"]').check(); await sleep(400);
            await form.locator('input[name="mustChangePassword"]').uncheck();
            R.before = await form.evaluate((f) => ({pw: f.querySelector('input[name=password]').value, notify: f.querySelector('input[name=sendNotify]').checked, notifyDisabled: f.querySelector('input[name=sendNotify]').disabled, change: f.querySelector('input[name=mustChangePassword]').checked}));
            await snap(page, 'e01-add3-step1');
            await pressOK(page, form);
            const rf = page.locator('form#userRoleForm').last();
            await rf.waitFor({timeout: T}); await idle(page); await sleep(500);
            R.step2Title = flat(await dlgOf(page, rf).locator('h1, h2, h3').allInnerTexts().then((a) => a.join(' / ')).catch(() => ''), 200);
            R.step2Masthead = await rf.locator('input[name="mastheadUserGroupIds[]"]').evaluateAll((els) => els.map((e) => ({checked: e.checked, disabled: e.disabled, label: (e.closest('label') || {}).innerText})));
            await rf.getByRole('checkbox', {name: 'Reader', exact: true}).first().check();
            await rf.getByRole('button', {name: 'Save', exact: true}).click();
            await sleep(1500); await idle(page);
            R.mail = await mailOf(app, E('gn'), {contains: U('gn')});
            const m = R.mail.text && R.mail.text.match(/Password:\s*(\S+)/i);
            R.mailedPassword = m ? m[1].length : null;
            if (m) {
                R.login = await tryLogin(page, app, C, U('gn'), m[1], 'e02-gn-login');
                st.gnPw = m[1]; saveSt();
            }
        });

        if (on('add4')) await step('add4', async (R) => {
            await signIn(page, 'admin');
            const panel = await openWizardUsers(page, app, st.idC);
            const form = await openAddUser(page, panel);
            await fillStep1(form, {given: 'Nell', family: 'Knomail', username: U('nm'), email: E('nm'), password: PW('nm')});
            R.notifyDefault = await form.locator('input[name="sendNotify"]').isChecked();
            await pressOK(page, form);
            const rf = page.locator('form#userRoleForm').last();
            await rf.waitFor({timeout: T}); await idle(page); await sleep(400);
            await rf.getByRole('checkbox', {name: 'Reader', exact: true}).first().check();
            await rf.getByRole('button', {name: 'Save', exact: true}).click();
            await sleep(1500); await idle(page);
            // bound: a control message to the same kind of address, the Email window
            const p = gridPanel(page);
            await rowLink(page, p, U('nm'), 'Email');
            const ef = page.locator('#sendEmailForm').last();
            await ef.waitFor({timeout: T}); await idle(page);
            await page.waitForFunction(() => ((window.tinymce && window.tinymce.get()) || []).some((e) => /^message/.test(e.id) && e.initialized), undefined, {timeout: T}).catch(() => {});
            await ef.locator('input[name="subject"]').fill(`K4 control ${t}`);
            await ef.frameLocator('iframe').first().locator('body').click();
            await page.keyboard.type(`K4 control body ${t}`);
            await ef.getByRole('button', {name: 'Send Email'}).click();
            await sleep(1500); await idle(page);
            R.control = await mailOf(app, E('nm'), {contains: `K4 control body ${t}`});
            R.otherMail = (await app.mail.count({to: E('nm')})) - 1;
            R.login = await tryLogin(page, app, C, U('nm'), PW('nm'), 'f01-nm-login');
        });

        if (on('edit')) await step('edit', async (R) => {
            await signIn(page, 'admin');
            let panel = await openWizardUsers(page, app, st.idC);
            await rowLink(page, panel, U('x'), 'Edit User');
            let form = await formWindow(page);
            await sleep(800);
            await snap(page, 'g01-edit-x');
            await loc(page, 'Edit User: the form', form);
            R.open = await formFacts(form);
            R.title = flat(await dlgOf(page, form).locator('h1, h2').first().innerText().catch(() => ''), 100);
            R.gossip = {label: flat(await form.locator('label[for^="gossip"]').first().innerText().catch(() => ''), 100), count: await form.locator('[name="gossip"], textarea[id^="gossip"]').count()};
            R.roles = await form.locator('input[name="userGroupIds[]"]').evaluateAll((els) => els.map((e) => ({label: (e.closest('label') || document.querySelector(`label[for="${e.id}"]`) || {}).innerText, checked: e.checked})).filter((x) => x.checked));
            R.masthead = await form.locator('input[name="mastheadUserGroupIds[]"]').evaluateAll((els) => els.map((e) => ({label: ((e.closest('label') || document.querySelector(`label[for="${e.id}"]`) || {}).innerText || '').trim(), checked: e.checked, disabled: e.disabled})));
            // untick every role → refused
            const author = form.getByRole('checkbox', {name: 'Author', exact: true}).first();
            await author.uncheck();
            await pressOK(page, form);
            R.noRole = {errors: (await formFacts(form)).errors, notices: await notices(page), stillOpen: await form.isVisible().catch(() => false)};
            await snap(page, 'g02-edit-no-role');
            // tick Author again plus the section-editor role; OK
            await author.check();
            await form.getByRole('checkbox', {name: SE, exact: true}).first().check();
            const x2 = await extra();
            await signIn(x2.page, U('x'), {contextPath: C});
            await x2.page.goto(app.url(`/index.php/${C}/en/submissions`)); await idle(x2.page).catch(() => {});
            await form.getByRole('button', {name: 'OK', exact: true}).click();
            R.editedNotice = await page.getByText('User edited.').first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
            R.editedNoticeText = (await page.locator('.ui-pnotify, [class*="pnotify"], .pkp_notification, [role="status"], [role="alert"]').allInnerTexts().catch(() => [])).map((x) => flat(x, 120));
            await snap(page, 'g03a-edit-ok-notice');
            await sleep(800); await idle(page);
            R.grant = {notices: await notices(page), windowOpen: await form.isVisible().catch(() => false),
                row: (await gridRows(gridPanel(page))).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(U('x')))};
            await snap(page, 'g03-edit-granted');
            await page.reload(); await idle(page);
            panel = await openWizardUsers(page, app, st.idC);
            R.grantReload = (await gridRows(panel)).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(U('x')));
            // the Users & Roles roles page for x
            await page.goto(app.url(`/index.php/${C}/en/management/settings/user/${st.ids.x}`)); await idle(page); await sleep(1200);
            const sr = await snap(page, 'g04-x-roles-page');
            R.rolesPage = flat(sr.text && sr.text.main, 1500);
            // x's open session: a reload after the role came
            await x2.page.reload().catch(() => {}); await idle(x2.page).catch(() => {});
            R.xSessionAfterRole = {url: x2.page.url().replace(/^https?:\/\/[^/]+/, ''), header: flat((await snap(x2.page, 'g05-x-session-after-role')).text.header, 200)};
            // untick the section-editor role
            panel = await openWizardUsers(page, app, st.idC);
            await rowLink(page, panel, U('x'), 'Edit User');
            form = await formWindow(page); await sleep(800);
            R.reopenRoles = await form.locator('input[name="userGroupIds[]"]').evaluateAll((els) => els.map((e) => ({label: ((e.closest('label') || document.querySelector(`label[for="${e.id}"]`) || {}).innerText || '').trim(), checked: e.checked})).filter((x) => x.checked));
            await form.getByRole('checkbox', {name: SE, exact: true}).first().uncheck();
            await pressOK(page, form);
            R.end = {notices: await notices(page), row: (await gridRows(gridPanel(page))).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(U('x')))};
            panel = await openWizardUsers(page, app, st.idC);
            R.endReload = (await gridRows(panel)).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(U('x')));
            await snap(page, 'g05a-grid-after-end-reload');
            await page.goto(app.url(`/index.php/${C}/en/management/settings/user/${st.ids.x}`)); await idle(page); await sleep(1200);
            R.rolesPageAfterEnd = flat((await snap(page, 'g06-x-roles-page-after-end')).text.main, 1500);
            R.mailX = await app.mail.count({to: E('x')});
            // new password ends x's session
            panel = await openWizardUsers(page, app, st.idC);
            await rowLink(page, panel, U('x'), 'Edit User');
            form = await formWindow(page); await sleep(800);
            await form.locator('input[name="password"]').fill(PW('xnew'));
            await form.locator('input[name="password2"]').fill(PW('xnew'));
            await pressOK(page, form);
            R.pwSaved = {notices: await notices(page), windowOpen: await form.isVisible().catch(() => false)};
            await x2.page.reload().catch(() => {}); await x2.page.waitForLoadState('load').catch(() => {}); await sleep(1000);
            const sx = await snap(x2.page, 'g07-x-session-after-pw');
            R.xSessionAfterPw = {url: x2.page.url().replace(/^https?:\/\/[^/]+/, ''), header: flat(sx.text && sx.text.header, 200)};
            await x2.page.goto(app.url(`/index.php/${C}/en/dashboard/mySubmissions`)).catch(() => {}); await x2.page.waitForLoadState('load').catch(() => {}); await sleep(800);
            R.xSessionDash = {url: x2.page.url().replace(/^https?:\/\/[^/]+/, ''), header: flat((await snap(x2.page, 'g08-x-session-dashboard')).text.header, 200)};
            R.xLoginNew = await tryLogin(x2.page, app, C, U('x'), PW('xnew'), 'g09-x-login-new');
            R.xLoginOld = await tryLogin(x2.page, app, C, U('x'), `${U('x')}${U('x')}`, 'g10-x-login-old');
            // an empty password on Edit keeps it: OK with blanks after a text change
            panel = await openWizardUsers(page, app, st.idC);
            await rowLink(page, panel, U('x'), 'Edit User');
            form = await formWindow(page); await sleep(800);
            await form.locator('input[name="familyName[en]"]').fill('Ktargetedited');
            await pressOK(page, form);
            R.blankPw = {notices: await notices(page), row: (await gridRows(gridPanel(page))).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(U('x')))};
            R.xLoginAfterBlank = await tryLogin(x2.page, app, C, U('x'), PW('xnew'), 'g11-x-login-after-blank');
            // the reviewer's masthead box (OJS, OMP)
            if (REV) {
                panel = await openWizardUsers(page, app, st.idC);
                await rowLink(page, panel, E('rv'), 'Edit User');
                form = await formWindow(page); await sleep(800);
                R.rvGossip = {section: flat(await form.locator('textarea[name="gossip"], textarea[id^="gossip"]').first().evaluate((t) => { const s = t.closest('.section'); return s ? s.innerText : ''; }).catch(() => ''), 300), count: await form.locator('textarea[name="gossip"], textarea[id^="gossip"]').count(), label: flat(await form.locator('label[for^="gossip"]').first().innerText().catch(() => ''), 80), desc: (await formFacts(form)).descriptions.filter((d) => /note|gossip|Editorial/i.test(d))};
                R.rvMasthead = await form.locator('input[name="mastheadUserGroupIds[]"]').evaluateAll((els) => els.map((e) => ({label: ((e.closest('label') || document.querySelector(`label[for="${e.id}"]`) || {}).innerText || '').trim(), checked: e.checked, disabled: e.disabled})));
                await snap(page, 'g12-rv-edit');
                await cancelForm(page, form);
            }
            // own row: look only
            panel = gridPanel(page);
            if (!(await panel.isVisible().catch(() => false))) panel = await openWizardUsers(page, app, st.idC);
            await rowLink(page, panel, 'admin@mail.test', 'Edit User');
            form = await formWindow(page); await sleep(800);
            R.own = await formFacts(form);
            R.ownGossip = await form.locator('[name="gossip"], textarea[id^="gossip"]').count();
            await snap(page, 'g13-own-edit');
            // leave with a change: Cancel
            let before = DIALOGS.length;
            await form.locator('input[name="familyName[en]"]').fill('Unsavedadmin'); await form.locator('input[name="familyName[en]"]').blur();
            await cancelForm(page, form);
            R.ownLeave = {dialogs: DIALOGS.slice(before)};
            panel = await openWizardUsers(page, app, st.idC);
            R.ownRowAfter = (await gridRows(panel)).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes('admin@mail.test'));
        });

        // ── gossip: "Editorial Notes" for each kind of reviewer ────────────────
        if (on('gossip')) await step('gossip', async (R) => {
            await signIn(page, 'admin');
            const has = async (id, email) => { const f = await editUser(page, app, id, email); const n = await f.locator('textarea[name="gossip"]').count(); const o = {notes: n, words: /Editorial Notes/.test(await f.innerText())}; return [f, o]; };
            for (const [k, id, e] of [['author', st.idC, E('x')], ['pastReviewer', st.idC, E('rvp')], ['reviewerElsewhere', st.idC, E('rvo')], ['reviewer', st.idC, E('rv')], ['reviewerThere', st.idO, E('rvo')], ['ownReviewer', st.idO, 'admin@mail.test']]) {
                if (!id || (isOps && k !== 'author')) continue;
                const [f, o] = await has(id, e); R[k] = o; await snap(page, `gossip-${k}`); await cancelForm(page, f);
            }
            if (!isOps) {
                const [f] = await has(st.idC, E('rv')); await rich(page, f, 'gossip', `Careful reader ${t}`); await pressOK(page, f);
                R.savedRow = await rowsOf(page, U('rv')); const [g] = await has(st.idC, E('rv')); R.reopened = await rich(page, g, 'gossip'); await snap(page, 'gossip-reopened'); await cancelForm(page, g);
            }
        });

        // ── masth: "Appear on Masthead" on "Edit User" ─────────────────────────
        if (on('masth')) await step('masth', async (R) => {
            await signIn(page, 'admin');
            let f = await editUser(page, app, st.idC, E('mo')); R.opened = await boxes(f); await snap(page, 'masth-opened');
            await (await mastBox(f, 'Author')).check(); await (await mastBox(f, SE)).uncheck(); await (await mastBox(f, 'Reader')).uncheck(); await pressOK(page, f);
            f = await editUser(page, app, st.idC, E('mo')); R.reopened = await boxes(f); await snap(page, 'masth-reopened');
            // a role ticked with its masthead box unticked
            await (await roleBox(f, 'Reader')).check(); await (await mastBox(f, 'Reader')).uncheck(); await pressOK(page, f);
            f = await editUser(page, app, st.idC, E('mo')); R.readerOff = await boxes(f); await cancelForm(page, f);
            R.rolesPage = await rolesPage(page, app, C, U('mo'), 'masth-roles-page');
            // "Edit User" sent nothing: a control email arrives alone
            const p = await openWizardUsers(page, app, st.idC); await gridEmail(page, p, E('mo'), `K4 control ${t}`);
            R.control = (await mailOf(app, E('mo'), {contains: `K4 control ${t}`})).subject; R.mails = await app.mail.count({to: E('mo')});
            await page.goto(app.url(`/index.php/${C}/en/management/settings/access`)); await idle(page); await sleep(800);
            R.invitations = flat((await snap(page, 'masth-invitations')).text.main, 200);
        });

        // ── refuseEdit: the same refusals on "Edit User" ───────────────────────
        if (on('refuseEdit')) await step('refuseEdit', async (R) => {
            await signIn(page, 'admin');
            const form = await editUser(page, app, st.idC, E('wy')), keep = {given: 'Wyn', family: 'Kways', email: E('wy'), password: '', password2: ''};
            await form.getByRole('link', {name: /More User Details/}).click(); await sleep(700);
            for (const [k, v, url, fr] of [['given', {given: ''}], ['emailTaken', {email: 'admin@mail.test'}], ['emailBad', {email: 'not-an-address'}], ['short', {password: 'abc12', password2: 'abc12'}], ['mismatch', {password: 'abcdef12', password2: 'abcdef13'}], ['oneBoxOnly', {password: 'abcdef12'}], ['url', {}, 'example'], ['frenchFamily', {}, '', 'Famillefr']]) {
                await fillStep1(form, {...keep, ...v}); await form.locator('input[name="userUrl"]').fill(url || '');
                await form.locator('input[name="familyName[en]"]').focus(); await sleep(300); await form.locator('input[name="familyName[fr_CA]"]').fill(fr || '');
                await screen(page); await pressOK(page, form); await sleep(700);
                const s = await snap(page, `refuseEdit-${k}`); R[k] = {errors: (await formFacts(form)).errors, notices: s.notices, open: await form.isVisible().catch(() => false)};
            }
            await cancelForm(page, form); await openWizardUsers(page, app, st.idC); R.row = await rowsOf(page, U('wy'));
        });

        if (on('waysEdit')) await step('waysEdit', async (R) => {
            await signIn(page, 'admin');
            Object.assign(R, await ways(page, app, st.idC, () => editUser(page, app, st.idC, E('wy')), 'waysEdit'));
            await openWizardUsers(page, app, st.idC); R.rowAfter = await rowsOf(page, U('wy'));
        });

        // ── a17: a role ended, and "Remove": the grid's refresh, at once and 1.6 s later ─
        if (on('a17')) await step('a17', async (R) => {
            await signIn(page, 'admin'); R.unticked = []; R.removed = [];
            for (let i = 0; i < 6; i++) {
                await breathe();
                let f = await editUser(page, app, st.idC, E('ax')); await (await roleBox(f, SE)).check(); await pressOK(page, f);
                f = await editUser(page, app, st.idC, E('ax')); await (await roleBox(f, SE)).uncheck();
                const o = await refreshed(page, U('ax'), () => f.getByRole('button', {name: 'OK', exact: true}).click(), i % 2 ? 1600 : 0);
                o.dateEnd = sql(app, `select to_char(max(date_end),'HH24:MI:SS') from user_user_groups where user_id=${uid(app, U('ax'))}`);
                if (!i) await snap(page, 'a17-stale');
                await openWizardUsers(page, app, st.idC); o.reload = await rowsOf(page, U('ax')); R.unticked.push(o);
            }
            for (let i = 1; i <= 6; i++) {
                await breathe();
                const p = await openWizardUsers(page, app, st.idC); await rowLink(page, p, E(`r${i}`), 'Remove');
                const cd = page.locator('[role="dialog"]').filter({hasText: /unenroll/i}).last(); await cd.waitFor({timeout: T});
                const o = await refreshed(page, U(`r${i}`), () => cd.getByRole('button', {name: 'OK', exact: true}).click(), i % 2 ? 0 : 1600);
                o.dateEnd = sql(app, `select to_char(max(date_end),'HH24:MI:SS') from user_user_groups where user_id=${uid(app, U(`r${i}`))}`);
                if (i === 1) { await snap(page, 'a17-remove-stale'); o.links = (await rowActions(page, gridPanel(page), U('r1'))).links; }
                await openWizardUsers(page, app, st.idC); o.reload = await rowsOf(page, U(`r${i}`)); R.removed.push(o);
            }
            R.rolesPage = await rolesPage(page, app, C, U('ax'), 'a17-roles-page');
        });

        // ── mknv: an account with no role here, made on the grid ───────────────
        if (on('mknv')) await step('mknv', async (R) => {
            await signIn(page, 'admin');
            const form = await openAddUser(page, await openWizardUsers(page, app, st.idC));
            await fillStep1(form, {given: 'Nova', username: U('nv'), email: E('nv'), password: PW('nv')}); await pressOK(page, form);
            const rf = page.locator('form#userRoleForm').last(); await rf.waitFor({timeout: T}); await cancelForm(page, rf); st.nv = true; R.done = true;
        });

        if (on('rows')) await step('rows', async (R) => {
            await signIn(page, 'admin');
            const panel = await openWizardUsers(page, app, st.idC);
            await loc(page, 'Wizard Users grid: a row\'s arrow', panel.locator('tr.gridRow').first().locator('a.show_extras'));
            R.arrowName = await panel.locator('tr.gridRow').first().locator('a.show_extras').evaluate((e) => ({text: e.innerText.trim(), title: e.getAttribute('title'), aria: e.getAttribute('aria-label'), role: e.getAttribute('role')}));
            R.arrowAccName = await panel.getByRole('link', {name: 'Settings', exact: true}).count();
            R.own = await rowActions(page, panel, 'admin@mail.test');
            R.x = await rowActions(page, panel, E('x'));
            R.dz = await rowActions(page, panel, E('dz'));
            R.lg = await rowActions(page, panel, E('lg'));
            await snap(page, 'k01-rows-open');
            await loc(page, 'Wizard Users grid: row action links (the next tr)', panel.locator('tr.gridRow').first().locator('xpath=following-sibling::tr[1]').getByRole('link'));
            if (st.nv) {
                await filterRun(page, panel, {search: U('nv'), noRole: true});
                R.nv = await rowActions(page, panel, U('nv'));
                await snap(page, 'k02-nv-row');
            }
            // own row: "Disable User" window and "Remove" confirmation, cancelled
            await filterRun(page, panel, {search: '', noRole: false});
            await rowLink(page, panel, 'admin@mail.test', 'Disable User');
            const dlg = page.getByRole('dialog').last();
            await dlg.waitFor({timeout: T}); await idle(page); await sleep(600);
            R.ownDisable = {text: flat(await dlg.innerText(), 600), form: await dlg.locator('textarea[name="disableReason"]').count()};
            await snap(page, 'k03-own-disable-window');
            const c = dlg.getByRole('link', {name: 'Cancel', exact: true});
            if (await c.count()) await c.click(); else await closeDialog(page, dlg);
            await sleep(900);
            await rowLink(page, gridPanel(page), 'admin@mail.test', 'Remove');
            const cd = page.locator('[role="dialog"], [data-cy="dialog"]').filter({hasText: /remove|unenrol/i}).last();
            await cd.waitFor({timeout: T}).catch(() => {});
            R.ownRemove = {text: flat(await cd.innerText().catch(() => ''), 400), buttons: (await cd.getByRole('button').allInnerTexts().catch(() => [])).map((x) => flat(x, 30))};
            await snap(page, 'k04-own-remove-confirm');
            const cb = cd.getByRole('button', {name: /^(Cancel|No)$/});
            if (await cb.count()) await cb.first().click(); else await page.keyboard.press('Escape');
            await sleep(900);
            await page.goto(app.url(`/index.php/${C}/en/management/settings/access`)); await idle(page); await sleep(800);
            const own = page.getByRole('table', {name: /Current Users/}).getByRole('row').filter({hasText: 'admin@mail.test'}).first(); await own.getByRole('button').last().click(); await page.getByRole('menuitem').first().waitFor({timeout: T});
            R.ownOnUsersList = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 40)); await snap(page, 'k05-own-users-list'); await openWizardUsers(page, app, st.idC);
            R.ownAfter = (await gridRows(gridPanel(page))).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes('admin@mail.test'));
        });

        if (on('acts')) await step('acts', async (R) => {
            await asAdmin();
            let panel = await openWizardUsers(page, app, st.idC);
            // Email
            await rowLink(page, panel, E('em'), 'Email');
            const ef = page.locator('#sendEmailForm').last();
            await ef.waitFor({timeout: T}); await idle(page);
            await page.waitForFunction(() => ((window.tinymce && window.tinymce.get()) || []).some((e) => /^message/.test(e.id) && e.initialized), undefined, {timeout: T}).catch(() => {});
            await snap(page, 'm01-email-window');
            R.email = {window: await formFacts(ef), to: await ef.locator('input[name="user"]').evaluate((i) => ({value: i.value, disabled: i.disabled})).catch(() => null)};
            await ef.locator('input[name="subject"]').fill(`K4 grid email ${t}`);
            await ef.frameLocator('iframe').first().locator('body').click();
            await page.keyboard.type(`K4 grid body ${t}`);
            await ef.getByRole('button', {name: 'Send Email'}).click();
            await sleep(1500); await idle(page);
            R.email.after = {notices: await notices(page), open: await ef.isVisible().catch(() => false)};
            R.email.mail = await mailOf(app, E('em'), {contains: `K4 grid body ${t}`});
            // Disable
            panel = gridPanel(page);
            await rowLink(page, panel, E('ds'), 'Disable User');
            let dlg = page.getByRole('dialog').last();
            await dlg.locator('textarea[name="disableReason"]').waitFor({timeout: T});
            await idle(page); await sleep(400);
            await snap(page, 'm02-disable-window');
            R.disable = {window: flat(await dlg.innerText(), 600)};
            await dlg.locator('textarea[name="disableReason"]').fill(`K4 reason ${t}`);
            await dlg.getByRole('button', {name: 'OK', exact: true}).click();
            await dlg.waitFor({state: 'hidden', timeout: T}).catch(() => {});
            await sleep(1000); await idle(page);
            R.disable.after = {notices: await notices(page), row: await rowActions(page, gridPanel(page), E('ds'))};
            await snap(page, 'm03-after-disable');
            const side = await extra();
            R.disable.login = await tryLogin(side.page, app, C, U('ds'), `${U('ds')}${U('ds')}`, 'm04-ds-login-disabled');
            panel = await openWizardUsers(page, app, st.idC);
            R.disable.reload = await rowActions(page, panel, E('ds'));
            // Enable
            await rowLink(page, panel, E('ds'), 'Enable');
            dlg = page.getByRole('dialog').last();
            await dlg.waitFor({timeout: T}); await idle(page); await sleep(600);
            await snap(page, 'm05-enable-window');
            R.enable = {window: flat(await dlg.innerText(), 600), reason: await dlg.locator('textarea[name="disableReason"]').inputValue().catch(() => null)};
            await dlg.getByRole('button', {name: 'OK', exact: true}).click();
            await dlg.waitFor({state: 'hidden', timeout: T}).catch(() => {});
            await sleep(1000); await idle(page);
            R.enable.after = await rowActions(page, gridPanel(page), E('ds'));
            R.enable.login = await tryLogin(side.page, app, C, U('ds'), `${U('ds')}${U('ds')}`, 'm06-ds-login-enabled');
            // Remove (an author)
            panel = await openWizardUsers(page, app, st.idC);
            await rowLink(page, panel, E('cm'), 'Remove');
            const cd = page.locator('[role="dialog"], [data-cy="dialog"]').filter({hasText: /remove|unenrol/i}).last();
            await cd.waitFor({timeout: T});
            await snap(page, 'm08-remove-confirm');
            R.remove = {confirm: flat(await cd.innerText(), 400), buttons: (await cd.getByRole('button').allInnerTexts()).map((x) => flat(x, 30))};
            await cd.getByRole('button', {name: /^(OK|Yes|Remove)$/}).first().click();
            await sleep(1500); await idle(page);
            R.remove.after = {notices: await notices(page), grid: (await gridRows(gridPanel(page))).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(U('cm')))};
            await snap(page, 'm09-after-remove');
            panel = await openWizardUsers(page, app, st.idC);
            R.remove.reload = (await gridRows(panel)).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(U('cm')));
            R.remove.noRole = await filterRun(page, panel, {search: U('cm'), noRole: true});
            R.remove.row = await rowActions(page, panel, U('cm'));
            await page.goto(app.url(`/index.php/${C}/en/management/settings/user/${st.ids.cm}`)); await idle(page); await sleep(1200);
            R.remove.rolesPage = flat((await snap(page, 'm10-cm-roles-page')).text.main, 1200);
            R.remove.mail = await app.mail.count({to: E('cm')});
            // Merge User: mg1 into mg2
            panel = await openWizardUsers(page, app, st.idC);
            await rowLink(page, panel, E('mg1'), 'Merge User');
            const mw = page.getByRole('dialog').last();
            await mw.locator('tr.gridRow').first().waitFor({timeout: T}); await idle(page); await sleep(600);
            await snap(page, 'm12-merge-window');
            R.merge = {window: flat(await mw.innerText(), 1200)};
            const f = await openFilter(mw);
            await f.locator('input[name="search"]').fill(U('mg2'));
            await f.getByRole('button', {name: 'Search'}).click();
            await idle(page); await sleep(800);
            const trow = mw.locator('tr.gridRow').filter({hasText: U('mg2')}).first();
            await trow.locator('a.show_extras').click();
            const tnext = trow.locator('xpath=following-sibling::tr[1]');
            R.merge.targetLinks = (await tnext.getByRole('link').allInnerTexts()).map((x) => flat(x, 40));
            await tnext.getByRole('link', {name: /Merge into this User/i}).click();
            const mc = page.locator('[role="dialog"]').filter({hasText: /will not exist|merge/i}).last();
            await mc.waitFor({timeout: T}).catch(() => {});
            R.merge.confirm = flat(await mc.innerText().catch(() => ''), 500);
            await snap(page, 'm13-merge-confirm');
            await mc.getByRole('button', {name: /^(OK|Yes)$/}).first().click();
            await sleep(2000); await idle(page);
            R.merge.after = {notices: await notices(page), dialogs: (await page.getByRole('dialog').allInnerTexts().catch(() => [])).map((x) => flat(x, 200))};
            await snap(page, 'm14-after-merge');
            panel = await openWizardUsers(page, app, st.idC);
            R.merge.grid = (await gridRows(panel)).map((r) => r.cells.slice(0, 5).join(' | ')).filter((x) => x.includes(U('mg')));
            R.merge.oldLogin = await tryLogin(side.page, app, C, U('mg1'), `${U('mg1')}${U('mg1')}`, 'm15-mg1-login');
            R.merge.newLogin = await tryLogin(side.page, app, C, U('mg2'), `${U('mg2')}${U('mg2')}`, 'm16-mg2-login');
        });

        // ── admin2: a second Site Administrator ────────────────────────────────
        if (on('admin2')) await step('admin2', async (R) => {
            const id = uid(app, U('sa')), g = sql(app, 'select user_group_id from user_groups where role_id=1 and context_id is null').trim();
            sql(app, `insert into user_user_groups (user_group_id,user_id,date_start,masthead) values (${g},${id},now() - interval '1 day',0)`);
            try {
                await signIn(page, 'admin');
                let p = await openWizardUsers(page, app, st.idC); R.theirRow = (await rowActions(page, p, E('sa'))).links; await snap(page, 'admin2-their-row');
                for (const a of ['Edit User', 'Disable User', 'Remove', 'Email']) {
                    p = await openWizardUsers(page, app, st.idC); await screen(page); const from = DIALOGS.length;
                    await rowLink(page, p, E('sa'), a); await sleep(2500); await idle(page);
                    const s = await snap(page, `admin2-their-${a.replace(/ /g, '-')}`);
                    R[`their ${a}`] = {dialogs: asked(from), notices: s.notices, window: flat(s.text.dialog, 500), form: await page.locator('form#userDetailsForm, form#userDisableForm, #sendEmailForm').count()};
                    if (a !== 'Remove') continue;
                    const cd = page.locator('[role="dialog"]').filter({hasText: /unenroll/i}).last(); await cd.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500);
                    const z = await snap(page, 'admin2-their-Remove-after'); R['their Remove, OK'] = {dialogs: asked(from), notices: z.notices, window: flat(z.text.dialog, 300), buttons: await cd.getByRole('button').evaluateAll((b) => b.map((x) => `${x.innerText.trim()}${x.disabled ? ' [greyed]' : ''}`)).catch(() => [])};
                    await page.reload(); await openWizardUsers(page, app, st.idC); R['their Remove, OK'].row = await rowsOf(page, U('sa'));
                }
                const b = await extra(), q = b.page;
                await signIn(q, U('sa'));
                p = await openWizardUsers(q, app, st.idC); R.ownRow = (await rowActions(q, p, E('sa'))).links; R.adminRowSeenByThem = (await rowActions(q, p, 'admin@mail.test')).links;
                // a new password on the own row
                let f = await editUser(q, app, st.idC, E('sa')); await fillStep1(f, {password: PW('sa2')}); await pressOK(q, f);
                R.ownPassword = {notices: (await snap(q, 'admin2-own-password')).notices, open: await f.isVisible().catch(() => false)};
                await q.goto(app.url('/index.php/index/en/admin')); await sleep(1500); R.ownPassword.next = {url: rel(q.url()), h1: flat(await q.locator('h1').first().innerText().catch(() => ''), 60)};
                if (/login/.test(q.url())) R.ownPassword.login = (await tryLogin(q, app, C, U('sa'), PW('sa2'), 'admin2-own-password-login')).url;
                // "Disable User" on the own row, pressed through
                p = await openWizardUsers(q, app, st.idC); await rowLink(q, p, E('sa'), 'Disable User');
                const d = q.getByRole('dialog').last(); await d.locator('textarea[name="disableReason"]').waitFor({timeout: T}); await d.locator('textarea[name="disableReason"]').fill('K4 own row'); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500);
                R.ownDisable = {notices: (await snap(q, 'admin2-own-disable-after')).notices, url: rel(q.url()), row: await rowsOf(q, U('sa')).catch(() => null), disabled: sql(app, `select disabled from users where user_id=${id}`).trim()};
                await q.goto(app.url('/index.php/index/en/admin')); await sleep(1500); R.ownDisable.next = {url: rel(q.url()), main: flat((await snap(q, 'admin2-own-disable-next')).text.main, 200)};
                R.ownDisable.login = await tryLogin(q, app, C, U('sa'), PW('sa2'), 'admin2-own-disable-login');
                // the other administrator's way to undo it
                p = await openWizardUsers(page, app, st.idC); R.disabledRow = (await rowActions(page, p, E('sa'))).links;
                await screen(page); let from = DIALOGS.length; await rowLink(page, p, E('sa'), 'Enable'); await sleep(2500); await idle(page);
                const s = await snap(page, 'admin2-their-Enable'); R.theirEnable = {dialogs: asked(from), notices: s.notices, window: flat(s.text.dialog, 400)};
                // "Remove" on the own row, pressed through
                sql(app, `update users set disabled=0, disabled_reason=null where user_id=${id}`);
                R.back = (await tryLogin(q, app, C, U('sa'), PW('sa2'), 'admin2-back')).url;
                p = await openWizardUsers(q, app, st.idC); await rowLink(q, p, E('sa'), 'Remove');
                const cd = q.locator('[role="dialog"]').filter({hasText: /unenroll/i}).last(); await cd.waitFor({timeout: T}); await cd.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500);
                const s2 = await snap(q, 'admin2-own-remove-after'); R.ownRemove = {notices: s2.notices, dialog: flat(s2.text.dialog, 300)};
                await openWizardUsers(q, app, st.idC); R.ownRemove.row = await rowsOf(q, U('sa')); R.ownRemove.links = (await rowActions(q, gridPanel(q), E('sa'))).links;
            } finally { sql(app, `delete from user_user_groups where user_id=${id} and user_group_id=${g}`); R.left = sql(app, `select count(*) from user_user_groups where user_group_id=${g} and user_id<>1`).trim(); }
        });

        if (on('impers')) await step('impers', async (R) => {
            await signIn(page, 'admin');
            const panel = await openWizardUsers(page, app, st.idC);
            await rowLink(page, panel, E('lg'), 'Login As');
            const cd = page.locator('[role="dialog"], [data-cy="dialog"]').last();
            await cd.waitFor({timeout: 5000}).catch(() => {});
            R.confirm = flat(await cd.innerText().catch(() => ''), 300);
            const ok = cd.getByRole('button', {name: /^(OK|Yes)$/}).first();
            if (await ok.count()) await ok.click();
            await page.waitForLoadState('load').catch(() => {}); await sleep(1500); await idle(page).catch(() => {});
            R.landed = {url: page.url().replace(/^https?:\/\/[^/]+/, ''), header: flat((await snap(page, 'p01-loginas-landed')).text.header, 300)};
            const resp = await page.goto(app.url(`/index.php/index/en/admin/wizard/${st.idC}`)).catch(() => null);
            await idle(page).catch(() => {});
            const s = await snap(page, 'p02-loginas-wizard');
            R.wizard = {status: resp ? resp.status() : null, url: page.url().replace(/^https?:\/\/[^/]+/, ''), h1: flat(await page.locator('h1').first().innerText().catch(() => ''), 100), main: flat(s.text && s.text.main, 300)};
            await page.goto(app.url(`/index.php/${C}/en/management/settings/access`)); await idle(page); await sleep(800);
            await snap(page, 'p03-loginas-access');
            R.vueMenuAdmin = null;
            // log out as
            await page.goto(app.url('/index.php/index/en/login/signOutAsUser')).catch(() => {});
            await page.waitForLoadState('load').catch(() => {}); await sleep(800);
            R.after = {url: page.url().replace(/^https?:\/\/[^/]+/, ''), header: flat((await snap(page, 'p04-after-signoutas')).text.header, 300)};
        });

        // ── bulk: "Bulk Emails" at both ends (the install's copy) ──────────────
        if (on('bulk')) await step('bulk', async (R) => {
            const tabsOf = async (p, c) => { await p.goto(app.url(`/index.php/${c}/en/management/settings/access`)); await idle(p); await sleep(600); return (await p.getByRole('tab').allInnerTexts()).map((x) => flat(x, 60)); };
            const m = await extra(); await signIn(m.page, U('mgr'), {contextPath: C}); await signIn(page, 'admin');
            const open = async () => { await page.goto(app.url('/index.php/index/en/admin/settings')); await idle(page); await page.locator('#setup-button').first().click(); await page.locator('#bulkEmails-button').first().click(); const f = page.locator('[id="bulkEmails"] form'); await f.waitFor({timeout: T}); await idle(page); return f; };
            let f = await open(); const s = await snap(page, 'bulk-opened');
            R.sideTabs = (await page.locator('[role="tab"]:visible').allInnerTexts()).map((x) => flat(x, 40)); R.words = flat(await f.innerText(), 700);
            R.stored = sql(app, "select setting_value from site_settings where setting_name='enableBulkEmails'").trim() || '(no row)';
            R.boxes = await f.locator('input[type="checkbox"]').count(); R.ticked = await f.locator('input[type="checkbox"]:checked').count();
            const mine = () => page.locator('[id="bulkEmails"] form').getByRole('checkbox', {name: st.nameC, exact: true});
            const save = async () => { await f.getByRole('button', {name: 'Save', exact: true}).click(); await f.locator('[role="status"]').filter({hasText: 'Saved'}).first().waitFor({timeout: T}); await idle(page); };
            R.mineAtFirst = await mine().isChecked();
            R.tabsBefore = {manager: await tabsOf(m.page, C)};
            await mine().check(); await save(); await snap(page, 'bulk-ticked');
            R.tabsTicked = {manager: await tabsOf(m.page, C)}; await snap(m.page, 'bulk-manager-tabs'); R.tabsTicked.admin = await tabsOf(page, C); R.tabsTicked.otherJournal = await tabsOf(page, 'publicknowledge');
            f = await open(); R.reopened = await mine().isChecked(); await mine().uncheck(); await save();
            R.tabsUnticked = {manager: await tabsOf(m.page, C)}; f = await open(); R.reopenedUnticked = await mine().isChecked();
        });

        // ── minpw: "Minimum password length (characters)" (td25, the install's copy) ─
        if (on('minpw')) await step('minpw', async (R) => {
            await signIn(page, 'admin');
            const open = async () => { await page.goto(app.url('/index.php/index/en/admin/settings')); await idle(page); await page.locator('#setup-button').first().click(); await page.locator('#settings-button').first().click(); const b = page.locator('input[id^="siteConfig-minPasswordLength-control"]'); await b.waitFor({state: 'visible', timeout: T}); return b; };
            const save = async (b, v) => { const f = page.locator('form').filter({has: b}).last(); await b.fill(v); await screen(page); const w = page.waitForResponse((r) => /api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET', {timeout: 6000}).catch(() => null); await f.getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(800); return {sent: r ? r.status() : 'nothing sent', notices: (await screen(page)).notices, errors: (await f.locator('.pkpFieldError').allInnerTexts()).map((x) => flat(x, 200))}; };
            let b = await open(); await snap(page, 'minpw-opened');
            R.opened = {value: await b.inputValue(), label: flat(await page.locator('label[for^="siteConfig-minPasswordLength-control"]').first().innerText(), 80), tabs: (await page.locator('[role="tab"]:visible').allInnerTexts()).map((x) => flat(x, 40)), security: await page.getByRole('tab', {name: 'Security'}).count(), siteName: await page.locator('input[id^="siteConfig-title-control-en"]').inputValue()};
            R.nameless = await save(b, '8'); await snap(page, 'minpw-nameless');
            await page.locator('input[id^="siteConfig-title-control-en"]').fill('K4 site');
            const typed = {8: ['abcd123', 'abcd1234'], 4: ['abc', 'abc4']}, F = {};
            for (const n of ['8', '4']) {
                if (n === '4') b = await open();
                const o = F[n] = {save: await save(b, n)}; b = await open(); o.stored = await b.inputValue(); await snap(page, `minpw-${n}`);
                const [short, exact] = typed[n];
                let form = await openAddUser(page, await openWizardUsers(page, app, st.idC));
                await fillStep1(form, {given: 'Min', family: `Length${n}`, username: U(`m${n}`), email: E(`m${n}`), password: short}); await screen(page); await pressOK(page, form);
                o.addShort = {notices: (await snap(page, `minpw-${n}-add-short`)).notices, step2: await page.locator('form#userRoleForm').isVisible().catch(() => false)};
                await fillStep1(form, {password: exact}); await pressOK(page, form);
                const rf = page.locator('form#userRoleForm').last(); o.addExact = {step2: await rf.isVisible().catch(() => false)};
                if (o.addExact.step2) { await (await roleBox(rf, 'Reader')).check(); await rf.getByRole('button', {name: 'Save', exact: true}).click(); await sleep(1500); await idle(page); o.addExact.row = await rowsOf(page, U(`m${n}`)); }
                form = await editUser(page, app, st.idC, E('au')); o.hint = (await formFacts(form)).descriptions.filter((x) => /at least/.test(x));
                await fillStep1(form, {password: short}); await screen(page); await pressOK(page, form);
                o.editShort = {notices: (await snap(page, `minpw-${n}-edit-short`)).notices, open: await form.isVisible().catch(() => false)};
                await fillStep1(form, {password: exact}); await screen(page); await pressOK(page, form);
                o.editExact = {notices: (await snap(page, `minpw-${n}-edit-exact`)).notices, open: await form.isVisible().catch(() => false)};
                const side = await extra(); o.login = (await tryLogin(side.page, app, C, U('au'), exact, `minpw-${n}-login`)).url;
            }
            R.lengths = F;
            b = await open(); R.words = {}; for (const v of ['', 'abc', '3']) { b = await open(); R.words[v || '(empty)'] = await save(b, v); b = await open(); R.words[v || '(empty)'].stored = await b.inputValue(); }
            b = await open(); R.restored = await save(b, '6'); b = await open(); R.restored.value = await b.inputValue();
            // a password known from leaks
            const form = await openAddUser(page, await openWizardUsers(page, app, st.idC));
            await fillStep1(form, {given: 'Leo', family: 'Leaked', username: U('lk'), email: E('lk'), password: 'password1'}); await screen(page); await pressOK(page, form);
            R.leaked = {notices: (await snap(page, 'minpw-password1')).notices, step2: await page.locator('form#userRoleForm').isVisible().catch(() => false)};
        });

        if (on('xfeat')) await step('xfeat', async (R) => {
            await signIn(page, U('mgr'), {contextPath: C});
            await page.goto(app.url(`/index.php/${C}/en/management/settings/access`)); await idle(page); await sleep(800);
            const s = await snap(page, 'x01-access-mgr');
            R.tabs = (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 60));
            R.main = flat(s.text && s.text.main, 800);
            R.invite = await page.getByRole('button', {name: 'Invite to a role'}).count();
            R.invHeading = (await page.locator('main h2, main h3, main caption, main [role=heading]').allInnerTexts().catch(() => [])).map((x) => flat(x, 60)).slice(0, 10);
            // row "Edit" → roles page
            const row = page.getByRole('table', {name: /Current Users/}).getByRole('row').filter({hasText: E('au')}).first();
            await row.getByRole('button', {name: /options/i}).click();
            await page.getByRole('menuitem', {name: 'Edit', exact: true}).click();
            await page.waitForURL(/management\/settings\/user\/\d+/, {timeout: T}).catch(() => {});
            await idle(page); await sleep(1000);
            const se = await snap(page, 'x02-edit-roles-page');
            R.editUrl = page.url().replace(/^https?:\/\/[^/]+/, '');
            R.removeRole = await page.getByRole('button', {name: /Remove Role/}).count();
            R.editMain = flat(se.text && se.text.main, 600);
            // Statistics › Users
            await page.goto(app.url(`/index.php/${C}/en/stats/users/users`)); await idle(page); await sleep(800);
            const su = await snap(page, 'x05-stats-users');
            R.stats = {url: page.url().replace(/^https?:\/\/[^/]+/, ''), main: flat(su.text && su.text.main, 800), exportBtn: await page.getByRole('button', {name: 'Export'}).count()};
            // the "User Created" template on the Emails settings screen
            await page.goto(app.url(`/index.php/${C}/en/management/settings/manageEmails`)); await idle(page); await sleep(1000);
            const sm = await snap(page, 'x06-emails');
            R.emails = {url: page.url().replace(/^https?:\/\/[^/]+/, ''), userCreated: (sm.text && sm.text.main || '').includes('User Created'), sample: flat(sm.text && sm.text.main, 300)};
            if (!R.emails.userCreated) {
                const sb = page.getByRole('searchbox').or(page.getByRole('textbox', {name: /Search/})).first();
                if (await sb.count()) { await sb.fill('User Created'); await sb.press('Enter'); await idle(page); await sleep(800); }
                const sm2 = await snap(page, 'x07-emails-search');
                R.emails.search = flat(sm2.text && sm2.text.main, 600);
            }
            await signOut(page);
        });

        // ── lang: the site's primary language against the journal's ────────────
        if (on('lang')) await step('lang', async (R) => {
            await signIn(page, 'admin');
            const form = await openAddUser(page, await openWizardUsers(page, app, st.idF));
            const names = () => form.evaluate((f) => [...f.querySelectorAll('input[name^="givenName"], input[name^="familyName"]')].map((e) => ({name: e.name, required: e.required || /required/.test(e.className), visible: !!e.offsetParent})));
            R.opened = await names(); await snap(page, 'lang-1-open');
            // the journal's own language shows first; the site's opens under it once the box has the caret
            const F = (n) => form.locator(`input[name="${n}"]`), out = () => F('username').click();
            const put = async (fr, en) => { await F('givenName[fr_CA]').click(); await sleep(400); await F('givenName[fr_CA]').fill(fr); await F('givenName[en]').fill(en); await out(); await sleep(400); };
            const ok = async (label) => { await pressOK(page, form); await sleep(800); const s = await snap(page, label); return {errors: (await formFacts(form).catch(() => ({errors: []}))).errors, notices: s.notices, step2: await page.locator('form#userRoleForm').count()}; };
            await fillStep1(form, {username: U('fr'), email: E('fr'), password: PW('fr')});
            const sent = []; page.on('request', (r) => { if (/update-user/.test(r.url())) sent.push(r.method()); });
            await put('Prenom', ''); R.frenchOnly = {...(await ok('lang-2-french-only')), sent: sent.length, visible: await names()};
            await put('', 'Given'); R.englishOnly = {...(await ok('lang-3-english-only')), sent: sent.length};
            await put('Prenom', 'Given'); R.both = {...(await ok('lang-4-both')), sent: sent.length, stored: sql(app, `select locale, setting_value from user_settings where user_id=${uid(app, U('fr'))} and setting_name='givenName' order by locale`)};
        });

        // ── list: the same second administrator on Users & Roles ───────────────
        if (on('list')) await step('list', async (R) => {
            const id = uid(app, U('sa')), g = sql(app, 'select user_group_id from user_groups where role_id=1 and context_id is null').trim();
            sql(app, `insert into user_user_groups (user_group_id,user_id,date_start,masthead) values (${g},${id},now() - interval '1 day',0)`);
            const menu = async () => { await page.goto(app.url(`/index.php/${C}/en/management/settings/access`)); await idle(page); await sleep(800); const row = page.getByRole('table', {name: /Current Users/}).getByRole('row').filter({hasText: E('sa')}).first(); await row.getByRole('button').last().click(); await page.getByRole('menuitem').first().waitFor({timeout: T}); return (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 40)); };
            const press = async (item, label) => { R[`${label} menu`] = await menu(); const from = DIALOGS.length; await page.getByRole('menuitem', {name: item, exact: true}).click(); await sleep(2500); await idle(page); const s = await snap(page, `list-${label}`); R[label] = {dialogs: asked(from), notices: s.notices, window: flat(s.text.dialog, 600), reason: await page.locator('textarea[name="disableReason"]').count()}; };
            const state = () => sql(app, `select disabled from users where user_id=${id}`).trim();
            try {
                await signIn(page, 'admin');
                await press('Disable User', 'disable');
                if (R.disable.reason) { const d = page.getByRole('dialog').last(); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); R.disable.after = {notices: (await snap(page, 'list-disable-after')).notices, disabled: state()}; }
                // as their own "Disable User" on the older grid leaves them
                sql(app, `update users set disabled=1, disabled_reason='K4 own row' where user_id=${id}`);
                await press('Enable User', 'enable');
                if (R.enable.reason) { const d = page.getByRole('dialog').last(); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); R.enable.after = {notices: (await snap(page, 'list-enable-after')).notices, disabled: state()}; }
            } finally { sql(app, `delete from user_user_groups where user_id=${id} and user_group_id=${g}`); R.left = sql(app, `select count(*) from user_user_groups where user_group_id=${g} and user_id<>1`).trim(); }
        });

        // ── template: "User Created" changed on Manage Emails, then mailed ─────
        if (on('template')) await step('template', async (R) => {
            await signIn(page, U('mgr'), {contextPath: C});
            const M = new ManageEmailsPage(page, `${C}/en`); await M.goto();
            const {kind, window: w} = await M.openEmail('User Created'); const form = kind === 'one' ? w : await M.openTemplate(w, 'User Created').catch(async () => { R.rows = await M.templateRowsRead(w); throw new Error('no row "User Created"'); });
            R.kind = kind; R.subject = await form.locator('input[name^="subject"]').first().inputValue(); await snap(page, 'template-opened');
            await form.locator('input[name^="subject"]').first().fill(`Welcome aboard ${t}`); await M.save(form); await sleep(700);
            await signIn(page, 'admin');
            const f = await openAddUser(page, await openWizardUsers(page, app, st.idC));
            await fillStep1(f, {given: 'Tess', family: 'Template', username: U('te'), email: E('te'), password: PW('te')}); await f.locator('input[name="sendNotify"]').check(); await pressOK(page, f);
            // the account exists and is emailed before step 2 is saved
            R.mail = (({subject, count}) => ({subject, count}))(await mailOf(app, E('te'), {contains: U('te')}));
            const rf = page.locator('form#userRoleForm').last(); R.step2Open = await rf.isVisible();
        });
    } finally {
        for (const x of OPEN) await x.close().catch(() => {});
        await close();
        if (own) await own.close();
        free = false;
    }
}

forEachApp(async (app) => {
    await app.api.bootstrapProbe(app.contextPath);
    lockApp = app.name;
    for (const part of process.env.PART ? process.env.PART.split(',') : Object.keys(PARTS)) {
        PART = part; STEPS = process.env.STEPS ? process.env.STEPS.split(',') : PARTS[part];
        await take();
        try { await runPart(app); } catch (e) { log(app.name, part, 'FAILED', String(e.stack || e).slice(0, 700)); } finally { await give(); }
    }
});
