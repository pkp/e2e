// U53 on stable-3_5_0, claim check, chunk K3: merging two accounts from Settings › Users & Roles. Spec: Actors (the two
// refusals, "Merge user"), Fields (the older list the "Merge user" window shares with the Settings wizard, its search form),
// Rules 16–18, Side effects (a merge), Cross-feature (Discussions); register A9, A21, A25, retired A15; open questions td19,
// td21, td24 (the merge half); notes i, j, n, v, w, td10. Every part seeds its own scratch contexts (tag u53vk3…);
// publicknowledge and the roster are not touched. Records, asserts nothing.
//
// PART=… (default all, in this order):
//   fields    the window as the manager and the wizard's "Users" grid as the Site Administrator, on one context: closed form,
//             columns, every field searched on part of a word, each role select end (current, ended, future, no start date),
//             the no-role box alone and with a role; 27 accounts, the list's pages; the ways out of the window
//   created   a journal made on "Create Journal": the administrator's row in the window and in the wizard's grid
//   refuse    td21, A21: a second Site Administrator's row ("Login As", "Merge user", the stuck "Confirm" and its ways out);
//             a manager whose manager role in the other journal ended; controls: a manager of one journal, a user whose
//             role elsewhere ended; the Site Administrator with no role in the journal
//   moves     td19, A25, A15, note w: a merge of an account with two discussions, a reply with a file, an uploaded file, a
//             recorded decision, a review assignment, a task row; before and after; the reply's email; "Edit" adds the account
//   leaves    td10, A9, td24: section (series) and category editors, automatic assignment before and after, the masthead
//             pages signed out, the Dashboard's views; then the chosen account ticked by hand
//   clash     Rule 17's "except a role it already holds": the same role current on one account and ended on the other, both
//             ways, and two masthead choices; an account merged into the manager's own
//
// Run (per app and part; twice, PROBE_RUN=s1 then s2; bin/par.sh takes them side by side):
//   PKP_E2E_LINE=stable-3_5_0 PART=fields PROBE_RUN=s1 PROBE_FEATURE=U53-stable-3_5_0 PROBE_AGENT=ccK3 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U53-stable-3_5_0/K3/k3.js
// The offers of Rule 16a at every level and one plain merge are main's kept script, unchanged, with the same variables but
// PART: shared/playwright/checks/U53/S13/s13.js.
// A role in a second journal and a role kept off the masthead: main's shared/playwright/checks/U53/K2/k2.js, PHASES=merge,msess,mall,
// run from a copy without the seed key `userComments`, which this version lacks.
// Facts: k3-<part>-<run>-<app>.json; snapshots <part>-<label>-<run>-<app>.json. No file is passed between scripts.
const {forEachApp, launch, signIn, screen, shot, record, loc, note, idle, tag, sql} = require('../../../probe');
const {UsersListPage, MergeUserWindow, UserGrid} = require('../../../pages/UsersManagementPages.js');
const {DiscussionList} = require('../../../pages/TasksDiscussionsPages.js');
const {TasksPanel} = require('../../../pages/NotificationsPages.js');

const RUN = process.env.PROBE_RUN || 's0';
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const em = (u) => `${u}@mail.test`;

const W = {
    ojs: {mgr: 'Journal manager', se: 'Section editor', create: 'Create Journal', sec: 'Sections', stage: 'workflow_1', heading: 'Pre-Review Discussions', authorKey: 'workflow_1', ctx: 'journal'},
    omp: {mgr: 'Press manager', se: 'Series editor', create: 'Create Press', sec: 'Series', stage: 'workflow_1', heading: 'Pre-Review Discussions', authorKey: 'workflow_1', ctx: 'press'},
    ops: {mgr: 'Preprint Server manager', se: 'Moderator', create: 'Create Server', sec: 'Sections', stage: 'workflow_5', heading: 'Discussions', authorKey: 'publication_discussions', ctx: 'server'},
};
const sections = (app) => (app.name === 'ojs' ? {sections: [{abbrev: 'ART', title: 'Articles'}]} : app.name === 'ops' ? {sections: [{abbrev: 'PRE', title: 'Preprints', wordCount: 0}]} : {series: [{path: 'ser', title: 'Tide Series'}]});

async function snap(page, name, png = true) {
    const s = await screen(page).catch((e) => ({url: page.url(), text: {}, aria: {}, notices: [], screenError: flat(e.message, 300)}));
    record(name, s);
    if (png) await shot(page, name, {viewport: true}).catch(() => {});
    return s;
}

// ---- the older list ---------------------------------------------------------------------------------------------------
const rowsOf = (scope) => scope.locator('tr.gridRow').evaluateAll((rs) => rs.filter((r) => r.offsetParent !== null).map((r) => {
    const c = [...r.querySelectorAll('td')].map((x) => x.innerText.replace(/\s+/g, ' ').trim().replace(/^Settings\s*/, ''));
    return {given: c[0], family: c[1], username: c[2], roles: c[3], email: c[4], arrow: !!r.querySelector('a.show_extras, a.hide_extras')};
}));
const formOf = (scope) => scope.locator('form.filter').first().evaluate((f) => {
    const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const s = f.querySelector('input[name="search"]'), r = f.querySelector('select[name="userGroup"]'), b = f.querySelector('input[name="includeNoRole"]');
    return {text: txt(f), search: s && {type: s.type, value: s.value, name: s.getAttribute('aria-label') || (s.labels && s.labels[0] && txt(s.labels[0]))},
        role: r && {selected: r.options[r.selectedIndex].text.trim(), options: [...r.options].map((o) => o.text.trim())}, box: b && {checked: b.checked, label: txt(b.closest('label') || f.querySelector(`label[for="${b.id}"]`))}, submit: [...f.querySelectorAll('button')].map(txt)};
});
/** Fill the form, press its "Search", and read the rows by the key of the seeded account. */
async function search(page, grid, {text = '', role = null, box = false}, keys) {
    await grid.openSearchForm();
    await grid.searchInput.fill(text);
    if (role) await grid.roleSelect.selectOption({label: role}); else await grid.roleSelect.selectOption({index: 0});
    await grid.noRoleBox.setChecked(box);
    const w = page.waitForResponse((r) => /fetch-grid/.test(r.url()), {timeout: T});
    await grid.searchButton.click(); await w; await idle(page); await sleep(500);
    const rows = await rowsOf(grid.scope);
    return {n: rows.length, who: rows.map((r) => `${keys[r.username] || r.username}: ${r.roles || '(nothing)'}`), under: flat((await grid.scope.locator('.gridPaging:visible').allInnerTexts())[0], 120), empty: flat((await grid.scope.locator('tbody.empty:visible').allInnerTexts())[0], 80), formStillOpen: await grid.searchInput.isVisible()};
}
async function readHead(grid) {
    const o = {columns: await grid.columns(), title: (await grid.scope.locator('h4').allInnerTexts()).map((x) => flat(x, 80)), links: (await grid.scope.locator('.header a:visible').allInnerTexts()).map((x) => flat(x, 40)), formShownAtFirst: await grid.searchInput.isVisible()};
    await grid.openSearchForm(); o.form = await formOf(grid.scope);
    return o;
}
async function closeMenu(page) {
    const items = page.getByRole('menuitem');
    for (let i = 0; i < 4 && (await items.count()); i++) { await page.keyboard.press('Escape'); await sleep(300); if (await items.count()) { await page.locator('main h1').first().click(); await sleep(300); } }
}
/** The list page, its row menus and the "Merge user" window. */
function users(page, ctx) {
    const list = new UsersListPage(page, `${ctx}/en`), win = new MergeUserWindow(page);
    return {
        list, win,
        go: async () => { await page.goto(`/index.php/${ctx}/en/management/settings/access`); await page.getByRole('table', {name: /^Current Users \(/}).locator('tbody tr').first().waitFor({timeout: T}); await idle(page); },
        menu: async (email) => { const r = list.row(email); if (!(await r.count())) return null; await list.openMenu(r); const l = (await page.getByRole('menuitem').allInnerTexts()).map((x) => flat(x, 60)); await closeMenu(page); return l; },
        row: async (email) => { const r = list.row(email); return (await r.count()) ? (await r.first().getByRole('cell').allInnerTexts()).map((x) => flat(x, 200)) : null; },
        open: async (email) => { await list.chooseAction(list.row(email), 'Merge user'); await win.expectOpen(); await idle(page); await sleep(300); return win; },
    };
}
/** "Merge user" on `from`, "Merge into this User" on `to`, "OK"; what the screen shows after. */
async function merge(page, U, from, to, name) {
    await U.go();
    const o = {};
    await U.open(from);
    await U.win.mergeInto(to);
    o.confirm = flat(await U.win.confirmDialog.innerText(), 600);
    await snap(page, `${name}-confirm`);
    const r = await U.win.confirm();
    o.status = r.status(); o.ok = (await r.json().catch(() => ({}))).status;
    await sleep(1500); await idle(page);
    const s = await snap(page, `${name}-after-ok`);
    o.windowOpen = await U.win.dialog.count(); o.confirmOpen = await U.win.confirmDialog.count(); o.notices = s.notices;
    o.same = {from: await U.row(from), to: await U.row(to)};
    await U.go();
    await snap(page, `${name}-reload`);
    o.reload = {from: await U.row(from), to: await U.row(to)};
    return o;
}
const roleRows = (page) => page.locator('main tbody tr').evaluateAll((rs) => rs.map((r) => { const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const c = [...r.cells], s = r.querySelector('select[name="masthead"], select'); return [f(c[0]?.innerText), f(c[1]?.innerText), f(c[2]?.innerText), s ? s.options[s.selectedIndex]?.text : f(c[3]?.innerText), f(c[c.length - 1]?.innerText)].join(' | '); }));
async function rolesPage(page, U, email, name) {
    await U.go(); await U.list.chooseAction(U.list.row(email), 'Edit');
    await page.waitForURL(/management\/settings\/user\/\d+/, {timeout: T}); await page.locator('main tbody tr').first().waitFor({timeout: T}); await idle(page); await sleep(400);
    await snap(page, name, false);
    return roleRows(page);
}
async function wizardUsers(page, id) {
    await page.goto(`/index.php/index/en/admin/wizard/${id}`); await page.locator('#users-button').first().click(); await page.locator('tr.gridRow:visible').first().waitFor({timeout: T}); await idle(page);
    return new UserGrid(page, page.locator('[role="tabpanel"]').filter({has: page.locator('form.filter')}).filter({visible: true}).last());
}
async function tryLogin(app, S, ctx, username, name) {
    const b = await launch(app); const p = b.page; S.extra.push(b);
    await p.goto(`/index.php/${ctx}/en/login`); await p.locator('input#username').fill(username);
    await p.locator('input#password').evaluate((el) => el.removeAttribute('maxlength')); await p.locator('input#password').fill(`${username}${username}`);
    await p.locator('form#login button[type="submit"]').click(); await p.waitForLoadState('load'); await idle(p);
    await snap(p, name, false);
    return {url: rel(p.url()), says: (await p.locator('.pkp_form_error, .cmp_notification, [role="alert"]').allInnerTexts()).map((x) => flat(x, 200))};
}
const landed = async (page, name) => { await idle(page).catch(() => {}); const s = await snap(page, name); return {url: rel(page.url()), h1: (await page.locator('h1').allInnerTexts()).map((x) => flat(x, 100)), main: flat(s.text && s.text.main, 1200), dialog: flat(s.text && s.text.dialog, 400), notices: s.notices}; };

// ---- the workflow -------------------------------------------------------------------------------------------------------
async function openWorkflow(page, ctx, id, {author = false, key = null} = {}) {
    await page.goto(`/index.php/${ctx}/en/dashboard/${author ? 'mySubmissions?currentViewId=active' : 'editorial?currentViewId=active'}&workflowSubmissionId=${id}${key ? `&workflowMenuKey=${key}` : ''}`);
    await page.getByRole('dialog').first().waitFor({timeout: T}); await idle(page); await sleep(1000);
}
async function activity(page, name) {
    await page.getByRole('button', {name: 'Activity Log', exact: true}).first().click();
    const d = page.getByRole('dialog').last(); await d.locator('tr.gridRow').first().waitFor({timeout: T}); await idle(page); await sleep(500);
    const lines = await d.locator('tr.gridRow').evaluateAll((rs) => rs.map((r) => [...r.querySelectorAll('td')].map((c) => c.innerText.replace(/\s+/g, ' ').trim()).join(' | ').slice(0, 260)));
    await snap(page, name); await d.getByRole('button', {name: 'Close'}).first().click(); await sleep(700);
    return lines;
}
async function participants(page) { return flat(await page.locator('[data-cy="participant-manager"]').last().innerText().catch(() => null), 500); }
async function discussions(list) { return list.rows().evaluateAll((rs) => rs.map((r) => [...r.querySelectorAll('td')].map((c) => c.innerText.replace(/\s+/g, ' ').trim().replace(/^Settings\s*/, '')).join(' | '))); }
async function discussion(page, list, subject, name) {
    const w = await list.openDiscussion(subject); await snap(page, name);
    const o = {participants: (await w.participants().allInnerTexts()).map((x) => flat(x, 120)), messages: await w.messages().evaluateAll((rs) => rs.map((r) => [...r.querySelectorAll('td')].map((c) => c.innerText.replace(/\s+/g, ' ').trim()).join(' | '))), controls: await w.controls()};
    await w.close();
    return o;
}
async function tasks(page, name) { const t = new TasksPanel(page); const o = {count: await t.count().catch(() => null)}; await t.open(); await t.expectSettled(); await snap(page, name, false); o.rows = await t.rowTexts(); await t.close().catch(() => {}); return o; }

const PARTS = {
    async fields(app, F, S, t) {
        const w = W[app.name], isOps = app.name === 'ops', u = (k) => `${t}${k}`, keys = {admin: 'admin'};
        const cast = {m: ['Mona', 'Manager', ['manager']], q1: ['Quintus', 'Ashford', ['author']], q2: ['Berta', 'Quillon', ['sectionEditor']], en: ['Edna', 'Ended', []], fu: ['Fay', 'Future', ['author']], nu: ['Nils', 'Undated', ['author']], ot: ['Otto', 'Elsewhere', ['reader']]};
        for (const k of Object.keys(cast)) keys[u(k)] = k;
        await app.api.createContext({tag: `${t}o`, context: {name: `Other ${t}`}, users: [{username: u('ot'), givenName: 'Otto', familyName: 'Elsewhere', roles: ['reader']}]});
        const more = [...Array(22)].map((_, i) => ({username: u(`x${i}`), givenName: `Extra${i}`, familyName: 'Filler', roles: ['reader']}));
        const c = await app.api.createContext({tag: t, context: {name: `Fields ${t}`}, users: [...Object.entries(cast).filter(([k]) => k !== 'ot').map(([k, [givenName, familyName, roles]]) => ({username: u(k), givenName, familyName, roles, ...(k === 'en' ? {pastRoles: [{role: 'reader'}]} : {}), ...(k === 'q1' ? {affiliation: 'Harbour Institute'} : {})})), ...more]});
        const id = Object.fromEntries(c.users.map((x) => [x.username.replace(t, ''), x.id]));
        // two states no screen of a fresh seed makes at once: a role to come, a role with no start date (an upgraded site's)
        sql(app, `UPDATE user_user_groups SET date_start = '2027-06-01' WHERE user_id = ${id.fu}`); sql(app, `UPDATE user_user_groups SET date_start = NULL WHERE user_id = ${id.nu}`);
        F.adminStart = sql(app, `select coalesce(uug.date_start::text,'NULL') from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id where uug.user_id=1 and ug.context_id=${c.contextId}`);
        const sweep = async (page, grid, G, name) => {
            G.head = await readHead(grid); await snap(page, `fields-${name}`);
            G.rows = (await rowsOf(grid.scope)).map((r) => `${keys[r.username] || r.username}: ${r.roles || '(nothing)'}${r.arrow ? ' >' : ''}`); G.under = await grid.pagingLine().catch(() => null);
            const q = {given: {text: 'uintu'}, family: {text: 'shfor'}, username: {text: `${t}q2`}, email: {text: `${u('q1')}@mail`}, affiliation: {text: 'arbour'}, two: {text: 'berta quill'}, upper: {text: 'BERTA'}, none: {text: 'zzzznobody'},
                author: {role: 'Author'}, reader: {role: 'Reader', text: 'Edna'}, se: {role: w.se}, roleAndText: {role: 'Author', text: 'Nils'}, elsewhere: {text: 'Elsewhere'}, elsewhereBox: {text: 'Elsewhere', box: true}, boxAndRole: {text: 'Elsewhere', box: true, role: 'Reader'}, endedNoBox: {text: 'Edna'}};
            G.search = {};
            for (const [k, v] of Object.entries(q)) { G.search[k] = await search(page, grid, v, keys); if (/reader|none|elsewhereBox/.test(k)) await snap(page, `fields-${name}-${k}`, k === 'reader'); }
            await grid.openSearchForm(); G.formKept = (({search: a, role: b, box: c}) => ({text: a.value, role: b.selected, box: c.checked}))(await formOf(grid.scope)); // reopened after a search for "Edna"
            G.after = await search(page, grid, {}, keys);
            G.formAfter = await (async () => { await grid.openSearchForm(); return formOf(grid.scope); })();
            G.pages = (await grid.scope.locator('.gridPaging a').allInnerTexts()).map((x) => flat(x, 20));
            if (G.pages.includes('2')) { const w2 = page.waitForResponse((r) => /fetch-grid/.test(r.url()), {timeout: T}); await grid.scope.locator('.gridPaging a').filter({hasText: /^\s*2\s*$/}).first().click(); await w2; await idle(page); await sleep(400); G.page2 = {rows: (await rowsOf(grid.scope)).length, under: await grid.pagingLine().catch(() => null)}; await snap(page, `fields-${name}-page2`, false); }
        };
        await S.step('window', async () => {
            const page = await S.page('m'); await signIn(page, u('m'), {contextPath: t}); const U = users(page, t); await U.go(); await U.open(em(u('q1')));
            await sweep(page, U.win.grid, F.window = {}, 'window');
            await loc(page, 'Merge window: "Search" link', U.win.grid.searchLink()); await loc(page, 'Merge window: role select', U.win.grid.roleSelect); await loc(page, 'Merge window: no-role box', U.win.grid.noRoleBox);
        });
        await S.step('waysOut', async () => {
            const page = await S.page('m'), U = users(page, t); F.out = {};
            for (const way of ['Close', 'Escape', 'EscapeTyped']) {
                await U.go(); await U.open(em(u('q1')));
                if (way === 'EscapeTyped') { await U.win.grid.openSearchForm(); await U.win.grid.searchInput.click(); await page.keyboard.type('Berta'); }
                if (way === 'Close') await U.win.dialog.getByRole('button', {name: 'Close'}).first().click(); else await page.keyboard.press('Escape');
                await sleep(1200); F.out[way] = {windowOpen: await U.win.dialog.count(), row: !!(await U.row(em(u('q1'))))};
            }
        });
        await S.step('wizard', async () => {
            const page = await S.page('a'); await signIn(page, 'admin'); const g = await wizardUsers(page, c.contextId); await sweep(page, g, F.wizard = {}, 'wizard');
        });
    },

    async created(app, F, S, t) {
        const p = await S.page(); await signIn(p, 'admin'); await p.goto('/index.php/index/en/admin/contexts'); await idle(p); await p.getByRole('link', {name: W[app.name].create, exact: true}).click(); await p.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(p); await sleep(500);
        const f = p.locator('form').filter({has: p.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K3 made ${t}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(t); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${t}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
        const w8 = p.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); F.status = (await w8).status(); const made = {id: sql(app, `select ${app.contextTables.id} from ${app.contextTables.table} where path = '${t}'`)}; F.id = made.id; await sleep(2000); await idle(p);
        F.adminStart = sql(app, `select ug.role_id, coalesce(uug.date_start::text,'NULL') from user_user_groups uug join user_groups ug on ug.user_group_id=uug.user_group_id where uug.user_id=1 and ug.context_id=${made.id}`);
        // the window needs a second account: one made on the wizard's "Add User"
        const g = await wizardUsers(p, made.id); F.wizard = (await rowsOf(g.scope)).map((r) => `${r.username}: ${r.roles}`); await snap(p, 'created-wizard');
        const nu = `${t}n`; await g.addUserLink().click(); const uf = p.locator('form#userDetailsForm'); await uf.waitFor({timeout: T}); await idle(p); await sleep(400);
        for (const [n, v] of [['givenName[en]', 'Nina'], ['familyName[en]', 'Newcomer'], ['email', em(nu)], ['username', nu], ['password', `${nu}pw`], ['password2', `${nu}pw`]]) await uf.locator(`input[name="${n}"]`).fill(v);
        await uf.getByRole('button', {name: /^(OK|Save|Next)$/}).first().click(); const rf = p.locator('form#userRoleForm'); await rf.waitFor({timeout: T}); await idle(p); await sleep(400); await rf.getByRole('checkbox', {name: 'Reader', exact: true}).first().check(); await rf.getByRole('button', {name: /^(OK|Save)$/}).first().click(); await sleep(1500); await idle(p);
        const U = users(p, t); await U.go(); F.adminMenu = await U.menu('admin@mail.test'); await U.open(em(nu)); F.window = (await rowsOf(U.win.dialog)).map((r) => `${r.username}: ${r.roles}${r.arrow ? ' >' : ''}`); await snap(p, 'created-window');
    },

    async refuse(app, F, S, t) {
        const u = (k) => `${t}${k}`, A = `${t}a`, B = `${t}b`;
        const ca = await app.api.createContext({tag: A, context: {name: `Second ${t}`}, users: [
            {username: u('p'), givenName: 'Paula', familyName: 'Pastmanager', roles: ['manager']}, {username: u('x'), givenName: 'Xena', familyName: 'Bothauthor', roles: ['author']},
            {username: u('ye'), givenName: 'Yuri', familyName: 'Endedelsewhere', roles: ['author']}, {username: u('ma'), givenName: 'Max', familyName: 'Othermanager', roles: ['manager']}]});
        const cb = await app.api.createContext({tag: B, context: {name: `First ${t}`}, users: [
            {username: u('p'), roles: ['manager']}, {username: u('x'), roles: ['author']}, {username: u('ye'), roles: ['author']}, {username: u('m'), givenName: 'Mona', familyName: 'Onemanager', roles: ['manager']},
            {username: u('n'), givenName: 'Nell', familyName: 'Chosen', roles: ['author']}, {username: u('sa'), givenName: 'Sid', familyName: 'Secondadmin', roles: ['author']}]});
        const id = Object.fromEntries([...ca.users, ...cb.users].map((x) => [x.username.replace(t, ''), x.id])), who = ['admin', 'p', 'm', 'x', 'ye', 'n', 'sa'], mailOf = (k) => (k === 'admin' ? 'admin@mail.test' : em(u(k))), keys = Object.fromEntries(who.map((k) => [k === 'admin' ? 'admin' : u(k), k]));
        await S.step('endThere', async () => { // Max, manager of A, removes Paula and Yuri there
            const page = await S.page('ma'); await signIn(page, u('ma'), {contextPath: A}); const U = users(page, A); await U.go();
            for (const k of ['p', 'ye']) { await U.list.chooseAction(U.list.row(mailOf(k)), 'Remove User'); const d = page.getByRole('dialog').last(); const r = page.waitForResponse((x) => /remove-user/.test(x.url()), {timeout: T}); await d.getByRole('button', {name: 'OK', exact: true}).click(); await r; await idle(page); await sleep(900); }
            F.endedInA = {p: await U.row(mailOf('p')), ye: await U.row(mailOf('ye'))};
        });
        const menus = async (page, U) => { const o = {}; for (const k of who) o[k] = await U.menu(mailOf(k)); return o; };
        const offers = async (U) => (await rowsOf(U.win.dialog)).map((r) => `${keys[r.username] || r.username}${r.arrow ? ' >' : ''}`);
        const stuck = async (page, U, from, to, name) => { // the merge the app refuses
            const o = {}; await U.go(); await U.open(from); o.offers = await offers(U); await U.win.mergeInto(to);
            const r = await U.win.confirm(); o.status = r.status(); o.body = flat(await r.text(), 200); await sleep(5000);
            const s = await snap(page, `${name}-after-ok`); o.confirmOpen = await U.win.confirmDialog.count(); o.windowOpen = await U.win.dialog.count(); o.notices = s.notices;
            o.buttons = await U.win.confirmDialog.getByRole('button').evaluateAll((bs) => bs.map((b) => `${b.innerText.trim() || b.getAttribute('aria-label')}${b.disabled ? ' (greyed)' : ''}`));
            o.spinner = await U.win.confirmDialog.locator('.pkpSpinner, [class*="pinner"]').evaluateAll((es) => es.filter((e) => e.offsetParent !== null).length);
            await U.win.confirmDialog.getByRole('button', {name: 'Cancel', exact: true}).click({timeout: 2500}).then(() => { o.cancelPress = 'pressed'; }, () => { o.cancelPress = 'cannot be pressed'; });
            await page.keyboard.press('Escape'); await sleep(1200); o.afterEscape = {confirmOpen: await U.win.confirmDialog.count(), windowOpen: await U.win.dialog.count()}; await snap(page, `${name}-after-escape`);
            await U.go(); o.fromAfterReload = await U.row(from); o.toAfterReload = await U.row(to); await snap(page, `${name}-reload`, false);
            return o;
        };
        const loginAs = async (page, U, ctx, email, name) => { await U.go(); await U.list.chooseAction(U.list.row(email), 'Login As'); const d = page.getByRole('dialog').last(); await d.waitFor({timeout: T}); const o = {asks: flat(await d.innerText(), 300)}; await d.getByRole('button', {name: 'OK', exact: true}).click(); await page.waitForURL(/signInAsUser/, {timeout: T}).catch(() => {}); Object.assign(o, await landed(page, name)); o.links = (await page.locator('main a, .page_error a, .pkp_structure_main a').allInnerTexts()).map((x) => flat(x, 60)); return o; };
        await S.step('pastManager', async () => {
            const page = await S.page('p'); await signIn(page, u('p'), {contextPath: B}); const U = users(page, B); await U.go(); await snap(page, 'refuse-past-list'); const o = F.past = {menus: await menus(page, U)};
            o.merge = await stuck(page, U, mailOf('x'), mailOf('n'), 'refuse-past-merge'); o.loginAs = await loginAs(page, U, B, mailOf('x'), 'refuse-past-loginas');
        });
        await S.step('controls', async () => { const page = await S.page('m'); await signIn(page, u('m'), {contextPath: B}); const U = users(page, B); await U.go(); F.one = {menus: await menus(page, U)}; await U.open(mailOf('n')); F.one.offers = await offers(U); await snap(page, 'refuse-one-window'); });
        const g = sql(app, 'select user_group_id from user_groups where context_id is null and role_id = 1 order by user_group_id limit 1');
        sql(app, `INSERT INTO user_user_groups (user_group_id, user_id, date_start, masthead) VALUES (${g}, ${id.sa}, now() - interval '1 day', 0)`);
        try {
            await S.step('secondAdmin', async () => {
                const page = await S.page('a'); await signIn(page, 'admin', {contextPath: B}); const U = users(page, B); await U.go(); await snap(page, 'refuse-admin-list'); const o = F.admin = {menus: await menus(page, U)};
                o.merge = await stuck(page, U, mailOf('sa'), mailOf('n'), 'refuse-admin-merge'); o.loginAs = await loginAs(page, U, B, mailOf('sa'), 'refuse-admin-loginas');
            });
        } finally { sql(app, `DELETE FROM user_user_groups WHERE user_id = ${id.sa} AND user_group_id = ${g}`); F.secondAdminLeft = sql(app, `select count(*) from user_user_groups where user_group_id = ${g} and user_id <> 1`); }
        await S.step('adminNoRole', async () => { // the Site Administrator with no role in the journal
            sql(app, `DELETE FROM user_user_groups WHERE user_id = 1 AND user_group_id IN (select user_group_id from user_groups where context_id = ${cb.contextId})`);
            const page = await S.page('a2'); await signIn(page, 'admin'); await page.goto(`/index.php/${B}/en/management/settings/access`); const o = F.noRole = {lands: await landed(page, 'refuse-norole-land')};
            const ok = page.getByRole('dialog').last().getByRole('button', {name: 'OK', exact: true}); if (await ok.count()) { await ok.click(); await sleep(800); }
            const U = users(page, B); if (await page.getByRole('table', {name: /^Current Users \(/}).count()) { o.menus = {n: await U.menu(mailOf('n')), m: await U.menu(mailOf('m')), sa: await U.menu(mailOf('sa'))}; await U.open(mailOf('x')); o.offers = await offers(U); await snap(page, 'refuse-norole-window'); }
        });
    },

    async moves(app, F, S, t) {
        const w = W[app.name], isOps = app.name === 'ops', u = (k) => `${t}${k}`, pdf = {name: 'reply-note.pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF\n')};
        const c = await app.api.createContext({tag: t, context: {name: `Moves ${t}`}, ...sections(app), users: [
            {username: u('m'), givenName: 'Mona', familyName: 'Manager', roles: ['manager']}, {username: u('ed'), givenName: 'Edda', familyName: 'Editorly', roles: ['sectionEditor']},
            {username: u('o'), givenName: 'Olaf', familyName: 'Merged', roles: ['author', 'sectionEditor', ...(isOps ? [] : ['externalReviewer'])]}, {username: u('n'), givenName: 'Nell', familyName: 'Chosen', roles: ['author']}, {username: u('c'), givenName: 'Cleo', familyName: 'Submitter', roles: ['author']}]});
        const id = Object.fromEntries(c.users.map((x) => [x.username.replace(t, ''), x.id]));
        const s1 = (await app.api.createSubmission({tag: `${t}s1`, context: t, submitter: u('o'), title: `Tidal one ${t}`, participants: [{username: u('ed'), role: 'sectionEditor'}], ...(isOps ? {} : {files: [{file: 'article.pdf'}]}),
            tasks: [{title: 'Opened by Olaf', creator: u('o'), participants: [u('o'), u('ed')], message: 'Olaf asks.'}, {title: 'Opened by Edda', creator: u('ed'), participants: [u('ed'), u('o')], message: 'Edda asks.'}]})).submissionId;
        const s2 = (await app.api.createSubmission({tag: `${t}s2`, context: t, submitter: u('c'), title: `Tidal two ${t}`, participants: [{username: u('o'), role: 'sectionEditor'}], ...(isOps ? {} : {files: [{file: 'article.pdf', uploader: u('o')}]})})).submissionId;
        const s3 = isOps ? null : (await app.api.createSubmission({tag: `${t}s3`, context: t, submitter: u('c'), title: `Tidal three ${t}`, decisions: ['sendExternalReview'], reviewRounds: [{reviewers: [{username: u('o'), status: 'completed'}]}]})).submissionId;
        F.ids = {id, s1, s2, s3};
        const list = (p) => new DiscussionList(p, `${t}/en`, {heading: w.heading});
        const db = () => ({files: sql(app, `select submission_id, uploader_user_id from submission_files where submission_id in (${[s1, s2, s3].filter(Boolean)}) order by submission_file_id`).split('\n'), decisions: sql(app, `select submission_id, decision, editor_id from edit_decisions where submission_id in (${[s1, s2, s3].filter(Boolean)}) order by edit_decision_id`).split('\n'), notes: sql(app, `select n.note_id, n.user_id from notes n join queries q on q.query_id = n.assoc_id where q.assoc_id = ${s1} order by 1`).split('\n'), qp: sql(app, `select qp.query_id, qp.user_id from query_participants qp join queries q on q.query_id=qp.query_id where q.assoc_id = ${s1} order by 1,2`).split('\n'), notifications: sql(app, `select user_id, count(*) from notifications where user_id in (${id.o},${id.n}) group by 1 order by 1`).split('\n')});
        await S.step('olaf', async () => { // his reply with a file, his decision, his task rows
            const p = await S.page('o'); await signIn(p, u('o'), {contextPath: t}); const L = list(p);
            await L.gotoAuthor(s1, w.authorKey); const d = await L.openDiscussion('Opened by Edda'); const r = await d.addMessage(); await r.message.type('Olaf replies.'); await r.files.upload(pdf, pdf.name); await r.okExpectSaved();
            await p.goto(`/index.php/${t}/en/dashboard/mySubmissions`); await idle(p); F.tasksOlaf = await tasks(p, 'moves-tasks-olaf');
            await openWorkflow(p, t, s2, {key: w.stage}); await p.getByRole('dialog').first().getByRole('button', {name: 'Decline Submission', exact: true}).click(); await p.waitForURL(/\/decision\/record\//, {timeout: T}); await idle(p); await sleep(800);
            for (let i = 0; i < 5; i++) { const skip = p.getByRole('button', {name: 'Skip this email', exact: true}), rec = p.getByRole('button', {name: 'Record Decision', exact: true}); if (await skip.count()) { await skip.first().click(); await sleep(700); } if (await rec.count()) { await rec.first().click(); break; } const cont = p.getByRole('button', {name: 'Continue', exact: true}); if (await cont.count()) { await cont.first().click(); await sleep(700); } }
            await sleep(2500); await idle(p); F.decision = await landed(p, 'moves-olaf-decision');
            await p.goto(`/index.php/${t}/en/user/profile`); await idle(p); // his session stays open here
        });
        const m = await S.page('m'), U = users(m, t);
        const read = async (when) => {
            const o = {}; await openWorkflow(m, t, s1, {key: w.stage}); o.s1 = {participants: await participants(m), log: await activity(m, `moves-${when}-s1-log`)};
            const L = list(m); await L.gotoEditorial(s1, w.stage); await snap(m, `moves-${when}-list`); o.discussions = await discussions(L); o.olafs = await discussion(m, L, 'Opened by Olaf', `moves-${when}-olafs`); o.eddas = await discussion(m, L, 'Opened by Edda', `moves-${when}-eddas`);
            await openWorkflow(m, t, s2, {key: w.stage}); o.s2 = {participants: await participants(m), log: await activity(m, `moves-${when}-s2-log`)};
            if (s3) { await openWorkflow(m, t, s3, {key: null}); await snap(m, `moves-${when}-s3`); o.s3 = {reviewers: flat(await m.locator('[data-cy="reviewer-manager"]').last().innerText().catch(() => null), 300), log: await activity(m, `moves-${when}-s3-log`)}; }
            o.db = db(); return o;
        };
        await S.step('before', async () => { await signIn(m, u('m'), {contextPath: t}); F.before = await read('before'); F.tasksNellBefore = await (async () => { const n = await S.page('n'); await signIn(n, u('n'), {contextPath: t}); await n.goto(`/index.php/${t}/en/dashboard/mySubmissions`); await idle(n); return tasks(n, 'moves-tasks-nell-before'); })(); });
        const since = new Date(Date.now() - 1000);
        await S.step('merge', async () => { F.merge = await merge(m, U, em(u('o')), em(u('n')), 'moves-merge'); F.mergeMails = {o: await app.mail.count({to: em(u('o')), since}), n: await app.mail.count({to: em(u('n')), since})}; });
        await S.step('session', async () => { const p = await S.page('o'); await p.reload().catch(() => {}); await sleep(1500); F.olafSession = await landed(p, 'moves-olaf-session'); F.olafLogin = await tryLogin(app, S, t, u('o'), 'moves-olaf-login'); });
        await S.step('after', async () => { F.after = await read('after'); });
        await S.step('nell', async () => { const n = await S.page('n'); F.nell = {}; await n.goto(`/index.php/${t}/en/dashboard/mySubmissions`); await idle(n); await snap(n, 'moves-nell-dashboard'); F.nell.tasks = await tasks(n, 'moves-tasks-nell-after'); const L = list(n); await L.gotoAuthor(s1, w.authorKey); await snap(n, 'moves-nell-discussions'); F.nell.discussions = await discussions(L); F.nell.noItems = await L.noItems().count();
            // the task row that came with the merge, pressed
            await n.goto(`/index.php/${t}/en/dashboard/mySubmissions`); await idle(n); const T1 = new TasksPanel(n); await T1.open(); await T1.expectSettled(); if (await T1.rows().count()) { await T1.link(T1.rows().first()).click(); await sleep(3000); F.nell.taskPressed = await landed(n, 'moves-nell-task-pressed'); F.nell.taskPressed.discussions = await discussions(L).catch(() => null); }
        });
        await S.step('reply', async () => { // Edda replies where Olaf took part; is the chosen account told?
            const p = await S.page('ed'); await signIn(p, u('ed'), {contextPath: t}); const L = list(p); await L.gotoEditorial(s1, w.stage); const at = new Date(Date.now() - 1000); const d = await L.openDiscussion('Opened by Olaf'); F.eddaSees = {participants: (await d.participants().allInnerTexts()).map((x) => flat(x))}; const r = await d.addMessage(); await r.message.type('Edda replies.'); await r.okExpectSaved(); await sleep(6000); F.replyMails = {n: await app.mail.count({to: em(u('n')), since: at}), o: await app.mail.count({to: em(u('o')), since: at})};
        });
        await S.step('add', async () => { // the manager ticks the chosen account; the control for the email
            const L = list(m); await L.gotoEditorial(s1, w.stage); const f = await L.openEdit('Opened by Olaf'); await snap(m, 'moves-edit-window'); F.editBoxes = (await f.participantLabels().evaluateAll((ls) => ls.map((l) => `${l.textContent.replace(/\s+/g, ' ').trim()}${l.querySelector('input').checked ? ' [x]' : ''}`)));
            await f.tick('Nell Chosen'); await f.okExpectSaved(); F.afterEdit = await discussion(m, L, 'Opened by Olaf', 'moves-after-edit');
            const p = await S.page('ed'), at = new Date(Date.now() - 1000), E = list(p); await E.gotoEditorial(s1, w.stage); const d = await E.openDiscussion('Opened by Olaf'); const r = await d.addMessage(); await r.message.type('Edda again.'); await r.okExpectSaved(); await sleep(4000); F.controlMails = {n: await app.mail.count({to: em(u('n')), since: at})};
            const n = await S.page('n'), N = list(n); await N.gotoAuthor(s1, w.authorKey); F.nellAfterEdit = await discussions(N); await snap(n, 'moves-nell-after-edit');
        });
    },

    async leaves(app, F, S, t) {
        const w = W[app.name], isOps = app.name === 'ops', isOmp = app.name === 'omp', u = (k) => `${t}${k}`, sec = isOmp ? 'ser' : app.name === 'ojs' ? 'ART' : 'PRE';
        await app.api.createContext({tag: t, context: {name: `Leaves ${t}`}, ...sections(app), ...(isOps ? {} : {categories: [{path: 'cat', title: 'Coasts'}]}), users: [
            {username: u('m'), givenName: 'Mona', familyName: 'Manager', roles: ['manager']},
            {username: u('o'), givenName: 'Olaf', familyName: 'Merged', roles: ['author', 'sectionEditor'], [isOmp ? 'series' : 'sections']: [sec], ...(isOps ? {} : {categories: ['cat']}), pastRoles: [{role: 'editorialBoardMember', dateStart: '2020-01-01', dateEnd: '2021-06-30'}]},
            {username: u('n'), givenName: 'Nell', familyName: 'Chosen', roles: ['author']}, {username: u('c'), givenName: 'Cleo', familyName: 'Submitter', roles: ['author']}]});
        const sub = async (k) => (await app.api.createSubmission({tag: `${t}${k}`, context: t, submitter: u('c'), title: `Coast ${k} ${t}`, ...(isOmp ? {series: 'ser'} : {section: sec})})).submissionId;
        const about = async (when) => { const p = await S.page('v'), o = {}; for (const a of ['editorialMasthead', 'editorialHistory']) { await p.goto(`/index.php/${t}/en/about/${a}`); await idle(p); const s = await snap(p, `leaves-${when}-${a}`); o[a] = flat(await p.locator('.pkp_structure_main, main').first().innerText().catch(() => (s.text || {}).main), 900); } return o; };
        const boxes = (form) => form.locator('input[name^="subEditors"]').evaluateAll((es) => es.map((e) => `${((e.closest('label') || document.querySelector(`label[for="${e.id}"]`) || {}).innerText || '').trim()}${e.checked ? ' [x]' : ''}`));
        const p = await S.page('m'), U = users(p, t);
        const openSection = async () => {
            await p.goto(`/index.php/${t}/en/management/settings/context`); await p.getByRole('tab', {name: w.sec, exact: true}).first().click(); const g = p.locator(isOmp ? '#seriesGridContainer' : '#sectionsGridContainer'); const row = g.locator('tr.gridRow').first(); await row.waitFor({timeout: T}); await row.locator('a.show_extras').click(); await g.getByRole('link', {name: 'Edit', exact: true}).first().click();
            const f = p.locator('form#sectionForm, form#seriesForm').first(); await f.locator('input[name^="title"]').first().waitFor({timeout: T}); await idle(p); await sleep(800); return f;
        };
        const settings = async (when) => {
            const o = {}; let f = await openSection(); await snap(p, `leaves-${when}-section`); o.section = await boxes(f);
            if (!isOps) { await p.goto(`/index.php/${t}/en/management/settings/context`); await p.getByRole('tab', {name: 'Categories', exact: true}).first().click(); const g = p.locator('#categoriesContainer'); const row = g.locator('tr.gridRow').first(); await row.waitFor({timeout: T}); await row.locator('a').filter({hasText: 'Coasts'}).first().click(); f = p.locator('form#categoryForm'); await f.locator('input[name^="name"]').first().waitFor({timeout: T}); await idle(p); await sleep(800); await snap(p, `leaves-${when}-category`); o.category = await boxes(f); }
            return o;
        };
        const assigned = async (id, name) => { await openWorkflow(p, t, id, {key: w.stage}); await snap(p, name); return participants(p); };
        await S.step('before', async () => { await signIn(p, u('m'), {contextPath: t}); F.before = {settings: await settings('before'), about: await about('before')}; const s = await sub('one'); F.before.participants = await assigned(s, 'leaves-before-submission'); F.one = s; });
        await S.step('merge', async () => { F.merge = await merge(p, U, em(u('o')), em(u('n')), 'leaves-merge'); F.nellRoles = await rolesPage(p, U, em(u('n')), 'leaves-nell-roles'); });
        await S.step('after', async () => { F.after = {about: await about('after'), settings: await settings('after')}; const s = await sub('two'); F.after.participants = await assigned(s, 'leaves-after-submission'); F.after.oneNow = await assigned(F.one, 'leaves-after-submission-one');
            await p.goto(`/index.php/${t}/en/dashboard/editorial?currentViewId=needs-editor`); await idle(p); await snap(p, 'leaves-needs-editor'); F.after.needsEditor = {h1: (await p.locator('h1').allInnerTexts()).map((x) => flat(x, 80)), rows: (await p.locator('main table tbody tr').allInnerTexts()).map((x) => flat(x, 200))};
            // every view of the Dashboard, and the ones that list the submission nobody is assigned to (OPS has no "Needs editor")
            F.after.views = {}; const nav = p.getByRole('navigation').first(); F.after.nav = (await nav.innerText()).split('\n').map((x) => x.trim()).filter(Boolean);
            for (const v of ['needs-editor', 'active', 'assigned-to-me']) { await p.goto(`/index.php/${t}/en/dashboard/editorial?currentViewId=${v}`); await idle(p); await snap(p, `leaves-view-${v}`); F.after.views[v] = {h1: flat((await p.locator('h1').allInnerTexts())[0], 80), rows: (await p.locator('main table tbody tr').allInnerTexts()).map((x) => flat(x, 200))}; } });
        await S.step('byHand', async () => { const f = await openSection(); await f.getByRole('checkbox', {name: new RegExp(`^Assign Nell Chosen as ${w.se}$`)}).check(); await f.getByRole('button', {name: 'Save', exact: true}).click(); await f.waitFor({state: 'hidden', timeout: T}).catch(() => {}); await idle(p); const s = await sub('three'); F.byHand = await assigned(s, 'leaves-byhand-submission'); });
    },

    async clash(app, F, S, t) {
        const w = W[app.name], u = (k) => `${t}${k}`, past = [{role: 'sectionEditor', dateStart: '2020-01-01', dateEnd: '2021-06-30'}];
        await app.api.createContext({tag: t, context: {name: `Clash ${t}`}, ...sections(app), users: [
            {username: u('m'), givenName: 'Mona', familyName: 'Manager', roles: ['manager']}, {username: u('c'), givenName: 'Cleo', familyName: 'Submitter', roles: ['author']},
            {username: u('o1'), givenName: 'Olaf', familyName: 'Currenteditor', roles: ['author', 'sectionEditor']}, {username: u('n1'), givenName: 'Nell', familyName: 'Pasteditor', roles: ['author'], pastRoles: past},
            {username: u('o2'), givenName: 'Oona', familyName: 'Pasteditor', roles: ['author'], pastRoles: past}, {username: u('n2'), givenName: 'Noel', familyName: 'Currenteditor', roles: ['author', 'sectionEditor']},
            {username: u('o3'), givenName: 'Otis', familyName: 'Hidden', roles: ['sectionEditor'], masthead: {sectionEditor: false}}, {username: u('n3'), givenName: 'Nora', familyName: 'Shown', roles: ['sectionEditor']}]});
        const sub = (await app.api.createSubmission({tag: `${t}s`, context: t, submitter: u('c'), title: `Clash ${t}`, participants: [{username: u('o1'), role: 'sectionEditor'}]})).submissionId;
        const p = await S.page('m'), U = users(p, t); await signIn(p, u('m'), {contextPath: t});
        for (const i of [1, 2, 3]) await S.step(`pair${i}`, async () => { const o = F[`pair${i}`] = {}; o.oldRoles = await rolesPage(p, U, em(u(`o${i}`)), `clash-${i}-old`); o.newRoles = await rolesPage(p, U, em(u(`n${i}`)), `clash-${i}-new`); o.merge = await merge(p, U, em(u(`o${i}`)), em(u(`n${i}`)), `clash-${i}-merge`); o.after = await rolesPage(p, U, em(u(`n${i}`)), `clash-${i}-after`); });
        await S.step('intoSelf', async () => { F.intoSelf = {merge: await merge(p, U, em(u('n3')), em(u('m')), 'clash-self-merge'), roles: await rolesPage(p, U, em(u('m')), 'clash-self-roles')}; }); // the manager's own row, chosen
        await S.step('assignment', async () => { await openWorkflow(p, t, sub, {key: w.stage}); await snap(p, 'clash-submission'); F.participants = await participants(p); const n = await S.page('n1'); await signIn(n, u('n1'), {contextPath: t}); await n.goto(`/index.php/${t}/en/dashboard/editorial`); F.nellDashboard = await landed(n, 'clash-nell-dashboard'); await n.goto(`/index.php/${t}/en/dashboard/editorial?workflowSubmissionId=${sub}`); await sleep(1500); F.nellWorkflow = await landed(n, 'clash-nell-workflow'); });
    },
};

forEachApp(async (app) => {
    await app.api.bootstrapProbe(app.contextPath);
    for (const part of (process.env.PART || Object.keys(PARTS).join(',')).split(',')) {
        if (!PARTS[part]) throw new Error(`PART= one of ${Object.keys(PARTS).join(', ')}`);
        const t = tag('u53vk3'), F = {part, app: app.name, run: RUN, t, errors: []}, open = {}, extra = [];
        const S = {
            extra,
            page: async (k = 'main') => { if (!open[k]) { open[k] = await launch(app); open[k].page.setDefaultTimeout(T); } return open[k].page; },
            step: async (name, fn) => { const from = Date.now(); try { await fn(); } catch (e) { F.errors.push({step: name, error: flat(e.stack, 900)}); console.log(`[k3 ${app.name} ${part}] FAILED ${name}: ${flat(e.message, 400)}`); for (const [k, b] of Object.entries(open)) await snap(b.page, `err-${part}-${name}-${k}`).catch(() => {}); } console.log(`[k3 ${app.name} ${part}] ${name} ${Math.round((Date.now() - from) / 1000)} s`); record(`k3-${part}`, F); },
        };
        await S.step('part', () => PARTS[part](app, F, S, t));
        for (const b of [...Object.values(open), ...extra]) await b.close().catch(() => {});
    }
});
