// U53 on stable-3_5_0, claim check, chunk K1: who opens Settings › Users & Roles, the "Current Users" list, its search,
// paging and row menu, and the list in French. Spec: Purpose, Actors (the gate, reach, "Open the list", "Login As"),
// Fields (the list), Rules 1–7, 25, Cross-feature (roles, ORCID, Notify, profile, languages); register A3, A4, A12, A18,
// A20, OPS1, retired A5, A11, A22; open questions td16, td17, td22, td23. One script, no other file to run; every part
// seeds its own scratch contexts (tag u53vk1…) and changes nothing site-wide (publicknowledge is only read).
//
// PART=… (default all, in this order):
//   open      every roster level at both addresses, from the side menu, signed out; a scratch journal's manager, Editor and
//             Production editor (OJS, OMP); an Editor whose role lost "Permit changes to Settings"
//   reader    td1: the Site Administrator left with Reader alone, at both addresses, the error window, tabs, side menu
//   list      the fields: names, both icons and what a screen reader gets, roles per line, dates, order, count, who is absent
//   reach     each viewer's menu on every row: manager of one journal, of two, Editor, Production editor, Site Administrator
//   search    td17 (keys, Enter, ×, page 2, arrow key, Tab, text put in by mouse), every field of Rule 6b, Rule 6c, A4
//   paging    25 accounts, 31 accounts with "Items per page" 3, the page buttons, French on the same list (a two-language context)
//   menu      td16: a 600 px window, the last row's menu, scrolling, Tab, Shift+Tab, Escape, a click elsewhere, the keyboard
//   norole    td22 and Rule 3: "Remove User", two managers on one member, a user ending their own last role; "Merge user",
//             the wizard's "Users" grid (A3)
//   dated     td23, Rule 3a, A18, A20: roles to come (invitations), roles ending later (Users XML, OJS and OMP), the row,
//             the menu, the roles page, "Disable User", the masthead; the wizard grid's "Remove" on a role ending later
//   tabs      Rule 1: the tabs with and without bulk email; an unsaved change on three tabs, kept and lost
//   french    Rule 25, OPS1, the session's language afterwards (publicknowledge, read)
//   older     Purpose: the wizard's "Users" grid, an account made and given a role there; managers kept out
//   created   a journal made on "Create Journal": its list, tabs, the Site Administrator's row and roles page
//
// Run (per app and part; twice, PROBE_RUN=s1 then s2; bin/par.sh takes them side by side):
//   PKP_E2E_LINE=stable-3_5_0 PART=open PROBE_RUN=s1 PROBE_FEATURE=U53-stable-3_5_0 PROBE_AGENT=ccK1 bin/app-lock.sh shared ojs -- \
//     node bin/probe.js ojs lines/stable-3_5_0/shared/playwright/checks/U53-stable-3_5_0/K1/k1.js
// Facts: k1-<part>-<run>-<app>.json; snapshots <part>-<label>-<run>-<app>.json. Records, asserts nothing.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, outFile, axExposure, rawKeys} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 's0';
const T = 30_000;
const flat = (s, n = 600) => (s == null ? null : String(s).replace(/\s+/g, ' ').trim().slice(0, n));
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '').replace(/key=[^&#]+/, 'key=…');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const today = () => new Date().toISOString().slice(0, 10);
const FUTURE = `${new Date().getUTCFullYear() + 1}-06-01`; // 2027-06-01 in the runs of 2026-12-31
const LINE = path.resolve(__dirname, '../../../../..');

const W = {
    ojs: {mgr: 'Journal manager', se: 'Section editor', create: 'Create Journal', acr: 'OJS', ended: ['designer', 'Designer'], other: ['indexer', 'Indexer']},
    omp: {mgr: 'Press manager', se: 'Series editor', create: 'Create Press', acr: 'OMP', ended: ['designer', 'Designer'], other: ['indexer', 'Indexer']},
    ops: {mgr: 'Preprint Server manager', se: 'Moderator', create: 'Create Server', acr: 'OPS', ended: ['editorialBoardMember', 'Editorial Board Member'], other: ['sectionEditor', 'Moderator']},
};

// ---- the list ------------------------------------------------------------------------------------------------------
const usersTable = (page) => page.getByRole('table', {name: /^(Current Users|Utilisateurs-trices actuels-elles) \(/});
const rowOf = (page, text) => usersTable(page).locator('tbody tr').filter({hasText: text}).first();
const box = (page) => page.getByRole('searchbox').first();
const items = (page) => page.getByRole('menuitem');
const pager = (page) => page.getByRole('navigation', {name: /^(View additional pages|Parcourir les pages)/});

async function snap(page, name, png = false) {
    const s = await screen(page).catch((e) => ({url: page.url(), text: {}, aria: {}, notices: [], screenError: flat(e.message, 300)}));
    record(name, s);
    if (png) await shot(page, name, {viewport: true}).catch(() => {});
    return s;
}
async function listReady(page) {
    await usersTable(page).waitFor({timeout: T});
    await usersTable(page).locator('tbody tr').first().waitFor({timeout: T});
    await idle(page);
}
async function gotoList(page, ctx, loc_ = '/en') {
    await page.goto(`/index.php/${ctx}${loc_}/management/settings/access`);
    await listReady(page);
}
/** Heading, columns, rows (one entry per printed line of a cell), the line under the list, the page buttons. */
async function readList(page) {
    return {
        heading: flat(await page.getByRole('heading', {name: /^(Current Users|Utilisateurs-trices actuels-elles)/}).first().innerText().catch(() => null)),
        ...(await usersTable(page).evaluate((tb) => {
            const f = (s) => (s || '').replace(/\s+/g, ' ').trim();
            const lines = (td) => (td ? [...td.children].map((d) => f(d.textContent)).filter(Boolean) : []);
            return {
                heads: [...tb.querySelectorAll('thead th')].map((h) => f(h.textContent)),
                rows: [...tb.querySelectorAll('tbody tr')].map((tr) => { const c = [...tr.querySelectorAll('td')]; return {name: f(c[0]?.innerText), email: f(c[1]?.innerText), roles: lines(c[2]), dates: lines(c[3]), affiliation: f(c[4]?.innerText), icons: c[0] ? [...c[0].querySelectorAll('.pkpIcon--inline')].map((i) => (/text-negative/.test(i.className) ? 'disabled' : 'orcid')) : [], button: tr.querySelector('button')?.getAttribute('aria-label') || null}; }),
            };
        }).catch((e) => ({error: flat(e.message, 200)}))),
        under: await under(page),
        buttons: (await pager(page).count()) ? await pager(page).last().locator('button').evaluateAll((bs) => bs.map((b) => `${(b.innerText || '').trim()} <${b.getAttribute('aria-label') || ''}>${b.disabled ? ' off' : ''}${b.getAttribute('aria-current') ? ' current' : ''}`)) : [],
    };
}
const under = async (page) => { const t = await page.locator('main').innerText().catch(() => ''); return flat((t.match(/(Showing|Résultats)[^\n]*(\n[^\n]*(of|de)[^\n]*)?/) || [null])[0], 80); };
const brief = async (page) => { const L = await readList(page); return {heading: L.heading, rows: L.rows && L.rows.length, first: L.rows && L.rows[0] && L.rows[0].name, under: L.under, box: await box(page).inputValue().catch(() => null), x: await page.getByRole('button', {name: 'Clear search phrase'}).count()}; };
const find = (L, email) => (L.rows || []).find((r) => r.email === email) || null;

async function closeMenu(page) {
    for (let i = 0; i < 3 && (await items(page).count()); i++) {
        await page.keyboard.press('Escape'); await sleep(250);
        if (await items(page).count()) { await page.locator('main h1').first().click(); await sleep(250); }
    }
}
async function openMenu(page, text) {
    await closeMenu(page);
    await rowOf(page, text).getByRole('button').last().click();
    await items(page).first().waitFor({timeout: 10_000});
}
async function menuOf(page, text) {
    if (!(await rowOf(page, text).count())) return 'no row';
    await openMenu(page, text);
    const o = (await items(page).allInnerTexts()).map((x) => flat(x, 60));
    await closeMenu(page);
    return o;
}
async function pressMenu(page, text, item) {
    await openMenu(page, text);
    await page.getByRole('menuitem', {name: item, exact: true}).click();
}
/** The editorial side menu read from the DOM: group › entries. */
async function readNav(page) {
    const nav = page.getByRole('navigation', {name: /Site Navigation|Navigation/}).first();
    if (!(await nav.count().catch(() => 0))) return null;
    return nav.locator('[role="button"][aria-controls]').evaluateAll((els) => els.map((e) => {
        const r = document.getElementById(e.getAttribute('aria-controls') || '');
        const f = (x) => (x.getAttribute('aria-label') || x.textContent || '').replace(/\s+/g, ' ').trim();
        const kids = r ? [...r.querySelectorAll('[role="treeitem"]')].map(f) : [];
        return `${f(e)}${kids.length ? ` › ${kids.join(', ')}` : ''}`;
    })).catch(() => []);
}
/** What an address gave: denied page, login page, the list, an open window. */
async function landed(page, name) {
    await idle(page).catch(() => {});
    const s = await snap(page, name);
    const body = (await page.locator('body').innerText().catch(() => '')) || '';
    const d = page.getByRole('dialog').last();
    return {url: rel(page.url()), h1: (await page.locator('h1').allInnerTexts().catch(() => [])).map((x) => flat(x, 100)), denied: /does not have access to this operation/i.test(body), list: await page.locator('table').filter({hasText: '@'}).count(),
        tabs: await page.locator('[role="tab"]').allInnerTexts(), dialog: (await d.count()) ? flat(await d.innerText(), 300) : null, offers: /authorizationDenied/.test(page.url()) ? flat(body, 300) : undefined, notices: s.notices};
}
async function gridRows(scope) {
    return scope.locator('tr.gridRow').evaluateAll((rs) => rs.filter((r) => r.offsetParent !== null).map((r) => [...r.querySelectorAll('td')].map((c) => c.innerText.replace(/\s+/g, ' ').trim()).slice(0, 5).join(' | ')));
}
async function wizardUsers(page, id) {
    await page.goto(`/index.php/index/en/admin/wizard/${id}`);
    await page.locator('#users-button').first().click();
    await page.locator('tr.gridRow:visible').first().waitFor({timeout: T});
    await idle(page);
}

// ---- the roles page, invitations -----------------------------------------------------------------------------------
async function editPage(page, ctx, email) {
    await gotoList(page, ctx);
    await pressMenu(page, email, 'Edit');
    await page.waitForURL(/management\/settings\/user\/\d+/, {timeout: T});
    await page.locator('main tbody tr').first().waitFor({timeout: T});
    await idle(page);
}
const roleRows = (page) => page.locator('main tbody tr').evaluateAll((rs) => rs.map((r) => { const f = (s) => (s || '').replace(/\s+/g, ' ').trim(); const c = [...r.cells]; return {role: f(c[0]?.innerText), start: f(c[1]?.innerText), end: f(c[2]?.innerText), last: f(c[c.length - 1]?.innerText), inputs: [...r.querySelectorAll('input')].map((i) => `${i.name}:${i.type}`)}; }));
async function removeRole(page, role, name) {
    const r = page.locator('main tbody tr').filter({has: page.locator('td:first-child', {hasText: new RegExp(`^\\s*${role}\\s*$`)})}).first();
    await r.getByRole('button', {name: 'Remove Role', exact: true}).click();
    const d = page.getByRole('dialog').last();
    await d.waitFor({timeout: T});
    const o = {dialog: flat(await d.innerText())};
    const b = d.getByRole('button', {name: 'Remove Role', exact: true});
    o.offered = await b.count();
    if (o.offered) { await b.click(); await sleep(1500); await idle(page).catch(() => {}); }
    const s = await snap(page, name);
    o.after = await roleRows(page).catch(() => null); o.dialogAfter = flat(s.text && s.text.dialog, 300); o.notices = s.notices;
    return o;
}
/** From the member's roles page: "Add Another Role", sent; the emailed accept link. */
async function inviteRole(app, page, ctx, email, role, start, name) {
    await editPage(page, ctx, email);
    await page.getByRole('button', {name: 'Add Another Role'}).click();
    const row = page.locator('main tbody tr').filter({has: page.locator('select[name="userGroupId"]')}).last();
    await row.waitFor({timeout: T});
    const o = {newRow: await row.evaluate((r) => ({inputs: [...r.querySelectorAll('input')].map((i) => `${i.name}:${i.type}`), cells: [...r.cells].map((c) => c.innerText.replace(/\s+/g, ' ').trim().slice(0, 60))}))};
    await row.locator('select[name="userGroupId"]').selectOption({label: role});
    await row.locator('input[name="dateStart"]').fill(start);
    const m = row.locator('select[name="masthead"]');
    if (await m.count()) await m.selectOption({label: 'Appear on the masthead'});
    await snap(page, `${name}-row`);
    const since = new Date(Date.now() - 1000);
    await page.locator('main').getByRole('button', {name: 'Save And Continue', exact: true}).click();
    await page.locator('input[name="subject"]').waitFor({timeout: T});
    await page.waitForFunction(() => document.querySelector('input[name="subject"]')?.value && window.tinymce?.get()?.some((e) => e.initialized && e.getContent()), null, {timeout: T});
    await idle(page);
    await page.locator('main').getByRole('button', {name: 'Invite user to the role', exact: true}).click();
    await page.getByRole('dialog').filter({hasText: 'Invitation Sent'}).waitFor({timeout: T});
    const mail = await app.mail.fullMessage((await app.mail.find({to: email, since, timeoutMs: 40_000})).ID);
    o.link = ((mail.HTML || '').match(/href=['"]([^'"]*\/invitation\/accept\?[^'"]+)['"]/i) || [])[1]?.replace(/&amp;/g, '&');
    return o;
}
async function accept(app, page, link, name) {
    await page.goto(link);
    const b = page.getByRole('button', {name: new RegExp(`^Accept And Continue to ${W[app.name].acr}`)});
    await b.waitFor({timeout: T}); await idle(page); await sleep(800);
    await b.click();
    await page.getByRole('dialog').last().waitFor({timeout: T});
    await idle(page);
    return flat((await snap(page, name)).text.dialog, 200);
}

// ---- Users XML (3.5's schema: show_title and the rest of a user_group) -----------------------------------------------
function usersXml(people) {
    const one = ({given, family, email, username, roles}) => `<user><givenname locale="en">${given}</givenname><familyname locale="en">${family}</familyname><email>${email}</email><username>${username}</username><password is_disabled="false" must_change="false"><value>${username}${username}</value></password><date_registered>2020-01-02 03:04:05</date_registered>${roles.map((r) => `<user_user_group><user_group_ref>${r.ref}</user_group_ref>${r.start ? `<date_start>${r.start} 00:00:00</date_start>` : ''}${r.end ? `<date_end>${r.end} 00:00:00</date_end>` : ''}<masthead>true</masthead></user_user_group>`).join('')}</user>\n`;
    return `<?xml version="1.0" encoding="UTF-8"?>\n<PKPUsers xmlns="http://pkp.sfu.ca" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://pkp.sfu.ca pkp-users.xsd">\n<user_groups><user_group><role_id>1048576</role_id><context_id>1</context_id><is_default>true</is_default><show_title>false</show_title><permit_self_registration>false</permit_self_registration><permit_metadata_edit>false</permit_metadata_edit><name locale="en">Reader</name><abbrev locale="en">Read</abbrev><stage_assignments></stage_assignments><masthead>false</masthead></user_group></user_groups>\n<users>\n${people.map(one).join('')}</users>\n</PKPUsers>\n`;
}

const PARTS = {
    async open(app, F, S, t) {
        const isOps = app.name === 'ops', PK = app.contextPath, p = await S.page();
        const both = async (who, ctx, key) => {
            const o = F[key] = {};
            await signIn(p, who, {contextPath: ctx});
            await p.goto(`/index.php/${ctx}/en/dashboard/${/author/.test(who) ? 'mySubmissions' : /reviewer/.test(who) ? 'reviewAssignments' : 'editorial'}`).catch(() => {});
            await idle(p).catch(() => {});
            o.nav = await readNav(p);
            for (const [k, a] of [['long', 'management/settings/access'], ['short', 'management/access']]) {
                const r = await p.goto(`/index.php/${ctx}/en/${a}`).catch(() => null);
                o[k] = {status: r && r.status(), ...(await landed(p, `open-${key}-${k}`))};
            }
            return o;
        };
        for (const who of ['admin', 'manager.maya', ...(isOps ? [] : ['editor.diana'])]) await S.step(who, () => both(who, PK, `pk-${who}`));
        await S.step('sideMenu', async () => {
            await signIn(p, 'manager.maya', {contextPath: PK});
            await p.goto(`/index.php/${PK}/en/dashboard/editorial`); await idle(p);
            const nav = p.getByRole('navigation', {name: 'Site Navigation'});
            await nav.locator('[role="button"][aria-controls]').filter({hasText: 'Settings'}).first().click();
            await nav.getByRole('link', {name: 'Users & Roles', exact: true}).click();
            await listReady(p);
            F.sideMenu = {url: rel(p.url()), h1: flat(await p.locator('main h1').first().innerText())};
        });
        for (const who of isOps ? ['sectioneditor.ana', 'assistant.rita', 'author.alex', 'reader.rosa'] : ['sectioneditor.ana', 'reviewer.julia', 'copyeditor.carla', 'assistant.rita', 'author.alex', 'reader.rosa']) await S.step(who, () => both(who, PK, `pk-${who}`));
        await S.step('signedOut', async () => {
            await signOut(p).catch(() => {});
            F.signedOut = {};
            for (const a of ['management/settings/access', 'management/access']) { await p.goto(`/index.php/${PK}/en/${a}`); F.signedOut[a] = await landed(p, `open-signedout-${a.replace(/\W/g, '')}`); }
        });
        await S.step('scratch', async () => {
            const sx = [['manager', 'mg'], ...(isOps ? [] : [['editor', 'ed'], ['productionEditor', 'pe']]), ['sectionEditor', 'sx']];
            await app.api.createContext({tag: t, users: sx.map(([r, k]) => ({username: `${t}${k}`, roles: [r]}))});
            for (const [r, k] of sx) await both(`${t}${k}`, t, `scratch-${r}`);
            await both('admin', t, 'scratch-admin');
        });
        if (!isOps) await S.step('permitOff', async () => {
            await app.api.createContext({tag: `${t}c`, roles: {editor: {permitSettings: false}}, users: [{username: `${t}ce`, roles: ['editor']}]});
            await both(`${t}ce`, `${t}c`, 'permitOff-editor');
        });
    },

    async reader(app, F, S, t) {
        const p = await S.page();
        await app.api.createContext({tag: t, users: [{username: 'admin', roles: ['reader']}]});
        await signIn(p, 'admin', {contextPath: t});
        await editPage(p, t, 'admin@mail.test');
        F.before = await roleRows(p);
        F.remove = await removeRole(p, W[app.name].mgr, 'reader-manager-ended');
        await signOut(p).catch(() => {});
        await signIn(p, 'admin', {contextPath: t});
        await p.goto(`/index.php/${t}/en/dashboard/editorial`).catch(() => {}); await idle(p).catch(() => {});
        F.navBefore = await readNav(p);
        for (const [k, a] of [['long', 'management/settings/access'], ['short', 'management/access']]) await S.step(k, async () => {
            const o = F[k] = {};
            const r = await p.goto(`/index.php/${t}/en/${a}`); await idle(p).catch(() => {}); await sleep(1500);
            Object.assign(o, {status: r && r.status(), ...(await landed(p, `reader-${k}`))});
            const ok = p.getByRole('dialog').getByRole('button', {name: 'OK', exact: true});
            if (!(await ok.count())) return;
            o.behind = (await p.locator('table tbody tr').filter({hasText: '@mail.test'}).allInnerTexts()).map((x) => flat(x, 160));
            await ok.first().click(); await sleep(900);
            o.list = await readList(p); o.nav = await readNav(p); o.menu = await menuOf(p, 'admin@mail.test');
            await snap(p, `reader-${k}-after-ok`);
            o.tabs = {};
            for (const name of ['Roles', 'Site Access Options', 'ORCID', 'Users']) {
                await p.getByRole('tab', {name, exact: true}).click(); await idle(p); await sleep(600);
                const s = await snap(p, `reader-${k}-tab-${name.replace(/\W/g, '')}`);
                o.tabs[name] = {main: flat(s.text.main, 260), dialog: flat(s.text.dialog, 200)};
                if (s.text.dialog) await ok.first().click().catch(() => {});
            }
            await box(p).click(); await p.keyboard.type('admin'); await sleep(900); await idle(p);
            o.search = await brief(p);
            const nav = p.getByRole('navigation', {name: 'Site Navigation'});
            await nav.getByRole('link', {name: 'Administration', exact: true}).click(); await idle(p); await sleep(800);
            o.administration = await landed(p, `reader-${k}-administration`);
            // every page of the side menu's "Settings", from this page each time
            o.settings = {};
            for (const name of [{ojs: 'Journal', omp: 'Press', ops: 'Server'}[app.name], 'Website', 'Workflow', 'Distribution', 'Users & Roles']) {
                await p.goto(`/index.php/${t}/en/${a}`); await idle(p); await sleep(1200);
                if (await ok.count()) { await ok.first().click(); await sleep(900); }
                const link = nav.getByRole('link', {name, exact: true});
                if (!await link.isVisible().catch(() => false)) { await nav.locator('[role="button"][aria-controls]').filter({hasText: 'Settings'}).first().click(); await sleep(700); }
                await link.click(); await idle(p); await sleep(900);
                const l = await landed(p, `reader-${k}-settings-${name.replace(/\W/g, '')}`); o.settings[name] = {url: l.url, h1: l.h1, dialog: l.dialog};
            }
        });
    },

    async list(app, F, S, t) {
        const isOps = app.name === 'ops', p = await S.page(), b = `${t}b`, m = (k) => `${t}${k}@mail.test`;
        const u = (k, roles, givenName, familyName, extra = {}) => ({username: `${t}${k}`, roles, givenName, familyName, ...extra});
        await app.api.createContext({tag: b, users: [u('y', ['author'], 'Yara', 'Twohomes'), u('z', ['reader'], 'Zeno', 'Onlyinb')]});
        await app.api.createContext({tag: t, users: [
            u('m', ['manager'], 'Mara', 'Manages'),
            u('w', ['sectionEditor'], 'Walter', 'Verified', {affiliation: 'Kestrel Institute', orcid: '0000-0002-7453-1916', orcidIsVerified: true}),
            u('v', ['author'], 'Vera', 'Unverified', {orcid: '0000-0003-1419-2405', orcidIsVerified: false}),
            u('d', ['author'], 'Dora', 'Disabled', {disabled: true}),
            u('do', ['author'], 'Dodo', 'Both', {disabled: true, orcid: '0000-0002-1694-233X', orcidIsVerified: true}),
            u('p', ['reader'], 'Pia', 'Pastauthor', {pastRoles: [{role: 'author'}]}),
            u('n', [], 'Nora', 'Endedonly', {pastRoles: [{role: 'author', dateStart: '2020-01-01', dateEnd: '2021-06-30'}]}),
            u('tr', ['author', 'reader', 'sectionEditor'], 'Tomas', 'Threeroles'),
            {username: `${t}y`, roles: ['reader']}]});
        await signIn(p, `${t}m`, {contextPath: t});
        await gotoList(p, t);
        const s = await snap(p, 'list-manager', true);
        F.manager = await readList(p);
        F.mainOrder = flat(s.text.main, 500);
        F.placeholder = await box(p).evaluate((i) => ({placeholder: i.placeholder, value: i.value, name: i.labels[0] && i.labels[0].innerText}));
        F.listedZ = F.manager.rows.some((r) => r.email === m('z'));
        F.names = {};
        for (const k of ['w', 'v', 'd', 'do', 'p']) F.names[k] = {aria: await rowOf(p, m(k)).locator('td').first().ariaSnapshot(), svg: await rowOf(p, m(k)).locator('td').first().locator('.pkpIcon--inline').evaluateAll((es) => es.map((e) => ({label: e.getAttribute('aria-label'), hidden: e.getAttribute('aria-hidden'), title: e.getAttribute('title'), color: getComputedStyle(e).color, svg: [...e.querySelectorAll('svg')].map((x) => [x.getAttribute('aria-label'), x.getAttribute('aria-hidden'), !!x.querySelector('title')])})))};
        await rowOf(p, m('do')).locator('td').first().evaluate((e) => { e.id = 'u53cell'; });
        F.axDisabledCell = await axExposure(p, '#u53cell').catch((e) => flat(e.message, 200));
        F.dates = await usersTable(p).locator('tbody tr').evaluateAll((rs) => rs.map((r) => [r.cells[1].innerText.trim(), r.cells[2].innerText.split('\n').map((x) => x.trim()), r.cells[3].innerText.split('\n').map((x) => x.trim())]));
        // account age against the order shown
        F.ids = sql(app, `select user_id, username from users where username = 'admin' or username like '${t}%' order by user_id`).split('\n');
        F.sweep = await p.locator('[role="tabpanel"]').evaluateAll((ps) => ps.filter((x) => x.offsetParent !== null).map((x) => ({buttons: [...x.querySelectorAll('button')].map((y) => y.getAttribute('aria-label') || y.innerText.trim()), links: [...x.querySelectorAll('a')].map((y) => y.innerText.trim())})));
        await signIn(p, 'admin', {contextPath: t});
        await gotoList(p, t);
        await snap(p, 'list-admin');
        F.admin = await readList(p);
        await S.step('adminRolesPage', async () => { await editPage(p, t, 'admin@mail.test'); await snap(p, 'list-admin-roles-page'); F.adminRolesPage = await roleRows(p); });
    },

    async reach(app, F, S, t) {
        const isOps = app.name === 'ops', p = await S.page(), b = `${t}b`, m = (k) => `${t}${k}@mail.test`;
        const u = (k, roles, extra = {}) => ({username: `${t}${k}`, roles, givenName: `G${k}`, familyName: `F${k}`, ...extra});
        await app.api.createContext({tag: b, users: [u('bm', [isOps ? 'manager' : 'editor']), u('out', ['author']), u('end', [], {pastRoles: [{role: 'author'}]}), u('dout', ['reader'])]});
        await app.api.createContext({tag: t, users: [u('m', ['manager']), ...(isOps ? [] : [u('ed', ['editor']), u('pe', ['productionEditor'])]), {username: `${t}bm`, roles: ['manager']},
            u('in', ['author']), u('dis', ['author'], {disabled: true}), u('past', [], {pastRoles: [{role: 'author'}]}), {username: `${t}out`, roles: ['author']}, {username: `${t}end`, roles: ['reader']}, {username: `${t}dout`, roles: ['reader']}]});
        const keys = ['m', ...(isOps ? [] : ['ed', 'pe']), 'bm', 'in', 'dis', 'past', 'out', 'end', 'dout'];
        for (const v of ['m', 'bm', ...(isOps ? [] : ['ed', 'pe']), 'admin']) await S.step(v, async () => {
            await signIn(p, v === 'admin' ? 'admin' : `${t}${v}`, {contextPath: t});
            await gotoList(p, t);
            const o = F[v] = {admin: await menuOf(p, 'admin@mail.test')};
            for (const k of keys) o[k] = await menuOf(p, m(k));
            await openMenu(p, m('in')); await snap(p, `reach-${v}-menu-open`, v === 'm'); await closeMenu(p);
            await pressMenu(p, m('in'), 'Login As');
            const d = p.getByRole('dialog').last(); await d.waitFor({timeout: T});
            o.loginAs = flat(await d.innerText());
            await d.getByRole('button', {name: 'Cancel', exact: true}).click(); await sleep(700);
            o.afterCancel = {url: rel(p.url()), dialogs: await p.getByRole('dialog').count()};
        });
    },

    async search(app, F, S, t) {
        const isOps = app.name === 'ops', p = await S.page(), w = W[app.name], m = (k) => `${t}${k}@mail.test`;
        const u = (k, roles, givenName, familyName, extra = {}) => ({username: `${t}${k}`, roles, givenName, familyName, ...extra});
        await app.api.createContext({tag: `${t}b`, users: [u('ro', [w.other[0]], 'Rollo', 'Elsewhere')]});
        await app.api.createContext({tag: t, users: [
            u('m', ['manager'], 'Mara', 'Manages'), ...(isOps ? [] : [u('ed', ['editor'], 'Edda', 'Leads')]),
            u('q1', ['author'], 'Quillon', 'Brightwater', {affiliation: 'Kestrel Institute'}), u('q2', ['author'], 'Marrowby', 'Stillwater', {email: `fennimore${t}@post.test`, orcid: '0000-0002-7453-1916', orcidIsVerified: false}),
            u('sp', ['author'], 'Sasha', 'Profilefields'), u('pa', ['reader'], 'Pascal', 'Endedrole', {pastRoles: [{role: w.ended[0]}]}), {username: `${t}ro`, roles: ['reader']},
            ...Array.from({length: 30}, (_, i) => u(`f${i + 1}`, ['reader'], `Page${String(i + 1).padStart(2, '0')}`, 'Filler'))]});
        const hits = [];
        p.on('request', (r) => { if (/\/api\/v1\/users\?/.test(r.url())) hits.push({at: Date.now(), q: decodeURIComponent((r.url().match(/searchPhrase=?([^&]*)/) || [])[1] || ''), page: (r.url().match(/[?&]page=(\d+)/) || [])[1]}); });
        const since = (n) => hits.slice(n).map((h) => `${h.q || '∅'} p${h.page}`);
        await S.step('profile', async () => {
            const {ProfilePage} = require(path.join(LINE, 'shared/playwright/pages/ProfilePage.js'));
            const q = await S.page('sp');
            await signIn(q, `${t}sp`, {contextPath: t});
            const pr = new ProfilePage(q, t);
            await pr.goto('identity'); await pr.preferredPublicName('en').fill('Ptolemaic Sasha'); await pr.save();
            await pr.open('public'); await pr.expectBioEditorReady(); await pr.bioEditorBody('en').click(); await q.keyboard.type('Xylographer by trade'); await pr.save();
            await pr.open('roles'); await pr.addInterest('Heliotropism'); await pr.save();
            await snap(q, 'search-profile-roles');
        });
        await signIn(p, `${t}m`, {contextPath: t});
        const x = p.getByRole('button', {name: 'Clear search phrase'});
        const page2 = async () => { await p.getByRole('button', {name: 'Go to Page 2', exact: true}).click(); await sleep(600); await idle(p); return brief(p); };
        await S.step('typing', async () => { // td17 (1), (2)
            await gotoList(p, t);
            const o = F.typing = {arrives: await brief(p)};
            await box(p).click(); await sleep(500);
            const n = hits.length; o.afterClick = since(n);
            for (const c of 'Quillo') await p.keyboard.press(c, {delay: 20});
            const last = Date.now();
            o.rightAfterLastKey = {heading: flat(await p.getByRole('heading', {name: /^Current Users/}).innerText()), x: await x.count()};
            for (let i = 0; i < 100 && !(await p.getByRole('heading', {name: 'Current Users (1)', exact: true}).count()); i++) await sleep(20);
            o.narrowedAfterMs = Date.now() - last; o.requests = since(n); o.requestAfterMs = hits.length > n ? hits[hits.length - 1].at - last : null;
            await idle(p); await snap(p, 'search-typed', true); o.narrowed = await brief(p);
            const n2 = hits.length; await p.keyboard.press('Enter'); await sleep(1200); await idle(p); o.enter = {...(await brief(p)), requests: since(n2)};
            o.xName = await x.evaluate((b) => ({text: b.innerText.trim(), aria: b.getAttribute('aria-label')}));
            const b1 = await box(p).boundingBox(), b2 = await x.boundingBox(); o.xAtEnd = {boxRight: Math.round(b1.x + b1.width), xRight: Math.round(b2.x + b2.width)};
            await x.click(); await sleep(700); await idle(p); await snap(p, 'search-cleared');
            o.cleared = {...(await brief(p)), focus: await p.evaluate(() => document.activeElement.type || document.activeElement.tagName)};
            await p.keyboard.type('Quillon'); await sleep(700); await idle(p);
            for (let i = 0; i < 7; i++) await p.keyboard.press('Backspace'); await sleep(800); await idle(p); o.backspaced = await brief(p);
            await p.keyboard.type('Quillon'); await sleep(700); await idle(p); await p.keyboard.press('Escape'); await sleep(700); await idle(p); o.escape = await brief(p);
            await p.reload(); await listReady(p); o.reload = await brief(p);
        });
        await S.step('fromPage2', async () => { // td17 (3), (4)
            const o = F.fromPage2 = {};
            await gotoList(p, t); o.page2 = await page2();
            await box(p).click(); await sleep(600); o.clickAlone = await brief(p);
            await p.keyboard.type('Filler', {delay: 30}); await sleep(800); await idle(p); await snap(p, 'search-from-page2'); o.typed = await brief(p);
            await gotoList(p, t); await page2(); await box(p).click(); let n = hits.length; await p.keyboard.press('ArrowLeft'); await sleep(900); await idle(p); await snap(p, 'search-page2-arrow'); o.arrowLeft = {...(await brief(p)), requests: since(n)};
            await gotoList(p, t); await page2(); await p.getByRole('button', {name: 'Invite to a role'}).focus(); n = hits.length;
            o.tabStops = []; for (let i = 0; i < 6; i++) { await p.keyboard.press('Tab'); const at = await p.evaluate(() => { const e = document.activeElement; return e.type === 'search' ? 'searchbox' : (e.getAttribute('aria-label') || e.innerText || e.tagName).trim().slice(0, 40); }); o.tabStops.push(at); if (at === 'searchbox') break; }
            await sleep(900); await idle(p); await snap(p, 'search-page2-tab'); o.tabInto = {...(await brief(p)), requests: since(n)};
            // out of the box again with Tab, on page 2: the key goes up on the next control
            await gotoList(p, t); await page2(); await box(p).click(); n = hits.length; await p.keyboard.press('Tab'); await sleep(900); await idle(p); o.tabOut = {...(await brief(p)), requests: since(n)};
            // narrowed list, its own second page, then an arrow key
            await gotoList(p, t); await box(p).click(); await p.keyboard.type('Filler'); await sleep(800); await idle(p); o.narrowedPage2 = await page2(); await box(p).click(); await p.keyboard.press('ArrowLeft'); await sleep(900); await idle(p); o.narrowedPage2Arrow = await brief(p);
        });
        await S.step('byMouse', async () => { // text that arrives with no key going up
            const o = F.byMouse = {};
            await gotoList(p, t); await box(p).click(); let n = hits.length; await p.keyboard.insertText('Quillon'); await sleep(1500); await idle(p); await snap(p, 'search-inserted'); o.inserted = {...(await brief(p)), requests: since(n)};
            await p.keyboard.press('Shift'); await sleep(900); await idle(p); o.thenAKey = await brief(p);
            await gotoList(p, t); const name = rowOf(p, m('q1')).locator('td').first().locator('span').first(); await name.scrollIntoViewIfNeeded(); const bb = await name.boundingBox();
            await p.mouse.dblclick(bb.x + 10, bb.y + bb.height / 2); o.selected = await p.evaluate(() => String(getSelection())); const to = await box(p).boundingBox(); n = hits.length;
            await p.mouse.move(bb.x + 10, bb.y + bb.height / 2); await p.mouse.down(); await p.mouse.move(bb.x + 30, bb.y - 20, {steps: 5}); await p.mouse.move(to.x + 100, to.y + to.height / 2, {steps: 10}); await p.mouse.up(); await sleep(1500); await idle(p);
            await snap(p, 'search-dragged'); o.dragged = {...(await brief(p)), requests: since(n)};
        });
        await S.step('fields', async () => { // Rule 6b, 6c, A4
            const o = F.fields = {};
            await gotoList(p, t);
            const run = async (phrase) => {
                await box(p).click(); await p.keyboard.press('ControlOrMeta+a'); await p.keyboard.type(phrase); await sleep(500); await idle(p); await sleep(200);
                const L = await readList(p);
                return {phrase, heading: L.heading, who: (L.rows || []).slice(0, 5).map((r) => `${r.name} [${(r.roles || []).join(', ')}]`), under: L.under};
            };
            const P = {username: `${t}q2`, usernameUpper: `${t}q2`.toUpperCase(), email: 'fennimore', given: 'uillo', givenCase: 'qUILLON', family: 'rightwat', preferred: 'Ptolemaic', affiliation: 'estrel', bio: 'Xylographer', orcid: '7453-1916', interest: 'eliotrop',
                endedRole: w.ended[1], otherJournalRole: w.other[1], roleHere: w.mgr, twoWordsOneAccount: 'Brightwater Kestrel', twoWordsAcrossFields: 'Quillon author', twoWordsTwoAccounts: 'Quillon Marrowby', spaces: '  Quillon  ', percent: '%', example: 'Journal editor', exampleWord: 'editor', frenchRoleName: {ojs: 'Directeur', omp: 'Gestionnaire', ops: '##default'}[app.name], startDate: today()};
            for (const [k, v] of Object.entries(P)) { o[k] = await run(v); if (['example', 'endedRole', 'otherJournalRole', 'twoWordsTwoAccounts'].includes(k)) await snap(p, `search-field-${k}`); }
            o.none = await run('zzqq'); await snap(p, 'search-none', true);
            o.noneBody = flat(await usersTable(p).locator('tbody').innerText()); o.noneButtons = await pager(p).count();
        });
        await loc(p, 'Users & Roles: the × in the search box', x);
        await loc(p, 'Users & Roles: page 2 of the list', p.getByRole('button', {name: 'Go to Page 2', exact: true}));
    },

    async paging(app, F, S, t) {
        const p = await S.page(), many = (n) => Array.from({length: n}, (_, i) => ({username: `${t}${n}n${i + 1}`, roles: ['reader'], givenName: `Page${String(i + 1).padStart(2, '0')}`, familyName: 'Filler'}));
        const mg = (k) => ({username: `${t}${k}m`, roles: ['manager']});
        await app.api.createContext({tag: `${t}x`, users: [mg('x'), ...many(23)]}); // 25 with admin
        await app.api.createContext({tag: t, itemsPerPage: 3, context: {supportedLocales: ['en', 'fr_CA']}, users: [mg('y'), {username: `${t}se`, roles: ['sectionEditor']}, ...many(28)]}); // 31
        await S.step('twentyFive', async () => { await signIn(p, `${t}xm`, {contextPath: `${t}x`}); await gotoList(p, `${t}x`); await snap(p, 'paging-25'); const L = await readList(p); F.twentyFive = {heading: L.heading, rows: L.rows.length, under: L.under, buttons: L.buttons}; });
        await S.step('thirtyOne', async () => {
            const o = F.thirtyOne = {};
            await signIn(p, `${t}ym`, {contextPath: t});
            await gotoList(p, t); await snap(p, 'paging-31-page1', true);
            const cut = async () => { const L = await readList(p); return {heading: L.heading, rows: L.rows.length, first: L.rows[0].name, last: L.rows[L.rows.length - 1].name, under: L.under, buttons: L.buttons}; };
            o.page1 = await cut();
            await p.getByRole('button', {name: 'Go to Page 2', exact: true}).click(); await sleep(600); await idle(p); await snap(p, 'paging-31-page2'); o.page2 = await cut();
            o.page2InvitationsPager = await pager(p).count();
            await pager(p).last().locator('button').first().click(); await sleep(600); await idle(p); o.previous = await cut();
            await pager(p).last().locator('button').last().click(); await sleep(600); await idle(p); o.next = await cut();
            await p.reload(); await listReady(p); o.reload = await cut();
            await p.goto(`/index.php/${t}/en/management/settings/website#setup/lists`); await idle(p); await sleep(600); o.itemsPerPage = await p.locator('input[name="itemsPerPage"]').first().inputValue().catch(() => null);
        });
        await S.step('french', async () => { // the page buttons in French on all three apps, and a new context's role names
            const o = F.french = {}; await gotoList(p, t, '/fr_CA'); await snap(p, 'paging-french', true); const L = await readList(p);
            Object.assign(o, {...L, rows: L.rows.length, roles: [...new Set(L.rows.flatMap((r) => r.roles))]}); o.lang = await p.locator('html').getAttribute('lang');
            await p.goto(`/index.php/${t}/en/management/settings/access`); await listReady(p);
        });
    },

    async menu(app, F, S, t) { // td16
        const p = await S.page(), m = (k) => `${t}${k}@mail.test`;
        await app.api.createContext({tag: t, users: [{username: `${t}m`, roles: ['manager']}, ...Array.from({length: 14}, (_, i) => ({username: `${t}n${i + 1}`, roles: ['reader'], givenName: `Row${String(i + 1).padStart(2, '0')}`, familyName: 'Filler'}))]});
        await signIn(p, `${t}m`, {contextPath: t});
        const lastRow = () => usersTable(p).locator('tbody tr').last(), btn = (r) => r.getByRole('button').last();
        const focus = () => p.evaluate(() => { const e = document.activeElement; const tr = e.closest && e.closest('tr'); return `${e.tagName}${e.getAttribute('role') ? `[${e.getAttribute('role')}]` : ''} "${(e.getAttribute('aria-label') || e.innerText || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"${tr && tr.cells[1] ? ` in the row of ${tr.cells[0].innerText.trim()}` : ''}`; });
        const geometry = async (r) => p.evaluate(([b]) => {
            const its = [...document.querySelectorAll('[role="menuitem"]')].map((e) => { const q = e.getBoundingClientRect(); const at = document.elementFromPoint(q.x + q.width / 2, q.y + q.height / 2); return {item: e.innerText.trim(), top: Math.round(q.top), bottom: Math.round(q.bottom), inWindow: q.top >= 0 && q.bottom <= innerHeight, hit: !!at && (e.contains(at) || at.contains(e))}; });
            const q = b.getBoundingClientRect(); const d = document.scrollingElement;
            return {window: innerHeight, button: {top: Math.round(q.top), bottom: Math.round(q.bottom)}, items: its, scroll: {y: Math.round(d.scrollTop), max: d.scrollHeight - innerHeight}};
        }, [await btn(r).elementHandle()]);
        const open = async (r) => { await btn(r).click(); await items(p).first().waitFor({timeout: 10_000}); await sleep(250); };
        await S.step('room', async () => { await gotoList(p, t); const r = rowOf(p, m('m')); await open(r); await snap(p, 'menu-room', true); F.room = {...(await geometry(r)), focus: await focus()}; });
        await S.step('lowWindow', async () => {
            const o = F.lowWindow = {};
            await p.setViewportSize({width: 1280, height: 600}); await gotoList(p, t);
            const r = lastRow();
            const place = (gap) => btn(r).evaluate((b, g) => { window.scrollBy(0, b.getBoundingClientRect().bottom - (innerHeight - g)); }, gap);
            await place(30); await sleep(300); o.before = await geometry(r);
            await open(r); await shot(p, 'menu-low-open', {viewport: true}); o.open = await geometry(r); await snap(p, 'menu-low');
            await p.mouse.move(500, 300); await p.mouse.wheel(0, 2000); await sleep(500); o.stillOpen = await items(p).count(); o.scrolled = await geometry(r); await shot(p, 'menu-low-scrolled', {viewport: true});
            await closeMenu(p);
            // the page already scrolled to its end when the button is pressed
            await p.evaluate(() => window.scrollTo(0, 1e6)); await sleep(300); await open(r); o.atPageEnd = await geometry(r); await p.mouse.wheel(0, 2000); await sleep(400); o.atPageEndScrolled = await geometry(r); await shot(p, 'menu-low-page-end', {viewport: true}); await closeMenu(p);
            // the keyboard's way down an open menu that stands below the edge
            await place(30); await sleep(300); await btn(r).focus(); await p.keyboard.press('Enter'); await items(p).first().waitFor({timeout: 10_000}); o.byKeyFocus = await focus();
            await p.keyboard.press('End'); await sleep(400); o.byKeyEnd = await geometry(r); o.byKeyActive = await p.evaluate(() => { const e = document.activeElement; const id = e.getAttribute('aria-activedescendant'); return id ? document.getElementById(id)?.innerText.trim() : null; });
            await closeMenu(p); await p.setViewportSize({width: 1280, height: 900});
        });
        await S.step('keys', async () => {
            const o = F.keys = {};
            await gotoList(p, t);
            const r = rowOf(p, m('n3')), at = async () => ({items: await items(p).count(), focus: await focus()});
            await open(r); o.opened = await focus(); await p.keyboard.press('Tab'); await sleep(500); o.tab = await at(); await snap(p, 'menu-after-tab'); await p.keyboard.press('Tab'); await sleep(300); o.tabTwice = await at();
            await closeMenu(p); await open(r); await p.keyboard.press('Shift+Tab'); await sleep(500); o.shiftTab = await at();
            await closeMenu(p); await open(r); await p.keyboard.press('Escape'); await sleep(500); o.escape = await at();
            await closeMenu(p); await open(r); await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Tab'); await sleep(500); o.tabFromItem = await at();
            await closeMenu(p); await open(r); await p.locator('main h1').first().click(); await sleep(500); o.clickElsewhere = await at();
            await closeMenu(p); await open(r); await btn(r).click({force: true}); await sleep(500); o.buttonAgain = await at();
            await closeMenu(p); await open(r); await btn(rowOf(p, m('n9'))).click(); await sleep(500); o.anotherRow = {...(await at()), open: await p.locator('[role="menu"]').count()};
            await closeMenu(p); await open(lastRow()); await p.keyboard.press('Tab'); await sleep(500); o.tabLastRow = await at(); await p.keyboard.press('Tab'); await sleep(300); o.tabLastRowTwice = await at();
            // the same in a plain browser (the kit turns the page's transitions off)
            const plain = await require('@playwright/test').chromium.launch(); try {
                const c = await plain.newContext({baseURL: app.baseURL, viewport: {width: 1280, height: 900}, storageState: await p.context().storageState()}), g = await c.newPage(); await gotoList(g, t); const b = rowOf(g, m('n3')).getByRole('button').last(); o.plainTab = [];
                await b.click(); await items(g).first().waitFor(); await g.waitForTimeout(400); for (let i = 0; i < 3; i++) { await g.keyboard.press('Tab'); await g.waitForTimeout(600); o.plainTab.push(await g.evaluate(() => { const e = document.activeElement, tr = e.closest('tr'); return `${e.tagName} ${e.getAttribute('aria-label') || ''}${tr ? ` in the row of ${tr.cells[0].innerText.trim()}` : ''}`; })); }
            } finally { await plain.close(); }
            await closeMenu(p); o.buttonName = await btn(r).evaluate((b) => ({aria: b.getAttribute('aria-label'), haspopup: b.getAttribute('aria-haspopup'), expanded: b.getAttribute('aria-expanded')}));
        });
    },

    async norole(app, F, S, t) { // Rule 3, A3, td22
        const p = await S.page(), q = await S.page('second'), m = (k) => `${t}${k}@mail.test`;
        const u = (k, roles, givenName, familyName) => ({username: `${t}${k}`, roles, givenName, familyName});
        const ctx = await app.api.createContext({tag: t, users: [u('m', ['manager'], 'Mara', 'Manages'), u('m2', ['manager'], 'Milo', 'Second'), u('r', ['author'], 'Remy', 'Removed'), u('tw', ['author', 'reader'], 'Tilda', 'Tworoles'), u('se', ['reader'], 'Selma', 'Selfend'), u('la', ['author'], 'Lasse', 'Lastrole')]});
        await signIn(p, `${t}m`, {contextPath: t});
        const at = async (page, k) => { const L = await readList(page); return {heading: L.heading, row: find(L, m(k)), menu: await menuOf(page, m(k))}; };
        await S.step('removeUser', async () => {
            const o = F.removeUser = {}; await gotoList(p, t); o.before = await at(p, 'r');
            for (const b of ['Cancel', 'OK']) { await pressMenu(p, m('r'), 'Remove User'); const d = p.getByRole('dialog').last(); await d.waitFor({timeout: T}); o.dialog = flat(await d.innerText()); await d.getByRole('button', {name: b, exact: true}).click(); await sleep(1300); await idle(p); const s = await snap(p, `norole-remove-${b}`); o[b] = {...(await at(p, 'r')), dialog: s.text.dialog, notices: s.notices}; }
            await gotoList(p, t); o.reload = await at(p, 'r');
        });
        await S.step('lastRole', async () => { await editPage(p, t, m('la')); F.lastRole = await removeRole(p, 'Author', 'norole-last-role'); });
        await S.step('twoManagers', async () => {
            const o = F.twoManagers = {}; await signIn(q, `${t}m2`, {contextPath: t});
            await editPage(p, t, m('tw')); await editPage(q, t, m('tw')); o.firstSees = await roleRows(p);
            o.first = await removeRole(p, 'Reader', 'norole-first-manager'); o.secondStillSees = await roleRows(q); o.second = await removeRole(q, 'Author', 'norole-second-manager');
            await gotoList(q, t); await snap(q, 'norole-two-managers-list'); o.list = await at(q, 'tw');
        });
        await S.step('self', async () => {
            const o = F.self = {}; const {ProfilePage} = require(path.join(LINE, 'shared/playwright/pages/ProfilePage.js'));
            const v = await S.page('self'); await signIn(v, `${t}se`, {contextPath: t}); const pr = new ProfilePage(v, t); await pr.goto('roles');
            o.ticked = await pr.roleBox('Reader').isChecked(); await pr.roleBox('Reader').uncheck(); await pr.save(); await snap(v, 'norole-self-profile'); await pr.goto('roles'); o.afterReload = await pr.roleBox('Reader').isChecked();
            await gotoList(p, t); await snap(p, 'norole-self-list'); o.list = await at(p, 'se');
        });
        await S.step('mergeWindow', async () => {
            await gotoList(p, t); await pressMenu(p, m('la'), 'Merge user'); const d = p.getByRole('dialog').last(); await d.locator('tr.gridRow').first().waitFor({timeout: T}); await idle(p); await snap(p, 'norole-merge-window');
            F.mergeWindow = await gridRows(d);
        });
        await S.step('wizardGrid', async () => { await signIn(q, 'admin'); await wizardUsers(q, ctx.contextId); await snap(q, 'norole-wizard'); F.wizardGrid = await gridRows(q.locator('main')); });
        await S.step('search', async () => { await gotoList(p, t); await box(p).click(); await p.keyboard.type('Author'); await sleep(900); await idle(p); const L = await readList(p); F.searchAuthor = {heading: L.heading, names: L.rows.map((r) => `${r.name} [${r.roles.join(', ')}]`)}; });
    },

    async dated(app, F, S, t) { // td23, Rule 3a, A18, A20
        const isOps = app.name === 'ops', w = W[app.name], p = await S.page(), v = await S.page('visitor'), m = (k) => `${t}${k}@mail.test`;
        const u = (k, roles) => ({username: `${t}${k}`, roles, givenName: `Dated${k}`, familyName: `Fam${k}`});
        const ctx = await app.api.createContext({tag: t, users: [u('m', ['manager']), u('o', ['sectionEditor']), u('lat', ['reader']), u('bth', ['reader']), u('agn', ['reader', 'sectionEditor'])]});
        await signIn(p, `${t}m`, {contextPath: t});
        if (!isOps) await S.step('import', async () => {
            const one = (k, roles) => ({given: `Dated${k}`, family: `Fam${k}`, email: m(k), username: `${t}${k}`, roles});
            const file = outFile('dated-users.xml');
            fs.writeFileSync(file, usersXml([one('fen', [{ref: w.se, start: '2020-01-01', end: '2030-12-31'}]), one('ffe', [{ref: w.se, start: FUTURE, end: '2030-12-31'}]), one('two', [{ref: 'Reader', start: '2020-01-01'}, {ref: w.se, start: '2020-01-01', end: '2030-12-31'}]), one('fut', [{ref: w.se, start: FUTURE}]), one('pst', [{ref: w.se, start: '2020-01-01'}]), one('ipe', [{ref: w.se, start: '2020-01-01', end: '2021-06-30'}])]));
            await p.goto(`/index.php/${t}/en/management/importexport/plugin/UserImportExportPlugin`); await p.locator('#importXmlForm').waitFor({timeout: T}); await idle(p);
            await p.locator('#importXmlForm input[type=file]').first().setInputFiles(file);
            await p.waitForFunction(() => (document.querySelector('#importXmlForm #temporaryFileId') || {}).value, null, {timeout: T});
            const w8 = p.waitForResponse((r) => /UserImportExportPlugin\/import\?/.test(r.url()), {timeout: 90_000});
            await p.locator('#importXmlForm').getByRole('button', {name: 'Import Users'}).click(); const r = await w8; await sleep(1200); await idle(p); const s = await snap(p, 'dated-import');
            F.import = {status: r.status(), says: flat(s.text.main, 500)};
        });
        await S.step('tools', async () => { await p.goto(`/index.php/${t}/en/management/tools`).catch(() => {}); await idle(p).catch(() => {}); const s = await snap(p, 'dated-tools'); F.tools = {url: rel(p.url()), main: flat(s.text.main, 900)}; });
        await S.step('later', async () => { const i = await inviteRole(app, p, t, m('lat'), w.se, FUTURE, 'dated-later'); F.later = {newRow: i.newRow, said: await accept(app, v, i.link, 'dated-later-accepted')}; });
        await S.step('both', async () => { // td23 (1)
            const i = await inviteRole(app, p, t, m('bth'), 'Author', FUTURE, 'dated-both'); const o = F.both = {said: await accept(app, v, i.link, 'dated-both-accepted')};
            const {ProfilePage} = require(path.join(LINE, 'shared/playwright/pages/ProfilePage.js')); const q = await S.page('both'); await signIn(q, `${t}bth`, {contextPath: t}); const pr = new ProfilePage(q, t); await pr.goto('roles');
            o.before = await pr.roleBox('Author').isChecked(); await pr.roleBox('Author').check(); await pr.save(); await snap(q, 'dated-both-profile'); await pr.goto('roles'); o.after = await pr.roleBox('Author').isChecked();
        });
        await S.step('again', async () => { // td23 (2)
            await editPage(p, t, m('agn')); const o = F.again = {removed: await removeRole(p, w.se, 'dated-again-removed')}; const i = await inviteRole(app, p, t, m('agn'), w.se, today(), 'dated-again'); o.said = await accept(app, v, i.link, 'dated-again-accepted');
        });
        const keys = ['o', 'lat', 'bth', 'agn', ...(isOps ? [] : ['fen', 'ffe', 'two', 'fut', 'pst', 'ipe'])];
        for (const who of ['m', 'admin']) await S.step(`list-${who}`, async () => {
            if (who === 'admin') await signIn(p, 'admin', {contextPath: t});
            const o = F[`list-${who}`] = {}; await gotoList(p, t); await snap(p, `dated-list-${who}`, true); const L = await readList(p); o.heading = L.heading;
            for (const k of keys) o[k] = {row: find(L, m(k)) && {roles: find(L, m(k)).roles, dates: find(L, m(k)).dates}, menu: await menuOf(p, m(k))};
        });
        await S.step('disable', async () => {
            await signIn(p, `${t}m`, {contextPath: t}); await gotoList(p, t); F.disable = {};
            for (const k of ['bth', 'agn', ...(isOps ? [] : ['fen'])]) { await gotoList(p, t); await pressMenu(p, m(k), 'Disable User'); await p.locator('#userDisableForm').waitFor({timeout: T}); await idle(p); const s = await snap(p, `dated-disable-${k}`); F.disable[k] = flat((s.text.dialog || '').match(/Current Roles[^\n]*/) && (s.text.dialog.match(/Current Roles[^\n]*/) || [])[0]); await p.locator('#userDisableForm').getByRole('link', {name: 'Cancel', exact: true}).click(); await sleep(900); }
            const L = await (async () => { await gotoList(p, t); return readList(p); })(); F.disable.stillEnabled = ['bth', 'agn'].map((k) => find(L, m(k)).icons.includes('disabled'));
        });
        await S.step('rolesPages', async () => { F.rolesPages = {}; for (const k of keys) { await editPage(p, t, m(k)); await snap(p, `dated-roles-${k}`); F.rolesPages[k] = await roleRows(p); } });
        await S.step('about', async () => { F.about = {}; for (const a of ['editorialMasthead', 'editorialHistory']) { await v.goto(`/index.php/${t}/en/about/${a}`); await idle(v); const s = await snap(v, `dated-${a}`); const body = await v.locator('body').innerText(); F.about[a] = {listed: keys.filter((k) => body.includes(`Dated${k} Fam${k}`)), text: flat(s.text.main || body, 900)}; } });
        if (!isOps) await S.step('wizardRemove', async () => { // can the Site Administrator's older grid end a role before its date?
            const a = await S.page('admin'); await signIn(a, 'admin'); await wizardUsers(a, ctx.contextId); const o = F.wizardRemove = {}; const row = () => a.locator('main tr.gridRow').filter({hasText: m('fen')}).first();
            o.row = (await gridRows(a.locator('main'))).filter((x) => /Datedfen|Datedtwo|Datedffe/.test(x)); await row().locator('a.show_extras').click(); await sleep(500);
            const next = row().locator('xpath=following-sibling::tr[1]'); o.actions = (await next.locator('a').allInnerTexts()).map((x) => flat(x, 40)); const rm = next.locator('a').filter({hasText: /^\s*Remove\s*$/}); o.offered = await rm.count(); await snap(a, 'dated-wizard-row');
            if (!o.offered) return; await rm.click(); await sleep(900); const d = a.getByRole('dialog').last(); await d.waitFor({timeout: T}); o.dialog = flat(await d.innerText()); const r8 = a.waitForResponse((r) => /remove-user/.test(r.url()), {timeout: T}).catch(() => null); await d.getByRole('button', {name: 'OK', exact: true}).click(); const r = await r8; o.answer = r && `${r.status()} ${flat(await r.text(), 200)}`; await sleep(1200); await idle(a); const s = await snap(a, 'dated-wizard-removed'); o.notices = s.notices;
            await gotoList(p, t); o.listAfter = find(await readList(p), m('fen')); await editPage(p, t, m('fen')); o.rolesPageAfter = await roleRows(p); await v.goto(`/index.php/${t}/en/about/editorialMasthead`); await idle(v); o.mastheadAfter = (await v.locator('body').innerText()).includes('Datedfen Famfen');
        });
    },

    async tabs(app, F, S, t) { // Rule 1
        const p = await S.page(), asked = []; p.on('dialog', async (d) => { asked.push(`${d.type()}: ${d.message()}`); await d.accept().catch(() => {}); });
        await app.api.createContext({tag: `${t}n`, users: [{username: `${t}nm`, roles: ['manager']}]});
        await app.api.createContext({tag: t, bulkEmails: true, users: [{username: `${t}m`, roles: ['manager']}]});
        const names = async () => (await p.getByRole('tab').allInnerTexts()).map((x) => flat(x, 60));
        await S.step('without', async () => { await signIn(p, `${t}nm`, {contextPath: `${t}n`}); await gotoList(p, `${t}n`); await snap(p, 'tabs-without-bulk'); F.without = await names(); });
        await S.step('with', async () => { await signIn(p, `${t}m`, {contextPath: t}); await gotoList(p, t); const s = await snap(p, 'tabs-with-bulk'); F.with = await names(); F.usersTab = flat(s.text.main, 300);
            F.headings = {}; for (const n of F.with) { await p.getByRole('tab', {name: n, exact: true}).click(); await idle(p); await sleep(700); const x = await snap(p, `tabs-${n.replace(/\W/g, '')}`); F.headings[n] = flat(x.text.main, 500); } });
        const tabTo = async (n) => { await p.getByRole('tab', {name: n, exact: true}).click(); await idle(p); await sleep(500); };
        const fields = {
            'Site Access Options': {get: () => p.getByRole('checkbox', {name: /^Users must be registered and log in to view the/}).first().isChecked(), set: () => p.getByRole('checkbox', {name: /^Users must be registered and log in to view the/}).first().click()},
            ORCID: {get: () => p.getByRole('checkbox', {name: 'Enable ORCID functionality'}).isChecked(), set: () => p.getByRole('checkbox', {name: 'Enable ORCID functionality'}).click()},
            Notify: {get: () => p.locator('input[name="subject"]:visible').inputValue(), set: () => p.locator('input[name="subject"]:visible').fill('Unsent subject')},
        };
        for (const [n, f] of Object.entries(fields)) await S.step(`unsaved-${n}`, async () => {
            const o = F[`unsaved-${n}`] = {}; await p.goto(`/index.php/${t}/en/dashboard/editorial`); await idle(p); await gotoList(p, t); await tabTo(n); o.before = await f.get(); await f.set(); o.changed = await f.get(); const a = asked.length;
            await tabTo('Users'); o.onUsers = await usersTable(p).count(); await tabTo('Roles'); await tabTo(n); await snap(p, `tabs-back-${n.replace(/\W/g, '')}`); o.back = await f.get(); o.askedSwitching = asked.slice(a);
            const b = asked.length; await p.getByRole('navigation', {name: 'Site Navigation'}).getByRole('link', {name: 'DOIs', exact: true}).click(); await p.waitForURL(/dois/, {timeout: T}); await idle(p).catch(() => {}); o.left = rel(p.url()); o.askedLeaving = asked.slice(b); const s = await snap(p, `tabs-left-${n.replace(/\W/g, '')}`); o.dialogOnLeaving = s.text.dialog; o.notices = s.notices;
            await p.goBack().catch(() => {}); await listReady(p).catch(() => {}); await tabTo(n); o.afterBack = await f.get(); await gotoList(p, t); await tabTo(n); o.afterReturn = await f.get();
        });
        await S.step('searchKept', async () => { await gotoList(p, t); await box(p).click(); await p.keyboard.type('admin'); await sleep(900); await idle(p); const o = F.searchKept = {narrowed: await brief(p)}; await tabTo('Roles'); await tabTo('Users'); o.back = await brief(p); });
        await S.step('roleNames', async () => { await gotoList(p, t); await tabTo('Roles'); await p.locator('tr.gridRow:visible').first().waitFor({timeout: T}); F.roleNames = (await gridRows(p.locator('main'))).map((x) => x.split(' | ')[0]); });
    },

    async french(app, F, S) { // Rule 25, OPS1; publicknowledge, read only
        const p = await S.page(), PK = app.contextPath; await signIn(p, 'manager.maya', {contextPath: PK});
        const lang = () => p.locator('html').getAttribute('lang');
        await p.goto(`/index.php/${PK}/management/settings/access`); await listReady(p); F.startLang = await lang();
        await gotoList(p, PK, '/fr_CA'); const s = await snap(p, 'french-list', true); const L = await readList(p); F.list = {...L, rows: L.rows.map((r) => `${r.name} | ${r.roles.join(', ')}`)}; F.main = flat(s.text.main, 500);
        F.searchBox = await box(p).evaluate((i) => i.placeholder); F.tabs = await p.getByRole('tab').allInnerTexts(); F.rawKeys = await rawKeys(p, {scope: 'main'}).catch((e) => flat(e.message, 200));
        F.menu = await menuOf(p, 'reader.rosa@mail.test'); await box(p).click(); await p.keyboard.type('zzqq'); await sleep(900); await idle(p); const none = await readList(p); F.none = {heading: none.heading, body: flat(await usersTable(p).locator('tbody').innerText()), under: none.under, clear: await box(p).locator('xpath=ancestor::div[contains(@class,"pkpSearch")]').locator('button').innerText().catch(() => null)};
        const land = async (a) => { await p.goto(`/index.php/${PK}${a}`); await idle(p); await sleep(400); return {lang: await lang(), h1: flat(await p.locator('h1').first().innerText().catch(() => null), 80), nav: ((await readNav(p)) || []).slice(0, 2).map((x) => flat(x, 80))}; };
        F.nextNoLanguage = await land('/dashboard/editorial'); await snap(p, 'french-next-page'); F.nextOther = await land('/management/settings/website'); F.english = await land('/en/dashboard/editorial'); F.afterEnglish = await land('/management/settings/access');
        const q = await S.page('second'); await signIn(q, 'manager.maya', {contextPath: PK}); await q.goto(`/index.php/${PK}/management/settings/access`); await listReady(q); F.anotherSession = await q.locator('html').getAttribute('lang');
    },

    async older(app, F, S, t) { // Purpose
        const p = await S.page(), nu = `${t}nu`; await app.api.createContext({tag: t, users: [{username: `${t}m`, roles: ['manager']}, {username: `${t}a`, roles: ['author'], givenName: 'Ada', familyName: 'Author'}]});
        await signIn(p, 'admin'); await p.goto('/index.php/index/en/admin/contexts'); await idle(p);
        const row = p.locator('tr.gridRow').filter({hasText: t}).first(); await row.locator('a.show_extras').click(); await sleep(500); const strip = row.locator('xpath=following-sibling::tr[1]'); F.hostedActions = (await strip.locator('a').allInnerTexts()).map((x) => flat(x, 40)); await strip.getByRole('link', {name: /Settings wizard/i}).click(); await p.waitForURL(/admin\/wizard/, {timeout: T}); await idle(p); const wizard = rel(p.url()).replace(/#.*/, '');
        await p.locator('#users-button').first().click(); await p.locator('tr.gridRow:visible').first().waitFor({timeout: T}); await idle(p); await snap(p, 'older-grid'); F.grid = await gridRows(p.locator('main'));
        await S.step('add', async () => {
            await p.getByRole('link', {name: 'Add User', exact: true}).click(); const f = p.locator('form#userDetailsForm'); await f.waitFor({timeout: T}); await idle(p); await sleep(400);
            for (const [n, val] of [['givenName[en]', 'Nina'], ['familyName[en]', 'Directadd'], ['email', `${nu}@mail.test`], ['username', nu], ['password', `${nu}pw`], ['password2', `${nu}pw`]]) await f.locator(`input[name="${n}"]`).fill(val);
            await f.getByRole('button', {name: /^(OK|Save|Next)$/}).first().click(); const g = p.locator('form#userRoleForm'); await g.waitFor({timeout: T}); await idle(p); await sleep(400); await g.getByRole('checkbox', {name: 'Reader', exact: true}).first().check(); await snap(p, 'older-add-step2'); await g.getByRole('button', {name: /^(OK|Save)$/}).first().click(); await sleep(1500); await idle(p);
            F.addedGrid = (await gridRows(p.locator('main'))).filter((x) => x.includes(nu)); await gotoList(p, t); const L = await readList(p); F.addedList = find(L, `${nu}@mail.test`); F.invitations = flat(await p.getByRole('heading', {name: /^Invitations \(/}).innerText()); F.mails = await app.mail.count({to: `${nu}@mail.test`});
        });
        await S.step('managerKeptOut', async () => { F.kept = {}; await signIn(p, `${t}m`, {contextPath: t}); for (const a of ['/index.php/index/en/admin/contexts', wizard]) { await p.goto(a); F.kept[a] = await landed(p, `older-manager-${a.includes('wizard') ? 'wizard' : 'contexts'}`); } });
    },

    async created(app, F, S, t) {
        const p = await S.page(); await signIn(p, 'admin'); await p.goto('/index.php/index/en/admin/contexts'); await idle(p); await p.getByRole('link', {name: W[app.name].create, exact: true}).click(); await p.locator('[id^="context-name-control"]').first().waitFor({timeout: T}); await idle(p); await sleep(500);
        const f = p.locator('form').filter({has: p.locator('[id^="context-urlPath-control"]')}).first(); await f.locator('[id^="context-name-control"]').first().fill(`K1 made ${t}`); await f.locator('[id^="context-acronym-control"]').first().fill('KMC'); await f.locator('[id^="context-urlPath-control"]').fill(t); await f.locator('[id^="context-contactName-control"]').fill('Cora Create'); await f.locator('[id^="context-contactEmail-control"]').fill(`${t}@mail.test`); await f.locator('select[id^="context-country-control"]').selectOption('CA'); await f.locator('input[name="supportedLocales"][value="en"]').check(); await f.locator('input[name="primaryLocale"][value="en"]').check();
        const w8 = p.waitForResponse((r) => /\/api\/v1\/contexts/.test(r.url()) && r.request().method() === 'POST', {timeout: T}); await f.getByRole('button', {name: 'Save', exact: true}).click(); F.status = (await w8).status(); await sleep(2500); await idle(p);
        await gotoList(p, t); await snap(p, 'created-list'); F.list = await readList(p); F.tabs = await p.getByRole('tab').allInnerTexts(); F.menu = await menuOf(p, 'admin@mail.test'); await editPage(p, t, 'admin@mail.test'); await snap(p, 'created-admin-roles'); F.adminRoles = await roleRows(p);
    },
};

forEachApp(async (app) => {
    await app.api.bootstrapProbe(app.contextPath);
    const want = (process.env.PART || Object.keys(PARTS).join(',')).split(',');
    for (const part of want) {
        if (!PARTS[part]) throw new Error(`PART= one of ${Object.keys(PARTS).join(', ')}`);
        const t = tag('u53vk1'), F = {part, app: app.name, run: RUN, t, errors: []}, open = {};
        const save = () => record(`k1-${part}`, F);
        const S = {
            page: async (k = 'main') => { if (!open[k]) { open[k] = await launch(app); open[k].page.setDefaultTimeout(T); } return open[k].page; },
            step: async (name, fn) => { const from = Date.now(); try { await fn(); } catch (e) { F.errors.push({step: name, error: flat(e.stack, 700)}); console.log(`[k1 ${app.name} ${part}] FAILED ${name}: ${flat(e.message, 300)}`); const pg = Object.values(open).pop(); if (pg) await snap(pg.page, `err-${part}-${name.replace(/\W/g, '')}`, true).catch(() => {}); } console.log(`[k1 ${app.name} ${part}] ${name} ${Math.round((Date.now() - from) / 1000)} s`); save(); },
        };
        await S.step('part', () => PARTS[part](app, F, S, t));
        for (const b of Object.values(open)) await b.close().catch(() => {});
    }
});
