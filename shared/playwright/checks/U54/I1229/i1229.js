// U54 claim check I1229 (housekeeping incidentals of 2026-12-29, chunk IK5): register A11, the manager
// role's own window. Whether the row "Journal manager" ("Press manager", "Preprint Server manager") of
// Users & Roles › "Roles" offers "Edit", what "OK" with nothing changed takes, and who can give it back.
// No assertions: the script records, the reader judges. It drives `main` and `stable-3_5_0`.
//
//   for R in r1 r2; do for A in ojs omp ops; do
//     PROBE_RUN=$R PROBE_FEATURE=inc-1229 PROBE_AGENT=ccIK5 bin/app-lock.sh shared $A -- \
//       node bin/probe.js $A shared/playwright/checks/U54/I1229/i1229.js
//   done; done
// and on 3.5 the same with PKP_E2E_LINE=stable-3_5_0 and PROBE_RUN=s1, s2.
// It needs no other script or file. Facts: u54-facts-<run>-<app>.json; snapshots u54-<name>-<run>-<app>.
//
// PART (a comma list, default all):
//   listed  the row as installed, on a scratch journal and on one made on "Create Journal"; then a role made
//           with "Create New Role", and whether the manager role's row gains "Edit" from it
//   reach   managers m and n, [OJS OMP] editor e and b (manager and editor), admin: m's "OK" with nothing
//           changed, what each then opens, whether e, then admin, can tick the box again. Where the row has
//           no "Edit" (main as installed) the role is first moved down the list by storing its row
//           anew in the database (what a save of a role does to its place, A13); `moved` counts the tries
const {forEachApp, launch, signIn, signOut, screen, shot, record, note, idle, tag, sql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r0';
const PARTS = (process.env.PART || 'listed,reach').split(',');
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 400) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');

forEachApp(async (app) => {
    const isOps = app.name === 'ops';
    const MANAGER = {ojs: 'Journal manager', omp: 'Press manager', ops: 'Preprint Server manager'}[app.name];
    const fact = (k, v) => { record('u54-facts', {[k]: v}, {merge: true}); console.log(`[u54 ${app.name} ${RUN}] ${k}: ${JSON.stringify(v).slice(0, 2500)}`); };
    const {page} = await launch(app);
    page.setDefaultTimeout(15_000); page.setDefaultNavigationTimeout(90_000);
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push(`${d.type()}: ${flat(d.message(), 200)}`); await d.accept().catch(() => {}); });
    const snap = async (name) => { const s = await screen(page).catch((e) => ({url: page.url(), error: flat(e.message)})); record(`u54-${name}`, s); await shot(page, `u54-${name}`).catch(() => {}); return s; };
    const cu = (c, p) => app.url(`/index.php/${c}/en${p}`);
    const go = async (u) => { await page.goto('about:blank').catch(() => {}); await page.goto(u).catch(() => null); await idle(page).catch(() => {}); await sleep(400); };
    const as = async (u, c) => { await signOut(page).catch(() => {}); await signIn(page, u, {contextPath: c}); await idle(page).catch(() => {}); };
    const group = (c) => sql(app, `select ug.user_group_id || ' permit=' || ug.permit_settings from user_groups ug join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'nameLocaleKey' where s.setting_value = 'default.groups.name.manager' and ug.context_id = (select ${app.contextTables.id} from ${app.contextTables.table} where path = '${c}')`).trim();
    const readRows = async (c) => {
        await go(cu(c, '/management/settings/access'));
        await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await page.locator('tr.gridRow').first().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(600);
        return page.locator('tr.gridRow').evaluateAll((l) => l.map((e) => `${e.innerText.replace(/\s+/g, ' ').trim()}${e.querySelector('a.show_extras') ? '' : ' [no arrow]'}`));
    };
    const rowOf = (name) => page.locator('tr.gridRow').filter({hasText: new RegExp(name)}).first(); // case-sensitive: "Press editor"'s level reads "Press Manager"
    const controls = async (name) => { const r = rowOf(name); if (!(await r.locator('a.show_extras').count())) return null; await r.locator('a.show_extras').click(); await sleep(400); return (await r.locator('xpath=following-sibling::tr[1]').locator('a').allInnerTexts()).map((x) => flat(x)); };
    const openForm = async (name, shotName) => {
        await rowOf(name).locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
        const form = page.locator('#userGroupForm'); await form.waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(500);
        const box = form.getByRole('checkbox', {name: 'Permit changes to Settings'}); await snap(shotName);
        return {form, box, state: {checked: await box.isChecked().catch(() => null), disabled: await box.isDisabled().catch(() => null)}};
    };
    const ok = async (form, shotName) => {
        const n = dialogs.length; const w = page.waitForResponse((x) => x.url().includes('update-user-group'), {timeout: 15_000}).catch(() => null);
        await form.getByRole('button', {name: 'OK', exact: true}).click(); const r = await w; await idle(page).catch(() => {}); await sleep(1500);
        const s = await snap(shotName); return {status: r && r.status(), posted: r ? /permitSettings/.test(r.request().postData() || '') : null, notices: s.notices, dialogs: dialogs.slice(n), windowOpen: await page.locator('#userGroupForm').count()};
    };
    const opens = async (u, c, k) => {
        await as(u, c); const o = {};
        for (const x of ['access', 'website']) { await go(cu(c, `/management/settings/${x}`)); const t = await page.locator('body').innerText().catch(() => ''); o[x] = /does not have access to this operation|Access denied/i.test(t) ? `DENIED ${rel(page.url())}` : `opens "${flat(await page.locator('h1').first().innerText().catch(() => ''), 60)}"`; if (x === 'access') await snap(`${k}`); }
        return o;
    };
    const part = async (name, fn) => { if (!PARTS.includes(name)) return; const o = {}; try { await fn(o); } catch (e) { o.FAILED = flat(e.stack || e.message, 700); await snap(`err-${name}`); } fact(name, o); };

    await part('listed', async (o) => {
        const S = tag('ik5l'); await app.api.createContext({tag: S, context: {name: `IK5 L ${S}`, acronym: 'KL', country: 'CA'}, users: [{username: `${S}m`, roles: ['manager'], givenName: 'Mo', familyName: 'Manager'}]});
        note(`[${app.name}] ${RUN}: U54 scratch ${S}`);
        await as(`${S}m`, S); o.seeded = await readRows(S); await snap('listed-seeded'); o.seededControls = await controls(MANAGER);
        // a role made on screen: does the manager role's row stop being the first?
        await page.getByRole('link', {name: 'Create New Role', exact: true}).first().click(); const f = page.locator('#userGroupForm'); await f.waitFor({timeout: T}); await idle(page); await sleep(400);
        await f.locator('input[name^="name["]').first().fill('IK5 role'); await f.locator('input[name^="abbrev["]').first().fill('IKR'); o.create = await ok(f, 'listed-created');
        o.afterCreate = await readRows(S); o.afterCreateControls = await controls(MANAGER); await snap('listed-after-create');
        // one made on "Create Journal"
        const c = tag('ik5h'); await as('admin', S); await go(app.url('/index.php/index/en/admin/contexts'));
        await page.getByRole('link', {name: {ojs: 'Create Journal', omp: 'Create Press', ops: 'Create Server'}[app.name], exact: true}).click(); await page.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(page); await sleep(500);
        const h = page.locator('form').filter({has: page.locator('[id^="context-urlPath-control"]')}).first();
        await page.locator('[id^="context-name-control"]').first().fill(`IK5 Hosted ${c}`); await page.locator('[id^="context-acronym-control"]').first().fill('KH'); await h.locator('[id^="context-urlPath-control"]').fill(c); await h.locator('[id^="context-contactName-control"]').fill('Cora Create'); await h.locator('[id^="context-contactEmail-control"]').fill(`${c}@mail.test`); await h.locator('select[id^="context-country-control"]').selectOption('CA');
        await h.locator('input[name="supportedLocales"][value="en"]').check(); await h.locator('input[name="primaryLocale"][value="en"]').check(); const en = h.locator('input[name="enabled"]'); if (await en.count()) await en.check();
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}).catch(() => null); await h.getByRole('button', {name: 'Save', exact: true}).last().click(); const r = await w; o.hostedCreate = r && r.status(); await sleep(2000);
        o.hosted = await readRows(c); o.hostedControls = await controls(MANAGER); await snap('listed-hosted'); if (o.hostedControls) o.hostedBox = (await openForm(MANAGER, 'listed-hosted-form')).state;
    });

    await part('reach', async (o) => {
        const R = tag('ik5r'); const u = (s) => `${R}${s}`;
        await app.api.createContext({tag: R, context: {name: `IK5 R ${R}`, acronym: 'KR', country: 'CA'}, users: [{username: u('m'), roles: ['manager'], givenName: 'Mo', familyName: 'Manager'}, {username: u('n'), roles: ['manager'], givenName: 'Nan', familyName: 'Manager'},
            ...(isOps ? [] : [{username: u('e'), roles: ['editor'], givenName: 'Ed', familyName: 'Editor'}, {username: u('b'), roles: ['manager', 'editor'], givenName: 'Bo', familyName: 'Both'}])]});
        note(`[${app.name}] ${RUN}: U54 scratch ${R}`);
        o.adminRoles = sql(app, `select ug.role_id || ' permit=' || ug.permit_settings from user_user_groups x join user_groups ug using (user_group_id) where x.user_id = (select user_id from users where username='admin') and ug.context_id = (select ${app.contextTables.id} from ${app.contextTables.table} where path = '${R}')`).split('\n');
        const all = async (k) => { const r = {}; for (const s of ['m', 'n', ...(isOps ? [] : ['e', 'b'])]) r[s] = await opens(u(s), R, `${k}-${s}`); r.admin = await opens('admin', R, `${k}-admin`); return r; };
        await as(u('m'), R); o.rows = await readRows(R); let c = await controls(MANAGER); o.asInstalled = c;
        if (!c) { // the row stored anew, by its indexed column: an update that leaves it alone can keep the row's place
            const g = group(R).split(' ')[0], id = sql(app, `select context_id from user_groups where user_group_id = ${g}`).trim();
            for (o.moved = 0; o.moved < 5 && !c;) { sql(app, `update user_groups set context_id = null where user_group_id = ${g}`); sql(app, `update user_groups set context_id = ${id} where user_group_id = ${g}`); o.moved++; o.movedRows = await readRows(R); c = await controls(MANAGER); }
            o.movedControls = c; if (!c) throw new Error('the row kept its place: no "Edit" to press');
        }
        o.flag0 = group(R); let fm = await openForm(MANAGER, 'reach-form-m'); o.boxM = fm.state; o.ok = await ok(fm.form, 'reach-after-ok'); o.flagAfterOk = group(R); o.after = await all('after');
        if (!isOps) { // the Editor gives it back
            await as(u('e'), R); await readRows(R); o.editorControls = await controls(MANAGER);
            if (o.editorControls) { fm = await openForm(MANAGER, 'reach-form-e'); o.boxE = fm.state; if (!fm.state.disabled) { await fm.box.check(); o.okE = await ok(fm.form, 'reach-after-e'); } o.flagAfterE = group(R); o.managerAfterE = await opens(u('m'), R, 'after-e-m'); }
            await as(u('m'), R); await readRows(R); if (await controls(MANAGER)) { fm = await openForm(MANAGER, 'reach-form-m2'); o.boxM2 = fm.state; o.ok2 = await ok(fm.form, 'reach-after-ok2'); o.flagAfterOk2 = group(R); }
        }
        await as('admin', R); await readRows(R); o.adminControls = await controls(MANAGER);
        if (o.adminControls) { fm = await openForm(MANAGER, 'reach-form-admin'); o.boxAdmin = fm.state; if (!fm.state.disabled) { await fm.box.check(); o.okAdmin = await ok(fm.form, 'reach-after-admin'); } }
        o.flagEnd = group(R); o.end = await all('end');
    });
});
