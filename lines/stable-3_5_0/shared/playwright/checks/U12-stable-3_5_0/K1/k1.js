// U12 on stable-3_5_0, claim check chunk K1 (2026-12-25): the Announcements settings tab, who may do what,
// the editorial side menu, the journal's Announcements page and its list.
// Spec: lines/stable-3_5_0/docs/specs/U12-announcements.md — Purpose, Actors rows 1-3, the settings tab's
// fields, Rules 1-4, Settings bullets 1-3 and 5, register A8 and OMP1, open questions td1, td2, td5 (the
// tab's half), td6 (the journal's list).
// No assertions: the script records, the reader judges. main's kept script shared/playwright/checks/U12/K1/k1.js
// runs on this version unchanged and covers the switch-off levels; this one adds the ends it leaves out.
//
//   for R in s1 s2; do for A in ojs omp ops; do
//     PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U12-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=$R \
//       PART=seed,settings,big,switch,list,pages \
//       bin/app-lock.sh shared $A -- node bin/probe.js $A lines/stable-3_5_0/shared/playwright/checks/U12-stable-3_5_0/K1/k1.js
//     … PART=levels,admin,roles,purpose,site,one                         (same line)
//   done; done
//
// PART=seed runs first in each PROBE_RUN: it writes k1-state (the kit's outFile), which every later part reads.
// Facts land in k1-facts-<run>-<app>.json, one key per part; snapshots as k1-<name>-<run>-<app>.
//
// Seeds (scratch, tag prefix u12k1; nothing outside them is changed):
//   b  (made by PART=big) manager; announcements on, one announcement: a very large "Display on Homepage"
//   p  (made by PART=pages) manager; announcements on, 61 announcements: the page controls past page 1
//   S  manager; forms in English and French; announcements off: the settings tab
//   W  manager, reader; announcements off; [OJS] the Announcement Feed Plugin enabled: the switch (Rule 2)
//   T  manager; announcements on, 27 "Filler" announcements: the list, the search, the pages
//   L  one account per permission level; announcements on
//   R  (made by PART=roles) two managers, [OJS OMP] an Editor and a Production Editor; announcements on: "Permit changes to Settings"
//   X  admin with a Section editor (Series editor, Moderator) role alone, with a manager-level role alone
//      ([OJS OMP] Production editor; [OPS] the manager role), with no role at all; each with announcements on and off
//      (admin's manager role is ended by SQL: the screens keep an account's own current role until a new sign-in)
//   purpose, site and one run on a copy of the install (the kit's ownServer), where they alone run the queued jobs
//   and turn on the site's own announcements
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, outFile, sql, cli, ownServer} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r0';
const ALL = ['seed', 'settings', 'big', 'switch', 'list', 'pages', 'levels', 'admin', 'roles', 'purpose', 'site', 'one'];
const PARTS = (process.env.PART || ALL.join(',')).split(',').map((s) => s.trim()).filter(Boolean);
const on = (p) => PARTS.includes(p);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const day = (n) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const PICTURE = path.resolve(__dirname, '../../../../../../../shared/playwright/checks/U12/I27A/photo.png');

/** Every helper bound to one page of one install (the fleet's or the script's own copy). */
function kit(app, page, fact) {
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const dialogs = [];
    page.on('dialog', async (d) => { dialogs.push({t: Date.now(), type: d.type(), msg: d.message()}); await d.accept().catch(() => {}); });
    const K = {
        cu,
        since: (t0) => dialogs.filter((x) => x.t >= t0).map(({t, ...x}) => x),
        async as(u, ctx) {
            if (!u) { await signOut(page).catch(() => {}); return; }
            await signIn(page, u, {contextPath: ctx}); await idle(page).catch(() => {});
        },
        async snap(name, extra = {}) {
            let s;
            try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300)}; }
            record(`k1-${name}`, {...s, ...extra});
            await shot(page, `k1-${name}`).catch(() => {});
            return s;
        },
        async go(ctx, p = '') { const r = await page.goto(cu(ctx, p)).catch(() => null); await idle(page).catch(() => {}); return r ? r.status() : null; },
        async what() {
            const text = await page.locator('body').innerText().catch(() => '');
            const u = page.url();
            const h1 = (await page.locator('h1').allInnerTexts().catch(() => [])).map((x) => flat(x, 100)).filter(Boolean).join(' / ');
            const kind = /\/login(\?|$)/.test(u) ? 'LOGIN' : /The current role does not have access to this operation\./.test(text) ? 'DENIED' : /404 Not Found/i.test(text) ? '404' : `H1:${h1}`;
            return `${kind} ${rel(u)}`;
        },
        nav: () => page.getByRole('navigation', {name: 'Site Navigation'}),
        async readNav() {
            if (!(await K.nav().count().catch(() => 0))) return null;
            return K.nav().evaluate((n) => [...n.querySelectorAll('[role="button"]')].filter((e) => !e.closest('[role="region"]')).map((e) => ({
                label: e.getAttribute('aria-label') || e.textContent.replace(/\s+/g, ' ').trim(),
                icon: ((e.querySelector('svg') || {}).innerHTML || '').length,
                iconId: ((e.querySelector('svg') || {}).innerHTML || '').replace(/\s+/g, ' ').slice(0, 60),
            })));
        },
        labels: (n) => (n || []).map((x) => x.label),
        async okError() {
            const dlg = page.getByRole('dialog', {name: 'Error'});
            if (!(await dlg.count().catch(() => 0))) return null;
            const text = flat(await dlg.innerText().catch(() => ''), 300);
            await dlg.getByRole('button', {name: 'OK', exact: true}).click().catch(() => {});
            await dlg.waitFor({state: 'hidden', timeout: 5000}).catch(() => {});
            return text;
        },
        // ---- the settings tab
        form: () => page.locator('[id="setup"] form').filter({has: page.locator('input[name="enableAnnouncements"]')}).first(),
        box: () => K.form().getByRole('checkbox', {name: 'Enable announcements', exact: true}),
        count: () => K.form().locator('input[name="numAnnouncementsHomepage"]'),
        save: () => K.form().getByRole('button', {name: 'Save', exact: true}),
        async openTab(ctx) {
            await K.go(ctx, '/management/settings/website');
            await K.pressTab();
        },
        async pressTab() {
            await page.locator('#setup-button').first().click(); await idle(page).catch(() => {});
            await page.locator('#setup').first().getByRole('tab', {name: 'Announcements', exact: true}).click();
            await K.box().waitFor({timeout: T}); await sleep(400);
        },
        async formState() {
            return K.form().evaluate((root) => {
                const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
                return {
                    fields: [...root.querySelectorAll('.pkpFormField')].filter((f) => f.offsetParent !== null).map((f) => t(f).slice(0, 400)),
                    ticked: root.querySelector('input[name="enableAnnouncements"]').checked,
                    count: (root.querySelector('input[name="numAnnouncementsHomepage"]') || {}).value ?? null,
                    errors: [...root.querySelectorAll('.pkpFieldError')].map(t),
                    footer: t(root.querySelector('.pkpFormPage__footer')),
                    status: [...root.querySelectorAll('.pkpFormPage__status')].map(t).filter(Boolean),
                    saveDisabled: (([...root.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Save')) || {}).disabled ?? null,
                };
            });
        },
        mce: (id) => page.evaluate((i) => (window.tinymce && window.tinymce.get(i) ? window.tinymce.get(i).getContent() : null), id),
        async mceType(id, text) {
            await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T});
            await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click();
            await page.keyboard.press('Control+a'); await page.keyboard.press('Delete');
            if (text) await page.keyboard.type(text);
            await sleep(400); return K.mce(id);
        },
        introIds: () => K.form().locator('iframe[id*="announcementsIntroduction"]').evaluateAll((els) => els.map((e) => ({id: e.id.replace(/_ifr$/, ''), visible: e.offsetParent !== null}))),
        /** "Save" on the tab: the answer, the inline status and the side menu at once. */
        async pressSave() {
            const w = page.waitForResponse((r) => /\/api\/v1\/contexts\/\d+/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
            const t0 = Date.now();
            await K.save().click();
            const r = await w;
            const saved = r && r.ok() ? await K.form().locator('.pkpFormPage__status').filter({hasText: 'Saved'}).first().waitFor({timeout: 8000}).then(() => true).catch(() => false) : false;
            const menuAtOnce = K.labels(await K.readNav()); const ms = Date.now() - t0;
            await idle(page).catch(() => {});
            return {http: r ? r.status() : null, saved, menuAtOnce, ms};
        },
        // ---- the Announcements page
        panel: () => page.locator('main .listPanel').first(),
        async openPage(ctx) {
            const code = await K.go(ctx, '/management/settings/announcements');
            const err = await K.okError();
            await K.panel().waitFor({timeout: 8000}).catch(() => {});
            await idle(page).catch(() => {});
            return {code, err, what: await K.what(), tabs: (await page.getByRole('tab').allInnerTexts().catch(() => [])).map((x) => flat(x)), ...(await K.list())};
        },
        async list() {
            if (!(await K.panel().count().catch(() => 0))) return {rows: null};
            return K.panel().evaluate((root) => {
                const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null);
                return {
                    head: t(root.querySelector('.pkpHeader')) ,
                    rows: [...root.querySelectorAll('.listPanel__item')].map((li) => t(li.querySelector('.listPanel__itemTitle'))),
                    firstRowButtons: [...((root.querySelector('.listPanel__item') || root).querySelectorAll('.listPanel__item button, .listPanel__item a, .listPanel__itemActions button, .listPanel__itemActions a'))].map((b) => `${b.tagName}:${t(b)}:${b.getAttribute('target') || ''}`),
                    empty: t(root.querySelector('.listPanel__empty')),
                    pages: t(root.querySelector('.pkpPagination')),
                    current: t(root.querySelector('.pkpPagination [aria-current="true"], .pkpPagination .pkpButton--isActive, .pkpPagination [aria-current]')),
                };
            });
        },
        row: (title) => page.locator('main .listPanel__item').filter({has: page.locator('.listPanel__itemTitle', {hasText: title})}).first(),
        dlg: () => page.locator('[role="dialog"]:visible').last(),
        async closed() { for (let i = 0; i < 40 && (await page.locator('[role="dialog"]:visible').count()); i++) await sleep(250); await sleep(600); return !(await page.locator('[role="dialog"]:visible').count()); },
        /** "Add Announcement": the title and whatever else is given; "Save". */
        async add({title, short, full, expiry, image, email, shotName}) {
            await K.panel().getByRole('button', {name: 'Add Announcement', exact: true}).click();
            const d = K.dlg(); await d.locator('input[name^="title"]').first().waitFor({timeout: T}); await idle(page).catch(() => {});
            await d.locator('input[name^="title"]').first().fill(title);
            const ids = await d.locator('iframe[id$="_ifr"]').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => e.id.replace(/_ifr$/, '')));
            const idOf = (re) => ids.find((i) => re.test(i));
            if (short) await K.mceType(idOf(/descriptionShort/), short);
            if (full) await K.mceType(idOf(/description(?!Short)/), full);
            if (expiry) await d.locator('input[name="dateExpire"]').fill(expiry);
            if (image) {
                const up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()), {timeout: T}).catch(() => null);
                await page.locator('input[type="file"]').last().setInputFiles(image); await up; await idle(page).catch(() => {}); await sleep(500);
                await d.getByRole('textbox', {name: 'Alternate text'}).fill('A picture of the hall').catch(() => {});
            }
            if (email) await d.getByRole('checkbox', {name: /Send an email about this/}).check();
            if (shotName) await K.snap(shotName);
            const w = page.waitForResponse((r) => /\/announcements(\/|\?|$)/.test(r.url()) && r.request().method() === 'POST', {timeout: 15_000}).catch(() => null);
            await d.getByRole('button', {name: 'Save', exact: true}).click();
            const r = await w; const gone = await K.closed(); await idle(page).catch(() => {});
            const body = r ? await r.json().catch(() => ({})) : {};
            return {http: r ? r.status() : null, panelClosed: gone, id: body.id ?? null, url: rel(body.url), rows: (await K.list()).rows};
        },
        /** Row 2 of the Actors table: add, edit, delete an announcement; add, edit, remove a type. */
        async crud(word) {
            const o = {};
            o.add = await K.add({title: `${word} post`});
            await K.row(`${word} post`).getByRole('button', {name: 'Edit', exact: true}).click();
            const d = K.dlg(); await d.locator('input[name^="title"]').first().waitFor({timeout: T}); await idle(page).catch(() => {});
            await d.locator('input[name^="title"]').first().fill(`${word} edited`);
            await d.getByRole('button', {name: 'Save', exact: true}).click(); o.editClosed = await K.closed(); await idle(page).catch(() => {});
            await page.reload(); await idle(page).catch(() => {}); o.rowsAfterEdit = (await K.list()).rows;
            await K.row(`${word} edited`).getByRole('button', {name: 'Delete', exact: true}).click();
            await K.dlg().waitFor({timeout: T}); o.deleteAsks = flat(await K.dlg().innerText(), 300);
            await K.dlg().getByRole('button', {name: /^(Yes|OK|Delete)/}).first().click(); await K.closed(); await idle(page).catch(() => {});
            await page.reload(); await idle(page).catch(() => {}); o.rowsAfterDelete = (await K.list()).rows;
            // the types
            const grid = page.locator('[id^="component-grid-announcements-announcementtypegrid"]:visible').first();
            await page.getByRole('tab', {name: 'Announcement Types', exact: true}).click(); await grid.waitFor({timeout: T}); await idle(page).catch(() => {});
            const saveType = async (v) => {
                const b = K.dlg().locator('input[name^="name["]').first(); await b.waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(300);
                await b.fill(v); await K.dlg().getByRole('button', {name: 'Save', exact: true}).click(); await K.closed(); await idle(page).catch(() => {});
            };
            const control = async (text, link) => {
                const row = grid.locator('tr.gridRow').filter({hasText: text}).first();
                await row.locator('a.show_extras').click(); await sleep(500);
                await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: link, exact: true}).click();
            };
            const reopen = async () => { await page.reload(); await idle(page).catch(() => {}); if (!(await grid.count())) await page.getByRole('tab', {name: 'Announcement Types', exact: true}).click(); await grid.waitFor({timeout: T}); await idle(page).catch(() => {}); return flat(await grid.innerText(), 200); };
            await grid.getByRole('link', {name: /Add Announcement Type/}).first().click(); await saveType(`${word} type`); o.typeAdded = await reopen();
            await control(`${word} type`, 'Edit'); await saveType(`${word} kind`); o.typeEdited = await reopen();
            await control(`${word} kind`, 'Remove'); await K.dlg().waitFor({timeout: T}); await K.dlg().getByRole('button', {name: 'OK', exact: true}).click(); await K.closed(); await idle(page).catch(() => {}); o.typeRemoved = await reopen();
            return o;
        },
        // ---- the reader's side, in the page's present session
        async publicSide(ctx, ids = [], {name, feed} = {}) {
            const o = {};
            const primary = async () => flat(await page.locator('#navigationPrimary').first().innerText({timeout: 1500}).catch(() => ''), 200);
            o.home = {code: await K.go(ctx), menu: await primary(), block: (await page.locator('.cmp_announcements').count()) ? flat(await page.locator('.cmp_announcements').first().innerText(), 400) : null};
            if (name) await K.snap(`${name}-home`);
            o.page = {code: await K.go(ctx, '/announcement'), what: await K.what(), main: flat(await page.locator('.pkp_structure_main, body').first().innerText().catch(() => ''), 700)};
            if (name) await K.snap(`${name}-page`);
            o.view = {};
            for (const i of ids) { const code = await K.go(ctx, `/announcement/view/${i}`); o.view[i] = `${code} ${await K.what()}`; }
            if (feed) { o.feed = {}; for (const f of ['atom', 'rss', 'rss2']) { const r = await page.request.get(cu(ctx, `/gateway/plugin/AnnouncementFeedGatewayPlugin/${f}`)); const b = await r.text(); o.feed[f] = `${r.status()} ${r.headers()['content-type']} ${rel(r.url())} titles:${[...b.matchAll(/<title[^>]*>([^<]*)</g)].map((m) => flat(m[1], 60)).join(' | ')}`; } }
            return o;
        },
        fact,
    };
    return K;
}

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOps = app.name === 'ops';
    const log = (...a) => console.log(`[k1 ${RUN} ${app.name}]`, new Date().toISOString().slice(11, 19), ...a);
    const fact = (k, v) => { record('k1-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 200)); };
    const stateFile = outFile('k1-state.json');
    let st = fs.existsSync(stateFile) ? JSON.parse(fs.readFileSync(stateFile, 'utf8')) : null;

    if (on('seed') || !st) {
        const t = tag('u12k1'); const P = (s) => `${t}${s}`;
        const person = (k, roles, familyName) => ({username: P(k), roles, givenName: 'Kim', familyName});
        const mk = async (k, {context, ...more}) => { const c = await app.api.createContext({tag: P(k), context: {name: `U12 K1 ${k} ${t}`, acronym: 'U12', country: 'CA', ...context}, ...more}); return {path: P(k), id: c.contextId, ann: (c.announcements || []).map((a) => a.id)}; };
        const mgr = person('m', ['manager'], 'Manager');
        const more = isOps ? [] : [person('ed', ['editor'], 'Editor'), person('pe', ['productionEditor'], 'Production')];
        const low = [person('se', ['sectionEditor'], 'Section'), person('ast', [isOps ? 'editorialBoardMember' : 'copyeditor'], 'Assistant'), person('au', ['author'], 'Author'), ...(isOps ? [] : [person('rev', ['externalReviewer'], 'Reviewer')]), person('rd', ['reader'], 'Reader')];
        const L = await mk('l', {enableAnnouncements: true, announcements: [{title: 'Level post'}], users: [mgr, ...more, ...low]});
        const S = await mk('s', {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}, users: [mgr]});
        const W = await mk('w', {users: [mgr, low[low.length - 1]], ...(isOjs ? {plugins: {announcementfeedplugin: {enabled: true}}} : {})});
        const Tl = await mk('t', {enableAnnouncements: true, announcementTypes: [{name: 'T type'}], users: [mgr], announcements: Array.from({length: 27}, (_, i) => ({title: `Filler ${String(i + 1).padStart(2, '0')}`}))});
        const X = {};
        for (const [k, roles] of [['sub', ['sectionEditor']], ['mng', isOps ? null : ['productionEditor']], ['none', []]]) {
            for (const [s, v] of [['on', true], ['off', false]]) {
                const c = await mk(`x${k}${s}`, {enableAnnouncements: v, users: roles && roles.length ? [mgr, {username: 'admin', roles}] : [mgr]});
                if (roles) sql(app, `update user_user_groups set date_end = now() - interval '1 day' where user_id = (select user_id from users where username='admin') and user_group_id in (select ug.user_group_id from user_groups ug join user_group_settings g on g.user_group_id = ug.user_group_id and g.setting_name = 'nameLocaleKey' where ug.context_id = ${Number(c.id)} and ug.role_id = 16 and g.setting_value = 'default.groups.name.manager')`);
                c.roles = sql(app, `select ug.role_id || ' end=' || coalesce(uug.date_end::text, 'open') from user_user_groups uug join user_groups ug using (user_group_id) where uug.user_id = (select user_id from users where username='admin') and ug.context_id = ${Number(c.id)}`).split('\n');
                X[`${k}-${s}`] = c;
            }
        }
        st = {t, L, S, W, T: Tl, X, u: Object.fromEntries(['m', 'n', 'ed', 'pe', 'se', 'ast', 'au', 'rev', 'rd'].map((k) => [k, P(k)]))};
        fs.writeFileSync(stateFile, JSON.stringify(st, null, 2));
        fact('seed', st);
    }
    const U = st.u;
    const {page, close} = await launch(app);
    page.setDefaultTimeout(15_000); page.setDefaultNavigationTimeout(90_000);
    const K = kit(app, page, fact);
    const {as, snap, go, what, readNav, labels, okError} = K;
    const step = async (name, fn) => {
        if (!on(name)) return;
        log(`part ${name} start`);
        try { await fn(); } catch (e) { fact(`${name}-ERROR`, {error: flat(e.stack || e.message, 1200), url: rel(page.url())}); await snap(`err-${name}`); }
        await as(null);
        log(`part ${name} end`);
    };

    try {
        // Fields 78-91, Settings bullets 1-3, td5: the settings tab
        await step('settings', async () => {
            const o = {};
            const C = st.S.path;
            await as(U.m, C); await K.openTab(C);
            o.fresh = await K.formState(); await snap('settings-fresh');
            o.saveUnchanged = await K.pressSave();
            // an unsaved tick: another side tab, another top tab, a reload, the side menu's way out
            const t0 = Date.now();
            await K.box().check(); await sleep(300); o.ticked = await K.formState(); await snap('settings-ticked');
            o.introBoxes = await K.introIds();
            o.introCompleted = o.ticked.fields.map((f) => (f.match(/\d\/\d languages completed/) || [null])[0]);
            await page.locator('#setup').first().getByRole('tab', {name: 'Highlights', exact: true}).click(); await idle(page).catch(() => {});
            await page.locator('#setup').first().getByRole('tab', {name: 'Announcements', exact: true}).click(); await sleep(400); o.afterSideTab = await K.box().isChecked();
            await page.locator('#appearance-button').click(); await idle(page).catch(() => {}); await K.pressTab(); o.afterTopTab = await K.box().isChecked();
            await K.nav().getByRole('link', {name: 'DOIs', exact: true}).first().click();
            await page.waitForLoadState('load'); await idle(page).catch(() => {}); o.leftTo = rel(page.url());
            o.leaveDialogs = K.since(t0); o.leaveWindows = await page.locator('[role="dialog"]:visible').allInnerTexts();
            await K.openTab(C); o.afterLeaving = await K.formState();
            await K.box().check(); await page.reload(); await idle(page).catch(() => {}); await K.pressTab(); o.afterReload = await K.box().isChecked(); o.reloadDialogs = K.since(t0);
            // the refusals
            await K.box().check(); await sleep(300);
            o.refused = {};
            for (const v of ['abc', '2.5', '-1', '-2.5', '1e2', '2 journals', '99999999999999999999']) {
                await K.count().fill(v);
                const r = await K.pressSave(); await sleep(400);
                const s = await screen(page);
                o.refused[v] = {...r, state: await K.formState(), notices: s.notices};
                if (v === 'abc') {
                    await snap('settings-refused-abc');
                    // which of the footer's lines a sighted reader sees
                    o.footerParts = await K.form().locator('.pkpFormErrors').evaluate((root) => [...root.querySelectorAll('button, ul')].map((e) => { const b = e.getBoundingClientRect(); const c = getComputedStyle(e.closest('.-screenReader') || e); return {tag: e.tagName, text: e.innerText.replace(/\s+/g, ' ').trim(), hiddenClass: !!e.closest('.-screenReader'), w: Math.round((e.closest('.-screenReader') || e).getBoundingClientRect().width), h: Math.round((e.closest('.-screenReader') || e).getBoundingClientRect().height), clip: c.clip, box: `${Math.round(b.width)}x${Math.round(b.height)}`}; }));
                    await loc(page, 'Announcements settings: "Jump to next error" (a button drawn as a link)', K.form().getByRole('button', {name: 'Jump to next error'}));
                    // "Jump to next error": a click, the space bar, Enter, in a low window with the box scrolled away
                    o.jump = {};
                    await page.setViewportSize({width: 1280, height: 230});
                    const where = () => page.evaluate(() => { const i = document.querySelector('input[name="numAnnouncementsHomepage"]').getBoundingClientRect(); const a = document.activeElement; return {boxTop: Math.round(i.top), boxInView: i.top >= 0 && i.bottom <= window.innerHeight, focus: `${a.tagName}:${a.name || a.innerText.slice(0, 40)}`}; });
                    for (const how of ['click', 'Space', 'Enter']) {
                        const j = K.form().getByRole('button', {name: 'Jump to next error'});
                        await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await j.scrollIntoViewIfNeeded(); await sleep(500);
                        const before = await where();
                        if (how === 'click') await j.click(); else { await j.focus(); await page.keyboard.press(how); }
                        await sleep(1500); o.jump[how] = {before, after: await where()};
                        await shot(page, `k1-settings-jump-${how}`, {viewport: true}).catch(() => {});
                    }
                    const g = K.form().getByRole('button', {name: /^Go to Display on Homepage/});
                    await g.focus(); await page.keyboard.press('Space'); await sleep(1500); o.jump.goToSpace = await where();
                    await page.setViewportSize({width: 1280, height: 900});
                }
                await K.count().fill('3'); await sleep(200); o.refused[v].saveDisabledAfterChange = (await K.formState()).saveDisabled;
            }
            // nothing of the refused saves is stored
            await page.reload(); await idle(page).catch(() => {}); await K.pressTab(); o.afterRefusals = await K.formState();
            // good values: zero, a number, a large number, empty; the text in both languages
            o.good = {};
            for (const v of ['0', '2', '2147483648', '']) {
                await K.box().check(); await sleep(200); await K.count().fill(v);
                const r = await K.pressSave(); const s = await K.formState();
                await page.reload(); await idle(page).catch(() => {}); await K.pressTab();
                o.good[v || 'empty'] = {...r, now: s.count, after: (await K.formState()).count};
                const p = page.context(); const q = await p.newPage(); const h = await q.goto(K.cu(C)); o.good[v || 'empty'].home = `${h.status()} block:${await q.locator('.cmp_announcements').count()}`; await q.close();
            }
            const ids = await K.introIds(); const en = ids.find((x) => /-en$/.test(x.id)), fr = ids.find((x) => /-fr_CA$/.test(x.id));
            o.introTyped = await K.mceType(en.id, 'Welcome to our news.');
            const lang = K.form().getByRole('button', {name: /French/}).first(); o.langButton = await lang.innerText().catch(() => null);
            await lang.click(); await sleep(500); o.withFrench = await K.formState(); await snap('settings-french-shown');
            o.introTypedFr = await K.mceType(fr.id, 'Bienvenue.');
            o.introSave = await K.pressSave(); o.introDone = (await K.formState()).fields; await snap('settings-intro-saved');
            await page.reload(); await idle(page).catch(() => {}); await K.pressTab(); await sleep(1500);
            o.introAfter = {en: await K.mce(en.id), fr: await K.mce(fr.id)};
            // the help icon, on hover
            const tip = K.form().locator('.pkpFormField').nth(1).locator('.tooltipButton').first();
            await tip.hover(); await sleep(700); o.tip = (await page.locator('.v-popper__popper:visible').allInnerTexts()).map((x) => flat(x)); await shot(page, 'k1-settings-tip', {viewport: true});
            await go(C, '/announcement'); o.publicIntro = flat(await page.locator('.pkp_structure_main').innerText(), 200); await snap('settings-public-intro');
            // emptied again: nothing between the heading and the list
            await K.openTab(C); await sleep(1000); await K.mceType(en.id, ''); o.emptied = await K.pressSave();
            await go(C, '/announcement'); o.publicNoIntro = await page.locator('.pkp_structure_main').innerHTML().then((h) => flat(h, 500));
            fact('settings', o);
        });

        // Fields 86: a whole number past the largest the database counts to, and the home page after it
        await step('big', async () => {
            const o = {};
            const B = `${st.t}b`;
            await app.api.createContext({tag: B, context: {name: `U12 K1 b ${st.t}`, acronym: 'U12', country: 'CA'}, enableAnnouncements: true, announcements: [{title: 'One post'}], users: [{username: U.m, roles: ['manager']}]});
            for (const v of ['2', '2147483648', '9223372036854775807', '99999999999999999999', '3']) {
                await as(U.m, B); await K.openTab(B); await K.count().fill(v); const r = await K.pressSave();
                const now = (await K.formState()).count; await page.reload(); await idle(page).catch(() => {}); await K.pressTab(); const after = (await K.formState()).count; await as(null);
                const code = await go(B); o[v] = {http: r.http, saved: r.saved, now, after, home: code, body: flat(await page.locator('body').innerText(), 200), list: await go(B, '/announcement')};
                await go(B); await snap(`big-home-${v.length}`);
            }
            fact('big', o);
        });

        // Rule 2, Settings bullet 1, A8: the switch, with announcements saved while it is off
        await step('switch', async () => {
            const o = {};
            const C = st.W.path;
            await as(U.m, C);
            await go(C, '/submissions'); await okError(); o.menuOff = labels(await readNav());
            o.pageOff = await K.openPage(C); await snap('switch-page-off');
            o.addOff = await K.add({title: 'Call for papers', short: 'Deadline 1 June.', shotName: 'switch-panel-off'});
            o.crudOff = await K.crud('Draft');
            await K.openPage(C);
            const v = K.row('Call for papers').getByRole('link', {name: 'View', exact: true}); const windows = page.context().pages().length;
            await v.click(); await page.waitForLoadState('load'); await idle(page).catch(() => {}); o.viewOff = {what: await what(), sameWindow: page.context().pages().length === windows}; await snap('switch-view-off');
            const id = o.addOff.id;
            o.managerPublicOff = await K.publicSide(C, [id], {feed: isOjs});
            // a number kept from an earlier "on" does not print a block while off
            await K.openTab(C); await K.box().check(); await sleep(200); await K.count().fill('2'); o.on1 = await K.pressSave(); o.menuNoReload = await readNav(); await snap('switch-saved-on');
            const visitor = await launch(app); const V = kit(app, visitor.page, fact);
            o.visitorOn = await V.publicSide(C, [id], {name: 'switch-visitor-on', feed: isOjs});
            await page.reload(); await idle(page).catch(() => {}); o.menuAfterReload = await readNav(); await snap('switch-menu-reloaded');
            await K.pressTab(); await K.box().uncheck(); await sleep(200); o.unticked = await K.formState(); o.menuUnsavedUntick = labels(await readNav());
            o.off1 = await K.pressSave(); o.menuOffNoReload = labels(await readNav()); await snap('switch-saved-off');
            o.visitorOff = await V.publicSide(C, [id], {name: 'switch-visitor-off', feed: isOjs});
            // the page while off again, then the second round of the switch
            o.pageOffAgain = await K.openPage(C);
            o.addOff2 = await K.add({title: 'Second call'});
            o.visitorOff2 = (await V.publicSide(C, [o.addOff2.id])).view;
            await K.openTab(C); await K.box().check(); await sleep(200); o.keptNumber = (await K.formState()).count; o.on2 = await K.pressSave();
            o.visitorOn2 = await V.publicSide(C, [id, o.addOff2.id], {feed: isOjs});
            await visitor.close();
            fact('switch', o);
        });

        // Rules 3 and 4, td6: the entry, the page, the list, the search, the pages
        await step('list', async () => {
            const o = {};
            const C = st.T.path;
            await as(U.m, C); await go(C, '/submissions'); await okError();
            o.menu = await readNav();
            await K.nav().getByRole('link', {name: 'Announcements', exact: true}).first().click(); await page.waitForLoadState('load'); await idle(page).catch(() => {});
            o.fromEntry = `${await what()} tabs:${(await page.getByRole('tab').allInnerTexts()).map((x) => flat(x)).join(',')}`;
            o.adds = [];
            o.adds.push(await K.add({title: 'Call for papers', short: 'Deadline 1 June.', full: 'Send your manuscript to the editorial office.'}));
            o.adds.push(await K.add({title: 'Annual conference'}));
            o.adds.push(await K.add({title: 'Old news', expiry: day(-1)}));
            await page.reload(); await idle(page).catch(() => {}); o.at30 = await K.list(); await snap('list-30');
            o.adds.push(await K.add({title: 'Thirty-first'})); o.at31AtOnce = {pages: (await K.list()).pages, n: (await K.list()).rows.length};
            await page.reload(); await idle(page).catch(() => {}); o.at31 = await K.list(); await snap('list-31');
            const search = K.panel().locator('input[type="search"]');
            const calls = []; page.on('request', (r) => { if (/\/api\/v1\/announcements\?/.test(r.url())) calls.push({t: Date.now(), q: (decodeURIComponent(r.url()).match(/searchPhrase=([^&]*)&count=\d+&offset=(\d+)|searchPhrase=([^&]*)/) || [''])[0], off: (r.url().match(/offset=(\d+)/) || [])[1]}); });
            const clearBtn = K.panel().getByRole('button', {name: 'Clear search phrase', exact: true});
            // key by key, nothing else pressed
            const typed = async (phrase, {enter} = {}) => {
                await search.click(); await search.press('Control+a'); await search.press('Backspace'); await sleep(700); await idle(page).catch(() => {});
                const n0 = calls.length; for (const ch of phrase) { await page.keyboard.type(ch); await sleep(60); }
                const last = Date.now(); const atOnce = (await K.list()).rows.length;
                await sleep(1300); await idle(page).catch(() => {});
                const s = await K.list(); const r = {rows: s.rows, empty: s.empty, rowsAtLastKey: atOnce, calls: calls.slice(n0).map((c) => `${c.q} +${c.t - last}ms`), clear: await clearBtn.count()};
                if (enter) { const n1 = calls.length; await page.keyboard.press('Enter'); await sleep(1300); await idle(page).catch(() => {}); r.afterEnter = {rows: (await K.list()).rows, calls: calls.slice(n1).map((c) => c.q)}; }
                return r;
            };
            o.search = {};
            for (const p of ['call', 'CALL', 'cal', 'june', 'manuscript', 'call papers', 'papers call', 'june deadline', 'june call', 'manuscript june', 'editorial send', 'june conference', 'filler 1', '%', 'zzzqqq']) { o.search[p] = await typed(p, {enter: p === 'call' || p === 'zzzqqq'}); if (['call', 'june call', 'zzzqqq'].includes(p)) await snap(`list-search-${p.replace(/\W/g, '')}`); }
            // emptied with the keyboard alone, then with the button
            const n = (await typed('call')).rows.length; let n0 = calls.length; for (let i = 0; i < 4; i++) { await page.keyboard.press('Backspace'); await sleep(60); }
            const t1 = Date.now(); await sleep(1300); await idle(page).catch(() => {}); o.backspace = {before: n, after: (await K.list()).rows.length, calls: calls.slice(n0).map((c) => `${c.q} +${c.t - t1}ms`), clear: await clearBtn.count()};
            await typed('call'); n0 = calls.length; await loc(page, 'Search: "Clear search phrase"', clearBtn); await clearBtn.click(); await sleep(1000); await idle(page).catch(() => {});
            o.clearButton = {after: (await K.list()).rows.length, value: await search.inputValue(), calls: calls.slice(n0).map((c) => c.q), clear: await clearBtn.count(), focus: await page.evaluate(() => document.activeElement.type)};
            // text that arrives without a key (a paste from the mouse's menu): an input event and no key event
            await search.click(); n0 = calls.length; await page.keyboard.insertText('call'); await sleep(2000); await idle(page).catch(() => {});
            o.pasteNoKey = {value: await search.inputValue(), rows: (await K.list()).rows.length, calls: calls.slice(n0).length, clear: await clearBtn.count()}; await snap('list-paste-no-key');
            await page.keyboard.press('Shift'); await sleep(1300); await idle(page).catch(() => {}); o.pasteThenKey = {rows: (await K.list()).rows, calls: calls.slice(n0).map((c) => c.q)};
            await clearBtn.click().catch(() => {}); await sleep(1000); await idle(page).catch(() => {});
            // from page 2
            const pager = K.panel().locator('.pkpPagination'); await loc(page, 'Announcements list: the page controls', pager);
            await pager.getByRole('button', {name: /Next/}).first().click(); await sleep(800); await idle(page).catch(() => {}); o.page2 = await K.list(); await snap('list-page2');
            o.fromPage2 = await typed('call'); o.fromPage2Cleared = null; await clearBtn.click().catch(() => {}); await sleep(1000); await idle(page).catch(() => {}); o.fromPage2Cleared = {n: (await K.list()).rows.length, current: (await K.list()).current};
            // "View": a live one, an expired one; "Edit" while a phrase is held
            for (const w of ['Call for papers', 'Old news']) {
                await K.openPage(C); const windows = page.context().pages().length;
                await typed(w.split(' ')[0].toLowerCase()); await K.row(w).getByRole('link', {name: 'View', exact: true}).click(); await page.waitForLoadState('load'); await idle(page).catch(() => {});
                (o.view = o.view || {})[w] = {what: await what(), sameWindow: page.context().pages().length === windows}; await snap(`list-view-${w.split(' ')[0]}`);
            }
            // the page left on "Announcement Types", then a reload
            await K.openPage(C); await page.getByRole('tab', {name: 'Announcement Types', exact: true}).click(); await idle(page).catch(() => {}); await sleep(800); o.typesTab = {url: rel(page.url()), text: flat(await page.locator('main').innerText(), 200)}; await snap('list-types-tab');
            // Rule 1: another journal's page shows none of these, nor their type
            await as(U.m, st.S.path); o.otherJournal = await K.openPage(st.S.path);
            await page.getByRole('tab', {name: 'Announcement Types', exact: true}).click(); await idle(page).catch(() => {}); await sleep(800); o.otherJournalTypes = flat(await page.locator('main').innerText(), 200);
            const id = o.adds[0].id; o.foreignId = `${await go(st.L.path, `/announcement/view/${id}`)} ${await what()}`;
            fact('list', o);
        });

        // Rule 4: the page controls, with three pages
        await step('pages', async () => {
            const o = {};
            const C = tag('u12k1p');
            await app.api.createContext({tag: C, context: {name: `U12 K1 p ${C}`, acronym: 'U12', country: 'CA'}, enableAnnouncements: true, users: [{username: U.m, roles: ['manager']}],
                announcements: Array.from({length: 61}, (_, i) => ({title: `Post ${String(i + 1).padStart(2, '0')}`}))});
            const answers = []; page.on('response', async (r) => { if (/\/api\/v1\/announcements\?/.test(r.url())) { const b = await r.json().catch(() => ({})); answers.push(`offset=${(r.url().match(/offset=(\d+)/) || [])[1]} ${r.status()} itemsMax=${b.itemsMax} items=${(b.items || []).length}`); } });
            const brief = async () => { const l = await K.list(); return {n: l.rows.length, first: l.rows[0], pages: l.pages, current: l.current, empty: l.empty}; };
            const press = async (name) => { await K.panel().locator('.pkpPagination').getByRole('button', {name}).first().click(); await sleep(900); await idle(page).catch(() => {}); return brief(); };
            await as(U.m, C); await K.openPage(C); o.first = await brief(); await snap('pages-1');
            o.controls = await K.panel().locator('.pkpPagination button').evaluateAll((els) => els.map((e) => `${e.getAttribute('aria-label') || ''}/${e.innerText.trim()}${e.disabled ? ' (disabled)' : ''}`));
            o.two = await press(/^(Go to Page )?2$/i); await snap('pages-2');
            await sleep(3000); o.twoLater = await brief();
            // on page 2: an edit, then the ways back to the other pages
            await K.panel().locator('.listPanel__item').first().getByRole('button', {name: 'Edit', exact: true}).click(); const d = K.dlg(); await d.locator('input[name^="title"]').first().waitFor({timeout: T}); await idle(page).catch(() => {});
            await d.locator('input[name^="title"]').first().fill('Post edited on page 2'); await d.getByRole('button', {name: 'Save', exact: true}).click(); await K.closed(); await idle(page).catch(() => {}); o.afterEdit = await brief();
            await page.getByRole('tab', {name: 'Announcement Types', exact: true}).click(); await sleep(800); await page.getByRole('tab', {name: 'Announcements', exact: true}).first().click(); await sleep(800); o.afterTabs = await brief();
            await page.reload(); await idle(page).catch(() => {}); o.afterReload = await brief();
            o.three = await press(/^(Go to Page )?3$/i); await snap('pages-3');
            // its only row deleted
            await K.panel().locator('.listPanel__item').first().getByRole('button', {name: 'Delete', exact: true}).click(); await K.dlg().waitFor({timeout: T});
            await K.dlg().getByRole('button', {name: 'Yes', exact: true}).click(); await K.closed(); await idle(page).catch(() => {}); o.lastRowDeleted = await brief(); await snap('pages-3-emptied');
            await K.openPage(C); o.next = await press(/Next/);
            // a search with more than one page of rows, from its second page
            await K.openPage(C); await K.panel().locator('input[type="search"]').click(); await page.keyboard.type('post'); await sleep(1300); await idle(page).catch(() => {}); o.search = await brief(); if (o.search.pages) o.searchTwo = await press(/Next/);
            o.answers = answers; fact('pages', o);
        });

        // Actors rows 1-3, Rule 3: one account per permission level, announcements on
        await step('levels', async () => {
            const o = {};
            const C = st.L.path;
            for (const k of ['m', ...(isOps ? [] : ['ed', 'pe']), 'se', 'ast', 'au', ...(isOps ? [] : ['rev']), 'rd']) {
                const r = {};
                await as(U[k], C); await go(C, '/submissions'); r.err = await okError(); r.landed = await what(); r.menu = labels(await readNav()); await snap(`levels-${k}-menu`);
                const code = await go(C, '/management/settings/website'); r.website = `${code} ${await what()}`; await snap(`levels-${k}-website`);
                if (/^H1/.test(r.website.replace(/^\d+ /, ''))) { await K.pressTab(); r.tab = await K.formState(); }
                const p = await K.openPage(C); r.page = p; await snap(`levels-${k}-page`);
                if (p.rows) r.crud = await K.crud(k);
                r.site = `${await go('index', '/admin/settings')} ${await what()}`;
                o[k] = r; await as(null);
            }
            await go(C, '/management/settings/announcements'); o.signedOut = await what();
            fact('levels', o);
        });

        // Actors rows 1-2, td2: the Site Administrator by the role held in the context
        await step('admin', async () => {
            const o = {};
            for (const [k, X] of Object.entries(st.X)) {
                const r = {roles: X.roles};
                await as('admin', X.path); await go(X.path, '/submissions'); r.err = await okError(); r.menu = labels(await readNav()); await snap(`admin-${k}-menu`);
                const entry = K.nav().getByRole('link', {name: 'Announcements', exact: true}).first();
                if (await entry.count().catch(() => 0)) { await entry.click(); await page.waitForLoadState('load'); await idle(page).catch(() => {}); r.err2 = await okError(); r.pressed = await what(); await snap(`admin-${k}-pressed`); }
                r.page = await K.openPage(X.path); await snap(`admin-${k}-page`);
                const code = await go(X.path, '/management/settings/website'); r.website = `${code} ${await what()}`;
                if (/^\d+ H1/.test(r.website)) { await K.pressTab(); r.tab = await K.formState(); }
                await snap(`admin-${k}-website`);
                if (k === 'none-on') { r.elsewhere = {}; for (const a of ['/stats/publications/publications', '/management/tools', '/dois', '/submissions']) { const x = await go(X.path, a); await okError(); r.elsewhere[a] = {what: `${x} ${await what()}`, menu: labels(await readNav())}; } }
                if (r.page.rows && k === 'sub-on') { await K.openPage(X.path); r.crud = await K.crud('admin'); }
                o[k] = r; await as(null);
            }
            fact('admin', o);
        });

        // Actors preamble, Rule 3, Settings bullet 5, td1: "Permit changes to Settings"
        await step('roles', async () => {
            const o = {};
            const C = tag('u12k1r'); // its own each time: the part unticks a role's box and may stop half way
            const again = (k, role) => ({username: U[k], roles: [role], givenName: 'Kim', familyName: 'Second'});
            const c = await app.api.createContext({tag: C, context: {name: `U12 K1 r ${C}`, acronym: 'U12', country: 'CA'}, enableAnnouncements: true,
                users: [again('m', 'manager'), again('n', 'manager'), ...(isOps ? [] : [again('ed', 'editor'), again('pe', 'productionEditor')])]});
            const names = {mgr: {ojs: 'Journal manager', omp: 'Press manager', ops: 'Preprint Server manager'}[app.name], ed: {ojs: 'Journal editor', omp: 'Press editor'}[app.name], pe: 'Production editor'};
            const flags = () => sql(app, `select g.setting_value || ' permit=' || ug.permit_settings from user_groups ug join user_group_settings g on g.user_group_id = ug.user_group_id and g.setting_name = 'nameLocaleKey' where ug.role_id = 16 and ug.context_id = ${Number(c.contextId)} order by 1`).split('\n');
            const openRoles = async () => { await go(C, '/management/settings/access'); await page.getByRole('tab', {name: 'Roles', exact: true}).click(); await idle(page).catch(() => {}); await page.locator('tr.gridRow').first().waitFor({timeout: T}); await sleep(500); };
            const openEdit = async (name, shotName) => {
                await openRoles();
                // by the "Role Name" cell alone: "Journal Manager" is also a permission level, and a saved row changes its place
                const at = await page.locator('tr.gridRow').evaluateAll((els, n) => els.findIndex((e) => e.querySelector('td').innerText.replace(/\s+/g, ' ').trim().replace(/^Settings /, '') === n), name);
                if (at < 0) throw new Error(`no row "${name}"`);
                const row = page.locator('tr.gridRow').nth(at); await row.locator('a.show_extras').click(); await sleep(500);
                const next = row.locator('xpath=following-sibling::tr[1]'); const controls = flat(await next.innerText(), 60);
                await next.getByRole('link', {name: 'Edit', exact: true}).click();
                const form = page.locator('#userGroupForm'); await form.waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(600);
                const box = form.getByRole('checkbox', {name: 'Permit changes to Settings'});
                const state = {controls, ticked: await box.isChecked().catch(() => null), grayed: await box.isDisabled().catch(() => null)};
                await snap(shotName); return {form, box, state};
            };
            const ok = async (form, shotName) => {
                const t0 = Date.now(); const w = page.waitForResponse((x) => x.url().includes('update-user-group'), {timeout: 15_000}).catch(() => null);
                await form.getByRole('button', {name: 'OK'}).click(); const code = (await w)?.status() ?? null; await idle(page).catch(() => {}); await sleep(1500);
                const s = await snap(shotName); return {code, dialogs: K.since(t0), notices: s.notices, flags: flags()};
            };
            const see = async (u, word, crud) => {
                await as(u, C); await go(C, '/submissions'); const r = {err: await okError(), menu: labels(await readNav())}; await snap(`roles-${word}-menu`);
                const entry = K.nav().getByRole('link', {name: 'Announcements', exact: true}).first();
                if (await entry.count().catch(() => 0)) { await entry.click(); await page.waitForLoadState('load'); await idle(page).catch(() => {}); r.pressed = await what(); }
                r.page = await K.openPage(C); if (crud && r.page.rows) r.crud = await K.crud(word); else if (r.page.rows) r.add = await K.add({title: `${word} add`});
                const code = await go(C, '/management/settings/website'); r.website = `${code} ${await what()}`; await snap(`roles-${word}-website`);
                await as(null); return r;
            };
            o.flags0 = flags();
            await as(U.m, C); await openRoles(); await snap('roles-grid');
            o.head = (await page.locator('table th').allInnerTexts()).map((x) => flat(x)).filter(Boolean);
            o.rows = await page.locator('tr.gridRow').evaluateAll((els) => els.map((e) => `${[...e.querySelectorAll('td')].slice(0, 2).map((c) => c.innerText.replace(/\s+/g, ' ').trim()).join(' | ')}${e.querySelector('a.show_extras') ? ' [arrow]' : ''}`));
            for (const k of isOps ? [] : ['ed', 'pe']) {
                await as(U.m, C); let f = await openEdit(names[k], `roles-${k}-form`); const r = {window: f.state};
                await f.box.uncheck(); r.off = await ok(f.form, `roles-${k}-off`); await as(null);
                r.member = await see(U[k], `${k}off`, true);
                await as(U.m, C); f = await openEdit(names[k], `roles-${k}-form2`); r.window2 = f.state; await f.box.check(); r.on = await ok(f.form, `roles-${k}-on`); await as(null);
                r.memberAgain = await see(U[k], `${k}on`); o[k] = r;
            }
            const f = {}; await as(U.m, C); let w = await openEdit(names.mgr, 'roles-mgr-form'); f.window = w.state;
            if (!w.state.grayed) await w.box.uncheck();
            f.off = await ok(w.form, 'roles-mgr-off'); await as(null);
            f.same = await see(U.m, 'moff', true); f.other = await see(U.n, 'noff');
            await as('admin', C); w = await openEdit(names.mgr, 'roles-mgr-form-admin').catch((e) => ({error: flat(e.message, 200)})); f.adminWindow = w.state || w.error;
            if (w.box && !w.state.grayed) { await w.box.check(); f.on = await ok(w.form, 'roles-mgr-on'); }
            await as(null); f.again = await see(U.m, 'mon'); o.mgr = f;
            fact('roles', o);
        });

        // Purpose, A8: every sentence once, on the script's own copy, where the queue is the script's alone
        await step('purpose', async () => {
            const o = {};
            const own = await ownServer(app);
            const b = await launch(own.app);
            try {
                sql(own.app, 'delete from jobs');
                const Q = kit(own.app, b.page, fact); b.page.setDefaultTimeout(15_000);
                const C = st.W.path, mailTo = `${U.rd}@mail.test`;
                await Q.as(U.m, C); await Q.openTab(C);
                if (await Q.box().isChecked()) { await Q.box().uncheck(); await Q.pressSave(); }
                await Q.openPage(C); let t0 = new Date();
                o.off = await Q.add({title: 'Notice while off', short: 'Nobody can read this yet.', email: true});
                let j = cli(own.app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); o.offJobs = flat(j.stdout + j.stderr, 400);
                let m = await app.mail.find({to: mailTo, subject: 'Notice while off', since: t0}).catch((e) => ({error: flat(e.message, 200)}));
                o.offMail = {subject: m.Subject || m.subject, text: flat(m.Snippet || m.error, 500)};
                await Q.go(C, '/submissions'); await Q.as(null);
                o.offReader = await Q.publicSide(C, [o.off.id]);
                // switched on: the whole of the Purpose
                await Q.as(U.m, C); await Q.openTab(C); await Q.box().check(); await sleep(200); await Q.count().fill('3'); o.on = await Q.pressSave();
                await Q.openPage(C); t0 = new Date();
                o.full = await Q.add({title: 'Summer school', short: 'A week in July.', full: 'The whole programme of the week.', image: PICTURE, expiry: day(5), email: true, shotName: 'purpose-panel'});
                o.expired = await Q.add({title: 'Closed already', expiry: day(-1)});
                j = cli(own.app, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); o.onJobs = flat(j.stdout + j.stderr, 400);
                o.mail = {};
                for (const u of [U.rd, U.m, 'admin']) { m = await app.mail.find({to: u === 'admin' ? 'admin@mail.test' : `${u}@mail.test`, subject: 'Summer school', since: t0}).catch((e) => ({error: flat(e.message, 200)})); o.mail[u] = m.Subject || m.subject || m.error; }
                await Q.as(null);
                o.reader = await Q.publicSide(C, [o.full.id, o.expired.id], {name: 'purpose', feed: isOjs});
                await Q.go(C, `/announcement/view/${o.full.id}`); await Q.snap('purpose-view'); o.view = {main: flat(await b.page.locator('.pkp_structure_main').innerText(), 300), images: await b.page.locator('.pkp_structure_main img').evaluateAll((els) => els.map((e) => `${e.alt} ${e.naturalWidth}`))};
            } finally { await b.close(); await own.close(); }
            fact('purpose', o);
        });

        // Purpose, Rules 1 and 2, Settings bullets 1 and 3: the site's own set on, and the home page of a journal
        // that lists nothing: its box unticked, and ticked with "Display on Homepage" empty; on the script's own copy
        await step('site', async () => {
            const o = {};
            const own = await ownServer(app);
            const b = await launch(own.app);
            try {
                const Q = kit(own.app, b.page, fact); b.page.setDefaultTimeout(15_000);
                await Q.as('admin'); await Q.go('index', '/admin/settings');
                await b.page.locator('#announcements-button').first().click(); await idle(b.page).catch(() => {}); await sleep(600);
                const form = b.page.locator('form').filter({has: b.page.locator('input[name="enableAnnouncements"]')}).first();
                await form.getByRole('checkbox', {name: 'Enable announcements', exact: true}).check(); await sleep(300);
                await form.locator('input[name="numAnnouncementsHomepage"]').fill('2');
                const w = b.page.waitForResponse((r) => /\/api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
                await form.getByRole('button', {name: 'Save', exact: true}).click(); o.siteSave = (await w)?.status() ?? null; await idle(b.page).catch(() => {}); await sleep(600); await Q.snap('site-settings-saved');
                await b.page.locator('#announcement-items-button').first().click(); await sleep(600);
                Q.panel = () => b.page.locator('.listPanel:visible').first();
                o.siteAdd = await Q.add({title: 'Site-wide news'}); await Q.snap('site-list'); await Q.as(null);
                o.siteHome = `${await Q.go('index')} ${flat(await b.page.locator('body').innerText(), 400)}`; await Q.snap('site-home');
                const never = st.X['mng-off'].path;
                o.boxNeverTicked = await Q.publicSide(never, [], {name: 'site-never-ticked'});
                await Q.as(U.m, st.S.path); await Q.openTab(st.S.path); o.emptyNumber = await Q.formState(); await Q.as(null);
                o.tickedNoNumber = await Q.publicSide(st.S.path, [], {name: 'site-ticked-no-number'});
                await Q.as(U.m, st.S.path); await Q.openTab(st.S.path); await Q.count().fill('0'); o.zeroSave = await Q.pressSave(); await Q.as(null);
                o.tickedZero = (await Q.publicSide(st.S.path, [])).home;
                o.journalOwn = (await Q.publicSide(st.W.path, [])).home;
                await Q.as(U.m, st.S.path); o.journalList = (await Q.openPage(st.S.path)).rows;
            } finally { await b.close(); await own.close(); }
            fact('site', o);
        });

        // Rule 2: the feed's addresses while the plugin is off (OJS); Actors row 3: the Site Settings with several
        // journals and with one (the others' rows deleted in the script's own copy)
        await step('one', async () => {
            const o = {};
            if (isOjs) for (const k of ['mng-off', 'mng-on']) { o[`feed-${k}`] = {}; for (const f of ['atom', 'rss', 'rss2']) { const code = await go(st.X[k].path, `/gateway/plugin/AnnouncementFeedGatewayPlugin/${f}`); o[`feed-${k}`][f] = `${code} ${await what()}`; } }
            const own = await ownServer(app);
            const b = await launch(own.app);
            try {
                const Q = kit(own.app, b.page, fact); b.page.setDefaultTimeout(15_000);
                const {table, id} = app.contextTables;
                const count = () => sql(own.app, `select count(*) from ${table}`);
                const tabs = async () => ({contexts: count(), code: await Q.go('index', '/admin/settings'), tabs: await b.page.locator('[role="tab"]').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => e.innerText.trim()))});
                await Q.as('admin'); o.several = await tabs(); await Q.snap('one-several');
                try { sql(own.app, `delete from ${table} where ${id} <> (select ${id} from ${table} where path = '${app.contextPath}')`); } catch (e) { o.deleteError = flat(e.message, 400); }
                await Q.go('index', '/admin'); o.one = await tabs(); await Q.snap('one-single');
            } finally { await b.close(); await own.close(); }
            fact('one', o);
        });
    } finally { await close(); }
});
