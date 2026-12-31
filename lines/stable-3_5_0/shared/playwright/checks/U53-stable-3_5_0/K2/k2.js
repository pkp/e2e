// U53 on stable-3_5_0, claim check, chunk K2: acting on an account from Settings › Users & Roles › "Users".
// Spec: lines/stable-3_5_0/docs/specs/U53-users-management.md: Actors rows "Edit", "Email", "Disable User", "Remove User";
// Fields of the "Email", "Disable" and "Enable" windows; Rules 8 to 15a; Side effects of emailing, disabling and removing,
// and "Add User" with the mail server down; register A1, A2, A6, A7, A8, A19, A23, A24, retired A14; notes c, e, f, g, h, r,
// td4, td5, td6, td8, td9, td18, td20, td24 (the disable half), td26. Loads ../../U06-stable-3_5_0/K1/lib.js.
//
// Run, per app, twice (PROBE_RUN=s1, then s2); PART=a,b runs the parts named, in one process:
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U53-stable-3_5_0 PROBE_AGENT=ccK2 PROBE_RUN=s1 PART=levels \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U53-stable-3_5_0/K2/k2.js
// The script takes the app's shared lock itself, gives it up between screens every HOLD seconds, and `down` holds it for
// the seeding and the copy alone, so it is not run under a bin/app-lock.sh of the caller. Every part seeds its own scratch
// contexts (tag u53vk2…); nothing site-wide changes. Records, asserts nothing:
// facts-<part>-<run>-<app>.json and <part>-<name>-<run>-<app>.json/.png in .reports/<PROBE_FEATURE>/<PROBE_AGENT>/.
//
//   levels   every manager-level role and the Site Administrator: the row menus on six kinds of row, "Edit", "Email" and
//            "Disable User" pressed; every other role and a signed-out visitor at the roles page's address; the Site
//            Administrator with only Reader in the journal
//   edit     td18: the roles page, a masthead change, "Remove Role", the role taken again, "View more details", the ways out
//   addr     td26, A23: the roles page's address with twelve endings, as manager.maya and as a scratch manager
//   email    the "Email" window: refusals, one send per role and per kind of row, the ways out
//   heights  the "Email" window sent with an empty body at four browser window sizes: where the refusal shows
//   disable  the "Disable" window: the ways out, the account's sessions, the Login page, the masthead pages (td24), what
//            stays possible on the row; A6 on four kinds of account
//   enable   Rule 12, A7: the reason through disable, enable, disable, on the list and on the Settings wizard's grid
//   reach    Rule 13, A1: by every manager-level role, a manager of both journals, the Site Administrator
//   remove   Rules 14, 15, A2, A8: one removal in full, one by each manager-level role, the Site Administrator's row
//   future   Rule 15a, A19: roles accepted for a later date, alone and beside a current one; every screen that might end them
//   down     td20, A24: "Email", "Add User", "Remove Role" and a masthead change with the mail server up, closed and silent
const {spawn} = require('child_process');
const fs = require('fs');
const net = require('net');
const path = require('path');
const kit = require('../../../probe');
const L = require('../../U06-stable-3_5_0/K1/lib.js');
const {launch, signIn, signOut, record, shot, idle, tag, sql, serverLog, ownServer} = kit;
const {T, flat, rel, sleep, today, wiz} = L;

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

// ---- names ---------------------------------------------------------------------------------------------------------
const SE = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'};
const MGR = {ojs: 'Journal manager', omp: 'Press manager', ops: 'Preprint Server manager'};
const ACR = {ojs: 'OJS', omp: 'OMP', ops: 'OPS'};
const ON = 'Appear on the masthead', OFF = 'Does not appear on the masthead';
const LATER = '2027-06-01';
const person = (username, givenName, familyName, roles, extra = {}) => ({username, givenName, familyName, roles, ...extra});
const at = (u) => (u === 'admin' ? 'admin@mail.test' : `${u}@mail.test`);
const managers = (app) => (app.name === 'ops' ? [['mgr', 'manager']] : [['mgr', 'manager'], ['ped', 'productionEditor'], ['edi', 'editor']]);

// ---- the list ------------------------------------------------------------------------------------------------------
const users = (page) => page.getByRole('table', {name: /^Current Users/});
const row = (page, email) => users(page).locator('tbody tr').filter({hasText: email}).first();
async function snap(page, name) {
    const s = await kit.screen(page).catch((e) => ({url: page.url(), error: String(e.message).slice(0, 200), text: {}, notices: []}));
    record(name, s);
    await shot(page, name, {viewport: true}).catch(() => {});
    await breathe();
    return s;
}
async function list(page, ctx) {
    await page.goto(`/index.php/${ctx}/en/management/settings/access`);
    await users(page).locator('tbody tr').first().waitFor({timeout: T});
    await idle(page);
}
async function read(page, email) {
    const r = row(page, email);
    if (!(await r.count())) return 'no row';
    const c = (await r.locator('td').allInnerTexts()).map((x) => flat(x));
    return {name: c[0], roles: c[2], start: c[3], icon: await r.locator('td').first().locator('.text-negative').count(), heading: flat(await page.getByRole('heading', {name: /^Current Users/}).first().innerText().catch(() => ''))};
}
async function menu(page, email, item) {
    const b = row(page, email).getByRole('button').last();
    await b.click();
    const items = page.getByRole('menuitem');
    await items.first().waitFor({timeout: T});
    const names = (await items.allInnerTexts()).map((x) => flat(x));
    if (item) await page.getByRole('menuitem', {name: item, exact: true}).click();
    else { await b.click(); await items.first().waitFor({state: 'hidden', timeout: 5000}).catch(() => {}); }
    return names;
}

// ---- windows and dialogs -------------------------------------------------------------------------------------------
const top = (page) => page.getByRole('dialog').last();
/** The older side window, once its form, its refusal or an "Error" dialog over it has arrived. */
async function side(page) {
    const d = top(page);
    await d.waitFor({timeout: T});
    await d.locator('form.pkp_form, :text("sufficient permissions"), :text("unexpected error")').first().waitFor({timeout: T}).catch(() => {});
    await idle(page);
    if (await d.locator('#sendEmailForm').count()) await page.waitForFunction(() => (window.tinymce?.get() || []).some((e) => /^message/.test(e.id) && e.initialized), null, {timeout: T});
    await sleep(300);
    return d;
}
const describe = (d) => d.evaluate((el) => {
    const f = (s) => (s || '').replace(/\s+/g, ' ').trim(), vis = (e) => e.getClientRects().length > 0;
    const box = el.querySelector('textarea[name="disableReason"]');
    return {heading: [...el.querySelectorAll('h1,h2,h3')].filter(vis).map((h) => f(h.innerText)), text: f(el.innerText).replace(/^.*?Close /, ''), box: box ? box.value : null, to: el.querySelector('input[name="user"]') ? {value: el.querySelector('input[name="user"]').value, disabled: el.querySelector('input[name="user"]').disabled} : undefined,
        controls: [...el.querySelectorAll('form button, form a')].filter(vis).map((b) => f(b.innerText)).filter(Boolean), subject: el.querySelector('input[name="subject"]')?.value};
});
const isOpen = async (page) => (await page.getByRole('dialog').count()) > 0 && top(page).isVisible();
/** An "Error" dialog over a side window: read, answered, and the window left. */
async function errorOver(page, name) {
    if (!/^\s*Error\b/.test((await isOpen(page)) ? await top(page).innerText() : '')) return null;
    const o = {dialog: await said(page)};
    if (name) await snap(page, `${name}-error`);
    await top(page).getByRole('button', {name: 'OK', exact: true}).click(); await sleep(700);
    o.under = (await isOpen(page)) ? (await describe(top(page))).text : null;
    if (name) await snap(page, `${name}-error-under`);
    if (o.under !== null) await out(page, 'Close');
    o.leftOpen = await isOpen(page);
    return o;
}
/** Leaves a side window one way: 'Cancel', 'Close' or 'Escape'. */
async function out(page, way) {
    const d = top(page);
    if (way === 'Escape') await page.keyboard.press('Escape');
    else if (way === 'Cancel') await d.locator('form').getByRole('link', {name: 'Cancel', exact: true}).or(d.locator('form').getByRole('button', {name: 'Cancel', exact: true})).click();
    else await d.getByRole('button', {name: 'Close', exact: true}).first().click();
    await sleep(900);
}
async function press(page, name, limit = 8000) { // a button of the window on top; the ms until the window is gone, or null
    const d = top(page), from = Date.now();
    await d.getByRole('button', {name, exact: true}).click();
    const ms = await d.waitFor({state: 'hidden', timeout: limit}).then(() => Date.now() - from, () => null);
    await idle(page);
    await sleep(600);
    return ms;
}
/** Every way out of a side window with something typed, the caret in the box and out of it; a question is refused, then accepted. */
async function waysOut(page, S, {openIt, type, left}) {
    const o = {};
    for (const caret of ['in', 'out']) for (const way of ['Cancel', 'Close', 'Escape']) {
        const k = `${way}, caret ${caret}`, r = o[k] = {};
        await openIt();
        await type();
        if (caret === 'out') { await top(page).getByRole('heading').first().click(); await sleep(300); }
        S.answer = false;
        S.asked.length = 0;
        await out(page, way);
        r.asked = S.asked.splice(0);
        r.open = await isOpen(page);
        if (r.asked.length && r.open) { r.kept = await left(); S.answer = true; await out(page, way); r.askedAgain = S.asked.splice(0); r.openAfterYes = await isOpen(page); }
        S.answer = true;
        if (await isOpen(page)) { await out(page, 'Close'); r.neededClose = true; S.asked.length = 0; }
        await openIt();
        r.reopened = await left();
        await out(page, 'Cancel');
        S.asked.length = 0;
    }
    return o;
}
const openDisable = async (page, email, item = 'Disable User') => { await menu(page, email, item); return side(page); };
/** "Disable User" or "Enable User" in full. `reason` null leaves the box as it came. */
async function toggle(page, email, item, reason, name) {
    const d = await openDisable(page, email, item);
    const o = {window: await describe(d)};
    if (reason !== null) await d.locator('textarea[name="disableReason"]').fill(reason);
    if (name) await snap(page, name);
    await press(page, 'OK');
    o.open = await isOpen(page);
    o.row = await read(page, email);
    o.menu = await menu(page, email);
    return o;
}
async function login(page, ctx, user) {
    await signOut(page).catch(() => {});
    await page.goto(`/index.php/${ctx}/en/login`);
    await page.locator('input#username').fill(user);
    await page.locator('input#password').evaluate((e) => e.removeAttribute('maxlength'));
    await page.locator('input#password').fill(`${user}${user}`);
    await page.locator('form#login button[type="submit"]').click();
    await page.waitForLoadState('load');
    await sleep(800); await idle(page);
    const err = (await page.locator('.pkp_form_error').allInnerTexts()).map((x) => flat(x));
    return {url: rel(page.url()), said: err};
}
const about = async (page, ctx, which, name) => { const r = await page.goto(`/index.php/${ctx}/en/about/${which}`); await idle(page); const s = await snap(page, name); return {status: r.status(), text: flat((s.text.main || '').replace(/^[\s\S]*?Home\s*\/\s*/, ''), 500)}; };

// ---- mail ----------------------------------------------------------------------------------------------------------
async function box(app, to, about) {
    const found = ((await app.mail._search({to, contains: about})).messages || []).reverse(), o = [];
    for (const m of found) { const f = await app.mail.fullMessage(m.ID); o.push({subject: f.Subject, from: `${f.From.Name} <${f.From.Address}>`, to: (f.To || []).map((x) => `${x.Name} <${x.Address}>`), cc: (f.Cc || []).length + (f.Bcc || []).length, replyTo: (f.ReplyTo || []).map((x) => x.Address), text: flat(f.Text, 500), html: flat((f.HTML || '').replace(/^[\s\S]*<body[^>]*>/, ''), 300)}); }
    return o;
}
const subjects = async (app, to) => (await box(app, to)).map((m) => m.subject);
async function typeBody(page, text) {
    await top(page).frameLocator('iframe').first().locator('body').click();
    await page.keyboard.type(text);
}
async function sendEmail(page, app, email, marker, name, limit) {
    await menu(page, email, 'Email');
    const d = await side(page), error = await errorOver(page, name);
    if (error) return {error, inbox: (await box(app, email, marker)).length};
    const o = {to: (await describe(d)).to};
    await d.locator('input[name="subject"]').fill(`Subject ${marker}`);
    await typeBody(page, `Body ${marker}`);
    if (name) await snap(page, `${name}-typed`);
    o.ms = await press(page, 'Send Email', limit);
    o.open = await isOpen(page);
    const s = await snap(page, name || 'email-sent-any');
    o.notices = s.notices;
    o.mail = await app.mail.find({to: email, contains: marker, timeoutMs: 6000}).then(() => box(app, email, marker), () => 'none within 6 s');
    return o;
}

// ---- the roles page ------------------------------------------------------------------------------------------------
const held = (page, role, n = 0) => page.locator('main tbody tr').filter({hasNot: page.locator('select[name="userGroupId"]')}).filter({has: page.locator('td:first-child', {hasText: new RegExp(`^\\s*${role}\\s*$`)})}).nth(n);
const lines = (page) => page.locator('main tbody tr').evaluateAll((trs) => trs.map((tr) => { const f = (s) => (s || '').replace(/\s+/g, ' ').trim(), s = tr.querySelector('select[name="masthead"]'); return [f(tr.cells[0]?.innerText), f(tr.cells[1]?.innerText), f(tr.cells[2]?.innerText), s ? f(s.options[s.selectedIndex]?.textContent) : f(tr.cells[3]?.innerText), f(tr.cells[tr.cells.length - 1]?.innerText)].join(' | '); }));
const ready = async (page) => { await page.locator('main tbody tr').first().waitFor({timeout: T}); await idle(page); };
async function edit(page, ctx, email) { await list(page, ctx); await menu(page, email, 'Edit'); await page.waitForURL(/management\/settings\/user\/\d+/, {timeout: T}); await ready(page); }
const said = async (page) => ((await isOpen(page)) ? flat(await top(page).innerText(), 300) : null);
/** "Remove Role" or the masthead list on a held row, the dialog confirmed; what the page says then and after a reload. */
async function act(page, role, what, name) {
    const o = {calls: []}, on = (r) => { if (/\/(endRole|masthead)\//.test(r.url())) o.calls.push(r.status()); };
    page.on('response', on);
    if (what === 'masthead') await held(page, role).locator('select[name="masthead"]').selectOption({label: OFF});
    else await held(page, role).getByRole('button', {name: 'Remove Role', exact: true}).click();
    await top(page).waitFor({timeout: T});
    o.dialog = await said(page);
    const yes = top(page).getByRole('button', {name: what === 'masthead' ? 'Confirm' : 'Remove Role', exact: true});
    if (await yes.count()) await yes.click(); else { o.refused = true; await top(page).getByRole('button').first().click(); }
    await sleep(1200); await idle(page);
    page.off('response', on);
    if (name) o.notices = (await snap(page, name)).notices;
    o.dialogAfter = await said(page);
    if (o.dialogAfter) { await top(page).getByRole('button').last().click(); await sleep(600); }
    o.rows = await lines(page);
    // The Site Administrator who ends their own last manager-level role loses this address on a press and a preprint server.
    await page.reload(); if (/authorizationDenied/.test(page.url())) { o.reload = 'access denied'; return o; }
    await ready(page);
    o.reload = await lines(page);
    return o;
}
async function accept(page, app, to, marker) {
    const m = await L.mailOf(app, to, marker);
    await signOut(page).catch(() => {});
    await page.goto(m.accept);
    const b = page.getByRole('button', {name: new RegExp(`^Accept And Continue to ${ACR[app.name]}`)});
    await b.waitFor({timeout: T}); await idle(page); await b.click();
    await top(page).waitFor({timeout: T});
    return said(page);
}
async function removeUser(page, email, answer = 'OK', name) {
    const items = await menu(page, email, 'Remove User');
    await top(page).waitFor({timeout: T});
    const o = {menu: items, dialog: await said(page), buttons: (await top(page).getByRole('button').allInnerTexts()).map((x) => flat(x))};
    if (name) await snap(page, `${name}-dialog`);
    const w = answer === 'OK' ? page.waitForResponse((r) => /remove-user/.test(r.url()), {timeout: T}) : null;
    await top(page).getByRole('button', {name: answer, exact: true}).click();
    if (w) { const r = await w; o.answer = `${r.status()} ${flat(await r.text().catch(() => ''), 160)}`; }
    await sleep(1200); await idle(page);
    const s = await snap(page, name ? `${name}-after` : 'remove-any');
    o.after = await said(page); o.notices = s.notices;
    if (o.after) { await top(page).getByRole('button', {name: 'OK', exact: true}).click(); await sleep(600); }
    o.row = await read(page, email);
    return o;
}

// ---- the Settings wizard's grid ------------------------------------------------------------------------------------
async function grid(page, contextId) {
    await page.goto(`/index.php/index/en/admin/wizard/${contextId}`);
    await idle(page);
    await page.getByRole('tab', {name: 'Users', exact: true}).first().click();
    await page.locator('[id^="component-grid-settings-user-usergrid"] tr.gridRow').first().waitFor({timeout: T});
    await idle(page);
}
const gridRow = (page, email) => page.locator('tr.gridRow').filter({hasText: email}).first();
async function gridPress(page, email, item) {
    const r = gridRow(page, email), next = r.locator('xpath=following-sibling::tr[1]');
    if (!(await next.getByRole('link', {name: item, exact: true}).isVisible().catch(() => false))) await r.locator('a.show_extras').click();
    await next.getByRole('link').first().waitFor({timeout: T});
    const names = (await next.getByRole('link').allInnerTexts()).map((x) => flat(x));
    if (item) await next.getByRole('link', {name: item, exact: true}).click();
    return names;
}
/** "Add User" in full, on the grid; the box ticked is "Generate Password" or "Notify User". */
async function addUser(page, app, ctx, username, tick, name) {
    const o = {};
    await grid(page, ctx.id);
    await page.getByRole('link', {name: 'Add User', exact: true}).first().click();
    const f = page.locator('form#userDetailsForm');
    await f.waitFor({timeout: T}); await idle(page); await sleep(500);
    await f.locator('input[name="givenName[en]"]').fill('Nina');
    await f.locator('input[name="familyName[en]"]').fill('Newcomer');
    await f.locator('input[name="email"]').fill(at(username));
    await f.locator('input[name="username"]').fill(username);
    if (tick === 'generatePassword') await f.locator('input[name="generatePassword"]').check();
    else { for (const n of ['password', 'password2']) await f.locator(`input[name="${n}"]`).fill('pass-u53vk2'); await f.locator('input[name="sendNotify"]').check(); }
    const from = Date.now();
    await f.getByRole('button', {name: 'OK', exact: true}).click();
    await page.locator('form#userRoleForm').waitFor({timeout: 90_000}).then(() => { o.step2 = true; }, () => { o.step2 = false; });
    o.ms = Date.now() - from;
    await idle(page);
    o.step1 = await snap(page, `${name}-step2`).then((s) => ({notices: s.notices, text: flat((s.text.dialog || '').replace(/^[\s\S]*?Close/, ''), 200)}));
    if (o.step2) {
        const r = page.locator('form#userRoleForm');
        await r.getByRole('checkbox', {name: 'Reader', exact: true}).first().check();
        await r.getByRole('button', {name: /^(OK|Save)$/}).first().click();
        await sleep(1500); await idle(page);
    }
    o.after = (await snap(page, `${name}-after`)).notices;
    await list(page, ctx.path);
    o.next = (await snap(page, `${name}-list`)).notices;
    o.row = await read(page, at(username));
    o.mail = await app.mail.find({to: at(username), timeoutMs: 6000}).then(() => box(app, at(username)), () => 'none within 6 s');
    return o;
}

// ====================================================================================================== the parts
const PARTS = {
    async levels(app, F, S, t) {
        const other = `${t}a`, mg = managers(app);
        await app.api.createContext({tag: other, users: [{username: `mga${t}`, roles: ['manager']}, person(`xe${t}`, 'Xena', 'Outside', ['author']), person(`xd${t}`, 'Xavi', 'Outdisabled', ['author'], {disabled: true})]});
        const rest = app.name === 'ops' ? [['sed', 'sectionEditor'], ['ebm', 'editorialBoardMember'], ['aut', 'author'], ['rea', 'reader']] : [['sed', 'sectionEditor'], ['cop', 'copyeditor'], ['fun', 'funding'], ['rev', 'externalReviewer'], ['aut', 'author'], ['rea', 'reader']];
        const c = await app.api.createContext({tag: t, users: [...[...mg, ...rest].map(([k, r]) => ({username: `${k}${t}`, roles: [r]})), person(`mem${t}`, 'Mira', 'Member', ['author', 'reader']),
            person(`nor${t}`, 'Nora', 'Norole', [], {pastRoles: [{role: 'reader'}]}), {username: `xe${t}`, roles: ['author']}, {username: `xd${t}`, roles: ['author']}]});
        const id = Object.fromEntries((c.users || []).map((u) => [u.username.replace(t, ''), u.id]));
        const p = await S.page();
        for (const [k] of [['admin'], ...mg]) await S.step(k, async () => {
            const me = k === 'admin' ? 'admin' : `${k}${t}`, o = F[k] = {menus: {}, edit: {}, email: {}, disable: {}};
            await signIn(p, me, {contextPath: t});
            await list(p, t);
            await snap(p, `levels-${k}-list`);
            for (const [r, e] of [['own', at(me)], ['member', at(`mem${t}`)], ['no role', at(`nor${t}`)], ['outside', at(`xe${t}`)], ['outside, disabled', at(`xd${t}`)], ['Site Administrator', 'admin@mail.test'], ...(mg.length > 1 ? [['another manager-level role', at(`${k === 'edi' ? 'ped' : 'edi'}${t}`)]] : [])]) {
                o.menus[r] = await menu(p, e);
                await menu(p, e, 'Email');
                const w = await side(p), error = await errorOver(p, `levels-${k}-email-disabled`);
                o.email[r] = error || (await describe(w)).to;
                if (!error) await out(p, 'Cancel');
                if (!['own', ...(k === 'admin' ? ['Site Administrator'] : [])].includes(r)) { const d = await describe(await openDisable(p, e, r === 'outside, disabled' ? 'Enable User' : 'Disable User')); o.disable[r] = {heading: d.heading, box: d.box !== null, controls: d.controls, text: flat(d.text, 200)}; await out(p, d.box !== null ? 'Cancel' : 'Close'); }
            }
            for (const [r, e] of [['own', at(me)], ['member', at(`mem${t}`)], ['no role', at(`nor${t}`)], ['outside', at(`xe${t}`)], ['Site Administrator', 'admin@mail.test']]) {
                const calls = [], on = (q) => { if (/\/api\/v1\/users\/\d+/.test(q.url())) calls.push(`${q.status()} ${rel(q.url())}`); };
                p.on('response', on); await edit(p, t, e); await sleep(1500); p.off('response', on);
                o.edit[r] = {url: rel(p.url()), rows: await lines(p), calls};
                if (r === 'Site Administrator') { const s = await snap(p, `levels-${k}-edit-admin`); Object.assign(o.edit[r], {text: flat(s.text.main, 500), dialog: flat(s.text.dialog, 160), buttons: (await wiz(p)).buttons}); }
            }
        });
        for (const [k] of rest) await S.step(k, async () => { await signIn(p, `${k}${t}`, {contextPath: t}); const r = await p.goto(`/index.php/${t}/en/management/settings/user/${id.mem}`); const s = await snap(p, `levels-${k}-typed`); F[k] = {status: r.status(), url: rel(s.url), text: flat(s.text.main, 160)}; });
        await S.step('signed out', async () => { await signOut(p); await p.goto(`/index.php/${t}/en/management/settings/user/${id.mem}`); F.out = {url: rel(p.url())}; });
        await S.step('administrator, Reader only', async () => {
            const r = `${t}r`, o = F.adminReader = {};
            await app.api.createContext({tag: r, users: [{username: `mgr${r}`, roles: ['manager']}, {username: 'admin', roles: ['reader']}, person(`mem${r}`, 'Rita', 'Target', ['author'])]});
            await signIn(p, 'admin'); await edit(p, r, 'admin@mail.test');
            o.ended = (await act(p, MGR[app.name], 'remove')).calls;
            await signIn(p, 'admin');
            for (const a of ['management/settings/access', 'management/access']) {
                const q = await p.goto(`/index.php/${r}/en/${a}`); await sleep(1500); const s = await snap(p, `levels-reader-${a.replace(/\W/g, '-')}`);
                o[a] = {status: q.status(), text: flat(s.text.main, 120), dialog: flat(s.text.dialog, 160)};
                if (!(await users(p).count()) && !(await p.locator('table').count())) continue;
                if (await isOpen(p)) { await top(p).getByRole('button', {name: 'OK', exact: true}).click(); await sleep(700); }
                o.menu = await menu(p, at(`mem${r}`)); o.own = await menu(p, 'admin@mail.test');
                o.email = await sendEmail(p, app, at(`mem${r}`), `admread${r}`, 'levels-reader-email');
                o.disable = await toggle(p, at(`mem${r}`), 'Disable User', '', 'levels-reader-disable');
                o.enable = await toggle(p, at(`mem${r}`), 'Enable User', '');
                o.remove = await removeUser(p, at(`mem${r}`), 'OK', 'levels-reader-remove');
                await menu(p, at(`mem${r}`), 'Edit'); await sleep(2500); const e = await snap(p, 'levels-reader-edit'); o.edit = {url: rel(e.url), text: flat(e.text.main, 160), dialog: flat(e.text.dialog, 160)};
                break;
            }
        });
    },

    async edit(app, F, S, t) {
        const to = at(`mem${t}`), se = SE[app.name];
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`mem${t}`, 'Mira', 'Member', ['sectionEditor', 'author', 'reader'], {affiliation: 'K2 University'}), person(`one${t}`, 'Otto', 'Onlyrole', ['author'])]});
        const p = await S.page(), v = await S.page('visitor');
        await signIn(p, `mgr${t}`, {contextPath: t});
        await edit(p, t, to);
        const s = await snap(p, 'edit-page');
        F.page = {url: rel(p.url()), wizard: await wiz(p), headings: await p.locator('main h1, main h2').evaluateAll((h) => h.map((x) => `${x.tagName}:${x.innerText.trim()}`)), breadcrumb: flat(s.text.main, 60)};
        await S.step('details', async () => {
            const before = F.page.wizard.readOnly, b = p.locator('main').getByRole('button', {name: 'View more details', exact: true}); await b.click(); await sleep(600); await idle(p);
            const x = await snap(p, 'edit-details'), w = await wiz(p);
            F.details = {before, after: w.readOnly, buttonsAfter: w.buttons, text: flat(x.text.main, 900), foldControls: (await p.locator('main').getByText(/less details|hide details|fewer/i).count()), stillThere: await b.count()};
        });
        await S.step('masthead', async () => { F.masthead = await act(p, se, 'masthead', 'edit-masthead'); await app.mail.find({to, timeoutMs: 10_000}).catch(() => {}); F.mailMasthead = await box(app, to); });
        await S.step('remove', async () => { F.remove = await act(p, se, 'remove', 'edit-remove'); await app.mail.find({to, subject: 'You have been removed from a role', timeoutMs: 10_000}).catch(() => {}); F.mailRemove = await box(app, to); });
        await S.step('again', async () => {
            await L.press(p, 'Add Another Role'); await L.fillRow(p, {role: se, masthead: ON}); await L.toCompose(p); await snap(p, 'edit-again-compose');
            F.sent = await L.invite(p, `Again${t}`); await edit(p, t, to); F.beforeAccept = await lines(p);
            F.accepted = await accept(v, app, to, `Again${t}`); await edit(p, t, to); await snap(p, 'edit-again'); F.again = await lines(p); await list(p, t); F.listRow = await read(p, to);
        });
        await S.step('last', async () => { await edit(p, t, at(`one${t}`)); F.last = await act(p, 'Author', 'remove', 'edit-last'); F.lastMail = await subjects(app, at(`one${t}`)); });
        await S.step('ways out', async () => {
            const o = F.waysOut = {};
            for (const way of ['Cancel', 'breadcrumb', 'Back']) for (const changed of [false, true]) {
                await edit(p, t, to);
                if (changed) { await L.press(p, 'Add Another Role'); await L.newRow(p).locator('select[name="userGroupId"]').selectOption({label: 'Editorial Board Member'}); }
                S.asked.length = 0; S.answer = true;
                if (way === 'Cancel') await p.locator('main').getByRole('button', {name: 'Cancel', exact: true}).click(); else if (way === 'Back') await p.goBack(); else await p.locator('main').getByRole('link', {name: 'Users & Roles', exact: true}).click();
                await sleep(1500); await idle(p); o[`${way}, ${changed ? 'a role row added' : 'nothing changed'}`] = {asked: S.asked.splice(0), url: rel(p.url())};
            }
        });
    },

    async addr(app, F, S, t) {
        const c = await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`mem${t}`, 'Mira', 'Member', ['author'])]});
        const mem = (c.users || []).find((u) => u.username === `mem${t}`).id, rosa = sql(app, "select user_id from users where username = 'reader.rosa'");
        const p = await S.page(), log = serverLog(app);
        for (const [who, ctx, real] of [['manager.maya', app.contextPath, rosa], [`mgr${t}`, t, mem]]) await S.step(who.replace(t, ''), async () => {
            await signIn(p, who, {contextPath: ctx});
            const o = F[who.replace(t, '')] = {};
            for (const end of [`/${real}`, `/${real}/`, `/${real}/more`, '', '/', '/0', '/999999', '/abc', `/${real}abc`, `/${real}.5`, '/-5', '/%20']) {
                const from = log.mark(), r = await p.goto(`/index.php/${ctx}/en/management/settings/user${end}`).catch((e) => ({status: () => flat(e.message, 100)}));
                await sleep(300); await idle(p); const s = await snap(p, `addr-${ctx === t ? 'scratch' : 'maya'}${end.replace(real, 'ID').replace(/\W/g, '_') || '-nothing'}`);
                o[end.replace(real, 'ID') || '(nothing)'] = {status: r && r.status(), title: s.title, text: flat(s.text.main, 200), dialog: flat(s.text.dialog, 120), log: log.since(from, {only: `/${ctx}/`}).filter((l) => /PHP|Uncaught/.test(l)).map((l) => flat(l.replace(/^\[[^\]]+\]\s*/, '').replace(/ in \/\S*\//, ' in '), 170)).slice(0, 2)};
            }
        });
    },

    async email(app, F, S, t) {
        await app.api.createContext({tag: `${t}a`, users: [person(`xe${t}`, 'Xena', 'Outside', ['author'])]});
        const c = await app.api.createContext({tag: t, context: {contactName: 'K2 Principal', contactEmail: `pc${t}@mail.test`}, users: [...managers(app).map(([k, r]) => person(`${k}${t}`, k.toUpperCase(), 'Sender', [r])), person(`mem${t}`, 'Mira', "O'Member", ['author']), person(`dis${t}`, 'Dora', 'Disabled', ['author'], {disabled: true}),
            person(`nor${t}`, 'Nora', 'Norole', [], {pastRoles: [{role: 'reader'}]}), {username: `xe${t}`, roles: ['author']}]});
        const p = await S.page(), to = at(`mem${t}`), logs = () => sql(app, `select count(*) from email_log where recipients like '%${t}%' or subject like '%${t}%'`);
        await signIn(p, `mgr${t}`, {contextPath: t}); await list(p, t);
        await S.step('refusals', async () => {
            await menu(p, to, 'Email'); const d = await side(p); const o = F.refusals = {window: await describe(d)}; await snap(p, 'email-window'); await d.screenshot({path: kit.outFile('email-window-shot.png')}).catch(() => {});
            const sent = []; const on = (r) => { if (/send-email/.test(r.url())) sent.push(r.status()); }; p.on('response', on);
            const tryIt = async (k) => { sent.length = 0; await d.getByRole('button', {name: 'Send Email'}).click(); await sleep(900); const said = await p.locator('body').getByText('Please provide the email body text.').evaluateAll((e) => e.map((x) => { const r = x.getBoundingClientRect(); return `${x.closest('[role="dialog"]') ? 'in the window' : 'on the page'} ${Math.round(r.x)},${Math.round(r.y)} ${r.width > 1 ? 'seen' : 'not seen'}`; })); const s = await snap(p, `email-${k}`); o[k] = {said, sent: [...sent], errors: (await d.locator('label.error:visible').evaluateAll((e) => e.map((x) => `${x.htmlFor}: ${x.innerText}`))), inWindow: (await d.locator('.pkp_notification:visible, .notifyFormError:visible').allInnerTexts()).map((x) => flat(x)), toasts: s.notices, open: await isOpen(p), ...((await d.locator('#sendEmailForm').count()) ? {body: flat(await d.frameLocator('iframe').first().locator('body').innerText()), subject: await d.locator('input[name="subject"]').inputValue()} : {})}; };
            await tryIt('both-empty');
            await typeBody(p, `Hello ${t}`); await tryIt('subject-empty');
            await d.locator('input[name="subject"]').fill(`Hello ${t}`); await d.frameLocator('iframe').first().locator('body').click(); await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.press('Delete'); await tryIt('body-empty');
            await d.locator('input[name="subject"]').fill(`Filled ${t}`); await typeBody(p, 'Filled at last'); await tryIt('filled'); p.off('response', on);
            await app.mail.find({to, contains: `Filled ${t}`, timeoutMs: 10_000}).catch(() => {}); o.inbox = await box(app, to);
        });
        await S.step('formatted', async () => {
            await list(p, t); await menu(p, to, 'Email'); const d = await side(p); await d.locator('input[name="subject"]').fill(`Ünïcode & <tag> "${t}f"`); await typeBody(p, 'First line {$recipientName}'); await p.keyboard.press('Enter'); await p.keyboard.type('Second <b>line</b>'); await press(p, 'Send Email');
            await app.mail.find({to, contains: 'Second', timeoutMs: 10_000}).catch(() => {}); F.formatted = await box(app, to, 'Second');
        });
        await S.step('rows', async () => { const o = F.rows = {}; for (const [k, u] of [['own', `mgr${t}`], ['outside', `xe${t}`], ['disabled', `dis${t}`], ['no role', `nor${t}`], ['Site Administrator', 'admin']]) { await list(p, t); o[k] = await sendEmail(p, app, at(u), `${t}${k.slice(0, 3)}`, `email-to-${k.replace(/\W/g, '-')}`); } });
        await S.step('kept', async () => { F.emailLog = logs(); await list(p, t); F.nextPage = (await snap(p, 'email-next-page')).notices; });
        await S.step('ways out', async () => {
            const n = (await box(app, to)).length;
            F.waysOut = await waysOut(p, S, {openIt: async () => { await menu(p, to, 'Email'); await side(p); }, type: async () => { await top(p).locator('input[name="subject"]').click(); await p.keyboard.type('Never sent'); }, left: async () => (await describe(top(p))).subject});
            await list(p, t); await menu(p, to, 'Email'); await side(p); await typeBody(p, 'Only the body'); S.answer = false; S.asked.length = 0; await out(p, 'Cancel'); F.bodyOnly = {asked: S.asked.splice(0), open: await isOpen(p)}; S.answer = true;
            await list(p, t); await sendEmail(p, app, to, `${t}control`); F.afterWaysOut = {before: n, after: (await box(app, to)).length};
        });
        for (const k of ['admin', ...managers(app).slice(1).map(([x]) => x)]) await S.step(`by ${k}`, async () => { await signIn(p, k === 'admin' ? 'admin' : `${k}${t}`, {contextPath: t}); await list(p, t); F[`by ${k}`] = await sendEmail(p, app, to, `${t}by${k}`, `email-by-${k}`); });
        F.contextId = c.contextId;
    },

    /** Where the empty body's message stands at each browser window size: the window draws it in place or hands it to the page. */
    async heights(app, F, S, t) {
        await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`mem${t}`, 'Mira', 'Member', ['author'])]});
        const p = await S.page(), to = at(`mem${t}`);
        await signIn(p, `mgr${t}`, {contextPath: t});
        for (const [w, h] of [[1280, 720], [1280, 900], [1280, 1400], [800, 600]]) await S.step(`${w}x${h}`, async () => {
            await p.setViewportSize({width: w, height: h}); await list(p, t); await menu(p, to, 'Email'); const d = await side(p);
            await d.locator('input[name="subject"]').fill(`Hello ${t}`); await d.getByRole('button', {name: 'Send Email'}).click(); await sleep(900);
            const spots = await p.locator('body').getByText('Please provide the email body text.').evaluateAll((e) => e.map((x) => { const r = x.getBoundingClientRect(); return `${x.closest('form') ? 'in the form' : x.closest('[role="dialog"]') ? 'in the window' : 'on the page'} ${Math.round(r.x)},${Math.round(r.y)} ${r.width > 1 ? 'seen' : 'not seen'}`; }));
            const s = await snap(p, `heights-${w}x${h}`);
            await sleep(9000); F[`${w}x${h}`] = {spots, toasts: s.notices, tenSecondsLater: await p.locator('body').getByText('Please provide the email body text.').filter({visible: true}).count(), open: await isOpen(p)};
            S.answer = true; await out(p, 'Cancel');
        });
        F.inbox = (await box(app, to)).length;
    },

    async disable(app, F, S, t) {
        const se = 'sectionEditor';
        await app.api.createContext({tag: `${t}a`, users: [person(`fut${t}`, 'Felix', 'Later', ['author'])]});
        const c = await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`dia${t}`, 'Dina', 'Disabled', [se, 'author']), person(`dip${t}`, 'Percy', 'Pasteditor', ['author'], {pastRoles: [{role: se, dateStart: '2024-01-01', dateEnd: '2025-01-01'}]}),
            person(`rhe${t}`, 'Rhea', 'Oneended', ['author'], {pastRoles: [{role: 'reader'}]}), person(`all${t}`, 'Alma', 'Allended', [], {pastRoles: [{role: 'author'}, {role: 'reader'}]}), person(`cho${t}`, 'Chad', 'Chosen', ['author'])]});
        const p = await S.page(), v = await S.page('visitor'), to = at(`dia${t}`);
        await signIn(p, `mgr${t}`, {contextPath: t}); await list(p, t);
        await S.step('window', async () => { const d = await openDisable(p, to); F.window = await describe(d); await snap(p, 'disable-window'); await out(p, 'Cancel'); });
        await S.step('A6', async () => { const o = F.A6 = {}; for (const [k, u] of [['one ended', 'rhe'], ['all ended', 'all'], ['none ended', 'dia'], ['past editor', 'dip']]) { await list(p, t); const e = at(`${u}${t}`); o[k] = {row: await read(p, e)}; o[k].line = (await describe(await openDisable(p, e))).text.slice(0, 120); await snap(p, `disable-a6-${u}`); await out(p, 'Cancel'); } });
        await S.step('ways out', async () => { await list(p, t); F.waysOut = await waysOut(p, S, {openIt: () => openDisable(p, to), type: async () => { await top(p).locator('textarea[name="disableReason"]').click(); await p.keyboard.type('Never kept'); }, left: async () => (await describe(top(p))).box}); F.afterWaysOut = {row: await read(p, to), menu: await menu(p, to)}; });
        const pages = {public: 'index', profile: 'user/profile', submission: 'submission', dashboard: 'dashboard/mySubmissions'}, sess = {};
        await S.step('sessions before', async () => {
            await login(v, t, `dia${t}`); // the first sign-in rehashes the seeded password and ends the others
            for (const k of Object.keys(pages)) { const x = await S.context(k); await signIn(x, `dia${t}`, {contextPath: t}); await x.goto(`/index.php/${t}/en/user/profile`); await idle(x); sess[k] = x; }
            await signOut(v).catch(() => {}); F.about = {mastheadBefore: await about(v, t, 'editorialMasthead', 'disable-masthead-before'), historyBefore: await about(v, t, 'editorialHistory', 'disable-history-before')};
        });
        await S.step('disabled', async () => { await list(p, t); const r = 'Test & <b>bold</b>\nsecond line'; F.disabled = await toggle(p, to, 'Disable User', r, 'disable-typed'); await snap(p, 'disable-after'); await list(p, t); F.reload = {row: await read(p, to), menu: await menu(p, to)}; F.dip = await toggle(p, at(`dip${t}`), 'Disable User', ''); });
        await S.step('sessions after', async () => { F.sessions = {}; for (const [k, a] of Object.entries(pages)) { const r = await sess[k].goto(`/index.php/${t}/en/${a}`); await sleep(500); const s = await snap(sess[k], `disable-session-${k}`); F.sessions[k] = {status: r && r.status(), url: rel(s.url), signIn: /\bLogin\b/.test(`${s.text.header} ${s.text.main}`), text: flat(s.text.main, 140)}; } });
        await S.step('login', async () => { F.login = await login(v, t, `dia${t}`); await snap(v, 'disable-login'); F.loginNoReason = await login(v, t, `dip${t}`); });
        await S.step('about', async () => { F.about.mastheadAfter = await about(v, t, 'editorialMasthead', 'disable-masthead-after'); F.about.historyAfter = await about(v, t, 'editorialHistory', 'disable-history-after'); });
        await S.step('still possible', async () => {
            await edit(p, t, to); const s = await snap(p, 'disable-edit-page'); F.editPage = {text: flat(s.text.main, 420), buttons: (await wiz(p)).buttons, rows: await lines(p)};
            await L.open(p, t); await L.search(p, to).catch((e) => { F.searchError = flat(e.message, 200); }); const w = await snap(p, 'disable-invite'); F.invite = {text: flat(w.text.main, 420), buttons: (await wiz(p)).buttons};
            await list(p, t); await menu(p, to, 'Merge user'); await top(p).locator('tr.gridRow').first().waitFor({timeout: T}); await idle(p); F.mergeWindow = flat(await top(p).innerText(), 300); await snap(p, 'disable-merge-window');
        });
        await S.step('merged', async () => {
            const target = top(p).locator('tr.gridRow').filter({hasText: at(`cho${t}`)}).first(), link = target.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Merge into this User', exact: true});
            if (!(await link.isVisible())) await target.locator('a.show_extras').click(); await link.click(); const q = p.getByRole('dialog').filter({hasText: 'will not exist afterwards'}).last(); await q.waitFor({timeout: T}); await q.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2500); await idle(p); await list(p, t); F.merged = {old: await read(p, to), chosen: await read(p, at(`cho${t}`))};
        });
        F.contextId = c.contextId;
    },

    async enable(app, F, S, t) {
        const c = await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`ena${t}`, 'Dirk', 'Reason', ['author']), person(`gri${t}`, 'Greta', 'Gridreason', ['author'], {pastRoles: [{role: 'reader'}]})]});
        const p = await S.page(), v = await S.page('visitor'), to = at(`ena${t}`), u = `ena${t}`;
        await signIn(p, `mgr${t}`, {contextPath: t}); await list(p, t);
        const o = F.list = {};
        await S.step('list', async () => {
            o.disabled = await toggle(p, to, 'Disable User', 'Spam'); o.login1 = await login(v, t, u);
            const d = await openDisable(p, to, 'Enable User'); await d.locator('textarea[name="disableReason"]').fill('Typed, then cancelled'); await out(p, 'Cancel'); o.cancelled = {row: await read(p, to), open: await isOpen(p)}; if (await isOpen(p)) await out(p, 'Close');
            await list(p, t); o.enabled = await toggle(p, to, 'Enable User', 'Appeal accepted', 'enable-window'); await list(p, t); o.reload = {row: await read(p, to), menu: await menu(p, to)}; o.login2 = await login(v, t, u);
            o.again = await toggle(p, to, 'Disable User', null, 'enable-disabled-again'); o.login3 = await login(v, t, u);
            o.kept = await toggle(p, to, 'Enable User', null); o.cleared = await toggle(p, to, 'Disable User', ''); o.login4 = await login(v, t, u); o.empty = await toggle(p, to, 'Enable User', null);
        });
        await S.step('grid', async () => {
            const g = F.grid = {}, e = at(`gri${t}`); await signIn(p, 'admin');
            for (const [k, item, reason] of [['disable', 'Disable User', 'Grid spam'], ['enable', 'Enable', 'Grid appeal'], ['again', 'Disable User', null]]) {
                await grid(p, c.contextId); g[k] = {items: await gridPress(p, e, item)}; const d = await side(p); g[k].window = await describe(d); await snap(p, `enable-grid-${k}`);
                if (reason !== null) await d.locator('textarea[name="disableReason"]').fill(reason); await press(p, 'OK'); g[k].open = await isOpen(p);
            }
            g.login = await login(v, t, `gri${t}`);
        });
    },

    async reach(app, F, S, t) {
        const other = `${t}a`;
        await app.api.createContext({tag: other, users: [{username: `mga${t}`, roles: ['manager']}, person(`two${t}`, 'Tess', 'Twojournals', ['manager']), ...['xa', 'xb'].map((k) => person(`${k}${t}`, 'Xena', k, ['author'])), person(`xd${t}`, 'Xavi', 'Outdisabled', ['author'], {disabled: true}),
            ...['ea', 'eb'].map((k) => person(`${k}${t}`, 'Emil', k, [], {pastRoles: [{role: 'author'}]}))]});
        await app.api.createContext({tag: t, users: [...managers(app).map(([k, r]) => ({username: `${k}${t}`, roles: [r]})), {username: `two${t}`, roles: ['manager']}, ...['xa', 'xb', 'xd', 'ea', 'eb'].map((k) => ({username: `${k}${t}`, roles: ['author']}))]});
        const p = await S.page();
        for (const [k] of managers(app)) await S.step(k, async () => {
            await signIn(p, `${k}${t}`, {contextPath: t}); const o = F[k] = {};
            for (const [r, u, item] of [['current elsewhere', `xa${t}`, 'Disable User'], ['disabled, current elsewhere', `xd${t}`, 'Enable User'], ['Site Administrator', 'admin', 'Disable User']]) {
                await list(p, t); const m = await menu(p, at(u)); const d = await openDisable(p, at(u), item); o[r] = {menu: m, window: await describe(d), buttons: (await d.getByRole('button').allInnerTexts()).map((x) => flat(x)).filter(Boolean)};
                const s = await snap(p, `reach-${k}-${r.replace(/\W/g, '-')}`); o[r].notices = s.notices; await out(p, 'Close'); o[r].open = await isOpen(p); await list(p, t); o[r].reload = await read(p, at(u));
            }
        });
        await S.step('ended elsewhere', async () => { await signIn(p, `mgr${t}`, {contextPath: t}); await list(p, t); F.ended = {menu: await menu(p, at(`ea${t}`)), off: await toggle(p, at(`ea${t}`), 'Disable User', ''), on: await toggle(p, at(`ea${t}`), 'Enable User', '')}; });
        await S.step('manager of both', async () => { await signIn(p, `two${t}`, {contextPath: t}); await list(p, t); F.both = {off: await toggle(p, at(`xa${t}`), 'Disable User', ''), on: await toggle(p, at(`xa${t}`), 'Enable User', ''), onDisabled: await toggle(p, at(`xd${t}`), 'Enable User', '')}; });
        await S.step('Site Administrator', async () => { await signIn(p, 'admin'); await list(p, t); F.admin = {off: await toggle(p, at(`xb${t}`), 'Disable User', ''), own: await menu(p, 'admin@mail.test')}; });
    },

    async remove(app, F, S, t) {
        const other = `${t}a`, to = at(`rem${t}`), mg = managers(app);
        await app.api.createContext({tag: other, users: [{username: `mga${t}`, roles: ['manager']}, person(`rem${t}`, 'Yara', 'Removed', ['author'])]});
        await app.api.createContext({tag: t, users: [...mg.map(([k, r]) => ({username: `${k}${t}`, roles: [r]})), {username: 'admin', roles: ['reader']}, {username: `rem${t}`, roles: ['sectionEditor', 'author', 'reader']}, ...mg.map(([k]) => person(`by${k}${t}`, 'Bea', k, ['author'])), person(`byadm${t}`, 'Bea', 'Adm', ['author'])]});
        const p = await S.page(), v = await S.page('visitor');
        await signIn(p, `mgr${t}`, {contextPath: t}); await list(p, t);
        await S.step('full', async () => {
            const o = F.full = {before: await read(p, to), masthead: await about(v, t, 'editorialMasthead', 'remove-masthead-before'), history: await about(v, t, 'editorialHistory', 'remove-history-before')};
            o.cancel = await removeUser(p, to, 'Cancel', 'remove-cancel'); o.ok = await removeUser(p, to, 'OK', 'remove-ok'); o.menuAfter = await menu(p, to); await list(p, t); o.reload = {row: await read(p, to), menu: await menu(p, to)};
            o.mastheadAfter = await about(v, t, 'editorialMasthead', 'remove-masthead-after'); o.historyAfter = await about(v, t, 'editorialHistory', 'remove-history-after');
            await edit(p, t, to); await snap(p, 'remove-roles-page'); o.rolesPage = await lines(p);
            await list(p, t); await sendEmail(p, app, to, `${t}control`); o.inbox = await subjects(app, to); o.login = await login(v, t, `rem${t}`);
            await signIn(v, `mga${t}`, {contextPath: other}); await list(v, other); o.elsewhere = await read(v, to);
        });
        await S.step('Site Administrator row', async () => { await list(p, t); const o = F.adminRow = {before: await read(p, 'admin@mail.test')}; o.ok = await removeUser(p, 'admin@mail.test', 'OK', 'remove-admin'); await list(p, t); o.reload = {row: await read(p, 'admin@mail.test'), menu: await menu(p, 'admin@mail.test')}; });
        for (const [k] of [...mg, ['admin']]) await S.step(`by ${k}`, async () => { await signIn(p, k === 'admin' ? 'admin' : `${k}${t}`, {contextPath: t}); await list(p, t); const e = at(k === 'admin' ? `byadm${t}` : `by${k}${t}`); F[`by ${k}`] = {own: await menu(p, k === 'admin' ? 'admin@mail.test' : at(`${k}${t}`)), done: await removeUser(p, e)}; });
    },

    async future(app, F, S, t) {
        const other = `${t}a`, se = SE[app.name], only = at(`onl${t}`), both = at(`bot${t}`), third = at(`thi${t}`), fourth = at(`fou${t}`);
        await app.api.createContext({tag: other, users: [person(`onl${t}`, 'Olga', 'Onlylater', ['author'])]});
        const c = await app.api.createContext({tag: t, users: [{username: `mgr${t}`, roles: ['manager']}, person(`bot${t}`, 'Boris', 'Bothroles', ['author']), person(`thi${t}`, 'Thea', 'Third', ['author']), person(`fou${t}`, 'Fay', 'Fourth', ['author'])]});
        const p = await S.page(), v = await S.page('visitor'); await signIn(p, `mgr${t}`, {contextPath: t});
        await S.step('invited', async () => { F.invited = {}; for (const [k, e] of [['only', only], ['both', both], ['third', third], ['fourth', fourth]]) { await L.send(p, t, {to: e, role: se, date: LATER, marker: `Later${k}${t}`}); F.invited[k] = await accept(v, app, e, `Later${k}${t}`); } });
        await S.step('only', async () => { await list(p, t); await snap(p, 'future-list'); const o = F.only = {row: await read(p, only)}; o.window = (await describe(await openDisable(p, only))).text.slice(0, 90); await out(p, 'Close'); await list(p, t); o.ok = await removeUser(p, only, 'OK', 'future-only'); o.menuAfter = await menu(p, only); await list(p, t); o.reload = {row: await read(p, only), menu: await menu(p, only)}; await edit(p, t, only); o.rolesPage = await lines(p); o.removeRole = await act(p, se, 'remove', 'future-only-role'); });
        await S.step('both', async () => { await list(p, t); const o = F.both = {row: await read(p, both)}; o.first = await removeUser(p, both, 'OK', 'future-both-1'); await list(p, t); o.reload = {row: await read(p, both), menu: await menu(p, both)}; o.second = await removeUser(p, both, 'OK', 'future-both-2'); await list(p, t); o.reload2 = await read(p, both); await edit(p, t, both); o.rolesPage = await lines(p); });
        await S.step('Remove Role beside a current one', async () => { await edit(p, t, third); F.third = {before: await lines(p), act: await act(p, se, 'remove', 'future-third'), mail: await subjects(app, third)}; await list(p, t); F.third.row = await read(p, third); });
        await S.step('the older grid', async () => {
            await signIn(p, 'admin'); await grid(p, c.contextId); const o = F.grid = {rowBefore: flat(await gridRow(p, fourth).innerText())}; o.items = await gridPress(p, fourth, 'Edit User'); const f = p.locator('form#userDetailsForm'); await f.waitFor({timeout: T}); await idle(p); await sleep(500); await snap(p, 'future-grid-edit');
            const b = f.locator('input[name="userGroupIds[]"]').and(p.getByRole('checkbox', {name: se, exact: true})); o.ticked = await b.isChecked(); if (o.ticked) await b.uncheck(); await press(p, 'OK'); await snap(p, 'future-grid-after'); await list(p, t); o.list = await read(p, fourth); await edit(p, t, fourth); o.rolesPage = await lines(p);
            await grid(p, c.contextId); o.onlyItems = await gridPress(p, only); o.onlyRowText = flat(await gridRow(p, only).innerText()); await snap(p, 'future-grid-only'); // no "Remove" there
            await list(p, t); o.onlyRow = await read(p, only);
        });
        await S.step('its day', async () => { // the start date moved to yesterday on the scratch row: what the day itself brings
            sql(app, `update user_user_groups set date_start = now() - interval '1 day' where date_start > now() and user_id = (select user_id from users where username = 'bot${t}')`);
            await signIn(p, `mgr${t}`, {contextPath: t}); await list(p, t); F.itsDay = {row: await read(p, both), login: await login(v, t, `bot${t}`)}; const r = await v.goto(`/index.php/${t}/en/dashboard/editorial`); F.itsDay.dashboard = {status: r.status(), text: flat((await snap(v, 'future-its-day')).text.main, 120)};
        });
    },

    async down(app, F, S, t) {
        const seed = async (x) => { const c = await app.api.createContext({tag: x, context: {contactName: 'K2 Principal', contactEmail: `pc${x}@mail.test`}, users: [{username: `mgr${x}`, roles: ['manager']}, person(`mem${x}`, 'Mira', 'Member', ['sectionEditor', 'author'])]}); return {x, path: x, id: c.contextId}; };
        const drive = async (a, c, k, o) => {
            const b = await launch(a), p = b.page, to = at(`mem${c.x}`);
            const step = async (n, fn) => { try { o[n] = await fn(); } catch (e) { F.errors[`${k} ${n}`] = flat(e.message, 300); await snap(p, `down-failed-${k}-${n}`); } record('facts-down', F); };
            try {
                await signIn(p, `mgr${c.x}`, {contextPath: c.path}); await list(p, c.path);
                await step('email', async () => { const r = await sendEmail(p, a, to, `${c.x}mail`, `down-${k}-email`, k === 'silent' ? 200_000 : 20_000); r.nextPage = (await list(p, c.path), (await snap(p, `down-${k}-email-next`)).notices); await p.reload(); await idle(p); r.reload = (await snap(p, `down-${k}-email-reload`)).notices; return r; });
                if (k === 'silent') return;
                await step('roles page', async () => { await edit(p, c.path, to); const r = {masthead: await act(p, SE[app.name], 'masthead', `down-${k}-masthead`), remove: await act(p, SE[app.name], 'remove', `down-${k}-remove`)}; await sleep(3000); r.mail = await subjects(a, to); return r; });
                await signIn(p, 'admin');
                await step('Add User, password generated', () => addUser(p, a, c, `gen${c.x}`, 'generatePassword', `down-${k}-generate`));
                await step('Add User, notified', () => addUser(p, a, c, `not${c.x}`, 'sendNotify', `down-${k}-notify`));
            } finally { await b.close(); }
        };
        const up = await seed(`${t}u`), closed = await seed(`${t}c`), silent = await seed(`${t}s`);
        const mute = net.createServer(() => {}); await new Promise((r) => mute.listen(0, '127.0.0.1', r));
        const log = (own) => fs.readFileSync(own.logFile, 'utf8').split('\n').filter((l) => /mail|smtp|connection could not|transport|PHP/i.test(l) && !/GET|POST|Accepted|Closing|^#\d|\.php\(\d+\): /.test(l)).slice(-8).map((l) => flat(l, 220));
        const copies = [];
        try {
            F.up = {}; await drive(app, up, 'up', F.up);
            for (const [k, port, c] of [['closed', 1, closed], ['silent', mute.address().port, silent]]) copies.push([k, c, await ownServer(app, {config: [['email', 'smtp_server', '127.0.0.1'], ['email', 'smtp_port', String(port)]]})]);
            await give(); free = true;
            for (const [k, c, own] of copies) { F[k] = {}; await drive(own.app, c, k, F[k]); F[k].log = log(own); record('facts-down', F); }
        } finally { for (const [, , own] of copies) await own.close(); mute.close(); mute.unref(); }
    },
};

kit.forEachApp(async (app) => {
    lockApp = app.name;
    for (const part of process.env.PART ? process.env.PART.split(',') : Object.keys(PARTS)) {
        free = false;
        await take();
        const t = tag('u53vk2').toLowerCase(), F = {app: app.name, run: process.env.PROBE_RUN || null, tag: t, errors: {}}, opened = {}, from = Date.now();
        const S = {
            asked: [], answer: true,
            async page(name = 'manager') {
                if (!opened[name]) { opened[name] = await launch(app); if (name === 'manager') opened[name].page.on('dialog', (d) => { if (d.type() !== 'beforeunload' || !S.quiet) S.asked.push(`${d.type()}: ${flat(d.message())}`); (S.answer ? d.accept() : d.dismiss()).catch(() => {}); }); }
                return opened[name].page;
            },
            async context(name) { const x = await opened.manager.browser.newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}}); opened[`ctx ${name}`] = {close: () => x.close()}; return x.newPage(); },
            async step(name, fn) {
                try { await fn(); } catch (e) { F.errors[name] = String(e.message || e).split('\n').slice(0, 4).join(' ').slice(0, 500); console.log(`[${app.name}] ${part}/${name} FAILED: ${F.errors[name]}`); if (opened.manager) await snap(opened.manager.page, `${part}-failed-${name.replace(/\W/g, '-')}`).catch(() => {}); }
                S.answer = true; record(`facts-${part}`, F);
            },
        };
        try { await PARTS[part](app, F, S, t); } catch (e) { F.errors.top = String(e.stack || e).slice(0, 700); console.log(`[${app.name}] ${part} FAILED: ${e.message}`); } finally {
            record(`facts-${part}`, F);
            for (const [k, b] of Object.entries(opened).reverse()) await b.close().catch(() => console.log(`close ${k}`));
            await give();
        }
        console.log(`[${app.name}] ${part} done in ${Math.round((Date.now() - from) / 1000)} s, errors: ${Object.keys(F.errors).join(', ') || 'none'}`);
    }
});
