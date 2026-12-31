// U12 on stable-3_5_0, claim check chunk K3 (2026-12-25): announcement types, the site's announcements,
// the deletions that take announcements along.
// Spec: lines/stable-3_5_0/docs/specs/U12-announcements.md — the type windows' fields, Rules 13 and 16, Side effects
// "Deleting an announcement type" and "Deleting a journal", register A1, A5, A13, A18, A22, OMP2 and retired A4,
// open question td6 (the site's list).
// No assertions: the script records, the reader judges.
//
//   for R in s1 s2; do for A in ojs omp ops; do
//     PKP_E2E_LINE=stable-3_5_0 PROBE_FEATURE=U12-stable-3_5_0 PROBE_AGENT=ccK3 PROBE_RUN=$R PART=types,cascade \
//       bin/app-lock.sh shared $A -- node bin/probe.js $A lines/stable-3_5_0/shared/playwright/checks/U12-stable-3_5_0/K3/k3.js
//     … PART=site   … PART=list,pic,press,mail                           (same line, one call each)
//   done; done
// PART=single reads a site with ONE journal, which only a dataset fleet has; it changes nothing there:
//   npm run fleet-prep -- --feature U12w-stable-3_5_0 --dataset 9 --reset --apps <app>   (PKP_E2E_LINE set), then
//     PKP_E2E_LINE=stable-3_5_0 PKP_E2E_DATASET=9 PROBE_FEATURE=U12w-stable-3_5_0 PROBE_NOTES_FEATURE=U12-stable-3_5_0 \
//       PROBE_AGENT=ccK3 PROBE_RUN=s1 PART=single node bin/probe.js <app> <this script>
//
// Facts land in k3-facts-<run>-<app>.json, one key per part; snapshots as k3-<name>-<run>-<app>. Each part seeds its own
// scratch contexts (prefix u12k3) and reads no other part's file.
// site, list, pic, press and mail each run on a copy of the install (the kit's ownServer), so the fleet's own
// site-level settings, announcements and queued jobs are never touched; uploaded pictures land in the checkout's public folder.
const fs = require('fs');
const path = require('path');
const {forEachApp, launch, signIn, signOut, screen, shot, record, loc, note, idle, tag, sql, cli, ownServer, serverLog} = require('../../../probe');

const RUN = process.env.PROBE_RUN || 'r0';
const PARTS = (process.env.PART || 'types,cascade,site,list,pic,press,mail').split(',').map((s) => s.trim()).filter(Boolean);
const on = (p) => PARTS.includes(p);
const T = 30_000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const flat = (s, n = 600) => String(s == null ? '' : s).replace(/\s+/g, ' ').trim().slice(0, n);
const rel = (u) => String(u || '').replace(/^https?:\/\/[^/]+/, '');
const day = (n) => new Date(Date.now() + n * 86400_000).toISOString().slice(0, 10);
const PICTURE = path.resolve(__dirname, '../../../../../../../shared/playwright/checks/U12/I27A/photo.png');
const PUBDIR = {ojs: 'journals', omp: 'presses', ops: 'contexts'};

/** Every helper bound to one page of one install. ctx 'index' is the site. */
function kit(app, page) {
    const cu = (ctx, p = '') => app.url(`/index.php/${ctx}${p}`);
    const dialogs = []; let answer = true;
    page.on('dialog', async (d) => { dialogs.push({t: Date.now(), type: d.type(), msg: d.message()}); await (answer || d.type() === 'beforeunload' ? d.accept() : d.dismiss()).catch(() => {}); });
    const bad = []; page.on('response', (r) => { if (r.status() >= 400) bad.push({t: Date.now(), s: `${r.status()} ${r.request().method()} ${rel(r.url()).slice(0, 170)}`}); });
    const api = []; page.on('response', (r) => { if (/api\/v1\/announcements/.test(r.url())) api.push({t: Date.now(), s: `${r.status()} ${r.request().method()} ${rel(r.url())}`}); });
    const grid = () => page.locator('[id^="component-grid-announcements-announcementtypegrid"]:visible').first();
    const dlg = () => page.locator('[role="dialog"]:visible').last();
    const K = {
        cu, grid, dlg,
        accept: (v) => { answer = v; },
        dialogsSince: (t0) => dialogs.filter((x) => x.t >= t0).map(({type, msg}) => `${type}: ${msg}`),
        badSince: (t0) => bad.filter((x) => x.t >= t0 && !/plugin-gallery/.test(x.s)).map((x) => x.s),
        apiSince: (t0) => api.filter((x) => x.t >= t0).map((x) => x.s),
        async as(u, ctx) { if (!u) { await signOut(page).catch(() => {}); return; } await signIn(page, u, ctx ? {contextPath: ctx} : {}); await idle(page).catch(() => {}); },
        async snap(name, extra = {}) { let s; try { s = await screen(page); } catch (e) { s = {url: page.url(), error: flat(e.message, 300)}; } record(`k3-${name}`, {...s, ...extra}); await shot(page, `k3-${name}`).catch(() => {}); return s; },
        async go(ctx, p = '') { const r = await page.goto(cu(ctx, p)).catch(() => null); await idle(page).catch(() => {}); return r ? r.status() : null; },
        async what() {
            const text = await page.locator('body').innerText().catch(() => ''); const u = page.url();
            const h1 = (await page.locator('h1').allInnerTexts().catch(() => [])).map((x) => flat(x, 100)).filter(Boolean).join(' / ');
            const kind = /\/login(\?|$)/.test(u) ? 'LOGIN' : /The current role does not have access to this operation\./.test(text) ? 'DENIED' : /404 Not Found/i.test(text) ? '404' : text.trim() ? `H1:${h1}` : 'EMPTY';
            return `${kind} ${rel(u)}`;
        },
        async closed(ms = 10_000) { const end = Date.now() + ms; while (Date.now() < end && (await page.locator('[role="dialog"]:visible').count())) await sleep(200); await sleep(600); return !(await page.locator('[role="dialog"]:visible').count()); },
        // ---- the types table and its windows
        async rows() { return grid().locator('tr.gridRow').evaluateAll((els) => els.map((e) => ((e.querySelector('.label') || e).innerText || '').replace(/\s+/g, ' ').trim().replace(/^Settings /, ''))).catch(() => null); },
        async gridState() { return grid().evaluate((g) => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const add = [...g.querySelectorAll('a')].find((a) => /Add Announcement Type/.test(a.innerText)); const tb = g.querySelector('table'); return {text: t(g).slice(0, 400), heading: t(g.querySelector('h4,h3')), columns: [...g.querySelectorAll('th')].map(t), addAboveTable: add && tb ? add.getBoundingClientRect().bottom <= tb.getBoundingClientRect().top + 2 : null, empty: [...g.querySelectorAll('tbody.empty')].filter((e) => e.offsetParent !== null).map(t)}; }).catch((e) => flat(e.message, 200)); },
        async typesTab(ctx) { await K.go(ctx, '/management/settings/announcements'); await page.getByRole('tab', {name: 'Announcement Types', exact: true}).click(); await grid().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(400); },
        async listTab() { await page.getByRole('tab', {name: 'Announcements', exact: true}).first().click(); await idle(page).catch(() => {}); await sleep(400); },
        async openAddType() { await grid().getByRole('link', {name: /Add Announcement Type/}).first().click(); await K.nameBox().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(500); },
        nameBox: (l = 'en') => dlg().locator(`input[name="name[${l}]"], input[name="name"]`).first(),
        async win() { if (!(await page.locator('[role="dialog"]:visible').count())) return {open: false}; return dlg().evaluate((d) => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const vis = (e) => e.offsetParent !== null && e.getBoundingClientRect().height > 0; const f = d.querySelector('form') || d; return {open: true, heading: [...d.querySelectorAll('h1,h2,h3')].filter(vis).map(t), form: t(f), boxes: [...d.querySelectorAll('input[type=text]')].map((e) => `${e.name} ${vis(e) ? 'shown' : 'hidden'} y=${Math.round(e.getBoundingClientRect().top)} "${e.value}"`), errors: [...d.querySelectorAll('label.error, .pkp_form_error')].filter(vis).map((e) => `${t(e)} [for ${e.getAttribute('for')}]`), buttons: [...f.querySelectorAll('button, a')].filter(vis).map((e) => `${e.tagName}:${t(e) || e.getAttribute('aria-label')}${e.disabled ? ':disabled' : ''}`)}; }); },
        /** "Save" in the type window: the request, the notices with their place, what is left open. */
        async saveType() {
            const t0 = Date.now(); const w = page.waitForResponse((r) => /update-announcement-type/.test(r.url()), {timeout: 5000}).catch(() => null);
            await dlg().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w;
            const n = await K.notice(r ? 5000 : 1500); await K.closed(r ? 4000 : 200); await idle(page).catch(() => {}); await sleep(500);
            return {http: r ? r.status() : null, notice: n, rows: await K.rows(), bad: K.badSince(t0), window: (await K.win()).open ? await K.win() : 'closed'};
        },
        async notice(ms = 5000) { await sleep(700); const n = page.locator('.ui-pnotify:visible, .pkpNotification:visible, [class*="app__notifications"] [class*="notification"]:visible').last(); await n.waitFor({timeout: ms}).catch(() => {}); if (!(await n.count())) return null; const b = await n.boundingBox().catch(() => null); return `${flat(await n.innerText().catch(() => ''), 120)} @x=${b && Math.round(b.x)} y=${b && Math.round(b.y)}`; },
        async control(text, link) { const row = grid().locator('tr.gridRow').filter({hasText: text}).first(); const c = row.locator('xpath=following-sibling::tr[1]'); if (!(await c.getByRole('link', {name: link, exact: true}).isVisible().catch(() => false))) { await row.locator('a.show_extras').click(); await sleep(500); } const names = await c.locator('a').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => e.innerText.trim())); await c.getByRole('link', {name: link, exact: true}).click(); return names; },
        async askRemove(text) { await K.control(text, 'Remove'); await dlg().waitFor({timeout: T}); await sleep(400); return {text: flat(await dlg().innerText(), 300), buttons: await dlg().getByRole('button').allInnerTexts()}; },
        async pressRemove(button) { const t0 = Date.now(); const w = button === 'OK' ? page.waitForResponse((r) => /delete-announcement-type/.test(r.url()), {timeout: 10_000}).catch(() => null) : null; await dlg().getByRole('button', {name: button, exact: true}).click(); const r = w ? await w : null; const n = await K.notice(button === 'OK' ? 5000 : 800); await K.closed(); await idle(page).catch(() => {}); return {http: r ? r.status() : null, notice: n, rows: await K.rows(), bad: K.badSince(t0)}; },
        // ---- the announcements list and its panel (the journal's page, the site's side tab)
        panel: () => page.locator('.listPanel:visible').first(),
        async list() { if (!(await K.panel().count())) return {rows: null}; return K.panel().evaluate((root) => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); return {head: t(root.querySelector('.pkpHeader')), rows: [...root.querySelectorAll('.listPanel__item')].map((li) => t(li.querySelector('.listPanel__itemTitle'))), firstRow: t(root.querySelector('.listPanel__item')), images: root.querySelectorAll('img').length, empty: t(root.querySelector('.listPanel__empty')), pages: t(root.querySelector('.pkpPagination')), current: t(root.querySelector('.pkpPagination [aria-current]'))}; }); },
        row: (title) => K.panel().locator('.listPanel__item').filter({has: page.locator('.listPanel__itemTitle', {hasText: title})}).first(),
        titleBox: () => dlg().locator('input[name^="title"]').first(),
        async openAdd() { await K.panel().getByRole('button', {name: 'Add Announcement', exact: true}).click(); await K.titleBox().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(400); },
        async openEdit(title) { await K.row(title).getByRole('button', {name: 'Edit', exact: true}).click(); await K.titleBox().waitFor({timeout: T}); await idle(page).catch(() => {}); await sleep(400); },
        async typeField() { return dlg().locator('input[type="radio"][name="typeId"]').evaluateAll((els) => els.map((e) => `${(e.closest('label') || {innerText: ''}).innerText.trim()}${e.checked ? ' (chosen)' : ''}`)); },
        async panelLabels() { return dlg().evaluate((d) => ({heading: [...d.querySelectorAll('h1,h2')].map((e) => e.innerText.trim()), labels: [...d.querySelectorAll('.pkpFormFieldLabel, .pkpFormField--options > fieldset > legend, legend')].filter((e) => e.offsetParent !== null).map((e) => e.innerText.replace(/\s+/g, ' ').trim()), locales: [...d.querySelectorAll('.pkpFormLocales__locale, .pkpFormLocales button')].map((e) => e.innerText.trim()), email: [...d.querySelectorAll('input[name="sendEmail"]')].map((e) => `${(e.closest('label') || {innerText: ''}).innerText.trim()} ticked=${e.checked}`)})); },
        async mceType(re, text) {
            const ids = await dlg().locator('iframe[id$="_ifr"]').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => e.id.replace(/_ifr$/, ''))); const id = ids.find((i) => re.test(i));
            await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), id, {timeout: T}); await page.frameLocator(`[id="${id}_ifr"]`).locator('body').click(); await page.keyboard.type(text); await sleep(300);
        },
        async fill({title, short, expiry, image, email, type}) {
            if (title) await K.titleBox().fill(title);
            if (short) await K.mceType(/descriptionShort/, short);
            if (expiry) await dlg().locator('input[name="dateExpire"]').fill(expiry);
            if (type) await dlg().locator('label').filter({has: page.locator('input[name="typeId"]'), hasText: type}).first().click();
            if (image) { const up = page.waitForResponse((r) => /temporaryFiles/.test(r.url()), {timeout: T}).catch(() => null); await page.locator('input[type="file"]').last().setInputFiles(image); await up; await idle(page).catch(() => {}); await sleep(600); await dlg().getByRole('textbox', {name: 'Alternate text'}).fill('A picture of the hall').catch(() => {}); }
            if (email) await dlg().locator('input[name="sendEmail"]').check();
        },
        async savePanel() {
            const t0 = Date.now(); const w = page.waitForResponse((r) => /\/announcements(\/\d+)?(\?|$)/.test(r.url()) && r.request().method() !== 'GET', {timeout: 15_000}).catch(() => null);
            await dlg().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; const gone = await K.closed(4000); await idle(page).catch(() => {}); const b = r ? await r.json().catch(() => ({})) : {};
            return {http: r ? r.status() : null, sent: r ? (r.request().postData() || '').match(/sendEmail[^&\r\n]{0,60}|"sendEmail":[^,}]*/)?.[0] : null, id: b.id ?? null, url: rel(b.url), closed: gone, left: gone ? null : flat(await dlg().innerText().catch(() => ''), 300), rows: (await K.list()).rows, bad: K.badSince(t0)};
        },
        async add(spec) { await K.openAdd(); await K.fill(spec); return K.savePanel(); },
        async del(title, button = 'Yes') { const t0 = Date.now(); await K.row(title).getByRole('button', {name: 'Delete', exact: true}).click(); await dlg().waitFor({timeout: T}); await sleep(300); const text = flat(await dlg().innerText(), 300); await dlg().getByRole('button', {name: button, exact: true}).click(); await K.closed(); await idle(page).catch(() => {}); return {text, rows: (await K.list()).rows, bad: K.badSince(t0)}; },
        async escapeAll() { for (let i = 0; i < 4 && (await page.locator('[role="dialog"]:visible').count()); i++) { await dlg().getByRole('button', {name: /^(Close|OK|Cancel)$/}).first().click({timeout: 3000}).catch(() => page.keyboard.press('Escape')); await sleep(700); } },
        // ---- the site's tab
        async siteTab(side) { const code = await K.go('index', '/admin/settings'); const tab = page.locator('#announcements-button'); if (!(await tab.count())) return {code, tab: false}; await tab.click(); await idle(page).catch(() => {}); await sleep(300); if (side) await K.side(side); return {code, tab: true}; },
        async side(name) { await page.locator('#announcements [role="tab"]').filter({hasText: new RegExp(`^\\s*${name}\\s*$`)}).first().click(); await idle(page).catch(() => {}); await sleep(500); if (name === 'Announcement Types') await grid().waitFor({timeout: 6000}).catch(() => {}); },
        async tabs() { return {top: await page.locator('.pkpTabs').first().evaluate((e) => [...e.querySelectorAll(':scope > .pkpTabs__buttons [role="tab"]')].map((x) => `${x.innerText.trim()}${x.getAttribute('aria-selected') === 'true' ? '*' : ''}`)).catch(() => null), side: await page.locator('#announcements [role="tab"]').evaluateAll((els) => els.map((x) => `${x.innerText.trim()}${x.getAttribute('aria-selected') === 'true' ? '*' : ''}`)).catch(() => null)}; },
        body: async () => flat(await page.locator('#announcements [role="tabpanel"]:visible').last().innerText().catch(() => ''), 400),
        form: () => page.locator('#announcements form').filter({has: page.locator('input[name="enableAnnouncements"]')}).first(),
        box: () => K.form().getByRole('checkbox', {name: 'Enable announcements', exact: true}),
        count: () => K.form().locator('input[name="numAnnouncementsHomepage"]'),
        async formState() { return K.form().evaluate((root) => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); return {fields: [...root.querySelectorAll('.pkpFormField')].filter((f) => f.offsetParent !== null).map((f) => t(f).slice(0, 260)), ticked: root.querySelector('input[name="enableAnnouncements"]').checked, count: (root.querySelector('input[name="numAnnouncementsHomepage"]') || {}).value ?? null, errors: [...root.querySelectorAll('.pkpFieldError')].map(t), footer: t(root.querySelector('.pkpFormPage__footer'))}; }).catch((e) => flat(e.message, 100)); },
        async saveForm() { const w = page.waitForResponse((r) => /\/api\/v1\/site/.test(r.url()) && r.request().method() !== 'GET', {timeout: 8000}).catch(() => null); await K.form().getByRole('button', {name: 'Save', exact: true}).click(); const r = await w; await sleep(600); await idle(page).catch(() => {}); return {http: r ? r.status() : null, ...(await K.formState())}; },
        async siteOn(n) { await K.siteTab('Settings'); if (!(await K.box().isChecked())) await K.box().check(); await sleep(300); await K.count().fill(n == null ? '' : String(n)); return (await K.saveForm()).footer; },
        // ---- the reader's side
        async pub(ctx, p = '') {
            const t0 = Date.now(); const code = await K.go(ctx, p);
            return {code, what: await K.what(), ...(await page.evaluate(() => { const t = (e) => (e ? e.innerText.replace(/\s+/g, ' ').trim() : null); const r = (u) => (u || '').replace(/^https?:\/\/[^/]+/, ''); const b = document.querySelector('.cmp_announcements'); return {
                header: t(document.querySelector('#headerNavigationContainer, .pkp_structure_head nav, header')), block: b ? t(b).slice(0, 500) : null, blocks: document.querySelectorAll('.cmp_announcements').length,
                blockLinks: b ? [...b.querySelectorAll('a[href]')].map((a) => `${t(a)} → ${r(a.href)}`) : null,
                toAnnouncements: [...document.querySelectorAll('a[href]')].filter((a) => /announcement/i.test(a.getAttribute('href'))).map((a) => `${t(a)} → ${r(a.href)}`).slice(0, 25),
                crumbs: t(document.querySelector('.cmp_breadcrumbs')), main: t(document.querySelector('.pkp_structure_main')) && t(document.querySelector('.pkp_structure_main')).slice(0, 600),
                images: [...document.querySelectorAll('.pkp_structure_main img')].map((i) => `${r(i.src)} alt="${i.alt}" drawn=${i.naturalWidth > 0}`)}; }).catch((e) => ({error: flat(e.message, 200)}))), bad: K.badSince(t0)};
        },
        async pressTo(locator) { const windows = page.context().pages().length; await locator.click(); await page.waitForLoadState('load').catch(() => {}); await idle(page).catch(() => {}); return {what: await K.what(), url: rel(page.url()), sameWindow: page.context().pages().length === windows, scrollY: await page.evaluate(() => Math.round(window.scrollY)).catch(() => null)}; },
    };
    return K;
}

/** A copy of the install with the site's announcements in their fresh state and an empty queue. */
async function freshSite(app) {
    const own = await ownServer(app); const q = (s) => sql(own.app, s);
    q('delete from jobs'); q('delete from announcement_settings where announcement_id in (select announcement_id from announcements where assoc_id is null)'); q('delete from announcements where assoc_id is null');
    q('delete from announcement_type_settings where type_id in (select type_id from announcement_types where context_id is null)'); q('delete from announcement_types where context_id is null');
    q("delete from site_settings where setting_name in ('enableAnnouncements','announcementsIntroduction','numAnnouncementsHomepage')");
    return own;
}

forEachApp(async (app) => {
    const isOjs = app.name === 'ojs', isOmp = app.name === 'omp', isOps = app.name === 'ops';
    const log = (...a) => console.log(`[k3 ${RUN} ${app.name}]`, new Date().toISOString().slice(11, 19), ...a);
    const fact = (k, v) => { record('k3-facts', {[k]: v}, {merge: true}); log(k, JSON.stringify(v).slice(0, 220)); };
    const mk = (t, k, {context, ...more}) => app.api.createContext({tag: `${t}${k}`, context: {name: `U12 K3 ${k} ${t}`, acronym: 'U12', country: 'CA', ...context}, ...more});
    /** One part; an error keeps the facts gathered so far. */
    const part = async (name, fn, {own} = {}) => {
        if (!on(name)) return;
        const o = {}; let site = null, b = null;
        try { const seeded = own && own.seed ? await own.seed() : null; if (own) site = await freshSite(app); const at = site ? site.app : app; b = await launch(at); b.page.setDefaultTimeout(15_000); b.page.setDefaultNavigationTimeout(90_000); await fn({o, at, page: b.page, K: kit(at, b.page), S: {...seeded, ...(site ? {logFile: site.logFile} : {})}}); }
        catch (e) { o.ERROR = flat(e.stack, 900); log('ERROR', name, o.ERROR); if (b) await shot(b.page, `k3-error-${name}`).catch(() => {}); }
        finally { fact(name, o); if (b) await b.close().catch(() => {}); if (site) await site.close(); }
    };

    // ================================================= the "Announcement Types" tab of a journal
    await part('types', async ({o, page, K}) => {
        const t = tag('u12k3t'); const m = `${t}m`;
        const two = {supportedLocales: ['en', 'fr_CA'], supportedFormLocales: ['en', 'fr_CA']};
        const one = await mk(t, 'one', {users: [{username: m, roles: ['manager']}], enableAnnouncements: true});
        const B = await mk(t, 'two', {context: two, users: [{username: m, roles: ['manager']}], enableAnnouncements: true, numAnnouncementsHomepage: 5,
            announcementTypes: [{name: 'Conference'}, {name: 'Event'}],
            announcements: [{title: 'Call for papers', descriptionShort: '<p>Deadline 1 June.</p>', description: '<p>Send your manuscript.</p>', type: 'Conference'}, {title: 'Second call', type: 'Conference'}, {title: 'Kept one', type: 'Event'}, {title: 'Untyped'}],
            ...(isOjs ? {plugins: {announcementfeedplugin: {enabled: true, settings: {displayPage: 'all'}}}} : {})});
        const C = B.path; const id = (title) => (B.announcements.find((a) => (a.title.en || a.title) === title) || {}).id;
        await K.as(m, one.path); await K.typesTab(one.path); o.emptyTable = await K.gridState(); await K.snap('types-empty');
        await K.openAddType(); o.oneLanguage = {before: await K.win()}; await K.nameBox().click(); await sleep(500); o.oneLanguage.focused = await K.win(); await K.snap('types-window-one-language');
        await K.nameBox().fill('Only'); o.oneLanguage.save = await K.saveType(); o.panelAfterFirstType = {};
        await K.listTab(); await K.openAdd(); o.panelAfterFirstType.noReload = await K.typeField(); await K.escapeAll(); await page.reload(); await idle(page); await K.openAdd(); o.panelAfterFirstType.reloaded = await K.typeField(); await K.snap('types-panel-one-type'); await K.escapeAll();
        // two form languages
        await K.typesTab(C); o.seeded = await K.gridState(); await K.snap('types-seeded');
        await K.openAddType(); o.window = {landed: await K.win()}; await K.snap('types-window-landed'); await K.nameBox().click(); await sleep(500); o.window.focused = await K.win(); await K.snap('types-window-focused');
        o.window.emptySave = await K.saveType(); await K.snap('types-window-refused');
        await K.nameBox('fr_CA').fill('Atelier'); o.window.frenchOnly = await K.saveType(); await K.snap('types-window-french-only');
        // the window blocks the page behind it
        o.blocks = await page.getByRole('tab', {name: 'Announcements', exact: true}).first().click({timeout: 3000}).then(() => 'pressed', (e) => `not pressed: ${/intercepts pointer events/.test(e.message) ? 'another element takes the press' : 'no such tab is offered while the window is open'}`);
        o.blocksBehind = await page.evaluate(() => { const tab = [...document.querySelectorAll('[role=tab]')].find((x) => x.innerText.trim() === 'Announcements'); const b = tab.getBoundingClientRect(); const top = document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2); return {takesThePress: top === tab || tab.contains(top) ? 'the tab' : `${top.tagName}.${String(top.className).slice(0, 60)}`, hiddenFromReaders: !!tab.closest('[aria-hidden="true"], [inert]')}; });
        // the ways out, with nothing typed and with a name typed and the box left
        o.out = {};
        for (const [way, act] of [['Cancel', () => K.dlg().getByRole('link', {name: 'Cancel', exact: true}).or(K.dlg().getByRole('button', {name: 'Cancel', exact: true})).first().click()], ['Close', () => K.dlg().getByRole('button', {name: 'Close', exact: true}).first().click()], ['Escape', () => page.keyboard.press('Escape')], ['outside', () => page.mouse.click(15, 450)]]) {
            for (const typed of [false, true]) {
                if (!(await K.win()).open) await K.openAddType(); else { await K.escapeAll(); await K.openAddType(); }
                if (typed) { await K.nameBox().click(); await page.keyboard.type('Dropped'); await page.keyboard.press('Tab'); await sleep(300); }
                const t0 = Date.now(); await act().catch((e) => { o.out[`${way} err`] = flat(e.message, 120); }); await sleep(1200);
                o.out[`${way} ${typed ? 'typed' : 'untouched'}`] = `${(await K.win()).open ? 'open' : 'closed'}; asks ${JSON.stringify(K.dialogsSince(t0))}`;
            }
        }
        await K.escapeAll(); await K.typesTab(C); o.rowsAfterWaysOut = await K.rows();
        // the question answered "no" keeps the window and the name
        await K.openAddType(); await K.nameBox().click(); await page.keyboard.type('Kept text'); await page.keyboard.press('Tab'); K.accept(false); await K.dlg().getByRole('button', {name: 'Close', exact: true}).first().click(); await sleep(1000); o.closeAnsweredNo = (await K.win()).boxes || 'closed'; K.accept(true);
        // by address, the caret still in the box
        await K.typesTab(C); await K.openAddType(); await K.nameBox().click(); await page.keyboard.type('Still typing'); let t0 = Date.now(); await K.go(C, '/management/settings/website'); o.byAddressCaretInBox = {asked: K.dialogsSince(t0), at: await K.what()};
        // by address, the box left first
        await K.typesTab(C); await K.openAddType(); await K.nameBox().click(); await page.keyboard.type('Left the box'); await page.keyboard.press('Tab'); await sleep(300); t0 = Date.now(); o.byAddress = {code: await K.go(C, '/management/settings/website')}; o.byAddress.asked = K.dialogsSince(t0); o.byAddress.at = await K.what(); await K.typesTab(C); o.byAddress.rows = await K.rows();
        // add
        await K.openAddType(); await K.nameBox().fill('Workshop'); o.add = await K.saveType(); await K.snap('types-added');
        await K.openAddType(); await K.nameBox().fill('News and talks'); o.addSecond = await K.saveType();
        // edit
        o.arrow = await K.control('Workshop', 'Edit'); await K.nameBox().waitFor(); await idle(page); await sleep(500); o.editWindow = await K.win(); await K.snap('types-edit-window');
        await K.nameBox().fill('Workshop 2'); o.edit = await K.saveType(); await sleep(3000); o.edit.rows3s = await K.rows(); await K.snap('types-edited-stale');
        await K.control('Workshop', 'Edit'); await K.nameBox().waitFor(); await idle(page); await sleep(500); o.editStaleRow = (await K.win()).boxes; await K.escapeAll();
        await page.reload(); await idle(page); await K.typesTab(C); o.edit.rowsReloaded = await K.rows(); await K.snap('types-edited-reloaded');
        // the panel, a picture for the typed announcement
        await K.listTab(); await K.openAdd(); o.panelTypes = await K.typeField(); await K.snap('types-panel'); await K.escapeAll();
        await K.openEdit('Call for papers'); o.editPanelType = await K.typeField(); await K.fill({image: PICTURE}); o.pictureSaved = (await K.savePanel()).http; await page.reload(); await idle(page); o.listRows = await K.list(); await K.snap('types-list-before');
        // printed nowhere
        await K.as(null); o.public = {};
        const typeWords = async () => (await page.content()).match(/Conference|\bEvent\b|Workshop/g);
        for (const [k, p] of [['list', '/announcement'], ['page', `/announcement/view/${id('Call for papers')}`], ['home', '']]) { const r = await K.pub(C, p); o.public[k] = {code: r.code, main: flat(r.main || r.block, 300), typeInSource: await typeWords()}; await K.snap(`types-public-${k}`); if (k === 'page') o.pictureUrl = (r.images[0] || '').split(' ')[0]; }
        if (isOjs) for (const f of ['atom', 'rss', 'rss2']) { const r = await page.request.get(K.cu(C, `/gateway/plugin/AnnouncementFeedGatewayPlugin/${f}`)); const b = await r.text(); o.public[f] = {code: r.status(), titles: [...b.matchAll(/<title[^>]*>([^<]*)</g)].map((x) => flat(x[1], 60)), types: b.match(/Conference|\bEvent\b|Workshop|Array/g)}; }
        const pictureCode = async () => (o.pictureUrl ? (await page.request.get(app.url(o.pictureUrl))).status() : null); o.pictureBefore = await pictureCode();
        // remove
        await K.as(m, C); await K.typesTab(C); o.removeAsk = await K.askRemove('Conference'); await K.snap('types-remove-dialog'); o.removeCancel = await K.pressRemove('Cancel');
        await K.typesTab(C); await K.askRemove('Conference'); const mark = serverLog(app).mark(); o.removeOk = await K.pressRemove('OK'); o.removeOk.serverLog = serverLog(app).since(mark, {only: `/${C}/`}).map((x) => flat(x, 260)).slice(0, 6); await K.snap('types-removed');
        await K.listTab(); o.listAtOnce = (await K.list()).rows; await K.snap('types-list-stale');
        // the stale list used before a reload: "Edit" › "Save" and "Delete" › "Yes" on a row that is gone, the removed type chosen for a new one
        t0 = Date.now(); await K.openEdit('Second call'); await K.titleBox().fill('Second call again'); o.staleEdit = await K.savePanel(); o.staleEdit.dialogs = K.dialogsSince(t0); await K.snap('types-stale-edit'); await K.escapeAll();
        await K.typesTab(C); await K.listTab();
        await K.typesTab(C); await K.askRemove('Event'); o.removeEvent = await K.pressRemove('OK'); await K.listTab(); o.staleDelete = await K.del('Kept one').catch((e) => flat(e.message, 200)); await K.snap('types-stale-delete'); await K.escapeAll();
        await K.openAdd().catch(() => {}); o.stalePanelTypes = await K.typeField(); if (o.stalePanelTypes.some((x) => /Event/.test(x))) { await K.fill({title: 'Of a removed type', type: 'Event'}); o.staleType = await K.savePanel(); await K.snap('types-stale-type'); } await K.escapeAll();
        await page.reload(); await idle(page); await K.typesTab(C); await K.listTab(); o.listReloaded = (await K.list()).rows; await K.snap('types-list-reloaded');
        await K.as(null); o.publicAfter = {}; for (const [k, p] of [['list', '/announcement'], ['page', `/announcement/view/${id('Call for papers')}`], ['home', '']]) { const r = await K.pub(C, p); o.publicAfter[k] = {code: r.code, what: r.what, main: flat(r.main || r.block, 300)}; await K.snap(`types-public-after-${k}`); } o.pictureAfter = await pictureCode();
        // the last types gone: the empty table, the panel without the field
        await K.as(m, C); await K.typesTab(C); for (const n of ['Workshop 2', 'News and']) { await K.askRemove(n); await K.pressRemove('OK'); } o.allGone = await K.gridState(); await K.typesTab(C); await K.listTab(); o.listAllGone = (await K.list()).rows; await K.openAdd(); o.panelNoType = {radios: await K.typeField(), labels: (await K.panelLabels()).labels}; await K.snap('types-panel-none');
    });

    // ================================================= a journal deleted
    await part('cascade', async ({o, page, K}) => {
        const t = tag('u12k3c'); const m = `${t}m`; const base = {users: [{username: m, roles: ['manager']}], enableAnnouncements: true, numAnnouncementsHomepage: 2};
        const gone = await mk(t, 'gone', {...base, announcementTypes: [{name: 'Cascade type'}], announcements: [{title: 'Cascade one', type: 'Cascade type'}]});
        const kept = await mk(t, 'kept', {...base, announcementTypes: [{name: 'Kept type'}], announcements: [{title: 'Neighbour one', type: 'Kept type'}]});
        const dir = path.join(app.root, 'public', PUBDIR[app.name], String(gone.contextId)); const files = () => (fs.existsSync(dir) ? fs.readdirSync(dir, {recursive: true}).map(String) : 'no folder');
        const left = (c) => ({announcements: sql(app, `select count(*) from announcements where assoc_id=${Number(c)}`), types: sql(app, `select count(*) from announcement_types where context_id=${Number(c)}`)});
        await K.as(m, gone.path); await K.go(gone.path, '/management/settings/announcements'); o.typed = await K.add({title: 'Cascade picture', type: 'Cascade type', image: PICTURE}); o.untyped = await K.add({title: 'Cascade plain picture', image: PICTURE});
        await K.as(null); const v = await K.pub(gone.path, `/announcement/view/${o.typed.id}`); await K.snap('cascade-before'); const v2 = await K.pub(gone.path, `/announcement/view/${o.untyped.id}`); o.images = [v.images[0], v2.images[0]]; o.before = {files: files(), ...left(gone.contextId)};
        await K.as('admin'); await K.go('index', '/admin/contexts'); const row = page.locator('tr.gridRow').filter({hasText: gone.path}).first(); await row.locator('a.show_extras').click(); await sleep(500);
        await row.locator('xpath=following-sibling::tr[1]').getByRole('link', {name: 'Remove', exact: true}).click(); await K.dlg().waitFor(); await sleep(400); o.ask = flat(await K.dlg().innerText(), 300); await K.snap('cascade-dialog');
        const w = page.waitForResponse((r) => /delete-context/.test(r.url()), {timeout: 60_000}).catch(() => null); await K.dlg().getByRole('button', {name: /^(OK|Yes)$/}).first().click(); o.http = await w.then((r) => (r ? r.status() : null)); await K.closed(); await idle(page); await K.snap('cascade-after');
        o.after = {files: files(), ...left(gone.contextId), rowShown: await page.locator('tr.gridRow').filter({hasText: gone.path}).count()}; o.neighbour = left(kept.contextId);
        await K.as(null); o.picturesAfter = []; for (const i of o.images) o.picturesAfter.push((await page.request.get(app.url(String(i).split(' ')[0]))).status());
        o.addressAfter = (await K.pub(gone.path, '/announcement')).what; o.neighbourPage = flat((await K.pub(kept.path, '/announcement')).main, 200);
    });

    // ================================================= the site's tab, its three side tabs and its public pages
    await part('site', async ({o, page, K, S}) => {
        // who gets there
        o.levels = {}; for (const [k, u] of Object.entries(S.users)) { await K.as(u, S.path); await K.go('index', '/admin/settings'); o.levels[k] = await K.what(); } await K.as(null); await K.go('index', '/admin/settings'); o.levels.signedOut = await K.what();
        o.off = {list: await K.pub('index', '/announcement'), home: await K.pub('index')}; await K.snap('site-off-home');
        await K.as('admin'); o.tab = await K.siteTab(); o.tabs = await K.tabs(); o.offForm = await K.formState(); await K.snap('site-off-settings');
        o.offSides = {}; for (const n of ['Announcements', 'Announcement Types']) { await K.side(n); const body = await K.body(); await K.snap(`site-off-${n.replace(' ', '-')}`); const a = page.locator('#announcements [role="tabpanel"]:visible a').filter({hasText: 'enable announcements'}).first(); const link = {text: flat(await a.innerText().catch(() => '')), href: await a.getAttribute('href').catch(() => null)}; await a.click(); await sleep(600); o.offSides[n] = {body, link, lands: await K.tabs(), url: rel(page.url())}; }
        // ticked and not saved
        await K.side('Settings'); await K.box().check(); await sleep(400); o.ticked = await K.formState(); await K.snap('site-ticked');
        let t0 = Date.now(); await K.side('Announcements'); o.unsaved = {side: await K.body()}; await page.getByRole('tab', {name: 'Site Setup', exact: true}).click(); await sleep(400); await page.locator('#announcements-button').click(); await K.side('Settings'); o.unsaved.backTicked = (await K.formState()).ticked; await K.go('index', '/admin'); o.unsaved.asked = K.dialogsSince(t0); await K.siteTab('Settings'); o.unsaved.afterLeaving = (await K.formState()).ticked;
        // refused, then saved: the other two at once
        await K.box().check(); await sleep(300); await K.count().fill('abc'); o.refused = await K.saveForm(); await K.snap('site-refused'); await K.count().fill('2');
        const intro = await K.form().locator('iframe[id*="announcementsIntroduction"]').evaluateAll((els) => els.filter((e) => e.offsetParent !== null).map((e) => e.id)); await page.waitForFunction((i) => !!(window.tinymce && window.tinymce.get(i) && window.tinymce.get(i).initialized), intro[0].replace(/_ifr$/, ''), {timeout: T}); await page.frameLocator(`[id="${intro[0]}"]`).locator('body').click(); await page.keyboard.type('News of the whole site.'); await sleep(300);
        o.saved = await K.saveForm(); await K.snap('site-saved'); await K.side('Announcements'); o.atOnce = {list: await K.list()}; await K.snap('site-list-at-once'); await K.side('Announcement Types'); o.atOnce.types = await K.gridState(); await K.snap('site-types-at-once');
        // the panel, right after the switch, no reload (A4)
        await K.side('Announcements'); await K.openAdd(); o.addPanel = await K.panelLabels(); o.addPanel.types = await K.typeField(); await K.snap('site-add-panel'); await K.fill({title: 'Site one', short: 'Deadline 1 June.'}); o.add1 = await K.savePanel(); o.add2 = await K.add({title: 'Site two'}); o.add3 = await K.add({title: 'Site expired', expiry: day(-1)}); o.list = await K.list(); await K.snap('site-list');
        o.view = await K.pressTo(K.row('Site one').getByRole('link', {name: 'View', exact: true})); await K.siteTab('Announcements');
        await K.openEdit('Site one'); o.editPanel = await K.panelLabels(); await K.snap('site-edit-panel'); await K.titleBox().fill('Site one changed'); t0 = Date.now(); await K.dlg().getByRole('button', {name: 'Close', exact: true}).first().click(); await K.closed(); o.unsavedEdit = {rows: (await K.list()).rows, asked: K.dialogsSince(t0)}; await K.siteTab('Announcements'); o.unsavedEdit.reloaded = (await K.list()).rows;
        await K.openEdit('Site one'); await K.titleBox().fill('Site first'); o.edit = await K.savePanel(); await K.openEdit('Site expired'); o.expiredShows = await K.dlg().locator('input[name="dateExpire"]').inputValue(); await K.escapeAll();
        o.deleteNo = await K.del('Site two', 'No');
        // the types: add, edit, remove
        await K.side('Announcement Types'); await K.openAddType(); o.typeWindow = await K.win(); await K.nameBox().click(); await sleep(400); o.typeWindowFocused = await K.win(); await K.snap('site-type-window'); o.typeEmpty = await K.saveType(); await K.nameBox().fill('Site type'); o.typeAdd = await K.saveType(); await K.snap('site-type-added');
        await K.control('Site type', 'Edit'); await K.nameBox().waitFor(); await idle(page); await sleep(500); o.typeEditWindow = (await K.win()).heading; await K.nameBox().fill('Site kind'); o.typeEdit = await K.saveType(); await sleep(3000); o.typeEdit.rows3s = await K.rows(); await K.snap('site-type-edited'); await K.siteTab('Announcement Types'); o.typeEdit.rowsReloaded = await K.rows();
        await K.side('Announcements'); await K.openAdd(); o.siteTypeOffered = await K.typeField(); await K.fill({title: 'Site typed', type: 'Site kind'}); o.addTyped = await K.savePanel(); await K.snap('site-typed-added');
        // the public side while on
        await K.as(null); o.public = {home: await K.pub('index')}; await K.snap('site-public-home');
        o.public.skip = {href: await page.locator('.cmp_skip_to_content a, nav a').filter({hasText: 'Skip to announcements'}).first().getAttribute('href').catch(() => null)}; await page.locator('a').filter({hasText: 'Skip to announcements'}).first().focus().catch(() => {}); await page.keyboard.press('Enter'); await sleep(800); o.public.skip.lands = `${await K.what()}`;
        await K.pub('index'); const block = page.locator('.cmp_announcements'); o.public.readMore = await K.pressTo(block.locator('a').filter({hasText: /Read More/}).first()); o.public.readMoreCrumbs = flat(await page.locator('.cmp_breadcrumbs').first().innerText().catch(() => '')); o.public.crumb = await K.pressTo(page.locator('.cmp_breadcrumbs').getByRole('link', {name: 'Announcements', exact: true})); await K.snap('site-public-page');
        await K.pub('index'); o.public.secondTitle = await K.pressTo(page.locator('.cmp_announcements .more a').first());
        o.public.page = await K.pub('index', '/announcement'); o.public.expired = (await K.pub('index', `/announcement/view/${o.add3.id}`)).what; o.public.journal = await K.pub(S.path, '/announcement'); o.public.foreign = (await K.pub(S.path, `/announcement/view/${o.add1.id}`)).what; o.public.journalAtSite = (await K.pub('index', `/announcement/view/${S.ann}`)).what;
        // the site's type removed with its announcement
        await K.as('admin'); await K.siteTab('Announcement Types'); o.typeAsk = await K.askRemove('Site kind'); o.typeRemove = await K.pressRemove('OK'); await K.snap('site-type-removed'); await K.side('Announcements'); o.typeRemove.listAtOnce = (await K.list()).rows; await K.siteTab('Announcements'); o.typeRemove.listReloaded = (await K.list()).rows;
        o.deleteYes = await K.del('Site two'); await K.snap('site-deleted');
        // off again, no reload
        await K.side('Settings'); await K.box().uncheck(); await sleep(300); o.offAgain = await K.saveForm(); await K.side('Announcements'); o.offAgain.side = await K.body(); await K.as(null); o.offAgain.page = (await K.pub('index', '/announcement')).what; o.offAgain.block = (await K.pub('index')).block;
    }, {own: {seed: async () => {
        const t = tag('u12k3s'); const P = (s) => `${t}${s}`; const users = [['manager', ['manager']], ...(isOps ? [] : [['editor', ['editor']]]), ['sectionEditor', ['sectionEditor']], ['assistant', [isOps ? 'editorialBoardMember' : 'copyeditor']], ['author', ['author']], ...(isOps ? [] : [['reviewer', ['externalReviewer']]]), ['reader', ['reader']]];
        const c = await mk(t, 'a', {enableAnnouncements: true, announcements: [{title: 'Journal own'}], users: users.map(([k, roles]) => ({username: P(k.toLowerCase()), roles}))});
        return {path: c.path, ann: c.announcements[0].id, users: Object.fromEntries(users.map(([k]) => [k, P(k.toLowerCase())]))};
    }}});

    // ================================================= td6 on the site's list
    await part('list', async ({o, at, page, K}) => {
        await K.as('admin'); o.on = await K.siteOn(1); await K.side('Announcements');
        o.real = (await K.add({title: 'Call for papers', short: 'Deadline 1 June.'})).http; await K.add({title: 'Annual conference'}); await K.add({title: 'Summer school'});
        await K.siteTab('Announcements'); const search = K.panel().locator('input[type="search"]'); const clear = K.panel().getByRole('button', {name: 'Clear search phrase', exact: true});
        const calls = []; page.on('request', (r) => { if (/\/api\/v1\/announcements\?/.test(r.url())) calls.push({t: Date.now(), q: `${decodeURIComponent((r.url().match(/searchPhrase=([^&]*)/) || [])[1] || '')}|offset=${(r.url().match(/offset=(\d+)/) || [])[1]}`}); });
        const emptied = async () => { if (await clear.count()) { await clear.click(); await sleep(1000); await idle(page).catch(() => {}); } };
        const type = async (phrase) => { await search.click(); const n0 = calls.length; for (const ch of phrase) { await page.keyboard.type(ch); await sleep(60); } const last = Date.now(); const now = (await K.list()).rows.length; await sleep(1500); await idle(page).catch(() => {}); const s = await K.list(); return {rowsAtLastKey: now, rows: s.rows, pages: s.pages, calls: calls.slice(n0).map((c) => `${c.q} +${c.t - last}ms`)}; };
        const round = async () => {
            const r = {start: await K.list().then((x) => ({n: x.rows.length, pages: x.pages, current: x.current}))};
            r.typed = await type('call'); let n0 = calls.length; await page.keyboard.press('Enter'); await sleep(1300); await idle(page).catch(() => {}); r.enter = {rows: (await K.list()).rows, calls: calls.slice(n0).map((c) => c.q)}; await K.snap('sitelist-typed');
            n0 = calls.length; for (let i = 0; i < 4; i++) { await page.keyboard.press('Backspace'); await sleep(60); } const last = Date.now(); await sleep(1500); await idle(page).catch(() => {}); r.backspace = {n: (await K.list()).rows.length, calls: calls.slice(n0).map((c) => `${c.q} +${c.t - last}ms`)};
            await type('call'); n0 = calls.length; await clear.click(); await sleep(1000); await idle(page).catch(() => {}); r.clear = {n: (await K.list()).rows.length, value: await search.inputValue(), calls: calls.slice(n0).map((c) => c.q), button: await clear.count()};
            await search.click(); n0 = calls.length; await page.keyboard.insertText('call'); await sleep(2000); await idle(page).catch(() => {}); r.pasteNoKey = {n: (await K.list()).rows.length, value: await search.inputValue(), calls: calls.slice(n0).length}; await page.keyboard.press('Shift'); await sleep(1500); await idle(page).catch(() => {}); r.pasteThenKey = {n: (await K.list()).rows.length, calls: calls.slice(n0).map((c) => c.q)}; await emptied();
            return r;
        };
        o.three = await round();
        sql(at, `with n as (insert into announcements (assoc_type, assoc_id, date_posted) select (select assoc_type from announcements where assoc_id is null limit 1), null, now() - g * interval '1 minute' - interval '1 hour' from generate_series(1, 28) g returning announcement_id) insert into announcement_settings (announcement_id, locale, setting_name, setting_value) select announcement_id, 'en', 'title', 'Filler ' || announcement_id from n`);
        await K.siteTab('Announcements'); o.at31 = await K.list(); await K.snap('sitelist-31'); await K.panel().locator('.pkpPagination').getByRole('button', {name: /Next/}).first().click(); await sleep(900); await idle(page).catch(() => {}); o.page2 = await K.list(); await K.snap('sitelist-page2'); o.fromPage2 = await round();
    }, {own: {}});

    // ================================================= A22: a site announcement with a picture
    await part('pic', async ({o, at, page, K, S}) => {
        const trip = async (id, label) => { const r = {}; await K.as(null); for (const [k, c, p] of [['home', 'index', ''], ['page', 'index', '/announcement'], ['view', 'index', `/announcement/view/${id}`], ['contextOff', S.off, ''], ['contextOnNoNumber', S.none, ''], ['contextOn', S.own, '']]) { const v = await K.pub(c, p); r[k] = {code: v.code, what: v.what, main: flat(v.block || v.main, 160), images: v.images, bad: v.bad}; await K.snap(`pic-${label}-${k}`); } return r; };
        await K.as('admin'); o.on = await K.siteOn(3); await K.side('Announcements'); const pic = await K.add({title: 'Site with picture', image: PICTURE}); o.add = pic; o.list = await K.list(); await K.snap('pic-list'); await K.openEdit('Site with picture'); o.editPreview = await K.dlg().locator('img').evaluateAll((els) => els.map((e) => `${e.getAttribute('src').replace(/^https?:\/\/[^/]+/, '').slice(0, 90)} drawn=${e.naturalWidth > 0}`)); await K.snap('pic-edit'); await K.escapeAll();
        o.newest = await trip(pic.id, 'newest'); o.serverLog = [...new Set(fs.readFileSync(S.logFile, 'utf8').split('\n').filter((x) => /Fatal error/.test(x) && /getContextFilesPath/.test(x)).map((x) => flat(x.replace(/^\[[^\]]*\] /, ''), 330)))].slice(0, 2);
        // the Site Administrator signing in at the site's own Login page
        await K.go('index', '/login'); await page.locator('input[name="username"]').fill('admin'); await page.locator('input[name="password"]').fill('admin'); const w = page.waitForResponse((r) => r.request().isNavigationRequest() && r.status() !== 302 && !/login$/.test(r.url()), {timeout: T}).catch(() => null); await page.locator('form#login button[type="submit"], form#login button').last().click(); const r = await w; o.adminLands = {code: r ? r.status() : null, at: rel(page.url())}; await K.snap('pic-admin-lands');
        // what a full browser draws for the failed page (the kit's headless shell draws an empty tab)
        if (!isOjs) { const f = await launch(at, {headless: false, args: ['--headless=new']}).catch((e) => ({error: flat(e.message, 200)})); if (f.page) { const g = await f.page.goto(at.url('/index.php/index/en/announcement')).catch((e) => ({error: flat(e.message)})); await sleep(1500); o.fullBrowser = {code: g.status ? g.status() : g.error, bytes: g.body ? (await g.body().catch(() => Buffer.alloc(0))).length : null, text: flat(await f.page.locator('body').innerText().catch(() => ''), 300)}; await shot(f.page, 'k3-pic-full-browser').catch(() => {}); await f.close(); } else o.fullBrowser = f; }
        await K.as('admin'); await K.siteTab('Announcements'); o.plain = await K.add({title: 'Site without picture'}); o.plainNewest = await trip(pic.id, 'plain'); o.plainView = (await K.pub('index', `/announcement/view/${o.plain.id}`)).code;
        await K.as('admin'); await K.siteTab('Announcements'); o.del = await K.del('Site with picture'); o.deleted = await trip(o.plain.id, 'deleted');
    }, {own: {seed: async () => { const t = tag('u12k3p'); await mk(t, 'off', {}); await mk(t, 'none', {enableAnnouncements: true}); await mk(t, 'own', {enableAnnouncements: true, numAnnouncementsHomepage: 1, announcements: [{title: 'Own notice'}]}); return {off: `${t}off`, none: `${t}none`, own: `${t}own`}; }}});

    // ================================================= OMP2: the site's block on a press's home page
    await part('press', async ({o, page, K, S}) => {
        await K.as('admin'); o.on1 = await K.siteOn(1); await K.side('Announcements'); o.a = await K.add({title: 'Site older', short: 'Older text.'}); await K.add({title: 'Site middle'}); o.b = await K.add({title: 'Site newest', short: 'Sunday morning.'});
        const read = async (label) => { const r = {}; await K.as(null); for (const k of ['index', ...Object.keys(S).filter((x) => x !== 'logFile')]) { const v = await K.pub(S[k] || 'index'); r[k] = {code: v.code, blocks: v.blocks, block: v.block, links: v.blockLinks, skip: (v.toAnnouncements || []).filter((x) => /Skip/.test(x))}; await K.snap(`press-${label}-${k}`); } return r; };
        o.count1 = await read('count1'); o.pressed = {};
        for (const k of ['off', 'onNone']) { await K.pub(S[k]); const b = page.locator('.cmp_announcements'); if (!(await b.count())) { o.pressed[k] = 'no block'; continue; } const t = await K.pressTo(b.locator('h3 a, h2 a, .obj_announcement_summary a').first()); await K.pub(S[k]); const m = await K.pressTo(b.locator('a').filter({hasText: 'Read More'}).first()); const main = flat(await page.locator('.pkp_structure_main').innerText({timeout: 2000}).catch(() => ''), 250); await K.snap(`press-readmore-${k}`); o.pressed[k] = {title: t.what, readMore: m.what, main}; }
        await K.as('admin'); o.on3 = await K.siteOn(3); o.count3 = await read('count3');
        await K.as('admin'); o.onEmpty = await K.siteOn(null); o.countEmpty = await read('countEmpty');
    }, {own: {seed: async () => { const t = tag('u12k3h'); const own = [{title: 'Own notice', descriptionShort: '<p>For this one alone.</p>'}];
        await mk(t, 'off', {}); await mk(t, 'offcount', {enableAnnouncements: false, numAnnouncementsHomepage: 2, announcements: own}); await mk(t, 'onnone', {enableAnnouncements: true, announcements: own}); await mk(t, 'onzero', {enableAnnouncements: true, numAnnouncementsHomepage: 0, announcements: own}); await mk(t, 'oncount', {enableAnnouncements: true, numAnnouncementsHomepage: 2, announcements: own}); await mk(t, 'onempty', {enableAnnouncements: true, numAnnouncementsHomepage: 2});
        return {off: `${t}off`, offCount: `${t}offcount`, onNone: `${t}onnone`, onZero: `${t}onzero`, onCount: `${t}oncount`, onEmpty: `${t}onempty`}; }}});

    // ================================================= A18 and the type in the email (the queue is the copy's own)
    await part('mail', async ({o, at, page, K, S}) => {
        const jobs = () => sql(at, 'select count(*) from jobs'); const total = () => sql(at, 'select count(*) from notifications');
        const run = () => { const j = cli(at, 'lib/pkp/tools/jobs.php', ['work', '--stop-when-empty=1']); return `${j.code} ${flat(j.stdout + j.stderr, 200)}`; };
        const word = `Site mail ${S.t}`; const at0 = new Date(); await K.as('admin'); o.on = await K.siteOn(1); await K.side('Announcements'); o.before = {jobs: jobs(), notifications: total()};
        await K.openAdd(); o.addBox = (await K.panelLabels()).email; await K.fill({title: word, email: true}); o.add = await K.savePanel(); o.afterAdd = {jobs: jobs(), notifications: total()};
        await K.openEdit(word); o.editBox = (await K.panelLabels()).email; await K.fill({title: `${word} edited`, email: true}); await K.snap('mail-site-edit'); o.edit = await K.savePanel(); o.afterEdit = {jobs: jobs()}; o.run = run(); o.afterRun = {jobs: jobs(), notifications: total()};
        await K.as(S.m, S.path); await K.go(S.path, '/management/settings/announcements'); await K.openAdd(); await K.fill({title: `Journal mail ${S.t}`, short: 'Deadline 1 June.', type: 'Conference', email: true}); o.journalAdd = await K.savePanel(); o.journalJobs = jobs(); o.journalRun = run(); await sleep(1500);
        const got = async (to, subject) => { const m = await app.mail.find({to, subject, since: at0, timeoutMs: 8000}).catch((e) => ({none: flat(e.message, 160)})); if (m.none) return m.none; const f = await app.mail.fullMessage(m.ID); return `${f.Subject} :: ${flat(f.Text, 400)}${/Conference/.test(`${f.Subject}${f.HTML}${f.Text}`) ? ' TYPE PRINTED' : ''}`; };
        o.mail = {readerJournal: await got(`${S.r}@mail.test`, `Journal mail ${S.t}`), readerSite: await app.mail.count({to: `${S.r}@mail.test`, subject: word}).catch((e) => flat(e.message)), managerSite: await app.mail.count({to: `${S.m}@mail.test`, subject: word}).catch((e) => flat(e.message)), adminSite: await app.mail.count({to: 'admin@mail.test', subject: word}).catch((e) => flat(e.message)), adminJournal: await app.mail.count({to: 'admin@mail.test', subject: `Journal mail ${S.t}`}).catch((e) => flat(e.message))};
    }, {own: {seed: async () => { const t = tag('u12k3m'); const c = await mk(t, 'a', {enableAnnouncements: true, announcementTypes: [{name: 'Conference'}], users: [{username: `${t}m`, roles: ['manager']}, {username: `${t}r`, roles: ['reader']}]}); return {t, path: c.path, m: `${t}m`, r: `${t}r`}; }}});

    // ================================================= a site with one journal (a dataset fleet; reads only)
    await part('single', async ({o, K}) => {
        o.contexts = sql(app, `select path from ${app.contextTables.table}`).split('\n');
        await K.as('admin'); o.settings = await K.siteTab(); o.tabs = (await K.tabs()).top; await K.snap('single-settings'); await K.as(null); o.page = (await K.pub('index', '/announcement')).what;
    });
    if (RUN === 's1' && on('site')) note(`${app.name}: site-level drives run on ownServer() copies: site Settings side tabs '#announcements [role="tab"]', the list '.listPanel:visible', the types table '[id^="component-grid-announcements-announcementtypegrid"]:visible'`);
    void loc; void isOmp;
});
