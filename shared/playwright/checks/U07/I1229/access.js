// U07 incidentals of 2026-12-29, claim check chunk IK4, on `main`: who opens the Settings pages, what they keep and say, and how a
// journal is reached. Spec docs/specs/U07-journal-identity-and-about-pages.md: Actors, Rules 1, 3, 4a, 5, 12, 22, A1, A2, A7, A8, OMP2.
// Run by i1229.js's header line. No assertions: the script records, the reader judges. Started from the 3.5 scripts IK4 and K3.
// PART= one or more of (comma separated, default all but `one`, in this order; `seed` writes outFile('access-state.json')):
//   seed      P: a manager, members of a "Desk manager" and a "Lead manager" role made at the manager level, one of both; Q: another
//             manager; X1 the administrator as Section editor alone, X3 as "Desk manager" alone (box unticked), X2 [OJS OMP] as
//             Production editor alone (admin's manager role ended by SQL); A a published item with a PDF {OJS OPS}; N to be closed
//   roles     P: the Roles list; "Create New Role" at the manager level on screen, its "Permit changes to Settings" box in the window
//             and on "Edit"; the box of the seeded roles; "Lead manager" ticked on screen
//   members   P: the side menu, every Settings address and the "Edit" links as each member
//   mastedit  not in the default: P's masthead not based on enrollments: "Edit" on it as three members, pressed
//   adminx    X1, X2, X3: the administrator's side menu, each "Settings" entry pressed, each address
//   adminann  the administrator as Section editor alone with announcements on: the entry pressed
//   rule4     Q: "Disable Submissions" ticked and saved, unticked and saved: the notice before and after a reload
//   rule5     Q: unsaved text and the way out: the side menu, the browser's Back, a reload
//   sidetabs  Q: a side tab under the first top tab and one under another, reloaded
//   pdf       A [OJS OPS]: the item's page and its PDF reader, footer logo and sidebar
//   closed    N: "Enable this journal …" unticked; signed out, then signed in from an About page as each level; then with the
//             "Users must be registered …" box ticked too
//   one       on the kit's ownServer(), a copy of the site: one enabled press, then two, then three with one of them not enabled
//             (never changes the shared site)
// Facts: access-facts-<run>-<app>.json; screens access-<label>-<run>-<app>.json / .png.
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, ownServer} = require('../../../probe');
const {LoginPage} = require('../../../pages/LoginPage.js');
const {RolesTab} = require('../../../pages/RolesConfigurationPages.js');
const {getPassword} = require('../../../data/users.js');

const RUN = process.env.PROBE_RUN || 'r0';
const ALL = ['seed', 'roles', 'members', 'adminx', 'adminann', 'rule4', 'rule5', 'sidetabs', 'pdf', 'closed'];
const PARTS = (process.env.PART || ALL.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
const on = (p) => PARTS.includes(p);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const SLUGS = ['context', 'website', 'workflow', 'distribution', 'access'];

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOmp = app.name === 'omp', isOps = app.name === 'ops';
    const PK = app.contextPath;
    const ctxWord = {ojs: 'Journal', omp: 'Press', ops: 'Server'}[app.name];
    const log = (...a) => console.log(`[access ${RUN} ${app.name}]`, new Date().toISOString().slice(11, 19), ...a);
    const fact = (k, v) => { record('access-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 200)); };
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const stateFile = outFile('access-state.json');
    await app.api.bootstrapProbe(PK);

    let st = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    if (on('seed') || !st) {
        const t = tag(`ik4a${RUN}`);
        const P = (s) => `${t}${s}`;
        const custom = [
            {key: 'kd', level: 'manager', name: 'Desk manager', abbrev: 'DM'},
            {key: 'kl', level: 'manager', name: 'Lead manager', abbrev: 'LM'},
        ];
        const users = [
            {username: P('pm'), roles: ['manager'], givenName: 'Pia', familyName: 'Manager'},
            {username: P('cd'), roles: ['kd'], givenName: 'Cody', familyName: 'Desk'},
            {username: P('cl'), roles: ['kl'], givenName: 'Cleo', familyName: 'Lead'}, {username: P('cb'), roles: ['kd', 'manager'], givenName: 'Bo', familyName: 'Both'},
            {username: P('pse'), roles: ['sectionEditor'], givenName: 'Sam', familyName: 'Section'},
            {username: P('prd'), roles: ['reader'], givenName: 'Rita', familyName: 'Reader'},
        ];
        if (!isOps) {
            users.push({username: P('ped'), roles: ['editor'], givenName: 'Ed', familyName: 'Nopermit'});
            users.push({username: P('ppe'), roles: ['productionEditor'], givenName: 'Pe', familyName: 'Production'});
            users.push({username: P('pdu'), roles: ['editor', 'productionEditor'], givenName: 'Dua', familyName: 'Both'});
        }
        const Pc = await app.api.createContext({tag: P('p'), context: {name: `IK4 P ${t}`, acronym: 'KPA', country: 'CA'}, customRoles: custom, users,
            enableAnnouncements: true, ...(isOps ? {} : {sidebar: ['informationblockplugin']})});
        const Q = await app.api.createContext({tag: P('q'), context: {name: `IK4 Q ${t}`, acronym: 'KQB', country: 'CA'},
            users: [{username: P('qm'), roles: ['manager'], givenName: 'Quin', familyName: 'Manager'}, {username: P('pm'), roles: ['manager']}],
            supportName: 'Q Support', supportEmail: `${t}qs@mail.test`});
        const mk = async (s, role, customRoles) => {
            const c = await app.api.createContext({tag: P(s), context: {name: `IK4 ${s} ${t}`, acronym: 'KX', country: 'CA'}, ...(customRoles ? {customRoles} : {}),
                users: [{username: 'admin', roles: [role]}]});
            sql(app, `update user_user_groups set date_end = now() - interval '1 day' where user_id = (select user_id from users where username='admin') and user_group_id in (select ug.user_group_id from user_groups ug join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'nameLocaleKey' where ug.context_id = ${Number(c.contextId)} and ug.role_id = 16 and s.setting_value = 'default.groups.name.manager')`);
            const roles = sql(app, `select ug.role_id || ' permit=' || ug.permit_settings || ' end=' || coalesce(uug.date_end::text, 'open') from user_user_groups uug join user_groups ug using (user_group_id) where uug.user_id = (select user_id from users where username='admin') and ug.context_id = ${Number(c.contextId)}`);
            return {path: P(s), id: c.contextId, roles};
        };
        const X1 = await mk('x1', 'sectionEditor');
        const X2 = isOps ? null : await mk('x2', 'productionEditor');
        const X3 = await mk('x3', 'kd', custom.slice(0, 1));
        await app.api.createContext({tag: P('n'), context: {name: `IK4 Nova ${t}`, acronym: 'KNN', country: 'CA'}, users: [['mgr', 'manager', 'Mona', 'Manager'], ['se', 'sectionEditor', 'Sam', 'Section'], ['au', 'author', 'Ada', 'Author'], ['rd', 'reader', 'Rita', 'Reader']].map(([k, r, g, f]) => ({username: P(`n${k}`), roles: [r], givenName: g, familyName: f}))});
        let item = null;
        if (!isOmp) {
            await app.api.createContext({tag: P('a'), context: {name: `IK4 Alpha ${t}`, acronym: 'KAL', country: 'CA'}, sections: [{title: isOps ? 'Preprints' : 'Articles', abbrev: isOps ? 'PRE' : 'ART'}], ...(isOjs ? {issues: [{volume: 1, number: 1, year: 2025, published: true}], sidebar: ['informationblockplugin']} : {sidebar: ['languagetoggleblockplugin']}), users: [{username: P('aau'), roles: ['author'], givenName: 'Ada', familyName: 'Author'}]}).catch((e) => { throw new Error(`context a: ${e.message}`); });
            item = (await app.api.createSubmission({tag: P('ai'), context: P('a'), submitter: P('aau'), title: `Public item ${t}`, published: true, ...(isOjs ? {decisions: ['skipExternalReview', 'sendToProduction'], issue: {volume: 1, number: 1, year: 2025}} : {}), galleys: [{label: 'PDF', file: isOps ? 'preprint.pdf' : 'article.pdf'}]})).submissionId;
        }
        st = {item, A: P('a'), N: P('n'), t, P: P('p'), Q: P('q'), X: {X1, ...(X2 ? {X2} : {}), X3}, ids: {P: Pc.contextId, Q: Q.contextId},
            u: Object.fromEntries(['pm', 'cd', 'cl', 'cb', 'pse', 'prd', 'ped', 'ppe', 'pdu', 'qm'].map((k) => [k, P(k)]))};
        fs.writeFileSync(stateFile, JSON.stringify(st, null, 2));
        fact('seed', st);
    }
    const U = st.u;

    if (on('one')) {
        const {table, id} = app.contextTables; const server = await ownServer(app); const own = server.app;
        try {
            const b = await launch(own); const g = b.page; const o = {}; const flatText = async () => ({url: rel(g.url()), h1: (await g.locator('h1').allInnerTexts()).map((x) => flat(x, 100)), main: flat(await g.locator('.pkp_structure_main').first().innerText().catch(() => g.locator('body').innerText()), 400)});
            const base = sql(own, `SELECT ${id} FROM ${table} WHERE path='${PK}'`).trim(); const others = [st.P, st.Q].map((p) => sql(own, `SELECT ${id} FROM ${table} WHERE path='${p}'`).trim());
            const look = async (k) => { const r = o[k] = {enabled: sql(own, `SELECT count(*) FROM ${table} WHERE enabled=1`).trim(), hosted: sql(own, `SELECT count(*) FROM ${table}`).trim()}; for (const [n, p] of [['site', '/index.php/index/en'], ['root', '/'], ['software', '/index.php/index/en/about/aboutThisPublishingSystem']]) { await g.goto(own.url(p)); await idle(g).catch(() => {}); r[n] = await flatText(); record(`access-one-${k}-${n}`, await screen(g)); }
                await g.goto(own.url('/index.php/index/en')); await idle(g).catch(() => {}); const l = g.locator('.pkp_brand_footer a'); if (await l.count()) { await l.first().click(); await g.waitForLoadState('load'); await idle(g).catch(() => {}); r.logoPressed = await flatText(); } };
            sql(own, `UPDATE ${table} SET enabled=0 WHERE ${id} <> ${base}`); await look('oneEnabled');
            sql(own, `UPDATE ${table} SET enabled=1 WHERE ${id} = ${others[0]}`); await look('twoEnabled');
            fact('one', o); await b.close();
        } finally { await server.close(); }
        if (PARTS.length === 1) return;
    }
    const {page, close} = await launch(app);
    page.setDefaultTimeout(12_000); page.setDefaultNavigationTimeout(90_000);
    // the text of an element that may be absent, without waiting for it
    const txt = async (sel, n = 300) => ((await page.locator(sel).count()) ? flat(await page.locator(sel).first().innerText().catch(() => ''), n) : null);
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push({t: Date.now(), type: d.type(), msg: d.message()}); await d.accept().catch(() => {}); });
    const since = (t0) => dialogs.filter((x) => x.t >= t0).map(({t, ...x}) => x);
    const as = async (u, ctx) => {
        if (!u) { await signOut(page).catch(() => {}); return; }
        await signIn(page, u, {contextPath: ctx}); await idle(page).catch(() => {});
    };
    const snap = async (name, extra = {}) => {
        let s;
        try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300)}; }
        record(`access-${name}`, {...s, ...extra});
        await shot(page, `access-${name}`).catch(() => {});
        return s;
    };
    const go = async (ctx, p) => { const r = await page.goto(cu(ctx, p)).catch(() => null); await idle(page).catch(() => {}); return r ? r.status() : null; };
    const nav = () => page.getByRole('navigation', {name: 'Site Navigation'});
    const readNav = async () => {
        if (!(await nav().count().catch(() => 0))) return null;
        return nav().locator('[role="button"][aria-controls]').evaluateAll((els) => els.map((e) => {
            const region = document.getElementById(e.getAttribute('aria-controls') || '');
            const items = region ? [...region.querySelectorAll('[role="treeitem"]')].map((li) => li.getAttribute('aria-label') || li.textContent.replace(/\s+/g, ' ').trim()) : [];
            return {label: e.getAttribute('aria-label') || e.textContent.replace(/\s+/g, ' ').trim(), items};
        }));
    };
    const settingsOf = (n) => { const g = (n || []).find((x) => x.label === 'Settings'); return g ? g.items : null; };
    const labels = (n) => (n || []).map((x) => x.label);
    const okError = async () => {
        const dlg = page.getByRole('dialog', {name: 'Error'});
        if (!(await dlg.count().catch(() => 0))) return null;
        const text = flat(await dlg.innerText().catch(() => ''), 300);
        await dlg.getByRole('button', {name: 'OK', exact: true}).click().catch(() => {});
        await dlg.waitFor({state: 'hidden', timeout: 5000}).catch(() => {});
        return text;
    };
    const what = async () => {
        const text = await page.locator('body').innerText().catch(() => '');
        const u = page.url();
        const h1 = (await page.locator('h1').allInnerTexts().catch(() => [])).map((x) => flat(x, 100)).filter(Boolean).join(' / ');
        const kind = /\/login(\?|$)/.test(u) ? 'LOGIN' : /The current role does not have access to this operation\./.test(text) ? 'DENIED' : /Access denied\./.test(text) ? 'ACCESS-DENIED' : /404 Not Found/i.test(text) ? '404' : `H1:${h1}`;
        return `${kind} ${rel(u)}`;
    };
    const editLinks = () => page.locator('a.cmp_edit_link').evaluateAll((as_) => as_.map((a) => `${a.innerText.replace(/\s+/g, ' ').trim()} -> ${a.getAttribute('href').replace(/^https?:\/\/[^/]+/, '')}`));
    const selected = () => page.locator('[role="tab"][aria-selected="true"]').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
    const tabBtn = (id) => page.locator(`[id="${id}-button"]`).first();
    const pressTab = async (id) => { await tabBtn(id).click(); await idle(page).catch(() => {}); await sleep(1200); };
    const pressSide = async (name) => {
        const link = nav().getByRole('link', {name, exact: true}).first();
        if (!(await link.isVisible().catch(() => false))) { await nav().getByRole('button', {name: 'Settings', exact: true}).first().click(); await sleep(400); }
        await link.click();
        await page.waitForLoadState('load').catch(() => {});
        await idle(page).catch(() => {}); await sleep(600);
    };
    /** A public page as data, `p` the browser (the signed-out one by default). */
    const facts = (p) => p.evaluate(() => {
        const txt = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
        const m = document.querySelector('.pkp_structure_main'); const pageBox = m && (m.querySelector('.page') || m);
        const logo = document.querySelector('.pkp_brand_footer a'); const edit = m && m.querySelector('a.cmp_edit_link');
        const kids = pageBox ? [...pageBox.children] : [];
        return {
            title: document.title, h1: [...document.querySelectorAll('h1')].map(txt).filter(Boolean), crumbs: txt(document.querySelector('.cmp_breadcrumbs')),
            order: kids.map((k) => `${k.tagName}${k.classList.contains('cmp_edit_link') ? '.edit' : ''}`).join(' '),
            edit: edit ? {text: txt(edit), href: edit.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''), target: edit.getAttribute('target')} : null,
            logo: logo ? {href: logo.getAttribute('href').replace(/^https?:\/\/[^/]+/, ''), alt: logo.querySelector('img') && logo.querySelector('img').alt, shown: !!logo.getClientRects().length} : null,
            blocks: [...document.querySelectorAll('.pkp_structure_sidebar .pkp_block')].map((b) => `${txt(b.querySelector('h2, .title'))}: ${[...b.querySelectorAll('a')].map(txt).join(' | ')}`),
            about: [...document.querySelectorAll('#navigationPrimary ul a')].map((a) => a.textContent.trim()),
            login: !!document.querySelector('input[name="username"]'),
            main: pageBox ? pageBox.innerText.trim().slice(0, 1200) : document.body.innerText.trim().slice(0, 400),
        };
    });
    async function visit(url, label, p = page) {
        const r = await p.goto(url).catch((e) => ({err: String(e.message).slice(0, 160)}));
        await idle(p).catch(() => {});
        const f = await facts(p).catch((e) => ({error: String(e.message).slice(0, 200)}));
        const out = {status: r && r.status ? r.status() : r, url: rel(p.url()), ...f};
        if (label) await snap(label, {facts: out});
        return out;
    }

    const aboutPaths = [['about', '/about'], ['history', '/about/editorialHistory'], ['contact', '/about/contact'], ['masthead', '/about/editorialMasthead'], ['privacy', '/about/privacy'], ['software', '/about/aboutThisPublishingSystem'],
        ['readers', '/information/readers'], ['authors', '/information/authors'], ['librarians', '/information/librarians']];
    const mceReady = async (id) => page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T});
    const mceGet = (id) => page.evaluate((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getContent() : null), id);
    const mceType = async (id, text) => {
        await mceReady(id);
        await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click();
        await page.keyboard.press('Control+a'); await page.keyboard.press('Delete');
        await page.keyboard.type(text); await sleep(300);
        return mceGet(id);
    };
    const saveForm = async (f) => {
        const w = page.waitForResponse((r) => /\/api\/v1\/contexts\//.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
        await f.getByRole('button', {name: 'Save', exact: true}).click();
        const resp = await w;
        const sent = resp ? resp.request().postData() : null;
        const saved = await f.locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false);
        return {status: resp ? resp.status() : null, saved, sentFields: sent ? [...new Set([...sent.matchAll(/(?:^|&)([^=&]+)=/g)].map((m) => decodeURIComponent(m[1]).replace(/\[.*$/, '')))].slice(0, 40) : null, errors: await f.locator('.pkpFieldError').allInnerTexts().catch(() => [])};
    };
    const panel = (id) => page.locator(`[id="${id}"] form`).first();
    const TITLE = '[id^="masthead-name-control"]';
    const notice = async () => ((await page.locator('main').innerText().catch(() => '')).match(/[^\n]*not accepting submissions[^\n]*/) || [null])[0];
    const step = async (name, fn) => {
        if (!on(name)) return;
        log(`part ${name} start`);
        try { await fn(); } catch (e) {
            fact(`${name}-ERROR`, {error: flat(e.stack || e.message, 1200), url: rel(page.url())});
            await snap(`err-${name}`);
        }
        await as(null);
        log(`part ${name} end`);
    };
    // every top tab with its side tabs, from the DOM; press: also the address each writes and what a reload opens
    const tabs = async (press) => {
        const read = () => page.locator('[role="tab"]').evaluateAll((els) => {
            const t = (e) => e.innerText.replace(/\s+/g, ' ').trim();
            const top = els.filter((e) => !e.parentElement.closest('[role="tabpanel"]'));
            return top.map((e) => {
                const p = document.getElementById(e.getAttribute('aria-controls'));
                const side = p ? [...p.querySelectorAll('[role="tab"]')].filter((x) => x.parentElement.closest('[role="tabpanel"]') === p) : [];
                return {id: e.id, text: t(e) || e.textContent.replace(/\s+/g, ' ').trim(), side: side.map((x) => ({id: x.id, text: x.textContent.replace(/\s+/g, ' ').trim()}))};
            });
        });
        const tree = await read();
        if (!press) return tree.map((x) => `${x.text}${x.side.length ? ' › ' + x.side.map((s) => s.text).join(', ') : ''}`);
        const base = page.url().replace(/#.*$/, '');
        const fresh = async () => { await page.goto('about:blank'); await page.goto(base); await idle(page).catch(() => {}); await sleep(500); };
        const out = [];
        for (const tt of tree) {
            const e = {top: tt.text};
            await fresh();
            await page.locator(`[id="${tt.id}"]`).first().click(); await idle(page).catch(() => {}); await sleep(1200);
            e.hash = new URL(page.url()).hash;
            await page.reload(); await idle(page).catch(() => {}); await sleep(800);
            e.reload = (await selected()).join(' > ');
            e.side = [];
            for (const s of tt.side) {
                await fresh();
                await page.locator(`[id="${tt.id}"]`).first().click(); await idle(page).catch(() => {}); await sleep(600);
                await page.locator(`[role="tabpanel"] [id="${s.id}"]`).first().click(); await idle(page).catch(() => {}); await sleep(1200);
                const hash = new URL(page.url()).hash, before = (await selected()).join(' > ');
                await page.reload(); await idle(page).catch(() => {}); await sleep(800);
                const reload = (await selected()).join(' > ');
                await page.goto('about:blank'); await page.goto(`${base}${hash}`); await idle(page).catch(() => {}); await sleep(800);
                const bookmark = (await selected()).join(' > ');
                await page.goto('about:blank'); await page.goto(`${base}#${tt.id.replace(/-button$/, '')}/${s.id.replace(/-button$/, '')}`); await idle(page).catch(() => {}); await sleep(800);
                e.side.push({tab: s.text, hash, before, reload, bookmark, bothNamed: (await selected()).join(' > ')});
            }
            out.push(e);
        }
        return out;
    };

    try {




        await step('roles', async () => {
            const o = {}; const stages = isOps ? ['Production'] : isOmp ? ['Submission', 'Internal Review', 'External Review', 'Copyediting', 'Production'] : ['Submission', 'Review', 'Copyediting', 'Production'];
            const LEVEL = {ojs: 'Journal Manager', omp: 'Press Manager', ops: 'Manager'}[app.name]; const BOX = 'Permit changes to Settings';
            await as(U.pm, st.P); const tab = new RolesTab(page, st.P, {stages}); await tab.goto(); await snap('roles-list'); o.rows = await tab.rows().allInnerTexts().then((l) => l.map((x) => flat(x, 80)));
            const state = async (w) => { const b = w.optionBox(BOX); return {checked: await b.isChecked(), disabled: await b.isDisabled(), level: await w.levelLabel()}; };
            let w = await tab.openCreate(); o.createArrives = await state(w); o.levels = await w.levelOptions(); await w.chooseLevel(LEVEL); o.createAtManager = await state(w); await w.nameBox().fill('Office Lead'); await w.abbrevBox().fill('OL'); await snap('roles-create'); o.createSave = (await w.save()).status(); await snap('roles-created');
            await tab.reload(); w = await tab.openEdit('Office Lead'); o.createdEdit = await state(w); await snap('roles-created-edit'); await w.cancel();
            const first = {ojs: 'Journal manager', omp: 'Press manager', ops: 'Preprint Server manager'}[app.name]; o.managerRowActions = await tab.rowActionLabels(first).catch((e) => flat(e.message, 200));
            if (!isOps) { await tab.reload(); w = await tab.openEdit(isOjs ? 'Journal editor' : 'Press editor'); o.editorEdit = await state(w); await w.cancel(); }
            await tab.reload(); w = await tab.openEdit('Desk manager'); o.deskEdit = await state(w); await w.cancel();
            await tab.reload(); w = await tab.openEdit('Lead manager'); o.leadEdit = await state(w); await w.optionBox(BOX).check(); o.leadSave = (await w.save()).status(); await tab.reload(); w = await tab.openEdit('Lead manager'); o.leadAfter = await state(w); await w.cancel();
            fact('roles', o);
        });

        // Actors rows 1-3 and 5, A2, Rule 3 (v4 leg 2): each manager-level member after "roles"
        await step('members', async () => {
            const o = {};
            for (const k of ['cd', 'cl', 'cb', ...(isOps ? [] : ['ped', 'ppe']), 'pse']) {
                const r = {settings: {}, edit: {}};
                await as(U[k], st.P);
                r.dash = await go(st.P, '/submissions'); r.error = await okError();
                const n = await readNav(); r.nav = labels(n); r.settingsGroup = settingsOf(n);
                await snap(`members-${k}-dashboard`);
                for (const s of [...SLUGS, 'announcements', 'institutions', `user/${1}`]) {
                    const code = await go(st.P, `/management/settings/${s}`);
                    await okError(); await snap(`members-${k}-${s.replace('/', '')}`);
                    r.settings[s] = `${code} ${await what()}`;
                }
                if (r.nav.includes('Announcements')) {
                    await go(st.P, '/submissions'); await okError();
                    const ann = nav().getByRole('link', {name: 'Announcements', exact: true}).first();
                    await ann.click(); await page.waitForLoadState('load'); await idle(page).catch(() => {});
                    r.announcementsPressed = await what();
                    await snap(`members-${k}-announcements-pressed`);
                }
                for (const [a, p] of aboutPaths) { await go(st.P, p); r.edit[a] = await editLinks(); }
                await go(st.P, '/about');
                const l = page.locator('a.cmp_edit_link').first();
                if (await l.count()) { await l.click(); await page.waitForLoadState('load'); await idle(page).catch(() => {}); r.editPressed = await what(); await snap(`members-${k}-edit-pressed`); }
                o[k] = r;
                await as(null);
            }
            fact('members', o);
        });


        // Actors row 1, A1: admin without the journal's own manager role
        await step('mastedit', async () => {
            const o = {}; const box = () => page.getByRole('checkbox', {name: /^Present a masthead based on user enrollments$/});
            const set = async (v) => { await as(U.cl, st.P); await go(st.P, '/management/settings/website#appearance/appearance-masthead'); await okError(); await box().waitFor({timeout: T}); await box().setChecked(v); await sleep(300); const f = page.locator('form').filter({has: box()}).first(); return saveForm(f); };
            const look = async (k) => { await as(U[k], st.P); await go(st.P, '/about/editorialMasthead'); await snap(`mastedit-${k}`); const e = page.locator('.pkp_structure_main a, main a').filter({hasText: /^\s*Edit/}); const r = {links: (await e.allInnerTexts()).map((x) => flat(x, 80))}; if (r.links.length) { await e.first().click(); await idle(page).catch(() => {}); r.pressed = await what(); } return r; };
            o.untick = await set(false); for (const k of ['cd', 'cl', 'pse']) o[k] = await look(k); o.tick = await set(true); o.cdTicked = await look('cd');
            fact('mastedit', o);
        });

        await step('adminx', async () => {
            const o = {};
            for (const [k, X] of Object.entries(st.X)) {
                const r = {roles: X.roles, pressed: {}, typed: {}, edit: {}};
                await as('admin', X.path);
                await go(X.path, '/submissions'); r.error = await okError();
                const n = await readNav(); r.nav = labels(n); r.settingsGroup = settingsOf(n);
                await snap(`adminx-${k}-dashboard`);
                for (const l of r.settingsGroup || []) {
                    await go(X.path, '/submissions'); await okError();
                    await pressSide(l); await snap(`adminx-${k}-${l.replace(/\W+/g, '')}`);
                    r.pressed[l] = await what();
                }
                for (const s of [...SLUGS, 'announcements', 'institutions']) { const c = await go(X.path, `/management/settings/${s}`); r.typed[s] = `${c} ${await what()}`; await snap(`adminx-${k}-typed-${s}`); }
                for (const [a, p] of aboutPaths) { await go(X.path, p); r.edit[a] = await editLinks(); }
                o[k] = r;
                await as(null);
            }
            fact('adminx', o);
        });

        // A1, Rule 3: the same administrator (a Section editor role alone) where announcements are on: the entry and the page
        await step('adminann', async () => {
            const o = {};
            const Y = tag(`ik4y${RUN}`);
            const c = await app.api.createContext({tag: Y, context: {name: `IK4 Y ${Y}`, acronym: 'KY', country: 'CA'}, enableAnnouncements: true, users: [{username: 'admin', roles: ['sectionEditor']}]});
            sql(app, `update user_user_groups set date_end = now() - interval '1 day' where user_id = (select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id = ${Number(c.contextId)} and role_id = 16)`);
            await as('admin', Y);
            await go(Y, '/submissions'); o.error = await okError(); o.nav = labels(await readNav()); await snap('adminann-dashboard');
            const l = nav().getByRole('link', {name: 'Announcements', exact: true}).first();
            if (await l.count()) { await l.click(); await page.waitForLoadState('load'); await idle(page).catch(() => {}); o.error2 = await okError(); o.pressed = await what(); await snap('adminann-pressed'); }
            fact('adminann', o);
        });



        // Rule 4a, A8: both ends of "Disable Submissions", read before and after a reload; every Settings page
        await step('rule4', async () => {
            const o = {};
            await as(U.qm, st.Q);
            const form = async () => { await go(st.Q, '/management/settings/workflow'); await pressTab('submission'); await pressTab('disableSubmissions'); return panel('disableSubmissions'); };
            let f = await form();
            await snap('rule4-before');
            o.before = await notice();
            await f.getByRole('checkbox', {name: 'Disable Submissions', exact: true}).check();
            o.disable = await saveForm(f);
            o.afterDisableSamePage = await notice(); await snap('rule4-disabled-same-page');
            await page.reload(); await idle(page).catch(() => {}); o.afterDisableReload = await notice();
            o.pages = {};
            for (const s of [...SLUGS, 'announcements', 'institutions']) {
                await go(st.Q, `/management/settings/${s}`); await snap(`rule4-on-${s}`); o.pages[s] = await notice();
                if (s === 'context') {
                    o.above = await page.evaluate(() => { const n = [...document.querySelectorAll('main .pkpNotification')].find((x) => /not accepting/.test(x.innerText)); const t = document.querySelector('main [role="tablist"]'); return n && t ? {noticeBottom: Math.round(n.getBoundingClientRect().bottom), tabsTop: Math.round(t.getBoundingClientRect().top), links: [...n.querySelectorAll('a')].map((a) => ({text: a.innerText, href: a.getAttribute('href')}))} : null; });
                    const l = page.locator('main .pkpNotification a').first();
                    if (await l.count()) { await l.click(); await page.waitForLoadState('load').catch(() => {}); await idle(page).catch(() => {}); await sleep(1000); o.linkOpens = `${await what()} [${(await selected()).join(' > ')}]`; await snap('rule4-link-pressed'); }
                }
            }
            f = await form();
            await f.getByRole('checkbox', {name: 'Disable Submissions', exact: true}).uncheck();
            o.allow = await saveForm(f);
            o.afterAllowSamePage = await notice(); await snap('rule4-allowed-same-page');
            await pressTab('emails').catch(() => {}); o.afterAllowOtherTab = await notice();
            await page.reload(); await idle(page).catch(() => {}); o.afterAllowReload = await notice(); await snap('rule4-allowed-reload');
            fact('rule4', o);
        });

        // Rule 5: one tab's save beside another's unsaved change; the ways out
        await step('rule5', async () => {
            const o = {};
            await as(U.qm, st.Q);
            await go(st.Q, '/management/settings/context');
            const title = page.locator(TITLE).first();
            o.stored = await title.inputValue();
            await title.fill('Unsaved title');
            await pressTab('contact');
            const phone = page.locator('#contact-contactPhone-control');
            await phone.fill(`+1 ${RUN} 0101`);
            const c = await saveForm(panel('contact')); o.contactSave = c;
            await snap('rule5-contact-saved');
            await pressTab('sections'); await pressTab('categories'); await pressTab('masthead');
            o.titleBack = await title.inputValue(); await snap('rule5-title-back');
            // the reverse: Masthead saved, Contact unsaved
            await title.fill(o.stored);
            await pressTab('contact'); await phone.fill('+9 unsaved'); await pressTab('masthead');
            const saveM = saveForm(panel('masthead')); o.mastheadSave = await saveM;
            await pressTab('contact'); o.phoneKept = await phone.inputValue(); await snap('rule5-phone-kept');
            let t0 = Date.now();
            await page.reload(); await idle(page).catch(() => {}); await sleep(600);
            o.reload = {phone: await phone.inputValue(), title: await title.inputValue(), dialogs: since(t0)}; await snap('rule5-reloaded');
            // out through the side menu, through "View Site"-like address, browser Back
            await pressTab('masthead'); await title.fill('Unsaved again'); await title.blur();
            t0 = Date.now(); await pressSide('Website');
            o.sideMenu = {at: await what(), dialogs: since(t0), modal: await page.locator('[role="dialog"]:visible').count()}; await snap('rule5-side-menu');
            t0 = Date.now(); await page.goBack().catch(() => {}); await idle(page).catch(() => {}); await sleep(800);
            o.browserBack = {title: await title.inputValue().catch(() => null), dialogs: since(t0)};
            // Website: side tab and top tab
            await go(st.Q, '/management/settings/website'); await pressTab('setup'); await pressTab('privacy');
            await mceType('privacy-privacyStatement-control-en', 'Unsaved privacy');
            if (!isOps) { await pressTab('information'); await mceType('information-readerInformation-control-en', 'Unsaved readers'); }
            await pressTab('lists'); await pressTab('plugins'); await pressTab('setup'); o.setupOn = await selected();
            await pressTab('privacy'); o.privacyBack = await mceGet('privacy-privacyStatement-control-en');
            if (!isOps) o.readersBack = await mceGet('information-readerInformation-control-en');
            await snap('rule5-privacy-back');
            t0 = Date.now(); await pressSide(ctxWord); o.websiteLeft = {at: await what(), dialogs: since(t0)};
            await go(st.Q, '/management/settings/website'); await pressTab('setup'); await pressTab('privacy'); await mceReady('privacy-privacyStatement-control-en');
            o.privacyAfterLeave = flat(await mceGet('privacy-privacyStatement-control-en'), 200); await snap('rule5-privacy-after-leave');
            fact('rule5', o);
        });




        await step('sidetabs', async () => {
            const o = {}; await as(U.qm, st.Q); const base = (p) => cu(st.Q, `/en/management/settings/${p}`);
            for (const [p, top, side] of [['website', 'appearance', null], ['website', 'setup', 'privacy'], ['workflow', 'submission', 'metadata'], ['workflow', isOps ? 'emails' : 'review', null]]) {
                await page.goto('about:blank'); await page.goto(base(p)); await idle(page).catch(() => {}); await pressTab(top);
                const r = {sides: await page.locator(`#${top} [role="tab"]`).evaluateAll((l) => l.map((e) => e.id))}; const s = side || (r.sides[1] || '').replace(/-button$/, ''); if (!s) { o[`${p} ${top}`] = r; continue; }
                await pressTab(s); r.hash = new URL(page.url()).hash; r.before = await selected(); await page.reload(); await idle(page).catch(() => {}); await sleep(900); r.afterReload = await selected(); await snap(`sidetabs-${p}-${top}`); o[`${p} ${top} ${s}`] = r;
            }
            fact('sidetabs', o);
        });

        await step('pdf', async () => {
            if (isOmp) return; const o = {}; const read = async () => ({url: rel(page.url()), title: await page.title(), logo: await page.locator('.pkp_brand_footer a').count(), sidebar: await page.locator('.pkp_structure_sidebar').count(), blocks: await page.locator('.pkp_block').count(), viewer: await page.locator('iframe').count(), text: await txt('body', 300)});
            await page.goto(cu(st.A, `/en/${isOjs ? 'article' : 'preprint'}/view/${st.item}`)); await idle(page).catch(() => {}); await snap('pdf-item'); o.item = await read();
            await page.locator('a.obj_galley_link').first().click(); await page.waitForLoadState('load'); await idle(page).catch(() => {}); await snap('pdf-reader'); o.reader = await read(); fact('pdf', o);
        });

        await step('closed', async () => {
            const o = {}; const PAGES = [['about', '/about'], ['masthead', '/about/editorialMasthead'], ['history', '/about/editorialHistory'], ['contact', '/about/contact'], ['privacy', '/about/privacy'], ['software', '/about/aboutThisPublishingSystem'], ['home', '']];
            const sweep = async (c) => { const r = {}; for (const [k, a] of PAGES) { const v = await visit(cu(c, `/en${a}`), null); r[k] = `${v.status} ${v.login ? 'LOGIN' : v.h1} ${v.url}`; } return r; };
            const back = async (who, a, label) => {
                await signOut(page).catch(() => {}); await page.goto(cu(st.N, `/en${a}`)); await idle(page).catch(() => {}); const landed = rel(page.url()); const lp = new LoginPage(page);
                await lp.submitCredentials(`${st.N}${who}`, getPassword(`${st.N}${who}`)); await page.waitForLoadState('load').catch(() => {}); await sleep(1200); await idle(page).catch(() => {}); await snap(`closed-${label}-${who}`);
                return {landed, after: rel(page.url()), h1: (await page.locator('h1').allInnerTexts()).map((x) => flat(x, 100)).filter(Boolean)};
            };
            o.enabledControl = {}; for (const w of ['mgr', 'rd']) { await signOut(page).catch(() => {}); await page.goto(cu(st.N, '/en/login')); const lp = new LoginPage(page); await lp.submitCredentials(`${st.N}${w}`, getPassword(`${st.N}${w}`)); await page.waitForLoadState('load').catch(() => {}); await sleep(1000); o.enabledControl[w] = rel(page.url()); }
            await as('admin'); await page.goto(app.url('/index.php/index/en/admin/contexts')); await idle(page).catch(() => {}); await sleep(500);
            const r = page.locator('tr.gridRow').filter({hasText: `IK4 Nova ${st.t}`}).first(); await r.locator('a.show_extras').click(); await sleep(400); await r.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Edit', exact: true}).click();
            const b = page.getByRole('checkbox', {name: /appear publicly on the site/}); await b.waitFor({timeout: T}); await b.uncheck(); const w = page.waitForResponse((x) => /\/api\/v1\/contexts\/\d+/.test(x.url()) && x.request().method() !== 'GET', {timeout: T}).catch(() => null); await page.locator('[role="dialog"]:visible').last().getByRole('button', {name: 'Save', exact: true}).click(); o.unenable = (await w)?.status(); await sleep(1200);
            await as(null); o.out = await sweep(st.N); o.back = {};
            for (const [who, a] of [['mgr', '/about/contact'], ['se', '/about/contact'], ['au', '/about/contact'], ['rd', '/about/contact'], ['rd', '/about/editorialMasthead'], ['mgr', '/about']]) o.back[`${who} ${a}`] = await back(who, a, `off${a.replace(/\W+/g, '-')}`);
            await as(`${st.N}rd`, st.N); o.readerInside = await sweep(st.N); await as(`${st.N}mgr`, st.N);
            await page.goto(cu(st.N, '/en/management/settings/access')); await idle(page).catch(() => {}); await pressTab('access'); const f = page.locator('form').filter({has: page.locator('input[name="restrictSiteAccess"]')}).first(); await f.locator('input[name="restrictSiteAccess"]').check(); o.restrict = await saveForm(f);
            await as(null); o.bothOut = await sweep(st.N); o.bothBack = {}; for (const who of ['mgr', 'rd']) o.bothBack[who] = await back(who, '/about/contact', 'both');
            fact('closed', o);
        });
    } finally {
        await close();
    }
    void loc; void note;
});
