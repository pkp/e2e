// U53 on stable-3_5_0, claim check, chunk K5: the four facts the persona read could not settle, and the short address for a
// Site Administrator with no role. Spec: Actors ("Open the Users list", "Edit", "Remove User"), Fields "Add User" ›
// "Username", Rules 3a, 8, 14, 15, 20a; register A2, A18, A20, A27. Every part seeds its own scratch contexts (tag
// u53vk5…); publicknowledge and the roster are not touched. Records, asserts nothing.
//
// PART=… (default all, in this order):
//   second    a second Site Administrator's row on Settings › Users & Roles, pressed by the first one, by the second on the
//             first one's row, and by the journal's manager: "Edit" (the page, its ways on and out), "Remove User" › "Cancel"
//             and "OK", read on the page and after a reload; controls: a plain user's row and the presser's own
//   dated     OJS, OMP (OPS has no Users XML import): "Remove User" on users who hold an ordinary role and one with an end
//             date still to come, by the manager and by the Site Administrator; row, roles page, "Editorial Masthead"
//   username  "Add User" › "Username": the 33rd character typed and put in at once, a capital, a space, a full stop, two
//             hyphens in a row, and "Suggest" on a name that makes more than 32 characters
//   norole    a Site Administrator who never had a role in the context, and one whose roles there ended ("Remove" on their
//             own row of the Settings wizard's "Users" grid), at {context}/management/access and …/settings/access; the
//             tabs, the row menus, a row's "Edit", whether the page has its side menu; control: with the manager role
//
// Run (per app; twice, PROBE_RUN=s1 then s2; the parts and apps side by side through bin/par.sh):
//   PKP_E2E_LINE=stable-3_5_0 PART=second PROBE_RUN=s1 PROBE_FEATURE=U53-stable-3_5_0 PROBE_AGENT=ccK5 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U53-stable-3_5_0/K5/k5.js
// The second Site Administrator is one user_user_groups row, deleted in a finally (`left` reads 0). No other script is needed;
// the import file is written and read by this one through outFile().
// Facts: k5-<part>-<run>-<app>.json; snapshots <part>-<label>-<run>-<app>.json.
const fs = require('fs');
const {forEachApp, launch, signIn, screen, shot, record, idle, tag, sql, outFile} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's0';
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const em = (u) => (u === 'admin' ? 'admin@mail.test' : `${u}@mail.test`);
const SE = {ojs: 'Section editor', omp: 'Series editor', ops: 'Moderator'};
const FUTURE = `${new Date().getUTCFullYear() + 1}-06-01`;

async function snap(page, name) {
    const s = await screen(page).catch((e) => ({url: page.url(), text: {}, aria: {}, notices: [], screenError: flat(e.message, 300)}));
    record(name, s);
    await shot(page, name, {viewport: true}).catch(() => {});
    return s;
}
const table = (page) => page.getByRole('table', {name: /^Current Users \(/});
const row = (page, email) => table(page).locator('tbody tr').filter({hasText: email}).first();
async function gotoList(page, ctx, addr = 'management/settings/access') {
    await page.goto(`/index.php/${ctx}/en/${addr}`);
    await table(page).locator('tbody tr').first().waitFor({timeout: T}); await idle(page);
}
async function openMenu(page, email) {
    await row(page, email).getByRole('button').last().click(); await page.getByRole('menuitem').first().waitFor({timeout: T});
    return (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60));
}
async function closeMenu(page) {
    for (let i = 0; i < 4 && (await page.getByRole('menuitem').count()); i++) { await page.keyboard.press('Escape'); await sleep(300); if (await page.getByRole('menuitem').count()) { await page.locator('main h1').first().click(); await sleep(300); } }
}
const cells = async (page, email) => ((await row(page, email).count()) ? (await row(page, email).getByRole('cell').allInnerTexts()).map((x) => flat(x, 200)) : null);
/** The row as it stands: its cells and its menu. */
async function at(page, email) { const o = {cells: await cells(page, email)}; if (o.cells) { o.menu = await openMenu(page, email); await closeMenu(page); } return o; }
async function press(page, email, item) { const menu = await openMenu(page, email); await page.getByRole('menuitem', {name: item, exact: true}).click(); return menu; }
const roleRows = (page) => page.locator('main tbody tr').evaluateAll((rs) => rs.map((r) => [...r.cells].map((c) => { const s = c.querySelector('select'); return (s ? s.options[s.selectedIndex]?.text : c.innerText || '').replace(/\s+/g, ' ').trim(); }).join(' | ')));
const dialogText = async (page) => { const d = page.getByRole('dialog'); return (await d.count()) ? flat(await d.last().innerText(), 500) : null; };
const dbRoles = (app, ctxId, uid) => sql(app, `select ug.role_id, coalesce(uug.date_start::text,'NULL'), coalesce(uug.date_end::text,'NULL') from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id where uug.user_id=${uid} and ug.context_id=${ctxId} order by uug.user_user_group_id`).split('\n').filter(Boolean);
/** Watch one press's own answers. */
function answers(page, re) {
    const got = []; const on = async (r) => { if (re.test(r.url())) { const b = await r.text().catch(() => ''); got.push(`${r.status()} ${r.request().headers()['x-http-method-override'] || r.request().method()} ${rel(r.url()).replace(/\?.*/, '')} ${/json/.test(r.headers()['content-type'] || '') && b.length < 400 ? b : `(${b.length})`}`); } };
    page.on('response', on); return () => { page.off('response', on); return got; };
}
/** The side menu: null when the page has none, else its entries. */
async function sideMenu(page) {
    const n = page.getByRole('navigation', {name: 'Site Navigation'}); if (!(await n.count())) return null;
    return n.first().locator('[role="treeitem"]').evaluateAll((e) => e.map((x) => (x.getAttribute('aria-label') || x.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60)));
}
async function landed(page, name) {
    await idle(page).catch(() => {}); await sleep(700);
    const s = await snap(page, name), body = await page.locator('body').innerText().catch(() => '');
    return {url: rel(page.url()), h1: (await page.locator('h1').allInnerTexts()).map((x) => flat(x, 100)), denied: /does not have access to this operation/i.test(body) && /authorizationDenied/.test(page.url()), list: await table(page).count(), sideMenu: await sideMenu(page), tabs: (await page.getByRole('tab').allInnerTexts()).map((x) => flat(x, 40)), dialog: await dialogText(page), notices: s.notices, main: flat(s.text && s.text.main, 300)};
}
/** "Remove User" on a row: "Cancel" when asked, then "OK"; the page after, and after a reload. */
async function removeUser(page, ctx, email, name, {cancel = false} = {}) {
    const o = {}; await gotoList(page, ctx); o.before = await at(page, email);
    if (!(o.before.menu || []).includes('Remove User')) return {...o, offered: false};
    for (const b of cancel ? ['Cancel', 'OK'] : ['OK']) {
        await press(page, email, 'Remove User'); const d = page.getByRole('dialog').last(); await d.waitFor({timeout: T}); o.question = flat(await d.innerText()); await snap(page, `${name}-question`);
        const stop = answers(page, /remove-user/); await d.getByRole('button', {name: b, exact: true}).click(); await sleep(1500); await idle(page);
        const s = await snap(page, `${name}-${b}`), x = o[b] = {answer: stop(), dialog: await dialogText(page), notices: s.notices};
        if (x.dialog) { x.buttons = (await page.getByRole('dialog').last().getByRole('button').allInnerTexts()).map((t) => flat(t, 30)); await page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(800); x.dialogAfterOK = await dialogText(page); }
        x.row = await at(page, email);
    }
    await gotoList(page, ctx); await snap(page, `${name}-reload`); o.reload = await at(page, email);
    return o;
}
/** "Edit" on a row: what the page opens with, its table, "Add Another Role" and "Cancel". */
async function edit(page, ctx, email, name, {on = false} = {}) {
    const o = {}; await gotoList(page, ctx); o.row = await cells(page, email); const stop = answers(page, /api\/v1\/users\/\d+/);
    o.menu = await press(page, email, 'Edit'); await page.waitForURL(/management\/settings\/user\/\d+/, {timeout: T}); await page.locator('main table').first().waitFor({timeout: T}).catch(() => {}); await idle(page); await sleep(1200);
    const s = await snap(page, `${name}-page`); o.url = rel(page.url()); o.answers = stop(); o.dialog = await dialogText(page); o.notices = s.notices;
    if (o.dialog) { await page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(800); await snap(page, `${name}-after-ok`); }
    o.main = flat(await page.locator('main').innerText(), 1200); o.table = await roleRows(page); o.buttons = (await page.locator('main').getByRole('button').allInnerTexts()).map((x) => flat(x, 50));
    if (!on) return o;
    // on from there, twice: a role the account holds already, then one it does not, sent; then the page's own "Cancel"
    const reopen = async () => { await page.reload(); await idle(page); await sleep(1200); const d = await dialogText(page); if (d) { await page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(500); } return d; };
    for (const role of ['Author', 'Reader']) {
        const x = o[`add${role}`] = {dialogOnReload: await reopen()};
        await page.getByRole('button', {name: 'Add Another Role'}).click(); const r = page.locator('main tbody tr').filter({has: page.locator('select[name="userGroupId"]')}).last(); await r.waitFor({timeout: T});
        x.greyedInList = await r.locator('select[name="userGroupId"] option').evaluateAll((os) => os.filter((e) => e.disabled).map((e) => e.text.trim()));
        await r.locator('select[name="userGroupId"]').selectOption({label: role}); await r.locator('input[name="dateStart"]').fill(new Date().toISOString().slice(0, 10)); const m = r.locator('select[name="masthead"]'); if (await m.count()) await m.selectOption({index: 1}); await snap(page, `${name}-${role}-row`);
        const stop2 = answers(page, /\/api\/v1\/invitations/); await page.locator('main').getByRole('button', {name: 'Save And Continue', exact: true}).click(); await sleep(2500); await idle(page);
        const s2 = await snap(page, `${name}-${role}-continue`); Object.assign(x, {continued: stop2(), dialog: await dialogText(page), notices: s2.notices, main: flat(s2.text.main, 400), step2: await page.locator('input[name="subject"]').count()});
        if (role !== 'Reader' || !x.step2) continue;
        await page.waitForFunction(() => document.querySelector('input[name="subject"]')?.value && window.tinymce?.get()?.some((e) => e.initialized && e.getContent()), null, {timeout: T}); await idle(page);
        const stop3 = answers(page, /\/api\/v1\/invitations/); await page.locator('main').getByRole('button', {name: 'Invite user to the role', exact: true}).click(); await sleep(3000); await idle(page).catch(() => {}); const s4 = await snap(page, `${name}-${role}-sent`); x.sent = {answers: stop3(), dialog: await dialogText(page), notices: s4.notices};
    }
    await gotoList(page, ctx); await snap(page, `${name}-list-after`); o.invitations = flat(await page.getByRole('heading', {name: /^Invitations \(/}).innerText());
    await press(page, email, 'Edit'); await page.waitForURL(/settings\/user\/\d+/, {timeout: T}); await reopen(); await page.locator('main').getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(1500); await idle(page); const s3 = await snap(page, `${name}-cancel`); o.cancel = {url: rel(page.url()), dialog: await dialogText(page), notices: s3.notices};
    return o;
}
const siteGroup = (app) => sql(app, 'select user_group_id from user_groups where role_id=1 and context_id is null').trim();
const makeAdmin = (app, id) => sql(app, `insert into user_user_groups (user_group_id,user_id,date_start,masthead) values (${siteGroup(app)},${id},now() - interval '1 day',0)`);
const endAdmin = (app, id) => { sql(app, `delete from user_user_groups where user_id=${id} and user_group_id=${siteGroup(app)}`); return sql(app, `select count(*) from user_user_groups where user_group_id=${siteGroup(app)} and user_id=${id}`).trim(); };
async function wizardGrid(page, id) {
    await page.goto(`/index.php/index/en/admin/wizard/${id}`); await page.locator('#users-button').first().click(); await page.locator('tr.gridRow:visible').first().waitFor({timeout: T}); await idle(page); await sleep(400);
    return page.locator('[role="tabpanel"]:visible').filter({has: page.locator('.pkp_controllers_grid')}).last();
}
const gridRow = (page, email) => page.locator('tr.gridRow:visible').filter({hasText: email}).first();
const gridText = async (page, email) => ((await gridRow(page, email).count()) ? flat(await gridRow(page, email).innerText(), 200) : null);

function usersXml(people) { // 3.5's element order (NOTES, K1)
    const one = ({given, family, email, username, roles}) => `<user><givenname locale="en">${given}</givenname><familyname locale="en">${family}</familyname><email>${email}</email><username>${username}</username><password is_disabled="false" must_change="false"><value>${username}${username}</value></password><date_registered>2020-01-02 03:04:05</date_registered>${roles.map((r) => `<user_user_group><user_group_ref>${r.ref}</user_group_ref><date_start>${r.start} 00:00:00</date_start>${r.end ? `<date_end>${r.end} 00:00:00</date_end>` : ''}<masthead>true</masthead></user_user_group>`).join('')}</user>\n`;
    return `<?xml version="1.0" encoding="UTF-8"?>\n<PKPUsers xmlns="http://pkp.sfu.ca" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://pkp.sfu.ca pkp-users.xsd">\n<user_groups><user_group><role_id>1048576</role_id><context_id>1</context_id><is_default>true</is_default><show_title>false</show_title><permit_self_registration>false</permit_self_registration><permit_metadata_edit>false</permit_metadata_edit><name locale="en">Reader</name><abbrev locale="en">Read</abbrev><stage_assignments></stage_assignments><masthead>false</masthead></user_group></user_groups>\n<users>\n${people.map(one).join('')}</users>\n</PKPUsers>\n`;
}

const PARTS = {
    async second(app, F, S, t) {
        const u = (k) => `${t}${k}`;
        const c = await app.api.createContext({tag: t, context: {name: `K5 Second ${t}`}, users: [{username: u('m'), givenName: 'Mona', familyName: 'Manager', roles: ['manager']}, {username: u('sa'), givenName: 'Sid', familyName: 'Secondadmin', roles: ['author', 'manager']}, {username: u('p'), givenName: 'Pia', familyName: 'Plain', roles: ['author']}]});
        const id = Object.fromEntries(c.users.map((x) => [x.username.replace(t, ''), x.id])); F.ids = id; F.ctx = c.contextId;
        makeAdmin(app, id.sa);
        try {
            const p = await S.page('admin'); await signIn(p, 'admin');
            await S.step('edit', async () => { F.edit = await edit(p, t, em(u('sa')), 'second-edit', {on: true}); });
            await S.step('editPlain', async () => { F.editPlain = await edit(p, t, em(u('p')), 'second-edit-plain'); });
            await S.step('editOwn', async () => { F.editOwn = await edit(p, t, 'admin@mail.test', 'second-edit-own'); });
            await S.step('remove', async () => { F.dbBefore = dbRoles(app, c.contextId, id.sa); F.remove = await removeUser(p, t, em(u('sa')), 'second-remove', {cancel: true}); F.dbAfter = dbRoles(app, c.contextId, id.sa); });
            await S.step('removePlain', async () => { F.removePlain = await removeUser(p, t, em(u('p')), 'second-remove-plain'); });
            await S.step('bySecond', async () => { const q = await S.page('sa'); await signIn(q, u('sa')); F.bySecond = {adminBefore: dbRoles(app, c.contextId, 1), edit: await edit(q, t, 'admin@mail.test', 'second-bysa-edit'), remove: await removeUser(q, t, 'admin@mail.test', 'second-bysa-remove'), adminAfter: dbRoles(app, c.contextId, 1)}; });
            await S.step('byManager', async () => { const q = await S.page('m'); await signIn(q, u('m'), {contextPath: t}); F.byManager = {edit: await edit(q, t, em(u('sa')), 'second-bym-edit'), remove: await removeUser(q, t, em(u('sa')), 'second-bym-remove')}; });
        } finally { F.left = endAdmin(app, id.sa); }
        // control: the same account, no longer an administrator
        await S.step('noLonger', async () => { const p = await S.page('admin'); F.noLonger = {edit: await edit(p, t, em(u('sa')), 'second-nolonger-edit'), remove: await removeUser(p, t, em(u('sa')), 'second-nolonger-remove'), db: dbRoles(app, c.contextId, id.sa)}; });
    },

    async dated(app, F, S, t) {
        if (app.name === 'ops') { F.skipped = 'no Users XML import on a preprint server'; return; }
        const se = SE[app.name], m = (k) => em(`${t}${k}`), end = '2030-12-31';
        const c = await app.api.createContext({tag: t, context: {name: `K5 Dated ${t}`}, users: [{username: `${t}m`, roles: ['manager']}]});
        const p = await S.page('m'), v = await S.page('visitor'); await signIn(p, `${t}m`, {contextPath: t});
        // tm, ta: ordinary Reader, editor role until 2030 (removed by the manager, by the administrator); tr: the ordinary
        // role is the editorial one; tl: ordinary Reader, editor role begins and ends later; on: the dated role alone
        const people = {tm: [{ref: 'Reader', start: '2020-01-01'}, {ref: se, start: '2020-01-01', end}], ta: [{ref: 'Reader', start: '2020-01-01'}, {ref: se, start: '2020-01-01', end}], tr: [{ref: se, start: '2020-01-01'}, {ref: 'Reader', start: '2020-01-01', end}], tl: [{ref: 'Reader', start: '2020-01-01'}, {ref: se, start: FUTURE, end}], on: [{ref: se, start: '2020-01-01', end}]}, keys = Object.keys(people);
        await S.step('import', async () => {
            const file = outFile('k5-dated-users.xml'); fs.writeFileSync(file, usersXml(keys.map((k) => ({given: `Dated${k}`, family: `Fam${k}`, email: m(k), username: `${t}${k}`, roles: people[k]}))));
            await p.goto(`/index.php/${t}/en/management/importexport/plugin/UserImportExportPlugin`); await p.locator('#importXmlForm').waitFor({timeout: T}); await idle(p);
            await p.locator('#importXmlForm input[type=file]').first().setInputFiles(file); await p.waitForFunction(() => (document.querySelector('#importXmlForm #temporaryFileId') || {}).value, null, {timeout: T});
            const w = p.waitForResponse((r) => /UserImportExportPlugin\/import\?/.test(r.url()), {timeout: 90_000}); await p.locator('#importXmlForm').getByRole('button', {name: 'Import Users'}).click(); const r = await w; await sleep(1200); await idle(p); const s = await snap(p, 'dated-import'); F.import = {status: r.status(), says: flat(s.text.main, 300)};
        });
        const ids = Object.fromEntries(keys.map((k) => [k, sql(app, `select user_id from users where username='${t}${k}'`).trim()]));
        const masthead = async (name) => { await v.goto(`/index.php/${t}/en/about/editorialMasthead`); await idle(v); await snap(v, `dated-masthead-${name}`); const b = await v.locator('body').innerText(); return keys.filter((k) => b.includes(`Dated${k} Fam${k}`)); };
        const roles = async (page, k, name) => { await gotoList(page, t); await press(page, m(k), 'Edit'); await page.waitForURL(/settings\/user\/\d+/, {timeout: T}); await page.locator('main tbody tr').first().waitFor({timeout: T}); await idle(page); await sleep(500); await snap(page, `dated-roles-${name}-${k}`); return roleRows(page); };
        await S.step('before', async () => { F.before = {masthead: await masthead('before'), roles: {}, db: {}}; for (const k of keys) { F.before.roles[k] = await roles(p, k, 'before'); F.before.db[k] = dbRoles(app, c.contextId, ids[k]); } });
        const a = await S.page('admin'); await signIn(a, 'admin', {contextPath: t}); F.removed = {}; F.after = {roles: {}, db: {}};
        for (const [k, page] of [['tm', p], ['tr', p], ['tl', p], ['ta', a], ['on', p]]) await S.step(`remove-${k}`, async () => { F.removed[k] = await removeUser(page, t, m(k), `dated-remove-${k}`); F.after.roles[k] = await roles(page, k, 'after'); F.after.db[k] = dbRoles(app, c.contextId, ids[k]); });
        await S.step('after', async () => { F.after.masthead = await masthead('after'); });
    },

    async username(app, F, S, t) {
        const c = await app.api.createContext({tag: t, context: {name: `K5 Username ${t}`}, users: [{username: `${t}m`, roles: ['manager']}]}), p = await S.page('admin'); await signIn(p, 'admin');
        const f = p.locator('form#userDetailsForm'), box = f.locator('input[name="username"]');
        const open = async () => { const g = await wizardGrid(p, c.contextId); await g.locator('a').filter({hasText: /^\s*Add User\s*$/}).first().click(); await f.waitFor({timeout: T}); await idle(p); await sleep(500); };
        const fill = async (v) => { for (const [n, x] of Object.entries(v)) await f.locator(`input[name="${n}"]`).fill(x); };
        const errors = () => f.evaluate((e) => [...e.querySelectorAll('.error, label.error, .pkp_form_error, .formError')].filter((x) => x.offsetParent !== null && x.innerText.trim()).map((x) => x.innerText.trim()));
        const ok = async (name) => {
            await screen(p); const stop = answers(p, /update-user/); await f.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(400); const early = (await p.locator('.ui-pnotify:visible').allInnerTexts()).map((x) => flat(x, 300)); await sleep(1500); await idle(p);
            const s = await snap(p, name); return {answers: stop(), notices: s.notices, early, errors: (await f.count()) ? await errors() : null, dialog: s.text.dialog && flat(s.text.dialog, 160), step1Open: await f.count(), greyed: (await f.count()) ? await f.getByRole('button', {name: 'OK', exact: true}).isDisabled() : null, step2: await p.locator('form#userRoleForm').count()};
        };
        const w33 = `${t}abcdefghijklmnopqrstuvwxyz`.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 33);
        await S.step('length', async () => {
            await open(); await snap(p, 'username-window'); F.help = flat((await f.innerText()).match(/The username must[^\n]*/)?.[0]); F.maxlength = await box.getAttribute('maxlength');
            await box.click(); await p.keyboard.type(w33); F.typed = {gave: w33.length, kept: (await box.inputValue()).length, notices: (await screen(p)).notices, errors: await errors()}; await snap(p, 'username-typed-33');
            await box.fill(''); await box.click(); await p.keyboard.insertText(w33); F.atOnce = {gave: w33.length, kept: (await box.inputValue()).length, errors: await errors()};
        });
        await S.step('refusals', async () => {
            const base = {'givenName[en]': 'Rex', 'familyName[en]': 'Refused', email: `${t}rf@mail.test`, password: 'abcdef12', password2: 'abcdef12'}; F.refused = {};
            const s = t.replace(/[^a-z0-9]/g, '').slice(-8);
            for (const [k, x] of Object.entries({capital: `Rex${s}`, space: `rex ${s}`, fullStop: `rex.${s}`, twoHyphens: `rex--${s}`, spaceAtEnd: `rexend${s} `})) { if (!(await f.count())) await open(); await fill({...base, username: x}); F.refused[k] = {gave: x, box: await box.inputValue(), ...(await ok(`username-${k}`)), account: sql(app, `select username from users where email='${t}rf@mail.test'`).trim()}; if (F.refused[k].step2) await open(); }
        });
        // a name so long that "Suggest" makes more than 32 characters: the box's own limit does not stop what the button writes
        for (const [k, n] of [['suggest32', 31], ['suggest33', 32], ['suggest40', 39]]) await S.step(k, async () => {
            await open(); const fam = `Wolfeschlegelsteinhausenbergerdorff${'abcdefgh'}`.slice(0, n), o = F[k] = {family: fam}; const mail = `${t}${k}@mail.test`;
            await fill({'givenName[en]': `${t.slice(-1).replace(/[^a-z]/, 'z')}ora`, 'familyName[en]': fam, email: mail, password: 'abcdef12', password2: 'abcdef12'}); const stop = answers(p, /suggest-username/); await f.getByRole('button', {name: 'Suggest', exact: true}).click(); await sleep(1200); await idle(p); o.suggested = await box.inputValue(); o.length = o.suggested.length; o.answer = stop();
            await snap(p, `username-${k}`); o.ok = await ok(`username-${k}-ok`); o.account = sql(app, `select username from users where email='${mail}'`).trim(); if (o.ok.step1Open) o.again = await ok(`username-${k}-ok-again`);
        });
        F.clean = sql(app, `update users set username = 'k5' || user_id where username like '%wolfeschlegel%' and email like '${t}%'`); // the next run's suggestion starts clean
    },

    async norole(app, F, S, t) {
        const u = (k) => `${t}${k}`, B = `${t}b`;
        const cb = await app.api.createContext({tag: B, context: {name: `K5 Elsewhere ${t}`}, users: [{username: u('sa'), givenName: 'Sid', familyName: 'Secondadmin', roles: ['reader']}]});
        const c = await app.api.createContext({tag: t, context: {name: `K5 Norole ${t}`}, users: [{username: u('m'), givenName: 'Mona', familyName: 'Manager', roles: ['manager']}, {username: u('p'), givenName: 'Pia', familyName: 'Plain', roles: ['author']}]});
        const sa = cb.users.find((x) => x.username === u('sa')).id; makeAdmin(app, sa);
        const visit = async (p, who) => {
            const o = F[who] = {roles: dbRoles(app, c.contextId, who === 'never' ? sa : 1)};
            for (const [k, a] of Object.entries({short: `/index.php/${t}/management/access`, shortEn: `/index.php/${t}/en/management/access`, long: `/index.php/${t}/management/settings/access`})) { await p.goto(a); o[k] = await landed(p, `norole-${who}-${k}`); }
            await p.goto(`/index.php/${t}/en/management/access`); await idle(p); if (!(await table(p).count())) return;
            const ok = async () => { const d = await dialogText(p); if (d) { await p.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}).click(); await sleep(500); } return d; };
            await ok(); o.menus = {plain: (await at(p, em(u('p')))).menu, manager: (await at(p, em(u('m')))).menu};
            o.tabs = {}; for (const n of (await p.getByRole('tab').allInnerTexts()).map((x) => x.trim())) { await p.getByRole('tab', {name: n, exact: true}).click(); await idle(p); await sleep(600); const s = await snap(p, `norole-${who}-tab-${n.replace(/\W/g, '')}`); o.tabs[n] = {dialog: await ok(), main: flat(s.text.main, 200)}; }
            await p.goto(`/index.php/${t}/en/management/access`); await idle(p); await ok(); await press(p, em(u('p')), 'Edit'); await p.waitForURL(/settings\/user\/\d+|authorizationDenied/, {timeout: T}).catch(() => {}); o.edit = await landed(p, `norole-${who}-edit`);
        };
        try {
            await S.step('never', async () => { const p = await S.page('sa'); await signIn(p, u('sa')); await visit(p, 'never'); });
        } finally { F.left = endAdmin(app, sa); }
        const p = await S.page('admin'); await signIn(p, 'admin');
        await S.step('withRole', async () => { const o = F.withRole = {roles: dbRoles(app, c.contextId, 1)}; await p.goto(`/index.php/${t}/management/access`); o.short = await landed(p, 'norole-withrole-short'); });
        await S.step('removeOwn', async () => { // the administrator's own way to no role: "Remove" on their own row of the wizard's grid
            await wizardGrid(p, c.contextId); const o = F.removeOwn = {row: await gridText(p, 'admin@mail.test')}; await gridRow(p, 'admin@mail.test').locator('a.show_extras').click(); await sleep(500); await gridRow(p, 'admin@mail.test').locator('xpath=following-sibling::tr[1]').locator('a').filter({hasText: /^\s*Remove\s*$/}).click();
            const d = p.getByRole('dialog').last(); await d.waitFor({timeout: T}); await sleep(500); o.question = flat(await d.innerText()); const stop = answers(p, /remove-user/); await d.getByRole('button', {name: 'OK', exact: true}).click(); await sleep(2000); await idle(p); await snap(p, 'norole-remove-own'); o.answer = stop(); await wizardGrid(p, c.contextId); o.rowAfter = await gridText(p, 'admin@mail.test');
        });
        await S.step('ended', () => visit(p, 'ended'));
    },
};

forEachApp(async (app) => {
    await app.api.bootstrapProbe(app.contextPath);
    for (const part of (process.env.PART || Object.keys(PARTS).join(',')).split(',')) {
        if (!PARTS[part]) throw new Error(`PART= one of ${Object.keys(PARTS).join(', ')}`);
        const t = tag('u53vk5'), F = {part, app: app.name, run: RUN, t, errors: []}, open = {};
        const S = {
            page: async (k = 'main') => { if (!open[k]) { open[k] = await launch(app); open[k].page.setDefaultTimeout(T); } return open[k].page; },
            step: async (name, fn) => { const from = Date.now(); try { await fn(); } catch (e) { F.errors.push({step: name, error: flat(e.stack, 900)}); console.log(`[k5 ${app.name} ${part}] FAILED ${name}: ${flat(e.message, 400)}`); for (const [k, b] of Object.entries(open)) await snap(b.page, `err-${part}-${name}-${k}`).catch(() => {}); } console.log(`[k5 ${app.name} ${part}] ${name} ${Math.round((Date.now() - from) / 1000)} s`); record(`k5-${part}`, F); },
        };
        await S.step('part', () => PARTS[part](app, F, S, t));
        for (const b of Object.values(open)) await b.close().catch(() => {});
    }
});
