// U54 on stable-3_5_0, claim check, chunk K1: Settings › Users & Roles › "Roles" as each role finds it: who opens it, the
// list, its filters, its paging, its row actions, the roles a new journal, press or preprint server has. Spec: Purpose,
// Actors, Fields (the "Roles" tab, the default roles table), Rules 1-5, Settings bullet 1; register A8, A9, A13, OPS3,
// retired A1, OMP1; open questions td1, td2, td3, td7, td17, td18. One script, no other file to run; every part seeds its
// own scratch contexts (tag u54vk1…) and changes nothing site-wide (publicknowledge is not touched).
//
// PART=… (default all but spanish, in this order):
//   defaults  a seeded context: rows, stage boxes, every role's "Edit" window (td3), the header's and count line's places
//   created   the same on one made on "Create Journal" / "Create Press" / "Create Server", and its "Site Access Options"
//   actions   td2: every row's arrow, on page 2, on lists filtered by level and stage, "Edit" on each first row, per manager role
//   admin     td1: the Site Administrator with a Section-Editor-level role, no role, Reader, a manager-level role unticked
//             (CASES=below,none,reader,unticked,assistant,author narrows it)
//   who       one account per level at both addresses and in the side menu; "Permit changes to Settings" per signed-in role
//   filter    Rule 3, A9, td7: the two lists, their folding, a box pressed on a filtered list, with ten rows per page
//   paging    Rule 4, Settings bullet 1, A13's pages: 10 / 5 / 3 / 20 / 100 per page, a role saved between two pages
//   order     Rule 2, td18: three contexts; the list and three other lists of roles before and after a save, created roles
//   moves     A13: a second manager saves page-1 roles until one moves: page 2 then repeats one role and skips another
//   lastpage  the only role of the last page removed, or unticked on a filtered list: what is left, and the ways out of it
//   pagetwo   a filter chosen while the list is on its second page, and a role created from there
//   leave     Rule 1, td17: an unsaved "User Registration" over tabs, side menu, Back, reload; one box on other Settings pages
//   french    Fields "Role Name", OPS3, OMP1: the list, its filters, the window, "Users", Statistics › Users, in both languages
//   names     A8: the boxes' names, headings and keyboard; the same boxes on the plugins and languages lists
//   spanish   {OPS} OPS3 in Spanish, on the kit's ownServer() with "es" installed on screen (run it by name)
//
// Run (per app; twice, PROBE_RUN=s1 then s2; all parts in one process per app, bin/par.sh takes the apps side by side):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_RUN=s1 PROBE_FEATURE=U54-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U54-stable-3_5_0/K1/k1.js
// Facts: k1-<part>-<run>-<app>.json (read its "errors"); snapshots <part>-<label>-<run>-<app>.json/.png. Asserts nothing.
const {forEachApp, launch, signIn, screen, shot, record, loc, idle, tag, sql, ownServer} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's0';
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 500) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const whole = (s) => new RegExp(`^\\s*${esc(s)}\\s*$`);
const W = {
    ojs: {mgr: 'Journal manager', ed: 'Journal editor', se: 'Section editor', create: 'Create Journal', table: 'journals', id: 'journal_id'},
    omp: {mgr: 'Press manager', ed: 'Press editor', se: 'Series editor', create: 'Create Press', table: 'presses', id: 'press_id'},
    ops: {mgr: 'Preprint Server manager', ed: null, se: 'Moderator', create: 'Create Server', table: 'servers', id: 'server_id'},
};
const ACCESS = '/management/settings/access', SHORT = '/management/access';

// ---- reading ---------------------------------------------------------------------------------------------------------
const grid = (p) => p.locator('#roleGridContainer');
const url = (app, c, path, l = 'en') => app.url(`/index.php/${c}/${l}${path}`);
async function snap(p, name, png = false) {
    const s = await screen(p).catch((e) => ({url: p.url(), text: {}, notices: [], screenError: flat(e.message, 300)}));
    record(name, s);
    if (png) await shot(p, name, {viewport: true}).catch(() => {});
    return s;
}
async function settle(p) {
    await idle(p);
    await p.waitForFunction(() => !window.jQuery || window.jQuery(':animated').length === 0, null, {timeout: T}).catch(() => {});
    await sleep(250);
}
async function rolesTab(p) {
    await p.locator('#roles-button').first().click();
    await grid(p).locator('tbody tr.gridRow').first().waitFor({timeout: T});
    await settle(p);
}
async function gotoRoles(p, app, c, l = 'en', path = ACCESS) {
    await p.goto('about:blank');
    await p.goto(url(app, c, path, l));
    await idle(p);
    await okDialog(p); // the "Error" window an administrator with Reader alone gets on every visit
    await rolesTab(p);
}
const read = (p) => grid(p).evaluate((g) => {
    const vis = (e) => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length));
    const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
    const sel = g.querySelector('select.itemsPerPage');
    return {
        rows: [...g.querySelectorAll('tbody tr.gridRow')].filter(vis).map((tr) => ({
            name: t(tr.querySelector('[id$="-name"] .label')), level: t(tr.querySelector('[id$="-roleId"] .label')),
            boxes: [...tr.querySelectorAll('input[type=checkbox]')].map((i) => `${i.checked ? 'x' : 'o'}${i.disabled ? 'd' : ''}`).join(' '),
            arrow: !!tr.querySelector('a.show_extras, a.hide_extras'),
        })),
        cols: [...g.querySelectorAll('thead th')].map(t),
        header: [...g.querySelectorAll('.header a')].filter(vis).map(t),
        count: (t(g.querySelector('.gridPaging')) || '').replace(/^.*?(\d+ - \d+ (of|de) \d+ \S+|0 items).*$/, '$1'),
        links: [...g.querySelectorAll('.gridPages a')].filter(vis).map(t),
        perPage: vis(g.querySelector('.gridItemsPerPage')) && sel ? {options: [...sel.options].map((o) => o.text.trim()).join(' '), chosen: sel.options[sel.selectedIndex] ? sel.options[sel.selectedIndex].text.trim() : null} : null,
        filters: vis(g.querySelector('#userGroupSearchForm')),
        empty: [...g.querySelectorAll('tbody.empty')].filter(vis).map(t),
    };
});
const line = (r) => `${r.name} | ${r.level} | ${r.boxes}${r.arrow ? '' : ' | NO ARROW'}`;
const names = async (p) => (await read(p)).rows.map((r) => r.name);
const brief = async (p) => { const g = await read(p); return {n: g.rows.length, count: g.count, links: g.links.join(' '), perPage: g.perPage, filters: g.filters, first: g.rows[0] && g.rows[0].name, names: g.rows.map((r) => r.name)}; };
const rowOf = (p, name) => grid(p).locator('tbody tr.gridRow').filter({has: p.locator('[id$="-name"] .label', {hasText: whole(name)})}).first();
const isFetch = (r) => /user-group-grid\/(fetch-grid|fetch-row)/.test(r.url());
/** Runs `press`, waits for the list's redraw (or 6 s), settles. */
async function redraw(p, press) {
    const w = p.waitForResponse(isFetch, {timeout: 6000}).catch(() => null);
    await press();
    const r = await w;
    await settle(p);
    return r ? r.status() : 'no request';
}
const filtersForm = (p) => grid(p).locator('#userGroupSearchForm');
const searchLink = (p) => grid(p).locator('.header a').filter({hasText: /^\s*(Search|Rechercher|Buscar)\s*$/}).first();
async function openFilters(p) { if (!(await filtersForm(p).isVisible())) { await searchLink(p).click(); await filtersForm(p).waitFor({state: 'visible', timeout: 5000}); await sleep(700); } }
async function choose(p, which, label) { await openFilters(p); return redraw(p, () => filtersForm(p).locator(`select[name="${which === 'stage' ? 'selectedStageId' : 'selectedRoleId'}"]`).selectOption({label})); }
const perPage = (p, n) => redraw(p, () => grid(p).locator('select.itemsPerPage').selectOption({label: String(n)}));
const pageLink = (p, t) => redraw(p, () => grid(p).locator('.gridPages a').filter({hasText: whole(t)}).first().click());
async function pressBox(p, name, i) {
    const w = p.waitForResponse((r) => /user-group-grid\/(un)?assign-stage/.test(r.url()), {timeout: 8000}).catch(() => null);
    await rowOf(p, name).locator('input[type=checkbox]').nth(i).click({timeout: 5000});
    const r = await w;
    await settle(p); await sleep(400);
    return r ? `${/unassign/.test(r.url()) ? 'unassign' : 'assign'} ${r.status()}` : 'no request';
}

// ---- a row's line and the role window --------------------------------------------------------------------------------
async function openLine(p, name) {
    const row = rowOf(p, name), arrow = row.locator('a.show_extras, a.hide_extras').first(), ctl = row.locator('xpath=following-sibling::tr[1]');
    if (!(await arrow.count())) return null;
    const text = flat(await arrow.innerText()); if (await row.locator('a.show_extras').count()) await arrow.click(); // one left open is used as it is
    await ctl.locator('a:visible').first().waitFor({timeout: 5000}).catch(() => {});
    return {ctl, arrow: text, links: (await ctl.locator('a:visible').allInnerTexts()).map((x) => flat(x))};
}
const form = (p) => p.locator('form#userGroupForm');
async function formReady(p) { await form(p).locator('input[name="permitSettings"]').waitFor({state: 'attached', timeout: T}); await settle(p); await sleep(400); }
const readForm = (p) => form(p).evaluate((el) => {
    const vis = (e) => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length));
    const st = (i) => `${i.checked ? 'x' : 'o'}${i.disabled ? 'd' : ''}`;
    const sel = el.querySelector('select[name="roleId"]');
    const o = Object.fromEntries([['SHOW', 'showTitle'], ['SR', 'permitSelfRegistration'], ['REC', 'recommendOnly'], ['ME', 'permitMetadataEdit'], ['MH', 'masthead'], ['PS', 'permitSettings']].map(([k, n]) => { const i = el.querySelector(`input[name="${n}"]`); return [k, i ? st(i) : 'absent']; }));
    return {level: sel.options[sel.selectedIndex].text.trim(), levelGreyed: sel.disabled, levels: [...sel.options].map((x) => x.text.trim()), name: [...el.querySelectorAll('input[name^="name["]')].map((i) => i.value).join(' / '), abbrev: [...el.querySelectorAll('input[name^="abbrev["]')].map((i) => i.value).join(' / '),
        options: Object.entries(o).map(([k, v]) => `${k}:${v}`).join(' '), stages: [...el.querySelectorAll('input[name="assignedStages[]"]')].map(st).join(' '), stagesShown: vis(el.querySelector('input[name="assignedStages[]"]'))};
});
async function openEdit(p, name) { const l = await openLine(p, name); if (!l) return null; await l.ctl.getByRole('link', {name: /^(Edit|Modifier|Editar)$/}).click(); await formReady(p); return readForm(p); }
async function openCreate(p) { await grid(p).locator('.header a').last().click(); await formReady(p); return readForm(p); }
async function cancel(p) { await form(p).locator('a.cancelButton, a, button').filter({hasText: /^\s*(Cancel|Annuler|Cancelar)\s*$/}).first().click(); await form(p).waitFor({state: 'detached', timeout: 10000}).catch(() => {}); await sleep(700); }
async function ok(p) {
    const w = p.waitForResponse((r) => /update-user-group/.test(r.url()), {timeout: T}).catch(() => null);
    await form(p).getByRole('button', {name: 'OK', exact: true}).click();
    const r = await w; await form(p).waitFor({state: 'detached', timeout: 10000}).catch(() => {}); await settle(p); await sleep(900);
    return r ? r.status() : 'no request';
}
async function createRole(p, {level, name, abbrev, stage}) {
    await openCreate(p); await form(p).locator('select[name="roleId"]').selectOption({label: level}); await sleep(900);
    if (stage) await form(p).locator('input[name="assignedStages[]"]').last().check();
    await form(p).locator('input[name^="name["]').first().fill(name); await form(p).locator('input[name^="abbrev["]').first().fill(abbrev);
    return ok(p);
}
const toggle = async (p, field) => { const b = form(p).locator(`input[name="${field}"]`); await b.click(); return b.isChecked(); };

// ---- the page as a whole ---------------------------------------------------------------------------------------------
const where = (p) => p.evaluate(() => {
    const vis = (e) => !!(e && (e.offsetWidth || e.offsetHeight || e.getClientRects().length)), t = (e) => e.innerText.replace(/\s+/g, ' ').trim();
    const text = (document.querySelector('main') || document.body).innerText;
    return {at: location.pathname, h1: [...document.querySelectorAll('h1')].filter(vis).map(t).filter(Boolean).join(' / '), tabs: [...document.querySelectorAll('[role=tab]')].filter(vis).map(t).join(', '),
        dialog: [...document.querySelectorAll('[role=dialog], [role=alertdialog]')].filter(vis).map(t).join(' // ').slice(0, 200), denied: /does not have access to this operation/.test(text) && /authorizationDenied/.test(location.pathname)};
});
/** The side menu's links that name Settings or a page under it. */
const menu = (p) => p.locator('nav a, aside a').evaluateAll((as) => as.map((a) => `${a.innerText.replace(/\s+/g, ' ').trim() || a.textContent.replace(/\s+/g, ' ').trim()} -> ${(a.getAttribute('href') || '').replace(/^https?:\/\/[^/]+/, '')}`).filter((x) => /management|admin$/.test(x)));
async function visit(p, address) { await p.goto('about:blank'); const r = await p.goto(address).catch(() => null); await idle(p).catch(() => {}); await sleep(1200); return {status: r ? r.status() : null, ...(await where(p))}; }
async function okDialog(p) { const b = p.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).first(); if (await b.isVisible().catch(() => false)) { await b.click(); await sleep(800); return true; } return false; }
const siteTab = async (p) => { await p.locator('#access-button').first().click(); await p.getByRole('radio').first().waitFor({timeout: T}); await idle(p); };
const siteRead = (p) => p.locator('[role=tabpanel]:visible').last().evaluate((el) => [...el.querySelectorAll('input[type=checkbox], input[type=radio]')].map((i) => `${i.checked ? 'x' : 'o'}${i.disabled ? 'd' : ''} ${(i.closest('label') || {innerText: i.name}).innerText.trim()}`));
async function siteSave(p) {
    const w = p.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 10000}).catch(() => null);
    await p.locator('[role=tabpanel]:visible').last().getByRole('button', {name: 'Save', exact: true}).click();
    const r = await w; const saved = await p.locator('.pkpFormPage__status, [role=status]').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
    return {status: r ? r.status() : 'no request', saved};
}
const noticesNow = async (p) => (await screen(p)).notices;
/** Everything the two tabs offer, each control used once: a box, "Create New Role", "Edit", "Remove", "Save". */
async function useBoth(p, app, c, label, path) {
    const o = {}; const again = () => gotoRoles(p, app, c, 'en', path);
    await rolesTab(p); const g = await read(p); o.list = {rows: g.rows.length, arrows: g.rows.filter((r) => r.arrow).length, header: g.header, live: g.rows.reduce((a, r) => a + (r.boxes.match(/[xo](?!d)/g) || []).length, 0)};
    await snap(p, `${label}-roles`);
    const name = 'Editorial Board Member', i = 0; o.box = {before: g.rows.find((r) => r.name === name).boxes, answer: await pressBox(p, name, i)}; o.box.notices = await noticesNow(p); o.box.after = (await read(p)).rows.find((r) => r.name === name).boxes;
    await again(); o.box.reload = (await read(p)).rows.find((r) => r.name === name).boxes; o.box.back = await pressBox(p, name, i);
    const made = `K1 ${label}`.slice(0, 40); o.create = await createRole(p, {level: 'Assistant', name: made, abbrev: 'KM'}); await again(); o.created = (await names(p)).includes(made);
    if (o.created) {
        const f = await openEdit(p, made); o.edit = f && f.name; await cancel(p);
        const l = await openLine(p, made); o.line = l && l.links; await l.ctl.getByRole('link', {name: 'Remove', exact: true}).click(); const d = p.getByRole('dialog').last(); await d.getByRole('button', {name: 'OK', exact: true}).waitFor({timeout: T});
        const w = p.waitForResponse((r) => /remove-user-group/.test(r.url()), {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'OK', exact: true}).click(); o.remove = ((await w) || {status: () => null}).status(); await settle(p); o.removeNotices = await noticesNow(p); await again(); o.removed = !(await names(p)).includes(made);
    }
    await siteTab(p); o.site = await siteRead(p); const n = o.site.findIndex((x, k) => k >= 2 && /^o/.test(x)) - 2; await p.locator('[role=tabpanel]:visible').last().getByRole('radio').nth(n).check(); o.save = await siteSave(p); await snap(p, `${label}-site`);
    await p.goto('about:blank'); await p.goto(url(app, c, path)); await idle(p); await okDialog(p); await siteTab(p); o.siteAfter = await siteRead(p); await p.locator('[role=tabpanel]:visible').last().getByRole('radio').nth(0).check(); o.saveBack = await siteSave(p);
    return o;
}
/** Every role's row and "Edit" window. */
async function everyWindow(p, F, label) {
    const g = await read(p); F.list = {rows: g.rows.map(line), cols: g.cols, header: g.header, count: g.count, links: g.links, perPage: g.perPage, filters: g.filters}; F.windows = [];
    F.places = await grid(p).evaluate((el) => { const r = el.getBoundingClientRect(); const at = (q) => { const e = el.querySelector(q); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return {x: Math.round(b.left - r.left), y: Math.round(b.top - r.top), of: Math.round(r.width)}; }; return {title: at('.header h4'), search: at('.header a.pkp_linkaction_search'), create: at('.header a.pkp_linkaction_addUserGroup'), firstRow: at('tbody tr.gridRow'), perPage: at('.gridItemsPerPage'), pages: at('.gridPages')}; });
    for (const r of g.rows) { const f = await openEdit(p, r.name).catch((e) => ({error: flat(e.message, 200)})); F.windows.push(!f ? `${r.name}: NO ARROW` : f.error ? `${r.name}: ${f.error}` : `${f.name} | ${f.abbrev} | ${f.level}${f.levelGreyed ? ' greyed' : ''} | ${f.options} | stages ${f.stages} ${f.stagesShown ? 'shown' : 'hidden'}`); if (f && !f.error) { if (r.name === g.rows[0].name || r.name === 'Author') await snap(p, `${label}-edit-${r.name.replace(/\W/g, '')}`, true); await cancel(p); } }
}

// ---- parts -----------------------------------------------------------------------------------------------------------
const PARTS = {
    async defaults(app, F, S, t) {
        await app.api.createContext({tag: t, users: [{username: `${t}m`, roles: ['manager']}]});
        const p = await S.page(); await signIn(p, `${t}m`); await p.goto(url(app, t, ACCESS)); await idle(p); F.page = await where(p); F.menu = await menu(p); await snap(p, 'defaults-landing');
        await rolesTab(p); await snap(p, 'defaults-list', true); await everyWindow(p, F, 'defaults');
        await loc(p, 'Roles › count line and page links', grid(p).locator('.gridPages')); await siteTab(p); F.site = await siteRead(p); await snap(p, 'defaults-site', true);
    },
    async created(app, F, S, t) {
        const p = await S.page(); await signIn(p, 'admin'); await p.goto(app.url('/index.php/index/en/admin/contexts')); await idle(p); await p.getByRole('link', {name: W[app.name].create, exact: true}).click(); await p.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(p); await sleep(500);
        const f = p.locator('form').filter({has: p.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K1 made ${t}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(t); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${t}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
        const w = p.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); F.status = (await w).status(); await sleep(2500); await idle(p);
        await gotoRoles(p, app, t); await snap(p, 'created-list', true); await everyWindow(p, F, 'created'); await siteTab(p); F.site = await siteRead(p); await snap(p, 'created-site');
    },
    async actions(app, F, S, t) {
        const isOPS = app.name === 'ops', L = W[app.name];
        const people = [['m', 'manager'], ...(isOPS ? [] : [['e', 'editor'], ['p', 'productionEditor']])];
        await app.api.createContext({tag: t, users: people.map(([k, r]) => ({username: `${t}${k}`, roles: [r]})), ...(isOPS ? {customRoles: Array.from({length: 7}, (_, i) => ({key: `c${i}`, level: 'assistant', name: `K1 extra ${i}`, abbrev: `X${i}`}))} : {})});
        const p = await S.page();
        const firstRow = async (label) => { const g = await read(p); const n = g.rows[0] && g.rows[0].name; if (!n) return {n: 0, count: g.count, empty: g.empty}; const l = await openLine(p, n); const o = {n: g.rows.length, count: g.count, noArrow: g.rows.filter((r) => !r.arrow).map((r) => r.name), first: n, links: l && l.links}; if (l) { await l.ctl.getByRole('link', {name: 'Edit', exact: true}).click(); await formReady(p); o.windowOf = (await readForm(p)).name; if (label) await snap(p, `actions-${label}`); await cancel(p); } return o; };
        for (const [k, role] of [...people, ['admin', 'admin']]) await S.step(`as ${role}`, async () => {
            const o = F[role] = {}; await signIn(p, k === 'admin' ? 'admin' : `${t}${k}`); await gotoRoles(p, app, t); const g = await read(p); o.header = g.header; o.count = g.count; o.lines = {};
            for (const r of g.rows) { const l = await openLine(p, r.name); const key = l ? `${l.arrow}: ${l.links.join(', ')}` : 'NO ARROW'; (o.lines[key] = o.lines[key] || []).push(r.name); }
            o.openAtOnce = await grid(p).locator('a.hide_extras').count(); await snap(p, `actions-${role}-lines`, k === 'm');
            await gotoRoles(p, app, t); o.firstRow = await firstRow(`${role}-first`);
            if (k === 'm') { // the arrow a second time, then page 2 and the filtered lists
                const a = rowOf(p, L.mgr); await gotoRoles(p, app, t); await openLine(p, L.mgr); await a.locator('a.hide_extras').click({timeout: 4000}).catch((e) => { o.secondPress = flat(e.message, 120); }); await sleep(800); o.closed = await a.locator('xpath=following-sibling::tr[1]').isVisible();
                await perPage(p, 10); o.tenPage1 = await firstRow(); await pageLink(p, '2'); o.tenPage2 = await firstRow('page2'); await gotoRoles(p, app, t); await openFilters(p); const opts = async (n) => (await filtersForm(p).locator(`select[name="${n}"] option`).allInnerTexts()).map((x) => flat(x)); const stages = await opts('selectedStageId'), levels = await opts('selectedRoleId');
                o.byLevel = {}; for (const l of levels.slice(1)) { await choose(p, 'level', l); o.byLevel[l] = await firstRow(l === levels[1] ? 'level' : null); } await choose(p, 'level', levels[0]); o.byStage = {}; for (const s of stages.slice(1)) { await choose(p, 'stage', s); o.byStage[s] = await firstRow(s === stages[1] ? 'stage' : null); }
            }
        });
    },
    async admin(app, F, S, t) {
        const L = W[app.name]; const cases = {below: 'sectionEditor', none: 'reader', reader: 'reader', unticked: 'cm', assistant: 'editorialBoardMember', author: 'author'}; for (const k of Object.keys(cases)) if (process.env.CASES && !process.env.CASES.split(',').includes(k)) delete cases[k];
        for (const [k, role] of Object.entries(cases)) { const c = `${t}${k.slice(0, 2)}`; await app.api.createContext({tag: c, customRoles: [{key: 'cm', level: 'manager', name: 'K1 manager role', abbrev: 'KMR'}], users: [{username: 'admin', roles: [role]}]});
            sql(app, `DELETE FROM user_user_groups WHERE user_id = 1 AND user_group_id IN (SELECT ug.user_group_id FROM user_groups ug JOIN ${L.table} c ON c.${L.id} = ug.context_id WHERE c.path = '${c}'${k === 'none' ? '' : ` AND ug.role_id = 16 AND ug.is_default = 1`})`);
            F[k] = {holds: sql(app, `SELECT string_agg(ug.role_id || ':' || ug.permit_settings, ',') FROM user_user_groups u JOIN user_groups ug USING (user_group_id) JOIN ${L.table} c ON c.${L.id} = ug.context_id WHERE u.user_id = 1 AND c.path = '${c}'`)}; }
        for (const k of Object.keys(cases)) await S.step(k, async () => {
            const o = F[k], c = `${t}${k.slice(0, 2)}`; const p = await S.page(k); await signIn(p, 'admin');
            o.landing = await visit(p, url(app, c, '/submissions')); o.menu = await menu(p); await snap(p, `admin-${k}-landing`, true);
            const dismissed = await okDialog(p); const link = p.locator('nav a, aside a').filter({hasText: /Users & Roles/}).first();
            if (await link.count()) { o.dismissed = dismissed; if (!(await link.isVisible())) await p.locator('nav, aside').getByText('Settings', {exact: true}).first().click().catch(() => {}); await sleep(500); await link.click({timeout: 5000}).catch((e) => { o.pressError = flat(e.message, 150); }); await idle(p); await sleep(1200); o.pressed = await where(p); await snap(p, `admin-${k}-pressed`); }
            let opens = null; for (const a of [ACCESS, SHORT]) { const v = o[a] = await visit(p, url(app, c, a)); v.menu = (await menu(p)).length; await snap(p, `admin-${k}-${a === ACCESS ? 'long' : 'short'}`, true); if (!v.denied && !opens) opens = a; }
            if (opens) { o.usedAt = opens; await visit(p, url(app, c, opens)); o.closedDialog = await okDialog(p); await sleep(400); o.afterOk = await where(p); o.use = await useBoth(p, app, c, `admin-${k}`, opens); }
        });
    },
    async who(app, F, S, t) {
        const isOPS = app.name === 'ops', isOJS = app.name === 'ojs', isOMP = app.name === 'omp', L = W[app.name];
        const people = [['mg', ['manager']], ...(isOPS ? [] : [['ed', ['editor']], ['pe', ['productionEditor']]]), ['cu', ['cmu']], ['ct', ['cmt']], ['bo', ['cmu', isOPS ? 'manager' : 'editor']], ['se', ['sectionEditor']], ...(isOJS ? [['ge', ['guestEditor']], ['sm', ['subscriptionManager']]] : []), ...(isOPS ? [] : [['ce', ['copyeditor']], ['er', ['externalReviewer']]]), ...(isOMP ? [['ir', ['internalReviewer']]] : []), ['eb', ['editorialBoardMember']], ['au', ['author']], ['rd', ['reader']]];
        await app.api.createContext({tag: t, customRoles: [{key: 'cmu', level: 'manager', name: 'K1 role unticked', abbrev: 'KU'}, {key: 'cmt', level: 'manager', name: 'K1 role ticked', abbrev: 'KT'}], users: [...people.map(([k, r]) => ({username: `${t}${k}`, roles: r})), {username: `${t}ps`, roles: ['reader'], pastRoles: [{role: 'manager'}]}]});
        const p = await S.page(); const tick = async (name, label) => { await signIn(p, `${t}mg`); await gotoRoles(p, app, t); await openEdit(p, name); const now = await toggle(p, 'permitSettings'); const s = await ok(p); await gotoRoles(p, app, t); const f = await openEdit(p, name); await cancel(p); F[label] = {now, status: s, reopened: f.options}; };
        await S.step('tick the created role', () => tick('K1 role ticked', 'ticked'));
        const look = async (k) => { const o = {}; await signIn(p, `${t}${k}`); o.landing = await visit(p, url(app, t, '/submissions')); o.menu = (await menu(p)).filter((x) => /settings\//.test(x)).map((x) => x.split(' -> ')[0]).join(', '); for (const a of [ACCESS, SHORT]) { const v = await visit(p, url(app, t, a)); o[a] = v.denied ? 'denied' : `opened: ${v.tabs}${v.dialog ? ` [${v.dialog}]` : ''}`; if (a === ACCESS) await snap(p, `who-${k}`); } return o; };
        for (const k of [...people.map(([x]) => x), 'ps']) await S.step(`look ${k}`, async () => { F[k] = await look(k); });
        const roles = [L.mgr, ...(isOPS ? [] : [L.ed, 'Production editor']), 'K1 role ticked', 'K1 role unticked'];
        for (const k of ['mg', ...(isOPS ? [] : ['ed', 'pe']), 'ct', 'bo', 'admin']) await S.step(`windows ${k}`, async () => { const u = k === 'admin' ? 'admin' : `${t}${k}`; await signIn(p, u); await gotoRoles(p, app, t); const o = {}; for (const r of roles) { const f = await openEdit(p, r); o[r] = (f.options.match(/PS:\S+/) || [])[0]; await cancel(p); } (F[k] = F[k] || {}).windows = o; F[k].use = await useBoth(p, app, t, `who-${k}`, ACCESS); });
        if (!isOPS) { await S.step('Editor unticked', async () => { await tick(L.ed, 'editorOff'); F.edOff = await look('ed'); F.boOff = await look('bo'); await tick(L.ed, 'editorOn'); F.edOn = await look('ed'); });
            await S.step('own window OK', async () => { await signIn(p, `${t}pe`); await gotoRoles(p, app, t); const before = (await openEdit(p, 'Production editor')).options; const dialogs = []; const h = (d) => { dialogs.push(d.message()); d.accept().catch(() => {}); }; p.on('dialog', h); const s = await ok(p).catch((e) => flat(e.message, 100)); await sleep(1500); p.off('dialog', h); await snap(p, 'who-own-window'); F.ownWindow = {before, status: s, dialogs, now: await where(p), next: await look('pe')}; await signIn(p, `${t}mg`); await gotoRoles(p, app, t); F.ownWindow.after = (await openEdit(p, 'Production editor')).options; await cancel(p); }); }
    },
    async filter(app, F, S, t) {
        const isOPS = app.name === 'ops'; const last = isOPS ? 'Production' : 'Production';
        await app.api.createContext({tag: t, users: [{username: `${t}m`, roles: ['manager']}], customRoles: isOPS ? Array.from({length: 9}, (_, i) => ({key: `c${i}`, level: 'assistant', name: `K1 extra ${i}`, abbrev: `X${i}`, stages: ['production']})) : []});
        const p = await S.page(); await signIn(p, `${t}m`); await gotoRoles(p, app, t);
        await S.step('fold', async () => { const o = F.fold = {start: (await read(p)).filters}; for (const n of [1, 2, 3]) { await searchLink(p).click(); await sleep(900); o[`press ${n}`] = (await read(p)).filters; } await snap(p, 'filter-open', true); o.form = await filtersForm(p).evaluate((f) => ({text: f.innerText.replace(/\s+/g, ' ').trim(), stage: [...f.querySelectorAll('[name=selectedStageId] option')].map((x) => x.text.trim()), level: [...f.querySelectorAll('[name=selectedRoleId] option')].map((x) => x.text.trim()), buttons: [...f.querySelectorAll('button, input[type=submit]')].length})); });
        await S.step('each entry', async () => { const all = (await read(p)).rows, cols = (await read(p)).cols.slice(2); const o = F.entries = {}; const {stage, level} = F.fold.form;
            for (const s of stage.slice(1)) { const st = await choose(p, 'stage', s); const g = await read(p); const want = all.filter((r) => /^x/.test(r.boxes.split(' ')[cols.indexOf(s)])).map((r) => r.name); o[s] = {answer: st, count: g.count, shown: g.rows.length, folded: !g.filters, matches: JSON.stringify(want.sort()) === JSON.stringify(g.rows.map((r) => r.name).sort())}; }
            await choose(p, 'stage', stage[0]); for (const l of level.slice(1)) { await choose(p, 'level', l); const g = await read(p); const want = all.filter((r) => r.level === l).map((r) => r.name); o[l] = {count: g.count, shown: g.rows.length, empty: g.empty, folded: !g.filters, matches: JSON.stringify(want.sort()) === JSON.stringify(g.rows.map((r) => r.name).sort())}; if (l === 'Reviewer' || l === 'Assistant') await snap(p, `filter-${l}`, true); }
            await choose(p, 'level', 'Assistant'); await choose(p, 'stage', stage.at(-1)); o.both = await brief(p); await choose(p, 'level', level[0]); await choose(p, 'stage', stage[0]); o.all = (await read(p)).count; });
        await S.step('a choice kept', async () => { const o = F.kept = {}; await choose(p, 'level', 'Assistant'); await sleep(1500); o.after = await brief(p); await snap(p, 'filter-folded', true); await siteTab(p); await p.locator('#roles-button').first().click(); await sleep(1200); o.tabAndBack = await brief(p); await searchLink(p).click(); await sleep(900); o.searchShows = await filtersForm(p).locator('select').evaluateAll((s) => s.map((x) => x.options[x.selectedIndex].text.trim())); await gotoRoles(p, app, t); o.reload = await brief(p); await openFilters(p); o.reloadShows = await filtersForm(p).locator('select').evaluateAll((s) => s.map((x) => x.options[x.selectedIndex].text.trim())); });
        await S.step('per page while open', async () => { const o = F.perPageFold = {}; await gotoRoles(p, app, t); await openFilters(p); o.before = (await read(p)).filters; o.answer = await perPage(p, 50); o.after = await brief(p); });
        await S.step('a box on a filtered list', async () => { const o = F.box = {}; await gotoRoles(p, app, t); const cols = (await read(p)).cols.slice(2); const i = cols.indexOf(last);
            await choose(p, 'stage', last); o.before = await brief(p); const name = isOPS ? 'K1 extra 3' : 'Designer'; o.press = await pressBox(p, name, i); o.notices = await noticesNow(p); o.at0 = await brief(p); await sleep(2500); o.after = await brief(p); o.gone = !o.after.names.includes(name); await snap(p, 'filter-unticked', true);
            if (!isOPS) { o.other = {press: await pressBox(p, 'Indexer', 0), stays: (await names(p)).includes('Indexer'), row: (await read(p)).rows.filter((r) => r.name === 'Indexer').map(line)}; }
            await gotoRoles(p, app, t); o.reload = {rows: (await read(p)).rows.filter((r) => r.name === name).map(line), count: (await read(p)).count}; o.tickBack = await pressBox(p, name, i); });
        await S.step('a box with ten rows per page', async () => { const o = F.boxPaged = {}; await gotoRoles(p, app, t); const i = (await read(p)).cols.slice(2).indexOf(last);
            if (!isOPS) for (const r of ['Copyeditor', 'Marketing and sales coordinator']) await pressBox(p, r, i);
            await choose(p, 'stage', last); o.unpaged = await brief(p); o.answer = await perPage(p, 10); o.page1 = await brief(p); await snap(p, 'filter-ten', true); const name = isOPS ? 'K1 extra 2' : 'Layout Editor'; o.pressed = name; o.press = await pressBox(p, name, i); await sleep(2000); o.after = await brief(p); await snap(p, 'filter-ten-unticked', true);
            if (/ 2/.test(` ${o.after.links}`)) { await pageLink(p, '2'); o.page2 = await brief(p); const one = o.page2.names.at(-1); o.pressed2 = one; o.press2 = await pressBox(p, one, i); await sleep(2000); o.after2 = await brief(p); await snap(p, 'filter-page2-unticked', true); if (o.after2.names.length) { const two = o.after2.names.at(-1); o.pressed3 = two; o.press3 = await pressBox(p, two, i); await sleep(2000); o.after3 = await brief(p); await snap(p, 'filter-page2-emptied', true); } }
            await gotoRoles(p, app, t); o.reload = (await read(p)).rows.filter((r) => [name, o.pressed2, o.pressed3].includes(r.name)).map(line); });
        await S.step('a window and a new role on a filtered list', async () => { const o = F.windowFiltered = {}; await gotoRoles(p, app, t); await choose(p, 'level', 'Author'); o.before = await brief(p); await openEdit(p, 'Author'); await toggle(p, 'masthead'); o.edit = await ok(p); await sleep(1000); o.afterEdit = await brief(p); o.create = await createRole(p, {level: 'Assistant', name: 'K1 while filtered', abbrev: 'KWF'}); await sleep(1000); o.afterCreate = await brief(p); await snap(p, 'filter-created', true); await gotoRoles(p, app, t); o.reload = (await names(p)).includes('K1 while filtered'); });
    },
    async paging(app, F, S, t) {
        const isOPS = app.name === 'ops';
        await app.api.createContext({tag: t, users: [{username: `${t}m`, roles: ['manager']}, {username: `${t}n`, roles: ['manager']}]});
        const p = await S.page(), q = await S.page('second'); await signIn(p, `${t}m`); await signIn(q, `${t}n`);
        const setting = async (n) => { await p.goto('about:blank'); await p.goto(url(app, t, '/management/settings/website')); await idle(p); await p.locator('#setup-button').first().click(); await p.getByRole('tab', {name: 'Lists', exact: true}).click(); const b = p.locator('input[id*="itemsPerPage"]').first(); await b.waitFor({timeout: T}); const was = await b.inputValue(); if (n == null) { await snap(p, 'paging-setting'); return was; } await b.fill(String(n)); const f = p.locator('form').filter({has: b}).first(); const w = p.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); return `${was} -> ${n}: ${(await w).status()}`; };
        await S.step('as made', async () => { F.setting = await setting(null); await gotoRoles(p, app, t); F.start = await brief(p); await snap(p, 'paging-start', true); });
        if (!isOPS) await S.step('ten', async () => { const o = F.ten = {answer: await perPage(p, 10), page1: await brief(p)}; await snap(p, 'paging-ten', true); await pageLink(p, '2'); o.page2 = await brief(p); await snap(p, 'paging-ten-2'); await pageLink(p, '<<'); o.back = await brief(p); await pageLink(p, '>'); o.next = (await brief(p)).count; await siteTab(p); await p.locator('#roles-button').first().click(); await sleep(1000); o.tabAndBack = (await brief(p)).count; await gotoRoles(p, app, t); o.reload = await brief(p); });
        for (const n of isOPS ? [5, 3, 1] : [5, 20, 100, 18, 1]) await S.step(`setting ${n}`, async () => { const o = F[`at ${n}`] = {saved: await setting(n)}; await gotoRoles(p, app, t); o.list = await brief(p); if (n === 5 || n === 3 || n === 1) { await snap(p, `paging-at${n}`, true); if (/ 2/.test(` ${o.list.links}`)) { await pageLink(p, '2'); o.page2 = await brief(p); } } if (o.list.perPage) { await perPage(p, 10); o.toTen = await brief(p); await gotoRoles(p, app, t); o.reload = (await brief(p)).count; } });
        await S.step('ten and eleven roles', async () => { if (!isOPS) return; F.restored = await setting(25); const o = F.byRoles = {}; await gotoRoles(p, app, t); for (let i = 6; i <= 11; i++) { await createRole(p, {level: 'Assistant', name: `K1 paging ${i}`, abbrev: `P${i}`}); if (i >= 10) o[i] = {samePage: await brief(p)}; if (i >= 10) { await gotoRoles(p, app, t); o[i].reload = await brief(p); } } await snap(p, 'paging-eleven', true); });
        await S.step('a role saved between two pages', async () => { const per = isOPS ? 10 : 10; if (!isOPS) F.restored = await setting(25); const o = F.between = {}; const target = isOPS ? 'Author' : 'Copyeditor';
            for (const how of ['second manager', 'same manager']) { const r = o[how] = {}; await gotoRoles(p, app, t); const every = await names(p); await perPage(p, per); r.page1 = await names(p); r.saved = how === 'second manager' ? target : (isOPS ? 'Moderator' : 'Designer'); const w = how === 'second manager' ? q : p; if (w === q) await gotoRoles(q, app, t); await openEdit(w, r.saved); await toggle(w, 'masthead'); r.status = await ok(w); if (w === p) r.page1Now = await names(p); await pageLink(p, '2'); const g = await brief(p); r.page2 = g.names; r.count = g.count; await snap(p, `paging-between-${how.split(' ')[0]}`, true); const seen = (r.page1Now || r.page1); r.twice = r.page2.filter((x) => seen.includes(x)); r.never = every.filter((x) => !seen.includes(x) && !r.page2.includes(x)); await gotoRoles(p, app, t); const again = await names(p); r.reload = {n: again.length, once: new Set(again).size === every.length}; } });
    },
    async moves(app, F, S, t) { // one manager on page 1 of ten; a second saves its roles one after another until one leaves its place
        const isOPS = app.name === 'ops';
        await app.api.createContext({tag: t, users: [{username: `${t}m`, roles: ['manager']}, {username: `${t}n`, roles: ['manager']}], customRoles: isOPS ? Array.from({length: 8}, (_, i) => ({key: `c${i}`, level: 'assistant', name: `K1 extra ${i}`, abbrev: `X${i}`})) : []});
        const p = await S.page(), q = await S.page('second'); await signIn(p, `${t}m`); await signIn(q, `${t}n`); await gotoRoles(q, app, t); F.fresh = await names(q); F.tries = [];
        for (let i = 0; i < 14; i++) { const o = {}; await gotoRoles(p, app, t); const every = await names(p); await perPage(p, 10); o.page1 = await names(p); o.saved = o.page1.filter((x) => !/manager$|^(Journal|Press|Production) editor$/.test(x))[i % 5]; await gotoRoles(q, app, t); await openEdit(q, o.saved); await toggle(q, 'masthead'); o.status = await ok(q); const now = await names(q); o.place = `${every.indexOf(o.saved) + 1} -> ${now.indexOf(o.saved) + 1} of ${now.length}`; await pageLink(p, '2'); o.page2 = await names(p); o.twice = o.page2.filter((x) => o.page1.includes(x)); o.never = every.filter((x) => !o.page1.includes(x) && !o.page2.includes(x)); F.tries.push(o); if (o.twice.length) { await snap(p, 'moves-page2', true); await gotoRoles(p, app, t); const again = await names(p); F.reload = {n: again.length, once: new Set(again).size === every.length}; break; } }
    },
    async lastpage(app, F, S, t) {
        const isOPS = app.name === 'ops', n = {ojs: 3, omp: 2, ops: 6}[app.name];
        await app.api.createContext({tag: t, users: [{username: `${t}m`, roles: ['manager']}], customRoles: Array.from({length: n}, (_, i) => ({key: `c${i}`, level: 'assistant', name: `K1 last ${i}`, abbrev: `L${i}`, stages: ['production']}))});
        const p = await S.page(); await signIn(p, `${t}m`); const lastPage = async () => { await perPage(p, 10); await grid(p).locator('.gridPages a').filter({hasText: whole('>>')}).first().click(); await settle(p); await sleep(500); return brief(p); };
        await S.step('removed', async () => { const o = F.removed = {}; await gotoRoles(p, app, t); o.start = (await brief(p)).count; o.page = await lastPage(); const name = o.page.names.at(-1); if (!/^K1 last/.test(name) || o.page.n !== 1) { o.skipped = 'the last page holds an installed role'; return; } o.pressed = name; const l = await openLine(p, name); await l.ctl.getByRole('link', {name: 'Remove', exact: true}).click(); const d = p.getByRole('dialog').last(); const w = p.waitForResponse((r) => /remove-user-group/.test(r.url()), {timeout: T}); await d.getByRole('button', {name: 'OK', exact: true}).click(); o.status = (await w).status(); await settle(p); await sleep(2500); o.after = await brief(p); o.empty = (await read(p)).empty; await snap(p, 'lastpage-removed', true); await gotoRoles(p, app, t); o.reload = (await brief(p)).count; });
        // a preprint server needs a second context: 3 installed roles work in Production, 8 more make the page of one
        if (isOPS) { t = `${t}b`; await app.api.createContext({tag: t, users: [{username: `${t}m`, roles: ['manager']}], customRoles: Array.from({length: 8}, (_, i) => ({key: `c${i}`, level: 'assistant', name: `K1 last ${i}`, abbrev: `L${i}`, stages: ['production']}))}); await signIn(p, `${t}m`); }
        await S.step('unticked', async () => { const o = F.unticked = {}; await gotoRoles(p, app, t); const i = (await read(p)).cols.slice(2).indexOf('Production'); await choose(p, 'stage', 'Production'); const g = await brief(p); o.start = g.count; const spare = g.names.filter((x) => !/manager$|^(Journal|Press|Production) editor$/.test(x)); if (g.n <= 10) for (const x of (await (async () => { await gotoRoles(p, app, t); return names(p); })()).filter((x) => /^(Copyeditor|Marketing and sales coordinator|Funding coordinator|Editorial Board Member)$/.test(x)).slice(0, 11 - g.n)) await pressBox(p, x, i); else for (const x of spare.slice(0, g.n - 11)) await pressBox(p, x, i);
            await gotoRoles(p, app, t); await choose(p, 'stage', 'Production'); o.eleven = (await brief(p)).count; o.page = await lastPage(); o.pressed = o.page.names.at(-1); o.press = await pressBox(p, o.pressed, i); await sleep(2500); o.after = await brief(p); o.empty = (await read(p)).empty; await snap(p, 'lastpage-unticked', true);
            await siteTab(p); await p.locator('#roles-button').first().click(); await sleep(1000); o.tabAndBack = await brief(p); await openFilters(p); o.sameChoice = await filtersForm(p).locator('select').evaluateAll((s) => s.map((x) => x.options[x.selectedIndex].text.trim())); await searchLink(p).click(); await sleep(900); await choose(p, 'stage', 'All Workflow Stages'); o.allStages = await brief(p); o.allEmpty = (await read(p)).empty; await snap(p, 'lastpage-allstages', true); await gotoRoles(p, app, t); o.reload = (await brief(p)).count; });
    },
    async pagetwo(app, F, S, t) {
        const isOPS = app.name === 'ops';
        await app.api.createContext({tag: t, users: [{username: `${t}m`, roles: ['manager']}], customRoles: isOPS ? Array.from({length: 7}, (_, i) => ({key: `c${i}`, level: 'assistant', name: `K1 extra ${i}`, abbrev: `X${i}`, stages: i % 2 ? ['production'] : []})) : []});
        const p = await S.page(); await signIn(p, `${t}m`); const at2 = async () => { await gotoRoles(p, app, t); await perPage(p, 10); await pageLink(p, '2'); return (await brief(p)).count; }; const seen = async () => ({...(await brief(p)), empty: (await read(p)).empty});
        for (const [k, which, label] of [['level', 'level', 'Author'], ['stage', 'stage', 'Production'], ['manager', 'level', {ojs: 'Journal Manager', omp: 'Press Manager', ops: 'Manager'}[app.name]]]) await S.step(k, async () => { const o = F[k] = {chosen: label}; o.start = await at2(); o.status = await choose(p, which, label); await sleep(1200); o.list = await seen(); await snap(p, `pagetwo-${k}`, true); await siteTab(p); await p.locator('#roles-button').first().click(); await sleep(900); o.tabAndBack = (await seen()).count; await choose(p, which, which === 'level' ? 'All Permission Levels' : 'All Workflow Stages'); o.all = await seen(); await gotoRoles(p, app, t); await choose(p, which, label); o.fromPageOne = await seen(); });
        await S.step('created from page 2', async () => { const o = F.created = {}; o.start = await at2(); o.status = await createRole(p, {level: 'Assistant', name: 'K1 from page two', abbrev: 'KPT'}); await sleep(900); o.list = await seen(); });
    },
    async order(app, F, S, t) {
        const isOPS = app.name === 'ops', L = W[app.name]; const second = isOPS ? 'cau' : 'translator';
        for (const n of [1, 2, 3]) await S.step(`context ${n}`, async () => {
            const c = `${t}${n}`, o = F[n] = {}; await app.api.createContext({tag: c, customRoles: isOPS ? [{key: 'cau', level: 'author', name: 'K1 second author', abbrev: 'KSA', stages: ['production']}] : [], users: [{username: `${c}m`, roles: ['manager']}, {username: `${c}a`, roles: ['author', second]}, {username: `${c}b`, roles: ['author']}]});
            const s = await app.api.createSubmission({tag: `${c}s`, context: c, submitter: `${c}b`, title: `K1 order ${c}`}); const id = s.submissionId || s.id;
            const p = await S.page(), a = await S.page('author'); await signIn(p, `${c}m`); await signIn(a, `${c}a`);
            const lists = async (when) => { const r = {}; await gotoRoles(p, app, c); r.roles = await names(p);
                await p.goto('about:blank'); await p.goto(url(app, c, `/dashboard/editorial?workflowSubmissionId=${id}&workflowMenuKey=publication_contributors`)); await idle(p); const panel = p.locator('.listPanel--contributor'); if (!(await panel.isVisible().catch(() => false))) { const e = p.getByRole('dialog').getByText('Contributors', {exact: true}).first(); await e.waitFor({timeout: T}).catch(() => {}); await e.click().catch(() => {}); } await panel.waitFor({timeout: T}); await idle(p); await panel.getByRole('button', {name: 'Add Contributor', exact: true}).click(); await p.locator('[name="givenName-en"]').first().waitFor({timeout: T}); await idle(p); await sleep(600);
                r.contributor = await p.locator('input[type=radio][name="userGroupId"]').evaluateAll((e) => e.map((x) => `${x.checked ? 'x ' : ''}${(x.closest('label') || {innerText: '?'}).innerText.trim()}`)); if (n === 1) await snap(p, `order-contributor-${when}`);
                await a.goto('about:blank'); await a.goto(url(app, c, '/submission')); await idle(a); await sleep(600); r.submitAs = await a.locator('input[type=radio][name="userGroupId"]').evaluateAll((e) => e.map((x) => `${x.checked ? 'x ' : ''}${(x.closest('label') || {innerText: '?'}).innerText.trim()}`)); if (n === 1) await snap(a, `order-submitas-${when}`);
                await p.goto('about:blank'); await p.goto(url(app, c, ACCESS)); await idle(p); await p.getByRole('button', {name: 'Invite to a role'}).first().click(); await p.locator('input[name="search"]').waitFor({timeout: T}); await p.locator('input[name="search"]').fill(`${c}new@mail.test`); await p.getByRole('button', {name: 'Search User', exact: true}).last().click(); const sel = p.locator('select[name="userGroupId"]').first(); await sel.waitFor({timeout: T}); await idle(p); r.invite = (await sel.locator('option').allInnerTexts()).map((x) => flat(x)).filter(Boolean); if (n === 1) await snap(p, `order-invite-${when}`); return r; };
            o.before = await lists('before'); await gotoRoles(p, app, c); await openEdit(p, 'Author'); o.toggled = await toggle(p, 'permitMetadataEdit'); o.save = await ok(p); o.atOnce = await names(p); await snap(p, `order-saved-${n}`, n === 1); o.after = await lists('after');
            const at = (l) => `${l.map((x) => x.replace(/^x /, '')).indexOf('Author') + 1} of ${l.length}`; o.author = {before: at(o.before.roles), atOnce: at(o.atOnce), after: at(o.after.roles), contributor: `${at(o.before.contributor)} -> ${at(o.after.contributor)}`, submitAs: `${at(o.before.submitAs)} -> ${at(o.after.submitAs)}`, invite: `${at(o.before.invite)} -> ${at(o.after.invite)}`};
            o.plan = String(sql(app, `EXPLAIN SELECT * FROM user_groups WHERE context_id IN (SELECT ${L.id} FROM ${L.table} WHERE path = '${c}')`)).split('\n').map((x) => flat(x, 120)); o.plan2 = String(sql(app, `EXPLAIN SELECT * FROM user_groups WHERE context_id IN (${sql(app, `SELECT ${L.id} FROM ${L.table} WHERE path = '${c}'`)}) LIMIT 25`)).split('\n').map((x) => flat(x, 120));
            await gotoRoles(p, app, c); for (const m of [1, 2]) await createRole(p, {level: 'Assistant', name: `K1 new ${m}`, abbrev: `N${m}`}); o.created = await names(p); await gotoRoles(p, app, c); o.createdReload = await names(p);
            await openEdit(p, isOPS ? L.se : 'Copyeditor'); await toggle(p, 'recommendOnly').catch(() => {}); await toggle(p, 'masthead'); await ok(p); await gotoRoles(p, app, c); o.saveAfterCreated = await names(p); await openEdit(p, 'Reader'); await ok(p); await gotoRoles(p, app, c); o.unchangedOk = await names(p); await pressBox(p, 'Editorial Board Member', 0); await gotoRoles(p, app, c); o.boxPressed = await names(p);
        });
    },
    async leave(app, F, S, t) {
        await app.api.createContext({tag: t, users: [{username: `${t}m`, roles: ['manager']}]});
        const p = await S.page(); await signIn(p, `${t}m`); let asked = []; p.on('dialog', (d) => { asked.push(`${d.type()}: ${d.message()}`); d.accept().catch(() => {}); });
        const take = () => { const a = asked; asked = []; return a; }; const open = async () => { await p.goto('about:blank'); await p.goto(url(app, t, ACCESS)); await idle(p); await siteTab(p); }; const change = async () => { await p.getByRole('radio').nth(1).check(); await p.getByRole('checkbox').first().check(); return siteRead(p); }; const dlg = async () => (await where(p)).dialog;
        await S.step('tabs', async () => { const o = F.tabs = {}; await open(); o.start = await siteRead(p); o.changed = await change(); await rolesTab(p); await siteTab(p); o.rolesAndBack = await siteRead(p); await p.locator('#users-button').first().click(); await sleep(700); await siteTab(p); o.usersAndBack = await siteRead(p); o.asked = take(); await snap(p, 'leave-tabs', true); });
        await S.step('side menu', async () => { const o = F.sideMenu = {}; await open(); await change(); await p.locator('nav a, aside a').filter({hasText: /^\s*Website\s*$/}).first().click(); await sleep(1500); await idle(p); o.at = rel(p.url()); o.dialog = await dlg(); o.asked = take(); await snap(p, 'leave-website'); await p.goBack(); await sleep(1200); await idle(p); o.back = rel(p.url()); await siteTab(p); o.afterBack = await siteRead(p); await snap(p, 'leave-back', true); await open(); o.opened = await siteRead(p); });
        await S.step('Back, then Save', async () => { const o = F.backSave = {}; await open(); await change(); await p.locator('nav a, aside a').filter({hasText: /^\s*Website\s*$/}).first().click(); await sleep(1500); await idle(p); await p.goBack(); await sleep(1200); await idle(p); await siteTab(p); o.shown = await siteRead(p); const w = p.waitForRequest((q) => /\/api\/v1\/contexts\/\d+/.test(q.url()) && q.method() !== 'GET', {timeout: 10000}).catch(() => null); o.save = await siteSave(p); const q = await w; o.sent = q && flat(q.postData(), 300); o.afterSave = await siteRead(p); await snap(p, 'leave-back-saved', true); await open(); o.stored = await siteRead(p); o.asked = take();
            await p.getByRole('radio').nth(0).check(); if (await p.getByRole('checkbox').first().isChecked()) await p.getByRole('checkbox').first().uncheck(); o.putBack = await siteSave(p); });
        await S.step('reload', async () => { const o = F.reload = {}; await open(); await change(); await p.reload(); await sleep(800); await idle(p); o.asked = take(); o.dialog = await dlg(); await siteTab(p); o.now = await siteRead(p); });
        await S.step('other Settings pages', async () => { const o = F.others = {}; for (const [k, tabs] of [['context', []], ['website', ['#setup-button', 'Lists']], ['workflow', []], ['distribution', []]]) { const go = async () => { await p.goto('about:blank'); await p.goto(url(app, t, `/management/settings/${k}`)); await idle(p); for (const x of tabs) await (x.startsWith('#') ? p.locator(x).first() : p.getByRole('tab', {name: x, exact: true})).click(); await sleep(700); const b = p.locator('main input[type=text]:visible, main input[type=number]:visible, main input[type=checkbox]:visible, main input[type=radio]:not(:checked):visible').first(); await b.waitFor({timeout: T}); return b; };
            const val = () => p.locator('main').first().evaluate((m) => [...m.querySelectorAll('input[type=text], input[type=number], input[type=checkbox], input[type=radio]')].filter((e) => e.getClientRects().length).map((e) => (/checkbox|radio/.test(e.type) ? (e.checked ? 'x' : 'o') : e.value)).join('|')); const r = o[k] = {}; let b = await go(); r.field = await b.evaluate((e) => e.id || e.name); r.was = await val(b); if (/number|text/.test(await b.getAttribute('type'))) await b.fill('7'); else await b.click(); r.changed = await val(b); await p.locator('nav a, aside a').filter({hasText: /Users & Roles/}).first().click(); await sleep(1500); await idle(p); r.at = rel(p.url()); r.dialog = await dlg(); r.asked = take(); await p.goBack(); await sleep(1200); await idle(p); for (const x of tabs) if (!(await p.locator('main input[type=number]:visible').count())) await (x.startsWith('#') ? p.locator(x).first() : p.getByRole('tab', {name: x, exact: true})).click().catch(() => {}); await sleep(700); r.backShowsChange = (await val(b)) === r.changed; await snap(p, `leave-back-${k}`); b = await go(); r.again = await val(b); r.kept = r.again !== r.was; } });
    },
    async french(app, F, S, t) {
        const people = [['m', 'manager'], ['s', 'sectionEditor']];
        await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA']}, users: people.map(([k, r]) => ({username: `${t}${k}`, roles: [r]}))});
        for (const l of ['fr_CA', 'en']) await S.step(l, async () => { const p = await S.page(l); await signIn(p, `${t}m`); await languageRead(app, p, t, l, F, 'french'); });
    },
    async names(app, F, S, t) {
        await app.api.createContext({tag: t, context: {supportedLocales: ['en', 'fr_CA']}, users: [{username: `${t}m`, roles: ['manager']}]});
        const p = await S.page(); await signIn(p, `${t}m`); await gotoRoles(p, app, t); const cdp = await p.context().newCDPSession(p);
        const axNames = async (sel) => { const {root} = await cdp.send('DOM.getDocument', {depth: 0}); const {nodeIds} = await cdp.send('DOM.querySelectorAll', {nodeId: root.nodeId, selector: sel}); const out = {}; for (const nodeId of nodeIds) { const {nodes} = await cdp.send('Accessibility.getPartialAXTree', {nodeId, fetchRelatives: false}); const n = nodes[0]; const k = `${n.role && n.role.value} "${(n.name && n.name.value) || ''}"`; out[k] = (out[k] || 0) + 1; } return out; };
        await S.step('list', async () => { F.boxes = await axNames('#roleGridContainer tbody tr.gridRow input[type=checkbox]'); F.headings = await grid(p).locator('thead th').evaluateAll((e) => e.map((x) => `${x.innerText.trim()} scope=${x.getAttribute('scope')}`)); F.cells = await grid(p).locator('tbody tr.gridRow').first().evaluate((tr) => [...tr.children].map((x) => `${x.tagName} role=${x.getAttribute('role')} scope=${x.getAttribute('scope')}`)); F.arrow = await axNames('#roleGridContainer tbody tr.gridRow a.show_extras'); F.aria = flat(await grid(p).locator('tbody tr.gridRow').nth(2).ariaSnapshot(), 600); });
        await S.step('keyboard', async () => { const o = F.keyboard = {}; const name = 'Author'; const b = rowOf(p, name).locator('input[type=checkbox]').first(); o.before = (await read(p)).rows.find((r) => r.name === name).boxes; await rowOf(p, name).locator('a.show_extras').focus(); let n = 0; do { await p.keyboard.press('Tab'); n++; } while (n < 6 && !(await b.evaluate((e) => e === document.activeElement))); o.tabs = n; o.focused = await b.evaluate((e) => e === document.activeElement); const w = p.waitForResponse((r) => /assign-stage/.test(r.url()), {timeout: 6000}).catch(() => null); await p.keyboard.press('Space'); const r = await w; await settle(p); o.space = r && r.status(); o.after = (await read(p)).rows.find((x) => x.name === name).boxes; await gotoRoles(p, app, t); o.reload = (await read(p)).rows.find((x) => x.name === name).boxes; });
        await S.step('other lists', async () => { await p.goto('about:blank'); await p.goto(url(app, t, '/management/settings/website')); await idle(p); await p.locator('#setup-button').first().click(); await p.locator('#languages-button').first().click(); await p.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: T}); await idle(p); await snap(p, 'names-languages'); F.languages = {cols: (await p.locator('#languageGridContainer thead th').allInnerTexts()).map((x) => flat(x)), boxes: await axNames('#languageGridContainer tbody input')};
            await p.locator('#plugins-button').first().click(); await p.locator('#pluginGridContainer tr.gridRow').first().waitFor({timeout: 60000}); await idle(p); await snap(p, 'names-plugins'); F.plugins = await axNames('#pluginGridContainer tbody input[type=checkbox]'); });
    },
    async spanish(app, F, S, t) {
        if (app.name !== 'ops') return;
        await app.api.createContext({tag: t, users: [{username: `${t}m`, roles: ['manager']}, {username: `${t}s`, roles: ['sectionEditor']}]});
        const own = await ownServer(app); const A = own.app; const b = await launch(A); const p = b.page;
        try {
            await signIn(p, 'admin'); await p.goto(A.url('/index.php/index/en/admin/settings')); await idle(p); await p.locator('#setup-button').first().click().catch(() => {}); await p.locator('#languages-button').locator('visible=true').first().click(); await p.locator('#languageGridContainer tr.gridRow').first().waitFor({timeout: T}); await idle(p); await p.locator('#languageGridContainer a').filter({hasText: 'Install Locale'}).first().click(); const f = p.locator('form#installLanguageForm'); await f.waitFor({timeout: T}); await idle(p); await f.locator('input[type=checkbox][value="es"]').check();
            const done = p.waitForResponse((r) => /install-locale|InstallLocale/.test(r.url()) && r.request().method() === 'POST', {timeout: 300000}); await f.getByRole('button', {name: 'Save', exact: true}).click(); F.install = (await done).status(); await idle(p); await sleep(1500); F.site = sql(A, 'select installed_locales, supported_locales from site');
            await signIn(p, `${t}m`, {contextPath: t}); await p.goto(A.url(`/index.php/${t}/en/management/settings/website`)); await idle(p); await p.locator('#setup-button').first().click(); await p.locator('#languages-button').first().click(); const box = p.locator('#languageGridContainer input[id^="select-cell-es-uiLocale"]').first(); await box.waitFor({timeout: T}); await idle(p); const w = p.waitForResponse((r) => /save-language-setting|saveLanguageSetting/.test(r.url()), {timeout: 20000}).catch(() => null); await box.click(); F.ticked = ((await w) || {status: () => null}).status(); await idle(p); await sleep(800);
            await languageRead(A, p, t, 'es', F, 'spanish');
        } finally { await b.close(); own.close(); }
    },
};
/** The list, its filter, the window's level list, "Users" and Statistics › Users in one interface language. */
async function languageRead(app, p, c, l, F, label) {
    const o = F[l] = {}; await gotoRoles(p, app, c, l); const g = await read(p); Object.assign(o, {cols: g.cols, header: g.header, count: g.count, rows: g.rows.map((r) => `${r.name} | ${r.level}`)}); await snap(p, `${label}-${l}-list`, true);
    await openFilters(p); o.filters = await filtersForm(p).evaluate((f) => ({labels: [...f.querySelectorAll('label')].map((x) => x.innerText.trim()), stage: [...f.querySelectorAll('[name=selectedStageId] option')].map((x) => x.text.trim()), level: [...f.querySelectorAll('[name=selectedRoleId] option')].map((x) => x.text.trim())})); const f = await openCreate(p); o.windowLevels = f.levels; await snap(p, `${label}-${l}-window`); await cancel(p);
    await p.goto('about:blank'); await p.goto(url(app, c, ACCESS, l)); await idle(p); const rows = p.locator('main table:visible').last().locator('tbody tr'); await rows.first().waitFor({timeout: T}); await idle(p); o.users = (await rows.allInnerTexts()).map((x) => flat(x, 200)); await snap(p, `${label}-${l}-users`);
    await p.goto(url(app, c, '/stats/users/users', l)); await idle(p); await sleep(1500); o.stats = flat(await p.locator('main').first().innerText(), 900); await snap(p, `${label}-${l}-stats`);
}

forEachApp(async (app) => {
    const want = (process.env.PART || Object.keys(PARTS).filter((k) => k !== 'spanish').join(',')).split(',');
    for (const part of want) {
        if (!PARTS[part]) throw new Error(`PART= one of ${Object.keys(PARTS).join(', ')}`);
        const t = tag('u54vk1'), F = {part, app: app.name, run: RUN, t, errors: []}, open = {}; let last = null;
        const save = () => record(`k1-${part}`, F);
        const S = {
            page: async (k = 'main') => { if (!open[k]) { open[k] = await launch(app); open[k].page.setDefaultTimeout(T); } last = open[k].page; return last; },
            step: async (name, fn) => { const from = Date.now(); try { await fn(); } catch (e) { F.errors.push({step: name, error: flat(e.stack, 700)}); console.log(`[k1 ${app.name} ${part}] FAILED ${name}: ${flat(e.message, 300)}`); if (last) await snap(last, `err-${part}-${name.replace(/\W/g, '')}`, true).catch(() => {}); } console.log(`[k1 ${app.name} ${part}] ${name} ${Math.round((Date.now() - from) / 1000)} s`); save(); },
        };
        await S.step('part', () => PARTS[part](app, F, S, t));
        for (const b of Object.values(open)) await b.close().catch(() => {});
    }
});
