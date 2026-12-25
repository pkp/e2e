// U07 on stable-3_5_0, claim check chunk K1 (2026-12-25): Purpose, Actors & permissions, Rules 1-6,
// Settings bullet 1, Cross-feature interactions; register A1, A2, A7, A8, OMP1, OPS1 of
// lines/stable-3_5_0/docs/specs/U07-journal-identity-and-about-pages.md.
// No assertions: the script records, the reader judges. It adds to the kept sweep script SW1
// (../SW1/sw1.js, parts seed menu levels edit saves rule5 rule4 rule6 permit a1 masthead about a7 inst),
// which drives the roster's levels; this one drives the ends SW1 leaves out.
//
//   for R in s1 s2; do for A in ojs omp ops; do
//     PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U07-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=$R \
//       PART=seed,menu,purpose,roles,mgrrow,members,edit \
//       bin/app-lock.sh shared $A -- node bin/probe.js $A lines/stable-3_5_0/shared/playwright/checks/U07-stable-3_5_0/K1/k1.js
//     … PART=adminx,adminann,wizard,rule3,rule4,rule5,rule6,links       (same line)
//     … PART=a7,a7site                                              (same line)
//     … PART=inst  with "exclusive" in place of "shared": it ticks the site's "Enable institutional
//       statistics" and puts it back to unticked in a finally
//   done; done
//
// PART=seed runs first in each PROBE_RUN: it writes k1-state (the kit's outFile) which every later part
// reads. Facts land in k1-facts-<run>-<app>.json, one key per part; snapshots as k1-<name>-<run>-<app>.
//
// Seeds (scratch, tag prefix u07k1):
//   P  manager pm; [OJS OMP] editor ped, production editor ppe, both (editor + production editor) pdu;
//      two roles made at the manager level, "Desk manager" (kd) and "Lead manager" (kl), members cd and cl;
//      section editor pse, reader prd; announcements on; [OJS OMP] the Information block in the sidebar
//   R  (made by mgrrow) two Journal Managers and nobody else: the manager role's own window
//   Q  a second context, manager qm: announcements off; the unsaved changes, the notice, the second set
//   X1 admin holds a Section editor role alone; X2 [OJS OMP] a Production editor role alone;
//   X3 a "Desk manager" role alone, whose "Permit changes to Settings" is unticked
//      (admin's manager role is ended by SQL: the screens keep an account's own current role until a new sign-in)
const fs = require('fs');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r0';
const ALL = ['seed', 'menu', 'purpose', 'roles', 'mgrrow', 'members', 'edit', 'adminx', 'adminann', 'wizard', 'rule3', 'rule4', 'rule5', 'rule6', 'links', 'a7', 'a7site'];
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
    const log = (...a) => console.log(`[k1 ${RUN} ${app.name}]`, new Date().toISOString().slice(11, 19), ...a);
    const fact = (k, v) => { record('k1-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 200)); };
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const stateFile = outFile('k1-state.json');
    await app.api.bootstrapProbe(PK);

    let st = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;
    if (on('seed') || !st) {
        const t = tag('u07k1');
        const P = (s) => `${t}${s}`;
        const custom = [
            {key: 'kd', level: 'manager', name: 'Desk manager', abbrev: 'DM'},
            {key: 'kl', level: 'manager', name: 'Lead manager', abbrev: 'LM'},
        ];
        const users = [
            {username: P('pm'), roles: ['manager'], givenName: 'Pia', familyName: 'Manager'},
            {username: P('cd'), roles: ['kd'], givenName: 'Cody', familyName: 'Desk'},
            {username: P('cl'), roles: ['kl'], givenName: 'Cleo', familyName: 'Lead'},
            {username: P('pse'), roles: ['sectionEditor'], givenName: 'Sam', familyName: 'Section'},
            {username: P('prd'), roles: ['reader'], givenName: 'Rita', familyName: 'Reader'},
        ];
        if (!isOps) {
            users.push({username: P('ped'), roles: ['editor'], givenName: 'Ed', familyName: 'Nopermit'});
            users.push({username: P('ppe'), roles: ['productionEditor'], givenName: 'Pe', familyName: 'Production'});
            users.push({username: P('pdu'), roles: ['editor', 'productionEditor'], givenName: 'Dua', familyName: 'Both'});
        }
        const Pc = await app.api.createContext({tag: P('p'), context: {name: `K1 P ${t}`, acronym: 'KPA', country: 'CA'}, customRoles: custom, users,
            enableAnnouncements: true, ...(isOps ? {} : {sidebar: ['informationblockplugin']})});
        const Q = await app.api.createContext({tag: P('q'), context: {name: `K1 Q ${t}`, acronym: 'KQB', country: 'CA'},
            users: [{username: P('qm'), roles: ['manager'], givenName: 'Quin', familyName: 'Manager'}, {username: P('pm'), roles: ['manager']}],
            supportName: 'Q Support', supportEmail: `${t}qs@mail.test`});
        const mk = async (s, role, customRoles) => {
            const c = await app.api.createContext({tag: P(s), context: {name: `K1 ${s} ${t}`, acronym: 'KX', country: 'CA'}, ...(customRoles ? {customRoles} : {}),
                users: [{username: 'admin', roles: [role]}]});
            sql(app, `update user_user_groups set date_end = now() - interval '1 day' where user_id = (select user_id from users where username='admin') and user_group_id in (select ug.user_group_id from user_groups ug join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'nameLocaleKey' where ug.context_id = ${Number(c.contextId)} and ug.role_id = 16 and s.setting_value = 'default.groups.name.manager')`);
            const roles = sql(app, `select ug.role_id || ' permit=' || ug.permit_settings || ' end=' || coalesce(uug.date_end::text, 'open') from user_user_groups uug join user_groups ug using (user_group_id) where uug.user_id = (select user_id from users where username='admin') and ug.context_id = ${Number(c.contextId)}`);
            return {path: P(s), id: c.contextId, roles};
        };
        const X1 = await mk('x1', 'sectionEditor');
        const X2 = isOps ? null : await mk('x2', 'productionEditor');
        const X3 = await mk('x3', 'kd', custom.slice(0, 1));
        st = {t, P: P('p'), Q: P('q'), X: {X1, ...(X2 ? {X2} : {}), X3}, ids: {P: Pc.contextId, Q: Q.contextId},
            u: Object.fromEntries(['pm', 'cd', 'cl', 'pse', 'prd', 'ped', 'ppe', 'pdu', 'qm'].map((k) => [k, P(k)]))};
        fs.writeFileSync(stateFile, JSON.stringify(st, null, 2));
        fact('seed', st);
    }
    const U = st.u;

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
        record(`k1-${name}`, {...s, ...extra});
        await shot(page, `k1-${name}`).catch(() => {});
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
        // Rules 1-3: the side menu, the five pages, their tabs, on a scratch context's manager
        await step('menu', async () => {
            const o = {pages: {}};
            await as(U.pm, st.P);
            await go(st.P, '/submissions'); o.error = await okError();
            const n = await readNav();
            o.nav = labels(n); o.settings = settingsOf(n);
            await snap('menu-dashboard');
            for (const l of o.settings || []) {
                await pressSide(l);
                await snap(`menu-${l.replace(/\W+/g, '')}`);
                o.pages[l] = {at: await what(), title: await page.title(), tabs: await tabs(false), notice: await page.locator('main .pkpNotification').allInnerTexts().catch(() => [])};
            }
            for (const s of ['nosuchpage', 'userComments', 'institutions', 'announcements', 'index', '']) {
                const code = await go(st.P, `/management/settings${s ? '/' + s : ''}`);
                await snap(`menu-addr-${s || 'bare'}`);
                o[`addr-${s || 'bare'}`] = `${code} ${await what()}`;
            }
            fact('menu', o);
        });

        // Purpose: what each tab holds, what each public page is; OPS1 on three apps
        await step('purpose', async () => {
            const o = {forms: {}, pub: {}};
            const groupsOf = (id) => panel(id).evaluate((el) => [...el.querySelectorAll('.pkpFormGroup')].map((g) => ({group: ((g.querySelector('legend, .pkpFormGroup__heading') || {}).innerText || '').trim(), fields: [...g.querySelectorAll('.pkpFormField')].map((f) => ((f.querySelector('.pkpFormFieldLabel, legend, label') || {}).innerText || '').replace(/\s+/g, ' ').trim())})));
            await as(U.pm, st.P);
            await go(st.P, '/management/settings/context');
            await snap('purpose-masthead'); o.forms.masthead = await groupsOf('masthead');
            await pressTab('contact'); await snap('purpose-contact'); o.forms.contact = await groupsOf('contact');
            await go(st.P, '/management/settings/website'); await pressTab('setup');
            await snap('purpose-setup');
            o.setupTabs = (await tabs(false)).find((x) => x.startsWith('Setup'));
            if (!isOps) { await pressTab('information'); await snap('purpose-information'); o.forms.information = await groupsOf('information'); }
            await pressTab('privacy'); await snap('purpose-privacy'); o.forms.privacy = await groupsOf('privacy');
            await pressTab('appearance'); await pressTab('appearance-setup');
            await snap('purpose-appearance-setup');
            o.sidebarList = await panel('appearance-setup').locator('.pkpFormField').filter({hasText: 'Sidebar'}).allInnerTexts().catch(() => []);
            await pressTab('appearance-masthead');
            await snap('purpose-appearance-masthead');
            o.mastheadTab = await panel('appearance-masthead').locator('fieldset.pkpFormField, .pkpFormField').evaluateAll((els) => els.map((e) => e.innerText.replace(/\s+/g, ' ').trim()));
            await as(null);
            for (const ctx of [st.P, PK]) for (const [k, p] of aboutPaths) {
                const code = await go(ctx, p);
                await snap(`purpose-anon-${ctx === PK ? 'pk' : 'p'}-${k}`);
                o.pub[`${ctx === PK ? 'pk' : 'p'}-${k}`] = {code, at: await what(), edit: await editLinks(),
                    info: await txt('.block_information', 200),
                    main: await txt('.pkp_structure_main', 400)};
            }
            fact('purpose', o);
        });

        // Actors preamble, Settings bullet 1: the Roles list and the box, unticked and ticked on screen
        await step('roles', async () => {
            const o = {forms: {}};
            await as(U.pm, st.P);
            const open = async () => { await go(st.P, '/management/settings/access'); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page).catch(() => {}); await sleep(800); };
            await open();
            await snap('roles-grid');
            o.grid = await page.locator('tr.gridRow').evaluateAll((els) => els.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim(), arrow: !!e.querySelector('a.show_extras')})));
            const set = async (rn, tick) => {
                await open();
                const row = page.locator('tr.gridRow').filter({hasText: rn}).first();
                await row.locator('a.show_extras').click(); await sleep(400);
                const next = row.locator('xpath=following-sibling::tr[1]');
                const r = {controls: flat(await next.innerText().catch(() => ''), 100)};
                await next.getByRole('link', {name: 'Edit', exact: true}).click();
                const form = page.locator('#userGroupForm'); await form.waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(400);
                const box = form.getByRole('checkbox', {name: 'Permit changes to Settings'});
                await snap(`roles-form-${rn.replace(/\W+/g, '')}`);
                r.box = await box.count(); r.arrived = await box.isChecked().catch(() => null); r.disabled = await box.isDisabled().catch(() => null);
                if (tick) await box.check(); else await box.uncheck();
                const w = page.waitForResponse((x) => x.url().includes('update-user-group'), {timeout: 15_000}).catch(() => null);
                await form.getByRole('button', {name: 'OK'}).click();
                r.save = (await w)?.status() ?? null;
                await idle(page).catch(() => {}); await sleep(800);
                r.notices = (await snap(`roles-form-${rn.replace(/\W+/g, '')}-saved`)).notices;
                return r;
            };
            if (!isOps) o.forms.editor = await set(isOjs ? 'Journal editor' : 'Press editor', false);
            o.forms.lead = await set('Lead manager', true);
            o.boxes = sql(app, `select ug.user_group_id || ' ' || ug.role_id || ' permit=' || ug.permit_settings from user_groups ug where ug.context_id = ${Number(st.ids.P)} and ug.role_id = 16`).split('\n');
            fact('roles', o);
        });

        // Actors preamble, Settings bullet 1: the manager role's own row (context R): its "Edit", the box, "OK" with nothing changed
        await step('mgrrow', async () => {
            const o = {};
            const R = st.R || (st.R = tag('u07k1r'));
            if (!st.Rmade) {
                await app.api.createContext({tag: R, context: {name: `K1 R ${R}`, acronym: 'KR', country: 'CA'},
                    users: [{username: `${R}m`, roles: ['manager'], givenName: 'Mo', familyName: 'Manager'}, {username: `${R}n`, roles: ['manager'], givenName: 'Nan', familyName: 'Manager'}]});
                st.Rmade = true; fs.writeFileSync(stateFile, JSON.stringify(st, null, 2));
            }
            const name = {ojs: 'Journal manager', omp: 'Press manager', ops: 'Preprint Server manager'}[app.name];
            const flag = () => sql(app, `select 'permit=' || ug.permit_settings from user_groups ug join user_group_settings s on s.user_group_id = ug.user_group_id and s.setting_name = 'nameLocaleKey' where s.setting_value = 'default.groups.name.manager' and ug.context_id = (select ${app.contextTables.id} from ${app.contextTables.table} where path = '${R}')`);
            const openRow = async () => {
                await go(R, '/management/settings/access');
                await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page).catch(() => {}); await sleep(800);
                const rows = await page.locator('tr.gridRow').evaluateAll((els) => els.map((e) => ({text: e.innerText.replace(/\s+/g, ' ').trim(), arrow: !!e.querySelector('a.show_extras')})));
                const row = page.locator('tr.gridRow').filter({hasText: name}).first();
                await row.locator('a.show_extras').click(); await sleep(400);
                const next = row.locator('xpath=following-sibling::tr[1]');
                return {rows, next, controls: flat(await next.innerText().catch(() => ''), 100)};
            };
            const openForm = async (next, shotName) => {
                await next.getByRole('link', {name: 'Edit', exact: true}).click();
                const form = page.locator('#userGroupForm'); await form.waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(500);
                const box = form.getByRole('checkbox', {name: 'Permit changes to Settings'});
                await snap(shotName);
                return {form, box, state: {checked: await box.isChecked().catch(() => null), disabled: await box.isDisabled().catch(() => null)}};
            };
            const ok = async (form, shotName) => {
                const t0 = Date.now();
                const w = page.waitForResponse((x) => x.url().includes('update-user-group'), {timeout: 15_000}).catch(() => null);
                await form.getByRole('button', {name: 'OK'}).click();
                const code = (await w)?.status() ?? null; await idle(page).catch(() => {}); await sleep(1500);
                const s = await snap(shotName);
                return {code, dialogs: since(t0), notices: s.notices};
            };
            const access = async (u, k) => {
                await as(u, R); await go(R, '/submissions'); const err = await okError();
                const g = settingsOf(await readNav()); await snap(`mgrrow-${k}-dashboard`);
                const r = {err, group: g, addr: {}}; for (const x of SLUGS) { await go(R, `/management/settings/${x}`); r.addr[x] = await what(); }
                await snap(`mgrrow-${k}-access`); await as(null); return r;
            };
            o.flag0 = flag();
            await as(`${R}m`, R);
            let r = await openRow(); o.rows = r.rows; o.controls = r.controls; await snap('mgrrow-row');
            let fm = await openForm(r.next, 'mgrrow-form'); o.arrived = fm.state;
            // "Cancel" first: the way out that changes nothing
            await fm.form.getByRole('link', {name: 'Cancel', exact: true}).click().catch(async () => fm.form.getByRole('button', {name: 'Cancel', exact: true}).click());
            await sleep(800); o.flagAfterCancel = flag();
            r = await openRow(); fm = await openForm(r.next, 'mgrrow-form-again');
            o.ok = await ok(fm.form, 'mgrrow-after-ok'); o.flagAfterOk = flag();
            await as(null);
            o.sameManager = await access(`${R}m`, 'm'); o.otherManager = await access(`${R}n`, 'n');
            o.adminAccess = await access('admin', 'admin');
            // the Site Administrator ticks it again
            await as('admin', R);
            r = await openRow().catch((e) => ({error: flat(e.message, 200)}));
            if (r.next) {
                fm = await openForm(r.next, 'mgrrow-admin-form'); o.adminForm = fm.state;
                if (!fm.state.disabled) { await fm.box.check(); o.adminOk = await ok(fm.form, 'mgrrow-admin-after-ok'); }
            } else o.adminForm = r;
            await as(null); o.flagEnd = flag();
            o.afterAdmin = await access(`${R}m`, 'm-again');
            fact('mgrrow', o);
        });

        // Actors rows 1-3 and 5, A2, Rule 3 (v4 leg 2): each manager-level member after "roles"
        await step('members', async () => {
            const o = {};
            for (const k of ['cd', 'cl', ...(isOps ? [] : ['ped', 'ppe', 'pdu']), 'pse']) {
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

        // Actors row 5, A2: "Edit" on "Editorial Masthead" once the masthead is not based on enrollments
        await step('edit', async () => {
            const o = {};
            await as(U.pm, st.P);
            const setEnrol = async (v) => {
                await go(st.P, '/management/settings/website'); await pressTab('appearance'); await pressTab('appearance-masthead');
                const b = panel('appearance-masthead').getByRole('checkbox', {name: 'Present a masthead based on user enrollments'});
                const before = await b.isChecked(); if (v) await b.check(); else await b.uncheck();
                return {before, ...(await saveForm(panel('appearance-masthead')))};
            };
            await go(st.P, '/management/settings/context'); await mceType('masthead-editorialHistory-control-en', `History by the manager ${st.t}`);
            o.history = await saveForm(panel('masthead'));
            o.off = await setEnrol(false);
            await as(null);
            for (const [k, u] of [['pm', U.pm], ['cd', U.cd], ['cl', U.cl], ...(isOps ? [] : [['ped', U.ped]]), ['pse', U.pse], ['prd', U.prd], ['anon', null]]) {
                await as(u, st.P);
                await go(st.P, '/about/editorialMasthead'); await snap(`edit-masthead-off-${k}`);
                const r = {edit: await editLinks(), main: await txt('.pkp_structure_main', 300)};
                const l = page.locator('a.cmp_edit_link').first();
                if (await l.count()) { await l.click(); await page.waitForLoadState('load'); await idle(page).catch(() => {}); await sleep(1000); r.pressed = await what(); r.tab = await selected(); await snap(`edit-masthead-off-${k}-pressed`); }
                o[k] = r;
                await as(null);
            }
            await as(U.pm, st.P); o.on = await setEnrol(true);
            await go(st.P, '/about/editorialMasthead'); o.onEdit = await editLinks(); await snap('edit-masthead-on-pm');
            // Edit pressed on each page, manager
            o.pressed = {};
            for (const [a, p] of aboutPaths) {
                await go(st.P, p);
                const l = page.locator('a.cmp_edit_link').first();
                if (!(await l.count())) { o.pressed[a] = null; continue; }
                await l.click(); await page.waitForLoadState('load'); await idle(page).catch(() => {}); await sleep(1200);
                o.pressed[a] = `${await what()} [${(await selected()).join(' > ')}]`;
                await snap(`edit-pressed-${a}`);
            }
            fact('edit', o);
        });

        // Actors row 1, A1: admin without the journal's own manager role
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
            const Y = tag('u07k1y');
            const c = await app.api.createContext({tag: Y, context: {name: `K1 Y ${Y}`, acronym: 'KY', country: 'CA'}, enableAnnouncements: true, users: [{username: 'admin', roles: ['sectionEditor']}]});
            sql(app, `update user_user_groups set date_end = now() - interval '1 day' where user_id = (select user_id from users where username='admin') and user_group_id in (select user_group_id from user_groups where context_id = ${Number(c.contextId)} and role_id = 16)`);
            await as('admin', Y);
            await go(Y, '/submissions'); o.error = await okError(); o.nav = labels(await readNav()); await snap('adminann-dashboard');
            const l = nav().getByRole('link', {name: 'Announcements', exact: true}).first();
            if (await l.count()) { await l.click(); await page.waitForLoadState('load'); await idle(page).catch(() => {}); o.error2 = await okError(); o.pressed = await what(); await snap('adminann-pressed'); }
            fact('adminann', o);
        });

        // A1: what the Administration pages still let that administrator change
        await step('wizard', async () => {
            const o = {};
            await as('admin');
            await page.goto(app.url('/index.php/index/admin/contexts')); await idle(page).catch(() => {});
            await snap('wizard-hosted');
            const row = page.locator('tr.gridRow').filter({hasText: `K1 x1 ${st.t}`}).first();
            o.row = await row.count();
            if (o.row) {
                await row.locator('a.show_extras').click(); await sleep(500);
                const next = row.locator('xpath=following-sibling::tr[1]');
                o.controls = flat(await next.innerText().catch(() => ''), 200);
                await next.getByRole('link', {name: /Settings wizard/i}).click();
                await page.waitForURL(/admin\/wizard/, {timeout: T}).catch(() => {});
            } else await page.goto(app.url(`/index.php/index/admin/wizard/${st.X.X1.id}`));
            await idle(page).catch(() => {}); await sleep(800);
            o.at = await what();
            o.tabs = await tabs(false);
            await snap('wizard-open');
            o.panels = {};
            for (const b of await page.locator('[role="tab"]').evaluateAll((els) => els.map((e) => e.id))) {
                const el = page.locator(`[id="${b}"]`);
                if (!(await el.isVisible())) {
                    const top = await el.evaluate((e) => (e.parentElement.closest('[role="tabpanel"]') || {}).id || null);
                    if (top) await page.locator(`[role="tab"][aria-controls="${top}"]`).click();
                    await sleep(500);
                }
                await el.click(); await idle(page).catch(() => {}); await sleep(900);
                o.panels[b] = flat(await page.locator('main [role="tabpanel"]:visible').last().innerText().catch(() => ''), 260);
                await snap(`wizard-${b}`);
            }
            fact('wizard', o);
        });

        // Rule 3: announcements off and on, the manager's side menu and the address
        await step('rule3', async () => {
            const o = {};
            await as(U.qm, st.Q);
            await go(st.Q, '/submissions'); await okError(); o.off = labels(await readNav()); await snap('rule3-ann-off');
            o.offAddress = `${await go(st.Q, '/management/settings/announcements')} ${await what()}`; await snap('rule3-ann-off-address');
            await go(st.Q, '/management/settings/website'); await pressTab('setup'); await pressTab('announcements');
            const f = panel('announcements'); const b = f.getByRole('checkbox', {name: /Enable announcements/}).first();
            o.box = await b.isChecked();
            await b.check(); o.save = await saveForm(f); await sleep(800);
            o.onSamePage = labels(await readNav()); await snap('rule3-ann-on-same-page');
            await go(st.Q, '/submissions'); await okError(); o.on = labels(await readNav()); await snap('rule3-ann-on');
            await go(st.Q, '/management/settings/access');
            const row = page.getByRole('row', {name: /Quin Manager/}).first();
            await row.getByRole('button').last().click(); await sleep(400);
            o.userMenu = await page.getByRole('menuitem').allInnerTexts();
            await page.getByRole('menuitem', {name: 'Edit', exact: true}).click();
            await page.waitForURL(/settings\/user\//, {timeout: T}).catch(() => {}); await idle(page).catch(() => {});
            o.userEdit = await what(); await snap('rule3-user-edit');
            fact('rule3', o);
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

        // Rule 6: each context its own set, the same manager in both; the site's own statement
        await step('rule6', async () => {
            const o = {};
            await as(U.pm, st.Q);
            await go(st.Q, '/management/settings/website'); await pressTab('setup'); await pressTab('privacy');
            await mceType('privacy-privacyStatement-control-en', `Statement of Q ${st.t}`); o.saveQ = (await saveForm(panel('privacy'))).saved;
            await go(st.Q, '/management/settings/context'); await mceType('masthead-about-control-en', `About Q ${st.t}`); o.saveQAbout = (await saveForm(panel('masthead'))).saved;
            await go(st.P, '/management/settings/website'); await pressTab('setup'); await pressTab('privacy'); await mceReady('privacy-privacyStatement-control-en');
            o.boxP = flat(await mceGet('privacy-privacyStatement-control-en'), 80); await snap('rule6-p-box');
            await as(null);
            for (const [k, ctx] of [['P', st.P], ['Q', st.Q], ['PK', PK]]) for (const p of ['privacy', '', 'contact']) {
                await go(ctx, `/about${p ? '/' + p : ''}`); await snap(`rule6-${k}-${p || 'about'}`);
                o[`${k}-${p || 'about'}`] = await txt('.pkp_structure_main', 160);
            }
            await page.goto(app.url('/index.php/index/about/privacy')); await idle(page).catch(() => {});
            o.site = await what(); await snap('rule6-site-privacy');
            fact('rule6', o);
        });

        // Cross-feature: the profile's privacy links; the initials in the Tasks panel are Rule 7's (K2)
        await step('links', async () => {
            const o = {};
            await as(U.prd, st.P);
            await go(st.P, '/user/profile'); await sleep(800); await snap('links-profile');
            o.links = [];
            for (const t of await page.getByRole('tab').allInnerTexts()) {
                await page.getByRole('tab', {name: t.trim(), exact: true}).first().click(); await idle(page).catch(() => {}); await sleep(800);
                const l = await page.locator('a[href*="/about/privacy"]:visible').evaluateAll((els) => els.map((e) => ({text: e.innerText.trim(), href: e.getAttribute('href')})));
                o.links.push({tab: t.trim(), n: l.length, text: (l[0] || {}).text, href: rel((l[0] || {}).href)});
            }
            const h = (o.links.find((x) => x.href) || {}).href;
            if (h) { await page.goto(app.url(h)); await idle(page).catch(() => {}); o.opens = await what(); await snap('links-privacy-opened'); }
            fact('links', o);
        });

        // Rule 1, A7 (v10): every tab and side tab pressed, reloaded, opened as a bookmark, and named with both ids
        await step('a7', async () => {
            const o = {};
            await as(U.pm, st.P);
            for (const s of SLUGS) { await go(st.P, `/management/settings/${s}`); o[s] = await tabs(true); await snap(`a7-${s}-last`); fact('a7', o); }
        });
        // A7: the same on Administration › Site Settings ("Appearance" › "Setup" there has the id of the top tab "Site Setup")
        await step('a7site', async () => {
            const o = {};
            await as('admin');
            await page.goto(app.url('/index.php/index/admin/settings')); await idle(page).catch(() => {}); await snap('a7-site');
            o.site = await tabs(true);
            fact('a7site', o);
        });

        // Rule 3: "Institutions" (site-wide: exclusive lock)
        await step('inst', async () => {
            const o = {};
            const box = async (tick) => {
                await as(U.qm, st.Q);
                await go(st.Q, '/management/settings/distribution'); await pressTab('statistics');
                const f = panel('statistics'); const b = f.locator('input[name="enableInstitutionUsageStats"]').first();
                const r = {shown: await b.isVisible().catch(() => false), ticked: await b.isChecked({timeout: 2000}).catch(() => null)};
                if (tick !== undefined && r.shown) { if (tick) await b.check(); else await b.uncheck(); r.save = await saveForm(f); await sleep(800); r.samePage = labels(await readNav()).includes('Institutions'); }
                await snap(`inst-box-${tick === undefined ? 'read' : tick}`); await as(null);
                return r;
            };
            const see = async (u, ctx, k) => {
                await as(u, ctx); await go(ctx, '/submissions'); await okError();
                const n = labels(await readNav()); await snap(`inst-${k}`);
                const addr = `${await go(ctx, '/management/settings/institutions')} ${await what()}`; await as(null);
                return {entry: n.includes('Institutions'), addr};
            };
            const all = async (k) => ({mgr: await see(U.qm, st.Q, `${k}-mgr`), admin: await see('admin', st.Q, `${k}-admin`)});
            // P's box is stored ticked by its own manager, so P's other roles are read with both on
            const boxP = async (tick) => { await as(U.pm, st.P); await go(st.P, '/management/settings/distribution'); await pressTab('statistics'); const f = panel('statistics'); const b = f.locator('input[name="enableInstitutionUsageStats"]').first(); if (tick) await b.check(); else await b.uncheck(); const s = await saveForm(f); await as(null); return s.saved; };
            try {
                await app.api.setSite({enableInstitutionUsageStats: false});
                await as('admin'); await page.goto(app.url('/index.php/index/admin/settings#setup/statistics')); await idle(page).catch(() => {}); await sleep(800); o.siteTab = await selected(); await snap('inst-site-tab'); await as(null);
                o.bothOff = {box: await box(), ...(await all('off'))};
                await app.api.setSite({enableInstitutionUsageStats: true});
                o.siteOnly = {box: await box(), ...(await all('site'))};
                o.ticked = {box: await box(true), ...(await all('both'))};
                o.pTicked = await boxP(true);
                o.pRoles = {};
                for (const k of ['pm', 'cd', 'cl', ...(isOps ? [] : ['ped', 'ppe']), 'pse']) o.pRoles[k] = await see(U[k], st.P, `p-${k}`);
                o.unticked = {box: await box(false), ...(await all('unticked'))};
            } finally { o.restored = await app.api.setSite({enableInstitutionUsageStats: false}).then(() => true).catch((e) => flat(e.message, 200)); }
            o.siteOffAgain = {box: await box(), pm: await see(U.pm, st.P, 'siteoff-pm')};
            if (isOjs) {
                await as(U.qm, st.Q); await go(st.Q, '/management/settings/distribution'); await pressTab('payments');
                const f = panel('payments'); await f.locator('input[name="paymentsEnabled"]').first().check(); await sleep(500);
                await f.locator('select[name="currency"]').first().selectOption('CAD').catch(() => {});
                o.paySave = await saveForm(f); await snap('inst-pay-saved'); o.paySamePage = labels(await readNav()); await as(null);
                o.pay = await all('pay');
            }
            fact('inst', o);
        });
    } finally {
        await close();
    }
    void loc; void note;
});
