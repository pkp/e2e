// U08 on stable-3_5_0, claim check K1: the Navigation tab's menus and the menu
// window, journal and site. Spec: lines/stable-3_5_0/docs/specs/
// U08-navigation-menus-and-site-chrome.md, Fields (the tab, the menu window) and
// Rules 1-9; register A8, A10, A15; footnotes v2-v6, v8, v15, f-a8, f-a10, f-a15.
//
// Needs lib.js beside it (helpers, not run by itself). Nothing else is read.
// Seeds per app (state file u35k1-state[-<PROBE_RUN>]-<app>.json):
//   A  untouched menus, announcements off: fresh icons drag keys save     L  slot leave
//   N  announcements on, one unread task for the manager: nest subs (M has the unread task too)
//   B  add areas a15 remove     D  empty     M  lang (English and French forms)
// Phases (PHASES=a,b; default all but `site`): seed fresh icons drag slot leave keys
//   save nest subs add areas a15 remove empty lang control; `site` adds and
//   removes a menu and an item of the site's own set, so run it last; `siteprimary`
//   shows a menu on the site's pages for some seconds: bin/app-lock.sh exclusive.
// Run, per app and twice from the start (PROBE_RUN=r1, r2):
//   PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U08-stable-3_5_0 PROBE_AGENT=ccK1 PROBE_RUN=r1 \
//   bin/app-lock.sh shared <app> -- node bin/probe.js <app> \
//   lines/stable-3_5_0/shared/playwright/checks/U08-stable-3_5_0/K1/k1.js
//   then the same with PHASES=site, and with PHASES=siteprimary under the exclusive lock
const fs = require('fs');
const {forEachApp, launch, signOut, screen, record, shot, loc, idle, tag, outFile} = require('../../../probe');
const L = require('./lib.js');
const {sleep, snap, as, openNav, grids, openMenu, panels, brief, winState, drag, save, header, hd, WAYS, isOpen, titleBox, areaList} = L;

const ALL = ['seed', 'fresh', 'icons', 'drag', 'slot', 'leave', 'keys', 'save', 'nest', 'subs', 'add', 'areas', 'a15', 'remove', 'empty', 'lang', 'control'];
const PHASES = process.env.PHASES ? process.env.PHASES.split(',') : ALL;
const PRIMARY = 'Primary Navigation Menu', USER = 'User Navigation Menu';

forEachApp(async (app) => {
    const file = outFile('u35k1-state.json');
    const log = (p, o) => console.log(`[k1] ${app.name} ${p} ${JSON.stringify(o)}`);
    let S = fs.existsSync(file) && !process.env.RESEED ? JSON.parse(fs.readFileSync(file)) : null;
    if (!S) {
        const role = {mgr: 'manager', ed: app.name === 'ops' ? 'manager' : 'editor', au: 'author', rd: 'reader'};
        const mk = async (p, users, extra = {}) => {
            const t = tag(`u35k1${p}`);
            await app.api.createContext({tag: t, users: users.map((u) => ({username: t + u, roles: [role[u]]})), ...extra});
            return {path: t, ...Object.fromEntries(users.map((u) => [u, t + u]))};
        };
        S = {
            A: await mk('a', ['mgr', 'ed', 'rd']),
            L: await mk('l', ['mgr']),
            N: await mk('n', ['mgr', 'au'], {enableAnnouncements: true}),
            B: await mk('b', ['mgr']),
            D: await mk('d', ['mgr']),
            M: await mk('m', ['mgr', 'au'], {context: {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']}}),
        };
        for (const c of [S.N, S.M]) await app.api.createSubmission({tag: `${c.path}s`, context: c.path, submitter: c.au, title: `Unassigned ${c.path}`});
        fs.writeFileSync(file, JSON.stringify(S, null, 1));
    }
    const {A, N, B, D, M, L: V} = S;
    const top = app.name === 'omp' ? 'Catalog' : 'Archives';   // a top-level item with nothing under it
    const aboutIt = {ojs: 'About the Journal', omp: 'About the Press', ops: 'About the Server'}[app.name];

    const phase = async (name, fn) => {
        if (!PHASES.includes(name)) return;
        const {page, close} = await launch(app);
        const out = {};
        const d = L.watchDialogs(page);
        try { await fn({page, out, d}); } catch (e) { out.FAILED = String(e.stack || e).slice(0, 900); await snap(page, `x-${name}-failed`).catch(() => {}); console.log(`[k1] ${app.name} ${name} FAILED ${out.FAILED}`); } finally {
            record(`y-${name}`, out);
            await close();
        }
    };

    // Rules 1-4: untouched tables, both windows, "Add Menu"; two managers and the public header
    await phase('fresh', async ({page, out, d}) => {
        out.header = hd(await header(page, app, A.path));
        for (const who of ['admin', 'mgr', 'ed']) {
            await as(page, A[who] || who, A.path);
            await openNav(page, app, A.path);
            const g = await grids(page);
            out[who] = {menus: g.menus, items: {...g.items, count: g.items.rows.length}};
            await snap(page, `10-fresh-tab-${who}`, {grids: g});
        }
        out.controls = {menu: await L.rowControls(page, 'menus', PRIMARY), item: await L.rowControls(page, 'items', 'Search')};
        delete out.controls.menu.ctl; delete out.controls.item.ctl;
        await snap(page, '11-fresh-row-controls');
        for (const [k, t, via] of [['add', null], ['primaryTitle', PRIMARY, 'title'], ['primaryEdit', PRIMARY, 'edit'], ['userTitle', USER, 'title'], ['userEdit', USER, 'edit']]) {
            await openNav(page, app, A.path);
            await openMenu(page, t, via);
            const p = await panels(page);
            out[k] = {state: await winState(page), panels: brief(p), heads: [p.assigned.head, p.unassigned.head], rects: [p.assigned.rect, p.unassigned.rect], winRect: await L.win(page).evaluate((e) => { const r = (e.querySelector('form').parentElement).getBoundingClientRect(); return [r.x, r.width, innerWidth]; })};
            await snap(page, `12-fresh-window-${k}`, {panels: p});
            if (k === 'add') { await loc(page, 'menu window: Title', titleBox(page)); await loc(page, 'menu window: area list', areaList(page)); await loc(page, 'menu window: Save', L.saveBtn(page)); await loc(page, 'menu window: Cancel', L.cancelLink(page)); await loc(page, 'menu window: Assigned panel', page.locator('#pkpNavAssigned')); await loc(page, 'menu window: Unassigned panel', page.locator('#pkpNavUnassigned')); }
            await WAYS.cancel(page); await sleep(700);
        }
        out.dialogs = d.take();
        log('fresh', {header: out.header, menus: out.mgr.menus, edMenus: out.ed.menus.rows, adminMenus: out.admin.menus.rows, items: out.mgr.items, controls: out.controls, add: out.add, primary: out.primaryTitle.panels, primaryEdit: out.primaryEdit.state.headings, user: out.userTitle.panels, dialogs: out.dialogs});
    });

    // Rule 7: every icon of both windows
    await phase('icons', async ({page, out, d}) => {
        await as(page, A.mgr, A.path);
        for (const m of [PRIMARY, USER]) {
            await openNav(page, app, A.path);
            await openMenu(page, m);
            const p = await panels(page);
            out[m] = {panels: brief(p), notices: {}};
            for (const side of ['assigned', 'unassigned']) {
                const all = p[side].items.flatMap((i) => [i, ...(i.under || [])]);
                for (const i of all) for (const k of i.icons) {
                    const t = i.title.replace(/ \d+$/, '');
                    const first = !out.shot?.[k]; (out.shot ||= {})[k] = true;
                    const r = await L.pressIcon(page, t, side[0].toUpperCase() + side.slice(1), k, first ? `20-icons-${k}` : null);
                    out[m].notices[`${side} ${t} ${k}`] = r;
                    if (first) out[`color-${k}`] = i.iconColors;
                }
            }
            // the Notice left with Escape: what stays?
            await L.itemBox(page, m === PRIMARY ? 'About' : 'Register', 'Assigned').locator('.btnConditionalDisplay').click();
            await sleep(700); await page.keyboard.press('Escape'); await sleep(900);
            out[m].noticeEscape = {boxes: await L.box(page), windowOpen: await isOpen(page)};
            if (await isOpen(page)) { await WAYS.cancel(page).catch((e) => { out[m].cancelAfter = String(e).slice(0, 200); }); await sleep(500); }
        }
        out.dialogs = d.take();
        for (const m of [PRIMARY, USER]) log(`icons ${m}`, {panels: out[m].panels, n: Object.fromEntries(Object.entries(out[m].notices).map(([k, v]) => [k, [v.box.map((b) => `${b.heading} | ${b.text} | ${b.buttons}`).join(' ## '), v.after]])), esc: out[m].noticeEscape, colors: [out['color-eye'], out['color-warning']], dialogs: out.dialogs});
    });

    // Rule 5 (unsaved; each part on a freshly opened window), Rule 7b's icon following the arrangement
    await phase('drag', async ({page, out, d}) => {
        await as(page, A.mgr, A.path);
        const fresh = async () => { if (await isOpen(page)) { await WAYS.cancel(page); await sleep(600); } await openNav(page, app, A.path); await openMenu(page, PRIMARY); };
        const step = async (k, title, from, to, o = {}) => { const r = await drag(page, title, from, to, o); out[k] = {...r, ...brief(await panels(page))}; return r; };
        await fresh();
        await step('slot1 Search held over the slot of ' + top, 'Search', 'Unassigned', {slot: top}, {shotAs: '30-drag-slots', drop: false});
        await page.mouse.up(); await sleep(500);
        out['1 Search in the slot'] = brief(await panels(page));
        await snap(page, '31-drag-search-dropped');
        await step('2 Search out again', 'Search', 'Assigned', {panel: 'Unassigned'});
        await fresh();
        await step('3a About straight into the slot right above it', 'About', 'Assigned', {slot: app.name === 'ops' ? 'Archives' : 'Announcements'}, {straight: true, shotAs: '32-drag-about-straight'});
        await fresh();
        await step('3 About under Announcements', 'About', 'Assigned', {slot: 'Announcements'}, {shotAs: '32-drag-about-held'});
        await snap(page, '33-drag-about-under-announcements');
        await step('4 Search held with a nested list', 'Search', 'Unassigned', {slot: top === 'Archives' ? 'Archives' : 'Catalog'});
        await step('5 Announcements to the right', 'Announcements', 'Assigned', {panel: 'Unassigned'});
        await snap(page, '34-drag-branch-out');
        await fresh();
        await step('6 About to the right', 'About', 'Assigned', {panel: 'Unassigned'});
        await step('7 About held over a nested item', 'About', 'Unassigned', {before: 'Announcements'});
        await fresh();
        await step('8 Search dropped on the nested Contact', 'Search', 'Unassigned', {onto: 'Contact'});
        await fresh();
        await step('8b Search between nested items', 'Search', 'Unassigned', {before: 'Submissions'});
        await fresh();
        await step('9 reorder: ' + top + ' by the sort icon', 'Announcements', 'Assigned', {before: app.name === 'ops' ? 'Archives' : top}, {hold: 'sort'});
        await fresh();
        if (app.name === 'ops') await step('9b reorder Archives first', 'Archives', 'Assigned', {before: 'Announcements'}, {hold: 'sort'});
        for (const hold of ['blank', 'eye', 'warning']) { await fresh(); await step(`10 held by ${hold}`, 'About', 'Assigned', {panel: 'Unassigned'}, {hold}); out[`10 held by ${hold}`].boxes = await L.box(page); if (out[`10 held by ${hold}`].boxes.length) { await L.topBox(page).getByRole('button', {name: 'OK', exact: true}).click().catch(() => {}); await sleep(500); } }
        await fresh();
        out['11 reopened after cancelled drags'] = brief(await panels(page));
        await WAYS.cancel(page); await sleep(500);
        out.header = hd(await header(page, app, A.path));
        out.dialogs = d.take();
        for (const [k, v] of Object.entries(out)) log(`drag ${k}`, v);
    });

    // Rule 5: a held item taken in one straight, slow line to a visible slot and kept there two seconds
    await phase('slot', async ({page, out, d}) => {
        await as(page, V.mgr, V.path);
        const first = {ojs: 'Current', omp: 'Catalog', ops: 'Announcements'}[app.name], second = {ojs: 'Archives', omp: 'Announcements', ops: 'Archives'}[app.name], last = app.name === 'ops' ? 'Archives' : 'Announcements';
        for (const [title, from, slot] of [[second, 'Assigned', first], ['About', 'Assigned', last], ['About', 'Assigned', first], [first, 'Assigned', second], ['Search', 'Unassigned', first], ['Search', 'Unassigned', second], ['Search', 'Unassigned', last], ['Register', 'Unassigned', first]]) {
            const k = `${title} into the slot of ${slot}`;
            if (out[k]) continue;
            await openNav(page, app, V.path); await openMenu(page, PRIMARY);
            const r = await drag(page, title, from, {slot}, {straight: true, slow: true, shotAs: `35-slot-${title}-${slot}`});
            out[k] = {landed: r.landed, slots: r.slots, after: brief(await panels(page)).assigned};
            await WAYS.cancel(page); await sleep(500);
        }
        out.dialogs = d.take();
        log('slot', out);
    });

    // Rule 6a
    await phase('leave', async ({page, out, d}) => {
        await as(page, V.mgr, V.path);
        const change = {
            nothing: async () => {},
            title: async () => { await titleBox(page).click(); await page.keyboard.type('x'); await page.keyboard.press('Tab'); await sleep(200); },
            titleCaretStillIn: async () => { await titleBox(page).click(); await page.keyboard.type('x'); },
            area: async () => { await areaList(page).selectOption({label: 'None'}); await sleep(200); },
            drag: async () => { const r = await drag(page, 'Search', 'Unassigned', {before: top}); if (!r.landed) throw new Error('drag did not land'); },
            refusedThenTyped: async () => { await change.refused(); await titleBox(page).click(); await page.keyboard.type('x'); await page.keyboard.press('Tab'); await sleep(200); },
            refused: async () => { await titleBox(page).fill(USER); const s = await save(page, {wait: 1500}); if (!s.open) throw new Error('not refused'); },
        };
        const states = process.env.STATES ? process.env.STATES.split(',') : ['nothing', 'title', 'titleCaretStillIn', 'area', 'drag', 'refused', 'refusedThenTyped'];
        for (const st of states) for (const way of ['cancel', 'back', 'escape', 'beside']) {
            const key = `${st} / ${way}`;
            await openNav(page, app, V.path);
            await openMenu(page, PRIMARY);
            const before = await panels(page);
            await change[st]();
            d.take(); d.answer = 'dismiss';
            await WAYS[way](page); await sleep(900);
            const r = {asked: d.take(), open: await isOpen(page)};
            if (r.asked.length) {
                r.keptAfterCancel = r.open && {title: await titleBox(page).inputValue(), area: (await winState(page)).area.label};
                if (key === 'title / back') await snap(page, '40-leave-kept');
                d.answer = 'accept';
                await WAYS[way](page); await sleep(900);
                r.second = {asked: d.take(), open: await isOpen(page)};
                d.answer = 'dismiss';
            }
            r.boxes = (await L.box(page)).length;
            // the page afterwards: a leave question once the window is closed?
            await sleep(1600);
            await page.goto('about:blank').catch(() => {});
            r.pageLeftAfterClose = d.take();
            await openNav(page, app, V.path); await openMenu(page, PRIMARY);
            const s2 = await winState(page);
            r.reopened = {title: s2.title.value, area: s2.area.label, same: JSON.stringify(brief(await panels(page))) === JSON.stringify(brief(before))};
            out[key] = r;
            log('leave', {[key]: r});
        }
        // the page left while the window is open
        for (const st of ['nothing', 'title', 'titleCaretStillIn', 'area', 'drag', 'refused']) {
            await openNav(page, app, V.path); await openMenu(page, PRIMARY); await change[st](); d.take();
            await page.goto(app.url(`/index.php/${V.path}/management/settings/context`)).catch(() => {});
            await sleep(400);
            out[`page left, ${st}`] = d.take();
            log('leave', {[`page left, ${st}`]: out[`page left, ${st}`]});
        }
        out.header = hd(await header(page, app, V.path)); log('leave header', out.header);
    });

    // A8 and Enter
    await phase('keys', async ({page, out, d}) => {
        await as(page, A.mgr, A.path);
        const posts = []; page.on('request', (r) => { if (/update-navigation-menu/.test(r.url())) posts.push(r.method()); });
        const at = () => page.evaluate(() => { const e = document.activeElement; const i = e.closest('#pkpNavManagement li'); return `${e.tagName.toLowerCase()}${e.className ? '.' + String(e.className).split(' ')[0] : ''} "${(e.innerText || e.getAttribute('aria-label') || e.name || '').replace(/\s+/g, ' ').trim().slice(0, 50)}"${i ? ' in ' + i.querySelector('.item_title').innerText.trim() : ''}`; });
        await openNav(page, app, A.path); await openMenu(page, PRIMARY);
        const p0 = JSON.stringify(brief(await panels(page)));
        await titleBox(page).focus();
        out.walk = [];
        for (let i = 0; i < 26; i++) { await page.keyboard.press('Tab'); out.walk.push(await at()); }
        out.focusable = await page.evaluate(() => [...document.querySelectorAll('#pkpNavManagement li, #pkpNavManagement .item, #pkpNavManagement .item_title')].filter((e) => e.tabIndex >= 0 || e.hasAttribute('tabindex')).length);
        const eye = L.itemBox(page, 'About', 'Assigned').locator('.btnConditionalDisplay');
        for (const k of ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Alt+ArrowDown', 'Control+ArrowDown']) { await eye.focus(); await page.keyboard.press(k); await sleep(150); }
        out.movedByArrows = JSON.stringify(brief(await panels(page))) !== p0;
        for (const k of ['Enter', 'Space']) {
            await eye.focus(); await page.keyboard.press(k); await sleep(700);
            out[`${k} on an eye`] = (await L.box(page)).map((b) => `${b.heading} | ${b.text}`);
            await L.topBox(page).getByRole('button', {name: 'OK', exact: true}).click().catch(() => {}); await sleep(700);
        }
        out.movedAtAll = JSON.stringify(brief(await panels(page))) !== p0;
        // Enter in "Title": a menu's "Edit", then "Add Menu"
        for (const [k, m] of [['edit', PRIMARY], ['editUser', USER], ['add', null]]) {
            await openNav(page, app, A.path); await openMenu(page, m);
            await titleBox(page).click(); await page.keyboard.press('End');
            await page.keyboard.type(`Enter ${k}`);
            const typed = await titleBox(page).inputValue(); posts.length = 0;
            const n = L.timeNotices(page, 2500);
            await page.keyboard.press('Enter'); await sleep(1200);
            const b = await L.box(page);
            await snap(page, `50-keys-enter-${k}`, {box: b});
            const r = {typed, box: b, sent: posts.length, open: await isOpen(page), notices: await n};
            if (b.length) { await L.topBox(page).getByRole('button', {name: 'OK', exact: true}).click(); await sleep(700); r.afterOk = {open: await isOpen(page), title: await titleBox(page).inputValue().catch(() => null), sent: posts.length}; }
            if (await isOpen(page)) await WAYS.cancel(page).catch(() => {});
            await sleep(600);
            await openNav(page, app, A.path);
            r.rows = (await grids(page)).menus.rows.map((x) => x.title);
            out[`Enter ${k}`] = r;
        }
        out.dialogs = d.take();
        log('keys', out);
    });

    // Rule 3a's end, Rule 6: "About" to the top, saved
    await phase('save', async ({page, out, d}) => {
        await as(page, A.mgr, A.path);
        await openNav(page, app, A.path);
        out.before = (await grids(page)).menus.rows;
        await openMenu(page, PRIMARY);
        out.drag = await drag(page, 'About', 'Assigned', {before: app.name === 'omp' ? 'Catalog' : app.name === 'ops' ? 'Announcements' : 'Current'});
        out.arranged = brief(await panels(page));
        const other = await launch(app, {record: false});
        out.save = await save(page);
        out.cellAtOnce = (await grids(page)).menus.rows;
        await snap(page, '60-save-about-first', {out});
        out.publicNext = hd(await header(other.page, app, A.path)); await other.close();
        await openNav(page, app, A.path);
        out.cellReloaded = (await grids(page)).menus.rows;
        await openMenu(page, PRIMARY); out.reopened = brief(await panels(page)); await WAYS.cancel(page); await sleep(500);
        // "Edit" with a new title
        await openMenu(page, PRIMARY); await titleBox(page).fill('Main links'); out.rename = await save(page);
        out.renamedAtOnce = (await grids(page)).menus.rows.map((r) => r.title);
        out.dialogs = d.take();
        log('save', out);
    });

    // Rule 5a stored; Rule 4's count, an item in two menus
    await phase('nest', async ({page, out, d}) => {
        out.headerBefore = hd(await header(page, app, N.path));
        await as(page, N.mgr, N.path);
        await openNav(page, app, N.path);
        out.cells = (await grids(page)).menus.rows;
        await openMenu(page, USER); out.userWindow = brief(await panels(page)); await snap(page, '70-count-user-window'); await WAYS.cancel(page); await sleep(600);
        await openMenu(page, PRIMARY); out.primaryWindow = brief(await panels(page)); await snap(page, '71-count-primary-window');
        out.drag = await drag(page, 'About', 'Assigned', {slot: 'Announcements'});
        out.arranged = brief(await panels(page));
        out.save = await save(page);
        out.cellAtOnce = (await grids(page)).menus.rows;
        await openMenu(page, PRIMARY); out.reopened = brief(await panels(page)); await snap(page, '72-nest-reopened'); await WAYS.cancel(page); await sleep(600);
        // an item of one menu in a second
        await openNav(page, app, N.path); await openMenu(page, null);
        out.addPanels = brief(await panels(page));
        await titleBox(page).fill('Second menu');
        out.dash = await drag(page, 'Dashboard', 'Unassigned', {panel: 'Assigned'});
        out.second = await drag(page, 'Contact', 'Unassigned', {panel: 'Assigned'});
        out.secondArranged = brief(await panels(page));
        out.secondSave = await save(page);
        await openMenu(page, 'Second menu'); out.secondReopened = brief(await panels(page)); await WAYS.cancel(page); await sleep(600);
        await openMenu(page, PRIMARY); out.primaryAgain = brief(await panels(page)); await WAYS.cancel(page); await sleep(600);
        out.headerMgr = hd(await header(page, app, N.path));
        await signOut(page).catch(() => {});
        out.headerOut = hd(await header(page, app, N.path)); await snap(page, '73-nest-public');
        out.dialogs = d.take();
        log('nest', out);
    });

    // v6 (4)
    if (app.name === 'ojs') await phase('subs', async ({page, out, d}) => {
        await as(page, N.mgr, N.path);
        await openNav(page, app, N.path);
        for (const t of ['Subscriptions', 'My Subscriptions', 'Current Issue', 'Custom Page', 'Remote URL', 'Submissions']) if (['Subscriptions', 'My Subscriptions', 'Remote URL'].includes(t)) out[t] = await L.saveItem(page, {title: `T ${t}`, type: t, url: t === 'Remote URL' ? 'https://pkp.sfu.ca/' : null});
        out.types = out.Subscriptions.types; for (const t of ['Subscriptions', 'My Subscriptions', 'Remote URL']) delete out[t].types;
        await openNav(page, app, N.path); await openMenu(page, PRIMARY);
        out.window = brief(await panels(page));
        for (const t of ['T Subscriptions', 'T My Subscriptions']) out[`eye ${t}`] = await L.pressIcon(page, t, 'Unassigned', 'eye', `75-subs-${t.replace(/\W/g, '')}`);
        out.d1 = await drag(page, 'T Subscriptions', 'Unassigned', {before: 'Current'});
        out.d2 = await drag(page, 'T My Subscriptions', 'Unassigned', {before: 'Current'});
        out.arranged = brief(await panels(page));
        out.save = await save(page);
        out.headerMgr = hd(await header(page, app, N.path));
        await signOut(page).catch(() => {});
        out.headerOut = hd(await header(page, app, N.path));
        out.dialogs = d.take();
        log('subs', out);
    });

    // v2: "Add Menu" and its refusals; A10
    await phase('add', async ({page, out, d}) => {
        out.header0 = hd(await header(page, app, B.path));
        await as(page, B.mgr, B.path);
        const rows = async () => { await openNav(page, app, B.path); return (await grids(page)).menus.rows; };
        out.rows0 = await rows();
        await openMenu(page, null);
        out.opened = await winState(page);
        out.emptySave = await save(page, {wait: 7000}); await snap(page, '80-add-empty-title');
        await titleBox(page).click(); await page.keyboard.type('y'.repeat(260)); out.typed260 = (await winState(page)).title.length;
        await titleBox(page).fill('   '); out.blankTitle = await save(page, {wait: 7000}); if (out.blankTitle.open) await snap(page, '80-add-blank-title');
        if (!(await isOpen(page))) { await openNav(page, app, B.path); await openMenu(page, null); }
        await titleBox(page).fill(PRIMARY);
        const before = await winState(page);
        const p = save(page); await sleep(1500); await shot(page, '81-add-duplicate-title', {viewport: true}); out.dupTitle = await p; out.dupBefore = before;
        await snap(page, '81-add-duplicate-title');
        out.dupTitleAgain = await save(page);          // "Save" pressed again
        await titleBox(page).fill('Footer links'); await areaList(page).selectOption({label: 'primary'});
        const q = save(page); await sleep(1500); await shot(page, '82-add-area-taken', {viewport: true}); out.areaTaken = await q; await snap(page, '82-add-area-taken');
        await titleBox(page).fill(PRIMARY); out.both = await save(page);
        await titleBox(page).fill(PRIMARY); await areaList(page).selectOption({label: 'user'}); out.bothUser = await save(page);
        await WAYS.cancel(page); await sleep(600);
        out.rowsAfterRefusals = await rows();
        out.header1 = hd(await header(page, app, B.path));
        // A10
        await openNav(page, app, B.path); await openMenu(page, null); await titleBox(page).fill('primary navigation menu'); out.lower = await save(page);
        out.lowerAtOnce = (await grids(page)).menus.rows; out.lowerReloaded = await rows(); await snap(page, '83-add-two-menus-by-case');
        // "Edit": a new title; the title of another menu
        await openMenu(page, 'primary navigation menu'); await titleBox(page).fill('Side links'); out.editTitle = await save(page);
        out.editAtOnce = (await grids(page)).menus.rows.map((r) => r.title);
        await openMenu(page, 'Side links'); await titleBox(page).fill(PRIMARY); out.editDup = await save(page); await WAYS.cancel(page); await sleep(600);
        await openMenu(page, 'Side links'); await titleBox(page).fill('Links & more <i>here</i>'); out.markup = await save(page);
        out.markupRows = (await grids(page)).menus.rows.map((r) => r.title); await snap(page, '84-add-plain-text');
        await openMenu(page, out.markupRows.find((t) => /^Links/.test(t))); out.markupReopened = (await winState(page)).title.value;
        await titleBox(page).fill('z'.repeat(255)); out.long = await save(page); out.longRows = (await grids(page)).menus.rows.map((r) => r.title.length);
        // a menu's own title and area are no refusal
        await openNav(page, app, B.path); await openMenu(page, PRIMARY); out.same = await save(page);
        out.header2 = hd(await header(page, app, B.path));
        out.dialogs = d.take();
        for (const [k, v] of Object.entries(out)) log(`add ${k}`, v);
    });

    // Rule 8
    await phase('areas', async ({page, out, d}) => {
        const other = await launch(app, {record: false});
        const pub = async () => ({home: hd(await header(other.page, app, B.path)), about: hd(await header(other.page, app, B.path, '', '/about')), login: hd(await header(other.page, app, B.path, '', '/login'))});
        await as(page, B.mgr, B.path);
        const set = async (title, area) => { await openNav(page, app, B.path); await openMenu(page, title); await areaList(page).selectOption({label: area}); return save(page); };
        await openNav(page, app, B.path); await openMenu(page, null);
        out.options = (await winState(page)).area.options;
        await titleBox(page).fill('Footer links');
        out.drags = [await drag(page, 'Submissions', 'Unassigned', {panel: 'Assigned'}), await drag(page, 'Search', 'Unassigned', {panel: 'Assigned'})];
        out.addNone = await save(page); out.atNone = await pub();
        out.primaryNone = await set(PRIMARY, 'None'); out.emptyPrimary = await pub(); out.emptyPrimaryMgr = hd(await header(page, app, B.path));
        await other.page.goto(L.ctxUrl(app, B.path)); await snap(other.page, '85-areas-primary-empty');
        out.footerPrimary = await set('Footer links', 'primary'); out.footerShown = await pub(); out.footerShownMgr = hd(await header(page, app, B.path));
        out.userNone = await set(USER, 'None'); out.emptyUser = await pub(); out.emptyUserMgr = hd(await header(page, app, B.path));
        await other.page.goto(L.ctxUrl(app, B.path)); await snap(other.page, '86-areas-user-empty');
        out.restore = [await set('Footer links', 'None'), await set(PRIMARY, 'primary'), await set(USER, 'user')].map((x) => x.notices.map((n) => n.text));
        out.restored = await pub();
        await other.close();
        out.dialogs = d.take();
        for (const [k, v] of Object.entries(out)) log(`areas ${k}`, v);
    });

    // A15, Rule 3b
    await phase('a15', async ({page, out, d}) => {
        await as(page, B.mgr, B.path);
        await openNav(page, app, B.path); const cells = async () => (await grids(page)).menus.rows.filter((r) => r.title === PRIMARY || r.title === 'Footer links');
        out.c0 = await cells();
        out.rename = await L.saveItem(page, {edit: 'Contact', title: 'Reach us'}); delete out.rename.types;
        out.itemsAtOnce = (await grids(page)).items.rows; out.c1AtOnce = await cells(); await snap(page, '87-a15-after-rename');
        await openNav(page, app, B.path); out.c1Reloaded = await cells();
        out.removed = await L.removeRow(page, 'items', 'About', 'OK');
        out.items2AtOnce = (await grids(page)).items.rows; out.c2AtOnce = await cells(); await snap(page, '88-a15-after-remove');
        await openNav(page, app, B.path); out.c2Reloaded = await cells();
        out.added = await L.saveItem(page, {title: 'Our site', type: 'Remote URL', url: 'https://pkp.sfu.ca/'}); delete out.added.types;
        out.c3AtOnce = await cells(); out.itemsAdd = (await grids(page)).items.rows;
        await openMenu(page, 'Footer links'); out.drag = await drag(page, 'Our site', 'Unassigned', {panel: 'Assigned'}); out.save = await save(page); out.c4AtOnce = await cells();
        out.header = hd(await header(page, app, B.path));
        out.dialogs = d.take();
        log('a15', out);
    });

    // Rule 9
    await phase('remove', async ({page, out, d}) => {
        await as(page, B.mgr, B.path);
        await openNav(page, app, B.path);
        out.g0 = await grids(page);
        out.cancel = await L.removeRow(page, 'menus', PRIMARY, 'Cancel'); out.g1 = (await grids(page)).menus.rows.map((r) => r.title);
        out.ok = await L.removeRow(page, 'menus', PRIMARY, 'OK'); const g = await grids(page); out.g2 = g; await snap(page, '89-remove-done');
        await openNav(page, app, B.path); out.g3 = await grids(page);
        await openMenu(page, 'Footer links'); out.footer = brief(await panels(page)); await WAYS.cancel(page); await sleep(600);
        out.headerMgr = hd(await header(page, app, B.path)); await signOut(page).catch(() => {}); out.headerOut = hd(await header(page, app, B.path));
        out.dialogs = d.take();
        log('remove', {...out, g0: out.g0.menus.rows, itemsSame: JSON.stringify(out.g0.items.rows.slice().sort()) === JSON.stringify(out.g2.items.rows.slice().sort()), g2: out.g2.menus.rows, g3: out.g3.menus.rows, items: out.g3.items.rows});
    });

    // v4 (4): no items, no menus; a menu holding nothing
    await phase('empty', async ({page, out, d}) => {
        await as(page, D.mgr, D.path);
        await openNav(page, app, D.path);
        for (let n = 0; n < 25; n++) { const r = (await grids(page)).items.rows; if (!r.length) break; await L.removeRow(page, 'items', r[0], 'OK'); }
        out.noItemsAtOnce = await grids(page);
        await openNav(page, app, D.path); out.noItems = await grids(page); await snap(page, '90-empty-items');
        await openMenu(page, null); out.add = {panels: brief(await panels(page)), state: await winState(page)}; await snap(page, '91-empty-add-menu');
        await titleBox(page).fill('Enter here'); await titleBox(page).press('Enter'); await sleep(1500); out.enterWithNoIcons = {box: await L.box(page), open: await isOpen(page)};
        if (await isOpen(page)) out.saveEmpty = await save(page);
        await openNav(page, app, D.path); out.rows = (await grids(page)).menus.rows;
        out.header = hd(await header(page, app, D.path));
        await openNav(page, app, D.path);
        for (let n = 0; n < 8; n++) { const r = (await grids(page)).menus.rows; if (!r.length) break; await L.removeRow(page, 'menus', r[0].title, 'OK'); }
        out.noMenusAtOnce = (await grids(page)).menus; await openNav(page, app, D.path); out.noMenus = (await grids(page)).menus; await snap(page, '92-empty-both');
        out.header2 = hd(await header(page, app, D.path));
        out.dialogs = d.take();
        log('empty', out);
    });

    await phase('lang', async ({page, out, d}) => {
        await as(page, M.mgr, M.path);
        await openNav(page, app, M.path); out.en = await grids(page);
        await openMenu(page, null); const s = await winState(page); out.add = {boxes: s.titleBoxes, labels: s.labels, buttons: s.topButtons}; await snap(page, '95-lang-add-menu'); await WAYS.cancel(page); await sleep(500);
        await openNav(page, app, M.path); await openMenu(page, USER); out.userWindow = brief(await panels(page)); await snap(page, '95-lang-user-window'); await WAYS.cancel(page); await sleep(500);
        await openNav(page, app, M.path, 'fr_CA'); out.fr = await grids(page); await snap(page, '96-lang-french-tab');
        out.headerFr = hd(await header(page, app, M.path, 'fr_CA')); out.headerEn = hd(await header(page, app, M.path, 'en'));
        out.dialogs = d.take();
        log('lang', {add: out.add, userWindow: out.userWindow, en: out.en.items.rows, fr: out.fr.items.rows, frMenus: out.fr.menus.rows, headerFr: out.headerFr, headerEn: out.headerEn});
    });

    // Rule 1's other end: the seeded journal, read only
    await phase('control', async ({page, out}) => {
        await as(page, 'manager.maya', 'publicknowledge');
        await openNav(page, app, 'publicknowledge'); out.g = await grids(page); await snap(page, '97-control-publicknowledge');
        await openMenu(page, PRIMARY); out.primary = brief(await panels(page)); await WAYS.cancel(page); await sleep(500);
        log('control', {menus: out.g.menus.rows, items: out.g.items.rows, n: out.g.items.rows.length, primary: out.primary});
    });

    // v15: the site's own set, as admin; adds and removes one menu and one item
    await phase('site', async ({page, out, d}) => {
        for (const p of ['', '/login', '/user/register']) out[`public ${p || '/'}`] = hd(await header(page, app, 'index', '', p));
        await as(page, 'admin');
        await openNav(page, app, 'index'); out.g0 = await grids(page); await snap(page, 's0-site-tab');
        out.controls = [(await L.rowControls(page, 'menus', USER)).controls, (await L.rowControls(page, 'items', 'Login')).controls];
        await openMenu(page, null); out.add = {state: await winState(page), panels: brief(await panels(page))}; await snap(page, 's1-site-add-menu');
        out.refusedTitle = await (async () => { await titleBox(page).fill(USER); return save(page); })();
        await titleBox(page).fill('U35 site menu'); out.save = await save(page); out.g1 = (await grids(page)).menus.rows; await snap(page, 's2-site-menu-added');
        for (const via of ['title', 'edit']) { await openNav(page, app, 'index'); await openMenu(page, USER, via); out[`user ${via}`] = {state: await winState(page), panels: brief(await panels(page))}; await snap(page, `s3-site-user-menu-${via}`); await WAYS.cancel(page); await sleep(500); }
        // A15 on the site: an item of our own in our own menu
        await openNav(page, app, 'index');
        out.item = await L.saveItem(page, {title: 'U35 site link', type: 'Remote URL', url: 'https://pkp.sfu.ca/'});
        await openMenu(page, 'U35 site menu'); out.drag = await drag(page, 'U35 site link', 'Unassigned', {panel: 'Assigned'}); out.save2 = await save(page); out.g2 = (await grids(page)).menus.rows;
        out.rename = await L.saveItem(page, {edit: 'U35 site link', title: 'U35 renamed link'}); delete out.rename.types; out.g3AtOnce = (await grids(page)).menus.rows; await openNav(page, app, 'index'); out.g3Reloaded = (await grids(page)).menus.rows;
        out.rmItem = await L.removeRow(page, 'items', 'U35 renamed link', 'OK'); out.g4AtOnce = (await grids(page)).menus.rows;
        await openNav(page, app, 'index'); out.g4Reloaded = (await grids(page)).menus.rows;
        out.rmMenu = await L.removeRow(page, 'menus', 'U35 site menu', 'OK'); await openNav(page, app, 'index'); out.gEnd = await grids(page);
        await signOut(page).catch(() => {}); out.publicEnd = hd(await header(page, app, 'index'));
        out.dialogs = d.take();
        for (const [k, v] of Object.entries(out)) log(`site ${k}`, v);
    });

    // Rule 8 on the site's own pages: a site menu in "primary", then removed. Changes the public
    // site pages for some seconds, so run it under the exclusive lock.
    await phase('siteprimary', async ({page, out, d}) => {
        const other = await launch(app, {record: false});
        await as(page, 'admin');
        await openNav(page, app, 'index'); await openMenu(page, null);
        await titleBox(page).fill('U35 site primary'); await areaList(page).selectOption({label: 'primary'});
        out.drag = await drag(page, 'Register', 'Unassigned', {panel: 'Assigned'});
        out.save = (await save(page)).notices.map((n) => n.text);
        for (const p of ['', '/login', '/user/register']) out[`public ${p || '/'}`] = hd(await header(other.page, app, 'index', '', p));
        await other.page.goto(app.url('/index.php/index')); await snap(other.page, 's5-site-primary-home');
        await openNav(page, app, 'index'); out.rm = (await L.removeRow(page, 'menus', 'U35 site primary', 'OK')).notices.map((n) => n.text);
        out.after = hd(await header(other.page, app, 'index'));
        await other.close();
        out.dialogs = d.take();
        log('siteprimary', out);
    });
});
